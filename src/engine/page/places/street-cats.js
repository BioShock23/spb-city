import {
  BufferAttribute,
  DataTexture,
  DynamicDrawUsage,
  Euler,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  RGBAFormat,
  Vector3,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { hash01, tileIndexAt } from '../../shared/city/grid.js';
import { MAX_CATS } from '../../shared/places/street-cats.js';
import { clamp } from '../../shared/math/scalar.js';

const CAT_DEGREE = Math.PI / 180;

const CAT_BONE_COUNT = 14;

const MAX_SPARROWS = 10;

const CAT_BONE_ROWS = (MAX_CATS + 1) * CAT_BONE_COUNT + MAX_SPARROWS * 4;

const CAT_CELL_SIZE = 30;

const CAT_RADIUS = 85;

const catVertex = `
in vec3 position,normal;in vec4 color;in vec3 aB;in vec3 iC;uniform sampler2D uBn;uniform mat4 uVP,modelMatrix;out vec3 vP,vN,vR;out vec4 vK;flat out vec2 vI;flat out float vG;
mat4 bn(float i){int y=int(i+.5);return mat4(texelFetch(uBn,ivec2(0,y),0),texelFetch(uBn,ivec2(1,y),0),texelFetch(uBn,ivec2(2,y),0),texelFetch(uBn,ivec2(3,y),0));}
void main(){mat4 m=bn(iC.x+aB.x);if(aB.z>.001)m=m*(1.-aB.z)+bn(iC.x+aB.y)*aB.z;vK=color;vR=position;vG=floor(iC.y/16.);vI=vec2(iC.y-vG*16.,iC.z);vec3 r=(m*vec4(position,1)).xyz+(modelMatrix[3].xyz-uCam);vP=r+uCam;vN=mat3(m)*normal;gl_Position=uVP*vec4(r,0)+uVP*vec4(uCam,1);}`;

const catFragment = `
in vec3 vP,vN,vR;in vec4 vK;flat in vec2 vI;flat in float vG;out vec4 O;
void main(){
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb;float k=vI.x,s=vI.y;
 if(vK.w>.5){float g=pow(max(dot(N,V),0.),2.);O=vec4(fog(lit(c,N,vP,1.,1.)+c*uNight*1.2*g,vP),vG>.5?2.+vG:1.);return;}
 if(k<8.5){float w=vK.r,l=vK.g,px=length(uCam-vP);
  // l \u2014 \u0432\u0434\u043E\u043B\u044C \u0442\u0435\u043B\u0430 \u0434\u043B\u044F \u043F\u043E\u043B\u043E\u0441, w \u2014 \u043D\u0438\u0437, \u043B\u0430\u043F\u044B \u0438 \u043C\u043E\u0440\u0434\u0430
  float st=smoothstep(.1,.5,sin(l*1.+n2(vR.xz*26.+s*9.)*2.6)*(1.-smoothstep(14.,40.,px)));vec3 a,b,u;
  if(k<.5){a=vec3(.52,.2,.045);b=vec3(.3,.09,.02);u=vec3(.72,.5,.3);}
  else if(k<1.5){a=b=vec3(.017,.016,.017);u=s>.6?vec3(.7,.68,.64):a;w=w>.75?1.:0.;}
  else if(k<2.5){a=vec3(.17,.145,.115);b=vec3(.035,.03,.027);u=vec3(.42,.37,.3);}
  else if(k<3.5){a=b=u=vec3(.74,.72,.67);}
  else if(k<4.5){float q=n2(vR.xz*13.+s*40.)+.12*(vR.y-.2)*9.;a=q>.62?vec3(.02,.018,.018):q>.43?vec3(.5,.18,.04):vec3(.74,.71,.66);b=a;u=vec3(.74,.71,.66);}
  else{a=b=vec3(.16,.165,.18);u=vec3(.7,.68,.65);w=w>.6?w:0.;}
  c=mix(mix(a,b,st),u,w);c*=.88+.24*n2(vR.xz*90.+vR.y*70.);}
 else if(k>9.5)c=mix(c,c*1.7,step(.5,s));
 vec3 q=lit(c,N,vP,1.,1.);q+=c*pow(1.-max(dot(N,V),0.),3.)*(uAmbT*.5);O=vec4(fog(q,vP),vG>.5?2.+vG:1.);/* \u043D\u043E\u043C\u0435\u0440 \u0431\u0435\u0433\u0443\u0449\u0435\u0433\u043E \u0434\u043B\u044F \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u044F, post.js */
#endif
}`;

const catRootPivot = [0, 0.22, -0.13];

const catJointPivots = [
  catRootPivot,
  [0, 0.235, -0.02],
  [0, 0.285, 0.15],
  [0, 0.255, -0.2],
  [0, 0.255, -0.285],
  [0, 0.255, -0.365],
  [0.045, 0.2, 0.105],
  [0.045, 0.105, 0.1],
  [-0.045, 0.2, 0.105],
  [-0.045, 0.105, 0.1],
  [0.052, 0.2, -0.13],
  [0.052, 0.105, -0.15],
  [-0.052, 0.2, -0.13],
  [-0.052, 0.105, -0.15],
];

const catJointParents = [-1, 0, 1, 0, 3, 4, 1, 6, 1, 8, 0, 10, 0, 12];

const catRingXY = (x, y, z, halfWidth, halfHeight, sides, unused) => {
  const ring = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * 6.2832;
    ring.push([x + Math.cos(angle) * halfWidth, y + Math.sin(angle) * halfHeight, z]);
  }
  return ring;
};

const catRingXZ = (x, y, z, halfWidth, halfDepth, sides) => {
  const ring = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * 6.2832;
    ring.push([x + Math.cos(angle) * halfWidth, y, z + Math.sin(angle) * halfDepth]);
  }
  return ring;
};

