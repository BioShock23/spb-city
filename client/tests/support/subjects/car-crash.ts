// @ts-nocheck
import { load } from '../load.ts';

export const startCrash = async (game, { people, createCrashSound, foreign }) => (await load('src/car/crash.ts')).startCrash({ game, people, createCrashSound, foreign });
