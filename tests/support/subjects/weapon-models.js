import { load } from '../load.js';

export const loadWeaponModels = async (gunModels) => (await load('src/weapon/models.js')).createWeaponModels(gunModels);
