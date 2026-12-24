// The camera inside a room. The game's camera stays as it is; a wall it stands behind goes away, and comes back when it is inside again.
// In ready(A): see(A, { walls: [{ parts: ['front', ...], n: [x, z], d }], ceil: ['roof'], high, in: [x0, x1, z0, z1, y0, y1], look(cam, who) every frame while he is in there })
//   n = which way the wall looks outward, d = how far out it stands along n, both in the asset's own axes. high = height of the ceiling. in = the room itself: walls only go away for somebody who is in there
// Then every frame: A.see(cam.position, santa.pos). It gives back true while he is in the room. A name may end in * (all parts that begin like that).
import * as T from 'three';
const SLACK = .3;
export function see(A, o) {
  const inv = new T.Matrix4(), c = new T.Vector3(), p = new T.Vector3(), all = Object.keys(A.parts), pick = L => (L || []).flatMap(n => n.endsWith('*') ? all.filter(q => q.startsWith(n.slice(0, -1))) : A.parts[n] ? [n] : []);
  const W = [...o.walls.map(w => ({ w, off: false, at: (c, on) => w.n[0] * c.x + w.n[1] * c.z - w.d + (on ? SLACK : .08), L: pick(w.parts) })), { off: false, at: (c, on) => c.y - o.high + (on ? SLACK : .1), L: pick(o.ceil) }], kept = new Map(); let was = false;
  // a part stays away while any of its walls is; what it was before (a thing may hide itself) comes back
  const set = () => { const gone = new Set(W.flatMap(w => w.off ? w.L : [])); for (const n of gone) if (!kept.has(n)) kept.set(n, A.parts[n].visible); for (const [n, v] of [...kept]) if (gone.has(n)) A.parts[n].visible = false; else { A.parts[n].visible = v; kept.delete(n); } };
  A.walls = o.walls; A.see = (cam, who) => { A.root.updateWorldMatrix(true, false); inv.copy(A.root.matrixWorld).invert(); c.copy(cam).applyMatrix4(inv); p.copy(who || cam).applyMatrix4(inv); const b = o.in, m = was ? .12 : 0, here = p.x > b[0] - m && p.x < b[1] + m && p.z > b[2] - m && p.z < b[3] + m && p.y > b[4] - .3 && p.y < b[5]; let ch = false; for (const w of W) { const off = here && w.at(c, w.off) > 0; if (off !== w.off) { w.off = off; ch = true; } } if (ch || kept.size) set(); if (here !== was) { was = here; o.enter?.(here); } if (here) o.look?.(c, p); return here; };
}
