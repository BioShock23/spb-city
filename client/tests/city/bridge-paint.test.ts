import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Road} from '../../src/engine/shared/city/decode/roads-and-water.ts';
import {roadStrips} from '../../src/engine/shared/driving/road-strips.ts';

interface PaintPlan {
  from: number;
  to: number;
  y?: number;
  h?: number;
  z?: number;
  kind?: string;
  road?: Road;
  nearby?: boolean;
}

// A synthetic paired deck with a movable middle and 7 m of painted
// runout. The profile way goes in the opposite direction to the model.
function fixture() {
  const plan=roadStrips();
  const source={i:1,points:[100,0,50,0,0,0],z:[1,6,0],rules:{lines:{}}} as unknown as Road;
  const peer={i:2,rules:{lines:{}}} as unknown as Road;
  plan.prepareDeck({a:[0,0],b:[100,0],half:11,runout:7},source);
  return function paint({from,to,y=3,h=0,z=h,kind='solid',road=peer,nearby=true}: PaintPlan) {
    const result: number[][]=[];
    const batch=plan.batch([],q=>result.push([q[0][0],q[1][0]]),nearby ? [source,peer] : [peer]);
    batch.add([[from,y-.1,h],[to,y-.1,z],[to,y+.1,z],[from,y+.1,h]],road,kind,'edge');
    batch.flush();
    return result;
  };
}

test('model paint excludes both generic layers in either direction, including the movable span',()=>{
  const paint=fixture();
  for (const kind of ['solid','dash']) {
    assert.deepEqual(paint({from:0,to:50,h:0,z:6,kind}),[]);
    assert.deepEqual(paint({from:100,to:50,h:1,z:6,y:-4,kind}),[]);
    assert.deepEqual(paint({from:47,to:53,h:6,y:0,kind}),[]);
  }
});

test('approach stripes end at the model runout and survive outside it',()=>{
  const paint=fixture();
  const left=paint({from:-18,to:0}),right=paint({from:100,to:118,h:1,kind:'dash'});
  assert.equal(left.length,1);
  assert.equal(right.length,1);
  assert.ok(left[0][0]===-18 && Math.abs(left[0][1]+7.15)<1e-6);
  assert.ok(right[0][1]===118 && Math.abs(right[0][0]-107.15)<1e-6);
});

test('separate road below, adjacent carriageway and ordinary bridge keep their own markings',()=>{
  const paint=fixture();
  assert.deepEqual(paint({from:40,to:60,h:0}),[[40,60]]);
  assert.deepEqual(paint({from:40,to:60,h:6,y:14}),[[40,60]]);
  assert.deepEqual(paint({from:40,to:60,h:6,nearby:false}),[[40,60]]);
});
