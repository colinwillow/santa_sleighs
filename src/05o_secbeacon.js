// ---------------------------------------------------------------- THE SECTOR BEACON, `SEC` (docs/BEACONS.md, Colin Dec 5: "clear an area -- kill all of its
// bases -- then go to the area's BEACON and ARM it... a pink / magenta EMP... a BEAM up and a piece of an IRON DOME... the radio says 'area secured'").
// Not the 05k GUN BEACONS (loot spawns). Built down the doc's BUILD ORDER, one step per build, each in the sandbox first (?sb=beacon, the SANDBOXES row):
//  STEP 1 (this): DORMANT -> READY. The beacon is its own piece (secMake: host, bases) that can sit anywhere. HOST = the sector's CENTRAL MACHINE (the 05d
//    centrifuge: it BECOMES the beacon once its crystal is taken -- the default) or a SEPARATE PYLON (perf BEACON: CENTRAL MACHINE / SEPARATE PYLON).
//    * A ring of SEGMENTS (one per base in its area) round the host, dark. A CONDUIT runs on the ground from it to each base (the HIVES line language,
//      routed x then z). A base killed -> its segment LIGHTS pink (a pop + sparks + a latch click) and its conduit goes pink, a bright dash running home.
//    * READY when every segment is lit (+ on a machine host, its crystal taken): it HUMS (a quiet loop by distance), a soft pink RIM pulse breathes at its
//      foot, a BEACON READY call + a pink edge arrow while it's off-screen.
//  Next steps (not yet): 2 arming (3 locks), 3 the pulse, 4 beam + dome, 5 radio, 6 safe zone.
// Sandbox: the central machine (a pipe base with no generators: its core is open from the start -- blow it, take the crystal) + two stand-in BASES.
const SEC = { on: /[?&]sb=beacon\b/.test(location.search), at: [40, -76], mode: 'MACHINE', baseHp: 14, built: false, list: [], arrowR: 120 };
try { if (localStorage.getItem('santa.secmode') === 'PYLON') SEC.mode = 'PYLON'; } catch (e) {}
const SECM = { dark: new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: .6, metalness: .5 }), lit: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, .55, 1.9), toneMapped: false }),
  dash: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.6, 3.0), toneMapped: false }), off: new THREE.MeshBasicMaterial({ color: 0x2a2632 }), rim: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .5, 1.8), toneMapped: false, transparent: true, opacity: .8, depthWrite: false }),
  metal: new THREE.MeshStandardMaterial({ color: 0x2c2934, roughness: .45, metalness: .8 }), trim: new THREE.MeshStandardMaterial({ color: 0x5b5866, roughness: .35, metalness: .8 }) };
const SECG = { box: new THREE.BoxGeometry(1, 1, 1) };
// a free spot on open ground near (x, z): a ring search at radius r
function secSpot(x, z, r, a0) { for (let k = 0; k < 24; k++) { const a = a0 + k * .26 * (k % 2 ? 1 : -1), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (hiveTop(px, pz) < .3 && hiveClear(px, 0, pz, 1.6, 3)) return [px, pz]; } return [x + Math.sin(a0) * r, z + Math.cos(a0) * r]; }
// THE BEACON: host { kind: 'machine', S } | { kind: 'pylon', at }, bases [{ p: Vector3, alive() }]
function secMake(host, bases, opt = {}) { const B = { host, bases, opt, lit: [], ready: false, t: 0, g: new THREE.Group(), segs: [], conds: [], dashes: [] }; scene.add(B.g);
  let c, segY, segR; if (host.kind === 'machine') { c = host.S.c.clone(); segY = 1.72; segR = 3.45; }
  else { c = new THREE.Vector3(host.at[0], hiveTop(host.at[0], host.at[1]), host.at[1]); segY = 1.25; segR = 1.25;
    const pl = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(c.x, c.y + y, c.z); m.castShadow = true; B.g.add(m); return m; };
    pl(new THREE.CylinderGeometry(1.5, 1.8, .5, 8).translate(0, .25, 0), SECM.metal, 0); pl(new THREE.CylinderGeometry(.32, .42, 5, 10).translate(0, 2.5, 0), SECM.trim, 0);
    pl(new THREE.ConeGeometry(.45, .9, 8).translate(0, .45, 0), SECM.metal, 5); B.rings = [0, 1, 2].map(k => pl(new THREE.TorusGeometry(.7 - k * .1, .06, 6, 28).rotateX(Math.PI / 2), SECM.dark, 2.4 + k * .7)); /* (step 2's arming rings, dormant) */
    B.col = { min: new THREE.Vector3(c.x - .45, c.y, c.z - .45), max: new THREE.Vector3(c.x + .45, c.y + 5.9, c.z + .45) }; STATIC.push(B.col); B.colB = { min: new THREE.Vector3(c.x - 1.4, c.y, c.z - 1.4), max: new THREE.Vector3(c.x + 1.4, c.y + .5, c.z + 1.4) }; STATIC.push(B.colB); }
  B.c = c; const n = Math.max(1, bases.length), arc = Math.PI * 2 / n;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(segR, .11, 6, 20, arc * .82).rotateX(Math.PI / 2), SECM.off); m.rotation.y = -i * arc - arc * .09; m.position.set(c.x, c.y + segY, c.z); B.g.add(m); B.segs.push(m); B.lit.push(false); }
  // the CONDUITS: x then z along the ground, from the base to the host's foot
  if (opt.cond !== false) bases.forEach((b, i) => { const pts = [b.p.clone().setY(.03), new THREE.Vector3(c.x, .03, b.p.z), new THREE.Vector3(c.x, .03, c.z)], segs = [];
    for (let k = 0; k < 2; k++) { const a = pts[k], e = pts[k + 1], L = a.distanceTo(e); if (L < .05) continue; const m = new THREE.Mesh(SECG.box, SECM.off); m.scale.set(Math.abs(e.x - a.x) + .14, .05, Math.abs(e.z - a.z) + .14); m.position.copy(a).add(e).multiplyScalar(.5); B.g.add(m); segs.push({ m, a, e, L }); }
    const dash = new THREE.Mesh(SECG.box, SECM.dash); dash.scale.set(.2, .07, .2); dash.visible = false; B.g.add(dash); B.conds.push({ segs, L: segs.reduce((s, q) => s + q.L, 0), dash, t: -1 }); });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(host.kind === 'machine' ? 3.7 : 1.9, .07, 6, 40).rotateX(Math.PI / 2), SECM.rim); rim.position.set(c.x, c.y + (host.kind === 'machine' ? .08 : .06), c.z); rim.visible = false; B.g.add(rim); B.rim = rim;
  try { warmObj(B.g); } catch (e) {} SEC.list.push(B); return B; }
function secLight(B, i) { if (B.lit[i]) return; B.lit[i] = true; const m = B.segs[i]; m.material = SECM.lit; B.pop = (B.pop || []).concat([{ m, t: 0 }]);
  const C = B.conds[i]; if (C) { for (const s of C.segs) s.m.material = SECM.lit; C.t = 0; C.dash.visible = true; } const H = B.bases[i] && B.bases[i].H; if (H) conduitLight(H, SECM.lit); /* a sector's own conduit goes pink */
  const p = m.position.clone(); for (let q = 0; q < 14; q++) spark(p.clone().add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).setLength(m.geometry.parameters.radius)), new THREE.Vector3(rand(-2, 2), rand(1, 4), rand(-2, 2)), rand(.3, .5), rand(.25, .4), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2 });
  sfxSet('imp_metal', .45, 1.3, 1.5); sfxSet('clang', .3, 1.5, 1.7); if (typeof sfxBeep === 'function') sfxBeep(1200 + 200 * B.lit.filter(Boolean).length, .05); }
