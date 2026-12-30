import { Euler, Matrix4 } from 'three';
import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, ellipseRing, linearColor } from '../scene-kit.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Bone, Stage } from '../scene-engine/stage.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

const noseBlack = [0.012, 0.012, 0.014, 0.1];

const poseEuler = new Euler();

const poseMatrixA = new Matrix4();

const poseMatrixB = new Matrix4();

interface CorgiPart {
  b: Bone;
  matrix: Matrix4;
}

/** место и движение собаки: углы в градусах, sit и lie от 0 до 1 */
export interface CorgiPose {
  x?: number;
  y?: number;
  z?: number;
  a?: number;
  /** фаза шага в радианах, null стоит */
  gaitPhase?: number | null;
  sit?: number;
  lie?: number;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  wag?: number;
  roll?: number;
}

export interface Corgi {
  positionX: number;
  positionY?: number;
  positionZ: number;
  heading: number;
  /** поворот колёс тележки, ведёт сценка */
  wheelAngle?: number;
  off(): void;
  /** где кончается ошейник: x, y, z */
  neck(): Vec3;
  set(pose: CorgiPose): Corgi;
}

/** собака из частей с анимацией, опционально на тележке */
export const createCorgi = (
  scene: Stage,
  {
    coatColor = '#d8843a',
    w: whiteColor = '#f6f0e4',
    collarColor = '#e0304a',
    g: legHeight = 0.17,
    len: halfLength = 0.3,
    r: bodyRadius = 0.135,
    ear: hasEars = 1,
    tail: hasTail = 0,
    scale = 1.15,
    cart: hasCart = 0,
  } = {},
): Corgi => {
  const coat = linearColor(coatColor);
  const white = linearColor(whiteColor);
  const createPart = () => ({
    b: scene.bone(HIDDEN_PLACE),
    matrix: new Matrix4(),
  });
  const bodyPart = createPart();
  const headPart = createPart();
  const frontLegs = [createPart(), createPart()];
  const hindLegs = [createPart(), createPart()];
  const tailPart = createPart();
  const wheels = [createPart(), createPart()];
  const bodyY = legHeight + bodyRadius * 0.75;
  const frontLegZ = halfLength * 0.72;
  const bodyRing = (ringZ: number, ringY: number, halfWidth: number, halfHeight = halfWidth) => {
    const ring = [];
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * 2 * Math.PI;
      ring.push([Math.cos(angle) * halfWidth, ringY + Math.sin(angle) * halfHeight, ringZ]);
    }
    return ring;
  };
  scene.mesh(
    {
      bone: bodyPart.b,
    },
    (painter: PropShape) => {
      painter.loft(
        [
          bodyRing(-halfLength - 0.03, bodyY + 0.01, bodyRadius * 0.42),
          bodyRing(-halfLength + 0.02, bodyY + 0.01, bodyRadius * 0.86),
          bodyRing(-halfLength * 0.55, bodyY + 0.005, bodyRadius),
          bodyRing(0, bodyY + (hasCart ? 0.02 : 0), bodyRadius * (hasCart ? 0.86 : 0.97), bodyRadius * (hasCart ? 0.84 : 0.97)),
          bodyRing(halfLength * 0.5, bodyY, bodyRadius * 1.03, bodyRadius * 1.08),
          bodyRing(halfLength * 0.8, bodyY + 0.02, bodyRadius * 0.93, bodyRadius * 1.02),
          bodyRing(halfLength + 0.02, bodyY + 0.05, bodyRadius * 0.62, bodyRadius * 0.7),
        ],
        coat,
        1,
      );
      addSphereShape(painter, 0, bodyY - 0.02, halfLength * 0.78, bodyRadius * 0.86, white, 10, 1.12, 0.95, 0.62);
      addTubePath(
        painter,
        [
          [0, bodyY + 0.03, halfLength * 0.62],
          [0, bodyY + bodyRadius + 0.05, halfLength * 0.9],
          [0, bodyY + bodyRadius + 0.13, halfLength * 1.02],
        ],
        [bodyRadius * 0.86, bodyRadius * 0.68, bodyRadius * 0.6],
        coat,
        10,
      );
      addTubePath(
        painter,
        [
          [0, bodyY - 0.03, halfLength * 0.8],
          [0, bodyY + bodyRadius * 0.6, halfLength * 1.02],
          [0, bodyY + bodyRadius + 0.07, halfLength * 1.13],
        ],
        [bodyRadius * 0.7, bodyRadius * 0.56, bodyRadius * 0.42],
        white,
        9,
      );
      painter.loft(
        [
          ellipseRing(bodyY + bodyRadius + 0.02, 0, halfLength * 0.93, bodyRadius * 0.74, bodyRadius * 0.8, 12),
          ellipseRing(bodyY + bodyRadius + 0.055, 0, halfLength * 0.96, bodyRadius * 0.7, bodyRadius * 0.76, 12),
        ],
        linearColor(collarColor),
      );
      if (!hasTail) {
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * bodyRadius * 0.42, bodyY - 0.02, -halfLength + 0, bodyRadius * 0.62, white, 8);
        }
      }
      if (hasCart) {
        const steel = linearColor('#aeb4ba', 0.1);
        const cartRed = linearColor('#c8202e');
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.215, 0.17, -halfLength - 0.02],
              [side * 0.2, bodyY + 0.01, -halfLength + 0.04],
              [side * 0.185, bodyY + 0.02, halfLength * 0.45],
              [side * 0.13, bodyY + 0.05, halfLength * 0.62],
            ],
            0.011,
            steel,
            6,
          );
          addTubePath(
            painter,
            [
              [side * 0.075, bodyY - 0.05, -halfLength + 0.05],
              [side * 0.085, bodyY - 0.12, -halfLength - 0.1],
              [side * 0.08, 0.17, -halfLength - 0.2],
              [side * 0.08, 0.155, -halfLength - 0.3],
            ],
            [0.05, 0.036, 0.026, 0.03],
            coat,
            7,
          );
          addTubePath(
            painter,
            [
              [side * 0.2, bodyY, -halfLength - 0.02],
              [side * 0.14, 0.15, -halfLength - 0.24],
              [side * 0.03, 0.14, -halfLength - 0.24],
            ],
            0.007,
            cartRed,
            4,
          );
        }
        addTubePath(
          painter,
          [
            [-0.25, 0.17, -halfLength - 0.02],
            [0.25, 0.17, -halfLength - 0.02],
          ],
          0.012,
          steel,
          6,
        );
        addTubePath(
          painter,
          [
            [-0.2, bodyY + 0.02, -halfLength + 0.06],
            [-0.12, bodyY - bodyRadius * 0.95, -halfLength + 0.07],
            [0.12, bodyY - bodyRadius * 0.95, -halfLength + 0.07],
            [0.2, bodyY + 0.02, -halfLength + 0.06],
          ],
          0.022,
          cartRed,
          6,
        );
        painter.loft(
          [
            bodyRing(halfLength * 0.42, bodyY + 0.005, bodyRadius * 1.07, bodyRadius * 1.12),
            bodyRing(halfLength * 0.58, bodyY + 0.01, bodyRadius * 1.06, bodyRadius * 1.12),
          ],
          cartRed,
        );
        addTubePath(
          painter,
          [
            [0, bodyY + bodyRadius * 1.1, halfLength * 0.5],
            [0, bodyY + bodyRadius * 0.9, -halfLength * 0.3],
            [0, bodyY + bodyRadius * 0.9, -halfLength + 0.08],
          ],
          0.012,
          cartRed,
          5,
        );
      }
    },
  );
  scene.mesh(
    {
      bone: headPart.b,
    },
    (painter: PropShape) => {
      addSphereShape(painter, 0, 0.05, 0, 0.105, coat, 12, 0.92, 1.06, 1.05);
      addTubePath(
        painter,
        [
          [0, 0.035, 0.05],
          [0, 0.015, 0.14],
          [0, 0.005, 0.2],
        ],
        [0.075, 0.05, 0.034],
        white,
        10,
      );
      painter.loft([bodyRing(0.02, 0.1, 0.022, 0.02), bodyRing(0.09, 0.075, 0.018, 0.02)], white);
      addSphereShape(painter, 0, 0.022, 0.208, 0.023, noseBlack, 8, 0.8, 1.1);
      for (const side of [-1, 1]) {
        addSphereShape(painter, side * 0.05, 0.078, 0.083, 0.0165, noseBlack, 8);
        addSphereShape(painter, side * 0.054, 0.084, 0.096, 0.005, linearColor('#ffffff', 2), 4);
        if (hasEars) {
          painter.loft(
            [
              [0.1, 0.045, 0.02],
              [0.16, 0.04, 0.014],
              [0.23, 0.006, 0.004],
            ].map(([earY, earHalfWidth, earHalfDepth]) =>
              ellipseRing(earY, side * (0.05 + earY * 0.18), -0.015, earHalfWidth, earHalfDepth, 8),
            ),
            coat,
          );
          painter.loft(
            [
              [0.11, 0.028, 0.006],
              [0.15, 0.026, 0.005],
              [0.205, 0.004, 0.002],
            ].map(([innerY, innerHalfWidth, innerHalfDepth]) =>
              ellipseRing(innerY, side * (0.05 + innerY * 0.18), 0.003, innerHalfWidth, innerHalfDepth, 6),
            ),
            linearColor('#e0a896'),
          );
        } else {
          addTubePath(
            painter,
            [
              [side * 0.06, 0.125, -0.01],
              [side * 0.115, 0.12, 0],
              [side * 0.135, 0.05, 0.015],
              [side * 0.125, 0, 0.025],
            ],
            [0.03, 0.036, 0.034, 0.012],
            linearColor(collarColor == '#2f8fd8' ? whiteColor : '#2a2018'),
            7,
          );
        }
      }
      painter.box(0, -0.032, 0.13, 0.04, 0.01, 0.09, linearColor('#e8607a'), 1, 0.8);
    },
  );
  const drawLeg = (leg: CorgiPart, isHind: number) =>
    scene.mesh(
      {
        bone: leg.b,
      },
      (painter: PropShape) => {
        addTubePath(
          painter,
          isHind
            ? [
                [0, 0.03, 0],
                [0, -legHeight * 0.35, 0.03],
                [0, -legHeight * 0.62, -0.03],
                [0, -legHeight + 0.02, 0],
              ]
            : [
                [0, 0.03, 0],
                [0, -legHeight * 0.45, -0.008],
                [0, -legHeight + 0.02, 0],
              ],
          isHind ? [bodyRadius * 0.5, 0.045, 0.03, 0.032] : [0.05, 0.036, 0.032],
          isHind ? coat : white,
          8,
        );
        addSphereShape(painter, 0, -legHeight + 0.018, 0.018, 0.034, white, 8, 0.62, 1, 1.35);
      },
    );
  frontLegs.forEach((leg) => drawLeg(leg, 0));
  if (hasCart) {
    wheels.forEach((wheel) =>
      scene.mesh(
        {
          bone: wheel.b,
        },
        (painter: PropShape) => {
          const rim = [];
          for (let i = 0; i <= 20; i++) {
            const angle = (i / 20) * 2 * Math.PI;
            rim.push([0, Math.cos(angle) * 0.155, Math.sin(angle) * 0.155]);
          }
          addTubePath(painter, rim, 0.017, linearColor('#17181a'), 7);
          for (let spoke = 0; spoke < 8; spoke++) {
            const angle = (spoke / 8) * 2 * Math.PI;
            addTubePath(
              painter,
              [
                [0, 0, 0],
                [0, Math.cos(angle) * 0.15, Math.sin(angle) * 0.15],
              ],
              0.0045,
              linearColor('#c8ced4', 0.1),
              4,
            );
          }
          addTubePath(
            painter,
            [
              [-0.02, 0, 0],
              [0.02, 0, 0],
            ],
            0.03,
            linearColor('#c8202e', 0.1),
            8,
          );
        },
      ),
    );
  } else {
    hindLegs.forEach((leg) => drawLeg(leg, 1));
  }
  if (hasTail) {
    scene.mesh(
      {
        bone: tailPart.b,
      },
      (painter: PropShape) =>
        addTubePath(
          painter,
          [
            [0, 0, 0],
            [0, 0.07, -0.07],
            [0, 0.17, -0.09],
            [0, 0.24, -0.04],
            [0, 0.26, 0.02],
          ],
          [0.035, 0.034, 0.036, 0.03, 0.012],
          coat,
          7,
        ),
    );
  }
  const rootMatrix = new Matrix4();
  const placePart = (part: CorgiPart, offsetX: number, offsetY: number, offsetZ: number, pitch = 0, yaw = 0, roll = 0) => {
    part.matrix
      .copy(rootMatrix)
      .multiply(poseMatrixA.makeTranslation(offsetX, offsetY, offsetZ))
      .multiply(poseMatrixB.makeRotationFromEuler(poseEuler.set(pitch * DEGREE, yaw * DEGREE, roll * DEGREE, 'YXZ')));
    part.b.set(part.matrix);
  };
  return {
    positionX: 0,
    positionZ: 0,
    heading: 0,
    off() {
      for (const part of [bodyPart, headPart, tailPart, ...frontLegs, ...hindLegs, ...wheels]) {
        part.b.set(HIDDEN_PLACE);
      }
    },
    neck() {
      return [
        this.positionX + Math.sin(this.heading * DEGREE) * halfLength * scale,
        (bodyY + bodyRadius + 0.06) * scale + (this.positionY || 0),
        this.positionZ + Math.cos(this.heading * DEGREE) * halfLength * scale,
      ];
    },
    set({
      x = 0,
      y = 0,
      z = 0,
      a: heading = 0,
      gaitPhase = null,
      sit: sitAmount = 0,
      lie: lieAmount = 0,
      headYaw = 0,
      headPitch = 0,
      headRoll = 0,
      wag: wagAngle = 0,
      roll: bodyRoll = 0,
    }) {
      this.positionX = x;
      this.positionZ = z;
      this.heading = heading;
      this.positionY = y;
      const isWalking = gaitPhase !== null;
      const bounce = isWalking ? Math.abs(Math.sin(gaitPhase)) * (hasCart ? 0.03 : 0.06) : 0;
      const bodyPitch = (isWalking ? (hasCart ? -3.5 * Math.abs(Math.sin(gaitPhase)) : 6 * Math.cos(gaitPhase)) : 0) - 34 * sitAmount;
      const pivotY = hasCart ? 0.17 : 0.05;
      const pivotZ = -halfLength;
      const drop = -(legHeight - 0.05) * lieAmount - (sitAmount ? 0.05 * sitAmount : 0);
      rootMatrix
        .makeTranslation(x, y + (hasCart ? 0 : bounce) * scale + drop * scale, z)
        .multiply(poseMatrixB.makeRotationY(heading * DEGREE))
        .multiply(poseMatrixA.makeScale(scale, scale, scale))
        .multiply(poseMatrixA.makeTranslation(0, pivotY, pivotZ))
        .multiply(poseMatrixB.makeRotationFromEuler(poseEuler.set(bodyPitch * DEGREE, 0, bodyRoll * DEGREE)))
        .multiply(poseMatrixA.makeTranslation(0, -pivotY, -pivotZ));
      placePart(bodyPart, 0, 0, 0);
      placePart(
        headPart,
        0,
        bodyY + bodyRadius + 0.13 - 0.07 * lieAmount,
        halfLength * 1.06 + 0.02 * lieAmount,
        headPitch - bodyPitch * 0.8,
        headYaw,
        headRoll,
      );
      const stride = isWalking ? 44 : 0;
      frontLegs.forEach((leg, legIndex) =>
        placePart(
          leg,
          (legIndex ? 1 : -1) * bodyRadius * 0.55,
          legHeight + 0,
          frontLegZ,
          isWalking ? stride * Math.sin(gaitPhase + legIndex * 0.55) : -bodyPitch - 84 * lieAmount,
        ),
      );
      if (hasCart) {
        wheels.forEach((wheel, wheelIndex) =>
          placePart(wheel, (wheelIndex ? 1 : -1) * 0.25, 0.17, -halfLength - 0.02, this.wheelAngle || 0),
        );
      } else {
        hindLegs.forEach((leg, legIndex) =>
          placePart(
            leg,
            (legIndex ? 1 : -1) * bodyRadius * 0.6,
            legHeight + 0,
            -halfLength * 0.72,
            isWalking ? stride * Math.sin(gaitPhase + 2.5 + legIndex * 0.5) : -bodyPitch * 0.2 - 62 * sitAmount + 88 * lieAmount,
          ),
        );
      }
      if (hasTail) {
        placePart(tailPart, 0, bodyY + bodyRadius * 0.7, -halfLength, -10, 0, wagAngle);
      }
      return this;
    },
  };
};
