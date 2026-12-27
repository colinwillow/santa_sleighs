// What lies behind the free ground, the same as at the end of the street: a dark line of firs, roofs with a few lit windows, and the factory in the north. Flat shapes, about 1,500 triangles, drawn in one go; they stand back when more squares are laid.
import * as T from 'three';
import { Build, rnd } from '../build.js';
const FIR = [0x22332c, 0x2a3f37], WALL = [0x20302a, 0x263a33], ROOF = 0x4c6d62, WARM = 0xe0a63c;
export function horizon(M) {
  const root = new T.Group(), works = new T.Group(), sides = [0, 1, 2, 3].map(k => {
    const B = new Build(), R = rnd(k * 11 + 5), flat = (p, c) => B.poly(p, { c, e: 1, ink: 0, free: 1 });
    // two rows of firs, the front one darker, with gaps in it
    for (const [z, c, n, gap] of [[-34, FIR[1], 46, .1], [-27, FIR[0], 40, .3]]) for (let i = 0; i < n; i++) { if (R() < gap) continue; const x = (i / n - .5) * 150 + R() * 2.5, h = 3.4 + R() * 3.6, w = h * (.2 + R() * .07), y = .2; for (const [a, b, q] of [[0, .5, 1], [.26, .78, .74], [.52, 1, .48]]) flat([[x - w * q, y + a * h, z - i * .004], [x + w * q, y + a * h, z - i * .004], [x + w * .06, y + b * h, z - i * .004], [x - w * .06, y + b * h, z - i * .004]], c); }
    // roofs behind them
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 15 + (R() - .5) * 7, w = 3 + R() * 2.2, h = 4.4 + R() * 2.2, t = h + 1.7 + R() * 1.6, z = -46 - R() * 8, c = WALL[i & 1]; flat([[x - w, 0, z], [x + w, 0, z], [x + w, h, z], [x - w, h, z]], c); flat([[x - w - .5, h - .1, z + .1], [x + w + .5, h - .1, z + .1], [x + w * .4, t, z + .1], [x - w * .4, t, z + .1]], ROOF); flat([[x + w * .1, t - .5, z + .12], [x + w * .1 + .8, t - .5, z + .12], [x + w * .1 + .8, t + 1, z + .12], [x + w * .1, t + 1, z + .12]], c);
      for (const q of [-.6, .15]) if (R() < .5) flat([[x + w * q, h - 1.7, z + .14], [x + w * q + 1, h - 1.7, z + .14], [x + w * q + 1, h - .5, z + .14], [x + w * q, h - .5, z + .14]], WARM); }
    if (!k) { const F = new Build(); F.quad([-20, 7, -140], [12, 7, -140], [12, 28.3, -140], [-20, 28.3, -140], { pl: 'factory', cut: 1, c: 0x7d8078, e: 1, ink: 0 }).box(-60, 40, -1, 7.4, -141, -140.1, { c: 0x1d2a26, e: 1, ink: 0 }); works.add(...F.meshes(M).filter(m => m.geometry.attributes.position.count)); 
      // from the top of the hill one looks down on its foot: a snowy rise with firs on it stands before that (only where the factory has a place of its own, at())
      const N = new Build(), q = rnd(77), fl = (p, c) => N.poly(p, { c, e: 1, ink: 0, free: 1 }), top = (x, h, s) => h + 1.1 * Math.sin(x * .061 + s) + .6 * Math.sin(x * .17 + s * 2) - Math.max(0, Math.abs(x) - 70) * .045;
      for (const [z, h, s, c] of [[-139.6, 8.6, 0, 0x4b7066], [-134, 6.0, 2, 0x66897d], [-128, 3.4, 4, 0x7d9b8d]]) { for (let x = -150; x < 150; x += 10) fl([[x, -6, z], [x + 10, -6, z], [x + 10, top(x + 10, h, s), z], [x, top(x, h, s), z]], c); for (let i = 0; i < 26; i++) { const x = (i / 26 - .5) * 270 + q() * 8, H = 2.6 + q() * 3, w = H * .24, y = top(x, h, s) - .5, k = z + .1; if (q() < .35 || Math.abs(x + 4) < 15 && s < 1) continue; for (const [a, b, u] of [[0, .6, 1], [.4, 1, .66]]) fl([[x - w * u, y + a * H, k], [x + w * u, y + a * H, k], [x, y + b * H, k]], FIR[i & 1]); } }
      works.userData.rise = N.meshes(M).filter(m => m.geometry.attributes.position.count); works.add(...works.userData.rise); works.userData.thin = 27; works.traverse(m => { m.userData.noShadow = 1; }); root.add(works); }
    const g = new T.Group(); g.userData.thin = 27; g.rotation.y = -k * Math.PI / 2; g.add(...B.meshes(M).filter(m => m.geometry.attributes.position.count)); g.traverse(m => { m.userData.noShadow = 1; }); root.add(g); return g; });
  // x: where the factory stands, else before the middle
  return { root, at(b, x) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; sides[0].position.set(cx, 0, b.z0); works.position.set(x ?? cx, 0, b.z0); for (const m of works.userData.rise) m.visible = x !== undefined; sides[1].position.set(b.x1, 0, cz); sides[2].position.set(cx, 0, b.z1); sides[3].position.set(b.x0, 0, cz); } };
}
