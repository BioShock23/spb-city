import { addBalustrade, addColumn, addPediment, addWindow, trimWhite } from './kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { Color, MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** ряд окон: украшение t фронтон, a лучок, x через один, b полка, k замковый камень, s без подоконника */
export type FloorRow = [y: number, width: number, height: number, archRise?: number, ornament?: string | number];

/** пояс вдоль стены */
export type FacadeBelt = [y: number, height: number, depth: number, color?: Color, faces?: number];

/** описание фасада */
export interface FacadeSpec {
  wallHeight: number;
  wallColor: Color;
  depth?: number;
  bayWidth?: number;
  /** цвет наличников и поясов */
  w?: Color;
  floorRows?: FloorRow[];
  belt?: FacadeBelt[];
  startMargin?: number;
  endMargin?: number;
  /** какие окна пропустить */
  skip?: (offset: number, bayIndex: number, bayCount: number) => unknown;
  /** скат до конька на высоте z, a и b: крайние точки конька */
  slope?: { z: number; roofColor?: Color; a?: number[]; b?: number[] };
  /** глубина дома за фасадом */
  back?: number;
  roof?: Color;
  plinth?: [height: number, color: Color];
  windowSegments?: number;
  windowFrameWidth?: number;
  uv?: number[];
  cols?: [from: number, to: number, y: number, height: number, radius: number, spacing: number];
  cap?: Color;
  hasBalustrade?: number | boolean;
}

/** готовый фасад: go ставит построитель в точку вдоль стены, at: середины окон */
export type Facade = ReturnType<typeof buildFacade>;

