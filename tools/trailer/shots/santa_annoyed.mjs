// CALM. After "It is one plug, Nick": his annoyed face, long. Behind him a gnome creeps by, left to right, stops at 1.5, finger on its lips, goes on at 2.3. He looks round at 2.8, too late
export default { tall: { aim: [0, -.03] }, q: 'town=3&at=street&karen=0&bed=1', sec: 4.2, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.close(3.2, -10.6, 0); F.gn = await F.gnome(1.15); F.turn(t => [t < .5 ? -.2 : t < 2.9 ? .05 : .55, .02, 0]); F.run(.6); },
  each(t, F) { F.face(t < 2.8 ? { left: t < .6 ? -.8 : 0, right: t < .6 ? -.8 : 0, lids: .36 } : { left: .9, right: .9, lids: .2 }); const x = t < 1.5 ? -1.95 + t * .62 : t < 2.3 ? -1.02 : -1.02 + (t - 2.3) * 2.6, w = t < 1.5 || t > 2.3; F.gn.at(F.P.pos.x + x, F.P.pos.z - 1.1, w ? Math.PI / 2 : 0, 1 / 30, w ? 'walk' : 'stand', w ? null : 'hush'); },
  cam(t, F) { return F.shoot(1.75 - t * .03, .22, -.10, 38, [-.10, -.12]); } };
