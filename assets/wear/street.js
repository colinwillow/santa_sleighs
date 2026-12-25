// The coat stand in the main street with the first hats on it: called by assets/read/street.js. AT = x, z, degrees.
import { make, place } from '../kit.js';
import { PEGS } from './rack.js';
export const AT = [-2.9, -3.4, 60], HANG = ['cone', 'eared', 'colander', 'crown'];
// what lies about: the reading glasses under the newspaper on the lamp, the scarf by the lost snowman, vest and lights near the stand. id, x, z, degrees
export const LIE = [['glasses', 1.15, -5.55, 200], ['scarf', -2.15, -6.35, 30], ['vest', -2.05, -2.35, 70], ['lights', -2.35, -4.75, 0]];
export async function hats(S) {
  const all = [], [x, z, a] = AT, w = a * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), R = await make('wear', 'rack'); place(S, R, x, z, w); all.push(R); const y = R.root.position.y;
  for (let i = 0; i < HANG.length; i++) { const A = await make('wear', HANG[i]), [px, py, pz] = PEGS[i]; place(S, A, x + c * px + s * pz, z - s * px + c * pz, w + i * .3); A.root.position.y = y + py; A.step(0, 0); all.push(A); }
  for (const [id, lx, lz, la] of LIE) { const A = await make('wear', id); place(S, A, lx, lz, la * Math.PI / 180); A.step(0, 0); all.push(A); } return all;
}
