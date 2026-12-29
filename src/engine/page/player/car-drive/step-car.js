import { cityEnabled } from '../../../shared/driving/enabled.js';
import { dynamics } from '../../../shared/driving/drive.js';
import { hooks } from '../../../../game.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { clamp, wrapAngle } from '../../../shared/math/scalar.js';
import { createBodyContact } from './body-contact.js';
import { createEdgeGuard } from './edge-guard.js';
import { createSpeedLimit } from './speed-limit.js';
import { createSuspension } from './suspension.js';

const DRY_GRIP = 8.2;

/** один кадр езды: физика колёс из hooks.car, затем столкновения, дорога, поворотник и взгляд */
export function createCarStep({ game, car, driving, contacts, gatherCollision, fit, view, sound }) {
  const { G: uniforms, pl: player } = game;
  const carState = car.D;
  const motion = { sinHeading: 0, cosHeading: 0, velocityX: 0, velocityY: 0, contactKind: 0, impact: 0, startX: 0, startY: 0 };
  const { limitSpeed, watchPedestrians } = createSpeedLimit({ game, car, driving });
  const { moveThroughObstacles, feelImpact } = createBodyContact({ game, car, contacts, motion, gatherCollision });
  const keepOffEdges = createEdgeGuard({ car, driving, motion, fit });
  const { followGround, feelRoadBumps, swingBody } = createSuspension({ game, car, driving, motion, sound });
  const turnWheels = (dt, gasInput, steerInput, isHandbrake, keys) => {
    const wetness = uniforms.uWet.value;
    const winter = uniforms.uWinter.value;
    const grip = DRY_GRIP * (1 - 0.22 * wetness - 0.42 * winter);
    const isReversing = carState.v < -0.3 || (gasInput < 0 && carState.v < 0.5);
    let throttle = gasInput > 0 ? gasInput : 0;
    let brake = 0;
    if (gasInput < 0 && carState.v > 0.5) {
      brake = -gasInput;
    }
    if (gasInput > 0 && carState.v < -0.4) {
      brake = gasInput;
      throttle = 0;
    }
    const pedals = cityEnabled ? dynamics.pedals(carState, gasInput, keys, car.rdy) : {
      throttle: isReversing ? (gasInput < 0 ? -gasInput : 0) : throttle, brake, reverse: isReversing,
    };
    const yawDelta = hooks.car.drive(carState, dt, {
      ...pedals,
      steering: steerInput,
      handbrake: isHandbrake,
      clutch: cityEnabled && !!keys.clutchKick && car.rdy,
      grip: grip / DRY_GRIP,
      slope: carState.sp,
      cap: car.cap,
    });
    player.yaw += yawDelta * hooks.car.follow;
    driving.lastYaw += yawDelta * hooks.car.follow;
    if (cityEnabled) keys.clutchKick = false;
    return pedals.brake;
  };
  const noticeStuck = (dt, gasInput, moved, speed) => {
    if (Math.abs(gasInput) > 0.3 && moved < 0.4 * dt && car.rdy && driving.pedestrianAhead > 4) {
      driving.stuckTime += dt;
    } else if (speed > 1.5) {
      driving.stuckTime = Math.max(0, driving.stuckTime - dt * 2);
    }
    const wasStuck = car.stuck;
    car.stuck = driving.stuckTime > 1.8 || (car.stuck && driving.stuckTime > 0.2);
    if (car.stuck != wasStuck) {
      game.ui();
    }
  };
  const cancelTurnSignal = () => {
    const maxSteer = 0.6;
    if (car.sig) {
      if (Math.abs(carState.st) > (0.1 * maxSteer) / 0.6 + 0.02 && Math.sign(carState.st) == (car.sig == 2 ? 1 : -1) * 1) {
        driving.hasSteeredIntoTurn = 1;
      } else if (driving.hasSteeredIntoTurn && Math.abs(carState.st) < 0.015) {
        car.sig = 0;
        driving.hasSteeredIntoTurn = 0;
      }
    }
  };
  const returnLookAhead = (dt, speed) => {
    if (Math.abs(player.yaw - driving.lastYaw) > 0.00001) {
      driving.sinceLookTime = 0;
    } else {
      driving.sinceLookTime += dt;
    }
    let yawOffset = wrapAngle(player.yaw - carState.a);
    if (Math.abs(yawOffset) > 2.55) {
      player.yaw = carState.a + Math.sign(yawOffset) * 2.55;
      yawOffset = Math.sign(yawOffset) * 2.55;
    }
    if (driving.sinceLookTime > 0.9 && speed > 0.8) {
      const blend = Math.min(1, dt * 4.5);
      const targetYawOffset = hooks.car.heading(carState);
      player.yaw += (targetYawOffset - yawOffset) * blend;
      player.pitch += (hooks.car.pitch - player.pitch) * blend;
    }
    player.pitch = clamp(player.pitch, -1.1, 0.7);
    driving.lastYaw = player.yaw;
  };
  return (dt, gasInput, steerInput, keys) => {
    const isHandbrake = cityEnabled ? car.rdy && !!(keys.Space || keys.handTap) &&
      !globalThis.document?.body?.classList.contains('menu') : !!keys.Space;
    if (cityEnabled) keys.handTap = false;
    carState.hb = isHandbrake ? 1 : 0;
    if (!car.rdy) {
      gasInput = steerInput = 0;
    }
    limitSpeed(dt);
    watchPedestrians(dt);
    const previousSpeed = carState.v;
    const braking = turnWheels(dt, gasInput, steerInput, isHandbrake, keys);
    const speed = Math.abs(carState.v);
    moveThroughObstacles(dt);
    keepOffEdges();
    if (cityEnabled && braking && previousSpeed * carState.v < 0) carState.v = 0;
    feelImpact(previousSpeed);
    followGround(dt);
    feelRoadBumps(speed);
    swingBody(dt);
    const moved = vectorLength(carState.x - motion.startX, carState.y - motion.startY);
    car.dist += moved;
    noticeStuck(dt, cityEnabled && braking ? 0 : gasInput, moved, speed);
    cancelTurnSignal();
    returnLookAhead(dt, speed);
    view.syncPlayerToCar();
  };
}
