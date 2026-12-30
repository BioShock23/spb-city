import { ESCALATOR_SLOPE, metroStationState, randomPassengerColors } from '../kit.ts';
import { ESCALATOR_SPACING } from './station-plan.ts';
import type { StationPlan } from './station-plan.ts';

/** поднимает точку по наклону эскалатора, который начинается у z = 64 */
const tiltUp = (vx: number, vy: number, vz: number) => [vx, vy + Math.max(0, vz - 64) * ESCALATOR_SLOPE, vz];

/** наклонный ход: свод и пол */
const addShaft = ({ mesh, white }: StationPlan) => {
  const escalatorVault = [];
  for (let vaultStep = 0; vaultStep <= 22; vaultStep++) {
    const vaultAngle = Math.PI * (1.06 - (vaultStep / 22) * 1.12);
    escalatorVault.push([Math.cos(vaultAngle) * 4.75, 1.6 + Math.sin(vaultAngle) * 3.5]);
  }
  mesh.sweep(escalatorVault, 64, 150, 18, white, 0, 1, 43, {
    transform: tiltUp,
  });
  mesh.sweep(
    [
      [-4.7, -0.3],
      [4.7, -0.3],
    ],
    64,
    150,
    9,
    [0.1, 0.1, 0.1],
    0,
    2,
    43,
    {
      transform: tiltUp,
    },
  );
};

/** обрамление входа в наклонный ход */
const addShaftPortal = ({ mesh, white }: StationPlan) => {
  const portalRing = [];
  for (let ringStep = 0; ringStep <= 22; ringStep++) {
    const ringAngle = Math.PI * (1.06 - (ringStep / 22) * 1.12);
    const inner = [Math.cos(ringAngle) * 4.75, 1.6 + Math.sin(ringAngle) * 3.5];
    const outer = [Math.cos(ringAngle) * 5.4, 3.4 + Math.sin(ringAngle) * 4.2];
    portalRing.push([inner, outer]);
  }
  for (const side of [1, -1]) {
    mesh.box(side * 4.8, 0, 63.96, 0.5, 1.05, 0.1, 1, white);
  }
  for (let ringStep = 0; ringStep < 22; ringStep++) {
    mesh.quad(
      [
        [...portalRing[ringStep][0], 63.9],
        [...portalRing[ringStep + 1][0], 63.9],
        [...portalRing[ringStep + 1][1], 63.9],
        [...portalRing[ringStep][1], 63.9],
      ],
      [0, 0, -1],
      1,
      white,
      [portalRing[ringStep][0], portalRing[ringStep + 1][0], portalRing[ringStep + 1][1], portalRing[ringStep][1]],
    );
  }
};

/** торшеры на балюстраде */
const addBalustradeLamps = ({ mesh, gold }: StationPlan, balustradeX: number) => {
  for (let lampNumber = 0; lampNumber < 15; lampNumber++) {
    const lampZ = 66 + lampNumber * 5.5;
    const lampBase = (lampZ - 64) * ESCALATOR_SLOPE + 0.86;
    mesh
      .lathe(
        balustradeX,
        lampBase,
        lampZ,
        [
          [0.12, 0],
          [0.05, 0.08],
          [0.035, 1.1],
          [0.09, 1.18],
        ],
        13,
        gold,
        10,
      )
      .lathe(
        balustradeX,
        lampBase + 1.18,
        lampZ,
        [
          [0.05, 0],
          [0.14, 0.03],
          [0.21, 0.1],
          [0.24, 0.2],
          [0.235, 0.3],
          [0.19, 0.39],
          [0.11, 0.45],
          [0, 0.47],
        ],
        4,
        [1, 0.85, 0.62],
        22,
      );
  }
};

