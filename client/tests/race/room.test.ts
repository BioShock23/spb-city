import type { TestContext } from 'node:test';
import type { Duplex } from 'node:stream';
import type { Catalog } from '../../race/course.js';
import type { RaceState, RaceEvent, RaceSocket } from '../../src/race/messages.ts';
import type { ClientOptions } from '../../src/race/client.ts';
import type { GridSlot } from '../../src/engine/page/race/mode.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { duplexPair } from 'node:stream';
import { WebSocket } from 'ws';
import { compileRoads, openRoads } from '../../race/road-index.js';
import { loadCourses } from '../../race/course.js';
import { createHub } from '../../race/rooms.js';
import { createServer } from 'node:http';
import { attachRace } from '../../race/server.js';
import { raceClient } from '../../src/race/client.ts';
import { race } from '../../src/engine/page/race/mode.ts';

const flush = () => new Promise(resolve => setImmediate(resolve));
const grid = (x:number) => Array.from({length: 6}, (_, i) => ({x, y: i * 4, height: .15, yaw: Math.PI / 2}));
const courses = {
  roads: openRoads(compileRoads([{points:[-150,0,1800,0],w:160,roadClass:1}])),
  starts: [0, 100].map(x => ({x,y:0,grid:grid(x),label:'Старт ' + x})),
  goals: [1100, 1500].map(x => ({x,y:0,label:'Финиш ' + x})),
};
const move = (x:number, y = 0) => ({ type: 'move', mode: 'car', x, y, height: .15, yaw: 1.57, vx: 40, vy: 0, spin: 0 });

function setup(t:TestContext, catalog:Catalog=courses) {
  let time = 0;
  const now = () => time;
  const hub = createHub(catalog, { now, random: () => 0 });
  const app = createServer();
  attachRace(app,hub);
  const clients:WebSocket[] = [], streams:Duplex[] = [];
  t.after(() => { for (const ws of clients) ws.terminate(); for (const stream of streams) stream.destroy(); });
  function connect() {
    // Real Upgrade and masked WebSocket frames, entirely in memory. No listen().
    const socket = new WebSocket('ws://localhost/race', { createConnection() {
      const [client, server] = duplexPair();
      // In-memory streams have no TCP FIN propagation.
      streams.push(server,client);
      server.on('close', () => client.destroy());
      client.on('close', () => server.destroy());
      app.emit('connection', server);
      return client;
    } });
    clients.push(socket);
    return socket;
  }
  async function join(code = 'NEVA') {
    const ws = connect();
    const events:RaceEvent[] = [];
    ws.on('message', data => events.push(JSON.parse(data.toString())));
    const state = () => events.findLast(m => m.type === 'state')!;
    async function send(m:object) {
      ws.send(JSON.stringify({ round: state()?.round, ...m }));
      await flush();
    }
    await once(ws,'open');
    await send({type:'join',version:1,code});
    return {
      ws, state, events, send, ready: () => send({type:'ready',value:true}),
      load: () => send({type:'loaded'}), close: async () => { ws.terminate(); await flush(); await flush(); },
    };
  }
  async function step(dt:number) {
    // Simulate ordinary client heartbeats on a long virtual time jump.
    if (dt>10000) {
      time+=8000; dt-=8000;
      for (const ws of clients) if(ws.readyState===1) ws.send(JSON.stringify({type:'ping',sent:time}));
      await flush();
    }
    time += dt; hub.step(); await flush();
  }
  async function pair() {
    const a = await join(), b = await join();
    await a.ready(); await b.ready(); await a.load(); await b.load();
    return [a,b];
  }
  return { join, step, pair, now, connect };
}

