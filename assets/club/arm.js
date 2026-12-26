// A standing or sitting Santa's right hand goes to a point in the world, for as long as somebody says so: const L = lifter(H); every frame L.at.copy(point); L.want = 0 .. 1
import * as T from 'three';
import { limbs } from '../home/limbs.js';
const arms = new WeakMap();
export function lifter(H) { if (arms.has(H)) return arms.get(H); const { M, B } = H, L = limbs(B), pose = M.pose, bs = ['RightArm', 'RightForeArm'].map(n => B.bones['mixamorig_' + n]), was = bs.map(b => b.quaternion.clone()), R = { at: new T.Vector3(), want: 0, k: 0 }; let bent = false; const h0 = H.hand; H.hand = () => R.k > .1 || !!h0?.(); M.pose = dt => { if (bent) { bent = false; bs.forEach((b, i) => b.quaternion.copy(was[i])); } pose(dt); R.k += (R.want - R.k) * (1 - Math.exp(-12 * dt)); R.want = 0; if (R.k < .02) return; bent = true; bs.forEach((b, i) => was[i].copy(b.quaternion)); L.arm('Right', R.at, R.k); }; arms.set(H, R); return R; }
