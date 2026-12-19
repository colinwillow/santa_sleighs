// ---------------------------------------------------------------- THE THROW, full body (his: "the GRENADE THROW looks terrible -- tap to quick throw and she
// doesn't even fully raise her hand, it's all arm ... press and hold, she brings her arm up and then barely ... such a pitiful little throw, doesn't look like
// she's hooking it at all"). The only throw clip on the rigs is Mixamo "Throw" (a small toss: the hand never gets ~.2 m behind her), played on the upper body
// and held partway. THROW ANIM NEW (default; perf PLAYER & MOVES, santa.throwAnim) lays a procedural overhand throw over whatever her body plays, after the clips:
//   * the TORSO twists (Spine / Spine1 / Spine2 share TH2.tw) and leans (TH2.lean), the HIPS twist with it;
//   * both ARMS are two-bone IK (07b wrLimb) onto keyed targets placed off her shoulders in her frame (f forward along the throw, r right, u up), elbows
//     pulled toward keyed poles so they stay off the body.
// Keys (pose phase s): 0 REST (nothing applied) -> 1 COCKED (weight back, torso turned 35 deg away, the right arm cocked far back + high, elbow above the
// shoulder, the off arm pointing at the target) -> 1.35 RELEASE (whipped through, the hand high in front of her head) -> 1.6 FOLLOW-THROUGH (the arm across
// her body, leaning in) -> 2 REST. QUICK TAP: the whole lob in TH2.quick s (wind-up, release at TH2.qRel). HOLD: the wind-up eases to COCKED and holds while
// she aims; releasing plays the whip + follow-through, the grenade leaving at TH2.hRel. The grenade leaves the ACTUAL hand (weapon bone) at the release
// frame (05 updateThrow), on the same aimed arc. OLD = the clip, as before.
const TH2 = { on: true, quick: .45, qWind: .14, qRel: .21, qFol: .3, hRel: .07, hFol: .15, hEnd: .32, holdIn: .4, last: 9, fromCock: false,
  keys: [ /* s, right hand (f, r, u off the right shoulder), right elbow pole, left hand (off the left shoulder), left pole, torso twist, lean (+ back), hips twist (rad) */
    [0, null],
    [1, [-.5, .22, .38], [-.15, .7, .65], [.55, .06, .14], [.1, -.5, -.8], -.6, .14, -.26],
    [1.35, [.32, -.04, .5], [.15, .6, .5], [.14, .06, -.26], [-.2, -.6, -.6], .34, -.14, .17],
    [1.6, [.45, -.42, -.45], [.3, .45, -.6], [-.14, -.08, -.4], [-.1, -.45, -.65], .6, -.24, .26],
    [2, null]] };
