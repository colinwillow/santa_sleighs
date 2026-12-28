// KAREN 05, "...Is that a new truck?", from the side past his shoulder: he is dark and large in front. The take is santa_ka05 (his lens, SANTA), only seen from another place
export default { q: 'town=2&karen=1', sec: 2.2, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ him: true, line: 'ka2_05_a', lead: 0.5, does: [[-1, 'k_shift', .1], [.1, 'k_dis', .5]] });  F.K.bob = .7; },
  each(t, F) { F.say(t); F.K.gaze = t > .1 ? F.V(F.P.pos.x - 3, 1.3, F.P.pos.z + 1) : null; },
  cam(t, F) { const a = F.P.pos, k = F.K.p.pos, e = F.V().subVectors(k, a).setY(0).normalize(), h = F.hand(t, .6); return { at: [a.x - e.x * .75 - e.z * .62 + h[0], a.y + 1.72 + h[1], a.z - e.z * .75 + e.x * .62], look: [k.x + e.z * .12, k.y + 1.5, k.z - e.x * .12], fov: 38, near: .04 }; } };
