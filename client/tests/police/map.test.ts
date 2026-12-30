import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createChaseDouble } from '../support/police-chase-double.ts';
import { createPoliceStand } from '../support/police-stand.ts';

/** кружок на карте и чем он закрашен */
interface Dot {
  x: number;
  y: number;
  radius: number;
  filled?: boolean;
  outlined?: boolean;
}

interface Shape extends Omit<Dot, 'x' | 'y' | 'radius'> {
  points: number[][];
  round?: boolean;
  closed?: boolean;
}

interface Spot {
  x: number;
  y: number;
  yaw: number;
}

const createCanvas = () => {
  const dots: Dot[] = [];
  return {
    dots,
    beginPath() {},
    arc: (x: number, y: number, radius: number) => dots.push({ x, y, radius }),
    fill: () => (dots.at(-1)!.filled = true),
    stroke: () => (dots.at(-1)!.outlined = true),
  } as unknown as CanvasRenderingContext2D & { dots: Dot[] };
};

/** Двое полицейских, первый стоит в точке (x, y) от игрока, второй убит. */
const standWithCopAt = async (x: number, y: number, yaw = 0) => {
  const stand = await createPoliceStand();
  stand.attack('person');
  stand.runUntil(() => stand.alive().length === 2);
  const [cop, victim] = stand.alive();
  stand.kill(victim);
  stand.run(0.02);
  Object.assign(stand.player, { x: cop.x - x, y: cop.y - y, yaw });
  return stand;
};

const near = ({ x, y }: { x: number; y: number }, expected: number[]) => assert.ok(Math.hypot(x - expected[0], y - expected[1]) < 1e-6, `${[x, y]}`);

for (const [name, place, yaw, expected] of [
  ['NorthLookingNorth', [0, 20], 0, [0, -40]],
  ['EastLookingNorth', [20, 0], 0, [40, 0]],
  ['EastLookingEast', [20, 0], Math.PI / 2, [0, -40]],
  ['NorthLookingEast', [0, 20], Math.PI / 2, [-40, 0]],
  ['TooCloseToArrow', [0, 5], 0, [0, -26]],
  ['OutsideMap', [0, 200], 0, [0, -90]],
] as [string, [number, number], number, number[]][])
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

/** Холст, который запоминает каждую закрашенную фигуру: точки линий или круг. */
const createShapeCanvas = () => {
  const shapes: Shape[] = [];
  const add = (...point: number[]) => shapes.at(-1)!.points.push(point);
  return {
    shapes,
    beginPath: () => shapes.push({ points: [] }),
    moveTo: add,
    lineTo: add,
    arc: () => (shapes.at(-1)!.round = true),
    closePath: () => (shapes.at(-1)!.closed = true),
    fill: () => (shapes.at(-1)!.filled = true),
    stroke: () => (shapes.at(-1)!.outlined = true),
  } as unknown as CanvasRenderingContext2D & { shapes: Shape[] };
};

const drawCarAt = async (body: Spot, player: Spot) => {
  const stand = await createPoliceStand({ createChase: () => createChaseDouble({ units: [{ body }] }) });
  Object.assign(stand.player, player);
  const canvas = createShapeCanvas();
  stand.police.drawMap(canvas, 2, 90);
  return canvas.shapes;
};

for (const [name, yaw, playerYaw, center, nose] of [
  ['CarDrivesSameWay', 0, 0, [0, -40], [0, -1]],
  ['CarDrivesEast', Math.PI / 2, 0, [0, -40], [1, 0]],
  ['CarDrivesTowardPlayer', Math.PI, 0, [0, -40], [0, 1]],
  ['PlayerAndCarLookEast', Math.PI / 2, Math.PI / 2, [-40, 0], [0, -1]],
] as [string, number, number, number[], number[]][])
  test(`DrawMap_${name}_TrianglePointsWhereCarDrives`, async () => {
    // Arrange
    const body = { x: 0, y: 20, yaw };

    // Act
    const [shape] = await drawCarAt(body, { x: 0, y: 0, yaw: playerYaw });

    // Assert
    assert.equal(shape.points.length, 3);
    const [tip, one, two] = shape.points;
    near({ x: tip[0], y: tip[1] }, [center[0] + nose[0] * 15, center[1] + nose[1] * 15]);
    near({ x: (one[0] + two[0]) / 2, y: (one[1] + two[1]) / 2 }, [center[0] - nose[0] * 11, center[1] - nose[1] * 11]);
    assert.ok(Math.abs(Math.hypot(one[0] - two[0], one[1] - two[1]) - 20) < 1e-6);
    assert.ok(shape.closed && shape.filled && shape.outlined && !shape.round);
  });

test('DrawMap_CarOutsideMap_TriangleStaysAtEdge', async () => {
  // Arrange
  const body = { x: 300, y: 0, yaw: 0 };

  // Act
  const [{ points }] = await drawCarAt(body, { x: 0, y: 0, yaw: 0 });

  // Assert
  near({ x: points[0][0], y: points[0][1] }, [90, -15]);
});

test('DrawMap_CopAndCar_DrawsCircleAndTriangle', async () => {
  // Arrange
  const stand = await createPoliceStand({ createChase: () => createChaseDouble({ units: [{ body: { x: 0, y: 40, yaw: 1 } }] }) });
  stand.attack('person');
  stand.runUntil(() => stand.alive().length === 1);
  const canvas = createShapeCanvas();

  // Act
  stand.police.drawMap(canvas, 2, 90);

  // Assert
  assert.deepEqual(canvas.shapes.map(({ round = false, points }) => [round, points.length]), [[true, 0], [false, 3]]);
});
