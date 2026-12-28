// THE ARCADE STYLE of his blows (Colin, Dec 25: "initial pose, tween pose with lurch forward and smear, ending at the enemy and hit pause and clank, then recoil"). Poses, not a movement: act/arcade.py draws eight a blow.
//   START  the moment the thumb goes up, on the very next picture, and held as long as the thumb is there (a hold goes on into the wound-up one)
//   LURCH  the thumb lifts: he shoots to whoever stands there in LURCH seconds, two poses, his back drawn out behind him (body.js uSmear)
//   CONTACT  exactly there, stretched as far as he goes; everything stands still (STILL). From here on the next blow cuts straight in
//   RECOIL  springs back into a stance out of which he can do anything; a weapon runs on past him to where the next blow starts, and sinks if none comes (AFTER.sink)
// Only the pose goes in steps; where he is and what the camera sees move smoothly. How he fights before: ?melee=smooth, or santa.melee = 'smooth' in localStorage (STYLE.set).
//   const K = arcade(H, act, X): X = what fight.js lends: { seek, heading, meet, FX, say }.  K.next(name, k, big, to) = the start pose; q.go = true: off he goes; K.step(q, dt)
import * as T from 'three';
import { damp, clamp, turn, RUN } from './moves.js';
import { trial } from '../menu.js';
const KEY = 'santa.melee', ask = typeof location !== 'undefined' && new URLSearchParams(location.search).get('melee'); let kept = null; try { kept = localStorage.getItem(KEY); } catch (e) {}
export const STYLE = { now: /^(smooth|arcade)$/.test(ask) ? ask : kept === 'smooth' ? 'smooth' : 'arcade', set(s) { STYLE.now = s; try { localStorage.setItem(KEY, s); } catch (e) {} } };
// act: its poses. near: metres between the two middles, less the other's, at the contact. side: which way the other one is bent, 1 = to his left. line: the stroke, from, bulge, to (x to his left, y up, z forward, metres from where he will stand)
export const ARC = {
  hook:  { act: 'k_hook', near: .72, side: 1, line: [[-.95, 1.35, -.1], [-.35, .15, .95], [.6, 1.1, 1.0]] },
  left:  { act: 'k_back', near: .68, side: -1, line: [[.55, 1.35, .75], [.2, .1, .8], [-1.15, 1.3, .35]] },
  spin:  { act: 'k_spin', near: .74, side: -1 },
  belly: { act: 'k_belly', near: .52, side: 0, last: true },
  // the hat off his head and across somebody's face (hatlife.js), in place of the third or the fourth
  slap:  { act: 'k_hook', near: .98, side: 1, line: [[-.95, 1.35, -.1], [-.35, .15, .95], [.6, 1.1, 1.0]] },
  slapB: { act: 'k_hook', near: .98, side: 1, last: true, line: [[-.95, 1.35, -.1], [-.35, .15, .95], [.6, 1.1, 1.0]] },
  giant: { act: 'k_giant', near: 1.02, side: 1, last: true, line: [[-.95, 1.6, -.6], [-.4, .7, .6], [.05, 1.15, 1.9]] },
  haymaker: { act: 'k_haymaker', near: .92, side: 1, last: true, line: [[-.8, 1.7, -.2], [-.3, .5, .6], [.1, 1.05, 1.5]] },
  // cane and bell. fx: the kind of stroke (assets/fx/strike.js)
  sweep:  { act: 'c_sweep', near: 1.2, side: 1, fx: 'sweep', line: [[-1.7, 1.5, -.3], [-.3, 0, 1.2], [1.2, .85, 1.3]] },
  sweepL: { act: 'c_back', near: .9, side: -1, fx: 'sweepL', line: [[1.3, 1.45, .3], [.3, 0, 1.1], [-1.7, 1.0, .6]] },
  spinC:  { act: 'c_spin', near: 1.15, side: 1, spin: 1.9, ccw: true },
  smash:  { act: 'c_smash', near: 1.2, side: 'above', last: true, fx: 'smash', line: [[0, 2.7, -.7], [0, 1.1, 1.3], [0, .4, 1.9]] },
  smashB: { act: 'e_smash', near: 1.2, side: 'above', last: true, fx: 'smash', line: [[0, 2.7, -.7], [0, 1.1, 1.3], [0, .4, 1.9]] },
  // bat and four-by-four (act/timber.py)
  crack:  { act: 'l_crack', near: 1.12, side: 1, fx: 'hook', line: [[-1.3, 1.6, -.1], [-.3, .05, 1.1], [1.0, 1.0, 1.1]] },
  crackL: { act: 'l_crackL', near: 1.05, side: -1, fx: 'hook', line: [[1.15, 1.4, .3], [.3, 0, 1.1], [-1.35, 1.1, .5]] },
  bash:   { act: 'l_smash', near: 1.2, side: 'above', last: true, fx: 'haymaker', line: [[0, 2.7, -.7], [0, 1.1, 1.3], [0, .4, 1.9]] },
  homer:  { act: 'l_homer', near: 1.3, side: 1, last: true, fx: 'haymaker', line: [[-1.7, 1.1, -.7], [-.4, -.1, 1.7], [1.5, 1.9, .1]] },
  // in the air
  swat:    { act: 'a_sweep', near: .72, side: 1, line: [[-.95, 1.35, -.1], [-.35, .15, .95], [.6, 1.1, 1.0]] },
  swatL:   { act: 'a_back', near: .68, side: -1, line: [[.55, 1.35, .75], [.2, .1, .8], [-1.15, 1.3, .35]] },
  hammer:  { act: 'a_smash', near: .8, side: 'above', last: true, fx: 'hammer', line: [[0, 2.2, 0], [0, .7, 1.1], [0, .5, 1.1]] },
  sweepA:  { act: 'a_sweep', near: 1.15, side: 1, fx: 'sweep', line: [[-1.7, 1.5, -.3], [-.3, 0, 1.2], [1.2, .85, 1.3]] },
  sweepLA: { act: 'a_back', near: 1.1, side: -1, fx: 'sweepL', line: [[1.3, 1.45, .3], [.3, 0, 1.1], [-1.7, 1.0, .6]] },
  smashA:  { act: 'a_smash', near: 1.15, side: 'above', last: true, fx: 'smash', line: [[0, 2.7, -.7], [0, 1.1, 1.3], [0, .4, 1.9]] } };
