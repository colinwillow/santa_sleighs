// The camera of a fight inside a small room. The game's camera stays as it is; while a monster is about, it swings round until that monster stands beside him (only as far as the picture is wide) and not between him and the lens, and steps back as far as it takes for that monster to fill no more than HALF of the picture's height, with its face in the picture, and Santa whole.
//   const L = lens(H, cam, () => foes that are awake, { on() }); L.end()
import * as T from 'three';
export const BACK = { half: .5, edge: .92, most: 2, out: 4.5, home: 1.3, near: 3.6, swing: 4.5, calm: 1.6 };
export function lens(H, cam, foes, o) {
  const { C, P } = H, was = C.place, f = new T.Vector3(), r = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), flat = new T.Vector3(); let back = 0, want = 0, turn = 0, side = 1; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), Y = new T.Vector3(0, 1, 0), q0 = new T.Quaternion();
  C.place = (p, dt) => { was(p, dt); want = 0;
    // round him, away from the one that is nearest the line between him and the lens
    { const a = Math.atan2(cam.position.x - P.pos.x, cam.position.z - P.pos.z); let go = 0; if (o.on()) for (const q of foes()) { const x = q.pos.x - P.pos.x, z = q.pos.z - P.pos.z, d = Math.hypot(x, z); if (d > BACK.near || d < .2) continue; const gap = wrap(Math.atan2(x, z) - a), wide = Math.asin(Math.min(1, .5 * cam.projectionMatrixInverse.elements[0] * Math.hypot(cam.position.x - P.pos.x, cam.position.z - P.pos.z) / d)), room = Math.min(1.6, .3 + .5 * q.h, wide) * Math.min(1, (BACK.near - d) * 1.2), s = Math.abs(turn) > .15 ? side : Math.sign(gap) || 1, w = s > 0 ? room - (gap < -1.8 ? gap + 6.2832 : gap) : room + (gap > 1.8 ? gap - 6.2832 : gap); const g = Math.abs(gap), b = Math.sign(gap) || 1; if (g > wide && g < Math.PI - wide) { /* out at the side of a narrow picture: rather behind him, or else nearer to the lens */ const far = Math.PI - wide - g, k = far < 1.5 ? -b * far : b * (g - wide); if (Math.abs(k) > Math.abs(go)) go = k * Math.min(1, (BACK.near - d) * 1.2); } else if (w > 0 && w > Math.abs(go)) go = -s * Math.min(w, 1.9); } if (go && Math.abs(turn) <= .15) side = -Math.sign(go);
      turn += (go - turn) * (1 - Math.exp(-(Math.abs(go) > Math.abs(turn) ? BACK.swing : BACK.calm) * dt)); if (Math.abs(turn) > .003) { cam.position.sub(P.pos).applyAxisAngle(Y, turn).add(P.pos); cam.quaternion.premultiply(q0.setFromAxisAngle(Y, turn)); } }
    const m = cam.projectionMatrix.elements, H1 = 1 / m[5], W1 = 1 / m[0];
    if (o.on()) { cam.updateMatrixWorld(true); const e = cam.matrixWorld.elements; r.set(e[0], e[1], e[2]); u.set(e[4], e[5], e[6]); f.set(-e[8], -e[9], -e[10]);
      // a point must lie inside the picture: how far back for that
      const need = (x, y, z, side) => { v.set(x, y, z).sub(cam.position); const D = v.dot(f), h = Math.abs(v.dot(u)), w = Math.abs(v.dot(r)); want = Math.max(want, h / (H1 * BACK.edge) - D); if (side) want = Math.max(want, w / (W1 * BACK.edge) - D); };
      need(P.pos.x, P.pos.y, P.pos.z); need(P.pos.x, P.pos.y + 1.95, P.pos.z);
      for (const q of foes()) { const h = q.pos; v.set(h.x, h.y + q.h * .5, h.z).sub(cam.position); const D = v.dot(f), w = Math.abs(v.dot(r)); if (D < -1.2 || w > W1 * Math.max(D, .6) * 1.15 + q.r || Math.hypot(h.x - P.pos.x, h.z - P.pos.z) > 6) continue; want = Math.max(want, q.h / (2 * H1 * BACK.half) - D); const F = q.head().pos; need(F.x, F.y, F.z, true); need(h.x, h.y + q.h, h.z); }
      want = Math.min(BACK.most, Math.max(0, want)); }
    back += (want - back) * (1 - Math.exp(-(want > back ? BACK.out : BACK.home) * dt)); if (back < .004) return; cam.getWorldDirection(flat).setY(0).normalize(); cam.position.addScaledVector(flat, -back); };
  return { get back() { return back; }, get want() { return want; }, get turn() { return turn; }, end() { C.place = was; } };
}
