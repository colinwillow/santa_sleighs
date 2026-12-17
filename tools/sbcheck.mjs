// tools/sbcheck.mjs -- `node tools/sbcheck.mjs [city,sewer,tunnel,arena]` ('city' = the main game, no ?sb): boots each sandbox (?sb=<name>&go=1) headless (iPhone 13, swiftshader) until it is IN PLAY,
// and fails on any page error / "could not start" (1577, his "BUILD 1417" manholes sandbox: a TDZ flood -- DBG / MAPKC / TWARM before initialization).
// ~3-4 min per sandbox headless, so it is NOT in the per-build check: `bash tools/check.sh --full` runs it, and so should any change to a sandbox's boot.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { console.error('sbcheck: playwright not installed'); process.exit(2); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), LIST = (process.argv[2] || 'sewer,tunnel,arena').split(','), W = ms => new Promise(r => setTimeout(r, ms));
const PORT = 7700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
let bad = 0;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { for (const q of LIST) { const dev = { ...pw.devices['iPhone 13'] }; delete dev.defaultBrowserType; const c = await b.newContext(dev); const p = await c.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message.slice(0, 140))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 140)); });
      const t0 = Date.now(); await p.goto(`http://localhost:${PORT}/index.html?${q === 'city' ? '' : 'sb=' + q + '&'}go=1`); let inPlay = false;   /* 'city' = the main game, no sandbox */
      /* (1964) FAIL FAST: a top-level throw at load (1960: a TDZ 'typeof' on a later const) shows up in the first seconds -- stop at the first page error instead of waiting 7 min */
      for (let w = 0; w < 420 && !inPlay && !errs.length; w++) { inPlay = await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false); if (!inPlay) await W(1000); }
      await W(4000); const msg = await p.evaluate(() => ((document.getElementById('lmsg') || document.getElementById('err') || {}).textContent || '')).catch(() => '');
      const fail = !inPlay || errs.length || /could not start/.test(msg); if (fail) bad++;
      console.log(`sbcheck: ${q} ${fail ? 'FAIL' : 'ok'} (${Math.round((Date.now() - t0) / 1000)} s${inPlay ? ', in play' : ', NOT in play'})${errs.length ? ' errors: ' + [...new Set(errs)].slice(0, 4).join(' | ') : ''}${/could not start/.test(msg) ? ' ' + msg.slice(0, 140) : ''}`);
      await c.close(); } }
  finally { await b.close(); srv.kill(); } process.exit(bad ? 1 : 0); })().catch(e => { console.error('sbcheck:', e.message); srv.kill(); process.exit(1); });
