import { createCanopyLayer } from './canopy-layer.js';
import { createGliders } from './gliders.js';
import { hearPlane, hearWind } from './loudness.js';
import { createPlaneLayer } from './plane-layer.js';
import { createAirSound } from './sound.js';

const EYES = 1.72;

/** Лёгкая болтанка: самолёт не едет по рельсам. */
export const sway = (plane, now) => {
  const time = now / 1000;
  return {
    ...plane,
    height: plane.height + Math.sin(time * 0.9) * 0.35 + Math.sin(time * 0.37) * 0.5,
    bank: Math.sin(time * 0.53) * 0.035 + Math.sin(time * 1.31) * 0.012,
    pitch: Math.sin(time * 0.71) * 0.014,
  };
};

/** Самолёт, парапланы и ветер: то, что видно и слышно в небе. */
export const startAir = (game, { round, net, now }) => {
  const gliders = createGliders();
  const sound = createAirSound(game);
  const [drawPlane, drawCanopies] = [createPlaneLayer(), createCanopyLayer()];
  let last = null;
  let wings = [];

  /** Свою скорость движок не рассказывает: считаем по пройденному. */
  const ownFlyer = (dt) => {
    const { x, y, y3, yaw } = game.pl;
    const seconds = Math.max(dt, 0.001);
    const speed = last && Math.hypot(x - last.x, y - last.y) < 5 ? { vx: (x - last.x) / seconds, vy: (y - last.y) / seconds } : { vx: 0, vy: 0 };
    last = { x, y };
    return { id: round.own, mode: game.mode, x, y, height: y3 - EYES, yaw, ...speed, canopy: game.glider?.canopy, bank: game.glider?.bank };
  };

  return {
    pause() {
      sound.motor(null, 1);
      sound.wind(null, 1);
    },
    step(_, dt) {
      const plane = round.plane(now());
      const { x, y, y3: height, yaw } = game.pl;
      wings = gliders.step([ownFlyer(dt), ...net.around()], dt, round.own);
      sound.motor(plane && hearPlane(plane, { x, y, height, yaw }), dt);
      sound.wind(game.mode === 'glide' ? hearWind(game.glider ?? {}) : null, dt);
    },
    draw(kit) {
      const time = now();
      const plane = round.plane(time);
      drawPlane(kit, plane && sway(plane, time));
      const plain = !net.figures.drawn();
      drawCanopies(kit, wings.map((wing) => ({ ...wing, plain })));
    },
  };
};
