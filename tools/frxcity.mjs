// (Santa, lane G, push d) FRACTURE HOUSES IN THE CITY, headless: node tools/frxcity.mjs [--rapier=DIR] [--out=DIR] [--desktop]
// Boots the MAIN game (no ?sb), waits for play + the house types, then moves her out of town along a few lines (the chunks stream in), and prints the
// lots that became houses (FRXCITY.n, the live houses + where), draws / tris / frame ms in view of the nearest house, and a blast on it (physics ms).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { existsSync, readFileSync, mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const OUT = arg('out') || path.join(root, 'images/perf'); mkdirSync(OUT, { recursive: true });
const port = 8860 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
const W = ms => new Promise(r => setTimeout(r, ms));
await W(800);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const DESK = process.argv.includes('--desktop');
  const ctx = await browser.newContext(DESK ? { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 } : { ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = [];
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]);
    r.fulfill({ status: 200, contentType: f.endsWith('.mjs') || f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', body: readFileSync(f) }); });
  page.on('pageerror', e => errs.push(e.message.slice(0, 300))); page.on('console', m => { const t = m.text(); if (/fracture/i.test(t)) console.log('  console:', t.slice(0, 300)); });
  await page.addInitScript(() => { try { localStorage.setItem('santa.alive', 'ok'); localStorage.setItem('santa.crashes', '0'); localStorage.setItem('santa.god', '1'); } catch (e) {}
    const F = window.__fs = { frames: [] }; let last = 0; const tick = now => { requestAnimationFrame(tick); if (last) F.frames.push(+(now - last).toFixed(1)); last = now; }; requestAnimationFrame(tick); });
  const t0 = Date.now(); await page.goto(`http://localhost:${port}/index.html?go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && (JAX.frx.ready || JAX.frx.err))).catch(() => false)) break; await W(1000); }
  console.log('in play + types in', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(await page.evaluate(() => ({ err: JAX.frx.err, load: JAX.frx.loadMs, types: Object.keys(JAX.frx.types), city: JAX.frx.city }))));
  // walk her out: hold a position for a while at each step (the chunks build a few a second)
  const lines = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (const [dx, dz] of lines) for (let r = 60; r <= 300; r += 30) {
    await page.evaluate(([dx, dz, r]) => { const P = JAX.frxPlayer(), s = JAX.frxSpawn(); P.pos.set(s[0] + dx * r, 30, s[2] + dz * r); P.vel.set(0, 0, 0); }, [dx, dz, r]); await W(2200); }
  const back = await page.evaluate(() => JAX.frxCity.log.slice(-1)[0]); console.log('placed so far', JSON.stringify(await page.evaluate(() => JAX.frxCity.log)));
  if (back) { await page.evaluate(([f, x, z]) => { const P = JAX.frxPlayer(); P.pos.set(x - 3, 30, z + 14); P.vel.set(0, 0, 0); }, back); await W(9000); }
  const st = await page.evaluate(() => ({ n: JAX.frxCity.n, live: JAX.frx.houses.map(H => [H.name, Math.round(H.x), Math.round(H.z)]), chunks: JAX.frxChunks() }));
  console.log('city', JSON.stringify(st));
  // the nearest house: stand by it, numbers calm, one blast, numbers busy, a frame
  if (st.live.length) { const [nm, hx, hz] = st.live[st.live.length - 1];
    await page.evaluate(([hx, hz]) => { const P = JAX.frxPlayer(); JAX.camHook = (cam, Q) => { Q.pos.set(hx - 3, .05, hz + 12); Q.vel.set(0, 0, 0); cam.position.set(hx + 6, 6, hz + 20); cam.lookAt(hx, 3, hz); }; }, [hx, hz]); await W(5000);
    const hud = () => page.evaluate(() => { const F = JAX.frx, f = window.__fs.frames.splice(0).sort((a, b) => a - b), I = JAX.frxInfo();
      return { live: F.houses.length, bodies: F.bodies.length, debris: F.debris.length, draws: I.calls, tris: I.tris, phys: +F.msPhS.toFixed(2), n: f.length, avg: f.length ? +(f.reduce((a, b) => a + b, 0) / f.length).toFixed(1) : 0, p95: f.length ? f[Math.floor(f.length * .95)] : 0 }; });
    await page.evaluate(() => window.__fs.frames.splice(0)); await W(3000); console.log('calm', JSON.stringify(await hud()));
    await page.screenshot({ path: path.join(OUT, 'frxcity_intact.png') });
    await page.evaluate(([hx, hz]) => JAX.frxBlast(hx, 1.2, hz + 3, 2.6, 1.2), [hx, hz]); await W(400); await page.screenshot({ path: path.join(OUT, 'frxcity_mid.png') }); await W(2000);
    console.log('busy', JSON.stringify(await hud())); await W(5000); console.log('after', JSON.stringify(await hud())); await page.screenshot({ path: path.join(OUT, 'frxcity_after.png') }); }
  if (errs.length) console.log('PAGE ERRORS:', errs.slice(0, 5));
} finally { await browser.close(); srv.kill(); }
