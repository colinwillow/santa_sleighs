// THE COSY CORNER: the indoor sheet in the corner of a room. Open to the front (+z) and the right (+x).
import { THREE, C, glow } from '../../_kit/kit.js';
import { Painted, ready } from '../surfaces.js'; import { Decals, decalsReady } from '../decals.js';
export async function make(ctx) {
  await Promise.all([ready('main', 'indoor', { low: ctx.quality === 'LOW' }), decalsReady()]);
  const root = new THREE.Group(), b = new Painted(), d = new Decals(), X = -1.9, Z = -1.6;
  b.box(3.8, .14, 3.3, 'floorboards', { at: [0, .07, .05], bevel: .02 }).box(1.7, .03, 1.0, 'tiles', { at: [.75, .15, Z + .72], bevel: .008, m: .9 });
  b.box(3.8, 2.7, .14, 'wallBerry', { at: [0, 1.35, Z], bevel: .02 }).box(.14, 2.7, 3.3, 'wallPine', { at: [X, 1.35, .05], bevel: .02 }).box(3.7, .85, .05, 'panels', { at: [.05, .56, Z + .09], bevel: .01, m: .85 }).box(.05, .85, 3.2, 'panels', { at: [X + .09, .56, .1], bevel: .01, m: .85 }).box(3.7, .08, .1, 'timber', { at: [.05, 1.02, Z + .11] }).box(.1, .08, 3.2, 'timber', { at: [X + .11, 1.02, .1] });
  // chimney breast, hearth, mantel
  b.box(1.5, 2.7, .5, 'plaster', { at: [.75, 1.35, Z + .28], bevel: .03 }).box(.22, .95, .16, 'brick', { at: [.2, .62, Z + .6], m: .9 }).box(.22, .95, .16, 'brick', { at: [1.3, .62, Z + .6], m: .9 }).box(1.32, .22, .18, 'brick', { at: [.75, 1.14, Z + .6], m: .9 }).box(1.6, .1, .34, 'timber', { at: [.75, 1.31, Z + .66], bevel: .025 }).box(.9, .84, .04, C.soot, { at: [.75, .58, Z + .55] });
  for (const [x, r] of [[.62, .12], [.86, -.15], [.74, .5]]) b.cyl(.06, .06, .5, 'timber', { at: [x, .26 + r * .12, Z + .68], rot: [0, r, Math.PI / 2] });
  for (const [i, s] of [[0, 'knit'], [1, 'tartan'], [2, 'knit']].entries()) { const x = .32 + i * .42; b.box(.15, .3, .07, s[1], { at: [x, 1.1, Z + .84], bevel: .03, m: .4 }).box(.22, .11, .075, s[1], { at: [x + .04, .94, Z + .84], bevel: .035, m: .4 }).box(.18, .08, .09, 'velvet', { at: [x, 1.25, Z + .84], bevel: .03, tint: C.cream, m: .5 }); }
  // armchair, rug, footstool, a window
  const A = { rot: [0, .75, 0] }, at = (x, y, z) => { const c = Math.cos(.75), s = Math.sin(.75); return [-.95 + x * c + z * s, y, -.35 - x * s + z * c]; };
  b.box(1.6, .03, 1.1, 'rug', { at: [.35, .16, .55], rot: [0, .12, 0], bevel: .01, m: 1.1 });
  b.box(.78, .26, .72, 'tartan', { at: at(0, .42, 0), ...A, bevel: .07, m: .7 }).box(.84, .85, .2, 'tartan', { at: at(0, .8, -.36), rot: [-.1, .75, 0], bevel: .08, m: .7 }); for (const s of [1, -1]) { b.box(.18, .5, .8, 'tartan', { at: at(s * .43, .46, 0), ...A, bevel: .07, m: .7 }); for (const z of [.3, -.3]) b.cyl(.04, .03, .16, 'timber', { at: at(s * .38, .2, z) }); } b.box(.4, .36, .13, 'knit', { at: at(.02, .72, -.16), rot: [-.35, .75, .12], bevel: .055, m: .45 });
  b.cyl(.25, .25, .24, 'knit', { at: [.55, .31, .5], seg: 16, m: .4 });
  b.box(.08, 1.0, .9, 'planksCream', { at: [X + .1, 1.72, .75], bevel: .02 });
  root.add(b.mesh({ ink: ctx.quality === 'LOW' ? 0 : .01 }));
  const w = new THREE.Mesh(new THREE.BoxGeometry(.02, .8, .7), glow(0x33437f, 1)); w.position.set(X + .145, 1.72, .75); root.add(w); const f = new Painted(); f.box(.04, .8, .05, 'planksCream', { at: [X + .165, 1.72, .75] }).box(.04, .05, .7, 'planksCream', { at: [X + .165, 1.72, .75] }); root.add(f.mesh({ ink: 0 }));
  const fire = new THREE.Group(); for (const [x, h, r, c, k] of [[-.13, .34, .09, 0xff7a2a, 1.3], [.02, .52, .12, C.amber, 1.5], [.16, .3, .08, 0xff7a2a, 1.3], [.02, .28, .07, 0xfff0c0, 1.6]]) { const f = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [r, h * .22], [r * .75, h * .5], [r * .2, h * .85], [0, h]].map(p => new THREE.Vector2(...p)), 6), glow(c, k)); f.position.set(x, 0, k > 1.55 ? .09 : 0); fire.add(f); } fire.position.set(.75, .3, Z + .68); root.add(fire);
  d.put('frostCorner', { at: [X + .157, 1.49, .92], on: [1, 0, 0], w: .34, flip: true, spin: 0 }).put('crumbs', { at: [.95, .176, .85], on: [0, 1, 0], w: .3 }).put('milk', { at: [-.35, .142, 1.15], on: [0, 1, 0], w: .5 }).put('soot', { at: [.75, 1.62, Z + .532], w: .4, spin: Math.PI, alpha: .7 }).put('hand', { at: [1.25, 1.75, Z + .532], w: .16, spin: -.3 }).put('cracks', { at: [.45, 2.3, Z + .532], w: .6 }); root.add(d.mesh());
  let t = 0; return { root, moves: [], tick(dt) { t += dt; fire.children.forEach((f, i) => { f.scale.set(1, 1 + Math.sin(t * (9 + i * 2.3) + i * 2) * .16, .6); f.rotation.z = Math.sin(t * 5 + i * 1.7) * .1; }); }, hit() {}, solids: [], dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
