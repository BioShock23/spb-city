import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
const shipWhite = [232, 232, 226];

const hullBlack = [34, 36, 40];

const portholeColor = [44, 54, 62];

/** обводы: полнота носа и кормы, подъём палубы к носу */
interface HullShape {
  bow?: number;
  sternFullness?: number;
  sheer?: number;
}

const hullSections = (hullLength: number, beam: number, deckHeight: number, shape: HullShape = {}) => {
  const sections = [];
  for (let i = 0; i <= 14; i++) {
    const s = (i / 14) * 2 - 1;
    const fullness = s > 0 ? 1 - Math.pow(s, shape.bow || 2.6) : 1 - (1 - (shape.sternFullness ?? 0.72)) * Math.pow(-s, 3);
    sections.push([
      (s * hullLength) / 2,
      Math.max(0.12, (beam / 2) * fullness * (s > 0 ? 0.93 - 0.12 * s : 0.93)),
      Math.max(0.25, (beam / 2) * fullness),
      deckHeight + (s > 0 ? (shape.sheer ?? 1.4) * s * s : 0.5 * s * s),
    ]);
  }
  return sections;
};

/** ряд иллюминаторов по обоим бортам */
const addPortholes = (builder: MeshBuilder, fromX: number, toX: number, z: number, sections: number[][], count: number, size = 0.32) => {
  for (let i = 0; i < count; i++) {
    const x = fromX + ((toX - fromX) * i) / (count - 1);
    const index = Math.max(
      1,
      sections.findIndex((section: number[]) => section[0] >= x),
    );
    const previous = sections[index - 1];
    const next = sections[index];
    const t = (x - previous[0]) / (next[0] - previous[0]);
    const lerpSection = (channel: number) => previous[channel] + (next[channel] - previous[channel]) * t;
    const waterHalfBeam = lerpSection(1);
    const deckHalfBeam = lerpSection(2);
    const deckZ = lerpSection(3);
    const chineZ = -2.1 + (deckZ + 2.1) * 0.45;
    const chineHalfBeam = (waterHalfBeam * 2 + deckHalfBeam) / 3;
    const holeZ = z + size * 0.8;
    const halfBeam =
      holeZ < chineZ
        ? waterHalfBeam + ((chineHalfBeam - waterHalfBeam) * (holeZ + 1.65)) / (chineZ + 1.65)
        : chineHalfBeam + ((deckHalfBeam - chineHalfBeam) * (holeZ - chineZ)) / (deckZ - chineZ);
    for (const side of [1, -1]) {
      builder.box(x, z, side * halfBeam, size * 1.6, size * 1.6, 0.16, 18, portholeColor);
    }
  }
};

/** палубная надстройка с крышей и окнами */
const addDeckhouse = (builder: MeshBuilder, x: number, z: number, houseLength: number, houseWidth: number, houseHeight: number, color: number[], windowCount: number) => {
  builder
    .box(x, z, 0, houseLength, houseHeight, houseWidth, 15, color)
    .box(x, z + houseHeight, 0, houseLength + 0.7, 0.18, houseWidth + 0.7, 15, shipWhite);
  for (let i = 0; i < windowCount; i++) {
    for (const side of [1, -1]) {
      builder.box(
        x - houseLength / 2 + (houseLength * (i + 0.5)) / windowCount,
        z + houseHeight * 0.45,
        (side * houseWidth) / 2,
        (houseLength / windowCount) * 0.5,
        houseHeight * 0.34,
        0.12,
        18,
        portholeColor,
      );
    }
  }
  for (const end of [1, -1]) {
    builder.box(x + (end * houseLength) / 2, z + houseHeight * 0.45, 0, 0.12, houseHeight * 0.34, houseWidth * 0.8, 18, portholeColor);
  }
};

