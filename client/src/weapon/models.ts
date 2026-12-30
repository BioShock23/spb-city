import { FOUND, MEDKIT } from './crates/grid.ts';
import { buildCrate, layOnCrate } from './models/crate.ts';
import { BUILDERS } from './models/guns.ts';
import { buildMedkit } from './models/medkit.ts';
import { standardParts } from './modules.ts';
import type { WeaponName } from './catalog.ts';
import type { CrateKind } from './crates/grid.ts';
import type { GunModel, MeshParts } from './models/unpack.ts';

export type GunModels = Record<WeaponName, GunModel>;

export type WeaponModels = Record<WeaponName, () => MeshParts> & {
  parts: (name: WeaponName) => MeshParts;
  crates: (found?: CrateKind[]) => Record<string, () => number[]>;
};

/** Сетки одного вида считаются один раз: они нужны и видеокарте, и значкам модулей. */
const once = (build: (name: WeaponName) => MeshParts) => {
  const built: Partial<Record<WeaponName, MeshParts>> = {};
  return (name: WeaponName) => (built[name] ??= build(name));
};

export const createWeaponModels = (gunModels: GunModels) => ({
  parts: once((name: WeaponName) => BUILDERS[name](gunModels[name])),
  ...Object.fromEntries(Object.entries(BUILDERS).map(([name, build]) => [name, () => build(gunModels[name as WeaponName])])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: (found: CrateKind[] = FOUND) =>
    Object.fromEntries(found.map((name) => [name, name === MEDKIT ? buildMedkit : () => [...buildCrate(), ...layOnCrate(gunModels[name], standardParts(name))]])),
}) as unknown as WeaponModels;
