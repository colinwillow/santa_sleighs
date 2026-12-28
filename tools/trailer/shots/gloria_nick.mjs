// calm. His face while she dances: nothing. A strand of tinsel on his shoulder; her shadow goes over him once (.35 to 1.0); he nods, very small, at .75
export default { q: 'club=1&santa=1', sec: 1.36, pre: .5,
  async warm(F) { F.G6 = await import('/tools/trailer/gloria.js'); await F.G6.stage(F, 88.4); await F.G6.strand(F); },
  each(t, F) { const s = (a, b) => F.ease(Math.min(1, Math.max(0, (t - a) / (b - a)))); F.nick.look = .10; F.nick.nod = s(.6, .75) * (1 - s(.8, 1.1)); F.face({ left: 0, right: .25, lids: .36 }); F.dim(1 - .55 * s(.3, .5) * (1 - s(.8, 1.05))); },
  cam(t, F) { const h = F.hand(t, .3), k = F.ease((t + .5) / 2), a = F.w(-1.55 - .06 * k, 1.42, 1.75), p = F.h0 ??= F.head(.02).toArray(); return { at: a.map((v, i) => v + h[i]), look: [p[0], p[1] - .06, p[2]], fov: 30 }; } };
