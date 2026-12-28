import { load } from '../load.js';

export const loadSprint = async () => ({ ...await load('src/weapon/sprint.js'), ...await load('src/player/stride.js') });
