const EYES = 1.72;
const JUMP = 5;
const LONGEST = 0.1;

/**
 * Сам игрок глазами камеры за спиной: в том же виде, что и остальные игроки.
 * Фигуры и купола попадают на экран кадром позже, поэтому место летящего взято на кадр вперёд.
 */
export const createPilot = (game, numberOf) => {
  let last = null;
  return (dt) => {
    const { x, y, eyeHeight, yaw, pitch } = game.player;
    const place = { x, y, height: eyeHeight - EYES };
    const from = last && dt > 0 && Math.hypot(x - last.x, y - last.y, place.height - last.height) < JUMP ? last : place;
    const seconds = dt || LONGEST;
    const [vx, vy, vz] = [(x - from.x) / seconds, (y - from.y) / seconds, (place.height - from.height) / seconds];
    last = place;
    const ahead = game.mode === 'glide' ? dt : 0;
    return {
      id: numberOf(), mode: game.mode, weapon: 'empty', dead: 0, pace: 0, phase: 0, kick: 0,
      x: x + vx * ahead, y: y + vy * ahead, height: place.height + vz * ahead,
      vx, vy, yaw, pitch, canopy: game.glider?.canopy, bank: game.glider?.bank,
    };
  };
};
