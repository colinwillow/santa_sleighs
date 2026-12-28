// THE PARKING LOT. Boxing gloves, one of them on every beat while he runs, the lens runs along
export default { tall: { aim: [0, -.03] }, q: 'lot=1&horde=1&arm=gloves', sec: 3.2, pre: .5,
  async warm(F) { F.put(-.5, 25, Math.PI); await (await import('/tools/trailer/lot.js')).lot(F); F.n9 = 0; F.shot = F.track({ f: 1.5, r: 2.9, y: .65, lf: .9, ly: 1.15, fov: 58, lag: .06 }); F.crowd9([['gnome', 9, -4.6, { wait: 1 }], ['stocking', 11, -5, { wait: 1 }], ['stocking', 14, -4.6, { wait: 1 }]]); },
  each(t, F) { F.go(F.a0, .8); const G = ['gnome', 'present', 'stocking', 'gnome', 'wreath', 'present', 'gnome'], v = 2.4; while (F.n9 < G.length && t > (F.n9 + 1) * F.beat - .75) { const p = F.by(3.6 + 0 * v, F.n9 % 2 ? .35 : -.35, 0), o = F.o9, s = Math.sin(F.a0), c = Math.cos(F.a0), x = p.x - o.x, z = p.z - o.z; F.come(G[F.n9], x * s + z * c, -x * c + z * s); F.n9++; } F.press(t, [1, 2, 3, 4, 5, 6, 7].map(k => k * F.beat - .12)); F.note = [F.left(), F.fell()]; },
  cam(t, F) { return F.shot(t); },
  up(t, F) { F.up9 ??= F.track({ f: 1.5, r: 2.0, y: .38, lf: 1.35, ly: 1.35, fov: 82, lag: .06 }); return F.up9(t); } };
