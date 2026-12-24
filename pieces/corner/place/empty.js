// Free ground for new areas: a stretch of the same road, kerbs, and snow on both sides, about as big as an alley. Where the place ends the snow swells up softly.
import * as T from 'three';
import { Build } from '../build.js';
import { U, materials, textures, bakeShadow } from '../look.js';
export const AREA = { x0: -13, x1: 12, z0: -22, z1: 4 };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// height you stand on: road 0, pavement and yards under a hand of snow, the rim a little hill
export function ground(x, z) { const side = .16 * Math.max(sm(-3.05, -3.5, x), sm(1.95, 2.4, x)), out = Math.max(AREA.x0 - x, x - AREA.x1, AREA.z0 - z, z - AREA.z1), rim = sm(-1.6, 3.2, out) * (1.1 + .25 * Math.sin(x * .7 + z * .5) + .18 * Math.sin(x * 1.3 - z * .9)); return side + rim * (side > .01 || rim > .3 ? 1 : rim / .3); }
export async function empty(r) {
  await textures(r); const M = materials(), scene = new T.Scene(), B = new Build(), solids = [], cnt = [];
  U.uP.value = [...Array(6)].map(() => new T.Vector4(-99, 0, 0, 1)); U.uC.value = [...Array(6)].map(() => new T.Vector3(1, 1, 1)); U.uR.value = [...Array(12)].map(() => new T.Vector4(0, 50, 0, 0)); U.uRC.value = [...Array(12)].map(() => new T.Vector4());
  const rg = new T.PlaneGeometry(12, 175); rg.rotateX(-Math.PI / 2); rg.translate(-.5, 0, -43); const road = new T.Mesh(rg, M.road); road.frustumCulled = false; road.renderOrder = 1; scene.add(road);
  const X = [-60, -34, -23, -18, -16.2, -15, -14, -13, -11.6, -9, -6.5, -4.6, -3.5, -3.25, -3.05, -1.7, -.5, .8, 1.95, 2.15, 2.4, 3.6, 5.6, 8, 10.6, 12, 13, 14, 15.2, 17, 22, 33, 60], Z = [34, 18, 11, 8.6, 7.2, 6.2, 5, 4, 2.6, 0, -3, -6, -9, -12, -15, -18, -20.6, -22, -23, -24, -25.2, -27, -31, -40, -58, -90];
  const pos = [], ix = [], n = X.length; for (const z of Z) for (const x of X) { const h = ground(x, z); pos.push(x, h < .004 ? -.09 : h, z); } for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, q = [a, a + 1, a + n, a + n + 1]; if (q.every(k => pos[k * 3 + 1] < 0)) continue; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 });
  // kerbs, showing where the plough scraped them free, and a few heaps it left
  let k = 7; const R = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (const s of [-1, 1]) { const x = s < 0 ? -3.08 : 1.98; for (let z = 3.4; z > -21.4;) { const l = .9 + R() * 1.5; B.box(x - .13, x + .13, -.1, .115 + R() * .02, z - l, z, { c: 0x8f9389, t: 'paint', ink: .012 }); z -= l + (R() < .35 ? .8 + R() * 1.4 : .03); } for (let i = 0; i < 9; i++) { const z = 2.6 - i * 2.75 - R() * 1.2, q = .22 + R() * .26; B.lump(x + s * (.35 + R() * .3), .1, z, q * 1.2, q * .62, q * 1.5, 60 + i + (s > 0 ? 20 : 0), 9); } }
  const sky = new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky); sky.frustumCulled = false; sky.userData.noShadow = 1; sky.renderOrder = 3; scene.add(sky); cnt.push(['empty', B.count()]); scene.add(...B.meshes(M)); scene.updateMatrixWorld(true); bakeShadow(r, scene);
  const { x0, x1, z0, z1 } = AREA, w = (x, z, hx, hz) => solids.push({ x, z, hx, hz, yaw: 0, y0: -1, y1: 20, n: 'edge' }); w(x0 - 1.7, -9, 1.5, 20); w(x1 + 1.7, -9, 1.5, 20); w(-.5, z0 - 1.7, 20, 1.5); w(-.5, z1 + 1.7, 20, 1.5);
  return { road, solids, ground, scene, cnt, rear: new T.Group(), far: new T.Group(), near: new T.Group(), update(t) { U.uT.value = t; } };
}
