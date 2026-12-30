import { Matrix4 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { PostParts } from '../post-pipeline.ts';

const halton = (index: number, base: number) => {
  let fraction = 1;
  let result = 0;
  for (; index > 0;) {
    fraction /= base;
    result += fraction * (index % base);
    index = (index / base) | 0;
  }
  return result;
};

const JITTER_OFFSETS = [...Array(32)].map((_hole, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

/** дрожание камеры для сглаживания и перевод точек кадра в прошлый кадр */
export function createViewHistory({
  frame,
  targets,
  uniforms,
  sharedUniforms,
}: Pick<PostParts, 'frame' | 'targets' | 'uniforms' | 'sharedUniforms'>) {
  const viewProj = new Matrix4();
  const prevViewProj = new Matrix4();
  const invViewProj = new Matrix4();
  const reprojectFrom = new Matrix4();
  let savedProj8 = 0;
  let savedProj9 = 0;
  let reflectionProj8 = 0;
  let reflectionProj9 = 0;
  const jitterCamera = (camera: PerspectiveCamera) => {
    viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const projection = camera.projectionMatrix.elements;
    savedProj8 = projection[8];
    savedProj9 = projection[9];
    frame.frameIndex++;
    const cycle = frame.renderWidth < frame.outputWidth * 0.8 ? 16 : 8;
    const jitter = JITTER_OFFSETS[frame.frameIndex % cycle];
    if (frame.useTaa) {
      uniforms.uJ.value.set(jitter[0], jitter[1]);
      projection[8] -= (2 * jitter[0]) / frame.renderWidth;
      projection[9] -= (2 * jitter[1]) / frame.renderHeight;
    } else {
      uniforms.uJ.value.set(0, 0);
    }
    sharedUniforms.uFr.value = frame.useTaa ? frame.frameIndex % 64 : 0;
  };
  const restoreCamera = (camera: PerspectiveCamera) => {
    const projection = camera.projectionMatrix.elements;
    invViewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
    projection[8] = savedProj8;
    projection[9] = savedProj9;
  };
  const jitterMirror = (camera: PerspectiveCamera) => {
    const projection = camera.projectionMatrix.elements;
    reflectionProj8 = projection[8];
    reflectionProj9 = projection[9];
    if (frame.useTaa) {
      const jitter = JITTER_OFFSETS[(frame.frameIndex * 5 + 3) % 16];
      projection[8] -= (2 * jitter[0]) / targets.reflection!.width;
      projection[9] -= (2 * jitter[1]) / targets.reflection!.height;
    }
  };
  const restoreMirror = (camera: PerspectiveCamera) => {
    const projection = camera.projectionMatrix.elements;
    projection[8] = reflectionProj8;
    projection[9] = reflectionProj9;
  };
  const loadCamera = (camera: PerspectiveCamera, tanHalfFov: number) => {
    uniforms.tD.value = targets.scene!.depthTexture;
    uniforms.uNF.value.set(camera.near, camera.far);
    uniforms.uPr.value.set(tanHalfFov * camera.aspect, tanHalfFov);
    uniforms.uIV.value.copy(invViewProj);
    uniforms.uIM.value.copy(camera.matrixWorld);
    uniforms.uVM.value.copy(camera.matrixWorldInverse);
    reprojectFrom.copy(prevViewProj);
    if (frame.historyResetFrames) {
      reprojectFrom.copy(viewProj);
    }
  };
  const loadReprojection = () => {
    uniforms.uPM.value.multiplyMatrices(reprojectFrom, invViewProj);
    uniforms.uPV.value.copy(reprojectFrom);
  };
  const loadDirections = (camera: PerspectiveCamera, tanHalfFov: number) => {
    const world = camera.matrixWorld.elements;
    uniforms.uFd3.value.set(-world[8], -world[9], -world[10]);
    uniforms.uFd.value.copy(uniforms.uFd3.value);
    uniforms.uFdx.value.set(world[0], world[1], world[2]).multiplyScalar(tanHalfFov * camera.aspect);
    uniforms.uFdy.value.set(world[4], world[5], world[6]).multiplyScalar(tanHalfFov);
  };
  const endFrame = () => {
    prevViewProj.copy(viewProj);
    if (frame.historyResetFrames) {
      frame.historyResetFrames--;
    }
  };
  return {
    viewProj,
    invViewProj,
    reprojectFrom,
    jitterCamera,
    restoreCamera,
    jitterMirror,
    restoreMirror,
    loadCamera,
    loadReprojection,
    loadDirections,
    endFrame,
  };
}
