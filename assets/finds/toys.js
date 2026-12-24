// Small things to turn over in the hand. `read` as in paper.js.
// Sounds needed: glass globe slosh, three wrong music-box notes; clockwork whirr, tiny wheels on wood; keys jingle.
import * as T from 'three';
import { pl, page } from './paper.js';
import { rnd } from '../../pieces/corner/build.js';
import { C, rod, post, disc, ring, ball, lathe, strap, key, bolts, at, over, out3, in2, hump, once, c01 } from '../weapons/bits.js';
const X = Math.PI / 2;

// SNOW GLOBE. The glass is only an outline and its shine, so nothing see-through has to be drawn. Shake it: the snow flies up, sinks slowly, and while it is thick the lamp in the house goes out.
export function globe(P, o = {}) {
  const R = .1, Y = .165, B = P.part('base', { mat: 'glass', hp: 3 });
  lathe(B, [[0, 0], [.104, .003], [.104, .013], [.097, .018], [.084, .066], [.088, .078], [.072, .085]], { c: o.green ? 0x5c8a62 : 0xb84634, t: 'metal', gloss: .3 }, 16);
  { const g = new T.CylinderGeometry(.0925, .099, .026, 7, 1, true, -.72, 1.44); g.translate(0, .036, 0); B.add(g, pl('globe')); } B.quad([-.06, -.0006, -.026], [.06, -.0006, -.026], [.06, -.0006, .026], [-.06, -.0006, .026], pl('under'));
  { const g = new T.SphereGeometry(R, 20, 11); g.translate(0, Y, 0); const p = g.toNonIndexed().attributes; for (let i = 0; i < p.position.count; i++) { B.hull.p.push(p.position.getX(i), p.position.getY(i), p.position.getZ(i)); B.hull.n.push(p.normal.getX(i) * 127 | 0, p.normal.getY(i) * 127 | 0, p.normal.getZ(i) * 127 | 0, 0); } }
  // shine: two bent slivers on the skin
  const sliver = (a0, a1, e0, e1, w) => { const n = 6, q = (u, k) => { const a = a0 + (a1 - a0) * u, e = e0 + (e1 - e0) * u + k * w * Math.sin(u * Math.PI); return [Math.sin(a) * Math.cos(e) * R * 1.005, Y + Math.sin(e) * R * 1.005, Math.cos(a) * Math.cos(e) * R * 1.005]; }; for (let i = 0; i < n; i++) B.quad(q(i / n, -1), q((i + 1) / n, -1), q((i + 1) / n, 1), q(i / n, 1), { c: 0xe8f0dc, e: .9, ink: 0 }); }; sliver(-1.15, -.5, .35, .95, .09); sliver(.75, 1.2, -.15, .2, .04); sliver(2.0, 2.7, .3, .9, .08);
  // the place inside
  { const g = new T.SphereGeometry(.0815, 16, 4, 0, 6.2832, 0, X); g.scale(1, .16, 1); g.translate(0, .101, 0); B.add(g, { c: 0xe0d6b8, snow: 1, ink: 0 }); }
  B.push(-.004, -.022, .012, 0, 0, 0, 1.22);
  const w = { c: 0xb0a588, t: 'siding', ink: .0016 }; B.box(-.045, .005, .105, .142, -.02, .016, w); B.prism([[-.052, .139], [.012, .139], [-.02, .172]], -.026, .022, { c: 0xdad0b2, ink: .0016 }); B.box(-.004, .006, .15, .18, -.012, -.002, { c: 0xa04a38, ink: .0014 });
  for (const [x, z, c, h] of [[.042, -.012, .022, .07], [.03, .03, .014, .038]]) for (let i = 0; i < 3; i++) { const g = new T.ConeGeometry(c * (1 - i * .25), h * .5, 7); g.translate(x, .115 + h * (.25 + i * .27), z); B.add(g, { c: i === 2 ? 0xd8d2b4 : 0x3f6b48, ink: 0 }); }
  // somebody stands behind the tree
  B.box(.044, .0485, .112, .133, -.043, -.039, { c: 0x1c211c, ink: 0 }); ball(B, .0463, .136, -.041, .0038, { c: 0x1c211c, hull: 0 }, 6, 4);
  B.pop();
  // the water: a teal bowl behind everything, turned to whoever looks
  const W = P.part('water', { at: [0, Y, 0], parent: 'base', mat: 'glass', hp: 0 }); { const g = new T.SphereGeometry(R * .985, 22, 3, 0, 6.2832, 0, X); g.rotateX(-X); W.add(g, { c: 0x5b8f86, e: 1, ink: 0, free: 1 }); for (const [x, y, r] of [[-.03, .052, .036], [.038, .03, .026], [-.052, .012, .02]]) { const h = new T.CircleGeometry(r, 9); h.scale(1, .42, 1); h.translate(x, y, .006 - Math.sqrt(R * R * .94 - x * x - y * y) * .93); W.add(h, { c: 0x7aa89c, e: 1, ink: 0, free: 1 }); } }
  const eye = new T.Vector3(), mid = new T.Vector3(), face = function (r, sc, cam) { mid.setFromMatrixPosition(this.parent.matrixWorld); eye.setFromMatrixPosition(cam.matrixWorld); const k = this.parent.matrixWorld.getMaxScaleOnAxis(); this.matrixWorld.lookAt(eye, mid, cam.up); eye.sub(mid).normalize(); this.matrixWorld.scale(eye.clone().set(k, k, k)).setPosition(mid); };
  const L = P.part('lamp', { parent: 'base', mat: 'glass', hp: 1 }); for (const x of [-.036, -.014]) { L.box(x * 1.22 - .004, x * 1.22 + .0106, .117, .1366, .0315, .0332, { c: 0xffc04a, e: 1, ink: .0012 }); }
  // two swarms of flakes that turn against each other
  for (const [n, sd] of [['snowA', 3], ['snowB', 8]]) { const F = P.part(n, { at: [0, Y, 0], parent: 'base', mat: 'snow', hp: 0 }), r = rnd(sd); for (let i = 0; i < 38; i++) { const a = r() * 6.28, e = Math.asin(r() * 1.7 - .75), q = R * (.45 + r() * .46), s = .0018 + r() * .002, g = new T.TetrahedronGeometry(s * 1.15, 0); g.translate(Math.cos(a) * Math.cos(e) * q, Math.sin(e) * q, Math.sin(a) * Math.cos(e) * q); F.add(g, { c: 0xf4eeda, e: .5, ink: 0 }); } }
  P.round(0, 0, .1, 0, .27); P.spot('take', [0, .17, 0]); P.spot('page', [0, .25, 0]);
  let s = 0, a = 0, vy = 0;
  return { acts: { shake: { time: 1.1, move() {} }, read: { time: .7, move() {} } },
    step(dt, t, p, st) { const wm = p.water.children[0]; if (wm && !wm.userData.face) { wm.userData.face = 1; wm.onBeforeRender = face; wm.frustumCulled = false; } const k = st.shake.k; once(st, 'shake'); if (k > 0) s = Math.min(1, s + dt * 2.2); else s *= Math.exp(-.22 * dt); if (s < .004) s = 0; const h = hump(k, 0, .12, .8, 1), r = over(st.read.k, 1.1); p.base.position.set(Math.sin(k * 44) * .035 * h, .09 * h + .2 * r, 0); p.base.rotation.z = Math.sin(k * 44 + .6) * .3 * h; p.base.rotation.x = -X * r;
      a += dt * (.12 + s * 5); p.snowA.rotation.set(s * Math.sin(a * .7) * .9, a, 0); p.snowB.rotation.set(0, -a * .8, s * Math.cos(a * .6) * .9); const low = 1 - c01(s * 2.2), f = .5 + .5 * (1 - low); for (const n of ['snowA', 'snowB']) { p[n].scale.set(.86, f * .95, .86); p[n].position.y = Y - .032 * low; } p.lamp.visible = !(s > .45 || (s > .3 && Math.sin(t * 40) > 0)); } };
}

