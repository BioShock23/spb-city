import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFight } from '../../src/net/fight.ts';
import { createGame } from '../support/game.ts';
import { createWorld } from '../support/world.ts';
import type { Hit } from '../../src/world/ballistics.ts';
import type { Fired, Ray } from '../../src/net/protocol.ts';

/** что ушло на сервер: выстрел или ответ полицейского */
interface Sent {
  weapon: string;
  rays: Ray[];
  number: number;
  ray: Ray;
}

const OWN = 1;
const WALKER = 2;
const DRIVER = 3;
const PLACES: Record<number, object> = {
  [WALKER]: { mode: 'walk', x: 0, y: 20, height: 0 },
  [DRIVER]: { mode: 'car', x: 5, y: 20, height: 0 },
};

const COP = { mode: 'walk', x: 0, y: 30, height: 0 };

const createStand = ({ police }: { police?: object } = {}) => {
  const { document } = createWorld();
  const log = { sent: [] as Sent[], struck: [] as unknown[][], impacts: [] as unknown[], sounds: [] as unknown[][], arrows: [] as unknown[], hits: [] as unknown[], killed: [] as unknown[] };
  const weapon = {
    state: { tracers: [] as unknown[] },
    sound: { play: (...args: unknown[]) => log.sounds.push(args) },
    world: {
      trace: () => ({ surface: 'stone', point: [0, 1, 0], distance: 9 }),
      impact: ({ surface }: Hit) => log.impacts.push(surface),
    },
  };
  const fight = createFight({
    game: createGame(),
    weapon,
    health: { struck: (...args: unknown[]) => log.struck.push(args), hurt: (...args: unknown[]) => log.struck.push(args) > 0 },
    peers: { own: OWN, name: (id: number) => ({ [WALKER]: 'Аня', [DRIVER]: 'Боря' } as Record<number, string>)[id], place: (id: number) => PLACES[id], recoil() {} },
    figures: { muzzle: () => null },
    cars: { ownerAt: ([x]: number[]) => (x === 5 ? DRIVER : undefined) },
    officers: { place: (owner: number, number: number) => (owner === WALKER && number === 4 ? COP : undefined), muzzle: () => null, recoil() {}, hit: (...args: unknown[]) => log.hits.push(args) },
    police: () => police,
    send: { shoot: (shot: object) => log.sent.push(shot as Sent), reply: (shot: object) => log.sent.push(shot as Sent) },
    onStruck: (from: object) => log.arrows.push(from),
    onKill: (kill: object) => log.killed.push(kill),
  } as unknown as Parameters<typeof createFight>[0]);
  return { fight, log, weapon, mark: document.querySelector('#hit'), kills: document.querySelector('#kills') };
};

test('Shot_PlayerCarPasserbyAndWall_NamesOnlyPlayers', () => {
  const { fight, log } = createStand();
  const point = (x: number) => [x, 1, -20];
  fight.shot('shotgun', [
    { surface: 'person', target: { kind: 'player', id: WALKER }, point: point(0) },
    { surface: 'metal', point: point(5) },
    { surface: 'metal', point: point(9) },
    { surface: 'person', target: { kind: 'crowd' }, point: point(1) },
    { surface: null, point: point(2) },
  ] as unknown as Hit[]);
  const [{ weapon, rays }] = log.sent;
  assert.equal(weapon, 'shotgun');
  assert.deepEqual(rays.map(({ target }) => target), [WALKER, DRIVER, 0, 0, 0]);
  assert.deepEqual(rays[0], { x: 0, y: 20, height: 1, target: WALKER, officer: 0 });
});

test('Fired_StrangerShoots_IsSeenHeardAndLeavesMarks', () => {
  const { fight, log, weapon } = createStand();
  const ray = (target: number) => ({ x: 0, y: 1, height: 1, target });
  fight.receive.fired({ id: WALKER, weapon: 'shotgun', rays: [ray(0), ray(OWN), ray(WALKER)] } as unknown as Fired);
  assert.equal(weapon.state.tracers.length, 3);
  assert.deepEqual(log.sounds[0].slice(0, 2), ['shot', 'shotgun']);
  assert.deepEqual(log.impacts, ['stone', 'person']);
});

test('Fired_ShooterOutOfSight_IsIgnored', () => {
  const { fight, weapon } = createStand();
  fight.receive.fired({ id: 77, weapon: 'rifle', rays: [{ x: 0, y: 1, height: 1, target: 0 }] } as unknown as Fired);
  assert.equal(weapon.state.tracers.length, 0);
});

const createPolice = () => {
  const [cop, log] = [{}, [] as unknown[]];
  return { cop, log, numberOf: (man: unknown) => (man === cop ? 2 : 0), officer: () => COP, accuse: (kind: string) => log.push(kind), wound: (...args: unknown[]) => log.push(args) };
};

