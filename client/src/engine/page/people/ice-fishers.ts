import { iceCoverAt, seaOpenness, sinHash } from '../water/waves.ts';
import { fract } from '../../shared/math/scalar.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Sitter } from './sitters.ts';

const hash2 = (x: number, y: number) => {
  let a = fract(x * 0.1031);
  let b = fract(y * 0.1031);
  let c = a;
  const mix = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += mix;
  b += mix;
  c += mix;
  return fract((a + b) * c);
};

/** расстояние до трещины льда по ячейкам Вороного */
const iceCrackEdge = (x: number, y: number) => {
  x *= 0.075;
  y *= 0.095;
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  let nearest = 8;
  let second = 8;
  for (let rowStep = -1; rowStep < 2; rowStep++) {
    for (let columnStep = -1; columnStep < 2; columnStep++) {
      const distanceSq =
        (cellX + columnStep + hash2(cellX + columnStep, cellY + rowStep) * 0.8 + 0.1 - x) ** 2 +
        (cellY + rowStep + hash2(cellX + columnStep + 41.3, cellY + rowStep + 41.3) * 0.8 + 0.1 - y) ** 2;
      if (distanceSq < nearest) {
        second = nearest;
        nearest = distanceSq;
      } else if (distanceSq < second) {
        second = distanceSq;
      }
    }
  }
  return Math.sqrt(second) - Math.sqrt(nearest);
};

interface IceTests {
  water: (x: number, y: number) => boolean;
  deck: (x: number, y: number) => number;
  busy: (x: number, y: number, radius: number) => unknown;
}

/** расставляет рыбаков на крепком льду рядом */
export function iceFishersNear(x: number, y: number, iceZ: number, { water: isWater, deck: deckHeight, busy: isBusy }: IceTests) {
  const fishers: Sitter[] = [];
  const cellX = Math.floor(x / 30);
  const cellY = Math.floor(y / 30);
  const isGoodIce = (x: number, y: number) =>
    isWater(x, y) &&
    iceCrackEdge(x, y) > 0.24 &&
    isWater(x + 9, y) &&
    isWater(x - 9, y) &&
    isWater(x, y + 9) &&
    isWater(x, y - 9) &&
    seaOpenness(x, y) > 0.12 &&
    iceCoverAt(x, y) > 0.9 &&
    iceCoverAt(x + 5, y) > 0.55 &&
    iceCoverAt(x - 5, y) > 0.55 &&
    iceCoverAt(x, y + 5) > 0.55 &&
    iceCoverAt(x, y - 5) > 0.55 &&
    deckHeight(x, y) < -5 &&
    !isBusy(x, y, 6);
  for (let row = cellY - 6; row <= cellY + 6; row++) {
    for (let column = cellX - 6; column <= cellX + 6; column++) {
      const random = sinHash(column, row);
      if (random > 0.45) {
        continue;
      }
      const x = (column + 0.2 + 0.6 * sinHash(row, column)) * 30;
      const y = (row + 0.2 + 0.6 * sinHash(column + 3, row)) * 30;
      if (!isGoodIce(x, y)) {
        continue;
      }
      const groupSize = 1 + Math.floor((random * 77) % 3);
      const heading = sinHash(column, row + 9) * 6.28;
      for (let k = 0; k < groupSize; k++) {
        const angle = heading + k * 2.3;
        const x2 = x + (k ? Math.sin(angle) * 4.5 : 0);
        const y2 = y + (k ? Math.cos(angle) * 4.5 : 0);
        if (!(k && !isGoodIce(x2, y2))) {
          fishers.push({
            x: x2,
            y: y2,
            z: iceZ + 0.05 - 0.31,
            yaw: angle * 1.7,
            heightScale: 0.94,
            speed: 0,
            seed: sinHash(x2, y2),
            targetY: 1,
            sit: 1,
            ice: 1,
            showThreshold: sinHash(k + 1, random) * 0.32,
            act: {
              clip: 'iceFish',
              endsAt: 1000000000,
            },
          });
        }
      }
    }
  }
  return fishers;
}

/** снасти рыбака: ящик, лунка, ледобур, удочки, термос */
export const buildIceFisherGear = (mesh: PropShape) => {
  const steelColor = [0.8, 0.84, 0.9, 0.5];
  const waterColor = [0.012, 0.03, 0.045, 0.55];
  const boxColor = [0.62, 0.2, 0.05, 0.55];
  const augerColor = [0.32, 0.35, 0.38, 0.55];
  const orangeColor = [0.75, 0.5, 0.05, 0.55];
  const fishColor = [0.42, 0.46, 0.48, 0.55];
  mesh.box(0, 0, -0.06, 0.44, 0.36, 0.34, boxColor);
  mesh.box(0, 0.36, -0.06, 0.46, 0.03, 0.36, [0.09, 0.1, 0.12, 0.55]);
  mesh.box(0, 0.16, 0.112, 0.3, 0.04, 0.01, orangeColor);
  mesh.cylinder(
    0,
    0,
    0.98,
    [
      [0.4, 0],
      [0.3, 0.05],
      [0.19, 0.07],
      [0.145, 0.02],
    ],
    steelColor,
    14,
  );
  mesh.cylinder(
    0,
    0.008,
    0.98,
    [
      [0.15, 0],
      [0.001, 0.004],
    ],
    waterColor,
    14,
  );
  mesh.box(-0.17, 0.52, 0.6, 0.012, 0.012, 0.34, [0.05, 0.05, 0.06, 0.55]);
  for (let i = 0; i < 5; i++) {
    mesh.box(-0.17 + i * 0.034, 0.52 - i * 0.012, 0.77 + i * 0.045, 0.006, 0.006, 0.05, [0.9, 0.35, 0.05, 0.6]);
  }
  mesh.box(-0.02, 0.02, 0.99, 0.003, 0.45, 0.003, steelColor);
  mesh.cylinder(
    0.75,
    0,
    0.5,
    [
      [0.02, 0],
      [0.02, 1.05],
    ],
    augerColor,
    7,
  );
  for (let i = 0; i < 9; i++) {
    const angle = i * 1.1;
    mesh.box(0.75 + Math.cos(angle) * 0.05, 0.02 + i * 0.055, 0.5 + Math.sin(angle) * 0.05, 0.09, 0.012, 0.09, augerColor);
  }
  mesh.box(0.75, 1.05, 0.5, 0.26, 0.03, 0.03, augerColor);
  mesh.box(0.87, 1.05, 0.5, 0.03, 0.14, 0.03, orangeColor);
  for (let i = 0; i < 4; i++) {
    mesh.box(-0.5 + i * 0.09, 0.005, 0.72 + (i % 2) * 0.12, 0.045, 0.03, 0.2 + (i % 3) * 0.03, fishColor, 0.35);
  }
  mesh.cylinder(
    -0.42,
    0,
    0.05,
    [
      [0.045, 0],
      [0.045, 0.24],
      [0.03, 0.26],
      [0.03, 0.31],
      [0, 0.31],
    ],
    [0.05, 0.18, 0.12, 0.55],
    9,
  );
};
