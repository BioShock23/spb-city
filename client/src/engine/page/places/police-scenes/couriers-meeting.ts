import {
  addStashPacket,
  buildCourier,
  buildHandPhone,
  handsUpStopPose,
  hiddenPlacement,
  hideoutProps,
  phoneScrollPose,
  playRouteActor,
  posedWith,
  squatDigPose,
  squatLookAroundPose,
} from './kit.ts';
import { createThoughtSign } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { RouteStep } from './kit.ts';

interface MeetingOptions {
  /** с названием сценка попадает в список мест */
  title?: string;
}

/** сценка: два закладчика встретились под одним деревом */
export const couriersMeetingScene = (slug: string, x: number, y: number, yaw: number, note: string, options: MeetingOptions = {}): Scene => ({
  id: 'klad_' + slug,
  title: options.title || 'Встреча коллег',
  words: 'закладчик кладмен',
  x,
  y,
  yaw,
  see: 170,
  near: 36,
  r: 20,
  size: 14,
  hidden: options.title ? 0 : 1,
  note,
  clear: 4,
  build(stage) {
    hideoutProps.tree(stage);
    const firstCourier = buildCourier(stage);
    const secondCourier = buildCourier(stage, {
      height: 1.86,
      top: '#394050',
      hatc: '#2f3645',
      pants: '#26282d',
      fat: 0.2,
    });
    const packets = [stage.bone(hiddenPlacement), stage.bone(hiddenPlacement)];
    packets.forEach((packet) =>
      addStashPacket(stage, {
        bone: packet,
      }),
    );
    const secondPhone = buildHandPhone(stage, secondCourier);
    const nodPose = (time: number) =>
      posedWith('relax', {
        head: [18 * Math.max(0, Math.sin(time * 5)), 0, 0],
      });
    const heartPose = {
      torso: [22, 0, 0],
      rightGrip: handPoses.handOnHeart,
      leftArm: [-10, 8, 0],
      head: [4, 0, 0],
    };
    const offerPose = (height: number) => (time: number) => ({
      rightGrip: {
        root: 1,
        handPoint: [-0.02, height + 0.03 * Math.sin(time * 14), 0.55],
        fingerDirection: [0.15, 0, 1],
        palmNormal: [1, 0.1, -0.1],
        elbowDirection: [-0.5, -1, -0.3],
      },
      torso: [8, 0, 0],
    });
    const lookAroundPose = (time: number) =>
      posedWith('pockets', {
        head: [-4, 70 * Math.sin(time * 3), 0],
      });
    const firstRoute: RouteStep[] = [
      [0, -4, 1.6, null, 0, 'pockets'],
      [2.4, -0.95, -0.45, -120, squatDigPose],
      [4.6, -0.95, -0.45, -100, squatLookAroundPose, 0, 0.2],
      [5.6, -0.95, -0.1, -90, handsUpStopPose, 0, 0.2],
      [7.4, -0.95, -0.1, -90, nodPose],
      [8.8, -0.95, -0.1, -90, heartPose],
      [10.1, -0.95, -0.1, -90, 0],
      [10.6, -0.55, 0, -90, offerPose(1.09)],
      [12, -0.55, 0, null, 0],
      [12.4, -0.95, -0.45, -130, squatDigPose],
      [14.4, -0.95, -0.45, null, 0, 'pockets'],
      [17.2, -3.9, 2.5, 40, lookAroundPose],
    ];
    const secondRoute: RouteStep[] = [
      [0, 4, 1.9, null, 0, 'pockets'],
      [3, 2.6, 1, 60, lookAroundPose],
      [4, 2.6, 1, null, 0, 'pockets'],
      [5.1, 0.95, -0.1, 90, squatDigPose, 0, 0.2],
      [5.6, 0.95, -0.1, 90, handsUpStopPose, 0, 0.2],
      [7.6, 0.95, -0.1, 90, nodPose],
      [8.8, 0.95, -0.1, 90, nodPose],
      [10.1, 0.95, -0.1, 90, 0],
      [10.6, 0.55, 0, 90, offerPose(1.03)],
      [12, 0.55, 0, null, 0],
      [12.4, 0.95, -0.45, 130, squatDigPose],
      [14.6, 0.95, -0.45, null, 0, 'pockets'],
      [17.4, 3.4, 2.6, -40, phoneScrollPose],
    ];
    const bubbles = [createThoughtSign(stage, 'Коллега?', 1.5), createThoughtSign(stage, 'Коллега!', 1.5)];
    return {
      tick(time: number) {
        const loopTime = time < 0 ? time : time % 25;
        playRouteActor(firstCourier, firstRoute, Math.max(0, loopTime));
        playRouteActor(secondCourier, secondRoute, Math.max(0, loopTime));
        secondPhone();
        ([
          [firstCourier, 5.8, 8.6],
          [secondCourier, 7.2, 10.4],
        ] as [PosedPerson, number, number][]).forEach(([man, from, to], i) => {
          const head = man.head();
          bubbles[i].show(
            head.x + (i ? 0.45 : -0.45),
            head.y + 0.25,
            head.z,
            smoothStepPose(loopTime, from, from + 0.25) * (1 - smoothStepPose(loopTime, to - 0.25, to)),
          );
        });
        packets[0].set(
          loopTime > 13.9
            ? {
                x: -0.5,
                y: 0.03,
                z: -0.85,
                a: 30,
              }
            : hiddenPlacement,
        );
        packets[1].set(
          loopTime > 14
            ? {
                x: 0.5,
                y: 0.03,
                z: -0.85,
                a: -20,
              }
            : hiddenPlacement,
        );
      },
    };
  },
});
