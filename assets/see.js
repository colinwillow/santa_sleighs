// The camera inside a room. The game's camera stays as it is; a wall between it and Santa goes away, and comes back when nothing is in between any more.
// In ready(A): see(A, { walls: [{ parts: ['front', ...], n: [x, z], d, both }], ceil: ['roof'], high, in: [x0, x1, z0, z1, y0, y1], look(cam, who), enter(here) })
//   n = which way the wall looks outward, d = how far out it stands along n, both in the asset's own axes. both = a wall between two rooms: it goes whichever side the camera is on
//   parts = names (one may end in *: all that begin like that) or things with .visible that lean on the wall. high = height of the ceiling. in = the room itself: nothing goes away for somebody outside
//   look = every frame while he is in there; enter = once each time he comes in or leaves
// Then every frame, in world positions: A.see(cam.position, santa.pos, rest). It gives back true while he is in the room. rest = what belongs to the street (objects): hidden while he is inside, except a small thing (root.userData.small, a paper on a table) that lies in the room itself.
import * as T from 'three';
const SLACK = .3, R = new Set(), rv = new T.Vector3();
// which room a point of the world lies in (null = outdoors): a paper on a table is not taken through the wall
export const roomOf = p => { for (const r of R) { if (!r.A.root.parent) { R.delete(r); continue; } rv.copy(p); r.A.root.worldToLocal(rv); const b = r.b; if (rv.x > b[0] && rv.x < b[1] && rv.z > b[2] && rv.z < b[3] && rv.y > b[4] - .3 && rv.y < b[5]) return r; } return null; };
export function see(A, o) {
  const inv = new T.Matrix4(), c = new T.Vector3(), p = new T.Vector3(), s = new T.Vector3(), all = Object.keys(A.parts), pick = L => (L || []).flatMap(n => typeof n !== 'string' ? [n] : n.endsWith('*') ? all.filter(q => q.startsWith(n.slice(0, -1))).map(q => A.parts[q]) : A.parts[n] ? [A.parts[n]] : []);
  const W = [...o.walls.map(w => { const at = v => w.n[0] * v.x + w.n[1] * v.z - w.d; return { off: false, L: pick(w.parts), test: on => { const a = at(c), b = at(p), k = on ? -SLACK : .08; return (a > k && b < 0) || (!!w.both && a < -k && b > 0); } }; }), { off: false, L: pick(o.ceil), test: on => c.y > o.high + (on ? -SLACK : -.1) }], kept = new Map(), street = new Map(); let was = false;
  // a part stays away while any of its walls is; what it was before (a thing may hide itself) comes back
  const hide = (gone, kept) => { for (const x of gone) { if (!kept.has(x)) kept.set(x, x.visible); x.visible = false; } for (const [x, v] of [...kept]) if (!gone.has(x)) { x.visible = v; kept.delete(x); } }, none = new Set();
  const lies = x => { if (!x.userData.small) return false; s.copy(x.position).applyMatrix4(inv); const b = o.in; return s.x > b[0] && s.x < b[1] && s.z > b[2] && s.z < b[3] && s.y > b[4] && s.y < b[5]; };
  A.walls = o.walls; R.add({ A, b: o.in }); A.see = (cam, who, rest) => {
    A.root.updateWorldMatrix(true, false); inv.copy(A.root.matrixWorld).invert(); c.copy(cam).applyMatrix4(inv); p.copy(who || cam).applyMatrix4(inv); const b = o.in, m = was ? .12 : 0, here = p.x > b[0] - m && p.x < b[1] + m && p.z > b[2] - m && p.z < b[3] + m && p.y > b[4] - .3 && p.y < b[5]; let ch = false;
    // coming in: first the room is told, so it can show itself; only then is it remembered what goes away. Going out: the other way round
    if (here && !was) { was = true; o.enter?.(true); }
    for (const w of W) { const off = here && w.test(w.off); if (off !== w.off) { w.off = off; ch = true; } } if (ch || kept.size) hide(new Set(W.flatMap(w => w.off ? w.L : [])), kept);
    if (here ? rest : street.size) hide(here ? new Set(rest.filter(x => !lies(x))) : none, street); if (!here && was) { was = false; o.enter?.(false); } if (here) o.look?.(c, p); return here; };
}
