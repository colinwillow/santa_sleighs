// INSANE, the last of it. He walks away from a Christmas ball that goes off behind him and does not look round; towards the lens
export default { q: 'santa=1', sec: 3, pre: 0.8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.MILK); for (let i = 0; i < 40 && !window.MILK.BA; i++) { F.run(.2); await F.rest(150); } F.S.calm = false; F.put(.5, -1, Math.PI); F.way = Math.PI; F.run(.8, () => F.go(F.way, .42)); F.shot = F.track({ f: 3.4, r: .5, y: .45, ly: 1.35, fov: 45, lag: .05 }); },
  each(t, F) { F.go(F.way, .42); if (t >= .2 && !F.gone) { F.gone = true; window.MILK.BA.go(F.by(-3.6, .4, .15)); } },
  cam(t, F) { return F.shot(t); } };
