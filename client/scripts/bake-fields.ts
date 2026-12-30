import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { readArenas } from './battlefields/arenas.ts';
import { openBakery } from './battlefields/bundle.ts';
import { bakeLandmarks, bakeTiles, tilesUnder } from './battlefields/obstacles.ts';
import type { Obstacles, ObstacleTile } from './battlefields/obstacles.ts';

/** Запекает карты мест боя для ботов в server/fields. Запускать, когда поменялись места боя или застройка. */
const HANDS = 6;
const FIELDS = new URL('../../server/fields/', import.meta.url);

type Task = { kind: 'landmarks' } | { kind: 'tiles'; tiles: number[] } | { kind: 'fields'; numbers: number[]; obstacles: Obstacles };

const bakeFields = async (numbers: number[], obstacles: Obstacles) => {
  const arenas = readArenas();
  const bake = await openBakery(obstacles);
  for (const number of numbers) {
    const field = bake(arenas[number]);
    writeFileSync(new URL(`${String(number).padStart(2, '0')}.bin`, FIELDS), field);
    console.log(`${arenas[number].name}: ${Math.round(field.length / 1024)} КБ`);
  }
};

const work = (task: Task) => {
  if (task.kind === 'landmarks') return bakeLandmarks();
  return task.kind === 'tiles' ? bakeTiles(task.tiles) : bakeFields(task.numbers, task.obstacles);
};

const ask = <Answer>(task: Task) =>
  new Promise<Answer>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), ['hand']);
    child.once('message', (answer) => resolve(answer as Answer));
    child.once('exit', (code) => code && reject(new Error(`Помощник вышел с кодом ${code}`)));
    child.send(task);
  });

/** Делит работу поровну между помощниками. */
const share = <Item, Answer>(items: Item[], task: (part: Item[]) => Task) =>
  Promise.all(Array.from({ length: HANDS }, (_, hand) => ask<Answer>(task(items.filter((__, i) => i % HANDS === hand)))));

if (process.argv[2] === 'hand') {
  process.once('message', async (task: Task) => process.send!((await work(task)) ?? 'готово', () => process.exit()));
} else {
  const arenas = readArenas();
  const [landmarks, tiles] = await Promise.all([
    ask<Omit<Obstacles, 'tiles'>>({ kind: 'landmarks' }),
    share<number, ObstacleTile[]>(tilesUnder(arenas), (part) => ({ kind: 'tiles', tiles: part })),
  ]);
  const obstacles = { ...landmarks, tiles: tiles.flat().sort((a, b) => a.tile - b.tile) };
  mkdirSync(FIELDS, { recursive: true });
  await share([...arenas.keys()], (numbers) => ({ kind: 'fields', numbers, obstacles }));
}
