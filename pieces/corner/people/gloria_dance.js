// THE NUMBER (Colin, Dec 27: "the performance dance could be an actual number ... you could even string a few"). Real dances of the library on her body (gloria_dance.py), one after the other, every step on the beat of the tune that is playing. In between only her shoulders, and it ends when the song ends. Her face stays out of it, and the cigarette stays in her hand.
//   const N = dances(p, i);   N.step(dt, song, n, t) before p.step: song and its second t from the evening clock (assets/club/evening.js), n = its half beats -> { clip, shoulders 0..1, clap }   N.k = 0..1 how much of her is dancing;   N.arms = 0..1 the last pose;   N.stop()
//   N.drag, blow, wink, sigh, look (to him), down (her head) 0..1 each, N.close = how far the light has gone down to her face: all by the second of the song
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';
import { glb } from '../strips.js';
import { TUNES, count, strong } from './gloria_beat.js';
// clip: [beats one round takes, second in the clip that falls on a beat]
const STEPS = { d_side: [4, .055], d_square: [4, 0], d_rumba: [4, .5], d_salsa: [8, .13], d_kick: [6, .53], d_spin: [4, 0], d_arms: [12, 0] };
export const DANCES = Object.keys(STEPS);
// THE NUMBERS, one per song (and one more for whoever dances to the same). All marks are SECONDS OF THE FILE, taken from the song itself. acts: [from, clip, part of the pace]; a step always begins on the strong beat next to its mark.
//   'shoulders' = the little dance, 'still' = she stands, 'end' = the pose of an old showgirl on that beat.   close: [second, 0..1] the light goes down to her face, and up again; drag: she smokes; quiet: nobody walks past the stage; hush: the hand with the cigarette is before her mouth, her eyes are down, because there it is SHE who speaks, and her mouth cannot move; look: she looks at him, if he is here; wink, sigh: from .. to
export const NUMBERS = {
  // 15.9 my feet hurt in these slippers · 31 I've danced for better men, dear · 43.5 so leave the milk and go, Nick · 57.2 turn the light off · 65.1 that's the end of the show · 77.3 merry Christmas ... I guess · 82 the band is back · 93.9 the last chord
  mu_gloria: { acts: [[0, 'shoulders'], [23, 'd_side'], [31, 'd_square'], [37.5, 'd_rumba'], [43.5, 'd_salsa'], [50.8, 'd_arms'], [57.2, 'd_side', .5], [65.1, 'd_spin', .5], [72.4, 'still'], [82, 'd_kick'], [93.9, 'end']],
    close: [[57.2, 0], [66, .45], [77, 1], [81.85, 1], [82, 0], [94.6, 0], [97.8, 1]], drag: [[73.4, 75.6]], quiet: [73, 82], hush: [77.6, 81.5], look: [44, 48], wink: [95.6, 96.6], sigh: [16.1, 18.6] },
  // the same with another verse
  mu_gloria_2: { acts: [[0, 'shoulders'], [24, 'd_rumba'], [32, 'd_side'], [40, 'shoulders'], [46, 'd_square'], [54, 'd_side'], [61, 'd_rumba'], [68, 'shoulders'], [72.5, 'd_arms'], [79.8, 'd_salsa'], [86.2, 'd_side', .5], [94.1, 'd_spin', .5], [101.4, 'still'], [111, 'd_kick'], [122.9, 'end']],
    close: [[86.2, 0], [95, .45], [106, 1], [110.85, 1], [111, 0], [123.6, 0], [126.8, 1]], drag: [[102.4, 104.6]], quiet: [102, 111], hush: [106.6, 110.5], look: [73, 77], wink: [124.6, 125.6], sigh: [17.5, 20] },
  // NOEL does the least possible, and every bit of it exactly on the beat. In the middle the band stops dead for four seconds (94.6 to 99.4): so does she, just as she stands. She goes before the tune has ended
  mu_club: { acts: [[52, 'still'], [75, 'd_side', .5], [82, 'still'], [89.8, 'shoulders'], [103.2, 'still']], close: [[110, 0], [114.8, .8], [116.4, .8], [117, 0]], drag: [], look: [96.4, 98.8], freeze: [94.6, 99.45], leave: 116.8,
    turns: [82, 83.7, 85.5, 87.2], bits: [[57.5, 59.1, 'lift', 1], [61, 62.6, 'lift', -1], [64.5, 65.9, 'point', [-.52, 1.02, .30]], [66.2, 67.7, 'point', [.10, 1.02, .46]], [68, 69.4, 'point', [-.34, 1.62, .28]], [69.7, 71.0, 'point', [-.34, .84, .34]], [71.9, 74.4, 'watch'], [103.2, 106.2, 'ear'], [106.8, 109.8, 'yawn'], [110.2, 113.2, 'watch'], [114.8, 116.3, 'tada']] },
  // HOLLY gives everything, half a beat late from the first step to the last (late). She turns too far and waves to the wall; in the quiet before the last bang (102.5 to 107.4) she is out of breath, and the bang finds her with her hands on her knees
  mu_lounge: { late: 1, acts: [[44, 'still'], [47.6, 'd_salsa'], [55.9, 'd_kick'], [70, 'shoulders'], [77.8, 'd_spin', 1.5], [83.2, 'still'], [88.4, 'd_square', 1.5], [91.4, 'still'], [95.4, 'd_kick'], [102.2, 'still']], close: [[103, 0], [106.6, .7], [107.3, .7], [107.45, 0]], drag: [], look: [92.6, 94.6], sigh: [91.6, 92.4],
    turns: [[83.2, 2], [87.0, 2]], bits: [[44, 47.2, 'wave'], [74.4, 77.2, 'wave'], [83.9, 86.6, 'wave'], [91.8, 94.8, 'heart'], [102.6, 107.55, 'pant'], [107.75, 109.0, 'up']] } };