try { if (localStorage.getItem('santa.throwAnim') === 'OLD') TH2.on = false; } catch (e) {}
const THROW0 = { relT: THROW.relT, end: THROW.end };
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'THROW ANIM: ' + (TH2.on ? 'NEW' : 'OLD'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TH2.on = !TH2.on; try { localStorage.setItem('santa.throwAnim', TH2.on ? 'NEW' : 'OLD'); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
const _thF = new THREE.Vector3(), _thR = new THREE.Vector3(), _thU = new THREE.Vector3(), _thS = new THREE.Vector3(), _thT = new THREE.Vector3(), _thP = new THREE.Vector3(),
  _thQ = new THREE.Quaternion(), _thW = new THREE.Quaternion(), _thPQ = new THREE.Quaternion();
function thRotW(b, axis, a) { if (!b || !a) return; _thQ.setFromAxisAngle(axis, a); b.getWorldQuaternion(_thW); b.parent.getWorldQuaternion(_thPQ).invert(); b.quaternion.copy(_thPQ.multiply(_thQ.multiply(_thW))); b.updateMatrixWorld(true); }
const thEase = x => x * x * (3 - 2 * x);
// the pose phase s from the throw state (P.cockT: the held wind-up, 08; P.throwT: time since the throw went, 05)
function thPhase() { const P = player;
  if (P.throwT < THROW.end) { const t = P.throwT;
    if (TH2.fromCock) return t < TH2.hRel ? 1 + .35 * (t / TH2.hRel) : t < TH2.hFol ? 1.35 + .25 * (t - TH2.hRel) / (TH2.hFol - TH2.hRel) : Math.min(2, 1.6 + .4 * (t - TH2.hFol) / (TH2.hEnd - TH2.hFol));
    return t < TH2.qWind ? 1 - (1 - t / TH2.qWind) * (1 - t / TH2.qWind) : t < TH2.qRel ? 1 + .35 * (t - TH2.qWind) / (TH2.qRel - TH2.qWind) : t < TH2.qFol ? 1.35 + .25 * (t - TH2.qRel) / (TH2.qFol - TH2.qRel) : Math.min(2, 1.6 + .4 * (t - TH2.qFol) / (TH2.quick - TH2.qFol)); }
  if ((P.cockT || 0) > 0) return thEase(clamp(P.cockT / (TH2.holdIn * THROW.windup), 0, 1));
  return 0; }
// every frame after the clips (10, with the other post-pose passes): keep THROW's release / end times in step with the mode, then lay the pose on
function throwPose(dt) { const P = player; airArcTick();
  if (P.throwT < TH2.last) TH2.fromCock = (P.cockT || 0) > .45; /* a new throw: from a held wind-up, or a quick tap */ TH2.last = P.throwT;
  if (TH2.on) { if (TH2.fromCock) { THROW.relT = TH2.hRel; THROW.end = TH2.hEnd; } else { THROW.relT = TH2.qRel; THROW.end = TH2.quick; } } else { THROW.relT = THROW0.relT; THROW.end = THROW0.end; }
  if (!TH2.on || !model || P.kd || selecting || P.rollT > 0 || P.aflip) return; const B = wrBones(), rc = RECS[charId]; if (!B || !rc) return;
  const s = thPhase(); if (s <= 0 || s >= 2) return;
  const K = TH2.keys; let i = 1; while (i < K.length - 1 && K[i][0] < s) i++; const a = K[i - 1], b = K[i], u = thEase(clamp((s - a[0]) / (b[0] - a[0]), 0, 1));
  const kArc = 1 - (airArcHeld() ? AIRG.u : P.throwT < THROW.end ? AIRG.uRel : 0); /* (ARC+DOWN) pulled in = the drop pose instead */
  const k = (!a[1] ? u : !b[1] ? 1 - u : 1) * kArc; /* weight: in from REST, out to REST */ const A = a[1] ? a : b, Bk = b[1] ? b : a; const uu = !a[1] || !b[1] ? 1 : u;
  const L = (j, n) => A[j][n] + (Bk[j][n] - A[j][n]) * uu, S = j => A[j] + (Bk[j] - A[j]) * uu;
  const yaw = P.throwYaw != null && P.throwT < THROW.end + .2 ? P.throwYaw : P.yaw;
  gravDir(_thF.set(Math.sin(yaw), 0, Math.cos(yaw))); gravDir(_thU.set(0, 1, 0)); _thR.crossVectors(_thF, _thU); /* right = f x up (camR / handPos convention) */ TH2.F = _thF; TH2.R = _thR;
  model.updateMatrixWorld(true);
  thRotW(B.Hips, _thU, S(7) * k);
  const sp = [rc.spine, rc.spine1, spine2]; for (const bn of sp) { thRotW(bn, _thU, S(5) * k / 3); thRotW(bn, _thR, S(6) * k / 3); }
  const put = (out, sh, j) => out.copy(sh).addScaledVector(_thF, L(j, 0)).addScaledVector(_thR, L(j, 1)).addScaledVector(_thU, L(j, 2));
  const pole = j => _thP.set(0, 0, 0).addScaledVector(_thF, L(j, 0)).addScaledVector(_thR, L(j, 1)).addScaledVector(_thU, L(j, 2)).normalize();
  B.RightArm.getWorldPosition(_thS); wrLimb(B.RightArm, B.RightForeArm, B.RightHand, put(_thT, _thS, 1), pole(2), k);
  B.LeftArm.getWorldPosition(_thS); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, put(_thT, _thS, 3), pole(4), k);
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { TH2, throwTest: { far() { const P = player; TPS.tgt = (TPS.tgt || new THREE.Vector3()).set(P.pos.x + Math.sin(P.yaw) * 20, P.pos.y, P.pos.z + Math.cos(P.yaw) * 20); }, quick() { nadeCd = 0; this.far(); quickNade(); }, hold(on) { if (on) QN.held = true; else { QN.held = false; nadeCd = 0; this.far(); quickNade(); } } } }); }, 0); /* debug handles */
// ---------------------------------------------------------------- AIR DROP POSE (his: "holding a bomb in the air to drop it, she needs to EASE into a holding-bomb
// pose, maybe bending over a little like she's going to drop it. Right now if you're doing a flip she just keeps flipping; if you're just in the air and hold the
// bomb button she just floats"). While the air drop aim is held (09 AIRNADE.on): any flip settles upright fast (the aim-hold settle, F.fast, ~.12 s), then
// over ~.25 s (AD.rateIn) she eases into DROP-READY over her hover: bent forward from the hips + spine (AD.bend), head down at the landing ring, the throwing
// hand low in front of / under her chest over the drop, the off arm out for balance, knees tucked a little (the jet feet keep firing), a small hover sway.
// RELEASE: a short downward FLICK of the hand (AD.flick s), the grenade leaving the ACTUAL hand at that frame on the aimed arc, then she eases back out
// (AD.rateOut). QUICK TAP in the air (06 gbDrop): the same flick fast -- in, flick at AD.qRel s (the grenade goes then), out. Perf PLAYER & MOVES:
// AIR DROP POSE ON / OFF (santa.airDropPose).
const AD = { on: true, k: 0, ft: -1, quick: false, pend: null, was: false, rateIn: 12, rateOut: 7, qIn: 28, qRel: .08, flick: .14, bend: .52, hip: .18, head: .35, thigh: .5, shin: -.85 };
try { if (localStorage.getItem('santa.airDropPose') === '0') AD.on = false; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'AIR DROP POSE: ' + (AD.on ? 'ON' : 'OFF'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AD.on = !AD.on; try { localStorage.setItem('santa.airDropPose', AD.on ? '1' : '0'); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
const _adV = new THREE.Vector3();
function adHand(out) { const hb = handBone(); if (!AD.on || !hb || !model) return null; model.updateMatrixWorld(true); return hb.getWorldPosition(out); }
function adSettleFlip() { const F = player.aflip; if (F && !F.finish && !F.fast) { F.fast = 1; F.settle = 1; F.tgt = Math.round(F.th / 6.283) * 6.283; } }
// a drop was let go: held (aimed -- the caller throws now, from the hand) or quick (fire(start) runs at the flick frame)
function adRelease(quick, fire) { if (!AD.on || !model || player.grounded) return fire(null);
  AD.ft = 0; AD.quick = quick; if (quick) { adSettleFlip(); AD.pend = fire; } else fire(adHand(_adV)); }
function airDropPose(dt) { const P = player, aim = typeof AIRNADE !== 'undefined' && AIRNADE.on;
  { const hold = aim || airArcHeld(); if (hold && !AD.was) adSettleFlip(); AD.was = hold; } /* the drop ring or the ARC+DOWN aim: any flip settles */
  if (AD.ft >= 0) { AD.ft += dt; if (AD.pend && AD.ft >= AD.qRel) { const f = AD.pend; AD.pend = null; f(adHand(_adV)); } if (AD.ft > (AD.quick ? .3 : AD.flick + .1)) AD.ft = -1; }
  const arcU = airArcHeld() ? AIRG.u : 0, want = AD.on && !P.grounded && !P.kd && !selecting && (aim || arcU > .02 || (AD.ft >= 0 && (!AD.quick || AD.ft < .16)));
  AD.k = damp(AD.k, want ? (aim || AD.ft >= 0 ? 1 : arcU) : 0, want ? (AD.quick ? AD.qIn : AD.rateIn) : AD.rateOut, dt); if (P.grounded) AD.k = 0;
  if (AD.k < .005 || !model || P.aflip || P.mel) return; const B = wrBones(), rc = RECS[charId]; if (!B || !rc) return;
  const k = thEase(clamp(AD.k, 0, 1)), sw = Math.sin(clock * 8.2) * .03 * (aim ? 1 : 0); /* the hover sway */
  gravDir(_thF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))); gravDir(_thU.set(0, 1, 0)); _thR.crossVectors(_thF, _thU);
  model.updateMatrixWorld(true);
  /* the flick: 0 -> .35 of AD.flick a little lift, then the hand snaps down + forward */ const fl = AD.ft < 0 ? 0 : AD.ft < AD.flick * .35 ? -.4 * AD.ft / (AD.flick * .35) : AD.ft < AD.flick ? -.4 + 1.4 * (AD.ft - AD.flick * .35) / (AD.flick * .65) : 1;
  for (const [n, s] of [['LeftUpLeg', 1], ['RightUpLeg', 1]]) thRotW(B[n], _thR, AD.thigh * k * (n[0] === 'L' ? 1 : .8)); /* knees up a little */
  for (const n of ['LeftLeg', 'RightLeg']) thRotW(B[n], _thR, AD.shin * k);
  thRotW(B.Hips, _thR, -AD.hip * k);
  for (const bn of [rc.spine, rc.spine1, spine2]) thRotW(bn, _thR, -(AD.bend + sw) * k / 3); /* bent over */
  if (rc.head) thRotW(rc.head, _thR, -AD.head * k);
  const put = (sh, f, r, u) => _thT.copy(sh).addScaledVector(_thF, f).addScaledVector(_thR, r).addScaledVector(_thU, u);
  const pole = (f, r, u) => _thP.set(0, 0, 0).addScaledVector(_thF, f).addScaledVector(_thR, r).addScaledVector(_thU, u).normalize();
  B.RightArm.getWorldPosition(_thS); wrLimb(B.RightArm, B.RightForeArm, B.RightHand, put(_thS, .3 + .18 * Math.max(0, fl), -.06, -.5 - .2 * fl + sw), pole(-.35, .65, .2), k);
  B.LeftArm.getWorldPosition(_thS); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, put(_thS, .08, -.55, -.18 - sw), pole(-.4, -.2, -.85), k);
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { AD, adTest: { down() { airNadeDown('key'); AIRNADE.t0 -= 1000; }, up() { airNadeUp(); }, tap() { nadeCd = 0; gbDrop(); } } }); }, 0); /* debug handles */
// ---------------------------------------------------------------- COOKED FUSE (his: "press and hold the button to initiate a bomb, and while you're holding it, it should
// start blinking -- three stages ... get it closest to red and let go ... if you're high up you can time it so when you let go it falls and explodes right on a guy
// ... a guy flying in the air: if you drop a grenade on him it just bounces off him"). A HOLD of the grenade (RB / G held, the touch button's drag aim, the grenade
// weapon's own aim, the air drop aim) lights the fuse: COOK.t runs from the hold's start, through the release, until the grenade leaves her hand -- it flies
// with what is LEFT (COOK.F - t), so a well-read release bursts in mid-air. A quick tap starts it at the release with the full COOK.F (the air quick drop keeps
// its short bomb-jump fuse). Three stages by COOK.t / F: GREEN -> YELLOW -> RED -- a band of light round the grenade in her hand that blinks faster and a short
// arc spinning round it, the aim ring (the ground reticle / the air landing ring) in the stage colour, pulsing quicker, the thrown grenade's LED in it, and a
// tick that speeds up. Held to the end (COOK OVERCOOK): HURT -- it goes off in her hand (a small blast, a hit on her, a knockback); SAFE THROW -- she lets go
// on her own COOK.safe s before the end. Perf PLAYER & MOVES: FUSE TIME (santa.cookFuse), COOK OVERCOOK (santa.cookOver). STICKY / power-orb grenades: untouched.
const COOK = { after: true, F: 2.8, over: 'HURT', safe: .3, t: 0, armed: false, held: false, tick: 0, cols: [0x3aff7a, 0xffd23a, 0xff2a20], beep: [880, 1100, 1450] };
try { if (localStorage.getItem('santa.cookAfter') === '0') COOK.after = false; } catch (e) {}
try { const a = parseFloat(localStorage.getItem('santa.cookFuse')), b = localStorage.getItem('santa.cookOver'); if (isFinite(a)) COOK.F = a; if (b === 'HURT' || b === 'SAFE THROW') COOK.over = b; } catch (e) {}
setTimeout(() => { smNumRow('FUSE TIME', () => COOK.F, v => { COOK.F = +v.toFixed(2); }, 1.5, 5, .1, v => v.toFixed(1) + ' s', 'santa.cookFuse');
  const b = document.createElement('button'), draw = () => { b.textContent = 'COOK OVERCOOK: ' + COOK.over; }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COOK.over = COOK.over === 'HURT' ? 'SAFE THROW' : 'HURT'; try { localStorage.setItem('santa.cookOver', COOK.over); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b);
  const b2 = document.createElement('button'), draw2 = () => { b2.textContent = 'FUSE TICK AFTER THROW: ' + (COOK.after ? 'ON' : 'OFF'); }; draw2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COOK.after = !COOK.after; try { localStorage.setItem('santa.cookAfter', COOK.after ? '1' : '0'); } catch (er) {} draw2(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b2); }, 0);
