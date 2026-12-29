import { addBalustrade, addPediment, addWindow, archOutline } from '../facade-kit/kit.js';
import { addUrn } from '../facade-kit/build-winter-palace-facades.js';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.js';
import { addCapital } from '../../../shared/landmarks/statues.js';
import { addMosaicIcon, gildedColor, shopGlass } from './kit.js';
import { addClockFace } from '../famous-buildings/kit.js';

/** лепной картуш с крыльями */
const addWingedOrnament = (builder, x, y, z, scale, color, material = 15) => {
  builder.ball(x, y, z + 0.12 * scale, 0.2 * scale, 0.24 * scale, 0.18 * scale, material, color, 8);
  for (const side of [1, -1]) {
    for (const [y2, rise, span] of [
      [0.12, 0.1, 0.62],
      [-0.12, -0.06, 0.5],
    ]) {
      const vertex = (dx, dy, dz) =>
        builder.addVertex(x + side * dx * scale, y + dy * scale, z + dz * scale, side * 0.2, 0.3, 1, material, color, dx, dy);
      const points = [
        vertex(0.12, y2 + 0.06, 0.1),
        vertex(span * 0.7, y2 + rise + 0.2, 0.14),
        vertex(span, y2 + rise * 1.6, 0.03),
        vertex(span * 0.75, y2 - 0.1, 0.08),
        vertex(0.14, y2 - 0.12, 0.1),
      ];
      for (let i = 1; i < 4; i++) {
        if (side > 0) {
          builder.indices.push(points[0], points[i + 1], points[i]);
        } else {
          builder.indices.push(points[0], points[i], points[i + 1]);
        }
      }
    }
  }
};

