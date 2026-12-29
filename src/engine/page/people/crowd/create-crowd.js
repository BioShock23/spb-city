import { pedestrianTypes } from './pedestrian-types.js';
import { buildFarPersonMesh, humanShaderChunk } from '../far-person.js';
import { allRightHandBits, bakePoseTexture, clipHandMasks, crowdClips } from '../crowd-animation.js';
import {
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Vector3,
} from 'three';
import { accessoryOptionIds } from '../accessories.js';
import { buildPersonMesh, handOptionIds } from '../body.js';
import { bodyColorSlot } from '../mesh-builder.js';
import { pedestrianTypeByName } from './kit.js';
import { pickAt } from '../../../shared/people/crowd.js';
import { TAU } from '../poses.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { clamp, lerp } from '../../../shared/math/scalar.js';

const skinColors = ['#e2b795', '#d8a888', '#ecc4a4', '#d3a07c', '#e6bfa2', '#c98f6c'];

const wearCodes = {
  zip: 1,
  tee: 2,
  coat: 3,
  suit: 4,
  puff: 5,
  knit: 6,
  plaid: 7,
  shirt: 8,
};

const totalTypeWeight = pedestrianTypes.reduce((sum, type) => sum + type.w, 0);

/** вершинный шейдер прохожих */
export const crowdVertex = `
in vec3 position,normal;in vec4 aH,aB,iA,iB,iC,iD,iE;uniform mat4 modelMatrix,uVP;uniform sampler2D uBn;out vec3 vP,vN,vR;out vec4 vK;flat out vec3 vS;flat out float vG;
// \u0442\u043A\u0430\u043D\u0438: \u043C\u043E\u043B\u043D\u0438\u044F, \u0444\u0443\u0442\u0431\u043E\u043B\u043A\u0430, \u043F\u0430\u043B\u044C\u0442\u043E, \u043F\u0438\u0434\u0436\u0430\u043A, \u043F\u0443\u0445\u043E\u0432\u0438\u043A, \u0432\u044F\u0437\u043A\u0430, \u043A\u043B\u0435\u0442\u043A\u0430, \u0448\u0451\u043B\u043A; \u0448\u0442\u0430\u043D\u044B: \u0434\u0435\u043D\u0438\u043C, \u0433\u043B\u0430\u0434\u043A\u0438\u0435, \u043A\u043E\u0441\u0442\u044E\u043C
const float TK[9]=float[9](17.,17.,10.,3.,18.,5.,6.,14.,20.),PK[4]=float[4](4.,10.,18.,4.);
vec3 un(float f){vec3 c=vec3(floor(f/65536.),floor(mod(f,65536.)/256.),mod(f,256.))/255.;return c*c*(c*.3+.7);}
void fr(float f,int b,float w,inout vec4 x,inout vec4 y,inout vec4 z){int r=int(f);float k=fract(f);x+=w*(1.-k)*texelFetch(uBn,ivec2(b,r),0);y+=w*(1.-k)*texelFetch(uBn,ivec2(b+1,r),0);z+=w*(1.-k)*texelFetch(uBn,ivec2(b+2,r),0);if(k>.02){x+=w*k*texelFetch(uBn,ivec2(b,r+1),0);y+=w*k*texelFetch(uBn,ivec2(b+1,r+1),0);z+=w*k*texelFetch(uBn,ivec2(b+2,r+1),0);}}
void bn(float b,float w,inout vec4 x,inout vec4 y,inout vec4 z){int q=int(b+.5)*3;if(iC.z<.995)fr(iC.x,q,w*(1.-iC.z),x,y,z);if(iC.z>.005)fr(iC.y,q,w*iC.z,x,y,z);}
void main(){vec3 p=position,n=normal;vR=p;float o=aH.w,s=aH.x;/* \u0437\u043E\u043D\u0442 \u0441\u043B\u043E\u0436\u0435\u043D: \u043A\u0443\u043F\u043E\u043B \u043F\u0440\u0438\u0436\u0430\u0442 \u043A \u0434\u0440\u0435\u0432\u043A\u0443, \u043D\u0435\u0441\u0443\u0442 \u043E\u0441\u0442\u0440\u0438\u0451\u043C \u0432\u043D\u0438\u0437 */if(o==4.&&mod(floor(iC.w),2.)>.5){vec3 q=p-vec3(-.206,.815,.02);float r=length(q.xy);float h=q.z>.7?1.05-(1.05-q.z)*2.6:q.z;/* \u043A\u0443\u043F\u043E\u043B \u0432\u044B\u0442\u044F\u043D\u0443\u0442 \u0432\u0434\u043E\u043B\u044C \u0434\u0440\u0435\u0432\u043A\u0430: \u0442\u043E\u043D\u043A\u0438\u0439 \u043A\u0443\u043B\u0451\u043A */q.xy*=min(1.,(.011+.028*smoothstep(1.03,.45,h)*step(.7,q.z))/max(r,1e-4));q.z=h;p=vec3(-.206+q.x,.815-q.z*.76,.02+q.y);n=normalize(vec3(n.x,-n.z*.3,n.y));}
 bool vis=o<.5||mod(floor(iE.w/exp2(o)),2.)>.5;
 float hw=aB.x==2.?1.:aB.y==2.?aB.z/255.:0.;if(aB.w>.5)p=(p-vec3(0,1.5,0))*1.3+vec3(0,1.5,0);
 if(hw>0.){float a=iB.z*hw,b=(iB.w-2.*floor(iB.w*.5+.5))*hw,c=cos(b),q=sin(b);p-=vec3(0,1.54,0);p.yz=vec2(p.y*c-p.z*q,p.z*c+p.y*q);n.yz=vec2(n.y*c-n.z*q,n.z*c+n.y*q);c=cos(a);q=sin(a);p.xz=vec2(p.x*c+p.z*q,p.z*c-p.x*q);n.xz=vec2(n.x*c+n.z*q,n.z*c-n.x*q);p+=vec3(0,1.54,0);}
 /* \u043E\u0434\u0435\u0436\u0434\u0430 \u0432\u0434\u0430\u043B\u0438 \u0442\u0430 \u0436\u0435, \u0447\u0442\u043E \u0432\u0431\u043B\u0438\u0437\u0438: \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u0440\u0443\u043A\u0430\u0432, \u0448\u043E\u0440\u0442\u044B, \u0433\u043E\u043B\u044B\u0435 \u043D\u043E\u0433\u0438 \u0438\u043B\u0438 \u0447\u0443\u043B\u043A\u0438 \u043F\u043E\u0434 \u044E\u0431\u043A\u043E\u0439, \u044E\u0431\u043A\u0430 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0446\u0432\u0435\u0442\u0430 (cut \u0432 who) */float cu=mod(floor(iC.w*.25),16.),sl=mod(cu,2.),lg=mod(floor(cu*.5),4.);bool ab=aB.x>2.5&&aB.x<6.5;/* \u0440\u0443\u043A\u0430, \u0430 \u043D\u0435 \u0448\u0438\u0440\u043E\u043A\u0438\u0439 \u043F\u043E\u0434\u043E\u043B */if(cu>.5){if(s==1.&&ab&&p.y<1.2&&sl>.5)s=0.;else if(s==1.&&p.y<1.02&&cu>7.5)s=2.;if(s==2.&&p.y<(lg<1.5?.53:.9)&&lg>.5&&!(o==15.))s=lg>2.5?13.:0.;}
 /* \u0438 \u0442\u043A\u0430\u043D\u044C \u0442\u0430 \u0436\u0435: \u043F\u0443\u0445\u043E\u0432\u0438\u043A, \u043A\u043B\u0435\u0442\u043A\u0430, \u0434\u0435\u043D\u0438\u043C (cl \u0432 who). \u0420\u0430\u043D\u044C\u0448\u0435 \u0432\u0434\u0430\u043B\u0438 \u0432\u0441\u0451 \u0431\u044B\u043B\u043E \u0433\u043B\u0430\u0434\u043A\u0438\u043C, \u0438 \u043F\u0440\u0438 \u043F\u043E\u0434\u043C\u0435\u043D\u0435 \u0444\u0438\u0433\u0443\u0440\u044B \u043A\u0443\u0440\u0442\u043A\u0430 \u043C\u0435\u043D\u044F\u043B\u0430 \u0446\u0432\u0435\u0442 */float kd=aH.y;int cl=int(iC.w)>>6,t=cl&15;
 if(cl>0){if(aH.x==1.){bool ar=ab||abs(p.x)>.185&&p.y>1.2;kd=o==15.&&lg>.5&&t!=3&&t!=5?20.:ar&&(t==1||t==3||t==4)?19.:ar&&t==8?10.:TK[t];if((cl&128)>0&&!ar&&p.y>.96&&p.y<1.44&&s==1.){s=10.;kd=10.;}}else if(aH.x==2.){kd=PK[(cl>>4)&3];if((cl&64)>0&&p.y<.42){s=4.;kd=7.;}}if(s!=aH.x&&s==0.)kd=0.;if(s==13.)kd=10.;/* \u0434\u043B\u0438\u043D\u043D\u044B\u0439 \u043F\u043E\u0434\u043E\u043B; \u043F\u043E\u0440\u0442\u0444\u0435\u043B\u044C \u0432 \u0440\u0443\u043A\u0435, \u0430 \u043D\u0435 \u0441\u0443\u043C\u043A\u0430 \u0447\u0435\u0440\u0435\u0437 \u043F\u043B\u0435\u0447\u043E */if(o==15.&&((cl&256)>0||lg>.5))p.y-=((cl&256)>0?.26:.16)*smoothstep(.98,.60,p.y);if((cl&512)>0&&o==7.){if(p.y>1.05)vis=false;p.y-=.28;}}
 vec4 x=vec4(0),y=x,z=x;float w=aB.z/255.;if(vis){bn(aB.x,1.-w,x,y,z);if(w>.004)bn(aB.y,w,x,y,z);}vec4 h=vec4(p,1);vG=floor(iB.y*.5);float wd=iB.y-vG*2.;p=vec3(dot(x,h),dot(y,h),dot(z,h))*vec3(wd,1.,wd)*iB.x;n=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));
 float fa=radians(floor(iB.w*.5+.5));if(fa!=0.&&(o<9.5||o>12.5)){float k=cos(fa),u=sin(fa);p.yz=vec2(p.y*k-p.z*u+.13*abs(u),p.y*u+p.z*k);n.yz=vec2(n.y*k-n.z*u,n.y*u+n.z*k);}
 float c=cos(iA.w),q=sin(iA.w);p=vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c);n=vec3(n.x*c+n.z*q,n.y,-n.x*q+n.z*c);
 vK=vec4(s<.5?un(iE.z):s<1.5?un(iD.x):s<2.5?un(iD.y):s<3.5?un(iD.z):s<4.5?un(iE.y):s<5.5?un(iE.x):s<6.5?un(iD.w):s<7.5?vec3(.5):s<8.5?vec3(.012):s<9.5?vec3(.68,.68,.65):s<10.5?un(iD.x)*.5:s<11.5?vec3(.6):s<12.5?un(iD.y):s<13.5?vec3(.02,.018,.02):un(iD.w),aH.z/255.);
 float sd=fract(iC.w);vS=vec3(sd,mod(floor(iC.w*.5),2.),kd);vP=p+iA.xyz+modelMatrix[3].xyz;vN=n;gl_Position=vis?uVP*vec4(vP,1):vec4(2,2,2,1);}`;

