import { addSidewalk } from './sidewalk.ts';
import { addRailing } from './railing.ts';
import { isOnExtraDeck } from '../../../shared/city/road-fixes.ts';
import { probeCrossingRoads } from './crossing-roads.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { TileMeshBuilder } from '../../tiles/tile-geometry.ts';
import type { RoadDeck } from './road-deck.ts';
import type { RoadSegment } from './road-segment.ts';

interface RoadsideParts {
  deck: RoadDeck;
  segment: RoadSegment;
  road: Road;
  i: number;
  nodeCount: number;
  mesh: TileMeshBuilder;
}

/** края отрезка: тротуар с бордюром, боковая грань, перила */
export function addRoadsides({ deck, segment, road, i, nodeCount, mesh }: RoadsideParts) {
  const { isWaterBridge, outerHalf, girderBottom, isFootway, halfWidth, sidewalk, sideColor, undersideMaterial } = deck;
  const { startNode, forEachRun, addStrip, dirX, dirY, vertexAt, upNormal, nearby, nodeAt } = segment;
  for (const side of road.trackLift ? [] : road.in ? (road.isBridge ? [-1] : []) : [-1, 1]) {
    const sideNormal = [startNode.normalX * side, 0, -startNode.normalY * side];
    forEachRun.out = (start, end, cover: number) => {
      if (road.wide) {
        return;
      }
      if (
        !cover &&
        isWaterBridge &&
        isOnExtraDeck(
          (start.x + end.x) / 2 + ((start.normalX + end.normalX) / 2) * outerHalf * side,
          (start.y + end.y) / 2 + ((start.normalY + end.normalY) / 2) * outerHalf * side,
          1.2,
        )
      ) {
        cover = 1;
      }
      const rimLift = cover == 2 ? 0.045 : 0.22;
      const bottomA = girderBottom(start);
      const bottomB = girderBottom(end);
      const edge = cover == 2 ? outerHalf + (road.isBridge ? 0.9 : 1.7) : outerHalf;
      if (cover == 2 && !isFootway) {
        if (side > 0) {
          addStrip(start, end, halfWidth - 0.05, edge, 0.045, 0, [70, 71, 74]);
        } else {
          addStrip(start, end, -edge, -halfWidth + 0.05, 0.045, 0, [70, 71, 74]);
        }
      } else if (sidewalk) {
        addSidewalk({ segment, deck, start, end, i, nodeCount, side, mesh });
      }
      if (isFootway && cover == 2) {
        return;
      }
      const isFlat = cover == 2;
      const faceNormal = isFlat ? upNormal : sideNormal;
      const faceMaterial = isFlat ? 0 : undersideMaterial;
      const faceColor = isFlat ? [70, 71, 74] : sideColor;
      const face = [
        vertexAt(start, edge * side, bottomA, faceMaterial, faceNormal, faceColor, start.distanceAlong, isFlat ? edge * side : bottomA),
        vertexAt(end, edge * side, bottomB, faceMaterial, faceNormal, faceColor, end.distanceAlong, isFlat ? edge * side : bottomB),
        vertexAt(end, edge * side, end.z + rimLift, faceMaterial, faceNormal, faceColor, end.distanceAlong, isFlat ? edge * side : end.z),
        vertexAt(
          start,
          edge * side,
          start.z + rimLift,
          faceMaterial,
          faceNormal,
          faceColor,
          start.distanceAlong,
          isFlat ? edge * side : start.z,
        ),
      ];
      if (side < 0) {
        mesh.quad(...(face as [number, number, number, number]));
      } else {
        mesh.quad(face[1], face[0], face[3], face[2]);
      }
      addRailing({ segment, deck, road, cover, start, end, side, faceNormal, mesh });
    };
    forEachRun((t) => {
      if (!nearby.length) {
        return 0;
      }
      const point = nodeAt(t);
      const probeAt = (offset: number) =>
        probeCrossingRoads(
          road,
          nearby,
          point.x + point.normalX * offset * side,
          point.y + point.normalY * offset * side,
          point.z,
          point.normalX * side,
          point.normalY * side,
          dirX,
          dirY,
        );
      const hit = probeAt(outerHalf);
      return isFootway ? (probeAt(0)[0] ? 2 : hit[1] ? 1 : 0) : hit[2] || probeAt(halfWidth + sidewalk * 0.5)[0] ? 2 : hit[1] ? 1 : 0;
    });
  }
}
