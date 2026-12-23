// THE BODGED HIDEOUT: the naughty sheet on real shapes, with coal and mint graffiti.
import { THREE, glow } from '../../_kit/kit.js';
import { Painted, ready } from '../surfaces.js'; import { Decals, decalsReady } from '../decals.js';
export async function make(ctx) {
  await Promise.all([ready('main', 'naughty', { low: ctx.quality === 'LOW' }), decalsReady()]);
  const root = new THREE.Group(), b = new Painted(), d = new Decals();
  b.cyl(2.5, 2.3, .14, 'dirtySnow', { at: [0, .07, 0], seg: 20 });
  // the hut: leaning, nothing the same height
  b.box(2.6, 2.2, .16, 'bodge', { at: [-.3, 1.2, .7], rot: [-.03, 0, .035], bevel: .03 }).box(.16, 2.3, 1.7, 'scorched', { at: [-1.62, 1.2, -.1], rot: [0, 0, .05], bevel: .03 }).box(.16, 2, 1.7, 'scorched', { at: [1.0, 1.1, -.1], rot: [0, 0, -.03], bevel: .03 }).box(2.6, 2.2, .16, 'scorched', { at: [-.3, 1.2, -.9], bevel: .03 });
  for (const [x, z, h, r] of [[-1.62, .74, 2.6, .05], [1.04, .74, 2.3, -.04], [-1.6, -.95, 2.4, .02]]) b.box(.22, h, .22, 'scorched', { at: [x, h / 2, z], rot: [0, .1, r], bevel: .04 });
  b.box(3.2, .07, 1.35, 'corrugated', { at: [-.3, 2.52, .42], rot: [.3, 0, .06], bevel: .02, snow: false }).box(3.0, .07, 1.3, 'corrugated', { at: [-.2, 2.5, -.65], rot: [-.32, .05, .02], bevel: .02 }).box(.9, .06, .7, 'rust', { at: [-.9, 2.62, .5], rot: [.3, .3, .06], bevel: .015, snow: false });
  b.box(1.5, .05, .75, 'tornPaper', { at: [.3, 1.98, 1.1], rot: [.5, 0, -.05], bevel: .015, snow: false }); for (const x of [-.42, .92]) b.cyl(.035, .035, 1.85, 'iron', { at: [x, .98, 1.4], rot: [0, 0, .04 * x], m: .5 });
  // the stove and its chimney, coal, a pit of slag
  b.cyl(.5, .56, 1.5, 'rust', { at: [1.75, .85, -.1], seg: 16 }).cyl(.62, .5, .14, 'iron', { at: [1.75, 1.66, -.1], seg: 16, snow: false }).cyl(.2, .2, 1.3, 'iron', { at: [1.75, 2.35, -.1] }).cyl(.3, .22, .2, 'rust', { at: [1.78, 3.05, -.1], rot: [0, 0, .12] }); for (const y of [.4, 1.25]) b.ring(.545, .04, 'iron', { at: [1.75, y, -.1], rot: [Math.PI / 2, 0, 0], m: .5 });
  b.box(.9, .75, .8, 'sootBrick', { at: [-2.05, .5, .9], rot: [0, .25, 0], bevel: .03 }).ball(.38, 'coal', { at: [-2.05, .86, .9], scale: [1.1, .7, 1], snow: false }).ball(.55, 'coal', { at: [1.35, .2, 1.5], scale: [1.2, .75, 1], snow: false }).ball(.3, 'coal', { at: [2.0, .18, 1.25] });
  b.cyl(.72, .6, .16, 'slag', { at: [-.55, .17, 1.75], seg: 14, snow: false }).ring(.72, .1, 'sootBrick', { at: [-.55, .22, 1.75], rot: [Math.PI / 2, 0, 0], m: .8, seg: 14 });
  root.add(b.mesh({ snow: .8, ink: ctx.quality === 'LOW' ? 0 : .014 }));
  const F = [0, -.03, 1]; d.put('mine', { at: [-1.0, 1.3, .79], on: F, w: .95, spin: .1, chalk: true }).put('tally', { at: [.2, .7, .77], on: F, w: .55, chalk: true }).put('coalFace', { at: [1.085, 1.1, -.15], on: [1, .03, 0], w: .7 }).put('noCarols', { at: [-1.71, 1.3, -.15], on: [-1, -.05, 0], w: 1.2, spin: .1, chalk: true }).put('santaOwes', { at: [-.2, 1.3, -.985], on: [0, 0, -1], w: 1.4, chalk: true }).put('scorch', { at: [.55, .142, 1.75], on: [0, 1, 0], w: .8 });
  root.add(d.mesh());
  const g = new THREE.Mesh(new THREE.BoxGeometry(.42, .3, .1), glow(0x7dffb0, 1.4)); g.position.set(1.75, .8, .43); root.add(g);
  const k = new Painted({ density: .4 }); for (const x of [-.18, 0, .18]) k.box(.05, .42, .06, 'iron', { at: [1.75 + x, .8, .5] }); for (const y of [-.2, .2]) k.box(.54, .07, .1, 'iron', { at: [1.75, .8 + y, .49] }); root.add(k.mesh());
  return { root, moves: [], tick() {}, hit() {}, solids: [{ min: [-1.7, 0, -1], max: [1.1, 2.5, .8] }], dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
