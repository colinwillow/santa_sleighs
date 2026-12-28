// KAREN 04: "You said you'd look at the gutters." Seen by him. One take, the voice (ka2_04_a.mp3) begins at 0.4 of the take
export default { q: 'town=2&karen=1', sec: 3.2, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_04_a', lead: 0.4, does: [[-1, 'k_shift', .4], [.2, 'k_ang', .5], [1.5, 'k_t2', .5]] });   },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .35, side: -.05, look: [0, -.13], fov: 36 }) };
