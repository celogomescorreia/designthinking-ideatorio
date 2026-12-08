// Lógica pura do jogo (sem dependência de Cloudflare): o servidor é a autoridade do estado.
import {
  ROLES, ROOMS, LENSES, HATS, HAT_KEYS, MEMBER_COLORS, MAX_MEMBERS,
  ORACLE_COST, PASS_COST, STAR_STEPS, BRIEFINGS, LAST_ROOM, FINAL_ROOM, CHARS, MAX_CHARS, FIDELITIES, QUESTIONS,
  ORDER, posOf, EMP_QUESTIONS, MIN_ASKED, QUADS, PMC_MARCOS, PMC_RISCOS, ORIG_LEVELS, AI_PIECES, AI_VERDICTS, AI_KEEP_MAX, AI_MAX_ROUNDS,
} from '../public/js/shared.js';
import { ORACLE, PROVOCATIONS, ANALOGIES } from './oracle.js';
import { PERSONAS, react, publicPersonas } from './personas.js';
import { notesFor, truthOf, totalOfKind } from './empatia.js';
import { optionsFor, PIECES, isGood, validOpt, tierOf, responseFor, flawOf } from './oraculo-ia.js';

const ok = { ok: true };
const err = (error) => ({ ok: false, error });
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const line = (v, max = 280) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const block = (v, max = 600) => String(v ?? '').replace(/[ \t]+/g, ' ').trim().slice(0, max);

const STOP = new Set('para como com uma que dos das por mais seu sua pela pelo nos nas ser ter foi sao ele ela eles elas isso esse essa este esta num numa uns umas entre sobre sem ate muito pouco cada todo toda todos todas'.split(' '));

