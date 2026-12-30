import { bodyColorSlot, bodyMaterial } from '../mesh-builder.ts';
import { torsoBones, getChestSurfaceZ } from './shared.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** фотоаппарат на шее */
export function addCamera(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const cameraZ = getChestSurfaceZ(person, 0, 1.16, 0.026);
  const cameraY = 1.12;
  builder.box(0, cameraY, cameraZ, 0.13, 0.08, 0.05, bodyColorSlot.dark, bodyMaterial.gloss, torsoBones);
  builder.box(0, cameraY + 0.08, cameraZ, 0.05, 0.022, 0.045, bodyColorSlot.dark, bodyMaterial.gloss, torsoBones);
  if (!isLowDetail) {
    builder.skin(
      [0.02, 0.035, 0.075, 0.08].map((depth, i) => {
        const radius = [0.03, 0.033, 0.033, 0.026][i];
        return Array.from(
          {
            length: 10,
          },
          (unused, j) => {
            const angle = (j / 10) * 2 * Math.PI;
            return [Math.cos(angle) * radius, cameraY + 0.04 + Math.sin(angle) * radius, cameraZ + depth];
          },
        );
      }),
      bodyColorSlot.dark,
      bodyMaterial.lens,
      torsoBones,
      {
        capEnd: 1,
      },
    );
    for (const side of [-1, 1]) {
      builder.tube(
        [
          [side * 0.062, cameraY + 0.06, cameraZ, 0.005],
          [side * 0.092, 1.24, getChestSurfaceZ(person, 0.092, 1.24), 0.006],
          [side * 0.094, 1.36, getChestSurfaceZ(person, 0.094, 1.36), 0.006],
          [side * 0.085, 1.455, getChestSurfaceZ(person, 0.085, 1.455), 0.006],
          [side * 0.06, 1.5, -0.03, 0.006],
        ],
        bodyColorSlot.dark,
        bodyMaterial.tee,
        torsoBones,
        4,
      );
    }
  }
}
