// THE SHOULDER DANCE (docs/CLUB.md: two cops in a car). Opposite shoulders go up and down, small, exactly on the beat of the tired tune in the room; she drifts a little to one side, stays there, then to the other. The rest of her hardly moves, her face not at all.
//   const Q = clock(A);  Q.step(dt, rate) every frame, rate = how fast the tune runs just now;   Q.n = half beats since it began, whole numbers = a shoulder is up: even ones on the beat (.87 s), odd ones on the off-beat of the shuffle, two thirds later
//   shimmy(K, p, n, k)  after her clip: K = tools(p), k = 0..1 how much;   drift(n) = metres she has gone to her left
import * as T from 'three';
import { playing } from '../../../assets/sound.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// measured in mu_club (tired blues, about 69 beats a minute). A band, not a clock: it runs a little, it drags at the end, so every single beat is written down. first: when the first one falls, gaps: from each to the next, both in thousandths of a second (34 bars, the last gap leads into the beginning again); swing: where between two beats the off-beat falls
export const TUNE = { loop: 'mu_club', first: 150, swing: .667, gaps: [940, 891, 827, 891, 830, 871, 837, 888, 859, 917, 847, 889, 849, 882, 865, 883, 844, 895, 842, 902, 845, 863, 854, 887, 853, 888, 852, 894, 848, 876, 850, 888, 847, 889, 853, 878, 869, 895, 841, 903, 877, 823, 829, 879, 841, 844, 840, 870, 896, 896, 865, 886, 860, 886, 850, 887, 873, 870, 884, 894, 852, 879, 845, 894, 869, 870, 861, 877, 886, 872, 853, 875, 869, 874, 865, 871, 872, 860, 873, 881, 900, 862, 875, 874, 874, 862, 872, 880, 886, 863, 871, 899, 855, 873, 871, 894, 881, 867, 872, 833, 837, 870, 878, 894, 895, 893, 866, 887, 921, 872, 856, 868, 873, 854, 900, 886, 897, 912, 868, 878, 881, 885, 883, 892, 938, 917, 918, 963, 943, 888, 893, 878, 878, 854, 881, 870] };
// AT[i] = second in the file at which half beat i falls
const AT = [TUNE.first / 1000]; for (const g of TUNE.gaps) { const t = AT[AT.length - 1]; AT.push(t + g / 1000 * TUNE.swing, t + g / 1000); }
const ALL = AT.length - 1, LEN = AT[ALL] - AT[0], seg = n => ((Math.floor(n) % ALL) + ALL) % ALL, long = n => { const i = seg(n); return AT[i + 1] - AT[i]; };
// second in the file -> half beats
export const count = t => { t = ((t - AT[0]) % LEN + LEN) % LEN + AT[0]; let a = 0, b = ALL; while (b - a > 1) { const m = (a + b) >> 1; AT[m] <= t ? a = m : b = m; } return a + (t - AT[a]) / (AT[a + 1] - AT[a]); };
// up: radians of the shoulder girdle; arm: how much of it the arms take back, so that they hang; out: arms away from her body; chest, head: against the shoulders; go: from which part of a beat to which they move; wide: metres she drifts; bars: beats there, stay, back, stay
export const SHOULDERS = { up: .50, arm: .86, out: .12, chest: .060, twist: .06, head: .035, go: [.34, .97], back: .10, wide: .34, tilt: .05, bars: 8 };
export function clock(A) { let n = 0; return { get n() { return n; }, step(dt, rate = 1) { n += dt * rate / long(n); const q = playing(A.root, TUNE.loop); if (q === null) return; let d = (count(q) - n) % ALL; if (d > ALL / 2) d -= ALL; if (d < -ALL / 2) d += ALL; n += Math.abs(d) > 3 ? Math.round(d / 2) * 2 + (d - Math.round(d / 2) * 2) * .2 : d * (1 - Math.exp(-6 * dt)); } }; }
// 1 = her left shoulder is up, -1 = her right one; on every whole number one of them has arrived
export const saw = n => { const i = Math.floor(n), f = n - i, a = i % 2 ? -1 : 1, e = sm(f, ...SHOULDERS.go); return a * (1 - 2 * e) * (1 - SHOULDERS.back * Math.sin(Math.PI * clamp(f / SHOULDERS.go[0]))); };
export const drift = n => { const b = SHOULDERS.bars, u = ((n % (b * 4)) + b * 4) % (b * 4), q = Math.floor(u / b), f = u % b, /* step by step, each on a beat */ s = Math.min(1, (Math.floor(f / 2) + sm(f / 2 % 1, .1, .8)) / (b / 2)); return SHOULDERS.wide * [-1 + 2 * s, 1, 1 - 2 * s, -1][q]; };
const side = new T.Vector3(), fwd = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export function shimmy(K, p, n, k) { if (k <= .001) return; const S = SHOULDERS, s = saw(n) * k, d = drift(n) / S.wide * k, m = p.B.model; side.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)); fwd.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
  K.turn('Spine1', fwd, -d * S.tilt); K.turn('Spine2', fwd, -s * S.chest); K.turn('Spine2', UP, s * S.twist);
  for (const [n1, q] of [['Left', 1], ['Right', -1]]) { K.turn(n1 + 'Shoulder', fwd, s * S.up); K.turn(n1 + 'Arm', fwd, -s * S.up * S.arm + q * S.out * k); }
  // the head stays where it is, straight: only the smallest nod against it
  K.turn('Neck', fwd, s * S.chest * .5 + d * S.tilt * .5); K.turn('Head', fwd, s * S.chest * .5 + d * S.tilt * .5); K.turn('Head', UP, -s * S.twist); void m; }
