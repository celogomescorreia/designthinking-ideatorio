// Cena isométrica desenhada em canvas: prédio (hub), salas, avatares, post-its voando, confete.
import { ROOMS, HATS, HAT_KEYS, LENSES, ORDER, posOf, QUADS, AI_PIECES } from './shared.js';

const TW = 64, TH = 32;
const ROLE_EMOJI = { Facilitador: '⏱️', Escriba: '✍️', Provocador: '💡', Curador: '🗂️' };
const ROOM_SHORT = ['Lobby', 'Tempestade', 'SCAMPER', 'Chapéus', 'Crazy 8', 'Cocriação', 'Protótipos', 'Imersão', 'Projeto', 'Oráculo', 'Cofre'];

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const css = (a, al = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`;
const mix = (h1, h2, t, al = 1) => { const a = rgb(h1), b = rgb(h2); return css(a.map((v, i) => v + (b[i] - v) * t), al); };
const shade = (h, f) => css(rgb(h).map((v) => v * f));

export function createScene(canvas) {
  const c = canvas.getContext('2d');
  let S = null, me = null, W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0;
  const st = { off: 0, sig: null, fx: [], aiThink: 0, starsFx: null, dt: 0.016, prevRoom: null, prevPhase: null, trans: null, seen: null, flyers: [], pulse: {}, confetti: [], elev: 0, flash: 0, lastJudge: 0 };
  const now = () => performance.now() / 1000;

  const P = (x, y, z = 0) => ({ x: ox + ((x - y) * TW / 2) * k, y: oy + ((x + y) * TH / 2) * k - z * k });
  function poly(pts, fill, stroke, lw = 1) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  // polígono com degradê linear entre dois pontos da tela
  function gpoly(pts, c1, c2, a, b, outline) {
    const g = c.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, c1); g.addColorStop(1, c2);
    poly(pts, g, outline);
  }
  // caixa: base em (x,y,z), largura w (eixo x), profundidade d (eixo y), altura h (px), com luz vinda de cima à esquerda
  function box(x, y, z, w, d, h, col, outline) {
    const T = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    gpoly(T, mix(col, '#ffffff', 0.30), mix(col, '#ffffff', 0.10), T[0], T[2], outline);
    const Lf = [P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)];
    gpoly(Lf, shade(col, 0.9), shade(col, 0.72), Lf[0], Lf[3], outline);
    const Rt = [P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)];
    gpoly(Rt, shade(col, 0.7), shade(col, 0.5), Rt[0], Rt[3], outline);
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(1, k);
    c.beginPath(); c.moveTo(T[3].x, T[3].y); c.lineTo(T[0].x, T[0].y); c.lineTo(T[1].x, T[1].y); c.stroke();
  }
  // texto sobre um plano: axis 'x' (parede/face voltada a +y) ou 'y' (face voltada a +x)
  function planeText(text, x, y, z, axis, size, color, align = 'center', weight = '800') {
    const u = axis === 'x' ? [TW / 2 / 36, TH / 2 / 36] : [TW / 2 / 36, -TH / 2 / 36];
    const p = P(x, y, z);
    const sz = Math.max(size, 10 / k); // legibilidade: nunca menor que ~10px na tela
    c.save();
    c.transform(u[0] * k, u[1] * k, 0, k, p.x, p.y);
    c.font = `${weight} ${sz}px system-ui, sans-serif`;
    c.textAlign = align; c.textBaseline = 'middle';
    if (/^(#f|#e|rgba\(255)/i.test(color)) { // texto claro ganha contorno escuro
      c.lineJoin = 'round'; c.lineWidth = Math.max(2, sz * 0.22); c.strokeStyle = 'rgba(8,10,30,.72)'; c.strokeText(text, 0, 0);
    }
    c.fillStyle = color;
    c.fillText(text, 0, 0);
    c.restore();
  }
  // desenha em coordenadas locais de uma parede (x ao longo da parede, y para baixo; 36 unidades = 1 casa)
  function onWall(axis, x, y, z, fn) {
    const u = axis === 'x' ? [TW / 2 / 36, TH / 2 / 36] : [TW / 2 / 36, -TH / 2 / 36];
    const p = P(x, y, z);
    c.save(); c.transform(u[0] * k, u[1] * k, 0, k, p.x, p.y); fn(); c.restore();
  }
  function shadowEllipse(p, rx, ry, a = 0.25) {
    c.beginPath(); c.ellipse(p.x, p.y, rx * k, ry * k, 0, 0, Math.PI * 2); c.fillStyle = `rgba(0,0,0,${a})`; c.fill();
  }

  // ---------- efeitos visuais (respostas às ações do grupo) ----------
  const countVals = (o) => Object.values(o || {}).reduce((a, v) => a + (typeof v === 'object' ? countVals(v) : Number(v) || 0), 0);
  const pmcDone = (p) => {
    const L = (v, n) => String(v || '').trim().length >= n;
    return [L(p.just, 10), L(p.goal, 10), L(p.product, 10), L(p.stake, 10), p.deliv.every((x) => L(x, 5)), p.risks.some((x) => L(x.r, 5) && L(x.a, 5)), p.time.every((x) => L(x.what, 3)), L(p.costItems, 5)].filter(Boolean).length;
  };
  const sigOf = (s) => ({
    notes: s.emp.notes.length, mapped: Object.keys(s.emp.map).length, marks: s.emp.pains.length + s.emp.gains.length,
    picks: Object.keys(s.ai.picks).length, rounds: s.ai.rounds.length, verdicts: Object.keys(s.ai.verdicts).length, keeps: s.ai.keep.length,
    tests: Object.values(s.tests).reduce((a, o) => a + Object.keys(o).length, 0), asked: Object.values(s.asked).reduce((a, l) => a + l.length, 0),
    version: s.version, chars: s.chars.length, votes: countVals(s.votes), placed: Object.keys(s.matrix).length, finalists: s.finalists.length, pmc: pmcDone(s.pmc),
  });
  const addFx = (emoji, wx, wy, wz, color = '#fff') => st.fx.push({ emoji, wx, wy, wz, color, t0: now() });
  function diffFx(a, b) {
    if (b.notes > a.notes) addFx('💬', 5.2, 3.5, 60, '#15aabf');
    if (b.mapped > a.mapped) addFx('📌', 0, 3.5, 90, '#ffd43b');
    if (b.marks !== a.marks) addFx(b.marks > a.marks ? '🎯' : '↩️', 0, 3.5, 70, '#ff8787');
    if (b.picks > a.picks) addFx('🧩', 5.2, 3.5, 70, '#e599f7');
    if (b.rounds > a.rounds) { st.aiThink = now(); addFx('✨', 5.2, 3.5, 80, '#e599f7'); }
    if (b.verdicts > a.verdicts) addFx('🔎', 0, 3.5, 80, '#ffd43b');
    if (b.keeps > a.keeps) addFx('⭐', 3.5, 3.5, 45, '#ffd43b');
    if (b.tests > a.tests) { addFx('📋', 6.0, 3.5, 70, '#7950f2'); st.flash = now(); }
    if (b.asked > a.asked) addFx('❓', 6.0, 3.5, 70, '#7950f2');
    if (b.version > a.version) addFx('🔁', 3.5, 3.5, 55, '#7950f2');
    if (b.chars !== a.chars) addFx('🧩', 3.5, 3.5, 45, '#7950f2');
    if (b.votes > a.votes) addFx('🗳️', 3.5, 3.5, 45, '#40c057');
    if (b.placed > a.placed) addFx('📍', 0, 3.5, 85, '#40c057');
    if (b.finalists !== a.finalists) addFx('🏁', 3.5, 3.5, 45, '#40c057');
    if (b.pmc > a.pmc) addFx('✅', 0, 3.5, 95, '#ff922b');
  }
  function drawFx() {
    for (const f of st.fx) {
      const u = (now() - f.t0) / 1.4;
      if (u >= 1) continue;
      const p = P(f.wx, f.wy, f.wz + u * 40);
      c.save(); c.globalAlpha = 1 - u * u;
      c.strokeStyle = f.color; c.lineWidth = 3;
      c.beginPath(); c.ellipse(p.x, p.y + 14 * k, (10 + u * 36) * k, (5 + u * 18) * k, 0, 0, 7); c.stroke();
      c.font = `${Math.max(18, (24 + (1 - u) * 8) * k)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(f.emoji, p.x, p.y - 4 * k);
      c.restore();
    }
    st.fx = st.fx.filter((f) => now() - f.t0 < 1.4);
  }
  function drawStarsFx() {
    const f = st.starsFx;
    if (!f) return;
    const T = now() - f.t0;
    if (T > 3.2) { st.starsFx = null; return; }
    const base = Math.min(W, H) / 520;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < f.n; i++) {
      const u = Math.max(0, Math.min(1, (T - i * 0.4) / 0.5));
      if (u <= 0) continue;
      const pop = u < 1 ? 1 + 0.9 * Math.sin(u * Math.PI) : 1;
      c.globalAlpha = Math.min(1, u) * (T > 2.6 ? 1 - (T - 2.6) / 0.6 : 1);
      c.font = `${Math.max(34, 72 * base) * pop}px system-ui`;
      c.fillText('⭐', W / 2 + (i - (f.n - 1) / 2) * Math.max(54, 96 * base), H * 0.2);
    }
    c.restore();
  }

  // ---------- estado ----------
  function setState(s, meInfo) {
    st.off = (s.now || Date.now()) - Date.now();
    const first = !S;
    const prevS = S;
    S = s; me = meInfo;
    if (first) {
      st.prevRoom = s.room; st.prevPhase = s.phase; st.elev = posOf(s.room);
      st.seen = new Set(s.ideas.map((i) => i.id));
      st.lastJudge = s.lastJudge?.ts || 0;
      st.sig = sigOf(s);
      resize();
    } else {
      for (const i of s.ideas) {
        if (!st.seen.has(i.id)) {
          st.seen.add(i.id);
          if (i.room === s.room) {
            st.pulse[i.author] = now();
            st.flash = now();
            st.flyers.push({ author: i.author, idx: s.ideas.filter((x) => x.room === s.room).findIndex((x) => x.id === i.id), color: s.members.find((m) => m.pid === i.author)?.color || '#ffd43b', t0: now() });
          }
        }
      }
      if (s.room !== st.prevRoom) {
        if (posOf(s.room) > posOf(st.prevRoom)) { st.trans = { from: st.prevRoom, to: s.room, t0: now() }; st.elev = posOf(st.prevRoom); }
        st.prevRoom = s.room;
      }
      if (s.phase === 'result' && st.prevPhase !== 'result' && (s.scores[s.room]?.stars || 0) > 0) { spawnConfetti(); st.starsFx = { t0: now(), n: s.scores[s.room].stars }; }
      const nb = sigOf(s); if (st.sig && s.room === prevS.room) diffFx(st.sig, nb); st.sig = nb;
      st.prevPhase = s.phase;
      st.lastJudge = s.lastJudge?.ts || 0;
    }
    void prevS;
  }

  function spawnConfetti() {
    const cols = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#cc5de8', '#ff922b'];
    for (let i = 0; i < 90; i++) {
      st.confetti.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.5, y: H * 0.15, vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 260 - 60, r: Math.random() * 6 + 3, col: cols[i % cols.length], rot: Math.random() * 6, t0: now() });
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(200, r.width); H = Math.max(200, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
  }

  // ---------- avatares ----------
  const SKINS = ['#ffe0bd', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffd6c0'];
  const HAIRC = ['#2b2d42', '#5c3d2e', '#a0522d', '#e9b44c', '#d6336c', '#3b5bdb', '#868e96'];
  function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function look(m) {
    const h = hashStr(m.pid + m.name);
    return { hairIdx: (h >> 14) % 8, stripe: (h >> 17) % 3 === 0, skin: SKINS[h % 6], hairC: HAIRC[(h >> 3) % 7], hair: (h >> 6) % 5, glasses: (h >> 9) % 4 === 0, cheeks: (h >> 11) % 2 === 0, mouth: (h >> 12) % 3 };
  }
  function avatar(m, x, y, t, i, opts = {}) {
    const L = look(m);
    const p = P(x, y, 0);
    const online = S.online.includes(m.pid);
    const pulse = Math.max(0, 1 - (now() - (st.pulse[m.pid] || -9)) / 0.7);
    const jump = opts.jump ? Math.abs(Math.sin(t * 5 + i)) * 10 : 0;
    const bob = (Math.sin(t * 2 + i) * 1.5 + pulse * 6 + jump) * k;
    const s = k * (opts.scale || 1);
    c.save();
    c.globalAlpha = online ? 1 : 0.45;
    shadowEllipse(p, 15 * (opts.scale || 1), 7 * (opts.scale || 1));
    const by = p.y - bob;
    // pernas e sapatos
    const pants = ['#2f3550', '#3d405b', '#4a4e69', '#5c4b3a'][look(m).hairIdx % 4];
    c.fillStyle = pants; c.beginPath(); c.roundRect(p.x - 9 * s, by - 16 * s, 8 * s, 15 * s, 3 * s); c.roundRect(p.x + 1 * s, by - 16 * s, 8 * s, 15 * s, 3 * s); c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.roundRect(p.x + 1 * s, by - 16 * s, 8 * s, 15 * s, 3 * s); c.fill();
    c.fillStyle = '#f1f3f5'; c.beginPath(); c.ellipse(p.x - 5 * s, by - 1 * s, 6.5 * s, 3 * s, 0, 0, 7); c.ellipse(p.x + 5 * s, by - 1 * s, 6.5 * s, 3 * s, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(p.x + 5 * s, by - 1 * s, 6.5 * s, 3 * s, 0, 0, 7); c.fill();
    // corpo (camiseta com degradê, gola e detalhe)
    { const g = c.createLinearGradient(p.x - 11 * s, 0, p.x + 11 * s, 0); g.addColorStop(0, mix(m.color, '#ffffff', 0.22)); g.addColorStop(0.55, m.color); g.addColorStop(1, mix(m.color, '#000000', 0.3));
      c.fillStyle = g; c.beginPath(); c.roundRect(p.x - 11 * s, by - 34 * s, 22 * s, 21 * s, 8 * s); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(p.x - 4 * s, by - 34 * s); c.lineTo(p.x, by - 29 * s); c.lineTo(p.x + 4 * s, by - 34 * s); c.stroke();
      if (look(m).stripe) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2 * s; for (const yy of [-24, -19]) { c.beginPath(); c.moveTo(p.x - 10 * s, by + yy * s); c.lineTo(p.x + 10 * s, by + yy * s); c.stroke(); } } }
    // pescoço
    c.fillStyle = mix(look(m).skin, '#000000', 0.12); c.fillRect(p.x - 3.5 * s, by - 37 * s, 7 * s, 5 * s);
    // braços (um acena quando a pessoa age)
    const wave = pulse > 0 ? Math.sin(t * 22) * 0.5 : 0;
    c.strokeStyle = m.color; c.lineWidth = 5 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x - 10 * s, by - 26 * s); c.lineTo(p.x - 15 * s, by - 14 * s); c.stroke();
    c.beginPath(); c.moveTo(p.x + 10 * s, by - 26 * s);
    if (pulse > 0) c.lineTo(p.x + 17 * s, by - 40 * s + wave * 8 * s); else c.lineTo(p.x + 15 * s, by - 14 * s);
    c.stroke();
    c.fillStyle = L.skin; c.beginPath(); c.arc(p.x - 15 * s, by - 13 * s, 2.8 * s, 0, 7); c.arc(p.x + (pulse > 0 ? 17 : 15) * s, by + (pulse > 0 ? -41 + wave * 8 : -13) * s, 2.8 * s, 0, 7); c.fill();
    // cabeça
    const hy = by - 42 * s;
    c.fillStyle = L.skin;
    c.fillStyle = mix(L.skin, '#000000', 0.1); c.beginPath(); c.arc(p.x - 11 * s, hy + 1 * s, 2.6 * s, 0, 7); c.arc(p.x + 11 * s, hy + 1 * s, 2.6 * s, 0, 7); c.fill();
    c.fillStyle = L.skin;
    c.beginPath(); c.arc(p.x, hy, 11 * s, 0, Math.PI * 2); c.fill();
    { const g = c.createRadialGradient(p.x - 4 * s, hy - 4 * s, 1, p.x, hy, 12 * s); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, hy, 11 * s, 0, Math.PI * 2); c.fill(); }
    // cabelo
    c.fillStyle = L.hairC;
    if (L.hair === 0) { c.beginPath(); c.arc(p.x, hy - 2 * s, 11.5 * s, Math.PI, 0); c.fill(); }
    else if (L.hair === 1) { c.beginPath(); c.arc(p.x, hy - 2 * s, 11.5 * s, Math.PI, 0); c.fill(); c.fillRect(p.x - 11.5 * s, hy - 3 * s, 4 * s, 14 * s); c.fillRect(p.x + 7.5 * s, hy - 3 * s, 4 * s, 14 * s); }
    else if (L.hair === 2) { c.beginPath(); c.arc(p.x, hy - 3 * s, 11 * s, Math.PI * 1.05, Math.PI * 1.95); c.fill(); c.beginPath(); c.arc(p.x, hy - 15 * s, 5 * s, 0, 7); c.fill(); }
    else if (L.hair === 3) { for (const dx of [-8, -3, 3, 8]) { c.beginPath(); c.arc(p.x + dx * s, hy - 9 * s, 5 * s, 0, 7); c.fill(); } }
    else { c.beginPath(); c.arc(p.x, hy - 3 * s, 11.2 * s, Math.PI * 1.1, Math.PI * 1.9); c.lineTo(p.x + 5 * s, hy - 5 * s); c.lineTo(p.x - 11 * s, hy - 2 * s); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.6 * s; c.beginPath(); c.arc(p.x - 1 * s, hy - 3 * s, 8.5 * s, Math.PI * 1.15, Math.PI * 1.55); c.stroke();
    // olhos (piscam; olham para a mesa)
    const look2 = (x < 3.5 ? 1 : -1) * 0.8 * s, blink = Math.sin(t * 1.3 + i * 2.1) > 0.985 ? 0.15 : 1;
    c.fillStyle = '#2b2d42';
    c.fillStyle = '#fff'; for (const dx of [-4, 4]) { c.beginPath(); c.ellipse(p.x + dx * s, hy - 1 * s, 3 * s, 2.7 * s * blink, 0, 0, 7); c.fill(); }
    c.fillStyle = '#2b2d42';
    for (const dx of [-4, 4]) { c.beginPath(); c.ellipse(p.x + dx * s + look2, hy - 1 * s, 1.7 * s, 1.8 * s * blink, 0, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; for (const dx of [-4, 4]) { c.beginPath(); c.arc(p.x + dx * s + look2 + 0.6 * s, hy - 1.7 * s, 0.6 * s, 0, 7); c.fill(); }
    c.strokeStyle = L.hairC; c.lineWidth = 1.3 * s; c.lineCap = 'round';
    for (const dx of [-4, 4]) { c.beginPath(); c.moveTo(p.x + (dx - 2.5) * s, hy - 5 * s - (dx > 0 ? 0.4 : 0) * s); c.lineTo(p.x + (dx + 2.5) * s, hy - 5.4 * s + (dx > 0 ? 0 : 0.4) * s); c.stroke(); }
    c.strokeStyle = mix(L.skin, '#000000', 0.22); c.lineWidth = 1 * s; c.beginPath(); c.moveTo(p.x + 0.5 * s, hy); c.lineTo(p.x - 0.8 * s, hy + 2.6 * s); c.lineTo(p.x + 1.2 * s, hy + 2.8 * s); c.stroke();
    c.fillStyle = '#2b2d42';
    if (L.cheeks) { c.fillStyle = 'rgba(250,82,82,.28)'; for (const dx of [-7, 7]) { c.beginPath(); c.arc(p.x + dx * s, hy + 3 * s, 2.4 * s, 0, 7); c.fill(); } }
    if (L.glasses) { c.strokeStyle = '#212529'; c.lineWidth = 1.2 * s; for (const dx of [-4, 4]) { c.beginPath(); c.arc(p.x + dx * s + look2, hy - 1 * s, 3.4 * s, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(p.x - 0.8 * s, hy - 1 * s); c.lineTo(p.x + 0.8 * s, hy - 1 * s); c.stroke(); }
    c.strokeStyle = '#2b2d42'; c.lineWidth = 1.2 * s; c.beginPath();
    if (pulse > 0 || L.mouth === 0) c.arc(p.x, hy + 1.5 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (L.mouth === 1) c.arc(p.x, hy + 2.5 * s, 3 * s, 0.2 * Math.PI, 0.8 * Math.PI);
    else { c.moveTo(p.x - 3 * s, hy + 4.5 * s); c.lineTo(p.x + 3 * s, hy + 4.5 * s); }
    c.stroke();
    // chapéu (sala 3)
    if (opts.hat) {
      const hc = HATS[opts.hat].color;
      c.fillStyle = hc; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(p.x, by - 51 * s, 15 * s, 4 * s, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(p.x - 9 * s, by - 51 * s); c.lineTo(p.x - 5 * s, by - 68 * s); c.lineTo(p.x + 5 * s, by - 68 * s); c.lineTo(p.x + 9 * s, by - 51 * s); c.closePath(); c.fill(); c.stroke();
    }
    // anel "você"
    if (me && m.pid === me.pid) {
      c.strokeStyle = '#fff'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(p.x, p.y, 19 * s, 9 * s, 0, 0, 7); c.stroke();
    }
    // nome + papéis (pode ser adiado para ser desenhado por cima da mesa e dos outros personagens)
    const labelFn = () => {
      c.save(); c.globalAlpha = online ? 1 : 0.6;
      const roles = opts.roles || [];
      const fs = Math.max(12, 12.5 * k);
      c.font = `800 ${fs}px system-ui, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const label = m.name;
      const w = c.measureText(label).width + 14, hh = fs + 6;
      const rf = Math.max(15, 16 * k);
      const roleY = by - (opts.hat ? 76 : 62) * s;
      // personagem atrás da mesa: o nome vai acima da cabeça (acima dos papéis), onde nada o cobre
      const ny = opts.nameTop ? roleY - (roles.length ? rf + 8 : 0) - hh - 2 : p.y + 5 * k;
      c.fillStyle = 'rgba(15,18,45,.88)';
      c.beginPath(); c.roundRect(p.x - w / 2, ny, w, hh, 7); c.fill();
      c.fillStyle = '#fff'; c.font = `800 ${fs}px system-ui, sans-serif`;
      c.fillText(label, p.x, ny + hh / 2 + 0.5);
      if (roles.length) {
        const txt = roles.map((r) => ROLE_EMOJI[r]).join(' ');
        c.font = `${rf}px system-ui, sans-serif`;
        const rw = c.measureText(txt).width + 12;
        c.fillStyle = 'rgba(15,18,45,.8)';
        c.beginPath(); c.roundRect(p.x - rw / 2, roleY - rf - 2, rw, rf + 6, 8); c.fill();
        c.fillStyle = '#fff';
        c.fillText(txt, p.x, roleY - rf / 2 + 1);
      }
      c.restore();
    };
    if (opts.labels) opts.labels.push(labelFn); else labelFn();
    c.restore();
  }

  // ---------- sala ----------
  const SEAT = [135, 45, 225, 315, 90, 0, 180, 270].map((a) => [3.5 + 2.15 * Math.cos((a * Math.PI) / 180), 3.5 + 2.15 * Math.sin((a * Math.PI) / 180)]);

  function cellPos(idx, cols, rows) {
    const cx = idx % cols, cy = Math.floor(idx / cols);
    const x0 = 1.0, x1 = 6.0, z1 = 112, z0 = 30;
    const w = (x1 - x0) / cols, h = (z1 - z0) / rows;
    return { x0: x0 + cx * w, x1: x0 + (cx + 1) * w, zt: z1 - cy * h, zb: z1 - (cy + 1) * h };
  }

  function drawRoom(t) {
    const room = S.room, R = ROOMS[room] || ROOMS[1], N = 7, Hh = 135, col = R.color;
    k = Math.min(W / 500, H / (Hh + N * TH + 40));
    ox = W / 2; oy = (H - (Hh + N * TH + 18) * k) / 2 + Hh * k;

    // paredes
    poly([P(0, 0, Hh), P(N, 0, Hh), P(N, 0, 0), P(0, 0, 0)], mix(col, '#1b1f4a', 0.62));
    poly([P(0, 0, Hh), P(0, N, Hh), P(0, N, 0), P(0, 0, 0)], mix(col, '#1b1f4a', 0.74));
    // lambri (faixa inferior) e filetes de painel nas paredes
    poly([P(0, 0, 38), P(N, 0, 38), P(N, 0, 6), P(0, 0, 6)], 'rgba(0,0,0,.16)');
    poly([P(0, 0, 38), P(0, N, 38), P(0, N, 6), P(0, 0, 6)], 'rgba(0,0,0,.14)');
    poly([P(0, 0, 40), P(N, 0, 40), P(N, 0, 38), P(0, 0, 38)], 'rgba(255,255,255,.22)');
    poly([P(0, 0, 40), P(0, N, 40), P(0, N, 38), P(0, 0, 38)], 'rgba(255,255,255,.16)');
    for (let n = 1; n < N; n++) {
      poly([P(n, 0, 38), P(n + 0.04, 0, 38), P(n + 0.04, 0, 6), P(n, 0, 6)], 'rgba(0,0,0,.12)');
      poly([P(0, n, 38), P(0, n + 0.04, 38), P(0, n + 0.04, 6), P(0, n, 6)], 'rgba(0,0,0,.1)');
    }
    // sanca de luz no topo das paredes
    poly([P(0, 0, Hh), P(N, 0, Hh), P(N, 0, Hh - 5), P(0, 0, Hh - 5)], 'rgba(255,255,255,.16)');
    poly([P(0, 0, Hh), P(0, N, Hh), P(0, N, Hh - 5), P(0, 0, Hh - 5)], 'rgba(255,255,255,.11)');
    // rodapé
    poly([P(0, 0, 6), P(N, 0, 6), P(N, 0, 0), P(0, 0, 0)], 'rgba(255,255,255,.12)');
    poly([P(0, 0, 6), P(0, N, 6), P(0, N, 0), P(0, 0, 0)], 'rgba(255,255,255,.08)');
    // luz: degradê nas paredes e feixe de uma janela invisível
    { const g1 = c.createLinearGradient(0, P(0, 0, Hh).y, 0, P(0, 0, 0).y); g1.addColorStop(0, 'rgba(255,255,255,.10)'); g1.addColorStop(1, 'rgba(0,0,0,.18)');
      c.fillStyle = g1; c.beginPath(); [P(0, 0, Hh), P(N, 0, Hh), P(N, 0, 0), P(0, 0, 0)].forEach((q, n) => n ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.fill();
      c.beginPath(); [P(0, 0, Hh), P(0, N, Hh), P(0, N, 0), P(0, 0, 0)].forEach((q, n) => n ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.fill(); }
    // piso
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const lit = 0.1 - (i + j) * 0.013; // luz mais forte perto da parede de fundo
      poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], mix(col, '#fff7e8', Math.min(0.92, ((i + j) % 2 ? 0.8 : 0.7) + lit)), 'rgba(0,0,0,.07)', 1);
      // veios sutis (madeira) em cada ladrilho
      c.strokeStyle = 'rgba(0,0,0,.045)'; c.lineWidth = 1;
      for (let g = 1; g <= 2; g++) { const a = P(i + 0.1, j + g / 3), b = P(i + 0.9, j + g / 3 + (((i * 7 + j * 3) % 5) - 2) * 0.02); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
    // reflexo suave de luz no piso
    { c.save(); c.globalAlpha = 0.09; c.fillStyle = '#fff'; c.beginPath(); [P(0.5, 0.5), P(3.2, 0.5), P(6.5, 3.8), P(6.5, 5.2)].forEach((q, n) => n ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.closePath(); c.fill(); c.restore(); }
    // sombra de contato (oclusão) no encontro das paredes com o piso
    for (let n = 0; n < 4; n++) {
      poly([P(0, 0, 0), P(N, 0, 0), P(N, 0.14 + n * 0.1, 0), P(0, 0.14 + n * 0.1, 0)], `rgba(0,0,0,${0.09 - n * 0.02})`);
      poly([P(0, 0, 0), P(0, N, 0), P(0.14 + n * 0.1, N, 0), P(0.14 + n * 0.1, 0, 0)], `rgba(0,0,0,${0.09 - n * 0.02})`);
    }
    poly([P(1.5, 1.5), P(5.5, 1.5), P(5.5, 5.5), P(1.5, 5.5)], mix(col, '#10122b', 0.3, 0.5), 'rgba(255,255,255,.28)', 2);
    poly([P(1.85, 1.85), P(5.15, 1.85), P(5.15, 5.15), P(1.85, 5.15)], null, 'rgba(255,255,255,.18)', 1.5);
    poly([P(0, N, 0), P(N, N, 0), P(N, N, -14), P(0, N, -14)], mix(col, '#10122b', 0.55));
    poly([P(N, 0, 0), P(N, N, 0), P(N, N, -14), P(N, 0, -14)], mix(col, '#10122b', 0.7));

    // quadro de post-its (parede da direita) nas salas de ideação; nas outras, uma parede temática
    const cols = 8, rows = 4;
    const ideasHere = S.ideas.filter((i) => i.room === room);
    if (room > 4) backWall(room, t);
    else {
    poly([P(0.8, 0, 120), P(6.2, 0, 120), P(6.2, 0, 22), P(0.8, 0, 22)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.35)', 1.5);
    for (let n = 0; n < cols * rows; n++) {
      const q = cellPos(n, cols, rows);
      const pad = 0.04;
      const quad = [P(q.x0 + pad, 0, q.zt - 3), P(q.x1 - pad, 0, q.zt - 3), P(q.x1 - pad, 0, q.zb + 3), P(q.x0 + pad, 0, q.zb + 3)];
      const idea = ideasHere[n];
      if (idea) {
        const m = S.members.find((x) => x.pid === idea.author);
        const fly = st.flyers.find((f) => f.idx === n && now() - f.t0 < 0.9);
        if (!fly) poly(quad, idea.source === 'oracle' && !idea.curated ? '#adb5bd' : (m?.color || '#ffd43b'), 'rgba(0,0,0,.25)');
      } else poly(quad, 'rgba(255,255,255,.05)');
    }
    planeText('MURAL DE IDEIAS', 3.5, 0, 127, 'x', 17, 'rgba(255,255,255,.9)');
    }
    // janelas decorativas
    if (room <= 3) {
      poly([P(0, 0.9, 112), P(0, 2.5, 112), P(0, 2.5, 52), P(0, 0.9, 52)], mix('#74c0fc', '#1b1f4a', 0.25), 'rgba(255,255,255,.5)', 2);
      poly([P(0, 4.6, 112), P(0, 6.2, 112), P(0, 6.2, 52), P(0, 4.6, 52)], mix('#74c0fc', '#1b1f4a', 0.25), 'rgba(255,255,255,.5)', 2);
    }

    roomProps(room, t, col);
    hourglass(6.35, 0.75);
    if (room !== 3) lamp(0.55, 5.7, t);
    plant(0.55, 0.55, t);

    // mesa + avatares (ordem de profundidade)
    const members = S.members;
    const seat = (i) => SEAT[i % SEAT.length];
    const behind = [], front = [];
    members.forEach((m, i) => { const [x, y] = seat(i); (x > 4.4 || y > 4.4 ? front : behind).push({ m, i, x, y }); });
    const byDepth = (a, b) => a.x + a.y - (b.x + b.y);
    const labels = [];
    const draw = (e) => {
      const roles = ROLE_ROLES(e.m.pid);
      const hat = room === 3 ? HAT_KEYS[(e.i + S.hatShift) % 6] : null;
      avatar(e.m, e.x, e.y, t, e.i, { roles, hat, labels, nameTop: behind.includes(e) });
    };
    behind.sort(byDepth).forEach(draw);
    // mesa
    shadowEllipse(P(3.5, 3.5, 0), 62, 30, 0.2);
    for (let n = 3; n >= 0; n--) shadowEllipse(P(3.55, 3.6, 0), (64 + n * 7) * 1, (31 + n * 3.5) * 1, 0.07);
    box(2.7, 2.7, 0, 1.6, 1.6, 26, '#c58b4e', 'rgba(0,0,0,.25)');
    c.strokeStyle = 'rgba(90,50,20,.22)'; c.lineWidth = Math.max(1, k * 0.9);
    for (let g = 1; g < 6; g++) { const a = P(2.7 + g * 0.27, 2.72, 26), b = P(2.7 + g * 0.27 + (g % 2 ? 0.05 : -0.05), 4.28, 26); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    const tops = Math.min(6, ideasHere.length);
    for (let n = 0; n < tops; n++) {
      const m = S.members.find((x) => x.pid === ideasHere[n].author);
      const gx = 2.95 + (n % 3) * 0.42, gy = 2.95 + Math.floor(n / 3) * 0.6;
      box(gx, gy, 26, 0.3, 0.3, 2, m?.color || '#ffd43b');
    }
    themeProps(room, t);
    front.sort(byDepth).forEach(draw);
    labels.forEach((fn) => fn());

    // flyers
    for (const f of st.flyers) {
      const u = (now() - f.t0) / 0.9;
      if (u >= 1) continue;
      const mi = S.members.findIndex((m) => m.pid === f.author);
      const [sx, sy] = seat(Math.max(0, mi));
      const a = P(sx, sy, 50);
      const q = cellPos(f.idx % 32, cols, rows);
      const b = P((q.x0 + q.x1) / 2, 0, (q.zt + q.zb) / 2);
      const e = u * u * (3 - 2 * u);
      const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(u * Math.PI) * 50 * k;
      c.save(); c.translate(x, y); c.rotate(u * 6);
      c.fillStyle = f.color; c.fillRect(-7 * k, -7 * k, 14 * k, 14 * k); c.restore();
    }
    st.flyers = st.flyers.filter((f) => now() - f.t0 < 1);
    // poeira de luz e feixe suave
    { c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff';
      c.beginPath(); [P(4.2, 0, 125), P(5.4, 0, 125), P(3.6, 4.6, 0), P(1.8, 3.6, 0)].forEach((q, n) => n ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.55)';
      for (let n = 0; n < 14; n++) {
        const u = (t * 0.03 * (1 + (n % 3) * 0.4) + n * 0.137) % 1, v = (n * 0.619) % 1;
        const q = P(1.5 + v * 4, 1.2 + ((n * 0.37 + u * 0.8) % 1) * 4, 20 + ((u * 1.3 + n * 0.21) % 1) * 90);
        c.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.5 + n); c.beginPath(); c.arc(q.x, q.y, 1.4 * k + (n % 2) * 0.8 * k, 0, 7); c.fill();
      }
      c.globalAlpha = 1; }
    drawFx();
  }

  function lamp(x, y, t) {
    const p = P(x, y, 0), top = P(x, y, 70);
    shadowEllipse(p, 14, 6, 0.28);
    c.strokeStyle = '#6c757d'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(top.x, top.y); c.stroke();
    c.fillStyle = '#495057'; c.beginPath(); c.ellipse(p.x, p.y, 9 * k, 4 * k, 0, 0, 7); c.fill();
    const f = 1 + 0.04 * Math.sin(t * 3);
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(top.x, top.y + 6 * k, 2, top.x, top.y + 6 * k, 60 * k * f);
    g.addColorStop(0, 'rgba(255,214,120,.5)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(top.x, top.y + 6 * k, 60 * k * f, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.moveTo(top.x - 10 * k, top.y + 6 * k); c.lineTo(top.x + 10 * k, top.y + 6 * k); c.lineTo(top.x + 6 * k, top.y - 8 * k); c.lineTo(top.x - 6 * k, top.y - 8 * k); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
  }
  function plant(x, y, t) {
    const p = P(x, y, 0);
    shadowEllipse(p, 14, 6, 0.22);
    box(x - 0.18, y - 0.18, 0, 0.36, 0.36, 15, '#c0724a');
    const top = P(x, y, 15);
    c.fillStyle = '#2f9e44';
    [-1, -0.5, 0, 0.5, 1].forEach((d, i) => {
      const sway = Math.sin(t * 1.6 + i) * 3;
      c.beginPath(); c.ellipse(top.x + d * 13 * k + sway * k, top.y - (14 + (2 - Math.abs(d * 2)) * 6) * k, 5 * k, 15 * k, d * 0.5, 0, 7); c.fill();
    });
  }
  function hourglass(x, y) {
    if (!['diverge', 'organize'].includes(S.phase) || !S.timerEnd) return;
    const total = Math.max(1, S.timerTotal * 1000), left = Math.max(0, S.timerEnd - (Date.now() + st.off));
    const f = Math.min(1, left / total), p = P(x, y, 0);
    shadowEllipse(p, 13, 6, 0.22);
    c.fillStyle = '#8d6e63'; c.fillRect(p.x - 13 * k, p.y - 6 * k, 26 * k, 5 * k); c.fillRect(p.x - 13 * k, p.y - 56 * k, 26 * k, 5 * k);
    c.fillStyle = 'rgba(190,225,255,.28)';
    c.beginPath(); c.moveTo(p.x - 10 * k, p.y - 51 * k); c.lineTo(p.x + 10 * k, p.y - 51 * k); c.lineTo(p.x, p.y - 31 * k); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(p.x - 10 * k, p.y - 11 * k); c.lineTo(p.x + 10 * k, p.y - 11 * k); c.lineTo(p.x, p.y - 31 * k); c.closePath(); c.fill();
    c.fillStyle = '#fcc419';
    c.beginPath(); c.moveTo(p.x - 10 * k * f, p.y - 31 * k - 20 * k * f); c.lineTo(p.x + 10 * k * f, p.y - 31 * k - 20 * k * f); c.lineTo(p.x, p.y - 31 * k); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(p.x - 10 * k * (1 - f), p.y - 11 * k); c.lineTo(p.x + 10 * k * (1 - f), p.y - 11 * k); c.lineTo(p.x, p.y - 11 * k - 20 * k * (1 - f)); c.closePath(); c.fill();
    if (f > 0.02 && f < 1) { c.strokeStyle = '#fcc419'; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(p.x, p.y - 31 * k); c.lineTo(p.x, p.y - 11 * k - 20 * k * (1 - f)); c.stroke(); }
  }
  function gear(cx, cy, r, teeth, rot, color) {
    c.save(); c.translate(cx, cy); c.rotate(rot); c.fillStyle = color; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.82 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(10,12,35,.7)'; c.beginPath(); c.arc(0, 0, r * 0.3, 0, 7); c.fill(); c.restore();
  }
  function themeProps(room, t) {
    const T = P(3.5, 3.5, 26);
    if (room === 1) { // lâmpadas na parede acendem com cada ideia
      const glow = Math.max(0, 1 - (now() - st.flash) / 0.7);
      for (const x of [0.35, 6.65]) {
        const p = P(x, 0.1, 96);
        c.fillStyle = `rgba(255,224,102,${0.12 + 0.45 * glow})`; c.beginPath(); c.arc(p.x, p.y, (22 + 14 * glow) * k, 0, 7); c.fill();
        c.fillStyle = glow > 0.05 ? '#ffe066' : '#ffe9a8'; c.beginPath(); c.arc(p.x, p.y, 8 * k, 0, 7); c.fill();
        c.fillStyle = '#6c757d'; c.fillRect(p.x - 3 * k, p.y + 7 * k, 6 * k, 8 * k);
      }
    }
    if (room === 2) { // engrenagens girando na parede da esquerda
      onWall('y', 0, 1.6, 118, () => { gear(0, 0, 24, 9, t * 0.9, '#f59f00'); gear(40, 14, 17, 7, -t * 1.3 + 0.2, '#12b886'); gear(-38, 12, 14, 6, -t * 1.5, '#4c6ef5'); });
      box(2.95, 2.95, 26, 0.55, 0.55, 0.55 * 36 / 2, '#fff', 'rgba(0,0,0,.3)'); // dado
    }
    if (room === 3) { // bandeirinhas com as cores dos chapéus
      for (let i = 0; i < 13; i++) {
        const y = 0.3 + i * 0.52, sag = Math.sin((i / 12) * Math.PI) * 9, sw = Math.sin(t * 2 + i) * 1.5;
        poly([P(0, y, 131 - sag), P(0, y + 0.4, 131 - sag), P(0, y + 0.2, 113 - sag + sw)], HATS[HAT_KEYS[i % 6]].color, 'rgba(0,0,0,.25)');
      }
    }
    if (room === 4) { // copo de lápis na mesa
      box(2.9, 3.0, 26, 0.32, 0.32, 10, '#12b886');
      ['#fa5252', '#fab005', '#4dabf7'].forEach((cc, i) => { const q = P(3.0 + i * 0.1, 3.1 + i * 0.08, 36); c.strokeStyle = cc; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + (i - 1) * 4 * k, q.y - 14 * k); c.stroke(); });
    }
    if (room === 5) { // urna de votação
      box(3.05, 3.05, 26, 0.8, 0.8, 16, '#e03131', 'rgba(0,0,0,.3)');
      poly([P(3.25, 3.35, 42), P(3.65, 3.35, 42), P(3.65, 3.45, 42), P(3.25, 3.45, 42)], '#2b0a0a');
    }
    if (room === 6) { // maquete de papel (v2 ganha uma bandeirinha)
      box(3.0, 3.05, 26, 0.7, 0.55, 9, '#f1f3f5', 'rgba(0,0,0,.3)');
      const r1 = P(3.0, 3.05, 35), r2 = P(3.7, 3.05, 35), r3 = P(3.35, 3.3, 47);
      c.fillStyle = '#ced4da'; c.beginPath(); c.moveTo(r1.x, r1.y); c.lineTo(r2.x, r2.y); c.lineTo(r3.x, r3.y); c.closePath(); c.fill();
      if (S.version >= 2) { const f0 = P(3.35, 3.3, 47); c.strokeStyle = '#495057'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(f0.x, f0.y); c.lineTo(f0.x, f0.y - 20 * k); c.stroke(); c.fillStyle = '#fa5252'; c.fillRect(f0.x, f0.y - 20 * k, 12 * k + Math.sin(t * 4) * 2 * k, 8 * k); }
    }
    if (room === 7) { // caderno e lupa girando sobre a mesa; persona entrevistada
      box(2.95, 3.05, 26, 0.6, 0.45, 3, '#fff9db', 'rgba(0,0,0,.3)');
      const L = P(3.9, 3.7, 52 + Math.sin(t * 2) * 3);
      c.strokeStyle = '#ffd43b'; c.lineWidth = 4 * k; c.beginPath(); c.arc(L.x, L.y, 9 * k, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(L.x + 6 * k, L.y + 6 * k); c.lineTo(L.x + 15 * k, L.y + 15 * k); c.stroke();
    }
    if (room === 8) { // planta baixa enrolada
      box(2.9, 3.05, 26, 0.9, 0.26, 4, '#4dabf7', 'rgba(0,0,0,.3)');
      const q = P(3.9, 3.2, 31); c.strokeStyle = '#fab005'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + 14 * k, q.y - 6 * k); c.stroke();
    }
    if (room === 9) { // robô e holograma
      const think = Math.max(0, 1 - (now() - st.aiThink) / 1.8);
      shadowEllipse(P(5.4, 3.5, 0), 20, 9, 0.25);
      box(5.2, 3.3, 0, 0.5, 0.5, 30, '#adb5bd', 'rgba(0,0,0,.3)');
      box(5.22, 3.32, 30, 0.46, 0.46, 18, '#ced4da', 'rgba(0,0,0,.3)');
      const eye = P(5.68, 3.55, 40), blink = Math.sin(t * 3) > 0.96 ? 0.2 : 1;
      c.fillStyle = think > 0 ? '#ffd43b' : '#22b8cf';
      for (const dy of [0, 0.22]) { const e = P(5.68, 3.45 + dy, 40); c.beginPath(); c.ellipse(e.x, e.y, 3.5 * k, 3.5 * k * blink, 0, 0, 7); c.fill(); }
      void eye;
      const an = P(5.43, 3.55, 52);
      c.strokeStyle = '#868e96'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(an.x, an.y); c.lineTo(an.x, an.y - 12 * k); c.stroke();
      c.fillStyle = Math.sin(t * 6) > 0 || think > 0 ? '#fa5252' : '#fcc4c4'; c.beginPath(); c.arc(an.x, an.y - 14 * k, 3.5 * k, 0, 7); c.fill();
      if (think > 0) { c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.4 + 0.6 * ((Math.floor(t * 4) % 3) === i ? 1 : 0.2); c.beginPath(); c.arc(an.x + (i - 1) * 9 * k, an.y - 30 * k, 3 * k, 0, 7); c.fill(); } c.globalAlpha = 1; }
      const h = P(3.5, 3.5, 56 + Math.sin(t * 2) * 3), sz = (12 + think * 6) * k;
      c.strokeStyle = `rgba(229,153,247,${0.6 + think * 0.4})`; c.lineWidth = 1.8 * k;
      c.strokeRect(h.x - sz, h.y - sz, sz * 2, sz * 2); c.strokeRect(h.x - sz * 0.6, h.y - sz * 1.5, sz * 2, sz * 2);
      c.beginPath(); c.moveTo(h.x - sz, h.y - sz); c.lineTo(h.x - sz * 0.6, h.y - sz * 1.5); c.moveTo(h.x + sz, h.y - sz); c.lineTo(h.x + sz * 1.4, h.y - sz * 1.5); c.moveTo(h.x + sz, h.y + sz); c.lineTo(h.x + sz * 1.4, h.y + sz * 0.5); c.moveTo(h.x - sz, h.y + sz); c.lineTo(h.x - sz * 0.6, h.y + sz * 0.5); c.stroke();
    }
  }
  function backWall(room, t) {
    const frame = (fill, stroke = 'rgba(255,255,255,.4)', lw = 2) => poly([P(0.8, 0, 120), P(6.2, 0, 120), P(6.2, 0, 22), P(0.8, 0, 22)], fill, stroke, lw);
    const title = (txt) => planeText(txt, 3.5, 0, 128, 'x', 16, '#ffffff');
    if (room === 7) { // quadro de cortiça da pesquisa, com fios entre as polaroids
      frame('#b98b5e', 'rgba(60,35,10,.8)', 3); title('QUADRO DA PESQUISA');
      const n = S.emp.asked.length, pts = [];
      for (let i = 0; i < 6; i++) {
        const xc = 1.85 + (i % 3) * 1.65, zc = 96 - Math.floor(i / 3) * 46, on = i < n;
        pts.push(P(xc, 0, zc + 20));
        onWall('x', xc, 0, zc, () => {
          c.fillStyle = on ? '#fffdf5' : 'rgba(255,255,255,.16)'; c.fillRect(-27, -22, 54, 46);
          if (on) { c.fillStyle = ['#74c0fc', '#ffa8a8', '#8ce99a', '#ffe066', '#d0bfff', '#99e9f2'][i]; c.fillRect(-23, -18, 46, 28); c.fillStyle = '#495057'; c.font = '800 16px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, -4); c.fillStyle = '#adb5bd'; c.fillRect(-18, 14, 36, 3); }
          c.fillStyle = '#e03131'; c.beginPath(); c.arc(0, -24, 4.5, 0, 7); c.fill();
        });
      }
      c.strokeStyle = '#c92a2a'; c.lineWidth = 2 * k; c.beginPath();
      for (let i = 0; i < n; i++) (i ? c.lineTo(pts[i].x, pts[i].y) : c.moveTo(pts[i].x, pts[i].y));
      c.stroke();
    }
    if (room === 9) { // terminal que "digita" a resposta
      frame('#0b1020', 'rgba(174,62,201,.9)', 3); title('TERMINAL DO ORÁCULO');
      const a = S.ai, has = a.rounds.length > 0, prog = st.aiThink ? Math.min(1, (now() - st.aiThink) / 1.8) : (has ? 1 : 0);
      for (let i = 0; i < 9; i++) {
        const z = 108 - i * 10, w = 1.2 + ((i * 37) % 5) * 0.75, shown = has ? Math.max(0, Math.min(1, prog * 9 - i)) : 0;
        if (shown > 0) poly([P(1.1, 0, z), P(1.1 + w * shown, 0, z), P(1.1 + w * shown, 0, z - 5), P(1.1, 0, z - 5)], i % 4 === 0 ? '#ffd43b' : '#51cf66');
      }
      if (Math.sin(t * 5) > 0) poly([P(1.1, 0, 20 + 8), P(1.35, 0, 28), P(1.35, 0, 22), P(1.1, 0, 22)], '#51cf66');
      if (!has) planeText('Aguardando o prompt…', 3.5, 0, 70, 'x', 14, 'rgba(255,255,255,.7)');
    }
    if (room === 5) { // placar da votação: cada finalista mostra seus votos em moedinhas
      frame('rgba(10,12,35,.62)'); title('PLACAR DA VOTAÇÃO');
      if (!S.finalists.length) planeText('Aguardando os finalistas…', 3.5, 0, 70, 'x', 14, 'rgba(255,255,255,.75)');
      S.finalists.slice(0, 3).forEach((id, i) => {
        const xc = 1.95 + i * 1.6, v = Object.values(S.votes).reduce((a, o) => a + (o[id] || 0), 0);
        onWall('x', xc, 0, 78, () => {
          c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-26, -48, 52, 96);
          c.fillStyle = '#40c057'; c.beginPath(); c.arc(0, -32, 11, 0, 7); c.fill();
          c.fillStyle = '#fff'; c.font = '900 14px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 0, -31);
          for (let j = 0; j < Math.min(v, 12); j++) { c.fillStyle = '#ffd43b'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(-14 + (j % 4) * 9.4, -6 + Math.floor(j / 4) * 11, 4.2, 0, 7); c.fill(); c.stroke(); }
        });
      });
    }
    if (room === 6) { // bancada de ferramentas (painel perfurado)
      frame('#d8b08c', 'rgba(70,40,15,.8)', 3); title('BANCADA DO PROTÓTIPO');
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) onWall('x', 1.1 + i * 0.58, 0, 108 - j * 22, () => { c.fillStyle = 'rgba(70,40,15,.35)'; c.beginPath(); c.arc(0, 0, 2, 0, 7); c.fill(); });
      onWall('x', 1.9, 0, 80, () => { c.fillStyle = '#6d4c41'; c.fillRect(-3, -18, 6, 40); c.fillStyle = '#868e96'; c.fillRect(-16, -26, 32, 12); }); // martelo
      onWall('x', 3.5, 0, 80, () => { c.fillStyle = '#fcc419'; c.fillRect(-9, -34, 18, 70); c.fillStyle = '#495057'; for (let i = 0; i < 8; i++) c.fillRect(-9, -30 + i * 8, i % 2 ? 7 : 12, 1.6); }); // régua
      onWall('x', 5.1, 0, 80, () => { c.strokeStyle = '#495057'; c.lineWidth = 3; c.beginPath(); c.moveTo(-12, 28); c.lineTo(8, -18); c.moveTo(12, 28); c.lineTo(-8, -18); c.stroke(); c.strokeStyle = '#fa5252'; c.beginPath(); c.arc(-12, 32, 6, 0, 7); c.arc(12, 32, 6, 0, 7); c.stroke(); }); // tesoura
    }
    if (room === 8) { // linha do tempo com 3 marcos que acendem
      frame('rgba(10,12,35,.62)'); title('LINHA DO TEMPO');
      poly([P(1.2, 0, 72), P(5.8, 0, 72), P(5.8, 0, 68), P(1.2, 0, 68)], 'rgba(255,255,255,.5)');
      [1.8, 3.5, 5.2].forEach((xc, i) => {
        const m = S.pmc.time[i], on = String(m.what || '').trim().length >= 3;
        onWall('x', xc, 0, 70, () => {
          c.fillStyle = on ? '#ff922b' : 'rgba(255,255,255,.2)'; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(0, -16); c.lineTo(15, 0); c.lineTo(0, 16); c.lineTo(-15, 0); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = '#fff'; c.font = '900 13px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M' + (i + 1), 0, 1);
        });
        if (on && m.when) planeText(String(m.when).slice(0, 12), xc, 0, 46, 'x', 13, '#ffd8a8');
      });
    }
  }

  function ROLE_ROLES(pid) {
    // mesma regra do servidor (rotação por sala)
    const n = S.members.length; const shift = Math.max(0, posOf(S.room) - 1);
    return ['Facilitador', 'Escriba', 'Provocador', 'Curador'].filter((r, i) => S.members[(i + shift) % n]?.pid === pid);
  }

  function roomProps(room, t, col) {
    const ideasHere = S.ideas.filter((i) => i.room === room);
    if (room === 1) {
      // nuvem de tempestade sobre a mesa, com raio quando entra ideia
      const p = P(3.5, 3.5, 128 + Math.sin(t * 1.5) * 4);
      c.fillStyle = '#5c6bc0';
      for (const [dx, dy, r] of [[-28, 4, 18], [-6, -6, 24], [20, 2, 20], [38, 8, 14], [-44, 10, 12]]) { c.beginPath(); c.arc(p.x + dx * k, p.y + dy * k, r * k, 0, 7); c.fill(); }
      c.fillStyle = '#7986cb';
      c.beginPath(); c.arc(p.x - 6 * k, p.y - 12 * k, 16 * k, 0, 7); c.fill();
      if (now() - st.flash < 0.5) {
        c.fillStyle = '#ffe066'; c.beginPath();
        c.moveTo(p.x, p.y + 12 * k); c.lineTo(p.x - 10 * k, p.y + 42 * k); c.lineTo(p.x - 1 * k, p.y + 40 * k);
        c.lineTo(p.x - 8 * k, p.y + 70 * k); c.lineTo(p.x + 12 * k, p.y + 34 * k); c.lineTo(p.x + 2 * k, p.y + 36 * k); c.closePath(); c.fill();
      }
    }
    if (room === 2) {
      poly([P(0.05, 0.6, 46), P(0.55, 0.6, 46), P(0.55, 6.4, 46), P(0.05, 6.4, 46)], '#8d6e63');
      box(0.05, 0.6, 38, 0.5, 5.8, 8, '#6d4c41');
      const used = new Set(ideasHere.map((i) => i.lens));
      Object.keys(LENSES).forEach((L, i) => {
        const y = 0.75 + i * 0.8, on = used.has(L);
        const cc = ['#fa5252', '#fd7e14', '#fab005', '#40c057', '#15aabf', '#4c6ef5', '#be4bdb'][i];
        box(0.1, y, 46, 0.5, 0.5, 26, on ? cc : mix(cc, '#2b2d52', 0.55));
        const tp = P(0.35, y + 0.25, 72);
        c.font = `900 ${14 * k}px system-ui`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L, tp.x, tp.y);
      });
    }
    if (room === 3) {
      const worn = new Set(S.members.map((m, i) => HAT_KEYS[(i + S.hatShift) % 6]));
      HAT_KEYS.forEach((h, i) => {
        const y = 0.9 + i * 0.95;
        box(0.3, y, 0, 0.14, 0.14, 62, '#8d6e63');
        if (worn.has(h)) return; // chapéu está na cabeça de alguém
        const p = P(0.37, y + 0.07, 62);
        c.fillStyle = HATS[h].color; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1;
        c.beginPath(); c.ellipse(p.x, p.y, 14 * k, 4 * k, 0, 0, 7); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(p.x - 8 * k, p.y); c.lineTo(p.x - 4 * k, p.y - 17 * k); c.lineTo(p.x + 4 * k, p.y - 17 * k); c.lineTo(p.x + 8 * k, p.y); c.closePath(); c.fill(); c.stroke();
      });
    }
    if (room === 4) {
      poly([P(0, 0.7, 118), P(0, 6.3, 118), P(0, 6.3, 28), P(0, 0.7, 28)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.35)', 1.5);
      for (let n = 0; n < 8; n++) {
        const cx = n % 4, cy = Math.floor(n / 4);
        const y0 = 0.9 + cx * 1.3, y1 = y0 + 1.15, zt = 112 - cy * 44, zb = zt - 38;
        const idea = ideasHere.find((i) => i.slot === n);
        const m = idea && S.members.find((x) => x.pid === idea.author);
        const fill = idea ? (idea.source === 'oracle' && !idea.curated ? '#adb5bd' : m?.color || '#ffd43b') : 'rgba(255,255,255,.06)';
        poly([P(0, y0, zt), P(0, y1, zt), P(0, y1, zb), P(0, y0, zb)], fill, 'rgba(255,255,255,.4)');
        planeText(String(n + 1), 0, (y0 + y1) / 2, (zt + zb) / 2, 'y', 18, idea ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.45)');
      }
    }
    if (room === 9) {
      // Console do Oráculo: 5 peças do prompt acendem; barras mostram a resposta
      const a = S.ai, keys = Object.keys(AI_PIECES), last = a.rounds[a.rounds.length - 1];
      poly([P(0, 0.8, 124), P(0, 6.2, 124), P(0, 6.2, 36), P(0, 0.8, 36)], 'rgba(10,12,35,.6)', 'rgba(255,255,255,.4)', 1.5);
      keys.forEach((k, n) => {
        const y0 = 0.95 + n * 1.02;
        poly([P(0, y0, 118), P(0, y0 + 0.92, 118), P(0, y0 + 0.92, 96), P(0, y0, 96)], a.picks[k] ? 'rgba(229,153,247,.9)' : 'rgba(255,255,255,.1)', 'rgba(255,255,255,.3)');
        planeText(AI_PIECES[k].name.slice(0, 4).toUpperCase(), 0, y0 + 0.46, 107, 'y', 6, a.picks[k] ? '#2b1233' : 'rgba(255,255,255,.55)', 'center', '800');
      });
      for (let i = 0; i < 5; i++) {
        const z = 86 - i * 11, v = last && S.ai.verdicts[last.items[i].id];
        poly([P(0, 1.0, z), P(0, 5.9, z), P(0, 5.9, z - 8), P(0, 1.0, z - 8)], last ? (v ? (v === 'ok' ? 'rgba(64,192,87,.75)' : 'rgba(250,82,82,.7)') : 'rgba(255,255,255,.35)') : 'rgba(255,255,255,.08)');
      }
    }
    if (room === 8) {
      // Canvas na parede: 8 blocos que acendem quando preenchidos
      const p = S.pmc, L = (v, n) => String(v || '').trim().length >= n;
      const done = [L(p.just, 10), L(p.goal, 10), L(p.product, 10), L(p.stake, 10), p.deliv.every((x) => L(x, 5)), p.risks.some((x) => L(x.r, 5) && L(x.a, 5)), p.time.every((x) => L(x.what, 3)), L(p.costItems, 5)];
      const names = ['JUSTIF.', 'OBJETIVO', 'PRODUTO', 'STAKEH.', 'ENTREGAS', 'RISCOS', 'PRAZO', 'CUSTOS'];
      poly([P(0, 0.7, 126), P(0, 6.3, 126), P(0, 6.3, 36), P(0, 0.7, 36)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.4)', 1.5);
      names.forEach((nm, n) => {
        const y0 = 0.8 + (n % 4) * 1.36, z0 = 122 - Math.floor(n / 4) * 44;
        poly([P(0, y0, z0), P(0, y0 + 1.28, z0), P(0, y0 + 1.28, z0 - 40), P(0, y0, z0 - 40)], done[n] ? 'rgba(255,146,43,.85)' : 'rgba(255,255,255,.09)', 'rgba(255,255,255,.3)');
        planeText(nm, 0, y0 + 0.64, z0 - 20, 'y', 7, done[n] ? '#fff' : 'rgba(255,255,255,.6)', 'center', '800');
      });
    }
    if (room === 7) {
      // Mapa da Empatia na parede: 4 quadrantes e anotações como post-its
      poly([P(0, 0.9, 122), P(0, 6.1, 122), P(0, 6.1, 40), P(0, 0.9, 40)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.4)', 1.5);
      const cols = { diz: '#ffd43b', pensa: '#74c0fc', faz: '#69db7c', sente: '#ff8787' };
      Object.keys(QUADS).forEach((q, n) => {
        const y0 = 0.95 + (n % 2) * 2.6, z0 = 120 - Math.floor(n / 2) * 40;
        poly([P(0, y0, z0), P(0, y0 + 2.5, z0), P(0, y0 + 2.5, z0 - 38), P(0, y0, z0 - 38)], 'rgba(255,255,255,.07)', 'rgba(255,255,255,.25)');
        planeText(QUADS[q].name.toUpperCase(), 0, y0 + 1.25, z0 - 6, 'y', 9, 'rgba(255,255,255,.8)', 'center', '800');
        S.emp.notes.filter((x) => S.emp.map[x.id] === q).slice(0, 4).forEach((x, i) => {
          const yy = y0 + 0.25 + (i % 2) * 1.15, zz = z0 - 12 - Math.floor(i / 2) * 12;
          poly([P(0, yy, zz), P(0, yy + 1.0, zz), P(0, yy + 1.0, zz - 10), P(0, yy, zz - 10)], cols[q]);
        });
      });
      // persona entrevistada no tapete
      const pp = P(5.2, 3.5, 0), name = S.briefing.persona.split(',')[0];
      c.fillStyle = '#15aabf'; c.beginPath(); c.arc(pp.x, pp.y - 30 * k, 14 * k, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(pp.x - 10 * k, pp.y - 16 * k, 20 * k, 22 * k);
      c.font = `${18 * k}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('🙂', pp.x, pp.y - 30 * k);
      c.font = `800 ${9 * k}px system-ui`; c.fillText(name, pp.x, pp.y + 14 * k);
      if (S.emp.asked.length) { c.font = `${16 * k}px system-ui`; c.fillText('💬', pp.x + 14 * k, pp.y - 52 * k - Math.sin(t * 3) * 3 * k); }
    }
    if (room === 6) {
      // painel de storyboard na parede e personas de teste em pé
      poly([P(0, 0.9, 120), P(0, 6.1, 120), P(0, 6.1, 56), P(0, 0.9, 56)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.4)', 1.5);
      const steps = S.proto.steps;
      for (let i = 0; i < 3; i++) {
        const y0 = 1.05 + i * 1.7, fill = steps[i] ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.12)';
        poly([P(0, y0, 114), P(0, y0 + 1.55, 114), P(0, y0 + 1.55, 62), P(0, y0, 62)], fill, 'rgba(0,0,0,.25)');
        planeText(steps[i] ? String(i + 1) : '?', 0, y0 + 0.78, 88, 'y', 22, steps[i] ? '#7950f2' : 'rgba(255,255,255,.4)');
      }
      planeText(S.proto.name ? S.proto.name.slice(0, 22) : 'PROTÓTIPO', 0, 3.5, 128, 'y', 10, '#fff');
      const T = S.tests[S.version] || {};
      S.personas.forEach((p, i) => {
        const pos = P(6.0, 1.6 + i * 1.9, 0), r = T[p.id] && T[p.id].r;
        c.fillStyle = p.color; c.beginPath(); c.arc(pos.x, pos.y - 26 * k, 13 * k, 0, 7); c.fill();
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(pos.x - 9 * k, pos.y - 14 * k, 18 * k, 20 * k);
        c.font = `${16 * k}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
        c.fillText(p.emoji, pos.x, pos.y - 26 * k);
        if (r) c.fillText({ ok: '😍', doubt: '🤔', no: '😠' }[r], pos.x + 4 * k, pos.y - 50 * k - Math.sin(t * 3 + i) * 3 * k);
      });
    }
    if (room === 5) {
      poly([P(0, 1.2, 118), P(0, 5.8, 118), P(0, 5.8, 28), P(0, 1.2, 28)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.4)', 1.5);
      const quad = (cy, cz, fill, label) => {
        const y0 = 1.3 + (1 - cy) * 2.25, z0 = 32 + (1 - cz) * 42;
        poly([P(0, y0, z0 + 40), P(0, y0 + 2.15, z0 + 40), P(0, y0 + 2.15, z0), P(0, y0, z0)], fill);
        planeText(label, 0, y0 + 1.07, z0 + 33, 'y', 9, 'rgba(255,255,255,.85)', 'center', '700');
      };
      // colunas = esforço (baixo→alto), linhas = impacto (alto em cima)
      quad(0, 1, 'rgba(64,192,87,.55)', 'FAZER JÁ'); quad(1, 1, 'rgba(250,176,5,.5)', 'PLANEJAR');
      quad(0, 0, 'rgba(77,171,247,.5)', 'QUICK WIN'); quad(1, 0, 'rgba(250,82,82,.45)', 'DESCARTAR');
      S.finalists.forEach((id, n) => {
        const pos = S.matrix[id]; if (!pos) return;
        const cy = pos.effort === 'baixo' ? 0 : 1, cz = pos.impact === 'alto' ? 1 : 0;
        const y = 1.3 + (1 - cy) * 2.25 + 0.4 + (n % 3) * 0.6, z = 32 + (1 - cz) * 42 + 10 + (n % 2) * 12;
        const p = P(0, y, z);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 7 * k, 0, 7); c.fill();
        c.fillStyle = '#212529'; c.font = `900 ${9 * k}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n + 1), p.x, p.y);
      });
    }
  }

  // ---------- prédio (hub) ----------
  function drawHub(t) {
    const LH = 64, L = ORDER.length + 2;
    k = Math.min(W / 360, H / 990);
    ox = W / 2 - 30 * k; oy = (H - 970 * k) / 2 + 765 * k;
    // céu estrelado
    c.fillStyle = '#fff';
    for (let n = 0; n < 46; n++) { const sx = (n * 977 % 1000) / 1000 * W, sy = (n * 613 % 1000) / 1000 * H * 0.8; c.globalAlpha = 0.2 + 0.35 * Math.abs(Math.sin(t * 0.8 + n)); c.beginPath(); c.arc(sx, sy, (n % 3 ? 0.9 : 1.6), 0, 7); c.fill(); }
    c.globalAlpha = 1;
    // chão e calçada
    poly([P(-2.2, -2.2), P(7, -2.2), P(7, 7.5), P(-2.2, 7.5)], 'rgba(255,255,255,.06)');
    poly([P(-0.5, 4, 0), P(4.6, 4, 0), P(4.6, 7.2, 0), P(-0.5, 7.2, 0)], 'rgba(255,255,255,.07)', 'rgba(255,255,255,.1)', 1);
    for (let n = 0; n < 5; n++) poly([P(1.7, 4.2 + n * 0.62, 0), P(2.7, 4.2 + n * 0.62, 0), P(2.7, 4.55 + n * 0.62, 0), P(1.7, 4.55 + n * 0.62, 0)], 'rgba(255,255,255,.12)');
    const target = S.phase === 'final' ? L - 1 : posOf(S.room);
    const here_ = posOf(S.room);
    st.elev += (target - st.elev) * Math.min(1, st.dt * 2.2);
    const doneRoom = (lv) => S.scores[ORDER[lv - 1]];
    for (let lv = 0; lv < L; lv++) {
      const z0 = lv * LH, h = LH - 5;
      const rid = lv >= 1 && lv <= ORDER.length ? ORDER[lv - 1] : 0;
      const base = lv === 0 ? '#868e96' : lv === L - 1 ? '#fab005' : ROOMS[rid].color;
      const locked = lv > here_ && S.phase !== 'final';
      const here = lv === here_;
      const topC = locked ? mix(base, '#1b1f4a', 0.6) : mix(base, '#ffffff', 0.2);
      const leftC = locked ? mix(base, '#1b1f4a', 0.75) : mix(base, '#000000', 0.16);
      const rightC = locked ? mix(base, '#10122b', 0.85) : mix(base, '#000000', 0.4);
      poly([P(0, 0, z0 + h), P(4, 0, z0 + h), P(4, 4, z0 + h), P(0, 4, z0 + h)], topC);
      poly([P(0, 4, z0 + h), P(4, 4, z0 + h), P(4, 4, z0), P(0, 4, z0)], leftC, 'rgba(0,0,0,.3)');
      poly([P(4, 0, z0 + h), P(4, 4, z0 + h), P(4, 4, z0), P(4, 0, z0)], rightC, 'rgba(0,0,0,.3)');
      // janelas na face esquerda
      for (let w = 0; w < 3; w++) {
        const x0 = 0.45 + w * 1.15;
        poly([P(x0, 4, z0 + h - 12), P(x0 + 0.7, 4, z0 + h - 12), P(x0 + 0.7, 4, z0 + 14), P(x0, 4, z0 + 14)], locked ? 'rgba(20,22,50,.7)' : (here && Math.sin(t * 2 + w * 1.7) > 0.7 ? 'rgba(255,255,255,.98)' : 'rgba(255,244,200,.85)'), 'rgba(0,0,0,.3)');
      }
      if (lv === 0) { // porta e toldo do lobby
        poly([P(2.45, 4, z0 + 40), P(3.35, 4, z0 + 40), P(3.35, 4, z0), P(2.45, 4, z0)], '#5c3d2e', 'rgba(0,0,0,.4)');
        poly([P(2.3, 4, z0 + 44), P(3.5, 4, z0 + 44), P(3.5, 4.5, z0 + 38), P(2.3, 4.5, z0 + 38)], '#e03131', 'rgba(0,0,0,.3)');
      }
      if (here) { c.save(); c.shadowColor = '#fff'; c.shadowBlur = 18 * k; poly([P(0, 4, z0 + h), P(4, 4, z0 + h), P(4, 4, z0), P(0, 4, z0)], null, '#ffffff', 3); c.restore(); }
      // rótulo
      let label = lv === 0 ? 'LOBBY' : lv === L - 1 ? 'COFRE' : `${lv} · ${ROOM_SHORT[rid].toUpperCase()}`;
      // texto na face direita (plano x=4)
      planeText(label, 4, 2.5, z0 + h / 2 + 4, 'y', 13, locked ? 'rgba(255,255,255,.5)' : '#fff');
      const sc = doneRoom(lv);
      if (sc) planeText('★'.repeat(sc.stars) + '☆'.repeat(3 - sc.stars), 4, 2.5, z0 + 12, 'y', 13, '#ffe066');
      else if (locked) planeText('🔒', 4, 2.5, z0 + 14, 'y', 13, '#fff');
    }
    // telhado/baú no topo
    const ztop = L * LH - 5;
    box(1.2, 1.2, ztop, 1.6, 1.0, 14, '#f08c00', 'rgba(0,0,0,.3)');
    box(1.15, 1.15, ztop + 14, 1.7, 1.1, 8, '#ffd43b', 'rgba(0,0,0,.3)');
    { const cp2 = P(2, 1.7, ztop + 26), final = S.phase === 'final';
      c.save(); c.globalCompositeOperation = 'lighter';
      const rg = c.createRadialGradient(cp2.x, cp2.y, 2, cp2.x, cp2.y, (final ? 70 : 38) * k);
      rg.addColorStop(0, `rgba(255,224,102,${final ? 0.75 : 0.35 + 0.15 * Math.sin(t * 2)})`); rg.addColorStop(1, 'rgba(255,224,102,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(cp2.x, cp2.y, (final ? 70 : 38) * k, 0, 7); c.fill();
      if (final) { c.strokeStyle = 'rgba(255,236,150,.5)'; c.lineWidth = 3 * k; for (let r = 0; r < 8; r++) { const a = r * Math.PI / 4 + t * 0.4; c.beginPath(); c.moveTo(cp2.x + Math.cos(a) * 26 * k, cp2.y + Math.sin(a) * 26 * k); c.lineTo(cp2.x + Math.cos(a) * 62 * k, cp2.y + Math.sin(a) * 62 * k); c.stroke(); } }
      c.restore(); }
    { const fp = P(0.3, 0.3, ztop); c.strokeStyle = '#ced4da'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(fp.x, fp.y); c.lineTo(fp.x, fp.y - 38 * k); c.stroke(); c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(fp.x, fp.y - 38 * k); c.lineTo(fp.x + (20 + Math.sin(t * 4) * 3) * k, fp.y - 32 * k); c.lineTo(fp.x, fp.y - 26 * k); c.fill(); }

    // poço do elevador e cabine
    box(4.05, 0.05, 0, 0.75, 0.75, L * LH - 5, '#2b2d52', 'rgba(255,255,255,.12)');
    const zc = st.elev * LH + 6;
    box(4.11, 0.1, zc, 0.63, 0.65, 44, '#ffd43b', 'rgba(0,0,0,.4)');
    // cabeças dos jogadores na cabine
    const cp = P(4.43, 0.42, zc + 30);
    S.members.slice(0, 4).forEach((m, i) => { c.fillStyle = m.color; c.beginPath(); c.arc(cp.x + (i - 1.5) * 9 * k, cp.y - 2 * k, 5.5 * k, 0, 7); c.fill(); });

    // avatares no chão (lobby / cofre)
    if (S.phase === 'lobby' || S.phase === 'final') {
      S.members.forEach((m, i) => avatar(m, 0.3 + (i % 4) * 1.0, 5.0 + Math.floor(i / 4) * 1.1, t, i, { jump: S.phase === 'final', scale: 1.05 }));
    }
  }

  // ---------- loop ----------
  function drawConfetti(dt) {
    for (const p of st.confetti) {
      p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); c.restore();
    }
    st.confetti = st.confetti.filter((p) => p.y < H + 20 && now() - p.t0 < 4);
  }

  let last = now();
  function frame() {
    const t = now(), dt = Math.min(0.05, t - last); last = t;
    if (S && W) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      st.dt = dt;
      const inTrans = st.trans && t - st.trans.t0 < 2.2;
      if (S.phase === 'lobby' || S.phase === 'final' || inTrans) drawHub(t);
      else drawRoom(t);
      { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(5,6,20,0)'); g.addColorStop(1, 'rgba(5,6,20,.38)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      drawConfetti(dt);
      drawStarsFx();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(canvas);

  return { setState, resize };
}
