// A face made of blend shapes, laid on his points before the bones turn them (Skip: Colin's own four shapes, skip_face.json out of skip.py).
//   const F = face(B, json); F.set({ open: -1 teeth together .. 0 as modelled .. 1 wide, left, right: his brows, -1 down .. 1 up })   costs nothing while nothing changes
import * as T from 'three';
export function face(B, data) {
  const head = B.bones.mixamorig_Head, v = new T.Vector3(), lists = [], cell = p => [p.x, p.y, p.z].map(a => Math.round(a * 250)), near = new Map(); data.rows.forEach((r, n) => { const k = cell(v.set(r[0], r[1], r[2]).multiplyScalar(1e-4)).join(); (near.get(k) || near.set(k, []).get(k)).push(n); });
  for (const m of [B.skin, B.kit?.ink].filter(Boolean)) {
    const to = new T.Matrix4().multiplyMatrices(m.skeleton.boneInverses[m.skeleton.bones.indexOf(head)], m.bindMatrix), back = new T.Matrix3().setFromMatrix4(to.clone().invert()), P = m.geometry.attributes.position, list = [];
    for (let i = 0; i < P.count; i++) { const p = v.fromBufferAttribute(P, i).applyMatrix4(to), c = cell(p); let best = -1, d = 1.5e-3 ** 2; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const n of near.get([c[0] + a, c[1] + b, c[2] + e].join()) || []) { const r = data.rows[n], q = (r[0] * 1e-4 - p.x) ** 2 + (r[1] * 1e-4 - p.y) ** 2 + (r[2] * 1e-4 - p.z) ** 2; if (q < d) { d = q; best = n; } }
      if (best >= 0) { const r = data.rows[best]; list.push({ i, l: data.left[best], x: P.getX(i), y: P.getY(i), z: P.getZ(i), d: [3, 6, 9, 12].map(k => new T.Vector3(r[k], r[k + 1], r[k + 2]).multiplyScalar(1e-4).applyMatrix3(back)) }); } }
    lists.push({ P, list }); }
  let was = [0, 0, 0]; const clamp = x => Math.min(1, Math.max(-1, x || 0));
  return { count: lists.map(l => l.list.length), set({ open = 0, left = 0, right = 0 } = {}) { const s = [clamp(open), clamp(left), clamp(right)]; if (s.every((a, i) => Math.abs(a - was[i]) < .004)) return; was = s;
    for (const { P, list } of lists) { for (const { i, l, x, y, z, d } of list) { const b = l ? s[1] : s[2]; v.set(x, y, z).addScaledVector(d[s[0] < 0 ? 0 : 1], Math.abs(s[0])).addScaledVector(d[b > 0 ? 2 : 3], Math.abs(b)); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; } } };
}
