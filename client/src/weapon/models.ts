import { FOUND, MEDKIT } from './crates/grid.ts';
import { buildCrate, layOnCrate } from './models/crate.ts';
import { WEAPONS } from './catalog.ts';
import { buildGun } from './models/guns.ts';
import { buildMedkit } from './models/medkit.ts';
import { buildModules } from './models/modules.ts';
import { unpack } from './models/unpack.ts';
import { standardParts } from './modules.ts';
import type { WeaponName } from './catalog.ts';
import type { CrateKind } from './crates/grid.ts';
import type { GunModel, MeshParts } from './models/unpack.ts';

/** modules: модели модулей, общие для всего оружия */
export type GunModels = Record<WeaponName, GunModel> & { modules?: GunModel };

export type WeaponModels = Record<WeaponName, () => MeshParts> & {
  parts: (name: WeaponName) => MeshParts;
  crates: (found?: CrateKind[]) => Record<string, () => number[]>;
};

/** Сетки одного вида считаются один раз: они нужны и видеокарте, и значкам модулей. */
const once = (build: (name: WeaponName) => MeshParts) => {
  const built: Partial<Record<WeaponName, MeshParts>> = {};
  return (name: WeaponName) => (built[name] ??= build(name));
};

/** Оружие без рук с модулями, с которыми его находят. */
const found = ({ modules: shared, ...guns }: GunModels, name: WeaponName) => {
  const bare = unpack(guns[name]);
  const parts = standardParts(name);
  const modules = buildModules(name, guns[name], shared, bare.magazine, parts.filter((part) => part !== 'irons'));
  return [...Object.values(bare), ...parts.map((part) => modules[part] ?? [])].flat();
};

export const createWeaponModels = (gunModels: GunModels) => ({
  parts: once((name: WeaponName) => buildGun(name, gunModels[name], gunModels.modules)),
  ...Object.fromEntries((Object.keys(WEAPONS) as WeaponName[]).map((name) => [name, () => buildGun(name, gunModels[name], gunModels.modules)])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: (kinds: CrateKind[] = FOUND) =>
    Object.fromEntries(kinds.map((name) => [name, name === MEDKIT ? buildMedkit : () => [...buildCrate(), ...layOnCrate(found(gunModels, name))]])),
}) as unknown as WeaponModels;
