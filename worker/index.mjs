import { DurableObject } from 'cloudflare:workers';
import { Arena, CAPACITY } from './arena.mjs';

const ROOM_RE = /^\/api\/rooms\/([a-z0-9-]{3,20})$/;
const TICK_MS = 50;
const MAX_IDLE_MS = 18000;

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const room = ROOM_RE.exec(url.pathname);
    if (!room) {
      if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
      return env.ASSETS.fetch(request);
    }
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket required', { status: 426 });
    }
    return env.ROOMS.getByName(room[1]).fetch(request);
  }
};

export class GameRoom extends DurableObject {
  arena = new Arena();
  connections = new Map();
  timer = null;
  frames = 0;

  fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    if (this.connections.size >= CAPACITY) {
      server.send(JSON.stringify({ type: 'error', message: 'Sala cheia. Escolha outro código.' }));
      server.close(1000, 'Room full');
      return new Response(null, { status: 101, webSocket: client });
    }
    const session = { id: crypto.randomUUID(), joined: false, heardAt: Date.now(), inputAt: 0 };
    this.connections.set(server, session);
    server.addEventListener('message', event => this.receive(server, session, event.data));
    server.addEventListener('close', () => this.remove(server));
    server.addEventListener('error', () => this.remove(server, 1011));
    this.timer ??= setInterval(() => this.tick(), TICK_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  receive(socket, session, raw) {
    if (!this.connections.has(socket)) return;
    if (typeof raw !== 'string' || raw.length > 300) {
      this.remove(socket, 1008);
      return;
    }
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    if (!data || typeof data !== 'object') return;
    const now = Date.now();
    if (data.type === 'join' && !session.joined) {
      session.joined = true;
      session.heardAt = now;
      this.arena.join(session.id, data);
      if (this.send(socket, JSON.stringify({ type: 'joined', id: session.id }))) {
        this.send(socket, JSON.stringify(this.arena.snapshot()));
      }
    } else if (data.type === 'input' && session.joined && now - session.inputAt >= 35 &&
      Number.isFinite(data.angle) && typeof data.boost === 'boolean') {
      session.heardAt = session.inputAt = now;
      this.arena.input(session.id, data);
    }
  }

  send(socket, content) {
    try {
      socket.send(content);
      return true;
    } catch {
      this.remove(socket, 1011);
      return false;
    }
  }

  tick() {
    const now = Date.now();
    for (const [socket, session] of this.connections) {
      if (now - session.heardAt > MAX_IDLE_MS) this.remove(socket, 1001);
    }
    if (!this.arena.players.size) return;

    const defeated = this.arena.tick();
    for (const [socket, session] of this.connections) {
      const result = defeated.get(session.id);
      if (!result) continue;
      const { score, kills, bestRank } = result.player;
      this.send(socket, JSON.stringify({ type: 'defeat', reason: result.reason, score, kills, bestRank }));
      this.remove(socket, 1000);
    }

    if (++this.frames % 2 !== 0 || !this.arena.players.size) return;
    const payload = JSON.stringify(this.arena.snapshot());
    for (const [socket, session] of this.connections) {
      if (session.joined) this.send(socket, payload);
    }
  }

  remove(socket, code) {
    const session = this.connections.get(socket);
    if (!session) return;
    this.connections.delete(socket);
    this.arena.players.delete(session.id);
    if (code && socket.readyState < 2) socket.close(code);
    if (!this.connections.size) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
