// Trying an asset out: street.html?try=set/id stands it at the kerb in front of Santa, where the lamp falls on it. Walk up to it and hold the hand button (or E): it does its first action; again: the next one, or back.
// An asset may bring its own place in the street: start: { at: [x, z, yaw], stand: [x, z] where Santa stands (its own axes, he looks at `see`: [x, z]), act: what has happened already } in its item.
// &at=x,z,yaw puts it somewhere else, &empty=1 on free ground, &spot=name starts Santa on one of its spots, &opt={"broken":1} makes it differently.
import * as T from 'three';
import { bakeShadow, U } from '../pieces/corner/look.js';
import { make, place, among } from './kit.js';
import { use as press, uses } from './use.js';
export const REACH = 1.5;
export async function tryout(S, r, cam, H, q) {
  const A = await make(q.get('try'), null, JSON.parse(q.get('opt') || '{}')), P = H.P, box = new T.Box3(), k = new T.Box3(), own = !q.has('at') && !q.has('spot') && A.item.start;
  A.root.updateMatrixWorld(true); A.root.traverse(m => { if (m.isMesh && !m.userData.packed && !m.geometry.isInstancedBufferGeometry) { m.geometry.computeBoundingBox(); box.union(k.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } });
  const d = Math.max(box.max.z, box.max.x, .3), at = q.has('at') ? q.get('at').split(',').map(Number) : own ? own.at : [-1.9 - Math.min(.5, d * .3), -12.2, .85];
  // Santa starts a few steps in front of it, whatever its size
  { const y = at[2] || 0, f = d + 1.5, g = Math.min(2.5, Math.max(box.max.x, 0) + .7); P.pos.set(Math.min(1.8, at[0] + Math.sin(y) * f + Math.cos(y) * g), 0, Math.min(-1, at[1] + Math.cos(y) * f - Math.sin(y) * g)); P.y = P.pos.y = S.ground(P.pos.x, P.pos.z); P.yaw = Math.atan2(at[0] - P.pos.x, at[1] - P.pos.z); H.C.face(y - .45); H.C.snap(P); }
  if (!A.item.onSnow && (A.item.tags?.some(t => ['building', 'house', 'room'].includes(t)) || A.see)) clear(S, box, at);
  place(S, A, at[0], at[1], at[2] || 0);
  if (own?.stand) { const y = at[2] || 0, c = Math.cos(y), n = Math.sin(y), w = ([a, e]) => [at[0] + c * a + n * e, at[1] - n * a + c * e], [x, z] = w(own.stand), [u, v] = w(own.see || [0, 0]); P.pos.set(x, 0, z); P.y = P.pos.y = S.ground(x, z); P.yaw = Math.atan2(u - x, v - z); H.C.face(P.yaw - Math.PI); H.C.snap(P); if (own.act) A.act(own.act, 1); }
  A.him = H;
  // &spot=name: he starts on one of its spots, looking the way the spot says
  { const s = A.spots?.[q.get('spot')]; if (s) { const y = at[2] || 0, c = Math.cos(y), n = Math.sin(y), [a, b, e] = s.at, g = A.root.position.y; P.pos.set(at[0] + c * a + n * e, g + b, at[1] - n * a + c * e); P.y = P.pos.y; P.yaw = y + (Array.isArray(s.rot) ? s.rot[1] : s.rot || 0); H.C.face(P.yaw - Math.PI); H.C.snap(P); } }
  const rt = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: Object.assign(new T.DepthTexture(2048, 2048, window.LEAN ? T.UnsignedShortType : T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  // the street's shadow again, with it; Santa brings his own
  const bake = () => { if (S.indoors) return; const v = H.B.root.visible, old = U.uSs.value; H.B.root.visible = false; U.rt = rt; U.uSh.value = null; S.scene.updateMatrixWorld(true); bakeShadow(r, S.scene); H.B.root.visible = v; U.uSs.value = old; }; bake();
  const inv = new T.Matrix4(), p = new T.Vector3(), ray = new T.Raycaster(); let was = false, wait = 0, t = 0, down = null, skip = false;
  const near = () => { p.copy(P.pos).applyMatrix4(inv.copy(A.root.matrixWorld).invert()); return Math.hypot(Math.max(box.min.x - p.x, p.x - box.max.x, 0), Math.max(box.min.z - p.z, p.z - box.max.z, 0)) < REACH; };
  const use = () => A.tap();
  // the hand button (assets/use.js): its next action, from the nearest spot of it. Things with uses of their own come first
  const rim = new T.Vector3(); press({ of: A, r: REACH, up: 9, icon: 'hand', at: () => { near(); rim.set(Math.max(box.min.x, Math.min(box.max.x, p.x)), 0, Math.max(box.min.z, Math.min(box.max.z, p.z))); return rim.applyMatrix4(A.root.matrixWorld).setY(P.pos.y); }, when: () => near() && Object.values(A.acts || {}).some(a => !a.near && !a.quiet) && ![...uses.all].some(u => u.of === A && !u.whole), whole: true, go: use });
  // other parts of the page may still ask for a tap of their own (A.touch)
  addEventListener('pointerdown', e => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; }, true);
  addEventListener('pointerup', e => { if (!down || down.id !== e.pointerId || e.timeStamp - down.t > 260 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14 || !near()) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); if (A.touch?.(H, ray.ray)) skip = true; }, true);
  // before Santa's step: a tap on it is not a jump
  return window.TRY = { A, use, near, bake, step(dt) { if (skip) H.I.jump = skip = false; t += dt; among(S, [A], H, cam.position, dt); A.step(dt, t); wait -= dt; if ((A.moving && wait <= 0) || (was && !A.moving)) { bake(); wait = .12; } was = A.moving; } };
}

// makes room for a whole building: what the street has inside its footprint is taken out for good (only for this try-out), a thing it only touches goes altogether, and the ground in there is level
export function clear(S, box, [ax, az, yaw = 0]) {
  const c = Math.cos(yaw), n = Math.sin(yaw), base = S.ground(ax, az), inside = (x, z, g = 0) => { const dx = x - ax, dz = z - az, u = c * dx - n * dz, w = n * dx + c * dz; return u > box.min.x - g && u < box.max.x + g && w > box.min.z - g && w < box.max.z + g; };
  const R = s => s.r ?? Math.hypot(s.hx, s.hz), gone = S.solids.filter(s => s.n !== 'edge' && inside(s.x, s.z, Math.min(R(s), 1.2))), small = gone.filter(s => R(s) < 3.2), out = (x, y, z) => inside(x, z) || small.some(s => { if (y > s.y1 + .5) return false; const dx = x - s.x, dz = z - s.z; if (s.r != null) return Math.hypot(dx, dz) < s.r + .3; const C = Math.cos(s.yaw || 0), N = Math.sin(s.yaw || 0); return Math.abs(C * dx - N * dz) < s.hx + .3 && Math.abs(N * dx + C * dz) < s.hz + .3; });
  for (const s of gone) S.solids.splice(S.solids.indexOf(s), 1); if (gone.some(s => s.n === 'snowman')) { S.man.visible = false; S.man.clear(); }
  const g0 = S.ground; S.ground = (x, z) => inside(x, z) ? Math.min(base, g0(x, z)) : g0(x, z); S.scene.updateMatrixWorld(true);
  S.scene.traverse(m => { if (!m.isMesh || m === S.road || m.renderOrder === 3) return; const G = m.geometry, a = G.attributes, e = m.matrixWorld.elements, moved = e[12] || e[13] || e[14] || e[0] !== 1; if (moved) return;
    if (a.aA) { const A = a.aA.array, B = a.aB.array; for (let i = 0; i < A.length; i += 4) if (out((A[i] + B[i]) / 2, (A[i + 1] + B[i + 1]) / 2, (A[i + 2] + B[i + 2]) / 2)) { B[i] = A[i] = 0; B[i + 1] = A[i + 1] = -99; B[i + 2] = A[i + 2] = 0; } a.aA.needsUpdate = a.aB.needsUpdate = true; }
    else if (a.position && !G.index) { const p = a.position.array; for (let i = 0; i < p.length; i += 9) if (out((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3)) p.fill(-99, i, i + 9); a.position.needsUpdate = true; } });
}
