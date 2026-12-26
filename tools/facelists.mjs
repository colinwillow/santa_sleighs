// The hat and the long johns come off by lists of face numbers. This fails when a list is not made for the body the game loads now
// (the hat stopped flying, and nobody was told). Santa's are made by pieces/corner/santa/glove.py ... lists; the elf's by act/hatcut.py
import fs from 'fs';
const count = f => { const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); return Object.fromEntries(j.meshes.map(m => [m.name, j.accessors[m.primitives[0].indices].count])); };
const read = f => JSON.parse(fs.readFileSync(f)), bad = [], same = (f, what, a, b) => a === b || bad.push(`${f}: ${what} is made for ${a / 3} faces, the model has ${b / 3}`);
const S = count('pieces/corner/santa/santa3.glb'), E = count('pieces/corner/people/elf_moves.glb'), at = 'pieces/corner/santa/act/';
for (const [who, C] of [['three', S], ['elf', E]]) { const f = `${at}${who}/hat.json`, j = read(f); for (const k of ['body', 'ink']) same(f, k, j[k][0] * 3, C[k]); }
same('assets/garage/bare.json', 'the body', read('assets/garage/bare.json').n, S.body);
const r = read('assets/houses/hat.json').at(-1); same('assets/houses/hat.json', 'his body', r.skin, S.body); same('assets/houses/hat.json', 'his ink', r.ink, S.ink);
if (bad.length) { console.error('check FAIL: face lists\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('face lists fit the bodies');
