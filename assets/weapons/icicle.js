// ICICLE SPEAR: the longest icicle from the gutter, tied to a snow shovel's handle with an old scarf and a string of lights. Hard, and gone after one throw.
// `fire`: a thrust, and the ice breaks off and flies. `reload`: a new one grows out of the socket, knot by knot.
// Sounds needed: ice crack, long glassy ring, creaking frost while it grows. Effects needed: splinters where it hits, cold breath at `muzzle`.
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
import { C, pl, post, ball, strap, bolts, at, over, hump, once } from './bits.js';
const iron = { c: 0x94917a, t: 'metal' }, wood = { c: 0xa87848, t: 'wood' }, X = Math.PI / 2;
// an icicle upward along y: knots where the water ran, ridges, a point. Two tones, no glass
export function icicle(B, x, z, y0, len, r, seed, sides = 7, n = 8, lean = 0) {
  const R = rnd(seed), P = []; for (let i = 0; i <= n; i++) { const u = i / n, k = r * (1 - u) ** .8 * (i % 2 ? .86 : 1.12) + .001; P.push(Array.from({ length: sides }, (_, j) => { const a = j / sides * 6.28318 + u * .5, q = k * (.85 + R() * .3); return [x + Math.cos(a) * q + lean * u * u, y0 + len * u + (i && i < n ? (R() - .5) * len * .03 : 0), z + Math.sin(a) * q]; })); }
  const g = new T.BufferGeometry(), v = [], h = []; for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = P[i][j], b = P[i][(j + 1) % sides], c = P[i + 1][(j + 1) % sides], d = P[i + 1][j], t = (R() < .3 ? h : v); t.push(...a, ...c, ...b, ...a, ...d, ...c); }
  for (const [t, c, gl] of [[v, 0x9cc4bc, 1], [h, 0xdcead8, .4]]) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(t), 3)); q.setAttribute('uv', new T.BufferAttribute(new Float32Array(t.length / 3 * 2), 2)); q.computeVertexNormals(); B.add(q, { c, hull: 1, ink: 0, gloss: gl, rim: .5, e: .12 }); }
  for (let j = 0; j < sides; j += 3) B.path(P.slice(0, n).map(p => p[j]), .0032, 0x4f7f7a, .001);
}
export function spear(P) {
  const B = P.part('staff', { mat: 'wood', hp: 40 }), H = .92;
  // the shovel's own handle: a D of iron with a wooden bar, then the long shaft, wrapped where he holds it
  B.pipe([[-.02, .17, 0], [-.075, .12, 0], [-.075, .03, 0]], .016, iron, 6); B.pipe([[.02, .17, 0], [.075, .12, 0], [.075, .03, 0]], .016, iron, 6); { const g = new T.CylinderGeometry(.025, .025, .17, 9); g.rotateZ(X); g.translate(0, .03, 0); B.add(g, { c: C.red, t: 'wood', hull: 1, ink: 0 }); }
  post(B, 0, 0, .13, .22, .036, iron, 9); post(B, 0, 0, .2, H, .031, wood, 9); for (const [y0, n] of [[.27, 5], [.55, 4]]) for (let i = 0; i < n; i++) { const g = new T.CylinderGeometry(.04, .043, .03, 9); g.rotateZ(i % 2 ? .1 : -.08); g.translate(0, y0 + i * .027, 0); B.add(g, { c: i % 2 ? 0x8a4636 : 0x9c5040, t: 'cloth', hull: 1, ink: 0 }); }
  // the socket: a jelly tin, cut open and hammered round the ice
  post(B, 0, 0, H - .13, H + .05, .05, { c: 0xa9a48c, t: 'metal' }, 10, .078, true); for (const y of [H - .09, H + .0]) post(B, 0, 0, y, y + .022, .062 + (y - H + .09) * .18, { c: C.brass, t: 'metal' }, 10, .066 + (y - H + .09) * .18, true); bolts(B, [[0, H - .04, .066], [0, H - .04, -.066]], .011);
  // scarf knotted under it, two ends that hang
  strap(B, [[.05, H - .16, .02], [0, H - .15, .055], [-.05, H - .16, .02], [-.03, H - .17, -.045], [.04, H - .16, -.04], [.055, H - .16, .015]], .055, .012, { c: 0xb0483a, t: 'cloth' }, [0, 1, 0]); ball(B, .045, H - .16, .04, .028, { c: 0xb0483a, t: 'cloth' }, 7, 5);
  const S = P.part('ends', { at: [.05, H - .16, .045], parent: 'staff', mat: 'cloth', hp: 2 }); for (const [a, l] of [[.25, .2], [-.12, .16]]) { strap(S, [[0, 0, 0], [a * .16, -l * .5, .02], [a * .3, -l, .008]], .05, .008, { c: 0xb0483a, t: 'cloth' }, [1, 0, 0]); strap(S, [[a * .24, -l * .78, .0165], [a * .27, -l * .9, .0125]], .053, .011, { c: 0xe0d0aa, t: 'cloth' }, [1, 0, 0]); }
  // lights round the shaft, up into the ice
  { const w = []; for (let i = 0; i <= 18; i++) { const u = i / 18, a = u * 15; w.push([Math.cos(a) * (.04 + .042 * Math.max(0, u - .6)), .66 + u * .3, Math.sin(a) * (.04 + .042 * Math.max(0, u - .6))]); } B.path(w, .008, 0x24382c, 0); for (const [i, c] of [[2, 0xffc04a], [6, 0xe0523a], [10, 0x7fc48a], [14, 0xffc04a]]) ball(B, w[i][0] * 1.35, w[i][1], w[i][2] * 1.35, .017, { c, e: .85, hull: 1, gloss: 1 }, 6, 4, [1, 1.4, 1]); }
  const I = P.part('ice', { at: [0, H, 0], parent: 'staff', mat: 'glass', hp: 5 }); icicle(I, 0, 0, .035, .7, .074, 4); icicle(I, .045, .02, .035, .27, .034, 8, 5, 4, .03); icicle(I, -.04, .03, .035, .2, .03, 12, 5, 4, -.02); icicle(I, -.01, -.045, .035, .16, .028, 15, 5, 3, 0);
  const r = P.part('stub', { at: [0, H, 0], parent: 'staff', mat: 'glass', hp: 0 }); icicle(r, 0, 0, .03, .06, .06, 21, 6, 2);
  P.round(0, 0, .07, 0, 1.6); P.spot('grip', [0, .33, 0]); P.spot('second', [0, .6, 0]); P.spot('muzzle', [0, H + .68, 0]); P.spot('strapA', [0, .24, -.04]); P.spot('strapB', [0, .74, -.04]);
  let s = 0, v = 0;
  return { acts: { stow: { time: .4, move(k, p) { p.ice.scale.set(1 - .3 * k, 1 - .72 * k, 1 - .3 * k); } }, fire: { time: .5, move() {} }, reload: { time: 1.1, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k, r = st.reload.k, away = f > .22; if (r > .95) st.fire.k = st.fire.to = 0; once(st, 'reload');
      const go = st.fire.to ? hump(f, 0, .16, .24, .7) : 0; p.staff.position.y = .28 * go; v += ((go - s) * 160 - v * 9) * Math.min(dt, .03); s += v * Math.min(dt, .03); p.ends.rotation.x = -.9 * s + Math.sin(t * 2.1) * .05; p.ends.rotation.z = Math.sin(t * 1.6) * .06;
      if (st.stow.k) { p.ice.visible = true; p.stub.visible = false; return; }
      // grown in three pushes, each one a little too far
      if (r > 0) { const e = [0, 1, 2].reduce((q, i) => q + over(at(r, .05 + i * .28, .28 + i * .28), 2) / 3, 0); p.ice.visible = r > .05; p.ice.position.y = H; p.ice.scale.set(.45 + .55 * e, Math.max(.02, e), .45 + .55 * e); p.stub.visible = r < .4; }
      else { p.ice.scale.set(1, 1, 1); p.ice.visible = !away || f < .98; p.ice.position.y = H + (away ? (f - .22) * 7 : 0); p.ice.rotation.y = away ? f * 5 : 0; p.stub.visible = away; } } };
}
