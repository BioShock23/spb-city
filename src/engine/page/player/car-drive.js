import { hooks } from '../../../game.js';
import { createBodyFit } from './car-drive/body-fit.js';
import { createCarPlacement } from './car-drive/car-placement.js';
import { createCarSound } from './car-drive/car-sound.js';
import { createCockpit } from './car-drive/cockpit-build.js';
import { createCockpitDrawing } from './car-drive/cockpit-draw.js';
import { createContacts, pushCircleOut } from './car-drive/contacts.js';
import { createDriverView } from './car-drive/driver-view.js';
import { createCollisionGatherer } from './car-drive/gather-collision.js';
import { createCarReport } from './car-drive/report.js';
import { createSpawnSpotFinder } from './car-drive/spawn-spot.js';
import { CAR_TOP_SPEED, createCarState, createDrivingState } from './car-drive/state.js';
import { createCarStep } from './car-drive/step-car.js';
import { createWallsOffRoads } from './car-drive/wall-gaps.js';

/** машина игрока: появление, столкновения, езда, камера, салон, звук */
export function createPlayerCar(game) {
  const carState = createCarState();
  const car = {
    carState,
    on: false,
    // салон готов
    isReady: false,
    // поворотник: 0 выключен, 4 левый, 2 правый
    turnSignal: 0,
    stuck: false,
    // текущий предел скорости
    cap: CAR_TOP_SPEED,
    mesh: null,
    dist: 0,
    hits: 0,
    // наша машина, оставленная на стоянке
    parkedCar: null,
    colorSeed: 0.65,
    phase: 0,
  };
  const driving = createDrivingState();
  const contacts = createContacts();
  const getWallsOffRoads = createWallsOffRoads(game);
  const gatherCollision = createCollisionGatherer({ game, car, contacts, getWallsOffRoads });
  const fit = createBodyFit({ game, contacts, gatherCollision });
  hooks.crash.connect({
    gather: gatherCollision,
    press: (x, y, radius) => {
      const hit = pushCircleOut(contacts, x, y, radius);
      return [hit, contacts.pushX, contacts.pushY, contacts.hitOwner];
    },
    game,
    parked: () => car.parkedCar,
  });
  const view = createDriverView({ game, carState });
  const sound = createCarSound({ game, car });
  const cockpit = createCockpit({ game, car, getWallsOffRoads });
  const drawing = createCockpitDrawing({ game, car, view, cockpit, sound });
  const findSpawnSpot = createSpawnSpotFinder({ game, canPlaceCar: fit.canPlaceCar });
  const placement = createCarPlacement({ game, car, driving, contacts, gatherCollision, findSpawnSpot, view, cockpit, sound });
  const report = createCarReport({ car, driving, contacts, gatherCollision, isWheelOverEdge: fit.isWheelOverEdge, cockpit });

  car.park = placement.parkNear;
  car.board = placement.board;
  car.changeVehicle = () => {
    placement.resetCarAt([carState.x, carState.y, carState.a, carState.g]);
    hooks.car.changeVehicle();
    game.updateHud();
  };
  car.back = placement.returnToRoad;
  car.leave = placement.leave;
  car.stand = placement.findExitSpot;
  car.drop = placement.drop;
  car.hit = (x, y, heading, ground = carState.g) => fit.hitAt(x, y, heading, ground);
  car.step = createCarStep({ game, car, driving, contacts, gatherCollision, bodyFit: fit, view, sound });

  car.aimCamera = view.aimCamera;
  car.own = view.reportOwnMotion;
  car.look = () => {
    driving.sinceLookTime = 0;
  };

  car.prep = cockpit.prepare;
  car.build = cockpit.buildTime;
  car.hide = () => cockpit.setVisible(false);
  car.draw = drawing.draw;
  car.updateViewProjection = drawing.updateViewProjection;

  car.horn = sound.honk;
  car.stepSound = sound.step;
  car.sigSet = (signalMode) => {
    car.turnSignal = car.turnSignal == signalMode ? 0 : signalMode;
    driving.hasSteeredIntoTurn = 0;
  };

  car.explainStuck = report.explainStuck;
  car.stats = report.collectStats;
  return car;
}
