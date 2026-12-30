import { trainDoorPositions } from '../kit.ts';
import type { StationPlan } from './station-plan.ts';

const shellColor = [0.16, 0.15, 0.14];

/** проём со створками, которые открываются вместе с поездом */
const addDoorway = ({ mesh, gold }: StationPlan, side: number, doorZ: number) => {
  for (const jambOffset of [-0.8, 0.8]) {
    mesh.box(side * 5.74, 0, doorZ + jambOffset, 0.3, 2.16, 0.1, 13, gold);
  }
  mesh.box(side * 5.74, 2.1, doorZ, 0.3, 0.12, 1.7, 13, gold);
  for (const leaf of [1, -1]) {
    mesh.box(side * 5.8, 0.01, doorZ + leaf * 0.38, 0.05, 2.1, 0.75, 29, [0.42, 0.43, 0.45], leaf);
    mesh.box(side * 5.765, 1, doorZ + leaf * 0.1, 0.02, 0.35, 0.05, 29, [0.55, 0.4, 0.14], leaf);
  }
};

/** простенок между дверями, с обеих сторон */
const addWallSegment = ({ mesh, white }: StationPlan, side: number, segmentStart: number, segmentEnd: number) => {
  for (const [wallX, facing] of [
    [5.68, -side],
    [5.9, side],
  ]) {
    mesh.quad(
      [
        [side * wallX, 0, segmentStart],
        [side * wallX, 0, segmentEnd],
        [side * wallX, 2.12, segmentEnd],
        [side * wallX, 2.12, segmentStart],
      ],
      [facing, 0, 0],
      facing == -side ? 1 : 9,
      facing == -side ? white : shellColor,
      [
        [segmentStart, 0],
        [segmentEnd, 0],
        [segmentEnd, 2.12],
        [segmentStart, 2.12],
      ],
    );
  }
};

/** названия станции над дверями */
const addStationNames = ({ mesh, gold }: StationPlan, side: number) => {
  for (let carIndex = 0; carIndex < 6; carIndex++) {
    const signZ = -49 + carIndex * 19.6;
    const signHalf = side * 2.6;
    mesh.quad(
      [
        [side * 5.65, 2.7, signZ - signHalf],
        [side * 5.65, 2.7, signZ + signHalf],
        [side * 5.65, 3.35, signZ + signHalf],
        [side * 5.65, 3.35, signZ - signHalf],
      ],
      [-side, 0, 0],
      8,
      gold,
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
  }
};

/** стена с дверями между залом и поездом на станции «горизонтальный лифт» */
export const addLiftSide = (station: StationPlan, side: number) => {
  const { mesh, white, gold, inset } = station;
  const sideX = (platformX: number) => side * (platformX - inset);
  mesh
    .quad(
      [
        [sideX(13.3), -1.25, -60],
        [sideX(13.3), -1.25, 60],
        [sideX(13.3), 3.6, 60],
        [sideX(13.3), 3.6, -60],
      ],
      [-side, 0, 0],
      9,
      shellColor,
    )
    .quad(
      [
        [sideX(9.5), 3.6, -60],
        [sideX(13.3), 3.6, -60],
        [sideX(13.3), 3.6, 60],
        [sideX(9.5), 3.6, 60],
      ],
      [0, -1, 0],
      9,
      shellColor,
    );
  let segmentStart = -60;
  for (const doorZ of [...trainDoorPositions, 99]) {
    addWallSegment(station, side, segmentStart, doorZ > 90 ? 60 : doorZ - 0.76);
    if (doorZ < 90) {
      addDoorway(station, side, doorZ);
    }
    segmentStart = doorZ + 0.76;
  }
  mesh.quad(
    [
      [side * 5.68, 2.12, -60],
      [side * 5.68, 2.12, 60],
      [side * 5.68, 4.3, 60],
      [side * 5.68, 4.3, -60],
    ],
    [-side, 0, 0],
    1,
    white,
  );
  mesh.quad(
    [
      [side * 5.9, 2.12, -60],
      [side * 5.9, 2.12, 60],
      [side * 5.9, 3.6, 60],
      [side * 5.9, 3.6, -60],
    ],
    [side, 0, 0],
    9,
    shellColor,
  );
  mesh.box(side * 5.6, 4.2, 0, 0.4, 0.12, 120, 13, gold);
  mesh.box(side * 5.45, 4.42, 0, 0.3, 0.06, 119, 4, [1, 0.87, 0.66]);
  mesh.box(side * 5.56, 4.32, 0, 0.5, 0.1, 119, 13, gold);
  addStationNames(station, side);
};
