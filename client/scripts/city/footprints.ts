/** Контуры домов и дороги Ижевска для hills.py: node scripts/city/footprints.ts <куда писать json> */
import { readFileSync, writeFileSync } from 'node:fs';

Object.assign(globalThis, { __SPB_PLACE__: 'izhevsk' });
const { decodeCity } = await import('../../src/engine/shared/city/decode.ts');
const city = decodeCity(new Uint8Array(readFileSync(new URL('../../data/izhevsk.bin', import.meta.url))), true);
const { firstRing, ring, pointX, pointY } = city.buildings;
const decimetres = (value: number) => +value.toFixed(1);

const houses = Array.from({ length: firstRing.length - 1 }, (_, house) => {
  const outline: number[] = [];
  for (let i = ring[firstRing[house]!]!; i < ring[firstRing[house]! + 1]!; i++) outline.push(decimetres(pointX[i]!), decimetres(pointY[i]!));
  return outline;
});
const roads = city.roads.map(({ points }) => Array.from(points, decimetres));
writeFileSync(process.argv[2]!, JSON.stringify({ houses, roads }));
console.log('домов', houses.length, 'дорог', roads.length);