test('Two synchronized grids, unrelated lobby, late arrival and countdown barrier', async t => {
  const { join, step } = setup(t);
  const a = await join(), other = await join('LITE'), b = await join();
  assert.equal(other.state().players.length,1);
  await b.send({type:'seat',driver:1,seat:1});
  assert(!b.state().players.some(p=>'driver' in p || 'seat' in p));
  await a.ready();
  assert.equal(a.state().phase,'lobby');
  await b.ready();
  assert.equal(a.state().phase,'loading');
  assert.equal(a.state().goal,b.state().goal);
  assert.equal(a.state().finish,undefined);
  assert.equal(a.state().traffic,undefined);
  assert.equal(b.state().goal,undefined);
  assert.equal(a.state().origin,undefined);
  assert.notDeepEqual(a.state().slot,b.state().slot);
  await a.load(); await step(500);
  assert.equal(b.state().phase,'loading');
  await b.load();
  assert.equal(a.state().startAt,b.state().startAt);
  assert.equal(a.state().startAt,15500);
  assert.equal(a.state().deadline!-a.state().startAt!,600000);
  assert.deepEqual(a.state().origin,{x:0,y:2});
  assert.deepEqual(a.state().origin,b.state().origin);
  assert.equal(a.state().goal,'Финиш 1100');
  assert.deepEqual(a.state().finish,{x:1100,y:0,radius:30});
  assert.deepEqual(a.state().finish,b.state().finish);
  assert.deepEqual(a.state().traffic,b.state().traffic);
  assert(Number.isInteger(a.state().traffic!.seed));
  assert.equal(other.state().finish,undefined);
  await a.send(move(1100)); // Pre-start teleport cannot finish.
  await step(14999);
  assert.equal(a.state().phase,'countdown');
  const late = await join();
  assert(!late.state().slot && !late.state().goal && !late.state().finish);
  assert.equal(late.state().traffic,undefined);
  assert.equal(late.state().origin,undefined);
  await late.ready(); await step(1);
  assert.equal(a.state().phase,'running');
  assert.equal(a.state().origin,undefined);
  assert.deepEqual(a.state().places,[]);
  assert.equal(other.state().phase,'lobby');
  assert(!late.events.some(m => m.type === 'frame'));
  assert.equal(a.events.findLast(m => m.type === 'frame')!.cars.length,2);
  assert.equal(a.events.findLast(m => m.type === 'frame')!.cars[0].x,0);
});

test('Finish based on accepted poses, elapsed time, no checkpoints, replay and stale frames', async t => {
  const { pair, step } = setup(t);
  const [a,b] = await pair();
  await step(15000);
  for (let i=1;i<=27;i++) {
    await step(1000);
    await b.send(move(i * 40, 4));
    await a.send(move(i * 40, 34 * Math.sin(i / 18)));
  }
  assert.equal(b.state().places[0].ms,27000);
  assert.equal(b.state().finish,undefined);
  assert.equal(a.state().finish!.x,1100);
  assert.equal(a.state().places.length,1);
  await b.send(move(1100,4)); await step(800); await a.send(move(1100, 0));
  assert.equal(a.state().phase,'results');
  assert.equal(a.state().finish,undefined);
  assert.deepEqual(a.state().places.map(p => [p.id,p.place,p.ms]),[[2,1,27000],[1,2,27800]]);
  await a.ready(); await b.ready();
  assert.equal(a.state().round,2);
  assert.equal(a.state().goal,undefined);
  await a.send({type:'loaded',round:1}); await b.load();
  assert.equal(a.state().phase,'loading');
  await a.load();
  assert.equal(a.state().goal,'Финиш 1500');
  assert.deepEqual(a.state().origin,{x:100,y:2});
  await step(15000);
  assert.deepEqual(b.state().finish,{x:1500,y:0,radius:30});
  await a.send({...move(1500),round:1});
  assert.deepEqual(a.state().places,[]);
});

test('Disconnect removes the former grid and restarts lobby, no forced victory or idle room', async t => {
  const { pair, join, step } = setup(t);
  const [a,b] = await pair();
  await a.close();
  assert.equal(b.state().phase,'lobby');
  assert.equal(b.state().finish,undefined);
  const c = await join();
  await b.ready(); await c.ready(); await b.load(); await c.load(); await step(15000);
  await c.close();
  assert.equal(b.state().places[0].reason,'left');
  await b.send(move(1500));
  assert.equal(b.state().phase,'results');
  assert.equal(b.state().places[1].reason,'invalid');
  await b.close();
  assert.equal((await join()).state().round,0);
});

test('Blocked start, transport spoofing and speed bursts are rejected', async t => {
  const { join, step } = setup(t);
  const a = await join(), b = await join();
  await a.ready(); await b.ready();
  await a.send({type:'loaded',blocked:true});
  assert.equal(b.state().phase,'lobby');
  await a.ready(); await b.ready(); await a.load(); await b.load();
  await step(15000);
  await a.send({...move(100),mode:'fly'});
  await b.send(move(105,4)); await b.send(move(110,4));
  assert.deepEqual(a.state().places.map(p=>p.reason),['invalid','invalid']);
});

