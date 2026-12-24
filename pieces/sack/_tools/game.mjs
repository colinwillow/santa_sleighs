// Boots the real game without a phone and runs steps in it. Used through g.sh
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import { pathToFileURL } from 'url';
const pw = createRequire(import.meta.url)('playwright'), W = ms => new Promise(r => setTimeout(r, ms)), OUT = process.argv[3], ROOT = new URL('../../..', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const PORT = 7100 + Math.floor(Math.random() * 400), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); await W(800);
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try { const land = process.env.LAND, c = await b.newContext({ viewport: land ? { width: 844, height: 390 } : { width: 390, height: 760 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true, isMobile: true }), p = await c.newPage();
p.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 200))); p.on('console', m => { const t = m.text(); if (/\[sack\]|\[pieces\]|error/i.test(t) && !/rapier/.test(t) && !/Failed to load/.test(t)) console.log('page:', t.slice(0, 300)); });
const t0 = Date.now(); await p.goto(`http://localhost:${PORT}/index.html?go=1`); for (let w = 0; w < 300; w++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.sack)).catch(() => false)) break; await W(1000); }
console.log('in play', Math.round((Date.now() - t0) / 1000), 's'); await p.evaluate(() => { const d = document.getElementById('err'); if (d) d.style.display = 'none'; setInterval(() => { for (const e of document.querySelectorAll('body > div')) if (e.id === 'fpschip' || /^(SPIKE CATCHER|BUILD \d)/.test(e.textContent || '')) e.style.visibility = 'hidden'; }, 200); }); await W(9000);
const shot = n => p.screenshot({ path: `${OUT}/${n}.png` }), st = () => p.evaluate(() => JAX.sack.SKLSack.map(L => ({ k: L.k, st: L.st, hp: L.hp, api: L.X && L.X.api.state, boxes: L.boxes.length, p: L.p.toArray().map(v => +v.toFixed(2)) })));
await (await import(pathToFileURL(process.argv[2]))).default({ p, c, W, shot, st, land }); console.log('sack errs', await p.evaluate(() => JAX.sack.SACK.err || 0)); } catch (e) { console.log('FAIL', e.message); }
await b.close(); srv.kill(); process.exit(0);
