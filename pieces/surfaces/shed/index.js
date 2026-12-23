// THE SAMPLE SHED: every surface of the main sheet on a real shape. One material; the whole thing is one mesh + its ink.
import { THREE, C, glow } from '../../_kit/kit.js';
import { Painted, ready } from '../surfaces.js';
export async function make(ctx) {
  await ready({ low: ctx.quality === 'LOW' });
  const root = new THREE.Group(), b = new Painted();
  // the shed: 3 x 2.4 m, stone foot, red front, pine door, cream frames, timber posts, shingle roof, brick chimney
  b.box(3.3, .4, 2.5, 'stone', { at: [0, .2, 0], bevel: .06 }).box(3, 2, 2.2, 'planksRed', { at: [0, 1.4, 0], bevel: .03 });
  for (const s of [1, -1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.5, 0), new THREE.Vector2(1.5, 0), new THREE.Vector2(0, 1.35)]), { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.06); b.add(g, 'planksRed', { at: [0, 2.38, s * 1.04] }); }
  for (const x of [-1.5, 1.5]) for (const z of [-1.1, 1.1]) b.box(.24, 2.1, .24, 'timber', { at: [x, 1.42, z], bevel: .04 });
  b.box(3.5, .24, .26, 'timber', { at: [0, 2.45, 1.12], bevel: .04 });
  b.box(.86, 1.5, .1, 'planksPine', { at: [-.62, 1.15, 1.14], turn: false, bevel: .02 }); for (const x of [-1.12, -.12]) b.box(.16, 1.64, .16, 'planksCream', { at: [x, 1.2, 1.16] }); b.box(1.24, .18, .2, 'planksCream', { at: [-.62, 2.05, 1.17] }).ball(.05, 'brass', { at: [-.32, 1.12, 1.23] });
  b.box(.95, .12, .16, 'planksCream', { at: [.72, 1.1, 1.17] }).box(.95, .12, .16, 'planksCream', { at: [.72, 1.92, 1.17] }); for (const x of [.3, .72, 1.14]) b.box(.09, .8, .14, 'planksCream', { at: [x, 1.51, 1.16] });
  const a = Math.atan2(1.35, 1.5), L = Math.hypot(1.35, 1.5) + .38; for (const s of [1, -1]) b.box(L, .14, 2.8, 'shingles', { at: [s * (Math.cos(a) * L / 2), 3.88 - Math.sin(a) * L / 2, 0], rot: [0, 0, -s * a], bevel: .03 });
  b.box(.62, 1.7, .62, 'brick', { at: [.9, 3.55, -.45], bevel: .03 }).box(.76, .16, .76, 'stone', { at: [.9, 4.42, -.45] });
  // beside it: things
  b.cyl(.07, .07, 1.9, 'candy', { at: [-2, .95, 1.35] }).ball(.13, 'brass', { at: [-2, 1.98, 1.35] });
  b.box(.62, .5, .62, 'paperStar', { at: [2.15, .25, 1.25], rot: [0, .35, 0], bevel: .02 }).box(.46, .36, .46, 'paperBell', { at: [2.12, .68, 1.22], rot: [0, -.2, 0], bevel: .02 }).box(.34, .7, .34, 'paperStripe', { at: [2.65, .35, 1.0], rot: [0, .2, 0], bevel: .02 });
  b.lathe([[0, 0], [.34, .03], [.46, .25], [.42, .55], [.2, .78], [.13, .86], [.24, 1.0], [.2, 1.02], [0, .98]], 'velvet', { at: [-1.62, 0, 1.75], seg: 16 }).ring(.145, .035, 'timber', { at: [-1.62, .86, 1.75], rot: [Math.PI / 2, 0, 0], m: .3 });
  b.cyl(.2, .27, .5, 'tin', { at: [1.35, .25, 1.85], m: .85 }).cyl(.25, .25, .03, 'snow', { at: [1.35, .49, 1.85] });
  b.cyl(.33, .33, .85, 'iron', { at: [2.35, .55, -.5], m: 1.04 }).cyl(.4, .36, .1, 'iron', { at: [2.35, 1.0, -.5] }).cyl(.1, .1, 1.1, 'iron', { at: [2.35, 1.55, -.5] });
  b.box(.9, .72, .7, 'ice', { at: [-2.35, .36, .2], rot: [0, .3, 0], bevel: .07, m: 1.6 }).box(.72, 1.2, .1, 'gingerbread', { at: [-2.2, .62, -.75], rot: [-.12, .5, 0], bevel: .04, m: 1 });
  b.box(1.1, 1.5, .06, 'quilt', { at: [1.6, 1.5, 0], rot: [0, Math.PI / 2, 0], bevel: .02 }).box(.6, .3, .4, C.pine, { at: [.4, .15, 1.75], rot: [0, -.2, 0] }).ball(.2, C.cranberry, { at: [.4, .48, 1.75] });
  root.add(b.mesh({ snow: 1, ink: ctx.quality === 'LOW' ? 0 : .014 }));
  const w = new THREE.Mesh(new THREE.BoxGeometry(.84, .8, .04), glow(C.amber, 1.2)); w.position.set(.72, 1.51, 1.11); root.add(w);
  return { root, moves: [], tick() {}, hit() {}, solids: [{ min: [-1.65, 0, -1.25], max: [1.65, 3.8, 1.25] }], dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
