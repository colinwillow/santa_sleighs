// More to read and to be uneasy about: the naughty list, the advent calendar, a child's drawing, a walkie-talkie.
// Sounds needed (recorded ones, none are made here): paper unrolling, cardboard creak and a small knock from inside, radio click and static, a slow carol sung far away, heard through a tiny speaker.
import * as T from 'three';
import { page, pl } from './paper.js'; import { rnd } from '../../pieces/corner/build.js';
import { C, rod, post, disc, ball, ring, bolts, at, over, out3, hump, once } from '../weapons/bits.js';
const paper = 0xe2d1a6, X = Math.PI / 2;
// a long sheet on a stick. On the ground it is rolled up, with one end loose; held up it rolls down
export function list(P) {
  const W = .19, H = .5, n = 6, S = P.part('stick', { at: [0, .034, 0], mat: 'wood', hp: 2 }); { const g = new T.CylinderGeometry(.013, .013, W * 2 + .09, 8); g.rotateZ(X); S.add(g, { c: C.wood, t: 'wood', hull: 1, ink: 0 }); } for (const s of [-1, 1]) { ball(S, s * (W + .055), 0, 0, .021, { c: 0xa8402f }, 8, 6); }
  for (let i = 0; i < n; i++) { const p = P.part('s' + i, { parent: 'stick', mat: 'cloth', hp: 1 }), h = H / n; p.quad([-W, -h, .0008], [W, -h, .0008], [W, 0, .0008], [-W, 0, .0008], pl('list', { uv: [0, 1 - (i + 1) / n, 1, 1 - i / n] })); p.quad([W, -h, -.0008], [-W, -h, -.0008], [-W, 0, -.0008], [W, 0, -.0008], { c: paper, ink: 0 }); for (const s of [-1, 1]) p.seg([s * W, -h, 0], [s * W, 0, 0], .0024); }
  const L = P.part('roll', { parent: 'stick', mat: 'cloth', hp: 1 }); { const g = new T.CylinderGeometry(1, 1, W * 2, 10, 1, true); g.rotateZ(X); L.add(g, { c: 0xd2c092, t: 'none', hull: 0, ink: 0 }); for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.283 * 2.6, r = .2 + .8 * i / 26; q.push([s * W, Math.cos(a) * r, Math.sin(a) * r]); } const f = new T.CircleGeometry(1, 10); f.rotateY(s * X); f.translate(s * W, 0, 0); L.add(f, { c: 0xe2d1a6, ink: 0 }); L.path(q.map(([x, y, z]) => [x + s * .001, y, z]), .0024, undefined, 0); } for (const s of [-1, 1]) L.path(Array.from({ length: 11 }, (_, i) => [s * W, Math.cos(i / 10 * 6.283), Math.sin(i / 10 * 6.283)]), .003, undefined, 0); }
  // the red ribbon that held it, and the loose end on the ground
  const E = P.part('end', { mat: 'cloth', hp: 1 }); { const pts = [[.0, .002], [.05, .004], [.1, .012], [.15, .004], [.185, .022]]; for (let i = 0; i < 4; i++) { const [a, y] = pts[i], [b, z] = pts[i + 1]; E.quad([-W, z, b], [W, z, b], [W, y, a], [-W, y, a], pl('list', { uv: [0, .27 - i * .09, 1, .36 - i * .09] })); for (const s of [-1, 1]) E.seg([s * W, y, a], [s * W, z, b], .0022); } E.seg([-W, .022, .185], [W, .022, .185], .0024); }
  P.spot('take', [0, .06, 0]); P.spot('page', [0, .36, 0]);
  return { acts: { read: { time: 1.4, move(k, p) { const u = over(at(k, 0, .35), 1.2), o = out3(at(k, .3, .95)), len = H * o, h = H / n; p.stick.position.y = .034 + .576 * u; p.stick.rotation.z = -.3 * hump(k, .02, .2, .25, .5); p.end.visible = k < .06; p.end.scale.setScalar(1 - at(k, 0, .06) + .001);
      for (let i = 0; i < n; i++) { const e = Math.max(0, Math.min(1, (len - i * h) / h)), s = p['s' + i]; s.visible = e > .001; s.position.y = -i * h - .012; s.scale.y = Math.max(.001, e); } const r = .033 - .013 * o; p.roll.scale.set(1, r, r); p.roll.position.set(0, -len - (k > 0 ? .012 : 0), k > 0 ? -r * .9 * at(k, 0, .3) : 0); p.roll.rotation.x = len / .024; } } },
    step(dt, t, p, st) { if (st.read.k === 1) { p.stick.rotation.z = Math.sin(t * .9) * .012; p.roll.position.z = -.011 + Math.sin(t * 1.6) * .004; } } };
}