export const crowdFragment = `
in vec3 vP,vN,vR;in vec4 vK;flat in vec3 vS;flat in float vG;out vec4 O;
#ifndef DEPTH
${humanShaderChunk}
#endif
void main(){if(uClip>.5&&vP.y<uClip-9.)discard;
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN);if(dot(N,uCam-vP)<0.)N=-N;O=vec4(fog(hum(vK.rgb,vS.z,vR,vP,N,vK.w,vS.xy),vP),vG>.5?2.+vG:1.);
#endif
}`;

const breathVertex = `
in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec3 vQ;
void main(){float j=floor(float(gl_VertexID)/4.),t=fract(uTime/3.3+iB.x)*3.3-j*.16,k=clamp(t/1.15,0.,1.);vec3 P=iA.xyz+modelMatrix[3].xyz+vec3(sin(iA.w),.12*k,cos(iA.w))*(.10+.42*(1.-exp(-2.4*k)));float s=(.035+.15*k)*step(.001,t)*step(t,1.149);
 vec3 F=normalize(uCam-P),R=normalize(vec3(F.z,0,-F.x)),U=cross(F,R);vQ=vec3(position,.0);vQ.z=(1.-k)*min(1.,t*7.);vP=P+(R*position.x+U*position.y)*s;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

const breathFragment = `
in vec3 vP,vQ;out vec4 O;void main(){float a=exp(-dot(vQ.xy,vQ.xy)*3.2)-.05;if(a*vQ.z<.004)discard;O=vec4(fog(lit(vec3(.62),vec3(0,1,0),vP,1.,1.),vP),a*vQ.z*.34);}`;

const parseHexColor = (hex) => parseInt(hex.slice(1), 16);

const instanceAttributeNames = ['iA', 'iB', 'iC', 'iD', 'iE'];

const TYPE_MESH_CAPACITY = 48;

let cachedPoseTexture = null;

/** толпа: внешность, походка, реакции, инстансная отрисовка */
export function createCrowd({
  job = () => true,
  add: addMesh,
  player,
  time: getTime,
  winter: isWinter,
  rain: getRain,
  night: getNight,
  qual: getQuality,
  dry: isDry,
  go: getPush,
  dodge,
}) {
  const poseUniform = {
    value: (cachedPoseTexture ||= bakePoseTexture()),
  };
  const personRandom = (person) => (salt) => {
    const hash = Math.sin(person.seed * 977.1 + salt * 37.7) * 43758.5453;
    return hash - Math.floor(hash);
  };
  const typeMeshes = {};
  const stats = {
    tris: 0,
  };
  const lodMeshes = [];
  const crowd = {};
  const makeGeometry = (model, capacity) => {
    const geometry = new InstancedBufferGeometry();
    const vertexCount = model.positions.length / 3;
    const partData = new Uint8Array(vertexCount * 4);
    const boneData = new Uint8Array(vertexCount * 4);
    const normals = new Int8Array(vertexCount * 4);
    for (let i = 0; i < vertexCount; i++) {
      partData[i * 4] = model.paint[i * 4];
      partData[i * 4 + 1] = model.paint[i * 4 + 1];
      partData[i * 4 + 2] = model.paint[i * 4 + 2] * 255;
      partData[i * 4 + 3] = model.paint[i * 4 + 3];
      boneData[i * 4] = model.b[i * 3];
      boneData[i * 4 + 1] = model.b[i * 3 + 1];
      boneData[i * 4 + 2] = model.b[i * 3 + 2] * 255;
      boneData[i * 4 + 3] =
        model.kid && (model.b[i * 3] == 2 || (model.b[i * 3 + 1] == 2 && model.b[i * 3 + 2] > 0.5)) && model.positions[i * 3 + 1] > 1.5
          ? 1
          : 0;
      for (let k = 0; k < 3; k++) {
        normals[i * 4 + k] = model.normals[i * 3 + k] * 127;
      }
    }
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(model.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(normals, 4, true));
    geometry.setAttribute('aH', new BufferAttribute(partData, 4));
    geometry.setAttribute('aB', new BufferAttribute(boneData, 4));
    geometry.setIndex(new BufferAttribute(new Uint16Array(model.indices), 1));
    {
      const instanceBuffer = new InstancedInterleavedBuffer(new Float32Array(capacity * 20), 20, 1);
      instanceBuffer.setUsage(DynamicDrawUsage);
      instanceAttributeNames.forEach((attributeName, index) =>
        geometry.setAttribute(attributeName, new InterleavedBufferAttribute(instanceBuffer, 4, index * 4)),
      );
    }
    geometry.instanceCount = 0;
    return geometry;
  };
  const makeMesh = (model, capacity) => {
    const origin = {
      value: new Vector3(),
    };
    const geometry = makeGeometry(model, capacity);
    const mesh = addMesh(
      geometry,
      crowdVertex,
      crowdFragment,
      {
        uO: origin,
        uBn: poseUniform,
      },
      '',
      {},
    );
    mesh.userData.originUniform = origin;
    mesh.userData.on = false;
    mesh.userData.lastShadowCascade = 1;
    mesh.cap = capacity;
    mesh.n = 0;
    mesh.D = geometry.attributes.iA.data;
    mesh.tr = model.indices.length / 3;
    mesh.dry = model.dry || 0;
    return mesh;
  };
  const bulkyPropMask =
    (1 << accessoryOptionIds.box) | (1 << accessoryOptionIds.cart) | (1 << accessoryOptionIds.pram) | (1 << accessoryOptionIds.dog);
  const getLodMesh = (level) => {
    if (lodMeshes[level]) {
      return lodMeshes[level];
    }
    if (level == 2) {
      return (lodMeshes[2] = makeMesh(buildFarPersonMesh(), 260));
    }
    const partOptions = {
      opts: 1,
      wear: 'zip',
      hat: 'none',
      style: 'short',
      pack: 1,
      bag: 1,
      umbrella: 1,
      phone: 1,
      stick: 1,
      scarf: 1,
      camera: 1,
      phones: 1,
      ...(level
        ? {}
        : {
            box: 1,
            cart: 1,
            pram: 1,
            dog: 1,
          }),
    };
    const combined = buildPersonMesh(partOptions, 0);
    const addOptionalPart = (options, part) => {
      const model = buildPersonMesh(options, 0);
      const baseVertexCount = combined.positions.length / 3;
      const keptVertices = [];
      for (let i = 0; i < model.positions.length / 3; i++) {
        keptVertices.push(part.keepsVertex(model.paint[i * 4], model.paint[i * 4 + 1], model.positions[i * 3 + 1]));
      }
      const remap = new Map();
      for (let i = 0; i < model.indices.length; i += 3) {
        if (keptVertices[model.indices[i]] && keptVertices[model.indices[i + 1]] && keptVertices[model.indices[i + 2]]) {
          for (let k = 0; k < 3; k++) {
            const oldIndex = model.indices[i + k];
            let newIndex = remap.get(oldIndex);
            if (newIndex === undefined) {
              combined.optionId = part.b;
              newIndex = combined.addVertex(
                model.positions.slice(oldIndex * 3, oldIndex * 3 + 3),
                model.normals.slice(oldIndex * 3, oldIndex * 3 + 3),
                model.paint[oldIndex * 4],
                model.paint[oldIndex * 4 + 1],
                model.paint[oldIndex * 4 + 2],
                model.b.slice(oldIndex * 3, oldIndex * 3 + 3),
              );
              remap.set(oldIndex, newIndex);
            }
            combined.indices.push(newIndex);
          }
        }
      }
    };
    addOptionalPart(
      {
        hat: 'beanie',
        wear: 'tee',
      },
      {
        b: accessoryOptionIds.hat,
        keepsVertex: (material) => material == bodyColorSlot.hat,
      },
    );
    addOptionalPart(
      {
        isFemale: 1,
        long: 1,
        wear: 'tee',
      },
      {
        b: accessoryOptionIds.longh,
        keepsVertex: (material) => material == bodyColorSlot.hair,
      },
    );
    addOptionalPart(
      {
        wear: 'coat',
        coat: 1,
      },
      {
        b: accessoryOptionIds.coat,
        keepsVertex: (material, unusedBone, height) => material == bodyColorSlot.top && height < 1.06,
      },
    );
    combined.optionId = 0;
    return (lodMeshes[level] = makeMesh(combined, level ? 160 : 60));
  };
  let breathMesh = null;
  let frameCounter = 0;
  let isBuildDeferred = false;
  const canBuildNow = () => !(isBuildDeferred = !job('people'));
  const getBreathMesh = () => {
    if (breathMesh) {
      return breathMesh;
    }
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([...Array(3)].flatMap(() => [-1.4, -1.4, 1.4, -1.4, 1.4, 1.4, -1.4, 1.4])), 2),
    );
    geometry.setIndex([0, 1, 2].flatMap((quad) => [0, 1, 2, 0, 2, 3].map((vertex) => vertex + quad * 4)));
    for (const attributeName of ['iA', 'iB']) {
      geometry.setAttribute(attributeName, new InstancedBufferAttribute(new Float32Array(160), 4).setUsage(DynamicDrawUsage));
    }
    geometry.instanceCount = 0;
    const origin = {
      value: new Vector3(),
    };
    const mesh = addMesh(
      geometry,
      breathVertex,
      breathFragment,
      {
        uO: origin,
      },
      '',
      {
        transparent: true,
        depthWrite: false,
        noShadow: true,
        refl: false,
        renderOrder: 40,
      },
    );
    mesh.userData.originUniform = origin;
    return (breathMesh = mesh);
  };
  const getTypeMesh = (typeIndex, winterFlag) => {
    const key = typeIndex * 2 + winterFlag;
    let mesh = typeMeshes[key];
    if (!mesh) {
      const type = pedestrianTypes[typeIndex];
      const options = {
        opts: 1,
        phone: 1,
        umbrella: 1,
        isFemale: type.isFemale,
        ...(winterFlag ? type.x : type.summerOutfit),
      };
      const model = buildPersonMesh(options, 1);
      model.kid = options.kid;
      mesh = typeMeshes[key] = makeMesh(model, TYPE_MESH_CAPACITY);
    }
    return mesh;
  };
  const busyTypes = {
    office: 1,
    dog: 1,
    mom: 1,
    baba: 1,
    courier: 1,
    ded: 1,
    fisher: 1,
  };
  function describePerson(person, winterFlag) {
    const random = personRandom(person);
    let typeIndex = person.typeIndex;
    if (typeIndex === undefined && person.ice) {
      person.typeIndex = typeIndex = pedestrianTypeByName.fisher;
    }
    if (typeIndex === undefined) {
      if (person.kid || person.heightScale < 0.8) {
        typeIndex = pedestrianTypeByName.kid;
      } else {
        let roll = random(0) * totalTypeWeight;
        let i = 0;
        for (; (roll -= pedestrianTypes[i].w) > 0 && i < pedestrianTypes.length - 1;) {
          i++;
        }
        typeIndex = i;
        if (
          (person.sit || person.leader || person.isStationary || getNight() > 0.5) &&
          (pedestrianTypes[typeIndex].typeName == 'mom' ||
            (pedestrianTypes[typeIndex].typeName == 'dog' && person.sit) ||
            (pedestrianTypes[typeIndex].typeName == 'courier' && person.sit) ||
            (pedestrianTypes[typeIndex].typeName == 'baba' && (person.leader || person.isStationary)))
        ) {
          typeIndex = pedestrianTypeByName[random(9) < 0.5 ? 'guy' : 'dress'];
        }
        if (person.isFemale !== undefined && !!pedestrianTypes[typeIndex].isFemale != !!person.isFemale) {
          typeIndex = person.isFemale
            ? pickAt([pedestrianTypeByName.student, pedestrianTypeByName.lady, pedestrianTypeByName.dress], random(8))
            : pickAt(
                [pedestrianTypeByName.guy, pedestrianTypeByName.hip, pedestrianTypeByName.office, pedestrianTypeByName.hoodie],
                random(8),
              );
        }
      }
      person.typeIndex = typeIndex;
    }
    const type = pedestrianTypes[typeIndex];
    const outfit = winterFlag ? type.x : type.summerOutfit;
    const colors = type.pickColors(random, winterFlag);
    const partBit = (partName) => 1 << accessoryOptionIds[partName];
    const isFemale = type.isFemale || ((type.typeName == 'tourist' || type.typeName == 'kid') && random(12) < 0.5);
    let partMask = 0;
    for (const [partName, chance] of [
      ['glasses', 0.45],
      ['scarf', 0.75],
      ['phones', 0.4],
      ['pack', 1],
      ['bag', 0.8],
      ['camera', 1],
      ['box', 1],
      ['cart', 1],
      ['pram', 1],
      ['dog', 1],
      ['stick', 1],
      ['rod', 1],
    ]) {
      if (outfit[partName] && random(20 + accessoryOptionIds[partName]) < chance) {
        partMask |= partBit(partName);
      }
    }
    if (person.ice) {
      partMask &= ~partBit('rod');
    }
    if (person.sit) {
      partMask &= ~(partBit('stick') | partBit('cart') | partBit('pram') | partBit('dog') | partBit('box'));
    }
    if (outfit.hat && outfit.hat != 'hidden') {
      partMask |= partBit('hat');
    }
    if (outfit.long || outfit.style == 'bob' || outfit.style == 'tail') {
      partMask |= partBit('longh');
    }
    if (outfit.coat || outfit.skirt) {
      partMask |= partBit('coat');
    }
    const heightScale =
      type.typeName == 'kid'
        ? ((person.heightScale * 1.84) / 1.84) * (person.heightScale < 0.9 ? 1 : 0.7)
        : lerp(type.heightRange[0], type.heightRange[1], random(13)) / 1.84;
    person.appearance = {
      w: winterFlag,
      typeIndex,
      heightScale,
      widthScale: 0.95 + random(14) * 0.12,
      partMask,
      walkClip: pickAt(type.walkClips, random(15)),
      standClip: pickAt(type.standClips, random(16)),
      speedFactor: type.speedFactor || 1,
      lookSeed: Math.floor(random(17) * 250) / 256 + (isFemale ? 2 : 0),
      buildScale: (1 + 0.18 * (outfit.fat || 0)) * (isFemale ? 0.95 : 1),
      cut:
        64 *
          (wearCodes[outfit.wear] +
            16 * (outfit.pantsMaterial == 10 ? 1 : outfit.pantsMaterial == 18 ? 2 : 0) +
            64 * (outfit.shoe == 'high' && !outfit.skirt ? 1 : 0) +
            128 * (outfit.vest ? 1 : 0) +
            256 * (outfit.skirt == 2 || outfit.coat == 2 ? 1 : 0) +
            512 * (outfit.bag == 3 ? 1 : 0)) +
        4 *
          ((outfit.sleeveLength ? 1 : 0) +
            2 * (outfit.shorts ? 1 : outfit.skirt && outfit.coat != 2 ? (outfit.legsc ? 3 : 2) : 0) +
            (outfit.skirtc && !outfit.coat ? 8 : 0)),
      outfitColors:
        colors.length > 6
          ? [parseHexColor(colors[0]), parseHexColor(colors[1]), parseHexColor(colors[2]), parseHexColor(colors[5])]
          : [parseHexColor(colors[0]), parseHexColor(colors[1]), parseHexColor(colors[2]), parseHexColor(colors[5])],
      E: [
        parseHexColor(outfit.hat == 'hood' ? colors[0] : colors[4]),
        parseHexColor(colors[3]),
        parseHexColor(colors[6] || pickAt(skinColors, random(18))),
        0,
      ],
      busy: !!busyTypes[type.typeName],
      hasJacket: /zip|puff|coat/.test(outfit.wear),
      bagBit: outfit.bag == 3 ? 1 << accessoryOptionIds.bag : 0,
    };
    return person.appearance;
  }
  function updateGait(person, now) {
    const dt = now - (person.gaitTime ?? now);
    if (dt === 0 && person.gaitPhase !== undefined) {
      return;
    }
    person.gaitTime = now;
    if (person.gaitPhase === undefined || dt < 0 || dt > 0.5) {
      person.gaitPhase = person.gaitPhase ?? person.seed * TAU;
      person.walkAmount = person.walkAmount || 0;
      person.previousX = person.x;
      person.previousY = person.y;
      return;
    }
    const distance = vectorLength(person.x - person.previousX, person.y - person.previousY);
    person.previousX = person.x;
    person.previousY = person.y;
    if (person.sit || distance > 2) {
      person.walkAmount = 0;
      return;
    }
    const speed = distance / dt / person.heightScale;
    person.gaitSpeed = lerp(person.gaitSpeed ?? speed, speed, Math.min(1, dt * 6));
    const walkAmount = person.gaitSpeed < 0.12 ? 0 : clamp(0.42 + person.gaitSpeed * 0.55, 0, 1);
    person.walkAmount = lerp(person.walkAmount, walkAmount, Math.min(1, dt * (person.act && person.act.clip == 'fear' ? 16 : 5)));
    if (person.walkAmount > 0.03) {
      const clip = crowdClips[person.walkClip || 'w'];
      person.gaitPhase =
        (person.gaitPhase +
          (distance / ((person.appearance ? person.appearance.heightScale : 1) * clip.strideLength * Math.max(person.walkAmount, 0.45))) *
            TAU) %
        TAU;
    }
  }
  const standFrameAt = (clipName, time, phase) => {
    const clip = crowdClips[clipName];
    return clip.firstFrame + ((time / clip.period + phase) % 1) * clip[0];
  };
  const propWalks = {
    pram: 1,
    cart: 1,
    dog: 1,
    stick: 1,
    case: 1,
    run: 1,
  };
  let warmStep = 0;
  let warmOrder = null;
  const movers = [];
  let moverCount = 0;
  function drawCrowd(people, origin) {
    moverCount = 0;
    let breathCount = 0;
    let hasAnyUmbrella = 0;
    const now = getTime();
    const winterFlag = isWinter() ? 1 : 0;
    const rainLevel = getRain();
    const nearRange = crowd.lean ? 4 : [8, 15, 24, 40][getQuality()];
    const meshByLod = [0, 0, getLodMesh(2)];
    const nearSq = nearRange * nearRange;
    const midSq = (crowd.lean ? 9 : [20, 38, 60, 90][getQuality()]) ** 2;
    const sinYaw = Math.sin(player.yaw);
    const cosYaw = Math.cos(player.yaw);
    const heightSq = Math.max(0, player.eyeHeight - 6) ** 2;
    let canBuild = (frameCounter = (frameCounter + 1) & 3) == 0 || isBuildDeferred || !!crowd.debugLod;
    for (const level of [1, 0]) {
      if (!lodMeshes[level] && canBuild && canBuildNow()) {
        getLodMesh(level);
        canBuild = !!crowd.debugLod;
      }
      meshByLod[level] = lodMeshes[level] || meshByLod[2];
    }
    for (const key in typeMeshes) {
      typeMeshes[key].n = 0;
    }
    for (const mesh of meshByLod) {
      mesh.n = 0;
    }
    for (const person of people) {
      if (person.isHidden) {
        continue;
      }
      const dx = person.x - player.x;
      const dy = person.y - player.y;
      const distanceSq = dx * dx + dy * dy;
      let look = person.appearance;
      if (!look || look.w != winterFlag) {
        look = describePerson(person, winterFlag);
      }
      if (person.sit && !person.day) {
        if (!person.act) {
          person.act = {
            clip: person.two ? (person.seed < 0.5 ? 'sitTalk' : 'sitPh') : ['sit', 'sitPh', 'feed'][Math.floor(person.seed * 3) % 3],
            endsAt: 1000000000,
          };
        }
        if (distanceSq < 200) {
          updatePerson(person, clamp(now - (person.gaitTime ?? now), 0, 0.1));
        }
      }
      updateGait(person, now);
      if (distanceSq > 64 && dx * sinYaw + dy * cosYaw < -0.1 * Math.sqrt(distanceSq) - 4) {
        continue;
      }
      let walkClip = look.walkClip;
      let standClip = person.sit
        ? person.act
          ? person.act.clip
          : 'sit'
        : person.act && !(look.busy && person.act.clip != 'fear')
          ? person.act.clip
          : look.standClip;
      let partMask = look.partMask;
      const hasFreeHands = !propWalks[walkClip] && !person.sit && !person.hand;
      const usesUmbrella = hasFreeHands && rainLevel > 0.1 + 0.4 * ((person.seed * 5.3) % 1) && (person.seed * 7.7) % 1 < 0.72;
      const carriesClosedUmbrella =
        !usesUmbrella && hasFreeHands && !winterFlag && (person.seed * 7.7) % 1 < 0.05 && !(partMask & look.bagBit);
      if (usesUmbrella) {
        walkClip = 'umb';
        standClip = 'sUmb';
        partMask |= 1 << accessoryOptionIds.umbrella;
      } else if (carriesClosedUmbrella && !person.act) {
        walkClip = 'case';
        standClip = 'sCase';
        partMask |= 1 << accessoryOptionIds.umbrella;
      } else if (winterFlag && (walkClip == 'w' || walkClip == 'wf') && (person.seed * 13.3) % 1 < 0.7) {
        walkClip = 'hun';
        if (!person.act) {
          standClip = 'sHun';
        }
      }
      if (person.hand && !usesUmbrella) {
        const handSuffix = (person.hand > 0 ? 'L' : 'R') + (look.typeIndex == pedestrianTypeByName.kid ? 0 : person.isWithChild ? 1 : 2);
        walkClip = 'h' + handSuffix;
        if (!person.act) {
          standClip = 's' + handSuffix;
        }
      }
      if (look.hasJacket) {
        if (walkClip == 'poc') {
          walkClip = 'pocJ';
        }
        if (standClip == 'sPoc') {
          standClip = 'sPocJ';
        }
      }
      if (partMask & (1 << accessoryOptionIds.stick) && standClip != 'sOld') {
        partMask &= ~(1 << accessoryOptionIds.stick);
      }
      if (
        (walkClip == 'phone' && person.walkAmount > 0.5) ||
        standClip == 'sPhone' ||
        standClip == 'sText' ||
        standClip == 'sitPh' ||
        standClip == 'stairPh' ||
        standClip == 'photo'
      ) {
        partMask |= 1 << accessoryOptionIds.phone;
      }
      person.walkClip = walkClip;
      partMask +=
        carriesClosedUmbrella && walkClip == 'case'
          ? clipHandMasks.umb
          : clipHandMasks[person.walkAmount > 0.5 ? walkClip : standClip] || clipHandMasks.s;
      if (partMask & (1 << accessoryOptionIds.umbrella)) {
        hasAnyUmbrella = 1;
      }
      if (partMask & look.bagBit && !(partMask & (1 << accessoryOptionIds.phone))) {
        partMask = partMask - (partMask & allRightHandBits) + 2 ** handOptionIds.R1;
      }
      if (person.standClip !== standClip) {
        person.previousClip = person.standClip;
        person.standClip = standClip;
        person.blendStart = now;
      }
      const blend = clamp((now - person.blendStart) / 0.4, 0, 1);
      let walkFrame = crowdClips[walkClip].firstFrame + (person.gaitPhase / TAU) * crowdClips[walkClip][0];
      let standFrame = standFrameAt(standClip, now, person.seed);
      let standWeight = 1 - clamp(person.walkAmount, 0, 1);
      if (person.walkAmount < 0.1 && blend < 1 && person.previousClip) {
        walkFrame = standFrameAt(person.previousClip, now, person.seed);
        standWeight = blend * blend * (3 - 2 * blend);
      }
      if (winterFlag && !isDry && distanceSq + heightSq < 330 && breathCount < 40) {
        const breath = getBreathMesh().geometry.attributes;
        const headYaw = person.yaw - (person.headYaw || 0);
        const mouthHeight =
          person.heightScale < 0.8 ? ((1.12 * look.heightScale) / 0.6) * 0.66 : look.heightScale * (person.sit ? 1.12 : 1.6);
        breath.iA.setXYZW(
          breathCount,
          person.x - origin[0] + Math.sin(headYaw) * 0.12,
          (person.z || 0) + 0.17 + mouthHeight,
          -(person.y - origin[1]) - Math.cos(headYaw) * 0.12,
          Math.PI - headYaw,
        );
        breath.iB.setXYZW(breathCount++, (person.seed * 7.3) % 1, 0, 0, 0);
      }
      let mesh = crowd.debugLod
        ? meshByLod[crowd.debugLod == 1 ? 2 : 1]
        : distanceSq + heightSq < midSq
          ? meshByLod[partMask & bulkyPropMask ? 0 : 1]
          : meshByLod[2];
      if (!crowd.debugLod && distanceSq + heightSq < nearSq) {
        const typeMesh = typeMeshes[look.typeIndex * 2 + winterFlag];
        if (typeMesh) {
          mesh = typeMesh;
        } else if (canBuild && lodMeshes[0] && lodMeshes[1] && canBuildNow()) {
          canBuild = false;
          mesh = getTypeMesh(look.typeIndex, winterFlag);
          mesh.n = 0;
        }
      }
      if (mesh.n >= mesh.cap && ((mesh = meshByLod[2]), mesh.n >= mesh.cap)) {
        continue;
      }
      if (mesh === meshByLod[2]) {
        walkFrame = Math.round(walkFrame);
        standFrame = Math.round(standFrame);
        standWeight = standWeight < 0.5 ? 0 : 1;
      }
      const instances = mesh.D.array;
      const colorsD = look.outfitColors;
      const colorsE = look.E;
      let offset = mesh.n++ * 20;
      if (distanceSq < 500 && person.walkAmount > 0.1 && person.gaitSpeed > 0.1) {
        const mover =
          movers[moverCount] ||
          (movers[moverCount] = {
            a: null,
            mesh: null,
            instanceOffset: 0,
            x: 0,
            z: 0,
            framesPerSecond: 0,
            lastFrame: 0,
          });
        const speed = person.gaitSpeed * person.heightScale;
        const clip = crowdClips[walkClip];
        moverCount++;
        mover.a = person;
        mover.mesh = mesh;
        mover.instanceOffset = offset;
        mover.x = Math.sin(person.yaw) * speed;
        mover.z = -Math.cos(person.yaw) * speed;
        mover.framesPerSecond =
          mesh === meshByLod[2] ? 0 : (speed / (look.heightScale * clip.strideLength * Math.max(person.walkAmount, 0.45))) * clip[0];
        mover.lastFrame = clip.firstFrame + clip[0];
      }
      instances[offset] = person.x - origin[0];
      instances[++offset] = (person.z || 0) + (person.hopHeight || 0) + 0.17;
      instances[++offset] = -(person.y - origin[1]);
      instances[++offset] = Math.PI - person.yaw;
      instances[++offset] = look.heightScale;
      instances[++offset] =
        look.widthScale * (mesh === meshByLod[0] || mesh === meshByLod[1] || mesh === meshByLod[2] ? look.buildScale : 1) +
        (getPush && distanceSq < 900 ? getPush(person, person.x, person.y, (person.z || 0) + (person.hopHeight || 0)) * 2 : 0);
      instances[++offset] = person.headYaw || 0;
      instances[++offset] = (person.headPitch || 0) + 2 * Math.round(person.fall || 0);
      instances[++offset] = walkFrame;
      instances[++offset] = standFrame;
      instances[++offset] = standWeight;
      instances[++offset] =
        look.lookSeed +
        (carriesClosedUmbrella ? 1 : 0) +
        (mesh === meshByLod[0] || mesh === meshByLod[1] || mesh === meshByLod[2] ? look.cut : 0);
      instances[++offset] = colorsD[0];
      instances[++offset] = colorsD[1];
      instances[++offset] = colorsD[2];
      instances[++offset] = colorsD[3];
      instances[++offset] = colorsE[0];
      instances[++offset] = colorsE[1];
      instances[++offset] = colorsE[2];
      instances[++offset] = partMask;
    }
    if (breathMesh && ((breathMesh.userData.on = breathCount > 0), (breathMesh.geometry.instanceCount = breathCount), breathCount)) {
      breathMesh.userData.originUniform.value.set(origin[0], 0, -origin[1]);
      for (const attributeName of ['iA', 'iB']) {
        breathMesh.geometry.attributes[attributeName].needsUpdate = true;
      }
    }
    stats.tris = 0;
    for (const mesh of new Set([...meshByLod, ...Object.values(typeMeshes)])) {
      const geometry = mesh.geometry;
      if (mesh.dry) {
        geometry.drawRange.count = hasAnyUmbrella ? 1 / 0 : mesh.dry;
      }
      mesh.userData.on = mesh.n > 0;
      geometry.instanceCount = mesh.n;
      stats.tris += mesh.n * mesh.tr;
      if (mesh.n) {
        const buffer = mesh.D;
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, mesh.n * 20);
        buffer.needsUpdate = true;
        mesh.userData.originUniform.value.set(origin[0], 0, -origin[1]);
      }
    }
  }
  function glide(dt) {
    for (let i = 0; i < moverCount; i++) {
      const mover = movers[i];
      const buffer = mover.mesh.D;
      const values = buffer.array;
      const offset = mover.instanceOffset;
      values[offset] += mover.x * dt;
      values[offset + 2] += mover.z * dt;
      values[offset + 8] = Math.min(mover.lastFrame, values[offset + 8] + mover.framesPerSecond * dt);
      if (!buffer.updateRanges.length) {
        buffer.addUpdateRange(0, mover.mesh.n * 20);
        buffer.needsUpdate = true;
      }
    }
  }
  const geoToLocal = (lon, lat, radius) => [(lon - 30.3158) * 55762, (lat - 59.93905) * 111420, radius];
  const photoSights = [
    [0, 0, 95],
    geoToLocal(30.3022, 59.9364, 80),
    geoToLocal(30.3084, 59.9326, 80),
    geoToLocal(30.3246, 59.9342, 90),
    geoToLocal(30.3287, 59.9401, 90),
    geoToLocal(30.337, 59.9331, 70),
    geoToLocal(30.3061, 59.9341, 110),
    geoToLocal(30.3128, 59.9405, 80),
    geoToLocal(30.3435, 59.9333, 45),
    geoToLocal(30.3258, 59.9357, 40),
    geoToLocal(30.3316, 59.9377, 50),
    geoToLocal(30.3165, 59.9502, 120),
  ];
  let lastPlayerPosition = null;
  let playerSpeed = 0;
  let playerDirX = 0;
  let playerDirY = 0;
  const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const random = Math.random;
  function trackPlayer(dt, isCounted) {
    if (lastPlayerPosition && dt > 0.0001) {
      const vx = (player.x - lastPlayerPosition[0]) / dt;
      const vy = (player.y - lastPlayerPosition[1]) / dt;
      const speed = vectorLength(vx, vy);
      if (speed < 30) {
        playerSpeed = lerp(playerSpeed, isCounted ? speed : 0, Math.min(1, dt * 8));
        playerDirX = vx / (speed || 1);
        playerDirY = vy / (speed || 1);
      }
    }
    lastPlayerPosition = [player.x, player.y];
  }
  function updatePerson(person, dt) {
    const now = getTime();
    const dx = player.x - person.x;
    const dy = player.y - person.y;
    const distance = vectorLength(dx, dy) || 1;
    const look = person.appearance;
    if (person.act && now > person.act.endsAt) {
      person.act = null;
      person.at = 4 + random() * 8;
    }
    if (distance > 60) {
      return;
    }
    if (look && !person.isSpeedScaled) {
      person.isSpeedScaled = 1;
      person.walkSpeed *= look.speedFactor;
    }
    const approach = -(dx * playerDirX + dy * playerDirY) / distance;
    if (
      window.__spb?.mode != 'car' &&
      playerSpeed > 3.4 &&
      distance < 3.4 &&
      approach > 0.55 &&
      (!person.act || person.act.clip != 'fear') &&
      !(person.nextScareAt > now)
    ) {
      person.act = {
        clip: 'fear',
        endsAt: now + 0.75,
      };
      person.nextScareAt = now + 4;
      person.lookAtPlayerUntil = now + 3.6;
      const side = dx * playerDirY - dy * playerDirX > 0 ? -1 : 1;
      person.shoveX = -playerDirY * -side * 2.6;
      person.shoveY = playerDirX * -side * 2.6;
    }
    if (person.shoveX) {
      const decay = Math.exp(-dt * 5);
      person.shoveStepX = person.shoveX * dt;
      person.shoveStepY = person.shoveY * dt;
      person.shoveX *= decay;
      person.shoveY *= decay;
      if (Math.abs(person.shoveX) + Math.abs(person.shoveY) < 0.1) {
        person.shoveX = person.shoveY = person.shoveStepX = person.shoveStepY = 0;
      }
    }
    const bearing = wrapAngle(Math.atan2(dx, dy) - (person.yaw || 0));
    if ((person.glanceTimer = (person.glanceTimer ?? random() * 3) - dt) < 0) {
      person.glanceTimer = 1.2 + random() * 3.5;
      person.glanceYaw = random() < 0.45 ? (random() - 0.5) * 1.3 : 0;
      person.looksAtPlayer = distance < 9 && Math.abs(bearing) < 1.9 && random() < 0.5 ? 1 : 0;
    }
    let headYaw = person.glanceYaw || 0;
    let headPitch = 0;
    const actName = person.act && person.act.clip;
    const isLookingAtDevice =
      actName == 'photo' || actName == 'sPhone' || actName == 'sText' || (person.walkClip == 'phone' && person.walkAmount > 0.5);
    if (now < (person.lookAtPlayerUntil || 0) || (person.looksAtPlayer && distance < 10 && !isLookingAtDevice)) {
      headYaw = bearing;
      headPitch = clamp(Math.atan2(1.62 * 0 + (player.eyeHeight - 1.62 - (person.z || 0)), distance), -0.4, 0.4);
    } else if (isLookingAtDevice) {
      headYaw *= 0.15;
    } else if ((person.leader && person.looksAtPlayer !== 1 && person.glanceYaw > 0.1) || (person.mate && person.glanceYaw < -0.1)) {
      const companion = person.leader || person.mate;
      headYaw = wrapAngle(Math.atan2(companion.x - person.x, companion.y - person.y) - (person.yaw || 0));
    }
    const ease = Math.min(1, dt * 6);
    person.headYaw = lerp(person.headYaw || 0, -clamp(headYaw, -1.25, 1.25), ease);
    person.headPitch = lerp(person.headPitch || 0, -headPitch, ease);
    if (
      !(person.leader || person.sit || person.isStationary || !look) &&
      (person.at = (person.at ?? 2 + random() * 9) - dt) < 0 &&
      !person.act
    ) {
      person.at = 5 + random() * 9;
      if (person.isOnRoad || person.isRoadAhead || person.waitTime > 0 || !person.walkSpeed) {
        return;
      }
      const isTourist = look.typeIndex == pedestrianTypeByName.tourist;
      const sight = photoSights.find((spot) => vectorLength(spot[0] - person.x, spot[1] - person.y) < spot[2]);
      if (sight && !propWalks[look.walkClip] && random() < (isTourist ? 0.75 : 0.16)) {
        person.act = {
          clip: random() < 0.7 ? 'photo' : 'up',
          endsAt: now + 4 + random() * 5,
          yaw: Math.atan2(sight[0] - person.x, sight[1] - person.y),
        };
        if (person.mate) {
          person.mate.act = {
            clip: random() < 0.5 ? 'point' : 'up',
            endsAt: person.act.endsAt,
            yaw: person.act.yaw,
          };
        }
      } else if (!look.busy && random() < 0.05) {
        person.act = {
          clip: 'sPhone',
          endsAt: now + 5 + random() * 7,
        };
      }
    }
  }
  function followLeader(follower, dt, isWalkable) {
    const leader = follower.leader;
    const sin = Math.sin(leader.yaw || 0);
    const cos = Math.cos(leader.yaw || 0);
    let targetX = leader.x + cos * follower.off - sin * follower.backOffset;
    let targetY = leader.y - sin * follower.off - cos * follower.backOffset;
    if (isWalkable(targetX, targetY)) {
      follower.tight = 0;
    } else {
      targetX = leader.x - sin * 0.95;
      targetY = leader.y - cos * 0.95;
      if (!isWalkable(targetX, targetY)) {
        targetX = leader.x - sin * 0.35;
        targetY = leader.y - cos * 0.35;
      }
      follower.tight = 1;
    }
    if (follower.x === undefined) {
      follower.x = targetX;
      follower.y = targetY;
      follower.yaw = leader.yaw;
    }
    const k = Math.min(1, dt * (follower.tight ? 2.5 : 4.5));
    {
      const nextX = follower.x + (targetX - follower.x) * k;
      const nextY = follower.y + (targetY - follower.y) * k;
      if (
        isWalkable(nextX, nextY) ||
        !isWalkable(follower.x, follower.y) ||
        vectorLength(targetX - follower.x, targetY - follower.y) > 2.4
      ) {
        follower.x = nextX;
        follower.y = nextY;
      } else if (isWalkable(nextX, follower.y)) {
        follower.x = nextX;
      } else if (isWalkable(follower.x, nextY)) {
        follower.y = nextY;
      }
    }
    follower.z = leader.z;
    const heading = follower.act && follower.act.yaw !== undefined ? follower.act.yaw : leader.yaw || 0;
    follower.yaw += wrapAngle(heading - follower.yaw) * Math.min(1, dt * 5);
    follower.isOnRoad = leader.isOnRoad;
    follower.speed = leader.speed;
    const handHeld = follower.tight || follower.act || leader.act ? 0 : follower.handSide;
    follower.hand = handHeld;
    if (leader.handCompanion === follower) {
      leader.hand = -handHeld;
    }
    if (handHeld && leader.gaitPhase !== undefined && follower.walkAmount > 0.3) {
      follower.gaitPhase = leader.gaitPhase;
    }
  }
  function placeAtWaterEdge(person, dirX, dirY, isWater) {
    if (random() > 0.3) {
      return;
    }
    let distance = 0.6;
    for (; distance < 5.5 && !isWater(person.x + dirX * distance, person.y + dirY * distance);) {
      distance += 0.3;
    }
    if (distance >= 5.5) {
      return;
    }
    const heading = Math.atan2(dirX, dirY);
    const advance = Math.max(0, distance - 1.35);
    const isFisher = random() < 0.4;
    person.x += dirX * advance;
    person.y += dirY * advance;
    person.yaw = heading + (random() - 0.5) * 0.5;
    person.speed = person.walkSpeed = 0;
    person.isSpeedScaled = 1;
    person.isStationary = 1;
    if (isFisher) {
      person.typeIndex = pedestrianTypeByName.fisher;
    } else {
      person.typeIndex = pickAt(
        [
          pedestrianTypeByName.tourist,
          pedestrianTypeByName.student,
          pedestrianTypeByName.guy,
          pedestrianTypeByName.lady,
          pedestrianTypeByName.dress,
        ],
        random(),
      );
    }
    person.act = {
      clip: isFisher ? 'fish' : pickAt(['photo', 's', 'sPhone', 'up'], random()),
      endsAt: 1000000000,
    };
    return 1;
  }
  const plazaAreas = [
    [-75, -100, 125, 80, 40],
    [490, -520, 560, -478, 9],
    [-478, 488, -418, 560, 12],
  ];
  function populatePlazas(dt, density, isWalkable) {
    const visible = [];
    for (const area of plazaAreas) {
      const cx = (area[0] + area[2]) / 2;
      const cy = (area[1] + area[3]) / 2;
      const residents = area.residents || (area.residents = []);
      const areaRadius = vectorLength(area[2] - area[0], area[3] - area[1]) / 2;
      if (vectorLength(player.x - cx, player.y - cy) > areaRadius + 110 || player.eyeHeight > 90) {
        residents.length = 0;
        continue;
      }
      const pickSpot = () => {
        const isNearPlayer = random() < 0.6;
        for (let i = 0; i < 9; i++) {
          let x = lerp(area[0], area[2], random());
          let y = lerp(area[1], area[3], random());
          if (isNearPlayer) {
            const distance = 8 + random() * 42;
            const angle = (random() - 0.5) * 1.5;
            const heading = player.yaw + angle;
            if (
              (distance < 27 && Math.abs(angle) < 0.24) ||
              ((x = player.x + Math.sin(heading) * distance),
              (y = player.y + Math.cos(heading) * distance),
              x < area[0] || x > area[2] || y < area[1] || y > area[3])
            ) {
              continue;
            }
          }
          if (isWalkable(x, y)) {
            return [x, y];
          }
        }
      };
      const wanted = Math.round(area[4] * Math.min(2, density));
      for (let attempts = residents.warm ? 1 : 2; residents.length < wanted && attempts--;) {
        const spot = pickSpot();
        if (
          !spot ||
          (!residents.warm &&
            vectorLength(spot[0] - player.x, spot[1] - player.y) < 27 &&
            Math.abs(wrapAngle(Math.atan2(spot[0] - player.x, spot[1] - player.y) - player.yaw)) < 0.24) ||
          vectorLength(spot[0] - player.x, spot[1] - player.y) <
            (residents.warm ? ((spot[0] - player.x) * Math.sin(player.yaw) + (spot[1] - player.y) * Math.cos(player.yaw) < 0 ? 14 : 75) : 4)
        ) {
          continue;
        }
        const walker = {
          x: spot[0],
          y: spot[1],
          z: 0,
          seed: random(),
          heightScale: 0.92 + random() * 0.14,
          speed: 0,
          yaw: random() * 6.28,
          r: 0,
        };
        walker.walkSpeed = 0.8 + random() * 0.5;
        if (random() < 0.3) {
          walker.typeIndex = pedestrianTypeByName.tourist;
        }
        residents.push(walker, ...makeCompanions(walker));
      }
      if (residents.length >= wanted) {
        residents.warm = 1;
      }
      if (residents.length > wanted + 4) {
        residents[0].isRemoved = 1;
        residents.shift();
      }
      for (let i = residents.length - 1; i >= 0; i--) {
        const walker = residents[i];
        if (walker.leader) {
          if (walker.leader.isRemoved) {
            residents.splice(i, 1);
          } else {
            followLeader(walker, dt, isWalkable);
            updatePerson(walker, dt);
            if (dodge) {
              dodge(walker, 0, dt);
            }
          }
          continue;
        }
        updatePerson(walker, dt);
        if (dodge) {
          dodge(walker, 0, dt);
        }
        if (!walker.targetX || vectorLength(walker.targetX - walker.x, walker.targetY - walker.y) < 1.5 || walker.no > 1.2) {
          const spot = pickSpot();
          if (spot) {
            walker.targetX = spot[0];
            walker.targetY = spot[1];
            walker.no = 0;
            if (random() < 0.35 && !walker.act) {
              walker.act = {
                clip: random() < 0.5 ? 'photo' : 'up',
                endsAt: getTime() + 3 + random() * 6,
                yaw: Math.atan2(cx - walker.x, cy - walker.y),
              };
            }
          }
          continue;
        }
        let heading = Math.atan2(walker.targetX - walker.x, walker.targetY - walker.y);
        if (walker.act) {
          if (walker.act.yaw !== undefined) {
            walker.yaw += wrapAngle(walker.act.yaw - walker.yaw) * Math.min(1, dt * 4);
          }
        } else {
          const dx = walker.x - player.x;
          const dy = walker.y - player.y;
          const distance = vectorLength(dx, dy);
          if (distance < 2.2 && distance > 0.01 && player.eyeHeight < 6) {
            heading += 0.9 * Math.sign(Math.sin(Math.atan2(dx, dy) - heading) || 1);
          }
          walker.yaw += wrapAngle(heading - walker.yaw) * Math.min(1, dt * 2.5);
          const nextX = walker.x + Math.sin(walker.yaw) * walker.walkSpeed * dt;
          const nextY = walker.y + Math.cos(walker.yaw) * walker.walkSpeed * dt;
          if (isWalkable(nextX, nextY)) {
            walker.x = nextX;
            walker.y = nextY;
            walker.no = Math.max(0, (walker.no || 0) - dt * 0.5);
          } else {
            walker.no = (walker.no || 0) + dt;
            walker.yaw += dt * 1.6;
          }
        }
        if (walker.shoveX && isWalkable(walker.x + walker.shoveStepX, walker.y + walker.shoveStepY)) {
          walker.x += walker.shoveStepX;
          walker.y += walker.shoveStepY;
        }
      }
      visible.push(...residents);
    }
    return visible;
  }
  function makeCompanions(leader) {
    const roll = random();
    const companions = [];
    if (roll > 0.4) {
      return companions;
    }
    const sex = random() < 0.5 ? 1 : 0;
    const isWithChild = roll < 0.05;
    const isCouple = roll < 0.21;
    const count = isWithChild || isCouple || roll < 0.31 ? 1 : 2;
    if (isWithChild) {
      leader.isFemale = leader.isWithChild = 1;
    } else if (isCouple) {
      leader.isFemale = sex;
    } else {
      leader.pal2 = 1;
    }
    for (let i = 0; i < count; i++) {
      const side = i ? -1 : random() < 0.5 ? 1 : -1;
      const companion = {
        r: leader.r,
        segmentIndex: leader.segmentIndex,
        segmentDistance: leader.segmentDistance,
        side: leader.side,
        lateralOffset: leader.lateralOffset,
        dir: leader.dir,
        leader,
        off: side * (isWithChild ? 0.44 : isCouple ? 0.58 : 0.74),
        backOffset: isCouple || isWithChild ? 0 : 0.12 + random() * 0.35,
        seed: random(),
        heightScale: isWithChild ? 0.6 + random() * 0.14 : leader.heightScale,
        speed: leader.speed,
        walkSpeed: leader.walkSpeed,
        handSide: (isCouple && random() < 0.75) || isWithChild ? (side > 0 ? 1 : -1) : 0,
        yaw: null,
      };
      if (isCouple) {
        companion.isFemale = 1 - sex;
      }
      if (isWithChild) {
        companion.kid = 1;
      }
      if (companion.handSide) {
        leader.handCompanion = companion;
      }
      if (!i) {
        leader.mate = companion;
      }
      companions.push(companion);
    }
    return companions;
  }
  function hideAll() {
    for (const mesh of [...lodMeshes, breathMesh, ...Object.values(typeMeshes)]) {
      if (mesh) {
        mesh.userData.on = false;
      }
    }
  }
  return Object.assign(crowd, {
    extraPeople: [],
    draw: drawCrowd,
    warm() {
      if (warmStep < 3) {
        getLodMesh([2, 1, 0][warmStep]);
      } else if (warmStep < 9) {
        warmOrder ||= pedestrianTypes
          .map((type, index) => [type.w, index])
          .sort((a, b) => b[0] - a[0])
          .map((entry) => entry[1]);
        getTypeMesh(warmOrder[warmStep - 3], isWinter() ? 1 : 0);
      }
      warmStep++;
    },
    glide,
    getMovers: () => ({
      movers,
      count: moverCount,
    }),
    off: hideAll,
    prepare: trackPlayer,
    live: updatePerson,
    follow: followLeader,
    mates: makeCompanions,
    plaza: populatePlazas,
    shore: placeAtWaterEdge,
    who: describePerson,
    stats,
    typeIndexByName: pedestrianTypeByName,
    pedestrianTypes,
    crowdClips,
    far: getLodMesh,
    near: getTypeMesh,
    typeMeshes,
  });
}
