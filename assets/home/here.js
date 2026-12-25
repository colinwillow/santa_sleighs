// street.html?deliver=1&night=1&arrive=1: where the sleigh came down. It stands in the road behind him, coughed out, its lamp dark, while he looks at the dark street.
import { make } from '../kit.js';
const AT = [1.0, -1.5, Math.PI - .34];
export async function here(S) {
  const A = await make('cars', 'sleigh2', { low: 1 }), [x, z, yaw] = AT, y = S.ground(x, z), c = Math.cos(yaw), n = Math.sin(yaw); A.root.position.set(x, y, z); A.root.rotation.set(.02, yaw, .035); A.act('lamp', 1); A.state.lamp.k = 1; A.step(0, 0); S.scene.add(A.root);
  for (const s of A.solids) { const a = (s.x0 + s.x1) / 2, b = (s.z0 + s.z1) / 2; S.solids.push({ x: x + c * a + n * b, z: z - n * a + c * b, y0: y + s.y0 - .3, y1: y + s.y1, hx: (s.x1 - s.x0) / 2, hz: (s.z1 - s.z0) / 2, yaw, n: 'sleigh' }); }
  return A;
}
