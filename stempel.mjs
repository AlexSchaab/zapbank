// Vor jeder Veröffentlichung: node stempel.mjs
// Schreibt die Prüfsummen aller Dateien in sw.js. Ein Gerät übernimmt eine Version nur, wenn jede Datei dazu passt.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(f, import.meta.url)), sw = String(read('sw.js')), cache = sw.match(/CACHE = 'zapbank-(\d+)'/)[1], version = String(read('app.js')).match(/VERSION = (\d+)/)[1];
if (cache !== version) throw new Error(`CACHE ${cache} und VERSION ${version} sind verschieden`);
const files = new Function(`${sw.slice(sw.indexOf('const IDS'), sw.indexOf('// Ende der Liste'))};return FILES`)();
const sums = Object.fromEntries(files.map((f) => [f, createHash('sha256').update(read(f === './' ? 'index.html' : f)).digest('hex').slice(0, 16)]));
writeFileSync(new URL('sw.js', import.meta.url), sw.replace(/const SUMS = .*/, () => `const SUMS = ${JSON.stringify(sums)};`));
console.log(`Version ${version}: ${files.length} Dateien gestempelt`);
