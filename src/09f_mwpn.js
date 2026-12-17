// ================================================================ MELEE WEAPONS WITH THE GUNS (his, Dec 6: "guns and melee WEAPONS at the same time")
// The right-stick SWIPE LEFT / SWIPE RIGHT = a MELEE-WEAPON slash, always toward where she is TRAVELLING (else facing; the one melee aim magnet on top),
// left and right MIRRORS of each other. The weapon is HELD IN THE SWINGING FIST like a GUN GRIP: the handle in the fist, the blade out of the TOP of the
// fist (the hand's thumb axis, gripFrame's up -- arm straight out, fist forward = the blade straight UP, square to the forearm).
//  * WHICH HAND (MWPN.hands): SWAP (default) -- a left swipe swings the LEFT hand, a right swipe the RIGHT hand, so each slash is a clean backhand-to-
//    forehand mirror (the blade crosses in front of her chest and sweeps out to that side); RIGHT ONLY -- always the right hand (the left swipe is the
//    same arm's return stroke). The guns HOLSTER for the slash (HOL.on, the bike's instant holster) and come straight back after it.
//  * THE SLASH (procedural, IK on the rig -- wrLimb + a wrist turn): wind-up (the hand carried across to the far side of her chest, in FRONT of it: the
//    path never comes closer than MWPN.clear m to her chest axis, so the arm can't cut through her) -> the cut (an arc round her chest, a little
//    downhill, the blade turned out along the arc) -> follow-through. The chest twists into it, the head leads.
//  * THE HITS: the blade's tip + mid sweep through the EXISTING melee hit path (09 melSweep, as the SWORD style): golems / mechs / robots / wasps
//    (hurtGolem), versus heroes (11 netPupMelee: damage x MELV, knockback, the dodge counter), bot players (12 botMelee), props, the crane, the hive,
//    the blocks it cuts -- the combo counter (09d) sees it as melee.
//  * THE SLOT (MWPNS): one row per melee weapon -- the model, grip offset, reach (blade size), damage, swing arc + time, sound, hit-stop. Only the SABER
//    (his arm-saber blade, 09 ARMS) is in now; swords / hammers / axes / whips / chains / maces / sledgehammers drop in as rows.
// Perf PLAYER & MOVES: SWIPE L/R: MELEE WEAPON / OLD; SWING HAND: SWAP / RIGHT ONLY; SWING DIR: TRAVEL / CAMERA. Debug: JAX.mwpn = { MWPN, MWPNS, go(side), hold(side) }.
const MWPNS = {
  saber: { name: 'SABER', model: 'ARMS', grip: .03, size: 1.35, dmg: 2.2, arc: [-1.05, 1.55], dur: .4, cut: [.24, .66], lift: [.16, -.1], r: .62, lunge: 3.2, snd: 'whoosh', hs: .08 } };
const MWPN = { on: true, cur: 'saber', hands: 'SWAP', dir: 'TRAVEL', clear: .3, k: 0, hand: 'Left', hold: null, q: 0, hol0: null };
try { const s = JSON.parse(localStorage.getItem('santa.mwpn') || '{}'); if (typeof s.on === 'boolean') MWPN.on = s.on; if (['SWAP', 'RIGHT ONLY'].includes(s.hands)) MWPN.hands = s.hands; if (['TRAVEL', 'CAMERA'].includes(s.dir)) MWPN.dir = s.dir; } catch (e) {}
function mwpSave() { try { localStorage.setItem('santa.mwpn', JSON.stringify({ on: MWPN.on, hands: MWPN.hands, dir: MWPN.dir })); } catch (e) {} }
const mwpW = () => MWPNS[MWPN.cur] || MWPNS.saber;

// ---- start a slash: side +1 = a right swipe, -1 = a left swipe
function mwpGo(side) { const P = player, W = mwpW(); if (!model || P.kd || P.rollT > 0 || P.slideT > 0 || selecting) return false; if (P.melLockT && clock < P.melLockT) return false;
  if (P.mwp) { if (P.mwp.t / P.mwp.dur > .55) { MWPN.q = side; } return true; } /* mid-slash: buffer the next one */
  if (P.mel) return false;
  let h = P.yaw; if (melStick() !== null) h = melStick(); /* (MELEE STEER, 09b) the left stick first */ else if (MWPN.dir === 'CAMERA') h = camYaw; else if (wish.lengthSq() > .04) h = Math.atan2(wish.x, wish.z);
  const L = melAim(h, W.dur * W.cut[0]); if (L) h = L.h; /* the one melee aim (09b) */
  const hand = MWPN.hands === 'RIGHT ONLY' ? 'Right' : side > 0 ? 'Right' : 'Left', s = MWPN.hands === 'RIGHT ONLY' ? side : side; /* the arc's sweep: toward the swipe */
  P.mwp = { side: s, hand, h, t: 0, dur: W.dur, hitT: new Map(), last: null, fin: false, air: !P.grounded, sm: null, bit: true, mw: true };
  MWPN.hand = hand; if (MWPN.hol0 === null) MWPN.hol0 = HOL.on; HOL.on = true; /* the guns holster for the slash */
  P.yaw = h; if (L && typeof VSM !== 'undefined' && VSM.on) P.mwp.lv = clamp((L.d - (typeof wmelArrive === 'function' ? wmelArrive() : 1.05)) * VSM.str / Math.max(.05, W.dur * W.cut[0]), 0, 24); /* (L) MELEE MAGNET: she lunges onto it, arriving as the cut starts */
  else if (P.grounded) { P.vel.x += Math.sin(h) * W.lunge; P.vel.z += Math.cos(h) * W.lunge; }
  try { if (!sfxSet(W.snd, .55, .95, 1.12)) sfxWhoosh(); sfxMeleeVoice('swing'); } catch (e) {}
  if (window.MWLOG) window.MWLOG.push({ ev: 'go', side, hand, h: +h.toFixed(2), clock: +clock.toFixed(2) });
  return true; }