const cookStage = f => f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
// the light on the grenade in her hand: a band round its waist + a short arc spinning round it (both shaped, additive)
const COOKFX = (() => { const g = new THREE.Group(), mk = (geo, op) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COOK.cols[0], transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const band = mk(new THREE.TorusGeometry(.145, .02, 6, 36), 1), arc = mk(new THREE.TorusGeometry(.2, .022, 5, 18, 1.4), .95); band.rotation.x = Math.PI / 2; arc.rotation.x = Math.PI / 2;
  g.add(band, arc); g.visible = false; handNade.add(g); return { g, band, arc }; })();
// called where a cooked-able grenade is made: quickFull = a throw (a tap = the full fuse)
function cookApply(G, quickFull) { if (!G || G.sticky || G.kind) { COOK.armed = false; COOK.t = 0; return; }
  if (COOK.armed) G.fuse = Math.max(.05, COOK.F - COOK.t); else if (quickFull) G.fuse = COOK.F; else { COOK.t = 0; return; }
  G.cookF = COOK.F; if (G.led) G.led.material = G.led.material.clone(); COOK.armed = false; COOK.t = 0; }
function cookHeld() { if (typeof gb !== 'undefined' && gb && gb.sling) return false; /* (12d) a slingshot pull never cooks: it can't go off in her hand */ return !!(QN.held || (typeof gb !== 'undefined' && gb && (gb.stick || gb.air)) || (weapon() === 'grenade' && nadeShown) || (typeof AIRNADE !== 'undefined' && AIRNADE.on)); }
function cookTick(dt) { const P = player, held = cookHeld() && !selecting && !P.kd && STICK.mode === 'BOUNCE' && !CHARGES[0]; /* (1111) only the TIMED grenade cooks */
  if (held && !COOK.held) { COOK.t = 0; COOK.armed = true; COOK.tick = 0; } COOK.held = held;
  if (COOK.armed) { COOK.t += dt; if (!held && !P.nadePend && !(typeof AD !== 'undefined' && AD.pend) && COOK.t > COOK.F + .5) { COOK.armed = false; COOK.t = 0; } } /* a hold let go without a throw: out */
  const f = COOK.armed ? clamp(COOK.t / COOK.F, 0, 1) : 0, st = cookStage(f), col = COOK.cols[st];
  // the hold: the light, the ring, the tick
  COOKFX.g.visible = COOK.armed && held && handNade.visible;
  if (COOK.armed && held) { const rate = 2.2 + 16 * f * f, on = Math.sin(clock * rate * 6.283) > -.2;
    COOKFX.band.material.color.setHex(col).multiplyScalar(on ? 1.3 : .25); COOKFX.arc.material.color.setHex(col).multiplyScalar(1.2); /* (not over ~1.3: a yellow bloomed to white) */ COOKFX.arc.rotation.z += dt * (6 + 30 * f);
    NG.col.setHex(col); if (typeof AIRNADE !== 'undefined' && AIRNADE.ring) { AIRNADE.ring.material.color.setHex(col).multiplyScalar(on ? 1.4 : .8); AIRNADE.ring.scale.multiplyScalar(1 + .12 * (on ? 1 : 0) * f); }
    COOK.tick -= dt; if (COOK.tick <= 0) { COOK.tick = .44 - .36 * Math.pow(f, 1.3); sfxBeep(COOK.beep[st], .5 + .3 * f); }
    if (COOK.t >= COOK.F - (COOK.over === 'SAFE THROW' ? COOK.safe : 0)) cookOver(); }
  else if (COOK.wasRing) { const k = CHARGES[0]; NG.col.set(k ? ORB_KINDS[k].a : 0x7dffd8); if (typeof AIRNADE !== 'undefined' && AIRNADE.ring) AIRNADE.ring.material.color.setRGB(.4, 2.2, 2.6); }
  COOK.wasRing = COOK.armed && held;
  // the thrown ones: the LED in the stage of what is left
  // (his: "when you let go, they stop. Wouldn't they just keep going until they explode?") FUSE TICK AFTER THROW: the thrown one keeps the cook -- its band + LED
  // blink in the stage of its REMAINING fuse on the same speeding-up curve, and the tick sounds from it (the same interval curve + per-stage pitch, quieter with
  // distance), timed off its real fuse to the burst
  for (const G of grenades) { if (!G.cookF || !G.led) continue; const g = clamp(1 - G.fuse / G.cookF, 0, 1), gs = cookStage(g), gc = COOK.cols[gs];
    if (!COOK.after) { G.led.material.color.setHex(gc).multiplyScalar(1.6); if (G.cband) G.cband.visible = false; continue; }
    const on = Math.sin(clock * (2.2 + 16 * g * g) * 6.283) > -.2; G.led.visible = on; G.led.material.color.setHex(gc).multiplyScalar(on ? 1.8 : .4);
    if (!G.cband) { G.cband = new THREE.Mesh(COOKFX.band.geometry, COOKFX.band.material.clone()); G.cband.rotation.x = Math.PI / 2; G.m.add(G.cband); }
    G.cband.visible = true; G.cband.material.color.setHex(gc).multiplyScalar(on ? 1.3 : .25);
    G.ctk = (G.ctk ?? 0) - dt; if (G.ctk <= 0) { G.ctk = .44 - .36 * Math.pow(g, 1.3); const d = G.m.position.distanceTo(P.pos), k = Math.pow(clamp(1 - d / 32, 0, 1), 2); if (k > .02) sfxBeep(COOK.beep[gs], (.5 + .3 * g) * k); if (window.CKLOG) window.CKLOG.push([+G.fuse.toFixed(3), gs]); } }
}
// the end of the fuse while still held
function cookOver() { const P = player;
  if (COOK.over === 'SAFE THROW') { /* she lets go herself: the same release the button would give */
    if (typeof AIRNADE !== 'undefined' && AIRNADE.on) { AIRNADE.btn = null; if (typeof gb !== 'undefined' && gb) gb.air = false; airNadeRelease(); }
    else { if (typeof gb !== 'undefined' && gb && gb.stick) { gbTarget(gb); gb.stick = false; gsShow(false); } QN.held = false; quickNade(); }
    return; }
  /* HURT: it goes off in her hand */ const hb = handBone(), at = hb ? hb.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(P.pos.y + 1.2);
  COOK.armed = false; COOK.t = 0; QN.held = false; QN.key = false; if (typeof AIRNADE !== 'undefined') { AIRNADE.on = false; AIRNADE.btn = null; if (AIRNADE.ring) AIRNADE.ring.visible = false; }
  if (typeof gb !== 'undefined' && gb) { if (gb.stick) gsShow(false); gb = null; } nadeCd = .9; P.nadePend = null;
  explode(at, 1.7, .55, .6, false, 'boom'); const back = gravDir(new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)));
  P.vel.x += back.x * 7; P.vel.z += back.z * 7; P.vel.y = Math.max(P.vel.y, 5); P.grounded = false; P.blastT = .4; P.hitT = .55; P.hitN = (P.hitN || 0) + 1; P.hitDmg = Math.max(P.hitDmg || 0, 1);
  shk('misc', .35); haptic(45); }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { COOK, cookTick }); }, 0);
