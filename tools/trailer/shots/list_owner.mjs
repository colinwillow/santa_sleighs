// THE LIST: Walter's house goes up and he comes out of the door, seen from the snow across the street. Hit about .3 s, bang about 1 s, he lands 1.3 s, on his feet with the fist from 5 s on
export default { q: 'list=1&fps=0', sec: 8, pre: .3,
  async warm(F) { const C = window.LISTRUN; F.C = C; F.h = C.houses[5]; F.o = C.OW.L.find(o => o.h === F.h); C.J.pos.set(9, 15, -6); C.J.yaw = 0; F.run(.2); F.fired = false; },
  each(t, F) { const C = F.C; if (!F.fired) { F.fired = true; C.SHOT.rocket(0, F.V(7, 13, -2), F.V(-.3, .75, .6).normalize(), C.J.vel, F.h); } if (t > 2) { C.J.pos.set(16, 11, 4 + (t - 2) * 3); C.J.yaw = 0; } },
  cam(t, F) { const p = F.o.p.pos, h = F.hand(t, 3), k = F.ease((t - 1.9) / 1.6), z = F.h.z, at = [F.mix(3.4, p.x + 3.7, k), F.mix(1.5, 1.25, k), F.mix(z - 5.4, p.z - 1.7, k)]; return { at: [at[0] + h[0], at[1] + h[1], at[2]], look: [F.mix(-9, p.x, k), F.mix(3.5, 1.0, k), F.mix(z, p.z + .2, k)], fov: F.mix(66, 46, k) }; } };
