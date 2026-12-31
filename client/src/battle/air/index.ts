import { createCanopyLayer } from './canopy-layer.ts';
import { createGliders, shouldersOf } from './gliders.ts';
import { hearPlane, hearWind } from './loudness.ts';
import { createPlaneLayer } from './plane-layer.ts';
import { createAirSound } from './sound.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Net } from '../../net/index.ts';
import type { DrawKit } from '../../world/instances.ts';
import type { BattleRound, PlanePlace } from '../round.ts';
import type { Wing } from './gliders.ts';

interface AirParts {
  round: Pick<BattleRound, 'plane'>;
  net: Pick<Net, 'pilot' | 'around' | 'figures'>;
  now: () => number;
}

/** Лёгкая болтанка: самолёт не едет по рельсам. */
export const sway = (plane: PlanePlace, now: number) => {
  const time = now / 1000;
  return {
    ...plane,
    height: plane.height + Math.sin(time * 0.9) * 0.35 + Math.sin(time * 0.37) * 0.5,
    bank: Math.sin(time * 0.53) * 0.035 + Math.sin(time * 1.31) * 0.012,
    pitch: Math.sin(time * 0.71) * 0.014,
  };
};

/** Самолёт, парапланы и ветер: то, что видно и слышно в небе. */
export const startAir = (game: Game, { round, net, now }: AirParts) => {
  const gliders = createGliders();
  const sound = createAirSound(game);
  const [drawPlane, drawCanopies] = [createPlaneLayer(), createCanopyLayer()];
  let wings: Wing[] = [];

  return {
    pause() {
      sound.motor(null, 1);
      sound.wind(null, 1);
    },
    step(_: number, dt: number) {
      const plane = round.plane(now());
      const { x, y, eyeHeight: height, yaw } = game.player;
      wings = gliders.step([net.pilot(), ...net.around()], dt);
      sound.motor(plane && hearPlane(plane, { x, y, height, yaw }), dt);
      sound.wind(game.mode === 'glide' ? hearWind(game.glider ?? {}) : null, dt);
    },
    draw(kit: DrawKit) {
      const time = now();
      const plane = round.plane(time);
      drawPlane(kit, plane && sway(plane, time));
      const plain = !net.figures.drawn();
      const pilot = net.pilot();
      drawCanopies(kit, wings.map((wing) => ({ ...wing, ...(wing.id === pilot.id && wing.flying && shouldersOf(pilot)), plain })));
    },
  };
};
