import type { Road } from '../city/decode/roads-and-water.ts';
import type { PostSite } from './road-posts.ts';
import type { RoadLayer } from './road-render.ts';
import type { Crossing } from './road-traffic.ts';

// Render the chosen OSM arm, never search again for the nearest road in a
// tile. A crossing, its posts and the gap in the lane paint share one centre.
export function roadControls() {
  function gaps(roads: Road[]) {
    const result: number[][]=[];
    for (const road of roads) for (const [,x,y,,,span] of road.controls?.crossings || [])
      result.push([x,y,span/2+.75]);
    return result;
  }

  // Clearance for the pole and sign face. Include service roads and check
  // the actual deck height, so a street below a bridge does not block it.
  function onRoad(roads: Road[] | undefined,x: number,y: number,h: number) {
    for (const road of roads!) {
      if (road.roadClass>5) continue;
      const {points: p,w,z}=road;
      for (let j=2;j<p.length;j+=2) {
        const u=p[j]-p[j-2],v=p[j+1]-p[j-1];
        const a=x-p[j-2],b=y-p[j-1];
        const k=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v || 1)));
        if ((a-u*k)**2+(b-v*k)**2 >= (w/2+.5)**2) continue;
        const height=z ? z[j/2-1]*(1-k)+z[j/2]*k : 0;
        if (Math.abs(height-h)<3) return true;
      }
    }
    return false;
  }

  function draw({roads,blocked,emit,paint,curb}: RoadLayer) {
    // Two distinct OSM nodes on paired carriageways may describe the
    // two halves of one crossing. Keep both anchors and cut the overlap
    // along their common transverse axis. Account for slight skew.
    const ends=new Map<Crossing, number>(), byIndex=new Map(roads.map(r=>[r.index,r] as const));
    for (const r of roads) {
      const seams=r.rules?.lines?.seams;
      if (!r.controls?.crossings || !seams) continue;
      for (const i of new Set(seams.map(pair=>pair[0]))) {
        const other=byIndex.get(i);
        if (!other?.controls?.crossings) continue;
        for (const a of r.controls.crossings) for (const b of other.controls.crossings) {
          if (Math.abs(a[3]-b[3])>.1) continue;
          const dx=Math.cos(a[4]),dy=Math.sin(a[4]),ex=Math.cos(b[4]),ey=Math.sin(b[4]);
          const dot=dx*ex+dy*ey;
          if (Math.abs(dot)<.99) continue;
          const len=Math.sqrt(2+2*Math.abs(dot));
          const u=(dx+Math.sign(dot)*ex)/len,v=(dy+Math.sign(dot)*ey)/len;
          const x=b[1]-a[1],y=b[2]-a[2],side=u*y-v*x,dist=Math.abs(side);
          if (Math.abs(x*u+y*v)>(a[5]+b[5])/2 || dist<3 || dist>=(r.w+other.w)/2) continue;
          const sign=Math.sign(side);
          if (sign!==r.rules!.direction || -sign*Math.sign(dot)!==other.rules!.direction) continue;
          const skew=Math.abs(dx*v-dy*u),align=len/2;
          const mid=(r.w-other.w)/4;
          const fit=(c: Crossing,w: number)=>ends.set(c,Math.min(ends.get(c)??Infinity,(w-skew*c[5]/2-.05)/align));
          fit(a,dist/2+mid);
          fit(b,dist/2-mid);
        }
      }
    }
    function mount(key: string,road: Road,x: number,y: number,h: number,dx: number,dy: number,back: number,space=3.2) {
      const options: PostSite[]=[];
      // Move only upstream and towards the sidewalk. Never jump to the
      // far side of the junction or the opposite side of the street.
      for (let step=0;step<=space+.001;step+=.8) for (const side of [.82,1.32]) {
        const off=road.w/2+side;
        if (key!=='crossingSign' && road.controls!.crossings?.some(([,a,b,,,span])=>
          Math.hypot(x-dx*(back+step)-a,y-dy*(back+step)-b)<span/2+.4)) continue;
        const east=x+dy*off-dx*(back+step),north=y-dx*off-dy*(back+step);
        if (blocked(east,north,h)) continue;
        if (emit(key,east,north,h,Math.atan2(-dx,dy),0,options)!==false) return;
      }
    }
    for (const road of roads) {
      const controls=road.controls;
      if (!controls) continue;
      for (const crossing of controls.crossings || []) {
        const [,x,y,h,a,span,,yellow,slope]=crossing;
        const dx=Math.cos(a),dy=Math.sin(a);
        const vertex=(along: number,across: number)=>[x+dx*along-dy*across,y+dy*along+dx*across,h+slope*along];
        const half=road.w/2-.22,b=span/2;
        const direction=road.rules?.direction ?? (road.isOneWay ? 1 : 0);
        let [lo,hi]=curb ? curb(x,y,h,dx,dy,b,half) : [-half,half];
        if (ends.has(crossing)) {
          if (direction>0) hi=Math.min(hi,ends.get(crossing)!);
          else lo=Math.max(lo,-ends.get(crossing)!);
        }
        // The decal spans the road along V. Only mapped bicolour crossings
        // alternate white and yellow bars.
        if (hi-lo>.5) paint([vertex(-b,lo),vertex(b,lo),vertex(b,hi),vertex(-b,hi)],
          road,'crossing',[lo,lo,hi,hi],yellow,[x,y]);
        for (const d of direction ? [direction] : [1,-1])
          mount('crossingSign',road,x,y,h,d*dx,d*dy,b+.5);
      }
      for (const [,x,y,h,a,key,space] of controls.signs || [])
        mount('road_'+key,road,x,y,h,Math.cos(a),Math.sin(a),0,space);
    }
  }
  function faces(road: Road,x: number,y: number,d: number) {
    const signal=road.controls?.signals?.find(([a,b])=>Math.hypot(x-a,y-b)<.65);
    return !signal || signal[2]===d;
  }
  return {draw,gaps,onRoad,faces};
}
