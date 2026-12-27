// Drawn fire: tongues of four colours one before the other, three drawings that take turns, so it is alive at every step of the film.
import * as T from 'three';
import { Build } from '../../pieces/corner/build.js';
import { limb } from '../../assets/yard/util.js';
export function plume(M, l, w, seed = 1) {
  const g = new T.Group(); g.userData.v = []; let h = 0; const r = () => { h = (h * 16807) % 2147483647; return h / 2147483647; };
  for (let v = 0; v < 3; v++) { const G = new T.Group(); h = 911 + seed * 71 + v * 1301; [[1, 0xd8431f, 17], [.78, 0xf47a26, 14], [.56, 0xffb545, 10], [.36, 0xfff0b8, 7]].forEach(([k, c, n], b) => { const B = new Build(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r(), q = i % 3 ? .55 + r() * .45 : .25, R = w * k * q, L = l * (.45 + .55 * k) * (.45 + r() * .55), W = w * k * (.34 + r() * .26), x = Math.cos(a), y = Math.sin(a), P = [], D = [], cu = (r() - .5) * .5, cv = (r() - .5) * .5 + .12; for (let j = 0; j <= 6; j++) { const f = j / 6, o = R * (.7 + 1.1 * Math.sin(Math.min(1, f * 1.4) * 1.57) - .5 * f), wv = Math.sin(f * 5 + a * 2 + v * 2.1) * .12 * w * f * 3; P.push([x * o + cu * f * f * w * 2.2 + wv, y * o + cv * f * f * w * 2.8 + wv * .6, -L * f]); D.push(Math.max(.003, W * [.72, 1, 1.02, .84, .56, .28, .01][j])); } limb(B, P, D, { c, e: 1, hull: 0 }, 7); }
      /* flecks that have come loose */
      if (b < 3) for (let i = 0; i < 7; i++) { const a = r() * 6.28, z = -l * (.7 + r() * .55), R = w * (.3 + r() * 1.0), s = .02 + r() * .05; limb(B, [[Math.cos(a) * R, Math.sin(a) * R + .15 * w, z], [Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05 + .2 * w, z - s * 3], [Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1 + .28 * w, z - s * 7]], [.004, s, .004], { c, e: 1, hull: 0 }, 5); }
      const o = B.meshes(M); o.forEach(m => { const q = m.material.clone(); q.uniforms = m.material.uniforms; q.polygonOffset = true; q.polygonOffsetFactor = 0; q.polygonOffsetUnits = -4000 * b; m.material = q; m.renderOrder = b; G.add(m); }); }); G.visible = !v; g.add(G); g.userData.v.push(G); }
  g.userData.at = n => g.userData.v.forEach((q, i) => { q.visible = i === n % 3; }); return g;
}
