import {
  EYE_BLACK,
  SPLASH_COLOR,
  addAirBone,
  addPaintedBone,
  attachToHand,
  createBigSplash,
  createBoneChain,
  createFishingLine,
  createKayaker,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  gripOnShaft,
  hashBySeed,
  lerpColor,
  loftRings,
  playSceneSound,
  setBoneFade,
  splashAt,
  stretchLine,
  twoHandGrip,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses } from '../../people/pose-library.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const korbusScene: Scene = {
  id: 'korbus',
  win: 0,
  title: 'Корюшка размером с самолёт',
  words: 'рыба дворцовый мост нева рыбаки прыжок огурец гигантская',
  x: -430,
  y: 238.4,
  yaw: 143.5,
  z: -2.2,
  see: 1000,
  seeg: 460,
  near: 520,
  r: 190,
  size: 170,
  lastShadowCascade: 1,
  refl: 1,
  from: viewpointToward(-318, 186, -440, 262, 9),
  note: 'Весной корюшка идёт из Ладоги в залив на нерест. Эта решила, что мосты разводят не для неё',
  build(scene) {
    const once = createOnceTrigger();
    const BODY_BONES = 8;
    const BONE_SPACING = 2.2;
    const fishScale = 2.65;
    const body = createBoneChain(scene, BODY_BONES, BONE_SPACING * fishScale);
    const backColor = linearColor('#26443c', 0.12).slice(0, 3);
    const bellyColor = [0.5, 0.62, 0.68];
    const sideColor = [0.86, 0.88, 0.86];
    const bodyProfile = [
      [0, 0.12, 0.34],
      [0.8, 0.3, 0.62],
      [2.2, 0.55, 1],
      [4.4, 0.95, 1.55],
      [7, 1.25, 1.95],
      [10, 1.36, 2.1],
      [12.6, 1.26, 1.95],
      [14.6, 1.02, 1.6],
      [16, 0.72, 1.12],
      [17, 0.4, 0.62],
      [17.5, 0.12, 0.2],
    ];
    scene.mesh(
      {
        skin: body.skin,
        scale: fishScale,
      },
      (builder) => {
        const rings = [];
        for (let ringIndex = 0; ringIndex <= 30; ringIndex++) {
          const along = (17.5 * ringIndex) / 30;
          let segment = 0;
          for (; segment < bodyProfile.length - 2 && bodyProfile[segment + 1][0] < along;) {
            segment++;
          }
          const blend = smoothStepPose(along, bodyProfile[segment][0], bodyProfile[segment + 1][0]);
          const segmentShare = clampUnit((along - bodyProfile[segment][0]) / (bodyProfile[segment + 1][0] - bodyProfile[segment][0]));
          const halfThickness = lerp(bodyProfile[segment][1], bodyProfile[segment + 1][1], segmentShare);
          const halfHeight = lerp(bodyProfile[segment][2], bodyProfile[segment + 1][2], segmentShare);
          rings.push(ellipseRing([0, along, 0], [halfHeight, 0, 0], [0, 0, halfThickness], 16));
        }
        loftRings(builder, rings, (shade: number, angle: number, point: number[]) => {
          const cosine = Math.cos(angle);
          const backShare = clampUnit((cosine - 0.15) / 0.35);
          const bellyShare = clampUnit((-cosine - 0.45) / 0.3);
          const scalePattern = 0.9 + 0.14 * ((Math.floor(point[1] * 2.2) + Math.floor(angle * 3.2)) % 2);
          return [
            ...lerpColor(lerpColor(bellyColor, backColor, backShare), sideColor, bellyShare).map(
              (channel: number) => channel * (shade > 0.82 ? 1 : scalePattern),
            ),
            0.12,
          ];
        });
        const addFin = (outline: number[][], finColor = [0.34, 0.42, 0.4, 0.1]) => {
          for (const side of [-1, 1]) {
            const finVertices = outline.map(([finY, finX, finZ = 0]) =>
              builder.addVertex([finX, finY, finZ + side * 0.05], [0, 0, side], finColor),
            );
            for (let i = 1; i < finVertices.length - 1; i++) {
              builder.indices.push(finVertices[0], finVertices[i], finVertices[i + 1]);
            }
          }
        };
        addFin([
          [9.6, 2],
          [7.6, 4.1],
          [6.6, 3.7],
          [7, 1.8],
        ]);
        addFin([
          [3.4, 1.2],
          [2.6, 2],
          [2.2, 1.8],
          [2.4, 1],
        ]);
        addFin([
          [5.6, -1.6],
          [4.2, -3],
          [3.2, -2.4],
          [3, -1.1],
        ]);
        addFin([
          [10.6, -2],
          [8.9, -3.4],
          [8.4, -3],
          [9, -1.9],
        ]);
        addFin([
          [1.2, 0],
          [-2.6, 3.3],
          [-2.2, 1.9],
          [-0.7, 0],
          [-2.2, -1.9],
          [-2.6, -3.3],
        ]);
        for (const eyeSide of [-1, 1]) {
          addFin([
            [13, -0.4, eyeSide * 1.15],
            [10.8, -1.6, eyeSide * 2.3],
            [10.4, -0.9, eyeSide * 2.2],
            [11.6, -0.1, eyeSide * 1.2],
          ]);
          addSphereShape(builder, 0.42, 15.4, eyeSide * 0.78, 0.42, [0.9, 0.86, 0.55, 0.1], 12);
          addSphereShape(builder, 0.44, 15.5, eyeSide * 1.02, 0.25, EYE_BLACK, 10);
          addTubePath(
            builder,
            [
              [1.25, 14.1, eyeSide * 0.55],
              [0.2, 13.7, eyeSide * 1.08],
              [-1, 14.2, eyeSide * 0.7],
            ],
            0.06,
            [0.2, 0.28, 0.25, 0],
            5,
          );
        }
        addTubePath(
          builder,
          [
            [0.12, 16.4, 0.66],
            [0.02, 17.3, 0.2],
            [0.02, 17.3, -0.2],
            [0.12, 16.4, -0.66],
          ],
          0.09,
          [0.3, 0.1, 0.1, 0],
          5,
        );
      },
    );
    const dropsBone = addPaintedBone(scene, (dropsBuilder) => {
      for (let dropIndex = 0; dropIndex < 60; dropIndex++) {
        dropsBuilder.box(
          (hashBySeed(dropIndex, 1) - 0.5) * 4,
          hashBySeed(dropIndex, 2) * 17,
          (hashBySeed(dropIndex, 3) - 0.5) * 3,
          0.1,
          0.36,
          0.1,
          [...SPLASH_COLOR, 0.05],
        );
      }
    });
    const takeoffSplash = createBigSplash(scene, 13, 20);
    const landingSplash = createBigSplash(scene, 21, 40, 130);
    const wakeBone = addAirBone(scene, (wakeBuilder) => {
      const addWake = (wakeSide: number) => {
        const corners = [
          [0, 0, 0.9],
          [-22, wakeSide * 7, 0],
          [-24, wakeSide * 4.6, 0],
          [-9, wakeSide * 0.6, 0.55],
        ].map(([cornerX, cornerZ, cornerAlpha]) =>
          wakeBuilder.addVertex([cornerX, 0.14, cornerZ], [0, 1, 0], [...SPLASH_COLOR, cornerAlpha]),
        );
        wakeBuilder.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
      };
      addWake(1);
      addWake(-1);
    });
    const tailBone = addPaintedBone(scene, (tailBuilder) => {
      for (const tailSide of [-1, 1]) {
        const tailVertices = [
          [1.4, 0],
          [-1, 2.1],
          [-1.6, 1.9],
          [-1.2, 0],
        ].map(([tailX, tailY]) => tailBuilder.addVertex([tailX, tailY, tailSide * 0.05], [0, 0, tailSide], [0.2, 0.3, 0.28, 0.1]));
        tailBuilder.indices.push(tailVertices[0], tailVertices[1], tailVertices[2], tailVertices[0], tailVertices[2], tailVertices[3]);
      }
    });
    const iceHeight = (groundX: number) => scene.ground(groundX, 37, 30);
    const fishers = ([
      [12.6, 34, '#c96a1f', 'cap'],
      [12.6, 38.5, '#33507a', 'hood'],
      [-12.6, 36.5, '#5a6b3a', 'beanie'],
    ] as [number, number, string, HatKind][]).map(([fisherX, fisherZ, coatColor, hatStyle], fisherIndex) => ({
      x: fisherX,
      z: fisherZ,
      side: Math.sign(fisherX),
      man: scene.man({
        x: fisherX,
        z: fisherZ,
        y: iceHeight(fisherX),
        a: fisherX > 0 ? -90 : 90,
        height: 1.85,
        top: coatColor,
        coat: 1,
        hat: hatStyle,
        hatc: fisherIndex == 2 ? '#c4121a' : '#23262e',
        fat: 0.4,
        beard: fisherIndex == 1 ? 1 : 0,
        solid: false,
      }),
      w: createFishingLine(scene),
      r: addPaintedBone(scene, (rodBuilder) =>
        rodBuilder.cylinder(
          0,
          -0.4,
          0,
          [
            [0.02, 0],
            [0.018, 0.9],
            [0.008, 3.4],
          ],
          linearColor('#e8b62c'),
          5,
        ),
      ),
    }));
    const rodGrip = twoHandGrip([-0.1, 1.06, 0.24], [0.05, 0.55, 0.83], 0.3);
    const fishingPose = composePose('relax', ...rodGrip, {
      head: [14, 0, 0],
    });
    const amazedPose = composePose('up', rodGrip[0], handPoses.toLeftHand(handPoses.handOnHead), {
      head: [0, 0, 0],
      torso: [-18, 0, 0],
      leftKnee: 14,
      rightKnee: 14,
    });
    const netPose = composePose('relax', gripOnShaft(0, [-0.25, 0.92, 0.2], [0.05, 0.42, 0.9], [1, 0, 0.1]), 0, {
      head: [22, 0, 0],
      torso: [10, 0, 0],
    });
    const kayakers = [
      createKayaker(scene, 46, 46, 30, '#2f5bb7', {
        top: '#c4392a',
      }),
      createKayaker(scene, -48, -50, 200, '#c4392a', {
        top: '#33a05a',
        isFemale: 1,
      }),
    ];
    const letGoSign = createSpeechSign(
      scene,
      `\u041C\u0410\u041B\u0401\u041A.
\u041E\u0422\u041F\u0423\u0421\u0422\u0418`,
      10,
      4.3,
    );
    const flightPoint = (flightTime: number, direction: number) => {
      const flightShare = flightTime / 5.8;
      const flightX = direction * lerp(-68, 68, flightShare);
      const flightY = 168 * flightShare * (1 - flightShare) - 4;
      return [flightX, flightY];
    };
    return {
      tick(time: number) {
        const cycle = time < 0 ? -1 : time % 19;
        const jumpDirection = cycle < 9.5 ? 1 : -1;
        const jumpTime = cycle < 0 ? -1 : cycle % 9.5;
        once(jumpTime, 'a', 1.2, () => {
          splashAt(scene, -67 * jumpDirection, 0, 9, 6, 1.7, 6);
          playSceneSound(scene, 500, (sounds) => sounds.bump(0.8));
        });
        once(jumpTime, 'b', 6.55, () => {
          splashAt(scene, 67 * jumpDirection, 0, 14, 9, 3, 9);
          playSceneSound(scene, 600, (landSounds) => {
            landSounds.boom(40);
            landSounds.bump(1);
          });
        });
        const airTime = jumpTime - 1.2;
        if (jumpTime < 0 || airTime < -1.1) {
          body.off();
          tailBone.set(HIDDEN_PLACE);
          wakeBone.set(HIDDEN_PLACE);
        } else if (airTime < 0) {
          const approachX = jumpDirection * lerp(-124, -67, clampUnit((jumpTime - 0.1) / 1.1));
          tailBone.set({
            x: approachX,
            y: -0.1 + 0.5 * Math.sin(jumpTime * 7),
            z: 0,
            a: jumpDirection > 0 ? 0 : 180,
            scale: 3.1,
          });
          wakeBone.set({
            x: approachX,
            z: 0,
            a: jumpDirection > 0 ? 0 : 180,
          });
          setBoneFade(scene, wakeBone, clampUnit(jumpTime * 2));
          body.off();
        } else {
          wakeBone.set(HIDDEN_PLACE);
          tailBone.set(HIDDEN_PLACE);
        }
        if (airTime >= 0 && airTime < 6.7) {
          const spine = [];
          for (let jointIndex = 0; jointIndex <= BODY_BONES; jointIndex++) {
            const jointTime = airTime - (BODY_BONES - jointIndex) * 0.2 + 0.6;
            const [jointX, jointY] = flightPoint(jointTime, jumpDirection);
            const tailWag = 0.5 * Math.sin(airTime * 9 - jointIndex * 0.7) * (1 - jointIndex / BODY_BONES);
            spine.push([jointX, jointY, tailWag]);
          }
          body.set(spine, [0, 1, 0]);
          const [dropX, dropY] = flightPoint(airTime - 0.4, jumpDirection);
          dropsBone.set(
            airTime > 0.3 && airTime < 5.3
              ? {
                  x: dropX - jumpDirection * 10,
                  y: dropY - 5 - 3 * fract(airTime * 1.6),
                  z: 0,
                  scale: [4.4, 1.3, 3.8],
                  roll: jumpDirection * -20,
                }
              : HIDDEN_PLACE,
          );
        } else {
          if (airTime >= 6.7) {
            body.off();
          }
          dropsBone.set(HIDDEN_PLACE);
        }
        kayakers.forEach((kayaker, kayakerIndex) => kayaker.tick(rampUpDown(airTime, 0.4, 1, 7.4, 8.2)));
        takeoffSplash.at(-67 * jumpDirection, 0, airTime);
        landingSplash.at(67 * jumpDirection, 0, airTime - 5.35);
        fishers.forEach(({ man: fisher, x: sideX, z: sideZ, side: fisherSide, r: rod, w: fishingLine }, fisherNumber) => {
          const lookWeight = rampUpDown(airTime, 0.6, 1.4, 5, 6);
          const netWeight = smoothStepPose(airTime, 6, 6.5) * (1 - smoothStepPose(airTime, 7.7, 8.3));
          const turnSign = jumpDirection * fisherSide > 0 ? 1 : -1;
          amazedPose.head![0] = -56;
          amazedPose.head![1] = lerp(-50, 50, clampUnit(airTime / 4.6)) * turnSign;
          fishingPose.torso = [2 + 1.5 * Math.sin((cycle + fisherNumber) * 1.4), 0, 1];
          fisher.pose(blendPoses(blendPoses(fishingPose, amazedPose, lookWeight), netPose, netWeight));
          stretchLine(fishingLine, attachToHand(rod, fisher), 3, -0.1);
        });
        const headPos = fishers[0].man.head();
        const signVisibility = rampUpDown(airTime, 6.2, 6.5, 7.9, 8.2);
        letGoSign.show(headPos.x, headPos.y + 0.5, headPos.z, signVisibility);
      },
    };
  },
};
