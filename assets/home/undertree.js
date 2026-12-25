// The place in Colin's opening (docs/OPENING.md, 3): he bends down under the tree and stuffs a present in, the camera sinks to the floor behind him, and something small passes close in front of it: only feet and a shadow. He notices nothing.
// Then a floorboard creaks: he stops, shoots up with his head in the branches, the tree wobbles, a bauble falls and rolls away. He turns round: nobody.
// street.html?inside=1&scene=tree: it begins with the first present he sets down (hand button, hands.js), once; a tap or walking off ends it. The child is Colin's and comes later: until then only bare feet and a hem (small.js); swap the asset, keep at(x, z, yaw, dist).
import * as T from 'three';
import { say } from '../sound.js';
import { cookies, TIME as MORE } from './cookies.js';
const sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const SPOT = [1.22, -.2], TURNED = 9.0, TIME = TURNED + MORE;
function small(A, back) {
  const { left, right, hem } = A.parts, legs = [left, right], g = A.root;
  // the shadow runs ahead of it over the boards, long and thin: legs, nightshirt, big head with hair standing up
  const S = new T.Shape(), pts = [[-.075, 0], [-.07, .42], [-.17, .46], [-.12, 1.05], [-.2, 1.0], [-.23, 1.05], [-.11, 1.2], [-.05, 1.24], [-.15, 1.33], [-.19, 1.48], [-.15, 1.63], [-.17, 1.74], [-.09, 1.69], [-.04, 1.8], [.0, 1.7], [.07, 1.79], [.09, 1.68], [.18, 1.7], [.15, 1.6], [.19, 1.46], [.14, 1.32], [.05, 1.24], [.12, 1.19], [.22, .98], [.17, .95], [.12, 1.03], [.17, .45], [.08, .43], [.07, 0], [.03, 0], [.02, .42], [-.02, .42], [-.03, 0]]; pts.forEach((p, i) => i ? S.lineTo(...p) : S.moveTo(...p)); const sg = new T.ShapeGeometry(S); sg.rotateX(-Math.PI / 2); const sh = new T.Mesh(sg, new T.MeshBasicMaterial({ color: new T.Color(.025, .045, .04), transparent: true, opacity: .72, depthWrite: false, side: T.DoubleSide })); sh.renderOrder = 5; const pivot = new T.Group(); pivot.add(sh); sh.frustumCulled = false; g.visible = pivot.visible = false;
  // d = metres walked: a foot stands while the other goes
  return { pivot, show(on) { g.visible = pivot.visible = on; }, at(x, z, yaw, d, sun) { g.position.set(x, .014, z + back); g.rotation.y = yaw; const step = .3; legs.forEach((l, i) => { const u = d / step + i * .5, n = Math.floor(u), f = u - n, go = sm(f, .45, 1), z0 = (n + go - u + .25) * step; l.position.set((i ? 1 : -1) * .055, Math.sin(go * 3.14) * .055, z0); l.rotation.x = Math.sin(go * 3.14) * .35; }); hem.rotation.x = .045 * Math.sin(d * 10.5); hem.rotation.y = .1 * Math.sin(d * 10.5 + .6); hem.position.y = .012 * Math.sin(d * 21); pivot.position.set(x, .035, z); pivot.rotation.y = sun; pivot.scale.set(1.25 + .05 * Math.sin(d * 20), 1, 1.5); } };
}
// c: { live, H, L, D (doings), home, room(x, y, z) -> house axes, look(eye, aim, k), pos(x, y, z), yaw0 }
export function undertree(c) {
  let away = false; const sack = on => { if (on !== away) return; away = !on; window.CORNER.S.sack?.show(on); };
  const { live, H, L, D, home, room, pos, yaw0, back } = c, { P } = H, kid = small(live.kids.small, back), tree = live.kids.tree, ball = tree.parts.b0, V = (...a) => new T.Vector3(...a), q = V(), p = V(), done = {}; const floor = new T.Group(); floor.position.set(...room(0, 0, 0)); floor.add(kid.pivot); home.add(floor); const fall = { on: 0, p: V(), v: V() }; let y0 = 0, now = 0; const next = cookies(c, SPOT);
  const once = (n, t, a, f) => { if (t >= a && !done[n]) { done[n] = 1; f(); } };
  return { mesh: floor, start() { now = 0; for (const k in done) delete done[k]; next.start(); },
    // what the hands ask: where he squats, how long he stays down there
    story: { stand: V(...room(SPOT[0], 0, SPOT[1])).applyMatrix4(home.matrixWorld), quick: .75, stay: () => now < 5.62 },
    // t seconds in; gives back true when it is over
    // the lens goes down to the floor where his sack stands: for that long the sack is not in the picture
    step(t, dt) { now = t; sack(t < .85 || t >= TURNED); if (t >= TURNED) { kid.show(false); return next.step(t - TURNED, dt); } const turn = sm(t, 6.75, 7.3); if (D.HA.on) y0 = P.yaw; else { pos(...room(SPOT[0], 0, SPOT[1])); P.vel.set(0, 0, 0); P.yaw = y0 - 2.75 * turn + .1 * Math.sin(t * 5) * sm(t, 7.3, 7.6) * (1 - sm(t, 8.3, 8.8)); } P.grounded = true; P.air = 0;
      const eye = V(...room(.72, .19, 1.42)), up = V(...room(.95, 1.55, 1.75)), aim = V(...room(1.32, .62, -.6)); const k = sm(t, .25, 1.6), b = sm(t, 7.0, 8.6), jolt = t > 6.02 ? .02 * Math.exp(-(t - 6.02) * 7) * Math.sin((t - 6.02) * 55) : 0; eye.y += jolt; c.look(eye.lerp(up, b), aim.lerp(V(...room(1.22, 1.15, -.2)), b), k);
      const u = (t - 2.6) / 2.5, on = u > 0 && u < 1; kid.show(on); if (on) { const s = u * 2.7; kid.at(2.2 - s, .84 + .05 * Math.sin(s * 2), -Math.PI / 2, s, .95 - .5 * u); }
      once('a', t, 2.15, () => live.act('tree.knock')); once('b', t, 2.5, () => live.act('gift2.shake')); once('c', t, 3.6, () => live.act('gift3.shake')); once('d', t, 4.3, () => live.act('tree.knock'));
      once('s1', t, 3.3, () => say(live.kids.small.root, 'hm_creak', .25, 1.15));
      once('e', t, 5.3, () => { live.act('tube.bump'); say(live.kids.small.root, 'hm_creak', 1, .9); }); once('f', t, 6.02, () => { for (let n = 0; n < 3; n++) live.act('tree.knock'); for (const n of ['gift2.shake', 'gift3.shake', 'gift0.shake']) live.act(n); });
      once('g', t, 6.3, () => { if (ball.parent !== live.root) { live.root.attach(ball); fall.on = 1; fall.p.copy(ball.position); fall.v.set((1.72 - fall.p.x) * .9, .5, 1.75); } });
      return false; },
    // the bauble goes on by itself, also after the scene
    roll(dt) { next.roll(dt); if (!fall.on) return; const { p: a, v } = fall, r = .075; v.y -= 7 * dt; a.addScaledVector(v, dt); if (a.y < r + .1) { if (v.y < 0) { a.y = r + .1; if (v.y < -.5) say(live.kids.tree.root, 'hm_bauble', Math.min(1, -v.y * .4)); v.y = v.y < -.5 ? -v.y * .42 : 0; } const k = Math.exp(-(v.y ? 1.2 : .9) * dt); v.x *= k; v.z *= k; } if (a.z > .62 + back) { a.z = .62 + back; v.z *= -.3; } if (Math.hypot(v.x, v.z) < .03 && !v.y) fall.on = 0; ball.rotation.x += v.z / r * dt; ball.rotation.z -= v.x / r * dt; q.set(0, .09, 0).applyEuler(ball.rotation); ball.position.copy(a).add(q); ball.position.y -= .1; },
    // after his pose
    pose(t) { if (t >= TURNED) return next.pose(t - TURNED); const back = sm(t, 5.95, 6.15) * (1 - sm(t, 6.3, 6.8)); if (back > 0) L.bend(-.26 * back, P.yaw); },
    end() { kid.show(false); sack(true); next.end(); now = 99; } };
}
