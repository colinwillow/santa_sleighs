// ================================================================ THE NUTCRACKER CANNON (pieces/weapons_nice/nutcracker; docs/areas/weapons_nice.md "In the game")
// It has the SHOTGUN's place (weapon 'shotgun'), carried at the hip (niceHip). One pull = one iron walnut, as big as a head: it skips over the street up to NUT.skips times, goes on through anybody it kills
// (NUT.through), and cracks on the first thing that stands: a small blast that carves blocks and throws people. In front of the jaw a wall of snow pushes back whoever stood too close (NUT.gust).
// The hat holds three; reloading it is the hat's lid. Switch: PLAYER & MOVES, NUTCRACKER CANNON (santa.nicenut), default ON; OFF = the old shotgun with its old numbers.
const NUT = { on: (() => { try { return localStorage.getItem('santa.nicenut') !== '0'; } catch (e) { return true; } })(),
  gun: { cd: 1, dmg: 3, speed: 19, snd: 'xboom', vol: .5, kick: 1.5 }, cap: 3, len: 2, r: .25, grav: 11, life: 1.7, lift: 1.1, skips: 3, bounce: .5, through: 3,
  crack: { r: 1.75, power: .7, launch: .5 }, gust: { r: 4.2, cos: .72, push: 9, up: 3.2, dmg: .5 }, L: null, list: [], pool: [], old: null, geo: null, n: { shots: 0, skips: 0, hits: 0, cracks: 0 } };
const _nuV = new THREE.Vector3(), _nuD = new THREE.Vector3(), _nuW = new THREE.Vector3();
const nutOn = () => NUT.on && NUT.L && NUT.L.on && NUT.L.twin;
function nutMesh() { const m = NUT.pool.pop() || new THREE.Mesh(NUT.geo, LITNUT()); m.scale.setScalar(NUT.r); scene.add(m); return m; }
let _nuM = null; const LITNUT = () => _nuM || (_nuM = new THREE.MeshBasicMaterial({ vertexColors: true }));
function nutGone(B) { scene.remove(B.m); NUT.pool.push(B.m); }
function nutFired(U) { const p = NUT.L.piece, d = _nuD.copy(U.v).normalize(); NUT.n.shots++; scene.remove(U.m); p.shot(); (GAT.aimD || (GAT.aimD = new THREE.Vector3())).copy(d); GAT.aimT = performance.now(); const v = U.v.clone(); v.y += NUT.lift; const B = { p: U.o.clone(), v, d: U.dmg, age: 0, sk: 0, th: 0, m: nutMesh(), spin: 0, last: null }; B.m.position.copy(B.p); NUT.list.push(B);
  sfxSet('imp_wood', .5, .7, .8); sfxSet('whoosh', .3, .7, .8); haptic(24); nutGust(U.o, d); }
/* the snow wall in front of the jaw */
function nutGust(o, d) { const K = NUT.gust, f = new THREE.Vector3(d.x, 0, d.z).normalize(), g = groundUnder(o.x + f.x, o.z + f.z, o.y); ringFx(new THREE.Vector3(o.x + f.x * 1.1, g + .06, o.z + f.z * 1.1), { kind: 'shock', r: K.r * .8, T: .45, tint: [1.1, 1.2, 1.5], sparks: 0 });
  for (let i = 0; i < 12; i++) { const a = (i / 11 - .5) * 1.9, c = Math.cos(a), s = Math.sin(a), x = f.x * c - f.z * s, z = f.z * c + f.x * s; puff(new THREE.Vector3(o.x + x * .9, g + .15, o.z + z * .9), new THREE.Vector3(x * rand(6, 10), rand(.6, 2), z * rand(6, 10)), rand(.45, .7), .22, .75, 0xffffff, 0xb9c4ea, false, .8, 4); }
  for (const G of [...golems]) { if (!G.alive || !G.pos || G.nsrc != null && NET.on) continue; const c = G.c || G.pos, dx = c.x - o.x, dz = c.z - o.z, l = Math.hypot(dx, dz); if (l > K.r + (G.r || .6) || Math.abs(c.y - o.y) > 2.4 || (dx * f.x + dz * f.z) / (l || 1) < K.cos) continue; hurtGolem(G, K.dmg, new THREE.Vector3(dx / (l || 1) * K.push, K.up, dz / (l || 1) * K.push), new THREE.Vector3(c.x, c.y + .4, c.z)); } }
