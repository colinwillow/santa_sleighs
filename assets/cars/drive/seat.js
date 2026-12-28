// HE SITS IN IT ALREADY: for a page that begins behind the wheel (pieces/town/pass.js, assets/road/country.js), while the loading picture still lies over it.
//   seat(D, H, S) puts him at the door and lets him get in the usual way, in a hurry and with an engine that catches; the caller goes on stepping until seated(D)
export const seated = D => D.J.state === 'drive';
export function seat(D, H, S) {
  const P = H.P, J = D.J, w = P.pos.clone(); D.A.root.updateMatrixWorld(true); if (D.crew?.at) D.crew.at(w); else w.set(J.pos.x + Math.cos(J.yaw) * 1.7, 0, J.pos.z - Math.sin(J.yaw) * 1.7);
  P.pos.set(w.x, S.ground(w.x, w.z), w.z); P.y = P.pos.y; P.yv = 0; P.vel.set(0, 0, 0); P.grounded = true; P.slideT = P.rollT = 0; P.yaw = J.yaw - Math.PI / 2; H.C.face(J.yaw - Math.PI); H.C.snap(P); J.sure = true; const ok = J.state === 'drive' || D.press(); D.crew?.hurry?.(); return ok;
}
// a parked car goes somewhere else, he stays where he is
export function shift(D, H, [x, z, yaw]) { const P = H.P, p = P.pos.clone(), a = P.yaw; D.J.state = 'drive'; D.park(x, z, yaw); P.pos.copy(p); P.y = p.y; P.yaw = a; }
