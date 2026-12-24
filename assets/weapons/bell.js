// BELL HAMMER: a church bell on a stick. `fire`: the blow, the tongue flies forward and the whole bell shivers. `reload`: the bow is a winder, it pulls the tongue back until it clicks.
// Folded it is a hand bell with a bow: the handle slides up into the bell. Sounds needed: deep cracked bell, with a second lower note when it hits somebody; ratchet for the bow. Effects needed: ring of sound at `muzzle`.
import * as T from 'three';
import { C, pl, rod, post, ring, ball, lathe, strap, bow, bolts, at, over, hump, once } from './bits.js';
const X = Math.PI / 2, brass = { c: 0xe6ac54, t: 'metal', e: .1 }, dark = { c: 0x8a6430, t: 'metal', e: .12 }, Y = .93;
export function bellHammer(P) {
  const H = P.part('bell', { at: [0, Y, 0], mat: 'metal', hp: 60 });
  // the handle: wood above, red leather with a cord crossed over it below, a brass cap. Thick, for big gloves
  const B = P.part('handle', { at: [0, -Y, 0], parent: 'bell', mat: 'wood', hp: 40 }); post(B, 0, 0, 0, .075, .058, brass, 12); post(B, 0, 0, .075, .085, .062, brass, 12); post(B, 0, 0, .085, .43, .044, { c: 0xa53c2c, t: 'cloth', gloss: 0 }, 10); post(B, 0, 0, .43, .455, .053, { c: 0x7c2c20, t: 'cloth', gloss: 0 }, 10); post(B, 0, 0, .455, .8, .04, { c: C.wood, t: 'wood', gloss: 0 }, 9, .044); ring(B, 0, .037, .056, .024, .006, dark, 10, 4);
  for (const s of [-1, 1]) B.path(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 6.283 * 2 * s, y = .1 + i / 32 * .32; return [Math.sin(a) * .0465, y, Math.cos(a) * .0465]; }), .006, 0x4a1c14, .001); for (const [x, y] of [[.01, .5], [-.012, .56], [.004, .64]]) B.seg([x, y, .043], [x + .004, y + .06, .043], .004);
  // the bell, mouth to +z
 H.push(0, 0, 0, 0, X); const prof = [[.232, .33], [.24, .305], [.208, .245], [.191, .15], [.182, .0], [.173, -.13], [.152, -.185], [.095, -.215], [.03, -.225], [.001, -.235]].map(([r, y]) => [r, y]); lathe(H, [...prof].reverse(), brass, 22); lathe(H, [[.232, .33], [.214, .322], [.184, .24], [.172, .1], [.16, -.1], [.001, -.13]], { ...dark, hull: 0 }, 18);
  for (const [r, y, w] of [[.194, .15, .009], [.178, -.09, .009], [.226, .28, .008]]) { const g = new T.TorusGeometry(r, w, 4, 22); g.rotateX(X); g.translate(0, y, 0); H.add(g, { c: 0xe0b45c, t: 'metal', ink: 0, hull: 0, gloss: .4 }); }
  // the snowflakes run round it as a band
  { const n = 22, pos = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; for (const [r, y, w] of [[.1835, -.07, 0], [.2, .125, 1]]) { pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push((i / n * 2) % 1 || (i ? 1 : 0), w); } }
    const P2 = [], U2 = []; for (let i = 0; i < n; i++) { const q = [0, 1, 2, 3].map(j => pos.slice((i * 2 + j) * 3, (i * 2 + j) * 3 + 3)), h = i % (n / 2), u = [h / (n / 2), (h + 1) / (n / 2)], c = [[u[0], .25], [u[0], .78], [u[1], .25], [u[1], .78]]; for (const j of [0, 1, 2, 2, 1, 3]) { P2.push(...q[j]); U2.push(...c[j]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P2), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U2), 2)); g.computeVertexNormals(); H.add(g, pl('band', { gloss: .3 })); }
  H.pop();
  // the collar that holds bell and stick together, bolted from both sides
  post(H, 0, 0, -.25, -.165, .06, { c: 0x8f8a74, t: 'metal' }, 10, .078); for (const s of [-1, 1]) bolts(H, [[s * .066, -.205, .02], [s * .066, -.205, -.02]], .012); for (const [a, l] of [[.6, .1], [2.4, .07], [4.4, .08]]) H.path([[Math.sin(a) * .24, Math.cos(a) * .24, .31], [Math.sin(a + .06) * .213, Math.cos(a + .06) * .213, .26], [Math.sin(a - .02) * .207, Math.cos(a - .02) * .207, .31 - l * .8]], .005, undefined, .002);
  const K = P.part('tongue', { at: [0, 0, -.1], parent: 'bell', mat: 'metal', hp: 10 }); rod(K, 0, 0, 0, .36, .02, { c: 0x8a6428, t: 'metal' }, 7); ball(K, 0, 0, .4, .075, brass, 12, 8); ball(K, 0, 0, .475, .022, brass, 7, 5);
  const W = P.part('bow', { at: [0, .16, -.06], parent: 'bell', mat: 'cloth', hp: 2 }); post(W, 0, 0, 0, .05, .02, brass, 7); W.push(0, .07, 0, 0, -.75); bow(W, .21, { c: 0xc0452f }, false); W.pop();
  P.round(0, 0, .12, 0, 1.2); P.spot('grip', [0, .2, 0]); P.spot('second', [0, .6, 0]); P.spot('muzzle', [0, Y, .34]); P.spot('strapA', [0, .12, -.06]); P.spot('strapB', [0, .72, -.05]);
  let s = 0, v = 0;
  return { acts: { stow: { time: .4, move() {} }, fire: { time: .55, move() {} }, reload: { time: .8, move() {} } },
    step(dt, t, p, st) { const f = st.fire.k, r = st.reload.k; once(st, 'fire', 'reload'); const d = Math.min(dt, .03); v += ((f > .12 && f < .22 ? 900 : 0) - s * 700 - v * 4) * d; s += v * d; s = Math.max(-1, Math.min(1, s)); const e = over(1 - st.stow.k, 1.7), g = .55 + .45 * e, h = .3 + .7 * e; p.bell.scale.set(g * (1 - s * .09), g * (1 + s * .09), g); p.handle.scale.y = h; p.handle.position.y = -(Y - .8 + .8 * h); p.bell.position.y = g * (Y - .8 + .8 * h); p.tongue.position.z = -.1 + .15 * hump(f, .08, .2, .5, 1) - .05 * hump(r, 0, .85, .9, .95) + Math.sin(r * 90) * .003 * (r > 0 && r < .85 ? 1 : 0); p.tongue.rotation.set(Math.sin(t * 1.7) * .02 + s * .1, Math.sin(t * 1.3) * .02, 0); p.bow.rotation.y = 12.566 * at(r, 0, .85); } };
}
