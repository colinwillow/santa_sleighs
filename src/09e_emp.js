// ================================================================ THE EMP PULSE + ENEMY HOMING ROCKETS (sandbox ?sb=emp, "EMP vs MISSILES").
// His: "There's a really satisfying noise when you launch the heat-seeking rockets, the beep-beep, like in movies when a missile is targeting a plane and
// the missile-warning system tells them to release countermeasures. I like the idea of CERTAIN ENEMIES shooting rockets at you that are MODERATELY
// heat-seeking, and when one is getting close it makes a SIMILAR noise ... so you know right when to set off an EMP PULSE that explodes the missiles if
// you do it at the right time. Or an outward burst attack, so it works for multiple things." Sandbox first (his rule: new pieces in isolation, then the game).
//  * THE TURRET (MTUR): a squat launcher that turns to face her and lofts a missile when the RAMP (below) says, within MTUR.range. Not shootable yet.
//  * THE MISSILE (MSL): pops up out of the tube, speeds to MSL.v, steers at her chest at most MSL.turn rad/s (a sidestep / sprint close in shakes it:
//    at 12 m/s and 1.2 rad/s it can't follow a 6.8 m/s strafe inside ~5.7 m); once she is more than MSL.lose rad off its nose it LOSES the lock and
//    flies straight. A smoke trail. Within MSL.prox of her chest it goes off (2 hp + a shove); walls stop it; after MSL.life it burns out.
//  * THE WARNING (MWARN): a synth lock tone, NOT the seekers' sample: a two-pitch square warble (hi-lo, like a jet's RWR) whose gap shrinks with the
//    nearest missile's distance (beep ... beep . beep-beep) and turns into one steady high tone (beeeep) inside the PERFECT window = "now".
//    The HUD: a glass chevron at the screen edge pointing at each incoming missile (amber far, red close, white-cyan in the window), its metres under it;
//    on screen, a bracket on the missile itself.
//  * THE EMP (EMP): an outward burst from her: a shock ring (03c ringFx) + crackle lines riding it (line segments, no glow balls). Every missile inside
//    EMP.R goes off harmlessly; one inside EMP.perfect = a PERFECT: a bigger burst, a slow-mo beat (EMP.beat -- a scripted beat, so the hit-stop governor
//    lets it through), POWER, and the cooldown refunds to EMP.perfCd. Too early (outside EMP.R) it misses. Cooldown EMP.cd. It also staggers / shoves
//    the small enemies inside EMP.R (golems, mechs, wasps, flyers -- never the big robot).
//  * THE TRIGGER: see THE BUTTON below (868).
// Perf EMP: the button, missile speed, turn rate, perfect window, EMP radius, cooldown, turret fire rate. Debug: JAX.emp = { EMP, MSL, MTUR, missiles, fire, launch }.
// (868, his first play: "you jack in and there's just rockets hitting you from every direction"; the warble was "a clown car horn going off repeatedly"; the
// button "just makes her jump" -- the EMP pill was not a button, the tap fell through to the jump pad; and the move, his picture: Eleven / Neo / a telekinetic)
//  * THE RAMP (RAMP): RAMP.grace s of calm, then ONE turret at a time fires (round-robin) every RAMP.gap0 s, tightening to RAMP.gap1 over RAMP.T s; at most
//    RAMP.cap0 missiles in the air, growing to RAMP.capMax. The turrets stand in a ~70 deg arc IN FRONT of where she starts: one readable direction.
//  * THE WARNING: the grenade COOK tick (the recorded beep, 06 sfxBeep) as a countdown -- faster AND higher as the nearest missile closes (880 -> 1450 Hz,
//    .6 s -> .07 s), then SOLID (the beep looped) inside the perfect window. One stream: only the nearest missile ever drives it.
//  * THE BUTTON: a round glass EMP button next to the grenade button (its rim = the cooldown). Perf EMP TOUCH: BUTTON (default) / GRENADE DOUBLE-TAP /
//    LEFT TAP; EMP PAD: X WHEN A MISSILE IS NEAR (default; otherwise X is the pickup / interact hold, build 902) / X ALWAYS / OFF; key X always.
//  * THE MOVE (EMPMV, procedural on the rig, no clip): GATHER (EMPMV.gather s) -- arms pulled in to the chest, a slight crouch, head down, cyan arcs
//    crackling between her hands and over her arms; every missile inside EMP.R is CAUGHT (frozen in the air, trembling, a line to her hands) -- the
//    perfect check is made at the catch. Then the THRUST -- arms flung out wide, chest open, head up -- and the PULSE: a flat shock ring + an upright
//    one facing the camera (a sphere read), crackle lines riding it, a screen-space ripple; each caught missile bursts as the ring reaches it.
const EMP = { sb: /[?&]sb=emp\b/.test(location.search), R: 5.5, perfect: 3.5, cd: 4, perfCd: 1, beat: .25, t: 0, dbl: .3, touch: 'BUTTON', touches: ['BUTTON', 'GREN 2TAP', 'LEFT TAP'],
  pad: 'X NEAR', pads: ['X NEAR', 'X ALWAYS', 'OFF'], padNear: 15, pend: null, lastTap: 0, padPrev: false, fx: [], ph: null, pt: 0, caught: [] };
