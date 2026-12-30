import {
  addAirBone,
  addPaintedBone,
  addSoftPuff,
  addTaperedTube,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  lerpColor,
  loftRings,
  playSceneSound,
  setBoneFade,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSphereShape, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const dominoScene: Scene = {
  id: 'domino',
  win: 1,
  title: 'Ёлочное домино на Московской',
  words: 'ёлки домино московская площадь новый год монтажники неваляшка звезда',
  x: 372,
  y: -9698,
  yaw: 180,
  see: 900,
  near: 260,
  r: 95,
  size: 70,
  lastShadowCascade: 1,
  from: viewpointToward(374, -9754, 366, -9698, 9),
  note: 'Главную ёлку ставят в декабре и убирают в январе. Как именно она ложится, обычно не показывают',
  build(scene) {
    const once = createOnceTrigger();
    const TREE_COUNT = 13;
    const treeHeights = [...Array(TREE_COUNT)].map((unusedTree, sizeIndex) => 1.9 * Math.pow(1.205, sizeIndex));
    const treePositions: number[] = [];
    let nextX = -31;
    for (let placeIndex = 0; placeIndex < TREE_COUNT; placeIndex++) {
      treePositions.push(nextX);
      nextX += treeHeights[placeIndex] * 0.4 + treeHeights[Math.min(TREE_COUNT - 1, placeIndex + 1)] * 0.12;
    }
    const needleColors = [
      [0.05, 0.17, 0.09],
      [0.07, 0.22, 0.12],
    ];
    const baubleColors = [
      [0.85, 0.08, 0.1, 0.7],
      [0.95, 0.72, 0.12, 0.7],
      [0.12, 0.4, 0.95, 0.7],
      [0.9, 0.3, 0.65, 0.7],
    ];
    const trees = treeHeights.map((treeHeight, treeIndex) => {
      const treeBone = scene.bone();
      scene.mesh(
        {
          bone: treeBone,
        },
        (treeBuilder) => {
          const crownRadius = treeHeight * 0.19;
          const tierCount = treeIndex > 7 ? 6 : treeIndex > 3 ? 5 : 4;
          const sideCount = treeIndex > 9 ? 16 : treeIndex > 5 ? 12 : 10;
          addSphereShape(treeBuilder, 0, treeHeight * 0.045, 0, treeHeight * 0.075, linearColor('#c4121a', 0.12), 12, 0.62);
          treeBuilder.cylinder(
            0,
            treeHeight * 0.05,
            0,
            [
              [treeHeight * 0.022, 0],
              [treeHeight * 0.02, treeHeight * 0.1],
            ],
            linearColor('#5a3a20'),
            7,
          );
          for (let tierIndex = 0; tierIndex < tierCount; tierIndex++) {
            const tierY = treeHeight * (0.12 + (0.8 * tierIndex) / tierCount);
            const tierRadius = crownRadius * (1 - (tierIndex / tierCount) * 0.82);
            const tierHeight = ((treeHeight * 0.8) / tierCount) * 1.65;
            loftRings(
              treeBuilder,
              [
                [0, 1],
                [0.3, 0.72],
                [0.7, 0.35],
                [1, 0.06],
              ].map(([heightShare, widthShare]) => {
                const ring = [];
                for (let i = 0; i < sideCount; i++) {
                  const angle = (i / sideCount) * 2 * Math.PI;
                  const spikiness = heightShare < 0.1 ? 1 + 0.13 * (i % 2 ? 1 : -1) : 1;
                  ring.push([
                    Math.cos(angle) * tierRadius * widthShare * spikiness,
                    tierY + heightShare * tierHeight - (heightShare < 0.1 && i % 2 ? tierHeight * 0.1 : 0),
                    Math.sin(angle) * tierRadius * widthShare * spikiness,
                  ]);
                }
                return ring;
              }),
              (share: number) => [...lerpColor(needleColors[1], needleColors[0], share), 0],
            );
            loftRings(
              treeBuilder,
              [
                [0.16, 0.88],
                [0.36, 0.7],
              ].map(([snowShare, snowWidth]) =>
                ellipseRing(
                  [0, tierY + snowShare * tierHeight, 0],
                  [tierRadius * snowWidth, 0, 0],
                  [0, 0, tierRadius * snowWidth],
                  sideCount,
                ),
              ),
              () => [0.82, 0.87, 0.93, 0],
            );
          }
          const baubleCount = 5 + treeIndex * 2;
          for (let baubleIndex = 0; baubleIndex < baubleCount; baubleIndex++) {
            const baubleShare = baubleIndex / baubleCount;
            const baubleAngle = baubleIndex * 2.4;
            const baubleY = treeHeight * (0.15 + 0.74 * baubleShare);
            const baubleRadius = crownRadius * (1 - baubleShare * 0.84) * 0.93;
            addSphereShape(
              treeBuilder,
              Math.cos(baubleAngle) * baubleRadius,
              baubleY,
              Math.sin(baubleAngle) * baubleRadius,
              treeHeight * 0.016 + 0.03,
              baubleColors[baubleIndex % 4],
              5,
            );
          }
          const starRadius = treeHeight * 0.045;
          for (let rayIndex = 0; rayIndex < 5; rayIndex++) {
            const rayAngle = (rayIndex / 5) * 2 * Math.PI + Math.PI / 2;
            addTaperedTube(
              treeBuilder,
              [
                [0, treeHeight * 0.985, 0],
                [Math.cos(rayAngle) * starRadius, treeHeight * 0.985 + Math.sin(rayAngle) * starRadius, 0],
              ],
              [starRadius * 0.32, 0.01],
              () => [1, 0.8, 0.2, 0.95],
              3,
            );
          }
        },
      );
      return treeBone;
    });
    const worker = scene.man({
      x: -34,
      z: 0.6,
      a: -90,
      top: '#e8701a',
      vest: '#ffd21c',
      stripe: '#eee',
      hat: 'beanie',
      hatc: '#c4121a',
      fat: 0.5,
      height: 1.8,
      yawSign: 1,
    });
    const lastBauble = addPaintedBone(scene, (baubleBuilder) => addSphereShape(baubleBuilder, 0, 0, 0, 0.12, [0.95, 0.1, 0.12, 0.7], 8));
    const foreman = scene.man({
      top: '#33507a',
      coat: 1,
      hat: 'helm' as HatKind,
      hatc: '#f4f2ea',
      fat: 1,
      height: 1.85,
      yawSign: 1,
      solid: false,
    });
    const snowPuffs = [...Array(12)].map(() =>
      addAirBone(scene, (puffBuilder) => {
        addSoftPuff(puffBuilder, 0, 0, 0, 1.2, [0.9, 0.93, 0.98, 0.8], 10);
        addSoftPuff(puffBuilder, 0.6, 0.2, 0.4, 0.85, [0.9, 0.93, 0.98, 0.75], 8);
      }),
    );
    const lastTreeX = treePositions[TREE_COUNT - 1];
    const lastTreeHeight = treeHeights[TREE_COUNT - 1];
    const rolyDiscBone = scene.bone();
    const stopperX = lastTreeX + lastTreeHeight * 0.93;
    scene.mesh({}, (stopperBuilder) => {
      for (const postZ of [-2.4, 2.4]) {
        stopperBuilder.box(stopperX + 0.6, 0, postZ, 0.35, 4.6, 0.35, linearColor('#7a5028'));
      }
      stopperBuilder.box(stopperX + 0.6, 4.5, 0, 0.4, 0.4, 5.4, linearColor('#7a5028'));
    });
    scene.mesh(
      {
        bone: rolyDiscBone,
      },
      (discBuilder) => {
        discBuilder.cylinder(
          0,
          0,
          0,
          [
            [0, -0.12],
            [1.75, -0.1],
            [1.85, 0],
            [1.75, 0.1],
            [0.5, 0.13],
            [0.4, 0.3],
            [0, 0.3],
          ],
          linearColor('#d9a52a', 0.15),
          20,
        );
      },
    );
    const lastBaubleSign = createSpeechSign(
      scene,
      `\u041F\u041E\u0421\u041B\u0415\u0414\u041D\u0418\u0419
\u0428\u0410\u0420\u0418\u041A...`,
      2.5,
      0.9,
    );
    const oopsSign = createSpeechSign(scene, 'ОЙ', 1.5, 0.6);
    const newYearSign = createSpeechSign(scene, 'С НОВЫМ ГОДОМ!', 8, 2.4);
    const redoSign = createSpeechSign(scene, 'ПЕРЕДЕЛАТЬ', 2.7, 0.8);
    const FALL_START = 5;
    const fallTimes = [FALL_START];
    for (let timeIndex = 0; timeIndex < TREE_COUNT - 1; timeIndex++) {
      fallTimes.push(fallTimes[timeIndex] + 0.3 * Math.sqrt(treeHeights[timeIndex] / 2.2) * 0.62 + 0.1);
    }
    const crashTime = fallTimes[TREE_COUNT - 1] + 1.42;
    return {
      loop: 1,
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? 0 : time % 31;
        const riseStart = crashTime + 7.5;
        trees.forEach((treeBone, treeNumber) => {
          const fallAge = cycle - fallTimes[treeNumber];
          const height = treeHeights[treeNumber];
          const fallSpeed = Math.sqrt(14 / height);
          const maxTilt = treeNumber == TREE_COUNT - 1 ? 83 : 66;
          let tilt = 0;
          if (fallAge > 0) {
            tilt = Math.min(maxTilt, 2.4 * (Math.cosh(Math.min(fallAge * fallSpeed * 1.35, 6)) - 1) + fallAge * 7 * fallSpeed);
            if (tilt >= maxTilt) {
              tilt = maxTilt;
            }
          }
          if (treeNumber == TREE_COUNT - 1 && cycle > crashTime) {
            const sinceCrash = cycle - crashTime;
            tilt = maxTilt - 7 * Math.abs(Math.sin(sinceCrash * 5)) * Math.exp(-sinceCrash * 2.2);
          }
          const riseAge = cycle - riseStart - (TREE_COUNT - 1 - treeNumber) * 0.12;
          if (riseAge > 0) {
            const riseDuration = 2.2 * Math.sqrt(height / 8) + 0.7;
            const riseShare = Math.min(1, riseAge / riseDuration);
            tilt = riseShare < 1 ? tilt * (0.5 + 0.5 * Math.cos(Math.PI * riseShare)) : 0;
            if (riseShare >= 1) {
              const settleTime = riseAge - riseDuration;
              tilt = -13 * Math.sin(settleTime * fallSpeed * 1.9) * Math.exp(-settleTime * 1.1);
            }
          }
          if (cycle < FALL_START) {
            tilt = 0.8 * Math.sin(clock * 1.3 + treeNumber * 0.7) * (1 - smoothStepPose(cycle, FALL_START - 1, FALL_START));
          }
          treeBone.set({
            x: treePositions[treeNumber],
            y: 0,
            z: 0,
            roll: -tilt,
          });
        });
        once(time < 0 ? -1 : cycle, 'g', crashTime, () =>
          playSceneSound(scene, 320, (crashSounds) => {
            crashSounds.boom(60);
            crashSounds.sub1('chime');
          }),
        );
        for (let bumpIndex = 3; bumpIndex < TREE_COUNT; bumpIndex += 3) {
          once(time < 0 ? -1 : cycle, 'i' + bumpIndex, fallTimes[bumpIndex], () =>
            playSceneSound(scene, 220, (bumpSounds) => bumpSounds.bump(0.5)),
          );
        }
        const sinceImpact = cycle - crashTime;
        rolyDiscBone.set({
          x: stopperX + 0.6,
          y: 2.5,
          z: 0,
          roll: 90 + (sinceImpact > 0 ? 26 * Math.sin(sinceImpact * 5) * Math.exp(-sinceImpact * 0.7) : 0),
        });
        snowPuffs.forEach((snowPuff, puffIndex) => {
          const puffAge = sinceImpact - 0.02 * puffIndex;
          if (puffAge < 0 || puffAge > 3) {
            return snowPuff.set(HIDDEN_PLACE);
          }
          const puffAngle = (puffIndex / 12) * 2 * Math.PI;
          const puffSpread = 1 - Math.exp(-puffAge * 2);
          snowPuff.set({
            x: lastTreeX + lastTreeHeight * 0.55 + Math.cos(puffAngle) * (lastTreeHeight * 0.42 + 4 * puffSpread),
            y: 0.6 + 2.4 * puffSpread,
            z: Math.sin(puffAngle) * (3 + 6 * puffSpread),
            scale: 0.8 + 2.6 * puffSpread,
          });
          setBoneFade(scene, snowPuff, 1 - puffAge / 3);
        });
        const isHanging = cycle < 4.6;
        const handHeight = 1.52 + 0.04 * Math.sin(cycle * 2.5);
        worker
          .at(
            -34 +
              (cycle > 5 && cycle < 8
                ? -1.6 * smoothStepPose(cycle, 5, 5.8)
                : cycle >= 8 && cycle < 25
                  ? -1.6
                  : cycle >= 25
                    ? -1.6 * (1 - smoothStepPose(cycle, 25, 27))
                    : 0),
            0.6,
            -90,
          )
          .pose(
            isHanging
              ? composePose(
                  'relax',
                  {
                    handPoint: [-0.135, handHeight, 0.44],
                    fingerDirection: [0.15, 0.6, 0.8],
                    palmNormal: [1, 0, -0.1],
                    elbowDirection: [-0.8, -1, -0.1],
                  },
                  {
                    handPoint: [0.135, handHeight, 0.44],
                    fingerDirection: [-0.15, 0.6, 0.8],
                    palmNormal: [-1, 0, -0.1],
                    elbowDirection: [0.8, -1, -0.1],
                  },
                  {
                    head: [-4, 0, 0],
                    torso: [6, 0, 0],
                  },
                )
              : cycle < crashTime + 1
                ? composePose('relax', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead), {
                    torso: [-6, 0, 0],
                  })
                : cycle < 25
                  ? {
                      ...namedPoses.hands,
                      dy: 0.2 * Math.abs(Math.sin(cycle * 7)),
                      free: 1,
                    }
                  : namedPoses.relax,
          );
        const handsPoint = worker.hand('R').lerp(worker.hand('L'), 0.5);
        lastBauble.set(
          cycle < 4.7
            ? {
                x: handsPoint.x,
                y: handsPoint.y,
                z: handsPoint.z,
              }
            : {
                x: treePositions[0] - 0.75,
                y: Math.max(0.12, 1.5 - 4.9 * (cycle - 4.7) ** 2),
                z: 0.4,
              },
        );
        const workerHead = worker.head();
        lastBaubleSign.show(workerHead.x, workerHead.y + 0.35, workerHead.z, rampUpDown(cycle, 1.4, 1.8, 4.2, 4.5));
        oopsSign.show(workerHead.x, workerHead.y + 0.35, workerHead.z, rampUpDown(cycle, 5.6, 5.8, 8.4, 8.8));
        newYearSign.show(stopperX - 3, 8.5, 0, rampUpDown(cycle, crashTime + 0.2, crashTime + 0.5, crashTime + 5, crashTime + 5.5));
        foreman
          .at(-38.6, 2.4, -70, 0)
          .pose(
            cycle > crashTime + 3 && cycle < crashTime + 8
              ? composePose('relax', handPoses.showHand, handPoses.toLeftHand(handPoses.handOnHip))
              : composePose('relax', handPoses.handOnHip, handPoses.toLeftHand(handPoses.handOnHip)),
          );
        const foremanHead = foreman.head();
        redoSign.show(
          foremanHead.x,
          foremanHead.y + 0.35,
          foremanHead.z,
          rampUpDown(cycle, crashTime + 3, crashTime + 3.4, crashTime + 7, crashTime + 7.4),
        );
      },
    };
  },
};
