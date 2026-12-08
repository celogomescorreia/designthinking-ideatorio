import { createScene } from './scene.js';
import { ROOMS, ROLES, ROLE_INFO, LENSES, HATS, HAT_KEYS, THEME_SUGGESTIONS, CHECKS, ORACLE_COST, PASS_COST, STAR_STEPS, LAST_ROOM, FINAL_ROOM, CHARS, MAX_CHARS, FIDELITIES, QUESTIONS, ORDER, posOf, EMP_QUESTIONS, QUADS, MIN_ASKED, PMC_MARCOS, PMC_RISCOS, AI_PIECES, AI_VERDICTS, AI_KEEP_MAX, AI_MAX_ROUNDS } from './shared.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get() { try { return JSON.parse(localStorage.getItem('ideatorio:v1') || '{}'); } catch { return {}; } },
  set(o) { try { localStorage.setItem('ideatorio:v1', JSON.stringify({ ...store.get(), ...o })); } catch { /* ignorar */ } },
};
const ROLE_EMOJI = { Facilitador: '⏱️', Escriba: '✍️', Provocador: '💡', Curador: '🗂️' };

const ROOM_TEXT = {
  1: {
    resumo: 'Brainstorming: gerar o máximo de ideias possível, sem julgar. Quantidade primeiro, qualidade depois.',
    regras: ['Nenhuma crítica agora: adie o julgamento.', 'Quanto mais ideias, melhor.', 'Construam sobre as ideias dos colegas.', 'Ideias malucas são bem-vindas.'],
    diverge: 'Escrevam ideias para o problema da persona. Todo mundo escreve ao mesmo tempo.',
    organize: 'Agrupem as ideias em temas (Curador), escolham até 3 ideias ⭐ para as próximas salas, detalhem as melhores (Escriba) e façam a autoavaliação.',
  },
  2: {
    resumo: 'SCAMPER: sete lentes para transformar uma ideia que já existe em novas versões.',
    regras: ['Escolham uma das ideias ⭐ da sala anterior.', 'Passem a ideia por cada lente: Substituir, Combinar, Adaptar, Modificar, Propor outro uso, Eliminar, Reorganizar.', 'Cada variação é uma nova ideia, mesmo que pareça estranha.'],
    diverge: 'Escolham uma ideia, uma lente e escrevam a variação. Usem várias lentes diferentes.',
    organize: 'Detalhem as melhores variações (Escriba) e façam a autoavaliação.',
  },
  3: {
    resumo: 'Seis Chapéus: cada pessoa avalia as ideias por um tipo de pensamento por vez, e depois trocam.',
    regras: ['Cada jogador usa um chapéu de cor e pensa só naquela perspectiva.', 'Branco: fatos. Vermelho: emoções. Preto: riscos. Amarelo: benefícios. Verde: alternativas. Azul: processo.', 'O Facilitador troca os chapéus para todos verem a ideia por outros ângulos.'],
    diverge: 'Comentem as ideias ⭐ usando o seu chapéu. Peçam a troca de chapéus para cobrir mais perspectivas.',
    organize: 'Detalhem os melhores comentários (Escriba) e façam a autoavaliação.',
  },
  4: {
    resumo: 'Crazy 8: oito esboços de ideias em pouco tempo, forçados por uma analogia sorteada.',
    regras: ['Preencham os 8 quadros: um esboço por quadro.', 'A analogia sorteada precisa inspirar pelo menos algumas ideias.', 'Sem perfeccionismo: o tempo curto é parte do método.'],
    diverge: 'Preencham os 8 quadros. Distribuam os quadros entre o grupo.',
    organize: 'Agrupem os esboços em temas (Curador), detalhem os melhores (Escriba) e façam a autoavaliação.',
  },
  5: {
    resumo: 'Cocriação: convergir com critério. O grupo escolhe a melhor ideia por votos e pela matriz impacto x esforço.',
    regras: ['O Curador escolhe de 2 a 5 finalistas entre todas as ideias.', 'Cada pessoa tem 3 pontos para distribuir.', 'Depois, posicionem os finalistas na matriz e escrevam o cartão da ideia.'],
    diverge: 'Curador: escolha os finalistas. Depois todos votam com seus 3 pontos.',
    organize: 'Posicionem os finalistas na matriz, preencham o cartão da ideia e justifiquem a escolha.',
  },
};

ROOM_TEXT[9] = {
  resumo: 'IA Generativa aplicada a Design Thinking: a qualidade da resposta depende do prompt, e a IA sempre precisa de revisão humana.',
  regras: ['Montem o prompt com 5 peças: papel, contexto, restrição, formato e critério. Cada peça é de um papel do grupo.', 'O Facilitador envia o prompt ao Oráculo, que responde com 5 ideias.', 'A resposta tem defeitos: ideia genérica, dado inventado e ideia que viola a restrição do briefing.', 'Provocador: julgue cada ideia. Curador: escolha até 3 ideias aproveitáveis.', 'Escriba: reescreva uma ideia com as próprias palavras e registre onde a IA ajudou e onde errou.', 'Vocês têm 2 tentativas: refinem o prompt e comparem.'],
  diverge: 'Escolham as 5 peças do prompt (cada uma é de um papel), enviem ao Oráculo e leiam a resposta com atenção.',
  organize: 'Provocador: julgue cada ideia. Curador: escolha o que aproveitar. Escriba: reescreva e registre o aprendizado. Facilitador: pode refinar o prompt e tentar de novo, uma vez.',
};

ROOM_TEXT[8] = {
  resumo: 'Project Model Canvas: transformar a solução validada em um projeto que dá para executar, com objetivo, entregas, riscos, prazo e custo.',
  regras: ['Fundamentos: justificativa, objetivo SMART, produto e stakeholders.', 'Plano: 3 entregas, riscos com ação de resposta, 3 marcos de prazo e custos.', 'Cada bloco tem um responsável (papel). Os demais comentam em voz alta.', 'O jogo sugere textos com base nas salas anteriores: aceitem ou reescrevam.', 'Objetivo SMART é específico, mensurável, atingível, relevante e com prazo.'],
  diverge: 'Fundamentos: Escriba (justificativa, objetivo, produto) e Curador (stakeholders). Usem as sugestões se ajudarem.',
  organize: 'Plano: Curador (entregas), Provocador (riscos), Facilitador (marcos e custos). Depois, autoavaliação.',
};

ROOM_TEXT[7] = {
  resumo: 'Imersão: antes de criar, entender a pessoa. Vocês entrevistam a persona do briefing e montam o Mapa da Empatia.',
  regras: ['Provocador: escolha as perguntas da entrevista. Cada resposta rende 2 anotações de campo.', 'Façam pelo menos 3 perguntas, de preferência todas as 6.', 'Escriba: posicione cada anotação em Diz, Pensa, Faz ou Sente.', 'Curador: escolha até 3 dores e 3 ganhos da persona.', 'Escriba: escreva o insight e a pergunta "Como poderíamos…?" que guiará as próximas salas.'],
  diverge: 'Provocador: faça as perguntas. Todos leem as anotações de campo e comentam em voz alta.',
  organize: 'Escriba: posicione as anotações nos quadrantes. Curador: marque dores e ganhos. Escriba: escreva o insight.',
};

ROOM_TEXT[6] = {
  resumo: 'Prototipação e validação: transformar a ideia escolhida em um protótipo barato e testá-lo com usuários antes de investir de verdade.',
  regras: ['Prototipe o mínimo para aprender: papel, storyboard ou encenação já valem.', 'Escreva uma hipótese testável: "Acreditamos que ___ vai ___ porque ___".', 'Escolha as características do protótipo (no máximo 5): protótipo bom escolhe o que importa.', 'Teste com 3 personas simuladas, entreviste-as e itere para a versão 2 se alguém não aprovar.', 'Registre o que aprendeu e decida: persistir, pivotar ou parar.'],
  diverge: 'Escriba: descreva o protótipo. Curador: marque as características. Quando estiverem prontos, vão para a validação.',
  organize: 'Facilitador: mostre o protótipo às personas. Provocador: entreviste-as. Curador: crie a versão 2 se precisar. Escriba: registre os aprendizados.',
};

const CRIT = {
  fluency: ['Fluência', 'ideias válidas', 'Faltou quantidade: no brainstorming, ideias demais é melhor que ideias de menos.'],
  flex: ['Flexibilidade', 'temas / variações diferentes', 'Pouca variedade: olhem o problema por ângulos diferentes (serviço, processo, espaço, comunicação...).'],
  orig: ['Originalidade', 'ideias que nenhuma outra equipe teve', 'Muitas ideias parecidas com as de outras equipes: provoquem o óbvio com "e se...?".'],
  elab: ['Elaboração', 'ideias detalhadas', 'Detalhem as melhores ideias: para quem, como funciona e qual é o diferencial.'],
  adher: ['Aderência ao briefing', 'itens da autoavaliação', 'Voltem à persona: a ideia resolve a dor dela e respeita a restrição?'],
};
const CRIT6 = {
  proto: ['Protótipo', 'campos descritos', 'Descrevam o protótipo por completo: nome, fidelidade, hipótese testável, 3 passos e métrica.'],
  test: ['Teste e entrevistas', 'personas testadas e entrevistadas', 'Mostrem o protótipo a todas as personas e façam ao menos uma pergunta a cada uma.'],
  accept: ['Aceitação das personas', 'reações positivas', 'Ouçam as objeções: elas dizem quais características faltam ou atrapalham.'],
  iter: ['Iteração', 'melhora entre versões', 'Quando alguém não aprova, criem a versão 2 e mostrem que aprenderam com o teste.'],
  learn: ['Aprendizados', 'campos registrados', 'Registrem o que aprenderam, o que muda e justifiquem a decisão de persistir, pivotar ou parar.'],
};
const CRIT9 = {
  prompt: ['Qualidade do prompt', 'peças bem escolhidas', 'Papel, contexto da persona, restrição, formato e critério claros dão respostas melhores.'],
  detect: ['Olho crítico', 'defeitos identificados', 'Procurem: ideia genérica, dado inventado (sem fonte) e ideia que viola a restrição.'],
  curate: ['Curadoria', 'ideias aproveitáveis escolhidas', 'Aproveitem só o que é bom: ideia com defeito não entra.'],
  write: ['Reescrita e registro', 'campos escritos', 'Reescrevam uma ideia com as palavras do grupo e registrem onde a IA ajudou e onde errou.'],
  iter: ['Iteração do prompt', 'melhora entre tentativas', 'Refinem o prompt com base no que a primeira resposta mostrou e comparem.'],
};
const CRIT8 = {
  fill: ['Canvas preenchido', 'blocos completos', 'Preencham os 8 blocos com detalhe suficiente: frases curtas demais não bastam.'],
  smart: ['Objetivo SMART', 'critérios atendidos', 'Escrevam um objetivo com número, prazo e detalhe: "Até 90 dias, 20 pessoas usando…".'],
  risks: ['Riscos com resposta', 'riscos com ação combinada', 'Cada risco precisa de uma ação de resposta: o que faremos se acontecer?'],
  plan: ['Plano', 'custo e prazos definidos', 'Informem o custo total em números e um prazo para cada marco.'],
  coh: ['Coerência com o jogo', 'ligações com as salas anteriores', 'O projeto deve falar do mesmo produto, da mesma dor e da mesma persona do jogo.'],
  align: ['Autoavaliação', 'itens marcados', 'Revisem o canvas com honestidade antes de encerrar.'],
};
const CRIT7 = {
  ask: ['Entrevista', 'perguntas feitas', 'Façam as 6 perguntas: cada uma revela um lado diferente da persona.'],
  map: ['Mapa da Empatia', 'anotações nos quadrantes certos', 'Diz é o que ela fala, Faz é o que se observa, Pensa é inferência, Sente é emoção.'],
  mark: ['Dores e ganhos', 'dores e ganhos corretos', 'Dores são frustrações e medos; ganhos são o que ela quer alcançar.'],
  insight: ['Insight', 'campos do insight', 'Escrevam a necessidade, o insight e um "Como poderíamos…?" ligado às dores marcadas.'],
};
const REACT = { ok: ['😍', 'Gostou'], doubt: ['🤔', 'Em dúvida'], no: ['😠', 'Rejeitou'] };
const CRIT5 = {
  card: ['Cartão da ideia', 'campos completos', 'Preencham todos os campos do cartão com pelo menos uma frase completa.'],
  votes: ['Votação', 'pessoas que votaram', 'Todo mundo do grupo precisa votar: a decisão é coletiva.'],
  matrix: ['Matriz impacto x esforço', 'finalistas posicionados', 'Posicionem todos os finalistas na matriz.'],
  why: ['Justificativa', 'texto de justificativa', 'Expliquem por que esta ideia: dor da persona, esforço e primeiro teste.'],
  align: ['Alinhamento com a persona', 'itens da autoavaliação', 'Confiram se a ideia escolhida resolve a dor principal da persona.'],
};

