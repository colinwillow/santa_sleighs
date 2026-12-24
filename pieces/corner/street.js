import * as T from 'three';
import { Build } from './build.js';
import { U, materials, textures, bakeShadow } from './look.js';
import { porch } from './porch.js';
import { snow } from './snow.js';
export async function street(r) {
  await textures(r); const M = materials(), scene = new T.Scene(), B = new Build(); porch(B); snow(B);
  // lamps that paint a warm or pale patch with a hard edge: x y z reach, colour (times the surface)
  const P = [[-4.75, 3.4, -7.0, 1.7, 1.0, .97, .78], [-5.6, 3.1, -7.6, 1.5, .95, .72, .34], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1]];
  U.uP.value = P.map(p => new T.Vector4(p[0], p[1], p[2], p[3])); U.uC.value = P.map(p => new T.Vector3(p[4], p[5], p[6]));
  // what the wet road mirrors: x, z, lowest height, half width, colour
  const Rf = [[-3.75, -7.4, 1.6, .22], [-3.35, -9.6, 1.9, .42], [2.2, -9.5, 1.7, .17], [3.0, -8.2, 1.2, .16], [-3.4, -23, 2.4, .5], [-.5, -60, 3, .7]];
  while (Rf.length < 12) Rf.push([0, 50, 0, 0]); U.uR.value = Rf.map(p => new T.Vector4(...p)); U.uRC.value = Rf.map(() => new T.Vector3(.80, .565, .215));
  const rg = new T.PlaneGeometry(12, 130); rg.rotateX(-Math.PI / 2); rg.translate(-.5, 0, -55); const road = new T.Mesh(rg, M.road); road.frustumCulled = false; road.renderOrder = 1; scene.add(road);
  const sky = new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky); sky.frustumCulled = false; sky.userData.noShadow = 1; sky.renderOrder = 3; scene.add(sky);
  scene.add(...B.meshes(M)); bakeShadow(r, scene);
  return { scene, update(t) { U.uT.value = t; } };
}
