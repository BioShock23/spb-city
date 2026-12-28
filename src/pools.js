(() => {
  const LIMIT = 240;
  const KEEP = 100;
  const FADE = 10;

  const vertex = `
#define WALL_DEPTH 1.2
in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;flat out vec3 vS;flat out vec3 vN;
void main(){vQ=position;bool wall=dot(iB.zw,iB.zw)>.5;vS=vec3(iB.x,fract(iB.y)/.99,wall?floor(iB.y)*.01:-1.);
 vN=wall?vec3(iB.z,0,iB.w):vec3(0,1,0);
 vP=iA.xyz+(wall?vec3(-iB.w,0,iB.z)*position.x+vec3(0,position.y,0):vec3(position.x,0,position.y))*iA.w;
 gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.00002*gl_Position.w+.0004;
 if(wall){vec3 d=vP-uCam;float far=length(d);vec4 near=uVP*vec4(d*max(.3,1.-WALL_DEPTH/far),0)+uVP*vec4(uCam,1);gl_Position.z=near.z/near.w*gl_Position.w;}}`;

  const fragment = `
in vec3 vP;in vec2 vQ;flat in vec3 vS;flat in vec3 vN;out vec4 O;
void main(){vec2 q=vS.z<0.?vQ:(vQ-vec2(0,.45))*1.9;float a=atan(q.y,q.x),r=length(q);
 float edge=.74+.11*sin(a*2.+vS.x)+.08*sin(a*3.+vS.x*2.3)+.04*sin(a*7.+vS.x*5.1);
 float cover=smoothstep(edge,edge-.05,r);
 if(vS.z>=0.){float u=vQ.x*8.+vS.x,k=fract(sin(floor(u)*12.99+vS.x)*437.58),low=.45-(.25+1.15*k*k)*vS.z;cover=max(cover,step(abs(vQ.x),.36)*smoothstep(.2,.1,abs(fract(u)-.5))*step(vQ.y,.45)*smoothstep(low,low+.05,vQ.y));}
 cover*=vS.y;if(cover<.01)discard;
 vec3 N=vN,V=normalize(uCam-vP);
 vec3 c=lit(mix(vec3(.13,.004,.004),vec3(.2,.008,.006),smoothstep(edge-.25,edge,r)),N,vP,1.,1.);
 c+=env(reflect(-V,N))*(.02+.12*pow(1.-max(dot(N,V),0.),5.));
 O=vec4(fog(c,vP),cover*.94);}`;

  const AFTER_WALLS = 3.95e6;
  const CUSTOM_BLENDING = { blending: 5, blendSrc: 204, blendDst: 205 };

  window.__createPools = (game) => {
    const pools = [];
    const now = () => game.G.uTime.value;
    let layers = null;

    const createMesh = ({ add, Geometry, Attribute, InstancedAttribute }, options) => {
      const geometry = new Geometry();
      geometry.setAttribute('position', new Attribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
      geometry.setIndex([0, 2, 1, 0, 3, 2]);
      for (const name of ['iA', 'iB']) geometry.setAttribute(name, new InstancedAttribute(new Float32Array(LIMIT * 4), 4));
      geometry.instanceCount = 0;
      return add(geometry, vertex, fragment, {}, '', { depthWrite: false, noShadow: true, refl: false, ...options });
    };

    const createLayers = (kit) => {
      const floor = createMesh(kit, { transparent: true, ro: 3 });
      const wall = createMesh(kit, CUSTOM_BLENDING);
      wall.userData.rk = AFTER_WALLS;
      return { floor, wall };
    };

    const fill = (mesh, spots, time) => {
      const { iA, iB } = mesh.geometry.attributes;
      spots.forEach(({ x, y, z, size, seed, since, grow, normal }, i) => {
        const age = Math.max(0, time - since);
        const grown = age && 1 - (1 - Math.min(1, age / grow)) ** 2;
        const lift = 0.012 + i * 0.00006;
        const [nx, nz] = normal ?? [0, 0];
        const alpha = Math.min(1, (KEEP + FADE - age) / FADE) * 0.99;
        iA.array.set([x + nx * lift, y + (normal ? 0 : lift), z + nz * lift, age && size * (normal ? 1 : 0.15 + 0.85 * grown)], i * 4);
        iB.array.set([seed, alpha + (normal ? Math.floor(grown * 100) : 0), nx, nz], i * 4);
      });
      iA.needsUpdate = iB.needsUpdate = true;
      mesh.geometry.instanceCount = spots.length;
      mesh.userData.on = spots.length > 0;
    };

    window.__drawPools = (kit) => {
      const time = now();
      for (let i = pools.length - 1; i >= 0; i--) {
        const age = time - pools[i].since;
        if (age < -5 || age > KEEP + FADE) pools.splice(i, 1);
      }
      layers ??= createLayers(kit);
      fill(layers.floor, pools.filter(({ normal }) => !normal), time);
      fill(layers.wall, pools.filter(({ normal }) => normal), time);
    };

    return {
      list: pools,
      layers: () => layers,
      add({ delay, ...pool }) {
        if (pools.length === LIMIT) pools.shift();
        pools.push({ ...pool, since: now() + delay, seed: Math.random() * 6.28 });
      },
    };
  };
})();
