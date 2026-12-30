export interface Mover {
  mode?: string;
  vx?: number;
  vy?: number;
  yaw: number;
}

const MOVING = 1.5;

/** Куда на самом деле движется тело: взгляд может смотреть в сторону. Стоящее и падающее без купола повёрнуто по взгляду. */
export const headingOf = ({ mode, vx = 0, vy = 0, yaw }: Mover) => (mode !== 'fall' && Math.hypot(vx, vy) > MOVING ? Math.atan2(vx, vy) : yaw);
