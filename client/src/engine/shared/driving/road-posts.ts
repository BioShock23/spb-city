/** место под столб или знак: что ставим, где, высота, поворот, фаза светофора */
export interface PostSite {
  key: string;
  x: number;
  y: number;
  height: number;
  yaw: number;
  phase: number;
}

/** столб со всеми местами, куда его можно сдвинуть */
export interface PostGroup extends PostSite {
  options: PostSite[];
}

/** есть ли точка на тротуаре тайла; span: свободная ширина перехода между бортами */
export interface SidewalkTest {
  (east: number, north: number): boolean;
  span(x: number, y: number, dx: number, dy: number, pad: number, half: number, size: number): number[];
}


// The final raised sidewalk is the positive evidence for a pole. Road
// centreline buffers alone miss the asphalt left after corner rounding,
// island removal, merging junction arms and cutting out water.
export function roadPosts() {
  function sidewalk(p: ArrayLike<number>,indices: ArrayLike<number>,scale: number): SidewalkTest {
    const triangles: number[]=[],edges=new Map<number,number[]>();
    // Shared triangle edges are interior. Keep the actual outer, hole and
    // tile boundaries after the worker's 5 cm quantization.
    function edge(a: number,b: number) {
      const key=Math.min(a,b)*p.length+Math.max(a,b);
      if (!edges.delete(key)) edges.set(key,[a,b]);
    }
    for (let k=0;k<indices.length;k+=3) {
      const a=indices[k]*4,b=indices[k+1]*4,c=indices[k+2]*4;
      if (p[a+3]!==1 || p[b+3]!==1 || p[c+3]!==1) continue;
      if ((p[b]-p[a])*(p[c+2]-p[a+2])===(p[b+2]-p[a+2])*(p[c]-p[a])) continue;
      triangles.push(a,b,c);
      edge(a,b);edge(b,c);edge(c,a);
    }
    const boundary=[...edges.values()];
    const contains=(east: number,north: number)=>{
      const x=east*scale,z=-north*scale;
      const cross=(a: number,b: number)=>(p[b]-p[a])*(z-p[a+2])-(p[b+2]-p[a+2])*(x-p[a]);
      let inside=false;
      for (let k=0;k<triangles.length;k+=3) {
        const a=triangles[k],b=triangles[k+1],c=triangles[k+2];
        const i=cross(a,b),j=cross(b,c),l=cross(c,a);
        if (Math.min(i,j,l)>=0 || Math.max(i,j,l)<=0) {inside=true;break;}
      }
      if (!inside) return false;
      for (const [a,b] of boundary) {
        const u=p[b]-p[a],v=p[b+2]-p[a+2],dx=x-p[a],dz=z-p[a+2];
        const t=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v || 1)));
        if ((dx-u*t)**2+(dz-v*t)**2 < (.65*scale)**2) return false;
      }
      return true;
    };
    // Clip the transverse extent of a zebra to the final pavement mesh.
    // A bend can put a corner on the sidewalk even if its centre is safe.
    // Treat only real kerbs as boundaries, not the artificial tile edges.
    contains.span=(x: number,y: number,dx: number,dy: number,pad: number,half: number,size: number)=>{
      let lo=-half,hi=half;
      const length=pad+.06;
      for (const [a,b] of boundary) {
        if (p[a]===p[b] && (p[a]===0 || p[a]===size*scale)) continue;
        if (p[a+2]===p[b+2] && (p[a+2]===0 || p[a+2]===-size*scale)) continue;
        const ax=p[a]/scale-x,ay=-p[a+2]/scale-y,bx=p[b]/scale-x,by=-p[b+2]/scale-y;
        const s=ax*dx+ay*dy,t=bx*dx+by*dy;
        if (Math.min(s,t)>length || Math.max(s,t)<-length) continue;
        const left=ay*dx-ax*dy,right=by*dx-bx*dy;
        const at=(u: number)=>left+(right-left)*Math.max(0,Math.min(1,(u-s)/(t-s)));
        const m=s===t ? left : at(-length), n=s===t ? right : at(length);
        const min=Math.min(m,n),max=Math.max(m,n);
        if (min>0) hi=Math.min(hi,min-.08);
        if (max<0) lo=Math.max(lo,max+.08);
      }
      return [lo,hi];
    };
    return contains;
  }

  // All tiles see the same nominal sites in the overlap. Resolve conflicting
  // sites by world coordinates, not by the order in which a tile is loaded.
  function radius(a: PostSite,b: PostSite) {
    if (a.key!==b.key) {
      if ((a.key==='road_oneWay' && b.key==='road_noEntry') ||
          (a.key==='road_noEntry' && b.key==='road_oneWay')) return 6;
      return 1.25;
    }
    if (a.key==='road_noEntry') return 19;
    if (a.key==='road_oneWay') return 10;
    return Math.cos(a.yaw-b.yaw)>.8 ? 8 : 1.25;
  }
  function rank(key: string) {
    if (key==='trafficLight') return 0;
    if (key==='road_stop' || key==='road_yield' || key.startsWith('road_speed')) return 1;
    if (key==='crossingSign') return 2;
    return key==='road_oneWay' ? 4 : 3;
  }
  function select(sites: PostGroup[],owns: (x: number, y: number) => boolean,allowed: (site: PostSite) => unknown,place: (site: PostSite) => void) {
    sites.sort((a,b)=>rank(a.key)-rank(b.key) || a.x-b.x || a.y-b.y || a.yaw-b.yaw ||
      (a.key<b.key ? -1 : a.key>b.key ? 1 : 0));
    const reserved: PostSite[]=[];
    for (const group of sites) {
      // The first geometrically viable site selects exactly one tile.
      // Reserve all possible placements of higher-priority neighbours
      // without waiting for their tiles or local obstacle tests.
      if (!owns(group.x,group.y)) {
        for (const s of group.options) if (!owns(s.x,s.y)) reserved.push(s);
        continue;
      }
      for (const a of group.options) {
        if (!owns(a.x,a.y)) continue;
        if (reserved.some((b)=>Math.abs(a.x-b.x)<=19 && Math.abs(a.y-b.y)<=19 &&
            (a.x-b.x)**2+(a.y-b.y)**2 < radius(a,b)**2)) continue;
        if (!allowed(a)) continue;
        place(a);
        reserved.push(a);
        break;
      }
    }
  }
  return {sidewalk,select,radius};
}
