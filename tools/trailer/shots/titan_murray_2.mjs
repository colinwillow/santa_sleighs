// INSANE. Murray at the wheel, screaming; behind him Santa fires out of the bathtub. The lens hangs before the bow
export default { q: 'titan=1', sec: 2, pre: .4,
  async warm(F) { const T1 = window.TITAN; F.run(1); T1.swap(); F.run(1.4); F.note = [Object.keys(T1.Q), F.J.pos.toArray(), F.J.yaw]; T1.Q.scared = 1; },
  each(t, F) { const f = Math.round(t * 30); window.TITAN.hold.fire = f % 13 < 7; },
  cam(t, F) { const A = F.A.root, p = A.localToWorld(F.V(1.7, 3.1, 3.3)), l = A.localToWorld(F.V(.1, 2.0, -.2)); return { at: p.toArray(), look: l.toArray(), fov: 46, near: .1, far: 4200, roll: F.J.bank * .6 }; } };
