// Big bulbs on a cable between any two points: opt.a, opt.b (metres), opt.n bulbs, opt.sag. From outside: thing.parts.string.userData.set(i, on)
import * as T from 'three';
import { Bulbs, lerp, SNOW, clamp } from './util.js';
export function string(P, o = {}) {
  const a = o.a || [-1.5, 2.3, 0], b = o.b || [1.5, 2.3, 0], d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), n = o.n || Math.max(3, Math.round(len / .55)), sag = o.sag ?? len * .13, s = o.s || 1, L = new Bulbs(P, 'string', { at: a }), B = L.B, at = t => [d[0] * t, d[1] * t - sag * 4 * t * (1 - t), d[2] * t], yaw = Math.atan2(-d[2], d[0]);
  for (let i = 0; i < n; i++) { const p = at((i + .5) / n); L.add(...p, i + (o.odd || 0), s, !(o.dead || []).includes(i), o.far ? 4 : 7, i % 3 === 1 ? .12 : -.05); if (!o.far && o.snow !== 0) B.push(p[0], p[1] - .015, p[2], yaw).cap([-.05, 0, 0], [.05, 0, 0], .1, .04, { lit: .6 }).pop(); }
  const k = o.far ? n : n * 3, C = Array.from({ length: k + 1 }, (_, i) => at(i / k)); B.path(C, .034, 0x262d27, 0); if (!o.far && o.snow !== 0) for (let i = 0; i < k; i++) if (i % 3 !== 1 || i % 2) B.seg([C[i][0], C[i][1] + .02, C[i][2]], [C[i + 1][0], C[i + 1][1] + .02, C[i + 1][2]], .016 + (i % 2) * .008, 0xd9d0b4, 0);
  if (o.hooks !== 0) { const H = P.part('hooks', { mat: 'metal' }); for (const [p, q] of [[a, -1], [b, 1]]) { H.push(...p, yaw); H.rbox(-.045 + q * .05, .045 + q * .05, -.1, .1, -.03, .03, .012, { c: 0x4c564f, t: 'metal' }); for (const y of [-.06, .06]) H.box(q * .05 - .012, q * .05 + .012, y - .012, y + .012, .03, .036, { c: 0x20241c, ink: 0 }); H.cap([-.05 + q * .05, .095, 0], [.05 + q * .05, .095, 0], .08, .035, { lit: .6 }); H.pop(); } }
  P.spot('a', a); P.spot('b', b); for (let i = 0; i < n; i++) P.spot('bulb' + i, at((i + .5) / n).map((v, j) => v + a[j]));
  const ax = new T.Vector3(...d).normalize(), q = new T.Quaternion(); let was = -1;
  // each bulb stutters before it dies. SOUND: glass tick, faint electric fizz
  return { acts: { out: { time: n * .32, move(k, p) { if (!p.string.userData.set) L.start(p); const x = k * n; L.at.forEach((b, i) => L.set(p, i, b.first && (x <= i || (x < i + .8 && Math.sin((x - i) * 47) > -.1)) ? 1 : 0)); } } },
    step(dt, t, p) { p.string.quaternion.copy(q.setFromAxisAngle(ax, Math.sin(t * 1.5 + a[0]) * .07 + Math.sin(t * .6 + a[2]) * .05)); } };
}
