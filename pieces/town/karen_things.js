// What belongs to Karen (karen.js): travel mug, the very small dog, and for as long as the waitress stands in for her, curlers and glasses. Also the cookie in his beard and what crosses the road.
// Each is a group around the point it hangs on, in metres, looking at +z. No sheet of paint of their own: flat colours of the street's builder, outline by hull.
import * as T from 'three';
import { Build, rnd } from '../corner/build.js';
export const group = (B, M) => { const g = new T.Group(); for (const m of B.meshes(M)) if (m.geometry.attributes.position?.count) { m.frustumCulled = false; g.add(m); } return g; };
export const ball = (B, x, y, z, rx, ry, rz, o, n = 1) => { const g = new T.IcosahedronGeometry(1, n); g.scale(rx, ry, rz); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, ...o }); };
const cone = (B, a, b, r, o, n = 5) => { const p = new T.Vector3(...a), d = new T.Vector3(...b).sub(p), l = d.length(), g = new T.ConeGeometry(r, l, n); g.translate(0, l / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(p.x, p.y, p.z); return B.add(g, { hull: 1, ink: 0, ...o }); };
// round, standing, open or closed: from y0 to y1
export const can = (B, y0, y1, r0, r1, o, n = 10) => { const g = new T.CylinderGeometry(r1, r0, y1 - y0, n); g.translate(0, (y0 + y1) / 2, 0); return B.add(g, { hull: 1, ink: 0, ...o }); };
export function mug(M) { const B = new Build(), s = 0xb9b7a6; can(B, -.075, -.050, .031, .034, { c: 0x4a2f20 }); can(B, -.050, .052, .034, .041, { c: s, gloss: .5 }); can(B, -.012, .022, .0385, .0400, { c: 0x8f8f83 }); can(B, .052, .070, .044, .044, { c: 0x4a2f20 }); can(B, .070, .084, .038, .034, { c: 0x33211a }); B.box(-.007, .007, .083, .090, .012, .027, { c: 0x1c1410, ink: 0 }); return group(B, M); }
// curlers in rows over her head, from the forehead to the neck: a pink net at both ends, her hair wound round the middle. C = middle of the hair, R = half its size
export function curlers(M, C = [0, .262, -.030], R = [.212, .190, .205]) {
  const B = new Build(), D = rnd(5), row = [[1.08, 3], [.56, 3], [.02, 3], [-.52, 3], [-1.06, 3], [-1.62, 3]], X = new T.Vector3(1, 0, 0), up = new T.Vector3(0, 1, 0), n = new T.Vector3(), q = new T.Quaternion(), m = new T.Matrix4();
  for (const [a, c] of row) for (let i = 0; i < c; i++) { const s = (i - (c - 1) / 2) * (c > 2 ? .92 : .62); n.set(Math.sin(s), Math.cos(s) * Math.cos(a), Math.cos(s) * Math.sin(a)); const p = [C[0] + n.x * R[0], C[1] + n.y * R[1], C[2] + n.z * R[2]], along = new T.Vector3(Math.cos(s), -Math.sin(s) * Math.cos(a), -Math.sin(s) * Math.sin(a)), l = .120 + D() * .02, r = .043 + D() * .004; q.setFromUnitVectors(up, along.normalize());
    const put = (g, o) => { g.applyMatrix4(m.compose(new T.Vector3(...p), q, new T.Vector3(1, 1, 1))); B.add(g, { ink: 0, ...o }); };
    put(new T.CylinderGeometry(r * .93, r * .93, l * .66, 9, 1, true), { c: i % 2 ? 0x9c7357 : 0x86604a, hull: 0 });
    for (const e of [-1, 1]) { const g = new T.CylinderGeometry(r, r, l * .19, 9); g.translate(0, e * l * .41, 0); put(g, { c: 0xcf6470, hull: 1 }); const h = new T.CylinderGeometry(r * .62, r * .62, .002, 8); h.translate(0, e * (l * .505 + .001), 0); put(h, { c: 0x5b2530 }); } }
  return group(B, M);
}
// big round orange glasses, her eyes in them: half shut, not impressed. E = middle between the glasses, seen from the head bone
export function glasses(M, E = [0, .104, .176]) {
  const B = new Build(), [x0, y0, z0] = E; for (const s of [-1, 1]) { const x = x0 + s * .066, disc = (r, z, c, sy = 1, dy = 0, dx = 0, o = {}) => { const g = new T.CylinderGeometry(r, r, .004, 16); g.rotateX(Math.PI / 2); g.scale(1, sy, 1); g.translate(dx, dy, z); g.rotateY(s * .22); g.translate(x, y0, z0); B.add(g, { c, ink: 0, ...o }); };
    disc(.062, -.004, 0xc68a26, 1, 0, 0, { hull: 1 }); disc(.053, -.001, 0xd9702a); disc(.036, .001, 0xeccaa0, .52, -.004); disc(.0135, .003, 0x4e6a52, 1, -.004, -s * .004); disc(.0065, .005, 0x17140f, 1, -.004, -s * .004);
    // the lid, a straight dark edge with it; a glint
    const L = new T.BoxGeometry(.080, .024, .004); L.translate(0, .017, .006); L.rotateY(s * .22); L.translate(x, y0, z0); B.add(L, { c: 0xc55f22, ink: 0 }); const l = new T.BoxGeometry(.080, .0055, .004); l.rotateZ(-s * .10); l.translate(0, .0055, .007); l.rotateY(s * .22); l.translate(x, y0, z0); B.add(l, { c: 0x2a1710, ink: 0 }); const w = new T.BoxGeometry(.020, .007, .003); w.rotateZ(.6); w.translate(-.022, .032, .008); w.rotateY(s * .22); w.translate(x, y0, z0); B.add(w, { c: 0xffe9b0, e: .5, ink: 0 });
    B.pipe([[x + s * .058, y0 + .008, z0 - .012], [x0 + s * .150, y0 + .016, z0 - .16]], .0055, { c: 0xc68a26 }, 5); }
  B.pipe([[x0 - .010, y0 + .010, z0 + .008], [x0 + .010, y0 + .010, z0 + .008]], .006, { c: 0xc68a26 }, 5); return group(B, M);
}
// her mouth when it is open: dark, a row of teeth, a tongue. Scaled in y by karen.js; the point is its upper edge
export function mouth(M) { const B = new Build(), s = (r, z, c, sy, dy) => { const g = new T.CircleGeometry(r, 12); g.scale(1.25, sy, 1); g.translate(0, dy, z); B.add(g, { c, ink: 0 }); }; s(.027, 0, 0x9c3b35, 1, -.021); s(.022, .002, 0x35100f, .95, -.021); B.box(-.018, .018, -.010, -.002, .002, .004, { c: 0xeadfc0, ink: 0 }); s(.013, .004, 0xb5534a, .6, -.032); return group(B, M); }
// THE DOG. Cream, ragged, ears far too big, a dark red jumper, two paws over the edge of the coat. Body and head apart: it never stops looking at him
export function dog(M) {
  const B = new Build(), H = new Build(), D = rnd(12), fur = 0xd9cfae, low = 0xb5a684, red = 0x7c2a2c; ball(B, 0, -.050, -.005, .062, .085, .055, { c: red }); can(B, .012, .036, .046, .042, { c: 0x5f1e22 }, 9);
  for (const s of [-1, 1]) { B.pipe([[s * .034, -.030, .036], [s * .040, -.050, .078]], .019, { c: red }, 6); ball(B, s * .040, -.066, .092, .017, .026, .017, { c: fur }); for (const x of [-.006, .006]) B.seg([s * .040 + x, -.076, .108], [s * .040 + x, -.088, .106], .003); }
  // the head: broad on top, pointed muzzle, tufts at the cheeks
  ball(H, 0, .045, 0, .056, .049, .050, { c: fur }, 2); ball(H, 0, .024, .046, .028, .022, .036, { c: 0xe6dcbe }); ball(H, 0, .035, .080, .0105, .0085, .008, { c: 0x1d1a16, gloss: .6 });
  for (const s of [-1, 1]) { const ear = (r, d, c, z, h) => { const g = new T.ConeGeometry(r, d, 4); g.scale(1, 1, .38); g.rotateY(s * .25); g.translate(0, d / 2, 0); g.rotateZ(-s * .52); g.translate(s * .034, .070, z); H.add(g, { c, ink: 0, hull: h }); }; ear(.040, .118, fur, -.008, 1); ear(.024, .088, 0xc98078, .005, 0);
    // eyes: round, dark, the brow pressed down on them
    ball(H, s * .026, .046, .043, .0125, .0125, .008, { c: 0xf0e8cc, hull: 0 }); ball(H, s * .024, .045, .050, .0062, .0075, .004, { c: 0x14120e, hull: 0 }); const b = new T.BoxGeometry(.034, .012, .012); b.rotateZ(s * .42); b.translate(s * .026, .058, .049); H.add(b, { c: low, ink: 0, hull: 0 });
    for (let i = 0; i < 4; i++) { const y = .040 - i * .012; cone(H, [s * .044, y, .008], [s * (.072 + D() * .012), y - .012 - D() * .01, .004 + D() * .012], .013, { c: i % 2 ? low : fur }, 4); } }
  for (let i = 0; i < 4; i++) cone(H, [(i - 1.5) * .013, .086, .004], [(i - 1.5) * .022 + (D() - .5) * .01, .118 + D() * .012, .012], .010, { c: i % 2 ? low : fur }, 4); H.path([[-.013, .010, .070], [0, .016, .078], [.013, .010, .070]], .0035, 0x1d1a16, 0);
  return { body: group(B, M), head: group(H, M) };
}
export function cookie(M) { const B = new Build(), D = rnd(9), P = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832, r = .036 * (.93 + .1 * D()) * (Math.abs(a - .9) < .55 ? .60 : 1); P.push([Math.cos(a) * r, Math.sin(a) * r]); } B.prism(P, -.006, .006, { c: 0xb9793a, ink: 0, hull: 1 }); for (const [x, y] of [[-.014, .010], [.004, -.016], [-.020, -.010], [.013, -.002], [-.002, .022]]) ball(B, x, y, .006, .0055, .005, .004, { c: 0x3a2115, hull: 0 }); return group(B, M); }
// Small, low, dark, on far too many thin legs. Not explained. Two sets of legs that take turns
export function scuttler(M) { const B = new Build(), c = 0x1b2420; ball(B, 0, .165, -.03, .062, .045, .105, { c }); ball(B, 0, .185, .085, .034, .030, .040, { c }); const legs = [0, 1].map(k => { const L = new Build(); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) if ((i + (s > 0)) % 2 === k) { const z = -.09 + i * .075; L.pipe([[s * .04, .165, z], [s * .125, .235, z + (i - 1) * .05], [s * .165, 0, z + (i - 1) * .10]], .0085, { c }, 4); } return group(L, M); }); return { body: group(B, M), legs }; }
