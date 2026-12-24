// THE HAUNTED BELL: the body of the game's floating ghost (04_enemies, KASA), 1 unit high (2.6 m in the game), face +z. A cracked church bell on a broken beam. The game knows the pieces by name:
// body, rock_1..8 (jingle bells: they circle it and are its armour, shot off one by one), rib_1..6 and banner_1..2 (cloth, pivot at the top: it sways), flame_1..4 (ghost lights); new: yoke, clapper.
import { THREE, M, expose } from '../_lib/rig.js';
import { MINT, paint, mat, shop, node } from '../_lib/toykit.js';
export { paint };
const PI = Math.PI, HANG = .84;
const PROF = [[.29, .2], [.325, .215], [.31, .25], [.262, .31], [.225, .4], [.208, .52], [.19, .62], [.155, .69], [.09, .735], [.03, .75]], R = y => { for (let i = 1; i < PROF.length - 1; i++) if (y <= PROF[i + 1][1]) { const a = PROF[i], b = PROF[i + 1], k = Math.max(0, (y - a[1]) / (b[1] - a[1])); return a[0] + (b[0] - a[0]) * k; } return .03; };

export function bell() { const S = shop(), scene = new THREE.Group(), add = (n, f, at) => scene.add(node(new THREE.Mesh(S.part(n, f), mat()), n, at));
  const on = (x0, y0, out) => v => { const y = y0 + v.y, r = R(y) + out + v.z, a = (x0 + v.x) / .22; v.set(Math.sin(a) * r, y, Math.cos(a) * r); };
  add('body', P => { P.lathe(PROF, { m: M.brass, gain: 1.15, seg: 22, uv: [6, 2.4] }); for (const [y, r, m] of [[.225, .022, M.brass], [.315, .012, M.iron], [.655, .014, M.brass]]) P.ring(R(y) + .004, r, { m, gain: m === M.iron ? 1.8 : 1.3, at: [0, y, 0], rot: [PI / 2, 0, 0], seg: 22, rows: 5 });
    P.patch(24, 1, (u, v) => { const y = .665 + v * .05, r = R(y) + .006, a = u * PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, { m: M.stars, gain: 1.2, tex: (u, v) => [u * 6, v * .5] });
    const cut = (pts, x, y, k = 1.25) => { P.plate(pts.map(([a, b]) => [a * k, b * k]), .01, { m: M.coal, gain: .6, bevel: 0, warp: on(x, y, .004) }); P.plate(pts, .012, { m: MINT, bevel: 0, warp: on(x, y, .013) }); };
    for (const s of [-1, 1]) { const e = [[-.085, -.018], [-.02, .012], [.06, .06], [.088, .078], [.082, -.02], [.03, -.052], [-.045, -.045]].map(([x, y]) => [x * s, y]); cut(s < 0 ? e.reverse() : e, s * .108, .545, 1.22); }
    const n = 10, a = [], b = []; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * .4, c = (x / .2) ** 2 * .05; a.push([x, c + (i % 2 ? -.022 : -.066)]); b.push([x, c + (i % 2 ? .04 : .004)]); } cut([...a, ...b.reverse()], 0, .4, 1.12);
    /* the crack, up from the lip on its left cheek */
    const z = [[0, 0], [.022, .05], [-.008, .1], [.02, .16], [.002, .215]], w = [.034, .024, .02, .013, .002]; cut([...z.map(([x, y], i) => [x + w[i] / 2, y]), ...z.map(([x, y], i) => [x - w[i] / 2, y]).reverse()], .29, .225, 1.05);
    P.ring(.05, .018, { m: M.iron, gain: 2, at: [0, .79, 0], seg: 10, rows: 5 }).snow(.2, .2, .045, { at: [.02, .725, -.02], n: 9 }); });
  add('yoke', P => { P.box(.66, .075, .09, { m: M.wood, gain: 1.35, tile: .4, at: [0, 0, 0], rot: [0, 0, .05], bevel: .012 }).snow(.4, .09, .035, { at: [-.08, .034, 0], n: 9 }); for (const s of [-1, 1]) P.box(.04, .09, .105, { m: M.iron, gain: 2, at: [s * .15, s * .008, 0], bevel: .006 }); P.geo(new THREE.ConeGeometry(.036, .14, 5), { m: M.wood, gain: 1.6, at: [.37, .02, .01], rot: [0, 0, -1.45] }).geo(new THREE.ConeGeometry(.026, .1, 4), { m: M.wood, gain: 1.6, at: [-.36, -.03, -.015], rot: [0, 0, 1.8] });
    for (const s of [-1, 1]) P.box(.13, .07, .022, { m: M.green, gain: 1.7, at: [s * .07, .07, .045], rot: [.3, s * -.4, s * .45], bevel: .008 }); P.ball(.03, { m: M.red, gain: 1.8, at: [0, .06, .07], seg: 7, rows: 5 }); }, [0, HANG + .03, 0]);
  add('clapper', P => P.cyl(.013, .013, .36, { m: M.iron, gain: 1.8, at: [0, -.2, 0], seg: 6 }).ball(.062, { m: MINT, at: [0, -.4, 0], seg: 10, rows: 7 }).ring(.063, .012, { m: M.iron, gain: 1.8, at: [0, -.4, 0], rot: [PI / 2, 0, 0], seg: 12, rows: 4 }), [0, .56, 0]);
  /* the jingle bells: brass, two with red paint, each with its dark slot */
  const jb = [[-.3, .28, .26, .062], [.3, .28, .26, .062], [-.41, .55, -.12, .075], [.41, .55, -.12, .075], [.4, .42, .17, .05], [-.33, .72, -.24, .05], [.33, .72, -.24, .05], [-.4, .42, .17, .05]];
  jb.forEach(([x, y, z, r], i) => add('rock_' + (i + 1), P => { P.ball(r, { m: i % 4 === 2 ? M.red : M.brass, gain: i % 4 === 2 ? 1.6 : 1.3, seg: 10, rows: 7 }).ring(r * 1.01, r * .11, { m: M.brass, rot: [PI / 2, 0, 0], seg: 12, rows: 4 }).ring(r * .3, r * .1, { m: M.iron, gain: 2, at: [0, r * 1.15, 0], seg: 8, rows: 4 }); for (const a of [0, PI / 2]) P.box(r * 1.5, r * .22, r * .22, { m: M.coal, gain: .6, at: [0, -r * .86, 0], rot: [0, a, 0], bevel: 0 }); }, [x, y, z]));
  /* cloth: ribbons from the beam's ends and torn streamers out of the bell's mouth */
  const strip = (n, at, w, l, m, tilt) => add(n, P => P.patch(2, 7, (u, v) => { const k = 1 - .25 * v, notch = v === 1 ? Math.abs(u - .5) * -.09 : 0; return [(u - .5) * w * k + tilt[0] * v * l, -v * l + notch, tilt[1] * v * l + .012 * Math.sin(v * 9 + u * 3)]; }, { m, gain: 1.4, tex: (u, v) => [u * w * 5, v * l * 5] }), at);
  strip('rib_1', [-.29, .86, .05], .085, .42, M.red, [-.12, .1]); strip('rib_2', [.29, .88, .05], .085, .36, M.red, [.14, .1]); strip('rib_3', [-.25, .86, -.05], .07, .5, M.candy, [-.2, -.1]); strip('rib_4', [.25, .88, -.05], .07, .46, M.candy, [.2, -.1]);
  strip('rib_5', [-.15, .27, .1], .07, .28, M.red, [-.1, .05]); strip('rib_6', [.15, .27, .1], .07, .24, M.green, [.1, .05]); strip('banner_1', [0, .27, .16], .09, .3, M.knit, [0, .1]); strip('banner_2', [0, .27, -.13], .1, .34, M.red, [0, -.1]);
  /* ghost lights: little mint flames, two over the beam and two low at its sides */
  [[.24, .98, -.02, 1], [-.24, .97, -.02, .85], [-.24, .15, .2, .7], [.24, .15, .2, .7]].forEach(([x, y, z, k], i) => add('flame_' + (i + 1), P => P.lathe([[0, -.05], [.026, -.035], [.034, -.01], [.022, .03], [.008, .065], [0, .095]].map(([a, b]) => [a * k, b * k]), { m: MINT, seg: 7 }), [x, y, z]));
  scene.updateMatrixWorld(true); return scene; }

