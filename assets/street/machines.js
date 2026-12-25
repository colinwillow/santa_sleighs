// Home-made contraptions in the main street (street.html, ?machines=0 without them; docs/VISION.md, THE MACHINES). Another one: a line in LIST: set, thing, x, z, degrees.
// What needs Santa himself has A.hear(H, dt, busy): busy = a monster is about, then nothing plays.
import { make, place } from '../kit.js';
export const LIST = [['street', 'lamp_listens', 2.2, -3.05, 0], ['street', 'shoveler', 4.3, -14.3, -90], ['street', 'crossing', -2.55, -24.4, 48, { stripes: 48 * Math.PI / 180 }]];
export async function machines(S, H, cam) {
  const all = []; for (const [set, id, x, z, a, opt] of LIST) { const A = await make(set, id, opt).catch(e => console.warn(id, e)); if (!A) continue; place(S, A, x, z, a * Math.PI / 180); A.settle?.(S); A.step(0, 0); all.push(A); }
  let t = 0; return { all, step(dt) { t += dt; const P = H.P.pos, busy = (S.foes || []).some(f => f.alive !== false && f.pos && Math.hypot(f.pos.x - P.x, f.pos.z - P.z) < 20);
    for (const A of all) { const d = Math.hypot(P.x - A.root.position.x, P.z - A.root.position.z); if (d > 16 && !A.moving) continue; A.hear?.(H, dt, busy); A.step(dt, t); A.lit?.(); A.stops?.(); A.bumps?.(H.P, dt); } } };
}
