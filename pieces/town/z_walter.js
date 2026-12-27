// ZONE: Walter's house, next door. What stands there, its rooms, Walter himself and who switches what is the houses worker's (assets/houses/walter/index.js). Its doors to the street are his front door and the one at the back.
// Here is only when: awake = the whole house, dozing = its simple form; from inside the garage always the simple one, and nothing at all while the wall hides it.
import * as T from 'three';
import { walter as house } from '../../assets/houses/walter/index.js';
import { BOX, WALTER as W } from './plan.js';
// he himself, while he stands in his door or behind the curtain
const HIM = [W.x, W.z, 3.5, 15200, 6], SEEN = 11, CROSS = 26;
export async function walter(S, H, r, cam) {
  const M = await house(S, H, { x: W.x, z: W.z, a: W.a, r, cam }); let want = 'asleep', now = '';
  const go = k => { if (k === now || M.in) return; now = k; M[k](); S.heavy.walter = [W.x, W.z + 3, 5.5, ...{ awake: [16600, 6], doze: [1300, 2], asleep: [0, 0] }[k]]; };
  // behind the camera nothing of the house is drawn (it is so wide that the ordinary test lets it through). Only for the picture: before the next step, and so before the shadows, it is back
  const box = new T.Box3(new T.Vector3(W.x - 6, -.5, W.z - 4.6), new T.Vector3(W.x + 6, 8, W.z + 8.5)), hull = new T.Frustum(), pv = new T.Matrix4(); let hid = false;
  const spare = () => { if (M.in || !M.O.root.visible) return; cam.updateMatrixWorld(); if (hull.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(box)) return; hid = true; M.O.root.visible = false; };
  // his manners ask for it (../corner/santa/hatbelt.js)
  window.WALTER = M;
  return { before() { if (hid) { hid = false; M.O.root.visible = true; } }, id: 'walter', box: BOX.walter, M, get inside() { return !!M.in; }, awake() { want = 'awake'; }, doze() { want = 'doze'; }, sleep() { want = 'asleep'; }, always(dt) { go(S.shut || !S.seen(W.x, W.z + 1, 5) ? 'asleep' : S.thin && want === 'awake' ? 'doze' : want); if (want === 'awake') M.step(dt); const him = M.Z?.p.B.root, far = Math.hypot(cam.position.x - W.x, cam.position.z - W.z) > (M.peeking ? CROSS : SEEN); if (him && !M.in && M.after && far) him.visible = false; S.heavy.him = !M.in && M.after && !far ? HIM : [0, 0, 0, 0, 0]; spare(); } };
}
