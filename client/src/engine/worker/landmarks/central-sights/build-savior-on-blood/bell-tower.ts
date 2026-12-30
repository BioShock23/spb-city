import { addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addMosaicIcon, ornamentWhite } from '../kit.ts';
import {
  addEnamelTile,
  addKokoshnik,
  addKokoshnikRing,
  domeGold,
  mosaicBlue,
  placeAt,
  redBrick,
  roofTeal,
  windowNavy,
} from './brick-decor.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

const towerRadius = 8;

/** круглый ствол колокольни с изразцовыми щитами */
const addTowerShaft = (builder: MeshBuilder) => {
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
      placeAt(builder, -24, 0, -90 + (i - 5) * 20);
      const tileColor = [[206, 168, 82], mosaicBlue, [190, 62, 54], roofTeal, [226, 220, 204]][(i * 2 + row * 3) % 5];
      addWallSlab(builder, 0, 10.8 + row * 4.6, 1.9, 2.4, towerRadius - 0.1, towerRadius + 0.14, ornamentWhite, 15, 1);
      addEnamelTile(builder, 0, 10.98 + row * 4.6, 1.56, 2.05, towerRadius + 0.2, tileColor, i * 5 + row * 7);
    }
  }
};

/** распятие под золотым навесом на западной стене */
const addCrucifixion = (builder: MeshBuilder) => {
  placeAt(builder, -24, 0, -90);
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
};

/** звонница: столбы и колокола */
const addBelfry = (builder: MeshBuilder) => {
  addKokoshnikRing(builder, -24, 0, towerRadius - 0.3, 29.6, 5.2, 3.4, 10, {
    fillColor: mosaicBlue,
  });
  placeAt(builder, 0, 0);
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
    placeAt(builder, 0, 0);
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
    placeAt(builder, -24, 0, i * 45);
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
};

/** барабан и золотой купол над звонницей */
const addTowerDome = (builder: MeshBuilder) => {
  placeAt(builder, 0, 0);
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
  addKokoshnikRing(builder, -24, 0, 7.1, 39.4, 4.8, 3.2, 8, {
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
};

/** колокольня */
export const addBellTower = (builder: MeshBuilder) => {
  addTowerShaft(builder);
  addCrucifixion(builder);
  addBelfry(builder);
  addTowerDome(builder);
};
