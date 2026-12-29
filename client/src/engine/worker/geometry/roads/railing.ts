// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { railingStyleAt } from '../../props/street-lamps.ts';

/** перила или каменный парапет по краю моста */
export function addRailing({ segment, deck, road, cover, start, end, side, faceNormal, mesh }) {
  const { isFootway, isWaterBridge, isCentral, outerHalf } = deck;
  const { vertexAt, upNormal } = segment;
  if (road.isBridge && cover == 0 && !(isFootway && vectorLength(road.points[0] - 501, road.points[1] + 757) < 4)) {
    const railHeight = isFootway || isWaterBridge ? 1.1 : 0.9;
    const railStyle = railingStyleAt((start.x + end.x) / 2, (start.y + end.y) / 2);
    const isParapet = railStyle[1] < 0;
    const railMaterial = isParapet ? 2 : (isWaterBridge || isFootway) && isCentral ? 10 : 9;
    const railLift = 0.2;
    const railColor = isParapet ? railStyle[0] : railMaterial == 10 ? (road.in ? [98, 106, 108] : railStyle[0]) : [170, 168, 162];
    const railV = railMaterial == 10 ? railStyle[1] * 2 : 0;
    const rail = [
      vertexAt(start, (outerHalf - 0.1) * side, start.z + railLift, railMaterial, faceNormal, railColor, start.distanceAlong, railV),
      vertexAt(end, (outerHalf - 0.1) * side, end.z + railLift, railMaterial, faceNormal, railColor, end.distanceAlong, railV),
      vertexAt(
        end,
        (outerHalf - 0.1) * side,
        end.z + railLift + railHeight,
        railMaterial,
        faceNormal,
        railColor,
        end.distanceAlong,
        railV + railHeight,
      ),
      vertexAt(
        start,
        (outerHalf - 0.1) * side,
        start.z + railLift + railHeight,
        railMaterial,
        faceNormal,
        railColor,
        start.distanceAlong,
        railV + railHeight,
      ),
    ];
    if (isParapet) {
      const parapetVertex = (node, offset: number, height: number, v: number) =>
        vertexAt(node, offset * side, node.z + railLift + height, 2, upNormal, railColor, node.distanceAlong, v);
      const parapetTop = [
        parapetVertex(start, outerHalf - 0.1, railHeight, 0),
        parapetVertex(end, outerHalf - 0.1, railHeight, 0),
        parapetVertex(end, outerHalf - 0.5, railHeight, 0.4),
        parapetVertex(start, outerHalf - 0.5, railHeight, 0.4),
      ];
      const backNormal = [-faceNormal[0], 0, -faceNormal[2]];
      const parapetBack = [
        vertexAt(start, (outerHalf - 0.5) * side, start.z + railLift, 2, backNormal, railColor, start.distanceAlong, 0),
        vertexAt(end, (outerHalf - 0.5) * side, end.z + railLift, 2, backNormal, railColor, end.distanceAlong, 0),
        vertexAt(end, (outerHalf - 0.5) * side, end.z + railLift + railHeight, 2, backNormal, railColor, end.distanceAlong, railHeight),
        vertexAt(
          start,
          (outerHalf - 0.5) * side,
          start.z + railLift + railHeight,
          2,
          backNormal,
          railColor,
          start.distanceAlong,
          railHeight,
        ),
      ];
      mesh.quad(...parapetTop);
      mesh.quad(parapetTop[1], parapetTop[0], parapetTop[3], parapetTop[2]);
      mesh.quad(...parapetBack);
      mesh.quad(parapetBack[1], parapetBack[0], parapetBack[3], parapetBack[2]);
    }
    mesh.quad(...rail);
    mesh.quad(rail[1], rail[0], rail[3], rail[2]);
  }
}
