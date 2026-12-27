// A MAN WHO IS IN NO POSE: tipped over, thrown, hanging on Santa, in pieces, coming together again. He stays one of the crowd and costs no draw of his own: every man has one row in the texture of the poses (crowd.js), and here it is written.
//   const X = loose(S, C, { clack });
//   X.stiff(m, row, turn, at)   the whole of him in one piece, in that pose, turned by a quaternion, his soles' middle at `at` (a Vector3)
//   X.burst(m, v, spin)         he goes to pieces from how he is drawn now; v = Vector3, metres a second
//   X.fall(m, dt)               his pieces fly, bounce, lie, sink. X.join(m, k, row, yaw) puts them together again, k 0..1
//   X.pool = the pieces that go into the bag: body and head of each (assets/monsters/leftovers.js, L.also): on, held, lie, p, q, s, v, t, h, kind, fill, gap
import * as T from 'three';
import { PART, N, boxes } from './man.js';
// big: a loose piece is so much larger than on him, so that one sees on a phone what flies there. fall: gravity. keep: these stay and can be collected. sink: after so many seconds the others go, in so many. fill, gap: what one is worth in the bag, seconds between two that take off
export const LOOSE = { big: 1.4, grow: .07, fall: 17, bounce: .36, keep: ['body', 'head'], sink: [4.5, 1.1], fill: .003, gap: [.025, .055], up: [.112, .02] };
const V = () => new T.Vector3(), R = Math.random, rnd = (a, b) => a + R() * (b - a), BOX = boxes(), KEEP = LOOSE.keep.map(k => PART.indexOf(k)), sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// how high the snow one sees lies on this ground: the ploughed road has none
export const snow = (S, x, z) => { const g = S.ground(x, z); return g + (g > .08 ? LOOSE.up[0] : LOOSE.up[1]); };
export function loose(S, C, { clack }) {
  const D = C.pose.image.data, q = new T.Quaternion(), q1 = new T.Quaternion(), a = V(), b = V(), c = V(), Y = new T.Vector3(0, 1, 0), pool = [], X = { pool, live: 0 };
  const at = (row, j) => (row * N + j) * 8, own = m => C.first + m.i, dirty = () => { C.pose.needsUpdate = true; };
  // from now on he is drawn out of his own row: its numbers are metres from (x, y, z), not turned
  const mine = m => { m.row = own(m); m.yaw = 0; m.wide = true; dirty(); };
  const put = (m, j, Q, s, k) => { const o = at(own(m), j); D[o] = Q.x; D[o + 1] = Q.y; D[o + 2] = Q.z; D[o + 3] = Q.w; D[o + 4] = (s.x - m.x) / m.size; D[o + 5] = (s.y - m.y) / m.size; D[o + 6] = (s.z - m.z) / m.size; D[o + 7] = k; };
  X.stiff = (m, row, Q, p) => { m.x = p.x; m.y = p.y; m.z = p.z; for (let j = 0; j < N; j++) { const o = at(row, j); q.set(D[o], D[o + 1], D[o + 2], D[o + 3]).premultiply(Q); a.set(D[o + 4], D[o + 5], D[o + 6]).multiplyScalar(m.size).applyQuaternion(Q).add(p); put(m, j, q, a, 1); } mine(m); };
  // where the middle of each part is drawn now
  const read = (m, j, e, row = m.row, yaw = m.yaw) => { const o = at(row, j); q1.setFromAxisAngle(Y, yaw); e.q.set(D[o], D[o + 1], D[o + 2], D[o + 3]); e.p.copy(BOX[j].c).multiplyScalar(D[o + 7]).applyQuaternion(e.q); e.p.x += D[o + 4]; e.p.y += D[o + 5]; e.p.z += D[o + 6]; e.p.multiplyScalar(m.size).applyQuaternion(q1); e.p.x += m.x; e.p.y += m.y; e.p.z += m.z; e.q.premultiply(q1); };
  const bits = m => m.bits ||= PART.map((n, j) => { const e = { m, j, n, on: 0, held: false, lie: 0, p: V(), q: new T.Quaternion(), s: V(), v: V(), a: V(), w: 0, t: 0, h: .04, kind: 'part', big: false, no: 0, fill: LOOSE.fill, gap: LOOSE.gap, k: 1, f: V(), fq: new T.Quaternion() }; if (KEEP.includes(j)) pool.push(e); return e; });
  const low = e => { const h = BOX[e.j].h, { x, y, z, w } = e.q, s = LOOSE.big * e.m.size; return s * (Math.abs(2 * (x * y + w * z)) * h.x + Math.abs(1 - 2 * (x * x + z * z)) * h.y + Math.abs(2 * (y * z - w * x)) * h.z); };
  X.burst = (m, v, spin = 1) => { const L = bits(m); for (const e of L) { read(m, e.j, e); e.on = 1; e.held = false; e.lie = 0; e.t = 0; e.no++; e.k = 1; e.s.set(1, 1, 1); a.set(e.p.x - m.x, 0, e.p.z - m.z); const l = a.length() || 1, f = rnd(.5, 1.12) * (e.n === 'stand' ? .55 : e.n === 'head' ? 1.15 : 1), g = rnd(-.5, .5); e.v.set(v.x * f + v.z * g + a.x / l * 1.1, v.y * rnd(.55, 1.25) + (e.n === 'head' ? 1.4 : e.n === 'spring' ? 2 : .3), v.z * f - v.x * g + a.z / l * 1.1); e.a.set(R() - .5, R() - .5, R() - .5).normalize(); e.w = rnd(6, 19) * spin; } m.lost = false; m.age = 0; m.apart = true; X.fall(m, 0); };
  X.fall = (m, dt) => { m.age += dt; const g0 = Math.min(1, m.age / LOOSE.grow), big = 1 + (LOOSE.big - 1) * g0; let any = 0; m.x = m.x || 0;
    for (const e of m.bits) { if (!e.on) { put(m, e.j, e.q, e.p, 0); if (KEEP.includes(e.j)) m.lost = true; continue; } any++; e.t += dt;
      if (!e.held && !e.lie) { e.v.y -= LOOSE.fall * dt; e.p.addScaledVector(e.v, dt); if (e.w > .1) e.q.premultiply(q.setFromAxisAngle(e.a, e.w * dt)); const lo = low(e), g = snow(S, e.p.x, e.p.z) - .03 + lo; if (e.p.y < g) { e.p.y = g; if (e.v.y < -1.7) { clack(e, -e.v.y); e.v.y *= -LOOSE.bounce; e.v.x *= .62; e.v.z *= .62; e.w *= .55; e.a.set(R() - .5, R() - .5, R() - .5).normalize(); } else { const f = Math.exp(-6 * dt); e.v.y = 0; e.v.x *= f; e.v.z *= f; e.w *= Math.exp(-9 * dt); /* onto its flat side */ const h = BOX[e.j].h; a.set(+(h.x <= h.y && h.x <= h.z), +(h.y < h.x && h.y <= h.z), +(h.z < h.x && h.z < h.y)).applyQuaternion(e.q); b.set(0, a.y < 0 ? -1 : 1, 0); q.setFromUnitVectors(a, b); e.q.premultiply(q.slerp(q1.identity(), Math.exp(-11 * dt))); if (e.v.lengthSq() < .01 && Math.abs(a.y) > .97) { e.lie = 1; e.y = e.p.y; } } } wall(e); }
      let k = big * e.s.x; e.h = .04; if (!e.held && e.lie) { const go = KEEP.includes(e.j) ? m.lost && m.age > 40 ? (m.age - 40) / LOOSE.sink[1] : 0 : (m.age - LOOSE.sink[0] - e.j * .09) / LOOSE.sink[1]; if (go >= 1) { if (KEEP.includes(e.j)) e.on = 0; k = 0; } else if (go > 0) e.p.y = e.y - go * go * .16; e.gone = go >= 1; }
      e.k = k; a.copy(BOX[e.j].c).multiplyScalar(k * m.size).applyQuaternion(e.q); b.copy(e.p).sub(a); put(m, e.j, e.q, b, k); }
    mine(m); if (!KEEP.some(j => m.bits[j].on)) { if (m.age > LOOSE.sink[0] + LOOSE.sink[1] + 1) { m.apart = false; m.on = false; } } return any; };
  // not into a car or a wall
  function wall(e) { for (const s of X.solids || []) { if (s.y1 < e.p.y || s.y0 > e.p.y + .1) continue; const dx = e.p.x - s.x, dz = e.p.z - s.z; if (s.r != null) { const l = Math.hypot(dx, dz), r = s.r + .05; if (l < r && l > .001) { e.p.x = s.x + dx / l * r; e.p.z = s.z + dz / l * r; e.v.x *= -.3; e.v.z *= -.3; } continue; } const k = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), u = k * dx - n * dz, w = n * dx + k * dz, ox = s.hx + .05 - Math.abs(u), oz = s.hz + .05 - Math.abs(w); if (ox <= 0 || oz <= 0) continue; const mx = ox < oz ? Math.sign(u) * ox : 0, mz = ox < oz ? 0 : Math.sign(w) * oz; e.p.x += k * mx + n * mz; e.p.z += -n * mx + k * mz; e.v.x *= -.3; e.v.z *= -.3; } }
  // nobody came for them: one after the other they jump back to where they belong
  X.start = m => { for (const e of m.bits) { e.f.copy(e.p); if (e.gone) e.f.y = snow(S, e.p.x, e.p.z) - .1; e.fq.copy(e.q); e.held = true; e.gone = false; e.done = false; } };
  const T1 = { p: V(), q: new T.Quaternion() }; X.join = (m, k, row, yaw) => { for (const e of m.bits) { const u = sm((k * 1.6 - e.j * .06) / .9); read(m, e.j, T1, row, yaw); e.p.lerpVectors(e.f, T1.p, u); e.p.y += Math.sin(u * Math.PI) * .22; e.q.slerpQuaternions(e.fq, T1.q, u); if (u >= 1 && !e.done) { e.done = true; clack(e, 2.4); } const s = LOOSE.big + (1 - LOOSE.big) * u; a.copy(BOX[e.j].c).multiplyScalar(s * m.size).applyQuaternion(e.q); b.copy(e.p).sub(a); put(m, e.j, e.q, b, s); } mine(m); };
  X.whole = m => { for (const e of m.bits || []) { e.on = 0; e.held = false; } m.apart = false; m.wide = false; };
  X.pop = m => { for (const e of m.bits || []) e.on = 0; m.apart = false; m.on = false; };
  return X;
}
