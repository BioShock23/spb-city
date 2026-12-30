import { addRoundPanel, darkGlass } from './kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addPediment } from '../facade-kit/kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

const pointedArchOutline = (x: number, y: number, width: number, height: number, rise: number, segments = 5) => {
  const outline = [
    [x - width / 2, y],
    [x + width / 2, y],
    [x + width / 2, y + height - rise],
  ];
  for (let side = 1; side > -2; side -= 2) {
    for (let i = side > 0 ? 1 : segments - 1; side > 0 ? i <= segments : i >= 0; i -= -side) {
      const t = i / segments;
      outline.push([x + ((side * width) / 2) * (1 - t ** 1.7), y + height - rise + rise * Math.sin(t * 1.5708)]);
    }
  }
  return outline;
};

/** Чесменская церковь: розовые башни с белыми полосами */
export function addChesmeChurch(mesh: MeshBuilder) {
  const pink = [222, 156, 144];
  const white = [238, 232, 222];
  const churchX = 841.8;
  const churchY = -9147.8;
  const heading = 221;
  const towerRadius = 5.6;
  const towerOffset = 6;
  const polar = (angle: number, radius: number) => [Math.cos(angle) * radius, Math.sin(angle) * radius];
  const addPilaster = (angle: number, width: number, y0: number, y1: number, radius: number, color: number[], peakHeight = 0, isDoubleSided?: Flag) => {
    const facing = polar(angle, 1);
    const halfAngle = width / radius;
    const corners = [
      [angle + halfAngle, y0],
      [angle - halfAngle, y0],
      [angle - halfAngle, y1],
      [angle + halfAngle, y1],
    ].map(([angle, y]) => [...polar(angle, radius), y]);
    const addVertex = (point: number[], sign: number) =>
      mesh.addVertex(point[0], point[2], point[1] + 0, facing[0] * sign, 0, facing[1] * sign, 15, color, point[0] + point[1], point[2]);
    const front = corners.map((corner) => addVertex(corner, 1));
    mesh.addQuad(front[0], front[1], front[2], front[3]);
    const apex = [...polar(angle, radius), y1 + peakHeight];
    if (peakHeight) {
      mesh.indices.push(front[3], front[2], addVertex(apex, 1));
    }
    if (isDoubleSided) {
      const back = corners.map((corner) => addVertex(corner, -1));
      mesh.addQuad(back[1], back[0], back[3], back[2]);
      if (peakHeight) {
        mesh.indices.push(back[2], back[3], addVertex(apex, -1));
      }
    }
  };
  const addPinnacle = (x: number, y: number, z: number, scale: number) => {
    mesh.box(x, y, z, 0.85 * scale, 1.9 * scale, 0.85 * scale, 15, pink);
    for (const side of [1, -1]) {
      for (const side2 of [1, -1]) {
        mesh.box(x + side * 0.4 * scale, y, z + side2 * 0.4 * scale, 0.16 * scale, 2 * scale, 0.16 * scale, 15, white);
      }
    }
    mesh.box(x, y + 1.9 * scale, z, 1.1 * scale, 0.2 * scale, 1.1 * scale, 15, white).lathe(
      x,
      y + 2.1 * scale,
      z,
      [
        [0.5 * scale, 0],
        [0.02, 2.6 * scale],
      ],
      15,
      white,
      {
        segments: 6,
      },
    );
  };
  const addTurretDome = (x: number, y: number, z: number, radius: number, height: number, windowCount: number) => {
    mesh.lathe(
      x,
      y,
      z,
      [
        [radius, 0],
        [radius, height],
      ],
      15,
      pink,
      {
        segments: 12,
      },
    );
    mesh
      .lathe(
        x,
        y + height,
        z,
        [
          [radius * 1.1, 0],
          [radius * 1.22, 0.25],
          [radius * 1.22, 0.5],
          [radius * 0.95, 0.55],
          [radius * 0.8, radius * 0.75],
          [radius * 0.42, radius * 1.25],
          [radius * 0.18, radius * 1.6],
          [0.16, radius * 2.1],
          [0.2, radius * 2.5],
          [0.05, radius * 2.9],
        ],
        15,
        white,
        {
          segments: 14,
        },
      )
      .cross(x, y + height + radius * 2.9, z, radius * 0.5);
    mesh.lathe(
      x,
      y,
      z,
      [
        [radius * 1.18, 0],
        [radius * 1.18, 0.35],
        [radius, 0.5],
      ],
      15,
      white,
      {
        segments: 14,
      },
    );
    for (let i = 0; i < windowCount; i++) {
      const angle = (i / windowCount) * 6.2832 + 0.39;
      const between = angle + Math.PI / windowCount;
      mesh.lathe(
        x,
        y + height * 0.22,
        z,
        [
          [radius + 0.05, 0],
          [radius + 0.05, height * 0.55],
        ],
        18,
        darkGlass,
        {
          segments: 2,
          startAngle: angle - 0.24,
          arc: 0.48,
        },
      );
      const [dx, dz] = polar(between, radius * 1.04);
      mesh.bar(x + dx, y, z + dz, x + dx, y + height + 0.5, z + dz, 0.12, 15, white).lathe(
        x + dx,
        y + height + 0.5,
        z + dz,
        [
          [0.16, 0],
          [0.02, radius * 0.95],
        ],
        15,
        white,
        {
          segments: 5,
        },
      );
    }
  };
  mesh.at(churchX, churchY, heading);
  mesh.box(0, 0, 0, 11.6, 14, 11.6, 15, pink).lathe(
    0,
    14,
    0,
    [
      [6.6, 0],
      [5.4, 1.4],
      [2.4, 2.6],
    ],
    3,
    [168, 174, 176],
    {
      segments: 20,
    },
  );
  mesh.solid(0, 0, 13, 13);
  for (let side = 0; side < 4; side++) {
    mesh.at(churchX, churchY, heading + side * 90);
    const point = mesh.w(0, towerOffset);
    mesh.at(point[0], -point[1], heading + side * 90);
    const frontAngle = Math.PI / 2;
    const wallTop = side ? 12.8 : 13.6;
    mesh
      .lathe(
        0,
        0,
        0,
        [
          [towerRadius + 0.2, 0],
          [towerRadius + 0.2, 0.9],
          [towerRadius, 1],
        ],
        15,
        [204, 128, 116],
        {
          segments: 28,
        },
      )
      .lathe(
        0,
        1,
        0,
        [
          [towerRadius, 0],
          [towerRadius, wallTop - 1],
        ],
        15,
        pink,
        {
          segments: 28,
        },
      )
      .lathe(
        0,
        0.95,
        0,
        [
          [towerRadius + 0.02, 0],
          [towerRadius + 0.2, 0.05],
          [towerRadius + 0.2, 0.3],
          [towerRadius + 0.02, 0.35],
        ],
        15,
        white,
        {
          segments: 28,
        },
      )
      .lathe(
        0,
        wallTop - 0.5,
        0,
        [
          [towerRadius + 0.02, 0],
          [towerRadius + 0.35, 0.3],
          [towerRadius + 0.35, 0.6],
          [towerRadius - 0.3, 0.65],
        ],
        15,
        white,
        {
          segments: 28,
        },
      )
      .lathe(
        0,
        wallTop,
        0,
        [
          [towerRadius - 0.2, 0],
          [towerRadius * 0.75, 1],
          [1.6, 1.8],
        ],
        3,
        [168, 174, 176],
        {
          segments: 16,
        },
      );
    for (const y of [8.7, 10.8]) {
      mesh.lathe(
        0,
        y,
        0,
        [
          [towerRadius + 0.02, 0],
          [towerRadius + 0.12, 0.05],
          [towerRadius + 0.12, 0.22],
          [towerRadius + 0.02, 0.26],
        ],
        15,
        white,
        {
          segments: 28,
        },
      );
    }
    const pilasterCount = 23;
    const pilasterStep = 0.15;
    for (let i = 0; i < pilasterCount; i++) {
      const angle = frontAngle + (i - 11) * pilasterStep;
      const fromFront = Math.abs(i - 11);
      const bottomY = side ? (fromFront < 2 ? 8.8 : 1.3) : fromFront < 3 ? 11.6 : fromFront < 4 ? 7.4 : 1.3;
      addPilaster(angle, 0.085, bottomY, wallTop - 0.4, towerRadius + 0.1, white);
      addPilaster(angle, 0.24, wallTop - 0.2, wallTop + 0.75, towerRadius + 0.3, white, 0.55, 1);
      if (i < pilasterCount - 1) {
        addPilaster(angle + pilasterStep / 2, 0.17, wallTop + 0.1, wallTop + 0.55, towerRadius + 0.22, white, 0.3, 1);
        for (const y of [9.7, wallTop - 1.5]) {
          if (side || (fromFront > 3 && Math.abs(i - 10) > 3) || y > 11.7) {
            addPilaster(angle + pilasterStep / 2, 0.38, y, y + 0.12, towerRadius + 0.13, white, 0.55);
          }
        }
      }
    }
    if (side) {
      addFlatPolygon(mesh, pointedArchOutline(0, 1.5, 2.5, 6.9, 1.9), towerRadius + 0.12, white);
      addFlatPolygon(mesh, pointedArchOutline(0, 1.9, 1.7, 6, 1.5), towerRadius + 0.16, darkGlass, 18, [4, 12]);
    } else {
      for (let step = 0; step < 3; step++) {
        mesh.box(0, 0, towerRadius + 0.8, 6.4 - step * 0.8, 0.16 + step * 0.16, 3.4 - step * 0.7, 2, [150, 140, 134]);
      }
      addWallSlab(mesh, 0, 0.4, 4.3, 5, towerRadius - 1, towerRadius + 0.7, pink);
      for (const side of [1, -1]) {
        addWallSlab(mesh, side * 1.95, 0.4, 0.42, 5, towerRadius - 0.6, towerRadius + 0.9, white);
        for (let i = 0; i < 7; i++) {
          addWallSlab(mesh, side * 1.95, 0.9 + i * 0.65, 0.62, 0.2, towerRadius - 0.6, towerRadius + 0.98, white);
        }
        mesh.lathe(
          side * 1.95,
          5.4,
          towerRadius + 0.4,
          [
            [0.4, 0],
            [0.42, 0.2],
            [0.28, 0.3],
            [0.3, 1.4],
            [0.16, 1.6],
            [0.02, 2.4],
          ],
          15,
          white,
          {
            segments: 7,
          },
        );
      }
      addWallSlab(mesh, 0, 5.3, 4.5, 0.3, towerRadius - 0.8, towerRadius + 1, white);
      addFlatPolygon(
        mesh,
        [
          [-2.1, 5.6],
          [2.1, 5.6],
          [0, 7],
        ],
        towerRadius + 0.8,
        pink,
      );
      addPediment(mesh, 0, 5.6, 4.5, 1.5, towerRadius - 0.8, towerRadius + 0.74, white);
      for (const [x, y, radius] of [
        [0, 6.05, 0.42],
        [-0.75, 5.9, 0.26],
        [0.75, 5.9, 0.26],
      ]) {
        addMedallion(mesh, x, y, towerRadius + 0.8, radius, radius * 0.9, white, 0.14, 8);
      }
      addFlatPolygon(mesh, pointedArchOutline(0, 0.5, 3, 4.6, 1.7), towerRadius + 0.74, white);
      addFlatPolygon(mesh, pointedArchOutline(0, 0.5, 2.3, 4.1, 1.5), towerRadius + 0.78, [112, 66, 38]);
      addWallSlab(mesh, 0, 0.5, 0.08, 3.3, towerRadius + 0.7, towerRadius + 0.83, [70, 40, 26]);
      addRoundPanel(mesh, 0, 9.5, towerRadius + 0.16, 1.95, white);
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * 6.2832;
        addMedallion(mesh, Math.cos(angle) * 1.98, 9.5 + Math.sin(angle) * 1.98, towerRadius + 0.12, 0.17, 0.17, white, 0.1, 5);
      }
      addRoundPanel(mesh, 0, 9.5, towerRadius + 0.2, 1.5, pink);
      addRoundPanel(mesh, 0, 9.5, towerRadius + 0.24, 1.32, white);
      addFlatPolygon(
        mesh,
        Array.from(
          {
            length: 14,
          },
          (unused, i) => [Math.cos((i / 14) * 6.2832) * 1.15, 9.5 + Math.sin((i / 14) * 6.2832) * 1.15],
        ),
        towerRadius + 0.28,
        darkGlass,
        18,
        [4, 4],
      );
    }
    addTurretDome(0, wallTop + 0.6, 1.2, side ? 1.5 : 1.7, 3.4, 6);
    mesh.round(0, 0, 5.7);
  }
  for (let side = 0; side < 4; side++) {
    mesh.at(churchX, churchY, heading + side * 90);
    addPinnacle(5.4, 13, 5.4, 1.25);
    for (const side2 of [1, -1]) {
      const x = side2 * 4.3;
      const z = towerOffset + 3.4;
      if (side) {
        addPinnacle(x, 12.6, z, 0.8);
      }
    }
  }
  mesh.at(churchX, churchY, heading);
  addTurretDome(0, 15.8, 0, 2.2, 5, 8);
  return mesh;
}
