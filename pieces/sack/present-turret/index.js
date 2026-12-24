// THE PRESENT TURRET. A 0.5 m present that lands, hops, tears along its ribbon and stands up as a wind-up gun wearing its own lid as a hat.
// Everything is built folded inside the box at its true size; opening only turns hinges and pushes slides.
import { THREE, C, span, clamp } from '../../_kit/kit.js';
import { Rig, Score, Spring, chainW, clack, drop, swing, soft, snowPatch, W, TAU, HID } from '../shared/rig.js';
const S1 = .1, U = .21, L = .335, HIP = .2, FOOT = .49;             // one column stage; upper and lower leg; hip and foot distance from the middle
const LEGY = .182 + 3 * S1;                                          // the hips when the column is up
const LEG = (() => { const y = .028 - LEGY, r = FOOT - HIP, D = Math.hypot(y, r), g = Math.acos((U * U + D * D - L * L) / (2 * U * D)), up = Math.atan2(r, y) - g, ky = Math.cos(up) * U, kz = Math.sin(up) * U, low = Math.atan2(-(r - kz), -(y - ky)); return { up, low }; })();
const REST = { s1: 0, s2: 0, s3: 0, peel: 0, w0: 0, w1: 0, w2: 0, w3: 0, w4: 0, w5: 0, w6: 0, w7: 0, k0: 0, k1: 0, k2: 0, k3: 0, l0: 0, l1: 0, l2: 0, l3: 0, hat: 0, tilt: 0, a: 0, b: 0, c: 0, key: 0, lids: 0, drum: 0, yaw: 0, pitch: 0 };

