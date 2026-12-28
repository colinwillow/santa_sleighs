// THE THREE OF THE NORTH POLE, handed to the room (docs/areas/club.md): A.club.star = await act(A, H, E), E = the evening clock (assets/club/evening.js). They live by that clock, whether he watches or not; there is no scene and no locked picture.
//   star.idle(dt, seen, rate) every frame;   star.lit = where the light goes (a point in the world, or null), star.close = 0..1 how far it has gone down to her face, star.part = 0..1 the tinsel opens;   star.visit(i), star.leave() = he sits in armchair i
import * as T from 'three';
import { gloria } from './gloria.js';
import { girls } from './gloria_girls.js';
import { SIDE } from './gloria_body.js';
import { FY, CHAIRS5 } from '../../../assets/club/plan.js';
import { rig } from '../santa/rig.js';
export async function act(A, H, E) {
  const root = A.root, p = await gloria(H.S, { at: [0, -50, 0], yaw: 0, alone: 1 }), RS = rig(H.B), b = new T.Vector3(), c = new T.Vector3(); p.seat = true; p.deaf = () => true; p.B.root.visible = false; const D = await girls(A, H, p, E); H.S.solids.push(p.solid);
  // his hands lie on the arms of the chair while somebody sits on his knee
  const rest5 = () => { const i = D.chair, k = D.hold; if (i < 0 || k <= 0 || !A.inside) return; const [x, z, r] = CHAIRS5[i]; for (const [n, m] of SIDE) { const s = m * .40, f = .20; root.localToWorld(c.set(x + Math.cos(r) * s + Math.sin(r) * f, FY + .70, z - Math.sin(r) * s + Math.cos(r) * f)); RS.hand(n, c, { k, at: 'palm', palm: b.set(0, -1, 0), lean: 0 }); } };
  const step0 = H.step; H.step = (dt, ...r) => { D.LP.before(); step0(dt, ...r); if (dt > 0) rest5(); D.LP.him(dt); }; { const h0 = H.hand; H.hand = () => D.LP.on && D.LP.b > -1.5 || !!h0?.(); }
  return { D, p, get lit() { return D.star?.p.pos || null; }, get close() { return D.star?.G.N.close || 0; }, get part() { return D.part; }, visit(i) { D.visit(i); }, leave() { D.leave(); }, idle(dt, seen, rate = 1) { if (dt > 0) D.step(dt, seen, rate); } };
}
