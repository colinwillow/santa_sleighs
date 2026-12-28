// THE REINDEER RIDE, 2: riding along close before the truck. Two holes in the road: his head swings over the windscreen, all four legs go left, then right, the bells ring. Santa behind the wheel sees nothing unusual in it
export default { q: 'country=1&cars=1&car=truck&deer=1', sec: 5, pre: .6, mute: /^mu_/,
  async warm(F) { const D = F.D = (await import('/tools/trailer/deerdrive.js')).deerdrive(F); F.J = D.J; D.v = 9; await D.sit(1490, -.4); D.ride(3); F.hit = [[.55, 1, .8], [1.9, .7, -.7], [3.1, 1.25, .9], [3.35, .8, -.6]]; F.note = [D.s0, D.state, F.J.v]; },
  each(t, F) { F.D.steer(); while (F.hit.length && t >= F.hit[0][0]) { const [, h, s] = F.hit.shift(); F.D.bump(h, s); } },
  cam(t, F) { const h = F.hand(t, 3), k = t / 5; const at = F.D.on(2.7 - k * 1.5, 2.65 + k * .1, 6.4 - k * .5), look = F.D.on(.3, 2.62, .75); return { at: at.map((v, i) => v + h[i]), look, fov: F.mix(40, 36, k), roll: .02, far: 900 }; } };
