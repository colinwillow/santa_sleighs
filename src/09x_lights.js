// ================================================================ THE LIGHT-STRING GUN (pieces/weapons_nice/lightstring; docs/areas/weapons_nice.md "In the game")
// It has the ARC GUN's place (weapon 'arc'), held as a rifle. Every shot throws a plug with a string of Christmas lights on it:
//   * into something solid: the plug bites and the string runs back to the gun. The next plug that bites within LSG.span hangs the GARLAND between the two. It lights the street, and
//     whoever is naughty and walks through it is TRIPPED (held LSG.trip.t s, a small hurt); after LSG.trip.n of them, or when a block it hangs on is shot away, it comes down.
//   * into an enemy: he is TIED UP, arms and all, and stands there in lights for LSG.tie s. Tied, he is an easy target. Bigger ones get out sooner.
// Held enemies use the game's own sleep (05 DORM: G.dorm, "frozen as it is"), renewed every frame, so every kind of brain stops without being touched.
// Online: event 'ls' (hang / tie / trip): every phone hangs the same garland; the phone that owns an enemy holds it. In versus a garland trips the other side's players.
// Switch: PLAYER & MOVES, LIGHT-STRING GUN (santa.nicelights), default ON; OFF = the ARC GUN as it was.
const LSG = { on: (() => { try { return localStorage.getItem('santa.nicelights') !== '0'; } catch (e) { return true; } })(),
  gun: { cd: .42, dmg: .5, speed: 21, snd: 'rs_pop', vol: .5, kick: .55, life: .55, seek: { cone: .2, turn: 5, range: 20 } }, cap: 10, len: 1.5,
  span: 15, near: 2.2, slack: 1.15, keep: 45, wait: 9, tie: { small: 4.5, big: 1.8, hero: 1.1, bigR: 1.1 }, trip: { t: 2.2, dmg: .4, n: 4, again: 1.2, r: .2, hero: .8 }, wiggle: .07,
  L: null, plugs: [], pend: null, hold: new Map(), garl: [], n: 0, old: null, stats: { shots: 0, bites: 0, hung: 0, tied: 0, tripped: 0 } };
const _lsA = new THREE.Vector3(), _lsB = new THREE.Vector3(), _lsC = new THREE.Vector3(), _lsD = new THREE.Vector3();
const lsS = () => LSG.L && LSG.L.piece && LSG.L.piece.strings, lsMuz = out => { const T = LSG.L.twin; return T && T.root.visible ? T.pts.muzzle.getWorldPosition(out) : null; };
const lsFlat = () => GF.kind === 'flat' && !GF.local;
/* something solid the plug can bite, with no harm done to it: a block, a wall, the street */
function lsSolid(p) { if (p.y <= .02 && !ugAir(p.x, p.y, p.z)) return { k: 'ground' }; const i = Math.floor(p.x / CELL), j = Math.floor(p.y / CELL), k = Math.floor(p.z / CELL), c = cells.get(key(i, j, k)); if (c) return { k: 'cell', c: key(i, j, k) };
  for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return { k: 'static' }; return null; }
function lsEnemyAt(p) { let best = null, bd = 1e9; for (const G of golems) { if (!G.alive || !G.pos) continue; const c = G.c || G.pos, d = Math.hypot(p.x - c.x, p.z - c.z) - (G.r || .6); if (d < .7 && p.y > G.pos.y - .8 && p.y < G.pos.y + (G.h || 1.6) + .8 && d < bd) { bd = d; best = G; } } return best; }
/* ---- the shot (09 fireBullet made the round, with its aim and assist; here it becomes a plug) */
function lsFired(U) { const p = LSG.L.piece, S = lsS(); LSG.stats.shots++; scene.remove(U.m); p.shot(); const from = U.o.clone(), pos = from.clone(); LSG.plugs.push({ U, p: pos, o: from, h: S.fly(pos, _lsMuzV) }); p.out = 1; }
const _lsMuzV = new THREE.Vector3();
function lsBite(at, dir, on) { const S = lsS(), st = LSG.stats; st.bites++; const floor = Math.max(0, groundUnder(at.x, at.z, at.y + .3)); if (on.k === 'ground') at.y = floor + .1; lsThunk(at, on);
  const A = LSG.pend; if (A && A.at.distanceTo(at) < LSG.near) { S.drop(A.h); LSG.pend = null; } else if (A && A.at.distanceTo(at) <= LSG.span) { S.drop(A.h); LSG.pend = null; const id = (NET.on ? NET.myId : 'me') + ':' + (++LSG.n); lsHang(id, A.at, at, [A.on, on], true); lsNet({ a: 'hang', g: id, p: A.at.toArray().map(r3), q: at.toArray().map(r3) }); LSG.L.piece.out = 0; return; }
  else if (A) { S.free(A.h); LSG.pend = null; }
  const P = { at: at.clone(), on, t: 0 }; P.h = S.fly(P.at, _lsMuzV); P.h.da = dir.clone(); LSG.pend = P; }
