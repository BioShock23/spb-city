import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Points, Vector4 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { sea, waveGlsl, waveHeight } from './waves.js';
import { causticsGlsl } from './shaders.js';
import { gs } from '../ui/graphics-settings.js';

const sprayVertex =
  'in vec4 position;in vec4 aV;uniform mat4 uVP;uniform vec2 uRes;out float vA,vB;void main(){float t=mod(uTime-position.w+3600.,3600.),L=.9+min(aV.w,.2)*3.;vA=0.;vB=aV.w>.15?.42:1.;gl_Position=vec4(2,2,2,1);gl_PointSize=1.;if(t>L)return;vec3 p=position.xyz+aV.xyz*t*(1.-t*.12)-vec3(0,4.4*t*t,0);if(p.y<uWl-.25)return;gl_Position=uVP*vec4(p,1);float k=t/L;gl_PointSize=clamp(uRes.y*(aV.w*(1.+k*3.2))/gl_Position.w,1.5,240.);vA=(1.-k)*smoothstep(0.,.06,t)*smoothstep(.5,2.,gl_Position.w);}';

const sprayFragment =
  'in float vA,vB;out vec4 O;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.,n=n2(gl_PointCoord*5.+vA*7.);O=vec4(vec3(.93,.95,.95)*(uAmbT*.9+uSunC*.35*max(uSun.y+.15,0.)+vec3(1.,.66,.36)*uNight*.3),smoothstep(1.,.05,d+n*.6)*vA*vB);}';

const seaMistVertex = `in vec3 position;uniform mat4 uVP;uniform vec2 uRes;out vec2 vA;
${waveGlsl}
void main(){vec2 c=uCam.xz,q=position.xy*260.;q.x+=uTime*.9;q=mod(q-c,260.)-130.+c;float o=seaT(vec2(q.x,-q.y)).r,d=distance(q,c),k=fract(position.z*7.+uTime*.05);vec3 p=vec3(q.x+k*3.,uWl+3.4+k*4.9,q.y);gl_Position=uVP*vec4(p,1);gl_PointSize=min(uRes.y*(9.+k*13.)/gl_Position.w,uRes.y*.6);vA=vec2(smoothstep(.03,.3,o)*smoothstep(130.,85.,d)*smoothstep(5.,14.,d)*sin(k*3.1416)*uWinter,position.z);if(vA.x<.01)gl_Position=vec4(2,2,2,1);}`;

const seaMistFragment =
  'in vec2 vA;out vec4 O;void main(){vec2 q=gl_PointCoord-.5;float d=length(q*vec2(1.,1.5))*2.,n=n2(gl_PointCoord*3.+vA.y*40.+uTime*.12)*.6+n2(gl_PointCoord*7.-uTime*.1+vA.y*9.)*.4;float lo=smoothstep(.27,.02,q.y)/* у самой воды тает, без среза */;O=vec4(uHor*.7+uAmbT*.35+uSunC*.14*(1.-uNight),smoothstep(1.,.0,d)*smoothstep(.25,.75,n)*vA.x*lo*.85);}';

const bowWaveVertex = `in vec3 position;uniform mat4 uVP;uniform vec4 uB,uC;out vec4 vA;out vec3 vW;void main(){float u=position.x,v=position.y,g=position.z,k=uC.x,t=max(0.,1.-g*uC.y*.8),z=uC.z+.4-u*6.8,hb=1.24*sqrt(clamp((3.8-z)/3.,0.,1.));
 float s=smoothstep(0.,.16,u)*(1.-u*u),W=(.9+3.6*u)*(.3+.7*k)*t,H=(.16+.86*k)*t*s*(.75+.5*sin((uB.w+z)*1.7+g*2.)*sin((uB.w+z)*.63)),o=hb-.12*(1.-v)+v*W,y=H*(v*(1.12-v)*3.1+.22*(1.-v))-.07+(.06*sin((uB.w+z)*5.+g)+.1*sin((uB.w+z)*9.-v*7.+g*3.)*v)*v*s*k;vec2 f=vec2(sin(uB.z),-cos(uB.z)),r=vec2(cos(uB.z),sin(uB.z));vec2 p=uB.xy+f*z+r*g*o;
 vW=vec3(p.x,uC.w+y,p.y);vA=vec4(u,v,(uB.w+z)+g*37.,k*t);gl_Position=uVP*vec4(vW,1);}`;

