// gloria_front.mjs in her own two-piece (Colin's choice)
// STRONGEST at 1.4: her arm goes up and stays, he nods once (1.9). Both whole figures in one picture: he on the left in his armchair, she on the right two steps in front of him at the end of the catwalk. She never touches him
// Her weight: every step shakes the lens and the milk a little (F.steps = seconds of the shot)
export default { q: 'club=1&santa=1', sec: 2.64, pre: .5,
  async warm(F) { F.G6 = await import('/tools/trailer/gloria.js'); F.turn5 = -.68; await F.G6.stage(F, 91.8, 0, true); F.steps = [-.3, .15, .6, 1.05, 1.4]; },
  each(t, F) { const s = (a, b) => F.ease(Math.min(1, Math.max(0, (t - a) / (b - a)))); F.nick.sip = s(-.4, .2) * (1 - s(.6, 1.1)); F.nick.nod = s(1.75, 1.9) * (1 - s(1.95, 2.3)); F.face({ left: 0, right: .2, lids: .34 }); let q = 0; for (const x of F.steps) if (t >= x) q += Math.exp(-(t - x) * 11) * Math.sin((t - x) * 46); F.q5 = q; F.nick.shake = q; },
  cam(t, F) { const h = F.hand(t, .3), k = F.ease((t + .5) / 3.2), a = F.w(-1.15 - .1 * k, 1.45, 4.55 - .18 * k), l = F.w(-2.0, 1.42, .9); return { at: [a[0] + h[0], a[1] + h[1] + .008 * F.q5, a[2]], look: l, fov: 40 }; } };
