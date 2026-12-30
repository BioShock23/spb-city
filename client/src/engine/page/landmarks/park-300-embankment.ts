import { PI, atan2, chainLines, hypot, max, round } from '../../shared/landmarks/park-300-embankment.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

const placeAlongSegment = (builder: MeshBuilder, start: number[], end: number[]) => {
  builder.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (atan2(end[1] - start[1], end[0] - start[0]) * 180) / PI);
  return hypot(end[0] - start[0], end[1] - start[1]);
};

const graniteBlockLines = [
  [
    [-6672, 4811],
    [-6612, 4774],
  ],
  [
    [-6604, 4768],
    [-6563, 4744],
    [-6550, 4737],
  ],
  [
    [-6540, 4733],
    [-6524, 4727],
    [-6512, 4723],
    [-6499, 4721],
    [-6489, 4720],
    [-6477, 4719],
    [-6458, 4707],
    [-6446, 4699],
  ],
  [
    [-6402, 4689],
    [-6366, 4690],
    [-6322, 4658],
    [-6318, 4654],
  ],
  [
    [-6311, 4646],
    [-6266, 4604],
  ],
  [
    [-6259, 4597],
    [-6252, 4590],
    [-6228, 4569],
    [-6209, 4558],
  ],
  [
    [-6199, 4552],
    [-6192, 4548],
    [-6171, 4542],
    [-6148, 4536],
    [-6120, 4534],
    [-6090, 4537],
    [-6067, 4543],
  ],
];

/** режет ломаную на отрезки примерно заданной длины */
const splitPolyline = (polyline: number[][], pieceLength: number) => {
  const pieces = [];
  for (let i = 0; i < polyline.length - 1; i++) {
    const start = polyline[i];
    const end = polyline[i + 1];
    const pieceCount = max(1, round(hypot(end[0] - start[0], end[1] - start[1]) / pieceLength));
    for (let pieceIndex = 0; pieceIndex < pieceCount; pieceIndex++) {
      pieces.push([
        [start[0] + ((end[0] - start[0]) * pieceIndex) / pieceCount, start[1] + ((end[1] - start[1]) * pieceIndex) / pieceCount],
        [
          start[0] + ((end[0] - start[0]) * (pieceIndex + 1)) / pieceCount,
          start[1] + ((end[1] - start[1]) * (pieceIndex + 1)) / pieceCount,
        ],
      ]);
    }
  }
  return pieces;
};

const graniteColor = [176, 172, 166];

const graniteTopColor = [190, 186, 180];

const ironColor = [34, 34, 36];

const graniteBlocks = graniteBlockLines.flatMap((line) => splitPolyline(line, 3.1));

const chainSpans = chainLines.flatMap((line) => splitPolyline(line, 3));

const buildGraniteBlock = (builder: MeshBuilder, start: number[], end: number[]) => {
  const blockLength = placeAlongSegment(builder, start, end);
  builder
    .box(0, -0.2, 0, blockLength - 0.02, 0.34, 0.86, 2, graniteColor)
    .box(0, 0.14, 0, blockLength * 0.5, 0.26, 0.5, 2, graniteColor)
    .box(0, 0.4, 0, blockLength - 0.05, 0.36, 0.78, 2, graniteTopColor);
};

const buildChainSpan = (builder: MeshBuilder, start: number[], end: number[]) => {
  const spanLength = placeAlongSegment(builder, start, end);
  builder.lathe(
    -spanLength / 2,
    0,
    0,
    [
      [0.17, 0],
      [0.17, 0.1],
      [0.1, 0.16],
      [0.1, 0.34],
      [0.17, 0.42],
      [0.13, 0.56],
      [0.03, 0.62],
    ],
    23,
    ironColor,
    {
      segments: 7,
    },
  );
  const chainHeight = (t: number) => 0.42 - 0.26 * 4 * t * (1 - t);
  for (let i = 0; i < 5; i++) {
    builder.bar(
      -spanLength / 2 + (spanLength * i) / 5,
      chainHeight(i / 5),
      0,
      -spanLength / 2 + (spanLength * (i + 1)) / 5,
      chainHeight((i + 1) / 5),
      0,
      0.028,
      23,
      ironColor,
    );
  }
};

/** раскладывает блоки и цепи по клеткам 60 метров */
type BuildPiece = (builder: MeshBuilder, start: number[], end: number[]) => void;

/** Клетка набережной со своими блоками и цепями. */
interface EmbankmentCell {
  x: number;
  y: number;
  pieces: [BuildPiece, number[][]][];
}

