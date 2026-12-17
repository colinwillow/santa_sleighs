// GINGERBREAD ATLAS: paints tools/ginger_atlas.html in headless Chromium and writes textures/gingerbread/
//   ginger_atlas.webp (2048, colour) + _1k, ginger_glow.webp (emissive) + _1k, ginger_rough.webp (roughness), ginger_block_atlas.webp (1024, the 2x2 drop-in)
//   node tools/ginger_atlas.mjs        (Playwright + Chromium; seeded, same output every run)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'textures/gingerbread');
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');   /* CommonJS require: finds the machine's global Playwright too */
const b = await chromium.launch(), pg = await b.newPage();
pg.on('console', m => console.log('page:', m.text())); pg.on('pageerror', e => { console.error('page error:', e.message); process.exitCode = 1; });
await pg.goto(pathToFileURL(join(root, 'tools/ginger_atlas.html')).href);
await pg.waitForFunction(() => window.GINGER && window.GINGER.done, null, { timeout: 120000 });
const grab = (id, w, q) => pg.evaluate(([id, w, q]) => { const s = document.getElementById(id); let c = s;
  if (w !== s.width) { c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, w, w); }
  return c.toDataURL('image/webp', q); }, [id, w, q]);
const save = (name, url) => { const buf = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(out, name), buf); console.log(name, (buf.length / 1024).toFixed(0) + ' KB'); };
save('ginger_atlas.webp', await grab('col', 2048, 0.9));
save('ginger_atlas_1k.webp', await grab('col', 1024, 0.92));
save('ginger_glow.webp', await grab('glow', 1024, 0.9));
save('ginger_rough.webp', await grab('rough', 1024, 0.85));
save('ginger_block_atlas.webp', await grab('blk', 1024, 0.9));
const names = await pg.evaluate(() => window.GINGER.names);
const ROLE = { cookie: 'plain gingerbread wall (PJ 0, 13)', cookie_iced: 'wall variant: piped icing panel', cookie_swirl: 'wall variant: icing swirls', cookie_snowflake: 'wall variant: iced snowflake',
  crumb: 'broken face / debris inside (PJ 11)', choc_shingle: 'scalloped glossy chocolate roof (PJ 3)', icing_trim: 'icing drape band (PJ 2)', candy_stripe: 'candy cane (PJ 1, 9, 10)',
  peppermint: 'peppermint accent (PJ 7)', gumdrop: 'sugared gumdrop block (PJ 8)', cookie_stone: 'cookie-stone base (PJ 5)', window_glow: 'frosted glowing window (PJ 4, glow map)',
  snow_top: 'snow, every top face (PJ 15 all faces)', snow_cap_side: 'snow cap + drips, side of a top course (PJ 12)', cookie_top: 'sugar-dusted cookie top (PJ 14)', rope_pillar: 'twisted cookie rope pillar (PJ 6)' };
writeFileSync(join(out, 'tiles.json'), JSON.stringify({ atlas: 'ginger_atlas.webp', size: 2048, grid: 4, cell: 512, gutter: 16, face: 480, order: 'index = row * 4 + col, row 0 at the image top (uv v = 1 after flipY)',
  tiles: names.map((n, i) => ({ i, name: n, row: i >> 2, col: i & 3, role: ROLE[n] })) }, null, 1));
console.log('tiles.json', names.length);
await b.close();
