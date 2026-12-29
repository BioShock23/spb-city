import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { TileMeshBuilder } from '../../tiles/tile-geometry.ts';
import type { RoadDeck } from './road-deck.ts';
import type { RoadNode } from './road-nodes.ts';
import type { RoadSegment } from './road-segment.ts';

interface BarrierParts {
  deck: RoadDeck;
  segment: RoadSegment;
  road: Road;
  i: number;
  mesh: TileMeshBuilder;
}


/** бетонные ограждения вдоль отрезка */
export function addBarriers({ deck, segment, road, i, mesh }: BarrierParts) {
  const { halfWidth, deckColor } = deck;
  const { nodeAt, vertexAt, upNormal, dirX, dirY } = segment;
  if (road.bord) {
    for (let i2 = 0; i2 < road.bord.length; i2++) {
      const side = road.bord[i2][0];
      const fromNode = road.bord[i2][1];
      const toNode = road.bord[i2][2];
      if (i + 1 <= fromNode || i >= toNode) {
        continue;
      }
      const start = nodeAt(Math.max(0, fromNode - i));
      const end = nodeAt(Math.min(1, toNode - i));
      const outer = (halfWidth + 0.2) * side;
      const inner = halfWidth * side;
      const height = 0.75;
      const wallVertex = (node: RoadNode, offset: number, lift: number, normal: number[]) =>
        vertexAt(node, offset, node.z + lift, 2, normal, deckColor, node.distanceAlong, lift);
      const outNormal = [start.normalX * side, 0, -start.normalY * side];
      const inNormal = [-start.normalX * side, 0, start.normalY * side];
      const addFace = (a: number, b: number, c: number, d: number) => (side < 0 ? mesh.quad(a, b, c, d) : mesh.quad(b, a, d, c));
      addFace(
        wallVertex(start, outer, -0.1, outNormal),
        wallVertex(end, outer, -0.1, outNormal),
        wallVertex(end, outer, height, outNormal),
        wallVertex(start, outer, height, outNormal),
      );
      addFace(
        wallVertex(start, outer, height, upNormal),
        wallVertex(end, outer, height, upNormal),
        wallVertex(end, inner, height, upNormal),
        wallVertex(start, inner, height, upNormal),
      );
      addFace(
        wallVertex(end, inner, 0, inNormal),
        wallVertex(start, inner, 0, inNormal),
        wallVertex(start, inner, height, inNormal),
        wallVertex(end, inner, height, inNormal),
      );
      if (i <= fromNode) {
        const startNormal = [-dirX, 0, dirY];
        addFace(
          wallVertex(start, inner, 0, startNormal),
          wallVertex(start, outer, 0, startNormal),
          wallVertex(start, outer, height, startNormal),
          wallVertex(start, inner, height, startNormal),
        );
      }
      if (i + 1 >= toNode) {
        const endNormal = [dirX, 0, -dirY];
        addFace(
          wallVertex(end, outer, 0, endNormal),
          wallVertex(end, inner, 0, endNormal),
          wallVertex(end, inner, height, endNormal),
          wallVertex(end, outer, height, endNormal),
        );
      }
    }
  }
}
