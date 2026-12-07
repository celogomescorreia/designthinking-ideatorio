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
  const st = { dt: 0.016, prevRoom: null, prevPhase: null, trans: null, seen: null, flyers: [], pulse: {}, confetti: [], elev: 0, flash: 0, lastJudge: 0 };
  const now = () => performance.now() / 1000;

  const P = (x, y, z = 0) => ({ x: ox + ((x - y) * TW / 2) * k, y: oy + ((x + y) * TH / 2) * k - z * k });
  function poly(pts, fill, stroke, lw = 1) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  // caixa: base em (x,y,z), largura w (eixo x), profundidade d (eixo y), altura h (px)
  function box(x, y, z, w, d, h, col, outline) {
    poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], mix(col, '#ffffff', 0.18), outline);
    poly([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], shade(col, 0.82), outline);
    poly([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], shade(col, 0.62), outline);
  }
  // texto sobre um plano: axis 'x' (parede/face voltada a +y) ou 'y' (face voltada a +x)
  function planeText(text, x, y, z, axis, size, color, align = 'center', weight = '800') {
    const u = axis === 'x' ? [TW / 2 / 36, TH / 2 / 36] : [TW / 2 / 36, -TH / 2 / 36];
    const p = P(x, y, z);
    c.save();
    c.transform(u[0] * k, u[1] * k, 0, k, p.x, p.y);
    c.font = `${weight} ${size}px system-ui, sans-serif`;
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
    c.fillText(text, 0, 0);
    c.restore();
  }
  function shadowEllipse(p, rx, ry, a = 0.25) {
    c.beginPath(); c.ellipse(p.x, p.y, rx * k, ry * k, 0, 0, Math.PI * 2); c.fillStyle = `rgba(0,0,0,${a})`; c.fill();
  }

  // ---------- estado ----------
  function setState(s, meInfo) {
    const first = !S;
    const prevS = S;
    S = s; me = meInfo;
    if (first) {
      st.prevRoom = s.room; st.prevPhase = s.phase; st.elev = posOf(s.room);
      st.seen = new Set(s.ideas.map((i) => i.id));
      st.lastJudge = s.lastJudge?.ts || 0;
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
      if (s.phase === 'result' && st.prevPhase !== 'result' && (s.scores[s.room]?.stars || 0) > 0) spawnConfetti();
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
  function avatar(m, x, y, t, i, opts = {}) {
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
    // corpo
    c.fillStyle = m.color;
    c.beginPath(); c.roundRect(p.x - 11 * s, by - 32 * s, 22 * s, 30 * s, 9 * s); c.fill();
    c.fillStyle = 'rgba(0,0,0,.16)';
    c.beginPath(); c.roundRect(p.x + 1 * s, by - 32 * s, 10 * s, 30 * s, 6 * s); c.fill();
    // cabeça
    c.fillStyle = '#ffe0bd';
    c.beginPath(); c.arc(p.x, by - 42 * s, 11 * s, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b2d42';
    c.beginPath(); c.arc(p.x - 4 * s, by - 43 * s, 1.5 * s, 0, 7); c.arc(p.x + 4 * s, by - 43 * s, 1.5 * s, 0, 7); c.fill();
    c.strokeStyle = '#2b2d42'; c.lineWidth = 1.2 * s;
    c.beginPath(); c.arc(p.x, by - 40 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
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
    // nome + papéis
    const roles = opts.roles || [];
    c.font = `800 ${Math.max(10, 11 * k)}px system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'top';
    const label = m.name;
    const w = c.measureText(label).width + 10;
    c.fillStyle = 'rgba(15,18,45,.78)';
    c.beginPath(); c.roundRect(p.x - w / 2, p.y + 5 * k, w, 15 * k, 6); c.fill();
    c.fillStyle = '#fff';
    c.fillText(label, p.x, p.y + 7 * k);
    if (roles.length) {
      c.font = `${Math.max(11, 13 * k)}px system-ui, sans-serif`;
      c.textBaseline = 'bottom';
      c.fillText(roles.map((r) => ROLE_EMOJI[r]).join(''), p.x, by - (opts.hat ? 70 : 56) * s);
    }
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
    // rodapé
    poly([P(0, 0, 6), P(N, 0, 6), P(N, 0, 0), P(0, 0, 0)], 'rgba(255,255,255,.12)');
    poly([P(0, 0, 6), P(0, N, 6), P(0, N, 0), P(0, 0, 0)], 'rgba(255,255,255,.08)');
    // piso
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], mix(col, '#fff7e8', (i + j) % 2 ? 0.82 : 0.72));
    }
    poly([P(0, N, 0), P(N, N, 0), P(N, N, -14), P(0, N, -14)], mix(col, '#10122b', 0.55));
    poly([P(N, 0, 0), P(N, N, 0), P(N, N, -14), P(N, 0, -14)], mix(col, '#10122b', 0.7));

    // quadro de post-its (parede da direita, plano y=0)
    poly([P(0.8, 0, 120), P(6.2, 0, 120), P(6.2, 0, 22), P(0.8, 0, 22)], 'rgba(10,12,35,.55)', 'rgba(255,255,255,.35)', 1.5);
    const cols = 8, rows = 4;
    const ideasHere = S.ideas.filter((i) => i.room === room);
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
    planeText('MURAL DE IDEIAS', 3.5, 0, 126, 'x', 13, 'rgba(255,255,255,.75)');
    // janelas decorativas
    if (room <= 3) {
      poly([P(0, 0.9, 112), P(0, 2.5, 112), P(0, 2.5, 52), P(0, 0.9, 52)], mix('#74c0fc', '#1b1f4a', 0.25), 'rgba(255,255,255,.5)', 2);
      poly([P(0, 4.6, 112), P(0, 6.2, 112), P(0, 6.2, 52), P(0, 4.6, 52)], mix('#74c0fc', '#1b1f4a', 0.25), 'rgba(255,255,255,.5)', 2);
    }

    roomProps(room, t, col);

    // mesa + avatares (ordem de profundidade)
    const members = S.members;
    const seat = (i) => SEAT[i % SEAT.length];
    const behind = [], front = [];
    members.forEach((m, i) => { const [x, y] = seat(i); (x > 4.4 || y > 4.4 ? front : behind).push({ m, i, x, y }); });
    const byDepth = (a, b) => a.x + a.y - (b.x + b.y);
    const draw = (e) => {
      const roles = ROLE_ROLES(e.m.pid);
      const hat = room === 3 ? HAT_KEYS[(e.i + S.hatShift) % 6] : null;
      avatar(e.m, e.x, e.y, t, e.i, { roles, hat });
    };
    behind.sort(byDepth).forEach(draw);
    // mesa
    shadowEllipse(P(3.5, 3.5, 0), 62, 30, 0.2);
    box(2.7, 2.7, 0, 1.6, 1.6, 26, '#c58b4e', 'rgba(0,0,0,.25)');
    const tops = Math.min(6, ideasHere.length);
    for (let n = 0; n < tops; n++) {
      const m = S.members.find((x) => x.pid === ideasHere[n].author);
      const gx = 2.95 + (n % 3) * 0.42, gy = 2.95 + Math.floor(n / 3) * 0.6;
      box(gx, gy, 26, 0.3, 0.3, 2, m?.color || '#ffd43b');
    }
    front.sort(byDepth).forEach(draw);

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
      const rp = P(5.2, 3.5, 0);
      c.font = `${30 * k}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🤖', rp.x, rp.y - 26 * k - Math.sin(t * 2) * 3 * k);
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
    // chão
    poly([P(-2.2, -2.2), P(7, -2.2), P(7, 7), P(-2.2, 7)], 'rgba(255,255,255,.06)');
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
        poly([P(x0, 4, z0 + h - 12), P(x0 + 0.7, 4, z0 + h - 12), P(x0 + 0.7, 4, z0 + 14), P(x0, 4, z0 + 14)], locked ? 'rgba(20,22,50,.7)' : 'rgba(255,244,200,.85)', 'rgba(0,0,0,.3)');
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

    // poço do elevador e cabine
    box(4.05, 0.05, 0, 0.75, 0.75, L * LH - 5, '#2b2d52', 'rgba(255,255,255,.12)');
    const zc = st.elev * LH + 6;
    box(4.11, 0.1, zc, 0.63, 0.65, 44, '#ffd43b', 'rgba(0,0,0,.4)');
    // cabeças dos jogadores na cabine
    const cp = P(4.43, 0.42, zc + 30);
    S.members.slice(0, 4).forEach((m, i) => { c.fillStyle = m.color; c.beginPath(); c.arc(cp.x + (i - 1.5) * 9 * k, cp.y - 2 * k, 5.5 * k, 0, 7); c.fill(); });

    // avatares no chão (lobby / cofre)
    if (S.phase === 'lobby' || S.phase === 'final') {
      S.members.forEach((m, i) => avatar(m, 5.4 + (i % 3) * 0.6, 1.0 + Math.floor(i / 3) * 1.0, t, i, { jump: S.phase === 'final', scale: 0.9 }));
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
      drawConfetti(dt);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(canvas);

  return { setState, resize };
}
