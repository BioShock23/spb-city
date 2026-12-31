import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';
import { createWorld } from '../support/world.ts';
import { createBriefing, previewView } from '../../src/race/briefing.ts';
import { decodeCity } from '../../src/engine/shared/city/decode.ts';
import { tilesAlongRoad } from '../../src/engine/page/boot/startup/road-tiles.ts';
import { CITY_PALETTE } from '../../src/engine/page/ui/minimap-look.ts';
import { TILE_ROWS, TILE_COLUMNS, tileIndexAt } from '../../src/engine/shared/city/grid.ts';

test('Screen fit for both markers, label margins, correct north and visible city tiles', () => {
  const a={x:-4100,y:3780};
  for (const [w,h] of [[288,312],[358,572],[316,280],[635,372],[720,900],[1328,660]]) {
    for (const [dx,dy] of [[4780,0],[-915,0],[0,4800],[0,-4350],[3360,3310],[-2100,-3170]]) {
      const b={x:a.x+dx,y:a.y+dy};
      const {project,tiles:[l,bottom,r,t]}=previewView(a,b,w,h);
      const [x0,y0]=project(a), [x1,y1]=project(b);
      if (dx) assert.equal(Math.sign(x1-x0),Math.sign(dx));
      if (dy) assert.equal(Math.sign(y0-y1),Math.sign(dy));
      assert(Math.hypot(x1-x0,y0-y1)>100);
      for (const p of [a,b]) {
        const [x,y]=project(p);
        assert(x>=50 && x<=w-50 && y>=50 && y<=h-50);
        const tile=tileIndexAt(p.x,p.y), col=tile%TILE_COLUMNS, row=Math.floor(tile/TILE_COLUMNS);
        assert(l<=col && col<=r && bottom<=row && row<=t);
      }
    }
  }
});

test('Real city roads and pins share the canvas transform. No click, reopen after GO or stale round', () => {
  const {document,dom}=createWorld({html:'',touch:true});
  const read=(file:string)=>readFileSync(new URL('../../'+file,import.meta.url));
  const city=decodeCity(new Uint8Array(read('data/city.bin')),true);
  const roadsByTile=new Map();
  for(const road of city.roads) {
    if (road.roadClass>3 || Math.hypot(road.points[0],road.points[1])>2500) continue;
    for (const tile of tilesAlongRoad(road.points)) {
      if(!roadsByTile.has(tile)) roadsByTile.set(tile,[]);
      roadsByTile.get(tile).push(road);
    }
  }
  // Run the production painter with a real city slice, without starting WebGL.
  const source=read('src/engine/page/ui/city-map.ts').toString().split('export function paintMapTiles(')[1].split('\n}')[0];
  const paint=runInNewContext(stripTypeScriptTypes('(function ('+source+'\n})'),
    {TILE_COLUMNS,TILE_ROWS,CITY_PALETTE,roadsByTile,tileStreamingState:{city}});
  const state={round:3,phase:'countdown',startAt:22000,origin:{x:-500,y:-500},finish:{x:1400,y:700},start:'Начало',goal:'Конец'};
  let transform:number[]=[], paints=0, lines=0, streets=0;
  Object.assign(dom.HTMLCanvasElement.prototype,{getContext:()=>({
    strokeStyle:'',
    setTransform(...args:number[]){transform=args;}, fillRect(){paints++;}, beginPath(){lines=0;},
    moveTo(){},lineTo(){lines++;},closePath(){},fill(){},
    stroke(){if(this.strokeStyle!==CITY_PALETTE.water) streets+=lines;},
  })});
  const scene=createBriefing(paint);
  const section=()=>document.querySelector('.race-preview');
  scene.update({...state,origin:undefined},7000);
  assert(!section());
  scene.update(state,7000);
  const chart=section()!.querySelector('.preview-chart')!;
  Object.defineProperties(chart,{clientWidth:{value:360},clientHeight:{value:600}});
  scene.update(state,7001);
  assert(streets>100);
  assert.equal(section()!.querySelector<HTMLElement>('header b')!.textContent,'15');
  const [sx,,,sy,tx,ty]=transform;
  for (const [p,name] of [[state.origin,'from'],[state.finish,'to']] as const) {
    const pin=chart.querySelector<HTMLElement>('.'+name)!;
    assert(Math.abs(parseFloat(pin.style.left)-p.x*sx-tx)<1e-5);
    assert(Math.abs(parseFloat(pin.style.top)-p.y*sy-ty)<1e-5);
  }
  let clicked=false;
  document.body.addEventListener('click',()=>{clicked=true;});
  chart.querySelector<HTMLButtonElement>('canvas')!.click();
  assert(!clicked);
  scene.update(state,21999);
  assert.equal(paints,1);
  assert.equal(section()!.querySelector<HTMLElement>('header b')!.textContent,'1');
  scene.update(state,22000);
  assert(!section());
  scene.update(state,21995);
  assert(!section());
  scene.update({...state,startAt:45000,round:4,goal:'Другой финиш'},30000);
  assert.equal(section()!.querySelector<HTMLElement>('footer .to span')!.textContent,'Другой финиш');
  assert.equal(paints,2);
  scene.hide();
  assert(!section());
  assert.equal(chart.querySelector<HTMLCanvasElement>('canvas')!.width,1);
});
