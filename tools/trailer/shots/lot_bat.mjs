// THE PARKING LOT. The home run: both hands, a full swing with the baseball bat, a gnome goes off like a ball and takes the ones behind him along
export default { tall: { k: 1.35, aim: [.30, -.05] }, q: 'lot=1&horde=1&arm=bat', sec: 2.4, pre: .9,
  async warm(F) { await (await import('/tools/trailer/lot.js')).lot(F); F.crowd9([['gnome', 5.8, -.1], ['gnome', 10.2, .5], ['stocking', 11, -.7], ['gnome', 11.6, 1.6], ['present', 12.6, .2], ['gnome', 13, -1.8]]); F.shot = F.track({ f: 2.9, r: -3.4, y: .8, lf: 1.9, lr: .1, ly: 1.3, fov: 62, move: t => ({ r: -3.4 + t * .15 }) }); },
  each(t, F) { F.press(t, [-.55], F.HOLD ?? 1.0); F.aim(0); F.note = [F.left(), F.fell()]; },
  cam(t, F) { return F.shot(t); } };
