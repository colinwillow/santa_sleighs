// THE NUMBER (Colin, Dec 27: "the performance dance could be an actual number ... you could even string a few"). Real dances of the library on her body (gloria_dance.py), one after the other, every step on the beat of the tune that is playing. In between only her shoulders. Her face stays out of it, and the cigarette stays in her hand.
//   const N = dances(p, i);   N.begin(n);   N.step(dt, n) before p.step -> { clip, shoulders 0..1, over }   N.k = 0..1 how much of her is dancing;   N.arms = 0..1 the last pose;   N.stop()
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';
import { glb } from '../strips.js';
import { TUNE } from './gloria_beat.js';
// clip: [beats one round takes, second in the clip that falls on a beat]
const STEPS = { d_side: [4, .055], d_square: [4, 0], d_rumba: [4, .5], d_salsa: [8, .13], d_kick: [6, .53], d_spin: [4, 0], d_arms: [12, 0] };
export const DANCES = Object.keys(STEPS);
// what each of them can do, in beats; 'shoulders' = the little dance, 'end' = both arms out, not a muscle in her face
export const NUMBER = [
  [['shoulders', 8], ['d_side', 8], ['d_square', 8], ['d_rumba', 8], ['d_arms', 12], ['shoulders', 4], ['d_salsa', 8], ['d_spin', 4], ['d_kick', 12], ['end', 5]],
  [['shoulders', 8], ['d_rumba', 8], ['d_salsa', 8], ['d_spin', 4], ['d_square', 8], ['shoulders', 4], ['d_side', 8], ['d_arms', 12], ['end', 4]],
  [['shoulders', 8], ['d_square', 8], ['d_side', 8], ['shoulders', 4], ['d_kick', 12], ['d_rumba', 8], ['d_spin', 4], ['end', 4]]];
let clips = null; const load = () => clips ||= glb(new GLTFLoader(), new URL('./gloria_dance.glb', import.meta.url).href).then(g => g.animations).catch(() => { clips = null; return []; });
// half beats (the off-beat falls late) -> beats that run evenly
const even = n => { const i = Math.floor(n / 2), f = n - i * 2; return i + (f < 1 ? f * TUNE.swing : TUNE.swing + (f - 1) * (1 - TUNE.swing)); }, ease = x => x * x * (3 - 2 * x);
export function dances(p, i) {
  const list = NUMBER[i], all = list.reduce((s, q) => s + q[1], 0); let has = false, n0 = 0, k = 0, end = 0;
  load().then(L => { for (const c of L) { const a = p.A[c.name] = p.mix.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); p.w[c.name] = 0; } has = L.length > 0; });
  return { get ready() { return has; }, get k() { return ease(k); }, get arms() { return ease(end); }, all,
    begin(n) { n0 = Math.ceil(n / 8) * 8; }, stop() { k = end = 0; },
    // away from the number for a moment (somebody stands before her)
    rest(dt) { k = Math.max(0, k - dt / .45); end = Math.max(0, end - dt / .6); },
    step(dt, n) { const b = even(n) - even(n0); let u = Math.max(0, b), j = 0; while (j < list.length - 1 && u >= list[j][1]) u -= list[j++][1]; const [name] = list[j], over = b >= all, q = STEPS[name];
      k += (q ? 1 : -1) * dt / .45; k = Math.min(1, Math.max(0, k)); end = Math.min(1, Math.max(0, end + (name === 'end' && !over ? dt / .35 : -dt / .7)));
      p.go(q ? name : 'stand'); if (q) { const l = p.len(name), t = q[1] + u / q[0] * l; /* person.js adds dt itself */ p.A[name].time = ((t - dt) % l + l) % l; }
      return { clip: name, shoulders: name === 'shoulders' ? 1 : name === 'end' ? 0 : 0, over }; } };
}
