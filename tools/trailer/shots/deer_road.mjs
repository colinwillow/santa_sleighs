// THE REINDEER RIDE, 1 (docs/REINDEER_DRIVE.md): a quiet mountain road over the town, the green truck comes up it; only close by one sees what lies on its roof. He drives past the lens, Santa unmoved
export default { q: 'country=1&cars=1&car=truck&deer=1', sec: 8.4, pre: 1, mute: /^mu_/,
  async warm(F) { const D = F.D = (await import('/tools/trailer/deerdrive.js')).deerdrive(F); F.J = D.J; await D.sit(1452); D.ride(3); F.c = D.spot(D.s0 + 96, -3.9); F.note = [D.s0, D.state, F.J.v, F.J.pos.toArray(), F.c]; },
  each(t, F) { F.D.steer(); },
  cam(t, F) { const p = F.J.pos, h = F.hand(t, 2), k = F.ease((t - 3) / 4); return { at: [F.c.x + h[0], F.c.y + 1.35 + h[1], F.c.z], look: [p.x, p.y + F.mix(1.2, 2.3, k), p.z], fov: F.mix(19, 46, F.ease((t - 2.5) / 5)), far: 900 }; } };