export function norm(text) {
  return String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
export function tokens(text) {
  return new Set(norm(text).split(' ').filter((w) => w.length > 3 && !STOP.has(w)));
}
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

// ---------- estado ----------
export function newTeam({ classCode, code, name, briefingId }) {
  return {
    v: 1, classCode, code, name, briefingId,
    members: [],
    room: 0, // 0 = lobby; ids das salas 1..7 (ordem em ORDER); 8 = cofre
    phase: 'lobby', // lobby | intro | diverge | organize | result | final
    timerEnd: 0, timerTotal: 0,
    nextId: 1, ideas: [], picks: [],
    finalists: [], votingOpen: false, votes: {}, matrix: {},
    card: { problem: '', persona: '', solution: '', diff: '', test: '', why: '' },
    judge: {}, oracle: {}, oracleCursor: {}, check: {},
    hatShift: 0, analogy: '', provocation: null, provN: 0, lastJudge: null,
    scores: {}, passes: 0, feedback: { rating: 0, text: '', by: '' },
    // Sala 6 (prototipação e validação)
    proto: { name: '', fidelity: '', hypothesis: '', steps: ['', '', ''], metric: '' },
    chars: [], version: 1, tests: {}, asked: {},
    learn: { learned: '', change: '', decision: '', why: '' },
    emp: freshEmp(),
    pmc: freshPmc(),
    ai: freshAi(),
  };
}

const freshAi = () => ({ picks: {}, rounds: [], verdicts: {}, keep: [], rewrite: '', note: '' });
const freshPmc = () => ({
  just: '', goal: '', product: '', stake: '', deliv: ['', '', ''],
  risks: Array.from({ length: PMC_RISCOS }, () => ({ r: '', a: '' })),
  time: Array.from({ length: PMC_MARCOS }, () => ({ what: '', when: '' })),
  costItems: '', costTotal: '',
});
const freshEmp = () => ({ asked: [], notes: [], map: {}, pains: [], gains: [], need: '', insight: '', hmw: '' });
const freshProto = () => ({
  proto: { name: '', fidelity: '', hypothesis: '', steps: ['', '', ''], metric: '' },
  chars: [], version: 1, tests: {}, asked: {},
  learn: { learned: '', change: '', decision: '', why: '' },
});
const personasOf = (s) => PERSONAS[s.briefingId] || [];
const filledLen = (v, n) => String(v || '').trim().length >= n;

export function addMember(s, pid, name, now, online) {
  name = line(name, 24) || 'Jogador';
  const m = s.members.find((x) => x.pid === pid);
  if (m) { m.name = name; return ok; }
  // Mesmo nome de alguém que está offline (ex.: trocou de celular): assume o lugar, com ideias e votos.
  const norm1 = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const twin = s.members.find((x) => norm1(x.name) === norm1(name) && !(online && online.has(x.pid)));
  if (twin && online) {
    const old = twin.pid, swapped = JSON.parse(JSON.stringify(s).split(JSON.stringify(old)).join(JSON.stringify(pid)));
    for (const k of Object.keys(swapped)) s[k] = swapped[k];
    return ok;
  }
  if (s.members.length >= MAX_MEMBERS) return err('Este grupo já está cheio (máximo de 8 pessoas).');
  s.members.push({ pid, name, color: MEMBER_COLORS[s.members.length % MEMBER_COLORS.length], joined: now });
  return ok;
}

// ---------- papéis (rotativos a cada sala) ----------
export function holderOf(s, role) {
  const n = s.members.length;
  if (!n) return null;
  const shift = Math.max(0, posOf(s.room) - 1);
  return s.members[(ROLES.indexOf(role) + shift) % n];
}
export function rolesOf(s, pid) {
  return ROLES.filter((r) => holderOf(s, r)?.pid === pid);
}
// Quem tem o papel pode agir; se o titular estiver offline, qualquer um do grupo assume.
function can(s, pid, role, ctx) {
  const h = holderOf(s, role);
  return !h || h.pid === pid || !ctx.online.has(h.pid);
}
const timerExpired = (s, ctx) => s.timerEnd && ctx.now > s.timerEnd + 10000;

export function hatFor(s, pid) {
  const i = s.members.findIndex((m) => m.pid === pid);
  return HAT_KEYS[(i + s.hatShift) % HAT_KEYS.length];
}

function startTimer(s, ctx, seconds) {
  s.timerTotal = Math.max(20, Math.round(seconds * (ctx.scale || 1)));
  s.timerEnd = ctx.now + s.timerTotal * 1000;
}

const roomIdeas = (s, room) => s.ideas.filter((i) => i.room === room);
const findIdea = (s, id) => s.ideas.find((i) => i.id === +id);
const isHumanish = (i) => i.source !== 'oracle' || i.curated;

// ---------- pontuação ----------
const FLUENCY_TARGET = { 1: 20, 2: 10, 3: 12, 4: 8 };
const FLEX_STEP = { 1: 4, 2: 3, 3: 4, 4: 4 };
const ADHERENCE = [0, 7, 13, 20];

export function totalScore(s) {
  const sum = Object.values(s.scores).reduce((a, r) => a + (r.total || 0), 0);
  return Math.max(0, sum - s.passes * PASS_COST);
}
export const starsFor = (pts) => STAR_STEPS.filter((x) => pts >= x).length;

// Originalidade efetiva de uma ideia: o ajuste do professor vale mais que o veredito automático.
const origOf = (i) => (i.origOverride === 'original' ? true : i.origOverride === 'repetida' ? false : i.autoOrig !== false);
export const thrOf = (level) => (ORIG_LEVELS[level] || ORIG_LEVELS.padrao).thr;

// Recalcula a originalidade de uma sala já pontuada com um limite de semelhança (usa a semelhança guardada).
function recountOrig(s, room, thr) {
  const sc = s.scores[room];
  if (!sc || !sc.counts) return;
  const seen = new Set();
  let originals = 0;
  for (const x of roomIdeas(s, room)) {
    const k = norm(x.text);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    if (x.sim !== undefined) x.autoOrig = x.sim < thr;
    if (!(x.source === 'oracle' && !x.curated) && origOf(x)) originals++;
  }
  const orig = clamp(originals * 5, 0, 20);
  sc.total = clamp(sc.total + (orig - sc.orig), 0, 100);
  sc.orig = orig; sc.counts.originals = originals;
  sc.stars = starsFor(sc.total);
  sc.thr = thr;
  sc.profAdjusted = true;
}

// O professor muda a sensibilidade e recalcula as salas de ideação que o grupo já pontuou.
export function recalcOrig(s, level) {
  const thr = thrOf(level);
  for (const room of [1, 2, 3, 4]) recountOrig(s, room, thr);
  return ok;
}

// O professor ajusta a originalidade de uma ideia (salas 1 a 4). Se a sala já foi pontuada, recalcula.
export function setOrig(s, ideaId, value) {
  const i = findIdea(s, ideaId);
  if (!i || i.room < 1 || i.room > 4) return err('Ideia não encontrada.');
  if (!['original', 'repetida', ''].includes(value)) return err('Valor inválido.');
  if (value) i.origOverride = value; else delete i.origOverride;
  recountOrig(s, i.room, s.scores[i.room]?.thr ?? 0.5);
  return ok;
}

function scoreRoom(s, room, others, timeBonus, thr = 0.5) {
  if (room === 9) return scoreAi(s, timeBonus);
  if (room === 8) return scorePmc(s, timeBonus);
  if (room === 7) return scoreEmpatia(s, timeBonus);
  if (room === 5) return scoreCocriacao(s, timeBonus);
  if (room === 6) return scoreProto(s, timeBonus);
  const items = [];
  const seen = new Set();
  for (const i of roomIdeas(s, room)) {
    const k = norm(i.text);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    items.push(i);
  }
  const w = (i) => (i.source === 'oracle' && !i.curated ? 0.5 : 1);
  const fluency = Math.round(clamp(items.reduce((a, i) => a + w(i), 0) / FLUENCY_TARGET[room], 0, 1) * 20);

  const themes = new Set(items.map((i) => i.tag).filter(Boolean));
  const flex = clamp(themes.size * FLEX_STEP[room], 0, 20);

  const otherTokens = (others || []).map(tokens);
  let originals = 0;
  for (const i of items) {
    // guarda o veredito automático para o professor poder conferir e ajustar
    const t = tokens(i.text);
    i.sim = Math.round(Math.max(0, ...otherTokens.map((o) => jaccard(t, o))) * 100) / 100;
    i.autoOrig = i.sim < thr;
    if (w(i) < 1) continue;
    if (origOf(i)) originals++;
  }
  const orig = clamp(originals * 5, 0, 20);

  const detailed = items.filter((i) => i.det && ['who', 'how', 'diff'].every((k) => (i.det[k] || '').length >= 5));
  const elab = clamp(Math.round(detailed.reduce((a, i) => a + 5 * w(i), 0)), 0, 20);

  const checks = (s.check[room] || []).filter(Boolean).length;
  const adher = ADHERENCE[checks] ?? 0;

  // bônus de equilíbrio: cada membro com >= 20% das ideias do grupo
  const humans = items.filter((i) => w(i) === 1);
  const n = s.members.length;
  let balance = 0;
  if (humans.length) {
    if (n <= 1) balance = 10;
    else {
      const by = {};
      humans.forEach((i) => { by[i.author] = (by[i.author] || 0) + 1; });
      if (s.members.every((m) => (by[m.pid] || 0) / humans.length >= 0.2)) balance = 10;
    }
  }
  const time = timeBonus ? 5 : 0;
  const penJudge = 2 * (s.judge[room] || 0);
  const penOracle = ORACLE_COST * (s.oracle[room] || 0);
  const raw = fluency + flex + orig + elab + adher + balance + time - penJudge - penOracle;
  const total = clamp(Math.round(raw), 0, 100);
  return {
    fluency, flex, orig, elab, adher, balance, time, penJudge, penOracle, total, stars: starsFor(total), thr,
    counts: { ideas: items.length, themes: themes.size, originals, detailed: detailed.length, oracle: items.filter((i) => i.source === 'oracle').length, checks },
  };
}

function scoreCocriacao(s, timeBonus) {
  const card = s.card;
  const cardPts = ['problem', 'persona', 'solution', 'diff', 'test'].filter((k) => (card[k] || '').length >= 15).length * 8;
  const n = s.members.length || 1;
  const voters = s.members.filter((m) => Object.values(s.votes[m.pid] || {}).some((v) => v > 0)).length;
  const votePts = Math.round((voters / n) * 15);
  const placed = s.finalists.filter((id) => s.matrix[id]).length;
  const matrixPts = s.finalists.length >= 2 ? Math.round((placed / s.finalists.length) * 15) : 0;
  const whyLen = (card.why || '').length;
  const whyPts = whyLen >= 80 ? 20 : whyLen >= 40 ? 12 : whyLen >= 15 ? 6 : 0;
  const checks = (s.check[5] || []).filter(Boolean).length;
  const alignPts = [0, 4, 7, 10][checks] ?? 0;
  const time = timeBonus ? 5 : 0;
  const penOracle = 0;
  const total = clamp(cardPts + votePts + matrixPts + whyPts + alignPts + time, 0, 100);
  return {
    card: cardPts, votes: votePts, matrix: matrixPts, why: whyPts, align: alignPts, time, penOracle,
    total, stars: starsFor(total),
    counts: { finalists: s.finalists.length, placed, voters, checks },
  };
}

// Oficina do Oráculo: qualidade do prompt, olho crítico para os defeitos, curadoria, refinamento e iteração.
function scoreAi(s, timeBonus) {
  const a = s.ai, last = a.rounds[a.rounds.length - 1];
  if (!last) return { prompt: 0, detect: 0, curate: 0, write: 0, iter: 0, time: 0, penOracle: 0, total: 0, stars: 0, counts: { quality: 0, tier: '', correct: 0, total: 0, kept: 0, keptOk: 0, rounds: 0 } };
  const promptPts = Math.round((last.quality / PIECES.length) * 25);
  const n = last.items.length;
  const correct = last.items.filter((it, i) => a.verdicts[it.id] === flawOf(s.briefingId, last.tier, i)).length;
  const detectPts = Math.round((correct / n) * 25);
  const kept = a.keep.map((id) => last.items.findIndex((it) => it.id === id)).filter((i) => i >= 0);
  const keptOk = kept.filter((i) => flawOf(s.briefingId, last.tier, i) === 'ok').length;
  const curatePts = clamp(keptOk * 5 - (kept.length - keptOk) * 5, 0, 15);
  const writePts = (filledLen(a.rewrite, 30) ? 10 : 0) + (filledLen(a.note, 40) ? 10 : 0);
  let iterPts = 0;
  if (a.rounds.length >= 2) iterPts = a.rounds[1].quality > a.rounds[0].quality ? 10 : 5;
  else if (last.quality === PIECES.length) iterPts = 10;
  const time = timeBonus ? 5 : 0;
  const total = clamp(promptPts + detectPts + curatePts + writePts + iterPts + time, 0, 100);
  return {
    prompt: promptPts, detect: detectPts, curate: curatePts, write: writePts, iter: iterPts, time, penOracle: 0, total, stars: starsFor(total),
    counts: { quality: last.quality, tier: last.tier, correct, total: n, kept: kept.length, keptOk, rounds: a.rounds.length },
  };
}

// Project Model Canvas: preenchimento, objetivo SMART, riscos com resposta, plano e coerência com o jogo.
const DEADLINE = /\b(dia|dias|semana|semanas|mes|meses|ate|prazo|trimestre|semestre|ano|anos)\b|\d{1,2}\/\d{1,2}/;
function scorePmc(s, timeBonus) {
  const p = s.pmc, L = (v, n) => filledLen(v, n);
  const goalN = norm(p.goal);
  const blocks = [
    L(p.just, 40), L(p.goal, 30), L(p.product, 30), L(p.stake, 20),
    p.deliv.every((x) => L(x, 8)),
    p.risks.filter((x) => L(x.r, 10)).length >= 2,
    p.time.every((x) => L(x.what, 5) && L(x.when, 3)),
    L(p.costItems, 10) && Number(String(p.costTotal).replace(/\D/g, '')) > 0,
  ];
  const filled = blocks.filter(Boolean).length;
  const fillPts = Math.round((filled / blocks.length) * 30);
  const smartPts = (/\d/.test(goalN) ? 5 : 0) + (DEADLINE.test(goalN) ? 5 : 0) + (L(p.goal, 40) ? 5 : 0);
  const riskDone = p.risks.filter((x) => L(x.r, 10) && L(x.a, 10)).length;
  const riskPts = riskDone * 5;
  const costOk = Number(String(p.costTotal).replace(/\D/g, '')) > 0;
  const whenOk = p.time.every((x) => L(x.when, 3));
  const planPts = (costOk ? 5 : 0) + (whenOk ? 5 : 0);
  const overlap = (a, b) => { const x = tokens(a), y = tokens(b); return [...x].some((w) => y.has(w)); };
  const cohPts = (overlap(p.product, s.card.solution) ? 5 : 0)
    + (overlap(p.just, `${s.emp.insight} ${s.emp.need} ${s.emp.hmw} ${s.card.problem}`) ? 5 : 0)
    + (overlap(p.stake, `${s.card.persona} ${BRIEFINGS.find((b) => b.id === s.briefingId)?.persona || ''}`) ? 5 : 0);
  const checks = (s.check[8] || []).filter(Boolean).length;
  const alignPts = [0, 4, 7, 10][checks] ?? 0;
  const time = timeBonus ? 5 : 0;
  const total = clamp(fillPts + smartPts + riskPts + planPts + cohPts + alignPts + time, 0, 100);
  return {
    fill: fillPts, smart: smartPts, risks: riskPts, plan: planPts, coh: cohPts, align: alignPts, time, penOracle: 0, total, stars: starsFor(total),
    counts: { filled, blocks: blocks.length, riskDone, checks },
  };
}

function scoreEmpatia(s, timeBonus) {
  const e = s.emp, n = e.notes.length;
  const askPts = Math.round((e.asked.length / EMP_QUESTIONS.length) * 25);
  const ids = Object.keys(e.map);
  const right = ids.filter((id) => truthOf(s.briefingId, id)?.t === e.map[id]).length;
  const mapPts = n ? Math.round((right / n) * 20) + Math.round((ids.length / n) * 5) : 0;
  const good = e.pains.filter((id) => truthOf(s.briefingId, id)?.k === 'dor').length + e.gains.filter((id) => truthOf(s.briefingId, id)?.k === 'ganho').length;
  const bad = e.pains.length + e.gains.length - good;
  const markPts = clamp(Math.round((clamp(good - bad, 0, 6) / 6) * 20), 0, 20);
  const hmwOk = /^como poder/.test(norm(e.hmw)) && e.hmw.length >= 30;
  const marked = [...e.pains, ...e.gains].map((id) => e.notes.find((x) => x.id === id)?.text || '').join(' ');
  const keys = tokens(marked);
  const used = tokens(e.hmw + ' ' + e.insight);
  const link = [...keys].some((w) => used.has(w));
  const insightPts = (filledLen(e.need, 10) ? 5 : 0) + (filledLen(e.insight, 40) ? 8 : 0) + (hmwOk ? 8 : 0) + (link ? 4 : 0);
  const time = timeBonus ? 5 : 0;
  const total = clamp(askPts + mapPts + markPts + insightPts + time, 0, 100);
  return {
    ask: askPts, map: mapPts, mark: markPts, insight: insightPts, time, penOracle: 0, total, stars: starsFor(total),
    counts: { asked: e.asked.length, notes: n, placed: ids.length, right, good, bad, hmw: hmwOk },
  };
}

const REACTION_VALUE = { ok: 1, doubt: 0.5, no: 0 };
const acceptance = (s, version) => {
  const ps = personasOf(s);
  if (!ps.length) return 0;
  return ps.reduce((a, p) => {
    // usa a reação da versão pedida; se aquela persona não foi testada nela, volta para a anterior
    const r = s.tests[version]?.[p.id] || s.tests[version - 1]?.[p.id];
    return a + (r ? REACTION_VALUE[r.r] : 0);
  }, 0) / ps.length;
};

function scoreProto(s, timeBonus) {
  const p = s.proto, ps = personasOf(s);
  const protoPts = (filledLen(p.name, 3) ? 5 : 0) + (FIDELITIES[p.fidelity] ? 5 : 0) + (filledLen(p.hypothesis, 40) ? 5 : 0)
    + (p.steps.filter((x) => filledLen(x, 8)).length >= 3 ? 5 : 0) + (filledLen(p.metric, 10) ? 5 : 0);
  const testedN = ps.filter((x) => Object.values(s.tests).some((v) => v[x.id])).length;
  const askedN = ps.filter((x) => (s.asked[x.id] || []).length > 0).length;
  const testPts = Math.round((testedN / (ps.length || 1)) * 15) + Math.round((askedN / (ps.length || 1)) * 10);
  const acc = acceptance(s, s.version);
  const acceptPts = Math.round(acc * 20);
  let iterPts = 0;
  if (s.version >= 2) iterPts = acc > acceptance(s, 1) ? 15 : 7;
  else if (ps.length && acceptance(s, 1) === 1) iterPts = 15;
  const L = s.learn;
  const learnPts = (filledLen(L.learned, 20) ? 5 : 0) + (filledLen(L.change, 20) ? 5 : 0)
    + (['persistir', 'pivotar', 'parar'].includes(L.decision) && filledLen(L.why, 20) ? 5 : 0);
  const time = timeBonus ? 5 : 0;
  const total = clamp(protoPts + testPts + acceptPts + iterPts + learnPts + time, 0, 100);
  return {
    proto: protoPts, test: testPts, accept: acceptPts, iter: iterPts, learn: learnPts, time, penOracle: 0, total, stars: starsFor(total),
    counts: { tested: testedN, asked: askedN, personas: ps.length, acceptance: Math.round(acc * 100), version: s.version },
  };
}

// ---------- Oráculo (simulado) ----------
function oracleBatch(s, room, m) {
  const b = ORACLE[s.briefingId] || [];
  const cur = s.oracleCursor[room] || 0;
  const pick = (list, n) => Array.from({ length: n }, (_, k) => list[(cur + k) % list.length]);
  s.oracleCursor[room] = cur + 3;
  if (room === 1) return pick(b, 3).map((text) => ({ text }));
  if (room === 2) return pick(ORACLE.scamper, 3);
  if (room === 3) return pick(ORACLE.hats, 3);
  return pick(ORACLE.crazy, 3).map((text) => ({ text }));
}

// ---------- ações ----------
function resetRoom(s, room) {
  s.ideas = s.ideas.filter((i) => i.room !== room);
  delete s.scores[room]; delete s.judge[room]; delete s.oracle[room]; delete s.oracleCursor[room]; delete s.check[room];
  if (room === 1) s.picks = [];
  if (room === 5) {
    s.finalists = []; s.votingOpen = false; s.votes = {}; s.matrix = {};
    s.card = { problem: '', persona: '', solution: '', diff: '', test: '', why: '' };
  }
  if (room === 6) Object.assign(s, freshProto());
  if (room === 7) s.emp = freshEmp();
  if (room === 8) s.pmc = freshPmc();
  if (room === 9) s.ai = freshAi();
  s.phase = 'intro';
  s.timerEnd = 0;
}

function advance(s) {
  s.provocation = null;
  s.timerEnd = 0;
  const pos = ORDER.indexOf(s.room);
  if (pos < 0 || pos >= ORDER.length - 1) { s.room = FINAL_ROOM; s.phase = 'final'; } else { s.room = ORDER[pos + 1]; s.phase = 'intro'; }
}

const A = {
  start(s) {
    if (s.phase !== 'lobby') return err('O jogo já começou.');
    s.room = ORDER[0]; s.phase = 'intro';
    return ok;
  },

  begin(s, me, m, ctx) {
    if (s.phase !== 'intro') return err('Esta fase já começou.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador começa a fase.');
    s.phase = 'diverge';
    if (s.room === 4) s.analogy = ANALOGIES[Math.floor(Math.random() * ANALOGIES.length)];
    startTimer(s, ctx, ROOMS[s.room].diverge);
    return ok;
  },

  idea(s, me, m, ctx) {
    // Na Sala de Cocriação, antes de abrir a votação, o grupo pode registrar ideias de última hora
    // (caso tenha poucas ideias das salas anteriores) para não travar a votação.
    const late = s.room === 5 && s.phase === 'diverge' && !s.votingOpen;
    if (!late && (s.phase !== 'diverge' || s.room < 1 || s.room > 4)) return err('Agora não dá para adicionar ideias.');
    const text = line(m.text, 280);
    if (text.length < 3) return err('Escreva um pouco mais.');
    const idea = { id: s.nextId++, room: s.room, author: me.pid, text, source: 'human', curated: false, tag: late ? 'Última hora' : '', t: ctx.now };
    if (late) { s.ideas.push(idea); return ok; }
    if (s.room === 2) {
      if (!LENSES[m.lens]) return err('Escolha uma lente do SCAMPER.');
      if (!s.picks.includes(+m.parent)) return err('Escolha a ideia que será transformada.');
      Object.assign(idea, { lens: m.lens, parent: +m.parent, tag: LENSES[m.lens].name });
    }
    if (s.room === 3) {
      if (!s.picks.includes(+m.parent)) return err('Escolha a ideia a ser avaliada.');
      const hat = hatFor(s, me.pid);
      Object.assign(idea, { hat, parent: +m.parent, tag: HATS[hat].name });
    }
    if (s.room === 4) {
      const slot = +m.slot;
      if (!(slot >= 0 && slot < 8)) return err('Escolha um dos 8 quadros.');
      s.ideas = s.ideas.filter((i) => !(i.room === 4 && i.slot === slot));
      idea.slot = slot;
    }
    s.ideas.push(idea);
    return ok;
  },

  edit(s, me, m, ctx) {
    const i = findIdea(s, m.id);
    if (!i || !['diverge', 'organize'].includes(s.phase) || i.room !== s.room) return err('Não é possível editar agora.');
    if (i.author !== me.pid && !can(s, me.pid, 'Curador', ctx)) return err('Só o autor ou o Curador edita.');
    const text = line(m.text, 280);
    if (text.length < 3) return err('Escreva um pouco mais.');
    if (i.source === 'oracle' && norm(text) !== norm(i.text)) i.curated = true;
    i.text = text;
    return ok;
  },

  del(s, me, m, ctx) {
    const i = findIdea(s, m.id);
    if (!i || !['diverge', 'organize'].includes(s.phase) || i.room !== s.room) return err('Não é possível apagar agora.');
    if (i.author !== me.pid && !can(s, me.pid, 'Curador', ctx)) return err('Só o autor ou o Curador apaga.');
    s.ideas = s.ideas.filter((x) => x.id !== i.id);
    s.picks = s.picks.filter((x) => x !== i.id);
    return ok;
  },

  elab(s, me, m, ctx) {
    const i = findIdea(s, m.id);
    if (!i || s.phase !== 'organize' || i.room !== s.room || s.room > 4) return err('Não é possível detalhar agora.');
    if (!can(s, me.pid, 'Escriba', ctx)) return err('Só o Escriba detalha as ideias.');
    i.det = { who: line(m.who, 200), how: line(m.how, 260), diff: line(m.diff, 200) };
    return ok;
  },

  tag(s, me, m, ctx) {
    const i = findIdea(s, m.id);
    if (!i || s.phase !== 'organize' || ![1, 4].includes(s.room) || i.room !== s.room) return err('Não é possível agrupar agora.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador agrupa os temas.');
    i.tag = line(m.tag, 24);
    return ok;
  },

  picks(s, me, m, ctx) {
    if (s.phase !== 'organize' || s.room !== 1) return err('A escolha das ideias acontece na organização da Sala 1.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador escolhe as ideias.');
    const ids = [...new Set((m.ids || []).map(Number))].filter((id) => findIdea(s, id)?.room === 1).slice(0, 3);
    s.picks = ids;
    return ok;
  },

  check(s, me, m, ctx) {
    if (s.phase !== 'organize' || ![1, 2, 3, 4, 5, 8].includes(s.room)) return err('Não é possível agora.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador faz a autoavaliação.');
    const i = +m.i;
    if (!(i >= 0 && i < 3)) return err('Item inválido.');
    const arr = s.check[s.room] || [false, false, false];
    arr[i] = !!m.v;
    s.check[s.room] = arr;
    return ok;
  },

  judge(s, me, m, ctx) {
    if (s.phase !== 'diverge' || s.room < 1 || s.room > 4) return err('O "Julgamento!" vale na fase divergente.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador aciona o Julgamento.');
    if (!s.members.some((x) => x.pid === m.target)) return err('Jogador inválido.');
    s.judge[s.room] = (s.judge[s.room] || 0) + 1;
    s.lastJudge = { pid: m.target, ts: ctx.now };
    return ok;
  },

  provoke(s, me, m, ctx) {
    if (!['diverge', 'organize'].includes(s.phase)) return err('Agora não.');
    if (!can(s, me.pid, 'Provocador', ctx)) return err('Só o Provocador lança provocações.');
    s.provN += 1;
    let idx = Math.floor(Math.random() * PROVOCATIONS.length);
    if (s.provocation && PROVOCATIONS[idx] === s.provocation.text) idx = (idx + 1) % PROVOCATIONS.length;
    s.provocation = { text: PROVOCATIONS[idx], by: me.name, ts: ctx.now, n: s.provN };
    return ok;
  },

  oracle(s, me, m, ctx) {
    if (!ctx.oracleOn) return err('O Oráculo está desligado nesta turma.');
    if (s.phase !== 'diverge' || s.room < 1 || s.room > 4) return err('O Oráculo atende na fase divergente das salas 1 a 4.');
    const batch = oracleBatch(s, s.room, m);
    const base = { room: s.room, author: me.pid, source: 'oracle', curated: false, tag: '', t: ctx.now };
    if (s.room === 2 || s.room === 3) {
      const parent = s.picks.includes(+m.parent) ? +m.parent : s.picks[0];
      if (!parent) return err('Não há ideias escolhidas para o Oráculo transformar.');
      for (const b of batch) {
        const extra = s.room === 2 ? { lens: b.lens, tag: LENSES[b.lens].name } : { hat: b.hat, tag: HATS[b.hat].name };
        s.ideas.push({ ...base, id: s.nextId++, text: b.text, parent, ...extra });
      }
    } else if (s.room === 4) {
      const used = new Set(roomIdeas(s, 4).map((i) => i.slot));
      const free = [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => !used.has(x));
      if (!free.length) return err('Todos os quadros já estão preenchidos.');
      batch.slice(0, free.length).forEach((b, k) => s.ideas.push({ ...base, id: s.nextId++, text: b.text, slot: free[k] }));
    } else {
      batch.forEach((b) => s.ideas.push({ ...base, id: s.nextId++, text: b.text }));
    }
    s.oracle[s.room] = (s.oracle[s.room] || 0) + 1;
    return ok;
  },

  rotate(s, me, m, ctx) {
    if (s.room !== 3 || s.phase !== 'diverge') return err('Os chapéus só trocam na Sala dos Chapéus.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador troca os chapéus.');
    s.hatShift += 1;
    return ok;
  },

  toOrganize(s, me, m, ctx) {
    if (s.phase !== 'diverge') return err('Fase inválida.');
    if (!can(s, me.pid, 'Facilitador', ctx) && !timerExpired(s, ctx)) return err('Só o Facilitador avança a fase.');
    if (s.room === 5 && s.finalists.length < 2) return err('O Curador precisa abrir a votação com pelo menos 2 finalistas.');
    if (s.room === 6) {
      if (!filledLen(s.proto.name, 3)) return err('Dê um nome ao protótipo antes de validar.');
      if (!s.chars.length) return err('O Curador precisa marcar as características do protótipo.');
    }
    if (s.room === 9 && !s.ai.rounds.length) return err('Enviem o prompt ao Oráculo pelo menos uma vez antes de revisar a resposta.');
    if (s.room === 8 && !(filledLen(s.pmc.just, 10) && filledLen(s.pmc.goal, 10) && filledLen(s.pmc.product, 10))) return err('Preencham pelo menos a justificativa, o objetivo e o produto antes de montar o plano.');
    if (s.room === 7 && s.emp.asked.length < MIN_ASKED) return err(`Façam pelo menos ${MIN_ASKED} perguntas à persona antes de montar o mapa.`);
    s.phase = 'organize';
    startTimer(s, ctx, ROOMS[s.room].organize);
    return ok;
  },

  finalists(s, me, m, ctx) {
    if (s.room !== 5 || s.phase !== 'diverge') return err('Os finalistas são escolhidos na votação.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador escolhe os finalistas.');
    const ok_ = (id) => { const i = findIdea(s, id); return i && i.room <= 5 && isHumanish(i); };
    const ids = [...new Set((m.ids || []).map(Number))].filter(ok_).slice(0, 5);
    if (ids.length < 2) return err('Escolha de 2 a 5 finalistas.');
    s.finalists = ids; s.votingOpen = true; s.votes = {}; s.matrix = {};
    return ok;
  },

  vote(s, me, m) {
    if (s.room !== 5 || s.phase !== 'diverge' || !s.votingOpen) return err('A votação não está aberta.');
    const id = +m.id;
    if (!s.finalists.includes(id)) return err('Ideia inválida.');
    const mine = s.votes[me.pid] || (s.votes[me.pid] = {});
    const used = Object.values(mine).reduce((a, b) => a + b, 0);
    const d = +m.d > 0 ? 1 : -1;
    if (d > 0 && used >= 3) return err('Você já usou seus 3 pontos.');
    if (d < 0 && !(mine[id] > 0)) return ok;
    mine[id] = (mine[id] || 0) + d;
    return ok;
  },

  place(s, me, m, ctx) {
    if (s.room !== 5 || s.phase !== 'organize') return err('A matriz fica na segunda parte da Sala 5.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador posiciona na matriz.');
    const id = +m.id;
    if (!s.finalists.includes(id)) return err('Ideia inválida.');
    if (!['alto', 'baixo'].includes(m.impact) || !['alto', 'baixo'].includes(m.effort)) return err('Posição inválida.');
    s.matrix[id] = { impact: m.impact, effort: m.effort };
    return ok;
  },

  card(s, me, m, ctx) {
    if (s.room !== 5 || s.phase !== 'organize') return err('O cartão é preenchido na segunda parte da Sala 5.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador preenche o cartão.');
    for (const k of ['problem', 'persona', 'solution', 'diff', 'test', 'why']) {
      if (typeof m[k] === 'string') s.card[k] = block(m[k], 500);
    }
    return ok;
  },

  // ----- Sala 6: prototipar e validar -----
  proto(s, me, m, ctx) {
    if (s.room !== 6 || s.phase !== 'diverge') return err('O protótipo é descrito na fase de prototipação.');
    if (!can(s, me.pid, 'Escriba', ctx)) return err('Só o Escriba descreve o protótipo.');
    const p = s.proto;
    if (typeof m.name === 'string') p.name = line(m.name, 60);
    if (typeof m.fidelity === 'string') p.fidelity = FIDELITIES[m.fidelity] ? m.fidelity : '';
    if (typeof m.hypothesis === 'string') p.hypothesis = block(m.hypothesis, 300);
    if (typeof m.metric === 'string') p.metric = line(m.metric, 160);
    if (Array.isArray(m.steps)) p.steps = [0, 1, 2].map((i) => line(m.steps[i], 160));
    return ok;
  },

  chars(s, me, m, ctx) {
    if (s.room !== 6 || !['diverge', 'organize'].includes(s.phase)) return err('Agora não dá para mudar as características.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador marca as características.');
    if (s.phase === 'organize' && s.version === 1) return err('Para mudar o protótipo, crie a versão 2.');
    if (s.tests[s.version] && Object.keys(s.tests[s.version]).length) return err('Esta versão já foi testada: não dá para mudá-la.');
    const list = [...new Set((m.list || []).filter((k) => CHARS[k]))];
    if (list.length > MAX_CHARS) return err(`No máximo ${MAX_CHARS} características: protótipo bom escolhe o que importa.`);
    s.chars = list;
    return ok;
  },

  test(s, me, m, ctx) {
    if (s.room !== 6 || s.phase !== 'organize') return err('Os testes acontecem na fase de validação.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador conduz o teste.');
    const persona = personasOf(s).find((x) => x.id === m.persona);
    if (!persona) return err('Persona inválida.');
    if (s.tests[s.version]?.[persona.id]) return err('Esta persona já viu esta versão.');
    const res = react(persona, s.chars);
    (s.tests[s.version] = s.tests[s.version] || {})[persona.id] = { r: res.r, lines: res.lines, chars: [...s.chars] };
    return ok;
  },

  ask(s, me, m, ctx) {
    if (s.room !== 6 || s.phase !== 'organize') return err('As entrevistas acontecem na fase de validação.');
    if (!can(s, me.pid, 'Provocador', ctx)) return err('Só o Provocador faz as perguntas.');
    const persona = personasOf(s).find((x) => x.id === m.persona);
    if (!persona || !QUESTIONS.some((q) => q.id === m.q)) return err('Pergunta inválida.');
    const list = s.asked[persona.id] || (s.asked[persona.id] = []);
    if (list.some((x) => x.q === m.q)) return err('Você já fez esta pergunta a esta persona.');
    list.push({ q: m.q, a: persona.q[m.q] });
    return ok;
  },

  interview(s, me, m, ctx) {
    if (s.room !== 7 || s.phase !== 'diverge') return err('As entrevistas acontecem na fase de imersão.');
    if (!can(s, me.pid, 'Provocador', ctx)) return err('Só o Provocador faz as perguntas.');
    if (!EMP_QUESTIONS.some((q) => q.id === m.q)) return err('Pergunta inválida.');
    if (s.emp.asked.includes(m.q)) return err('Vocês já fizeram esta pergunta.');
    s.emp.asked.push(m.q);
    for (const n of notesFor(s.briefingId, m.q)) s.emp.notes.push({ id: n.id, q: n.q, text: n.text });
    return ok;
  },

  // Sala 9: o grupo monta o prompt, o Oráculo (simulado) responde e o grupo revisa a resposta.
  aiPick(s, me, m, ctx) {
    if (s.room !== 9 || !['diverge', 'organize'].includes(s.phase)) return err('O prompt é montado na Oficina do Oráculo.');
    if (s.phase === 'organize' && s.ai.rounds.length !== 1) return err('O prompt só pode ser refinado antes da segunda tentativa.');
    const piece = AI_PIECES[m.piece];
    if (!piece) return err('Peça inválida.');
    if (!can(s, me.pid, piece.role, ctx)) return err(`Só o ${piece.role} escolhe esta peça.`);
    if (!validOpt(s.briefingId, m.piece, m.opt)) return err('Opção inválida.');
    s.ai.picks[m.piece] = m.opt;
    return ok;
  },

  aiSend(s, me, m, ctx) {
    if (s.room !== 9 || !['diverge', 'organize'].includes(s.phase)) return err('Agora não.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador envia o prompt ao Oráculo.');
    const a = s.ai;
    if (a.rounds.length >= AI_MAX_ROUNDS) return err('Vocês já usaram as duas tentativas.');
    if (s.phase === 'organize' && a.rounds.length !== 1) return err('Agora não.');
    if (!PIECES.every((k) => a.picks[k])) return err('Escolham as 5 peças do prompt antes de enviar.');
    const quality = PIECES.filter((k) => isGood(s.briefingId, k, a.picks[k])).length;
    const tier = tierOf(quality);
    const round = a.rounds.length;
    a.rounds.push({
      picks: { ...a.picks }, quality, tier,
      items: responseFor(s.briefingId, tier).map((text, i) => ({ id: `${round}-${i}`, text })),
    });
    a.verdicts = {}; a.keep = [];
    return ok;
  },

  aiVerdict(s, me, m, ctx) {
    if (s.room !== 9 || s.phase !== 'organize') return err('A revisão acontece na segunda fase.');
    if (!can(s, me.pid, 'Provocador', ctx)) return err('Só o Provocador faz o julgamento da resposta.');
    const last = s.ai.rounds[s.ai.rounds.length - 1];
    if (!last || !last.items.some((x) => x.id === m.id)) return err('Item desconhecido.');
    if (!m.v) { delete s.ai.verdicts[m.id]; return ok; }
    if (!AI_VERDICTS[m.v]) return err('Veredito inválido.');
    s.ai.verdicts[m.id] = m.v;
    return ok;
  },

  aiKeep(s, me, m, ctx) {
    if (s.room !== 9 || s.phase !== 'organize') return err('A curadoria acontece na segunda fase.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador escolhe o que aproveitar.');
    const last = s.ai.rounds[s.ai.rounds.length - 1];
    if (!last || !last.items.some((x) => x.id === m.id)) return err('Item desconhecido.');
    const k = s.ai.keep;
    if (k.includes(m.id)) s.ai.keep = k.filter((x) => x !== m.id);
    else { if (k.length >= AI_KEEP_MAX) return err(`No máximo ${AI_KEEP_MAX} ideias.`); k.push(m.id); }
    return ok;
  },

  aiWrite(s, me, m, ctx) {
    if (s.room !== 9 || s.phase !== 'organize') return err('O registro acontece na segunda fase.');
    if (!can(s, me.pid, 'Escriba', ctx)) return err('Só o Escriba registra.');
    if (typeof m.rewrite === 'string') s.ai.rewrite = block(m.rewrite, 400);
    if (typeof m.note === 'string') s.ai.note = block(m.note, 500);
    return ok;
  },

  // Sala 8: cada bloco tem um responsável (papel). Campos de plano só na segunda fase.
  pmc(s, me, m, ctx) {
    if (s.room !== 8 || !['diverge', 'organize'].includes(s.phase)) return err('O canvas é preenchido na sala do Project Model Canvas.');
    const p = s.pmc, org = s.phase === 'organize';
    const gate = (role, plan = false) => {
      if (plan && !org) return 'Esta parte do canvas abre na segunda fase.';
      if (!can(s, me.pid, role, ctx)) return `Só o ${role} edita este bloco.`;
      return '';
    };
    const checks = [
      ['just', 'Escriba'], ['goal', 'Escriba'], ['product', 'Escriba'], ['stake', 'Curador'], ['deliv', 'Curador', true],
      ['risks', 'Provocador', true], ['time', 'Facilitador', true], ['costItems', 'Facilitador', true], ['costTotal', 'Facilitador', true],
    ];
    for (const [k, role, plan] of checks) {
      if (m[k] === undefined) continue;
      const e = gate(role, plan);
      if (e) return err(e);
    }
    if (typeof m.just === 'string') p.just = block(m.just, 400);
    if (typeof m.goal === 'string') p.goal = line(m.goal, 300);
    if (typeof m.product === 'string') p.product = block(m.product, 400);
    if (typeof m.stake === 'string') p.stake = block(m.stake, 300);
    if (Array.isArray(m.deliv)) p.deliv = [0, 1, 2].map((i) => line(m.deliv[i], 160));
    if (Array.isArray(m.risks)) p.risks = Array.from({ length: PMC_RISCOS }, (_, i) => ({ r: line(m.risks[i]?.r, 200), a: line(m.risks[i]?.a, 200) }));
    if (Array.isArray(m.time)) p.time = Array.from({ length: PMC_MARCOS }, (_, i) => ({ what: line(m.time[i]?.what, 120), when: line(m.time[i]?.when, 40) }));
    if (typeof m.costItems === 'string') p.costItems = block(m.costItems, 300);
    if (typeof m.costTotal === 'string') p.costTotal = line(m.costTotal, 20);
    return ok;
  },

  empPlace(s, me, m, ctx) {
    if (s.room !== 7 || s.phase !== 'organize') return err('O mapa é montado na segunda parte da sala.');
    if (!can(s, me.pid, 'Escriba', ctx)) return err('Só o Escriba posiciona as anotações no mapa.');
    if (!s.emp.notes.some((x) => x.id === m.id)) return err('Anotação desconhecida.');
    if (!m.quad) { delete s.emp.map[m.id]; return ok; }
    if (!QUADS[m.quad]) return err('Quadrante inválido.');
    s.emp.map[m.id] = m.quad;
    return ok;
  },

  empMark(s, me, m, ctx) {
    if (s.room !== 7 || s.phase !== 'organize') return err('Dores e ganhos são escolhidos na segunda parte da sala.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador escolhe as dores e os ganhos.');
    if (!s.emp.notes.some((x) => x.id === m.id)) return err('Anotação desconhecida.');
    const e = s.emp;
    e.pains = e.pains.filter((x) => x !== m.id); e.gains = e.gains.filter((x) => x !== m.id);
    if (m.kind === 'dor') { if (e.pains.length >= 3) return err('No máximo 3 dores.'); e.pains.push(m.id); }
    else if (m.kind === 'ganho') { if (e.gains.length >= 3) return err('No máximo 3 ganhos.'); e.gains.push(m.id); }
    return ok;
  },

  // Depois do Cofre: qualquer integrante registra uma avaliação rápida da experiência (para o piloto).
  feedback(s, me, m) {
    if (s.phase !== 'final') return err('A avaliação fica disponível no Cofre.');
    const f = s.feedback || (s.feedback = { rating: 0, text: '', by: '' });
    if (m.rating !== undefined) { const r = Math.round(Number(m.rating)); if (r >= 1 && r <= 5) f.rating = r; }
    if (typeof m.text === 'string') f.text = block(m.text, 500);
    f.by = me.name;
    return ok;
  },

  empInsight(s, me, m, ctx) {
    if (s.room !== 7 || s.phase !== 'organize') return err('O insight é escrito na segunda parte da sala.');
    if (!can(s, me.pid, 'Escriba', ctx)) return err('Só o Escriba escreve o insight.');
    const e = s.emp;
    if (typeof m.need === 'string') e.need = line(m.need, 200);
    if (typeof m.insight === 'string') e.insight = block(m.insight, 400);
    if (typeof m.hmw === 'string') e.hmw = line(m.hmw, 300);
    return ok;
  },

  iterate(s, me, m, ctx) {
    if (s.room !== 6 || s.phase !== 'organize') return err('Agora não.');
    if (!can(s, me.pid, 'Curador', ctx)) return err('Só o Curador cria a nova versão.');
    if (s.version !== 1) return err('Este protótipo já está na versão 2.');
    const ps = personasOf(s);
    if (!ps.every((x) => s.tests[1]?.[x.id])) return err('Teste a versão 1 com todas as personas primeiro.');
    if (ps.every((x) => s.tests[1][x.id].r === 'ok')) return err('Todas as personas aprovaram: não é preciso iterar.');
    s.version = 2;
    return ok;
  },

  learn(s, me, m, ctx) {
    if (s.room !== 6 || s.phase !== 'organize') return err('Os aprendizados são registrados na fase de validação.');
    if (!can(s, me.pid, 'Escriba', ctx)) return err('Só o Escriba registra os aprendizados.');
    const L = s.learn;
    if (typeof m.learned === 'string') L.learned = block(m.learned, 400);
    if (typeof m.change === 'string') L.change = block(m.change, 400);
    if (typeof m.why === 'string') L.why = block(m.why, 400);
    if (typeof m.decision === 'string') L.decision = ['persistir', 'pivotar', 'parar'].includes(m.decision) ? m.decision : '';
    return ok;
  },

  finish(s, me, m, ctx) {
    if (s.phase !== 'organize') return err('Fase inválida.');
    if (!can(s, me.pid, 'Facilitador', ctx) && !timerExpired(s, ctx)) return err('Só o Facilitador encerra a sala.');
    if (s.room === 1 && roomIdeas(s, 1).length && !s.picks.length) return err('O Curador precisa escolher (⭐) até 3 ideias para as próximas salas.');
    const left = Math.max(0, (s.timerEnd - ctx.now) / 1000);
    const timeBonus = left >= Math.min(60, 0.33 * s.timerTotal);
    s.scores[s.room] = { ...scoreRoom(s, s.room, m.others, timeBonus, thrOf(ctx.orig)), left: Math.round(left) };
    s.phase = 'result';
    s.timerEnd = 0;
    return ok;
  },

  next(s, me, m, ctx) {
    if (s.phase !== 'result') return err('Fase inválida.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador sobe o elevador.');
    const sc = s.scores[s.room];
    if (!sc || (sc.stars < 1 && !sc.passed)) return err('É preciso ao menos 1 estrela. Repita a sala ou use um passe.');
    advance(s);
    return ok;
  },

  repeat(s, me, m, ctx) {
    if (s.phase !== 'result') return err('Fase inválida.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador decide.');
    const sc = s.scores[s.room];
    if (!sc || sc.stars >= 1) return err('Só é possível repetir uma sala com 0 estrela.');
    resetRoom(s, s.room);
    return ok;
  },

  pass(s, me, m, ctx) {
    if (s.phase !== 'result') return err('Fase inválida.');
    if (!can(s, me.pid, 'Facilitador', ctx)) return err('Só o Facilitador decide.');
    const sc = s.scores[s.room];
    if (!sc || sc.stars >= 1) return err('O passe só vale para uma sala com 0 estrela.');
    sc.passed = true; s.passes += 1;
    advance(s);
    return ok;
  },
};

export function act(s, pid, m, ctx) {
  const me = s.members.find((x) => x.pid === pid);
  if (!me) return err('Jogador desconhecido.');
  const fn = A[m?.t];
  if (!fn) return err('Ação inválida.');
  if (ctx?.paused) return err('A turma está em pausa. Aguarde o professor retomar.');
  if (ctx?.sync && ['start', 'next', 'pass'].includes(m.t)) {
    const nextPos = m.t === 'start' ? 1 : posOf(s.room) + 1;
    if (nextPos > ctx.sync.unlocked) return err('Aguardando o professor liberar a próxima sala.');
  }
  return fn(s, me, m, ctx) || ok;
}

// Visão enviada ao cliente.
export function view(s, online, now) {
  const b = BRIEFINGS.find((x) => x.id === s.briefingId) || BRIEFINGS[0];
  return { ...s, briefing: b, personas: publicPersonas(s.briefingId), aiOptions: optionsFor(s.briefingId), online: [...online], total: totalScore(s), now };
}

// Resumo para o painel do professor.
export function summary(s, online) {
  return {
    code: s.code, name: s.name, room: s.room, phase: s.phase, total: totalScore(s),
    briefingId: s.briefingId, passes: s.passes, scores: s.scores, card: s.card,
    members: s.members.map((m) => ({ name: m.name, color: m.color, online: online.has(m.pid) })),
    ideas: s.ideas.map((i) => ({ id: i.id, auto: i.autoOrig, sim: i.sim, ov: i.origOverride || '', room: i.room, text: i.text, source: i.source, curated: i.curated, tag: i.tag, author: s.members.find((m) => m.pid === i.author)?.name || '' })),
    finalists: s.finalists, feedback: s.feedback || null, updated: Date.now(),
    proto: s.proto.name ? { ...s.proto, chars: s.chars, version: s.version } : null,
    learn: s.proto.name ? s.learn : null,
    emp: s.emp.asked.length ? { ...s.emp, notes: s.emp.notes } : null,
    pmc: s.pmc.just || s.pmc.goal ? s.pmc : null,
    ai: s.ai.rounds.length ? { rounds: s.ai.rounds.map((r) => ({ quality: r.quality, tier: r.tier })), rewrite: s.ai.rewrite, note: s.ai.note, keep: s.ai.keep.length } : null,
    tests: s.proto.name ? Object.fromEntries(Object.entries(s.tests).map(([v, o]) => [v, Object.fromEntries(Object.entries(o).map(([k, x]) => [k, x.r]))])) : null,
  };
}

export { roomIdeas };
