// FIRST-CONTACT HITCH PROBE (build 1059), headless: node tools/firstcontact.mjs [label] [--warm=0|1] [--bots=3] [--mobile=1]
// Enters PLAY STORY with offline bots (jax.bots), waits for the play loader to fade, then scripts the first 30 s of a match and times every frame:
//   t=1.0 fire (muzzle flash, tracers)   t=2.5 a bot steps in 6 m ahead (FIRST CONTACT)   t=5 a blast next to her (FIRST EXPLOSION)
//   t=8 a bot killed (FIRST KILL: shatter, callout)   t=11 she is KO'd (HERO DEATH boom)   t=14 a grenade / plasma   ...to t=30
// Per frame it records the gap since the previous frame, plus what the GL did in it: programs linked, shaders compiled, texture uploads (count + ms),
// decodeAudioData calls. Prints the worst frame in each window and the 8 worst frames overall with their GL work. SwiftShader compiles are slower
// than a phone's GPU, so compare BEFORE vs AFTER, not absolute numbers.
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run';
const warm = arg('warm'), bots = arg('bots') || '3', mobile = arg('mobile') !== '0';
const port = 8790 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(mobile ? { viewport: { width: 260, height: 560 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 800, height: 600 } });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('response', r => { if (r.status() === 404) console.log('404:', r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120)); });
page.on('console', m => { if (/status of 404/.test(m.text())) return; const t = m.text(); if (m.type() === 'error' || /\[pload\]|\[warmup\]|\[warm\]/.test(t)) console.log('console:', t.slice(0, 300)); });
await page.addInitScript(([bots, warm]) => {
  try { localStorage.setItem('santa.bots', bots); localStorage.setItem('santa.alive', 'ok'); localStorage.setItem('santa.crashes', '0'); if (warm != null) localStorage.setItem('santa.warmup', warm); } catch (e) {}
  // ---- the GL probe: per-frame buckets of compile / link / upload work
  const F = window.__fc = { cur: { link: 0, comp: 0, tex: 0, texMs: 0, linkMs: 0, aud: 0 }, frames: [], marks: [], t0: 0, rec: false };
  const wrap = (proto, name, key, msKey) => { const f = proto[name]; if (!f) return; proto[name] = function (...a) { const t = performance.now(); const r = f.apply(this, a); F.cur[key]++; if (msKey) F.cur[msKey] += performance.now() - t; return r; }; };
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    { const f = P.linkProgram; P.linkProgram = function (...a) { if (F.rec && !F.cur.stack) F.cur.stack = (new Error().stack || '').split('\n').slice(2, 40).map(l => l.trim().replace(/\(?blob:[^)]*?:(\d+):\d+\)?/, '@$1').replace(/\(?https?:\/\/[^)]*\/([^/)]+):(\d+):\d+\)?/, '$1:$2')).filter(l => !/three\./.test(l)).slice(0, 8).join(' < '); const t = performance.now(); const r = f.apply(this, a); F.cur.link++; F.cur.linkMs += performance.now() - t; return r; }; } wrap(P, 'compileShader', 'comp', 'linkMs');
    for (const n of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'texImage3D', 'texStorage2D']) wrap(P, n, 'tex', 'texMs');
    const gp = P.getProgramParameter; P.getProgramParameter = function (...a) { const t = performance.now(); const r = gp.apply(this, a); F.cur.linkMs += performance.now() - t; return r; };
  }
  { const d = (window.AudioContext || window.webkitAudioContext); if (d) { const f = d.prototype.decodeAudioData; d.prototype.decodeAudioData = function (...a) { F.cur.aud++; return f.apply(this, a); }; } }
  let last = 0; const tick = now => { requestAnimationFrame(tick); if (F.rec) { F.frames.push({ t: +(now - F.t0).toFixed(1), dt: +(now - last).toFixed(1), ...F.cur, linkMs: +F.cur.linkMs.toFixed(1), texMs: +F.cur.texMs.toFixed(1) }); }
    last = now; F.cur = { link: 0, comp: 0, tex: 0, texMs: 0, linkMs: 0, aud: 0, stack: '' }; };
  requestAnimationFrame(tick);
}, [bots, warm]);
const tBoot = Date.now();
await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.PLOAD && window.JAX.PLOAD.ms > 0, null, { timeout: 400000 });
const pl = await page.evaluate(() => ({ ms: window.JAX.PLOAD.ms, programs: window.JAX.PLOAD.fade, warm: window.JAX.PLOAD.warm || null }));
console.log(`[${label}] boot -> loader faded ${((Date.now() - tBoot) / 1000).toFixed(1)} s; loader ${pl.ms} ms; programs ${pl.programs}`, pl.warm ? JSON.stringify(pl.warm) : '');
await page.waitForTimeout(600); // the fade
await page.evaluate(() => { const F = window.__fc; const R = window.JAX.renderer; F.seen = new Set(R.info.programs.map(p => p.cacheKey)); F.base = R.info.programs.map(p => p.cacheKey); F.newP = [];
  F.progAt = phase => { F.phase = phase; }; const scan = () => { for (const p of R.info.programs) if (!F.seen.has(p.cacheKey)) { F.seen.add(p.cacheKey); const who = []; const P = R.properties; window.JAX.scene.traverse(o => { if (who.length > 3) return; for (const m of o.material ? [].concat(o.material) : []) { let cp = null; try { cp = P.get(m).currentProgram; } catch (e) {} if (cp === p) { let n = [], q = o; for (let i = 0; q && i < 4; i++, q = q.parent) n.push((q.name || q.type).slice(0, 18)); who.push(m.type + ':' + (m.name || '-') + (o.isSkinnedMesh ? ' SK' : '') + (o.isInstancedMesh ? ' INST' + o.instanceMatrix.count + (o.instanceColor ? 'c' : '') + ' ' + o.geometry.type + ' v' + o.geometry.attributes.position.count + ' #' + (m.color ? m.color.getHexString() : '') + (m.blending === 2 ? ' ADD' : '') + (m.map ? ' map' : '') : '') + ' <' + n.join('<') + '>'); } } });
          let diff = ''; { const tail = p.cacheKey.slice(-50); const sib = F.base.find(k => k.slice(-50) === tail && k.length > 200); if (sib) { const a = p.cacheKey.split(','), b = sib.split(','); const d = []; for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i] && (a[i] || '').length < 40) d.push(i + ':' + (b[i] || '').slice(0, 20) + '->' + (a[i] || '').slice(0, 20)); diff = d.slice(0, 8).join(' '); } else diff = 'no sibling'; }
          F.newP.push({ diff, phase: F.phase || 'start', t: +(performance.now() - F.t0).toFixed(0), name: p.name, key: p.cacheKey.slice(0, 60) + ' ... ' + p.cacheKey.slice(-70), who: who.join(' | ') }); } const S = window.JAX.scene; let lk = ''; const c = { D: 0, P: 0, S: 0, H: 0, sh: 0 }; for (const k in c) c[k] = 0;
    S.traverseVisible(o => { if (!o.isLight) return; if (o.isDirectionalLight) c.D++; else if (o.isPointLight) c.P++; else if (o.isSpotLight) c.S++; else if (o.isHemisphereLight) c.H++; if (o.castShadow) c.sh++; });
    const key = JSON.stringify(c); if (key !== F.lk) { F.lights.push({ phase: F.phase, t: +(performance.now() - F.t0).toFixed(0), c: key }); F.lk = key; }
    requestAnimationFrame(scan); }; F.lights = []; requestAnimationFrame(scan); F.phase = 'start'; F.frames = []; F.t0 = performance.now(); F.rec = true; F.p0 = window.JAX.renderer.info.programs.length; });
