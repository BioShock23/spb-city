import { MeshBuilder } from '../../shared/geometry/mesh-builder.js';
import { fortressClearings, fortressColliders, fortressDetails } from './fortress-details.js';
import { elaginClearings, elaginDetails } from '../../shared/landmarks/elagin-palace.js';
import { elaginColliders } from './elagin-palace.js';
import { embankmentClearings, embankmentColliders, embankmentDetails } from './park-300-embankment.js';
import { austrianSquareColliders, austrianSquareDetail } from './austrian-square.js';
import { southernClearings } from '../../shared/landmarks/southern-details.js';
import { southernColliders, southernDetails } from './southern-details.js';
import { buildDatsanYard, buildLatticePanel, hypot, innerFenceLine, max, streetFenceLine, strelnaClearings } from './datsan-yard.js';

export const detailClearings = [
  [-3335.4, 4918, 3.4, 14],
  [-3335, 4911.6, 3.2],
  [-3323.4, 4928, 3.4],
  [-3347.7, 4928, 3.4],
  [-3328.7, 4921.4, 2.8],
  [-3340.6, 4921.6, 2.8],
  [-3330, 4936, 2.2],
  [-3343, 4936, 2.2],
  ...fortressClearings,
  ...elaginClearings,
  ...embankmentClearings,
  ...southernClearings,
  ...strelnaClearings,
  [52, 2352, 3.4, 6],
];

const localDetails = [
  {
    x: -3335,
    y: 4945,
    r: 45,
    see: [150, 230, 300],
    f: buildDatsanYard,
  },
  ...fortressDetails,
  ...elaginDetails,
  ...embankmentDetails,
  ...southernDetails,
  austrianSquareDetail,
];

const squareColliders = (x, y, halfSize) => [
  [x - halfSize, y - halfSize, x + halfSize, y - halfSize],
  [x + halfSize, y - halfSize, x + halfSize, y + halfSize],
  [x + halfSize, y + halfSize, x - halfSize, y + halfSize],
  [x - halfSize, y + halfSize, x - halfSize, y - halfSize],
];

/** отрезки столкновений всех деталей */
export const detailColliders = () => {
  const segments = [
    ...fortressColliders(),
    ...elaginColliders(),
    ...embankmentColliders(),
    ...austrianSquareColliders(),
    ...southernColliders(),
  ];
  const addPolyline = (polyline) => {
    for (let i = 0; i < polyline.length - 1; i++) {
      if (polyline[i] && polyline[i + 1]) {
        segments.push([...polyline[i], ...polyline[i + 1]]);
      }
    }
  };
  addPolyline([streetFenceLine[0], [-3339.98, 4915.79]]);
  addPolyline([
    [-3338.8, 4915.7],
    [-3337, 4915.55],
  ]);
  addPolyline([
    [-3333.8, 4915.25],
    [-3332, 4915.1],
  ]);
  addPolyline([[-3330.82, 4915], streetFenceLine[2], streetFenceLine[3], streetFenceLine[4]]);
  addPolyline(innerFenceLine);
  segments.push(...squareColliders(-3330, 4936, 0.75), ...squareColliders(-3343, 4936, 0.75));
  addPolyline([
    [-3323.4, 4925.2],
    [-3323.4, 4931],
  ]);
  addPolyline([
    [-3347.7, 4925.1],
    [-3347.7, 4931],
  ]);
  addPolyline([
    [-3331.2, 4921.4],
    [-3326.3, 4921.4],
  ]);
  addPolyline([
    [-3343.3, 4921.6],
    [-3337.9, 4921.6],
  ]);
  return segments;
};

/** строит детали рядом с игроком порциями и убирает дальние */
export function createLocalDetails({
  T: three,
  add: addMesh,
  drop: dropMesh,
  S: shaderSources,
  u: makeUniform,
  pl: player,
  ground: groundHeight,
  once: markStaticOnce,
}) {
  const slots = localDetails.map((detail) => ({
    d: detail,
    m: null,
    g: null,
    K: null,
  }));
  const matrixUniform = makeUniform(new three.Matrix4());
  const scaleUniform = makeUniform(1);
  let stepIndex = 0;
  const distanceTo = (detail) => max(0, hypot(detail.x - player.x, detail.y - player.y) - detail.r) + max(0, player.y3 - 25);
  return {
    L: slots,
    step(qualityIndex, enabled = 1) {
      const isFullCheck = stepIndex++ % 12 == 0;
      for (const slot of slots) {
        if (!isFullCheck && !slot.g) {
          continue;
        }
        const visibleDistance = enabled ? slot.d.see[qualityIndex] * (slot.m || slot.g ? 1.12 : 1) : -1;
        const distance = enabled ? distanceTo(slot.d) : 0;
        if (slot.g) {
          if (distance > visibleDistance) {
            slot.g = slot.K = null;
            continue;
          }
          const startedAt = performance.now();
          let generatorState;
          do {
            generatorState = slot.g.next();
          } while (!generatorState.done && performance.now() - startedAt < 2.5);
          if (!generatorState.done) {
            return;
          }
          const meshData = slot.K.geo();
          const geometry = new three.BufferGeometry();
          for (const [attributeName, dataKey, itemSize] of [
            ['aP', 'p', 4],
            ['aN', 'n', 4],
            ['aK', 'k', 4],
            ['aT', 't', 2],
          ]) {
            geometry.setAttribute(attributeName, markStaticOnce(new three.BufferAttribute(meshData[dataKey], itemSize)));
          }
          slot.n = meshData.i.length / 3;
          geometry.setIndex(markStaticOnce(new three.BufferAttribute(meshData.i, 1)));
          const groundZ = groundHeight(slot.d.x, slot.d.y, 0) || 0;
          geometry.boundingSphere = new three.Sphere(new three.Vector3(slot.d.x, groundZ + 3, -slot.d.y), slot.d.r + 4);
          slot.m = addMesh(
            geometry,
            shaderSources.GEN_V,
            shaderSources.GEN_F,
            {
              uO: makeUniform(new three.Vector3(0, slot.d.h ?? 0, 0)),
              uMat: matrixUniform,
              uS: scaleUniform,
            },
            `#define LM
`,
            {
              refl: !!slot.d.refl,
            },
          );
          slot.m.userData.on = true;
          slot.m.userData.sh = 1;
          slot.g = slot.K = null;
          return;
        }
        if (slot.m) {
          if (distance > visibleDistance) {
            dropMesh(slot.m);
            slot.m = null;
          }
        } else if (distance < visibleDistance) {
          slot.K = new MeshBuilder();
          slot.K.G = buildLatticePanel;
          slot.g = slot.d.f(slot.K);
          return;
        }
      }
    },
  };
}
