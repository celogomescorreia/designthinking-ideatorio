// Teste da lógica do jogo: simula um grupo de 3 jogando as 5 salas.
import assert from 'node:assert/strict';
import { newTeam, addMember, act, rolesOf, holderOf, totalScore, view, setOrig, recalcOrig } from '../src/game.js';
import { EMP, truthOf } from '../src/empatia.js';
import { optionsFor, PIECES, flawOf } from '../src/oraculo-ia.js';

const s = newTeam({ classCode: 'T1', code: 'g1', name: 'Grupo 1', briefingId: 'marina' });
const P = ['a', 'b', 'c'];
P.forEach((p, i) => addMember(s, p, 'Jogador ' + i, 1000));
const online = new Set(P);
let now = 1_000_000;
const ctx = () => ({ now, online, scale: 1, oracleOn: true });
const run = (pid, m) => { const r = act(s, pid, m, ctx()); return r; };
const must = (pid, m) => { const r = run(pid, m); assert.ok(r.ok, `${m.t} falhou: ${r.error}`); return r; };
const who = (role) => holderOf(s, role).pid;
function advanceRoom0() { const r = s.scores[s.room]; if (r.stars < 1) must(who('Facilitador'), { t: 'pass' }); else must(who('Facilitador'), { t: 'next' }); }

assert.ok(rolesOf(s, 'a').includes('Facilitador')); // no lobby (shift 0) o primeiro jogador é o Facilitador

must('a', { t: 'start' });
assert.equal(s.room, 7); // a Imersão é a primeira sala
must(who('Facilitador'), { t: 'begin' });
assert.equal(run(who('Facilitador'), { t: 'toOrganize' }).ok, false); // exige perguntas
assert.equal(run(who('Escriba') === who('Provocador') ? 'zzz' : who('Escriba'), { t: 'interview', q: 'dia' }).ok, false);
['dia', 'dificil', 'tentou', 'sente', 'ideal', 'medo'].forEach((q) => must(who('Provocador'), { t: 'interview', q }));
assert.equal(run(who('Provocador'), { t: 'interview', q: 'dia' }).ok, false); // sem repetir
assert.equal(s.emp.notes.length, 12);
assert.ok(!JSON.stringify(view(s, online, 1)).includes('"t":"faz"')); // gabarito não vaza
must(who('Facilitador'), { t: 'toOrganize' });
s.emp.notes.forEach((n, i) => must(who('Escriba'), { t: 'empPlace', id: n.id, quad: i < 10 ? truthOf('marina', n.id).t : 'diz' }));
const dores = s.emp.notes.filter((n) => truthOf('marina', n.id).k === 'dor').slice(0, 3);
const ganhos = s.emp.notes.filter((n) => truthOf('marina', n.id).k === 'ganho').slice(0, 3);
dores.forEach((n) => must(who('Curador'), { t: 'empMark', id: n.id, kind: 'dor' }));
ganhos.forEach((n) => must(who('Curador'), { t: 'empMark', id: n.id, kind: 'ganho' }));
assert.equal(run(who('Curador'), { t: 'empMark', id: s.emp.notes.find((n) => !s.emp.pains.includes(n.id) && truthOf('marina', n.id).k === 'dor').id, kind: 'dor' }).ok, false); // máx. 3
must(who('Escriba'), { t: 'empInsight', need: 'Comer algo saudável durante o plantão', insight: 'Marina percebe que a comida saudável some depois das 22h e se sente culpada e exausta.', hmw: 'Como poderíamos ajudar Marina a comer algo saudável de madrugada sem gastar com infraestrutura nova?' });
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 7', s.scores[7]);
assert.ok(s.scores[7].total >= 75 && s.scores[7].hmw !== 1);
assert.equal(s.scores[7].ask, 25);
advanceRoom0();
assert.equal(s.room, 9); // Oficina do Oráculo vem logo depois da Imersão
must(who('Facilitador'), { t: 'begin' });
{
  const opts = optionsFor('marina', true), owner = { papel: 'Escriba', formato: 'Escriba', contexto: 'Curador', restricao: 'Curador', criterio: 'Provocador' };
  assert.equal(run(who('Facilitador'), { t: 'aiSend' }).ok, false); // faltam peças
  const wrong = Object.keys(owner).find((k) => who(owner[k]) !== who('Facilitador'));
  assert.equal(run(who('Facilitador'), { t: 'aiPick', piece: 'criterio', opt: 'criterio1' }).ok, who('Provocador') === who('Facilitador'));
  // 1ª tentativa: prompt fraco (só 2 peças boas)
  for (const k of PIECES) must(who(owner[k]), { t: 'aiPick', piece: k, opt: opts[k].find((o) => (['papel', 'criterio'].includes(k) ? o.good : !o.good)).id });
  assert.equal(run(who('Escriba'), { t: 'aiPick', piece: 'papel', opt: 'xx' }).ok, false);
  must(who('Facilitador'), { t: 'aiSend' });
  assert.equal(s.ai.rounds[0].quality, 2); assert.equal(s.ai.rounds[0].tier, 'ruim');
  assert.ok(!JSON.stringify(view(s, online, 1)).includes('"flaw"'));
  must(who('Facilitador'), { t: 'toOrganize' });
  // 2ª tentativa: refinam o prompt (todas boas) e reenviam
  for (const k of PIECES) must(who(owner[k]), { t: 'aiPick', piece: k, opt: opts[k].find((o) => o.good).id });
  must(who('Facilitador'), { t: 'aiSend' });
  assert.equal(s.ai.rounds[1].quality, 5); assert.equal(s.ai.rounds[1].tier, 'bom');
  assert.equal(run(who('Facilitador'), { t: 'aiSend' }).ok, false); // só 2 tentativas
  const last = s.ai.rounds[1];
  last.items.forEach((it, i) => must(who('Provocador'), { t: 'aiVerdict', id: it.id, v: flawOf('marina', 'bom', i) }));
  const okIds = last.items.filter((_, i) => flawOf('marina', 'bom', i) === 'ok').map((it) => it.id);
  okIds.slice(0, 3).forEach((id) => must(who('Curador'), { t: 'aiKeep', id }));
  assert.equal(run(who('Curador'), { t: 'aiKeep', id: okIds[3] }).ok, false); // máx. 3
  must(who('Escriba'), { t: 'aiWrite', rewrite: 'Rodízio de marmitas com lista por turno e etiqueta com data.', note: 'A IA ajudou com opções rápidas, mas inventou um dado e sugeriu algo caro.' });
  must(who('Facilitador'), { t: 'finish' });
  console.log('Sala 9', s.scores[9]);
  assert.ok(s.scores[9].total >= 95 && s.scores[9].detect === 25 && s.scores[9].curate === 15 && s.scores[9].iter === 10);
}
advanceRoom0();
assert.equal(s.room, 1);
// papéis só do titular (todos online)
assert.equal(run(who('Facilitador') === 'a' ? 'b' : 'a', { t: 'begin' }).ok, false);
must(who('Facilitador'), { t: 'begin' });
assert.equal(s.phase, 'diverge');

