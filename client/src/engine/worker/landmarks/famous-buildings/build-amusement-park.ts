import { darkGlass } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** аттракционы: колесо обозрения, вышка, карусель, качели, киоски */
export function buildAmusementPark(builder: MeshBuilder) {
  const white = [226, 230, 234];
  const blue = [58, 96, 176];
  const yellow = [238, 190, 60];
  const red = [206, 62, 54];
  const green = [88, 176, 92];
  const fullTurn = 6.2832;
  {
    builder.at(-3470, 3731.4, 90);
    const wheelRadius = 26;
    const hubHeight = 30;
    const segments = 30;
    for (const side of [-1, 1]) {
      const rimPoints = [];
      for (let i = 0; i <= segments; i++) {
        rimPoints.push([
          Math.cos((i / segments) * fullTurn) * wheelRadius,
          hubHeight + Math.sin((i / segments) * fullTurn) * wheelRadius,
          side,
          0.16,
          0.16,
        ]);
      }
      builder.tube(rimPoints, 15, white, {
        segments: 4,
        sub: 1,
        open: 1,
      });
    }
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * fullTurn;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      builder.bar(
        cosA * wheelRadius,
        hubHeight + sinA * wheelRadius,
        -1,
        cosA * wheelRadius,
        hubHeight + sinA * wheelRadius,
        1,
        0.09,
        15,
        white,
      );
      if (i % 2) {
        builder.bar(0, hubHeight, 0, cosA * wheelRadius, hubHeight + sinA * wheelRadius, i % 4 > 1 ? 1 : -1, 0.07, 15, white);
      }
      const cabinX = cosA * (wheelRadius + 0.4);
      const cabinY = hubHeight + sinA * (wheelRadius + 0.4) - 1.7;
      builder.bar(cosA * wheelRadius, hubHeight + sinA * wheelRadius, 0, cabinX, cabinY + 0.8, 0, 0.12, 15, white);
      builder.ball(cabinX, cabinY, 0, 0.95, 1.1, 0.95, 18, [70, 92, 112], 6).box(cabinX, cabinY - 1.15, 0, 1.5, 0.45, 1.5, 15, white);
      builder.box(
        cosA * wheelRadius,
        hubHeight + sinA * wheelRadius - 0.15,
        1.2,
        0.3,
        0.3,
        0.12,
        19,
        [
          [255, 120, 190],
          [255, 220, 130],
          [130, 200, 255],
        ][i % 3],
      );
    }
    builder.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [0, 0],
      ],
      15,
      white,
      {
        segments: 3,
      },
    );
    for (const side of [-1, 1]) {
      for (const end of [1, -1]) {
        builder.bar(end * 12, 0, side * 8, 0, hubHeight, side * 1.6, 0.62, 15, white, 0.42);
      }
      builder.solid(12, side * 8, 2, 2).solid(-12, side * 8, 2, 2);
      addWheelHub(builder, 0, hubHeight, side * 1.75, 2.6, white, side);
    }
    builder.bar(0, hubHeight, -2.2, 0, hubHeight, 2.2, 0.9, 15, white).box(0, 0, 0, 16, 1.1, 7, 2, [150, 146, 140]).solid(0, 0, 16, 7);
  }
  {
    builder.at(-3677.9, 3738.8, -22);
    const towerHeight = 46;
    for (const endX of [1, -1]) {
      for (const endZ of [1, -1]) {
        builder.bar(endX * 1.1, 0, endZ * 1.1, endX * 1.1, towerHeight, endZ * 1.1, 0.17, 15, white);
      }
    }
    for (let level = 0; level < 15; level++) {
      for (const face of [1, -1]) {
        const y = level * 3.05;
        const slant = level & 1 ? 1 : -1;
        const color = level & 2 ? red : white;
        builder
          .bar(-slant * 1.1, y, face * 1.1, slant * 1.1, y + 3.05, face * 1.1, 0.08, 15, color)
          .bar(face * 1.1, y, -slant * 1.1, face * 1.1, y + 3.05, slant * 1.1, 0.08, 15, color);
      }
    }
    builder
      .lathe(
        0,
        towerHeight,
        0,
        [
          [1.9, 0],
          [1.9, 1.4],
          [0.2, 3.4],
        ],
        15,
        red,
        {
          segments: 8,
        },
      )
      .box(0, towerHeight + 3.2, 0, 0.6, 0.6, 0.6, 19, [255, 90, 80])
      .lathe(
        0,
        9,
        0,
        [
          [1.7, 0],
          [2.9, 0.2],
          [2.9, 0.9],
          [1.7, 1],
        ],
        15,
        yellow,
        {
          segments: 12,
        },
      );
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * fullTurn;
      builder.box(Math.cos(angle) * 3.1, 8.6, Math.sin(angle) * 3.1, 0.6, 1.7, 0.6, 15, blue);
    }
    builder.box(0, 0, 0, 7, 0.6, 7, 2, [150, 146, 140]).solid(0, 0, 4, 4);
  }
  {
    builder.at(-3545.4, 3752.4, 0);
    builder
      .lathe(
        0,
        0,
        0,
        [
          [5.4, 0],
          [5.4, 0.5],
        ],
        2,
        [150, 146, 140],
        {
          segments: 20,
        },
      )
      .lathe(
        0,
        0.5,
        0,
        [
          [1.1, 0],
          [0.8, 9],
        ],
        15,
        yellow,
        {
          segments: 10,
        },
      )
      .lathe(
        0,
        9.2,
        0,
        [
          [5.8, 0],
          [6, 0.3],
          [5.8, 1.3],
          [1.4, 2.9],
          [0.2, 4.2],
        ],
        15,
        red,
        {
          segments: 20,
        },
      );
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * fullTurn;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      builder.box(cosA * 5.9, 9.9, sinA * 5.9, 0.25, 0.25, 0.25, 19, [255, 220, 140]);
      if (!(i % 2)) {
        builder
          .bar(cosA * 5.2, 9.2, sinA * 5.2, cosA * 6.6, 3.4, sinA * 6.6, 0.035, 23, [90, 92, 96])
          .box(cosA * 6.6, 2.8, sinA * 6.6, 0.55, 0.6, 0.55, 15, i % 4 ? blue : green);
      }
    }
    builder.round(0, 0, 5.4);
  }
  {
    builder.at(-3345.6, 3675.1, 50);
    for (const side of [-3.4, 3.4]) {
      for (const end of [1, -1]) {
        builder.bar(end * 6, 0, side, 0, 17, side, 0.34, 15, blue);
      }
      builder.solid(6, side, 1, 1).solid(-6, side, 1, 1);
    }
    builder.bar(0, 17, -3.8, 0, 17, 3.8, 0.5, 15, yellow).bar(0, 17, 0, 9, 5.2, 0, 0.36, 15, white);
    const gondolaRing = [];
    for (let i = 0; i <= 16; i++) {
      const angle = (i / 16) * fullTurn;
      gondolaRing.push([9 + Math.cos(angle) * 2.6 * 0.8, 5 + Math.cos(angle) * 2.6 * 0.6, Math.sin(angle) * 2.6, 0.35, 0.35]);
    }
    builder.tube(gondolaRing, 15, red, {
      segments: 5,
      sub: 1,
      open: 1,
    });
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 4;
      const dx = Math.cos(angle) * 2.6;
      const dz = Math.sin(angle) * 2.6;
      builder.bar(9 - dx * 0.8, 5 - dx * 0.6, -dz, 9 + dx * 0.8, 5 + dx * 0.6, dz, 0.13, 15, white);
    }
    builder.lathe(
      0,
      0,
      0,
      [
        [7, 0],
        [7, 0.3],
      ],
      2,
      [150, 146, 140],
      {
        segments: 16,
      },
    );
  }
  [
    [-3352, 3703, 20],
    [-3365, 3707, 20],
    [-3402, 3752, 45],
    [-3428, 3716, -50],
    [-3456, 3757, 10],
    [-3372, 3727, -35],
    [-3416, 3700, 40],
    [-3440, 3705, 0],
  ].forEach(([x, y, yaw], index) => {
    builder.at(x, y, yaw);
    const color = [red, blue, yellow, green][index % 4];
    builder
      .box(0, 0, 0, 3.4, 2.5, 2.6, 15, [228, 224, 214])
      .box(0, 1.1, 1.32, 2.8, 1.1, 0.06, 18, darkGlass)
      .box(0, 1, 1.5, 3, 0.1, 0.5, 15, color)
      .lathe(
        0,
        2.5,
        0,
        [
          [2.7, 0],
          [2.7, 0.35],
          [0.05, 1.9],
        ],
        15,
        color,
        {
          segments: 4,
          startAngle: Math.PI / 4,
          flat: 1,
        },
      )
      .box(0, 2.2, 1.4, 2.6, 0.18, 0.05, 19, [255, 220, 150])
      .solid(0, 0, 3.4, 2.6);
  });
  return builder;
}

const addWheelHub = (builder: MeshBuilder, x: number, y: number, z: number, radius: number, color: number[], facing = 1) => {
  const points = [];
  for (let i = 0; i < 16; i++) {
    const angle = ((facing * i) / 16) * 6.2832;
    points.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  const vertices = points.map(([px, py]) => builder.addVertex(px, py, z, 0, 0, facing, 15, color, px, py));
  for (let i = 1; i < 15; i++) {
    builder.indices.push(vertices[0], vertices[i], vertices[i + 1]);
  }
};
