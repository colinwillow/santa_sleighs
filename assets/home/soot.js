// Soot: a burst of drawn round puffs (weapons/puffs.js, the sheet of his cigar's smoke), dark. They burst out, break up into dots and are gone in under a second.
// const s = soot(); scene.add(s.mesh); s.puff(at, drift, size); s.step(dt)
// soot([light tone], [dark tone]) = other colours, e.g. crumbs, or his own for the open air at night
import * as T from 'three';
import { puffs } from '../weapons/puffs.js';
const N = 34;
export function soot(light = [.43, .385, .305], dark = [.175, .155, .125]) {
  // crumbs and splashes (anything light) are no cloud: only the last pictures of the sheet, single dots
  const bits = light[0] > .5 ? .74 : 0, tone = light.map((l, i) => dark[i] + (l - dark[i]) * .6), mesh = puffs(N, tone), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(); mesh.visible = false;
  const bit = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3(), t: 9, s: 1 }));
  return { mesh,
    puff(at, drift, size = 1) { mesh.visible = true; bit.forEach((b, i) => { const a = i * 2.4, r = .5 + (i * 7 % 5) * .55; b.p.copy(at); b.v.set(Math.cos(a) * r, .15 + (i * 3 % 7) * .24, Math.sin(a) * r).multiplyScalar(size * 1.25).add(drift); b.t = -(i % 4) * .025; b.s = (.07 + (i * 5 % 6) * .024) * size; }); },
    step(dt) { if (!mesh.visible) return; let on = false; bit.forEach((b, i) => { b.t += dt; const end = .5 + (i % 5) * .11; if (b.t < end) on = true; b.v.multiplyScalar(Math.exp(-3 * dt)); b.v.y += .5 * dt; b.p.addScaledVector(b.v, dt); const k = b.t < 0 || b.t > end ? 1e-5 : Math.min(1, b.t / .1) * (1 + b.t * 1.3); mesh.age[i] = bits + (1 - bits) * Math.max(0, b.t / end); mesh.setMatrixAt(i, M.compose(b.p, Q, S.setScalar(k * b.s))); }); mesh.aged(); mesh.instanceMatrix.needsUpdate = true; mesh.visible = on; } };
}
