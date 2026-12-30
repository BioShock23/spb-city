import type { StationPlan } from './station-plan.ts';

/** своды зала с рёбрами и стена над переходом к эскалаторам */
export const addVaults = ({ mesh, white, gold, isLift, isSingleVault, endWallHeight }: StationPlan) => {
  const vaultRadius = isLift ? 5.7 : 5;
  const centralVault = [];
  for (let vaultStep = 0; vaultStep <= 26; vaultStep++) {
    const vaultAngle = Math.PI * (1 - vaultStep / 26);
    centralVault.push([Math.cos(vaultAngle) * vaultRadius, 4.25 + Math.sin(vaultAngle) * 2.5]);
  }
  if (!isSingleVault) {
    mesh.sweep(centralVault, -60, 60, 3, white, 0, 2, 20);
  }
  const endVault = [];
  for (let endStep = 0; endStep <= 26; endStep++) {
    const endAngle = Math.PI * (1 - endStep / 26);
    endVault.push([Math.cos(endAngle) * 5, 4.25 + Math.sin(endAngle) * 2.5]);
  }
  mesh.sweep(endVault, 60, 64, 3, white, 0, 2, 1);
  if (isSingleVault) {
    const bigVault = [];
    for (let bigStep = 0; bigStep <= 40; bigStep++) {
      const bigAngle = Math.PI * (1 - bigStep / 40);
      bigVault.push([Math.cos(bigAngle) * 13.3, 3.3 + Math.sin(bigAngle) * 4]);
    }
    mesh.sweep(bigVault, -60, 60, 3, white, 0, 1, 20);
    for (let ribIndex = 0; ribIndex < 21; ribIndex++) {
      const ribZ = -60 + ribIndex * 6;
      mesh.sweep(
        bigVault.map(([ribX, ribY]) => [ribX * 0.994, 3.3 + (ribY - 3.3) * 0.985]),
        ribZ - 0.16,
        ribZ + 0.16,
        13,
        gold,
        0,
        1,
        1,
      );
    }
  }
  if (isSingleVault || isLift) {
    for (let endStep = 0; endStep < 26; endStep++) {
      const pointA = endVault[endStep];
      const pointB = endVault[endStep + 1];
      mesh.quad(
        [
          [pointA[0], pointA[1], 59.94],
          [pointB[0], pointB[1], 59.94],
          [pointB[0], endWallHeight, 59.94],
          [pointA[0], endWallHeight, 59.94],
        ],
        [0, 0, -1],
        1,
        white,
        [pointA, pointB, [pointB[0], endWallHeight], [pointA[0], endWallHeight]],
      );
    }
  }
  if (!isSingleVault) {
    for (let ribIndex = 0; ribIndex < 21; ribIndex++) {
      const ribZ = -60 + ribIndex * 6;
      const ribProfile = [];
      for (let ribStep = 0; ribStep <= 20; ribStep++) {
        const ribAngle = Math.PI * (1 - ribStep / 20);
        ribProfile.push([Math.cos(ribAngle) * (vaultRadius - 0.07), 4.25 + Math.sin(ribAngle) * 2.42]);
      }
      mesh.sweep(ribProfile, ribZ - 0.16, ribZ + 0.16, 13, gold, 0, 2, 1);
    }
  }
};

/** люстры вдоль зала */
export const addChandeliers = ({ mesh, gold, isSingleVault }: StationPlan) => {
  for (let chandelierIndex = 0; chandelierIndex < 20; chandelierIndex++) {
    const chandelierZ = -57 + chandelierIndex * 6;
    mesh
      .lathe(
        0,
        5,
        chandelierZ,
        [
          [0.02, isSingleVault ? 2.3 : 1.75],
          [0.02, 0.3],
          [0.1, 0.26],
          [0.1, 0.2],
        ],
        13,
        gold,
        8,
      )
      .lathe(
        0,
        5,
        chandelierZ,
        [
          [1.02, 0],
          [1.08, 0.06],
          [1.02, 0.16],
          [0.96, 0.16],
        ],
        13,
        gold,
        28,
      )
      .lathe(
        0,
        5,
        chandelierZ,
        [
          [0.1, -0.02],
          [0.99, -0.02],
          [1, 0.04],
        ],
        4,
        [1, 0.86, 0.64],
        28,
      );
  }
};