const at = async (t, name, fn) => { const now = await page.evaluate(() => performance.now() - window.__fc.t0); if (t * 1000 > now) await page.waitForTimeout(t * 1000 - now);
  await page.evaluate(([name, src]) => { const J = window.JAX, F = window.__fc; F.marks.push({ name, t: +(performance.now() - F.t0).toFixed(0) }); F.progAt(name); try { (0, eval)('(' + src + ')')(J); } catch (e) { F.marks.push({ name: name + ' ERR ' + e.message, t: 0 }); } }, [name, fn.toString()]); };
await at(1, 'fire', J => { J.input.firing = true; J.input.aiming = true; setTimeout(() => { J.input.firing = false; J.input.aiming = false; }, 1200); });
await at(2.5, 'first contact', J => { const b = J.bots && J.bots.list(); if (b && b.length) J.bots.near(0, 6); });
await at(3.5, 'shot her', J => { const P = J.player; P.hitN = (P.hitN || 0) + 1; P.hitDmg = 1; P.netHit = 1; P.grace = 0; });
await at(5, 'first explosion', J => { const p = J.player.pos; J.boom(p.x + 3, p.y + .5, p.z + 3); });
await at(8, 'first kill', J => { J.bots.kill(0); });
await at(11, 'hero death', J => { J.bots.koMe(); });
await at(14, 'grenade', J => { try { J.quickNade && J.quickNade(); } catch (e) {} });
await at(17, 'second kill', J => { J.bots.kill(1); });
await at(20, 'puppet warm', J => { const D = J.dance(), cur = Object.keys(J.RECS).find(k => J.RECS[k].scene === J.model); const id = D.CHARS.map(c => c.id).find(id => id !== cur && !J.RECS[id]);
  window.__pup = id; D.loadChar(D.CHARS.find(c => c.id === id)).then(r => { window.__pupRec = r; return J.WARMUP.on ? J.wuHero(r) : null; }).then(() => { window.__pupReady = performance.now(); }); });