// ---------------------------------------------------------------- AIR GRENADE AIM: ARC+DOWN (his: "you press and hold on the grenade, so you can still throw the grenade
// normally ... she still does the flying float and the little arc comes out and you can move it around -- but if you bring your thumb to the down position, the arc
// will come closer and then go to the straight-down position. So you can do both"). In the air (AIRNADE.mode DROP), a HELD grenade opens the ground throw's own
// aim instead of the drop ring: the touch button's drag (06 gbOpen / gbTarget -- up = out to GREN.max, neutral = the middle, full DOWN = 0 m: straight down
// under her) or a held RB / G (the crosshair's point, AIRNADE.arc). She hangs on her jet feet the whole time (09 airNadeHang), and her pose blends from the
// cocked throw to the hunched AIR DROP pose by how far the arc is pulled in (AIRG.u: 1 at 0 m .. 0 at GREN.min); a release throws along the arc with the
// cooked fuse (a pulled-in one with the drop flick). The quick tap stays the instant bomb-jump drop. Perf PLAYER & MOVES: AIR GRENADE AIM ARC+DOWN /
// DOWN ONLY (santa.airGren; DOWN ONLY = the build-677 drop ring).
const AIRG = { mode: 'ARC+DOWN', u: 0, uRel: 0, cu: 0 }; /* cu: the CAMERA's pull-in (0 at the neutral arc .. 1 at straight down): 10 eases the down-shot tip by it (P.dropBend) */
try { if (localStorage.getItem('santa.airGren') === 'DOWN ONLY') AIRG.mode = 'DOWN ONLY'; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'AIR GRENADE AIM: ' + AIRG.mode; }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRG.mode = AIRG.mode === 'ARC+DOWN' ? 'DOWN ONLY' : 'ARC+DOWN'; try { localStorage.setItem('santa.airGren', AIRG.mode); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
function airArcOn() { const P = player; return AIRG.mode === 'ARC+DOWN' && !P.grounded && GF.kind === 'flat' && typeof AIRNADE !== 'undefined' && AIRNADE.mode === 'DROP'; }
function airArcHeld() { return airArcOn() && QN.held && ((typeof gb !== 'undefined' && gb && gb.stick) || !!AIRNADE.arc); }
// how far the arc is pulled in (from the aim point she will throw to), every frame
function airArcTick() { const P = player; if (!airArcHeld()) { AIRG.u = damp(AIRG.u, 0, 8, player.dtLast || .016); AIRG.cu = 0; return; }
  const T = TPS.tgt; const d = T ? Math.hypot(T.x - P.pos.x, T.z - P.pos.z) : GREN.min; AIRG.u = clamp(1 - d / GREN.min, 0, 1); { const c = clamp(1 - d / ((GREN.min + GREN.max) / 2), 0, 1); AIRG.cu = c * c * (3 - 2 * c); } }
function airArcRelease() { AIRG.uRel = airArcHeld() ? AIRG.u : 0; if (AIRG.uRel > .5 && typeof AD !== 'undefined' && AD.on) { AD.ft = 0; AD.quick = false; } }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { AIRG, airArcHeld }); }, 0);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { gbTest: { open(ky) { gb = { id: -7, t0: performance.now() - 1000, cx: 0, cy: 0, kx: 0, ky, stick: false, out: false }; gbOpen(); }, set(ky) { if (gb) gb.ky = ky; },
  end() { gbEnd({ pointerId: -7, type: 'pointerup', preventDefault() {}, stopPropagation() {} }); } } }); }, 0); /* debug: the touch grenade button */