const EMPMV = { gather: .35, flare: .08, hold: .3, out: .35, k: 0 };
const MSL = { v: 12, v0: 6, acc: 9, turn: 1.2, lose: 1.75, prox: 1.1, life: 8, dmg: 2, push: 8 };
const MTUR = { range: 45, n: 3, d: [20, 30], arc: .6, built: false, list: [], next: 0, i: 0, clock: 0 };
const RAMP = { grace: 4, gap0: 3.5, gap1: 1.6, T: 45, cap0: 2, capMax: 4 };
const missiles = [];
try { const s = JSON.parse(localStorage.getItem('santa.emp2') || '{}'); for (const k of ['R', 'perfect', 'cd']) if (s[k] > 0) EMP[k] = s[k]; if (EMP.touches.includes(s.touch)) EMP.touch = s.touch; if (EMP.pads.includes(s.pad)) EMP.pad = s.pad;
  for (const k of ['v', 'turn']) if (s['m' + k] > 0) MSL[k] = s['m' + k]; for (const k of ['grace', 'gap0', 'gap1', 'T', 'cap0', 'capMax']) if (s['r' + k] >= 0 && s['r' + k] != null) RAMP[k] = s['r' + k]; } catch (e) {}
function empSave() { const o = { R: EMP.R, perfect: EMP.perfect, cd: EMP.cd, touch: EMP.touch, pad: EMP.pad, mv: MSL.v, mturn: MSL.turn }; for (const k in RAMP) o['r' + k] = RAMP[k]; try { localStorage.setItem('santa.emp2', JSON.stringify(o)); } catch (e) {} }
const rampNow = () => { const u = clamp((MTUR.clock - RAMP.grace) / Math.max(1, RAMP.T), 0, 1); return { u, gap: RAMP.gap0 + (RAMP.gap1 - RAMP.gap0) * u, cap: Math.round(RAMP.cap0 + (RAMP.capMax - RAMP.cap0) * u) }; };
const _ev = new THREE.Vector3(), _ew = new THREE.Vector3(), _ec = new THREE.Vector3();
function empChest(o = _ec) { const P = player; return o.set(P.pos.x, P.pos.y + 1, P.pos.z); }

// ---- the meshes
const mslGeo = new THREE.CylinderGeometry(.08, .1, .7, 8); mslGeo.rotateX(Math.PI / 2);
const mslNose = new THREE.ConeGeometry(.08, .25, 8); mslNose.rotateX(Math.PI / 2); mslNose.translate(0, 0, .47);
const mslFin = new THREE.BoxGeometry(.42, .02, .14); mslFin.translate(0, 0, -.28);
const mslMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: .5, metalness: .3 }), mslRed = new THREE.MeshStandardMaterial({ color: 0xd8321c, roughness: .5, emissive: 0x401006 });
const mslTail = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false });
function mslMesh() { const g = new THREE.Group(); g.add(new THREE.Mesh(mslGeo, mslMat), new THREE.Mesh(mslNose, mslRed));
  const f1 = new THREE.Mesh(mslFin, mslRed), f2 = f1.clone(); f2.rotation.z = Math.PI / 2; g.add(f1, f2);
  const t = new THREE.Mesh(new THREE.CircleGeometry(.08, 8), mslTail); t.position.z = -.36; t.rotation.y = Math.PI; g.add(t); return g; }
function turretMesh() { const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: .7, metalness: .4 }), lit = new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.75, .95, .6, 10), dark); base.position.y = .3; g.add(base);
  const head = new THREE.Group(); head.position.y = .9; g.add(head);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(1, .55, .9), dark); head.add(hb);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x5a5f66, roughness: .5, metalness: .6 })); tube.rotation.x = Math.PI / 2 - .5; tube.position.set(0, .3, .15); head.add(tube);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.02, .08, .92), lit); strip.position.y = .1; head.add(strip);
  g.userData = { head, tube, lit }; return g; }

// ---- the sandbox: turrets round her (open street spots she can see), a few golems to shove
function empSpotOK(x, z, c) { const gy = groundUnder(x, z, 60); if (gy > 1) return false;
  for (let y = 1; y < 4; y += 1.5) if (solidAt(_ev.set(x, y, z))) return false;
  const n = 16; for (let i = 1; i < n; i++) { const u = i / n; if (solidAt(_ev.set(c.x + (x - c.x) * u, 1.6, c.z + (z - c.z) * u))) return false; } return true; }
function empBuild() { MTUR.built = true; MTUR.clock = 0; MTUR.next = RAMP.grace; const P = player, c = P.pos.clone();
  for (let k = 0, tries = 0; k < MTUR.n && tries < 600; tries++) { const wide = 1 + Math.floor(tries / 60) * .35, a = P.yaw + (Math.random() - .5) * 2 * MTUR.arc * wide, d = MTUR.d[0] - 6 + Math.random() * (MTUR.d[1] - MTUR.d[0] + 10); /* a front arc, widened step by step until 3 open street spots are found (all still on her side) */
    const x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (!empSpotOK(x, z, c)) continue;
    if (MTUR.list.some(T => Math.hypot(T.x - x, T.z - z) < 7)) continue;
    const m = turretMesh(); m.position.set(x, groundUnder(x, z, 60), z); scene.add(m); MTUR.list.push({ m, x, z, flash: 0 }); k++; }
  empGolems(); try { lootToast('EMP vs MISSILES: TAP EMP WHEN THE TICK GOES SOLID', 0x8ff4ff); } catch (e) {} }
