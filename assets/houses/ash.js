// Soot out of a chimney, drawn like the chimney smoke: a few drawn round puffs (weapons/puffs.js) that swell, drift up and break up.
// const s = ashes(); scene.add(s.mesh); s.puff(at, drift, size); s.step(dt)     (used like assets/home/soot.js)
import * as T from 'three';
import { puffs } from '../weapons/puffs.js';
const N = 16;
export function ashes() {
  const mesh = puffs(N, [.33, .325, .275]), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(); mesh.visible = false;
  const bit = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3(), t: 9, s: 1, end: 1 }));
  return { mesh,
    puff(at, drift, size = 1) { mesh.visible = true; bit.forEach((b, i) => { const a = i * 2.4, r = i < 4 ? .5 : 1.1 + (i % 3) * .5; b.p.copy(at); b.v.set(Math.cos(a) * r, .3 + (i * 3 % 5) * .42, Math.sin(a) * r).multiplyScalar(size * 1.1).add(drift); b.t = -(i % 5) * .035; b.s = (i < 4 ? .19 : .075 + (i * 5 % 4) * .03) * size; b.end = .85 + (i * 7 % 5) * .13; }); },
    step(dt) { if (!mesh.visible) return; let on = false; bit.forEach((b, i) => { b.t += dt; if (b.t < b.end) on = true; b.v.multiplyScalar(Math.exp(-3.2 * dt)); b.v.y += .55 * dt; b.p.addScaledVector(b.v, dt); const u = b.t / b.end, k = u <= 0 || u >= 1 ? 1e-4 : (1 - (1 - Math.min(1, u / .28)) ** 2) * (1 - Math.max(0, (u - .4) / .6) ** 1.6); mesh.age[i] = Math.min(1, Math.max(0, u)); mesh.setMatrixAt(i, M.compose(b.p, Q, S.setScalar(Math.max(1e-4, k * b.s * 1.3)))); }); mesh.aged(); mesh.instanceMatrix.needsUpdate = true; mesh.visible = on; } };
}
