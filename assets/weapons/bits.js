// Small things several weapons and finds are made of: striped bars, straps, bows, keys, gears, and how things move.
import * as T from 'three';
// places in plates.webp (assets/weapons/plates.py)
export const PL = { cow: [0, 0, 512, 512], clock: [512, 0, 512, 512], wrap: [1024, 0, 512, 512], tin: [1536, 0, 512, 512], flake: [0, 512, 384, 384], star: [384, 512, 384, 384], motor: [768, 512, 384, 384], fir: [1152, 512, 512, 512], bauble: [1664, 512, 384, 384],
  scroll: [0, 1024, 768, 256], band: [768, 1024, 768, 256], candy: [1536, 1024, 256, 512], green: [1792, 1024, 256, 512] };
export const C = { red: 0xb84634, cream: 0xe0d0aa, brass: 0xb5843c, iron: 0x7d7f70, steel: 0xb9b6a2, dark: 0x2a2c25, leather: 0x7a4e31, wood: 0x9a6238, black: 0x191b15, white: 0xffffff };
export const pl = (name, o = {}) => ({ pl: PL[name], c: 0xffffff, ink: 0, ...o });
// a bar along z, from z0 to z1; r2 = radius at z1
export function rod(B, x, y, z0, z1, r, o = {}, seg = 10, r2 = r, open = false) { const g = new T.CylinderGeometry(r2, r, z1 - z0, seg, 1, open); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return B.add(g, { hull: 1, ink: 0, ang: 50, gloss: .6, keepUV: [6.28 * r, z1 - z0], ...o }); }
// the same, standing up
export function post(B, x, z, y0, y1, r, o = {}, seg = 10, r2 = r, open = false) { const g = new T.CylinderGeometry(r2, r, y1 - y0, seg, 1, open); g.translate(x, (y0 + y1) / 2, z); return B.add(g, { hull: 1, ink: 0, ang: 50, gloss: .6, keepUV: [6.28 * r, y1 - y0], ...o }); }
// round plate looking to +z; a picture on it fills the circle
export function disc(B, x, y, z, r, o = {}, seg = 20) { const g = new T.CircleGeometry(r, seg); g.translate(x, y, z); return B.add(g, { ink: 0, ...o }); }
// ring lying in the xy plane
export function ring(B, x, y, z, r, w, o = {}, seg = 20, sides = 6, arc = Math.PI * 2, from = 0) { const g = new T.TorusGeometry(r, w, sides, seg, arc); g.rotateZ(from); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, gloss: .6, keepUV: [6.28 * r, 6.28 * w], ...o }); }
export function ball(B, x, y, z, r, o = {}, seg = 12, sy = 8, k = [1, 1, 1]) { const g = new T.SphereGeometry(r, seg, sy); g.scale(...k); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, gloss: .8, keepUV: [6.28 * r, 3.14 * r], ...o }); }
// turned shape round the y axis: [[r, y] ...]
export function lathe(B, pts, o = {}, seg = 16) { return B.add(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), { hull: 1, ink: 0, gloss: .6, ang: 40, ...o }); }
// strip of leather or ribbon through points, w wide across `side`, t thick (closed, so it has an inside)
export function strap(B, pts, w, t, o = {}, side = [1, 0, 0]) {
  const S = new T.Vector3(...side), P = pts.map(p => new T.Vector3(...p)), N = P.map((p, i) => (P[i + 1] || p).clone().sub(P[i - 1] || p).cross(S).normalize()), pos = [], idx = [], n = P.length, W = i => (Array.isArray(w) ? w[0] + (w[1] - w[0]) * i / (n - 1) : w) / 2;
  P.forEach((p, i) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(S, a * W(i)).addScaledVector(N[i], b * t / 2); pos.push(q.x, q.y, q.z); } });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); } idx.push(0, 1, 2, 0, 2, 3); const e = (n - 1) * 4; idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); B.add(g, { c: C.leather, t: 'cloth', hull: 1, ink: .004, ang: 50, ...o }); return B;
}
// bow of ribbon, looking to +z, s = half its width
export function bow(B, s, o = {}, tails = true) {
  const q = { c: C.red, t: 'cloth', ink: .004, ...o };
  for (const k of [-1, 1]) { const l = new T.CatmullRomCurve3([[0, -.02, .05], [.28, .28, .16], [.66, .5, .14], [.96, .36, .02], [.92, .04, -.05], [.5, -.12, -.04], [0, 0, 0]].map(p => new T.Vector3(k * p[0] * s, p[1] * s, p[2] * s))).getPoints(o.fine || 6).map(p => p.toArray()); strap(B, l, .5 * s, .05 * s, q, [0, .3, .954]);
    if (tails) strap(B, [[0, 0, .06], [.2, -.42, .16], [.3, -.8, .1], [.46, -1.15, .14]].map(p => [k * p[0] * s, p[1] * s, p[2] * s]), .34 * s, .05 * s, q, [.9, k * .3, .3]); }
  return ball(B, 0, 0, .08 * s, .2 * s, { ...q, ink: 0, gloss: 0 }, 8, 6, [1, 1.1, .8]);
}
// wind-up key: shaft from the origin along +z, the two eyes beyond it. s = its length
export function key(B, s, o = {}) { const q = { c: C.brass, ...o }; rod(B, 0, 0, 0, s * .55, s * .07, q, 7); for (const k of [-1, 1]) { const g = new T.TorusGeometry(s * .2, s * .075, 4, 10); g.rotateX(Math.PI / 2); g.translate(k * s * .24, 0, s * .72); B.add(g, { hull: 1, ink: 0, gloss: .7, ...q }); } return B; }
export function gear(B, x, y, z, r, th, n, o = {}) { const p = []; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 6.2832, q = i % 4 < 2 ? r : r * .8; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } return B.prism(p, z, z + th, { c: C.brass, hull: 0, ink: .004, ang: 40, ...o }); }
export const bolts = (B, pts, r, o = {}) => { for (const p of pts) ball(B, ...p, r, { c: C.brass, hull: 0, gloss: 1, ...o }, 5, 3); return B; };
// movement. c01 clamps; part of a move: at(k, from, to) runs 0..1 inside it
export const c01 = x => Math.max(0, Math.min(1, x)), at = (k, a, b) => c01((k - a) / (b - a)), out3 = x => 1 - (1 - x) ** 3, in2 = x => x * x;
// goes past the end and comes back
export const over = (x, s = 1.7) => { x = c01(x) - 1; return 1 + x * x * ((s + 1) * x + s); };
// up and down again inside one act
export const hump = (k, a, b, c, d) => at(k, a, b) * (1 - at(k, c, d));
// an act that ends where it began goes back to rest by itself, so it can be played again
export const once = (st, ...n) => { for (const i of n) if (st[i].k === 1 && st[i].to === 1) st[i].k = st[i].to = 0; };

