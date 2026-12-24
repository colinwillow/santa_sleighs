// Things that notice Santa. In ready(A): meet(A, [{ at: [x, y, z], r, go(inside, A) }]) in the asset's own axes; then every frame, in world positions: A.meet(santa.pos, cam.position). go is told once when he comes within r metres and once when he leaves. Either may be missing.
import * as T from 'three';
export function meet(A, list) {
  const inv = new T.Matrix4(), p = new T.Vector3(), is = list.map(() => false), was = A.meet;
  A.meet = (who, cam) => { was?.(who, cam); A.root.updateWorldMatrix(true, false); if (who) p.copy(who).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); list.forEach((n, i) => { const d = who ? Math.hypot(p.x - n.at[0], p.z - n.at[2]) : 99, k = d < n.r + (is[i] ? .35 : 0) && Math.abs(p.y - n.at[1]) < 3; if (k !== is[i]) { is[i] = k; n.go(k, A); } }); }; return A;
}
// a stop that is only there while on() says so (a sign that has fallen, a gate that is shut). In ready(A), before it is placed: when(A, 'partname', () => true or false)
export function when(A, part, on) { for (const s of A.solids) if (s.part === part) { const g = s.g = new T.Object3D(), p = g.position; p.clone = () => new T.Vector3(); p.distanceTo = () => on() ? 0 : 9; } }
