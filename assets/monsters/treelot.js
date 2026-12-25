// THE TREE LOT AT NIGHT, street.html?layout=tree_lot&fight=1. Five rows of trees for sale, each on its wooden cross with its price on a card. One of them is not a tree.
// What gives it away: no cross under its trunk, a trail of needles in the snow, one bauble that blinks, and its price: it has copied the card from its neighbour, as in a mirror.
// The layout stays what it is (assets/yard); only its leaning trees and rails make room for the rows.
import { cut, text } from '../yard/lot.js';
import { egg } from '../yard/util.js';
import { rnd } from '../../pieces/corner/build.js';
const TAU = Math.PI * 2, CARD = 0xe6dcc0, WOOD = { c: 0x9a7650, t: 'wood', ink: .011 };
// ---- the card with the price, hanging on two strings from a bough; back = written in the mirror
export function card(B, price, back) {
  for (const s of [-1, 1]) B.seg([s * .03, .1, -.05], [s * .09, 0, 0], .009, CARD, 0);
  for (const z of [1, -1]) { const p = [[-.15, -.2, .006 * z], [.15, -.2, .006 * z], [.15, .01, .006 * z], [-.15, .01, .006 * z]]; B.poly(z > 0 ? p : p.reverse(), { c: CARD, e: .18, ink: z > 0 ? .012 : 0 }); }
  const w = { path: (L, k, c, i) => B.path(L.map(([x, y, z]) => [back ? -x : x, y, z]), k, c, i) }; text(w, price, 0, -.165, .013, .14, 0xa9402f, .024);
}
// ---- a tree for sale that stands by itself
export function stand(P, o = {}) {
  const h = o.h || 2.05, R = rnd((o.seed || 1) * 31), a = cut(P, { h, seed: o.seed, snow: o.snow ?? .6 }), t = P.list.get('tree').rot; t[0] = (R() - .5) * .07; t[2] = (R() - .5) * .09;
  const X = P.part('cross', { mat: 'wood', hp: 8 }), l = .36; for (const [i, q] of [[0, .5], [1, .5 + Math.PI / 2]]) { X.push(0, 0, 0, q); X.box(-l, l, .012 + i * .05, .066 + i * .05, -.05, .05, { ...WOOD, c: i ? 0xa9825a : 0x8a6644 }); X.pop(); } for (let i = 0; i < 4; i++) { const b = .5 + i / 4 * TAU; X.seg([Math.cos(b) * .27, .08, -Math.sin(b) * .27], [Math.cos(b) * .045, .3, -Math.sin(b) * .045], .035, 0x7c5d3e, 0); }
  card(P.part('price', { parent: 'tree', at: [(R() - .5) * .3, h * .36, h * .375], rot: [-.12, 0, (R() - .5) * .2], mat: 'cloth', hp: 1 }), o.price || '$5');
  // the smallest ones have legs, nobody knows that: folded away until they need them
  if (o.legs) for (const s of [-1, 1]) { const B = P.part(s < 0 ? 'legL' : 'legR', { at: [s * .13, .3, 0], mat: 'wood', hp: 4 }); B.path([[0, .06, 0], [s * .05, -.2, .05], [s * .02, -.44, 0]], .075, 0x6d5038, 0); for (const a of [-.6, 0, .6]) B.path([[s * .02, -.43, 0], [s * .02 + Math.sin(a) * .2, -.46, Math.cos(a) * .2]], .05, 0x5a412c, 0); }
  // some still have a bauble on them from the year before
  if (o.bauble) { const s = R() < .5 ? -1 : 1, B = P.part('bauble', { parent: 'tree', at: [s * h * .19, h * .5, h * .24], mat: 'glass', hp: 1 }); B.seg([0, .02, 0], [0, -.05, 0], .01, 0x3a3020, 0); egg(B, 0, -.12, 0, .075, .08, .075, { c: s > 0 ? 0xc08a32 : 0xa93a2c, gloss: 1 }, 7, 5); }
  return a;
}
// ---- where it has walked: needles, thick where it stood, thin between. L = [[x, z], ...]
export function trail(P, o = {}) {
  const B = P.part('trail', { mat: 'wood' }), R = rnd(o.seed || 3), L = o.path || [[0, 0], [0, 2.8]], one = (x, z) => { const q = R() * TAU, l = .05 + R() * .045; B.seg([x - Math.cos(q) * l, .016, z - Math.sin(q) * l], [x + Math.cos(q) * l, .018, z + Math.sin(q) * l], .022, [0x3f7050, 0x2f5038, 0x7a6a3c][R() * 3 | 0], 0); };
  L.forEach(([x, z], i) => { for (let k = 0; k < 44; k++) { const a = R() * TAU, d = .12 + Math.sqrt(R()) * .5; one(x + Math.cos(a) * d, z + Math.sin(a) * d); } const n = L[i + 1]; if (n) for (let k = 0; k < 60; k++) { const f = R(), w = (R() - .5) * .42; one(x + (n[0] - x) * f + w, z + (n[1] - z) * f + w * .4); } });
  return {};
}
// ---- a bauble in flight
export function bauble(P, o = {}) { const B = P.part('ball', { mat: 'glass', hp: 1 }), r = .2; egg(B, 0, 0, 0, r, r, r, { c: o.gold ? 0xc08a32 : 0xa93a2c, gloss: 1 }, 9, 6); B.seg([0, r * .9, 0], [0, r * 1.3, 0], .07, 0xb99a48, 0); return {}; }
