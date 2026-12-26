// A LEVER HE REALLY PULLS: palm on the knob, fingers round it, and from there to letting go knob and hand are one (reach.js, TH.work). It sticks, he leans back, it gives, bangs against its stop, and its spring takes it home with his hand on it.
// If he runs off in the middle it flies back by itself. What hangs on it (needles) follows the lever, never a clock.
import * as T from 'three';
import { use } from '../use.js';
import { toucher } from './reach.js';
import { HANDLES } from './data.js';
const sm = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export async function lever(H, { g, needles = [], arm, face, say, grunt, when, kind = 'lever' }) {
  const TH = await toucher(H), D = HANDLES[kind], W = D.swing, at = new T.Vector3(), top = D.grips?.[0].at || D.at; let a = 0, v = 0, on = false, bang = 9, tick = 0, done = 0; const nd = needles.map(() => ({ x: 0, v: 0 }));
  const t = { g, T: D, face, depth: 0, near: .80, say: () => say('ga_click', .3, 1.5), gone: () => { on = false; },
    // x: seconds since his fingers are round it. Returns how far he leans back
    drive(x, dt) { on = true; const a0 = a, s = D.stick, u = (x - s) / D.weight, b = s + D.weight, r = b + .24;
      if (x - dt <= 0) { done = 0; tick = 0; say('ga_creak', .35, 1.3); }
      if (x < s) a = .045 * sm(x, 0, s * .6) + .006 * Math.sin(x * 70) * sm(x, .06, s);
      else if (u < 1) { if (!done) { done = 1; say('ga_lever', 1); } a = .045 + (W.to - .045) * u * u * (1.6 - .6 * u); }
      else if (x < r) { if (done < 2) { done = 2; bang = 0; say('ga_click', 1, .8); grunt?.(.5); } a = W.to - .07 * Math.exp(-14 * (x - b)) * Math.abs(Math.sin((x - b) * 26)); }
      else a = W.to * (1 - sm(x, r, r + D.home));
      v = (a - a0) / Math.max(dt, 1e-4); return x > r + D.home ? (on = false) : D.lean * (x < s ? sm(x, .02, s) : 1 - sm(x, b, r + D.home * .5)); } };
  use({ at: () => at.set(...top).applyMatrix4(g.matrixWorld), r: 1.25, icon: 'hand', edge: () => g, when: () => when() && !TH.busy && !TH.held, go: () => TH.work(t) });
  return { t, get a() { return a; }, step(dt, time) { bang += dt;
    if (!on) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { v += (-190 * a - 9 * v) * h; a += v * h; if (a < 0) { if (v < -1.2) say('ga_click', .5, 1.1); a = 0; v *= -.35; } } }
    g.rotation[W.axis] = a; tick += Math.abs(v) * dt; if (tick > .24 && v < -.4) { tick = 0; say('ga_click', .16, 1.8); }
    // the needles hang on it: they lag, overshoot, tremble while it strains
    nd.forEach((q, i) => { const to = -a * (1.0 + .3 * i); q.v += ((to - q.x) * (150 - 30 * i) - q.v * 7) * dt; q.x += q.v * dt; needles[i].rotation.z = .7 - i * .5 + .05 * Math.sin(time * (5 + i * 2)) + q.x + (on ? .03 * Math.sin(time * 41 + i) : 0); });
    if (arm) arm.rotation.y = .10 * Math.sin(time * .7) + .06 * Math.exp(-6 * bang) * Math.sin(bang * 50); } };
}
