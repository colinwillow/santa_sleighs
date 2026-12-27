// The mountain road as numbers: where it runs, how high it is, how wide, what stands on it. No pictures, so it runs without a screen too (check.mjs).
// yaw 0 looks along +z, left = more yaw. u = metres to the left of the middle.
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, D = Math.PI / 180;
// [name, metres, turned in degrees (+ = left), half its width, falls by so much a metre]
const PIECES = [['top', 62, 0, 6, .05], ['bend', 118, 86, 7.7, .09], ['run', 62, 0, 6.5, .10], ['hairpin 1', 62, -168, 11.2, .055], ['plow', 88, 0, 6.5, .10], ['s left', 46, 58, 6.5, .09], ['s right', 46, -58, 6.5, .09], ['jump', 96, 0, 7, .10], ['land', 58, 0, 7, .10], ['hairpin 2', 58, 172, 11.2, .055], ['tree', 92, 0, 7, .10], ['out', 74, -52, 7, .08], ['mouth', 30, 0, 8, .03]];
export const PART = {}; const raw = []; { let s = 0; for (const [n, l, a, h, g] of PIECES) { PART[n] = [s, s + l]; for (let i = 0; i < l; i++) raw.push([a * D / l, h, g]); s += l; } }
// corners begin and end softly
const soft = (k, w) => raw.map((_, i) => { let a = 0, n = 0; for (let j = -w; j <= w; j++) { const q = raw[Math.min(raw.length - 1, Math.max(0, i + j))][k], f = w + 1 - Math.abs(j); a += q * f; n += f; } return a / n; });
const bend = soft(0, 7), wide = soft(1, 11), fall = soft(2, 12);
// THE JUMP: a ploughed ramp, up to its edge, then the ground is gone for a moment
export const JUMP = { at: PART.jump[0] + 46, long: 17, high: 1.9 };
const ramp = s => { const f = s - (JUMP.at - JUMP.long); return f < 0 ? 0 : s <= JUMP.at ? JUMP.high * (f / JUMP.long) ** 1.7 : Math.max(0, JUMP.high * (1 - (s - JUMP.at) / 1.2)); };
export const P = [], N = raw.length; { let x = 0, z = 0, y = 62, a = 0; for (let i = 0; i < N; i++) { P.push({ x, y: y + ramp(i), z, yaw: a, sx: Math.sin(a), cz: Math.cos(a), h: wide[i], k: bend[i], s: i }); a += bend[i]; x += Math.sin(a); z += Math.cos(a); y -= fall[i]; } }
// the wide place at the bottom
const E = P[N - 1]; export const PLACE = { r: 31, x: E.x + E.sx * 28, z: E.z + E.cz * 28, y: E.y, yaw: E.yaw };
// what is in the way. half = how far it reaches to each side; gnomes fly
export const THINGS = { plow: { s: PART.plow[0] + 50, u: 3.9, r: 1.9, len: 2.6 }, tree: { s: PART.tree[0] + 50, u0: 7.6, u1: .2, r: .55 }, gnomes: Array.from({ length: 9 }, (_, i) => ({ s: PART.land[0] + 14 + i * 1.5, u: -1.2 - i * .28 })) };
export function spot(s, u = 0) { s = Math.min(N - 1.001, Math.max(0, s)); const i = s | 0, f = s - i, a = P[i], b = P[i + 1], sx = a.sx + (b.sx - a.sx) * f, cz = a.cz + (b.cz - a.cz) * f; return { x: a.x + (b.x - a.x) * f + cz * u, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f - sx * u, yaw: Math.atan2(sx, cz), h: a.h + (b.h - a.h) * f, i }; }
// the road under a point; hint = where it was before (the road never comes near itself, so nothing else has to be looked at). in = on the wide place
export function at(x, z, hint = -1, o = {}) {
  let k = 0, m = 1e9; const a = hint < 0 ? 0 : Math.max(0, hint - 14), b = hint < 0 ? N - 1 : Math.min(N - 1, hint + 14); for (let i = a; i <= b; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < m) { m = d; k = i; } }
  const p = P[k], dx = x - p.x, dz = z - p.z, f = dx * p.sx + dz * p.cz, j = Math.min(N - 1, Math.max(0, k + (f > 0 ? 1 : -1))), t = Math.min(1, Math.abs(f)); o.i = k; o.s = k + Math.max(-1, Math.min(1, f)); o.u = dx * p.cz - dz * p.sx; o.y = p.y + (P[j].y - p.y) * t; o.h = p.h + (P[j].h - p.h) * t; o.yaw = p.yaw; o.sx = p.sx; o.cz = p.cz;
  const ex = x - PLACE.x, ez = z - PLACE.z, r = Math.hypot(ex, ez); o.r = r; o.in = r < PLACE.r + 4 && k > N - 34 && (r < PLACE.r - .5 || Math.abs(o.u) > o.h || k >= N - 1); if (o.in) o.y = PLACE.y + (o.y - PLACE.y) * sm(PLACE.r - 6, PLACE.r, r) * (k < N - 1 ? 1 : 0); return o; }
