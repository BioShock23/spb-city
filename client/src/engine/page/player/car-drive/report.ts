import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import type { PlayerCar } from '../car-drive.ts';
import type { BodyFit } from './body-fit.ts';
import type { Cockpit } from './cockpit-build.ts';
import type { Contacts } from './contacts.ts';
import type { GatherCollision } from './gather-collision.ts';
import type { DrivingState } from './state.ts';

/** отладка: что мешает машине и чем занята езда */
export function createCarReport({ car, driving, contacts, gatherCollision, isWheelOverEdge, cockpit }: {
  car: PlayerCar;
  driving: DrivingState;
  contacts: Contacts;
  gatherCollision: GatherCollision;
  isWheelOverEdge: BodyFit['isWheelOverEdge'];
  cockpit: Cockpit;
}) {
  const carState = car.carState;
  const explainStuck = () => {
    gatherCollision(carState.x, carState.y, carState.g, 4);
    const report = [];
    for (let i = 0; i < contacts.wallCount; i++) {
      const offset = i * 4;
      const ax = contacts.wallSegments[offset];
      const ay = contacts.wallSegments[offset + 1];
      const dx = contacts.wallSegments[offset + 2] - ax;
      const dy = contacts.wallSegments[offset + 3] - ay;
      const t = clamp(((carState.x - ax) * dx + (carState.y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
      const distance = vectorLength(carState.x - ax - dx * t, carState.y - ay - dy * t);
      if (distance < 2.6) {
        report.push('стена ' + distance.toFixed(1) + ' дл ' + vectorLength(dx, dy).toFixed(1));
      }
    }
    for (let i = 0; i < contacts.obstacleCount; i++) {
      const offset = i * 8;
      const distance = vectorLength(contacts.obstacles[offset] - carState.x, contacts.obstacles[offset + 1] - carState.y);
      if (distance < contacts.obstacles[offset + 4] + 2.6) {
        report.push(
          ['столб', 'машина', 'ход'][contacts.obstacles[offset + 6]] + ' ' + distance.toFixed(1) + ' ' + contacts.obstacles[offset + 4],
        );
      }
    }
    if (isWheelOverEdge(carState.x, carState.y, carState.a, carState.g)) {
      report.push('край');
    }
    return (
      report.join('; ') +
      ' | v ' +
      carState.speed.toFixed(2) +
      ' ge ' +
      carState.gear +
      ' thr ' +
      carState.throttle.toFixed(2) +
      ' pd ' +
      (driving.pedestrianAhead < 100000000 ? driving.pedestrianAhead.toFixed(1) : '-') +
      ' cap ' +
      car.cap.toFixed(0) +
      ' sp ' +
      carState.slopePitch.toFixed(3) +
      ' h ' +
      contacts.hitKind
    );
  };
  const collectStats = () => ({
    stuckTime: driving.stuckTime,
    pedestrianAhead: driving.pedestrianAhead,
    cap: car.cap,
    speed: carState.speed,
    hit: car.hits,
    dist: car.dist,
    tris: cockpit.geometry ? cockpit.geometry.index!.count / 3 : 0,
    vert: cockpit.geometry ? cockpit.geometry.attributes.position.count : 0,
  });
  return { explainStuck, collectStats };
}
