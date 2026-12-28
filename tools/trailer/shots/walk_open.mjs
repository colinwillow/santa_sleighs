// CALM, THE OPENING. Boots and sack through the snow, then the lens rises along him to his face; it is there at 1.6. He comes towards it, the lens gives way
export default { /* boots and sack fill it first, so that his face really comes in with the rise */ tall(t, F) { const k = F.ease((t - .25) / 1.2); return { k: F.mix(.92, 1.5, k), aim: [F.mix(.05, 0, k), F.mix(-.12, 0, k)] }; }, q: 'town=3&at=street&karen=0&bed=1', sec: 2.4, pre: 1.2,
  async warm(F) { F.run(1); F.put(-5, -9.4, Math.PI / 2); F.run(1); await F.rest(3000); (window.SACK || F.S.sack).hold(); F.run(1.2, () => F.go(Math.PI / 2, .3)); },
  each(t, F) { F.go(Math.PI / 2, .3); },
  cam(t, F) { const p = F.P.pos, k = F.ease(Math.min(1, Math.max(0, (t - .35) / 1.25))), h = F.hand(t, 1); F.y ??= p.y; return { at: [p.x + F.mix(.55, 2.05, k) + h[0], F.y + F.mix(.30, .98, k) + h[1], p.z + F.mix(2.6, .85, k)], look: [p.x + F.mix(-.42, 0, k), F.y + F.mix(.58, 1.50, k), p.z], fov: F.mix(34, 32, k) }; } };
