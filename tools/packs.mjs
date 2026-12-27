// THE START IN A FEW PIECES INSTEAD OF 900 REQUESTS.   Called by tools/fingerprints.mjs in the upload (.github/workflows/site.yml); nothing of it is committed.
// tools/start_files.json = what the start needs, in the order it asks (written by tools/start_files.mjs). Whatever those files import by name comes too, so a new module need not be entered by hand.
// Result: <site>/packs/<name>-<hash>.bin, zipped, and in files.json: packs: { name: { f, zip, raw, files: [[path, length] ...] } }. sw.js takes them apart; without them everything loads one by one as before.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'; import { join, dirname, posix } from 'path'; import { fileURLToPath } from 'url'; import { createHash } from 'crypto'; import zlib from 'zlib';
const KIND = f => /\.(js|json|html)$/.test(f) ? 'code' : /\.(mp3|jxa)$/.test(f) ? 'sound' : /\/(santa|title|art)\//.test(f) ? 'hero' : 'town';
export function packs(dir) {
  const list = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'start_files.json'), 'utf8')).files, want = new Set(), out = {}, text = new Map();
  const add = f => { if (want.has(f) || !existsSync(join(dir, f))) return; want.add(f); if (!f.endsWith('.js')) return; const s = readFileSync(join(dir, f), 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)\b[^'"`;]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) add(posix.join(posix.dirname(f), m[1])); };
  list.forEach(add); const by = {}; for (const f of want) (by[KIND(f)] ||= []).push(f); mkdirSync(join(dir, 'packs'), { recursive: true });
  const pack = (k, l) => { const parts = l.map(f => readFileSync(join(dir, f))), raw = Buffer.concat(parts), zip = zlib.gzipSync(raw, { level: 9 }), f = `packs/${k}-${createHash('sha1').update(raw).digest('hex').slice(0, 12)}.bin`;
    writeFileSync(join(dir, f), zip); console.log(`pack ${k}: ${parts.length} files, ${(raw.length / 1e6).toFixed(2)} MB, zipped ${(zip.length / 1e6).toFixed(2)} MB`); return { f, zip: zip.length, raw: raw.length, files: l.map((p, i) => [p, parts[i].length]) }; };
  for (const k of ['code', 'hero', 'town', 'sound']) if (by[k]) out[k] = pack(k, by[k]);
  // THE TOWN (street.html?town=3): two more, only for whoever asks for them, so they are kept apart from the four of the start (files.json: more). ring = until the town stands, its code first; round = what comes on the first lap (tools/town_files.mjs)
  const more = {}, T = join(dirname(fileURLToPath(import.meta.url)), 'town_files.json'); if (existsSync(T)) { const L = JSON.parse(readFileSync(T, 'utf8')); for (const k of ['ring', 'round']) { const had = new Set(want); L[k].forEach(add); const l = [...want].filter(f => !had.has(f)), of = [...l.filter(f => KIND(f) === 'code'), ...l.filter(f => KIND(f) !== 'code')]; if (l.length) more[k] = pack(k, of); } }
  return { packs: out, more };
}
