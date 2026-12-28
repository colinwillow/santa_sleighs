// CALM. HIS FIRST SOUND, audio/sv2_ka_1.mp3, at .6 of the take: hardly opens his mouth, does not look at anybody
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 2.6, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.gr = await F.grunt('sv2_ka_1'); await F.close(3.2, -11.4, .15); F.turn(t => [t < .55 ? -.30 : t < 1.5 ? -.05 : .25, t < .6 ? .02 : -.05, 0]); F.run(.6); },
  each(t, F) { F.face({ left: t < .5 ? -.7 : t < 1.5 ? 0 : .8, right: t < .5 ? -.7 : t < 1.5 ? 0 : .8, lids: .34 }); if (t >= .6 && !F.g1) { F.g1 = true; F.gr(); F.H.life?.grumble?.(); } },
  cam(t, F) { return F.shoot(1.2 - t * .04, -.20, -.04, 34, [.02, -.05]); } };
