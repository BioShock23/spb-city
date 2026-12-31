import type { PlayerCar } from '../../src/engine/page/player/car-drive.ts';
import '../../scripts/race-wasm.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCourses, drawCourse, CAPACITY } from '../../race/course.ts';
import { createGrid } from '../../src/engine/page/race/grid.ts';
import { race, gridJump, blockedHotkey, allowMotion, raceUrl, roomCode } from '../../src/engine/page/race/mode.ts';
import { createCarPlacement } from '../../src/engine/page/player/car-drive/car-placement.ts';
import { registerHooks } from 'node:module';
// Keep page-context real without starting the rest of the client.
const stub=registerHooks({load(url,ctx,next) {
  return url.endsWith('/src/game.ts') ? {format:'module',shortCircuit:true,source:'export const hooks={allows:()=>true}'} : next(url,ctx);
}});
const context=await import('../../src/engine/page/boot/page-context.ts');
stub.deregister();
import { chooseServer } from '../../src/net/address.ts';

test('Actual city catalogue contains distinct named, connected crossings and separated ground-level grids', () => {
  const catalog = loadCourses();
  const { starts, goals, connected } = catalog;
  assert(connected > 50000 && goals.length > 2000 && starts.length > 1000);
  assert.equal(new Set(goals.map(g => g.label)).size, goals.length);
  for (const goal of goals) assert(catalog.roads.surface(goal.x,goal.y,.15));
  for (const goal of goals) assert.match(goal.label, /.+ × .+/u);
  for (const start of starts) {
    assert.equal(start.grid.length, CAPACITY);
    for (const p of start.grid) assert(catalog.roads.surface(p.x,p.y,p.height));
    let valid = 0;
    for (const g of goals) {
      const d = Math.hypot(start.x-g.x, start.y-g.y);
      if (d >= 900 && d <= 4800 && ++valid >= 2) break;
    }
    assert.equal(valid, 2);
    for (const a of start.grid) {
      assert.equal(a.height,.15);
      for (const b of start.grid) if (a !== b) {
        assert(Math.hypot(a.x-b.x,a.y-b.y) >= 2.89);
        assert.equal(a.yaw,b.yaw);
      }
    }
  }
  const course = drawCourse(catalog, undefined, () => .22);
  const next = drawCourse(catalog, course, () => .22);
  assert.notEqual(course.start.label,next.start.label);
  assert.notEqual(course.goal.label,next.goal.label);
});

test('URL options cannot override the grid or revive free-roam transport in a race', () => {
  globalThis.location = {search:'?race=NEVA&at=3,7&m=boat&fl=1&car=0&n=walk&b=1'} as Location;
  race.enabled = true;
  context.readPageContext();
  assert.equal(context.resumeState,null);
  assert.equal(String(context.urlParams),'race=NEVA');
  assert.equal(roomCode('?race=NEVA'),'NEVA');
  assert.equal(roomCode('?battle&race=NEVA'),null);
  const normal = 'http://localhost:5214/?server=';
  assert.equal(raceUrl(raceUrl(normal,'NEVA'),null),normal);
  assert.equal(chooseServer(new URL(normal)),'');
  assert.equal(chooseServer(new URL('http://localhost/')),'ws://localhost:5190/play');
  race.enabled = false;
  context.readPageContext();
  assert.equal(context.urlParams.get('m'),'boat');
});

test('Car-only grid seals exits, invalid jumps, back-to-road and countdown inputs, free roam unaffected', () => {
  const s = {x: 400, y: 210, yaw: .82, height:.15};
  const car = {carState:{},on:false} as PlayerCar, game = {player:{},cars:[],still:[],ground:()=>.15};
  let refreshed = 0, jumps = 0, reports:boolean[] = [], pending!:()=>void;
  const placement:Parameters<typeof createGrid>[0]['placement'] = {playerMode:'intro',pressedKeys:{KeyW:true}};
  const driver = createCarPlacement({
    game, car, driving:{}, findSpawnSpot:()=>[15,16,.5,.15],
    view:{syncPlayerToCar() {}},sound:{update(){}},cockpit:{setVisible(){}},
  } as unknown as Parameters<typeof createCarPlacement>[0]);
  const put = createGrid({
    enter() {}, settled:()=>true, refresh:()=>refreshed++, placement,frame(cb){cb();},
    vehicle:{prep:()=>true,grid:(key,spot)=>key===gridJump && driver.grid(spot,()=>true)},
    jump(x,y,callback,key){assert.equal(key,gridJump); jumps++; pending = callback;},
  });
  race.enabled = true;
  const report = (blocked:boolean)=>reports.push(blocked);
  put(Symbol(),s,report,()=>true);
  assert.equal(jumps,0);
  put(gridJump,s,report,()=>true);
  pending();
  assert.equal(car.on,true);
  assert.equal(placement.playerMode,'car');
  assert.deepEqual(placement.pressedKeys,{});
  assert.equal(refreshed,1);
  assert.deepEqual(reports,[false]);
  assert.equal(allowMotion('car'),false);
  race.driving = true;
  assert.equal(allowMotion('car'),true);
  for (const mode of ['walk','tram','top','roof','fly','boat','sub']) assert.equal(allowMotion(mode),false);
  for (const key of ['KeyM','KeyZ','KeyG','KeyK','KeyB','KeyF','Enter','Slash','Backspace']) assert(blockedHotkey(key));
  for (const key of ['KeyW','KeyS','KeyA','KeyD','ArrowUp','Space','KeyL']) assert(!blockedHotkey(key));
  driver.drop(); driver.leave();
  assert.equal(driver.returnToRoad(),false);
  assert.deepEqual([car.on,car.carState.x,car.carState.y,car.carState.a],[true,400,210,.82]);
  race.enabled = false;
  assert.equal(allowMotion('walk'),true);
  driver.leave();
  assert.equal(car.on,false);
  assert.equal(game.still.length,1);
});

test('Obstructed or stale start never unlocks the vehicle', () => {
  race.enabled = true;
  race.driving = true;
  const reports:boolean[] = [];
  let active = true, done!:()=>void;
  const stage = createGrid({placement:{playerMode:'intro',pressedKeys:{}},frame(cb){cb();},refresh(){},
    enter() {}, settled:()=>true, vehicle:{prep:()=>true,grid:()=>false},
    jump(x,y,cb) { done = cb; },
  });
  stage(gridJump,{x:1,y:2,yaw:0,height:.15}, result=>reports.push(result),()=>active);
  done();
  assert.deepEqual(reports,[true]);
  assert.equal(race.driving,false);
  active = false;
  done();
  assert.deepEqual(reports,[true]);
});
