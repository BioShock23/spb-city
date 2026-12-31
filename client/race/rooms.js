import { CAPACITY, createRoom } from './round.js';

const sanitize = name => String(name || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 18);

export function createHub(catalog, { random = Math.random, now = () => performance.now() } = {}) {
  const rooms = new Map(), clients = new Set();
  let serial = 0;
  function connect(socket) {
    const p = {
      id: ++serial, ready: false, loaded: false, done: false, slot: null,
      send(m) { if (socket.readyState === 1 && (m.type !== 'frame' || socket.bufferedAmount < 8192)) socket.send(JSON.stringify(m)); },
      lastSeen: now(), socket,
    };
    let room, windowAt = now(), count = 0;
    clients.add(p);
    socket.on('error', () => socket.terminate());
    socket.on('close', () => {
      clients.delete(p);
      if (!room) return;
      room.leave(p, now());
      if (!room.members.size) rooms.delete(p.code);
    });
    socket.on('message', (data, binary) => {
      const at = now();
      if (at - windowAt > 1000) { count = 0; windowAt = at; }
      if (binary || ++count > 65) return socket.close(1008, 'bad input');
      let m;
      try { m = JSON.parse(data); } catch { return socket.close(1008, 'bad input'); }
      if (!m || typeof m.type !== 'string') return;
      p.lastSeen = at;
      if (m.type === 'ping' && Number.isFinite(m.sent)) return p.send({ type: 'pong', sent: m.sent, now: at });
      if (room) return room.receive(p, m, at);
      if (m.type !== 'join' || m.version !== 1 || m.code === 'SOLO' || typeof m.code !== 'string' || !/^[A-Z0-9]{3,8}$/.test(m.code)) return socket.close(1008, 'invalid room');
      const target = rooms.get(m.code) ?? createRoom(m.code, catalog, random);
      if (target.members.size >= CAPACITY) return socket.close(1008, 'room full');
      room = target;
      rooms.set(m.code, room);
      p.name = sanitize(m.name) || 'Пилот ' + p.id;
      p.code = m.code;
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
