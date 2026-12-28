// THE BARE TUBE under a porch roof, a garage, a back door (Colin, Dec 28: "Look at that light, those shitty lights like that under a roof in that kind of green gray").
//   make('yard/tube', null, { long: 1.9, drop: .10, seed: 3 })   its origin is the ceiling, the tube runs along x; hang it with stand(S, A, x, z, yaw, { y }) and call A.step(dt, t)
//   acts.out: 1 = burnt out. It hums from the spot 'hum' with the sound 'bd_tube' (a real tube, credited since the street has it): quiet, 7 m, see street/bed.js
// Two tubes in a cheap dented tray, one end burnt dark; now and then it stutters. Its light is ONE of the painted patches like every porch lamp (kit.js, P.light), greenish white: no light of its own, nothing new per pixel
import * as T from 'three';
export const TUBE = { color: [.77, .99, .91], reach: 3.3, below: .75, glow: 0xe6fff0, dull: 0x8d9a8c, burnt: 0x3a3b30,
  // a stutter every so many seconds, how long, how often in it, how dark it gets; in between it trembles by so much
  every: 6.7, lasts: .55, beats: 31, low: .12, shiver: .05 };
const h1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// 0..1: how bright at this moment. Everything by the clock: nothing to remember, two tubes with different seeds never stutter together
export function flicker(t, seed = 1) {
  const n = Math.floor(t / TUBE.every), u = t - n * TUBE.every - h1(n + seed * 7) * (TUBE.every - TUBE.lasts * 2), long = TUBE.lasts * (.4 + 1.2 * h1(n * 3 + seed));
  if (u > 0 && u < long && h1(n * 5 + seed) > .25) return h1(Math.floor(u * TUBE.beats) + n * 13 + seed) > .45 ? 1 : TUBE.low;
  return 1 - TUBE.shiver * h1(Math.floor(t * 17) + seed);
}
export function tube(P, o = {}) {
  const long = o.long ?? 1.9, drop = o.drop ?? .10, seed = o.seed ?? 3, h = long / 2, y = -drop, TIN = { c: 0xb4b8a2, t: 'metal', ink: .011 }, RUST = { c: 0x74492c, t: 'metal', ink: 0 }, B = P.part('tray', { mat: 'metal' });
  // the tray: four pieces that do not quite line up, somebody hit it with a ladder
  const n = 4, at = i => [-h + long * i / n, i === 2 ? -.016 * (1 + h1(seed)) : 0, i === 2 ? .012 : 0];
  for (let i = 0; i < n; i++) { const [xa, ya, za] = at(i), [xb, yb, zb] = at(i + 1), w = .125, t = .065, L = (x, y1, z1, a, b) => [x, y - .02 + y1 + a, z1 + b], q = (a, b, c, d, k = {}) => B.quad(a, b, c, d, { ...TIN, ...k });
    q(L(xa, ya, za, 0, w), L(xb, yb, zb, 0, w), L(xb, yb, zb, t, w * .72), L(xa, ya, za, t, w * .72)); q(L(xb, yb, zb, 0, -w), L(xa, ya, za, 0, -w), L(xa, ya, za, t, -w * .72), L(xb, yb, zb, t, -w * .72)); q(L(xa, ya, za, t, w * .72), L(xb, yb, zb, t, w * .72), L(xb, yb, zb, t, -w * .72), L(xa, ya, za, t, -w * .72)); q(L(xa, ya, za, 0, -w), L(xb, yb, zb, 0, -w), L(xb, yb, zb, 0, w), L(xa, ya, za, 0, w), { c: 0xd5dcc6, e: .35, ink: .008 }); }
  for (const s of [-1, 1]) { B.box(s * h, s * (h + .035), y - .105, y + .05, -.115, .115, { ...TIN, c: 0x9ba08b }); B.box(s * h * .62 - .012, s * h * .62 + .012, y + .03, 0, -.012, .012, { c: 0x2b2f29, t: 'metal', ink: .006 }); }
  for (const [x, a] of [[-h * .86, .10], [h * .30, .06], [h * .93, .05]]) B.quad([x - a, y - .018, .1262], [x + a, y - .014, .1262], [x + a * .7, y + .016, .1080], [x - a * .8, y + .020, .1065], RUST);
  B.cable([h + .02, y, 0], [h + .42, -.01, -.03], .10, .022, 0, 7, 0x1e211c);
  // glass: what burns, what is dull when it does not, the burnt end which never burns
  const rod = (Q, x0, x1, z, m) => { const g = new T.CylinderGeometry(.029, .029, x1 - x0, 8, 1); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, y - .066, z); Q.add(g, { ink: 0, hull: 1, ...m }); }, dark = .13;
  const on = P.part('on', { mat: 'glass' }), off = P.part('off', { mat: 'glass' }); for (const z of [-.056, .056]) { const x1 = z > 0 ? h - dark : h - .03; rod(on, -h + .03, x1, z, { c: TUBE.glow, e: 2.2 }); rod(off, -h + .03, x1, z, { c: TUBE.dull, e: .25 }); }
  rod(B, h - dark, h - .02, .056, { c: TUBE.burnt, e: .2 }); rod(B, -h, -h + .035, .056, { c: TUBE.burnt, e: .2 }); rod(B, -h, -h + .035, -.056, { c: TUBE.burnt, e: .2 });
  P.light([0, y - TUBE.below, 0], TUBE.reach, TUBE.color); P.spot?.('hum', [0, y, 0]);
  return { acts: { out: { time: .05, move() {} } }, step(dt, t, p, s, L) { const k = s.out.k > .5 ? 0 : flicker(t, seed), b = k > .5; p.on.visible = b; p.off.visible = !b; if (L?.[0]) L[0].k = k; } };
}
