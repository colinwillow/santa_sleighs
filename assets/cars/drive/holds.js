// WHAT HIS HANDS HOLD ON TO WHILE HE GETS INTO A CAR AND OUT OF IT. The body comes from somewhere else (a clip, board.js); this lays both arms on it every frame, through santa/clasp.js and santa/rig.js, so an elbow stays outside of him and a fist closes on what is really there.
//   const G = holds(H.B, A);     A = the car (assets/kit.js)
//   G.lay(side, list, t, k)      after the pose of the frame. list: [from, until, place, arc], in seconds; between two of them the hand travels, `arc` metres out of the straight line, seen from the one it leaves
//     place = null: the arm of the pose. Otherwise { in: name of a part ('' = the car), at: [x, y, z], way: [x, y, z] where the bar runs, towards his thumb, r: half its thickness, pole: where his elbow goes if not out, back and down, firm: 1 = there and nowhere else, flat: 1 = the open hand lies on top of it, palm down, instead of a fist round it }, in the car's own metres as it stands with everything shut
//   gives back how far the hand stays short, in metres
import * as T from 'three';
import { clasp } from '../../../pieces/corner/santa/clasp.js';
import { rig } from '../../../pieces/corner/santa/rig.js';
import { sm } from '../../../pieces/corner/santa/moves.js';
const V = () => new T.Vector3();
export function holds(B, A) {
  const CL = clasp(B), R = rig(B), DOWN = V().set(0, -1, 0), pt = V(), FLAT = { at: 'palm', palm: DOWN }, p0 = V(), p1 = V(), d0 = V(), d1 = V(), w = V(), pole = V(), inv = new T.Matrix4(), hand = { Left: B.bones.mixamorig_LeftHand, Right: B.bones.mixamorig_RightHand }, shut = new Map();
  // where a part's own zero lies while it is shut: its turn is taken off, so a place on the door is written as if the door were closed
  const zero = n => { let z = shut.get(n); if (!z) shut.set(n, z = A.parts[n].position.clone()); return z; };
  const where = (o, side, p, d) => { if (!o) { p.setFromMatrixPosition(hand[side].matrixWorld).applyMatrix4(inv); d.set(0, 0, 0); return; } p.fromArray(o.at); d.fromArray(o.way); if (o.in) { const g = A.parts[o.in]; p.sub(zero(o.in)).applyMatrix4(g.matrix); d.transformDirection(g.matrix); } };
  return { CL, lay(side, L, t, k = 1) {
    let j = 0; for (let i = 0; i < L.length; i++) if (L[i][0] <= t) j = i; const a = L[j], b = L[j + 1], go = b && t > a[1] ? sm(t, a[1], b[0]) : 0, A0 = a[2], B0 = b?.[2]; if (!A0 && !(go > 0 && B0)) return 0;
    inv.copy(A.root.matrixWorld).invert(); if (a[2]?.in) A.parts[a[2].in].updateMatrix(); if (B0?.in) A.parts[B0.in].updateMatrix(); where(A0, side, p0, d0); let r = A0?.r ?? .04, q = 1;
    if (go > 0) { where(B0, side, p1, d1); if (!A0) { q = go; p0.copy(p1); d0.copy(d1); r = B0.r; } else if (!B0) q = 1 - go; else { p0.lerp(p1, go); d0.lerp(d1, go).normalize(); r = A0.r + (B0.r - A0.r) * go; } const s = Math.sin(Math.PI * go); if (a[3]) p0.add(w.fromArray(a[3]).multiplyScalar(s)); /* open while it travels */ r += .03 * s; }
    const e = A0?.pole, f = go > 0 && B0?.pole; if (e || f) { pole.set(side === 'Left' ? .62 : -.62, -.58, -.52); if (e) pole.lerp(w.fromArray(e), 1 - go); if (f) pole.lerp(w.fromArray(f), go); pole.transformDirection(A.root.matrixWorld); pole.own = A0?.firm || go > 0 && B0?.firm ? 'exact' : undefined; }
    const g = (A0?.flat ? 1 - go : 0) + (go > 0 && B0?.flat ? go : 0); r += (.075 - r) * g; const short = CL.bar(side, A.root, p0.toArray(), d0.toArray(), r, q * k, null, e || f ? pole : true); if (!(g > 0)) return short;
    pt.copy(p0).applyMatrix4(A.root.matrixWorld); FLAT.k = g * q * k; FLAT.pole = e || f ? pole : undefined; return R.hand(side, pt, FLAT); } };
}
