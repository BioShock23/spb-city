import { TAU, sagLine } from './garland-builder.ts';
import type { GarlandBuilder } from './garland-builder.ts';

/** шатёр из гирлянд и огненные спирали вокруг ёлки на Дворцовой */
export function addPalaceSquareTent(garland: GarlandBuilder) {
  const { setOrigin, addWire, addBulbLine } = garland;
  setOrigin(-20.5, -24.3, 0);
  const tentRadius = 21;
  const poleCount = 20;
  for (let i = 0; i < poleCount; i++) {
    const angle = ((i + 0.5) / poleCount) * TAU;
    const x = Math.cos(angle) * tentRadius;
    const z = Math.sin(angle) * tentRadius;
    garland.builder.bar(x, 0, z, x, 4.6, z, 0.09, 23, [60, 62, 68]);
    garland.builder.ball(x, 4.7, z, 0.2, 0.2, 0.2, 11, [230, 180, 80], 8);
    const rayStrand = sagLine([x, 4.6, z], [Math.cos(angle) * 0.6, 23.2, Math.sin(angle) * 0.6], 2.6, 12);
    addWire(rayStrand, 0.012);
    addBulbLine(rayStrand, i % 5 == 0 ? 4 : 0, {
      bulbSpacing: 0.42,
      mode: 1,
      phasePerMeter: -0.028,
      phase: (i % 2) * 0.5,
      w: 0.6,
    });
    const nextAngle = ((i + 1.5) / poleCount) * TAU;
    const swag = sagLine([x, 4.6, z], [Math.cos(nextAngle) * tentRadius, 4.6, Math.sin(nextAngle) * tentRadius], 0.7, 6);
    if (i % 5 != 2) {
      addWire(swag, 0.012);
      addBulbLine(swag, 1, {
        bulbSpacing: 0.36,
        mode: 2,
      });
    }
  }
  for (let i = 0; i < 3; i++) {
    addBulbLine(
      [...Array(241)].map((unused, i2) => {
        const t = i2 / 240;
        const angle = t * TAU * 5 + (i * TAU) / 3;
        const radius = 6.45 * (1 - (1.9 + t * 20.4 - 1.6) / 22.5) + 0.15;
        return [Math.cos(angle) * radius, 1.9 + t * 20.4, Math.sin(angle) * radius];
      }),
      [0, 4, 1][i],
      {
        bulbSpacing: 0.27,
        mode: i == 1 ? 1 : 0,
        phasePerMeter: 0.02,
        w: 0.55,
      },
    );
  }
}

/** световой тоннель из арок, ведущий к шатру */
export function addLightTunnel({ setOrigin, addWire, addBulbLine }: GarlandBuilder) {
  const fromX = -118;
  const fromY = -88;
  const toX = -46;
  const toY = -41;
  const tunnelLength = Math.hypot(toX - fromX, toY - fromY);
  const archCount = 18;
  const tunnelAngle = Math.atan2(toY - fromY, toX - fromX);
  setOrigin(fromX, fromY, tunnelAngle);
  for (let i = 0; i < archCount; i++) {
    const along = (i * tunnelLength) / (archCount - 1);
    const halfWidth = 3.4;
    const archHeight = 5.6;
    const arch = [];
    for (let k = 0; k <= 18; k++) {
      const angle = (k / 18) * Math.PI;
      arch.push([along, Math.max(0, Math.sin(angle)) * (archHeight - 2.2) + (k && k < 18 ? 2.2 : 0), -Math.cos(angle) * halfWidth]);
    }
    addWire(
      arch.map((point) => [point[0], point[1] - 0.07, point[2] * 0.982]),
      0.03,
    );
    const color = i < 6 ? 2 : i < 12 ? 6 : 0;
    addBulbLine(arch, color, {
      bulbSpacing: 0.3,
      mode: 1,
      phasePerMeter: 0,
      phase: (i / archCount) * 2,
      w: 0.6,
    });
    if (i < archCount - 1) {
      for (const joint of [4, 9, 14]) {
        addBulbLine([arch[joint], [arch[joint][0] + tunnelLength / (archCount - 1), arch[joint][1], arch[joint][2]]], color, {
          bulbSpacing: 0.5,
          mode: 1,
          phasePerMeter: (1 / tunnelLength) * 2,
          phase: (i / archCount) * 2,
          w: 0.35,
        });
      }
    }
  }
}
