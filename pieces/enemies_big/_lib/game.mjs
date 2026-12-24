// The new snowmen in the REAL game, headless: boot, ten at Santa, one killed ball by ball with real bullet hits, the toggle both ways, and frames for a sheet.
//   node pieces/enemies_big/_lib/game.mjs <outdir> [DAY|NIGHT|DREAM]
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url), pw = require('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2], TIME = process.argv[3], PORT = 7700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); mkdirSync(OUT, { recursive: true });
const errs = []; let b;
try { await W(800); b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await c.newPage();
  p.on('pageerror', e => errs.push(e.message.slice(0, 300))); p.on('console', m => { if (/snowm|error/i.test(m.text()) && ['error', 'warning'].includes(m.type()) && !/Failed to load/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(t => { try { localStorage.setItem('santa.alive', 'ok'); localStorage.setItem('santa.crashes', '0'); localStorage.setItem('santa.god', '1'); if (t) localStorage.setItem('santa.time2', t); localStorage.setItem('santa.splash', 'OFF'); } catch (e) {} }, TIME);
  await p.goto(`http://localhost:${PORT}/index.html?go=1`); const t0 = Date.now(); let ok = false;
  for (let w = 0; w < 420 && !ok; w++) { ok = await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false); if (!ok) await W(1000); }
  console.log('in play', ok, Math.round((Date.now() - t0) / 1000) + ' s'); await W(5000);
  const ev = (f, a) => p.evaluate(f, a), log = async (n, f, a) => console.log(n, JSON.stringify(await ev(f, a)));
  await log('loaded', () => ({ mod: !!JAX.newsnow.NSNOW.mod, err: JAX.newsnow.NSNOW.err, n: JAX.newsnow.list().length, old: !!JAX.snow.SNOW.glb }));
  await ev(() => { const d = document.getElementById('err'); if (d) d.style.display = 'none'; setInterval(() => { for (const e of document.querySelectorAll('body > div')) if (/SPIKE CATCHER|BUILD \d+ /.test(e.textContent || '') && !e.querySelector('canvas')) e.style.visibility = 'hidden'; }, 200); });
  const hud = on => ev(on => { for (const e of document.querySelectorAll('body > *')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.opacity = on ? '' : '0'; }, on);
  /* a camera by the fight: Santa on the left, the snowman on the right */
  const duel = (d = 3.4, up = 1.35) => ev(([d, up]) => { JAX.camHook = (cam, P) => { const G = window.ONE || P, mx = (P.pos.x + G.pos.x) / 2, mz = (P.pos.z + G.pos.z) / 2, dx = G.pos.x - P.pos.x, dz = G.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1; cam.position.set(mx + dz / l * d - dx / l * .4, P.pos.y + up, mz - dx / l * d - dz / l * .4); cam.lookAt(mx, P.pos.y + .95, mz); }; }, [d, up]);
  const shot = async n => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log('shot', n); };
  const cam = (r, up, side) => ev(([r, up, side]) => { JAX.camHook = (cam, P) => { const y = P.yaw || 0, fx = Math.sin(y), fz = Math.cos(y); cam.position.set(P.pos.x - fx * r + fz * side, P.pos.y + up, P.pos.z - fz * r - fx * side); cam.lookAt(P.pos.x + fx * 2.4, P.pos.y + .9, P.pos.z + fz * 2.4); }; }, [r, up, side]);
  /* 1. ten in front of him */
  await cam(4.2, 2.1, 1.5);
  await log('ten', () => { const P = JAX.player, y = P.yaw || 0, L = []; for (let i = 0; i < 10; i++) { const a = y + (i % 5 - 2) * .22, d = 6 + Math.floor(i / 5) * 2.4; const G = JAX.newsnow.add(P.pos.x + Math.sin(a) * d, P.pos.z + Math.cos(a) * d); G.yaw = a + Math.PI; L.push([+G.pos.x.toFixed(1), +G.pos.y.toFixed(1), +G.pos.z.toFixed(1), !!(G.snow && G.snow.ns), G.hp]); } window.TEN = L; return { P: P.pos.toArray().map(v => +v.toFixed(1)), L }; });
  for (let i = 0; i < 4; i++) { await W(1400); await shot('ten' + i); await log('state', () => JAX.newsnow.list().filter(G => G.pos.distanceTo(JAX.player.pos) < 14).map(G => [G.snow.ns.mode, G.snow.ns.stage, G.state, +G.pos.distanceTo(JAX.player.pos).toFixed(1)].join(' '))); }
  /* 2. one alone, killed ball by ball by bullets that go through the game's own bulletHit */
  await log('clear', () => { for (const G of JAX.newsnow.list()) JAX.newsnow.hurt(G, 99, new JAX.player.pos.constructor(0, 0, 1), G.pos.clone()); return JAX.newsnow.NSDEAD.length; }); await W(6000);
  await log('left', () => ({ list: JAX.newsnow.list().length, dead: JAX.newsnow.NSDEAD.length, live: JAX.newsnow.NSLIVE.length }));
  await ev(() => { const P = JAX.player, y = P.yaw || 0; window.ONE = JAX.newsnow.add(P.pos.x + Math.sin(y) * 4, P.pos.z + Math.cos(y) * 4); ONE.yaw = y + Math.PI; }); await W(1500); await shot('one3');
  const fire = async (what, up) => { await log(what, up => { const G = ONE, P = JAX.player, V = P.pos.constructor, to = G.pos.clone(); to.y += up === 'head' ? G.h - .55 : up; const from = P.pos.clone(); from.y = to.y; const d = to.clone().sub(from).normalize(), at = to.clone().addScaledVector(d, -.42), h0 = G.hp; const r = JAX.newsnow.at([at, d, 1]); return { hit: r, hp: [h0, G.hp], heads: JAX.newsnow.NSNOW.heads || 0, h: G.h, alive: G.alive }; }, up); };
  await fire('belly', .5); await W(700); await shot('one2'); await log('stage', () => [ONE.snow.ns.stage, ONE.h, ONE.cy, ONE.r]);
  await fire('belly', .5); await W(700); await shot('one1'); await log('stage', () => [ONE.snow.ns.stage, ONE.h, ONE.cy, ONE.r]);
  await fire('last', .4); await W(250); await shot('one0'); await W(5000);
  await log('gone', () => ({ list: JAX.newsnow.list().length, dead: JAX.newsnow.NSDEAD.length, live: JAX.newsnow.NSLIVE.length }));
  await ev(() => { const P = JAX.player, y = P.yaw || 0; window.ONE = JAX.newsnow.add(P.pos.x + Math.sin(y) * 5, P.pos.z + Math.cos(y) * 5); ONE.yaw = y + Math.PI; }); await W(900); await fire('head', 'head'); await W(500); await shot('headshot');
  /* the fight up close: every move as the brain itself calls it */
  await hud(false); await ev(() => { for (const G of JAX.newsnow.list()) if (G.pos.distanceTo(JAX.player.pos) < 25) JAX.newsnow.hurt(G, 99, new JAX.player.pos.constructor(0, 0, 1), G.pos.clone()); }); await W(7000);
  await ev(() => { const P = JAX.player, y = P.yaw || 0; window.ONE = JAX.newsnow.add(P.pos.x + Math.sin(y) * 2.6, P.pos.z + Math.cos(y) * 2.6); ONE.yaw = y + Math.PI; ONE.scd = 99; }); await duel(); await W(900); await shot('near3');
  const until = async (n, m, lo) => { for (let i = 0; i < 60; i++) { const r = await ev(([m, lo]) => { const A = ONE.snow && ONE.snow.ns; return A && A.mode === m && A.now >= lo; }, [m, lo]); if (r) break; await W(60); } await log(n, () => [ONE.snow.ns.mode, +ONE.snow.ns.now.toFixed(2), ONE.snow.ns.stage, JAX.player.hitN]); await shot(n); };
  await until('rear', 'SHOVE', .2); await until('slam', 'SHOVE', .62);
  await ev(() => { const P = JAX.player, y = P.yaw || 0; ONE.pos.set(P.pos.x + Math.sin(y) * 5.4, P.pos.y, P.pos.z + Math.cos(y) * 5.4); ONE.scd = .1; }); await duel(4.6, 1.5); await until('cock', 'THROW', .8); await W(350); await shot('ball'); await log('balls', () => JAX.snow.seen.balls);
  await ev(() => { ONE.scd = 99; }); await duel(3.4); await fire('belly2', .5); await W(900); await shot('near2'); await fire('belly3', .5); await W(900); await shot('near1'); await until('bite', 'SHOVE', .6); await fire('end', .35); await W(200); await shot('near0');
  await hud(true);
  await log('mirror', async () => { const P = JAX.player, G = JAX.newsnow.add(P.pos.x + 6, P.pos.z - 6), wait = ms => new Promise(r => setTimeout(r, ms)), out = []; G.nsrc = 'test'; for (const h of [3, 2, 1]) { G.hp = h; await wait(1500); out.push([h, G.snow.ns.stage, G.h]); } G.nsrc = undefined; return out; });
  await log('ms per snowman per tick', () => { const A = JAX.newsnow.list()[0].snow.ns, t = performance.now(); for (let i = 0; i < 2000; i++) A.tick(1 / 60); return +((performance.now() - t) / 2000).toFixed(4); });
  /* 3. the switch, live, both ways */
  await ev(() => { const P = JAX.player, y = P.yaw || 0; for (let i = -1; i < 2; i++) JAX.newsnow.add(P.pos.x + Math.sin(y + i * .3) * 5, P.pos.z + Math.cos(y + i * .3) * 5); JAX.newsnow.swap(false); }); await W(9000); await log('off', () => ({ ns: JAX.newsnow.list().length, old: JAX.snow.list(), live: JAX.newsnow.NSLIVE.length })); await shot('old');
  await ev(() => JAX.newsnow.swap(true)); await W(1500); await log('on', () => ({ ns: JAX.newsnow.list().length, live: JAX.newsnow.NSLIVE.length, err: JAX.newsnow.NSNOW.err })); await shot('new');
} finally { console.log(errs.length ? 'ERRORS ' + [...new Set(errs)].slice(0, 8).join('\n  ') : 'no page errors'); if (b) await b.close(); srv.kill(); }
process.exit(0);