// 24 doors. One is open, from the inside
export const DOOR = [22 + 4 * 59, 88 + 58, 54, 52];
export function calendar(P) {
  const w = .22, h = w * 272 / 512, d = .016, B = P.part('box', { at: [0, .004, 0], rot: [-X, 0, 0], mat: 'cloth', hp: 2 }), px = (x, y) => [-w + x / 512 * w * 2, h - y / 272 * h * 2], [x0, y0] = px(DOOR[0], DOOR[1] + DOOR[3]), [x1, y1] = px(DOOR[0] + DOOR[2], DOOR[1]), z = d * 2;
  const q = (a, b, c, e) => B.quad([a, c, z], [b, c, z], [b, e, z], [a, e, z], pl('calendar', { uv: [(a + w) / w / 2, (c + h) / h / 2, (b + w) / w / 2, (e + h) / h / 2] })); q(-w, w, -h, y0); q(-w, w, y1, h); q(-w, x0, y0, y1); q(x1, w, y0, y1);
  const card = { c: 0xb8a272, ink: 0 }; B.quad([w, -h, 0], [-w, -h, 0], [-w, h, 0], [w, h, 0], { ...card, c: 0x9c8860 }); for (const [a, b] of [[[-w, -h], [w, -h]], [[w, -h], [w, h]], [[w, h], [-w, h]], [[-w, h], [-w, -h]]]) { B.quad([...a, 0], [...b, 0], [...b, z], [...a, z], card); B.seg([...a, z], [...b, z], .003); B.seg([...a, 0], [...b, 0], .003); B.seg([...a, 0], [...a, z], .003); }
  // the hole: deeper than the box is thick would allow, and somebody looks out of it
  B.quad([x0, y0, .003], [x1, y0, .003], [x1, y1, .003], [x0, y1, .003], { c: 0x0b0c09, ink: 0 }); for (const [a, b] of [[[x0, y0], [x0, y1]], [[x1, y1], [x1, y0]], [[x0, y1], [x1, y1]], [[x1, y0], [x0, y0]]]) B.quad([...a, .003], [...a, z], [...b, z], [...b, .003], { c: 0x4a3c26, ink: 0 }); B.path([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]].map(([a, b, c]) => [a, b, c + .0004]), .0024);
  const E = P.part('eyes', { at: [(x0 + x1) / 2, (y0 + y1) / 2 + .003, .006], parent: 'box', mat: 'none', hp: 0 }); for (const s of [-1, 1]) { disc(E, s * .0078, 0, 0, .0052, { c: 0xf0d58a, e: 1 }, 9); disc(E, s * .0078, 0, .0004, .0019, { c: 0x14150f }, 6); }
  const D = P.part('door', { at: [x0, (y0 + y1) / 2, z + .001], parent: 'box', mat: 'cloth', hp: 1 }), dw = x1 - x0 - .002, dh = (y1 - y0) / 2 - .001; const rim = [[0, -dh], [dw * .8, -dh], [dw, -dh * .5], [dw * .93, 0], [dw, dh * .4], [dw * .9, dh], [0, dh]]; D.poly(rim.map(([a, b]) => [a, b, .0008]), { c: 0xa8402f, ink: .0024 }); D.poly([...rim].reverse().map(([a, b]) => [a, b, -.0008]), { c: 0xcdb98a, ink: 0 }); for (const [side, a] of [[1, 0xecdfbd]]) { const g = m => m.map(([u, v]) => [dw * u, dh * v, .0014 * side]); D.path(g([[.16, .3], [.26, .5], [.4, .4], [.4, .15], [.16, -.5], [.44, -.5]]), .0026, a, 0); D.path(g([[.74, -.5], [.74, .5], [.54, -.15], [.84, -.15]]), .0026, a, 0); }
  // crumbs of card on the ground, on the outside
  const R = rnd(4), K = P.part('bits', { mat: 'none', hp: 0 }); for (let i = 0; i < 4; i++) { const a = w * (.2 + R() * .5), b = h + .02 + R() * .05, r = .005 + R() * .006; K.poly([[a, .003, b], [a + r, .004, b + r], [a + r * 1.8, .003, b - r * .3]], { c: i % 2 ? 0xa8402f : 0xcdb98a, ink: .0016 }); }
  P.spot('take', [0, .03, 0]); P.spot('page', [0, .28, 0]); let look = 0, blink = 2, bl = 0;
  return { acts: { read: { time: .8, move(k, p) { const e = over(k, 1.1); p.box.position.y = .004 + .276 * e; p.box.position.z = -.016 * e; p.box.rotation.x = -X * (1 - e); p.bits.visible = true; } }, open: { time: .7, move() {} }, knock: { time: .6, move() {} } },
    step(dt, t, p, st) { once(st, 'knock'); const n = st.knock.k, b = hump(n, 0, .08, .1, .2) + hump(n, .3, .38, .4, .5); p.door.rotation.y = -1.95 - .6 * over(st.open.k, 1.6) + Math.sin(t * 1.3) * .03 - .3 * b; p.box.rotation.z = st.read.k > 0 ? .02 * b : 0;
      blink -= dt; if (blink < 0) { blink = 2 + (t * 7.3 % 3); bl = 1; } bl = Math.max(0, bl - dt * 6); p.eyes.scale.y = Math.max(.05, 1 - Math.sin(Math.PI * bl)) * (1 + .15 * st.open.k); p.eyes.scale.x = 1; look += (Math.sin(t * .6) * .006 - look) * (1 - Math.exp(-5 * dt)); p.eyes.position.x = (x0 + x1) / 2 + look; } };
}

