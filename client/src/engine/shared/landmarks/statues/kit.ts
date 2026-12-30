import { vectorLength } from '../../math/vector-length.ts';
import type { Color, MeshBuilder } from '../../geometry/mesh-builder.ts';
import type { Flag } from '../../math/scalar.ts';
import type { Vec3 } from '../../math/vec3.ts';

/** чем статуя отличается от обычной стоящей фигуры */
export interface StatueOptions {
  isLowDetail?: Flag;
  pose?: string;
  arm?: Flag | 'up';
  arm2?: Flag | 'up';
  beard?: Flag;
  wreath?: Flag;
  wing?: Flag;
  ball?: Flag;
  cloak?: Flag;
  cloth?: Flag;
  robe?: Flag;
  nude?: Flag;
  seat?: Flag;
  step?: Flag;
  stride?: Flag;
  isAtlant?: Flag;
  saddle?: Flag;
  tack?: Flag;
  skin?: number;
  /** куда тянутся поводья */
  rein?: number[];
}

export type FigureKit = ReturnType<typeof createFigureKit>;

const statueMaterialCode = (material: number) => (material == 23 || material == 35 ? 35 : 34);

export const withPlacement = (builder: MeshBuilder, x: number, y: number, turn: number, build: () => void) => {
  const saved = [builder.originX, builder.originY, builder.a, builder.cosAngle, builder.sinAngle];
  const worldPoint = builder.w(x, y);
  builder.originX = worldPoint[0];
  builder.originY = -worldPoint[1];
  builder.a -= turn;
  builder.cosAngle = Math.cos(builder.a);
  builder.sinAngle = Math.sin(builder.a);
  build();
  [builder.originX, builder.originY, builder.a, builder.cosAngle, builder.sinAngle] = saved;
  return builder;
};

/** перо крыла: двусторонняя лопасть */
export const addFeather = (builder: MeshBuilder, base: number[], tip: number[], width: number, normal: number[], color: number, material: number[], spread = 2) => {
  const axis = [0, 1, 2].map((i) => tip[i] - base[i]);
  const featherLength = vectorLength(...(axis as Vec3)) || 1;
  const direction = axis.map((component) => component / featherLength);
  const side = [
    direction[1] * normal[2] - direction[2] * normal[1],
    direction[2] * normal[0] - direction[0] * normal[2],
    direction[0] * normal[1] - direction[1] * normal[0],
  ];
  const pointAt = (along: number, across: number, lift: number) =>
    [0, 1, 2].map((i) => base[i] + axis[i] * along + side[i] * width * across + normal[i] * lift * width);
  for (const face of [1, -1]) {
    const outline = [pointAt(0, 0, 0.1), pointAt(0.25, face * 0.85, 0), pointAt(0.8, face * 1, 0), pointAt(1, 0, 0), pointAt(0.6, 0, 0.28)];
    for (const facing of [1, -1]) {
      const faceNormal = [0, 1, 2].map((i) => facing * (normal[i] + side[i] * face * 0.55));
      const vertices = outline.map(([along, across, lift], i) =>
        builder.addVertex(along, across + 0, lift, ...(faceNormal as Vec3), color, material, i == 1 || i == 2 ? spread * 0.5 : 0, i),
      );
      for (const [a, b, c] of [
        [0, 1, 4],
        [1, 2, 4],
        [2, 3, 4],
      ]) {
        if (face * facing > 0) {
          builder.indices.push(vertices[a], vertices[c], vertices[b]);
        } else {
          builder.indices.push(vertices[a], vertices[b], vertices[c]);
        }
      }
    }
  }
};

/** крыло из трёх рядов перьев и кости */
export const addWing = (builder: MeshBuilder, root: number[], side: number, span: number, raise: number, color: number, material: number[], isLow?: Flag) => {
  const _unused = [-0.35, 0.1, side * 0 - 0];
  const featherCount = isLow ? 6 : 11;
  const spinePoint = (t: number) => [
    root[0] - span * (0.16 + 0.32 * t),
    root[1] + span * (raise * Math.sin((Math.min(1, t * 1.5) * Math.PI) / 2) - 0.25 * t * t),
    root[2] + side * span * (0.12 + 0.68 * t),
  ];
  const rawNormal = [-0.8, 0.1, side * -0.55].map((component) => component);
  const normalLength = vectorLength(...(rawNormal as Vec3));
  const normal = rawNormal.map((component) => component / normalLength);
  for (const [lengthScale, featherWidth, layer, count] of isLow
    ? [[1, 0.16, 0, featherCount]]
    : [
        [1.05, 0.085, 0, featherCount],
        [0.58, 0.09, 0.03, featherCount - 1],
        [0.3, 0.085, 0.06, featherCount - 2],
      ]) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const base = spinePoint(t);
      const angle = 0.18 + 0.9 * t * t;
      const featherLength = span * lengthScale * (0.72 + 0.42 * Math.sin(t * 2.2));
      const tip = [
        base[0] - featherLength * 0.22 * (1 - t),
        base[1] - featherLength * Math.cos(angle),
        base[2] + side * featherLength * Math.sin(angle) * 0.75,
      ];
      addFeather(
        builder,
        base.map((coord, axis) => coord - normal[axis] * layer * span * -1),
        tip.map((coord, axis) => coord - normal[axis] * layer * span * -1),
        featherWidth * span,
        normal,
        color,
        material,
      );
    }
  }
  builder.tube(
    [
      [root[0] + span * 0.06, root[1] - span * 0.04, root[2], span * 0.07],
      ...[0, 0.3, 0.6, 1].map((t) => [...spinePoint(t), span * (0.085 - 0.05 * t), span * (0.07 - 0.04 * t)]),
    ],
    color,
    material,
    {
      segments: 6,
      sub: 1,
      uRepeats: 2,
    },
  );
};

