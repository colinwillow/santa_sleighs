// CALM. HIS face to "Did you sleep? I did not sleep." (the take is santa_tired, SANTA): under heavy lids his eyes, then his head go slowly down to the side to her dog, stay there, and come back to her. The lens drifts
export default { tall: { aim: [0, .03] }, q: 'town=3&at=street&karen=0&bed=1', sec: 3, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.close(3.2, -11.4, .15); F.turn(t => { const k = F.ease(Math.min(1, Math.max(0, (t - .15) / .9))) * (1 - F.ease(Math.min(1, Math.max(0, (t - 2.1) / .7)))); return [.05 + .30 * k, -.05 - .16 * k, .05 - .05 * k]; }); F.run(.6); },
  each(t, F) { const k = F.ease(Math.min(1, Math.max(0, (t + .1) / .5))) * (1 - F.ease(Math.min(1, Math.max(0, (t - 1.9) / .5)))), b = t > 1.25 && t < 1.42 ? .98 : .46; F.face({ left: .02 + .75 * k, right: .02 + .75 * k, lids: b }); },
  cam(t, F) { return F.shoot(1.15 - t * .03, .12 - t * .05, .0, 34, [.02, -.05]); } };
