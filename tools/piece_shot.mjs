// One contact sheet of a piece, in seconds:  node tools/piece_shot.mjs <id> <out.jpg> [MOVE]
// row 1: four sides at night, beside Santa. row 2: day, evening, a phone upright, close. row 3 (with a MOVE): that move in four steps. Prints the cost.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile, rm, mkdtemp } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process'; import { tmpdir } from 'os';
const pw = createRequire(import.meta.url)('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), [, , id, out, move] = process.argv; if (!id || !out) { console.error('node tools/piece_shot.mjs <id> <out.jpg> [MOVE]'); process.exit(1); }
execFileSync('node', [join(ROOT, 'tools/pieces_index.mjs')], { stdio: 'inherit' });
const ids = JSON.parse(await readFile(join(ROOT, 'pieces/index.json'), 'utf8')).map(x => x.id); if (!ids.includes(id)) { console.error(`no piece "${id}". There is: ${ids.join(', ')}`); process.exit(1); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer(async (q, r) => { try { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname), b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const dir = await mkdtemp(join(tmpdir(), 'piece-')), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = []; let code = 0;
try { const p = await b.newPage({ viewport: { width: 480, height: 480 } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/showroom.html?shot=1&piece=${encodeURIComponent(id)}`); await p.waitForFunction(i => window.SHOW && (SHOW.ready === i || SHOW.err), id, { timeout: 40000 }); await p.waitForFunction(() => SHOW.hero() && !SHOW.loading(), null, { timeout: 20000 }).catch(() => {}); await p.addStyleTag({ content: '#top,#bot,#stat{display:none!important}' });
  const fs = [], snap = async (o, t = 0) => { await p.evaluate(([o, t]) => { SHOW.set(o); for (let i = 0; i < Math.round(t * 30); i++) SHOW.step(1 / 30, false); SHOW.step(0); }, [o, t]); const f = join(dir, fs.length + '.png'); await p.screenshot({ path: f }); fs.push(f); };
  for (const y of [.6, 2.2, 3.75, 5.3]) await snap({ yaw: y, time: 'NIGHT' }, .1); await snap({ yaw: .6, time: 'DAY' }); await snap({ time: 'EVENING' }); await p.setViewportSize({ width: 300, height: 480 }); await snap({ time: 'NIGHT' }); await p.setViewportSize({ width: 480, height: 480 }); await snap({ zoom: .55, hero: false });
  if (move) { await p.evaluate(m => { SHOW.set({ zoom: 1.5 }); SHOW.play(m); }, move); for (const t of [.2, .25, .35, 1.2]) await snap({}, t); } console.log('cost (no Santa, no floor):', JSON.stringify(await p.evaluate(() => SHOW.cost())));
  await writeFile(join(dir, 'l.json'), JSON.stringify(fs)); execFileSync('python3', ['-I', '-c', `import json,sys
from PIL import Image
f=json.load(open(sys.argv[1]));r=-(-len(f)//4);s=Image.new('RGB',(1920,480*r),(18,19,44))
for i,x in enumerate(f):
    m=Image.open(x).convert('RGB');s.paste(m,(i%4*480+(480-m.width)//2,i//4*480))
s.save(sys.argv[2],quality=86)`, join(dir, 'l.json'), out]); console.log(out);
} catch (e) { console.error('piece_shot:', e.message); code = 1; } finally { await b.close(); srv.close(); await rm(dir, { recursive: true, force: true }); } if (errs.length) { console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 8).join('\n')); code = 1; } process.exit(code);