// Sala 1: ideias de todos + oráculo
const texts = ['Geladeira comunitária no posto de enfermagem', 'Rodízio de janta entre colegas', 'Micro-ondas no corredor com receitas', 'Parceria com restaurantes da região', 'Marmitas congeladas doadas pelos familiares'];
texts.forEach((t, i) => must(P[i % 3], { t: 'idea', text: t }));
must('a', { t: 'oracle' });
assert.equal(s.ideas.filter((i) => i.source === 'oracle').length, 3);
must(who('Facilitador'), { t: 'judge', target: 'b' });
must(who('Provocador'), { t: 'provoke' });
assert.ok(s.provocation.text);
must(who('Facilitador'), { t: 'toOrganize' });
// curadoria
const human = s.ideas.filter((i) => i.source === 'human');
human.forEach((i, k) => must(who('Curador'), { t: 'tag', id: i.id, tag: k % 2 ? 'Processo' : 'Espaço físico' }));
const orc = s.ideas.find((i) => i.source === 'oracle');
must(orc.author, { t: 'edit', id: orc.id, text: 'App de pedidos de marmita só para plantonistas do hospital' });
assert.equal(orc.curated, true);
must(who('Escriba'), { t: 'elab', id: human[0].id, who: 'Marina e colegas', how: 'Geladeira no posto', diff: 'Feita pela própria equipe' });
must(who('Curador'), { t: 'picks', ids: human.slice(0, 3).map((i) => i.id) });
[0, 1, 2].forEach((i) => must(who('Curador'), { t: 'check', i, v: true }));
must(who('Facilitador'), { t: 'finish', others: ['Geladeira comunitária no posto de enfermagem'] });
let sc = s.scores[1];
console.log('Sala 1', sc);
// ajuste de originalidade pelo professor: recalcula a sala e o total
{
  const before = { ...s.scores[1] }, totalBefore = totalScore(s);
  const vict = s.ideas.find((i) => i.room === 1 && i.source === 'human' && i.autoOrig === false);
  assert.ok(vict, 'há uma ideia marcada como repetida pelo automático');
  assert.ok(setOrig(s, vict.id, 'original').ok);
  assert.equal(s.scores[1].orig, Math.min(20, before.orig + 5));
  assert.equal(s.scores[1].profAdjusted, true);
  assert.equal(totalScore(s), totalScore(s) && Math.min(100, before.total + (s.scores[1].orig - before.orig)) + (totalScore(s) - s.scores[1].total));
  assert.ok(setOrig(s, vict.id, 'repetida').ok);
  assert.equal(s.scores[1].orig, before.orig);
  assert.ok(setOrig(s, vict.id, '').ok);
  assert.equal(s.scores[1].total, before.total);
  assert.equal(setOrig(s, vict.id, 'xx').ok, false);
  assert.equal(setOrig(s, 99999, 'original').ok, false);
}
// sensibilidade da originalidade por turma: a semelhança guardada decide, sem precisar das ideias dos outros
{
  const x = s.ideas.find((i) => i.room === 1 && i.source === 'human' && !i.origOverride && i.sim === 0);
  assert.ok(x, 'ideia sem semelhança guardada');
  x.sim = 0.6;
  assert.ok(recalcOrig(s, 'flexivel').ok);
  const flex = s.scores[1].counts.originals;
  assert.equal(x.autoOrig, true); assert.equal(s.scores[1].thr, 0.7);
  recalcOrig(s, 'rigoroso');
  assert.equal(x.autoOrig, false); assert.equal(s.scores[1].thr, 0.35);
  assert.equal(flex - s.scores[1].counts.originals, 1);
  recalcOrig(s, 'padrao'); assert.equal(x.autoOrig, false); // 0.6 >= 0.5
  x.sim = 0; recalcOrig(s, 'padrao');
}
assert.ok(sc.total > 0 && sc.penOracle === 10 && sc.penJudge === 2);
assert.ok(sc.stars >= 0);

