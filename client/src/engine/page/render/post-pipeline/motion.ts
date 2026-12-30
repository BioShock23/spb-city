import { Matrix4, Vector4 } from 'three';
import type { PostFrame } from './targets.ts';
import type { PostUniforms } from './uniforms.ts';

/** движение машин, прохожих и транспорта игрока с прошлого кадра, чтобы сглаживание не смазывало их */
/** кому считать смаз движения: сюда складывают прошлое место */
export interface MotionOwner {
  motionTrack?: number[];
}

interface Mover {
  motionTrack: number[];
  w: number;
  halfLength: number;
  boxHeight: number;
  distance: number;
}

export function createMotion({ frame, uniforms }: { frame: PostFrame; uniforms: PostUniforms }) {
  const movers: Mover[] = [];
  let moverCount = 0;
  let walkerCount = 0;
  const ownBox = new Vector4();
  const prevOwnMatrix = new Matrix4();
  const inverseOwnMatrix = new Matrix4();
  let hasOwnPrevious = false;
  let ownExtraMatrix: Matrix4 | null = null;
  const trackVehicle = (
    vehicle: MotionOwner,
    posX: number,
    posY: number,
    posZ: number,
    heading: number,
    halfWidth: number,
    halfLength: number,
    boxHeight: number,
    distance: number,
  ) => {
    if (!frame.useTaa) {
      return;
    }
    const track = vehicle.motionTrack || (vehicle.motionTrack = [0, 0, 0, 0, -9, 0, 0, 0, 0]);
    if (track[4] != frame.frameIndex) {
      track[5] = track[0];
      track[6] = track[1];
      track[7] = track[2];
      track[8] = track[3];
      track[9] = (track[4] == frame.frameIndex - 1) as unknown as number;
      track[0] = posX;
      track[1] = posY;
      track[2] = posZ;
      track[3] = heading;
      track[4] = frame.frameIndex;
    }
    if (
      !track[9] ||
      Math.abs(posX - track[5]) + Math.abs(posY - track[6]) > 6 ||
      Math.abs(posX - track[5]) + Math.abs(posY - track[6]) < 0.0005
    ) {
      return;
    }
    const mover = movers[moverCount] || (movers[moverCount] = {} as Mover);
    moverCount++;
    mover.motionTrack = track;
    mover.w = halfWidth;
    mover.halfLength = halfLength;
    mover.boxHeight = boxHeight;
    mover.distance = distance;
  };
  const trackWalker = (walker: MotionOwner, posX: number, posY: number, posZ: number) => {
    if (!frame.useTaa) {
      return 0;
    }
    const track = walker.motionTrack || (walker.motionTrack = [0, 0, 0, -9]);
    const dx = posX - track[0];
    const dy = posY - track[1];
    const dz = posZ - track[2];
    const wasSeenLastFrame = track[3] == frame.frameIndex - 1;
    track[0] = posX;
    track[1] = posY;
    track[2] = posZ;
    track[3] = frame.frameIndex;
    const movedSq = dx * dx + dy * dy + dz * dz;
    if (!wasSeenLastFrame || movedSq < 1e-8 || movedSq > 4 || walkerCount > 62) {
      return 0;
    }
    uniforms.uWk.value[++walkerCount].set(dx, dz, -dy, 0);
    return walkerCount;
  };
  const trackOwn = (boxX: number, boxY: number, boxZ: number, boxRadius: number, matrix: Matrix4, extraMatrix?: Matrix4 | null) => {
    ownExtraMatrix = extraMatrix || null;
    if (hasOwnPrevious) {
      uniforms.uPB.value.copy(prevOwnMatrix).multiply(inverseOwnMatrix.copy(matrix).invert());
    } else {
      uniforms.uPB.value.identity();
    }
    prevOwnMatrix.copy(matrix);
    hasOwnPrevious = true;
    ownBox.set(boxX, boxY, boxZ, boxRadius);
  };
  const loadOwn = (reprojectFrom: Matrix4, invViewProj: Matrix4) => {
    walkerCount = 0;
    if (hasOwnPrevious && !frame.historyResetFrames) {
      uniforms.uPB.value.premultiply(reprojectFrom).multiply(invViewProj);
      if (ownExtraMatrix) {
        uniforms.uPB.value.multiply(ownExtraMatrix);
      }
    }
  };
  const loadMovers = (isUnderground: boolean) => {
    for (let i = moverCount; i < movers.length; i++) {
      movers[i].distance = 1000000000;
    }
    if (moverCount > 1) {
      movers.sort((a, b) => a.distance - b.distance);
    }
    const moving = (uniforms.uMn.value = frame.historyResetFrames || isUnderground ? 0 : Math.min(moverCount, 10));
    moverCount = 0;
    for (let j = 0; j < moving; j++) {
      const mover = movers[j];
      const track = mover.motionTrack;
      uniforms.uMa.value[j].set(track[0], -track[1], track[2], mover.boxHeight);
      uniforms.uMb.value[j].set(Math.sin(track[3]), Math.cos(track[3]), mover.w, mover.halfLength);
      uniforms.uMc.value[j].set(track[5], -track[6], track[7] - track[2], track[8]);
    }
    uniforms.uBx.value.copy(ownBox);
    if (!hasOwnPrevious || frame.historyResetFrames) {
      uniforms.uBx.value.w = 0;
    }
  };
  const endFrame = () => {
    if (ownBox.w <= 0) {
      hasOwnPrevious = false;
    }
    ownBox.w = 0;
  };
  return { trackVehicle, trackWalker, trackOwn, loadOwn, loadMovers, endFrame };
}
