import { hash01 } from '../../../shared/city/grid.js';
import { clamp } from '../../../shared/math/scalar.js';
import { laneOffset } from '../lanes.js';

const { abs } = Math;

const smoothStep = (t) => t * t * (3 - 2 * t);

/** смещение к тротуару на подъезде к остановке и обратно */
export const busStopShift = (car, s) => {
  const fromStop = s - car.bs.o;
  return car.bs.k * smoothStep(clamp(fromStop < 0 ? 1 + (fromStop + 6) / 15 : 1 - (fromStop - 7) / 15, 0, 1));
};

/** назначает машине остановку впереди: автобусу любую, маршрутке часть из них */
export const findBusStop = (car) => {
  let base = 0;
  for (const path of car.rt) {
    for (const stopS of path.st || []) {
      const ahead = base + stopS - car.s - car.hl;
      const stopId = path.id + stopS / 10000;
      if (ahead > 6 && ahead < 70 && car.last !== stopId && (car.bus || hash01(stopS * 9, car.id) < 0.4)) {
        car.bs = {
          o: base + stopS - car.hl,
          k: clamp(path.a.r.w / 2 - 1.55 - abs(laneOffset(path.a.r, path.a.d, 0)), 0, 2.1),
          id: stopId,
        };
        car.dw = 0;
        return;
      }
    }
    base += path.len;
  }
};