function empGolems() { const P = player; for (let i = 0, tries = 0; i < 4 && tries < 60; tries++) { const a = Math.random() * 6.283, d = 4 + Math.random() * 4, x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d;
    if (groundUnder(x, z, 60) > 1 || solidAt(_ev.set(x, 1, z))) continue; try { addGolem(x, z); i++; } catch (e) { return; } } }

// ---- the missiles
function mslLaunch(from, dir) { const m = mslMesh(); m.position.copy(from); m.lookAt(_ev.copy(from).add(dir)); scene.add(m);
  const M = { m, v: dir.clone().normalize().multiplyScalar(MSL.v0), age: 0, lost: false, d: 99 }; missiles.push(M);
  for (let i = 0; i < 6; i++) puff(from.clone(), dir.clone().multiplyScalar(-rand(1, 3)).add(new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1))), rand(.5, .9), .25, .9, facH(0xbdb6aa), facH(0x6f6a64), false, .6, 2.5, .8);
  try { sfxSet('whoosh', .35, .8, .9); } catch (e) {} return M; }
function mslBoom(M, i, why) { const p = M.m.position.clone(); scene.remove(M.m); missiles.splice(i, 1);
  if (why === 'out') { for (let k = 0; k < 5; k++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1)), rand(.4, .7), .2, .6, facH(0x9a958e), facH(0x5a5650), false, .6, 2); return p; }
  if (why === 'emp' || why === 'perfect') { const big = why === 'perfect', R = big ? 2.2 : 1.5; /* an EMP kill = an AIR BURST: the fire + sparks + sound, but no blast push (explode() would shove her from 3 m) */
    for (let k = 0; k < 14; k++) puff(p, new THREE.Vector3(rand(-1, 1), rand(-.3, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 5)), rand(.3, .55), .4 * R, R * 1.2, facH(0xffe9a0), facH(0xff4a10), true, 1, 3.5);
    for (let k = 0; k < 8; k++) puff(p, new THREE.Vector3(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(1, 3)), rand(1, 1.8), R * .4, R * 1.4, facH(0x5a5048), facH(0x2c2a28), false, .7, 1.6, 1);
    for (let k = 0; k < 14; k++) puff(p, new THREE.Vector3(rand(-1, 1), rand(.2, 1.5), rand(-1, 1)).multiplyScalar(rand(8, 14)), rand(.25, .45), .16, .05, facH(big ? 0xd8ffff : 0xffffd0), facH(big ? 0x40c8ff : 0xff8020), true, 1, 1.5, -12);
    ringFx(p.clone(), { kind: 'impact', r: R }); try { if (!gsyn('gs_boom', big ? .7 : .55, .95, 1.08)) sfxSet('boom', big ? .7 : .55, .95, 1.1); } catch (e) {} return p; }
  explode(p, 1.6, .7, 1, false); return p; }
function mslTick(dt) { const P = player, c = empChest(_ew);
  for (let i = missiles.length - 1; i >= 0; i--) { const M = missiles[i], p = M.m.position; M.age += dt;
    if (M.held) { /* CAUGHT by the gather: frozen, trembling, until the ring reaches it */ M.held.t += dt; p.copy(M.held.p).add(_ev.set(rand(-.04, .04), rand(-.04, .04), rand(-.04, .04)));
      if (M.held.burst >= 0 && M.held.t >= M.held.burst) mslBoom(M, i, M.held.pf ? 'perfect' : 'emp'); continue; }
    const sp = Math.min(MSL.v, M.v.length() + MSL.acc * dt), dir = _ev.copy(M.v).normalize();
    if (!M.lost && M.age > .25 && !P.down) { const want = c.clone().sub(p).normalize(), ang = Math.acos(clamp(dir.dot(want), -1, 1));
      if (ang > MSL.lose && M.age > .8) M.lost = true; /* she got past its nose: it flies on straight */
      else if (ang > 1e-4) { const ax = new THREE.Vector3().crossVectors(dir, want); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); dir.applyAxisAngle(ax.normalize(), Math.min(ang, MSL.turn * dt)); } }
    M.v.copy(dir).multiplyScalar(sp); M.m.lookAt(_ec.copy(p).add(dir));
    const dist = sp * dt, n = Math.max(1, Math.ceil(dist / .2)); let hit = false;
    for (let s = 0; s < n && !hit; s++) { p.addScaledVector(M.v, dt / n); if (solidAt(p)) { p.addScaledVector(M.v, -dt / n); hit = 'wall'; } else if (p.distanceTo(c) < MSL.prox && !P.down) hit = 'her'; }
    M.d = p.distanceTo(c);
    if (EMP.ph === 'gather' && M.d <= EMP.R && !hit) { empCatch(M); continue; } /* flew into the gather: caught too */
    if (Math.random() < .9) puff(p.clone().addScaledVector(dir, -.4), new THREE.Vector3(rand(-.3, .3), rand(0, .4), rand(-.3, .3)), rand(.6, 1.1), .12, .55, facH(0xd8d2c8), facH(0x7a756e), false, .55, 1.5, .6);
    puff(p.clone().addScaledVector(dir, -.38), new THREE.Vector3(), .05, .18, .08, facH(0xfff0a0), facH(0xff6010), true);
    if (hit === 'her') { mslBoom(M, i, 'her'); if (!P.kd) { const k = M.v.clone().setY(0).normalize(); P.vel.x += k.x * MSL.push; P.vel.z += k.z * MSL.push; P.vel.y = Math.max(P.vel.y, 5); P.grounded = false; P.blastT = .35; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, MSL.dmg); shake = Math.max(shake, .35); } }
    else if (hit) mslBoom(M, i, 'wall'); else if (M.age > MSL.life) mslBoom(M, i, 'out'); } }