const bowWaveFragment = `uniform sampler2D uRip;in vec4 vA;in vec3 vW;out vec4 O;void main(){float u=vA.x,v=vA.y,a=texture(uRip,vec2(vA.z*.15+v*.13,v*.2-uTime*.23)).b*.5+texture(uRip,vec2(vA.z*.43+v*.35,v*.5-uTime*.5)).b*.5,b=texture(uRip,vec2(vA.z*1.1+v*.7,v*1.3-uTime*.9)).b;
 float e=smoothstep(0.,.08,u)*smoothstep(1.,.55,u),al=smoothstep(.34+v*.24,.56+v*.32,a+.5*(b-.42))*e*smoothstep(.0,.35,vA.w)*(1.-smoothstep(.85,1.,v));al=max(al,e*(1.-smoothstep(.0,.55,v))*.3*smoothstep(.05,.4,vA.w)*(.4+.8*a));
 float sh=.55+.62*smoothstep(.3,.75,a*.55+b*.5)-.18*(1.-v);O=vec4(mix(vec3(.5,.62,.61),vec3(.95,.97,.97),smoothstep(.15,.6,al))*sh*(uAmbT*.9+uSunC*.4*max(uSun.y+.15,0.)+vec3(1.,.66,.36)*uNight*.3),al*.88);}`;

const fountainVertex = `in vec4 position;in vec4 aV;uniform mat4 uVP;uniform vec2 uRes;out float vA,vB;void main(){float t=fract(uTime*(.62+.1*aV.w)+aV.y),r=position.z,R=r*.78,h=.9+r*.16;vec3 p;vec2 d=vec2(cos(aV.x),sin(aV.x));
 if(aV.z<.5){float q=R*(1.-t*.72);p=vec3(d.x*q,.45+4.*h*t*(1.-t*.75),d.y*q)+(fract(sin(vec3(aV.y,aV.w,aV.y+aV.w)*vec3(917.3,533.1,271.7))*437.5)-.5)*(.02+t*.16);}else{float H=2.2+r*.34+position.w,k=t*2.;p=vec3(d.x*k*k*(.05+aV.w*.16),1.5-position.w*1.05+H*(k*(2.-k))-step(1.,k)*.8*(k-1.)*(k-1.),d.y*k*k*(.05+aV.w*.16));}
 gl_Position=uVP*vec4(p.x+position.x,p.y,p.z-position.y,1);gl_PointSize=clamp(uRes.y*(.026+.06*t*aV.w*aV.w+(abs(r-4.)<.1?.3:.052)*aV.z)/gl_Position.w,1.2+aV.z,60.);vA=(1.-smoothstep(.8,1.,t))*smoothstep(.0,.05,t)*smoothstep(.4,1.5,gl_Position.w)*(1.-uWinter);vB=.8;}`;

const fountainPoolVertex =
  'in vec4 position;in float aR;uniform mat4 uVP;out vec3 vP;out vec3 vL;void main(){vP=vec3(position.x+position.z,.47,-position.y-position.w);vL=vec3(position.z,-position.w,aR);gl_Position=uVP*vec4(vP,1);}';

