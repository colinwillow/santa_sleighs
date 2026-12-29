// The light of the room, painted onto its surfaces when it is built: dark corners, warm pools under the lamps, at the jukebox, the pies and the candles, a sickly tube above. No lamp is needed for it, so it costs nothing and works anywhere.
import * as T from 'three';
import { CEIL, FY } from './shell.js';
// Two kinds of light: tubes and room light come out cool white on steel, table tops and the white tiles (and warm on wood and vinyl); `gold` ones stay gold on everything.
const AMB = [.42, .40, .36], TAB = [.80, .52, .24], COOL = [.93, 1.0, 1.13], L = [ // place, reach, colour, gold
  [[-.55, 3.05, .7], 3.4, [.62, .60, .48]], [[-1.6, 3.05, -1.8], 2.6, [.52, .50, .38]], [[4.5, 2.95, -1.2], 2.4, [.50, .50, .40]], [[-3.6, 2.7, .75], 2.6, [.46, .36, .22]], [[2.7, 2.7, .75], 2.8, [.46, .36, .22]],
  [[-4.95, 1.5, -1.35], 2.8, [1.25, .68, .20], 1],
  // the lamps over the tables and over the counter
  ...[-3.62, .62, 2.62, 4.75].map(x => [[x, 2.42, 2.2], 2.3, TAB]), ...[-3.3, -1.3, .7].map(x => [[x, 2.42, -.75], 2.5, TAB]), ...[-3.62, .62, 2.62, 4.75].map(x => [[x, 1.72, 2.3], .75, [.75, .42, .12], 1]),
  [[1.4, 2.0, -.55], 1.8, [1.0, .62, .24], 1], [[1.35, 2.75, -2.55], 1.5, [.70, .52, .24]], [[2.95, 1.75, -2.45], 1.4, [1.05, .58, .18], 1], [[-3.35, 1.8, -2.3], 1.1, [.55, .32, .14], 1],
  // our own sign, red in the windows by the door
  [[-2.8, 2.9, 2.95], 1.1, [.70, .02, .0], 1], [[-.2, 2.9, 2.95], 1.1, [.70, .02, .0], 1]];
// o = another room's own light (assets/club/light.js): { amb, lights, floor: height of its floor }
// all at once; bakes = the same in small bites, for a generator: yield* bakes(...)
export const bake = (...a) => { for (const _ of bakes(...a)); };
export function* bakes(P, want, { amb = AMB, lights = L, floor = FY, low: dip = .25 } = {}) {
  let n0 = 0; const v = new T.Vector3(), n = new T.Vector3(), mats = {}, mat = name => { if (mats[name]) return mats[name]; const p = P.list.get(name), m = new T.Matrix4().compose(new T.Vector3(...p.at), new T.Quaternion().setFromEuler(new T.Euler(...p.rot, 'YXZ')), new T.Vector3(1, 1, 1)); return mats[name] = p.parent ? mat(p.parent).clone().multiply(m) : m; };
  for (const [name, p] of P.list) { const m = mat(name); for (const D of [p.B.solid, p.B.cut]) for (let i = 0; i < D.p.length / 3; i++) { if (++n0 % 500 === 0) yield; const e = D.k[i * 4 + 1]; if (e >= 80) continue; v.fromArray(D.p, i * 3).applyMatrix4(m); n.fromArray(D.n, i * 4).transformDirection(m); if (!want(name, v.x, v.y, v.z, n.x, n.y, n.z)) continue; const c = [...amb], g = [0, 0, 0], low = Math.max(0, .5 - (v.y - floor)) * dip; for (const [at, r, col, gold] of lights) { const x = at[0] - v.x, y = at[1] - v.y, z = at[2] - v.z, d = Math.hypot(x, y, z); if (d > r) continue; const k = (1 - (d / r) ** 2) ** 1.3 * (.35 + .65 * Math.max(0, (x * n.x + y * n.y + z * n.z) / (d || 1))); for (let j = 0; j < 3; j++) (gold ? g : c)[j] += col[j] * k; }
    // steel, table tops and floor tiles take the light cool
    const q0 = [D.c[i * 4], D.c[i * 4 + 1], D.c[i * 4 + 2]], sat = Math.max(...q0) - Math.min(...q0), grey = D.k[i * 4] > 90 ? n.y > .9 : sat < 48, y0 = c[0] * .3 + c[1] * .6 + c[2] * .1; for (let j = 0; j < 3; j++) { if (grey) c[j] = y0 * COOL[j] * 1.04; c[j] += g[j]; }
    // pushed apart: what is dark goes darker, what is lit reaches its full colour
    for (let j = 0; j < 3; j++) { const q = Math.min(1.6, Math.max(0, c[j] - low)) /* beyond this the curve falls again and ends up black */, s = Math.min(1.12, q * q * (1.9 - .75 * q) + .10 + q * .12); D.c[i * 4 + j] = Math.max(0, Math.min(255, Math.round(D.c[i * 4 + j] * s))); } D.k[i * 4 + 1] = Math.max(e, 72); } }
}