function advanceRoom() {
  const r = s.scores[s.room];
  if (r.stars < 1) must(who('Facilitador'), { t: 'pass' }); else must(who('Facilitador'), { t: 'next' });
}
advanceRoom();
assert.equal(s.room, 2);

// Sala 2 SCAMPER
must(who('Facilitador'), { t: 'begin' });
const [p1] = s.picks;
['S', 'C', 'A', 'M'].forEach((l, i) => must(P[i % 3], { t: 'idea', text: `Variação ${l} sobre a geladeira do posto`, lens: l, parent: p1 }));
assert.equal(run('a', { t: 'idea', text: 'sem lente', parent: p1 }).ok, false);
must('a', { t: 'oracle', parent: p1 });
assert.equal(s.ideas.filter((i) => i.room === 2 && i.source === 'oracle').length, 3);
assert.ok(s.ideas.filter((i) => i.room === 2 && i.source === 'oracle').every((i) => i.lens && i.parent === p1));
must(who('Facilitador'), { t: 'toOrganize' });
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 2', s.scores[2]);
advanceRoom();

// Sala 3 chapéus
must(who('Facilitador'), { t: 'begin' });
P.forEach((p) => must(p, { t: 'idea', text: 'Comentário do chapéu sobre a ideia escolhida', parent: p1 }));
must('b', { t: 'oracle', parent: p1 });
assert.ok(s.ideas.filter((i) => i.room === 3 && i.source === 'oracle').every((i) => i.hat));
must(who('Facilitador'), { t: 'rotate' });
P.forEach((p) => must(p, { t: 'idea', text: 'Outro comentário do chapéu rotacionado ' + p, parent: p1 }));
assert.equal(new Set(s.ideas.filter((i) => i.room === 3).map((i) => i.hat)).size >= 3, true);
must(who('Facilitador'), { t: 'toOrganize' });
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 3', s.scores[3]);
advanceRoom();

