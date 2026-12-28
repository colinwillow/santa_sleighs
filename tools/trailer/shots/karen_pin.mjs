// KAREN, "You could hear a pin drop." Seen by him: calm, sure of herself, her eyes on him, the mug low before her chest. The voice (ka3_quiet_pin.mp3) begins at .4 of the take. Then the giant's foot
export default { tall: { aim: [-.10, -.03] }, q: 'town=2&karen=1', sec: 3.4, pre: 1.6, move: [.05, 0, .06],
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.say = await F.karen({ line: 'ka3_quiet_pin', lead: .4, does: [[-2, 'k_dis', .3]] }); },
  each(t, F) { F.say(t); F.K.bob = 1.1; if (t > 2.35) F.K.gaze = F.V(F.P.pos.x + .5, 2.5, F.P.pos.z); },
  cam: (t, F) => F.eyes({ back: .45, side: .04, look: [.09, -.10], fov: 38 }) };
