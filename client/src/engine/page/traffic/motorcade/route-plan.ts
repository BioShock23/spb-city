import { roadNet } from '../../../shared/driving/roads.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { MOTORCADE_SPACING, motorcadeLineup } from './lineup.ts';
import type { GraphArc, GraphEdge } from '../cars/road-nodes.ts';
import type { CarPath } from '../cars/path-geometry.ts';
import type { NextArc } from '../cars/car-record.ts';
import type { CarTraffic } from '../cars.ts';
import type { MotorcadePlayer } from '../motorcade.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { RoadChoice } from './road-choice.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

const { sin, cos, max, min } = Math;

/** улица игрока, путь кортежа, место первой машины и выбор следующих улиц */
export interface RoutePlan {
  arc: GraphArc;
  route: CarPath[];
  leadS: number;
  followRoute: (lane: CarPath) => NextArc | null;
}

interface RoutePlannerParts {
  traffic: CarTraffic;
  player: MotorcadePlayer;
  nearbyRoads: () => Road[];
  roadChoice: RoadChoice;
}

/** маршрут кортежа: улица возле игрока, подъезд к ней и продолжение */
export const createRoutePlanner = ({ traffic, player, nearbyRoads, roadChoice }: RoutePlannerParts) => {
  const { isMajorRoad, roadRank, isAlongTramTrack, reachableLength, bestAdjacentArc } = roadChoice;

  const findEdgeNearPlayer = (isFacingPlayer: Flag | undefined, searchRadius: number) => {
    let bestScore = isFacingPlayer ? 170 : 110;
    let bestEdge = null;
    for (const road of nearbyRoads()) {
      if (isMajorRoad(road) && roadNet.directions(road).length) {
        for (const edge of traffic.edges(road)) {
          for (let s = 0; s <= edge.len; s += 20) {
            const arc = traffic.arcOf(edge, roadNet.permits(edge.r, 1) ? 1 : -1);
            const lane = traffic.lane(arc, -1);
            const point = traffic.pos(
              {
                route: [lane],
              },
              min(s, lane.len),
            );
            const distance = vectorLength(point[0] - player.x, point[1] - player.y);
            const score = distance - roadRank(road) * 22;
            if (distance < searchRadius && score < bestScore && edge.len > 25 && !isAlongTramTrack(arc)) {
              bestScore = score;
              bestEdge = edge;
            }
          }
        }
      }
    }
    return bestEdge;
  };

  /** разрешённые направления, первым навстречу взгляду игрока или вдоль него */
  const directionsAlong = (edge: GraphEdge, isFacingPlayer: Flag | undefined) => {
    const heading = traffic.headAt(edge, 1);
    const againstView = heading[0] * sin(player.yaw) + heading[1] * cos(player.yaw) > 0 ? -1 : 1;
    return roadNet.directions(edge.r, isFacingPlayer ? againstView : -againstView);
  };

  /** улицы от места появления до улицы игрока; null, если подъезд или продолжение коротки */
  const collectApproach = (arc: GraphArc, leadDistance: number) => {
    let approachLength = arc.len / 2;
    const arcs = [arc];
    for (; approachLength < leadDistance + MOTORCADE_SPACING * motorcadeLineup.length && arcs.length < 40;) {
      const previousArc = bestAdjacentArc(arcs[0], 1);
      if (!previousArc || arcs.includes(previousArc)) {
        break;
      }
      arcs.unshift(previousArc);
      approachLength += previousArc.len;
    }
    return approachLength < 150 || reachableLength(arc, 400, 40, new Set()) < 120 ? null : arcs;
  };

  /** общий для всех машин выбор следующей улицы, чтобы кортеж не разъехался */
  const createFollowing = (arcs: GraphArc[]) => {
    const nextByArc = new Map<GraphArc, GraphArc | null>();
    return (lane: CarPath): NextArc | null => {
      const arc = lane.a;
      if (!nextByArc.has(arc)) {
        const index = arcs.indexOf(arc);
        nextByArc.set(arc, index >= 0 && index < arcs.length - 1 ? arcs[index + 1] : bestAdjacentArc(arc));
      }
      const following = nextByArc.get(arc);
      return following ? [following, 0] : null;
    };
  };

  const connectArcs = (arcs: GraphArc[]) => {
    const route = [traffic.lane(arcs[0], -1)];
    for (let i = 1; i < arcs.length; i++) {
      const lane = traffic.lane(arcs[i], -1);
      route.push(traffic.connectLanes(route[route.length - 1], lane)!, lane);
    }
    return route;
  };

  /** место первой машины: за leadDistance метров до середины улицы игрока */
  const leaderStart = (route: CarPath[], arc: GraphArc, leadDistance: number) => {
    let centerS = 0;
    const centerIndex = route.indexOf(traffic.lane(arc, -1));
    for (let i = 0; i < centerIndex; i++) {
      centerS += route[i].len;
    }
    centerS += route[centerIndex].len / 2;
    return max(MOTORCADE_SPACING * motorcadeLineup.length + 4, centerS - leadDistance);
  };

  const planAlong = (arc: GraphArc, leadDistance: number) => {
    const arcs = collectApproach(arc, leadDistance);
    if (!arcs) {
      return null;
    }
    const route = connectArcs(arcs);
    const leadS = leaderStart(route, arc, leadDistance);
    const routeLength = route.reduce((total, path) => total + path.len, 0);
    return routeLength < leadS + 4 ? null : { arc, route, leadS, followRoute: createFollowing(arcs) };
  };

  return function planRoute(isFacingPlayer: Flag | undefined, searchRadius: number, leadDistance: number) {
    const edge = findEdgeNearPlayer(isFacingPlayer, searchRadius);
    if (!edge) {
      return null;
    }
    for (const direction of directionsAlong(edge, isFacingPlayer)) {
      const plan = planAlong(traffic.arcOf(edge, direction), leadDistance);
      if (plan) {
        return plan;
      }
    }
    return null;
  };
};