function secTickOne(B, dt) { const P = player; B.t += dt;
  B.bases.forEach((b, i) => { if (!B.lit[i] && !b.alive()) secLight(B, i); });
  for (const o of B.pop || []) { o.t += dt; o.m.scale.setScalar(1 + .25 * Math.exp(-o.t * 6) * Math.sin(o.t * 30)); }
  B.conds.forEach(C => { if (C.t < 0) return; C.t += dt; const u = (C.t * 9 / C.L) % 1; let d = u * C.L; for (const s of C.segs) { if (d <= s.L) { C.dash.position.copy(s.a).lerp(s.e, d / s.L).setY(.06); break; } d -= s.L; } });
  const want = B.lit.every(Boolean) && (B.host.kind !== 'machine' || B.host.S.M.taken);
  if (want && !B.ready) { B.ready = true; B.rim.visible = true; hiveToast('BEACON READY', 'ARM IT'); if (!sfxSet('powerup', .55, .7, .75)) sfxPickup(); shake = Math.max(shake, .12);
    for (let q = 0; q < 24; q++) spark(B.c.clone().setY(B.c.y + .3), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.4, .7), rand(.3, .5), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2 }); }
  if (B.ready) { const w = .5 + .5 * Math.sin(B.t * 3); B.rim.scale.setScalar(1 + .06 * w); B.rim.material.opacity = .45 + .45 * w; for (const m of B.segs) m.scale.setScalar(1 + .03 * w);
    // the HUM: a quiet loop by distance
    const d = P.pos.distanceTo(B.c); if (!B.hum && AC && d < 30) { B.humG = AC.createGain(); B.humG.gain.value = 0; B.humG.connect(OUT()); B.hum = sndLoop('loop_hum', B.humG); } if (B.humG) B.humG.gain.value = .18 * Math.max(0, 1 - d / 30) * (.8 + .2 * w); }
  if (B.host.kind === 'machine' && B.host.S.M.taken && !B.mounted) { B.mounted = true; for (const m of B.segs) m.position.y = B.c.y + 1.72; }
  if (B.host.kind === 'machine' && B.host.S.blown && !B.repink) { B.repink = true; B.bases.forEach((b, i) => { if (B.lit[i] && b.H) conduitLight(b.H, SECM.lit); }); } /* the machine's own open-state recolour, then pink again */
  if (B.armed && !B.rb && B.host.S && !B.host.S.M.armed) B.host.S.M.armed = true; /* remembered with the sector */ }
function secArrow() { let el = SEC.el, best = null, bd = SEC.arrowR; for (const B of SEC.list) if (B.ready && !B.armed) { const d = B.c.distanceTo(player.pos); if (d < bd) { bd = d; best = B; } }
  if (!best || selecting) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = SEC.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;border-left:15px solid transparent;border-right:15px solid transparent;border-bottom:28px solid #ff4fc8;margin:-14px 0 0 -15px'; document.body.appendChild(el); }
  const v = _secV.copy(best.c).setY(best.c.y + 2).project(camera), behind = v.z > 1; if (!behind && Math.abs(v.x) < .9 && Math.abs(v.y) < .88) { el.style.display = 'none'; return; }
  let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const a = Math.atan2(-y, x), m = 46, cx = innerWidth / 2, cy = innerHeight / 2, k = Math.min((cx - m) / Math.max(1e-3, Math.abs(Math.cos(a))), (cy - m) / Math.max(1e-3, Math.abs(Math.sin(a)))), pu = .55 + .45 * Math.sin(performance.now() / 180);
  el.style.display = 'block'; el.style.transform = 'translate(' + (cx + Math.cos(a) * k) + 'px,' + (cy + Math.sin(a) * k) + 'px) rotate(' + (a + Math.PI / 2) + 'rad)'; el.style.opacity = .85; void pu; } /* (step 7, the HUD rule: nothing animates on its own -- it only points) */
const _secV = new THREE.Vector3();
// ---- the STAND-IN BASES (the sandbox's): a squat armoured tower, SEC.baseHp, shot / blasted / smashed down (it joins HIVE.live: every hit path reaches it)
function secStandIn(x, z) { const g = new THREE.Group(), y = hiveTop(x, z), c = new THREE.Vector3(x, y, z); g.position.copy(c); scene.add(g);
  const mk = (geo, mat, py) => { const m = new THREE.Mesh(geo, mat); m.position.y = py; m.castShadow = true; g.add(m); return m; };
  const parts = [mk(new THREE.CylinderGeometry(1.1, 1.3, 2.4, 6).translate(0, 1.2, 0), SECM.metal, 0), mk(new THREE.CylinderGeometry(.8, 1.1, .5, 6).translate(0, .25, 0), SECM.trim, 2.4), mk(new THREE.TorusGeometry(1.18, .06, 4, 6).rotateX(Math.PI / 2), HVK.flyer.neon, 1.6), mk(new THREE.TorusGeometry(1.2, .06, 4, 6).rotateX(Math.PI / 2), HVK.flyer.neon, .7)];
  const col = { min: new THREE.Vector3(x - 1.1, y, z - 1.1), max: new THREE.Vector3(x + 1.1, y + 2.9, z + 1.1) }; STATIC.push(col);
  const S = { D: { id: 'secstand', kind: 'flyer', style: 'secstand' }, M: {}, style: 'secstand', hubs: [], c, awake: true, t: 0, hp: SEC.baseHp, alive: true, g, parts, col };
  S.T = { beacon: true, S, alive: true, hurt: (d, p) => secStandHurt(S, d, p) }; S.beaconAt = (p, pad) => S.alive && Math.hypot(p.x - x, p.z - z) < 1.3 + pad && p.y > y - pad && p.y < y + 2.9 + pad ? S.T : null;
  S.beaconBlast = (p, R) => { if (S.alive && p.distanceTo(c.clone().setY(y + 1.2)) < R + 1.4) secStandHurt(S, 6, p); }; HIVE.live.push(S); return S; }
function secStandHurt(S, d, p) { if (!S.alive) return; S.hp -= d; const q = S.c.clone().setY(S.c.y + rand(.6, 2.2)); for (let k = 0; k < 4; k++) spark(q, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.2, .35), rand(.2, .35), k, [2.6, 1.6, .5], { drag: 3 }); sfxSet('imp_metal', .45, .8, 1);
  if (S.hp > 0) return; S.alive = false; S.T.alive = false; const c = S.c.clone().setY(S.c.y + 1.2); for (const m of S.parts) hiveShatter(m, c, 1.2); explode(c, 3.5, 1.4, .6, false, 'boom', 'robot'); const i = STATIC.indexOf(S.col); if (i >= 0) STATIC.splice(i, 1); shake = Math.max(shake, .3); }
// ---- the SANDBOX (?sb=beacon)
function secBuildSb() { SEC.built = true; const [x, z] = SEC.at, P = player;
  const M = hiveBuild({ id: 'secsb', kind: 'wasp', beacon: [x, 0, z], hubs: [] });   /* the CENTRAL MACHINE: no generators -- its core is open from the start */
  const bases = [secSpot(x, z, 14, 1.2), secSpot(x, z, 14, -1.9)].map(([bx, bz]) => secStandIn(bx, bz));
  const host = SEC.mode === 'PYLON' ? { kind: 'pylon', at: secSpot(x, z, 7.5, 2.6) } : { kind: 'machine', S: M };
  SEC.sb = { M, bases, B: secMake(host, bases.map(S => ({ p: S.c, alive: () => S.alive }))) };
  P.pos.set(x, 0, z + 12); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; }
function secTick(dt) { if (SEC.on && !SEC.built) { SEC.w = (SEC.w || 0) + dt; if (SEC.w > 1) try { secBuildSb(); } catch (e) { SEC.err = String(e && e.stack || e).slice(0, 300); SEC.on = false; console.warn('secbeacon', e); } }
  let safe = false; for (const B of SEC.list) { secTickOne(B, dt); secPulseTick(B, dt); secDomeTick(B, dt); secRadioTick(B); secDomeKeep(B, dt); if (secSafeTick(B, dt)) safe = true; } secSafePill(safe); secArrow(); secArmTick(dt); }
