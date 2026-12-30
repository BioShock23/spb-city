import { addFootballPitch } from './football-pitch.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';
/** стадион на Крестовском острове */
export function addKrestovskyStadium(mesh: MeshBuilder) {
  mesh.at(-5311.9, 3780.6, 0);
  const roofSilver = [196, 203, 209];
  mesh
    .lathe(
      0,
      0,
      0,
      [
        [172, 0],
        [159, 7],
      ],
      9,
      [66, 80, 42],
      {
        segments: 96,
      },
    )
    .lathe(
      0,
      0,
      0,
      [
        [159, 7],
        [158.6, 7.35],
        [124, 7.4],
      ],
      2,
      [176, 174, 168],
      {
        segments: 96,
      },
    )
    .lathe(
      0,
      7,
      0,
      [
        [125, 0],
        [125, 15],
      ],
      18,
      [70, 92, 110],
      {
        alpha: 240,
        segments: 96,
        uv: 'turn',
        uRepeats: 144,
        vRepeats: 3,
      },
    )
    .lathe(
      0,
      19,
      0,
      [
        [126, 0],
        [131, 2],
        [138, 8],
        [145, 17],
        [149, 25],
      ],
      43,
      [166, 172, 178],
      {
        segments: 96,
        uv: 'turn',
        uRepeats: 144,
        vRepeats: 9,
      },
    )
    .lathe(
      0,
      44,
      0,
      [
        [149, 0],
        [153.5, 0.6],
        [154, 2],
        [151, 3],
      ],
      43,
      [84, 90, 98],
      {
        segments: 96,
        uv: 'turn',
        uRepeats: 96,
        vRepeats: 1,
      },
    )
    .lathe(
      0,
      47,
      0,
      [
        [151, 0],
        [130, 4.6],
        [112, 8.5],
        [96, 10.4],
        [94, 11],
      ],
      43,
      roofSilver,
      {
        segments: 96,
        uv: 'turn',
        uRepeats: 144,
        vRepeats: 8,
      },
    )
    .lathe(
      0,
      57.6,
      0,
      [
        [94, 0],
        [60, 3.2],
        [30, 4.6],
        [0.01, 5],
      ],
      43,
      [214, 220, 226],
      {
        segments: 72,
        uv: 'turn',
        uRepeats: 72,
        vRepeats: 9,
      },
    );
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    mesh.bar(cosA * 134, 7, sinA * 134, cosA * 136, 25, sinA * 136, 0.8, 17, [226, 230, 233]);
    for (const offset of [-0.022, 0.022]) {
      mesh.bar(
        Math.cos(angle + offset) * 144.4,
        34.4,
        Math.sin(angle + offset) * 144.4,
        Math.cos(angle + offset) * 145.6,
        36.6,
        Math.sin(angle + offset) * 145.6,
        0.9,
        17,
        [40, 46, 54],
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const mastTop: Vec3 = [cosA * 131, 110, sinA * 131];
    mesh.bar(cosA * 112, 54, sinA * 112, ...mastTop, 2.1, 17, [236, 238, 240], 0.7);
    for (const [stayRadius, stayY, stayAngle] of [
      [46, 61.5, -0.16],
      [46, 61.5, 0.16],
      [70, 60.2, 0],
    ]) {
      mesh.bar(
        ...mastTop,
        Math.cos(angle + stayAngle) * stayRadius,
        stayY,
        Math.sin(angle + stayAngle) * stayRadius,
        0.22,
        17,
        [214, 218, 222],
      );
    }
    for (const spread of [-0.12, 0.12]) {
      mesh.bar(...mastTop, Math.cos(angle + spread) * 149, 47.5, Math.sin(angle + spread) * 149, 0.22, 17, [214, 218, 222]);
    }
    mesh.ball(...mastTop, 1, 1, 1, 19, [255, 80, 60]);
  }
  if (mesh.round) {
    mesh.round(0, 0, 125);
  }
  addFootballPitch(mesh, { x: -5334.5, y: 3572, turn: 84.1, pitchLength: 135, pitchWidth: 82 });
}