/* it cracks: the shell flies, snow and splinters, a bite out of whatever it was */
function nutCrack(B, where) { NUT.n.cracks++; const K = NUT.crack, p = B.p.clone(), q0 = STY.quiet; STY.quiet = true; try { explode(p, K.r, K.power, K.launch, false, 'xboom'); } finally { STY.quiet = q0; } sfxSet('imp_wood', .6, .8, .95, p); sfxSet('imp_knock', .5, .7, .85, p);
  for (let i = 0; i < 9; i++) spawnDebris(p.x, p.y, p.z, rand(-5, 5), rand(3, 8), rand(-5, 5), i & 1 ? 0xb4713a : 0x6b3b1e, rand(.1, .24), rand(1.6, 2.6), 14); for (let i = 0; i < 12; i++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(-.1, 1), rand(-1, 1)).multiplyScalar(rand(3, 7)), rand(.4, .7), .25, .95, 0xffffff, 0xb9c4ea, false, .85, 4);
  for (let i = 0; i < 8; i++) spark(p.clone(), new THREE.Vector3(rand(-5, 5), rand(1, 6), rand(-5, 5)), rand(.2, .4), rand(.08, .14), Math.floor(rand(0, 4)), [2.4, 1.5, .6], { g: 9 }); }
function nutTick(dt) { for (let i = NUT.list.length - 1; i >= 0; i--) { const B = NUT.list[i]; B.age += dt; let end = false; const n = Math.max(1, Math.ceil(B.v.length() * dt / .2)), h = dt / n;
    for (let s = 0; s < n && !end; s++) { B.v.y -= NUT.grav * h; B.p.addScaledVector(B.v, h); const g = groundUnder(B.p.x, B.p.z, B.p.y + .35);
      if (B.p.y - NUT.r < g && B.v.y < 0) { if (B.sk >= NUT.skips || !solidFlat(B, g)) { end = true; break; } B.sk++; NUT.n.skips++; B.p.y = g + NUT.r; B.v.y = Math.max(2.4, -B.v.y * NUT.bounce); B.v.x *= .9; B.v.z *= .9; sfxSet('imp_rock', .4, .8, .95, B.p); for (let k = 0; k < 5; k++) puff(new THREE.Vector3(B.p.x, g + .1, B.p.z), new THREE.Vector3(rand(-2, 2) + B.v.x * .1, rand(1, 3), rand(-2, 2) + B.v.z * .1), rand(.3, .5), .14, .45, 0xffffff, 0xb9c4ea, false, .8, 3); continue; }
      const dir = _nuW.copy(B.v).normalize(), G0 = lsEnemyAt(B.p); if (G0 && G0 === B.last) continue; const hit = bulletHit(B.p, dir.clone(), B.d); if (!hit || hit === 'ground') continue; NUT.n.hits++; const G = hit === 'golem' || hit === 'robot' ? lsEnemyAt(B.p) || G0 : null;
      if ((hit === 'golem' || hit === 'robot') && (!G || !G.alive) && B.th < NUT.through) { B.th++; B.last = G; B.v.multiplyScalar(.85); sfxSet('imp_knock', .5, .8, 1, B.p); impactFx(B.p.clone(), dir.clone(), hit); continue; } B.p.addScaledVector(dir, -.15); end = true; }
    if (!end && B.age > NUT.life) end = true; B.spin += dt * B.v.length() * 1.6; B.m.position.copy(B.p); B.m.rotation.set(B.spin, Math.atan2(B.v.x, B.v.z), 0, 'YXZ'); if (end) { nutCrack(B); nutGone(B); NUT.list.splice(i, 1); } } }
