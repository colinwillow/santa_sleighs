// Frames of a weapon, chosen by hand:  node pieces/weapons_nice/_tools/strip.mjs <folder> <out.jpg> '<json>' [LOW]
// json = { cols, w, h, shots: [{ play, step, live (his clip runs on too), hit, yaw, pit, dist, at }], hold: ['models/characters/santa_nocoat.glb', clip file, 'gat_idle', time, his height in m], body: 1 (print where his body is) }
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile, rm, mkdtemp } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process'; import { tmpdir } from 'os';
const pw = createRequire(import.meta.url)('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'), [, , dirn, out, js, q] = process.argv, J = JSON.parse(js), W = J.w || 480, H = J.h || 480, cols = J.cols || 4;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer(async (a, r) => { try { const f = decodeURIComponent(new URL(a.url, 'http://x').pathname), b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const tmp = await mkdtemp(join(tmpdir(), 'strip-')), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
try { const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/pieces/weapons_nice/_tools/view.html`); await p.waitForFunction(() => window.READY, null, { timeout: 20000 }); console.log(JSON.stringify(await p.evaluate(([d, q]) => VIEW.load(d, q), ['weapons_nice/' + dirn, q])));
  if (J.hold) console.log('left hand in the weapon frame', JSON.stringify(await p.evaluate(h => VIEW.hold(...h), J.hold)));
  if (J.body) { const o = await p.evaluate(() => VIEW.body()); console.log('body above the gun, cm: rows z, columns x -25..25 (his outer side first)'); for (let z = -20; z <= 55; z += 5) console.log(String(z).padStart(4), Array.from({ length: 11 }, (_, i) => { const v = o[z + ',' + (i * 5 - 25)]; return (v === undefined ? '.' : String(Math.round(v * 100))).padStart(4); }).join('')); }
  const fs = []; for (const s of J.shots) { await p.evaluate(s => { if (s.play) VIEW.play(s.play); if (s.hit) VIEW.hit(s.hit); if (s.step) VIEW.step(s.step, s.live); }, s); await p.evaluate(s => VIEW.draw(s), { w: W, h: H, ...J.cam, ...s }); const f = join(tmp, fs.length + '.png'); await p.screenshot({ path: f }); fs.push(f); }
  await writeFile(join(tmp, 'l.json'), JSON.stringify(fs)); execFileSync('python3', ['-I', '-c', `import json,sys
from PIL import Image
f=json.load(open(sys.argv[1]));c=int(sys.argv[3]);w,h=Image.open(f[0]).size;s=Image.new('RGB',(w*c,h*-(-len(f)//c)))
for i,x in enumerate(f): s.paste(Image.open(x).convert('RGB'),(i%c*w,i//c*h))
s.save(sys.argv[2],quality=86)`, join(tmp, 'l.json'), out, String(cols)]); console.log(out);
} catch (e) { console.error('strip:', e.message); process.exitCode = 1; } finally { await b.close(); srv.close(); await rm(tmp, { recursive: true, force: true }); } if (errs.length) { console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 6).join('\n')); process.exitCode = 1; }