/** построители трубы и шара в масштабе фигуры */
export const createFigureKit = (builder: MeshBuilder, baseY: number, scale: number, color: number, material: number[], isLow?: Flag) => {
  const armorMaterial = statueMaterialCode(color);
  const scaleRings = (rings: number[][]) => rings.map(([x, y, z, rx, rz]) => [x * scale, baseY + y * scale, z * scale, rx * scale, (rz ?? rx) * scale]);
  return {
    armorMaterial,
    scaleRings,
    addTube: (rings: number[][], segments = 8, subdivisions = 2, partColor = color, uvMode?: number) =>
      builder.tube(scaleRings(rings), partColor, material, {
        segments: isLow ? Math.max(5, (segments * 0.62) | 0) : segments,
        sub: isLow ? 1 : subdivisions,
        uRepeats: uvMode,
      }),
    addBall: (x: number, y: number, z: number, radiusX: number, radiusY: number, radiusZ: number, segments = 8) => {
      const profile: number[][] = [];
      const stacks = isLow ? 4 : 6;
      if (isLow) {
        segments = 6;
      }
      for (let i = 0; i <= stacks; i++) {
        const angle = -Math.PI / 2 + (i / stacks) * Math.PI;
        profile.push([Math.cos(angle) + 0.0005, Math.sin(angle) * radiusY * scale]);
      }
      builder.lathe(x * scale, baseY + y * scale, z * scale, profile, color, material, {
        segments,
        scaleX: radiusX * scale,
        scaleZ: radiusZ * scale,
      });
    },
  };
};

/** шея, голова, нос, волосы, борода и венок */
export const addHead = (kit: FigureKit, color: number[], options: StatueOptions, offsetY = 0, offsetX = 0) => {
  const { addTube: tube, addBall: ball, armorMaterial } = kit;
  tube(
    [
      [0 + offsetX, 1.47 + offsetY, 0, 0.052, 0.056],
      [0.02 + offsetX, 1.56 + offsetY, 0, 0.048, 0.05],
    ],
    8,
    1,
  );
  tube(
    [
      [0.055 + offsetX, 1.553 + offsetY, 0, 0.03, 0.028],
      [0.052 + offsetX, 1.585 + offsetY, 0, 0.062, 0.05],
      [0.04 + offsetX, 1.65 + offsetY, 0, 0.088, 0.07],
      [0.025 + offsetX, 1.72 + offsetY, 0, 0.1, 0.077],
      [0.005 + offsetX, 1.785 + offsetY, 0, 0.075, 0.062],
    ],
    9,
    2,
  );
  tube(
    [
      [0.122 + offsetX, 1.69 + offsetY, 0, 0.012, 0.014],
      [0.142 + offsetX, 1.645 + offsetY, 0, 0.016, 0.017],
    ],
    5,
    1,
  );
  ball(0.108 + offsetX, 1.706 + offsetY, 0, 0.026, 0.012, 0.055, 6);
  if (!options.isLowDetail) {
    tube(
      [
        [-0.075 + offsetX, 1.6 + offsetY, 0, 0.035, 0.055],
        [-0.06 + offsetX, 1.68 + offsetY, 0, 0.07, 0.085],
        [-0.02 + offsetX, 1.77 + offsetY, 0, 0.09, 0.085],
        [0.05 + offsetX, 1.8 + offsetY, 0, 0.05, 0.06],
      ],
      9,
      2,
      armorMaterial,
      5,
    );
    if (options.beard) {
      tube(
        [
          [0.075 + offsetX, 1.6 + offsetY, 0, 0.05, 0.055],
          [0.085 + offsetX, 1.52 + offsetY, 0, 0.035, 0.035],
        ],
        7,
        1,
        armorMaterial,
        4,
      );
    }
    if (options.wreath) {
      tube(
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
          const angle = (i * Math.PI) / 4;
          return [
            0.015 + offsetX + Math.cos(angle) * 0.105,
            1.735 + offsetY + Math.cos(angle) * 0.02,
            Math.sin(angle) * 0.09,
            0.018,
            0.018,
          ];
        }),
        5,
        1,
        armorMaterial,
        3,
      );
    }
  }
};

export const isLowDetail = (options: StatueOptions, height: number) => options.isLowDetail ?? (height > 12 ? 1 : 0);
