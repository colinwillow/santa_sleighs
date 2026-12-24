// Paper things and other things to read. `read` holds the page up: it ends upright, facing +z, its middle at the spot `page`; the item's `read` = [width, height] of what is shown, so the game can put it in front of the camera.
// Sounds needed: paper crackle, paper tearing open, match strike, cassette clack and rattle.
import * as T from 'three';
import { PL } from './places.js'; import { rnd } from '../../pieces/corner/build.js';
import { C, rod, post, disc, ball, gear, strap, at, over, out3, in2, once } from '../weapons/bits.js';
export const pl = (n, o = {}) => ({ pl: PL[n], c: 0xffffff, ink: 0, ...o });
const paper = 0xe2d1a6;
// flat sheet in the xy plane looking to +z, with a plain back
export function page(B, x0, x1, y0, y1, n, uv = [0, 0, 1, 1], back = { c: paper }, z = .0008) { B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], pl(n, { uv })); B.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z], { ink: 0, ...back }); B.path([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [x0, y0, 0]], .0022, undefined, .0005); }
// a sheet lying on the ground: calm, a little wavy, with one edge (+x) crumpled up by `amp`
function lying(B, w, d, y0, seed, n, uv, amp = 0) {
  const R = rnd(seed), nx = 7, nz = 4, g = new T.PlaneGeometry(w, d, nx, nz), P = g.attributes.position; g.rotateX(-Math.PI / 2);
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w + .5, v = P.getZ(i) / d, e = Math.max(0, (u - .68) / .32), zig = (Math.round(u * nx) % 2 ? 1 : .15); P.setXYZ(i, P.getX(i) - .1 * w * e * amp / .04 * (.6 + .5 * R()), y0 + .004 * Math.sin(u * 5 + v * 3 + seed) ** 2 + amp * e ** .7 * zig * (.55 + .6 * R()), P.getZ(i) + e * (R() - .5) * .05 * amp / .04); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); B.add(f, pl(n, { uv, ink: 0 })); const row = k => Array.from({ length: nx + 1 }, (_, i) => { const q = k * (nx + 1) + i; return [P.getX(q), P.getY(q) + .0006, P.getZ(q)]; }), a = row(0), b = row(nz), side = c => Array.from({ length: nz + 1 }, (_, i) => { const q = i * (nx + 1) + c; return [P.getX(q), P.getY(q) + .0006, P.getZ(q)]; });
  for (const l of [a, b, side(0), side(nx)]) { B.path(l, .0024, undefined, .0005); for (let k = 1; k < l.length; k++) { const [p, q] = [l[k - 1], l[k]], lo = m => [m[0], Math.max(0, m[1] - .006), m[2]]; if (y0 < .012 || amp) { B.quad(lo(p), lo(q), q, p, { c: 0xb9a67c, ink: 0 }); B.quad(p, q, lo(q), lo(p), { c: 0xb9a67c, ink: 0 }); } } } return B;
}
const rise = (p, k, y, x0 = 0) => { const e = over(k, 1.1); p.position.y = y * e; p.rotation.x = x0 + (Math.PI / 2 - x0) * e; };

