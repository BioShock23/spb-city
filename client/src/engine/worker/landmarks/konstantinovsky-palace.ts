import { addFlatPolygon, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { PI, cos, max, round, sin } from '../../shared/landmarks/datsan-yard.ts';
import { addBalustrade, addPediment, archOutline } from './facade-kit/kit.ts';
import { addUrn } from './facade-kit/build-winter-palace-facades.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../shared/math/scalar.ts';

const strelnaWall = [214, 192, 146];

const strelnaTrim = [232, 224, 204];

const strelnaStone = [150, 146, 138];

const strelnaRoof = [66, 68, 76];

const strelnaGlass = [38, 44, 52];

const strelnaIron = [52, 54, 56];

const strelnaGold = [214, 168, 72];

const strelnaOrigin = [-14355, -9486];

const strelnaHeading = -4.31;

/** вальмовая крыша над прямоугольником */
const addHipRoof = (mesh: MeshBuilder, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, insetX: number, insetZ: number, color = strelnaRoof) => {
  const base = [
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ];
  const ridge = [
    [x0 + insetX, z1 - insetZ],
    [x1 - insetX, z1 - insetZ],
    [x1 - insetX, z0 + insetZ],
    [x0 + insetX, z0 + insetZ],
  ];
  const slopeNormals = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) & 3;
    mesh.face(
      [
        [base[i][0], y, base[i][1]],
        [base[next][0], y, base[next][1]],
        [ridge[next][0], y + rise, ridge[next][1]],
        [ridge[i][0], y + rise, ridge[i][1]],
      ],
      [slopeNormals[i][0], 0.5, slopeNormals[i][1]],
      3,
      color,
    );
  }
  mesh.face(
    ridge.map((point) => [point[0], y + rise, point[1]]),
    [0, 1, 0],
    3,
    color,
  );
};

const addPalaceWindow = (mesh: MeshBuilder, x: number, y: number, width: number, height: number, z: number, archRise = 0, frame = 0.24) => {
  mesh.mute(() => {
    addFlatPolygon(
      mesh,
      archOutline(x, y - frame * 0.6, width + frame * 2, height + frame * 1.6, archRise ? archRise + frame : 0, 5),
      z + 0.05,
      strelnaTrim,
    );
    addWallSlab(mesh, x, y - 0.32, width + frame * 2 + 0.2, 0.2, z, z + 0.22, strelnaTrim);
  });
  addFlatPolygon(mesh, archOutline(x, y, width, height, archRise, 5), z + 0.09, strelnaGlass, 18, [2, max(2, round(height / 0.7))], 191);
};

const addBalcony = (mesh: MeshBuilder, x: number, y: number, width: number, z: number, depth = 1) => {
  addWallSlab(mesh, x, y - 0.3, width, 0.3, z, z + depth, strelnaTrim, 15, 7);
  mesh.mute(() => {
    for (let i = 0; i <= 8; i++) {
      mesh.box(x - width / 2 + 0.08 + (i * (width - 0.16)) / 8, y, z + depth - 0.08, 0.05, 0.95, 0.05, 23, strelnaIron);
    }
    for (const side of [-1, 1]) {
      mesh.box(x + side * (width / 2 - 0.05), y + 0.9, z + depth / 2, 0.06, 0.06, depth, 23, strelnaIron);
    }
  });
  mesh.box(x, y + 0.93, z + depth - 0.08, width, 0.08, 0.08, 23, strelnaIron);
};

const wingHeight = 14.2;

interface PalaceFacadeOptions {
  /** балкон посередине */
  b?: Flag;
  /** биты: 1 без правого угла, 2 без левого */
  hiddenCorners?: number;
}

