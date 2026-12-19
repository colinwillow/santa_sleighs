// SUPPORT-HAND MEASURE (lane B, b218): a hero's LEFT weapon joint in its RIGHT weapon joint's frame, in game, rifle held, standing (the numbers
// tools/rig_santa_support.py takes: REL from CYANIDE, R_GAME from the hero). Samples every 200 ms AFTER a rendered frame (page.evaluate between frames),
// keeps only the frames FULLY in the pose (player.posed && rec.W.pose_rifle.up > .97); read the SETTLED tail ('all' -- the first ~2-3 s headless are the
// swap + raise, not the hold; a mean over them is wrong). q is (w, x, y, z).
//   node rig_santa_relmeasure.mjs <repo copy> <hero> <santa|jax> [rifle]
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
const [root, hero, PFX, wpnA] = process.argv.slice(2), wpn = wpnA || 'rifle'; const port = 8700 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage({ viewport: { width: 300, height: 300 } });
await page.addInitScript(([h, k]) => { localStorage.setItem(k + '.roster2', '1'); localStorage.setItem(k + '.char', h); }, [hero, PFX]);
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(h => window.JAX && window.JAX.model && window.JAX.RECS && window.JAX.RECS[h] && window.JAX.model === window.JAX.RECS[h].scene, hero, { timeout: 900000 });
await page.evaluate(() => window.JAX.play());
await page.waitForFunction(() => window.JAX.PLOAD.ms > 0 && !window.JAX.PLOAD.on && !(window.JAX.WARMUP && window.JAX.WARMUP.hold), null, { timeout: 300000 });
await page.evaluate(w => { const J = window.JAX; J.LOAD.mode = 'all'; J.LOAD.runOn = false; J.swapTo(J.WEAPONS.indexOf(w)); }, wpn);
await page.waitForTimeout(3000);
const S = [];
for (let i = 0; i < 40; i++) { await page.waitForTimeout(200);
  S.push(await page.evaluate(() => { const J = window.JAX, M = J.model, rec = Object.values(J.RECS).find(r => r.scene === M); let R = null, L = null; M.updateMatrixWorld(true); M.traverse(o => { if (/weapon_root_right$/.test(o.name)) R = o; if (/weapon_root_left$/.test(o.name)) L = o; });
    const m = R.matrixWorld.clone().invert().multiply(L.matrixWorld), e = m.elements, q = new M.quaternion.constructor().setFromRotationMatrix(m);
    return { posed: J.player.posed, w: rec.W.pose_rifle ? +rec.W.pose_rifle.up.toFixed(3) : null, p: [e[12], e[13], e[14]].map(x => +x.toFixed(4)), q: [q.w, q.x, q.y, q.z].map(x => +x.toFixed(4)) }; })); }
const G = S.filter(s => s.posed && s.w > .97); console.log('N', S.length, 'posed full', G.length);
const avg = k => [0, 1, 2].map(i => +(G.reduce((a, s) => a + s[k][i], 0) / G.length).toFixed(4));
const sd = [0, 1, 2].map(i => { const m = avg('p')[i]; return +Math.sqrt(G.reduce((a, s) => a + (s.p[i] - m) ** 2, 0) / G.length).toFixed(4); });
console.log(hero, 'REL', JSON.stringify({ p: avg('p'), sd, q: G[Math.floor(G.length / 2)] && G[Math.floor(G.length / 2)].q, all: G.map(s => s.p) }));
await b.close(); srv.kill();
