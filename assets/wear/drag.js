// What hangs on him by itself: a scarf that is much too long, and a string of lights. Points with weight that run into his body (capsules of assets/sack/body.js), lie on the snow and are dragged behind.
import * as T from 'three';
import { bulk } from '../sack/body.js';
import { soft, limb, egg, lathe, glow, curve, rnd, lerp, TAU } from '../yard/util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), bodies = new WeakMap();
const caps = B => { if (!bodies.has(B)) bodies.set(B, bulk(B)); return bodies.get(B); };
// a rope of n points, l apart, r thick; the first ones are held
function rope(n, l, r) {
  const p = Array.from({ length: n }, () => V()), o = p.map(() => V()), d = V(), c = V(), e = V(); let live = false;
  return { p, start() { live = false; }, step(dt, hold, K, ground) {
    const m = hold.length; hold.forEach((h, i) => p[i].copy(h)); if (!live || p[m].distanceTo(p[m - 1]) > 2) { live = true; for (let i = m; i < n; i++) p[i].copy(p[i - 1]).add(d.set(0, -l, 0)); p.forEach((q, i) => o[i].copy(q)); }
    const N = 3, h = Math.min(dt, .034) / N; for (let s = 0; s < N; s++) {
      for (let i = m; i < n; i++) { const q = p[i], low = q.y < ground(q.x, q.z) + r + .012; d.subVectors(q, o[i]); o[i].copy(q); d.multiplyScalar(low ? Math.exp(-14 * h) : Math.exp(-1.6 * h)); if (d.length() > .12) d.setLength(.12); q.add(d); q.y -= 9.8 * h * h; }
      for (let k = 0; k < 5; k++) { for (let i = m; i < n; i++) { d.subVectors(p[i], p[i - 1]); const L = d.length() || 1e-5, f = (L - l) / L; if (i === m) p[i].addScaledVector(d, -f); else { p[i].addScaledVector(d, -f * .5); p[i - 1].addScaledVector(d, f * .5); } }
        // not sharper than cloth bends
        for (let i = Math.max(m, 2); i < n; i++) { d.subVectors(p[i], p[i - 2]); const L = d.length() || 1e-5, w = l * 1.25; if (L < w) { d.multiplyScalar((w - L) / L * .25); p[i].add(d); if (i - 2 >= m) p[i - 2].sub(d); } } }
      for (let i = m; i < n; i++) { const q = p[i]; for (const b of K) { e.subVectors(b.b, b.a); const t = Math.max(0, Math.min(1, d.subVectors(q, b.a).dot(e) / (e.lengthSq() || 1))); c.copy(b.a).addScaledVector(e, t); d.subVectors(q, c); const L = d.length() || 1e-5, R = lerp(b.ra, b.rb, t) + r; if (L < R) q.addScaledVector(d, (R - L) / L); } const y = ground(q.x, q.z) + r; if (q.y < y) q.y = y; } } } };
}
// turns a part so that its -y runs from a to b, and its +z looks along `out`
const x = V(), y = V(), z = V(), M = new T.Matrix4(), lay = (g, a, b, out) => { y.subVectors(a, b).normalize(); z.copy(out).addScaledVector(y, -out.dot(y)); if (z.lengthSq() < 1e-6) z.set(1, 0, 0); z.normalize(); x.crossVectors(y, z); g.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); g.position.copy(a); };
const free = A => A.root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
const body = (B, not = /arm|shoulder|head|hat|bottle|foot|collar/) => { const K = caps(B); return { K, l: K.caps.filter(c => !not.test(c.name)) }; };

