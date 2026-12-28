// INSANE. Snow cannon: gnomes freeze white and burst, he shoots right to left
export default { q: 'horde=1&arm=snowblower', sec: 3.6, pre: 0.8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.ARM && window.HORDE); F.S.calm = false; F.run(4); F.shot = F.track({ f: 3.2, r: -2, y: .6, ly: 1.2, lf: .6, fov: 62 }); },
  each(t, F) { if (t >= 0 && !F.held) F.key('KeyF', F.held = true); if (t > 3.2 && F.held === true) { F.key('KeyF', false); F.held = 1; } },
  cam(t, F) { return F.shot(t); } };
