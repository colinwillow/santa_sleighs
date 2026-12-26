// Snow under everything: wherever the ground of a place has a gap (the end of a road, the edge of the last square, the floor taken out for a building) one looks at snow and not through the world.
import * as T from 'three';
import { Build } from './build.js';
export const UNDER = { y: -.14, step: 20 };
export function under(M, scene, { x0 = -120, x1 = 120, z0 = -160, z1 = 120 } = {}) {
  const X = [], Z = [], p = []; for (let x = x0; x < x1; x += UNDER.step) X.push(x); for (let z = z0; z < z1; z += UNDER.step) Z.push(z);
  for (const x of X) for (const z of Z) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) p.push(x + a * UNDER.step, 0, z + b * UNDER.step);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); const B = new Build(); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 });
  // hung lower as an object, not in its corners: assets/try.js cuts everything out of a building's floor that stands in its own place
  const o = new T.Group(); o.name = 'under'; o.position.y = UNDER.y; o.userData.ground = 1; for (const m of B.meshes(M)) if (m.geometry.attributes.position?.count) { m.userData.noShadow = 1; o.add(m); } scene.add(o); return o;
}
