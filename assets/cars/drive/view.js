// THE CAMERA OF HIM WHO DRIVES, the same for every vehicle, further off the longer it is. As in Cyanide (jax src/12z_drive.js, drvCamYaw): it stands behind the car's NOSE, forward and backward alike, and comes after the car with a little lag.
// The right thumb sideways turns it round the car. It goes back behind the nose only while he drives forward and has let the thumb be for a second; never while he reverses or stands. Nothing in here moves on its own.
//   const E = view(C, J, long);  E.ask(i, x, drive) once a frame before the car moves: i = what the thumbs want, drive = he is at the wheel. E.off() = he is on foot
//   E.yaw = where the lens stands, seen from the car; E.aim(look, dt, tall) moves the point it looks at; E.size(tall) = how far off
// rate: how quickly it comes after the car, turn: x that while he turns it; get: how quickly it goes behind the car while he gets in; hold, ease: seconds until it goes back, how quickly; fast: metres further off for each metre a second
const EYE = { rate: 4.5, turn: 2.5, get: 2.2, hold: 1, ease: 1.4, wide: [4.6, 1.1], tall: [5.6, 1.2], fast: .14, ahead: 1.5, flat: [.6, -.35] };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function view(C, J, long) {
  let on = false, off = 0, held = 0, fast = 0, thumb = 0; const turn0 = C.turn, E = { yaw: 0, EYE, get off1() { return off; } };
  // the right thumb: on foot it turns the walking camera, at the wheel this one
  C.turn = i => { if (on) { thumb += i.yaw; i.yaw = i.pitch = 0; } turn0(i); };
  E.off = () => { on = false; };
  E.ask = (i, x, drive) => { const dt = J.dt; if (!on) { on = true; E.yaw = C.yaw; off = held = fast = thumb = 0; }
    off = wrap(off + thumb); if (thumb) held = EYE.hold; else held = Math.max(0, held - dt); thumb = 0; if (!held && drive && J.v > .5) off *= Math.exp(-EYE.ease * dt);
    E.yaw += wrap(J.yaw + Math.PI + off - E.yaw) * (1 - Math.exp(-(drive ? EYE.rate * (held ? EYE.turn : 1) : EYE.get) * dt)); C.face(E.yaw); };
  // flat: on a wide screen it looks less far ahead, and lower
  E.aim = (look, dt, tall) => { fast += (Math.abs(J.v) - fast) * (1 - Math.exp(-3 * dt)); const far = tall ? EYE.ahead : EYE.flat[0]; if (!tall) look.y += EYE.flat[1]; look.x -= Math.sin(E.yaw) * far; look.z -= Math.cos(E.yaw) * far; };
  E.size = tall => { const [a, b] = tall ? EYE.tall : EYE.wide; return a + long * b + fast * EYE.fast; };
  return E;
}
