// KAREN under "You could hear a pin drop.", a placeholder until Colin has heard the line in place: her lips stay still (no new mouth is made before he says yes). She does not point at anything; she has her mug up at her chin, content, and listens to how quiet it is
export default { q: 'town=2&karen=1', sec: 3.4, pre: .8, early: .4, move: [.05, 0, .05],
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.TOWN2?.KA); { const p = F.P.pos; window.TOWN2.KA.AT.sip = [p.x - .06, p.y + 1.52, p.z - 1.45]; } F.say = await F.karen({ line: 'ka2_03_b', lead: .4, does: [[-2, 'k_shift', .1, 'sip']] }); const h = F.K.p.pos; Object.assign(F.K.AT, { sip: [h.x - .06, h.y + 1.52, h.z + .30] }); },
  each(t, F) { F.say(t); F.K.mouth = 0; F.K.job[4] = 0; F.K.bob = 1.2; F.K.gaze = F.V(F.P.pos.x + (t < 1.1 ? .5 : -.45), t < 1.1 ? 2.5 : 1.9, F.P.pos.z); },
  cam: (t, F) => F.eyes({ back: .35, side: .04, look: [0, -.06], fov: 34 }) };