/** фасад вдоль ломаной: этажи, окна, пояса, крыша, колонны */
export function buildFacade(builder: MeshBuilder, line: number[][], spec: FacadeSpec) {
  const {
    wallHeight,
    depth = 0.4,
    wallColor,
    bayWidth = 3.8,
    w: trimColor = trimWhite,
    floorRows = [],
    belt: belts = [],
    startMargin = 0.4,
    endMargin = 0.4,
    skip: skipBay,
  } = spec;
  const pointCount = line.length;
  const runs = [0];
  const directions: number[][] = [];
  for (let i = 0; i < pointCount - 1; i++) {
    const segmentLength = vectorLength(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    runs.push(runs[i] + segmentLength);
    directions.push([(line[i + 1][0] - line[i][0]) / segmentLength, (line[i + 1][1] - line[i][1]) / segmentLength]);
  }
  const totalLength = runs[pointCount - 1];
  const offsetLine = (offset: number) =>
    line.map((point: number[], i: number) => {
      const dirIn = directions[Math.max(0, i - 1)];
      const dirOut = directions[Math.min(pointCount - 2, i)];
      const normalX = dirIn[1] + dirOut[1];
      const normalY = -dirIn[0] - dirOut[0];
      const miterScale = 2 / (normalX * normalX + normalY * normalY);
      return [point[0] + normalX * miterScale * offset, point[1] + normalY * miterScale * offset];
    });
  const addStrip = (innerOffset: number, outerOffset: number, bottom: number, topY: number, color: Color, material = 15, faces = 3) => {
    builder.at(0, 0, 0);
    const innerLine = offsetLine(innerOffset);
    const outerLine = offsetLine(outerOffset);
    for (let i = 0; i < pointCount - 1; i++) {
      const [normalX, normalY] = [directions[i][1], directions[i][0]];
      const stripVertex = (point: number[], y: number, nx: number, ny: number, nz: number, run: number) => builder.addVertex(point[0], y, -point[1], nx, ny, nz, material, color, run, y);
      builder.addQuad(
        stripVertex(outerLine[i], bottom, normalX, 0, normalY, runs[i]),
        stripVertex(outerLine[i + 1], bottom, normalX, 0, normalY, runs[i + 1]),
        stripVertex(outerLine[i + 1], topY, normalX, 0, normalY, runs[i + 1]),
        stripVertex(outerLine[i], topY, normalX, 0, normalY, runs[i]),
      );
      if (faces & 1) {
        builder.addQuad(
          stripVertex(outerLine[i], topY, 0, 1, 0, 0),
          stripVertex(outerLine[i + 1], topY, 0, 1, 0, 0),
          stripVertex(innerLine[i + 1], topY, 0, 1, 0, 0),
          stripVertex(innerLine[i], topY, 0, 1, 0, 0),
        );
      }
      if (faces & 2) {
        builder.addQuad(
          stripVertex(innerLine[i], bottom, 0, -1, 0, 0),
          stripVertex(innerLine[i + 1], bottom, 0, -1, 0, 0),
          stripVertex(outerLine[i + 1], bottom, 0, -1, 0, 0),
          stripVertex(outerLine[i], bottom, 0, -1, 0, 0),
        );
      }
    }
    if (!(faces & 4)) {
      for (const [index, sign] of [
        [0, -1],
        [pointCount - 1, 1],
      ]) {
        const direction = directions[Math.min(index, pointCount - 2)];
        const endVertex = (point: number[], y: number) =>
          builder.addVertex(point[0], y, -point[1], direction[0] * sign, 0, -direction[1] * sign, material, color, y, 0);
        const corners = [
          endVertex(innerLine[index], bottom),
          endVertex(outerLine[index], bottom),
          endVertex(outerLine[index], topY),
          endVertex(innerLine[index], topY),
        ];
        if (sign < 0) {
          builder.addQuad(...(corners as [number, number, number, number]));
        } else {
          builder.addQuad(corners[1], corners[0], corners[3], corners[2]);
        }
      }
    }
  };
  const goToRun = (run: number) => {
    let i = 0;
    for (; i < pointCount - 2 && run > runs[i + 1];) {
      i++;
    }
    const offset = run - runs[i];
    const direction = directions[i];
    builder.at(
      line[i][0] + direction[0] * offset,
      line[i][1] + direction[1] * offset,
      (Math.atan2(direction[1], direction[0]) * 180) / Math.PI,
    );
  };
  if (spec.slope) {
    addStrip(-0.5, depth, 0, wallHeight, wallColor, 15, 1);
    const backLine = offsetLine(-spec.back!);
    const eaveLine = offsetLine(-0.4);
    const { z: ridgeZ, roofColor = [126, 122, 118] } = spec.slope;
    const eaveZ = wallHeight - 0.4;
    if (spec.slope.a) {
      backLine[0] = spec.slope.a;
    }
    if (spec.slope.b) {
      backLine[pointCount - 1] = spec.slope.b;
    }
    builder.at(0, 0, 0);
    for (let i = 0; i < pointCount - 1; i++) {
      const roofVertex = (point: number[], y: number, u: number) =>
        builder.addVertex(point[0], y, -point[1], -directions[i][1] * 0.4, 0.92, -directions[i][0] * 0.4, 3, roofColor, runs[i] * 0 + u, y);
      builder.addQuad(
        roofVertex(eaveLine[i], eaveZ, runs[i]),
        roofVertex(eaveLine[i + 1], eaveZ, runs[i + 1]),
        roofVertex(backLine[i + 1], ridgeZ, runs[i + 1]),
        roofVertex(backLine[i], ridgeZ, runs[i]),
      );
    }
    for (const [index, sign] of [
      [0, -1],
      [pointCount - 1, 1],
    ]) {
      const direction = directions[Math.min(index, pointCount - 2)];
      const gableVertex = (point: number[], y: number) =>
        builder.addVertex(point[0], y, -point[1], direction[0] * sign, 0, -direction[1] * sign, 15, [104, 101, 98], y, 0);
      const corners = [
        gableVertex(backLine[index], ridgeZ - 1.5),
        gableVertex(eaveLine[index], ridgeZ - 1.5),
        gableVertex(eaveLine[index], eaveZ),
        gableVertex(backLine[index], ridgeZ),
      ];
      if (sign < 0) {
        builder.addQuad(...(corners as [number, number, number, number]));
      } else {
        builder.addQuad(corners[1], corners[0], corners[3], corners[2]);
      }
    }
  } else if (spec.back) {
    addStrip(-spec.back, depth, 0, wallHeight, wallColor, 15, spec.roof ? 4 : 1);
    if (spec.roof) {
      addStrip(-spec.back, depth, wallHeight - 0.02, wallHeight, spec.roof, 3, 5);
    }
    builder.at(0, 0, 0);
    const backLine = offsetLine(-spec.back!);
    for (let i = 0; i < pointCount - 1; i++) {
      const backVertex = (point: number[], y: number) =>
        builder.addVertex(point[0], y, -point[1], -directions[i][1], 0, -directions[i][0], 15, wallColor, 0, y);
      builder.addQuad(
        backVertex(backLine[i + 1], wallHeight - 14),
        backVertex(backLine[i], wallHeight - 14),
        backVertex(backLine[i], wallHeight),
        backVertex(backLine[i + 1], wallHeight),
      );
    }
  } else {
    addStrip(0, depth, 0, wallHeight, wallColor, 15, 1);
  }
  if (spec.plinth) {
    addStrip(0, depth + 0.14, 0, spec.plinth[0], spec.plinth[1], 2, 1);
  }
  for (const [beltY, beltHeight, beltDepth, beltColor = trimColor, beltFaces = 3] of belts) {
    addStrip(0, depth + beltDepth, beltY, beltY + beltHeight, beltColor, 15, beltFaces);
  }
  const breaks = [0];
  for (let i = 1; i < pointCount - 1; i++) {
    if (directions[i - 1][0] * directions[i][0] + directions[i - 1][1] * directions[i][1] < 0.93) {
      breaks.push(runs[i]);
    }
  }
  breaks.push(totalLength);
  const bayCenters: number[] = [];
  for (let i = 0; i < breaks.length - 1; i++) {
    const from = breaks[i] + (i ? 0.9 : startMargin);
    const to = breaks[i + 1] - (i < breaks.length - 2 ? 0.9 : endMargin);
    if (to - from < 2.4) {
      continue;
    }
    const bayCount = Math.max(1, Math.round((to - from) / bayWidth));
    const spacing = (to - from) / bayCount;
    for (let k = 0; k < bayCount; k++) {
      const center = from + (k + 0.5) * spacing;
      if (!(skipBay && skipBay(center, k, bayCount))) {
        bayCenters.push(center);
        goToRun(center);
        for (const [floorY, windowWidth, windowHeight, archRise = 0, ornament = 0] of floorRows) {
          addWindow(builder, 0, floorY, windowWidth, windowHeight, depth, {
            r: archRise,
            segments: spec.windowSegments,
            uv: spec.uv || [2, windowHeight > 2.6 ? 4 : 3],
            frameWidth: spec.windowFrameWidth ?? 0.22,
            frameColor: trimColor,
            sill: ornament !== 's',
            depth: 0.1,
          });
          if (ornament == 't' || ornament == 'a' || ornament == 'x') {
            addWallSlab(builder, 0, floorY + windowHeight + 0.3, windowWidth + 0.9, 0.2, depth, depth + 0.32, trimColor);
            addPediment(
              builder,
              0,
              floorY + windowHeight + 0.5,
              windowWidth + 1,
              0.62,
              depth,
              depth + 0.28,
              trimColor,
              ornament == 'a' || (ornament == 'x' && k & 1),
            );
          } else if (ornament == 'b') {
            addWallSlab(builder, 0, floorY + windowHeight + 0.35, windowWidth + 0.9, 0.28, depth, depth + 0.36, trimColor);
          } else if (ornament == 'k') {
            addWallSlab(builder, 0, floorY + windowHeight + (archRise ? 0.02 : 0.05), 0.5, 0.62, depth, depth + 0.24, trimColor);
          }
        }
      }
    }
  }
  if (spec.cols) {
    const [fromRun, toRun, columnY, columnHeight, radius, columnSpacing] = spec.cols;
    const columnCount = Math.round((toRun - fromRun) / columnSpacing);
    for (let k = 0; k <= columnCount; k++) {
      goToRun(fromRun + ((toRun - fromRun) * k) / columnCount);
      addColumn(builder, 0, columnY, depth + radius * 1.05, radius, columnHeight, trimColor, spec.cap || trimColor);
    }
  }
  if (spec.hasBalustrade) {
    builder.at(0, 0, 0);
    for (let i = 0; i < pointCount - 1; i++) {
      goToRun((runs[i] + runs[i + 1]) / 2);
      const halfLength = (runs[i + 1] - runs[i]) / 2;
      addBalustrade(builder, -halfLength, halfLength, wallHeight, 0.1, trimColor, 1, 0.6);
    }
  }
  return {
    go: goToRun,
    strip: addStrip,
    at: bayCenters,
    totalLength,
  };
}
