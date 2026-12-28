// THE PARKING LOT. Both pistols: they come from two sides, he turns round between the shots
export default { q: 'lot=1&horde=1&arm=pistol', sec: 3.2, pre: .5,
  async warm(F) { await (await import('/tools/trailer/lot.js')).lot(F); F.crowd9([['gnome', 5, .3], ['present', 6, -.9], ['stocking', 8, .1], ['gnome', 9, -1.2], ['gnome', -5, .1], ['present', -6, -.9], ['wreath', -7.4, .2], ['stocking', -9, -1]]); F.shot = F.track({ f: .2, r: 2.9, y: .45, lf: 0, ly: 1.2, fov: 62, move: t => ({ r: 2.9 - t * .15, f: -.4 + t * .28 }) }); },
  each(t, F) { const k = Math.floor(Math.max(0, t) / (F.beat * 2)); F.y9 ??= 0; F.y9 += ((k % 2 ? -Math.PI : 0) - F.y9) * .45; F.aim(F.y9); F.fire(true); F.note = [F.left(), F.fell()]; },
  cam(t, F) { return F.shot(t); } };
