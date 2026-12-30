import { DEGREE, HIDDEN_PLACE, addSignPanel, addSphereShape, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { TAU, addHardHat, addTrafficCone, clampNonNegative, normalizeVector, twoHandShaftGrip } from './kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';

export const manLocalToScene = (man: PosedPerson, point: number[]) => {
  const headingRad = man.a * man.yawSign * DEGREE;
  const c = Math.cos(headingRad);
  const s = Math.sin(headingRad);
  return [
    man.x + man.heightScale * (point[0] * c - point[2] * s),
    man.y + man.heightScale * point[1],
    man.z + man.heightScale * (point[0] * s + point[2] * c),
  ];
};

export const lerpPoint = (from: number[], to: number[], t: number) => from.map((component: number, i: number) => lerp(component, to[i], t));

export const aimBone = (bone: Bone, from: number[], to: number[]) => {
  const direction = normalizeVector([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  bone.set({
    x: from[0],
    y: from[1],
    z: from[2],
    a: -Math.atan2(direction[0], direction[2]) / DEGREE,
    pitch: Math.acos(clampUnit(direction[1], -1, 1)) / DEGREE,
  });
};

export const sixScene: Scene = {
  id: 'six',
  title: 'Один копает, шестеро смотрят',
  words: ['стройка', 'каски', 'копает', 'рабочие', 'яма', 'лиговка', 'ремонт'],
  x: 2407,
  y: -1887,
  yaw: 197,
  cameraView: [0, 8.6, 0, -1, 1],
  size: 20,
  clear: 8,
  note: 'Копает один, шестеро смотрят. Уйти нельзя: вдруг выкопает без них.',
  build(stage) {
    const soilDark = linearColor('#5a4030');
    const soilLight = linearColor('#6e5240');
    stage.mesh({}, (painter) => {
      painter.cylinder(
        0,
        0.012,
        0.7,
        [
          [1.15, 0],
          [0, 0.006],
        ],
        linearColor('#0f0b08'),
        18,
        1.15,
        0.8,
      );
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * TAU;
        addSphereShape(
          painter,
          Math.cos(angle) * 1.38,
          0.03,
          0.7 + Math.sin(angle) * 0.98,
          0.17 + 0.06 * (i % 3),
          i % 2 ? soilDark : soilLight,
          6,
          0.7,
        );
      }
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.4;
        const spread = 0.14 * i ** 0.62;
        addSphereShape(
          painter,
          2.7 + Math.cos(angle) * spread * 1.1,
          0.62 - spread * 0.55,
          0.9 + Math.sin(angle) * spread * 0.8,
          0.42 - 0.012 * i,
          i % 2 ? soilDark : soilLight,
          7,
          0.8,
        );
      }
      for (const x of [-4.2, 4.6]) {
        for (const side of [-1, 1]) {
          painter.box(x + side * 0.7, 0, -0.9, 0.06, 1.05, 0.06, linearColor('#b8bcc0'));
        }
      }
      for (const x of [-4.2, 4.6]) {
        for (let i = 0; i < 7; i++) {
          painter.box(x - 0.6 + i * 0.2, 0.68, -0.9, 0.2, 0.24, 0.03, linearColor(i % 2 ? '#f4f4f0' : '#d8231a'));
        }
      }
    });
    addTrafficCone(stage, -2.2, 2.2);
    addTrafficCone(stage, 2, 2.4);
    const makeScoreSign = (watcherCount: number) => {
      const bone = stage.bone(HIDDEN_PLACE);
      addSignPanel(
        stage,
        {
          bone,
        },
        2.5,
        1.35,
        `\u041A\u041E\u041F\u0410\u0415\u0422: 1
\u0421\u041C\u041E\u0422\u0420\u042F\u0422: ` + watcherCount,
        {
          background: '#0f5c9c',
          textColor: '#ffffff',
          edge: '#ffffff',
        },
      );
      return bone;
    };
    const signSix = makeScoreSign(6);
    const signSeven = makeScoreSign(7);
    stage.mesh(
      {
        x: -4.2,
        z: 0.3,
        a: -16,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1, 0, -0.05, 0.07, 2.2, 0.07, linearColor('#8d9094'));
        }
      },
    );
    const digger = stage.man({
      x: 0,
      z: 0.7,
      y: -0.72,
      level: 0,
      a: 20,
      top: '#ff6a13',
      vest: '#ff8a2a',
      stripe: '#f4f4e8',
      pants: '#2b3038',
      glove: '#d8c9a0',
      rightHandPose: 1,
      leftHandPose: 1,
      solid: false,
    });
    addHardHat(stage, digger, '#f2b705');
    const shovelBone = stage.bone();
    stage.mesh(
      {
        bone: shovelBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.7,
          0,
          [
            [0.02, 0],
            [0.02, 1.3],
          ],
          linearColor('#b08a55'),
          6,
        );
        painter.box(0, -1.05, 0.02, 0.3, 0.38, 0.03, linearColor('#7a8086', 0.1));
      },
    );
    const dirtClods = [0, 1].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          addSphereShape(painter, 0, 0, 0, 0.15, soilDark, 7);
          addSphereShape(painter, 0.12, 0.05, 0.04, 0.1, soilLight, 6);
        },
      );
      return bone;
    });
    const watcherXs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
    const watchers = watcherXs.map((x, i) => {
      const watcher = stage.man({
        x,
        z: -0.95 - 0.35 * Math.cos(x * 0.5),
        a: -x * 9,
        top: ['#ff6a13', '#33415c', '#ff6a13', '#4a4a50', '#ff6a13', '#33415c'][i],
        vest: i % 2 ? '#c8d400' : '#ff8a2a',
        stripe: '#f4f4e8',
        pants: '#2b3038',
        fat: [0.6, 0.1, 0.4, 0.9, 0.2, 0.5][i],
        height: 1.68 + 0.05 * ((i * 3) % 4),
        beard: i % 3 == 1,
      });
      addHardHat(stage, watcher, ['#f4f4f0', '#f2b705', '#f2b705', '#f4f4f0', '#e8502a', '#2f6fc0'][i]);
      return watcher;
    });
    const foreman = stage.man({
      x: 7,
      z: -1,
      a: -90,
      top: '#22252b',
      coat: 1,
      pants: '#1b1c20',
      fat: 0.4,
      shoes: '#17181a',
    });
    addHardHat(stage, foreman, '#f4f4f0');
    stage.mesh(
      {
        man: foreman,
        hold: 'L',
      },
      (painter) => painter.box(0, -0.32, 0.05, 0.05, 0.34, 0.44, linearColor('#5a3018', 0.1)),
    );
    const moreLeftBubble = createThoughtSign(stage, 'Левее', 1.5);
    const couldHelpBubble = createThoughtSign(stage, 'Помогли бы…', 2.3);
    const mentallyBubble = createThoughtSign(stage, 'Мы мысленно', 2.4);
    const justLookingBubble = createThoughtSign(stage, 'Я посмотреть', 2.5);
    const digPeriod = 1.7;
    return {
      tick(time: number) {
        time = loopTime(time, 28);
        const clock = clampNonNegative(time);
        const digPhase = (clock % digPeriod) / digPeriod;
        const isDigging = clock < 10.2 || clock > 17;
        const stab = isDigging ? rampUpDown(digPhase, 0, 0.22, 0.3, 0.45) : 0;
        const toss = isDigging ? rampUpDown(digPhase, 0.42, 0.6, 0.66, 0.95) : 0;
        const isResting = 1 - (isDigging ? 1 : 0);
        const rightPoint = lerpPoint(lerpPoint([-0.12, 1.12, 0.24], [-0.12, 1, 0.4], stab), [-0.2, 1.06, 0.2], toss);
        const leftPoint = lerpPoint(lerpPoint([0.06, 0.84, 0.44], [0.05, 0.68, 0.54], stab), [0.08, 1.2, 0.5], toss);
        digger.at(0, 0.7, lerp(20, 75, toss), -0.72);
        digger.pose(
          isDigging
            ? {
                ...twoHandShaftGrip(rightPoint, leftPoint),
                torso: [lerp(16, 46, stab) - 10 * toss, 0, 0],
                head: [6, 0, 0],
                leftLeg: [10, 6],
                rightLeg: [-8, 6],
                leftKnee: 10,
                rightKnee: 8,
              }
            : {
                ...composePose(
                  {
                    ...namedPoses.relax,
                    head: [-20, clock > 12 ? -10 : 0, 0],
                    torso: [-6, 0, 0],
                  },
                  clock < 12 ? handPoses.saluteHand : handPoses.handOnHip,
                ),
                leftGrip: handPoses.hold(digger, 1, [0.7, 0.62, 1], [0.14, 1, 0], [0.25, 0, 1], [0.6, -0.8, -0.6]),
              },
        );
        digger.y = -0.72;
        if (isDigging) {
          const topPoint = manLocalToScene(digger, rightPoint);
          const bladePoint = manLocalToScene(digger, leftPoint);
          const shaftDirection = normalizeVector([topPoint[0] - bladePoint[0], topPoint[1] - bladePoint[1], topPoint[2] - bladePoint[2]]);
          aimBone(
            shovelBone,
            [topPoint[0] - shaftDirection[0] * 0.5, topPoint[1] - shaftDirection[1] * 0.5, topPoint[2] - shaftDirection[2] * 0.5],
            topPoint,
          );
        } else {
          shovelBone.set({
            x: 0.75,
            y: 1.02,
            z: 1,
            pitch: 0,
            roll: -8,
          });
        }
        const clodT = clampUnit((digPhase - 0.6) / 0.4);
        const isClodFlying = isDigging && digPhase > 0.6 && clock > 1 ? 1 : 0;
        const clodX = lerp(0.8, 2.7, clodT);
        const clodY = lerp(0.75, 0.75, clodT) + 4 * 1.35 * clodT * (1 - clodT);
        dirtClods[0].set(
          isClodFlying
            ? {
                x: clodX,
                y: clodY,
                z: 0.9,
                roll: clodT * 300,
              }
            : HIDDEN_PLACE,
        );
        const lookX = isClodFlying ? clodX : 0;
        const lookY = isClodFlying ? clodY : 0.2;
        const turnToForeman = rampUpDown(clock, 13.2, 13.7, 16.2, 16.8);
        watchers.forEach((watcher, i) => {
          const z = -0.95 - 0.35 * Math.cos(watcherXs[i] * 0.5);
          const dx = lookX - watcherXs[i];
          const dz = 0.8 - z;
          const lookYaw = Math.atan2(dx, dz) / DEGREE + watcherXs[i] * 9;
          const isAdvising = i == 0 && isDigging ? rampUpDown(clock, 4, 4.3, 6, 6.4) : 0;
          const stance = [namedPoses.belt, namedPoses.crossed, namedPoses.pockets, namedPoses.belt, namedPoses.crossed, namedPoses.pockets][
            i
          ];
          watcher.at(watcherXs[i], z, -watcherXs[i] * 9 + turnToForeman * (i < 3 ? -150 : 150));
          watcher.pose(
            blendPoses(
              {
                ...stance,
                torso: [10 + (isDigging ? 0 : 8), clampUnit(lookYaw, -24, 24), 0],
                head: [24 - (20 * lookY) / 2, clampUnit(lookYaw, -55, 55) * 0.8, 0],
              },
              isAdvising
                ? composePose(
                    {
                      torso: [10, 0, 0],
                    },
                    {
                      ...handPoses.showHand,
                      handPoint: [-0.26, 1.18, 0.52],
                      fingerDirection: [-0.2, -0.25, 1],
                    },
                  )
                : {
                    ...namedPoses.relax,
                    head: [-24, 0, 0],
                    torso: [-3, 0, 0],
                  },
              Math.max(isAdvising, turnToForeman),
            ),
          );
        });
        const arrive = smoothStepPose(clock, 16.5, 19.4);
        const leave = smoothStepPose(clock, 25, 28);
        const foremanX = lerp(lerp(8.5, 3.7, arrive), 8.5, leave);
        foreman.at(foremanX, -0.35, leave > 0 ? 90 : arrive < 1 ? -90 : -48).pose(
          (arrive > 0 && arrive < 1) || leave > 0
            ? makeWalkPose(foremanX / 1.5, 1)
            : {
                ...namedPoses.belt,
                head: [18, clampUnit((lookX - foremanX) * 12 + 48, -40, 40), 0],
                torso: [8, 0, 0],
              },
        );
        const isForemanWatching = clock > 19.4 && clock < 25.4;
        const signPop = 1 + 0.12 * rampUpDown(clock, 19.4, 19.5, 19.6, 19.9);
        const signPlacement = {
          x: -4.2,
          y: 0.95,
          z: 0.3,
          a: -16,
          scale: signPop,
        };
        signSix.set(isForemanWatching ? HIDDEN_PLACE : signPlacement);
        signSeven.set(isForemanWatching ? signPlacement : HIDDEN_PLACE);
        moreLeftBubble.show(-2.5, 2, -0.8, rampUpDown(clock, 4, 4.3, 6.2, 6.5));
        couldHelpBubble.show(0.1, 1.35, 1, rampUpDown(clock, 10.8, 11.1, 13.2, 13.5));
        mentallyBubble.show(0.4, 2.05, -1, rampUpDown(clock, 13.8, 14.1, 16.3, 16.6));
        justLookingBubble.show(3.6, 2.05, -0.3, rampUpDown(clock, 19.8, 20.1, 23, 23.4));
      },
    };
  },
};
