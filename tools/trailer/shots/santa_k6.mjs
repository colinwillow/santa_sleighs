// KAREN 6: "Oh... Oh, Nick. Look at that." The golden light of her house falls on her at .2 of the take, she looks up at it. Voice (karen_6_b.mp3) begins at 1.5 of the take, as in the guide
export default { q: 'town=2&karen=1', sec: 6.9, pre: .4,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'karen_6_b', lead: 1.5, does: [[-2, 'k_shift', .1], [3.7, 'k_shake', .1]] }); F.K.gaze = F.V(F.P.pos.x + .9, 3.6, F.P.pos.z + 5); F.K.bob = .7; },
  each(t, F) { F.say(t); const p = F.K.p.pos, k = t < .2 ? 0 : t < .5 ? (Math.floor(t * 30) % 4 < 2 ? .35 : 1) : 1; F.gold([p.x + .9, p.y + 3.4, p.z + 3.2], 9, k); },
  cam: (t, F) => F.eyes({ back: .95 + .02 * t, up: -.10, side: -.10, look: [0, -.10], fov: 40 }) };
