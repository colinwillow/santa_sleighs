// node assets/monsters/nutfight.mjs [ways mash,dodge,gun] [seeds 3] [address hunt=nutcracker] : plays the nutcracker's fight by itself, once only hitting as fast as it can, once dodging and hitting when he is open, once shooting only; lead = the shotgun held on him all the time (he must get through his chapters and strike).
// Prints seconds and bites for each, and what he did. A good player: 25 to 40 seconds; only hitting has to be clearly slower.
import { createRequire } from 'module'; import http from 'http'; import { readFile } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url';
const pw = createRequire(import.meta.url)('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), [ways = 'mash,dodge,gun', seeds = '3', more = 'hunt=nutcracker', log = ''] = process.argv.slice(2), M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const s = http.createServer(async (q, r) => { try { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname), b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const way of ways.split(',')) { const all = []; for (let seed = 1; seed <= +seeds; seed++) {
  const p = await b.newPage({ viewport: { width: 195, height: 422 } }); p.on('pageerror', e => console.log('PAGE ERROR', e.message)); if (log) p.on('console', m => /error|warn/i.test(m.type()) && console.log('>', m.text().slice(0, 300)));
  await p.addInitScript(n => { let a = n * 7919; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, seed);
  await p.goto(`http://127.0.0.1:${s.address().port}/street.html?${more}`); await p.waitForFunction(() => window.READY, null, { timeout: 120000 });
  const o = await p.evaluate(async way => { const wait = ms => new Promise(k => setTimeout(k, ms)); for (let i = 0; i < 240 && !(window.HUNT && window.FIGHT && CORNER.S.hurt); i++) await wait(250); await wait(1500);
    const { S, H } = CORNER, P = H.P, I = H.I, V = P.pos.constructor, f = HUNT.foe, bs = HUNT.A.beast, Z = {}, rd = I.read; I.read = dt => { rd(dt); Object.assign(I, Z); Z.upEnd = 0; Z.jump = false; Z.roll = null; };
    let bites = 0, shoves = 0, T = 0, B = null, react = 0, seen = '', rolled = 0, k = 0, side = 1, from = null, air = 0; const flew = []; const L = [], ch = []; S.hurt = () => { bites++; L.push(`${T.toFixed(1)} BITE in ${bs.state}`); };
    HUNT.fresh(0, -20, 0); P.pos.set(0, 0, -14.5); let last = '', c0 = 0;
    while (f.alive && T < 180) { if (k++ % 60 === 0) await wait(1); const dx = f.pos.x - P.pos.x, dz = f.pos.z - P.pos.z, D = Math.hypot(dx, dz), q = Math.atan2(dx, dz); if (Math.abs(P.pos.x) > 9 || P.pos.z > 0 || P.pos.z < -45) P.pos.set(f.pos.x, 0, f.pos.z + 5); H.C.yaw = q + Math.PI; Z.x = Z.y = 0; const st = bs.state, t = bs.t, i = HUNT.fight?.info() || {};
      if (st !== last) { L.push(`${T.toFixed(1)} ${st}${st === 'stuck' ? ' ' + bs.plan.on : ''} D${D.toFixed(1)} got ${i.got}`); last = st; react = 0; rolled = 0; } react += 1 / 60; if (bs.ch !== c0) { ch.push(T); c0 = bs.ch; }
      if (S.bite !== B) { B = S.bite; if (B?.kind === 'shove') { shoves++; from = P.pos.clone(); air = 0; } else from = null; } if (from) { air++; if (P.grounded && air > 8) { flew.push(Math.hypot(P.pos.x - from.x, P.pos.z - from.z)); from = null; } }
      const hit = every => { if (k % every === 0) Z.upEnd = .08; }, near = () => { Z.y = D > 1.35 ? -1 : -.2; };
      if (way === 'mash') { near(); if (D < 2.6) hit(11); }
      else if (way === 'gun') { Z.y = D > 7 ? -.5 : D < 4.5 ? 1 : 0; if (k % 5 === 0 && D < 16) { const d = new V(dx, 0, dz).normalize(); f.hit(1, new V(f.pos.x - d.x * f.r, f.pos.y + 1.5, f.pos.z - d.z * f.r), d, 'shot'); } if (st === 'lunge' && t > bs.plan.wind - .1 && !rolled) { rolled = 1; Z.roll = { x: 1, y: 0, t: performance.now() }; } }
      else if (way === 'lead') { Z.y = D > 6 ? -.6 : D < 4 ? .5 : 0; if (k % 40 === 0 && D < 9) { const d = new V(dx, 0, dz).normalize(); f.hit(3, new V(f.pos.x - d.x * f.r, f.pos.y + 1.5, f.pos.z - d.z * f.r), d, { kind: 'lead', big: true }); } }
      else { // a good player: a fifth of a second to notice something, no blow on the closed front more than twice, rolls away sideways, jumps over the arm
        const roll = (x, y) => { rolled = 1; Z.roll = { x, y, t: performance.now() }; side = -side; }, open = i.open && react > .2;
        if (st === 'lunge') { if (t > bs.plan.wind - .06 && !rolled) roll(side, .1); else if (!rolled) Z.y = D < 1.6 ? .6 : 0; }
        else if (st === 'sweep') { if (t > .6 && !rolled) { rolled = 1; Z.jump = true; } if (t > 1.05) { near(); if (D < 2.4) hit(13); } }
        else if (st === 'whirl') { if (t > .8 && D < 3 && P.rollT <= 0 && k % 10 === 0) roll(side, .5); else { Z.y = .8; Z.x = side; } }
        else if (st === 'brace') Z.y = 1;
        else if (open) { near(); if (D < 2.4) hit(13); }
        else if (i.calm) Z.y = D < 3 ? .6 : 0;
        else { Z.y = D > 3 ? -.8 : D < 2.2 ? .7 : 0; } }
      CORNER.step(1 / 60, true); T += 1 / 60; }
    return { T, bites, shoves, dead: !f.alive, ch, L, flew }; }, way);
  all.push(o); console.log(`${way} seed ${seed}: ${o.dead ? '' : 'NOT DOWN after '}${o.T.toFixed(1)} s, bites ${o.bites}, shoved ${o.shoves}${o.flew.length ? ' (' + (o.flew.reduce((x, y) => x + y) / o.flew.length).toFixed(1) + ' m)' : ''}, chapters over at ${o.ch.map(x => x.toFixed(1)).join(' ')}`); if (log) console.log(o.L.join('\n')); await p.close(); }
  console.log(`== ${way}: ${(all.reduce((x, o) => x + o.T, 0) / all.length).toFixed(1)} s, bites ${(all.reduce((x, o) => x + o.bites, 0) / all.length).toFixed(1)}`); }
await b.close(); s.close();
