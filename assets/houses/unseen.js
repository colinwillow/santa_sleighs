// What of the round is out of the picture is not drawn: asked at the very moment of drawing, with the camera that draws, so a cut is never a frame late and nobody else's `visible` is touched for longer than that.
// const X = unseen(S);  X.add(root, middle, radius);  things of the kit that stand in the street by themselves (THINGS) and the light versions of the monsters come in by name
import * as T from 'three';
const THINGS = { dumpster: 2.6, clothes_box: 2.2, mailbox: 1.8, booth: 2.6, bin_light: 1.8, ladder: 5.5 }, TOY = /^(present|gnome|wreath|stocking|snake|nutcracker|puffer|tree|snowman)_far$/, TOYS = 5;
export function unseen(S) {
  const list = [], known = new Set(), hid = [], F = new T.Frustum(), M = new T.Matrix4(), B = new T.Sphere(), before = S.scene.onBeforeRender, after = S.scene.onAfterRender; let n = 0;
  const add = (root, at, r) => { known.add(root); list.push([root, at, r]); }, scan = () => { for (const o of S.scene.children) if (!known.has(o)) { const r = THINGS[o.name] || (TOY.test(o.name) ? TOYS : 0); if (r) add(o, o.position, r); } };
  S.scene.onBeforeRender = (r, s, cam, t) => { before.call(S.scene, r, s, cam, t); if (n++ % 90 === 0) scan(); if (!cam.isPerspectiveCamera) return; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const [o, at, R] of list) if (o.visible) { B.center.copy(at); B.center.y += R * .4; B.radius = R; if (!F.intersectsSphere(B)) { o.visible = false; hid.push(o); } } };
  S.scene.onAfterRender = (...a) => { for (const o of hid) o.visible = true; hid.length = 0; after.apply(S.scene, a); };
  return { add, list };
}
