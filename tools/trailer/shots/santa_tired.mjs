// CALM. HIS face to "Did you sleep? I did not sleep." (ka2_02_a, 2.0 s, from .4): he has clearly not slept. Lids nearly shut, one slow blink at 1.1, one eye comes back later than the other
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 3, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.close(3.2, -11.4, .15); F.turn(t => [.05, -.05, .05]); F.run(.6); },
  each(t, F) { const b = t < .9 ? .50 : t < 1.5 ? .98 : t < 2.0 ? .62 : .46; F.face({ left: .02, right: .02, lids: b }); },
  cam(t, F) { return F.shoot(1.15 - t * .03, .12, .0, 34, [.02, -.05]); } };
