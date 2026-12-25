// The still pictures shown while something loads (pieces/corner/title/wait.js), shot in the game itself, upright and landscape: node tools/load_pics.mjs [names]. Writes images/load/<name>_w.webp and _t.webp; needs Python with Pillow. OUT= another folder.
// A scene: the address, seconds before "js" (it may use run(seconds) and look(from, to)), then the views: w = landscape, t = upright, each [view, fov]. "marks" are points in the street whose place in the picture is printed (in shares of width and height): where the small moving thing belongs, for wait.js.
import { createRequire } from 'module'; import http from 'http'; import { readFile, mkdir } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process'; import { tmpdir } from 'os';
import { SCENES } from './load_scenes.mjs';
const pw = createRequire(import.meta.url)('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.OUT || join(ROOT, 'images/load'), M = { '.html': 'text/html', '.js': 'text/javascript' };
const s = http.createServer(async (q, r) => { try { const f = new URL(q.url, 'http://x').pathname, b = await readFile(join(ROOT, decodeURIComponent(f))); r.writeHead(200, { 'content-type': M[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => s.listen(0, '127.0.0.1', k));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), want = process.argv.slice(2); await mkdir(OUT, { recursive: true });
// "on": gives back a function that switches the small thing (the dying tube): the same picture again, and only the part that is different is kept as <name>_<k>_on.webp; its place is printed (left, top, width, height in percent)
const PY = `import sys,os
from PIL import Image,ImageChops
f,o,q,g=sys.argv[1:5]; a=Image.open(f).convert('RGB'); a.save(o,quality=int(q),method=6); print(os.path.getsize(o)//1024,'KB',end=' ')
if g:
    b=Image.open(g).convert('RGB'); x0,y0,x1,y1=ImageChops.difference(a,b).convert('L').point(lambda v:255*(v>10)).getbbox(); W,H=a.size; x0,y0,x1,y1=max(0,x0-4),max(0,y0-4),min(W,x1+4),min(H,y1+4); n=o.replace('.webp','_on.webp'); b.crop((x0,y0,x1,y1)).save(n,quality=int(q),method=6); print('on',os.path.getsize(n)//1024,'KB',[round(100*v,2) for v in (x0/W,y0/H,(x1-x0)/W,(y1-y0)/H)],end=' ')`;
const SIZE = { w: [1000, 500], t: [480, 960] };
for (const [name, e] of Object.entries(SCENES)) { if (want.length && !want.includes(name)) continue;
  const p = await b.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 1.6 }); p.on('pageerror', x => console.log(name, 'PAGE', x.message));  if (process.env.LOG) p.on('console', m => m.type() === 'log' && console.log(name, m.text()));
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  await p.goto(`http://127.0.0.1:${s.address().port}/${e.url}`); await p.waitForFunction(() => window.READY, null, { timeout: 90000 });
  await p.evaluate(async e => { const C = CORNER, { MENU } = await import('./pieces/corner/menu.js'); MENU.open = true; const run = window.RUN = async (n, cam) => { for (let i = 0; i < n * 30; i++) { C.step(1 / 30, true); if (i % 6 === 0) await new Promise(k => setTimeout(k, 4)); } }; window.LOOKAT = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return [...a, Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))]; };
    await run(e.wait ?? 1); if (e.js) await new Function('run', `return (async () => { ${e.js} })()`)(run); for (const x of document.body.children) if (!x.contains(C.r.domElement)) x.style.visibility = 'hidden'; }, e);
  for (const k of ['w', 't']) { await p.setViewportSize({ width: SIZE[k][0], height: SIZE[k][1] }); await p.waitForTimeout(300);
    const at = await p.evaluate(async ([e, k]) => { const C = CORNER, T = await import('three'), [a, b, fov] = e[k]; C.set(...LOOKAT(a, b)); if (e.last) await new Function('run', `return (async () => { ${e.last} })()`)(RUN); C.step(1 / 60); C.cam.fov = fov; C.cam.aspect = innerWidth / innerHeight; C.cam.updateProjectionMatrix(); C.cam.updateMatrixWorld(true); for (const g of ['rear', 'far']) if (C.S[g]) C.S[g].visible = true; if (e.on) window.ONJS = await new Function(`return (async () => { ${e.on} })()`)(); C.r.render(C.S.scene, C.cam);
      const m = typeof e.marks === 'string' ? await new Function(`return (async () => { ${e.marks} })()`)() : e.marks || []; return m.map(q => { const v = new T.Vector3(...q).project(C.cam); return [+((v.x + 1) / 2).toFixed(4), +((1 - v.y) / 2).toFixed(4)]; }); }, [e, k]);
    const f = join(tmpdir(), `load_${name}_${k}.png`), g = f.replace('.png', '_on.png'); await p.screenshot({ path: f }); if (e.on) { await p.evaluate(() => { ONJS(); CORNER.r.render(CORNER.S.scene, CORNER.cam); }); await p.screenshot({ path: g }); }
    const c = spawnSync('python3', ['-c', PY, f, join(OUT, `${name}_${k}.webp`), String(e.q || 70), e.on ? g : ''], { encoding: 'utf8' }); console.log(name, k, c.stdout.trim(), c.stderr.trim().slice(-300), JSON.stringify(at)); }
  await p.close(); }
await b.close(); s.close();
