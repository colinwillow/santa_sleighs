// The snow family that had had enough (yard/snow_fedup), once their street is lit again: the child is delighted and waves, father and mother have only turned their heads. They would never admit it.
import { one } from '../yard/snowfolk.js';
const WHO = [['dad', -.55, 0, .16, 'fedup'], ['mum', .32, -.05, -.12, 'fedup'], ['kid', .02, .52, .05, 'merry']], ease = k => k * k * (3 - 2 * k);
export function snowEased(P) {
  WHO.forEach(([w, x, z, y, mood], i) => one(P, w, x, z, y, mood, w + '_', 5 + i * 3));
  return { acts: { look: { time: 2.6, move(k, p) { WHO.forEach(([w], i) => { p[w + '_head'].rotation.y = 1.05 * ease(Math.max(0, Math.min(1, k * 2 - [.55, 1, 0][i]))); }); } } }, step(dt, t, p) { const a = p.kid_armR; if (a) a.rotation.z = Math.sin(t * 7) * .3; p.kid_body.position.y = Math.max(0, Math.sin(t * 5.2)) * .035; } };
}
