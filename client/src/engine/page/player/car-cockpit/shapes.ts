import { PI, abs, cos, max, min, sin } from '../car-interior.ts';
import { addVertex } from './cockpit-mesh.ts';
import { addScaled, cross, normalize, subtract } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** прямоугольник текстуры u0, v0, u1, v1 или своя функция */
export type SurfaceUv = number[] | ((u: number, v: number, point: number[]) => number[]);

/** коробка со скошенными рёбрами */
export function addBeveledBox(mesh: CockpitMesh, center: number[], halfSize: number[], bevel = 0.006, deform?: (point: number[]) => number[]) {
  bevel = min(bevel, halfSize[0], halfSize[1], halfSize[2]);
  const addCorner = (signX: number, signY: number, signZ: number, faceAxis: number) => {
    const signs = [signX, signY, signZ];
    const corner = [0, 0, 0];
    const cornerNormal = [0, 0, 0];
    for (let axis = 0; axis < 3; axis++) {
      corner[axis] = center[axis] + signs[axis] * (halfSize[axis] - (axis == faceAxis ? 0 : bevel));
    }
    cornerNormal[faceAxis] = signs[faceAxis];
    return addVertex(mesh, deform ? deform(corner) : corner, cornerNormal);
  };
  const corners = [];
  for (const signX of [-1, 1]) {
    for (const signY of [-1, 1]) {
      for (const signZ of [-1, 1]) {
        corners.push([0, 1, 2].map((axis) => addCorner(signX, signY, signZ, axis)));
      }
    }
  }
  const addQuad = (a: number, b: number, c: number, d: number) => mesh.indices.push(a, b, c, a, c, d);
  for (let faceAxis = 0; faceAxis < 3; faceAxis++) {
    const faceBit = [4, 2, 1][faceAxis];
    const otherBits = [4, 2, 1].filter((bit) => bit != faceBit);
    for (const sideOffset of [0, faceBit]) {
      addQuad(
        corners[sideOffset][faceAxis],
        corners[sideOffset + otherBits[0]][faceAxis],
        corners[sideOffset + otherBits[0] + otherBits[1]][faceAxis],
        corners[sideOffset + otherBits[1]][faceAxis],
      );
    }
    const [firstAxis, secondAxis] = [0, 1, 2].filter((axis) => axis != faceAxis);
    for (const firstOffset of [0, otherBits[0]]) {
      for (const secondOffset of [0, otherBits[1]]) {
        addQuad(
          corners[firstOffset + secondOffset][firstAxis],
          corners[firstOffset + secondOffset + faceBit][firstAxis],
          corners[firstOffset + secondOffset + faceBit][secondAxis],
          corners[firstOffset + secondOffset][secondAxis],
        );
      }
    }
  }
  for (const cornerTriangle of corners) {
    mesh.indices.push(cornerTriangle[0], cornerTriangle[1], cornerTriangle[2]);
  }
}

/** поверхность по функции точки от u и v, uvSpec задаёт прямоугольник текстуры или функцию */
export function addSurface(mesh: CockpitMesh, surfacePoint: (u: number, v: number) => number[], uSteps: number, vSteps: number, uvSpec?: SurfaceUv) {
  const grid = [];
  for (let j = 0; j <= vSteps; j++) {
    for (let i = 0; i <= uSteps; i++) {
      const u = i / uSteps;
      const v = j / vSteps;
      const point = surfacePoint(u, v);
      const tangentU = subtract(surfacePoint(min(1, u + 0.004), v), surfacePoint(max(0, u - 0.004), v));
      const tangentV = subtract(surfacePoint(u, min(1, v + 0.004)), surfacePoint(u, max(0, v - 0.004)));
      grid.push(
        addVertex(
          mesh,
          point,
          normalize(cross(tangentU, tangentV)),
          ...(typeof uvSpec == 'function'
            ? (uvSpec(u, v, point) as [number, number])
            : uvSpec
              ? [uvSpec[0] + (uvSpec[2] - uvSpec[0]) * u, uvSpec[1] + (uvSpec[3] - uvSpec[1]) * v]
              : [u, v]),
        ),
      );
    }
  }
  for (let j = 0; j < vSteps; j++) {
    for (let i = 0; i < uSteps; i++) {
      const base = j * (uSteps + 1) + i;
      mesh.indices.push(grid[base], grid[base + 1], grid[base + uSteps + 2], grid[base], grid[base + uSteps + 2], grid[base + uSteps + 1]);
    }
  }
}

