// INSANE. The burning eggnog: a bottle with a lit rag, it bursts on the gnome and burns. He throws left to right
export default { q: 'throw=nog&hunt=gnome&santa=1', sec: 2.6, pre: .8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.MILK?.NG); MILK.choose('milk'); F.S.calm = false; F.put(0, -9, Math.PI); F.run(1); },
  each(t, F) { if (t >= .1 && !F.on) { F.on = true; MILK.want({ a: 0, d: 4.5, k: .3, loft: 1 }); } },
  cam(t, F) { const h = F.hand(t, 1.5); return { at: [2.7 + h[0], .75 + h[1], -8.2], look: [-.3, 1.15, -11], fov: 52 }; } };
