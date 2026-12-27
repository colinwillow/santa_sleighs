// THE START IN A FEW PIECES INSTEAD OF 900 REQUESTS.   Called by tools/fingerprints.mjs in the upload (.github/workflows/site.yml); nothing of it is committed.
// tools/start_files.json = what the start needs, in the order it asks (written by tools/start_files.mjs). Whatever those files import by name comes too, so a new module need not be entered by hand.
// Result: <site>/packs/<name>-<hash>.bin, zipped, and in files.json: packs: { name: { f, zip, raw, files: [[path, length] ...] } }. sw.js takes them apart; without them everything loads one by one as before.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'; import { join, dirname, posix } from 'path'; import { fileURLToPath } from 'url'; import { createHash } from 'crypto'; import zlib from 'zlib';
const KIND = f => /\.(js|json|html)$/.test(f) ? 'code' : /\.(mp3|jxa)$/.test(f) ? 'sound' : /\/(santa|title|art)\//.test(f) ? 'hero' : 'town';
export function packs(dir) {
  const list = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'start_files.json'), 'utf8')).files, want = new Set(), out = {}, text = new Map();
  const add = f => { if (want.has(f) || !existsSync(join(dir, f))) return; want.add(f); if (!f.endsWith('.js')) return; const s = readFileSync(join(dir, f), 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)\b[^'"`;]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) add(posix.join(posix.dirname(f), m[1])); };
  list.forEach(add); const by = {}; for (const f of want) (by[KIND(f)] ||= []).push(f); mkdirSync(join(dir, 'packs'), { recursive: true });
  for (const k of ['code', 'hero', 'town', 'sound']) { if (!by[k]) continue; const parts = by[k].map(f => readFileSync(join(dir, f))), raw = Buffer.concat(parts), zip = zlib.gzipSync(raw, { level: 9 }), f = `packs/${k}-${createHash('sha1').update(raw).digest('hex').slice(0, 12)}.bin`;
    writeFileSync(join(dir, f), zip); out[k] = { f, zip: zip.length, raw: raw.length, files: by[k].map((p, i) => [p, parts[i].length]) }; console.log(`pack ${k}: ${parts.length} files, ${(raw.length / 1e6).toFixed(2)} MB, zipped ${(zip.length / 1e6).toFixed(2)} MB`); }
  return out;
}