export function drawing(P) {
  const S = P.part('sheet', { at: [0, .003, 0], rot: [-X, 0, 0], mat: 'cloth', hp: 1 }), w = .19, h = .095, nx = 8, ny = 3, R = rnd(6);
  // folded twice, once by her and once by whoever carried it; the corner by the new house is chewed
  const z = (i, j) => .004 + .012 * Math.abs(((i / nx * 2) % 1) - .5) * (i % 2 ? 1 : .8) + (j === 0 && i > 6 ? .014 : 0), at3 = (i, j) => [-w + i / nx * w * 2, -h + j / ny * h * 2 + (j === ny && i === 5 ? -.006 : 0), z(i, j)];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const [a, b, c, d] = [at3(i, j), at3(i + 1, j), at3(i + 1, j + 1), at3(i, j + 1)]; S.quad(a, b, c, d, pl('drawing', { uv: [i / nx, j / ny, (i + 1) / nx, (j + 1) / ny] })); const l = p => [p[0], p[1], p[2] - .0012]; S.quad(l(a), l(d), l(c), l(b), { c: paper, ink: 0 }); } for (const j of [0, ny]) for (let i = 0; i < nx; i++) S.seg(at3(i, j), at3(i + 1, j), .0024); for (const i of [0, nx]) for (let j = 0; j < ny; j++) S.seg(at3(i, j), at3(i, j + 1), .0024);
  // held by the crayon she drew the last house with
  const K = P.part('crayon', { at: [.12, .02, .06], rot: [0, .5, 0], mat: 'wood', hp: 1 }); { const g = new T.CylinderGeometry(.009, .009, .062, 8); g.rotateZ(X); K.add(g, { c: 0x34312b, hull: 1, ink: 0 }); const q = new T.CylinderGeometry(.0096, .0096, .036, 8, 1, true); q.rotateZ(X); K.add(q, { c: 0xcdb98a, t: 'cloth', ink: 0 }); const e = new T.CylinderGeometry(.0085, .0028, .016, 8); e.rotateZ(X); e.translate(-.039, 0, 0); K.add(e, { c: 0x26241f, hull: 1, ink: 0 }); K.seg([-.018, .0098, 0], [.018, .0098, 0], .0016, 0x34312b, 0); }
  P.spot('take', [0, .02, 0]); P.spot('page', [0, .24, 0]);
  return { acts: { read: { time: .7, move(k, p) { const e = over(k, 1.2), f = at(k, 0, .35); p.sheet.position.y = .003 + .237 * e; p.sheet.rotation.x = -X * (1 - e); p.sheet.scale.x = 1 - .12 * hump(k, .1, .3, .4, .8); p.crayon.position.set(.12 + .05 * f, .02 - .011 * f, .06 + .03 * f); p.crayon.rotation.x = 7 * f; } } },
    step(dt, t, p, st) { if (st.read.k === 1) p.sheet.rotation.z = Math.sin(t * 1.4) * .012; } };
}

