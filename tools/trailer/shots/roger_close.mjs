// INSANE. ROGER, FACE BIG: the scream at the wheel (the take is titan_murray, CARS), lens close to his nose, Santa's barrels fire right over his hat. Use from 1.0, when he is already screaming
export default { q: 'titan=1&fps=0', sec: 3, pre: .8,
  async warm(F) { const { J, g } = F; F.F.round = 2; F.F.light(); g.stand(10, 40, 3.14); g.wait = 99; J.pos.set(-30, 17, -70); J.yaw = .4; F.swap(); F.run(1.2); F.note = [F.place]; },
  each(t, F) { F.hold.fire = true; /* the fourth scream, with the words PULL UP */ if (Math.round(t * 30) === 3) { F.Q.shout = 0; F.snd.go('yell', 1, 1, 3); } F.g.wait = 99; F.O.turret.yaw = F.J.yaw + 1.05 + .10 * Math.sin(t * 3); F.O.turret.pitch = .16; },
  cam(t, F) { const M = F.A.root.matrixWorld, h = F.hand(t, 5), at = F.V(.62 + h[0] - .05 * t, 2.12 + h[1], 1.75).applyMatrix4(M), look = F.V(-.12, 2.42, 0).applyMatrix4(M); return { at: at.toArray(), look: look.toArray(), fov: 46, roll: -.12 + F.J.bank * .4 }; } };
