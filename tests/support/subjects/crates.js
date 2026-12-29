import { load } from '../load.js';

export const loadCrates = async () => ({ ...await load('src/weapon/crates.js'), ...await load('src/weapon/crates/grid.js'), ...await load('src/weapon/arsenal.js') });
