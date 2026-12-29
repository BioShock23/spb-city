// @ts-nocheck
import { isAllowed } from './battle/allowed.ts';
import { cadence } from './player/stride.ts';

const nothing = () => {};

/**
 * Всё, что движок вызывает из нашего кода.
 * Движок начинает звать их раньше, чем игра готова, поэтому до start() отвечают спокойные значения.
 */
export const createHooks = ({ prepare, start, battle = false }) => {
  let parts = null;
  let links = null;
  let crowd;
  let look = nothing;
  prepare();

  return {
    start(game) {
      parts = start(game, { crowd: () => crowd, look: (dx, dy) => look(dx, dy) });
      if (links) parts.crash.connect(links);
    },

    /** Идёт батл-рояль: без полёта, катера, переносов по карте, прохожих и потока машин. */
    battle,
    /** Работает ли действие города в этом режиме игрока. В бою решает список src/battle/allowed.ts. */
    allows: (action, mode?) => !battle || isAllowed(action, mode),

    /** Каждый кадр, на любой высоте. drawWorld реже и только у земли. */
    drawSky: (kit) => parts?.drawSky?.(kit),
    /** Большая карта: canvas, перевод метров в точки toMap(x, y) и точек на метр scale. */
    drawCityMap: (kit) => parts?.drawCityMap?.(kit),
    drawWorld: (kit) => parts?.drawWorld(kit),
    showCrowd: (men) => (crowd = men),
    offerLook: (drag) => (look = drag),

    car: {
      changeVehicle: () => parts?.car.changeVehicle?.(),
      drive: (car?, dt?, input?) => parts?.car.drive(car, dt, input) ?? 0,
      heading: (car) => parts?.car.heading(car) ?? 0,
      camera: (car, place, player) => parts?.car.camera(car, place, player),
      draw: (car) => parts?.car.draw(car),
      frame: (kit, vehicle) => parts?.car.frame(kit, vehicle),
      sound: (vehicle, dt, honk, audio) => parts?.car.sound(vehicle, dt, honk, audio),
      get inside() { return parts?.car.inside ?? true; },
      get follow() { return parts?.car.follow ?? 1; },
      get pitch() { return parts?.car.pitch ?? 0; },
      get bodyPitch() { return parts?.car.state.pitch ?? 0; },
      get bodyRoll() { return parts?.car.state.roll ?? 0; },
    },

    crash: {
      connect(world) {
        links = world;
        parts?.crash.connect(world);
      },
      parked: (cell, index) => ({ cell, index }),
      strike: (...hit) => parts?.crash.strike(...hit) ?? null,
      /** Убирает обычные припаркованные машины, которые мешают этим. */
      clearParked: (bodies) => parts?.crash.clearParked(bodies),
      block: (x?, y?) => parts?.crash.block(x, y) ?? null,
      crunch(x: number, y: number, power: number) {
        parts?.crash.crunch(x, y, power);
        parts?.health.crash(power);
      },
      get self() { return parts?.crash.self ?? null; },
      get version() { return parts?.crash.version ?? 0; },
    },

    player: {
      land: (speed) => parts?.health.land(speed),
      camera: (camera) => parts?.health.camera(camera),
      view(pitch?, yaw?, roll?, camera?) {
        const angles = parts?.footwork?.view([pitch, yaw, roll], camera) ?? [pitch, yaw, roll];
        return parts?.weapon?.view(...angles, camera) ?? angles;
      },
      lookSpeed: () => parts?.weapon?.lookSpeed() ?? 1,
      walkSpeed: () => parts?.weapon?.walkSpeed() ?? 1,
      running(wanted: boolean, forward: number) {
        const aiming = Boolean(parts?.weapon?.aiming);
        parts?.weapon?.holdBreath?.(aiming && Boolean(wanted));
        const free = parts?.footwork ? parts.footwork.run(wanted && !aiming) : wanted;
        return parts?.weapon ? parts.weapon.running(free, forward) : free;
      },
      boost: () => parts?.weapon?.boost() ?? 1,
      cadence: (speed: number) => (parts?.footwork?.stance === 'slide' ? 0 : cadence(speed)),
      /** Скорость [x, y], если ноги несут игрока сами, как в подкате, иначе null. */
      carry: (dt, body) => parts?.footwork?.step(dt, body) ?? null,
      /** Доля обычной скорости шага. */
      get pace() { return parts?.footwork?.pace ?? 1; },
      /** На сколько метров глаза ниже, чем у стоящего. */
      get lowered() { return parts?.footwork?.lowered ?? 0; },
      /** Можно ли прыгнуть прямо сейчас. */
      jump: () => parts?.footwork?.jump() ?? true,
    },

    police: {
      drawMap: (context, scale, radius) => parts?.police?.drawMap(context, scale, radius),
      lights: (uniform) => parts?.police?.lights(uniform),
      get wanted() { return (parts?.police?.state.level ?? 0) > 0; },
    },
  };
};
