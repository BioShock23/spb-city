import type { StationPlan } from './station-plan.ts';

/** арка прохода между соседними пилонами */
const addPassageArch = ({ mesh, white }: StationPlan, side: number, archZ: number) => {
  const archPoints = [];
  for (let step = 0; step <= 12; step++) {
    const angle = Math.PI * (1 - step / 12);
    archPoints.push([archZ + Math.cos(angle) * 1.3, 2.2 + Math.sin(angle) * 1.3]);
  }
  for (let archStep = 0; archStep < 12; archStep++) {
    const [from, to] = [archPoints[archStep], archPoints[archStep + 1]];
    for (const [faceX, faceDirection] of [
      [4.2, -side],
      [6.4, side],
    ]) {
      mesh.quad(
        [
          [side * faceX, from[1], from[0]],
          [side * faceX, to[1], to[0]],
          [side * faceX, 5.6, to[0]],
          [side * faceX, 5.6, from[0]],
        ],
        [faceDirection, 0, 0],
        14,
        white,
      );
    }
    const midAngle = ((archStep + 0.5) / 12) * Math.PI;
    mesh.quad(
      [
        [side * 4.2, from[1], from[0]],
        [side * 6.4, from[1], from[0]],
        [side * 6.4, to[1], to[0]],
        [side * 4.2, to[1], to[0]],
      ],
      [0, -Math.sin(midAngle), Math.cos(midAngle)],
      14,
      white,
      [
        [0, archStep * 0.34],
        [2.2, archStep * 0.34],
        [2.2, archStep * 0.34 + 0.34],
        [0, archStep * 0.34 + 0.34],
      ],
    );
  }
};

/** бра на пилоне */
const addSconce = ({ mesh, gold }: StationPlan, side: number, pylonZ: number) => {
  mesh
    .lathe(
      side * 4.12,
      2.6,
      pylonZ,
      [
        [0, -0.12],
        [0.1, 0],
        [0.14, 0.22],
        [0.1, 0.24],
      ],
      13,
      gold,
      14,
    )
    .lathe(
      side * 4.12,
      2.86,
      pylonZ,
      [
        [0.1, 0],
        [0.16, 0.08],
        [0.16, 0.2],
        [0, 0.3],
      ],
      4,
      [1, 0.86, 0.64],
      14,
    );
};

/** ряд пилонов с проходами пилонной станции */
export const addPylons = (station: StationPlan, side: number) => {
  const { mesh, white, gold } = station;
  for (let pylonIndex = 0; pylonIndex < 20; pylonIndex++) {
    const pylonZ = -57 + pylonIndex * 6;
    mesh.box(side * 5.3, 0, pylonZ, 2.2, 5.6, 3.4, 14, white);
    mesh.box(side * 5.3, 0, pylonZ, 2.32, 0.3, 3.52, 14, white);
    mesh.box(side * 5.3, 2.12, pylonZ, 2.26, 0.1, 3.46, 13, gold);
    addSconce(station, side, pylonZ);
    if (pylonIndex < 19) {
      addPassageArch(station, side, pylonZ + 3);
    }
  }
  mesh.box(side * 4.16, 4.22, 0, 0.14, 0.1, 120, 13, gold);
};
