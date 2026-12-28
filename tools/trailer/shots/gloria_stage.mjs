// calm in front, big behind. STRONGEST at 1.6: both her arms go up on the last beat, he nods once, very small (1.9). Before that he drinks (0 to 1)
// Gloria's stage number in the sequin showgirl suit (gloria_show.webp), seen past Nick's shoulder from his armchair at the catwalk. She never touches him
export default { q: 'club=1&santa=1', sec: 2.64, pre: .5,
  async warm(F) { F.G6 = await import('/tools/trailer/gloria.js'); await F.G6.stage(F, 91.8); },
  each(t, F) { const s = (a, b) => F.ease(Math.min(1, Math.max(0, (t - a) / (b - a)))); F.nick.sip = s(-.4, .2) * (1 - s(.7, 1.2)); F.nick.nod = s(1.75, 1.9) * (1 - s(1.95, 2.3)); F.face({ left: 0, right: .15, lids: .34 }); },
  cam(t, F) { const h = F.hand(t, .4), k = F.ease((t + .5) / 3.2), a = F.w(-4.30 + .15 * k, 1.60, 2.25 - .06 * k), l = F.w(-1.66, 1.70, .90); return { at: a.map((v, i) => v + h[i]), look: l, fov: 46 }; } };
