// THE TWO BODIES in the sleigh: who sits in which place, how they climb past each other, what their hands hold. They only sit; steering and shooting is crew.js.
import * as T from 'three';
import { body } from '../../pieces/corner/santa/body.js';
import { sitting } from '../../pieces/corner/santa/sit/sit.js';
import { clasp } from '../../pieces/corner/santa/clasp.js';
import { LIFT } from '../cars/sleigh.js';
import { SWAP } from './numbers.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = (a, b, x) => { const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// the yoke of the second sleigh, as in cars/fly/index.js; the two grips behind the barrels
const YOKE = { y: 1.215 + LIFT, z: .565, lean: .42, r: .295, bar: .034, a: .52 }, rim = x => { const { y, z, lean, r, a } = YOKE, c = Math.cos(a), s = Math.sin(a), l = Math.cos(lean), n = Math.sin(lean); return [[x * r * c, y + r * s * l, z - r * s * n], [-x * s, c * l, -c * n], YOKE.bar]; }, RIM = { 1: rim(1), [-1]: rim(-1) };
// where the root of each body is in each place (its feet's level under the seat): x, y, z
const SEAT = { santa: { wheel: [0, LIFT, 0], turret: [0, -.50, -.16] }, murray: { wheel: [0, LIFT + .20, .10], turret: [0, -.46, -.06] } };
export async function seats(scene, B, A, W) {
  const hull = A.parts.body, tub = W.M.parts.tub, bar = W.M.parts.guns, E = await body(scene, 'elf'), mk = async (B, sit, names) => { const M = { mix: new T.AnimationMixer(B.model), act: {}, D: {}, sit }, c = {}; for (const n of names) { c[n] = await sitting(M, n); } return { B, M, c, k: 0 }; };
  const crew = { santa: await mk(B, '', ['sit_sleigh']), murray: await mk(E, 'elf/', ['sit_sleigh', 'sit_hat']) }, CL = clasp(B); crew.santa.c.sit_sleigh.setEffectiveWeight(1); crew.murray.c.sit_sleigh.setEffectiveWeight(1); const Q = { crew, who: { wheel: 'santa', turret: 'murray' }, t: 1, scared: 0, E };
  const a = V(), b = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), s = V(), up = V(), m = new T.Matrix4(); const seat = (n, place, p, q) => { const o = place === 'wheel' ? hull : tub; o.updateWorldMatrix(true, false); o.matrixWorld.decompose(p, q, s); p.copy(o.localToWorld(s.set(...SEAT[n][place]))); };
  Q.swap = () => { if (Q.t < 1) return false; const w = Q.who; Q.who = { wheel: w.turret, turret: w.wheel }; Q.t = 0; return true; };
  Q.step = dt => { Q.t = Math.min(1, Q.t + dt / SWAP.time); CL.tick(dt); for (const place of ['wheel', 'turret']) { const n = Q.who[place], c = crew[n], other = place === 'wheel' ? 'turret' : 'wheel', R = c.B.root; if (R.parent !== scene) scene.add(R); seat(n, place, a, q); if (Q.t < 1) { seat(n, other, b, q2); const k = sm(0, 1, Q.t); a.lerpVectors(b, a, k); q.copy(q2.slerp(q, k)); up.set(0, 1, 0).applyQuaternion(q); a.addScaledVector(up, Math.sin(Math.PI * Q.t) * (n === 'santa' ? 1.1 : 1.9)); s.set(1, 0, 0).applyQuaternion(q); a.addScaledVector(s, Math.sin(Math.PI * Q.t) * (n === 'santa' ? .35 : -.5)); } R.position.copy(a); R.quaternion.copy(q); if (n === 'murray' && Q.t < 1) R.rotateX(-Q.t * 6.2832);
      const C = c.c; if (C.sit_hat) { c.k += ((Q.scared > .8 && place === 'turret' ? 1 : 0) - c.k) * (1 - Math.exp(-8 * dt)); C.sit_hat.setEffectiveWeight(c.k); C.sit_sleigh.setEffectiveWeight(1 - c.k); } for (const x in C) C[x].time = (C[x].time + dt) % C[x].getClip().duration; c.M.mix.update(0); if (n === 'murray') { const h = c.B.bones.mixamorig_Head; h.rotateX(Q.scared * Math.sin(performance.now() * .05) * .06); } R.updateMatrixWorld(true);
      if (n === 'santa' && Q.t >= 1) for (const [side, x] of [['Left', 1], ['Right', -1]]) place === 'wheel' ? CL.bar(side, hull, ...RIM[x], 1) : CL.bar(side, bar, [x * .17, .02, -.32], [0, 0, 1], .024, 1); } };
  return Q;
}
