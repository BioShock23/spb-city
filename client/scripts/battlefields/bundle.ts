import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { bundleForNode } from '../node-engine.ts';
import type { Circle } from '../../src/net/protocol.ts';
import type { Obstacles } from './obstacles.ts';

const root = new URL('../../', import.meta.url);

const ENTRY = `
export { openTown } from './scripts/battlefields/town.ts';
export { bakeField } from './scripts/battlefields/field.ts';
`;

/** Готовит город и отвечает, как запечь в нём одно место боя. */
export const openBakery = async (obstacles: Obstacles): Promise<(place: Circle) => Uint8Array> => {
  const folder = mkdtempSync(join(tmpdir(), 'spb-bake-'));
  try {
    const file = join(folder, 'engine.mjs');
    writeFileSync(file, await bundleForNode(root, { stdin: { contents: ENTRY, resolveDir: fileURLToPath(root) } }));
    const { openTown, bakeField } = await import(pathToFileURL(file) as unknown as string);
    const raw = Buffer.concat(['data/city.bin', 'data/roads/routes.json'].map((path) => readFileSync(new URL(path, root))));
    const { game } = await openTown(new Uint8Array(raw), obstacles);
    return (place) => bakeField(game, obstacles.tiles, place);
  } finally {
    rmSync(folder, { recursive: true });
  }
};
