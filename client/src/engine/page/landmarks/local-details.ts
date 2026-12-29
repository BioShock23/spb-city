// @ts-nocheck
import { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import { fortressClearings, fortressColliders, fortressDetails } from './fortress-details.ts';
import { elaginClearings, elaginDetails } from '../../shared/landmarks/elagin-palace.ts';
import { elaginColliders } from './elagin-palace.ts';
import { embankmentClearings, embankmentColliders, embankmentDetails } from './park-300-embankment.ts';
import { austrianSquareColliders, austrianSquareDetail } from './austrian-square.ts';
import { southernClearings } from '../../shared/landmarks/southern-details.ts';
import { southernColliders, southernDetails } from './southern-details.ts';
import { buildDatsanYard, buildLatticePanel, hypot, innerFenceLine, max, streetFenceLine, strelnaClearings } from './datsan-yard.ts';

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
    build: buildDatsanYard,
  },
  ...fortressDetails,
  ...elaginDetails,
  ...embankmentDetails,
  ...southernDetails,
  austrianSquareDetail,
];

const squareColliders = (x: number, y: number, halfSize: number) => [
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
  three,
  add: addMesh,
  drop: dropMesh,
  shaderSources,
  makeUniform,
  player,
  ground: groundHeight,
  once: markStaticOnce,
}) {
  const slots = localDetails.map((detail) => ({
    detail,
    mesh: null,
    g: null,
    builder: null,
  }));
  const matrixUniform = makeUniform(new three.Matrix4());
  const scaleUniform = makeUniform(1);
  let stepIndex = 0;
  const distanceTo = (detail) => max(0, hypot(detail.x - player.x, detail.y - player.y) - detail.r) + max(0, player.eyeHeight - 25);
  return {
    slots,
    step(qualityIndex: number, enabled = 1) {
      const isFullCheck = stepIndex++ % 12 == 0;
      for (const slot of slots) {
        if (!isFullCheck && !slot.g) {
          continue;
        }
        const visibleDistance = enabled ? slot.detail.see[qualityIndex] * (slot.mesh || slot.g ? 1.12 : 1) : -1;
        const distance = enabled ? distanceTo(slot.detail) : 0;
        if (slot.g) {
          if (distance > visibleDistance) {
            slot.g = slot.builder = null;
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
          const meshData = slot.builder.packGeometry();
          const geometry = new three.BufferGeometry();
          for (const [attributeName, dataKey, itemSize] of [
            ['aP', 'positions', 4],
            ['aN', 'normals', 4],
            ['aK', 'colors', 4],
            ['aT', 'uvs', 2],
          ]) {
            geometry.setAttribute(attributeName, markStaticOnce(new three.BufferAttribute(meshData[dataKey], itemSize)));
          }
          slot.triangleCount = meshData.indices.length / 3;
          geometry.setIndex(markStaticOnce(new three.BufferAttribute(meshData.indices, 1)));
          const groundZ = groundHeight(slot.detail.x, slot.detail.y, 0) || 0;
          geometry.boundingSphere = new three.Sphere(new three.Vector3(slot.detail.x, groundZ + 3, -slot.detail.y), slot.detail.r + 4);
          slot.mesh = addMesh(
            geometry,
            shaderSources.genericVertex,
            shaderSources.genericFragment,
            {
              uO: makeUniform(new three.Vector3(0, slot.detail.baseY ?? 0, 0)),
              uMat: matrixUniform,
              uS: scaleUniform,
            },
            `#define LM
`,
            {
              refl: !!slot.detail.refl,
            },
          );
          slot.mesh.userData.on = true;
          slot.mesh.userData.lastShadowCascade = 1;
          slot.g = slot.builder = null;
          return;
        }
        if (slot.mesh) {
          if (distance > visibleDistance) {
            dropMesh(slot.mesh);
            slot.mesh = null;
          }
        } else if (distance < visibleDistance) {
          slot.builder = new MeshBuilder();
          slot.builder.buildLatticePanel = buildLatticePanel;
          slot.g = slot.detail.build(slot.builder);
          return;
        }
      }
    },
  };
}
