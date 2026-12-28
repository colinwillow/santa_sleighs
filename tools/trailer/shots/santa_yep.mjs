// CALM. HIS SECOND SOUND: "Yep." (santa_yep.mp3) at .5 of the take. The golden house behind him, he does not look at it; at 1.3 he is already turning away and gone to the left at 2.4
export default { tall: { aim: [0, 0] }, q: 'town=3&at=street&karen=0&bed=1', sec: 2.8, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.gr = await F.grunt('/images/feedback/push/trailer2/santa_yep.mp3'); const W = F.W = await F.house(5.9, -17.2, -.35); W.power(1); await F.close(2.6, -11.0, -.45); F.turn(t => [0, -.02, 0]); F.run(.6); F.c9 = null; },
  each(t, F) { F.W.step(1 / 30); F.W.warm(.6, [-2.4, 3, 4.6], 9); F.face({ left: 0, right: 0, lids: .42 }); if (t >= .5 && !F.g1) { F.g1 = true; F.gr(); } if (t > 1.3) F.go(-.45 - F.ease((t - 1.3) / .6) * 1.1, .4); },
  cam(t, F) { F.c9 ??= F.shoot(1.75, .35, -.12, 42, [.14, -.10]); return F.c9; } };
