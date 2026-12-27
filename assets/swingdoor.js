// DOORS HE RUNS THROUGH (Colin, Dec 27): no button. He leans his hip into it, it gives a little, then it bursts open, swings past its frame a few times and falls shut by itself. Both ways. One hinge with a spring for every door in the game.
//   swings(A, { part: 'door', act: 'open' })   once, in ready(A) of whatever has the door. The stop of that part (P.box(.., 'door')) no longer stops him, the leaf itself answers his body
//     bell    a sound when it opens            shakes  parts of the wall that jump when he bangs through at a sprint
//     ring    the part that is the bell over it: it wags
//     bang    (at, force) => {}  when it was a bang: who is inside looks up
//     locked  () => true: the same lean, a dull thud, it gives a finger's width and holds. gag() then
// A.act('open', true) still works for whoever calls it (monsters, a scene): something pushes it open, it falls shut again by itself. A.state.open.k = how far it stands open, 0..1, and it is 0 only when it is shut
// Nobody is ever stuck in it: the leaf gives way to a body (his, a monster's), it never pushes him; as long as his sack lies in the way it waits.
// He leans: P.shove = { k, yaw, side } is read by pieces/corner/santa/shoulder.js. S.leaves: every leaf near by, asked by moves.js in each of his small steps.
import * as T from 'three';
import { addSounds, say } from './sound.js';
import { FEEL } from './doortune.js';
import { CAM } from '../pieces/corner/santa/camera.js';
addSounds('swingdoor', { one: { sd_creak: ['hm_creak_1', 'hm_creak_2'], sd_thud: ['impact_thud_a_1.jxa', 'impact_thud_a_2.jxa'], sd_wood: ['br_wood_1', 'br_wood_2', 'br_wood_3', 'br_wood_4'], sd_swing: ['sa_swing_1', 'sa_swing_2', 'sa_swing_3'], sd_latch: ['pad_latch_1.jxa', 'pad_latch_2.jxa'], sd_rattle: ['st_wood_1', 'st_wood_2'], sd_snow: ['br_snow_1', 'br_snow_2'] } });
// metres, seconds, radians.  hold: how long it resists, at a run; quick: that much less at a full sprint. creep: how fast he still gets on meanwhile (never 0). give: how far it bends in that time. slow: below this speed he only pushes it open. fast: from here on it is a bang
// kick: how hard it flies, times his speed. most: how far it opens. spring, drag, rub: what brings it back and to rest (FEEL.swing makes it slower and longer, FEEL.damping stops it sooner). body: how much room he takes, reach: that much more in front of him at a full sprint (he leans far ahead). early: seconds before it he begins to lean
export const DOOR = { hold: .13, quick: .4, creep: .75, give: .13, slow: 2.4, fast: 6.6, kick: 1.1, most: 1.66, spring: 21, drag: 1.7, rub: .3, stop: 420, body: .33, reach: .38, early: .13, lens: 1.2, foe: { shove: .5, from: 2.2 } };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v = new T.Vector3(), d = new T.Vector3(), one = new T.Vector3(1, 1, 1), m = new T.Matrix4(), SNOW = [0xffffff, 0xe6f0f2, 0xcfe0e4].map(c => new T.Color(c));
export function swings(A, { part = 'door', act = 'open', bell = null, ring = null, shakes = [], bang = null, locked = null, gag = null } = {}) {
  const D = A.parts[part], st = A.state[act]; if (!D || !st) return null; A.root.updateMatrixWorld(true);
  const q0 = D.quaternion.clone(), y0 = D.rotation.y, home = D.position.clone(), inv = new T.Matrix4(), out = new T.Matrix4(), b = new T.Box3(), k = new T.Box3();
  // its own size, from what is drawn: which side the hinge is on, how wide, how high
  inv.copy(D.matrixWorld).invert(); D.traverse(o => { if (o.isMesh && !o.userData.packed && !o.geometry.isInstancedBufferGeometry && o.geometry.attributes.position?.count) { o.geometry.computeBoundingBox(); b.union(k.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); } });
  const e = b.max.x > -b.min.x ? 1 : -1, W = e > 0 ? b.max.x : -b.min.x, H = b.max.y; let R = DOOR.body;
  // a: how far the free edge stands towards +z of the closed door; w: how fast. s: the side he came from
  let a = 0, w = 0, wrote = D.rotation.y, wrotek = 0, s = 0, lean = null, t0 = 0, seen = -1, clock = 0, still = true, jolt = 0, S = null, P = null, thud = -9, z1 = 0, wag = 0, wait = 0; const B1 = ring && A.parts[ring];
  const shook = shakes.map(n => A.parts[n]).filter(Boolean).map(g => ({ g, p: g.position.clone() })), foes = new Map();
  const frame = () => { if (seen === clock) return; seen = clock; D.parent.updateWorldMatrix(true, false); out.compose(home, q0, one).premultiply(D.parent.matrixWorld); inv.copy(out).invert(); };
  const here = p => { frame(); v.copy(p).applyMatrix4(inv); v.x *= e; return v.y > -.7 && v.y < H; };
  const mid = (y = 1.1) => new T.Vector3(e * W * .5, y, 0).applyMatrix4(out);
  // where the leaf has to be so that a body of radius r at (x, z) has room, coming from side q; null = it doesn't meet it
  const room = (x, z, r, q) => { const l = Math.hypot(x, z); if (l < .06 || l > W + r) return null; const c = Math.cos(a), n = Math.sin(a), on = x * c + z * n, far = on - W; if (on < -r * .5) return null; const rr = far > 0 ? Math.sqrt(Math.max(0, r * r - far * far)) : r; if (rr < .02 || q * (z * c - x * n) >= rr) return null; return Math.atan2(z, x) - q * Math.asin(Math.min(1, rr / l)); };
  const give = (to, q, dt) => { const was = a; to = clamp(to, -DOOR.most - .06, DOOR.most + .06); if (q > 0 ? to >= a : to <= a) return; a = to; const sp = clamp((a - was) / Math.max(dt, .004), -9, 9); w = q > 0 ? Math.min(w, sp) : Math.max(w, sp); still = false; };
  function flies(q, sp, x) { const f = clamp((sp - DOOR.slow) / (DOOR.fast - DOOR.slow), 0, 1), hard = sp > DOOR.fast; w = -q * (sp / clamp(Math.abs(x), .42, .85) * DOOR.kick + 1.2); still = false; wag = 1;
    say(A.root, 'sd_swing', .25 + .4 * f, .8 + .15 * f); say(A.root, 'sd_wood', .25 + .55 * f, .75 + .1 * Math.random()); if (sp > DOOR.slow + 1) say(A.root, 'sd_thud', .3 + .5 * f, 1); say(A.root, 'sd_creak', .3, 1.25); if (bell) say(D, bell, .5 + .5 * f, 1);
    if (hard) { jolt = 1; const at = mid(H + .12), F = window.ARM?.F, C = window.CORNER?.H?.C; if (F?.spray) for (let i = 0; i < 4; i++) F.spray(at.clone().add(v.set((i / 3 - .5) * W * e, 0, 0).applyQuaternion(A.root.quaternion)), 6, SNOW, .045, .7, d.set(0, -.3, 0), .8); say(A.root, 'sd_snow', .7, 1); if (C) C.punch = Math.max(C.punch || 0, .012); }
    if (sp > DOOR.slow + 1.5) bang?.(mid(1.4), f); }
  const L = { A, part, get angle() { return a; }, get speed() { return w; }, get leans() { return !!lean; }, get still() { return still; }, W,
    // one small step of his (moves.js): he is where his legs want him, now the leaf has its say
    body(P1, dt) { P = P1; if (D.visible === false || A.burst || dt <= 0) return; if (!here(P.pos)) { lean = null; s = 0; return; }
      const x = v.x, z = v.z, l = Math.hypot(x, z); d.set(P.vel.x, 0, P.vel.z).transformDirection(inv); const sp = Math.hypot(P.vel.x, P.vel.z), into0 = d.z * sp; if (l > W + R + .02 || !s) { s = Math.abs(a) < .2 ? Math.sign(z) || 1 : Math.sign(z * Math.cos(a) - x * Math.sin(a)) || 1; }
      const into = -s * into0; if (!lean) R = DOOR.body + DOOR.reach * clamp((into - 3) / 5, 0, 1); const shut = Math.abs(a) < .3 && Math.abs(w) < 2.5, gap = s * z - R, inside = x > -.05 && x < W + .12;
      // he sees it coming: the shoulder goes ahead a moment before he meets it
      if (inside && into > 1 && gap > -.7 && gap < into * DOOR.early) tell(clamp(.45 + into / 9, 0, 1) * (shut || lean ? 1 : .5));
      const to = room(x, z, R, s);
      if (lean) { lean.t += dt; if (to === null && gap > .06 || into < .15 && lean.t > .1) { lean = null; }
        else { const most = locked?.() ? 0 : DOOR.creep * (.8 + .06 * lean.sp) * dt, moved = -s * (z - z1); if (moved > most) { const back = s * (moved - most); v.set(0, 0, back).transformDirection(out).multiplyScalar(Math.abs(back)); P.pos.x += v.x; P.pos.z += v.z; z1 += -s * most; } else z1 = z;
          tell(1); a = -s * Math.min(locked?.() ? .035 : DOOR.give, .02 + lean.t * 1.6) * (1 - Math.exp(-40 * lean.t)); w = 0; still = false;
          if (locked?.()) { if (lean.t > .06 && clock - thud > .9) { thud = clock; say(A.root, 'sd_thud', .6, .75); say(A.root, 'sd_rattle', .5, .8); gag?.(); } return; }
          if (lean.t >= lean.hold) { const L1 = lean; lean = null; z1 = 0; if (L1.sp > DOOR.slow) flies(s, L1.sp, x); else { w = -s * 1.4; say(A.root, 'sd_creak', .35, 1); if (bell) say(D, bell, .35, .95); } } return; } }
      if (to === null) return;
      if (shut && inside && into > .3 && s * z > -.05) { const f = clamp((into - DOOR.slow) / (9 - DOOR.slow), 0, 1); lean = { t: 0, sp: Math.max(into, .5), hold: DOOR.hold * FEEL.resistance * (into < DOOR.slow ? .6 : 1 - DOOR.quick * f) }; z1 = z; if (lean.hold > .02) return; lean = null; flies(s, into, x); }
      give(to, s, dt); if (Math.abs(a) > .3 && into > .5) tell(.35); },
    // something else throws it open; q = the side it comes from
    kick(q, sp = 6) { lean = null; flies(q, sp, W * .6); } };
  // how much he leans, asked for anew in every step
  const tell = k1 => { const o = P.shove ||= { k: 0, yaw: 0 }; o.k = Math.max(o.k, k1); d.set(0, 0, -s).transformDirection(out); o.yaw = Math.atan2(d.x, d.z); };
  const danger = A.danger; A.danger = (S1, P1, dt) => { danger?.(S1, P1, dt); S = S1; P = P1; (S.leaves ||= new Set()).add(L); };
  // nobody else turns it: what the act did to it is done here
  A.acts[act].move = () => {}; A.acts[act].quiet = true; (A.leaves ||= {})[part] = L; let bag = false;
  const step = A.step; A.step = function (dt, t) {
    clock += dt; if (A.burst) { if (!still) { still = true; lean = null; a = w = 0; } step.call(A, dt, t); return; } const asked = st.to !== wrotek, want = st.to; st.k = st.to = wrotek; step.call(A, dt, t);
    if (!A.root.parent && S) S.leaves?.delete(L);
    if (A.burst) return;
    // a shake or a knock somebody else gave it, on top
    const more = Math.abs(D.rotation.y - wrote) > 1e-6 ? D.rotation.y - y0 : 0;
    if (asked && want > wrotek && Math.abs(a) < .5) { let q = 0, best = 3; for (const f of [...S?.foes || []]) { if (f.alive === false || !here(f.pos)) continue; const l = Math.hypot(v.x - W / 2, v.z); if (l < best) { best = l; q = Math.sign(v.z); } } L.kick(q || 1, 5); }
    if (dt > 0 && !still) turn1(Math.min(dt, .1));
    if (jolt > 0) { jolt = Math.max(0, jolt - dt * 3.6); for (const { g, p } of shook) g.position.set(p.x, p.y, p.z + Math.sin(clock * 95) * .014 * jolt * jolt); }
    if (wag > .004 && B1) { wag *= Math.exp(-2.2 * dt); B1.rotation.z = Math.sin(clock * 26) * .5 * wag; }
    D.rotation.y = wrote = y0 - e * a + more; wrotek = still ? 0 : clamp(Math.abs(a) / 1.62, .001, .999); st.k = st.to = wrotek; if (!still || jolt > 0) A.moving = true; };
  function turn1(dt) {
    // the sack comes behind him: as long as it is in the way the leaf waits where it is
    bag = false; const K = S?.sack; if (K && Math.abs(a) > .5 && /^(drag|back)$/.test(K.state) && P && here(P.pos) && Math.hypot(v.x, v.z) < 3.4) { if (K.state === 'drag') { const p = K.at; here(p); bag = Math.hypot(v.x, v.z) < W + .5 || z1side(p); } else { d.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)).multiplyScalar(.5).add(P.pos); here(d); bag = Math.hypot(v.x, v.z) < W + .3; } }
    // and for the lens, which comes through after him: it never shuts in our face. Not longer than DOOR.lens seconds, unless the camera has said that it looks through this door (CAM.thru)
    const eye = window.CORNER?.cam?.position; if (!bag && eye && P && Math.abs(a) > .9 && here(P.pos)) { const z = v.z, x = v.x; v.copy(eye).applyMatrix4(inv); v.x *= e; if (z * v.z < 0 && Math.abs(z) < 6 && Math.abs(x - W / 2) < 3 && Math.abs(v.z) < 4.6 && Math.abs(v.x - W / 2) < 1.4) { wait += dt; bag = wait < DOOR.lens || !!CAM.thru; } } if (!bag && Math.abs(a) < .9) wait = 0;
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n, k1 = DOOR.spring / (FEEL.swing * FEEL.swing), c1 = DOOR.drag * FEEL.damping / FEEL.swing, r1 = DOOR.rub * FEEL.damping / FEEL.swing;
    if (!lean) for (let i = 0; i < n; i++) { const w0 = w; if (bag) { if (w * a < 0) w = 0; } else w -= a * k1 * h; w *= Math.exp(-c1 * h); w -= Math.sign(w) * Math.min(Math.abs(w), r1 * h);
      const over = Math.abs(a) - (DOOR.most - .12); if (over > 0) { w -= Math.sign(a) * over * DOOR.stop * h; w *= Math.exp(-9 * h); } a = clamp(a + w * h, -DOOR.most - .06, DOOR.most + .06);
      if (w0 * w < 0 && Math.abs(a) > .12) { say(A.root, 'sd_creak', clamp(Math.abs(a) * .28, .06, .34), .9 + Math.random() * .3); wag = Math.max(wag, .35); } if (P) his(h); others(h); }
    if (!lean && Math.abs(a) < .022 && Math.abs(w) < .26) { a = w = 0; still = true; say(A.root, 'sd_latch', .35, 1.1); say(A.root, 'sd_rattle', .22, 1.3); } }
  // the leaf that comes back meets him: it leans on him and waits, it never moves him
  const his = h => { if (!s || !here(P.pos)) return; const to = room(v.x, v.z, R - .02, s); if (to !== null) { const w0 = w; give(to, s, h); if (Math.abs(w0) > 1.5 && w0 * w <= 0 && clock - thud > .4) { thud = clock; say(A.root, 'sd_rattle', .3, .9); } } };
  const z1side = p => { here(p); const bz = v.z, bx = v.x; here(P.pos); return bz * v.z < 0 && Math.abs(bx - W / 2) < 1.2; };
  // monsters push it open with their body; one that stands in its way when it flies gets it on the nose
  const others = h => { for (const f of S?.foes || []) { if (f.alive === false || !f.pos || !here(f.pos)) { foes.delete(f); continue; } const r = Math.min(f.r || .4, .5), x = v.x, z = v.z, l = Math.hypot(x, z); let q = foes.get(f); if (l > W + r + .02) { foes.delete(f); continue; } if (!q) foes.set(f, q = { s: Math.sign(z * Math.cos(a) - x * Math.sin(a)) || 1, t: -9 }); const to = room(x, z, r, q.s); if (to === null) continue;
      const sp = -q.s * w * -1 * l; if (sp > DOOR.foe.from && clock - q.t > .8) { q.t = clock; const o = DOOR.foe.shove * clamp(sp / 6, .4, 1.3); v.set(0, 0, q.s).transformDirection(out).multiplyScalar(o); f.shove?.(v.x, v.z); say(A.root, 'sd_thud', .7, 1.2); window.FX?.hit?.(new T.Vector3(f.pos.x, f.pos.y + Math.min(1.2, (f.h || 1) * .7), f.pos.z), v.clone().normalize(), 1, 'flesh'); w *= .35; return; } give(to, q.s, h); } };
  return L;
}
