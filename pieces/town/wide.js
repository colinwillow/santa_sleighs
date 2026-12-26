// A WIDE PICTURE holds half the street more than an upright one. There, and only there, what stands far off goes without its thin inner lines (the ink strokes; shapes, paint and outlines stay). Only for the one picture: right after it everything is as before.
// Not in the first shot (../corner/title/first.js), that has to be as its picture. metres from the camera to the nearest side: far = houses, yards, road; plow = the plow; fences = the field fences behind the houses.
import * as T from 'three';
export const WIDE = { far: 28, plow: 18, fences: 0 };
export function wide(S, cam, { fences, plow }) {
  const c = new T.Vector3(), eye = new T.Vector3(), was = [], before = S.scene.onBeforeRender, after = S.scene.onAfterRender, ink = m => m.isMesh && m.geometry.attributes.aA;
  let list = [], n = 0; const look = () => { list = []; for (const o of S.scene.children) if (!o.userData.kit && o !== fences.parent && o.name !== 'garage_dozing') for (const m of o.children) if (ink(m) && !m.isSkinnedMesh && m.geometry.boundingSphere?.radius > 3) list.push(m); };
  const off = m => { if (m.layers.mask) { was.push(m, m.layers.mask); m.layers.mask = 0; } };
  S.scene.onBeforeRender = function (r, s, k, t) {
    before.call(this, r, s, k, t); if (k !== cam || cam.aspect < 1 || window.FIRST && !window.FIRST.done) return; if (n-- <= 0) { n = 40; look(); } eye.setFromMatrixPosition(cam.matrixWorld);
    for (const m of list) { const b = m.geometry.boundingSphere; if (b && m.visible && c.copy(b.center).applyMatrix4(m.matrixWorld).distanceTo(eye) - b.radius > WIDE.far) off(m); }
    fences.traverse(m => { if (ink(m)) off(m); }); const root = plow(); if (root && root.position.distanceTo(eye) > WIDE.plow) root.traverse(m => { if (ink(m)) off(m); });
  };
  S.scene.onAfterRender = function (r, s, k, t) { while (was.length) { const l = was.pop(); was.pop().layers.mask = l; } after.call(this, r, s, k, t); };
}
