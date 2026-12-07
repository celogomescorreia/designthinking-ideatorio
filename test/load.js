// Teste de carga leve: simula uma turma (padrão 8 grupos x 4 alunos) conectada ao mesmo tempo.
// Uso: npx wrangler dev --port 8787  e depois  node test/load.js [grupos] [alunos]
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const WS = BASE.replace('http', 'ws');
const G = Number(process.argv[2] || 8), P = Number(process.argv[3] || 4);
const CODE = 'LOAD' + Math.floor(Math.random() * 9000 + 1000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r = await fetch(BASE + '/api/class/login', { method: 'POST', body: JSON.stringify({ code: CODE, key: 'segredo' }) });
if (!r.ok) throw new Error('login');
const lat = [], errors = []; let states = 0;
function player(g, p) {
  const ws = new WebSocket(`${WS}/ws/team?class=${CODE}&team=G${g}&teamName=Grupo%20${g}`);
  const c = { ws, pid: `load-${g}-${p}-xxxxxxxx`, name: `A${g}${p}`, sent: new Map(), s: null };
  ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', pid: c.pid, name: c.name }));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { states++; c.s = m.s; for (const [k, t0] of c.sent) { if (m.s.emp?.asked?.includes(k) || k === 'start' && m.s.phase !== 'lobby' || k === 'begin' && m.s.phase === 'diverge') { lat.push(performance.now() - t0); c.sent.delete(k); } } }
    if (m.t === 'error' || m.t === 'fatal') errors.push(m.error);
  };
  ws.onerror = () => errors.push('ws error');
  return c;
}
const all = []; for (let g = 1; g <= G; g++) for (let p = 1; p <= P; p++) all.push(player(g, p));
const t0 = performance.now(); await sleep(2500);
const joined = all.filter((c) => c.s && c.s.members.length === P).length;
console.log(`${all.length} conexões: ${joined} com grupo completo em ${Math.round(performance.now() - t0)} ms`);
// cada grupo: começa, o Facilitador começa a fase e o Provocador faz as entrevistas
for (const c of all) { c.sent.set('start', performance.now()); c.ws.send(JSON.stringify({ t: 'start' })); }
await sleep(1200);
for (const c of all) { c.sent.set('begin', performance.now()); c.ws.send(JSON.stringify({ t: 'begin' })); }
await sleep(1200);
const qs = ['dia', 'dificil', 'tentou', 'sente'];
for (let round = 0; round < 3; round++) { for (const c of all) c.ws.send(JSON.stringify({ t: 'interview', q: qs[round] })); await sleep(700); }
await sleep(1000);
lat.sort((a, b) => a - b);
const pct = (q) => Math.round(lat[Math.min(lat.length - 1, Math.floor(lat.length * q))] || 0);
console.log(`estados recebidos: ${states}; latência de resposta (start/begin) p50=${pct(0.5)} ms, p95=${pct(0.95)} ms, máx=${pct(1)} ms`);
const real = errors.filter((e) => !/Só o|Agora|já|inválida/.test(String(e)));
console.log(`erros inesperados: ${real.length}${real.length ? ' ' + JSON.stringify([...new Set(real)].slice(0, 5)) : ''}`);
const online = (await fetch(`${BASE}/api/class/${CODE}/ranking`).then((x) => x.json())).teams.length;
console.log(`grupos registrados na turma: ${online}/${G}`);
for (const c of all) c.ws.close();
process.exit(real.length || joined < all.length || online < G ? 1 : 0);