/** модель кота из лофтов с весами костей */
function createCatGeometry(toGeometry, isLowDetail) {
  const parts = [];
  const addPart = (draw, skinOf, markOf) => parts.push([toGeometry(draw), skinOf, markOf]);
  const white = [0, 0, 0, 0];
  const sides = isLowDetail ? 5 : 8;
  addPart(
    (painter) =>
      painter.loft(
        (isLowDetail
          ? [
              [-0.21, 0.235, 0.03, 0.035],
              [-0.12, 0.215, 0.062, 0.072],
              [0.08, 0.215, 0.056, 0.07],
              [0.17, 0.27, 0.034, 0.04],
            ]
          : [
              [-0.215, 0.24, 0.022, 0.026],
              [-0.19, 0.228, 0.05, 0.056],
              [-0.12, 0.216, 0.063, 0.07],
              [-0.03, 0.212, 0.062, 0.068],
              [0.06, 0.214, 0.056, 0.07],
              [0.12, 0.23, 0.052, 0.066],
              [0.17, 0.265, 0.04, 0.046],
              [0.2, 0.29, 0.03, 0.034],
            ]
        ).map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, sides)),
        white,
        1,
      ),
    (point) => [0, 1, clamp((point[2] + 0.09) / 0.14, 0, 1)],
    (point) => [point[1] < 0.175 ? 1 : point[2] > 0.13 && point[1] < 0.25 ? 0.8 : 0, point[2] * 150],
  );
  addPart(
    (painter) => {
      painter.loft(
        (isLowDetail
          ? [
              [0.15, 0.305, 0.036, 0.034],
              [0.21, 0.325, 0.052, 0.047],
              [0.265, 0.305, 0.018, 0.018],
            ]
          : [
              [0.145, 0.31, 0.03, 0.028],
              [0.165, 0.32, 0.046, 0.042],
              [0.2, 0.327, 0.054, 0.049],
              [0.232, 0.322, 0.047, 0.042],
              [0.25, 0.308, 0.03, 0.027],
              [0.268, 0.302, 0.019, 0.017],
            ]
        ).map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, sides)),
        white,
        1,
      );
      for (const side of [1, -1]) {
        const earVertices = [
          [side * 0.05, 0.352, 0.19],
          [side * 0.014, 0.37, 0.2],
          [side * 0.04, 0.418, 0.185],
          [side * 0.034, 0.352, 0.168],
        ].map((corner) => painter.addVertex(corner, [0, 0.25, 0.95], white));
        painter.indices.push(
          earVertices[0],
          earVertices[1],
          earVertices[2],
          earVertices[1],
          earVertices[3],
          earVertices[2],
          earVertices[3],
          earVertices[0],
          earVertices[2],
        );
      }
    },
    () => [2, 2, 0],
    (point) => [point[2] > 0.238 || point[1] < 0.292 ? 0.95 : 0, point[1] * 210],
  );
  addPart(
    (painter) => {
      for (const side of [1, -1]) {
        const eyeX = side * 0.024;
        const eyeY = 0.334;
        const eyeZ = 0.2512;
        const addEyeQuad = (halfWidth, halfHeight, color, depth = 0) => {
          const corners = [
            [eyeX - halfWidth, eyeY - halfHeight * 0.8, eyeZ + depth - 0.001 * side * 0],
            [eyeX + halfWidth, eyeY - halfHeight, eyeZ + depth],
            [eyeX + halfWidth, eyeY + halfHeight * 0.8, eyeZ + depth - 0.004],
            [eyeX - halfWidth, eyeY + halfHeight, eyeZ + depth - 0.004],
          ].map((corner) =>
            painter.addVertex(
              [corner[0], corner[1], corner[2] - Math.abs(corner[0] - side * 0.012) * 0.28],
              [side * 0.3, 0.1, 0.95],
              color,
            ),
          );
          painter.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
        };
        addEyeQuad(0.0115, 0.0095, [0.42, 0.5, 0.06, 0.9]);
        if (!isLowDetail) {
          addEyeQuad(0.0028, 0.0085, [0.005, 0.005, 0.005, 0.1], 0.0012);
        }
      }
      if (!isLowDetail) {
        painter.box(0, 0.308, 0.268, 0.014, 0.009, 0.006, [0.4, 0.12, 0.11, 0.1]);
      }
    },
    () => [2, 2, 0],
    0,
  );
  addPart(
    (painter) =>
      painter.loft(
        (isLowDetail
          ? [
              [-0.19, 0.017],
              [-0.32, 0.015],
              [-0.45, 0.007],
            ]
          : [
              [-0.185, 0.02],
              [-0.24, 0.0175],
              [-0.285, 0.0165],
              [-0.325, 0.016],
              [-0.365, 0.0155],
              [-0.41, 0.014],
              [-0.45, 0.006],
            ]
        ).map(([z, radius]) => catRingXY(0, 0.255, z, radius, radius, isLowDetail ? 3 : 5)),
        white,
        1,
      ),
    (point) => {
      const along = -point[2];
      return along < 0.25
        ? [0, 3, clamp((along - 0.185) / 0.03, 0, 1)]
        : along < 0.33
          ? [3, 4, clamp((along - 0.26) / 0.05, 0, 1)]
          : [4, 5, clamp((along - 0.34) / 0.05, 0, 1)];
    },
    (point) => [point[2] < -0.43 ? 0.4 : 0, point[2] * 170],
  );
  for (const [joint, side, legZ] of [
    [6, 1, 0.105],
    [8, -1, 0.105],
    [10, 1, -0.13],
    [12, -1, -0.13],
  ]) {
    const isHind = joint > 8;
    const legX = side * (isHind ? 0.052 : 0.045);
    const legProfile = isHind
      ? [
          [0.235, 0.026, 0.05, 0],
          [0.17, 0.026, 0.042, 0.002],
          [0.105, 0.0165, 0.022, -0.018],
          [0.03, 0.0145, 0.016, -0.014],
          [0.012, 0.018, 0.028, 0.002],
          [0, 0.017, 0.027, 0.002],
        ]
      : [
          [0.235, 0.022, 0.036, 0],
          [0.17, 0.02, 0.027, 0],
          [0.105, 0.016, 0.018, -0.004],
          [0.03, 0.0135, 0.0145, -0.002],
          [0.012, 0.018, 0.026, 0.009],
          [0, 0.017, 0.025, 0.009],
        ];
    addPart(
      (painter) =>
        painter.loft(
          (isLowDetail ? [legProfile[0], legProfile[2], legProfile[5]] : legProfile).map(([y, halfWidth, halfDepth, offsetZ]) =>
            catRingXZ(legX, y, legZ + offsetZ, halfWidth, halfDepth, isLowDetail ? 3 : 6),
          ),
          white,
        ),
      (point) =>
        point[1] > 0.14
          ? [catJointParents[joint], joint, clamp((0.24 - point[1]) / 0.05, 0, 1)]
          : [joint, joint + 1, clamp((0.135 - point[1]) / 0.06, 0, 1)],
      (point) => [point[1] < 0.035 ? 1 : point[1] < 0.1 ? 0.35 : 0, point[1] * 150],
    );
  }
  return mergeSkinnedParts(parts);
}

const sparrowPivots = [
  [0, 0.1, 0],
  [0, 0.15, 0.06],
  [0.035, 0.14, 0],
  [-0.035, 0.14, 0],
];

