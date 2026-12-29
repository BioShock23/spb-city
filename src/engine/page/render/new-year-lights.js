import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  OneFactor,
  Points,
  Vector3,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { hash01 } from '../../shared/city/grid.js';
import { MeshBuilder } from '../../shared/geometry/mesh-builder.js';

const {
  sin: garlandSin,
  cos: garlandCos,
  PI: GARLAND_PI,
  hypot: garlandHypot,
  abs: garlandAbs,
  max: garlandMax,
  min: garlandMin,
  floor: garlandFloor,
  atan2: garlandAtan2,
} = Math;

const GARLAND_TAU = GARLAND_PI * 2;

const treeGarlandVertex = `in vec3 aP;in vec4 aL;uniform mat4 uVP;uniform vec2 uRes;uniform float uOn;out vec3 vC;
#ifdef TR
in vec4 iT;in vec2 iH;
#endif
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uOn<.02)return;vec3 p=aP;float ph=aL.y,k=floor(aL.x*255.+.5);
#ifdef TR
 float ca=cos(iT.w),sa=sin(iT.w);{float g=dot(iT.xz,vec2(.86,-.51)),e=dot(iT.xz,vec2(-.51,-.86)),h=p.y*.1,s=iH.y,l=iH.x*.1,w=.86+.3*fract(s*5.13);g=.3+.75*clamp(.62*sin(g*.052-uTime*.46+sin(e*.021+uTime*.11)*1.7)+.55*sin(g*.021-uTime*.173+e*.013+1.3)+.05,0.,1.);p.xz+=vec2(.82,-.48)*(g*.16+.07*sin(uTime*1.3+s*20.))*h*h;p*=vec3(l*w,l,l*w*(.92+.16*fract(s*9.7)));} /* \u0440\u043E\u0441\u0442, \u043F\u043E\u0432\u043E\u0440\u043E\u0442, \u043D\u0430\u043A\u043B\u043E\u043D \u0438 \u0432\u0435\u0442\u0435\u0440 \u2014 \u0442\u0435 \u0436\u0435, \u0447\u0442\u043E \u0432 TR_V */
 p=vec3(p.x*ca+p.z*sa,p.y,p.z*ca-p.x*sa);p.xz+=(vec2(fract(iH.y*71.3),fract(iH.y*37.9))-.5)*.09*p.y;p+=iT.xyz;ph=fract(ph+iT.w);k=fract(iT.w*3.7)<.62?0.:fract(iT.w*3.7)<.85?1.:2.;
#endif
 vec3 v=p-uCam;float d=length(v);if(d>9000.)return;vec3 c=k<.5?vec3(1.,.66,.32):k<1.5?vec3(.78,.88,1.):k<2.5?vec3(.1,.32,1.):k<3.5?vec3(1.,.06,.05):k<4.5?vec3(1.,.5,.08):k<5.5?vec3(.1,1.,.3):k<6.5?vec3(.1,.85,.95):vec3(1.,.25,.6);
 float m=floor(aL.z*255.+.5),t=uTime,b=m<.5?.92+.08*sin(t*2.+ph*40.):m<1.5?.3+.9*pow(.5+.5*cos((ph-t*.22)*6.283),4.):m<2.5?.35+.9*step(.55,fract(ph*7.+t*.5)):.25+1.1*smoothstep(.0,.25,fract(ph+t*.35))*smoothstep(1.,.35,fract(ph+t*.35));
 float R=.05+.11*aL.w,px=uRes.y*R/d*1.7,mn=max(uRes.y/900.,.8)*1.7;vec4 q=uVP*vec4(p,1);gl_Position=q;gl_Position.z-=.0003*min(1.,30./d);gl_PointSize=clamp(px,mn,26.);
 vC=c*b*uOn*5.*min(1.,pow(px/mn,.9))*exp(-d*uFog*.5);}`;

const treeGarlandFragment =
  'in vec3 vC;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);O=vec4(vC*(a*a*1.1+smoothstep(.45,.25,d)*.7),1);}';

const garlandZones = [
  [-430, -330, 330],
  [840, -215, 120],
  [-470, -640, 170],
  [-900, -640, 130],
  [-1200, -790, 150],
  [1390, -320, 130],
  [1230, -700, 130],
  [-420, 500, 150],
  [590, -450, 120],
  [2567, -904, 120],
  [330, 60, 60],
  [570, -60, 75],
];

const nevskyLineY = (x) => -416 - 0.2509 * (x - 581);

const isInGarlandZone = (x, y) =>
  (x > -250 && x < 2560 && garlandAbs(y - nevskyLineY(x)) < 42) ||
  garlandZones.some((zone) => (x - zone[0]) ** 2 + (y - zone[1]) ** 2 < zone[2] ** 2);

