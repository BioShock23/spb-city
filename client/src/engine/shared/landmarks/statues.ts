import { addFeather, addHead, addWing, createFigureKit, isLowDetail, withPlacement } from './statues/kit.ts';
import { addStatueFigure } from './statues/add-statue-figure.ts';
import { addHorseModel } from './statues/add-horse-model.ts';
import { addLionModel } from './statues/add-lion-model.ts';
import { addCorinthianCapital } from './statues/add-corinthian-capital.ts';
import type { Color, MeshBuilder } from '../geometry/mesh-builder.ts';
import type { Flag } from '../math/scalar.ts';
import type { StatueOptions } from './statues/kit.ts';

/** база и капитель колонны */
export interface ColumnShaftOptions {
  /** высота капители */
  cap?: number;
  baseMaterial?: number;
  baseColor?: Color;
  capitalMaterial?: number;
  capitalColor?: Color;
  isFluted?: Flag;
}

export function addStatueBust(builder: MeshBuilder, x: number, height: number, y: number, scale: number, turn: number, material: number, color: number[], options: StatueOptions = {}) {
  return withPlacement(builder, x, y, turn, () => {
    const kit = createFigureKit(builder, height - 1.02 * scale, scale, material, color, 0);
    const { addTube: tube, armorMaterial } = kit;
    tube(
      [
        [0, 1.02, 0, 0.075, 0.085],
        [0, 1.07, 0, 0.06, 0.07],
        [0, 1.11, 0, 0.09, 0.12],
      ],
      10,
      1,
    );
    tube(
      [
        [0.02, 1.1, 0, 0.09, 0.12],
        [0.03, 1.18, 0, 0.15, 0.22],
        [0.03, 1.31, 0, 0.165, 0.25],
        [0.01, 1.41, 0, 0.12, 0.21],
        [0, 1.48, 0, 0.066, 0.09],
      ],
      12,
      2,
      armorMaterial,
      7,
    );
    addHead(kit, color, options, 0, 0);
  });
}

/** простая фигура в плаще для дальних крыш */
function addDrapedStatue(builder: MeshBuilder, x: number, height: number, y: number, scale: number, material: number, color: number[], variant: Flag = 0, options: StatueOptions = {}) {
  return withPlacement(builder, x, y, Math.PI / 2, () => {
    const kit = createFigureKit(builder, height, scale * 0.92, material, color, isLowDetail(options, height));
    const { addTube: tube, addBall: ball, armorMaterial } = kit;
    const mirror = (variant as number) & 1 ? 1 : -1;
    addHead(
      kit,
      color,
      {
        isLowDetail: 1,
      },
      0,
      0,
    );
    tube(
      [
        [-0.01, 0, 0, 0.2, 0.25],
        [0.02, 0.3, mirror * 0.02, 0.165, 0.2],
        [0.05, 0.62, mirror * 0.035, 0.155, 0.19],
        [0, 0.93, mirror * 0.03, 0.13, 0.175],
        [0.01, 1.12, 0, 0.105, 0.14],
        [0.03, 1.3, 0, 0.135, 0.18],
        [0.005, 1.42, 0, 0.11, 0.19],
        [0, 1.49, 0, 0.05, 0.09],
      ],
      8,
      1,
      armorMaterial,
      9,
    );
    tube(
      [
        [0.02, 1.49, mirror * 0.13, 0.06, 0.06],
        [0.13, 1.25, 0, 0.05, 0.09],
        [0.09, 1, -mirror * 0.12, 0.07, 0.1],
        [-0.04, 0.7, -mirror * 0.2, 0.05, 0.1],
      ],
      5,
      1,
      armorMaterial,
      3,
    );
    const armRings =
      (variant as number) & 2
        ? [
            [0, 1.43, mirror * 0.19, 0.06],
            [0.1, 1.3, mirror * 0.33, 0.05],
            [0.18, 1.56, mirror * 0.42, 0.035],
          ]
        : [
            [0, 1.43, mirror * 0.19, 0.06],
            [0.06, 1.17, mirror * 0.31, 0.05],
            [0.24, 1.1, mirror * 0.16, 0.035],
          ];
    tube(armRings, 6, 1, armorMaterial, 3);
    tube(
      options.arm
        ? [
            [0, 1.43, -mirror * 0.19, 0.06],
            [0.2, 1.45, -mirror * 0.36, 0.05],
            [0.4, 1.62, -mirror * 0.42, 0.035],
          ]
        : [
            [0, 1.43, -mirror * 0.19, 0.06],
            [-0.02, 1.14, -mirror * 0.28, 0.05],
            [0.1, 0.92, -mirror * 0.25, 0.035],
          ],
      6,
      1,
      armorMaterial,
      3,
    );
    if (variant == 2) {
      builder.bar(
        0.2 * scale,
        height + 0.05 * scale,
        mirror * 0.45 * scale,
        0.2 * scale,
        height + 2.1 * scale,
        mirror * 0.45 * scale,
        0.03 * scale,
        material,
        color,
      );
    }
    if (options.wing) {
      for (const side of [1, -1]) {
        addWing(builder, [-0.1 * scale, height + 1.25 * scale, side * 0.07 * scale], side, scale * 0.9, 0.5, armorMaterial, color, 1);
      }
    }
  });
}

