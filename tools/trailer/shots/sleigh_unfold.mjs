// The harmless sleigh opens two hatches and far too big engines come out, towards the lens
export default { q: 'fly=1&sleigh=2', sec: 3.4, pre: .8,
  async warm(F) { F.run(.5); await F.rest(2500); const J = F.J = FLY.J, c = Math.cos(J.yaw), n = Math.sin(J.yaw); F.on = (x, y, z) => [J.pos.x + x * c + z * n, y, J.pos.z - x * n + z * c]; F.put(...[0, 2].map(i => F.on(1.7, 0, 0)[i]), J.yaw - 1.57); F.run(.3); FLY.press(); F.run(.2); },
  cam(t, F) { const h = F.hand(t, 2), k = F.ease(t / 3.4); return { at: F.on(-3.0 - k * .7 + h[0], .7 + h[1], -6.0 - k * 3.4), look: F.on(-.3, 1.5 + k * .8 + F.J.pos.y * .6, -1.2), fov: 50, roll: .05 }; } };
