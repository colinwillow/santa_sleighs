// ZONE: Walter's house, next door. What stands there, its rooms and who switches what is the houses worker's (assets/houses/walter/index.js: walter(S, H, { x, z, a, r, cam })). Its door to the street is his front door; there is one at the back too.
// Until that module is there the outside alone stands here: the whole house near him, its simple form further off.
import { make, place } from '../../assets/kit.js';
import { BOX, WALTER as W } from './plan.js';
export async function walter(S, H, r, cam) {
  const O = { x: W.x, z: W.z, a: W.a, r, cam }; let M = null; if (W.rooms) M = await (await import('../../assets/houses/walter/index.js')).walter(S, H, O);
  if (M) return { id: 'walter', box: BOX.walter, M, awake: () => M.awake(), doze: () => M.doze(), sleep: () => M.asleep(), step: dt => M.step(dt), get inside() { return !!M.in; } };
  const [A, F] = await Promise.all([make('houses', 'walter'), make('houses', 'walter_far')]); place(S, A, O.x, O.z, O.a); F.root.position.copy(A.root.position); F.root.rotation.y = O.a; S.scene.add(F.root); const show = (a, f) => { if (S.thin && a) { a = 0; f = 1; }  A.root.visible = a && !S.shut && S.seen(W.x, W.z + 1, 5); F.root.visible = f && !S.shut && S.seen(W.x, W.z + 1, 5); }; let k = [0, 0], t = 0; const weigh = (n, d) => { S.heavy.walter = [W.x, W.z + 3, 5.5, n, d]; };
  return { id: 'walter', box: BOX.walter, A, awake() { k = [1, 0]; weigh(16100, 5); }, doze() { k = [0, 1]; weigh(1300, 2); }, sleep() { k = [0, 0]; weigh(0, 0); }, step(dt) { t += dt; A.step(dt, t); }, always() { show(...k); }, inside: false };
}