/** египетский сфинкс в высоком головном уборе */
function addSphinxModel(builder: MeshBuilder, x: number, baseY: number, y: number, scale: number, turn: number, material: number, color: number[]) {
  return withPlacement(builder, x, y, turn, () => {
    const { addTube: tube, addBall: ball } = createFigureKit(builder, baseY, scale, material, color);
    tube(
      [
        [-1.95, 0.3, 0, 0.2, 0.22],
        [-1.8, 0.42, 0, 0.4, 0.36],
        [-1.45, 0.46, 0, 0.43, 0.4],
        [-0.8, 0.42, 0, 0.36, 0.35],
        [-0.1, 0.5, 0, 0.41, 0.37],
        [0.3, 0.64, 0, 0.42, 0.35],
        [0.5, 0.86, 0, 0.33, 0.27],
        [0.56, 1.12, 0, 0.19, 0.17],
      ],
      16,
      2,
    );
    for (const side of [1, -1]) {
      ball(-1.45, 0.36, side * 0.33, 0.44, 0.36, 0.16, 12);
      tube(
        [
          [-1.35, 0.1, side * 0.44, 0.12, 0.11],
          [-0.9, 0.08, side * 0.47, 0.09, 0.11],
          [-0.62, 0.055, side * 0.47, 0.05, 0.1],
        ],
        8,
        1,
      );
      tube(
        [
          [0.32, 0.5, side * 0.3, 0.26, 0.13],
          [0.3, 0.16, side * 0.33, 0.15, 0.14],
          [0.75, 0.12, side * 0.33, 0.115, 0.12],
          [1.2, 0.11, side * 0.33, 0.105, 0.125],
          [1.36, 0.06, side * 0.33, 0.06, 0.12],
        ],
        9,
        2,
      );
      tube(
        [
          [0.48, 1.5, side * 0.17, 0.11, 0.09],
          [0.5, 1.3, side * 0.25, 0.17, 0.085],
          [0.55, 1.06, side * 0.25, 0.12, 0.07],
          [0.72, 0.82, side * 0.17, 0.07, 0.06],
          [0.8, 0.62, side * 0.15, 0.045, 0.055],
        ],
        9,
        2,
        34,
        7,
      );
    }
    tube(
      [
        [0.36, 1.62, 0, 0.12, 0.12],
        [0.34, 1.5, 0, 0.17, 0.2],
        [0.32, 1.3, 0, 0.16, 0.27],
        [0.26, 1, 0, 0.11, 0.25],
        [0.16, 0.78, 0, 0.06, 0.12],
      ],
      14,
      2,
      34,
      12,
    );
    tube(
      [
        [0.66, 1.12, 0, 0.1, 0.09],
        [0.665, 1.2, 0, 0.14, 0.125],
        [0.65, 1.33, 0, 0.175, 0.15],
        [0.62, 1.45, 0, 0.18, 0.155],
        [0.57, 1.55, 0, 0.12, 0.13],
      ],
      11,
      2,
    );
    tube(
      [
        [0.8, 1.37, 0, 0.015, 0.02],
        [0.825, 1.3, 0, 0.022, 0.028],
      ],
      6,
      1,
    );
    ball(0.79, 1.22, 0, 0.035, 0.016, 0.055, 6);
    for (const side of [1, -1]) {
      ball(0.785, 1.385, side * 0.06, 0.022, 0.014, 0.035, 6);
      ball(0.6, 1.36, side * 0.17, 0.05, 0.07, 0.03, 6);
    }
    tube(
      [
        [0.76, 1.12, 0, 0.045, 0.045],
        [0.77, 0.92, 0, 0.04, 0.045],
      ],
      7,
      1,
    );
    tube(
      [
        [0.56, 1.52, 0, 0.185, 0.165],
        [0.56, 1.56, 0, 0.2, 0.18],
        [0.55, 1.74, 0, 0.225, 0.2],
        [0.545, 1.76, 0, 0.16, 0.16],
        [0.545, 1.95, 0, 0.13, 0.13],
        [0.54, 2.16, 0, 0.075, 0.075],
        [0.54, 2.26, 0, 0.09, 0.09],
        [0.54, 2.33, 0, 0.03, 0.03],
      ],
      14,
      2,
    );
    tube(
      [
        [0.4, 1.72, 0, 0.05, 0.14],
        [0.34, 2, 0, 0.035, 0.11],
        [0.32, 2.14, 0, 0.02, 0.05],
      ],
      8,
      1,
    );
  });
}

