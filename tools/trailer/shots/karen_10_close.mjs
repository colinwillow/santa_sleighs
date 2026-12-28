// KAREN 10, "It's one plug, Nick.", CLOSER STILL: glasses and mouth fill the picture. The take is santa_ka10 (his lens, SANTA), only seen from another place
export default { q: 'town=2&karen=1', sec: 2.5, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_10_a', lead: 0.4, does: [[-1, 'k_shift', .4], [.15, 'k_t2', .7], [1.3, 'k_shake', .3]] });   },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .55, side: -.02, look: [0, -.05], fov: 20 - t * .8 }) };
