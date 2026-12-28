// THE LIST (street.html?list=1), played by a hand that can do it, with the game's own lens: the first ten seconds of a street. Up right: size=540x960
export default { tall: { aim: [0, 0] }, q: 'list=1&fps=0&hud=1&seed=7&level=1', sec: 10, pre: .3,
  async warm(F) { F.run(.6); F.C = window.LISTRUN; F.play = (await import('/tools/trailer/list_hand.mjs')).hand; },
  each(t, F) { F.play(F.C, F.m ??= {}, t); F.note = F.C.houses.map(o => o.done); } };
