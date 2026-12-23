// SNOW GROUND: 4 x 4 cells of 6 m from a map in letters, with tracks, prints and puddles draped over it.
import { THREE } from '../../_kit/kit.js';
import { ready } from '../surfaces.js'; import { ground } from '../ground.js'; import { Decals, decalsReady } from '../decals.js';
export async function make(ctx) {
  await Promise.all([ready('ground', { low: ctx.quality === 'LOW' }), decalsReady('prints')]);
  const root = new THREE.Group(), G = [0, 1, 0];
  const g = ground({ map: ['g . # .', '# # # s', '. o # .', '. t + +'], lay: [{ s: 'trodden', paths: [[[-1.5, 9], [-4.5, 6.2], [-9, 5.5], [-11.5, 7]]], w: 1.3, ridge: .04 }], step: ctx.quality === 'LOW' ? .75 : .375 }); root.add(g.mesh);
  const d = new Decals({ y: g.y }), p = (n, x, z, o = {}) => d.put(n, { at: [x, 0, z], on: G, ...o });
  d.track('tyres', [[3.9, -12], [3.7, -7], [3.6, -3], [3.9, 2], [3.6, 6]]).track('sled', [[-12, -2], [-7, -2.2], [-1, -2], [1.6, -.4], [2.2, 3], [2, 7]]).track('sled', [[11.5, 3], [8.6, 1.2], [8.4, -7], [11.5, -10]]);
  d.walk([[-11, 9.6], [-8, 9.2], [-5.4, 10.4], [-1, 9.6]]).walk([[6.5, 9.5], [7.5, 4], [10.8, 5.2]]);
  p('snowAngel', -9.3, 2.3, { spin: .4 }); p('icePuddle', 1.4, -8.4); p('icePuddle2', -8.6, -4.3, { spin: .5, w: 1.6 }); p('meltwater', 5, -.6, { w: 1.6 }); p('slushPatch', 1.2, 4.9, { spin: 1 }); p('meltCobbles', 6.7, 6.6, { w: 1.7 }); p('meltGrass', -3.4, -9.6); p('hooves', -5.6, -8.2, { spin: .7 }); p('hooves', -6.6, -9.4, { spin: .7 }); p('twigs', -10.6, -9.8); p('scraps', 9.4, 9.7, { spin: 2 }); p('coalBits', 10.2, -1.8);
  root.add(d.mesh());
  return { root, moves: [], tick() {}, hit() {}, solids: [], dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); } }; }
