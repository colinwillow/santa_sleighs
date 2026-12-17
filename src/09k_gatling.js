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
  dmg: 1.0, kick: .45,                 /* per round (the MG: .55 / .32): blocks + enemies */
  heatPer: .0035,                      /* heat per round (the MG .0125: it overheated in ~3 s; this is ~9 s of hold) */
  shake: .16, push: .9,                /* camera shake per round; her shove back per second while firing (m/s) */
  barrelRPS: 14,                       /* barrel turns a second at full spin */
  vol: { shot: .42, every: .045, spin: .5, up: .55, down: .5, casing: .28, casingP: .35 },
  standIn: { body: 0x3a3a40, barrel: 0x8a8a92, band: 0xc8a23a, r: .05, n: 6, br: .012 },
};
const GAT = { armed: false, mg0: null, sb: null, hub: null, buf: {}, loop: null, loopG: null, held: false, shotT: 0, spinA: 0 };
function gatActive() { return GATLING.on && typeof charId !== 'undefined' && charId === 'santa' && weapon() === 'mg'; }
// ---- the sounds: v1's files, decoded once, played on the game's own output
function gatLoad() { if (GAT.loading || !AC) return; GAT.loading = 1;
  for (const n of ['spinup', 'spin_loop', 'spindown', 'shot_1', 'shot_2', 'shot_3', 'shot_4', 'casing_1', 'casing_2', 'casing_3'])
    fetch('./audio/gat_' + n + '.mp3?v=' + BUILD).then(r => r.arrayBuffer()).then(a => AC.decodeAudioData(a)).then(b => { GAT.buf[n] = b; }).catch(e => console.warn('[gatling] sound', n, e)); }
function gatPlay(n, vol, rate = 1, when = 0) { const b = GAT.buf[n]; if (!b || !AC) return null; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(OUT()); s.start(AC.currentTime + when); return { s, g }; } catch (e) { return null; } }
function gatLoopSet(on, spin) { if (on && !GAT.loop && GAT.buf.spin_loop) { try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = GAT.buf.spin_loop; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(OUT()); s.start(); GAT.loop = s; GAT.loopG = g; } catch (e) {} }
  if (GAT.loop) { const t = AC.currentTime; GAT.loopG.gain.setTargetAtTime(on ? GATLING.vol.spin * spin : 0, t, .05); GAT.loop.playbackRate.setTargetAtTime(.7 + .5 * spin, t, .05); if (!on && spin <= .01) { try { GAT.loop.stop(t + .2); } catch (e) {} GAT.loop = null; } } }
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
  if (!on) { if (GAT.held || GAT.loop) { GAT.held = false; gatLoopSet(false, 0); } return; }
  if (AC) gatLoad();
  const held = typeof input !== 'undefined' && input.firing && !MG.over && !selecting, spin = MG.spin || 0;
  if (held && !GAT.held) gatPlay('spinup', GATLING.vol.up, 1); if (!held && GAT.held && spin > .3) gatPlay('spindown', GATLING.vol.down * spin, 1);
  GAT.held = held; gatLoopSet(spin > .05, spin);
  GAT.spinA += dt * spin * GATLING.barrelRPS * Math.PI * 2; if (GAT.hub) GAT.hub.rotation.y = GAT.spinA;   /* the hub's own Y = the barrel axis */
  if (held && spin >= .999 && P.grounded) { const k = GATLING.push * dt; P.vel.x -= Math.sin(P.yaw) * k; P.vel.z -= Math.cos(P.yaw) * k; } }
setTimeout(() => {
  if (typeof mgTick === 'function') mgTick = (f => function (dt) { try { gatTick(dt); } catch (e) { if (!GAT.err) { GAT.err = 1; console.warn('[gatling]', e); } } return f.apply(this, arguments); })(mgTick);
  if (typeof sfxMG === 'function') sfxMG = (f => function () { if (gatActive()) return null; return f.apply(this, arguments); })(sfxMG);   /* his gun: v1's sounds (gatTick), not Cyanide's MG voice */
  if (typeof mgShot === 'function') mgShot = (f => function (U, GN) { const r = f.apply(this, arguments); if (gatActive()) { try { shake = Math.max(shake, GATLING.shake);
      const now = performance.now() / 1000; if (now - GAT.shotT >= GATLING.vol.every) { GAT.shotT = now; gatPlay('shot_' + (1 + Math.floor(Math.random() * 4)), GATLING.vol.shot, .92 + Math.random() * .16); }
      if (Math.random() < GATLING.vol.casingP) gatPlay('casing_' + (1 + Math.floor(Math.random() * 3)), GATLING.vol.casing, .9 + Math.random() * .2, .12 + Math.random() * .25); } catch (e) {} } return r; })(mgShot);
  if (typeof wlblName === 'function') wlblName = (f => function () { if (gatActive()) return 'GATLING'; return f.apply(this, arguments); })(wlblName);   /* the HUD's weapon name */
  if (window.JAX) window.JAX.gat = { GATLING, GAT, active: gatActive };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = "SANTA'S GUN: " + (GATLING.on ? 'GATLING (spin-up, ~33 rps, block shredder)' : 'MG (Cyanide)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GATLING.on = !GATLING.on; try { localStorage.setItem('santa.gatling', GATLING.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
