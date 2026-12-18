// MENU ART: render a character (tools/menu_render.html, three r180 headless) to a transparent PNG.
//   node tools/menu_shot.mjs out.png "id=santa&clip=idle2&t=.4&w=1024&h=1024&yaw=-20"
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
export async function shots(list) {   /* list: [[outPath, query], ...] */
  const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/vendor/') || u.startsWith('/models/') || u.startsWith('/images/') ? join(root, u) : join(root, 'tools', u);
    if (!existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}`;
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [out, qs] of list) { const p = new URLSearchParams(qs), w = +p.get('w') || 1024, h = +p.get('h') || 1024;
    const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', e => console.error('page error:', e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('page:', m.text().slice(0, 300)); });
    await pg.goto(`${base}/menu_render.html?${qs}`); await pg.waitForFunction(() => window.READY, null, { timeout: 240000 });
    await pg.screenshot({ path: resolve(out), omitBackground: true }); await pg.close(); console.log(out); }
  await b.close(); srv.close(); }
if (process.argv[1] && process.argv[1].endsWith('menu_shot.mjs') && process.argv[2]) await shots([[process.argv[2], process.argv[3] || 'id=santa']]);
