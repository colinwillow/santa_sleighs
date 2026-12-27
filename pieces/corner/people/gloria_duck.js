// THEY TAKE COVER, AND THEY CAN BE SHOVED (Colin, Dec 27). What one of the three does with her body when it bangs, and when somebody hits her. When: assets/club/bang.js, gloria_girls.js.
//   const X = cover({ p, K, i });   X.k = 0..1 down, X.look, X.fix (-1, or 0..1 running), X.nod, X.hips, X.to = where the booth is, X.hold = she waits even while she stands up straight again
//   X.shove(dir, hard);  X.busy;  X.step(dt, move) moves her;  X.pose(dt) after her clip, on planted feet;  X.over(hand) = on the steps: that hand stays on the rail
//   cringe(K, p, i, k, paper) = the same on her stool, each her own way
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), UP = V(0, 1, 0), SIDES = [['Left', 1], ['Right', -1]];
// low: how far she goes down, times the length of her leg; fold: radians from her hips up; head: her hands over the head bone [aside, up, before]
export const DOWN = { low: .52, turn: 1.15, sit: [.62, .50, .42], fold: { Spine: .34, Spine1: .22, Spine2: .16, Neck: .16, Head: .22 }, head: [.15, .20, .06] };
// push: m/s, light and hard; calm: how soon she stands; stare: seconds after which she turns to him, till: until she has had enough; reel: how far her upper body goes on (radians)
export const SHOVE = { push: [1.5, 3.1], calm: 4.2, stare: .55, till: [1.9, 3.0], reel: [.20, .38], hip: [.44, .93, .15] };
const c = V(), d = V(), h = V(), side = V(), fwd = V();
const axes = p => { side.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)); fwd.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); };
const over = (K, k, only) => { for (const [s, m] of SIDES) { if (only && s !== only) continue; h.setFromMatrixPosition(K.bone('Head').matrixWorld).addScaledVector(side, m * DOWN.head[0]).addScaledVector(fwd, DOWN.head[2]); h.y += DOWN.head[1]; K.R.hand(s, h, { k, at: 'palm', palm: d.copy(side).multiplyScalar(-m * .75).addScaledVector(UP, -.66).normalize(), lean: 0 }); } };
const fold = (K, k) => { for (const n in DOWN.fold) K.turn(n, side, DOWN.fold[n] * k); };
export function cover({ p, K, i = 0 }) {
  let t = 9, hard = 0, v = V(), leg = 0, on = false, end = 0, clock = 0; const { turn, stand, F, put, R } = K;
  const X = { k: 0, look: 0, fix: -1, nod: 0, hips: 0, to: null, booth: V(), hold: false, moved: false, get busy() { return X.hold || X.k > .004 || on; }, get stare() { return X.hips > .05 || (on && t > SHOVE.stare); }, get shoved() { return on; },
    shove(dir, h1) { hard = h1 ? 1 : 0; v.copy(dir).setY(0).normalize().multiplyScalar(SHOVE.push[hard]); t = 0; on = true; end = SHOVE.till[hard]; }, wall() { v.multiplyScalar(0); }, off() { on = false; t = 9; X.k = 0; X.hold = false; X.moved = false; },
    step(dt, move) { clock += dt; if (!on) return; t += dt; if (v.length() > .05) { move(v.x * dt, v.z * dt); v.multiplyScalar(Math.exp(-SHOVE.calm * dt)); X.moved = true; } if (t > end) on = false; },
    over(hand) { if (X.k < .01) return; axes(p); fold(K, X.k * .6); over(K, X.k, hand === 'Right' ? 'Left' : 'Right'); },
    pose(dt) { axes(p); leg ||= K.size().leg; const k = X.k, m = p.B.model, st = on ? sm(t, SHOVE.stare, SHOVE.stare + .35) * (1 - sm(t, end - .35, end)) : 0, hip = Math.max(st, X.hips);
      m.position.x += F.sway * F.k; m.position.y -= .014 * F.k + leg * (DOWN.low * k + (on ? .05 * Math.exp(-4 * t) * sm(t, 0, .1) : 0)); p.B.root.updateMatrixWorld(true); fold(K, k);
      // knocked about: her upper body stays behind, then comes after, the arms out for balance
      const r = on ? SHOVE.reel[hard] * Math.exp(-3.4 * t) * Math.cos(t * 7) * sm(t, 0, .06) : 0; if (Math.abs(r) > .002) { d.crossVectors(UP, h.copy(v).lengthSq() > .001 ? h.normalize() : fwd); const ax = c.copy(d); turn('Spine', ax, r * .5); turn('Spine2', ax, r * .5); turn('Head', ax, r * .6); }
      if (X.look > 0) turn('Head', UP, .75 * Math.sin(clock * 5.2) * X.look); if (hip > 0) { turn('Spine', fwd, .06 * hip); turn('Head', side, .10 * hip); turn('Head', fwd, -.10 * hip); turn('Head', UP, .16 * Math.sin(clock * 6.5) * sm(Math.sin(clock * 1.5), .1, .5) * hip); }
      if (X.nod > 0 && X.to) { const a = clamp(wrap(Math.atan2(X.to.x - p.pos.x, X.to.z - p.pos.z) - p.yaw), -1.3, 1.3) * X.nod; turn('Neck', UP, a * .45); turn('Head', UP, a * .55); turn('Head', side, .30 * sm(X.nod, .75, 1)); }
      stand(F.k, k); if (k > .01) over(K, sm(k, .05, .6));
      const arms = on ? sm(t, 0, .12) * (1 - sm(t, .4, .75)) : 0; if (arms > .01 && k < .3) for (const [s, q] of SIDES) R.hand(s, put(c, q * .56, 1.18 + .12 * Math.sin(t * 13 + q), .16), { k: arms * .85, at: 'palm', palm: d.set(0, -1, 0), lean: 0 });
      if (hip > .01) for (const [s, q] of SIDES) R.hand(s, put(c, q * SHOVE.hip[0], SHOVE.hip[1], SHOVE.hip[2]), { k: hip, at: 'palm', palm: d.copy(side).multiplyScalar(-q), pole: h.copy(side).multiplyScalar(q).addScaledVector(fwd, -.35), lean: 0 });
      // she pulls her coat straight, twice
      if (X.fix >= 0) { const u = X.fix, e = sm(u, 0, .22) * (1 - sm(u, .8, 1)), tug = Math.max(0, Math.sin(clamp((u - .2) / .55) * Math.PI * 2 * 2 - Math.PI / 2) * .5 + .5); for (const [s, q] of SIDES) R.hand(s, put(c, q * .255, 1.06 - .15 * tug, .30), { k: e, at: 'fist', lean: 0 }); } } };
  return X;
}
export function cringe(K, p, i, k, paper) { axes(p); for (const n in DOWN.fold) K.turn(n, side, DOWN.fold[n] * DOWN.sit[i] * (n === 'Head' ? .3 : 1) * k); 
  // Gloria and Holly put their hands on their hair; Noel has a newspaper for that
  if (i === 1 && paper) { for (const [s, m] of SIDES) { h.setFromMatrixPosition(K.bone('Head').matrixWorld).addScaledVector(side, m * .16).addScaledVector(fwd, .10); h.y += .44; K.R.hand(s, h, { k, at: 'palm', palm: d.set(0, -1, 0), lean: 0 }); } h.setFromMatrixPosition(K.bone('Head').matrixWorld).addScaledVector(fwd, .10); h.y += .46; paper.position.lerp(h, k); paper.quaternion.slerp(q9.setFromUnitVectors(FZ, UP), k); }
  else over(K, k); }
const q9 = new T.Quaternion(), FZ = V(0, 0, 1);
