// TeamRoom: um Durable Object por grupo. É a autoridade do estado do jogo e fala por WebSocket
// com todos os alunos do grupo (usando a API de hibernação, então ocioso não custa nada).
import { DurableObject } from 'cloudflare:workers';
import { BRIEFINGS } from '../public/js/shared.js';
import { newTeam, addMember, act, view, summary, setOrig, recalcOrig } from './game.js';

const stubFor = (env, code) => env.CLASS.get(env.CLASS.idFromName(code));

export class TeamRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    this.cfg = { timeScale: 1, oracle: true, at: 0 };
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get('s')) || null;
    });
  }

  online() {
    const set = new Set();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a?.pid) set.add(a.pid);
    }
    return set;
  }

  async loadConfig(classCode) {
    if (Date.now() - this.cfg.at < 5000) return this.cfg;
    try {
      const r = await stubFor(this.env, classCode).fetch('https://class/info');
      const info = await r.json();
      if (info.exists) this.cfg = { ...info.config, at: Date.now(), exists: true };
      else this.cfg = { ...this.cfg, exists: false, at: Date.now() };
    } catch { /* mantém o que tinha */ }
    return this.cfg;
  }

  // Zera o jogo do grupo (chamado só pela turma, a pedido do professor): volta ao lobby,
  // mantendo o grupo, o briefing e os integrantes para os alunos continuarem conectados.
  async resetGame() {
    if (!this.s) return false;
    const old = this.s;
    this.s = newTeam({ classCode: old.classCode, code: old.code, name: old.name, briefingId: old.briefingId });
    this.s.members = old.members.map((m) => ({ ...m }));
    await this.persist();
    this.push();
    this.report();
    return true;
  }

  // Remove todos os participantes do grupo (a pedido do professor), mantendo o progresso do jogo.
  // Quem estiver conectado volta para a tela de entrada e precisa entrar de novo.
  async clearMembers() {
    if (!this.s) return false;
    this.s.members = [];
    await this.persist();
    const msg = JSON.stringify({ t: 'fatal', error: 'O professor removeu os participantes deste grupo. Entre novamente para continuar.' });
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(msg); ws.serializeAttachment({ pid: null }); ws.close(1000, 'removed'); } catch { /* ignorar */ }
    }
    this.report();
    return true;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.hostname === 'team-internal' && url.pathname === '/refresh' && req.method === 'POST') {
      const { cfg, shift } = await req.json();
      this.cfg = { ...cfg, at: Date.now(), exists: true };
      if (this.s && shift > 0 && this.s.timerEnd > 0) { this.s.timerEnd += shift; await this.persist(); }
      this.push();
      return new Response(JSON.stringify({ ok: true, online: this.online().size }), { headers: { 'content-type': 'application/json' } });
    }
    if (url.hostname === 'team-internal' && url.pathname === '/clear-members' && req.method === 'POST') {
      return new Response(JSON.stringify({ ok: await this.clearMembers() }), { headers: { 'content-type': 'application/json' } });
    }
    if (url.hostname === 'team-internal' && url.pathname === '/reset' && req.method === 'POST') {
      return new Response(JSON.stringify({ ok: await this.resetGame() }), { headers: { 'content-type': 'application/json' } });
    }
    if (url.hostname === 'team-internal' && url.pathname === '/orig' && req.method === 'POST') {
      const { id, value } = await req.json();
      const r = this.s ? setOrig(this.s, id, value) : { ok: false };
      if (r.ok) { await this.persist(); this.push(); this.report(); }
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    }
    if (url.hostname === 'team-internal' && url.pathname === '/recalc' && req.method === 'POST') {
      const { level } = await req.json();
      if (this.s) { recalcOrig(this.s, level); await this.persist(); this.push(); this.report(); }
      return new Response(JSON.stringify({ ok: !!this.s }), { headers: { 'content-type': 'application/json' } });
    }
    const classCode = url.searchParams.get('class');
    const code = url.searchParams.get('team');
    const cfg = await this.loadConfig(classCode);
    if (!cfg.exists) return new Response('Turma inexistente', { status: 404 });

    if (!this.s) {
      let briefingId = cfg.briefingId;
      if (briefingId === 'random' || !BRIEFINGS.some((b) => b.id === briefingId)) {
        let h = 0;
        for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        briefingId = BRIEFINGS[h % BRIEFINGS.length].id;
      }
      const name = (url.searchParams.get('teamName') || code).slice(0, 32);
      this.s = newTeam({ classCode, code, name, briefingId });
      await this.persist();
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid: null });
    return new Response(null, { status: 101, webSocket: client });
  }

  async persist() {
    await this.ctx.storage.put('s', this.s);
  }

  syncInfo() {
    const c = this.cfg || {};
    return { mode: c.mode === 'sincrono' ? 'sincrono' : 'livre', unlocked: c.unlocked || 0, paused: !!c.paused, announce: c.announce || null, timer: c.timer || null };
  }

  push(extra = {}) {
    const online = this.online();
    const msg = JSON.stringify({ t: 'state', s: view(this.s, online, Date.now()), sync: this.syncInfo(), ...extra });
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(msg); } catch { /* ignorar */ }
    }
  }

  report() {
    const body = JSON.stringify(summary(this.s, this.online()));
    this.ctx.waitUntil(
      stubFor(this.env, this.s.classCode).fetch('https://class/report', { method: 'POST', body }).catch(() => {}),
    );
  }

  async fetchOthers(room) {
    try {
      const r = await stubFor(this.env, this.s.classCode).fetch(`https://class/others?room=${room}&exclude=${encodeURIComponent(this.s.code)}`);
      return (await r.json()).texts || [];
    } catch { return []; }
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!this.s || typeof m !== 'object' || !m) return;
    const att = ws.deserializeAttachment() || {};

    if (m.t === 'hello') {
      const pid = String(m.pid || '').slice(0, 40);
      if (pid.length < 8) return;
      const r = addMember(this.s, pid, m.name, Date.now(), this.online());
      if (!r.ok) { ws.send(JSON.stringify({ t: 'fatal', error: r.error })); return; }
      ws.serializeAttachment({ pid });
      await this.loadConfig(this.s.classCode);
      await this.persist();
      this.push();
      this.report();
      return;
    }

    if (!att.pid) return;
    if (m.t === 'ping') { ws.send(JSON.stringify({ t: 'pong', now: Date.now() })); return; }

    const cfg = await this.loadConfig(this.s.classCode);
    // Nunca confiamos em dados de "others" vindos do cliente.
    const msg = { ...m, others: undefined };
    if (m.t === 'finish') msg.others = await this.fetchOthers(this.s.room);

    const ctx = { now: Date.now(), online: this.online(), scale: cfg.timeScale || 1, oracleOn: cfg.oracle !== false, orig: cfg.originality || 'padrao', paused: !!cfg.paused, sync: cfg.mode === 'sincrono' ? { unlocked: cfg.unlocked || 0 } : null };
    const res = act(this.s, att.pid, msg, ctx);
    if (!res.ok) {
      ws.send(JSON.stringify({ t: 'error', error: res.error }));
      return;
    }
    await this.persist();
    this.push();
    this.report();
  }

  async webSocketClose(ws) {
    try { ws.close(); } catch { /* ignorar */ }
    this.push();
    if (this.s) this.report();
  }

  async webSocketError(ws) {
    try { ws.close(); } catch { /* ignorar */ }
  }
}
