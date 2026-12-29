import { load } from '../load.ts';

export const loadCrates = async () => ({ ...await load('src/weapon/crates.ts'), ...await load('src/weapon/crates/grid.ts'), ...await load('src/weapon/arsenal.ts') });
