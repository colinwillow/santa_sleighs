// THE TWO PLUGS, far too big, sewn and patched, and the heap of cords they come out of (drawing: images/feedback/push/trailer2/1_plug.jpg). Metres; both lie along x, their middle in the origin, the socket opens to +x, the prongs look to -x
import * as T from 'three';
import { Build, rnd } from '/pieces/corner/build.js';
import { group } from '/pieces/town/karen_things.js';
const CLOTH = 0xd8cda8, DARK = 0x4b4438, RED = 0xa8402e, BRASS = 0xc89a3c, CORD = 0xa3432f;
export const PLUG = { r: .20, l: .46, prong: .17 };
// round along x from a to b, ra and rb its radius there
const round = (B, a, b, ra, rb, o, n = 14) => { const g = new T.CylinderGeometry(rb, ra, b - a, n); g.rotateZ(-Math.PI / 2); g.translate((a + b) / 2, 0, 0); return B.add(g, { hull: 1, ink: 0, ...o }); };
function shell(B, s) { const { r, l } = PLUG; /* s = +1: its open end looks to +x */ const X = (a, b, ra, rb, o, n) => s > 0 ? round(B, a, b, ra, rb, o, n) : round(B, -b, -a, rb, ra, o, n);
  X(-l * .5, l * .30, r * .80, r * 1.0, { c: CLOTH, t: 'cloth' }); X(-l * .72, -l * .5, r * .42, r * .80, { c: CLOTH, t: 'cloth' }); X(l * .30, l * .5, r * 1.06, r * 1.06, { c: DARK, gloss: .2 }); X(-l * .86, -l * .70, r * .36, r * .40, { c: DARK }, 9);
  // a patch on the front, stitches round it, one seam all the way
  const P = (a, w, c, e) => { const k = 6, q = []; for (let i = 0; i <= k; i++) { const u = a - w / 2 + w * i / k; q.push(u); } const rr = r * .97, h0 = -l * .22 * s + e, h1 = h0 + l * .30; for (let i = 0; i < k; i++) { const f = (u, x) => [x, Math.sin(u) * rr, Math.cos(u) * rr]; const A = [f(q[i], h0), f(q[i], h1), f(q[i + 1], h1), f(q[i + 1], h0)]; B.quad(...A, { c, t: 'cloth', ink: 0 }); } for (let i = 0; i <= k; i++) for (const x of [h0, h1]) B.seg([x - .014, Math.sin(q[i]) * rr * 1.01, Math.cos(q[i]) * rr * 1.01], [x + .014, Math.sin(q[i]) * rr * 1.01, Math.cos(q[i]) * rr * 1.01], .005); };
  P(s > 0 ? .35 : .55, 1.0, s > 0 ? RED : 0x54705f, 0);
  for (let i = 0; i < 9; i++) { const x = (-l * .46 + i * l * .085) * s; B.seg([x, r * .93 * Math.sin(1.25), r * .93 * Math.cos(1.25)], [x + .012, r * .97 * Math.sin(1.42), r * .97 * Math.cos(1.42)], .006); } }
export function plugs(mats) {
  const { r, l, prong } = PLUG, A = new Build(), Z = new Build(), D = rnd(5), H = new Build();
  shell(A, 1); round(A, l * .495, l * .505, r * .86, r * .86, { c: 0x24211c, hull: 0 }); for (const [y, z] of [[.08, 0], [-.05, .08], [-.05, -.08]]) A.box(l * .5, l * .5 + .006, y - .035, y + .035, z - .016, z + .016, { c: 0x080806, ink: 0 });
  shell(Z, -1); for (const [y, z] of [[.08, 0], [-.05, .08], [-.05, -.08]]) Z.box(-l * .5 - prong, -l * .5, y - .028, y + .028, z - .011, z + .011, { c: BRASS, gloss: .7, ink: .008 });
  // the cords: thick, from the heap and away along the wall
  A.pipe([[-l * .8, 0, 0], [-l * 1.05, -.06, .03], [-l * 1.5, -r + .05, .10], [-l * 2.2, -r + .05, -.05], [-l * 2.9, -r + .08, .05]], .045, { c: CORD, ink: 0, hull: 1 }, 7);
  Z.pipe([[l * .8, 0, 0], [l * 1.05, -.05, -.05], [l * 1.5, -r + .05, -.12], [l * 2.4, -r + .06, -.25], [l * 3.6, -r + .04, -.2], [l * 5.2, -r - .08, -.4]], .045, { c: CORD, ink: 0, hull: 1 }, 7);
  // the heap: middle in the origin, on the ground
  const cs = [0x8a4a34, 0x5d6b4a, 0xb07a36, 0x6b5238, 0xa3432f, 0x4d5a55]; for (let i = 0; i < 46; i++) { const a = D() * 6.28, q = D() ** .7 * .62, h = .06 + (1 - q / .66) * .50 * D(), R = .14 + D() * .24, t = D() * 1.2 - .6, P = []; for (let k = 0; k <= 7; k++) { const u = a + k / 7 * (3.2 + D() * .4), x = Math.cos(a) * q + Math.cos(u) * R, z = Math.sin(a) * q + Math.sin(u) * R; P.push([x, Math.max(.03, h + Math.sin(u * 1.3 + i) * .07 + t * Math.cos(u) * R * .5), z]); } H.pipe(P, .020 + D() * .010, { c: cs[i % 6], ink: 0, hull: 1 }, 5); }
  for (let i = 0; i < 11; i++) { const a = i * 2.4, q = .15 + (i % 4) * .15, h = .56 - q * .62; H.push(Math.cos(a) * q, Math.max(.05, h), Math.sin(a) * q, D() * 6, (D() - .5) * .9, (D() - .5) * .9); H.box(-.13, .13, -.025, .03, -.045, .045, { c: [0xd8cda8, 0xc79a35, 0xb9ae90][i % 3], t: 'paint', ink: .008 }); for (const x of [-.07, 0, .07]) H.box(x - .018, x + .018, .03, .034, -.018, .018, { c: 0x1c1a16, ink: 0 }); H.pop(); }
  return { left: group(A, mats), right: group(Z, mats), heap: group(H, mats) };
}
