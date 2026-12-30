import { PI, abs, cos, max, min, sin, sqrt } from '../car-interior.ts';
import { blackPlastic } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addRevolved, addSurface } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

function addCushion(mesh: CockpitMesh, seatX: number, seatZ: number, seatHalfWidth: number) {
  const flatUv = [0, 0, 1, 1];
  setPaint(mesh, [0.13, 0.085, 0.058], 1);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const across = u * 2 - 1;
      const edgeFalloff = 1 - abs(across) ** 6;
      return [
        seatX + across * seatHalfWidth,
        0.46 + 0.115 * edgeFalloff ** 0.5 + 0.03 * v - 0.018 * (1 - across * across) * sin(v * PI),
        seatZ - 0.28 + v * 0.54,
      ];
    },
    16,
    8,
    flatUv,
  );
  addSurface(
    mesh,
    (u: number, v: number) => {
      const angle = u * PI;
      const edgeFalloff = 1 - abs(v * 2 - 1) ** 6;
      return [
        seatX + (v * 2 - 1) * seatHalfWidth,
        0.42 + (sin(angle - PI / 2) * 0.5 + 0.5) * (0.04 + 0.115 * edgeFalloff ** 0.5),
        seatZ - 0.28 - 0.04 * cos(angle - PI / 2) * edgeFalloff,
      ];
    },
    6,
    12,
    [0, 2.5, 1, 2.5],
  );
  for (const side of [-1, 1]) {
    addSurface(
      mesh,
      (u: number, v: number) => [seatX + side * (seatHalfWidth + 0.008 * sin(u * PI)), 0.38 + u * (0.082 + 0.03 * v), seatZ - 0.285 + v * 0.545],
      4,
      1,
      [0, 2.5, 1, 2.5],
    );
  }
  addSurface(mesh, (u: number, v: number) => [seatX + (u * 2 - 1) * seatHalfWidth, 0.38 + v * 0.06, seatZ - 0.272], 1, 1, [0, 2.5, 1, 2.5]);
  setPaint(mesh, [0.03, 0.03, 0.033], 0);
  addBeveledBox(mesh, [seatX, 0.365, seatZ - 0.01], [seatHalfWidth - 0.012, 0.026, 0.26], 0.012);
  for (const side of [-1, 1]) {
    setPaint(mesh, [0.1, 0.1, 0.105], 3);
    addBeveledBox(mesh, [seatX + side * (seatHalfWidth - 0.05), 0.318, seatZ], [0.014, 0.026, 0.27], 0.006);
  }
}

function addBackrest(mesh: CockpitMesh, seatX: number, seatZ: number, seatHalfWidth: number) {
  const softSign = (amount: number) => abs(amount) ** 0.45 * Math.sign(amount);
  const stripeUv = (u: number, v: number, point: number[]) => [(point[0] - seatX + seatHalfWidth) / (2 * seatHalfWidth), sin(u * 2 * PI) < 0.05 ? v : 2.5];
  setPaint(mesh, [0.13, 0.085, 0.058], 1);
  const backrestZ = (y: number) => seatZ + 0.2 + (y - 0.55) * 0.32;
  addSurface(
    mesh,
    (u: number, v: number) => {
      const angle = u * 2 * PI;
      const capShrink = v < 0.86 ? 1 : sqrt(max(0, 1 - ((v - 0.86) / 0.14) ** 2));
      const y = v < 0.86 ? 0.44 + (v / 0.86) * 0.56 : 1 + sin((((v - 0.86) / 0.14) * PI) / 2) * 0.055;
      const capWidth = max(capShrink, 0.001);
      const sideCurve = softSign(cos(angle));
      const frontCurve = softSign(sin(angle));
      return [
        seatX + sideCurve * (seatHalfWidth - 0.02 * v * v) * (0.6 + 0.4 * capWidth),
        y,
        backrestZ(y) +
          0.01 +
          frontCurve * (frontCurve < 0 ? 0.075 : 0.055) * capWidth +
          (frontCurve < 0 ? 0.018 * (1 - sideCurve * sideCurve) * sin(min(1, v * 1.1) * PI) : 0),
      ];
    },
    32,
    16,
    stripeUv,
  );
  setPaint(mesh, [0.1, 0.065, 0.045], 1);
  mesh.partTransform = makeTransform([seatX, 0.72, backrestZ(0.72) + 0.066], 0.31);
  addBeveledBox(mesh, [0, 0, 0], [seatHalfWidth - 0.05, 0.11, 0.007], 0.007);
  mesh.partTransform = null;
  setPaint(mesh, blackPlastic, 0);
  mesh.partTransform = makeTransform(
    [seatX + Math.sign(seatX) * (seatHalfWidth + 0.012), 0.45, seatZ + 0.2],
    0,
    (Math.sign(seatX) * PI) / 2,
  );
  addRevolved(
    mesh,
    [
      [0, 0.022],
      [0.03, 0.02],
      [0.034, 0],
    ],
    16,
  );
  mesh.partTransform = null;
}

/** переднее кресло: подушка и спинка с ручкой наклона */
export function addFrontSeat(mesh: CockpitMesh, seatX: number, seatZ: number, seatHalfWidth: number) {
  addCushion(mesh, seatX, seatZ, seatHalfWidth);
  addBackrest(mesh, seatX, seatZ, seatHalfWidth);
}
