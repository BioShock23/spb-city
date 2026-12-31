// The only rules engine is server/race-core. These adapters translate the v6
// transports' event/callback API to the native Rust room's Wasm entry point.
export const CAPACITY = 6;
export const radius = 30;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
let module;
export function installRaceCore(compiled) {
  module = compiled;
}
export async function prepareRaceCore() {
  if (!module) {
    const response = await fetch('race.wasm');
    if (!response.ok) throw Error('Race runtime unavailable');
    installRaceCore(await WebAssembly.compile(await response.arrayBuffer()));
  }
}

const catalogs = new WeakMap();
function engine(catalog) {
  if (catalogs.has(catalog)) return catalogs.get(catalog);
  if (!module) throw Error('Race core must be loaded first');
  const wasm = new WebAssembly.Instance(module).exports;
  const call = (op, source) => {
    const bytes = op === 0 ? new Uint8Array(source) : encoder.encode(JSON.stringify(source));
    const ptr = wasm.reserve(bytes.byteLength);
    new Uint8Array(wasm.memory.buffer,ptr,bytes.byteLength).set(bytes);
    const length = wasm.exchange(op);
    if (!length) throw Error('Invalid race input ' + op);
    return JSON.parse(decoder.decode(new Uint8Array(wasm.memory.buffer,wasm.output(),length)));
  };
  call(0,catalog.roads.bytes);
  call(1,{starts:catalog.starts,goals:catalog.goals});
  const apply = request => call(2,request);
  catalogs.set(catalog,apply);
  return apply;
}

export function drawCourse(catalog, previous, random = Math.random) {
  return engine(catalog)({action:{type:'draw',previous},id:0,code:'',now:0,roll:[random(),random()]});
}

export function createRoom(code, catalog, random = Math.random, saved = {}) {
  const members = new Set();
  const apply = engine(catalog);
  let save = saved;
  function change(action, now, player) {
    const result = apply({code,now,save,id:player?.id ?? 0,action,roll:[random(),random()]});
    save = result.save;
    for (const p of members) {
      const row = save.players.find(v=>v.id===p.id);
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
    join(p,now) {
      if (members.size>=CAPACITY || [...members].some(v=>v.id===p.id)) return;
      members.add(p);
      change({type:'join',name:p.name ?? ''},now,p);
    },
    leave(p,now) { if (members.delete(p)) change({type:'leave'},now,p); },
    receive(p,m,now) {
      if (members.has(p) && ['ready','loaded','move'].includes(m?.type)) change(m,now,p);
    },
    tell: now=>change({type:'poll'},now),
    step: now=>change({type:'tick'},now),
  };
}
