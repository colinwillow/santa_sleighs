// INSANE. Shotgun into the toy army from behind his shoulder, the hat flies, left to right
export default { q: 'army=1&n=80&arm=shotgun', sec: 1.8, pre: 0.8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.ARM && window.ARMY); F.S.calm = false; F.put(-2, -9, Math.PI / 2); F.run(5); F.nofan(); F.put(F.P.pos.x, F.P.pos.z, F.crowd()); F.run(.3); F.shot = F.track({ f: -1.7, r: -1.3, y: 1.75, lf: 4, ly: .5, fov: 58 }); },
  each(t, F) { const up = t > .15 && t % .6 < .35; if (up !== F.held) F.key('KeyF', F.held = up);  },
  cam(t, F) { return F.shot(t); } };
