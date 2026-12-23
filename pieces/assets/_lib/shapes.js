// Flat cut-out shapes the assets share: they come out as geometry for `part.add(geometry, colour, { at, rot })`. Seen from +z, d = thickness.
import { THREE } from '../../_kit/kit.js';
export const cut = (pts, d = .02, bevel = 0, holes = []) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 8 }); };
export const disc = (r, n = 16, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r]);
/* a five pointed star */
export const star = (r, d = .03, k = .45, n = 5) => cut(Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI + Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), d);
/* a painted snowflake: six arms, each with two barbs. Put it on a builder */
export function flake(b, colour, r, { at = [0, 0, 0], turn = 0, tilt = [0, 0, 0], w = .16, d = .012, low = false } = {}) { const g = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt)), new THREE.Vector3(1, 1, 1)); const bar = (x, y, l, a) => { const q = new THREE.PlaneGeometry(l, r * w); q.translate(l / 2, 0, d); q.rotateZ(a); q.translate(x, y, 0); q.applyMatrix4(g); b.add(q, colour, {}); };
  for (let i = 0; i < 6; i++) { const a = turn + i / 6 * 6.2832, c = Math.cos(a), s = Math.sin(a); bar(0, 0, r, a); if (!low) for (const k of [-1, 1]) bar(c * r * .55, s * r * .55, r * .38, a + k * .95); } return b; }
/* keep the part of a flat outline where nx*x + ny*y <= c */
export function clip(pts, nx, ny, c) { const out = [], f = p => nx * p[0] + ny * p[1] - c; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = f(p), b = f(q); if (a <= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out; }
/* a smooth closed line through a few points */
export const smooth = (pts, n = 72) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'centripetal').getSpacedPoints(n).slice(0, -1).map(v => [v.x, v.y]);
/* the same outline, a bit further in */
export const inset = (pts, d) => pts.map((p, i) => { const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - y / l * d, p[1] + x / l * d]; });