// ---- A SCARF, MUCH TOO LONG. Whoever knitted it was thinking of something else. It goes once round his neck and then after him.
const NS = 19, SL = .125, SW = .068, ST = .017, COL = [0x2f7a63, 0xe8d6a4, 0xd9962e, 0xe8d6a4];
export function scarf(P) {
  // round his neck: a thick roll and the short end in front, in the axes of the neck; lying down it is the heart of the coil
  const B = P.part('it', { mat: 'cloth', hp: 3 }), turn = (n, a0, a1, r0, r1, y0, y1, sag, w, th, k0) => { const p = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = lerp(a0, a1, u), f = Math.cos(a); return [Math.sin(a) * (lerp(r0, r1, u) + .010 * Math.sin(a * 3 + k0)), lerp(y0, y1, u) - sag * Math.max(0, f) + .012 * Math.sin(a * 2 + k0), .012 + f * lerp(r0, r1, u)]; }); for (let i = 0; i < n; i += 2) { const h = w * (.92 + .16 * Math.abs(Math.sin(i * 1.7 + k0))); soft(B, [p[i], p[i + 1], p[i + 2]], [[h, th], [h * 1.06, th * 1.15], [h, th]], 3, { c: COL[(i / 2 + k0) % 4], t: 'cloth', up: [Math.sin(lerp(a0, a1, (i + 1) / n)), .25, Math.cos(lerp(a0, a1, (i + 1) / n))], e: .14 }, 7); } };
  // one and a half times round: the lower turn hangs in front, the upper one lies slanted on it, the short end sticks out in front
  turn(16, -2.6, 3.9, .222, .238, -.035, -.02, .045, .058, .022, 0); turn(12, .5, 5.6, .205, .222, .045, .02, .02, .050, .022, 2);
  soft(B, [[.10, -.02, .238], [.125, -.09, .262], [.12, -.19, .268], [.135, -.27, .262]], [[.040, .018], [.052, .02], [.055, .018], [.057, .016]], 5, { c: COL[2], t: 'cloth', up: [.2, 0, 1], e: .14 }, 7); for (let k = 0; k < 5; k++) B.seg([.092 + k * .022, -.268, .262], [.088 + k * .024, -.315, .265], .010, k % 2 ? 0xe8d6a4 : 0x2f7a63, 0);
  for (let i = 0; i < NS; i++) { const S = P.part('s' + i, { mat: 'cloth', hp: 1 }), c = COL[i % 4], w = SW * (1 + .05 * Math.sin(i * 2)); soft(S, [[0, .012, 0], [0, -.03, 0], [0, -SL + .03, 0], [0, -SL - .012, 0]], [[w * .97, ST], [w * 1.02, ST * 1.1], [w * 1.02, ST * 1.1], [w * .97, ST]], 2, { c, t: 'cloth', up: [0, 0, 1], e: .14 }, 6);
    // ribs, a dropped stitch, a patch; the last one has a fringe
    for (const s of [1, -1]) for (let k = -2; k <= 2; k++) if ((k + i) % 5) S.seg([k * w * .33, -.008, s * (ST * 1.05 - Math.abs(k) * .002)], [k * w * .33, -SL + .01, s * (ST * 1.05 - Math.abs(k) * .002)], .0034, c === 0x2f7a63 ? 0x1d4c3e : 0x9c7a3c, 0); if (i === 9) for (const s of [1, -1]) { S.quad(...[[-.03, -.09], [.035, -.082], [.03, -.03], [-.034, -.036]].map(([x, y]) => [x * s, y, s * (ST * 1.2)]), { c: 0xb5402c, t: 'cloth', ink: .004 }); }
    if (i === NS - 1) for (let k = 0; k < 7; k++) { const x = lerp(-w * .85, w * .85, k / 6); S.path([[x, -SL, 0], [x + .004, -SL - .03, .003], [x + (k % 2 ? .008 : -.008), -SL - .075, 0]], .011, k % 2 ? 0xe8d6a4 : 0xd9962e, 0); } }
  const rest = p => { for (let i = 0; i < NS; i++) { const at = u => { const a = u * SL / .19 + 1, r = .13 + u * .0085; return V(Math.sin(a) * r, .03 + (u < 8 ? .045 : .0) + (u > 7 && u < 9 ? (9 - u) * .02 : 0), Math.cos(a) * r); }; lay(p['s' + i], at(i), at(i + 1), UP); } p.it.position.set(0, .06, 0); };
  let done = false; return { live(dt, t, p) { if (!done) { done = true; rest(p); } }, dress: { on({ B: S, A, scene, ground }) { done = false; const { K, l } = body(S), R = rope(NS + 1, SL, ST + .012), nk = S.bones.mixamorig_Spine2, hold = [V(), V(), V()], out = V(), mid = V(), p = A.parts, a = V(), m = new T.Matrix4(); free(A); scene.add(A.root); A.root.position.set(0, 0, 0); A.root.rotation.set(0, 0, 0); A.root.updateMatrixWorld(true);
    return { step(dt) { A.root.visible = S.skin.visible; nk.updateWorldMatrix(true, false); K.step(dt); m.copy(nk.matrixWorld).multiply(M.makeTranslation(...SCARF.at)); m.decompose(p.it.position, p.it.quaternion, a); p.it.rotateX(SCARF.tip); p.it.updateMatrix(); hold.forEach((h, i) => h.fromArray(SCARF.hold[i]).applyMatrix4(p.it.matrix)); R.step(dt, hold, l, ground); mid.setFromMatrixPosition(nk.matrixWorld);
      for (let i = 0; i < NS; i++) { const u = R.p[i], w = R.p[i + 1]; out.copy(u).add(w).multiplyScalar(.5).sub(mid).setY(0); if (out.lengthSq() < 1e-5) out.set(0, 0, 1); out.normalize().multiplyScalar(Math.min(1, Math.abs(u.y - w.y) / SL * 1.3)); out.y += .35; lay(p['s' + i], u, w, out); } }, off() { done = false; } }; } } };
}
export const SCARF = { at: [0, .235, .03], tip: .20, hold: [[.10, .03, -.225], [.108, .015, -.290], [.110, -.075, -.315]] };

