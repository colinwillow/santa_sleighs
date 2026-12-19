// lane H: boot the game headless, frame Santa close at NIGHT, and save SELF-LIGHT OFF / ON frames + the sweep's numbers.
//   node tools/selflit_shot.mjs [outdir]
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url), pw = require('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] || '/tmp/selflit', PORT = 7700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); mkdirSync(OUT, { recursive: true });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300)));
    await p.addInitScript(() => { try { localStorage.setItem('santa.alive', 'ok'); localStorage.setItem('santa.crashes', '0'); localStorage.setItem('santa.god', '1'); localStorage.setItem('santa.time2', 'NIGHT'); localStorage.setItem('santa.splash', 'OFF'); } catch (e) {} });
    await p.goto(`http://localhost:${PORT}/index.html?go=1`);
    for (let w = 0; w < 400; w++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await W(1000); }
    await W(6000);
    await p.evaluate(() => { const d = document.getElementById('err'); if (d) d.style.display = 'none'; setInterval(() => { for (const e of document.querySelectorAll('body > div')) if (/SPIKE CATCHER|BUILD \d+ /.test(e.textContent || '') && !e.querySelector('canvas')) e.style.visibility = 'hidden'; }, 200);
      JAX.camHook = (cam, P) => { const y = P.yaw || 0, fx = Math.sin(y), fz = Math.cos(y); cam.position.set(P.pos.x + fx * 3.2 + fz * 1.2, P.pos.y + 1.7, P.pos.z + fz * 3.2 - fx * 1.2); cam.lookAt(P.pos.x, P.pos.y + 1.0, P.pos.z); }; });
    const shot = async n => { await W(2500); await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n, JSON.stringify(await p.evaluate(() => { const S = JAX.SELFL.SELFL; return { on: S.on, n: S.n, mats: S.mats, glowN: S.glowN, ms: +S.ms.toFixed(1), err: S.err || '' }; }))); };
    await p.evaluate(() => { JAX.SELFL.SELFL.on = false; JAX.SELFL.SELFL.t = 0; }); await shot('off');
    await p.evaluate(() => { JAX.SELFL.SELFL.on = true; JAX.SELFL.SELFL.t = 0; }); await shot('on');
  } finally { await b.close(); srv.kill(); } })();
