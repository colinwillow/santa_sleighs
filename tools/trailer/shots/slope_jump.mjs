// INSANE. Snowboard: off the lip, right over the lens, a back flip, the lens flies after him, down into the deep snow with the town far below. The game's own first jump, steered by a small driver. Comes at the lens, then flies away from it. STRONGEST: 0.50 s, the board fills the picture; second beat 2.3 s, the landing
export default { q: 'slope=1&fps=0&sack=fly', sec: 3, pre: .4,
  async warm(F) { window.EYE = () => { }; const C = CORNER, { mid, ground } = await import('/assets/slope/course.js'), R = F.R = C.R, h = C.hold; C.top(); let hop = false, flip = false; F.ground = ground; F.mid = mid;
    // the lens flies with him, before him and lower than the board, and goes round to his side while he turns over; it never sinks into the snow
    F.fly = (t, r = 3.0, fov = 58) => { const p = F.R.pos, h = F.hand(t, 3), k = F.ease((t - .55) / 1.3), a = F.mix(.42, 1.75, k), at = [p.x + Math.sin(a) * r, p.y + F.mix(-.35, .55, k), p.z - Math.cos(a) * r]; F.c = [p.x, p.y, p.z]; at[1] = Math.max(at[1], F.ground(at[0], at[2]) + .35); F.note = [F.R.s, F.R.on]; return { at: [at[0] + h[0], at[1] + h[1], at[2]], look: [p.x, p.y + .72, p.z], fov, far: 5200, near: .08, roll: F.mix(.10, -.06, k) }; };
    F.tick = () => { const a = Math.atan2(mid(R.s + 14) - R.pos.x, 14) - Math.atan2(R.vel.x, -R.vel.z); h.x = Math.max(-1, Math.min(1, a * 3)); h.y = R.on && !hop ? -1 : 0; if (!hop && R.s >= 469.1) { hop = true; h.jump = .3; } if (hop && !flip && !R.on && R.s > 478) { flip = true; h.fl = { x: 0, y: 1 }; } };
    for (let i = 0; i < 900 && R.s < 455; i++) F.run(1 / 30); },
  each(t, F) { if (!F.puff && F.R.s > 473.2) { F.puff = true; const v = F.R.vel; F.S && CORNER.PW.cloud(F.V(...F.c).add(F.V(0, .7, 1.2)), F.V(v.x * .15, 1, v.z * .15), 9, .22, 1.6); CORNER.PW.burst(F.V(...F.c).add(F.V(0, .6, 1.6)), F.V(v.x * .3, .5, v.z * .3), 60, .022); } },
  // from below and near (Colin, cut 5): the board and his face fill the picture
  cam(t, F) { return F.fly(t); },
  // upright: he fills it from top to bottom
  up(t, F) { const o = F.fly(t, 3.0, 74), dx = o.look[0] - o.at[0], dz = o.look[2] - o.at[2], n = Math.hypot(dx, dz), k = .24; o.look[0] -= dz / n * k; o.look[2] += dx / n * k; return o; } };
