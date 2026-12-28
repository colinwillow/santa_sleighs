// The truck chase as one plays it: node tools/trailer/film.mjs chase_play size=780x1688 (upright) or size=1688x780 (sideways)
// He lets go for a breath when a nutcracker has gone up
export default { q: 'chase=1', sec: 20, pre: .3,
  async warm(F) { const C = window.CHASE; C.hands.from = 19; C.hands.x = 0; C.hands.fire = false; F.rest1 = -9; },
  each(t, F) { const C = window.CHASE, h = C.hands; if (t > 1.2) h.from = 26; for (const g of C.G) if (g.K.id === 'nutcracker' && g.burst && !g.told) { g.told = true; F.rest1 = t; console.log('burst at', t); } else if (!g.burst) g.told = false; h.fire = t > .8 && t - F.rest1 > 1.5; h.lean = Math.sin(t * .8) * .5; } };
