import { GAUGE_LAYOUT, INSTRUMENT_PANEL_MOUNT, cos, sin } from '../car-interior.ts';
import { blackPlastic, chrome } from './colors.ts';
import { addVertex, setPaint } from './cockpit-mesh.ts';
import { addIndicatorLamp, addTexturedDisc } from './flat-shapes.ts';
import { addBeveledBox, addRevolved, addSurface } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

function addGauges(mesh: CockpitMesh) {
  setPaint(mesh, [0.02, 0.02, 0.022], 0);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.25, -0.085 + v * 0.175, -0.004], 2, 1);
  setPaint(mesh, [1, 1, 1], 6);
  ['speedometer', 'tachometer', 'fuelGauge', 'temperatureGauge'].forEach((gaugeKey, gaugeIndex) =>
    addTexturedDisc(
      mesh,
      [GAUGE_LAYOUT[gaugeIndex][0], GAUGE_LAYOUT[gaugeIndex][1], 0],
      GAUGE_LAYOUT[gaugeIndex][2],
      gaugeKey,
      gaugeIndex < 2 ? 36 : 20,
    ),
  );
  for (const [gaugeX, gaugeY, gaugeRadius] of GAUGE_LAYOUT) {
    setPaint(mesh, chrome, 3);
    addRevolved(
      mesh,
      [
        [gaugeRadius + 0.007, 0.004],
        [gaugeRadius + 0.004, 0.011],
        [gaugeRadius + 0.001, 0.008],
      ],
      gaugeRadius > 0.05 ? 36 : 20,
      [gaugeX, gaugeY, 0],
    );
    setPaint(mesh, blackPlastic, 0);
    addRevolved(
      mesh,
      [
        [gaugeRadius + 0.001, 0.008],
        [gaugeRadius, 0],
      ],
      gaugeRadius > 0.05 ? 36 : 20,
      [gaugeX, gaugeY, 0],
    );
  }
}

function addWarningLamps(mesh: CockpitMesh) {
  for (const [lampX, lampY, lampBit] of [
    [-0.212, 0.05, 1],
    [0.212, 0.05, 2],
    [-0.212, -0.03, 4],
    [0.212, -0.03, 8],
  ]) {
    setPaint(mesh, [lampBit / 8, 0, 0], 10);
    addIndicatorLamp(mesh, [lampX, lampY, 0.002], 0.008);
  }
}

/** стрелки скорости и оборотов: детали 2 и 3, их поворачивает шейдер */
function addMovingNeedles(mesh: CockpitMesh) {
  setPaint(mesh, [1, 0.16, 0.03], 7);
  for (const needleIndex of [0, 1]) {
    mesh.partId = 2 + needleIndex;
    addBeveledBox(mesh, [0, 0.024, 0.006], [0.0016, 0.032, 0.0012], 0.001);
    setPaint(mesh, blackPlastic, 0);
    addRevolved(
      mesh,
      [
        [0, 0.011],
        [0.007, 0.01],
        [0.008, 0.003],
      ],
      12,
    );
    setPaint(mesh, [1, 0.16, 0.03], 7);
  }
  mesh.partId = 0;
}

/** стрелки топлива и температуры стоят неподвижно */
function addFixedNeedles(mesh: CockpitMesh) {
  for (const [gaugeIndex, needleAngle] of [
    [2, -0.35],
    [3, 0.25],
  ]) {
    const [gaugeX, gaugeY] = GAUGE_LAYOUT[gaugeIndex];
    setPaint(mesh, [1, 0.16, 0.03], 7);
    const sinAngle = sin(needleAngle);
    const cosAngle = cos(needleAngle);
    const quad = [
      [-0.0012, 0],
      [0.0012, 0],
      [0.0012, 0.019],
      [-0.0012, 0.019],
    ].map(([dx, dy]) =>
      addVertex(mesh, [gaugeX + dx * cosAngle + dy * sinAngle, gaugeY - 0.002 - dx * sinAngle + dy * cosAngle, 0.004], [0, 0, 1]),
    );
    mesh.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
  }
}

/** щиток приборов: шкалы, лампочки, стрелки */
export function addInstrumentPanel(mesh: CockpitMesh) {
  mesh.partTransform = makeTransform(
    [INSTRUMENT_PANEL_MOUNT[0], INSTRUMENT_PANEL_MOUNT[1], INSTRUMENT_PANEL_MOUNT[2]],
    -INSTRUMENT_PANEL_MOUNT[3],
  );
  addGauges(mesh);
  addWarningLamps(mesh);
  mesh.partTransform = null;
  addMovingNeedles(mesh);
  mesh.partTransform = makeTransform(
    [INSTRUMENT_PANEL_MOUNT[0], INSTRUMENT_PANEL_MOUNT[1], INSTRUMENT_PANEL_MOUNT[2]],
    -INSTRUMENT_PANEL_MOUNT[3],
  );
  addFixedNeedles(mesh);
  mesh.partTransform = null;
}
