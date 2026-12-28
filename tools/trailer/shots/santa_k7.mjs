// KAREN 7: "...Well. That's not going to pass inspection." After the bang: soot, two wiped circles, smoking curlers, mug in hand. Voice (karen_7_a.mp3) begins at .7 of the take
export default { q: 'town=2&karen=1', sec: 4.8, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_7_a', lead: 0.7, does: [[-2, 'k_shift', 0], [1.2, 'k_shake', .1], [2.4, 'k_shift', .3]] }); F.smo = await F.soot(); F.K.bob = .5; F.run(1.5, () => F.smo(1 / 30)); },
  each(t, F) { F.say(t); F.smo(1 / 30); const p = F.K.p.pos; F.gold([p.x + .5, p.y + 1.7, p.z + 1.6], 3.2, .55 + .06 * Math.sin(t * 13)); },
  cam: (t, F) => F.eyes({ back: -.75, look: [0, -.05], fov: 19 }) };
