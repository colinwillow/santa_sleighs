// Santa in the street: body, moves, thumbs, camera. street.html makes one and calls step().
import { body } from './body.js';
import { mover } from './moves.js';
export async function santa(S, r) {
  const B = await body(S.scene), M = mover(B);
  M.P.pos.set(-.9, 0, -5.4); M.P.yaw = .35; return { B, P: M.P, step(dt) { M.step(dt); }, shadow() { B.shadow(r); } };
}
