// KAREN 06: "Linda's husband just does things. She doesn't even ask." The second sentence begins at 2.2 of the voice. Seen by him. One take, the voice (ka2_06_a.mp3) begins at 0.4 of the take
export default { q: 'town=2&karen=1', sec: 4.8, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_06_a', lead: 0.4, does: [[-1, 'k_shift', .3], [0, 'k_secret', .8], [2.15, 'k_shake', .6]] });   },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .70, side: .12, look: [.03, -.17], fov: 42 }) };
