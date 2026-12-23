// NAUGHTY WEAPONS, shared: a rope that is really there. Points with weight, held together, in world space; they drive bones 'r0'..'rN' of the weapon's own mesh.
// const L = new Rope({ n, seg, floor }); each frame: L.pin(i, vec) / L.steer(i, vec, k); L.tick(dt); L.pose(W, 'r')
import { THREE } from '../../_kit/kit.js';
export class Rope {
  constructor({ n = 36, seg = .07, floor = null, drag = 1.2, thick = .02 } = {}) { Object.assign(this, { n, seg, floor, drag, thick, left: 0, link: seg, first: 0 }); this.p = Array.from({ length: n }, (_, i) => new THREE.Vector3(0, 0, i * seg)); this.q = this.p.map(v => v.clone()); this.held = new Uint8Array(n); this.to = new Array(n).fill(null); this.k = new Float32Array(n); this.up = new THREE.Vector3(1, 0, 0); }
  pin(i, v) { this.p[i].copy(v); this.q[i].copy(v); this.held[i] = 1; }
  free() { this.held.fill(0); this.k.fill(0); }
  steer(i, v, k) { (this.to[i] = this.to[i] || new THREE.Vector3()).copy(v); this.k[i] = k; }       // pulled towards v; k per second
  kick(at, r, v) { for (let i = 0; i < this.n; i++) { const d = this.p[i].distanceTo(at); if (!this.held[i] && d < r) this.q[i].addScaledVector(v, -(1 - d / r) / 120); } }
  /* links: how long the first free link is (a rope coming out of a hole) */
  tick(dt, { g = 9.8, its = 14, firstFree = -1, firstLen = this.seg } = {}) { const h = 1 / 120, { p, q, held, seg, n } = this; this.left = Math.min(this.left + dt, .1); while (this.left >= h) { this.left -= h; const f = Math.exp(-this.drag * h);
      for (let i = 0; i < n; i++) if (!held[i]) { const a = p[i], b = q[i], vx = (a.x - b.x) * f, vy = (a.y - b.y) * f - g * h * h, vz = (a.z - b.z) * f; b.copy(a); a.x += vx; a.y += vy; a.z += vz; if (this.k[i]) { const s = 1 - Math.exp(-this.k[i] * h); a.lerp(this.to[i], s); } }
      for (let it = 0; it < its; it++) { for (let i = 0; i + 1 < n; i++) this.tie(i, i + 1, i + 1 === firstFree ? firstLen : seg, 0); for (let i = 0; i + 2 < n; i++) if (i >= firstFree - 1) this.tie(i, i + 2, seg * 1.72, 1); }
      if (this.floor !== null) for (let i = 0; i < n; i++) if (!held[i] && p[i].y < this.floor + this.thick) { p[i].y = this.floor + this.thick; if (Math.hypot(p[i].x - q[i].x, p[i].z - q[i].z) < .0014) { p[i].x = q[i].x; p[i].z = q[i].z; } q[i].x += (p[i].x - q[i].x) * .22; q[i].z += (p[i].z - q[i].z) * .22; if (q[i].y > p[i].y) q[i].y = p[i].y; } } }
  tie(i, j, len, soft) { const a = this.p[i], b = this.p[j], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (soft && d > len) return; const wa = this.held[i] ? 0 : 1, wb = this.held[j] ? 0 : 1, w = wa + wb; if (!w) return; const s = (d - len) / d / w * (soft ? .22 : 1), sa = s * wa, sb = s * wb; a.x += x * sa; a.y += y * sa; a.z += z * sa; b.x -= x * sb; b.y -= y * sb; b.z -= z * sb; }
  /* write the bones: each looks along the rope, the twist carried from one to the next */
  pose(W, name) { const m = W.mesh; m.updateWorldMatrix(true, false); const inv = (this.inv = this.inv || new THREE.Matrix4()).copy(m.matrixWorld).invert(), T = new THREE.Vector3(), N = this.N = this.N || new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(); N.copy(this.up).transformDirection(inv);
    for (let i = 0; i < this.n; i++) { const j = Math.min(i, this.n - 2); a.copy(this.p[j]).applyMatrix4(inv); b.copy(this.p[j + 1]).applyMatrix4(inv); T.subVectors(b, a).normalize(); if (T.lengthSq() < .5) T.set(0, 0, 1); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); N.normalize(); B.crossVectors(T, N); const o = W.b[name + i]; o.quaternion.setFromRotationMatrix(M.makeBasis(N, B, T)); o.position.copy(i === j ? a : b); } }
}
