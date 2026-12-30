import { addFlatStrip } from '../arches-and-bank.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** Банковский мост: грифоны с золотыми крыльями, фонари, решётки, настил */
export function addBankBridge(mesh: MeshBuilder) {
  const pedestalStone = [116, 121, 118];
  const gold = [236, 178, 62];
  const useBridgeFrame = () => mesh.at(508.7, -765.05, -49.73);
  const deckHeight = (x: number) => 0.27 + 0.8 * Math.max(0, 1 - Math.abs(x) / 10.35);
  for (const [griffinX, griffinZ] of [
    [-10.9, -1.6],
    [-10.9, 1.6],
    [10.9, -1.6],
    [10.9, 1.6],
  ]) {
    mesh.at(509.6, -765.8, -49.7);
    const inward = griffinX < 0 ? 1 : -1;
    const pedestalX = griffinX - inward * 0.2;
    mesh
      .box(pedestalX, 0, griffinZ, 2.16, 0.26, 1.02, 17, pedestalStone)
      .box(pedestalX, 0.26, griffinZ, 2, 0.56, 0.9, 17, pedestalStone)
      .box(pedestalX, 0.82, griffinZ, 2.1, 0.08, 0.98, 17, [58, 60, 58])
      .solid(pedestalX, griffinZ, 2.1, 0.95);
    mesh.lion(griffinX - inward * 0.05, 0.9, griffinZ, 1.62, inward > 0 ? 0 : Math.PI, 23, [46, 46, 44], {
      wing: 1,
    });
    const lampX = griffinX + inward * 0.36;
    mesh.tube(
      [
        [lampX - inward * 0.02, 2.56, griffinZ, 0.07, 0.09],
        [lampX - inward * 0.2, 2.66, griffinZ, 0.05, 0.06],
        [lampX - inward * 0.34, 3, griffinZ, 0.034],
        [lampX - inward * 0.26, 3.45, griffinZ, 0.032],
        [lampX - inward * 0.02, 3.66, griffinZ, 0.032],
        [lampX + inward * 0.16, 3.64, griffinZ, 0.03],
      ],
      11,
      gold,
      {
        segments: 7,
        sub: 2,
      },
    );
    mesh
      .lathe(
        lampX + inward * 0.16,
        3.52,
        griffinZ,
        [
          [0.215, 0],
          [0.25, 0.05],
          [0.22, 0.09],
          [0.12, 0.14],
          [0.05, 0.17],
          [0.05, 0.22],
          [0.01, 0.27],
        ],
        11,
        gold,
        {
          segments: 14,
        },
      )
      .ball(lampX + inward * 0.16, 3.38, griffinZ, 0.2, 0.19, 0.2, 19, [255, 240, 214], 14);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * 2 * Math.PI;
      mesh.ball(lampX + inward * 0.16 + Math.cos(angle) * 0.245, 3.6, griffinZ + Math.sin(angle) * 0.245, 0.028, 0.04, 0.028, 11, gold, 4);
    }
  }
  useBridgeFrame();
  for (const sideZ of [-1, 1]) {
    for (const sideX of [-1, 1]) {
      const anchorX = sideX < 0 ? -9.05 : 11.35;
      const anchorZ = sideZ * 1.6 - 0.2;
      const cablePoint = (t: number): Vec3 => [anchorX * (1 - t), 2.33 - 1.55 * t + 0.5 * t * t, anchorZ + (sideZ * 1.33 - anchorZ) * Math.min(1, t * 3)];
      for (let i = 0; i < 5; i++) {
        const from = cablePoint(i / 5);
        const to = cablePoint((i + 1) / 5);
        mesh.bar(...from, ...to, 0.032, 23, [62, 70, 66]);
        if (i) {
          mesh.ball(...from, 0.075, 0.075, 0.06, 23, [62, 70, 66], 6);
          const deckY = deckHeight(from[0]);
          if (from[1] > deckY + 0.1) {
            mesh.bar(from[0], deckY - 0.25, from[2], ...from, 0.018, 23, [62, 70, 66]);
          }
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0, panelCount = 10, railStart = -8.75, panelWidth = 1.985; i < panelCount; i++) {
      const centerX = railStart + (i + 0.5) * panelWidth;
      const railZ = side * 1.2;
      const leftX = centerX - panelWidth / 2;
      const rightX = centerX + panelWidth / 2;
      const leftY = deckHeight(leftX);
      const rightY = deckHeight(rightX);
      const centerY = deckHeight(centerX);
      const fanRadius = 0.88;
      const fanPoint = (angle: number, radius: number) => [
        centerX + Math.cos(angle) * radius,
        centerY + 0.06 + Math.sin(angle) * radius + (deckHeight(centerX + Math.cos(angle) * radius) - centerY),
        railZ,
      ];
      const ironColor = [52, 60, 56];
      mesh.bar(leftX, leftY + 1.02, railZ, rightX, rightY + 1.02, railZ, 0.028, 23, ironColor);
      addFlatStrip(mesh, [leftX, leftY + 0.06, railZ], [rightX, rightY + 0.06], 0.04, 23, ironColor);
      mesh.bar(leftX, leftY - 0.1, railZ, leftX, leftY + 1.08, railZ, 0.026, 23, ironColor);
      mesh.ball(leftX, leftY + 1.12, railZ, 0.05, 0.05, 0.05, 23, ironColor, 6);
      for (let i = 0; i <= 10; i++) {
        addFlatStrip(mesh, fanPoint((i / 10) * Math.PI, 0.2), fanPoint((i / 10) * Math.PI, fanRadius), 0.026, 23, ironColor);
      }
      for (const [arcRadius, arcSteps] of [
        [0.2, 5],
        [0.56, 7],
        [fanRadius, 10],
      ]) {
        for (let i = 0; i < arcSteps; i++) {
          addFlatStrip(
            mesh,
            fanPoint((i / arcSteps) * Math.PI, arcRadius),
            fanPoint(((i + 1) / arcSteps) * Math.PI, arcRadius),
            0.034,
            23,
            ironColor,
          );
        }
      }
      for (const end of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const curlCenter = [end > 0 ? rightX - 0.17 : leftX + 0.17, (end > 0 ? rightY : leftY) + 0.84];
          const curlPoint = (angle: number) => [curlCenter[0] + Math.cos(angle) * 0.13, curlCenter[1] + Math.sin(angle) * 0.13, railZ];
          addFlatStrip(mesh, curlPoint((i / 3) * Math.PI), curlPoint(((i + 1) / 3) * Math.PI), 0.026, 23, ironColor);
        }
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const x = -10.3 + i * 2.575;
      const nextX = x + 2.575;
      const z = -1.13 + j * 0.2825;
      const shade = ((i * 3 + j * 5) % 7) * 3;
      mesh.face(
        [
          [x, deckHeight(x) + 0.02, z + 0.012],
          [nextX, deckHeight(nextX) + 0.02, z + 0.012],
          [nextX, deckHeight(nextX) + 0.02, z + 0.27],
          [x, deckHeight(x) + 0.02, z + 0.27],
        ],
        [0, 1, 0],
        15,
        [122 + shade, 98 + shade, 72 + shade],
      );
    }
  }
  return mesh;
}
