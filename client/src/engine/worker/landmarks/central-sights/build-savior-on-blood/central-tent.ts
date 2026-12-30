import { addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addWindow } from '../../facade-kit/kit.ts';
import { ornamentWhite } from '../kit.ts';
import { addEnamelTile, addKokoshnik, addKokoshnikRing, mosaicBlue, octagonOptions, placeAt, redBrick, roofTeal } from './brick-decor.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** восьмигранный барабан под шатром */
const addDrum = (builder: MeshBuilder) => {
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
    placeAt(builder, 3, 0, i * 45);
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
  placeAt(builder, 0, 0);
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
};

/** шатёр с рёбрами и слуховыми окнами */
const addTent = (builder: MeshBuilder) => {
  addKokoshnikRing(
    builder,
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
    placeAt(builder, 0, 0);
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
    placeAt(builder, 3, 0, i * 45);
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
};

/** главка с крестом над шатром */
const addTentDome = (builder: MeshBuilder) => {
  placeAt(builder, 0, 0);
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
};

/** центральный шатёр */
export const addCentralTent = (builder: MeshBuilder) => {
  addDrum(builder);
  addTent(builder);
  addTentDome(builder);
};
