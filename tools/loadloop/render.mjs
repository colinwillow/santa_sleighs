// Makes the pictures of the loading loop in a browser without a window, one after the other with fixed steps of time (never filmed live).
//   node tools/loadloop/render.mjs still <seconds> <folder>       one picture upright (still_t.png) and one sideways (still_w.png)
//   node tools/loadloop/render.mjs rough <first>-<last> <folder>   rough film pictures, upright, 270 wide, 15 a second: 0-209 is one round, 0w-209 sideways
import { createRequire } from 'module';
import http from 'http';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), pw = createRequire(join(ROOT, 'x.js'))('playwright'), [what = 'still', sec = '0', out = 'loop_out'] = process.argv.slice(2), SIZE = { t: [886, 1920], w: [1920, 886] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const web = http.createServer(async (q, r) => { try { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname), b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => web.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 443, height: 960 }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('error', e.message));
await p.goto(`http://127.0.0.1:${web.address().port}/street.html?drive=coupe&hunt=0&shot=1&santa=1&mail=0&people=0&read=0&bed=0&roger=0`); await p.waitForFunction(() => window.READY, null, { timeout: 300000 }); await p.waitForTimeout(5000);
/* he gets in, sits, and the game stands still from then on */
await p.evaluate(async () => { const C = CORNER, P = C.H.P, d = DRIVE.J.pos.clone().set(1.75, 0, -.5).applyMatrix4(DRIVE.A.root.matrixWorld); P.pos.set(d.x, d.y, d.z); for (let i = 0; i < 10; i++) C.step(1 / 60, 1); DRIVE.press(); for (let i = 0; i < 420; i++) C.step(1 / 60, 1); if (DRIVE.J.state !== 'drive') throw new Error('he does not sit in the car: ' + DRIVE.J.state); const m = await import('/tools/loadloop/scene.js'); window.F = await m.film(); });
await mkdir(out, { recursive: true }); const shot = async (k, t, f) => { await writeFile(f, Buffer.from((await p.evaluate(([t, w, h, k]) => F.shot(t, w, h, F.VIEW[k]), [t, ...SIZE[k], k])).split(',')[1], 'base64')); };
if (what === 'still') for (const k of ['t', 'w']) { await p.setViewportSize({ width: SIZE[k][0], height: SIZE[k][1] }); await p.waitForTimeout(400); await shot(k, +sec, join(out, `still_${k}.png`)); }
if (what === 'rough') { const k = sec.includes('w') ? 'w' : 't', Z = k === 'w' ? [586, 270] : [270, 586]; await p.setViewportSize({ width: Z[0], height: Z[1] }); await p.waitForTimeout(400); const [n0, n1] = sec.replace('w', '').split('-').map(Number), t0 = Date.now(); for (let n = n0; n <= n1; n++) await writeFile(join(out, `${k}${String(n).padStart(4, '0')}.png`), Buffer.from((await p.evaluate(([t, w, h, k]) => F.shot(t, w, h, F.VIEW[k]), [n / 15, ...Z, k])).split(',')[1], 'base64')); console.log('pictures', n0, 'to', n1, 'in', Math.round((Date.now() - t0) / 1000), 's'); }
await b.close(); web.close(); process.exit(0);
