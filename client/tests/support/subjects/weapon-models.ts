// @ts-nocheck
import { load } from '../load.ts';

export const loadWeaponModels = async (gunModels: object) => (await load('src/weapon/models.ts')).createWeaponModels(gunModels);
