import { crew } from './cabin.ts';
import { vehicles } from '../../shared/driving/vehicles.ts';
import { classicBody, interior, separatePanes } from './cabin-geometry.ts';
import type { BodyData } from './cabin-geometry.ts';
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
    options: { side:2; transparent?:boolean; depthWrite?:boolean; noShadow?:boolean; renderOrder?:number },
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
    const uniform = () => ({ value: new Float32Array(4) });
    function shape({index,...fields}:BodyData) {
      const geometry:EngineGeometry = new Geometry();
      geometry.instanceCount=1;
      for(const [name,data] of Object.entries(fields))
        geometry.setAttribute(name,new Attribute(data,name==='color'?4:3));
      geometry.setIndex(new Attribute(index,1));
      return geometry;
    }
    function makeModel(spec:VehicleProfile) {
      const data=spec.stock ? classicBody(spec) : unpack(spec,__SPB_MODELS__[spec.id]);
      const {solid,glass}=separatePanes(data);
      return [shape({...data,index:solid}), shape(interior(spec)), shape({...data,index:glass})];
    }
    function instance(shapes:EngineGeometry[]) {
      const uVehicle=uniform(),uChassis=uniform(),uWheels=uniform(),uLights=uniform(),uCabin=uniform(),uColors=uniform();
      const uniforms={uVehicle,uChassis,uWheels,uLights,uCabin,uColors};
      const meshes=shapes.map((g,i)=>add(g,physicalVehicleVertex,physicalVehicleFragment,uniforms,'',
        i===2 ? {side:2, transparent:true, depthWrite:false, noShadow:true, renderOrder:6} : {side:2}));
      return { meshes, uVehicle,uChassis,uWheels,uLights,uCabin,uColors };
    }
    type Layer=ReturnType<typeof instance>;
    const models=new Map<VehicleProfile,{shapes:EngineGeometry[];pool:Layer[];used:number}>();
    const active:Layer[]=[];
    const rolling = new Map<number,{x:number,y:number,angle:number}>();
    const occupy=(spec:VehicleProfile,id:number,parked:boolean,inside:boolean,dist:number)=>{
      let model=models.get(spec);
      if(!model){model={shapes:makeModel(spec),pool:[],used:0};models.set(spec,model);}
      const layer=model.pool[model.used++] ?? instance(model.shapes);
      if(model.pool.length<model.used)model.pool.push(layer);
      active.push(layer);
      const {meshes,uCabin,uColors}=layer;
      meshes[0].userData.on=meshes[2].userData.on=!inside || crew.riding;
      meshes[1].userData.on=true;
      meshes[2].userData.sortRank=618000000-Math.round(1000*dist);
      const rows=parked ? [] : crew.seats(id);
      let mask=parked ? 0 : 1;
      let hidden=-1;
      for(const row of rows){
        mask|=1<<row.seat;
        if(row.id===crew.me && row.seat) hidden=row.seat;
      }
      if(inside && !crew.riding)mask&=~1;
      for(let i=0;i<5;i++){
        const hue=((rows.find(p=>p.seat===i)?.id ?? id+2)*.618034)%1;
        if(i<4)uColors.value[i]=hue;else uCabin.value[2]=hue;
      }
      uCabin.value[0]=mask; uCabin.value[1]=hidden;
      uChassisReset(layer);
      return layer;
    };
    function uChassisReset(layer:Layer){
      layer.uChassis.value.fill(0);layer.uLights.value.fill(0);layer.uWheels.value.fill(0);
    }
    return (vehicle: PlayerCar, profile: VehicleProfile, inside: boolean, spin: { front: number; rear: number }, time: number) => {
      for(const l of active)for(const m of l.meshes)m.userData.on=false;
      active.length=0;
      for(const model of models.values())model.used=0;
      for(const body of crew.proxies.values())body.isBodyHidden=false;
      // Use the ordinary traffic proxy at distance. Keep one physical shell,
      // with the same model geometry shared by all nearby instances.
      const near=[...crew.cars].flatMap(([id,pose])=>{
        const body=crew.proxies.get(id), row=crew.rows.find(p=>p.id===id && !p.seat);
        const d=Math.hypot(pose.x-crew.eye.x,pose.y-crew.eye.y);
        return body && row && d<105 ? [{id,pose,d,body,model:row.model}] : [];
      }).sort((a,b)=>a.d-b.d).slice(0,8);
      for(const id of rolling.keys()) if (!near.some(p=>p.id===id)) rolling.delete(id);
      for(const {id,pose,d,body,model} of near){
        const spec=vehicles[model];
        const layer=occupy(spec,id,false,false,d);
        layer.uVehicle.value.set([pose.x,pose.height-.10,-pose.y,pose.yaw]);
        const prev=rolling.get(id);
        const travel=prev ? (pose.x-prev.x)*Math.sin(pose.yaw)+(pose.y-prev.y)*Math.cos(pose.yaw) : 0;
        const rot=((prev?.angle??0)+travel/spec.wheelRadius)%(2*Math.PI);
        rolling.set(id,{x:pose.x,y:pose.y,angle:rot});
        layer.uWheels.value.set([rot,rot,0,0]);
        layer.uLights.value[0]=1;
        body.isBodyHidden=true;
      }
      const parked=!vehicle.on && vehicle.parkedCar?.on ? vehicle.parkedCar : null;
      if (!vehicle.on && !parked) return;
      const {uVehicle,uChassis,uWheels,uLights}=occupy(profile,crew.current,!!parked,inside,0);
      const car = vehicle.carState;
      if (parked) {
        uVehicle.value.set([parked.x, parked.z + .05, -parked.y, parked.yaw]);
        uChassis.value.set([car.slopePitch, 0, 0, 0]);
        uWheels.value[3] = car.slopeRoll;
      } else {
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
