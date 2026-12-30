// @ts-nocheck
import { composePose, handPoses } from '../../people/hand-poses.ts';
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  IRON_BLACK,
  PAINT_WHITE,
  addPropSet,
  addSceneProp,
  cameraPose,
  cityScenesState,
  clapPose,
  hashNoise,
  headingFromDelta,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, fract, lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const twoHandHoldAt = (forward: number, height: number, man: PosedPerson) => {
  const rightGrip = {
    root: 1,
    handPoint: [-0.2 / man.heightScale, height / man.heightScale, forward / man.heightScale],
    fingerDirection: [0.08, -0.35, 1],
    palmNormal: [0, -1, -0.35],
    elbowDirection: [-0.8, -1, -0.5],
  };
  return {
    rightGrip,
    leftGrip: handPoses.toLeftHand(rightGrip),
  };
};

/** магазинная тележка из прутьев на колёсах */
const addShoppingCart = (painter: PropShape, accentColor = '#d8241c') => {
  const chrome = linearColor('#c4cacf', 0.1);
  const accent = linearColor(accentColor, 0.1);
  const addBar = (x: number, y: number, z: number, width: number, height: number, depth: number, color = chrome) => painter.box(x, y, z, width, height, depth, color);
  for (const railY of [0.45, 0.62, 0.8, 0.98]) {
    for (const side of [-1, 1]) {
      const flare = 0.02 + (railY - 0.45) * 0.12;
      addBar(side * (0.24 + flare), railY, 0, 0.018, 0.018, 0.86);
      addBar(0, railY, side * (0.42 + flare * 0.4), 0.5 + flare * 2, 0.018, 0.018);
    }
  }
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      addBar(side * 0.27, 0.45, -0.4 + i * 0.115, 0.014, 0.54, 0.014);
    }
  }
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      addBar(-0.2 + i * 0.1, 0.45, side * 0.44, 0.014, 0.54, 0.014);
    }
  }
  addBar(0, 0.44, 0, 0.5, 0.02, 0.86);
  for (const side of [-1, 1]) {
    addBar(side * 0.24, 0.13, 0, 0.03, 0.03, 0.9, IRON_BLACK);
    addBar(side * 0.24, 0.13, -0.42, 0.03, 0.86, 0.03, accent);
    for (const wheelZ of [-0.38, 0.38]) {
      painter.cylinder(
        side * 0.24,
        0,
        wheelZ,
        [
          [0.02, 0],
          [0.07, 0.02],
          [0.07, 0.12],
          [0.02, 0.14],
        ],
        IRON_BLACK,
        8,
        0.5,
        1,
      );
    }
  }
  addBar(0, 1, -0.52, 0.6, 0.05, 0.05, accent);
  addBar(0, 0.9, 0.47, 0.5, 0.12, 0.02, accent);
};

