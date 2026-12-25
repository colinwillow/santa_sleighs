// THINGS THAT BREAK, in slabs. Not cut while he plays: every slab is made in pieces beforehand, stands as one, and comes apart where it lands.
// Building it:   const K = slabs(P, list, { crumbs, puffs });  one entry of the list:
//   { id, m: Matrix4 (its plane: x along, y up, z outwards), polys: [[[u, v], ...], ...] = its pieces, t = thickness, stuff: 'biscuit' (STUFF), look: { out, in, core, tile }, ground: 1 = stands on the ground,
//     on: [[id, how much of that one's hold it gets, 0..1], ...], stop: [[x0, x1, y0, y1, z0, z1], ...] boxes that stop him and his shots, deco(B, piece, [cu, cv]) = what else sticks to that piece }
//   or, for things that are no slab (a beam, a lump): { id, at, rot, half: [x, y, z], build(B), stuff, ground, on, stop }
// While he plays: K.ready(A) once, K.step(dt) every frame, A.strike is set by it. K.free(i, d) lets one go, K.standing(i), K.heap(x, z) = how high the rubble lies there, K.back(i) = mended.
// Who holds whom: hold runs up from the ground along `on`; who gets less than HOLD comes down, the nearest first, slowly.
import * as T from 'three';
export const HOLD = .5;
// g = how fast it falls, hang = how long it hangs by its edge first, wait = how long the next one takes to notice, hard = how fast it must land to come apart, tilt = how crooked it may come to lie
export const STUFF = {
  biscuit: { g: 7.5, hang: [.35, .75], wait: [.30, .24], hard: 1.6, tilt: .10, crumb: 0, hit: 'sb_crack', land: 'sb_crunch', loud: 1 },
  sugar: { g: 9, hang: [0, .05], wait: [.05, .1], hard: 0, tilt: .05, crumb: 1, hit: 'sb_glass', land: 'sb_shard', loud: .6 },
  wood: { g: 9, hang: [0, .1], wait: [.2, .2], hard: 99, tilt: .04, crumb: 2, hit: 'sb_wood', land: 'sb_beam', loud: .9 },
  marzipan: { g: 3.2, hang: [.5, .8], wait: [.6, .4], hard: 99, tilt: .16, crumb: -1, hit: 'sb_soft', land: 'sb_soft', loud: 1, soft: 1 },
};
export const SOUNDS = { sb_crack: ['ms_potcrack_1', 'ms_potcrack_2'], sb_crunch: ['ck_crunch_1', 'ck_crunch_2', 'ck_crunch_3', 'ck_crunch_4'], sb_thud: ['br_rock_1', 'br_rock_2', 'br_rock_3'], sb_glass: ['br_glass_1', 'br_glass_3'], sb_shard: ['br_glass_3'], sb_wood: ['br_wood_1', 'br_wood_3'], sb_beam: ['st_wood_1', 'st_wood_2'], sb_soft: ['st_bag_2', 'st_bag_3'], sb_creak: ['hm_creak_1', 'hm_creak_2'], sb_trickle: ['deb_tok_1', 'deb_tok_2', 'deb_tok_3'] };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const clean = p => p.filter((q, i) => { const n = p[(i + 1) % p.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) > .012; });
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }, inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

