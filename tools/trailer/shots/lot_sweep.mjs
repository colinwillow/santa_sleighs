// THE PARKING LOT. The candy gatling goes once across a whole row, from his right to his left; seen from behind the row, so that everything it shoots off flies at us
export default { tall: { k: 1.35, aim: [-.25, -.03] }, q: 'lot=1&horde=1&arm=gatling', sec: 3.2, pre: .7,
  async warm(F) { await (await import('/tools/trailer/lot.js')).lot(F); F.crowd9([['gnome', 6, 2.2], ['present', 6.4, 1.1], ['stocking', 6.4, .1], ['gnome', 6.6, -1], ['present', 6.2, -2.1], ['wreath', 6.4, -3.2], ['gnome', 9, 1], ['stocking', 9, -1.6], ['present', 9.6, .4], ['gnome', 9.5, 3], ['wreath', 10, -.4], ['present', 10, -3]]); F.shot = F.track({ f: -1.3, r: 2.1, y: .75, lf: 4, lr: -.1, ly: 1.15, fov: 60, move: t => ({ r: 2.1 - t * .2 }) }); },
  each(t, F) { F.fire(true); F.aim(-.42 + Math.max(0, t) * .34); F.note = [F.left(), F.fell()]; },
  cam(t, F) { return F.shot(t); } };
