// THE shot of the film (docs/TRAILER2.md, 5_walk_away): the house at the end of the road blows up behind him, he walks towards the lens and does not turn round
export default { q: 'boomhouse=1&sack=1', sec: 8, pre: 1, seed: 3,
  async warm(F) { F.put(-.3, -11.4, 0); F.run(.6); await F.rest(3000); F.run(.6); },
  each(t, F) { F.go(0, .32); if (t >= 0 && !F.lit) { F.lit = 1; BOOM.play(); } },
  cam(t, F) { const p = F.P.pos, s = BOOM.shake * .05, h = F.hand(t * 9, s * 40); return { at: [.05 + h[0], .5 + h[1], p.z + 4.3], look: [.2 + h[1], 2.35 + h[2], p.z - 5], fov: 52 }; } };
