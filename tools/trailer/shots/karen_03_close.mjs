// KAREN 03, "Somebody stepped on my hedge.", CLOSE: only glasses, curlers, mouth. The take is santa_ka03 (his lens, SANTA), only seen from another place
export default { q: 'town=2&karen=1', sec: 3.0, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_03_b', lead: 0.4, does: [[-1, 'k_dis', .3], [.15, 'k_point', .3, 'hedge'], [1.6, 'k_what', .4]] }); { const p = F.P.pos; Object.assign(F.K.AT, { hedge: [p.x - 3.6, .4, p.z + .6], bins: [p.x - 3.2, .8, p.z + .2] }); }  },
  each(t, F) { F.say(t);  },
  cam: (t, F) => F.eyes({ back: .55, side: .03, look: [0, -.03], fov: 25 }) };