meleeGo = (mg => function (flick, aimNow) { if (MWPN.on && flick && Math.abs(flick.x) > Math.abs(flick.y) && Math.abs(flick.x) > .3) { const r = mwpGo(Math.sign(flick.x)); if (r) return r; } return mg.apply(this, arguments); })(meleeGo);

// ---- the slash's clock + its hits (after the game's update: the blade has been placed on the posed hand this frame)
function mwpTick(dt) { const P = player, m = P.mwp, W = mwpW();
  if (!m) { if (MWPN.hol0 !== null && MWPN.k < .05) { HOL.on = MWPN.hol0; MWPN.hol0 = null; } return; }
  m.t += dt; const u = m.t / m.dur; P.yaw = m.h; if (m.lv) { if (u < W.cut[0] + .06) { P.vel.x = Math.sin(m.h) * m.lv; P.vel.z = Math.cos(m.h) * m.lv; } else { P.vel.x *= .3; P.vel.z *= .3; m.lv = 0; } }
  if (u >= W.cut[0] && u <= W.cut[1] + .04 && MWPN.k > .3) mwpSweep(m);
  if (u >= 1) { P.mwp = null; if (MWPN.q) { const q = MWPN.q; MWPN.q = 0; mwpGo(q); } } }
function mwpSweep(m) { const P = player, st = MEL.style, d0 = MEL.dmg.SWORD, mel0 = P.mel, W = mwpW(); MEL.style = 'SWORD'; MEL.dmg.SWORD = W.dmg; P.mel = m;
  MWPN.sw = true; try { melSweep(m); } finally { MWPN.sw = false; MEL.style = st; MEL.dmg.SWORD = d0; P.mel = mel0; } }
hurtGolem = (hg => function (G) { if (MWPN.sw) MWPN.hits = (MWPN.hits || 0) + 1; return hg.apply(this, arguments); })(hurtGolem); /* (debug) MWPN.hits counts the slash's hits */

// ---- the blade in the swinging fist (09 ARMS, placed off gripFrame(hand): along the thumb = out of the top of the fist)
armSaberTick = (at => function (dt) { const P = player, W = mwpW(); if (!MWPN.on || !(P.mwp || MWPN.hold || MWPN.k > 0) || ARMS.mode === 'COVER') return at.apply(this, arguments);
  ARMS.hand = MWPN.hand; ARMS.base = W.grip; const has = armSaberMount(RECS[charId]) && armSaberPlace(); if (!ARMS.root) return false;
  const want = has && (P.mwp || MWPN.hold) && !selecting ? 1 : 0; MWPN.k += (want - MWPN.k) * (1 - Math.exp(-(want ? ARMS.out * 1.4 : ARMS.in) * dt)); if (MWPN.k < .002) MWPN.k = 0;
  ARMS.k = MWPN.k; ARMS.root.visible = has && !selecting && ARMS.k > .01;
  const k = ARMS.k, e = k * k * (3 - 2 * k); ARMS.blade.visible = k > .01; ARMS.blade.scale.copy(ARMS.bladeS).multiplyScalar(Math.max(1e-4, e * W.size));
  for (const mt of ARMS.bladeMats) mt.opacity = Math.min(1, e * 1.4) * (.9 + .1 * Math.sin(clock * 37));
  if (!MWPN.k && !P.mwp && !MWPN.hold) { ARMS.hand = 'Left'; ARMS.base = .03; } return has; })(armSaberTick);

