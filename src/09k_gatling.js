// ================================================================ THE GATLING (SANTA b130, DESIGN.md: Santa's signature weapon) -- built on Cyanide's heavy machine
// gun ('mg', 05g MG: hold to fire, spin-up, spin-down, heat, the flame flash, brass). While SANTA holds it, it is the GATLING: a longer SPIN-UP before the
// first round and a SPIN-DOWN after, a huge rate of fire, heavier rounds that tear blocks apart (v1 lesson 7: a house down in seconds), barely any heat,
// a heavy kick + camera shake, the barrels spinning with the spin, brass + v1's own gun sounds (v1/audio: spin-up / loop / spin-down, AK shots, casings;
// CREDITS.txt, all CC0). His DEFAULT weapon on entering play. The elves keep Cyanide's guns (on them 'mg' stays Cyanide's).
// The model is a STAND-IN (a body + six barrels on a spinning hub, on the rifle hold) until lane B's models/guns/gatling.glb (GATLING.md) lands.
// Every number in GATLING. Perf PLAYER & MOVES: SANTA'S GUN: GATLING / MG (Cyanide).
const GATLING = {
  on: (() => { try { return localStorage.getItem('santa.gatling') !== '0'; } catch (e) { return true; } })(),
  spinUp: .55, spinDown: 1.1,          /* s to full speed before the first round / to a stop after (Cyanide's MG: .2 / .45) */
  rateK: 1.8,                          /* x the MG's rate (its cd .055 s -> ~33 rounds a second) */
  brass: { out: [1.6, 2.8], up: [.4, 1.4], size: 1.15 },   /* (b170) the casings from the gun's eject point: sideways (to his right) / up speed (m/s), x the MG's brass size */
  dmg: 1.0, kick: .45,                 /* per round (the MG: .55 / .32): blocks + enemies */
  heatPer: .0035,                      /* heat per round (the MG .0125: it overheated in ~3 s; this is ~9 s of hold) */
  shake: .16, push: .9,                /* camera shake per round; her shove back per second while firing (m/s) */
  barrelRPS: 14,                       /* barrel turns a second at full spin */
  vol: { shot: .42, every: .045, spin: .5, up: .55, down: .5, casing: .28, casingP: .35 },
  standIn: { body: 0x3a3a40, barrel: 0x8a8a92, band: 0xc8a23a, r: .05, n: 6, br: .012 },
};
/* (THE NICE GATLING, Dec 24, Colin on the old one: "horrendous": arms through the body, a forced two-hand hold, a procedural-sounding shot) nice = pieces/weapons_nice/gatling, carried in one hand at the
   hip (lane B's gat_idle / gat_fire), shooting little inked presents, its sounds real recordings (the SKS of auto_shot_1..3 + sleigh bells that swell with the spin). OFF = the old gun and its old sounds.
   Perf PLAYER & MOVES: GATLING LOOK. round: the present's size (m); snd: seconds between two heard shots, volumes, pitch; fxGap: seconds between two landings that are drawn */
const NGAT = { on: (() => { try { return localStorage.getItem('santa.nicegat') !== '0'; } catch (e) { return true; } })(), round: .22, fold: { after: 2.5 }, lvl: { k: .94, pitch: .05, max: .85, rate: 16 }, fxGap: .06, snd: { every: .085, shot: .5, r0: .74, r1: .86, pop: .16, bells: .5, drill: .22 }, piece: null, twin: null, held: false, n: 0, sT: 0, fT: 0, bells: null, bellG: null };
const GAT = { armed: false, mg0: null, sb: null, hub: null, buf: {}, loop: null, loopG: null, held: false, shotT: 0, spinA: 0 };
function gatActive() { return GATLING.on && typeof charId !== 'undefined' && charId === 'santa' && weapon() === 'mg'; }
// ---- the sounds, decoded once, played on the game's own output: shots = real AK-47 recordings, casings = real metal impacts (v1), spin-up / loop / wind-down = a real cordless drill (b150, CC0 "68 Workshop Sounds"; audio/CREDITS.txt). No synth.
function gatLoad() { if (GAT.loading || !AC) return; GAT.loading = 1;
  for (const n of ['spinup', 'spin_loop', 'spindown', 'shot_1', 'shot_2', 'shot_3', 'shot_4', 'casing_1', 'casing_2', 'casing_3'])
    fetch('./audio/gat_' + n + '.mp3?v=' + BUILD).then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).then(b => { GAT.buf[n] = b; }).catch(e => console.warn('[gatling] sound', n, e)); }
function gatPlay(n, vol, rate = 1, when = 0) { const b = GAT.buf[n]; if (!b || !AC) return null; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(OUT()); s.start(AC.currentTime + when); return { s, g }; } catch (e) { return null; } }
function gatLoopSet(on, spin) { if (on && !GAT.loop && GAT.buf.spin_loop) { try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = GAT.buf.spin_loop; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + 2.55; g.gain.value = 0; s.connect(g); g.connect(OUT()); s.start(0, .1); GAT.loop = s; GAT.loopG = g; } catch (e) {} }
  if (GAT.loop) { const t = AC.currentTime; GAT.loopG.gain.setTargetAtTime(on ? (NGAT.on ? NGAT.snd.drill : GATLING.vol.spin) * spin : 0, t, .05); GAT.loop.playbackRate.setTargetAtTime(.7 + .5 * spin, t, .05); if (!on && spin <= .01) { try { GAT.loop.stop(t + .2); } catch (e) {} GAT.loop = null; } } }
