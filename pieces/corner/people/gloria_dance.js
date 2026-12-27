// THE NUMBER (Colin, Dec 27: "the performance dance could be an actual number ... you could even string a few"). Real dances of the library on her body (gloria_dance.py), one after the other, every step on the beat of the tune that is playing. In between only her shoulders, and it ends when the song ends. Her face stays out of it, and the cigarette stays in her hand.
//   const N = dances(p, i);   N.begin(n);   N.step(dt, n) before p.step -> { clip, shoulders 0..1, clap, over }   N.k = 0..1 how much of her is dancing;   N.arms = 0..1 the last pose;   N.stop()
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';
import { glb } from '../strips.js';
import { TUNE } from './gloria_beat.js';
// clip: [beats one round takes, second in the clip that falls on a beat]
const STEPS = { d_side: [4, .055], d_square: [4, 0], d_rumba: [4, .5], d_salsa: [8, .13], d_kick: [6, .53], d_spin: [4, 0], d_arms: [12, 0] };
export const DANCES = Object.keys(STEPS);
// THE SONG AND ITS MARKS, one table per song; everything in half beats of that song (gloria_beat.js), so nothing here is a second. round: the whole song; wind: from here on it winds down; last: the last note; acts: what each of the three does, [from, clip], the kicks where it is loudest.
// 'shoulders' = the little dance. From wind on all three do the same (WIND): small steps at half the pace, one slow turn, one long drag, and on the last note the pose of an old showgirl. The song begins again, she tugs her robe straight, sighs, and so does she.
export const SONGS = { mu_club: { round: 272, wind: 232, last: 262, acts: [
  [[0, 'shoulders'], [24, 'd_side'], [40, 'd_square'], [56, 'd_rumba'], [72, 'shoulders'], [88, 'd_arms'], [112, 'd_salsa'], [128, 'shoulders'], [136, 'd_side'], [152, 'd_spin'], [160, 'd_kick'], [184, 'd_square'], [200, 'd_rumba'], [216, 'shoulders']],
  [[0, 'shoulders'], [24, 'd_rumba'], [40, 'd_salsa'], [56, 'd_square'], [72, 'shoulders'], [88, 'd_side'], [104, 'd_spin'], [112, 'd_square'], [128, 'shoulders'], [136, 'd_arms'], [160, 'd_salsa'], [192, 'd_side'], [208, 'shoulders']],
  [[0, 'shoulders'], [24, 'd_square'], [40, 'd_side'], [56, 'd_spin'], [64, 'shoulders'], [88, 'd_rumba'], [104, 'd_side'], [128, 'shoulders'], [136, 'd_square'], [152, 'd_rumba'], [160, 'd_kick'], [184, 'd_side'], [200, 'd_arms'], [224, 'shoulders']]] } };
// turn, drag: so many half beats before the last note; slow: how much of the pace is left; up: this long the pose stays before the song begins again; tug: half beats for the robe and the sigh; full: so long she must have been up there for a finale; times: finales, then it is the next one's turn
export const WIND = { turn: 22, drag: 6, slow: .5, up: 2, tug: 9, full: 40, times: [2, 1, 1] };
let clips = null; const load = () => clips ||= glb(new GLTFLoader(), new URL('./gloria_dance.glb', import.meta.url).href).then(g => g.animations).catch(() => { clips = null; return []; });
// half beats (the off-beat falls late) -> beats that run evenly
const even = n => { const i = Math.floor(n / 2), f = n - i * 2; return i + (f < 1 ? f * TUNE.swing : TUNE.swing + (f - 1) * (1 - TUNE.swing)); }, ease = x => x * x * (3 - 2 * x);
export function dances(p, i) {
  const X = SONGS[TUNE.loop], list = X.acts[i], sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return ease(x); }; let has = false, n0 = 0, k = 0, end = 0, done = 0, was = 0, m = 0, fin = false, on = false;
  load().then(L => { for (const c of L) { const a = p.A[c.name] = p.mix.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); p.w[c.name] = 0; } has = L.length > 0; });
  // the finale, 0..1 each, by the place in the song: her hand at her lips, smoke, the wink, the light on her face only, then the robe and the sigh
  const part = f => on ? f() : 0, after = () => m - X.last;
  return { get ready() { return has; }, get k() { return ease(k); }, get arms() { return ease(end); },
    get drag() { return on && fin ? sm(after(), -WIND.drag - .6, -WIND.drag + 2.2) * (1 - sm(after(), -1.4, .4)) : null; }, get blow() { return part(() => fin && after() > 1.2 && after() < 4.6 ? 1 - (after() - 1.2) / 3.4 : 0); },
    get wink() { return part(() => fin ? sm(after(), 2.6, 3.3) * (1 - sm(after(), 4.0, 4.7)) : 0); }, get close() { return part(() => fin ? sm(after(), -1, 3) * (1 - sm(after(), X.round - X.last - 1.5, X.round - X.last)) : 0); },
    get tug() { return part(() => done && m < WIND.tug ? sm(m, .4, 2) * (1 - sm(m, 4, 5.4)) : 0); }, get pull() { return part(() => done && m < WIND.tug ? sm(m, 2.2, 2.7) - .6 * sm(m, 2.9, 3.3) + .6 * sm(m, 3.4, 3.8) : 0); }, get sigh() { return part(() => done && m < WIND.tug ? sm(m, 4.6, 6.2) * (1 - sm(m, 6.5, 8.6)) : 0); },
    begin(n) { n0 = n; done = 0; fin = false; on = true; was = n % X.round; }, stop() { k = end = 0; on = fin = false; done = 0; },
    // away from the number for a moment (somebody stands before her)
    rest(dt) { k = Math.max(0, k - dt / .45); end = Math.max(0, end - dt / .6); on = false; },
    step(dt, n) { m = ((n % X.round) + X.round) % X.round; on = true; let clap = false, over = false; if (m < was - X.round / 2) { if (fin) { done++; over = done >= WIND.times[i]; } fin = false; } was = m;
      if (m >= X.wind && !fin && n - m + X.wind - n0 >= WIND.full) fin = true;
      let name = 'shoulders', from = 0, pace = 1; if (m < X.wind) { for (const [f, c] of list) if (m >= f) { name = c; from = f; } if (done && m < WIND.tug) name = 'still'; }
      else if (fin) { const a = m - X.last; if (a >= X.round - X.last - WIND.up) name = 'still'; else if (a >= 0) name = 'end'; else if (a >= -WIND.drag) name = 'still'; else { pace = WIND.slow; if (a >= -WIND.turn) { name = 'd_spin'; from = X.last - WIND.turn; } else { name = 'd_side'; from = X.wind; } } }
      const q = STEPS[name], u = (even(m) - even(from)) * pace; k += (q ? 1 : -1) * dt / .45; k = Math.min(1, Math.max(0, k)); const e0 = end; end = Math.min(1, Math.max(0, end + (name === 'end' ? dt / .45 : -dt / .8))); if (e0 < 1 && end >= 1) clap = true;
      p.go(q ? name : 'stand'); if (q) { const l = p.len(name), t = q[1] + u / q[0] * l; /* person.js adds dt itself */ p.A[name].time = ((t - dt) % l + l) % l; }
      return { clip: name, shoulders: name === 'shoulders' ? 1 : 0, clap, over }; } };
}
