import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { decode, encode } from '../../src/net/protocol.js';

const examples = JSON.parse(readFileSync(new URL('../golden/net-protocol.json', import.meta.url), 'utf8'));
const hex = (bytes) => Buffer.from(bytes).toString('hex');
const buffer = (name) => Uint8Array.from(Buffer.from(examples[name], 'hex')).buffer;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-3, `${actual} вместо ${expected}`);

const MOTION = { at: 1234.5, mode: 'car', weapon: 'pistol', x: -1520.25, y: 880.5, height: 1.75, yaw: 1.5, pitch: -0.25, vx: 12.5, vy: -3, spin: 0.125 };
const RAY = { x: 1.5, y: -2.5, height: 1.25, target: 9, officer: 2 };
const OFFICER = { number: 5, health: 60, motion: { ...MOTION } };
const SCENE = { daytime: 'white', weather: 'storm', flooded: true, raised: false };
const CITY = { by: 3, scene: SCENE, salute: 1500.5 };
const TAKEN = { column: 1994, row: 1996, by: 3, until: 180000.5 };
const PERSON = { id: 300, name: 'Ёжик 🦔' };

test('браузер пишет те же байты, что и сервер', () => {
  assert.equal(hex(encode.hello({ version: 1, name: 'Никита' })), examples.hello);
  assert.equal(hex(encode.move(MOTION)), examples.move);
  assert.equal(hex(encode.ping({ stamp: 1e12 })), examples.ping);
  assert.equal(hex(encode.shoot({ weapon: 'shotgun', rays: [RAY] })), examples.shoot);
  assert.equal(hex(encode.harm({ left: 70 })), examples.harm);
  assert.equal(hex(encode.police({ officers: [OFFICER] })), examples.police);
  assert.equal(hex(encode.reply({ number: 5, ray: RAY })), examples.reply);
  assert.equal(hex(encode.ram({ car: 21, target: 300, officer: 22, x: 4.5, y: -8, spin: 0.25 })), examples.ram);
  assert.equal(hex(encode.take({ column: 1994, row: 1996 })), examples.take);
  assert.equal(hex(encode.wanted({ stars: 3 })), examples.wanted);
  assert.equal(hex(encode.change({ scene: SCENE, salute: true })), examples.change);
});

test('браузер читает сообщения сервера', () => {
  assert.deepEqual(decode(buffer('welcome')), { type: 'welcome', id: 2, time: 99.5, tick: 50, people: [PERSON], city: [CITY], crates: [TAKEN] });
  assert.deepEqual(decode(buffer('taken')), { type: 'taken', ...TAKEN });
  assert.deepEqual(decode(buffer('joined')), { type: 'joined', ...PERSON });
  assert.deepEqual(decode(buffer('left')), { type: 'left', id: 300 });
  assert.deepEqual(decode(buffer('overview')), { type: 'overview', dots: [{ id: 1, mode: 'walk', x: 1, y: -2 }] });
  assert.deepEqual(decode(buffer('pong')), { type: 'pong', stamp: 1, time: 2 });
  assert.deepEqual(decode(buffer('fired')), { type: 'fired', id: 3, weapon: 'rifle', rays: [RAY] });
  assert.deepEqual(decode(buffer('struck')), { type: 'struck', by: 3, left: 84 });
  assert.deepEqual(decode(buffer('died')), { type: 'died', id: 9, by: 3, weapon: 'rifle' });
  assert.deepEqual(decode(buffer('replied')), { type: 'replied', id: 3, number: 5, ray: RAY });
  assert.deepEqual(decode(buffer('rammed')), { type: 'rammed', by: 300, car: 21, officer: 22, x: 4.5, y: -8, spin: 0.25 });
  assert.deepEqual(decode(buffer('wounded')), { type: 'wounded', by: 3, number: 5, damage: 16 });
  assert.deepEqual(decode(buffer('city')), { type: 'city', ...CITY });
  assert.deepEqual(decode(buffer('refused')), { type: 'refused', reason: 'full' });
});

test('снимок сохраняет движение соседа, углы с точностью упаковки', () => {
  const { type, time, neighbors: [{ id, health, motion }] } = decode(buffer('snapshot'));
  assert.deepEqual([type, time, id, health, motion.mode, motion.weapon], ['snapshot', 2000, 9, 40, 'car', 'pistol']);
  for (const [name, value] of Object.entries(MOTION)) if (typeof value === 'number') near(motion[name], value);
});

test('чужая полиция приходит с номерами и здоровьем', () => {
  const { type, id, officers: [{ number, health, motion }] } = decode(buffer('patrol'));
  assert.deepEqual([type, id, number, health, motion.mode, motion.x], ['police', 3, 5, 60, 'car', MOTION.x]);
});

test('обрезанное и незнакомое сообщение не разбирается', () => {
  assert.throws(() => decode(buffer('joined').slice(0, -1)), RangeError);
  assert.throws(() => decode(Uint8Array.of(99).buffer), RangeError);
});

test('длинное имя режется по целой букве', () => {
  assert.equal(encode.hello({ version: 1, name: 'ы'.repeat(200) }).length, 1 + 2 + 1 + 254);
});
