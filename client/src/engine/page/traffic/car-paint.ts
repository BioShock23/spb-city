import { buildCarBody } from './car-models/build-car-body.ts';
import { carSpecsByKind, extraCarSpecsByKind } from './car-models.ts';
import type { BufferGeometry } from 'three';
import type { BuildPropGeometry, PropGeometries } from '../props/prop-geometries.ts';
import type { CarSpec } from './car-models/build-car-body.ts';

/** модели машин по видам, ленивые hero и коробка для дали */
export function buildCarModels(models: PropGeometries, makeGeometry: BuildPropGeometry) {
  models.kinds = [];
  models.kindsLo = [];
  models.hero = [];
  const registerKind = (spec: CarSpec, kind: number) => {
    models.kinds[kind] = makeGeometry((builder) => buildCarBody(builder, spec, 0, 1));
    models.kindsLo[kind] = makeGeometry((builder2) => buildCarBody(builder2, spec, 1));
    models.hero[kind] = () => makeGeometry((builder3) => buildCarBody(builder3, spec, 0));
  };
  carSpecsByKind.forEach((spec2, kind2) => {
    if (spec2) {
      registerKind(spec2, kind2);
    }
  });
  for (const kindKey in extraCarSpecsByKind) {
    registerKind(extraCarSpecsByKind[kindKey], +kindKey);
  }
  models.car = models.kinds[0];
  models.carFar = makeGeometry((builder4) => {
    const bodyColor = [1, 1, 1, 0];
    const glassColor = [0.02, 0.022, 0.026, 0.5];
    const addQuad = (corners: number[][], normal: number[], color: number[]) => {
      const [origin, cornerB, cornerC] = corners;
      const edgeB = cornerB.map((coord: number, axis: number) => coord - origin[axis]);
      const edgeC = cornerC.map((coord2: number, axis2: number) => coord2 - origin[axis2]);
      if (
        (edgeB[1] * edgeC[2] - edgeB[2] * edgeC[1]) * normal[0] +
          (edgeB[2] * edgeC[0] - edgeB[0] * edgeC[2]) * normal[1] +
          (edgeB[0] * edgeC[1] - edgeB[1] * edgeC[0]) * normal[2] <
        0
      ) {
        corners = [...corners].reverse();
      }
      const indices = corners.map((corner) => builder4.addVertex(corner, normal, color));
      builder4.indices.push(indices[0], indices[1], indices[2], indices[0], indices[2], indices[3]);
    };
    const addBodySection = (bottomRect: number[], bottomY: number, topRect: number[], topY: number, sideColor: number[]) => {
      const [bottomHalfWidth, bottomFront, bottomRear] = bottomRect;
      const [topHalfWidth, topFront, topRear] = topRect;
      for (const side of [1, -1]) {
        addQuad(
          [
            [side * bottomHalfWidth, bottomY, bottomRear],
            [side * bottomHalfWidth, bottomY, bottomFront],
            [side * topHalfWidth, topY, topFront],
            [side * topHalfWidth, topY, topRear],
          ],
          [side, 0, 0],
          sideColor,
        );
        const bottomEnd = side > 0 ? bottomRear : bottomFront;
        const topEnd = side > 0 ? topRear : topFront;
        addQuad(
          [
            [-side * bottomHalfWidth, bottomY, bottomEnd],
            [side * bottomHalfWidth, bottomY, bottomEnd],
            [side * topHalfWidth, topY, topEnd],
            [-side * topHalfWidth, topY, topEnd],
          ],
          [0, 0.3, side * 0.95],
          sideColor,
        );
      }
    };
    addBodySection([1, -1, 1], 0.13, [0.96, -0.97, 0.97], 0.62, bodyColor);
    addQuad(
      [
        [-0.96, 0.62, 0.97],
        [0.96, 0.62, 0.97],
        [0.96, 0.62, -0.97],
        [-0.96, 0.62, -0.97],
      ],
      [0, 1, 0],
      bodyColor,
    );
    addBodySection([0.93, -0.86, 0.4], 0.62, [0.74, -0.6, 0.1], 1, glassColor);
    addQuad(
      [
        [-0.74, 1, 0.1],
        [0.74, 1, 0.1],
        [0.74, 1, -0.6],
        [-0.74, 1, -0.6],
      ],
      [0, 1, 0],
      bodyColor,
    );
  });
}

const carPaintCodes = [
  [0.451, 0.02, 0, 0, 0, 0.1],
  [0.3, 0.02, 0, 0, 0, 0.3],
  [0.52, 0.004, 0.02, 0.02, 0.022, 0],
  [0.53, 0.004, 0.4, 0.41, 0.42, 0.1],
  [0.56, 0.003, 0.75, 0.75, 0.74, 0.1],
  [0.58, 0.003, 0.09, 0.09, 0.095, 0.1],
  [0.59, 0.003, 0.75, 0.5, 0.03, 0.1],
  [0.64, 0.006, 0.7, 0.71, 0.73, 0.1],
  [0.93, 0.004, 0.8, 0.82, 0.84, 0.1],
  [0.96, 0.004, 0.45, 0.02, 0.015, 0.1],
];