setTimeout(() => aimRegister(2, 'secstand', add => { if (!SEC.sb) return; for (const S of SEC.sb.bases) if (S.alive) add(() => S.c.clone().setY(S.c.y + 1.4), 1.3, S.T); }), 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BEACON: ' + (SEC.mode === 'PYLON' ? 'SEPARATE PYLON' : 'CENTRAL MACHINE') + ' (reload)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SEC.mode = SEC.mode === 'PYLON' ? 'MACHINE' : 'PYLON'; lb(); try { localStorage.setItem('santa.secmode', SEC.mode); } catch (er) {} }); perfRow('ENEMIES', b);
  if (window.JAX) window.JAX.sec = { SEC, info: () => SEC.list.map(B => ({ host: B.host.kind, lit: B.lit, ready: B.ready, taken: B.host.kind === 'machine' ? !!B.host.S.M.taken : null, bases: B.bases.map(b => b.alive()), c: B.c.toArray() })),
    kill: i => { const S = SEC.sb && SEC.sb.bases[i]; if (S) secStandHurt(S, 999, S.c); return !!S; }, core: () => { const M = SEC.sb && SEC.sb.M; if (M && M.B.alive) hubDie(M.B); return M && M.bst; },
    take: () => { const M = SEC.sb && SEC.sb.M; if (M && M.bst === 'open' && !M.M.taken) { crystalTake(M); return true; } return false; }, err: () => SEC.err }; }, 0);
BANNER.msg['BEACON READY'] = ['BEACON', 'READY'];
// ================================================================ STEP 2: ARMING (docs/BEACONS.md 1: "a short skill moment, not a hold-and-wait: 3 quick inputs as 3 rings lock into
// place, each with a tactile click / latch... interrupted (she's knocked down) = rings spin back"). Near a READY beacon an ARM button shows (tap / E key).
// ARMING: three rings spin round the beacon (and on the HUD dial, each its own speed + direction, each with a NOTCH); every press locks the ring in turn if its
// notch is at the pink mark (+- SECA.win deg): a LATCH (08 tsfx), the ring snaps square and lights. A miss = a ratchet slip, that ring speeds up a touch.
// Knocked down / dragged off (> SECA.leave m) = every ring spins back (a ratchet run down), start again. Three locked = ARMED (a seal + a cock); the pulse is step 3.
// Perf ENEMIES: BEACON ARMING: LOCKS / HOLD (HOLD: hold ARM SECA.hold s -- the fallback).
const SECA = { style: 'LOCKS', win: 22, spd: [1.6, -2.2, 2.9], near: { machine: 5.6, pylon: 3.2 }, leave: 7, hold: 1.4, cur: null };
try { if (localStorage.getItem('santa.secarm') === 'HOLD') SECA.style = 'HOLD'; } catch (e) {}
function secArmRings(B) { if (B.rings3) return B.rings3; if (B.rings) { B.rings3 = B.rings; return B.rings3; }   /* the pylon's own; the machine grows three over its drum */
  B.rings3 = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.5 - k * .3, .07, 6, 32).rotateX(Math.PI / 2), SECM.dark); m.position.set(B.c.x, B.c.y + 2.5 + k * .55, B.c.z); B.g.add(m); return m; }); return B.rings3; }
function secHud() { if (SECA.el) return SECA.el; const el = SECA.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translateX(-50%);z-index:22;display:none;text-align:center;user-select:none;-webkit-user-select:none;touch-action:none';
  el.innerHTML = '<svg width="150" height="150" viewBox="-75 -75 150 150" style="display:none;margin:0 auto 6px"><polygon points="0,-72 -7,-60 7,-60" fill="#ff4fc8"/>' + [60, 46, 32].map((r, i) => '<g id="secr' + i + '"><circle r="' + r + '" fill="none" stroke="#5a3a52" stroke-width="7" stroke-dasharray="' + (2 * Math.PI * r - 18) + ' 18" stroke-dashoffset="-9" transform="rotate(-90)"/></g>').join('') + '</svg>' +
    '<button style="font:900 15px system-ui,sans-serif;letter-spacing:.18em;color:#fff;background:linear-gradient(180deg,#ff5ad2,#b0207e);border:2px solid #ffd0f0;border-radius:14px;padding:12px 26px;box-shadow:0 0 14px #ff3ab0">ARM</button>';
  document.body.appendChild(el); SECA.svg = el.firstChild; SECA.btn = el.lastChild; SECA.g = [0, 1, 2].map(i => el.querySelector('#secr' + i));
  const press = e => { e.preventDefault(); e.stopPropagation(); SECA.down = true; secPress(); }, up = e => { e.preventDefault(); e.stopPropagation(); SECA.down = false; };
  for (const t of [SECA.btn, SECA.svg]) { t.addEventListener('pointerdown', press); t.addEventListener('pointerup', up); t.addEventListener('pointerleave', up); } return el; }
function secPress() { const A = SECA.cur; if (!A) return; if (!A.on) { secArmStart(A.B); return; } if (SECA.style !== 'LOCKS') return;
  const k = A.locked; if (k >= 3) return; const ang = ((A.a[k] % 360) + 360) % 360, off = Math.min(ang, 360 - ang);
  if (off <= SECA.win) { A.locked++; A.a[k] = 0; tsfx('latch'); const m = A.rings[k]; m.material = SECM.lit; m.rotation.set(0, 0, 0); for (let q = 0; q < 8; q++) spark(m.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1))), new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.25, .4), rand(.2, .35), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2 }); haptic(25);
    if (A.locked >= 3) secArmed(A.B); }
  else { tsfx('ratchet', 4, .14); A.spd[k] *= 1.12; A.shake = .25; haptic(8); } }
