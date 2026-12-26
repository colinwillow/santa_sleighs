// ZONE: Walter's house, next door. What stands there, its rooms, Walter himself and who switches what is the houses worker's (assets/houses/walter/index.js). Its doors to the street are his front door and the one at the back.
// Here is only when: awake = the whole house, dozing = its simple form; from inside the garage always the simple one, and nothing at all while the wall hides it.
import { walter as house } from '../../assets/houses/walter/index.js';
import { BOX, WALTER as W } from './plan.js';
// he himself, while he stands in his door or behind the curtain
const HIM = [W.x, W.z, 3.5, 15200, 6], SEEN = 13;
export async function walter(S, H, r, cam) {
  const M = await house(S, H, { x: W.x, z: W.z, a: W.a, r, cam }); let want = 'asleep', now = '';
  const go = k => { if (k === now || M.in) return; now = k; M[k](); S.heavy.walter = [W.x, W.z + 3, 5.5, ...{ awake: [16600, 6], doze: [1300, 2], asleep: [0, 0] }[k]]; };
  return { id: 'walter', box: BOX.walter, M, get inside() { return !!M.in; }, awake() { want = 'awake'; }, doze() { want = 'doze'; }, sleep() { want = 'asleep'; }, always(dt) { go(S.shut || !S.seen(W.x, W.z + 1, 5) ? 'asleep' : S.thin && want === 'awake' ? 'doze' : want); if (want === 'awake') M.step(dt); const him = M.Z?.p.B.root, far = Math.hypot(cam.position.x - W.x, cam.position.z - W.z) > SEEN; if (him && !M.in && M.after && far) him.visible = false; S.heavy.him = !M.in && M.after && !far ? HIM : [0, 0, 0, 0, 0]; } };
}