export function newspaper(P) {
  const w = P.part('wad', { mat: 'cloth', hp: 1 }); w.push(-.02, 0, .03, .32); lying(w, .4, .3, .004, 5, 'news', [0, 0, 1, .5]); w.pop(); w.push(.03, 0, -.01, -.22); lying(w, .4, .29, .011, 9, 'news', [0, .0, 1, .5]); w.pop(); lying(w, .42, .295, .02, 3, 'news', [0, .5, 1, 1], .05);
  const W = .23, H = .322, a = P.part('top', { at: [0, .01, 0], mat: 'cloth', hp: 1 }), b = P.part('bottom', { parent: 'top', mat: 'cloth', hp: 1 }); page(a, -W, W, 0, H, 'news', [0, .5, 1, 1]); page(b, -W, W, -H, 0, 'news', [0, 0, 1, .5]);
  P.spot('take', [0, .08, 0]); P.spot('page', [0, .5, 0]);
  return { acts: { read: { time: .9, move(k, p) { const o = at(k, .1, .6), s = 1 - out3(at(k, .05, .4)); p.wad.scale.setScalar(Math.max(.001, s)); p.wad.visible = s > .01; p.wad.position.y = .3 * o; p.wad.rotation.y = 1.4 * o; const v = out3(at(k, .12, .5)); p.top.visible = v > 0; p.top.scale.setScalar(.2 + .8 * v); p.top.position.y = .02 + .48 * over(at(k, .12, .75), 1.2); p.top.rotation.x = -1.2 * (1 - out3(at(k, .12, .7))); p.top.rotation.z = -.35 * (1 - over(at(k, .2, .9), 2)); p.bottom.rotation.x = 3.0 * (1 - over(at(k, .4, 1), 1.4)); } } },
    step(dt, t, p, st) { if (st.read.k === 1) { p.bottom.rotation.x = Math.sin(t * 1.7) * .03; p.top.rotation.z = Math.sin(t * .9) * .008; } } };
}

export function letter(P) {
  const E = P.part('envelope', { at: [0, .004, 0], mat: 'cloth', hp: 1 }), w = .13, h = .082, t = .005; // lies with the address down, the flap up
  E.quad([-w, t * 1.1, h], [w, t * 1.1, h], [w, t * 1.1, -h], [-w, t * 1.1, -h], pl('env')); E.quad([-w, -t * 1.1, -h], [w, -t * 1.1, -h], [w, -t * 1.1, h], [-w, -t * 1.1, h], pl('env')); E.box(-w, w, -t, t, -h, h, { c: paper, ink: .0022 });
  E.quad([-w * .92, t * 1.2, h * .87], [w * .92, t * 1.2, h * .87], [w * .92, t * 1.2, -h * .87], [-w * .92, t * 1.2, -h * .87], { c: 0xe6d6ae, ink: 0 }); E.path([[-w * .92, t * 1.35, h * .87], [-.012, t * 1.35, .006], [.012, t * 1.35, .006], [w * .92, t * 1.35, h * .87]], .0022);
  E.poly([[w, h], [.35 * w, h], [.42 * w, .6 * h], [.62 * w, .35 * h], [.75 * w, -.1 * h], [w, -.3 * h]].reverse().map(([x, z]) => [x, t * 1.3, z]), { c: 0xb4bfa0, ink: 0 });
  const F = P.part('flap', { at: [0, t * 1.4, -h], parent: 'envelope', mat: 'cloth', hp: 1 }); F.poly([[-w * .92, .001, h * .13], [-.012, .002, h * 1.2], [.012, .002, h * 1.2], [w * .92, .001, h * .13], [w * .92, 0, 0], [-w * .92, 0, 0]], { c: 0xdcc99a, ink: .0024 }); F.poly([[-w * .92, -.0008, 0], [w * .92, -.0008, 0], [w * .92, .0002, h * .13], [.012, .0012, h * 1.2], [-.012, .0012, h * 1.2], [-w * .92, .0002, h * .13]], { c: 0xc4b286, ink: 0 });
  { const g = new T.CylinderGeometry(.017, .019, .006, 11); g.translate(0, .005, h * 1.12); F.add(g, { c: 0xb03a2c, hull: 1, ink: 0, gloss: .8 }); const q = new T.CylinderGeometry(.010, .011, .003, 8); q.translate(0, .009, h * 1.12); F.add(q, { c: 0x8a2c22, ink: .0015 }); }
  const W = .12, H = .165, a = P.part('sheet', { at: [0, .01, 0], mat: 'cloth', hp: 1 }), b = P.part('half', { parent: 'sheet', mat: 'cloth', hp: 1 }); page(a, -W, W, 0, H, 'letter', [0, .5, 1, 1]); page(b, -W, W, -H, 0, 'letter', [0, 0, 1, .5]);
  // what drips out of it
  const D = P.part('wet', { mat: 'glass', hp: 0 }); { const pts = Array.from({ length: 14 }, (_, i) => { const a = -i / 14 * 6.283, r = .034 * (1 + .13 * Math.sin(a * 3 + 1) + .08 * Math.sin(a * 5)); return [.115 + Math.cos(a) * r * 1.3, .0015, .085 + Math.sin(a) * r]; }); D.poly(pts, { c: 0x86aca4, ink: .002, gloss: 1 }); D.poly(pts.map(([x, y, z]) => [.112 + (x - .115) * .4, .0022, .08 + (z - .085) * .25]), { c: 0xc4d8c4, ink: 0 }); }
  P.spot('take', [0, .02, 0]); P.spot('page', [0, .34, .03]);
  return { acts: { read: { time: 1.2, move(k, p) { const u = out3(at(k, 0, .3)); p.envelope.position.set(0, .004 + .11 * u, -.04 * u); p.envelope.rotation.x = 1.25 * u; p.flap.rotation.x = -2.7 * over(at(k, .2, .45), 1.6); const o = at(k, .38, .7); p.sheet.visible = o > 0; p.sheet.position.set(0, .07 + .27 * over(o, 1.1), -.05 + .08 * o); p.sheet.rotation.x = -.35 * (1 - o); p.half.rotation.x = 3.1 * (1 - over(at(k, .62, 1), 1.5)); } } },
    step(dt, t, p, st) { if (st.read.k === 1) p.half.rotation.x = Math.sin(t * 1.9) * .035; } };
}

