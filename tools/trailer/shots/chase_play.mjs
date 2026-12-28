// The truck chase as one plays it: node tools/trailer/film.mjs chase_play size=780x1688 (upright) or size=1688x780 (sideways)
export default { q: 'chase=1', sec: 20, pre: .3,
  async warm(F) { const C = window.CHASE; C.hands.from = 19; C.hands.x = 0; C.hands.fire = false; },
  each(t, F) { const h = window.CHASE.hands; if (t > 1.2) h.from = 26; h.fire = t > .8 && !(t > 11.6 && t < 13); h.lean = Math.sin(t * .8) * .5; } };
