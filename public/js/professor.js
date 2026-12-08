import { ORIG_LEVELS, ROOMS, BRIEFINGS, ORDER, posOf, FINAL_ROOM, CHARS, FIDELITIES } from './shared.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);

let ws = null, code = '', key = '', data = null;
const open = new Set(); // equipes com "ver ideias" aberto

try { const s = JSON.parse(sessionStorage.getItem('ideatorio:prof') || '{}'); if (s.code) { $('#lc').value = s.code; $('#lk').value = s.key || ''; } } catch { /* ignorar */ }

$('#lf').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#le'); err.hidden = true;
  code = normCode($('#lc').value); key = $('#lk').value;
  const r = await fetch('/api/class/login', { method: 'POST', body: JSON.stringify({ code, key }) });
  const j = await r.json();
  if (!r.ok) { err.textContent = j.error || 'Erro ao entrar.'; err.hidden = false; return; }
  sessionStorage.setItem('ideatorio:prof', JSON.stringify({ code, key }));
  $('#login').hidden = true; $('#dash').hidden = false;
  $('#dcode').textContent = code;
  const link = `${location.origin}/?class=${encodeURIComponent(code)}`;
  $('#dlink').innerHTML = `Link para os alunos: <b>${esc(link)}</b>`;
  $('#copyLink').onclick = () => navigator.clipboard?.writeText(link);
  connect();
});

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws/class?class=${encodeURIComponent(code)}&key=${encodeURIComponent(key)}`);
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'class') { data = m; render(); } if (m.t === 'ack') ackMsg(m); };
  ws.onclose = () => setTimeout(connect, 2000);
}

function cfgInit() {
  $('#cBrief').innerHTML = `<option value="random">Sorteado por grupo</option>${BRIEFINGS.map((b) => `<option value="${b.id}">${esc(b.titulo)} (${esc(b.persona.split(',')[0])})</option>`).join('')}`;
  const send = () => ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'config', config: { briefingId: $('#cBrief').value, timeScale: Number($('#cTime').value), oracle: $('#cOracle').value === '1', originality: $('#cOrig').value } }));
  ['#cBrief', '#cTime', '#cOracle', '#cOrig'].forEach((s) => $(s).addEventListener('change', send));
}
cfgInit();

document.addEventListener('change', (e) => {
  const s = e.target.closest('[data-orig]');
  if (!s) return;
  ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'setOrig', code: s.dataset.team, id: Number(s.dataset.orig), value: s.value }));
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-reset]');
  if (!b) return;
  if (!confirm(`Zerar o grupo "${b.dataset.name}"?\n\nTodo o progresso, as ideias e os pontos serão apagados e o grupo volta ao lobby. Os integrantes continuam no grupo.`)) return;
  ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'resetTeam', code: b.dataset.reset }));
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-clear]');
  if (!b) return;
  if (!confirm(`Remover todos os participantes do grupo "${b.dataset.name}"?\n\nQuem estiver conectado volta para a tela de entrada. O progresso do jogo é mantido; use "Zerar grupo" para apagá-lo.`)) return;
  ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'clearMembers', code: b.dataset.clear }));
});

// Quantas ideias já avaliadas cada nível marcaria como repetidas (ideias sem ajuste manual do professor).
function origInfo() {
  const ideas = data.teams.flatMap((t) => t.ideas).filter((i) => i.sim !== undefined && !(i.source === 'oracle' && !i.curated));
  const cur = data.config.originality || 'padrao';
  const n = (thr) => ideas.filter((i) => i.sim >= thr).length;
  const parts = Object.entries(ORIG_LEVELS).map(([k, l]) => `<span style="${k === cur ? 'font-weight:900;color:var(--acc)' : ''}">${l.name}: <b>${n(l.thr)}</b> repetidas</span>`).join(' · ');
  $('#origInfo').innerHTML = ideas.length
    ? `🔎 Com as <b>${ideas.length}</b> ideias já comparadas: ${parts}. <button class="btn sm" id="recalc">↻ Recalcular salas já pontuadas</button> <span class="mut">O nível vale para os grupos que encerrarem salas daqui para frente; o botão aplica também às salas que já foram pontuadas. Ajustes feitos por ideia são mantidos.</span>`
    : '🔎 Ainda não há ideias comparadas. Quando os grupos encerrarem as salas, mostro quantas ideias cada nível marcaria como repetidas.';
}
document.addEventListener('click', (e) => {
  if (e.target.id !== 'recalc') return;
  if (confirm('Recalcular a originalidade das salas já pontuadas com o nível escolhido? Os pontos e as estrelas dos grupos podem mudar.')) ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'recalcOrig' }));
});

const sendSync = (o) => ws?.readyState === 1 && ws.send(JSON.stringify({ t: 'sync', ...o }));
$('#sMode').addEventListener('change', () => sendSync({ mode: $('#sMode').value }));
$('#sNext').onclick = () => sendSync({ unlock: 'next' });
$('#sPrev').onclick = () => sendSync({ unlock: 'prev' });
$('#sPause').onclick = () => sendSync({ paused: !data?.config.paused });
$('#sSend').onclick = () => { sendSync({ announce: $('#sMsg').value }); };
$('#sClear').onclick = () => { $('#sMsg').value = ''; sendSync({ announce: '' }); };
$('#sTimer').onclick = () => sendSync({ timer: { minutes: Number($('#sMin').value) || 5 } });
$('#sTimerOff').onclick = () => sendSync({ timer: null });
function syncRender() {
  const c = data.config, on = c.mode === 'sincrono', u = c.unlocked || 0;
  if (document.activeElement !== $('#sMode')) $('#sMode').value = on ? 'sincrono' : 'livre';
  $('#sSyncCtl').hidden = !on;
  $('#sUnlocked').innerHTML = `Liberado até: <b>${u === 0 ? 'nenhuma sala' : u >= ORDER.length + 1 ? 'Cofre' : 'Sala ' + u + ' · ' + ROOMS[ORDER[u - 1]].name}</b>`;
  $('#sNext').disabled = u >= ORDER.length + 1; $('#sPrev').disabled = u <= 0;
  $('#sPause').textContent = c.paused ? '▶ Retomar turma' : '⏸ Pausar turma';
  $('#sPause').classList.toggle('danger', !!c.paused);
  if (on) {
    const waiting = data.teams.filter((t) => (t.phase === 'lobby' && u < 1) || (t.phase === 'result' && posOf(t.room) + 1 > u));
    const ready = data.teams.filter((t) => t.phase === 'result' && posOf(t.room) === u);
    $('#sWait').innerHTML = `⏳ ${waiting.length} de ${data.teams.length} grupo(s) esperando liberação${waiting.length ? ': ' + waiting.map((t) => esc(t.name)).join(', ') : ''}. ${ready.length ? `${ready.length} já terminaram a sala ${u}.` : ''}`;
  } else $('#sWait').textContent = '';
}

function render() {
  const c = data.config;
  syncRender();
  if (document.activeElement?.tagName !== 'SELECT') {
    $('#cOrig').value = c.originality || 'padrao';
    $('#cBrief').value = c.briefingId; $('#cOracle').value = c.oracle ? '1' : '0';
    const opts = [...$('#cTime').options].map((o) => Number(o.value));
    $('#cTime').value = String(opts.includes(c.timeScale) ? c.timeScale : 1);
  }
  origInfo();
  if (document.activeElement?.matches?.('[data-orig]')) return; // não fecha o seletor aberto
  $('#tcount').textContent = data.teams.length;
  const byName = [...data.teams].sort((a, b) => a.name.localeCompare(b.name));
  $('#teams').innerHTML = byName.map(teamCard).join('') || '<p class="mut">Nenhuma equipe entrou ainda. Passe o código da turma para os alunos.</p>';
  $('#rank').innerHTML = data.teams.map((t, i) => `<tr><td>${i + 1}º</td><td><b>${esc(t.name)}</b></td><td>${ORDER.includes(t.room) ? 'Sala ' + posOf(t.room) : t.room === FINAL_ROOM ? 'Cofre' : 'Lobby'}</td><td>${t.total} pts</td></tr>`).join('');
  document.querySelectorAll('details[data-team]').forEach((d) => d.addEventListener('toggle', () => (d.open ? open.add(d.dataset.team) : open.delete(d.dataset.team))));
}

// Seletor de originalidade: o professor pode confirmar ou corrigir o veredito automático.
function origCtl(t, i) {
  if (i.source === 'oracle' && !i.curated) return '';
  const auto = i.auto === undefined ? 'ainda não avaliada' : i.auto ? 'parece original' : 'parecida com outra equipe';
  return `<div class="origctl"><select data-orig="${i.id}" data-team="${esc(t.code)}" class="${i.ov ? 'ov' : ''}">
    <option value="" ${i.ov ? '' : 'selected'}>Automático (${auto})</option>
    <option value="original" ${i.ov === 'original' ? 'selected' : ''}>✔ Original (ajuste do professor)</option>
    <option value="repetida" ${i.ov === 'repetida' ? 'selected' : ''}>✖ Repetida (ajuste do professor)</option></select></div>`;
}

function teamCard(t) {
  const prog = ORDER.map((r) => `<i class="${t.scores[r] ? 'done' : t.room === r ? 'now' : ''}" title="${ROOMS[r].name}"></i>`).join('');
  const phase = { lobby: 'no lobby', intro: 'lendo a técnica', diverge: 'gerando ideias', organize: 'organizando', result: 'vendo resultado', final: 'concluiu' }[t.phase] || t.phase;
  const where = ORDER.includes(t.room) ? `Sala ${posOf(t.room)} · ${ROOMS[t.room].name}` : t.room === FINAL_ROOM ? 'Cofre' : 'Lobby';
  const byRoom = [1, 2, 3, 4, 5].map((r) => {
    const list = t.ideas.filter((i) => i.room === r);
    if (!list.length) return '';
    return `<h4>Sala ${posOf(r)} · ${ROOMS[r].name} (${list.length})</h4><ul>${list.map((i) => `<li class="${i.source === 'oracle' && !i.curated ? 'o' : ''}">${esc(i.text)} <span class="mut">— ${esc(i.author)}${i.source === 'oracle' ? (i.curated ? ' · Oráculo curada' : ' · Oráculo') : ''}${i.tag ? ' · ' + esc(i.tag) : ''}</span>${origCtl(t, i)}</li>`).join('')}</ul>`;
  }).join('');
  const cardTxt = t.card && (t.card.solution || t.card.problem) ? `<h4>🃏 Cartão da ideia</h4><ul><li><b>Problema:</b> ${esc(t.card.problem)}</li><li><b>Solução:</b> ${esc(t.card.solution)}</li><li><b>Diferencial:</b> ${esc(t.card.diff)}</li><li><b>Primeiro teste:</b> ${esc(t.card.test)}</li><li><b>Por quê:</b> ${esc(t.card.why)}</li></ul>` : '';
  const ai = t.ai;
  const aiTxt = ai ? `<h4>🤖 Oficina do Oráculo</h4><ul><li><b>Tentativas:</b> ${ai.rounds.map((r, i) => `${i + 1}ª: prompt ${r.quality}/5`).join(' · ')}</li><li><b>Reescrita:</b> ${esc(ai.rewrite)}</li><li><b>Onde a IA ajudou e errou:</b> ${esc(ai.note)}</li></ul>` : '';
  const pm = t.pmc;
  const pmcTxt = pm ? `<h4>📐 Project Model Canvas</h4><ul><li><b>Justificativa:</b> ${esc(pm.just)}</li><li><b>Objetivo:</b> ${esc(pm.goal)}</li><li><b>Produto:</b> ${esc(pm.product)}</li><li><b>Stakeholders:</b> ${esc(pm.stake)}</li><li><b>Entregas:</b> ${pm.deliv.filter(Boolean).map(esc).join('; ')}</li><li><b>Riscos:</b> ${pm.risks.filter((x) => x.r).map((x) => esc(x.r) + ' → ' + esc(x.a || 'sem resposta')).join('; ')}</li><li><b>Marcos:</b> ${pm.time.filter((x) => x.what).map((x) => esc(x.what) + ' (' + esc(x.when) + ')').join('; ')}</li><li><b>Custos:</b> ${esc(pm.costItems)} — R$ ${esc(pm.costTotal)}</li></ul>` : '';
  const empTxt = t.emp ? `<h4>🧭 Imersão e Mapa da Empatia</h4><ul><li><b>Perguntas:</b> ${t.emp.asked.length}/6</li><li><b>Necessidade:</b> ${esc(t.emp.need)}</li><li><b>Insight:</b> ${esc(t.emp.insight)}</li><li><b>Como poderíamos:</b> ${esc(t.emp.hmw)}</li></ul>` : '';
  const R = { ok: '😍', doubt: '🤔', no: '😠' };
  const protoTxt = t.proto && t.proto.name ? `<h4>🧪 Protótipo e validação</h4><ul><li><b>${esc(t.proto.name)}</b> (${esc(FIDELITIES[t.proto.fidelity] || '-')}) · versão ${t.proto.version}</li><li><b>Hipótese:</b> ${esc(t.proto.hypothesis)}</li><li><b>Características:</b> ${t.proto.chars.map((k) => esc(CHARS[k])).join('; ')}</li><li><b>Reações:</b> ${Object.entries(t.tests || {}).map(([v, o]) => `v${v}: ` + Object.values(o).map((r) => R[r]).join(' ')).join(' · ')}</li>${t.learn && t.learn.decision ? `<li><b>Decisão:</b> ${esc(t.learn.decision)} — ${esc(t.learn.why)}</li><li><b>Aprendemos:</b> ${esc(t.learn.learned)}</li>` : ''}</ul>` : '';
  const scores = Object.entries(t.scores).sort((x, y) => posOf(Number(x[0])) - posOf(Number(y[0]))).map(([r, s]) => `Sala ${posOf(Number(r))}: ${s.total} (${'★'.repeat(s.stars)}${s.passed ? ' passe' : ''})`).join(' · ');
  return `<div class="team"><h3><span>${esc(t.name)}</span><span style="color:var(--acc)">${t.total} pts</span></h3>
    <div class="mut small">${where} · ${phase}</div><div class="prog">${prog}</div>
    <div class="members">${t.members.map((m) => `<span class="mem ${m.online ? '' : 'off'}" style="--c:${m.color}"><i class="dot"></i>${esc(m.name)}</span>`).join('')}</div>
    <div class="small mut">${scores || 'Sem salas concluídas'}</div>
    ${t.feedback && (t.feedback.rating || t.feedback.text) ? `<div class="small" style="margin-top:6px">💬 ${['', '😕', '😐', '🙂', '😄', '🤩'][t.feedback.rating || 0]} ${esc(t.feedback.text)}</div>` : ''}
    <div class="row" style="margin-top:6px"><button class="btn sm danger" data-reset="${esc(t.code)}" data-name="${esc(t.name)}">↺ Zerar grupo</button><button class="btn sm danger" data-clear="${esc(t.code)}" data-name="${esc(t.name)}">👥 Zerar participantes</button></div>
    <details data-team="${esc(t.code)}" ${open.has(t.code) ? 'open' : ''}><summary>Ver ideias (${t.ideas.length})</summary><div class="rooms">${byRoom || '<p class="mut">Sem ideias ainda.</p>'}${aiTxt}${empTxt}${cardTxt}${protoTxt}${pmcTxt}</div></details></div>`;
}

// Exportação dos resultados da turma (abre direto no Excel/Google Planilhas).
const csvCell = (v) => { v = String(v ?? '').replace(/\r?\n/g, ' '); return /[;"]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
const csvRow = (a) => a.map(csvCell).join(';');
$('#exportCsv').onclick = () => {
  if (!data) return;
  const rooms = ORDER.map((r) => `Sala ${posOf(r)} ${ROOMS[r].name}`);
  const L = [csvRow(['RESULTADOS POR GRUPO']), csvRow(['Grupo', 'Participantes', 'Pontos', 'Passes', ...rooms.map((n) => n + ' (pts)'), ...rooms.map((n) => n + ' (estrelas)'), 'Nota da experiência', 'Comentário da experiência'])];
  for (const t of data.teams) L.push(csvRow([t.name, t.members.map((m) => m.name).join(', '), t.total, t.passes, ...ORDER.map((r) => t.scores[r]?.total ?? ''), ...ORDER.map((r) => t.scores[r]?.stars ?? ''), t.feedback?.rating || '', t.feedback?.text || '']));
  L.push('', csvRow(['IDEIAS']), csvRow(['Grupo', 'Sala', 'Autor', 'Origem', 'Originalidade', 'Texto']));
  for (const t of data.teams) for (const i of t.ideas) L.push(csvRow([t.name, `Sala ${posOf(i.room)} ${ROOMS[i.room]?.name || ''}`, i.author, i.source === 'oracle' ? (i.curated ? 'Oráculo (curada)' : 'Oráculo') : 'Grupo', i.ov === 'repetida' ? 'Repetida (professor)' : i.ov === 'original' ? 'Original (professor)' : i.auto === undefined ? '' : i.auto ? 'Original' : 'Repetida', i.text]));
  const blob = new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ideatorio-${code}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

function ackMsg(m) {
  let el = $('#sAck');
  if (!el) { el = document.createElement('div'); el.id = 'sAck'; el.className = 'small'; el.style.marginTop = '6px'; $('#sWait').after(el); }
  el.innerHTML = m.n > 0 ? `✅ ${m.what} enviado para <b>${m.n}</b> aluno(s) conectado(s).` : `⚠️ ${m.what} registrado, mas <b>nenhum aluno está conectado</b> agora.`;
  clearTimeout(el._t); el._t = setTimeout(() => el.remove(), 6000);
}