/** профиль в плоскости yz, протянутый вдоль x */
export function addExtrudedProfile(mesh: CockpitMesh, profile: number[][], xFrom: number, xTo: number, hasCaps: Flag) {
  const pointCount = profile.length;
  for (let i = 0; i < pointCount - 1; i++) {
    const from = profile[i];
    const to = profile[i + 1];
    const sideNormal = normalize([0, to[1] - from[1], -(to[0] - from[0])]);
    const quad = [
      addVertex(mesh, [xFrom, ...from], sideNormal),
      addVertex(mesh, [xTo, ...from], sideNormal),
      addVertex(mesh, [xTo, ...to], sideNormal),
      addVertex(mesh, [xFrom, ...to], sideNormal),
    ];
    mesh.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
  }
  if (hasCaps) {
    for (const [capX, capSide] of [
      [xFrom, -1],
      [xTo, 1],
    ]) {
      const capRing = profile.map((profilePoint) => addVertex(mesh, [capX, ...profilePoint], [capSide, 0, 0]));
      for (let k = 1; k < pointCount - 1; k++) {
        mesh.indices.push(capRing[0], capRing[k], capRing[k + 1]);
      }
    }
  }
}

/** трубка вдоль ломаной */
export function addTube(mesh: CockpitMesh, path: number[][], radius: number | ((t: number) => number), sides = 8, isClosed?: Flag) {
  const pointCount = path.length;
  let previousRing: number[] | undefined;
  let previousAxis: number[] | undefined;
  for (let k = 0; k < pointCount + (isClosed ? 1 : 0); k++) {
    const point = path[k % pointCount];
    const tangent = normalize(
      subtract(
        path[isClosed ? (k + 1) % pointCount : min(pointCount - 1, k + 1)],
        path[isClosed ? (k - 1 + pointCount) % pointCount : max(0, k - 1)],
      ),
    );
    const normalAxis = (previousAxis = normalize(
      previousAxis
        ? addScaled(previousAxis, tangent, -(previousAxis[0] * tangent[0] + previousAxis[1] * tangent[1] + previousAxis[2] * tangent[2]))
        : cross(tangent, abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
    ));
    const binormal = cross(tangent, normalAxis);
    const ringRadius = typeof radius == 'function' ? radius(k / (pointCount - 1)) : radius;
    const ring = [];
    for (let s = 0; s <= sides; s++) {
      const angle = (s / sides) * 2 * PI;
      const outward = addScaled([normalAxis[0] * cos(angle), normalAxis[1] * cos(angle), normalAxis[2] * cos(angle)], binormal, sin(angle));
      ring.push(addVertex(mesh, addScaled(point, outward, ringRadius), outward));
    }
    if (previousRing) {
      for (let s = 0; s < sides; s++) {
        mesh.indices.push(previousRing[s], previousRing[s + 1], ring[s + 1], previousRing[s], ring[s + 1], ring[s]);
      }
    }
    previousRing = ring;
  }
}

/** тело вращения вокруг оси z */
export function addRevolved(mesh: CockpitMesh, profile: number[][], segments = 20, center = [0, 0, 0]) {
  for (let i = 0; i < profile.length - 1; i++) {
    const from = profile[i];
    const to = profile[i + 1];
    const profileNormal = normalize([to[1] - from[1], 0, -(to[0] - from[0])]);
    let previousPair: number[] | undefined;
    for (let s = 0; s <= segments; s++) {
      const angle = (s / segments) * 2 * PI;
      const sinAngle = sin(angle);
      const cosAngle = cos(angle);
      const normal = [cosAngle * profileNormal[0], sinAngle * profileNormal[0], profileNormal[2]];
      const pair = [
        addVertex(mesh, [center[0] + cosAngle * from[0], center[1] + sinAngle * from[0], center[2] + from[1]], normal),
        addVertex(mesh, [center[0] + cosAngle * to[0], center[1] + sinAngle * to[0], center[2] + to[1]], normal),
      ];
      if (previousPair) {
        mesh.indices.push(previousPair[0], pair[0], pair[1], previousPair[0], pair[1], previousPair[1]);
      }
      previousPair = pair;
    }
  }
}
