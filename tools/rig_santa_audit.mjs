// WEAPON HOLD AUDIT (lane B, the rule from Dec 19: no hold / animation change ships without before + after pictures of EVERY weapon).
//   node tools/rig_santa_audit.mjs <repo copy> <outdir> <tag> [heroes=santa,cyanb]
// Runs the real game headless (Playwright + swiftshader) from a COPY of the repo (cp -al main, so nothing in the checkout changes), for each hero:
// every weapon -- pistol, rifle, Gatling (the mg slot; Santa's is the Gatling), melee (the F swing), the jug / grenade throw -- standing (idle),
// running, firing -- the rifle also close up from his front-LEFT (the support hand: idleL / fireL) (AUD_PFX=jax with the jax repo as <repo copy>: a Cyanide hero in the same engine, for the side-by-side); the hero pinned in place, the HUD hidden, the camera at his front-right three-quarter. Writes <outdir>/<tag>_<hero>.json (gunMountStat
// + the hands' heights per shot) and the PNGs; tools/rig_santa_audit_strip.py joins them into the side-by-side picture.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import fs from 'fs';
const [root, out, tag, heroesArg] = process.argv.slice(2), PFX = process.env.AUD_PFX || 'santa'; const heroes = (heroesArg || 'santa,cyanb').split(',');
fs.mkdirSync(out, { recursive: true });
const port = 8800 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of heroes) {
  const page = await browser.newPage({ viewport: { width: 400, height: 460 } });
  page.on('pageerror', e => console.log(hero, 'pageerror:', e.message));
  await page.addInitScript(([h, k]) => { try { localStorage.setItem(k + '.roster2', '1'); localStorage.setItem(k + '.char', h); } catch (e) {} }, [hero, PFX]);
  await page.goto(`http://localhost:${port}/?x=${Date.now()}`);
  await page.waitForFunction(h => window.JAX && window.JAX.model && window.JAX.RECS && window.JAX.RECS[h] && window.JAX.model === window.JAX.RECS[h].scene, hero, { timeout: 900000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.JAX.play());
  await page.waitForFunction(() => window.JAX.PLOAD.ms > 0 && !window.JAX.PLOAD.on && !(window.JAX.WARMUP && window.JAX.WARMUP.hold), null, { timeout: 300000 });
  await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; } canvas { visibility: visible !important; }'; document.head.appendChild(st);
    const J = window.JAX, P = J.player, at = P.pos.clone(); const pin = () => { P.pos.x = at.x; P.pos.z = at.z; requestAnimationFrame(pin); }; pin(); if (J.LOOT) { J.LOOT.magnet = -1; J.LOOT.take = -1; }
    const f = new J.model.position.constructor(); J.camHook = (cam, Pl) => { J.model.getWorldDirection(f); const C = J._audCam || { a: .6, d: 2.6, h: 1.25, l: .9 }, y = Math.atan2(f.x, f.z) + C.a, p = Pl.pos; cam.position.set(p.x + Math.sin(y) * C.d, p.y + C.h, p.z + Math.cos(y) * C.d); cam.lookAt(p.x, p.y + C.l, p.z); }; });
  const W = await page.evaluate(() => window.JAX.WEAPONS);
  const pads = (lx, ly, rx, ry) => page.evaluate(([lx, ly, rx, ry]) => { const p = window.JAX.pads; p.L.x = lx; p.L.y = ly; p.R.x = rx; p.R.y = ry; }, [lx, ly, rx, ry]);
  const stat = () => page.evaluate(() => { const J = window.JAX; let g = null; try { g = J.gunMountStat(); } catch (e) {} const rec = Object.values(J.RECS).find(r => r.scene === J.model); const B = n => { let b = null; J.model.traverse(o => { if (!b && o.isBone && o.name.endsWith(n)) b = o; }); return b; };
    const y = n => { const b = B(n); return b ? +(b.getWorldPosition(J.model.position.clone()).y - J.player.pos.y).toFixed(2) : null; };
    return { weapon: J.weaponNow ? J.weaponNow() : null, mount: g, handR: y('RightHand'), handL: y('LeftHand'), head: y('Head'),  }; });
  const res = {}; let n = 0;
  const close = async (w, phase) => { await page.evaluate(() => { window.JAX._audCam = { a: -.75, d: 1.35, h: 1.2, l: 1.0 }; }); await page.waitForTimeout(700); await shot(w, phase + 'L'); await page.evaluate(() => { window.JAX._audCam = null; }); };
  const shot = async (w, phase) => { const f = `${out}/${tag}_${hero}_${w}_${phase}.png`; await page.screenshot({ path: f }); res[w + '_' + phase] = Object.assign({ png: f }, await stat()); n++; };
  const weapons = [['pistol', 'pistol'], ['rifle', 'rifle'], ['gatling', 'mg']];
  for (const [w, slot] of weapons) {
    await pads(0, 0, 0, 0); await page.evaluate(i => { const J = window.JAX; J.LOAD.mode = 'all'; J.LOAD.runOn = false; J.swapTo(i); }, W.indexOf(slot)); await page.waitForTimeout(7000);
    await shot(w, 'idle'); if (w === 'rifle') await close(w, 'idle');
    await pads(0, -1, 0, 0); await page.waitForTimeout(1200); await shot(w, 'run');
    await pads(0, 0, 0, -1); await page.waitForTimeout(1300); await shot(w, 'fire'); if (w === 'rifle') await close(w, 'fire');
    await pads(0, 0, 0, 0); await page.waitForTimeout(500);
  }
  // melee: the F swing (with the pistol out, Cyanide's default melee)
  await page.evaluate(i => window.JAX.swapTo(i), W.indexOf('pistol')); await page.waitForTimeout(2500);
  await page.keyboard.down('KeyF'); await page.waitForTimeout(80); await page.keyboard.up('KeyF'); await page.waitForTimeout(260); await shot('melee', 'swing');
  await page.waitForTimeout(900);
  // the jug / grenade: G held = the wind-up, released = the throw
  await page.evaluate(i => window.JAX.swapTo(i), W.indexOf('pistol')); await page.waitForTimeout(2500); await shot('jug', 'idle');
  await page.keyboard.down('KeyG'); await page.waitForTimeout(700); await shot('jug', 'windup');
  await page.keyboard.up('KeyG'); await page.waitForTimeout(250); await shot('jug', 'throw'); await page.waitForTimeout(1500);
  fs.writeFileSync(`${out}/${tag}_${hero}.json`, JSON.stringify(res, null, 1));
  console.log('AUDIT', hero, n, 'shots ->', out);
  await page.close();
}
await browser.close(); srv.kill();
