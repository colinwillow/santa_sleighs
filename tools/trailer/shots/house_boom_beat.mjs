// THE END, one unbroken take on the marks of the guide: second 0 here = 62.967 of the song. Quiet, he walks; bulbs and windows left to right, porch, chimney, then the whole house. Karen comes at 9.1. Same place and lens as house_boom
export default { q: 'boomhouse=1&sack=1', sec: 9.4, pre: 1, seed: 3,
  async warm(F) { F.put(-.3, -11.4, 0); F.run(.6); await F.rest(3000); F.run(.6);
    const m = s => s - 62.967, n = BOOM.plan.windows.length; F.list = [[m(64.59), () => BOOM.window(0)], [m(64.8), () => BOOM.window(1)], [m(65.02), () => { for (let i = 2; i < n; i++) BOOM.window(i); }], [m(65.88), () => BOOM.go('porch')], [m(66.73), () => BOOM.go('chimney')], [m(68.87), () => BOOM.go('boom')], [m(68.89), () => BOOM.go('roof')]]; F.note = [n, F.P.pos.toArray()]; },
  each(t, F) { F.go(0, .32); while (F.list.length && t >= F.list[0][0] - .001) F.list.shift()[1](); },
  // the lens backs off and gets longer while he walks: he stays as big as he is, the house behind him grows
  cam(t, F) { const p = F.P.pos, s = BOOM.shake * .05, k = F.ease(Math.min(1, Math.max(0, (t - .6) / 5))), d = F.mix(4.3, 10.5, k), h = F.hand(t * 9, s * 40); return { at: [.05 + h[0], .5 + h[1], p.z + d], look: [.2 + h[1], .5 + (d + 5) * F.mix(.199, .125, k) + h[2], p.z - 5], fov: 2 * Math.atan(2.1 / d) * 57.2958 }; } };