// with a gun: held by its middle, it hits with its muzzle end
Object.assign(ARC, {
  gun:     { act: 'g_sweep', near: 1.2, side: 1, fx: 'sweep', line: [[-1.7, 1.5, -.3], [-.3, 0, 1.2], [1.2, .85, 1.3]] },
  gunL:    { act: 'g_back', near: 1.0, side: -1, fx: 'sweepL', line: [[1.3, 1.45, .3], [.3, 0, 1.1], [-1.6, 1.0, .6]] },
  gunS:    { act: 'g_smash', near: 1.2, side: 'above', last: true, fx: 'smash', line: [[0, 2.6, -.6], [0, 1.0, 1.3], [0, .4, 1.8]] },
  gunA:    { act: 'g_sweepA', near: 1.1, side: 1, fx: 'sweep', line: [[-1.7, 1.5, -.3], [-.3, 0, 1.2], [1.2, .85, 1.3]] },
  gunLA:   { act: 'g_backA', near: .95, side: -1, fx: 'sweepL', line: [[1.3, 1.45, .3], [.3, 0, 1.1], [-1.6, 1.0, .6]] },
  gunSA:   { act: 'g_smashA', near: 1.1, side: 'above', last: true, fx: 'smash', line: [[0, 2.6, -.6], [0, 1.0, 1.3], [0, .4, 1.8]] } });
