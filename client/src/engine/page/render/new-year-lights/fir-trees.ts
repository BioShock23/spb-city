import type { GarlandBuilder } from './garland-builder.ts';
import type { findClearSpot } from '../../player/placement.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** площади с ёлками: x, y, высота */
const FIR_TREE_PLACES = [
  [-450, -655, 13],
  [585, -452, 11],
  [1235, -690, 12],
  [-425, 470, 13],
  [2590, -885, 11],
  [1000, -560, 9],
  [120, 1180, 11],
  [-1990, -1750, 10],
  [2880, 1210, 11],
  [250, -9860, 14],
];

/** Гирлянды и поиск свободного места под украшение. */
export interface DecorationSpots {
  garland: GarlandBuilder;
  findFreeSpot: typeof findClearSpot;
}

const buildFirTree = (garland: GarlandBuilder, treeHeight: number) => {
  const { addBulb, addStar } = garland;
  const greens = [
    [24, 66, 40],
    [30, 80, 48],
  ];
  garland.builder.lathe(
    0,
    0,
    0,
    [
      [0.28, 0],
      [0.22, 1.2],
    ],
    23,
    [70, 50, 34],
    {
      segments: 8,
    },
  );
  for (let tier = 0; tier < 7; tier++) {
    const tierY = 0.9 + (tier * (treeHeight - 1.6)) / 7;
    const tierRadius = treeHeight * 0.27 * (1 - (tierY - 0.9) / (treeHeight - 0.4));
    garland.builder.lathe(
      0,
      tierY,
      0,
      [
        [tierRadius, 0],
        [tierRadius * 0.62, ((treeHeight - 1.6) / 7) * 0.75],
        [tierRadius * 0.2, ((treeHeight - 1.6) / 7) * 1.55],
      ],
      15,
      greens[tier % 2],
      {
        segments: 14,
        flat: 1,
      },
    );
  }
  const bulbCount = (treeHeight * 28) | 0;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / bulbCount;
    const y = 1 + t * (treeHeight - 1.7);
    const radius = treeHeight * 0.275 * (1 - (y - 0.9) / (treeHeight - 0.4)) + 0.12;
    const angle = i * 2.39996;
    addBulb(
      Math.cos(angle) * radius,
      y,
      Math.sin(angle) * radius,
      i % 7 == 0 ? 3 : i % 5 == 0 ? 2 : i % 3 ? 0 : 4,
      t * 3,
      i % 4 ? 0 : 2,
      0.6,
    );
  }
  addStar(0, treeHeight - 0.3, 0, 0.8, 10, 1, {
    bulbSpacing: 0.13,
  });
  garland.builder.round(0, 0, treeHeight * 0.27);
};

/** ёлки на площадях, каждая на ближайшем свободном месте */
export function* addFirTrees({ garland, findFreeSpot }: DecorationSpots) {
  for (const [x, y, treeHeight] of FIR_TREE_PLACES) {
    yield;
    const spot = findFreeSpot(x, y, treeHeight * 0.3 + 1.5);
    if (spot) {
      garland.setOrigin(...(spot as Vec2), 0);
      buildFirTree(garland, treeHeight);
    }
  }
}
