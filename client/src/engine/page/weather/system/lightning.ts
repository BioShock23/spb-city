import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { SharedUniforms, Uniform } from '../../render/shared-uniforms.ts';
import type { Vector3 } from 'three';
import type { WeatherParts } from '../system.ts';

export const peterPaulSpire = [37, -1241, 121];

/** молния: ломаный ствол и девять ветвей */
export function createLightning({ meshes, cloudParams }: Pick<WeatherParts, 'meshes' | 'cloudParams'>) {
  let segmentCount = 0;
  const addBoltSegment = (from: number[], to: number[], width: number) => {
    if (segmentCount >= 420) {
      return;
    }
    const positions = meshes.boltPositions!.array;
    const ends = meshes.boltEnds!.array;
    const base = segmentCount++ * 16;
    for (let corner = 0; corner < 4; corner++) {
      const point = corner > 1 ? to : from;
      const side = (corner % 2) * 2 - 1;
      positions[base + corner * 4] = point[0];
      positions[base + corner * 4 + 1] = point[1];
      positions[base + corner * 4 + 2] = point[2];
      positions[base + corner * 4 + 3] = side;
      ends[base + corner * 4] = to[0] + (corner > 1 ? to[0] - from[0] : 0);
      ends[base + corner * 4 + 1] = to[1] + (corner > 1 ? to[1] - from[1] : 0);
      ends[base + corner * 4 + 2] = to[2] + (corner > 1 ? to[2] - from[2] : 0);
      ends[base + corner * 4 + 3] = width;
    }
  };
  function jaggedPath(from: number[], to: number[], depth: number, spread: number) {
    let path = [from, to];
    for (let level = 0; level < depth; level++) {
      const refined = [path[0]];
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        const jitter = vectorLength(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * spread;
        refined.push(
          [
            (a[0] + b[0]) / 2 + (Math.random() - 0.5) * jitter,
            (a[1] + b[1]) / 2 + (Math.random() - 0.5) * jitter * 0.4,
            (a[2] + b[2]) / 2 + (Math.random() - 0.5) * jitter,
          ],
          b,
        );
      }
      path = refined;
    }
    return path;
  }
  function strikeLightning(x: number, z: number) {
    segmentCount = 0;
    const spread = () => Math.random() - 0.5;
    const groundY = x == peterPaulSpire[0] ? peterPaulSpire[2] : 0;
    const boltStart = [x + spread() * 700, cloudParams[0] + 120, z + spread() * 700];
    const trunk = jaggedPath(boltStart, [x, groundY, z], 6, 0.34);
    for (let i = 1; i < trunk.length; i++) {
      addBoltSegment(trunk[i - 1], trunk[i], 1);
    }
    for (let branchIndex = 0; branchIndex < 9; branchIndex++) {
      const forkIndex = (4 + Math.random() * (trunk.length * 0.75)) | 0;
      const fork = trunk[forkIndex];
      const drop = (fork[1] - groundY) * (0.25 + 0.45 * Math.random());
      const branch = jaggedPath(fork, [fork[0] + spread() * drop * 2.2, fork[1] - drop, fork[2] + spread() * drop * 2.2], 4, 0.42);
      for (let i = 1; i < branch.length; i++) {
        addBoltSegment(branch[i - 1], branch[i], 0.42 * (1 - i / branch.length) + 0.06);
      }
    }
    meshes.lightning!.geometry.setDrawRange(0, segmentCount * 6);
    meshes.boltPositions!.needsUpdate = meshes.boltEnds!.needsUpdate = true;
  }
  return strikeLightning;
}

/** подсвечивает солнце, небо и горизонт вспышкой */
export const lightByFlash = (uniforms: SharedUniforms, flash: number) => {
  if (flash < 0.004) {
    return;
  }
  const boost = uniforms.uNight.value > 0.9 ? 1 : 1.7;
  const addLight = (uniform: Uniform<Vector3>, r: number, g: number, b: number) => {
    uniform.value.x += r * flash * boost;
    uniform.value.y += g * flash * boost;
    uniform.value.z += b * flash * boost;
  };
  addLight(uniforms.uSunC, 2.6, 3.1, 4.2);
  addLight(uniforms.uAmbT, 0.22, 0.27, 0.38);
  addLight(uniforms.uHor, 0.1, 0.13, 0.19);
};
