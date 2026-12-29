import { createBoatHull } from './on-foot/boat-hull.js';
import { createCameraBob } from './on-foot/camera-bob.js';
import { createClimbing } from './on-foot/climb.js';
import { createIceCover, playerIceAt } from './on-foot/ice-cover.js';
import { createSwimming } from './on-foot/swim.js';
import { createWalk } from './on-foot/walk.js';

/** движение тела между кадрами: общее у ходьбы, плавания, подъёма и качания камеры */
const createBodyState = () => ({
  velocityX: 0,
  velocityY: 0,
  bounceOffset: 0,
  bounceVelocity: 0,
  // где закончился прошлый кадр: большой скачок значит перенос игрока
  lastX: 1000000000,
  lastY: 0,
  cameraRoll: 0,
  bobAmount: 0,
  climbTween: null,
  jumpBuffer: 0,
  hasShownClimbHint: 0,
  dripTimer: 0,
  bumpTimer: 0,
});

/** ходьба, прыжки, лестницы, плавание и физика катера игрока */
export function createPlayerMovement(context) {
  const body = createBodyState();
  const ice = createIceCover(context);
  const climbing = createClimbing({ context, body });
  const cameraBob = createCameraBob({ context, body, isFrozen: ice.isFrozen });
  const swimming = createSwimming({ context, body, ice, climbing });
  const walk = createWalk({ context, body, ice, climbing, cameraBob, swimming });
  const { sail, boatState, boatMatrix, waveSurfaceAt } = createBoatHull({ context, body, cameraBob });
  return {
    walk,
    boat: sail,
    boatState,
    boatMatrix,
    ice: playerIceAt,
    wetH: waveSurfaceAt,
    get climbTween() {
      return body.climbTween;
    },
    stairs: climbing.findStairs,
  };
}
