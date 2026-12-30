import test from 'node:test';
import assert from 'node:assert/strict';
import type { City } from '../../src/engine/shared/city/decode.ts';
import type { Road } from '../../src/engine/shared/city/decode/roads-and-water.ts';
import { followRoad, roadSurface, smoothRoads } from '../../src/engine/shared/driving/road-surface.ts';
import { vehicles } from '../../src/engine/shared/driving/vehicles.ts';

/** дорога, у которой тест сам задал высоты */
type SlopedRoad = Road & {z: Float32Array};

const close = (actual: number | null | undefined, expected: number) => assert.ok(Math.abs(actual!-expected) < 1e-5, `${actual} vs ${expected}`);
const road = (p: number[],z: number[] | null,flags={}) => ({points: p, z, roadClass:1, w:11, ...flags}) as unknown as SlopedRoad;
type TestCar = Parameters<typeof followRoad>[0];
const land = () => false, river = () => true;
const sample = (...R: Road[]) => roadSurface({roads: R,names:[]} as unknown as City);

test('irregular chainage, source quantisation, shared nodes and distinct decks', () => {
  const ramp = road([0,0, 1,0, 8,0, 28,0], [1,1.2,1.4,2.4]);
  const exit = road([8,0, 8,10], [1.4,1]);
  const high = road([28,0, 29,0], [8,8]);
  const flat = road([40,0, 50,0], null);
  const foot = road([28,0, 40,0], [2.4,.2]);
  const arch = road([1,1, 10,1, 19,1], [1,1.8,1], {isBridge:true});
  const custom = road([3,5, 6,5, 9,5], [2,3,2], {own:true});
  smoothRoads([ramp,exit,high,flat,foot,arch,custom]);
  assert.deepEqual(ramp.points,[0,0, 1,0, 8,0, 28,0]);
  close(ramp.z[1],1.1);
  close(ramp.z[2],exit.z[0]);
  close(ramp.z.at(-1),2.4);
  close(high.z[0],8);
  close(foot.z[1],0);
  assert.equal(flat.z,null);
  close(arch.z[1],1.7);
  assert.deepEqual(custom.z,[2,3,2]);
  const linear = road([0,0, 1,0, 16,0], [1,1.05,1.8]);
  smoothRoads([linear]);
  close(linear.z[1],1.05);
});

test('wide bridge samples the nearest segment across grid and tile boundaries', () => {
  const deck = road([490,490, 496,496, 500,500, 504,504, 510,510], [0,.45,.75,.45,0],
    {w:15,isBridge:true,isOverWater:true});
  const ground = sample(deck);
  let g = .15;
  for (let x=490; x<=510; x+=.25) {
    const h = ground(x,x,g,river);
    assert.ok(h !== null && Math.abs(h-g)<.03, `step at ${x}`);
    if (x===500) close(h,.9);
    g = h;
  }
  // Tyre offset crosses the tile border before the centreline.
  close(ground(499,501,.9,river),.9);
  assert.equal(ground(490,510,.9,river),null);
  assert.equal(ground(490,510,.9,land),.15);
});

test('a higher deck, an endpoint and an open drawbridge cannot supply phantom support', () => {
  const low = road([0,-15, 0,15], [2,2], {isBridge:true});
  const high = road([-20,0, 20,0], [8,8], {isBridge:true,nameIndex:1});
  const ground = roadSurface({roads:[low,high],names:['Дворцовый мост']} as unknown as City);
  close(ground(0,0,2.15,river),2.15);
  close(ground(0,0,8.15,river),8.15);
  assert.equal(ground(0,0,.15,river),null);
  assert.equal(ground(23,0,8.15,river),null);
  const open = {startBank:[-20,0],endBank:[20,0],bridgeLength:40,leafStart:15,leafEnd:25};
  assert.equal(ground(0,0,8.15,river,open),null);
  close(ground(9,0,8.15,river,open),8.15);
});

test('the tyre plane reproduces uphill, downhill and sideways inclines at all wheelbases', () => {
  const plane = (x: number,y: number) => 4 + .06*y - .03*x;
  for (const profile of vehicles) {
    for (const a of [0,Math.PI/2,Math.PI,4.2]) {
      const car = {x:1,y:2,a,g:4} as TestCar;
      followRoad(car,profile,plane);
      close(car.g,plane(1,2));
      close(Math.tan(car.slopePitch),.06*Math.cos(a)-.03*Math.sin(a));
      close(Math.tan(car.slopeRoll),-.03*Math.cos(a)-.06*Math.sin(a));
      const held = {...car};
      followRoad(car,profile,()=>null);
      assert.deepEqual(car,held);
    }
    const car = {x:0,y:0,a:0,g:4} as TestCar;
    followRoad(car,profile,(x: number,y: number)=>x>0 && y>0 ? 4.65 : 4);
    close(car.g,4);
    close(car.slopePitch,0);
    close(car.slopeRoll,0);
  }
});
