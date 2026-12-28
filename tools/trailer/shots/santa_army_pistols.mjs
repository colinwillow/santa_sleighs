// INSANE. Both pistols in the air, over the toy army, he rises straight up, best from 1.0 on
export default { q: 'army=1&n=80&arm=pistol', sec: 1.9, pre: 0.8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.ARM && window.ARMY); F.S.calm = false; F.put(-2, -9, Math.PI / 2); F.run(5); F.nofan(); F.put(F.P.pos.x, F.P.pos.z, F.crowd()); F.run(.3); F.shot = F.track({ f: 2.6, r: -1.6, y: .5, ly: 1.6, fov: 58, lag: .05 }); },
  each(t, F) { if (F.jumped === undefined && t >= 0) { F.jumped = 1; F.do('jump'); F.key('KeyF', true); } if (F.jumped === 1 && t > .4) { F.jumped = 2; F.do('jump'); } },
  cam(t, F) { return F.shot(t); } };
