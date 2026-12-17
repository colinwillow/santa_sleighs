// GINGERBREAD PREVIEW SHEET: renders tools/ginger_preview.html (three.js r180, the real ginPaint GLSL) + the labelled atlas,
// writes textures/gingerbread/preview_sheet.jpg (the part shots go to a temp folder).
//   node tools/ginger_preview.mjs [path/to/three/vendor]   (default: ./vendor, else /home/user/jax/vendor)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync } from 'node:fs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), texd = join(root, 'textures/gingerbread'), tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'ginger-'));   /* the part shots; only the sheet goes in the repo */
const three = process.argv[2] || [join(root, 'vendor'), '/home/user/jax/vendor'].find(p => existsSync(join(p, 'three.module.min.js')));
if (!three) { console.error('no three.module.min.js: pass the vendor folder'); process.exit(1); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' };
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  const f = u.startsWith('/three/') ? join(three, u.slice(7)) : u.startsWith('/gingerbread/') ? join(texd, u.slice(13)) : u.startsWith('/tmp/') ? join(tmp, u.slice(5)) : join(root, 'tools', u.slice(1));
  if (!existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}`;
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const shot = async (view, w, h, name) => { const pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(view + ':', m.text().slice(0, 400)); }); pg.on('pageerror', e => console.error(view, 'error:', e.message));
  await pg.goto(`${base}/ginger_preview.html?view=${view}&w=${w}&h=${h}`); await pg.waitForFunction(() => window.READY, null, { timeout: 180000 });
  await pg.screenshot({ path: join(tmp, name) }); await pg.close(); console.log(name); };
await shot('house', 1400, 1000, 'preview_house.png');
await shot('blocks', 1400, 700, 'preview_blocks.png');
/* the atlas, labelled */
{ const names = JSON.parse(readFileSync(join(texd, 'tiles.json'), 'utf8')).tiles.map(t => t.name);
  const pg = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  await pg.setContent(`<body style="margin:0"><div style="position:relative;width:1024px;height:1024px;background:url(${base}/gingerbread/ginger_atlas_1k.webp)">${names.map((n, i) =>
    `<div style="position:absolute;left:${(i % 4) * 256 + 6}px;top:${Math.floor(i / 4) * 256 + 6}px;font:bold 17px sans-serif;color:#fff;background:rgba(30,15,10,.72);padding:2px 7px;border-radius:5px">${i} ${n}</div>`).join('')}</div></body>`);
  await pg.waitForTimeout(800); await pg.screenshot({ path: join(tmp, 'preview_atlas.png') }); await pg.close(); console.log('preview_atlas.png'); }
/* the sheet: atlas left, house + style row right */
{ const pg = await b.newPage({ viewport: { width: 2424, height: 1024 } }); const L = (i, n) => `<div style="position:absolute;left:${(i % 8) * 175 + 1060}px;top:${i < 8 ? 990 : 1012}px"></div>`;
  await pg.setContent(`<body style="margin:0;background:#1d1a26;font:bold 22px sans-serif;color:#fff"><img src="${base}/tmp/preview_atlas.png" style="position:absolute;left:0;top:0;width:1024px">
    <img src="${base}/tmp/preview_house.png" style="position:absolute;left:1024px;top:0;width:1400px;height:600px;object-fit:cover;object-position:50% 62%">
    <img src="${base}/tmp/preview_blocks.png" style="position:absolute;left:1024px;top:600px;width:1400px;height:424px;object-fit:cover">
    <div style="position:absolute;left:1044px;top:612px;background:rgba(30,15,10,.7);padding:3px 9px;border-radius:6px">one cube per PJ style: front row 0-7, back row 8-15 (left to right)</div>
    <div style="position:absolute;left:1044px;top:14px;background:rgba(30,15,10,.7);padding:3px 9px;border-radius:6px">0.5 m cells through ginPaint (three r180) -- blast hole = crumb (PJ 11)</div></body>`);
  await pg.waitForTimeout(1000); await pg.screenshot({ path: join(texd, 'preview_sheet.jpg'), type: 'jpeg', quality: 88 }); await pg.close(); console.log('preview_sheet.jpg', '(parts in ' + tmp + ')'); }
await b.close(); srv.close();
