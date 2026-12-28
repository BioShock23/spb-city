const { cos, sin } = Math;

/** Где игрок и куда едет. Пешего полицейские машины считают стоящим. */
export const playerMotion = ({ mode, drv, pl }) => {
  if (mode !== 'car') return { x: pl.x, y: pl.y, vx: 0, vy: 0, driving: false };
  const [s, c] = [sin(drv.a), cos(drv.a)];
  return { x: drv.x, y: drv.y, vx: s * drv.v + c * drv.vl, vy: c * drv.v - s * drv.vl, yaw: drv.a, driving: true };
};
