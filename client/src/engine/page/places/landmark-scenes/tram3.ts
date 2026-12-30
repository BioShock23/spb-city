import { glossColor, headingDegrees, makeCueTrigger, playSceneSound, signTexture } from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { mirrorHandPose, poseWithHands } from '../scene-kit.ts';
import { clamp01, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';

export const tram3Scene: Scene = {
  id: 'tram3',
  title: 'Все места заняты',
  words: 'трамвай бабушка сумки место петроградка куйбышева',
  x: 1376,
  y: 2312,
  yaw: 180,
  see: 240,
  near: 48,
  r: 30,
  size: 24,
  clear: 8,
  dist: 4.9,
  pitch: 5,
  note: 'Здесь сидит сумка, здесь её подруга, а у этой с утра спина болит. Постоите, молодёжь',
  build(stage) {
    const cue = makeCueTrigger();
    const tramRed = glossColor('#c4121a', 0.1);
    const tramCream = glossColor('#f2e9d4', 0.05);
    const tramDark = glossColor('#23262e');
    const chrome = glossColor('#c9ced3', 0.1);
    const seatBlue = glossColor('#2f5bb7');
    const floorY = 0.45;
    const seatXAt = (i: number) => -1.9 + i * 1.35;
    const seatZ = -2.35;
    stage.mesh(
      {
        z: -1.75,
      },
      (painter) => {
        painter.box(0, -0.02, -0.6, 16, 0.04, 0.09, glossColor('#6d7378', 0.1));
        painter.box(0, -0.02, 0.6, 16, 0.04, 0.09, glossColor('#6d7378', 0.1));
        painter.box(0.2, 0.28, 0, 9.4, floorY - 0.28, 2.3, tramDark);
        for (const bogieX of [-2.6, 2.9]) {
          for (const wheelOffset of [-0.55, 0.55]) {
            const wheelRing = (z: number) => {
              const ring = [];
              for (let i = 0; i < 14; i++) {
                const angle = (i / 14) * 6.2832;
                ring.push([bogieX + wheelOffset + Math.cos(angle) * 0.3, 0.3 + Math.sin(angle) * 0.3, z]);
              }
              return ring;
            };
            painter.loft([wheelRing(0.95), wheelRing(1.1)], glossColor('#3a3d40', 0.1), 1);
          }
        }
        painter.box(0.2, floorY, -1.12, 9.4, 2.45, 0.08, tramCream);
        for (let i = 0; i < 6; i++) {
          painter.box(-3.3 + i * 1.35, 1.55, -1.07, 1.1, 0.95, 0.03, glossColor('#7fb0d0', 0.1));
        }
        painter.box(0.2, 2.9, 0, 9.6, 0.42, 2.4, tramRed);
        painter.box(0.2, 3.32, 0, 8.6, 0.16, 1.7, tramCream);
        painter.box(0.2, 2.84, 0, 9.2, 0.05, 2.1, [0.9, 0.85, 0.7, 0.7]);
        painter.box(0.85, floorY, 1.12, 8.1, 0.32, 0.08, tramRed);
        painter.box(0.85, floorY + 0.32, 1.12, 8.1, 0.05, 0.1, tramCream);
        for (const postX of [-4.45, -3.2, 0.85, 4.9]) {
          painter.box(postX, floorY, 1.12, 0.12, 2.42, 0.12, tramRed);
        }
        for (const side of [-1, 1]) {
          painter.box(0.2 + side * 4.68, floorY, 0, 0.08, 2.4, 2.3, tramRed);
        }
        painter.box(-3.82, 0.18, 1.35, 1.1, 0.1, 0.45, chrome);
        painter.box(4.94, 0.55, 0.7, 0.05, 0.2, 0.3, [1, 0.95, 0.8, 0.9]);
        painter.cylinder(
          1.4,
          3.48,
          0,
          [
            [0.03, 0],
            [0.03, 0.7],
          ],
          tramDark,
          6,
        );
        painter.box(1.4, 4.15, 0, 0.08, 0.05, 1.5, tramDark);
        painter.box(0.85, 2.55, 0.5, 8, 0.04, 0.04, chrome);
        for (let i = 0; i < 5; i++) {
          const seatX = seatXAt(i);
          painter.box(seatX, floorY + 0.42, -0.62, 0.95, 0.1, 0.62, seatBlue);
          painter.box(seatX, floorY + 0.5, -0.95, 0.95, 0.62, 0.1, seatBlue);
          painter.box(seatX, floorY, -0.65, 0.1, 0.42, 0.4, chrome);
        }
      },
    );
    stage.panel(
      {
        x: 1,
        y: 2.93,
        z: -0.53,
        glow: 0.7,
      },
      4.2,
      0.36,
      signTexture(stage, 560, 48, '#101216', [['№ 3 · ПОСАДКИ НЕТ, ЕСТЬ СУМКИ', 31, '#ffcf3a']]),
    );
    for (let x = -4.2; x < 4.9; x += 1.1) {
      stage.solid(x, -1.7, 0.9);
    }
    const bagTextures = ['#c4121a', '#2f5bb7', '#1f7a4a', '#8b3fb0'].map((checkColor) =>
      stage.paintTexture(96, 80, (ctx, canvasWidth: number, canvasHeight: number) => {
        ctx.fillStyle = '#f4efe2';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = checkColor;
        for (let x = 0; x < canvasWidth; x += 24) {
          ctx.fillRect(x, 0, 12, canvasHeight);
        }
        for (let y = 0; y < canvasHeight; y += 20) {
          ctx.fillRect(0, y, canvasWidth, 10);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 2, canvasWidth, 3);
      }),
    );
    const bagColors = ['#c98a80', '#8ea2cc', '#8ab59c', '#b795c6'];
    const bags = bagTextures.map((bagTexture, i) => {
      const bagBone = stage.bone();
      stage.mesh(
        {
          bone: bagBone,
        },
        (painter) => {
          painter.box(0, 0, 0, 0.84, 0.72, 0.44, glossColor(bagColors[i]));
          for (const handleZ of [-0.1, 0.1]) {
            painter.box(0, 0.72, handleZ, 0.3, 0.12, 0.03, glossColor('#222222'));
          }
        },
      );
      stage.panel(
        {
          bone: bagBone,
          z: 0.226,
        },
        0.84,
        0.72,
        bagTexture,
      );
      stage.panel(
        {
          bone: bagBone,
          z: -0.226,
          a: 180,
        },
        0.84,
        0.72,
        bagTexture,
      );
      return bagBone;
    });
    const grandma = stage.man({
      x: -8,
      z: 0.6,
      height: 1.72,
      isFemale: 1,
      top: '#2f8a6a',
      coat: 2,
      fat: 0.9,
      hat: 'hood',
      hatc: '#ffd21c',
      legs: '#8a6a55',
      skirt: 1,
      skirtc: '#2f8a6a',
      shoes: '#4a2a1a',
      solid: false,
    });
    const passengers = ([
      [
        -6.4,
        0.4,
        {
          top: '#e9e7e0',
          pants: '#33415c',
        },
      ],
      [
        -7.3,
        0.5,
        {
          top: '#f08a5a',
          isFemale: 1,
          long: 1,
          hair: '#4a2a1a',
          pants: '#23262e',
        },
      ],
    ] as [number, number, PersonSpec][]).map(([standX, standZ, look]) => ({
      man: stage.man({
        ...look,
        x: standX,
        z: standZ,
        a: -90,
        solid: false,
      }),
      x: standX,
      z: standZ,
    }));
    const aisleZ = -1.25;
    const grandmaRoute = [
      [0, -5.6, 0.5],
      [0.5, -5.6, 0.5],
      [1.7, -3.8, 0.35],
      [2.2, -3.8, aisleZ],
      [6.4, seatXAt(4) - 0.1, aisleZ],
    ];
    const bagPlaceTime = (i: number) => 2.75 + i * 0.95;
    return {
      loop: 1,
      tick(time: number) {
        const cycleTime = Math.max(0, time) % 19;
        const isCycleEnd = cycleTime > 18;
        let fromPoint = grandmaRoute[0];
        let toPoint = grandmaRoute[0];
        for (let i = 0; i < grandmaRoute.length; i++) {
          if (cycleTime >= grandmaRoute[i][0]) {
            fromPoint = grandmaRoute[i];
            toPoint = grandmaRoute[i + 1] || grandmaRoute[i];
          }
        }
        const legT = toPoint == fromPoint ? 0 : clamp01((cycleTime - fromPoint[0]) / (toPoint[0] - fromPoint[0]));
        const grandmaX = lerp(fromPoint[1], toPoint[1], legT);
        const grandmaZ = lerp(fromPoint[2], toPoint[2], legT);
        const sitDown = smoothStepPose(cycleTime, 6.5, 7.1);
        const isWalking = toPoint != fromPoint && legT < 1 && cycleTime > 0.5;
        const aboardHeight = grandmaZ < 0.36 ? clamp01((0.6 - grandmaZ) / 0.25) : 0;
        const carryPose = {
          leftArm: [14, 34, 0],
          rightArm: [14, 34, 0],
          leftElbow: 14,
          rightElbow: 14,
          torso: [14, 0, 0],
        };
        let heading = isWalking ? headingDegrees(toPoint[1] - fromPoint[1], toPoint[2] - fromPoint[2]) : 0;
        if (cycleTime <= 0.5) {
          heading = -120;
        }
        if (sitDown > 0) {
          grandma.at(seatXAt(4), lerp(aisleZ, -2.33, sitDown), -90 * (1 - sitDown), floorY).pose(
            blendPoses(
              namedPoses.relax,
              cycleTime > 11.4 && cycleTime < 14.4
                ? poseWithHands(
                    {
                      ...namedPoses.sit,
                      rightArm: [90, 52, 0],
                      rightElbow: 6,
                      head: [-4, 46, 0],
                    },
                    null,
                    mirrorHandPose(handPoses.lapGrip),
                  )
                : poseWithHands(
                    {
                      ...namedPoses.sit,
                      head: [-6, 0, 4 * Math.sin(cycleTime * 2)],
                    },
                    handPoses.lapGrip,
                    mirrorHandPose(handPoses.lapGrip),
                  ),
              sitDown,
            ),
          );
        } else {
          const isPlacingBag = [0, 1, 2, 3].some((i) => Math.abs(cycleTime - bagPlaceTime(i)) < 0.22);
          grandma.at(grandmaX, grandmaZ, heading, floorY * aboardHeight).pose(
            isWalking
              ? makeWalkPose(
                  cycleTime * 2.3,
                  1.15,
                  isPlacingBag
                    ? {
                        ...carryPose,
                        rightArm: [96, -10, 0],
                        rightElbow: 6,
                      }
                    : carryPose,
                )
              : {
                  ...namedPoses.relax,
                  ...carryPose,
                },
          );
        }
        const leftHand = grandma.hand('L');
        const rightHand = grandma.hand('R');
        bags.forEach((bag, i) => {
          const placeT = clamp01((cycleTime - bagPlaceTime(i)) / 0.4);
          const eased = placeT * placeT * (3 - 2 * placeT);
          const hand = i == 2 ? rightHand : leftHand;
          const stackLift = [1.48, 0.74, 0, 0][i];
          const handX = hand.x;
          const handY = Math.max(floorY * aboardHeight + 0.02, hand.y - 0.82) + stackLift;
          const isPurse = i == 2;
          const handZ = hand.z + (isPurse ? 0.12 : -0.3);
          if (cycleTime < bagPlaceTime(i)) {
            bag.set({
              x: handX,
              y: handY,
              z: handZ,
              a: grandma.a * (isPurse ? 1 : 0),
              scale: isPurse ? 0.62 : 1,
              roll: isWalking ? (isPurse ? 7 : 3 + i) * Math.sin(cycleTime * 14 + i) : 0,
            });
          } else {
            bag.set({
              x: lerp(handX, seatXAt(i), eased),
              y:
                lerp(handY, floorY + 0.52, eased) +
                0.7 * Math.sin(eased * 3.14) +
                (eased >= 1
                  ? 0.03 * Math.max(0, Math.sin((cycleTime - bagPlaceTime(i)) * 16)) * Math.max(0, 1 - (cycleTime - bagPlaceTime(i)) * 1.2)
                  : 0),
              z: lerp(handZ, seatZ, eased),
              a: grandma.a * (isPurse ? 1 - eased : 0),
              scale: isPurse ? lerp(0.62, 1, eased) : 1,
            });
          }
        });
        for (let i = 0; i < 4; i++) {
          cue(time < 0 || cycleTime < 0.1 ? -1 : cycleTime, 'b' + i, bagPlaceTime(i) + 0.38, () =>
            playSceneSound(stage, (sound) => sound.bump(0.22)),
          );
        }
        passengers.forEach(({ man: passenger, x: standX, z: standZ }, i) => {
          const boardAt = 7.4 + i * 0.8;
          const aisleX = [0.1, -1.6][i];
          const route = [
            [boardAt, standX, standZ],
            [boardAt + 1.7, -3.8, 0.35],
            [boardAt + 2.2, -3.8, aisleZ + 0.1],
            [boardAt + 2.2 + (aisleX + 3.8) / 1.7, aisleX, aisleZ + 0.1],
          ];
          let fromPoint = route[0];
          let toPoint = route[0];
          for (let i = 0; i < 4; i++) {
            if (cycleTime >= route[i][0]) {
              fromPoint = route[i];
              toPoint = route[i + 1] || route[i];
            }
          }
          const legT = toPoint == fromPoint ? 0 : clamp01((cycleTime - fromPoint[0]) / (toPoint[0] - fromPoint[0]));
          const passengerX = lerp(fromPoint[1], toPoint[1], legT);
          const passengerZ = lerp(fromPoint[2], toPoint[2], legT);
          const isWalking = toPoint != fromPoint;
          const isAboard = passengerZ < 0.36 ? 1 : 0;
          const isShowing = i == 0 && cycleTime > 11.2 && cycleTime < 14.2;
          passenger
            .at(
              passengerX,
              passengerZ,
              isWalking
                ? headingDegrees(toPoint[1] - fromPoint[1], toPoint[2] - fromPoint[2])
                : cycleTime < boardAt
                  ? -90
                  : isShowing
                    ? 150
                    : i
                      ? -20
                      : 10,
              floorY * isAboard,
            )
            .pose(
              isWalking
                ? makeWalkPose(cycleTime * 1.2, 0.8)
                : cycleTime < boardAt
                  ? {
                      ...namedPoses.relax,
                      head: [0, cycleTime > 2.4 ? -30 : 0, 0],
                    }
                  : isShowing
                    ? poseWithHands(
                        {
                          ...namedPoses.relax,
                          head: [14, 0, 0],
                        },
                        handPoses.showHand,
                      )
                    : {
                        ...namedPoses.relax,
                        rightArm: [158, 10, 0],
                        rightElbow: 22,
                        head: [18, 0, 6],
                      },
            );
        });
      },
    };
  },
};
