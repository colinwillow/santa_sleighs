// What lies around the street, seen from its roofs and through the gaps between the houses: snow, the next streets with their roofs and a few lit windows, firs, hills one behind the other, and the hill the factory stands on.
// Flat and cheap: no ink lines, no outlines, no shadows. Nobody ever gets there. The sleigh and the cars bring their own (assets/cars/fly/space.js) and switch this one off.
import * as T from 'three';
import { Build, rnd } from './build.js';
const WALL = [0x9f9778, 0x8f8c74, 0x7b8a72, 0x8d7a5e, 0x77857a], WARM = 0xe0a83c, FIR = [0x22362e, 0x2a4238], HILL = [0x33584d, 0x2b4d42];
export function land(M) {
  const root = new T.Group(), R = rnd(77), y = -.12, parts = { north: new Build(), west: new Build(), east: new Build(), south: new Build() };
  // o(t) = a place on the way around: along the edge, how far out
  const flat = (B, p, c) => B.poly(p, { c, e: 1, ink: 0 });
  const snow = (B, x0, x1, z0, z1, n, m) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0, n, m); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 }); };
  snow(parts.north, -150, 150, -178, -99, 8, 4); snow(parts.west, -150, -9.6, -99, 60, 4, 6); snow(parts.east, 9.6, 150, -99, 60, 4, 6); snow(parts.south, -150, 150, 60, 130, 6, 2);
  // a plain house: walls, a snowy roof, a chimney, windows towards the street
  const house = (B, x, z, w, d, h, turn, s) => { const e = h + 1.5 + R() * 1.2, o = .45, n = { c: WALL[Math.floor(R() * 5)], t: 'siding', ink: 0 }, r = { c: 0xffffff, t: 'roof', ink: 0 }; B.push(x, y, z, turn ? Math.PI / 2 : 0);
    for (const k of [-1, 1]) { B.quad([k * w, 0, -d], [k * w, 0, d], [k * w, h, d], [k * w, h, -d], n); B.poly([[-w, 0, k * d], [w, 0, k * d], [w, h, k * d], [0, e, k * d], [-w, h, k * d]], n); B.quad([k * (w + o), h - .28, d + o], [k * (w + o), h - .28, -d - o], [0, e, -d - o], [0, e, d + o], r); }
    const ch = (R() - .5) * d, hi = e + .5 + R() * .5; for (const k of [-1, 1]) { B.quad([w * .4 - .3, h, ch + k * .3], [w * .4 + .3, h, ch + k * .3], [w * .4 + .3, hi, ch + k * .3], [w * .4 - .3, hi, ch + k * .3], { c: 0x9a4a38, t: 'brick', ink: 0 }); B.quad([w * .4 + k * .3, h, ch - .3], [w * .4 + k * .3, h, ch + .3], [w * .4 + k * .3, hi, ch + .3], [w * .4 + k * .3, hi, ch - .3], { c: 0x9a4a38, t: 'brick', ink: 0 }); }
    const lit = (a, b, u0, u1) => B.quad(...[[u0, h * .32], [u1, h * .32], [u1, h * .75], [u0, h * .75]].map(([u, v]) => a ? [u, v, b] : [b, v, u]), { pl: 'win', c: 0xffffff, e: 1, ink: 0 });
    // the side that looks at our street, and the gable
    if (R() < .75) { const q = (R() - .5) * d; if (turn) lit(1, s * (d + .03), -1.4, .2); else lit(0, -s * (w + .03), q - .9, q + .9); } if (R() < .6) { if (turn) lit(0, (w + .03), -1, .8); else lit(1, d + .03, -1.5, .4); } B.pop(); };
  for (const s of [-1, 1]) { const B = s < 0 ? parts.west : parts.east; for (const [x, step, far] of [[20.5, 12.4, 0], [33, 13.5, 5], [47, 15.5, 9]]) for (let z = 44 - far; z > -104; z -= step + R() * 3) house(B, s * (x + R() * 2.5), z, 3.5 + R() * .9, 4 + R() * 1.1, 3.1 + R() * .8, R() < .35, s); }
  for (let i = 0; i < 9; i++) house(parts.north, -44 + i * 11 + R() * 3, -121 - R() * 9, 3.8, 4.2, 3.2 + R() * .7, i % 2, 1);
  // firs in loose rows, standing across the look from the street
  const fir = (B, x, z, h, side, c) => { const w = h * (.2 + R() * .07), p = (u, v) => side ? [x, y + v, z + u] : [x + u, y + v, z]; for (const [a, b, k] of [[0, .5, 1], [.26, .78, .74], [.52, 1, .48]]) flat(B, [p(-w * k, a * h), p(w * k, a * h), p(w * .06, b * h), p(-w * .06, b * h)], c); };
  for (const s of [-1, 1]) for (const [x, c, n, gap] of [[58, 0, 30, .25], [66, 1, 34, .12]]) for (let i = 0; i < n; i++) if (R() > gap) fir(s < 0 ? parts.west : parts.east, s * (x + R() * 5), 52 - i * (172 / n) - R() * 3, 4 + R() * 4.5, 1, FIR[c]);
  for (const [z, c, n] of [[-139, 0, 34], [-150, 1, 40]]) for (let i = 0; i < n; i++) { const x = (i / n - .5) * 170 + R() * 3; if (R() < .15) continue; fir(parts.north, x, z - R() * 4, Math.abs(x + 4) < 22 ? 2.4 + R() * 2.2 : 4 + R() * 4, 0, FIR[c]); }
  for (let i = 0; i < 26; i++) fir(parts.south, -80 + i * 6.4 + R() * 3, 84 + R() * 5, 4 + R() * 4.5, 0, FIR[i & 1]);
  // hills: a soft outline, slices from the ground up. at(u) = place along it
  const hill = (B, at, u0, u1, n, h, c) => { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, [x, z] = at(a), [q, k] = at(b); flat(B, [[x, -1, z], [q, -1, k], [q, h(b), k], [x, h(a), z]], c); } };
  const wave = (a, b, s) => u => a + b * (.5 + .3 * Math.sin(u * .043 + s) + .2 * Math.sin(u * .101 + s * 2.3));
  for (const [d, a, b, c, s] of [[176, 5, 12, HILL[0], 1], [168, 2, 9, HILL[1], 4]]) { hill(parts.north, u => [u, -d], -160, 160, 44, wave(a, b, s), c); for (const k of [-1, 1]) hill(k < 0 ? parts.west : parts.east, u => [k * d * .64, u], -178, 130, 36, wave(a, b, s + k + 2), c); hill(parts.south, u => [u, d - 50], -115, 115, 22, wave(a, b, s + 9), c); }
  const B0 = (x, up, h) => { parts.north.push(0, up - y, 0); fir(parts.north, x, -165.6 + R() * .4, h, 0, 0x1f3029); parts.north.pop(); };
  // the factory's own: a paler rise behind it, the dark one it stands on (as high as it always was in the middle), firs down both sides
  const rise = (h, flat0, w) => u => { const k = Math.max(0, 1 - Math.max(0, Math.abs(u + 4) - flat0) / w); return -1 + h * k * k * (3 - 2 * k); };
  hill(parts.north, u => [u, -172], -110, 102, 40, u => rise(12.5, 6, 98)(u) + .5 * Math.sin(u * .17), 0x294a3f);
  const near = rise(8.4, 10, 74); hill(parts.north, u => [u, -166], -88, 80, 44, u => near(u) + .22 * Math.sin(u * .33), 0x1f3029);
  for (let i = 0; i < 34; i++) { const s = i & 1 ? 1 : -1, x = -4 + s * (18 + (i >> 1) * 3.4 + R() * 2), h = 2.6 + R() * 2.6; B0(x, near(x) - .6, h); }
  let n = 0; for (const k in parts) for (const m of parts[k].meshes(M)) { const g = m.geometry, c = g.attributes.position?.count; if (!c || g.attributes.aA) continue; n += c / 3;
    // with an index: whoever goes through the street's triangles (shots, lots, lights) leaves these alone
    // and in stretches, so that what lies behind the camera or beside the picture is left out
    m.userData.noShadow = 1; const P = g.attributes.position, by = new Map(); for (let t = 0; t < c; t += 3) { const z = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3, x = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3, i = k === 'north' || k === 'south' ? Math.floor(x / 100) : Math.floor((z + 100) / 80); let l = by.get(i); if (!l) by.set(i, l = []); l.push(t, t + 1, t + 2); }
    for (const l of by.values()) { const h = new T.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(l); const b = new T.Box3(), v = new T.Vector3(); for (const i of l) b.expandByPoint(v.fromBufferAttribute(P, i)); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new T.Sphere()); const q = new T.Mesh(h, m.material); q.userData.noShadow = 1; root.add(q); } } root.userData.count = n; return root;
}
