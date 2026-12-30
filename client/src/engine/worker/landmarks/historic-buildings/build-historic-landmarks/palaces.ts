import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { whiteStone } from '../kit.ts';
import { addPortico } from './portico.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** пилястры и балюстрада Мраморного дворца */
export const addMarblePalaceFacades = (mesh: MeshBuilder) => {
  for (const [ax, ay, bx, by] of [
    [554, 692, 631, 735],
    [590, 630, 554, 692],
    [660, 663, 590, 630],
    [648, 691, 660, 663],
    [625, 679, 648, 691],
    [612, 703, 625, 679],
    [638, 717, 612, 703],
    [631, 735, 638, 717],
  ]) {
    const sideLength = vectorLength(bx - ax, by - ay);
    const bayCount = Math.max(2, Math.round(sideLength / 5.2));
    mesh.at((ax + bx) / 2, (ay + by) / 2, (Math.atan2(ay - by, ax - bx) * 180) / Math.PI);
    for (let i = 0; i <= bayCount; i++) {
      const x = (i / bayCount - 0.5) * (sideLength - 1.6);
      mesh
        .box(x, 5.7, 0.12, 1, 10, 0.36, 15, [206, 150, 140])
        .box(x, 15.4, 0.16, 1.3, 0.7, 0.5, 15, [222, 216, 206])
        .box(x, 5.3, 0.16, 1.3, 0.5, 0.5, 15, [222, 216, 206]);
    }
    mesh.box(0, 16.2, 0.2, sideLength + 0.6, 0.5, 0.8, 15, [214, 208, 198]).box(0, 18.4, 0.1, sideLength, 0.3, 0.4, 15, [214, 208, 198]);
    for (let i = 0; i <= bayCount * 2; i++) {
      mesh.box((i / bayCount / 2 - 0.5) * (sideLength - 1), 17.4, 0.1, 0.28, 1.1, 0.28, 15, [214, 208, 198]);
    }
  }
};

/** Таврический дворец: портик и купол */
export const addTauridePalace = (mesh: MeshBuilder) => {
  addPortico(mesh, 3354.4, 1016, 90, {
    columnCount: 6,
    w: 22,
    arcadeHeight: 0,
    columnHeight: 10.5,
    depth: 4.4,
    wallColor: [240, 208, 130],
    r: 0.8,
    pedimentHeight: 4,
  });
  mesh.at(3354.4, 1000, 0);
  mesh.box(0, 9, 0, 24, 4, 24, 15, [240, 208, 130]).box(0, 13, 0, 25, 0.8, 25, 15, whiteStone);
  mesh
    .lathe(
      0,
      13.8,
      0,
      [
        [10, 0],
        [10, 6],
        [10.7, 6.3],
        [10.7, 6.8],
        [10.2, 7],
      ],
      15,
      [240, 208, 130],
      {
        segments: 40,
      },
    )
    .dome(0, 20.8, 0, 10, 6.4, 3, [92, 128, 108], {
      segments: 40,
    });
  for (let i = 0; i < 12; i++) {
    mesh.lathe(
      0,
      15,
      0,
      [
        [10.06, 0],
        [10.06, 3.6],
      ],
      18,
      [52, 58, 68],
      {
        segments: 2,
        startAngle: (i * Math.PI) / 6 + 0.18,
        arc: 0.16,
      },
    );
  }
};

/** портик Академии наук */
export const addAcademyOfSciencesPortico = (mesh: MeshBuilder) => {
  addPortico(mesh, -714.05, 192.3, -55.8, {
    columnCount: 8,
    w: 30,
    arcadeHeight: 4.6,
    columnHeight: 9.6,
    depth: 4.4,
    wallColor: [232, 204, 132],
    r: 0.7,
    pedimentHeight: 4.2,
    arc: 7,
  });
};
