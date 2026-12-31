import { buildPropGeometry } from '../../shared/geometry/build-shape.ts';
import { buildCarBody } from '../traffic/car-models/build-car-body.ts';
import { carSpecsByKind } from '../traffic/car-models.ts';
import { labels, seatOf } from './cabin.ts';
import type { VehicleProfile } from '../../shared/driving/vehicles.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';

const geometry = (draw:DrawProp)=>{
  const raw=buildPropGeometry(draw);
  return {
    position:raw.attributes.position.array as Float32Array, normal:raw.attributes.normal.array as Float32Array,
    color:raw.attributes.color.array as Float32Array, aHub:new Float32Array(raw.attributes.position.array.length),
    index:raw.index!.array as Uint16Array|Uint32Array,
  };
};
export type BodyData=ReturnType<typeof geometry>;

// Preserve the procedural sedan's actual shell, wheel hubs, trim and paint masks.
export function classicBody(profile:VehicleProfile) {
  const spec=carSpecsByKind[9]!;
  const body=geometry(mesh=>buildCarBody(mesh,{...spec,cab:{...spec.cab!,clearPanes:true}},0));
  const {color,position,aHub}=body;
  for(let i=0;i<position.length/3;i++){
    const c=4*i,k=color[c+3],x=position[3*i],z=position[3*i+2];
    let kind=0;
    if(k<.01){kind=1;color.set([.24,.36,.41],c);}
    else if(Math.abs(k-.3)<.001){kind=2;color.set([.16,.27,.34],c);}
    else if(k>.515 && k<.54){
      const hub=profile.wheels[(z>0?0:2)+(x>0?0:1)];
      aHub.set([hub[0],profile.wheelRadius,hub[1]],3*i);
      color.set(k<.525?[.018,.021,.023]:[.30,.32,.35],c);
    }else if(k>.90){kind=z>0?3:4;color.set(z>0?[.8,.78,.66]:[.50,.017,.01],c);}
    else if(Math.abs(k-.56)<.002)color.set([.24,.25,.26],c);
    color[c+3]=kind;
  }
  return body;
}

export function separatePanes(body:BodyData) {
  const solid:number[]=[], glass:number[]=[];
  const {color,index}=body;
  for(let i=0;i<index.length;i+=3) {
    const dest=color[4*index[i]+3]===2 ? glass : solid;
    dest.push(index[i],index[i+1],index[i+2]);
  }
  return {solid:new Uint32Array(solid),glass:new Uint32Array(glass)};
}

type Point=[number,number,number];
// Smooth ellipsoids on a low-resolution latitude grid. Rotating in the
// longitudinal plane lets upper and lower limbs meet at elbows and knees.
function oval(mesh:PropShape,[x,y,z]:Point,[rx,ry,rz]:Point,color:number[],tilt=0,steps=8) {
  const s=Math.sin(tilt),c=Math.cos(tilt);
  let prev=0;
  for(let i=0;i<=6;i++){
    const beta=Math.PI*(i/6-.5),h=Math.sin(beta),r=Math.cos(beta);
    let start=0;
    for(let j=0;j<steps;j++){
      const u=r*Math.cos(j*2*Math.PI/steps),v=r*Math.sin(j*2*Math.PI/steps);
      const a=u/rx,b=h/ry,d=v/rz,len=Math.hypot(a,b,d);
      const idx=mesh.addVertex([x+rx*u,y+c*h*ry-s*v*rz,z+s*h*ry+c*v*rz],
        [a/len,(c*b-s*d)/len,(s*b+c*d)/len],color);
      if(!j)start=idx;
    }
    if(i)for(let j=0;j<steps;j++){
      const k=(j+1)%steps;
      mesh.indices.push(prev+j,start+j,prev+k,prev+k,start+j,start+k);
    }
    prev=start;
  }
}

export function interior(profile:VehicleProfile) {
  return geometry(mesh=>{
    const cloth=[.047,.057,.067,0],trim=[.018,.023,.029,0];
    // Fiesta's original mesh already has its own upholstered interior.
    if(profile.id!=='fiesta'){
      mesh.box(0,.19,-.24,profile.width*.86,.06,2.38,trim);
      mesh.box(0,.68,.69,profile.width*.82,.18,.33,cloth,.85,.96);
      mesh.box(0,.42,.71,profile.width*.78,.26,.23,trim);
      mesh.box(0,.23,.06,.18,.21,.76,cloth);
    }
    for(let seat=0;seat<labels.length;seat++){
      const {right:x,forward:z,up:h}=seatOf(profile,seat);
      if(profile.id!=='fiesta') {
        const half=seat<2?.236:.202;
        mesh.box(x,h-.12,z+.08,half*2,.115,.48,cloth,.96,.96);
        mesh.box(x,h-.05,z-.19,half*2,.57,.125,cloth,.8,.86);
        oval(mesh,[x,h+.592,z-.214],[.136,.09,.062],cloth);
        for(const side of [-1,1]) oval(mesh,[x+side*half*.86,h+.248,z-.153],[.038,.246,.076],trim,-.1);
        if(!seat) {
          for(let i=0;i<12;i++){
            const t=i*Math.PI/6;
            oval(mesh,[x+.157*Math.sin(t),h+.44+.144*Math.cos(t),z+.393+.042*Math.cos(t)],[.046,.044,.026],trim,0,6);
          }
          mesh.box(x,h+.405,z+.42,.29,.066,.12,trim);
        }
      }
      // Material tags 8–12 select occupied seats. A second range masks
      // only the viewer's own head in the passenger camera.
      const skin=[.65,.377,.22,8+seat],face=[...skin.slice(0,3),13+seat], hair=[.041,.023,.015,13+seat];
      const shirt=[.13,.37,.52,18+seat],jeans=[.05,.08,.14,8+seat],belt=[.034,.036,.04,8+seat];
      const part=(offset:Point,scale:Point,paint:number[],tilt=0,steps=8)=>
        oval(mesh,[x+offset[0],h+offset[1],z+offset[2]],scale,paint,tilt,steps);
      part([0,.323,-.028],[.158,.267,.119],shirt,-.10);
      part([0,.548,-.035],[.07,.08,.072],face);
      part([0,.69,0],[.103,.137,.111],face,0,12);
      part([0,.75,-.028],[.112,.095,.115],hair,-.15,12);
      part([0,.677,.106],[.018,.019,.018],face);
      for(const side of [-1,1]){
        part([side*.042,.697,.099],[.012,.007,.008],hair);
        part([side*.102,.683,-.006],[.019,.032,.024],face);
        part([side*.084,.08,.158],[.076,.084,.213],jeans);
        part([side*.084,-.009,.343],[.06,.171,.063],jeans,.10);
        part([side*.084,-.144,.386],[.066,.04,.12],belt);
        part([side*.146,.383,.037],[.055,.15,.062],shirt,-.62);
        part([side*.146,seat?.211:.337,.224],[.046,.145,.045],skin,seat?-1.15:1.04);
        part([side*.142,seat?.158:.41,.353],[.047,.047,.061],skin);
      }
    }
  });
}
