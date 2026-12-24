// FIVE SLEDDING TRACKS at full size: pick one with the buttons, walk it. The town will grow on the one Colin likes. How: docs/areas/layout.md
import { THREE } from '../../_kit/kit.js';
import { IDEAS, track, lookout } from '../_lib/track.js';
import { world, eye, load } from '../_lib/world.js';
import { SEEDS, LOOK } from '../_lib/seeds.js';
export async function make(ctx = {}) { const low = ctx.quality === 'LOW'; await load(low); const root = new THREE.Group(), names = Object.fromEntries(Object.keys(SEEDS).map(k => [IDEAS[k].name, k])); let T = null, W = null, mouths = [], views = {};
  const height = (x, z, y = 1e9) => { const q = T.nearest(x, z, q => Math.abs(q.h - y) < 3 || y > 1e8), on = q && q.d < 4.6 ? q.q : null; if (on && (on.on === 'bridge' || on.on === 'lid' || on.on === 'tunnel')) return on.h; return T.land(x, z, y > T.land(x, z) + 3); };
  function set(k) { if (W) { root.remove(W.root); W.dispose(); } T = track(k, SEEDS[k]); W = world(T, { low }); root.add(W.root); const [N, S] = W.ends, m = W.mid, i = LOOK[k] ?? lookout(T, [{ x: S.x, y: S.y + 26, z: S.z, w: 14 }, { x: N.x, y: N.y + 24, z: N.z, w: 3 }, ...(m ? [{ x: m.x, y: m.y + 26, z: m.z, w: 16 }] : [])]), at = j => T.p[(j % T.n + T.n) % T.n], q = at(i), a = at(T.stats.top), v = (j, d) => { const e = eye(T, j, d); return { eye: e.eye, look: e.look }; };
    mouths.splice(0, 9, { at: [q.x, q.h, q.z], w: 8, dir: [-q.dx, 0, -q.dz] }); for (const k in views) delete views[k]; Object.assign(views, { lookout: v(i, 1), top: v(T.stats.top + 4, 1), bottom: v(T.stats.bot - 6, 1) }); T.X.forEach((c, n) => { views['crossing ' + (n + 1)] = v(c.low - 10, 1); }); void a; }
  set('braid');
  return { root, moves: Object.keys(names), play(m) { set(names[m] || 'braid'); }, tick() {}, hit() {}, solids: [], mouths, views, height, ownGround: true, get track() { return T; }, dispose() { W.dispose(); } }; }
