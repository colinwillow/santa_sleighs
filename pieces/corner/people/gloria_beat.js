// THE SHOULDER DANCE (docs/CLUB.md: two cops in a car). Opposite shoulders go up and down, small, exactly on the beat of the tired tune in the room; she drifts a little to one side, stays there, then to the other. The rest of her hardly moves, her face not at all.
//   const Q = clock(A);  Q.step(dt, rate) every frame, rate = how fast the tune runs just now;   Q.n = beats since it began (a half beat of the tune: .4 s), whole numbers = a shoulder is up
//   shimmy(K, p, n, k)  after her clip: K = tools(p), k = 0..1 how much;   drift(n) = metres she has gone to her left
import * as T from 'three';
import { playing } from '../../../assets/sound.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// measured in cl_floor_loop: seconds of one half beat, how many the loop has, when the first one falls
export const TUNE = { loop: 'cl_floor_loop', half: .40125, all: 128, first: .225 };
// up: radians of the shoulder girdle; arm: how much of it the arms take back, so that they hang; out: arms away from her body; chest, head: against the shoulders; go: from which part of a beat to which they move; wide: metres she drifts; bars: beats there, stay, back, stay
export const SHOULDERS = { up: .50, arm: .86, out: .12, chest: .060, twist: .06, head: .035, go: [.34, .97], back: .10, wide: .34, tilt: .05, bars: 8 };
export function clock(A) { let n = 0; return { get n() { return n; }, step(dt, rate = 1) { n += dt * rate / TUNE.half; const q = playing(A.root, TUNE.loop); if (q === null) return; let d = ((q - TUNE.first) / TUNE.half - n) % TUNE.all; if (d > TUNE.all / 2) d -= TUNE.all; if (d < -TUNE.all / 2) d += TUNE.all; n += Math.abs(d) > 3 ? Math.round(d / 2) * 2 + (d - Math.round(d / 2) * 2) * .2 : d * (1 - Math.exp(-6 * dt)); } }; }
// 1 = her left shoulder is up, -1 = her right one; on every whole number one of them has arrived
export const saw = n => { const i = Math.floor(n), f = n - i, a = i % 2 ? -1 : 1, e = sm(f, ...SHOULDERS.go); return a * (1 - 2 * e) * (1 - SHOULDERS.back * Math.sin(Math.PI * clamp(f / SHOULDERS.go[0]))); };
export const drift = n => { const b = SHOULDERS.bars, u = ((n % (b * 4)) + b * 4) % (b * 4), q = Math.floor(u / b), f = u % b, /* step by step, each on a beat */ s = Math.min(1, (Math.floor(f / 2) + sm(f / 2 % 1, .1, .8)) / (b / 2)); return SHOULDERS.wide * [-1 + 2 * s, 1, 1 - 2 * s, -1][q]; };
const side = new T.Vector3(), fwd = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export function shimmy(K, p, n, k) { if (k <= .001) return; const S = SHOULDERS, s = saw(n) * k, d = drift(n) / S.wide * k, m = p.B.model; side.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)); fwd.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
  K.turn('Spine1', fwd, -d * S.tilt); K.turn('Spine2', fwd, -s * S.chest); K.turn('Spine2', UP, s * S.twist);
  for (const [n1, q] of [['Left', 1], ['Right', -1]]) { K.turn(n1 + 'Shoulder', fwd, s * S.up); K.turn(n1 + 'Arm', fwd, -s * S.up * S.arm + q * S.out * k); }
  // the head stays where it is, straight: only the smallest nod against it
  K.turn('Neck', fwd, s * S.chest * .5 + d * S.tilt * .5); K.turn('Head', fwd, s * S.chest * .5 + d * S.tilt * .5); K.turn('Head', UP, -s * S.twist); void m; }