/* THE RAMP: one turret at a time, round-robin; the next one shows its tell .6 s ahead; nothing fires while the cap is full */
function turTick(dt) { const P = player; MTUR.clock += dt; const R = rampNow(), L = MTUR.list; if (!L.length) return;
  for (const T of L) { const H = T.m.userData.head, want = Math.atan2(P.pos.x - T.x, P.pos.z - T.z); let dy = want - H.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); H.rotation.y += dy * (1 - Math.exp(-4 * dt));
    T.flash = Math.max(0, T.flash - dt); T.m.userData.lit.color.setRGB(1, .19 + 2 * T.flash, .12 + 2 * T.flash); }
  if (P.down || selecting) return; const T = L[MTUR.i % L.length], inFlight = missiles.filter(M => !M.held).length;
  if (Math.hypot(P.pos.x - T.x, P.pos.z - T.z) > MTUR.range) { MTUR.i++; return; }
  const was = MTUR.next; MTUR.next -= dt; if (inFlight >= R.cap) { MTUR.next = Math.max(MTUR.next, .7); return; }
  if (MTUR.next < .6 && was >= .6) { T.flash = .6; try { sfxBeep(520, .2); } catch (e) {} } /* the tell */
  if (MTUR.next <= 0) { MTUR.next = R.gap; MTUR.i++; const H = T.m.userData.head, f = Math.sin(H.rotation.y), g = Math.cos(H.rotation.y);
    mslLaunch(new THREE.Vector3(T.x + f * .5, T.m.position.y + 1.6, T.z + g * .5), new THREE.Vector3(f, 1.1, g)); } }

// ---- the warning: the COOK tick as a countdown (one stream), + the HUD
const MWARN = { next: 0, loop: null, f: [880, 1450], solidF: 1650, vol: .5, near: [3, 38], gap: [.07, .6] };
function mwSolid(on) { if (!AC) return; const L = MWARN.loop;
  if (on && !L) { const buf = sndGet(SNDS.beep[0]); if (!buf) return; const g = AC.createGain(), s = AC.createBufferSource(); g.gain.value = MWARN.vol * 4 * .8; g.connect(OUT());
    s.buffer = buf; s.loop = true; s.loopStart = 0; s.loopEnd = Math.min(buf.duration, .06); s.playbackRate.value = clamp(MWARN.solidF / 900, .35, 2.2); s.connect(g); s.start(); MWARN.loop = { s, g }; }
  else if (!on && L) { const t = AC.currentTime; L.g.gain.setTargetAtTime(0, t, .01); L.s.stop(t + .06); MWARN.loop = null; } }
const mwHud = document.createElement('div'); mwHud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;display:none'; document.body.appendChild(mwHud);
const mwArrows = Array.from({ length: 4 }, () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;display:none;will-change:transform';
  d.innerHTML = '<div style="position:absolute;inset:0;border-radius:50%;background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.5)"></div><svg viewBox="0 0 44 44" width="44" height="44" style="position:absolute;inset:0"><path d="M14 13 L32 22 L14 31 L19 22 Z" fill="#ffb02e" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg><b style="position:absolute;left:50%;top:46px;transform:translateX(-50%);font:800 11px/1 system-ui;color:#fff;white-space:nowrap"></b>';
  mwHud.appendChild(d); return d; });
const mwMarks = Array.from({ length: 4 }, () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;display:none;border:2px solid #ffb02e;border-radius:4px;transform:rotate(45deg)'; mwHud.appendChild(d); return d; });
/* THE EMP BUTTON: round glass, beside the grenade button; the rim fills as the cooldown runs out */
const empBtn = document.createElement('div'); empBtn.id = 'empbtn';
empBtn.style.cssText = 'position:fixed;width:56px;height:56px;border-radius:28px;display:none;align-items:center;justify-content:center;z-index:7;touch-action:none;font:900 13px/1 system-ui;letter-spacing:1px;color:#fff;border:1.5px solid rgba(255,255,255,.55)';
empBtn.innerHTML = '<span style="position:relative">EMP</span>'; document.body.appendChild(empBtn); let empBk = '';
empBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); empFire(); });
for (const ev of ['pointerup', 'pointermove', 'pointercancel']) empBtn.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); });
const _mwp = new THREE.Vector3();
function empBtnTick() { const show = EMP.sb && !selecting, want = show ? 'flex' : 'none'; if (empBtn.style.display !== want) empBtn.style.display = want; if (!show) return;
  const r = bombBtn.getBoundingClientRect(), key = Math.round(r.left) + ':' + Math.round(r.top) + ':' + innerWidth;
  if (key !== empBk && r.width > 0) { empBk = key; empBtn.style.left = Math.round(r.left - 66) + 'px'; empBtn.style.top = Math.round(r.top + r.height / 2 - 28) + 'px'; }
  const k = EMP.t > 0 ? clamp(1 - EMP.t / EMP.cd, 0, 1) : 1, q = Math.round(k * 50) / 50, bg = q >= 1 ? 'rgba(60,210,255,.5)' : `conic-gradient(rgba(140,240,255,.75) ${q * 360}deg, rgba(255,255,255,.12) 0)`;
  if (empBtn.dataset.bg !== bg) { empBtn.dataset.bg = bg; empBtn.style.background = bg; } }
