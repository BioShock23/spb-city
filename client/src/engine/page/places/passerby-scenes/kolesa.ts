// @ts-nocheck
import { DEGREE, createThoughtSign, isWinterScene, poseWithHands, rampUpDown, runningPose } from '../scene-kit.ts';
import { createCorgi } from './create-corgi.ts';
import { lerpAngle } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';

export const kolesaScene: Scene = {
  id: 'kolesa',
  title: 'Самая быстрая на Автовской',
  words: ['собака', 'тележка', 'колёса', 'автово', 'автовская', 'бег', 'пробежка'],
  x: -2296,
  y: -7404.9,
  yaw: 292.6,
  pad: [11.6, 5.4, 0, 0.2, 1],
  cameraView: [-0.3, 8.8, -0.2, 0, -2],
  clear: 8,
  near: 46,
  r: 28,
  see: 200,
  size: 24,
  note: 'Автовская, 31И. Две лапы, два колеса и ни одной остановки. Бегун сдался первым.',
  build(scene) {
    const isCold = isWinterScene(scene);
    const dog = createCorgi(scene, {
      coatColor: '#3a2a20',
      w: '#d9a566',
      collarColor: '#c8202e',
      g: 0.33,
      len: 0.3,
      r: 0.125,
      ear: 0,
      tail: 1,
      scale: 1.1,
      cart: 1,
    });
    const runner = scene.man({
      x: -0.9,
      z: 2,
      a: 90,
      top: '#f2a81e',
      wear: 'zip',
      pants: '#23262e',
      legFit: 'slim',
      shoes: '#e0304a',
      hair: '#5a3a22',
      beard: 1,
      band: '#ffffff',
      hat: isCold ? 'beanie' : 'none',
      hatc: '#e0304a',
      height: 1.8,
    });
    const waitSpeech = createThoughtSign(scene, 'Подожди!', 1.7);
    const catchUpSpeech = createThoughtSign(scene, 'Догоняй!', 1.7);
    const anotherLapSpeech = createThoughtSign(scene, 'Ещё кружок?', 2);
    const breatheSpeech = createThoughtSign(scene, 'Дай… отдышаться…', 2.6);
    const pointOnStadium = (distance: number, halfStraight: number, turnRadius: number, centerZ: number) => {
      const lapLength = 4 * halfStraight + 2 * Math.PI * turnRadius;
      distance = ((distance % lapLength) + lapLength) % lapLength;
      if (distance < 2 * halfStraight) {
        return [-halfStraight + distance, centerZ + turnRadius, 90];
      }
      distance -= 2 * halfStraight;
      if (distance < Math.PI * turnRadius) {
        const angle = distance / turnRadius;
        return [halfStraight + Math.sin(angle) * turnRadius, centerZ + Math.cos(angle) * turnRadius, 90 + angle / DEGREE];
      }
      distance -= Math.PI * turnRadius;
      if (distance < 2 * halfStraight) {
        return [halfStraight - distance, centerZ - turnRadius, -90];
      }
      const angle = (distance - 2 * halfStraight) / turnRadius;
      return [-halfStraight - Math.sin(angle) * turnRadius, centerZ - Math.cos(angle) * turnRadius, -90 + angle / DEGREE];
    };
    const easedDistance = (time: number, duration: number, totalDistance: number, accelTime = 0.9, brakeTime = 1.1) => {
      const cruiseSpeed = totalDistance / (duration - accelTime / 2 - brakeTime / 2);
      return time <= 0
        ? 0
        : time < accelTime
          ? (cruiseSpeed * time * time) / accelTime / 2
          : time < duration - brakeTime
            ? cruiseSpeed * (time - accelTime / 2)
            : time < duration
              ? totalDistance - (cruiseSpeed * (duration - time) * (duration - time)) / brakeTime / 2
              : totalDistance;
    };
    const dogHalfStraight = 3.9;
    const dogTurnRadius = 1.15;
    const dogCenterZ = 0.2;
    const runnerHalfStraight = 3.4;
    const runnerTurnRadius = 2;
    const runnerCenterZ = 0.15;
    const dogLap = 4 * dogHalfStraight + 2 * Math.PI * dogTurnRadius;
    const runnerLap = 4 * runnerHalfStraight + 2 * Math.PI * runnerTurnRadius;
    const dogStart = dogHalfStraight - 2.25;
    const runnerStart = runnerHalfStraight - 0.75;
    const unusedZero = 0;
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 27;
        const dogDistance = easedDistance(cycleTime - 0.8, 16.4, 2 * dogLap);
        const [dogX, dogZ, dogHeading] = pointOnStadium(dogStart + dogDistance, dogHalfStraight, dogTurnRadius, dogCenterZ);
        const isDogRunning = cycleTime > 0.8 && cycleTime < 17.1;
        dog.wheelAngle = dogDistance / 0.155 / DEGREE / 1.1;
        const runnerDistance = easedDistance(cycleTime - 0.4, 13.4, runnerLap, 0.7, 1.4);
        const [runnerX, runnerZ, runnerHeading] = pointOnStadium(
          runnerStart + runnerDistance,
          runnerHalfStraight,
          runnerTurnRadius,
          runnerCenterZ,
        );
        const isRunnerRunning = cycleTime > 0.4 && cycleTime < 13.7;
        const isFacingBack = (dogHeading > 90 && dogHeading < 270) || dogHeading < -90;
        dog.set({
          x: dogX,
          z: dogZ,
          a: dogHeading,
          gaitPhase: isDogRunning ? dogDistance * 3.1 : null,
          roll: 0,
          headYaw: isDogRunning ? 0 : 26,
          headPitch: isDogRunning ? -4 : -16 + 3 * Math.sin(cycleTime * 9),
          wag: 26 * Math.sin(cycleTime * (isDogRunning ? 9 : 14)),
          headRoll: !isDogRunning && cycleTime > 18.5 && cycleTime < 21.5 ? 12 : 0,
        });
        const bentOver = smoothStepPose(cycleTime, 13.7, 14.4) * (1 - smoothStepPose(cycleTime, 24.6, 25.6));
        const panting = Math.sin(cycleTime * 5.2);
        runner.at(runnerX, runnerZ, isRunnerRunning ? runnerHeading : lerpAngle(90, -70, bentOver));
        runner.pose(
          isRunnerRunning
            ? {
                ...makeWalkPose(runnerDistance / 2.35, 1.25),
                ...runningPose(runnerDistance / 2.35),
              }
            : blendPoses(
                namedPoses.relax,
                poseWithHands(
                  {
                    ...namedPoses.relax,
                    torso: [44 + 3 * panting, 0, 0],
                    head: [-26, 0, 0],
                    leftLeg: [14, 7],
                    rightLeg: [14, 7],
                    leftKnee: 24,
                    rightKnee: 24,
                  },
                  {
                    root: 1,
                    handPoint: [-0.13, 0.6, 0.27],
                    fingerDirection: [0.1, -0.8, 0.55],
                    palmNormal: [0, -0.4, -1],
                    elbowDirection: [-1, 0.1, 0],
                  },
                  {
                    root: 1,
                    handPoint: [0.13, 0.6, 0.27],
                    fingerDirection: [-0.1, -0.8, 0.55],
                    palmNormal: [0, -0.4, -1],
                    elbowDirection: [1, 0.1, 0],
                  },
                ),
                bentOver,
              ),
        );
        waitSpeech.show(runnerX, 2.15, runnerZ, rampUpDown(cycleTime, 3.4, 3.7, 6, 6.3));
        catchUpSpeech.show(dogX, 1.3, dogZ, rampUpDown(cycleTime, 7, 7.3, 9.4, 9.7));
        anotherLapSpeech.show(dogX, 1.3, dogZ, rampUpDown(cycleTime, 17.6, 17.9, 20.6, 20.9));
        breatheSpeech.show(runnerX, 1.95, runnerZ, rampUpDown(cycleTime, 21, 21.3, 24.2, 24.5));
      },
    };
  },
};
