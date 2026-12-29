import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { packedMetroData } from '../../src/engine/page/traffic/metro.js';
import { createWorkerStand } from '../support/worker-stand.js';

const read = file => readFileSync(new URL('../../' + file, import.meta.url));

test('Bundled city worker preserves the island corner and its street layer', { timeout: 60000 }, async () => {
  const worker = await createWorkerStand({ city: true });
  const raw = new Uint8Array(Buffer.concat([read('data/city.bin'), read('data/roads/routes.json')])).buffer;
  worker.send({ ...JSON.parse(read('tests/engine/requests/city.json')), raw, sub: packedMetroData });
  await worker.settle(answers => answers.length > 0);
  // A stock turret on the preceding edge used to add eight overlapping walls per corner.
  // Reference digests come from the validated island model, before the engine migration.
  for (const kind of [0, 1]) worker.send({ t: 2235, kind });
  const [buildings, street] = await worker.settle(answers => answers.length === 2);
  assert.equal(buildings.nW, 'a088ea2078cd');
  assert.equal(buildings.walls, 'd336184777ea');
  assert.equal(buildings.roof, '28cd724746a7');
  assert.equal(street.ground, '3644847265ca');
  assert.equal(street.dec, '2f71625a8985');
  assert.equal(street.inst, '53be3ab14d60');
});
