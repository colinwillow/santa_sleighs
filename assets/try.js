// Trying an asset out: street.html?try=set/id stands it at the kerb in front of Santa, where the lamp falls on it. Walk up to it and tap it (or E): it does its first action; tap again: the next one, or back.
// &at=x,z,yaw puts it somewhere else, &opt={"broken":1} makes it differently.
import * as T from 'three';
import { bakeShadow, U } from '../pieces/corner/look.js';
import { make, place, among } from './kit.js';
export const REACH = 1.5;
export async function tryout(S, r, cam, H, q) {
  const A = await make(q.get('try'), null, JSON.parse(q.get('opt') || '{}')), P = H.P, box = new T.Box3(), k = new T.Box3();
  A.root.updateMatrixWorld(true); A.root.traverse(m => { if (m.isMesh && !m.userData.packed && !m.geometry.isInstancedBufferGeometry) { m.geometry.computeBoundingBox(); box.union(k.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } });
  const d = Math.max(box.max.z, box.max.x, .3), at = q.has('at') ? q.get('at').split(',').map(Number) : [-1.9 - Math.min(.5, d * .3), -12.2, .85];
  // Santa starts a few steps in front of it, whatever its size
  { const y = at[2] || 0, f = d + 1.5, g = Math.min(2.5, Math.max(box.max.x, 0) + .7); P.pos.set(Math.min(1.8, at[0] + Math.sin(y) * f + Math.cos(y) * g), 0, Math.min(-1, at[1] + Math.cos(y) * f - Math.sin(y) * g)); P.y = P.pos.y = S.ground(P.pos.x, P.pos.z); P.yaw = Math.atan2(at[0] - P.pos.x, at[1] - P.pos.z); H.C.face(y - .45); H.C.snap(P); }
  place(S, A, at[0], at[1], at[2] || 0);
  const rt = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: Object.assign(new T.DepthTexture(2048, 2048, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  // the street's shadow again, with it; Santa brings his own
  const bake = () => { const v = H.B.root.visible, old = U.uSs.value; H.B.root.visible = false; U.rt = rt; U.uSh.value = null; S.scene.updateMatrixWorld(true); bakeShadow(r, S.scene); H.B.root.visible = v; U.uSs.value = old; }; bake();
  const inv = new T.Matrix4(), p = new T.Vector3(), names = Object.keys(A.acts), ray = new T.Raycaster(), hit = new T.Vector3(); let n = 0, was = false, wait = 0, t = 0, down = null, skip = false;
  const near = () => { p.copy(P.pos).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); return Math.hypot(Math.max(box.min.x - p.x, p.x - box.max.x, 0), Math.max(box.min.z - p.z, p.z - box.max.z, 0)) < REACH; };
  // one action goes on and off; more than one: each tap switches the next
  const use = () => { if (names.length) A.act(names[n++ % names.length]); };
  addEventListener('pointerdown', e => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; }, true);
  addEventListener('pointerup', e => { if (!down || down.id !== e.pointerId || e.timeStamp - down.t > 260 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14 || !near()) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); ray.ray.applyMatrix4(inv); if (ray.ray.intersectBox(k.copy(box).expandByScalar(.15), hit)) { use(); skip = true; } }, true);
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && near()) use(); });
  // before Santa's step: a tap on it is not a jump
  return window.TRY = { A, use, near, bake, step(dt) { if (skip) H.I.jump = skip = false; t += dt; among(S, [A], P, cam.position, dt); A.step(dt, t); wait -= dt; if ((A.moving && wait <= 0) || (was && !A.moving)) { bake(); wait = .12; } was = A.moving; } };
}
