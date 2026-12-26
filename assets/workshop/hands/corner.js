// Puts his corner together: everything along one wall. at = the middle of that wall on the floor, yaw = which way the room lies from it.
//   const K = await corner(S, x, z, yaw, { y, wall });   K.step(dt, t) every frame, K.list = the single assets (for among())
// The rest of the set stands where the hall has room: o.at = { crane: [x, z, turn], keys: [..], post: [..], drawers: [..] } instead of WHERE, counted from the same spot (z = out into the room, their backs at 0; the crane wants 5 x 4 m and 4 m of height). o.beat = () => beats counted so far (W.beat): the levers' band plays to it.
import { loadSet, make, place } from '../../kit.js';
// x along the wall, z out into the room, turned
export const WHERE = { nook: [0, 0, 0], tube: [-1.98, 0, 0], still: [.02, .04, 0] };
export async function corner(S, x, z, yaw = 0, o = {}) { const set = await loadSet('workshop/hands'), at = o.at || WHERE, c = Math.cos(yaw), n = Math.sin(yaw), K = { all: {}, list: [], step(dt, t) { const T = K.all.tube?.tube; if (T) K.all.nook?.talk?.(T.N.in ? T.N.k * .15 : T.N.k); const Q = K.all.keys?.keys; if (Q && o.beat) Q.beat = o.beat; for (const A of K.list) A.step(dt, t); } };
  for (const id in at) { if (o.only && !o.only.includes(id)) continue; const [a, b, r] = at[id], A = await make(set, id, id === 'nook' ? { wall: o.wall } : {}); K.all[id] = A; K.list.push(A); place(S, A, x + c * a + n * b, z - n * a + c * b, yaw + (r || 0), o.y === undefined ? {} : { y: o.y }); } return K; }
