// Snowman, cars, poles and cables, vending machine, the houses up the street, the factory.
import * as T from 'three';
import { Build, INK, RIM } from './build.js';
import { box as hit, round as hitR, solids } from './solids.js';
import { F, C, bulb, icicle, tubeLamp, antenna, chimney, gable } from './porch.js';
const cyl = (r, r2, h, seg = 12) => new T.CylinderGeometry(r2, r, h, seg), V2 = a => a.map(p => new T.Vector2(...p));
const arc = (cx, cy, r, a0, a1, n = 8, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });

// the tired inflatable snowman; stands on its own so it can sway. Origin at its foot, looking along +z
const HEAD = [-.08, 3.1, .02], onHead = B => (az, el, f, up = .012) => { az += .26; B.push(...HEAD, az, -el); const k = 1 / Math.sqrt((Math.sin(az) * Math.cos(el) / .78) ** 2 + (Math.sin(el) / .96) ** 2 + (Math.cos(az) * Math.cos(el) / .78) ** 2); B.push(0, 0, k + up); f(); B.pop(); B.pop(); };
// his eyes. With `ball` the pupils are left out and ball(matrix, w) is told where they belong (the title screen lets them slide)
export function eyes(B, ball, up = .03) { const on = onHead(B); for (const [az, w] of [[-.3, .19], [.42, .17]]) on(az, .16, () => { const lid = [[-w, .02, 0], ...arc(0, .02, w, Math.PI, Math.PI * 2, 10, w * .92).map(p => [...p, 0])]; B.poly(lid, { c: 0xe6dcc0, e: .6, ink: 0 }); B.path([...lid, lid[0]], .02, INK, .001); if (ball) ball(B.m.clone(), w); else B.poly(arc(.01, .02, w * .45, Math.PI, Math.PI * 2, 8, w * .62).map(p => [...p, .004]), { c: 0x10120d, e: 1, ink: 0 }); B.seg([-w * 1.25, .045, .006], [w * 1.2, .015, .006], .035); }, up); }
export function snowman(B) {
  const wht = { c: 0xcdbf9d, t: 'cloth', hull: 1, ink: 0, ang: 60 }, red = { c: 0xa94331, t: 'cloth', hull: 1, ink: 0 };
  const egg = (x, y, z, rx, ry, rz, o, sy = 16) => { const g = new T.SphereGeometry(1, 26, sy); g.scale(rx, ry, rz); g.translate(x, y, z); return B.add(g, { keepUV: [6.28 * rx, 3.14 * ry], ...o }); };
  egg(0, 1.32, 0, 1.27, 1.4, 1.2, wht); const H = [-.08, 3.1, .02]; egg(...H, .78, .96, .78, wht);
  // scarf: ring round the neck, knot, hanging end
  { const g = new T.TorusGeometry(.78, .14, 8, 28); g.scale(1, 1, 1.25); g.rotateX(Math.PI / 2); g.rotateZ(-.05); g.translate(-.12, 2.42, .02); B.add(g, red); }
  B.push(.18, 2.4, .93, .1, .12); egg(0, 0, 0, .2, .2, .13, red, 8); B.pop();
  { const w = .23, ys = [2.34, 2.1, 1.82, 1.5, 1.2], z = y => 1.2 * Math.sqrt(Math.max(.05, 1 - Math.pow((y - 1.32) / 1.4, 2) - .05)) + .07, P = (s, i) => [.26 + s * w * (.8 + i * .07), ys[i], z(ys[i])]; for (let i = 0; i < 4; i++) B.quad(P(-1, i + 1), P(1, i + 1), P(1, i), P(-1, i), { ...red, hull: 0 }); B.path([0, 1, 2, 3, 4].map(i => P(-1, i)), .022); B.path([0, 1, 2, 3, 4].map(i => P(1, i)), .022); for (let i = 0; i < 6; i++) { const x = .26 - w * 1.08 + i * w * .432; B.poly([[x, 1.21, z(1.2)], [x + .02, 1.12, z(1.12)], [x + .075, 1.12, z(1.12)], [x + .1, 1.21, z(1.2)]], { ...red, hull: 0, ink: .016 }); } B.path([[.22, 2.2, z(2.2) + .01], [.26, 1.9, z(1.9) + .01], [.24, 1.7, z(1.7) + .01]], .014); }
  // hat: soft cone that falls over to the left, fur rim, pompom
  B.push(H[0], H[1] + .58, H[2] - .03, -.42, -.12, .12, .84);
  { const g = new T.TorusGeometry(.76, .165, 9, 28); g.rotateX(Math.PI / 2); B.add(g, { ...wht, keepUV: [4, 1] }); }
  { const seg = 20, ring = [[0, 0, .76, 0], [0, .26, .73, .05], [-.03, .5, .62, .16], [-.14, .7, .46, .5], [-.42, .78, .33, 1.0], [-.8, .7, .22, 1.4], [-1.08, .48, .13, 1.9], [-1.2, .26, .07, 2.4]], pos = [], idx = []; for (const [x, y, r, a] of ring) for (let i = 0; i <= seg; i++) { const u = i / seg * 6.2832, cx = Math.cos(u) * r, cz = Math.sin(u) * r; pos.push(x + cx * Math.cos(a), y + cx * Math.sin(a), cz); }
    for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < seg; i++) { const p = j * (seg + 1) + i, q = p + seg + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); B.add(g, { ...red, rim: 1 }); }
  B.path([[-.5, .5, .3], [-.38, .34, .52], [-.34, .2, .66]], .018); B.path([[-.62, .46, .24], [-.56, .3, .4]], .014); B.path([[-.2, .72, .44], [-.12, .5, .64], [-.02, .3, .74]], .016); B.path([[-.5, .86, .28], [-.3, .8, .4], [-.1, .7, .48]], .014); B.path([[-.86, .74, .2], [-.8, .6, .24], [-.7, .52, .24]], .014); egg(-1.12, .0, .52, .24, .25, .25, { ...wht, t: 'cloth' }, 10); B.pop();
  // the face, laid on the skin of the head
  const on = onHead(B); eyes(B);
  on(.17, -.08, () => { B.push(0, 0, -.05, .55, .05); const g = new T.ConeGeometry(.11, .55, 10); g.rotateX(Math.PI / 2); g.translate(0, 0, .26); B.add(g, { c: 0xb5512f, t: 'cloth', hull: 1, ink: 0 }); B.pop(); });
  { const p = []; for (let i = 0; i <= 6; i++) { const az = -.12 + i * .1; on(az, -.36, () => p.push(new T.Vector3(0, 0, 0).applyMatrix4(B.m).toArray()), .02); } B.path(p, .028, INK, .002); }
  // buttons, patches, seams
  const body = (az, y, f, up = .02) => { const t = (y - 1.32) / 1.4, c = Math.sqrt(1 - t * t), n = new T.Vector3(Math.sin(az) * c / 1.27, t / 1.4, Math.cos(az) * c / 1.2).normalize(); B.push(Math.sin(az) * c * 1.27, y, Math.cos(az) * c * 1.2, Math.atan2(n.x, n.z), -Math.asin(n.y)); B.push(0, 0, up); f(); B.pop(); B.pop(); };
  for (const [a, y] of [[.56, 1.9], [.62, 1.36]]) body(a, y, () => egg(0, 0, 0, .15, .16, .06, { c: 0x353c36, hull: 1, ink: 0, gloss: 1 }, 8));
  body(-.55, 1.5, () => { for (const [r, w, h] of [[.35, .1, .3], [-.9, .08, .24]]) { B.push(0, 0, r > 0 ? .012 : 0, 0, 0, r); B.quad([-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0], { c: 0xb39a70, t: 'cloth', ink: .013 }); B.pop(); } }, .035);
  body(.18, .98, () => B.quad([-.16, -.13, 0], [.12, -.17, 0], [.17, .1, 0], [-.1, .16, 0], { c: 0xa8906c, t: 'cloth', ink: .012 }), .035);
  // the rope that holds him goes right round him, with a knot in front
  { const p = []; for (let i = 0; i <= 30; i++) body(i / 30 * 6.2832, .72, () => p.push(new T.Vector3().applyMatrix4(B.m).toArray()), .02); B.path(p, .036, 0x4a2f20, .001); body(0, .72, () => { egg(0, 0, .02, .06, .05, .05, { c: 0x5a3b28, hull: 1, ink: 0 }, 6); }); }
  for (const a of [-1.1, .15, 1.05]) B.path([.25, .5, .75, 1.0].map(y => { let q; body(a, y, () => q = new T.Vector3().applyMatrix4(B.m).toArray(), .008); return q; }), .012);
}
export function block(B) { B.push(-3.72, .36, -8.55, .95); hit(B, -.3, .3, 0, .4, -.22, .22, 'block'); B.box(-.3, .3, 0, .4, -.22, .22, { c: 0x86806a, t: 'cloth', ink: .018 }); for (const x of [-.13, .13]) B.quad([x - .09, .1, .225], [x + .09, .1, .225], [x + .09, .31, .225], [x - .09, .31, .225], { c: 0x1d211b, ink: .012 }); B.cap([-.2, .39, 0], [.05, .39, 0], .2, .06); B.pop(); }

