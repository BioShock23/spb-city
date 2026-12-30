import { lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial, makeSuperellipseRing } from '../mesh-builder.ts';
import { collarBones, getTorsoBones } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { TorsoSurface } from './torso-surface.ts';

/** валик капюшона вокруг шеи */
function addHoodRoll(builder: SkinMeshBuilder, outfit: Outfit, isPuffer: boolean) {
  const { seed, topSlot } = outfit;
  const nodeCount = 13;
  builder.skin(
    Array.from(
      {
        length: nodeCount,
      },
      (unused, i) => {
        const angle = (i / (nodeCount - 1) - 0.5) * 2 * 2.62;
        const cosAngle = Math.cos(angle);
        const frontness = (1 - cosAngle) / 2;
        const radius = lerp(0.031, 0.013, frontness ** 1.5) * (1 + 0.1 * Math.sin(angle * 5 + seed));
        const x = Math.sin(angle) * (0.098 + (isPuffer ? 0.008 : 0));
        const y = 1.507 + 0.016 * cosAngle - 0.03 * frontness * frontness;
        const z = -0.018 - (cosAngle > 0 ? cosAngle * 0.092 : cosAngle * 0.088) - (isPuffer ? 0.006 : 0);
        const sinAngle = Math.sin(angle);
        const backness = -cosAngle;
        return Array.from(
          {
            length: 7,
          },
          (unused, k) => {
            const turn = (k / 7) * 2 * Math.PI;
            const radial = Math.cos(turn) * radius;
            const vertical = Math.sin(turn) * radius * 1.15;
            return [x + sinAngle * radial, y + vertical, z + backness * radial, 0.75 + 0.25 * Math.max(0, Math.sin(turn))];
          },
        );
      },
    ),
    topSlot,
    isPuffer ? bodyMaterial.puff : bodyMaterial.tee,
    collarBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
}

/** капюшон на спине */
function addHoodBag(builder: SkinMeshBuilder, outfit: Outfit, isPuffer: boolean) {
  const { thickness, topSlot } = outfit;
  builder.skin(
    [
      [1.325, 0.02, 0.012, -0.142],
      [1.345, 0.062, 0.022, -0.15],
      [1.4, 0.1, 0.036, -0.146],
      [1.455, 0.112, 0.044, -0.13],
      [1.5, 0.104, 0.036, -0.112],
    ].map(([y, radiusX, radiusZ, centerZ]) =>
      makeSuperellipseRing(y, 0, centerZ - thickness * 0.6, radiusX * (1 + 0.03 * Math.sin(y * 90)), radiusZ, 12, 2.3),
    ),
    topSlot,
    isPuffer ? bodyMaterial.puff : bodyMaterial.tee,
    collarBones,
    {
      capStart: 1,
    },
  );
}

function addHoodFur(builder: SkinMeshBuilder) {
  builder.tube(
    Array.from(
      {
        length: 13,
      },
      (unused, i) => {
        const angle = (i / 12 - 0.5) * 4.4;
        return [Math.sin(angle) * 0.118, 1.525 - 0.018 * (1 - Math.cos(angle)), -0.03 - Math.cos(angle) * 0.105, 0.021];
      },
    ),
    bodyColorSlot.accessory,
    bodyMaterial.fur,
    collarBones,
    6,
  );
}

function addHoodCords(builder: SkinMeshBuilder, surface: TorsoSurface) {
  const { getFrontPoint } = surface;
  for (const side of [-1, 1]) {
    const cordPath = [1.462, 1.43, 1.39, 1.345 - 0.01 * side].map((y, i) => {
      const point = getFrontPoint(side * (0.03 + 0.004 * i), y, 0.004);
      return [point[0], point[1], point[2], i == 3 ? 0.0045 : 0.0028];
    });
    builder.tube(cordPath, bodyColorSlot.light, bodyMaterial.plain, collarBones, 4);
  }
}

/** откинутый капюшон */
export function addHood(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person, wear } = outfit;
  const isPuffer = wear == 'puff';
  addHoodRoll(builder, outfit, isPuffer);
  addHoodBag(builder, outfit, isPuffer);
  if (person.furh) {
    addHoodFur(builder);
  }
  if (!isPuffer) {
    addHoodCords(builder, surface);
  }
}

/** карман-кенгуру */
export function addHoodiePocket(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { topSlot } = outfit;
  const { getFrontPoint } = surface;
  for (const side of [-1, 1]) {
    builder.skin(
      [
        [1.075, 0.022, 0.06],
        [1.045, 0.012, 0.092],
        [1, 0.01, 0.118],
        [0.955, 0.01, 0.12],
      ].map(([y, innerX, outerX]) => [
        getFrontPoint(side * innerX, y, 0.001, 0.7),
        getFrontPoint(side * (innerX + 0.004), y, 0.0065),
        getFrontPoint(side * outerX, y, 0.0065),
        getFrontPoint(side * (outerX + 0.004), y, -0.001, 0.4),
      ]),
      topSlot,
      bodyMaterial.tee,
      getTorsoBones,
      {
        open: 1,
      },
    );
  }
}