/** новогоднее убранство: перетяжки на Невском, ёлки, шатры, гирлянды деревьев */
export function createNewYearLights({
  city,
  createMaterial: createShader,
  scene,
  add: addStaticMesh,
  sharedUniforms,
  isInsideBuilding: isInBuilding,
  inSol: isInSolid,
  free: findFreeSpot,
  shaderSources,
  makeUniform: uniformOf,
  getTreeField: getTreeModels,
}) {
  const positions = [];
  const attributes = [];
  const originUniforms = {
    uO: uniformOf(new Vector3()),
    uMat: uniformOf(new Matrix4()),
    uS: uniformOf(1),
  };
  const brightness = uniformOf(0);
  const additiveBlend = {
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  };
  let builder = new MeshBuilder();
  let buildJob = null;
  let isReady = false;
  let decorPoints = null;
  const treePoints = [];
  let decorMesh = null;
  let lastCenter = [1000000000, 0, -1];
  let originX = 0;
  let originY = 0;
  let originCos = 1;
  let originSin = 0;
  const setOrigin = (x, y, angle) => {
    originX = x;
    originY = y;
    originCos = garlandCos(angle);
    originSin = garlandSin(angle);
    builder.at(x, y, (angle * 180) / GARLAND_PI);
  };
  const addBulb = (localX, height, localZ, color = 0, phase = 0, mode = 0, size = 0.5) => {
    positions.push(originX + localX * originCos + localZ * originSin, height, -originY - localX * originSin + localZ * originCos);
    attributes.push(color, (phase - garlandFloor(phase)) * 255, mode, size * 255);
  };
  const addBulbLine = (path, color = 0, options = {}) => {
    const spacing = options.bulbSpacing || 0.34;
    let walked = 0;
    let nextBulb = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const segmentLength = garlandHypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      for (; nextBulb < walked + segmentLength;) {
        const t = (nextBulb - walked) / segmentLength;
        addBulb(
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t,
          from[2] + (to[2] - from[2]) * t,
          typeof color == 'function' ? color(nextBulb) : color,
          (options.phase || 0) + nextBulb * (options.phasePerMeter ?? 0.05),
          options.mode || 0,
          options.w ?? 0.4,
        );
        nextBulb += spacing;
      }
      walked += segmentLength;
    }
  };
  const addWire = (path, radius = 0.018) => {
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const dx = to[0] - from[0];
      const dz = to[2] - from[2];
      const flatLength = garlandHypot(dx, dz) || 1;
      const edges = [
        [0, 1, 0],
        [(-dz / flatLength) * 0.87, -0.5, (dx / flatLength) * 0.87],
        [(dz / flatLength) * 0.87, -0.5, (-dx / flatLength) * 0.87],
      ].map((offset) =>
        [from, to].map((point) =>
          builder.addVertex(
            point[0] + offset[0] * radius,
            point[1] + offset[1] * radius,
            point[2] + offset[2] * radius,
            ...offset,
            23,
            [40, 42, 46],
            0,
            0,
          ),
        ),
      );
      for (let k = 0; k < 3; k++) {
        const edge = edges[k];
        const nextEdge = edges[(k + 1) % 3];
        builder.addQuad(edge[0], nextEdge[0], nextEdge[1], edge[1]);
      }
    }
  };
  const sagLine = (from, to, sag, segments = 10) =>
    [...Array(segments + 1)].map((unused, i) => {
      const t = i / segments;
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
    });
  const addStar = (x, y, z, radius, rays, color, options = {}) => {
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * GARLAND_TAU + GARLAND_PI / 2;
      const rayLength = i % 2 ? radius * 0.45 : radius;
      addBulbLine(
        [
          [x, y, z],
          [x, y + garlandSin(angle) * rayLength, z + garlandCos(angle) * rayLength],
        ],
        color,
        {
          bulbSpacing: radius * 0.11,
          phasePerMeter: 0.6 / radius,
          mode: 3,
          ...options,
        },
      );
    }
  };
  const nevskyMotifs = [
    (height) => {
      for (const side of [1, -1]) {
        addBulbLine(
          [
            [0, height, side * 10.5],
            [0, height, side * 6.6],
            [0, height + 4.6, side * 2.5],
          ],
          4,
          {
            mode: 1,
            phasePerMeter: 0.045,
          },
        );
        addBulbLine(
          [
            [0, height - 0.75, side * 10.5],
            [0, height - 0.75, side * 6.2],
            [0, height + 3.7, side * 2.2],
          ],
          0,
        );
        const outline = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const spread = t < 0.45 ? 10.5 - (t / 0.45) * 3.9 : 6.6 - ((t - 0.45) / 0.55) * 4.1;
          const rise = t < 0.45 ? 0 : ((t - 0.45) / 0.55) * 4.6;
          outline.push([0, height + rise - (i % 2 ? 0.75 : 0), side * spread]);
        }
        addBulbLine(outline, 0, {
          bulbSpacing: 0.42,
        });
        addBulbLine(
          [
            [0, height + 0.05, side * 8.8],
            [0, height + 2.2, side * 8.8],
          ],
          0,
        );
        addStar(0, height + 2.6, side * 8.8, 0.5, 6, 1);
      }
      addStar(0, height + 5.4, 0, 1.35, 16, 1);
      for (let row = 0; row < 2; row++) {
        addBulbLine(
          [...Array(41)].map((unused, i) => [
            0,
            height - 1.5 - row * 0.55 + 0.2 * garlandSin(i * 0.9 + row * 2),
            ((i / 40) * 2 - 1) * (9.5 - row * 1.6),
          ]),
          row ? 2 : 6,
          {
            mode: 1,
            phasePerMeter: 0.09,
          },
        );
      }
    },
    (height) => {
      addBulbLine(
        [
          [0, height + 1.2, -4],
          [0, height + 0.2, -3.1],
          [0, height, -1.5],
          [0, height, 1.8],
          [0, height + 0.5, 3.2],
          [0, height + 1.5, 4.4],
        ],
        4,
        {
          bulbSpacing: 0.22,
        },
      );
      addBulbLine(
        [
          [0, height + 1.2, -4],
          [0, height + 0.95, 0],
          [0, height + 1.5, 4.4],
        ],
        4,
        {
          bulbSpacing: 0.22,
        },
      );
      for (const [mastZ, mastHeight] of [
        [-2.2, 4.6],
        [0.2, 5.6],
        [2.3, 4.3],
      ]) {
        addBulbLine(
          [
            [0, height + 1, mastZ],
            [0, height + mastHeight, mastZ],
          ],
          0,
          {
            bulbSpacing: 0.3,
          },
        );
        for (const [level, widthFactor] of [
          [0.42, 1],
          [0.68, 0.78],
          [0.9, 0.5],
        ]) {
          const yardY = height + 1 + (mastHeight - 1) * level;
          const halfYard = 1.05 * widthFactor;
          addBulbLine(
            [
              [0, yardY, mastZ - halfYard],
              [0, yardY + 0.05, mastZ + halfYard],
            ],
            1,
            {
              bulbSpacing: 0.2,
            },
          );
          addBulbLine(
            [
              [0, yardY, mastZ - halfYard],
              [0, yardY - 0.45, mastZ - halfYard - 0.3],
              [0, yardY - 1 * widthFactor, mastZ - halfYard],
            ],
            1,
            {
              bulbSpacing: 0.2,
            },
          );
          addBulbLine(
            [
              [0, yardY, mastZ + halfYard],
              [0, yardY - 0.45, mastZ + halfYard - 0.3],
              [0, yardY - 1 * widthFactor, mastZ + halfYard],
            ],
            1,
            {
              bulbSpacing: 0.2,
            },
          );
        }
        addBulbLine(
          [
            [0, height + mastHeight, mastZ],
            [0, height + mastHeight + 0.25, mastZ - 0.9],
          ],
          3,
          {
            bulbSpacing: 0.16,
          },
        );
      }
      for (let row = 0; row < 3; row++) {
        addBulbLine(
          [...Array(37)].map((unused, i) => [
            0,
            height - 0.45 - row * 0.45 + 0.17 * garlandSin(i * 1.05 + row * 1.7),
            ((i / 36) * 2 - 1) * (8.5 - row * 1.5),
          ]),
          row == 1 ? 6 : 2,
          {
            mode: 1,
            phasePerMeter: 0.1,
          },
        );
      }
      for (const side of [1, -1]) {
        addStar(0, height + 2.6, side * 7.6, 0.9, 12, 1);
        addStar(0, height + 1, side * 9.8, 0.55, 8, 0);
      }
    },
    (height) => {
      addBulbLine(
        [
          [0, height, -0.9],
          [0, height + 1.6, -0.8],
          [0, height + 2, -0.35],
          [0, height + 6.4, 0],
          [0, height + 2, 0.35],
          [0, height + 1.6, 0.8],
          [0, height, 0.9],
        ],
        4,
        {
          bulbSpacing: 0.2,
          mode: 1,
          phasePerMeter: 0.12,
        },
      );
      addBulbLine(
        [
          [0, height, -0.9],
          [0, height, 0.9],
        ],
        4,
        {
          bulbSpacing: 0.2,
        },
      );
      addBulbLine(
        [
          [0, height + 1.6, -0.8],
          [0, height + 1.6, 0.8],
        ],
        4,
        {
          bulbSpacing: 0.2,
        },
      );
      for (const side of [1, -1]) {
        for (const [alongZ, offsetY, radius] of [
          [3.6, 2.1, 1.7],
          [7.4, 1.2, 1.15],
          [10.2, 0.6, 0.75],
        ]) {
          for (let ray = 0; ray < 6; ray++) {
            const angle = (ray / 6) * GARLAND_TAU + GARLAND_PI / 6;
            const rayPoint = (distance, angleShift) => [
              0,
              height + offsetY + garlandSin(angle + angleShift) * distance,
              side * alongZ + garlandCos(angle + angleShift) * distance,
            ];
            addBulbLine([rayPoint(0.1, 0), rayPoint(radius, 0)], 1, {
              bulbSpacing: 0.2,
              mode: 3,
              phasePerMeter: 0.5 / radius,
            });
            addBulbLine([rayPoint(radius * 0.95, 0.32), rayPoint(radius * 0.62, 0), rayPoint(radius * 0.95, -0.32)], 2, {
              bulbSpacing: 0.2,
            });
          }
        }
      }
    },
  ];
  const distanceToWall = (x, y, directionX, directionY, maxDistance) => {
    for (let distance = 5; distance < maxDistance; distance += 0.75) {
      if (
        isInBuilding(x + directionX * distance, y + directionY * distance) ||
        isInSolid(x + directionX * distance, y + directionY * distance)
      ) {
        return distance;
      }
    }
    return 0;
  };
  function* buildDecorations() {
    const wallSide = (x, y, directionX, directionY) => {
      const hit = distanceToWall(x, y, directionX, directionY, 36);
      return hit > 8 ? [hit, 0] : [0, 1];
    };
    const nevskyNameId = city.names.indexOf('Невский проспект') + 1;
    const spans = [];
    let spanIndex = 0;
    for (const road of city.roads) {
      if (road.nameIndex != nevskyNameId || road.isBridge || road.roadClass > 4 || road.w < 11) {
        continue;
      }
      const points = road.points;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const segmentLength = garlandHypot(dx, dy);
        for (let walked = 3; walked < segmentLength; walked += 6) {
          const x = points[i] + (dx * walked) / segmentLength;
          const y = points[i + 1] + (dy * walked) / segmentLength;
          if (!(x < 240 || x > 2480 || spans.some((span) => garlandHypot(span[0] - x, span[1] - y) < 58))) {
            spans.push([x, y, dx / segmentLength, dy / segmentLength]);
          }
        }
      }
    }
    for (const [x, y, directionX, directionY] of spans) {
      yield;
      const normalX = -directionY;
      const normalY = directionX;
      const leftSide = wallSide(x, y, normalX, normalY);
      const rightSide = wallSide(x, y, -normalX, -normalY);
      if (leftSide[1] && rightSide[1]) {
        continue;
      }
      if (leftSide[1]) {
        leftSide[0] = garlandMax(16, 37 - rightSide[0]);
      }
      if (rightSide[1]) {
        rightSide[0] = garlandMax(16, 37 - leftSide[0]);
      }
      const [leftWidth, isLeftOpen] = leftSide;
      const [rightWidth, isRightOpen] = rightSide;
      const centerShift = (leftWidth - rightWidth) / 2;
      const halfSpan = (leftWidth + rightWidth) / 2;
      const motifHeight = 10.2;
      setOrigin(x + normalX * centerShift, y + normalY * centerShift, garlandAtan2(directionY, directionX));
      for (const [needsPole, side] of [
        [isLeftOpen, -1],
        [isRightOpen, 1],
      ]) {
        if (needsPole) {
          builder.bar(0, 0, side * halfSpan, 0, motifHeight + 7.6, side * halfSpan, 0.13, 23, [52, 55, 60]);
          builder.round(0, side * halfSpan, 0.25);
        }
      }
      const drawMotif = nevskyMotifs[spanIndex % 3];
      drawMotif(motifHeight);
      const topCable = [
        [0, motifHeight + 7.2, -halfSpan],
        [0, motifHeight + 6.1, 0],
        [0, motifHeight + 7.2, halfSpan],
      ];
      const bottomCable = [
        [0, motifHeight - 0.3, -halfSpan],
        [0, motifHeight - 0.3, halfSpan],
      ];
      addWire(sagLine(topCable[0], topCable[2], 0.9, 8));
      for (const side of [1, -1]) {
        const guyLine = sagLine([0, motifHeight + 7, side * halfSpan], [0, motifHeight + 1.2, side * 10.6], 0.8, 8);
        addWire(guyLine);
        addBulbLine(guyLine, 0, {
          bulbSpacing: 0.45,
          mode: 2,
        });
        for (let i = 0; i < 7; i++) {
          const t = (i + 0.5) / 7;
          const z = side * (halfSpan + (10.6 - halfSpan) * t);
          const y = motifHeight + 7 - 5.8 * t - 3.2 * t * (1 - t);
          addBulbLine(
            [
              [0, y, z],
              [0, y - 1.3 - 1.1 * hash01(spanIndex, i), z],
            ],
            1,
            {
              bulbSpacing: 0.26,
              mode: 3,
              phase: hash01(spanIndex, i + 9),
              phasePerMeter: -0.25,
            },
          );
        }
      }
      addWire(bottomCable, 0.012);
      spanIndex++;
    }
    for (const streetName of [
      'Малая Конюшенная улица',
      'улица Рубинштейна',
      'Большая Конюшенная улица',
      'Думская улица',
      'Караванная улица',
    ]) {
      const nameId = city.names.indexOf(streetName) + 1;
      let strandCounter = 0;
      for (const road of city.roads) {
        if (road.nameIndex != nameId || road.isBridge || (road.roadClass > 4 && !/Малая/.test(streetName))) {
          continue;
        }
        const points = road.points;
        for (let i = 0; i < points.length - 2; i += 2) {
          const dx = points[i + 2] - points[i];
          const dy = points[i + 3] - points[i + 1];
          const segmentLength = garlandHypot(dx, dy);
          if (!(segmentLength < 9)) {
            for (let walked = 4; walked < segmentLength - 3; walked += 11) {
              if (!(strandCounter++ & 3)) {
                yield;
              }
              const x = points[i] + (dx * walked) / segmentLength;
              const y = points[i + 1] + (dy * walked) / segmentLength;
              const directionX = dx / segmentLength;
              const directionY = dy / segmentLength;
              const leftDistance = distanceToWall(x, y, -directionY, directionX, 17);
              const rightDistance = distanceToWall(x, y, directionY, -directionX, 17);
              if (!leftDistance || !rightDistance) {
                continue;
              }
              setOrigin(x, y, garlandAtan2(directionY, directionX));
              const height = 8.4 + 0.5 * (strandCounter & 1);
              const strand = sagLine([-3, height, -leftDistance], [3, height, rightDistance], 0.9, 8);
              const crossStrand = sagLine([3, height + 0.2, -leftDistance], [-3, height + 0.2, rightDistance], 0.7, 8);
              addWire(strand, 0.012);
              addBulbLine(strand, 0, {
                bulbSpacing: 0.5,
                mode: 0,
                w: 0.7,
              });
              if (strandCounter % 3 == 0) {
                addWire(crossStrand, 0.012);
                addBulbLine(crossStrand, /Рубин|Думск/.test(streetName) ? (walked) => [7, 6, 4, 0][(walked / 2) & 3] : 1, {
                  bulbSpacing: 0.55,
                  mode: 2,
                });
              }
            }
          }
        }
      }
    }
    {
      setOrigin(-20.5, -24.3, 0);
      const tentRadius = 21;
      const poleCount = 20;
      for (let i = 0; i < poleCount; i++) {
        const angle = ((i + 0.5) / poleCount) * GARLAND_TAU;
        const x = garlandCos(angle) * tentRadius;
        const z = garlandSin(angle) * tentRadius;
        builder.bar(x, 0, z, x, 4.6, z, 0.09, 23, [60, 62, 68]);
        builder.ball(x, 4.7, z, 0.2, 0.2, 0.2, 11, [230, 180, 80], 8);
        const rayStrand = sagLine([x, 4.6, z], [garlandCos(angle) * 0.6, 23.2, garlandSin(angle) * 0.6], 2.6, 12);
        addWire(rayStrand, 0.012);
        addBulbLine(rayStrand, i % 5 == 0 ? 4 : 0, {
          bulbSpacing: 0.42,
          mode: 1,
          phasePerMeter: -0.028,
          phase: (i % 2) * 0.5,
          w: 0.6,
        });
        const nextAngle = ((i + 1.5) / poleCount) * GARLAND_TAU;
        const swag = sagLine([x, 4.6, z], [garlandCos(nextAngle) * tentRadius, 4.6, garlandSin(nextAngle) * tentRadius], 0.7, 6);
        if (i % 5 != 2) {
          addWire(swag, 0.012);
          addBulbLine(swag, 1, {
            bulbSpacing: 0.36,
            mode: 2,
          });
        }
      }
      for (let i = 0; i < 3; i++) {
        addBulbLine(
          [...Array(241)].map((unused, i2) => {
            const t = i2 / 240;
            const angle = t * GARLAND_TAU * 5 + (i * GARLAND_TAU) / 3;
            const radius = 6.45 * (1 - (1.9 + t * 20.4 - 1.6) / 22.5) + 0.15;
            return [garlandCos(angle) * radius, 1.9 + t * 20.4, garlandSin(angle) * radius];
          }),
          [0, 4, 1][i],
          {
            bulbSpacing: 0.27,
            mode: i == 1 ? 1 : 0,
            phasePerMeter: 0.02,
            w: 0.55,
          },
        );
      }
      yield;
      const fromX = -118;
      const fromY = -88;
      const toX = -46;
      const toY = -41;
      const tunnelLength = garlandHypot(toX - fromX, toY - fromY);
      const archCount = 18;
      const tunnelAngle = garlandAtan2(toY - fromY, toX - fromX);
      setOrigin(fromX, fromY, tunnelAngle);
      for (let i = 0; i < archCount; i++) {
        const along = (i * tunnelLength) / (archCount - 1);
        const halfWidth = 3.4;
        const archHeight = 5.6;
        const arch = [];
        for (let k = 0; k <= 18; k++) {
          const angle = (k / 18) * GARLAND_PI;
          arch.push([
            along,
            garlandMax(0, garlandSin(angle)) * (archHeight - 2.2) + (k && k < 18 ? 2.2 : 0),
            -garlandCos(angle) * halfWidth,
          ]);
        }
        addWire(
          arch.map((point) => [point[0], point[1] - 0.07, point[2] * 0.982]),
          0.03,
        );
        const color = i < 6 ? 2 : i < 12 ? 6 : 0;
        addBulbLine(arch, color, {
          bulbSpacing: 0.3,
          mode: 1,
          phasePerMeter: 0,
          phase: (i / archCount) * 2,
          w: 0.6,
        });
        if (i < archCount - 1) {
          for (const joint of [4, 9, 14]) {
            addBulbLine([arch[joint], [arch[joint][0] + tunnelLength / (archCount - 1), arch[joint][1], arch[joint][2]]], color, {
              bulbSpacing: 0.5,
              mode: 1,
              phasePerMeter: (1 / tunnelLength) * 2,
              phase: (i / archCount) * 2,
              w: 0.35,
            });
          }
        }
      }
    }
    yield;
    const buildFirTree = (treeHeight) => {
      const greens = [
        [24, 66, 40],
        [30, 80, 48],
      ];
      builder.lathe(
        0,
        0,
        0,
        [
          [0.28, 0],
          [0.22, 1.2],
        ],
        23,
        [70, 50, 34],
        {
          segments: 8,
        },
      );
      for (let tier = 0; tier < 7; tier++) {
        const tierY = 0.9 + (tier * (treeHeight - 1.6)) / 7;
        const tierRadius = treeHeight * 0.27 * (1 - (tierY - 0.9) / (treeHeight - 0.4));
        builder.lathe(
          0,
          tierY,
          0,
          [
            [tierRadius, 0],
            [tierRadius * 0.62, ((treeHeight - 1.6) / 7) * 0.75],
            [tierRadius * 0.2, ((treeHeight - 1.6) / 7) * 1.55],
          ],
          15,
          greens[tier % 2],
          {
            segments: 14,
            flat: 1,
          },
        );
      }
      const bulbCount = (treeHeight * 28) | 0;
      for (let i = 0; i < bulbCount; i++) {
        const t = i / bulbCount;
        const y = 1 + t * (treeHeight - 1.7);
        const radius = treeHeight * 0.275 * (1 - (y - 0.9) / (treeHeight - 0.4)) + 0.12;
        const angle = i * 2.39996;
        addBulb(
          garlandCos(angle) * radius,
          y,
          garlandSin(angle) * radius,
          i % 7 == 0 ? 3 : i % 5 == 0 ? 2 : i % 3 ? 0 : 4,
          t * 3,
          i % 4 ? 0 : 2,
          0.6,
        );
      }
      addStar(0, treeHeight - 0.3, 0, 0.8, 10, 1, {
        bulbSpacing: 0.13,
      });
      builder.round(0, 0, treeHeight * 0.27);
    };
    for (const [x, y, treeHeight] of [
      [-450, -655, 13],
      [585, -452, 11],
      [1235, -690, 12],
      [-425, 470, 13],
      [2590, -885, 11],
      [1000, -560, 9],
      [120, 1180, 11],
      [-1990, -1750, 10],
      [2880, 1210, 11],
      [250, -9860, 14],
    ]) {
      yield;
      const spot = findFreeSpot(x, y, treeHeight * 0.3 + 1.5);
      if (spot) {
        setOrigin(...spot, 0);
        buildFirTree(treeHeight);
      }
    }
    const sculptureBuilders = [
      () => {
        setOrigin(originX, originY, 0.6);
        addBulbLine(
          [
            [-6, 1.6, 0],
            [-5, 0.5, 0],
            [-2, 0.2, 0],
            [3, 0.2, 0],
            [5, 0.8, 0],
            [6.6, 2.6, 0],
          ],
          4,
          {
            bulbSpacing: 0.2,
            w: 0.7,
          },
        );
        addBulbLine(
          [
            [-6, 1.6, 0],
            [0, 1.4, 0],
            [6.6, 2.6, 0],
          ],
          4,
          {
            bulbSpacing: 0.2,
            w: 0.7,
          },
        );
        for (const [mastX, mastHeight] of [
          [-3.2, 7],
          [0.3, 8.6],
          [3.4, 6.6],
        ]) {
          addWire(
            [
              [mastX, 0.2, 0],
              [mastX, mastHeight, 0],
            ],
            0.06,
          );
          addBulbLine(
            [
              [mastX, 1, 0],
              [mastX, mastHeight, 0],
            ],
            0,
            {
              bulbSpacing: 0.25,
            },
          );
          for (const [level, halfYard] of [
            [0.38, 1.55],
            [0.64, 1.2],
            [0.88, 0.8],
          ]) {
            const yardY = 1 + (mastHeight - 1) * level;
            const sailDrop = (mastHeight - 1) * 0.2;
            addBulbLine(
              [
                [mastX - halfYard, yardY, 0],
                [mastX + halfYard, yardY, 0],
                [mastX + halfYard + 0.35, yardY - sailDrop * 0.6, 0],
                [mastX + halfYard, yardY - sailDrop, 0],
                [mastX - halfYard, yardY - sailDrop, 0],
                [mastX - halfYard + 0.35, yardY - sailDrop * 0.6, 0],
                [mastX - halfYard, yardY, 0],
              ],
              1,
              {
                bulbSpacing: 0.17,
                w: 0.6,
              },
            );
          }
          addBulbLine(
            [
              [mastX, mastHeight, 0],
              [mastX - 1.3, mastHeight + 0.3, 0],
            ],
            3,
            {
              bulbSpacing: 0.13,
            },
          );
        }
        for (let row = 0; row < 2; row++) {
          addBulbLine(
            [...Array(41)].map((unused, i) => [((i / 40) * 2 - 1) * 7.5, 0.16 + 0.14 * garlandSin(i * 1.1 + row * 2), row ? 0.9 : -0.9]),
            2,
            {
              bulbSpacing: 0.22,
              mode: 1,
              phasePerMeter: 0.12,
            },
          );
        }
        builder.box(0, 0, 0, 11, 0.14, 0.9, 23, [60, 62, 68]);
      },
      () => {
        const ballY = 2.8830000000000005;
        for (let meridian = 0; meridian < 10; meridian++) {
          const angle = (meridian / 10) * GARLAND_PI;
          const arc = [];
          for (let k = 0; k <= 28; k++) {
            const turn = (k / 28) * GARLAND_TAU;
            const radial = garlandCos(turn) * 3.1;
            if (garlandSin(turn) * 3.1 + ballY < 0.05) {
              if (arc.length) {
                addBulbLine(arc.splice(0), 0, {
                  bulbSpacing: 0.24,
                  w: 0.6,
                });
              }
              continue;
            }
            if (!(garlandAbs(radial) < 1.15 && meridian == 0 && garlandSin(turn) < 0)) {
              arc.push([radial * garlandCos(angle), ballY + garlandSin(turn) * 3.1, radial * garlandSin(angle)]);
            }
          }
          if (arc.length) {
            addBulbLine(arc, meridian % 2 ? 0 : 4, {
              bulbSpacing: 0.24,
              mode: 1,
              phasePerMeter: 0.05,
              w: 0.6,
            });
          }
        }
        for (const latitude of [-0.6, -0.2, 0.2, 0.6]) {
          addBulbLine(
            [...Array(33)].map((unused, i) => [
              garlandCos((i / 32) * GARLAND_TAU) * 3.1 * garlandCos(latitude * 1.2),
              ballY + 3.1 * garlandSin(latitude * 1.2),
              garlandSin((i / 32) * GARLAND_TAU) * 3.1 * garlandCos(latitude * 1.2),
            ]),
            0,
            {
              bulbSpacing: 0.3,
              mode: 2,
            },
          );
        }
        addStar(0, ballY + 3.1 + 0.8, 0, 0.8, 10, 1, {
          bulbSpacing: 0.12,
        });
        builder.lathe(
          0,
          0,
          0,
          [
            [3.1 * 0.5, 0],
            [3.1 * 0.5, 0.1],
          ],
          23,
          [60, 62, 68],
          {
            segments: 20,
          },
        );
      },
    ];
    let sculptureIndex = 0;
    for (const [x, y] of [
      [-60, -120],
      [-400, 440],
      [-430, -610],
      [-95, 20],
      [1255, -660],
      [100, 1210],
    ]) {
      yield;
      const spot = findFreeSpot(x, y, 7);
      if (spot) {
        setOrigin(...spot, 0);
        sculptureBuilders[sculptureIndex++ % 2]();
      }
    }
    yield;
    const decorGeometry = new BufferGeometry()
      .setAttribute('aP', new BufferAttribute(new Float32Array(positions), 3))
      .setAttribute('aL', new BufferAttribute(new Uint8Array(attributes), 4, true));
    lightStats.bulbCount = positions.length / 3;
    decorGeometry.setDrawRange(0, lightStats.bulbCount);
    positions.length = attributes.length = 0;
    decorPoints = new Points(
      decorGeometry,
      createShader(
        treeGarlandVertex,
        treeGarlandFragment,
        {
          uOn: brightness,
        },
        additiveBlend,
      ),
    );
    for (let species = 0; species < 5; species++) {
      const positions = [];
      const attributes = [];
      const addTreeBulb = (x, y, z, phase) => {
        positions.push(x, y, z);
        attributes.push(0, fraction(phase) * 255, (attributes.length / 4) % 6 == 5 ? 2 : 0, 60);
      };
      const treeModel = getTreeModels().species[species];
      if (species == 4) {
        for (let i = 0; i < 210; i++) {
          const t = i / 210;
          const y = 1 + 8.4 * t;
          const angle = t * GARLAND_TAU * 8.5;
          const radius = (3 * (1 - y / 10.4) ** 0.85 + 0.25) * 0.93;
          addTreeBulb(garlandCos(angle) * radius, y - radius * 0.34, garlandSin(angle) * radius, t * 5);
        }
      } else {
        treeModel.branches.forEach(({ points: branchPoints, r: branchRadius }, branchIndex) => {
          let bulbIndex = 0;
          let branchLength = 0;
          for (let i = 1; i < branchPoints.length; i++) {
            branchLength += branchPoints[i].distanceTo(branchPoints[i - 1]);
          }
          const spacing = branchIndex ? 0.27 : 0.13;
          const end = branchIndex ? branchLength * 0.97 : garlandMin(branchLength * 0.42, 3.6);
          for (let distance = branchIndex ? 0.25 : 0.45; distance < end; distance += spacing) {
            let rest = distance;
            let segment = 1;
            for (; segment < branchPoints.length - 1 && rest > branchPoints[segment].distanceTo(branchPoints[segment - 1]);) {
              rest -= branchPoints[segment].distanceTo(branchPoints[segment - 1]);
              segment++;
            }
            const point = branchPoints[segment - 1]
              .clone()
              .lerp(branchPoints[segment], garlandMin(1, rest / branchPoints[segment].distanceTo(branchPoints[segment - 1])));
            const angle = branchIndex ? bulbIndex * 2.4 : bulbIndex * 0.62;
            const radius = branchIndex ? branchRadius * (1 - (0.8 * distance) / branchLength) + 0.025 : branchRadius * 1.12 + 0.03;
            addTreeBulb(
              point.x + garlandCos(angle) * radius,
              point.y + (branchIndex ? garlandSin(angle) * radius : 0),
              point.z + garlandSin(angle) * radius * (branchIndex ? 0.5 : 1),
              branchIndex * 0.37 + distance * 0.12,
            );
            bulbIndex++;
          }
        });
      }
      const treeGeometry = new InstancedBufferGeometry()
        .setAttribute('aP', new BufferAttribute(new Float32Array(positions), 3))
        .setAttribute('aL', new BufferAttribute(new Uint8Array(attributes), 4, true))
        .setAttribute('iT', new InstancedBufferAttribute(new Float32Array(4 * 500), 4).setUsage(DynamicDrawUsage))
        .setAttribute('iH', new InstancedBufferAttribute(new Float32Array(1000), 2).setUsage(DynamicDrawUsage));
      treeGeometry.instanceCount = 0;
      treeGeometry.setDrawRange(0, positions.length / 3);
      treePoints.push(
        new Points(
          treeGeometry,
          createShader(
            treeGarlandVertex,
            treeGarlandFragment,
            {
              uOn: brightness,
            },
            {
              ...additiveBlend,
              defines: `#define TR
`,
            },
          ),
        ),
      );
    }
    for (const points of [decorPoints, ...treePoints]) {
      points.frustumCulled = false;
      points.matrixAutoUpdate = false;
      points.renderOrder = 3;
      scene.add(points);
    }
    decorMesh = makeDecorMesh(builder);
    builder = null;
    isReady = true;
  }
  const fraction = (value) => value - garlandFloor(value);
  const lightStats = {
    bulbCount: 0,
    treePoints,
  };
  const makeDecorMesh = (built) => {
    const geometry = new BufferGeometry();
    const vertexCount = built.vertexCount;
    geometry.setAttribute('aP', new BufferAttribute(built.positions.slice(0, vertexCount * 4), 4));
    geometry.setAttribute('aN', new BufferAttribute(built.normals.slice(0, vertexCount * 4), 4));
    geometry.setAttribute('aK', new BufferAttribute(built.colors.slice(0, vertexCount * 4), 4));
    geometry.setAttribute('aT', new BufferAttribute(built.uvs.slice(0, vertexCount * 2), 2));
    lightStats.solids = built.solids;
    const indices = built.indices.out ? built.indices.out() : built.indices;
    geometry.setIndex(new BufferAttribute(new Uint32Array(indices.a ? indices.a.subarray(0, indices.length) : indices), 1));
    return addStaticMesh(
      geometry,
      shaderSources.genericVertex,
      shaderSources.genericFragment,
      originUniforms,
      `#define LM
`,
      {
        noShadow: true,
        refl: false,
      },
    );
  };
  return {
    lightStats,
    get ready() {
      return isReady;
    },
    step(x, y, unusedHeight, night, glow, tiles, tilesVersion) {
      const isOn = night > 0.4;
      if (!isReady) {
        if (!isOn) {
          return;
        }
        buildJob ||= buildDecorations();
        const startTime = performance.now();
        for (; !isReady && performance.now() - startTime < 4 && !buildJob.next().done;) {}
        return;
      }
      decorPoints.visible = decorMesh.userData.on = isOn;
      for (const points of treePoints) {
        points.visible = isOn && points.geometry.instanceCount > 0;
      }
      if (!isOn) {
        lightStats.lit = null;
        return;
      }
      brightness.value = 0.35 + 0.65 * glow;
      if (vectorLength(x - lastCenter[0], y - lastCenter[1]) > 50 || lastCenter[2] != tilesVersion) {
        lastCenter = [x, y, tilesVersion];
        const treeCounts = [0, 0, 0, 0, 0];
        const litCells = new Map();
        for (const tile of tiles.values()) {
          const treeArray = tile.treePlacements;
          const treeInfo = tile.treeParameters;
          if (!(!treeArray || garlandAbs(tile.originX + 250 - x) > 950 || garlandAbs(tile.originY + 250 - y) > 950)) {
            for (let i = 0; i < treeArray.length; i += 4) {
              const x2 = treeArray[i] + tile.originX;
              const y2 = tile.originY - treeArray[i + 2];
              const species = treeInfo[i + 2];
              if (
                species < 5 &&
                treeInfo[i] > 3 &&
                treeCounts[species] < 500 &&
                (x2 - x) ** 2 + (y2 - y) ** 2 < 490000 &&
                isInGarlandZone(x2, y2)
              ) {
                const attributes = treePoints[species].geometry.attributes;
                const slot = treeCounts[species]++;
                attributes.iT.setXYZW(slot, x2, 0.02, -y2, treeArray[i + 3]);
                attributes.iH.setXY(slot, treeInfo[i], treeInfo[i + 3]);
                if (garlandAbs(x2 - x) < 520 && garlandAbs(y2 - y) < 520) {
                  litCells.set(((x2 / 8) | 0) * 8192 + ((y2 / 8) | 0), [x2, y2]);
                }
              }
            }
          }
        }
        lightStats.lit = [...litCells.values()];
        treePoints.forEach((points, species) => {
          const geometry = points.geometry;
          geometry.instanceCount = treeCounts[species];
          for (const attributeName of ['iT', 'iH']) {
            const attribute = geometry.attributes[attributeName];
            attribute.clearUpdateRanges();
            attribute.addUpdateRange(0, treeCounts[species] * attribute.itemSize);
            attribute.needsUpdate = true;
          }
          points.visible = treeCounts[species] > 0;
        });
      }
    },
  };
}
