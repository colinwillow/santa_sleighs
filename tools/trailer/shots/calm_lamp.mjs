// CALM: the long street at night, he comes up it with the bag while the camera creeps towards him
export default { tall: { k: .95, aim: [0, -.02] }, q: 'town=3&at=street&karen=0&bed=1', sec: 4, pre: 3,
  async warm(F) { F.run(1); F.put(-6, -9.4, Math.PI / 2); F.run(1); await F.rest(4000); (window.SACK || F.S.sack).hold(); F.run(2.2, () => F.go(Math.PI / 2, .3)); },
  each(t, F) { F.go(Math.PI / 2, .3); },
  cam(t, F) { const k = Math.max(0, t) * .55; return { at: [15.2 - k, 1.5, -10.1], look: [0, 2.35, -9.1], fov: 27 }; } };
