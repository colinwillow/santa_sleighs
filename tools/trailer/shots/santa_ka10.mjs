// KAREN 10: "It's one plug, Nick." Seen by him. One take, the voice (ka2_10_a.mp3) begins at 0.4 of the take
export default { q: 'town=2&karen=1', sec: 2.5, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_10_a', lead: 0.4, does: [[-1, 'k_shift', .4], [.15, 'k_t2', .7], [1.3, 'k_shake', .3]] });   },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .20, side: .02, look: [0, -.12], fov: 34 }) };