/** балюстрады с поручнями */
const addBalustrades = (station: StationPlan) => {
  const { mesh } = station;
  for (const balustradeX of [-3.95, -1.3, 1.3, 3.95]) {
    const balustradeWidth = Math.abs(balustradeX) > 3 ? 1.3 : 1.45;
    mesh
      .sweep(
        [
          [balustradeX - balustradeWidth / 2, -0.2],
          [balustradeX - balustradeWidth / 2, 0.86],
          [balustradeX + balustradeWidth / 2, 0.86],
          [balustradeX + balustradeWidth / 2, -0.2],
        ],
        63.4,
        150,
        11,
        [0.3, 0.15, 0.07],
        balustradeX,
        -3,
        43,
        {
          transform: tiltUp,
          flat: 1,
        },
      )
      .sweep(
        [
          [balustradeX - balustradeWidth / 2 + 0.02, 0.86],
          [balustradeX - balustradeWidth / 2 + 0.02, 0.95],
          [balustradeX - balustradeWidth / 2 + 0.12, 0.95],
          [balustradeX - balustradeWidth / 2 + 0.12, 0.86],
        ],
        63.3,
        150,
        5,
        [0.025, 0.025, 0.028],
        balustradeX - balustradeWidth / 2 + 0.07,
        -3,
        43,
        {
          transform: tiltUp,
          flat: 1,
        },
      )
      .sweep(
        [
          [balustradeX + balustradeWidth / 2 - 0.12, 0.86],
          [balustradeX + balustradeWidth / 2 - 0.12, 0.95],
          [balustradeX + balustradeWidth / 2 - 0.02, 0.95],
          [balustradeX + balustradeWidth / 2 - 0.02, 0.86],
        ],
        63.3,
        150,
        5,
        [0.025, 0.025, 0.028],
        balustradeX + balustradeWidth / 2 - 0.07,
        -3,
        43,
        {
          transform: tiltUp,
          flat: 1,
        },
      );
    mesh.box(balustradeX, -0.1, 63.36, balustradeWidth, 0.95, 0.1, 5, [0.3, 0.3, 0.32]);
    if (Math.abs(balustradeX) < 3) {
      addBalustradeLamps(station, balustradeX);
    }
  }
};

/** ступени одной ленты, direction 1 едет вниз */
const addSteps = ({ mesh }: StationPlan, laneX: number, direction: number) => {
  for (let stepIndex = -1; stepIndex < 215; stepIndex++) {
    const stepZ = 64 + stepIndex * 0.4;
    const stepY = stepIndex * 0.4 * ESCALATOR_SLOPE;
    const riser = 0.4 * ESCALATOR_SLOPE;
    mesh.quad(
      [
        [laneX - 0.6, stepY, stepZ],
        [laneX + 0.6, stepY, stepZ],
        [laneX + 0.6, stepY, stepZ + 0.42],
        [laneX - 0.6, stepY, stepZ + 0.42],
      ],
      [0, 1, 0],
      10,
      [0.3, 0.31, 0.33],
      [
        [0, 0],
        [1.2, 0],
        [1.2, 0.42],
        [0, 0.42],
      ],
      direction,
    );
    mesh.quad(
      [
        [laneX - 0.6, stepY - riser, stepZ],
        [laneX + 0.6, stepY - riser, stepZ],
        [laneX + 0.6, stepY, stepZ],
        [laneX - 0.6, stepY, stepZ],
      ],
      [0, 0, -1],
      10,
      [0.16, 0.165, 0.18],
      [
        [0, 0],
        [1.2, 0],
        [1.2, riser],
        [0, riser],
      ],
      direction,
    );
  }
};

/** пассажиры на ленте */
const addRiders = ({ mesh }: StationPlan, laneX: number, direction: number) => {
  for (let riderIndex = 0; riderIndex < 9; riderIndex++) {
    const riderOffset = (riderIndex + metroStationState.stationRandom() * 0.6) * 7.5;
    if (!(metroStationState.stationRandom() < 0.2)) {
      mesh.man(
        laneX + direction * (metroStationState.stationRandom() < 0.8 ? 0.26 : -0.2),
        0,
        64,
        direction > 0 ? 0 : Math.PI,
        randomPassengerColors(),
        {
          materialId: 19,
          a: (direction > 0 ? 1 : -1) * (riderOffset + 1),
          scale: 0.94 + metroStationState.stationRandom() * 0.1,
        },
      );
    }
  }
};

/** эскалаторы: наклонный ход, балюстрады, ступени и пассажиры */
export const addEscalators = (station: StationPlan) => {
  addShaft(station);
  addShaftPortal(station);
  addBalustrades(station);
  for (const laneX of [-ESCALATOR_SPACING, 0, ESCALATOR_SPACING]) {
    station.mesh.box(laneX, -0.02, 63.2, 1.18, 0.035, 1.7, 5, [0.33, 0.34, 0.36]);
    const direction = laneX < -1 ? 1 : -1;
    addSteps(station, laneX, direction);
    addRiders(station, laneX, direction);
  }
};
