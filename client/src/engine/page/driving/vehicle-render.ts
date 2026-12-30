import type { BufferAttribute, InstancedBufferGeometry } from 'three';
import type { VehicleProfile } from '../../shared/driving/vehicles.ts';
import type { PlayerCar } from '../player/car-drive.ts';
import type { CarState } from '../player/car-drive/state.ts';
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
  const vertex = `
in vec3 position,normal,aHub;
in vec4 color;
uniform mat4 uVP;
uniform vec4 uVehicle,uChassis,uWheels,uLights;
out vec3 vP,vN,vPaint,vLight;
out float vGloss;
mat2 vehicleTurn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){
  vec3 p=position,n=normal;
  if(aHub.y>0.){
    bool front=aHub.z>0.;
    mat2 roll=vehicleTurn(front?-uWheels.x:-uWheels.y);
    p-=aHub;
    p.yz=roll*p.yz;
    n.yz=roll*n.yz;
    if(front){
      mat2 steer=vehicleTurn(uWheels.z*(1.+.1*sign(uWheels.z*aHub.x)));
      p.xz=steer*p.xz;
      n.xz=steer*n.xz;
    }
    p+=aHub;
  }else{
    mat2 tilt=vehicleTurn(-uChassis.y),pitch=vehicleTurn(uChassis.z);
    p.y-=.36;
    p.xy=tilt*p.xy;
    n.xy=tilt*n.xy;
    p.yz=pitch*p.yz;
    n.yz=pitch*n.yz;
    p.y+=.36+uChassis.w;
  }
  mat2 bank=vehicleTurn(-uWheels.w),slope=vehicleTurn(uChassis.x),yaw=vehicleTurn(uVehicle.w);
  p.xy=bank*p.xy;
  n.xy=bank*n.xy;
  p.yz=slope*p.yz;
  n.yz=slope*n.yz;
  p.xz=yaw*p.xz;
  n.xz=yaw*n.xz;
  p.z=-p.z;
  n.z=-n.z;
  vP=uVehicle.xyz+p;
  vN=n;
  vPaint=color.rgb;
  int kind=int(color.w+.5);
  vGloss=kind==1?.12:kind==2?.4:0.;
  vLight=vec3(0);
  if(kind==3)vLight=vec3(.62,.79,1.)*uLights.x*(.22+uNight);
  if(kind==4)vLight=vec3(1.,.015,.009)*(.14*uLights.x+uLights.y);
  if(kind==5&&sign(position.x)==uLights.z)vLight=vec3(1.9,.45,.012);
  if(kind==6)vLight=vec3(.85,.91,1.)*uLights.w;
  gl_Position=uVP*vec4((uVehicle.xyz-uCam)+p,0.)+uVP*vec4(uCam,1.);
}`;

  const fragment = `
in vec3 vP,vN,vPaint,vLight;
in float vGloss;
out vec4 O;
void main(){
  vec3 n=normalize(vN),eye=normalize(uCam-vP);
  vec3 col=lit(vPaint,n,vP,1.,1.);
  if(vGloss>0.){
    float edge=pow(1.-clamp(dot(n,eye),0.,1.),4.);
    col=mix(col,env(reflect(-eye,n)),vGloss*(.48+edge));
  }
  O=vec4(fog(col+vLight,vP),1.);
}`;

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
      const layer = add(geometry, vertex, fragment, {uVehicle, uChassis, uWheels, uLights}, '', {side: 2});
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
        uChassis.value.set([car.slopePitch, car.r, (car as CarState & { pan: number }).pan, car.heave]);
        uWheels.value.set([spin.front, spin.rear, car.steerAngle, car.slopeRoll]);
        const blink = (time % .8) < .4;
        const signal = vehicle.turnSignal === 4 ? -1 : vehicle.turnSignal === 2 ? 1 : 0;
        uLights.value.set([1, car.isBraking, blink ? signal : 0, car.gear < 0 ? 1 : 0]);
      }
    };
  }
  return { createRenderer, unpack };
})();
