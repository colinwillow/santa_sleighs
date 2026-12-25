// How a house takes its present in, and what lies before the door: a mat, a long arm, a dog's flap, a letterbox far too small, and the wires up to the chimney whose bulbs only come on for whoever climbs up there. Moved by deliver.js.
import * as T from 'three';
import { bulbs } from './bulbs.js';
const INK = .011, SKIN = 0xc98f6a, DARK = 0x14201b;
const tube = (B, a, b, r0, r1, o, n = 9) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(), g = new T.CylinderGeometry(r1, r0, l, n, 1); g.translate(0, l / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return B.add(g, { hull: 1, ink: 0, ...o }); };
const ball = (B, x, y, z, r, o, sx = 1, sy = 1, sz = 1) => { const g = new T.SphereGeometry(r, 9, 7); g.scale(sx, sy, sz); g.translate(x, y, z); return B.add(g, { hull: 1, ink: 0, ...o }); };
// coir, worn through where people stand
export function mat(P) {
  const B = P.part('mat', { mat: 'cloth' }), o = { c: 0x8a6a3c, t: 'cloth', ink: .012 }; B.box(-.46, .46, 0, .03, -.27, .27, o); B.quad([-.4, .032, .21], [.4, .032, .21], [.4, .032, -.21], [-.4, .032, -.21], { c: 0x6b4a2a, t: 'cloth', ink: .008 }); B.poly([[-.2, .034, .1], [.02, .034, .14], [.2, .034, .06], [.12, .034, -.1], [-.12, .034, -.12]], { c: 0x4d3a26, t: 'cloth', ink: 0 });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) B.seg([s * .46, .015, -.24 + i * .068], [s * (.52 + .02 * (i % 3)), .008, -.245 + i * .07], .012, 0x8a6a3c, 0);
  P.box(-.46, .46, 0, .03, -.27, .27);
}
// a very long arm in a knitted sleeve, along z, the hand at the end; act 'grab' closes the fingers
export function arm(P, { knit = 0x9c4a2c, cuff = 0xd8c08a, skin = SKIN, long = 1.7 } = {}) {
  const B = P.part('arm', { mat: 'cloth' }), w = { c: knit, t: 'cloth' }; tube(B, [.06, -.04, -.1], [.02, .05, long * .5], .085, .075, w); tube(B, [.02, .05, long * .5], [0, 0, long - .24], .078, .066, w); ball(B, .02, .05, long * .5, .08, w); for (let i = 0; i < 3; i++) { const z = long * (.18 + i * .22); tube(B, [.045 - i * .015, .0 + i * .015, z], [.043 - i * .015, .003 + i * .015, z + .07], .089 - i * .003, .088 - i * .003, { c: cuff, t: 'cloth' }); }
  tube(B, [0, 0, long - .27], [0, 0, long - .19], .082, .082, { c: cuff, t: 'cloth' }); tube(B, [0, 0, long - .2], [0, -.005, long - .08], .034, .042, { c: skin, t: 'paint' }); ball(B, 0, -.005, long - .03, .07, { c: skin, t: 'paint' }, 1.05, .5, 1.05);
  for (let i = 0; i < 4; i++) { const F = P.part('finger' + i, { parent: 'arm', at: [-.055 + i * .037, 0, long + .02], rot: [0, (i - 1.5) * .14, 0] }); tube(F, [0, 0, -.01], [0, .012, .09], .019, .017, { c: skin, t: 'paint' }, 6); tube(F, [0, .012, .09], [0, -.03, .165], .017, .011, { c: skin, t: 'paint' }, 6); ball(F, 0, .012, .09, .02, { c: skin, t: 'paint' }); }
  const D = P.part('thumb', { parent: 'arm', at: [.065, -.005, long - .05], rot: [0, .9, 0] }); tube(D, [0, 0, 0], [0, -.03, .11], .022, .014, { c: skin, t: 'paint' }, 6);
  return { acts: { grab: { time: .22, move(k, p) { for (let i = 0; i < 4; i++) p['finger' + i].rotation.x = -.35 + k * 1.25; p.thumb.rotation.x = .1 + k * .7; } } } };
}
// a dog's flap low in a door (origin: middle of its lower edge, on the leaf); act 'open' lifts it; 'dog' is the nose that comes through, act 'bite' shuts its mouth
export function flap(P) {
  const B = P.part('frame', { mat: 'metal' }), o = { c: 0x9a8c62, t: 'metal', ink: INK }; for (const s of [-1, 1]) B.box(s * .235 - .03, s * .235 + .03, 0, .52, 0, .035, o); B.box(-.265, .265, .5, .56, 0, .04, o); B.box(-.265, .265, -.02, .03, 0, .035, o); B.quad([-.21, .02, .012], [.21, .02, .012], [.21, .5, .012], [-.21, .5, .012], { c: DARK, e: 1, ink: 0 }); for (const x of [-.235, .235]) for (const y of [.06, .46]) B.seg([x - .01, y, .038], [x + .01, y, .038], .018, 0x2a2418, 0);
  const F = P.part('flap', { parent: 'frame', at: [0, .5, .02], mat: 'cloth' }); F.box(-.2, .2, -.475, 0, -.004, .012, { c: 0x5a3a26, t: 'cloth', ink: INK }); F.path([[-.12, -.3, .014], [-.05, -.42, .014]], .01, 0x2d1c12, 0); F.path([[-.02, -.26, .014], [.03, -.4, .014]], .01, 0x2d1c12, 0); F.path([[.08, -.3, .014], [.12, -.38, .014]], .01, 0x2d1c12, 0);
  const D = P.part('dog', { parent: 'frame', at: [0, .2, -.5], mat: 'cloth' }), fur = { c: 0x6a5138, t: 'cloth' }, g = new T.BoxGeometry(.24, .15, .36); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { p.setX(i, p.getX(i) * .72); p.setY(i, p.getY(i) * .74 + .006); } g.computeVertexNormals(); } g.translate(0, .07, .12); D.add(g, { ...fur, ink: INK }); ball(D, 0, .125, .3, .05, { c: 0x191512, gloss: 1 }, 1.3, .85, .8); D.box(-.17, .17, -.06, .28, -.3, -.04, { ...fur, ink: INK }); for (const s of [-1, 1]) { D.box(s * .1 - .035, s * .1 + .035, .005, .035, .04, .27, { c: 0x4a3626, t: 'cloth', ink: .008 }); D.poly([[s * .085 - .018, .0, .285], [s * .085, -.05, .285], [s * .085 + .018, 0, .285]], { c: 0xe8dcb4, ink: .006 }); for (let i = 0; i < 2; i++) D.seg([s * .09, .05 + i * .03, .26], [s * .22, .035 + i * .06, .3], .006, 0x191512, 0); }
  const J = P.part('jaw', { parent: 'dog', at: [0, -.01, -.04], mat: 'cloth' }); J.box(-.075, .075, -.055, -.01, 0, .29, { ...fur, c: 0x574029, ink: INK }); J.box(-.05, .05, -.012, 0, .03, .27, { c: 0xa5493c, t: 'paint', ink: 0 });
  return { acts: { open: { time: .16, move(k, p) { p.flap.rotation.x = -k * 1.35; } }, bite: { time: .12, move(k, p) { p.jaw.rotation.x = .55 * (1 - k); } } } };
}
// a letterbox for letters, and thin ones
export function slot(P) {
  const B = P.part('plate', { mat: 'metal' }), o = { c: 0xb08a3c, t: 'metal', ink: INK, gloss: 1 }; B.box(-.2, .2, -.075, .085, 0, .022, o); B.quad([-.155, -.04, .024], [.155, -.04, .024], [.155, .035, .024], [-.155, .035, .024], { c: DARK, e: 1, ink: .01 }); for (const s of [-1, 1]) B.seg([s * .18 - .008, 0, .026], [s * .18 + .008, .006, .026], .014, 0x2a2418, 0);
  const F = P.part('lid', { parent: 'plate', at: [0, .045, .026], mat: 'metal' }); F.box(-.165, .165, -.09, .01, -.004, .008, { ...o, c: 0xc49c4a }); return { acts: { open: { time: .12, move(k, p) { p.lid.rotation.x = -k * 1.5; } } } };
}
// wires from the chimney's rim out to the corners of the roof: runs = [[from, to], ...] in the house's axes. A.wires.F like the bulbs of a house: 1000 = dark, 0 = all on
export function wires(P, { runs = [[[0, 3, 0], [2, 1, 2]], [[0, 3, 0], [-2, 1, 2]]], sag = .28, gap = .5 } = {}) {
  const B = P.part('wire', { mat: 'metal' }), l = [], col = [0xffc04a, 0xe2402c, 0xffd678, 0xe2402c, 0xffc04a, 0xff9a3c]; let i = 0;
  for (const [a, b] of runs) { B.cable(a, b, sag, .02, 0, 9, 0x1b2419); const len = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), n = Math.max(2, Math.round(len / gap)); for (let j = 0; j <= n; j++) { const t = (j + .5) / (n + 1); l.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - .12, a[2] + (b[2] - a[2]) * t], c: col[i++ % 6], s: .15, h: .62 }); } }
  const K = bulbs(l, runs[0][1], true); K.F.value = 1000; return { ready(A) { A.root.add(...K.meshes); A.draws += K.meshes.length; A.tris += K.tris; A.wires = K; } };
}
// one string of bulbs torn loose at one end: from 0 along +z, `long` metres; lured.js turns and stretches it between the eave and whoever pulls
export const loose = (P, { long = 4 } = {}) => wires(P, { runs: [[[0, 0, 0], [0, 0, long]]], sag: .22, gap: .42 });
