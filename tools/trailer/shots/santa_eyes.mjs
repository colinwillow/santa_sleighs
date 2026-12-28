// CALM. Over the burning walk, "Nick?... The gutters!" (ka2_12_a, 3.5 s; gutters at 2.3): only his eyes. At 1.0 they go to the voice, at 2.6 they roll up and shut, he walks on. Fire light on him
export default { tall: { k: 1.9, aim: [-.12, 0] }, q: 'town=3&at=street&karen=0&bed=1', sec: 4.7, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.close(4.2, -11.2, -1.32); F.turn(t => [0, 0, 0]); F.run(.6, () => F.go(-1.32, .3)); },
  each(t, F) { F.go(-1.32, .3); const p = F.P.pos; F.gold([p.x + 2.0, p.y + 2.6, p.z - .6], 5, .75 + .25 * Math.sin(t * 17) * Math.sin(t * 7)); const e = t < 1.0 ? 0 : t < 2.6 ? .95 : 0; F.face({ left: e, right: e, lids: t < 1 ? .45 : t < 2.6 ? .25 : t < 3.3 ? .98 : .5 }); },
  cam(t, F) { return F.shoot(1.6, .12, .05, 16, [0, .015]); } };