let S = null, ws = null, offset = 0, reconnect = null, scene = null;
const me = { pid: store.get().pid || (crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now()), name: '' };
store.set({ pid: me.pid });
const cls = { code: '', team: '' };
const ui = { lens: 'S', parent: null, editing: null, elab: null, finalSel: null, hatInfo: true };

// ---------- entrada ----------
const normCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
{
  const st = store.get(); const q = new URLSearchParams(location.search);
  $('#jClass').value = normCode(q.get('class') || st.cls || '');
  $('#jTeam').value = st.team || ''; $('#jName').value = st.name || '';
}
$('#joinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#jErr'); err.hidden = true;
  cls.code = normCode($('#jClass').value); cls.team = $('#jTeam').value.trim(); me.name = $('#jName').value.trim();
  try {
    const info = await fetch(`/api/class/${encodeURIComponent(cls.code)}`).then((r) => r.json());
    if (!info.exists) { err.textContent = 'Turma não encontrada. Confira o código com seu professor.'; err.hidden = false; return; }
  } catch { err.textContent = 'Não consegui falar com o servidor.'; err.hidden = false; return; }
  store.set({ cls: cls.code, team: cls.team, name: me.name });
  $('#join').hidden = true; $('#game').hidden = false;
  scene = createScene($('#cv'));
  connect();
});

