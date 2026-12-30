import type { StationPlan } from './station-plan.ts';

/** ряд колонн с балкой колонной станции */
export const addColumns = ({ mesh, white, gold }: StationPlan, side: number) => {
  mesh.box(side * 5, 3.72, 0, 1.15, 0.55, 120, 1, white);
  mesh.box(side * 5, 3.66, 0, 1.25, 0.07, 120, 13, gold);
  mesh.box(side * 5, 4.2, 0, 1.3, 0.09, 120, 13, gold);
  for (let columnIndex = 0; columnIndex < 20; columnIndex++) {
    const columnZ = -57 + columnIndex * 6;
    mesh
      .lathe(
        side * 5,
        0,
        columnZ,
        [
          [0.72, 0],
          [0.72, 0.34],
          [0.62, 0.42],
          [0.6, 0.5],
        ],
        14,
        white,
        20,
      )
      .lathe(
        side * 5,
        0.5,
        columnZ,
        [
          [0.5, 0],
          [0.5, 2.75],
        ],
        15,
        white,
        28,
      )
      .lathe(
        side * 5,
        3.22,
        columnZ,
        [
          [0.5, 0],
          [0.56, 0.05],
          [0.56, 0.12],
          [0.52, 0.16],
          [0.7, 0.38],
          [0.74, 0.46],
        ],
        13,
        gold,
        20,
      );
  }
};
