// lane F: the TIPTOE prototype headless -- into the room, run (the meter fills, the house wakes), creep, leave presents, eat cookies, back up the chimney.
//   node tools/chimney_tip.mjs [outdir]
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url), pw = require('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] || '/tmp/chimtip', PORT = 7300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); mkdirSync(OUT, { recursive: true });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: false }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { const t = m.text(); if (/chimney|tiptoe/.test(t)) console.log('page:', t.slice(0, 300)); });
  await p.goto(`http://localhost:${PORT}/index.html?go=1`);
  for (let w = 0; w < 400; w++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.chim && JAX.chim.CHIM.built)).catch(() => false)) break; await W(1000); }
  await p.evaluate(() => { const d = document.getElementById('err'); if (d) d.style.display = 'none'; setInterval(() => { for (const e of document.querySelectorAll('body > div')) if (e.id === 'fpschip' || /^SPIKE CATCHER/.test(e.textContent || '')) e.style.visibility = 'hidden'; }, 200); });
  const st = n => p.evaluate(() => { const T = JAX.tip.TIP; return { wake: +T.wake.toFixed(2), woke: T.woke, src: T.src, creaks: T.creaks, bumps: T.bumps, wakes: T.wakes, presents: T.presents, cookies: T.cookies, toast: T.lastToast, btn: (document.getElementById('chimBtn') || {}).textContent, where: JAX.chim.st(), xl: window.XLIGHTS && XLIGHTS.stateOf('chimhouse') }; }).then(s => console.log(n, JSON.stringify(s)));
  const shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
  await p.evaluate(() => JAX.chim.room(-2, 3)); await W(4000); await st('in'); await shot('1_in');
  if (process.env.WAKE) { await p.evaluate(() => JAX.chim.room(0.4, -1.4)); await W(1500); await p.evaluate(() => JAX.tip.noise(1, 'gun')); await W(1200); await st('woke');
    await p.evaluate(() => JAX.chim.view([0.6, 1.5, -1.2], [2.3, .5, -3.6])); await W(2000); await shot('w_awake'); await p.evaluate(() => JAX.chim.view(null)); await W(9000); await st('later');
    console.log('errors', errs.slice(0, 6)); await b.close(); srv.kill(); process.exit(0); }
  /* run around (W held, turning): noise */
  await p.keyboard.down('KeyW'); for (let i = 0; i < 16; i++) { await W(700); if (i % 4 === 0) await st('run' + i); if (await p.evaluate(() => JAX.tip.TIP.woke)) break; } await p.keyboard.up('KeyW'); await st('after run');
  await p.evaluate(() => JAX.chim.view([0.4, 1.4, -1.4], [2.3, .4, -3.6])); await W(1500); await shot('2_woke_dog'); await p.evaluate(() => JAX.chim.view(null));
  await W(7000); await st('dozed?');
  await p.evaluate(() => JAX.chim.view([0.4, 1.4, -1.4], [2.3, .4, -3.6])); await W(1500); await shot('3_dog_asleep'); await p.evaluate(() => JAX.chim.view(null));
  /* jobs */
  await p.evaluate(() => JAX.chim.room(3.0, -1.6)); await W(2500); await st('near tree'); await shot('4_tree_btn'); console.log('act', await p.evaluate(() => JAX.tip.act())); await W(2500); await st('presents');
  await p.evaluate(() => JAX.chim.view([1.8, 2.0, .6], [4.6, .6, -2.6])); await W(1500); await shot('5_presents'); await p.evaluate(() => JAX.chim.view(null));
  await p.evaluate(() => JAX.chim.room(-1.95, -1.7)); await W(2500); await st('near table'); console.log('act', await p.evaluate(() => JAX.tip.act())); await W(2000); await st('cookies');
  await p.evaluate(() => JAX.chim.view([-0.9, 1.5, -1.6], [-1.95, .7, -2.8])); await W(1500); await shot('6_cookies_gone'); await p.evaluate(() => JAX.chim.view(null));
  /* back up the chimney */
  await p.evaluate(() => JAX.chim.room(0, -3.7)); await W(2500); await st('hearth'); await p.evaluate(() => JAX.chim.go());
  for (let i = 0; i < 120 && (await p.evaluate(() => JAX.chim.st())) !== 'out'; i++) await W(500); await W(2500); await st('out'); await shot('7_out_delivered');
  console.log('errors', errs.slice(0, 6)); await b.close(); srv.kill(); process.exit(0); })().catch(e => { console.error(e); srv.kill(); process.exit(1); });