export function car(B, x, y, z, ry, col, o = {}) {
  B.push(x, y, z, ry - Math.PI / 2, o.roll || 0, 0, o.s || 1); const P = { c: col, t: 'car', gloss: 1 }, W = .86, far = o.far, wz = [1.38, -1.36], back = o.wagon ? -2.05 : -1.42;
  hit(B, -2.42, 2.42, .1, 1.0, -.88, .88, 'car'); hit(B, o.wagon ? -1.95 : -1.15, .55, .9, 1.53, -.68, .68, 'car roof');
  // body: a skin of columns along the car, bulging a little, tucked in at the sill and the shoulder
  const top = [[-2.29, .9], [-2.2, .96], [back, 1.0], [1.0, .985], [2.1, .9], [2.28, .84]], lerp = (T, q) => { for (let i = 1; i < T.length; i++) if (q <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (q - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T.at(-1)[1]; };
  const low = q => { let y = .32 + .1 * Math.max(0, Math.abs(q) - 1.9) / .38; for (const c of wz) { const d = .46 * .46 - (q - c) ** 2; if (d >= 0) y = Math.max(y, .36 + Math.sqrt(d) * .98); } return y; };
  const zs = [-2.29, -2.22, -2.02]; for (const c of [wz[1], wz[0]]) { for (let i = 0; i <= (far ? 5 : 8); i++) zs.push(c - .46 * Math.cos(Math.PI * i / (far ? 5 : 8))); if (c < 0) zs.push(-.5, .0, .5); } zs.push(2.05, 2.2, 2.28);
  const sec = [[.3, .945], [.5, .99], [.68, 1], [.84, .985], [.95, .95], [1.05, .925]], half = (q, y) => W * lerp(sec, y) * (1 - .15 * Math.pow(Math.max(0, (Math.abs(q) - 1.8) / .48), 2.4)), skin = (pt, nu, nv, x) => { const p = [], id = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...pt(i, j)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; id.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(id); g.computeVertexNormals(); B.add(g, { ...P, ink: 0, ...x }); };
  const nz = zs.length - 1, rows = [0, .3, .6, .84, .95, 1], tk = [1, 1, 1, 1, .985, .945];
  for (const s of [-1, 1]) { const col = i => zs[s > 0 ? i : nz - i], at = (q, t) => { const a = low(q), b = lerp(top, q), y = a + (b - a) * rows[t]; return [q, y - (t === 5 ? 0 : .0), s * half(q, y) * tk[t]]; }; skin((i, j) => at(col(i), j), nz, 5); const out = p => [p[0], p[1], p[2] + s * .004]; B.path(zs.map(q => out(at(q, 5))), .014, INK, .001); B.path(zs.map(q => out(at(q, 0))), .02, INK, .001); for (const q of [zs[0], zs[nz]]) B.path([0, 1, 2, 3, 4, 5].map(t => out(at(q, t))), .016, INK, .001);
    if (!far) for (const c of wz) B.path(arc(c, .37, .485, .05, Math.PI - .05, 10).map(([a, b]) => [a, b, s * (half(a, b) + .006)]), .014, 0xa39e87, 0); }
  skin((i, j) => { const q = zs[i], y = lerp(top, q), k = 1 - j / 2; return [q, y + .035 * (1 - k * k) * (Math.abs(q) < 2.2 ? 1 : 0), k * .945 * half(q, y)]; }, nz, 4, { rim: 0 }); if (!far) for (const s of [-1, 1]) B.path([[1.06, .99], [1.6, .955], [2.18, .895]].map(([q, y]) => [q, y + .036, s * .42]), .011, INK, .001);
  for (const q of [zs[0], zs[nz]]) skin((i, j) => { const k = q > 0 ? 1 - i : i - 1, y = .36 + (lerp(top, q) - .36) * j / 3; return [q, y, -k * -half(q, y)]; }, 2, 3);
 B.box(-1.9, 1.9, .2, .8, -.62, .62, { c: 0x10130f, ink: 0 });
  // glass house: bottom ring, top ring
  const b0 = 1.02, b1 = back - .02, t0 = .14, t1 = o.wagon ? -1.78 : -.82, yb = .97, yt = 1.47, wb = .8, wt = .6, Q = [[b0, yb, -wb], [b0, yb, wb], [b1, yb, wb], [b1, yb, -wb]], K = [[t0, yt, -wt], [t0, yt, wt], [t1, yt, wt], [t1, yt, -wt]];
  const L = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), pane = (a, b, c, d, u0, u1, v0, v1, n) => { const p = (u, v) => L(L(a, b, u), L(d, c, u), v).map((q, i) => q + n[i] * .012); const q = [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)]; B.quad(...q, { c: 0x2b3a34, ink: .02 }); if (!far) { const g = [p(u0 - .018, v0 - .035), p(u1 + .018, v0 - .035), p(u1 + .018, v1 + .035), p(u0 - .018, v1 + .035)]; B.path([...g, g[0]], .016, 0xa39e87, 0); } const e = (s, t) => L(L(q[0], q[1], s), L(q[3], q[2], s), t).map((v, i) => v + n[i] * .004); B.quad(e(.62, .03), e(.8, .03), e(.95, .97), e(.77, .97), { c: 0x55716a, ink: 0 }); if (!far) B.quad(e(.1, .03), e(.5, .03), e(.42, .3), e(.14, .3), { c: 0x18201c, ink: 0 }); };
  const faces = [[0, 1, [.55, .8, 0]], [1, 2, [0, .3, .95]], [2, 3, [-.6, .75, 0]], [3, 0, [0, .3, -.95]]];
  // one soft shell: rounded pillars, and a roof that rolls over into them
  const ring = (v, r) => { const C = Q.map((q, i) => L(q, K[i], v)), out = [], to = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return L(a, b, r / l); }, m = far ? 1 : 3; for (let i = 0; i < 4; i++) { const p = to(C[i], C[(i + 3) % 4]), q = to(C[i], C[(i + 1) % 4]); for (let k = 0; k <= m; k++) { const t = k / m; out.push(L(L(p, C[i], t), L(C[i], q, t), t)); } } out.push(out[0]); return out; };
  { const mid = [(t0 + t1) / 2, 0], R1 = ring(1, .13), up = (k, h) => R1.map(p => [mid[0] + (p[0] - mid[0]) * k, yt + h, p[2] * k]), rings = [ring(0, .17), ring(.5, .15), R1, up(1.0, .03), up(.94, .062), up(.55, .085), up(0, .09)], N = R1.length, p = [], id = []; for (const g of rings) for (const q of g) p.push(...q); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; id.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(id); g.computeVertexNormals(); B.add(g, { ...P, ink: 0, hull: 1, rim: 1 }); B.path(rings[0].map(q => [q[0], q[1] + .012, q[2]]), .014, INK, .001); if (!far) B.path(rings[3].map(q => [q[0], q[1] - .012, q[2] * 1.004]), .011, INK, .001); }
  for (const [i, j, n] of faces) { if (i % 2) { const s = o.wagon ? [[.08, .36], [.4, .67], [.71, .92]] : [[.09, .5], [.54, .91]]; for (const [u, v] of s) pane(Q[i], Q[j], K[j], K[i], i === 1 ? u : 1 - v, i === 1 ? v : 1 - u, .12, .9, n); } else pane(Q[i], Q[j], K[j], K[i], .115, .885, .1, .9, n); }
  if (o.rim) for (const s of [-1, 1]) { B.path([[t1 + .1, yt + .055, s * (wt - .02)], [t0 - .08, yt + .055, s * (wt - .02)], [t0 + .015, yt, s * (wt - .02)], [b0 - .02, yb + .02, s * (wb - .03)]], .022, RIM, 0); }
  // front and tail
  if (!far) { B.box(2.2, 2.3, .575, .83, -.41, .41, { c: 0x20251f, ink: .016 }); for (let i = 0; i < 5; i++) B.seg([2.31, .61 + i * .046, -.4], [2.31, .61 + i * .046, .4], .012, 0xa9a48c, 0); for (const s of [-1, 1]) { const u = s < 0 ? [.79, .57, .945, .82] : [.055, .57, .21, .82], a = s > 0 ? .72 : -.42, b = s > 0 ? .42 : -.72; B.box(2.2, 2.295, .575, .83, Math.min(a, b), Math.max(a, b), { c: 0xb1ab93, ink: .016 }); B.quad([2.3, .585, a - .01], [2.3, .585, b + .01], [2.3, .82, b + .01], [2.3, .82, a - .01], { pl: 'grille', uv: u, c: 0xf0ecd8, ink: 0 }); B.box(2.12, 2.285, .59, .815, s * .745 - .022, s * .745 + .03, { c: 0xd07a2c, ink: .01 }); }
    for (const s of [-1, 1]) { const a = s * (W - .56), b = s * (W - .155), z0 = Math.min(a, b), z1 = Math.max(a, b), z2 = s * (W - .22); B.box(-2.32, -2.2, .56, .88, z0, z1, { c: 0xb5ae94, ink: .016 }); for (const [p, q] of [[z0 + .03, z2 - .015], [z2 + .015, z1 - .03]]) { B.box(-2.33, -2.3, .59, .7, p, q, { c: 0x9c2f22, ink: .01, e: .3 }); B.box(-2.33, -2.3, .72, .85, p, q, { c: 0xb8402c, ink: .01, e: .3 }); } }
    B.box(-2.33, -2.3, .6, .74, -.24, .24, { c: C.trim, t: 'metal', ink: .012 }); B.box(-2.32, -2.285, .56, .9, -.33, .33, { ...P, ink: .012 }); }
  else { B.quad([2.285, .56, W], [2.285, .56, -W], [2.262, .84, -W], [2.262, .84, W], { c: 0x3a3d33 }); for (const s of [-1, 1]) B.box(-2.31, -2.28, .58, .84, s * .55 - .2, s * .55 + .2, { c: 0xa33a2c }); }
  for (const e of [2.3, -2.3]) { const g0 = Math.sign(e), w = W + .02, pl = [[-.5, w, 0, 1], [-.17, w - .015, .3, .95], [-.05, w - .06, .7, .7], [.03, w - .18, .95, .3], [.07, w - .42, 1, .05]], P2 = [...pl, ...pl.slice().reverse().map(([x, z, a, b]) => [x, -z, a, -b])], cs = [[.31, -.06], [.33, .02], [.43, .035], [.45, .02], [.5, .035], [.56, .02], [.565, -.08]]; skin((i, j) => { const [x, z, a, b] = P2[g0 > 0 ? i : P2.length - 1 - i], [y, d] = cs[j]; return [e + g0 * (x + a * d), y, z + b * d]; }, P2.length - 1, cs.length - 1, { c: 0xb1ab93, t: 'metal', hull: 1 }); if (!far) B.path(P2.map(([x, z, a, b]) => [e + g0 * (x + a * .026), .44, z + b * .026]), .012, INK, .001); }
  // wheels
  for (const q of wz) for (const s of [-1, 1]) { const g = cyl(.375, .375, .22, far ? 11 : 18); g.rotateX(Math.PI / 2); g.translate(q, .36, s * .72); B.add(g, { c: 0x23282a, hull: 1, ink: .01, ang: 50 }); const d = new T.CircleGeometry(.368, far ? 11 : 20); if (s < 0) d.rotateY(Math.PI); d.translate(q, .36, s * .834); B.add(d, { pl: 'wheel', c: 0x8f9084, ink: 0 }); }
  // doors, strip, handles, mirror
  if (!far) for (const s of [-1, 1]) { const w = s * (W + .004), ow = (a, b) => [a, b, s * (half(a, b) + .006)]; for (const p of [[[.86, .97], [.9, .6], [.84, .34]], [[-.16, .97], [-.16, .34]], [[back + .4, .97], [-1.12, .82], [-1.02, .76]]]) B.path(p.flatMap(([a, b], i) => i ? [0.34, .67, 1].map(t => ow(p[i - 1][0] + (a - p[i - 1][0]) * t, p[i - 1][1] + (b - p[i - 1][1]) * t)) : [ow(a, b)]), .013, INK, .001); B.box(-.86, .86, .52, .545, w - .02, w + .004, { c: 0xa9a48c, ink: .008 }); for (const h of [-.02, -.98]) B.box(h - .1, h + .02, .8, .84, w - .01, w + .025, { c: 0xb1ab93, ink: .01 }); B.box(.72, .86, .98, 1.1, s > 0 ? W : -W - .2, s > 0 ? W + .2 : -W, { c: 0xa9a48c, t: 'metal' }); }
  // snow left on it
  B.cap([t1 + .03, yt + .06, 0], [t0 - .02, yt + .06, 0], .98, .075, { drip: .5, lit: .75 }); B.cap([1.02, .95, -.7], [1.02, .95, .7], .22, .09, { drip: .8, lit: .75 }); if (!o.wagon) B.cap([back - .2, .97, -.76], [back - .2, .97, .76], .66, .21, { drip: .9, lit: .75 }); B.cap([-2.36, .55, -.72], [-2.36, .55, .72], .17, .075, { drip: .8, lit: .75 }); for (const s of [-1, 1]) B.cap([b1 + .2, .985, s * .83], [b0 - .1, .97, s * .83], .09, .035, { drip: .5 });
  B.pop();
}
export function pole(B, x, y, z, lean, h, o = {}) {
  B.push(x, y, z, 0, o.tip || 0, -lean); const w = { c: 0x9a6f49, t: 'wood', ink: .012, ang: 50 }, r = o.r || .3, far = o.far, foot = hitR(B, 0, 0, r + .06, -.5, h, 'pole'), W = { c: 0x7a5a3e, t: 'wood', ink: .014 };
  { const g = cyl(r, r * .68, h, 10); g.translate(0, h / 2, 0); B.add(g, { ...w, hull: 1, keepUV: [2, h] }); } const rr = q => r * (1 - .32 * q / h) + .02;
  const band = (q, H, c = 0x9d9880) => { const g = cyl(rr(q), rr(q + H), H, 10); g.translate(0, q + H / 2, 0); B.add(g, { c, t: 'metal', hull: 1, ink: .01, ang: 50 }); };
  const arm = (q, a, b, tilt, zz = .2) => { B.push(0, q, zz, 0, 0, tilt); B.box(a, b, -.09, .09, -.07, .07, W); for (const k of [a + .1, a + (b - a) * .28, b - .25, b - .08]) { const g = cyl(.05, .035, .2, 7); g.translate(k, .19, 0); B.add(g, { c: 0x5b4436, hull: 1, ink: 0 }); } B.pop(); };
  if (o.big) {
    band(1.75, 1.05); band(3.35, .16); band(4.15, .14); band(5.35, .3); band(6.05, .2); band(6.75, .26); band(7.9, .3);
    arm(7.55, -2.0, 1.9, .28, .3); arm(8.1, -.4, 2.6, .3, -.25); B.pipe([[.1, 6.9, .2], [-1.2, 7.35, .3]], .05, W); B.pipe([[.15, 7.4, -.2], [1.5, 8.55, -.2]], .07, W); B.pipe([[-1.7, 7.2, .35], [-.6, 9.2, .1]], .07, W);
    for (const s of [-1, 1]) { B.push(s * .78, 5.8 - (s > 0 ? .02 : 0), .1, 0, 0, 0, .88); let g = cyl(.42, .42, 1.3, 14); g.translate(0, .65, 0); B.add(g, { c: 0xa29b81, t: 'metal', hull: 1, ink: .013, ang: 50 }); g = cyl(.46, .46, .14, 14); g.translate(0, 1.28, 0); B.add(g, { c: 0xa29b81, t: 'metal', hull: 1, ink: .012, ang: 50, rim: 1 }); g = cyl(.34, .34, .02, 14); g.translate(0, -.012, 0); B.add(g, { c: 0x3a4038, ink: .012, ang: 50 });
      for (let i = 0; i < 4; i++) { g = cyl(.1 - i * .012, .075 - i * .012, .1, 9); g.translate(-.05, 1.42 + i * .11, 0); B.add(g, { c: 0x9c8f74, hull: 1, ink: 0 }); } g = cyl(.06, .05, .22, 8); g.translate(.24, 1.45, .1); B.add(g, { c: 0x5b4436, hull: 1, ink: 0 }); B.box(s > 0 ? -.55 : .35, s > 0 ? -.35 : .55, .25, .33, -.06, .06, { c: C.tin, t: 'metal' }); B.box(s > 0 ? -.55 : .35, s > 0 ? -.35 : .55, .95, 1.03, -.06, .06, { c: C.tin, t: 'metal' });
      for (let i = 0; i < 5; i++) B.cable([-.25 + i * .1, -.02, .1], [-s * .75 + i * .03, -.35 - i * .05, .2], .28 + i * .05, .017, .02, 6); B.pop(); }
    // meter box with its warm slats, conduits
    B.push(-.42, 3.5, .42, -.42, 0, 0, .9); B.rbox(-.4, .4, 0, 1.05, -.2, .2, .02, { c: 0x9d9880, t: 'metal', ink: .018 }); B.quad([-.39, .01, .205], [.39, .01, .205], [.39, 1.04, .205], [-.39, 1.04, .205], { pl: 'meter', uv: [0, .44, 1, 1], c: 0xf0ecd8, e: .25, ink: 0 }); B.seg([-.4, 1.07, .2], [.4, 1.07, .2], .03, RIM); B.pop();
    B.pipe([[-.32, 3.45, .4], [-.36, 2.2, .36], [-.42, .4, .3]], .03, { c: 0x7a6a4e, ink: 0 }, 6); B.pipe([[.42, 5.0, .05], [.44, 3.6, .05], [.34, 3.4, .1]], .05, { c: 0xa09060, ink: 0 }, 6); for (let i = 0; i < 6; i++) B.cable([-.3 + i * .08, 3.45, .4], [.1 + i * .03, 3.05 - i * .08, .34], .25, .016, 0, 6);
    for (let i = 0; i < 9; i++) B.cable([-1.5 + i * .42, 7.2 + i * .1, .3], [-.35 + i * .09, 6.4 - (i % 4) * .5, .3], .3 + (i % 3) * .2, .018, .03, 7);
  } else { band(h * .3, .3); band(h * .55, .25); band(h * .8, .2); arm(h * .93, -.95, 1.0, .1); arm(h * .84, -.85, .95, .05); if (o.can) for (const s of [-1, 1]) { const g = cyl(.27, .27, .95, 10); g.translate(s * .6, h * .66, .05); B.add(g, { c: 0x8f8c76, t: 'metal', hull: 1, ink: .012, ang: 50 }); } for (let i = 0; i < 4; i++) B.cable([-.8 + i * .5, h * .9, .1], [-.2 + i * .12, h * .6, .25], .3, .02, .03, 5); }
  if (o.lamp) { const [ly, ll, a, lx = 0] = o.lamp; B.pipe([[-.12, ly - .55, .25], [-.55, ly - .12, .35], [-1.0 + lx, ly, .4]], .045, { c: 0x8f8c76, t: 'metal', ink: 0 }, 7); B.push(-1.0 + lx - ll / 2, ly, .4, 0, 0, a); B.push(0, 0, 0, Math.PI / 2); B.push(0, 0, 0, -Math.PI / 2); B.box(-ll / 2, ll / 2, .02, .16, -.16, .16, { free: 1, c: C.tin, t: 'metal', ink: .016 }); B.box(-ll / 2 + .06, ll / 2 - .06, -.1, .03, -.13, .13, { free: 1, c: C.tube, e: 1, ink: .01 }); B.cap([-ll / 2 + .3, .15, 0], [ll / 2 - .1, .15, 0], .2, .035); B.pop(); B.pop(); B.pop(); }
  B.pop();
}
// an ordinary house up the street. s = side, X = front wall, d0..d1
export function house(B, s, X, d0, d1, o = {}) {
  const ye = o.ye ?? 3.55, yp = o.yp ?? 5.8, X2 = X + s * 7, m = (d0 + d1) / 2, w = { c: o.c || C.wall, t: 'siding' }, e = -s * .02, far = d0 > 32 || d1 < 0, pw = o.pw ?? .45, lo = Math.min(X, X2), hi = Math.max(X, X2);
  F(B, () => {
    hit(B, d0, d1, -.5, yp, lo, hi, 'house'); if (o.porch) hit(B, o.porch[0], o.porch[1], -.5, .9, X, X - s * 1.32, 'porch'); if (o.porch) hit(B, o.porch[0] - .1, o.porch[1] + .1, 2.95, 3.15, X, X - s * 1.4, 'roof');
    B.box(d0, d1, 0, ye, lo, hi, w);
    const win = (a, b, y0, y1, pl = 'win') => { const x = X + e, p = s < 0 ? [[a, y0, x], [b, y0, x], [b, y1, x], [a, y1, x]] : [[b, y0, x], [a, y0, x], [a, y1, x], [b, y1, x]]; B.quad(...p, { pl, c: 0xfff4dc, e: pl === 'win' ? .85 : 0, ink: .014 }); }; (o.win || []).forEach(q => win(...q));
    if (o.camwin) for (const [a, b, y0, y1] of o.camwin) B.quad([d0 - .02, y0, s * a], [d0 - .02, y0, s * b], [d0 - .02, y1, s * b], [d0 - .02, y1, s * a], { pl: 'win', c: 0xfff4dc, e: .85, ink: .014 });
    if (o.garage) { const [a, b, y1] = o.garage; B.box(a - .25, a, 0, y1 + .25, X, X - s * .1, { c: C.trim, t: 'paint' }); B.box(b, b + .25, 0, y1 + .25, X, X - s * .1, { c: C.trim, t: 'paint' }); B.box(a, b, y1, y1 + .25, X, X - s * .1, { c: C.trim, t: 'paint' }); win(a, b, .2, y1, 'garage'); }
    if (o.pent !== 0) { B.box(d0 - .3, d1 + .3, ye - .12, ye + .06, X, X - s * pw, { c: C.trim, t: 'planks' }); B.cap([d0 - .3, ye + .05, X - s * pw * .6], [d1 + .3, ye + .05, X - s * pw * .6], pw * .95, .13, { drip: .6, step: far ? .6 : .16, lit: 1 }); }
    if (o.bulbs) for (let i = 0, d = d0 - .1; d < d1 + .2; d += o.bulbs, i++) bulb(B, d, ye - .32, X - s * (pw + .02), i, o.bs || 1.1, far ? 5 : 7);
    if (o.vent) { const v = o.vent; B.box(m - v, m + v, ye + .75, ye + 1.55, X, X - s * .05, { c: C.trim, t: 'paint' }); B.quad(...(s < 0 ? [[m - v + .1, ye + .85, X + .07], [m + v - .1, ye + .85, X + .07], [m + v - .1, ye + 1.45, X + .07], [m - v + .1, ye + 1.45, X + .07]] : [[m + v - .1, ye + .85, X - .07], [m - v + .1, ye + .85, X - .07], [m - v + .1, ye + 1.45, X - .07], [m + v - .1, ye + 1.45, X - .07]]), o.ventlit ? { pl: 'win', c: 0xffffff, e: .9 } : { c: 0x3b3a2c, t: 'planks' }); for (const k of [-.0]) B.seg([m + k, ye + .85, X - s * .08], [m + k, ye + 1.45, X - s * .08], .03); }
    if (o.porch) { const [a, b] = o.porch, xo = X - s * 1.3, m0 = (a + b) / 2, da = m0 - .95, db = m0 + .05; B.box(a, b, .7, .9, X, xo, { c: C.trim, t: 'metal' }); B.box(a + .1, b - .1, 0, .7, X, xo + s * .15, { c: C.brick, t: 'brick' }); B.box(a - .1, b + .1, 2.95, 3.15, X, xo - s * .1, { c: C.soffit, t: 'planks' }); B.cap([a, 3.14, X - s * .7], [b, 3.14, X - s * .7], 1.2, .15, { step: .4 }); for (const p of [a + .1, da - .08, db + .08, b - .1]) B.box(p - .06, p + .06, .9, 2.95, xo, xo + s * .12, { c: C.trim, t: 'paint' });
      for (const [u, v] of [[a, da], [db, b]]) { B.box(u, v, 1.55, 1.65, xo, xo + s * .1, { c: C.trim, t: 'paint' }); for (let q = u + .2; q < v; q += .22) B.box(q - .03, q + .03, .9, 1.55, xo, xo + s * .06, { c: C.trim, ink: far ? 0 : .01 }); B.cap([u, 1.64, xo + s * .05], [v, 1.64, xo + s * .05], .15, .06, { step: .3 }); hit(B, u, v, .9, 1.68, xo, xo + s * .1, 'rail'); }
      for (const [i, h] of [[0, .6], [1, .34]]) { B.box(da, db, 0, h, xo, xo - s * (.32 + i * .3), { c: C.conc, t: 'metal' }); hit(B, da, db, -.5, h, xo, xo - s * (.32 + i * .3), 'step'); } B.box(da + .02, db - .02, .9, 2.86, X, X - s * .05, { c: C.trim, t: 'paint' }); const u0 = da + .1, u1 = db - .1, x = X - s * .06; B.quad(...(s < 0 ? [[u0, .9, x], [u1, .9, x], [u1, 2.78, x], [u0, 2.78, x]] : [[u1, .9, x], [u0, .9, x], [u0, 2.78, x], [u1, 2.78, x]]), { pl: 'door', c: 0xe6dcc0, ink: .016 }); if (!far) { const g = new T.TorusGeometry(.2, .06, 6, 16); g.translate(m0 - .45, 2.25, X - s * .1); B.add(g, { c: 0x2c4a30, ink: 0, hull: 1 }); } }
  });
  gable(B, X, d0, d1, ye, yp, s, 7, { ov: .5, far });
  if (o.gut) B.pipe([[X - s * .1, ye - .1, -d0 + .06], [X - s * .1, .4, -d0 + .06]], .06, { c: C.tin, t: 'metal' }, 6);
  if (o.ch) chimney(B, d0 + o.ch[0], d0 + o.ch[0] + .7, ye, yp + (o.ch[2] ?? .5), X + s * o.ch[1] - .3, X + s * o.ch[1] + .3);
  if (o.ant) antenna(B, X + s * o.ant[0], yp - .3, -d0 - o.ant[1], 2, 2, .3, .06);
}
export function vending(B) {
  B.push(4.0, .7, -10.1, -1.2, 0, 0, 1.12); const W = .66, H = 2.3, D = .95; hit(B, -W, W, -.7, H, -D, 0, 'vending'); const red = { c: 0xb04432, t: 'car' }; B.rbox(-W, W, 0, H, -D, 0, .045, { ...red, ink: .012 }); const v = (x0, x1, y0, y1, uv, e, z = .012) => B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { pl: 'vending', uv, c: e ? 0xffffff : 0xf0d8c0, e, ink: .02 });
  v(-.54, .34, .92, 2.14, [.05, .372, .835, .952], 1); B.path([[-.57, .89, .014], [.37, .89, .014], [.37, 2.17, .014], [-.57, 2.17, .014], [-.57, .89, .014]], .03, 0xd8cfae, 0); v(.42, .56, 1.0, 2.0, [.872, .40, .965, .92], .35); v(-.5, -.1, .5, .74, [.08, .18, .32, .28], 0);
  B.box(-.5, .3, .16, .4, -.02, .02, { c: 0x2a2620, ink: .016 }); B.cap([-W, H, -.45], [W, H, -.45], .98, .13, { drip: .8 }); B.seg([-W + .05, H - .02, .01], [W, H - .02, .01], .03, RIM); B.pop();
  const o = { c: C.tin, t: 'metal' }; B.pipe([[5.45, 4.5, -10.9], [5.2, 4.3, -10.9], [5.2, 3.3, -10.9], [5.42, 3.1, -10.9]], .06, o);
}
export function rightHouse(B) {
  F(B, () => {
    hit(B, 3, 11.5, -.5, 6, 5.5, 11, 'house'); B.box(3, 11.5, 0, 4.9, 5.5, 11, { c: 0x9f9778, t: 'siding' });
    B.poly([[11.5, 4.85, 11], [11.5, 6.45, 8.4], [11.5, 4.7, 5.5]], { c: 0x9f9778, t: 'siding' }); B.poly([[3, 4.7, 5.5], [3, 6.45, 8.4], [3, 4.85, 11]], { c: 0x9f9778, t: 'siding' }); B.quad([3, 6.55, 8.4], [11.9, 6.55, 8.4], [11.9, 4.8, 11.4], [3, 4.8, 11.4], { c: 0xffffff, t: 'roof' });
    B.quad([11.9, 4.72, 5.08], [3, 4.72, 5.08], [3, 6.6, 8.4], [11.9, 6.6, 8.4], { c: 0xffffff, t: 'roof' }); B.quad([3, 4.6, 5.08], [11.9, 4.6, 5.08], [11.9, 6.48, 8.4], [3, 6.48, 8.4], { c: 0x6f6649, t: 'planks' }); B.box(3, 11.95, 4.56, 4.76, 5.02, 5.1, { c: C.soffit, t: 'planks', ink: .018 });
    B.cap([3, 4.75, 5.16], [11.95, 4.75, 5.16], .3, .1, { drip: .6, lit: 1 }); B.seg([3, 4.85, 5.06], [11.95, 4.85, 5.06], .05, RIM, .02);
    // the air conditioner
    B.rbox(8.95, 10.1, 3.12, 3.98, 4.98, 5.42, .025, { c: C.trim, t: 'metal', ink: .018 }); B.quad([10.09, 3.13, 4.97], [8.96, 3.13, 4.97], [8.96, 3.97, 4.97], [10.09, 3.97, 4.97], { pl: 'fan', c: 0xece4cc, ink: 0 }); for (const d of [9.15, 9.9]) B.pipe([[d, 3.1, 5.05], [d, 2.95, 5.5]], .03, { c: C.dark, ink: 0 }, 5);
    B.pipe([[8.9, 3.4, 5.2], [8.75, 3.45, 5.2], [8.7, 3.7, 5.25], [8.7, 4.6, 5.3]], .05, { c: C.tin, t: 'metal' }); B.pipe([[9.2, 3.1, 5.4], [9.2, 1.2, 5.45]], .025, { c: 0x4b4636, ink: 0 }, 5);
  });
}
// the long low house on the right: gutter side to the street, two big windows
function longHouse(B) {
  F(B, () => {
    hit(B, 17, 23.6, -.5, 5.6, 5.2, 11, 'house'); B.box(17, 23.6, 0, 3.75, 5.2, 11, { c: 0x9a9276, t: 'siding' }); const q = (a, b, y0, y1, X) => B.quad([b, y0, X], [a, y0, X], [a, y1, X], [b, y1, X], { pl: 'win', c: 0xffffff, e: .9, ink: .016 }); q(17.5, 19.6, 1.35, 3.3, 5.18); q(20.4, 22.9, 1.35, 3.3, 5.18); B.quad([16.98, 1.5, 6], [16.98, 1.5, 7.4], [16.98, 3, 7.4], [16.98, 3, 6], { pl: 'win', c: 0xffffff, e: .9 });
    B.quad([24, 3.72, 4.8], [16.6, 3.72, 4.8], [16.6, 5.7, 8.2], [24, 5.7, 8.2], { c: 0xffffff, t: 'roof', turn: 0 }); B.quad([16.6, 3.6, 4.8], [24, 3.6, 4.8], [24, 5.58, 8.2], [16.6, 5.58, 8.2], { c: C.soffit, t: 'planks' }); B.poly([[17, 3.7, 5.2], [17, 5.6, 8.2], [17, 3.7, 11]], { c: 0x9a9276, t: 'siding' }); B.box(16.6, 24, 3.56, 3.74, 4.74, 4.82, { c: C.soffit, t: 'planks', ink: .018 });
    B.cap([16.6, 3.73, 4.9], [24, 3.73, 4.9], .32, .12, { drip: .7, lit: 1, step: .2 }); B.seg([16.6, 3.86, 4.78], [24, 3.86, 4.78], .06, RIM, .02); B.seg([16.55, 3.85, 4.85], [16.55, 5.75, 8.2], .05, RIM, .02);
  });
  for (let i = 0; i < 12; i++) icicle(B, 4.78, 3.58, -17 - i * .55, .1 + (i * 7 % 5) * .04); B.pipe([[5.1, 3.5, -16.9], [5.1, .4, -16.9]], .06, { c: C.tin, t: 'metal' }, 6); chimney(B, 22, 22.8, 4.2, 6.2, 5.9, 6.7); antenna(B, 6.2, 6.2, -22.6, 1.7, 1.9, .3, .05);
}
// what is behind you when you turn round: the same street going on, cheap
export function behind(B) {
  house(B, -1, -5.2, -9.5, -.2, { yp: 5.7, win: [[-8.8, -6.4, 1.4, 3], [-4.2, -1.8, 1.4, 3]], bulbs: 1.1, bs: 1.4, vent: .5 }); house(B, -1, -5.3, -20, -11, { yp: 5.9, garage: [-18.6, -13, 3], bulbs: 1.2, bs: 1.5 }); house(B, -1, -5.4, -32, -22, { win: [[-31, -28, 1.4, 3], [-26, -23.5, 1.4, 3]] });
  house(B, 1, 5.4, -7.5, 1.6, { yp: 5.9, win: [[-6.6, -3.9, 1.4, 3], [-2.4, .4, 1.4, 3]], ant: [2, 2] }); house(B, 1, 5.3, -18, -9, { yp: 5.6, win: [[-17, -14, 1.4, 3], [-12.6, -10, 1.4, 3]], bulbs: 1.2, bs: 1.5 }); house(B, 1, 5.4, -30, -20, { win: [[-29, -26, 1.4, 3], [-24, -21.5, 1.4, 3]] });
  pole(B, 3, 0, 5.5, .06, 8.8, { r: .24, can: 1, lamp: [5.2, 1.1, .05] }); pole(B, -3.7, 0, 22, .1, 8.6, { r: .24 }); car(B, -3.8, .05, 8, .04, 0x7b8a72, { far: 1, s: 1.12 }); car(B, 3.8, .05, 14, Math.PI, 0x8a6a34, { far: 1, s: 1.12 });
  for (let i = 0; i < 4; i++) B.cable([2.3 + i * .5, 7.9, 5.5], [-4.2 + i * .4, 7.6, 22], 1.2 + i * .2, .03, .05, 9); 
  B.push(0, 0, 44); B.box(-6, 5, 0, 5, 0, 6, { c: C.wall, t: 'siding' }); B.prism([[-6.5, 5], [5.5, 5], [-.5, 8.4]], -.3, 6, { c: 0x7d9a8e, t: 'paint' }); for (const x of [-4, 1.2]) B.quad([x + 2, 2, -.05], [x, 2, -.05], [x, 4, -.05], [x + 2, 4, -.05], { pl: 'win', c: 0xffffff, e: 1 }); B.pop();
}
export function wires(B, S) {
  // S: named points in the world
  const { a, b, p2, p3, p4, ch } = S, k = (p, x, y) => [p[0] + x, p[1] + y, p[2]];
  for (const [f, t, s] of [[a, ch, .7], [k(a, .2, -.05), k(ch, .1, -.1), 1.2], [k(a, .3, 0), [-6.2, 5.6, -10.4], 1.7], [k(a, .4, .1), [-7.4, 6.6, -14.6], 1.2], [k(a, .1, -.1), [-6.3, 6.6, -17.1], 1.9]]) B.cable(f, t, s, .03, .06, 18);
  for (let i = 0; i < 3; i++) B.cable([2.3 + i * .5, 7.9, 5.5], [5 + i * .5, 8.4 + i * .1, -10.6], .8 + i * .2, .03, .05, 10);
  for (let i = 0; i < 7; i++) B.cable(k(a, i * .42, i * .12 - .1), k(p2, -.85 + (i % 4) * .55, -(i % 3) * .3), 1.1 + i * .22, .028, .07, 14);
  for (let i = 0; i < 9; i++) B.cable(k(a, .1 + i * .3, -.1), k(p2, -.9 + (i * 3 % 7) * .3, -.6 - (i % 4) * .35), .5 + (i * 5 % 9) * .24, .016, .06, 11);
  for (let i = 0; i < 4; i++) B.cable(k(p2, -.7 + i * .2, -.3), [-5.0, 5.4 - i * .35, -18 - i * 2.2], .6 + i * .45, .018, .06, 9);
  for (let i = 0; i < 3; i++) B.cable(k(b, -.4 * i, -.1 * i), [5.45 + i * .25, 6.05, -3.7], .5 + i * .3, .028, .04, 9);
  for (let i = 0; i < 6; i++) B.cable(k(p2, -.9 + i * .32, -(i % 2) * .5), i % 2 ? [-5.4, 5.6 - i * .15, -19 - i * .5] : k(p3, -.8 + i * .3, 0), .8 + i * .2, .03, .06, 10);
  for (let i = 0; i < 4; i++) B.cable(k(p3, -.8 + i * .5, 0), k(p4, -.8 + i * .5, 0), 1.2 + i * .2, .035, .05, 8);
  for (let i = 0; i < 3; i++) B.cable(k(p3, -.6, -i * .4), [-5.2, 5 - i * .3, -36 - i * 6], 1.2, .035, .05, 8); B.cable(k(p2, .9, 0), [6.3, 6.35, -22.4], .5, .03, .04, 8); B.cable(k(p2, .7, -.4), [6.0, 4.45, -18], .8, .03, .04, 8);
}
export function things(B) {
  // what can be pushed about has a name of its own (assets/react.js)
  const own = (name, f, x, y, z, ...o) => { const n = solids.length; B.tag(name, { at: [x, y, z] }, () => f(B, x, y, z, ...o)).solids = solids.slice(n); };
  block(B); own('car', car, -3.72, .06, -15.5, -.13, 0xb8954a, { s: 1.24 }); own('car', car, 3.45, .1, -6.45, Math.PI - .26, 0xb5452f, { s: 1.12, rim: 1 }); own('car', car, 3.75, .1, -19.6, Math.PI - .06, 0x8d8f76, { s: 1.12, wagon: 1, rim: 1 });
  own('car', car, -3.9, .05, -29, .05, 0x8a6a34, { far: 1, s: 1.1 }); own('car', car, -3.9, .05, -37, .02, 0x8c4a36, { far: 1, s: 1.1 }); own('car', car, 3.9, .05, -31, Math.PI, 0x8c3f30, { far: 1, s: 1.1 }); own('car', car, 3.8, .05, -46, Math.PI, 0x7c7c62, { far: 1, s: 1.1 });
  vending(B); rightHouse(B);
  house(B, -1, -5.2, 14.6, 23.6, { ye: 4.0, yp: 6.1, garage: [15.3, 21.8, 3.35], pw: .25, bulbs: .62, vent: .55, gut: 1, ch: [2.4, 1.1, .35], ant: [2.6, 3] });
  F(B, () => hit(B, 10.8, 14.2, -.5, 4.6, -13, -7, 'house')); F(B, () => B.box(10.8, 14.2, 0, 3.1, -13, -7, { c: C.wall, t: 'siding' })); gable(B, -7, 10.8, 14.2, 3.1, 4.6, -1, 6, {});
  house(B, -1, -5.3, 24.4, 33, { yp: 5.9, win: [[25.2, 27.6, 1.5, 3]], bulbs: .8, vent: .5, ventlit: 1, porch: [28.4, 33], gut: 1, ant: [2, 3] });
  longHouse(B); house(B, 1, 5.0, 25, 33.5, { ye: 3.7, yp: 6.1, win: [[26.2, 31, 1.5, 3.2]], ant: [2.4, 0], gut: 1 });
  own('pole', pole, 2.86, .1, -10.6, .2, 9.8, { big: 1, r: .33, lamp: [5.75, 1.42, -.06, -.42] }); own('pole', pole, 2.95, .1, -20.5, -.17, 8.9, { r: .24, can: 1, lamp: [5.3, 1.1, .1] }); 
  B.wires = true; wires(B, { a: [2.7, 7.45, -10.4], b: [6, 8.6, -10.6], p2: [1.55, 8.3, -20.4], p3: [2.1, 8.0, -42], p4: [3.6, 7.8, -66], ch: [-6.3, 6.4, -9.8] }); B.wires = false;
}
// ropes from the snowman to rail and cinder block, on their own: gone when he walks off
export function ropes(B) {
  for (const o of [0, .05]) { B.cable([-4.83 + o, 1.98, -8.62], [-3.85 + o * .5, .72, -8.5], .05, .028, 0, 6, 0x4a2f20); } B.cable([-4.5, .95, -10.06], [-3.75, .74, -8.6], .04, .026, 0, 5, 0x4a2f20);
}
// the far end: everything beyond 34 m that you can never walk past, in a part of its own so it can be left out when you look back
export function distant(B) {
  house(B, -1, -5.3, 34.5, 43, { yp: 5.6, win: [[35.3, 38, 1.4, 3], [39.6, 41.6, 1.4, 3]], bulbs: 1, vent: .5, ventlit: 1, bs: 1.5 }); house(B, -1, -5.4, 44.5, 53, { yp: 5.9, win: [[45.5, 48, 1.4, 3], [50, 52, 1.4, 3]], bulbs: 1.4, bs: 1.7, ant: [1, 3], ch: [1.6, 1.4] }); house(B, -1, -5.5, 55, 64, { ch: [6, 1.2], ventlit: 1, vent: .5, win: [[56, 59, 1.4, 3], [60, 63, 1.4, 3]] }); house(B, -1, -5.5, 67, 77, { win: [[68, 71, 1.4, 3], [73, 75, 1.4, 3]] });
  house(B, 1, 5.3, 36, 45, { ch: [6, 1.2], vent: .5, ventlit: 1, win: [[37, 40, 1.4, 3], [41, 43, 1.4, 3]], ant: [2, 3], bulbs: 1.2, bs: 1.4 }); house(B, 1, 5.3, 48, 57, { ch: [2, 1.2], vent: .5, ventlit: 1, bulbs: 1.4, bs: 1.7, win: [[49, 52, 1.4, 3], [53, 55, 1.4, 3]] }); house(B, 1, 5.4, 60, 70, { ch: [6, 1.4], vent: .5, win: [[61, 64, 1.4, 3], [66, 68, 1.4, 3]] });
  // the house at the end, looking down the street
  B.push(0, 0, -100, Math.PI / 2 * 0); B.box(-3.1, 2.3, 0, 4.4, -6, 0, { c: C.wall, t: 'siding' }); B.prism([[-3.6, 4.4], [2.8, 4.4], [-.4, 7.4]], -6, .3, { c: 0x7d9a8e, t: 'paint' }); for (const x of [-2.4, .4]) { B.quad([x, 2.5, .05], [x + 1.4, 2.5, .05], [x + 1.4, 4, .05], [x, 4, .05], { pl: 'win', c: 0xffffff, e: 1 }); B.quad([x - .1, .6, .05], [x + 1.5, .6, .05], [x + 1.5, 1.7, .05], [x - .1, 1.7, .05], { pl: 'win', c: 0xe0d0a0, e: 1 }); } B.pop();
  pole(B, 3.1, .1, -42, -.12, 8.6, { r: .24, can: 1, lamp: [5.1, 1.1, .1] }); pole(B, 3.2, 0, -66, .05, 8.6, { r: .24 }); pole(B, -3.6, 0, -78, .04, 8, { r: .24 });
  B.quad([-20, 7, -170], [12, 7, -170], [12, 28.3, -170], [-20, 28.3, -170], { pl: 'factory', cut: 1, c: 0x7d8078, e: 1, ink: 0 });
  for (let i = 0; i < 9; i++) { const a = -26 + i * 4.3, h = 3.4 + (i * 5 % 4); B.box(a, a + 5, -1, h, -169.5, -169, { c: 0x22312b, e: 1, ink: .05 }); for (let k = 0; k < 2 + i % 2; k++) B.quad([a + .8 + k * 1.3, h - 1.5, -168.9], [a + 1.6 + k * 1.3, h - 1.5, -168.9], [a + 1.6 + k * 1.3, h - .7, -168.9], [a + .8 + k * 1.3, h - .7, -168.9], { c: 0xe0a63c, e: 1, ink: 0 }); }
}
