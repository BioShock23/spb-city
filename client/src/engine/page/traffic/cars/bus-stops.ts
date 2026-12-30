import { hash01 } from '../../../shared/city/grid.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { laneOffset } from '../lanes.ts';
import type { TrafficCar } from './car-record.ts';

const { abs } = Math;

const smoothStep = (t: number) => t * t * (3 - 2 * t);

/** смещение к тротуару на подъезде к остановке и обратно */
export const busStopShift = (car: TrafficCar, s: number) => {
  const fromStop = s - car.busStop!.stopDistance;
  return car.busStop!.sideShift * smoothStep(clamp(fromStop < 0 ? 1 + (fromStop + 6) / 15 : 1 - (fromStop - 7) / 15, 0, 1));
};

/** назначает машине остановку впереди: автобусу любую, маршрутке часть из них */
export const findBusStop = (car: TrafficCar) => {
  let base = 0;
  for (const path of car.route) {
    for (const stopS of path.busStops || []) {
      const ahead = base + stopS - car.routeDistance - car.halfLength;
      const stopId = path.id + stopS / 10000;
      if (ahead > 6 && ahead < 70 && car.last !== stopId && (car.bus || hash01(stopS * 9, car.id) < 0.4)) {
        car.busStop = {
          stopDistance: base + stopS - car.halfLength,
          sideShift: clamp(path.a.r.w / 2 - 1.55 - abs(laneOffset(path.a.r, path.a.direction, 0)), 0, 2.1),
          id: stopId,
        };
        car.dwellTime = 0;
        return;
      }
    }
    base += path.len;
  }
};
