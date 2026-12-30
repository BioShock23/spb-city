import { vectorLength } from '../../../shared/math/vector-length.ts';
import { ESCALATOR_SLOPE } from './kit.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** человек на станции или в вагоне: место, поворот и поза */
export interface StationPerson {
  x: number;
  y: number;
  z: number;
  r: number;
  materialId?: number;
  scale?: number;
  sit?: Flag;
  /** место на эскалаторе; знак: куда едет */
  a?: number;
  lastTravelled?: number;
}

type PersonOptions = Omit<StationPerson, 'x' | 'y' | 'z' | 'r'>;

interface SweepOptions {
  transform?: (x: number, y: number, z: number) => number[];
  flat?: Flag;
}

/** построитель сетки интерьера: боксы, квады, вытяжки, тела вращения */
export class StationMeshBuilder {
  declare positions: number[];
  declare normals: number[];
  declare colors: number[];
  declare uvs: number[];
  declare indices: number[];
  declare vertexCount: number;
  declare people?: StationPerson[];
  declare standingPeople?: number[][];

  constructor() {
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.uvs = [];
    this.indices = [];
    this.vertexCount = 0;
  }
  addVertex(x: number, y: number, z: number, normalX: number, normalY: number, normalZ: number, materialId: number, color: number[], u = 0, v = 0, extra = 0) {
    this.positions.push(x, y, z, materialId);
    this.normals.push(normalX, normalY, normalZ);
    this.colors.push(color[0], color[1], color[2], extra);
    this.uvs.push(u, v);
    return this.vertexCount++;
  }
  addQuad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }
  box(x: number, y: number, z: number, width: number, height: number, depth: number, materialId: number, color: number[], extra = 0) {
    const halfWidth = width / 2;
    const halfDepth = depth / 2;
    const faceNormals = [
      [0, 0, 1],
      [0, 0, -1],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
    ];
    for (const [normalX, normalY, normalZ] of faceNormals) {
      const tangent = normalY ? [1, 0, 0] : [normalZ, 0, -normalX];
      const bitangent = normalY ? [0, 0, 1] : [0, 1, 0];
      const corners = [];
      for (const [cu, cv] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const offsetX = (normalX + tangent[0] * cu + bitangent[0] * cv) * halfWidth;
        const offsetY = ((normalY + bitangent[1] * cv) * height) / 2;
        const offsetZ = (normalZ + tangent[2] * cu + bitangent[2] * cv) * halfDepth;
        corners.push(
          this.addVertex(
            x + offsetX,
            y + height / 2 + offsetY,
            z + offsetZ,
            normalX,
            normalY,
            normalZ,
            materialId,
            color,
            tangent[0] * cu * halfWidth + tangent[2] * cu * halfDepth,
            normalY ? offsetZ : offsetY + height / 2,
            extra,
          ),
        );
      }
      this.addQuad(...(corners as [number, number, number, number]));
    }
    return this;
  }
  quad(points: number[][], normal: number[], materialId: number, color: number[], uvs?: number[][], extra = 0) {
    this.addQuad(
      ...(points.map((point, i: number) =>
        this.addVertex(
          point[0],
          point[1],
          point[2],
          normal[0],
          normal[1],
          normal[2],
          materialId,
          color,
          uvs ? uvs[i][0] : point[2],
          uvs ? uvs[i][1] : point[1],
          extra,
        ),
      ) as [number, number, number, number]),
    );
    return this;
  }
  sweep(profile: number[][], z0: number, z1: number, materialId: number, color: number[], insideX: number, insideY: number, slices = 1, options: SweepOptions = {}) {
    const transform = options.transform || ((px: number, py: number, pz: number) => [px, py, pz]);
    let run = 0;
    for (let i = 0; i < profile.length - 1; i++) {
      const [x0, y0] = profile[i];
      const [x1, y1] = profile[i + 1];
      const edgeLength = vectorLength(x1 - x0, y1 - y0) || 1;
      const normalAt = (index: number) => {
        const previous = profile[Math.max(0, index - 1)];
        const next = profile[Math.min(profile.length - 1, index + 1)];
        const nx = -(next[1] - previous[1]);
        const ny = next[0] - previous[0];
        let normalLength = vectorLength(nx, ny) || 1;
        if (nx * (insideX - profile[index][0]) + ny * (insideY - profile[index][1]) < 0) {
          normalLength = -normalLength;
        }
        return [nx / normalLength, ny / normalLength];
      };
      const startNormal = options.flat ? null : normalAt(i);
      const endNormal = options.flat ? null : normalAt(i + 1);
      let flatNormal: number[] | undefined;
      if (options.flat) {
        let fx = -(y1 - y0) / edgeLength;
        let fy = (x1 - x0) / edgeLength;
        if (fx * (insideX - x0) + fy * (insideY - y0) < 0) {
          fx = -fx;
          fy = -fy;
        }
        flatNormal = [fx, fy];
      }
      for (let slice = 0; slice < slices; slice++) {
        const za = z0 + ((z1 - z0) * slice) / slices;
        const zb = z0 + ((z1 - z0) * (slice + 1)) / slices;
        const addPoint = (vx: number, vy: number, vz: number, normal2: number[], u: number) => {
          const position = transform(vx, vy, vz);
          const slopeZ = options.transform ? -normal2[1] * ESCALATOR_SLOPE : 0;
          const slopeLength = vectorLength(1, slopeZ);
          return this.addVertex(
            position[0],
            position[1],
            position[2],
            normal2[0] / slopeLength,
            normal2[1] / slopeLength,
            slopeZ / slopeLength,
            materialId,
            color,
            vz,
            u,
          );
        };
        this.addQuad(
          addPoint(x0, y0, za, flatNormal || startNormal!, run),
          addPoint(x0, y0, zb, flatNormal || startNormal!, run),
          addPoint(x1, y1, zb, flatNormal || endNormal!, run + edgeLength),
          addPoint(x1, y1, za, flatNormal || endNormal!, run + edgeLength),
        );
      }
      run += edgeLength;
    }
    return this;
  }
  lathe(cx: number, cy: number, cz: number, latheProfile: number[][], materialId2: number, color2: number[], segments = 16, extra2 = 0, scaleX = 1, scaleZ = 1) {
    let previousRing: number[] | undefined;
    latheProfile.forEach(([radius, height], ringIndex: number) => {
      const before = latheProfile[Math.max(0, ringIndex - 1)];
      const after = latheProfile[Math.min(latheProfile.length - 1, ringIndex + 1)];
      const dy = after[1] - before[1];
      const dr = before[0] - after[0];
      const slopeSize = vectorLength(dy, dr) || 1;
      const ring = [];
      for (let segment = 0; segment <= segments; segment++) {
        const angle = (segment / segments) * 2 * Math.PI;
        ring.push(
          this.addVertex(
            cx + Math.cos(angle) * radius * scaleX,
            cy + height,
            cz + Math.sin(angle) * radius * scaleZ,
            (Math.cos(angle) * dy) / slopeSize,
            dr / slopeSize,
            (Math.sin(angle) * dy) / slopeSize,
            materialId2,
            color2,
            (segment / segments) * radius * 6.28,
            height,
            extra2,
          ),
        );
      }
      if (previousRing) {
        for (let face = 0; face < segments; face++) {
          this.addQuad(previousRing[face], previousRing[face + 1], ring[face + 1], ring[face]);
        }
      }
      previousRing = ring;
    });
    return this;
  }
  man(x: number, y: number, z: number, yaw: number, colors: number[][], options: PersonOptions = {}) {
    if (!options.materialId && !options.sit) {
      (this.standingPeople ??= []).push([x, z]);
    }
    (this.people ??= []).push({
      x,
      y,
      z,
      r: yaw,
      ...options,
    });
    return this;
  }
}
