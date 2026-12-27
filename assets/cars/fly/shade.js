// One moving shadow for him and the thing he rides, drawn from above it: `half` metres to every side of `pos`. Used instead of B.shadow while he rides.
import * as T from 'three';
import { sunhigh } from '../../../pieces/corner/day.js';
import { U, LAMP } from '../../../pieces/corner/look.js';
const clamp = T.MathUtils.clamp;
// more(): other people who go along, their drawn-round meshes
export function twin(B, A, pos, half, more) {
  const R = new T.WebGLRenderTarget(1024, 1024, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: Object.assign(new T.DepthTexture(1024, 1024, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) }), sc = new T.Scene(), sun = new T.OrthographicCamera(-half, half, half, -half, .1, 46), mt = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), mid = new T.Vector3(), dir = new T.Vector3(), list = new Map(); sc.matrixWorldAutoUpdate = false; let ink = null; B.model.traverse(o => { if (o.isSkinnedMesh && o.name === 'ink') ink = o; });
  const add = o => { const m = new T.SkinnedMesh(o.geometry, mt); m.bindMode = o.bindMode; m.bind(o.skeleton, o.bindMatrix); m.frustumCulled = false; m.matrixAutoUpdate = false; sc.add(m); list.set(o, m); };
  return r => { mid.copy(pos); mid.y += 1.2; dir.set(LAMP.x - mid.x, 9.5, clamp(LAMP.z - mid.z, -4, 4)); dir.x = clamp(dir.x, -4, 4); dir.normalize(); sunhigh(dir); sun.position.copy(mid).addScaledVector(dir, 6); sun.up.set(0, 0, 1); sun.lookAt(mid); sun.updateMatrixWorld(); B.key.set(dir.x, dir.y * .62, dir.z, 0).normalize();
    // the pack cuts its meshes anew when a part is hidden: always the ones that are drawn now
    const now = [ink, ...(more?.() || []), ...A.pack.meshes.filter(m => m.geometry.attributes.aK && m.layers.mask)]; for (const [o, m] of list) if (!now.includes(o)) { sc.remove(m); list.delete(o); } for (const o of now) { if (!list.has(o)) add(o); const m = list.get(o); m.matrixWorld.copy(o.matrixWorld); m.bindMatrixInverse.copy(o.bindMatrixInverse); }
    r.setRenderTarget(R); r.clear(); r.render(sc, sun); r.setRenderTarget(null); U.uSs.value = R.depthTexture; U.uSsM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); };
}
