import { addGrassSlope, createBankWall, createParapet, addWaterStairs } from './embankments/bank-parts.ts';
import { TILE_SIZE } from '../../../shared/city/grid.ts';
import { clipperScale, clipToPolygons, triangulatePolygon } from '../../geometry/polygon-clipping.ts';
import { findShortGaps, clipBankByBridges } from './embankments/bank-edges.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { workerCityState } from '../worker-city.ts';
import { hasEmbankmentStairs } from '../../../shared/city/water-obstacles.ts';
import type { Path } from 'clipper-lib';
import type { TileMeshBuilder } from '../tile-geometry.ts';
import type { TileParts } from '../build-tile.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { WaterPolygon } from '../../../shared/city/decode/roads-and-water.ts';

/** край берега: концы, нормаль к воде, сетка */
export interface BankParts extends TileParts {
  pond: WaterPolygon;
  points: ArrayLike<number>;
  pointCount: number;
  next: number;
  /** вид набережной: 1 откос, 2 гранит, 3 решётка, 4 без стенки */
  bankKind: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  nx: number;
  ny: number;
  edgeLength: number;
  waterNormal: number[];
  graniteColor: number[];
  bankVertex: BankVertex;
  addParapet: ReturnType<typeof createParapet>;
}

type BankVertex = (x: number, y: number, height: number, material: number, normal: number[], color: number[], texU: number, texV: number) => number;

/** суша плитки: квадрат минус вода */
export function addLand(ponds: WaterPolygon[], pondPaths: Path[], landMesh: TileMeshBuilder) {
  const tileSquare = [
    [
      {
        X: 0,
        Y: 0,
      },
      {
        X: TILE_SIZE * clipperScale,
        Y: 0,
      },
      {
        X: TILE_SIZE * clipperScale,
        Y: TILE_SIZE * clipperScale,
      },
      {
        X: 0,
        Y: TILE_SIZE * clipperScale,
      },
    ],
  ];
  for (const polygon of ponds.length
    ? clipToPolygons(2, tileSquare, pondPaths)
    : [
        {
          outer: tileSquare[0],
          holes: [],
        },
      ]) {
    triangulatePolygon(landMesh, polygon, (x, y) => landMesh.addVertex(x, 0, -y, 12, 0, 1, 0, 128, 128, 128, x, y));
  }
}

/** берега: откосы, гранитные стенки, парапеты, решётки и спуски к воде */
export function addEmbankments({ ponds, originX, originY, groundMesh, tile, parapetSegments, stairSpots }: Pick<BankParts, 'ponds' | 'originX' | 'originY' | 'groundMesh' | 'tile' | 'parapetSegments' | 'stairSpots'>) {
  for (const pond of ponds) {
    const points = pond.outline;
    const pointCount = points.length / 2;
    const gapEdges = findShortGaps(pond, originX, originY);
    for (let i = 0; i < pointCount; i++) {
      let bankKind = pond.bankKinds[i];
      if (!bankKind) {
        continue;
      }
      if (bankKind == 1 && vectorLength(points[i * 2] + 1403, points[i * 2 + 1] + 1190) < 48) {
        bankKind = 5;
      }
      if (
        bankKind == 1 &&
        points[i * 2 + 1] < 420 &&
        points[i * 2 + 1] > -1500 &&
        points[i * 2] > -700 &&
        points[i * 2] < (points[i * 2 + 1] < 150 ? 1700 : 650)
      ) {
        bankKind = 3;
      }
      const next = (i + 1) % pointCount;
      const afterNext = (i + 2) % pointCount;
      const prev = (i + pointCount - 1) % pointCount;
      if (
        vectorLength(points[afterNext * 2] - points[i * 2], points[afterNext * 2 + 1] - points[i * 2 + 1]) < 0.3 ||
        vectorLength(points[prev * 2] - points[next * 2], points[prev * 2 + 1] - points[next * 2 + 1]) < 0.3
      ) {
        continue;
      }
      const ax = points[i * 2] - originX;
      const ay = points[i * 2 + 1] - originY;
      const bx = points[next * 2] - originX;
      const by = points[next * 2 + 1] - originY;
      const edgeLength = vectorLength(bx - ax, by - ay);
      if (edgeLength < 0.1) {
        continue;
      }
      const nx = -(by - ay) / edgeLength;
      const ny = (bx - ax) / edgeLength;
      const waterNormal = [nx, 0, -ny];
      const graniteColor = [168, 140, 130];
      const bankVertex: BankVertex = (x, y, height, material, normal, color, texU, texV) =>
        groundMesh.addVertex(x, height, -y, material, ...(normal as Vec3), ...(color as Vec3), texU, texV);
      if (bankKind == 1) {
        addGrassSlope({ nx, ny, groundMesh, bankVertex, ax, ay, bx, by, edgeLength, pond, next, pointCount, points, originX, originY });
        continue;
      }
      const pieces = bankKind == 4 || gapEdges.has(i) ? [] : clipBankByBridges(points, pond.bankKinds, i, edgeLength, tile);
      const addBankWall = createBankWall({ ax, bx, edgeLength, ay, by, groundMesh, bankVertex, waterNormal, graniteColor, nx, ny });
      {
        let cursor = 0;
        for (const [from, to] of pieces) {
          addBankWall(cursor, from, 0);
          addBankWall(from, to, 0.2);
          cursor = to;
        }
        addBankWall(cursor, edgeLength, 0);
      }
      if (bankKind == 4 || gapEdges.has(i)) {
        continue;
      }
      const addParapet = createParapet({
        bankKind,
        parapetSegments,
        originX,
        originY,
        nx,
        ny,
        groundMesh,
        bankVertex,
        waterNormal,
        graniteColor,
        tile,
      });
      if (bankKind == 2 && hasEmbankmentStairs(points, i, workerCityState.roadsByTileWorkerCity.get(tile) || [])) {
        addWaterStairs({ bx, ax, edgeLength, by, ay, nx, ny, graniteColor, stairSpots, originX, originY, groundMesh, addParapet });
      } else {
        for (const [from, to] of pieces) {
          addParapet(
            ax + ((bx - ax) * from) / edgeLength,
            ay + ((by - ay) * from) / edgeLength,
            ax + ((bx - ax) * to) / edgeLength,
            ay + ((by - ay) * to) / edgeLength,
            to - from,
          );
        }
      }
    }
  }
}
