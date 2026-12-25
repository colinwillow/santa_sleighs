// The second half of the scene at the tree (docs/OPENING.md, 4): he has turned round, and there is somebody after all, holding out a plate. We see it with the child's eyes: only its hands and the plate. He takes a cookie, bites, half of it drops on the carpet, he mumbles something and goes.
// The child itself is Colin's and comes later; then the camera moves out of its head and offer.js goes into its hands. His words are not recorded yet: `u` 4.55 to 5.6 is kept for them.
import * as T from 'three';
import { say } from '../sound.js';
const sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, V = (...a) => new T.Vector3(...a);
export const TIME = 7.5, EYE = [1.04, 1.24, 1.56], PLATE = [1.07, .97, 1.0], STAND = [1.1, .24];
// c = undertree's; from = [x, z] where he stands at the beginning, face = yaw towards the child (without yaw0)
export function cookies(c, from) {
  const { live, H, L, D, room, pos, look, yaw0, back } = c, { P } = H, A = live.kids.offer, g = A.root, { take, half } = A.parts, home = take.position.clone(), q = V(), p = V(), m = V(), hold = V(), last = V(), done = {}, fall = { on: 0, p: V(), v: V(), r: 0 };
  const once = (n, on, f) => { if (on && !done[n]) { done[n] = 1; f(); } }, show = on => { g.visible = on; if (on) for (const n of ['plate', 'left', 'right']) A.parts[n].visible = true; };
  // a big one (Santa 3): the child stands a step further back and looks up more, and he passes with room for his arms
  const big = Math.min(1, Math.max(0, (L.WIDE - .95) / .35));
  // his way out: past the child, round the end of the sofa, to the door
  const way = new T.CatmullRomCurve3([V(STAND[0], 0, STAND[1]), V(.5 - .12 * big, 0, .5), V(.12 - .16 * big, 0, 1.0), V(.42, 0, 1.95)]);
  const inHand = o => { L.hand('Right', q); o.parent.worldToLocal(q); o.position.copy(q); o.position.y += .03; };
  return { show, start() { for (const k in done) delete done[k]; fall.on = 0; take.position.copy(home); take.visible = true; take.rotation.set(0, 0, 0); half.visible = false; if (half.parent !== g) g.add(half); show(false); },
    // before his pose: where he stands, where we look from. u = seconds since he turned round
    step(u, dt) { last.copy(P.pos); const go = sm(u, 1.55, 2.15), out = sm(u, 5.65, 7.4); let x = from[0] + (STAND[0] - from[0]) * go, z = from[1] + (STAND[1] - from[1]) * go, face = Math.atan2(EYE[0] - x, EYE[2] - z);
      z -= .1 * sm(u, .55, .68) * (1 - go); if (out > 0) { way.getPointAt(out, p); x = p.x; z = p.z; way.getTangentAt(out, m); const w = Math.atan2(m.x, m.z) - face; face += Math.atan2(Math.sin(w), Math.cos(w)) * sm(u, 5.65, 6.0); }
      pos(...room(x, 0, z)); if (dt > 0) P.vel.copy(P.pos).sub(last).divideScalar(dt); const w = yaw0 + face - P.yaw; P.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-9 * dt)); P.grounded = true; P.air = 0;
      show(true); const up = sm(u, .15, .95), low = sm(u, 5.9, 6.9), y = PLATE[1] - .5 * (1 - up) - .1 * low + .004 * Math.sin(u * 23) * (1 - .6 * sm(u, 1, 3)); g.position.set(PLATE[0], y + .012 * Math.exp(-Math.max(0, u - 2.75) * 9) * (u > 2.75 ? 1 : 0), PLATE[2] + back); g.rotation.set(.05 - .2 * (1 - up) + .1 * low, Math.PI, .02 * Math.sin(u * 2.1));
      // the child looks up at him, then down after the half that fell, then after him
      const k = sm(u, 0, 1), dn = sm(u, 3.75, 4.05) * (1 - sm(u, 4.35, 4.75)), aim = V(...room(1.1, .98 + .16 * big, .1)), eye = V(...room(.95, 1.55, 1.75)).lerp(V(...room(EYE[0] + .3 * big * sm(u, 5.2, 6.2), EYE[1] + .06 * big, EYE[2] + .34 * big)), k); aim.lerp(V(...room(1.35, .3, .5)), dn * .7); if (out > 0) aim.lerp(V(...room(.2, 1.1, .6)), sm(u, 5.75, 6.4)); look(eye, V(...room(1.22, 1.15, -.2)).lerp(aim, k), 1);
      return u >= TIME; },
    // after his pose: he starts, bends to the plate, takes one, bites, chews, shakes his head
    pose(u) { const back = sm(u, .52, .64) * (1 - sm(u, .8, 1.2)), see = sm(u, .9, 1.3) * (1 - sm(u, 5.4, 5.8)), reach = sm(u, 2.15, 2.6), up = sm(u, 2.8, 3.25), off = sm(u, 3.55, 3.95), chew = sm(u, 3.35, 3.5) * (1 - sm(u, 5.3, 5.6)), no = sm(u, 4.55, 4.75) * (1 - sm(u, 5.35, 5.6));
      L.bend(-.24 * back + .16 * see + .2 * reach * (1 - up) + .035 * Math.sin(u * 17) * chew, P.yaw + .13 * Math.sin(u * 7.5) * no); if (u < 2.1) return; g.updateMatrixWorld(true); q.copy(home); q.y += .03; hold.copy(q).applyMatrix4(g.matrixWorld); L.mouth(m); p.copy(hold).lerp(m, up); L.arm('Right', p, reach * (1 - off));
      if (u > 2.72 && u < 3.38) { inHand(take); take.rotation.x = 1.25 * up; } once('go', u > 2.72, () => say(g, 'hm_switch', .25, .7));
      once('bite', u > 3.38, () => { take.visible = false; say(g, 'hm_bite'); D.crumbs.puff(m, V(0, -.5, 0), .13); half.visible = true; half.scale.setScalar(1); });
      if (u > 3.38 && u < 3.62) { inHand(half); half.rotation.set(1.25, 0, 0); } once('drop', u > 3.62, () => { live.root.attach(half); fall.on = 1; fall.p.copy(half.position); fall.v.set(.62, .4, .1); fall.r = 0; }); once('chew', u > 4.0, () => say(g, 'hm_bite', .35, .85)); once('chew2', u > 4.35, () => say(g, 'hm_bite', .25, .8)); },
    // the half goes on by itself: turns over, hits the carpet, lies there
    roll(dt) { if (!fall.on) return; const { p: a, v } = fall; v.y -= 7 * dt; a.addScaledVector(v, dt); half.rotation.x += 9 * dt; if (a.y < .034) { a.y = .034; if (v.y < -.6) { v.y *= -.25; v.x *= .5; v.z *= .5; say(live.root, 'hm_bite', .2, 1.3); half.getWorldPosition(q); D.crumbs.puff(q, V(0, .4, 0), .1); } else { fall.on = 0; half.rotation.set(0, half.rotation.y, 0); } } half.position.copy(a); },
    end() { if (g.visible) show(false); } };
}
