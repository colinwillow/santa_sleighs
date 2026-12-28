// THE PARKING LOT. Both pistols: they come from two sides, he turns from one to the other, his bored face between the two guns
export default { q: 'lot=1&horde=1&arm=pistol', sec: 3.2, pre: .5,
  async warm(F) { await (await import('/tools/trailer/lot.js')).lot(F); F.crowd9([['gnome', 1.5, -4.6], ['present', 1.0, -6], ['stocking', 2.2, -7.6], ['gnome', .6, -8.6], ['gnome', 1.5, 5], ['present', 1.0, 6.4], ['wreath', 2.2, 7.6], ['stocking', .6, 9]]); F.shot = F.track({ f: 2.9, r: .35, y: .75, lf: 0, lr: 0, ly: 1.3, fov: 62, move: t => ({ r: .35 - t * .2 }) }); },
  each(t, F) { const k = Math.floor(Math.max(0, t) / (F.beat * 2)); F.y9 ??= 0; F.y9 += ((k % 2 ? -1.05 : 1.05) - F.y9) * .45; F.aim(F.y9); F.fire(true); F.note = [F.left(), F.fell()]; },
  cam(t, F) { return F.shot(t); } };
