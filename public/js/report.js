// Relatório final em PDF (gerado no navegador com jsPDF, sem enviar dados a nenhum servidor).
import { ROOMS, ORDER, posOf, CHARS, FIDELITIES, QUADS } from './shared.js';

const NAVY = [27, 31, 74], INK = [33, 37, 41], MUT = [108, 117, 125], LINE = [222, 226, 230], GOLD = [250, 176, 5], SOFT = [244, 245, 250];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const DECISION = { persistir: 'Persistir (seguir com a ideia)', pivotar: 'Pivotar (mudar de rumo)', parar: 'Parar (encerrar a ideia)' };

// A fonte padrão do PDF cobre o alfabeto latino com acentos; trocamos o que ela não desenha.
const clean = (v) => String(v ?? '')
  .replace(/[→⇒]/g, '->').replace(/[★☆]/g, '*').replace(/[✓✔]/g, 'v').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  .replace(/[ -​]/g, ' ').replace(/…/g, '...').replace(/\s+\n/g, '\n')
  .replace(/[^\u0009\u000a -ÿ–—•]/gu, '').trim();

export async function buildReportPdf(S) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const PW = 210, PH = 297, M = 18, CW = PW - M * 2;
  let y = 0;
  const when = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const nameOf = (pid) => S.members.find((m) => m.pid === pid)?.name || '—';
  const set = (rgb) => doc.setTextColor(...rgb);
  const fill = (rgb) => doc.setFillColor(...rgb);
  const stroke = (rgb) => doc.setDrawColor(...rgb);

  const addPage = () => { doc.addPage(); y = 22; };
  const ensure = (h) => { if (y + h > PH - 20) addPage(); };
  const lines = (txt, w, size, style = 'normal') => { doc.setFont('helvetica', style); doc.setFontSize(size); return doc.splitTextToSize(clean(txt) || '-', w); };

  function star(cx, cy, r, on) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    const seg = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
    if (on) { fill(GOLD); stroke(GOLD); } else { fill([233, 236, 239]); stroke([206, 212, 218]); }
    doc.setLineWidth(0.2);
    doc.lines(seg, pts[0][0], pts[0][1], [1, 1], 'FD', true);
  }

  function section(title, color = NAVY, sub = '') {
    ensure(36);
    y += 4;
    fill(color); doc.roundedRect(M, y, 2.4, 8, 1, 1, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); set(NAVY); doc.text(clean(title), M + 5, y + 5.8);
    if (sub) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); set(MUT); doc.text(clean(sub), PW - M, y + 5.8, { align: 'right' }); }
    y += 14;
  }

  // campo com rótulo pequeno e texto quebrado em linhas
  function field(label, text, opts = {}) {
    const w = opts.w || CW, x = opts.x || M, size = opts.size || 10.5;
    const ls = lines(text, w - 2, size), h = ls.length * (size * 0.43) + 1;
    if (!opts.inline) ensure(h + 7);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set(MUT); doc.text(clean(label).toUpperCase(), x, y);
    y += 4;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(size); set(INK); doc.text(ls, x, y);
    y += h + 2.5;
  }

  function bullets(items, size = 10) {
    for (const it of items) {
      const ls = lines(it, CW - 8, size);
      ensure(ls.length * size * 0.43 + 3);
      fill(GOLD); doc.circle(M + 2, y - 1.1, 0.8, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(size); set(INK); doc.text(ls, M + 6, y);
      y += ls.length * size * 0.43 + 1.8;
    }
  }

  function callout(title, text, color = NAVY) {
    const ls = lines(text, CW - 10, 10.5);
    const h = ls.length * 4.6 + 13;
    ensure(h + 2);
    fill(SOFT); doc.roundedRect(M, y, CW, h, 2.5, 2.5, 'F');
    fill(color); doc.roundedRect(M, y, 2.2, h, 1, 1, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); set(MUT); doc.text(clean(title).toUpperCase(), M + 6, y + 6);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); set(INK); doc.text(ls, M + 6, y + 11.5);
    y += h + 4;
  }

  // ---------- capa / resumo ----------
  fill(NAVY); doc.rect(0, 0, PW, 72, 'F');
  fill(GOLD); doc.rect(0, 72, PW, 1.6, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); set([255, 212, 59]); doc.text('IDEATÓRIO · LABORATÓRIO DE CRIATIVIDADE', M, 18);
  doc.setFontSize(25); set([255, 255, 255]); doc.text('Relatório final do grupo', M, 32);
  doc.setFontSize(17); doc.setFont('helvetica', 'normal'); doc.text(clean(S.name).slice(0, 34), M, 42);
  doc.setFontSize(10); set([200, 205, 235]);
  doc.text(clean(`Turma ${S.classCode}  ·  ${when}`), M, 50);
  // integrantes abaixo do cartão de pontuação, em largura total, para nunca colidirem com ele
  doc.setFontSize(10);
  doc.text(doc.splitTextToSize(clean(`Integrantes: ${S.members.map((m) => m.name).join(', ')}`), CW).slice(0, 2), M, 62);
  // pontuação em destaque
  fill([255, 255, 255]); doc.roundedRect(PW - M - 44, 12, 44, 38, 4, 4, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); set(MUT); doc.text('PONTUAÇÃO TOTAL', PW - M - 22, 21, { align: 'center' });
  doc.setFontSize(26); set(NAVY); doc.text(String(S.total), PW - M - 22, 36, { align: 'center' });
  doc.setFontSize(8); set(MUT); doc.text('pontos', PW - M - 22, 43, { align: 'center' });
  y = 84;

  callout('Desafio (briefing)', `${S.briefing.titulo}: ${S.briefing.persona}\nDor: ${S.briefing.dor}\nRestrição: ${S.briefing.restricao}`);

  section('Desempenho por sala');
  const colX = { name: M + 8, stars: M + 98, pts: M + 138, bar: M + 145 };
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set(MUT);
  doc.text('SALA', colX.name, y); doc.text('ESTRELAS', colX.stars, y); doc.text('PONTOS', colX.pts + 4, y, { align: 'right' });
  y += 2.5; stroke(LINE); doc.setLineWidth(0.3); doc.line(M, y, PW - M, y); y += 2;
  for (const r of ORDER) {
    const sc = S.scores[r], col = hex(ROOMS[r].color);
    ensure(10);
    fill(col); doc.circle(M + 2.5, y + 2.6, 2, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); set(INK);
    doc.text(clean(`${posOf(r)}. ${ROOMS[r].name}${sc?.passed ? ' (passe)' : ''}`), colX.name, y + 3.6);
    for (let i = 0; i < 3; i++) star(colX.stars + 3 + i * 8, y + 2.6, 3, sc && i < sc.stars);
    doc.setFont('helvetica', 'bold'); set(NAVY); doc.text(sc ? String(sc.total) : '-', colX.pts + 4, y + 3.6, { align: 'right' });
    fill([233, 236, 239]); doc.roundedRect(colX.bar, y + 1.2, 17, 2.8, 1.4, 1.4, 'F');
    if (sc) { fill(col); doc.roundedRect(colX.bar, y + 1.2, Math.max(1.5, (17 * Math.min(100, sc.total)) / 100), 2.8, 1.4, 1.4, 'F'); }
    y += 8.2;
  }
  if (S.passes) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); set(MUT); doc.text(clean(`Passes usados: ${S.passes}`), M, y + 2); y += 6; }

  // ---------- Imersão ----------
  if (S.emp?.asked?.length) {
    section('Imersão e Mapa da Empatia', hex(ROOMS[7].color), `${S.emp.asked.length} perguntas feitas à persona`);
    field('Necessidade principal da persona', S.emp.need);
    callout('Insight', S.emp.insight, hex(ROOMS[7].color));
    callout('Como poderíamos...?', S.emp.hmw, hex(ROOMS[7].color));
    const notes = S.emp.notes || [], map = S.emp.map || {};
    for (const [k, q] of Object.entries(QUADS)) {
      const list = notes.filter((n) => map[n.id] === k);
      if (!list.length) continue;
      ensure(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); set(NAVY); doc.text(clean(q.name), M, y); y += 5;
      bullets(list.map((n) => n.text + (S.emp.pains.includes(n.id) ? '  [dor]' : S.emp.gains.includes(n.id) ? '  [ganho]' : '')), 9.5);
    }
  }

  // ---------- IA ----------
  if (S.ai?.rounds?.length) {
    const last = S.ai.rounds[S.ai.rounds.length - 1];
    section('Oficina do Oráculo (IA Generativa)', hex(ROOMS[9].color), `${S.ai.rounds.length} tentativa(s)`);
    field('Qualidade do prompt final', `${last.quality}/5`);
    field('Ideia reescrita pelo grupo', S.ai.rewrite);
    field('Onde a IA ajudou e onde errou', S.ai.note);
  }

  // ---------- ideias ----------
  const roomsWithIdeas = [1, 2, 3, 4, 5].map((id) => ({ id, list: S.ideas.filter((i) => i.room === id) })).filter((x) => x.list.length);
  if (roomsWithIdeas.length) {
    section('Ideias geradas', NAVY, `${S.ideas.length} ideias`);
    for (const { id, list } of roomsWithIdeas) {
      ensure(16); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); set(hex(ROOMS[id].color));
      doc.text(clean(id === 5 ? 'Ideias de última hora' : `Sala ${posOf(id)} · ${ROOMS[id].name}`), M, y); y += 5;
      bullets(list.map((i) => `${i.text}  (${nameOf(i.author)}${i.source === 'oracle' ? (i.curated ? ', Oráculo curada' : ', Oráculo') : ''})`), 9.5);
      y += 1.5;
    }
  }

  // ---------- ideia escolhida ----------
  const c = S.card;
  if (c && (c.problem || c.solution)) {
    section('Ideia escolhida', GOLD, S.finalists?.length ? `${S.finalists.length} finalistas votados` : '');
    field('Problema', c.problem); field('Persona', c.persona); field('Solução', c.solution);
    field('Diferencial', c.diff); field('Primeiro teste', c.test); field('Por quê', c.why);
  }

  // ---------- protótipo ----------
  if (S.proto?.name) {
    section('Protótipo e validação', hex(ROOMS[6].color), `versão final: v${S.version}`);
    field('Protótipo', `${S.proto.name} (${FIDELITIES[S.proto.fidelity] || '-'})`);
    field('Hipótese', S.proto.hypothesis);
    ensure(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set(MUT); doc.text('PASSOS', M, y); y += 4;
    bullets(S.proto.steps.filter(Boolean), 10);
    field('Métrica de sucesso', S.proto.metric);
    field('Características', S.chars.map((k) => CHARS[k]).join('; '));
    const L = S.learn || {};
    callout(`Decisão: ${DECISION[L.decision] || '-'}`, L.why || '-', hex(ROOMS[6].color));
    field('O que aprendemos', L.learned); field('O que muda', L.change);
  }

  // ---------- projeto ----------
  const P = S.pmc;
  if (P && (P.just || P.goal)) {
    section('Plano do projeto (Project Model Canvas)', hex(ROOMS[8].color));
    field('Justificativa', P.just); field('Objetivo SMART', P.goal); field('Produto', P.product); field('Stakeholders', P.stake);
    ensure(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set(MUT); doc.text('ENTREGAS', M, y); y += 4; bullets(P.deliv.filter(Boolean));
    const risks = P.risks.filter((x) => x.r);
    if (risks.length) { ensure(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set(MUT); doc.text('RISCOS E RESPOSTAS', M, y); y += 4; bullets(risks.map((x) => `${x.r} -> ${x.a || 'sem resposta'}`)); }
    const ms = P.time.filter((x) => x.what);
    if (ms.length) { ensure(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set(MUT); doc.text('MARCOS', M, y); y += 4; bullets(ms.map((x) => `${x.what} (${x.when || 'sem prazo'})`)); }
    field('Custos', `${P.costItems}${P.costTotal ? `  ·  R$ ${P.costTotal}` : ''}`);
  }

  // ---------- experiência ----------
  if (S.feedback?.text) {
    section('Experiência do grupo', GOLD);
    if (S.feedback.rating) { ensure(10); for (let i = 0; i < 5; i++) star(M + 3 + i * 8, y + 1, 3, i < S.feedback.rating); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); set(MUT); doc.text(`${S.feedback.rating} de 5`, M + 44, y + 2.2); y += 8; }
    callout('O que foi confuso ou o que podemos melhorar', S.feedback.text, GOLD);
  }

  // rodapé em todas as páginas
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    if (p > 1) { fill(NAVY); doc.rect(0, 0, PW, 9, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); set([255, 255, 255]); doc.text(clean(`Ideatório · ${S.name}`), M, 6); }
    stroke(LINE); doc.setLineWidth(0.3); doc.line(M, PH - 14, PW - M, PH - 14);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); set(MUT);
    doc.text(clean(`Ideatório · FIAP · Design Thinking · turma ${S.classCode}`), M, PH - 9);
    doc.text(`Página ${p} de ${n}`, PW - M, PH - 9, { align: 'right' });
  }
  const file = `Relatorio-${clean(S.name).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'grupo'}.pdf`;
  return { doc, file };
}

let loading = null;
export function loadJsPdf() {
  if (window.jspdf) return Promise.resolve();
  loading = loading || new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = '/vendor/jspdf.umd.min.js'; s.onload = res; s.onerror = () => { loading = null; rej(new Error('Não consegui carregar o gerador de PDF.')); };
    document.head.appendChild(s);
  });
  return loading;
}
