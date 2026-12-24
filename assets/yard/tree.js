// The bare crooked tree: a fat bent trunk with a hole in it, elbows instead of branches, snow on every arm. Somebody lives in the hole.
import * as T from 'three';
import { limb, onLimb, rnd, lerp, mix, geo, foot, clods, clamp, smooth, TAU, INK } from './util.js';
const BARK = { c: 0xa08162, t: 'wood' };
export function crooked(P, o = {}) {
  const R = rnd(o.seed || 3), B = P.part('tree', { mat: 'wood', hp: 120 }), S = P.part('snow', { parent: 'tree', mat: 'snow' }), F = P.part('ground', { mat: 'snow' }), hang = o.shape === 2, cl = [];
  const V = (a) => new T.Vector3(...a);
  // one arm with elbows; its own arms grow from the outside of the bends
  function arm(p, d, len, r, lv, up) {
    const n = lv === 1 ? 6 : lv < 4 ? lv === 2 ? 4 : 3 : 2, pts = [p.toArray()], rad = [r], dirs = []; d = d.clone().normalize(); const q = p.clone(), side = V([R() - .5, 0, R() - .5]).normalize();
    for (let i = 0; i < n; i++) { const w = (i % 2 ? 1 : -1) * (lv === 1 ? .62 : .75) * (.6 + R() * .8); d.addScaledVector(side, w * .7).add(V([(R() - .5) * .5, up * (lv > 2 ? .05 : .2 + R() * .3) + (R() - .5) * .34, (R() - .5) * .5])).normalize(); q.addScaledVector(d, len / n * (1.15 - i / n * .3)); pts.push(q.toArray()); rad.push(r * lerp(1, lv === 1 ? .34 : .3, ((i + 1) / n) ** .8)); dirs.push(d.clone()); }
    if (lv < 3) { limb(B, pts, rad, { ...BARK, up: [1, 0, 0], ends: 0 }, lv === 1 ? 6 : 3); if (r > .03) { const c = pts[2]; if (r > .075) cl.push([...c, r * .9 + .03]); if (lv === 1) cl.push([...pts[4], .1], [...pts[1], .13]); onLimb(S, pts.slice(0, -1), rad.slice(0, -1), .95, .55); } } else for (let i = 0; i < n; i++) B.seg(pts[i], pts[i + 1], Math.max(.013, rad[i] * 1.9), INK, 0);
    if (lv < 4) for (let i = lv === 1 ? 3 : 1; i <= n; i++) { const k = i === n ? 2 : lv === 3 && i === 1 ? 0 : 1; for (let j = 0; j < k; j++) { const s = (i + j) % 2 ? 1 : -1, out = V([-dirs[i - 1].z, .1, dirs[i - 1].x]).multiplyScalar(s * (.85 + R() * .6)).add(V([0, R() * .5 - (lv > 1 ? .25 : 0), 0])); arm(V(pts[i]), dirs[i - 1].clone().multiplyScalar(.75).add(out), len * (lv === 1 ? .55 : .62) * (.75 + R() * .5), rad[i] * .74, lv + 1, .4); } }
  }
  const tr = hang ? [[0, -.05, 0], [-.04, .35, 0], [-.2, .8, .03], [-.34, 1.25, .04], [-.24, 1.7, 0], [.06, 2.05, -.03]] : [[0, -.05, 0], [-.05, .4, 0], [-.08, .9, .02], [.06, 1.4, .03], [.38, 1.85, 0], [.62, 2.3, -.04], [.52, 2.75, -.02]], rr = hang ? [.44, .33, .29, .27, .25, .23] : [.42, .31, .28, .26, .24, .22, .17];
  limb(B, tr, rr, { ...BARK, up: [0, 0, 1] }, 9, (u, i) => 1 + (i ? .07 : .3) * Math.sin(u * 3 + i * .7) + .05 * Math.sin(u * 5 + i * 1.9)); onLimb(S, tr.slice(hang ? 1 : 2), rr.slice(hang ? 1 : 2), .55, .3);
  // roots that hold on to the ground
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .2 + R() * .4, l = .62 + R() * .34, k = [Math.cos(a), Math.sin(a)], p = [[k[0] * .18, .42, k[1] * .18], [k[0] * .4, .16, k[1] * .4], [k[0] * l * .8 + k[1] * .06, .05, k[1] * l * .8], [k[0] * l * 1.1, -.04, k[1] * l * 1.1]]; if (Math.abs(a - 1.57) < .42) continue; limb(B, p, [.15, .12, .075, .02], { ...BARK, ends: 0 }, 5); }
  // the hole, its swollen lip, and what looks out of it
  { const at = [-.05, .42, .34], lip = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; lip.push([at[0] + Math.cos(a) * .135 * (1 - .25 * Math.sin(a)), at[1] + Math.sin(a) * .23, at[2] - .015 - Math.sin(a) * .035]); }
    limb(B, lip, lip.map((_, i) => .04 + .012 * Math.sin(i * 2)), { ...BARK, ends: 0 }, 5); B.poly(lip.slice(0, 12).map(p => [p[0], p[1], p[2] + .004]), { c: 0x11150f, ink: 0, e: 1 });
    const E = P.part('eyes', { parent: 'tree', at: [at[0], at[1] + .03, at[2] + .004], mat: 'glass' }); for (const s of [-1, 1]) { const g = new T.CircleGeometry(.027, 10); g.scale(1, .8, 1); g.translate(s * .042, 0, 0); E.add(g, { c: 0xf0c040, e: 1, ink: 0 }); E.box(s * .042 - .005 + .006, s * .042 + .005 + .006, -.018, .018, .001, .003, { c: 0x10120d, e: 1, ink: 0 }); } }
  if (hang) { arm(V(tr[4]), V([-1, .75, .15]), 2.3, .17, 1, .22); arm(V(tr[5]), V([1, .45, .1]), 2.7, .2, 1, .12); arm(V(tr[5]), V([-.1, 1, -.3]), 1.9, .15, 1, .5);
    B.push(...tr[3], -.5, .1, -.9); limb(B, [[0, .1, 0], [0, .42, 0]], [.12, .1], { ...BARK, ends: 0 }, 6); const c = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.push([Math.cos(a) * .1, .42, Math.sin(a) * .1], [Math.cos(a + .5) * .05, .42 + .1 + R() * .12, Math.sin(a + .5) * .05]); } for (let i = 0; i < 6; i++) B.poly([c[i * 2], c[i * 2 + 1], c[(i * 2 + 2) % 12]], { c: 0xb99a6c, ink: .01 }); B.pop();
    // half a swing: one rope gave up long ago
    const W = P.part('swing', { parent: 'tree', at: [1.12, 2.42, .1], mat: 'wood', hp: 6 }); W.path([[0, 0, 0], [.01, -.8, 0], [0, -1.62, 0]], .026, 0x8d7448, 0); W.push(0, -1.66, 0, .3, 0, -1.12); W.box(-.05, .62, -.02, .025, -.12, .12, { c: 0x9d8357, t: 'wood', ink: .012 }); W.pop(); W.path([[-.05, -1.6, 0], [.05, -1.72, .05], [.0, -1.6, .08]], .024, 0x8d7448, 0); B.path([[1.02, 2.5, .22], [1.18, 2.52, .1], [1.1, 2.4, -.02], [1.02, 2.5, .22]], .03, 0x8d7448, 0); }
  else { arm(V(tr[4]), V([-1, .35, .2]), 2.6, .17, 1, .2); arm(V(tr[5]), V([1, .1, .1]), 2.5, .15, 1, .25); arm(V(tr[6]), V([.7, .9, -.3]), 1.9, .14, 1, .15); arm(V(tr[6]), V([-.8, .8, -.1]), 2.1, .14, 1, .15); }
  foot(F, .95, .8, .1, 7 + (o.seed || 0), 14); for (let i = 0; i < 14; i++) { const a = R() * TAU, r = .7 + R() * .25, x = Math.cos(a) * r, z = Math.sin(a) * r * .85; F.seg([x, 0, z], [x + (R() - .5) * .16, .16 + R() * .16, z + (R() - .5) * .1], .011, 0x2a2c1f, 0); }
  const fall = clods(P, cl, R);
  P.round(0, 0, .42, 0, 2.6); P.spot('hole', [-.05, .42, .36], [0, 0, 0], 'tree');
  return { acts: { bump: { time: 1.3, move(k, p) { const w = Math.sin(k * 30) * (1 - k) ** 2 * .02; p.tree.rotation.set(w, 0, w * 1.4); p.snow.visible = k < .05; fall(k, p); const h = smooth((k - .35) / .4); p.ground.scale.set(1 + h * .5, 1 + h * .9, 1 + h * .5); } } }, // SOUND: dry wood creak, snow thump
    step(dt, t, p) { const b = (t * .37) % 1, look = Math.floor(t * .23) % 3; p.eyes.visible = look !== 1; p.eyes.scale.y = b > .96 ? .1 : 1; p.eyes.position.x = -.05 + (look === 2 ? .025 : -.015); if (p.swing) { p.swing.rotation.z = Math.sin(t * 1.3) * .06 + Math.sin(t * .47) * .04; p.swing.rotation.y = Math.sin(t * .31) * .5; } } };
}
