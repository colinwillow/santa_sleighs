// CLOSE: over the side of the hunting truck, he swings the bag and throws it into the bed, seen over the tailgate
export default { tall: { k: 1.95, aim: [-.05, -.02] }, q: 'drive=truck&hunt=0', sec: 2.3, pre: .9,
  async warm(F) { F.run(.5); await F.rest(2500); DRIVE.crew.trophy(true); const J = F.J = DRIVE.J, c = Math.cos(J.yaw), n = Math.sin(J.yaw); F.on = (x, y, z) => [J.pos.x + x * c + z * n, J.pos.y + y, J.pos.z - x * n + z * c]; F.put(...[0, 2].map(i => F.on(2.6, 0, 1.2)[i]), J.yaw - 1.57); F.run(.3); F.tap(); F.run(.35); },
  cam(t, F) { const h = F.hand(t, 2), k = F.ease((t - .8) / .8); return { at: F.on(-.9 + h[0], 2.7 + h[1], -5.0 + k * .3), look: F.on(F.mix(1.5, .7, k), F.mix(1.55, 1.35, k), -1.0), fov: 42, roll: -.03 }; } };