// Sala 4 crazy 8
must(who('Facilitador'), { t: 'begin' });
assert.ok(s.analogy);
for (let k = 0; k < 6; k++) must(P[k % 3], { t: 'idea', text: `Esboço número ${k} da solução imaginada`, slot: k });
must('a', { t: 'idea', text: 'Substitui o esboço 0 por outro bem melhor', slot: 0 });
assert.equal(s.ideas.filter((i) => i.room === 4).length, 6);
must('a', { t: 'oracle' });
assert.equal(s.ideas.filter((i) => i.room === 4).length, 8);
assert.equal(run('a', { t: 'oracle' }).ok, false); // 2º uso: sem quadro livre
must(who('Facilitador'), { t: 'toOrganize' });
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 4', s.scores[4]);
advanceRoom();

// Sala 5 cocriação
must(who('Facilitador'), { t: 'begin' });
const cand = s.ideas.filter((i) => i.room < 5 && (i.source !== 'oracle' || i.curated)).slice(0, 3).map((i) => i.id);
must(who('Curador'), { t: 'finalists', ids: cand });
P.forEach((p) => { must(p, { t: 'vote', id: cand[0], d: 1 }); must(p, { t: 'vote', id: cand[1], d: 1 }); });
must('a', { t: 'vote', id: cand[2], d: 1 });
assert.equal(run('a', { t: 'vote', id: cand[2], d: 1 }).ok, false); // acima de 3 pontos
must(who('Facilitador'), { t: 'toOrganize' });
cand.forEach((id) => must(who('Curador'), { t: 'place', id, impact: 'alto', effort: 'baixo' }));
must(who('Curador'), {
  t: 'card', problem: 'Marina não consegue comer bem no plantão', persona: 'Marina, enfermeira de 34 anos',
  solution: 'Geladeira comunitária com marmitas do dia', diff: 'Custo zero, feita pela própria equipe', test: 'Testar uma semana na ala B',
  why: 'Resolve a dor da Marina sem custo e pode ser testada já nesta semana, com baixo esforço.',
});
[0, 1, 2].forEach((i) => must(who('Curador'), { t: 'check', i, v: true }));
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 5', s.scores[5]);
advanceRoom();
assert.equal(s.room, 6);

