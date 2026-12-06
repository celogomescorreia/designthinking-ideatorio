// Ponto de entrada do Worker: rotas /api e /ws; o resto é servido como arquivo estático (public/).
import { BRIEFINGS } from '../public/js/shared.js';
import { TeamRoom } from './team.js';
import { ClassRoom } from './classroom.js';

export { TeamRoom, ClassRoom };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const normCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
const slug = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;

    if (p === '/api/content') return json({ briefings: BRIEFINGS });

    // Professor: cria a turma ou entra nela com a chave.
    if (p === '/api/class/login' && req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const code = normCode(body.code);
      if (code.length < 3) return json({ error: 'Use um código de turma com pelo menos 3 caracteres.' }, 400);
      const stub = env.CLASS.get(env.CLASS.idFromName(code));
      return stub.fetch('https://class/login', { method: 'POST', body: JSON.stringify({ code, key: String(body.key || '') }) });
    }

    // Aluno: confere se a turma existe e pega a configuração.
    const m = p.match(/^\/api\/class\/([^/]+)(\/ranking)?$/);
    if (m && req.method === 'GET') {
      const code = normCode(decodeURIComponent(m[1]));
      const stub = env.CLASS.get(env.CLASS.idFromName(code));
      return stub.fetch(m[2] ? 'https://class/ranking' : 'https://class/info');
    }

    if (p === '/ws/team') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Esperava WebSocket', { status: 426 });
      const cls = normCode(url.searchParams.get('class'));
      const team = slug(url.searchParams.get('team'));
      if (!cls || !team) return new Response('Parâmetros inválidos', { status: 400 });
      const stub = env.TEAM.get(env.TEAM.idFromName(`${cls}:${team}`));
      const fwd = new URL(req.url);
      fwd.searchParams.set('class', cls);
      fwd.searchParams.set('team', team);
      return stub.fetch(new Request(fwd, req));
    }

    if (p === '/ws/class') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Esperava WebSocket', { status: 426 });
      const cls = normCode(url.searchParams.get('class'));
      const stub = env.CLASS.get(env.CLASS.idFromName(cls));
      const fwd = new URL('https://class/teacher');
      fwd.searchParams.set('key', url.searchParams.get('key') || '');
      return stub.fetch(new Request(fwd, req));
    }

    if (p.startsWith('/api/')) return json({ error: 'Rota não encontrada.' }, 404);
    return env.ASSETS.fetch(req);
  },
};