test('Shot_ForeignAndOwnOfficers_NamesOwnerAndNumber', () => {
  // Arrange
  const police = createPolice();
  const { fight, log } = createStand({ police });
  const point = [0, 1, -20];

  // Act
  fight.shot('shotgun', [
    { surface: 'person', target: { kind: 'player', id: WALKER, officer: 4 }, point },
    { surface: 'person', target: { kind: 'scene', man: police.cop }, point },
  ] as unknown as Hit[]);

  // Assert
  assert.deepEqual(log.sent[0].rays.map(({ target, officer }) => [target, officer]), [[WALKER, 4] as unknown as Hit[], [OWN, 2]]);
  assert.deepEqual([log.hits, police.log], [[[WALKER, 4]], ['wounded']]);
});

test('Replied_ForeignOfficerShoots_IsSeenAndHeard', () => {
  // Arrange
  const { fight, log, weapon } = createStand();

  // Act
  fight.receive.replied({ id: WALKER, number: 4, ray: { x: 0, y: 20, height: 1, target: WALKER, officer: 0 } });
  fight.receive.replied({ id: WALKER, number: 9, ray: { x: 0, y: 20, height: 1, target: WALKER, officer: 0 } });

  // Assert
  assert.equal(weapon.state.tracers.length, 1);
  assert.deepEqual([log.sounds[0].slice(0, 2), log.impacts], [['shot', 'pistol'], ['person']]);
});

test('Replied_ForeignOfficerHitsThisPlayer_HurtsAndShowsWhereFrom', () => {
  // Arrange
  const { fight, log } = createStand();

  // Act
  fight.receive.replied({ id: WALKER, number: 4, ray: { x: 0, y: 1, height: 1, target: OWN, officer: 0 } });

  // Assert
  assert.deepEqual([log.struck, log.arrows], [[[8, 'Застрелила полиция']], [{ x: 0, y: 30 }]]);
});

for (const [name, shot, target] of [['Rival', { lucky: true, rival: WALKER }, WALKER], ['Suspect', { lucky: true }, OWN], ['Nobody', { lucky: false, rival: WALKER }, 0]] as const)
  test(`Replied_OwnOfficerHits${name}_TellsServer`, () => {
    // Arrange
    const { fight, log } = createStand();

    // Act
    fight.replied({ number: 2, from: [0, 1, 0], to: [0, 1, -20], ...shot });

    // Assert
    assert.deepEqual([log.sent[0].number, log.sent[0].ray.target], [2, target]);
  });

test('Wounded_OwnOfficerByOtherPlayer_PassesDamageAndPlace', () => {
  // Arrange
  const police = createPolice();
  const { fight } = createStand({ police });

  // Act
  fight.receive.wounded({ by: WALKER, number: 2, damage: 16 });

  // Assert
  assert.deepEqual(police.log, [[2, 16, PLACES[WALKER]]]);
});

test('Struck_ByPlayer_HurtsAndShowsWhereFrom', () => {
  const { fight, log } = createStand();
  fight.receive.struck({ by: WALKER, left: 40 });
  assert.deepEqual(log.struck, [[40, 'Убил игрок Аня']]);
  assert.deepEqual(log.arrows, [PLACES[WALKER]]);
});

test('Died_OwnAndOthers_CountsOwnAndTellsEveryone', () => {
  const { fight, kills, mark } = createStand();
  fight.receive.died({ id: WALKER, by: OWN, weapon: 'rifle' });
  fight.receive.died({ id: DRIVER, by: WALKER, weapon: 'pistol' });
  assert.equal(fight.kills, 1);
  assert.deepEqual([...kills!.children].map((line) => line.textContent), ['ТыАня', 'АняБоря']);
  assert.ok(mark!.classList.contains('kill'));
});

test('Struck_ByCircle_HurtsSoftlyWithoutArrow', () => {
  // Arrange
  const { fight, log } = createStand();

  // Act
  fight.receive.struck({ by: 0, left: 90 });

  // Assert
  const [[left, , options]] = log.struck;
  assert.deepEqual([left, options, log.arrows], [90, { soft: true }, []]);
});

for (const [name, by] of [['ByCircle', 0], ['ByThemselves', OWN]] as const) {
  test(`Died_Own${name}_IsNotCountedAsKill`, () => {
    // Arrange
    const { fight, kills } = createStand();

    // Act
    fight.receive.died({ id: OWN, by, weapon: 'pistol' });

    // Assert
    assert.equal(fight.kills, 0);
    assert.equal(kills!.children.length, 1);
    assert.equal(kills!.querySelector('svg'), null);
  });
}

test('Died_AfterOwnShotToHead_TellsWhoAndHow', () => {
  // Arrange
  const { fight, log } = createStand();
  const target = { kind: 'player', id: WALKER, bottom: 0, height: 1.8 };
  fight.shot('rifle', [{ surface: 'person', target, point: [0, 1.7, -20], distance: 20 }] as unknown as Hit[]);

  // Act
  fight.receive.died({ id: WALKER, by: OWN, weapon: 'rifle' });
  fight.receive.died({ id: DRIVER, by: WALKER, weapon: 'rifle' });

  // Assert
  assert.deepEqual(log.killed, [{ name: 'Аня', head: true, distance: 20 }]);
});
