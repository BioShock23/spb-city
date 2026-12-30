import type { GpuFence, GpuFences } from './material-bake.ts';
import type { Vector3 } from 'three';
import type { Flag } from '../../shared/math/scalar.ts';

/** запрос видимости GPU и когда перерисовывать отражения */
export type OcclusionProbe = ReturnType<typeof createOcclusionProbe>;

export function createOcclusionProbe(gl: WebGL2RenderingContext, fences: GpuFences | false, isBusy: () => boolean) {
  let fence: GpuFence | null = null;
  let query: WebGLQuery | null = null;
  let queryState: number | boolean = false;
  let lastVisibleFrame = -1000000000;
  let frame = 0;
  let drawnFrame = -1000000000;
  let drawnX = 0;
  let drawnY = 0;
  let drawnZ = 0;
  let drawnYaw = 0;
  let drawnPitch = 0;
  let drawnKey = 0;
  const probe = {
    maxSkippedFrames: 1,
    off: 0,
    drew: false as Flag,
    get isVisible() {
      return probe.off || frame - lastVisibleFrame < 9;
    },
    begin() {
      if (!(queryState || probe.off)) {
        query ??= gl.createQuery();
        gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query);
        queryState = 2;
      }
    },
    end() {
      if (queryState == 2) {
        gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
        queryState = 1;
        if (fences) {
          fence = fences.mark();
        }
      }
    },
    step() {
      if (fences) {
        if (isBusy()) {
          return;
        }
        if (fence) {
          if (!fences.done(fence)) {
            return;
          }
          fence = null;
        }
      }
      frame++;
      if (queryState == 1 && gl.getQueryParameter(query!, gl.QUERY_RESULT_AVAILABLE)) {
        queryState = false;
        if (gl.getQueryParameter(query!, gl.QUERY_RESULT)) {
          lastVisibleFrame = frame;
        }
      }
    },
    need(cameraPos: Vector3, yaw: number, pitch: number, sceneKey: number, isForced: boolean) {
      const isNeeded =
        probe.off ||
        isForced ||
        frame - drawnFrame > probe.maxSkippedFrames ||
        Math.abs(Math.sin(yaw - drawnYaw)) + Math.abs(pitch - drawnPitch) > 0.024 ||
        sceneKey != drawnKey ||
        Math.abs(cameraPos.x - drawnX) + Math.abs(cameraPos.y - drawnY) * 2 + Math.abs(cameraPos.z - drawnZ) > 4;
      if (isNeeded) {
        drawnFrame = frame;
        drawnX = cameraPos.x;
        drawnY = cameraPos.y;
        drawnZ = cameraPos.z;
        drawnYaw = yaw;
        drawnPitch = pitch;
        drawnKey = sceneKey;
      }
      return isNeeded;
    },
    old(cameraPos: Vector3) {
      return (
        frame - drawnFrame < 90 && Math.abs(cameraPos.x - drawnX) + Math.abs(cameraPos.y - drawnY) * 2 + Math.abs(cameraPos.z - drawnZ) < 12
      );
    },
    drop() {
      drawnFrame = -1000000000;
      lastVisibleFrame = -1000000000;
    },
  };
  return probe;
}