/** крейсер, подлодка, парусники и заодно Дом Советов */
export function buildShipsAndSovietHouse(builder: MeshBuilder) {
  {
    const funnelColor = [206, 160, 88];
    builder.at(-2608.7, -1247.9, 73.8);
    const cruiserHull = hullSections(93, 20, 4.2, {
      sheer: 1.8,
    });
    builder.hull(cruiserHull, -2.1, hullBlack, {
      belowWaterlineColor: [112, 40, 32],
      deck: [132, 104, 78],
    });
    addPortholes(builder, -34, 26, 2.1, cruiserHull, 14);
    addDeckhouse(builder, -6, 4.2, 52, 13.5, 2.7, funnelColor, 16);
    addDeckhouse(builder, -4, 6.9, 44, 11, 2.6, funnelColor, 13);
    addDeckhouse(builder, 19, 9.6, 10, 10.5, 2.6, shipWhite, 4);
    builder.box(20, 12.3, 0, 5, 2.4, 14.5, 15, shipWhite).box(22.4, 13, 0, 0.2, 1.1, 13, 18, portholeColor);
    for (const funnelX of [-13, 3]) {
      builder
        .lathe(
          funnelX,
          9.5,
          0,
          [
            [2, 0],
            [2, 10.4],
          ],
          15,
          funnelColor,
          {
            segments: 20,
          },
        )
        .lathe(
          funnelX,
          19.9,
          0,
          [
            [2.12, 0],
            [2.12, 2.2],
            [1.7, 2.25],
            [1.7, 1.2],
          ],
          15,
          hullBlack,
          {
            segments: 20,
          },
        );
      for (const side of [1, -1]) {
        builder.lathe(
          funnelX + 5,
          9.5,
          side * 3.8,
          [
            [0.45, 0],
            [0.45, 2.2],
            [0.8, 2.8],
            [0.7, 3.4],
          ],
          15,
          funnelColor,
          {
            segments: 10,
          },
        );
      }
    }
    for (const [mastX, mastHeight] of [
      [33, 26],
      [-30, 23],
    ]) {
      builder
        .bar(mastX, 4.5, 0, mastX, mastHeight, 0, 0.32, 15, funnelColor, 0.14)
        .bar(mastX, mastHeight * 0.72, -3.4, mastX, mastHeight * 0.72, 3.4, 0.09, 15, funnelColor);
      for (const side of [1, -1]) {
        builder.bar(mastX, mastHeight - 1, 0, mastX - 7, 5, side * 7, 0.035, 23, hullBlack);
      }
    }
    builder.bar(33, 24, 0, -30, 21, 0, 0.03, 23, hullBlack);
    for (const x of [-16, -6, 4, 12]) {
      for (const side of [1, -1]) {
        builder.ball(x, 10.35, side * 5.7, 2.9, 0.75, 0.95, 15, shipWhite);
      }
    }
    builder.bar(33, 6.5, 0, 43, 12, 0, 0.2, 15, funnelColor).solid(0, 0, 90, 18);
  }
  {
    const submarineColor = [58, 62, 66];
    builder.at(-2246, -764.2, 42.5);
    builder
      .tube(
        [
          [-37, -2.4, 0, 0.4, 0.3],
          [-30, -1.9, 0, 1.8, 1.5],
          [-15, -1.5, 0, 3, 2.4],
          [8, -1.4, 0, 3.2, 2.6],
          [26, -1.4, 0, 2.6, 2.3],
          [35, -1.2, 0, 1.5, 1.9],
          [38, -1, 0, 0.4, 1.3],
        ],
        15,
        submarineColor,
        {
          segments: 14,
          sub: 4,
        },
      )
      .box(0, 0.75, 0, 62, 0.42, 2.5, 15, [50, 54, 58]);
    builder
      .lathe(
        4,
        1.1,
        0,
        [
          [1, 0],
          [0.96, 4.2],
          [0.86, 4.6],
        ],
        15,
        submarineColor,
        {
          segments: 16,
          scaleX: 5.2,
          scaleZ: 1.15,
        },
      )
      .box(4, 5.6, 0, 8.4, 0.12, 1.6, 15, [50, 54, 58]);
    for (const periscopeX of [2.5, 4.2, 6]) {
      builder.bar(periscopeX, 5.6, 0, periscopeX, 8.6 + periscopeX * 0.2, 0, 0.12, 15, submarineColor);
    }
    for (let i = 0; i < 4; i++) {
      builder
        .box(6.8 - i * 1.1, 4, 1.12, 0.5, 0.5, 0.12, 18, portholeColor)
        .box(6.8 - i * 1.1, 4, -1.12, 0.5, 0.5, 0.12, 18, portholeColor);
    }
    builder.bar(-34, -1, 0, -37, 2.4, 0, 0.5, 15, submarineColor, 0.3).solid(0, 0, 70, 5);
  }
  for (const [x, y, yaw, hullLength, beam, hullColor, stripeColor, mastCount] of [
    [694.6, 1403.5, 24.2, 64, 11, [72, 48, 36], [196, 164, 96], 3],
    [-563.3, 972.7, 229.1, 60, 12.5, [84, 60, 46], shipWhite, 2],
  ] satisfies [x: number, y: number, yaw: number, hullLength: number, beam: number, hullColor: number[], stripeColor: number[], mastCount: number][]) {
    builder.at(x, y, yaw);
    const deckZ = 3;
    const sections = hullSections(hullLength, beam, deckZ, {
      sheer: 1.7,
      sternFullness: 0.82,
    });
    builder.hull(sections, -2.1, hullColor, {
      belowWaterlineColor: [52, 44, 40],
      deck: [158, 124, 84],
    });
    addPortholes(builder, -hullLength * 0.36, hullLength * 0.24, 1.2, sections, 13, 0.5);
    builder.box(-hullLength * 0.02, 2.35, 0, hullLength * 0.66, 0.28, beam * 0.965, 15, stripeColor);
    addDeckhouse(builder, -hullLength * 0.27, deckZ + 0.3, hullLength * 0.36, beam * 0.72, 2.7, hullColor, 9);
    addDeckhouse(builder, -hullLength * 0.36, deckZ + 3, hullLength * 0.2, beam * 0.62, 2.4, hullColor, 5);
    addDeckhouse(builder, hullLength * 0.12, deckZ + 0.1, hullLength * 0.22, beam * 0.55, 2.5, hullColor, 6);
    builder.bar(hullLength * 0.44, deckZ + 1.2, 0, hullLength * 0.64, deckZ + 5, 0, 0.3, 15, hullColor, 0.12);
    for (let i = 0; i < mastCount; i++) {
      const mastX = hullLength * (0.3 - i * (mastCount > 2 ? 0.27 : 0.42));
      const mastHeight = hullLength * (i == 1 || mastCount < 3 ? 0.5 : 0.42);
      builder.bar(mastX, deckZ, 0, mastX, deckZ + mastHeight, 0, 0.36, 15, hullColor, 0.12);
      for (const [yardLevel, yardSpan] of [
        [0.42, 0.9],
        [0.64, 0.7],
        [0.83, 0.45],
      ]) {
        builder
          .bar(
            mastX + 0.3,
            deckZ + mastHeight * yardLevel,
            -beam * yardSpan,
            mastX + 0.3,
            deckZ + mastHeight * yardLevel,
            beam * yardSpan,
            0.13,
            15,
            hullColor,
          )
          .tube(
            [
              [mastX + 0.3, deckZ + mastHeight * yardLevel + 0.25, -beam * yardSpan * 0.85, 0.2],
              [mastX + 0.3, deckZ + mastHeight * yardLevel + 0.32, 0, 0.32],
              [mastX + 0.3, deckZ + mastHeight * yardLevel + 0.25, beam * yardSpan * 0.85, 0.2],
            ],
            15,
            shipWhite,
            {
              segments: 6,
              sub: 1,
            },
          );
      }
      for (const side of [1, -1]) {
        for (const shroudOffset of [-2.2, 0, 2.2]) {
          builder.bar(mastX - 1 + shroudOffset, deckZ + 0.4, side * beam * 0.46, mastX, deckZ + mastHeight * 0.62, 0, 0.03, 23, hullBlack);
        }
      }
    }
    builder.solid(0, 0, hullLength * 0.94, beam * 0.9);
  }
  {
    const stoneColor = [190, 182, 170];
    const figureColor = [150, 142, 130];
    builder.at(535.5, -9676.9, 1.7);
    builder.box(-1.4, 0, 0, 3.4, 6.6, 86, 2, [142, 132, 126]).box(-1.4, 6.6, 0, 3.8, 0.5, 86.8, 15, stoneColor);
    for (let i = 0; i < 14; i++) {
      builder.col(-1.5, 7.1, -39 + i * 6, 1.15, 20.6, 15, stoneColor);
    }
    builder
      .box(-0.9, 27.7, 0, 4.4, 1.4, 103, 15, stoneColor)
      .box(-0.7, 29.1, 0, 3.6, 5.2, 101, 15, stoneColor)
      .box(-1.2, 34.3, 0, 5.4, 0.9, 104, 15, stoneColor);
    for (let i = 0; i < 40; i++) {
      builder.man(-2.75, 29.5, -46.8 + i * 2.4, 2.25, 15, figureColor);
    }
    builder.box(3, 35.2, 0, 6, 3.4, 34, 15, stoneColor).box(3, 38.6, 0, 6.8, 0.6, 35, 15, stoneColor);
    const emblemX = 0.2;
    builder
      .lathe(
        emblemX,
        43,
        0,
        [
          [0.01, 0],
          [2.9, 0.05],
          [3.2, 0.5],
          [2.6, 0.9],
          [0.01, 0.95],
        ],
        23,
        figureColor,
        {
          segments: 20,
        },
      )
      .box(emblemX - 0.6, 39.2, 0, 1.6, 4.4, 8.5, 15, stoneColor);
    for (const side of [1, -1]) {
      builder.hero(emblemX - 0.8, 39.2, side * 6.2, 2.3, Math.PI, 23, figureColor, {
        robe: 1,
      });
    }
    builder.ball(emblemX - 1.5, 41.8, 0, 0.3, 2.1, 1.8, 23, figureColor).solid(-1.2, 0, 4, 87);
  }
}