export function matchbook(P) {
  const B = P.part('book', { mat: 'cloth', hp: 1 }), w = .046, h = .058, S = P; B.box(-w, w, 0, .003, -h, h, { c: 0xa8402f, ink: .002 }); B.box(-w, w, .003, .013, h - .022, h, { c: 0xa8402f, ink: .002 }); B.box(-w, w, .0125, .0145, h - .018, h - .008, { c: 0x4a3a30, ink: 0 }); B.seg([-.012, .0148, h - .004], [.012, .0148, h - .004], .0025, 0xb8b09a, 0);
  for (let i = 0; i < 6; i++) { const x = -w + .009 + i * .0148; if (i === 4) continue; B.box(x - .0042, x + .0042, .004, .008, -h + .02, h - .01, { c: 0xd9b878, ink: .0014 }); ball(B, x, .0065, -h + .018, .0065, { c: 0xb8382a, hull: 0, gloss: 1 }, 6, 4, [1, .8, 1.3]); }
  // one is burnt already and lies beside it
  const X = P.part('burnt', { at: [.075, .003, .02], rot: [0, .7, 0], hp: 0 }); X.box(-.003, .003, -.002, .002, -.03, .03, { c: 0xd9b878, ink: .0014 }); X.box(-.0034, .0034, -.0024, .0026, -.044, -.018, { c: 0x23201a, ink: 0 });
  const L = P.part('cover', { at: [0, .003, -h], parent: 'book', mat: 'cloth', hp: 1 }); L.box(-w, w, 0, .0135, -.0022, 0, { c: 0xa8402f, ink: .002 }); L.box(-w, w, .0115, .0135, 0, h * 2 - .024, { c: 0xa8402f, ink: .002 }); L.quad([-w, .0138, h * 2 - .024], [w, .0138, h * 2 - .024], [w, .0138, -.002], [-w, .0138, -.002], pl('match')); L.quad([-w, .0112, .001], [w, .0112, .001], [w, .0112, h * 2 - .025], [-w, .0112, h * 2 - .025], pl('matchin'));
  P.spot('take', [0, .01, 0]); P.spot('page', [0, .22, 0]);
  return { acts: { open: { time: .45, move(k, p) { p.cover.rotation.x = -1.95 * over(k, 2.2); } }, read: { time: .8, move() {} } },
    step(dt, t, p, st) { const k = st.read.k; if (k > 0) p.cover.rotation.x = -2.75 * Math.max(over(at(k, .3, .9), 1.5), .7 * st.open.k); else if (st.open.k === 1) p.cover.rotation.x = -1.95 + Math.sin(t * 2.2) * .01; const e = over(at(k, 0, .7), 1.1); p.book.position.y = .12 * e; p.book.rotation.x = .42 * e; p.book.position.z = .02 * e; } };
}

