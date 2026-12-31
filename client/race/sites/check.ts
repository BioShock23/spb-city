import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { registerHooks } from 'node:module';
import { hostedRoom } from '../../src/race/transport.ts';
import type { Frame, Pose, RaceState } from '../../src/race/messages.ts';
import type { GridSlot } from '../../src/engine/page/race/mode.ts';
import type { Goal } from '../course.ts';
import { openRoads } from '../road-index.ts';

/** Everything a poll may bring. Assertions check which parts are really there. */
interface Answer { id: number; now: number; state: RaceState; frame: Frame }
type Player = (type: string, round?: number, status?: number, data?: object) => Promise<Answer>;

// Node 22 simulates the Worker's static .wasm import from the packaged bytes.
const out = process.argv[2];
if (!out) throw Error('Expected the path to the built Site');
registerHooks({
  load(url,context,next) {
    if (!url.endsWith('/race.wasm')) return next(url,context);
    return {format:'module',shortCircuit:true,source:
      "import fs from 'node:fs'; export default new WebAssembly.Module(fs.readFileSync(new URL(import.meta.url)));"};
  },
});
const {default:worker}=await import(pathToFileURL(join(out,'dist/server/index.js')).href);

function storage() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(join(out,'dist/drizzle/0000_memory.sql'), 'utf8'));
  const env = { DB: { prepare(q: string) {
    return { bind(...args: SQLInputValue[]) {
      const s = db.prepare(q);
      return { async first(){return s.get(...args)}, async run(){return {meta:s.run(...args)}} };
    } };
  } } };
  const ctx = { waitUntil(task: Promise<unknown>) { return task; } };
  return {db,env,ctx};
}

/** The start is announced: everyone has a place on the grid and the finish is known. */
function placed(state: RaceState) {
  const { slot, startAt, deadline, origin, finish, traffic } = state;
  assert(slot && startAt !== null && deadline !== null && origin && finish && traffic);
  return { ...state, slot, startAt, deadline, origin, finish, traffic };
}

