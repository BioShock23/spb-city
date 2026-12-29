import { vectorLength } from '../../shared/math/vector-length.js';

export const TRAM_DOOR_Z = [-3.3, 1.9];

export const TRAM_DOOR_WIDTH = 1.2;

export function makeTramDoorLeaf(makeMesh) {
  const red = [0.25, 0.018, 0.016, 0.451];
  const cream = [0.58, 0.52, 0.39, 0.451];
  const dark = [0.05, 0.05, 0.055, 0.5];
  return makeMesh((mesh) => {
    const leafWidth = TRAM_DOOR_WIDTH / 2 - 0.01;
    mesh.box(0, 0.36, 0, 0.05, 0.92, leafWidth, red);
    mesh.box(0, 2.3, 0, 0.05, 0.2, leafWidth, cream);
    for (const side of [-1, 1]) {
      mesh.box(0, 1.28, side * (leafWidth / 2 - 0.045), 0.05, 1.02, 0.09, cream);
    }
    mesh.box(0, 1.28, 0, 0.06, 0.04, leafWidth, dark);
    mesh.box(-0.04, 1.05, 0.2, 0.03, 0.5, 0.03, dark);
  });
}

/** пассажиры: ждут, садятся, едут, выходят; двери */
export function createTramPassengers(env) {
  const people = [];
  const seats = [
    [0.34, -4.7],
    [-0.32, -2.2],
    [0.32, -1.1],
    [-0.32, 0.5],
    [0.34, 3.1],
    [-0.3, -5.3],
  ];
  const random = Math.random;
  const isNear = (tram) => tram.d < 150 && tram.sec;
  const carPoint = (tram, carIndex, along, side) => {
    const [x, y, yaw] = tram.sec[carIndex];
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    return [x + sin * along + cos * side, y + cos * along - sin * side, yaw];
  };
  const addPerson = (tram, state, x, y, extra) => {
    const person = {
      tr: tram,
      st: state,
      x,
      y,
      z: 0,
      yaw: 0,
      v: 0,
      h: 0.92 + random() * 0.14,
      c: random(),
      t: 0,
      k: (random() * 2) | 0,
      dz: TRAM_DOOR_Z[(random() * 2) | 0],
      ck: 0,
      ...extra,
    };
    people.push(person);
    return person;
  };
  function stepPassengers(dt, shouldReset) {
    if (shouldReset) {
      people.length = 0;
      return;
    }
    const riddenTram = env.ride();
    for (const tram of env.TR) {
      if (!tram.sec) {
        continue;
      }
      const isStopped = tram.wait > 1.5 && tram.v < 0.06;
      tram.dr = Math.max(0, Math.min(1, (tram.dr || 0) + (isStopped ? dt / 0.9 : -dt / 0.9)));
      if (!(!isNear(tram) || people.length > 34)) {
        if (!tram.no && tram.st - tram.s < 95 && tram.st - tram.s > 8 && tram.px !== tram.st) {
          tram.px = tram.st;
          const waitingCount = (2 + random() * 4) | 0;
          for (let i = 0; i < waitingCount; i++) {
            const s = tram.st - 6.5 + (random() - 0.6) * 9;
            const point = env.TR.at(tram, s);
            const ahead = env.TR.at(tram, s + 1);
            const span = vectorLength(ahead[0] - point[0], ahead[1] - point[1]) || 1;
            const nx = (ahead[1] - point[1]) / span;
            const ny = -(ahead[0] - point[0]) / span;
            let offset = Math.max(3.2, Math.min(6.5, tram.sd || 4)) + random() * 1.1;
            let px;
            let py;
            for (
              ;
              offset > 2.6 &&
              ((px = point[0] + nx * offset),
              (py = point[1] + ny * offset),
              !(!env.inB(px, py) && env.ground(px, py, tram.z + 2) !== null));
              offset -= 0.8
            ) {}
            if (!(offset <= 2.6)) {
              addPerson(tram, 'wait', px, py, {
                yaw: Math.atan2(-nx, -ny) + (random() - 0.5) * 1.4,
                s: offset,
              });
            }
          }
        }
        if (isStopped && tram.op !== tram.st) {
          tram.op = tram.st;
          tram.xt = 0;
          const alightCount = tram === riddenTram ? 0 : (1 + random() * 4) | 0;
          for (let i = 0; i < alightCount; i++) {
            addPerson(tram, 'in', 0, 0, {
              t: -i * 0.8,
              s: Math.max(3.4, Math.min(7, tram.sd || 4.5)) + random() * 1.5,
            });
          }
          if (tram === riddenTram) {
            for (const rider of people) {
              if (rider.st == 'ride' && random() < 0.5) {
                rider.st = 'in';
                rider.t = -random() * 1.5;
                rider.s = 4 + random() * 2;
              }
            }
          }
        }
        if (
          tram.wait > 0 &&
          tram.wait < 1.7 &&
          (tram.xt || 0) < 9 &&
          people.some(
            (person) =>
              person.tr === tram &&
              ((person.st == 'go' && vectorLength(person.x - tram.x, person.y - tram.y) < 16) || (person.st == 'in' && person.t >= 0)),
          )
        ) {
          tram.wait = 1.7;
          tram.xt = (tram.xt || 0) + dt;
        }
      }
    }
    for (let i = people.length - 1; i >= 0; i--) {
      const person = people[i];
      const tram = person.tr;
      const isTramAlive = env.TR.includes(tram) && tram.sec;
      person.t += dt;
      let target = null;
      if (person.st == 'wait') {
        person.v = 0;
        if (isTramAlive) {
          if (tram.dr > 0.9 && tram.px !== undefined && tram.wait > 0) {
            if (person.w === undefined) {
              person.w = 0.9 + random() * 1.6;
            }
            if ((person.w -= dt) < 0) {
              person.st = 'go';
              person.k = tram === env.ride() ? 0 : person.k;
            }
          } else if (person.t > 60) {
            person.st = 'walk';
          }
        } else {
          person.st = 'walk';
        }
      } else if (person.st == 'go') {
        if (!isTramAlive || (tram.dr < 0.3 && tram.wait <= 0)) {
          person.st = 'walk';
          continue;
        }
        const doorOutside = carPoint(tram, person.k, person.dz, 1.9);
        const doorStep = carPoint(tram, person.k, person.dz, 0.7);
        const doorInside = carPoint(tram, person.k, person.dz, 0);
        const cos = Math.cos(doorInside[2]);
        const sin = Math.sin(doorInside[2]);
        const dx = person.x - doorInside[0];
        const dy = person.y - doorInside[1];
        const alongOffset = dx * sin + dy * cos;
        target =
          Math.abs(alongOffset) > 0.3 && person.g !== 1 ? [doorOutside[0], doorOutside[1]] : ((person.g = 1), [doorStep[0], doorStep[1]]);
        if (person.g && dx * cos - dy * sin < 0.95) {
          const seat =
            tram === env.ride() &&
            seats.findIndex((spot, seatIndex) => !people.some((other) => other.st == 'ride' && other.sl == seatIndex));
          if (seat !== false && seat >= 0) {
            person.st = 'ride';
            person.sl = seat;
          } else {
            people.splice(i, 1);
          }
          continue;
        }
      } else if (person.st == 'ride') {
        if (tram !== env.ride() || !isTramAlive) {
          people.splice(i, 1);
          continue;
        }
        const [seatSide, seatAlong] = seats[person.sl];
        const point = carPoint(tram, 0, seatAlong, seatSide);
        person.x = point[0];
        person.y = point[1];
        person.yaw = point[2] + (person.c - 0.5) * 2.4;
        person.z = tram.z + 0.31;
        person.v = 0;
        person.hid = vectorLength(person.x - env.pl.x, person.y - env.pl.y) < 0.5;
        continue;
      } else if (person.st == 'in') {
        if (!isTramAlive) {
          people.splice(i, 1);
          continue;
        }
        const doorway = carPoint(tram, (person.k = tram === env.ride() ? 0 : person.k), person.dz, 0.7);
        if (person.t < 0 || tram.dr < 0.8) {
          person.hid = person.sl === undefined;
          if (!tram.wait || tram.wait <= 0) {
            people.splice(i, 1);
          } else if (!person.hid) {
            const [seatSide, seatAlong] = seats[person.sl];
            const point = carPoint(tram, 0, seatAlong, seatSide);
            person.x = point[0];
            person.y = point[1];
          }
          continue;
        }
        person.hid = 0;
        person.x = doorway[0];
        person.y = doorway[1];
        person.yaw = doorway[2] + Math.PI / 2;
        person.st = 'off';
        person.z = tram.z + 0.31;
        person.sl = undefined;
        person.q = carPoint(tram, person.k, person.dz, person.s);
        person.h0 = doorway[2];
        continue;
      } else if (person.st == 'off') {
        target = person.q;
        if (vectorLength(target[0] - person.x, target[1] - person.y) < 0.4) {
          person.st = 'walk';
        }
      } else {
        if (person.wk === undefined) {
          person.wk = 0;
          person.dir = (person.h0 ?? person.yaw + Math.PI / 2) + (random() < 0.5 ? Math.PI : 0);
        }
        person.wk += dt;
        target = [person.x + Math.sin(person.dir) * 3, person.y + Math.cos(person.dir) * 3];
        const distance = vectorLength(person.x - env.pl.x, person.y - env.pl.y);
        const isInFront = (person.x - env.pl.x) * Math.sin(env.pl.yaw) + (person.y - env.pl.y) * Math.cos(env.pl.yaw) > 0;
        if (distance > 90 || (person.wk > 12 && !isInFront) || person.wk > 70) {
          people.splice(i, 1);
          continue;
        }
      }
      if (target) {
        const dx = target[0] - person.x;
        const dy = target[1] - person.y;
        const distance = vectorLength(dx, dy) || 1;
        person.v += (1.15 + person.c * 0.35 - person.v) * Math.min(1, dt * 5);
        const step = Math.min(distance, person.v * dt);
        const heading = Math.atan2(dx, dy);
        person.x += (dx / distance) * step;
        person.y += (dy / distance) * step;
        person.yaw += Math.atan2(Math.sin(heading - person.yaw), Math.cos(heading - person.yaw)) * Math.min(1, dt * 7);
      }
      if ((person.ck -= dt) < 0) {
        person.ck = 0.25;
        const ground = env.ground(person.x, person.y, (person.z || 0) + 1.6);
        person.gz = (ground ?? 0.15) - 0.17;
        if (
          person.st == 'walk' &&
          (ground === null || env.inB(person.x + Math.sin(person.dir || 0) * 1.2, person.y + Math.cos(person.dir || 0) * 1.2))
        ) {
          if ((person.tn = (person.tn || 0) + 1) > 3) {
            people.splice(i, 1);
            continue;
          }
          person.dir += Math.PI * (person.tn & 1 ? 1 : 0.5);
        }
      }
      let groundZ = person.gz || 0;
      if (isTramAlive && (person.st == 'go' || person.st == 'off')) {
        const doorBase = carPoint(tram, person.k, person.dz, 0);
        const sideways = (person.x - doorBase[0]) * Math.cos(doorBase[2]) - (person.y - doorBase[1]) * Math.sin(doorBase[2]);
        groundZ += (tram.z + 0.31 - groundZ) * Math.max(0, Math.min(1, (1.75 - sideways) / 0.6));
      }
      person.z += (groundZ - person.z) * Math.min(1, dt * 10);
    }
    const doorLeaves = [];
    for (const tram of env.TR) {
      if (!tram.sec || tram.d > 260 || (tram.gr && !tram.dr)) {
        continue;
      }
      const openness = tram.dr || 0;
      const slide = openness * openness * (3 - 2 * openness) * (TRAM_DOOR_WIDTH / 2 - 0.04);
      for (let carIndex = 0; carIndex < 2; carIndex++) {
        for (const doorZ of TRAM_DOOR_Z) {
          for (const leafSide of [-1, 1]) {
            const point = carPoint(tram, carIndex, doorZ + leafSide * (TRAM_DOOR_WIDTH / 4 + slide), 1.295 + (slide > 0.01 ? 0.02 : 0));
            doorLeaves.push([point[0], point[1], tram.z + 0.06, (leafSide > 0, point[2]), tram.c]);
          }
        }
      }
    }
    env.putDoor(doorLeaves);
  }
  return {
    TP: people,
    step: stepPassengers,
  };
}
