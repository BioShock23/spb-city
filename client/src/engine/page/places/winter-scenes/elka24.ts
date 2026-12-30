// @ts-nocheck
import { HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, poseWithHands } from '../scene-kit.ts';
import { aimHandAt, handPoses } from '../scene-kit/hand-poses.ts';
import { GARLAND_COLORS, TWO_PI_WINTER, addBulb, addBystander, addWinterProp, headingFromOffset } from './kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';

export const elka24Scene: Scene = {
  id: 'elka24',
  title: 'Ёлка на Дворцовой',
  words: ['ёлка', 'новый год', 'гирлянда', 'новогодняя ёлка'],
  win: 1,
  loop: 1,
  x: -20.5,
  y: -24.3,
  yaw: 116,
  see: 700,
  near: 110,
  r: 26,
  size: 25,
  clear: 9,
  dist: 23,
  pitch: 17,
  from: [2.2, -30.6, 291, 17],
  note: 'Гирлянду распутывают с октября. К полуночи обещали успеть, год не уточняли',
  build(scene) {
    const needleDark = linearColor('#174a2c');
    const needleLight = linearColor('#1f5c36');
    const snowWhite = linearColor('#dfe9f2');
    const treeRadiusAt = (treeY: number) => 6.3 * (1 - (treeY - 1.6) / 22.5);
    const branchRing = (ringY: number, radius: number, innerRatio: number, phase = 0) => {
      const ring = [];
      for (let i = 0; i < 26; i++) {
        const angle = ((i + phase) / 26) * TWO_PI_WINTER;
        const pointRadius = i % 2 ? radius * innerRatio : radius;
        ring.push([Math.cos(angle) * pointRadius, ringY - (i % 2 ? 0 : 0.35), Math.sin(angle) * pointRadius]);
      }
      return ring;
    };
    scene.mesh({}, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.6, 0],
          [0.5, 2.4],
        ],
        linearColor('#5a3a22'),
        8,
      );
      for (let tier = 0; tier < 9; tier++) {
        const tierY = 1.9 + tier * 2.3;
        const tierRadius = treeRadiusAt(tierY);
        painter.loft(
          [
            branchRing(tierY, tierRadius, 0.8, tier),
            branchRing(tierY + 1.4, tierRadius * 0.66, 0.86, tier),
            branchRing(tierY + 3.3, tierRadius * 0.16, 0.9, tier),
          ],
          tier % 2 ? needleLight : needleDark,
        );
        const snowTips = branchRing(tierY + 0.02, tierRadius * 1.01, 0.8, tier);
        for (let i = 0; i < 26; i += 2) {
          const tip = snowTips[i];
          addBulb(painter, tip[0] * 0.97, tip[1] + 0.12, tip[2] * 0.97, 0.22, snowWhite, 3);
        }
      }
      painter.box(0, 0, 0, 4.4, 0.5, 4.4, linearColor('#c4121a'));
      painter.box(0, 0.5, 0, 4.5, 0.12, 4.5, snowWhite);
      for (let i = 0; i < 34; i++) {
        const baubleY = 2.3 + i * 0.57;
        const angle = i * 2.4;
        const baubleRadius = treeRadiusAt(baubleY) * 0.93;
        addSphereShape(
          painter,
          Math.cos(angle) * baubleRadius,
          baubleY - 0.2,
          Math.sin(angle) * baubleRadius,
          0.36,
          linearColor(['#d8262c', '#e8b62c', '#2f6fd0', '#e9e7e0'][i % 4], 0.12),
          6,
        );
      }
      const starGold = [1, 0.66, 0.18, 0.95];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * TWO_PI_WINTER;
        const rayLength = i % 2 ? 0.9 : 1.7;
        addTubePath(
          painter,
          [
            [0, 23.6, 0],
            [Math.cos(angle) * rayLength, 23.6 + Math.sin(angle) * rayLength, 0],
          ],
          [0.3, 0.01],
          starGold,
          4,
        );
      }
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * TWO_PI_WINTER;
        painter.cylinder(
          Math.cos(angle) * 8,
          0,
          Math.sin(angle) * 8,
          [
            [0.09, 0],
            [0.07, 1],
            [0.12, 1.02],
            [0, 1.2],
          ],
          linearColor(i % 2 ? '#c4121a' : '#e9e7e0'),
          5,
        );
      }
      for (const railY of [0.45, 0.88]) {
        addTubePath(
          painter,
          [...Array(21)].map((unused, i) => [Math.cos((i / 20) * TWO_PI_WINTER) * 8, railY, Math.sin((i / 20) * TWO_PI_WINTER) * 8]),
          0.035,
          linearColor('#d9b13b', 0.1),
          3,
        );
      }
      for (const [giftX, giftZ, giftSize, boxColor, ribbonColor] of [
        [3.9, 3.4, 1.1, '#2f5bb7', '#f2be2c'],
        [2.7, 4.7, 0.7, '#f2be2c', '#c4121a'],
        [-3.6, 3.9, 1.3, '#8b3fb0', '#e9e7e0'],
        [-4.9, 2.4, 0.8, '#1f7a4a', '#f2be2c'],
      ] as [number, number, number, string, string][]) {
        painter.box(giftX, 0, giftZ, giftSize, giftSize, giftSize, linearColor(boxColor));
        painter.box(giftX, 0, giftZ, giftSize * 1.02, giftSize * 1.02, giftSize * 0.18, linearColor(ribbonColor));
        painter.box(giftX, 0, giftZ, giftSize * 0.18, giftSize * 1.02, giftSize * 1.02, linearColor(ribbonColor));
        for (const side of [-1, 1]) {
          addBulb(painter, giftX + side * giftSize * 0.16, giftSize * 1.12, giftZ, giftSize * 0.14, linearColor(ribbonColor));
        }
      }
    });
    for (let i = 0; i < 20; i += 2) {
      const angle = (i / 20) * TWO_PI_WINTER;
      scene.solid(Math.cos(angle) * 8, Math.sin(angle) * 8, 1.4);
    }
    const lightGroups = [0, 1, 2].map((group) =>
      addWinterProp(
        scene,
        (painter) => {
          for (let i = group; i < 150; i += 3) {
            const t = i / 150;
            const y = 2.1 + t * 20.6;
            const angle = t * 8.5 * TWO_PI_WINTER;
            const radius = treeRadiusAt(y) * 0.97 + 0.12;
            addBulb(painter, Math.cos(angle) * radius, y, Math.sin(angle) * radius, 0.2, GARLAND_COLORS[((i / 3) | 0) % 4], 3);
          }
        },
        {},
      ),
    );
    const electrician = scene.man({
      lite: 1,
      x: 2.6,
      z: 10.6,
      height: 1.95,
      top: '#e8641c',
      pants: '#2b3a55',
      hat: 'cap',
      hatc: '#f2be2c',
      beard: 1,
      vest: '#d9e021',
    });
    scene.mesh(
      {
        man: electrician,
        hold: 'back',
      },
      (painter) => {
        const coilPoints = [];
        for (let i = 0; i <= 26; i++) {
          const angle = (i / 26) * TWO_PI_WINTER * 3.5;
          coilPoints.push([Math.cos(angle) * 0.34, -0.55 + i * 0.034, 0.12 + Math.sin(angle) * 0.27]);
        }
        addTubePath(painter, coilPoints, 0.022, linearColor('#1f3a2a'), 3);
        coilPoints.forEach(
          (coilPoint, i) =>
            i % 2 ||
            addBulb(painter, coilPoint[0] * 1.08, coilPoint[1], 0.12 + (coilPoint[2] - 0.12) * 1.1, 0.07, GARLAND_COLORS[(i / 2) % 4], 4),
        );
      },
    );
    scene.mesh({}, (painter) => {
      const cablePoints = [];
      for (let i = 0; i <= 18; i++) {
        cablePoints.push([2.6 - i * 0.13 + 0.5 * Math.sin(i * 1.3), 0.05, 10.3 - i * 0.33 + 0.3 * Math.cos(i * 1.9)]);
      }
      addTubePath(painter, cablePoints, 0.03, linearColor('#1f3a2a'), 3);
      cablePoints.forEach(
        (cablePoint, i) => i % 2 || addBulb(painter, cablePoint[0], 0.12, cablePoint[2], 0.09, GARLAND_COLORS[(i / 2) % 4], 4),
      );
    });
    const mother = addBystander(scene, {
      x: -3.4,
      z: 10.8,
      isFemale: 1,
      top: '#8b3fb0',
      coat: 2,
      hatc: '#e9e7e0',
    });
    const child = addBystander(scene, {
      x: -2.5,
      z: 11,
      height: 1.12,
      top: '#e23a3a',
      hatc: '#f2be2c',
    });
    const photographingDad = addBystander(scene, {
      x: -5.6,
      z: 11.6,
      top: '#33415c',
      hatc: '#c4121a',
      height: 1.84,
      phone: 1,
    });
    const phoneRightGrip = aimHandAt([-0.02, 1.74, 0.38], [0, 1.66, 0], [-0.7, -1, 0.1]);
    const phoneLeftGrip = {
      ...handPoses.cameraGripLeft,
      handPoint: [0.055, 1.695, 0.365],
    };
    let time = 0;
    return {
      tick(sceneTime, dt) {
        time += Math.min(0.1, dt || 0);
        const litGroup = Math.floor(time * 1.4) % 3;
        lightGroups.forEach((lightGroup, i) => lightGroup.set(i == litGroup ? HIDDEN_PLACE : {}));
        const hop = Math.max(0, Math.sin(time * 6)) * 0.09;
        electrician.at(2.6 + 0.25 * Math.sin(time * 0.9), 10.6, 70 * Math.sin(time * 0.9), hop).pose({
          leftArm: [18, -4, 0],
          rightArm: [-12, -4, 0],
          leftElbow: 70,
          rightElbow: 84,
          torso: [6 * Math.sin(time * 3), 20 * Math.sin(time * 2.1), 8 * Math.sin(time * 2.6)],
          head: [10, -20 * Math.sin(time * 2.1), 0],
          leftLeg: [4, 1],
          rightLeg: [-2, 1],
          leftKnee: 10,
          rightKnee: 10,
        });
        mother.at(-3.4, 10.8, headingFromOffset(3.4, -10.8)).pose({
          ...namedPoses.up,
          rightGrip: handPoses.handOnHeart,
        });
        child.at(-2.5, 11, headingFromOffset(2.5, -11), Math.max(0, Math.sin(time * 5)) * 0.16).pose({
          ...namedPoses.up,
          leftArm: [158, 18, 0],
          rightArm: [158, 18, 0],
          leftElbow: 8,
          rightElbow: 8,
          leftKnee: 12,
          rightKnee: 12,
        });
        photographingDad.at(-5.6, 11.6, headingFromOffset(5.6, -11.6)).pose(
          poseWithHands(
            {
              ...namedPoses.up,
              torso: [-16, 0, 0],
              head: [-22, 0, 0],
            },
            phoneRightGrip,
            phoneLeftGrip,
          ),
        );
      },
    };
  },
};
