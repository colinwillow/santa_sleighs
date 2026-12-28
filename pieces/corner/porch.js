// The porch house on the left. Inside F() the axes are (d, y, X): d = metres up the street, X = across it.
import * as T from 'three';
import { RIM } from './build.js';
import { box as hit } from './solids.js';
export const F = (B, f) => { B.push(0, 0, 0, Math.PI / 2); f(); B.pop(); };
export const C = { wall: 0xa9a288, trim: 0xb7af94, dark: 0x6f6b55, soffit: 0x7f7555, conc: 0x9a917a, rust: 0x8d7458, tin: 0x9c977f, red: 0xa04330, brick: 0x8e4a38, amber: 0xf3b13a, tube: 0xfffbe0, cap: 0x3f5148 };
export function bulb(B, x, y, z, i, s = 1, seg = 8) {
  const P = [[0, -.215], [.028, -.2], [.058, -.14], [.08, -.06], [.087, .01], [.076, .065], [.046, .11]].map(p => new T.Vector2(p[0] * s * .9, p[1] * s)), g = new T.LatheGeometry(P, seg), c = i % 2 ? 0xc8432f : 0xf5b335;
  B.push(x, y, z); B.add(g, { c, e: 2, hull: seg > 6 ? 1 : 0, ink: 0 }); if (seg < 7) { B.pop(); return; } const k = new T.CylinderGeometry(.036 * s, .044 * s, .075 * s, seg); k.translate(0, .145 * s, 0); B.add(k, { free: 1, c: C.cap, hull: 1, ink: 0 });
  if (s > .6) { const h = new T.PlaneGeometry(.016 * s, .085 * s); for (const a of [-.35, 1.2]) { const q = h.clone(); q.rotateZ(.12); q.translate(0, .02 * s, .087 * s); q.rotateY(a); B.add(q, { free: 1, c: i % 2 ? 0xf3a184 : 0xfff2b8, e: 1, ink: 0 }); } } B.pop();
}
export const icicle = (B, x, y, z, l) => { const g = new T.ConeGeometry(.014 + l * .05, l, 4); g.rotateX(Math.PI); g.translate(x, y - l / 2, z); B.add(g, { free: 1, c: 0x9adbcd, e: .75, ink: 0 }); };
export function tubeLamp(B, d0, d1, y, X, w = .24) { B.box(d0, d1, y + .05, y + .15, X - w / 2, X + w / 2, { free: 1, c: C.tin, t: 'metal' }); B.box(d0 + .05, d1 - .05, y - .012, y + .05, X - w / 2 + .03, X + w / 2 - .03, { free: 1, c: C.tube, e: 1, ink: .008 }); for (const q of [d0 + .05, d1 - .13]) B.box(q, q + .08, y - .02, y + .05, X - w / 2 + .02, X + w / 2 - .02, { free: 1, c: 0xb9c4ae, e: .6, ink: .008 }); }
export function antenna(B, x, y, z, h, w, yaw = .3, tilt = .1) { B.pipe([[x, y, z], [x + .03, y + h, z]], .022, { c: 0x4a4438, ink: 0 }, 5); B.push(x + .03, y + h - .08, z, yaw, 0, tilt); B.pipe([[-w / 2, 0, 0], [w / 2, 0, 0]], .018, { c: 0x4a4438, ink: 0 }, 4); for (let i = 0; i < 7; i++) { const q = -w / 2 + w * (i + .3) / 7, l = w * (.17 + .05 * (i % 3)); B.seg([q, -.0, -l], [q + .02, .0, l], .028); } B.pop(); }
export function chimney(B, d0, d1, y0, y1, X0, X1) { F(B, () => { B.box(d0, d1, y0, y1, X0, X1, { c: C.brick, t: 'brick' }); B.box(d0 - .07, d1 + .07, y1, y1 + .2, X0 - .07, X1 + .07, { c: C.brick, t: 'paint' }); B.box(d0 + .15, d1 - .2, y1 + .2, y1 + .42, X0 + .12, X1 - .12, { c: C.conc, t: 'metal' }); B.cap([d0 - .05, y1 + .2, X0 + .02], [d0 - .05, y1 + .2, X1], .14, .05); }); }
// gable roof whose gable looks at the street. s = side (-1 left), X = wall, d0..d1, eave height, peak, overhang, back = how deep
export function gable(B, X, d0, d1, ye, yp, s, back, o = {}) {
  const ov = o.ov ?? .5, dm = o.dm ?? (d0 + d1) / 2, th = .16, Xo = X - s * ov, a = [d0 - .35, ye - .35 * (yp - ye) / (dm - d0)], b = [d1 + .35, ye - .35 * (yp - ye) / (d1 - dm)];
  F(B, () => {
    B.quad(...(s < 0 ? [[d0, ye, X], [d1, ye, X], [dm, yp, X], [dm, yp, X]] : [[d1, ye, X], [d0, ye, X], [dm, yp, X], [dm, yp, X]]), { c: o.c || C.wall, t: 'siding', ink: 0 });
    for (const [e, sg] of [[a, 1], [b, -1]]) {
      const top = [[e[0], e[1] + th], [dm, yp + th]], low = [[e[0], e[1]], [dm, yp]], q = (p, x) => [p[0], p[1], x];
      const quad = (p, r, u, w, m) => B.quad(p, r, u, w, m), xb = X + s * back;
      quad(q(top[0], Xo), q(top[1], Xo), q(top[1], xb), q(top[0], xb), { c: 0xffffff, t: 'roof', snow: 0, keepUV: [Math.hypot(dm - e[0], yp - e[1]), back], turn: 1, ink: .014 });
      quad(q(low[0], Xo), q(low[1], Xo), q(low[1], xb), q(low[0], xb), { c: C.soffit, t: 'planks', ink: .012 });
      quad(q(low[0], Xo), q(low[1], Xo), q(top[1], Xo), q(top[0], Xo), { c: C.trim, t: 'paint', ink: .016 });
      quad(q(low[0], Xo), q(top[0], Xo), q(top[0], xb), q(low[0], xb), { c: C.trim, t: 'paint', ink: .014 });
      if (!o.far) B.cap([top[0][0], top[0][1] - .01, Xo + s * .1], [dm, yp + th - .01, Xo + s * .1], .26, .1, { drip: .7, rim: 1 });
      B.seg([top[0][0], top[0][1] + (o.far ? .03 : .06), Xo - s * .02], [dm, yp + th + (o.far ? .03 : .09), Xo - s * .02], o.far ? .05 : .035, RIM, .01);
    }
  });
}
export function porch(B, alone) {
  F(B, () => {
    // what stops you: walls, floor, steps, rails, posts, boiler
    hit(B, .6, 5.3, -.5, 5.4, -9, -4.8, 'house'); hit(B, 5.3, 10.3, -.5, 5.4, -9, -5.84, 'house'); hit(B, 5.3, 8.62, -.5, 1.4, -5.9, -4.72, 'porch floor'); hit(B, 8.62, 9.7, -.5, 1.4, -5.9, -5.2, 'porch floor'); [[-4.62, 1.14, 7, 8.3], [-4.32, .88, 6.95, 8.2], [-4.02, .6, 6.88, 8.05]].forEach(([x, y, a, b]) => hit(B, a, b, -.5, y, -4.95, x, 'step'));
    hit(B, 5.3, 6.9, 1.4, 2.12, -4.93, -4.72, 'rail'); hit(B, 8.04, 8.62, 1.4, 2.12, -4.93, -4.72, 'rail'); hit(B, 8.56, 8.66, 1.4, 2.12, -5.2, -4.72, 'rail'); hit(B, 8.56, 9.7, 1.4, 2.12, -5.28, -5.18, 'rail'); hit(B, 9.6, 9.7, 1.4, 2.12, -5.9, -5.2, 'rail'); for (const d of [6.96, 8.02]) hit(B, d - .06, d + .06, 1.4, 3.8, -4.92, -4.75, 'post'); hit(B, 5.36, 5.82, -.5, 1.55, -4.6, -4.2, 'boiler');
    // walls: the block next to the camera, then the wall set back behind the porch
    B.box(.6, 5.3, .2, 3.8, -9, -4.8, { c: C.wall, t: 'siding' });
    const sid = { c: C.wall, t: 'siding' };
    B.box(5.3, 6.8, .3, 4.5, -9, -5.9, sid); B.box(6.8, 8.35, .3, 2.45, -9, -5.9, sid); B.box(6.8, 8.35, 3.8, 4.5, -9, -5.9, sid); B.box(8.35, 10.3, .3, 4.5, -9, -5.9, sid);
    // window: frame, bars, the painted room behind, television, plant
    B.quad([6.3, 2.2, -6.75], [8.9, 2.2, -6.75], [8.9, 3.95, -6.75], [6.3, 3.95, -6.75], { pl: 'room', c: 0xffffff, e: 1, ink: 0 });
    B.quad([6.8, 2.45, -5.9], [6.8, 2.45, -6.75], [6.8, 3.8, -6.75], [6.8, 3.8, -5.9], { c: 0xc98a2a, e: 1, ink: 0 }); B.quad([8.35, 2.45, -6.75], [8.35, 2.45, -5.9], [8.35, 3.8, -5.9], [8.35, 3.8, -6.75], { c: 0xd89a30, e: 1, ink: 0 });
    B.box(6.8, 8.35, 2.38, 2.47, -6.7, -5.84, { c: 0x7c5a36, t: 'wood', e: .5 });
    const fr = { c: 0x8f845c, t: 'paint' }; for (const x of [6.74, 7.17, 7.98, 8.33]) B.box(x, x + .03, 2.45, 3.8, -5.91, -5.885, fr); for (const y of [3.33]) B.box(6.8, 8.35, y, y + .03, -5.91, -5.887, fr); B.box(6.7, 8.45, 3.78, 3.83, -5.95, -5.82, fr); B.box(6.7, 8.45, 2.36, 2.46, -5.95, -5.8, fr);
    B.quad([6.8, 3.785, -5.92], [8.35, 3.785, -5.92], [8.35, 3.785, -6.75], [6.8, 3.785, -6.75], { c: 0xd9952c, e: 1, ink: 0 }); if (alone) B.quad([7.27, 2.62, -6], [7.75, 2.62, -6], [7.75, 3.12, -6], [7.27, 3.12, -6], { c: 0xb4d8c2, e: 2.4, ink: .008 }); else B.poly([[7.32, 2.62], [7.7, 2.62], [7.75, 2.67], [7.75, 3.06], [7.7, 3.12], [7.32, 3.12], [7.27, 3.06], [7.27, 2.67]].map(p => [...p, -6.0]), { c: 0xb4d8c2, e: 2.4, ink: .008 });
    // curtains
    for (const [a, b, t] of [[6.84, 7.32, 1], [8.04, 8.33, -1]]) { const n = 5; for (let i = 0; i < n; i++) { const x = a + (b - a) * i / n, w = (b - a) / n, k = t * (.05 + .22 * (t > 0 ? i / n : 0)); B.quad([x - k, 2.5, -6.02 - .04 * (i % 2)], [x + w - k, 2.5, -6.02 - .04 * (1 - i % 2)], [x + w, 3.7, -6.02 - .04 * (1 - i % 2)], [x, 3.7, -6.02 - .04 * (i % 2)], { c: i % 2 ? 0xe39f2c : 0xf6bd49, e: 1, ink: i % 2 ? .006 : 0, lc: 0x8a5a1c }); } }
    B.box(7.2, 7.96, 2.48, 3.24, -6.5, -6.02, { c: 0x6b5a36, t: 'paint', e: .55 }); B.quad([7.21, 2.49, -6.01], [7.95, 2.49, -6.01], [7.95, 3.23, -6.01], [7.21, 3.23, -6.01], { pl: 'tv', c: 0xffffff, e: .9, ink: .014 });
    B.quad([7.86, 2.47, -5.93], [8.36, 2.47, -5.93], [8.36, 3.26, -5.93], [7.86, 3.26, -5.93], { pl: 'plant', cut: 1, c: 0x7f9c62, e: 1, ink: 0 });
    // door
    B.box(8.5, 9.62, 1.4, 3.74, -5.98, -5.84, { c: C.trim, t: 'paint' }); B.quad([8.6, 1.42, -5.83], [9.52, 1.42, -5.83], [9.52, 3.64, -5.83], [8.6, 3.64, -5.83], { pl: 'door', c: 0xe6dcc0, ink: .02 });
    { const g = new T.TorusGeometry(.29, .085, 7, 22); g.translate(9.06, 3.0, -5.765); B.add(g, { c: 0x2c4a30, ink: 0, hull: 1 }); }
    // the bow is its own small shape, so it reads from the side as well
    { const o = { c: 0xb8402f, t: 'cloth', ink: .012, ang: 50, hull: 1 }; B.push(9.06, 2.7, -5.67); for (const s of [-1, 1]) { B.push(0, 0, 0, 0, 0, s * .22); let g = new T.ConeGeometry(.1, .24, 6); g.scale(1, 1, .6); g.rotateZ(s * Math.PI / 2); g.translate(s * .13, .01, 0); B.add(g, o); B.pop(); B.poly([[s * .01, -.02, .02], [s * .09, -.05, .02], [s * .19, -.34, .02], [s * .12, -.31, .02], [s * .06, -.36, .02]].slice()[s > 0 ? 'reverse' : 'slice'](), { ...o, hull: 0 }); } const k = new T.SphereGeometry(.055, 8, 6); B.add(k, { ...o, ink: 0 }); B.pop(); }
    { const g = new T.PlaneGeometry(.86, .9, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, .1 * Math.exp(-Math.pow((r - .3) / .12, 2))); } g.computeVertexNormals(); g.translate(9.06, 2.98, -5.79); B.add(g, { pl: 'wreath', cut: 1, e: .95, c: 0xffffff, ink: 0 }); }
    // floor, brick foundation, steps
    B.box(8.6, 9.7, 1.16, 1.4, -5.9, -5.2, { c: C.trim, t: 'metal' }); B.box(5.3, 8.6, 1.16, 1.4, -5.9, -4.72, { c: C.trim, t: 'metal' }); B.box(8.55, 9.65, .1, 1.16, -5.9, -5.26, { c: C.brick, t: 'brick' }); B.box(5.35, 8.55, .1, 1.16, -5.9, -4.86, { c: C.brick, t: 'brick' });
    [[-4.62, 1.14, 7.0, 8.3], [-4.32, .88, 6.95, 8.2], [-4.02, .6, 6.88, 8.05]].forEach(([x, y, a, b], i) => { B.box(a, b, -.1, y, -4.95 + i * .3, x, { c: C.conc, t: 'metal', ink: .017 }); B.cap([a + .04, y - .01, x - .1], [b - .04, y - .01, x - .1], .22, .045, { drip: 1 }); });
    B.box(7.0, 8.5, 1.14, 1.4, -4.95, -4.72, { c: C.conc, t: 'metal' }); B.cap([7.02, 1.39, -4.84], [8.5, 1.39, -4.84], .28, .08, { drip: 1.4 });
    // posts, beams, rail
    const post = d => { B.box(d - .06, d + .06, 1.4, 3.8, -4.92, -4.75, { c: C.trim, t: 'metal', ink: .016 }); }; [6.96, 8.02].forEach(post);
    B.box(3, 9.45, 3.66, 3.84, -4.94, -4.74, { c: C.trim, t: 'planks' });
    const rail = (a, b) => { B.box(a, b, 1.98, 2.08, -4.93, -4.72, { c: C.trim, t: 'paint' }); B.box(a, b, 1.46, 1.54, -4.88, -4.78, { c: C.trim, t: 'paint' }); const n = Math.round((b - a) / .17); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n; B.box(x - .035, x + .035, 1.5, 2.0, -4.86, -4.8, { c: C.trim, t: 'paint', ink: .011 }); } B.cap([a, 2.07, -4.82], [b, 2.07, -4.82], .22, .055, { drip: .8 }); }; rail(5.62, 6.9); rail(8.04, 8.62); B.box(8.56, 8.66, 1.98, 2.08, -5.28, -4.93, { c: C.trim, t: 'paint' }); B.box(8.56, 9.7, 1.98, 2.08, -5.28, -5.18, { c: C.trim, t: 'paint' }); B.box(9.62, 9.7, 1.98, 2.08, -5.9, -5.28, { c: C.trim, t: 'paint' }); for (let i = 0; i < 6; i++) B.box(8.72 + i * .16, 8.78 + i * .16, 1.4, 2.0, -5.26, -5.2, { c: C.trim, t: 'paint', ink: .011 });
    // porch roof: slope, soffit, fascia, gutter snow
    hit(B, .6, 9.5, 3.78, 4.4, -5.95, -4.5, 'roof');
    B.quad([.6, 4.12, -4.55], [9.5, 4.12, -4.55], [9.5, 4.72, -5.95], [.6, 4.72, -5.95], { c: 0xffffff, t: 'roof', ink: .014 });
    B.quad([.6, 3.84, -5.9], [9.48, 3.84, -5.9], [9.48, 3.84, -4.6], [.6, 3.84, -4.6], { c: C.soffit, t: 'planks', ink: 0 });
    B.box(.6, 9.5, 3.78, 4.1, -4.62, -4.55, { c: C.soffit, t: 'planks', ink: .018 }); B.box(.6, 9.53, 4.0, 4.12, -4.56, -4.44, { c: C.trim, t: 'paint', ink: .016 }); B.poly([[9.5, 3.8, -4.55], [9.5, 4.12, -4.55], [9.5, 4.72, -5.95], [9.5, 3.8, -5.95]], { c: C.wall, t: 'siding' });
    B.cap([1.2, 4.1, -4.52], [9.55, 4.1, -4.52], .3, .17, { drip: .35, step: .1, lit: 1 });
    B.seg([4, 4.24, -4.66], [9.55, 4.24, -4.66], .02, RIM, .02);
    for (let i = 0; i < 38; i++) { const d = 3.3 + i * .163; if (i * 7 % 5 < 4) icicle(B, d, 4.05, -4.41, .07 + (i * 37 % 11) * .017); }
    for (let i = 0; i < 16; i++) bulb(B, 2.49 + i * .45, 3.83, -4.4, i, 1);
    B.path(Array.from({ length: 57 }, (_, i) => [2.4 + i * .1275, 4.03 - .035 * Math.abs(Math.sin(i * Math.PI / 3.53)), -4.42]), .014);
    tubeLamp(B, 6.45, 7.55, 3.5, -4.66, .22);
    // attic window
    B.box(5.72, 6.34, 4.76, 5.16, -5.5, -5.38, { c: 0x9a7a48, t: 'paint' }); B.box(5.8, 6.26, 4.82, 5.1, -5.45, -5.36, { c: 0x5b4426, t: 'planks' });
    // pipes and the boiler box
    const P = { c: C.tin, t: 'metal', gloss: 1 }; B.pipe([[5.08, 3.75, -4.63], [5.08, 1.05, -4.63], [5.08, .86, -4.6], [5.45, .84, -4.56]], .044, P); B.pipe([[5.21, 3.3, -4.6], [5.21, 1.78, -4.6], [5.12, 1.7, -4.56]], .042, P); B.pipe([[5.2, 3.42, -4.6], [5.98, 3.5, -4.6]], .062, P);
    for (const [d, y, X] of [[5.08, 2.3, -4.63], [5.21, 2.35, -4.6], [5.08, 1.3, -4.63]]) { const g = new T.CylinderGeometry(.06, .06, .1, 10); g.translate(d, y, X); B.add(g, { c: C.tin, t: 'metal', hull: 1, ink: .01, ang: 50 }); }
    // two rusty pipes with bends and bolted flanges go into the box
    const RU = { c: 0xa0714c, t: 'metal' }, flange = (d, y, X, r, h = .035, c = 0x8a6547) => { const g = new T.CylinderGeometry(r, r, h, 10); g.rotateZ(Math.PI / 2); g.translate(d, y, X); B.add(g, { c, t: 'metal', hull: 1, ink: .01, ang: 50 }); };
    B.pipe([[5.12, 1.72, -4.56], [5.12, 1.36, -4.5], [5.16, 1.26, -4.4], [5.38, 1.26, -4.38]], .058, RU, 9); B.pipe([[5.12, .3, -4.42], [5.12, .74, -4.42], [5.18, .86, -4.38], [5.38, .86, -4.38]], .058, RU, 9);
    for (const y of [.86, 1.26]) { flange(5.255, y, -4.38, .088); flange(5.3, y, -4.38, .088); flange(5.35, y, -4.38, .1, .03, 0x76553c); }
    // the box: a lid that stands proud, a bolted plate, rust running down from the seams
    B.rbox(5.36, 5.82, .72, 1.42, -4.6, -4.2, .03, { c: 0xa3906f, t: 'metal', ink: .018 }); B.rbox(5.33, 5.85, 1.38, 1.47, -4.63, -4.17, .02, { c: 0x94805f, t: 'metal', ink: .012 }); for (const [a, b] of [[5.4, -4.56], [5.72, -4.28], [5.4, -4.28]]) B.box(a, a + .07, .3, .74, b, b + .07, { c: C.rust, t: 'metal' });
    const spot = (P, c, z) => { const f = P.map(p => z ? [p[0], p[1], -4.196] : [5.356, p[1], p[0]]); B.poly(f, { c, t: 'none', ink: 0 }); };
    for (const [x, w, l] of [[5.39, .06, .3], [5.5, .035, .46], [5.6, .07, .22], [5.72, .05, .38]]) spot([[x, 1.38], [x + w * .3, 1.38 - l * .7], [x + w * .5, 1.38 - l], [x + w * .75, 1.38 - l * .6], [x + w, 1.38]].reverse().reverse(), 0x8a5a38, 1); for (const [x, w, l] of [[-4.56, .07, .26], [-4.44, .04, .16], [-4.31, .08, .4]]) spot([[x, 1.38], [x + w * .4, 1.38 - l], [x + w * .8, 1.38 - l * .6], [x + w, 1.38]], 0x8a5a38, 0);
    spot([[5.4, .75], [5.8, .75], [5.77, .84], [5.66, .8], [5.58, .92], [5.5, .81], [5.43, .88]], 0x7d5233, 1); spot([[-4.57, .75], [-4.23, .75], [-4.27, .87], [-4.38, .79], [-4.5, .9]], 0x7d5233, 0);
    for (const [x, y] of [[5.4, 1.33], [5.78, 1.33], [5.4, .77], [5.78, .77]]) B.box(x - .012, x + .012, y - .012, y + .012, -4.21, -4.185, { c: 0x4b3a2a, ink: 0 });
    B.cap([5.36, 1.46, -4.4], [5.82, 1.46, -4.4], .46, .14, { drip: .8 });
    B.pipe([[5.5, .74, -4.24], [5.5, .5, -4.2], [5.95, .5, -4.2], [5.95, .2, -4.2]], .028, { c: C.rust, t: 'metal' }, 6);
    B.box(5.46, 5.57, 1.16, 1.3, -4.21, -4.18, { c: C.rust, t: 'metal', ink: .01 }); B.box(5.68, 5.77, 1.1, 1.26, -4.21, -4.17, { c: C.trim, t: 'metal', ink: .01 });
  });
  gable(B, -5.42, 2.1, 10.3, 4.2, 5.42, -1, 6, { ov: .13, dm: 6.2 });
  chimney(B, 9.5, 10.15, 4.4, 6.35, -6.75, -6.05); antenna(B, -5.98, 5.6, -10.1, 1.95, 1.75, .25, .1); if (!alone) antenna(B, -7.4, 4.5, -14.6, 2.3, 1.6, .2, .04);
}