// ---- A STRING OF LIGHTS ROUND THE BELLY. When he runs they chase each other. The plug comes along.
const NB = 13, NC = 12;
export function lights(P) {
  const C = [0xf0b23c, 0xd8452e, 0x58b09a, 0xf0b23c, 0xe06a34], names = [];
  const IT = P.part('it', { mat: 'glass', hp: 2 }); IT.box(-.012, .012, -.012, .012, -.02, .02, { c: 0x26332c, ink: .004 });
  for (let i = 0; i < NB; i++) { const b = P.part('b' + i, { mat: 'glass', hp: 1 }), c = C[i % 5]; b.add(new T.LatheGeometry([[0, -.082], [.020, -.066], [.031, -.034], [.027, -.006], [.014, .012]].map(q => new T.Vector2(...q)), 6), { c, e: 1.6, hull: 1, ink: 0 }); b.add(new T.CylinderGeometry(.013, .017,   .03, 5, 1).translate(0, .022, 0), { c: 0x26332c, hull: 1, ink: 0 }); b.add(new T.PlaneGeometry(.006, .03).rotateZ(.14).translate(.008, -.028, .031), { c: 0xfff4cf, e: 1.4, ink: 0 }); names.push('b' + i); }
  for (let i = 0; i < NB + NC; i++) { const w = P.part('w' + i, { mat: 'rubber', hp: 1 }); w.add(new T.CylinderGeometry(.0068, .0068, 1, 4, 1).translate(0, -.5, 0), { c: 0x2c4a3c, hull: 1, ink: 0 }); }
  { const G = P.part('plug', { mat: 'rubber', hp: 1 }); lathe(G, [[.004, 0], [.016, -.008], [.022, -.034], [.020, -.05], [0, -.05]].reverse(), { c: 0x2c332c }, 9); for (const s of [-1, 1]) G.box(s * .009 - .0025, s * .009 + .0025, -.078, -.05, -.004, .004, { c: 0xd8c27a, ink: .002 }); }
  const wire = (g, a, b, out) => { lay(g, a, b, out); g.scale.set(1, Math.max(.001, a.distanceTo(b)), 1); }, on = Array(NB).fill(1), set = (p, i, k) => { if (on[i] !== k) { on[i] = k; glow(p['b' + i], k); } };
  const rest = p => { const at = u => { const a = u * .92, r = .06 + u * .0062; return V(Math.sin(a) * r, .022 + (u % 7 < 2 ? .02 : 0), Math.cos(a) * r); }, all = Array.from({ length: NB + NC + 1 }, (_, i) => at(i)); for (let i = 0; i < NB + NC; i++) wire(p['w' + i], all[i], all[i + 1], UP); for (let i = 0; i < NB; i++) { const d = all[i].clone().setY(0).normalize(); lay(p['b' + i], all[i], all[i].clone().addScaledVector(d, 1).add(V(0, .12, 0)), UP); } const e = all.at(-1); lay(p.plug, e, e.clone().add(V(.3, 0, .8)), UP); p.it.position.set(0, .01, 0); p.it.scale.setScalar(1); };
  let done = false; return { live(dt, t, p) { if (!done) { done = true; rest(p); } for (let i = 0; i < NB; i++) set(p, i, Math.sin(t * .9 + i * 2.4) > -.75 ? 1 : .12); },
    dress: { on({ B: S, A, H, scene, ground, over }) { done = false; const p = A.parts, g = S.skin.geometry, X = g.attributes.position, names = S.skin.skeleton.bones.map(b => b.name), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, on1 = i => { let w = 0; for (let j = 0; j < 4; j++) if (/Spine1?$|Hips$/.test(names[si.getComponent(i, j)])) w += sw.getComponent(i, j); return w > .5; };
      // its places: for each bulb the point of his skin nearest to a line that sags round him, above the belt
      const spot = Array.from({ length: NB }, (_, i) => { const a = LIGHTS.from + i / NB * TAU, y = LIGHTS.y + LIGHTS.sag * Math.cos(a) + (i % 2 ? .012 : -.012); let best = 0, bd = 9; for (let k = 0; k < X.count; k++) { const x = X.getX(k), z = X.getZ(k) + .03, dy = X.getY(k) - y; if (Math.abs(dy) > .07 || Math.hypot(x, z) < .15 || !on1(k)) continue; const da = Math.atan2(x, z) - a, d = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) * .3 + Math.abs(dy) * 1.0 - Math.hypot(x, z) * .12; if (d < bd) { bd = d; best = k; } } return { k: best, dy: y - X.getY(best) }; });
      const { K, l } = body(S), R = rope(NC + 1, .085, .012), hold = [V()], q = spot.map(() => V()), out = spot.map(() => V()), mid = V(), a = V(), b = V(), sp = S.bones.mixamorig_Spine, sw1 = spot.map(() => ({ x: 0, v: 0 })); let t = 0, ph = 0, last = null; free(A); scene.add(A.root); A.root.position.set(0, 0, 0); A.root.rotation.set(0, 0, 0); p.it.scale.setScalar(.001);
      return { step(dt) { A.root.visible = S.skin.visible; t += dt; K.step(dt); S.skin.skeleton.update(); mid.setFromMatrixPosition(sp.matrixWorld); const v = H.P.vel, run = Math.hypot(v.x, v.z);
        spot.forEach((s, i) => { S.skin.getVertexPosition(s.k, q[i]).applyMatrix4(S.skin.matrixWorld); out[i].subVectors(q[i], mid).setY(0).normalize(); q[i].addScaledVector(out[i], LIGHTS.out + (over() ? .032 : 0)); q[i].y += s.dy * 1.32; });
        for (let i = 0; i < NB; i++) { const n = q[(i + 1) % NB]; if (i < NB - 1) wire(p['w' + i], q[i], n, out[i]); const w = sw1[i]; w.v += (-w.x * 120 + run * 9 * Math.sin(t * 17 + i * 1.9)) * Math.min(dt, .03); w.v *= Math.exp(-5 * dt); w.x = Math.max(-.7, Math.min(.7, w.x + w.v * Math.min(dt, .03))); a.set(-out[i].z, 0, out[i].x); b.copy(q[i]).addScaledVector(UP, -1).addScaledVector(a, w.x).addScaledVector(out[i], .22); lay(p['b' + i], a.copy(q[i]).addScaledVector(UP, -.012), b, out[i]); }
        // the end hangs down at his hip and drags the plug
        hold[0].copy(q[NB - 1]); R.step(dt, hold, l, ground); for (let i = 0; i < NC; i++) wire(p['w' + (NB - 1 + i)], R.p[i], R.p[i + 1], out[NB - 1]); p['w' + (NB + NC - 1)].scale.setScalar(.001); lay(p.plug, R.p[NC], a.copy(R.p[NC]).multiplyScalar(2).sub(R.p[NC - 1]), out[NB - 1]);
        // standing they glow, walking they wink, running they chase each other
        ph += dt * (run > 3 ? 11 : run > .6 ? 4 : .8); for (let i = 0; i < NB; i++) set(p, i, run > 3 ? ((i + (ph | 0)) % 3 === 0 ? 1 : .08) : run > .6 ? ((i + (ph | 0)) % 2 ? 1 : .1) : Math.sin(ph * 1.7 + i * 2.4) > -.8 ? 1 : .15); }, off() { done = false; p.it.scale.setScalar(1); } }; } } };
}
export const LIGHTS = { y: .15, sag: -.035, out: .02, from: 2.6 };