// ---- the stand-in model: a body + six barrels round a hub, in the MG model's own frame (its barrel runs to its muzzle), the hub spins
function gatStandIn() { if (GAT.sb || typeof LONG === 'undefined' || !LONG.mg || !LONG.mg.obj) return; const w = LONG.mg.obj, S = GATLING.standIn;
  w.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(w), C = bx.getCenter(new THREE.Vector3()), M = new THREE.Vector3(bx.min.x, C.y, C.z);
  const cl = w.worldToLocal(C.clone()), ml = w.worldToLocal(M.clone()), ax = ml.clone().sub(cl), len = ax.length() * 2; ax.normalize(); if (!(len > .05)) return;
  GAT.mg0 = w.children.slice(); for (const c of GAT.mg0) c.visible = false;   /* Cyanide's auto-rifle look hidden on him (kept for the elves: gatTick shows it back) */
  const g = new THREE.Group(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax), mB = new THREE.MeshStandardMaterial({ color: S.body, roughness: .45, metalness: .7 }), mR = new THREE.MeshStandardMaterial({ color: S.barrel, roughness: .3, metalness: .9 }), mY = new THREE.MeshStandardMaterial({ color: S.band, roughness: .35, metalness: .8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(S.r * 1.9, S.r * 2.1, len * .42, 10), mB); body.position.copy(cl).addScaledVector(ax, -len * .16); body.quaternion.copy(q); g.add(body);
  const hub = new THREE.Group(); hub.position.copy(cl).addScaledVector(ax, len * .2); hub.quaternion.copy(q);
  for (let i = 0; i < S.n; i++) { const a = i / S.n * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(S.br, S.br, len * .62, 6), mR); b.position.set(Math.cos(a) * S.r, 0, Math.sin(a) * S.r); hub.add(b); }
  for (const y of [-.22, .1, .28]) { const band = new THREE.Mesh(new THREE.TorusGeometry(S.r * 1.05, S.br * .8, 4, 12), mY); band.rotation.x = Math.PI / 2; band.position.y = y * len; hub.add(band); }
  g.add(hub); for (const o of [body, ...hub.children]) { o.castShadow = true; }
  w.add(g); GAT.sb = g; GAT.hub = hub; }
function gatLook(on) { if (!GAT.sb) return; GAT.sb.visible = on; for (const c of GAT.mg0) c.visible = !on; }
// ---- every frame: the tuning while it is his, the spin, the sound, the default pick
const GAT_MG0 = {};
function gatTick(dt) { const on = gatActive(), P = player;
  if (!GAT_MG0.spinUp && typeof MG !== 'undefined') Object.assign(GAT_MG0, { spinUp: MG.spinUp, spinDown: MG.spinDown, rateK: MG.rateK, heatPer: MG.heatPer, dmg: GUNS.mg.dmg, kick: GUNS.mg.kick });
  if (typeof MG !== 'undefined') { const T = on ? GATLING : GAT_MG0; MG.spinUp = T.spinUp; MG.spinDown = T.spinDown; MG.rateK = T.rateK; MG.heatPer = T.heatPer; GUNS.mg.dmg = T.dmg; GUNS.mg.kick = T.kick; }
  if (GATLING.on) gatStandIn(); gatLook(on || (GATLING.on && charId === 'santa'));
  /* his default: the Gatling in his hands as play starts (once a run; he can still swap) */
  if (typeof selecting !== 'undefined' && selecting) GAT.armed = false;
  else if (GATLING.on && !GAT.armed && charId === 'santa' && model) { GAT.armed = true; try { const i = WEAPONS.indexOf('mg'); if (weapon() !== 'mg' && i >= 0) { setWeapon(i); P.swapT = 99; } } catch (e) {} }
  if (NGAT.piece) NGAT.piece.fw.tick(dt); GAT.dt = dt; niceIcon('mg', NGAT.on && GATLING.on && charId === 'santa' ? 'gatling' : ''); ngatBells(on && NGAT.on && !selecting ? MG.spin || 0 : 0);
  if (!on) { if (GAT.held || GAT.loop) { GAT.held = false; gatLoopSet(false, 0); } return; }
  if (AC) gatLoad();
  const held = typeof input !== 'undefined' && input.firing && !MG.over && !selecting, spin = MG.spin || 0;
  if ((held && !GAT.held) || (!held && GAT.held)) { const o = held ? GAT.dnV : GAT.upV; if (o && AC) { try { const t = AC.currentTime; o.g.gain.setTargetAtTime(0, t, .04); o.s.stop(t + .25); } catch (e) {} } if (held) GAT.dnV = null; else GAT.upV = null; }   /* (the loop file = a 2.55 s seamless loop + .2 s of its own head: looping [.1, 2.65] skips the mp3 encoder padding on iOS) a new pull cuts the old wind-down tail (2.9 s, real drill) and a release cuts the spin-up */
  if (held && !GAT.held) GAT.upV = gatPlay('spinup', GATLING.vol.up, 1); if (!held && GAT.held && spin > .3) GAT.dnV = gatPlay('spindown', GATLING.vol.down * spin, 1);
  GAT.held = held; gatLoopSet(spin > .05, spin);
  GAT.spinA += dt * spin * GATLING.barrelRPS * Math.PI * 2; if (GAT.hub) GAT.hub.rotation.y = GAT.spinA;   /* the hub's own Y = the barrel axis */
  if (held && spin >= .999 && P.grounded) { const k = GATLING.push * dt; P.vel.x -= Math.sin(P.yaw) * k; P.vel.z -= Math.cos(P.yaw) * k; } }
