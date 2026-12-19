// (Santa, lane G, b203) FRACTURE MULTIPLAYER, two headless clients (A, B) in one co-op room through an in-test relay (lane F's tools/chimney_mp.mjs pattern),
// both in ?sb=fracture. A shoots house 0, blasts house 1, punches house 2 (frxImpact); B reports per house how many big chunks are broken / gone vs A.
//   node tools/frx_mp.mjs [--rapier=DIR] [--out=DIR]
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, existsSync, readFileSync } from 'fs';
const require = createRequire(import.meta.url), pw = require('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = ms => new Promise(r => setTimeout(r, ms));
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const OUT = arg('out') || '/tmp/frxmp', RD = arg('rapier'), PORT = 7600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); mkdirSync(OUT, { recursive: true });
const clients = []; let nextId = 1;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const mk = async name => { const c = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    if (RD && existsSync(RD)) await c.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = join(RD, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: f.endsWith('js') ? 'text/javascript' : 'application/octet-stream', body: readFileSync(f) }); });
    await c.routeWebSocket(/relay\.test/, ws => { const me = { ws, id: nextId++, room: null }; clients.push(me);
      ws.onMessage(raw => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
        if (m.type === 'join') { me.room = m.room; ws.send(JSON.stringify({ type: 'room_state', yourId: me.id, id: me.id, players: clients.filter(o => o.room === m.room).map(o => ({ id: o.id })) })); return; }
        const s = JSON.stringify(Object.assign({}, m, { id: me.id })); for (const o of clients) if (o !== me && o.room === me.room) try { o.ws.send(s); } catch (e) {} });
      ws.onClose(() => { const i = clients.indexOf(me); if (i >= 0) clients.splice(i, 1); }); });
    const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(name + ': ' + e.message.slice(0, 160)));
    await p.goto(`http://localhost:${PORT}/index.html?sb=fracture&go=1&room=FRMP&net=ws://relay.test/`); return { p, errs, name }; };
  const A = await mk('A'), B = await mk('B');
  const ready = async X => { for (let w = 0; w < 500; w++) { if (await X.p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed)).catch(() => false)) return; await W(1000); } };
  await ready(A); await ready(B); await W(5000); console.log('ready', await A.p.evaluate(() => [!!window.JAX, !!(window.JAX && JAX.frx), window.JAX && JAX.frx && JAX.frx.ready, typeof (window.JAX && JAX.frxNetSt)]), A.errs, B.errs);
  const st = X => X.p.evaluate(() => ({ net: JAX.frxNetSt(), frxNet: JAX.frxNet.n, broken: JAX.frx.houses.map(H => [H.name, H.bSt.filter(v => v !== 0).length, H.bSt.filter(v => v === 4).length]) }));
  console.log('A0', JSON.stringify(await st(A))); console.log('B0', JSON.stringify(await st(B)));
  await A.p.evaluate(() => { const F = JAX.frx, V = JAX.THREE.Vector3, walls = H => H.J.big.map((b, i) => [b, i]).filter(([b]) => H.J.parts[b.p].k === 'wall' && b.c[1] > 1 && b.c[1] < 3);
    const H0 = F.houses[0], H1 = F.houses[1], H2 = F.houses[2];
    for (const [b] of walls(H0).slice(0, 8)) for (let k = 0; k < 4; k++) JAX.frxShot(H0.x + b.c[0], b.c[1], H0.z + b.c[2], 0, 0, -1);
    JAX.frxBlast(H1.x, 1.2, H1.z + H1.J.hi[2] - .6, 2.6, 1.2);
    for (const [b] of walls(H2).slice(0, 5)) JAX.frxImpact(new V(H2.x + b.c[0], b.c[1], H2.z + b.c[2]), .6, 1.5, new V(0, 0, -1)); });
  await W(8000);
  const a = await st(A), bb = await st(B); console.log('A1', JSON.stringify(a)); console.log('B1', JSON.stringify(bb));
  await B.p.screenshot({ path: `${OUT}/B_after.png` }); await A.p.screenshot({ path: `${OUT}/A_after.png` });
  console.log('errors', A.errs.concat(B.errs).slice(0, 8)); await b.close(); srv.kill(); process.exit(0); })().catch(e => { console.error(e); srv.kill(); process.exit(1); });
