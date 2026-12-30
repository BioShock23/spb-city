/** как движок двигает бегущего */
export interface Running {
  velocityX: number;
  velocityY: number;
  /** вбок, от -1 до 1 */
  sideInput: number;
  /** вперёд, от -1 до 1 */
  forwardInput?: number;
  air?: boolean;
  onIce?: boolean;
}

const BOOST = 2.6;
const FASTEST = 15.5;
const FRICTION = { city: 9, battle: 6 };
const ICE_FRICTION = 2.5;
const SLOWEST = 4.6;
const STEER = 0.9;
/** Сразу после подката второй толчка не даёт, иначе подкатами было бы быстрее, чем бегом. */
const TIRED = 1.1;

export const FAST_ENOUGH = 6;

const { cos, hypot, max, min, sin } = Math;

const turned = (x: number, y: number, angle: number) => [x * cos(angle) + y * sin(angle), y * cos(angle) - x * sin(angle)];

/** Подкат: толчок вперёд, дальше трение. Скорости в метрах в секунду. */
export const createSlide = ({ battle = false } = {}) => {
  const friction = FRICTION[battle ? 'battle' : 'city'];
  let rested = TIRED;
  return {
    rest: (dt: number) => (rested += dt),
    /** Скорость в начале подката. */
    start({ velocityX, velocityY }: Running) {
      const speed = hypot(velocityX, velocityY);
      const push = rested >= TIRED ? BOOST : 0;
      const wanted = max(speed, min(FASTEST, speed + push));
      rested = 0;
      return [(velocityX / speed) * wanted, (velocityY / speed) * wanted];
    },
    /** Скорость через dt или null, если подкат выдохся. */
    glide({ velocityX, velocityY, sideInput, air, onIce }: Running, dt: number) {
      rested = 0;
      const speed = hypot(velocityX, velocityY);
      const slowed = air ? speed : speed - (onIce ? ICE_FRICTION : friction) * dt;
      if (slowed < SLOWEST) return null;
      return turned((velocityX / speed) * slowed, (velocityY / speed) * slowed, air ? 0 : sideInput * STEER * dt);
    },
  };
};
