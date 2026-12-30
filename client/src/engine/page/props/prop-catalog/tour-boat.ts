import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

type Quad = [number[], number[], number[], number[]];

const hullColor = [0.75, 0.74, 0.7, 0];

const bottomColor = [0.12, 0.05, 0.035, 0];

const woodColor = [0.3, 0.17, 0.08, 0];

/** полуширина и высота борта на расстоянии z от середины катера */
const gunwaleAt = (z: number) => {
  const stations = [
    [-3.6, 1.1],
    [-2, 1.25],
    [0.6, 1.2],
    [2.4, 0.85],
    [3.7, 0.12],
  ];
  let stationIndex = 0;
  for (; stationIndex < 3 && z > stations[stationIndex + 1][0];) {
    stationIndex++;
  }
  const t = (z - stations[stationIndex][0]) / (stations[stationIndex + 1][0] - stations[stationIndex][0]);
  return [stations[stationIndex][1] + (stations[stationIndex + 1][1] - stations[stationIndex][1]) * t, 0.75 + Math.max(0, z) * 0.08];
};

const upNormal = [0, 1, 0];

const addQuad = (shape: PropShape, corner1: number[], corner2: number[], corner3: number[], corner4: number[], color: number[], normal = upNormal) => {
  const vertices = [corner1, corner2, corner3, corner4].map((position) => shape.addVertex(position, normal, color));
  shape.indices.push(vertices[0], vertices[1], vertices[2], vertices[0], vertices[2], vertices[3]);
};

/** корпус по пяти шпангоутам */
const addHull = (shape: PropShape) => {
  let previousSection: number[] | undefined;
  for (const [z, halfWidth, keelY] of [
    [-3.6, 1.1, -0.35],
    [-2, 1.25, -0.45],
    [0.6, 1.2, -0.45],
    [2.4, 0.85, -0.35],
    [3.7, 0.12, 0.1],
  ]) {
    const section = [
      [-halfWidth, 0.75 + Math.max(0, z) * 0.08],
      [-halfWidth * 0.9, 0.3],
      [-halfWidth * 0.45, keelY],
      [halfWidth * 0.45, keelY],
      [halfWidth * 0.9, 0.3],
      [halfWidth, 0.75 + Math.max(0, z) * 0.08],
    ].map(([x, y], pointIndex) =>
      shape.addVertex(
        [x, y, z],
        [pointIndex < 2 ? -0.9 : pointIndex > 3 ? 0.9 : 0, pointIndex > 1 && pointIndex < 4 ? -1 : 0.2, 0],
        pointIndex < 1 || pointIndex > 4 ? hullColor : bottomColor,
      ),
    );
    if (previousSection) {
      for (let i = 0; i < 5; i++) {
        shape.indices.push(previousSection[i], previousSection[i + 1], section[i + 1], previousSection[i], section[i + 1], section[i]);
      }
    }
    previousSection = section;
  }
};

/** дощатая палуба на носу */
const addForedeck = (shape: PropShape) => {
  const deckStations = [1.15, 1.8, 2.4, 2.9, 3.3, 3.72];
  for (let stationIndex = 0; stationIndex < 5; stationIndex++) {
    const [halfWidth, deckY] = gunwaleAt(deckStations[stationIndex]);
    const [nextHalfWidth, nextDeckY] = gunwaleAt(deckStations[stationIndex + 1]);
    for (let plankIndex = 0; plankIndex < 8; plankIndex++) {
      const plankStart = (plankIndex - 4) / 4;
      const plankEnd = (plankIndex - 3) / 4;
      const deckCamber = (across: number) => 0.07 * (1 - across * across) - 0.015;
      const plankColor = plankIndex & 1 ? [0.5, 0.31, 0.15, 0] : [0.42, 0.25, 0.12, 0];
      addQuad(
        shape,
        [halfWidth * plankStart, deckY + deckCamber(plankStart), deckStations[stationIndex]],
        [nextHalfWidth * plankStart, nextDeckY + deckCamber(plankStart), deckStations[stationIndex + 1]],
        [nextHalfWidth * plankEnd, nextDeckY + deckCamber(plankEnd), deckStations[stationIndex + 1]],
        [halfWidth * plankEnd, deckY + deckCamber(plankEnd), deckStations[stationIndex]],
        plankColor,
      );
    }
  }
};

