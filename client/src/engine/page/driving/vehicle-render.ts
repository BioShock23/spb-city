import physicalVehicleVertex from './shaders/physical-vehicle.vert.glsl';
import physicalVehicleFragment from './shaders/physical-vehicle.frag.glsl';
import type { BufferAttribute, InstancedBufferGeometry } from 'three';
import type { VehicleProfile } from '../../shared/driving/vehicles.ts';
import type { PlayerCar } from '../player/car-drive.ts';
import type { EngineGeometry, EngineMesh } from '../render/draw-batching.ts';

/** чем заводить сетки машины: сцена и классы three */
export interface VehicleKit {
  add: (
    geometry: EngineGeometry,
    vertex: string,
    fragment: string,
    uniforms: Record<string, { value: Float32Array }>,
    defines: string,
    options: { side: 2 },
  ) => EngineMesh;
  Geometry: typeof InstancedBufferGeometry;
  Attribute: typeof BufferAttribute;
}

export const vehicleRender = (() => {
  // Vertex components in the model's right/up/forward coordinate system.
  // Chassis and wheels share a single draw. Wheels follow the road slope only.
  // GLB interleaved layout is validated at build time. Positions are in
  // 1/8192 m units. Byte 6 selects a hub and byte 7 selects a material effect.
  function unpack(profile: VehicleProfile, { buffer, count }: { buffer: string; count: number }) {
    const bytes = Uint8Array.from(atob(buffer), c => c.charCodeAt(0));
    const coords = new Int16Array(bytes.buffer);
    const normals = new Int8Array(bytes.buffer);
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const color = new Float32Array(count * 4);
    const aHub = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const offset = i * 16;
      for (let k = 0; k < 3; k++) {
        position[3*i+k] = coords[8*i+k] / 8192;
        normal[3*i+k] = normals[offset+8+k] / 127;
        color[4*i+k] = bytes[offset+12+k] / 255;
      }
      color[4*i+3] = bytes[offset+7];
      const wheel = bytes[offset+6];
      if (wheel) {
        const [x,z] = profile.wheels[wheel - 1];
        aHub.set([x, profile.wheelRadius, z], 3*i);
      }
    }
    return { position, normal, color, aHub, index: new Uint16Array(bytes.buffer, count * 16) };
  }

  function createRenderer({ add, Geometry, Attribute }: VehicleKit) {
    const layers = new Map<VehicleProfile, EngineMesh>();
    const uniform = () => ({ value: new Float32Array(4) });
    const uVehicle = uniform(), uChassis = uniform(), uWheels = uniform(), uLights = uniform();
    let active: EngineMesh | undefined;
    const load = (profile: VehicleProfile) => {
      const { index, ...fields } = unpack(profile, __SPB_MODELS__[profile.id]);
      const geometry: EngineGeometry = new Geometry();
      geometry.instanceCount = 1;
      for (const [name, data] of Object.entries(fields))
        geometry.setAttribute(name, new Attribute(data, name === 'color' ? 4 : 3));
      geometry.setIndex(new Attribute(index, 1));
      const layer = add(geometry, physicalVehicleVertex, physicalVehicleFragment, {uVehicle, uChassis, uWheels, uLights}, '', {side: 2});
      layers.set(profile, layer);
      return layer;
    };
    return (vehicle: PlayerCar, profile: VehicleProfile, inside: boolean, spin: { front: number; rear: number }, time: number) => {
      if (active) active.userData.on = false;
      const parked = !vehicle.on && vehicle.parkedCar?.on ? vehicle.parkedCar : null;
      if (profile.stock || (!parked && (!vehicle.on || inside))) return;
      const car = vehicle.carState;
      active = layers.get(profile) ?? load(profile);
      active.userData.on = true;
      if (parked) {
        uVehicle.value.set([parked.x, parked.z + .05, -parked.y, parked.yaw]);
        uChassis.value.set([car.slopePitch, 0, 0, 0]);
        uWheels.value.fill(0);
        uWheels.value[3] = car.slopeRoll;
        uLights.value.fill(0);
      } else {
        // BF stores g at pavement height. The city places tyre contact
        // at (g - .15) + .05, the same elevation as the road markings.
        uVehicle.value.set([car.x, car.g - .1, -car.y, car.a]);
        uChassis.value.set([car.slopePitch, car.r, car.pitch, car.heave]);
        uWheels.value.set([spin.front, spin.rear, car.steerAngle, car.slopeRoll]);
        const blink = (time % .8) < .4;
        const signal = vehicle.turnSignal === 4 ? -1 : vehicle.turnSignal === 2 ? 1 : 0;
        uLights.value.set([1, car.isBraking, blink ? signal : 0, car.gear < 0 ? 1 : 0]);
      }
    };
  }
  return { createRenderer, unpack };
})();
