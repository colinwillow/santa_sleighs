// THE MANHOLES STEAM (street.html?town=3). The lids are painted into the road (look.js); here is what rises from them: puffs from the sheet of his cigar's smoke, all of them together one draw.
//   const M = steam(scene);  M.at([[x, z], ...]) where the lids are;  M.step(dt, p) once a frame, p = his feet
import { puffs } from '../../../assets/weapons/puffs.js';
import * as T from 'three';
// holes: so many of the nearest steam, each: puffs to a hole, far: metres, life: seconds from the lid to nothing, up: metres it rises, wide: half width at its largest, lean: metres the wind carries it
export const STEAM = { holes: 3, each: 7, far: 46, life: 5.2, up: 2.5, wide: .46, lean: .9 };
const ONE = [.52, .62, .56], OLD = [.30, .41, .37];
// a hole may be smaller: [x, z, how large] (the pond with the ducks)
export function steam(scene) {
  const L = STEAM, N = L.holes * L.each, m = puffs(N, ONE), a = new T.Matrix4(), c = m.instanceColor.array; let all = [], near = [], tick = 0, t = 0; m.name = 'steam'; m.renderOrder = 4; m.visible = false; scene.add(m);
  return { root: m, get list() { return all; }, at(l) { all = l; tick = 0; },
    step(dt, p) { t += dt; if ((tick -= dt) <= 0) { tick = .3; const l = all.map(h => [Math.hypot(h[0] - p.x, h[1] - p.z), h]).filter(q => q[0] < L.far).sort((x, y) => x[0] - y[0]).slice(0, L.holes).map(q => q[1]); /* whoever steamed already keeps its place, or its cloud would jump */ near = [0, 1, 2].slice(0, L.holes).map(i => l.includes(near[i]) ? near[i] : null); for (const h of l) if (!near.includes(h)) near[near.indexOf(null)] = h; }
      m.visible = near.some(h => h); if (!m.visible) return;
      for (let i = 0; i < N; i++) { const h = near[Math.floor(i / L.each)], k = i % L.each; if (!h) { m.setMatrixAt(i, a.makeScale(0, 0, 0)); continue; } const s = Math.abs(Math.sin(k * 12.9 + h[0] * 7.1 + h[1] * 3.3)), f = (t / L.life + k / L.each + s * .06) % 1, gust = .75 + .25 * Math.sin(t * .7 + h[1]), r = (h[2] || 1) * L.wide * (.22 + .78 * Math.sqrt(f)) * (1 - f * f * f * .55) * Math.min(1, f * 9) * (.75 + .5 * s);
        a.makeScale(r, r, r).setPosition(h[0] + (s - .5) * .3 + Math.sin(f * 6 + t * .6 + k) * .16 * f + L.lean * gust * f * f, .08 + (h[2] || 1) * L.up * f * (.8 + .4 * s), h[1] + (s - .5) * .2 + Math.cos(f * 5 + k) * .12 * f); m.setMatrixAt(i, a); m.age[i] = .12 + f * .86; for (let q = 0; q < 3; q++) c[i * 3 + q] = ONE[q] + (OLD[q] - ONE[q]) * f; }
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.aged(); } };
}
