// Santa takes something with his right hand and puts it in his mouth, standing or sitting. No words, no clip: the hand goes there by itself on top of whatever he does (../home/limbs.js).
//   const E = eater(H);  E.take({ from(v) the place it lies (world, written into v), stand: [Vector3, yaw] where he steps first (or nothing), held(m, k) every frame while he has it (m = world matrix of the thing in his hand), bite(at) it is gone, crumbs: [light, dark] })
// take gives back false while he is still chewing the last one.
import * as T from 'three';
import { sitter } from './sit.js';
import { limbs } from '../home/limbs.js';
import { soot } from '../home/soot.js';
import { say } from '../sound.js';
const men = new WeakMap(), sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function eater(H) {
  if (men.has(H)) return men.get(H); sitter(H); const { M, P, B } = H, { pose, ask } = M, L = limbs(B), from = new T.Vector3(), m = new T.Vector3(), p = new T.Vector3(), h = new T.Vector3(), here = new T.Vector3(), mat = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1); let o = null, t = 0, yaw0 = 0, dust = null, bent = false;
  // a sitting clip that stands still does not write its bones again: what the hand moved is put back before the next pose, or it would add up
  const moved = ['Spine', 'Spine1', 'Spine2', 'Neck', 'RightArm', 'RightForeArm'].map(n => B.bones['mixamorig_' + n]).filter(Boolean), was = moved.map(b => b.quaternion.clone());
  const END = 1.35, E = { get on() { return !!o; }, take(x) { if (o) return false; o = { ...x, done: 0 }; t = 0; here.copy(P.pos); yaw0 = P.yaw; if (o.stand) P.vel.set(0, 0, 0); return true; } };
  M.ask = (I, y) => { ask(I, y); if (o?.stand && t < .8) { I.x = I.y = 0; I.jump = I.slide = false; I.roll = null; } };
  M.pose = dt => {
    if (o?.stand) { const u = sm(t, 0, .3), d = Math.atan2(Math.sin(o.stand[1] - yaw0), Math.cos(o.stand[1] - yaw0)); if (t < .8) { P.pos.x = here.x + (o.stand[0].x - here.x) * u; P.pos.z = here.z + (o.stand[0].z - here.z) * u; P.yaw = yaw0 + d * u; } }
    if (bent) { bent = false; moved.forEach((b, i) => b.quaternion.copy(was[i])); } pose(dt); dust?.step(dt); if (!o) return; bent = true; moved.forEach((b, i) => was[i].copy(b.quaternion)); t += dt; B.root.updateMatrixWorld(true); const reach = sm(t, .08, .36), up = sm(t, .46, .76);
    if (t < .46) o.from(from); L.bend((o.stand ? .42 : .30) * reach * (1 - up), P.yaw); L.mouth(m); p.copy(from).lerp(m, up); L.arm('Right', p, reach * (1 - sm(t, .92, END)));
    if (t > .38 && !o.done) { L.hand('Right', h); e.set(-.35 - .8 * up, P.yaw, 0, 'YXZ'); h.lerpVectors(from, h, sm(t, .38, .46)); o.held(mat.compose(h, q.setFromEuler(e), one), up); }
    if (t > .84 && !o.done) { o.done = 1; if (o.crumbs) { if (!dust) { dust = soot(...o.crumbs); B.root.parent.add(dust.mesh); } dust.puff(m, new T.Vector3(0, -.7, 0), .26); } say(B.root, 'dn_bite'); o.bite?.(m); } if (t >= END) o = null; };
  men.set(H, E); return E;
}
const inv = new T.Matrix4(), s = new T.Vector3();
// puts a part where a world matrix says, whatever it hangs on
export function put(g, m) { g.parent.updateWorldMatrix(true, false); inv.copy(g.parent.matrixWorld).invert().multiply(m).decompose(g.position, g.quaternion, s); }
// a row of the same thing, eaten one after the other. list = parts; full() lays them all back (when nobody looks)
export function bites(names, o = {}) {
  let n = 0; const rest = new Map(), keep = A => { for (const k of names) { const g = A.parts[k]; if (!rest.has(k)) rest.set(k, [g.position.clone(), g.quaternion.clone()]); } };
  return { get left() { return names.length - n; }, full(A) { keep(A); if (!n) return; n = 0; for (const k of names) { const g = A.parts[k], r = rest.get(k); g.position.copy(r[0]); g.quaternion.copy(r[1]); g.scale.setScalar(1); } },
    go(A, H) { keep(A); if (n >= names.length) { o.none?.(A); return; } const g = A.parts[names[n]], E = eater(H); if (E.take({ crumbs: o.crumbs, stand: o.stand?.(A), from: v => g.getWorldPosition(v), held: m => put(g, m), bite: () => { g.scale.setScalar(.0001); } })) { n++; o.took?.(A); } } };
}
