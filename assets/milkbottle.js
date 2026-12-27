// THE MILK BOTTLE, one for the whole game (Colin, Dec 27: "all the milk bottles should be the same style"). The measure are the two on Santa's belt, which are part of his model: short, straight sides, clear glass, white milk up to the shoulder, a wide rust-red cap. Shape and colours are only here.
//   bottle(B, { full: .8, cap: 1, far: 0, s: 1 })   into a builder (pieces/corner/build.js), its foot at 0, metres. full: 0 (a little is left at the bottom) .. 1 (up to the neck); far: few corners, no streaks of light; s: larger or smaller; milk: another drink in it (weapons/nog.js)
//   HAND = how much larger the one in his hand is, or one would not see it there. The one he drinks from and throws, with fingers on it: pieces/corner/santa/milk/index.js
import * as T from 'three';
// half thickness, height: the glass, then the cap
export const SHAPE = [[0, 0], [.041, 0], [.047, .012], [.052, .088], [.052, .128], [.046, .146], [.027, .196], [.026, .222], [.032, .228], [.032, .240], [0, .240]], CAP = [[0, .236], [.044, .236], [.045, .241], [.045, .258], [.040, .264], [0, .264]];
export const HAND = 1.15, TALL = .264, MILK = 0xf4e6c2, GLASS = 0xb0a994, SHINE = 0xf7f2e0, RUST = 0xa5482c;
// e below: its own light, or the shadow of the street turns glass and milk teal
// how high the milk stands
export const level = full => .020 + .176 * Math.max(0, Math.min(1, full));
const at = h => { for (let i = 1; i < SHAPE.length; i++) if (h <= SHAPE[i][1]) { const [a, b] = SHAPE[i - 1], [c, d] = SHAPE[i]; return d > b ? a + (c - a) * (h - b) / (d - b) : c; } return SHAPE.at(-1)[0]; }, vec = l => l.map(p => new T.Vector2(...p));
// the piece of the glass between two heights, d outside of it
export const piece = (a, b, d = 0) => [[at(a) + d, a], ...SHAPE.filter(p => p[0] && p[1] > a + .001 && p[1] < b - .001).map(p => [p[0] + d, p[1]]), [at(b) + d, b]];
export function bottle(B, { full = .8, cap = 1, far = 0, s = 1, milk = MILK } = {}) {
  const n = far ? 6 : 9, y = level(full), one = (l, o, seg = n, from = 0, w = Math.PI * 2) => B.add(new T.LatheGeometry(vec(l), seg, from, w), { ink: 0, ...o }); B.push(0, 0, 0, 0, 0, 0, s);
  one([[0, 0], [.041, 0], ...piece(.001, y)], { c: milk, gloss: .6, hull: 1, e: .6 }); one([...piece(y, .240), [.012, .240]], { c: GLASS, gloss: 1, hull: 1, e: .24 });
  if (!far) { one(piece(y - .004, y + .002, .0006), { c: 0xcfc8ae, hull: 0, e: .34 }); for (const [a, w, u, v] of [[.35, .30, .024, .186], [3.3, .34, .024, .186], [.80, .12, .090, .140], [3.8, .12, .090, .140]]) one(piece(u, v, .0012), { c: SHINE, hull: 0, e: .7 }, 1, a, w); }
  if (cap) one(CAP, { c: RUST, hull: 1, e: .2, t: far ? 'none' : 'metal' }); B.pop();
}
