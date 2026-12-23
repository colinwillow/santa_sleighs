// SIGNS, SCRAWLS + STAINS: every decal. Left the tidy side, right the mean one, prints and spills on the ground.
import { THREE } from '../../_kit/kit.js';
import { Painted, ready } from '../surfaces.js'; import { Decals, decalsReady } from '../decals.js';
export async function make(ctx) {
  await Promise.all([ready('main', 'naughty', { low: ctx.quality === 'LOW' }), decalsReady()]);
  const root = new THREE.Group(), b = new Painted(), d = new Decals(), G = [0, 1, 0];
  b.box(5.6, .16, 3.4, 'snow', { at: [0, .08, .6], bevel: .06 }).box(2.6, 2.5, .16, 'planksPine', { at: [-1.4, 1.4, -.6], bevel: .02 }).box(2.6, 2.3, .16, 'scorched', { at: [1.4, 1.3, -.6], rot: [0, 0, -.03], bevel: .02, tint: 0xffe2c8 });
  for (const [x, h, s] of [[-2.75, 2.8, 'timber'], [0, 2.9, 'timber'], [2.8, 2.5, 'scorched']]) b.box(.22, h, .24, s, { at: [x, h / 2, -.6], bevel: .04 }); b.box(2.9, .16, .34, 'planksCream', { at: [-1.4, 2.72, -.6] }).box(1.0, 1.0, .9, 'timber', { at: [-2.2, .64, .55], rot: [0, .15, 0], bevel: .04 }).box(.8, .85, .75, 'rust', { at: [2.25, .57, .5], rot: [0, -.25, 0], bevel: .04 });
  root.add(b.mesh({ snow: 1, ink: ctx.quality === 'LOW' ? 0 : .013 }));
  const z = -.52, L = [['badge', -2.25, 2.1, .72], ['beGood', -1.35, 2.12, .85], ['thisWayUp', -.5, 2.1, .72], ['gearFlake', -2.3, 1.3, .62], ['mindElves', -1.45, 1.3, .8], ['bellRight', -.55, 1.3, .75], ['checklist', -1.1, .58, .45], ['mitten', -.45, .55, .55]];
  const Rr = [['starCrossed', .55, 1.98, .62], ['mine', 1.35, 2.05, .8], ['noCarols', 2.2, 1.95, .75], ['tally', .5, 1.25, .5], ['coalFace', 1.25, 1.28, .7], ['framed', 2.1, 1.2, .8], ['candyBones', .5, .55, .5], ['santaOwes', 1.3, .52, .62]];
  for (const [n, x, y, w] of [...L, ...Rr]) d.put(n, { at: [x, y, z], w, chalk: x > 0 && n !== 'coalFace' && n !== 'candyBones', spin: x > 0 ? Math.sin(x * 9) * .07 - .03 : 0 });
  d.put('claws', { at: [-1.85, .55, z], w: .5, chalk: true }).put('frostCorner', { at: [2.4, .55, z], w: .5, flip: true }); const c = Math.cos(.15), s = Math.sin(.15), k = Math.cos(.25), q = Math.sin(.25);
  d.put('thisWayUp', { at: [-2.2 + s * .45, .68, .55 + c * .45], on: [s, 0, c], w: .6 }).put('rustRun', { at: [2.25 - q * .375 - .15, .62, .5 + k * .375 - .04], on: [-q, 0, k], w: .26 }).put('dent', { at: [2.25 - q * .375 + .16, .7, .5 + k * .375 + .04], on: [-q, 0, k], w: .28 });
  d.walk([[-1.2, 2.2], [-.9, .1]], { y: .16 }).put('hops', { at: [-.15, .16, 1.7], on: G, w: .7 }).put('oil', { at: [1.55, .16, .75], on: G, w: .8 }).put('milk', { at: [-.3, .16, .6], on: G, w: .5 }).put('crumbs', { at: [.25, .16, .85], on: G, w: .35 }).put('scorch', { at: [.95, .16, 1.65], on: G, w: .9 }).put('splat', { at: [2.0, .16, 1.75], on: G, w: .7 }).put('frost', { at: [-2.1, .16, 1.7], on: G, w: .8 }).put('hand', { at: [.12, 1.7, -.478], w: .16 }).put('wax', { at: [0, 2.6, -.478], w: .2 }).put('soot', { at: [1.75, 1.75, z], w: .22 }).put('cracks', { at: [.95, 1.7, z], w: .5 });
  root.add(d.mesh());
  return { root, moves: [], tick() {}, hit() {}, solids: [{ min: [-2.8, 0, -.7], max: [2.8, 2.7, -.5] }], dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
