import { MeshBuilder } from '../../../shared/geometry/mesh-builder.js';
import { buildShipsAndSovietHouse } from '../ships.js';
import { addAlexanderColumn } from '../central-buildings/add-alexander-column.js';
import { addCentralLandmarks } from '../central-buildings.js';
import { addCircus } from '../central-buildings/add-circus.js';
import { addKunstkamera } from '../central-buildings/add-kunstkamera.js';
import { addMariinskyPalace } from '../central-buildings/add-mariinsky-palace.js';
import { addMikhailovskyPalace } from '../central-buildings/add-mikhailovsky-palace.js';
import { addPeterPaulFortress } from '../central-buildings/add-peter-paul-fortress.js';
import { addTrinityBridge } from '../central-buildings/add-trinity-bridge.js';
import { addVladimirCathedral } from '../central-buildings/add-vladimir-cathedral.js';
import { pedestalGranite } from './kit.js';
import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.js';
import { addEagleStatue, addPortico, addTrophyStatue } from '../facade-kit.js';
import { addRoofStatue, buildWinterPalaceFacades } from '../facade-kit/build-winter-palace-facades.js';
import { buildFacade } from '../facade-kit/build-facade.js';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.js';
import { addCarvedDoor, buildBronzeHorseman, buildGardenFountains, buildGardenSculptures } from '../central-sights.js';
import { buildAlexandrinskyTheatre } from '../central-sights/build-alexandrinsky-theatre.js';
import { buildEliseyevEmporium } from '../central-sights/build-eliseyev-emporium.js';
import { buildKazanCathedral } from '../central-sights/build-kazan-cathedral.js';
import { buildPeterAndPaulCathedral } from '../central-sights/build-peter-and-paul-cathedral.js';
import { buildRostralColumns } from '../central-sights/build-rostral-columns.js';
import { buildSaviorOnBlood } from '../central-sights/build-savior-on-blood.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { addNavalCathedral, addSmolnyCathedral, addTrinityCathedral } from '../cathedrals.js';
import { addBankBridge } from '../economics-university/add-bank-bridge.js';
import { addEconomicsUniversity } from '../economics-university/add-economics-university.js';
import { buildAmusementPark } from '../famous-buildings/build-amusement-park.js';
import { buildAnichkovPalace } from '../famous-buildings/build-anichkov-palace.js';
import { buildBolshoyDom } from '../famous-buildings/build-bolshoy-dom.js';
import { buildGostinyDvor } from '../famous-buildings/build-gostiny-dvor.js';
import { buildHeroCityObelisk } from '../famous-buildings/build-hero-city-obelisk.js';
import { buildHotelMoskva, buildLighthouseColumn, buildPribaltiyskayaHotel } from '../famous-buildings.js';
import { buildMariinskyTheatre } from '../famous-buildings/build-mariinsky-theatre.js';
import { buildMikhailovskyCastle } from '../famous-buildings/build-mikhailovsky-castle.js';
import { buildMoscowStation } from '../famous-buildings/build-moscow-station.js';
import { buildVitebskyStation } from '../famous-buildings/build-vitebsky-station.js';
import { buildCatherineMonument, buildMoscowTriumphalGate, buildNarvaGate } from '../arches-and-bank.js';
import { addColumnShaft } from '../../../shared/landmarks/statues.js';
import { addStockExchange } from '../stock-exchange.js';
import { parkedRailCars } from '../../traffic/parked-trains.js';
import { ROW_SECTION_PLACEMENTS } from '../../../shared/city/district-data.js';
import { addVosstaniyaStation } from './add-vosstaniya-station.js';

/** стеклянные двускатные крыши дворов, вероятно Главного штаба */
function addAtriumRoofs(mesh) {
  const glassColor = [225, 236, 240];
  const frameColor = [150, 152, 150];
  const eaveY = 20;
  for (const z of [24, -16, -56, -98, -140]) {
    const eastEdge = 168 - Math.max(0, 1.5 - z) * 0.163 - 9 + Math.max(0, 1.5 - z) * 0.326;
    const westEdge = z > -60 ? 125 : 118;
    const centerX = (eastEdge + westEdge) / 2;
    const halfWidth = (eastEdge - westEdge) / 2;
    const halfDepth = 11;
    mesh.at(centerX, z, 0);
    for (const side of [1, -1]) {
      mesh
        .box(0, eaveY - 0.8, side * halfDepth, halfWidth * 2 + 0.6, 2, 0.5, 15, frameColor)
        .box(side * halfWidth, eaveY - 0.8, 0, 0.5, 2, halfDepth * 2, 15, frameColor)
        .face(
          [
            [-halfWidth, eaveY + 1.1, side * halfDepth],
            [halfWidth, eaveY + 1.1, side * halfDepth],
            [halfWidth, eaveY + 4.4, 0],
            [-halfWidth, eaveY + 4.4, 0],
          ],
          [0, 0.9, side * 0.4],
          18,
          glassColor,
        );
      const gable = [
        [side * halfWidth, eaveY + 1.1, halfDepth],
        [side * halfWidth, eaveY + 1.1, -halfDepth],
        [side * halfWidth, eaveY + 4.4, 0],
      ];
      mesh.face([...gable, gable[2]], [side, 0, 0], 18, glassColor);
    }
    mesh.box(0, eaveY + 4.3, 0, halfWidth * 2, 0.25, 0.35, 15, frameColor);
  }
  return mesh;
}

/** две стеклянные крыши и надстройки между ними, здание не ясно */
function addSkylights(mesh) {
  const glassColor = [196, 212, 218];
  const frameColor = [122, 126, 124];
  const eaveY = 29.5;
  for (const [x, y, halfWidth] of [
    [342, -121, 18],
    [375, -117, 24],
  ]) {
    mesh.at(x, y, 76.5);
    const halfDepth = 7;
    for (const side of [1, -1]) {
      mesh
        .box(0, eaveY - 0.8, side * halfDepth, halfWidth * 2 + 0.5, 1.9, 0.4, 15, frameColor)
        .box(side * halfWidth, eaveY - 0.8, 0, 0.4, 1.9, halfDepth * 2, 15, frameColor)
        .face(
          [
            [-halfWidth, eaveY + 1, side * halfDepth],
            [halfWidth, eaveY + 1, side * halfDepth],
            [halfWidth, eaveY + 4, 0],
            [-halfWidth, eaveY + 4, 0],
          ],
          [0, 0.9, side * 0.4],
          18,
          glassColor,
        );
      const gable = [
        [side * halfWidth, eaveY + 1, halfDepth],
        [side * halfWidth, eaveY + 1, -halfDepth],
        [side * halfWidth, eaveY + 4, 0],
      ];
      mesh.face([...gable, gable[2]], [side, 0, 0], 18, glassColor);
      for (let i = -4; i <= 4; i++) {
        mesh.face(
          [
            [(i * halfWidth) / 4 - 0.12, eaveY + 1.06, side * (halfDepth - 0.02)],
            [(i * halfWidth) / 4 + 0.12, eaveY + 1.06, side * (halfDepth - 0.02)],
            [(i * halfWidth) / 4 + 0.12, eaveY + 4.08, 0],
            [(i * halfWidth) / 4 - 0.12, eaveY + 4.08, 0],
          ],
          [0, 0.9, side * 0.4],
          15,
          frameColor,
        );
      }
    }
    mesh.box(0, eaveY + 3.9, 0, halfWidth * 2, 0.3, 0.4, 15, frameColor);
  }
  mesh.at(358, -119, 76.5);
  for (const [x, z, width, height] of [
    [-13, 0, 5, 1.7],
    [-3, 0.6, 3.4, 2.2],
    [9, -0.4, 6, 1.5],
  ]) {
    mesh.box(x, eaveY - 0.8, z, width, height + 0.6, 2.6, 15, [156, 158, 156]);
  }
  return mesh;
}

const airportRunways = [
  [-5430, -15503, -1840, -16569],
  [-3921, -14408, -694, -15369],
];

const lampGold = [255, 190, 70];

const paleStone = [206, 202, 190];

const nightGlass = [44, 50, 58];

const plasterWhite = [232, 228, 216];

