import type { VehicleProfile } from '../../shared/driving/vehicles.ts';
import { vehicles } from '../../shared/driving/vehicles.ts';

export interface Occupant { id:number; driver:number; seat:number; model:number }
export interface CarPose { x:number; y:number; height:number; yaw:number; vx?:number; vy?:number; spin?:number }
export const labels = ['Водитель','Спереди справа','Сзади слева','Сзади по центру','Сзади справа'];
// Checked against the native and WebAssembly seat table in the geometry tests.
export const cabins = [
  [.36,.39,.19,-.71,.42], [.36,.40,.17,-.73,.40], [.40,.44,.16,-.80,.40],
  [.36,.40,.23,-.60,.43], [.36,.40,.19,-.69,.41],
];

export const volumes = [[0,.69,.122],[-.035,.407,.16],[.315,.12,.143]] as const;

export function seatOf(profile:VehicleProfile,slot:number) {
  const [a,b,front,back,up] = cabins[vehicles.indexOf(profile)];
  if (!Number.isInteger(slot) || slot<0 || slot>=labels.length) throw RangeError('seat');
  return {right:[-a,a,-b,0,b][slot], forward:slot<2?front:back, up};
}

export function sitting(row:Occupant,car:CarPose) {
  const {right,forward,up}=seatOf(vehicles[row.model],row.seat);
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const point=(along:number,h:number,r:number)=>({
    x:car.x+right*c+(forward+along)*s, y:car.y-right*s+(forward+along)*c, height:car.height-.10+up+h, r,
  });
  return { ...row, yaw:car.yaw, head:point(...volumes[0]), chest:point(...volumes[1]), knees:point(...volumes[2]) };
}

export type Seated = ReturnType<typeof sitting>;
export function overlaps(seated:Seated,x:number,y:number,base:number,height:number,radius:number) {
  return [seated.head,seated.chest,seated.knees].some(p=>{
    const z=Math.max(base-p.height,0,p.height-base-height);
    return (p.x-x)**2+(p.y-y)**2+z*z < (radius+p.r)**2;
  });
}

// One local scene per tab. Only a driver owns a physical car. Riders follow the
// very same interpolated transform as its shell, including at a wrap of yaw.
export const crew = {
  proxies:new Map<number,{isBodyHidden?:boolean|number}>(),
  exit:()=>{}, eye:{x:0,y:0}, me:-1, rows:[] as Occupant[], cars:new Map<number,CarPose>(), bodies:[] as Seated[],
  get own(){return this.rows.find(p=>p.id===this.me);},
  get riding(){return !!this.own?.seat;},
  get together(){return this.rows.some(p=>p.driver===this.me && p.id!==this.me);},
  get current(){return this.own?.driver ?? this.me;},
  clear(){this.proxies.clear();this.me=-1;this.rows=[];this.cars.clear();this.bodies=[];},
  seats(id:number) { return this.rows.filter(p=>p.driver===id); },
  project(poses: (CarPose & {id:number})[]) {
    this.cars.clear();
    this.bodies=[];
    for(const p of poses) {
      this.cars.set(p.id,p);
      const rows=this.seats(p.id);
      // A first motion snapshot can precede its seat roster by one network tick.
      if (!rows.length && p.id!==this.me) rows.push({id:p.id,driver:p.id,seat:0,model:0});
      for (const row of rows) this.bodies.push(sitting(row,p));
    }
  },
  touching(x:number,y:number,z:number,r:number,h=0) {
    return this.bodies.filter(b=>overlaps(b,x,y,z,h,r));
  },
};