function lsThunk(at, on) { const m = on.k === 'ground' ? 'ground' : 'stone'; sfxSet('pad_latch', .34, 1.5, 1.75, at); sfxSet('imp_wood', .3, 1.2, 1.45, at); for (let i = 0; i < 5; i++) spark(at.clone(), new THREE.Vector3(rand(-2, 2), rand(1, 3.4), rand(-2, 2)), rand(.15, .3), rand(.05, .09), Math.floor(rand(0, 4)), [2.2, 1.5, .6], { g: 8 }); if (m === 'ground') puff(at.clone(), new THREE.Vector3(0, .6, 0), .35, .14, .3, 0xffffff, 0xdfe8ff, false, .7, 2); }
function lsHang(id, a, b, on, mine) { const S = lsS(); if (!S) return null; const floor = Math.max(0, Math.min(groundUnder(a.x, a.z, a.y + .3), groundUnder(b.x, b.z, b.y + .3), groundUnder((a.x + b.x) / 2, (a.z + b.z) / 2, Math.max(a.y, b.y))));
  const g = { id, a: a.clone(), b: b.clone(), on, mine, t: 0, trips: 0, last: new Map(), chk: 0 }; g.h = S.hang(a, b, floor); g.h.gone = () => { g.dead = true; }; LSG.garl.push(g); LSG.stats.hung++; const mid = _lsA.lerpVectors(a, b, .5).clone(); sfxSet('pu_bell', .3, 1.25, 1.35, mid); for (let i = 0; i < 4; i++) setTimeout(() => sfxSet('imp_glass', .09, 2.2 + i * .15, 2.4 + i * .15, mid), 300 + i * 110); return g; }
function lsDown(g) { if (g.dead || g.h.out) return; lsS().free(g.h); sfxSet('imp_glass', .22, 1.3, 1.6, _lsA.lerpVectors(g.a, g.b, .5).clone()); }
/* ---- holding an enemy. The phone that owns him does it; the others only see the lights */
function lsBody(G, H) { const c = G.c || G.pos, h = G.h || 1.6, y0 = G.c ? c.y - h * .3 : G.pos.y + h * .24, b = H.body; b.x = c.x; b.z = c.z; b.y0 = y0; b.y1 = y0 + h * .45; b.r = Math.min(1.6, (G.r || .6) * 1.02 + .06); return b; }
function lsHold(G, t, wrap) { if (!G || !G.alive || G.centi) return false; let H = LSG.hold.get(G); if (H) { H.t = Math.max(H.t, t); } else { H = { t, z: G.m ? G.m.rotation.z : 0, life: 0, body: { floor: Math.max(0, groundUnder((G.c || G.pos).x, (G.c || G.pos).z, (G.c || G.pos).y + .3)) } }; LSG.hold.set(G, H); }
  if (wrap && !H.h) { H.h = lsS().wrap(lsBody(G, H)); H.h.gone = () => { H.h = null; }; } if (H.h) H.h.flash = 1; return true; }