function secArmStart(B) { const R = secArmRings(B); SECA.cur = { B, on: true, rings: R, a: [rand(90, 270), rand(90, 270), rand(90, 270)], spd: SECA.spd.map(v => v * 60), locked: 0, hold: 0, shake: 0 }; for (const m of R) m.material = SECM.dark; tsfx('cock'); }
function secArmAbort(A) { if (!A || !A.on || A.locked >= 3) return; tsfx('ratchet', 10, .5); for (const m of A.rings) { m.material = SECM.dark; m.rotation.set(0, 0, 0); } SECA.cur = { B: A.B, on: false }; }
function secArmed(B) { if (!B.armed) cyScore('beacon_arm'); /* (1013) the score bus (08d) */ B.armed = true; if (!SECA.cur || SECA.cur.B === B) SECA.cur = null; netArmOut(B); /* ONLINE CO-OP: armed on every phone (11_net) */ tsfx('seal'); setTimeout(() => tsfx('cock'), 140); shake = Math.max(shake, .15); hiveToast('BEACON ARMED', ''); for (const m of B.segs) m.material = SECM.lit; if (typeof secPulse === 'function') secPulse(B); }
function secArmTick(dt) { const P = player; let near = null; for (const B of SEC.list) { if (!B.ready || B.armed) continue; const r = SECA.near[B.host.kind] || 4; if (Math.hypot(P.pos.x - B.c.x, P.pos.z - B.c.z) < r) { near = B; break; } }
  let A = SECA.cur; const el = secHud();
  if (A && A.on) { const d = Math.hypot(P.pos.x - A.B.c.x, P.pos.z - A.B.c.z); if (P.kd || P.down || d > SECA.leave) { secArmAbort(A); A = SECA.cur; } }
  if (!A && near) A = SECA.cur = { B: near, on: false }; if (A && !A.on && A.B !== near) { A = SECA.cur = near ? { B: near, on: false } : null; }
  const show = !!A && !selecting; if ((el.style.display !== 'none') !== show) el.style.display = show ? 'block' : 'none'; if (!show) return;
  if (keys.KeyE && !SECA.kE) secPress(); SECA.kE = !!keys.KeyE;
  SECA.svg.style.display = A.on && SECA.style === 'LOCKS' ? 'block' : 'none'; SECA.btn.textContent = !A.on ? 'ARM BEACON' : SECA.style === 'HOLD' ? 'HOLD' : 'LOCK';
  if (!A.on) return;
  if (SECA.style === 'HOLD') { if (SECA.down || keys.KeyE) { A.hold += dt; const k = Math.min(3, Math.floor(A.hold / SECA.hold * 3)); while (A.locked < k) { A.rings[A.locked].material = SECM.lit; A.locked++; tsfx('latch'); } if (A.hold >= SECA.hold) secArmed(A.B); } else if (A.hold > 0) secArmAbort(A); return; }
  A.shake = Math.max(0, A.shake - dt);
  for (let k = 0; k < 3; k++) { if (k < A.locked) { SECA.g[k].firstChild.setAttribute('stroke', '#ff4fc8'); SECA.g[k].setAttribute('transform', 'rotate(0)'); continue; } A.a[k] += A.spd[k] * dt; SECA.g[k].firstChild.setAttribute('stroke', k === A.locked ? '#ffd0f0' : '#5a3a52');
    SECA.g[k].setAttribute('transform', 'rotate(' + (A.a[k] + (k === A.locked ? Math.sin(A.shake * 60) * A.shake * 30 : 0)).toFixed(1) + ')'); A.rings[k].rotation.y = A.a[k] * Math.PI / 180; } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BEACON ARMING: ' + SECA.style; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SECA.style = SECA.style === 'LOCKS' ? 'HOLD' : 'LOCKS'; lb(); try { localStorage.setItem('santa.secarm', SECA.style); } catch (er) {} }); perfRow('ENEMIES', b);
  if (window.JAX && window.JAX.sec) Object.assign(window.JAX.sec, { SECA, arm: () => { const A = SECA.cur; if (A) secPress(); return A ? { on: A.on, locked: A.locked, a: A.a } : null; }, armFake: () => { const A = SECA.cur; if (A && A.on) { A.a[A.locked] = 0; secPress(); } return A ? A.locked : null; }, near: () => { const B = SEC.list[0]; if (B) { player.pos.set(B.c.x + 3, B.c.y, B.c.z + 3); player.vel.set(0, 0, 0); } return !!B; } }); }, 0);
BANNER.msg['BEACON ARMED'] = ['BEACON', 'ARMED'];
// ================================================================ STEP 3: THE PULSE (docs/BEACONS.md 2: "a magenta EMP SHOCKWAVE rolls out across the area (ground ring + a vertical
// wall of shimmer, fast then slowing, ~1.2 s). Every leftover bot in the area SHORTS OUT... The area REACTS: neon signs flicker and turn pink... a brief hit-stop +
// a camera shake, a deep bass whump under bright crackle (no glow balls; shaped moving light only)"). On ARMED (secArmed -> secPulse):
//  * the ground ring (03c ringFx, tinted pink) + a WALL of shimmer (an open cylinder, additive, its rim brighter) running out to the area's radius (fast, then
//    slowing: 1 - (1 - u)^3) + the 09e EMP crackle lines riding it, recoloured pink;
//  * every enemy the wall reaches SHORTS OUT: a burst of sparks on it, then the normal kill path (hurtGolem -> its own death: flyers fall, wasps drop);
//  * the AREA flips: the lit neon in the area (unlit bright materials on meshes inside it) flickers and turns pink (per-mesh: a pink twin of its material);
//  * a hit-stop, a camera shake, the 09e thoom + a deep whump under a bright crackle.
// Area radius: the farthest base + SECP.pad, x the perf BEACON PULSE STRENGTH. Perf: BEACON PULSE STRENGTH, BEACON NEON FLIP ON / OFF.
const SECP = { T: 1.25, pad: 14, k: 1, flip: true, wall: 7 };
try { const v = parseFloat(localStorage.getItem('santa.secpk')); if (v >= .3 && v <= 3) SECP.k = v; if (localStorage.getItem('santa.secflip') === '0') SECP.flip = false; } catch (e) {}
const SECPM = { wall: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .3, 1.1), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), pink: new THREE.Color(2.8, .55, 1.9) };
SECPM.wall.onBeforeCompile = sh => { sh.vertexShader = 'varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = position.y;'); sh.fragmentShader = 'varying float vH;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= (1.0 - vH) * (1.0 - vH) * (.35 + .65 * step(.96, 1.0 - vH));'); };
function secArea(B) { let r = 0; for (const b of B.bases) r = Math.max(r, Math.hypot(b.p.x - B.c.x, b.p.z - B.c.z)); return (r + SECP.pad) * SECP.k; }
function secPulse(B) { const c = B.c.clone().setY(B.c.y + .2), R = secArea(B), P = player;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, .5, 0), SECPM.wall); wall.position.copy(c); wall.frustumCulled = false; scene.add(wall);
  B.pulse = { t: 0, R, c, wall, hit: new Set() }; ringFx(c.clone(), { kind: 'shock', r: R, T: SECP.T, tint: [1, .35, .85] }); ringFx(c.clone().setY(c.y + 1.5), { kind: 'shock', r: R * .6, T: SECP.T * .8, tint: [1, .5, .9] });
  if (typeof empCrackle === 'function') { empCrackle(c.clone().setY(c.y + .6), R, true); const F = EMP.fx[EMP.fx.length - 1]; if (F) { F.L.material.color.setRGB(1, .35, .85); F.T = SECP.T; } }
  HST.t = Math.max(HST.t, .2); shake = Math.max(shake, .6); haptic(80); if (typeof empThoom === 'function') empThoom(true); sfxSet('crash', .6, .45, .5); setTimeout(() => { sfxSet('ping', .4, 1.5, 1.8); sfxSet('imp_metal', .3, 1.6, 1.9); }, 60);
  flash.color.setRGB(1, .3, .8); flash.position.copy(c).setY(c.y + 3); flash.intensity = 60;
  if (SECP.flip) secFlip(B, R); }
function secPulseTick(B, dt) { for (const f of B.flips || []) if (f.t < f.T) { f.t += dt; const on = f.t >= f.T || Math.floor(f.t * 14 + f.ph) % 2 === 0; f.m.material = on ? f.pink : f.orig; }
  const U = B.pulse; if (!U) return; U.t += dt; const u = Math.min(1, U.t / SECP.T), r = U.R * (1 - Math.pow(1 - u, 3));
  U.wall.scale.set(Math.max(.1, r), SECP.wall * (1 - .5 * u), Math.max(.1, r)); U.wall.material.opacity = .55 * (1 - u * u);
  for (const G of golems) { if (!G.alive || U.hit.has(G)) continue; const p = G.c || G.pos, d = Math.hypot(p.x - U.c.x, p.z - U.c.z); if (d > r) continue; U.hit.add(G);   /* the wall reached it: it SHORTS OUT */
    for (let q = 0; q < 10; q++) spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 5), rand(-3, 3)), rand(.25, .45), rand(.2, .4), 8 + (q % 4), q % 2 ? [2.8, .6, 1.9] : [2.4, 2.4, 2.8], { drag: 2.5 });
    const push = _secV.set(p.x - U.c.x, 0, p.z - U.c.z).normalize().multiplyScalar(4).clone(); push.y = 2; try { hurtGolem(G, 999, push, p.clone()); } catch (e) {} }
  if (EMP.fx.length && !EMP.sb && typeof empFxTick === 'function') empFxTick(dt);
  if (u >= 1) { scene.remove(U.wall); U.wall.geometry.dispose(); B.pulse = null; } }
