// CALM. Half of the lights went out again. He stands before the box and scratches his head. Best .4 to 2.6
export default { tall: { aim: [-.03, 0] }, q: 'town=3&at=street&karen=0&bed=1', sec: 3.2, pre: .8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.S.calm = true; const W = F.W = await F.house(5.6, -17.4); W.power(0); const at = W.P(-5.05, 0, -.9); F.put(at.x, at.z, Math.PI / 2); F.run(.5); await F.rest(4000); F.turn(t => [t > 1.4 ? .25 : .05, -.16, -.12]); await F.scratcher(); F.scratch(0); F.run(.5); F.put(at.x, at.z, Math.PI / 2); F.run(.6); },
  each(t, F) { const W = F.W; W.power(.72 + (Math.floor(t * 21) % 7 ? 0 : .12)); W.warm(.35, [-3.7, 2.6, .6], 4); F.scratch(F.ease((t + .1) / .45) * (1 - F.ease((t - 2.4) / .5))); W.step(1 / 30); },
  cam(t, F) { /* as the box sees him */ const p = F.W.P(-3.72 + t * .02, 1.30, -.62), h = F.W.P(-5.05, 1.46, -.9); return { at: p.toArray(), look: h.toArray(), fov: 42, roll: .02 }; } };