// the boxing gloves: each is half a metre long before his fist, and shoots out a hand's breadth more when it meets
Object.assign(ARC, {
  gJab:    { act: 'b_jab', near: 1.42, side: 0, line: [[.5, 1.25, .2], [.25, .15, .7], [0, 1.3, 1.7]] },
  gCross:  { act: 'b_cross', near: 1.52, side: 1, line: [[-.6, 1.3, .1], [-.3, .15, .7], [0, 1.25, 1.8]] },
  gHook:   { act: 'b_hook', near: 1.2, side: -1, line: [[1.4, 1.5, -.2], [.5, .15, 1.3], [-1.0, 1.15, 1.2]] },
  gUpper:  { act: 'b_upper', near: .85, side: 'above', last: true, line: [[-.5, .3, .2], [-.2, .1, 1.2], [.05, 2.5, .5]] },
  gJabA:   { act: 'b_jabA', near: 1.32, side: 0, line: [[.5, 1.25, .2], [.25, .15, .7], [0, 1.3, 1.6]] },
  gCrossA: { act: 'b_crossA', near: 1.37, side: 1, line: [[-.6, 1.3, .1], [-.3, .15, .7], [0, 1.25, 1.7]] },
  gHammer: { act: 'b_hammer', near: .95, side: 'above', last: true, fx: 'hammer', line: [[0, 2.4, 0], [0, .8, 1.3], [0, .5, 1.3]] } });
// ONE IN EACH HAND (docs/HANDS.md, "What the second hand is FOR"; Colin, Dec 26: "a 1-2, slightly offset, so there was a purpose to having two"). Each hand has its own job; only the last blow of a string may use both at once.
// duo: the other hand's blow, lag seconds after the first one, with its own stroke, contact and pause. Its act has two pictures more: 4, 5 the first contact and the other hand on its way, 6 the second contact, from there on everything two later
Object.assign(ARC, {
  // cane and bell: the cane reaches out, catches him and pulls him in, the bell comes down on him; the cane takes his legs away; the bell with everything
  pHook:   { act: 't_hook', near: 1.6, side: 0, line: [[-.9, 1.0, .1], [-.3, .1, 1.0], [.25, 1.2, 1.9]], duo: { lag: .12, side: 'above', fx: 'smash', line: [[.35, 2.4, -.5], [.2, .9, 1.0], [0, .5, 1.4]] } },
  pLegs:   { act: 't_legs', near: 1.2, side: 1, fx: 'sweep', line: [[-1.7, .8, -.3], [-.3, -.1, 1.2], [1.2, .35, 1.3]] },
  pBell:   { act: 't_bell', near: 1.15, side: 'above', last: true, fx: 'smash', line: [[.35, 2.7, -.7], [.2, 1.1, 1.3], [.1, .4, 1.9]] },
  // two canes: the right one low, the left one high; then the other way round; the last one catches both his legs and pulls
  cTwo:    { act: 't_two', near: 1.25, side: 1, fx: 'sweep', line: [[-1.7, .8, -.3], [-.3, -.1, 1.2], [1.2, .35, 1.3]], duo: { lag: .1, side: 1, fx: 'sweep', line: [[-.9, 1.9, .5], [-.1, .1, 1.2], [1.6, 1.5, .6]] } },
  cYank:   { act: 't_yank', near: 1.25, side: 0, last: true, two: true, fx: 'sweep', line: [[-1.5, .7, .1], [-.7, -.1, 1.2], [.2, .3, 1.7]] },
  // two bells: slow; one from the side, the other down on him, then his head between them
  bDing:   { act: 't_ding', near: 1.15, side: 1, fx: 'sweep', line: [[-1.7, 1.1, -.3], [-.3, 0, 1.2], [1.2, 1.1, 1.3]], duo: { lag: .15, side: 'above', fx: 'smash', line: [[.35, 2.5, -.6], [.2, 1.0, 1.1], [0, .5, 1.5]] } },
  bClap:   { act: 't_clap', near: 1.05, side: 'above', last: true, two: true, fx: 'sweep', line: [[-1.7, 1.5, -.1], [-.9, .1, 1.1], [-.1, 1.6, 1.3]] },
  // in the air: one hand, the other hand, both down
  tAir:    { act: 't_airA', near: 1.1, side: 1, fx: 'sweep', line: [[-1.7, 1.4, -.3], [-.3, 0, 1.2], [1.2, .85, 1.3]] },
  tSmashA: { act: 't_smashA', near: 1.1, side: 'above', last: true, two: true, fx: 'smash', line: [[-.35, 2.7, -.7], [-.2, 1.1, 1.3], [-.3, .4, 1.9]] } });