/** модель воробья с головой и крыльями */
function createSparrowGeometry(toGeometry) {
  const parts = [];
  const bodyColor = [0.16, 0.175, 0.2, 0];
  const darkColor = [0.06, 0.065, 0.08, 0];
  const addPart = (draw, skinOf) => parts.push([toGeometry(draw), skinOf, 0]);
  addPart(
    (painter) => {
      painter.loft(
        [
          [-0.17, 0.1, 0.018, 0.006],
          [-0.09, 0.105, 0.03, 0.022],
          [0, 0.11, 0.05, 0.048],
          [0.05, 0.125, 0.044, 0.046],
          [0.08, 0.155, 0.024, 0.026],
        ].map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, 6)),
        bodyColor,
        1,
      );
      for (const side of [1, -1]) {
        painter.box(side * 0.018, 0, 0.005, 0.006, 0.07, 0.006, [0.35, 0.08, 0.06, 0]);
      }
    },
    () => [0, 0, 0],
  );
  addPart(
    (painter) => {
      painter.loft(
        [
          [0.06, 0.15, 0.022, 0.024],
          [0.08, 0.185, 0.022, 0.022],
          [0.105, 0.187, 0.012, 0.012],
        ].map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, 5)),
        [0.04, 0.1, 0.075, 0],
        1,
      );
      painter.box(0, 0.182, 0.115, 0.006, 0.006, 0.022, darkColor);
    },
    () => [1, 1, 0],
  );
  for (const side of [1, -1]) {
    addPart(
      (painter) => {
        const wingVertices = [
          [side * 0.035, 0.145, 0.05],
          [side * 0.05, 0.13, -0.13],
          [side * 0.2, 0.14, -0.1],
          [side * 0.24, 0.145, 0],
          [side * 0.12, 0.147, 0.06],
        ].map((corner, cornerIndex) => painter.addVertex(corner, [0, 1, 0], cornerIndex == 1 || cornerIndex == 2 ? darkColor : bodyColor));
        painter.indices.push(
          wingVertices[0],
          wingVertices[1],
          wingVertices[2],
          wingVertices[0],
          wingVertices[2],
          wingVertices[3],
          wingVertices[0],
          wingVertices[3],
          wingVertices[4],
        );
      },
      () => [side > 0 ? 2 : 3, 0, 0],
    );
  }
  return mergeSkinnedParts(parts);
}

/** склеивает части в инстансную геометрию с костями */
function mergeSkinnedParts(parts) {
  const positions = [];
  const normals = [];
  const colors = [];
  const bones = [];
  const indices = [];
  for (const [part, skinOf, markOf] of parts) {
    const partPositions = part.attributes.position.array;
    const partNormals = part.attributes.normal.array;
    const partColors = part.attributes.color.array;
    const firstVertex = positions.length / 3;
    for (let i = 0; i < partPositions.length; i += 3) {
      const point = [partPositions[i], partPositions[i + 1], partPositions[i + 2]];
      const colorOffset = (i / 3) * 4;
      positions.push(...point);
      normals.push(partNormals[i], partNormals[i + 1], partNormals[i + 2]);
      if (markOf) {
        const mark = markOf(point);
        colors.push(mark[0], mark[1], 0, 0);
      } else {
        colors.push(partColors[colorOffset], partColors[colorOffset + 1], partColors[colorOffset + 2], partColors[colorOffset + 3]);
      }
      bones.push(...skinOf(point));
    }
    for (const index of part.index.array) {
      indices.push(index + firstVertex);
    }
  }
  const geometry = new InstancedBufferGeometry();
  const setFloatAttribute = (attributeName, values, itemSize) =>
    geometry.setAttribute(attributeName, new BufferAttribute(new Float32Array(values), itemSize));
  setFloatAttribute('position', positions, 3);
  setFloatAttribute('normal', normals, 3);
  setFloatAttribute('color', colors, 4);
  setFloatAttribute('aB', bones, 3);
  geometry.setIndex(indices);
  geometry.instanceCount = 0;
  return geometry;
}

