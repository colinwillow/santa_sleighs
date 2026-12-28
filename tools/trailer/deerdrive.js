// The driver for the shots with the reindeer on the roof: the green truck follows a road of the back country (assets/road) by itself, a little faster or slower than one would like
export function deerdrive(F) {
  const C = window.COUNTRY, A = C.A, k = C.cars.find(k => k.id === 'truck'), J = k.J, r = A.byId.loop, T = F.T; let i = 0, u = 1.6;
  const spot = (s, u) => { const L = r.len; return A.spot(r, ((s % L) + L) % L, u); };
  const X = { J, k, L: C.LO, spot, v: 11,
    // at the wheel, s metres along the road
    async sit(s, side = 1.6) { u = side; const { seat, seated } = await import('/assets/cars/drive/seat.js'); C.car('truck', 'loop', s, u); F.run(.2); F.P.pos.copy(J.pos); F.run(.1); seat(k.D, F.H, F.S); for (let n = 0; n < 200 && !seated(k.D); n++) F.run(.2); X.s0 = s; X.state = J.state; await F.rest(1500); },
    // where he is on the road now
    get s() { const E = A.on(r, J.pos.x, J.pos.z); return r.S[E.i] + E.f; },
    steer() { const s = X.s, a = spot(s + 5 + Math.abs(J.v) * .7, u), d = Math.atan2(a.x - J.pos.x, a.z - J.pos.z); F.go(d, Math.abs(J.v) < X.v ? 1 : .25); },
    ride(t) { F.run(t, () => X.steer()); X.s0 = X.s; } };
  // a hole in the road: the truck dips and comes up again, what hangs on the roof gets it a moment later (h: how hard, side: -1 left .. 1 right)
  X.bump = (h = 1, side = .6) => { J.vp -= h * .4; J.vl += side * h * .22; const L = C.LO; if (!L) return; L.head.vz += h * 3.4; L.head.vx += side * h * 2.4; L.legs.vx += side * h * 2.2; L.legs.vz -= h * .8; };
  // a place in the truck's own axes: x to his left, z forward
  X.on = (x, y, z) => { const c = Math.cos(J.yaw), n = Math.sin(J.yaw); return [J.pos.x + x * c + z * n, J.pos.y + y, J.pos.z - x * n + z * c]; };
  return X;
}
