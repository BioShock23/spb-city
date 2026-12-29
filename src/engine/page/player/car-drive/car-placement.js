import { vectorLength } from '../../../shared/math/vector-length.js';
import { pushCircleOut } from './contacts.js';
import { CAR_TOP_SPEED } from './state.js';

/** где стоит машина: появление, возврат на дорогу, парковка и выход из неё */
export function createCarPlacement({ game, car, driving, contacts, gatherCollision, findSpawnSpot, view, cockpit, sound }) {
  const { pl: player } = game;
  const carState = car.D;
  const resetCarAt = (spot) => {
    carState.x = spot[0];
    carState.y = spot[1];
    carState.a = spot[2];
    carState.g = spot[3];
    carState.v =
      carState.vl =
      carState.w =
      carState.st =
      carState.ax =
      carState.p =
      carState.pv =
      carState.r =
      carState.rv =
      carState.h =
      carState.hv =
      carState.sp =
      carState.sr =
        0;
    carState.ge = 1;
    carState.rpm = 900;
    carState.look = 0;
    driving.sinceLookTime = 9;
    player.yaw = driving.lastYaw = carState.a;
    player.pitch = -0.09;
    driving.safeX = carState.x;
    driving.safeY = carState.y;
    driving.safeHeading = carState.a;
    driving.safeGround = carState.g;
    driving.safeDistance = 0;
    driving.stuckTime = 0;
    car.stuck = false;
    car.sig = 0;
    view.syncPlayerToCar();
  };
  const clearTraffic = (spot) => {
    for (let i = game.cars.length - 1; i >= 0; i--) {
      if (vectorLength(game.cars[i].x - spot[0], game.cars[i].y - spot[1]) < 11) {
        game.cars.splice(i, 1);
      }
    }
  };
  const removeParkedCar = () => {
    if (car.pk) {
      const parkedIndex = game.still.indexOf(car.pk);
      if (parkedIndex >= 0) {
        game.still.splice(parkedIndex, 1);
      }
      car.pk = null;
    }
  };
  const leaveParkedCar = () => {
    removeParkedCar();
    car.pk = {
      x: carState.x,
      y: carState.y,
      z: carState.g - 0.15,
      yaw: carState.a,
      k: 9,
      c: car.c,
      lit: 0,
      on: 1,
    };
    game.still.push(car.pk);
  };
  const place = (x, y, heading, ground) => {
    const parkedCar = car.pk;
    let spot = null;
    if (parkedCar && vectorLength(parkedCar.x - x, parkedCar.y - y) < 40 && Math.abs(parkedCar.z + 0.15 - ground) < 3) {
      spot = [parkedCar.x, parkedCar.y, parkedCar.yaw, parkedCar.z + 0.15];
    } else {
      spot = findSpawnSpot(x, y, heading, ground);
    }
    if (!spot) {
      return false;
    }
    removeParkedCar();
    clearTraffic(spot);
    resetCarAt(spot);
    car.on = true;
    car.ph = 0;
    car.cap = CAR_TOP_SPEED;
    driving.lastBumpCell = 0;
    return true;
  };
  const returnToRoad = () => {
    const spot =
      findSpawnSpot(carState.x, carState.y, carState.a, carState.g, 4) ||
      findSpawnSpot(driving.safeX, driving.safeY, driving.safeHeading, driving.safeGround);
    if (!spot) {
      game.toast('Рядом нет дороги');
      return false;
    }
    clearTraffic(spot);
    resetCarAt(spot);
    game.ui();
    return true;
  };
  const leave = () => {
    if (car.on) {
      car.on = false;
      car.stuck = false;
      car.sig = 0;
      carState.v = 0;
      leaveParkedCar();
      cockpit.setVisible(false);
      sound.update(0);
    }
  };
  /** место рядом с машиной, куда выходит водитель */
  const findExitSpot = () => {
    let bestScore = 1000000000;
    let bestSpot = null;
    const sinHeading = Math.sin(carState.a);
    const cosHeading = Math.cos(carState.a);
    for (const sideways of [1.75, -1.75, 2.6, -2.6, 3.6, -3.6, 4.8, -4.8]) {
      for (const forward of [0.3, -1.4, 2, -2.6, 3.2]) {
        const x = carState.x + cosHeading * sideways + sinHeading * forward;
        const y = carState.y - sinHeading * sideways + cosHeading * forward;
        const ground = game.ground(x, y, carState.g + 0.6);
        if (
          ground === null ||
          Math.abs(ground - carState.g) > 0.5 ||
          game.inB(x, y) ||
          (gatherCollision(x, y, carState.g, 2), pushCircleOut(contacts, x, y, 0.42))
        ) {
          continue;
        }
        const score = Math.abs(sideways) * 1.3 + Math.abs(forward) * 0.4 + (game.onR(x, y) ? 6 : 0) + (sideways < 0 ? 0.3 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestSpot = [x, y, ground];
        }
      }
    }
    return bestSpot || [carState.x, carState.y, carState.g];
  };
  const drop = () => {
    car.on = false;
    cockpit.setVisible(false);
    sound.update(0);
  };
  return { place, returnToRoad, leave, findExitSpot, drop };
}