function lsFree(G, H) { LSG.hold.delete(G); if (G.alive) { G.dorm = false; if (G.m) G.m.rotation.z = H.z; G.cd = Math.max(G.cd || 0, .5); if (H.h && !H.trip) sfxSet('imp_glass', .16, 1.7, 2, (G.c || G.pos).clone()); } if (H.h) lsS().free(H.h); }
const lsTime = G => G.robot || (G.r || .6) > LSG.tie.bigR ? LSG.tie.big : LSG.tie.small;
function lsTie(G, at) { const t = lsTime(G); if (!lsHold(G, t, true)) return; LSG.stats.tied++; sfxSet('pu_bell', .26, 1.5, 1.65, at); sfxSet('imp_glass', .14, 1.9, 2.2, at); lsSay('tie', G, t); }
/* which enemy: [the phone that owns him, his number there] */
function lsSay(a, G, t, g) { if (!NET.on || G.nnid == null) return; lsNet({ a, s: G.nsrc != null ? G.nsrc : NET.myId, n: G.nnid, d: r3(t), g }); }
function lsFind(s, n) { return String(s) === String(NET.myId) ? golems.find(G => G.nnid === n && G.nsrc == null) : NET.mir.get(s + '|' + n); }
function lsNet(o) { if (NET.on && NET.myId != null) netEv('ls', o); }
function lsNetIn(P, m) { if (!LSG.on || !lsS() || !lsFlat()) return; if (m.a === 'hang') { const v = [...(m.p || []), ...(m.q || [])]; if (v.length !== 6 || !v.every(Number.isFinite)) return; const g = lsHang(m.g, _lsC.fromArray(v), _lsD.fromArray(v, 3), null, false); if (g) g.src = String(m.id); return; }
  const G = lsFind(m.s, m.n), g = m.g && LSG.garl.find(x => x.id === m.g); if (g) { g.h.flash = 1; if (++g.trips >= LSG.trip.n) lsDown(g); } if (G) { lsHold(G, clamp(+m.d || 0, 0, 6), m.a === 'tie'); const H = LSG.hold.get(G); if (H && m.a === 'trip') H.trip = true; } }
/* ---- who walks through a garland */
function lsTrips(g, now) { const ab = _lsA.subVectors(g.b, g.a);
  const near = (x, y0, y1, z, r) => { const u = clamp(((x - g.a.x) * ab.x + (z - g.a.z) * ab.z) / (ab.x * ab.x + ab.z * ab.z || 1e-6), 0, 1); if (u < .02 || u > .98) return false; const px = g.a.x + ab.x * u, pz = g.a.z + ab.z * u, py = g.a.y + ab.y * u - (g.h.sag || 0) * 4 * u * (1 - u); return Math.hypot(x - px, z - pz) < r + LSG.trip.r && py > y0 - .1 && py < y1 + .1; };
  if (g.mine || !NET.on || !g.h.out) for (const G of golems) { if (!G.alive || G.drop > 0 || G.centi || G.nsrc != null || !G.pos || LSG.hold.has(G) || (g.last.get(G) || 0) > now) continue; const c = G.c || G.pos, y0 = G.c ? c.y - (G.h || 1) / 2 : G.pos.y; if (!near(c.x, y0, y0 + (G.h || 1.6), c.z, (G.r || .6) * .8)) continue;
    g.last.set(G, now + LSG.trip.t + LSG.trip.again); const t = Math.min(LSG.trip.t, lsTime(G)); g.h.flash = 1; LSG.stats.tripped++; sfxSet('pu_bell', .3, 1.1, 1.2, c); sfxSet('imp_glass', .2, 1.5, 1.8, c); hurtGolem(G, LSG.trip.dmg, new THREE.Vector3(0, .2, 0), c.clone()); if (G.alive) { lsHold(G, t, false); LSG.hold.get(G).trip = true; } lsSay('trip', G, t, g.id); if (++g.trips >= LSG.trip.n) { lsDown(g); return; } }
  /* heroes: my own bots, and in versus this phone's player on a string that is not theirs */
  for (const B of BOT.list) if (!B.down && B.root && B.root.visible && g.mine && botHostile(BOT.you, B) && !((g.last.get(B) || 0) > now) && near(B.pos.x, B.pos.y, B.pos.y + 1.7, B.pos.z, .4)) { g.last.set(B, now + 3); g.h.flash = 1; B.mstunT = Math.max(B.mstunT || 0, LSG.trip.hero); B.vel.multiplyScalar(.2); if (++g.trips >= LSG.trip.n) { lsDown(g); return; } }
  if (NET.vs && !g.mine && g.src && !netMate(g.src) && !player.down && !((g.last.get(player) || 0) > now) && near(player.pos.x, player.pos.y, player.pos.y + 1.7, player.pos.z, .35)) { g.last.set(player, now + 3); g.h.flash = 1; player.mstunT = clock + LSG.trip.hero; player.vel.multiplyScalar(.2); haptic(30); sfxSet('imp_glass', .25, 1.4, 1.7); } }
