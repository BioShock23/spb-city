import { FOUND, MEDKIT, MODULE } from './crates/grid.ts';
import { buildCrate, layOnCrate } from './models/crate.ts';
import { WEAPONS } from './catalog.ts';
import { buildGun } from './models/guns.ts';
import { buildMedkit } from './models/medkit.ts';
import { buildModuleCrate } from './models/module-crate.ts';
import { buildModules, someModules } from './models/modules.ts';
import { unpack } from './models/unpack.ts';
import { standardMagazine, standardParts } from './modules.ts';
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
  const [parts, magazine] = [standardParts(name), standardMagazine(name)];
  const modules = buildModules(name, guns[name], shared, bare.magazine, [...parts, magazine].filter((part) => part !== 'irons' && part !== 'magazine'));
  return [...Object.values({ ...bare, magazine: modules[magazine] ?? bare.magazine }), ...parts.map((part) => modules[part] ?? [])].flat();
};

const crateOf = (gunModels: GunModels, kind: CrateKind) => {
  if (kind === MEDKIT) return buildMedkit();
  if (kind === MODULE) return [...buildModuleCrate(), ...layOnCrate(someModules(gunModels.modules))];
  return [...buildCrate(), ...layOnCrate(found(gunModels, kind))];
};

export const createWeaponModels = (gunModels: GunModels) => ({
  parts: once((name: WeaponName) => buildGun(name, gunModels[name], gunModels.modules)),
  ...Object.fromEntries((Object.keys(WEAPONS) as WeaponName[]).map((name) => [name, () => buildGun(name, gunModels[name], gunModels.modules)])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: (kinds: CrateKind[] = FOUND) =>
    Object.fromEntries(kinds.map((kind) => [kind, () => crateOf(gunModels, kind)])),
}) as unknown as WeaponModels;