// the AREA's lit neon: unlit, bright, small-ish meshes inside R flicker then turn pink (each its own pink twin; B.flips keeps the originals for a take-back)
function secFlip(B, R) { const out = B.flips = []; const c = B.c, s = new THREE.Sphere(), seen = new Map(); let n = 0;
  scene.traverse(o => { if (n >= 260 || !o.isMesh || !o.visible || o === B.rim || o.parent === B.g) return; const m = o.material; if (Array.isArray(m) || !m || !m.isMeshBasicMaterial || m.transparent || !m.color) return;
    const L = Math.max(m.color.r, m.color.g, m.color.b); if (L < 1.05) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (s.radius > 25 || Math.hypot(s.center.x - c.x, s.center.z - c.z) > R) return;
    let pk = seen.get(m); if (!pk) { pk = m.clone(); pk.color.copy(SECPM.pink).multiplyScalar(Math.min(1.2, L / 2.6)); seen.set(m, pk); }
    out.push({ m: o, orig: m, pink: pk, t: 0, T: rand(.35, 1.1) + Math.hypot(s.center.x - c.x, s.center.z - c.z) / R * SECP.T, ph: rand(0, 2) }); n++; }); }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = .3; inp.max = 3; inp.step = .1; inp.value = SECP.k; inp.style.flex = '1'; const l = () => t.textContent = 'BEACON PULSE STRENGTH ' + SECP.k; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { SECP.k = +inp.value; l(); try { localStorage.setItem('santa.secpk', SECP.k); } catch (er) {} }); r.append(t, inp); perfRow('ENEMIES', r);
  const b = document.createElement('button'), lb = () => b.textContent = 'BEACON NEON FLIP ' + (SECP.flip ? 'ON' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SECP.flip = !SECP.flip; lb(); try { localStorage.setItem('santa.secflip', SECP.flip ? '1' : '0'); } catch (er) {} }); perfRow('ENEMIES', b);
  if (window.JAX && window.JAX.sec) Object.assign(window.JAX.sec, { SECP, pulse: () => { const B = SEC.list[0]; if (B) { B.armed = true; secPulse(B); } return !!B; }, bots: () => { const B = SEC.list[0]; return B ? golems.filter(G => G.alive && Math.hypot((G.c || G.pos).x - B.c.x, (G.c || G.pos).z - B.c.z) < secArea(B)).length : -1; } }); }, 0);
