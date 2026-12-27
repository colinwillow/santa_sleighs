// How the car rides: always a little up and down, once the back steps out while he smokes, once it flies over a heap of snow. ride(t) says where it is, everything periodic.
import { LEN, wave } from './scene.js';
export const SWERVE = 4.45, JUMP = 6.85, AIR = .78, SLAM = JUMP + AIR;
const at = (t, a) => { let s = (t - a) % LEN; if (s > LEN / 2) s -= LEN; if (s < -LEN / 2) s += LEN; return s; }, bump = x => x > 0 && x < 1 ? Math.sin(x * Math.PI) ** 2 : 0;
export function ride(t) {
  const w = at(t, SWERVE), j = at(t, JUMP), u = j / AIR, air = u > 0 && u < 1 ? 4 * u * (1 - u) : 0, back = bump(w / 1.15) - .55 * bump((w - .85) / .95) + .20 * bump((w - 1.5) / .7), duck = bump((j + .30) / .34), l = j - AIR, after = l > 0 && l < 1.6 ? Math.exp(-l * 3.4) * Math.cos(l * 12) : 0;
  return { x: .05 * wave(t, 5) - .10 * back, hop: .80 * air, air, u: Math.min(1, Math.max(0, u)), y: .035 * wave(t, 10) + .022 * wave(t, 17, 1) - .09 * duck - .15 * after, pitch: .030 * wave(t, 10, 1.2) + .020 * wave(t, 23) + .06 * duck + (u > 0 && u < 1 ? -.20 * Math.cos(u * Math.PI) * Math.sin(u * Math.PI) ** .5 : 0) + .07 * after, roll: .026 * wave(t, 7) + .016 * wave(t, 19, 2) + .10 * back, yaw: .020 * wave(t, 6) - .34 * back, steer: .75 * back, back };
}
