import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.js';

const createCanvas = () => {
  const dots = [];
  return {
    dots,
    beginPath() {},
    arc: (x, y, radius) => dots.push({ x, y, radius }),
    fill: () => (dots.at(-1).filled = true),
    stroke: () => (dots.at(-1).outlined = true),
  };
};

/** Двое полицейских, первый стоит в точке (x, y) от игрока, второй убит. */
const standWithCopAt = async (x, y, yaw = 0) => {
  const stand = await createPoliceStand();
  stand.attack('person');
  stand.runUntil(() => stand.alive().length === 2);
  const [cop, victim] = stand.alive();
  stand.kill(victim);
  stand.run(0.02);
  Object.assign(stand.player, { x: cop.x - x, y: cop.y - y, yaw });
  return stand;
};

const near = ({ x, y }, expected) => assert.ok(Math.hypot(x - expected[0], y - expected[1]) < 1e-6, `${[x, y]}`);

for (const [name, place, yaw, expected] of [
  ['NorthLookingNorth', [0, 20], 0, [0, -40]],
  ['EastLookingNorth', [20, 0], 0, [40, 0]],
  ['EastLookingEast', [20, 0], Math.PI / 2, [0, -40]],
  ['NorthLookingEast', [0, 20], Math.PI / 2, [-40, 0]],
  ['TooCloseToArrow', [0, 5], 0, [0, -26]],
  ['OutsideMap', [0, 200], 0, [0, -90]],
])
  test(`DrawMap_Cop${name}_PutsDotInRightPlace`, async () => {
    // Arrange
    const stand = await standWithCopAt(...place, yaw);
    const canvas = createCanvas();

    // Act
    stand.police.drawMap(canvas, 2, 90);

    // Assert
    near(canvas.dots[0], expected);
  });

test('DrawMap_OneAliveAndOneKilled_DrawsOnlyAlive', async () => {
  // Arrange
  const stand = await standWithCopAt(0, 20);
  const canvas = createCanvas();

  // Act
  stand.police.drawMap(canvas, 2, 90);

  // Assert
  assert.equal(canvas.dots.length, 1);
  assert.ok(canvas.dots[0].filled && canvas.dots[0].outlined);
});

test('DrawMap_NoPolice_DrawsNothing', async () => {
  // Arrange
  const stand = await createPoliceStand();
  const canvas = createCanvas();

  // Act
  stand.police.drawMap(canvas, 2, 90);

  // Assert
  assert.equal(canvas.dots.length, 0);
});
