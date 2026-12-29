// @ts-nocheck
import { clamp } from './math.ts';

const NEAREST = 26;

/** Переводит место в городе в точку миникарты, повёрнутой по взгляду игрока. Далёкое прижато к краю. */
export const createMapPlace = (player, scale: number, edge: number) => {
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];
  return ({ x, y }) => {
    const [dx, dy] = [(x - player.x) * scale, (player.y - y) * scale];
    const length = Math.hypot(dx, dy) || 1;
    const pull = clamp(length, NEAREST, edge) / length;
    return [(dx * c + dy * s) * pull, (dy * c - dx * s) * pull];
  };
};

const TRIANGLE = [[0, -15], [10, 11], [-10, 11]];

export const drawTriangle = (canvas, [x, y]: number[], turn: number) => {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  TRIANGLE.forEach(([right, down], i) => canvas[i ? 'lineTo' : 'moveTo'](x + right * c - down * s, y + right * s + down * c));
  canvas.closePath();
};

export const fillMark = (canvas, color: string) => {
  Object.assign(canvas, { fillStyle: color, strokeStyle: '#fff', lineWidth: 3 });
  canvas.fill();
  canvas.stroke();
};
