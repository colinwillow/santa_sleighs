// Things that notice Santa. In ready(A): meet(A, [{ at: [x, y, z], r, go(inside, A) }]) in the asset's own axes; then every frame, in world position: A.meet(santa.pos). go is told once when he comes within r metres and once when he leaves.
import * as T from 'three';
export function meet(A, list) {
  const inv = new T.Matrix4(), p = new T.Vector3(), is = list.map(() => false);
  A.meet = who => { A.root.updateWorldMatrix(true, false); if (who) p.copy(who).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); list.forEach((n, i) => { const d = who ? Math.hypot(p.x - n.at[0], p.z - n.at[2]) : 99, k = d < n.r + (is[i] ? .35 : 0) && Math.abs(p.y - n.at[1]) < 3; if (k !== is[i]) { is[i] = k; n.go(k, A); } }); }; return A;
}
