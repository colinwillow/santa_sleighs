// The sign over the road: two posts, three crooked boards, an arrow with bulbs, the sleepy moon, cables, and a lot of untidy snow.
import * as T from 'three';
import { Build, PL, RIM, INK, rnd } from '../build.js';
import { materials, U } from '../look.js';
import { C } from '../porch.js';
import { round as hitR } from '../solids.js';
import { layout, dist, loops, area } from './letters.js';
import { Neon } from './neon.js';
// ---- the words. Change them here.
export const WORDS = [
  { text: 'SILENT', x: -.2, y: 6.78, w: 5.0, h: 1.4, rot: -.085, pl: 'tRed', col: 0, size: .95, low: .06 },
  { text: 'NIGHT', x: 0, y: 5.32, w: 6.9, h: 1.62, rot: -.062, pl: 'tYel', col: 1, size: 1.12, nose: .8 },
  { text: 'SHIFT', x: -.55, y: 3.86, w: 4.5, h: 1.32, rot: -.05, pl: 'tRed', col: 0, size: .88 },
];
export const AT = [-.65, 0, -8.6], YAW = .30;
Object.assign(PL, { tRed: [0, 0, 2048, 640], tYel: [0, 640, 2048, 640], tMoon: [0, 1280, 768, 768] });
const RUST = 0x8a5a3c, FRONT = .17, load = u => new Promise((k, x) => { const i = new Image(); i.onload = () => k(i); i.onerror = x; i.src = new URL(u, import.meta.url).href; });
const flat = (pts, z) => { const g = new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p)))).toNonIndexed(), P = g.attributes.position, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), u = []; for (let i = 0; i < P.count; i++) { u.push((P.getX(i) - x0) / (x1 - x0), (P.getY(i) - y0) / (y1 - y0)); P.setZ(i, z); } g.setAttribute('uv', new T.BufferAttribute(new Float32Array(u), 2)); return g; };
// a flat box of sheet metal with a proud lip and rivets
function board(B, pts, pl, tint, lip, d = .95) {
  B.prism(pts, -d / 2, FRONT, { c: RUST, t: 'metal', ink: .022, rim: .6 }); B.add(flat(pts, FRONT + .004), { pl, c: tint, ink: 0 });
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.push(a[0], a[1], 0, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); B.box(-.01, l + .01, -.005, .065, FRONT - .02, FRONT + .05, { c: lip, t: 'metal', ink: .012 }); const n = Math.floor(l / .42); for (let k = 0; k < n; k++) B.box((k + .5) * l / n - .014, (k + .5) * l / n + .014, .018, .046, FRONT + .052, FRONT + .052, { c: 0x3a2c20, ink: 0 }); B.pop(); }
}
const icicle = (B, x, y, z, l) => { const g = new T.ConeGeometry(.018 + l * .055, l, 5); g.rotateX(Math.PI); g.translate(x, y - l / 2, z); B.add(g, { free: 1, c: 0x9adbcd, e: .7, ink: 0, hull: l > .3 ? 1 : 0 }); };
// a soft drift of snow lying on an edge from x a to b: round on top, bulging over the front, its lower lip hanging down in uneven tongues
const DEEP = [[-.20, 0, 1], [-.19, .55, 0], [-.08, .95, 0], [.08, 1, 0], [.2, .72, 0], [.27, .25, 0], [.265, 0, .5], [.22, 0, 1], [-.20, 0, 1]];
function drift(B, a, b, y, h, hang, seed, o = {}) {
  const R = rnd(seed), p = [0, 1, 2, 3, 4, 5].map(() => R() * 6.28), l = b - a, k = Math.max(4, Math.round(l / (o.step || .1))), pos = [], uv = [], ix = [], n = DEEP.length, W = o.w || 1;
  for (let i = 0; i <= k; i++) { const t = i / k, x = a + l * t, e = Math.min(1, Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - Math.min(t, 1 - t) * l / .2), 2))) + .03), H = h * 1.3 * e * (.80 + .27 * Math.sin(x * 3.4 + p[0]) + .15 * Math.sin(x * 6.7 + p[1])), T0 = .5 + .5 * Math.sin(x * 5.3 + p[2] + Math.sin(x * 2.1 + p[3])), D = hang * e * (.3 + .25 * Math.sin(x * 2.3 + p[4]) + .75 * T0 * T0);
    DEEP.forEach(([z, u, d], j) => { pos.push(x, y(x) + u * H - d * (j ? D : .03), z * W * (.72 + .28 * e) + .02 + .02 * Math.sin(x * 4 + p[5])); uv.push(x * 3 + p[0], j * .35); }); }
  for (let i = 0; i < k; i++) for (let j = 0; j < n - 1; j++) { const q = i * n + j; ix.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals(); 
  B.add(g, { c: 0xd2c8aa, snow: 1, rim: 0, gloss: .4, ink: 0, hull: 1, keepUV: [1, 1] });
  // the crown of the drift is turned to the light the snow shader uses, the lip away from it: a cream top and a teal underside with a torn edge, however high it lies
  const D = B.solid, p0 = D.p.length - ix.length * 3, n0 = D.n.length - ix.length * 4; ix.forEach((v, i) => { const j = v % n, x = D.p[p0 + i * 3], h = D.p[p0 + i * 3 + 1], L = [.8 - x, 10.5 - h, -3.2], l = Math.hypot(...L), f = [1, 1, 1, 1, .97, .78, .1, -.3, -.6][j], g = Math.sqrt(1 - f * f), o = Math.hypot(L[2], L[1]); [L[0] / l * f, L[1] / l * f + g * -L[2] / o * -.2, L[2] / l * f + g * L[1] / o].forEach((q, k) => { D.n[n0 + i * 4 + k] = q; }); });
}
export async function sign(scene) {
  const tex = new T.Texture(await load('./art/sign.webp')); tex.flipY = false; tex.minFilter = T.LinearMipmapLinearFilter; tex.anisotropy = 8; tex.needsUpdate = true;
  const B = new Build(), N = new Neon(), R = rnd(77), idx = {}, words = []; let id = 0;
  B.push(...AT, YAW); const BASE = B.m.clone();
  // posts at the kerbs, riveted bands, feet in the snow
  for (const [x, lean] of [[-2.72, .012], [2.62, -.02]]) { B.push(x, 0, -.32, 0, 0, lean); hitR(B, 0, 0, .24, -.5, 7, 'pole sign'); const p = (r0, r1, y0, y1, o) => { const g = new T.CylinderGeometry(r1, r0, y1 - y0, 12, 1, false); g.translate(0, (y0 + y1) / 2, 0); B.add(g, { t: 'metal', hull: 1, ink: .012, ang: 50, keepUV: [1.2, y1 - y0], ...o }); }; p(.17, .16, -1.6, 6.3, { c: 0x9c6a4a }); p(.21, .205, .1, 1.15, { c: 0x8d8a76 }); for (const y of [1.15, 2.3, 3.05, 4.55, 6.1]) p(.215, .215, y, y + .13, { c: 0x83674e }); for (let k = 0; k < 6; k++) { const a = .3 + k * .5; B.box(Math.cos(a) * .22 - .015, Math.cos(a) * .22 + .015, 2.35, 2.38, Math.sin(a) * .22 - .015, Math.sin(a) * .22 + .015, { c: 0x3a2c20, ink: 0 }); } B.pop(); B.lump(x, .02, -.3, .55, .5, .5, 31 + (x | 0), 10); B.lump(x + .4, 0, -.05, .4, .26, .36, 41 + (x | 0), 8); }
  // iron between the posts, behind the boards
  for (const [a, b] of [[[-2.7, 6.0], [2.6, 5.7]], [[-2.7, 4.6], [2.6, 4.4]], [[-1.3, 3.4], [-1.3, 7.2]], [[1.4, 3.4], [1.4, 7.2]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.push(a[0], a[1], -.3, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); B.box(0, l, -.06, .06, -.05, .05, { c: 0x6b4a36, t: 'metal', ink: .014 }); B.pop(); }
  for (const W of WORDS) {
    B.push(W.x, W.y, 0, 0, 0, W.rot); const M = BASE.clone().multiply(new T.Matrix4().makeTranslation(W.x, W.y, 0)).multiply(new T.Matrix4().makeRotationZ(W.rot)), w = W.w / 2, h = W.h / 2, k = W.nose || 0;
    const pts = k ? [[-w + k * 1.05, -h], [w - k * .95, -h], ...[-60, -36, -12, 12, 36, 60].map(q => [w - k * 1.05 + Math.cos(q * Math.PI / 180) * k * 1.05, Math.sin(q * Math.PI / 180) * h]), [w - k * .95, h], [-w + k * 1.05, h], ...[120, 144, 168, 192, 216, 240].map(q => [-w + k * 1.05 + Math.cos(q * Math.PI / 180) * k * 1.05, Math.sin(q * Math.PI / 180) * h])] : [[-w + .1, -h], [w - .16, -h], [w, h], [-w - .06, h]];
    board(B, pts, W.pl, W.col ? 0xe6dcc8 : 0xe0d2c4, W.col ? 0x7a5636 : 0xa07b3c); if (k) for (const s of [-1, 1]) B.box(s * (w - k * 1.12) - .02, s * (w - k * 1.12) + .02, -h + .06, h - .06, FRONT, FRONT + .025, { c: 0x6b4a30, t: 'metal', ink: .01 });
    const gap = W.col ? .40 : .33, { letters, w: lw } = layout(W.text, gap), s = Math.min(W.size, (W.w - (k ? k * 2.3 : .75)) / lw); idx[W.text] = []; W.box = [];
    for (const L of letters) {
      const i = id++, f0 = dist(L.strokes), ox = -lw / 2, f = (x, y) => f0(x / s - ox, y / s + .5) * s, bx = [(L.x + ox - .3) * s, -.8 * s, (L.x + L.w + ox + .3) * s, .8 * s]; idx[W.text].push(i); W.box.push([i, W.x + (L.x + ox) * s - .13, W.x + (L.x + L.w + ox) * s + .13]); const jig = (R() - .5) * .014, dy = (R() - .5) * .04 - (W.low || 0); B.push(0, dy, 0, 0, 0, jig); N.m.copy(M).multiply(new T.Matrix4().makeTranslation(0, dy, 0)).multiply(new T.Matrix4().makeRotationZ(jig));
      const tr = .034, iso = W.col ? .078 : .062, tz = W.col ? FRONT + .135 : FRONT + .075;
      if (W.col) { const Ls = loops(f, bx, .148, .032, .004); N.body(Ls, area, FRONT, FRONT + .095, i, (x, y) => f(x, y)); for (const q of Ls) B.path([...q, q[0]].map(p => [...p, FRONT + .1]), .016, INK, .001); }
      const T0 = loops(f, bx, iso, .024, .0025); for (const q of T0) { N.tube(q, tz, tr, i, W.col); const n = Math.max(2, Math.round(q.length / 11)); let len = 0; q.forEach((p, a) => { const b = q[(a + 1) % q.length], l = Math.hypot(b[0] - p[0], b[1] - p[1]); len += l; if (len > 1.15 && l > .05) { len = 0; const mx = (p[0] + b[0]) / 2, my = (p[1] + b[1]) / 2; B.push(mx, my, 0, 0, 0, Math.atan2(b[1] - p[1], b[0] - p[0])); B.box(-.016, .016, -tr - .012, tr + .012, FRONT, tz + tr * .75, { c: 0x2c2119, t: 'metal', ink: 0 }); B.pop(); } }); }
      N.glow((x, y) => Math.max(0, f(x, y) - iso), [bx[0] - .16, bx[1] + .1 * s - .1, bx[2] + .16, bx[3] - .1 * s + .1], W.col ? .36 : .32, FRONT + (W.col ? .012 : .012), i, W.col, W.col ? .8 : 1); B.pop();
    }
    words.push({ ...W, ids: idx[W.text], M });
    B.pop();
  }
  // snow on the boards: never tidy, thin over the warm middle, one slab about to go
  const on = (W, f) => { B.push(W.x, W.y, 0, 0, 0, W.rot); f(W.w / 2, W.h / 2); B.pop(); }, [SI, NI, SH] = WORDS;
  const top = h => () => h + .03, bend = (w, h, k) => x => { const e = Math.max(0, Math.abs(x) - (w - k * 1.05)) / (k * 1.05); return h * Math.sqrt(Math.max(0, 1 - e * e)) + .03; };
  on(SI, (w, h) => { drift(B, -w - .12, -w + 1.55, top(h), .30, .17, 5, { w: 1.1 }); drift(B, -w + 1.35, -w + 2.35, top(h), .19, .13, 6); drift(B, w - .85, w - .1, top(h), .08, .05, 8, { w: .8 }); });
  // the slab that is about to go: tipped forward and off the end
  on(SI, (w, h) => { B.push(w - 1.75, h + .06, .06, .05, .20, -.19); drift(B, -.62, .52, () => 0, .34, .20, 14, { w: 1.2 }); B.pop(); });
  on(NI, (w, h) => { const y = bend(w, h, .8); drift(B, -w + .12, -w + 1.25, y, .30, .20, 12, { w: 1.1 }); drift(B, w - 1.0, w - .1, y, .24, .18, 15); drift(B, -w + 1.4, -w + 2.2, top(h), .08, .05, 19, { w: .8 }); drift(B, .1, 1.0, top(h), .09, .06, 20, { w: .8 }); drift(B, 1.5, 2.1, top(h), .07, .05, 21, { w: .8 }); });
  on(SH, (w, h) => { drift(B, -w - .1, -w + .75, top(h), .22, .16, 23); drift(B, -.6, .5, top(h), .07, .05, 27, { w: .8 }); });
  // icicles under everything, in families
  for (const [W, list] of [[SI, [-2.35, -2.2, 1.4, 1.52, 2.2]], [NI, [-3.1, -2.95, -2.7, -1.9, -1.78, 2.6, 2.75, 2.95, 3.05]], [SH, [-2.0, -1.0, -.9, -.78, .4, 1.6, 1.75]]]) on(W, (w, h) => list.forEach((x, i) => { const e = Math.max(0, Math.abs(x) - (w - .84)); icicle(B, x, -h + (W.nose ? e * .85 : 0), .1 - (i % 2) * .1, .12 + (i * 37 % 10) * .045); }));
  // the arrow: runs out of the lowest board to the right, with bulbs that chase each other
  B.push(2.45, 3.62, .06, 0, 0, -.07); N.m.copy(BASE).multiply(new T.Matrix4().makeTranslation(2.45, 3.62, .06)).multiply(new T.Matrix4().makeRotationZ(-.07));
  { const A = [[-1.0, -.3], [.18, -.3], [.18, -.78], [1.12, 0], [.18, .78], [.18, .3], [-1.0, .3]]; board(B, A, 'tRed', 0xe0d2c4, 0xc09a3e, .28); const bl = [[-.78, .17], [-.36, .17], [.06, .17], [.38, .46], [.63, .24], [.9, 0], [.63, -.24], [.38, -.46], [.06, -.17], [-.36, -.17], [-.78, -.17]]; bl.forEach(([x, y], i) => { const g = new T.CircleGeometry(.088, 10); g.translate(x, y, FRONT + .014); B.add(g, { c: 0x4a3220, ink: 0 }); N.bulb(x, y, FRONT + .04, .062, 24 + i % 3); N.glow((a, b) => Math.max(0, Math.hypot(a - x, b - y) - .062), [x - .24, y - .24, x + .24, y + .24], .2, FRONT + .012, 24 + i % 3, 1, .9); }); }
  drift(B, -.95, .08, () => .33, .13, .08, 31, { w: .8 }); B.push(.62, .42, 0, 0, 0, -.70); drift(B, -.5, .52, () => .06, .2, .13, 33, { w: .9 }); B.pop(); for (const [x, l] of [[.24, .34], [.33, .2], [-.6, .16], [-.5, .28]]) icicle(B, x, x > 0 ? -.74 : -.3, .06, l); B.pop();
  // the moon, half asleep, in a hat
  const mx = 2.98, my = 7.42, ms = 1.75; B.push(mx, my, 0, 0, 0, -.1); N.m.copy(BASE).multiply(new T.Matrix4().makeTranslation(mx, my, 0)).multiply(new T.Matrix4().makeRotationZ(-.1));
  const ha = .30, hc = [.17, .62], up = [-Math.sin(ha), Math.cos(ha)];
  { const f = (x, y) => Math.max(Math.hypot(x, y) - .5 * ms, .471 * ms - Math.hypot(x + .404 * ms, y), (x - hc[0]) * up[0] + (y - hc[1]) * up[1] - .06), bx = [-.55 * ms, -.55 * ms, .55 * ms, .55 * ms]; for (const L of loops(f, bx, -.012, .05, .008)) { B.prism(L, -.14, .13, { c: 0x8f6a2c, t: 'metal', ink: .018, ang: 40, rim: .5 }); N.sheet(L, .14, (x, y) => [(x / ms + .5) * .375, 1 - (y / ms + .5) * .375], 20); }
    for (const L of loops(f, bx, -.05, .035, .004)) N.tube(L, .2, .034, 20, 1); N.glow((x, y) => Math.max(0, f(x, y)), [-.72 * ms, -.72 * ms, .72 * ms, .72 * ms], .26, -.16, 20, 1, .55); }
  // hat: rolled brim across the upper horn, the tail falls to the left with its bobble
  B.push(hc[0], hc[1], .03, 0, 0, ha); { const red = { c: 0xa94331, t: 'cloth', hull: 1, ink: 0 }, wht = { c: 0xcdbf9d, t: 'cloth', hull: 1, ink: 0 }, g = new T.TorusGeometry(.5, .165, 9, 24); g.rotateX(Math.PI / 2); g.scale(1, 1, .66); const gp = g.attributes.position; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), k = 1 + .10 * Math.sin(x * 17) * Math.sign(gp.getY(i)); gp.setY(i, gp.getY(i) * k - x * x * .18); } g.computeVertexNormals(); B.add(g, { ...wht, keepUV: [4, 1] });
    const line = new T.CatmullRomCurve3([[0, -.05], [-.02, .22], [-.13, .46], [-.36, .62], [-.64, .62], [-.92, .42], [-1.10, .10], [-1.17, -.22]].map(q => new T.Vector3(q[0], q[1], 0))), rad = [.50, .49, .43, .345, .265, .195, .135, .09], seg = 14, n = 15, pos = [], ix = []; for (let j = 0; j <= n; j++) { const t = j / n, q = line.getPoint(t), d = line.getTangent(t), m = t * 7, k = Math.min(6, m | 0), r = rad[k] + (rad[k + 1] - rad[k]) * (m - k); for (let i = 0; i <= seg; i++) { const u = i / seg * 6.2832; pos.push(q.x + Math.cos(u) * r * d.y, q.y - Math.cos(u) * r * d.x, Math.sin(u) * r * .72 + .34 * Math.max(0, t - .45)); } } for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const p = j * (seg + 1) + i, q = p + seg + 1; ix.push(p, q, p + 1, p + 1, q, q + 1); } const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); hg.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); hg.setIndex(ix); hg.computeVertexNormals(); B.add(hg, { ...red, rim: 1 });
    B.path([[-.42, .30, .22], [-.26, .24, .31], [-.10, .27, .355]], .018); B.path([[-.62, .44, .17], [-.48, .36, .235], [-.36, .36, .26]], .014); const pom = new T.SphereGeometry(.21, 12, 8); pom.translate(-1.19, -.40, .20); B.add(pom, { ...wht, keepUV: [1.5, .8] }); B.push(-.08, .70, .06, 0, 0, .3); drift(B, -.34, .36, x => -x * x * .8, .12, .14, 41, { w: .85, step: .1 }); B.pop(); B.pop(); }
  icicle(B, -.42, -.80, .06, .2); icicle(B, .2, -.86, .02, .16); B.pop();
  // struts that hold the moon
  for (const [a, b] of [[[1.7, 6.2], [2.75, 6.4]], [[1.7, 7.1], [3.1, 6.6]], [[2.5, 5.9], [2.62, 6.5]], [[3.1, 5.6], [3.12, 6.6]], [[2.5, 5.9], [3.12, 6.5]], [[1.8, 6.9], [2.5, 6.3]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.push(a[0], a[1], -.2, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); B.box(0, l, -.03, .03, -.03, .03, { c: 0x5e4230, t: 'metal', ink: .012 }); B.pop(); }
  // under the boards: tube lamp, switch box, tired cables
  B.push(.1, 3.02, .02, 0, 0, -.045); B.box(-.95, .95, .06, .2, -.14, .14, { c: C.tin, t: 'metal', ink: .016 }); B.box(-.86, .86, -.03, .06, -.09, .09, { free: 1, c: C.tube, e: 1, ink: .01 });  icicle(B, .7, -.03, 0, .2); icicle(B, .8, -.03, 0, .12); B.pop();
  B.push(-2.72, 2.55, -.06); B.rbox(-.2, .2, 0, .62, -.1, .12, .02, { c: 0x9d9880, t: 'metal', ink: .016 }); for (let i = 0; i < 4; i++) B.seg([-.12, .4 + i * .04, .125], [.06, .4 + i * .04, .125], .012); B.box(.09, .13, .28, .36, .12, .15, { c: 0x3a2c20, ink: .008 }); drift(B, -.24, .24, () => .62, .12, .08, 52, { w: .6 }); B.pop();
  for (const [a, b, s, w] of [[[-3.05, 4.75, 0], [-2.5, 3.0, 0], .55, .085], [[-2.8, 4.7, .1], [-2.0, 3.25, .1], .75, .07], [[-2.6, 4.65, 0], [-2.72, 3.15, 0], .35, .09], [[-2.62, 3.0, .1], [-1.15, 3.15, .1], .5, .08], [[-2.6, 2.75, .1], [-.3, 3.1, .05], .75, .065], [[-.9, 3.1, .05], [1.7, 3.1, .05], .62, .075], [[1.0, 3.1, .1], [2.62, 2.7, 0], .5, .07], [[2.1, 4.6, .2], [2.62, 3.1, .1], .5, .07], [[1.9, 4.6, .15], [3.0, 4.45, 0], .55, .055], [[1.2, 6.1, -.2], [2.9, 6.1, -.2], .5, .06], [[-2.9, 6.3, -.1], [-3.0, 5.6, -.1], .3, .06], [[-3.2, 4.8, -.2], [-2.75, 1.6, -.1], .5, .06]]) B.cable(a, b, s * .5, w, .02, 8, 0x1d1a14);
  B.pipe([[2.62, 2.9, -.05], [2.85, 2.7, -.05], [2.88, .3, -.1]], .035, { c: 0x7a6a4e, t: 'metal' }, 6);
  B.pop();
  const map = new Uint8Array(128 * 3 * 4); WORDS.forEach((W, k) => { const r = 2 - k; for (const L of W.box) for (let a = Math.max(0, Math.round((L[1] + 4) * 16)); a <= Math.min(127, Math.round((L[2] + 4) * 16)); a++) { const o = (r * 128 + a) * 4; map[o] = (L[0] + 1.5) / 31.9 * 255; map[o + 1] = 255 * (a / 16 - 4 - L[1]) / (L[2] - L[1] + 1e-3); map[o + 3] = 255; } }); const road = new T.DataTexture(map, 128, 3); road.needsUpdate = true;
  const M = materials(); for (const k of ['solid', 'cut']) M[k].uniforms = { ...U, uPl: { value: tex } }; const g = new T.Group(); g.add(...B.meshes(M), ...N.meshes(tex)); scene.add(g);
  return { group: g, road, words, ids: idx, moon: 20, bulbs: [24, 25, 26] };
}
