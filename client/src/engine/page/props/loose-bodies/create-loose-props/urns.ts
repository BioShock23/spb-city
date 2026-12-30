import type { createPlacement } from './placement.ts';
import type { LooseUnit } from './units.ts';

interface SpillParts {
  urnUnits: LooseUnit[];
  spawnBody: ReturnType<typeof createPlacement>['spawnBody'];
  getRichness: () => number;
}

/** упавшая урна рассыпает мусор */
export function createUrnSpill({ urnUnits, spawnBody, getRichness }: SpillParts) {
  const spillUrns = () => {
    for (const unit of urnUnits) {
      const urn = unit.b[0];
      if (!unit.on || unit.open || !urn.up || urn.rotation[4] > 0.45) {
        continue;
      }
      unit.open = 1;
      const rotation = urn.rotation;
      for (let i = 0; i < (getRichness() ? 5 : 3); i++) {
        spawnBody(
          -1,
          urn.x + rotation[1] * (0.42 + i * 0.04) + (Math.random() - 0.5) * 0.1,
          urn.y + rotation[4] * 0.4 + 0.08,
          urn.z + rotation[7] * (0.42 + i * 0.04) + (Math.random() - 0.5) * 0.1,
          urn.vx + rotation[1] * (1 + Math.random() * 1.4),
          0.7 + Math.random(),
          urn.vz + rotation[7] * (1 + Math.random() * 1.4),
        );
      }
    }
  };
  return spillUrns;
}
