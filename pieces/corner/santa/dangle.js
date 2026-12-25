// HIS LEGS WHILE HE STRIKES IN THE AIR (Colin, Dec 25: "his legs would be doing the in-air thing where they're kind of dangling a little bit even though he's doing the melee stuff"). The legs are the air clip's (act.js, dangle); here they hang from him: they come after his hips a moment later, swing against the blow, stay behind when he shoots off, knees bent, toes down.
// const step = dangle(H.B, P); step(dt, on) after the mixer, before anything reads his feet
import * as T from 'three';
// in, out: how fast it comes and goes. k, c: the spring that brings the legs after him. turn: that much of the hips' turn they do not go along with. scissor: one ahead, the other behind, for every radian a second. trail: radians for every metre a second his speed is ahead of theirs; most of each. knee, toe: bent and pointed at least so much
const DANGLE = { in: 24, out: 13, k: 130, c: 13, turn: .6, turnMost: .5, scissor: .05, scissorMost: .32, trail: .035, trailMost: .42, knee: .3, toe: .3 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function dangle(B, P) {
  const b = n => B.bones['mixamorig_' + n], hips = b('Hips'), L = ['Left', 'Right'].map(s => ({ up: b(s + 'UpLeg'), low: b(s + 'Leg'), foot: b(s + 'Foot') })), q = new T.Quaternion(), r = new T.Quaternion(), ax = new T.Vector3(), up = new T.Vector3(0, 1, 0), d = new T.Vector3();
  let w = 0, yaw = 0, vy = 0, sx = 0, sz = 0; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // turned by a round an axis of the world
  const spin = (o, axis, a) => { o.parent.getWorldQuaternion(q); r.setFromAxisAngle(ax.copy(axis).applyQuaternion(q.invert()), a); o.quaternion.premultiply(r); };
  const side = new T.Vector3(), ahead = new T.Vector3();
  return (dt, on) => {
    hips.getWorldQuaternion(q); d.copy(L[0].up.position).sub(L[1].up.position).applyQuaternion(q); const now = Math.atan2(-d.z, d.x);
    if (!on && w < .01) { w = 0; yaw = now; vy = 0; sx = P.vel.x; sz = P.vel.z; return; }
    w += ((on ? 1 : 0) - w) * (1 - Math.exp(-(on ? DANGLE.in : DANGLE.out) * dt));
    const h = Math.min(dt, .034), e = wrap(now - yaw); vy += (DANGLE.k * e - DANGLE.c * vy) * h; yaw = wrap(yaw + vy * h); const f = 1 - Math.exp(-7 * dt); sx += (P.vel.x - sx) * f; sz += (P.vel.z - sz) * f;
    const c = Math.cos(P.yaw), s = Math.sin(P.yaw), dx = P.vel.x - sx, dz = P.vel.z - sz, back = clamp((dx * s + dz * c) * DANGLE.trail, -DANGLE.trailMost, DANGLE.trailMost) * w, out = clamp((dx * c - dz * s) * DANGLE.trail, -DANGLE.trailMost, DANGLE.trailMost) * w, tw = clamp(-e * DANGLE.turn, -DANGLE.turnMost, DANGLE.turnMost) * w, sc = clamp(vy * DANGLE.scissor, -DANGLE.scissorMost, DANGLE.scissorMost) * w;
    side.set(c, 0, -s); ahead.set(s, 0, c);
    L.forEach((l, i) => { spin(l.up, up, tw); spin(l.up, side, back + (i ? -sc : sc)); spin(l.up, ahead, -out); spin(l.low, side, (DANGLE.knee * (i ? 1 : .6) + Math.abs(back) * .5) * w); spin(l.foot, side, DANGLE.toe * w); });
  };
}
