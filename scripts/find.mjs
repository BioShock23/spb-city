import { readFileSync } from 'node:fs';

const [file, pattern, before = 200, after = 300, limit = 10] = process.argv.slice(2);
const text = readFileSync(file, 'utf8');
let count = 0;
for (const match of text.matchAll(new RegExp(pattern, 'g'))) {
  if (count++ >= +limit) continue;
  console.log(`\n@${match.index}: ${text.slice(Math.max(0, match.index - before), match.index + +after)}`);
}
console.log(`\nВсего совпадений: ${count}`);
