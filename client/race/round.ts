// The only rules engine is server/race-core. These adapters translate the v6
// transports' event/callback API to the native Rust room's Wasm entry point.
import type { RaceEvent, RaceState } from '../src/race/messages.ts';
import type { Catalog, Goal, Start } from './course.ts';

export interface Member { id: number; name?: string; send(message: RaceEvent): void }
export interface Course { start: Start; goal: Goal }
/** A room between calls. The Rust core owns its layout, only the players are read here. */
export interface RoomSave { players: { id: number; slot: unknown; recovery?: unknown }[] }
interface RoomReply { save: RoomSave; states: [id: number, state: RaceState][]; frame?: RaceEvent; notice?: string }
interface RaceCore {
  memory: WebAssembly.Memory;
  reserve(length: number): number;
  exchange(op: number): number;
  output(): number;
}
type Apply = (request: object) => unknown;

export const CAPACITY = 6;
export const radius = 30;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
let module: WebAssembly.Module | undefined;
export function installRaceCore(compiled: WebAssembly.Module) {
  module = compiled;
}
export async function prepareRaceCore() {
  if (!module) {
    const response = await fetch('race.wasm');
    if (!response.ok) throw Error('Race runtime unavailable');
    installRaceCore(await WebAssembly.compile(await response.arrayBuffer()));
  }
}

const catalogs = new WeakMap<Catalog, Apply>();
function engine(catalog: Catalog): Apply {
  const ready = catalogs.get(catalog);
  if (ready) return ready;
  if (!module) throw Error('Race core must be loaded first');
  const wasm = new WebAssembly.Instance(module).exports as unknown as RaceCore;
  const call = (op: number, bytes: Uint8Array): unknown => {
    const ptr = wasm.reserve(bytes.byteLength);
    new Uint8Array(wasm.memory.buffer,ptr,bytes.byteLength).set(bytes);
    const length = wasm.exchange(op);
    if (!length) throw Error('Invalid race input ' + op);
    return JSON.parse(decoder.decode(new Uint8Array(wasm.memory.buffer,wasm.output(),length)));
  };
  call(0,new Uint8Array(catalog.roads.bytes));
  call(1,encoder.encode(JSON.stringify({starts:catalog.starts,goals:catalog.goals})));
  const apply = (request: object) => call(2,encoder.encode(JSON.stringify(request)));
  catalogs.set(catalog,apply);
  return apply;
}

export function drawCourse(catalog: Catalog, previous?: Course, random = Math.random) {
  return engine(catalog)({action:{type:'draw',previous},id:0,code:'',now:0,roll:[random(),random()]}) as Course;
}

export function createRoom<M extends Member = Member>(code: string, catalog: Catalog, random = Math.random, saved: Partial<RoomSave> = {}) {
  const members = new Set<M>();
  const apply = engine(catalog);
  let save = saved;
  function change(action: object, now: number, player?: M) {
    const result = apply({code,now,save,id:player?.id ?? 0,action,roll:[random(),random()]}) as RoomReply;
    save = result.save;
    for (const p of members) {
      const row = result.save.players.find(v=>v.id===p.id);
      if (!row) continue;
      Object.assign(p,row,{recovery:row.recovery});
      const state = result.states.find(([id])=>id===p.id);
      if (state) p.send(state[1]);
      if (result.frame && row.slot) p.send(result.frame);
      if (result.notice) p.send({type:'notice',text:result.notice});
    }
  }
  return {
    members, snapshot:()=>save,
    join(p: M, now: number) {
      if (members.size>=CAPACITY || [...members].some(v=>v.id===p.id)) return;
      members.add(p);
      change({type:'join',name:p.name ?? ''},now,p);
    },
    leave(p: M, now: number) { if (members.delete(p)) change({type:'leave'},now,p); },
    receive(p: M, m: object, now: number) {
      if (members.has(p) && ['ready','loaded','move'].includes((m as { type?: string } | null)?.type ?? '')) change(m,now,p);
    },
    tell: (now: number)=>change({type:'poll'},now),
    step: (now: number)=>change({type:'tick'},now),
  };
}
