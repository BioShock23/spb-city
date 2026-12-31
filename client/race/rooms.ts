import type { WebSocket } from 'ws';
import type { GridSlot } from '../src/engine/page/race/mode.ts';
import type { RaceEvent } from '../src/race/messages.ts';
import type { Catalog } from './course.ts';
import { CAPACITY, createRoom, type Member } from './round.ts';

interface Client extends Member {
  ready: boolean; loaded: boolean; done: boolean; slot: GridSlot | null;
  lastSeen: number; socket: WebSocket;
}
/** What a browser may send, before any field is checked. */
interface Incoming { type?: unknown; sent?: unknown; version?: unknown; code?: unknown; name?: unknown }
export type Hub = ReturnType<typeof createHub>;

const sanitize = (name: unknown) => String(name || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 18);

export function createHub(catalog: Catalog, { random = Math.random, now = () => performance.now() }: { random?: () => number; now?: () => number } = {}) {
  const rooms = new Map<string, ReturnType<typeof createRoom>>(), clients = new Set<Client>();
  let serial = 0;
  function connect(socket: WebSocket) {
    const p: Client = {
      id: ++serial, ready: false, loaded: false, done: false, slot: null,
      send(m: RaceEvent) { if (socket.readyState === 1 && (m.type !== 'frame' || socket.bufferedAmount < 8192)) socket.send(JSON.stringify(m)); },
      lastSeen: now(), socket,
    };
    let room: ReturnType<typeof createRoom> | undefined, code = '', windowAt = now(), count = 0;
    clients.add(p);
    socket.on('error', () => socket.terminate());
    socket.on('close', () => {
      clients.delete(p);
      if (!room) return;
      room.leave(p, now());
      if (!room.members.size) rooms.delete(code);
    });
    socket.on('message', (data, binary) => {
      const at = now();
      if (at - windowAt > 1000) { count = 0; windowAt = at; }
      if (binary || ++count > 65) return socket.close(1008, 'bad input');
      let m: Incoming | null;
      try { m = JSON.parse(data.toString()); } catch { return socket.close(1008, 'bad input'); }
      if (!m || typeof m.type !== 'string') return;
      p.lastSeen = at;
      if (m.type === 'ping' && typeof m.sent === 'number' && Number.isFinite(m.sent)) return p.send({ type: 'pong', sent: m.sent, now: at });
      if (room) return room.receive(p, m, at);
      if (m.type !== 'join' || m.version !== 1 || m.code === 'SOLO' || typeof m.code !== 'string' || !/^[A-Z0-9]{3,8}$/.test(m.code)) return socket.close(1008, 'invalid room');
      const target = rooms.get(m.code) ?? createRoom(m.code, catalog, random);
      if (target.members.size >= CAPACITY) return socket.close(1008, 'room full');
      room = target;
      rooms.set(m.code, room);
      p.name = sanitize(m.name) || 'Пилот ' + p.id;
      code = m.code;
      p.send({ type: 'welcome', id: p.id, now: at });
      room.join(p, at);
    });
  }
  return {
    connect,
    step() {
      const at = now();
      for (const p of clients) if (at - p.lastSeen > 15000) p.socket.terminate();
      for (const room of rooms.values()) room.step(at);
    },
  };
}
