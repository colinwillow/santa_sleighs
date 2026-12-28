// The light of the inventory: from the front, high and a little left, the same for a milk bottle and a house. Only this page uses it; the street keeps its lamp.
import * as T from 'three';
import { U } from '../pieces/corner/look.js';
const D = new T.Vector3(-.55, .95, .8).normalize(), W = new T.Vector3(-.3, .95, -.12).normalize(), g = v => `vec3(${v.toArray().map(x => x.toFixed(4))})`;
export function studio(M) {
  const cut = (s, a, b, to) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('studio: look.js has changed at ' + a); return s.slice(0, i) + to + s.slice(j + b.length); };
  for (const k of ['solid', 'cut']) { let f = M[k].fragmentShader; f = cut(f, 'float rt=', 'L=normalize(L);', `vec3 L=snow?${g(W)}:${g(D)};`); f = cut(f, 'tru=dot(', ':1.,', `tru=dot(N,${g(D)}), sh=tru>.02?shade(vP,N,j):1.,`); M[k].fragmentShader = f; }
  // small things get a finer shadow edge
  for (const k of ['solid', 'cut']) M[k].fragmentShader = cut(M[k].fragmentShader, 'p+N*(.06+.06*uDay)+w', ',', 'p+(N*.06+w)*uSoft,').replace('uniform float uT;', 'uniform float uT; uniform float uSoft;');
  for (const k of ['solid', 'cut', 'hull', 'line']) M[k].fragmentShader = cut(M[k].fragmentShader, 'return mix(c,fg', ';', 'return c;');
}
U.uSoft = { value: 1 };
const rt = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: Object.assign(new T.DepthTexture(2048, 2048, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
const over = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }), cam = new T.OrthographicCamera();
// one shadow round c, big enough for everything within R
export function shadow(r, scene, c, R) {
  U.uSoft.value = Math.min(1, R / .9); const off = [], s = R * 1.25 + .1; Object.assign(cam, { left: -s, right: s, top: s, bottom: -s, near: 0, far: 60 + s * 4 }); cam.position.copy(c).addScaledVector(D, 30 + s * 2); cam.lookAt(c); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  scene.traverse(o => { if (o.isMesh && o.userData.noShadow && o.visible) { o.visible = false; off.push(o); } }); scene.overrideMaterial = over; U.uSh.value = null; if (U.uSs.value === rt.depthTexture) U.uSs.value = null; r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(null); scene.overrideMaterial = null; off.forEach(o => o.visible = true);
  U.uSh.value = rt.depthTexture; U.uSs.value ||= rt.depthTexture; U.uShM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
}
