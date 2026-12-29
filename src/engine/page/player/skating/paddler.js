import { lerp } from '../../../shared/math/scalar.js';
import { buildSkaterGeometry } from './build-skater-geometry.js';
import { SHIN_LENGTH, THIGH_LENGTH } from './kit.js';
import { createLimbSolver } from './limb-solver.js';
import { skaterVertex } from './skater-model.js';

/** гребец на сапборде: гребок веслом, руки на весле, ноги на доске; rig появляется при первой гребле */
export function createPaddler({ host, setBone }) {
  const { T: three } = host;
  const Matrix4 = three.Matrix4;
  const { setBasis, solveLimb } = createLimbSolver(three);
  const paddler = { rig: null };
  const vec = (x = 0, y = 0, z = 0) => new three.Vector3(x, y, z);
  const scratch = new Matrix4();
  const torsoScratch = new Matrix4();
  const zeroMatrix = new Matrix4().makeScale(0, 0, 0);
  const handDirection = vec();
  const paddleFront = vec();
  const paddleSideAxis = vec();
  const kneeHint = vec(0, 0.1, 1);
  const paddleBlade = vec();
  const paddleGrip = vec();
  const shaftDirection = vec();
  const shoulder = vec();
  const buildRig = () => {
    const bones = Array.from(
      {
        length: 15,
      },
      () => new Matrix4(),
    );
    const geometry = buildSkaterGeometry(three, 1);
    paddler.rig = {
      K: bones,
      m: host.add(
        geometry,
        skaterVertex,
        host.fs,
        {
          uK: {
            value: bones,
          },
          uC: {
            value: [vec(1, 1, 1), vec(1, 1, 1), vec(1, 1, 1)],
          },
        },
        '',
        {},
      ),
    };
  };
  const bendLimbs = (rider, pelvis) => {
    const bones = rider.K;
    const isRightStroke = rider.px > 0;
    for (const i of [0, 1]) {
      const side = i ? -1 : 1;
      shoulder.set(side * 0.2, 0.41, 0).applyMatrix4(bones[1]);
      const isUpperHand = isRightStroke == !i;
      const hand = vec()
        .copy(paddleBlade)
        .addScaledVector(shaftDirection, isUpperHand ? 1.02 : 1.86);
      hand.addScaledVector(handDirection.copy(hand).sub(shoulder).normalize(), -0.03);
      solveLimb(bones[3 + i * 2], bones[4 + i * 2], shoulder.clone(), hand, 0.29, 0.275, vec(side * 0.8, -0.8, -0.25));
      const hip = vec(side * 0.095, pelvis.y - 0.03, pelvis.z);
      const ankle = vec(side * 0.18, 0.07, i ? -0.06 : 0.08);
      solveLimb(bones[7 + i * 2], bones[8 + i * 2], hip, ankle, THIGH_LENGTH, SHIN_LENGTH, kneeHint);
      bones[11 + i].makeTranslation(ankle.x, ankle.y + 0.02, ankle.z).multiply(scratch.makeRotationY(side * 0.12));
    }
  };
  const placeRig = (rider, boardMatrix) => {
    const bones = rider.K;
    paddler.rig.K[0].identity();
    paddleSideAxis.crossVectors(shaftDirection, paddleFront.set(0, 0, 1).addScaledVector(shaftDirection, -shaftDirection.z).normalize());
    setBasis(paddler.rig.K[1], paddleSideAxis.clone(), shaftDirection.clone(), paddleFront.clone(), paddleBlade);
    const boardY = rider.z;
    for (const matrix of [...bones, paddler.rig.K[0], paddler.rig.K[1]]) {
      matrix.premultiply(boardMatrix);
      const elements = matrix.elements;
      elements[12] += rider.x;
      elements[13] += boardY;
      elements[14] -= rider.y;
    }
    const paddleElements = paddler.rig.K[1].elements;
    rider.bx = paddleElements[12] + paddleElements[4] * 0.2;
    rider.by = -(paddleElements[14] + paddleElements[6] * 0.2);
  };
  paddler.animate = (rider, delta) => {
    const bones = rider.K;
    const cycle = (rider.ph / (2 * Math.PI)) % 1;
    const isStroke = cycle < 0.52;
    const push = rider.push;
    const paddleSide = rider.sd;
    const phase = isStroke ? cycle / 0.52 : (cycle - 0.52) / 0.48;
    const eased = phase * phase * (3 - 2 * phase);
    const bladeForward = isStroke ? lerp(1, -0.42, eased) : lerp(-0.42, 1, eased);
    const bladeHeight = isStroke ? -0.3 - 0.12 * Math.sin(Math.PI * phase) : -0.2 + 0.5 * Math.sin(Math.PI * phase);
    const bladeSide = 0.46 + (isStroke ? 0 : 0.2 * Math.sin(Math.PI * phase));
    rider.px = lerp(rider.px || 0.5, paddleSide * bladeSide, Math.min(1, delta * 9));
    paddleBlade.set(rider.px, lerp(-0.12, bladeHeight, push), lerp(0.35, bladeForward, push));
    paddleGrip.set(lerp(0, rider.px * 0.35, 0.8), 1.36, lerp(0.3, 0.3 + bladeForward * 0.2, push));
    shaftDirection.copy(paddleGrip).sub(paddleBlade).normalize();
    const lean = 0.1 + push * (0.16 + 0.24 * (isStroke ? 1 - eased : eased));
    const crouch = 0.05 + 0.05 * push + rider.wob * 0.12;
    const pelvis = vec(0, 0.9 - crouch, -0.06 - lean * 0.16);
    const boardMatrix = torsoScratch
      .makeRotationY(Math.PI - rider.h)
      .multiply(scratch.makeRotationX(-rider.pt))
      .multiply(scratch.makeRotationZ(-rider.b));
    bones[0].makeTranslation(pelvis.x, pelvis.y, pelvis.z);
    bones[1]
      .copy(bones[0])
      .multiply(scratch.makeTranslation(0, 0.1, 0))
      .multiply(scratch.makeRotationY(-rider.px * 0.5 * push * (isStroke ? 1 - 2 * eased : 2 * eased - 1)))
      .multiply(scratch.makeRotationZ(rider.b * 0.7 - rider.px * 0.12 * push))
      .multiply(scratch.makeRotationX(lean));
    setBone(bones[2], bones[1], 0, 0.52, 0.02, -lean * 0.75, rider.look || 0, 0);
    bendLimbs(rider, pelvis);
    bones[13].copy(zeroMatrix);
    bones[14].copy(zeroMatrix);
    if (!paddler.rig) {
      buildRig();
    }
    placeRig(rider, boardMatrix);
  };
  return paddler;
}