// WIND-UP MOUSE: tin, one ear bent, key in the back. `run`: rattles forward in a wobbly line, stops, turns its head back. On its belly: how often to wind it.
export function mouse(P) {
  const B = P.part('body', { mat: 'metal', hp: 3 }), skin = { c: 0xd6c39a, t: 'metal' };
  { const pts = [[0, -.085], [.03, -.078], [.048, -.05], [.051, -.01], [.043, .034], [.028, .064], [.006, .096]], fine = new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(9).map(p => new T.Vector2(Math.max(0, p.x), p.y)), g = new T.LatheGeometry(fine, 14); g.rotateX(X); const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < -.02) q.setY(i, -.02); g.translate(0, .034, 0); g.computeVertexNormals(); B.add(g, { ...skin, hull: 1, ink: 0, gloss: .15 }); }
  B.quad([-.027, .0132, -.046], [.027, .0132, -.046], [.027, .0132, .008], [-.027, .0132, .008], pl('belly')); B.path([[0, .0845, -.03], [0, .083, .0], [0, .072, .04], [0, .056, .07]], .002);
  { const g = new T.LatheGeometry([[.0515, -.05], [.0535, -.03], [.0535, -.012], [.0515, .004]].map(p => new T.Vector2(...p)), 6, 1.2, 1.5); g.rotateX(X); g.translate(0, .034, 0); B.add(g, { c: 0xb04a38, t: 'metal', ink: .0016, ang: 60 }); }
  ball(B, 0, .034, .097, .0095, { c: 0xc06850, gloss: .4 }, 7, 4); for (const s of [-1, 1]) { ball(B, s * .019, .052, .064, .0075, { c: 0x15170f, hull: 0, gloss: .8 }, 7, 4); for (const a of [-.1, .15]) B.seg([s * .008, .032, .088], [s * .045, .032 + a * .1, .1], .0014, undefined, .001);
    B.push(s * .033, .064, .03, s * .75, s > 0 ? -.2 : -.1, s > 0 ? -.3 : .5); const g = new T.CylinderGeometry(.033, .033, .004, 13); g.rotateX(X); g.translate(0, .02, 0); B.add(g, { ...skin, hull: 1, ink: 0 }); disc(B, 0, .02, .0024, .024, { c: 0xa85a45 }, 13); B.pop(); }
  for (const [x, z] of [[-.044, -.04], [.044, -.04], [-.036, .042], [.036, .042]]) { const g = new T.CylinderGeometry(.015, .015, .008, 8); g.rotateZ(X); g.translate(x, .015, z); B.add(g, { c: 0x6a5238, t: 'metal', ink: .0014 }); }
  const K = P.part('key', { at: [0, .078, -.012], rot: [-X, 0, 0], parent: 'body', mat: 'metal', hp: 1 }); key(K, .062);
  const L = P.part('tail', { at: [0, .034, -.08], parent: 'body', mat: 'cloth', hp: 1 }); const c = [[0, 0, 0], [.004, -.012, -.03], [-.006, -.01, -.06], [.004, .008, -.082], [.0, .03, -.088], [-.004, .044, -.076]]; for (let i = 1; i < c.length; i++) L.pipe([c[i - 1], c[i]], .0045 - i * .0005, { c: 0xb06a50, ink: 0 }, 4);
  P.round(0, 0, .08, 0, .13); P.spot('take', [0, .05, 0]); P.spot('page', [0, .2, 0]);
  let run = 0, a = 0;
  return { acts: { run: { time: 2.6, move() {} }, read: { time: .6, move() {} } },
    step(dt, t, p, st) { const k = st.run.k; once(st, 'run'); const r = over(st.read.k, 1.1), v = hump(k, .12, .2, .7, .9); run = k; a += dt * v * 14; p.key.rotation.order = 'XYZ'; p.key.rotation.z = k < .12 ? k * 40 : a * -.8; const go = out3(at(k, .1, .75)) - at(k, .9, 1) * 1; p.body.position.set(Math.sin(k * 14) * .02 * v, .0 + Math.abs(Math.sin(t * 38)) * .003 * v + .18 * r, .32 * Math.max(0, go)); p.body.rotation.set(-X * r, Math.cos(k * 14) * .22 * v + .5 * hump(k, .76, .8, .88, .95), Math.sin(t * 41) * .04 * v); p.tail.rotation.y = Math.sin(t * (2 + 30 * v)) * (.12 + .3 * v); } };
}