const fountainPoolFragment = `uniform sampler2D uRip;in vec3 vP,vL;out vec4 O;${causticsGlsl}
void main(){vec2 l=vL.xy;float R=vL.z,r=length(l),d=distance(uCam,vP),fd=1.-smoothstep(25.,80.,d);vec3 V=normalize(uCam-vP);vec2 e=l/max(r,.01),g=(texture(uRip,vP.xz*.37+uTime*vec2(.03,.05)).rg-.5)*.5+(texture(uRip,vP.xz*.9-uTime*vec2(.11,.07)).rg-.5)*.45;
 float q=R*.24,w=r-q;g+=e*(sin(w*17.-uTime*8.)*.2*exp(-abs(w)*.8)+sin(w*9.-uTime*5.)*.1)*step(0.,1.);
 if(abs(w)<1.3)for(int i=0;i<10;i++){float a=float(i)*.6283;vec2 o=l-vec2(cos(a),-sin(a))*q;float m=length(o)+.02;g+=o/m*sin(m*26.-uTime*11.+float(i)*1.7)*.22*exp(-m*3.2);}
 vec3 N=normalize(vec3(-g.x*fd,1.,-g.y*fd));float nv=max(dot(N,V),.02),F=.03+.97*pow(1.-nv,5.);float s=shadow(vP+vec3(0,.16,0),vec3(0,1,0)); // \u0432\u044B\u0448\u0435 \u0433\u043B\u0430\u0434\u0438: \u0438\u043D\u0430\u0447\u0435 \u0442\u0435\u043D\u044C \u0440\u044F\u0431\u0438\u0442 \u043F\u043E\u043B\u043E\u0441\u0430\u043C\u0438
 vec2 b=l-V.xz/max(V.y,.25)*.32-N.xz*.35;vec3 bot=mix(vec3(.2,.26,.24),vec3(.33,.36,.32),n2(b*3.))*(.82+.18*smoothstep(.0,.06,abs(fract(length(b)*1.6)-.5)));/* \u043A\u0430\u043C\u0435\u043D\u043D\u043E\u0435 \u0434\u043D\u043E \u0441 \u043A\u043E\u043B\u044C\u0446\u0435\u0432\u044B\u043C\u0438 \u0448\u0432\u0430\u043C\u0438 */
 vec3 c=bot*(uAmbT*.75+uSunC*max(uSun.y,0.)*s*(.25+caus(b*3.2,uTime*1.3)*1.9)+lamps(vP,vec3(0,1,0))*.3);c*=mix(vec3(1),vec3(.62,.82,.8),.7);
 vec3 rf=reflect(-V,N);rf.y=abs(rf.y);c=mix(c,skyC(rf)*mix(.62,1.,smoothstep(.1,.5,rf.y)),F);vec3 H=normalize(V+uSun);c+=uSunC*s*pow(max(dot(N,H),0.),420.)*5.*step(.02,uSun.y);
 float fo=texture(uRip,l*.55+uTime*.05).b*.6+texture(uRip,l*1.3-uTime*.09).b*.5;fo=smoothstep(.42,.75,fo*(exp(-pow(w/(R*.13),2.))*1.25+.35*smoothstep(R*.93,R,r)));c=mix(c,vec3(.9,.93,.93)*(uAmbT*.9+uSunC*.4*s*max(uSun.y+.15,0.)+lamps(vP,vec3(0,1,0))*.6),fo*.85);O=vec4(fog(c,vP),1);}`;

