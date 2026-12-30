import { approach, lerp } from '../../shared/smoothing.ts';
import { clamp } from '../../shared/math.ts';
import { wrapAngle } from '../../shared/angles.ts';
import type { Running } from '../../player/footwork/slide.ts';

/** Полный заряд в метрах. То же число у сервера: server/src/battle/scooters.rs. */
export const FULL = 600;
/** С таким остатком самокат уже не поедет. */
export const SPENT = 10;

/** Скорости в метрах в секунду. Бег в бою 7, рывок 8,5. */
const FASTEST = 12;
const BACKWARDS = 3;
const SPEED_UP = 10;
const BRAKE = 18;
const ROLL_ON = 3.5;
/** Поворот в радианах в секунду: на скорости шире. */
const TURN = { slow: 9, fast: 3.6 };
/** Круче этого угла самокат сначала тормозит. */
const SHARP = 2;
const CRAWL = 1.5;
const LEAN = { most: 0.2, share: 0.008, rate: 9 };

const { abs, atan2, cos, hypot, max, min, sin } = Math;

const slower = (speed: number, by: number) => max(0, speed - by);

/** Едет, куда просят относительно взгляда: разгоняется, поворачивает дугой, катится без газа. */
export const createRide = (startYaw: number) => {
  let heading = startYaw;
  let lean = 0;

  const steer = (wanted: number, speed: number, dt: number) => {
    const most = lerp(TURN.slow, TURN.fast, clamp(speed / FASTEST, 0, 1)) * dt;
    const turn = clamp(wrapAngle(wanted - heading), -most, most);
    heading = wrapAngle(heading + turn);
    return turn / (dt || 1);
  };

  const roll = ({ sideInput, forwardInput = 0 }: Running, yaw: number, speed: number, dt: number) => {
    const push = min(1, hypot(sideInput, forwardInput));
    if (push < 0.05) return { speed: slower(speed, ROLL_ON * dt), turning: 0 };
    const wanted = yaw + atan2(sideInput, forwardInput);
    if (abs(wrapAngle(wanted - heading)) > SHARP) {
      if (speed > CRAWL) return { speed: slower(speed, BRAKE * dt), turning: 0 };
      heading = wrapAngle(wanted);
    }
    const top = (forwardInput < 0 ? BACKWARDS : FASTEST) * push;
    const turning = steer(wanted, speed, dt);
    return { speed: speed > top ? max(top, slower(speed, BRAKE * dt)) : min(top, speed + SPEED_UP * dt), turning };
  };

  return {
    /** Скорость [x, y] через dt. */
    go(body: Running, yaw: number, dt: number) {
      const speed = hypot(body.velocityX, body.velocityY);
      if (speed > CRAWL) heading = atan2(body.velocityX, body.velocityY);
      if (body.air) return [body.velocityX, body.velocityY];
      const next = roll(body, yaw, speed, dt);
      lean = lerp(lean, clamp(next.turning * next.speed * LEAN.share, -LEAN.most, LEAN.most), approach(dt, LEAN.rate));
      return [sin(heading) * next.speed, cos(heading) * next.speed];
    },
    /** Куда смотрит руль. */
    get heading() {
      return heading;
    },
    /** Наклон в повороте, вправо больше нуля. */
    get lean() {
      return lean;
    },
  };
};