/** фасад: карнизы, пилястры и ряды окон */
const addPalaceFacade = (mesh: MeshBuilder, width: number, bays: number, options: PalaceFacadeOptions = {}) => {
  const bayWidth = (width - 1.6) / bays;
  addWallSlab(mesh, 0, 0, width + 0.3, 0.5, 0, 0.2, strelnaStone, 2, 3);
  for (const [courseY, courseHeight, projection, color] of [
    [2.15, 0.3, 0.16, strelnaTrim],
    [6.35, 0.35, 0.2, strelnaTrim],
    [11.15, 0.22, 0.12, strelnaTrim],
    [13.55, 0.3, 0.3, strelnaTrim],
    [13.85, 0.35, 0.7, strelnaTrim],
  ] satisfies [courseY: number, courseHeight: number, projection: number, color: number[]][]) {
    addWallSlab(mesh, 0, courseY, width + projection * 2, courseHeight, -0.1, projection, color, 15, 7);
  }
  for (const side of [-1, 1]) {
    if (!(options.hiddenCorners! & (side > 0 ? 1 : 2))) {
      addWallSlab(mesh, side * (width / 2 - 0.45), 0.5, 0.9, 13.1, 0, 0.12, strelnaTrim, 15, 1);
    }
  }
  for (let i = 0; i < bays; i++) {
    const x = -width / 2 + 0.8 + (i + 0.5) * bayWidth;
    const hasBalcony = options.b && i == bays >> 1;
    addPalaceWindow(mesh, x, 0.75, 1, 0.95, 0);
    addPalaceWindow(mesh, x, 3, 1.25, 2.2, 0);
    mesh.mute(() => addPediment(mesh, x, 5.45, 2, 0.62, 0, 0.3, strelnaTrim));
    if (hasBalcony) {
      addPalaceWindow(mesh, x, 7.3, 1.5, 3, 0, 0.75);
      addBalcony(mesh, x, 7.05, 3.4, 0);
    } else {
      addPalaceWindow(mesh, x, 7.45, 1.25, 2.6, 0);
    }
    addPalaceWindow(mesh, x, 11.75, 1.15, 1.15, 0);
  }
};