/* it only skips on something lying flat; a wall it has run into is a wall */
function solidFlat(B, g) { return B.p.y > g - .12; }
function nutUse(on) { if (!NUT.old) NUT.old = { gun: { ...GUNS.shotgun }, cap: AR.cap.shotgun, len: AR.len.shotgun, name: GB.gunName.shotgun, eq: EQSND.shotgun }; const O = NUT.old; for (const k in GUNS.shotgun) delete GUNS.shotgun[k]; Object.assign(GUNS.shotgun, O.gun, on ? NUT.gun : {}); AR.cap.shotgun = on ? NUT.cap : O.cap; AR.len.shotgun = on ? NUT.len : O.len; AR.mag.shotgun = undefined; GB.gunName.shotgun = on ? 'NUTCRACKER' : O.name; EQSND.shotgun = on ? 'eq_heavy' : O.eq; niceIcon('shotgun', on ? 'nut' : ''); if (on && !NUT.geo) NUT.geo = NUT.L.piece.walnut(); }
NUT.L = niceLong('shotgun', 'nutcracker', nutUse); NUT.L.fold = NUT.L.hip = true;
setTimeout(() => {
  const err = (w, e) => { if (!NUT.err) { NUT.err = 1; console.warn('[nice nutcracker] ' + w, e); } }, go = on => NUT.L.use(on).catch(e => { err('the shotgun instead', e); NUT.on = false; });
  /* the old shotgun is made when the rifle's file has come: wait for it, so OFF has something to go back to */
  if (NUT.on) { const t0 = performance.now(), w = setInterval(() => { if (LONG.shotgun || performance.now() - t0 > 60000) { clearInterval(w); if (NUT.on) go(true); } }, 250); }
  sgShot = (f => function (U, GN) { return nutOn() ? undefined : f.apply(this, arguments); })(sgShot);
  gsynFire = (f => function (GN) { return gunRow(GN) === GUNS.shotgun && nutOn() ? false : f.apply(this, arguments); })(gsynFire);
  fireBullet = (f => function (from, dir, GN) { if (gunRow(GN) !== GUNS.shotgun || BOT.shooter || !nutOn() || !NUT.L.twin.root.visible) return f.apply(this, arguments); const n = bullets.length, r = f.call(this, from, dir, GUNS.shotgun); try { for (const U of bullets.splice(n)) { U.dmg = GN.dmg; nutFired(U); } } catch (e) { err('shot', e); } return r; })(fireBullet);
  safeMuzzle = (f => function (m) { const r = f.apply(this, arguments); if (nutOn() && weapon() === 'shotgun' && NUT.L.twin.root.visible) { NUT.L.twin.pts.muzzle.getWorldPosition(m); return m; } return r; })(safeMuzzle);
  updateBullets = (f => function (dt) { const r = f.apply(this, arguments); if (NUT.list.length) try { nutTick(Math.min(.1, dt)); } catch (e) { err('walnut', e); for (const B of NUT.list) nutGone(B); NUT.list.length = 0; } return r; })(updateBullets);
  /* a friend's walnut */
  netGhostShot = (f => function (P, m) { const n = NGB.length, r = f.apply(this, arguments); if (m.g === 'shotgun' && NUT.on && NUT.geo) for (let i = n; i < NGB.length; i++) { const U = NGB[i]; U.m.geometry = NUT.geo; U.m.material = LITNUT(); U.m.scale.setScalar(NUT.r); } return r; })(netGhostShot);
  wlblName = (f => function () { if (nutOn() && weapon() === 'shotgun' && !(typeof JETV !== 'undefined' && JETV.ride)) return 'NUTCRACKER'; return f.apply(this, arguments); })(wlblName);
  if (window.JAX) window.JAX.nut = { NUT, now: () => clock };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'NUTCRACKER CANNON: ' + (NUT.on ? 'ON (spits iron walnuts)' : 'OFF (the shotgun)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NUT.on = !NUT.on; try { localStorage.setItem('santa.nicenut', NUT.on ? '1' : '0'); } catch (er) {} go(NUT.on); l(); }); perfRow('PLAYER & MOVES', b); }, 0);
