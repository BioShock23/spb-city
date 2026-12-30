import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Road} from '../../src/engine/shared/city/decode/roads-and-water.ts';
import type {RoadLayer,TramTrack} from '../../src/engine/shared/driving/road-render.ts';
import {roadStrips} from '../../src/engine/shared/driving/road-strips.ts';
import {roadLines} from '../../src/engine/shared/driving/road-lines.ts';
import {createRoadRenderer} from '../../src/engine/shared/driving/road-render.ts';

interface StreetPlan {start?: number; end?: number; z?: number[]; dir?: number; change?: boolean}
/** полоска краски: какая дорога, от и до, поперёк и высоты концов */
interface PaintedStripe {i: number; x: number; end: number; y: number; h: number; z: number}

const renderer=createRoadRenderer(()=>{},roadLines(),roadStrips());
function street(i: number,y: number,center: string | null='double',options: StreetPlan={}) {
  const {start=0,end=48,z,dir=0,change=false}=options;
  const lines=change ? {f:[3]} : dir ? {approach:true,innerEdge:true} : {center};
  const n=dir || center==='noPassing' ? 2 : 4;
  return {index: i,points:[start,y,end,y],z,w:n*3.5,laneCount:n,
    rules:{direction:dir,forward:dir<0 ? 0 : dir ? n : n/2,
      backward:dir<0 ? n : dir ? 0 : n/2,lines,nodes:[]}} as unknown as Road;
}
function render(roads: Road[],tracks: TramTrack[]=[],kind='solid') {
  const result: PaintedStripe[]=[];
  renderer.tile({roads,tracks,crossings:[],junction:()=>false,blocked:()=>true,emit(){},
    paint(q: number[][],road: Road,type?: string) {
      if (type!==kind) return;
      assert.ok(q.flat().every(Number.isFinite));
      const [[a,b,h],[x,y,z],[u,v]]=q;
      assert.ok((x-a)*(v-b)>(y-b)*(u-a));
      result.push({i:road.index,x:a,end:x,y:(b+v)/2,h,z});
    }});
  return result;
}
const span=(parts: PaintedStripe[])=>parts.reduce((sum: number,p)=>sum+Math.abs(p.end-p.x),0);

test('one deliberate double survives coincident reversed ways, also at a tile seam',()=>{
  const a=street(2,0),b=street(4,.3,'double',{start:60,end:12});
  const q=render([a,b]);
  assert.deepEqual(q,render([b,a]));
  assert.equal(span(q),120);
  assert.equal(span(q.filter(p=>p.i===2)),96);
  assert.ok(q.filter(p=>p.i===4).every(p=>p.end>=48));
  assert.deepEqual([...new Set(q.filter(p=>p.i===2).map(p=>p.y))],[-.17,.17]);
  const duplicate=street(8,.8);
  for (const tile of [-1,0,1]) {
    const own=(p: PaintedStripe)=>Math.floor((p.x-20)/500)===tile;
    assert.deepEqual(render([duplicate,a]).filter(own),render([a]).filter(own));
  }
});

test('opposing edges survive a seam, but coincident and same-direction copies do not',()=>{
  const a=street(1,0,null,{dir:1}), b=street(2,7,null,{dir:-1});
  assert.equal(span(render([a,b])),96);
  assert.equal(span(render([a,b,street(3,0,null,{dir:1})])),96);
  assert.equal(span(render([a,street(4,6.6,null,{dir:-1})])),48);
  assert.equal(span(render([a,street(5,11,null,{dir:-1})])),96);
});

test('explicit change divider takes priority over an inferred double on the same deck',()=>{
  const marked=street(5,0,null,{dir:1,change:true});
  const q=render([marked,street(1,.15),street(3,0,'double',{z:[5,5]})]);
  assert.equal(span(q.filter(p=>p.i===5)),48);
  assert.equal(span(q.filter(p=>p.i===3)),96);
  assert.equal(span(q.filter(p=>p.i===1)),0);
  assert.deepEqual(marked.rules!.lines!.f,[3]);
});

test('clip only the occupied part of a crossing, both halves of a double together',()=>{
  const a=street(1,0), tracks: TramTrack[]=[[[24,-30,24,30],null]];
  const q=render([a],tracks);
  assert.ok(q.every(p=>p.end<=21.71 || p.x>=26.29));
  assert.ok(Math.abs(span(q)-86.8)<.001);
  assert.equal(span(render([a],[[tracks[0][0],[5,5]]])),96);
  const ramp=street(2,0,'double',{z:[0,4]});
  const deck=render([ramp],[[[0,0,48,0],null]]);
  assert.ok(deck.every(p=>p.h>=.7999));
  assert.ok(Math.abs(span(deck)-76.8)<.01);
});

test('rails, tram median and custom dashed paint use the same cuts, independent of track order',()=>{
  const a=street(1,0),one: TramTrack[]=[[[0,0,48,0],null]];
  assert.equal(render([a],one).length,0);
  const rails: TramTrack[]=[[[0,-2.6,48,-2.6],null],[[48,2.6,0,2.6],null]];
  assert.equal(render([a],rails).length,0);
  assert.equal(render([a],rails.toReversed()).length,0);
  assert.equal(span(render([a],rails.slice(0,1))),96);
  const edge=street(2,0,null,{dir:1});
  assert.equal(render([edge],one,'dash').length,0);
  assert.equal(span(render([edge],one)),48);
  assert.equal(span(render([a],[[[10,0,27,0],null]])),60.8);
});
