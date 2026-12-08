// Teste de ponta a ponta contra `wrangler dev` (porta 8787): professor + 2 grupos via WebSocket.
// Uso: npx wrangler dev --port 8787  (em outro terminal)  e depois  node test/e2e.test.js
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const WS = BASE.replace('http', 'ws');
const CODE = 'E2E' + Math.floor(Math.random() * 9000 + 1000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const post = (p, body) => fetch(BASE + p, { method: 'POST', body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));

function client(url) {
  const ws = new WebSocket(url);
  const c = { ws, s: null, last: null, errors: [], cls: null };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { c.s = m.s; c.sync = m.sync; }
    if (m.t === 'error' || m.t === 'fatal') c.errors.push(m.error);
    if (m.t === 'class') c.cls = m;
  };
  c.open = new Promise((res) => (ws.onopen = res));
  c.send = (m) => ws.send(JSON.stringify(m));
  return c;
}

// 1) professor cria a turma
let r = await post('/api/class/login', { code: CODE, key: 'segredo' });
assert.equal(r.status, 200); assert.ok(r.body.created);
r = await post('/api/class/login', { code: CODE, key: 'errada' });
assert.equal(r.status, 403);
const info = await fetch(`${BASE}/api/class/${CODE}`).then((x) => x.json());
assert.ok(info.exists);
const none = await fetch(`${BASE}/api/class/NAOEXISTE`).then((x) => x.json());
assert.equal(none.exists, false);

const teacher = client(`${WS}/ws/class?class=${CODE}&key=segredo`);
await teacher.open;
teacher.send({ t: 'config', config: { briefingId: 'julia', timeScale: 0.2, oracle: true, originality: 'rigoroso' } });

// 2) dois grupos
const mk = (team, pid, name) => {
  const c = client(`${WS}/ws/team?class=${CODE}&team=${encodeURIComponent(team)}&teamName=${encodeURIComponent(team)}`);
  c.pid = pid;
  c.open.then(() => c.send({ t: 'hello', pid, name }));
  return c;
};
const a1 = mk('Os Criativos', 'pid-aaaaaaaa', 'Ana');
const a2 = mk('Os Criativos', 'pid-bbbbbbbb', 'Bia');
const b1 = mk('Time B', 'pid-cccccccc', 'Caio');
await sleep(800);
assert.equal(a1.s.members.length, 2);
assert.equal(a1.s.briefing.id, 'julia');
assert.equal(b1.s.members.length, 1);

// quem é quem
const ROLES = ['Facilitador', 'Escriba', 'Provocador', 'Curador'];
const ORDER = [7, 9, 1, 2, 3, 4, 5, 6, 8];
const pos = (room) => ORDER.indexOf(room) + 1;
const holderOf = (c, role) => c.s.members[(ROLES.indexOf(role) + Math.max(0, pos(c.s.room) - 1)) % c.s.members.length].pid;
const fac = () => (holderOf(a1, 'Facilitador') === a1.pid ? a1 : a2);
// Sala de Imersão (primeira): faz 3 perguntas, passa com 0 estrela (custa 15) e sobe para a sala 1
async function imersao(clients) {
  const by = (role) => clients.find((c) => c.pid === holderOf(clients[0], role));
  by('Facilitador').send({ t: 'begin' }); await sleep(150);
  for (const q of ['dia', 'dificil', 'tentou']) { by('Provocador').send({ t: 'interview', q }); await sleep(80); }
  by('Facilitador').send({ t: 'toOrganize' }); await sleep(150);
  by('Facilitador').send({ t: 'finish' }); await sleep(250);
  assert.equal(clients[0].s.phase, 'result');
  by('Facilitador').send({ t: sc0(clients[0]) }); await sleep(200);
  assert.equal(clients[0].s.room, 9);
  // Oficina do Oráculo: monta um prompt (opção 0 de cada peça), envia, revisa e sobe
  by('Facilitador').send({ t: 'begin' }); await sleep(150);
  const owner = { papel: 'Escriba', formato: 'Escriba', contexto: 'Curador', restricao: 'Curador', criterio: 'Provocador' };
  for (const [piece, role] of Object.entries(owner)) { by(role).send({ t: 'aiPick', piece, opt: `${piece}0` }); await sleep(60); }
  by('Facilitador').send({ t: 'aiSend' }); await sleep(150);
  assert.equal(clients[0].s.ai.rounds.length, 1);
  assert.ok(!JSON.stringify(clients[0].s).includes('"flaw"'), 'gabarito não vaza');
  by('Facilitador').send({ t: 'toOrganize' }); await sleep(150);
  by('Facilitador').send({ t: 'finish' }); await sleep(250);
  by('Facilitador').send({ t: clients[0].s.scores[9].stars >= 1 ? 'next' : 'pass' }); await sleep(200);
  assert.equal(clients[0].s.room, 1);
}
const sc0 = (c) => (c.s.scores[7].stars >= 1 ? 'next' : 'pass');
a1.send({ t: 'start' }); await sleep(200);
assert.equal(a1.s.room, 7); assert.equal(a2.s.room, 7);
await imersao([a1, a2]);
fac().send({ t: 'begin' }); await sleep(200);
assert.equal(a1.s.phase, 'diverge');
assert.ok(a1.s.timerTotal <= 70, 'fator de tempo aplicado: ' + a1.s.timerTotal);