// from the garage: an old pressure gauge looking along +z of `rot`, its hand is the part name + 'hand' (rotation.z: 2.2 = nothing, -2.2 = far too much), and a bulb in a jam jar lid whose light is the part name + 'lit' (visible or not)
export function gauge(P, name, o) { const r = o.r, B = P.part(name, { at: o.at, rot: o.rot, parent: o.parent, mat: 'metal', hp: 5 }); rod(B, 0, 0, -r * .5, r * .12, r, { c: C.brass, t: 'metal' }, 14); disc(B, 0, 0, r * .13, r * .84, { c: 0xe8dcb8 }, 14); for (let i = 0; i < 7; i++) { const a = 2.2 - i * .733 + Math.PI / 2, hot = i > 4; B.seg([Math.cos(a) * r * .58, Math.sin(a) * r * .58, r * .15], [Math.cos(a) * r * .78, Math.sin(a) * r * .78, r * .15], r * (hot ? .17 : .08), hot ? C.red : undefined, 0); }
  const H = P.part(name + 'hand', { at: [0, 0, r * .19], parent: name, mat: 'metal', hp: 1 }); H.prism([[-r * .07, -r * .2], [r * .07, -r * .2], [0, r * .7]], 0, r * .04, { c: C.dark, ink: 0 }); disc(H, 0, 0, r * .06, r * .12, { c: C.brass }, 7); }
// the upright handle for his left hand, before his belly: a bent iron on a hinge at the gun's side (path[0]), wood hanging from its end. at = middle of his fist. A part of its own ('fore'): hold.js folds it forward along the gun while he only carries it
export function foregrip(P, parent, path, at, knob = C.red) { const o = path[0], r = p => p.map((v, i) => v - o[i]), F = P.part('fore', { at: o, parent, mat: 'wood', hp: 20 }), [x, y, z] = r(at); post(F, 0, 0, -.045, .045, .034, { c: C.brass, t: 'metal' }, 9); F.pipe([...path.map(r), [x, y + .125, z]], .021, { c: C.iron, t: 'metal' }, 6); post(F, x, z, y - .09, y + .1, .041, { c: C.wood, t: 'wood' }, 9); post(F, x, z, y + .1, y + .128, .047, { c: C.brass, t: 'metal' }, 9); ball(F, x, y - .1, z, .043, { c: knob }, 8, 5); return F; }
// the handle he carries it by, above its middle: wood along z between two irons that stand on the gun. at = middle of his fist, feet = [z, y] of the two irons' feet
export function carrygrip(B, at, feet) { const [x, y, z] = at, g = new T.CylinderGeometry(.04, .04, .19, 9); g.rotateX(Math.PI / 2); g.translate(x, y, z); B.add(g, { c: C.wood, t: 'wood', hull: 1, ink: 0 }); feet.forEach(([fz, fy], i) => { const e = z + (i ? .1 : -.1); B.pipe([[x, fy, fz], [x, y - .05, (fz + e) / 2 + (i ? .02 : -.02)], [x, y, e + (i ? .015 : -.015)], [x, y, e - (i ? .02 : -.02)]], .02, { c: C.iron, t: 'metal' }, 6); }); }
export function bulb(P, name, o) { const r = o.r, B = P.part(name, { at: o.at, rot: o.rot, parent: o.parent, mat: 'glass', hp: 1 }); post(B, 0, 0, 0, r * .8, r * .62, { c: C.brass, t: 'metal' }, 8); ball(B, 0, r * 1.55, 0, r, { c: 0x9a8a5a, gloss: 1 }, 9, 6, [1, 1.12, 1]); const L = P.part(name + 'lit', { at: [0, 0, 0], parent: name, mat: 'glass', hp: 1 }); ball(L, 0, r * 1.55, 0, r * 1.06, { c: 0xffd060, e: 1, gloss: 0 }, 9, 6, [1, 1.12, 1]); }
