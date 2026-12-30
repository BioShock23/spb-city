import type { StationPlan } from './station-plan.ts';

/** край платформы, полотно, рельсы и контактный рельс */
export const addTrackBed = ({ mesh, inset }: StationPlan, side: number) => {
  const sideX = (platformX: number) => side * (platformX - inset);
  mesh.quad(
    [
      [sideX(9.5), -1.25, -60],
      [sideX(9.5), -1.25, 60],
      [sideX(9.5), 0, 60],
      [sideX(9.5), 0, -60],
    ],
    [side, 0, 0],
    9,
    [0.2, 0.2, 0.2],
  );
  mesh.quad(
    [
      [sideX(9.5), -1.25, -400],
      [sideX(13.3), -1.25, -400],
      [sideX(13.3), -1.25, 400],
      [sideX(9.5), -1.25, 400],
    ],
    [0, 1, 0],
    9,
    [0.13, 0.12, 0.11],
    [
      [0, -400],
      [3.8, -400],
      [3.8, 400],
      [0, 400],
    ],
  );
  for (const railOffset of [-0.76, 0.76]) {
    mesh.box(sideX(11.35) + railOffset, -1.25, 0, 0.07, 0.16, 800, 5, [0.4, 0.4, 0.42]);
  }
  mesh.box(sideX(12.9), -0.95, 0, 0.12, 0.14, 800, 5, [0.35, 0.28, 0.08]);
};

/** путевая стена с названиями станции и полоса у края платформы */
export const addTrackWall = ({ mesh, white, gold, inset }: StationPlan, side: number) => {
  const sideX = (platformX: number) => side * (platformX - inset);
  mesh.quad(
    [
      [sideX(13.3), -1.25, -60],
      [sideX(13.3), -1.25, 60],
      [sideX(13.3), 3.3, 60],
      [sideX(13.3), 3.3, -60],
    ],
    [-side, 0, 0],
    1,
    white,
  );
  mesh.box(sideX(13.2), 3.2, 0, 0.25, 0.16, 120, 13, gold);
  mesh.box(sideX(13.24), 0.95, 0, 0.14, 0.07, 120, 13, gold);
  for (let carIndex = 0; carIndex < 6; carIndex++) {
    const signZ = -50 + carIndex * 20;
    const signHalf = side * 3.4;
    mesh.quad(
      [
        [side * 13.26, 1.5, signZ - signHalf],
        [side * 13.26, 1.5, signZ + signHalf],
        [side * 13.26, 2.35, signZ + signHalf],
        [side * 13.26, 2.35, signZ - signHalf],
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
  mesh.quad(
    [
      [side * 8.78, 0.006, -60],
      [side * 8.96, 0.006, -60],
      [side * 8.96, 0.006, 60],
      [side * 8.78, 0.006, 60],
    ],
    [0, 1, 0],
    16,
    [0.85, 0.82, 0.72],
  );
};

/** свод над путями и ряды светильников под ним */
export const addSideVault = ({ mesh, layout, white, gold, isLift, isSingleVault, isPylon }: StationPlan, side: number) => {
  if (layout == 'col' || isPylon) {
    const vaultProfile = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      vaultProfile.push([side * (5 + 8.3 * t), 4.25 + 1.55 * Math.sin(Math.PI * t) - 0.95 * t]);
    }
    mesh.sweep(vaultProfile, -60, 60, 3, white, side * 9, 0, 20);
  }
  if (!isLift && !isSingleVault) {
    mesh.box(side * 8.4, 5.36, 0, 0.34, 0.07, 119, 4, [1, 0.87, 0.66]);
    mesh.box(side * 8.4, 5.42, 0, 0.5, 0.12, 119, 13, gold);
  }
  if (isSingleVault) {
    mesh.box(side * 12.7, 3.62, 0, 0.3, 0.07, 119, 4, [1, 0.87, 0.66]);
    mesh.box(side * 12.8, 3.45, 0, 0.7, 0.16, 119, 13, gold);
  }
};