function mwTick(dt) { const show = EMP.sb && !selecting; if ((mwHud.style.display !== 'none') !== show) mwHud.style.display = show ? '' : 'none'; empBtnTick(); if (!show) { mwSolid(false); return; }
  const live = missiles.filter(M => !M.lost && !M.held).sort((a, b) => a.d - b.d), W = innerWidth, H = innerHeight;
  for (let i = 0; i < 4; i++) { const A = mwArrows[i], Mk = mwMarks[i], M = live[i]; if (!M) { A.style.display = Mk.style.display = 'none'; continue; }
    const col = M.d <= EMP.perfect + .4 ? '#c8fbff' : M.d < 12 ? '#ff3a2a' : '#ffb02e';
    _mwp.copy(M.m.position).project(camera); let sx = _mwp.x, sy = -_mwp.y; const behind = _mwp.z > 1; if (behind) { sx = -sx; sy = -sy; }
    if (!behind && Math.abs(sx) < .92 && Math.abs(sy) < .92) { A.style.display = 'none'; Mk.style.display = ''; Mk.style.borderColor = col; Mk.style.left = ((sx + 1) / 2 * W).toFixed(1) + 'px'; Mk.style.top = ((sy + 1) / 2 * H).toFixed(1) + 'px'; continue; }
    Mk.style.display = 'none'; A.style.display = ''; const a = Math.atan2(sy * H, sx * W), hw = W / 2 - 34, hh = H / 2 - 44, cx = Math.cos(a), cy = Math.sin(a), s = Math.min(hw / Math.max(1e-3, Math.abs(cx)), hh / Math.max(1e-3, Math.abs(cy)));
    A.style.transform = `translate(${(W / 2 + cx * s).toFixed(1)}px,${(H / 2 + cy * s).toFixed(1)}px)`; A.children[1].style.transform = `rotate(${a.toFixed(3)}rad)`; A.querySelector('path').setAttribute('fill', col);
    const t = Math.round(M.d) + 'm'; if (A.lastChild.textContent !== t) A.lastChild.textContent = t; }
  const M = live[0], P = player; if (!M || P.down || EMP.ph) { mwSolid(false); MWARN.next = 0; return; }
  if (M.d <= EMP.perfect + .4) { mwSolid(true); return; } mwSolid(false);
  MWARN.next -= dt; if (MWARN.next <= 0) { const u = clamp((M.d - MWARN.near[0]) / (MWARN.near[1] - MWARN.near[0]), 0, 1); MWARN.next = MWARN.gap[0] + (MWARN.gap[1] - MWARN.gap[0]) * u;
    try { sfxBeep(MWARN.f[1] + (MWARN.f[0] - MWARN.f[1]) * u, MWARN.vol); } catch (e) {} } }
const EMPFX = { N: 36, seg: 5 };
function empCrackle(c, R, big) { const N = EMPFX.N + (big ? 12 : 0), S = EMPFX.seg, pos = new Float32Array(N * S * 2 * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: big ? 0xe8fdff : 0x9ff2ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const L = new THREE.LineSegments(g, mat); L.frustumCulled = false; L.position.copy(c); scene.add(L);
  const bolts = Array.from({ length: N }, (_, i) => ({ a: i / N * 6.283 + Math.random() * .2, len: .2 + Math.random() * .25, rad: i % 4 === 0, y: (Math.random() - .5) * .8 }));
  EMP.fx.push({ L, bolts, R, T: big ? .5 : .38, t: 0, j: 0 }); }
function empFxTick(dt) { for (let i = EMP.fx.length - 1; i >= 0; i--) { const F = EMP.fx[i]; F.t += dt; const u = F.t / F.T; if (u >= 1) { scene.remove(F.L); F.L.geometry.dispose(); F.L.material.dispose(); EMP.fx.splice(i, 1); continue; }
    F.L.material.opacity = 1 - u * u; F.j -= dt; if (F.j > 0) continue; F.j = .03; /* re-jitter ~30 / s: the crackle */
    const r = F.R * (1 - Math.pow(1 - u, 3)), pos = F.L.geometry.attributes.position.array, S = EMPFX.seg; let o = 0;
    for (const B of F.bolts) { let px, py, pz;
      for (let s = 0; s <= S; s++) { const f = s / S; let x, y, z;
        if (B.rad) { const rr = r * (.35 + .65 * f), a = B.a + (Math.random() - .5) * .12; x = Math.sin(a) * rr; z = Math.cos(a) * rr; y = B.y * f + (Math.random() - .5) * .25; }
        else { const a = B.a + (f - .5) * B.len, rr = r + (Math.random() - .5) * .45; x = Math.sin(a) * rr; z = Math.cos(a) * rr; y = B.y * .4 + (Math.random() - .5) * .35; }
        if (s > 0) { pos[o++] = px; pos[o++] = py; pos[o++] = pz; pos[o++] = x; pos[o++] = y; pos[o++] = z; } px = x; py = y; pz = z; } }
    F.L.geometry.attributes.position.needsUpdate = true; } }
function empThoom(big) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(big ? 260 : 200, t); o.frequency.exponentialRampToValueAtTime(38, t + .35);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(big ? .45 : .32, t); g.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(lp); lp.connect(g); g.connect(OUT()); o.start(t); o.stop(t + .45); }
// ---- THE MOVE: gather (catch) -> thrust (pulse)
function empCatch(M) { if (M.held) return; const d = M.m.position.distanceTo(empChest(_ew)); M.held = { p: M.m.position.clone(), t: 0, pf: d <= EMP.perfect, d, burst: -1 }; EMP.caught.push(M);
  try { sfxVolt(.6, false); } catch (e) {} }