// KEYS: a ring, two old keys, one that fits nothing, and a red tag. `shake`: they swing and jingle.
export function keys(P) {
  const B = P.part('ring', { mat: 'metal', hp: 5 }); { const g = new T.TorusGeometry(.032, .0036, 4, 14); g.rotateX(X); g.translate(0, .008, -.045); B.add(g, { c: 0x9a9070, t: 'metal', hull: 1, ink: 0, gloss: 1 }); }
  const one = (n, ry, x, c, y, f) => { const K = P.part(n, { at: [x, y, -.016], rot: [0, ry, 0], parent: 'ring', mat: 'metal', hp: 2 }), o = { c, t: 'metal', ink: .0018 }; f(K, o); return K; };
  const bar = (K, o, z0, z1, r) => { const g = new T.CylinderGeometry(r, r, z1 - z0, 7); g.rotateX(X); g.translate(0, 0, (z0 + z1) / 2); K.add(g, { ...o, hull: 1, ink: 0 }); };
  one('keyA', -.42, -.008, 0xb5843c, .009, (K, o) => { const g = new T.TorusGeometry(.0145, .0045, 4, 9); g.rotateX(X); g.translate(0, 0, .012); K.add(g, { ...o, hull: 1, ink: 0 }); bar(K, o, .026, .115, .0045); bar(K, o, .028, .036, .0068); K.box(.002, .024, -.003, .003, .09, .097, o); K.box(.002, .02, -.003, .003, .102, .112, o); K.box(.018, .024, -.003, .003, .09, .104, o); });
  one('keyB', .05, .001, 0x8a7a58, .016, (K, o) => { const g = new T.TorusGeometry(.0115, .004, 4, 6); g.rotateX(X); g.translate(0, 0, .01); K.add(g, { ...o, hull: 1, ink: 0 }); bar(K, o, .02, .088, .004); K.box(.002, .017, -.0025, .0025, .068, .074, o); K.box(.002, .017, -.0025, .0025, .08, .086, o); });
  one('keyC', .5, .01, 0xc09a4c, .022, (K, o) => { const hole = [[0, -.006], [.013, -.004], [.018, .008], [.014, .024], [.006, .03], [.006, .1], [0, .108], [-.006, .1], [-.0045, .092], [-.008, .086], [-.0045, .08], [-.0045, .07], [-.009, .064], [-.0045, .058], [-.0045, .05], [-.008, .044], [-.006, .03], [-.014, .024], [-.018, .008], [-.013, -.004]]; K.prism(hole.map(([x, z]) => [x, -z]), -.0016, .0016, { ...o, shape: g => g.rotateX(-X) }); disc(K, 0, 0, 0, .001, { c: 0 }, 3); const h = new T.CylinderGeometry(.005, .005, .0036, 7); h.translate(0, 0, .004); K.add(h, { c: 0x26332b, ink: 0 }); });
  const G = P.part('tag', { at: [.026, .012, -.024], rot: [0, 1.15, 0], parent: 'ring', mat: 'plastic', hp: 1 }), sh = [[-.012, 0], [.012, 0], [.026, .016], [.026, .082], [.018, .09], [-.018, .09], [-.026, .082], [-.026, .016]]; G.prism(sh.map(([x, z]) => [x, -z]), -.002, .002, { c: 0xa8402f, ink: .0018, shape: g => g.rotateX(-X) }); G.quad([-.024, .0024, .086], [.024, .0024, .086], [.024, .0024, .014], [-.024, .0024, .014], pl('tag', { uv: [.02, .02, .98, .98] })); { const h = new T.CylinderGeometry(.0042, .0042, .0056, 7); h.translate(0, 0, .008); G.add(h, { c: 0x26332b, ink: 0 }); }
  P.spot('take', [0, .02, .02]); P.spot('page', [0, .16, 0]); let s = 0, sv = 0;
  return { acts: { shake: { time: .8, move() {} }, read: { time: .6, move() {} } },
    // up they hang from the ring; the tag comes to the front
    step(dt, t, p, st) { const r = over(st.read.k, 1.1), k = st.shake.k; once(st, 'shake'); const h = hump(k, 0, .1, .7, 1); sv += (Math.cos(k * 34) * 60 * h - s * 90 - sv * 5) * Math.min(dt, .03); s += sv * Math.min(dt, .03); p.ring.position.set(Math.sin(k * 34) * .012 * h, .17 * r + .07 * h, 0); p.ring.rotation.x = X * r + 1.2 * h * (1 - r); const e = 1 - r * .75; p.keyA.rotation.y = -.42 * e - .5 * r + s * .5; p.keyB.rotation.y = .05 - .32 * r - s * .4; p.keyC.rotation.y = .5 * e + .5 * r + s * .7; p.tag.rotation.y = 1.15 * (1 - r) - s; p.tag.position.set(.026 - .02 * r, .012 + .024 * r, -.024 + .008 * r); } };
}

