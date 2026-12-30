import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { bakeLandmarks, bakeTiles, battleTiles } from './obstacles.ts';
import type { ObstacleTile, Obstacles } from '../src/drover/obstacles.ts';

/** Запекает преграды мест боя в data/obstacles.json. Запускать, когда поменялись места боя или застройка. */
const HANDS = 6;

const ask = <Answer>(task: number[] | null) =>
  new Promise<Answer>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), ['hand']);
    child.once('message', (answer) => resolve(answer as Answer));
    child.once('exit', (code) => code && reject(new Error(`Помощник вышел с кодом ${code}`)));
    child.send({ task });
  });

if (process.argv[2] === 'hand') {
  process.once('message', async ({ task }: { task: number[] | null }) => process.send!(task ? await bakeTiles(task) : await bakeLandmarks(), () => process.exit()));
} else {
  const tiles = battleTiles();
  const [landmarks, ...parts] = await Promise.all([
    ask<Omit<Obstacles, 'tiles'>>(null),
    ...Array.from({ length: HANDS }, (_, hand) => ask<ObstacleTile[]>(tiles.filter((__, i) => i % HANDS === hand))),
  ]);
  const baked = parts.flat().sort((a, b) => a.tile - b.tile);
  const lines = baked.map((tile) => `  ${JSON.stringify(tile)}`).join(',\n');
  writeFileSync(new URL('../data/obstacles.json', import.meta.url), `{"outlines":${JSON.stringify(landmarks.outlines)},\n"walls":${JSON.stringify(landmarks.walls)},\n"tiles":[\n${lines}\n]}\n`);
  console.log(`плиток ${baked.length}, машин ${baked.reduce((sum, { cars }) => sum + cars.length / 4, 0)}, стен памятников ${landmarks.walls.length}`);
}
