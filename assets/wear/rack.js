// A COAT STAND SOMEBODY PUT OUT, with everything that hung on it. It leans, one foot is a brick. PEGS = where a hat sits on it: [x, y of its rim, z], in the stand's own axes; the middle one is the top.
import { soft, egg, lathe, foot, curve, rnd, TAU } from '../yard/util.js';
export const PEGS = [[0, 1.72, 0], [.40, 1.27, .16], [-.22, 1.33, .38], [-.38, 1.24, -.18], [.20, 1.30, -.38]];
export function rack(P) {
  const B = P.part('stand', { mat: 'wood', hp: 14 }), C = { c: 0x7a4a2a, t: 'wood' }, D = { c: 0x5c3620, t: 'wood' };
  lathe(B, [[.030, .20], [.042, .26], [.028, .32], [.026, .74], [.044, .80], [.048, .84], [.030, .90], [.026, 1.30], [.040, 1.36], [.052, 1.42], [.040, 1.48], [.024, 1.56], [.030, 1.68], [.044, 1.76], [.040, 1.82], [.001, 1.85]].reverse(), C, 9);
  // three bent feet and a brick; four arms that end in a ball
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, c = Math.cos(a), s = Math.sin(a), p = i === 3 ? [[c * .02, .34, s * .02], [c * .1, .30, s * .1], [c * .16, .22, s * .16]] : [[c * .02, .36, s * .02], [c * .13, .33, s * .13], [c * .23, .17, s * .23], [c * .30, .03, s * .30], [c * .36, .025, s * .36]]; soft(B, p, p.map((_, k) => .024 - k * .001), i === 3 ? 4 : 7, D, 5);
    if (i === 3) { B.push(c * .19, 0, s * .19, .5); B.rbox(-.105, .105, 0, .075, -.05, .05, .008, { c: 0x9a4a32, t: 'brick' }); B.rbox(-.095, .1, .078, .148, -.05, .045, .008, { c: 0x86402c, t: 'brick' }); B.pop(); } }
  for (const [x, y, z] of PEGS.slice(1)) { const l = Math.hypot(x, z), c = x / l, s = z / l, t = y + .06; soft(B, [[c * .02, 1.40, s * .02], [c * l * .5, t - .10, s * l * .5], [c * l * .92, t - .07, s * l * .92], [x, t + .03, z]], [.022, .020, .019, .018], 7, D, 5); egg(B, x, t + .06, z, .034, .034, .034, C, 7, 5); }
  // what it was sorted out with: a cardboard sign on a string round its neck, an arrow drawn on it, up to the hats, and a smile
  const K = P.part('sign', { at: [0, 1.0, .05], rot: [-.06, .12, .05], mat: 'paper', hp: 1 }); K.path([[-.10, 0, .012], [0, .20, -.02], [.10, 0, .012]], .006, 0xcbb98a, 0); K.box(-.15, .15, -.20, .01, 0, .012, { c: 0xb08a55, t: 'cloth', ink: .005 }); const w = rnd(8), ln = (l, k = .011) => { for (let i = 1; i < l.length; i++) K.seg([...l[i - 1], .0145], [...l[i], .0145], k, 0x26211a, 0); };
  ln([[.0, -.165], [.004, -.12], [-.002, -.07], [.002, -.035]], .013); ln([[-.045, -.078], [.002, -.03], [.046, -.080]], .013); ln(curve([[-.105, -.15, 0], [-.085, -.168, 0], [-.062, -.150, 0]], 4).map(p => [p[0], p[1]])); ln([[-.100, -.118], [-.100, -.128]]); ln([[-.068, -.116], [-.068, -.126]]);
  // a glove on the ground nobody wanted, trodden snow
  const S = P.part('snow', { mat: 'snow' }); foot(S, .34, .30, .05, 4, 9); S.lump(.36, .0, -.1, .14, .07, .12, 3, 7); for (const [x, y, z] of PEGS.slice(1, 3)) S.lump(x * .5, y - .02, z * .5, .04, .018, .03, 4, 6);
  P.box(-.12, .12, 0, 1.7, -.12, .12);
  return { ready(A) { A.root.rotation.z += 0; }, step(dt, t, p) { p.sign.rotation.z = .05 + .035 * Math.sin(t * 1.3); } };
}