function empFire() { const P = player; if (selecting || !model || P.down) return false;
  if (EMP.t > 0 || EMP.ph) { try { sfxSet('ui', .3, .55, .6); } catch (e) {} return false; }
  EMP.ph = 'gather'; EMP.pt = 0; EMP.caught = []; EMP.t = EMP.cd; const c = empChest(_ew);
  for (const M of missiles) if (!M.held && M.m.position.distanceTo(c) <= EMP.R) empCatch(M);
  try { sfxSet('whoosh', .4, .55, .65); } catch (e) {} mwSolid(false);
  if (window.EMPLOG) window.EMPLOG.push({ ev: 'press', clock: +clock.toFixed(2), d: missiles.map(M => +M.d.toFixed(1)), caught: EMP.caught.length });
  return { started: true, caught: EMP.caught.length }; }
function empPulse() { const P = player, c = empChest().clone(), perfect = EMP.caught.filter(M => M.held && M.held.pf).length, got = EMP.caught.length, big = perfect > 0, R = EMP.R * (big ? 1.35 : 1), T = big ? .5 : .4;
  if (big) EMP.t = EMP.perfCd;
  for (const M of EMP.caught) if (M.held) M.held.burst = M.held.t + T * (1 - Math.cbrt(1 - clamp(M.held.d / R, 0, 1))); /* when the ring (ease-out cubic) reaches it */
  const U = new THREE.Vector3(0, 1, 0);
  ringFx(c.clone().setY(P.pos.y + .25), { kind: 'shock', r: R, T, normal: U, tint: big ? [1.3, 1.9, 2.2] : [.8, 1.6, 2], sparks: big ? 20 : 10 });
  ringFx(c.clone(), { kind: 'shock', r: R * .9, T: T * 1.1, normal: camera.position.clone().sub(c).normalize(), tint: big ? [1, 1.7, 2.2] : [.6, 1.4, 1.9], sparks: 0, a: .8 }); /* upright, facing the camera: the sphere's read */
  try { WRINGS.push({ p: c.clone(), t: 0, life: .7, str: big ? 2.6 : 1.8, v: 15, w: .9, chs: big ? 2 : 1.4 }); if (WRINGS.length > 16) WRINGS.shift(); } catch (e) {} /* the screen-space ripple (03b) */
  empCrackle(c, R, big); empThoom(big); try { sfxVolt(1, true); } catch (e) {} shake = Math.max(shake, big ? .3 : .15);
  const s0 = CMBX.src; CMBX.src = 'blast';
  try { for (const G of [...golems]) { if (!G.alive || G.robot || G.drop > 0) continue; const gp = G.pos || (G.m && G.m.position); if (!gp) continue; const dx = gp.x - c.x, dz = gp.z - c.z, d = Math.hypot(dx, dz);
      if (d > R || Math.abs(gp.y - P.pos.y) > 3) continue; hurtGolem(G, big ? 1 : .5, new THREE.Vector3(dx, 0, dz), gp.clone()); } } finally { CMBX.src = s0; }
  if (big) { HST.t = Math.max(HST.t, EMP.beat); try { lootToast(perfect > 1 ? 'PERFECT EMP x' + perfect : 'PERFECT EMP', 0x9ff8ff); } catch (e) {} try { powerBurst(c, 6 * perfect); } catch (e) {} }
  else if (got) { try { lootToast(got > 1 ? 'EMP x' + got : 'EMP', 0x8fe0ff); } catch (e) {} }
  if (window.EMPLOG) window.EMPLOG.push({ ev: 'pulse', clock: +clock.toFixed(2), got, perfect, d: EMP.caught.map(M => +M.held.d.toFixed(1)) }); }
function empStep(dt) { if (!EMP.ph) return; EMP.pt += dt; const V = EMPMV;
  if (EMP.ph === 'gather' && EMP.pt >= V.gather) { EMP.ph = 'thrust'; empPulse(); }
  else if (EMP.ph === 'thrust' && EMP.pt >= V.gather + V.flare + V.hold + V.out) { EMP.ph = null; EMP.caught = []; } }
// the ARCS on her arms during the gather (+ a line to every caught missile): one LineSegments, re-jittered ~30 / s
const EARC = { max: 400, j: 0 };
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EARC.max * 3), 3)); g.setDrawRange(0, 0);
  EARC.L = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaaf6ff, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
  EARC.L.frustumCulled = false; EARC.L.renderOrder = 9; EARC.L.visible = false; scene.add(EARC.L); }
