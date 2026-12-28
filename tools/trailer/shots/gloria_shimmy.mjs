// calm. She moves to the right of the picture and stays. STRONGEST: every beat, her shoulders change over; his face does not. Beats at .67, 1.53, 2.43
// Gloria's number for him: armchair, milk, stone face, her tinsel boa; Noel files her nails at the bar, Holly counts along, the elves in the booth
export default { q: 'club=1&santa=1', sec: 3, pre: .4,
  async warm(F) { const G = F.G5 = await import('/tools/trailer/gloria.js'); await G.number(F, .55); },
  each(t, F) { F.G5.count(F, t); },
  cam(t, F) { const j = F.hand(t, .5), k = F.ease((t + .4) / 3.4), a = F.w(-.78 + .06 * k, 1.78, -2.92 + .10 * k), l = F.w(.52, 1.42, -1.02); return { at: a.map((v, i) => v + j[i]), look: l, fov: 37 - 2 * k }; } };
