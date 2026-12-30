import type { Camera } from 'three';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';

const LYING = 0.35;
const TILT = 1.2;
const SPEED = 6;

/** Взгляд убитого опускается к земле и заваливается набок. */
export const createFallCamera = (game: Pick<Game, 'player'>, onFoot: () => boolean) => {
  let fallen = 0;
  return {
    get fallen() { return fallen; },
    step(dt: number, dead: unknown) {
      fallen = dead ? fallen + (1 - fallen) * (1 - Math.exp(-dt * SPEED)) : 0;
    },
    apply(view: Camera) {
      if (!fallen || !onFoot()) return;
      view.position.y += (game.player.g + LYING - view.position.y) * fallen;
      view.rotation.z += fallen * TILT;
    },
  };
};
