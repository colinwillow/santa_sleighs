// HE EATS OR DRINKS: his face straight on (Colin, Dec 27: from the side one didn't see him eat), then softly back behind him. When something stands in the way the lens comes nearer, it never goes to the side.
//   const F = facing(H);  F() every frame as long as it lasts;  F({ far, up, side, at: [forward, up, to his right] }) metres. The lens itself: assets/workshop/hands/lib.js (peek)
import * as T from 'three';
import { peek } from '../workshop/hands/lib.js';
export const FACE = { far: 1.62, up: 1.52, look: 1.30, wide: 1.25, back: .95 };
export function facing(H) {
  const E = { H, P: H.P, w: (x, y, z, o = new T.Vector3()) => o.set(x, y, z) };
  return (o = {}) => { const P = H.P, x = Math.sin(P.yaw), z = Math.cos(P.yaw), far = o.far ?? (innerHeight > innerWidth ? FACE.far : FACE.wide), s = o.side || 0, [f, u, r] = o.at || [0, FACE.look, 0], p = P.pos, y = P.y ?? p.y;
    peek(E, [p.x + x * far - z * s, y + (o.up ?? FACE.up), p.z + z * far + x * s], [p.x + x * f - z * r, y + u, p.z + z * f + x * r], .06, { soft: FACE.back }); };
}
