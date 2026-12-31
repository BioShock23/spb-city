// The same deterministic road index and starting grid for Pages and the Rust service.
// No Wasm compiler is needed when only the server data is being generated.
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadCourses } from '../race/course.ts';

export function writeRaceData(dist: URL) {
  mkdirSync(dist, {recursive:true});
  const { goals, roads } = loadCourses();
  writeFileSync(new URL('race-roads.bin', dist), new Uint8Array(roads.bytes));
  writeFileSync(new URL('practice.json', dist), JSON.stringify(goals, (_key, value) =>
    typeof value === 'number' ? +value.toFixed(5) : value));
}

if (import.meta.main) writeRaceData(new URL('../../server/race-core/generated/', import.meta.url));