// A wall drawn as neighbouring polygons (they may meet anywhere along an edge) becomes slabs with crooked breaks that still fit: corners are shifted, long edges get a kink, both the same for both neighbours.
// keep(u, v) = true: this point stays where it is (the rim of the wall, a door). Gives [{ poly, next: [[j, how], ...] }], how = 'under' (j lies below) 'side' 'over'; seams: [i, j or -1, points]
export function fit(polys, { keep, jag = .07, kink = .55, seed = 1 }) {
  const E = 1e-4, pts = new Map(), key = p => p[0].toFixed(3) + ',' + p[1].toFixed(3); for (const p of polys) for (const q of p) pts.set(key(q), q); const all = [...pts.values()];
  const move = p => keep(p[0], p[1]) ? p : [p[0] + (hash(p[0], p[1], seed) - .5) * 2 * jag, p[1] + (hash(p[1], p[0], seed + 3) - .5) * 2 * jag], seams = new Map();
  const out = polys.map((poly, i) => { if (area(poly) < 0) poly = [...poly].reverse(); const ring = []; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), on = all.map(q => { const s = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L; return [s, Math.abs((q[0] - a[0]) * dy - (q[1] - a[1]) * dx) / L, q]; }).filter(([s, d]) => d < .002 && s > E && s < L - E).sort((x, y) => x[0] - y[0]).map(x => x[2]); ring.push(a, ...on); }
    const poly2 = []; for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], A = move(a), B = move(b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), rim = keep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), id = [key(a), key(b)].sort().join('|'), run = [A]; poly2.push(A);
      if (!rim && L > kink) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = move([m[0] + .0007, m[1] + .0003]); poly2.push(q); run.push(q); } run.push(B); const s = seams.get(id); if (s) s.j = i; else seams.set(id, { i, j: -1, run }); }
    return { poly: clean(poly2), next: [] }; });
  const mid = p => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; }, list = [...seams.values()];
  for (const s of list) if (s.j >= 0) { const a = s.run[0], b = s.run[s.run.length - 1], flat = Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]), up = mid(polys[s.i])[1] > mid(polys[s.j])[1]; out[s.i].next.push([s.j, flat ? up ? 'under' : 'over' : 'side']); out[s.j].next.push([s.i, flat ? up ? 'over' : 'under' : 'side']); }
  return { slabs: out, seams: list };
}
// cuts a slab in two along a crooked line, across its longer side
export function halve(poly, seed = 1) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const wide = x1 - x0 > y1 - y0, L = [], n = poly.length;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; L.push({ p: a }, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m: 1 }); } const cx = (x0 + x1) / 2 + (hash(x0, y0, seed) - .5) * (x1 - x0) * .2, cy = (y0 + y1) / 2 + (hash(y0, x0, seed) - .5) * (y1 - y0) * .2;
  const find = s => { let best = -1, d = 9; L.forEach((q, i) => { const a = wide ? q.p[0] - cx : q.p[1] - cy, b = wide ? q.p[1] - cy : q.p[0] - cx; if (b * s > 0 && Math.abs(a) < d) { d = Math.abs(a); best = i; } }); return best; }; let i = find(1), j = find(-1); if (i < 0 || j < 0) return [poly]; if (i > j) [i, j] = [j, i];
  const A = L[i].p, B = L[j].p, w = (hash(cx, cy, seed) - .5) * .22, k = [(A[0] * .6 + B[0] * .4) + (wide ? w : 0), (A[1] * .6 + B[1] * .4) + (wide ? 0 : w)], q = [(A[0] * .3 + B[0] * .7) - (wide ? w : 0) * .7, (A[1] * .3 + B[1] * .7) - (wide ? 0 : w) * .7];
  const one = [A, ...L.slice(i + 1, j).filter(x => !x.m).map(x => x.p), B, q, k], two = [B, ...[...L.slice(j + 1), ...L.slice(0, i)].filter(x => !x.m).map(x => x.p), A, k, q]; return [clean(one), clean(two)].some(p => area(p) < .02) ? [poly] : [clean(one), clean(two)];
}
// one piece: outside, inside and the broken rim each in their own colour; ink round the outside
function piece(B, poly, [cu, cv], t, k, cut) {
  const p = poly.map(q => new T.Vector2(q[0] - cu, q[1] - cv)), f = T.ShapeUtils.triangulateShape(p, []), h = t / 2, face = (z, back, o) => { const a = []; for (const [i, j, l] of f) for (const n of back ? [i, l, j] : [i, j, l]) a.push(p[n].x, p[n].y, z); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(a), 3)); g.computeVertexNormals(); B.add(g, { ink: 0, ...o }); };
  face(h, false, { c: k.out, t: k.tile, e: k.e }); face(-h, true, { c: k.in, t: k.tile, e: k.e }); const s = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s.push(a.x, a.y, -h, b.x, b.y, -h, b.x, b.y, h, a.x, a.y, -h, b.x, b.y, h, a.x, a.y, h); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(s), 3)); g.computeVertexNormals(); B.add(g, { c: k.core, ink: 0, t: k.crumb || k.tile, e: k.e });
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; B.seg([a.x, a.y, h + .002], [b.x, b.y, h + .002], cut?.(poly[i], poly[(i + 1) % poly.length]) ? .004 : k.ink ?? .012, undefined, 0); if (!cut?.(poly[i], poly[(i + 1) % poly.length])) B.seg([a.x, a.y, -h - .002], [b.x, b.y, -h - .002], .010, undefined, 0); }
}
export function slabs(P, list, o = {}) {
  const S = list.map((d, i) => ({ ...d, i, k: STUFF[d.stuff || 'biscuit'], bits: [] })), byId = new Map(S.map(s => [s.id, s])), crumbs = [], puffs = [], tint = o.crumbs || [0xb9824a];
  for (const s of S) {
    if (s.build) { const n = 'sb_' + s.id, B = P.part(n, { at: s.at, rot: s.rot, mat: s.stuff }); s.build(B); s.q = new T.Quaternion().setFromEuler(new T.Euler(...(s.rot || [0, 0, 0]), 'YXZ')); s.p = V(...s.at); s.h = s.half; s.bits.push({ n, off: V(), h: s.half }); }
    else { s.q = new T.Quaternion().setFromRotationMatrix(s.m); const e = new T.Euler().setFromQuaternion(s.q, 'YXZ'), box = L => { let x0 = 99, x1 = -99, y0 = 99, y1 = -99; for (const p of L) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2]; }, W = box(s.polys), z = -s.t / 2; s.p = V(W[0], W[1], z).applyMatrix4(s.m); s.h = [W[2], W[3], s.t / 2]; s.c = W;
      const key = q => q[0].toFixed(3) + q[1].toFixed(3), seen = new Map(); for (const p of s.polys) for (let i = 0; i < p.length; i++) { const k = [key(p[i]), key(p[(i + 1) % p.length])].sort().join('|'); seen.set(k, (seen.get(k) || 0) + 1); } const cut = (a, b) => seen.get([key(a), key(b)].sort().join('|')) > 1;
      s.polys.forEach((poly, j) => { const c = box([poly]), n = `sb_${s.id}_${j}`, B = P.part(n, { at: V(c[0], c[1], z).applyMatrix4(s.m).toArray(), rot: [e.x, e.y, e.z], mat: s.stuff || 'food', hp: 1 }); piece(B, poly, c, s.t, s.look, cut); s.bits.push({ n, off: V(c[0] - W[0], c[1] - W[1], 0), h: [c[2], c[3], s.t / 2], poly, c }); });
      if (s.deco) s.bits.forEach((b, j) => s.deco(P.part(b.n), j, b.c, (u, v) => (s.bits.findIndex(x => inside(x.poly, u, v)) + s.bits.length) % s.bits.length === j)); }
    s.boxes = (s.stop || []).map(b => { P.box(...b, s.bits[0].n, s.high ? 'roof' : o.n); return P.solids[P.solids.length - 1]; });
  }
  for (const s of S) s.on = (s.on || []).map(([id, w]) => [byId.get(id), w]).filter(x => x[0]);
  for (let i = 0; i < (o.crumbN ?? 36); i++) { const n = 'sbc' + i, B = P.part(n, { at: [0, -5, 0], mat: 'food' }), g = new T.TetrahedronGeometry(1); g.scale(1, .7, .85); B.add(g, { c: tint[i % tint.length], ink: 0 }); crumbs.push({ n, life: 0 }); }
  for (let i = 0; i < (o.puffN ?? 10); i++) { const n = 'sbp' + i, B = P.part(n, { at: [0, -5, 0], mat: 'snow' }); B.add(new T.IcosahedronGeometry(1, 0), { c: o.puff || 0xd8cdb0, ink: 0, hull: 1 }); puffs.push({ n, life: 0 }); }
  return engine(S, crumbs, puffs, o);
}
function engine(S, crumbs, puffs, o) {
  const K = { S, moving: 0, down: 0, hits: 0 }, bodies = [], queue = [], a = V(), b = V(), c = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), R = (x, y) => x + Math.random() * (y - x); let A = null, parts = null, clock = 0, dirty = false, look = 0, quiet = 0, said = 0, still = false, world = null;
  for (const s of S) { s.st = 0; s.hurt = 0; }
  // ---- the rubble: a grid of heights round the house, in its own axes
  const CS = .25, G0 = -6.5, N = 52, H = new Float32Array(N * N), cell = (x, z) => { const i = Math.floor((x - G0) / CS), j = Math.floor((z - G0) / CS); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; }, high = (x, z) => { const k = cell(x, z); return k < 0 ? 0 : H[k]; };
  // softened, so nothing under his boots has a step; that is what he walks on
  K.heap = (x, z) => { const u = (x - G0) / CS - .5, w = (z - G0) / CS - .5, i = Math.floor(u), j = Math.floor(w); if (i < 1 || j < 1 || i >= N - 2 || j >= N - 2) return 0; const f = u - i, g = w - j, m = (i, j) => { let s = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) s += H[(j + y) * N + i + x]; return s / 9; }; return Math.min(.9, (m(i, j) * (1 - f) + m(i + 1, j) * f) * (1 - g) + (m(i, j + 1) * (1 - f) + m(i + 1, j + 1) * f) * g); };
  const mean = B => { a.set(1, 0, 0).applyQuaternion(B.q); b.set(0, 1, 0).applyQuaternion(B.q); let s = 0, m = 0; for (const u of [-.6, 0, .6]) for (const v of [-.6, 0, .6]) { const h = high(B.p.x + a.x * B.h[0] * u + b.x * B.h[1] * v, B.p.z + a.z * B.h[0] * u + b.z * B.h[1] * v); s += h; m = Math.max(m, h); } return s / 9 * .6 + m * .4; };
  const lay = B => { a.set(1, 0, 0).applyQuaternion(B.q); b.set(0, 1, 0).applyQuaternion(B.q); const top = B.p.y + B.h[2] * .9, n = Math.ceil(B.h[0] / CS * 2) + 1, m = Math.ceil(B.h[1] / CS * 2) + 1, seen = new Set(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n * 2 - 1) * B.h[0] * .85, v = (j / m * 2 - 1) * B.h[1] * .85, k = cell(B.p.x + a.x * u + b.x * v, B.p.z + a.z * u + b.z * v); if (k >= 0 && !seen.has(k)) { seen.add(k); H[k] = Math.max(H[k], Math.min(1.1, top + a.y * u + b.y * v)); } } };
  // ---- noise: at most a few at once, each a little different
  const say = (n, vol, rate) => { if (said > 3) return; said++; A.say(n, vol, rate * R(.92, 1.08)); };
  const crumb = (p, n, kind, size = .05, v = 1.4, along) => { if (kind < 0) return; for (let i = 0; i < n; i++) { const x = crumbs[look++ % crumbs.length]; x.p = p.clone().add(V(R(-.12, .12), R(-.1, .1), R(-.12, .12))); x.v = V(R(-1, 1), R(.2, 1.3), R(-1, 1)).multiplyScalar(v); if (along) x.v.addScaledVector(along, v); x.s = size * R(.45, 1.2); x.life = R(1.2, 3); x.w = R(-9, 9); x.a = R(0, 6); } };
  const puff = (p, s) => { const x = puffs.find(x => x.life <= 0); if (!x) return; x.p = p.clone(); x.s = s; x.life = x.all = R(.45, .75); x.v = V(R(-.4, .4), .35, R(-.4, .4)); };
  // ---- who still has hold
  function hold() { const h = S.map(s => s.st === 0 && s.ground ? 1 : 0); for (let n = 0, ch = true; ch && n < 60; n++) { ch = false; for (const s of S) if (s.st === 0 && !s.ground) { let m = 0; for (const [q, w] of s.on) if (q.st === 0) m = Math.max(m, h[q.i] * w); if (m > h[s.i] + .001) { h[s.i] = m; ch = true; } } } return h; }
  function check() { dirty = false; const h = hold(), src = K.last || V(); for (const s of S) if (s.st === 0 && h[s.i] < HOLD) { s.st = 1; const [w, r] = s.k.wait, d = s.p.distanceTo(src); s.t = clock + w + d * r + R(0, .18); queue.push(s); } queue.sort((x, y) => x.t - y.t); if (queue.length > 3 && clock > quiet) { quiet = clock + 1.4; say('sb_creak', Math.min(1, .4 + queue.length * .05), .7); } }
  const gone = s => { for (const b of s.boxes) { const i = A.solids.indexOf(b); if (i >= 0) A.solids.splice(i, 1); } K.down++; dirty = true; still = false; };
  // it lets go: d = which way it is pushed (house axes), hard = thrown, not dropped
  K.free = (s, d, hard = 0) => { if (s.st > 1) return; const n = a.set(0, 0, 1).applyQuaternion(s.q).clone(), way = d ? Math.sign(n.dot(d)) || 1 : Math.random() < .8 ? 1 : -1, u = b.set(1, 0, 0).applyQuaternion(s.q).clone(); s.st = 2; gone(s); K.last = s.p.clone();
    const B = { s, bits: s.bits, p: s.p.clone(), q: s.q.clone(), h: s.h, v: V(), w: V(), n: way, u, hang: hard ? 0 : R(...s.k.hang), t: 0, st: 'hang', from: s.p.clone(), q0: s.q.clone() }; if (hard && d) { B.v.copy(d).multiplyScalar(hard).setY(hard * .25 + Math.max(0, d.y) * hard); B.w.copy(u).multiplyScalar(way * R(.6, 1.6)); B.st = 'fly'; } bodies.push(B); if (s.k.crumb >= 0) crumb(s.p, 3, s.k.crumb, .045, 1); K.onfree?.(s); return B; };
  function shatter(B, v) { const s = B.s; for (const x of B.bits) { const p = x.off.clone().applyQuaternion(B.q).add(B.p), out = p.clone().sub(B.p).setY(0).normalize(); bodies.push({ s, bits: [{ ...x, off: V() }], p, q: B.q.clone(), h: x.h, v: B.v.clone().multiplyScalar(.45).addScaledVector(out, R(.3, .9)).setY(Math.min(1.5, v * R(.12, .28))), w: B.w.clone().multiplyScalar(.5).add(V(R(-.7, .7), R(-.5, .5), R(-.7, .7))), n: B.n, t: 0, st: 'fly', once: 1 }); } }
  // it touches: a slab standing on its edge topples like a board, a flat one just lies down
  function touch(B, y) { const k = B.s.k, v = Math.max(0, -B.v.y), big = Math.min(1, B.h[0] * B.h[1] * 2.2); if (B.bits.length > 1 && v >= k.hard) { bodies.splice(bodies.indexOf(B), 1); shatter(B, v); say(k.hit, .5 * k.loud, R(.8, 1)); }
    if (v > .7) { say(k.land, (.35 + .5 * big) * k.loud * Math.min(1, v / 3), 1.15 - .4 * big); if (big > .35 && k.crumb === 0) say('sb_thud', .3 * big * Math.min(1, v / 4), .8); a.copy(B.p).setY(y + .05); crumb(a, 2 + Math.round(big * 5), k.crumb, .05 + .02 * big, .8 + v * .25); if (big > .3 && !k.soft) puff(a, .16 + .22 * big); } if (B.bits.length > 1 && v >= k.hard) return;
    const n = c.set(0, 0, 1).applyQuaternion(B.q).clone(); if (Math.abs(n.y) < .12) n.multiplyScalar(B.n); else if (n.y < 0) n.negate(); B.nn = n; const e = UP.clone().addScaledVector(n, -n.y); B.lie = Math.acos(Math.min(1, n.y)); B.rate = .35 + B.lie * .1; B.e = e.lengthSq() > .01 ? e.normalize() : null;
    if (B.e) { a.set(1, 0, 0).applyQuaternion(B.q); b.set(0, 1, 0).applyQuaternion(B.q); B.len = Math.abs(a.dot(B.e)) * B.h[0] + Math.abs(b.dot(B.e)) * B.h[1]; B.foot = B.p.clone().addScaledVector(B.e, -B.len); B.foot.y = y; B.axis = V().crossVectors(n, UP).normalize(); if (!B.axis.lengthSq()) B.e = null; }
    B.v.multiplyScalar(.3).setY(0); B.st = 'tip'; B.v0 = v; B.t = 0; B.spin = B.w.y * .3; }
  const flat = (B, dt) => { const k = B.s.k;
    // the board goes over, faster and faster, its lower edge slides a little
    if (B.e && B.lie > .02) { B.rate += (k.g * .62 / Math.max(.25, B.len)) * Math.sin(Math.min(1.5708, 1.65 - B.lie)) * dt * 1.5; const d = Math.min(B.lie, B.rate * dt); B.lie -= d; q0.setFromAxisAngle(B.axis, d); B.q.premultiply(q0).normalize(); B.nn.applyQuaternion(q0); B.e.applyQuaternion(q0); B.foot.addScaledVector(B.v, dt); B.v.multiplyScalar(Math.exp(-5 * dt)); B.p.copy(B.foot).addScaledVector(B.e, B.len).addScaledVector(B.nn, B.h[2]); return; }
    if (B.e) { const hit = B.rate * B.len, big = Math.min(1, B.h[0] * B.h[1] * 2.5); if (hit > .8) { say(k.land, (.3 + .5 * big) * k.loud * Math.min(1, hit / 2.5), 1 - .3 * big); for (let i = 0; i < 1 + big * 3; i++) { a.copy(B.p).add(V(R(-1, 1) * B.h[0], 0, R(-1, 1) * B.h[1])); crumb(a, 1, k.crumb, .045, 1); } if (big > .3 && !k.soft) puff(B.p, .15 + .2 * big); } B.e = null; B.t = 0; B.y = B.p.y; B.go = mean(B) + B.h[2]; B.q2 = B.q.clone().premultiply(q0.setFromEuler(new T.Euler(R(-1, 1) * k.tilt, 0, R(-1, 1) * k.tilt))); B.q1 = B.q.clone(); return; }
    if (!B.q2) { B.t = 0; B.y = B.p.y; B.go = mean(B) + B.h[2]; B.q1 = B.q.clone(); q0.setFromUnitVectors(B.nn, UP); B.q2 = B.q.clone().premultiply(q0).premultiply(q1.setFromEuler(new T.Euler(R(-1, 1) * k.tilt, 0, R(-1, 1) * k.tilt))); }
    // one small bob, then it lies
    const u = Math.min(1, B.t / (k.soft ? .9 : .28)); B.p.addScaledVector(B.v, dt); B.v.multiplyScalar(Math.exp(-6 * dt)); B.p.y = B.y + (B.go - B.y) * u + (k.soft ? 0 : Math.sin(u * Math.PI) * Math.min(.05, B.v0 * .012)); B.q.slerpQuaternions(B.q1, B.q2, u); if (u >= 1) { B.st = 'rest'; lay(B); still = false; } };
  const ex = B => { a.set(1, 0, 0).applyQuaternion(B.q); b.set(0, 1, 0).applyQuaternion(B.q); c.set(0, 0, 1).applyQuaternion(B.q); return Math.abs(a.y) * B.h[0] + Math.abs(b.y) * B.h[1] + Math.abs(c.y) * B.h[2]; };
  function move(B, dt) { B.t += dt; const k = B.s.k;
    // it hangs by the icing along its upper edge and leans out
    if (B.st === 'hang') { const u = B.hang ? Math.min(1, B.t / B.hang) : 1, an = .20 * u * u * (k.soft ? .6 : 1); q0.setFromAxisAngle(B.u, B.n * -an); B.q.copy(B.q0).premultiply(q0); a.set(0, 1, 0).applyQuaternion(B.q0).multiplyScalar(B.h[1]); b.copy(a).applyQuaternion(q0); B.p.copy(B.from).add(a).sub(b); B.p.y -= .05 * u * u; if (Math.random() < dt * 5) crumb(a.copy(B.p).addScaledVector(UP, B.h[1]), 1, k.crumb, .035, .3); if (u >= 1) { B.st = 'fly'; c.set(0, 0, 1).applyQuaternion(B.q0).multiplyScalar(B.n); B.v.addScaledVector(c, R(.25, .6)); B.v.y -= .2; B.w.addScaledVector(B.u, B.n * R(.15, .5)); say(k.hit, .35 * k.loud, R(.9, 1.2)); } }
    else if (B.st === 'fly') { B.v.y -= k.g * dt; B.p.addScaledVector(B.v, dt); const w = B.w.length(); if (w > .01) { q0.setFromAxisAngle(a.copy(B.w).divideScalar(w), w * dt); B.q.premultiply(q0).normalize(); } const y = high(B.p.x, B.p.z) * .85; if (B.v.y < 0 && B.p.y - ex(B) < y) touch(B, y); }
    else if (B.st === 'tip') flat(B, dt); }
  const put = B => { for (const x of B.bits) { const g = parts[x.n]; g.position.copy(x.off).applyQuaternion(B.q).add(B.p); g.quaternion.copy(B.q); if (B.s.k.soft) g.scale.set(1 + (B.sq || 0), 1 - (B.sq || 0), 1 + (B.sq || 0)); } };
  // ---- hit. How much a blow takes, by what it is; round = everything that near goes along
  const HURT = { candy: .13, lump: .04, ice: .5, tape: 0, wreath: .5, star: .6, ball: 1.5 }, ROUND = { ball: 1.05 };
  const dist = (s, p) => { a.copy(p).sub(s.p).applyQuaternion(q0.copy(s.q).invert()); return Math.hypot(Math.max(0, Math.abs(a.x) - s.h[0]), Math.max(0, Math.abs(a.y) - s.h[1]), Math.max(0, Math.abs(a.z) - s.h[2])); };
  K.near = (p, r) => { let best = null, d = r; for (const s of S) if (s.st < 2) { const e = dist(s, p); if (e < d) { d = e; best = s; } } return best; };
  K.strike = (p, d, kind, force = 1) => { const s = K.near(p, .5); if (!s) return false; K.hits++; still = false; const by = HURT[kind] ?? Math.max(.6, Math.min(1.6, force)), more = ROUND[kind] || (K.strong > 0 && by >= .5 ? 1.0 : 0); s.hurt += by * (s.tough || 1); crumb(p, by > .4 ? 7 : 2, s.k.crumb, by > .4 ? .055 : .03, 1.6, a.copy(d).negate().clone()); say(by > .4 ? s.k.hit : 'sb_trickle', by > .4 ? .8 : .3, 1);
    if (s.hurt >= 1) { K.strong = Math.max(0, (K.strong || 0) - 1); const all = more ? S.filter(q => q.st < 2 && dist(q, p) < more) : [s]; for (const q of all) { K.free(q, d, q.k.soft ? .3 : q === s ? 1.7 : R(.8, 1.6)); } if (more) puff(p, .4); }
    // not yet: it gives a little, for good, and its break begins to show
    else if (by > .3 && s.bits.length > 1) { const x = parts[s.bits[0].n]; x.position.addScaledVector(d, .018); x.rotateZ(.012); } return true; };
  K.soak = null; K.standing = s => s.st < 2; K.left = () => S.filter(s => s.st < 2).length; K.bodies = bodies;
  K.ready = x => { A = x; parts = A.parts; for (const c of [...crumbs, ...puffs]) parts[c.n].visible = false; const inv = new T.Matrix4(); A.strike = (force, side, h) => { if (!h?.p) return false; A.root.updateWorldMatrix(true, false); inv.copy(A.root.matrixWorld).invert(); return K.strike(h.p.clone().applyMatrix4(inv), (h.d || V(0, 0, -1)).clone().transformDirection(inv), h.kind, force); };
    // his boots: the rubble is ground
    A.danger = (S2, P, dt) => { if (world !== S2) { world = S2; const g = S2.ground, p = V(); S2.ground = (x, z) => { const y = g(x, z); if (!K.down || !A.root.parent) return y; p.set(x, 0, z).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); return y + K.heap(p.x, p.z); }; } K.meet?.(S2, P, dt); }; };
  K.step = dt => { if (!A) return; dt = Math.min(dt, .05); clock += dt; said = Math.max(0, said - dt * 9); if (dirty) check(); let n = 0; for (const B of bodies) if (B.st !== 'rest') n++;
    while (queue.length && queue[0].t <= clock && n < 56) { const s = queue.shift(); if (s.st === 1) { K.free(s); n++; } } for (const s of queue) if (s.t - clock < .5 && Math.random() < dt * 2.5) { crumb(a.copy(s.p).setY(s.p.y - s.h[1] * .5), 1, s.k.crumb, .03, .3); if (Math.random() < .5) say('sb_trickle', .25, 1.2); }
    for (const B of [...bodies]) if (B.st !== 'rest') { move(B, dt); if (B.st !== 'rest' || !B.set) { put(B); B.set = B.st === 'rest'; } } K.moving = n;
    for (const x of crumbs) { const g = parts[x.n]; if (x.life <= 0) { if (g.visible) g.visible = false; continue; } x.life -= dt; g.visible = true; const y = high(x.p.x, x.p.z) + x.s * .4; if (x.p.y > y || x.v.y > 0) { x.v.y -= 8 * dt; x.p.addScaledVector(x.v, dt); x.a += x.w * dt; if (x.p.y < y) { x.p.y = y; x.v.set(x.v.x * .4, x.v.y < -1.5 ? -x.v.y * .25 : 0, x.v.z * .4); x.w *= .4; } } g.position.copy(x.p); g.rotation.set(x.a, x.a * .7, 0); g.scale.setScalar(x.s * Math.min(1, x.life * 3)); }
    for (const x of puffs) { const g = parts[x.n]; if (x.life <= 0) { if (g.visible) g.visible = false; continue; } x.life -= dt; const u = 1 - x.life / x.all; g.visible = true; x.p.addScaledVector(x.v, dt); g.position.copy(x.p); g.scale.setScalar(Math.max(.01, x.s * Math.sin(Math.min(1, u * 1.15 + .12) * Math.PI) * 1.2)); g.rotation.y = x.s * 9; }
    // the street's shadow is drawn anew now and then, and once more when all lies still
    K.shade = (K.shade || 0) - dt; if (n && K.shade <= 0) { A.moving = true; K.shade = .5; } else if (!n && !queue.length && !still) { still = true; A.moving = true; } };
  return K;
}