/** фонтаны, пар, буруны катера, прибой, мусор при наводнении */
export function createWaterSpray({
  fountains,
  jets: getFountainJets,
  extraJets,
  createMaterial: makeShader,
  scene,
  addDynamicInstances: addInstanced,
  proto: prepareProto,
  player,
  sharedUniforms: globalUniforms,
  waterEffects,
  segs: getWallSegments,
  tileOf,
  isInsideBuilding: isInBuilding,
  isNavigable: isFloatable,
}) {
  const dropPositions = new Float32Array(14400).fill(-9000);
  const dropVelocities = new Float32Array(3600 * 4);
  const dropGeometry = new BufferGeometry()
    .setAttribute('position', new BufferAttribute(dropPositions, 4).setUsage(DynamicDrawUsage))
    .setAttribute('aV', new BufferAttribute(dropVelocities, 4).setUsage(DynamicDrawUsage));
  const addPoints = (geometry, vertexShader, fragmentShader, renderOrder) => {
    const points = new Points(
      geometry,
      makeShader(
        vertexShader,
        fragmentShader,
        {},
        {
          transparent: true,
          depthWrite: false,
        },
      ),
    );
    points.frustumCulled = false;
    points.renderOrder = renderOrder;
    points.visible = false;
    scene.add(points);
    return points;
  };
  const drops = addPoints(dropGeometry, sprayVertex, sprayFragment, 4);
  const mistGeometry = new BufferGeometry().setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array(270).map(() => Math.random()),
      3,
    ),
  );
  const seaMist = addPoints(mistGeometry, seaMistVertex, seaMistFragment, 3);
  const JET_PARTICLES = 7800;
  const jetPositions = new Float32Array(JET_PARTICLES * 4);
  const jetParams = new Float32Array(JET_PARTICLES * 4);
  let lastX = 1000000000;
  let lastY = 0;
  const refreshFountains = () => {
    if (vectorLength(player.x - lastX, player.y - lastY) < 12) {
      return;
    }
    lastX = player.x;
    lastY = player.y;
    const nearby = [];
    for (const fountain of fountains) {
      const distance = vectorLength(fountain.x - player.x, fountain.y - player.y);
      if (distance < 170 + (fountain.w ? 20 : 0)) {
        nearby.push([fountain.w ? distance - fountain.r - 20 : distance, fountain]);
      }
    }
    nearby.sort((a, b) => a[0] - b[0]);
    const jets = [];
    for (const [, fountain] of nearby.slice(0, 8)) {
      jets.push(...getFountainJets(fountain));
    }
    for (const jet of extraJets) {
      if (vectorLength(jet[0] - player.x, jet[1] - player.y) < 170) {
        jets.push(jet);
      }
    }
    let totalWeight = 0;
    for (const jet of jets) {
      totalWeight += jet[3] ? 1 : 6;
    }
    const perWeight = Math.min(200, (JET_PARTICLES / (totalWeight || 1)) | 0);
    let offset = 0;
    for (const [x, y, radius, kind] of jets) {
      for (let i = 0, count = kind ? perWeight : perWeight * 6; i < count; i++, offset += 4) {
        const isColumn = kind || i % 4 == 3;
        jetPositions.set([x, y, radius, kind == 1 ? 1 : 0], offset);
        jetParams.set([isColumn ? Math.random() * 6.283 : (i % 10) * 0.6283, Math.random(), +isColumn, Math.random()], offset);
      }
    }
    fountainPoints.geometry.setDrawRange(0, offset / 4);
    fountainPoints.geometry.attributes.position.needsUpdate = fountainPoints.geometry.attributes.aV.needsUpdate = true;
    fountainPoints.any = offset > 0;
  };
  const fountainPoints = addPoints(
    new BufferGeometry()
      .setAttribute('position', new BufferAttribute(jetPositions, 4))
      .setAttribute('aV', new BufferAttribute(jetParams, 4)),
    fountainVertex,
    sprayFragment,
    4,
  );
  const poolPositions = [];
  const poolRadii = [];
  const poolIndices = [];
  for (const { x, y, r: radius, outline: polygon, w: isWide } of fountains) {
    const firstVertex = poolRadii.length;
    const sides = polygon ? polygon.length : 32;
    for (let i = 0; i <= sides; i++) {
      const angle = (i * Math.PI) / 16;
      if (polygon) {
        poolPositions.push(x, y, i ? polygon[i - 1][0] : 0, i ? polygon[i - 1][1] : 0);
      } else {
        poolPositions.push(x, y, i ? Math.cos(angle) * (radius - 0.03) : 0, i ? Math.sin(angle) * (radius - 0.03) : 0);
      }
      poolRadii.push(isWide ? 400 : polygon ? radius * 1.2 : radius);
      if (i) {
        poolIndices.push(firstVertex, firstVertex + i, firstVertex + (i < sides ? i + 1 : 1));
      }
    }
  }
  const poolGeometry = new BufferGeometry()
    .setAttribute('position', new BufferAttribute(new Float32Array(poolPositions), 4))
    .setAttribute('aR', new BufferAttribute(new Float32Array(poolRadii), 1));
  poolGeometry.setIndex(poolIndices);
  const pools = new Mesh(poolGeometry, makeShader(fountainPoolVertex, fountainPoolFragment, {}, {}));
  pools.frustumCulled = false;
  pools.visible = false;
  scene.add(pools);
  const bowPositions = [];
  const bowIndices = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 30; i++) {
      for (let j = 0; j < 8; j++) {
        const a = bowPositions.length / 3;
        bowPositions.push(i / 29, j / 7, side);
        if (i < 29 && j < 7) {
          bowIndices.push(a, a + 1, a + 8, a + 1, a + 9, a + 8);
        }
      }
    }
  }
  const boatPlace = {
    value: new Vector4(),
  };
  const boatShape = {
    value: new Vector4(),
  };
  const bowGeometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(bowPositions), 3));
  bowGeometry.setIndex(bowIndices);
  const bowWave = new Mesh(
    bowGeometry,
    makeShader(
      bowWaveVertex,
      bowWaveFragment,
      {
        uB: boatPlace,
        uC: boatShape,
      },
      {
        transparent: true,
        depthWrite: false,
      },
    ),
  );
  bowWave.frustumCulled = false;
  bowWave.renderOrder = 4;
  bowWave.visible = false;
  scene.add(bowWave);
  let lastBoatYaw = 0;
  let smoothTurn = 0;
  let travelled = 0;
  let spawnCarry = 0;
  const hullHalfWidth = (z) => 1.24 * Math.sqrt(Math.max(0, Math.min(1, (3.8 - z) / 3)));
  let nextDrop = 0;
  let lastDropTime = -9;
  let isDirty = false;
  const rand = Math.random;
  const addDrop = (x, height, y, vx, vy, vz, size) => {
    const offset = nextDrop * 4;
    dropPositions[offset] = x;
    dropPositions[offset + 1] = height;
    dropPositions[offset + 2] = -y;
    dropPositions[offset + 3] = sea.time;
    dropVelocities[offset] = vx;
    dropVelocities[offset + 1] = vy;
    dropVelocities[offset + 2] = -vz;
    dropVelocities[offset + 3] = size;
    nextDrop = (nextDrop + 1) % 3600;
    isDirty = true;
    lastDropTime = sea.time;
  };
  const burst = (x, y, height, power = 1, dirX = 0, dirY = 0) => {
    for (let i = 0; i < 20 + power * 14; i++) {
      const angle = rand() * 6.283;
      const speed = rand() * 1.5 * power;
      const isBigDrop = i % 5 == 0;
      const radius = rand() * power * 0.9;
      addDrop(
        x + Math.cos(angle) * radius,
        height,
        y + Math.sin(angle) * radius,
        Math.cos(angle) * speed + dirX * power,
        (isBigDrop ? 2.8 + rand() * 4.2 : 3.6 + rand() * rand() * 7) * Math.sqrt(power),
        Math.sin(angle) * speed + dirY * power,
        isBigDrop ? 0.6 + rand() * 0.95 : 0.04 + rand() * 0.09,
      );
    }
  };
  const darkWood = [0.3, 0.2, 0.11, 0];
  const lightWood = [0.46, 0.34, 0.2, 0];
  const darkMetal = [0.1, 0.11, 0.12, 0];
  const benchGreen = [0.16, 0.26, 0.2, 0];
  const caseRed = [0.42, 0.08, 0.06, 0];
  const debrisMeshes = [
    prepareProto((builder) => {
      builder.box(0, -0.35, 0, 0.9, 0.7, 0.9, lightWood);
      for (const side of [-0.38, 0.38]) {
        builder.box(side, -0.37, 0, 0.1, 0.74, 0.96, darkWood);
        builder.box(0, -0.37, side, 0.96, 0.74, 0.1, darkWood);
      }
      builder.box(0, 0.36, 0, 0.96, 0.05, 0.96, darkWood);
    }),
    prepareProto((builder) => {
      builder.cylinder(
        0,
        -0.35,
        0,
        [
          [0.24, 0],
          [0.31, 0.3],
          [0.31, 0.55],
          [0.24, 0.85],
          [0.01, 0.86],
        ],
        darkWood,
        10,
      );
      for (const hoop of [0.05, 0.3, 0.55]) {
        builder.cylinder(
          0,
          hoop - 0.3,
          0,
          [
            [0.315, 0],
            [0.315, 0.07],
          ],
          darkMetal,
          10,
        );
      }
    }),
    prepareProto((builder) => {
      for (let i = 0; i < 4; i++) {
        builder.box((i - 1.5) * 0.24, -0.02, (i % 2) * 0.2, 0.2, 0.06, 2.6, lightWood);
      }
      for (const z of [-0.9, 0.9]) {
        builder.box(0, 0.04, z, 1, 0.06, 0.14, darkWood);
      }
    }),
    prepareProto((builder) => {
      builder.box(0, 0.05, 0, 1.7, 0.07, 0.42, benchGreen);
      builder.box(0, 0.38, -0.22, 1.7, 0.36, 0.06, benchGreen);
      for (const side of [-0.7, 0.7]) {
        builder.box(side, -0.3, 0, 0.07, 0.36, 0.4, darkMetal);
        builder.box(side, 0.1, -0.22, 0.07, 0.6, 0.07, darkMetal);
      }
    }),
    prepareProto((builder) => {
      builder.box(0, -0.2, 0, 0.75, 0.5, 0.5, caseRed);
      builder.box(0, 0.3, 0, 0.3, 0.05, 0.06, darkMetal);
      builder.box(-0.2, -0.21, 0, 0.07, 0.52, 0.52, darkWood);
      builder.box(0.2, -0.21, 0, 0.07, 0.52, 0.52, darkWood);
    }),
  ].map((build) => addInstanced(build, 10, ''));
  const debris = [];
  const surfWalls = [];
  let frame = 0;
  let surfTimer = 0;
  const respawnDebris = (piece) => {
    for (let i = 0; i < 5; i++) {
      const angle = player.yaw + (rand() - 0.5) * (piece.hasSpawned ? 5 : 2.2);
      const distance = 8 + rand() * (piece.hasSpawned ? 95 : 60);
      piece.x = player.x + Math.sin(angle) * distance;
      piece.y = player.y + Math.cos(angle) * distance;
      if (isFloatable(piece.x, piece.y)) {
        piece.ok = 1;
        piece.hasSpawned = 1;
        piece.velocityX = 1 + rand() * 0.5;
        piece.velocityY = 0.2;
        return;
      }
    }
    piece.ok = 0;
  };
  const hideDebris = () => {
    for (const mesh of debrisMeshes) {
      mesh.userData.on = false;
    }
  };
  return {
    burst,
    show() {
      drops.visible = !!drops.on;
      seaMist.visible = !!seaMist.on;
      fountainPoints.visible = pools.visible = !!fountainPoints.on;
      bowWave.visible = !!bowWave.on;
    },
    step(dt, waterLevel, mode, boatSpeed) {
      drops.visible = seaMist.visible = fountainPoints.visible = pools.visible = bowWave.visible = false;
      fountainPoints.on = false;
      if (globalUniforms.uWinter.value < 0.6 && sea.floodAmount < 0.5 && player.eyeHeight < 200) {
        refreshFountains();
        fountainPoints.on = fountainPoints.any;
      }
      const isFlood = sea.floodAmount > 0.75 && player.eyeHeight < 60;
      seaMist.on = globalUniforms.uWinter.value > 0.4 && player.eyeHeight < 70;
      mistGeometry.setDrawRange(0, gs.water > 0 ? 90 : 48);
      drops.on = sea.time - lastDropTime < 3;
      if (isFlood) {
        if (!debris.length) {
          for (let i = 0; i < 42; i++) {
            debris.push({
              kind: i % 5,
              a: rand() * 6.3,
              w: (rand() - 0.5) * 0.5,
              x: 1000000000,
              y: 0,
            });
          }
        }
        frame++;
        for (let i = 0; i < debris.length; i++) {
          const piece = debris[i];
          if ((frame + i) % 14 == 0) {
            const distance = vectorLength(piece.x - player.x, piece.y - player.y);
            if (!piece.ok || distance > 120) {
              respawnDebris(piece);
            } else if (isFloatable(piece.x + piece.velocityX * 1.6, piece.y + piece.velocityY * 1.6)) {
              piece.velocityX += (1.35 - piece.velocityX) * 0.3;
              piece.velocityY += (0.25 - piece.velocityY) * 0.3;
            } else {
              const sideways = isFloatable(piece.x, piece.y + 2) ? 1 : isFloatable(piece.x, piece.y - 2) ? -1 : 0;
              if (!sideways && !isFloatable(piece.x, piece.y)) {
                piece.ok = 0;
              }
              piece.velocityX = sideways ? 0.15 : -0.4;
              piece.velocityY = sideways * 1.1;
              piece.w = (rand() - 0.5) * 1.6;
            }
          }
          piece.x += piece.velocityX * dt;
          piece.y += piece.velocityY * dt;
          piece.a += piece.w * dt;
        }
        for (let kind = 0; kind < 5; kind++) {
          const mesh = debrisMeshes[kind];
          const attributes = mesh.geometry.attributes;
          let count = 0;
          for (const piece of debris) {
            if (piece.kind == kind && piece.ok) {
              const wave = waveHeight(piece.x, piece.y);
              attributes.iA.setXYZW(count, piece.x - player.x, waterLevel + wave - 0.04, -(piece.y - player.y), piece.a + wave * 0.6);
              attributes.iB.setXYZW(count, 1, 1, 1, 0.3);
              count++;
            }
          }
          attributes.iA.needsUpdate = attributes.iB.needsUpdate = true;
          mesh.geometry.instanceCount = count;
          mesh.userData.originUniform.value.set(player.x, 0, -player.y);
          mesh.userData.on = count > 0;
        }
        if (frame % 40 == 1) {
          surfWalls.length = 0;
          const tileKeys = new Set();
          for (const dx of [-45, 45]) {
            for (const dy of [-45, 45]) {
              tileKeys.add(tileOf(player.x + dx, player.y + dy));
            }
          }
          for (const tileKey of tileKeys) {
            for (const segment of getWallSegments(tileKey)) {
              const segmentLength = vectorLength(segment[2] - segment[0], segment[3] - segment[1]);
              if (segmentLength < 1.5) {
                continue;
              }
              const t = Math.min(
                1,
                Math.max(
                  0,
                  ((player.x - segment[0]) * (segment[2] - segment[0]) + (player.y - segment[1]) * (segment[3] - segment[1])) /
                    segmentLength /
                    segmentLength,
                ),
              );
              const offX = segment[0] + (segment[2] - segment[0]) * t - player.x;
              const offY = segment[1] + (segment[3] - segment[1]) * t - player.y;
              const distance = vectorLength(offX, offY);
              if (distance > 55) {
                continue;
              }
              let normalX = (segment[3] - segment[1]) / segmentLength;
              let normalY = -(segment[2] - segment[0]) / segmentLength;
              if (normalX * offX + normalY * offY > 0) {
                normalX = -normalX;
                normalY = -normalY;
              }
              if (!isInBuilding((segment[0] + segment[2]) / 2 + normalX * 0.8, (segment[1] + segment[3]) / 2 + normalY * 0.8)) {
                surfWalls.push([...segment.slice(0, 4), segmentLength, normalX, normalY, distance]);
              }
            }
          }
          surfWalls.sort((a, b) => a[7] - b[7]);
          surfWalls.length = Math.min(surfWalls.length, 16);
        }
        surfTimer -= dt;
        if (surfTimer < 0 && surfWalls.length) {
          surfTimer = 0.09;
          for (let i = 0; i < 24; i++) {
            const wall = surfWalls[(rand() * surfWalls.length) | 0];
            if (rand() * 20 > wall[4]) {
              continue;
            }
            const t = rand();
            const x = wall[0] + (wall[2] - wall[0]) * t;
            const y = wall[1] + (wall[3] - wall[1]) * t;
            const dx = x - player.x;
            const dy = y - player.y;
            const distance = vectorLength(dx, dy);
            if (distance > 60 || dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw) < distance * 0.4) {
              continue;
            }
            const wave = waveHeight(x, y);
            const normalX = wall[5];
            const normalY = wall[6];
            if (wave < 0.04) {
              continue;
            }
            const power = Math.min(3, 1.3 + wave * 4);
            for (let i = 0; i < 4; i++) {
              const spread = (i - 1.5) * 0.8;
              burst(
                x + normalX * 0.25 - normalY * spread,
                y + normalY * 0.25 + normalX * spread,
                waterLevel + wave,
                power * (0.5 + rand() * 0.6),
                normalX * 0.7,
                normalY * 0.7,
              );
            }
            waterEffects.splash(x + normalX, y + normalY, power * 0.8);
            break;
          }
        }
      } else if (debrisMeshes[0].userData.on) {
        hideDebris();
      }
      const isSailing = mode == 'boat' && boatSpeed > 2.5 && sea.waveStrength > 0.3;
      bowWave.on = isSailing;
      if (isSailing) {
        const heading = player.boatYaw;
        const sinH = Math.sin(heading);
        const cosH = Math.cos(heading);
        const speedShare = Math.min(1, (boatSpeed - 2.5) / 11);
        const planing = Math.min(1, Math.max(0, (boatSpeed - 4) / 9));
        const turnRate = Math.atan2(Math.sin(heading - lastBoatYaw), Math.cos(heading - lastBoatYaw)) / (dt || 1);
        lastBoatYaw = heading;
        smoothTurn += (Math.max(-1, Math.min(1, turnRate)) - smoothTurn) * Math.min(1, dt * 5);
        travelled = (travelled + boatSpeed * dt) % 977;
        const crestOffset = 2.5 - planing * 1.5;
        const waterY = waterLevel + waveHeight(player.x + sinH * crestOffset, player.y + cosH * crestOffset);
        boatPlace.value.set(player.x, -player.y, heading, travelled);
        boatShape.value.set(speedShare, smoothTurn, crestOffset, waterY);
        spawnCarry += dt * (20 + 230 * speedShare);
        let count = Math.min(18, spawnCarry | 0);
        for (spawnCarry -= count | 0; count > 0; count--) {
          const side = rand() < 0.5 + smoothTurn * 0.3 ? -1 : 1;
          const along = 0.12 + rand() * 0.6;
          const z = crestOffset - along * 6.4;
          const isBigDrop = count % 6 == 0;
          const turnBoost = Math.max(0, 1 + side * -smoothTurn * 0.8);
          const offset = hullHalfWidth(z) + (0.55 + 3.1 * along) * speedShare * turnBoost * 0.6;
          const sideX = cosH * side;
          const sideY = -sinH * side;
          const sideSpeed = (1.6 + 2.4 * speedShare) * turnBoost;
          addDrop(
            player.x + sinH * z + sideX * offset,
            waterY + 0.12 + 0.5 * speedShare * turnBoost * (1 - along),
            player.y + cosH * z + sideY * offset,
            sideX * sideSpeed * (0.6 + rand() * 0.8) + sinH * boatSpeed * 0.4,
            (1.2 + rand() * 3.3) * (0.4 + 0.6 * speedShare) * turnBoost,
            sideY * sideSpeed * (0.6 + rand() * 0.8) + cosH * boatSpeed * 0.4,
            isBigDrop ? 0.2 + rand() * 0.3 : 0.014 + rand() * rand() * 0.05,
          );
        }
        if (speedShare > 0.5 && rand() < dt * 26) {
          const across = (rand() - 0.5) * 1.1;
          addDrop(
            player.x - sinH * 4 + cosH * across,
            waterLevel + 0.1,
            player.y - cosH * 4 - sinH * across,
            -sinH * 1.2 + sinH * boatSpeed * 0.25,
            1 + rand() * 1.7,
            -cosH * 1.2 + cosH * boatSpeed * 0.25,
            rand() < 0.4 ? 0.2 + rand() * 0.25 : 0.03 + rand() * 0.05,
          );
        }
      } else {
        lastBoatYaw = player.boatYaw || 0;
      }
      if (
        !isFlood &&
        sea.waveStrength > 0.3 &&
        globalUniforms.uWinter.value < 0.5 &&
        (surfTimer -= dt) < 0 &&
        waterEffects.pierWakes.length
      ) {
        surfTimer = 0.04;
        let pier = null;
        let bestDistance = 1000000000;
        for (let i = 0; i < 4; i++) {
          const candidate = waterEffects.pierWakes[(rand() * waterEffects.pierWakes.length) | 0];
          const distance = vectorLength(candidate[0] - player.x, candidate[1] - player.y);
          if (distance < bestDistance) {
            bestDistance = distance;
            pier = candidate;
          }
        }
        const dx = pier[0] - player.x;
        const dy = pier[1] - player.y;
        if (vectorLength(dx, dy) < 130 && player.eyeHeight < 50) {
          const offset = (rand() * 2 - 1) * pier[4];
          const share = Math.abs(offset) / pier[4];
          for (let i = 0; i < 9; i++) {
            addDrop(
              pier[0] - pier[3] * offset - pier[2] * 0.5,
              waterLevel + 0.1,
              pier[1] + pier[2] * offset - pier[3] * 0.5,
              -pier[2] * (0.8 - share) - ((pier[3] * offset) / pier[4]) * 2.4,
              1.6 + rand() * 3.4,
              -pier[3] * (0.8 - share) + ((pier[2] * offset) / pier[4]) * 2.4,
              i % 3 ? 0.05 + rand() * 0.1 : 0.5 + rand() * 0.7,
            );
          }
        }
      }
      if (isDirty) {
        dropGeometry.attributes.position.needsUpdate = dropGeometry.attributes.aV.needsUpdate = true;
        isDirty = false;
      }
    },
  };
}
