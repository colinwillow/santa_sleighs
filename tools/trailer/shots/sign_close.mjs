// THE END, 2: closer and steeper. All of it lit, long enough to read; the F stutters and pops (2.0) and stays dark; half a second nothing; then the lowest board tears its strap (2.77), drops on one side (hits at 2.87) and hangs
export default { tall: { k: 1.65, aim: [.10, -.03] }, q: 'title=1&loose=1', sec: 6.5, pre: 1.2,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); const m = await import('/tools/trailer/signs.js'); F.run(2); F.G = await m.signs(F); F.G.all(1); F.G.night(.8); F.H.B.root.visible = false; F.run(.5); },
  each(t, F) { const G = F.G, f = Math.round(t * 30), x = t - 2, y = t - 2.74, D = .125;
    G.all(1); G.dead(x < -.8 ? 1 : x < 0 ? [1, .3, .9, .15, 1, .5, 1.1, .2][Math.floor((x + .8) * 17) % 8] : x < .05 ? 1.3 : 0);
    if (f === 60) G.spark(G.f, 30, [0, .2, .9]); if (f === 63) G.spark(G.f, 16, [.2, -.3, .6]); if (f === 83) { G.spark(G.P(1.54, 4.45, .3), 14, [.4, .3, .6], 2.4); G.drop(); } G.fly(1 / 30); if (f > 83) G.fall(1 / 30);
    G.hang(y < 0 ? 0 : y < .13 ? D * 1.25 * (y / .13) ** 2 : D + .25 * D * Math.exp(-5 * (y - .13)) * Math.cos((y - .13) * 15)); },
  cam(t, F) { return { at: [2.35 - t * .04, 1.9, -4.6 - t * .03], look: [-.45, 5.0, -8.6], fov: 56, roll: .10 }; } };
