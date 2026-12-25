// The plough at his kerb: the real one (assets/cars/drive), to get in with the hand button. West of it the street is cleared, that is where it came from; east of it the snow still lies on the road, keeps every track and is pushed into heaps.
//   const L = await plough(S, r, cam, H, q); L.step(dt) once a frame before H.step
import { drive } from '../../assets/cars/drive/index.js';
import { cover } from '../../assets/cars/drive/snow.js';
import { ENDS, ROAD } from './plan.js';
// x, z, yaw of where it stands; west: where the fallen snow begins; deep: metres
export const PLOUGH = { at: [-9.5, -7.7, Math.PI / 2], west: -12.5, deep: .16, far: 40 };
export async function plough(S, r, cam, H, q) {
  const P = H.P, A = globalThis.PLACE, x1 = ENDS.east - 2.6, len = x1 - PLOUGH.west, snow = cover(S, PLOUGH.deep, { x: PLOUGH.west + len / 2, z: ROAD, yaw: Math.PI / 2, len }), stage = { A: null, dark: { visible: false }, still: true };
  // what is solid for it: all that really stands there, and boxes for houses and cars that are only pictures at the moment
  let list = S.solids, n = -1, t = 0, far = [], D = null; const all = () => { const p = D?.J.pos || P.pos; if (--t < 0) { t = 12; far = A.TN.boxes(p.x, p.z, 26); n = -1; } if (n !== S.solids.length) { n = S.solids.length; list = far.length ? S.solids.concat(far) : S.solids; } return list; };
  D = await drive(S, r, cam, H, q, { id: 'plough', start: PLOUGH.at, snow, road: null, all, still(on) { stage.still = on; A.shade(); } }); stage.A = D.A; (S.hunts ||= []).push(stage); snow.mesh.userData.town = true; A.shade();
  return { D, snow, step(dt) { const J = D.J, there = !S.indoors && !S.shut && (!S.seen || S.seen(J.pos.x, J.pos.z, 4)); A.extra.car = D.riding() || Math.hypot(P.pos.x - J.pos.x, P.pos.z - J.pos.z) < PLOUGH.far ? [D.A.tris, D.A.draws] : null; D.A.root.visible = there; snow.mesh.visible = !S.indoors && !S.shut; D.step(dt); } };
}
