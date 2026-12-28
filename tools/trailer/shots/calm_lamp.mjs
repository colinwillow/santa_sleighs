// CALM: the long street at night, he comes up it with the bag, small in the picture. The camera hardly breathes
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 5, pre: 1.5,
  async warm(F) { F.run(1); F.put(-6, -9.4, Math.PI / 2); F.run(1); await F.rest(3000); (window.SACK || F.S.sack).hold(); F.run(1.5, () => F.go(Math.PI / 2, .3)); F.note = F.P.pos.toArray(); },
  each(t, F) { F.go(Math.PI / 2, .3); },
  cam(t, F) { const k = t * .07; return { at: [15.5 - k, 1.9, -10], look: [0, 2.75, -9.1], fov: 30 }; } };
