import { clamp } from '../../../shared/math/scalar.js';

/** сгибает руку или ногу из двух костей так, чтобы конец дотянулся до цели */
export function createLimbSolver(three) {
  const vec = () => new three.Vector3();
  const scratchA = vec();
  const scratchB = vec();
  const scratchC = vec();
  const scratchD = vec();
  const scratchE = vec();
  const setBasis = (matrix, xAxis, yAxis, zAxis, origin) => {
    matrix.makeBasis(xAxis, yAxis, zAxis);
    matrix.setPosition(origin.x, origin.y, origin.z);
    return matrix;
  };
  const orientBone = (matrix, from, to, facing) => {
    const along = scratchC.copy(from).sub(to).normalize();
    const front = scratchD.copy(facing).addScaledVector(along, -facing.dot(along)).normalize();
    const side = scratchE.crossVectors(along, front);
    return setBasis(matrix, side, along, front, from);
  };
  const solveLimb = (upperBone, lowerBone, root, target, upperLength, lowerLength, bendHint) => {
    const toTarget = scratchA.copy(target).sub(root);
    const reach = clamp(toTarget.length(), 0.1, upperLength + lowerLength - 0.004);
    toTarget.normalize();
    const alongDistance = (upperLength * upperLength - lowerLength * lowerLength + reach * reach) / (2 * reach);
    const offsetDistance = Math.sqrt(Math.max(0, upperLength * upperLength - alongDistance * alongDistance));
    const bendDirection = scratchB.copy(bendHint).addScaledVector(toTarget, -bendHint.dot(toTarget)).normalize();
    const joint = vec().copy(root).addScaledVector(toTarget, alongDistance).addScaledVector(bendDirection, offsetDistance);
    const end = vec().copy(root).addScaledVector(toTarget, reach);
    orientBone(upperBone, root, joint, bendHint);
    orientBone(lowerBone, joint, end, bendHint);
  };
  return { setBasis, solveLimb };
}
