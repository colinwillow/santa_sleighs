// THE BELT GUN: heavy, a long barrel in a coat full of holes, a handle on top to carry it by, two folded legs. Nobody's make. Its one special thing: it is fed out of an old lunch box, by a chain of fat brass rounds that hangs far down beside it, swings, and is swallowed round by round.
//   got.left = rounds left, of got.full: under got.links of them the end of the chain comes out of the box and it gets shorter and shorter   got.shots = raise it by 1 for every round (or the act `fire`)
//   got.heat = 0..1: the coat of the barrel, black to orange (whoever shoots writes it; it changes nothing by itself)   got.cases = false: no cases of its own; they fall out below, spot `eject`
// `reload` 0..1 = REL below: the cover goes up, the rest of the chain is dropped, a new one laid in, cover down, bolt pulled
import * as T from 'three';
import { C, pl, rod, post, ring, ball, disc, bolts, carrygrip, at, over, in2, out3, hump, once } from './bits.js';
export const REL = { up: [.05, .15], off: .2, lay: [.4, .58], down: [.66, .73], pull: [.8, .87], go: [.88, .91] }, BOLT = { time: .08, back: .12 };
const X = Math.PI / 2, UP = .1, Y = .37, side = { shape: g => g.rotateY(X) }, zy = q => q.map(([z, y]) => [-z, y]), G = 9.8, ink = .005;
const steel = { c: 0x465050, t: 'metal' }, plain = { c: 0x868b80, t: 'metal' }, black = { c: 0x343a38, t: 'metal' }, wood = { c: 0x5f321d, t: 'wood' }, dark = { c: 0x3f2315, t: 'wood' }, gold = { c: 0xcf9a44, t: 'metal' }, red = { c: 0xa63a2a, t: 'metal' };
// the box stands out to his right and high, so that box and chain are seen past his back (the producer, Dec 27)
// the chain: N rounds, PITCH apart, from the mouth of the feed (A) down, round under the box and up its outer side to its rim (E). It hangs in the plane x y, every round lies along z
const N = 19, PITCH = .05, A = [-.1, .315, .16], E = [-.455, .615, .16], BOX = { x0: -.425, x1: -.165, y0: .37, y1: .6, z0: .02, z1: .33 };
export function belt(P, opt = {}) {
  const far = !!opt.far, n = far ? 7 : 14, iq = far ? 0 : ink, B = P.part('body', { at: [0, UP, 0], mat: 'metal', hp: 90 });
  // grip and stock: walnut, a steel shoe
  B.prism(zy([[.02, .27], [-.1, .28], [-.128, .235], [-.165, .15], [-.205, .055], [-.2, .02], [-.16, .0], [-.118, .012], [-.09, .09], [-.05, .19], [.02, .235]]), -.045, .045, { ...wood, ink: iq, ...(far ? {} : { bev: .014 }), ...side });
  B.prism(zy([[-.14, .29], [-.14, .44], [-.3, .45], [-.44, .465], [-.44, .235], [-.36, .245], [-.24, .3]]), -.056, .056, { ...wood, ink: iq, ...(far ? {} : { bev: .018 }), ...side });
  B.prism(zy([[-.435, .225], [-.435, .475], [-.47, .48], [-.48, .35], [-.47, .215]]), -.066, .066, { ...plain, ink: iq, ...side });
  // the body: a trough of riveted plate, deeper in front
  B.box(-.08, .08, .245, .425, -.16, .36, { ...steel, ink: iq }); B.box(-.092, .092, .235, .45, .33, .4, { ...plain, ink: iq }); B.box(-.086, .086, .235, .3, -.17, .1, { ...plain, c: 0x6a746f, ink: far ? 0 : .004 });
  if (!far) {
    for (const s of [-1, 1]) bolts(B, [[s * .087, .267, -.14], [s * .087, .267, -.02], [s * .087, .267, .075], [s * .093, .27, .365], [s * .093, .415, .365], [s * .067, .27, -.476], [s * .067, .43, -.476]], .011, gold);
    B.box(.0785, .083, .335, .355, -.12, .08, { c: 0x11130f, ink: 0 });
    B.pipe([[0, .24, .12], [0, .185, .12], [0, .158, .085], [0, .158, .0], [0, .19, -.075]], .0125, steel, 6); const Q = P.part('trigger', { at: [0, .238, .03], parent: 'body', mat: 'metal', hp: 5 }); Q.prism(zy([[-.01, 0], [.012, 0], [.002, -.034], [.014, -.064], [.002, -.066], [-.012, -.034]]), -.012, .012, { ...gold, ink: .003, ...side });
    // the mouth of the feed on his right: a lip with a roller
    B.box(-.12, -.075, .345, .36, .06, .26, { ...plain, ink: .004 }); B.box(-.0835, -.0795, .285, .345, .075, .245, { c: 0x11130f, ink: 0 });
    carrygrip(B, [0, .575, .43], [[.36, .445], [.52, .43]]);
    // two legs, folded back under the barrel, their feet by his left hand's grip
    for (const s of [-1, 1]) { B.pipe([[s * .03, .29, 1.0], [s * .05, .275, .93], [s * .046, .262, .52]], .0125, black, 6); B.box(s * .046 - .018, s * .046 + .018, .245, .262, .5, .55, { ...plain, ink: .003 }); }
    B.box(-.05, .05, .285, .32, .975, 1.02, { ...plain, ink: .004 });
    B.prism(zy([[1.0, .43], [1.05, .43], [1.04, .51], [1.02, .51]]), -.009, .009, { ...plain, ink: .004, ...side }); for (const s of [-1, 1]) B.prism(zy([[-.12, .425], [-.05, .425], [-.07, .49], [-.105, .49]]), s > 0 ? .02 : -.04, s > 0 ? .04 : -.02, { ...plain, ink: .004, ...side });
  }
  // his left hand: a bent iron and a fat wooden knob
  B.push(0, .29, .5, 0, .14); post(B, 0, 0, -.03, .03, .05, steel, far ? 6 : 10); post(B, 0, 0, -.225, -.03, .042, wood, far ? 6 : 10, .038); if (!far) for (const y of [-.075, -.125, -.175]) post(B, 0, 0, y - .006, y + .006, .0425, { ...dark, hull: 0 }, 10); ball(B, 0, -.225, 0, .046, dark, far ? 6 : 9, 5, [1, .6, 1]); B.pop();
  // THE COAT: a tube with four rows of holes; behind them the barrel. A part of its own, its paint is written by the heat
  const J = P.part('coat', { at: [0, Y, 0], parent: 'body', mat: 'metal', hp: 60 }), Z0 = .4, Z1 = 1.0; rod(J, 0, 0, Z0, Z1, .074, steel, n, .068, true);
  if (!far) { const V = P.part('holes', { at: [0, Y, 0], parent: 'body', mat: 'metal', hp: 5 }); for (let i = 0; i < 7; i++) for (const a of [-.35, .45, Math.PI - .45, Math.PI + .35]) { const z = Z0 + .055 + i * .081, r = .0742 - (z - Z0) * .01; V.push(Math.cos(a) * r, Math.sin(a) * r, z, 0, 0, a); V.push(0, 0, 0, X); const g = new T.CircleGeometry(.018, 8); g.scale(1.35, 1, 1); V.add(g, { c: 0x10120f, ink: 0 }); V.pop(); V.pop(); } for (const z of [Z0 + .008, Z1 - .01]) ring(J, 0, 0, z, .07, .011, { ...steel, hull: 0 }, 14, 4); }
  // the flash horn
  rod(B, 0, Y, Z1 - .02, 1.06, .044, black, far ? 6 : 12); rod(B, 0, Y, 1.05, 1.15, .05, plain, far ? 7 : 14, .086, true); { const g = new T.CylinderGeometry(.078, .04, .1, far ? 7 : 14, 1, true); g.rotateX(X); g.scale(-1, 1, 1); g.translate(0, Y, 1.1); B.add(g, { c: 0x2a2c25, ink: 0 }); } if (!far) ring(B, 0, Y, 1.15, .082, .008, { ...plain, hull: 0 }, 14, 5); disc(B, 0, Y, 1.062, .045, { c: 0x0f100c }, far ? 7 : 12);
  // cover over the feed, on a hinge in front
  const K = P.part('cover', { at: [0, .43, .3], parent: 'body', mat: 'metal', hp: 20 }); K.prism(zy([[.02, -.005], [.02, .03], [-.03, .055], [-.27, .055], [-.33, .02], [-.33, -.005]]), -.086, .086, { ...red, ink: iq, ...(far ? {} : { bev: .008 }), ...side });
  if (!far) { for (const x of [-.045, .0, .045]) K.box(x - .009, x + .009, .054, .062, -.25, -.05, { ...red, c: 0x8c3023, ink: .003 }); K.box(-.03, .03, .0, .03, -.352, -.325, { ...gold, ink: .003 }); K.box(-.07, .07, -.012, -.004, -.26, -.04, { ...plain, ink: 0 }); const S = P.part('bolt', { at: [.083, .345, .06], parent: 'body', mat: 'metal', hp: 5 }); S.push(0, 0, 0, X); rod(S, 0, 0, -.01, .05, .0115, plain, 7); S.pop(); ball(S, .06, 0, 0, .025, gold, 8, 6); }
  // THE LUNCH BOX on two hooks, lid thrown open to the outside, its handle still on it
  const q = BOX, L = P.part('box', { at: [0, 0, 0], parent: 'body', mat: 'metal', hp: 20 });
  L.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, { ...red, ink: iq }); L.box(q.x0 - .006, q.x1 + .004, q.y1 - .02, q.y1 + .004, q.z0 - .006, q.z1 + .006, { ...gold, ink: far ? 0 : .004 }); L.quad([q.x0 - .002, q.y0 + .012, q.z0 + .02], [q.x0 - .002, q.y0 + .012, q.z1 - .02], [q.x0 - .002, q.y1 - .03, q.z1 - .02], [q.x0 - .002, q.y1 - .03, q.z0 + .02], pl('star', { uv: [0, .1, 1, .9] }));
  L.quad([q.x1 - .015, q.y0 + .012, q.z0 - .002], [q.x0 + .015, q.y0 + .012, q.z0 - .002], [q.x0 + .015, q.y1 - .03, q.z0 - .002], [q.x1 - .015, q.y1 - .03, q.z0 - .002], pl('flake', { uv: [0, .04, 1, .96] }));
  if (!far) { L.box(q.x0 + .012, q.x1 - .012, q.y1 + .003, q.y1 + .006, q.z0 + .012, q.z1 - .012, { c: 0x14150f, ink: 0 }); for (const x of [-.36, -.3, -.235]) { rod(L, x, q.y1 + .004, q.z0 + .05, q.z1 - .08, .02, { ...gold, hull: 0 }, 6); rod(L, x, q.y1 + .004, q.z1 - .08, q.z1 - .03, .016, { c: 0xa8562f, t: 'metal', hull: 0 }, 6, .004); } for (const z of [.06, .29]) L.box(-.2, -.076, .375, .4, z - .016, z + .016, { ...plain, ink: .003 }); rod(L, -.428, .606, .075, .19, .02, { ...gold, hull: 0 }, 6); rod(L, -.428, .606, .19, .245, .016, { c: 0xa8562f, t: 'metal', hull: 0 }, 6, .003); L.pipe([[-.35, .555, q.z0 - .002], [-.345, .53, q.z0 - .035], [-.245, .53, q.z0 - .035], [-.24, .555, q.z0 - .002]], .009, { ...gold }, 5); }
  if (far) { for (const [x, y, r] of [[-.15, .16, 0], [-.45, .2, 0], [-.45, .46, 0]]) B.box(x - .02, x + .02, y - .16, y + .16, .09, .23, { ...gold, ink: 0 }); }
  else for (let i = 0; i <= N; i++) { const R = P.part('r' + i, { at: [-.4, .1, A[2]], parent: 'body', mat: 'metal', hp: 1 }); rod(R, 0, 0, -.085, .03, .021, gold, 6); rod(R, 0, 0, .03, .085, .0165, { c: 0xa8562f, t: 'metal', hull: 0 }, 6, .003, true); R.box(-.012, PITCH - .012, -.006, .006, -.045, -.02, { ...plain, c: 0x565e59, ink: 0 }); }
  if (!far) for (let i = 0; i < 2; i++) { const Q = P.part('case' + i, { at: [0, .24, .0], parent: 'body', mat: 'metal', hp: 1 }); rod(Q, 0, 0, -.055, .055, .021, { ...gold }, 6, .017); }
  P.box(-.48, .1, 0, .75, -.48, 1.16); for (const [m, x, y, z] of [['grip', 0, .15, -.145], ['second', 0, .165, .482], ['carry', 0, .575, .43], ['muzzle', 0, Y, 1.17], ['eject', 0, .235, .16], ['mag', -.3, .6, .175], ['feed', ...A], ['bolt', .143, .345, .06], ['rest', 0, .43, .3], ['strapA', 0, .3, .6], ['strapB', 0, .24, -.4]]) P.spot(m, [x, y + UP, z]);

  let seen = 0, fired = 0, bolt = 9, next = 0, move = 0, hot = -1, base = null, back = 0, bv = 0; const fly = [{ t: 9 }, { t: 9 }], got = { full: 100, left: 100, links: N, shots: 0, heat: 0, cases: true, acts: { stow: { time: .2, move() {} }, fire: { time: .16, move() {} }, reload: { time: 2.4, move() {} } } };
  const shot = () => { bolt = 0; move = 1; for (const c of pts) { c[3] += (Math.random() - .5) * .006; c[4] += .004; } if (got.cases) { const c = fly[next++ % 2], r = Math.random; c.t = 0; c.v = [(r() - .5) * .8, -.6, -.6 - r() * .6]; c.s = [8 + r() * 6, 6 + r() * 8]; } };
  // the chain is points on a string, worked out in the gun's own space: x y z, and where they were
  const pts = [], lay = () => { for (let i = 0; i <= N; i++) { const u = i / N, x = A[0] + (E[0] - A[0]) * u, y = A[1] + (E[1] - A[1]) * u - Math.sin(u * Math.PI) * .36; pts[i] = [x, y, A[2], x, y, A[2]]; } }; lay();
  const a = new T.Vector3(), b = new T.Vector3(), o = new T.Vector3(), g = new T.Vector3(), Q0 = new T.Quaternion(); let first = true, left = 0;
  const sim = (h, count, free) => { const d2 = h * h, keep = Math.exp(-1.8 * h); for (let i = 1; i <= count; i++) { const c = pts[i]; for (let k = 0; k < 3; k++) { const v = c[k] - c[k + 3]; c[k + 3] = c[k]; c[k] += v * keep + g.getComponent(k) * d2; } }
    for (let it = 0; it < 14; it++) { pts[0][0] = A[0] ; pts[0][1] = A[1]; pts[0][2] = A[2]; if (!free) { const c = pts[count]; c[0] = E[0]; c[1] = E[1]; c[2] = E[2]; }
      for (let i = 1; i <= count; i++) { const c = pts[i - 1], e = pts[i], x = e[0] - c[0], y = e[1] - c[1], z = e[2] - c[2], l = Math.hypot(x, y, z) || 1e-6, f = (l - PITCH) / l, w0 = i === 1 ? 0 : .5, w1 = i === 1 ? 1 : .5; c[0] += x * f * w0; c[1] += y * f * w0; c[2] += z * f * w0; e[0] -= x * f * w1; e[1] -= y * f * w1; e[2] -= z * f * w1; }
      // not through the box, not through the gun; a stiff link: it hardly leaves its plane
      for (let i = 1; i <= count; i++) { const c = pts[i], x0 = q.x0 - .028, y0 = q.y0 - .03; if (c[0] > x0 && c[1] > y0 && c[0] < q.x1) { if (c[0] - x0 < c[1] - y0) c[0] = x0; else c[1] = y0; } if (c[0] > A[0]) c[0] = A[0]; c[2] += (A[2] + (c[2] - A[2]) * .9 - c[2]) * .3; c[2] = Math.max(A[2] - .12, Math.min(A[2] + .12, c[2])); } } };
  const glow = p => { const h = Math.max(0, Math.min(1, got.heat)), s = Math.round(h * 24); if (s === hot) return; const M = [p.coat, p.holes].map(x => x?.children.find(m => m.geometry?.attributes.aK && m.geometry.attributes.color)?.geometry); if (!M[0]) return; hot = s; base ||= M.map(m => m && [m.attributes.color.array.slice(), m.attributes.aK.array.slice()]);
    const k = s / 24; M.forEach((m, j) => { if (!m) return; const c = m.attributes.color, e = m.attributes.aK, P0 = m.attributes.position.array, [c0, e0] = base[j]; for (let i = 0; i < c.count; i++) { const mid = Math.max(0, 1 - Math.abs(P0[i * 3 + 2] - (j ? .74 : .76)) / .62), u = j ? Math.min(1, k * 1.5) : Math.max(0, k * 1.25 - .25) * (.55 + .45 * mid), hue = j ? [255, 90 + 140 * k, 20 + 80 * k * k] : [235, 60 + 60 * k, 24]; for (let v = 0; v < 3; v++) c.array[i * 4 + v] = c0[i * 4 + v] + (hue[v] - c0[i * 4 + v]) * u; e.array[i * 4 + 1] = Math.round(e0[i * 4 + 1] + ((j ? 100 : 80) - e0[i * 4 + 1]) * u); } c.needsUpdate = e.needsUpdate = true; }); };
  got.step = (dt, t, p, st) => {
    const r = st.reload.k, on = r > 0; once(st, 'reload', 'fire'); if (st.fire.k > 0 && !fired) shot(); fired = st.fire.k > 0; if (got.shots > seen) shot(); seen = got.shots; glow(p); if (far) return;
    bolt += dt; const f = bolt / BOLT.time, run = f < 1 ? hump(f, 0, .4, .4, 1) : 0, pull = on ? out3(at(r, ...REL.pull)) * (1 - in2(at(r, ...REL.go))) : 0; p.bolt.position.z = .06 - BOLT.back * Math.max(run, pull); p.trigger.rotation.x = f < 1.8 ? -.35 : 0;
    // the coat is thrown back a finger and comes again
    bv += (-back * 2200 - bv * 40) * Math.min(dt, .016); if (f < .2) bv = -.9; back = Math.max(-.02, Math.min(.004, back + bv * Math.min(dt, .016))); p.coat.position.z = p.holes.position.z = back;
    p.cover.rotation.x = 1.25 * (on ? over(at(r, ...REL.up), 1.4) * (1 - in2(at(r, ...REL.down))) : 0) + (f < 1 ? .03 * hump(f, 0, .3, .3, 1) : 0);
    // how many rounds hang there: all of them as long as the box has some; after that what is left
    const load = Math.max(0, Math.min(N, Math.round(got.left))), n0 = on ? r < REL.off ? load : r < REL.lay[0] ? 0 : N : load, free = !on && got.left <= N || on && r < REL.off;
    if (on && r >= REL.lay[0] && left < N) lay(); left = n0;
    if (dt > 0) { p.body.getWorldQuaternion(Q0).invert(); a.setFromMatrixPosition(p.box.matrixWorld); if (first) { o.copy(a); b.set(0, 0, 0); } const v = a.clone().sub(o).divideScalar(dt); if (v.lengthSq() > 400) v.copy(b); o.copy(a); g.copy(v).sub(b).divideScalar(Math.max(dt, .008)).clampLength(0, 22).multiplyScalar(-.6); b.copy(v); g.y -= G; g.applyQuaternion(Q0); const m = Math.min(3, Math.max(1, Math.round(dt * 60))); if (n0) for (let i = 0; i < (first ? 60 : m); i++) sim(1 / 60, n0, free); first = false; }
    // drawn in: with every shot the whole row slides on by one place towards the mouth; what reaches it is gone
    move = Math.max(0, move - dt / .06); const s = move;
    for (let i = 0; i <= N; i++) { const R = p['r' + i], c = pts[i], e = pts[i + 1], w = pts[i - 1]; R.visible = i < n0 || i === n0 && !free && n0 > 0; if (!R.visible) continue; const to = i < n0 && e ? e : null, k = to ? s : 0; R.position.set(c[0] + (to ? (to[0] - c[0]) * k : 0), c[1] + (to ? (to[1] - c[1]) * k : 0), c[2] + (to ? (to[2] - c[2]) * k : 0)); const d = to || c, z = to ? c : w || c; R.rotation.set(0, 0, Math.atan2(d[1] - z[1], d[0] - z[0]) - X); }
    fly.forEach((c, j) => { const Q = p['case' + j]; c.t += dt; Q.visible = c.t < .4; if (!Q.visible) return; const u = c.t; Q.position.set(c.v[0] * u, .235 + c.v[1] * u - G / 2 * u * u, .16 + c.v[2] * u); Q.rotation.set(c.s[0] * u, c.s[1] * u, 0); }); };
  return got;
}
