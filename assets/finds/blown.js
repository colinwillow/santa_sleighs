// What comes flying when a house blows up (assets/houses/blast.js): a bathtub on lion's feet and a green sofa with buttons. They stand as well as they fly.
import * as T from 'three';
import { duck } from '../junk/junk.js';
const ENAMEL = { c: 0xe6e0cc, gloss: .35, ink: 0, hull: 1 }, IRON = { c: 0x4d4a42, gloss: .2 }, BRASS = { c: 0xb98f45, gloss: .6 }, GREEN = { c: 0x4f7a3d, t: 'cloth' }, GREEN2 = { c: 0x5d8a48, t: 'cloth' }, LEG = { c: 0x5a3823, t: 'wood' };
// a round body from a closed line of [radius, height], pulled long
const turned = (pts, sx, f, seg = 22) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * sx, y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x, y + f(x, y), z); } g.computeVertexNormals(); return g; };
export function bathtub(P) {
  const B = P.part('tub', { mat: 'metal', hp: 80 }), lift = (x, y) => Math.max(0, y - .3) * .55 * Math.max(0, x / .82) ** 2, sx = 2.15;
  B.add(turned([[.001, .17], [.2, .18], [.30, .24], [.355, .40], [.375, .60], [.41, .625], [.415, .655], [.39, .675], [.355, .66], [.335, .60], [.315, .42], [.265, .29], [.17, .25], [.001, .245]], sx, lift), ENAMEL);
  // the rim drawn once with ink, a chip in the enamel, water still in it
  const ring = (r, y, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.2832, x = Math.cos(a) * r * sx; return [x, y + lift(x, y), Math.sin(a) * r]; }); B.path(ring(.402, .678), .016); B.path(ring(.352, .655), .008); B.poly(ring(.328, .53).slice(0, -1).map(p => [p[0], .53, p[2]]).reverse(), { c: 0x9fc4b8, gloss: .5, ink: 0 });
  for (const [x, z, s] of [[-.3, .372, .07], [.5, .33, .05]]) B.poly([[x - s, .44, z], [x - s * .2, .40, z + .004], [x + s, .43, z], [x + s * .6, .49, z + .012], [x - s * .4, .50, z + .012]], { c: 0x6f5a47, ink: .005 });
  for (const x of [-.55, .55]) for (const z of [-1, 1]) { B.pipe([[x * .92, .31, z * .17], [x * 1.12, .17, z * .32], [x * 1.13, .08, z * .33], [x * 1.18, .035, z * .37]], .034, BRASS, 6); const g = new T.SphereGeometry(.05, 8, 5); g.scale(1.2, .75, 1.2); g.translate(x * 1.2, .036, z * .38); B.add(g, { ...BRASS, hull: 1, ink: 0 }); }
  // taps, the riser and the shower head, all bent
  for (const z of [-.09, .09]) { B.pipe([[-.80, .2, z], [-.90, .34, z], [-.895, .80, z]], .018, BRASS, 6); B.pipe([[-.93, .85, z - .055], [-.86, .85, z + .055]], .013, BRASS, 5); } B.pipe([[-.895, .80, -.09], [-.895, .80, .09]], .02, BRASS, 6); B.pipe([[-.895, .80, 0], [-.88, 1.12, .03], [-.80, 1.42, .10], [-.66, 1.52, .12], [-.52, 1.47, .12]], .016, BRASS, 6); B.pipe([[-.895, .80, 0], [-.78, .82, 0], [-.72, .74, 0]], .024, BRASS, 6); const h = new T.CylinderGeometry(.04, .10, .06, 10); h.translate(-.50, 1.43, .12); B.add(h, { ...BRASS, hull: 1 });
  P.box(-.9, .9, 0, .75, -.42, .42, 'tub'); return {};
}
export function greensofa(P) {
  const B = P.part('sofa', { mat: 'cloth', hp: 60 }), W = 1.08; for (const x of [-W + .1, W - .1]) for (const z of [-.34, .36]) B.pipe([[x, .13, z], [x, 0, z]], .035, { ...LEG, r2: .045 }, 6);
  B.rbox(-W + .06, W - .06, .11, .36, -.40, .42, .04, GREEN); for (const s of [-1, 1]) B.rbox(s * .455 - .445, s * .455 + .445, .34, .50, -.22, .47, .06, GREEN2);
  // the back swings up in the middle, buttons in two rows pull creases into it
  B.push(0, .34, -.30, 0, -.14); const n = 16, top = u => .50 + .13 * Math.cos(u * 1.35) ** 2, pts = []; pts.push([-W + .08, 0], [W - .08, 0]); for (let i = 0; i <= n; i++) { const u = 1 - i / n * 2; pts.push([u * (W - .08), top(u)]); } B.prism(pts, -.14, .10, { ...GREEN, bev: .04, ang: 40 }); const roll = []; for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; roll.push([u * (W - .1), top(u) - .02, .05]); } B.pipe(roll, .06, GREEN2, 7);
  const knob = (x, y) => { const g = new T.SphereGeometry(.022, 6, 4); g.translate(x, y, .112); B.add(g, { c: 0x2f4d28, ink: 0, hull: 0 }); }; for (let r = 0; r < 2; r++) for (let i = 0; i < 6 - r; i++) { const x = (i - (5 - r) / 2) * .30, y = .22 + r * .17; knob(x, y); if (!r && i < 5) { B.seg([x, y, .106], [x + .15, y + .17, .106], .008); B.seg([x + .30, y, .106], [x + .15, y + .17, .106], .008); } } B.pop();
  for (const s of [-1, 1]) { const x = s * (W - .06); B.rbox(x - .10, x + .10, .11, .60, -.36, .44, .04, GREEN); const g = new T.CylinderGeometry(.14, .14, .84, 12); g.rotateX(Math.PI / 2); g.translate(x + s * .03, .62, .04); B.add(g, { ...GREEN2, hull: 1, ang: 60 }); for (const r of [.10, .055]) { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.2832; p.push([x + s * .03 + Math.cos(a) * r, .62 + Math.sin(a) * r, .463]); } B.path(p, .008); } }
  // one spring has had enough
  const sp = []; for (let i = 0; i <= 22; i++) { const a = i * .9; sp.push([.42 + Math.cos(a) * .045, .49 + i * .0085, .10 + Math.sin(a) * .045]); } B.path(sp, .012, 0x8f8a78); B.poly([[.34, .502, .04], [.47, .503, .02], [.52, .502, .13], [.44, .503, .19], [.35, .502, .16]], { c: 0x2b3a24, ink: .008 });
  P.box(-W, W, 0, .9, -.44, .47, 'sofa'); return {};
}
// the duck out of that bathtub: its yellow stays yellow in the shade
export function bathduck(P) { const part = P.part, got = []; P.part = (...x) => { const B = part.apply(P, x); got.push(B); return B; }; const r = duck(P); P.part = part; for (const B of got) for (const D of [B.solid, B.free]) for (let i = 0; i < D.k.length; i += 4) { const c = i; if (D.c[c] > 200 && D.c[c + 1] > 150 && D.c[c + 2] < 90) { D.c[c] = 255; D.c[c + 1] = 186; D.c[c + 2] = 44; D.k[i + 1] = 62; } } return r; }