/* ---- every frame, before the enemies think */
function lsTick(dt) { const S = lsS(); if (!S) return; const now = clock, pc = LSG.L.piece; if (selecting || !lsFlat()) { lsClear(); S.tick(dt); return; }
  const mz = lsMuz(_lsB), out = weapon() === 'arc' && LSG.on; if (mz) _lsMuzV.copy(mz); else _lsMuzV.set(player.pos.x, player.pos.y + 1.1, player.pos.z);
  for (let i = LSG.plugs.length - 1; i >= 0; i--) { const B = LSG.plugs[i], U = B.U; U.age += dt; if (U.vsa && typeof vsaHome === 'function') { U.m.position.copy(B.p); vsaHome(U, dt); } if (U.seek) { U.m.position.copy(B.p); arcSeek(U, dt); }
    const n = Math.max(1, Math.ceil(U.v.length() * dt / .2)), dir = _lsC.copy(U.v).normalize().clone(); let end = false; for (let s = 0; s < n && !end; s++) { B.p.addScaledVector(U.v, dt / n); let on = lsSolid(B.p); if (on) { B.p.addScaledVector(dir, -.12); end = true; lsLand(B, dir, on); break; }
      const hit = bulletHit(B.p, dir, U.dmg); if (!hit) continue; end = true; const G = hit === 'robot' || hit === 'golem' ? lsEnemyAt(B.p) : null; if (G) { S.drop(B.h); lsTie(G, B.p.clone()); break; }
      if (hit === 'robot') { S.free(B.h); const T = BOT.list.find(b => !b.down && Math.hypot(b.pos.x - B.p.x, b.pos.z - B.p.z) < 1 && Math.abs(b.pos.y + 1 - B.p.y) < 1.4); if (T) { T.mstunT = Math.max(T.mstunT || 0, LSG.tie.hero); T.vel.multiplyScalar(.2); } sfxSet('pu_bell', .26, 1.5, 1.65, B.p.clone()); }
      else { B.p.addScaledVector(dir, -.12); lsLand(B, dir, { k: 'part' }); } }
    if (!end && U.age > LSG.gun.life) { end = true; S.free(B.h); pc.reelIn(); } if (end) LSG.plugs.splice(i, 1); }
  const A = LSG.pend; if (A) { A.t += dt; if (!mz) A.lost = (A.lost || 0) + dt; else A.lost = 0; const why = !out ? 'swapped' : A.lost > .6 ? 'hidden' : A.t > LSG.wait ? 'late' : A.at.distanceTo(_lsMuzV) > LSG.span * LSG.slack ? 'far' : A.on.k === 'cell' && !cells.has(A.on.c) ? 'block gone' : ''; if (why) { LSG.why = why; A.h.b = _lsMuzV.clone(); S.free(A.h); pc.reelIn(); LSG.pend = null; } }
  pc.out = LSG.plugs.length || LSG.pend ? 1 : 0; pc.left = AR.mags ? arMag('arc') / AR.cap.arc : 1;
  for (let i = LSG.garl.length - 1; i >= 0; i--) { const g = LSG.garl[i]; if (g.dead) { LSG.garl.splice(i, 1); continue; } if (g.h.out) continue; g.t += dt; if ((g.chk -= dt) < 0) { g.chk = .25; if (g.t > LSG.keep || (g.on && g.on.some(o => o.k === 'cell' && !cells.has(o.c)))) { lsDown(g); continue; } } lsTrips(g, now); }
  for (const [G, H] of LSG.hold) { H.t -= dt; H.life += dt; if (!G.alive || H.t <= 0 || !golems.includes(G)) { lsFree(G, H); continue; } if (G.nsrc == null) G.dorm = true; if (G.vel) G.vel.set(0, 0, 0); if (H.h) lsBody(G, H); if (G.m) G.m.rotation.z = H.z + Math.sin(H.life * (H.trip ? 9 : 15)) * LSG.wiggle * (H.trip ? 1.6 : 1) * Math.min(1, H.t * 2); }
  S.tick(dt); }