setTimeout(() => {
  if (typeof mgTick === 'function') mgTick = (f => function (dt) { try { gatTick(dt); } catch (e) { if (!GAT.err) { GAT.err = 1; console.warn('[gatling]', e); } } return f.apply(this, arguments); })(mgTick);
  if (typeof sfxMG === 'function') sfxMG = (f => function () { if (gatActive()) return null; return f.apply(this, arguments); })(sfxMG);   /* his gun: v1's sounds (gatTick), not Cyanide's MG voice */
  if (typeof mgShot === 'function') mgShot = (f => function (U, GN) { GAT.inShot = gatHoldOn() && !!GATM.pts.eject; let r; try { r = f.apply(this, arguments); } finally { GAT.inShot = false; } if (gatActive()) { try { if (U && U.v) { (GAT.aimD || (GAT.aimD = new THREE.Vector3())).copy(U.v).normalize(); GAT.aimT = performance.now(); } } catch (e) {} try { if (!NGAT.on) shk('gun', GATLING.shake); if (ngatShot(U)) return r;
      const now = performance.now() / 1000; if (now - GAT.shotT >= GATLING.vol.every) { GAT.shotT = now; gatPlay('shot_' + (1 + Math.floor(Math.random() * 4)), GATLING.vol.shot, .92 + Math.random() * .16); }
      if (Math.random() < GATLING.vol.casingP) gatPlay('casing_' + (1 + Math.floor(Math.random() * 3)), GATLING.vol.casing, .9 + Math.random() * .2, .12 + Math.random() * .25); } catch (e) {} } return r; })(mgShot);
  if (typeof wlblName === 'function') wlblName = (f => function () { if (gatActive()) return 'GATLING'; return f.apply(this, arguments); })(wlblName);   /* the HUD's weapon name */
  if (window.JAX) window.JAX.gat = { GATLING, GAT, active: gatActive, setW: i => setWeapon(i), W: () => WEAPONS.slice(), cur: () => weapon() };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = "SANTA'S GUN: " + (GATLING.on ? 'GATLING (spin-up, ~33 rps, block shredder)' : 'MG (Cyanide)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GATLING.on = !GATLING.on; try { localStorage.setItem('santa.gatling', GATLING.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  const n = document.createElement('button'), ln = () => n.textContent = 'GATLING LOOK: ' + (NGAT.on ? 'NICE (one hand, presents, bells)' : 'OLD (the first gun)'); ln();
  n.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NGAT.on = !NGAT.on; try { localStorage.setItem('santa.nicegat', NGAT.on ? '1' : '0'); } catch (er) {} NGAT.held = false; gatUse(); ln(); }); perfRow('PLAYER & MOVES', n); if (window.JAX && window.JAX.gat) window.JAX.gat.NGAT = NGAT; }, 0);
// ================================================================ THE MODEL + THE HIP-FIRE HOLD (SANTA b135, lane B's models/guns/gatling.glb + GATLING.md)
// The rifle clips tip the barrel up 19-28 deg and miss his support hand by 33-41 cm, so on HIM the gun is CODE-POSED (v1 lesson 4, HANDOVER): level and
// CENTRED in front of his belly, its `grip` (the origin, the right-hand spade grip) GPOSE.f m forward of Spine1 and GPOSE.u up, turned with his heading
// (the aim turn of the upper body is b117's AIM SPLIT); then BOTH hands IK'd (09 ik2) -- the right onto `grip`, the left onto `grip_l` (the fore-grip).
// Kept centred on purpose: shifted right, the left hand crosses his belly. `barrels` spins about its local X with the spin; rounds + the flash leave the
// file's own `muzzle`; brass from its `eject`. Runs LAST in the pose chain (after 09 rpgRestIK). The stand-in above is only the fallback while it loads.
// GUN POSE SANDBOX (perf PLAYER & MOVES: GATLING POSE): sliders for every GPOSE number, saved (santa.gatpose), EXPORT copies them as JSON for the defaults.
/* (b155, his playtest: the two-hand IK hold "cuts through his body, forced") mount: 1 = the gun RIDES HIS RIGHT-HAND MOUNT where the hidden MG sits (its grip = the
   file's origin, on weapon_root_right, aimed by the mount), lane B's baked hold clips pose the arms (gatUpper), no collarbone swing, no IK. mf / mu / ms nudge it in the mount's frame (along the barrel / up /
   side). mount: 0 = the old body-pinned two-hand IK hold (an A/B only). Lane B's baked Gatling hold clips replace the clip pose when they land. */
