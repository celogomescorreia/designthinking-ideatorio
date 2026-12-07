// ClassRoom: um Durable Object por turma. Guarda a configuração do professor, o resumo das equipes
// (para o painel do professor e o ranking) e as ideias de cada equipe (para medir originalidade).
import { DurableObject } from 'cloudflare:workers';
import { BRIEFINGS, ORDER, posOf } from '../public/js/shared.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const DEFAULT_CONFIG = { briefingId: 'random', timeScale: 1, oracle: true, originality: 'padrao', mode: 'livre', unlocked: 0, paused: false, pausedAt: 0, announce: null, timer: null };

export class ClassRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.d = null;
    ctx.blockConcurrencyWhile(async () => {
      this.d = (await ctx.storage.get('d')) || null;
    });
  }

  async save() {
    await this.ctx.storage.put('d', this.d);
  }

  publicConfig() {
    return this.d ? this.d.config : null;
  }

  async fetch(req) {
    const url = new URL(req.url);
    const p = url.pathname;

    if (p === '/ranking') {
      const teams = Object.values(this.d?.teams || {}).map((x) => ({ code: x.code, name: x.name, total: x.total, room: x.room })).sort((a, b) => b.total - a.total);
      return json({ teams });
    }

    if (p === '/info') {
      return json({ exists: !!this.d, config: this.publicConfig() });
    }

    if (p === '/login' && req.method === 'POST') {
      const { code, key } = await req.json();
      if (!this.d) {
        if (String(key).length < 3) return json({ error: 'Escolha uma chave (senha do professor) com pelo menos 3 caracteres.' }, 400);
        this.d = { code, key, config: { ...DEFAULT_CONFIG }, teams: {}, created: Date.now() };
        await this.save();
        return json({ ok: true, created: true, config: this.d.config });
      }
      if (this.d.key !== key) return json({ error: 'Chave incorreta para esta turma.' }, 403);
      return json({ ok: true, created: false, config: this.d.config });
    }

    // Equipes reportam seu estado (summary inclui as ideias).
    if (p === '/report' && req.method === 'POST') {
      if (!this.d) return json({ error: 'Turma inexistente' }, 404);
      const sum = await req.json();
      this.d.teams[sum.code] = sum;
      await this.save();
      this.broadcast();
      return json({ ok: true });
    }

    // Ideias das OUTRAS equipes em uma sala (para medir originalidade).
    if (p === '/others') {
      if (!this.d) return json({ texts: [] });
      const room = Number(url.searchParams.get('room'));
      const exclude = url.searchParams.get('exclude');
      const texts = [];
      for (const [code, t] of Object.entries(this.d.teams)) {
        if (code === exclude) continue;
        for (const i of t.ideas || []) if (i.room === room && (i.source !== 'oracle' || i.curated)) texts.push(i.text);
      }
      return json({ texts });
    }

    if (p === '/teacher') {
      if (!this.d) return new Response('Turma inexistente', { status: 404 });
      if (url.searchParams.get('key') !== this.d.key) return new Response('Chave incorreta', { status: 403 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ['teacher']);
      server.send(JSON.stringify(this.snapshot()));
      return new Response(null, { status: 101, webSocket: client });
    }

    return json({ error: 'Rota não encontrada' }, 404);
  }

  snapshot() {
    const teams = Object.values(this.d.teams).sort((a, b) => b.total - a.total);
    return { t: 'class', code: this.d.code, config: this.d.config, teams, briefings: BRIEFINGS, now: Date.now() };
  }

  async refreshTeams(shift = 0) {
    let n = 0;
    await Promise.all(Object.keys(this.d.teams).map(async (code) => {
      try {
        const stub = this.env.TEAM.get(this.env.TEAM.idFromName(`${this.d.code}:${code}`));
        const r = await stub.fetch('https://team-internal/refresh', { method: 'POST', body: JSON.stringify({ cfg: this.d.config, shift }) });
        n += (await r.json()).online || 0;
      } catch { /* segue com os outros grupos */ }
    }));
    return n;
  }

  broadcast() {
    const msg = JSON.stringify(this.snapshot());
    for (const ws of this.ctx.getWebSockets('teacher')) {
      try { ws.send(msg); } catch { /* ignorar */ }
    }
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!this.d) return;
    if (m.t === 'config') {
      const c = m.config || {};
      const ids = ['random', ...BRIEFINGS.map((b) => b.id)];
      if (ids.includes(c.briefingId)) this.d.config.briefingId = c.briefingId;
      if (typeof c.oracle === 'boolean') this.d.config.oracle = c.oracle;
      if (['rigoroso', 'padrao', 'flexivel'].includes(c.originality)) this.d.config.originality = c.originality;
      const ts = Number(c.timeScale);
      if (ts >= 0.1 && ts <= 3) this.d.config.timeScale = ts;
      await this.save();
      this.broadcast();
    }
    if (m.t === 'sync') {
      // Modo de aula: livre (cada grupo no seu ritmo) ou sincronizado (o professor libera as salas).
      const c = this.d.config, now = Date.now(); let shift = 0;
      const maxPos = ORDER.length + 1;
      if (['livre', 'sincrono'].includes(m.mode) && m.mode !== c.mode) {
        c.mode = m.mode;
        if (m.mode === 'sincrono') c.unlocked = Math.max(c.unlocked || 0, ...Object.values(this.d.teams).map((t) => posOf(t.room)));
      }
      if (m.unlock === 'next') c.unlocked = Math.min(maxPos, (c.unlocked || 0) + 1);
      if (m.unlock === 'prev') c.unlocked = Math.max(0, (c.unlocked || 0) - 1);
      if (typeof m.paused === 'boolean' && m.paused !== !!c.paused) {
        if (m.paused) { c.paused = true; c.pausedAt = now; }
        else { shift = Math.max(0, now - (c.pausedAt || now)); c.paused = false; c.pausedAt = 0; if (c.timer) c.timer.end += shift; }
      }
      if (typeof m.announce === 'string') { const t = m.announce.replace(/\s+/g, ' ').trim().slice(0, 200); c.announce = t ? { text: t, ts: now } : null; }
      if (m.timer === null) c.timer = null;
      else if (m.timer && Number(m.timer.minutes) > 0) { const min = Math.min(180, Number(m.timer.minutes)); c.timer = { end: now + min * 60000, total: min * 60, label: String(m.timer.label || '').slice(0, 40) }; }
      await this.save();
      this.broadcast();
      const n = await this.refreshTeams(shift);
      const ack = JSON.stringify({ t: 'ack', n, what: m.announce !== undefined ? 'recado' : m.timer !== undefined ? 'cronômetro' : 'ajuste' });
      for (const w of this.ctx.getWebSockets('teacher')) { try { w.send(ack); } catch { /* ignorar */ } }
    }
    if (m.t === 'recalcOrig') {
      // Recalcula, com o nível atual da turma, a originalidade das salas que os grupos já pontuaram.
      const level = this.d.config.originality || 'padrao';
      await Promise.all(Object.keys(this.d.teams).map(async (code) => {
        try {
          const stub = this.env.TEAM.get(this.env.TEAM.idFromName(`${this.d.code}:${code}`));
          await stub.fetch('https://team-internal/recalc', { method: 'POST', body: JSON.stringify({ level }) });
        } catch { /* segue com os outros grupos */ }
      }));
    }
    if (m.t === 'setOrig') {
      const code = String(m.code || '');
      if (!this.d.teams[code]) return;
      try {
        const stub = this.env.TEAM.get(this.env.TEAM.idFromName(`${this.d.code}:${code}`));
        await stub.fetch('https://team-internal/orig', { method: 'POST', body: JSON.stringify({ id: Number(m.id), value: String(m.value ?? '') }) });
      } catch { /* mantém o estado anterior */ }
    }
    if (m.t === 'clearMembers') {
      const code = String(m.code || '');
      if (!this.d.teams[code]) return;
      try {
        const stub = this.env.TEAM.get(this.env.TEAM.idFromName(`${this.d.code}:${code}`));
        await stub.fetch('https://team-internal/clear-members', { method: 'POST' });
      } catch { /* o painel continua mostrando o estado anterior */ }
    }
    if (m.t === 'resetTeam') {
      // Zera o jogo de um grupo desta turma (só o professor, que já provou a chave na conexão).
      const code = String(m.code || '');
      if (!this.d.teams[code]) return;
      try {
        const stub = this.env.TEAM.get(this.env.TEAM.idFromName(`${this.d.code}:${code}`));
        await stub.fetch('https://team-internal/reset', { method: 'POST' });
      } catch { /* o painel continua mostrando o estado anterior */ }
    }
  }

  webSocketClose(ws) {
    try { ws.close(); } catch { /* ignorar */ }
  }
}
