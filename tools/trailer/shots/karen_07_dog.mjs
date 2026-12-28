// KAREN 07, "Oh! And the recycling.", THE DOG in the middle, she talks above it. The take is santa_ka07 (his lens, SANTA), only seen from another place
export default { q: 'town=2&karen=1', sec: 2.5, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_07_a', lead: 0.3, does: [[-1, 'k_shift', .1], [.1, 'k_what', .5], [.8, 'k_point', .3, 'bins']] }); { const p = F.P.pos; Object.assign(F.K.AT, { hedge: [p.x - 3.6, .4, p.z + .6], bins: [p.x - 3.2, .8, p.z + .2] }); }  },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .75, up: -.16, side: .02, look: [-.05, -.29], fov: 37 }) };