test('Game client learns server time, waits for local loading, draws rivals and removes disconnected cars', async t => {
  const { connect, join, now, step } = setup(t);
  const player = { mode: 'car', playerCar:{on:true,carState:{x:0,y:0,g:.15,a:0,speed:0,sideSpeed:0,w:0}}, still:[] };
  let report!:(blocked:boolean)=>void, state!:RaceState;
  const ws = connect();
  const client = raceClient({ socket:ws as unknown as RaceSocket, code:'NEVA', game:player as unknown as ClientOptions['game'], now:() => now()+33000,
    stage: (_,loaded) => { report = loaded; },
    view: { notice(){}, state: m => {state=m;}, time() {}, offline() {} },
  });
  await once(ws,'open'); await flush();
  const b = await join();
  client.ready(true); await flush(); await b.ready(); await b.load();
  assert.equal(state.phase,'loading');
  report(false); await flush(); await step(14999); client.step();
  assert.equal(race.driving,false);
  assert.equal(player.still.length,1);
  await step(1); client.step(); await flush();
  assert.equal(race.driving,true);
  assert.equal(race.traffic!.pilots.length,2);
  assert.equal(race.traffic!.elapsed(),4);
  await b.close(); await step(100); client.step();
  assert.equal(player.still.length,0);
  const disconnected = once(ws,'close');
  ws.terminate(); await disconnected;
  assert.equal(race.traffic,null);
  assert.equal(race.driving,false);
});

test('Live car client rolls back once, pauses, acknowledges and retains the round traffic', async t => {
  const { connect, join, now, step } = setup(t,{...courses,
    roads:openRoads(compileRoads([{points:[-150,0,1800,0],w:9.99,roadClass:1}]))});
  const D={x:0,y:0,g:.15,a:Math.PI/2,speed:0,sideSpeed:0,w:0};
  let resets=0, state!:RaceState;
  const game={mode:'car',still:[],playerCar:{on:true,carState:D,recover(key:symbol,p:GridSlot){
    Object.assign(D,{x:p.x,y:p.y,g:p.height,a:p.yaw,speed:0});
    resets++;
  }}};
  const socket=connect();
  const client=raceClient({socket:socket as unknown as RaceSocket,code:'NEVA',game:game as unknown as ClientOptions['game'],now,stage:(_,loaded)=>loaded(false),
    view:{notice(){},state:m=>{state=m;},time(){},offline(){}}});
  await once(socket,'open'); await flush();
  const peer=await join();
  client.ready(true); await flush(); await peer.ready(); await flush(); await peer.load();
  await step(15000); client.step(); await flush();
  const flow=race.traffic;
  D.y=12; D.speed=33;
  await step(400); client.step(); await flush();
  assert.equal(resets,1);
  assert(D.y<5 && D.speed===0 && state.recovery!.seq===1);
  assert.equal(peer.state().recovery,undefined);
  await step(750); client.step();
  assert(!race.driving);
  await step(50); client.step(); await flush();
  assert(race.driving);
  D.x+=3;
  await step(150); client.step(); await flush(); await step(60);
  assert.equal(resets,1);
  assert.equal(race.traffic,flow);
  const own=peer.events.findLast(e=>e.type==='frame')!.cars.find(c=>c.id!==2)!;
  assert.equal(own.x,3);
  assert.equal(own.y,D.y);
});

test('Two actual /race clients get the same city goal, return independently and resume after a cut',async t=>{
  const catalog=loadCourses();
  const {pair,step}=setup(t,catalog);
  const clients=await pair();
  const [a,b]=clients;
  assert.equal(a.state().startAt,b.state().startAt);
  assert.deepEqual(a.state().finish,b.state().finish);
  assert.deepEqual(a.state().traffic,b.state().traffic);
  assert.notDeepEqual(a.state().slot,b.state().slot);
  await step(15800);
  for (const pilot of clients) {
    const {x,y,height}=pilot.state().slot!;
    assert(catalog.roads.surface(x,y,height));
    for (let i=0;i<32;i++) {
      const dx=Math.cos(i*Math.PI/16),dy=Math.sin(i*Math.PI/16);
      if ([28,29,30,31,32,33,34,35,36,37,38].every(d=>!catalog.roads.surface(x+dx*d,y+dy*d,height))) {
        await pilot.send(move(x+dx*38,y+dy*38));
        break;
      }
    }
    const {pose,seq}=pilot.state().recovery!;
    assert.equal(seq,1);
    assert(catalog.roads.surface(pose.x,pose.y,pose.height));
    assert.deepEqual(pilot.state().places,[]);
    if (pilot===a) assert.equal(b.state().recovery,undefined);
  }
  await step(1000);
  for (const pilot of clients) {
    const {pose,seq}=pilot.state().recovery!;
    await pilot.send({...move(pose.x+.15*Math.sin(pose.yaw),pose.y+.15*Math.cos(pose.yaw)),ack:seq});
  }
  await step(70);
  const frame=(client:typeof a)=>client.events.findLast(e=>e.type==='frame')!;
  assert.equal(frame(a).cars.length,2);
  assert.deepEqual(frame(a),frame(b));
  for (const [i,client] of clients.entries()) {
    const {pose}=client.state().recovery!;
    const remote=frame(a).cars[i];
    assert(Math.abs(Math.hypot(pose.x-remote.x,pose.y-remote.y)-.15)<1e-6);
  }
});
