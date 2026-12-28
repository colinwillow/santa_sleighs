// KAREN 5: "Anyway! While you're here. My Christmas lights won't turn on, and you're so good with... plugs." (plugs at 5.58) Seen by him. One take, the voice (karen_5_b.mp3) begins at .5 of the take
export default { q: 'town=2&karen=1', sec: 7.2, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_5_b', does: [[-1, 'k_shift', .3], [0, 'k_what', .2], [.9, 'k_t0', .5], [1.95, 'k_point', .2, 'house'], [3.9, 'k_t3', .8], [5.3, 'k_secret', 1.1]] }); Object.assign(F.K.AT, { roof: [-7, 5.5, -9], church: [-9, 4, -12], house: [-7, 2.6, -7] }); },
  each(t, F) { F.say(t); },
  cam: (t, F) => F.eyes({ back: .74, side: -.08, look: [.05, -.19], fov: 47 }) };
