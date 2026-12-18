// lane F: two headless clients (A, B) in one co-op room through an in-test relay (Playwright routeWebSocket: join -> room_state, everything else
// relayed with the sender's id, as the real relay does). A goes down the chimney and back up; B reports what it sees of A.
//   node tools/chimney_mp.mjs [outdir]
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url), pw = require('playwright'), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] || '/tmp/chimmp', PORT = 7500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); mkdirSync(OUT, { recursive: true });
const clients = []; let nextId = 1;
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const mk = async name => { const c = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await c.routeWebSocket(/relay\.test/, ws => { const me = { ws, id: nextId++, room: null }; clients.push(me);
      ws.onMessage(raw => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
        if (m.type === 'join') { me.room = m.room; ws.send(JSON.stringify({ type: 'room_state', yourId: me.id, id: me.id, players: clients.filter(o => o.room === m.room).map(o => ({ id: o.id })) })); return; }
        const s = JSON.stringify(Object.assign({}, m, { id: me.id })); for (const o of clients) if (o !== me && o.room === me.room) try { o.ws.send(s); } catch (e) {} });
      ws.onClose(() => { const i = clients.indexOf(me); if (i >= 0) clients.splice(i, 1); }); });
    const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(name + ': ' + e.message.slice(0, 160))); p.on('console', m => { if (/chimney/.test(m.text())) console.log(name, m.text().slice(0, 160)); });
    await p.goto(`http://localhost:${PORT}/index.html?go=1&room=CHMP&net=ws://relay.test/`); return { p, errs, name }; };
  const A = await mk('A'), B = await mk('B');
  const ready = async X => { for (let w = 0; w < 400; w++) { if (await X.p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.chim && JAX.chim.CHIM.built)).catch(() => false)) return; await W(1000); } };
  await ready(A); await ready(B); await W(6000);
  const hide = X => X.p.evaluate(() => setInterval(() => { for (const e of document.querySelectorAll('body > div')) if (e.id === 'fpschip' || /^SPIKE CATCHER/.test(e.textContent || '')) e.style.visibility = 'hidden'; }, 200));
  await hide(A); await hide(B);
  const st = X => X.p.evaluate(() => ({ house: JAX.chim.CHIM.H && [+JAX.chim.CHIM.H.x.toFixed(1), +JAX.chim.CHIM.H.z.toFixed(1)], net: [JAX.NET.on, JAX.NET.st, JAX.NET.myId], peers: Object.values(JAX.NET.peers).map(P => ({ vis: !!(P.model && P.model.visible), y: P.model ? +P.model.position.y.toFixed(1) : null, ch: P.x && P.x.ch, hid: P.hid })), nets: JAX.chim.NETS, me: JAX.chim.st() }));
  console.log('A', JSON.stringify(await st(A))); console.log('B', JSON.stringify(await st(B)));
  /* both on the roof; B a few metres back to watch */
  await A.p.evaluate(() => JAX.chim.roof()); await B.p.evaluate(() => { JAX.chim.roof(); }); await W(3000);
  await A.p.evaluate(() => { JAX.chim.CHIM.dbgT = 0; JAX.chim.go(); }); await W(500);
  const at = async (T, n) => { await A.p.evaluate(T => { JAX.chim.CHIM.dbgT = T; }, T); for (let i = 0; i < 200; i++) { if (await A.p.evaluate(T => JAX.chim.CHIM.t >= T - .001 || !JAX.chim.CHIM.st, T)) break; await W(100); } await W(1500);
    await B.p.screenshot({ path: `${OUT}/B_${n}.png` }); console.log(n, 'A', await A.p.evaluate(() => [JAX.chim.st(), +JAX.chim.CHIM.t.toFixed(2)]), 'B sees', JSON.stringify((await st(B)).peers), 'B nets', JSON.stringify((await st(B)).nets), 'A nets', JSON.stringify(await A.p.evaluate(() => [JAX.chim.NETS, JAX.chim.CHIM.puffed]))); };
  await at(1.4, '1_squeeze'); await at(2.0, '2_stuck'); await at(2.6, '3_pop'); await at(2.8, '3b_after');
  await A.p.evaluate(() => { JAX.chim.CHIM.dbgT = null; }); for (let i = 0; i < 120 && (await A.p.evaluate(() => JAX.chim.st())) !== 'in'; i++) await W(500); await W(2000); await B.p.screenshot({ path: `${OUT}/B_4_inroom.png` }); console.log('4 A in room', await A.p.evaluate(() => JAX.chim.st()), 'B sees', JSON.stringify((await st(B)).peers));
  await A.p.evaluate(() => { JAX.chim.go(); }); await W(1500); for (let i = 0; i < 160 && (await A.p.evaluate(() => JAX.chim.st())) !== 'out'; i++) await W(500); await W(3000); console.log('A nets', JSON.stringify(await A.p.evaluate(() => JAX.chim.NETS))); await B.p.screenshot({ path: `${OUT}/B_5_back.png` }); console.log('5 A back', await A.p.evaluate(() => JAX.chim.st()), 'B sees', JSON.stringify((await st(B)).peers), JSON.stringify((await st(B)).nets));
  console.log('errors', A.errs.concat(B.errs).slice(0, 8)); await b.close(); srv.kill(); process.exit(0); })().catch(e => { console.error(e); srv.kill(); process.exit(1); });