/** деревянный планширь вдоль бортов */
const addGunwales = (shape: PropShape) => {
  const railStations = [-3.6, -2, -0.7, 0.6, 1.5, 2.4, 3.1, 3.7];
  for (let stationIndex = 0; stationIndex < 7; stationIndex++) {
    const [halfWidth, railY] = gunwaleAt(railStations[stationIndex]);
    const [nextHalfWidth, nextRailY] = gunwaleAt(railStations[stationIndex + 1]);
    for (const side of [1, -1]) {
      const railCorners = [
        [side * (halfWidth + 0.05), railY + 0.035, railStations[stationIndex]],
        [side * (nextHalfWidth + 0.05), nextRailY + 0.035, railStations[stationIndex + 1]],
        [side * Math.max(0, nextHalfWidth - 0.1), nextRailY + 0.035, railStations[stationIndex + 1]],
        [side * Math.max(0, halfWidth - 0.1), railY + 0.035, railStations[stationIndex]],
      ];
      const railColor = [0.24, 0.12, 0.055, 0];
      addQuad(shape, ...((side > 0 ? [railCorners[0], railCorners[3], railCorners[2], railCorners[1]] : railCorners) as Quad), railColor);
      const railSideCorners = [
        [side * (halfWidth + 0.05), railY - 0.05, railStations[stationIndex]],
        [side * (nextHalfWidth + 0.05), nextRailY - 0.05, railStations[stationIndex + 1]],
        railCorners[1],
        railCorners[0],
      ];
      addQuad(shape, ...((side > 0 ? railSideCorners.reverse() : railSideCorners) as Quad), railColor, [side, 0, 0]);
    }
  }
};

/** штурвал из шестнадцати отрезков */
const addSteeringWheel = (shape: PropShape) => {
  const wheelX = 0;
  const wheelY = 1.02;
  const wheelZ = 0.63;
  for (let segment = 0; segment < 16; segment++) {
    const angle = (segment * Math.PI) / 8;
    const nextAngle = angle + Math.PI / 8;
    const wheelPointAt = (angle: number, radius: number) => [
      wheelX + Math.cos(angle) * radius,
      wheelY + Math.sin(angle) * radius * 0.9,
      wheelZ - Math.sin(angle) * radius * 0.35,
    ];
    addQuad(
      shape,
      wheelPointAt(angle, 0.155),
      wheelPointAt(nextAngle, 0.155),
      wheelPointAt(nextAngle, 0.19),
      wheelPointAt(angle, 0.19),
      [0.05, 0.045, 0.04, 0],
      [0, 0.4, -0.9],
    );
    addQuad(
      shape,
      wheelPointAt(angle, 0.19),
      wheelPointAt(nextAngle, 0.19),
      wheelPointAt(nextAngle, 0.155),
      wheelPointAt(angle, 0.155),
      [0.05, 0.045, 0.04, 0],
      [0, 0.4, 0.9],
    );
  }
  shape.box(wheelX, wheelY - 0.012, wheelZ - 0.01, 0.34, 0.024, 0.02, [0.5, 0.5, 0.52, 0]);
  shape.box(wheelX, wheelY - 0.15, wheelZ - 0.005, 0.03, 0.16, 0.02, [0.5, 0.5, 0.52, 0]);
};

/** прогулочный катер */
export const drawTourBoat = (shape: PropShape) => {
  addHull(shape);
  shape.box(0, 0.1, -0.6, 2.1, 0.06, 6, woodColor);
  addForedeck(shape);
  addGunwales(shape);
  shape.box(0, 1.1, 3.45, 0.06, 0.09, 0.3, [0.6, 0.6, 0.62, 0]);
  for (const side of [1, -1]) {
    shape.box(side * 0.62, 0.98, 1.95, 0.05, 0.07, 0.26, [0.6, 0.6, 0.62, 0]);
  }
  addSteeringWheel(shape);
  for (const gaugeX of [-0.52, -0.34, 0.34, 0.52]) {
    shape.box(gaugeX, 0.7, 0.712, 0.13, 0.13, 0.02, [0.7, 0.68, 0.62, 0]);
    shape.box(gaugeX, 0.72, 0.7, 0.09, 0.09, 0.02, [0.03, 0.03, 0.035, 0]);
  }
  for (const benchZ of [-2.6, -1.4]) {
    shape.box(0, 0.1, benchZ, 1.7, 0.42, 0.45, [0.35, 0.1, 0.08, 0]);
  }
  shape.box(0, 0.1, 0.9, 1.5, 0.8, 0.35, woodColor);
  for (const postX of [-0.76, -0.26, 0.26, 0.76]) {
    shape.box(postX * 0.97, 0.9, 1.02, 0.035, 0.4, 0.035, [0.62, 0.62, 0.64, 0]);
  }
  shape.box(0, 1.3, 1.02, 1.54, 0.035, 0.045, [0.62, 0.62, 0.64, 0]);
  shape.box(0, 0.9, 1.02, 1.54, 0.03, 0.05, [0.62, 0.62, 0.64, 0]);
  shape.box(0, 0.1, -3.6, 2.1, 0.72, 0.1, hullColor);
};