/** перекрашивает детали и заменяет диски колёс на объёмные */
export function refineCarModels(models: PropGeometries) {
  const refineGeometry = (geometry: BufferGeometry) => {
    const colors = geometry.attributes.color!.array;
    const vertexCount = colors.length / 4;
    const newColors: number[] = Array(vertexCount * 4);
    const newIndex: number[] = [];
    const index = geometry.index!.array;
    const positions = Array.from(geometry.attributes.position!.array);
    const normals = Array.from(geometry.attributes.normal!.array);
    for (let vertex = 0; vertex < vertexCount; vertex++) {
      const offset = vertex * 4;
      const partCode = colors[offset + 3];
      const paint = carPaintCodes.find((code) => Math.abs(partCode - code[0]) < code[1]);
      if (!paint || paint[0] == 0.451) {
        newColors[offset] = colors[offset];
        newColors[offset + 1] = colors[offset + 1];
        newColors[offset + 2] = colors[offset + 2];
        newColors[offset + 3] = partCode < 0.2 || paint ? 0.1 : partCode > 0.44 && partCode < 0.6 ? 0 : partCode;
      } else {
        let shade = 1;
        if (paint[0] == 0.93 && colors[offset + 2] < 0.85) {
          shade = colors[offset] > 0.4 && colors[offset] < 0.9 && colors[offset + 1] > 0.2 ? 0.8 : 0.12;
        }
        newColors[offset] = paint[2] * shade;
        newColors[offset + 1] = paint[3] * shade;
        newColors[offset + 2] = paint[4] * shade;
        newColors[offset + 3] = paint[5];
      }
    }
    const addWheelDisc = (i0: number, i1: number, i2: number, isHeavy: boolean) => {
      const positionAt = (vertex2: number) => [positions[vertex2 * 3], positions[vertex2 * 3 + 1], positions[vertex2 * 3 + 2]];
      const p0 = positionAt(i0);
      const p1 = positionAt(i1);
      const p2 = positionAt(i2);
      const faceNormal = [normals[i0 * 3], 0, 0];
      const center = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2, (p0[2] + p2[2]) / 2];
      const radius = Math.abs(p2[1] - p0[1]) / 2;
      const addRimVertex = (radiusShare: number, angle: number, outset: number, shade2: number) => {
        positions.push(
          center[0] + faceNormal[0] * outset,
          center[1] + Math.sin(angle) * radiusShare * radius,
          center[2] + Math.cos(angle) * radiusShare * radius,
        );
        normals.push(...faceNormal);
        newColors.push(shade2, shade2, shade2 * 1.03, 0.1);
        return positions.length / 3 - 1;
      };
      const segments = 12;
      const addRimRing = (innerShare: number, outerShare: number, ringOutset: number, ringShade: number) => {
        let previousPair: number[] | undefined;
        for (let segment = 0; segment <= segments; segment++) {
          const angle2 = (segment / segments) * 6.2832;
          const pair = [addRimVertex(innerShare, angle2, ringOutset, ringShade), addRimVertex(outerShare, angle2, ringOutset, ringShade)];
          if (previousPair) {
            newIndex.push(previousPair[0], previousPair[1], pair[1], previousPair[0], pair[1], pair[0]);
          }
          previousPair = pair;
        }
      };
      addRimRing(0, 1, -0.012, isHeavy ? 0.3 : 0.02);
      addRimRing(0.84, 0.98, 0.002, 0.4);
      addRimRing(0, 0.2, 0.004, 0.4);
      if (!isHeavy) {
        for (let spoke = 0; spoke < 5; spoke++) {
          for (const halfSpread of [-0.13, 0.13]) {
            const spokeAngle = spoke * 1.25664 + halfSpread;
            const spokeWidth = 0.075;
            const corners = [
              [0.12, -spokeWidth * 2.5],
              [0.88, -spokeWidth],
              [0.88, spokeWidth],
              [0.12, spokeWidth * 2.5],
            ].map(([radiusShare2, angleShift]) => addRimVertex(radiusShare2, spokeAngle + angleShift, 0.002, 0.36));
            newIndex.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
          }
        }
      }
    };
    for (let triangle = 0; triangle < index.length; triangle += 3) {
      const triangleCode = colors[index[triangle] * 4 + 3];
      if (!(triangleCode > 0.565 && triangleCode < 0.572)) {
        if (Math.abs(triangleCode - 0.53) < 0.0045) {
          addWheelDisc(index[triangle], index[triangle + 1], index[triangle + 2], triangleCode > 0.5315);
          triangle += 3;
          continue;
        }
        newIndex.push(index[triangle], index[triangle + 1], index[triangle + 2]);
      }
    }
    const wrapAttribute = (numbers: number[]) => ({
      array: new Float32Array(numbers),
    });
    return {
      attributes: {
        position: wrapAttribute(positions),
        normal: wrapAttribute(normals),
        color: wrapAttribute(newColors),
      },
      index: {
        array: newIndex,
      },
    };
  };
  const cache: Record<string | number, ReturnType<typeof refineGeometry>> = {};
  const defineLazyModel = (target: object, key: string | number, kind: number) =>
    Object.defineProperty(target, key, {
      get: () => cache[kind] || (cache[kind] = refineGeometry(models.kinds[kind])),
      enumerable: true,
    });
  models.cars = [];
  models.carsLo = [];
  for (let slot = 0; slot < 4; slot++) {
    defineLazyModel(models.cars, slot, slot);
    if (models.kindsLo[slot]) {
      Object.defineProperty(models.carsLo, slot, {
        get: () => cache['l' + slot] || (cache['l' + slot] = refineGeometry(models.kindsLo[slot])),
        enumerable: true,
      });
    }
  }
  defineLazyModel(models, 'police', 5);
  defineLazyModel(models, 'bobik', 6);
  defineLazyModel(models, 'patrol', 7);
  defineLazyModel(models, 'marsh', 4);
}
