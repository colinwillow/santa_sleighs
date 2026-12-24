// THE TENT of the fortress: eight ribs round the mast head, and between two ribs a panel folded in the middle. For any rib angle the fold is solved, so the cloth never tears or overlaps:
// the middle line keeps its angle to the rib and stays in the plane halfway between two ribs. ribs(s, fn): s = the rib's angle from straight down; fn(i, half 0 | 1, rib dir, middle dir)
import { THREE } from '../../_kit/kit.js';
const V3 = THREE.Vector3, N = 8, HALF = Math.PI / N, dir = (t, a) => new V3(Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a)), mid = s => Math.atan2(Math.sin(s) * Math.cos(HALF), Math.cos(s));
export const TENT = { y: 1.98, len: 1.62, open: 1.0, shut: .05, hang: .85, n: N };
const tm = mid(TENT.open), CA = dir(TENT.open, 0).dot(dir(tm, HALF)); TENT.mid = TENT.len * CA;
export function ribs(s, fn) { const c = Math.sin(s) * Math.cos(HALF), k = Math.hypot(c, Math.cos(s)), t = Math.atan2(c, Math.cos(s)) + Math.acos(Math.min(1, CA / k)); for (let i = 0; i < N; i++) for (const h of [0, 1]) { const a = i * 2 * HALF; fn(i, h, dir(s, a), dir(t, a + (h ? HALF : -HALF))); } }
const k2 = (i, h) => i * 2 + h;
const X = new V3(), Y = new V3(), Z = new V3(), M = new THREE.Matrix4(), frame = (r, m, q) => { X.copy(r); Z.crossVectors(r, m).normalize(); Y.crossVectors(Z, X); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
const REST = []; ribs(TENT.open, (i, h, r, m) => REST[i * 2 + h] = frame(r, m, new THREE.Quaternion()).invert());
/* pose the sixteen half panels: bones(k) gives the bone */
export function fold(s, bones, pens, u) { ribs(s, (i, h, r, m) => { const k = i * 2 + h; frame(r, m, bones(k).quaternion).multiply(REST[k]); if (pens) pens(k).quaternion.setFromAxisAngle(HINGE[k], (1 - u) * 3.02 + u * TENT.hang); }); }
/* the pennants hang from the edge between rib end and middle line; + turns them in under the cloth */
const HINGE = []; ribs(TENT.open, (i, h, r, m) => { const e = new V3().copy(m).multiplyScalar(TENT.mid).addScaledVector(r, -TENT.len).normalize(), t = r.clone().applyAxisAngle(e, .3); if (t.x * r.x + t.z * r.z > (r.x * r.x + r.z * r.z)) e.negate(); HINGE[k2(i, h)] = e; });