/** Константиновский дворец с тремя арками, бельведером и террасой */
export function addKonstantinovskyPalace(mesh: MeshBuilder) {
  const placePalace = () => mesh.at(strelnaOrigin[0], strelnaOrigin[1], strelnaHeading);
  const atLocal = (x: number, z: number, turn: number, draw: () => void) => {
    placePalace();
    const [worldX, worldZ] = mesh.w(x, z);
    mesh.at(worldX, -worldZ, strelnaHeading + turn);
    draw();
    placePalace();
  };
  placePalace();
  for (const [x0, x1, z0, z1] of [
    [-47.1, -11.9, -7.6, 8],
    [11.9, 47.4, -7.6, 8],
    [-65, -37, 4.5, 26],
    [36.5, 65.4, 7.7, 26],
  ]) {
    mesh
      .box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, wingHeight, z1 - z0, 15, strelnaWall)
      .solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0);
  }
  for (const [x, z, turn, width, bays, options] of [
    [
      -24.45,
      8,
      0,
      25.1,
      7,
      {
        b: 1,
        hiddenCorners: 3,
      },
    ],
    [
      24.2,
      8,
      0,
      24.6,
      7,
      {
        b: 1,
        hiddenCorners: 3,
      },
    ],
    [
      -29.5,
      -7.6,
      180,
      35.2,
      9,
      {
        b: 1,
        hiddenCorners: 2,
      },
    ],
    [
      29.65,
      -7.6,
      180,
      35.5,
      9,
      {
        b: 1,
        hiddenCorners: 1,
      },
    ],
    [-47.1, -1.55, -90, 12.1, 3],
    [47.4, 0.05, 90, 15.3, 4],
    [
      -51,
      26,
      0,
      28,
      7,
      {
        b: 1,
      },
    ],
    [
      50.95,
      26,
      0,
      28.9,
      7,
      {
        b: 1,
      },
    ],
    [-65, 15.25, -90, 21.5, 5],
    [65.4, 16.85, 90, 18.3, 5],
    [-37, 17, 90, 18, 5],
    [36.5, 17, -90, 18, 5],
    [-56.05, 4.5, 180, 17.9, 4],
    [56.4, 7.7, 180, 18, 4],
  ] as [x: number, z: number, turn: number, width: number, bays: number, options?: PalaceFacadeOptions][]) {
    atLocal(x, z, turn, () => addPalaceFacade(mesh, width, bays, options));
  }
  addHipRoof(mesh, -47.8, 48.1, -8.3, 8.7, wingHeight, 2.8, 6, 8);
  addHipRoof(mesh, -65.7, -36.3, 3.8, 26.7, wingHeight, 3.4, 8, 8);
  addHipRoof(mesh, 35.8, 66.1, 7, 26.7, wingHeight, 3.4, 8, 7.5);
  for (const x of [-42, -33, -24, -16, 16, 24, 33, 42]) {
    mesh.box(x, 15.6, 1.6, 1.3, 2.6, 0.9, 15, strelnaWall).box(x, 18.2, 1.6, 1.6, 0.25, 1.2, 15, strelnaTrim);
  }
  for (const [chimneyX, chimneyZ] of [
    [-58, 12],
    [-44, 19],
    [43, 19],
    [58, 14],
  ]) {
    mesh.box(chimneyX, 16.4, chimneyZ, 1.1, 3, 1.1, 15, strelnaWall).box(chimneyX, 19.4, chimneyZ, 1.4, 0.25, 1.4, 15, strelnaTrim);
  }
  for (const x of [-37, -28.5, -20, 20, 28.5, 37]) {
    for (const side of [-1, 1]) {
      mesh.box(x, 14.7, side * 5.6, 1.5, 1.35, 2, 3, strelnaRoof).box(x, 14.85, side * 6.62, 0.8, 0.8, 0.06, 18, strelnaGlass);
    }
  }
  for (const i of [-1, 0, 1]) {
    mesh.arch(i * 7.95, 0, 0, 7.95, 7, 18.9, 4.3, 6.1, 15, [212, 198, 168], {
      trimColor: strelnaTrim,
      in: [136, 124, 102],
    });
  }
  for (const side of [-1, 1]) {
    for (const columnX of [-10.95, -3.98, 3.98, 10.95]) {
      for (const pairOffset of [-0.62, 0.62]) {
        mesh.col(columnX + pairOffset, 0.55, side * 10.1, 0.36, 5.35, 15, strelnaTrim);
      }
      mesh.box(columnX, 0, side * 10.1, 2.5, 0.55, 1.25, 2, strelnaStone).solid(columnX, side * 10.1, 2.5, 1.3);
    }
    mesh.box(0, 5.9, side * 10.05, 24.6, 1.1, 1.5, 15, strelnaTrim);
  }
  mesh.box(0, 7, 0, 24.8, 0.35, 22, 15, strelnaTrim).box(0, 7.35, 0, 23.85, 8.3, 18.9, 15, strelnaWall);
  for (const turn of [0, 180]) {
    atLocal(0, turn ? -9.45 : 9.45, turn, () => {
      for (const x of [-7.95, 0, 7.95]) {
        addPalaceWindow(mesh, x, 8, x ? 1.9 : 2.2, 3.9, 0, x ? 0.95 : 1.1, 0.35);
        if (x) {
          addFlatPolygon(
            mesh,
            Array.from(
              {
                length: 14,
              },
              (unused, i) => [x + cos((i * PI) / 7) * 1.1, 13.6 + sin((i * PI) / 7) * 0.62],
            ),
            0.08,
            strelnaTrim,
          );
        }
      }
      for (const pilasterX of [-11.3, -4.6, -3.3, 3.3, 4.6, 11.3]) {
        addWallSlab(mesh, pilasterX, 7.35, 0.8, 7.5, 0, 0.22, strelnaTrim, 15, 3);
      }
      addBalustrade(mesh, -12, -2.2, 7.35, 1.25, strelnaTrim, 1);
      addBalustrade(mesh, 2.2, 12, 7.35, 1.25, strelnaTrim, 1);
      addBalustrade(mesh, -2.2, 2.2, 7.35, 1.25, strelnaTrim, 1);
      addWallSlab(mesh, 0, 14.85, 24.4, 0.35, -0.1, 0.35, strelnaTrim, 15, 7);
      addWallSlab(mesh, 0, 15.2, 24.9, 0.45, -0.1, 0.75, strelnaTrim, 15, 7);
      addWallSlab(mesh, 0, 15.65, 6.4, 2, -1.2, 0.3, strelnaWall, 15, 7);
      addPediment(mesh, 0, 17.65, 7.2, 1.15, -1.2, 0.6, strelnaTrim, 1);
      for (const [radius, depth, color, material] of [
        [1.25, 0.36, strelnaTrim, 15],
        [0.98, 0.42, [60, 64, 72], 15],
      ] satisfies [radius: number, depth: number, color: number[], material: number][]) {
        addFlatPolygon(
          mesh,
          Array.from(
            {
              length: 18,
            },
            (unused, i) => [cos((i * PI) / 9) * radius, 16.6 + sin((i * PI) / 9) * radius],
          ),
          depth,
          color,
          material,
        );
      }
      mesh.bar(0, 16.6, 0.5, 0, 17.35, 0.5, 0.05, 11, strelnaGold).bar(0, 16.6, 0.5, 0.45, 16.75, 0.5, 0.06, 11, strelnaGold);
      for (const side of [-1, 1]) {
        addBalustrade(mesh, side > 0 ? 4 : -11.4, side > 0 ? 11.4 : -4, 15.65, 0.1, strelnaTrim, 1);
        for (const vaseX of [4.2, 11.5]) {
          mesh.box(side * vaseX, 15.65, 0.05, 0.75, 1.15, 0.75, 15, strelnaTrim);
          addUrn(mesh, side * vaseX, 16.8, 0.05, 0.75, strelnaTrim);
        }
      }
    });
  }
  addHipRoof(mesh, -11.4, 11.4, -8.9, 8.9, 15.65, 2.4, 5.2, 4.6);
  mesh.box(0, 17.2, 0, 12, 1.7, 8.4, 15, strelnaWall).box(0, 18.9, 0, 12.7, 0.3, 9.1, 15, strelnaTrim);
  addHipRoof(mesh, -6, 6, -4.2, 4.2, 19.2, 1, 2.8, 1.4);
  for (const side of [-1, 1]) {
    addBalustrade(mesh, -6.1, 6.1, 19.2, side * 4.3, strelnaTrim, 0.9);
    atLocal(side * 6.1, 0, 90 * side, () => addBalustrade(mesh, -4.2, 4.2, 19.2, 0, strelnaTrim, 0.9));
  }
  mesh.lathe(
    0,
    19.6,
    0,
    [
      [2.7, 0],
      [2.7, 1.1],
      [2.2, 1.1],
      [2.2, 4.6],
      [2.65, 4.75],
      [2.65, 5.1],
      [2.3, 5.2],
    ],
    15,
    strelnaWall,
    {
      segments: 8,
      flat: 1,
      startAngle: PI / 8,
    },
  );
  for (let i = 0; i < 8; i++) {
    atLocal(0, 0, i * 45, () => addPalaceWindow(mesh, 0, 21.1, 0.95, 2.4, 2.04, 0.47, 0.16));
  }
  mesh
    .dome(0, 24.75, 0, 2.4, 2, 3, strelnaRoof, {
      segments: 16,
    })
    .ball(0, 27, 0, 0.3, 0.34, 0.3, 11, strelnaGold, 8)
    .bar(0, 27, 0, 0, 34, 0, 0.07, 17, [222, 222, 220], 0.04);
  for (const [fromX, toX] of [
    [-70, -6],
    [8, 75],
  ]) {
    mesh.box((fromX + toX) / 2, 0, -25.6, toX - fromX, 0.45, 0.7, 2, strelnaStone).solid((fromX + toX) / 2, -25.6, toX - fromX, 0.7);
    const spans = round((toX - fromX) / 8);
    const spanWidth = (toX - fromX) / spans;
    for (let i = 0; i < spans; i++) {
      addBalustrade(mesh, fromX + i * spanWidth + 0.4, fromX + (i + 1) * spanWidth - 0.4, 0.45, -25.6, strelnaTrim, 0.95);
    }
    for (let i = 0; i <= spans; i++) {
      mesh.box(fromX + i * spanWidth, 0.45, -25.6, 0.8, 1.1, 0.8, 15, strelnaTrim);
      if (i % 2 == 0 || i == spans) {
        addUrn(mesh, fromX + i * spanWidth, 1.55, -25.6, 0.7, strelnaTrim);
      }
    }
  }
  mesh.at(-5115, -9800.8, 179.2);
  mesh
    .box(0, 0, 1.9, 19, 0.18, 3.8, 2, strelnaStone)
    .box(0, 0.18, 0.12, 15, 3.6, 0.16, 18, [52, 62, 70], 191)
    .box(0, 3.9, 2, 18, 0.55, 4.2, 15, [214, 212, 204]);
  for (const porchX of [-8, -4, 0, 4, 8]) {
    mesh.box(porchX, 0.18, 3.6, 0.4, 3.72, 0.4, 15, [196, 194, 186]).solid(porchX, 3.6, 0.5, 0.5);
  }
  for (let mullionX = -7.5; mullionX <= 7.5; mullionX += 1.5) {
    mesh.box(mullionX, 0.18, 0.24, 0.08, 3.6, 0.1, 17, [206, 208, 208]);
  }
  mesh.box(0, 2.6, 0.24, 15, 0.08, 0.1, 17, [206, 208, 208]);
  return mesh;
}