const GPOSE_DEF = { mount: 1, mf: 0, mu: 0, ms: 0, pitchK: .5, pitchMax: .3, clips: 1, f: .2, u: .08, s: 0, yaw: 0, pitch: 0, roll: 0, scale: 1, reachK: 1, elbowR: .55, elbowL: .55, elbowDown: .6, noChest: 1, clav: .5 };
const GPOSE = Object.assign({}, GPOSE_DEF, (() => { try { return JSON.parse(localStorage.getItem('santa.gatpose4') || '{}') || {}; } catch (e) { return {}; } })());
const GATM = { file: './models/guns/gatling.glb', root: null, barrels: null, pts: {}, ok: false, bones: null, rec: null };
const _gmV = new THREE.Vector3(), _gmF = new THREE.Vector3(), _gmR = new THREE.Vector3(), _gmU = new THREE.Vector3(0, 1, 0), _gmX = new THREE.Vector3(), _gmZ = new THREE.Vector3(), _gmM = new THREE.Matrix4(), _gmQ = new THREE.Quaternion(), _gmE = new THREE.Euler(), _gmT = new THREE.Vector3(), _gmP = new THREE.Vector3(), _gmQ2 = new THREE.Quaternion(), _gmS = new THREE.Vector3();
function gatModelLoad() { if (GATM.loading || typeof gltfLoader === 'undefined') return; GATM.loading = 1; gltfLoader.load(GATM.file + '?v=' + BUILD, g => { try {
    const root = new THREE.Group(); root.name = 'gatling'; root.add(g.scene); g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } if (o.name === 'barrels') GATM.barrels = o; if (['grip', 'grip_tip', 'grip_l', 'grip_l_tip', 'muzzle', 'eject'].includes(o.name)) GATM.pts[o.name] = o; });
    root.visible = false; scene.add(root); GATM.root = root; GATM.ok = !!(GATM.pts.grip && GATM.pts.muzzle); GATM.old = { root, pts: GATM.pts, barrels: GATM.barrels }; if (NGAT.on) { gatUse(); return; } if (!GATM.ok) console.warn('[gatling] model points missing', Object.keys(GATM.pts));
  } catch (e) { console.warn('[gatling] model', e); } }, undefined, e => console.warn('[gatling] model load', e)); }
/* the nice gun, or the old file: whichever is on becomes GATM.root / pts; a piece that cannot load falls back to the old file */
async function gatUse() { for (const r of [GATM.root, NGAT.twin && NGAT.twin.root]) if (r) r.visible = false; GATM.ok = false; GATM.barrels = null;
  if (NGAT.on) { try { if (!NGAT.twin) { const p = await niceLoad('gatling'), T = niceTwin('gatling', p), e = new THREE.Object3D(); e.name = 'eject'; e.position.set(-.26, -.2, .19); T.pts.grip.parent.add(e); T.pts.eject = e; NGAT.piece = p; NGAT.twin = T; try { renderer.compileAsync(T.view, camera, scene); } catch (er) {} }
      if (!NGAT.on) return; GATM.root = NGAT.twin.root; GATM.pts = NGAT.twin.pts; GATM.ok = true; return; } catch (e) { console.warn('[nice gatling] the old gun instead', e); NGAT.on = false; } }
  if (GATM.old) { Object.assign(GATM, GATM.old); GATM.ok = true; } else { GATM.pts = {}; GATM.loading = 0; gatModelLoad(); } }
/* one round of the nice gun: the present, the flash, the sound. The hit itself is the MG's own (09 updateBullets) */
function ngatShot(U) { if (!NGAT.on || !NGAT.piece || !gatHoldOn()) return false; const p = NGAT.piece, S = NGAT.snd, now = performance.now() / 1000; p.shot();
  if (U && U.m && p.rounds) { U.m.geometry = p.rounds.geo[NGAT.n++ % 2]; U.m.material = p.rounds.mat; U.m.scale.setScalar(NGAT.round); U.gat = 1; }
  if (now - NGAT.sT >= S.every) { NGAT.sT = now; sfxSet('auto', S.shot, S.r0, S.r1); if (NGAT.n & 1) sfxSet('rs_pop', S.pop, 1.5, 1.9); } return true; }