// THE PHOTO: a frame that has fallen often. `read` holds it up, `turn` shows the back: somebody wrote on it.
export function photo(P) {
  const B = P.part('frame', { at: [0, 0, 0], rot: [-.24, 0, 0], mat: 'wood', hp: 4 }), w = .15, h = .118, f = .02, G = { c: 0xbd8f42, t: 'wood', ink: .0026 }, y0 = h + .002;
  B.push(0, y0, 0); for (const s of [-1, 1]) { B.prism([[-w, s * h], [w, s * h], [w - f, s * (h - f)], [-w + f, s * (h - f)]], -.008, .01, G); B.prism([[s * w, -h], [s * w, h], [s * (w - f), h - f], [s * (w - f), -h + f]], -.008, .01, G); }
  B.quad([-w + f, -h + f, .002], [w - f, -h + f, .002], [w - f, h - f, .002], [-w + f, h - f, .002], pl('photo')); B.box(-w + .008, w - .008, -h + .008, h - .008, -.0095, -.004, { c: 0x8a7048, t: 'cloth', ink: .002 }); B.quad([w - .03, -h + .03, -.0098], [-w + .03, -h + .03, -.0098], [-w + .03, h - .03, -.0098], [w - .03, h - .03, -.0098], pl('back', { ink: .0018 }));
  // cracked glass: a star in the corner, just lines
  for (const [a, l] of [[2.7, .035], [3.5, .06], [4.4, .035]]) B.seg([w - .045, h - .04, .0035], [w - .045 + Math.cos(a) * l, h - .04 + Math.sin(a) * l, .0035], .001, 0xc9cdb4, .002); B.pop();
  const S = P.part('stand', { at: [0, y0 + .05, -.0098], parent: 'frame', mat: 'wood', hp: 1 }); S.prism([[-.018, 0], [.018, 0], [.034, -.155], [-.034, -.155]], -.003, 0, { c: 0x6f5838, t: 'cloth', ink: .002 });
  P.box(-w, w, 0, .24, -.1, .02); P.spot('take', [0, .12, 0]); P.spot('page', [0, .3, 0]);
  return { acts: { read: { time: .6, move() {} }, turn: { time: .6, move() {} }, fall: { time: .5, move() {} } },
    step(dt, t, p, st) { const r = over(st.read.k, 1.1), u = over(st.turn.k, 1.2), d = st.fall.k < .55 ? in2(st.fall.k / .55) : 1 - .06 * Math.sin((st.fall.k - .55) / .45 * Math.PI); p.frame.rotation.set(-.24 * (1 - r) * (1 - d) + 1.571 * d * (1 - r), Math.PI * u, 0); p.frame.position.y = .18 * r + .011 * d * (1 - r); p.stand.rotation.x = .5 * (1 - r) * (1 - d) * (1 - st.turn.k) + 0; p.stand.visible = st.turn.k < .5 || st.read.k < .5; } };
}
