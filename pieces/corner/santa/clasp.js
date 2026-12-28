// His hands on something that is fixed to a car, a sleigh, a machine: a lever's bar, a steering wheel's rim, a rein. The clip brings the hands near, this lays them on it.
//   const C = clasp(H.B);
//   C.tick(dt)                                       before the pose of the frame, only where his own M.pose (santa/index.js) does not run; where it does: C.loose()
//   C.bar('Left', node, [x, y, z], [dx, dy, dz], r)  after the pose, every frame: the middle of the bar, which way it runs, half its thickness, in the axes of `node` (or of a matrix in it). keep: `way` is where his thumb points, otherwise the hand takes the bar the way round it is nearest to; a vector there: also where his elbow goes, in the world (rig.js, pole; its .own = rig's own). The arm goes there (rig.js), fingers and thumb close on it (fist.js)
//   C.rim('Left', node, middle, axis, R, r)          the same on a wheel: he holds it there where his hand is nearest
//   C.rein('Left', v, lift)                        he only closes his fist on a strap; v = where the strap runs through it, in the world; lift: he holds the hand that much further that way than the clip
// Fingers are worked out once for each thickness. Without the gloves (the elf, ?santa=old) the clip's hands stay, and rein() gives the hand's bone
import * as T from 'three';
import { rig } from './rig.js';
import { fist } from './fist.js';
const V = () => new T.Vector3(), had = new WeakMap(), STRAP = .016;
export function clasp(B) { let c = had.get(B); if (!c) had.set(B, c = build(B)); return c; }
function build(B) {
  const R = rig(B), on = !!B.W?.palm, m = new T.Matrix4(), p = V(), d = V(), a = V(), b = V(), n = V(), to = V(), S = {}, kept = []; let laid = false;
  for (const s of ['Left', 'Right']) { const F = on ? fist(B, s) : null, x = s === 'Right' ? -1 : 1; S[s] = { F, hand: B.bones['mixamorig_' + s + 'Hand'], thumb: new T.Vector3(x, 0, 0), off: V(), seen: -9 }; if (F) for (const f of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) for (const i of [1, 2, 3]) { const o = B.bones[`mixamorig_${s}Hand${f}${i}`]; if (o) kept.push([o, new T.Quaternion()]); } }
  let frame = 0; const keep = () => { if (laid) return; laid = true; for (const [o, q] of kept) q.copy(o.quaternion); };
  const close = (h, r) => { keep(); const F = h.F; h.F.lay(F.round({ p: F.bar(r), d: h.thumb, r })); h.hand.updateMatrixWorld(true); };
  // p, d, r in the world
  function put(side, r, k, keep) { const h = S[side]; if (!h.F || !(k > 0)) return 0; h.hand.updateWorldMatrix(true, false); const size = h.hand.matrixWorld.getMaxScaleOnAxis(), r1 = r / size; a.copy(h.thumb).transformDirection(h.hand.matrixWorld); if (!keep && d.dot(a) < 0) d.negate();
    // what the rig calls the middle of a fist is not exactly where a bar of this thickness lies: the rest is carried over from the frame before; the first time it is done three times over. Out of reach it must not add up: never more than 8 cm
    let miss = 0; for (let i = h.seen < frame - 1 ? 3 : 1; i > 0; i--) { if (h.seen < frame - 1 && i === 3) h.off.set(0, 0, 0); to.copy(p).add(h.off); R.hand(side, to, { k, along: d, pole: keep?.isVector3 ? keep : undefined, own: keep?.own }); b.copy(h.F.bar(r1)); h.hand.localToWorld(b); n.subVectors(p, b); miss = n.length(); if (miss < .25) h.off.add(n).clampLength(0, .08); }
    h.seen = frame; close(h, r1); return miss; }
  const place = (node, at, way, mat) => { node.updateWorldMatrix(true, false); m.copy(node.matrixWorld); if (mat) m.multiply(mat); p.fromArray(at).applyMatrix4(m); d.fromArray(way).transformDirection(m); return m.getMaxScaleOnAxis(); };
  const loose = () => { frame++; if (laid) { laid = false; for (const [o, q] of kept) o.quaternion.copy(q); } };
  return { on, S, loose, tick(dt) { loose(); R.tick(dt); },
    bar(side, node, at, way, r, k = 1, mat, keep) { return on ? put(side, r * place(node, at, way, mat), k, keep) : 0; },
    rim(side, node, mid, axis, Rad, r, k = 1) { if (!on) return 0; const z = place(node, mid, axis), h = S[side]; h.F.hand.updateWorldMatrix(true, false); b.copy(h.F.bar(r)); h.hand.localToWorld(b).sub(p); b.addScaledVector(d, -b.dot(d)).normalize(); p.addScaledVector(b, Rad * z); n.crossVectors(d, b).normalize(); d.copy(n); return put(side, r * z, k); },
    // only the fingers, in one of the holds of fist.js, round a thing told in the hand's own space: { at, n, half, sd }, key = its name; k = how far they are closed (hatbelt.js: the trim of his hat)
    hold(side, name, o, key, k = 1) { const h = S[side]; if (!h.F || !(k > 0)) return; keep(); h.F.lay(h.F.hold(name, o, key), k); h.hand.updateMatrixWorld(true); },
    rein(side, v, lift) { const h = S[side]; if (!h.F) return v.setFromMatrixPosition(h.hand.matrixWorld); if (lift) R.hand(side, R.at(side, 'fist', to).add(lift)); close(h, STRAP); return h.hand.localToWorld(v.copy(h.F.bar(STRAP))); } };
}

// The free edge of a lid that hangs on the x axis of its part, where his left hand gets hold of it. parts: of the thing (assets/kit.js), pos, yaw: where he stands and looks. { node, at, r } or null when he stands at its hinge or beside it
const LID = /^(lid|lidL|lidR|trunk)$/;
export function lip(parts, pos, yaw) {
  let best = null, near = 9; const v = new T.Vector3(), m = new T.Matrix4(), me = new T.Vector3(), left = new T.Vector3(Math.sin(yaw) * .35 + Math.cos(yaw) * .30, 1.1, Math.cos(yaw) * .35 - Math.sin(yaw) * .30).add(pos);
  for (const n in parts || {}) { if (!LID.test(n) || !parts[n].visible) continue; const o = parts[n], pts = []; o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(); o.traverse(k => { const A = k.isMesh && k.visible && k.material.side !== T.BackSide && k.geometry.attributes.position; if (!A) return; m.multiplyMatrices(inv, k.matrixWorld); const ix = k.geometry.index, N = ix ? ix.count : A.count; for (let i = 0; i < N; i++) pts.push(v.fromBufferAttribute(A, ix ? ix.getX(i) : i).applyMatrix4(m).toArray()); });
    if (!pts.length) continue; me.copy(pos).setY(pos.y + 1.1).applyMatrix4(inv); let z = 0; for (const p of pts) if (Math.abs(p[2]) > Math.abs(z)) z = p[2]; if (z * me.z < 0 || Math.abs(me.z) < Math.abs(z) * .6) continue;
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) if (Math.abs(p[2] - z) < .035) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    v.copy(left).applyMatrix4(inv); const w = Math.min(.09, (x1 - x0) / 2), at = [Math.max(x0 + w, Math.min(x1 - w, v.x)), (y0 + Math.min(y1, y0 + .05)) / 2, z - Math.sign(z) * .02], d = v.fromArray(at).applyMatrix4(o.matrixWorld).distanceTo(left); if (d < near && d < .95) { near = d; best = { node: o, at, r: .022 }; } }
  return best;
}
