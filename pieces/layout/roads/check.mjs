// node pieces/layout/roads/check.mjs   every drawn plan: constant width, pieces that meet, no kerb on a road
import { readFileSync, readdirSync } from 'fs'; import { fileURLToPath } from 'url'; import { lines, stations, corners, at } from './geometry.js';
const D = fileURLToPath(new URL('../plans/', import.meta.url)); let code = 0;
for (const f of readdirSync(D).filter(f => f.endsWith('.json'))) { const plan = JSON.parse(readFileSync(D + f)), T = lines(plan), bad = [...T.bad], ends = []; let kerb = 0, wide = 0;
  for (const N of T.nodes) for (const e of corners(N)) { ends.push(e[0], e[e.length - 1]); for (const q of e) { const d = T.edge(q.x, q.z).d; kerb = Math.max(kerb, Math.abs(d)); } }
  let m = 0; for (const a of T.arms) { const q = stations(a.r, a.s0, a.s1); m += a.s1 - a.s0; q.forEach((o, i) => { for (const s of [-1, 1]) { const x = o.x + o.nx * s * a.r.half, z = o.z + o.nz * s * a.r.half; wide = Math.max(wide, Math.abs(T.edge(x, z).d)); if (i === 0 && a.j0 || i === q.length - 1 && a.j1) { const g = Math.min(...ends.map(e => Math.hypot(e.x - x, e.z - z))); if (g > 1e-6) bad.push(`open joint of ${g.toFixed(3)} m at ${(x / 48).toFixed(2)},${(z / 48).toFixed(2)}`); } } }); }
  const kinds = T.nodes.map(n => n.arms.length === 3 ? 'T' : '+'); if (T.run) for (let s = 0; s < T.run.len; s += .5) { const a = at(T.run, s), b = at(T.run, s + .5); if (Math.abs(b.y - a.y) > .075) { bad.push('run steeper than 15%'); break; } }
  console.log(f, `roads ${m | 0} m in ${T.arms.length} arms, junctions ${kinds.join('')}, kerb off by at most ${(Math.max(kerb, wide) * 1000).toFixed(3)} mm, run ${T.run.len | 0} m, ramps ${T.run.down}`, bad.length ? 'BAD: ' + [...new Set(bad)].join('; ') : 'ok'); if (bad.length || kerb > .001 || wide > .001) code = 1; }
process.exit(code);
