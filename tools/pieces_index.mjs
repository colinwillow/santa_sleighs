// node tools/pieces_index.mjs  -> pieces/index.json from every pieces/<area>/<id>/piece.json. Generated: never edit or merge it by hand (tools/ship.sh runs this).
import { readdirSync, readFileSync, existsSync, writeFileSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..', 'pieces'), out = [], ids = new Set(); let bad = 0;
const TH = join(R, '_kit/thumbs'), pics = existsSync(TH) ? Object.fromEntries(readdirSync(TH).filter(f => f.endsWith('.webp')).map(f => [f.split('@')[0], f])) : {};
const KINDS = ['WEAPONS', 'THROWABLES', 'POWER-UPS', 'ENEMIES', 'VEHICLES', 'HOUSES', 'INTERIORS', 'PLACES', 'BASES', 'PROPS', 'MACHINES', 'EFFECTS', 'SURFACES', 'LAYOUTS'];
for (const a of readdirSync(R, { withFileTypes: true })) if (a.isDirectory() && !a.name.startsWith('_')) for (const d of readdirSync(join(R, a.name), { withFileTypes: true })) { if (!d.isDirectory()) continue;
  const dir = `${a.name}/${d.name}`, f = join(R, dir, 'piece.json'); if (!existsSync(f)) continue;
  let j; try { j = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { console.error(`BAD JSON ${dir}/piece.json: ${e.message}`); bad++; continue; }
  let ok = true; const say = m => { console.error(`${dir}: ${m}`); bad++; ok = false; };
  if (!j.id || !j.name) say('id and name are needed'); if (!KINDS.includes(j.kind)) say(`kind must be one of ${KINDS.join(', ')}`); if (ids.has(j.id)) say(`id "${j.id}" is used twice`); if (!(j.size > 0)) say('size (metres, longest side) is needed');
  if (!existsSync(join(R, dir, 'index.js'))) say('index.js is missing'); ids.add(j.id); if (ok) out.push({ ...j, dir, pic: pics[j.id] }); }
if (bad && process.argv[2] !== "--lenient") process.exit(1);   // --lenient (the site build): leave a broken piece out, keep the rest
out.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.id.localeCompare(b.id)); writeFileSync(join(R, 'index.json'), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); console.log(`pieces: ${out.length}`);
