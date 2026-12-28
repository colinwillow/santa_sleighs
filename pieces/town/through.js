// OUT THROUGH THE GATE. While the camera is in his garage, only that part of the street is drawn which shows in the open gate on the screen: the gate's opening cuts the picture down to a small one, and whatever lies outside of it is left out.
// Only for the one picture, like wide.js: right after it everything is as before, so shadows and everybody else don't notice. Whatever reaches into the room is never touched.
//   through(S, cam, { room, gate, not })   not: a set of the things that always stay (he, the room, its machine)      THROUGH.on = false: off, to compare
import * as T from 'three';
// wall: metres the camera may be outside a wall. again: so many pictures until the list of what is out there is made anew. edge: metres the opening counts as larger. room: a kit's thing (a car) may move its doors, metres more
export const THROUGH = { on: true, again: 40, edge: .15, kit: .8, wall: 1.6 };
export function through(S, cam, { room, gate, not }) {
  const before = S.scene.onBeforeRender, after = S.scene.onAfterRender, was = [], eye = new T.Vector3(), PV = new T.Matrix4(), CUT = new T.Matrix4(), F = new T.Frustum(), box = new T.Box3(), ball = new T.Sphere(), v = new T.Vector3();
  const inside = new T.Box3(new T.Vector3(room.x0 + .2, -9, room.z0 + .15), new T.Vector3(room.x1 - .2, 99, room.z1 - .2)), E = THROUGH.edge, C = Array.from({ length: 4 }, () => new T.Vector4()), P = [];
  // the opening on the screen, as a frustum of its own. False: nothing of it is in the picture
  function opening() {
    PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); [[gate.x0 - E, -.4], [gate.x1 + E, -.4], [gate.x1 + E, gate.y1 + E], [gate.x0 - E, gate.y1 + E]].forEach(([x, y], i) => C[i].set(x, y, gate.z, 1).applyMatrix4(PV));
    P.length = 0; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], W = .02; if (a.w > W) P.push([a.x / a.w, a.y / a.w]); if (a.w > W !== b.w > W) { const k = (W - a.w) / (b.w - a.w); P.push([(a.x + (b.x - a.x) * k) / W, (a.y + (b.y - a.y) * k) / W]); } }
    if (!P.length) return false; const X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.max(-1, Math.min(...X)), x1 = Math.min(1, Math.max(...X)), y0 = Math.max(-1, Math.min(...Y)), y1 = Math.min(1, Math.max(...Y));
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return false; const sx = 2 / (x1 - x0), sy = 2 / (y1 - y0); CUT.set(sx, 0, 0, -(x0 + x1) / 2 * sx, 0, sy, 0, -(y0 + y1) / 2 * sy, 0, 0, 1, 0, 0, 0, 0, 1); F.setFromProjectionMatrix(PV.premultiply(CUT)); return true;
  }
  // the camera is in the room, or just outside one of its walls with nothing but the room before it: every corner of the picture looks into it
  const hall = new T.Box3(new T.Vector3(room.x0, -.3, room.z0), new T.Vector3(room.x1, room.h, room.z1)), ray = new T.Ray();
  function indoors() {
    if (eye.z < room.z0 + .3) return false; if (hall.containsPoint(eye)) return true; if (hall.distanceToPoint(eye) > THROUGH.wall) return false;
    for (const x of [-1, 1]) for (const y of [-1, 1]) { ray.origin.copy(eye); ray.direction.set(x, y, .5).unproject(cam).sub(eye).normalize(); if (!ray.intersectsBox(hall)) return false; } return true;
  }
  // what stands out there: things of the kit as a whole, everything else mesh by mesh. The town's pieces never stand in the room, though their boxes may go around it
  let list = [], n = 0, had = 0; const known = new WeakMap(), reach = o => { let r = known.get(o); if (r === undefined) { r = -1; box.setFromObject(o); if (!box.isEmpty()) { r = 0; for (let i = 0; i < 8; i++) r = Math.max(r, v.set(i & 1 ? box.min.x : box.max.x, i & 2 ? box.min.y : box.max.y, i & 4 ? box.min.z : box.max.z).distanceTo(o.position)); } known.set(o, r); } return r; };
  const flat = m => { const g = m.geometry; if (!g.boundingSphere) return null; if (g.isInstancedBufferGeometry || m.isInstancedMesh || !g.attributes.position) return false; if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingSphere; return g.boundingBox.getCenter(v).distanceTo(s.center) < 1.5 && g.boundingBox.min.distanceTo(g.boundingBox.max) / 2 > s.radius * .9; };
  const look = () => { list = []; const TN = globalThis.PLACE?.TN, town = new Set((TN?.list || []).map(g => g.root)); for (const o of S.scene.children) { if (not.has(o) || o.isLight || !o.visible && !o.userData.kit) continue; /* a house that is asleep too: it may wake before the list is made again */ if (o.userData.kit) { const r = reach(o); if (r > 0 && r < 12) list.push({ o, r: r + THROUGH.kit }); continue; }
      const out = town.has(o) || o.name === 'hem'; o.traverseVisible(m => { if (!m.isMesh || m.isSkinnedMesh || !m.frustumCulled) return; const b = flat(m); if (b !== null) list.push({ m, b, out }); }); } };
  const off = m => { if (m.layers.mask) { was.push(m, m.layers.mask); m.layers.mask = 0; } }, whole = m => { if (m.isMesh) off(m); };
  S.scene.onBeforeRender = function (r, s, k, t) {
    before.call(this, r, s, k, t); if (!THROUGH.on || k !== cam) return; eye.setFromMatrixPosition(cam.matrixWorld); THROUGH.now = indoors(); if (!THROUGH.now) { n = 0; return; }
    if (n-- <= 0 || had !== S.scene.children.length) { n = THROUGH.again; had = S.scene.children.length; look(); } const open = opening();
    for (const q of list) { if (q.o) { ball.center.copy(q.o.position); ball.radius = q.r; if (!q.o.visible || inside.intersectsSphere(ball) || open && F.intersectsSphere(ball)) continue; q.o.traverseVisible(whole); continue; }
      const m = q.m; if (q.b) { box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); if (!q.out && inside.intersectsBox(box) || open && F.intersectsBox(box)) continue; } else { ball.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if (!q.out && inside.intersectsSphere(ball) || open && F.intersectsSphere(ball)) continue; } off(m); }
  };
  S.scene.onAfterRender = function (r, s, k, t) { while (was.length) { const l = was.pop(); was.pop().layers.mask = l; } after.call(this, r, s, k, t); };
}
