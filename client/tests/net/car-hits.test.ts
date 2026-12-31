import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { crew } from '../../src/engine/page/driving/cabin.ts';
import { vehicles } from '../../src/engine/shared/driving/vehicles.ts';
import { createCars } from '../../src/net/cars.ts';
import { createTargets } from '../../src/people/targets.ts';
import { createBallistics } from '../../src/world/ballistics.ts';
import { createGame } from '../support/game.ts';

const SHOOTER = 9;
const DRIVER = 1;
const PASSENGER = 2;
const FAR = 12;
const HEIGHTS = [0.5, 0.9, 1.2];
const SIDES = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

const car = { id: DRIVER, x: 40, y: 25, yaw: 0.7, height: 0.15, vx: 0, vy: 0, spin: 0 };

const parkCar = ({ me, model = 0 }: { me: number; model?: number }) => {
  const game = createGame({ sceneManager: { entries: [] }, roofWalker: { surfaceHeight: () => -1 } });
  const cars = createCars(game);
  const { trace } = createTargets(game, { crowd: () => [], fallen: new Map(), guests: cars.occupants });
  crew.me = me;
  crew.rows = [{ id: DRIVER, driver: DRIVER, seat: 0, model }, { id: PASSENGER, driver: DRIVER, seat: 4, model }];
  crew.project([car]);
  cars.show([car]);
  return { cars, ballistics: createBallistics(game, { trace }) };
};

const shootFrom = ({ cars, ballistics }: ReturnType<typeof parkCar>, side: number, height: number) => {
  const [s, c] = [Math.sin(side), Math.cos(side)];
  const { surface, target, point } = ballistics.trace([car.x + s * FAR, height, -(car.y + c * FAR)], [-s, 0, c]);
  return target?.kind === 'player' ? target.id : surface === 'metal' ? cars.ownerAt(point) : undefined;
};

afterEach(() => crew.clear());

for (const [model, { model: name }] of vehicles.entries())
  test(`Shoot_AtOccupiedCarFromAnySide_WoundsSomeoneInside: ${name}`, () => {
    // Arrange
    const parked = parkCar({ me: SHOOTER, model });

    // Act
    const wounded = SIDES.flatMap((side) => HEIGHTS.map((height) => shootFrom(parked, side, height)));

    // Assert
    assert.deepEqual(wounded.filter((id) => id !== DRIVER && id !== PASSENGER), []);
  });

test('Shoot_PassengerHitsOwnCar_SparesDriver', () => {
  // Arrange
  const { cars } = parkCar({ me: PASSENGER });

  // Act
  const wounded = cars.ownerAt([car.x + Math.sin(car.yaw) * 2, 0.6, -(car.y + Math.cos(car.yaw) * 2)]);

  // Assert
  assert.equal(wounded, undefined);
});
