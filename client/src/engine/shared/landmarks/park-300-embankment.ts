// @ts-nocheck
export const { hypot, round, max, PI, atan2 } = Math;

const promenadeWestLine = [
  [-6679, 4822],
  [-6667, 4812],
  [-6638, 4794],
  [-6612, 4779],
  [-6598, 4771],
  [-6560, 4748],
  [-6536, 4736],
  [-6509, 4728],
  [-6489, 4725],
  [-6460, 4724],
  [-6437, 4724],
];

const promenadeEastLine = [
  [-6399, 4714],
  [-6380, 4704],
  [-6349, 4685],
  [-6316, 4660],
  [-6304, 4649],
  [-6264, 4610],
  [-6232, 4579],
  [-6209, 4564],
  [-6186, 4552],
  [-6148, 4539.5],
  [-6120, 4537.5],
  [-6092, 4541],
  [-6066, 4548],
];

const offsetPolyline = (polyline: number[][], offset: number) =>
  polyline.map((point: number[], i: number) => {
    const previous = polyline[max(0, i - 1)];
    const next = polyline[i + 1] || point;
    const tangentLength = hypot(next[0] - previous[0], next[1] - previous[1]);
    return [point[0] + ((next[1] - previous[1]) / tangentLength) * offset, point[1] - ((next[0] - previous[0]) / tangentLength) * offset];
  });

export const chainLines = [promenadeWestLine, promenadeEastLine].map((line) => offsetPolyline(line, -3.3));

const helipadAreas = [
  [-106.8, 1385.3, -116.4, 1375.6, -122.8, 1382, -112.2, 1392.6],
  [-165.8, 1351.5, -155.3, 1362.4, -149, 1356.3, -159.5, 1345.4],
];

export const embankmentPavedAreas = helipadAreas
  .map((corners) => ({
    outline: corners,
    layer: 1,
    isHole: 0,
  }))
  .concat(
    [promenadeWestLine, promenadeEastLine].map((line, lineIndex) => ({
      outline: [...offsetPolyline(line, 5.2), ...[...chainLines[lineIndex]].reverse()].flat(),
      layer: 1,
      isHole: 0,
    })),
  );
