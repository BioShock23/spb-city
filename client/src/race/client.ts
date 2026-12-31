import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { CarPose } from '../engine/page/driving/cabin.ts';
import type { GridSlot } from '../engine/page/race/mode.ts';
import type { RaceState, RaceEvent, Command, RaceSocket } from './messages.ts';

export interface ClientOptions {
  game:Pick<Game,'mode'|'playerCar'|'still'>;
  view:{state(state:RaceState,id:number):void;notice(text:string):void;offline(full:boolean):void;time(at:number):void};
  socket:WebSocket|RaceSocket;
  code:string;
  name?:string;
  stage(slot:GridSlot,reply:(blocked:boolean)=>void,current:()=>boolean):void;
  now?:()=>number;
}
import { crew } from '../engine/page/driving/cabin.ts';
import { createTrack } from '../net/track.ts';
import { createCars } from '../net/cars.ts';
import { race, gridJump } from '../engine/page/race/mode.ts';

// Estimate the offset between monotonic clocks from the fastest ping.
// No wall-clock / time-zone agreement is needed.
export function raceClient({ socket, code, name, game, view, stage, now = () => performance.now() }:ClientOptions) {
  const others = createCars(game);
  const tracks = new Map<number,ReturnType<typeof createTrack>>();
  let state:RaceState|undefined, self=-1, offset = 0, shortest = Infinity, ping = -Infinity, heard = now(), sent = -Infinity;
  let previous = now(), staged = -1, closed = false;
  const serverTime = () => now() + offset;
  const send = (m:Command) => {
    if (socket.readyState === 1) socket.send(JSON.stringify(m));
  };
  const clear = () => {
    if (game.playerCar.on) Object.assign(game.playerCar.carState, { speed: 0, sideSpeed: 0, w: 0, throttle: 0, isHandbrakeOn: 0, isBraking: 0, rpm: 900 });
    race.driving = false;
    race.traffic = null;
    tracks.clear();
    others.show([]);
    crew.clear();
  };
  function heartbeat() {
    if (closed) return;
    if (now() - heard > 14000) { socket.close(); drop(); return; }
    if (now() - ping > (shortest === Infinity || state?.phase === 'loading' ? 350 : 2000)) {
      ping = now();
      send({ type: 'ping', sent: ping });
    }
  }
  socket.onopen = () => {
    send({ type: 'join', version: 1, code, name });
    heartbeat();
  };
  function drop(event?:{reason?:string}) {
    if (closed) return;
    closed = true;
    clear();
    view.offline(event?.reason === 'room full');
  }
  socket.onclose = drop;
  socket.onmessage = (event:{data:string}) => {
    if (closed) return;
    heard = now();
    const m:RaceEvent = JSON.parse(event.data);
    if (m.type === 'welcome') {
      self = m.id;
      offset = m.now - now();
    } else if (m.type === 'pong') {
      const elapsed = now() - m.sent;
      if (elapsed < shortest) {
        shortest = elapsed;
        offset = m.now + elapsed / 2 - now();
      }
    } else if (m.type === 'state') {
      if (m.recovery && (state?.round !== m.round || state?.recovery?.seq !== m.recovery.seq)) {
        race.driving = false;
        game.playerCar.recover?.(gridJump, m.recovery.pose);
      }
      state = m;
      const me = state.players.find(p => p.id === self);
      if (!me) return;
      if (!state.slot || me.done || state.phase === 'loading') clear();
      if (state.slot && !me.done) {
        crew.me = self;
        crew.rows = state.players.filter(p => p.racing && !p.done).map(p => ({
          id: p.id, driver: p.id, seat: 0, model: p.model ?? 0,
        }));
      }
      if (state.traffic && state.finish && state.startAt != null && state.round !== race.traffic?.round) {
        // Keep the original four-second traffic warmup at the end of the briefing.
        const epoch = state.startAt - 4000;
        race.traffic = { ...state.traffic, round: state.round, goal: state.finish, pilots: [],
          elapsed: () => Math.max(0, (serverTime() - epoch) / 1000) };
      }
      if (state.slot && state.phase === 'loading' && staged !== state.round) {
        staged = state.round;
        const current = () => !closed && state?.round === m.round && state.phase === 'loading';
        stage(state.slot, blocked => {
          if (current()) send({ type: 'loaded', round: m.round, blocked });
        }, current);
      }
      view.state(m, self);
    } else if (m.type === 'notice') view.notice(m.text);
    else if (m.type === 'frame' && state?.round === m.round && state.slot && !state.places.some(p => p.id === self)) {
      if (race.traffic) {
        race.traffic.pilots = m.cars.map(p => {
          const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
          return {x:p.x, y:p.y, a:p.yaw, g:p.height, speed:p.vx*s + p.vy*c, sideSpeed:p.vx*c - p.vy*s};
        });
      }
      for (const id of tracks.keys()) if (!m.cars.some(c => c.id === id)) tracks.delete(id);
      for (const car of m.cars) {
        if (car.id === self) continue;
        if (!tracks.has(car.id)) tracks.set(car.id, createTrack());
        tracks.get(car.id)!.push({ ...car, at: m.now, mode:'car', pitch:0, stance:'stand', weapon:'empty' });
      }
    }
  };
  return {
    heartbeat,
    ready: (value:boolean, model = 0) => state && send({ type: 'ready', round: state?.round, value, model }),
    step() {
      if (closed || !state) return;
      const at = serverTime(), elapsed = at - (state.startAt ?? Infinity);
      const dt = Math.min(.1, Math.max(0, now() - previous) / 1000);
      previous = now();
      view.time(at);
      const cars:(CarPose & {id:number;vx:number;vy:number;spin:number})[] = [...tracks.entries()].map(([id,t]) => ({...t.show(at,dt),id}));
      others.show(cars);
      const car = game.playerCar?.carState;
      if (crew.own && game.playerCar.on && car) {
        cars.push({id:self,x:car.x,y:car.y,height:car.g,yaw:car.a,vx:0,vy:0,spin:car.w});
        crew.eye = {x:car.x,y:car.y};
      }
      crew.project(cars);
      race.driving = !!(state.slot && !state.places.some(p => p.id === self) &&
        (state.phase === 'countdown' || state.phase === 'running') &&
        elapsed >= 0 && at >= (state.recovery?.resumeAt ?? 0) && state.deadline != null && at < state.deadline && game.mode === 'car' && game.playerCar.on);
      if (!race.driving || now() - sent < 50 || socket.bufferedAmount > 8192) return;
      sent = now();
      const { x, y, g, a, speed: v, sideSpeed: vl, w } = game.playerCar.carState;
      const [sin, cos] = [Math.sin(a), Math.cos(a)];
      send({ type: 'move', ack: state.recovery?.seq, round: state.round, mode: 'car', x, y, yaw: a, height: g, spin: w,
        vx: v * sin + vl * cos, vy: v * cos - vl * sin });
    },
  };
}
