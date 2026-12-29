// @ts-nocheck
import { createStationRandom, metroStationState, randomPassengerColors } from './metro-station/kit.ts';
import { StationMeshBuilder } from './metro-station/station-mesh-builder.ts';

/** поезд из шести вагонов с салоном, дверями и пассажирами */
export function buildMetroTrain() {
  metroStationState.stationRandom = createStationRandom();
  const mesh = new StationMeshBuilder();
  const blue = [0.025, 0.075, 0.24];
  const silver = [0.5, 0.55, 0.6];
  const cream = [0.62, 0.58, 0.48];
  const seatColor = [0.13, 0.05, 0.03];
  const trackX = 11.35;
  for (let car = 0; car < 6; car++) {
    const carZ = (car - 2.5) * 19.6;
    const halfLength = 9.4;
    const doorOffsets = [-7.05, -2.35, 2.35, 7.05];
    const doorHalfWidth = 0.64;
    mesh.box(trackX, -0.02, carZ, 2.62, 0.05, 2 * halfLength, 22, [0.16, 0.13, 0.11]);
    mesh.box(trackX, -0.85, carZ, 2.3, 0.55, 2 * halfLength - 1, 6, [0.03, 0.03, 0.035]);
    for (const bogieOffset of [-6.2, -4.4, 4.4, 6.2]) {
      for (const wheelSide of [1, -1]) {
        mesh.box(trackX + wheelSide * 0.76, -1.09, carZ + bogieOffset, 0.12, 0.8, 0.8, 6, [0.05, 0.05, 0.05]);
      }
    }
    const roofOuter = [];
    const roofInner = [];
    for (let step = 0; step <= 14; step++) {
      const angle = Math.PI * (1 - step / 14);
      roofOuter.push([trackX + Math.cos(angle) * 1.36, 2.3 + Math.sin(angle) * 0.42]);
      roofInner.push([trackX + Math.cos(angle) * 1.27, 2.2 + Math.sin(angle) * 0.3]);
    }
    mesh.sweep(roofOuter, carZ - halfLength, carZ + halfLength, 6, [0.2, 0.22, 0.25], trackX, 9, 1);
    mesh.sweep(roofInner, carZ - halfLength, carZ + halfLength, 20, [0.72, 0.7, 0.64], trackX, 0, 1);
    mesh.box(trackX - 0.45, 2.42, carZ, 0.16, 0.03, 2 * halfLength - 1, 21, [1, 0.93, 0.78]);
    mesh.box(trackX + 0.45, 2.42, carZ, 0.16, 0.03, 2 * halfLength - 1, 21, [1, 0.93, 0.78]);
    for (const side of [1, -1]) {
      const addWallPanel = (from: number, to: number, bottom: number, height: number) => {
        const centerZ = carZ + (from + to) / 2;
        const panelLength = to - from;
        mesh.box(trackX + side * 1.33, bottom, centerZ, 0.05, height, panelLength, 6, bottom < 0.9 && bottom >= 0.7 ? silver : blue);
        mesh.box(trackX + side * 1.28, bottom, centerZ, 0.05, height, panelLength, 20, cream);
      };
      addWallPanel(-halfLength, halfLength, 2.02, 0.33);
      let cursor = -halfLength;
      for (const door of [...doorOffsets, 99]) {
        const until = door > 50 ? halfLength : door - doorHalfWidth;
        addWallPanel(cursor, until, -0.72, 0.72);
        addWallPanel(cursor, until, 0, 0.78);
        addWallPanel(cursor, until, 0.78, 0.14);
        addWallPanel(cursor, until, 1.84, 0.18);
        const span = until - cursor;
        const windowCount = span > 2.5 ? 2 : 1;
        for (let mullion = 0; mullion <= windowCount; mullion++) {
          const mullionZ = cursor + ((span - 0.16) * mullion) / windowCount + 0.08;
          addWallPanel(mullionZ - 0.08, mullionZ + 0.08, 0.92, 0.92);
        }
        if (door < 50) {
          addWallPanel(door - doorHalfWidth, door + doorHalfWidth, -0.72, 0.72);
        }
        if (span > 2.2) {
          mesh.box(trackX + side * 1.03, 0.38, carZ + (cursor + until) / 2, 0.48, 0.1, span - 0.1, 20, seatColor);
          mesh.box(trackX + side * 1.2, 0.5, carZ + (cursor + until) / 2, 0.1, 0.44, span - 0.1, 20, seatColor);
          mesh.box(trackX + side * 1.1, 0.03, carZ + (cursor + until) / 2, 0.3, 0.35, span - 0.2, 20, [0.2, 0.19, 0.17]);
          for (let seat = 0; seat < 3; seat++) {
            if (metroStationState.stationRandom() < 0.34) {
              mesh.man(
                trackX + side * 0.98,
                0.02,
                carZ + cursor + 0.5 + (seat * (span - 1)) / 2,
                (side * Math.PI) / 2 + Math.PI,
                randomPassengerColors(),
                {
                  sit: 1,
                  materialId: 20,
                  scale: 0.98,
                },
              );
            }
          }
        }
        for (const postZ of [cursor + 0.02, until - 0.02]) {
          if (Math.abs(postZ) < 9) {
            mesh.box(trackX + side * 0.82, 0.03, carZ + postZ, 0.035, 2.35, 0.035, 21, [0.11, 0.11, 0.115]);
          }
        }
        cursor = door + doorHalfWidth;
      }
      mesh.box(trackX + side * 0.72, 1.98, carZ, 0.03, 0.03, 2 * halfLength - 1.2, 21, [0.11, 0.11, 0.115]);
      for (const door2 of doorOffsets) {
        const signX = trackX + side * 1.24;
        const signZ = carZ + door2;
        mesh.quad(
          [
            [signX, 1.9, signZ - side * 0.62],
            [signX, 1.9, signZ + side * 0.62],
            [signX, 2.1, signZ + side * 0.62],
            [signX, 2.1, signZ - side * 0.62],
          ],
          [-side, 0, 0],
          25,
          [1, 1, 1],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
      }
      for (const door3 of doorOffsets) {
        for (const leaf of [1, -1]) {
          const leafZ = carZ + door3 + leaf * 0.32;
          const addLeafPart = (bottom2: number, height2: number, offsetZ: number, depth: number) => {
            const doorSign = side < 0 ? leaf : 0;
            mesh.box(trackX + side * 1.31, bottom2, leafZ + offsetZ, 0.05, height2, depth, 23, blue, doorSign);
            mesh.box(trackX + side * 1.27, bottom2, leafZ + offsetZ, 0.03, height2, depth, 24, cream, doorSign);
          };
          addLeafPart(0, 0.95, 0, 0.63);
          addLeafPart(1.75, 0.26, 0, 0.63);
          addLeafPart(0.95, 0.8, -0.25, 0.13);
          addLeafPart(0.95, 0.8, 0.25, 0.13);
        }
      }
    }
    for (const carEnd of [1, -1]) {
      const endZ = carZ + carEnd * halfLength;
      const isTrainEnd = (car == 0 && carEnd < 0) || (car == 5 && carEnd > 0);
      for (const side2 of [1, -1]) {
        mesh.box(trackX + side2 * 0.9, -0.7, endZ, 0.86, isTrainEnd ? 1.7 : 3.05, 0.08, isTrainEnd ? 6 : 20, isTrainEnd ? blue : cream);
      }
      if (!isTrainEnd) {
        for (const side3 of [1, -1]) {
          mesh.box(trackX + side3 * 0.9, -0.7, endZ + carEnd * 0.06, 0.86, 3, 0.03, 6, blue);
        }
        mesh.box(trackX, 2.02, endZ + carEnd * 0.06, 2.6, 0.45, 0.03, 6, blue);
      }
      mesh.box(trackX, -0.7, endZ, 0.96, isTrainEnd ? 1.7 : 0.72, 0.08, isTrainEnd ? 6 : 20, isTrainEnd ? blue : cream);
      mesh.box(trackX, isTrainEnd ? 1.85 : 2.02, endZ, 2.6, isTrainEnd ? 0.65 : 0.5, 0.08, isTrainEnd ? 6 : 20, isTrainEnd ? blue : cream);
      if (isTrainEnd) {
        for (const side4 of [1, -1]) {
          mesh.box(trackX + side4 * 1.29, 1, endZ, 0.1, 0.9, 0.08, 6, blue);
          mesh.box(trackX + side4 * 0.5, 1, endZ, 0.08, 0.9, 0.08, 6, blue);
          mesh.box(trackX + side4 * 0.9, 0.05, endZ + carEnd * 0.05, 0.3, 0.17, 0.05, 4, carEnd < 0 ? [1, 0.95, 0.82] : [0.8, 0.03, 0.02]);
        }
        mesh.quad(
          [
            [trackX - 1.3, -0.7, endZ - carEnd * 1.6],
            [trackX + 1.3, -0.7, endZ - carEnd * 1.6],
            [trackX + 1.3, 2.5, endZ - carEnd * 1.6],
            [trackX - 1.3, 2.5, endZ - carEnd * 1.6],
          ],
          [0, 0, carEnd],
          6,
          [0.02, 0.02, 0.022],
        );
      }
    }
    for (let standingIndex = 0; standingIndex < 2; standingIndex++) {
      if (metroStationState.stationRandom() < 0.7) {
        mesh.man(
          trackX + (metroStationState.stationRandom() < 0.5 ? -1 : 1) * (0.34 + metroStationState.stationRandom() * 0.2),
          0.03,
          carZ + (metroStationState.stationRandom() - 0.5) * 15,
          metroStationState.stationRandom() * 6.28,
          randomPassengerColors(),
          {
            materialId: 20,
            scale: 0.97,
          },
        );
      }
    }
  }
  return mesh;
}
