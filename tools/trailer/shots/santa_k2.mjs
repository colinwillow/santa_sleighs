// KAREN 2: "Linda heard something on her roof. Something BIG. And I said, Linda... raccoons." (raccoons at 5.68 of the voice) Seen by him. One take, the voice (karen_2_a.mp3) begins at .5 of the take
export default { q: 'town=2&karen=1', sec: 7.8, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_2_a', does: [[-1, 'k_shift', .3], [0, 'k_secret', .9], [1.5, 'k_point', .2, 'roof'], [3.0, 'k_ang', .6], [3.9, 'k_t2', .4], [5.55, 'k_what', .5]] }); Object.assign(F.K.AT, { roof: [-7, 5.5, -9], church: [-9, 4, -12], house: [-7, 2.6, -7] }); },
  each(t, F) { F.say(t); },
  cam: (t, F) => F.eyes({ back: .78, side: .12, look: [.05, -.17], fov: 45 }) };
