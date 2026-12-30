import { roadNet } from '../../shared/driving/roads.ts';
import { parkingSide } from '../../shared/traffic/lanes.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';

export const lanesPerDirection = (road: Road) => {
  const parking = parkingSide(road);
  const nominalLanes = Math.max(1, ((road.laneCount || Math.round(road.w / 3.5)) / (road.isOneWay ? 1 : 2)) | 0);
  return parking
    ? parking != 2
      ? road.isOneWay && road.w >= 7
        ? Math.min(2, nominalLanes)
        : 1
      : Math.min(nominalLanes, 1 + Math.floor((road.isOneWay ? (road.w - 6.3) / 3.2 : (road.w / 2 - 4.15) / 3.1) + 0.02))
    : road.isOneWay
      ? nominalLanes
      : Math.max(1, Math.min(nominalLanes, 1 + Math.floor((road.w / 2 - 2.95) / 3.4)));
};

/** боковое смещение полосы от оси дороги */
export const laneOffset = (road: Road, direction: number, laneIndex: number) => {
  const parking = parkingSide(road);
  const halfWidth = road.w / 2;
  if (road.rules?.forward != null && !parking) return roadNet.offset(road, direction, laneIndex);
  if (!parking) {
    return road.isOneWay
      ? -(halfWidth - 1.7 - laneIndex * Math.min(3.4, road.w / lanesPerDirection(road)))
      : road.w < 7
        ? -1.6 * direction
        : -(halfWidth - 1.8 - laneIndex * 3.4) * direction;
  }
  if (parking == 2) {
    return road.isOneWay ? -(halfWidth - 3.15 - laneIndex * 3.2) : -(halfWidth - 3.15 - laneIndex * 3.1) * direction;
  }
  const besideParking = halfWidth - 3.1;
  const freeSide = Math.max(besideParking - 3.4, 1.6 - halfWidth);
  return road.isOneWay && lanesPerDirection(road) < 2
    ? (road.w < 7 ? freeSide : (freeSide + besideParking) / 2) * parking
    : ((road.isOneWay ? (laneIndex ? 1 : -1) : -direction) == parking ? besideParking : freeSide) * parking;
};
