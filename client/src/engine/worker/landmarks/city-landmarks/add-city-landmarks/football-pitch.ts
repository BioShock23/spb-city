import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
export interface FootballPitch {
  x: number;
  y: number;
  turn: number;
  pitchLength: number;
  pitchWidth: number;
}

/** футбольное поле с разметкой и воротами */
export function addFootballPitch(mesh: MeshBuilder, { x, y, turn, pitchLength, pitchWidth }: FootballPitch) {
  mesh.at(x, y, turn).box(0, 1, 0, pitchLength, 0.45, pitchWidth, 9, [62, 84, 38]);
  const lineWhite = [232, 236, 228];
  const addLine = (x: number, z: number, sizeX: number, sizeZ: number) => mesh.box(x, 1.4, z, sizeX, 0.1, sizeZ, 15, lineWhite);
  for (const side of [1, -1]) {
    addLine(0, side * 34, 105, 0.25);
    addLine(side * 52.5, 0, 0.25, 68);
    addLine(side * 36, 0, 0.25, 40.3);
    addLine(side * 47, 0, 0.25, 18.3);
    for (const flank of [1, -1]) {
      addLine(side * 44.25, flank * 20.15, 16.5, 0.25);
      addLine(side * 49.75, flank * 9.15, 5.5, 0.25);
    }
    mesh
      .bar(side * 52.6, 1.2, -3.66, side * 52.6, 3.65, -3.66, 0.07, 15, lineWhite)
      .bar(side * 52.6, 1.2, 3.66, side * 52.6, 3.65, 3.66, 0.07, 15, lineWhite)
      .bar(side * 52.6, 3.65, -3.66, side * 52.6, 3.65, 3.66, 0.07, 15, lineWhite);
  }
  addLine(0, 0, 0.25, 68);
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * 6.2832;
    const nextAngle = ((i + 1) / 32) * 6.2832;
    mesh.bar(
      Math.cos(angle) * 9.15,
      1.42,
      Math.sin(angle) * 9.15,
      Math.cos(nextAngle) * 9.15,
      1.42,
      Math.sin(nextAngle) * 9.15,
      0.11,
      15,
      lineWhite,
    );
  }
}