// Sala 6 prototipação e validação (briefing marina: helena[seguranca,simples], beto[rapido,instalar|!presencial], marina[personal,custo|!social])
must(who('Facilitador'), { t: 'begin' });
assert.equal(run(who('Facilitador'), { t: 'toOrganize' }).ok, false); // sem nome/características
assert.equal(run(who('Facilitador') === 'a' ? 'b' : 'a', { t: 'proto', name: 'x' }).ok, who('Escriba') === (who('Facilitador') === 'a' ? 'b' : 'a')); // só o Escriba
must(who('Escriba'), { t: 'proto', name: 'Marmita Compartilhada', fidelity: 'storyboard', hypothesis: 'Acreditamos que a Marina vai comer melhor porque a equipe divide a janta sem custo.', steps: ['Combinar o dia da janta', 'Cada um traz uma porção', 'Comer juntos no posto'], metric: '8 de 10 plantões com janta' });
assert.equal(run(who('Curador'), { t: 'chars', list: ['custo', 'instalar', 'rapido', 'simples', 'seguranca', 'social'] }).ok, false); // máximo 5
must(who('Curador'), { t: 'chars', list: ['rapido', 'simples', 'seguranca', 'custo', 'social'] });
must(who('Facilitador'), { t: 'toOrganize' });
assert.equal(run(who('Facilitador'), { t: 'iterate' }).ok, false); // só Curador / precisa testar tudo
for (const id of ['helena', 'beto', 'marina']) must(who('Facilitador'), { t: 'test', persona: id });
assert.equal(run(who('Facilitador'), { t: 'test', persona: 'helena' }).ok, false); // repetido
const r1 = Object.fromEntries(Object.entries(s.tests[1]).map(([k, v]) => [k, v.r]));
console.log('v1', r1);
assert.equal(r1.helena, 'ok'); assert.equal(r1.beto, 'doubt'); assert.equal(r1.marina, 'no'); // social é o avoid da Marina
must(who('Provocador'), { t: 'ask', persona: 'marina', q: 'desistir' });
must(who('Provocador'), { t: 'ask', persona: 'beto', q: 'valor' });
assert.equal(run(who('Provocador'), { t: 'ask', persona: 'beto', q: 'valor' }).ok, false);
assert.equal(run(who('Curador'), { t: 'chars', list: ['rapido'] }).ok, false); // v1 já testada
must(who('Curador'), { t: 'iterate' });
assert.equal(s.version, 2);
must(who('Curador'), { t: 'chars', list: ['rapido', 'simples', 'seguranca', 'custo', 'personal'] }); // tira social, entra personal e custo
for (const id of ['helena', 'beto', 'marina']) must(who('Facilitador'), { t: 'test', persona: id });
const r2 = Object.fromEntries(Object.entries(s.tests[2]).map(([k, v]) => [k, v.r]));
console.log('v2', r2);
assert.equal(r2.marina, 'ok');
must(who('Escriba'), { t: 'learn', learned: 'Quem tem pouco tempo precisa de rapidez e zero instalação', change: 'Tiramos a parte social e adaptamos à escala de cada pessoa', decision: 'pivotar', why: 'A persona principal rejeitou a versão social e aprovou a versão adaptada.' });
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 6', s.scores[6]);
assert.ok(s.scores[6].total >= 75 && s.scores[6].iter === 15);
advanceRoom();
assert.equal(s.room, 8); // Project Model Canvas é a última sala
must(who('Facilitador'), { t: 'begin' });
assert.equal(run(who('Facilitador'), { t: 'toOrganize' }).ok, false); // exige blocos básicos
assert.equal(run(who('Curador') === who('Escriba') ? 'zzz' : who('Curador'), { t: 'pmc', just: 'x'.repeat(50) }).ok, false); // só o Escriba
must(who('Escriba'), { t: 'pmc', just: 'Marina passa o plantão sem refeição saudável e isso afeta sua saúde e o cuidado com os pacientes.' });
must(who('Escriba'), { t: 'pmc', goal: 'Até 90 dias, 20 enfermeiras do plantão noturno usando a geladeira comunitária, com 80% de satisfação.' });
must(who('Escriba'), { t: 'pmc', product: `Geladeira comunitária no posto de enfermagem: ${s.card.solution}` });
must(who('Curador'), { t: 'pmc', stake: 'Marina e colegas de plantão, coordenação de enfermagem e a nutrição do hospital.' });
assert.equal(run(who('Curador'), { t: 'pmc', deliv: ['a', 'b', 'c'] }).ok, false); // plano só na fase 2
must(who('Facilitador'), { t: 'toOrganize' });
must(who('Curador'), { t: 'pmc', deliv: ['Mapear horários e preferências', 'Montar e abastecer a geladeira', 'Medir uso e satisfação'] });
must(who('Provocador'), { t: 'pmc', risks: [{ r: 'A comida estragar por falta de controle', a: 'Etiqueta com data e responsável semanal' }, { r: 'Ninguém abastecer nos fins de semana', a: 'Escala de abastecimento combinada no grupo' }, { r: 'Falta de verba', a: '' }] });
must(who('Facilitador'), { t: 'pmc', time: [{ what: 'Pesquisa', when: 'semana 1' }, { what: 'Montagem', when: 'semana 4' }, { what: 'Avaliação', when: 'semana 12' }], costItems: 'Geladeira usada, potes e etiquetas', costTotal: '1800' });
[0, 1, 2].forEach((i) => must(who('Curador'), { t: 'check', i, v: true }));
must(who('Facilitador'), { t: 'finish' });
console.log('Sala 8', s.scores[8]);
assert.ok(s.scores[8].total >= 85 && s.scores[8].smart === 15 && s.scores[8].risks === 10);
advanceRoom();
assert.equal(s.phase, 'final');
console.log('TOTAL', totalScore(s));
assert.ok(totalScore(s) > 0);

// papel offline: qualquer um assume
const s2 = newTeam({ classCode: 'T1', code: 'g2', name: 'G2', briefingId: 'julia' });
addMember(s2, 'x', 'X', 1); addMember(s2, 'y', 'Y', 1);
act(s2, 'x', { t: 'start' }, { now, online: new Set(['x', 'y']), scale: 1 });
const r = act(s2, 'y', { t: 'begin' }, { now, online: new Set(['y']), scale: 1, oracleOn: true });
assert.ok(r.ok, 'quando o Facilitador está offline outro assume');

// repetir sala com 0 estrela
const s3 = newTeam({ classCode: 'T1', code: 'g3', name: 'G3', briefingId: 'rafael' });
addMember(s3, 'z', 'Z', 1);
const c3 = { now, online: new Set(['z']), scale: 1, oracleOn: false };
act(s3, 'z', { t: 'start' }, c3); s3.room = 1; s3.phase = 'intro'; act(s3, 'z', { t: 'begin' }, c3); act(s3, 'z', { t: 'toOrganize' }, c3);
assert.ok(act(s3, 'z', { t: 'finish' }, c3).ok);
assert.equal(s3.scores[1].stars, 0);
assert.equal(act(s3, 'z', { t: 'next' }, c3).ok, false);
assert.ok(act(s3, 'z', { t: 'repeat' }, c3).ok);
assert.equal(s3.phase, 'intro');
assert.equal(act(s3, 'z', { t: 'oracle' }, c3).ok, false);