function lsLand(B, dir, on) { lsS().drop(B.h); lsBite(B.p, dir, on); }
function lsClear() { const S = lsS(); for (const B of LSG.plugs) S.drop(B.h); LSG.plugs.length = 0; if (LSG.pend) S.drop(LSG.pend.h); LSG.pend = null; for (const g of LSG.garl) S.drop(g.h); LSG.garl.length = 0; for (const [G, H] of [...LSG.hold]) { const h = H.h; H.h = null; if (h) S.drop(h); lsFree(G, H); } }
/* ---- on / off: the arc gun's numbers and its hold are put back exactly */
function lsUse(on) { if (!LSG.old) LSG.old = { gun: { ...GUNS.arc }, one: ONEHAND.arc, cap: AR.cap.arc, len: AR.len.arc, name: GB.gunName.arc, eq: EQSND.arc, rl: RLSND.arc }; const O = LSG.old; NICELS = on; for (const k in GUNS.arc) delete GUNS.arc[k]; Object.assign(GUNS.arc, O.gun, on ? LSG.gun : {}); ONEHAND.arc = on ? 0 : O.one;
  AR.cap.arc = on ? LSG.cap : O.cap; AR.len.arc = on ? LSG.len : O.len; AR.mag.arc = undefined; GB.gunName.arc = on ? 'LIGHT STRING' : O.name; EQSND.arc = on ? 'eq_rifle' : O.eq; RLSND.arc = on ? 'rl_rifle' : O.rl; if (on) AMMO_NAME.arc = 'LIGHT STRING'; else delete AMMO_NAME.arc; niceIcon('arc', on ? 'lights' : ''); if (!on && lsS()) lsClear(); }
LSG.L = niceLong('arc', 'lightstring', lsUse);
LOAD.start.push(['arc', -5.6, -33.2 + SLICE.dz]);   /* one lies at the start, so he can try it */
setTimeout(() => {
  const err = (w, e) => { if (!LSG.err) { LSG.err = 1; console.warn('[nice lights] ' + w, e); } }, go = on => LSG.L.use(on).catch(e => { err('the arc gun instead', e); LSG.on = false; }); if (LSG.on) go(true);
  LSG.L.tick = () => { const p = LSG.L.piece, r = AR.st && AR.st.w === 'arc'; if (r && !LSG.rl) p.play('RELOAD'); else if (!r && LSG.rl && p.s.move === 'RELOAD') p.play('IDLE'); LSG.rl = r; };
  fireBullet = (f => function (from, dir, GN) { if (GN !== GUNS.arc || !NICELS || !lsFlat() || !LSG.L.twin.root.visible) return f.apply(this, arguments); const n = bullets.length, keep = flashT, r = f.apply(this, arguments); flashT = keep; try { for (const U of bullets.splice(n)) lsFired(U); } catch (e) { err('shot', e); } return r; })(fireBullet);
  safeMuzzle = (f => function (m) { const r = f.apply(this, arguments); if (NICELS && weapon() === 'arc' && LSG.L.twin && lsMuz(_lsD)) { m.copy(_lsD); return m; } return r; })(safeMuzzle);
  updateGolems = (f => function (dt) { try { lsTick(Math.min(.1, dt)); } catch (e) { err('tick', e); } return f.apply(this, arguments); })(updateGolems);
  if (typeof drillStep === 'function') drillStep = (f => function (G) { return LSG.hold.has(G) ? undefined : f.apply(this, arguments); })(drillStep);
  netEvent = (f => function (P, m) { if (m.e === 'ls') { netLater(() => { try { lsNetIn(P, m); } catch (e) { err('net', e); } }); return; } return f.apply(this, arguments); })(netEvent);
  wlblName = (f => function () { if (NICELS && weapon() === 'arc' && !(typeof JETV !== 'undefined' && JETV.ride)) return 'LIGHT STRING'; return f.apply(this, arguments); })(wlblName);
  if (window.JAX) window.JAX.lights = { LSG, now: () => clock, tie: G => lsTie(G, (G.c || G.pos).clone()), hang: (a, b) => lsHang('dbg' + (++LSG.n), a, b, null, true) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LIGHT-STRING GUN: ' + (LSG.on ? 'ON (garlands that trip, ties enemies up)' : 'OFF (the ARC GUN)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LSG.on = !LSG.on; try { localStorage.setItem('santa.nicelights', LSG.on ? '1' : '0'); } catch (er) {} go(LSG.on); l(); }); perfRow('PLAYER & MOVES', b); }, 0);
