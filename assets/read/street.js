// The papers that lie in the main street (street.html). ?read=0 without them. Another one: a line in LIST: paper, x, z, degrees.
import { make, place } from '../kit.js';
import { hats } from '../wear/street.js';
export const LIST = [['news_lamp', 1.25, -6.3, 20], ['lost_snowman', -2.75, -7.35, 62]];
export async function papers(S) {
  const all = []; for (const [id, x, z, a] of LIST) { const A = await make('read', id); place(S, A, x, z, a * Math.PI / 180); A.step(0, 0); all.push(A); }
  const worn = await hats(S).catch(() => []);
  let t = 0; return { all, step(dt) { t += dt; const P = globalThis.CORNER?.H.P.pos; if (P) for (const A of all) if (Math.hypot(P.x - A.root.position.x, P.z - A.root.position.z) < 9 || A.paper.at === 'held' || A.paper.at === 'fly') A.step(dt, t); for (const A of worn) if (A.wear ? A.wear.at !== 'on' && Math.hypot(P.x - A.root.position.x, P.z - A.root.position.z) < 9 : Math.hypot(P.x - A.root.position.x, P.z - A.root.position.z) < 9) A.step(dt, t); }, worn };
}
