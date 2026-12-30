import './browser.ts';
import { readFileSync } from 'node:fs';
import { createSeat } from './seat.ts';
import { openTown } from './town.ts';

/** Сколько боёв ведёт сразу. В остальных ботов ведут браузеры. */
const SEATS = 4;
const FRAME = 1000 / 60;

const read = (name: string) => readFileSync(new URL(name, import.meta.url));

const url = process.argv[2] ?? 'ws://127.0.0.1:5191/drive';
const town = await openTown(new Uint8Array(read('city.bin')), JSON.parse(read('obstacles.json').toString('utf8')));
const seats = Array.from({ length: SEATS }, () => createSeat({ url, town }));
console.log(`погонщик готов, память ${Math.round(process.memoryUsage().rss / 1e6)} МБ`);

setInterval(() => {
  for (const seat of seats) seat.step();
}, FRAME);
