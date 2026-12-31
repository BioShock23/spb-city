import './build-race.mjs';
import { readFileSync } from 'node:fs';
import { installRaceCore } from '../race/round.js';

const target = new URL('../../server/target/', import.meta.url);
const file = 'wasm32-unknown-unknown/wasm/race_core.wasm';
export const bytes = readFileSync(process.env.CARGO_TARGET_DIR
  ? process.env.CARGO_TARGET_DIR + '/' + file
  : new URL(file,target));
export const compiled = new WebAssembly.Module(bytes);
installRaceCore(compiled);