ARC.spin.spin = 1.35;
// the thing is in his left hand: the whole blow seen in a mirror (docs/HANDS.md)
const other = ([x, y, z]) => [-x, y, z], OTHER = {}, FXO = { sweep: 'sweepL', sweepL: 'sweep' }, turned = R => ({ ...R, side: typeof R.side === 'number' ? -R.side : R.side, line: R.line?.map(other), fx: FXO[R.fx] || R.fx, ...(R.duo ? { duo: turned(R.duo) } : {}) });
export const mirrored = act => act.endsWith('_') ? act.slice(0, -1) : act + '_';
const mirror = n => OTHER[n] ||= { ...turned(ARC[n]), act: mirrored(ARC[n].act), left: !ARC[n].left };
Object.assign(ARC, { cTwoL: mirror('cTwo'), tAirL: mirror('tAir') });
// a turn on the spot leaves a thin stroke behind the fist or the crook, never a closed ring before him; gone so many seconds after the contact, or when the next blow begins
const ROUND = { after: .1, y: 1.12 };
// in the air: hang = he sinks no faster while the start pose stands, v = up or down to the other one at most
// hop, miss: up so fast after a blow that hit, or didn't (the rest HOVER in fight.js does)
const SKY = { hang: 1.2, v: 17, hop: 1.1, miss: .1 };
// cock: so long the start pose stands at least. v: metres a second of the lurch, T: between so many seconds. free: metres when nobody is there, free0: seconds for them
const LURCH = { cock: .032, v: 26, T: [.064, .15], free: 1.25, free0: .075, big: .6, smear: .85, stretch: .2 };
// seconds everything stands still: a blow, the last of a string, a big one at full charge
export const STILL = { hit: .09, last: .15, full: .18 };
// after it: hold = the contact pose, hit / miss = until the next may begin, back = springing back, back0 = when it met nobody, end = the ready stance before he goes on as he was; sink = with a weapon instead: it sinks by its weight, a step to catch him, shoulders down (poses 7 to 9), and any thumb cuts it short; push: metres a second he bounces off
const AFTER = { hold: .035, hit: .01, miss: .07, back: .12, back0: .2, end: .06, sink: .3, push: 1.5, lens: .045 };
// a heavy gun: the start pose stands that much longer, the next blow may begin later, he springs back slower
// light: a hand gun is as quick as a fist, that much of it the other way
export const HEAVY = { cock: .034, hit: .055, back: 1.35, light: -.6 };
const F = i => i / 30;
// the pause menu's small picture: his fist, with the star = arcade, without = as before
const fist = ({ area }, on) => (on ? area('M50 6 L58 27 L78 14 L73 36 L95 40 L76 52 L90 71 L67 67 L64 90 L49 73 L33 89 L31 66 L9 70 L24 51 L5 38 L28 36 L23 14 L42 27 Z', '#e9ae3c', 3.5) : '') + area('M30 62 L30 45 C30 37 39 36 41 41 C42 34 51 33 53 39 C55 33 63 34 64 40 C67 36 74 39 73 46 L72 60 C71 70 62 74 52 74 C40 75 31 72 30 62 Z', '#b84634', 4) + area('M34 73 h33 v11 h-33 Z', '#f1ead2', 3.5);
export function arcade(H, A, X) {
  const { P, B } = H, at = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3(), sm = B.skin.material.uniforms.uSmear?.value, W = (yaw, p, o) => o.set(P.pos.x + Math.cos(yaw) * p[0] + Math.sin(yaw) * p[2], P.pos.y + p[1], P.pos.z - Math.sin(yaw) * p[0] + Math.cos(yaw) * p[2]), small = B.W.elf ? .6 : 1;
  // his body for a picture: longer along the way, or squashed. Only for the drawing (K.draw, last thing in street.html's step): whoever reads his bones back meanwhile, the weapons above all, gets crooked angles out of a stretched body
  const form = new T.Vector3(1, 1, 1), shape = (z, y) => form.set(1 / Math.sqrt(z * y), y, z);
  const show = (q, f) => { q.a.t = Math.min(q.a.len - 1e-3, F(f)); q.a.run(0); };
  const K = {
    shape, smear(yaw, v) { sm?.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(v * small); },
    draw(on) { if (on) B.root.scale.copy(form); else B.root.scale.set(1, 1, 1); },
    // the start pose: at once
    begin(name, b, k, big, to, flick) { const R = b.cane && X.left() ? mirror(name) : ARC[name], a = A[R.act]; a.whole = true; a.go(true); const yaw = to ?? X.heading(), q = { arc: R, b, a, k, big, to, flick, yaw, f: X.seek(yaw, undefined, flick), v0: Math.hypot(P.vel.x, P.vel.z), rush: P.sprint || 0, t: 0, part: 'cock', heavy: b.gun ? X.heavy() : b.weight || 0, go: false, hit: false, met: new Set(), free: false }; q.f && (q.yaw = Math.atan2(q.f.pos.x - P.pos.x, q.f.pos.z - P.pos.z)); if (b.air) { P.flip = null; P.jumpT = 9; } show(q, 0); shape(.96, .93); return q; },
    // the thumb went another way than up: he turns there, start pose and all
    aim(q, yaw) { q.to = yaw; q.flick = true; q.f = X.seek(yaw, undefined, true); q.yaw = q.f ? Math.atan2(q.f.pos.x - P.pos.x, q.f.pos.z - P.pos.z) : yaw; },
    end(q) { shape(1, 1); sm?.set(0, 0, 0); q.fx?.stop?.(!!q.arc.spin); q.fx = null; },
    step(q, dt) { const R = q.arc, b = q.b, o = R.duo ? 2 : 0; q.t += dt; q.free = false;
      if (b.air && !P.grounded) { P.jumpT = 9; this.sky(q); } if (q.part === 'cock') { if (q.f && !q.f.alive) q.f = null; if (q.to == null) { const y = X.heading(); if (Math.abs(turn(y - (q.ask ?? y))) > .3 || !q.f) q.f = X.seek(y); q.ask = y; q.yaw = q.f ? Math.atan2(q.f.pos.x - P.pos.x, q.f.pos.z - P.pos.z) : y; }
        show(q, q.t < .05 ? 0 : Math.floor(q.t * 14) % 2 ? 0 : 1); P.blow = { yaw: q.yaw, v: Math.min(q.v0, RUN) * .55 * Math.exp(-7 * q.t) }; if (q.go && q.t >= LURCH.cock + HEAVY.cock * q.heavy) this.leave(q); return; }
      if (q.part === 'lurch') { const f = q.f; let left; if (f) { const x = f.pos.x - P.pos.x, z = f.pos.z - P.pos.z, l = Math.hypot(x, z); if (l > .05) q.yaw = Math.atan2(x, z); left = l - f.r - R.near * small; } else left = q.D - q.gone;
        const T1 = q.T - q.t + dt; if (T1 <= dt * .6) { this.meet(q); return; } const v = clamp(left / Math.max(dt, T1), f ? -6 : 0, LURCH.v * 1.5); q.gone += v * dt; P.vel.x = Math.sin(q.yaw) * v; P.vel.z = Math.cos(q.yaw) * v; P.yaw = q.yaw; P.blow = { yaw: q.yaw, v }; const u = q.t / q.T; show(q, u < .55 ? 2 : 3); const s = Math.min(1, v / 14); shape(1 + LURCH.stretch * s * (1 + .4 * q.k), 1 - .07 * s); sm?.set(Math.sin(q.yaw), .0, Math.cos(q.yaw)).multiplyScalar(LURCH.smear * s * (u < .55 ? .6 : 1) * (q.big ? 1.3 : 1) * small); return; }
      // the first hand has met, the other one is on its way
      if (q.part === 'one') { show(q, q.t < R.duo.lag * .3 ? 4 : 5); shape(1.02, 1); sm?.multiplyScalar(0); P.blow = { yaw: q.yaw, v: q.thing || q.met.size ? 0 : q.out }; if (q.t >= R.duo.lag) this.second(q); return; }
      // from here on it has met, or not
      const c = q.met.size || q.thing, hold = AFTER.hold * (R.last ? 2 : 1), back = (c ? AFTER.back : AFTER.back0) * (q.heavy > 0 ? HEAVY.back : 1); q.free = q.t >= (c ? AFTER.hit : AFTER.miss) + HEAVY.hit * q.heavy && (!R.last || q.t > hold);
      if (q.t < hold) { show(q, o + (q.t < .016 ? 4 : 5)); shape(q.t < .016 ? 1.1 : 1.04, .98); sm?.multiplyScalar(0); P.blow = { yaw: q.yaw, v: c ? 0 : q.out }; }
      else { const u = clamp((q.t - hold) / back, 0, 1), e = 1 - (1 - u) ** 2, s = Math.sin(Math.min(1, u * 1.6) * Math.PI) * .05; if (!R.spin || q.t > ROUND.after) { q.fx?.stop?.(); q.fx = null; } show(q, o + 5 + 2 * Math.floor(e * 4.99) / 4); shape(1 - s, 1 + s); q.out = damp(q.out, c ? 0 : Math.min(q.v0, RUN) * .6, 14, dt); P.blow = { yaw: q.yaw, v: c ? -AFTER.push * (1 - e) : q.out }; if (u >= 1 && !b.air && q.a.len > .29) { const w = Math.min(1, (q.t - hold - back) / AFTER.sink); show(q, o + 7 + 2 * w * (2 - w)); q.done = w >= 1 || X.thumbs() || X.moves(); } else if (u >= 1) q.done = q.t > hold + back + AFTER.end || X.moves(); else if (u > .5 && X.moves()) q.done = true; if (b.air && P.grounded) q.done = true; } },
    // the way up or down to whoever he goes for: there with the contact, then held for a moment
    sky(q) { const b = q.b, f = q.f && !q.f.prop ? q.f : null; if (q.part === 'cock') P.vel.y = Math.max(P.vel.y, -SKY.hang); else if (q.part === 'lurch') P.vel.y = f ? clamp((Math.max(f.pos.y + f.h * .45 - .95, X.least(b)) - P.pos.y) / Math.max(.016, q.T - q.t), -SKY.v, SKY.v) : clamp(P.vel.y, SKY.miss, SKY.hop * .5); else if (!q.hopped) { q.hopped = true; P.vel.y = q.met.size ? Math.min(b.hop, SKY.hop) : clamp(P.vel.y, SKY.miss, SKY.hop * .5); } },
    leave(q) { const R = q.arc; q.t = 0; q.part = 'lurch'; q.gone = 0; const f = q.f = q.f && q.f.alive ? q.f : q.to == null || q.flick ? X.seek(q.yaw, undefined, q.flick) : q.f; let D; if (f) { D = Math.max(0, Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) - f.r - R.near * small); q.T = clamp(D / LURCH.v, ...LURCH.T); } else { D = LURCH.free + LURCH.big * q.k + Math.min(q.v0, 9) * .08; q.T = LURCH.free0 + .03 * q.k; } q.D = D; q.out = f ? 0 : Math.min(q.v0, RUN) * .6 + 1;
      X.say(q.big || R.last ? .9 : .7, q.big || R.last ? .8 : 1.12); const FX = X.FX(); if (!FX) return; const y = q.yaw, go = Math.max(.2, D); const all = []; if (R.line) { const dy = q.b.air && f && !f.prop ? clamp(Math.max(f.pos.y + f.h * .45 - .95, X.least(q.b)) - P.pos.y, -SKY.v * q.T, SKY.v * q.T) : 0; for (const L of R.two ? [R.line, R.line.map(other)] : [R.line]) all.push(this.stroke(FX, q, L, R.fx || (q.big ? 'haymaker' : 'hook'), go, dy)); } else if (R.spin) { const o = q, t0 = { T: q.T }, m = !!R.left === !!R.ccw ? 1 : -1; for (const half of R.two ? [0, Math.PI] : [0]) all.push(FX.slash('whirl', v => { const a = o.yaw + half - m * 1.2 - m * 5.1 * (o.part === 'lurch' ? clamp(o.t / t0.T, 0, 1) : 1); return v.set(P.pos.x + Math.sin(a) * R.spin * small, P.pos.y + (ROUND.y + .1 * Math.sin(a - o.yaw)) * small, P.pos.z + Math.cos(a) * R.spin * small); }, 1)); } q.fx = all.length > 1 ? { stop(now) { for (const f of all) f?.stop?.(now); }, land() { for (const f of all) f?.land?.(); } } : all[0]; if (D > .8 || R.last) FX.dash(P.pos, at.set(Math.sin(y), 0, Math.cos(y))); },
    // one stroke drawn from line[0] to line[2], `go` metres ahead of him, where he will stand
    stroke(FX, q, L, kind, go, dy) { const y = q.yaw, end = o => { o.y += dy; o.x += Math.sin(y) * go; o.z += Math.cos(y) * go; return o; }, s = p => [p[0] * small, p[1] * small, p[2] * small]; end(W(y, s(L[0]), at)); end(W(y, s(L[2]), a1)); W(y, s(L[1]), a2).sub(P.pos); const h = FX.slash(kind, at, a1, a2, 1.35 + .4 * q.k); h.wait?.(); return h; },
    second(q) { q.fx?.land?.(); const was = q.thing || q.met.size > 0; q.met = new Set(); q.part = 'met'; q.t = 0; show(q, 6); shape(1.1, .98); const c = X.meet(q, true); q.thing = was || c > 0; P.blow = { yaw: q.yaw, v: q.thing ? 0 : q.out }; },
    meet(q) { q.part = q.arc.duo ? 'one' : 'met'; q.t = 0; q.hit = true; q.fx?.land?.(); P.vel.x = P.vel.z = 0; P.yaw = q.yaw; show(q, 4); shape(1.1, .98); sm?.multiplyScalar(.45); const c = X.meet(q); q.thing = !q.met.size && c > 0; P.blow = { yaw: q.yaw, v: c ? 0 : q.out }; if (q.arc.duo) { X.say(.8, .95); const FX = X.FX(); if (FX) { const one = q.fx, two = this.stroke(FX, q, q.arc.duo.line, q.arc.duo.fx, 0, 0); q.fx = { stop(now) { one?.stop?.(now); two?.stop?.(now); }, land() { two?.land?.(); } }; } } if (c && (q.big || q.arc.last)) H.C.punch = AFTER.lens; },
  };
  trial('blows: arcade or smooth', g => fist(g, STYLE.now === 'arcade'), () => STYLE.set(STYLE.now === 'arcade' ? 'smooth' : 'arcade'));
  return K;
}
