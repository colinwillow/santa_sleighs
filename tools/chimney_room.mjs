// lane F: boot headless, drop straight into the pocket room, render fixed views.  node tools/chimney_room.mjs [outdir]  (VIEWS env: name:ex,ey,ez:lx,ly,lz;...)
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url), pw = require('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] || '/tmp/chimroom', PORT = 7400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); mkdirSync(OUT, { recursive: true });
const VIEWS = (process.env.VIEWS || 'wide:0,4.6,6.2:0,1.4,-3.5;fire:-1.2,1.7,-1.2:0,1.1,-4.6;tree:1.6,2.2,0.2:4.6,1.8,-3.2;chair:-0.4,1.4,-1.0:-2.6,0.8,-2.6;window:-3.5,2.2,1.8:-7,2.1,1.6;stairs:-2,2.5,1.5:3,2.2,5.6')
  .split(';').map(v => { const [n, e, l] = v.split(':'); return [n, e.split(',').map(Number), l.split(',').map(Number)]; });
const DPR = +(process.env.DPR || 1);
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { const t = m.text(); if (/chimney/.test(t)) console.log('page:', t.slice(0, 300)); });
  await p.goto(`http://localhost:${PORT}/index.html?go=1`);
  for (let w = 0; w < 400; w++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.chim && JAX.chim.CHIM.built)).catch(() => false)) break; await W(1000); }
  await p.evaluate(() => { const d = document.getElementById('err'); if (d) d.style.display = 'none'; setInterval(() => { for (const e of document.querySelectorAll('body > div')) if (e.id === 'fpschip' || /^SPIKE CATCHER/.test(e.textContent || '')) e.style.visibility = 'hidden'; }, 200); });
  if (process.env.OUTVIEWS) { for (const v of process.env.OUTVIEWS.split(';')) { const [n, e, l] = v.split(':'); await p.evaluate(([e, l]) => JAX.chim.wview(e, l), [e.split(',').map(Number), l.split(',').map(Number)]); await W(3000); await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n); }
    console.log('errors', errs.slice(0, 6)); await b.close(); srv.kill(); process.exit(0); }
  console.log('room', await p.evaluate(() => [JAX.chim.room(), JAX.chim.ROOM.n, JAX.chim.ROOM.bulbs.length])); await W(5000);
  await p.screenshot({ path: `${OUT}/game_cam.png` });
  for (const [n, e, l] of VIEWS) { await p.evaluate(([e, l]) => JAX.chim.view(e, l), [e, l]); await W(2500); await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n); }
  console.log('errors', errs.slice(0, 6)); await b.close(); srv.kill(); process.exit(0); })().catch(e => { console.error(e); srv.kill(); process.exit(1); });
