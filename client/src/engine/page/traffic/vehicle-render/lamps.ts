import { carLightDimensions } from '../car-rendering.ts';
import { markUpload } from './mark-upload.ts';
import type { EngineMaterial } from '../../render/materials.ts';
import type { VehicleFrame } from '../vehicle-render.ts';
import type { InstancedBufferGeometry, Mesh } from 'three';

const LAMP_CAPACITY = 260;

export type Lamps = ReturnType<typeof createLamps>;

/** одна сетка на все фары */
export type LightsMesh = Mesh<InstancedBufferGeometry, EngineMaterial>;

/** огни машин и искры на проводах: один общий меш */
export const createLamps = ({ mesh, frame }: { mesh: LightsMesh; frame: VehicleFrame }) => {
  const instances = mesh.geometry.attributes.iA!.array as Float32Array;
  let parkedCount = 0;
  const lamps = {
    count: 0,

    pushLights(kind: number, x: number, height: number, y: number, yaw: number, widthScale: number, lengthScale: number, flags: number, speed: number, colorSeed: number) {
      if (lamps.count >= LAMP_CAPACITY) {
        return;
      }
      const offset = lamps.count++ * 12;
      const layout = carLightDimensions[kind] || carLightDimensions[0];
      instances[offset] = x - frame.originX;
      instances[offset + 1] = height;
      instances[offset + 2] = -(y - frame.originY);
      instances[offset + 3] = Math.PI - yaw;
      instances[offset + 4] = layout[0] * widthScale;
      instances[offset + 5] = layout[1] * lengthScale;
      instances[offset + 6] = layout[2] * lengthScale;
      instances[offset + 7] = layout[3];
      instances[offset + 8] = flags;
      instances[offset + 9] = speed;
      instances[offset + 10] = colorSeed;
      instances[offset + 11] = 0;
    },

    pushSpark(x: number, height: number, y: number, age: number, seed: number) {
      if (lamps.count >= LAMP_CAPACITY || age >= 1) {
        return;
      }
      const offset = lamps.count++ * 12;
      instances[offset] = x - frame.originX;
      instances[offset + 1] = height;
      instances[offset + 2] = -(y - frame.originY);
      instances.fill(0, offset + 3, offset + 9);
      instances[offset + 9] = age;
      instances[offset + 10] = (seed % 9.7) + 0.31;
      instances[offset + 11] = 1;
    },

    clear() {
      lamps.count = 0;
    },

    keepParked() {
      parkedCount = lamps.count;
    },

    restoreParked() {
      lamps.count = parkedCount;
    },

    upload() {
      markUpload(mesh.geometry, 0, lamps.count);
      mesh.geometry.instanceCount = lamps.count;
      mesh.visible = lamps.count > 0;
      (mesh.material as EngineMaterial).uniforms.uO.value.set(frame.originX, 0, -frame.originY);
    },
  };
  return lamps;
};