// lies on its back. `play` = something comes through: the lamp breathes with it and the thing creeps a little; `talk` = the button is held
export function walkie(P) {
  const B = P.part('body', { at: [0, .034, 0], rot: [-X, 0, 0], mat: 'plastic', hp: 6 }), w = .062, h = .115, d = .03, green = { c: 0x5a6d58, t: 'metal', ink: .003 }, dark = { c: 0x2b2d26, ink: .0024 };
  B.rbox(-w, w, -h, h, -d, d, .012, green); B.rbox(-w - .004, w + .004, -h - .003, -h + .03, -d - .003, d + .003, .012, { c: 0x34372e, t: 'cloth', ink: .003 }); B.rbox(-w - .003, w + .003, h - .026, h + .002, -d - .002, d + .002, .01, { c: 0x3b3f34, ink: .003 });
  // speaker behind slots, with one slot bent open
  B.rbox(-w + .01, w - .01, -.005, h - .034, d - .004, d + .004, .008, { c: 0xb8a878, t: 'metal', ink: .0024 }); for (let i = 0; i < 5; i++) { const y = .008 + i * .0135; B.box(-w + .018, w - .018 - (i === 3 ? .02 : 0), y, y + .0062, d + .0035, d + .0052, { c: 0x17180f, ink: 0 }); }
  // strip of tape with a warning, in pen
  B.quad([-w + .006, -.072, d + .001], [w - .006, -.066, d + .001], [w - .006, -.018, d + .001], [-w + .006, -.024, d + .001], pl('channel', { ink: .0016 }));
  // knobs on top, aerial with a bend and a sprig of holly somebody tied on
  post(B, -.034, .0, h, h + .022, .013, { c: 0x2b2d26 }, 9); post(B, -.004, .0, h, h + .015, .01, { c: 0xa8402f }, 8); const A = P.part('aerial', { at: [.04, h, 0], parent: 'body', mat: 'metal', hp: 2 }); post(A, 0, 0, 0, .03, .0105, dark, 8); A.pipe([[0, .025, 0], [0, .1, 0], [.006, .15, .004], [.022, .2, .01]], .0045, { c: 0xb5ae94, t: 'metal' }, 6); ball(A, .022, .202, .01, .008, { c: 0xa8402f }, 7, 5);
  for (const [a, x] of [[.5, .02], [2.5, -.02]]) { A.push(0, .045, .008, 0, 0, a); const l = [[0, 0], [.012, .01], [.018, .004], [.028, .009], [.04, 0], [.028, -.009], [.018, -.004], [.012, -.01]].map(([u, v]) => [u, v, .002]); A.poly(l, { c: 0x47703f, ink: .0018 }); A.poly([...l].reverse().map(([u, v]) => [u, v, .0005]), { c: 0x2f4d2c, ink: 0 }); A.pop(); } for (const [x, y] of [[-.004, .049], [.006, .046], [.001, .04]]) ball(A, x, y, .014, .0058, { c: 0xc0392b, gloss: 1, hull: 0 }, 6, 4);
  const K = P.part('button', { at: [-w, .03, 0], parent: 'body', mat: 'plastic', hp: 1 }); K.rbox(-.009, .003, -.026, .026, -.014, .014, .004, { c: 0xa8402f, ink: .0024 }); const L = P.part('lamp', { at: [.044, h - .012, d + .002], parent: 'body', mat: 'glass', hp: 1 }); ball(L, 0, 0, 0, .007, { c: 0xff6a3c, e: 1, hull: 0 }, 7, 5); ring(B, .044, h - .012, d + .002, .0085, .0022, { c: C.brass, hull: 0 }, 9, 4); bolts(B, [[-w + .008, -h + .04, d], [w - .008, -h + .04, d]], .004); P.light([.044, .07, -.1], .35, [1.2, .4, .2]);
  // wrist cord
  { const c = new T.CatmullRomCurve3([[w, -h + .02, 0], [w + .03, -h + .0, -.02], [w + .045, -h - .045, -.029], [w + .005, -h - .06, -.029], [w - .012, -h - .03, -.029], [w - .004, -h + .006, -.02]].map(p => new T.Vector3(...p))); B.path(c.getPoints(18).map(p => p.toArray()), .005, 0x2a2c25, 0); }
  P.box(-w, w, 0, .07, -h, h); P.spot('take', [0, .05, 0]); P.spot('page', [0, .24, 0]); let v = 0, walk = 0;
  return { acts: { read: { time: .6, move(k, p) { const e = over(k, 1.2); p.body.position.y = .034 + .19 * e; p.body.rotation.x = -X * (1 - e); } }, play: { time: .3, move() {} }, talk: { time: .15, move() {} } },
    step(dt, t, p, st, L) { v += (st.play.to - v) * (1 - Math.exp(-6 * dt)); const a = v * (.5 + .5 * Math.sin(t * 1.9)) * (.8 + .2 * Math.sin(t * 7.1)), tk = st.talk.k; p.button.position.x = -.062 + .005 * tk; p.lamp.scale.setScalar(.75 + .7 * Math.max(a, tk * .6)); walk += v * dt * .12 * (1 - st.read.k); p.body.rotation.y = 0; p.body.rotation.z = Math.sin(t * 31) * .006 * a + .5 * Math.sin(walk); p.aerial.rotation.z = Math.sin(t * 23) * .02 * a; if (L?.[0]) L[0].k = Math.max(a, tk * .6) * (1 - st.read.k); } };
}
