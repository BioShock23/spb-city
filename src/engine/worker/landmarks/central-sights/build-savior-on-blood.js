import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.js';
import { addMosaicIcon, ornamentWhite } from './kit.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { addWindow } from '../facade-kit/kit.js';

const redBrick = [142, 96, 82];

const domeGold = [255, 190, 70];

const mosaicBlue = [64, 128, 172];

const roofTeal = [86, 142, 112];

const windowNavy = [40, 44, 52];

const addEnamelTile = (builder, x, y, tileWidth, tileHeight, z, color, seed) =>
  addFlatPolygon(
    builder,
    [
      [x - tileWidth / 2, y],
      [x + tileWidth / 2, y],
      [x + tileWidth / 2, y + tileHeight],
      [x - tileWidth / 2, y + tileHeight],
    ],
    z,
    color,
    41,
    [1, 1],
    15 + (seed % 6) * 30,
  );

const kokoshnikOutline = (x, y, archWidth, archHeight, segments = 12) => {
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI;
    const cosA = Math.cos(angle);
    points.push([
      x + (cosA * archWidth) / 2,
      y + archHeight * (0.8 * Math.sin(angle) + 0.2 * Math.max(0, 1 - Math.abs(cosA) * 2.4) ** 1.6),
    ]);
  }
  return points;
};

/** кокошник с каймой, заполнением и торцом */
const addKokoshnik = (builder, x, y, archWidth, archHeight, z, depth = 0.3, options = {}) => {
  const {
    rim: rimColor = ornamentWhite,
    fillColor = mosaicBlue,
    innerColor = [214, 176, 92],
    segments = 12,
    roof: sideColor = roofTeal,
  } = options;
  const outline = kokoshnikOutline(x, y, archWidth, archHeight, segments);
  addFlatPolygon(builder, outline, z + depth, rimColor);
  const material = options.hasMosaic && archWidth > 2.4 ? 36 : 15;
  addFlatPolygon(
    builder,
    kokoshnikOutline(x, y + 0.02, archWidth * 0.8, archHeight * 0.78, segments),
    z + depth + 0.05,
    fillColor,
    material,
  );
  if (options.iconScale) {
    addMosaicIcon(builder, x, y + 0.05, archHeight * 0.36 * options.iconScale, archHeight * 0.72, z + depth + 0.1, options.iconColor);
  } else if (innerColor) {
    addFlatPolygon(
      builder,
      kokoshnikOutline(x, y + 0.03, archWidth * 0.5, archHeight * 0.48, segments),
      z + depth + 0.1,
      innerColor,
      material,
    );
  }
  for (let i = 0; i < outline.length - 1; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[i + 1];
    const edgeLength = vectorLength(x1 - x0, y1 - y0) || 1;
    const normalX = (y1 - y0) / edgeLength;
    const normalY = -(x1 - x0) / edgeLength;
    const vertex = (px, py, pz) => builder.addVertex(px, py, pz, normalX, normalY, 0, 15, sideColor, px, pz);
    builder.addQuad(vertex(x0, y0, z + depth), vertex(x0, y0, z - 0.1), vertex(x1, y1, z - 0.1), vertex(x1, y1, z + depth));
  }
};

