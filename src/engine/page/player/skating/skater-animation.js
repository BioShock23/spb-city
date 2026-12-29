import { clamp } from '../../../shared/math/scalar.js';
import { SHIN_LENGTH, SKATE_BLADE_HEIGHT, THIGH_LENGTH } from './kit.js';
import { poseKeys } from './skater-model.js';
import { aimPose } from './skater-pose.js';

/** движение фигуриста: плавный переход к позе, кости, касание льда лезвиями */
export function createSkaterAnimation({ three, setBone }) {
  const scratch = new three.Matrix4();
  const placeBones = (skater, state) => {
    const pose = skater.P;
    const bones = skater.K;
    const root = bones[0];
    root.makeRotationY(Math.PI - skater.h - skater.sp).multiply(scratch.makeRotationZ(-skater.b));
    setBone(bones[1], root, 0, 0.1, 0, pose.tx, pose.ty, 0);
    setBone(bones[2], bones[1], 0, 0.52, 0.02, pose.hx, pose.hy, 0);
    setBone(bones[3], bones[1], 0.2, 0.41, 0, pose.ax, 0, pose.az);
    setBone(bones[4], bones[3], 0, -0.29, 0, pose.ak, 0, 0);
    setBone(bones[5], bones[1], -0.2, 0.41, 0, pose.bx, 0, pose.bz);
    setBone(bones[6], bones[5], 0, -0.29, 0, pose.bk, 0, 0);
    setBone(bones[7], root, 0.095, -0.03, 0, pose.lx, 0, pose.lz);
    setBone(bones[8], bones[7], 0, -THIGH_LENGTH, 0, pose.lk, 0, 0);
    setBone(
      bones[11],
      bones[8],
      0,
      -SHIN_LENGTH,
      0,
      -pose.lx - pose.lk + pose.la * -1 + (state == 'air' ? 0.5 : 0),
      pose.lt,
      -pose.lz * 0.55,
    );
    setBone(bones[9], root, -0.095, -0.03, 0, pose.rx, 0, pose.rz);
    setBone(bones[10], bones[9], 0, -THIGH_LENGTH, 0, pose.rk, 0, 0);
    setBone(bones[12], bones[10], 0, -SHIN_LENGTH, 0, -pose.rx - pose.rk - pose.ra + (state == 'air' ? 0.5 : 0), pose.rt, -pose.rz * 0.55);
    const flutter = Math.sin(skater.t * 7 + skater.ph) * 0.12;
    const scarfLift = clamp(skater.v * 0.13 + Math.abs(skater.w || 0) * 0.06, 0.1, 1.35);
    setBone(bones[13], bones[1], 0.05, 0.49, -0.165, scarfLift - pose.tx + flutter, 0, 0.12 + flutter);
    setBone(bones[14], bones[13], 0, -0.33, 0, flutter * 1.6, 0, -flutter);
  };
  const standOnBlades = (skater, state) => {
    const bones = skater.K;
    const bladeHeights = [bones[11], bones[12]].map((boot) => boot.elements[13] - SKATE_BLADE_HEIGHT * boot.elements[5]);
    const lowest = state == 'fall' ? Math.min(bladeHeights[0], bladeHeights[1], -0.17) : Math.min(bladeHeights[0], bladeHeights[1]);
    const hipY = skater.z - lowest;
    skater.hip = hipY;
    for (const bone of bones) {
      const elements = bone.elements;
      elements[12] += skater.x;
      elements[13] += hipY;
      elements[14] -= skater.y;
    }
    [bones[11], bones[12]].forEach((boot, i) => {
      const elements = boot.elements;
      const foot = skater.foot[i];
      foot[0] = elements[12] - elements[4] * SKATE_BLADE_HEIGHT;
      foot[1] = elements[14] - elements[6] * SKATE_BLADE_HEIGHT;
      foot[2] = bladeHeights[i] - lowest > 0.045 || skater.air || state == 'fall' ? 0 : 1;
    });
  };
  return (skater, delta, state) => {
    const target = skater.G;
    const pose = skater.P;
    aimPose(skater, state);
    const blend = 1 - Math.exp(-delta * (state == 'air' ? 15 : state == 'fall' ? 11 : 9));
    for (const key of poseKeys) {
      pose[key] += (target[key] - pose[key]) * blend;
    }
    placeBones(skater, state);
    standOnBlades(skater, state);
  };
}
