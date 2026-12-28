// CALM. Karen: "Nick! Morning!" and his face, he grumbles. 0 to 1.45 her over his shoulder, then hard cut to him, best until 3.4
export default { q: 'town=2&karen=1', sec: 3.6, pre: 0,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.rest(8000); await F.until(() => window.TOWN2?.KA); F.K = window.TOWN2.KA; F.note = [!!F.K]; },
  each(t, F) { if (!F.on) { F.on = true; F.K?.begin(); } },
  cam(t, F) { const him = F.head(.08), her = F.boneAt(F.K.p.B, .06); return t < 1.45 ? F.over(him, her, .95, .32, .02, 34) : F.over(her, him, 1.05 - (t - 1.45) * .03, -.35, -.02, 34); } };