// ================================================================ STEP 4: THE BEAM + THE DOME PATCH (docs/BEACONS.md 3: "the beacon fires a BEAM straight up; where it meets the sky
// it STITCHES hexagon panels into a dome over that area (panels flash in from the beam outward, then settle to a faint pink hex shimmer)... Under finished dome:
// bases can't respawn, bots can't spawn or fly in"). After the pulse:
//  * THE BEAM: a pink column shoots up out of the beacon to the dome's crown (SECD.beamT s), then stands, its core breathing.
//  * THE DOME: ONE mesh (a hemisphere over the area, radius = the pulse's), ONE shader: a hex grid laid on it (stereographic from the crown, so the cells stay
//    even), each cell STITCHES IN as the reveal front passes it (a white-hot flash -> pink, its rim brightest), the front running from the crown down to the
//    ground over SECD.stitchT s; then the faint shimmer (a slow wave over the cells). Unlit, additive, no glow balls.
//  * UNDER IT (secDomeAt): the hive spawns (every HIVE_KINDS spawn + the walker bases' door) are refused, generators never regrow, and a flyer / wasp
//    crossing into it is zapped on the panel (sparks) and shorts out.
// Perf ENEMIES: BEACON DOME ON / OFF, DOME KEEPS BOTS OUT ON / OFF.
const SECD = { on: true, keep: true, beamT: .7, stitchT: 2.4, delay: .9 };
try { if (localStorage.getItem('santa.secdome') === '0') SECD.on = false; if (localStorage.getItem('santa.seckeep') === '0') SECD.keep = false; } catch (e) {}
function secDomeAt(x, z) { if (!SECD.keep) return false; for (const B of SEC.list) if (B.dome && B.dome.done && Math.hypot(x - B.c.x, z - B.c.z) < B.dome.R) return true; return false; }
function secDomeMat() { const U = { uT: { value: 0 }, uRev: { value: 0 }, uSet: { value: 0 } }, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .25, .75), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN = normalize(position);');
    sh.fragmentShader = 'uniform float uT, uRev, uSet; varying vec3 vN;\nvec2 hexD(vec2 p){ vec2 r = vec2(1.0, 1.7320508); vec2 h = r * .5; vec2 a = mod(p, r) - h; vec2 b = mod(p - h, r) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 id = p - g; vec2 q = abs(g); float e = max(dot(q, normalize(vec2(1.0, 1.7320508))), q.x); return vec2(e, id.x * 13.1 + id.y * 7.7); }\n' +
      sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
 float z = acos(clamp(vN.y, -1.0, 1.0)) / 1.5708;                       /* 0 at the crown, 1 at the ground */
 vec2 st = vN.xz / (1.0 + vN.y) * 9.0; vec2 h = hexD(st); float edge = smoothstep(.40, .48, h.x), cell = 1.0 - smoothstep(.47, .5, h.x);
 float jit = fract(sin(h.y) * 43758.5); float front = uRev * 1.12 - z - jit * .08;          /* each cell stitches in as the front passes it */
 if (front < 0.0) discard;
 float flash = exp(-front * 14.0); float wave = .5 + .5 * sin(uT * 1.6 - z * 9.0 + jit * 6.28);
 float a = (edge * (.55 + .45 * wave) * .7 + cell * .05) * mix(1.0, .45, uSet) + flash * 1.2 * cell;
 gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .9, 1.0), clamp(flash, 0.0, 1.0)); gl_FragColor.a *= a * (1.0 - smoothstep(.92, 1.0, z) * .6);`); }; m.userData.U = U; return m; }
function secDomeStart(B) { if (!SECD.on || B.dome || B.rb) return; /* ROBUGS: no dome over the ring you hold (05p) */ const R = (B.pulse && B.pulse.R) || secArea(B), c = B.c;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 1, 12, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .55, 1.9), transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); beam.position.copy(c); beam.scale.y = .01; beam.frustumCulled = false; scene.add(beam);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 1, 8, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 3.2), toneMapped: false })); core.position.copy(c); core.scale.y = .01; core.frustumCulled = false; scene.add(core);
  const mat = secDomeMat(), dome = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.copy(c); dome.frustumCulled = false; dome.visible = false; dome.renderOrder = 8; scene.add(dome);
  B.dome = { R, t: 0, beam, core, mesh: dome, U: mat.userData.U, done: false }; sfxSet('whoosh', .6, .5, .6); if (typeof empThoom === 'function') setTimeout(() => empThoom(false), 120); }
function secDomeTick(B, dt) { if (!B.dome && B.armed && !B.pulse && SECD.on && (B.domeWait = (B.domeWait || 0) + dt) > SECD.delay) secDomeStart(B); const D = B.dome; if (!D) return; D.t += dt;
  const h = D.R, ub = Math.min(1, D.t / SECD.beamT); D.beam.scale.set(1 + .15 * Math.sin(D.t * 9), h * (1 - Math.pow(1 - ub, 3)), 1 + .15 * Math.sin(D.t * 9)); D.core.scale.y = D.beam.scale.y; D.beam.material.opacity = .45 + .3 * Math.sin(D.t * 5);
  if (ub >= 1 && !D.hitTop) { D.hitTop = true; D.mesh.visible = true; ringFx(B.c.clone().setY(B.c.y + h), { kind: 'shock', r: 6, T: .5, tint: [1, .4, .9] }); sfxSet('crash', .35, 1.2, 1.4); sfxSet('ping', .4, .7, .8); }
  if (D.hitTop) { D.U.uT.value += dt; const us = Math.min(1, (D.t - SECD.beamT) / SECD.stitchT); D.U.uRev.value = us; D.U.uSet.value = Math.max(0, Math.min(1, (D.t - SECD.beamT - SECD.stitchT) / 1.5));
    if (us > 0 && us < 1 && Math.random() < dt * 12) sfxSet('imp_metal', .12, 1.6, 2.0); /* the stitching ticks */ if (us >= 1 && !D.done) { D.done = true; hiveToast('DOME UP', 'NO BOTS GET IN'); } }
  if (D.done && SECD.keep) for (const G of golems) { if (!G.alive || !(G.wasp || G.flyer)) continue; const p = G.c || G.pos, d = Math.hypot(p.x - B.c.x, p.z - B.c.z), r3 = Math.hypot(d, Math.max(0, p.y - B.c.y));
    if (r3 < D.R + .5 && r3 > D.R - 4) { for (let q = 0; q < 8; q++) spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.25, .4), rand(.2, .35), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2.5 }); try { hurtGolem(G, 999, _secV.set(p.x - B.c.x, 0, p.z - B.c.z).normalize().multiplyScalar(5).clone(), p.clone()); } catch (e) {} } } }
for (const k in HIVE_KINDS) { const K = HIVE_KINDS[k], sp = K.spawn; if (typeof sp === 'function') K.spawn = function (x, y, z, ...a) { return secDomeAt(x, z) ? null : sp.call(this, x, y, z, ...a); }; } /* under a dome: no hive spawns */
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [n, k, key] of [['BEACON DOME', 'on', 'santa.secdome'], ['DOME KEEPS BOTS OUT', 'keep', 'santa.seckeep']]) { const b = document.createElement('button'), lb = () => b.textContent = n + ' ' + (SECD[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SECD[k] = !SECD[k]; lb(); try { localStorage.setItem(key, SECD[k] ? '1' : '0'); } catch (er) {} }); perfRow('ENEMIES', b); }
  if (window.JAX && window.JAX.sec) Object.assign(window.JAX.sec, { SECD, dome: () => { const B = SEC.list[0]; return B && B.dome ? { t: +B.dome.t.toFixed(2), done: B.dome.done, R: B.dome.R } : null; }, domeAt: (x, z) => secDomeAt(x, z) }); }, 0);
BANNER.msg['DOME UP'] = ['DOME', 'UP'];
// ================================================================ STEP 5: THE RADIO (docs/BEACONS.md 5: "a calm voice / callsign over a short radio crackle: 'Sector four secured.' After
// chaos, the calm line is the reward... short, few, never chatty"). secRadio(line): a CRACKLE in (band-passed noise + a squelch chirp), the line SPOKEN (the browser's
// speech voice, low + calm -- there is no recorded voice pack for it yet; BEACON RADIO VOICE OFF = crackle + caption only), a crackle out; on screen a small radio
// CARD (left, glass + a pink rim, no CSS filter): a blinking dot, the callsign, the line typed out, a little voice meter while it speaks. Lines queue, never overlap.
// Lines now: 'Sector <n> secured.' when the pulse has rolled out; 'Dome is up.' when the dome closes. Kept for later steps: under attack / breach.
const SECR = { voice: true, call: 'COMMAND', q: [], busy: false, n: 0, lines: { secured: n => 'Sector ' + n + ' secured.', dome: () => 'Dome is up.', attack: n => 'Beacon under attack, sector ' + n + '.', breach: n => 'Dome breach, sector ' + n + '.' } };
try { if (localStorage.getItem('santa.secvoice') === '0') SECR.voice = false; } catch (e) {}
const SECNUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
function secCrackle(d = .28, v = .12) { if (!AC) return; const t = AC.currentTime, n = Math.floor(AC.sampleRate * d), buf = AC.createBuffer(1, n, AC.sampleRate), a = buf.getChannelData(0);
  for (let i = 0; i < n; i++) { const e = Math.min(1, i / (n * .1)) * Math.min(1, (n - i) / (n * .3)); a[i] = (Math.random() * 2 - 1) * e * (Math.random() < .06 ? 1 : .35); }
  const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = .9; g.gain.value = v; src.connect(bp); bp.connect(g); g.connect(OUT()); src.start(t); }
function secCard() { if (SECR.el) return SECR.el; const el = SECR.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left) + 14px);top:38%;z-index:21;pointer-events:none;display:none;min-width:190px;max-width:62vw;padding:9px 13px 10px;border-radius:12px;background:rgba(18,10,26,.78);border:1px solid rgba(255,90,210,.75);box-shadow:0 0 12px rgba(255,58,176,.45);font:800 11px/1.25 system-ui,sans-serif;color:#ffd6f3;letter-spacing:.06em;opacity:0;transition:opacity .25s';
  el.innerHTML = '<div style="display:flex;align-items:center;gap:7px;font-size:9px;letter-spacing:.24em;color:#ff7ad8"><span class="d" style="width:7px;height:7px;border-radius:50%;background:#ff4fc8"></span><span class="c"></span><span class="m" style="display:flex;gap:2px;align-items:flex-end;height:10px;margin-left:auto"></span></div><div class="t" style="margin-top:5px;font-size:13px;color:#fff;letter-spacing:.04em"></div>';
  const m = el.querySelector('.m'); for (let i = 0; i < 5; i++) { const b = document.createElement('i'); b.style.cssText = 'display:block;width:3px;height:3px;background:#ff8ae0;border-radius:1px'; m.appendChild(b); } document.body.appendChild(el); return el; }
function secRadio(text) { SECR.q.push(text); if (!SECR.busy) secRadioNext(); }
function secRadioNext() { const text = SECR.q.shift(); if (!text) { SECR.busy = false; return; } SECR.busy = true; const el = secCard(); el.querySelector('.c').textContent = SECR.call; el.querySelector('.t').textContent = ''; el.style.display = 'block'; requestAnimationFrame(() => el.style.opacity = 1);
  secCrackle(.3, .14); if (typeof sfxBeep === 'function') sfxBeep(1500, .05); const t0 = performance.now(); let spoke = false, endT = t0 + 600 + text.length * 70;
  if (SECR.voice && 'speechSynthesis' in window) { try { const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices(), pick = vs.find(v => /en-(GB|US)/i.test(v.lang) && /male|daniel|george|google uk/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang));
      if (pick) u.voice = pick; u.rate = .95; u.pitch = .75; u.volume = .9; u.onstart = () => { spoke = true; }; u.onend = () => { endT = Math.max(performance.now() + 250, t0 + 900 + text.length * 60); }; /* the caption stays long enough to read, even if the voice is quick (or absent) */ setTimeout(() => speechSynthesis.speak(u), 260); endT = t0 + 900 + text.length * 85; } catch (e) {} }
  const step = () => { const now = performance.now(), k = Math.min(text.length, Math.floor((now - t0 - 260) / 38)); el.querySelector('.t').textContent = k > 0 ? text.slice(0, k) : ''; el.querySelector('.d').style.opacity = (Math.floor(now / 250) % 2) ? 1 : .35;
    const talking = now < endT - 200; el.querySelectorAll('.m i').forEach((b, i) => b.style.height = (talking ? 3 + Math.abs(Math.sin(now / 70 + i * 1.7)) * 7 : 3) + 'px');
    if (now < endT + 1600) { requestAnimationFrame(step); if (now > endT && !SECR.out) { SECR.out = true; secCrackle(.18, .1); if (typeof sfxBeep === 'function') sfxBeep(1100, .04); } }
    else { el.style.opacity = 0; SECR.out = false; setTimeout(() => { el.style.display = 'none'; secRadioNext(); }, 300); } }; requestAnimationFrame(step); }
function secRadioTick(B) { if (B.armed && !B.pulse && !B.saidSecured) { B.saidSecured = true; B.num = B.num || ++SECR.n; secRadio(SECR.lines.secured(SECNUM[B.num] || B.num)); }
  if (B.dome && B.dome.done && !B.saidDome) { B.saidDome = true; secRadio(SECR.lines.dome()); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BEACON RADIO VOICE ' + (SECR.voice ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SECR.voice = !SECR.voice; lb(); try { localStorage.setItem('santa.secvoice', SECR.voice ? '1' : '0'); } catch (er) {} }); perfRow('ENEMIES', b);
  if (window.JAX && window.JAX.sec) Object.assign(window.JAX.sec, { SECR, radio: t => secRadio(t || 'Sector four secured.') }); try { if ('speechSynthesis' in window) speechSynthesis.getVoices(); } catch (e) {} }, 0);
// ================================================================ STEP 6: THE SAFE ZONE (docs/BEACONS.md 4: "SAFE ZONE: ammo / grenade crates drop in by a small ship, the jetpack
// recharges, health tops up"). An ARMED beacon's ring (SECS.r m round it) is a safe zone:
//  * standing in it: health ticks back up (SECS.hp chunks / s) and the jetpack refills; a SAFE ZONE pill (pink) while she's in it.
//  * SUPPLY DROP: a little SHIP flies in from the edge of the area (a dart: hull, wings, two pink thruster cones -- shaped light), slows to a hover over the beacon's
//    pad, drops a supply CRATE on a short thruster fall, and flies off. Walk into the crate = a burst of loot rolls (ammo / grenades / power, the loot table's
//    'crate'). Once when the zone opens, then every SECS.every s while she's near (one crate at a time).
// Perf ENEMIES: BEACON SAFE ZONE ON / OFF, SUPPLY DROP EVERY (s).
const SECS = { on: true, r: 9, hp: 1.2, every: 50, rolls: 4 };
try { if (localStorage.getItem('santa.secsafe') === '0') SECS.on = false; const v = parseFloat(localStorage.getItem('santa.secdrop')); if (v >= 15 && v <= 180) SECS.every = v; } catch (e) {}
function secShip() { const g = new THREE.Group(), mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  mk(new THREE.ConeGeometry(.55, 2.6, 6).rotateX(Math.PI / 2), SECM.metal); mk(new THREE.BoxGeometry(3.2, .12, .9).translate(0, 0, -.35), SECM.trim); mk(new THREE.BoxGeometry(.12, .6, .7).translate(0, .35, -.9), SECM.trim);
  const fl = []; for (const sx of [-.9, .9]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.18, .24, .5, 8).rotateX(Math.PI / 2).translate(sx, 0, -1.1), SECM.metal); g.add(n); const f = new THREE.Mesh(new THREE.ConeGeometry(.17, 1.1, 8, 1, true).rotateX(-Math.PI / 2).translate(sx, 0, -1.9), SECM.dash); f.material = SECM.lit; g.add(f); fl.push(f); }
  const strip = new THREE.Mesh(new THREE.BoxGeometry(3.25, .03, .05).translate(0, .07, -.05), SECM.lit); g.add(strip); g.userData.fl = fl; scene.add(g); return g; }
function secDropStart(B) { const a = rand(0, 6.28), R = Math.max(30, (B.dome && B.dome.R) || 30) + 20, from = B.c.clone().add(new THREE.Vector3(Math.sin(a) * R, 24, Math.cos(a) * R)), at = B.c.clone().add(new THREE.Vector3(rand(-3, 3), 0, rand(3.5, 5.5)));
  at.y = hiveTop(at.x, at.z); B.drop = { st: 'in', t: 0, ship: secShip(), from, hover: at.clone().setY(at.y + 9), at, crate: null }; B.drop.ship.position.copy(from); sfxSet('whoosh', .45, .5, .6); }
function secDropTick(B, dt) { const D = B.drop, P = player; if (!D) return; D.t += dt; const s = D.ship;
  if (s) for (const f of s.userData.fl) f.scale.set(1, 1, .8 + .4 * Math.random());
  if (D.st === 'in') { const u = Math.min(1, D.t / 3.2), e = 1 - Math.pow(1 - u, 3); s.position.lerpVectors(D.from, D.hover, e); s.lookAt(D.hover.x, D.hover.y - 1, D.hover.z); if (u >= 1) { D.st = 'hover'; D.t = 0; } }
  else if (D.st === 'hover') { s.position.y = D.hover.y + Math.sin(D.t * 4) * .12; if (D.t > .6 && !D.crate) { D.crate = lootCrate(D.hover.x, D.hover.y - 1.4, D.hover.z); D.crate.scale.setScalar(.8); D.cv = 0; sfxSet('imp_metal', .4, .7, .8); tsfx && tsfx('latch'); } if (D.t > 1.4) { D.st = 'out'; D.t = 0; D.to = D.hover.clone().add(new THREE.Vector3(rand(-60, 60), 30, rand(-60, 60))); sfxSet('whoosh', .4, .6, .7); } }
  else if (D.st === 'out') { const u = Math.min(1, D.t / 3); s.position.lerpVectors(D.hover, D.to, u * u); s.lookAt(D.to); if (u >= 1) { scene.remove(s); D.ship = null; D.st = 'done'; } }
  if (D.crate && !D.landed) { D.cv = (D.cv || 0) + dt * 9; D.crate.position.y = Math.max(D.at.y + .45 * .8, D.crate.position.y - D.cv * dt * 2.2); if (Math.random() < .5) puff(D.crate.position.clone().setY(D.crate.position.y - .5), new THREE.Vector3(rand(-.4, .4), -2, rand(-.4, .4)), .25, .1, .4, 0xffd0f0, 0xff3ab0, true, .6, 1);
    if (D.crate.position.y <= D.at.y + .37) { D.landed = true; sfxThud(); shake = Math.max(shake, .08); for (let q = 0; q < 8; q++) puff(D.at.clone().setY(D.at.y + .1), new THREE.Vector3(rand(-2, 2), rand(.3, 1), rand(-2, 2)), rand(.3, .5), .2, .6, 0xcfc4b8, 0x6a6058, false, .6, 2); } }
  if (D.crate && D.landed && P.pos.distanceTo(D.crate.position) < 1.6) { const p = D.crate.position.clone().setY(D.crate.position.y + .5); scene.remove(D.crate); D.crate = null; for (let q = 0; q < SECS.rolls; q++) setTimeout(() => lootRoll(p.clone(), 'crate'), q * 140); if (!sfxSet('powerup', .55, 1.05, 1.1)) sfxPickup(); hiveToast('SUPPLY DROP', ''); }
  if (D.st === 'done' && !D.crate) B.drop = null; }
function secSafeTick(B, dt) { if (!SECS.on || !B.armed || B.pulse) return false; const P = player, inR = Math.hypot(P.pos.x - B.c.x, P.pos.z - B.c.z) < SECS.r && Math.abs(P.pos.y - B.c.y) < 6;
  if (inR && !P.down) { const hp = P.hp ?? HP.max; if (hp < HP.max) { B.hpAcc = (B.hpAcc || 0) + dt * SECS.hp; if (B.hpAcc >= 1) { B.hpAcc -= 1; P.hp = Math.min(HP.max, hp + 1); try { hpDraw(); } catch (e) {} } } JET.fuel = Math.min(JET.max, JET.fuel + dt * 2); }
  const near = Math.hypot(P.pos.x - B.c.x, P.pos.z - B.c.z) < 60; if (near && !B.drop && (B.dropT = (B.dropT ?? 4) - dt) <= 0) { B.dropT = SECS.every; secDropStart(B); } secDropTick(B, dt); return inR; }
function secSafePill(show) { let el = SECS.el; if (!el) { if (!show) return; el = SECS.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 92px);transform:translateX(-50%);z-index:20;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(40,8,32,.7);border:1px solid #ff5ad2;color:#ffd6f3;font:900 10px system-ui,sans-serif;letter-spacing:.24em'; el.textContent = 'SAFE ZONE'; document.body.appendChild(el); }
  el.style.display = show && !selecting && !(typeof RBG !== 'undefined' && RBG.on) ? 'block' : 'none'; } /* ROBUGS' pill has this slot during a run (05p) */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BEACON SAFE ZONE ' + (SECS.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SECS.on = !SECS.on; lb(); try { localStorage.setItem('santa.secsafe', SECS.on ? '1' : '0'); } catch (er) {} }); perfRow('ENEMIES', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
  inp.type = 'range'; inp.min = 15; inp.max = 180; inp.step = 5; inp.value = SECS.every; inp.style.flex = '1'; const l = () => t.textContent = 'SUPPLY DROP EVERY ' + SECS.every + ' s'; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', () => { SECS.every = +inp.value; l(); try { localStorage.setItem('santa.secdrop', SECS.every); } catch (er) {} }); r.append(t, inp); perfRow('ENEMIES', r);
  if (window.JAX && window.JAX.sec) Object.assign(window.JAX.sec, { SECS, drop: () => { const B = SEC.list[0]; if (B && !B.drop) secDropStart(B); return B && B.drop ? B.drop.st : null; }, dropInfo: () => { const B = SEC.list[0], D = B && B.drop; return D ? { st: D.st, crate: !!D.crate, landed: !!D.landed, ship: D.ship ? D.ship.position.toArray().map(v => +v.toFixed(1)) : null } : null; }, hp: v => { if (v != null) { player.hp = v; JET.fuel = 0; } return [player.hp, HP.max, +JET.fuel.toFixed(2)]; } }); }, 0);
BANNER.msg['SUPPLY DROP'] = ['SUPPLY', 'DROP'];

// ================================================================ STEP 7: INTO THE WORLD (Colin: the host is the sector's CENTRAL MACHINE; only the sector's OWN bases count -- its
// pipe base + its generators; the finished dome blocks EVERYTHING; the minimap fills pink). Every pipe-base sector the generator makes (05d hiveChunk -> hiveBuild)
// gets its beacon (secHost, from hiveBuild): segments = its generators, their own CONDUITS go pink as they die (no extra lines), READY once every generator is
// down AND the machine's crystal is taken. ARMED is remembered with the sector (HIVE.mem: M.armed) -- when its chunk loads again the beacon comes back armed, its
// dome up, quietly (no pulse, no radio). Unloads with its chunk (secUnhost). THE DOME blocks everything: an enemy that spawns inside it is dropped quietly, one that
// crosses into it is zapped on the panel. MINIMAP: each armed beacon's dome area is filled pink (11b mapDraw -> secMapFill), a READY one ringed. GOGGLES: a READY
// beacon's segment ring shows as an objective in the x-ray.
function secHost(S) { if (!S || S.secB || !S.hubs.length || S.D.style || S.D.id === 'secsb') return; const B = secMake({ kind: 'machine', S }, S.hubs.map(H => ({ p: H.b0, alive: () => H.alive, H })), { cond: false }); S.secB = B; B.S = S;
  if (S.M.armed) { B.bases.forEach((b, i) => secLightQuiet(B, i)); B.ready = B.armed = true; B.saidSecured = B.saidDome = true; B.rim.visible = true; B.mounted = false; secDomeStart(B); if (B.dome) { B.dome.t = 99; B.dome.hitTop = true; B.dome.mesh.visible = true; B.dome.done = true; B.dome.U.uRev.value = 1; B.dome.U.uSet.value = 1; B.dome.beam.scale.y = B.dome.R; B.dome.core.scale.y = B.dome.R; } } }
function secLightQuiet(B, i) { B.lit[i] = true; B.segs[i].material = SECM.lit; const H = B.bases[i].H; if (H) conduitLight(H, SECM.lit); }
function secUnhost(S) { const B = S && S.secB; if (!B) return; const i = SEC.list.indexOf(B); if (i >= 0) SEC.list.splice(i, 1); scene.remove(B.g); for (const c of [B.col, B.colB]) { if (!c) continue; const j = STATIC.indexOf(c); if (j >= 0) STATIC.splice(j, 1); }
  if (B.dome) { for (const m of [B.dome.beam, B.dome.core, B.dome.mesh]) { scene.remove(m); m.geometry.dispose(); } } if (B.hum) try { B.hum.stop(); } catch (e) {} if (B.drop) { if (B.drop.ship) scene.remove(B.drop.ship); if (B.drop.crate) scene.remove(B.drop.crate); } S.secB = null; }
// the DOME blocks everything: a fresh spawn inside is dropped quietly; anything else crossing in is zapped (secDomeTick already zaps flyers / wasps at the panel)
function secDomeKeep(B, dt) { const D = B.dome; if (!D || !D.done || !SECD.keep) return; for (const G of golems.slice()) { if (!G.alive || G.centi || G.robot) continue; const p = G.c || G.pos, d = Math.hypot(p.x - B.c.x, p.z - B.c.z); if (d >= D.R) { G._secIn = false; continue; }
    if (G._secSeen === undefined) { G._secSeen = 1; if (d < D.R - 3) { try { removeGolem(G); } catch (e) {} continue; } } /* spawned inside: gone, quietly */
    if (!G._secIn) { G._secIn = true; for (let q = 0; q < 8; q++) spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.25, .4), rand(.2, .35), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2.5 }); try { hurtGolem(G, 999, _secV.set(p.x - B.c.x, 0, p.z - B.c.z).normalize().multiplyScalar(5).clone(), p.clone()); } catch (e) {} } }
  for (const G of golems) if (G._secSeen === undefined) G._secSeen = 1; }
function secMapFill(g) { for (const B of SEC.list) { if (B.dome && B.dome.done) { g.beginPath(); g.arc(B.c.x, B.c.z, B.dome.R, 0, 6.2832); g.fillStyle = 'rgba(255,79,200,.2)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,110,215,.75)'; g.stroke(); }
    else if (B.ready) { g.beginPath(); g.arc(B.c.x, B.c.z, 5, 0, 6.2832); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,110,215,.95)'; g.stroke(); } } }
setTimeout(() => { if (window.JAX && window.JAX.sec) { const W = () => SEC.list.find(B => B.S); Object.assign(window.JAX.sec, {
  w: () => { const B = W(); return B ? { lit: B.lit, ready: B.ready, armed: !!B.armed, bst: B.S.bst, taken: !!B.S.M.taken, mem: !!B.S.M.armed, dome: B.dome ? { done: B.dome.done, R: B.dome.R } : null, c: B.c.toArray() } : null; },
  wkill: () => { const B = W(); if (B) for (const H of B.S.hubs) if (H.alive) hiveHurt(H, 999, H.c.clone()); return !!B; }, wcore: () => { const B = W(); if (B && B.S.B.alive) { if (B.S.bst !== 'exposed') { B.S.bst = 'exposed'; B.S.coreHp = 1; } hubDie(B.S.B); } return B && B.S.bst; },
  wtake: () => { const B = W(); if (B && B.S.bst === 'open' && !B.S.M.taken) crystalTake(B.S); return B && !!B.S.M.taken; }, warm: () => { const B = W(); if (B && B.ready && !B.armed) secArmed(B); return B && !!B.armed; },
  wreload: () => { const B = W(); if (!B) return null; const S = B.S; secUnhost(S); secHost(S); const B2 = S.secB; return B2 ? { armed: !!B2.armed, dome: !!(B2.dome && B2.dome.done) } : null; },
  wnear: () => { const B = W(); if (B) { player.pos.set(B.c.x + 4, B.c.y, B.c.z + 8); player.vel.set(0, 0, 0); } return !!B; } }); } }, 0);
