// @ts-nocheck
const MOVING = 1.5;

/** Куда на самом деле движется тело: взгляд может смотреть в сторону. Стоящее и падающее без купола повёрнуто по взгляду. */
export const headingOf = ({ mode, vx = 0, vy = 0, yaw }) => (mode !== 'fall' && Math.hypot(vx, vy) > MOVING ? Math.atan2(vx, vy) : yaw);
