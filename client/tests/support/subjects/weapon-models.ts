// @ts-nocheck
import { load } from '../load.ts';

export const loadWeaponModels = async (gunModels) => (await load('src/weapon/models.ts')).createWeaponModels(gunModels);
