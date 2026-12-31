import type { Command, Move, RaceEvent, RaceSocket, RaceState, Frame, Notice } from './messages.ts';
import type { Goal, Start } from '../../race/course.js';
import type { RoadIndex } from '../../race/road-index.js';
import { openRoads } from '../../race/road-index.js';
import { createRoom, prepareRaceCore } from '../../race/round.js';

// Same round and timing rules, but no remote player or room allocation.
export function localPractice(load:()=>Promise<[Goal[],RoadIndex]> = () => Promise.all([
  fetch('practice.json').then(r => r.json()),
  fetch('race-roads.bin').then(r => r.arrayBuffer()).then(openRoads),
])) {
  let round:ReturnType<typeof createRoom>, timer:ReturnType<typeof setInterval>;
  const deliver = (message:RaceEvent) => {
    const data = JSON.stringify(message);
    queueMicrotask(() => socket.readyState === 1 && socket.onmessage?.({ data }));
  };
  const pilot = { id: 1, name: 'Вы', ready: false, loaded: false, slot: null, done: false, send: deliver };
  const socket:RaceSocket = {
    readyState: 0, bufferedAmount: 0,
    send(data) {
      const m = JSON.parse(data), now = performance.now();
      if (m.type === 'join') {
        deliver({ type: 'welcome', id: 1, now });
        round.join(pilot, now);
      } else if (m.type === 'ping') deliver({ type: 'pong', sent: m.sent, now });
      else round.receive(pilot, m, now);
    },
    close() {
      if (socket.readyState === 3) return;
      clearInterval(timer);
      socket.readyState = 3;
      socket.onclose?.();
    },
  };
  Promise.all([load(),prepareRaceCore()]).then(([[goals,roads]]) => {
    if (socket.readyState === 3) return;
    round = createRoom('SOLO', { goals, roads, starts: goals.filter((p):p is Start => !!p.grid) }, Math.random);
    timer = setInterval(() => round.step(performance.now()), 50);
    socket.readyState = 1;
    socket.onopen?.();
  }).catch(() => socket.close());
  return socket;
}

// Batch the last half-second of steering into one bounded exchange.
// The server shares rooms across edge isolates, independently of /play.
export function hostedRoom(code:string) {
  const token = crypto.randomUUID();
  const post = (action:Command, keepalive = false) => fetch('/api/race', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, token, action }), keepalive,
    signal: AbortSignal.timeout(6000),
  });
  const commands:Command[] = [];
  let timer:ReturnType<typeof setTimeout>, busy=false, playing=false, welcomed=false;
  let pose:Move|undefined, signature:string|undefined;
  const send = (msg:RaceEvent) => socket.onmessage?.({ data: JSON.stringify(msg) });
  const close = (reason?:string) => {
    if (socket.readyState === 3) return;
    socket.readyState = 3;
    clearTimeout(timer);
    socket.onclose?.({ reason });
  };
  const socket:RaceSocket = {
    readyState: 0, bufferedAmount: 0,
    send(data) {
      const m:Command = JSON.parse(data);
      if (m.type === 'move') {
        if (pose && pose.round === m.round && pose.ack === m.ack) {
          m.via = [...(pose.via ?? []),[pose.x,pose.y,pose.height]].slice(-10);
        }
        pose = m;
      }
      else if (m.type !== 'ping') {
        commands.push(m);
        if (!busy) { clearTimeout(timer); timer = setTimeout(exchange, 0); }
      }
    },
    close() {
      if (welcomed && socket.readyState === 1) post({type:'leave'}, true).catch(() => {});
      close();
    },
  };
  function clearPose(){ pose=undefined; }
  async function exchange() {
    if (busy || socket.readyState !== 1) return;
    busy = true;
    const action:Command = commands[0] ?? pose ?? { type:'poll' };
    clearPose();
    const sent = performance.now();
    let wait = 500;
    try {
      const response = await post(action);
      if (response.status === 403 || response.status === 410) return close();
      if (response.status === 409) return close('room full');
      if (!response.ok) return;
      const { id, now, state, frame, notice }:{id:number; now:number; state:Omit<RaceState,'now'>;frame?:Frame;notice?:Notice} = await response.json();
      if (socket.readyState !== 1) return;
      if (commands[0] === action) commands.shift();
      if (!welcomed) { send({type:'welcome', now, id}); welcomed = true; }
      send({type:'pong', now, sent});
      const next = JSON.stringify(state);
      if (notice) send(notice);
      if (next !== signature) {
        if (pose && (pose.round !== state.round || pose.ack !== state.recovery?.seq)) pose = undefined;
        signature = next;
        send({ ...state, now });
      }
      if (frame) send(frame);
      playing = !!state.slot && (['running','countdown'].includes(state.phase) ||
        (state.phase === 'loading' && state.players.some(p=>p.id === id && p.loaded)));
      wait = playing ? Math.max(12, 150 - (performance.now() - sent)) : 800;
    } catch { /* The regular heartbeat handles a sustained disconnect. */ }
    finally {
      busy = false;
      if (socket.readyState === 1) timer = setTimeout(exchange, commands[0] && commands[0] !== action ? 0 : wait);
    }
  }
  queueMicrotask(() => { socket.readyState = 1; socket.onopen?.(); });
  return socket;
}