const catPoses = {
  stand: [0.22, 0, 0, 0, 0, 0, 0, -30, 0, 15, 0, 25, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  sit: [0.088, 35, 0, -2, 0, -30, 0, 24, 38, 0, 52, 0, 55, -33, 0, -33, 0, 42, -72, 42, -72],
  loaf: [0.083, 2, 0, 0, 8, -2, -6, -14, 48, 4, 55, 4, 45, 75, -150, 75, -150, 72, -145, 72, -145],
  curl: [0.07, 0, 8, -6, 68, -38, 60, -10, -50, 2, -60, 2, -55, 70, -150, 70, -150, 72, -145, 72, -145],
  crouch: [0.135, -4, 0, -3, 0, 8, 0, -8, 0, 2, 0, 10, 0, -32, 42, -32, 42, 56, -86, 56, -86],
  hello: [0.22, 1, 0, 2, 0, 8, 0, 72, 0, 12, 0, -30, 10, 0, 0, 0, 0, 0, 0, 0, 0],
  trot: [0.215, 0, 0, 0, 0, 2, 0, 18, 0, 18, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

const catWashPose = [...catPoses.sit];

catWashPose[15] = 62;

catWashPose[16] = 88;

catWashPose[5] = -52;

catWashPose[6] = -14;

catWashPose[3] = -8;

const catBoneMatrices = [...Array(14)].map(() => new Matrix4());

const catRotation = new Matrix4();

const catEuler = new Euler();

const catMatrixA = new Matrix4();

const catMatrixB = new Matrix4();

const rotateAroundPivot = (matrix, pivot, pitch, yaw, roll) => {
  catRotation.makeRotationFromEuler(catEuler.set(pitch * CAT_DEGREE, yaw * CAT_DEGREE, roll * CAT_DEGREE, 'YXZ'));
  matrix
    .multiply(catMatrixA.makeTranslation(pivot[0], pivot[1], pivot[2]))
    .multiply(catRotation)
    .multiply(catMatrixB.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
};

/** переводит позу кота в матрицы текстуры костей */
function writeCatBones(pose, x, y, z, yaw, scale, boneData, row) {
  const bones = catBoneMatrices;
  bones[0]
    .makeTranslation(x, y + pose[0] * scale, z)
    .multiply(catRotation.makeRotationFromEuler(catEuler.set(-pose[1] * CAT_DEGREE, yaw, pose[2] * CAT_DEGREE, 'YXZ')))
    .multiply(catMatrixA.makeScale(scale, scale, scale))
    .multiply(catMatrixB.makeTranslation(0, -catRootPivot[1], -catRootPivot[2] - 0.05));
  const rotateJoint = (joint, pitch, yaw) =>
    rotateAroundPivot(bones[joint].copy(bones[catJointParents[joint]]), catJointPivots[joint], pitch, yaw, 0);
  rotateJoint(1, -pose[3], pose[4]);
  rotateJoint(2, -pose[5], pose[6]);
  rotateJoint(3, pose[7], pose[8]);
  rotateJoint(4, pose[9], pose[10]);
  rotateJoint(5, pose[11], pose[12]);
  for (let leg = 0; leg < 4; leg++) {
    rotateJoint(6 + leg * 2, -pose[13 + leg * 2], 0);
    rotateJoint(7 + leg * 2, -pose[14 + leg * 2], 0);
  }
  for (let bone = 0; bone < CAT_BONE_COUNT; bone++) {
    boneData.set(bones[bone].elements, (row + bone) * 16);
  }
}

/** расселяет уличных котов и воробьёв и управляет поведением */
export function createStreetCats({
  add: addMesh,
  proto: toGeometry,
  player,
  city,
  segs: wallsAt,
  segsUp: isLoaded,
  isInsideBuilding: isInBuilding,
  inSol: isInSolid,
  ground: groundHeight,
  roadsNear,
  detailTiles: details,
  tiles,
  citySound: sounds,
  toast,
  mode: getMode,
  qual: getQuality,
  roof: getRoofCatSpot,
  motionSlot: catNumber,
}) {
  const boneData = new Float32Array(CAT_BONE_ROWS * 16);
  const boneTexture = new DataTexture(boneData, 4, CAT_BONE_ROWS, RGBAFormat, FloatType);
  boneTexture.needsUpdate = true;
  const originUniform = {
    value: new Vector3(),
  };
  const uniforms = {
    uBn: {
      value: boneTexture,
    },
    uO: originUniform,
  };
  const createCrowdMesh = (geometry, capacity) => {
    const instanceData = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    instanceData.setUsage(DynamicDrawUsage);
    geometry.setAttribute('iC', instanceData);
    const mesh = addMesh(geometry, catVertex, catFragment, uniforms, '', {
      refl: false,
    });
    mesh.userData.lastShadowCascade = 1;
    mesh.userData.on = false;
    return mesh;
  };
  const nearCatMesh = createCrowdMesh(createCatGeometry(toGeometry), MAX_CATS + 1);
  const farCatMesh = createCrowdMesh(createCatGeometry(toGeometry, 1), MAX_CATS + 1);
  const sparrowMesh = createCrowdMesh(createSparrowGeometry(toGeometry), MAX_SPARROWS);
  const cellSpots = new Map();
  const liveCats = new Map();
  const cellKey = (cellX, cellY) => cellX * 20011 + cellY;
  let purrCooldown = 0;
  let pendingCells = [];
  let refreshTimer = 0;
  const isAreaLoaded = (x, y, radius) => {
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        if (!isLoaded(tileIndexAt(x + i * radius, y + j * radius))) {
          return false;
        }
      }
    }
    return true;
  };
  const wallsAround = (x, y, radius) => {
    const walls = [];
    const seenCells = new Set();
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        const key = tileIndexAt(x + i * radius, y + j * radius);
        if (!seenCells.has(key)) {
          seenCells.add(key);
          for (const wall of wallsAt(key)) {
            if (
              Math.min(wall[0], wall[2]) < x + radius &&
              Math.max(wall[0], wall[2]) > x - radius &&
              Math.min(wall[1], wall[3]) < y + radius &&
              Math.max(wall[1], wall[3]) > y - radius
            ) {
              walls.push(wall);
            }
          }
        }
      }
    }
    return walls;
  };
  const rayDistance = (walls, x, y, angle, maxDistance) => {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    let nearest = maxDistance;
    for (const wall of walls) {
      const wallX = wall[2] - wall[0];
      const wallY = wall[3] - wall[1];
      const denominator = sin * wallY - cos * wallX;
      if (Math.abs(denominator) < 0.000001) {
        continue;
      }
      const offsetX = wall[0] - x;
      const offsetY = wall[1] - y;
      const distance = (offsetX * wallY - offsetY * wallX) / denominator;
      const along = (offsetX * cos - offsetY * sin) / denominator;
      if (distance > 0.05 && distance < nearest && along >= 0 && along <= 1) {
        nearest = distance;
      }
    }
    return nearest;
  };
  const roadClearance = (x, y) => {
    let best = 99;
    for (const road of roadsNear(x, y, 0)) {
      if (road.roadClass > 3) {
        continue;
      }
      const points = road.points;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        best = Math.min(best, vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y) - road.w / 2);
      }
    }
    return best;
  };
  const isFreeSpot = (x, y, radius = 0.35) => {
    const ground = groundHeight(x, y, 0.2);
    if (ground === null || ground > 0.4 || isInBuilding(x, y) || isInSolid(x, y)) {
      return false;
    }
    const tile = tiles.get(tileIndexAt(x, y));
    if (tile && tile.trees) {
      for (let i = 0; i < tile.trees.length; i += 4) {
        const dx = tile.originX + tile.trees[i] - x;
        const dy = tile.originY - tile.trees[i + 1] - y;
        if (dx * dx + dy * dy < (radius + 0.2) ** 2) {
          return false;
        }
      }
    }
    return true;
  };
  const isPathClear = (fromX, fromY, toX, toY) => {
    const pathLength = vectorLength(toX - fromX, toY - fromY);
    const steps = Math.ceil(pathLength / 0.6);
    for (let i = 1; i <= steps; i++) {
      if (!isFreeSpot(fromX + ((toX - fromX) * i) / steps, fromY + ((toY - fromY) * i) / steps)) {
        return false;
      }
    }
    return true;
  };
  function spawnSpot(cellX, cellY) {
    const random = (salt) => hash01(cellX * 73 + salt * 19, cellY * 131 - salt * 7);
    const minX = cellX * CAT_CELL_SIZE;
    const minY = cellY * CAT_CELL_SIZE;
    const centerX = minX + CAT_CELL_SIZE / 2;
    const centerY = minY + CAT_CELL_SIZE / 2;
    const walls = wallsAround(centerX, centerY, 58);
    const isInCell = (x, y) => x >= minX && x < minX + CAT_CELL_SIZE && y >= minY && y < minY + CAT_CELL_SIZE;
    const makeSpot = (x, y, z, yaw, kind) => ({
      x,
      y,
      z,
      yaw,
      kind,
      coat: [0, 0, 1, 1, 2, 2, 2, 3, 4, 5, 5][(random(9) * 11) | 0],
      seed: random(8),
      scale: 1.05 + 0.25 * random(7),
    });
    const countWallsAround = (x, y) => {
      let hits = 0;
      for (let i = 0; i < 12; i++) {
        if (rayDistance(walls, x, y, i * 0.5236, 56) < 55) {
          hits++;
        }
      }
      return hits;
    };
    const detail = details.get(tileIndexAt(centerX, centerY));
    const instances = detail.inst || {};
    const forEachInstance = (type, visit) => {
      const list = instances[type];
      if (list) {
        for (let i = 0; i < list.length; i += 8) {
          const x = detail.originX + list[i];
          const y = detail.originY - list[i + 2];
          if (isInCell(x, y)) {
            visit(x, y, list[i + 1], list[i + 3], i);
          }
        }
      }
    };
    const offsetPoint = (x, y, angle, sideways, forward) => [
      x + sideways * Math.cos(angle) + forward * Math.sin(angle),
      y - (-sideways * Math.sin(angle) + forward * Math.cos(angle)),
    ];
    const perches = [];
    forEachInstance('bench', (x, y, height, angle, i) => {
      if (hash01(i, cellX + cellY) < 0.3) {
        perches.push(() => {
          const point = offsetPoint(x, y, angle, (random(5) - 0.5) * 1.1, -0.02);
          return makeSpot(
            point[0],
            point[1],
            height + 0.455,
            angle + (random(6) - 0.5) * 1.2,
            random(4) < 0.5 ? 'loaf' : random(4) < 0.8 ? 'curl' : 'sit',
          );
        });
      }
    });
    forEachInstance('porch', (x, y, height, angle, i) => {
      const choice = hash01(i * 3, cellX - cellY);
      if (choice < 0.34) {
        perches.push(() => {
          const point =
            choice < 0.12
              ? offsetPoint(x, y, angle, (random(5) - 0.5) * 1.6, 1.1)
              : choice < 0.24
                ? offsetPoint(x, y, angle, -2.3 + (random(5) - 0.5), 1.6)
                : offsetPoint(x, y, angle, 0.55 + random(5) * 0.4, 1.45);
          return makeSpot(
            point[0],
            point[1],
            height + (choice < 0.12 ? 2.78 : choice < 0.24 ? 0.42 : 0.18),
            angle + (random(6) - 0.5) * 0.9,
            choice < 0.12 ? (random(4) < 0.5 ? 'loaf' : 'sit') : random(4) < 0.4 ? 'curl' : random(4) < 0.7 ? 'wash' : 'sit',
          );
        });
      }
    });
    if (detail.park && random(3) < 0.5) {
      for (let i = 0; i < detail.park.length; i += 4) {
        const x = detail.originX + detail.park[i];
        const y = detail.originY - detail.park[i + 1];
        if (!isInCell(x, y) || hash01(i, 7) > 0.18) {
          continue;
        }
        const carCode = detail.park[i + 3];
        const carAngle = detail.park[i + 2];
        const carVariant = ((carCode % 1) * 37.3) % 1;
        if (carVariant > 0.93) {
          continue;
        }
        const carTop = carVariant < 0.4 ? [0.86, 1.2] : carVariant < 0.72 ? [1.045, 1.25] : [0.86, 1.05];
        perches.push(() => {
          const point = offsetPoint(x, y, carAngle, (random(5) - 0.5) * 0.6, carTop[1]);
          return makeSpot(
            point[0],
            point[1],
            (carCode >= 1 ? 0.17 : 0.03) + carTop[0],
            carAngle + (random(6) - 0.5) * 2.4,
            random(4) < 0.6 ? 'loaf' : 'curl',
          );
        });
        break;
      }
    }
    if (perches.length && random(2) < 0.75) {
      return perches[(random(1) * perches.length) | 0]();
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      const x = minX + random(20 + attempt) * CAT_CELL_SIZE;
      const y = minY + random(30 + attempt) * CAT_CELL_SIZE;
      if (isInBuilding(x, y)) {
        continue;
      }
      let bestDistance = 16;
      let bestWall = null;
      for (const wall of walls) {
        const wallX = wall[2] - wall[0];
        const wallY = wall[3] - wall[1];
        const lengthSq = wallX * wallX + wallY * wallY;
        const t = clamp(((x - wall[0]) * wallX + (y - wall[1]) * wallY) / (lengthSq + 1e-9), 0, 1);
        const nearX = wall[0] + wallX * t;
        const nearY = wall[1] + wallY * t;
        const distance = vectorLength(x - nearX, y - nearY);
        if (distance < bestDistance && lengthSq > 9) {
          bestDistance = distance;
          bestWall = [nearX, nearY, wallX / Math.sqrt(lengthSq), wallY / Math.sqrt(lengthSq)];
        }
      }
      if (!bestWall) {
        continue;
      }
      const normalX = (x - bestWall[0]) / bestDistance;
      const normalY = (y - bestWall[1]) / bestDistance;
      const catX = bestWall[0] + normalX * 0.55;
      const catY = bestWall[1] + normalY * 0.55;
      if (bestDistance < 0.8 || !isFreeSpot(catX, catY)) {
        continue;
      }
      const roadGap = roadClearance(catX, catY);
      const wallHits = countWallsAround(bestWall[0] + normalX * 3, bestWall[1] + normalY * 3);
      const isCourtyard = wallHits >= (roadGap < 30 ? 7 : 5) && roadGap > 5;
      if (random(40 + attempt) > (isCourtyard ? 0.85 : roadGap > 4 ? 0.2 : 0.06)) {
        continue;
      }
      const outward = Math.atan2(normalX, -normalY);
      const moodRoll = random(50 + attempt);
      const spot = makeSpot(
        catX,
        catY,
        0.15,
        outward + (random(6) - 0.5) * 1.3,
        moodRoll < 0.27 ? 'sit' : moodRoll < 0.42 ? 'curl' : moodRoll < 0.55 ? 'wash' : moodRoll < 0.8 ? 'walk' : 'hunt',
      );
      if (spot.kind == 'walk') {
        const walkHalf = 4 + random(60) * 6;
        const ahead = [catX + bestWall[2] * walkHalf, catY + bestWall[3] * walkHalf];
        const behind = [catX - bestWall[2] * walkHalf, catY - bestWall[3] * walkHalf];
        const destination = isPathClear(catX, catY, ...ahead) ? ahead : isPathClear(catX, catY, ...behind) ? behind : 0;
        if (destination) {
          spot.to = destination;
        } else {
          spot.kind = 'sit';
        }
      }
      if (spot.kind == 'hunt') {
        const preyX = catX + normalX * 4.6;
        const preyY = catY + normalY * 4.6;
        if (isPathClear(catX, catY, preyX, preyY) && roadClearance(preyX, preyY) > 1.5) {
          spot.to = [preyX, preyY];
          spot.yaw = outward;
        } else {
          spot.kind = 'sit';
        }
      }
      return spot;
    }
    return 0;
  }
  function refreshCells() {
    const playerCellX = Math.floor(player.x / CAT_CELL_SIZE);
    const playerCellY = Math.floor(player.y / CAT_CELL_SIZE);
    const nearby = [];
    pendingCells = [];
    for (let j = -3; j < 4; j++) {
      for (let i = -3; i < 4; i++) {
        const cellX = playerCellX + i;
        const cellY = playerCellY + j;
        const key = cellKey(cellX, cellY);
        const distance = vectorLength((cellX + 0.5) * CAT_CELL_SIZE - player.x, (cellY + 0.5) * CAT_CELL_SIZE - player.y);
        if (distance > CAT_RADIUS + 15) {
          continue;
        }
        const spot = cellSpots.get(key);
        if (spot === undefined) {
          pendingCells.push([distance, cellX, cellY, key]);
        } else if (spot) {
          const live = liveCats.get(key);
          spot.playerDistance = vectorLength((live ? live.x : spot.x) - player.x, (live ? live.y : spot.y) - player.y);
          if (spot.playerDistance < CAT_RADIUS) {
            nearby.push([spot.playerDistance, key, spot]);
          }
        }
      }
    }
    pendingCells.sort((a, b) => b[0] - a[0]);
    nearby.sort((a, b) => a[0] - b[0]);
    const limit = [12, 14, 16][getQuality()];
    nearby.length = Math.min(nearby.length, limit);
    const keptKeys = new Set(nearby.map((entry) => entry[1]));
    for (const key of [...liveCats.keys()]) {
      if (!keptKeys.has(key) && key != 'roof') {
        liveCats.delete(key);
      }
    }
    for (const [, key, spot] of nearby) {
      if (!liveCats.has(key)) {
        liveCats.set(key, createLiveCat(spot));
      }
    }
    if (cellSpots.size > 900) {
      for (const key of [...cellSpots.keys()].slice(0, 300)) {
        if (!liveCats.has(key)) {
          cellSpots.delete(key);
        }
      }
    }
  }
  const createLiveCat = (spot) => ({
    spot,
    x: spot.x,
    y: spot.y,
    z: spot.z,
    yaw: spot.yaw,
    pose: [...catPoses[spot.kind == 'wash' ? 'sit' : spot.kind == 'walk' ? 'trot' : spot.kind == 'hunt' ? 'crouch' : spot.kind]],
    state: 'home',
    elapsed: spot.seed * 9,
    gaitPhase: 0,
    headYaw: 0,
    speed: 0,
  });
  const turnToward = (cat, heading, rate) => {
    const delta = Math.atan2(Math.sin(heading - cat.yaw), Math.cos(heading - cat.yaw));
    cat.yaw += delta * Math.min(1, rate);
    return Math.abs(delta);
  };
  const walkTo = (cat, x, y, speed, dt) => {
    const dx = x - cat.x;
    const dy = y - cat.y;
    const distance = vectorLength(dx, dy);
    if (distance < 0.06) {
      cat.speed = 0;
      return true;
    }
    const misalignment = turnToward(cat, Math.atan2(dx, -dy), dt * (speed > 2 ? 9 : 4));
    const step = Math.min(distance, speed * dt * (misalignment > 1 ? 0.15 : 1));
    cat.x += (dx / distance) * step;
    cat.y += (dy / distance) * step;
    cat.speed = speed;
    return false;
  };
  function updateCat(cat, dt, sparrowList) {
    const spot = cat.spot;
    const toPlayerX = player.x - cat.x;
    const toPlayerY = player.y - cat.y;
    const distance = vectorLength(toPlayerX, toPlayerY);
    const heightDiff = player.eyeHeight - 1.7 - cat.z;
    const isNoticing = distance < 9 && heightDiff < 4;
    cat.elapsed += dt;
    let targetPose = catPoses[spot.kind] || catPoses.sit;
    let poseRate = 5;
    cat.speed = 0;
    const isPerched = spot.z > 0.5;
    const kind = spot.kind;
    if (cat.state == 'home') {
      if (kind == 'walk') {
        const walkCycle = cat.elapsed % 26;
        const isReturning = walkCycle > 13;
        const goalX = isReturning ? spot.x : spot.to[0];
        const goalY = isReturning ? spot.y : spot.to[1];
        targetPose = catPoses.trot;
        if (walkCycle % 13 < 9) {
          if (walkTo(cat, goalX, goalY, 0.75, dt)) {
            targetPose = catPoses.sit;
          }
        } else {
          targetPose = catPoses.sit;
        }
      } else if (kind == 'wash') {
        const isWashing = cat.elapsed % 9 < 5.5;
        targetPose = isWashing ? catWashPose : catPoses.sit;
        if (isWashing) {
          cat.w = Math.sin(cat.elapsed * 7);
        }
      } else if (kind == 'hunt') {
        targetPose = catPoses.crouch;
        if (!cat.go && distance < 24 && distance > 2.2) {
          cat.go = 0.001;
        }
        if (cat.go) {
          const huntTime = (cat.go += dt);
          const creepToward = (t, rate) => {
            const along = Math.min(1, Math.max(0, t));
            cat.x += (spot.x + (spot.to[0] - spot.x) * along - cat.x) * Math.min(1, dt * rate);
            cat.y += (spot.y + (spot.to[1] - spot.y) * along - cat.y) * Math.min(1, dt * rate);
          };
          if (huntTime < 9) {
            const creepStep = Math.floor(huntTime / 2.2);
            const stepPhase = Math.min(1, huntTime / 2.2 - creepStep);
            creepToward((creepStep + Math.min(1, stepPhase * 1.7)) * 0.13, 8);
            cat.speed = stepPhase < 0.55 ? 0.3 : 0;
            cat.yaw = spot.yaw;
          } else if (huntTime < 10.4) {
            cat.wiggle = Math.sin(huntTime * 26) * 5;
          } else if (huntTime < 11) {
            const leap = (huntTime - 10.4) / 0.6;
            cat.z = spot.z + Math.sin(leap * 3.14) * 0.42;
            creepToward(0.55 + leap * 0.45, 30);
            targetPose = catPoses.trot;
            poseRate = 20;
            cat.wiggle = 0;
          } else {
            cat.z = spot.z;
            targetPose = huntTime < 13 ? catPoses.stand : huntTime < 16 ? catPoses.sit : huntTime % 8 < 5 ? catWashPose : catPoses.sit;
            cat.w = Math.sin(huntTime * 7);
          }
          if (distance > 60) {
            cat.go = 0;
            cat.x = spot.x;
            cat.y = spot.y;
          }
        }
        for (let i = 0; i < 3; i++) {
          const angle = hash01(spot.seed * 10000, i) * 6.28;
          const radius = 0.25 + i * 0.28;
          const x = spot.to[0] + Math.cos(angle) * radius;
          const y = spot.to[1] + Math.sin(angle) * radius;
          sparrowList.push([
            x,
            y,
            angle + cat.elapsed * 0.1 * (i - 1),
            cat.go > 10.55 + i * 0.07 || cat.scare ? ((cat.sparrowFlight = (cat.sparrowFlight || 0) + dt / 3), cat.sparrowFlight) : 0,
            cat.elapsed + i * 1.7,
            spot,
          ]);
        }
        if (!cat.go && distance < 3) {
          cat.scare = 1;
        }
      }
      if (!isPerched && distance < 2.1 && heightDiff < 2 && !cat.hasMetPlayer) {
        cat.hasMetPlayer = 1;
        if (spot.seed % 0.1 < 0.045 && kind != 'curl') {
          let escape = 0;
          for (let attempt = 0; attempt < 9 && !escape; attempt++) {
            const angle = Math.atan2(-toPlayerX, -toPlayerY) + (attempt % 2 ? 1 : -1) * Math.ceil(attempt / 2) * 0.5;
            const x = cat.x + Math.sin(angle) * 9;
            const y = cat.y + Math.cos(angle) * 9;
            if (isPathClear(cat.x, cat.y, x, y)) {
              escape = [x, y];
            }
          }
          if (escape) {
            cat.state = 'run';
            cat.to = escape;
          } else {
            cat.state = 'hi';
          }
        } else {
          cat.state = 'hi';
        }
      }
      if (isPerched && distance < 2.6 && purrCooldown <= 0 && heightDiff < 2.5 && getMode() != 'fly') {
        purr();
      }
    } else if (cat.state == 'run') {
      cat.scare = 1;
      targetPose = catPoses.trot;
      cat.z = 0.15;
      if (walkTo(cat, ...cat.to, 5.2, dt)) {
        cat.state = 'away';
        cat.at = cat.elapsed;
      }
    } else if (cat.state == 'away') {
      targetPose = catPoses.sit;
      turnToward(cat, Math.atan2(toPlayerX, -toPlayerY), dt * 2);
      if (distance > 26 || (distance < 1.8 && cat.elapsed - cat.at > 3)) {
        cat.hasMetPlayer = 0;
        cat.state = distance > 26 ? 'back' : 'home';
      }
    } else if (cat.state == 'back') {
      targetPose = catPoses.trot;
      if (walkTo(cat, spot.x, spot.y, 1, dt) || distance > 70) {
        cat.state = 'home';
        cat.x = spot.x;
        cat.y = spot.y;
        cat.yaw = spot.yaw;
        cat.scare = cat.go = cat.sparrowFlight = 0;
      }
    } else if (cat.state == 'hi') {
      targetPose = kind == 'curl' ? catPoses.curl : catPoses.hello;
      if (kind != 'curl') {
        turnToward(cat, Math.atan2(toPlayerX, -toPlayerY), dt * 2.2);
      }
      if (purrCooldown <= 0 && distance < 2.4 && getMode() != 'fly') {
        purr();
      }
      if (distance > 5) {
        cat.state = 'home';
        if (distance > 5) {
          cat.hasMetPlayer = 0;
        }
        cat.back = 1;
      }
    }
    if (cat.state == 'home' && kind != 'walk' && kind != 'hunt') {
      turnToward(cat, spot.yaw, dt * 2);
    }
    let headTurn = 0;
    if (isNoticing && cat.speed < 0.5 && cat.state != 'run') {
      headTurn = Math.atan2(toPlayerX, -toPlayerY) - cat.yaw;
      headTurn = clamp(Math.atan2(Math.sin(headTurn), Math.cos(headTurn)), -1.45, 1.45) / CAT_DEGREE;
    } else if (cat.speed < 0.1 && kind != 'curl') {
      headTurn = Math.sin(cat.elapsed * 0.37 + spot.seed * 20) * 26 * (Math.sin(cat.elapsed * 0.21) > 0 ? 1 : 0.2);
    }
    cat.headYaw += (headTurn - cat.headYaw) * Math.min(1, dt * 4);
    const pose = cat.pose;
    for (let i = 0; i < 21; i++) {
      pose[i] += (targetPose[i] - pose[i]) * Math.min(1, dt * poseRate);
    }
    const frame = pose.slice();
    const canTurnHead = kind == 'curl' && cat.state != 'run' ? 0 : 1;
    if (canTurnHead) {
      frame[4] += cat.headYaw * 0.25;
      frame[6] += cat.headYaw * 0.7;
    }
    if (isNoticing && canTurnHead && cat.speed < 0.5) {
      frame[5] += clamp(((heightDiff + 1.5) * 9) / Math.max(distance, 0.8), -10, 34);
    }
    if (targetPose == catWashPose) {
      frame[5] += cat.w * 9;
      frame[16] += cat.w * 16;
      frame[15] += cat.w * 8;
    }
    if (cat.speed > 0.05) {
      const isTrotting = cat.speed > 2;
      cat.gaitPhase += dt * (isTrotting ? 3.4 : 1.1 + cat.speed * 0.9);
      const stride = isTrotting ? 44 : targetPose == catPoses.crouch ? 15 : 22;
      const phase = cat.gaitPhase * 6.283;
      const swingLeg = (joint, offset) => {
        const wave = Math.sin(phase + offset);
        frame[joint] += wave * stride;
        frame[joint + 1] -= Math.max(0, Math.cos(phase + offset)) * stride * 1.3;
      };
      if (isTrotting) {
        swingLeg(13, 0);
        swingLeg(15, 0.5);
        swingLeg(17, 3.1);
        swingLeg(19, 3.5);
        frame[0] += Math.abs(Math.sin(phase)) * 0.05;
        frame[1] += Math.sin(phase) * 7;
      } else {
        swingLeg(13, 0);
        swingLeg(15, 3.14);
        swingLeg(17, 4.6);
        swingLeg(19, 1.5);
      }
    }
    if (cat.wiggle) {
      frame[4] += cat.wiggle;
      frame[2] += cat.wiggle;
    }
    frame[0] += Math.sin(cat.elapsed * (kind == 'curl' ? 1.5 : 2.2)) * 0.0018;
    frame[12] +=
      Math.sin(cat.elapsed * 1.7 + spot.seed * 9) * (kind == 'curl' ? 6 : 22) * Math.max(0, Math.sin(cat.elapsed * 0.43 + spot.seed * 30));
    if (targetPose == catPoses.hello) {
      frame[8] += Math.sin(cat.elapsed * 2) * 9;
      frame[12] += Math.sin(cat.elapsed * 2.6) * 20;
    }
    return frame;
  }
  function purr() {
    purrCooldown = 9;
    toast('Мур');
    sounds.purr();
  }
  const hideMeshes = () => {
    nearCatMesh.userData.on = farCatMesh.userData.on = sparrowMesh.userData.on = false;
  };
  return {
    live: liveCats,
    cells: cellSpots,
    catPoses,
    place: spawnSpot,
    step(dt) {
      purrCooldown -= dt;
      if (getMode() == 'sub' || player.eyeHeight > 70) {
        if (nearCatMesh.userData.on || farCatMesh.userData.on) {
          hideMeshes();
        }
        return;
      }
      if ((refreshTimer -= dt) < 0) {
        refreshTimer = 0.4;
        refreshCells();
      }
      if (pendingCells.length) {
        const [, cellX, cellY, key] = pendingCells[pendingCells.length - 1];
        const x = (cellX + 0.5) * CAT_CELL_SIZE;
        const y = (cellY + 0.5) * CAT_CELL_SIZE;
        if (!details.has(tileIndexAt(x, y)) || !tiles.has(tileIndexAt(x, y))) {
          pendingCells.pop();
        } else if (isAreaLoaded(x, y, 58)) {
          pendingCells.pop();
          cellSpots.set(key, spawnSpot(cellX, cellY));
        }
      }
      {
        const roofSpot = getRoofCatSpot();
        const roofCat = liveCats.get('roof');
        if (roofSpot) {
          if (!roofCat || roofCat.x != roofSpot[0] || roofCat.y != roofSpot[1]) {
            liveCats.set(
              'roof',
              createLiveCat({
                x: roofSpot[0],
                y: roofSpot[1],
                z: roofSpot[2] - 0.02,
                yaw: roofSpot[0] % 6,
                kind: 'sit',
                coat: [1, 0, 2, 4, 3, 5][Math.abs((roofSpot[0] + roofSpot[1]) | 0) % 6],
                seed: 0.4,
                scale: 1.2,
              }),
            );
          }
        } else if (roofCat) {
          liveCats.delete('roof');
        }
      }
      originUniform.value.set(Math.round(player.x / 50) * 50, 0, -Math.round(player.y / 50) * 50);
      const originX = originUniform.value.x;
      const originZ = originUniform.value.z;
      const sparrowList = [];
      let catCount = 0;
      let nearCount = 0;
      let farCount = 0;
      const nearData = nearCatMesh.geometry.attributes.iC;
      const farData = farCatMesh.geometry.attributes.iC;
      const sparrowData = sparrowMesh.geometry.attributes.iC;
      const nearRange = [12, 18, 28][getQuality()];
      for (const cat of liveCats.values()) {
        const pose = updateCat(cat, dt, sparrowList);
        const spot = cat.spot;
        const distance = vectorLength(cat.x - player.x, cat.y - player.y, Math.max(0, player.eyeHeight - 3));
        writeCatBones(pose, cat.x - originX, cat.z, -cat.y - originZ, cat.yaw, spot.scale, boneData, catCount * CAT_BONE_COUNT);
        if (distance < nearRange) {
          nearData.setXYZ(
            nearCount++,
            catCount * CAT_BONE_COUNT,
            spot.coat + (catNumber ? catNumber(cat, cat.x, cat.y, cat.z) * 16 : 0),
            spot.seed,
          );
        } else {
          farData.setXYZ(farCount++, catCount * CAT_BONE_COUNT, spot.coat, spot.seed);
        }
        catCount++;
      }
      let sparrowCount = 0;
      for (const [x, y, heading, flight, time, hunterSpot] of sparrowList) {
        if (sparrowCount >= MAX_SPARROWS || flight > 1.6) {
          continue;
        }
        const row = (MAX_CATS + 1) * CAT_BONE_COUNT + sparrowCount * 4;
        const lift = flight ? flight * flight * 14 + flight * 3 : 0;
        const flown = flight ? flight * 9 : 0;
        const direction = hunterSpot.yaw + (flight ? Math.sin(time * 3) * 0.4 : 0);
        const peck = !flight && time % 3 < 1.2 ? Math.abs(Math.sin(time * 9)) * 70 : 0;
        const bones = catBoneMatrices;
        bones[0]
          .makeTranslation(x - originX + Math.sin(direction) * flown, 0.15 + lift, -y - originZ + Math.cos(direction) * flown)
          .multiply(catRotation.makeRotationFromEuler(catEuler.set(flight ? -0.5 : peck * 0.012, flight ? direction : heading, 0, 'YXZ')))
          .multiply(catMatrixA.makeScale(1.05, 1.05, 1.05));
        rotateAroundPivot(bones[1].copy(bones[0]), sparrowPivots[1], peck, 0, 0);
        const flap = flight ? Math.sin(time * 34) * 62 : 0;
        for (const side of [1, -1]) {
          rotateAroundPivot(bones[side > 0 ? 2 : 3].copy(bones[0]), sparrowPivots[side > 0 ? 2 : 3], 0, 0, side * flap);
          if (!flight) {
            bones[side > 0 ? 2 : 3].multiply(catMatrixA.makeScale(0.42, 1, 1));
          }
        }
        for (let bone = 0; bone < 4; bone++) {
          boneData.set(bones[bone].elements, (row + bone) * 16);
        }
        sparrowData.setXYZ(sparrowCount++, row, 10, hunterSpot.seed);
      }
      for (const [mesh, count, attribute] of [
        [nearCatMesh, nearCount, nearData],
        [farCatMesh, farCount, farData],
        [sparrowMesh, sparrowCount, sparrowData],
      ]) {
        mesh.userData.on = count > 0;
        mesh.geometry.instanceCount = count;
        attribute.needsUpdate = true;
      }
      if (catCount || sparrowCount) {
        boneTexture.needsUpdate = true;
      }
    },
  };
}
