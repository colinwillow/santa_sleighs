// KAREN 07: "Oh! And the recycling." Seen by him. One take, the voice (ka2_07_a.mp3) begins at 0.3 of the take
export default { q: 'town=2&karen=1', sec: 2.5, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_07_a', lead: 0.3, does: [[-1, 'k_shift', .1], [.1, 'k_what', .5], [.8, 'k_point', .3, 'bins']] }); { const p = F.P.pos; Object.assign(F.K.AT, { hedge: [p.x - 3.6, .4, p.z + .6], bins: [p.x - 3.2, .8, p.z + .2] }); }  },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .90, side: .08, look: [.05, -.17], fov: 46 }) };
