// KAREN 1: "Nick! Morning! Hi! Do you have a second? It's about the noise." Seen by him. One take, the voice (karen_1_b.mp3) begins at .5 of the take
export default { q: 'town=2&karen=1', sec: 5.9, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_1_b', does: [[-1, 'k_shift', .2], [0, 'k_t0', .5], [1.45, 'k_t1', .35], [2.4, 'k_t3', .9], [3.6, 'k_secret', 1]] }); Object.assign(F.K.AT, { roof: [-7, 5.5, -9], church: [-9, 4, -12], house: [-7, 2.6, -7] }); },
  each(t, F) { F.say(t); },
  cam: (t, F) => F.eyes({ back: .72, look: [.07, -.20], fov: 47 }) };
