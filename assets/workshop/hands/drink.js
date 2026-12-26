// He drinks what he holds: rim to his lips, foot up in the air, his head goes back with it, three gulps. For a glass here, the way assets/touch/fridge.js does it with a bottle.
import { T, V, UP, ONE, sm } from './lib.js';
export const DRINK = { up: .40, gulp: [.54, .86, 1.16], down: 1.46, end: 1.80 };
// rim: height of the rim in the thing's own axes, r: how wide it is there. level(0..1): how much is gone; done(): it is empty and down again
export function drink(E, t, { rim, r, level, done }) { const { P, TH } = E, q = new T.Quaternion(), q2 = new T.Quaternion(), v = V(); let st = { n: 0 }; t.gone = () => {}; t.then = null;
  t.pose = (x, dt, o, s) => { const K = DRINK, up = sm(x, 0, K.up) * (1 - sm(x, K.down - .10, K.down + .24)); if (x <= dt * 1.01) st = { n: 0 }; s.look = x < K.up ? 1 - sm(x, .1, K.up) : 0; const f = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), a = V(-f.z, 0, f.x); s.nod = -.30 * up - .05 * up * Math.sin(x * 19) + .22 * sm(x, K.down, K.down + .15) * (1 - sm(x, K.end - .2, K.end));
    if (up > .001) { const tip = .55 + 1.10 * sm(x, K.up * .6, K.gulp[2]), M = E.mouth(V()); o.decompose(v, q, V()); q2.setFromAxisAngle(a, tip).multiply(q); /* the rim's near edge is at his lips */ const e = V(0, rim, 0).applyQuaternion(q2).addScaledVector(V(f.x, 0, f.z).applyAxisAngle(a, tip), -r * .9); o.compose(v.lerp(M.addScaledVector(f, .012).sub(e), up), q.slerp(q2, up), ONE); }
    level(sm(x, K.gulp[0] - .1, K.gulp[2] + .1)); while (st.n < 3 && x > K.gulp[st.n]) { st.n++; E.say('wh_gulp', .9, 1 + .06 * st.n); } if (st.n === 3 && x > K.down + .1) { st.n = 4; E.say('wh_burp', .5, 1.05); }
    if (x > K.end) { t.pose = null; done?.(); return false; } return 0; };
  return TH.pose(t); }
