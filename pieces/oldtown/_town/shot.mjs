// A place from the player's eye:  node pieces/oldtown/_town/shot.mjs <id> <out.jpg> [views|all] [MOVE:seconds,MOVE:seconds] [w x h] [test.js: run in the page, its value is printed]
// Uses walk.html. Each view is one picture; state after the moves. Prints cost and build time.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile, rm, mkdtemp } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process'; import { tmpdir } from 'os';
const pw = createRequire(import.meta.url)('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'), [, , id, out, vs = 'all', mv = '', size = '800x500', test = ''] = process.argv, [W, H] = size.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }, srv = http.createServer(async (q, r) => { try { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname), b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const dir = await mkdtemp(join(tmpdir(), 'walk-')), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = []; let code = 0;
try { const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 600)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/pieces/oldtown/_town/walk.html?shot=1&piece=${id}`); await p.waitForFunction(() => window.WALK && (WALK.cost || WALK.err), null, { timeout: 60000 }); const e = await p.evaluate(() => WALK.err); if (e) throw new Error(e);
  for (const m of mv.split(',').filter(Boolean)) { const [n, s] = m.split(':'); await p.evaluate(([n, s]) => WALK.run(n, s), [n, Number(s || 0)]); }
  if (test) await p.evaluate(await readFile(join(dirname(fileURLToPath(import.meta.url)), 'check.js'), 'utf8'));
  if (test) console.log(await p.evaluate(await readFile(test, 'utf8')));
  const all = await p.evaluate(() => WALK.views()), pick = vs === 'all' ? all.map((_, i) => i) : vs.split(',').map(Number), fs = []; for (const i of pick) { await p.evaluate(i => WALK.view(i), i); const f = join(dir, i + '.png'); await p.screenshot({ path: f }); fs.push(f); } console.log(all.map((n, i) => i + ' ' + n).join(' | ')); console.log('cost', JSON.stringify(await p.evaluate(() => WALK.cost())));
  await writeFile(join(dir, 'l.json'), JSON.stringify(fs)); execFileSync('python3', ['-I', '-c', `import json,sys
from PIL import Image
f=json.load(open(sys.argv[1]));W,H=int(sys.argv[3]),int(sys.argv[4]);c=min(2,len(f));r=-(-len(f)//c);s=Image.new('RGB',(W*c,H*r))
for i,x in enumerate(f): s.paste(Image.open(x).convert('RGB'),(i%c*W,i//c*H))
s.save(sys.argv[2],quality=86)`, join(dir, 'l.json'), out, String(W), String(H)]); console.log(out);
} catch (e) { console.error(e.message); code = 1; } finally { await b.close(); srv.close(); await rm(dir, { recursive: true, force: true }); } if (errs.length) { console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 6).join('\n')); code = 1; } process.exit(code);
