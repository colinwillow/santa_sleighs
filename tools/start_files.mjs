// node tools/start_files.mjs   what the start (start.html) asks for until its picture goes, in that order -> tools/start_files.json, from which the upload makes the packs (tools/packs.mjs). Run it again when much about the start has changed; a file that is missing in it only comes by itself.
// The music is left out on purpose: it comes after the picture has gone (assets/music.js)
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile } from 'fs/promises'; import { join, extname, dirname } from 'path'; import { fileURLToPath } from 'url';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright'); }
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png' }, all = [];
const OUT = /^(images\/(start|load)\/|icons\/|audio\/mu_|start\.html|fresh\.js|sw\.js|files\.json|pieces\/corner\/(screen|title\/(where|guard|begin|loop|bulbs|wait))\.js)/;
for (const [width, height] of [[390, 844], [844, 390]]) {
  let n = 0; const s = http.createServer(async (q, r) => { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1); try { const b = await readFile(join(R, f)); n++; if (!OUT.test(f) && !all.includes(f)) all.push(f); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, k));
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/start.html`); await p.waitForFunction(() => window.COVERED?.log.open, null, { timeout: 240000, polling: 200 }); console.log(`${width} x ${height}: ${n} requests`, JSON.stringify(await p.evaluate(() => COVERED.log)), all.length, 'files so far'); await b.close(); s.close();
}
await writeFile(join(R, 'tools/start_files.json'), JSON.stringify({ files: all }, null, 0).replace(/,/g, ',\n') + '\n'); console.log(all.length + ' files');
