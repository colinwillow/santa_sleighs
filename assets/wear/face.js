// What he wears on his face. y = 0, x = 0, z = 0 is the bridge of his nose, a little below the eyes; +z forward; the ears are .145 to the side and .15 back.
import * as T from 'three';
import { soft, egg, curve, geo, rnd, TAU } from '../yard/util.js';
// READING GLASSES ON A CHAIN. They belong to somebody who also reads other people's letters. One screw has been a paperclip for years.
export function glasses(P) {
  const B = P.part('it', { mat: 'glass', hp: 1 }), F = 0xd9912c, G = 0xe2b048, W = .070, rx = .056, ry = .050;
  // half moons: flat on top, so he looks over them
  const rim = s => Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU, y = Math.sin(a); return [s * W + Math.cos(a) * rx, (y > 0 ? Math.min(y, .34) : y) * ry, -((s * W + Math.cos(a) * rx) ** 2) * 1.6]; });
  for (const s of [1, -1]) { const p = rim(s); soft(B, p, p.map(() => .0078), 14, { c: F, t: 'paint', e: .35, ends: 0 }, 5); const c = p.reduce((a, q) => a.map((v, i) => v + q[i] / 15), [0, 0, 0]), id = []; for (let i = 0; i < 14; i++) s > 0 ? id.push(0, i + 1, i + 2) : id.push(0, i + 1, i + 2); B.add(geo([c, ...p], id), { c: 0xb9d6c4, ink: 0, gloss: .4, e: .5 });
    // the light in the glass: two strokes
    for (const [x, l] of [[-.016, .034], [-.001, .022]]) B.poly([[s * W + x, -.02, .003 - W * W * 1.6], [s * W + x + .007, -.02, .003 - W * W * 1.6], [s * W + x + .007 + l * .4, -.02 + l, .003 - W * W * 1.6], [s * W + x + l * .4, -.02 + l, .003 - W * W * 1.6]], { c: 0xf0ecd2, e: .6, ink: 0 });
    // arms over the ears
    const x = s * (W + rx), z = -(x * x) * 1.6; soft(B, [[x, .012, z], [s * .137, .016, z - .03], [s * .150, .022, -.115], [s * .152, .008, -.158], [s * .150, -.018, -.172]], [.0065, .0055, .005, .006, .007], 7, { c: F, t: 'paint', e: .3 }, 4); egg(B, x, .012, z + .006, .006, .006, .004, { c: G, t: 'metal' }, 5, 4); }
  soft(B, [[-.021, .008, -.002], [0, .019, .004], [.021, .008, -.002]], [.0055, .006, .0055], 4, { c: F, t: 'paint', e: .35 }, 5);
  // the paperclip instead of a screw
  B.path([[-.122, .012, -.018], [-.130, .024, -.016], [-.124, .034, -.012], [-.117, .022, -.012], [-.121, .008, -.012]], .0032, 0xd9dccb, 0);
  // the chain: beads on a string, in two long loops from the ends of the arms down over the collar and up again behind; each loop swings
  for (const s of [1, -1]) { const C = P.part(s > 0 ? 'chain_l' : 'chain_r', { parent: 'it', at: [s * .140, .006, -.045], mat: 'metal', hp: 1 }), n = 15, pts = curve([[0, 0, 0], [s * .026, -.06, .03], [s * .056, -.125, .035], [s * .082, -.158, -.02], [s * .080, -.135, -.09], [s * .04, -.10, -.15], [s * -.03, -.085, -.18]], n); C.path(pts, .004, 0x8a6424, 0); pts.forEach((p, i) => { const big = i % 3 === 2, r = big ? .0125 : .0075; if (i && i < n) egg(C, ...p, r, r, r, { c: big ? 0xb5402c : G, t: 'metal', e: .3, hull: big ? 1 : 0 }, 5, 4); }); }
  return { hang: ['chain_l', 'chain_r'], flat: { chain_l: [-.0, 0, 1.5], chain_r: [0, 0, -1.5] } };
}