const _ea = new THREE.Vector3(), _eb = new THREE.Vector3(), _ep = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function earcTick(dt) { const on = EMP.ph === 'gather' || (EMP.ph === 'thrust' && EMP.pt < EMPMV.gather + .12); EARC.L.visible = on; if (!on) return; EARC.j -= dt; if (EARC.j > 0) return; EARC.j = .033;
  const B = wrBones(); if (!B) { EARC.L.visible = false; return; } const pos = EARC.L.geometry.attributes.position.array; let o = 0;
  const seg = (a, b, n, amp) => { let px = a.x, py = a.y, pz = a.z; for (let s = 1; s <= n && o < EARC.max * 3 - 6; s++) { const f = s / n, w = s < n ? amp : 0;
      const x = a.x + (b.x - a.x) * f + rand(-w, w), y = a.y + (b.y - a.y) * f + rand(-w, w), z = a.z + (b.z - a.z) * f + rand(-w, w); pos[o++] = px; pos[o++] = py; pos[o++] = pz; pos[o++] = x; pos[o++] = y; pos[o++] = z; px = x; py = y; pz = z; } };
  const [lh, rh, la, ra, lf, rf] = _ep; B.LeftHand.getWorldPosition(lh); B.RightHand.getWorldPosition(rh); B.LeftArm.getWorldPosition(la); B.RightArm.getWorldPosition(ra); B.LeftForeArm.getWorldPosition(lf); B.RightForeArm.getWorldPosition(rf);
  seg(lh, rh, 6, .07); seg(la, lf, 4, .06); seg(lf, lh, 4, .05); seg(ra, rf, 4, .06); seg(rf, rh, 4, .05);
  for (let k = 0; k < 6; k++) { const h = k % 2 ? lh : rh; _ea.copy(h).add(_eb.set(rand(-.35, .35), rand(-.3, .35), rand(-.35, .35))); seg(h, _ea, 3, .05); }
  for (const M of EMP.caught) if (M.held) seg(k2(M), M.m.position, 8, .18);
  EARC.L.geometry.setDrawRange(0, o / 3); EARC.L.geometry.attributes.position.needsUpdate = true; }
const k2 = M => M.m.position.distanceTo(_ep[0]) < M.m.position.distanceTo(_ep[1]) ? _ep[0] : _ep[1];
/* the POSE (over the clips, after the air-drop pose): world-space targets for both hands (wrLimb IK) + the spine / head / knees */
function empPose(dt) { const P = player, V = EMPMV; let kG = 0, kT = 0, env = 0;
  if (EMP.ph === 'gather') { kG = 1; env = thEase(clamp(EMP.pt / .12, 0, 1)); }
  else if (EMP.ph === 'thrust') { const t = EMP.pt - V.gather; kT = thEase(clamp(t / V.flare, 0, 1)); env = t < V.flare + V.hold ? 1 : 1 - thEase(clamp((t - V.flare - V.hold) / V.out, 0, 1)); }
  V.k = env; if (env < .005 || !model || P.mel || P.kd) return; const B = wrBones(), rc = RECS[charId]; if (!B || !rc) return;
  gravDir(_thF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))); gravDir(_thU.set(0, 1, 0)); _thR.crossVectors(_thF, _thU); model.updateMatrixWorld(true);
  const lerp = (a, b) => a + (b - a) * kT, sp = lerp(-.32, .34), hd = lerp(-.22, .3);
  if (P.grounded) { for (const n of ['LeftUpLeg', 'RightUpLeg']) thRotW(B[n], _thR, lerp(.2, -.04) * env); for (const n of ['LeftLeg', 'RightLeg']) thRotW(B[n], _thR, lerp(-.36, .05) * env); }
  for (const bn of [rc.spine, rc.spine1, spine2]) thRotW(bn, _thR, sp * env / 3); if (rc.head) thRotW(rc.head, _thR, hd * env);
  const put = (sh, f, r, u) => _thT.copy(sh).addScaledVector(_thF, f).addScaledVector(_thR, r).addScaledVector(_thU, u);
  const pole = (f, r, u) => _thP.set(0, 0, 0).addScaledVector(_thF, f).addScaledVector(_thR, r).addScaledVector(_thU, u).normalize();
  /* gather: hands in front of the chest, nearly touching; thrust: flung out wide, a little up and back */
  B.RightArm.getWorldPosition(_thS); wrLimb(B.RightArm, B.RightForeArm, B.RightHand, put(_thS, lerp(.3, .05), lerp(-.2, .64), lerp(-.24, .2)), pole(lerp(-.2, -.5), lerp(.55, .2), lerp(-.7, -.5)), env);
  B.LeftArm.getWorldPosition(_thS); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, put(_thS, lerp(.3, .05), lerp(.2, -.64), lerp(-.24, .2)), pole(lerp(-.2, -.5), lerp(-.55, -.2), lerp(-.7, -.5)), env); }
airDropPose = (ad => function (dt) { const r = ad.apply(this, arguments); if (EMP.sb) empPose(dt); return r; })(airDropPose);

// ---- the triggers
addEventListener('keydown', e => { if (e.code === 'KeyX' && !e.repeat && EMP.sb) empFire(); });
/* GRENADE DOUBLE-TAP: a quick ground tap's throw waits EMP.dbl s; a second press inside it = the EMP (that press never reaches the button) */
addEventListener('pointerdown', e => { if (!EMP.sb || EMP.touch !== 'GREN 2TAP' || !e.target.closest || !e.target.closest('#bombbtn')) return;
  if (performance.now() - EMP.lastTap < EMP.dbl * 1000) { e.stopPropagation(); e.preventDefault(); EMP.lastTap = 0; if (EMP.pend) { clearTimeout(EMP.pend.to); EMP.pend = null; } empFire(); } }, true);
addEventListener('pointerup', e => { if (!EMP.sb || EMP.touch !== 'GREN 2TAP' || !gb || e.pointerId !== gb.id || gb.stick || gb.air) return; if (performance.now() - gb.t0 > GBTN.tap * 1000) return;
  EMP.lastTap = performance.now(); if (!player.grounded) return; /* in the air the drop goes at once (the bomb jump); a second tap is still the EMP */
  e.stopPropagation(); const G = gb, ev = e; gb = null; QN.held = false;
  EMP.pend = { to: setTimeout(() => { EMP.pend = null; if (gb) return; gb = G; gbEnd(ev); }, EMP.dbl * 1000) }; }, true);