await page.waitForFunction(() => window.__pupReady, null, { timeout: 120000 }).catch(() => console.log('  (puppet hero never ready)'));
await page.evaluate(() => { window.__fc.pupT = performance.now() - window.__fc.t0; });
await at(0, 'puppet shows', J => { const r = window.__pupRec; if (!r) return; const c = J.dance().skClone(r.scene); c.traverse(o => { if (o.isLight) o.visible = false; }); const P = J.player.pos; c.position.set(P.x + Math.sin(J.camYawGet()) * 4, P.y, P.z + Math.cos(J.camYawGet()) * 4); J.scene.add(c); });
const tp = await page.evaluate(() => window.__fc.pupT / 1000);
await at(tp + 4, 'idle', J => {});
await at(tp + 24, 'end', J => {});
const R = await page.evaluate(() => { const F = window.__fc; F.rec = false; return { pupT: F.pupT / 1000, lights: F.lights, newP: F.newP, frames: F.frames, marks: F.marks, p0: F.p0, p1: window.JAX.renderer.info.programs.length, perf: window.JAX.WARMUP ? window.JAX.WARMUP.stat : null }; });
const fr = R.frames.filter(f => f.t > 50);
const med = [...fr].sort((a, b) => a.dt - b.dt)[Math.floor(fr.length / 2)].dt;
console.log(`[${label}] ${fr.length} frames, median ${med} ms, programs ${R.p0} -> ${R.p1} (+${R.p1 - R.p0} compiled in play)`);
const win = (name, a, b) => { const w = fr.filter(f => f.t >= a * 1000 && f.t < b * 1000); if (!w.length) return; const m = w.reduce((x, y) => y.dt > x.dt ? y : x); const L = w.reduce((s, f) => s + f.link, 0), T = w.reduce((s, f) => s + f.tex, 0);
  console.log(`  ${name.padEnd(16)} worst ${String(m.dt).padStart(6)} ms @${(m.t / 1000).toFixed(2)}s  | window: ${L} programs linked, ${T} tex uploads`); };
win('fire', 1, 2.5); win('first contact', 2.5, 3.5); win('shot her', 3.5, 5); win('first explosion', 5, 8); win('first kill', 8, 11); win('hero death', 11, 14); win('grenade', 14, 17); win('second kill', 17, 20); win('puppet warm', 20, R.pupT); win('puppet shows', R.pupT, R.pupT + 4); win('after', R.pupT + 4, R.pupT + 24);
console.log('  worst 8 frames:'); for (const f of [...fr].sort((a, b) => b.dt - a.dt).slice(0, 8)) console.log(`   ${String(f.dt).padStart(6)} ms @${(f.t / 1000).toFixed(2)}s  link ${f.link} (${f.linkMs} ms)  tex ${f.tex} (${f.texMs} ms)  audio ${f.aud}${f.stack ? '\n        first link from: ' + f.stack : ''}`);
console.log('  visible light counts:'); for (const l of R.lights) console.log(`   [${l.phase}] @${(l.t / 1000).toFixed(2)}s ${l.c}`);
console.log('  programs compiled IN PLAY:'); for (const p of R.newP) console.log(`   [${p.phase}] @${(p.t / 1000).toFixed(2)}s ${p.name} | ${p.key.slice(-60)}\n        who: ${p.who.slice(0, 160)}\n        vs warmed sibling: ${p.diff}`);
console.log('  puppet hero:', await page.evaluate(() => window.__pup + (window.__pupReady ? ' warmed' : ' NOT warmed')));
if (R.marks.some(m => /ERR/.test(m.name))) console.log('  marks:', JSON.stringify(R.marks));
if (R.perf) console.log('  in-game readout:', JSON.stringify(R.perf));
await browser.close(); srv.kill();
