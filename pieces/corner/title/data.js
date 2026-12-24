// What the 3D sign and the flat loading picture share, so that one turns into the other without a jump. Light on purpose: no three.js in here.
import { layout, dist, loops } from './letters.js';
// ---- the words. Change them here.
export const WORDS = [
  { text: 'SILENT', x: -.2, y: 6.78, w: 5.0, h: 1.4, rot: -.085, pl: 'tRed', col: 0, size: .95, low: .06 },
  { text: 'NIGHT', x: 0, y: 5.32, w: 6.9, h: 1.62, rot: -.062, pl: 'tYel', col: 1, size: 1.12, nose: .8 },
  { text: 'SHIFT', x: -.55, y: 3.86, w: 4.5, h: 1.32, rot: -.05, pl: 'tRed', col: 0, size: .88 },
];
export const AT = [-.65, 0, -8.6], YAW = .30, FRONT = .17, DEPTH = .475, TUBE = .034;
export const ARROW = { x: 2.45, y: 3.62, z: .06, rot: -.07, pts: [[-1.0, -.3], [.18, -.3], [.18, -.78], [1.12, 0], [.18, .78], [.18, .3], [-1.0, .3]], bulbs: [[-.78, .17], [-.36, .17], [.06, .17], [.38, .46], [.63, .24], [.9, 0], [.63, -.24], [.38, -.46], [.06, -.17], [-.36, -.17], [-.78, -.17]] };
export const MOON = { x: 2.98, y: 7.42, s: 1.75, rot: -.1, hat: { rot: .30, at: [.17, .62], line: [[0, -.05], [-.02, .22], [-.13, .46], [-.36, .62], [-.64, .62], [-.92, .42], [-1.10, .10], [-1.17, -.22]], rad: [.50, .49, .43, .345, .265, .195, .135, .09], pom: [-1.19, -.40, .21] } };
// the frame (a = width / height): lens f and where its middle lies (hx, hy), looking up by tilt from p. Upright phones: the sign stands higher (up). him and man: where Santa and the snowman wait (x, z, yaw; x, y, z, yaw, size)
export const VIEW = a => a < 1 ? { f: Math.min(.66, 1.30 * a), hx: .5, hy: .575, tilt: .13, up: 1.15, p: [-.55, 1.6, 1.35], him: [.36, -3.2, -.12], man: [-1.44, -.02, -3.5, .30, .60] } : { f: .88, hx: .47, hy: .775, tilt: .13, up: 0, p: [-.75, 1.0, -.05], him: [-.60, -4.05, .1], man: [-2.52, -.02, -4.4, .42, .60] };
export const rnd = s => { let a = s * 7919 + 13 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export function outline(W) { const w = W.w / 2, h = W.h / 2, k = W.nose || 0, end = (s, q) => [s * (w - k * 1.05) + Math.cos(q * Math.PI / 180) * k * 1.05, Math.sin(q * Math.PI / 180) * h]; return k ? [[-w + k * 1.05, -h], [w - k * .95, -h], ...[-60, -36, -12, 12, 36, 60].map(q => end(1, q)), [w - k * .95, h], [-w + k * 1.05, h], ...[120, 144, 168, 192, 216, 240].map(q => end(-1, q))] : [[-w + .1, -h], [w - .16, -h], [w, h], [-w - .06, h]]; }
// every letter of every word: its number, how far a point is from its strokes (f, metres, on the board), the box round it, the tube's distance and height, and how crooked it hangs
export function letters() {
  const R = rnd(77); let id = 0; return WORDS.flatMap((W, word) => { const { letters: Ls, w: lw } = layout(W.text, W.col ? .40 : .33), s = Math.min(W.size, (W.w - (W.nose ? W.nose * 2.3 : .75)) / lw), ox = -lw / 2;
    return Ls.map(L => { const f0 = dist(L.strokes); return { id: id++, word, ch: L.ch, s, f: (x, y) => f0(x / s - ox, y / s + .5) * s, box: [(L.x + ox - .3) * s, -.8 * s, (L.x + L.w + ox + .3) * s, .8 * s], x0: (L.x + ox) * s, x1: (L.x + L.w + ox) * s, iso: W.col ? .078 : .062, z: FRONT + (W.col ? .135 : .075), jig: (R() - .5) * .014, dy: (R() - .5) * .04 - (W.low || 0) }; }); });
}
export const tubes = L => loops(L.f, L.box, L.iso, .024, .0025), faces = L => loops(L.f, L.box, .148, .032, .004);
// snow: on which board (3 = arrow), from a to b along its upper edge, height, how far the lip hangs, seed, depth; `on` = a slab lying askew: x, y, z, turns y x z
const w = i => WORDS[i].w / 2, h = i => WORDS[i].h / 2, top = i => () => h(i) + .03, bend = (i, k) => x => { const e = Math.max(0, Math.abs(x) - (w(i) - k * 1.05)) / (k * 1.05); return h(i) * Math.sqrt(Math.max(0, 1 - e * e)) + .03; }, B1 = bend(1, .8);
export const DRIFTS = [
  { on: 0, a: -w(0) - .12, b: -w(0) + 1.55, y: top(0), h: .30, hang: .17, seed: 5, w: 1.1 }, { on: 0, a: -w(0) + 1.35, b: -w(0) + 2.35, y: top(0), h: .19, hang: .13, seed: 6 }, { on: 0, a: w(0) - .85, b: w(0) - .1, y: top(0), h: .08, hang: .05, seed: 8, w: .8 },
  { on: 0, at: [w(0) - 1.75, h(0) + .06, .06, .05, .20, -.19], a: -.62, b: .52, y: () => 0, h: .34, hang: .20, seed: 14, w: 1.2 },
  { on: 1, a: -w(1) + .12, b: -w(1) + 1.25, y: B1, h: .30, hang: .20, seed: 12, w: 1.1 }, { on: 1, a: w(1) - 1.0, b: w(1) - .1, y: B1, h: .24, hang: .18, seed: 15 }, { on: 1, a: -w(1) + 1.4, b: -w(1) + 2.2, y: top(1), h: .08, hang: .05, seed: 19, w: .8 }, { on: 1, a: .1, b: 1.0, y: top(1), h: .09, hang: .06, seed: 20, w: .8 }, { on: 1, a: 1.5, b: 2.1, y: top(1), h: .07, hang: .05, seed: 21, w: .8 },
  { on: 2, a: -w(2) - .1, b: -w(2) + .75, y: top(2), h: .22, hang: .16, seed: 23 }, { on: 2, a: -.6, b: .5, y: top(2), h: .07, hang: .05, seed: 27, w: .8 },
  { on: 3, a: -.95, b: .08, y: () => .33, h: .13, hang: .08, seed: 31, w: .8 }, { on: 3, at: [.62, .42, 0, 0, 0, -.70], a: -.5, b: .52, y: () => .06, h: .2, hang: .13, seed: 33, w: .9 },
];
// its shape along x: [x, base, height above it, lip below it, how full the end is, sway]
export function ridge({ a, b, y, h, hang, seed, step = .1 }) {
  const R = rnd(seed), p = [0, 1, 2, 3, 4, 5].map(() => R() * 6.28), l = b - a, k = Math.max(4, Math.round(l / step)); return Array.from({ length: k + 1 }, (_, i) => { const t = i / k, x = a + l * t, e = Math.min(1, Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - Math.min(t, 1 - t) * l / .2), 2))) + .03), T0 = .5 + .5 * Math.sin(x * 5.3 + p[2] + Math.sin(x * 2.1 + p[3])); return [x, y(x), h * 1.3 * e * (.80 + .27 * Math.sin(x * 3.4 + p[0]) + .15 * Math.sin(x * 6.7 + p[1])), hang * e * (.3 + .25 * Math.sin(x * 2.3 + p[4]) + .75 * T0 * T0), e, .02 * Math.sin(x * 4 + p[5]), p[0]]; });
}
