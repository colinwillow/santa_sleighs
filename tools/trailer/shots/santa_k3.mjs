// KAREN 3: "And now there's a hole in the church. A HOLE, Nick. In the CHURCH. Kids." (HOLE at 3.66, CHURCH 5.48, Kids 7.18) Seen by him. One take, the voice (karen_3_b.mp3) begins at .5 of the take
export default { q: 'town=2&karen=1', sec: 8.8, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_3_b', does: [[-1, 'k_shift', .3], [0, 'k_t1', .4], [1.9, 'k_point', .2, 'church'], [3.4, 'k_ang', 1.05], [5.0, 'k_arg', .8], [6.9, 'k_dis', .2]] }); Object.assign(F.K.AT, { roof: [-7, 5.5, -9], church: [-9, 4, -12], house: [-7, 2.6, -7] }); },
  each(t, F) { F.say(t); },
  cam: (t, F) => F.eyes({ back: .78, side: -.12, look: [0, -.17], fov: 45 }) };
