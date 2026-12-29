// HOUSES HE CAN'T GO INTO say so (street.html?town=3, Home Street and Main Street): planks nailed across the door, a chain through the handles, a beam across the church hall, two crossed boards and a padlock on a garage. And the door is locked: assets/swingdoor.js, he leans on it, it rattles, he bounces off. Before, the button swung them open onto a painted hall one could not walk into.
//   const C = closed(S, TN);  C.step(P) once a frame. The bars are one light mesh per square, there at any distance.
import * as T from 'three';
import { Build } from '../corner/build.js';
import { swings } from '../../assets/swingdoor.js';
import { share } from '../corner/share.js';
import { CLOSED, LIVED } from './plan3.js';
const PI = Math.PI;
// front door, back door, side door of every house in its own axes: part, act, how it is shut, the middle of the threshold, which way it looks, width, height
const DOORS = {
  bungalow: [['door', 'open', 'planks', .76, .93, 1.70, 0, 1.08, 2.25], ['backdoor', 'open backdoor', 'plank', 1.58, .94, -4.0, PI, 1, 2.15]],
  narrow: [['door', 'open', 'planks', .09, .67, 1.35, 0, 1.05, 2.2]],
  tower: [['door', 'open', 'planks', -.24, .75, 1.10, 0, 1.02, 2.15]],
  lights: [['door', 'open', 'planks', .29, .60, 1.30, 0, 1.02, 2.18], ['backdoor', 'open backdoor', 'plank', 2.19, .61, -2.5, PI, 1, 2.12]],
  stairs: [['door', 'open', 'planks', 2, .14, 1.8, 0, 1, 2.12]],
  shop: [['door', 'open', 'chain', 2.32, .16, 1.32, PI / 4, 1.08, 2.2], ['backdoor', 'open backdoor', 'plank', 1.3, .16, -2.7, PI, 1, 2.12]],
  hall: [['door', 'open', 'beam', .01, .50, 2.80, 0, 1.44, 2.15], ['door2', 'open door2', null], ['backdoor', 'open backdoor', 'plank', -1.49, .49, -5.1, PI, 1, 2.1]],
  garage: [[null, 'roll', 'cross', 0, .08, 2.5, 0, 3.1, 2.32], ['sidedoor', 'open sidedoor', 'plank', 2.5, .08, -1.65, PI / 2, .95, 2.1]],
};
// the narrow houses of the back street (assets/houses/row.js) show by themselves how they are shut
for (let i = 1; i <= 16; i++) DOORS['row' + i] = [['door', 'open', null]]; DOORS.cinema = [['door', 'open', null], ['sidedoor', 'open sidedoor', null]];
const kind = k => /^houses\/(\w+?)(_night)?$/.exec(k)?.[1], WOOD = [0x8a6238, 0x9b7548, 0x76522f], IRON = { c: 0x3a4246, t: 'metal', ink: .01 }, BRASS = { c: 0xc79a3e, t: 'paint', ink: .011 };
const hash = (x, z) => { const s = Math.sin(x * 12.9 + z * 78.2) * 43758.5; return s - Math.floor(s); };
// one plank: middle x, y, how long, how it hangs; two nails at each end, a little snow on its upper edge
function plank(B, x, y, l, tilt, c, z = .085) { const h = .17; B.push(x, y, z, 0, 0, tilt); B.box(-l / 2, l / 2, -h / 2, h / 2, 0, .045, { c, t: 'wood', ink: .014 }); for (const s of [-1, 1]) for (const q of [-.04, .045]) B.box(s * (l / 2 - .07) - .013, s * (l / 2 - .07) + .013, q - .013, q + .013, .045, .056, { c: 0x23282a, t: 'paint', ink: 0 }); for (const [a, b, u] of [[-.46, -.1, .03], [-.04, .2, .022], [.27, .47, .034]]) B.rbox(a * l, b * l, h / 2 - .008, h / 2 + u, -.004, .05, .011, { c: 0xe9e2cb, t: 'paint', snow: 1, ink: .007 }); B.pop(); }
function lock(B, x, y, z, k = 1) { B.push(x, y, z, 0, 0, .12, k); B.rbox(-.09, .09, -.17, 0, 0, .06, .02, BRASS); B.pipe([[-.05, -.01, .03], [-.05, .07, .03], [0, .105, .03], [.05, .07, .03], [.05, -.01, .03]], .016, { ...IRON, c: 0xa9b0aa }, 6); B.box(-.012, .012, -.11, -.055, .06, .064, { c: 0x1d1a16, t: 'paint', ink: 0 }); B.pop(); }
const SHUT = {
  planks(B, w, h, r) { const f = r < .5 ? 1 : -1, l = w + .5; plank(B, .02, h * .24, l, .05 * -f, WOOD[1]); plank(B, 0, h * .46, l + .06, .30 * f, WOOD[0]); plank(B, .03, h * .46, l, -.27 * f, WOOD[2], .132); },
  plank(B, w, h, r) { plank(B, 0, h * .5, w + .44, (r - .5) * .3, WOOD[0]); },
  // a chain from one side of the frame to the other, hanging through the handle, and the lock on it
  chain(B, w, h) { const n = 15, at = (t, s) => [(t - .5) * (w + .16), h * .5 + s * (t - .5) * .5 - .16 * (1 - (2 * t - 1) ** 2), .12]; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = at(i / n, s), b = at((i + 1) / n, s), g = new T.TorusGeometry(.048, .015, 4, 8).scale(1, .72, 1); B.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .115 + (s > 0 ? .02 : 0), 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); B.push(0, 0, 0, 0, i % 2 ? 1.25 : .15); B.add(g, IRON); B.pop(); B.pop(); } for (const s of [-1, 1]) for (const q of [-1, 1]) B.box(s * (w / 2 + .08) - .035, s * (w / 2 + .08) + .035, h * .5 + q * .25 - .035, h * .5 + q * .25 + .035, .05, .12, IRON); lock(B, 0, h * .5 - .15, .15, 1.35); },
  beam(B, w, h) { const y = h * .48, l = w + .56; B.rbox(-l / 2, l / 2, y - .12, y + .12, .11, .25, .02, { c: WOOD[2], t: 'wood', ink: .016 }); for (const s of [-1, 1]) { const x = s * (w / 2 + .06); B.box(x - .05, x + .05, y - .17, y + .15, .25, .275, IRON); B.box(x - .05, x + .05, y - .175, y - .145, .03, .275, IRON); } B.rbox(-l * .44, l * .12, y + .11, y + .165, .115, .245, .02, { c: 0xe9e2cb, t: 'paint', snow: 1, ink: .008 }); lock(B, .06, y - .08, .255, 1.3); },
  // a garage: two long boards crosswise over the whole door, and the lock where they meet
  cross(B, w, h) { const l = Math.hypot(w + .1, h * .62), a = Math.atan2(h * .62, w + .1); plank(B, 0, h * .46, l, a, WOOD[1]); plank(B, 0, h * .46, l, -a, WOOD[0], .132); lock(B, 0, h * .46 + .05, .185, 1.7); },
};
const FAR = 40;
export function closed(S, TN) {
  const mine = t => !t.gone && !t.taken && t.o.k.startsWith('houses/') && DOORS[kind(t.o.k)] && CLOSED.some(([x0, x1, z0, z1]) => t.X > x0 && t.X < x1 && t.Z > z0 && t.Z < z1), root = new T.Group(), done = new WeakSet(); root.name = 'closed'; S.scene.add(root); let key = '', L = [], t0 = 0; const w = new T.Matrix4(), world = t => { t.g.root.updateMatrixWorld(); return w.multiplyMatrices(t.g.root.matrixWorld, t.m); };
  // square by square, house by house, in the small share of a picture that all builders have (../corner/share.js). Only a square whose houses are not the same any more is nailed up anew; its old boards hang until the new ones do
  const DONE = new Map(); let busy = false;
  async function build() {
    if (busy) return; busy = true; try { for (let was = null; was !== key;) { was = key; const by = new Map(); for (const t of L) { const c = TN.cell(t.X, t.Z).join(); (by.get(c) || by.set(c, []).get(c)).push(t); }
      for (const c of [...DONE.keys()]) if (!by.has(c)) { drop(c); DONE.delete(c); }
      for (const [c, l] of by) { const k = l.map(said).join(); if (DONE.get(c) === k) continue; const B = new Build(); for (const t of l) { await share(); nail(B, t); } await share(); const out = B.meshes(S.mats).filter(o => o.geometry.attributes.position?.count); drop(c); DONE.set(c, k); for (const o of out) hang(o, c, l); if (was !== key) break; } } } finally { busy = false; }
  }
  const said = t => t.o.k + world(t).elements.map(n => n.toFixed(2)), drop = c => { for (const o of [...root.children]) if (o.userData.cell === c) { o.geometry.dispose(); o.removeFromParent(); } };
  function nail(B, t) { for (const [, , how, x, y, z, ry, w, h] of DOORS[kind(t.o.k)]) { if (!how || LIVED.some(([a, b]) => Math.hypot(a - t.X, b - t.Z) < 3)) continue; B.push(); B.m.multiply(world(t)); B.push(x, y, z - .1, ry); /* the threshold lies .1 before the wall */ SHUT[how](B, w, h, hash(t.X + x, t.Z)); B.pop(); B.pop(); } }
  function hang(o, c, l) { if (o.geometry.isInstancedBufferGeometry) { const b = new T.Box3(), v = new T.Vector3(); for (const q of [o.geometry.attributes.aA, o.geometry.attributes.aB]) for (let i = 0; i < q.count; i++) b.expandByPoint(v.fromBufferAttribute(q, i)); o.geometry.boundingSphere = b.getBoundingSphere(new T.Sphere()); } o.userData.town = o.userData.noShadow = true; o.userData.cell = c; o.userData.doors = l.map(t => [t.X, t.Z]); o.visible = false; root.add(o); }
  return { root, get L() { return L; }, step(p) {
    // the real house has come: its doors don't open any more, from its first frame on
    for (const t of L) { const A = t.A || (t.u && TN.on.live(t.u)); if (!A || done.has(A)) continue; done.add(A); for (const [part, act] of DOORS[kind(t.o.k)]) { if (!A.acts[act]) continue; A.acts[act].quiet = true; if (part && A.parts[part]) swings(A, { part, act, locked: () => true, /* whoever lives there has a look who it was */ gag: () => A.acts.who?.look() }); } }
    root.visible = !S.shut && !S.thin; if ((t0 = (t0 + 1) % 12) || !TN.near) return; /* further off than FAR a nailed plank is a dot, and all of them together 15,000 triangles */ if (p) for (const o of root.children) o.visible = o.userData.doors.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < FAR);
    const l = []; for (const g of TN.list) for (const t of g.items) if (t.m && mine(t)) l.push(t); const k = l.map(said).join(); if (k !== key) { key = k; L = l; build(); }
  } };
}
