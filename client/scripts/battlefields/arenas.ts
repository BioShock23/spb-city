import { readFileSync } from 'node:fs';

import type { Circle } from '../../src/net/protocol.ts';

export type Arena = Circle & { name: string };

/** Места боя по порядку, как они записаны на сервере. */
export const readArenas = (): Arena[] =>
  [...readFileSync(new URL('../../../server/src/arenas.rs', import.meta.url), 'utf8').matchAll(/name: "(.+)",\s+kind: .+,(?:\s+field: .+,)?\s+center: \((.+), (.+)\),\s+radius: (.+),/g)].map(
    ([, name, x, y, radius]) => ({ name, x: Number(x), y: Number(y), radius: Number(radius) }),
  );
