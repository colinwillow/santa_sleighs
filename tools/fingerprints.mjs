// node tools/fingerprints.mjs <folder> <version>: writes <folder>/files.json, every file with the fingerprint of its content, for sw.js.
import { readdirSync, readFileSync, writeFileSync } from 'fs'; import { join } from 'path'; import { createHash } from 'crypto'; import { packs } from './packs.mjs';
const [dir, version] = process.argv.slice(2), files = {};
(function walk(d, p) { for (const e of readdirSync(d, { withFileTypes: true })) { const q = p + e.name; if (e.name.startsWith('.') || /^(v1|before|docs|packs)$/.test(q) || q === 'files.json' || q === 'sw.js') continue; if (e.isDirectory()) walk(join(d, e.name), q + '/'); else if (e.isFile()) files[q] = createHash('sha1').update(readFileSync(join(d, e.name))).digest('hex').slice(0, 12); } })(dir, '');
let P = {}; try { P = packs(dir); } catch (e) { console.log('no packs this time: ' + e.message); }
writeFileSync(join(dir, 'files.json'), JSON.stringify({ version, files, packs: P })); console.log(Object.keys(files).length + ' files, ' + version);
