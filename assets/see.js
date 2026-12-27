// The camera inside a room. The game's camera stays as it is; a wall between it and Santa goes away, and comes back when nothing is in between any more.
// In ready(A): see(A, { walls: [{ parts: ['front', ...], n: [x, z], d, both }], ceil: ['roof'], high, in: [x0, x1, z0, z1, y0, y1], look(cam, who), enter(here) })
//   n = which way the wall looks outward, d = how far out it stands along n, both in the asset's own axes. both = a wall between two rooms: it goes whichever side the camera is on
//   parts = names (one may end in *: all that begin like that) or things with .visible that lean on the wall. high = height of the ceiling. in = the room itself: nothing goes away for somebody outside
//   solid = true: the walls stay (the camera of this room keeps inside, CAM.small.box.tight). One goes only while the lens really is on its other side: he has just come in and it follows him; a wall's own kept() = true keeps it even then
//   band = he counts as in the room until he is so many metres out of it (.4 if not said; A.holds). enter(false) comes only then, so the camera changes once at a door and not to and fro while he stands in it
//   look = every frame while he is in there; enter = once each time he comes in or leaves
// Then every frame, in world positions: A.see(cam.position, santa.pos, rest). It gives back true while he is in the room. rest = what belongs to the street (objects): hidden while he is inside, except a small thing (root.userData.small, a paper on a table) that lies in the room itself.
//   the wall with the door (parts has 'door') goes and comes in dots, .25 s (assets/fade.js); door: [...] = more that hangs on it outside (sign, awning)
import * as T from 'three';
import { fade } from './fade.js';
import { CAM } from '../pieces/corner/santa/camera.js';
const SLACK = .3, R = new Set(), rv = new T.Vector3();
// which room a point of the world lies in (null = outdoors): a paper on a table is not taken through the wall
export const roomOf = p => { for (const r of R) { if (!r.A.root.parent) { R.delete(r); continue; } rv.copy(p); r.A.root.worldToLocal(rv); const b = r.b; if (rv.x > b[0] && rv.x < b[1] && rv.z > b[2] && rv.z < b[3] && rv.y > b[4] - .3 && rv.y < b[5]) return r; } return null; };
export function see(A, o) {
  const inv = new T.Matrix4(), c = new T.Vector3(), p = new T.Vector3(), s = new T.Vector3(), all = Object.keys(A.parts), pick = L => (L || []).flatMap(n => typeof n !== 'string' ? [n] : n.endsWith('*') ? all.filter(q => q.startsWith(n.slice(0, -1))).map(q => A.parts[q]) : A.parts[n] ? [A.parts[n]] : []);
  const W = [...o.walls.map(w => { const at = v => w.n[0] * v.x + w.n[1] * v.z - w.d; return { off: false, L: pick(w.parts), kept: () => !!w.kept?.() && at(c) > .03, test: on => { const a = at(c), b = at(p); if (o.solid) return !CAM.gated && !(w.kept && w.kept()) && a > (on ? -.02 : .03) && b < 0; const k = (on ? -SLACK : .08) - (!w.both && b > -.6 ? .5 : 0); /* he stands right in it (a doorway): it makes way before the lens touches it */ return (a > k && (b < 0 || !w.both)) || (!!w.both && a < -k && b > 0); } }; }), { off: false, L: pick(o.ceil), test: on => c.y > o.high + (on ? -SLACK : -.1) }], kept = new Map(), street = new Map(); let was = false, held = false;
  // a part stays away while any of its walls is; what it was before (a thing may hide itself) comes back
  const hide = (gone, kept) => { for (const x of gone) { if (!kept.has(x)) kept.set(x, x.visible); x.visible = false; } for (const [x, v] of [...kept]) if (!gone.has(x)) { x.visible = v; kept.delete(x); } }, none = new Set();
  const lies = x => { if (!x.userData.small) return false; s.copy(x.position).applyMatrix4(inv); const b = o.in; return s.x > b[0] && s.x < b[1] && s.z > b[2] && s.z < b[3] && s.y > b[4] && s.y < b[5]; };
  const leaf = o.walls.findIndex(w => (w.parts || []).some(x => x === 'door' || x === A.parts.door)), F = leaf < 0 || !A.parts.door ? null : fade(A.root, [...new Set([...W[leaf].L, ...pick(o.door)])]); A.fade5 = F;
  A.walls = o.walls; A.room5 = o.in; const own = { A, b: o.in }; R.add(own); A.see = (cam, who, rest) => { F?.before(); /* a house that has been off the stage is forgotten below: here it is again */ if (A.root.parent) R.add(own);
    A.root.updateWorldMatrix(true, false); inv.copy(A.root.matrixWorld).invert(); c.copy(cam).applyMatrix4(inv); p.copy(who || cam).applyMatrix4(inv); const b = o.in, m = was ? .12 : 0, here = p.x > b[0] - m && p.x < b[1] + m && p.z > b[2] - m && p.z < b[3] + m && p.y > b[4] - .3 && p.y < b[5]; let ch = false;
    // he went out: for o.band metres more it still counts as his room for the walls and for whoever holds the camera (A.holds), so that nothing goes to and fro while he stands in the door
    { const e = held ? o.band ?? .4 : 0; held = here || (held && p.x > b[0] - e && p.x < b[1] + e && p.z > b[2] - e && p.z < b[3] + e && p.y > b[4] - 1 && p.y < b[5]); A.holds = held; if (held && !here) { p.x = Math.min(b[1] - .05, Math.max(b[0] + .05, p.x)); p.z = Math.min(b[3] - .05, Math.max(b[2] + .05, p.z)); } }
    // coming in: first the room is told, so it can show itself; only then is it remembered what goes away. Going out: the other way round
    if (here && !was) { was = true; o.enter?.(true); }
    for (const w of W) { const off = held && w.test(w.off); if (off !== w.off) { w.off = off; ch = true; } } if (ch || kept.size) hide(new Set(W.flatMap(w => w.off ? w.L : [])), kept);
    /* the lens still beyond a kept wall: the street stays in the picture until it is through */ if (here ? rest : street.size) hide(here && !W.some(w => w.kept?.()) ? new Set(rest.filter(x => !lies(x))) : none, street); if (!held && was) { was = false; o.enter?.(false); } if (here) o.look?.(c, p); F?.after(Math.hypot(p.x, p.z) < 14 + Math.max(b[1], b[3])); return here; };
}
