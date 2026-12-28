// CALM, CLOSE: ground level, his boots and the bag through the snow. Left to right
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 2.7, pre: 1.2,
  async warm(F) { F.run(1); F.put(-5, -9.4, Math.PI / 2); F.run(1); await F.rest(3000); (window.SACK || F.S.sack).hold(); F.run(1.2, () => F.go(Math.PI / 2, .3)); },
  each(t, F) { F.go(Math.PI / 2, .3); },
  cam(t, F) { const p = F.P.pos; const x = p.x; F.y ??= p.y; return { at: [x + .55, F.y + .30, p.z + 2.6], look: [x - .42, F.y + .58, p.z], fov: 34 }; } };