test('two anonymous players share a start, active racers share map coordinates, isolated rooms, expiry', async t => {
  const {db,env,ctx} = storage();
  const home=await worker.fetch(new Request('https://test.invalid/?race=NEVA'),env,ctx);
  const html=await home.text();
  assert(html.includes('globalThis.__spbRaceHosted=true'));
  assert.equal(html, fs.readFileSync(join(out,'dist/client/index.html'),'utf8'));
  let now = Date.now();
  t.mock.method(Date,'now',()=>now);
  const player = (code: string): Player => {
    const token = crypto.randomUUID();
    return async (type, round=0, status=200, data={}) => {
      const request = new Request('https://test.invalid/api/race',{method:'POST',
        headers:{'content-type':'application/json'},body:JSON.stringify({code,token,action:{type,round,value:true,...data}})});
      const r = await worker.fetch(request,env,ctx);
      assert.equal(r.status,status);
      const text = await r.text();
      assert(!text.includes(token));
      assert(!text.includes('"key":') && !text.includes('"tickets":'));
      return JSON.parse(text);
    };
  };
  const a=player('CITY'), b=player('CITY'), other=player('OTHER');
  await player('SOLO')('join',0,400);
  t.mock.method(Math,'random',()=>.21);
  const joins = await Promise.all([a('join'),b('join')]);
  assert.notEqual(joins[0].id,joins[1].id);
  await b('seat',0,400,{driver:joins[0].id,seat:1});
  await Promise.all([a('ready'),b('ready')]);
  const first=(await a('poll')).state, second=(await b('poll')).state;
  assert.equal(first.phase,'loading');
  assert.equal(first.goal,second.goal);
  assert.equal(first.finish,undefined);
  assert.equal(first.goal,undefined);
  assert.equal(first.origin,undefined);
  assert.notDeepEqual(first.slot,second.slot);
  assert.equal((await other('join')).state.players.length,1);
  await a('loaded',1);
  now += 370;
  const waiting=(await a('poll')).state;
  assert.equal(waiting.phase,'loading');
  assert.equal(waiting.goal,undefined);
  assert.equal(waiting.finish,undefined);
  await b('loaded',1);
  const grid=placed((await a('poll')).state);
  assert.equal(grid.startAt,now+15000);
  const otherGrid=placed((await b('poll')).state);
  assert.equal(otherGrid.startAt,grid.startAt);
  assert.deepEqual(grid.origin,otherGrid.origin);
  assert.deepEqual(grid.origin,{x:(grid.slot.x+otherGrid.slot.x)/2,y:(grid.slot.y+otherGrid.slot.y)/2});
  assert.equal(grid.goal,otherGrid.goal);
  assert.equal(grid.deadline-grid.startAt,600000);
  assert.deepEqual(grid.finish,otherGrid.finish);
  assert.deepEqual(grid.traffic,otherGrid.traffic);
  assert(Number.isInteger(grid.traffic.seed));
  assert.equal(first.traffic,undefined);
  const target=JSON.parse(fs.readFileSync(join(out,'dist/client/practice.json'),'utf8')).find((row: Goal)=>row.label===grid.goal);
  assert.deepEqual(grid.finish,{x:target.x,y:target.y,radius:30});
  assert.equal((await other('poll')).state.finish,undefined);
  now += 14999;
  const still=(await a('move',1,200,{mode:'car',...grid.slot,x:grid.finish.x,y:grid.finish.y,vx:0,vy:0,spin:0}));
  assert.equal(still.state.phase,'countdown');
  assert.deepEqual(still.state.places,[]);
  assert.equal(still.frame.cars.find(c=>c.id===still.id)?.x,grid.slot.x);
  now += 501;
  assert.equal((await a('poll')).state.origin,undefined);
  assert.equal((await a('poll')).state.phase,'running');
  assert.equal((await b('poll')).frame.cars.length,2);
  const late=(await player('CITY')('join')).state;
  assert.equal(late.slot,null);
  assert.equal(late.origin,undefined);
  assert.equal(late.goal,undefined);
  assert.equal(late.finish,undefined);
  assert.equal(late.traffic,undefined);
  assert.deepEqual((await b('poll')).state.finish,grid.finish);
  const data = fs.readFileSync(join(out,'dist/client/race-roads.bin'));
  const index = openRoads(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
  function offRoad(slot: GridSlot) {
    for(let i=0;i<32;i++) {
      const dx=Math.cos(i*Math.PI/16),dy=Math.sin(i*Math.PI/16);
      if ([28,29,30,31,32,33,34,35,36,37,38].every(d=>!index.surface(slot.x+dx*d,slot.y+dy*d,slot.height))) {
        return {...slot,x:slot.x+dx*38,y:slot.y+dy*38};
      }
    }
    throw Error('Fixture too close to an unusually large junction');
  }
  const move=(pilot: Player,pose: GridSlot | Pose,ack?: number)=>pilot('move',1,200,{mode:'car',...pose,vx:0,vy:0,spin:0,ack});
  now+=850;
  for (const [pilot,s] of [[a,grid],[b,otherGrid]] as const) {
    assert.equal((await move(pilot,s.slot)).state.recovery,undefined);
    now+=900;
    const endpoint=offRoad(s.slot);
    const {state}=await move(pilot,endpoint);
    assert(state.recovery);
    assert.equal(state.recovery.seq,1);
    assert.deepEqual(state.finish,grid.finish);
    assert.deepEqual(state.places,[]);
    const {pose}=state.recovery;
    assert(index.surface(pose.x,pose.y,pose.height));
    now+=1000;
    const stale=await move(pilot,endpoint);
    assert.equal(stale.state.recovery?.seq,1);
    const next=await move(pilot,pose,1);
    assert.deepEqual(next.state.places,[]);
    assert.equal(next.state.recovery?.seq,1);
  }
  await a('leave');
  assert.equal((await b('poll')).state.places[0].reason,'left');
  now += 21000;
  await other('poll',0,410);
  db.close();
});

test('v6 browser HTTP transport drives two independent cars on the Rust Worker',async t=>{
  const {db,env,ctx}=storage();
  let time=Date.now();
  t.mock.method(Date,'now',()=>time);
  t.mock.method(globalThis,'fetch',(path: string,init?: RequestInit)=>{
    assert.equal(path,'/api/race');
    return worker.fetch(new Request('https://test.invalid'+path,init),env,ctx);
  });
  const connect = () => {
    const socket=hostedRoom('PAIR');
    const send = (m: object)=>socket.send(JSON.stringify(m));
    let state: RaceState | undefined, id: number | undefined, frame: Frame | undefined;
    socket.onopen=()=>send({type:'join',version:1,code:'PAIR'});
    socket.onmessage=({data})=>{
      const m=JSON.parse(data);
      if(m.type==='welcome')id=m.id;
      if(m.type==='state')state=m;
      if(m.type==='frame')frame=m;
    };
    return {socket,send,get state(){return state;},get id(){return id;},get frame(){return frame;}};
  };
  const clients=[connect(),connect()];
  const wait=async (ready: (client: ReturnType<typeof connect>)=>unknown)=>{
    const stop=performance.now()+4000;
    while(!clients.every(ready)){
      assert(performance.now()<stop,'client wait expired');
      await new Promise(resolve=>setTimeout(resolve,12));
    }
  };
  try{
    await wait(c=>c.id && c.state?.phase==='lobby');
    clients.forEach((c,i)=>c.send({type:'ready',value:true,round:0,model:i+1}));
    await wait(c=>c.state?.phase==='loading');
    clients.forEach(c=>c.send({type:'loaded',round:1}));
    await wait(c=>c.state?.phase==='countdown');
    const [a,b]=clients;
    assert(a.state && b.state);
    assert.notEqual(a.id,b.id);
    assert.deepEqual(a.state.finish,b.state.finish);
    assert.equal(a.state.startAt,time+15000);
    assert.notDeepEqual(a.state.slot,b.state.slot);
    time+=15100;
    await wait(c=>c.state?.phase==='running' && c.frame?.cars.length===2);
    assert(a.frame && b.frame);
    assert.deepEqual(a.frame.cars.map(p=>p.id),b.frame.cars.map(p=>p.id));
    assert.equal(new Set(a.frame.cars.map(p=>p.id)).size,2);
  }finally{
    clients.forEach(c=>c.socket.close());
    await new Promise(resolve=>setImmediate(resolve));
    db.close();
  }
});
