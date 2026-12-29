import { load } from '../load.js';

export const startCrash = async (game, { people, createCrashSound, foreign }) => (await load('src/car/crash.js')).startCrash({ game, people, createCrashSound, foreign });