/** Петропавловский собор: неф, колокольня со шпилем и ангелом */
export function buildPeterAndPaulCathedral(builder) {
  const yellow = [232, 196, 120];
  const white = [232, 228, 214];
  const baseYaw = 25.7;
  const roofColor = [128, 140, 150];
  builder.at(37.1, 1240.9, baseYaw);
  builder
    .box(2, 0, 0, 58, 15, 29, 15, yellow)
    .box(2, 15, 0, 59.5, 1, 30.5, 15, white)
    .box(4, 16, 0, 50, 3, 17, 15, yellow)
    .addPediment(4, 19, 0, 18, 3.4, 50, 15, yellow, Math.PI / 2)
    .box(31, 0, 0, 3, 17, 20, 15, yellow)
    .addPediment(31, 17, 0, 20, 5, 3, 15, white, Math.PI / 2);
  {
    const roofVertex = (vx, vy, vz, roofSide) => builder.addVertex(vx, vy, vz, 0, 0.95, roofSide * 0.3, 3, roofColor, vz, vx);
    for (const side of [1, -1]) {
      const lowerSlope = [
        roofVertex(-22, 16, side * 15.2, side),
        roofVertex(31, 16, side * 15.2, side),
        roofVertex(31, 19.4, side * 8.4, side),
        roofVertex(-22, 19.4, side * 8.4, side),
      ];
      const upperSlope = [
        roofVertex(-21, 18.9, side * 9.4, side),
        roofVertex(29.2, 18.9, side * 9.4, side),
        roofVertex(29.2, 22.7, 0, side),
        roofVertex(-21, 22.7, 0, side),
      ];
      for (const quad of [lowerSlope, upperSlope]) {
        if (side > 0) {
          builder.addQuad(...quad);
        } else {
          builder.addQuad(quad[1], quad[0], quad[3], quad[2]);
        }
      }
    }
  }
  const towerX = -25;
  const towerOrigin = builder.w(towerX, 0);
  const naveOrigin = builder.w(2, 0);
  for (const turn of [0, 180]) {
    builder.at(naveOrigin[0], -naveOrigin[1], baseYaw + turn);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 6.8;
      addWindow(builder, x, 3.2, 2.5, 8.6, 14.5, {
        r: 1.25,
        frameColor: white,
        uv: [4, 9],
        frameWidth: 0.35,
        segments: 10,
        sill: 1,
      });
      addWingedOrnament(builder, x, 12.05, 14.75, 0.9, white);
      addWallSlab(builder, x, 12.6, 2, 0.9, 14.5, 14.7, white);
      if (i) {
        addWallSlab(builder, x - 3.4, 0.8, 1.1, 14.2, 14.5, 14.9, white);
      }
    }
    addWallSlab(builder, 0, 0, 58, 0.9, 14.4, 14.9, [176, 166, 150], 2);
  }
  builder
    .at(37.1, 1240.9, baseYaw)
    .box(towerX, 0, 0, 16, 20, 26, 15, yellow)
    .box(towerX, 20, 0, 17, 1, 27, 15, white)
    .box(towerX, 21, 0, 13, 12, 13, 15, yellow)
    .box(towerX, 33, 0, 14.2, 1, 14.2, 15, white)
    .box(towerX, 34, 0, 10.5, 12.4, 10.5, 15, yellow)
    .box(towerX, 46.4, 0, 12, 0.9, 12, 15, white);
  builder.at(towerOrigin[0], -towerOrigin[1], baseYaw - 90);
  for (const side of [1]) {
    for (const x of [-12.2, -8.6, -4.6, 4.6, 8.6, 12.2]) {
      addWallSlab(builder, x, 1, 1.3, 18, 8, 8 + 0.45, white);
      addWallSlab(builder, x, 18.35, 1.75, 0.6, 8, 8 + 0.62, white);
      addCapital(builder, x, 16.7, 8 + 0.12, 0.62, 1.7, 15, white, 1);
      addWallSlab(builder, x, 1, 1.6, 0.55, 8, 8 + 0.6, white);
      addWallSlab(builder, x, 1.55, 1.45, 0.25, 8, 8 + 0.53, white);
    }
    addWallSlab(builder, 0, 0, 26.4, 1, 8 - 0.1, 8 + 0.6, [176, 166, 150], 2);
    addWallSlab(builder, 0, 10.6, 26.4, 0.5, 8, 8 + 0.4, white);
    addWallSlab(builder, 0, 11.1, 26.6, 0.18, 8, 8 + 0.55, white);
    addWallSlab(builder, 0, 18.95, 26.6, 0.35, 8, 8 + 0.62, white);
    addWallSlab(builder, 0, 19.3, 26.4, 0.7, 8, 8 + 0.5, white);
    for (let i = 0; i < 44; i++) {
      addWallSlab(builder, (i - 21.5) * 0.6, 19.72, 0.3, 0.28, 8 + 0.4, 8 + 0.75, white);
    }
    addWallSlab(builder, 0, 20.02, 27.4, 0.3, 8 - 0.2, 8 + 1.05, white);
    addWallSlab(builder, 0, 20.32, 27.8, 0.4, 8 - 0.2, 8 + 1.25, white);
    for (const x of [-10.4, 10.4, -6.6, 6.6]) {
      addWindow(builder, x, 3, 1.5, 5, 8, {
        r: 0.75,
        frameColor: white,
        uv: [2, 5],
        segments: 10,
        sill: 1,
      });
      addWingedOrnament(builder, x, 8.95, 8 + 0.12, 1, white);
      addWindow(builder, x, 12.4, 1.5, 3.6, 8, {
        frameColor: white,
        uv: [2, 4],
        sill: 1,
      });
      addPediment(builder, x, 16.45, 2.5, 0.55, 8, 8 + 0.5, white, Math.abs(x) > 8);
    }
    addFlatPolygon(builder, archOutline(0, 11.4, 5.6, 6.6, 2.8, 14), 8 + 0.14, white);
    addFlatPolygon(builder, archOutline(0, 11.65, 5.1, 6.1, 2.55, 14), 8 + 0.2, [70, 100, 150], 36);
    for (const [x, halfSpan] of [
      [0, 3.7],
      [-1.35, 3],
      [1.35, 3],
    ]) {
      addMosaicIcon(
        builder,
        x,
        11.75,
        halfSpan * 0.42,
        halfSpan * 1.25,
        8 + 0.26,
        x ? (x < 0 ? [60, 100, 70] : [150, 60, 50]) : [60, 90, 170],
      );
    }
    addWingedOrnament(builder, 0, 18.5, 8 + 0.5, 1.3, white);
    addFlatPolygon(builder, archOutline(0, 0.4, 3.6, 6.6, 1.8, 14), 8 + 0.3, white);
    addFlatPolygon(builder, archOutline(0, 0.4, 2.8, 6, 1.4, 14), 8 + 0.35, [74, 50, 34]);
    for (const side of [1, -1]) {
      for (const [y, panelHeight] of [
        [0.7, 1.1],
        [2, 1.5],
        [3.7, 1],
      ]) {
        for (const [inset, depth] of [
          [0, 0.44],
          [0.12, 0.5],
        ]) {
          addWallSlab(
            builder,
            side * 0.68,
            y + inset,
            1.05 - inset * 2,
            panelHeight - inset * 2,
            8 + 0.34,
            8 + depth,
            inset ? [96, 66, 44] : [112, 78, 52],
          );
        }
      }
      builder.ball(side * 0.12, 2.9, 8 + 0.5, 0.07, 0.1, 0.08, 11, gildedColor, 7);
    }
    addWallSlab(builder, 0, 4.95, 2.8, 0.16, 8 + 0.34, 8 + 0.55, [112, 78, 52]);
    addWingedOrnament(builder, 0, 5.7, 8 + 0.45, 0.95, gildedColor, 11);
    for (const side of [1, -1]) {
      for (const x of [2.5, 3.5]) {
        builder.col(side * x, 0.4, 8 + 1.3, 0.32, 7.2, 15, white);
      }
    }
    addWallSlab(builder, 0, 7.6, 8.4, 0.5, 8, 8 + 1.9, white);
    addWallSlab(builder, 0, 8.1, 8.7, 0.2, 8, 8 + 2.1, white);
    addWallSlab(builder, 0, 8.3, 9, 0.14, 8, 8 + 2.3, white);
    addPediment(builder, 0, 8.42, 9, 1.75, 8, 8 + 2.05, white);
    for (const side of [1, -1]) {
      const pedimentVertex = (vx, vy, vz) => builder.addVertex(vx * side, vy, 8 + vz, 0.35 * side, 0.9, 0, 15, white, vx, vz);
      const slopeQuad = [
        pedimentVertex(4.6, 8.42, 2.35),
        pedimentVertex(4.6, 8.42, 0),
        pedimentVertex(0, 10.35, 0),
        pedimentVertex(0, 10.35, 2.35),
      ];
      const faceVertex = (fx, fy) => builder.addVertex(fx * side, fy, 8 + 2.35, 0, 0, 1, 15, white, fx, fy);
      const faceQuad = [faceVertex(4.6, 8.42), faceVertex(0, 10.35), faceVertex(0, 10.05), faceVertex(3.9, 8.42)];
      if (side > 0) {
        builder.addQuad(...slopeQuad);
        builder.addQuad(...faceQuad);
      } else {
        builder.addQuad(slopeQuad[1], slopeQuad[0], slopeQuad[3], slopeQuad[2]);
        builder.addQuad(faceQuad[1], faceQuad[0], faceQuad[3], faceQuad[2]);
      }
    }
    addWingedOrnament(builder, 0, 9.1, 8 + 2.1, 1.1, white);
    for (const side of [1, -1]) {
      const profile = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        profile.push([side * (6.5 + 6 * (1 - Math.sin(t * 1.5708))), 21 + 10 * (1 - Math.cos(t * 1.5708))]);
      }
      for (const wallZ of [7.4]) {
        const scrollVertex = (point, vz, normalX, normalY, normalZ) =>
          builder.addVertex(point[0], point[1], vz, normalX, normalY, normalZ, 15, white, point[0], point[1]);
        for (let i = 0; i < 8; i++) {
          const start = profile[i];
          const end = profile[i + 1];
          const innerStart = [side * 6.4, start[1]];
          const innerEnd = [side * 6.4, end[1]];
          const front = [
            scrollVertex(innerStart, wallZ, 0, 0, 1),
            scrollVertex(start, wallZ, 0, 0, 1),
            scrollVertex(end, wallZ, 0, 0, 1),
            scrollVertex(innerEnd, wallZ, 0, 0, 1),
          ];
          const back = [
            scrollVertex(innerStart, wallZ - 3, 0, 0, -1),
            scrollVertex(start, wallZ - 3, 0, 0, -1),
            scrollVertex(end, wallZ - 3, 0, 0, -1),
            scrollVertex(innerEnd, wallZ - 3, 0, 0, -1),
          ];
          const edge = [
            scrollVertex(start, wallZ, side * 0.8, 0.6, 0),
            scrollVertex(start, wallZ - 3, side * 0.8, 0.6, 0),
            scrollVertex(end, wallZ - 3, side * 0.8, 0.6, 0),
            scrollVertex(end, wallZ, side * 0.8, 0.6, 0),
          ];
          if (side > 0) {
            builder.addQuad(...front);
            builder.addQuad(back[1], back[0], back[3], back[2]);
            builder.addQuad(...edge);
          } else {
            builder.addQuad(front[1], front[0], front[3], front[2]);
            builder.addQuad(...back);
            builder.addQuad(edge[1], edge[0], edge[3], edge[2]);
          }
        }
      }
      addUrn(builder, side * 11.6, 21, 6.4, 2.2, white);
    }
  }
  for (let turn = 0; turn < 4; turn++) {
    builder.at(towerOrigin[0], -towerOrigin[1], baseYaw + turn * 90);
    for (const [halfWidth, y, tierHeight, windowRadius, windowHeight] of [
      [6.5, 21, 12, 1.25, 6.4],
      [5.25, 34, 12.4, 1.2, 7],
    ]) {
      for (const side of [1, -1]) {
        for (const x of [halfWidth - 0.6, halfWidth - 2]) {
          addWallSlab(builder, side * x, y, 0.95, tierHeight, halfWidth, halfWidth + 0.35, white);
          addCapital(builder, side * x, y + tierHeight - 1.3, halfWidth + 0.1, 0.44, 1.3, 15, white, 1);
        }
      }
      addWindow(builder, 0, y + 2.4, windowRadius * 2, windowHeight, halfWidth, {
        r: windowRadius,
        frameColor: white,
        uv: [3, 6],
        frameWidth: 0.45,
        segments: 10,
      });
      addWingedOrnament(builder, 0, y + windowHeight + 3.35, halfWidth + 0.2, 1.1, white);
      addWallSlab(builder, 0, y + tierHeight - 0.05, halfWidth * 2 + 0.9, 0.3, halfWidth, halfWidth + 0.75, white);
      if (y > 30) {
        for (const side of [1, -1]) {
          addUrn(builder, side * (halfWidth + 0.75), y, halfWidth + 0.75, 1.15, white);
        }
      }
      addPediment(builder, 0, y + windowHeight + 3.1, 4.6, 1, halfWidth, halfWidth + 0.45, white, 1);
      addBalustrade(builder, -1.6, 1.6, y + 1.1, halfWidth + 0.35, white, 1.1, 0.5);
    }
    addClockFace(builder, 0, 50.4, 5.9, 1.5);
    builder.lathe(
      0,
      48.2,
      5.1,
      [
        [2, 0],
        [2, 4.2],
        [1.2, 5],
      ],
      11,
      gildedColor,
      {
        segments: 12,
      },
    );
  }
  builder.at(37.1, 1240.9, baseYaw);
  const octagonOptions = {
    segments: 8,
    flat: 1,
    startAngle: Math.PI / 8,
  };
  builder
    .lathe(
      towerX,
      47.3,
      0,
      [
        [6.2, 0],
        [6.4, 1.8],
        [5.4, 4.6],
        [3.8, 6.8],
        [3.3, 8.4],
      ],
      11,
      gildedColor,
      octagonOptions,
    )
    .lathe(
      towerX,
      55.6,
      0,
      [
        [3.2, 0],
        [3.2, 5.6],
        [3.8, 5.9],
        [3.6, 6.6],
      ],
      15,
      white,
      octagonOptions,
    )
    .lathe(
      towerX,
      62,
      0,
      [
        [3.5, 0],
        [3, 2],
        [2.1, 3.4],
        [1.9, 3.8],
      ],
      11,
      gildedColor,
      octagonOptions,
    )
    .lathe(
      towerX,
      65.6,
      0,
      [
        [1.9, 0],
        [1.9, 3],
        [2.3, 3.3],
      ],
      15,
      white,
      octagonOptions,
    )
    .lathe(
      towerX,
      68.8,
      0,
      [
        [2.2, 0],
        [1.5, 1.6],
        [1.2, 3],
        [0.22, 43],
        [0.12, 45.6],
      ],
      11,
      gildedColor,
      octagonOptions,
    );
  for (let i = 0; i < 8; i++) {
    const angle = i * 0.7854;
    builder.lathe(
      towerX,
      56.8,
      0,
      [
        [3.24, 0],
        [3.24, 3.4],
      ],
      18,
      shopGlass,
      {
        segments: 1,
        startAngle: angle - 0.17,
        arc: 0.34,
      },
    );
    builder.lathe(
      towerX,
      66,
      0,
      [
        [1.94, 0],
        [1.94, 2.1],
      ],
      18,
      shopGlass,
      {
        segments: 1,
        startAngle: angle - 0.15,
        arc: 0.3,
      },
    );
  }
  builder
    .ball(towerX, 115, 0, 0.8, 0.8, 0.8, 11, gildedColor)
    .man(towerX, 115.8, 0, 2, 11, gildedColor, {
      wing: 1,
    })
    .cross(towerX, 116.4, 0, 3.4);
  builder.lathe(
    18,
    19,
    0,
    [
      [5.2, 0],
      [5.2, 9.5],
      [6, 10],
      [5.8, 10.8],
    ],
    15,
    yellow,
    {
      segments: 16,
    },
  );
  for (let i = 0; i < 8; i++) {
    const angle = i * 0.7854;
    builder
      .lathe(
        18,
        21.6,
        0,
        [
          [5.26, 0],
          [5.26, 5.4],
        ],
        18,
        shopGlass,
        {
          segments: 1,
          startAngle: angle - 0.15,
          arc: 0.3,
        },
      )
      .box(18 + Math.cos(angle + 0.39) * 5.2, 20, Math.sin(angle + 0.39) * 5.2, 0.8, 8.6, 0.8, 15, white);
  }
  builder
    .lathe(
      18,
      29.8,
      0,
      [
        [5.5, 0],
        [5.3, 2],
        [4.4, 4.2],
        [2.6, 6],
        [1.6, 6.6],
      ],
      3,
      roofColor,
      {
        segments: 16,
      },
    )
    .lathe(
      18,
      36.2,
      0,
      [
        [1.5, 0],
        [1.5, 2.4],
        [1.9, 2.7],
      ],
      15,
      yellow,
      {
        segments: 8,
      },
    )
    .onion(18, 38.8, 0, 1.7, 4, 11, gildedColor);
  builder.solid(2, 0, 62, 30).solid(towerX, 0, 17, 27);
  return builder;
}