readInput = (ri => function () { const r = ri.apply(this, arguments); if (!EMP.sb) return r;
  if (EMP.touch === 'LEFT TAP' && input.jump && input.jumpSide === 'L') { input.jump = false; empFire(); }
  let x = false; try { const g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null; x = !!(g && g.buttons[2] && (g.buttons[2].pressed || g.buttons[2].value > .5)); } catch (e) {}
  const near = missiles.some(M => !M.lost && !M.held && M.d < EMP.padNear), own = EMP.pad === 'X ALWAYS' || (EMP.pad === 'X NEAR' && (near || EMP.ph));
  if (x && !EMP.padPrev && own) { input.swing = false; input.swingQ = 0; input.slam = false; empFire(); EMP.padOwn = true; } if (!x) EMP.padOwn = false; EMP.padPrev = x;
  if (x && EMP.padOwn) { input.swing = false; input.slam = false; } return r; })(readInput);

// ---- the tick (after the game's update: the same scaled dt, so the hit-stop / slow-mo slows it too)
update = (up => function (dt) { const r = up.apply(this, arguments); if (!EMP.sb) return r;
  if (!MTUR.built && model && !selecting) empBuild();
  if (!EMP.ph) EMP.t = Math.max(0, EMP.t - dt); empStep(dt); turTick(dt); mslTick(dt); empFxTick(dt); earcTick(dt); mwTick(dt);
  if (MTUR.built && !golems.some(G => G.alive && !G.robot)) { EMP.gT = (EMP.gT || 0) + dt; if (EMP.gT > 4) { EMP.gT = 0; empGolems(); } }
  return r; })(update);

// ---- perf section EMP
setTimeout(() => { const sec = 'EMP';
  const cyc = (lbl, get, flip) => { const b = document.createElement('button'), draw = () => { b.textContent = lbl + ': ' + get(); }; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); flip(); empSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow(sec, b); };
  cyc('EMP TOUCH', () => ({ BUTTON: 'EMP BUTTON', 'GREN 2TAP': 'BUTTON + GRENADE DOUBLE-TAP', 'LEFT TAP': 'BUTTON + LEFT-PAD TAP' })[EMP.touch] + ' (+ key X)', () => { EMP.touch = EMP.touches[(EMP.touches.indexOf(EMP.touch) + 1) % EMP.touches.length]; });
  cyc('EMP PAD', () => ({ 'X NEAR': 'X WHEN A MISSILE IS NEAR', 'X ALWAYS': 'X ALWAYS (no pickup)', OFF: 'OFF' })[EMP.pad], () => { EMP.pad = EMP.pads[(EMP.pads.indexOf(EMP.pad) + 1) % EMP.pads.length]; });
  const num = (lbl, get, set, lo, hi, step, fmt) => { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = `<span style="flex:1;font-size:10px">${lbl}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
    const val = row.querySelector('b'), draw = () => { val.textContent = fmt(get()); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); set(+clamp(Math.round((get() + +b.dataset.d * step) / step) * step, lo, hi).toFixed(2)); empSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow(sec, row); };
  num('CALM START', () => RAMP.grace, v => RAMP.grace = v, 0, 15, .5, v => v.toFixed(1) + ' s');
  num('MISSILES AT ONCE: START', () => RAMP.cap0, v => { RAMP.cap0 = v; if (RAMP.capMax < v) RAMP.capMax = v; }, 1, 8, 1, v => v);
  num('MISSILES AT ONCE: MAX', () => RAMP.capMax, v => RAMP.capMax = Math.max(v, RAMP.cap0), 1, 8, 1, v => v);
  num('FIRE GAP: START', () => RAMP.gap0, v => RAMP.gap0 = v, .5, 10, .25, v => v.toFixed(2) + ' s');
  num('FIRE GAP: END', () => RAMP.gap1, v => RAMP.gap1 = v, .5, 10, .25, v => v.toFixed(2) + ' s');
  num('RAMP TIME', () => RAMP.T, v => RAMP.T = v, 5, 180, 5, v => v + ' s');
  num('MISSILE SPEED', () => MSL.v, v => MSL.v = v, 4, 30, 1, v => v + ' m/s');
  num('MISSILE TURN RATE', () => MSL.turn, v => MSL.turn = v, .2, 4, .1, v => v.toFixed(1) + ' rad/s');
  num('PERFECT WINDOW', () => EMP.perfect, v => { EMP.perfect = v; if (EMP.R < v + .5) EMP.R = v + .5; }, 1, 8, .25, v => '<= ' + v.toFixed(2) + ' m');
  num('EMP RADIUS', () => EMP.R, v => EMP.R = Math.max(v, EMP.perfect + .5), 2, 12, .5, v => v.toFixed(1) + ' m');
  num('EMP COOLDOWN', () => EMP.cd, v => EMP.cd = v, .5, 12, .5, v => v.toFixed(1) + ' s');
  num('GATHER TIME', () => EMPMV.gather, v => EMPMV.gather = v, .1, 1, .05, v => v.toFixed(2) + ' s'); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.emp = { golemsOff: () => { EMP.gT = -1e9; }, EMP, EMPMV, MSL, MTUR, RAMP, missiles, fire: empFire, launch: mslLaunch, build: empBuild }; }, 0);