// ---- the pose (over the clips, after the air-drop / EMP poses)
const _mwC = new THREE.Vector3(), _mwA = new THREE.Vector3(), _mwB = new THREE.Vector3(), _mwD = new THREE.Vector3(), _mwX = new THREE.Vector3();
const mwSm = x => x * x * (3 - 2 * x);
function mwpPose(dt) { const P = player, m = P.mwp, W = mwpW(); if ((!m && !MWPN.hold) || !model || P.kd) return; const B = wrBones(), rc = RECS[charId]; if (!B || !rc) return;
  gravDir(_thF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))); gravDir(_thU.set(0, 1, 0)); _thR.crossVectors(_thF, _thU); model.updateMatrixWorld(true);
  const hand = m ? m.hand : MWPN.hold, sgnH = hand === 'Right' ? 1 : -1, side = m ? m.side : sgnH;
  B.LeftArm.getWorldPosition(_mwA); B.RightArm.getWorldPosition(_mwB); _mwC.addVectors(_mwA, _mwB).multiplyScalar(.5).addScaledVector(_thU, -.12); /* her chest axis */
  const S = hand === 'Right' ? B.RightArm : B.LeftArm, F = hand === 'Right' ? B.RightForeArm : B.LeftForeArm, H = hand === 'Right' ? B.RightHand : B.LeftHand;
  let env, th, lift, twist = 0;
  if (MWPN.hold) { env = 1; th = 0; lift = .1; } /* the GRIP check: the arm straight out, fist forward */
  else { const u = m.t / m.dur, c0 = W.cut[0], c1 = W.cut[1];
    env = u < .12 ? mwSm(u / .12) : u > .86 ? 1 - mwSm((u - .86) / .14) : 1;
    const cu = u < c0 ? 0 : u > c1 ? 1 : mwSm((u - c0) / (c1 - c0)), a0 = W.arc[0] * side, a1 = W.arc[1] * side;
    th = a0 + (a1 - a0) * cu; lift = W.lift[0] + (W.lift[1] - W.lift[0]) * cu; twist = (cu - .5) * .5 * side; }
  /* the chest turns into the cut, the head leads */
  for (const bn of [rc.spine, rc.spine1, spine2]) thRotW(bn, _thU, -twist * env / 3); if (rc.head) thRotW(rc.head, _thU, -twist * .6 * env);
  /* the hand on the arc (her right = +R), held at least MWPN.clear in front of her chest axis */
  const r = W.r; let f = Math.cos(th) * r, rr = Math.sin(th) * r; if (f < MWPN.clear) { f = MWPN.clear; }
  _mwD.copy(_mwC).addScaledVector(_thF, f).addScaledVector(_thR, rr).addScaledVector(_thU, lift);
  S.getWorldPosition(_mwX); const pole = _thP.set(0, 0, 0).addScaledVector(_thR, sgnH * .7).addScaledVector(_thU, -.6).addScaledVector(_thF, -.2).normalize();
  wrLimb(S, F, H, _mwD, pole, env);
  /* the wrist: the blade (the thumb axis) turned OUT along the arc and a little up (the grip check: straight up) */
  const G = gripFrame(hand); if (G) { const want = MWPN.hold ? _mwX.copy(_thU) : _mwX.copy(_thF).multiplyScalar(Math.cos(th)).addScaledVector(_thR, Math.sin(th)).multiplyScalar(.85).addScaledVector(_thU, .5).normalize();
    const ang = Math.acos(clamp(G.up.dot(want), -1, 1)); if (ang > 1e-3) { const ax = _mwA.crossVectors(G.up, want); if (ax.lengthSq() > 1e-8) thRotW(H, ax.normalize(), ang * env); } }
  if (ARMS.root && ARMS.hand === hand) armSaberPlace(); /* the blade was placed on the un-posed hand earlier this frame: put it in the posed fist */ }
airDropPose = (ad => function (dt) { const r = ad.apply(this, arguments); if (MWPN.on) mwpPose(dt); return r; })(airDropPose);
update = (up => function (dt) { const r = up.apply(this, arguments); mwpTick(dt); return r; })(update);

// ---- perf PLAYER & MOVES
setTimeout(() => { const cyc = (lbl, get, flip) => { const b = document.createElement('button'), draw = () => { b.textContent = lbl + ': ' + get(); }; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); flip(); mwpSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('PLAYER & MOVES', b); };
  cyc('SWIPE L/R', () => MWPN.on ? 'MELEE WEAPON (' + mwpW().name + ')' : 'OLD', () => { MWPN.on = !MWPN.on; });
  cyc('SWING HAND', () => MWPN.hands === 'SWAP' ? 'SWAP (left swipe = left hand)' : 'RIGHT ONLY', () => { MWPN.hands = MWPN.hands === 'SWAP' ? 'RIGHT ONLY' : 'SWAP'; });
  cyc('SWING DIR', () => MWPN.dir === 'TRAVEL' ? 'WHERE SHE IS GOING' : 'CAMERA FORWARD', () => { MWPN.dir = MWPN.dir === 'TRAVEL' ? 'CAMERA' : 'TRAVEL'; }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.mwpn = { MWPN, MWPNS, golem: (x, z) => addGolem(x, z), go: s => mwpGo(s), hold: s => { MWPN.hold = s; MWPN.hand = s || MWPN.hand; if (s) { if (MWPN.hol0 === null) MWPN.hol0 = HOL.on; HOL.on = true; } } }; }, 0);
