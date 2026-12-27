// THE HIT MARKER: four small brush strokes round the sight, in the white of our glass buttons. They pop at every hit and are gone again; warm red and larger when it was the last one. No number, no word.
//   const M = marker(S, cam);  M.hit(point, kill)   M.step(real)
import * as T from 'three';
// time: seconds [hit, kill]; size: of the sight's own; pop: so much larger at first; colours are multiplied onto the strokes (the ink under them stays dark)
export const MARK = { time: [.13, .36], size: [1, 1.55], pop: .5, white: [.97, .95, .87], red: [.96, .27, .16] };
export function marker(S, cam) {
  const p = [], c = [], stroke = (a, r0, r1, w, z, k) => { const s = Math.sin(a), q = Math.cos(a), at = (r, x) => [s * r + q * x, q * r - s * x, z], l = [at(r0, 0), at(lerp(r0, r1, .62), -w), at(r1, 0), at(lerp(r0, r1, .62), w)]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...l[i]); c.push(k, k, k); } }, lerp = (a, b, k) => a + (b - a) * k;
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2 + [.05, -.04, .03, -.06][i], r = 2.5 + [.12, -.1, .06, 0][i]; stroke(a, 1.12, r + .28, .36, 0, .06); stroke(a, 1.32, r, .2, .001, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const mt = new T.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide, toneMapped: false }), m = new T.Mesh(g, mt); m.renderOrder = 30; m.frustumCulled = false; m.userData.noShadow = 1; m.visible = false; S.scene.add(m);
  // the sight itself (assets/weapons/arm.js, four rings, drawn over everything): it stands exactly there. Not found or not out: where it hit
  let sight = null, t = 9, kill = false; const at = new T.Vector3(), find = () => sight?.parent ? sight : sight = S.scene.children.find(o => o.isGroup && o.children.length === 4 && o.children.every((x, i) => x.renderOrder === 20 + i && x.material?.depthTest === false)) || null;
  return { get on() { return t < 9; }, hit(p, k) { if (k) kill = true; else if (kill && t < MARK.time[1] * .7) return; else kill = false; t = 0; at.copy(p); },
    step(real) { if (t >= 9) return; t += real; const L = MARK.time[+kill], u = t / L; if (u >= 1) { t = 9; kill = false; m.visible = false; return; } const s = find(); m.visible = true; if (s?.visible) at.copy(s.position); m.position.copy(at); m.quaternion.copy(cam.quaternion); const e = 1 + MARK.pop * Math.exp(-u * 7) - .12 * u; m.scale.setScalar(Math.max(.4, at.distanceTo(cam.position)) * .021 / cam.projectionMatrix.elements[5] * MARK.size[+kill] * e); mt.opacity = u < .6 ? 1 : (1 - u) / .4; mt.color.setRGB(...MARK[kill ? 'red' : 'white']); } };
}
