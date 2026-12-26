// THE SMOKE AND THE LIGHT OF HIS COUPE: the cigar's balls (weapons/fx.js, cloud) in one plain colour, and two of the street's painted lamps that go along with the car: warm behind it while the boosters burn, warm on the snow before it while its headlights are on.
//   const F = coupefire(S);  F.C.ball({...})  F.step(dt, { tail: Vector3, power 0..1, head: Vector3, lit 0..1, ground })
import { cloud } from '../../weapons/fx.js';
import { U } from '../../../pieces/corner/look.js';
export const LIGHT = { tail: [.92, .78, .34], reach: [3.6, 7.4], head: [.84, .78, .46], far: 3.3 };
export function coupefire(S) {
  const C = cloud(S), lamps = [null, null], P4 = U.uP.value, C4 = U.uC.value; let t = 0;
  // a lamp nobody uses, else one of the last is borrowed and given back
  const lamp = (i, on, at, reach, c, k) => { let l = lamps[i]; if (!on) { if (l) { P4[l.n].copy(l.p); C4[l.n].copy(l.c); lamps[i] = null; } return; } if (!l) { let n = P4.findIndex((q, j) => q.x < -90 && !lamps.some(o => o?.n === j)); if (n < 0) for (let j = P4.length - 1; j >= 0 && n < 0; j--) if (!lamps.some(o => o?.n === j)) n = j; l = lamps[i] = { n, p: P4[n].clone(), c: C4[n].clone() }; } P4[l.n].set(at.x, at.y, at.z, Math.max(.01, reach)); C4[l.n].set(c[0] * k, c[1] * k, c[2] * k); };
  return { C, lamps, step(dt, o) { t += dt; const k = o.power, fl = .88 + .12 * Math.sin(t * 37) * Math.sin(t * 23); if (o.tail.y < o.ground + .5) o.tail.y = o.ground + .5; lamp(0, k > .05, o.tail, (LIGHT.reach[0] + (LIGHT.reach[1] - LIGHT.reach[0]) * k) * fl, LIGHT.tail, 1); lamp(1, o.lit > .05, o.head, LIGHT.far * o.lit, LIGHT.head, 1); C.step(dt); } };
}
