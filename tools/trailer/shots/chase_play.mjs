// The truck chase as one plays it, upright: node tools/trailer/film.mjs chase_play size=780x1688
export default { q: 'chase=1', sec: 20, pre: .6,
  async warm(F) { const C = window.CHASE; C.hands.from = 24; C.hands.x = 0; C.hands.fire = false; },
  each(t, F) { const h = window.CHASE.hands, heat = window.CHASE.W.heat; if (t > 1.2) h.from = 30; h.fire = t > .9 && !(t > 6.4 && t < 7.4); h.lean = Math.sin(t * .8) * .5; } };
