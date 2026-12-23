// Any frames of a piece on one sheet:  node pieces/enemies_big/_lib/shoot.mjs <id> <out.jpg> "MOVE@.3 MOVE@1.2,yaw=2,pit=.1,zoom=.5,time=DAY,hero=0,w=300 @+.4 HIT@.1" [cols]
// MOVE@t plays the move, then runs t seconds; "@+t" only runs on; HIT hits; _ in a move = a space. Settings stay until changed. Prints the cost at the end.
import { createRequire } from 'module'; import http from 'http'; import { readFile, writeFile, rm, mkdtemp } from 'fs/promises'; import { join, dirname, extname } from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process'; import { tmpdir } from 'os';
const pw = createRequire(import.meta.url)('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'), [, , id, out, spec, cols = '4', px = '480'] = process.argv; execFileSync('node', [join(ROOT, 'tools/pieces_index.mjs'), '--lenient']);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' }, S = +px;
const srv = http.createServer(async (q, r) => { try { const f = decodeURIComponent(new URL(q.url, 'http://x').pathname), b = await readFile(join(ROOT, f)); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const dir = await mkdtemp(join(tmpdir(), 'shoot-')), b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = []; let code = 0;
try { const p = await b.newPage({ viewport: { width: S, height: S } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/favicon|404|GPU stall|GL Driver/.test(m.text())) errs.push(m.text().slice(0, 700)); });
  const nohero = /hero=0/.test(spec.split(' ')[0]); await p.goto(`http://127.0.0.1:${srv.address().port}/showroom.html?shot=1&piece=${id}${nohero ? '&hero=0' : ''}`); await p.waitForFunction(i => window.SHOW && (SHOW.ready === i || SHOW.err), id, { timeout: 40000 }); if (!nohero) await p.waitForFunction(() => SHOW.hero(), null, { timeout: 20000 }).catch(() => {}); await p.addStyleTag({ content: '#top,#bot,#stat{display:none!important}' }); await p.waitForTimeout(150);
  const fs = []; for (const f of spec.split(/\s+/).filter(Boolean)) { const [a, ...kv] = f.split(','), [mv, t] = a.split('@'), o = {}; let w = S; for (const s of kv) { const [k, v] = s.split('='); if (k === 'w') w = +v; else o[k] = k === 'time' ? v : k === 'hero' ? v !== '0' : +v; } await p.setViewportSize({ width: w, height: S });
    await p.evaluate(([mv, t, o]) => { SHOW.set(o); if (mv === 'HIT') SHOW.hit(); else if (mv) SHOW.play(mv.replaceAll('_', ' ')); for (let i = 0; i < Math.round(t * 60); i++) window.BIGTICK ? BIGTICK(1 / 60) : SHOW.step(1 / 60); SHOW.step(0); }, [mv, +t.replace('+', ''), o]); const g = join(dir, fs.length + '.png'); await p.screenshot({ path: g }); fs.push(g); }
  console.log('cost:', JSON.stringify(await p.evaluate(() => SHOW.cost()))); await writeFile(join(dir, 'l.json'), JSON.stringify(fs));
  execFileSync('python3', ['-I', '-c', `import json,sys
from PIL import Image
f=json.load(open(sys.argv[1]));c=int(sys.argv[3]);S=int(sys.argv[4]);r=-(-len(f)//c);s=Image.new('RGB',(S*c,S*r),(18,19,44))
for i,x in enumerate(f):
    m=Image.open(x).convert('RGB');s.paste(m,(i%c*S+(S-m.width)//2,i//c*S))
s.save(sys.argv[2],quality=86)`, join(dir, 'l.json'), out, cols, px]);
} catch (e) { console.error('shoot:', e.message); code = 1; } finally { await b.close(); srv.close(); await rm(dir, { recursive: true, force: true }); } if (errs.length) { console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 8).join('\n')); code = 1; } process.exit(code);