/* the sleigh bells: louder and quicker with the spin (a recorded loop, CC0). Friends hear Santa coming */
function ngatBells(k) { if (k > .03 && !NGAT.bells && AC && SNDS.sl_bells) { const g = AC.createGain(); g.gain.value = 0; const s = sndLoop('sl_bells', g); if (s) { g.connect(OUT()); NGAT.bells = s; NGAT.bellG = g; } }
  if (!NGAT.bells) return; const t = AC.currentTime; NGAT.bellG.gain.setTargetAtTime(NGAT.snd.bells * k, t, .08); NGAT.bells.playbackRate.setTargetAtTime(.9 + .3 * k, t, .08); if (k <= .03) { const s = NGAT.bells; NGAT.bells = null; try { s.stop(t + .5); } catch (e) {} } }
/* the hip carry was baked for the clip's own back; over the game's legs and lean it points the barrel ~35 deg at the sky. So his FIST turns (at most lvl.max) until the barrel is level, or on the shot while
   he fires; the arm stays the clip's, the gun rides the fist. lvl: k = how much of the error is taken away, pitch = the rest pitch (rad), rate = how fast it follows */
function ngatLevel(dt, T = NGAT.twin) { const L = NGAT.lvl, H = GATM.bones && GATM.bones.RightHand, R = T.root; if (!H || !(L.k > 0)) return; const cur = _gmV.copy(T.fwd).applyQuaternion(R.quaternion), firing = GAT.aimD && performance.now() - (GAT.aimT || 0) < 350;
  const w = firing ? _gmX.copy(GAT.aimD) : _gmX.set(cur.x, 0, cur.z).normalize().multiplyScalar(Math.cos(L.pitch)).setY(Math.sin(L.pitch)); if (!NGAT.dir) NGAT.dir = w.clone(); NGAT.dir.lerp(w, 1 - Math.exp(-L.rate * dt)).normalize();
  const to = _gmT.copy(NGAT.dir), a = cur.angleTo(to), m = Math.min(a * L.k, L.max); if (a < 1e-3) return; to.copy(cur).lerp(NGAT.dir, 1).normalize(); _gmQ.setFromUnitVectors(cur, to); _gmQ2.identity().slerp(_gmQ, m / a); to.copy(cur).applyQuaternion(_gmQ2);
  const from = cur.clone(), P0 = H.getWorldPosition(new THREE.Vector3()), off = R.position.clone().sub(P0).applyQuaternion(_gmQ2); swingBone(H, from, to); R.position.copy(P0).add(off); R.quaternion.premultiply(_gmQ2); R.updateMatrixWorld(true); }