/** база, ствол колонны и капитель сверху */
export function addColumnShaft(builder: MeshBuilder, x: number, y: number, z: number, radius: number, height: number, material: number, color: Color, options: ColumnShaftOptions = {}) {
  const capitalHeight = options.cap ?? radius * 2.3;
  builder.box(x, y, z, radius * 2.7, radius * 0.34, radius * 2.7, options.baseMaterial || material, options.baseColor || color).lathe(
    x,
    y + radius * 0.34,
    z,
    [
      [radius * 1.32, 0],
      [radius * 1.38, radius * 0.1],
      [radius * 1.32, radius * 0.2],
      [radius * 1.14, radius * 0.24],
      [radius * 1.12, radius * 0.34],
      [radius * 1.2, radius * 0.38],
      [radius * 1.2, radius * 0.48],
      [radius * 1.02, radius * 0.54],
    ],
    options.baseMaterial || material,
    options.baseColor || color,
    {
      segments: 14,
    },
  );
  builder.lathe(
    x,
    y + radius * 0.88,
    z,
    [
      [radius, 0],
      [radius * 0.985, (height - capitalHeight) * 0.35],
      [radius * 0.85, height - capitalHeight - radius * 0.88],
    ],
    options.isFluted ? 39 : material,
    color,
    options.isFluted
      ? {
          segments: 14,
          uv: 'turn',
          uRepeats: 20,
          vRepeats: height,
        }
      : {
          segments: radius > 0.8 && y < 4 ? 28 : 16,
        },
  );
  return addCapital(
    builder,
    x,
    y + height - capitalHeight,
    z,
    radius * 0.86,
    capitalHeight,
    options.capitalMaterial || material,
    options.capitalColor || color,
  );
}

/** наклоняет добавленные вершины вокруг точки в системе фигуры */
function tiltVertices(builder: MeshBuilder, firstVertex: number, pivotX: number, pivotY: number, tilt: number) {
  const { positions, normals, cosAngle: cosTurn, sinAngle: sinTurn, originX, originY } = builder;
  const cosTilt = Math.cos(tilt);
  const sinTilt = Math.sin(tilt);
  for (let offset = firstVertex * 4; offset < builder.vertexCount * 4; offset += 4) {
    const dx = positions[offset] - originX;
    const dz = positions[offset + 2] + originY;
    const localX = dx * cosTurn - dz * sinTurn - pivotX;
    const localZ = dx * sinTurn + dz * cosTurn;
    const dy = positions[offset + 1] - pivotY;
    const tiltedX = localX * cosTilt - dy * sinTilt + pivotX;
    const tiltedY = localX * sinTilt + dy * cosTilt + pivotY;
    positions[offset] = originX + tiltedX * cosTurn + localZ * sinTurn;
    positions[offset + 1] = tiltedY;
    positions[offset + 2] = -originY - tiltedX * sinTurn + localZ * cosTurn;
    const normalX = normals[offset];
    const normalZ = normals[offset + 2];
    const localNx = normalX * cosTurn - normalZ * sinTurn;
    const localNz = normalX * sinTurn + normalZ * cosTurn;
    const normalY = normals[offset + 1];
    const tiltedNx = localNx * cosTilt - normalY * sinTilt;
    normals[offset + 1] = localNx * sinTilt + normalY * cosTilt;
    normals[offset] = tiltedNx * cosTurn + localNz * sinTurn;
    normals[offset + 2] = -tiltedNx * sinTurn + localNz * cosTurn;
  }
  return builder;
}

