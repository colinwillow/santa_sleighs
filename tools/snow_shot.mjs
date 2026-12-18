// tools/snow_shot.mjs -- lane C: boot the main game headless (like sbcheck 'city'), wait until IN PLAY, then save screenshots.
//   node tools/snow_shot.mjs out_prefix [query] [landscape|portrait] [seconds-after-play, comma list]
//   e.g. node tools/snow_shot.mjs /tmp/s/city "" landscape 4,10   -> /tmp/s/city_4.png, /tmp/s/city_10.png
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = ms => new Promise(r => setTimeout(r, ms));
const [, , OUT = '/tmp/snow', Q = '', ORI = 'landscape', TS = '4'] = process.argv;
const PORT = 7800 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const dev = { ...pw.devices[ORI === 'portrait' ? 'iPhone 13' : 'iPhone 13 landscape'] }; delete dev.defaultBrowserType; dev.deviceScaleFactor = 1;
    const c = await b.newContext(dev), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    const t0 = Date.now(); await p.goto(`http://localhost:${PORT}/index.html?go=1${Q ? '&' + Q : ''}`); let inPlay = false;
    for (let w = 0; w < 480 && !inPlay; w++) { inPlay = await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false); if (!inPlay) await W(1000); }
    console.log(`in play: ${inPlay} after ${Math.round((Date.now() - t0) / 1000)} s`); let last = 0;
    const hide = () => p.evaluate(() => { for (const d of document.querySelectorAll('div, pre')) { const t = d.textContent || ''; if (d.children.length < 8 && /SPIKE CATCHER|FPS ·|HITCHES|MEM \d/.test(t)) d.style.display = 'none'; } }).catch(() => {});
    for (const t of TS.split(',').map(Number)) { await W((t - last) * 1000); last = t; await hide(); await p.screenshot({ path: `${OUT}_${t}.png` }); console.log(`${OUT}_${t}.png`); }
    if (process.env.EVAL) console.log('eval:', await p.evaluate(process.env.EVAL).catch(e => 'ERR ' + e.message));
    if (errs.length) console.log('errors:', [...new Set(errs)].slice(0, 6).join(' | '));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('snow_shot:', e.message); srv.kill(); process.exit(1); });
