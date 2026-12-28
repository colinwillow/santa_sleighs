// GPU memory of an address, by the game's own count (VITALS, assets/vitals.js), as on Colin's iPhone. Before anything with a new picture is pushed: docs/MEMORY.md
//   node tools/mem/gpu.mjs 'town=3&karen=1' --phone     one address, about a minute: MB now, the highest moment, the biggest pictures by name. --s=40 = that many seconds of play at least, --top=30
//   node tools/mem/gpu.mjs --phone --all                every address in tools/mem/pages.txt, two at a time (--two=3: three), one line each and a table at the end. Several addresses in one call work too
//   --at=<commit>   the same with the files as they were then;   --pics=<folder>   a picture of each at the end;   without --phone: as a player's computer
// What makes it honest: a finger, a screen of 3 points a pixel, navigator.webdriver hidden (or the game thinks a robot takes pictures and loads everything sharp), the world's picture one step down (its own sheet is 8 MB), and once
// the page stands NOTHING IS REALLY DRAWN: here a frame takes a second, and the sharp sheets come over in strips, one a frame, so a slow machine never got to see them. It walks, then waits until the number has stood still for 8 s.
import { createRequire } from 'module'; import http from 'http'; import { readFile } from 'fs/promises'; import { mkdirSync, readFileSync } from 'fs'; import { extname } from 'path'; import { execFileSync } from 'child_process';
const pw = createRequire(import.meta.url)('playwright'), ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, ''), A = process.argv.slice(2), opt = (n, d) => { const a = A.find(a => a.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; }, has = n => A.includes('--' + n);
const PHONE = has('phone'), LONG = +opt('s', 25), TOP = +opt('top', 24), AT = opt('at', ''), PICS = opt('pics', ''), M = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp4': 'video/mp4', '.css': 'text/css', '.svg': 'image/svg+xml' };
const list = has('all') ? readFileSync(ROOT + '/tools/mem/pages.txt', 'utf8').split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#') : A.filter(a => !a.startsWith('--')), git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { maxBuffer: 1 << 28 }), OLD = new Set(AT ? String(git('diff', '--name-only', AT)).split('\n').filter(Boolean) : []);
const s = http.createServer(async (a, r) => { try { const f = decodeURIComponent(new URL(a.url, 'http://x').pathname), b = OLD.has(f.slice(1)) ? git('show', AT + ':' + f.slice(1)) : await readFile(ROOT + f); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, k));
const sleep = ms => new Promise(k => setTimeout(k, ms)), n1 = x => x.toFixed(0);
async function one(q) {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
  try {
    const c = await b.newContext(PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }), p = await c.newPage(), t0 = Date.now();
    p.on('pageerror', e => bad.push(e.message.slice(0, 160)));
    await p.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); const P = WebGL2RenderingContext.prototype; for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[n]; P[n] = function (...a) { if (!window.BLIND) o.apply(this, a); }; }
      window.TOPS = []; let hi = 0; setInterval(() => { const V = window.VITALS; if (V && V.tex > hi + .5) { hi = V.tex; window.TOPS = V.textures(); } }, 250); });
    await p.goto(`http://127.0.0.1:${s.address().port}/${/\.html/.test(q) ? q : 'street.html?' + q}`); const ready = await p.waitForFunction(() => window.CORNER && (window.READY || window.SET), null, { timeout: 200000 }).then(() => 1, () => 0);
    await p.evaluate(() => { window.BLIND = 1; const S = window.SHARP; if (S?.set && window.LEAN) { S.set(1.75); S.tick = () => { }; } }); const look = () => p.evaluate(async () => { const L = (await import('/pieces/corner/strips.js')); return { lean: L.LOOK.lean, tex: VITALS.tex, peak: VITALS.peak, at: VITALS.peakAt, buf: VITALS.buf, rb: VITALS.rb, audio: VITALS.audio, sheets: L.SHEETS.list.length, sharp: L.SHEETS.list.filter(s => s.sharp).length, bad: L.SHEETS.list.filter(s => s.bad > 2).length }; });
    const first = await look(), touch = await c.newCDPSession(p), T = (type, x, y) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }).catch(() => { });
    if (PHONE) for (let i = 0; i < 3; i++) { await p.touchscreen.tap(195, 400).catch(() => { }); await sleep(700); }
    if (PHONE) { await T('touchStart', 90, 640); await T('touchMove', 90, 560); await sleep(LONG * 500); await T('touchEnd'); }
    let was = -1, still = 0, v; const t1 = Date.now(); while (Date.now() - t1 < 90000 && (still < 8 || Date.now() - t1 < LONG * 500)) { await sleep(1000); v = await look(); still = Math.abs(v.tex - was) < .3 ? still + 1 : 0; was = v.tex; }
    if (PICS) { mkdirSync(PICS, { recursive: true }); await p.evaluate(() => { window.BLIND = 0; }); await sleep(4000); await p.screenshot({ path: `${PICS}/${q.replace(/[^a-z0-9]+/gi, '_')}.jpg`, type: 'jpeg', quality: 85, scale: 'css', timeout: 90000 }).catch(e => bad.push('no picture')); }
    const o = { q, ready, still: still >= 8, first: first.tex, ...v, bad: v.bad, err: bad, top: await p.evaluate(() => window.TOPS), s: (Date.now() - t0) / 1000 };
    console.log(`${o.peak > 150 ? 'OVER ' : ''}${q}: ready ${n1(o.first)}, then ${n1(o.tex)}, highest ${n1(o.peak)} MB at ${n1(o.at)} s; buffers ${n1(o.buf)}, sound ${n1(o.audio)}; small copies ${o.lean ? 'yes' : 'NO'}, sheets ${o.sharp} sharp of ${o.sheets}${o.bad ? ', ' + o.bad + ' FAILED' : ''}${ready ? '' : ', NEVER READY'}${o.still ? '' : ', STILL MOVING'}${bad.length ? ', ERR ' + bad.slice(0, 2).join(' | ') : ''} (${n1(o.s)} s)`); return o;
  } catch (e) { console.log(q + ': FAILED ' + e.message.split('\n')[0]); return { q, fail: 1 }; } finally { await b.close(); }
}
const out = [], todo = list.map((q, i) => [q, i]); await Promise.all(Array.from({ length: +opt('two', 2) }, async () => { for (let x; x = todo.shift();) out[x[1]] = await one(x[0]); }));
if (out.length === 1 && out[0].top) console.log('HIGHEST MOMENT\n' + out[0].top.slice(0, TOP).map(x => x.join(' ')).join('\n'));
else console.log('\n' + out.map(o => o.fail ? `| ${o.q} | - |` : `| ${o.q} | ${n1(o.first)} | ${n1(o.tex)} | ${n1(o.peak)} |`).join('\n'));
s.close(); process.exit();
