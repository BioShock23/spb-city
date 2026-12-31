import { vehicles } from '../engine/shared/driving/vehicles.ts';
import { profile } from '../engine/page/driving/garage.ts';
import { chooseServer } from '../net/address.ts';
import { everyFrame } from '../shared/frame.ts';
import { gridJump, room } from './mode.ts';
import { localPractice, hostedRoom } from './transport.js';
import { raceClient } from './client.js';
import { racePanel } from './panel.js';

export function startRace(game) {
  const view = racePanel(room, value => {
    game.citySound.start();
    client?.ready(value,vehicles.indexOf(profile));
  }, game);
  const local = ['127.0.0.1','localhost'].includes(location.hostname);
  const city = local && !location.search.includes('server=') ? '' : chooseServer(location);
  const url = new URL('/race',city || location.href);
  if (!city) url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  let client;
  try {
    const socket = room === 'SOLO' ? localPractice()
      : globalThis.__spbRaceHosted ? hostedRoom(room) : new WebSocket(url);
    client = raceClient({
      socket, code: room, game, view,
      stage: (slot, report, current) => game.grid(gridJump, slot, report, current),
    });
    const beat = setInterval(client.heartbeat, 350);
    addEventListener('pagehide', () => { clearInterval(beat); socket.close(); }, { once: true });
    everyFrame(client.step);
  } catch {
    view.offline(false);
  }
}
