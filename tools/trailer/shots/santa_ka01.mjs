// KAREN 01: "(yawn) Nick... Hi. I haven't had my coffee." The yawn is at 1.4 to 3.1 of the voice, "Nick" at 3.5. Seen by him. One take, the voice (ka2_01_a.mp3) begins at 0.2 of the take
export default { q: 'town=2&karen=1', sec: 6.0, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka2_01_a', lead: 0.2, does: [[-1, 'k_shift', .1], [1.3, 'k_secret', .2], [3.3, 'k_shift', .4]] });  F.K.bob = .5; },
  each(t, F) { F.say(t); F.K.bob = t < 3.6 ? .3 : 1.2; F.K.gaze = t > 1.5 && t < 3.3 ? F.V(F.P.pos.x + .5, 2.6, F.P.pos.z) : null; },
  cam: (t, F) => F.eyes({ back: .55, side: .05, look: [0, -.17], fov: 40 }) };
