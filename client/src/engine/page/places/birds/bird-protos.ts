import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { BufferGeometry } from 'three';
/** сколько голубей и чаек в простом и в богатом наборе */
export const pigeonCounts = [10, 14];

export const gullCounts = [4, 6];

/** сетка тушки голубя или чайки с лапками */
const buildBirdBody = (builder: PropShape, isGull: boolean) => {
  const bodyColor = isGull ? [0.8, 0.8, 0.79, 0] : [0.2, 0.22, 0.25, 0];
  const tailColor = isGull ? [0.36, 0.38, 0.42, 0] : [0.1, 0.11, 0.13, 0];
  const size = isGull ? 1.35 : 1;
  const rings = [
    [-0.15, 0.02, 0.012, 0],
    [-0.09, 0.034, 0.03, 0.004],
    [-0.02, 0.05, 0.048, 0],
    [0.05, 0.046, 0.046, 0.012],
    [0.095, 0.03, 0.034, 0.045],
    [0.12, 0.026, 0.03, 0.07],
    [0.148, 0.018, 0.02, 0.074],
  ].map(([z, radiusX, radiusY, lift]) =>
    [...Array(7)].map((unused, i) => {
      const angle = (i / 7) * 2 * Math.PI;
      return [Math.cos(angle) * radiusX * size, (lift + Math.sin(angle) * radiusY) * size, z * size];
    }),
  );
  builder.loft(rings.slice(0, 4), bodyColor);
  builder.loft(rings.slice(3), isGull ? bodyColor : [0.06, 0.12, 0.1, 0.1]);
  const beakColor = isGull ? [0.85, 0.5, 0.05, 0] : [0.09, 0.08, 0.08, 0];
  builder.box(0, 0.07 * size, 0.165 * size, 0.012 * size, 0.01 * size, 0.035 * size, beakColor);
  const tailQuad = [
    [-0.022, 0, -0.13],
    [0.022, 0, -0.13],
    [0.04, 0, -0.23],
    [-0.04, 0, -0.23],
  ].map((point) =>
    builder.addVertex(
      point.map((coord) => coord * size),
      [0, 1, 0],
      isGull ? bodyColor : tailColor,
    ),
  );
  builder.indices.push(tailQuad[0], tailQuad[1], tailQuad[2], tailQuad[0], tailQuad[2], tailQuad[3]);
  for (const side of [-1, 1]) {
    builder.box(side * 0.018 * size, -0.085 * size, 0, 0.006, 0.05 * size, 0.006, [0.55, 0.12, 0.09, 0]);
  }
};

/** сетка одного крыла птицы */
const buildBirdWing = (builder: PropShape, side: number, isGull: boolean) => {
  const wingColor = isGull ? [0.4, 0.42, 0.46, 0] : [0.3, 0.32, 0.35, 0];
  const tipColor = isGull ? [0.04, 0.04, 0.045, 0] : [0.07, 0.075, 0.085, 0];
  const size = isGull ? 1.6 : 1;
  const addQuad = (points: number[][], color: number[]) => points.map(([x, z, y]) => builder.addVertex([side * x * size, y, z * size], [0, 1, 0], color));
  const innerQuad = addQuad(
    [
      [0, 0.055, 0],
      [0, -0.075, 0],
      [0.15, -0.085, 0.01],
      [0.15, 0.075, 0.01],
    ],
    wingColor,
  );
  const outerQuad = addQuad(
    [
      [0.15, 0.075, 0.01],
      [0.15, -0.085, 0.01],
      [0.31, -0.075, 0],
      [0.27, 0.02, 0],
    ],
    tipColor,
  );
  for (const quad of [innerQuad, outerQuad]) {
    builder.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
  }
};

export const buildBirdProtos = (makeProto: (draw: DrawProp) => BufferGeometry, isLite: number) => {
  const protos = [];
  const setIndex = isLite ? 0 : 1;
  for (let i = 0; i < pigeonCounts[setIndex] + gullCounts[setIndex]; i++) {
    const isGull = i >= pigeonCounts[setIndex];
    protos.push(
      makeProto((builder: PropShape) => buildBirdBody(builder, isGull)),
      makeProto((builder: PropShape) => buildBirdWing(builder, -1, isGull)),
      makeProto((builder: PropShape) => buildBirdWing(builder, 1, isGull)),
    );
  }
  return protos;
};