/* swing the bell (radians) about its beam; the clapper lags behind it */
export function swing(body, clapper, a, b) { body.rotation.z = a; body.position.set(HANG * Math.sin(a), HANG * (1 - Math.cos(a)), 0); if (clapper) { clapper.position.set((HANG - .56) * Math.sin(a), HANG - (HANG - .56) * Math.cos(a), 0); clapper.rotation.z = b; } }

export async function make() { const root = new THREE.Group(), g = new THREE.Group(), A = bell(); A.scale.setScalar(2.6); g.add(A); g.position.y = .9; root.add(g); let T = 0, tris = 0; const rk = []; A.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; tris += o.geometry.index.count / 3; if (o.name.startsWith('rock')) rk.push([o, o.position.clone()]); } }); const b = A.getObjectByName('body'), c = A.getObjectByName('clapper');
  return expose({ root, tris, moves: ['TOLL'], play() {}, hit() {}, tick(dt) { T += dt; g.position.y = .9 + .12 * Math.sin(T * 1.3); swing(b, c, .13 * Math.sin(T * 1.9), .3 * Math.sin(T * 1.9 - 1.1)); const ca = Math.cos(T * .55), sa = Math.sin(T * .55); for (const [o, q] of rk) { o.position.set(q.x * ca + q.z * sa, q.y, -q.x * sa + q.z * ca); o.rotation.y += dt; } },
    dispose() { root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); } }); }
