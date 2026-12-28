// INSANE. Boxing gloves on springs, he strikes right to left, best from 1.0 on
export default { q: 'army=1&n=80&arm=gloves', sec: 2.2, pre: 0.8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.ARM && window.ARMY); F.S.calm = false; F.put(-2, -9, Math.PI / 2); F.run(5); F.nofan(); F.put(F.P.pos.x, F.P.pos.z, F.crowd()); F.run(.3); F.shot = F.track({ f: 2.4, r: 1.5, y: .4, ly: 1.1, lf: .5, fov: 62 }); },
  each(t, F) { const up = t > 0 && t % .34 < .12; if (up !== F.held) F.key('KeyF', F.held = up);  },
  cam(t, F) { return F.shot(t); } };