/** летящая крылатая фигура с венком в руке */
export function addWingedGlory(builder: MeshBuilder, x: number, baseY: number, y: number, scale: number, side: number, material: number, color: Color) {
  const firstVertex = builder.vertexCount;
  addRoofFigure(builder, x, baseY, y, scale, material, color, side > 0 ? 0 : 1, {
    wing: 1,
    arm: 1,
    isLowDetail: 1,
  });
  const wreath: number[][] = [];
  for (let i = 0; i <= 24; i++) {
    const angle = (i * Math.PI) / 12;
    const radius = (0.2 + (i & 1) * 0.02) * scale;
    wreath.push([
      x - side * 0.41 * scale + Math.cos(angle) * radius,
      baseY + 1.69 * scale + Math.sin(angle) * radius,
      y + 0.37 * scale,
      (i & 1 ? 0.062 : 0.036) * scale,
    ]);
  }
  builder.tube(wreath, material, color, {
    segments: 5,
    sub: 1,
  });
  return tiltVertices(builder, firstVertex, x, baseY + 0.9 * scale, side * 0.95);
}

/** двуглавый орёл с расправленными крыльями и короной */
export function addDoubleEagle(builder: MeshBuilder, x: number, y: number, z: number, scale: number, material: number, color: number[]) {
  builder.tube(
    [
      [x, y + 0.02 * scale, z, 0.05 * scale, 0.05 * scale],
      [x, y + 0.25 * scale, z, 0.15 * scale, 0.12 * scale],
      [x, y + 0.5 * scale, z + 0.02 * scale, 0.17 * scale, 0.13 * scale],
      [x, y + 0.64 * scale, z, 0.09 * scale, 0.08 * scale],
    ],
    material,
    color,
    {
      segments: 9,
      sub: 2,
    },
  );
  for (const side of [1, -1]) {
    builder.tube(
      [
        [x + side * 0.03 * scale, y + 0.58 * scale, z, 0.07 * scale],
        [x + side * 0.1 * scale, y + 0.74 * scale, z + 0.02 * scale, 0.05 * scale],
        [x + side * 0.12 * scale, y + 0.86 * scale, z + 0.02 * scale, 0.052 * scale],
        [x + side * 0.18 * scale, y + 0.87 * scale, z + 0.02 * scale, 0.034 * scale],
        [x + side * 0.25 * scale, y + 0.83 * scale, z + 0.02 * scale, 0.008 * scale],
      ],
      material,
      color,
      {
        segments: 7,
        sub: 2,
      },
    );
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const angle = 1.35 - t * 2.1;
      const featherLength = (0.62 - 0.2 * t) * scale;
      const rootX = x + side * (0.1 + 0.1 * (1 - t)) * scale;
      const rootY = y + (0.42 + 0.14 * (1 - t)) * scale;
      addFeather(
        builder,
        [rootX, rootY, z],
        [rootX + side * Math.cos(angle) * featherLength, rootY + Math.sin(angle) * featherLength, z - 0.03 * scale],
        0.055 * scale,
        [0, 0, 1],
        material,
        color,
      );
    }
    builder.tube(
      [
        [x + side * 0.08 * scale, y + 0.5 * scale, z, 0.07 * scale, 0.05 * scale],
        [x + side * 0.24 * scale, y + 0.7 * scale, z, 0.045 * scale, 0.04 * scale],
        [x + side * 0.36 * scale, y + 0.86 * scale, z, 0.02 * scale],
      ],
      material,
      color,
      {
        segments: 6,
        sub: 1,
      },
    );
    addFeather(builder, [x, y + 0.24 * scale, z], [x + side * 0.13 * scale, y - 0.1 * scale, z], 0.07 * scale, [0, 0, 1], material, color);
  }
  return builder.lathe(
    x,
    y + 0.92 * scale,
    z + 0.02 * scale,
    [
      [0.05 * scale, 0],
      [0.075 * scale, 0.08 * scale],
      [0.02 * scale, 0.13 * scale],
      [0.005 * scale, 0.18 * scale],
    ],
    material,
    color,
    {
      segments: 8,
    },
  );
}

export const withFarBox =
  <Args extends unknown[]>(buildModel: (builder: MeshBuilder, ...args: Args) => MeshBuilder) =>
  (builder: MeshBuilder, ...args: Args) => {
    const firstVertex = builder.vertexCount;
    if (!builder.indices.farIndices || builder.indices.isMuted) {
      return buildModel(builder, ...args);
    }
    const indices = builder.indices;
    indices.isMuted = 1;
    const result = buildModel(builder, ...args);
    indices.isMuted = 0;
    builder.post(firstVertex);
    return result;
  };

export const addStatue = withFarBox(addStatueFigure);

export const addRoofFigure = withFarBox(addDrapedStatue);

export const addHorse = withFarBox(addHorseModel);

export const addLion = withFarBox(addLionModel);

export const addSphinx = withFarBox(addSphinxModel);

export const addCapital = withFarBox(addCorinthianCapital);
