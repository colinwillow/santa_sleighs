import * as T from 'three';
import { Build } from './build.js';
import { U, materials, textures, bakeShadow } from './look.js';
import { porch } from './porch.js';
import { snow } from './snow.js';
import { things, snowman } from './things.js';
export async function street(r) {
  await textures(r); const M = materials(), scene = new T.Scene(), B = new Build(); porch(B); snow(B); things(B);
  // lamps that paint a warm or pale patch with a hard edge: x y z reach, colour (times the surface)
  const P = [[-4.75, 3.4, -7.0, 1.65, .92, .88, .7], [-5.6, 3.1, -7.6, 1.5, .95, .72, .34], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1]];
  U.uP.value = P.map(p => new T.Vector4(p[0], p[1], p[2], p[3])); U.uC.value = P.map(p => new T.Vector3(p[4], p[5], p[6]));
  // what the wet road mirrors: x, z, lowest height, half width, colour
  const Rf = [[-5.5, -9.6, .85, .2, .6], [-3.9, -9.6, .35, .42, 1], [2.74, -9.6, .45, .2, .6], [3.8, -9.6, .7, .2, .75], [-4.1, -23, .85, .35, .6], [1.6, -40, 1.3, .35, 1.8], [-4, -30, 1, .4, 1.4], [3.4, -27, 1.2, .35, 1.4], [-4, -46, 1.4, .5, 1.6]];
  while (Rf.length < 12) Rf.push([0, 50, 0, 0, 0]); U.uR.value = Rf.map(p => new T.Vector4(...p.slice(0, 4))); U.uRC.value = Rf.map(p => new T.Vector4(.80, .565, .215, p[4]));
  const rg = new T.PlaneGeometry(12, 130); rg.rotateX(-Math.PI / 2); rg.translate(-.5, 0, -55); const road = new T.Mesh(rg, M.road); road.frustumCulled = false; road.renderOrder = 1; scene.add(road);
  const sky = new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky); sky.frustumCulled = false; sky.userData.noShadow = 1; sky.renderOrder = 3; scene.add(sky);
  scene.add(...B.meshes(M)); const G = new Build(), man = new T.Group(); snowman(G); man.add(...G.meshes(M)); man.position.set(-5.02, .32, -11.1); man.rotation.set(0, .46, -.02); man.scale.set(1.07, .88, 1.07); scene.add(man); scene.updateMatrixWorld(true); bakeShadow(r, scene);
  return { scene, update(t) { U.uT.value = t; } };
}