let clips = null; const load = () => clips ||= glb(new GLTFLoader(), new URL('./gloria_dance.glb', import.meta.url).href).then(async g => [...g.animations, ...await glb(new GLTFLoader(), new URL('./gloria_steps.glb', import.meta.url).href).then(q => q.animations).catch(() => [])]).catch(() => { clips = null; return []; });
const ease = x => x * x * (3 - 2 * x), sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return ease(x); };
// half beats (the off-beat falls late) -> beats that run evenly
const even = (n, w) => { const i = Math.floor(n / 2), f = n - i * 2; return i + (f < 1 ? f * w : w + (f - 1) * (1 - w)); };
// the marks of a number in half beats of its song, each on a strong beat; the pose falls exactly on its own
const LIST = {}, list = song => LIST[song] ||= NUMBERS[song].acts.map(([t, c, pace = 1]) => [c === 'end' ? 2 * Math.round(count(song, t) / 2) : strong(song, t), c, pace]);
export function dances(p) {
  let has = false, k = 0, end = 0, on = false, X = null, t5 = 0;
  load().then(L => { for (const c of L) { const a = p.A[c.name] = p.mix.clipAction(c); a.play(); a.paused = true; a.setEffectiveWeight(0); p.w[c.name] = 0; } has = L.length > 0; });
  const bits = [], K9 = { lift: .10, point: .14, tada: .22, up: .13, wave: .3, pant: .5 };
  const win = (q, up, down = up) => on && q ? sm(t5, q[0] - up, q[0]) * (1 - sm(t5, q[1], q[1] + down)) : 0;
  return { get ready() { return has; }, get k() { return ease(k); }, get arms() { return ease(end); },
    get drag() { if (!on) return null; let m = win(X.hush, .8, .45); for (const q of X.drag) m = Math.max(m, win(q, 1.5, 1.3)); return m; }, get blow() { let b = 0; if (on) for (const q of X.drag) if (t5 > q[1] + .5 && t5 < q[1] + 2.4) b = 1 - (t5 - q[1] - .5) / 1.9; return b; },
    get wink() { return win(X?.wink, .3); }, get freeze() { return on && !!X.freeze && t5 > X.freeze[0] && t5 < X.freeze[1]; }, /* quarter turns, each on its beat: radians so far */ get turn() { let a = 0; if (on && X.turns) for (const q of X.turns) { const [t, n] = Array.isArray(q) ? q : [q, 1]; if (t5 >= t) a += n * Math.PI / 2; } return a; }, /* what else she does just now: { is, k 0..1, with } */ get bits() { bits.length = 0; if (on && X.bits) for (const [a, b, is, w] of X.bits) { const e = K9[is] || .3, k = sm(t5, a - e, a) * (1 - sm(t5, b, b + e * 1.6)); if (k > .001) bits.push({ is, k, with: w }); } return bits; },
    get sigh() { return win(X?.sigh, .9, 1); }, get look() { return win(X?.look, .7, 1.2); }, get down() { return win(X?.hush, .8, .3); },
    get close() { if (!on || !X.close) return 0; const C = X.close; if (t5 <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (t5 < C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * sm(t5, C[i - 1][0], C[i][0]); return C[C.length - 1][1]; },
    stop() { k = end = 0; on = false; },
    // away from the number for a moment (somebody stands before her)
    rest(dt) { k = Math.max(0, k - dt / .45); end = Math.max(0, end - dt / .6); on = false; },
    step(dt, song, n, t) { X = NUMBERS[song]; on = true; n -= X.late || 0; t5 = t - (X.late ? .35 : 0); let name = 'shoulders', from = 0, pace = 1, clap = false; for (const [f, c, v] of list(song)) if (n >= f) { name = c; from = f; pace = v; }
      const q = STEPS[name], w = TUNES[song].swing, u = (even(n, w) - even(from, w)) * pace; k = Math.min(1, Math.max(0, k + (q ? 1 : -1) * dt / .45)); const e0 = end; end = Math.min(1, Math.max(0, end + (name === 'end' ? dt / .45 : -dt / .8))); if (e0 < 1 && end >= 1) clap = true;
      p.go(q ? name : 'stand'); if (q) { const l = p.len(name), t = q[1] + u / q[0] * l; /* person.js adds dt itself */ p.A[name].time = ((t - dt) % l + l) % l; }
      return { clip: name, shoulders: name === 'shoulders' ? 1 : 0, clap }; } };
}
