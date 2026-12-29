const MOVING = 1.5;

/** Куда на самом деле движется тело: взгляд может смотреть в сторону. Стоящее повёрнуто по взгляду. */
export const headingOf = ({ vx = 0, vy = 0, yaw }) => (Math.hypot(vx, vy) > MOVING ? Math.atan2(vx, vy) : yaw);