// ---------------------------------------------------------------- WALL LAUNCH SMASH (his: "when you're running up a wall and you do the swipe-up that launches you, you flip
// and land on top -- sometimes there's a LIP. Make the swipe-up like the melee smashes: if there's something blocking your vertical travel, you'll actually break
// through it"). The lip pop (07b wrPop) calls wlsStart; while she RISES (P.wrVault, vel up) each frame a cylinder WLS.r m round her, from her chest to just over her
// head (a little ahead of her climb), is carved like the melee's blade: debris, the collapse of what hangs on it, the stone / metal impact, a shake. Only what is IN
// THE WAY: blocks above the roof's surface (a parapet, a cornice), or blocks below it that stick out over her (an overhang, on her side of the face) -- never the
// roof slab she lands on, never the wall she ran up. The launch gets an upward slash (the smash swipe sheet, turned up) and the hit flare where it breaks.
// Perf PLAYER & MOVES: WALL LAUNCH SMASH ON / OFF (santa.wlSmash).
const WLS = { on: true, r: 1, cap: 28, act: null };
try { if (localStorage.getItem('santa.wlSmash') === '0') WLS.on = false; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'WALL LAUNCH SMASH: ' + (WLS.on ? 'ON' : 'OFF'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WLS.on = !WLS.on; try { localStorage.setItem('santa.wlSmash', WLS.on ? '1' : '0'); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
function wlsStart(P, L) { if (!WLS.on) return; WLS.act = { t: 0, top: L.top, nx: L.nx, nz: L.nz, x: P.pos.x, z: P.pos.z, n: 0, hit: false };
  const up = gravDir(new THREE.Vector3(0, 1, 0)); smashSheet(smSwipe(), P.pos.clone().addScaledVector(up, 1.6), { dir: up, mode: 'bill', size: 2.2, fps: 34 }); /* the upward slash */ }
function wlsTick(dt) { const A = WLS.act, P = player; if (!A) return; A.t += dt;
  if (!WLS.on || !P.wrVault || A.t > 1.2 || P.vel.y <= 0 || P.grounded || GF.kind !== 'flat') { WLS.act = null; return; }
  const y0 = P.pos.y + .9, y1 = P.pos.y + HEIGHT + .35 + Math.max(0, P.vel.y) * .06, R = WLS.r, fx = -A.nx, fz = -A.nz; /* fx, fz: into the wall */
  const touched = new Set(), at = new THREE.Vector3(); let cut = 0, metal = 0;
  for (let jj = Math.floor(y0 / CELL); jj <= Math.floor(y1 / CELL); jj++) for (let ii = Math.floor((P.pos.x - R) / CELL); ii <= Math.floor((P.pos.x + R) / CELL); ii++) for (let kk = Math.floor((P.pos.z - R) / CELL); kk <= Math.floor((P.pos.z + R) / CELL); kk++) {
    if (cut >= WLS.cap) break; const cl = cells.get(key(ii, jj, kk)); if (!cl) continue;
    const x = (ii + .5) * CELL, y = (jj + .5) * CELL, z = (kk + .5) * CELL; if (Math.hypot(x - P.pos.x, z - P.pos.z) > R + CELL * .3) continue;
    const s = (x - P.pos.x) * fx + (z - P.pos.z) * fz; /* how far into the wall the cell sits from her */
    if (!(y > A.top + .02 || s < HALF - CELL * .3)) continue; /* the roof slab + the wall itself stay: only a parapet / cornice above the top, or an overhang over her */
    touched.add(cl.sid); if (cellSurf(cl) === 'metal') metal++;
    spawnDebris(x, y, z, (x - P.pos.x) * rand(3, 6) + rand(-1.5, 1.5), rand(4, 8), (z - P.pos.z) * rand(3, 6) + rand(-1.5, 1.5), cl.color, CELL * rand(.3, .55), rand(2, 4), 6, cl.fam); removeCell(cl); cut++; at.set(x, y, z); }
  if (cut < WLS.cap) { const vn = voxMelee(new THREE.Vector3(P.pos.x, P.pos.y + HEIGHT + .2, P.pos.z), R * .8, null, 8); if (vn) { cut += vn; at.set(P.pos.x, P.pos.y + HEIGHT + .2, P.pos.z); } }
  if (window.WLOGON) (window.WLOG = window.WLOG || []).push([+A.t.toFixed(3), +P.pos.y.toFixed(2), +y0.toFixed(2), +y1.toFixed(2), cut]);
  if (!cut) return; if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); }
  A.n += cut; shk('melee', A.hit ? .18 : .3); haptic(A.hit ? 12 : 26); sfxImpact(metal * 2 > cut ? 'metal' : 'stone', !A.hit || cut >= 4, 1);
  if (!A.hit) { A.hit = true; smashSheet(smHit(), at.clone(), { size: SMSHEET[smHit()].size * .9 }); HST.t = Math.max(HST.t, .05); } }
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { WLS }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.wlsTest = { build() { const P = player, i0 = Math.floor(P.pos.x / CELL), k0 = Math.floor(P.pos.z / CELL), sid = nextSid++, S = { wall: [], over: [], para: [] };
    P.pos.x = (i0 + .5) * CELL; P.pos.z = (k0 + 1) * CELL - HALF - .03; P.pos.y = 0; P.vel.set(0, 0, 0); P.yaw = 0; /* flush at the face, as on a wall run */
    for (let i = i0 - 3; i <= i0 + 3; i++) { for (let k = k0 + 1; k <= k0 + 6; k++) for (let j = 0; j < 8; j++) { addCell(i, j, k, 0x8a7a9a, sid); S.wall.push([i, j, k]); }
      for (const j of [6, 7]) { addCell(i, j, k0, 0x7a6a8a, sid); S.over.push([i, j, k0]); }
      for (const j of [8, 9]) for (const k of [k0 + 1, k0 + 2]) { addCell(i, j, k, 0x9a6a6a, sid); S.para.push([i, j, k]); } }
    cellsDirty(); this.S = S; this.i0 = i0; this.k0 = k0; return { top: 8 * CELL, cells: S.wall.length + S.over.length + S.para.length }; },
  launch() { const P = player; P.grounded = false; P.vel.set(0, 0, 0); return wrPop(P, { nx: 0, nz: -1, t: WR.time, top: 8 * CELL }, false); },
  gone() { const P = player, i0 = Math.floor(P.pos.x / CELL); const g = a => a.filter(([i, j, k]) => !cells.has(key(i, j, k))).map(([i, j, k]) => [i - this.i0, j, k - this.k0].join(',')).join(' '); return { wall: g(this.S.wall), over: g(this.S.over), para: g(this.S.para) }; },
  count() { const c = a => a.filter(([i, j, k]) => cells.has(key(i, j, k))).length; return { wall: c(this.S.wall) + '/' + this.S.wall.length, overhang: c(this.S.over) + '/' + this.S.over.length, parapet: c(this.S.para) + '/' + this.S.para.length }; } }; }, 0);
// (his: the pistol SNAPPED down after shooting) Perf PLAYER & MOVES: PISTOL LOWER SPEED -- the one-hand pistol's ease out of the aim (09 OH.down; lower = slower)
setTimeout(() => { try { smNumRow('PISTOL LOWER SPEED', () => OH.down, v => { OH.down = +v.toFixed(1); }, 1, 12, .5, v => v.toFixed(1) + (v <= 4 ? ' (gentle)' : v >= 8 ? ' (old, quick)' : ''), 'santa.ohdown'); } catch (e) {} }, 0);
