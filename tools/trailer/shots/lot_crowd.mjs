// THE PARKING LOT, wide and low beside his boot: they all come, spider presents in front, the nutcracker behind them, the snowman over everybody. From 1.5 on he fires into them
export default { tall: { k: 1.05, aim: [.10, -.05] }, q: 'lot=1&horde=1&arm=gatling', sec: 3.4, pre: .9,
  async warm(F) { await (await import('/tools/trailer/lot.js')).lot(F); F.crowd9([['present', 9, .2], ['present', 9.6, 2.2], ['present', 10.6, 4.2], ['gnome', 10.6, -2.4], ['gnome', 11, 1.2], ['stocking', 9.8, 3.2], ['wreath', 12.4, -1], ['gnome', 12.6, 3], ['wreath', 13, 5.4], ['stocking', 11, -3.8], ['gnome', 13.5, .4], ['nutcracker', 9, 1.6], ['snowman', 12.5, 3.4]]); F.shot = F.track({ f: -2.1, r: 2.3, y: .5, lf: 5, lr: .9, ly: 1.7, fov: 60, move: t => ({ r: 2.3 - t * .2, f: -2.1 + t * .12 }) }); },
  each(t, F) { F.fire(t > 1.3); if (t > 1.3) F.aim(.28 * Math.sin((t - 1.3) * 3)); F.note = [F.left(), F.fell()]; },
  cam(t, F) { return F.shot(t); },
  // upright: more from below and nearer, they stand over us
  up(t, F) { F.up9 ??= F.track({ f: -1.5, r: 1.35, y: .32, lf: 5, lr: .35, ly: 1.75, fov: 60, move: t => ({ r: 1.35 - t * .12, f: -1.5 + t * .15 }) }); return F.up9(t); } };
