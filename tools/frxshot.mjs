// (Santa, lane G, from Cyanide's tools/frxshot.mjs) FRACTURE SANDBOX frames + numbers (12n): node tools/frxshot.mjs [--rapier=DIR] [--desktop] [--out=DIR] [--ls='{"santa.frxphys":"OWN"}']
// Boots ?sb=fracture headless (iPhone-13 emulation unless --desktop), waits for the houses, then per house: the intact frame, a blast at the
// front wall's foot, a frame mid-blast (+0.25 s), a second blast, and the rubble after (+5 s). Prints the HUD numbers (bodies, debris, chunks, draws,
// tris, frame ms, physics ms) and the worst frames while it all moves. --rapier=DIR serves @dimforge/rapier3d-compat from DIR/dist (the CDN is
// blocked here). Frames: --out (default images/perf).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { existsSync, readFileSync, mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const OUT = arg('out') || path.join(root, 'images/perf'), LS = arg('ls') || '{}', TAG = arg('tag') || 'frx'; mkdirSync(OUT, { recursive: true });
const port = 8780 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
const W = ms => new Promise(r => setTimeout(r, ms));
await W(800);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
try {
  const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const DESK = process.argv.includes('--desktop');
  const ctx = await browser.newContext(DESK ? { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 } : { ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = [];
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]);
    r.fulfill({ status: 200, contentType: f.endsWith('.mjs') || f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', body: readFileSync(f) }); });
  page.on('pageerror', e => errs.push(e.message.slice(0, 300))); page.on('console', m => { const t = m.text(); if (/fracture|rapier/i.test(t)) console.log('  console:', t.slice(0, 300)); });
  await page.addInitScript(([ls]) => { try { localStorage.setItem('santa.alive', 'ok'); localStorage.setItem('santa.crashes', '0'); localStorage.setItem('santa.god', '1'); localStorage.setItem('santa.flt', 'OFF'); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    const F = window.__fs = { frames: [] }; let last = 0; const tick = now => { requestAnimationFrame(tick); if (last) F.frames.push(+(now - last).toFixed(1)); last = now; }; requestAnimationFrame(tick); }, [LS]);
  const t0 = Date.now();
  await page.goto(`http://localhost:${port}/?sb=fracture&go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 900; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && (JAX.frx.err || (JAX.frx.ready && JAX.frx.placed)))).catch(() => false)) break; await W(1000); }
  await W(4000);
  const st0 = await page.evaluate(() => ({ err: JAX.frx.err, load: JAX.frx.loadMs, houses: JAX.frx.houses.map(H => [H.name, H.nb, H.ns, H.J.tris]), atlas: JAX.frx.atlasMB }));
  console.log('ready in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(st0));
  if (st0.err) throw new Error(st0.err);
  await page.waitForFunction(() => JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady, null, { timeout: 120000 }).catch(() => console.log('  (rapier not ready: OWN fallback)'));
  const hud = () => page.evaluate(() => { const F = JAX.frx; const f = window.__fs.frames.splice(0); f.sort((a, b) => a - b);
    return { bodies: F.bodies.filter(b => !b.rest).length, rubble: F.bodies.filter(b => b.rest).length, debris: F.debris.length - F.sinking, draws: F.dpf, tris: F.tpf, frame: +F.fmsS.toFixed(1), phys: +F.msPhS.toFixed(2), sup: F.msSup,
      n: f.length, avg: f.length ? +(f.reduce((a, b) => a + b, 0) / f.length).toFixed(1) : 0, p95: f.length ? f[Math.floor(f.length * .95)] : 0, max: f.length ? f[f.length - 1] : 0, err: F.err }; });
  const shot = async (name) => { await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) { if (e.id === 'frxhud' || e.closest('#frxhud') || e.tagName === 'CANVAS') continue; const t = e.textContent || ''; if (/SPIKE CATCHER|BUILD \d+ ·/.test(t) && e.children.length < 40 && !e.querySelector('canvas')) e.style.visibility = 'hidden'; } }); await page.screenshot({ path: path.join(OUT, `${TAG}_${name}.png`) }); };
  // aim: stand her in front of the house, the camera behind her
  const stand = (i, wide) => page.evaluate(([i, wide]) => { const H = JAX.frx.houses[i], zf = H.z + H.J.hi[2]; JAX.camHook = (cam, P) => { P.pos.set(H.x - 5.2, .05, zf + 3.2); P.vel.set(0, 0, 0); P.yaw = Math.PI * .92; P.hp = 999;
      if (wide) { cam.position.set(H.x + 2, 9, zf + 22); cam.lookAt(H.x, 2.5, H.z); } else { cam.position.set(H.x + 7.5, 3.0, zf + 11); cam.lookAt(H.x - .5, 4.8, H.z); } const f = wide ? 62 : 62; if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }; }, [i, !!wide]);
  if (arg('eval')) { await stand(0); await W(2500); console.log('EVAL', JSON.stringify(await page.evaluate(arg('eval')))); await shot('probe'); process.exitCode = 0; throw 'done'; }
  const rows = [];
  for (const i of (await page.evaluate(() => JAX.frx.houses.map((H, i) => i)))) {
    await stand(i); await W(1500); await page.evaluate(() => window.__fs.frames.splice(0)); await W(1000);
    const calm = await hud(); await shot(`h${i}_intact`);
    await page.evaluate(i => { const H = JAX.frx.houses[i]; JAX.frxBlast(H.x - 1.2, 1.2, H.z + H.J.hi[2] - .6, 2.6, 1.2); }, i);
    await W(250); await shot(`h${i}_mid`); await W(1200);
    await page.evaluate(i => { const H = JAX.frx.houses[i]; JAX.frxBlast(H.x + 1.6, 1.0, H.z + H.J.hi[2] - .8, 2.6, 1.2); JAX.frxBlast(H.x + 3.2, 3.5, H.z + 1, 2.4, 1); }, i);
    await W(300); await shot(`h${i}_mid2`); const busy = await hud(); await W(5000);
    const after = await hud(); await shot(`h${i}_after`);
    rows.push({ house: i, calm, busy, after });
    console.log(`house ${i}: calm ${JSON.stringify(calm)}\n         busy ${JSON.stringify(busy)}\n        after ${JSON.stringify(after)}`);
  }
  await stand(1, true); await W(1500); await shot('all_after');
  await page.evaluate(() => JAX.frxReset()); await W(1500); await shot('all_reset'); console.log('after RESET', JSON.stringify(await hud()));
  if (errs.length) console.log('PAGE ERRORS:', errs.slice(0, 5));
} catch (e) { if (e !== 'done') throw e; } finally { await browser.close(); srv.kill(); }
