import type { Pose, RaceState, RaceEvent } from '../../src/race/messages.ts';
interface Driver {
  id:number; send(m:RaceEvent):void; state:RaceState; pose:Pose;
  onRoad:boolean; recovery?:RaceState['recovery']; done:boolean;
}
const recoveryOf=(p:Driver)=>p.recovery!;
import '../../scripts/race-wasm.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileRoads, openRoads } from '../../race/road-index.js';
import { createRoom } from '../../race/round.js';
import { decodeCity } from '../../src/engine/shared/city/decode.ts';
import { smoothRoads } from '../../src/engine/shared/driving/road-surface.ts';

const lane = (p:number[],w=8,c=2,z?:number[]) => ({points:p,w,roadClass:c,z});
const map = [
  lane([0,0,500,0,910,0]), lane([0,24,500,24,910,24]),
  lane([40,0,40,24],5,4), lane([500,0,500,24]), lane([910,0,910,24]),
  lane([100,0,100,24],4,6), // walking path
  lane([140,0,140,24],8,1,[6,6]), // viaduct, no way up here
  lane([0,-9,120,-9]), // 1 m median
];
const roads = openRoads(compileRoads(map));
const start = {x:0,y:0,label:'A',grid:[0,1].map(y => ({x:0,y,yaw:Math.PI/2,height:.15}))};
const goal = {x:910,y:24,label:'B'};
function setup(solo=false, index=roads, point=start, end=goal) {
  let now=0;
  const room=createRoom(solo?'SOLO':'CITY',{starts:[point],goals:[end],roads:index},()=>0);
  const players=point.grid.slice(0,solo?1:2).map((_,id)=>({
    id,send(m:RaceEvent){ if (m.type==='state') this.state=m; },
  } as Driver));
  function act(p:Driver,type:string,data={}) { room.receive(p,{type,round:p.state.round,...data},now); }
  for(const p of players) room.join(p,0);
  for(const p of players) act(p,'ready',{value:true});
  for(const p of players) act(p,'loaded');
  now=players[0].state.startAt!;
  room.step(now);
  function move(p:Driver,x:number,y:number,extra={},dt=700) {
    now+=dt;
    act(p,'move',{mode:'car',x,y,height:.15,yaw:Math.PI/2,vx:20,vy:0,spin:0,...extra});
    assert(!p.state.places.some(r=>r.reason==='invalid'));
  }
  return {players,move};
}

test('Two drivers cannot skip grass, even with both endpoints on asphalt or a stale packet',()=>{
  const {players,move}=setup();
  for (const p of players) {
    move(p,18,p.id);
    move(p,18,24);
    const {seq,pose}=p.state.recovery!;
    assert.equal(seq,1);
    assert(pose.y<4 && pose.x===18 && pose.vx===0 && pose.vy===0);
    assert.equal(p.state.places.length,0);
    move(p,18,24,{ack:seq},600);
    move(p,18,24,{},400);
    assert.deepEqual(p.pose,pose);
    move(p,25,0,{ack:seq});
    assert.equal(p.pose.x,25);
    assert.equal(p.state.recovery!.seq,1);
  }
  assert.deepEqual(players[0].state.finish,players[1].state.finish);
});

test('Curb grace is cumulative and cannot be used to cross even a narrow median',()=>{
  const {players:[p],move}=setup(true);
  move(p,10,3.8);
  move(p,10,4.7);
  move(p,11,3.8);
  assert(!p.recovery && p.onRoad);
  move(p,11,-8);
  assert.equal(recoveryOf(p).seq,1);
  const q=setup(true), a=q.players[0];
  q.move(a,0,4.7);
  q.move(a,1,4.7);
  q.move(a,2,4.7);
  q.move(a,3,4.7);
  assert.equal(a.recovery!.seq,1);
});

test('Real passages, junctions and alternate routes are accepted, no single sequence of turns',()=>{
  const {players:[a,b],move}=setup();
  move(a,34,0);
  // A sparse update with a right angle through the narrow legal passage.
  move(a,50,24,{via:[[40,0,.15],[40,24,.15]]});
  for(let x=80;x<=880;x+=40) move(a,x,24);
  move(a,890,24);
  for(let x=40;x<=480;x+=40) move(b,x,0);
  move(b,500,0);
  move(b,500,24);
  for(let x=540;x<=900;x+=40) move(b,x,24);
  assert(!a.recovery && !b.recovery);
  assert.deepEqual(b.state.places.map(p=>[p.id,p.place]),[[0,1],[1,2]]);
});

test('A walkway or the shadow of a bridge is not a drivable connection. Grass inside the finish is not a finish',()=>{
  for (const x of [100,140]) {
    const {players:[p],move}=setup(true);
    for(let i=35;i<x;i+=35) move(p,i,0);
    move(p,x,0);
    move(p,x,24);
    assert(p.recovery);
  }
  const {players:[p],move}=setup(true);
  for(let x=40;x<=880;x+=40) move(p,x,0);
  move(p,887.4,4);
  move(p,888,4.7);
  assert(!p.onRoad && !p.done && !p.recovery);
  move(p,889,3.8);
  assert.equal(p.state.places[0].place,1);
});

test('Both decks of the real Palace Bridge follow the smoothed vehicle surface, with no ground-level shortcut',()=>{
  const city=decodeCity(new Uint8Array(readFileSync(new URL('../../data/city.bin',import.meta.url))),true);
  smoothRoads(city.roads);
  const decks=city.roads.filter(r=>city.names[r.nameIndex-1]==='Дворцовый мост' && r.roadClass<=4 && r.z && r.points.length>20);
  assert.equal(decks.length,2);
  const index=openRoads(compileRoads(decks));
  for (const {points:p,z} of decks) {
    assert(z);
    const from = {x:p[0],y:p[1],height:z[0]+.15,yaw:0};
    const {players:[pilot],move}=setup(true,index,{...from,label:'A',grid:[from]},{x:from.x+1600,y:from.y,label:'B'});
    for (let k=1;k<z.length;k++) {
      const n=Math.ceil(Math.hypot(p[2*k]-p[2*k-2],p[2*k+1]-p[2*k-1])/25);
      for(let j=1;j<=n;j++) {
        const f=j/n, interpolate=(a:number,b:number)=>a+(b-a)*f;
        const x=interpolate(p[2*k-2],p[2*k]),y=interpolate(p[2*k-1],p[2*k+1]);
        const height=interpolate(z[k-1],z[k])+.15;
        move(pilot,x,y,{height});
        assert(!pilot.recovery && pilot.onRoad);
        if (height>4) assert(!index.surface(x,y,.15));
      }
    }
  }
});
