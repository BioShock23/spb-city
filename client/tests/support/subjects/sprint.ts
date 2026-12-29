import { load } from '../load.ts';

export const loadSprint = async () => ({ ...await load('src/weapon/sprint.ts'), ...await load('src/player/stride.ts') });