export async function make(ctx = {}) {
  const rig = new Rig({ quality: ctx.quality, seed: 11, ink: .0055 }), B = rig.b, bone = (...a) => rig.bone(...a), on = (...a) => rig.on(...a);
  /* ---------------- the box floor */
  bone('body'); bone('tray', 'body');
  const tray = on('tray', { t: 'wood' }); tray.box(.48, .03, .48, W, { at: [0, .015, 0], s: .48, k: 1.25 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) tray.box(.07, .036, .07, W, { at: [x * .21, .018, z * .21], t: 'brass', s: .25 });
  tray.cyl(.115, .1, .016, W, { at: [0, .037, 0], t: 'iron', s: .3, k: 1.5, seg: 12 });
  /* ---------------- the paper: each wall is two torn halves that meet under the ribbon; three bones let each one curl */
  const WH = .388, J = [.016, -.02, .014, -.012, .022, -.016, .01], JV = [0, .055, .15, .2, .28, .33, WH], jag = y => { let i = 0; while (i < 5 && y > JV[i + 1]) i++; const k = clamp((y - JV[i]) / (JV[i + 1] - JV[i])); return J[i] + (J[i + 1] - J[i]) * k; };
  for (let k = 0; k < 4; k++) { bone('side' + k, 'tray', [0, .03, 0], [0, k * Math.PI / 2, 0]);
    for (const h of [0, 1]) { const n = k * 2 + h, s = h ? 1 : -1, c = [bone('w' + n, 'side' + k, [0, 0, .236]), bone('x' + n, 'w' + n, [0, .15, 0]), bone('y' + n, 'x' + n, [0, .13, 0])];
      const bump = [0, 1, 2].map(() => [0, 1, 2, 3, 4, 5, 6].map(() => (rig.r() - .5) * .008));
      rig.sheet('w' + n, { nu: 1, nv: 6, th: .004, flip: s < 0, w: (u, v) => chainW(c, [0, .15, .28], JV[Math.round(v * 6)], .05),
        P: (u, v) => { const f = v * 6, i = Math.min(5, Math.floor(f)), y = JV[i] + (JV[i + 1] - JV[i]) * (f - i), x0 = jag(y), x1 = s * .238, iu = Math.round(u * 2), iv = Math.round(f); return [x0 + (x1 - x0) * u, y, iu === 2 || iv === 6 || iv === 0 ? 0 : bump[iu][iv]]; },
        front: { t: 'paper', k: 1.45, uv: (u, v) => [.5 + s * (.02 + u * .6 - .3), JV[Math.round(v * 6)] / WH] }, back: { t: 'kraft', k: 1.15, uv: (u, v) => [h ? u * .6 : 1 - u * .6, v] } }); } }
  /* ---------------- the column: three tubes, each inside the one below */
  on('tray').cyl(.082, .076, .125, W, { at: [0, .1, 0], t: 'gun', s: .3, k: 1.5, seg: 12 }).ring(.077, .011, W, { at: [0, .158, 0], rot: [Math.PI / 2, 0, 0], t: 'brass', seg: 12, rows: 4 });
  bone('s1', 'tray', [0, .1, 0]); on('s1').cyl(.065, .065, .125, W, { t: 'brass', s: .3, seg: 12, open: true }).ring(.063, .009, W, { at: [0, .06, 0], rot: [Math.PI / 2, 0, 0], t: 'gun', k: 1.25, seg: 14, rows: 5 });
  bone('s2', 's1'); on('s2').cyl(.052, .052, .125, W, { t: 'gun', k: 1.3, s: .3, seg: 12, open: true }).ring(.05, .008, W, { at: [0, .061, 0], rot: [Math.PI / 2, 0, 0], t: 'brass', seg: 12, rows: 4 });
  bone('s3', 's2'); on('s3').cyl(.04, .04, .13, W, { at: [0, .002, 0], t: 'brass', s: .3, k: 1, seg: 12, open: true });
  /* the jack-in-the-box spring, squashed inside the column; only a broken gun shows it */
  bone('coil', 's3', [0, -.05, 0]); { const p = []; for (let i = 0; i <= 40; i++) p.push([Math.cos(i * .785) * .027, i * .0024, Math.sin(i * .785) * .027]); on('coil', { ink: false }).tube(p, .0045, W, { t: 'tin', k: 1.3, seg: 44, sides: 3 }); }
  /* ---------------- the leg plate: four arms toward the corners, out of everyone's way */
  bone('plate', 's3', [0, .076, 0]); const plate = on('plate', { t: 'brass' }); plate.cyl(.1, .1, .022, W, { s: .3, seg: 12 });
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); plate.box(.058, .02, .13, W, { at: [s * .13, 0, c * .13], rot: [0, a, 0], s: .3 });
    bone('hip' + k, 'plate', [s * HIP, .006, c * HIP], [0, a, 0]); bone('u' + k, 'hip' + k); bone('l' + k, 'u' + k, [0, U, 0]); bone('f' + k, 'l' + k, [0, -L, 0]);
    on('u' + k, { t: 'brass' }).box(.012, U + .04, .054, W, { at: [-.026, U / 2, 0], s: .3 }).box(.012, U + .04, .054, W, { at: [.026, U / 2, 0], s: .3 }).box(.046, .034, .02, W, { at: [0, U * .4, -.016], t: 'gun', k: 1.2 }).bolts([[.033, 0, 0], [.033, U, 0]], .016, 'x', { t: 'gun', k: 1.35 }).bolts([[-.033, 0, 0], [-.033, U, 0]], .016, 'x', { t: 'gun', k: 1.35, flip: 1 });
    on('l' + k, { t: 'gun' }).box(.034, L * .56, .048, W, { at: [0, -L * .26, 0], s: .35, k: 1.2 }).box(.046, .034, .058, W, { at: [0, -L * .55, 0], t: 'brass', s: .2 }).box(.03, L * .4, .034, W, { at: [0, -L * .77, 0], t: 'brass', s: .3 });
    on('f' + k, { t: 'iron' }).cyl(.044, .026, .028, W, { at: [0, -.014, .004], s: .2, k: 1.8, seg: 8 }); }
  /* ---------------- the turning head */
  bone('yaw', 'plate', [0, .013, 0]); const yoke = on('yaw', { t: 'brass' }); yoke.cyl(.07, .074, .014, W, { at: [0, .004, 0], t: 'gun', k: 1.2, seg: 12 });
  yoke.box(.27, .014, .1, W, { at: [0, .012, -.03], s: .3 }); for (const s of [-1, 1]) yoke.box(.014, .125, .085, W, { at: [s * .13, .072, -.03], s: .3 }).cyl(.03, .026, .016, W, { at: [s * .141, .108, -.03], rot: [0, 0, -s * Math.PI / 2], t: 'gun', k: 1.25, seg: 10 }).cyl(.013, .01, .012, W, { at: [s * .152, .108, -.03], rot: [0, 0, -s * Math.PI / 2], k: 1.4, seg: 6 });
  for (const s of [-1, 1]) yoke.box(.014, .014, .15, W, { at: [s * .1, .02, -.115], s: .3 }).cyl(.017, .017, .13, W, { at: [s * .1, .085, -.19], t: 'gun', k: 1.25, seg: 8 });
  bone('head', 'yaw', [0, .108, -.03]); const head = on('head', { t: 'brass' });
  head.box(.226, .16, .19, W, { at: [0, 0, .004], bevel: .022, s: .24, k: 1.12 }).box(.17, .02, .13, W, { at: [0, .086, -.01], t: 'gun', k: 1.25, s: .3 }).cyl(.07, .066, .02, W, { at: [0, -.008, .1], rot: [Math.PI / 2, 0, 0], t: 'gun', k: 1.25, seg: 14 });
  head.bolts([[-.096, .064, .097], [.096, .064, .097], [-.096, -.064, .097], [.096, -.064, .097]], .009, 'z').bolts([[.113, .058, .07], [.113, -.058, .07], [.113, .058, -.06], [.113, -.058, -.06]], .009, 'x').bolts([[-.113, .058, .07], [-.113, -.058, .07], [-.113, .058, -.06], [-.113, -.058, -.06]], .009, 'x', { flip: 1 });
  /* eyes: amber glass behind brass lids */
  for (const s of [-1, 1]) { const at = [s * .078, .046, .104]; head.ring(.03, .007, W, { at, t: 'gun', k: 1.2, seg: 12, rows: 4 }); on('head', { glow: 1 }).ball(.026, 0xff9d2e, { at, k: 1.35, seg: 10, rows: 6 }).add(new THREE.CircleGeometry(.0105, 8), C.ink, { at: [at[0] - s * .004, at[1] - .002, at[2] + .0262] }); const l = bone('lid' + s, 'head', at); on(l, { t: 'brass', ink: .003 }).add(new THREE.SphereGeometry(.0295, 10, 4, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), W, { k: 1.25, s: .1 }); }
  /* the barrel: three stages inside each other, the first inside the head */
  const G = (n, r, len, z0, t, k) => on(n, { t }).cyl(r, r, len, W, { at: [0, 0, z0 + len / 2], rot: [Math.PI / 2, 0, 0], s: .3, k, seg: 12 }), holes = (n, r, zs, m, q) => { const o = on(n, { ink: false, t: 'iron' }); for (const z of zs) for (let i = 0; i < m; i++) { const a = (i + (zs.indexOf(z) % 2) * .5) / m * TAU + .3; o.add(new THREE.CircleGeometry(q, 7), W, { at: [Math.sin(a) * (r + .0012), Math.cos(a) * (r + .0012), z], rot: [-Math.PI / 2 + 0, 0, 0], k: .28 }); const g = o.g[o.g.length - 1]; const c = [Math.sin(a) * (r + .0012), Math.cos(a) * (r + .0012), z]; g.translate(...c.map(v => -v)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), Math.cos(a), 0))); g.translate(...c); } };
  bone('ba', 'head', [0, -.008, 0]); G('ba', .051, .16, .025, 'gun', 1.3).ring(.05, .01, W, { at: [0, 0, .18], t: 'brass', k: 1.2, seg: 12, rows: 4 }); holes('ba', .051, [.075, .11, .145], 7, .011);
  bone('bb', 'ba'); G('bb', .0395, .19, .02, 'gun', 1.5).ring(.04, .009, W, { at: [0, 0, .206], t: 'brass', k: 1.2, seg: 12, rows: 4 }); holes('bb', .0395, [.1, .135, .17], 6, .009);
  bone('bc', 'bb'); G('bc', .029, .21, .015, 'gun', 1.2).cyl(.034, .054, .032, W, { at: [0, 0, .232], rot: [Math.PI / 2, 0, 0], t: 'brass', k: 1.2, seg: 14 }).ring(.049, .009, W, { at: [0, 0, .247], t: 'brass', k: 1.4, seg: 12, rows: 4 }).add(new THREE.CircleGeometry(.043, 12), W, { at: [0, 0, .2495], t: 'iron', k: .22 });
  bone('flash', 'bc', [0, 0, .255]); { const f = on('flash', { glow: 1 }); for (let i = 0; i < 5; i++) f.add(new THREE.ConeGeometry(.032, .17, 4).translate(0, .085, 0), i % 2 ? 0xffd27a : 0xff9a3c, { rot: [.9, 0, 0], k: 2 }).g.at(-1).rotateZ(i / 5 * TAU); f.add(new THREE.ConeGeometry(.045, .26, 6).translate(0, .13, 0), 0xfff0c0, { rot: [Math.PI / 2, 0, 0], k: 2.2 }); }
  /* the peppermint drum on its left, a bell on its right, the key in its back */
  bone('arm', 'yaw', [-.145, .1, -.03]); on('arm', { t: 'gun' }).cyl(.014, .014, .022, W, { at: [-.008, 0, 0], rot: [0, 0, Math.PI / 2], k: 1.6, seg: 8 });
  bone('drum', 'arm', [-.045, 0, 0]); on('drum', { t: 'brass' }).cyl(.058, .058, .05, W, { rot: [0, 0, Math.PI / 2], s: .3, seg: 14, open: true }).add(new THREE.CircleGeometry(.054, 14), W, { at: [-.026, 0, 0], rot: [0, -Math.PI / 2, 0], t: 'mint', uv: 'keep', k: 1.25 }).add(new THREE.CircleGeometry(.056, 14), W, { at: [.025, 0, 0], rot: [0, Math.PI / 2, 0], t: 'gun', k: 1.3 }).ring(.054, .007, W, { at: [-.025, 0, 0], rot: [0, Math.PI / 2, 0], k: 1.3, seg: 14, rows: 5 }).cyl(.014, .01, .016, W, { at: [-.03, 0, 0], rot: [0, 0, Math.PI / 2], k: 1.5, seg: 8 });
  yoke.box(.06, .01, .016, W, { at: [.175, .15, -.03], s: .2 }); bone('bell', 'yaw', [.19, .145, -.03]); on('bell', { t: 'brass' }).lathe([[.029, -.053], [.034, -.054], [.03, -.048], [.021, -.028], [.016, -.006], [.004, 0]], W, { s: .15, k: 1.45, seg: 10 }).ball(.009, W, { at: [0, -.056, 0], t: 'gun', k: 1.25, seg: 6, rows: 5 });
  bone('key', 'yaw', [0, .1, -.15]); const key = on('key', { t: 'brass' }); key.cyl(.011, .011, .075, W, { at: [0, 0, -.018], rot: [Math.PI / 2, 0, 0], k: 1.2, seg: 8 }); for (const s of [-1, 1]) key.ring(.027, .0105, W, { at: [s * .036, 0, -.058], k: 1.35, s: .2, seg: 12, rows: 5 }); key.box(.026, .03, .014, W, { at: [0, 0, -.058], k: 1.2 });
  /* ---------------- the lid, the bow, the ribbon ends */
  bone('post', 'yaw', [0, .02, -.19]); for (const s of [-1, 1]) on('post', { t: 'tin' }).cyl(.0125, .0125, .185, W, { at: [s * .1, .112, 0], seg: 6 }); on('post', { t: 'gun' }).cyl(.013, .013, .24, W, { at: [0, .208, 0], rot: [0, 0, Math.PI / 2], k: 1.6, seg: 7 });
  bone('lid', 'post', [0, .208, 0]); { const l = on('lid', { t: 'paper' }), y = .008, z = .19; l.box(.528, .024, .528, W, { at: [0, y + .012, z], s: .53, off: [0, 0], k: 1.45, bevel: .008 });
    l.box(.49, .006, .49, W, { at: [0, y - .003, z], t: 'kraft', s: .5, k: 1.1 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), r = [0, a, 0]; l.box(k % 2 ? .5 : .528, .09, .012, W, { at: [s * .258, y - .03, z + c * .258], rot: r, s: .4, k: 1.4 }); l.box(.078, .096, .016, W, { at: [s * .261, y - .03, z + c * .261], rot: r, t: 'gold', s: .2, k: 1.25 }); }
    l.box(.078, .012, .536, W, { at: [0, y + .025, z], t: 'gold', s: .54, k: 1.3 }).box(.536, .012, .078, W, { at: [0, y + .025, z], t: 'gold', s: .54, k: 1.3, turn: 1 });
    const sn = on('lid', { t: 'snow', ink: .004 }), top = y + .021; for (const [x, dz, rx, rz, h, q] of [[-.165, -.165, .1, .09, .034, 3], [.17, .15, .09, .1, .03, 8], [-.15, .2, .1, .045, .022, 5], [.16, -.21, .09, .045, .028, 9]]) sn.add(snowPatch(rx, rz, h, q, 15), W, { at: [x, top, z + dz], k: 1.2 });
    for (const [x, dz, a, w, h, q] of [[-.18, .264, 0, .06, .03, 4], [-.1, .264, 0, .035, .02, 6], [.264, .13, Math.PI / 2, .07, .032, 7], [-.264, -.18, -Math.PI / 2, .06, .03, 2], [.15, -.264, Math.PI, .07, .03, 12]]) sn.add(snowPatch(w, h, .014, q, 9).rotateX(Math.PI / 2), W, { at: [x, top - .012, z + dz], rot: [0, a, 0], k: 1.2 }); }
  bone('knot', 'lid', [0, .038, .19]); on('knot', { t: 'gold' }).box(.062, .05, .07, W, { at: [0, .026, 0], s: .12, k: 1.35, bevel: .016 });
  for (const s of [-1, 1]) { const n = 'bow' + s; bone(n, 'knot', [s * .02, .026, 0], [.3, s * -.22, 0]); const cv = new THREE.CatmullRomCurve3([[0, .008], [.06, .068], [.135, .108], [.192, .088], [.182, .036], [.1, .002], [0, -.008]].map(q => new THREE.Vector3(s * q[0], q[1], 0)));
    rig.sheet(n, { nu: 1, nv: 9, th: .005, flip: s > 0, P: (u, v) => { const p = cv.getPoint(v), w = .05 + .075 * Math.sin(v * Math.PI) ** .7; return [p.x, p.y - .006 * Math.sin(u * Math.PI), (u - .5) * w + s * .012 * Math.sin(v * Math.PI)]; }, front: { t: 'gold', k: 1.35, uv: (u, v) => [u * .4, v] }, back: { t: 'gold', k: .7, uv: (u, v) => [u * .4 + .5, v] } });
    rig.sheet(n, { nu: 1, nv: 4, th: .004, flip: s < 0, P: (u, v) => [s * (.01 + v * .15) + (u - .5) * .02 * s, -.012 + .022 * Math.sin(v * 4.2) - (v > .9 && u > .4 && u < .6 ? 0 : 0), .02 + v * .07 + (u - .5) * .058 * (1 + v * .3)], front: { t: 'gold', k: 1.2, uv: (u, v) => [u * .3, v] } }); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; bone('tie' + k, 'lid', [Math.sin(a) * .249, -.065, .19 + Math.cos(a) * .249], [0, a, 0]); const c = []; for (let i = 0; i < 6; i++) c.push(bone(`t${k}${i}`, i ? `t${k}${i - 1}` : 'tie' + k, [0, i ? -.056 : 0, 0]));
    rig.sheet(c[0], { nu: 1, nv: 7, th: .004, flip: true, w: (u, v) => chainW(c, [0, .056, .112, .168, .224, .28], v * .336, .028), P: (u, v) => [(u - .5) * .066, -v * .336 + (v > .99 ? (u - .5) * .03 : 0), 0], front: { t: 'green', k: 1.3, uv: (u, v) => [u, v] }, back: { t: 'green', k: .9, uv: (u, v) => [u, v] } }); }
  /* ---------------- loose bits */
  const scraps = rig.pool('scrap', 14, (b, i) => b.add(new THREE.ConeGeometry(.03 + .012 * (i % 3), .004, 3 + i % 2).scale(1, 1, .7), W, { t: i % 3 ? 'paper' : 'kraft', k: 1.4 }), { g: 2.6, drag: 1.6, bounce: 0, r: .012, ink: false });
  const puffs = rig.pool('puff', 9, (b, i) => b.add(new THREE.IcosahedronGeometry(.032 + .01 * (i % 3), 0), W, { t: 'snow', k: 1.25 }), { g: 5, drag: 1.4, bounce: .1, r: .02, ink: false });
  const shells = rig.pool('shell', 6, b => b.cyl(.011, .011, .04, W, { t: 'mint', s: .1, k: 1.3, seg: 6 }).cyl(.0125, .0125, .008, W, { at: [0, -.02, 0], t: 'brass', k: 1.3, seg: 6 }), { bounce: .45, r: .012, ink: .003 });
  const shots = rig.pool('shot', 3, b => b.add(new THREE.OctahedronGeometry(.02).scale(1, 1, 7), 0xffc46a, { k: 2.2 }), { g: 0, drag: 0, glow: 1 });
  const sparks = rig.pool('spark', 10, b => b.add(new THREE.OctahedronGeometry(.012).scale(1, 2.6, 1), 0xffb347, { k: 2.2 }), { g: 7, drag: .6, bounce: .5, glow: 1 });
  rig.bake();

  /* ================= motion */
  const sc = new Score(REST), p = sc.p, rx = new Spring(230, 9), rz = new Spring(230, 9), nod = new Spring(260, 10), flop = new Spring(170, 6), tail = new Spring(90, 5), ding = new Spring(140, 3), jolt = new Spring(420, 16), V = new THREE.Vector3(), Qt = new THREE.Quaternion();
  let state = 'BOX', t = 0, hp = 7, spinK = 0, spinD = 0, kick = 0, blink = 2, fly = null, hop = null, fire = 0, next = 0, ammo = 0, aim = null, broke = 0, sag = 0, thump = 0;
  const rnd = (a, b) => a + rig.r() * (b - a), wp = (b, at = [0, 0, 0]) => { rig.root.updateMatrixWorld(true); return rig.root.worldToLocal(V.set(...at).applyMatrix4(b.matrixWorld)).toArray(); };
  const puff = (n, x, z, r, v = 1) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU); puffs.put([x + Math.cos(a) * r, .03, z + Math.sin(a) * r], [Math.cos(a) * rnd(.4, 1.1) * v, rnd(.5, 1.4) * v, Math.sin(a) * rnd(.4, 1.1) * v], { life: rnd(.4, .7), spin: [rnd(-4, 4), 0, 3], k: rnd(.7, 1.2) }); } };
  const jump = () => { rx.kick(rnd(-1.6, 1.6)); rz.kick(rnd(.9, 1.8) * (rig.r() < .5 ? -1 : 1)); nod.kick(-2.2); flop.kick(3); };
  const lock = v => () => { jolt.kick(-v); nod.kick(-v * 2); flop.kick(v * 3); tail.kick(v * 4); ding.kick(v * 6); };
  function unfold() { state = 'OPENING'; const k = {}, o = .55;
    for (let i = 0; i < 3; i++) k['s' + (i + 1)] = [o + i * .11, o + .17 + i * .11, 1, clack];
    k.peel = [o + .02, o + .62, 1, x => x];
    [0, 1, 4, 5, 2, 3, 6, 7].forEach((n, i) => k['w' + n] = [o + .33 + i * .045, o + .33 + i * .045 + .5, 1, drop]);
    [0, 1, 3, 2].forEach((n, i) => { const a = o + .72 + i * .07; k['l' + n] = [a, a + .3, 1, x => x < .4 ? .5 * soft(x / .4) : .5 + .5 * ((x - .4) / .6) ** 2]; k['k' + n] = [a, a + .3, 1, x => x * x]; });
    k.hat = [1.68, 1.84, 1, clack]; k.tilt = [1.78, 2.3, 1, swing]; k.a = [2.0, 2.1, 1, clack]; k.b = [2.1, 2.2, 1, clack]; k.c = [2.2, 2.3, 1, clack]; k.drum = [2.02, 2.4, 1, swing]; k.key = [2.38, 2.5, 1, clack]; k.lids = [2.72, 2.84, 1, soft];
    sc.run('UNFOLD', k, [[.02, jump], [.26, jump], [o + .11, lock(.5)], [o + .22, lock(.5)], [o + .33, () => { lock(.8)(); for (let i = 0; i < 14; i++) { const a = rnd(0, TAU); scraps.put([Math.cos(a) * .22, rnd(.2, .42), Math.sin(a) * .22], [Math.cos(a) * rnd(.6, 1.7), rnd(1, 2.4), Math.sin(a) * rnd(.6, 1.7)], { life: rnd(1.6, 3.2), spin: [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)] }); } }], [o + .72, () => puff(8, 0, 0, .55, .7)],
      ...[0, 1, 3, 2].map((n, i) => [o + 1.02 + i * .07, () => { const a = Math.PI / 4 + n * Math.PI / 2; puff(3, Math.sin(a) * FOOT, Math.cos(a) * FOOT, .03, .7); lock(.45)(); }]), [1.8, lock(.4)], [2.07, lock(.5)], [2.17, lock(.5)], [2.27, lock(.8)], [2.48, () => { spinK = 34; }], [2.86, () => { blink = .25; ding.kick(9); }], [3.05, () => { state = 'OPEN'; look(); }]], 3.06); }
  function fold() { state = 'CLOSING'; const k = { lids: [0, .1, 0], yaw: [.08, .4, 0], pitch: [.08, .3, 0], c: [.3, .4, 0, clack], b: [.38, .48, 0, clack], a: [.46, .56, 0, clack], key: [.4, .52, 0, clack], drum: [.4, .6, 0], tilt: [.5, .72, 0], hat: [.62, .78, 0, clack] };
    [0, 2, 1, 3].forEach((n, i) => { const a = .74 + i * .06; k['k' + n] = [a, a + .3, 0, x => 1 - (1 - x) ** 2]; k['l' + n] = [a + .02, a + .34, 0]; });
    [7, 6, 3, 2, 5, 4, 1, 0].forEach((n, i) => { const a = 1.12 + i * .035; k['w' + n] = [a, a + .3, 0, x => 1 - (1 - x) ** 2]; });
    k.s3 = [1.6, 1.74, 0, clack]; k.s2 = [1.68, 1.82, 0, clack]; k.s1 = [1.76, 1.9, 0, clack]; k.peel = [1.5, 1.95, 0, x => x];
    sc.run('FOLD', k, [[.4, lock(.4)], [.5, lock(.4)], [.78, lock(.5)], [1.74, lock(.4)], [1.9, () => { state = 'BOX'; jolt.kick(-1.6); flop.kick(7); nod.kick(1.5); hop = { t: 0, h: .05, d: .2 }; puff(7, 0, 0, .3, .6); }]], 2); }
  const look = () => { aim = { t: 0, k: [[.25, -.95, .05], [1.15, .8, -.16], [2.2, .25, .1], [3.1, 0, 0]] }; };
  function reset() { rig.home(); sc.set(REST); state = 'BOX'; hp = 7; broke = sag = 0; fire = ammo = 0; aim = fly = hop = null; B.tray.visible = true; for (const s of [rx, rz, nod, flop, tail, ding, jolt]) s.x = s.v = 0; }
  function shoot() { kick = 1; ammo--; const m = wp(B.flash), d = V.set(0, 0, 1).transformDirection(B.head.matrixWorld).toArray(); shots.put(m, d.map(v => v * 26), { life: .3 }); shots.L[(shots.at - 1) % shots.L.length].b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...d));
    const e = wp(B.head, [.12, .03, 0]), s = V.set(1, 0, 0).transformDirection(B.head.matrixWorld).toArray(); shells.put(e, [s[0] * rnd(.9, 1.5), rnd(1.3, 2), s[2] * rnd(.9, 1.5)], { life: 1.6, spin: [rnd(-20, 20), 0, rnd(-20, 20)] }); B.flash.rotation.z = rnd(0, TAU); nod.kick(-.9); rx.kick(-.22); tail.kick(1.3); flop.kick(1.4); ding.kick(1.4); spinK = Math.max(spinK, 9); }
  function smash() { state = 'BROKEN'; broke = .001; sc.cur = null; fire = ammo = 0; const o = (b, v, s, r, flat) => ({ b: B[b], v, s, r, flat }), P = [{ ...o('lid', [.5, 3.4, -1.3], [-5, 2, 3], .08), up: 1 }, o('post', [-.6, 1.5, -1.6], [-6, 1, 2], .02, [0, 0, 1]), o('head', [-.5, 2.4, .9], [5, 1, 4], .1, [1, 0, 0]), o('key', [.3, 2.8, -1.8], [3, 2, 12], .03, [0, 0, 1]), o('drum', [-2, 2, .2], [2, 5, 9], .04, [1, 0, 0]), o('bell', [1.9, 2.6, .5], [3, 8, 3], .035, [1, 0, 0]), o('bc', [.8, 1.9, 2.3], [7, 3, 0], .055, [0, 1, 0]), o('u1', [1.3, 1.6, -1.1], [3, 2, -6], .03, [1, 0, 0]), o('u3', [-1.4, 1.8, .8], [4, 3, 5], .03, [1, 0, 0])];
    rig.scatter(P); for (let i = 0; i < 10; i++) sparks.put([rnd(-.1, .1), .6, rnd(-.1, .1)], [rnd(-2, 2), rnd(.8, 3), rnd(-2, 2)], { life: rnd(.4, .9), spin: [rnd(-9, 9), 0, 9] }); puff(12, 0, 0, .2, 1.5); for (let i = 0; i < 8; i++) scraps.put([0, .6, 0], [rnd(-1.6, 1.6), rnd(1, 3), rnd(-1.6, 1.6)], { life: rnd(1.5, 3), spin: [9, 5, rnd(-9, 9)] }); }

  function pose(dt) {
    const b = B.body; { const ax = rx.tick(dt), az = rz.tick(dt), h = state === 'BOX' || state === 'OPENING' && sc.t < .55 || fly ? 1 : .25; b.rotation.set(ax * h, 0, az * h); b.position.set(0, .24 * (Math.abs(Math.sin(ax * h)) + Math.abs(Math.sin(az * h))), 0); }
    if (fly) { fly.t += dt; const k = clamp(fly.t / .8), y0 = .72; b.position.set(-1.0 * (1 - k), y0 * (1 - k) + 4 * .8 * k * (1 - k), .42 * (1 - k)); b.rotation.set(0, (1 - k) * 1.2, -(1 - k) * TAU * 1.0 + (1 - k) * k * .6); b.position.y += .24 * Math.abs(Math.sin(b.rotation.z)) * Math.min(1, (1 - k) * 4);
      if (k >= 1) { fly = null; b.rotation.set(0, 0, 0); rz.x = -.22; rz.v = 1.5; puff(12, 0, 0, .3, 1.1); nod.kick(-5); flop.kick(9); hop = { t: 0, h: .2, d: .42, n: () => { puff(8, 0, 0, .28, .8); rz.kick(-1.2); rx.kick(.9); nod.kick(-3); flop.kick(-6); hop = { t: 0, h: .05, d: .2, n: () => { puff(4, 0, 0, .28, .5); flop.kick(3); } }; } }; } }
    if (hop) { hop.t += dt; const k = clamp(hop.t / hop.d); b.position.y += hop.h * 4 * k * (1 - k); if (k >= 1) { const n = hop.n; hop = null; n && n(); } }
    if (state === 'BROKEN') { broke += dt; const st = .09 + 3.6 * (1 - Math.exp(-9 * broke) * Math.cos(16 * broke)); B.coil.scale.set(1, broke > .02 ? st : 1, 1); B.coil.rotation.z = Math.sin(broke * 9) * .5 * Math.exp(-1.1 * broke) + .12; B.coil.rotation.x = Math.cos(broke * 7) * .3 * Math.exp(-1.1 * broke); sag = Math.min(1, sag + dt * 5); B.s3.position.y = S1 * (1 - .65 * drop(sag)); }
    else { const j = jolt.tick(dt) * .06; B.s1.position.y = .1 + p.s1 * S1; B.s2.position.y = p.s2 * S1; B.s3.position.y = p.s3 * S1 + j * p.s3; B.coil.scale.set(1, 1, 1); }
    /* paper */
    for (let n = 0; n < 8; n++) { const w = p['w' + n], q = n * 2.399, s = n % 2 ? 1 : -1, br = Math.sin(t * 1.7 + q) * .02 * w; B['w' + n].rotation.set(w * (1.6 + .05 * Math.sin(q)), 0, -s * w * .1); B['x' + n].rotation.set(-w * (.34 + .22 * Math.sin(q * 1.7)) + br, 0, s * w * .08); B['y' + n].rotation.set(-w * (.75 + .4 * Math.cos(q)) + br * 2, w * s * .25, 0); }
    /* legs: the knee leads, so each foot kicks out before it stamps */
    if (state !== 'BROKEN') for (let k = 0; k < 4; k++) { const up = p['l' + k] * LEG.up, low = -.12 + (LEG.low + .12) * p['l' + k] - 1.25 * Math.sin(p['k' + k] * Math.PI) * (p['l' + k] < 1 ? 1 : 0); B['u' + k].rotation.x = up; B['l' + k].rotation.x = low - up; B['f' + k].rotation.x = -low; } else for (const k of [0, 2]) { B['u' + k].rotation.x = LEG.up - .2 * drop(sag); }
    if (state === 'BROKEN') return;
    /* head */
    B.yaw.rotation.y = p.yaw; B.head.rotation.x = -p.pitch + jolt.x * .3; const rec = kick * kick * .055; B.ba.position.z = p.a * .06 - rec * .25; B.bb.position.z = p.b * .145 - rec * .5; B.bc.position.z = p.c * .15 - rec;
    B.flash.scale.setScalar(kick > .55 ? .55 + kick * .75 : HID); B.key.position.z = -.15 - p.key * .045; B.key.rotation.z = -spinD * .5; B.drum.position.x = -.045 - .03 * p.drum; B.drum.rotation.x = p.drum * Math.PI * 2 + spinD; B.bell.rotation.z = clamp(ding.tick(dt) * .12, -1, 1); B.bell.rotation.x = ding.x * .05;
    const bl = blink < .12 ? 1 - Math.sin(blink / .12 * Math.PI) : 1; for (const s of [-1, 1]) B['lid' + s].rotation.x = -1.75 * p.lids * bl * (ammo > 0 ? .8 : 1);
    B.post.position.y = .02 + p.hat * .085; const n = nod.tick(dt), f = flop.tick(dt); B.lid.rotation.x = -.36 * p.tilt - Math.max(state === 'BOX' ? -.003 : -.4, -n * .06) * (.4 + p.tilt); if (B.lid.rotation.x > 0) B.lid.rotation.x *= -.5; B.lid.position.y = .208 + Math.max(0, thump);
    for (const s of [-1, 1]) B['bow' + s].rotation.z = s * (f * .07 + .05 * p.tilt); B.knot.rotation.x = f * .02;
    /* ribbon ends: the lowest joint lets go first */
    const tl = tail.tick(dt); for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const c = soft(span(p.peel, .5 - i * .09, .92 - i * .06)); B[`t${k}${i}`].rotation.set(-c * (i ? .78 + .06 * i : .55) - tl * .02 * p.peel * (i + 1) + Math.sin(t * 2.3 + k * 1.9 + i * .5) * .035 * p.peel, 0, Math.sin(t * 1.6 + k) * .03 * p.peel); } }
  const api = { root: rig.root, rig, moves: ['THROW', 'UNFOLD', 'AIM', 'FIRE', 'FOLD', 'BREAK'],
    play(m) { if (state === 'BROKEN' && m !== 'THROW') reset(); if (m === 'THROW') { reset(); fly = { t: 0, open: 1.9 }; sc.run('WAIT', {}, [[1.9, unfold]], 1.91); }
      else if (m === 'UNFOLD') { if (state !== 'BOX') { reset(); } unfold(); } else if (m === 'FOLD') { if (state === 'BOX') openNow(); fire = ammo = 0; aim = null; fold(); }
      else if (m === 'BREAK') { if (state !== 'OPEN') openNow(); pose(0); smash(); } else { if (state !== 'OPEN') openNow(); if (m === 'AIM') look(); else { aim = null; ammo = 14; fire = .001; } } },
    /* for the game: turn toward a point (local to the root) */
    aimAt(x, y, z) { if (state !== 'OPEN') return; aim = { t: 0, k: [[.02, Math.atan2(x, z), Math.atan2(y - .6, Math.hypot(x, z))]] }; }, get state() { return state; },
    /* one shot now, the way it looks; what it hits is the game's business */
    shot() { if (state !== 'OPEN') return; ammo = 1; shoot(); ammo = 0; },
    tick(dt) { if (dt > 0) { t += dt; sc.tick(dt); blink -= dt; if (blink < 0) blink = rnd(1.4, 4.5); kick = Math.max(0, kick - dt * 13); spinK *= Math.exp(-1.6 * dt); spinD += (spinK + (state === 'OPEN' ? .9 : 0)) * dt;
        if (state === 'OPEN') { if (aim) { aim.t += dt; let k = null; for (const q of aim.k) if (aim.t >= q[0]) k = q; if (k) { const e = 1 - Math.exp(-11 * dt); let d = k[1] - p.yaw; const was = p.yaw; p.yaw += d * e; p.pitch += (k[2] - p.pitch) * e; nod.kick((p.yaw - was) * .4); tail.kick(Math.abs(p.yaw - was) * 5); ding.kick((p.yaw - was) * 14); if (k === aim.k.at(-1) && Math.abs(d) < .004) aim = null; } }
          else if (ammo > 0) { p.yaw += (Math.sin(t * 1.3) * .22 - p.yaw) * (1 - Math.exp(-6 * dt)); next -= dt; if (next <= 0) { shoot(); next = ammo % 5 === 0 ? .34 : .085; } } else { p.yaw += (Math.sin(t * .55) * .5 - p.yaw) * (1 - Math.exp(-1.2 * dt)); p.pitch += (Math.sin(t * .8) * .05 - p.pitch) * (1 - Math.exp(-2 * dt)); } } }
      pose(dt); rig.tick(dt); },
    hit(pt, dir, power = 1) { const d = dir || V.set(0, 0, -1), at = pt ? [pt.x * .3, Math.min(.65, Math.max(.2, pt.y)), pt.z * .3] : [0, .5, .1]; rx.kick(d.z * 2.4 * power); rz.kick(-d.x * 2.4 * power); nod.kick(-3); flop.kick(5); tail.kick(5); ding.kick(12); blink = .12;
      if (state === 'BROKEN') { if (rig.loose) for (const o of rig.loose) { o.rest = false; o.hit = 0; o.v.set(d.x * 1.5 + rnd(-1, 1), rnd(1, 2), d.z * 1.5 + rnd(-1, 1)); o.s.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)); } return; }
      if (state === 'BOX') puffs.put([0, .5, 0], [d.x, 1.4, d.z], { life: .6 }); else for (let i = 0; i < 5; i++) sparks.put(at, [d.x * -1 + rnd(-1.4, 1.4), rnd(.4, 2), d.z * -1 + rnd(-1.4, 1.4)], { life: rnd(.2, .5), spin: [9, 0, rnd(-9, 9)] });
      if (state === 'OPEN' && (hp -= power) <= 0) smash(); },
    solids: [{ min: [-.3, 0, -.3], max: [.3, .95, .3] }], dispose() { rig.dispose(); } };
  function openNow() { reset(); unfold(); while (state !== 'OPEN') { sc.tick(1 / 30); } for (const P of rig.pools) P.clear(); for (const s of [rx, rz, nod, flop, tail, ding, jolt]) s.x = s.v = 0; aim = null; spinK = 0; }
  openNow(); pose(0); return api; }
