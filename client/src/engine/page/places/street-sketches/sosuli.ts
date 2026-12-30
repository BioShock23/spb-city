import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createShaft,
  createThoughtSign,
  isWinterScene,
  linearColor,
  loopTime,
  poseWithHands,
  rampUpDown,
  slantedShaft,
  slantedShaftHands,
} from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { addBroom, createCat } from '../scene-props.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Grip } from '../../people/pose-library.ts';

export const sosuliScene: Scene = {
  id: 'sosuli',
  title: 'Сосули и лазер',
  words: ['сосулька', 'сосульки', 'сосули', 'лазер', 'дворник'],
  x: 401,
  y: -101,
  yaw: 104,
  cameraView: [2.8, 9.6, 0.8, -2, 5],
  clear: 9,
  note: 'В 2010-м сосули собирались резать лазером. Лазер так и не приехал, лом работает до сих пор.',
  build(stage) {
    const iceColor = [0.72, 0.86, 0.98, 0.1];
    const icicleZ = -2.35;
    const icicleCount = 13;
    const icicles: [Bone, number, number][] = [];
    const unusedList = [];
    stage.mesh(
      {
        y: 4.75,
        z: -2.55,
      },
      (ledgeMesh) => {
        ledgeMesh.box(0, 0, 0, 9.4, 0.16, 0.75, linearColor('#cfc6b4'));
        ledgeMesh.box(0, 0.16, 0, 9.6, 0.08, 0.85, linearColor('#6e7478', 0.1));
      },
    );
    const roofSnow = stage.bone();
    stage.mesh(
      {
        bone: roofSnow,
      },
      (snowMesh) => {
        for (let i = 0; i < 9; i++) {
          addSphereShape(snowMesh, -4.2 + i * 1.05, 5, -2.55, 0.55, [0.86, 0.9, 0.95, 0], 8, 0.42, 1.1, 0.75);
        }
      },
    );
    for (let i = 0; i < icicleCount; i++) {
      const icicle = stage.bone();
      const iceLength = [1.1, 0.7, 1.5, 0.9, 1.9, 1.2, 2.2, 1, 1.6, 0.8, 1.4, 1, 0.6][i];
      stage.mesh(
        {
          bone: icicle,
        },
        (icicleMesh) => {
          icicleMesh.cylinder(
            0,
            -iceLength,
            0,
            [
              [0, 0],
              [0.05, iceLength * 0.25],
              [0.1, iceLength * 0.55],
              [0.17, iceLength * 0.88],
              [0.24, iceLength],
            ],
            iceColor,
            8,
          );
          icicleMesh.cylinder(
            0.16,
            -iceLength * 0.5,
            0,
            [
              [0, 0],
              [0.06, iceLength * 0.3],
              [0.12, iceLength * 0.5],
            ],
            iceColor,
            6,
          );
        },
      );
      icicles.push([icicle, -4.2 + i * 0.7, iceLength]);
    }
    const shards: [Bone, number, number][] = [];
    for (let i = 0; i < 22; i++) {
      const shard = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: shard,
        },
        (shardMesh) => shardMesh.box(0, 0, 0, 0.14 + 0.03 * (i % 4), 0.1, 0.28, iceColor, 0.6, 0.6),
      );
      shards.push([shard, -4 + ((i * 37) % 80) / 10, -1.9 + ((i * 53) % 20) / 12]);
    }
    stage.mesh({}, (postsMesh) => {
      for (const x of [-5, -1.7, 1.7, 5]) {
        postsMesh.cylinder(
          x,
          0,
          -0.35,
          [
            [0.16, 0],
            [0.16, 0.05],
            [0.03, 0.06],
            [0.03, 1],
          ],
          linearColor('#b8bcc0'),
          8,
        );
      }
    });
    const tapeTexture = stage.paintTexture(512, 24, (painter, width, height) => {
      for (let i = 0; i < 32; i++) {
        painter.fillStyle = i % 2 ? '#d5261c' : '#ffffff';
        painter.beginPath();
        painter.moveTo(i * 16, height);
        painter.lineTo(i * 16 + 10, 0);
        painter.lineTo(i * 16 + 26, 0);
        painter.lineTo(i * 16 + 16, height);
        painter.fill();
      }
    });
    for (const y of [0.85, 0.55]) {
      stage.panel(
        {
          x: 0,
          y,
          z: -0.33,
          two: 1,
        },
        10,
        0.12,
        tapeTexture,
      );
    }
    const dangerSign = stage.bone();
    const laserSign = stage.bone();
    addSignPanel(
      stage,
      {
        bone: dangerSign,
        x: 0,
        y: 0.95,
        z: -0.28,
      },
      2.7,
      0.72,
      `\u041E\u0421\u0422\u041E\u0420\u041E\u0416\u041D\u041E
\u0421\u041E\u0421\u0423\u041B\u0418`,
      {
        background: '#f6c915',
        edge: '#17181a',
      },
    );
    addSignPanel(
      stage,
      {
        bone: laserSign,
        x: 0,
        y: 0.95,
        z: -0.28,
      },
      2.7,
      0.72,
      `\u041B\u0410\u0417\u0415\u0420
\u0416\u0414\u0401\u0422 \u0417\u0418\u041C\u0423`,
      {
        background: '#f6c915',
        edge: '#17181a',
      },
    );
    const laserGun = stage.bone();
    const metal = linearColor('#c9ced4', 0.1);
    const copper = linearColor('#b5642a', 0.1);
    stage.mesh(
      {
        x: 2.7,
        z: 2.1,
      },
      (cartMesh) => {
        cartMesh.box(0, 0.3, 0, 0.7, 0.45, 0.9, linearColor('#d8dcdf'));
        cartMesh.box(0, 0.42, 0.46, 0.5, 0.2, 0.02, linearColor('#1b2a20'));
        for (let i = 0; i < 4; i++) {
          cartMesh.box(-0.17 + i * 0.11, 0.48, 0.475, 0.06, 0.06, 0.02, [i % 2 ? 1 : 0.1, i % 2 ? 0.1 : 1, 0.1, 0.95]);
        }
        for (const x of [-0.38, 0.38]) {
          for (const z of [-0.3, 0.3]) {
            addTubePath(
              cartMesh,
              [
                [x - 0.05, 0.15, z],
                [x + 0.05, 0.15, z],
              ],
              0.15,
              linearColor('#17181a'),
              10,
            );
          }
        }
        cartMesh.cylinder(
          0,
          0.75,
          0,
          [
            [0.09, 0],
            [0.07, 0.45],
          ],
          metal,
          8,
        );
      },
    );
    stage.mesh(
      {
        bone: laserGun,
        pitch: 90,
      },
      (gunMesh) => {
        gunMesh.cylinder(
          0,
          -0.6,
          0,
          [
            [0.16, 0],
            [0.18, 0.05],
            [0.18, 0.6],
            [0.1, 0.7],
            [0.085, 1.5],
            [0.13, 1.55],
            [0.13, 1.62],
            [0.05, 1.63],
          ],
          metal,
          12,
        );
        for (let i = 0; i < 6; i++) {
          gunMesh.cylinder(
            0,
            0.2 + i * 0.11,
            0,
            [
              [0.1, 0],
              [0.15, 0.02],
              [0.15, 0.05],
              [0.1, 0.07],
            ],
            copper,
            10,
          );
        }
        gunMesh.cylinder(
          0,
          1,
          0,
          [
            [0.055, 0],
            [0.055, 0.06],
          ],
          [0.2, 1, 0.3, 0.95],
          8,
        );
        addTubePath(
          gunMesh,
          [
            [-0.3, -0.42, 0],
            [0.3, -0.42, 0],
          ],
          0.022,
          linearColor('#17181a'),
          6,
        );
      },
    );
    const beam = stage.bone(HIDDEN_PLACE);
    const beamDot = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: beam,
      },
      (beamMesh) =>
        beamMesh.cylinder(
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.05, 1],
          ],
          [0.12, 1, 0.2, 0.95],
          6,
        ),
    );
    stage.mesh(
      {
        bone: beamDot,
      },
      (dotMesh) => addSphereShape(dotMesh, 0, 0, 0, 0.16, [0.25, 1, 0.35, 0.95], 8),
    );
    const professor = stage.man({
      x: 3.6,
      z: 1.9,
      a: -120,
      top: '#f1f1ee',
      coat: 1,
      pants: '#50555e',
      hair: '#dcd8d0',
      skin: '#e2b795',
      height: 1.72,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    stage.mesh(
      {
        man: professor,
        hold: 'head',
      },
      (hairMesh) => {
        for (let i = 0; i < 9; i++) {
          const angle = i * 0.7;
          addTubePath(
            hairMesh,
            [
              [Math.cos(angle) * 0.07, 0.06, Math.sin(angle) * 0.05 - 0.03],
              [Math.cos(angle) * 0.17, 0.17 + 0.03 * (i % 3), Math.sin(angle) * 0.14 - 0.05],
            ],
            [0.03, 0.004],
            linearColor('#e8e4da'),
            4,
          );
        }
        for (const side of [-1, 1]) {
          hairMesh.cylinder(
            side * 0.045,
            -0.005,
            0.1,
            [
              [0.045, -0.03],
              [0.045, 0.03],
            ],
            [0.08, 0.5, 0.15, 0.1],
            8,
            1,
            0.7,
          );
        }
        hairMesh.box(0, 0, 0.02, 0.2, 0.035, 0.17, linearColor('#17181a'));
      },
    );
    const janitor = stage.man({
      x: -3.2,
      z: 0.9,
      a: 160,
      top: '#4a5560',
      pants: '#2b3038',
      vest: '#ff6a13',
      stripe: '#e8e8e0',
      hat: 'beanie',
      hatc: '#2b3038',
      glove: '#6b5a3a',
      beard: 1,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const crowbar = stage.bone();
    stage.mesh(
      {
        bone: crowbar,
      },
      (crowbarMesh) =>
        crowbarMesh.cylinder(
          0,
          -0.55,
          0,
          [
            [0.005, 0],
            [0.025, 0.06],
            [0.022, 1.5],
            [0.03, 1.55],
          ],
          linearColor('#3a3f45', 0.1),
          7,
        ),
    );
    const broom = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: broom,
      },
      (broomMesh) => addBroom(broomMesh),
    );
    stage.mesh(
      {
        x: -4.6,
        z: -2.7,
      },
      (pipeMesh) => {
        pipeMesh.cylinder(
          0,
          0.35,
          0,
          [
            [0.09, 0],
            [0.09, 5],
          ],
          linearColor('#9aa0a2', 0.1),
          8,
        );
        addTubePath(
          pipeMesh,
          [
            [0, 0.4, 0],
            [0, 0.2, 0.1],
            [0, 0.15, 0.3],
          ],
          0.09,
          linearColor('#9aa0a2', 0.1),
          8,
        );
      },
    );
    const cat = createCat(
      stage,
      {
        x: 0,
        z: 1.6,
      },
      '#8b8d92',
      {
        stand: 1,
      },
    );
    const littleMoreBubble = createThoughtSign(stage, 'Ещё чуть-чуть…', 2.6);
    const giveBubble = createThoughtSign(stage, 'Дай сюда', 1.9);
    const whereBubble = createThoughtSign(stage, 'Ну где же вы…', 2.3);
    const aimGun = (targetX: number, targetY: number, targetZ: number) => {
      const dx = targetX - 2.7;
      const dy = targetY - 1.42;
      const dz = targetZ - 2.1;
      const distance = vectorLength(dx, dy, dz);
      const yaw = Math.atan2(dx, dz) / DEGREE;
      const pitch = Math.asin(dy / distance) / DEGREE;
      laserGun.set({
        x: 2.7,
        y: 1.42,
        z: 2.1,
        a: -yaw,
        pitch: -pitch,
      });
      professor.at(2.7 - Math.sin(yaw * DEGREE) * 0.8, 2.1 - Math.cos(yaw * DEGREE) * 0.8, yaw);
      const handY = (1.42 - (0.42 * dy) / distance) / professor.heightScale;
      const handZ = (0.8 - 0.42 * Math.cos(pitch * DEGREE)) / professor.heightScale;
      const rootTarget = {
        root: 1,
      };
      gripHands = [
        makeHandPose('R', [-0.21, handY, handZ], [1, 0, 0], [0, -0.5, 1], [-0.8, -1, -0.3], rootTarget),
        makeHandPose('L', [0.21, handY, handZ], [-1, 0, 0], [0, -0.5, 1], [0.8, -1, -0.3], rootTarget),
      ];
      return [distance, yaw, pitch, dx / distance, dy / distance, dz / distance];
    };
    let gripHands: Grip[];
    const fireBeam = (x: number, y: number, z: number, isOn: boolean) => {
      const [distance, yaw, pitch, dirX, dirY, dirZ] = aimGun(x, y, z);
      beam.set(
        isOn
          ? {
              x: 2.7 + dirX,
              y: 1.42 + dirY,
              z: 2.1 + dirZ,
              a: -yaw,
              pitch: 90 - pitch,
              scale: [1, distance - 1, 1],
            }
          : HIDDEN_PLACE,
      );
      beamDot.set(
        isOn
          ? {
              x,
              y,
              z,
              scale: 1 + 0.3 * Math.sin(distance * 40),
            }
          : HIDDEN_PLACE,
      );
    };
    return {
      tick(time: number) {
        const isWinter = isWinterScene(stage);
        time = loopTime(time, isWinter ? 20 : 16);
        const elapsed = Math.max(0, time);
        roofSnow.set(isWinter ? {} : HIDDEN_PLACE);
        dangerSign.set(isWinter ? {} : HIDDEN_PLACE);
        laserSign.set(isWinter ? HIDDEN_PLACE : {});
        if (isWinter) {
          const isCutting = elapsed > 1 && elapsed < 7.2;
          const aimX = 0.3 + 3.2 * Math.sin(elapsed * 1.1);
          const target = clampUnit(Math.round((aimX + 4.2) / 0.7), 0, icicleCount - 1);
          fireBeam(icicles[target][1], 4.4 - icicles[target][2] * 0.4, -2.3, isCutting);
          cat.set({
            scale: 0.0001,
          });
          icicles.forEach(([icicle, x, iceLength], i) => {
            const fallTime = elapsed - 9.6 - 0.05 - Math.abs(x + 4.4) * 0.09;
            const y = 4.75 - (fallTime > 0 ? 4.9 * fallTime * fallTime : 0);
            const regrow = smoothStepPose(elapsed, 17 + i * 0.1, 18.8);
            icicle.set(
              fallTime > 0 && elapsed > 16.5
                ? {
                    x,
                    y: 4.75,
                    z: icicleZ,
                    scale: Math.max(0.0001, regrow),
                  }
                : y - iceLength < 0
                  ? HIDDEN_PLACE
                  : {
                      x,
                      y,
                      z: icicleZ,
                      roll: isCutting && i == target ? Math.sin(elapsed * 40) * 1.5 : 0,
                    },
            );
          });
          shards.forEach(([shard, x, z], i) => {
            const fallTime = elapsed - 9.6 - 1.05 - Math.abs(x + 4.4) * 0.09;
            shard.set(
              fallTime > 0 && elapsed < 17.5
                ? {
                    x: x + ((i % 3) - 1) * Math.min(fallTime, 0.5) * 0.8,
                    y: Math.max(0.05, 0.05 + fallTime * 2.6 - 5 * fallTime * fallTime),
                    z,
                    a: i * 50,
                    pitch: i * 31,
                    scale: 1.3 * (1 - smoothStepPose(elapsed, 16.5, 17.5)),
                  }
                : HIDDEN_PLACE,
            );
          });
          professor.pose(
            elapsed > 9.6 + 0.4
              ? {
                  ...namedPoses.relax,
                  head: [30, 0, 0],
                  torso: [14, 0, 0],
                }
              : poseWithHands(
                  {
                    head: [-20, 0, 0],
                    torso: [8, 0, 0],
                    leftLeg: [14, 5],
                    rightLeg: [-10, 5],
                  },
                  ...gripHands,
                ),
          );
          const step = smoothStepPose(elapsed, 7.2, 8.6) * (1 - smoothStepPose(elapsed, 14, 15.6));
          const isStriding = step > 0.01 && step < 0.99;
          janitor.at(lerp(-3.2, -3.95, step), lerp(0.9, -1.95, step), lerp(120, -139, Math.min(1, step * 1.4)));
          const jab = smoothStepPose(elapsed, 9.6 - 0.25, 9.6) * (1 - smoothStepPose(elapsed, 9.6 + 0.5, 9.6 + 1));
          const crowbarAim =
            step > 0.9
              ? createShaft([-0.14, 1.12, lerp(0.12, 0.47, jab)], [-0.15, 0.1, -1])
              : createShaft([-0.32, 0.62, 0.22], [0, 1, isStriding ? -0.25 : 0]);
          janitor.pose(
            step > 0.9 && !isStriding
              ? poseWithHands(
                  {
                    torso: [lerp(2, 16, jab), lerp(16, -10, jab), 0],
                    leftLeg: [18, 6],
                    rightLeg: [-16, 6],
                    leftKnee: 16,
                    rightKnee: 14,
                  },
                  crowbarAim.gripRight(0.42),
                  crowbarAim.gripLeft(0.04),
                )
              : isStriding
                ? makeWalkPose(step * 2, 1, poseWithHands('relax', crowbarAim.gripRight(0.5)))
                : poseWithHands(
                    {
                      ...namedPoses.relax,
                      head: [elapsed < 7 ? -24 : 0, elapsed < 7 ? 30 : 0, 0],
                    },
                    crowbarAim.gripRight(0.55),
                  ),
          );
          crowbarAim.set(crowbar, janitor);
          broom.set(HIDDEN_PLACE);
          littleMoreBubble.show(3.6, 1.95, 1.9, rampUpDown(elapsed, 2.5, 2.8, 6, 6.3));
          giveBubble.show(-3, 1.95, 0.8, rampUpDown(elapsed, 6.4, 6.7, 8.4, 8.7));
          whereBubble.show(0, 0, 0, 0);
        } else {
          icicles.forEach(([icicle]) => icicle.set(HIDDEN_PLACE));
          shards.forEach(([shard]) => shard.set(HIDDEN_PLACE));
          const dotPath = (time: number) => [1.6 * Math.sin(time * 1.5) - 0.6, 0.5 * Math.cos(time * 2.3) + 1.5];
          const [dotX, dotZ] = dotPath(elapsed);
          const [catX, catZ] = dotPath(elapsed - 0.45);
          const [aheadX, aheadZ] = dotPath(elapsed - 0.3);
          fireBeam(dotX, 0.03, dotZ, true);
          cat.set(
            {
              x: catX,
              z: catZ,
              y: 0.12 * Math.max(0, Math.sin(elapsed * 7)),
              a: Math.atan2(aheadX - catX, aheadZ - catZ) / DEGREE,
              scale: 1.15,
            },
            0,
            Math.sin(elapsed * 6) * 30,
          );
          professor.pose(
            poseWithHands(
              {
                head: [14, 0, 0],
                torso: [8, 0, 0],
                leftLeg: [14, 5],
                rightLeg: [-10, 5],
              },
              ...gripHands,
            ),
          );
          const sweep = Math.sin(elapsed * 2.5);
          janitor.at(-3.2, 0.9, 30).pose(
            poseWithHands(
              {
                ...namedPoses.relax,
                torso: [12, -8 * sweep, 0],
                head: [16, 0, 0],
              },
              ...slantedShaftHands(sweep),
            ),
          );
          slantedShaft(sweep).set(broom, janitor);
          crowbar.set(HIDDEN_PLACE);
          whereBubble.show(3.6, 1.95, 1.9, rampUpDown(elapsed, 2, 2.3, 6, 6.3));
          littleMoreBubble.show(0, 0, 0, 0);
          giveBubble.show(0, 0, 0, 0);
        }
      },
    };
  },
};
