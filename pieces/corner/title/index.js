// The title screen: street.html?title=1. The sign over the real street, its light, and the camera that looks at it.
import * as T from 'three';
import { U } from '../look.js';
import { sign, AT } from './sign.js';
import { uL } from './neon.js';
import { gag, VICTIM } from './gag.js';
import { company } from './company.js';
// what the sign's light falls on: x, y, z, reach (the street shader's free lamps 2 to 5) and how it colours things
const POOL = [
  { w: 0, p: [-.8, 6.8, -7.75], r: 2.1, c: [.98, .70, .58] }, { w: 1, p: [-.6, 5.3, -7.55], r: 2.5, c: [1.05, .90, .58] }, { w: 2, p: [-1.1, 3.7, -7.75], r: 2.2, c: [.98, .68, .55] }, { w: -1, p: [-.9, 2.5, -7.7], r: 3.7, c: [1.02, .80, .60] },
];
// how the wet road mirrors the three boards (lower than they are, or the reflection would lie behind the camera): lowest height, half width, colour, height, brightness
const WET = [{ w: 0, x: -.9, y: 3.4, hw: .8, c: [.56, .17, .13], h: .5 }, { w: 1, x: -.6, y: 2.0, hw: 1.5, c: [.84, .56, .17], h: 1.5 }, { w: 2, x: -1.0, y: 1.1, hw: .9, c: [.56, .17, .13], h: .6 }];
export async function title(S, r, cam, H) {
  const G = await sign(S.scene), joke = gag(), W = G.words.find(w => w.text === VICTIM[0]), bad = W ? W.ids[W.text.replace(/ /g, '').indexOf(VICTIM[1])] : -1, C = company(S, H), v = uL.value, hold = {}, R = Math.random, n = 32, dip = new Float32Array(n), wait = Float32Array.from({ length: n }, () => 1 + R() * 9); let t = 0, still = false;
  const all = G.words.flatMap(w => w.ids), base = i => hold[i] ?? 1;
  // small irregular flickers: now and then one tube dips for a moment
  function lights(dt) {
    t += dt; for (const i of [...all, G.moon]) { if (!still) { wait[i] -= dt; if (wait[i] < 0) { dip[i] = .35 + R() * .5; wait[i] = R() < .35 ? .05 + R() * .12 : 3 + R() * 14; } dip[i] *= Math.exp(-14 * dt); } v[i] = base(i) * (still ? 1 : 1 - dip[i] - .03 * Math.sin(t * 47 + i * 5.1)); }
    if (!still && bad >= 0) { const g = joke.step(dt); if (joke.busy) v[bad] = base(bad) * g; }
    G.bulbs.forEach((i, k) => { const on = still ? 1 : (Math.floor(t * 2.6) + k) % 3 ? 1 : .28; v[i] = base(i) * (still ? on : v[i] + (on - v[i]) * (1 - Math.exp(-22 * dt))); });
    const lit = k => { const q = G.words[k].ids; return q.reduce((s, i) => s + v[i], 0) / q.length; }, L = [lit(0), lit(1), lit(2)], mean = (L[0] + L[1] * 1.4 + L[2]) / 3.4;
    POOL.forEach((p, k) => { const f = p.w < 0 ? mean : L[p.w]; U.uC.value[2 + k].set(...p.c).multiplyScalar(f); U.uP.value[2 + k].w = f < .05 ? .01 : p.r * (.82 + .18 * f); }); WET.forEach((p, k) => { U.uRC.value[9 + k].set(...p.c, p.h * Math.min(1, L[p.w] * 1.2)); });
  }
  POOL.forEach((p, k) => U.uP.value[2 + k].set(...p.p, p.r)); WET.forEach((p, k) => U.uR.value[9 + k].set(p.x, AT[2], p.y, p.hw));
  // the frame: straight ahead from low down, like the street's own picture, so posts and boards stay upright. Upright phones stand a little further back: the snowman has to fit in
  const VIEW = a => a < 1 ? { f: Math.min(.62, 1.30 * a), hx: .5, hy: .59, p: [-.95, 1.0, 1.35], him: [-.35, -3.0, .12] } : { f: .94, hx: .47, hy: .835, p: [-.75, 1.0, -.05], him: [-.95, -6.7, .1] };
  function look() { const a = innerWidth / innerHeight, w = VIEW(a), near = .08, h = near / w.f, W = h * a; cam.projectionMatrix.makePerspective(-W * w.hx, W * (1 - w.hx), h * w.hy, -h * (1 - w.hy), near, 400); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.position.set(...w.p); cam.rotation.set(0, 0, 0); C.place(...w.him); }
  // the houses behind the camera cannot be seen from here
  S.rear.removeFromParent();
  // until the game starts his thumbs do nothing
  const I = H.I, read = I.read; I.read = dt => { read(dt); if (A.on) { I.x = I.y = I.yaw = I.pitch = 0; I.jump = I.slide = false; I.roll = null; } };
  const A = { on: true, G, C, joke, v, hold, set still(x) { still = x; }, letter(word, k, x) { const i = G.ids[word][k]; if (x === undefined) delete hold[i]; else hold[i] = x; }, step(dt) { lights(dt); if (A.on) { C.step(dt); H.B.hide(false); H.B.ghost(0); if (!window.FREE) look(); } } };
  window.TITLE = A; look(); return A;
}
