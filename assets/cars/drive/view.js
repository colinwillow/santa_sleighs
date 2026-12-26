// THE CAMERA OF HIM WHO DRIVES, the same for every vehicle, further off the longer it is. It stands behind and a bit above, still while the car goes straight, turns with the car at once and looks a little into the bend;
// going backwards for longer than a moment it comes round and looks where he goes. The right thumb turns it, and it comes back by itself. Nothing in here moves on its own.
//   const E = view(C, J, long);  E.ask(i, x, drive) once a frame before the car moves: i = what the thumbs want, x = the steering thumb, drive = he is at the wheel. E.off() = he is on foot
//   E.yaw = where the lens stands, seen from the car; E.sense = -1 while it looks backwards: left on the screen is then the other side of the car; E.aim(look, dt) moves the point it looks at; E.size(tall) = how far off
// hold: so long he may look about while he drives; back: how quickly it comes back; ease: how quickly it swings round behind him; nose: the car's nose turns before the picture does; into: metres it looks into the bend; turn: after so many seconds backwards it looks back
const EYE = { hold: 1, back: 3.4, ease: 5.5, nose: .07, into: .55, turn: .7, fro: .15, wide: [4.6, 1.1], tall: [5.6, 1.2], fast: .14, ahead: 1.5, lead: .16, flat: [.6, -.35] };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function view(C, J, long) {
  let on = false, head = 0, r = 0, vr = 0, off = 0, held = 0, back = 0, fro = 0, bend = 0, far = 0, fast = 0, soft = 0, thumb = 0; const turn0 = C.turn, E = { yaw: 0, sense: 1, back: false, EYE };
  // the right thumb: on foot it turns the walking camera, at the wheel this one
  C.turn = i => { if (on) { thumb += i.yaw; i.yaw = i.pitch = 0; } turn0(i); };
  E.off = () => { on = false; E.sense = 1; };
  E.ask = (i, x, drive) => { const dt = J.dt; if (!on) { on = true; head = J.yaw; r = wrap(C.yaw - head - Math.PI); vr = off = held = back = fro = bend = far = fast = soft = 0; E.back = false; E.sense = 1; }
    // his thumb
    off = wrap(off + thumb); if (thumb || (i.R.id !== null && Math.hypot(i.R.x, i.R.y) > .2)) held = EYE.hold; else if (drive && Math.abs(J.v) > .5) held = Math.max(0, held - dt); thumb = 0; if (!held) off *= Math.exp(-EYE.back * dt);
    // which way it goes
    back = J.v < -.35 ? back + dt : 0; fro = J.v > .3 || (J.gas > 0 && !J.rev) ? fro + dt : 0; if (back > EYE.turn) E.back = true; if (fro > EYE.fro || !drive) E.back = false; if (Math.abs(x) < .25) E.sense = E.back && Math.abs(wrap(r - Math.PI)) < 1.2 ? -1 : 1;
    head += wrap(J.yaw - head) * (1 - Math.exp(-16 * dt)); soft = Math.min(1, soft + dt / .5); const e = wrap((E.back ? Math.PI : 0) - clamp((J.turn || 0) * EYE.nose, -.16, .16) - r), w = EYE.ease * (drive ? 1 : .7) * (.4 + .6 * soft); vr += (w * w * e - 2 * w * vr) * dt; r = wrap(r + vr * dt); E.yaw = head + Math.PI + r + off; C.face(E.yaw); };
  // flat: on a wide screen it looks less far ahead, and lower
  E.aim = (look, dt, tall) => { const k = 1 - Math.exp(-3 * dt), s = Math.sin(E.yaw), c = Math.cos(E.yaw), q = Math.cos(off); bend += (clamp((J.turn || 0) * EYE.into, -1, 1) * q - bend) * k; fast += (Math.abs(J.v) - fast) * k; if (!tall) look.y += EYE.flat[1]; far += (((tall ? EYE.ahead : EYE.flat[0]) + Math.abs(J.v) * EYE.lead) * q - far) * k; look.x += -s * far - c * bend; look.z += -c * far + s * bend; };
  E.size = tall => { const [a, b] = tall ? EYE.tall : EYE.wide; return a + long * b + fast * EYE.fast; };
  return E;
}
