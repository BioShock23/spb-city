import type { windSample } from '../../weather/wind.ts';
import type { ClothView } from './cloth-mesh.ts';
import type { ClothInstallation, ClothRod, ClothSheet } from './parts.ts';

/** переносит полотна, верёвки и шесты в вершины меша */
export function createInstallationWriter(view: ClothView, wind: typeof windSample) {
  const { positions, normals } = view;
  const setRodRing = (rod: ClothRod, pointIndex: number, x: number, y: number, z: number, radius: number) => {
    for (let k = 0; k < 4; k++) {
      const angle = (k * Math.PI) / 2 + Math.PI / 4;
      const i3 = (rod.firstVertex + pointIndex * 4 + k) * 3;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      if (rod.isHorizontal) {
        positions[i3] = x - view.originX;
        positions[i3 + 1] = y + cosA * radius;
        positions[i3 + 2] = z - view.originZ + sinA * radius;
        normals[i3] = 0;
        normals[i3 + 1] = cosA;
        normals[i3 + 2] = sinA;
      } else {
        positions[i3] = x - view.originX + cosA * radius;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z - view.originZ + sinA * radius;
        normals[i3] = cosA;
        normals[i3 + 1] = 0;
        normals[i3 + 2] = sinA;
      }
    }
  };
  function writeSheetMesh(sheet: ClothSheet) {
    const { positions: points, columns, rows } = sheet;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const source = (j * columns + i) * 3;
        const target = sheet.firstVertex * 3 + source;
        const left = i ? source - 3 : source;
        const right = i < columns - 1 ? source + 3 : source;
        const up = j ? source - columns * 3 : source;
        const down = j < rows - 1 ? source + columns * 3 : source;
        const ax = points[right] - points[left];
        const ay = points[right + 1] - points[left + 1];
        const az = points[right + 2] - points[left + 2];
        const bx = points[down] - points[up];
        const by = points[down + 1] - points[up + 1];
        const bz = points[down + 2] - points[up + 2];
        positions[target] = points[source] - view.originX;
        positions[target + 1] = points[source + 1];
        positions[target + 2] = points[source + 2] - view.originZ;
        normals[target] = ay * bz - az * by;
        normals[target + 1] = az * bx - ax * bz;
        normals[target + 2] = ax * by - ay * bx;
      }
    }
  }
  function writeRods(installation: ClothInstallation) {
    const rodList = installation.r;
    const sheet = installation.sheets[0];
    const mount = installation.mount!;
    if (installation.kind == 11) {
      const sinH = Math.sin(mount[2]);
      const cosH = Math.cos(mount[2]);
      for (const end of [0, 1]) {
        const offset = end ? 2.5 : -2.5;
        setRodRing(rodList[end], 0, mount[0] + sinH * offset, 0.1, -(mount[1] + cosH * offset), 0.035);
        setRodRing(rodList[end], 1, mount[0] + sinH * offset, 2.02, -(mount[1] + cosH * offset), 0.03);
      }
      for (let i = 0; i < 9; i++) {
        const s = i / 4 - 1;
        const sag = 1 - s * s;
        setRodRing(
          rodList[2],
          i,
          mount[0] + sinH * s * 2.5 + wind.x * 0.008 * sag,
          1.96 - 0.16 * sag,
          -(mount[1] + cosH * s * 2.5) - wind.y * 0.008 * sag,
          0.006,
        );
      }
    } else {
      const points = sheet.positions;
      const columns = sheet.columns;
      const lastRowStart = (sheet.rows - 1) * columns;
      const cornerIndices = [0, columns - 1, lastRowStart, lastRowStart + columns - 1];
      for (let i = 0; i < 4; i++) {
        const i3 = cornerIndices[i] * 3;
        const endOffset = i & 1 ? 2 : 0;
        const anchorHeight = mount[4] + (i < 2 ? 0.5 : -0.7);
        const rod = rodList[i];
        setRodRing(rod, 0, mount[endOffset], anchorHeight, -mount[endOffset + 1], 0.011);
        if (i < 2) {
          setRodRing(
            rod,
            1,
            (points[i3] + mount[endOffset]) / 2,
            (points[i3 + 1] + anchorHeight) / 2 - 0.03,
            (points[i3 + 2] - mount[endOffset + 1]) / 2,
            0.011,
          );
        }
        setRodRing(rod, i < 2 ? 2 : 1, points[i3], points[i3 + 1], points[i3 + 2], 0.011);
      }
    }
  }
  return { writeSheetMesh, writeRods };
}