/** Спас на Крови: кокошники, шатёр, купола, колокольня */
export function buildSaviorOnBlood(builder) {
  const placeAt = (dx, dz, turn = 0) => {
    builder.at(728.2, 112, -11.8);
    const origin = builder.w(dx, dz);
    builder.at(origin[0], -origin[1], -11.8 + turn);
  };
  placeAt(0, 0);
  const octagonOptions = {
    segments: 8,
    flat: 1,
    startAngle: Math.PI / 8,
  };
  const addKokoshnikRing = (x, z, backZ, y, archWidth, archHeight, count, options, phase = 0) => {
    for (let i = 0; i < count; i++) {
      placeAt(x, z, ((i + phase) * 360) / count);
      addKokoshnik(builder, 0, y, archWidth, archHeight, backZ, 0.25, {
        hasMosaic: 1,
        segments: 8,
        ...options,
      });
    }
    placeAt(0, 0);
  };
  builder.box(3, 0, 0, 40, 24, 27, 27, redBrick).box(3, 0, 0, 41, 2.2, 28, 2, [172, 164, 152]);
  for (const [y, bandHeight, outset] of [
    [2.2, 0.5, 0.5],
    [9.4, 0.6, 0.4],
    [16.6, 0.6, 0.4],
    [22, 0.5, 0.35],
    [23.4, 0.8, 1],
  ]) {
    builder.box(3, y, 0, 40 + outset * 2, bandHeight, 27 + outset * 2, 15, ornamentWhite);
  }
  builder.box(3, 24.2, 0, 39, 0.7, 26, 3, roofTeal);
  for (const turn of [0, 180]) {
    placeAt(3, 0, turn);
    const wingDepth = 13.5;
    const frontZ = wingDepth + 1.4;
    builder.box(0, 0, wingDepth - 1, 21, 24, 4.8, 27, redBrick).box(0, 0, wingDepth - 1, 21.6, 2.2, 5.2, 2, [172, 164, 152]);
    for (const [y, bandHeight, outset] of [
      [2.2, 0.5, 0.2],
      [9.4, 0.6, 0.2],
      [16.6, 0.6, 0.2],
      [22, 0.5, 0.2],
      [23.4, 0.8, 0.5],
    ]) {
      addWallSlab(builder, 0, y, 21 + outset * 2, bandHeight, frontZ - 0.1, frontZ + outset, ornamentWhite);
    }
    addKokoshnik(builder, 0, 24.2, 21.6, 11, frontZ - 1.2, 1.2, {
      hasMosaic: 1,
      fillColor: redBrick,
      innerColor: [206, 184, 132],
      segments: 20,
    });
    addFlatPolygon(builder, kokoshnikOutline(0, 24.3, 14.6, 7.4, 16), frontZ + 0.16, [214, 170, 70], 36);
    for (const x of [-4.1, -2.1, 0, 2.1, 4.1]) {
      addMosaicIcon(
        builder,
        x,
        24.6,
        x ? 1.75 : 2.3,
        x ? (Math.abs(x) > 3 ? 3.3 : 4.1) : 5.6,
        frontZ + 0.3,
        x ? (Math.abs(x) > 3 ? [120, 46, 40] : [52, 104, 92]) : [40, 74, 150],
      );
    }
    for (let i = 1; i < 14; i++) {
      const angle = (i / 14) * Math.PI;
      addMedallion(
        builder,
        Math.cos(angle) * 9.6,
        24.4 + Math.sin(angle) * 8.3,
        frontZ + 0.06,
        0.5,
        0.5,
        i & 1 ? mosaicBlue : domeGold,
        0.1,
        6,
      );
    }
    for (const [x, frontZ2] of [
      [-6.4, frontZ],
      [0, frontZ],
      [6.4, frontZ],
      [-15.2, wingDepth],
      [15.2, wingDepth],
    ]) {
      for (const [floorY, windowHeight, windowWidth] of [
        [4.2, 3.2, 1.5],
        [11, 3.6, 1.6],
      ]) {
        for (const side of windowWidth ? [-1, 1] : [0]) {
          const x2 = x + side * 1.25;
          addWindow(builder, x2, floorY, windowWidth, windowHeight, frontZ2, {
            r: windowWidth / 2,
            frameColor: ornamentWhite,
            uv: [2, 5],
            frameWidth: 0.35,
            depth: 0.12,
          });
          addKokoshnik(builder, x2, floorY + windowHeight + 0.35, windowWidth + 1.1, 1.35, frontZ2, 0.3, {
            hasMosaic: 1,
            segments: 8,
            fillColor: roofTeal,
            innerColor: null,
          });
        }
      }
      addWallSlab(builder, x, 3.6, 5.2, 0.35, frontZ2, frontZ2 + 0.5, ornamentWhite);
      addWallSlab(builder, x, 10.4, 5.2, 0.35, frontZ2, frontZ2 + 0.5, ornamentWhite);
      for (let i = -2; i <= 2; i++) {
        addWallSlab(builder, x + i * 1.15, 18.2, 0.95, 0.95, frontZ2, frontZ2 + 0.08, ornamentWhite, 15, 1);
        addEnamelTile(
          builder,
          x + i * 1.15,
          18.25,
          0.84,
          0.84,
          frontZ2 + 0.12,
          i & 1 ? [206, 168, 82] : i ? mosaicBlue : [176, 58, 50],
          i + 9,
        );
      }
      for (let i = -3; i <= 3; i++) {
        addWallSlab(builder, x + i * 0.8, 20.6, 0.4, 0.9, frontZ2, frontZ2 + 0.2, ornamentWhite, 15, 1);
      }
    }
    for (const [x, frontZ2] of [
      [-9.6, frontZ],
      [-3.2, frontZ],
      [3.2, frontZ],
      [9.6, frontZ],
      [-11.6, wingDepth],
      [11.6, wingDepth],
      [-19.2, wingDepth],
      [19.2, wingDepth],
    ]) {
      addWallSlab(builder, x, 2.6, 1.3, 21, frontZ2, frontZ2 + 0.4, [158, 112, 96], 27);
      for (const y of [4.4, 7, 12, 14.6, 19.4]) {
        addWallSlab(builder, x, y - 0.9, 1.5, 0.3, frontZ2, frontZ2 + 0.5, ornamentWhite);
        addEnamelTile(builder, x, y - 0.35, 0.84, 0.84, frontZ2 + 0.46, y > 7 && y < 15 ? [206, 168, 82] : mosaicBlue, 4);
      }
    }
    const porchX = turn ? 14 : -14;
    const porchZ = 17.5;
    builder.box(porchX, 0, porchZ, 8, 0.6, 9, 2, [172, 164, 152]);
    for (const dx of [-3.2, 3.2]) {
      for (const dz of [-3.4, 3.4]) {
        builder.lathe(
          porchX + dx,
          0.6,
          porchZ + dz,
          [
            [0.7, 0],
            [0.7, 0.8],
            [0.45, 1],
            [0.6, 2.4],
            [0.45, 3.8],
            [0.75, 4.2],
            [0.75, 4.8],
          ],
          15,
          ornamentWhite,
          {
            segments: 8,
          },
        );
      }
    }
    builder.box(porchX, 5.4, porchZ, 8, 1.4, 8.2, 27, redBrick).box(porchX, 6.8, porchZ, 8.6, 0.4, 8.8, 15, ornamentWhite);
    addKokoshnik(builder, porchX, 6.9, 8.4, 5, porchZ + 3.6, 0.8, {
      hasMosaic: 1,
      fillColor: mosaicBlue,
      iconScale: 1.1,
      iconColor: [150, 50, 44],
      segments: 14,
    });
    for (const side of [1, -1]) {
      const porch = builder.w(porchX, porchZ);
      const baseYaw = -11.8 + turn;
      builder.at(porch[0], -porch[1], baseYaw + side * 90);
      addKokoshnik(builder, 0, 6.9, 8, 4.4, 3.4, 0.8, {
        hasMosaic: 1,
        fillColor: mosaicBlue,
        iconScale: 1.1,
        iconColor: [48, 110, 96],
        segments: 12,
      });
      placeAt(3, 0, turn);
    }
    builder
      .lathe(
        porchX,
        7.1,
        porchZ,
        [
          [3.5, 0],
          [3.4, 0.95],
        ],
        15,
        ornamentWhite,
        octagonOptions,
      )
      .lathe(
        porchX,
        8,
        porchZ,
        [
          [3.4, 0],
          [0.35, 9],
        ],
        21,
        roofTeal,
        {
          ...octagonOptions,
          uv: 'turn',
          uRepeats: 8,
          vRepeats: 4,
        },
      )
      .ball(porchX, 17.4, porchZ, 0.4, 0.5, 0.4, 11, domeGold, 8)
      .bar(porchX, 17.4, porchZ, porchX, 19, porchZ, 0.08, 11, domeGold);
  }
  placeAt(0, 0);
  for (const [z, apseRadius, apseHeight] of [
    [0, 6, 20],
    [8.8, 4, 16],
    [-8.8, 4, 16],
  ]) {
    builder
      .lathe(
        23,
        0,
        z,
        [
          [apseRadius, 0],
          [apseRadius, apseHeight],
        ],
        27,
        redBrick,
        {
          segments: 20,
          startAngle: -Math.PI / 2,
          arc: Math.PI,
        },
      )
      .lathe(
        23,
        apseHeight,
        z,
        [
          [apseRadius + 0.5, 0],
          [apseRadius + 0.5, 0.7],
          [apseRadius * 0.6, 2],
        ],
        3,
        roofTeal,
        {
          segments: 20,
        },
      )
      .lathe(
        24,
        apseHeight + 1.6,
        z,
        [
          [apseRadius * 0.42, 0],
          [apseRadius * 0.42, 3.4],
          [apseRadius * 0.55, 3.8],
        ],
        15,
        ornamentWhite,
        {
          segments: 14,
        },
      )
      .onion(24, apseHeight + 5.2, z, apseRadius * 0.6, apseRadius * 1.4, 11, domeGold);
    for (const y of [2.2, 8.6, apseHeight - 2]) {
      builder.lathe(
        23,
        y,
        z,
        [
          [apseRadius + 0.05, 0],
          [apseRadius + 0.35, 0],
          [apseRadius + 0.35, 0.5],
          [apseRadius + 0.05, 0.55],
        ],
        15,
        ornamentWhite,
        {
          segments: 16,
          startAngle: -Math.PI / 2,
          arc: Math.PI,
        },
      );
    }
    for (const angle of [-50, 0, 50]) {
      placeAt(23, z, 90 + angle);
      addWindow(builder, 0, 10, 1.2, 3.6, apseRadius - 0.02, {
        r: 0.6,
        frameColor: ornamentWhite,
        uv: [2, 4],
      });
      addKokoshnik(builder, 0, apseHeight - 1.3, 2.6, 1.6, apseRadius, 0.25, {
        hasMosaic: 1,
        segments: 8,
        innerColor: null,
      });
    }
    placeAt(0, 0);
  }
  builder
    .lathe(
      3,
      24,
      0,
      [
        [7.4, 0],
        [7.4, 21],
      ],
      27,
      redBrick,
      octagonOptions,
    )
    .lathe(
      3,
      24,
      0,
      [
        [8.6, 0],
        [8.6, 3],
        [7.4, 4],
      ],
      15,
      ornamentWhite,
      octagonOptions,
    );
  for (let i = 0; i < 8; i++) {
    placeAt(3, 0, i * 45);
    const drumZ = 6.84;
    addWindow(builder, 0, 33.4, 2.2, 7.4, drumZ, {
      r: 1.1,
      frameColor: ornamentWhite,
      frameWidth: 0.5,
      depth: 0.2,
      uv: [3, 8],
    });
    addKokoshnik(builder, 0, 41.4, 3.8, 2, drumZ, 0.3, {
      hasMosaic: 1,
      segments: 8,
      fillColor: mosaicBlue,
    });
    for (const x of [-2.55, 2.55]) {
      builder.lathe(
        x,
        28,
        drumZ + 0.1,
        [
          [0.4, 0],
          [0.28, 0.4],
          [0.28, 15],
          [0.5, 15.6],
        ],
        15,
        ornamentWhite,
        {
          segments: 6,
        },
      );
    }
    for (let i = 0; i < 4; i++) {
      addEnamelTile(builder, (i - 1.5) * 1.3, 29.6, 0.8, 0.8, drumZ + 0.1, i & 1 ? mosaicBlue : [206, 168, 82], i);
    }
    addWallSlab(builder, 0, 31.6, 5.6, 0.5, drumZ, drumZ + 0.5, ornamentWhite);
    addKokoshnik(builder, 0, 44.4, 5.6, 3.8, drumZ - 0.3, 0.8, {
      hasMosaic: 1,
      fillColor: mosaicBlue,
    });
  }
  placeAt(0, 0);
  builder.lathe(
    3,
    43.8,
    0,
    [
      [7.9, 0],
      [7.9, 0.7],
      [6.5, 2.4],
    ],
    15,
    ornamentWhite,
    octagonOptions,
  );
  addKokoshnikRing(
    3,
    0,
    5.4,
    47,
    4.2,
    3,
    8,
    {
      fillColor: roofTeal,
    },
    0.5,
  );
  builder.lathe(
    3,
    46,
    0,
    [
      [6.6, 0],
      [2.4, 16],
    ],
    21,
    [96, 136, 124],
    {
      ...octagonOptions,
      uv: 'turn',
      uRepeats: 16,
      vRepeats: 7,
      alpha: 30,
    },
  );
  for (let i = 0; i < 8; i++) {
    placeAt(0, 0);
    const angle = Math.PI / 8 + i * 0.7854;
    builder.bar(
      3 + Math.cos(angle) * 6.4,
      46.6,
      Math.sin(angle) * 6.4,
      3 + Math.cos(angle) * 2.4,
      62,
      Math.sin(angle) * 2.4,
      0.24,
      15,
      ornamentWhite,
    );
    placeAt(3, 0, i * 45);
    builder.box(0, 52.6, 4.2, 1.3, 2.2, 1.4, 15, ornamentWhite);
    addWindow(builder, 0, 52.8, 0.7, 1.6, 4.9, {
      uv: [1, 2],
      frameWidth: 0.1,
    });
    addKokoshnik(builder, 0, 54.7, 1.7, 1.1, 4.7, 0.3, {
      hasMosaic: 1,
      segments: 6,
      innerColor: null,
    });
  }
  placeAt(0, 0);
  builder
    .lathe(
      3,
      62,
      0,
      [
        [2.9, 0],
        [2.9, 0.6],
        [2.1, 0.8],
        [2.1, 4],
        [2.8, 4.6],
        [2.6, 5],
      ],
      15,
      ornamentWhite,
      {
        segments: 16,
      },
    )
    .lathe(
      3,
      64.6,
      0,
      [
        [2.14, 0],
        [2.14, 0.9],
      ],
      15,
      mosaicBlue,
      {
        segments: 16,
      },
    )
    .onion(3, 67, 0, 3.1, 8.8, 21, [58, 150, 110], {
      uv: 'turn',
      uRepeats: 6,
      vRepeats: 3,
      alpha: 255,
      segments: 32,
    })
    .cross(3, 75.4, 0, 3);
  for (const [x, z, domeColor, isOpaque] of [
    [-7, 8.8, [44, 110, 180], 1],
    [13, 8.8, [60, 150, 90], 0],
    [-7, -8.8, [214, 160, 50], 1],
    [13, -8.8, [70, 120, 190], 0],
  ]) {
    builder.box(x, 24, z, 8.4, 2.4, 8.4, 27, redBrick);
    addKokoshnikRing(x, z, 4, 25.8, 6.4, 3.6, 4, {
      fillColor: mosaicBlue,
    });
    builder
      .lathe(
        x,
        26,
        z,
        [
          [3.5, 0],
          [3.5, 9.8],
          [4.2, 10.2],
          [4.2, 11],
        ],
        15,
        ornamentWhite,
        {
          segments: 16,
        },
      )
      .lathe(
        x,
        33.6,
        z,
        [
          [3.56, 0],
          [3.56, 1.5],
        ],
        15,
        mosaicBlue,
        {
          segments: 16,
        },
      )
      .lathe(
        x,
        28.4,
        z,
        [
          [3.55, 0],
          [3.55, 1],
        ],
        27,
        redBrick,
        {
          segments: 16,
        },
      );
    for (let i = 0; i < 8; i++) {
      const angle = i * 0.7854;
      builder.lathe(
        x,
        29.9,
        z,
        [
          [3.58, 0],
          [3.58, 3],
        ],
        18,
        windowNavy,
        {
          segments: 1,
          startAngle: angle - 0.13,
          arc: 0.26,
        },
      );
      builder.lathe(
        x + Math.cos(angle + 0.39) * 3.6,
        29.4,
        z + Math.sin(angle + 0.39) * 3.6,
        [
          [0.36, 0],
          [0.24, 0.4],
          [0.24, 3.8],
          [0.4, 4.2],
        ],
        15,
        ornamentWhite,
        {
          segments: 6,
        },
      );
    }
    addKokoshnikRing(x, z, 3.7, 35, 2.5, 1.5, 8, {
      segments: 6,
      fillColor: [206, 168, 82],
      innerColor: null,
    });
    builder.onion(x, 36.8, z, 5, 12.2, 21, domeColor, {
      uv: 'turn',
      uRepeats: 10,
      vRepeats: 4,
      alpha: isOpaque ? 255 : 120,
      segments: 32,
    });
  }
  const towerRadius = 8;
  builder
    .lathe(
      -24,
      0,
      0,
      [
        [towerRadius, 0],
        [towerRadius, 31],
      ],
      27,
      redBrick,
      {
        segments: 20,
      },
    )
    .box(-18, 0, 0, 6, 24, 11, 27, redBrick)
    .lathe(
      -24,
      0,
      0,
      [
        [towerRadius + 0.4, 0],
        [towerRadius + 0.4, 2.2],
        [towerRadius, 2.4],
      ],
      2,
      [172, 164, 152],
      {
        segments: 20,
      },
    );
  for (const y of [9.4, 14, 18.6, 23.2, 27.8]) {
    builder.lathe(
      -24,
      y,
      0,
      [
        [towerRadius, 0],
        [towerRadius + 0.45, 0.05],
        [towerRadius + 0.45, 0.5],
        [towerRadius, 0.6],
      ],
      15,
      ornamentWhite,
      {
        segments: 20,
      },
    );
  }
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 11; i++) {
      placeAt(-24, 0, -90 + (i - 5) * 20);
      const tileColor = [[206, 168, 82], mosaicBlue, [190, 62, 54], roofTeal, [226, 220, 204]][(i * 2 + row * 3) % 5];
      addWallSlab(builder, 0, 10.8 + row * 4.6, 1.9, 2.4, towerRadius - 0.1, towerRadius + 0.14, ornamentWhite, 15, 1);
      addEnamelTile(builder, 0, 10.98 + row * 4.6, 1.56, 2.05, towerRadius + 0.2, tileColor, i * 5 + row * 7);
    }
  }
  placeAt(-24, 0, -90);
  addWallSlab(builder, 0, 1.2, 5.4, 6.4, towerRadius - 0.6, towerRadius + 0.2, [214, 172, 70], 11);
  addWallSlab(builder, 0, 1.8, 1, 5.4, towerRadius + 0.2, towerRadius + 0.3, [52, 84, 140]);
  addWallSlab(builder, 0, 5, 3.4, 0.9, towerRadius + 0.2, towerRadius + 0.3, [52, 84, 140]);
  addMosaicIcon(builder, 0, 1.7, 2.7, 4.6, towerRadius + 0.34, [60, 66, 130], domeGold);
  for (const x of [-1.95, 1.95]) {
    addMosaicIcon(builder, x, 1.9, 1, 2.9, towerRadius + 0.34, [130, 60, 50], domeGold);
  }
  addKokoshnik(builder, 0, 7.2, 7.6, 3.6, towerRadius - 0.2, 2.2, {
    hasMosaic: 1,
    rim: domeGold,
    fillColor: [206, 168, 82],
    innerColor: mosaicBlue,
    segments: 14,
    roof: domeGold,
  });
  addWallSlab(builder, 0, -2.6, 7.8, 3.6, towerRadius - 0.6, towerRadius + 2.1, [150, 142, 134], 2);
  for (const x of [-3.4, 3.4]) {
    builder.col(x, 1, towerRadius + 1.6, 0.3, 6.2, 15, ornamentWhite);
  }
  addKokoshnikRing(-24, 0, towerRadius - 0.3, 29.6, 5.2, 3.4, 10, {
    fillColor: mosaicBlue,
  });
  placeAt(0, 0);
  builder
    .lathe(
      -24,
      31,
      0,
      [
        [8.2, 0],
        [8.2, 1.2],
        [7, 1.3],
      ],
      15,
      ornamentWhite,
      {
        segments: 20,
      },
    )
    .lathe(
      -24,
      32.2,
      0,
      [
        [4.4, 0],
        [4.4, 8.4],
      ],
      15,
      [74, 58, 50],
      {
        segments: 12,
      },
    );
  for (let i = 0; i < 8; i++) {
    placeAt(0, 0);
    const angle = (i + 0.5) * 0.7854;
    builder.lathe(
      -24 + Math.cos(angle) * 6.6,
      32.2,
      Math.sin(angle) * 6.6,
      [
        [1, 0],
        [1, 0.8],
        [0.75, 1],
        [0.95, 3],
        [0.75, 5],
        [1.05, 5.6],
        [1.05, 6.2],
      ],
      15,
      ornamentWhite,
      {
        segments: 8,
      },
    );
    placeAt(-24, 0, i * 45);
    builder.lathe(
      0,
      34.6,
      5.4,
      [
        [0.85, 0],
        [0.75, 0.2],
        [0.45, 1],
        [0.05, 1.3],
      ],
      23,
      [96, 84, 56],
      {
        segments: 8,
      },
    );
  }
  placeAt(0, 0);
  builder
    .lathe(
      -24,
      38.4,
      0,
      [
        [5.6, 0],
        [7.5, 0],
        [7.5, 1.6],
        [8, 1.8],
        [8, 2.4],
        [5.6, 4],
      ],
      27,
      redBrick,
      {
        segments: 20,
      },
    )
    .lathe(
      -24,
      40,
      0,
      [
        [7.55, 0],
        [8.1, 0.1],
        [8.1, 0.6],
        [5.4, 2.2],
      ],
      15,
      ornamentWhite,
      {
        segments: 20,
      },
    );
  addKokoshnikRing(-24, 0, 7.1, 39.4, 4.8, 3.2, 8, {
    fillColor: mosaicBlue,
  });
  builder
    .lathe(
      -24,
      41,
      0,
      [
        [5.2, 0],
        [5.2, 7],
        [5.9, 7.4],
        [5.9, 8.4],
      ],
      15,
      ornamentWhite,
      {
        segments: 20,
      },
    )
    .lathe(
      -24,
      46.6,
      0,
      [
        [5.26, 0],
        [5.26, 0.9],
      ],
      15,
      mosaicBlue,
      {
        segments: 20,
      },
    );
  for (let i = 0; i < 12; i++) {
    builder.lathe(
      -24,
      43.2,
      0,
      [
        [5.26, 0],
        [5.26, 2.6],
      ],
      18,
      windowNavy,
      {
        segments: 1,
        startAngle: i * 0.5236 - 0.1,
        arc: 0.2,
      },
    );
  }
  builder
    .onion(-24, 49.2, 0, 6.3, 14.5, 11, domeGold, {
      segments: 36,
    })
    .cross(-24, 63.6, 0, 3.4);
  builder.solid(1, 0, 52, 33).round(-24, 0, 8);
  return builder;
}
