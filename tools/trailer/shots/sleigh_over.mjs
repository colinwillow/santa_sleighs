// The rocket sleigh low down the street and over the lens
export default { q: 'fly=1&sleigh=2', sec: 1.5, pre: 1,
  async warm(F) { F.run(.5); await F.rest(2500); const J = F.J = FLY.J, c = Math.cos(J.yaw), n = Math.sin(J.yaw); F.put(J.pos.x + 1.7 * c, J.pos.z - 1.7 * n, J.yaw - 1.57); F.run(.3); FLY.press(); for (let i = 0; i < 60 && J.state !== 'air'; i++) F.run(.2); FLY.hold.y = -1; F.run(1.2); F.note = [J.pos.toArray(), J.vel.length()]; },
  cam(t, F) { const p = F.J.pos, h = F.hand(t, 4), k = F.ease((t - .9) / .7); F.c ||= [p.x + 1.0, 2.0, -21]; return { at: [F.c[0] + h[0], F.c[1] + h[1], F.c[2]], look: [p.x, p.y + .5, p.z], fov: F.mix(34, 70, F.ease(t / 1.2)), roll: .06 }; } };
