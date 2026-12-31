import test from 'node:test';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';
import { blockedHotkey } from '../../src/engine/page/race/mode.ts';
import assert from 'node:assert/strict';
import { createWorld } from '../support/world.ts';
import { createRaceMap, localView } from '../../src/race/map.ts';
const near = (a:number,b:number) => assert(Math.abs(a-b) < 1e-6);
const world = () => createWorld({html:'<canvas id="mini"></canvas><button id="bmap"></button><p id="mhint"></p><canvas id="mapc"></canvas>'});

test('Local view is always centred, north-up and too small to reveal a route', () => {
  const car = {x:-13980,y:15105};
  for (const size of [94,120,150,218,436]) {
    const area = localView(car,size);
    assert.deepEqual(area.project(car),[size/2,size/2]);
    for (const [dx,dy] of [[0,900],[-900,0],[635,-640],[4500,-4800]]) {
      const pair = area.project({x:car.x+dx,y:car.y+dy});
      assert(pair.some(t=>t<0 || t>size));
    }
    const [east,north]=area.project({x:car.x+210,y:car.y+210});
    near(east,size);
    near(north,0);
  }
});

test('Car moves over cached city tiles, markers agree with backdrop, map clears when a round ends', () => {
  const {document,dom} = world();
  const canvas = document.querySelector<HTMLCanvasElement>('#mini')!;
  Object.defineProperty(canvas,'clientWidth',{value:185});
  const car = {x:900,y:-1250,a:0}, goal = {x:1050,y:-1130,radius:30};
  let paints = 0, back:number[]=[], transform:number[]=[],point:number[]=[],flag:number[]|null=[];
  let blit!:[HTMLCanvasElement,number,number,number,number];
  let angle=0,tip:number[]=[];
  const ctx = {
    fillStyle:'', rotate(a:number){ angle=a; }, scale(){}, closePath(){}, lineTo(){},
    moveTo(x:number,y:number){ tip=[x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle)]; },
    beginPath(){}, arc(){}, stroke(){}, save(){}, restore(){}, fillRect(){},
    setTransform(...args:number[]){ transform=args; },
    drawImage(...args:typeof blit){ blit=args; },
    fill(){
      if (this.fillStyle === '#009bff') point=transform.slice(4);
      if (this.fillStyle === '#c4ff7d') flag=transform.slice(4);
    },
  };
  Object.assign(dom.HTMLCanvasElement.prototype,{getContext:()=>ctx});
  const paint = () => { paints++; back=transform; };
  const map = createRaceMap({playerCar:{on:true,carState:car}});
  map.show(goal,1);
  map.mini(paint);
  assert.equal(Reflect.get(map,'fit'),undefined);
  assert.equal(canvas.onclick,null);
  for (const [a,x,y] of [[0,0,-11],[Math.PI/2,11,0],[Math.PI,0,11],[-Math.PI/2,-11,0]]) {
    car.a=a;
    map.mini(paint);
    near(tip[0],x);
    near(tip[1],y);
  }
  car.a=0;
  map.tick(performance.now()+55);
  near(tip[0],0);
  near(tip[1],-11);
  const old=point, oldFlag=flag;
  car.x+=42;
  car.y+=54;
  map.mini(paint);
  assert.deepEqual(point,old);
  assert.notDeepEqual(flag,oldFlag);
  assert.equal(paints,1);
  for (const [p,[x,y]] of [[car,point],[goal,flag]] as const) {
    const [image,left,top,width,height] = blit;
    near(x,left+(p.x*back[0]+back[4])*width/image.width);
    near(y,top+(p.y*back[3]+back[5])*height/image.height);
  }
  map.show(null);
  map.tick(performance.now()+110);
  assert.equal(canvas.width,1);
  assert(!map.active);
  map.mini(paint);
  assert.equal(paints,1);
  flag=null;
  map.show({...goal,x:2300},2);
  map.mini(paint);
  assert.equal(flag,null);
  assert.equal(paints,2);
  dispatchEvent(new Event('pagehide'));
  assert(!map.active);
  assert(!document.body.classList.contains('race-mapped'));
});

// Exercise the entry guards without booting unrelated renderer dependencies.
test('Race intercepts M and bypasses the zoom, pan and full map entry points',()=>{
  const read = (name:string)=>stripTypeScriptTypes(readFileSync(new URL('../../src/engine/page/ui/'+name+'.ts', import.meta.url),'utf8'));
  function entry(name:string,fn:string,enabled:boolean) {
    const source=read(name).split('export function '+fn+'(')[1].split('\n}')[0];
    return runInNewContext('(function ('+source+'\n})',{race:{enabled},blockedHotkey});
  }
  let stopped=false;
  const key={code:'KeyM',preventDefault(){stopped=true;}};
  assert(entry('controls/hotkey-actions','pressHotkey',true)(key));
  assert(stopped);
  assert.equal(entry('city-map','toggleCityMap',true)(true),undefined);
  assert.equal(entry('city-map','drawCityMap',true)(),undefined);
  assert.match(read('controls'),/if \(!race.enabled\) setupMapGestures\(\)/);
  assert.match(read('controls/menu-buttons'),/if \(!race.enabled\) queryElement\('#mini'\).onclick/);
});
