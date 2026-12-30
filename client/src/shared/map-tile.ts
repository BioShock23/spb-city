import type { Vec2 } from '../engine/shared/math/vec3.ts';

export type TileName = 'gun' | 'kit' | 'module' | 'bag';

const HALF = 15;
const CORNER = 6;
const INK = '#14171a';

const box = (left: number, top: number, right: number, bottom: number) => [[left, top], [right, top], [right, bottom], [left, bottom]];

const TILES: Record<TileName, { color: string; shapes: number[][][] }> = {
  gun: { color: '#ffce54', shapes: [[[-10, -6], [10, -6], [10, 0], [0, 0], [-1, 4], [-4, 4], [-5, 9], [-10, 9], [-8, 0], [-10, 0]]] },
  kit: { color: '#2fc774', shapes: [[[-3, -9], [3, -9], [3, -3], [9, -3], [9, 3], [3, 3], [3, 9], [-3, 9], [-3, 3], [-9, 3], [-9, -3], [-3, -3]]] },
  module: { color: '#4aa8ff', shapes: [box(-2, -10, 2, -4), box(-2, 4, 2, 10), box(-10, -2, -4, 2), box(4, -2, 10, 2)] },
  bag: { color: '#f2f4f6', shapes: [box(-4, -10, 4, -7), [[-6, -6], [6, -6], [8, -3], [8, 1], [-8, 1], [-8, -3]], box(-8, 3, 8, 10)] },
};

/** Плитка с рисунком на миникарте боя: что лежит в этом месте. */
export const drawTile = (canvas: CanvasRenderingContext2D, [x, y]: number[], name: TileName) => {
  const { color, shapes } = TILES[name];
  canvas.beginPath();
  canvas.roundRect(x - HALF, y - HALF, HALF * 2, HALF * 2, CORNER);
  Object.assign(canvas, { fillStyle: color, strokeStyle: INK, lineWidth: 3 });
  canvas.stroke();
  canvas.fill();
  canvas.beginPath();
  for (const shape of shapes) {
    shape.forEach(([right, down], i) => canvas[i ? 'lineTo' : 'moveTo'](...([x + right, y + down] as Vec2)));
    canvas.closePath();
  }
  canvas.fillStyle = INK;
  canvas.fill();
};
