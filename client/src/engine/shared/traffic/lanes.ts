// @ts-nocheck
import { hash01 } from '../city/grid.ts';

export const parkingSide = (road) =>
  (road.rules?.forward != null && (road.laneCount > 1 || road.rules.turnForward || road.rules.turnBackward)) || road.roadClass < 2 || road.roadClass > 3 || road.z || road.w < (road.isOneWay ? 5.4 : 7) ? 0 : road.w < 10 ? (road.isOneWay || hash01(road.index, 77) < 0.5 ? -1 : 1) : 2;
