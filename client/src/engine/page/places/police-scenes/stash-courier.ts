import {
  addStashPacket,
  buildCourier,
  buildHandPhone,
  hiddenPlacement,
  hideoutProps,
  phoneScrollPose,
  photographPose,
  playRouteActor,
  posedWith,
  squatDigPose,
  squatLookAroundPose,
} from './kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { createThoughtSign } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import type { Scene } from '../scene-engine.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { RouteStep } from './kit.ts';

interface StashOptions {
  /** название */
  t?: string;
  /** точка обзора */
  from?: number[];
  man?: PersonSpec;
  buyer?: PersonSpec;
}

/** сценка: закладчик прячет свёрток, покупатель забирает */
export const stashCourierScene = (slug: string, x: number, y: number, yaw: number, hideout: keyof typeof hideoutProps, note: string, options: StashOptions = {}): Scene => ({
  id: 'klad_' + slug,
  title: options.t || 'Закладчик',
  words: 'закладчик кладмен закладка',
  x,
  y,
  yaw,
  see: 170,
  near: 34,
  r: 20,
  size: 14,
  dist: 6.6,
  from: options.from,
  hidden: options.t ? 0 : 1,
  note,
  clear: 4,
  build(stage) {
    const [spotX, spotZ] = hideoutProps[hideout](stage);
    const courier = buildCourier(stage, options.man);
    const packet = stage.bone();
    const cameraFlash = stage.bone(hiddenPlacement);
    const courierPhone = buildHandPhone(stage, courier);
    addStashPacket(stage, {
      bone: packet,
    });
    stage.mesh(
      {
        bone: cameraFlash,
      },
      (flashMesh) => flashMesh.box(0, 0, 0, 0.16, 0.16, 0.02, [1, 1, 1, 0.95]),
    );
    const courierRoute: RouteStep[] = [
      [0, -3.6, 2.2, null, 0, 'pockets'],
      [
        2.2,
        -1.4,
        0.6,
        -150,
        (time: number) =>
          posedWith('pockets', {
            head: [0, 70 * Math.sin(time * 3.2), 0],
          }),
      ],
      [3.9, -1.4, 0.6, null, 0, 'pockets'],
      [5, spotX, spotZ + 0.35, 180, squatDigPose],
      [7.2, spotX, spotZ + 0.35, 180, squatLookAroundPose],
      [8.8, spotX, spotZ + 0.35, 180, squatDigPose],
      [10, spotX, spotZ + 0.35, 180, photographPose],
      [
        12.4,
        spotX,
        spotZ + 0.35,
        null,
        (time: number) =>
          posedWith('pockets', {
            head: [0, 60 * Math.sin(time * 4), 0],
          }),
      ],
      [13.6, spotX, spotZ + 0.35, null, 0, 'pockets'],
      [16.6, 3.05, 0.5, -10, phoneScrollPose],
      [18.6, 3.05, 0.5, null, 0, 'pockets'],
      [21.4, 7.6, 3.4, -60, 'pockets'],
      [41.5, -8, 3.6, null, 0, 'pockets'],
      [46, -3.6, 2.2, -150, 'pockets'],
    ];
    const buyer = stage.man({
      height: 1.7,
      top: '#8a4b2a',
      pants: '#2a3350',
      shoes: '#d8d6cf',
      hat: 'cap',
      hatc: '#20304a',
      skin: '#e2b79a',
      hair: '#3a2616',
      ...options.buyer,
    });
    const cheerPose = {
      torso: [-8, 0, 0],
      head: [-14, 0, 0],
      leftArm: [20, 12, 0],
      rightArm: [150, 14, 0],
      leftElbow: 70,
      rightElbow: 40,
      leftLeg: [8, 6],
      rightLeg: [-6, 6],
    };
    const buyerRoute: RouteStep[] = [
      [0, -6.5, 2.6, 0, namedPoses.relax],
      [22, -6.5, 2.6, null, 0, 'pockets'],
      [25.4, -1.5, 0.9, -150, phoneScrollPose],
      [
        27.4,
        -1.5,
        0.9,
        -150,
        (time: number) =>
          posedWith('pockets', {
            head: [0, 68 * Math.sin(time * 3), 0],
          }),
      ],
      [29.4, -1.5, 0.9, null, 0, 'walk'],
      [30.4, spotX - 1.2, spotZ + 0.45, 175, squatDigPose],
      [32.4, spotX - 1.2, spotZ + 0.45, 175, phoneScrollPose],
      [33.8, spotX - 1.2, spotZ + 0.45, null, 0, 'walk'],
      [34.7, spotX, spotZ + 0.35, 178, squatDigPose],
      [36.8, spotX, spotZ + 0.35, -10, cheerPose],
      [38.4, spotX, spotZ + 0.35, null, 0, 'run'],
      [40.6, -6.5, 2.6, 0, namedPoses.relax],
    ];
    const whereBubble = createThoughtSign(
      stage,
      `\u0413\u0434\u0435-\u0442\u043E
\u0442\u0443\u0442\u2026`,
      1.4,
    );
    const foundBubble = createThoughtSign(stage, 'Есть!', 1.2);
    const windowAmount = (time: number, from: number, to: number) => smoothStepPose(time, from, from + 0.25) * (1 - smoothStepPose(time, to - 0.25, to));
    const buyerPhone = buildHandPhone(stage, buyer);
    return {
      tick(time: number) {
        const loopTime = time < 0 ? time : time % 46;
        const buyerHand = buyer.hand('L');
        playRouteActor(courier, courierRoute, Math.max(0, loopTime));
        if (loopTime < 0) {
          courier.pose('pockets');
        }
        if (loopTime > 21.4 && loopTime < 41.5) {
          courier.at(0, 0, 0, -30);
        } else if (courier.y < -1) {
          courier.at(courier.x, courier.z, courier.a, stage.ground(courier.x, courier.z));
        }
        if (loopTime < 22 || loopTime > 40.6) {
          buyer.at(0, 0, 0, -30).pose(namedPoses.relax);
        } else {
          playRouteActor(buyer, buyerRoute, loopTime);
          if (buyer.y < -1) {
            buyer.at(buyer.x, buyer.z, buyer.a, stage.ground(buyer.x, buyer.z));
          }
        }
        const head = buyer.head();
        whereBubble.show(head.x, head.y + 0.25, head.z, windowAmount(loopTime, 25.5, 29) + windowAmount(loopTime, 32.5, 34));
        foundBubble.show(head.x, head.y + 0.25, head.z, windowAmount(loopTime, 36.8, 38.6));
        const courierHand = courier.hand('L');
        packet.set(
          loopTime > 38.4
            ? hiddenPlacement
            : loopTime > 36
              ? {
                  x: buyerHand.x,
                  y: buyerHand.y - 0.04,
                  z: buyerHand.z,
                }
              : loopTime < 8.9
                ? loopTime > 4.6
                  ? {
                      x: courierHand.x,
                      y: courierHand.y - 0.04,
                      z: courierHand.z,
                    }
                  : hiddenPlacement
                : {
                    x: spotX,
                    y: hideout == 'sofa' ? 0.02 : hideout == 'tyre' ? 0.17 : 0.03,
                    z: spotZ - (hideout == 'tyre' ? 0.5 : 0.12),
                    a: 20,
                  },
        );
        const isFlashing = (loopTime > 10.9 && loopTime < 11.05) || (loopTime > 11.5 && loopTime < 11.62);
        const rightHand = courier.hand('R');
        cameraFlash.set(
          isFlashing
            ? {
                x: rightHand.x,
                y: rightHand.y + 0.02,
                z: rightHand.z - 0.06,
              }
            : hiddenPlacement,
        );
        courierPhone(loopTime >= 0 && courier.y > -2 && courier.isOnPhone);
        buyerPhone(loopTime >= 22 && loopTime <= 40.6 && buyer.isOnPhone);
      },
    };
  },
});
