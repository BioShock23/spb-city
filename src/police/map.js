import { clamp } from '../shared/math.js';

const NEAREST = 26;
const DOT = 9;
const TRIANGLE = [[0, -15], [10, 11], [-10, 11]];

const drawTriangle = (canvas, [x, y], turn) => {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  TRIANGLE.forEach(([right, down], i) => canvas[i ? 'lineTo' : 'moveTo'](x + right * c - down * s, y + right * s + down * c));
  canvas.closePath();
};

/** Полиция на карте вокруг игрока: пешие точками, машины треугольниками по ходу. Далёкие прижаты к краю карты. */
export const drawPolice = (canvas, player, { cops, cars }, scale, edge) => {
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];

  const mark = ({ x, y }, addShape) => {
    const [dx, dy] = [(x - player.x) * scale, (player.y - y) * scale];
    const at = [dx * c + dy * s, dy * c - dx * s];
    const length = Math.hypot(...at) || 1;
    const pull = clamp(length, NEAREST, edge) / length;
    canvas.beginPath();
    addShape([at[0] * pull, at[1] * pull]);
    Object.assign(canvas, { fillStyle: '#2f6bff', strokeStyle: '#fff', lineWidth: 3 });
    canvas.fill();
    canvas.stroke();
  };

  for (const cop of cops) mark(cop, ([x, y]) => canvas.arc(x, y, DOT, 0, 7));
  for (const car of cars) mark(car, (place) => drawTriangle(canvas, place, car.yaw - player.yaw));
};
