// THE HOLSTERS ON HIS HIPS (Colin, Dec 27: "the pistol needs to have a spot on his hip so that before he picks up the bag, he quickly puts the pistol on his hip and then grabs the bag"): thick worn leather, open in front, the pistol's red nose looks out below. Drawn in the axes of the fat pistol (pistol.js), so whatever holds the pistol there holds this. opt.left = for his left hip
// Where it hangs and how the hand goes there: HOLSTER, used by hold.js. arm.js says when
import * as T from 'three';
import { bolts, strap } from './bits.js';
// at: from the middle of his hips to the pistol's own origin, his left side, metres (the right one mirrored); rot: muzzle down, a little out; leg: so much of his thigh's swing it goes along with
// in, out: seconds. The hand is there at `there`, down it goes from `slide` metres above until `home`, and the hand is empty at `free` (shares of `in`)
export const HOLSTER = { at: [.45, .06, -.33], rot: [1.5, 0, .10], leg: .3, in: .35, out: .16, slide: .17, there: .34, home: .72, free: .80, /* the elbow goes out and back, not forward */ elbow: [.35, .15, -1] };
export function holster(P, opt = {}) {
  const s = opt.left ? -1 : 1, B = P.part('body', { at: [0, 0, 0], mat: 'cloth', hp: 40 }), hide = { c: 0x6a3f24, t: 'cloth', ink: .005 }, edge = { c: 0x8a5a35, t: 'cloth', ink: .003 }, gold = { c: 0xcf9a44, t: 'metal' }, thread = 0xd8c496;
  // the shell: round, narrower towards the muzzle, thick at both ends. [z, half its width, from y, to y]
  const N = 20, ringAt = ([z, x, a, b], d) => Array.from({ length: N }, (_, i) => { const t = i / N * 6.2832, c = Math.cos(t), n = Math.sin(t), e = .62; return [Math.sign(c) * Math.abs(c) ** e * (x - d), (a + b) / 2 + Math.sign(n) * Math.abs(n) ** e * ((b - a) / 2 - d), z]; });
  const skin = (L, o) => { const pos = [], uv = []; for (let k = 1; k < L.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, q = [L[k - 1][i], L[k - 1][j], L[k][j], L[k][i]]; for (const n of [0, 1, 2, 0, 2, 3]) { pos.push(...q[n]); uv.push(i * .05, k * .1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); B.add(g, { ink: 0, ang: 60, hull: 1, ...o }); };
  const W = [[.012, .094, .15, .506], [.085, .092, .152, .504], [.125, .088, .185, .5], [.17, .083, .226, .497], [.262, .08, .232, .492]], lip = (z0, z1, w, o) => skin([ringAt([z0, ...w], .02), ringAt([z0, ...w], 0), ringAt([(z0 + z1) / 2, w[0] + .005, w[1] - .005, w[2] + .005], 0), ringAt([z1, ...w], 0), ringAt([z1, ...w], .02)], o);
  skin(W.map(w => ringAt(w, 0)), hide); skin([...W].reverse().map(w => ringAt(w, .012)), { c: 0x2c1a10, t: 'none', hull: 0 }); lip(-.016, .02, [.101, .143, .513], edge); lip(.25, .272, [.086, .226, .498], edge);
  // seams along the slide and round the trigger guard, a brass stud, the strap that goes over his belt
  for (const k of [-1, 1]) for (const [y, z0, z1] of [[.462, .035, .24], [.27, .15, .24]]) for (let z = z0; z < z1; z += .024) B.seg([k * .0905, y, z], [k * .0875, y, z + .013], .005, thread, 0);
  bolts(B, [[-s * .092, .36, .07]], .017, gold); strap(B, [[s * .094, .36, .06], [s * .104, .36, -.02], [s * .118, .36, -.10], [s * .135, .36, -.135], [s * .15, .36, -.10]], .042, .014, edge, [0, 1, 0]);
  P.box(-.11, .11, .19, .52, -.2, .27); P.spot('rest', [0, .36, .1]); return {};
}
const sm = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x), part = (u, a, b) => sm((u - a) / (b - a));
// one hip. H.B, side, s = how large, body = 1 for Santa. place(p, q, up): the pistol's place there in the world, `up` = metres still above it
export function onHip(B, side, A, s, body = 1) {
  const x = side === 'Left' ? 1 : -1, bone = n => { const o = B.bones['mixamorig_' + n], i = B.skin.skeleton.bones.indexOf(o), r = new T.Quaternion(); if (i >= 0) new T.Matrix4().multiplyMatrices(B.skin.skeleton.boneInverses[i], B.skin.bindMatrix).decompose(new T.Vector3(), r, new T.Vector3()); return { o, r }; };
  const hips = bone('Hips'), leg = bone(side + 'UpLeg'), Q0 = new T.Quaternion(), Q1 = new T.Quaternion(), m = new T.Matrix4(), lie = new T.Quaternion().setFromEuler(new T.Euler(HOLSTER.rot[0], 0, HOLSTER.rot[2] * x, 'ZXY')), v = new T.Vector3(), p0 = new T.Vector3(), up1 = new T.Vector3();
  const since = (k, o) => { k.o.updateWorldMatrix(true, false); return o.setFromRotationMatrix(m.extractRotation(k.o.matrixWorld)).multiply(k.r); };
  A.root.traverse(o => { o.frustumCulled = false; }); A.root.scale.setScalar(s); A.root.visible = false; B.root.add(A.root); const loc = new T.Quaternion();
  const place = (p, q, up = 0) => { since(hips, Q0); since(leg, Q1); v.set(HOLSTER.at[0] * x, HOLSTER.at[1], HOLSTER.at[2]).multiplyScalar(body).applyQuaternion(Q0); p.setFromMatrixPosition(hips.o.matrixWorld).add(v); q.copy(Q0).slerp(Q1, HOLSTER.leg).multiply(lie); /* it turns round the belt, not round the pistol's grip */ if (up) p.addScaledVector(up1.set(0, 0, -1).applyQuaternion(q), up); return p; };
  return { place, phase: u => ({ hand: part(u, 0, HOLSTER.there), up: 1 - part(u, HOLSTER.there, HOLSTER.home), gun: part(u, HOLSTER.there + .1, HOLSTER.free) }), draw(on) { A.root.visible = on && B.skin.visible && B.root.visible; if (!A.root.visible) return; place(p0, loc); B.root.worldToLocal(p0); A.root.position.copy(p0); A.root.quaternion.setFromRotationMatrix(m.extractRotation(B.root.matrixWorld)).invert().multiply(loc); A.root.updateMatrixWorld(true); }, gone() { A.root.visible = false; } };
}
