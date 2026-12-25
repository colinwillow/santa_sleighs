// Things to read: papers that lie about or hang on a wall. Near one a corner lifts; a tap on it and he holds it up (reader.js). The texts: texts.js, printed by pages.mjs.
import { TEXTS, SIZE } from './texts.js';
import { sheet } from './sheet.js';
import { reader, near, gone } from './reader.js';
import { lerp, during, smooth } from '../yard/util.js';
import { lit } from '../weapons/lit.js';
export const paper = (id, X) => (P, o = {}) => {
  const Q = sheet(P, id, X, o), u = { k: 1, up: 0 }; let A = null, first = true;
  return { acts: { read: { time: .9, move() { } } }, ready(a) { A = a; a.root.userData.small = true; a.paper = { id, X, ...Q, at: 'rest', k: 1 }; },
    step(dt, t, p, s) {
      const I = A?.paper; if (!I) return; near.add(A); const H = globalThis.CORNER?.H; if (H && first) { reader(H); first = false; } if (gone(A)) { A.root.visible = false; return; }
      // in the inventory: tapped, it stands up by itself
      if (I.at === 'rest') { const m = H?.P.pos, d = m ? Math.hypot(m.x - A.root.position.x, m.z - A.root.position.z) : 9, on = d < 2.4 && A.root.parent?.isScene !== false; u.up = lerp(u.up, on ? 1 : 0, 1 - Math.exp(-4 * dt)); const w = u.up * (.62 + .3 * Math.sin(t * 3.1) * Math.sin(t * 1.3) + .08 * Math.sin(t * 17)); Q.blend(p, s.read.k > 0 ? 1 + 2 * smooth(s.read.k) : 1 + Math.min(1, Math.max(0, w))); }
      else if (I.at === 'dead') Q.blend(p, .28); } };
};
const SETS = { title: 'Things to read', plates: 'plates.webp', items: Object.entries(TEXTS).map(([id, X]) => ({ id, name: X.name, tags: ['read', 'paper', ...(X.wall ? ['wall'] : [])], size: [SIZE[X.paper][0], X.wall ? 1.7 : .2, SIZE[X.paper][1]], read: SIZE[X.paper], build: lit(paper(id, X)) })) };
SETS.sounds = { one: { rd_grab: ['ms_rustle_1', 'ms_rustle_2', 'ms_rustle_3'], rd_open: 'st_paper', rd_throw: ['fi_cloth_1', 'fi_cloth_2'] }, loop: {} };
export default SETS;
