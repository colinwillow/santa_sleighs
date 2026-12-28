// KAREN 09: "And you never did my lights." Seen by him. One take, the voice (ka2_09_a.mp3) begins at 0.4 of the take
export default { tall: { aim: [.02, .02] }, q: 'town=2&karen=1', sec: 2.8, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_09_a', lead: 0.4, does: [[-1, 'k_dis', .3], [.1, 'k_ang', .6], [1.2, 'k_what', .5]] });   },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .60, side: -.10, look: [0, -.17], fov: 42 }) };
