// THE TOWN: plain shapes, walkable, the finished places load as you come near. Which track: node pieces/layout/_lib/build.mjs <idea>. Doc: docs/areas/layout.md
import { THREE } from '../../_kit/kit.js';
import { unpack } from '../_lib/town.js';
import { load } from '../_lib/world.js';
import { townWorld } from '../_lib/townworld.js';
import { PLAN } from './plan.js';
export async function make(ctx = {}) { const low = ctx.quality === 'LOW'; await load(low); let time = ctx.time || 'NIGHT'; const N = unpack(PLAN), W = townWorld(N, { low, make: (d, second) => import(`../../${d}/index.js`).then(m => m.make({ quality: second ? 'LOW' : ctx.quality, time, showroom: false, build: true })) }), { top, T } = N, root = new THREE.Group(); root.add(W.root);
  const eye = (x, z, a, b) => { const y = W.height(x, z), l = Math.hypot(a - x, b - z); return { eye: [x - (a - x) / l * 6, y + 3.6, z - (b - z) / l * 6], look: [a, W.height(a, b) + 2, b] }; }, on = (k, i, d = 1) => { const P = N.roads[k].p, n = P.length, q = P[(i + n) % n], e = P[(i + d * 9 + n) % n]; return eye(q.x, q.z, e.x, e.z); };
  const views = { top: on(0, T.stats.top, 1), town: on(1, 40), bridge: on(0, T.X[0].low - 14), bottom: on(0, T.stats.bot - 24) }, start = { at: [top.x, top.h, top.z], w: 8, dir: [0, 0, -1] };
  /* boxes near the walker only: a thousand of them, four hundred metres apart, are no use to anybody */
  let here = [top.x, top.z], cache = [], was = 0; const solids = () => { cache = W.boxes().filter(b => b.max[0] > here[0] - 30 && b.min[0] < here[0] + 30 && b.max[2] > here[1] - 30 && b.min[2] < here[1] + 30); return cache; }; solids();
  return { root, moves: [], play() {}, tick(dt) { was += dt; if (was > .25) { was = 0; W.near(here[0], here[1]); solids(); } W.tick(dt); }, walk(x, z) { here = [x, z]; }, hit: W.hit, get solids() { return cache; }, mouths: [start], views, height: W.height, ownGround: true, town: N, world: W, time(t) { time = t; W.time(t); }, dispose: W.dispose }; }
