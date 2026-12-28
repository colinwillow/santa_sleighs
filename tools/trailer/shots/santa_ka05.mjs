// KAREN 05: "...Is that a new truck?" She looks past him, she has forgotten the gutters. Seen by him. One take, the voice (ka2_05_a.mp3) begins at 0.5 of the take
export default { q: 'town=2&karen=1', sec: 2.2, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_05_a', lead: 0.5, does: [[-1, 'k_shift', .1], [.1, 'k_dis', .5]] });  F.K.bob = .7; },
  each(t, F) { F.say(t); F.K.gaze = t > .1 ? F.V(F.P.pos.x - 3, 1.3, F.P.pos.z + 1) : null; },
  cam: (t, F) => F.eyes({ back: .60, side: .15, look: [0, -.17], fov: 40 }) };
