import { clamp } from '../shared/math.js';

const NEAREST = 26;

/** Точки полицейских на карте вокруг игрока. Далёкие прижаты к её краю. */
export const drawCops = (canvas, player, cops, scale, edge) => {
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];
  for (const { x, y } of cops) {
    const [dx, dy] = [(x - player.x) * scale, (player.y - y) * scale];
    const at = [dx * c + dy * s, dy * c - dx * s];
    const length = Math.hypot(...at) || 1;
    const pull = clamp(length, NEAREST, edge) / length;
    canvas.beginPath();
    canvas.arc(at[0] * pull, at[1] * pull, 9, 0, 7);
    Object.assign(canvas, { fillStyle: '#2f6bff', strokeStyle: '#fff', lineWidth: 3 });
    canvas.fill();
    canvas.stroke();
  }
};
