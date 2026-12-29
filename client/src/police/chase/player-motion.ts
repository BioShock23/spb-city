// @ts-nocheck
const { cos, sin } = Math;

/** Где игрок и куда едет. Пешего полицейские машины считают стоящим. */
export const playerMotion = ({ mode, carState: drv, player: pl }) => {
  if (mode !== 'car') return { x: pl.x, y: pl.y, vx: 0, vy: 0, driving: false };
  const [s, c] = [sin(drv.a), cos(drv.a)];
  return { x: drv.x, y: drv.y, vx: s * drv.speed + c * drv.sideSpeed, vy: c * drv.speed - s * drv.sideSpeed, yaw: drv.a, driving: true };
};