export const driftScene: Scene = {
  id: 'drift',
  title: 'Дрифт на тележках',
  words: ['дрифт', 'тележки', 'гипермаркет', 'юбилейный', 'гонки', 'бабушка'],
  x: -1455,
  y: 1312,
  yaw: 200,
  cameraView: [0, 10, 0, -1, -3],
  clear: 11,
  size: 30,
  note: 'Парковка у «Юбилейного» вечером. Чемпион города по дрифту на тележках уже на пенсии.',
  build(scene) {
    const buildCone = (painter) => {
      painter.box(0, 0, 0, 0.42, 0.04, 0.42, linearColor('#e8501a'));
      painter.cylinder(
        0,
        0.04,
        0,
        [
          [0.16, 0],
          [0.11, 0.24],
        ],
        linearColor('#f0601a'),
        10,
      );
      painter.cylinder(
        0,
        0.28,
        0,
        [
          [0.11, 0],
          [0.07, 0.16],
        ],
        PAINT_WHITE,
        10,
      );
      painter.cylinder(
        0,
        0.44,
        0,
        [
          [0.07, 0],
          [0.02, 0.2],
        ],
        linearColor('#f0601a'),
        10,
      );
    };
    for (const [x, z] of [
      [-1.5, -1.4],
      [1.5, -1.4],
      [0, -0.7],
      [0, -2.1],
    ]) {
      scene.mesh(
        {
          x,
          z,
        },
        buildCone,
      );
    }
    const racers = ([
      ['#d8241c', '#f2c21a', '#22304a', 0],
      ['#1f6fd0', '#3fae5a', '#2a2a30', 3.14],
    ] as [string, string, string, number][]).map(([accentColor, pusherTop, pusherPants, startPhase]) => ({
      startPhase,
      b: addSceneProp(scene, (painter) => addShoppingCart(painter, accentColor)),
      pusher: scene.man({
        x: 0,
        z: 0,
        top: pusherTop,
        pants: pusherPants,
        hat: 'cap',
        hatc: accentColor,
      }),
      r: scene.man({
        x: 0,
        z: 0,
        top: accentColor,
        pants: '#33415c',
        solid: false,
        height: 1.7,
      }),
      helmet: null,
    }));
    for (const racer of racers) {
      scene.mesh(
        {
          man: racer.r,
          hold: 'head',
        },
        (painter) => addSphereShape(painter, 0, 0.06, 0, 0.17, linearColor('#f4f4f2', 0.1), 12),
      );
    }
    const grannyCart = addSceneProp(scene, (painter) => {
      addShoppingCart(painter, '#8a3fb0');
      for (let i = 0; i < 5; i++) {
        addSphereShape(
          painter,
          -0.12 + (i % 2) * 0.24,
          0.52 + 0.08 * (i >> 1),
          -0.2 + i * 0.1,
          0.1,
          linearColor(['#e8a21e', '#d8362a', '#6aa83a'][i % 3]),
          7,
        );
      }
      addTubePath(
        painter,
        [
          [0.1, 0.5, 0.3],
          [0.14, 1.2, 0.36],
          [0.1, 1.5, 0.42],
        ],
        [0.03, 0.03, 0.09],
        linearColor('#4f9a3a'),
        6,
      );
    });
    const granny = scene.man({
      x: 9,
      z: 0,
      isFemale: 1,
      height: 1.54,
      top: '#8a4a7a',
      skirt: 2,
      coat: 1,
      skirtc: '#5a3a5a',
      hat: 'hood',
      hatc: '#f0ead8',
      legs: '#6a5a4a',
      fat: 0.4,
    });
    const marshal = scene.man({
      x: 4.9,
      z: -3.4,
      rightHandPose: 1,
      a: -20,
      top: '#17181a',
      stripe: '#ffffff',
      vest: '#f4f4f2',
      hat: 'cap',
      hatc: '#d8241c',
    });
    const scorePaddle = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.45,
        0,
        [
          [0.02, 0],
          [0.02, 0.5],
        ],
        linearColor('#8a6a42'),
        6,
      );
      painter.loft(
        [-0.015, 0.015].map((z) => {
          const ring = [];
          for (let i = 0; i < 18; i++) {
            const angle = (i / 18) * 2 * Math.PI;
            ring.push([Math.cos(angle) * 0.3, 0.32 + Math.sin(angle) * 0.3, z]);
          }
          return ring;
        }),
        PAINT_WHITE,
        1,
      );
    });
    addSignPanel(
      scene,
      {
        bone: scorePaddle,
        y: 0.1,
        z: 0.02,
      },
      0.44,
      0.44,
      '10',
      {
        background: '#ffffff',
        textColor: '#d8241c',
      },
    );
    const spectators = ([
      [-5.6, -3.2, '#4a6a8a', 30],
      [-6.6, -2.3, '#a83a5a', 45],
      [6.4, -2.6, '#5a7a4a', -40],
    ] as [number, number, string, number][]).map(([x, z, color, heading], i) =>
      scene.man({
        x,
        z,
        a: heading,
        top: color,
        isFemale: i == 1,
        long: 1,
        lite: 1,
        phone: i == 1,
      }),
    );
    scene.mesh(
      {
        x: -5.9,
        z: 1.2,
      },
      (painter) => {
        for (let i = 0; i < 0; i++) {}
      },
    );
    const cardboardBoxes = addPropSet(scene, 9, (painter, i: number) => {
      painter.box(0, -0.25, 0, 0.62, 0.5, 0.5, linearColor(i % 2 ? '#b98a52' : '#c79a60'));
      painter.box(0, -0.25, 0.252, 0.12, 0.5, 0.005, linearColor('#e4d2ae'));
      painter.box(0, 0.251, 0, 0.12, 0.004, 0.5, linearColor('#e4d2ae'));
    });
    const tyreSmoke = addPropSet(scene, 26, (painter) => addSphereShape(painter, 0, 0, 0, 0.3, linearColor('#dcdcda'), 8));
    const skidMarks = addPropSet(scene, 40, (painter) => painter.box(0, 0, 0, 0.09, 0.012, 0.5, linearColor('#1c1c1e')));
    const sidewaysBubble = createThoughtSign(scene, 'Боком! Боком!', 2.3);
    const youthBubble = createThoughtSign(
      scene,
      `\u041C\u043E\u043B\u043E\u0434\u0451\u0436\u044C,
\u043F\u043E\u0441\u0442\u043E\u0440\u043E\u043D\u0438\u0441\u044C`,
      2.5,
    );
    const breadBubble = createThoughtSign(scene, 'За хлебом еду', 2.4);
    const grannyBubble = createThoughtSign(scene, 'Это была бабушка?', 2.9);
    const angularSpeed = 1.25;
    const orbitRadius = 4.1;
    const orbitAngle = (phase: number, time: number) => phase + angularSpeed * (time < 1 ? (time * time) / 2 : time - 0.5);
    const driftEnd = 12.2;
    const unused = [];
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 24);
        const time = Math.max(0, sceneTime);
        const cartStates = [];
        racers.forEach((racer, i) => {
          const angle = orbitAngle(racer.startPhase, Math.min(time, driftEnd));
          const afterDrift = Math.max(0, time - driftEnd);
          const radius = orbitRadius + i * 0.35;
          let x = Math.cos(angle) * radius;
          let z = -1.4 + Math.sin(angle) * radius * 0.72;
          let heading = headingFromDelta(-Math.sin(angle), Math.cos(angle) * 0.72) - 32;
          let intensity = 1;
          if (afterDrift > 0) {
            const settle = 1 - Math.exp(-afterDrift * 1.5);
            const parkX = i ? 4.9 : -5.3;
            const parkZ = 1.3 + i * 0.5;
            x = lerp(x, parkX, settle);
            z = lerp(z, parkZ, settle);
            heading += settle * (i ? 620 : -560);
            intensity = 1 - settle;
            if (time > 20.6) {
              const returnProgress = smoothStepPose(time, 20.6, 23.6);
              const homePhase = racer.startPhase;
              x = lerp(parkX, Math.cos(homePhase) * radius, returnProgress);
              z = lerp(parkZ, -1.4 + Math.sin(homePhase) * radius * 0.72, returnProgress);
              heading = lerpDegrees(
                heading,
                headingFromDelta(-Math.sin(homePhase), Math.cos(homePhase) * 0.72) - 32,
                smoothStepPose(time, 22, 23.8),
              );
              intensity = 0.4;
            }
          }
          racer.b.set({
            x,
            z,
            a: -heading,
            roll: afterDrift > 0 ? 0 : 5 * Math.sin(time * 9 + i),
          });
          cartStates.push([x, z, heading, intensity]);
          const sin = Math.sin(heading * DEGREE);
          const cos = Math.cos(heading * DEGREE);
          const isPusherSliding = afterDrift > 1.2 && time < 20.4;
          racer.r.at(x - sin * 0.05, z - cos * 0.05, heading);
          racer.r.y = 0.04;
          racer.r.pose({
            ...namedPoses.sit,
            dy: -0.28,
            leftLeg: [118, 8],
            rightLeg: [118, 8],
            leftKnee: 70,
            rightKnee: 70,
            torso: [-8 + (afterDrift > 0 ? 10 : 0), 0, 12 * Math.sin(time * 3)],
            ...(isPusherSliding
              ? {}
              : {
                  leftArm: [160, 30, 0],
                  rightArm: [160 + 10 * Math.sin(time * 8), 30, 0],
                  leftElbow: 14,
                  rightElbow: 14,
                }),
            head: isPusherSliding ? [20, 24 * Math.sin(time * 3), 0] : [0, 20, 0],
          });
          const pusherDistance = isPusherSliding ? 1.5 : 1;
          racer.pusher.at(x - sin * pusherDistance, z - cos * pusherDistance, heading);
          racer.pusher.y = 0;
          racer.pusher.pose(
            isPusherSliding
              ? {
                  tilt: 0,
                  ...namedPoses.sit,
                  dy: -0.8,
                  leftLeg: [82, 14],
                  rightLeg: [84, 14],
                  leftKnee: 8,
                  rightKnee: 8,
                  leftArm: [-20, 30, 0],
                  rightArm: [-20, 30, 0],
                  leftElbow: 10,
                  rightElbow: 10,
                  head: [6, 20 * Math.sin(time * 2 + i), 0],
                }
              : {
                  ...makeWalkPose(time * (afterDrift > 0 ? 1 : 2.6), 1.15, {
                    torso: [26, 0, 0],
                    ...twoHandHoldAt(0.49, 1.06, racer.pusher),
                    head: [-20, 0, 0],
                  }),
                },
          );
        });
        let grannyX = 9.5;
        let grannyZ = 2.6;
        let grannyHeading = -90;
        const unusedZero = 0;
        if (time > 8 && time < 17.6) {
          const grannyTime = time - 8;
          if (grannyTime < 1.6) {
            const approach = grannyTime / 1.6;
            grannyX = lerp(9.5, 2.4, approach);
            grannyZ = lerp(2.4, 0.5, approach);
            grannyHeading = -100;
          } else if (grannyTime < 4.9) {
            const angle = (grannyTime - 1.6) * 1.9 + 0.62;
            const radius = 2.55;
            grannyX = Math.cos(angle) * radius;
            grannyZ = -1.35 + Math.sin(angle) * radius * 0.78;
            grannyHeading = headingFromDelta(-Math.sin(angle), Math.cos(angle) * 0.78) - 40;
          } else if (grannyTime < 7) {
            const spin = (grannyTime - 4.9) / 2.1;
            grannyX = lerp(2.05, 0.3, smoothStepPose(spin, 0, 1));
            grannyZ = lerp(0.2, 1.6, smoothStepPose(spin, 0, 1));
            grannyHeading = lerpDegrees(110, 0, smoothStepPose(spin, 0.5, 1)) - 720 * (1 - Math.pow(1 - spin, 2.4)) + 0;
          } else {
            grannyX = 0.3;
            grannyZ = 1.6;
            grannyHeading = 0;
          }
        } else if (time >= 17.6) {
          const leaveProgress = (time - 17.6) / 3.4;
          grannyX = lerp(0.3, 9.6, clampUnit(leaveProgress));
          grannyZ = lerp(1.6, 2.6, clampUnit(leaveProgress));
          grannyHeading = lerpDegrees(0, 84, smoothStepPose(time, 17.4, 18.2));
        }
        grannyCart.set({
          x: grannyX,
          z: grannyZ,
          a: -grannyHeading,
        });
        const sin = Math.sin(grannyHeading * DEGREE);
        const cos = Math.cos(grannyHeading * DEGREE);
        const grannyBow = rampUpDown(time, 15.4, 15.8, 16.6, 17.1);
        granny.at(grannyX - sin * 0.92, grannyZ - cos * 0.92, grannyHeading);
        const grannyPushPose = {
          torso: [14, 0, 0],
          ...twoHandHoldAt(0.41, 1.06, granny),
          head: [-10, 0, 0],
        };
        granny.pose(
          time > 14.9 && time < 17.6
            ? blendPoses(
                {
                  ...namedPoses.stand,
                  ...grannyPushPose,
                  torso: [8, 0, 0],
                },
                composePose('relax', handPoses.handOnHeart, handPoses.toLeftHand(handPoses.shrugHand), {
                  torso: [46, 0, 0],
                  head: [10, 0, 0],
                }),
                grannyBow,
              )
            : makeWalkPose(time * 2.4, 0.9, grannyPushPose),
        );
        tyreSmoke.forEach((puff, i) => {
          const puffAge = fract(time / 0.9 + i / 26);
          const bornTime = time - puffAge * 0.9;
          const source = i % 3;
          let origin = null;
          if (source < 2) {
            if (bornTime > 0.5 && bornTime < driftEnd + 0.6) {
              const racer = racers[source];
              const angle = orbitAngle(racer.startPhase, Math.min(bornTime, driftEnd));
              const radius = orbitRadius + source * 0.35;
              origin = [Math.cos(angle) * radius, -1.4 + Math.sin(angle) * radius * 0.72];
            }
          } else if (bornTime > 9.6 && bornTime < 14.6) {
            const grannyTime = bornTime - 8;
            if (grannyTime < 4.9) {
              const angle = (grannyTime - 1.6) * 1.9 + 0.62;
              origin = [Math.cos(angle) * 2.55, -1.35 + Math.sin(angle) * 2];
            } else {
              origin = [lerp(2.05, 0.3, clampUnit((grannyTime - 4.9) / 2.1)), lerp(0.2, 1.6, clampUnit((grannyTime - 4.9) / 2.1))];
            }
          }
          puff.set(
            origin
              ? {
                  x: origin[0] + (hashNoise(i) - 0.5) * 0.5,
                  y: 0.15 + puffAge * 0.7,
                  z: origin[1] + (hashNoise(i, 2) - 0.5) * 0.5,
                  scale: (0.35 + puffAge * 1.5) * (puffAge < 0.7 ? 1 : (1 - puffAge) / 0.3) + 0.001,
                }
              : HIDDEN_PLACE,
          );
        });
        skidMarks.forEach((mark, i) => {
          const racerIndex = i % 2;
          const racer = racers[racerIndex];
          const markAngle = racer.startPhase + ((i >> 1) / 20) * 2 * Math.PI;
          const radius = orbitRadius + racerIndex * 0.35;
          const isVisible = time > 1.5 && orbitAngle(racer.startPhase, Math.min(time, driftEnd)) > markAngle && time < 23;
          mark.set(
            isVisible
              ? {
                  x: Math.cos(markAngle) * radius,
                  y: 0.012,
                  z: -1.4 + Math.sin(markAngle) * radius * 0.72,
                  a: -headingFromDelta(-Math.sin(markAngle), Math.cos(markAngle) * 0.72),
                  scale: [1.6, 1, 1.5],
                }
              : HIDDEN_PLACE,
          );
        });
        cardboardBoxes.forEach((cardboardBox, i) => {
          const isLeftStack = i < 5;
          const stackX = isLeftStack ? -5.6 : 5.2;
          const stackZ = isLeftStack ? 1.2 : 1.7;
          const row = isLeftStack ? [0, 0, 0, 1, 1][i] : [0, 0, 1, 1][i - 5];
          const offsetX = isLeftStack ? [-0.65, 0, 0.65, -0.32, 0.32][i] : [-0.33, 0.33, -0.33, 0.33][i - 5];
          const hitTime = driftEnd + (isLeftStack ? 0.55 : 0.6);
          const sinceHit = time - hitTime;
          const boxHeight = 0.25 + row * 0.51;
          if (sinceHit < 0 || time > 20.8) {
            const restack = time > 20.8 ? smoothStepPose(time, 20.8, 22.6) : 1;
            return cardboardBox.set({
              x: stackX + offsetX,
              y: boxHeight + 3 * (1 - restack),
              z: stackZ - 0.3,
              scale: restack + 0.001,
            });
          }
          const speedX = (isLeftStack ? -1 : 1) * (1 + hashNoise(i) * 2.4);
          const speedZ = (hashNoise(i, 2) - 0.6) * 3;
          const speedY = 2 + hashNoise(i, 3) * 3;
          const fallTime = (speedY + Math.sqrt(speedY * speedY + 19.6 * (boxHeight - 0.25 + 0.001))) / 9.8;
          const flight = Math.min(sinceHit, fallTime);
          const slide = 0.35 * (1 - Math.exp(-Math.max(0, sinceHit - fallTime) * 4));
          cardboardBox.set({
            x: stackX + offsetX + speedX * (flight + slide),
            y: Math.max(0.25, boxHeight + speedY * flight - 4.9 * flight * flight),
            z: stackZ - 0.3 + speedZ * (flight + slide),
            a: (flight / fallTime) * (hashNoise(i, 5) * 200 - 60),
            pitch: (flight / fallTime) * 90 * (i % 3),
            roll: (flight / fallTime) * 90 * (((i + 1) % 3) - 1),
          });
        });
        const isPaddleRaised = time > 15.2 && time < 19.5;
        marshal.at(4.9, -3.4, -20).pose(
          isPaddleRaised
            ? composePose(
                'relax',
                handPoses.grip(0, [-0.27, 1.86, 0.1], [0, 1, 0], [0.3, 0, 1], [-1, -0.2, 0.1]),
                handPoses.toLeftHand(handPoses.handOnHip),
              )
            : composePose(
                'relax',
                handPoses.grip(0, [-0.29, 0.86, 0.08], [0, -1, 0.1], [1, 0, 0.1], [-0.5, 0, -1]),
                handPoses.toLeftHand(handPoses.handOnHip),
                {
                  head: [4, 30 * Math.sin(time * 1.25), 0],
                },
              ),
        );
        const marshalHand = marshal.hand('R');
        scorePaddle.set(
          isPaddleRaised
            ? {
                x: marshalHand.x,
                y: marshalHand.y + 0.3,
                z: marshalHand.z,
                scale: 1.35,
              }
            : {
                x: marshalHand.x,
                y: marshalHand.y - 0.22,
                z: marshalHand.z,
                roll: 180,
                scale: 1,
              },
        );
        spectators.forEach((spectator, i) =>
          spectator.pose(
            time > 13 && time < 19
              ? {
                  ...namedPoses.hands,
                  leftArm: [166 + 8 * Math.sin(time * 9 + i), 18, 0],
                  rightArm: [166 - 8 * Math.sin(time * 9 + i), 18, 0],
                }
              : i == 1
                ? cameraPose(-0.05)
                : i
                  ? {
                      ...clapPose(time * 9),
                      head: [0, 18 * Math.sin(time * 1.25), 0],
                    }
                  : {
                      ...namedPoses.crossed,
                      head: [0, 18 * Math.sin(time * 1.25), 0],
                    },
          ),
        );
        sidewaysBubble.show(4.9, 2.2, -3.2, rampUpDown(time, 2.4, 2.7, 5.2, 5.5));
        youthBubble.show(clampUnit(grannyX, -3, 5), 2.05, grannyZ + 0.2, rampUpDown(time, 8.5, 8.8, 11.4, 11.7));
        breadBubble.show(0.6, 2.15, 1.6, rampUpDown(time, 15, 15.3, 17.6, 17.9));
        grannyBubble.show(-3.4, 1.75, 1.7, rampUpDown(time, 17.2, 17.5, 20.2, 20.5));
      },
    };
  },
};