let wasPaused = false, syncSeen = false;
let sync = { mode: 'livre', unlocked: 0, paused: false, announce: null, timer: null };
// No modo sincronizado, a próxima sala só abre quando o professor libera.
const waitingProf = () => sync.mode === 'sincrono' && (S.phase === 'lobby' ? 1 : S.phase === 'result' ? posOf(S.room) + 1 : 0) > sync.unlocked && ['lobby', 'result'].includes(S.phase);
const waitCard = () => `<div class="card sync-wait">⏳ <b>Aguardando o professor liberar ${S.phase === 'lobby' ? 'a primeira sala' : 'a próxima sala'}.</b><p class="mut small">Enquanto isso, revejam o que fizeram nesta sala e preparem-se para comentar com a turma.</p></div>`;
// ---- aviso sonoro (gerado no navegador; precisa de um toque prévio, o que acontece ao entrar) ----
let audioCtx = null, muted = false;
try { muted = localStorage.getItem('ideatorio:mute') === '1'; } catch { /* ignorar */ }
function audioInit() {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch { /* ignorar */ }
}
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, audioInit, { passive: true }));
function beep(kind = 'msg') {
  if (muted) return;
  audioInit(); if (!audioCtx || audioCtx.state !== 'running') return;
  const notes = kind === 'pause' ? [440, 330] : [880, 1175, 880];
  notes.forEach((f, i) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime + i * 0.22;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    o.connect(g); g.connect(audioCtx.destination); o.start(t0); o.stop(t0 + 0.22);
  });
}
function renderMuteBtn() {
  let b = $('#muteBtn');
  if (!b) { b = document.createElement('button'); b.id = 'muteBtn'; b.className = 'btn sm ghost'; b.type = 'button'; b.style.marginLeft = '8px'; $('#top').appendChild(b); b.onclick = () => { muted = !muted; try { localStorage.setItem('ideatorio:mute', muted ? '1' : '0'); } catch { /* ignorar */ } renderMuteBtn(); if (!muted) beep(); }; }
  b.textContent = muted ? '🔕' : '🔔'; b.title = muted ? 'Som desligado' : 'Som ligado';
}
let dismissedAnn = 0;
function renderSyncBar() {
  const bar = $('#syncBar'); if (!bar) return;
  const ann = sync.announce && sync.announce.ts !== dismissedAnn ? sync.announce : null;
  if (!ann && !sync.timer) { bar.hidden = true; bar.innerHTML = ''; return; }
  bar.hidden = false; bar.className = 'sync-bar' + (ann ? '' : ' timer-only');
  bar.innerHTML = `${ann ? `<span>📢 ${esc(ann.text)}</span>` : ''}${sync.timer ? `<span>⏳ ${esc(sync.timer.label || 'Cronômetro da turma')}: <b id="ctimer"></b></span>` : ''}${ann ? '<button type="button" id="annOk">OK</button>' : ''}`;
  $('#annOk')?.addEventListener('click', () => { dismissedAnn = ann.ts; renderSyncBar(); });
  tick();
}
function syncBanner() {
  let h = '';
  if (sync.mode === 'sincrono') h += `<div class="sync-chip">🎓 Aula sincronizada · sala liberada até a ${sync.unlocked >= ORDER.length + 1 ? 'final' : sync.unlocked || '—'}</div>`;
  return h;
}

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws/team?class=${encodeURIComponent(cls.code)}&team=${encodeURIComponent(cls.team)}&teamName=${encodeURIComponent(cls.team)}`);
  ws.onopen = () => { $('#conn').hidden = true; ws.send(JSON.stringify({ t: 'hello', pid: me.pid, name: me.name })); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') {
      const prevProv = S?.provocation?.n, prevJudge = S?.lastJudge?.ts;
      S = m.s; offset = S.now - Date.now();
      const prevAnn = sync.announce?.ts; sync = m.sync || sync;
      if (syncSeen && sync.announce && sync.announce.ts !== prevAnn) { toast(`📢 Professor: ${sync.announce.text}`); beep('msg'); }
      if (syncSeen && sync.paused && !wasPaused) beep('pause'); wasPaused = sync.paused; syncSeen = true;
      $('#pauseOv').hidden = !sync.paused; renderSyncBar();
      if (S.provocation && S.provocation.n !== prevProv && prevProv !== undefined) toast(`💡 ${S.provocation.by} provoca: ${S.provocation.text}`);
      if (S.lastJudge && S.lastJudge.ts !== prevJudge && prevJudge !== undefined) toast(`⚠️ Julgamento! ${nameOf(S.lastJudge.pid)} criticou cedo demais (−2)`, true);
      render();
    }
    if (m.t === 'error') toast(m.error, true);
    if (m.t === 'fatal') { toast(m.error, true); ws.onclose = null; ws.close(); $('#game').hidden = true; $('#join').hidden = false; const err = $('#jErr'); err.textContent = m.error; err.hidden = false; }
  };
  ws.onclose = () => { $('#conn').hidden = false; clearTimeout(reconnect); reconnect = setTimeout(connect, 1500); };
}
const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

// ---------- helpers ----------
const member = (pid) => S.members.find((m) => m.pid === pid);
const nameOf = (pid) => member(pid)?.name || '?';
const holder = (role) => { const n = S.members.length; const shift = Math.max(0, posOf(S.room) - 1); return S.members[(ROLES.indexOf(role) + shift) % n]; };
const canDo = (role) => { const h = holder(role); return !h || h.pid === me.pid || !S.online.includes(h.pid); };
const myRoles = () => ROLES.filter((r) => holder(r)?.pid === me.pid);
const remaining = () => Math.max(0, (S.timerEnd - (Date.now() + offset)) / 1000);
const roomIdeas = (room = S.room) => S.ideas.filter((i) => i.room === room);
const ideaById = (id) => S.ideas.find((i) => i.id === +id);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const myHat = () => HAT_KEYS[(S.members.findIndex((m) => m.pid === me.pid) + S.hatShift) % 6];
const isOracleRaw = (i) => i.source === 'oracle' && !i.curated;

function toast(msg, bad = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

// ---------- render ----------
let lastStage = '';
function render() {
  if (!S) return;
  const stageKey = `${S.room}:${S.phase}`, changed = lastStage && lastStage !== stageKey;
  lastStage = stageKey;
  if (changed) panelTop = true;
  document.documentElement.style.setProperty('--acc', ROOMS[S.room]?.color || '#ffd43b');
  scene.setState(S, me);
  renderTop();
  renderMuteBtn();
  renderPanel();
}

function renderTop() {
  const pos = posOf(S.room);
  const steps = ['L', ...ORDER.map((_, i) => i + 1), '🏆'].map((l, i) => {
    const cls_ = i < pos || S.phase === 'final' ? 'done' : i === pos ? 'now' : '';
    return `<div class="step ${cls_}" title="${i === 0 ? 'Lobby' : i === ORDER.length + 1 ? 'Cofre' : ROOMS[ORDER[i - 1]].name}">${i < pos && i > 0 ? '✓' : l}</div>`;
  }).join('');
  $('#top').innerHTML = `<div class="brand">💡 Ideatório</div><div class="team">${esc(S.name)} · turma ${esc(S.classCode)}</div><div class="steps">${steps}</div><div class="score-pill">⭐ ${S.total} pts</div>`;
}

const panel = $('#panel');
let panelTop = false; // quando a fase muda, o painel volta ao início
function renderPanel() {
  const act = document.activeElement;
  const keep = {};
  panel.querySelectorAll('input[id],textarea[id],select[id]').forEach((el) => {
    if (el.readOnly || el.disabled) return; // campos só de leitura sempre refletem o servidor
    keep[el.id] = { v: el.value, focus: el === act, s: el.selectionStart, e: el.selectionEnd, k: el.hasAttribute('data-keep') };
  });
  const st = panel.scrollTop;
  panel.innerHTML = buildPanel();
  for (const [id, k] of Object.entries(keep)) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (k.k || k.focus) el.value = k.v;
    if (k.focus) { el.focus(); try { el.setSelectionRange(k.s, k.e); } catch { /* ignorar */ } }
  }
  panel.scrollTop = panelTop ? 0 : st;
  if (panelTop) {
    panelTop = false;
    // celular: o painel fica abaixo da cena; leva a tela até o início das ações
    if (window.matchMedia('(max-width: 920px)').matches) panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  tick();
}

function tick() {
  const el = $('#timerTxt'); if (!el || !S) return;
  const left = remaining();
  el.textContent = S.timerEnd ? (left > 0 ? fmt(left) : '⏰ Tempo!') : '';
  el.classList.toggle('low', !!S.timerEnd && left < 30);
  const ct = $('#ctimer');
  if (ct && sync.timer) { const l = Math.max(0, (sync.timer.end - (Date.now() + offset)) / 1000); ct.textContent = l > 0 ? fmt(l) : '⏰ Tempo!'; }
  const bar = $('#tbar'); if (bar) bar.style.width = S.timerTotal ? `${Math.min(100, (left / S.timerTotal) * 100)}%` : '0%';
}
setInterval(tick, 500);

// ---------- blocos de HTML ----------
function briefCard(open = true) {
  const b = S.briefing;
  return `<details class="card brief" ${open ? 'open' : ''}><summary>📋 Briefing: ${esc(b.titulo)}</summary>
    <p><b>Persona:</b> ${esc(b.persona)}</p><p><b>Contexto:</b> ${esc(b.contexto)}</p>
    <p><b>Dor:</b> ${esc(b.dor)}</p><p><b>Restrição:</b> ${esc(b.restricao)}</p></details>`;
}

function membersBar() {
  const rid = S.room;
  return `<div class="members">${S.members.map((m) => {
    const on = S.online.includes(m.pid);
    const n = rid >= 1 && rid <= 4 ? roomIdeas().filter((i) => i.author === m.pid && !isOracleRaw(i)).length : 0;
    const roles = ORDER.includes(S.room) ? ROLES.filter((r) => holder(r)?.pid === m.pid).map((r) => ROLE_EMOJI[r]).join('') : '';
    return `<span class="mem ${on ? '' : 'off'}" style="--c:${m.color}"><i class="dot"></i>${esc(m.name)}${m.pid === me.pid ? ' (você)' : ''} ${roles}${n ? `<span class="n">${n}</span>` : ''}</span>`;
  }).join('')}</div>`;
}

function rolesCard() {
  const mine = myRoles();
  return `<div class="card small"><b>Seus papéis nesta sala:</b> ${mine.length ? mine.map((r) => `${ROLE_EMOJI[r]} ${r}`).join(' · ') : '<span class="mut">nenhum (você contribui com ideias)</span>'}
    <div class="mut" style="margin-top:4px">${mine.map((r) => `${ROLE_EMOJI[r]} ${ROLE_INFO[r]}`).join('<br>')}</div>
    <div class="mut" style="margin-top:6px">${ROLES.map((r) => `${ROLE_EMOJI[r]} ${r}: <b>${esc(holder(r)?.name || '-')}</b>`).join(' · ')}</div></div>`;
}

function ideaCard(i, o = {}) {
  const m = member(i.author);
  const raw = isOracleRaw(i);
  const canEdit = i.author === me.pid || canDo('Curador');
  const editing = ui.editing === i.id;
  const phase = S.phase;
  const tools = [];
  if (canEdit && ['diverge', 'organize'].includes(phase)) {
    tools.push(`<button class="btn sm" data-act="edit" data-id="${i.id}">${raw ? '✅ Curar' : '✏️ Editar'}</button>`);
    tools.push(`<button class="btn sm ghost" data-act="del" data-id="${i.id}">🗑️</button>`);
  }
  if (phase === 'organize' && S.room <= 4 && canDo('Escriba')) tools.push(`<button class="btn sm" data-act="elab" data-id="${i.id}">📝 Detalhar</button>`);
  if (phase === 'organize' && S.room === 1 && canDo('Curador')) {
    const on = S.picks.includes(i.id);
    tools.push(`<button class="btn sm ${on ? 'primary' : ''}" data-act="pick" data-id="${i.id}">${on ? '⭐ Escolhida' : '☆ Escolher'}</button>`);
  }
  if (phase === 'organize' && [1, 4].includes(S.room)) {
    if (canDo('Curador')) tools.push(`<input class="tagin" list="themes" id="tag-${i.id}" value="${esc(i.tag)}" placeholder="tema…" data-tag="${i.id}" style="width:130px;margin:0;padding:4px 8px">`);
  }
  const det = i.det && (i.det.who || i.det.how || i.det.diff)
    ? `<div class="det"><b>Para quem:</b> ${esc(i.det.who)}<br><b>Como funciona:</b> ${esc(i.det.how)}<br><b>Diferencial:</b> ${esc(i.det.diff)}</div>` : '';
  const elabForm = ui.elab === i.id && phase === 'organize' ? `<div class="det">
      <label>Para quem?<input id="el-who-${i.id}" data-keep value="${esc(i.det?.who || '')}"></label>
      <label>Como funciona?<input id="el-how-${i.id}" data-keep value="${esc(i.det?.how || '')}"></label>
      <label>Qual o diferencial?<input id="el-diff-${i.id}" data-keep value="${esc(i.det?.diff || '')}"></label>
      <div class="row"><button class="btn sm primary" data-act="save-elab" data-id="${i.id}">Salvar detalhes</button><button class="btn sm ghost" data-act="cancel-elab">Cancelar</button></div></div>` : '';
  return `<div class="idea ${raw ? 'oracle' : ''}" style="--c:${m?.color || '#ffd43b'}">
    <div class="meta"><b>${esc(m?.name || '?')}</b>
      ${raw ? '<span class="badge o">🔮 Oráculo · vale 50%</span>' : i.source === 'oracle' ? '<span class="badge c">🔮→✅ curada</span>' : ''}
      ${i.hat ? `<span class="badge" style="background:${HATS[i.hat].color};color:${['branco', 'amarelo'].includes(i.hat) ? '#222' : '#fff'}">Chapéu ${HATS[i.hat].name}</span>` : ''}
      ${i.lens ? `<span class="badge t">${i.lens} · ${LENSES[i.lens].name}</span>` : ''}
      ${i.tag && !i.lens && !i.hat ? `<span class="badge t">${esc(i.tag)}</span>` : ''}
      ${i.slot !== undefined ? `<span class="badge">Quadro ${i.slot + 1}</span>` : ''}</div>
    ${editing ? `<textarea id="edit-${i.id}" data-keep>${esc(i.text)}</textarea><div class="row"><button class="btn sm primary" data-act="save-edit" data-id="${i.id}">Salvar</button><button class="btn sm ghost" data-act="cancel-edit">Cancelar</button></div>` : `<p>${esc(i.text)}</p>`}
    ${det}${elabForm}
    ${tools.length && !editing ? `<div class="tools">${tools.join('')}</div>` : ''}</div>`;
}

function checklist() {
  const labels = CHECKS[S.room] || CHECKS.default;
  const cur = S.check[S.room] || [false, false, false];
  const can = canDo('Curador');
  return `<div class="card checks"><h3>✅ Autoavaliação ${can ? '' : '<span class="mut small">(Curador marca)</span>'}</h3>
    ${labels.map((l, i) => `<label><input type="checkbox" data-check="${i}" ${cur[i] ? 'checked' : ''} ${can ? '' : 'disabled'}> ${esc(l)}</label>`).join('')}
    <div class="mut small">O professor pode revisar esta autoavaliação.</div></div>`;
}

function oracleBtn(extra = '') {
  return `<button class="btn" data-act="oracle" ${extra}>🔮 Oráculo (−${ORACLE_COST} pts)</button>`;
}

function toolsRowDiverge() {
  const bits = [];
  if (S.room <= 4) bits.push(oracleBtn());
  if (canDo('Provocador')) bits.push('<button class="btn" data-send=\'{"t":"provoke"}\'>💡 Provocar</button>');
  if (canDo('Facilitador') && S.room <= 4) {
    bits.push(`<select id="judgeSel" style="width:auto;margin:0"><option value="">⚠️ Julgamento! em…</option>${S.members.filter((m) => m.pid !== me.pid).map((m) => `<option value="${m.pid}">${esc(m.name)}</option>`).join('')}</select>`);
  }
  return `<div class="row">${bits.join('')}</div>`;
}

function facilBtn(label, msg, cls_ = 'primary') {
  if (canDo('Facilitador') || (S.timerEnd && remaining() < -10)) return `<button class="btn ${cls_} big" data-send='${JSON.stringify(msg)}'>${label}</button>`;
  return `<div class="card small mut">⏳ Aguardando o Facilitador (${esc(holder('Facilitador')?.name || '-')}).</div>`;
}

// ---------- painel por fase ----------
function buildPanel() {
  const R = ROOMS[S.room];
  const phaseName = { lobby: 'Lobby', intro: 'Chegada', diverge: S.room === 5 ? 'Votação' : S.room === 6 ? 'Prototipar' : S.room === 7 ? 'Entrevista' : S.room === 8 ? 'Fundamentos' : S.room === 9 ? 'Montar o prompt' : 'Fase divergente', organize: S.room === 5 ? 'Matriz e cartão' : S.room === 6 ? 'Validar' : S.room === 7 ? 'Mapa da Empatia' : S.room === 8 ? 'Plano do projeto' : S.room === 9 ? 'Revisar a resposta' : 'Organização', result: 'Resultado', final: 'Cofre' }[S.phase];
  const head = `<div class="ph"><span class="chip room">${ORDER.includes(S.room) ? `Sala ${posOf(S.room)} · ${R.name}` : S.room === FINAL_ROOM ? 'Cofre 🏆' : 'Lobby'}</span><span class="chip">${phaseName}</span>
    <span class="timer" id="timerTxt"></span></div>${['diverge', 'organize'].includes(S.phase) ? '<div class="tbar"><i id="tbar"></i></div>' : ''}`;
  const prov = S.provocation && ['diverge', 'organize'].includes(S.phase) ? `<div class="prov">💡 ${esc(S.provocation.by)} provoca: ${esc(S.provocation.text)}</div>` : '';
  const themes = `<datalist id="themes">${THEME_SUGGESTIONS.map((t) => `<option value="${t}">`).join('')}${[...new Set(S.ideas.map((i) => i.tag).filter(Boolean))].map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`;
  let body = '';
  switch (S.phase) {
    case 'lobby': body = viewLobby(); break;
    case 'intro': body = viewIntro(); break;
    case 'diverge': body = viewDiverge(); break;
    case 'organize': body = viewOrganize(); break;
    case 'result': body = viewResult(); break;
    case 'final': body = viewFinal(); break;
  }
  return head + syncBanner() + prov + hmwBanner() + (S.phase !== 'lobby' && S.phase !== 'final' ? membersBar() : '') + body + themes;
}

function viewLobby() {
  return `${briefCard(true)}
    <div class="card"><h3>🏢 Como funciona</h3>
      <ul><li>9 salas: imersão, técnicas de criatividade, prototipação, plano do projeto e IA generativa. Para subir de andar é preciso ao menos <b>1 estrela</b> (50 pts).</li>
      <li>Cada sala vale até <b>100 pontos</b>: fluência, flexibilidade, originalidade, elaboração e aderência ao briefing.</li>
      <li>Papéis rotativos: ⏱️ Facilitador · ✍️ Escriba · 💡 Provocador · 🗂️ Curador.</li>
      <li>🔮 O Oráculo (IA) ajuda, mas custa ${ORACLE_COST} pts e suas ideias valem 50% até vocês as <b>curarem</b>.</li></ul></div>
    <div class="card"><h3>👥 Seu grupo (${S.members.length})</h3>${membersBar()}
      <p class="mut small">Convide os colegas: turma <b>${esc(S.classCode)}</b>, grupo <b>${esc(S.name)}</b>.</p></div>
    ${waitingProf() ? waitCard() : '<button class="btn primary big" data-send=\'{"t":"start"}\'>Entrar no elevador ▶</button>'}`;
}

function viewIntro() {
  const T = ROOM_TEXT[S.room], R = ROOMS[S.room];
  return `<div class="card"><h3>🎯 ${esc(R.tech)}</h3><p>${esc(T.resumo)}</p><ul>${T.regras.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
    ${briefCard(S.room === ORDER[0])}${rolesCard()}${facilBtn('Começar a fase ▶', { t: 'begin' })}`;
}

// --- divergente ---
function viewDiverge() {
  const r = S.room, T = ROOM_TEXT[r];
  const info = `<p class="mut small">${esc(T.diverge)}</p>`;
  const next = r === 5 ? '' : facilBtn('Ir para a organização ▶', { t: 'toOrganize' }, 'good');
  if (r === 1) return `${info}${briefCard(false)}${composer('Escreva uma ideia e tecle Enter…')}${toolsRowDiverge()}${listIdeas()}${next}`;
  if (r === 2) return `${info}${briefCard(false)}${pickSelector()}${lensSelector()}${composer('Como ficaria a ideia com esta lente?')}${toolsRowDiverge()}${groupedByParent()}${next}`;
  if (r === 3) {
    const h = HATS[myHat()];
    return `${info}${briefCard(false)}<div class="card hatbox"><span class="hatdot" style="background:${h.color}"></span><div><b>Seu chapéu: ${h.name}</b><br><span class="mut small">${h.focus}</span></div>
      ${canDo('Facilitador') ? '<button class="btn sm" style="margin-left:auto" data-send=\'{"t":"rotate"}\'>↻ Trocar chapéus</button>' : ''}</div>
      ${pickSelector()}${composer('Seu comentário, pensando com o seu chapéu…')}${toolsRowDiverge()}${groupedByParent()}${next}`;
  }
  if (r === 4) return `${info}${briefCard(false)}<div class="card"><h3>🎲 Analogia sorteada</h3><p style="font-size:18px;font-weight:900;color:var(--acc)">${esc(S.analogy)}</p>
      <p class="mut small">Como o problema da persona se resolveria "${esc(S.analogy.toLowerCase())}"?</p></div>${toolsRowDiverge()}${slotsView()}${next}`;
  if (r === 9) return viewAi();
  if (r === 8) return viewPmc();
  if (r === 7) return viewInterview();
  if (r === 6) return viewProto();
  return viewVoting();
}

function composer(ph) {
  return `<div class="card"><textarea id="ideaText" data-keep placeholder="${esc(ph)}" maxlength="280"></textarea>
    <div class="row end"><span class="mut small grow">Enter adiciona · Shift+Enter quebra linha</span><button class="btn primary" data-act="add-idea">Adicionar</button></div></div>`;
}

function listIdeas() {
  const list = roomIdeas().slice().reverse();
  return `<h4>Ideias do grupo (${list.length})</h4><div>${list.map((i) => ideaCard(i)).join('') || '<p class="mut">Nenhuma ideia ainda. Comecem!</p>'}</div>`;
}

function pickSelector() {
  if (!S.picks.length) return '<div class="card">Nenhuma ideia ⭐ foi escolhida na Sala 1.</div>';
  if (!S.picks.includes(ui.parent)) ui.parent = S.picks[0];
  return `<div class="card"><b>Ideia em foco:</b><div class="pills">${S.picks.map((id) => `<button class="pill ${ui.parent === id ? 'on' : ''}" data-act="parent" data-id="${id}">${esc(ideaById(id)?.text || '')}</button>`).join('')}</div></div>`;
}

function lensSelector() {
  return `<div class="card"><b>Lente SCAMPER:</b><div class="pills">${Object.entries(LENSES).map(([k, l]) => `<button class="pill lens ${ui.lens === k ? 'on' : ''}" data-act="lens" data-k="${k}">${k}<br><span class="small">${l.name}</span></button>`).join('')}</div>
    <div class="mut small">${esc(LENSES[ui.lens].hint)}</div></div>`;
}

function groupedByParent() {
  const list = roomIdeas();
  return S.picks.map((id) => {
    const items = list.filter((i) => i.parent === id).reverse();
    return `<div class="group"><h4>↳ ${esc(ideaById(id)?.text || '')}</h4>${items.map((i) => ideaCard(i)).join('') || '<p class="mut small">Sem contribuições ainda.</p>'}</div>`;
  }).join('');
}

function slotsView() {
  const cells = Array.from({ length: 8 }, (_, n) => {
    const idea = roomIdeas().find((i) => i.slot === n);
    if (idea) { const m = member(idea.author); return `<div class="slot full" style="--c:${m?.color}"><span class="num">${n + 1}</span>${ideaCard(idea)}</div>`; }
    return `<div class="slot"><span class="num">${n + 1}</span><textarea id="slot-${n}" data-keep placeholder="Esboço ${n + 1}…" maxlength="280"></textarea><button class="btn sm primary" data-act="add-slot" data-slot="${n}">Preencher</button></div>`;
  });
  return `<h4>Os 8 quadros (${roomIdeas().length}/8)</h4><div class="slots">${cells.join('')}</div>`;
}

// --- sala 5: votação ---
function candidates() { return S.ideas.filter((i) => i.room <= 5 && (i.source !== 'oracle' || i.curated)); }
function viewVoting() {
  const cur = canDo('Curador');
  if (!S.votingOpen) {
    if (!ui.finalSel) ui.finalSel = new Set();
    const list = candidates();
    return `<p class="mut small">${esc(ROOM_TEXT[5].diverge)}</p>${briefCard(false)}
      <div class="card"><h3>🏁 Escolha de finalistas (${ui.finalSel.size}/5)</h3>
      ${cur ? '<p class="mut small">Marque de 2 a 5 ideias para a votação.</p>' : `<p class="mut small">Aguardando o Curador (${esc(holder('Curador')?.name || '-')}) escolher os finalistas.</p>`}
      ${list.map((i) => `<label style="display:flex;gap:8px;align-items:flex-start;font-weight:600;color:var(--txt)"><input type="checkbox" data-final="${i.id}" style="width:auto;margin-top:4px" ${ui.finalSel.has(i.id) ? 'checked' : ''} ${cur ? '' : 'disabled'}> <span><span class="badge">${i.tag === 'Última hora' ? 'Última hora' : 'Sala ' + posOf(i.room)}</span> ${esc(i.text)}</span></label>`).join('') || '<p class="mut">Nenhuma ideia disponível.</p>'}
      ${cur ? `<div class="row end"><button class="btn primary" data-act="open-vote">Abrir votação</button></div>` : ''}</div>
      <div class="card ${list.length < 2 ? 'sync-wait' : ''}"><h3>➕ Ideia de última hora</h3>
        <p class="mut small">${list.length < 2 ? '⚠️ Há menos de 2 ideias disponíveis para votar. Escrevam aqui as ideias que faltam (qualquer pessoa do grupo pode) e depois o Curador abre a votação.' : 'Faltou alguma ideia? Qualquer pessoa pode registrar mais uma antes de abrir a votação.'}</p>
        <textarea id="lateIdea" data-keep maxlength="280" placeholder="Escreva uma ideia para o desafio…"></textarea>
        <div class="row end"><button class="btn primary" data-act="add-late">Adicionar ideia</button></div></div>`;
  }
  const mine = S.votes[me.pid] || {};
  const used = Object.values(mine).reduce((a, b) => a + b, 0);
  const tot = (id) => Object.values(S.votes).reduce((a, v) => a + (v[id] || 0), 0);
  const max = Math.max(1, ...S.finalists.map(tot));
  return `<p class="mut small">Cada pessoa tem 3 pontos. Pontos usados por você: <b>${used}/3</b></p>
    ${S.finalists.map((id, n) => { const i = ideaById(id); return `<div class="card"><b>#${n + 1}</b> ${esc(i?.text || '')}
      <div class="vote"><button class="btn sm" data-act="vote" data-id="${id}" data-d="-1">−</button><span class="dots">${'●'.repeat(mine[id] || 0)}${'○'.repeat(Math.max(0, 3 - (mine[id] || 0)))}</span>
      <button class="btn sm primary" data-act="vote" data-id="${id}" data-d="1">+</button>
      <div class="vbar"><i style="width:${(tot(id) / max) * 100}%"></i></div><b>${tot(id)}</b></div></div>`; }).join('')}
    ${facilBtn('Ir para a matriz ▶', { t: 'toOrganize' }, 'good')}`;
}

// --- sala 9: Oficina do Oráculo ---
function aiPromptText(picks) {
  return Object.keys(AI_PIECES).map((k) => S.aiOptions[k].find((o) => o.id === picks[k])?.text).filter(Boolean).join('\n');
}
function aiPieces(editable) {
  const a = S.ai;
  return Object.entries(AI_PIECES).map(([k, p]) => {
    const mine = canDo(p.role) && editable;
    return `<div class="card"><h3>${p.name} <span class="mut small">(${p.role}${mine ? '' : ': só leitura'})</span></h3><p class="mut small">${esc(p.hint)}</p>
      ${S.aiOptions[k].map((o) => `<button class="opt ${a.picks[k] === o.id ? 'sel' : ''}" ${mine ? '' : 'disabled'} data-act="ai-pick" data-piece="${k}" data-opt="${o.id}">${esc(o.text)}</button>`).join('')}</div>`;
  }).join('');
}
function viewAi() {
  const a = S.ai, org = S.phase === 'organize', n = a.rounds.length, last = a.rounds[n - 1];
  const fac = canDo('Facilitador'), ready = Object.keys(AI_PIECES).every((k) => a.picks[k]);
  const send = n < AI_MAX_ROUNDS && (!org || n === 1)
    ? (fac ? `<button class="btn primary big" ${ready ? '' : 'disabled'} data-send='{"t":"aiSend"}'>🤖 Enviar ${n ? 'novo prompt' : 'o prompt'} ao Oráculo</button>${ready ? '' : '<p class="mut small">Escolham as 5 peças para enviar.</p>'}` : '<p class="mut small">⏳ O Facilitador envia o prompt ao Oráculo.</p>')
    : '';
  const prompt = `<div class="card"><b>📝 Prompt montado</b><pre class="prompt">${esc(aiPromptText(a.picks)) || 'Escolham as peças acima…'}</pre></div>`;
  const resp = last ? `<div class="card"><h3>🤖 Resposta do Oráculo (tentativa ${n}/${AI_MAX_ROUNDS})</h3>
    ${last.items.map((it) => {
      const v = a.verdicts[it.id] || '', kept = a.keep.includes(it.id);
      const tools = org ? `<div class="qbtns">${canDo('Provocador') ? `<select data-aiv="${it.id}"><option value="">Julgar…</option>${Object.entries(AI_VERDICTS).map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : (v ? `<span class="badge t">${esc(AI_VERDICTS[v])}</span>` : '')}
        <button class="btn xs ${kept ? 'primary' : ''}" ${canDo('Curador') ? '' : 'disabled'} data-act="ai-keep" data-id="${it.id}">${kept ? '⭐ Aproveitada' : '☆ Aproveitar'}</button></div>` : '';
      return `<div class="note">${esc(it.text)}${tools}</div>`;
    }).join('')}</div>` : '';
  if (!org) return `<p class="mut small">${esc(ROOM_TEXT[9].diverge)}</p>${briefCard(false)}${aiPieces(true)}${prompt}${send}${resp}${last ? facilBtn('Revisar a resposta ▶', { t: 'toOrganize' }, 'good') : ''}`;
  const w = canDo('Escriba'), ro = w ? '' : 'readonly';
  const writing = `<div class="card"><h3>✍️ Reescrita e registro ${w ? '' : '<span class="mut small">(o Escriba escreve)</span>'}</h3>
    <label>Reescrevam uma ideia aproveitada com as palavras do grupo<textarea id="aiw-rewrite" data-aiw="rewrite" ${ro}>${esc(a.rewrite)}</textarea></label>
    <label>Onde a IA ajudou e onde errou?<textarea id="aiw-note" data-aiw="note" ${ro}>${esc(a.note)}</textarea></label></div>`;
  const refine = n === 1 ? `<details class="card" open><summary>🔧 Refinar o prompt (2ª e última tentativa)</summary>${aiPieces(true)}${prompt}${send}</details>` : `<details class="card"><summary>📝 Prompts usados</summary>${a.rounds.map((r, i) => `<p class="mut small">Tentativa ${i + 1}: qualidade ${r.quality}/5</p><pre class="prompt">${esc(aiPromptText(r.picks))}</pre>`).join('')}</details>`;
  return `<p class="mut small">${esc(ROOM_TEXT[9].organize)}</p>${resp}${writing}${refine}${facilBtn('Encerrar sala e ver pontos ▶', { t: 'finish' }, 'good')}`;
}

// --- sala 8: Project Model Canvas ---
function pmcSug() {
  const p = S.pmc, e = S.emp;
  const T = S.tests[S.version] || {};
  const objections = S.personas.map((x) => (T[x.id] && T[x.id].r !== 'ok' ? T[x.id].lines[0] : '')).filter(Boolean);
  return {
    just: e.insight || (S.card.problem ? `${S.card.problem}. ${e.need || ''}`.trim() : ''),
    product: [S.card.solution, S.proto.name ? `(protótipo testado: ${S.proto.name})` : ''].filter(Boolean).join(' '),
    stake: [S.card.persona || S.briefing.persona, ...S.personas.map((x) => x.name)].filter(Boolean).join(', '),
    deliv: S.proto.steps.filter(Boolean).slice(0, 3),
    risks: objections.slice(0, 3).map((o) => ({ r: o.replace(/[“”"]/g, ''), a: '' })),
  };
}
function pmcField(label, key, hint, role, o = {}) {
  const w = canDo(role), v = S.pmc[key], sug = pmcSug()[key];
  const tag = `<span class="mut small">(${role}${w ? '' : ': só leitura'})</span>`;
  const input = o.line ? `<input id="pm-${key}" data-pmc="${key}" ${w ? '' : 'readonly'} value="${esc(v)}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}>` : `<textarea id="pm-${key}" data-pmc="${key}" ${w ? '' : 'readonly'}>${esc(v)}</textarea>`;
  const btn = w && sug && !v ? `<button class="btn sm" data-act="pmc-sug" data-k="${key}">💡 Usar sugestão do jogo</button>` : '';
  return `<div class="card"><h3>${label} ${tag}</h3><p class="mut small">${esc(hint)}</p>${input}${btn}</div>`;
}
function viewPmc() {
  const org = S.phase === 'organize', p = S.pmc, sug = pmcSug();
  const base = `${pmcField('📌 Justificativa', 'just', 'Por que este projeto existe? Qual dor e qual insight o justificam?', 'Escriba')}
    ${pmcField('🎯 Objetivo SMART', 'goal', 'Específico, mensurável, atingível, relevante e com prazo. Ex.: "Até 90 dias, 20 pessoas usando a solução, com 80% de satisfação."', 'Escriba', { line: true })}
    ${pmcField('📦 Produto', 'product', 'O que será entregue ao usuário, em uma frase clara?', 'Escriba')}
    ${pmcField('🤝 Stakeholders', 'stake', 'Quem é afetado ou precisa participar? Persona, parceiros, quem decide.', 'Curador')}`;
  if (!org) return `<p class="mut small">${esc(ROOM_TEXT[8].diverge)}</p>${base}${facilBtn('Montar o plano do projeto ▶', { t: 'toOrganize' }, 'good')}`;
  const cur = canDo('Curador'), pro = canDo('Provocador'), fac = canDo('Facilitador');
  const deliv = `<div class="card"><h3>📬 Entregas (3) <span class="mut small">(Curador${cur ? '' : ': só leitura'})</span></h3><p class="mut small">O que precisa ficar pronto para o produto existir?</p>
    ${[0, 1, 2].map((i) => `<input id="pm-deliv-${i}" data-pmcarr="deliv" ${cur ? '' : 'readonly'} maxlength="160" placeholder="Entrega ${i + 1}" value="${esc(p.deliv[i])}">`).join('')}
    ${cur && sug.deliv.length && !p.deliv.some(Boolean) ? '<button class="btn sm" data-act="pmc-sug" data-k="deliv">💡 Usar os passos do protótipo</button>' : ''}</div>`;
  const risks = `<div class="card"><h3>⚠️ Riscos e respostas <span class="mut small">(Provocador${pro ? '' : ': só leitura'})</span></h3><p class="mut small">O que pode dar errado? E o que faremos se acontecer?</p>
    ${Array.from({ length: PMC_RISCOS }, (_, i) => `<label>Risco ${i + 1}<input id="pm-r-${i}" data-pmcarr="risks" ${pro ? '' : 'readonly'} maxlength="200" value="${esc(p.risks[i].r)}"></label><label>Ação de resposta<input id="pm-a-${i}" data-pmcarr="risks" ${pro ? '' : 'readonly'} maxlength="200" value="${esc(p.risks[i].a)}"></label>`).join('')}
    ${pro && sug.risks.length && !p.risks.some((x) => x.r) ? '<button class="btn sm" data-act="pmc-sug" data-k="risks">💡 Usar objeções das personas</button>' : ''}</div>`;
  const time = `<div class="card"><h3>🗓️ Marcos do prazo <span class="mut small">(Facilitador${fac ? '' : ': só leitura'})</span></h3>
    ${Array.from({ length: PMC_MARCOS }, (_, i) => `<div class="row"><input id="pm-w-${i}" data-pmcarr="time" ${fac ? '' : 'readonly'} maxlength="120" placeholder="Marco ${i + 1}" value="${esc(p.time[i].what)}" style="flex:2"><input id="pm-t-${i}" data-pmcarr="time" ${fac ? '' : 'readonly'} maxlength="40" placeholder="Quando (ex.: semana 4)" value="${esc(p.time[i].when)}" style="flex:1"></div>`).join('')}</div>`;
  const cost = `<div class="card"><h3>💰 Custos <span class="mut small">(Facilitador${fac ? '' : ': só leitura'})</span></h3>
    <label>O que gera custo?<textarea id="pm-costItems" data-pmc="costItems" ${fac ? '' : 'readonly'}>${esc(p.costItems)}</textarea></label>
    <label>Custo total estimado (R$)<input id="pm-costTotal" data-pmc="costTotal" inputmode="numeric" ${fac ? '' : 'readonly'} maxlength="20" value="${esc(p.costTotal)}"></label></div>`;
  return `<p class="mut small">${esc(ROOM_TEXT[8].organize)}</p>
    <details class="card"><summary>📋 Fundamentos do projeto</summary><p><b>Justificativa:</b> ${esc(p.just)}</p><p><b>Objetivo:</b> ${esc(p.goal)}</p><p><b>Produto:</b> ${esc(p.product)}</p><p><b>Stakeholders:</b> ${esc(p.stake)}</p></details>
    ${deliv}${risks}${time}${cost}${checklist()}${facilBtn('Encerrar sala e ver pontos ▶', { t: 'finish' }, 'good')}`;
}

// --- sala 7: imersão ---
function hmwBanner() {
  if (!S.emp || !S.emp.hmw || S.room === 7 || !ORDER.includes(S.room) || ['lobby', 'final'].includes(S.phase)) return '';
  return `<div class="card hmw"><b>🧭 Nosso norte (da Imersão)</b><p>${esc(S.emp.hmw)}</p></div>`;
}
function noteLine(n) { return `<div class="note"><span class="mut small">${esc(EMP_QUESTIONS.find((q) => q.id === n.q).text)}</span><br>${esc(n.text)}</div>`; }
function viewInterview() {
  const e = S.emp, prov = canDo('Provocador');
  const qs = EMP_QUESTIONS.map((q) => {
    const done = e.asked.includes(q.id);
    return `<button class="btn sm ${done ? '' : 'primary'}" ${done || !prov ? 'disabled' : ''} data-act="emp-ask" data-q="${q.id}">${done ? '✔ ' : '❓ '}${esc(q.text)}</button>`;
  }).join('');
  const who = S.briefing.persona.split(',')[0];
  return `<p class="mut small">${esc(ROOM_TEXT[7].diverge)}</p>${briefCard(true)}
    <div class="card"><h3>🎤 Entrevista com ${esc(who)} ${prov ? '' : '<span class="mut small">(o Provocador pergunta)</span>'}</h3><div class="qlist">${qs}</div></div>
    <div class="card"><h3>📓 Caderno de campo (${e.notes.length})</h3>${e.notes.length ? e.notes.slice().reverse().map(noteLine).join('') : '<p class="mut small">Ainda sem anotações. Façam a primeira pergunta.</p>'}</div>
    ${e.asked.length >= MIN_ASKED ? facilBtn('Montar o Mapa da Empatia ▶', { t: 'toOrganize' }, 'good') : `<p class="mut small">Façam pelo menos ${MIN_ASKED} perguntas para avançar (${e.asked.length}/${MIN_ASKED}).</p>`}`;
}
function viewMap() {
  const e = S.emp, esc_ = canDo('Escriba'), cur = canDo('Curador');
  const nid = (id) => e.notes.find((n) => n.id === id);
  const quadBtns = (n) => esc_ ? `<div class="qbtns">${Object.entries(QUADS).map(([k, q]) => `<button class="btn xs ${e.map[n.id] === k ? 'primary' : ''}" data-act="emp-place" data-id="${n.id}" data-quad="${k}" title="${esc(q.name)}">${q.emoji}</button>`).join('')}${e.map[n.id] ? `<button class="btn xs" data-act="emp-place" data-id="${n.id}" data-quad="">✕</button>` : ''}</div>` : '';
  const markBtns = (n) => cur ? `<div class="qbtns"><button class="btn xs ${e.pains.includes(n.id) ? 'primary' : ''}" data-act="emp-mark" data-id="${n.id}" data-kind="${e.pains.includes(n.id) ? '' : 'dor'}">🔴 Dor</button><button class="btn xs ${e.gains.includes(n.id) ? 'primary' : ''}" data-act="emp-mark" data-id="${n.id}" data-kind="${e.gains.includes(n.id) ? '' : 'ganho'}">🟢 Ganho</button></div>` : '';
  const flag = (n) => (e.pains.includes(n.id) ? ' 🔴' : e.gains.includes(n.id) ? ' 🟢' : '');
  const loose = e.notes.filter((n) => !e.map[n.id]);
  const grid = `<div class="empmap">${Object.entries(QUADS).map(([k, q]) => `<div class="eq ${k}"><b>${q.emoji} ${q.name}</b><span class="mut small">${esc(q.hint)}</span>${e.notes.filter((n) => e.map[n.id] === k).map((n) => `<div class="note sm">${esc(n.text)}${flag(n)}${quadBtns(n)}</div>`).join('')}</div>`).join('')}</div>`;
  const w = esc_, ro = w ? '' : 'readonly';
  const form = `<div class="card"><h3>💡 Insight ${w ? '' : '<span class="mut small">(o Escriba escreve)</span>'}</h3>
    <label>Qual é a principal necessidade da persona?<input id="emp-need" data-emp="need" ${ro} maxlength="200" value="${esc(e.need)}"></label>
    <label>Insight: "Percebemos que ___ porque ___"<textarea id="emp-insight" data-emp="insight" ${ro}>${esc(e.insight)}</textarea></label>
    <label>"Como poderíamos…?" (guia as próximas salas)<textarea id="emp-hmw" data-emp="hmw" ${ro}>${esc(e.hmw)}</textarea></label></div>`;
  return `<p class="mut small">${esc(ROOM_TEXT[7].organize)}</p>${grid}
    <div class="card"><h3>📓 Anotações para posicionar (${loose.length})</h3>${loose.length ? loose.map((n) => `<div class="note">${esc(n.text)}${quadBtns(n)}</div>`).join('') : '<p class="mut small">Todas posicionadas.</p>'}</div>
    <div class="card"><h3>🔴🟢 Dores (${e.pains.length}/3) e ganhos (${e.gains.length}/3) ${cur ? '' : '<span class="mut small">(o Curador escolhe)</span>'}</h3>${e.notes.map((n) => `<div class="note sm">${esc(n.text)}${flag(n)}${markBtns(n)}</div>`).join('')}</div>
    ${form}${facilBtn('Encerrar sala e ver pontos ▶', { t: 'finish' }, 'good')}`;
}

// --- sala 6: prototipar ---
function personasPreview() {
  return `<div class="card"><h3>👥 Personas de teste</h3><div class="plist">${S.personas.map((p) => `<div class="pcard" style="--c:${p.color}"><span class="pemoji">${p.emoji}</span><div><b>${esc(p.name)}</b><br><span class="mut small">${esc(p.perfil)}</span></div></div>`).join('')}</div></div>`;
}
function charsEditable() {
  return canDo('Curador') && (S.phase === 'diverge' || (S.phase === 'organize' && S.version === 2)) && !Object.keys(S.tests[S.version] || {}).length;
}
function charsCard() {
  const edit = charsEditable();
  return `<div class="card"><h3>🧩 Características do protótipo (${S.chars.length}/${MAX_CHARS}) ${canDo('Curador') ? '' : '<span class="mut small">(o Curador marca)</span>'}</h3>
    <p class="mut small">As personas reagem a estas características. Escolham o que importa para a persona do briefing: não dá para ter tudo.</p>
    ${Object.entries(CHARS).map(([k, l]) => `<label class="chk"><input type="checkbox" data-char="${k}" ${S.chars.includes(k) ? 'checked' : ''} ${edit ? '' : 'disabled'}> ${esc(l)}</label>`).join('')}</div>`;
}
function viewProto() {
  const p = S.proto, w = canDo('Escriba'), ro = w ? '' : 'readonly';
  const idea = S.card.solution || '(o cartão da sala 5 está vazio)';
  return `<p class="mut small">${esc(ROOM_TEXT[6].diverge)}</p>
    <div class="card brief"><b>💡 Ideia a prototipar</b><p>${esc(idea)}</p><p class="mut small">Para: ${esc(S.card.persona || S.briefing.persona)}</p></div>
    ${personasPreview()}
    <div class="card"><h3>🧪 Protótipo ${w ? '' : '<span class="mut small">(o Escriba preenche)</span>'}</h3>
      <p class="mut small">Pensem no protótipo como uma <b>maquete barata</b> da ideia: algo que dá para mostrar a uma pessoa em 2 minutos, sem programar nem gastar. Ex. (ideia "cardápio fixo com formulário"): um papel A4 com o cardápio e um formulário desenhado à mão.</p>
      <label>Nome do protótipo<input id="pr-name" data-proto="name" ${ro} maxlength="60" placeholder="Ex.: Cardápio de papel com pedido por formulário" value="${esc(p.name)}"></label>
      <label>Fidelidade<select id="pr-fid" data-proto="fidelity" ${w ? '' : 'disabled'}><option value="">Escolha…</option>${Object.entries(FIDELITIES).map(([k, l]) => `<option value="${k}" ${p.fidelity === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label>Hipótese: "Acreditamos que ___ vai ___ porque ___"<textarea id="pr-hyp" data-proto="hypothesis" ${ro} placeholder="Ex.: Acreditamos que um cardápio fixo com formulário vai reduzir os pedidos perdidos porque tudo chega organizado em um só lugar.">${esc(p.hypothesis)}</textarea></label>
      <p class="mut small" style="margin:6px 0 0">Passos = o que a <b>pessoa faz</b>, em ordem, ao usar o protótipo (mín. 3, uma frase cada).</p>
      ${[0, 1, 2].map((i) => `<label>Passo ${i + 1} do protótipo<input id="pr-step${i}" data-step="${i}" ${ro} maxlength="160" placeholder="${['Ex.: A cliente recebe o cardápio de papel (ou foto) com os preços', 'Ex.: Ela escolhe os itens e preenche o formulário com nome e retirada', 'Ex.: A doceira confere a lista e confirma o pedido por mensagem'][i]}" value="${esc(p.steps[i])}"></label>`).join('')}
      <label>Métrica de sucesso<input id="pr-metric" data-proto="metric" ${ro} maxlength="160" placeholder="Ex.: 8 de 10 clientes fazem o pedido pelo formulário sem pedir ajuda" value="${esc(p.metric)}"></label></div>
    ${charsCard()}${facilBtn('Ir para a validação ▶', { t: 'toOrganize' }, 'good')}`;
}

// --- sala 6: validar ---
function reactionBlock(t, prev) {
  const [emo, label] = REACT[t.r];
  const change = prev && prev.r !== t.r ? `<div class="mut small">v1: ${REACT[prev.r][0]} ${REACT[prev.r][1]} → v2: ${emo} ${label}</div>` : '';
  return `<div class="react ${t.r}"><b>${emo} ${label}</b>${change}${t.lines.map((l) => `<p>“${esc(l)}”</p>`).join('')}</div>`;
}
function viewValidate() {
  const v = S.version, T = S.tests[v] || {}, T1 = S.tests[1] || {};
  const allTested1 = S.personas.every((p) => T1[p.id]);
  const anyNot = S.personas.some((p) => T1[p.id] && T1[p.id].r !== 'ok');
  const facil = canDo('Facilitador'), prov = canDo('Provocador');
  const cards = S.personas.map((p) => {
    const t = T[p.id], prev = v === 2 ? T1[p.id] : null;
    const asked = S.asked[p.id] || [];
    const left = QUESTIONS.filter((q) => !asked.some((a) => a.q === q.id));
    return `<div class="card" style="border-left:6px solid ${p.color}">
      <div class="phead"><span class="pemoji big">${p.emoji}</span><div><b>${esc(p.name)}</b><br><span class="mut small">${esc(p.perfil)}</span></div></div>
      ${t ? reactionBlock(t, prev) : facil ? `<button class="btn primary" data-send='${JSON.stringify({ t: 'test', persona: p.id })}'>📋 Mostrar protótipo v${v}</button>` : '<p class="mut small">Aguardando o Facilitador mostrar o protótipo.</p>'}
      ${asked.map((a) => `<div class="qa"><span class="mut small">❓ ${esc(QUESTIONS.find((q) => q.id === a.q).text)}</span><br>💬 ${esc(a.a)}</div>`).join('')}
      ${prov && left.length ? `<div class="row"><select id="q-${p.id}" style="flex:1;margin:0">${left.map((q) => `<option value="${q.id}">${esc(q.text)}</option>`).join('')}</select><button class="btn sm" data-act="ask" data-p="${p.id}">❓ Perguntar</button></div>` : ''}</div>`;
  }).join('');
  const iter = v === 1 && allTested1 && anyNot
    ? (canDo('Curador') ? `<div class="card brief"><b>🔁 Hora de iterar</b><p>Nem todas as personas aprovaram. Criem a versão 2 mudando as características (máx. ${MAX_CHARS}) e testem de novo.</p><button class="btn primary" data-send='{"t":"iterate"}'>Criar versão 2</button></div>` : '<div class="card small mut">Aguardando o Curador criar a versão 2.</div>')
    : '';
  const v2edit = v === 2 && !Object.keys(T).length ? charsCard() : '';
  const w = canDo('Escriba'), L = S.learn, ro = w ? '' : 'readonly';
  const learn = `<div class="card"><h3>📝 Aprendizados ${w ? '' : '<span class="mut small">(o Escriba registra)</span>'}</h3>
    <label>O que aprendemos com os testes?<textarea id="ln-learned" data-learn="learned" ${ro}>${esc(L.learned)}</textarea></label>
    <label>O que muda no protótipo por causa disso?<textarea id="ln-change" data-learn="change" ${ro}>${esc(L.change)}</textarea></label>
    <label>Decisão<select id="ln-decision" data-learn="decision" ${w ? '' : 'disabled'}><option value="">Escolha…</option>${[['persistir', 'Persistir (seguir como está)'], ['pivotar', 'Pivotar (mudar de rumo)'], ['parar', 'Parar (a ideia não se sustenta)']].map(([k, l]) => `<option value="${k}" ${L.decision === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Por que esta decisão?<textarea id="ln-why" data-learn="why" ${ro}>${esc(L.why)}</textarea></label></div>`;
  return `<p class="mut small">${esc(ROOM_TEXT[6].organize)}</p>
    <div class="card"><b>🧪 ${esc(S.proto.name)}</b> · versão ${v}<div class="pills">${S.chars.map((k) => `<span class="badge t">${esc(CHARS[k])}</span>`).join(' ')}</div></div>
    ${v2edit}${cards}${iter}${learn}${facilBtn('Encerrar sala e ver pontos ▶', { t: 'finish' }, 'good')}`;
}

// --- organização ---
function viewOrganize() {
  const r = S.room, T = ROOM_TEXT[r];
  const finish = `${facilBtn('Encerrar sala e ver pontos ▶', { t: 'finish' }, 'good')}`;
  if (r === 9) return viewAi();
  if (r === 8) return viewPmc();
  if (r === 7) return viewMap();
  if (r === 6) return viewValidate();
  if (r === 5) return `<p class="mut small">${esc(T.organize)}</p>${matrixView()}${cardForm()}${checklist()}${finish}`;
  const hint = `<p class="mut small">${esc(T.organize)}</p>`;
  const top = r === 1 ? `<div class="card small"><b>⭐ Ideias escolhidas: ${S.picks.length}/3</b> <span class="mut">(Curador escolhe; elas seguem para as salas 2 e 3)</span></div>` : '';
  const list = r === 2 || r === 3 ? groupedByParent() : `<div>${roomIdeas().slice().reverse().map((i) => ideaCard(i)).join('')}</div>`;
  const tools = `<div class="row">${canDo('Provocador') ? '<button class="btn" data-send=\'{"t":"provoke"}\'>💡 Provocar</button>' : ''}</div>`;
  return `${hint}${top}${tools}${list}${checklist()}${finish}`;
}

function matrixView() {
  const cur = canDo('Curador');
  const at = (impact, effort) => S.finalists.map((id, n) => ({ id, n })).filter(({ id }) => S.matrix[id]?.impact === impact && S.matrix[id]?.effort === effort).map(({ n }) => `<span class="dotn">${n + 1}</span>`).join('');
  return `<div class="card"><h3>🧭 Matriz impacto x esforço</h3>
    <div class="matrix"><div class="axis y">IMPACTO ↑</div><div class="q a">Fazer já (alto impacto, baixo esforço)<br>${at('alto', 'baixo')}</div><div class="q b">Planejar (alto impacto, alto esforço)<br>${at('alto', 'alto')}</div>
    <div class="axis y"></div><div class="q c">Quick win (baixo impacto, baixo esforço)<br>${at('baixo', 'baixo')}</div><div class="q d">Descartar (baixo impacto, alto esforço)<br>${at('baixo', 'alto')}</div><div></div><div class="axis">esforço baixo</div><div class="axis">esforço alto</div></div>
    ${S.finalists.map((id, n) => { const p = S.matrix[id] || {}; return `<div class="idea" style="--c:var(--acc)"><b>#${n + 1}</b> ${esc(ideaById(id)?.text || '')}
      <div class="row"><select id="imp-${id}" data-mx="${id}" data-f="impact" style="width:auto" ${cur ? '' : 'disabled'}><option value="">Impacto…</option><option value="alto" ${p.impact === 'alto' ? 'selected' : ''}>Impacto alto</option><option value="baixo" ${p.impact === 'baixo' ? 'selected' : ''}>Impacto baixo</option></select>
      <select id="eff-${id}" data-mx="${id}" data-f="effort" style="width:auto" ${cur ? '' : 'disabled'}><option value="">Esforço…</option><option value="baixo" ${p.effort === 'baixo' ? 'selected' : ''}>Esforço baixo</option><option value="alto" ${p.effort === 'alto' ? 'selected' : ''}>Esforço alto</option></select></div></div>`; }).join('')}</div>`;
}

function cardForm() {
  const cur = canDo('Curador'), c = S.card;
  const f = (k, label, ph, area) => `<label>${label}${area ? `<textarea id="card-${k}" data-card="${k}" ${cur ? '' : 'readonly'} placeholder="${esc(ph)}">${esc(c[k])}</textarea>` : `<input id="card-${k}" data-card="${k}" ${cur ? '' : 'readonly'} placeholder="${esc(ph)}" value="${esc(c[k])}">`}</label>`;
  return `<div class="card"><h3>🃏 Cartão da ideia ${cur ? '' : '<span class="mut small">(o Curador preenche)</span>'}</h3>
    ${f('problem', 'Problema', 'Qual dor da persona estamos resolvendo?')}${f('persona', 'Persona', 'Para quem?')}${f('solution', 'Solução', 'O que é a ideia?')}
    ${f('diff', 'Diferencial', 'Por que é melhor que as alternativas?')}${f('test', 'Primeiro teste', 'Como testar em uma semana?')}${f('why', 'Por que esta ideia? (justificativa)', 'Dor da persona, esforço, primeiro teste…', true)}</div>`;
}

// --- resultado ---
function viewResult() {
  const sc = S.scores[S.room]; if (!sc) return '';
  const crit = { 5: CRIT5, 6: CRIT6, 7: CRIT7, 8: CRIT8, 9: CRIT9 }[S.room] || CRIT;
  const max = { 5: { card: 40, votes: 15, matrix: 15, why: 20, align: 10 }, 6: { proto: 25, test: 25, accept: 20, iter: 15, learn: 15 }, 7: { ask: 25, map: 25, mark: 20, insight: 25 }, 8: { fill: 30, smart: 15, risks: 15, plan: 10, coh: 15, align: 10 }, 9: { prompt: 25, detect: 25, curate: 15, write: 20, iter: 10 } }[S.room] || { fluency: 20, flex: 20, orig: 20, elab: 20, adher: 20 };
  const rows = Object.entries(crit).map(([k, [name, unit, tip]]) => {
    const v = sc[k] ?? 0, mx = max[k];
    return `<tr><td><b>${name}</b><div class="pbar"><i style="width:${(v / mx) * 100}%"></i></div></td><td>${v}/${mx}</td></tr>`;
  }).join('');
  const mods = [];
  if (sc.balance) mods.push(['Equilíbrio entre membros', `+${sc.balance}`, 'pos']);
  if (sc.time) mods.push(['Bônus de tempo', `+${sc.time}`, 'pos']);
  if (sc.penJudge) mods.push(['Julgamentos na fase divergente', `−${sc.penJudge}`, 'neg']);
  if (sc.penOracle) mods.push(['Uso do Oráculo', `−${sc.penOracle}`, 'neg']);
  const worst = Object.keys(crit).map((k) => [k, (sc[k] ?? 0) / max[k]]).sort((a, b) => a[1] - b[1])[0];
  const c = sc.counts;
  const counts = S.room === 9 ? `prompt ${c.quality}/5 · ${c.correct}/${c.total} defeitos identificados · ${c.keptOk}/${c.kept} ideias aproveitáveis escolhidas · ${c.rounds} tentativa(s)` : S.room === 8 ? `${c.filled}/${c.blocks} blocos completos · ${c.riskDone}/3 riscos com resposta · ${c.checks}/3 itens da autoavaliação` : S.room === 7 ? `${c.asked}/6 perguntas · ${c.right}/${c.notes} anotações no quadrante certo · ${c.good} acertos e ${c.bad} erros em dores e ganhos` : S.room === 6 ? `${c.tested}/${c.personas} personas testadas · ${c.asked} entrevistadas · aceitação ${c.acceptance}% · versão ${c.version}` : S.room === 5 ? `${c.finalists} finalistas · ${c.placed} na matriz · ${c.voters} votantes` : `${c.ideas} ideias válidas · ${c.themes} temas · ${c.originals} originais · detalhadas: ${c.detailed}${c.oracle ? ` · ${c.oracle} do Oráculo` : ''}`;
  const stars = '★'.repeat(sc.stars) + '☆'.repeat(3 - sc.stars);
  let action;
  if ((sc.stars >= 1 || sc.passed) && waitingProf()) action = waitCard();
  else if (sc.stars >= 1 || sc.passed) action = facilBtn(S.room === LAST_ROOM ? 'Abrir o Cofre 🏆' : 'Subir de elevador ▶', { t: 'next' });
  else action = `<div class="card"><b>0 estrela</b>: vocês precisam de pelo menos ${STAR_STEPS[0]} pts para subir.</div>${canDo('Facilitador') ? `<div class="row"><button class="btn primary grow" data-send='{"t":"repeat"}'>↻ Repetir a sala</button><button class="btn danger grow" data-send='{"t":"pass"}'>🎟️ Usar passe (−${PASS_COST} pts)</button></div>` : '<p class="mut">Aguardando o Facilitador decidir.</p>'}`;
  return `<div class="card"><div class="bigstars">${stars}</div><div class="bigscore">${sc.total} / 100</div><p class="mut small" style="text-align:center">${counts}</p></div>
    <div class="card"><table class="score">${rows}${mods.map(([l, v, c2]) => `<tr><td>${l}</td><td class="${c2}">${v}</td></tr>`).join('')}</table></div>
    <div class="card brief"><b>💬 Para melhorar:</b> ${esc(crit[worst[0]][2])}</div>
    ${sc.orig !== undefined && S.members.length >= 1 ? `<p class="mut small">Originalidade é comparada com as ideias das outras equipes da turma.${sc.profAdjusted ? ' <b>O professor ajustou a originalidade desta sala.</b>' : ' O professor pode revisar.'}</p>` : ''}${action}`;
}

// --- final ---
async function viewFinalData() {
  try {
    const r = await fetch(`/api/class/${encodeURIComponent(S.classCode)}/ranking`).then((x) => x.json());
    const el = $('#rank'); if (el) el.innerHTML = r.teams.map((t, i) => `<tr><td>${i + 1}º</td><td>${esc(t.name)}${t.code === S.code ? ' ← vocês' : ''}</td><td>${t.total} pts</td></tr>`).join('');
  } catch { /* ignorar */ }
}
function viewFinal() {
  setTimeout(viewFinalData, 50);
  const c = S.card;
  const roomRows = ORDER.map((r) => { const sc = S.scores[r]; return `<tr><td>${posOf(r)} · ${ROOMS[r].name}</td><td class="dots" style="font-size:14px">${sc ? '★'.repeat(sc.stars) + '☆'.repeat(3 - sc.stars) : '-'}</td><td>${sc ? sc.total + (sc.passed ? ' (passe)' : '') : '-'}</td></tr>`; }).join('');
  return `<div class="card"><div class="bigstars">🏆</div><div class="bigscore">${S.total} pts</div></div>
    <div class="card brief"><h3>🃏 Ideia escolhida</h3><p><b>Problema:</b> ${esc(c.problem)}</p><p><b>Persona:</b> ${esc(c.persona)}</p><p><b>Solução:</b> ${esc(c.solution)}</p><p><b>Diferencial:</b> ${esc(c.diff)}</p><p><b>Primeiro teste:</b> ${esc(c.test)}</p><p><b>Por quê:</b> ${esc(c.why)}</p></div>
    <div class="card"><h3>Pontos por sala</h3><table class="score">${roomRows}${S.passes ? `<tr><td colspan="2">Passes usados (${S.passes})</td><td class="neg">−${S.passes * PASS_COST}</td></tr>` : ''}</table></div>
    <div class="card"><h3>🏅 Ranking da turma</h3><table class="score"><tbody id="rank"><tr><td colspan="3" class="mut">Carregando…</td></tr></tbody></table></div>
    <div class="card"><h3>💬 Como foi a experiência?</h3>
      <div class="rating">${[1, 2, 3, 4, 5].map((n) => `<button class="btn sm ${(S.feedback?.rating || 0) === n ? 'primary' : ''}" data-send='{"t":"feedback","rating":${n}}'>${['😕', '😐', '🙂', '😄', '🤩'][n - 1]}</button>`).join('')}</div>
      <label>O que foi confuso ou o que podemos melhorar?<textarea id="fb-text" data-fb maxlength="500">${esc(S.feedback?.text || '')}</textarea></label></div>
    <div class="row"><button class="btn primary grow" data-act="copy-report">📋 Copiar relatório</button></div>`;
}

function reportText() {
  const b = S.briefing, c = S.card;
  const L = [`# Relatório do grupo ${S.name} (turma ${S.classCode})`, '', `**Briefing:** ${b.titulo}: ${b.persona}`, `**Dor:** ${b.dor}`, `**Restrição:** ${b.restricao}`, '', `**Pontuação total:** ${S.total}`, ''];
  ORDER.forEach((r) => { const sc = S.scores[r]; L.push(`- Sala ${posOf(r)} (${ROOMS[r].name}): ${sc ? `${sc.total} pts, ${sc.stars} estrela(s)${sc.passed ? ' [passe]' : ''}` : '-'}`); });
  L.push('', '## Cartão da ideia', `- Problema: ${c.problem}`, `- Persona: ${c.persona}`, `- Solução: ${c.solution}`, `- Diferencial: ${c.diff}`, `- Primeiro teste: ${c.test}`, `- Justificativa: ${c.why}`, '', ...(S.ai.rounds.length ? ['## Oficina do Oráculo (IA Generativa)', `- Tentativas: ${S.ai.rounds.length}; qualidade do prompt final: ${S.ai.rounds[S.ai.rounds.length - 1].quality}/5`, `- Ideia reescrita: ${S.ai.rewrite}`, `- Onde a IA ajudou e onde errou: ${S.ai.note}`, ''] : []), ...(S.pmc.just ? ['## Projeto (Project Model Canvas)', `- Justificativa: ${S.pmc.just}`, `- Objetivo: ${S.pmc.goal}`, `- Produto: ${S.pmc.product}`, `- Stakeholders: ${S.pmc.stake}`, `- Entregas: ${S.pmc.deliv.filter(Boolean).join('; ')}`, `- Riscos: ${S.pmc.risks.filter((x) => x.r).map((x) => `${x.r} → ${x.a || 'sem resposta'}`).join('; ')}`, `- Marcos: ${S.pmc.time.filter((x) => x.what).map((x) => `${x.what} (${x.when})`).join('; ')}`, `- Custos: ${S.pmc.costItems} (R$ ${S.pmc.costTotal})`, ''] : []), ...(S.emp.asked.length ? ['## Imersão e Mapa da Empatia', `- Necessidade: ${S.emp.need}`, `- Insight: ${S.emp.insight}`, `- Como poderíamos: ${S.emp.hmw}`, ''] : []), '## Protótipo e validação', `- Protótipo: ${S.proto.name} (${FIDELITIES[S.proto.fidelity] || '-'})`, `- Hipótese: ${S.proto.hypothesis}`, `- Características: ${S.chars.map((k) => CHARS[k]).join('; ')}`, `- Versão final: ${S.version}`, `- Decisão: ${S.learn.decision || '-'}. ${S.learn.why}`, `- Aprendemos: ${S.learn.learned}`, `- O que muda: ${S.learn.change}`, '', '## Ideias geradas');
  [1, 2, 3, 4].forEach((r) => { L.push(`### Sala ${r} · ${ROOMS[r].name}`); roomIdeas(r).forEach((i) => L.push(`- ${i.text} (${nameOf(i.author)}${i.source === 'oracle' ? (i.curated ? ', Oráculo curada' : ', Oráculo') : ''})`)); });
  return L.join('\n');
}

// ---------- eventos ----------
let cardTimer = null;
panel.addEventListener('click', (e) => {
  const sendEl = e.target.closest('[data-send]');
  if (sendEl) { send(JSON.parse(sendEl.dataset.send)); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.dataset.id ? +b.dataset.id : null;
  switch (b.dataset.act) {
    case 'add-idea': {
      const ta = $('#ideaText'); const text = ta.value.trim(); if (!text) return;
      const m = { t: 'idea', text };
      if (S.room === 2) { m.lens = ui.lens; m.parent = ui.parent; }
      if (S.room === 3) m.parent = ui.parent;
      send(m); ta.value = ''; ta.focus(); break;
    }
    case 'add-late': { const ta = $('#lateIdea'); const text = ta.value.trim(); if (text) { send({ t: 'idea', text }); ta.value = ''; } break; }
    case 'add-slot': { const ta = $(`#slot-${b.dataset.slot}`); const text = ta.value.trim(); if (text) { send({ t: 'idea', text, slot: +b.dataset.slot }); ta.value = ''; } break; }
    case 'parent': ui.parent = id; renderPanel(); break;
    case 'lens': ui.lens = b.dataset.k; renderPanel(); break;
    case 'oracle': send({ t: 'oracle', parent: ui.parent }); break;
    case 'edit': ui.editing = id; renderPanel(); break;
    case 'cancel-edit': ui.editing = null; renderPanel(); break;
    case 'save-edit': send({ t: 'edit', id, text: $(`#edit-${id}`).value }); ui.editing = null; break;
    case 'del': send({ t: 'del', id }); break;
    case 'elab': ui.elab = id; renderPanel(); break;
    case 'cancel-elab': ui.elab = null; renderPanel(); break;
    case 'save-elab': send({ t: 'elab', id, who: $(`#el-who-${id}`).value, how: $(`#el-how-${id}`).value, diff: $(`#el-diff-${id}`).value }); ui.elab = null; break;
    case 'pick': {
      const set = new Set(S.picks); set.has(id) ? set.delete(id) : set.add(id);
      send({ t: 'picks', ids: [...set] }); break;
    }
    case 'open-vote': send({ t: 'finalists', ids: [...(ui.finalSel || [])] }); break;
    case 'vote': send({ t: 'vote', id, d: +b.dataset.d }); break;
    case 'ai-pick': send({ t: 'aiPick', piece: b.dataset.piece, opt: b.dataset.opt }); break;
    case 'ai-keep': send({ t: 'aiKeep', id: b.dataset.id }); break;
    case 'pmc-sug': { const v = pmcSug()[b.dataset.k]; if (v) send({ t: 'pmc', [b.dataset.k]: v }); break; }
    case 'emp-ask': send({ t: 'interview', q: b.dataset.q }); break;
    case 'emp-place': send({ t: 'empPlace', id: b.dataset.id, quad: b.dataset.quad }); break;
    case 'emp-mark': send({ t: 'empMark', id: b.dataset.id, kind: b.dataset.kind }); break;
    case 'ask': send({ t: 'ask', persona: b.dataset.p, q: $(`#q-${b.dataset.p}`).value }); break;
    case 'copy-report': navigator.clipboard?.writeText(reportText()).then(() => toast('Relatório copiado!')); break;
  }
});
panel.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.tag) send({ t: 'tag', id: +t.dataset.tag, tag: t.value });
  if (t.dataset.check !== undefined) send({ t: 'check', i: +t.dataset.check, v: t.checked });
  if (t.dataset.final) { ui.finalSel = ui.finalSel || new Set(); t.checked ? ui.finalSel.add(+t.dataset.final) : ui.finalSel.delete(+t.dataset.final); renderPanel(); }
  if (t.dataset.mx) {
    const id = +t.dataset.mx, cur = S.matrix[id] || {};
    const impact = t.dataset.f === 'impact' ? t.value : (cur.impact || $(`#imp-${id}`).value);
    const effort = t.dataset.f === 'effort' ? t.value : (cur.effort || $(`#eff-${id}`).value);
    if (impact && effort) send({ t: 'place', id, impact, effort });
  }
  if (t.dataset.aiv !== undefined) send({ t: 'aiVerdict', id: t.dataset.aiv, v: t.value });
  if (t.dataset.proto && t.tagName === 'SELECT') send({ t: 'proto', [t.dataset.proto]: t.value });
  if (t.dataset.learn && t.tagName === 'SELECT') send({ t: 'learn', [t.dataset.learn]: t.value });
  if (t.dataset.char) send({ t: 'chars', list: [...panel.querySelectorAll('[data-char]:checked')].map((x) => x.dataset.char) });
  if (t.id === 'judgeSel' && t.value) { send({ t: 'judge', target: t.value }); t.value = ''; }
});
const timers = {};
const debounced = (key, fn, ms = 500) => { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms); };
panel.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.card) debounced('card-' + t.dataset.card, () => send({ t: 'card', [t.dataset.card]: t.value }));
  if (t.dataset.proto && t.tagName !== 'SELECT') debounced('proto-' + t.dataset.proto, () => send({ t: 'proto', [t.dataset.proto]: t.value }));
  if (t.dataset.step !== undefined) debounced('proto-steps', () => send({ t: 'proto', steps: [0, 1, 2].map((i) => $(`#pr-step${i}`)?.value || '') }));
  if (t.dataset.aiw) debounced('aiw-' + t.dataset.aiw, () => send({ t: 'aiWrite', [t.dataset.aiw]: t.value }));
  if (t.dataset.fb !== undefined) debounced('fb', () => send({ t: 'feedback', text: t.value }));
  if (t.dataset.pmc) debounced('pmc-' + t.dataset.pmc, () => send({ t: 'pmc', [t.dataset.pmc]: t.value }));
  if (t.dataset.pmcarr) {
    const g = t.dataset.pmcarr, v = (id) => $(`#${id}`)?.value || '';
    const rng = (n) => Array.from({ length: n }, (_, i) => i);
    const val = g === 'deliv' ? rng(3).map((i) => v(`pm-deliv-${i}`)) : g === 'risks' ? rng(PMC_RISCOS).map((i) => ({ r: v(`pm-r-${i}`), a: v(`pm-a-${i}`) })) : rng(PMC_MARCOS).map((i) => ({ what: v(`pm-w-${i}`), when: v(`pm-t-${i}`) }));
    debounced('pmcarr-' + g, () => send({ t: 'pmc', [g]: val }));
  }
  if (t.dataset.emp) debounced('emp-' + t.dataset.emp, () => send({ t: 'empInsight', [t.dataset.emp]: t.value }));
  if (t.dataset.learn && t.tagName !== 'SELECT') debounced('learn-' + t.dataset.learn, () => send({ t: 'learn', [t.dataset.learn]: t.value }));
});
panel.addEventListener('keydown', (e) => {
  if (e.target.id === 'ideaText' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); panel.querySelector('[data-act="add-idea"]')?.click(); }
});

// botão "ampliar cena" (celular): alterna a altura do palco
{
  const zb = document.getElementById('zoomBtn'), stage = document.getElementById('stage');
  zb?.addEventListener('click', () => {
    const big = stage.classList.toggle('big');
    zb.textContent = big ? '⤡ Reduzir cena' : '⤢ Ampliar cena';
    if (big) stage.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
}
