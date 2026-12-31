import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cannon, damageAt, exposure } from '../../src/jet/cannon.ts';
import { jetShape } from '../../src/jet/model.ts';
import { startJet } from '../../src/jet/index.ts';
import { createSelf } from '../../src/net/self.ts';
import { createGame } from '../support/game.ts';
import { createWorld } from '../support/world.ts';
import type { Gun } from '../../src/weapon/index.ts';
import type { Health } from '../../src/player/health.ts';

test('Очередь ограничена темпом и после 24 выстрелов требует охлаждения', () => {
  const gun = cannon();
  const fired = [];
  for (let i = 0; i < 4000; i++) if (gun.fire(i / 1000)) fired.push(i);
  assert.equal(fired.length, 24);
  assert.ok(Math.abs(fired[23] - 1840) <= 1);
  assert.equal(gun.locked(4), true);
  assert.equal(gun.fire(4.25), true);
});

test('Взрыв затухает на десяти метрах, стена защищает от осколков', () => {
  assert.equal(damageAt(0), 115);
  assert.equal(damageAt(10), 0);
  assert.equal(damageAt(12), 0);
  const wall = { trace: () => ({ surface: 'stone' as const, point: [1, 0, 0], distance: 1 }) };
  assert.equal(exposure(wall, [0, 0, 0], [4, 0, 0]), 0);
  assert.equal(exposure({ trace: () => ({ surface: null, point: [], distance: 4 }) }, [0, 0, 0], [4, 0, 0]), 69);
});

test('Сетка истребителя содержит конечные координаты и корректные индексы', () => {
  const mesh = jetShape();
  assert.ok(mesh.position.length > 1000);
  assert.equal(mesh.normal.length, mesh.position.length);
  assert.equal(mesh.look.length / 4, mesh.position.length / 3);
  assert.ok([...mesh.position, ...mesh.normal, ...mesh.look].every(Number.isFinite));
  assert.ok(mesh.index.every((i) => i >= 0 && i < mesh.position.length / 3));
});

test('Пилот взлетает, ускоряется, стреляет и катапультируется', () => {
  const { document, clock } = createWorld();
  document.body.className = 'play';
  const game = createGame({
    say() {},
    roofWalker: { surfaceHeight: () => 0 },
    glideFrom() {
      game.setMode('glide');
    },
  });
  let shots = 0;
  const gun = {
    sound: { play() {} },
    world: {
      trace: () => {
        shots++;
        return { surface: null, point: [0, 120, -450] };
      },
    },
  } as unknown as Gun;
  const jet = startJet(game, gun, {} as Health, () => null);
  const press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));
  press();
  assert.equal(createSelf(game).report(0, 0)?.mode, 'jet');
  game.keys.Space = true;
  for (let i = 0; i < 60; i++) {
    clock.frame();
    assert.ok(jet.fly(1 / 60, 1, 0, true));
  }
  assert.ok(game.player.y > 90);
  assert.ok(shots >= 12 && shots <= 13);
  press();
  assert.equal(game.mode, 'glide');
  assert.equal(jet.fly(1 / 60, 1, 0, true), false);
});
