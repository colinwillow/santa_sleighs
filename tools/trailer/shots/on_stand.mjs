// house_stand, already moving in picture 1 and still moving in the last (Colin, Dec 28): the lens goes round him, slowly
// upright: from behind him, he is big at the bottom, the house stands over him
import shot from './house_stand.mjs';
export default { ...shot, move: [.30, 0, .10],
  up(t, F) { const p = F.P.pos, W = F.W, h = F.hand(t, 1), o = W.P(0, 3.2, 0), d = F.V(o.x - p.x, 0, o.z - p.z).normalize(); F.P.yaw = Math.atan2(d.x, d.z); const x = F.V(-d.z, 0, d.x), a = p.clone().addScaledVector(d, -3.5).addScaledVector(x, -.25); return { at: [a.x + h[0], p.y + .95 + h[1], a.z], look: [o.x, p.y + 2.75, o.z], fov: 62 }; } };
