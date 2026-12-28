// What the summer things share.
import { TAU, SNOW, limb, lerp, geo } from '../yard/util.js';
import * as T from 'three';
// the painted sheet of the set (plates.py): [x, y, w, h] in points of 2048
export const PL = { yellow: [0, 0, 512, 512], pink: [512, 0, 512, 512], feathers: [1024, 0, 768, 512], vinyl: [0, 512, 1024, 512], ice: [1024, 512, 1024, 1024], leaf: [0, 1024, 512, 341], trunk: [512, 1024, 512, 341], ring: [0, 1365, 768, 341], rust: [0, 1706, 512, 341], alu: [512, 1706, 512, 341], pale: [768, 1365, 256, 341], web_red: [1024, 1536, 512, 256], web_cream: [1536, 1536, 512, 256] };
// paint(B, 'pink', (x, y, z, u, v) => [across, up]) = the same builder, but whatever is made with it wears that picture, laid on as the function says (0 .. 1, held inside). c: 0xffffff = as painted
export function paint(B, name, f, c = 0xffffff, e = .1) { const Q = Object.create(B); Q.add = (g, o = {}) => { const P = g.attributes.position, W = g.attributes.uv, n = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const [a, b] = f(P.getX(i), P.getY(i), P.getZ(i), W ? W.getX(i) : 0, W ? W.getY(i) : 0); n[i * 2] = Math.min(1, Math.max(0, a)); n[i * 2 + 1] = Math.min(1, Math.max(0, b)); } g.setAttribute('uv', new T.BufferAttribute(n, 2)); B.add(g, { ...o, t: undefined, snow: 0, pl: PL[name], c, e: Math.max(e, o.e || 0) }); return Q; }; return Q; }
// back and forth between 0 and 1: a picture that repeats without a seam
export const fold = x => { x = Math.abs(x % 2); return x > 1 ? 2 - x : x; };
// tubes of worn aluminium
export const tubes = B => paint(B, 'alu', (x, y, z, u, v) => [fold(v * .9 + x), .30 + u * .35], 0xffffff, .12);
export const ALU = { c: 0xaab4ae, t: 'metal', gloss: 1 }, ICE = { c: 0xa9d8cb, e: .35, ink: 0 };
export function icicle(B, x, y, z, l, r = .014) { const g = new T.ConeGeometry(r, l, 5); g.rotateX(Math.PI); g.translate(x, y - l / 2, z); B.add(g, ICE); }
export const ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n * TAU, i));
// a skin between closed rings: rows = [f(angle) => [x, y, z], ...] from the outside in, seen from outside
export function skin(B, n, rows, o) { const p = [], id = [], m = n + 1; for (const f of rows) for (let i = 0; i <= n; i++) p.push(f(i % n / n * TAU)); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * m + i, b = a + 1, c = a + m, d = c + 1; id.push(a, c, b, b, c, d); } const uv = p.map((v, i) => [i % m / n * 7, (i / m | 0) * .22]); B.add(geo(p, id, uv), { ink: 0, keepUV: [1, 1], ...o }); }
// snow lying along a line on something round: it gets thin at both ends
export function crust(B, pts, w, h) { const n = pts.length - 1; limb(B, pts, pts.map((_, i) => { const e = Math.sin(i / n * Math.PI) ** .5; return [w * e + .004, h * e * (.8 + .4 * Math.abs(Math.sin(i * 2.3))) + .004]; }), { c: SNOW, snow: 1, gloss: .9, up: [0, 1, 0] }, 7); }
// something on a spring: S = spring(k, damping, most); S.kick(x, z, how hard); S.step(dt); S.x, S.z = how far it leans now (radians)
export function spring(k, c, most) { return { x: 0, z: 0, vx: 0, vz: 0, on: false, kick(x, z, f) { this.vx += x * f; this.vz += z * f; this.on = true; }, step(dt) { if (!this.on) return false; for (let i = 0; i < 2; i++) { const h = Math.min(dt, .05) / 2; this.vx = (this.vx - k * this.x * h) * Math.exp(-c * h); this.vz = (this.vz - k * this.z * h) * Math.exp(-c * h); this.x += this.vx * h; this.z += this.vz * h; const l = Math.hypot(this.x, this.z); if (l > most) { this.x *= most / l; this.z *= most / l; this.vx *= .5; this.vz *= .5; } } if (Math.abs(this.x) + Math.abs(this.z) < .002 && Math.abs(this.vx) + Math.abs(this.vz) < .02) { this.x = this.z = this.vx = this.vz = 0; this.on = false; } return true; } }; }
// the way a blow goes, in the thing's own axes
export function along(A, hit, from) { const d = hit?.d, w = A.root.rotation.y; if (!d) return [0, from || 1]; const l = Math.hypot(d.x, d.z) || 1, c = Math.cos(w), s = Math.sin(w); return [(d.x * c - d.z * s) / l, (d.x * s + d.z * c) / l]; }
// his slam comes down beside it: the ground hands it on (the blow itself goes over low things; ../../pieces/corner/santa/fight.js). fast: m/s that are more than a jump, far: metres, force: beside it .. at the edge
export const SLAM = { fast: 14, far: 3.0, force: [2, 1] };
export function quake(A) { const own = A.strike, was = A.got.roam; let y = null, v = 0, last = 9; A.strike = (...a) => { if (last < .12) return; last = 0; return own(...a); };
  A.got.roam = q => { const { P, dt } = q, p = P.pos; was?.(q); if (!(dt > 0)) return; last += dt; const now = y === null ? 0 : (p.y - y) / dt; y = p.y; if (v < -SLAM.fast && now > v * .5) { const dx = A.root.position.x - p.x, dz = A.root.position.z - p.z, l = Math.hypot(dx, dz) || .01; if (l < SLAM.far) A.strike(lerp(SLAM.force[0], SLAM.force[1], l / SLAM.far), 1, { d: new T.Vector3(dx / l, 0, dz / l), kind: 'slam' }); } v = now; }; }
