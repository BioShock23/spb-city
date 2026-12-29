// @ts-nocheck
const LYING = 0.35;
const TILT = 1.2;
const SPEED = 6;

/** Взгляд убитого опускается к земле и заваливается набок. */
export const createFallCamera = (game, onFoot) => {
  let fallen = 0;
  return {
    get fallen() { return fallen; },
    step(dt: number, dead) {
      fallen = dead ? fallen + (1 - fallen) * (1 - Math.exp(-dt * SPEED)) : 0;
    },
    apply(view) {
      if (!fallen || !onFoot()) return;
      view.position.y += (game.player.g + LYING - view.position.y) * fallen;
      view.rotation.z += fallen * TILT;
    },
  };
};