a1.send({ t: 'idea', text: 'Cardápio fixo com número de pedido' });
a2.send({ t: 'idea', text: 'Planilha simples com os pedidos da semana' });
a1.send({ t: 'oracle' });
await sleep(300);
assert.equal(a2.s.ideas.length, 5);
assert.equal(a2.s.oracle[1], 1);

// B repete uma ideia parecida -> originalidade
b1.send({ t: 'start' }); await sleep(100); await imersao([b1]); b1.send({ t: 'begin' }); await sleep(100);
b1.send({ t: 'idea', text: 'Cardápio fixo com número do pedido' });
await sleep(300);

// ação sem permissão deve falhar
const notFac = fac() === a1 ? a2 : a1;
notFac.send({ t: 'toOrganize' }); await sleep(200);
assert.ok(notFac.errors.length > 0, 'não-facilitador recebe erro');

fac().send({ t: 'toOrganize' }); await sleep(200);
assert.equal(a1.s.phase, 'organize');
b1.send({ t: 'toOrganize' }); await sleep(100);

// finish de B primeiro (compara com as ideias de A)
const curB = b1;
const idB = b1.s.ideas[0].id;
b1.send({ t: 'picks', ids: [idB] }); await sleep(100);
b1.send({ t: 'finish' }); await sleep(300);
assert.equal(b1.s.phase, 'result');
console.log('B sala 1:', b1.s.scores[1]);
assert.equal(b1.s.scores[1].counts.originals, 0, 'ideia parecida com a do outro grupo não é original');

// professor ajusta a originalidade da ideia de B (marcada como repetida) e a sala 1 de B é recalculada
{
  const tb = teacher.cls.teams.find((x) => x.name === 'Time B');
  const idea = tb.ideas.find((i) => i.auto === false);
  assert.ok(idea, 'painel traz o veredito automático da ideia');
  const before = b1.s.scores[1].total;
  teacher.send({ t: 'setOrig', code: tb.code, id: idea.id, value: 'original' }); await sleep(500);
  assert.equal(b1.s.scores[1].counts.originals, 1);
  assert.equal(b1.s.scores[1].total, before + 5);
  assert.equal(b1.s.scores[1].profAdjusted, true);
  assert.equal(teacher.cls.teams.find((x) => x.name === 'Time B').ideas.find((i) => i.id === idea.id).ov, 'original');
}

// sensibilidade: o painel mostra a semelhança e o recálculo da turma muda o limite dos grupos
{
  assert.equal(teacher.cls.config.originality, 'rigoroso');
  const tb = teacher.cls.teams.find((x) => x.name === 'Time B');
  assert.ok(tb.ideas.some((i) => typeof i.sim === 'number'), 'painel traz a semelhança');
  assert.equal(b1.s.scores[1].thr, 0.35);
  teacher.send({ t: 'config', config: { originality: 'flexivel' } }); await sleep(300);
  teacher.send({ t: 'recalcOrig' }); await sleep(600);
  assert.equal(b1.s.scores[1].thr, 0.7);
}

// professor enxerga
await sleep(300);
assert.equal(teacher.cls.teams.length, 2);
assert.equal(teacher.cls.config.briefingId, 'julia');
console.log('Painel:', teacher.cls.teams.map((t) => `${t.name}: sala ${t.room} ${t.phase} ${t.total}pts, ${t.ideas.length} ideias`));

