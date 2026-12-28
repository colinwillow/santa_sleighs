// The jet car over the ramp and through the air above the lens, right to left. The same drive as car_drift
export default { q: 'drift=1&fps=0', sec: 2.0, pre: .6,
  async warm(F) { const { drive } = await import('/assets/drift/check.mjs'); F.tape = []; drive({ boost: 3, time: 24, tape: F.tape }); F.top(); F.i = 0; F.tick = F => { Object.assign(F.hold, F.tape[F.i++]); }; F.run(15.7); const { spot } = await import('/assets/drift/course.js'); const g = spot(549, 3.6); F.c = [g.x, g.y + .7, g.z]; F.note = [F.c, F.R.pos.x, F.R.pos.y, F.R.pos.z]; },
  cam(t, F) { const p = F.R.pos, h = F.hand(t, 3); return { at: [F.c[0] + h[0], F.c[1] + h[1], F.c[2]], look: [p.x, p.y + .7, p.z], fov: F.mix(34, 60, F.ease((t - .2) / 1.1)), roll: .05 }; } };
