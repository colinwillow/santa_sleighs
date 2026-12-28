// A STREET OUT OF A NUMBER: which houses, on which plots, who lives there, what they did. Same number = same street (assets/arcade). Everything in it is made by hand; only the order is new.
import { POOL, PLOTS, OFF, level } from './numbers.js';
// the red ones are always one of our four; three things each he may be on the list for
export const NAUGHTY = {
  oldman: ['Walter', ['returned a fruitcake', 'yelled at a snowman', 'lights off since 1987']],
  karen: ['Karen', ['reported the carolers', 'measured my tree', 'asked for the manager']],
  skip: ['Skip', ['sold the same tree twice', 'offered me 20 bucks', 'parks on two spots']],
  pat: ['Pat', ['regifts. badly', 'ate the pageant cookies', 'kept the sled']],
};
// what else the four own. Nobody is home there, and that is what it is on the list for
export const SECOND = { oldman: [["Walter's rental", 'no heat since May'], ["Walter's shed", 'full of our sleds']], karen: [["Karen's guest house", 'no guests. ever'], ["Karen's office", 'complaints. all of them']], skip: [["Skip's model home", 'the plants are plastic'], ["Skip's other lot", 'sold it. twice']], pat: [["Pat's summer house", 'in this weather'], ["Pat's sewing room", 'never sewed']] };
export const GOOD = [['Mrs. Novak', 'shoveled next door too'], ['Dot', 'leaves cookies. good ones'], ['Ed & Marge', 'feed the birds'], ['the Hendersons', 'spare mittens on the fence'], ['Miss Adler', 'plays organ. mostly right'], ['Big Lou', 'jump-starts everybody'], ['Father Mike', 'knows what he did. forgiven'], ['the twins', 'only broke one window'], ['old Pete', 'said thank you. in 1961'], ['Rosie', 'free refills'], ['the other Karen', 'nothing wrong with her'], ['Walter jr.', 'not like his father']];
export function deal(R, l) {
  const V = level(l), H = POOL.map((h, i) => i), red = R.mix(H.filter(i => !POOL[i].nice)).slice(0, V.red), green = R.mix(H.filter(i => POOL[i].nice)).slice(0, V.n - V.red), who = R.mix(Object.keys(NAUGHTY)), good = R.mix(GOOD), more = R.mix(Object.keys(NAUGHTY)).slice(0, V.red - 4), all = PLOTS.flatMap(z => [{ x: 1, z }, { x: -1, z }]); let P;
  // no street with one colour all down one side, none with a hole at both ends
  // and the red ones along the whole of it: in every third of the street at least one, never three side by side
  const even = p => { const z = red.map((_, i) => p[i].z).sort((a, b) => a - b); return z[0] <= -42 && z[z.length - 1] >= 42 && z.every((v, i) => !i || v - z[i - 1] <= 42) && z.every((v, i) => i < 2 || v > z[i - 2]); };
  for (let k = 0; k < 400; k++) { const p = R.mix(all).slice(0, V.n), one = s => { const a = red.map((_, i) => p[i].x === s); return a.filter(Boolean).length; }; P = p; if (Math.abs(one(1) - V.red / 2) < 1.6 && even(p) && Math.min(...p.map(o => o.z)) < -50 && Math.max(...p.map(o => o.z)) > 50) break; }
  const houses = [...red, ...green].map((i, k) => ({ ...POOL[i], pool: i, x: P[k].x, z: P[k].z + R.from(-OFF, OFF), ...(k < 4 ? { who: who[k], name: NAUGHTY[who[k]][0], why: R.pick(NAUGHTY[who[k]][1]) } : k < V.red ? (([name, why]) => ({ name, why, owner: more[k - 4] }))(R.pick(SECOND[more[k - 4]])) : { name: good[k - V.red][0], why: good[k - V.red][1] }) })).sort((a, b) => a.z - b.z || b.x - a.x);
  // one name in some streets was crossed out and written in again
  if (R() < .4) { const h = R.pick(houses.filter(h => h.who)); h.twice = 1; h.why = NAUGHTY[h.who][1].reduce((a, b) => b.length < a.length ? b : a); }
  return { houses, ...V };
}
