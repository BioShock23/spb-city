import { load } from '../load.js';

export const startCrash = async (game, { people, createCrashSound }) => (await load('src/car/crash.js')).startCrash({ game, people, createCrashSound });
