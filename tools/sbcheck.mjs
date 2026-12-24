// tools/sbcheck.mjs -- `node tools/sbcheck.mjs [city,sewer,tunnel,arena]` ('city' = the main game, our street; 'oldcity' = ?city=1): boots each sandbox (?sb=<name>&go=1) headless (iPhone 13, swiftshader) until it is IN PLAY,
// and fails on any page error / "could not start" (1577, his "BUILD 1417" manholes sandbox: a TDZ flood -- DBG / MAPKC / TWARM before initialization).
// ~3-4 min per sandbox headless, so it is NOT in the per-build check: `bash tools/check.sh --full` runs it, and so should any change to a sandbox's boot.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
import { clipCheck } from './clipcheck.mjs'; const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { console.error('sbcheck: playwright not installed'); process.exit(2); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), LIST = (process.argv[2] || 'sewer,tunnel,arena').split(','), W = ms => new Promise(r => setTimeout(r, ms));
const PORT = 7700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
let bad = 0;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { for (const q of LIST) { const dev = { ...pw.devices['iPhone 13'] }; delete dev.defaultBrowserType; const c = await b.newContext(dev); const p = await c.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message.slice(0, 140))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 140)); });
      const t0 = Date.now(); await p.goto(`http://localhost:${PORT}/index.html?${q === 'city' ? '' : q === 'oldcity' ? 'city=1&' : 'sb=' + q + '&'}go=1`); let inPlay = false;   /* 'city' = the main game (our street), no sandbox */
      /* (1964) FAIL FAST: a top-level throw at load (1960: a TDZ 'typeof' on a later const) shows up in the first seconds -- stop at the first page error instead of waiting 7 min */
      for (let w = 0; w < 420 && !inPlay && !errs.length; w++) { inPlay = await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false); if (!inPlay) await W(1000); }
      await W(4000); const msg = await p.evaluate(() => ((document.getElementById('lmsg') || document.getElementById('err') || {}).textContent || '')).catch(() => '');
      /* (Santa b219, his "the block buildings won't break") THE BREAK CHECK (main game): a blast at the middle of the biggest block building's face near the
         spawn must remove its cells, with no fail-safe error (03 XERR) */
      let brk = '';
      if (q === 'city' && inPlay) { const r = await p.evaluate(async () => {
          /* our world (12paa): one blast at a corner of the first breakable house of the street must knock planks out of it; and nothing of the old city may stand in it */
          const L = JAX.home && JAX.home.L; if (L) { const o = L.A.wrecks.list[0], stands = () => { let n = 0; for (const s of o.A.bits.st) if (s < 2) n++; return n; }, V = JAX.player.pos.constructor, n0 = stands(), old = JAX.pseat.cells.size; const h = L.A.round && L.A.round.houses.find(q => q.wo === o); if (h) h.st = 'bad'; /* THE ROUND only lets a house down once its wave has made it a held one */ JAX.home.boom(new V(o.lo[0] + .4, 1.6, o.hi[2] - .4), 2.5, 1.2);
            for (let k = 0; k < 40; k++) { JAX.pieces.step(1 / 30); await new Promise(r => setTimeout(r, 30)); } return { removed: n0 - stands(), what: 'planks of ' + n0, xerr: JAX.xerr ? JAX.xerr.n : 0, last: JAX.xerr ? JAX.xerr.last : '', ...(old ? { err: old + ' blocks of the old city in our world' } : {}) }; }
          if (!/city=1/.test(location.search)) return { err: 'the street did not load' };
          const C = JAX.pseat.cells, CELL = JAX.pseat.CELL, P = JAX.player.pos, by = new Map();
          for (const c of C.values()) { if (Math.hypot((c.i + .5) * CELL - P.x, (c.k + .5) * CELL - P.z) > 60) continue; let S = by.get(c.sid); if (!S) by.set(c.sid, S = []); S.push(c); }
          const big = [...by.entries()].sort((a, b) => b[1].length - a[1].length)[0]; if (!big) return { err: 'no block building near the spawn' };
          const [sid, S] = big, row = S.filter(c => c.j === 4); if (!row.length) return { err: 'building too low' }; const mi = Math.min(...row.map(c => c.i)), face = row.filter(c => c.i === mi).sort((a, b) => a.k - b.k), c = face[face.length >> 1];
          const n0 = S.length; JAX.explode(new P.constructor(c.i * CELL - .3, (c.j + .5) * CELL, (c.k + .5) * CELL), 2.5, 1.2); await new Promise(r => setTimeout(r, 1500));
          let n1 = 0; for (const x of C.values()) if (x.sid === sid) n1++; return { removed: n0 - n1, xerr: JAX.xerr ? JAX.xerr.n : 0, last: JAX.xerr ? JAX.xerr.last : '' }; }).catch(e => ({ err: e.message }));
        brk = r.err ? 'BREAK CHECK: ' + r.err : r.removed < 10 || r.xerr ? `BREAK CHECK FAILED: ${r.removed} ${r.what || 'cells'} removed, ${r.xerr} fail-safe errors ${r.last}` : `break check ok (${r.removed} ${r.what || 'cells'})`; if (r.err || r.removed < 10 || r.xerr) errs.push(brk); }
      /* WEAPONS NICE's check: every one of Santa's clips reached the game */
      if (q === 'city' && inPlay) { const r = await clipCheck(p).catch(e => ({ ok: false, text: 'CLIP CHECK: ' + e.message.slice(0, 120) })); console.log(r.text); if (!r.ok) errs.push(r.text); }
      /* (Santa, MEMORY) graphics memory of the pictures on LOW: at the start and after 25 s of play, when the keeper (12pb) has let the unused ones go. Over the goal = a warning, not a failure */
      if (q === 'city' && inPlay) { const MB = () => p.evaluate(() => JAX.mem(1).mb).catch(() => 0), m0 = await MB(); for (let i = 0; i < 13; i++) { await p.evaluate(() => { if (JAX.pieces) for (let k = 0; k < 60; k++) JAX.pieces.step(1 / 30); }).catch(() => {}); await W(500); } const m1 = await MB(), pk = await p.evaluate(() => [JAX.tkeep.peak, JAX.tkeep.peakPlay].map(Math.round)).catch(() => [0, 0]), top = Math.max(m0, m1, ...pk); console.log(`textures (LOW): PEAK ${pk[0]} MB (loading and play), ${pk[1]} MB in play; ${m0} MB at the start, ${m1} MB after 25 s; goal: never over 120${top > 120 ? '   WARNING: OVER THE GOAL. The biggest: ' + JSON.stringify(await p.evaluate(() => JAX.mem(8).top).catch(() => [])) : ''}`); }
      const fail = !inPlay || errs.length || /could not start/.test(msg); if (fail) bad++;
      console.log(`sbcheck: ${q} ${fail ? 'FAIL' : 'ok'} (${Math.round((Date.now() - t0) / 1000)} s${inPlay ? ', in play' : ', NOT in play'}${brk ? ', ' + brk : ''})${errs.length ? ' errors: ' + [...new Set(errs)].slice(0, 4).join(' | ') : ''}${/could not start/.test(msg) ? ' ' + msg.slice(0, 140) : ''}`);
      await c.close(); } }
  finally { await b.close(); srv.kill(); } process.exit(bad ? 1 : 0); })().catch(e => { console.error('sbcheck:', e.message); srv.kill(); process.exit(1); });
