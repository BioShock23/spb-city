import type { Bird } from './create-birds.ts';
import type { SetSlotTransform } from '../../props/loose-bodies/create-loose-props/slot-mesh.ts';
/** ставит кости птицы по её месту, наклону и взмаху крыльев */
export function createBirdPose({ setBone }: { setBone: SetSlotTransform }) {
  const rotation = new Float64Array(9);
  return function poseBird(bird: Bird, size: number, wingOpen: number) {
    const cosYaw = Math.cos(Math.PI - bird.a);
    const sinYaw = Math.sin(Math.PI - bird.a);
    const cosPitch = Math.cos(-bird.pitch);
    const sinPitch = Math.sin(-bird.pitch);
    const cosRoll = Math.cos(bird.roll);
    const sinRoll = Math.sin(bird.roll);
    const m00 = cosYaw * cosRoll + sinYaw * sinPitch * sinRoll;
    const m01 = -cosYaw * sinRoll + sinYaw * sinPitch * cosRoll;
    const m02 = sinYaw * cosPitch;
    const m10 = cosPitch * sinRoll;
    const m11 = cosPitch * cosRoll;
    const m12 = -sinPitch;
    const m20 = -sinYaw * cosRoll + cosYaw * sinPitch * sinRoll;
    const m21 = sinYaw * sinRoll + cosYaw * sinPitch * cosRoll;
    const m22 = cosYaw * cosPitch;
    const matrix = rotation;
    const x = bird.x;
    const y = bird.y + 0.085 * size * ((bird.isFlying && wingOpen) as number, 1);
    const z = -bird.z;
    matrix[0] = m00;
    matrix[1] = m01;
    matrix[2] = m02;
    matrix[3] = m10;
    matrix[4] = m11;
    matrix[5] = m12;
    matrix[6] = m20;
    matrix[7] = m21;
    matrix[8] = m22;
    setBone(bird.firstBone, matrix, x, y, z, 1);
    const flapAngle = wingOpen > 0.02 ? (Math.sin(bird.flapPhase) * 0.95 * (bird.flapStrength ?? 1) + 0.22) * wingOpen : 0;
    const fold = 1 - wingOpen;
    for (const side of [-1, 1]) {
      const cosFlap = Math.cos(flapAngle);
      const sinFlap = Math.sin(flapAngle) * side;
      const foldAngle = fold * 1.35 * side;
      const cosFold = Math.cos(foldAngle);
      const sinFold = Math.sin(foldAngle);
      const shrink = 1 - 0.42 * fold;
      const shoulderX = side * 0.028 * size;
      const shoulderY = 0.025 * size;
      const shoulderZ = 0.02 * size * (1 + fold);
      const w00 = cosFlap * cosFold * shrink;
      const w01 = -sinFlap;
      const w02 = cosFlap * sinFold * shrink;
      const w10 = sinFlap * cosFold * shrink;
      const w11 = cosFlap;
      const w12 = sinFlap * sinFold * shrink - fold * 0;
      const w20 = -sinFold * shrink;
      const w22 = cosFold * shrink;
      matrix[0] = m00 * w00 + m01 * w10 + m02 * w20;
      matrix[1] = m00 * w01 + m01 * w11;
      matrix[2] = m00 * w02 + m01 * w12 + m02 * w22;
      matrix[3] = m10 * w00 + m11 * w10 + m12 * w20;
      matrix[4] = m10 * w01 + m11 * w11;
      matrix[5] = m10 * w02 + m11 * w12 + m12 * w22;
      matrix[6] = m20 * w00 + m21 * w10 + m22 * w20;
      matrix[7] = m20 * w01 + m21 * w11;
      matrix[8] = m20 * w02 + m21 * w12 + m22 * w22;
      setBone(
        bird.firstBone + (side < 0 ? 1 : 2),
        matrix,
        x + m00 * shoulderX + m01 * shoulderY + m02 * shoulderZ,
        y + m10 * shoulderX + m11 * shoulderY + m12 * shoulderZ,
        z + m20 * shoulderX + m21 * shoulderY + m22 * shoulderZ,
        1,
      );
    }
  };
}
