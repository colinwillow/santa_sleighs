// The light of the room, painted onto its surfaces when it is built: dark corners, warm pools under the lamps, at the jukebox, the pies and the candles, a sickly tube above. No lamp is needed for it, so it costs nothing and works anywhere.
import * as T from 'three';
import { CEIL, FY } from './shell.js';
const AMB = [.46, .38, .29], TAB = [1.15, .66, .27], L = [ // place, reach, colour
  [[-4.95, 1.5, -1.35], 2.8, [1.25, .68, .20]], [[-.55, 3.05, .7], 3.0, [.44, .44, .26]], [[-1.6, 3.05, -1.8], 2.4, [.42, .40, .24]], [[4.5, 2.95, -1.2], 2.1, [.42, .42, .26]], [[-3.6, 2.7, .75], 2.6, [.50, .33, .14]], [[2.7, 2.7, .75], 2.8, [.50, .33, .14]],
  // the lamps over the tables and over the counter
  ...[-3.62, .62, 2.62, 4.75].map(x => [[x, 2.42, 2.2], 2.6, TAB]), ...[-3.3, -1.3, .7].map(x => [[x, 2.42, -.75], 2.7, TAB]),
  [[1.4, 2.0, -.55], 1.8, [1.0, .62, .24]], [[1.35, 2.75, -2.55], 1.5, [.70, .52, .24]], [[2.95, 1.75, -2.45], 1.4, [1.05, .58, .18]], [[-3.35, 1.8, -2.3], 1.1, [.55, .32, .14]],
  // our own sign, red in the windows by the door
  [[-2.8, 2.9, 2.95], 1.0, [.60, .02, .0]], [[-.2, 2.9, 2.95], 1.0, [.60, .02, .0]]];
export function bake(P, want) {
  const v = new T.Vector3(), n = new T.Vector3(), mats = {}, mat = name => { if (mats[name]) return mats[name]; const p = P.list.get(name), m = new T.Matrix4().compose(new T.Vector3(...p.at), new T.Quaternion().setFromEuler(new T.Euler(...p.rot, 'YXZ')), new T.Vector3(1, 1, 1)); return mats[name] = p.parent ? mat(p.parent).clone().multiply(m) : m; };
  for (const [name, p] of P.list) { const m = mat(name); for (const D of [p.B.solid, p.B.cut]) for (let i = 0; i < D.p.length / 3; i++) { const e = D.k[i * 4 + 1]; if (e >= 80) continue; v.fromArray(D.p, i * 3).applyMatrix4(m); n.fromArray(D.n, i * 4).transformDirection(m); if (!want(name, v.x, v.y, v.z, n.x, n.y, n.z)) continue; const c = [...AMB], low = Math.max(0, .5 - (v.y - FY)) * .25; for (const [at, r, col] of L) { const x = at[0] - v.x, y = at[1] - v.y, z = at[2] - v.z, d = Math.hypot(x, y, z); if (d > r) continue; const k = (1 - (d / r) ** 2) ** 1.3 * (.35 + .65 * Math.max(0, (x * n.x + y * n.y + z * n.z) / (d || 1))); for (let j = 0; j < 3; j++) c[j] += col[j] * k; }
    // pushed apart: what is dark goes darker, what is lit reaches its full colour
    for (let j = 0; j < 3; j++) { const q = Math.max(0, c[j] - low), s = Math.min(1.12, q * q * (1.9 - .75 * q) + .10 + q * .12); D.c[i * 4 + j] = Math.max(0, Math.min(255, Math.round(D.c[i * 4 + j] * s * [1.06, 1, .94][j]))); } D.k[i * 4 + 1] = Math.max(e, 72); } }
}