const groupByCell = () => {
  const cells = new Map<string, EmbankmentCell>();
  const addPiece = (buildPiece: BuildPiece, piece: number[][]) => {
    const centerX = (piece[0][0] + piece[1][0]) / 2;
    const centerY = (piece[0][1] + piece[1][1]) / 2;
    const cellKey = round(centerX / 60) + ',' + round(centerY / 60);
    let cell = cells.get(cellKey);
    if (!cell) {
      cells.set(
        cellKey,
        (cell = {
          x: round(centerX / 60) * 60,
          y: round(centerY / 60) * 60,
          pieces: [],
        }),
      );
    }
    cell.pieces.push([buildPiece, piece]);
  };
  graniteBlocks.forEach((piece) => addPiece(buildGraniteBlock, piece));
  chainSpans.forEach((piece) => addPiece(buildChainSpan, piece));
  return [...cells.values()];
};

const stoneFigures = [
  [-6076, 4566, 1.5],
  [-6079, 4568.4, 1.25],
  [-6082.4, 4569, 1.1],
  [-6085.8, 4568, 1.2],
  [-6088.4, 4565.4, 1.35],
];

const stoneFiguresFocus = [-6082, 4561];

/** пять каменных фигур полукругом, кто именно не ясно */
function* buildStoneFigures(builder: MeshBuilder) {
  const stoneColor = [74, 72, 72];
  for (const [x, y, scale] of stoneFigures) {
    builder.at(x, y, (atan2(stoneFiguresFocus[1] - y, stoneFiguresFocus[0] - x) * 180) / PI + 90);
    builder.box(0, -0.1, 0, 1.5, 0.22, 1.5, 2, [150, 146, 140]).lathe(
      0,
      0.12,
      0,
      [
        [0.42 * scale, 0],
        [0.44 * scale, 0.1 * scale],
        [0.33 * scale, 0.16 * scale],
        [0.36 * scale, 0.5 * scale],
        [0.33 * scale, 0.86 * scale],
        [0.22 * scale, 1 * scale],
        [0.26 * scale, 1.12 * scale],
        [0.25 * scale, 1.34 * scale],
        [0.36 * scale, 1.38 * scale],
        [0.33 * scale, 1.48 * scale],
        [0.2 * scale, 1.62 * scale],
        [0.02, 1.68 * scale],
      ],
      2,
      stoneColor,
      {
        segments: 14,
      },
    );
    for (const side of [1, -1]) {
      builder.ball(side * 0.09 * scale, 0.12 + 1.27 * scale, 0.2 * scale, 0.07 * scale, 0.06 * scale, 0.07 * scale, 2, stoneColor, 8);
      builder.tube(
        [
          [side * 0.34 * scale, 0.12 + 0.82 * scale, 0.02 * scale, 0.09 * scale],
          [side * 0.36 * scale, 0.12 + 0.6 * scale, 0.14 * scale, 0.085 * scale],
          [side * 0.12 * scale, 0.12 + (0.56 + side * 0.07) * scale, 0.35 * scale, 0.075 * scale],
        ],
        2,
        stoneColor,
        {
          segments: 7,
          sub: 2,
        },
      );
    }
    builder.ball(0, 0.12 + 1.2 * scale, 0.25 * scale, 0.055 * scale, 0.09 * scale, 0.06 * scale, 2, stoneColor, 8);
    yield;
  }
}

export const embankmentDetails = [
  ...groupByCell().map((cell) => ({
    x: cell.x,
    y: cell.y,
    r: 42,
    see: [40, 90, 140],
    build: function* (builder: MeshBuilder) {
      let builtCount = 0;
      for (const [buildPiece, piece] of cell.pieces) {
        buildPiece(builder, ...(piece as [number[], number[]]));
        if (++builtCount % 8 == 0) {
          yield;
        }
      }
    },
  })),
  {
    x: -6082,
    y: 4566,
    r: 5,
    see: [45, 90, 130],
    build: buildStoneFigures,
  },
];

export const embankmentClearings = [
  ...stoneFigures.map(([x, y]) => [x, y, 1.2]),
  ...graniteBlocks.map(([start, end]) => [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, 2.2]),
  ...chainSpans.map(([start]) => [...start, 0.8]),
];

export const embankmentColliders = () => {
  const segments = graniteBlocks.map(([start, end]) => [...start, ...end]);
  for (const [x, y] of stoneFigures) {
    segments.push([x - 0.4, y, x + 0.4, y], [x, y - 0.4, x, y + 0.4]);
  }
  return segments;
};