// reconexão: mesmo pid volta e recebe estado
a2.ws.close(); await sleep(200);
const a2b = mk('Os Criativos', 'pid-bbbbbbbb', 'Bia');
await sleep(500);
assert.equal(a2b.s.members.length, 2);
assert.equal(a2b.s.room, 1);
assert.ok(a2b.s.emp.asked.length === 3, 'estado da imersão persiste');

// professor zera um grupo: volta ao lobby, mantém integrantes, some o progresso do painel
const tcode = teacher.cls.teams.find((x) => x.name === 'Os Criativos').code;
teacher.send({ t: 'resetTeam', code: tcode }); await sleep(600);
assert.equal(a1.s.phase, 'lobby'); assert.equal(a1.s.room, 0);
assert.equal(a1.s.members.length, 2); assert.equal(a1.s.ideas.length, 0); assert.equal(a1.s.total, 0);
const tr = teacher.cls.teams.find((x) => x.code === tcode);
assert.equal(tr.room, 0); assert.equal(tr.ideas.length, 0); assert.equal(tr.members.length, 2);
assert.equal(teacher.cls.teams.find((x) => x.name === 'Time B').room, 1, 'outro grupo não é afetado');
a1.send({ t: 'start' }); await sleep(200);
assert.equal(a1.s.room, 7, 'grupo zerado pode jogar de novo');

// modo de aula sincronizado
teacher.send({ t: 'sync', mode: 'sincrono' }); await sleep(400);
assert.equal(a1.sync.mode, 'sincrono'); assert.ok(a1.sync.unlocked >= 3, 'nenhum grupo fica preso ao ligar o modo');
for (let i = 0; i < 12; i++) teacher.send({ t: 'sync', unlock: 'prev' });
await sleep(500);
assert.equal(a1.sync.unlocked, 0);
const c1 = mk('Time C', 'pid-dddddddd', 'Duda'); await sleep(600);
c1.send({ t: 'start' }); await sleep(300);
assert.equal(c1.s.phase, 'lobby', 'sala não liberada: grupo espera');
assert.ok(c1.errors.some((e) => /liberar/.test(e)));
teacher.send({ t: 'sync', unlock: 'next' }); await sleep(400);
c1.send({ t: 'start' }); await sleep(300);
assert.equal(c1.s.room, 7, 'liberada: grupo entra');
teacher.send({ t: 'sync', paused: true }); await sleep(300);
assert.equal(c1.sync.paused, true);
c1.errors.length = 0; c1.send({ t: 'begin' }); await sleep(300);
assert.ok(c1.errors.some((e) => /pausa/.test(e)), 'ações bloqueadas na pausa');
teacher.send({ t: 'sync', paused: false, announce: 'Voltamos em 5 minutos' }); await sleep(300);
assert.equal(c1.sync.paused, false); assert.equal(c1.sync.announce.text, 'Voltamos em 5 minutos');
teacher.send({ t: 'sync', timer: { minutes: 2 } }); await sleep(300);
assert.ok(c1.sync.timer.end > Date.now());
teacher.send({ t: 'sync', mode: 'livre' }); await sleep(300);
assert.equal(c1.sync.mode, 'livre');

// novos briefings
for (const id of ['carla', 'diego']) {
  teacher.send({ t: 'config', config: { briefingId: id, timeScale: 0.2, oracle: true, originality: 'padrao' } }); await sleep(300);
  const d = mk('Time ' + id, 'pid-' + id + '-zzzz', 'Zed'); await sleep(700);
  assert.equal(d.s.briefing.id, id); assert.equal(d.s.personas.length, 3); assert.ok(d.s.aiOptions.papel.length === 3);
  d.ws.close();
}

// turma inexistente
const bad = new WebSocket(`${WS}/ws/team?class=NAOEXISTE&team=x`);
const code = await new Promise((res) => { bad.onerror = () => res('erro'); bad.onclose = () => res('fechou'); bad.onopen = () => res('abriu'); });
assert.notEqual(code, 'abriu');

console.log('OK: e2e validado (turma ' + CODE + ')');
for (const c of [a1, a2b, b1, c1, teacher]) c.ws.close();
process.exit(0);
