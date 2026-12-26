import { under } from './under.js';
import { flats } from './flat.js';
import * as T from 'three';
import { Build } from './build.js';
import { U, materials, textures, bakeShadow } from './look.js';
import { porch } from './porch.js';
import { snow } from './snow.js';
import { solids, edges, groundMap, height } from './solids.js';
import { walls, small } from './walls.js';
import { life } from './life.js';
import { pieces, PIECES } from './zones.js';
import { land } from './land.js';
import { things, snowman, behind, distant, ropes } from './things.js';
export async function street(r) {
  await textures(r); const M = materials(), scene = new T.Scene(), B = new Build(); const cnt = [], tick = n => cnt.push([n, B.count()]); porch(B); tick('porch'); const dig = snow(B); tick('+snow'); things(B); tick('+things'); walls(B); tick('+walls'); { const n = B.solid.p.length; dig(); const less = (n - B.solid.p.length) / 9; for (const t of B.tags) { t.from.solid -= less; t.to.solid -= less; } } tick('without buried snow'); const N = new Build(); small(N); cnt.push(['small', N.count()]); const Z = new Build(); distant(Z); const K = new Build(); behind(K); snow(K, 1)(); cnt.push(['behind', K.count()]);
  // lamps that paint a warm or pale patch with a hard edge: x y z reach, colour (times the surface)
  const P = [[-4.1, 3.2, -7.6, 2.9, .95, .93, .83], [-5.6, 3.1, -7.6, 1.5, .9, .7, .36], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1], [-99, 0, 0, 1, 1, 1, 1]];
  U.uP.value = P.map(p => new T.Vector4(p[0], p[1], p[2], p[3])); U.uC.value = P.map(p => new T.Vector3(p[4], p[5], p[6]));
  // what the wet road mirrors: x, z, lowest height, half width, colour
  const Rf = [[-5.5, -9.6, .85, .2, .6], [-3.9, -9.6, .35, .42, 1], [2.66, -9.6, .2, .2, 1.25], [3.55, -9.6, .35, .19, 1.25], [-4.1, -23, .85, .35, .6], [1.6, -40, 1.3, .35, 1.8], [-4, -30, 1, .4, 1.4], [3.4, -27, 1.2, .35, 1.4], [-4, -46, 1.4, .5, 1.6]];
  while (Rf.length < 12) Rf.push([0, 50, 0, 0, 0]); U.uR.value = Rf.map(p => new T.Vector4(...p.slice(0, 4))); U.uRC.value = Rf.map(p => new T.Vector4(.80, .565, .215, p[4]));
  const rg = new T.PlaneGeometry(12, 175); rg.rotateX(-Math.PI / 2); rg.translate(-.5, 0, -43); const road = new T.Mesh(rg, M.road); road.frustumCulled = false; road.renderOrder = 1; scene.add(road);
  // the small things on the first houses are left out once you are far down the street (the road is drawn every frame, so it is the one that looks)
  const near = new T.Group(), parts = [], PV = new T.Matrix4(), eye = new T.Vector3(); scene.onBeforeRender = (r, s, cam) => { PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); eye.setFromMatrixPosition(cam.matrixWorld); near.visible = eye.z > -30; for (const f of parts) f(PV, eye); };
  scene.add(...life()); const sky = new T.Mesh(new T.SphereGeometry(10, 24, 12), M.sky); sky.frustumCulled = false; sky.userData.noShadow = 1; sky.renderOrder = 3; scene.add(sky);
  const rear = new T.Group(), far = new T.Group();  scene.add(near); parts.push(pieces(N, [], 0, M, near), pieces(K, [7], 1, M, rear), pieces(Z, [-56], 0, M, far), pieces(B, [-4, -9, -13, -17, -21, -26, -36, -50], 0, M, scene)); scene.add(rear, far); const around = land(M); scene.add(around); under(M, scene); const G = new Build(), BS = await import('../../assets/snowmen/bored.js'), him = BS.wants() ? await BS.get(BS.which()) : null, man = him ? him.root : new T.Group(); if (!him) { snowman(G); man.add(...G.meshes(M)); } man.position.set(-5.02, .32, -11.1); man.rotation.set(0, .46, him ? 0 : -.02); if (!him) man.scale.set(1.04, .88, 1.04); scene.add(man); const ro = new Build(), tied = new T.Group(); ropes(ro); tied.add(...ro.meshes(M).filter(m => m.geometry.attributes.aA ? m.geometry.instanceCount : m.geometry.attributes.position.count)); if (!him) scene.add(tied); const two = BS.second() ? await BS.get('patched') : null; if (two) { const [x, y, z, w] = BS.YARD; two.root.position.set(x, y, z); two.root.rotation.y = w; scene.add(two.root); }
  edges(); groundMap(); solids.push({ x: -5.02, z: -11.1, r: 1.3, y0: 0, y1: 3.8, n: 'snowman' }); if (two) solids.push({ x: BS.YARD[0], z: BS.YARD[2], r: .95, y0: 0, y1: 4.1, n: 'patched' });
  const S = { pieces: PIECES, loose: B.tags, cables: B.cables, man, tied, road, solids, ground: height, scene, cnt, mats: M, rear, far, near, land: around, update(t) { U.uT.value = t; U.uSky.value = 1; if (him) return; man.rotation.z = -.02 + Math.sin(t * .9) * .018 + Math.sin(t * 2.1) * .006; man.rotation.x = Math.sin(t * .7 + 1) * .014; } }; if (him) BS.live(S, him); if (two) BS.live(S, two); flats(S); scene.updateMatrixWorld(true); bakeShadow(r, scene); return S;
}
