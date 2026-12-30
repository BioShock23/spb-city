// @ts-nocheck
import { load } from '../load.ts';
import type { Crash } from '../../../src/car/crash.ts';

export const startCrash = async (game: object, { people, createCrashSound, foreign }: { people: object | null; createCrashSound: (...audio: unknown[]) => object | null; foreign?: () => object }): Promise<Crash> => (await load('src/car/crash.ts')).startCrash({ game, people, createCrashSound, foreign });
