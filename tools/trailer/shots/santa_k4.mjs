// KAREN 4: "I'm not saying it's you. Nobody's saying it's you. ... Linda's saying it's you." (the pause is 3.3 to 4.8 of the voice) Seen by him. One take, the voice (karen_4_a.mp3) begins at .5 of the take
export default { q: 'town=2&karen=1', sec: 7.1, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_4_a', does: [[-1, 'k_shift', .3], [0, 'k_shake', .4], [1.8, 'k_t2', .3], [3.3, 'k_shift', .5], [4.6, 'k_secret', 1.15]] }); Object.assign(F.K.AT, { roof: [-7, 5.5, -9], church: [-9, 4, -12], house: [-7, 2.6, -7] }); },
  each(t, F) { F.say(t); },
  cam: (t, F) => F.eyes({ back: .88, side: .06, look: [0, -.12], fov: 44 }) };
