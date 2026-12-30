import type { PerspectiveCamera } from 'three';
import type { PostUniforms } from './uniforms.ts';

/** ближние фонари, чей свет виден в воздухе */
interface LampCandidate {
  lampIndex: number;
  /** квадрат расстояния до камеры */
  r: number;
}

export function createNearbyLamps(uniforms: PostUniforms) {
  const lampPositions = new Float32Array(9000);
  let lampCount = 0;
  const lampCandidates: LampCandidate[] = [];
  const selectNearLamps = (camera: PerspectiveCamera) => {
    const elements = camera.matrixWorld.elements;
    const camX = elements[12];
    const camY = elements[13];
    const camZ = elements[14];
    let candidateCount = 0;
    for (let i = 0; i < lampCount; i++) {
      const dx = lampPositions[i * 3] - camX;
      const dy = lampPositions[i * 3 + 1] - camY;
      const dz = lampPositions[i * 3 + 2] - camZ;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq > 22500 || -(dx * elements[8] + dy * elements[9] + dz * elements[10]) < -8) {
        continue;
      }
      const candidate = lampCandidates[candidateCount] || (lampCandidates[candidateCount] = {} as LampCandidate);
      candidateCount++;
      candidate.lampIndex = i;
      candidate.r = distSq;
    }
    for (let j = candidateCount; j < lampCandidates.length; j++) {
      lampCandidates[j].r = 1000000000;
    }
    lampCandidates.sort((a, b) => a.r - b.r);
    const visibleCount = Math.min(candidateCount, 32);
    const cutoffDistance = candidateCount > 32 ? Math.sqrt(lampCandidates[31].r) : 150;
    uniforms.uLn_.value = visibleCount;
    for (let k = 0; k < visibleCount; k++) {
      const lamp = lampCandidates[k];
      const distance = Math.sqrt(lamp.r);
      uniforms.uLm.value[k].set(
        lampPositions[lamp.lampIndex * 3],
        lampPositions[lamp.lampIndex * 3 + 1],
        lampPositions[lamp.lampIndex * 3 + 2],
        Math.min(1, (cutoffDistance - distance) / (cutoffDistance * 0.3)) * Math.min(1, distance / 14),
      );
    }
  };
  const setLamps = (lampData: ArrayLike<number>, count: number) => {
    let offset = 0;
    for (let i = 0; i < count; i++) {
      lampPositions[offset++] = lampData[i * 5];
      lampPositions[offset++] = lampData[i * 5 + 2];
      lampPositions[offset++] = -lampData[i * 5 + 1];
    }
    lampCount = count;
  };
  return { setLamps, selectNearLamps };
}