/* the bells' file: 05q_sleighsnd registers it before the sound table exists (its own try swallows that), so nobody had it, the sleigh neither */
setTimeout(() => { try { if (!SNDS.sl_bells) { SNDS.sl_bells = ['sl_bells_loop']; sndFetch('sl_bells_loop').then(r => r.arrayBuffer()).then(b => { SNDRAW.sl_bells_loop = b; }).catch(() => {}); } } catch (e) {} }, 0);
setTimeout(gatUse, 0);
function gatBones(rec) { if (GATM.rec === rec && GATM.bones) return GATM.bones; const B = {}; rec.scene.traverse(o => { if (!o.isBone) return; for (const k of ['Spine1', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand']) if (!B[k] && o.name.endsWith(k) && !o.name.endsWith('_' + k + '_end')) B[k] = o; }); GATM.rec = rec; GATM.bones = B; return B; }
/* the unfold rule (docs/areas/weapons_nice.md): it opens on aim or trigger, folds again NGAT.fold.after s after the last of either; not while he is hurt or in the air */
function ngatFold(p, dt) { if (input.aiming || GAT.held || (MG.spin || 0) > .05) { NGAT.idle = 0; p.want(1); return; } if (!player.grounded || player.hitT > 0) return; if ((NGAT.idle = (NGAT.idle || 0) + dt) > NGAT.fold.after) p.want(0); }
function gatHoldOn() { return gatActive() && GATM.ok && !selecting && model && RECS.santa && model === RECS.santa.scene && !(typeof RSC !== 'undefined' && RSC.tossT >= 0); }   /* (b177) slung while he tosses a rescued kid (12x rescue_toss uses both hands) */
function gatHold() { gatHold0(); if (!NGAT.on || !NGAT.twin || GATM.root !== NGAT.twin.root) return; const up = NGAT.twin.root.visible, p = NGAT.piece;
  if (up && !NGAT.held) { p.play('DRAW'); NGAT.idle = 0; } NGAT.held = up; if (!up) return; const dt = GAT.dt || 0; ngatFold(p, dt); ngatLevel(dt); p.spin = MG.spin || 0; p.trigger = !!GAT.held; p.tick(dt * (p.spin > .5 && p.open >= 1 ? 1.6 : 1)); GAT.dt = 0; NGAT.twin.pts.muzzle.position.z = p.mz; NGAT.twin.sync(); }
function gatHold0() { const R = GATM.root; if (!R) return; if (!gatHoldOn() || sawBusy()) { R.visible = false; return; }
  const P = player, B = gatBones(RECS.santa); if (!B.Spine1 || !B.RightHand || !B.LeftHand) { R.visible = false; return; }
  if (typeof LONG !== 'undefined' && LONG.mg && LONG.mg.obj) LONG.mg.obj.visible = false;   /* the hand-held MG (and the stand-in on it) gives way to the posed gun */
  if (GPOSE.mount) { if (!GATM.pts.grip) { R.visible = false; return; }
    if (!GATM.mountB || GATM.mountRec !== RECS.santa) { GATM.mountB = null; GATM.mountRec = RECS.santa; B.RightHand.traverse(o => { if (!GATM.mountB && o.name === 'weapon_root_right') GATM.mountB = o; }); }
    const w = GATM.mountB || B.RightHand; model.updateMatrixWorld(true); w.getWorldPosition(_gmP);   /* the grip on his palm (the right-hand mount) */
    /* (lane B b142 GUN MOUNT STANDARD) the gun's origin IS its grip: it takes weapon_root_right's own transform (the baked hip carry aims it), plus at most a
       light aim pitch (GPOSE.pitchK of the rounds' vertical angle, capped at GPOSE.pitchMax) about his right axis while firing */
    w.getWorldQuaternion(R.quaternion); w.getWorldScale(_gmS); const now = performance.now(), dt = Math.min(.1, (now - (GAT.hT || now)) / 1000); GAT.hT = now;
    const want = !(NGAT.on && NGAT.twin) && GAT.aimD && now - (GAT.aimT || 0) < 350 ? clamp(Math.asin(clamp(GAT.aimD.y, -1, 1)) * GPOSE.pitchK, -GPOSE.pitchMax, GPOSE.pitchMax) : 0;
    GAT.pit = (GAT.pit || 0) + (want - (GAT.pit || 0)) * (1 - Math.exp(-10 * dt)); _gmF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); _gmZ.crossVectors(_gmF, _gmU).normalize();
    if (Math.abs(GAT.pit) > 1e-4) R.quaternion.premultiply(_gmQ2.setFromAxisAngle(_gmZ, GAT.pit));
    R.quaternion.multiply(_gmQ.setFromEuler(_gmE.set(GPOSE.roll, GPOSE.yaw, GPOSE.pitch))); R.scale.setScalar(GPOSE.scale * (_gmS.x || 1));   /* as a child of the mount would be */
    _gmV.set(0, 0, 0); _gmT.set(-GPOSE.mf, GPOSE.mu, GPOSE.ms).applyQuaternion(R.quaternion);
    R.position.copy(_gmP).sub(_gmV).add(_gmT); if (GATM.barrels) GATM.barrels.rotation.x = GAT.spinA; R.visible = true; R.updateMatrixWorld(true); return; }
  model.updateMatrixWorld(true); B.Spine1.getWorldPosition(_gmP);
  _gmF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); _gmR.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
  R.position.copy(_gmP).addScaledVector(_gmF, GPOSE.f).addScaledVector(_gmU, GPOSE.u).addScaledVector(_gmR, GPOSE.s);
  _gmX.copy(_gmF).negate(); _gmZ.crossVectors(_gmX, _gmU); _gmM.makeBasis(_gmX, _gmU, _gmZ); R.quaternion.setFromRotationMatrix(_gmM);   /* the file's barrel is -X, top +Y */
  _gmQ.setFromEuler(_gmE.set(GPOSE.roll, GPOSE.yaw, GPOSE.pitch)); R.quaternion.multiply(_gmQ); R.scale.setScalar(GPOSE.scale);
  if (GATM.barrels) GATM.barrels.rotation.x = GAT.spinA; R.visible = true; R.updateMatrixWorld(true);
  /* the collarbones help his short arms reach: each Shoulder bone swung GPOSE.clav of the way toward its grip, then both hands IK'd onto their grips (the elbows out to their own sides and down) */
  for (const [sh, arm, pt] of [[B.RightShoulder, B.RightArm, GATM.pts.grip], [B.LeftShoulder, B.LeftArm, GATM.pts.grip_l]]) { if (!sh || !arm || !pt || !(GPOSE.clav > 0)) continue; const a = sh.getWorldPosition(new THREE.Vector3()), b = arm.getWorldPosition(new THREE.Vector3()), t = pt.getWorldPosition(new THREE.Vector3());
    const want = b.clone().sub(a).normalize().lerp(t.clone().sub(a).normalize(), GPOSE.clav); swingBone(sh, b.clone().sub(a), want); sh.updateMatrixWorld(true); }

  if (GATM.pts.grip && B.RightArm && B.RightForeArm) { GATM.pts.grip.getWorldPosition(_gmT); _gmV.copy(_gmR).multiplyScalar(GPOSE.elbowR).addScaledVector(_gmU, -GPOSE.elbowDown); ik2(B.RightArm, B.RightForeArm, B.RightHand, _gmT.lerp(B.RightHand.getWorldPosition(new THREE.Vector3()), 1 - GPOSE.reachK), _gmV); }
  if (GATM.pts.grip_l && B.LeftArm && B.LeftForeArm) { GATM.pts.grip_l.getWorldPosition(_gmT); _gmV.copy(_gmR).multiplyScalar(-GPOSE.elbowL).addScaledVector(_gmU, -GPOSE.elbowDown); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _gmT.lerp(B.LeftHand.getWorldPosition(new THREE.Vector3()), 1 - GPOSE.reachK), _gmV); }
  model.updateMatrixWorld(true); }
/* (lane B b142) THE HOLD CLIPS: while the Gatling is out, gat_idle owns the UPPER layer (Spine and up) at weight 1 over whatever the legs play; gat_fire while
   firing (the engine's own crossfade). Skipped during an overlay move (roll / melee / throw / swap / hit) so those still read. GPOSE.clips 0 = the A/B without them */
const GATUP_OK = new Set(['jump', 'fall', 'float', 'land']);
function gatUpper(P, up, over) { if (!GPOSE.clips || !GPOSE.mount || !(gatHoldOn() || niceHip()) || !act.gat_idle || (over && !GATUP_OK.has(over))) return;
  const f = !!(input.firing && act.gat_fire); for (const k in up) up[k] = 0; up[f ? 'gat_fire' : 'gat_idle'] = 1; }
function gatMuzzleW(out) { if (!(GATM.root && GATM.root.visible && GATM.pts.muzzle)) return null; return GATM.pts.muzzle.getWorldPosition(out); }
setTimeout(() => {
  if (typeof rpgRestIK === 'function') rpgRestIK = (f => function () { const r = f.apply(this, arguments); try { gatHold(); } catch (e) { if (!GATM.err) { GATM.err = 1; console.warn('[gatling] hold', e); } } return r; })(rpgRestIK);
  /* the rounds leave the posed gun's own muzzle (the hidden MG's is somewhere in his hand) */
  /* (b170) THE BRASS from the file's own 'eject' point (under the body, by the belt): the MG's casing (05g mgShot -> spawnDebris, brass colour) is moved
     there while the posed Gatling is held, thrown out to his right and a little down, with his own speed */
  if (typeof spawnDebris === 'function') spawnDebris = (f => function (x, y, z, vx, vy, vz, color, size, life, spin, fam) { if (GAT.inShot && color === 0xd8a03a) { try {
      const e = GATM.pts.eject.getWorldPosition(_gmT); GAT.brassN = (GAT.brassN || 0) + 1; (GAT.brassP || (GAT.brassP = new THREE.Vector3())).copy(e); const P = player, rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw), k = GATLING.brass, pv = P.vel || { x: 0, y: 0, z: 0 };
      return f.call(this, e.x, e.y, e.z, rx * rand(k.out[0], k.out[1]) + rand(-.3, .3) + pv.x, rand(k.up[0], k.up[1]) + pv.y * .5, rz * rand(k.out[0], k.out[1]) + rand(-.3, .3) + pv.z, color, size * k.size, life, spin, fam); } catch (er) {} }
    return f.apply(this, arguments); })(spawnDebris);
  /* (b176) ONLINE: a remote Santa's Gatling is his gear #9 (11 netGear); its barrels spin on the puppet while that player fires (the pose stream's f flag) */
  if (typeof netDraw === 'function') netDraw = (f => function (dt, now) { const r = f.apply(this, arguments); try { for (const id in NET.peers) { const P = NET.peers[id], C = P.gear && P.gear[9]; if (!C || !C.o.visible) continue;
      niceNetShow(C.o); if (C.bar === undefined) C.bar = C.o.getObjectByName('barrels') || null; if (!C.bar) continue; P.gatW = (P.gatW || 0) + ((P.f ? GATLING.barrelRPS * 6.283 : 0) - (P.gatW || 0)) * (1 - Math.exp(-(P.f ? 4 : 1.2) * dt)); C.bar.rotation.x += P.gatW * dt; } } catch (e) {} return r; })(netDraw);
  /* the nice gun has its own flash, and its rounds land in snow, paper and splinters instead of brown chips */
  if (typeof mgFlash === 'function') mgFlash = (f => function () { if (NGAT.on && NGAT.piece && gatHoldOn()) return; return f.apply(this, arguments); })(mgFlash);
  if (typeof impactFx === 'function') impactFx = (f => function (p) { const r = f.apply(this, arguments); try { if (NGAT.on && NGAT.piece && bullets.some(U => U.gat && U.m.position === p)) { const t = performance.now() / 1000; if (t - NGAT.fT > NGAT.fxGap) { NGAT.fT = t; NGAT.piece.impact(p); } } } catch (e) {} return r; })(impactFx);
  /* another player's Santa shoots presents too */
  if (typeof netGhostShot === 'function') netGhostShot = (f => function (P, m) { const n = NGB.length, r = f.apply(this, arguments); try { if (NGAT.on && NGAT.piece && m.g === 'mg' && P.c === 'santa' && NGB.length > n) { const b = NGB[NGB.length - 1].m, R = NGAT.piece.rounds; b.geometry = R.geo[NGAT.n++ % 2]; b.material = R.mat; b.scale.setScalar(NGAT.round); } } catch (e) {} return r; })(netGhostShot);
  if (typeof safeMuzzle === 'function') safeMuzzle = (f => function (m, dir, side) { const r = f.apply(this, arguments); try { if (gatHoldOn() && gatMuzzleW(_gmV)) { m.copy(_gmV); return m; } } catch (e) {} return r; })(safeMuzzle);
  /* the aim layer's chest turn (09 aimChest) lines up the HAND-held gun's barrel; with the posed gun up it only twists his shoulders off the grips */
  if (typeof aimSplitTurn === 'function') aimSplitTurn = (f => function (fix) { if (gatHoldOn() && GPOSE.noChest && !GPOSE.mount) return; return f.apply(this, arguments); })(aimSplitTurn);
  if (window.JAX) window.JAX.gatm = { GATM, GPOSE, hold: gatHoldOn, upW: () => Object.fromEntries(Object.keys(W).filter(k => W[k].up > .05).map(k => [k, +W[k].up.toFixed(2)])), hasClips: () => !!(act.gat_idle && act.gat_fire) };
  if (typeof perfRow === 'function') { const b = document.createElement('button'); b.textContent = 'GATLING POSE (sliders: the gun + the hand targets; EXPORT)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); gposePanel(); }); perfRow('PLAYER & MOVES', b); }
}, 0);
// ---- the GUN POSE SANDBOX: a small panel of sliders over the game (it keeps running behind, so the hold is set on the live pose)
function gposeSave() { try { localStorage.setItem('santa.gatpose4', JSON.stringify(GPOSE)); } catch (e) {} }
function gposePanel() { let el = document.getElementById('gpose'); if (el) { el.remove(); return; } el = document.createElement('div'); el.id = 'gpose';
  el.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 70px);z-index:60;width:min(78vw,300px);padding:8px 10px;background:rgba(10,6,22,.86);border:1px solid #2ff;border-radius:10px;font:700 11px/1.3 system-ui,sans-serif;color:#cff;touch-action:none';
  const R = { mount: [0, 1, 1, 'ON HIS RIGHT-HAND MOUNT (1) / OLD BODY-PINNED IK (0)'], clips: [0, 1, 1, "LANE B'S HOLD CLIPS (1) / THE RIFLE CLIP (0)"], pitchK: [0, 1, .01, 'AIM PITCH ON THE GUN (x the rounds)'], pitchMax: [0, .8, .01, 'AIM PITCH CAP (rad)'], mf: [-.4, .4, .01, 'MOUNT: ALONG THE BARREL (m)'], mu: [-.3, .3, .01, 'MOUNT: UP (m)'], ms: [-.3, .3, .01, 'MOUNT: SIDE (m)'], f: [-.2, .7, .01, 'OLD: FORWARD of Spine1 (m)'], u: [-.4, .4, .01, 'UP (m)'], s: [-.35, .35, .01, 'SIDE (m, + = his right)'], yaw: [-.8, .8, .01, 'YAW (rad)'], pitch: [-.8, .8, .01, 'PITCH (rad, + = muzzle up)'], roll: [-.8, .8, .01, 'ROLL (rad)'],
    scale: [.6, 1.6, .01, 'SCALE'], reachK: [0, 1, .01, 'HANDS ON THE GRIPS (0 = the clip, 1 = full IK)'], elbowR: [-1, 1.5, .01, 'RIGHT ELBOW OUT'], elbowL: [-1, 1.5, .01, 'LEFT ELBOW OUT'], elbowDown: [-1, 1.5, .01, 'ELBOWS DOWN'], clav: [0, 1, .01, 'SHOULDERS REACH (collarbones toward the grips)'] };
  for (const k in R) { const [a, b, st, nm] = R[k], row = document.createElement('label'); row.style.cssText = 'display:block;margin:3px 0'; const v = document.createElement('span'), i = document.createElement('input');
    i.type = 'range'; i.min = a; i.max = b; i.step = st; i.value = GPOSE[k]; i.style.cssText = 'width:100%'; const lab = () => v.textContent = nm + ': ' + (+GPOSE[k]).toFixed(2); lab();
    for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation()); i.addEventListener('input', () => { GPOSE[k] = +i.value; lab(); gposeSave(); }); row.append(v, i); el.appendChild(row); }
  const btn = (t, f) => { const x = document.createElement('button'); x.textContent = t; x.style.cssText = 'margin:6px 6px 0 0;padding:6px 10px;font:800 11px system-ui;color:#fff;background:#2a1f4a;border:1px solid #2ff;border-radius:8px'; x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(x); }); el.appendChild(x); };
  btn('EXPORT', x => { const t = JSON.stringify(GPOSE); try { navigator.clipboard && navigator.clipboard.writeText(t); } catch (e) {} x.textContent = 'COPIED: ' + t.slice(0, 40) + '...'; console.log('[gatling] GPOSE', t); });
  btn('RESET', () => { Object.assign(GPOSE, GPOSE_DEF); gposeSave(); el.remove(); gposePanel(); }); btn('CLOSE', () => el.remove());
  el.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(el); }