assert.ok(view(s, online, 1).briefing.id === 'marina');
// troca de celular: mesmo nome, antigo offline → assume o lugar com as ideias
{
  const t = newTeam({ classCode: 'C', code: 'T', name: 'T', briefingId: 'julia' });
  addMember(t, 'pid-old-aaaa', 'Ana', 1, new Set()); addMember(t, 'pid-bob-bbbb', 'Bob', 1, new Set(['pid-bob-bbbb']));
  t.ideas.push({ id: 1, room: 1, author: 'pid-old-aaaa', text: 'x' });
  addMember(t, 'pid-new-cccc', 'ana ', 2, new Set(['pid-bob-bbbb']));
  assert.equal(t.members.length, 2, 'não duplica o integrante');
  assert.equal(t.members[0].pid, 'pid-new-cccc'); assert.equal(t.ideas[0].author, 'pid-new-cccc');
  addMember(t, 'pid-bob-2222', 'Bob', 3, new Set(['pid-bob-bbbb']));
  assert.equal(t.members.length, 3, 'mesmo nome mas o outro está online: entra como novo');
}
// Cocriação sem ideias prévias: ideias de última hora destravam a votação
{
  const t = newTeam({ classCode: 'C', code: 'T', name: 'T', briefingId: 'julia' });
  ['p1', 'p2', 'p3'].forEach((p, i) => addMember(t, p + '-xxxxxxx', 'N' + i, 1, new Set()));
  t.room = 5; t.phase = 'diverge';
  const ctx = { now: 5, online: new Set(), scale: 1, oracleOn: true, orig: 'padrao' };
  assert.equal(act(t, 'p1-xxxxxxx', { t: 'finalists', ids: [] }, ctx).ok, false, 'sem ideias não abre');
  assert.equal(act(t, 'p1-xxxxxxx', { t: 'idea', text: 'Ideia de última hora A' }, ctx).ok, true);
  assert.equal(act(t, 'p2-xxxxxxx', { t: 'idea', text: 'Ideia de última hora B' }, ctx).ok, true);
  const ids = t.ideas.map((i) => i.id);
  assert.equal(act(t, 'p1-xxxxxxx', { t: 'finalists', ids }, ctx).ok, true, 'abre a votação com as ideias novas');
  assert.equal(act(t, 'p1-xxxxxxx', { t: 'idea', text: 'depois de abrir' }, ctx).ok, false, 'com a votação aberta, não adiciona');
}
// todo briefing tem conteúdo completo em todas as salas
{
  const { BRIEFINGS: BR, EMP_QUESTIONS: EQ, QUESTIONS: QS } = await import('../public/js/shared.js');
  const { EMP } = await import('../src/empatia.js'); const { PERSONAS } = await import('../src/personas.js');
  const { ORACLE } = await import('../src/oracle.js'); const { optionsFor, responseFor, flawOf } = await import('../src/oraculo-ia.js');
  for (const b of BR) {
    for (const q of EQ) assert.equal(EMP[b.id]?.[q.id]?.length, 2, `${b.id}: empatia ${q.id}`);
    assert.ok((PERSONAS[b.id] || []).length >= 3, `${b.id}: personas`);
    for (const p of PERSONAS[b.id]) { for (const q of QS) assert.ok(p.q[q.id], `${b.id}/${p.id}: ${q.id}`); for (const k of p.must) assert.ok(p.obj[k], `${b.id}/${p.id}: obj ${k}`); if (p.avoid) assert.ok(p.avoidLine, `${b.id}/${p.id}: avoidLine`); }
    assert.ok((ORACLE[b.id] || []).length >= 8, `${b.id}: oráculo sala 1`);
    for (const tier of ['ruim', 'medio', 'bom']) { assert.equal(responseFor(b.id, tier).length, 5); assert.ok(flawOf(b.id, tier, 0), `${b.id}: ${tier}`); }
    assert.equal(Object.keys(optionsFor(b.id)).length, 5);
  }
  assert.ok(BR.length >= 6);
}
console.log('OK: lógica do jogo validada');
