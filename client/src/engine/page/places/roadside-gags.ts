import { handPoses } from '../people/hand-poses.ts';
import { namedPoses } from '../people/pose-library.ts';
import { taxi5Scene } from './roadside-gags/taxi5.ts';
import { usyScene } from './roadside-gags/usy.ts';
import { sixScene } from './roadside-gags/six.ts';
import { lukScene } from './roadside-gags/luk.ts';
import { evakScene } from './roadside-gags/evak.ts';
import { samokScene } from './roadside-gags/samok.ts';
import type { Scene } from './scene-engine.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { Grip } from '../people/pose-library.ts';

export const streetGagList: Scene[] = [];

export const bouncingFallHeight = (time: number, startHeight: number) => {
  if (time <= 0) {
    return startHeight;
  }
  const fallTime = Math.sqrt(startHeight / 4.9);
  if (time < fallTime) {
    return startHeight - 4.9 * time * time;
  }
  time -= fallTime;
  let bounceSpeed = fallTime * 4.9 * 0.7;
  for (let i = 0; i < 3; i++) {
    const hopTime = bounceSpeed / 4.9;
    if (time < hopTime) {
      return bounceSpeed * time - 4.9 * time * time;
    }
    time -= hopTime;
    bounceSpeed *= 0.45;
  }
  return 0;
};

export const mirroredRaisedGrips = (halfWidth: number, gripHeight: number, forward: number, overrides?: Partial<Grip>) => {
  const rightGrip = {
    handPoint: [-halfWidth, gripHeight, forward],
    fingerDirection: [0.35, 0.9, -0.05],
    palmNormal: [0.35, 0, -1],
    elbowDirection: [-0.6, -1, -0.1],
    ...overrides,
  };
  return [rightGrip, handPoses.toLeftHand(rightGrip)];
};

export const lowReachGrip = {
  root: 1,
  handPoint: [-0.14, 0.44, 0.2],
  fingerDirection: [0.15, -0.75, 0.6],
  palmNormal: [0, -0.55, -0.8],
  elbowDirection: [-1, -0.2, -0.5],
};

export const palmDownGrip = (man: PosedPerson, handIndex: number, x: number, y: number, z: number) =>
  handPoses.grip(
    handIndex,
    [x / man.heightScale, y / man.heightScale, z / man.heightScale],
    [handIndex ? -1 : 1, 0, 0],
    [0, -1, 0.25],
    [handIndex ? 0.8 : -0.8, -0.6, -0.5],
    {
      root: 1,
    },
  );

export const stowMan = (man: PosedPerson) => {
  man.at(0, 0, 0);
  man.y = -5;
  man.pose(namedPoses.relax);
  man.x = 0;
  man.z = -90;
};

streetGagList.push(taxi5Scene);

streetGagList.push(usyScene);

streetGagList.push(sixScene);

streetGagList.push(lukScene);

streetGagList.push(evakScene);

streetGagList.push(samokScene);

export const floorPalmGrip = (x: number, z: number) => ({
  root: 1,
  handPoint: [x, 0.055, z],
  fingerDirection: [0.05, -0.05, 1],
  palmNormal: [0, -1, -0.05],
  elbowDirection: [-0.5, 0.1, -1],
});
