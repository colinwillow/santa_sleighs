// What lies behind the free ground, the same as at the end of the street: a dark line of firs, houses in three shapes with a lit and a shaded wall, snow on their roofs, some windows lit and some not, and the factory in the north. Flat shapes, about 2,000 triangles a side, drawn in one go; they stand back when more squares are laid.
import * as T from 'three';
import { Build, rnd } from '../build.js';
const FIR = [0x22332c, 0x2a3f37], FIRLIT = [0x34504a, 0x3d5c53], TIP = 0x7fa095, MIST = 0x476f63;
// walls [lit, shaded]: grey green, slate, faded ochre, faded brick; snow on the roof [its light, its shadow, the edge at the eaves]
const WALL = [[0x4d655c, 0x263731], [0x465c63, 0x233439], [0x6d6348, 0x352f24], [0x694a3d, 0x34241e]], SNOW = [0xa3bdb0, 0x6d9186, 0x3c5a51], CHIM = [0x5e4338, 0x33251f], FRAME = 0x8a9a8b;
// One house, seen from its corner. g = width of the lit gable, l = length of the shaded wall, h = height of the walls, r = of the roof; m = 1 or -1: which way it looks. kind 0 a long low one, 1 a tall one with a small roof over its door, 2 a barn with a broken roof. Gives where its smoke comes out
function house(B, R, x, z, m, kind) {
  const W = WALL[R() * WALL.length | 0], [g, l, h, r] = [[3.4, 6.2, 4.5, 2.1], [3.6, 3.4, 6.6, 2.7], [4.6, 5, 4.3, 3]][kind].map(v => v * (.92 + R() * .22)), x0 = -(g + l) / 2; let k = 0;
  const p = (a, y) => [x + m * (x0 + a), y, z + k], flat = (P, c, t) => { k += .012; const q = P.map(v => p(...v)); B.poly(m < 0 ? q.reverse() : q, { c, e: 1, ink: 0, free: 1, t }); };
  // nobody home = the same painted window asleep (look.js)
  const win = (a, y, w, H, on) => { flat([[a - .09, y - .09], [a + w + .09, y - .09], [a + w + .09, y + H + .09], [a - .09, y + H + .09]], on ? 0xb98a45 : FRAME); k += .012; const q = [p(a, y), p(a + w, y), p(a + w, y + H), p(a, y + H)]; B.quad(...(m < 0 ? [q[1], q[0], q[3], q[2]] : q), { pl: 'win', c: 0xfff0d0, e: 1, ink: 0, free: 1, asleep: !on });
    flat([[a - .16, y - .16], [a + w + .16, y - .16], [a + w + .1, y + .06], [a - .1, y + .04]], SNOW[0]); };
  // the chimney stands behind the ridge
  const c = g / 2 + l * (.3 + R() * .3), top = h + r + 1; flat([[c, h], [c + .42, h], [c + .42, top], [c, top]], CHIM[0], 'brick'); flat([[c + .42, h], [c + .78, h], [c + .78, top - .04], [c + .42, top]], CHIM[1]); flat([[c - .1, top - .05], [c + .88, top - .09], [c + .74, top + .2], [c + .08, top + .24]], SNOW[0]);
  // walls, then the slope of the roof with its shadow side of snow and the dark line under it
  const gable = kind === 2 ? [[0, 0], [g, 0], [g, h], [g * .8, h + r * .62], [g / 2, h + r], [g * .2, h + r * .62], [0, h]] : [[0, 0], [g, 0], [g, h], [g / 2, h + r], [0, h]];
  flat([[g, 0], [g + l, 0], [g + l, h - .12], [g, h]], W[1], 'siding'); flat(gable, W[0], 'siding'); flat([[g, h - .42], [g + l, h - .5], [g + l, h - .1], [g, h]], SNOW[2]);
  const ridge = g / 2 + l * .97, e = [[g - .1, h - .22], [g + l + .35, h - .34]]; if (kind === 2) { flat([[g * .8, h + r * .62], e[0], e[1], [g + l * .97 - g * .16, h + r * .6]], SNOW[1]); flat([[g / 2, h + r], [g * .8, h + r * .6], [g + l * .97 - g * .16, h + r * .58], [ridge, h + r * .97]], SNOW[0]); } else { flat([[g / 2, h + r], ...e, [ridge, h + r * .97]], SNOW[1]); flat([[g / 2, h + r], [g / 2 + g * .2, h + r * .6], [g / 2 + g * .2 + l * .7, h + r * .72], [ridge, h + r * .97]], SNOW[0]); }
  // the snow's edge: a lip at the eaves, a band up both sides of the gable
  flat([[g - .14, h - .3], [g + l * .4, h - .46], [g + l + .4, h - .42], [g + l + .35, h - .2], [g - .1, h - .06]], SNOW[0]); const q = gable.slice(2).map(([a, y]) => [a, y]); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], o = a[0] === g ? .22 : 0, u = b[0] === 0 ? -.3 : 0; flat([[a[0] + o * .6, a[1] - o], [b[0] + u, b[1] + u * .9], [b[0] + u, b[1] + .3 + u * .9], [a[0] + o, a[1] + .22 - o]].reverse(), i < q.length / 2 ? SNOW[1] : SNOW[0]); }
  // windows: about half of them lit
  const on = () => R() < .5; if (kind === 1) { win(g * .32, h - 1.35, 1.1, 1.2, on()); win(g * .3, h - 3.6, 1.2, 1.3, on()); win(g + l * .3, h - 2.2, .95, 1.2, on()); flat([[g + .1, h - 3.1], [g + l * .8, h - 3.2], [g + l * .95, h - 3.75], [g + .1, h - 3.7]], SNOW[1]); }
  else if (kind === 2) { win(g * .36, h + .15, 1.25, 1.15, on()); win(g + l * .3, h - 1.95, 1.2, 1.15, on()); }
  else { win(g * .3, h - 1.6, 1.3, 1.25, on()); win(g + l * .16, h - 1.85, 1.2, 1.15, on()); win(g + l * .6, h - 1.9, 1.2, 1.15, on()); }
  return [x + m * (x0 + c + .4), top + .2, z + k];
}
// one fir: every tier dark with its lit half and snow on that side of its hem
function tree(B, x, y, z, h, w, c) { let n = 0; const flat = (p, c) => { B.poly(p.map(([a, b]) => [x + a, y + b, z + n]), { c, e: 1, ink: 0, free: 1 }); n += .002; }; for (const [a, b, q] of [[0, .5, 1], [.26, .78, .74], [.52, 1, .48]]) { const u = w * q; flat([[-u, a * h], [-u * .3, (a - .035) * h], [u, a * h], [w * .06, b * h], [-w * .06, b * h]], FIR[c]); flat([[-u, a * h], [-u * .3, (a - .035) * h], [-u * .16, (a + .12) * h], [-w * .05, b * h]], FIRLIT[c]); flat([[-u, a * h], [-u * .52, (a - .02) * h], [-u * .5, (a + .07) * h], [-u * .7, (a + .09) * h]], TIP); } }
// the air lies thicker towards the foot: whatever stands far off comes out of it
function mist(ms, y0, y1) { for (const m of ms) { const p = m.geometry.attributes.position, c = m.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const k = .85 * Math.max(0, Math.min(1, (y1 - p.getY(i)) / (y1 - y0))); [16, 8, 0].forEach((s, j) => { c.array[i * 4 + j] += ((MIST >> s & 255) - c.array[i * 4 + j]) * k; }); } } return ms; }
export function horizon(M) {
  const root = new T.Group(), works = new T.Group(), sides = [0, 1, 2, 3].map(k => {
    const B = new Build(), R = rnd(k * 11 + 5), flat = (p, c) => B.poly(p, { c, e: 1, ink: 0, free: 1 });
    // two rows of firs, the front one darker, with gaps in it
    for (const [z, c, n, gap] of [[-34, 1, 46, .24], [-27, 0, 40, .42]]) for (let i = 0; i < n; i++) { if (R() < gap) continue; const x = (i / n - .5) * 150 + R() * 2.5, h = 3.4 + R() * 3.6, w = h * (.2 + R() * .07), y = .2; tree(B, x, y, z - i * .01, h, w, c); }
    // roofs behind them
    for (let i = 0; i < 9; i++) { const [u, y, z] = house(B, R, (i - 4) * 15 + (R() - .5) * 6, -45 - R() * 8, R() < .5 ? 1 : -1, (i + k) % 3);
      // a thin thread of smoke, day and night
      if (i % 3) for (let n = 0; n < 7; n++) { const s = [n, n + 1].map(j => { const f = j / 7; return [u + 1.4 * f * f + .34 * Math.sin(j * 1.5 + i) * f, y + 7 * f, (.1 + .3 * f) * (j === 7 ? .1 : 1)]; }); flat([[s[0][0] - s[0][2], s[0][1], z], [s[0][0] + s[0][2], s[0][1], z], [s[1][0] + s[1][2], s[1][1], z], [s[1][0] - s[1][2], s[1][1], z]], 0x86a89b); }
      // by day smoke from two of three chimneys, leaning with the wind: flat clouds one over the other (gloss 2 = look.js leaves them out at night)
      if (i % 3) { for (let n = 0; n < 6; n++) { const f = n / 5, r = .5 + 1.35 * f, cx = u + 1.1 * f + 4.6 * f * f, cy = y + .2 + 9.5 * f + r * .5, p = [], o = i * 2.1 + n * 1.3; for (let a = 0; a < 14; a++) { const g = a / 14 * 6.283, d = r * (1 + .13 * Math.sin(g * 3 + o) + .07 * Math.sin(g * 5 - o)); p.push([cx + Math.cos(g) * d * 1.15, cy + Math.sin(g) * d, z + .02 + n * .01]); } B.poly(p, { c: n & 1 ? 0x7d8486 : 0x8a8f8f, e: 1, ink: 0, free: 1, gloss: 2 }); } } }
    if (!k) { const F = new Build(); F.quad([-20, 7, -140], [12, 7, -140], [12, 28.3, -140], [-20, 28.3, -140], { pl: 'factory', cut: 1, c: 0x7d8078, e: 1, ink: 0 }).box(-60, 40, -1, 7.4, -141, -140.1, { c: 0x1d2a26, e: 1, ink: 0 }); works.add(...F.meshes(M).filter(m => m.geometry.attributes.position.count)); 
      // from the top of the hill one looks down on its foot: a snowy rise with firs on it stands before that (only where the factory has a place of its own, at())
      const N = new Build(), q = rnd(77), fl = (p, c) => N.poly(p, { c, e: 1, ink: 0, free: 1 }), top = (x, h, s) => h + 1.1 * Math.sin(x * .061 + s) + .6 * Math.sin(x * .17 + s * 2) - Math.max(0, Math.abs(x) - 70) * .045;
      for (const [z, h, s, c] of [[-139.6, 8.6, 0, 0x4b7066], [-134, 6.0, 2, 0x66897d], [-128, 3.4, 4, 0x7d9b8d]]) { for (let x = -150; x < 150; x += 10) fl([[x, -6, z], [x + 10, -6, z], [x + 10, top(x + 10, h, s), z], [x, top(x, h, s), z]], c); for (let i = 0; i < 26; i++) { const x = (i / 26 - .5) * 270 + q() * 8, H = 2.6 + q() * 3, w = H * .24, y = top(x, h, s) - .5, k = z + .1; if (q() < .35 || Math.abs(x + 4) < 15 && s < 1) continue; for (const [a, b, u] of [[0, .6, 1], [.4, 1, .66]]) fl([[x - w * u, y + a * H, k], [x + w * u, y + a * H, k], [x, y + b * H, k]], FIR[i & 1]); } }
      works.userData.rise = N.meshes(M).filter(m => m.geometry.attributes.position.count); works.add(...works.userData.rise); works.userData.thin = 27; works.traverse(m => { m.userData.noShadow = 1; }); root.add(works); }
    const g = new T.Group(); g.userData.thin = 27; g.rotation.y = -k * Math.PI / 2; g.add(...mist(B.meshes(M).filter(m => m.geometry.attributes.position.count), 1.2, 5.2)); g.traverse(m => { m.userData.noShadow = 1; }); root.add(g); return g; });
  // x: where the factory stands, else before the middle
  return { root, at(b, x) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; sides[0].position.set(cx, 0, b.z0); works.position.set(x ?? cx, 0, b.z0); for (const m of works.userData.rise) m.visible = x !== undefined; sides[1].position.set(b.x1, 0, cz); sides[2].position.set(cx, 0, b.z1); sides[3].position.set(b.x0, 0, cz); } };
}