/** строит все крупные достопримечательности, стадионы, мосты, памятники города */
export function addCityLandmarks(options) {
  const mesh = new MeshBuilder();
  buildShipsAndSovietHouse(mesh);
  addAlexanderColumn(mesh);
  addMikhailovskyPalace(mesh);
  addTrinityBridge(mesh);
  addPeterPaulFortress(mesh);
  {
    mesh.at(-538.5, -552.3, 36.6);
    const isaacStone = [190, 186, 176];
    const isaacPlinth = [182, 177, 166];
    const isaacRedGranite = [104, 72, 64];
    const isaacBronze = [84, 88, 76];
    const isaacBodyHeight = 30;
    mesh.box(0, 0, 0, 100, 1.6, 88, 2, pedestalGranite);
    for (let i = 0; i < 4; i++) {
      mesh.box(0, 0.1 + i * 0.4, 0, 104 - i * 1, 0.4, 92 - i * 1, 2, pedestalGranite);
    }
    mesh
      .box(0, 1.6, 0, 78, isaacBodyHeight, 50, 2, isaacStone)
      .box(0, 1.6, 0, 78.8, 2.6, 50.8, 2, isaacPlinth)
      .box(0, 24.4, 0, 79, 1, 51, 15, isaacPlinth)
      .box(0, 27.6, 0, 80.2, 0.7, 52.2, 15, isaacPlinth)
      .box(0, 28.3, 0, 81.4, 0.8, 53.4, 15, isaacPlinth)
      .box(0, 1.6 + isaacBodyHeight, 0, 70, 9.4, 42, 2, isaacStone)
      .box(0, 32, 0, 71, 1, 43, 15, isaacPlinth)
      .box(0, 39.9, 0, 71.4, 0.6, 43.4, 15, isaacPlinth)
      .box(0, 40.5, 0, 72.6, 0.8, 44.6, 15, isaacPlinth);
    for (const turn of [0, 180]) {
      mesh.at(-538.5, -552.3, 36.6 + turn);
      for (const side of [1, -1]) {
        addWindow(mesh, side * 30.6, 6.2, 3.6, 9.4, 25, {
          r: 1.8,
          uv: [4, 8],
          k: isaacPlinth,
          f: 0.5,
          d: 0.3,
          n: 6,
        });
        for (const columnSide of [1, -1]) {
          addColumn(mesh, side * 30.6 + columnSide * 2.9, 5.2, 25.5, 0.42, 10.8, isaacPlinth, isaacPlinth);
        }
        addWallSlab(mesh, side * 30.6, 16, 8, 0.9, 25, 26.4, isaacPlinth);
        addPediment(mesh, side * 30.6, 16.9, 8.6, 2, 25, 26.5, isaacPlinth);
        addWallSlab(mesh, side * 30.6, 4.2, 7.6, 1, 25, 26.2, isaacPlinth);
        addWallSlab(mesh, side * 30.6, 20.4, 6, 2.6, 25, 25.15, isaacPlinth);
        for (const pilasterX of [23.8, 26, 35.4, 37.8]) {
          addWallSlab(mesh, side * pilasterX, 4.2, 1.7, 17.6, 25, 25.4, isaacPlinth);
          addWallSlab(mesh, side * pilasterX, 21.8, 2, 2.4, 25, 25.65, isaacBronze);
        }
        for (const shaftX of [24.4, 31.4]) {
          addWallSlab(mesh, side * shaftX, 33, 1.7, 6.9, 21, 21.3, isaacPlinth);
        }
        mesh.box(side * 33.4, 41.3, 19.6, 3.4, 1.4, 3.4, 2, isaacStone);
        mesh
          .hero(side * 33.4 - 1, 42.7, 19.6, 1.9, side > 0 ? 0.6 : 2.5, 23, isaacBronze, {
            wing: 1,
            robe: 1,
            arm: 1,
          })
          .hero(side * 33.4 + 1.2, 42.7, 19.6, 1.9, side > 0 ? 0.6 : 2.5, 23, isaacBronze, {
            wing: 1,
            robe: 1,
          })
          .lathe(
            side * 33.4,
            42.7,
            21,
            [
              [0.5, 0],
              [0.2, 0.5],
              [0.2, 2.6],
              [0.7, 3.2],
              [0.1, 4],
            ],
            23,
            isaacBronze,
            {
              n: 7,
            },
          );
        for (const statueX of [21.6, 38.6]) {
          mesh.box(side * statueX, 29.1, 25.6, 1.8, 1.2, 1.8, 2, isaacStone).man(side * statueX, 30.3, 25.6, 2.3, 23, isaacBronze);
        }
      }
      const addGraniteColumn = (x, z) => {
        mesh.shaft(x, 1.6, z, 1, 17.4, 16, isaacRedGranite, {
          bm: 23,
          bk: isaacBronze,
          cm: 23,
          ck: isaacBronze,
          cap: 2.5,
        });
      };
      for (let i = 0; i < 8; i++) {
        addGraniteColumn(-20 + (i * 40) / 7, 38.5);
      }
      for (const x of [20, -20]) {
        for (const z of [33, 28]) {
          addGraniteColumn(x, z);
        }
      }
      for (const x of [8.6, 2.9, -2.9, -8.6]) {
        addGraniteColumn(x, 33);
      }
      mesh
        .box(0, 19, 32.8, 43.2, 1.6, 13.4, 15, isaacStone)
        .box(0, 20.6, 32.8, 43, 1.7, 13.2, 15, isaacStone)
        .box(0, 22.3, 32.8, 45.4, 0.9, 15.6, 15, isaacPlinth);
      addWallSlab(mesh, 0, 20.95, 26, 0.95, 39.4, 39.5, [206, 168, 82], 11, 0);
      addPediment(mesh, 0, 23.2, 45.8, 8.2, 21, 40.8, isaacPlinth);
      addFlatPolygon(
        mesh,
        [
          [-20.6, 23.9],
          [20.6, 23.9],
          [0, 30.5],
        ],
        40.84,
        [74, 80, 68],
        23,
      );
      for (let i = -8; i <= 8; i++) {
        const figureHeight = (1 - Math.abs(i) / 9.6) * 2.9;
        addRoofStatue(mesh, i * 1.9, 23.9, 41, figureHeight * (i ? 1 : 1.12), isaacBronze, (i + 8) % 3);
      }
      for (const x of [-21.6, 0, 21.6]) {
        mesh.box(x, x ? 24 : 31.2, 39.6, 2, 1.2, 2, 2, isaacStone).man(x, x ? 25.2 : 32.4, 39.6, 2.7, 23, isaacBronze);
      }
      addCarvedDoor(mesh, 0, 1.6, 5.4, 10.6, 25.05, 5, isaacPlinth);
      for (const side of [1, -1]) {
        addCarvedDoor(mesh, side * 13, 1.6, 3.4, 7.2, 25.05, 4, isaacPlinth);
      }
      mesh.at(-538.5, -552.3, 36.6 + turn + 90);
      for (let i = 0; i < 8; i++) {
        addGraniteColumn(-17.5 + i * 5, 46);
      }
      addWallSlab(mesh, 0, 19, 38.4, 3.3, 37, 47.2, isaacStone);
      addWallSlab(mesh, 0, 22.3, 40.6, 0.9, 37, 48.4, isaacPlinth);
      addWallSlab(mesh, 0, 20.95, 24, 0.95, 47.2, 47.3, [206, 168, 82], 11, 0);
      addPediment(mesh, 0, 23.2, 41, 7.4, 33, 48.6, isaacPlinth);
      addFlatPolygon(
        mesh,
        [
          [-18.4, 23.9],
          [18.4, 23.9],
          [0, 29.7],
        ],
        48.64,
        [74, 80, 68],
        23,
      );
      for (let i = -7; i <= 7; i++) {
        const figureHeight = (1 - Math.abs(i) / 8.6) * 2.6;
        addRoofStatue(mesh, i * 1.9, 23.9, 48.8, figureHeight, isaacBronze, (i + 8) % 3);
      }
      for (const x of [-19.4, 0, 19.4]) {
        mesh.box(x, x ? 24 : 30.4, 47.4, 2, 1.2, 2, 2, isaacStone).man(x, x ? 25.2 : 31.6, 47.4, 2.7, 23, isaacBronze);
      }
      addCarvedDoor(mesh, 0, 1.6, 5, 10, 39.05, 5, isaacPlinth);
      mesh.at(-538.5, -552.3, 36.6);
      for (const towerSide of [1, -1]) {
        const towerX = (turn ? 1 : -1) * 25;
        const towerZ = towerSide * 16;
        mesh
          .at(-538.5, -552.3, 36.6)
          .box(towerX, 41.3, towerZ, 9, 2.2, 9, 2, isaacStone)
          .box(towerX, 43.5, towerZ, 5.6, 7.4, 5.6, 2, isaacStone)
          .box(towerX, 50.4, towerZ, 8.8, 0.9, 8.8, 15, isaacPlinth)
          .box(towerX, 51.3, towerZ, 7, 1.1, 7, 2, isaacStone);
        for (const dx of [-1, 1]) {
          for (const dz of [-1, 1]) {
            mesh.col(towerX + dx * 3.6, 43.5, towerZ + dz * 3.6, 0.42, 6.9, 16, isaacRedGranite);
          }
        }
        const towerWorldX = -538.5 + towerX * Math.cos((36.6 * Math.PI) / 180) + towerZ * Math.sin((36.6 * Math.PI) / 180);
        const towerWorldY = -552.3 + towerX * Math.sin((36.6 * Math.PI) / 180) - towerZ * Math.cos((36.6 * Math.PI) / 180);
        for (let i = 0; i < 4; i++) {
          mesh.at(towerWorldX, towerWorldY, 36.6 + i * 90);
          addFlatPolygon(mesh, archOutline(0, 43.9, 2.4, 5.4, 1.2, 6), 2.84, [44, 46, 48]);
          addPediment(mesh, 0, 51.3, 8.6, 1.9, 3, 4.4, isaacPlinth);
          mesh.lathe(
            0,
            46,
            2.86,
            [
              [0.12, 0],
              [0.7, 0.1],
              [0.45, 0.8],
              [0.1, 1.3],
            ],
            23,
            [120, 104, 70],
            {
              n: 8,
            },
          );
        }
        mesh.at(towerWorldX, towerWorldY, 36.6);
        mesh
          .lathe(
            0,
            52.4,
            0,
            [
              [3.3, 0],
              [3.3, 0.8],
            ],
            15,
            isaacPlinth,
            {
              n: 16,
            },
          )
          .dome(0, 53.2, 0, 3.2, 3.4, 11, lampGold)
          .lathe(
            0,
            56.4,
            0,
            [
              [0.8, 0],
              [0.8, 1.6],
              [0.1, 2.8],
            ],
            11,
            lampGold,
            {
              n: 12,
            },
          )
          .cross(0, 59, 0, 1.3);
      }
    }
    mesh.at(-538.5, -552.3, 36.6);
    mesh.lathe(
      0,
      42,
      0,
      [
        [19.5, 0],
        [19.5, 3],
        [13.3, 3],
      ],
      15,
      isaacStone,
      {
        n: 48,
      },
    );
    mesh.box(0, 42, 0, 70.6, 0.1, 42.6, 3, [132, 140, 134]).box(0, 31.6, 0, 77.4, 0.08, 49.4, 3, [132, 140, 134]);
    mesh
      .lathe(
        0,
        46.02,
        0,
        [
          [19.24, 0],
          [19.24, 0.07],
          [19.36, 0.07],
          [19.36, 0],
        ],
        23,
        [34, 36, 38],
        {
          n: 72,
          hard: 1,
        },
      )
      .lathe(
        0,
        45.12,
        0,
        [
          [19.27, 0],
          [19.27, 0.05],
          [19.33, 0.05],
          [19.33, 0],
        ],
        23,
        [34, 36, 38],
        {
          n: 72,
          hard: 1,
        },
      );
    for (let i = 0; i < 240; i++) {
      const angle = (i / 240) * Math.PI * 2;
      const isMajor = i % 10 == 0;
      mesh.bar(
        Math.cos(angle) * 19.3,
        45,
        Math.sin(angle) * 19.3,
        Math.cos(angle) * 19.3,
        isMajor ? 46.2 : 46.04,
        Math.sin(angle) * 19.3,
        isMajor ? 0.045 : 0.014,
        23,
        [34, 36, 38],
      );
    }
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      mesh.shaft(Math.cos(angle) * 16.9, 45, Math.sin(angle) * 16.9, 0.74, 14, 16, isaacRedGranite, {
        bm: 23,
        bk: isaacBronze,
        cm: 23,
        ck: isaacBronze,
      });
      mesh.man(Math.cos(angle) * 17, 62.6, Math.sin(angle) * 17, 2);
    }
    mesh.lathe(
      0,
      45,
      0,
      [
        [13.4, 0],
        [13.4, 14],
      ],
      15,
      isaacStone,
      {
        n: 48,
      },
    );
    for (let i = 0; i < 12; i++) {
      const angle = ((i + 0.5) / 12) * Math.PI * 2;
      mesh.lathe(
        0,
        47,
        0,
        [
          [13.5, 0],
          [13.5, 8],
        ],
        18,
        [50, 54, 60],
        {
          n: 3,
          a0: angle - 0.09,
          arc: 0.18,
        },
      );
    }
    mesh.lathe(
      0,
      59,
      0,
      [
        [17.8, 0],
        [18.4, 1.4],
        [18.4, 2.2],
        [17.6, 2.4],
        [17.6, 3.6],
        [14, 3.6],
        [13.6, 4],
        [13.6, 14.5],
        [14.6, 15.2],
        [14.6, 16.2],
        [13.4, 16.4],
      ],
      15,
      isaacStone,
      {
        n: 48,
      },
    );
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      mesh.lathe(
        0,
        65,
        0,
        [
          [13.7, 0],
          [13.7, 5.4],
        ],
        18,
        [50, 54, 60],
        {
          n: 2,
          a0: angle - 0.05,
          arc: 0.1,
        },
      );
    }
    const domeProfile = [];
    for (let i = 0; i <= 16; i++) {
      const angle = (i / 16) * 1.42;
      domeProfile.push([Math.cos(angle) * 13.2, Math.sin(angle) * 15.6]);
    }
    mesh.lathe(0, 75.2, 0, domeProfile, 11, lampGold, {
      n: 48,
    });
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      for (let j = 0; j < 11; j++) {
        const fromLat = (j / 12) * 1.42;
        const toLat = ((j + 1) / 12) * 1.42;
        mesh.bar(
          Math.cos(angle) * Math.cos(fromLat) * 13.25,
          75.2 + Math.sin(fromLat) * 15.6,
          Math.sin(angle) * Math.cos(fromLat) * 13.25,
          Math.cos(angle) * Math.cos(toLat) * 13.25,
          75.2 + Math.sin(toLat) * 15.6,
          Math.sin(angle) * Math.cos(toLat) * 13.25,
          0.17,
          11,
          lampGold,
        );
      }
    }
    mesh
      .lathe(
        0,
        90.3,
        0,
        [
          [2.9, 0],
          [2.9, 0.6],
          [2.3, 0.7],
          [2.3, 5],
          [2.9, 5.3],
          [2.6, 5.8],
          [1.9, 7.2],
          [0.5, 8.4],
          [0.2, 9],
        ],
        11,
        lampGold,
        {
          n: 20,
        },
      )
      .cross(0, 98.9, 0, 2.6)
      .solid(0, 0, 82, 54)
      .solid(0, 0, 48, 80);
  }
  buildPeterAndPaulCathedral(mesh);
  {
    const admiraltyYellow = [226, 184, 104];
    const spireGilt = [196, 150, 58];
    const wingHeight = 13.6;
    const wingStyle = {
      H: wingHeight,
      D: 0.4,
      c: admiraltyYellow,
      back: 8,
      roof: [126, 132, 132],
      bay: 4.2,
      m0: 1,
      m1: 1,
      soc: [1.2, [150, 142, 134]],
      fl: [
        [2.2, 1.6, 3, 0.5, 'k'],
        [7.6, 1.7, 3.5, 0, 'b'],
      ],
      belt: [
        [6, 0.4, 0.14],
        [11.9, 0.6, 0.12],
        [12.5, 0.35, 0.45],
        [12.85, 0.75, 0.75],
      ],
    };
    const addWing = (path, overrides) =>
      buildFacade(mesh, path, {
        ...wingStyle,
        ...overrides,
      });
    const addWingPortico = (start, end, columnCount) => {
      const segmentLength = vectorLength(end[0] - start[0], end[1] - start[1]);
      mesh.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI);
      addPortico(mesh, 0, segmentLength - 1.2, columnCount, 1.2, 10.7, 0.62, {
        z: 0.4,
        out: 1.5,
        c: admiraltyYellow,
        e: 1.9,
        back: 5,
      });
      mesh.solid(0, 1.9, segmentLength, 3.6);
    };
    const westPath = [
      [-659.4, -175],
      [-645.8, -192.6],
      [-643.2, -190.6],
      [-616.8, -224.8],
      [-621.4, -228.4],
      [-598.4, -258.6],
      [-593.8, -255],
      [-567.8, -288],
      [-570.2, -290],
      [-557.4, -306.6],
      [-542.8, -295.2],
      [-544, -293.6],
      [-529.4, -282.4],
      [-524.8, -288.4],
      [-495.8, -265.4],
      [-500.2, -259.6],
      [-484.8, -247.8],
      [-483.2, -249.8],
      [-468.6, -238.6],
      [-470.4, -236.6],
      [-409.2, -189.2],
    ];
    const eastPath = [
      [-385.4, -170.8],
      [-323.6, -123],
      [-322.4, -124.6],
      [-308.2, -113.6],
      [-309.4, -112],
      [-294.6, -100.6],
      [-290.2, -106.2],
      [-260.4, -83],
      [-265, -77.2],
      [-250.4, -65.8],
      [-249, -67.4],
      [-236.2, -57.6],
      [-276, -6.2],
      [-271.2, -2.6],
      [-293.8, 27],
      [-298.8, 23],
      [-323.4, 54.8],
      [-320.6, 57],
      [-332.6, 72.4],
    ];
    addWing(westPath);
    addWing(eastPath);
    for (const [start, end, columnCount] of [
      [westPath[4], westPath[5], 12],
      [westPath[9], westPath[10], 6],
      [westPath[13], westPath[14], 12],
      [westPath[17], westPath[18], 6],
      [eastPath[2], eastPath[3], 6],
      [eastPath[6], eastPath[7], 12],
      [eastPath[10], eastPath[11], 6],
      [eastPath[13], eastPath[14], 12],
    ]) {
      addWingPortico(start, end, columnCount);
    }
    mesh.at(-399, -176, 37.4);
    mesh
      .arch(0, 0, 0, 26, 20, 26, 8.6, 13.2, 15, admiraltyYellow, {
        in: [214, 178, 112],
      })
      .box(0, 20, 0, 27.4, 0.5, 27.4, 15, plasterWhite)
      .box(0, 20.5, 0, 25.2, 4.6, 25.2, 15, admiraltyYellow)
      .box(0, 25.1, 0, 27, 0.8, 27, 15, plasterWhite)
      .box(0, 17.4, 0, 26.5, 2.6, 26.5, 15, plasterWhite);
    for (const turn of [0, 180]) {
      mesh.at(-399, -176, 37.4 + turn);
      for (let i = 0; i < 17; i++) {
        const x = (i - 8) * 1.56;
        addWallSlab(mesh, x, 17.7, 0.62, 1.5, 13.25, 13.4, admiraltyYellow, 15, 0);
        addMedallion(mesh, x + 0.78, 18.45, 13.25, 0.42, 0.5, paleStone, 0.18, 14);
      }
      addWallSlab(mesh, 0, 19.7, 28, 0.5, 13.2, 14.1, plasterWhite);
      addWallSlab(mesh, 0, 21.2, 23.4, 3, 12.6, 12.75, plasterWhite, 15, 0);
      for (let i = 0; i < 21; i++) {
        const x = (i - 10) * 1.06 + Math.sin(i * 2.7) * 0.2;
        const isCenter = i == 10;
        addRoofStatue(
          mesh,
          x,
          21.3 + (isCenter ? 0.35 : 0),
          12.82,
          (isCenter ? 1.22 : 1.1) + Math.sin(i * 2.4) * 0.07,
          paleStone,
          i == 6 || i == 14 ? 2 : i & 1 ? 1 : 3,
        );
        if (i % 4 == 2) {
          addMedallion(mesh, x + 0.5, 21.95, 12.9, 0.3, 0.5, paleStone, 0.16, 9);
        }
      }
      addWallSlab(mesh, 0, 21.2, 23.4, 0.22, 12.6, 13, plasterWhite);
      addWallSlab(mesh, 0, 24, 23.4, 0.2, 12.6, 13, plasterWhite);
      for (const side of [-1, 1]) {
        addTrophyStatue(mesh, side * 5.7, 12.7, 13.72, 1.9, side, 15, paleStone);
        for (const y of [4.4, 9]) {
          addWindow(mesh, side * 10, y + 0.4, 1.7, y > 5 ? 2.6 : 2.8, 13, {
            uv: [2, 4],
            sill: 1,
          });
        }
        addWallSlab(mesh, side * 10, 13.6, 3.2, 2.2, 13, 13.12, plasterWhite, 15, 0);
        for (const flank of [-1, 1]) {
          mesh
            .bar(side * 10 - flank * 1.25, 13.85, 13.2, side * 10 + flank * 1.15, 15.5, 13.2, 0.055, 15, paleStone)
            .bar(side * 10 - flank * 1.35, 14.5, 13.2, side * 10 + flank * 1.3, 15, 13.2, 0.045, 15, paleStone)
            .tube(
              [
                [side * 10 + flank * 0.5, 15.2, 13.16, 0.3, 0.1],
                [side * 10 + flank * 0.95, 15.1, 13.16, 0.34, 0.1],
                [side * 10 + flank * 1.4, 14.75, 13.16, 0.2, 0.07],
              ],
              15,
              paleStone,
              {
                n: 6,
                sub: 1,
              },
            );
        }
        addMedallion(mesh, side * 10, 14.55, 13.12, 0.55, 0.72, paleStone, 0.28, 14);
        addMedallion(mesh, side * 10, 14.6, 13.36, 0.2, 0.26, paleStone, 0.12, 10);
        mesh.ball(side * 10, 15.42, 13.24, 0.24, 0.26, 0.2, 15, paleStone, 9);
        addWallSlab(mesh, side * 8.8, 8.1, 8.2, 0.45, 13, 13.2, plasterWhite);
        mesh.box(side * 7.6, 0, 14.9, 4, 2.9, 3, 2, pedestalGranite);
        for (let i = 0; i < 3; i++) {
          const angle = i * 2.1 + 0.5;
          addRoofStatue(mesh, side * 7.6 + Math.cos(angle) * 0.75, 2.9, 14.9 + Math.sin(angle) * 0.6, 2.1, paleStone, 3);
        }
        mesh
          .ball(side * 7.6, 8, 14.9, 1.35, 1.35, 1.35, 15, paleStone, 26)
          .lathe(
            side * 7.6,
            7.86,
            14.9,
            [
              [1.34, 0],
              [1.45, 0.02],
              [1.45, 0.26],
              [1.34, 0.28],
            ],
            15,
            paleStone,
            {
              n: 30,
            },
          )
          .ball(side * 7.6, 9.42, 14.9, 0.14, 0.18, 0.14, 15, paleStone, 8);
        for (const [ringTilt, ringWidth] of [
          [0.42, 0.085],
          [-0.42, 0.06],
          [1.57, 0.05],
        ]) {
          const ringPoints = [];
          for (let i = 0; i <= 24; i++) {
            const angle = (i / 24) * 6.2832;
            const cosA = Math.cos(angle) * 1.38;
            const sinA = Math.sin(angle) * 1.38;
            ringPoints.push([side * 7.6 + cosA * Math.cos(ringTilt), 8 + cosA * Math.sin(ringTilt), 14.9 + sinA, ringWidth, ringWidth]);
          }
          mesh.tube(ringPoints, 15, paleStone, {
            n: 5,
            sub: 1,
            open: 1,
          });
        }
        mesh.lathe(
          side * 7.6,
          6.35,
          14.9,
          [
            [0.95, 0],
            [0.6, 0.15],
            [0.5, 0.45],
          ],
          15,
          paleStone,
          {
            n: 14,
          },
        );
      }
      for (const side of [-1, 1]) {
        mesh.box(side * 11.6, 25.9, 11.6, 2.4, 1.3, 2.4, 15, plasterWhite);
        mesh.hero(side * 11.6, 28, 11.6, 1.9, Math.PI / 2, 15, paleStone, {
          seat: 1,
          cloak: 1,
        });
      }
    }
    mesh.at(-399, -176, 37.4);
    mesh.solid(0, 14.9, 19, 3);
    mesh.solid(0, -14.9, 19, 3);
    mesh
      .box(0, 25.9, 0, 19.6, 3.2, 19.6, 15, admiraltyYellow)
      .box(0, 29.1, 0, 20.4, 0.5, 20.4, 15, plasterWhite)
      .box(0, 29.6, 0, 12.4, 10, 12.4, 15, [214, 172, 98]);
    for (let i = 0; i < 4; i++) {
      mesh.at(-399, -176, 37.4 + i * 90);
      addBalustrade(mesh, -9, 9, 29.6, 9.2, plasterWhite, 1.1, 0.5);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 3.6;
        addFlatPolygon(mesh, archOutline(x, 30, 2, 7, 1, 6), 6.24, [120, 96, 60]);
      }
      for (let i = 0; i < 8; i++) {
        const x = -9 + i * 2.572;
        if (i < 7) {
          mesh.col(x, 29.6, 9, 0.5, 8.6, 15, plasterWhite);
          addRoofStatue(mesh, x, 41.4, 9, 1.55, plasterWhite, i & 3);
          mesh.box(x, 40.6, 9, 0.9, 0.8, 0.9, 15, plasterWhite);
        }
      }
      for (let i = 0; i < 30; i++) {
        addWallSlab(mesh, (i - 14.5) * 0.66, 39.4, 0.3, 0.3, 9.8, 10.1, plasterWhite, 15, 4);
      }
    }
    mesh.at(-399, -176, 37.4);
    mesh
      .box(0, 38.2, 0, 19.4, 1.2, 19.4, 15, plasterWhite)
      .box(0, 39.7, 0, 20.6, 0.5, 20.6, 15, plasterWhite)
      .box(0, 40.2, 0, 19, 0.4, 19, 3, [120, 72, 58]);
    mesh
      .lathe(
        0,
        40.4,
        0,
        [
          [7.2, 0],
          [7.2, 3.2],
          [7.6, 3.4],
          [7.6, 3.8],
        ],
        15,
        admiraltyYellow,
        {
          n: 8,
          flat: 1,
          a0: Math.PI / 8,
        },
      )
      .lathe(
        0,
        44.2,
        0,
        [
          [7.4, 0],
          [7, 1.6],
          [5.8, 3.2],
          [4, 4.4],
          [3, 4.8],
        ],
        11,
        spireGilt,
        {
          n: 8,
          flat: 1,
          a0: Math.PI / 8,
        },
      );
    for (let i = 0; i < 4; i++) {
      mesh.at(-399, -176, 37.4 + i * 90);
      mesh.box(0, 44.6, 6, 2.9, 2.9, 1.6, 11, spireGilt);
      addMedallion(mesh, 0, 46.1, 6.82, 1.2, 1.2, [236, 234, 226], 0.03, 18);
      for (const [handX, handY] of [
        [0.1, 0.85],
        [-0.55, 0.3],
      ]) {
        mesh.bar(0, 46.1, 6.92, handX, 46.1 + handY, 6.92, 0.05, 17, [26, 28, 34]);
      }
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        addWallSlab(mesh, Math.cos(angle) * 1, 46.04 + Math.sin(angle) * 1, 0.12, 0.12, 6.84, 6.92, [26, 28, 34], 17, 0);
      }
    }
    mesh.at(-399, -176, 37.4);
    mesh
      .lathe(
        0,
        49,
        0,
        [
          [3.4, 0],
          [3.4, 0.25],
        ],
        17,
        [40, 42, 46],
        {
          n: 16,
        },
      )
      .lathe(
        0,
        49,
        0,
        [
          [2.7, 0],
          [2.7, 3.3],
          [3.7, 3.7],
          [3.7, 4],
          [2.6, 4.6],
        ],
        15,
        [204, 204, 198],
        {
          n: 16,
        },
      );
    for (let i = 0; i < 8; i++) {
      mesh.at(-399, -176, 37.4 + i * 45);
      addFlatPolygon(mesh, archOutline(0, 49.3, 1.1, 2.5, 0.55, 5), 2.72, nightGlass, 18, [2, 3]);
    }
    mesh.at(-399, -176, 37.4);
    mesh
      .lathe(
        0,
        53.4,
        0,
        [
          [1.9, 0],
          [1.6, 1.6],
          [0.24, 17],
          [0.14, 18],
        ],
        11,
        lampGold,
        {
          n: 8,
          flat: 1,
        },
      )
      .ball(0, 69.6, 0, 0.6, 0.6, 0.6, 11, lampGold)
      .ball(0, 70.6, 0, 0.3, 0.3, 0.3, 11, lampGold);
    mesh
      .plate(
        [
          [-1.2, 71.5, 0],
          [-0.8, 70.9, 0],
          [0.9, 70.9, 0],
          [1.3, 71.8, 0],
        ],
        11,
        lampGold,
      )
      .plate(
        [
          [-0.85, 71.6, 0],
          [-0.1, 71.6, 0],
          [-0.15, 73.2, 0],
          [-0.7, 73, 0],
        ],
        11,
        lampGold,
      )
      .plate(
        [
          [0, 71.6, 0],
          [0.85, 71.6, 0],
          [0.7, 72.9, 0],
          [0.05, 73.3, 0],
        ],
        11,
        lampGold,
      )
      .bar(-0.05, 70.6, 0, -0.05, 73.6, 0, 0.05, 11, lampGold)
      .solid(0, 40, 0.1, 0.1);
  }
  buildSaviorOnBlood(mesh);
  buildRostralColumns(mesh);
  buildBronzeHorseman(mesh, ...options.xy(30.30223, 59.93641));
  buildKazanCathedral(mesh);
  buildEliseyevEmporium(mesh);
  addSmolnyCathedral(mesh);
  addNavalCathedral(mesh);
  addTrinityCathedral(mesh);
  for (const [tamerX, tamerY, tamerTurn] of [
    [1507.8, -657.6, 166],
    [1514, -620, 166],
    [1559.2, -670.6, -14],
    [1568.7, -631.6, -14],
  ]) {
    mesh
      .at(tamerX, tamerY, tamerTurn)
      .box(0, -4, 0, 4.8, 4.2, 3, 2, pedestalGranite)
      .box(0, 0, 0, 4.2, 2.6, 2.4, 2, pedestalGranite)
      .box(0, 2.6, 0, 4.6, 0.3, 2.8, 2, pedestalGranite)
      .horse(-0.45, 2.9, -0.1, 1.6, tamerX < 1540 ? 0.55 : 0.4, 23, [54, 52, 43], {
        rein: [1.05, 0.98, 0.42],
      })
      .hero(1.15, 2.9, 0.72, 1.5, tamerX < 1540 ? -0.5 : -2.4, 23, [54, 52, 43], {
        arm: tamerX < 1540 ? 'up' : 1,
        arm2: tamerX < 1540 ? 1 : 'up',
        stride: 1,
        nude: 1,
        cloth: 1,
      })
      .solid(0, 0, 4.4, 2.4);
  }
  addBankBridge(mesh);
  addEconomicsUniversity(mesh);
  {
    mesh.at(-1392.6, -227.2, 30.3);
    const sphinxGranite = [158, 116, 102];
    const pedestalGraniteDark = [136, 108, 100];
    for (const side of [1, -1]) {
      const mirrorX = (offset) => side * (8 + offset);
      mesh
        .box(mirrorX(2.4), 0, 0, 6.4, 0.5, 3.2, 2, pedestalGraniteDark)
        .box(mirrorX(2.4), 0.5, 0, 5.7, 1.9, 2.5, 2, pedestalGraniteDark)
        .box(mirrorX(2.4), 2.4, 0, 6.1, 0.3, 2.9, 2, pedestalGraniteDark)
        .box(mirrorX(2.5), 2.7, 0, 5.2, 0.35, 1.7, 16, sphinxGranite);
      mesh.sphinx(mirrorX(2.95), 3.02, 0, 1.72, side > 0 ? Math.PI : 0, 16, sphinxGranite);
      mesh.solid(mirrorX(2.4), 0, 6.4, 3.2);
    }
  }
  {
    mesh.at(1227.3, 1823.5, -66);
    const hullDark = [112, 122, 128];
    const shipGrey = [176, 179, 172];
    const fittingsDark = [58, 58, 66];
    const portholeColor = [34, 34, 38];
    const halfBeam = (along) => 7.4 * (1 - Math.pow(Math.abs(along) / 61.5, along > 0 ? 4.4 : 5));
    const buildHullSection = (from, to, deckHeight, steps) => {
      const stations = [];
      for (let i = 0; i <= steps; i++) {
        const along = from + ((to - from) * i) / steps;
        const width = Math.max(0.12, halfBeam(along));
        stations.push([
          along,
          width,
          along > 40 ? width + (along - 40) * 0.03 : width * 0.97,
          deckHeight + (along > 30 ? (along - 30) * 0.02 : 0),
        ]);
      }
      return stations;
    };
    mesh
      .hull(buildHullSection(-61, -21, 5.5, 14), -2.1, hullDark)
      .hull(buildHullSection(-21, 34, 7, 10), -2.1, hullDark)
      .hull(buildHullSection(34, 61.2, 9, 14), -2.1, hullDark)
      .tube(
        [
          [52, -3.6, 0, 1.2, 0.5],
          [62.6, -3.4, 0, 0.7, 0.3],
          [64.4, -3.2, 0, 0.2, 0.12],
        ],
        40,
        [60, 84, 76],
        {
          n: 8,
        },
      );
    for (const side of [1, -1]) {
      for (let i = 0; i < 42; i++) {
        const along = -52 + i * 2.6;
        const z = side * (halfBeam(along) * 0.99 + 0.02);
        mesh.bar(along, 1.4, z, along, 1.4, z + side * 0.06, 0.24, 18, portholeColor, 0.02);
        if (along > -20 && i % 2) {
          mesh.bar(
            along,
            4.3,
            side * (halfBeam(along) * 0.975 + 0.03),
            along,
            4.3,
            side * (halfBeam(along) * 0.975 + 0.09),
            0.24,
            18,
            portholeColor,
            0.02,
          );
        }
      }
      mesh
        .rail(
          [
            [-60, 1.6],
            [-54, 3.4],
            [-48, 5],
            [-40, 6.2],
            [-30, 6.8],
            [-21, 6.9],
          ].map(([x, z]) => [x, side * z]),
          5.5,
        )
        .rail(
          [
            [-21, 6.9],
            [0, 7.1],
            [20, 7],
            [34, 6.4],
          ].map(([x, z]) => [x, side * z]),
          7,
        )
        .rail(
          [
            [34, 6.4],
            [42, 5.8],
            [50, 4.7],
            [56, 2.8],
            [60.5, 0.5],
          ].map(([x, z]) => [x, side * z]),
          9.3,
        );
      for (const gunX of [-9.6, 4.4, -17, 11.7]) {
        mesh
          .box(gunX, 7, side * 6.2, 1.5, 1.7, 1.3, 40, shipGrey)
          .bar(gunX, 8.2, side * 6.6, gunX + 0.6, 8.5, side * 9.6, 0.13, 23, fittingsDark, 0.09);
      }
      for (const boatX of [-14, -3, 7.5, 17]) {
        mesh.tube(
          [
            [boatX - 3.6, 10.6, side * 5.2, 0.12, 0.12],
            [boatX - 2.4, 10.45, side * 5.2, 0.6, 0.7],
            [boatX, 10.4, side * 5.2, 0.72, 0.9],
            [boatX + 2.4, 10.45, side * 5.2, 0.6, 0.7],
            [boatX + 3.6, 10.7, side * 5.2, 0.12, 0.12],
          ],
          40,
          [226, 226, 218],
          {
            n: 8,
          },
        );
        for (const davitX of [-2.2, 2.2]) {
          mesh
            .bar(boatX + davitX, 7, side * 4.6, boatX + davitX, 11.8, side * 4.9, 0.09, 23, shipGrey)
            .bar(boatX + davitX, 11.8, side * 4.9, boatX + davitX, 12, side * 5.6, 0.07, 23, shipGrey);
        }
      }
      for (const ventX of [25, -23.5, -18, 1.2]) {
        mesh
          .lathe(
            ventX,
            7,
            side * 3.6,
            [
              [0.45, 0],
              [0.45, 2.6],
            ],
            40,
            shipGrey,
            {
              n: 10,
            },
          )
          .ball(ventX + 0.25, 9.8, side * 3.6, 0.6, 0.62, 0.6, 40, shipGrey, 10)
          .bar(ventX + 0.55, 9.85, side * 3.6, ventX + 0.95, 9.95, side * 3.6, 0.5, 18, [120, 40, 34], 0.56);
      }
      mesh
        .lathe(
          54,
          9.4,
          side * 1.2,
          [
            [0.4, 0],
            [0.3, 0.4],
            [0.4, 0.8],
          ],
          23,
          fittingsDark,
          {
            n: 8,
          },
        )
        .bar(57, 7.4, side * 2.55, 56.8, 4.9, side * 2.75, 0.15, 23, fittingsDark)
        .tube(
          [
            [55.8, 5.7, side * 3.1, 0.05],
            [56, 5, side * 3.1, 0.17],
            [56.8, 4.6, side * 2.85, 0.2],
            [57.6, 5, side * 2.6, 0.17],
            [57.8, 5.7, side * 2.55, 0.05],
          ],
          23,
          fittingsDark,
          {
            n: 7,
            sub: 2,
          },
        )
        .bar(56.3, 7, side * 2.95, 57.7, 7, side * 2.5, 0.1, 23, fittingsDark);
    }
    mesh
      .lathe(
        48.5,
        9.4,
        0,
        [
          [1.5, 0],
          [1.5, 0.4],
        ],
        23,
        fittingsDark,
        {
          n: 16,
        },
      )
      .box(48.2, 9.8, 0, 2.2, 1.9, 2.6, 40, shipGrey)
      .bar(49.2, 10.9, 0, 55.4, 11.7, 0, 0.2, 23, fittingsDark, 0.12);
    for (const anchorX of [-45.3, -36.8]) {
      for (const anchorZ of [1.9, -1.9]) {
        mesh
          .lathe(
            anchorX,
            5.5,
            anchorZ,
            [
              [1, 0],
              [1, 0.4],
            ],
            23,
            fittingsDark,
            {
              n: 12,
            },
          )
          .box(anchorX, 5.9, anchorZ, 1.8, 1.7, 1.8, 40, shipGrey)
          .bar(anchorX - 0.8, 6.9, anchorZ, anchorX - 5, 7.4, anchorZ * 1.25, 0.15, 23, fittingsDark, 0.1);
      }
    }
    mesh
      .box(31.2, 7, 0, 7.6, 5, 8, 40, shipGrey)
      .box(31.2, 12, 0, 5.6, 2.6, 6.4, 40, shipGrey)
      .box(31.6, 14.6, 0, 7, 0.25, 12.4, 40, shipGrey)
      .box(31.2, 12, 0, 7.6, 0.2, 13, 40, shipGrey);
    for (const side of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        mesh.box(34.02, 12.9, -2.4 + i * 1.2, 0.06, 1, 0.9, 18, portholeColor);
      }
      for (let i = 0; i < 4; i++) {
        mesh.box(29.1 + i * 1.3, 12.9, side * 3.22, 0.95, 1, 0.06, 18, portholeColor);
      }
      mesh
        .rail(
          [
            [27.8, side * 6.3],
            [34.8, side * 6.1],
          ],
          12.2,
        )
        .rail(
          [
            [28.2, side * 6],
            [35, side * 6],
          ],
          14.85,
        );
    }
    mesh
      .rail(
        [
          [35, 6],
          [35, -6],
        ],
        14.85,
      )
      .rail(
        [
          [34.8, 6.1],
          [34.8, -6.1],
        ],
        12.2,
      );
    mesh
      .box(2, 7, 0, 44, 2.2, 7.6, 40, shipGrey)
      .box(-27.5, 5.5, 0, 9, 3.6, 7, 40, shipGrey)
      .box(-28, 9.1, 0, 6, 0.2, 10, 40, shipGrey)
      .rail(
        [
          [-25, 5],
          [-31, 5],
          [-31, -5],
          [-25, -5],
        ],
        9.3,
      );
    for (const side of [1, -1]) {
      for (let i = 0; i < 12; i++) {
        mesh.bar(-17 + i * 3.4, 8.3, side * 3.8, -17 + i * 3.4, 8.3, side * 3.86, 0.22, 18, portholeColor, 0.02);
      }
    }
    for (const funnelX of [23.5, 11.8, 0.2]) {
      mesh
        .lathe(
          funnelX,
          8,
          0,
          [
            [2, 0],
            [2, 1.4],
            [1.62, 1.8],
            [1.62, 14.6],
            [1.72, 14.8],
            [1.72, 15],
          ],
          40,
          shipGrey,
          {
            n: 22,
          },
        )
        .lathe(
          funnelX,
          22.8,
          0,
          [
            [1.66, 0],
            [1.66, 2],
            [1.86, 2.1],
            [1.86, 2.4],
            [1.45, 2.4],
            [1.4, 0.4],
            [0.01, 0.4],
          ],
          40,
          portholeColor,
          {
            n: 22,
          },
        )
        .bar(funnelX + 1.85, 8, 0, funnelX + 1.85, 24.8, 0, 0.12, 23, shipGrey)
        .lathe(
          funnelX,
          17.4,
          0,
          [
            [1.7, 0],
            [1.7, 0.15],
          ],
          23,
          fittingsDark,
          {
            n: 22,
          },
        );
    }
    for (const [mastX, mastHeight, platforms] of [
      [
        28.8,
        40,
        [
          [24.6, 1.2],
          [35.8, 1],
        ],
      ],
      [
        -27.6,
        40,
        [
          [19.8, 1.2],
          [33.8, 1],
        ],
      ],
    ]) {
      mesh.lathe(
        mastX,
        7,
        0,
        [
          [0.5, 0],
          [0.42, 18],
          [0.26, 22],
          [0.12, mastHeight - 7],
        ],
        23,
        shipGrey,
        {
          n: 10,
        },
      );
      for (const [platformY, platformRadius] of platforms) {
        mesh.lathe(
          mastX,
          platformY,
          0,
          [
            [0.3, 0],
            [platformRadius, 0.3],
            [platformRadius, 1.3],
            [platformRadius - 0.06, 1.3],
            [platformRadius - 0.06, 0.4],
          ],
          40,
          shipGrey,
          {
            n: 14,
          },
        );
      }
      for (const [yardY, yardHalf] of [
        [22.5, 7.5],
        [31, 5.5],
      ]) {
        mesh.bar(mastX + 0.2, yardY, -yardHalf, mastX + 0.2, yardY, yardHalf, 0.11, 23, shipGrey);
      }
      for (const side of [1, -1]) {
        for (const shroudX of [-2.4, -1, 0.6]) {
          mesh.bar(mastX + shroudX, 7, side * 6.6, mastX, 29, 0, 0.03, 23, fittingsDark);
        }
        mesh.bar(mastX + 0.2, 31, side * 5.4, mastX + (mastX > 0 ? -1 : 1) * 1, 8, side * 6.4, 0.02, 23, fittingsDark);
      }
    }
    mesh
      .bar(28.8, 39, 0, -27.6, 39, 0, 0.025, 23, fittingsDark)
      .bar(28.8, 36, 0, 60, 9.6, 0, 0.035, 23, fittingsDark)
      .bar(-27.6, 36, 0, -60, 6, 0, 0.035, 23, fittingsDark)
      .bar(28.8, 28, 0, 46, 9.4, 0, 0.03, 23, fittingsDark);
    mesh.bar(60.7, 9.4, 0, 61.2, 17, 0, 0.07, 23, shipGrey).bar(-60.6, 5.5, 0, -61.6, 13.6, 0, 0.07, 23, shipGrey);
    mesh.ball(60.9, 7.4, 0, 0.5, 0.9, 0.45, 11, lampGold).solid(0, 0, 122, 13);
  }
  buildHeroCityObelisk(mesh);
  {
    const staffYellow = [226, 186, 116];
    const sculptureBronze = [104, 102, 78];
    const chariotBronze = [106, 104, 80];
    const staffGranite = [134, 108, 98];
    const facadeFloors = [
      [1.2, 1.4, 1.5, 0, 's'],
      [5, 1.45, 2.9],
      [11.6, 1.5, 3.6, 0.75],
      [17.3, 1.4, 2.4],
    ];
    const plainFloors = [
      [1.2, 1.4, 1.5, 0, 's'],
      [5, 1.45, 2.9],
      [11.4, 1.5, 3.5, 0, 'x'],
      [17.3, 1.4, 2.4],
    ];
    const staffBelts = [
      [3.6, 0.3, 0.16],
      [9.2, 1, 0.16],
      [10.2, 0.35, 0.4],
      [20.4, 1.5, 0.14],
      [21.9, 0.45, 0.5],
      [22.35, 0.55, 0.95],
    ];
    const staffStyle = {
      H: 24.3,
      D: 0.8,
      c: staffYellow,
      soc: [3.6, staffGranite],
      back: 9,
      bay: 3.35,
      belt: staffBelts,
    };
    const westCurve = [
      [69.4, -111.8],
      [60.2, -117.4],
      [53, -120.8],
      [45.4, -122.8],
      [35.6, -124.6],
      [27.4, -124.8],
      [18.6, -123.6],
    ];
    const eastCurve = [
      [112.4, -52.6],
      [110.4, -62.4],
      [107.2, -71.2],
      [102, -81.8],
      [95.2, -91],
      [87, -99.2],
    ];
    for (const [curve, isEast] of [
      [westCurve, 0],
      [eastCurve, 1],
    ]) {
      const curveLength = curve.reduce(
        (sum, point, i) => (i ? sum + vectorLength(point[0] - curve[i - 1][0], point[1] - curve[i - 1][1]) : 0),
        0,
      );
      const facade = buildFacade(mesh, curve, {
        ...staffStyle,
        fl: facadeFloors,
        m0: isEast ? 1 : 5,
        m1: isEast ? 5 : 1,
        slope: isEast
          ? {
              z: 19.95,
              a: [121.3, -53.4],
            }
          : {
              z: 20.8,
              b: [16.7, -132.4],
            },
      });
      const startMargin = isEast ? 1 : 5;
      const endMargin = isEast ? 5 : 1;
      const columnSpans = Math.round((curveLength - startMargin - endMargin) / 3.35);
      for (let i = 0; i <= columnSpans; i++) {
        facade.go(startMargin + ((curveLength - startMargin - endMargin) * i) / columnSpans);
        addColumn(mesh, 0, 10.55, 1.3, 0.5, 9.85, plasterWhite, plasterWhite);
        addWallSlab(mesh, 0, 20.4, 1.2, 1.5, 0.8, 1.9, plasterWhite, 15, 5);
      }
    }
    buildFacade(
      mesh,
      [
        [18.6, -123.6],
        [-28, -110],
      ],
      {
        ...staffStyle,
        fl: plainFloors,
        slope: {
          z: 20.8,
          a: [16.7, -132.4],
          b: [-28.4, -119.2],
        },
      },
    );
    buildFacade(
      mesh,
      [
        [113.4, 24.6],
        [112.4, -52.6],
      ],
      {
        ...staffStyle,
        fl: plainFloors,
        par: 1,
        slope: {
          z: 19.95,
          a: [122.4, 20.1],
          b: [121.3, -53.4],
        },
      },
    );
    buildFacade(
      mesh,
      [
        [173.6, 70.6],
        [113.4, 24.6],
      ],
      {
        ...staffStyle,
        fl: plainFloors,
        par: 1,
        slope: {
          z: 19.95,
          a: [173.5, 59.2],
          b: [122.4, 20.1],
        },
      },
    );
    mesh.at(81, -109, 36.2);
    mesh
      .arch(0, 0, 0, 26.4, 20.6, 13, 17, 19.3, 15, staffYellow, {
        in: [214, 178, 112],
      })
      .box(0, 20.6, 0, 27, 1.9, 14.2, 15, plasterWhite)
      .box(0, 22.5, 0, 28.4, 1.1, 15.8, 15, plasterWhite)
      .box(0, 23.6, 0, 26.4, 3.4, 13.4, 15, staffYellow)
      .box(0, 27, 0, 27.6, 0.8, 14.6, 15, plasterWhite)
      .box(0, 27.8, 0, 17.6, 1.7, 9, 15, staffYellow);
    for (let i = 0; i < 9; i++) {
      const angle = ((i + 0.5) / 9) * Math.PI;
      for (const depthOffset of [-4.3, -1.5, 1.5, 4.3]) {
        for (const unusedOffset of [0]) {
          const radial = [Math.cos(angle), Math.sin(angle)];
          const cofferPoint = (radius, across, depth) => [
            radial[0] * radius - radial[1] * across,
            10.8 + radial[1] * radius + radial[0] * across,
            depth,
          ];
          mesh.face(
            [
              cofferPoint(8.42, -1.05, depthOffset - 1),
              cofferPoint(8.42, 1.05, depthOffset - 1),
              cofferPoint(8.42, 1.05, depthOffset + 1),
              cofferPoint(8.42, -1.05, depthOffset + 1),
            ],
            [-radial[0], -radial[1], 0],
            15,
            [120, 96, 62],
          );
        }
      }
    }
    for (const side of [1, -1]) {
      mesh.at(81, -109, 36.2 + (side > 0 ? 0 : 180));
      for (const columnX of [-12.2, -9.9, 9.9, 12.2]) {
        mesh.box(columnX, 0, 7, 1.7, 3.8, 1.6, 2, staffGranite);
        addWallSlab(mesh, columnX, 3.8, 1.5, 6, 6.5, 7.7, staffYellow);
        addWallSlab(mesh, columnX, 9.8, 1.7, 0.6, 6.5, 8, plasterWhite);
        addColumn(mesh, columnX, 10.4, 7.2, 0.56, 10.2, plasterWhite, plasterWhite, 8);
        addWallSlab(mesh, columnX, 20.6, 1.5, 1.9, 6.5, 8.1, plasterWhite);
      }
      for (const flank of [-1, 1]) {
        mesh.box(flank * 11.05, 0, 6.9, 3.4, 3.75, 1.5, 2, staffGranite).box(flank * 11.05, 3.4, 7, 2, 0.5, 1.9, 2, staffGranite);
        addMedallion(mesh, flank * 11.05, 6.4, 7.05, 1.25, 2.3, sculptureBronze, 0.7, 9);
        addMedallion(mesh, flank * 11.05, 8.9, 7.2, 0.5, 0.6, sculptureBronze, 0.4, 8);
        addRoofStatue(mesh, flank * 11.05, 10.6, 7, 2.2, sculptureBronze, 2);
        addMedallion(mesh, flank * 11.05, 17.9, 6.6, 0.75, 1.6, sculptureBronze, 0.35, 9);
        addMedallion(mesh, flank * 11.05, 19.3, 6.6, 0.95, 0.35, sculptureBronze, 0.3, 8);
        addTrophyStatue(mesh, flank * 7.35, 17.35, 6.95, 1.85, flank, 23, sculptureBronze);
        addMedallion(mesh, flank * 8.6, 15.9, 6.6, 0.42, 0.42, sculptureBronze, 0.25, 8);
      }
      for (let i = 0; i < 13; i++) {
        addMedallion(mesh, (i - 6) * 1.75, 25.3, 6.72, i & 1 ? 0.55 : 0.7, 0.72, sculptureBronze, 0.18, 8);
      }
      addWallSlab(mesh, 0, 24.3, 23.6, 0.14, 6.7, 6.85, sculptureBronze);
      addWallSlab(mesh, 0, 26.2, 23.6, 0.14, 6.7, 6.85, sculptureBronze);
      for (let i = 0; i < 22; i++) {
        addWallSlab(mesh, (i - 10.5) * 1.2, 22, 0.55, 0.5, 7.1, 7.6, plasterWhite, 15, 5);
      }
    }
    const cosTurn = Math.cos((36.2 * Math.PI) / 180);
    const sinTurn = Math.sin((36.2 * Math.PI) / 180);
    for (let i = 0; i < 6; i++) {
      const along = (i - 2.5) * 2.25;
      const forward = i == 2 || i == 3 ? 2.6 : 1.9;
      mesh
        .at(81 + along * cosTurn - sinTurn * forward, -109 + along * sinTurn + cosTurn * forward, 126.2 + (i - 2.5) * -5)
        .horse(0, 29.5, 0, 1.95, 0.22, 23, chariotBronze, {
          step: 1,
        });
    }
    mesh.at(100.2, -134.6, 36.2);
    mesh.arch(0, 0, 0, 17.4, 19.4, 7, 13.4, 17, 13, staffYellow, {
      in: [214, 178, 112],
    });
    addWallSlab(mesh, 0, 17.6, 17.4, 0.5, 3.5, 3.8, plasterWhite);
    mesh.box(0, 19.4, 0, 18, 1.3, 7.8, 15, plasterWhite).box(0, 20.7, 0, 17.4, 0.9, 7, 15, staffYellow);
    for (const side of [-1, 1]) {
      addMedallion(mesh, side * 6.6, 15.6, 3.5, 1, 1.2, sculptureBronze, 0.4, 8);
    }
    mesh.at(81, -109, 36.2 + 180);
    for (const side of [1, -1]) {
      mesh
        .hero(side * 7.4, 29.5, 2.4, 2.3, side > 0 ? Math.PI * 0.85 : Math.PI * 0.15, 23, chariotBronze, {
          arm: side < 0,
          arm2: side > 0,
          cloak: 1,
          stride: 1,
        })
        .bar(side * 8.3, 29.4, 2.6, side * 8.7, 35.4, 2.4, 0.07, 23, chariotBronze, 0.05)
        .ball(side * 7.4, 33.8, 2.4, 0.28, 0.38, 0.42, 23, chariotBronze, 8);
    }
    mesh
      .lathe(
        0,
        29.5,
        -1.4,
        [
          [1.5, 0],
          [1.6, 0.4],
          [1.35, 0.6],
          [1.5, 2],
          [1.7, 2.3],
        ],
        23,
        chariotBronze,
        {
          n: 14,
        },
      )
      .hero(0, 31.6, -1.4, 2.5, Math.PI / 2, 23, chariotBronze, {
        wing: 1,
        arm: 1,
        arm2: 'up',
        robe: 1,
      })
      .bar(0.8, 33, -1, 0.8, 38, -1, 0.07, 23, chariotBronze)
      .lathe(
        0.8,
        37,
        -1,
        [
          [0.05, 0],
          [0.5, 0.05],
          [0.5, 0.25],
          [0.05, 0.3],
        ],
        23,
        chariotBronze,
        {
          n: 8,
        },
      );
    addEagleStatue(mesh, 0.8, 37.7, -1, 1.9, 23, chariotBronze);
    mesh.at(81, -109, 36.2);
  }
  addKunstkamera(mesh);
  addMariinskyPalace(mesh);
  addCircus(mesh);
  addVladimirCathedral(mesh);
  buildMikhailovskyCastle(mesh);
  {
    const [singerX, singerY] = options.singer || [566.3, -377.6];
    mesh
      .at(singerX, singerY, -12)
      .lathe(
        0,
        18,
        0,
        [
          [4.6, 0],
          [4.6, 9.4],
          [5.4, 9.8],
          [5.4, 10.5],
        ],
        15,
        [150, 140, 134],
        {
          n: 8,
          flat: 1,
        },
      )
      .lathe(
        0,
        28.4,
        0,
        [
          [5.2, 0],
          [4.9, 3.5],
          [3.9, 7],
          [2.4, 10],
          [1.4, 12],
        ],
        18,
        [90, 120, 130],
        {
          n: 16,
        },
      )
      .lathe(
        0,
        40.4,
        0,
        [
          [1.4, -0.4],
          [2.2, 0],
          [2.2, 0.6],
          [1.2, 0.7],
          [1.2, 1.5],
        ],
        23,
        [70, 96, 88],
        {
          n: 12,
        },
      )
      .ball(0, 43.2, 0, 1.4, 1.4, 1.4, 18, [120, 170, 180]);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      let previous = [5.25, 28.4];
      for (const ringPoint of [
        [4.95, 31.9],
        [3.95, 35.4],
        [2.45, 38.4],
        [1.45, 40.4],
      ]) {
        mesh.bar(
          Math.cos(angle) * previous[0],
          previous[1],
          Math.sin(angle) * previous[0],
          Math.cos(angle) * ringPoint[0],
          ringPoint[1],
          Math.sin(angle) * ringPoint[0],
          0.14,
          23,
          [70, 96, 88],
        );
        previous = ringPoint;
      }
    }
    mesh.man(1.7, 41, 0, 1.4, 23, [70, 96, 88]);
  }
  {
    mesh.at(-7679, 5346, 10);
    const lakhtaProfile = [];
    for (let i = 0; i <= 46; i++) {
      const y = i * 10;
      const share = y / 462;
      const radius = Math.max(0.25, 31 * (1 - Math.pow(share, 1.75)) * (1 + 0.1 * Math.sin(Math.min(1, share * 2) * Math.PI)));
      lakhtaProfile.push([radius, y]);
    }
    lakhtaProfile.push([0.1, 462]);
    const twistPerMeter = Math.PI / 2 / 462;
    mesh.lathe(0, 0, 0, lakhtaProfile, 18, [132, 158, 176], {
      n: 5,
      flat: 1,
      twist: twistPerMeter,
    });
    mesh.lathe(
      0,
      0,
      0,
      lakhtaProfile.map(([radius, y]) => [radius * 0.985, y]),
      18,
      [156, 178, 190],
      {
        n: 5,
        flat: 1,
        twist: twistPerMeter,
        a0: Math.PI / 5,
      },
    );
    mesh.round(0, 0, 36);
  }
  {
    mesh.at(286.8, 4177.3, 0);
    const towerRed = [196, 84, 70];
    const towerRadius = (y) => (y < 180 ? 30 * Math.pow(1 - y / 205, 1.25) + 2.4 : 3.4);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const nextAngle = ((i + 1) / 6) * Math.PI * 2;
      for (let y = 0; y < 200; y += 20) {
        const lowerRadius = towerRadius(y);
        const upperRadius = towerRadius(y + 20);
        const bandColor = (y / 20) & 1 ? towerRed : [214, 210, 204];
        const strutSize = 0.5 - 0.0015 * y;
        mesh.bar(
          Math.cos(angle) * lowerRadius,
          y,
          Math.sin(angle) * lowerRadius,
          Math.cos(angle) * upperRadius,
          y + 20,
          Math.sin(angle) * upperRadius,
          strutSize,
          15,
          bandColor,
        );
        mesh.bar(
          Math.cos(angle) * upperRadius,
          y + 20,
          Math.sin(angle) * upperRadius,
          Math.cos(nextAngle) * upperRadius,
          y + 20,
          Math.sin(nextAngle) * upperRadius,
          strutSize * 0.6,
          15,
          bandColor,
        );
        mesh.bar(
          Math.cos(angle) * lowerRadius,
          y,
          Math.sin(angle) * lowerRadius,
          Math.cos(nextAngle) * upperRadius,
          y + 20,
          Math.sin(nextAngle) * upperRadius,
          strutSize * 0.4,
          15,
          bandColor,
        );
        mesh.bar(
          Math.cos(nextAngle) * lowerRadius,
          y,
          Math.sin(nextAngle) * lowerRadius,
          Math.cos(angle) * upperRadius,
          y + 20,
          Math.sin(angle) * upperRadius,
          strutSize * 0.4,
          15,
          bandColor,
        );
      }
    }
    mesh
      .lathe(
        0,
        196,
        0,
        [
          [5, 0],
          [5, 5],
          [2, 6],
          [1.6, 40],
          [1, 41],
          [0.8, 80],
          [0.3, 81],
          [0.2, 114],
        ],
        15,
        towerRed,
        {
          n: 10,
        },
      )
      .round(0, 0, 31);
  }
  mesh
    .at(1223.8, 284.05, 216.3)
    .box(0, -1.5, 0, 0.5, 0.12, 0.5, 2, pedestalGranite)
    .ball(0, -1.26, 0, 0.09, 0.075, 0.06, 11, [200, 150, 70])
    .ball(0.075, -1.17, 0, 0.045, 0.045, 0.04, 11, [200, 150, 70])
    .bar(0.11, -1.17, 0, 0.15, -1.175, 0, 0.012, 23, [60, 50, 40], 0.002)
    .bar(-0.07, -1.26, 0, -0.17, -1.29, 0, 0.02, 11, [200, 150, 70])
    .bar(0.01, -1.38, 0.02, 0.01, -1.3, 0.02, 0.007, 23, [60, 50, 40])
    .bar(0.01, -1.38, -0.02, 0.01, -1.3, -0.02, 0.007, 23, [60, 50, 40]);
  buildWinterPalaceFacades(mesh, options.winter);
  const DEGREE = Math.PI / 180;
  const monumentBronze = [62, 72, 62];
  const copperGreen = [94, 132, 116];
  const addChariot = (x, y, turn, frontX, baseY, horseCount, scale, style = {}) => {
    mesh.at(x, y, turn);
    for (let i = 0; i < horseCount; i++) {
      mesh.horse(
        frontX + (style.fan ? -Math.abs(i - (horseCount - 1) / 2) * 0.25 * scale : 0),
        baseY,
        (i - (horseCount - 1) / 2) * 0.95 * scale,
        scale,
        0.08,
        23,
        style.k || monumentBronze,
        {
          step: 1,
        },
      );
    }
    mesh
      .box(frontX - 2.6 * scale, baseY + 0.35 * scale, 0, 1.5 * scale, 0.75 * scale, 1.5 * scale, 23, style.k || monumentBronze)
      .box(frontX - 1.95 * scale, baseY + 0.35 * scale, 0, 0.2 * scale, 1.2 * scale, 1.5 * scale, 23, style.k || monumentBronze);
    for (const side of [1, -1]) {
      mesh
        .bar(
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.72 * scale,
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.9 * scale,
          0.52 * scale,
          23,
          style.k || monumentBronze,
        )
        .bar(
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.9 * scale,
          frontX - 2.6 * scale,
          baseY + 0.5 * scale,
          side * 0.94 * scale,
          0.52 * scale,
          23,
          style.k || monumentBronze,
          0.01,
        );
    }
    mesh.hero(frontX - 2.5 * scale, baseY + 1.05 * scale, 0, 1.35 * scale, 0, 23, style.k || monumentBronze, {
      robe: 1,
      arm: 'up',
      ...style.h,
    });
  };
  const addWindowRow = (startX, y, startZ, stepX, stepZ, count, windowWidth, windowHeight, style = {}) => {
    for (let i = 0; i < count; i++) {
      const x = startX + stepX * i;
      const z = startZ + stepZ * i;
      const glassSize = stepZ ? [0.16, windowHeight, windowWidth] : [windowWidth, windowHeight, 0.16];
      const frameSize = stepZ ? [0.1, windowHeight + 0.5, windowWidth + 0.5] : [windowWidth + 0.5, windowHeight + 0.5, 0.1];
      mesh.box(x, y - 0.25, z, ...frameSize, 15, plasterWhite).box(x, y, z, ...glassSize, 18, [40, 46, 54]);
      if (style.ped) {
        mesh.ped(x, y + windowHeight + 0.45, z, windowWidth + 1.1, 0.6, 0.5, 15, plasterWhite, stepZ ? Math.PI / 2 : 0);
      }
    }
  };
  buildMoscowTriumphalGate(mesh, pedestalGranite, lampGold);
  buildNarvaGate(mesh, addChariot, copperGreen, pedestalGranite, lampGold);
  const addFootballPitch = (x, y, turn, pitchLength, pitchWidth) => {
    mesh.at(x, y, turn).box(0, 1, 0, pitchLength, 0.45, pitchWidth, 9, [62, 84, 38]);
    const lineWhite = [232, 236, 228];
    const addLine = (x, z, sizeX, sizeZ) => mesh.box(x, 1.4, z, sizeX, 0.1, sizeZ, 15, lineWhite);
    for (const side of [1, -1]) {
      addLine(0, side * 34, 105, 0.25);
      addLine(side * 52.5, 0, 0.25, 68);
      addLine(side * 36, 0, 0.25, 40.3);
      addLine(side * 47, 0, 0.25, 18.3);
      for (const flank of [1, -1]) {
        addLine(side * 44.25, flank * 20.15, 16.5, 0.25);
        addLine(side * 49.75, flank * 9.15, 5.5, 0.25);
      }
      mesh
        .bar(side * 52.6, 1.2, -3.66, side * 52.6, 3.65, -3.66, 0.07, 15, lineWhite)
        .bar(side * 52.6, 1.2, 3.66, side * 52.6, 3.65, 3.66, 0.07, 15, lineWhite)
        .bar(side * 52.6, 3.65, -3.66, side * 52.6, 3.65, 3.66, 0.07, 15, lineWhite);
    }
    addLine(0, 0, 0.25, 68);
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * 6.2832;
      const nextAngle = ((i + 1) / 32) * 6.2832;
      mesh.bar(
        Math.cos(angle) * 9.15,
        1.42,
        Math.sin(angle) * 9.15,
        Math.cos(nextAngle) * 9.15,
        1.42,
        Math.sin(nextAngle) * 9.15,
        0.11,
        15,
        lineWhite,
      );
    }
  };
  {
    addFootballPitch(-1647.7, 1435.8, 54.4, 110, 72);
    const stadiumConcrete = [186, 182, 174];
    const ovalStyle = {
      n: 72,
      sz: 0.64,
      hard: 1,
    };
    const standSteps = [];
    for (let i = 0; i <= 13; i++) {
      const radius = 108 - i * 2.35;
      const height = 13 - i * 0.82;
      standSteps.push([radius, height]);
      if (i < 13) {
        standSteps.push([radius - 2.35, height]);
      }
    }
    standSteps.push([standSteps[standSteps.length - 1][0], 0]);
    mesh.lathe(
      0,
      0,
      0,
      [
        [110, 0],
        [111.5, 13.4],
        [109, 14.4],
        [108, 14.4],
        [108, 13],
      ],
      2,
      stadiumConcrete,
      ovalStyle,
    );
    for (let i = 0; i < standSteps.length - 1; i++) {
      mesh.lathe(
        0,
        0,
        0,
        [standSteps[i], standSteps[i + 1]],
        15,
        i % 2
          ? [178, 176, 170]
          : [
              [64, 112, 176],
              [64, 112, 176],
              [86, 142, 196],
            ][(i >> 1) % 3],
        ovalStyle,
      );
    }
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      mesh.bar(
        Math.cos(angle) * 111.2,
        0,
        Math.sin(angle) * 111.2 * 0.64,
        Math.cos(angle) * 112.8,
        13.6,
        Math.sin(angle) * 112.8 * 0.64,
        0.5,
        2,
        stadiumConcrete,
      );
    }
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      mesh.lathe(
        0,
        0,
        0,
        [
          [110.9, 4.6],
          [111.4, 10.6],
        ],
        15,
        [58, 66, 74],
        {
          n: 2,
          sz: 0.64,
          a0: angle + 0.02,
          arc: 0.115,
        },
      );
    }
    for (const sideX of [1, -1]) {
      for (const sideZ of [1, -1]) {
        const mastX = sideX * 98;
        const mastZ = sideZ * 60;
        mesh.bar(mastX, 0, mastZ, mastX, 47, mastZ, 1.1, 17, [150, 154, 158], 0.6);
        const heading = Math.atan2(-mastZ, -mastX);
        for (let column = -3; column <= 3; column++) {
          for (let row = 0; row < 4; row++) {
            const lampX = mastX - Math.sin(heading) * column * 1.5 + Math.cos(heading) * 0.5;
            const lampZ = mastZ + Math.cos(heading) * column * 1.5 + Math.sin(heading) * 0.5;
            mesh.ball(lampX, 45 + row * 1.5, lampZ, 0.55, 0.55, 0.55, 19, [255, 246, 224], 6);
          }
        }
        for (const barY of [45, 46.5, 48, 49.5]) {
          mesh.bar(
            mastX - Math.sin(heading) * 5,
            barY,
            mastZ + Math.cos(heading) * 5,
            mastX + Math.sin(heading) * 5,
            barY,
            mastZ - Math.cos(heading) * 5,
            0.12,
            17,
            [120, 124, 128],
          );
        }
        for (const offset of [-4.8, 0, 4.8]) {
          mesh.bar(
            mastX - Math.sin(heading) * offset,
            offset ? 44.4 : 46.5,
            mastZ + Math.cos(heading) * offset,
            mastX - Math.sin(heading) * offset,
            50.2,
            mastZ + Math.cos(heading) * offset,
            0.2,
            17,
            [120, 124, 128],
          );
        }
        mesh
          .bar(
            mastX - Math.sin(heading) * 5,
            44.4,
            mastZ + Math.cos(heading) * 5,
            mastX + Math.sin(heading) * 5,
            44.4,
            mastZ - Math.cos(heading) * 5,
            0.25,
            17,
            [120, 124, 128],
          )
          .bar(
            mastX - Math.sin(heading) * 5,
            50.2,
            mastZ + Math.cos(heading) * 5,
            mastX + Math.sin(heading) * 5,
            50.2,
            mastZ - Math.cos(heading) * 5,
            0.25,
            17,
            [120, 124, 128],
          );
        mesh.round(mastX, mastZ, 1.4);
      }
    }
    let previous = null;
    for (let i = 0; i <= 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      const spot = mesh.w(Math.cos(angle) * 111, Math.sin(angle) * 71);
      if (previous) {
        mesh.sol.push([previous[0], -previous[1], spot[0], -spot[1]]);
      }
      previous = spot;
    }
  }
  {
    mesh
      .at(2738.7, -370.8, -119.7)
      .box(0, 0, 0.4, 67, 16.6, 0.8, 18, [50, 60, 70], 240)
      .box(0, 16.4, 1.2, 70, 1.9, 3.6, 15, [232, 228, 218])
      .box(0, 0, 1.6, 68, 0.6, 3.4, 2, pedestalGranite);
    for (let i = 0; i <= 22; i++) {
      mesh.box(-33 + i * 3, 0.6, 1.6, 0.5, 15.9, 1.5, 15, [232, 228, 218]);
    }
  }
  {
    const makeDeckProfile = (endHeight, rise, rampLength) => (x) => {
      const share = Math.min(1, Math.max(0, (Math.abs(x) - 200) / rampLength));
      return endHeight + rise * (1 - share * share * (3 - 2 * share));
    };
    const pylonWhite = [226, 229, 232];
    const cableGrey = [206, 212, 218];
    const beaconRed = [255, 40, 30];
    const addPylonLeg = (x1, y1, z1, x2, y2, z2, bottomWidth, bottomDepth, topWidth, topDepth, color = pylonWhite) =>
      mesh.beam(x1, y1, z1, x2, y2, z2, bottomWidth, bottomDepth, topWidth, topDepth, 15, color);
    const addCable = (x1, y1, z1, x2, y2, z2) => mesh.bar(x1, y1, z1, x2, y2, z2, 0.13, 17, cableGrey);
    {
      mesh.at(-5856.5, -2175.5, -95.8);
      const deckHeight = makeDeckProfile(9, 28, 930);
      for (const side of [1, -1]) {
        const pylonX = side * 160;
        const legX = (y) => pylonX - side * (y - deckHeight(160)) * 0.2126;
        for (const flank of [1, -1]) {
          const legZ = flank * 20.5;
          mesh.box(pylonX, -5, legZ, 13, 8.5, 9, 2, pedestalGranite);
          addPylonLeg(legX(3), 3, legZ, legX(126), 126, legZ - flank * 2.2, 3.6, 2.2, 1.9, 1.5);
          mesh.lathe(
            legX(126),
            126,
            legZ - flank * 2.2,
            [
              [0.01, 0],
              [0.6, 0.3],
              [0.6, 0.9],
              [0.01, 1.3],
            ],
            19,
            beaconRed,
            {
              n: 8,
            },
          );
          for (let i = 0; i < 17; i++) {
            const anchorY = 66 + i * 3.4;
            const anchorX = legX(anchorY);
            for (const reach of [1, -1]) {
              const deckX = pylonX + reach * (22 + i * 7.9);
              addCable(anchorX, anchorY, legZ - flank * ((anchorY / 126) * 2.2), deckX, deckHeight(deckX) + 0.3, legZ - flank * 2.4);
            }
          }
        }
        mesh.box(pylonX, deckHeight(160) - 4.4, 0, 5, 2.6, 44, 15, pylonWhite);
      }
    }
    {
      mesh.at(-5542, 3057.5, 94.4);
      const deckHeight = makeDeckProfile(15.4, 12.5, 430);
      for (const side of [1, -1]) {
        const pylonX = side * 120;
        mesh.box(pylonX, -5, 0, 15, 9, 30, 2, pedestalGranite);
        mesh.box(pylonX, 4, 0, 5, deckHeight(120) - 7, 5, 15, pylonWhite).box(pylonX, deckHeight(120) - 4.6, 0, 5, 2.4, 40, 15, pylonWhite);
        addPylonLeg(pylonX, deckHeight(120) - 3, 0, pylonX, 124, 0, 2.6, 1.5, 1.5, 1.1);
        mesh.lathe(
          pylonX,
          124,
          0,
          [
            [0.01, 0],
            [0.6, 0.3],
            [0.6, 0.9],
            [0.01, 1.3],
          ],
          19,
          beaconRed,
          {
            n: 8,
          },
        );
        for (let i = 0; i < 10; i++) {
          const anchorY = 70 + i * 5.2;
          for (const reach of [1, -1]) {
            const deckX = pylonX + reach * (18 + i * 9.9);
            for (const cableZ of [-18.6, 0, 18.6]) {
              addCable(pylonX, anchorY, cableZ * 0.05, deckX, deckHeight(deckX) + 0.3, cableZ);
            }
          }
        }
      }
    }
    for (const carriageway of [1, -1]) {
      mesh.at(9874 - carriageway * 1.2, -9484 + carriageway * 17.6, 3.9);
      const deckHeight = makeDeckProfile(14.6, 18, 640);
      for (const side of [1, -1]) {
        const pylonX = side * 191;
        for (const flank of [1, -1]) {
          mesh.box(pylonX, -3, flank * 11.5, 11, 6, 8, 2, pedestalGranite);
          addPylonLeg(pylonX, 2, flank * 11.5, pylonX, deckHeight(191) - 2, flank * 10.6, 3, 1.7, 2.6, 1.5);
          addPylonLeg(pylonX, deckHeight(191) - 2, flank * 10.6, pylonX, 126, flank * 4.4, 2.6, 1.5, 1.7, 1.2);
          mesh.lathe(
            pylonX,
            126,
            flank * 4.4,
            [
              [0.01, 0],
              [0.5, 0.3],
              [0.5, 0.9],
              [0.01, 1.3],
            ],
            19,
            beaconRed,
            {
              n: 8,
            },
          );
          for (let i = 0; i < 14; i++) {
            const anchorY = 78 + i * 3.2;
            for (const reach of [1, -1]) {
              const deckX = pylonX + reach * (20 + i * 12.6);
              if (Math.abs(deckX) > 375) {
                continue;
              }
              const anchorZ = 10.6 - ((anchorY - deckHeight(191)) / (126 - deckHeight(191))) * 6.2;
              addCable(pylonX, anchorY, flank * anchorZ, deckX, deckHeight(deckX) + 0.3, flank * 9.2);
            }
          }
        }
        mesh
          .box(pylonX, deckHeight(191) - 4.2, 0, 4.6, 2.4, 21, 15, pylonWhite)
          .box(pylonX, 74, 0, 3.6, 3.2, 14, 15, pylonWhite)
          .box(pylonX, 121, 0, 3, 2.6, 9, 15, pylonWhite);
      }
    }
  }
  {
    const trussSteel = [124, 132, 134];
    const towerStone = [162, 154, 144];
    const towerBrick = [152, 120, 108];
    const deckLevel = 3.6;
    mesh.at(4762, 402.5, -3.2);
    const panelCount = 17;
    const topChord = (t) => deckLevel + 9.5 + 46.5 * t - 39 * t * t;
    const bottomChord = (t) => deckLevel + 0.6 + 17.2 * Math.sin(Math.PI * t) ** 0.92;
    for (const side of [1, -1]) {
      for (const flank of [1, -1]) {
        const trussZ = flank * 10.4;
        const spanX = (t) => side * (26 + 136 * t);
        for (let i = 0; i < panelCount; i++) {
          const t = i / panelCount;
          const nextT = (i + 1) / panelCount;
          mesh
            .bar(spanX(t), topChord(t), trussZ, spanX(nextT), topChord(nextT), trussZ, 0.52, 17, trussSteel)
            .bar(spanX(t), bottomChord(t), trussZ, spanX(nextT), bottomChord(nextT), trussZ, 0.6, 17, trussSteel)
            .bar(spanX(t), bottomChord(t), trussZ, spanX(t), topChord(t), trussZ, 0.27, 17, trussSteel);
          if (i < panelCount / 2) {
            mesh.bar(spanX(t), topChord(t), trussZ, spanX(nextT), bottomChord(nextT), trussZ, 0.25, 17, trussSteel);
          } else {
            mesh.bar(spanX(t), bottomChord(t), trussZ, spanX(nextT), topChord(nextT), trussZ, 0.25, 17, trussSteel);
          }
          if (i && bottomChord(t) > deckLevel + 2.5) {
            mesh.bar(spanX(t), deckLevel - 0.5, trussZ, spanX(t), bottomChord(t), trussZ, 0.16, 17, trussSteel);
          }
          if (flank > 0 && bottomChord(t) > deckLevel + 7) {
            mesh.bar(spanX(t), topChord(t), -10.4, spanX(t), topChord(t), 10.4, 0.22, 17, trussSteel);
            if (bottomChord(nextT) > deckLevel + 7) {
              mesh
                .bar(spanX(t), topChord(t), -10.4, spanX(nextT), topChord(nextT), 10.4, 0.13, 17, trussSteel)
                .bar(spanX(t), topChord(t), 10.4, spanX(nextT), topChord(nextT), -10.4, 0.13, 17, trussSteel);
            }
          }
        }
        mesh
          .bar(spanX(0), deckLevel + 1, trussZ, spanX(1), deckLevel + 1, trussZ, 0.42, 17, trussSteel)
          .box(spanX(0), deckLevel + 0.6, trussZ, 1.3, 10.8, 1.3, 17, trussSteel)
          .box(spanX(0), deckLevel + 11.4, trussZ, 1.7, 1.2, 1.7, 17, trussSteel);
        mesh
          .box(spanX(1), 0, flank * 11.3, 2.4, deckLevel + 20, 2.2, 17, trussSteel)
          .box(spanX(1), deckLevel + 15.4, flank * 11.3, 2.9, 0.5, 2.7, 17, trussSteel)
          .box(spanX(1), deckLevel + 19.4, flank * 11.3, 2.9, 0.5, 2.7, 17, trussSteel)
          .lathe(
            spanX(1),
            deckLevel + 19.9,
            flank * 11.3,
            [
              [1.25, 0],
              [1.2, 0.7],
              [0.8, 1.3],
              [0.05, 1.55],
            ],
            17,
            trussSteel,
            {
              n: 10,
            },
          )
          .solid(spanX(1), flank * 11.3, 2.4, 2.2);
        if (flank > 0) {
          let previous = null;
          for (let i = 0; i <= 12; i++) {
            const angle = (i / 12) * Math.PI;
            const portalPoint = [deckLevel + 8.4 + Math.sin(angle) ** 0.7 * 7.4, -Math.cos(angle) * 10.3];
            if (previous) {
              const crownY = deckLevel + 17.6 + Math.sin(angle) * 1.1;
              for (const faceOffset of [-0.5, 0.5]) {
                mesh.face(
                  [
                    [spanX(1) + faceOffset, previous[0], previous[1]],
                    [spanX(1) + faceOffset, portalPoint[0], portalPoint[1]],
                    [spanX(1) + faceOffset, crownY, portalPoint[1]],
                    [spanX(1) + faceOffset, crownY, previous[1]],
                  ],
                  [faceOffset, 0, 0],
                  17,
                  trussSteel,
                );
              }
              mesh.beam(spanX(1), previous[0], previous[1], spanX(1), portalPoint[0], portalPoint[1], 1.3, 0.3, 1.3, 0.3, 17, trussSteel);
            }
            previous = portalPoint;
          }
          mesh
            .box(spanX(1), deckLevel + 17.6, 0, 1.5, 1, 20.6, 17, trussSteel)
            .box(spanX(1), deckLevel + 18.4, 0, 1.5, 1.5, 3.6, 17, trussSteel);
        }
        const towerX = side * 24;
        const towerZ = flank * 15.6;
        mesh.box(towerX, -4, towerZ, 7, 9.2, 6.4, 2, towerStone).box(towerX, 5.2, towerZ, 5.4, 14.6, 5, 2, towerBrick);
        for (const cornerX of [1, -1]) {
          for (const cornerZ of [1, -1]) {
            mesh.box(towerX + cornerX * 2.45, 5.2, towerZ + cornerZ * 2.25, 0.9, 14.6, 0.9, 2, towerStone);
          }
        }
        for (const face of [1, -1]) {
          for (const y of [7.5, 11.6, 15.2]) {
            mesh
              .box(towerX, y, towerZ + face * 2.5, 0.7, 1.5, 0.1, 18, [40, 48, 54], 191)
              .box(towerX + face * 2.7, y, towerZ, 0.1, 1.5, 0.7, 18, [40, 48, 54], 191);
          }
          for (const offset of [-1.2, 0, 1.2]) {
            mesh
              .box(towerX + offset, 18, towerZ + face * 2.52, 0.6, 1.3, 0.1, 18, [40, 48, 54])
              .box(towerX + face * 2.72, 18, towerZ + offset, 0.1, 1.3, 0.6, 18, [40, 48, 54]);
          }
        }
        mesh.box(towerX, 17.3, towerZ, 5.8, 0.35, 5.4, 2, towerStone).box(towerX, 19.8, towerZ, 6.3, 0.9, 5.9, 2, towerStone);
        for (const cornerX of [1, -1]) {
          for (const cornerZ of [1, -1]) {
            mesh.box(towerX + cornerX * 2.6, 20.7, towerZ + cornerZ * 2.4, 0.9, 0.8, 0.9, 2, towerStone);
          }
        }
        mesh
          .lathe(
            towerX,
            20.7,
            towerZ,
            [
              [2.1, 0],
              [2.1, 0.9],
              [1.75, 0.9],
              [1.75, 3.3],
            ],
            18,
            [70, 80, 84],
            {
              n: 8,
            },
          )
          .lathe(
            towerX,
            24,
            towerZ,
            [
              [2.15, 0],
              [2.15, 0.4],
              [1.1, 1.3],
              [0.2, 2],
              [0.06, 3.2],
            ],
            17,
            [176, 180, 178],
            {
              n: 8,
              hard: 1,
            },
          );
        for (let i = 0; i < 8; i++) {
          const angle = ((i + 0.5) * Math.PI) / 4;
          mesh.box(towerX + Math.sin(angle) * 1.8, 20.7, towerZ + Math.cos(angle) * 1.8, 0.24, 3.4, 0.24, 17, [176, 180, 178]);
        }
        mesh
          .lathe(
            towerX - side * 2.2,
            -3,
            towerZ + flank * 2.6,
            [
              [1.7, 0],
              [1.7, 12.6],
              [1.95, 12.6],
              [1.95, 13],
              [0.05, 16],
            ],
            2,
            towerBrick,
            {
              n: 12,
            },
          )
          .solid(towerX, towerZ, 7, 6.4);
      }
    }
  }
  {
    const monumentGranite = [160, 146, 138];
    const monumentGraniteDark = [104, 96, 92];
    const figureBronze = [74, 80, 70];
    const FULL_TURN = Math.PI * 2;
    mesh.at(341, -10698, 0);
    mesh.box(0, 0, 17, 42, 0.26, 74, 15, [168, 164, 158]).lathe(
      0,
      0,
      -47,
      [
        [19.4, 0.27],
        [0.01, 0.28],
      ],
      15,
      [140, 134, 130],
      {
        n: 48,
      },
    );
    for (let i = 0; i < 3; i++) {
      mesh.box(0, 0.14 + i * 0.2, 0, 13 - i * 1.6, 0.2, 11 - i * 1.6, 16, monumentGranite);
    }
    mesh
      .beam(0, 0.7, 0, 0, 48, 0, 2.5, 1.75, 2.15, 1.45, 16, monumentGranite)
      .box(0, 24, 0, 5.1, 0.5, 3.7, 16, monumentGraniteDark)
      .solid(0, 0, 6, 5);
    mesh
      .box(0, 0.7, 4.6, 6.4, 2, 3.4, 16, monumentGraniteDark)
      .hero(-1.1, 2.7, 4.7, 2.75, Math.PI / 2, 23, figureBronze, {
        arm2: 'up',
      })
      .hero(1.3, 2.7, 4.7, 2.75, Math.PI / 2, 23, figureBronze, {});
    const ringStart = Math.PI / 2 + 0.46;
    const ringArc = FULL_TURN - 0.92;
    mesh.lathe(
      0,
      0,
      -47,
      [
        [19.6, 0],
        [19.6, 3.6],
        [18.9, 3.9],
        [18.9, 5.4],
        [23, 5.4],
        [23, 0],
      ],
      16,
      monumentGranite,
      {
        n: 60,
        a0: ringStart,
        arc: ringArc,
        hard: 1,
      },
    );
    mesh.lathe(
      0,
      0,
      -47,
      [
        [18.84, 4.2],
        [18.84, 5.1],
      ],
      11,
      lampGold,
      {
        n: 60,
        a0: ringStart,
        arc: ringArc,
      },
    );
    for (const side of [1, -1]) {
      const angle = Math.PI / 2 + side * 0.46;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      mesh.beam(cosA * 21, 0, -47 + sinA * 21, cosA * 21, 5.6, -47 + sinA * 21, 1.9, 1.4, 1.9, 1.4, 16, monumentGranite);
    }
    for (let i = 0; i < 10; i++) {
      const angle = ringStart + ((i + 0.5) * ringArc) / 10;
      const dx = Math.cos(angle) * 18.6;
      const dz = Math.sin(angle) * 18.6;
      mesh
        .lathe(
          dx,
          2.4,
          -47 + dz,
          [
            [0.1, 0],
            [0.3, 0.5],
            [0.34, 0.6],
          ],
          23,
          figureBronze,
          {
            n: 8,
          },
        )
        .lathe(
          dx,
          3,
          -47 + dz,
          [
            [0.26, 0],
            [0.3, 0.3],
            [0.01, 1],
          ],
          19,
          [255, 150, 60],
          {
            n: 7,
          },
        );
    }
    mesh.box(0, 0.1, -47, 5, 0.9, 4, 16, monumentGraniteDark);
    for (const [figureX, figureZ, figureHeight, figureTurn] of [
      [-1.1, -0.4, 1.7, 1.2],
      [0.9, -0.6, 1.75, 1.9],
      [0, 0.9, 1.5, 1.5],
      [1.6, 0.8, 1.3, 2.4],
    ]) {
      mesh.hero(figureX, 1, -47 + figureZ, figureHeight, figureTurn, 23, figureBronze, {});
    }
    let groupIndex = 0;
    for (const side of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const z = 12 + i * 10.5;
        const figureCount = groupIndex < 2 || groupIndex > 5 ? 4 : 3;
        mesh
          .box(side * 15.5, 0.14, z, 3, 1.5, figureCount * 1.9 + 0.8, 16, monumentGraniteDark)
          .solid(side * 15.5, z, 3, figureCount * 1.9 + 0.8);
        for (let j = 0; j < figureCount && groupIndex * 0 + j < figureCount; j++) {
          mesh.hero(
            side * 15.5,
            1.64,
            z + (j - (figureCount - 1) / 2) * 1.9,
            1.95,
            side > 0 ? Math.PI : 0,
            23,
            figureBronze,
            j % 3 == 1
              ? {
                  arm2: 'up',
                }
              : {},
          );
        }
        groupIndex++;
      }
    }
    for (let i = 0; i < 28; i++) {
      const angle = ringStart + ((i + 0.5) * ringArc) / 28;
      mesh.solid(Math.cos(angle) * 21, -47 + Math.sin(angle) * 21, 3.6, 3.6);
    }
  }
  {
    mesh.at(459, 3417, 20);
    const glassTeal = [176, 206, 206];
    const frameWhite = [234, 238, 236];
    const sides = 10;
    mesh
      .lathe(
        0,
        0,
        0,
        [
          [19, 0],
          [19, 0.9],
        ],
        2,
        pedestalGranite,
        {
          n: sides,
        },
      )
      .lathe(
        0,
        0.9,
        0,
        [
          [18.8, 0],
          [18.8, 9.6],
        ],
        18,
        glassTeal,
        {
          n: sides,
          al: 240,
        },
      )
      .lathe(
        0,
        10.5,
        0,
        [
          [18.8, 0],
          [7.5, 6.6],
        ],
        18,
        glassTeal,
        {
          n: sides,
          al: 240,
        },
      )
      .lathe(
        0,
        17.1,
        0,
        [
          [7.5, 0],
          [7.5, 2.6],
        ],
        18,
        glassTeal,
        {
          n: sides,
          al: 240,
        },
      )
      .lathe(
        0,
        19.7,
        0,
        [
          [7.8, 0],
          [0.3, 3.6],
        ],
        18,
        glassTeal,
        {
          n: sides,
          al: 240,
        },
      )
      .lathe(
        0,
        10.2,
        0,
        [
          [19, 0],
          [19.2, 0.2],
          [19.1, 0.5],
        ],
        17,
        frameWhite,
        {
          n: sides,
        },
      )
      .lathe(
        0,
        19.4,
        0,
        [
          [7.7, 0],
          [7.9, 0.4],
        ],
        17,
        frameWhite,
        {
          n: sides,
        },
      );
    for (let i = 0; i < sides * 4; i++) {
      const angle = (i / 40) * Math.PI * 2;
      const polygonReach = i % 4 ? Math.cos(Math.PI / sides) / Math.cos((((i % 4) / 4 - 0.5) * 2 * Math.PI) / sides) : 1;
      const cosA = Math.cos(angle) * polygonReach;
      const sinA = Math.sin(angle) * polygonReach;
      const ribSize = i % 4 ? 0.09 : 0.2;
      mesh
        .bar(cosA * 18.9, 0.9, sinA * 18.9, cosA * 18.9, 10.5, sinA * 18.9, ribSize, 17, frameWhite)
        .bar(cosA * 18.9, 10.6, sinA * 18.9, cosA * 7.6, 17.2, sinA * 7.6, ribSize, 17, frameWhite)
        .bar(cosA * 7.6, 17.1, sinA * 7.6, cosA * 7.6, 19.7, sinA * 7.6, ribSize, 17, frameWhite);
      if (!(i % 4)) {
        mesh.bar(cosA * 7.8, 19.8, sinA * 7.8, 0, 23.3, 0, 0.14, 17, frameWhite);
      }
    }
    mesh.round(0, 0, 19);
  }
  {
    const parkedPlanes = [
      [-2712, -15634, -17],
      [-2790, -15644, 5],
      [-2779, -15579, -42],
      [-2820, -15682, 42],
      [-2762, -15535, 101],
      [-2826, -15755, -32],
      [-2748, -15490, 105],
      [-2852, -15577, -88],
      [-2833, -15524, -100],
      [-2878, -15672, -93],
      [-2840, -15801, 102],
      [-2748, -15427, -5],
      [-2806, -15427, -94],
      [-2897, -15716, 179],
      [-2882, -15836, 106],
      [-2916, -15761, 157],
      [-2921, -15553, 161],
      [-2863, -15886, 104],
      [-2902, -15491, 162],
      [-2949, -15648, 164],
      [-2977, -15541, -3],
      [-2964, -15699, 163],
    ];
    const liveries = [
      [196, 40, 44],
      [30, 64, 140],
      [36, 132, 86],
      [232, 120, 30],
      [40, 120, 190],
    ];
    parkedPlanes.forEach(([x, y, turn], i) => mesh.at(x, y, turn).plane(liveries[(i * 7) % 5]));
    for (const [x1, y1, x2, y2] of airportRunways) {
      const runwayLength = vectorLength(x2 - x1, y2 - y1);
      mesh.at((x1 + x2) / 2, (y1 + y2) / 2, (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
      for (let x = -runwayLength / 2 + 130; x < runwayLength / 2 - 130; x += 60) {
        mesh.box(x, 0.02, 0, 30, 0.24, 0.9, 15, plasterWhite);
      }
      for (const end of [1, -1]) {
        for (let i = 0; i < 12; i++) {
          mesh.box(end * (runwayLength / 2 - 22), 0.02, (i - 5.5) * 4.4 + (i > 5 ? 1 : -1), 30, 0.24, 1.9, 15, plasterWhite);
        }
        for (const side of [1, -1]) {
          mesh.box(end * (runwayLength / 2 - 400), 0.02, side * 9, 55, 0.24, 7, 15, plasterWhite);
        }
        for (let i = 0; i < 11; i++) {
          mesh.box((end * runwayLength) / 2, 0, (i - 5) * 5.6, 0.4, 0.5, 0.4, 19, [80, 255, 120]);
        }
      }
      for (let x = -runwayLength / 2; x <= runwayLength / 2; x += 60) {
        for (const side of [1, -1]) {
          mesh.box(x, 0, side * 30.5, 0.4, 0.5, 0.4, 19, [255, 236, 190]);
        }
      }
    }
  }
  {
    mesh.at(1415, -7782, 0);
    const roofWhite = [214, 220, 226];
    mesh
      .lathe(
        0,
        0,
        0,
        [
          [139, 0],
          [139, 6.6],
        ],
        18,
        [70, 88, 104],
        {
          al: 240,
          n: 120,
          uv: 'turn',
          ku: 200,
          kv: 2,
        },
      )
      .lathe(
        0,
        6.4,
        0,
        [
          [139, 0],
          [141, 0.3],
          [141, 1.6],
          [139.4, 1.8],
          [80, 2],
        ],
        2,
        [190, 190, 186],
        {
          n: 120,
        },
      )
      .lathe(
        0,
        8,
        0,
        [
          [88, 0],
          [98, 27],
        ],
        18,
        [74, 104, 134],
        {
          al: 240,
          n: 120,
          uv: 'turn',
          ku: 160,
          kv: 7,
        },
      )
      .lathe(
        0,
        35,
        0,
        [
          [98, 0],
          [101, 1.2],
          [102.5, 4],
          [100, 7.4],
          [90, 11],
          [70, 15.2],
          [45, 18],
          [20, 19.3],
          [0.01, 19.6],
        ],
        17,
        roofWhite,
        {
          n: 96,
        },
      );
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2;
      const topAngle = angle + 0.0524 * 2;
      mesh.bar(
        Math.cos(angle) * 88.3,
        8,
        Math.sin(angle) * 88.3,
        Math.cos(topAngle) * 99,
        35.6,
        Math.sin(topAngle) * 99,
        0.42,
        17,
        roofWhite,
      );
    }
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      mesh.bar(
        Math.cos(angle) * 139.6,
        0,
        Math.sin(angle) * 139.6,
        Math.cos(angle) * 139.6,
        7,
        Math.sin(angle) * 139.6,
        0.4,
        2,
        [200, 200, 196],
      );
    }
    mesh.lathe(
      0,
      33,
      0,
      [
        [97.6, 0],
        [98.3, 1.8],
      ],
      19,
      [60, 120, 255],
      {
        n: 96,
      },
    );
    mesh.lathe(
      0,
      47.2,
      0,
      [
        [84.6, 0],
        [85.2, 0.5],
        [82.8, 0.9],
      ],
      17,
      [60, 96, 160],
      {
        n: 96,
      },
    );
    mesh.round(0, 0, 139.5);
  }
  {
    mesh.at(-5311.9, 3780.6, 0);
    const roofSilver = [196, 203, 209];
    mesh
      .lathe(
        0,
        0,
        0,
        [
          [172, 0],
          [159, 7],
        ],
        9,
        [66, 80, 42],
        {
          n: 96,
        },
      )
      .lathe(
        0,
        0,
        0,
        [
          [159, 7],
          [158.6, 7.35],
          [124, 7.4],
        ],
        2,
        [176, 174, 168],
        {
          n: 96,
        },
      )
      .lathe(
        0,
        7,
        0,
        [
          [125, 0],
          [125, 15],
        ],
        18,
        [70, 92, 110],
        {
          al: 240,
          n: 96,
          uv: 'turn',
          ku: 144,
          kv: 3,
        },
      )
      .lathe(
        0,
        19,
        0,
        [
          [126, 0],
          [131, 2],
          [138, 8],
          [145, 17],
          [149, 25],
        ],
        43,
        [166, 172, 178],
        {
          n: 96,
          uv: 'turn',
          ku: 144,
          kv: 9,
        },
      )
      .lathe(
        0,
        44,
        0,
        [
          [149, 0],
          [153.5, 0.6],
          [154, 2],
          [151, 3],
        ],
        43,
        [84, 90, 98],
        {
          n: 96,
          uv: 'turn',
          ku: 96,
          kv: 1,
        },
      )
      .lathe(
        0,
        47,
        0,
        [
          [151, 0],
          [130, 4.6],
          [112, 8.5],
          [96, 10.4],
          [94, 11],
        ],
        43,
        roofSilver,
        {
          n: 96,
          uv: 'turn',
          ku: 144,
          kv: 8,
        },
      )
      .lathe(
        0,
        57.6,
        0,
        [
          [94, 0],
          [60, 3.2],
          [30, 4.6],
          [0.01, 5],
        ],
        43,
        [214, 220, 226],
        {
          n: 72,
          uv: 'turn',
          ku: 72,
          kv: 9,
        },
      );
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      mesh.bar(cosA * 134, 7, sinA * 134, cosA * 136, 25, sinA * 136, 0.8, 17, [226, 230, 233]);
      for (const offset of [-0.022, 0.022]) {
        mesh.bar(
          Math.cos(angle + offset) * 144.4,
          34.4,
          Math.sin(angle + offset) * 144.4,
          Math.cos(angle + offset) * 145.6,
          36.6,
          Math.sin(angle + offset) * 145.6,
          0.9,
          17,
          [40, 46, 54],
        );
      }
    }
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) / 8) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const mastTop = [cosA * 131, 110, sinA * 131];
      mesh.bar(cosA * 112, 54, sinA * 112, ...mastTop, 2.1, 17, [236, 238, 240], 0.7);
      for (const [stayRadius, stayY, stayAngle] of [
        [46, 61.5, -0.16],
        [46, 61.5, 0.16],
        [70, 60.2, 0],
      ]) {
        mesh.bar(
          ...mastTop,
          Math.cos(angle + stayAngle) * stayRadius,
          stayY,
          Math.sin(angle + stayAngle) * stayRadius,
          0.22,
          17,
          [214, 218, 222],
        );
      }
      for (const spread of [-0.12, 0.12]) {
        mesh.bar(...mastTop, Math.cos(angle + spread) * 149, 47.5, Math.sin(angle + spread) * 149, 0.22, 17, [214, 218, 222]);
      }
      mesh.ball(...mastTop, 1, 1, 1, 19, [255, 80, 60]);
    }
    if (mesh.round) {
      mesh.round(0, 0, 125);
    }
    addFootballPitch(-5334.5, 3572, 84.1, 135, 82);
  }
  {
    const mosqueTile = [58, 150, 170];
    const mosqueTileLight = [96, 186, 196];
    const mosqueStone = [150, 146, 138];
    const addDomeRibs = (x, y, z, profile, ribCount, ribRadius, color) => {
      for (let i = 0; i < ribCount; i++) {
        const angle = (i / ribCount) * Math.PI * 2;
        mesh.tube(
          profile.map(([radius, height]) => [
            x + Math.cos(angle) * radius,
            y + height,
            z + Math.sin(angle) * radius,
            ribRadius * (0.25 + (0.75 * radius) / profile[1][0]),
            ribRadius * (0.25 + (0.75 * radius) / profile[1][0]),
          ]),
          15,
          color,
          {
            n: 6,
            sub: 1,
            open: 1,
          },
        );
      }
    };
    mesh.at(455.1, 1792.3, 17);
    mesh
      .lathe(
        0,
        16,
        0,
        [
          [8.5, 0],
          [8.5, 9.6],
        ],
        21,
        mosqueTile,
        {
          n: 40,
          uv: 'turn',
          ku: 14,
          kv: 3,
        },
      )
      .lathe(
        0,
        25.6,
        0,
        [
          [8.9, 0],
          [8.9, 0.9],
          [8.2, 1],
        ],
        15,
        mosqueTileLight,
        {
          n: 40,
        },
      );
    const mainDomeProfile = [
      [8.1, 0],
      [8.7, 1.6],
      [8.6, 3.4],
      [7.7, 6],
      [5.9, 8.7],
      [3.6, 10.9],
      [1.5, 12.4],
      [0.15, 13.1],
    ];
    mesh.lathe(0, 26.6, 0, mainDomeProfile, 15, mosqueTile, {
      n: 40,
    });
    addDomeRibs(0, 26.6, 0, mainDomeProfile, 36, 0.52, mosqueTileLight);
    mesh.lathe(
      0,
      39.6,
      0,
      [
        [0.25, 0],
        [0.12, 2.4],
        [0.4, 2.8],
        [0.05, 3.4],
      ],
      11,
      lampGold,
      {
        n: 8,
      },
    );
    {
      const wallGranite = [158, 154, 148];
      const corniceGranite = [134, 130, 124];
      mesh.at(453.1, 1798.8, 17);
      mesh
        .box(0.5, 0, 3.8, 32, 17, 39, 2, wallGranite)
        .box(0.5, 0, 3.8, 32.8, 1.4, 39.8, 2, corniceGranite)
        .box(0.5, 15.2, 3.8, 32.3, 1.1, 39.3, 21, mosqueTile)
        .box(0.5, 16.6, 3.8, 33.2, 0.8, 40.2, 2, corniceGranite)
        .box(-17, 0, -12.5, 4, 13.5, 12, 2, wallGranite)
        .box(-17, 13.5, -12.5, 4.6, 0.5, 12.6, 2, corniceGranite)
        .solid(0.5, 3.8, 32, 39)
        .solid(-17, -12.5, 4, 12);
      const addArchedWindow = (x, y, z, windowWidth, windowHeight, isSideFace) => {
        const glassSize = isSideFace ? [0.24, windowHeight, windowWidth] : [windowWidth, windowHeight, 0.24];
        const frameSize = isSideFace ? [0.16, windowHeight + 0.5, windowWidth + 0.7] : [windowWidth + 0.7, windowHeight + 0.5, 0.16];
        mesh.box(x, y - 0.3, z, ...frameSize, 2, [158, 152, 144]).box(x, y, z, ...glassSize, 18, [34, 42, 50]);
        mesh.ped(x, y + windowHeight, z, windowWidth + 0.7, windowWidth * 0.95, 0.2, 18, [34, 42, 50], isSideFace ? Math.PI / 2 : 0);
      };
      for (const [y, windowHeight, windowWidth] of [
        [2, 2.6, 1.1],
        [6.6, 3, 1.1],
        [11.2, 2.4, 0.9],
      ]) {
        for (let i = 0; i < 8; i++) {
          for (const x of [-15.5, 16.5]) {
            const z = -13 + i * 4.7;
            if (!(x < 0 && z < -5 && z > -20)) {
              addArchedWindow(x, y, z, windowWidth, windowHeight, 1);
            }
          }
        }
        for (let i = 0; i < 6; i++) {
          addArchedWindow(-11.5 + i * 4.8, y, 23.3, windowWidth, windowHeight, 0);
        }
        for (let i = 0; i < 3; i++) {
          addArchedWindow(-19, y * 0.86, -16.2 + i * 3.7, windowWidth, windowHeight * 0.85, 1);
        }
      }
    }
    mesh.at(448.4, 1816.7, 15.7);
    mesh
      .arch(0, 0, -2.2, 13.6, 22.6, 3, 7.6, 17.6, 15, mosqueStone, {
        in: mosqueTile,
      })
      .box(0, 0, -0.5, 8, 18, 0.4, 21, mosqueTile)
      .box(0, 22.6, -2.2, 14.4, 0.8, 3.8, 15, [172, 168, 158]);
    for (const side of [1, -1]) {
      mesh.box(side * 5.2, 1.6, -3.75, 1.3, 19.6, 0.12, 21, mosqueTile);
    }
    mesh.box(0, 18.6, -3.75, 9, 2.6, 0.12, 21, mosqueTile);
  }
  buildAlexandrinskyTheatre(mesh);
  {
    const theatreYellow = [224, 178, 96];
    addChariot(1136.5, -808.5, 76.6, 40.6, 24.55, 4, 1.75, {
      fan: 1,
    });
    mesh.at(1136.5, -808.5, 76.6);
    for (const side of [1, -1]) {
      mesh.box(0, 0, side * 29.4, 36, 6.6, 4.4, 15, theatreYellow).box(0, 6.6, side * 29.4, 37, 0.5, 5, 15, plasterWhite);
      for (let i = 0; i < 8; i++) {
        addColumnShaft(mesh, -15.4 + i * 4.4, 7.1, side * 30.6, 0.72, 11.4, 15, plasterWhite, {
          fl: 1,
        });
      }
      mesh.box(0, 18.5, side * 29.6, 36, 1.8, 4.8, 15, plasterWhite).ped(0, 20.3, side * 29.4, 37, 5.4, 4.6, 15, theatreYellow);
      mesh.solid(0, side * 29.4, 36, 4.4);
    }
    for (const turn of [0, 180]) {
      mesh.at(1136.5, -808.5, 76.6 + turn);
      addWallSlab(mesh, 0, 0, 36.3, 0.9, 31.5, 31.85, [150, 142, 134], 2);
      for (let i = 0; i < 7; i++) {
        addWindow(mesh, -13.2 + i * 4.4, 1.5, 1.9, 3.5, 31.6, {
          r: 0.95,
          k: plasterWhite,
          uv: [3, 5],
          f: 0.32,
          n: 8,
        });
      }
      for (let i = 0; i < 42; i++) {
        addWallSlab(mesh, (i - 20.5) * 0.86, 19.85, 0.42, 0.36, 31.9, 32.3, plasterWhite);
      }
      addMedallion(mesh, 0, 22.6, 31.7, 1.25, 1.25, plasterWhite, 0.14, 24);
      {
        const wreath = [];
        for (let i = 0; i <= 28; i++) {
          const angle = (i / 28) * Math.PI * 2;
          wreath.push([Math.cos(angle) * 1.3, 22.6 + Math.sin(angle) * 1.3, 31.74, i & 1 ? 0.15 : 0.11]);
        }
        mesh.tube(wreath, 15, plasterWhite, {
          n: 6,
          sub: 1,
        });
      }
      for (const side of [1, -1]) {
        mesh
          .tube(
            [
              [side * 0.12, 21.95, 31.82, 0.07],
              [side * 0.5, 22.2, 31.8, 0.08],
              [side * 0.36, 22.7, 31.8, 0.07],
              [side * 0.55, 23.2, 31.78, 0.06],
              [side * 0.42, 23.32, 31.78, 0.04],
            ],
            15,
            lampGold,
            {
              n: 7,
              sub: 2,
            },
          )
          .tube(
            [
              [side * 1.35, 22.1, 31.74, 0.1],
              [side * 2.4, 21.55, 31.76, 0.17],
              [side * 3.7, 21.35, 31.76, 0.19],
              [side * 5, 21.6, 31.74, 0.13],
              [side * 5.9, 22, 31.72, 0.05],
            ],
            15,
            plasterWhite,
            {
              n: 7,
              sub: 2,
            },
          );
      }
      mesh.bar(-0.45, 22.95, 31.8, 0.45, 22.95, 31.8, 0.05, 15, lampGold);
      for (const stringX of [-0.15, 0, 0.15]) {
        mesh.bar(stringX, 22, 31.83, stringX, 22.95, 31.82, 0.02, 15, lampGold);
      }
    }
  }
  buildCatherineMonument(mesh, monumentBronze, lampGold);
  {
    mesh.at(-946.85, -3524.8, 177.2);
    const stationCream = [232, 214, 166];
    const stationRoof = [96, 108, 104];
    const stationGlass = [52, 60, 70];
    const towerSides = [
      [-1, 21.4],
      [1, -21.4],
    ];
    for (const [sign, towerX] of towerSides) {
      mesh
        .box(towerX, 8.6, -13, 13.4, 6.4, 27, 15, stationCream)
        .box(towerX, 8.2, -13, 14, 0.6, 27.6, 15, plasterWhite)
        .box(towerX, 15, -13, 14.4, 0.9, 28, 15, plasterWhite)
        .lathe(
          towerX,
          15.9,
          -13,
          [
            [1, 0],
            [0.62, 3],
          ],
          3,
          stationRoof,
          {
            n: 4,
            flat: 1,
            a0: Math.PI / 4,
            sx: 9.6,
            sz: 18.8,
          },
        )
        .box(towerX, 18.8, -13, 8.4, 0.15, 16.4, 3, stationRoof);
      for (const offset of [-4, 0, 4]) {
        mesh
          .box(towerX + offset, 10, 0.6, 1.7, 3.8, 0.2, 18, stationGlass)
          .box(towerX + offset, 9.6, 0.7, 2.3, 0.3, 0.3, 15, plasterWhite)
          .box(towerX + offset, 14, 0.7, 2.3, 0.35, 0.3, 15, plasterWhite);
      }
      for (let i = 0; i < 5; i++) {
        mesh
          .box(towerX - sign * 0 + 6.8, 10, -23 + i * 5, 0.2, 3.8, 1.6, 18, stationGlass)
          .box(towerX - 6.8, 10, -23 + i * 5, 0.2, 3.8, 1.6, 18, stationGlass);
      }
    }
    mesh
      .arch(0, 0, -1.2, 29.6, 18.4, 2.6, 24, 16, 15, stationCream)
      .box(0, 18.4, -1.2, 30.4, 0.7, 3.4, 15, plasterWhite)
      .box(0, 19.1, -1.2, 20, 1.7, 2.4, 15, stationCream)
      .box(0, 20.8, -1.2, 21, 0.6, 3.2, 15, plasterWhite)
      .box(0, 21.4, -1.2, 9, 1.4, 2.2, 15, stationCream)
      .box(0, 22.8, -1.2, 9.8, 0.5, 3, 15, plasterWhite);
    for (const side of [1, -1]) {
      mesh.box(side * 13.4, 0, 0.3, 2.2, 18.4, 0.7, 15, plasterWhite);
    }
    for (let i = 0; i < 24; i++) {
      const x = -11.5 + i;
      const vaultHeight = 4 + Math.sqrt(Math.max(0, 144 - x * x));
      mesh.box(x, 0, -1.7, 1.02, vaultHeight - 0.05, 0.12, 18, [74, 92, 108]);
    }
    for (let i = 1; i < 12; i++) {
      const angle = (i / 12) * Math.PI;
      mesh.bar(
        Math.cos(angle) * 3.4,
        4 + Math.sin(angle) * 3.4,
        -1.45,
        Math.cos(angle) * 12,
        4 + Math.sin(angle) * 12,
        -1.45,
        0.11,
        15,
        plasterWhite,
      );
    }
    for (const radius of [3.4, 7.6, 11.9]) {
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI;
        const nextAngle = ((i + 1) / 24) * Math.PI;
        mesh.bar(
          Math.cos(angle) * radius,
          4 + Math.sin(angle) * radius,
          -1.45,
          Math.cos(nextAngle) * radius,
          4 + Math.sin(nextAngle) * radius,
          -1.45,
          0.12,
          15,
          plasterWhite,
        );
      }
    }
    mesh.box(0, 3.8, -1.3, 24, 0.6, 0.5, 15, plasterWhite);
    for (let i = -3; i <= 3; i++) {
      mesh.box(i * 3.4, 0, -1.4, 0.35, 4, 0.4, 15, plasterWhite);
    }
    for (let i = -4; i <= 4; i++) {
      const halfChord = Math.sqrt(1 - (i / 4.6) ** 2) * 1.5;
      mesh.box(0, 8.2 + i * 0.33, -1.25, halfChord * 2, 0.34, 0.14, 19, [240, 234, 214]);
    }
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * 6.2832;
      const nextAngle = ((i + 1) / 20) * 6.2832;
      mesh.bar(
        Math.cos(angle) * 1.6,
        8.35 + Math.sin(angle) * 1.6,
        -1.12,
        Math.cos(nextAngle) * 1.6,
        8.35 + Math.sin(nextAngle) * 1.6,
        -1.12,
        0.13,
        23,
        [60, 58, 54],
      );
    }
    mesh.bar(0, 8.35, -1.1, -0.6, 9, -1.1, 0.09, 17, [30, 30, 32]).bar(0, 8.35, -1.1, 0.8, 9.2, -1.1, 0.06, 17, [30, 30, 32]);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI;
      const nextAngle = ((i + 1) / 16) * Math.PI;
      const from = [Math.cos(angle) * 14, 8.6 + Math.sin(angle) * 8.4];
      const to = [Math.cos(nextAngle) * 14, 8.6 + Math.sin(nextAngle) * 8.4];
      const midAngle = (angle + nextAngle) / 2;
      const vaultVertex = (spot, z) =>
        mesh.v(
          spot[0],
          spot[1],
          z,
          Math.cos(midAngle),
          Math.sin(midAngle),
          0,
          i > 3 && i < 12 ? 18 : 3,
          i > 3 && i < 12 ? [92, 112, 124] : stationRoof,
          spot == from ? 0 : 1,
          z,
        );
      mesh.q(vaultVertex(from, -2.4), vaultVertex(from, -26), vaultVertex(to, -26), vaultVertex(to, -2.4));
      mesh.q(vaultVertex(to, -2.4), vaultVertex(to, -26), vaultVertex(from, -26), vaultVertex(from, -2.4));
    }
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 16; j++) {
        const angle = (j / 16) * Math.PI;
        const nextAngle = ((j + 1) / 16) * Math.PI;
        const z = -2.6 - i * 4.6;
        mesh.bar(
          Math.cos(angle) * 14.05,
          8.6 + Math.sin(angle) * 8.45,
          z,
          Math.cos(nextAngle) * 14.05,
          8.6 + Math.sin(nextAngle) * 8.45,
          z,
          0.13,
          15,
          plasterWhite,
        );
      }
    }
    mesh.solid(0, -1.2, 29.6, 2.6);
  }
  {
    mesh.at(-1414.6, -190.2, 30.3);
    const academyOchre = [232, 216, 178];
    mesh.box(0, 6.4, 4.6, 20.6, 0.9, 3.6, 15, plasterWhite);
    for (let i = 0; i < 4; i++) {
      mesh.box(-8.7 + i * 5.8, 0, 5, 2.1, 6.4, 2.6, 2, [176, 168, 156]);
    }
    for (let i = 0; i < 4; i++) {
      addColumnShaft(mesh, -8.7 + i * 5.8, 7.3, 5, 0.78, 11.6, 15, [238, 232, 216], {
        fl: 1,
      });
    }
    for (let i = 0; i < 26; i++) {
      mesh.box((i - 12.5) * 0.8, 20.75, 6.35, 0.4, 0.35, 0.3, 15, plasterWhite);
    }
    mesh
      .box(0, 18.9, 2.6, 21, 2.2, 7.4, 15, academyOchre)
      .box(0, 21.1, 2.6, 22.4, 0.7, 8.6, 15, plasterWhite)
      .ped(0, 21.8, 2.6, 22, 4.6, 8.4, 15, academyOchre);
    mesh
      .box(0, 19, -9, 18, 4.4, 16, 15, academyOchre)
      .box(0, 23.4, -9, 19, 0.7, 17, 15, plasterWhite)
      .lathe(
        0,
        24.1,
        -9,
        [
          [8.2, 0],
          [8.2, 2.2],
          [8.7, 2.4],
          [8.7, 3],
        ],
        15,
        academyOchre,
        {
          n: 32,
        },
      )
      .dome(0, 27.1, -9, 8.2, 5.2, 3, [104, 146, 126])
      .box(0, 31.8, -9, 3.4, 1.6, 3.4, 2, [150, 142, 132])
      .man(0, 33.4, -9, 4, 23, [70, 88, 78], {
        arm: 1,
      });
    for (const side of [1, -1]) {
      mesh
        .lathe(
          side * 14.5,
          0,
          1.2,
          [
            [1, 0],
            [1, 1.4],
            [0.7, 1.5],
          ],
          2,
          [150, 142, 132],
          {
            n: 14,
          },
        )
        .man(side * 14.5, 1.5, 1.2, 2.6, 15, plasterWhite);
    }
    mesh.solid(0, 5, 20, 2.6);
  }
  buildMariinskyTheatre(mesh);
  buildGostinyDvor(mesh);
  for (const [x, y, turn, wallColor] of [[727.2, -2104.4, 217, [232, 220, 192]]]) {
    mesh.at(x, y, turn).box(0, 0, 0.1, 11.4, 4.6, 0.3, 15, wallColor).box(0, 4.2, 1.4, 12, 0.22, 2.8, 17, [52, 58, 56]);
    for (const doorX of [-3.4, 0, 3.4]) {
      mesh
        .box(doorX, 0.15, 0.2, 2.2, 3.4, 0.3, 15, [92, 62, 42])
        .box(doorX, 0.6, 0.3, 1.5, 2.6, 0.16, 18, [50, 56, 62])
        .bar(doorX * 1.6, 4.4, 2.6, doorX * 1.6, 6.4, 0.1, 0.04, 17, [40, 44, 44]);
    }
  }
  buildVitebskyStation(mesh);
  {
    mesh.at(2046.4, 443.1, 178.3);
    const cathedralCream = [226, 214, 184];
    const domeGreen = [74, 94, 88];
    mesh
      .box(0, 0, 0, 43, 1, 33, 2, pedestalGranite)
      .box(0, 1, 0, 36, 15, 18, 15, cathedralCream)
      .box(-2, 1, 0, 20, 15, 31, 15, cathedralCream)
      .box(0, 16, 0, 37.2, 1.1, 19.2, 15, plasterWhite)
      .box(-2, 16, 0, 21.2, 1.1, 32.2, 15, plasterWhite)
      .box(-2, 17.1, 0, 24, 1.4, 20, 15, cathedralCream);
    for (let i = 0; i < 4; i++) {
      addColumnShaft(mesh, 20.4, 1, -6.6 + i * 4.4, 0.8, 12.4, 15, plasterWhite, {
        fl: 1,
      });
    }
    for (let i = 0; i < 22; i++) {
      mesh.box(21.72, 14.75, (i - 10.5) * 0.82, 0.3, 0.4, 0.42, 15, plasterWhite);
    }
    mesh.at(2046.4, 443.1, 268.3);
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const rayLength = i & 1 ? 1.15 : 1.5;
      const sinA = Math.sin(angle);
      mesh.bar(
        Math.cos(angle) * 0.62,
        16.85 + sinA * 0.62,
        21.64,
        Math.cos(angle) * rayLength * (1 + 0.5 * Math.abs(Math.cos(angle))),
        16.85 + sinA * rayLength * 0.85,
        21.62,
        0.045,
        11,
        lampGold,
      );
    }
    mesh.I.push(
      ...[
        [-0.62, 16.42],
        [0.62, 16.42],
        [0, 17.5],
      ].map(([x, y]) => mesh.v(x, y, 21.7, 0, 0, 1, 11, lampGold, x, y)),
    );
    addMedallion(mesh, 0, 16.76, 21.72, 0.22, 0.13, plasterWhite, 0.08, 10);
    mesh.at(2046.4, 443.1, 178.3);
    mesh.box(18.05, 1, 0, 0.3, 7.2, 3.3, 15, plasterWhite).box(18.2, 1, 0, 0.2, 6.4, 2.3, 15, [92, 62, 42]);
    for (const z of [-6.8, 6.8]) {
      mesh.box(18.05, 3.4, z, 0.25, 6, 2.6, 15, plasterWhite).box(18.18, 3.8, z, 0.2, 5.2, 1.8, 18, [52, 58, 68]);
    }
    for (const z of [-6.8, 0, 6.8]) {
      mesh.box(18.05, 10.8, z, 0.25, 2.7, 2.7, 15, plasterWhite).box(18.18, 11.2, z, 0.2, 1.9, 1.9, 18, [52, 58, 68]);
    }
    for (const z of [-12.4, 12.4]) {
      mesh
        .box(8.05, 3.4, z, 0.25, 6, 2.8, 15, plasterWhite)
        .box(8.18, 3.8, z, 0.2, 5.2, 2, 18, [52, 58, 68])
        .box(8.05, 10.8, z, 0.25, 2.7, 2.8, 15, plasterWhite)
        .box(8.18, 11.2, z, 0.2, 1.9, 2, 18, [52, 58, 68]);
    }
    for (const z of [-8.7, 8.7]) {
      mesh.box(17.9, 1, z, 0.8, 15, 0.9, 15, plasterWhite);
    }
    for (const z of [-15.2, -9.6, 9.6, 15.2]) {
      mesh.box(8, 1, z, 0.7, 15, 0.8, 15, plasterWhite);
    }
    mesh.box(19.6, 13.4, 0, 4, 1.8, 18, 15, plasterWhite).ped(19.6, 15.2, 0, 18.4, 4.2, 4, 15, cathedralCream, Math.PI / 2);
    addWindowRow(18.06, 4.4, -6.6, 0, 4.4, 4, 1.8, 4.6);
    for (const side of [1, -1]) {
      addWindowRow(-8.4, 3.4, side * 15.55, 4.2, 0, 4, 1.8, 4.4, {
        ped: 1,
      });
      addWindowRow(-8.4, 10.6, side * 15.55, 4.2, 0, 4, 1.6, 2.6);
      addWindowRow(10.6, 3.4, side * 9.05, 3.6, 0, 2, 1.6, 4.4, {
        ped: 1,
      });
    }
    const addDomedDrum = (x, z, radius, drumHeight, windowCount) => {
      mesh.lathe(
        x,
        17,
        z,
        [
          [radius, 0],
          [radius, drumHeight],
          [radius * 1.12, drumHeight + 0.3],
          [radius * 1.12, drumHeight + 0.9],
        ],
        15,
        cathedralCream,
        {
          n: 28,
        },
      );
      for (let i = 0; i < windowCount; i++) {
        const angle = ((i + 0.5) / windowCount) * Math.PI * 2;
        mesh
          .bar(
            x + Math.cos(angle) * (radius + 0.02),
            19,
            z + Math.sin(angle) * (radius + 0.02),
            x + Math.cos(angle) * (radius + 0.02),
            17 + drumHeight - 1.2,
            z + Math.sin(angle) * (radius + 0.02),
            radius * 0.13,
            18,
            [40, 46, 54],
          )
          .bar(
            x + Math.cos(angle + Math.PI / windowCount) * (radius + 0.12),
            17,
            z + Math.sin(angle + Math.PI / windowCount) * (radius + 0.12),
            x + Math.cos(angle + Math.PI / windowCount) * (radius + 0.12),
            17 + drumHeight,
            z + Math.sin(angle + Math.PI / windowCount) * (radius + 0.12),
            radius * 0.07,
            15,
            plasterWhite,
          );
      }
      mesh
        .dome(x, 17.9 + drumHeight, z, radius * 1.06, radius * 1.05, 3, domeGreen)
        .lathe(
          x,
          17.6 + drumHeight + radius * 1.02,
          z,
          [
            [radius * 0.24, 0],
            [radius * 0.22, radius * 0.36],
            [radius * 0.3, radius * 0.42],
          ],
          15,
          cathedralCream,
          {
            n: 12,
          },
        )
        .onion(x, 17.5 + drumHeight + radius * 1.42, z, radius * 0.24, radius * 0.62, 11, lampGold);
    };
    addDomedDrum(-2, 0, 6, 9.5, 12);
    for (const sideX of [1, -1]) {
      for (const sideZ of [1, -1]) {
        addDomedDrum(-2 + sideX * 8.2, sideZ * 8.2, 2.7, 6.4, 8);
      }
    }
    mesh.solid(0, 0, 36, 18).solid(-2, 0, 20, 31).solid(20.4, 0, 2, 16);
    for (let i = 0; i < 34; i++) {
      const angle = (i / 34) * Math.PI * 2;
      const x = Math.cos(angle) * 36;
      const z = Math.sin(angle) * 31;
      const cannonColor = [48, 58, 52];
      if (Math.abs(z) < 3) {
        continue;
      }
      mesh.box(x, 0, z, 1.6, 0.5, 1.6, 2, pedestalGranite);
      for (const offset of [-0.42, 0, 0.42]) {
        mesh.lathe(
          x + offset * Math.sin(angle),
          0.5,
          z - offset * Math.cos(angle),
          [
            [0.2, 0],
            [0.17, 1.6],
            [0.2, 1.65],
            [0.2, 1.8],
            [0.1, 1.8],
          ],
          23,
          cannonColor,
          {
            n: 8,
          },
        );
      }
      const nextAngle = ((i + 1) / 34) * Math.PI * 2;
      for (const chainY of [1.1, 1.7]) {
        mesh
          .bar(
            x,
            chainY,
            z,
            Math.cos((angle + nextAngle) / 2) * 36,
            chainY - 0.42,
            Math.sin((angle + nextAngle) / 2) * 31,
            0.05,
            23,
            cannonColor,
          )
          .bar(
            Math.cos((angle + nextAngle) / 2) * 36,
            chainY - 0.42,
            Math.sin((angle + nextAngle) / 2) * 31,
            Math.cos(nextAngle) * 36,
            chainY,
            Math.sin(nextAngle) * 31,
            0.05,
            23,
            cannonColor,
          );
      }
    }
  }
  addStockExchange(mesh);
  const letterStrokes = {
    Г: [
      [0, 0, 0, 3],
      [0, 3, 1.7, 3],
    ],
    О: [
      [0, 0.4, 0, 2.6],
      [0, 2.6, 0.5, 3],
      [0.5, 3, 1.4, 3],
      [1.4, 3, 1.9, 2.6],
      [1.9, 2.6, 1.9, 0.4],
      [1.9, 0.4, 1.4, 0],
      [1.4, 0, 0.5, 0],
      [0.5, 0, 0, 0.4],
    ],
    Р: [
      [0, 0, 0, 3],
      [0, 3, 1.5, 3],
      [1.5, 3, 1.8, 2.6],
      [1.8, 2.6, 1.8, 1.8],
      [1.8, 1.8, 1.5, 1.4],
      [1.5, 1.4, 0, 1.4],
    ],
    Д: [
      [0, 0, 1.9, 0],
      [0.3, 0, 0.6, 3],
      [0.6, 3, 1.6, 3],
      [1.6, 3, 1.6, 0],
      [0, 0, 0, -0.5],
      [1.9, 0, 1.9, -0.5],
    ],
    Е: [
      [0, 0, 0, 3],
      [0, 3, 1.6, 3],
      [0, 1.5, 1.4, 1.5],
      [0, 0, 1.6, 0],
    ],
    Й: [
      [0, 0, 0, 3],
      [0, 0, 1.8, 3],
      [1.8, 3, 1.8, 0],
      [0.5, 3.5, 1.3, 3.5],
    ],
    Л: [
      [0, 0, 0.7, 3],
      [0.7, 3, 1.8, 3],
      [1.8, 3, 1.8, 0],
    ],
    Н: [
      [0, 0, 0, 3],
      [1.8, 0, 1.8, 3],
      [0, 1.5, 1.8, 1.5],
    ],
    И: [
      [0, 0, 0, 3],
      [0, 0, 1.8, 3],
      [1.8, 3, 1.8, 0],
    ],
    А: [
      [0, 0, 0.95, 3],
      [0.95, 3, 1.9, 0],
      [0.35, 1.1, 1.55, 1.1],
    ],
    '-': [[0.2, 1.5, 1.2, 1.5]],
    С: [
      [1.8, 2.6, 1.4, 3],
      [1.4, 3, 0.5, 3],
      [0.5, 3, 0, 2.6],
      [0, 2.6, 0, 0.4],
      [0, 0.4, 0.5, 0],
      [0.5, 0, 1.4, 0],
      [1.4, 0, 1.8, 0.4],
    ],
    В: [
      [0, 0, 0, 3],
      [0, 3, 1.4, 3],
      [1.4, 3, 1.7, 2.6],
      [1.7, 2.6, 1.7, 2],
      [1.7, 2, 1.3, 1.6],
      [0, 1.6, 1.3, 1.6],
      [1.3, 1.6, 1.8, 1.2],
      [1.8, 1.2, 1.8, 0.4],
      [1.8, 0.4, 1.4, 0],
      [1.4, 0, 0, 0],
    ],
    З: [
      [0, 2.6, 0.4, 3],
      [0.4, 3, 1.3, 3],
      [1.3, 3, 1.7, 2.6],
      [1.7, 2.6, 1.7, 2],
      [1.7, 2, 1.3, 1.6],
      [0.6, 1.6, 1.3, 1.6],
      [1.3, 1.6, 1.8, 1.2],
      [1.8, 1.2, 1.8, 0.4],
      [1.8, 0.4, 1.4, 0],
      [1.4, 0, 0.4, 0],
      [0.4, 0, 0, 0.4],
    ],
    М: [
      [0, 0, 0, 3],
      [0, 3, 1.1, 1.2],
      [1.1, 1.2, 2.2, 3],
      [2.2, 3, 2.2, 0],
    ],
    К: [
      [0, 0, 0, 3],
      [0, 1.4, 1.8, 3],
      [0.4, 1.7, 1.8, 0],
    ],
  };
  const addSignText = (text, baseY, z, letterHeight, spacing, thickness, material, color) => {
    const unit = letterHeight / 3;
    const textWidth = text.length * spacing;
    for (let i = 0; i < text.length; i++) {
      for (const [x1, y1, x2, y2] of letterStrokes[text[i]] || []) {
        const left = i * spacing - textWidth / 2;
        mesh.bar(left + x1 * unit, baseY + y1 * unit, z, left + x2 * unit, baseY + y2 * unit, z, thickness, material, color);
      }
    }
  };
  buildMoscowStation(mesh, addSignText);
  letterStrokes.Б = [
    [0, 0, 0, 3],
    [0, 3, 1.6, 3],
    [0, 1.6, 1.3, 1.6],
    [1.3, 1.6, 1.8, 1.2],
    [1.8, 1.2, 1.8, 0.4],
    [1.8, 0.4, 1.4, 0],
    [1.4, 0, 0, 0],
  ];
  letterStrokes.Т = [
    [0.95, 0, 0.95, 3],
    [0, 3, 1.9, 3],
  ];
  letterStrokes.П = [
    [0, 0, 0, 3],
    [0, 3, 1.8, 3],
    [1.8, 3, 1.8, 0],
  ];
  letterStrokes.Ь = letterStrokes.Б.filter((stroke) => stroke[1] != 3);
  letterStrokes.Ь[0] = [0, 0, 0, 3];
  letterStrokes.Ф = [
    [1, 0, 1, 3.2],
    [0.5, 2.7, 1.5, 2.7],
    [1.5, 2.7, 2, 2.2],
    [2, 2.2, 2, 1.4],
    [2, 1.4, 1.5, 0.9],
    [1.5, 0.9, 0.5, 0.9],
    [0.5, 0.9, 0, 1.4],
    [0, 1.4, 0, 2.2],
    [0, 2.2, 0.5, 2.7],
  ];
  letterStrokes.Я = [
    [1.8, 0, 1.8, 3],
    [1.8, 3, 0.4, 3],
    [0.4, 3, 0, 2.6],
    [0, 2.6, 0, 1.9],
    [0, 1.9, 0.4, 1.5],
    [0.4, 1.5, 1.8, 1.5],
    [0.9, 1.5, 0, 0],
  ];
  {
    mesh.at(2262.3, 1832.4, -15.8);
    addSignText('ФИНЛЯНДСКИЙ ВОКЗАЛ', 12.7, 1.2, 2.6, 2.5, 0.17, 19, [232, 234, 226]);
    for (let i = 0; i < 10; i++) {
      mesh
        .bar(-22.5 + i * 5, 12, 1.2, -22.5 + i * 5, 15.2, 1.2, 0.05, 23, [70, 72, 74])
        .bar(-22.5 + i * 5, 15, 1.2, -22.5 + i * 5, 12, -1.5, 0.05, 23, [70, 72, 74]);
    }
    mesh
      .bar(-23, 13.2, 1.1, 23, 13.2, 1.1, 0.05, 23, [70, 72, 74])
      .bar(-23, 14.9, 1.1, 23, 14.9, 1.1, 0.05, 23, [70, 72, 74])
      .bar(3.24, 14.9, 1.1, 3.24, 16, 1.1, 0.05, 23, [70, 72, 74]);
  }
  buildHotelMoskva(mesh, addSignText);
  buildPribaltiyskayaHotel(mesh, addSignText);
  buildAnichkovPalace(mesh);
  buildBolshoyDom(mesh);
  buildLighthouseColumn(mesh);
  buildAmusementPark(mesh);
  {
    mesh.at(2606.8, -848.6, -35.7);
    const slogan = 'ГОРОД-ГЕРОЙ ЛЕНИНГРАД';
    const letterStep = 2.75;
    const sloganWidth = slogan.length * letterStep;
    const sloganY = 26.7;
    addSignText(slogan, sloganY, 0, 3.3, letterStep, 0.25, 19, [232, 228, 214]);
    for (let x = -sloganWidth / 2; x < sloganWidth / 2; x += 5.5) {
      mesh
        .bar(x, sloganY - 4, -0.3, x, sloganY + 3.4, -0.3, 0.06, 23, [70, 72, 74])
        .bar(x, sloganY + 2.6, -0.3, x, sloganY - 2.5, -3.4, 0.05, 23, [70, 72, 74]);
    }
    for (const rail of [-0.7, 1.6]) {
      mesh.bar(-sloganWidth / 2, sloganY + rail, -0.3, sloganWidth / 2, sloganY + rail, -0.3, 0.05, 23, [70, 72, 74]);
    }
    mesh.bar(-0.35, sloganY + 1.6, -0.3, -0.35, sloganY + 4.2, -0.3, 0.05, 23, [70, 72, 74]);
  }
  {
    const singerStone = [128, 122, 116];
    const singerTrim = [158, 150, 142];
    const singerGlass = [44, 52, 62];
    const singerCopper = [70, 96, 88];
    const addSingerFacade = (x1, y1, x2, y2) => {
      const facadeLength = vectorLength(x2 - x1, y2 - y1);
      const bayCount = Math.round(facadeLength / 4.5);
      const bayWidth = facadeLength / bayCount;
      mesh.at((x1 + x2) / 2, (y1 + y2) / 2, (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
      mesh
        .box(0, 0, 0.12, facadeLength, 23, 0.5, 15, singerStone)
        .box(0, 0, 0.3, facadeLength, 0.9, 0.5, 2, pedestalGranite)
        .box(0, 8.5, 0.5, facadeLength, 0.45, 0.7, 15, singerTrim)
        .box(0, 22.6, 0.55, facadeLength + 0.8, 0.6, 1.5, 15, singerTrim)
        .box(0, 24.2, 0.7, facadeLength + 0.4, 0.25, 0.5, 15, singerTrim);
      for (let i = 0; i < bayCount; i++) {
        const x = (i + 0.5) * bayWidth - facadeLength / 2;
        mesh
          .box(x, 0.9, 0.36, bayWidth - 0.95, 3.5, 0.12, 18, singerGlass)
          .box(x, 5, 0.36, bayWidth - 0.95, 3.1, 0.12, 18, singerGlass)
          .box(x, 4.45, 0.42, bayWidth - 0.8, 0.5, 0.14, 23, singerCopper);
        for (let floor = 0; floor < 4; floor++) {
          const y = 9.4 + floor * 3.35;
          mesh
            .box(x, y, 0.36, bayWidth - 1.25, 2.3, 0.12, 18, singerGlass)
            .box(x, y - 0.3, 0.46, bayWidth - 1.1, 0.22, 0.3, 15, singerTrim);
          for (const side of [-1, 1]) {
            mesh.box(x + (side * (bayWidth - 1.25)) / 6, y, 0.44, 0.13, 2.3, 0.1, 15, [88, 62, 44]);
          }
        }
        for (let i = 0; i < 5; i++) {
          mesh.box(x + ((i - 2) * bayWidth) / 5, 23.2, 0.7, 0.22, 1, 0.22, 15, singerTrim);
        }
      }
      for (let i = 0; i < bayCount; i++) {
        const x = (i + 0.5) * bayWidth - facadeLength / 2;
        const halfOpening = (bayWidth - 0.95) / 2;
        const rightArc = [];
        const leftArc = [];
        for (let i = 0; i <= 6; i++) {
          const angle = (i / 12) * Math.PI;
          rightArc.push([x + Math.sin(angle) * halfOpening, 20.75 + Math.cos(angle) * 1.35]);
          leftArc.push([x - Math.cos(angle) * halfOpening, 20.75 + Math.sin(angle) * 1.35]);
        }
        addFlatPolygon(mesh, [[x + halfOpening + 0.3, 22.6], [x, 22.6], ...rightArc, [x + halfOpening + 0.3, 20.75]], 0.7, singerTrim);
        addFlatPolygon(mesh, [[x - halfOpening - 0.3, 22.6], [x - halfOpening - 0.3, 20.75], ...leftArc, [x, 22.6]], 0.7, singerTrim);
        addMedallion(mesh, x, 22.05, 0.72, 0.5, 0.5, singerCopper, 0.2, 7);
        for (const floor of [1, 2]) {
          addWallSlab(mesh, x, 9.4 + floor * 3.35 - 0.95, bayWidth - 1.3, 0.5, 0.4, 0.62, singerCopper, 23);
        }
        if (i % 2 == 0) {
          addWallSlab(mesh, x, 8.95, bayWidth - 1.2, 0.9, 0.9, 1.02, singerCopper, 23);
        }
      }
      for (let i = 0; i <= bayCount; i++) {
        const x = Math.max(-facadeLength / 2 + 0.4, Math.min(facadeLength / 2 - 0.4, i * bayWidth - facadeLength / 2));
        addWallSlab(mesh, x, 0.9, 0.84, 7.4, 0.74, 0.84, [112, 96, 90], 16);
        addMedallion(mesh, x, 18.6, 0.8, 0.5, 1.1, singerCopper, 0.24, 7);
        addWallSlab(mesh, x, 21.6, 0.95, 0.35, 0.74, 0.95, singerTrim);
        mesh.box(x, 0, 0.5, 0.72, 22.6, 0.5, 15, singerTrim);
        if (i % 2 && i < bayCount && (facadeLength > 40 || i == 1 || i == bayCount - 1)) {
          mesh.man(x, 8.95, 1.05, 1.7, 23, singerCopper, {});
        }
      }
      return facadeLength;
    };
    addSingerFacade(543, -377.8, 567.6, -383.9);
    addSignText('ДОМ КНИГИ', 10.55, 1.05, 1.5, 1.35, 0.1, 19, [255, 214, 130]);
    addSingerFacade(571.9, -382.2, 582.4, -331.9);
    mesh
      .at(569.2, -381.4, 0)
      .lathe(
        0,
        0,
        0,
        [
          [3.5, 0],
          [3.5, 4.3],
          [3.75, 4.4],
          [3.75, 4.9],
          [3.5, 5],
          [3.5, 8.3],
          [3.8, 8.4],
          [3.8, 8.9],
          [3.5, 9],
        ],
        15,
        singerTrim,
        {
          n: 28,
        },
      )
      .lathe(
        0,
        9,
        0,
        [
          [3.45, 0],
          [3.45, 13.6],
        ],
        15,
        singerStone,
        {
          n: 28,
        },
      )
      .lathe(
        0,
        22.4,
        0,
        [
          [3.6, 0],
          [4.3, 0.3],
          [4.3, 0.8],
          [3.7, 0.9],
          [3.7, 2],
          [3.9, 2.1],
        ],
        15,
        singerTrim,
        {
          n: 28,
        },
      );
    for (let i = 0; i < 9; i++) {
      const angle = -0.5 + i * 0.36;
      for (const [y, windowHeight] of [[5.2, 2.9], ...[0, 1, 2, 3].map((floor) => [9.4 + floor * 3.35, 2.3])]) {
        mesh.lathe(
          0,
          y,
          0,
          [
            [3.53, 0],
            [3.53, windowHeight],
          ],
          18,
          singerGlass,
          {
            n: 2,
            a0: angle - 0.13,
            arc: 0.26,
          },
        );
      }
      if (i > 1 && i < 6) {
        mesh.lathe(
          0,
          0.2,
          0,
          [
            [3.54, 0],
            [3.54, 3.8],
          ],
          18,
          singerGlass,
          {
            n: 2,
            a0: angle - 0.14,
            arc: 0.28,
          },
        );
      }
    }
  }
  for (const [x, y, turn, carFlags] of [...parkedRailCars, ...ROW_SECTION_PLACEMENTS]) {
    const isShortCar = carFlags & 1;
    const carLength = isShortCar ? 19.8 : 23.8;
    const bodyColor = isShortCar ? [202, 204, 206] : [172, 177, 182];
    const stripeRed = [176, 42, 38];
    mesh
      .at(x, y, turn)
      .box(0, 2, 0, carLength, 2.05, 3.06, 15, bodyColor)
      .box(0, 1.15, 0, carLength, 0.85, 3.06, 15, isShortCar ? stripeRed : [92, 98, 106])
      .lathe(0, 0, 0, [], 15, bodyColor);
    for (const side of [1, -1]) {
      const roofVertex = (x, y, z, normalY) => mesh.v(x, y, z, 0, normalY, side * 0.6, 15, [128, 132, 136], x, z);
      const slope = [
        roofVertex(-carLength / 2, 4.05, side * 1.53, 0.3),
        roofVertex(carLength / 2, 4.05, side * 1.53, 0.3),
        roofVertex(carLength / 2, 4.62, side * 0.8, 1),
        roofVertex(-carLength / 2, 4.62, side * 0.8, 1),
      ];
      const crest = [roofVertex(-carLength / 2, 4.72, 0, 1), roofVertex(carLength / 2, 4.72, 0, 1)];
      if (side > 0) {
        mesh.q(...slope);
        mesh.q(slope[3], slope[2], crest[1], crest[0]);
      } else {
        mesh.q(slope[1], slope[0], slope[3], slope[2]);
        mesh.q(slope[2], slope[3], crest[0], crest[1]);
      }
      const windowCount = isShortCar ? 3 : 9;
      for (let i = 0; i < windowCount; i++) {
        const x = (i - (windowCount - 1) / 2) * (isShortCar ? 5.7 : 2.15);
        mesh.box(x, 2.35, side * 1.54, isShortCar ? 3.6 : 1.35, 1, 0.06, 18, [40, 48, 58]);
      }
      for (const doorX of isShortCar ? [-8.6, -2.85, 2.85, 8.6] : [-10.7, 10.7]) {
        mesh.box(doorX, 1.35, side * 1.54, isShortCar ? 1.3 : 0.9, 2.35, 0.07, 15, isShortCar ? [150, 36, 34] : [120, 126, 132]);
      }
    }
    for (const end of [1, -1]) {
      mesh.box(end * carLength * 0.34, 0.28, 0, 3.6, 0.85, 2.3, 15, [40, 42, 44]);
      if (carFlags & 2 && isShortCar) {
        mesh.box(end * (carLength / 2 + 0.02), 2.3, 0, 0.08, 1.2, 2.4, 18, [30, 36, 44]);
      }
    }
    mesh.solid(0, 0, carLength, 3.1);
  }
  mesh
    .at(1268, 18.5, -71)
    .box(0, 0, 0, 6.4, 0.6, 4, 2, pedestalGranite)
    .box(0, 0.6, 0, 4.8, 4.4, 2.5, 16, [150, 138, 132])
    .box(0, 1.6, 0, 3.4, 2.2, 2.6, 23, monumentBronze)
    .box(0, 5, 0, 5.6, 0.5, 3.1, 16, [170, 160, 152])
    .horse(0, 5.5, 0, 1.65, 0.02, 23, monumentBronze, {
      step: 1,
    })
    .hero(-0.3, 5.5 + 2.75, 0, 1.6, 0, 23, monumentBronze, {
      seat: 1,
      cloak: 1,
      arm: 1,
    })
    .solid(0, 0, 6, 4);
  mesh
    .at(649.5, 706, 29.4)
    .box(0, 0, 0, 6, 0.8, 3.4, 2, [132, 66, 54])
    .box(0, 0.8, 0, 4.6, 2.2, 2.2, 2, [150, 76, 62])
    .horse(0, 3, 0, 1.6, 0, 23, monumentBronze)
    .hero(-0.3, 5.66, 0, 1.75, 0, 23, monumentBronze, {
      seat: 1,
    })
    .solid(0, 0, 5, 3);
  mesh
    .at(3878.5, -1721.5, 120)
    .box(0, 0, 0, 7, 1, 4.6, 2, pedestalGranite)
    .box(0, 1, 0, 5, 5, 2.7, 2, [130, 92, 84])
    .horse(0, 6, 0, 1.7, 0.1, 23, monumentBronze, {
      step: 1,
    })
    .hero(-0.3, 8.85, 0, 1.7, 0, 23, monumentBronze, {
      seat: 1,
      cloak: 1,
      arm: 'up',
    })
    .solid(0, 0, 6, 4);
  mesh
    .at(882, -199.5, -103)
    .box(0, 0, 0, 4.6, 0.4, 4.6, 2, pedestalGranite)
    .box(0, 0.4, 0, 2.7, 3.6, 2.7, 16, [104, 74, 70])
    .box(0, 4, 0, 3, 0.3, 3, 16, [104, 74, 70])
    .hero(0, 4.3, 0, 2.1, 0, 23, monumentBronze, {
      cloak: 1,
      arm: 1,
    })
    .solid(0, 0, 3, 3);
  mesh
    .at(405, -9681, 180)
    .box(0, 0, 0, 16, 0.5, 16, 2, pedestalGranite)
    .box(0, 0.5, 0, 11, 0.5, 11, 2, pedestalGranite)
    .box(0, 1, 0, 4.6, 6.6, 4.6, 16, [128, 84, 78])
    .box(0, 7.6, 0, 5.2, 0.5, 5.2, 16, [128, 84, 78])
    .hero(0, 8.1, 0, 4.3, 0, 23, [70, 72, 66], {
      cloak: 1,
      arm: 1,
    })
    .solid(0, 0, 5, 5);
  buildGardenFountains(mesh);
  buildGardenSculptures(mesh);
  addAtriumRoofs(mesh);
  addSkylights(mesh);
  addVosstaniyaStation(mesh);
  addCentralLandmarks(mesh);
  {
    const grilleLength = 228 / Math.cos(23.9 * DEGREE);
    mesh.at(907, 870, 23.9);
    const columnCount = 36;
    const grilleZ = 13;
    const columnGranite = [196, 176, 168];
    for (let i = 0; i < columnCount; i++) {
      const x = 12 + (i * (grilleLength - 26)) / (columnCount - 1);
      mesh.box(x, 0, grilleZ, 1.25, 0.7, 1.25, 2, pedestalGranite).lathe(
        x,
        0.7,
        grilleZ,
        [
          [0.5, 0],
          [0.46, 0.6],
          [0.4, 4.6],
          [0.52, 4.8],
          [0.52, 5.1],
        ],
        16,
        columnGranite,
        {
          n: 14,
        },
      );
      mesh.lathe(
        x,
        5.8,
        grilleZ,
        i % 2
          ? [
              [0.2, 0],
              [0.34, 0.4],
              [0.42, 0.9],
              [0.2, 1.2],
              [0.3, 1.35],
              [0.05, 1.7],
            ]
          : [
              [0.2, 0],
              [0.46, 0.3],
              [0.5, 0.55],
              [0.1, 0.8],
              [0.05, 1],
            ],
        16,
        columnGranite,
        {
          n: 14,
        },
      );
      mesh.solid(x, grilleZ, 1.2, 1.2);
      if (i == columnCount - 1 || i == 17) {
        continue;
      }
      const spanWidth = (grilleLength - 26) / (columnCount - 1) - 1.2;
      const spanCenter = x + (grilleLength - 26) / (columnCount - 1) / 2;
      mesh
        .box(spanCenter, 0, grilleZ, spanWidth, 0.6, 0.5, 2, pedestalGranite)
        .box(spanCenter, 0.75, grilleZ, spanWidth, 0.07, 0.07, 23, [38, 40, 42])
        .box(spanCenter, 3.7, grilleZ, spanWidth, 0.07, 0.07, 23, [38, 40, 42])
        .solid(spanCenter, grilleZ, spanWidth + 0.4, 0.4);
      for (let i = 0; i < 16; i++) {
        const x = spanCenter - spanWidth / 2 + ((i + 0.5) * spanWidth) / 16;
        mesh.box(x, 0.6, grilleZ, 0.045, 3.6, 0.045, 23, [38, 40, 42]).box(x, 4.15, grilleZ, 0.1, 0.34, 0.1, 11, lampGold);
        if (i % 2) {
          mesh
            .box(x, 3.82, grilleZ, 0.42, 0.16, 0.06, 11, lampGold)
            .lathe(
              x,
              2.2,
              grilleZ + 0.05,
              [
                [0.01, 0.02],
                [0.01, 0],
              ],
              23,
              [38, 40, 42],
              {
                n: 3,
              },
            )
            .box(x - 0.13, 1, grilleZ, 0.035, 2.5, 0.05, 23, [38, 40, 42])
            .box(x + 0.13, 1, grilleZ, 0.035, 2.5, 0.05, 23, [38, 40, 42])
            .box(x, 2.15, grilleZ, 0.3, 0.3, 0.07, 11, lampGold)
            .box(x, 2.2, grilleZ, 0.2, 0.2, 0.1, 23, [38, 40, 42]);
        }
      }
    }
  }
  return mesh;
}
