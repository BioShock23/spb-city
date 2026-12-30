import { vectorLength } from '../../../shared/math/vector-length.ts';
import { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import { pedestalGranite } from './kit.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { makeHeightProfile } from '../../geometry/mesh-processing.ts';

/** Дворцовый мост: неподвижные пролёты, опоры и разводные крылья */
export function buildPalaceBridge(deckProfile: ReturnType<typeof makeHeightProfile> | null, footprint = false) {
  const startBank = [-507, 342.5];
  const endBank = [-353, 134.5];
  const bridgeLength = vectorLength(endBank[0] - startBank[0], endBank[1] - startBank[1]);
  const heading = (Math.atan2(endBank[1] - startBank[1], endBank[0] - startBank[0]) * 180) / Math.PI;
  const halfWidth = 13.9;
  const roadHalfWidth = 11;
  const runout = 7;
  if (footprint) return { a: startBank, b: endBank, half: roadHalfWidth, runout };
  const createBridgeMesh = () => new MeshBuilder().at(startBank[0], startBank[1], heading);
  const fixedMesh = createBridgeMesh();
  const leafStart = bridgeLength / 2 - 28;
  const leafEnd = bridgeLength / 2 + 28;
  const ironColor = [92, 104, 100];
  const addDeck = (mesh: MeshBuilder, from: number, to: number, deckHeightAt: (x: number) => number, girderDepthAt: (x: number) => number) => {
    const segments = Math.max(1, Math.round((to - from) / 7));
    for (let i = 0; i < segments; i++) {
      const x0 = from + ((to - from) * i) / segments;
      const x1 = from + ((to - from) * (i + 1)) / segments;
      const y0 = deckHeightAt(x0);
      const y1 = deckHeightAt(x1);
      const slope = (y1 - y0) / (x1 - x0);
      const deckNormal: Vec3 = [-slope, 1, 0];
      const addStrip = (z0: number, z1: number, lift: number, material: number, color: number[]) =>
        mesh.addQuad(
          mesh.addVertex(x0, y0 + lift, z0, ...deckNormal, material, color, x0, z0),
          mesh.addVertex(x0, y0 + lift, z1, ...deckNormal, material, color, x0, z1),
          mesh.addVertex(x1, y1 + lift, z1, ...deckNormal, material, color, x1, z1),
          mesh.addVertex(x1, y1 + lift, z0, ...deckNormal, material, color, x1, z0),
        );
      addStrip(-roadHalfWidth, roadHalfWidth, 0.05, 42, [88, 90, 93]);
      for (const side of [1, -1]) {
        addStrip(side * roadHalfWidth, side * halfWidth, 0.22, 2, [150, 146, 140]);
        mesh.addQuad(
          mesh.addVertex(x0, y0 + 0.05, side * roadHalfWidth, 0, 0, -side, 2, ironColor, x0, 0),
          mesh.addVertex(x1, y1 + 0.05, side * roadHalfWidth, 0, 0, -side, 2, ironColor, x1, 0),
          mesh.addVertex(x1, y1 + 0.22, side * roadHalfWidth, 0, 0, -side, 2, ironColor, x1, 0.2),
          mesh.addVertex(x0, y0 + 0.22, side * roadHalfWidth, 0, 0, -side, 2, ironColor, x0, 0.2),
        );
        const bottom0 = y0 - girderDepthAt(x0);
        const bottom1 = y1 - girderDepthAt(x1);
        mesh.addQuad(
          mesh.addVertex(x0, bottom0, side * halfWidth, 0, 0, side, 40, ironColor, x0, 0),
          mesh.addVertex(x1, bottom1, side * halfWidth, 0, 0, side, 40, ironColor, x1, 0),
          mesh.addVertex(x1, y1 + 0.24, side * halfWidth, 0, 0, side, 40, ironColor, x1, 2),
          mesh.addVertex(x0, y0 + 0.24, side * halfWidth, 0, 0, side, 40, ironColor, x0, 2),
        );
        mesh.addQuad(
          mesh.addVertex(x0, y0 + 0.22, side * (halfWidth - 0.15), 0, 0, side, 10, [36, 44, 42], x0, 0),
          mesh.addVertex(x1, y1 + 0.22, side * (halfWidth - 0.15), 0, 0, side, 10, [36, 44, 42], x1, 0),
          mesh.addVertex(x1, y1 + 1.35, side * (halfWidth - 0.15), 0, 0, side, 10, [36, 44, 42], x1, 1.05),
          mesh.addVertex(x0, y0 + 1.35, side * (halfWidth - 0.15), 0, 0, side, 10, [36, 44, 42], x0, 1.05),
        );
      }
      mesh.addQuad(
        mesh.addVertex(x0, y0 - girderDepthAt(x0), -halfWidth, 0, -1, 0, 15, ironColor, x0, 0),
        mesh.addVertex(x1, y1 - girderDepthAt(x1), -halfWidth, 0, -1, 0, 15, ironColor, x1, 0),
        mesh.addVertex(x1, y1 - girderDepthAt(x1), halfWidth, 0, -1, 0, 15, ironColor, x1, 9),
        mesh.addVertex(x0, y0 - girderDepthAt(x0), halfWidth, 0, -1, 0, 15, ironColor, x0, 9),
      );
    }
    for (let lampX = Math.ceil(from / 24) * 24 + 4; lampX < to - 2; lampX += 24) {
      for (const side of [1, -1]) {
        const lampY = deckHeightAt(lampX) + 0.2;
        mesh.lathe(
          lampX,
          lampY,
          side * (halfWidth - 0.7),
          [
            [0.22, 0],
            [0.2, 0.9],
            [0.09, 1.2],
            [0.07, 6.4],
          ],
          23,
          [40, 48, 46],
          {
            segments: 8,
          },
        );
        for (const lanternOffset of [-0.55, 0, 0.55]) {
          mesh.ball(
            lampX + lanternOffset,
            lampY + 6.5 + (lanternOffset ? 0 : 0.5),
            side * (halfWidth - 0.7),
            0.24,
            0.28,
            0.24,
            19,
            [255, 206, 140],
            8,
          );
        }
        mesh.box(lampX, lampY + 6.2, side * (halfWidth - 0.7), 1.2, 0.07, 0.07, 23, [40, 48, 46]);
      }
    }
  };
  const deckHeightAtX = (x: number) => deckProfile!(x / bridgeLength);
  const pierPositions = [leafStart - 86, leafStart - 43, leafStart, leafEnd, leafEnd + 43, leafEnd + 86].filter(
    (x) => x > 10 && x < bridgeLength - 10,
  );
  const girderDepth = (x: number) => {
    let nearest = 99;
    for (const pierX of [0, bridgeLength, ...pierPositions]) {
      nearest = Math.min(nearest, Math.abs(x - pierX));
    }
    return 1.3 + 2.4 * Math.pow(Math.max(0, 1 - nearest / 21), 2);
  };
  addDeck(fixedMesh, -runout, leafStart, deckHeightAtX, girderDepth);
  addDeck(fixedMesh, leafEnd, bridgeLength + runout, deckHeightAtX, girderDepth);
  for (const pierX of pierPositions) {
    const isLeafPier = pierX == leafStart || pierX == leafEnd;
    const pierWidth = isLeafPier ? 9 : 4.6;
    const pierCenter = pierX == leafStart ? pierX - 3 : pierX == leafEnd ? pierX + 3 : pierX;
    fixedMesh.box(pierCenter, -5, 0, pierWidth, 5 + deckHeightAtX(pierX) - 1.6, halfWidth * 2 + 1, 2, pedestalGranite);
    for (const side of [1, -1]) {
      fixedMesh.lathe(
        pierCenter,
        -5,
        side * (halfWidth + 0.5),
        [
          [pierWidth / 2, 0],
          [pierWidth / 2, 4 + deckHeightAtX(pierX) * 0.4],
          [pierWidth * 0.3, 5 + deckHeightAtX(pierX) * 0.5],
        ],
        2,
        pedestalGranite,
        {
          segments: 16,
        },
      );
    }
    if (isLeafPier) {
      for (const side of [1, -1]) {
        fixedMesh
          .box(pierCenter, deckHeightAtX(pierX) - 2, side * (halfWidth + 1.4), 5, 3.4, 3.4, 2, pedestalGranite)
          .box(pierCenter, deckHeightAtX(pierX) + 1.4, side * (halfWidth + 1.4), 3, 2.6, 2.4, 15, [150, 146, 138])
          .box(pierCenter, deckHeightAtX(pierX) + 4, side * (halfWidth + 1.4), 3.4, 0.3, 2.8, 3, [90, 96, 94]);
      }
    }
  }
  const startLeafMesh = createBridgeMesh();
  const endLeafMesh = createBridgeMesh();
  const leafGirderDepth = (hingeX: number, unusedSide?: unknown) => (x: number) => 1.2 + 2.1 * Math.max(0, 1 - Math.abs(x - hingeX) / 28);
  addDeck(startLeafMesh, leafStart, bridgeLength / 2 - 0.06, deckHeightAtX, leafGirderDepth(leafStart));
  addDeck(endLeafMesh, bridgeLength / 2 + 0.06, leafEnd, deckHeightAtX, leafGirderDepth(leafEnd));
  const hingePoint = (x: number) => {
    const [worldX, worldZ] = fixedMesh.w(x, 0);
    return [worldX, deckHeightAtX(x) - 0.6, worldZ];
  };
  return {
    fixedSpan: fixedMesh,
    startLeaf: startLeafMesh,
    endLeaf: endLeafMesh,
    startHinge: hingePoint(leafStart),
    endHinge: hingePoint(leafEnd),
    axis: (() => {
      const [tipX, tipZ] = fixedMesh.w(0, 1);
      const [originX, originZ] = fixedMesh.w(0, 0);
      return [tipX - originX, 0, tipZ - originZ];
    })(),
    startBank,
    endBank,
    bridgeLength,
    leafStart,
    leafEnd,
  };
}