export function cassette(P) {
  const B = P.part('case', { at: [0, .012, 0], mat: 'plastic', hp: 2 }), w = .085, h = .054, t = .0095, G = { c: 0x5c6159, ink: .002 };
  B.prism([[-w, -h], [w, -h], [w, h - .006], [w - .006, h], [-w + .006, h], [-w, h - .006]].map(([x, z]) => [x, z]), -t, t, { ...G, t: 'none', shape: g => g.rotateX(-Math.PI / 2) });
  for (const s of [1, -1]) { B.push(0, 0, 0, 0, 0, s > 0 ? 0 : Math.PI); const y = t + .0006;
    B.prism([[-.058, h - .002], [-.05, .026], [.05, .026], [.058, h - .002]].map(([x, z]) => [x, -z]), t, t + .004, { c: 0x4c514a, ink: .002, shape: g => g.rotateX(-Math.PI / 2) });
    B.quad([-.075, y, .02], [.075, y, .02], [.075, y, -h + .007], [-.075, y, -h + .007], pl(s > 0 ? 'tape' : 'tapeb', { ink: .0018 })); B.box(-.04, .04, t, t + .0012, -.013, .012, { c: 0x2e312b, ink: .0016 }); B.box(-.013, .013, t, t + .0018, -.008, .007, { c: 0x6d4a34, ink: .0014 });
    for (const x of [-.026, .026]) { const g = new T.CylinderGeometry(.0095, .0095, .0024, 10); g.translate(x, t + .001, 0); B.add(g, { c: 0xe0d0aa, ink: .0012 }); }
    for (const x of [-.034, -.012, .012, .034]) { const g = new T.CylinderGeometry(.0035, .0035, .001, 6); g.translate(x, t + .0044, .041); B.add(g, { c: C.black, ink: 0 }); } for (const x of [-w + .006, w - .006]) for (const z of [-h + .008, h - .007]) { const g = new T.CylinderGeometry(.003, .003, .0012, 6); g.translate(x, t, z); B.add(g, { c: 0xb5ad92, ink: 0 }); } B.pop(); }
  // tape that came out once and never went back in
  { const c = new T.CatmullRomCurve3([[-.03, 0, h - .004], [-.05, -.007, h + .016], [-.03, -.01, h + .036], [.0, -.01, h + .026], [.012, -.01, h + .01], [-.006, -.01, h + .012], [.004, -.0095, h + .034], [.04, -.01, h + .034], [.052, -.01, h + .014], [.03, 0, h - .004]].map(p => new T.Vector3(...p))); B.path(c.getPoints(36).map(p => p.toArray()), .0028, 0x6e4230, .0002); }
  for (const [n, x] of [['reelL', -.026], ['reelR', .026]]) { const r = P.part(n, { at: [x, 0, 0], parent: 'case', mat: 'plastic', hp: 1 }); for (let i = 0; i < 3; i++) { r.push(0, 0, 0, i * 2.094); r.box(-.0015, .0015, -t - .003, t + .003, .002, .0085, { c: 0x2a2c25, ink: 0 }); r.pop(); } }
  P.spot('take', [0, .02, 0]); P.spot('page', [0, .2, 0]); let turn = 0, v = 0;
  return { acts: { read: { time: .6, move(k, p) { rise(p.case, k, .2); p.case.position.y += .012; } }, turn: { time: .5, move() {} }, play: { time: .4, move() {} } },
    step(dt, t, p, st) { v += (st.play.to - v) * (1 - Math.exp(-4 * dt)); turn += v * dt * 2.6; p.reelL.rotation.y = turn; p.reelR.rotation.y = turn * 1.25; const r = Math.PI * over(st.turn.k, 1.3); p.case.rotation.z = st.read.k > 0 ? 0 : r; p.case.rotation.y = 0; if (st.read.k > 0) { p.case.rotation.order = 'YXZ'; p.case.rotation.y = r; p.case.rotation.x = Math.PI / 2 * over(st.read.k, 1.1) * 1; p.case.rotation.z = 0; } } };
}
