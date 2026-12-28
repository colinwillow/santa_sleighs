// CALM. The song stops: he stands alone before the glowing house, the bag over his shoulder ("Are you almost done?" from off). Same yard and house as santa_yep and walk_boom, which follow. The lens creeps in
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 3.2, pre: .4, seed: 3,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.S.calm = true; const W = F.W = await F.house(7.9, -17.2, -.55); W.power(1); F.put(8.5, -11.5, -1.32); F.run(.5); await F.rest(4000); { const K = window.SACK || F.S.sack; K.fill = 1; K.hold(); } F.run(1); F.put(8.5, -11.5, -1.32); F.face({ left: .05, right: .15, lids: .28 }); F.turn(t => [0, -.04, 0]); F.run(.6); },
  each(t, F) { F.W.step(1 / 30); F.W.warm(.55, [-1, 3, 5], 9); },
  cam(t, F) { const p = F.P.pos, d = 7.2 - .22 * t, s = Math.sin(-1.0), c = Math.cos(-1.0), h = F.hand(t, 1); return { at: [p.x + s * d + h[0], p.y + .9 + h[1], p.z + c * d], look: [p.x + .6, p.y + 2.1, p.z - .8], fov: 44 }; } };
