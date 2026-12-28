// The hunting truck with the tree monster on its rack comes straight at the lens and over it. Towards us
export default { q: 'drive=truck&hunt=0', sec: 2.4, pre: .8,
  async warm(F) { F.run(.5); await F.rest(2500); DRIVE.crew.trophy(true); const J = F.J = DRIVE.J, c = Math.cos(J.yaw), n = Math.sin(J.yaw); F.on = (x, y, z) => [J.pos.x + x * c + z * n, J.pos.y + y, J.pos.z - x * n + z * c]; F.put(...[0, 2].map(i => F.on(2.6, 0, 1.2)[i]), J.yaw - 1.57); F.run(.3); F.tap(); for (let i = 0; i < 80 && J.state !== 'drive'; i++) F.run(.2); F.run(1.4, () => F.go(Math.PI)); F.note = [J.state, J.v, J.pos.toArray()]; },
  each(t, F) { F.go(Math.PI + .02); if (t <= 0) F.z0 = F.J.pos.z - F.J.v * 0; },
  cam(t, F) { F.c ||= [F.J.pos.x + 1.9, F.J.pos.y + .5, F.J.pos.z - 14.5]; const h = F.hand(t, 3), p = F.J.pos; return { at: [F.c[0] + h[0], F.c[1] + h[1], F.c[2]], look: [p.x, p.y + 1.15, p.z - 1.5], fov: F.mix(24, 52, F.ease(t / 2.2)), roll: .04 }; } };
