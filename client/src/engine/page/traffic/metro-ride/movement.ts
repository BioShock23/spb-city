import { vectorLength } from '../../../shared/math/vector-length.ts';
import { ESCALATOR_SPACING } from '../metro-station/build-metro-station.ts';
import { ESCALATOR_SLOPE } from '../metro-station/kit.ts';
import { stepPlayer } from './player-step.ts';
import { TRAIN_SPEED, trainOnSide } from './trains.ts';
import { canStandOnStation } from './walkable.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { MetroContext, MetroPlace } from '../metro-ride.ts';
import type { MetroTrain } from './trains.ts';
import type { MetroNoise } from '../../audio/city-sound/metro.ts';

export const ESCALATOR_SPEED = 1.9;

/** громкость самого слышного поезда, кроме того, в котором едет игрок */
const passingTrainLoudness = (metro: MetroPlace) =>
  metro.trains.reduce((loudest: number, passingTrain) => {
    if (passingTrain.phase == 'away' || passingTrain.g == metro.in) {
      return loudest;
    }
    const gap = Math.max(0, Math.abs(passingTrain.g * passingTrain.trackOffset - metro.z) - 58);
    return Math.max(loudest, passingTrain.speed / TRAIN_SPEED / (1 + (gap * gap) / 2500));
  }, 0);

interface MovementParts {
  context: MetroContext;
  metro: MetroPlace;
  updateTrain: (train: MetroTrain, dt: number) => void;
  updateCrowd: (dt: number) => void;
}

/** кадр в метро: поезда, ходьба, эскалатор, пассажиры, качка и звук */
export const createMovement = ({ context, metro, updateTrain, updateCrowd }: MovementParts) => {
  const { player, citySound: sound, out: leaveToStreet } = context;

  /** возвращает смещение вдоль зала за кадр */
  const walk = (dt: number, forward: number, strafe: number, isRunning: Flag) => {
    const cosYaw = Math.cos(player.yaw);
    const sinYaw = Math.sin(player.yaw);
    const inputLength = Math.max(1, vectorLength(forward, strafe));
    const pace = ((isRunning ? 5.2 : 2.3) / inputLength) * dt;
    const moveX = (sinYaw * forward + cosYaw * strafe) * pace;
    const moveZ = -(cosYaw * forward - sinYaw * strafe) * pace;
    const substeps = Math.ceil(vectorLength(moveX, moveZ) / 0.12) || 1;
    for (let substep = 0; substep < substeps; substep++) {
      stepPlayer(metro, moveX / substeps, moveZ / substeps);
    }
    return moveZ;
  };

  const rideEscalator = (dt: number) => {
    if (!metro.in && (metro.z > 63.3 || (metro.z > 61.7 && Math.abs(metro.x + ESCALATOR_SPACING) < 0.4))) {
      const escalatorDirection = metro.x < -1 ? -1 : 1;
      const escalatorZ = metro.z + escalatorDirection * ESCALATOR_SPEED * dt;
      if (canStandOnStation(metro, metro.x, escalatorZ) || escalatorZ < 62.4) {
        metro.z = escalatorZ;
      }
      if (metro.z > 107 && escalatorDirection > 0 && !metro.lift) {
        metro.lift = 1;
        leaveToStreet();
      }
      if (metro.z > 112) {
        metro.z = 112;
      }
    }
  };

  const leaveGroundStation = (moveZ: number) => {
    if (metro.out && !metro.in && !metro.lift && metro.z > 58.8 && Math.abs(metro.x) < 4.8 && moveZ > 0) {
      metro.lift = 1;
      leaveToStreet();
    }
  };

  const rideTrain = (dt: number) => {
    if (metro.in) {
      const side = metro.in;
      const train = trainOnSide(metro, side);
      const carPosition = metro.carPosition;
      if (train.phase == 'open' && train.doorOpenness < 0.6 && train.phaseTimer < 1 && carPosition[0] < 10.35) {
        carPosition[0] = Math.min(10.4, carPosition[0] + dt * 2);
      }
      metro.x = side * (carPosition[0] - metro.trackShift);
      metro.z = side * (carPosition[1] + train.trackOffset);
      metro.speed = train.speed;
    } else {
      metro.speed = 0;
    }
  };

  const swayHead = (walkSpeed: number, rideShake: number) => {
    metro.y =
      (metro.in ? 0.03 : Math.max(0, metro.z - 64) * ESCALATOR_SLOPE) +
      1.66 +
      Math.abs(Math.sin(player.bobPhase)) * 0.035 * Math.min(1, walkSpeed) +
      (Math.sin(metro.elapsed * 8.1) * 0.004 + Math.sin(metro.elapsed * 2.7) * 0.007) * rideShake;
    metro.roll = (Math.sin(metro.elapsed * 1.3) * 0.004 + Math.sin(metro.elapsed * 5.1) * 0.0016) * rideShake;
  };

  return function move(dt: number, forward: number, strafe: number, isRunning: Flag) {
    metro.elapsed += dt;
    for (const train of metro.trains) {
      updateTrain(train, dt);
    }
    const moveZ = walk(dt, forward, strafe, isRunning);
    rideEscalator(dt);
    leaveGroundStation(moveZ);
    rideTrain(dt);
    updateCrowd(dt);
    const walkSpeed = vectorLength(forward, strafe) > 0.05 ? (isRunning ? 5.2 : 2.3) : 0;
    player.bobPhase += walkSpeed * dt * 2;
    const rideShake = metro.speed / TRAIN_SPEED;
    swayHead(walkSpeed, rideShake);
    (sound.sub as (noise: MetroNoise, dt: number) => void)(
      {
        rideShake,
        near: passingTrainLoudness(metro),
        isOnEscalator: metro.z > 55 && !metro.in && !metro.out ? 1 : 0,
        step: walkSpeed,
        bobPhase: player.bobPhase,
      },
      dt,
    );
  };
};
