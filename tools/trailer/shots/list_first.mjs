// THE LIST (street.html?list=1), the first run as one plays it, with the game's own lens: rocket into Karen's, a parcel into the green one behind it, a rocket into Pat's. Up right: size=540x960
export default { q: 'list=1&fps=0&hud=1', sec: 10, pre: .3,
  async warm(F) { F.run(.6); F.C = window.LISTRUN; },
  each(t, F) { const C = F.C, h = C.hold, K = C.K, J = C.J, D = C.houses, to = n => { const o = D[n - 1], a = Math.atan2(o.X * (s[1] ? .9 : .55) - J.pos.x, o.z - J.pos.z) - J.yaw; return Math.max(-.7, Math.min(.7, -Math.atan2(Math.sin(a), Math.cos(a)) * 1.6)); }; h.rocket = h.parcel = 0; h.y = 0;
    // three aims one after the other: 3 is Karen, 5 is green, 7 is Pat
    const S = F.S0 ??= [[3, 0], [5, 1], [7, 0]], s = S[0]; if (!s) { h.x = J.pos.x * .05; return; } const o = D[s[0] - 1]; if (o.done) { S.shift(); return; } h.x = to(s[0]);
    if (!s[1]) { if (K.on && K.h === o && t - (F.last ?? -9) > 2.2 && Math.hypot(o.X - J.pos.x, o.z - J.pos.z) < 48) { h.rocket = 1; F.last = t; } }
    else { const d = Math.hypot(o.W.top.x - J.pos.x, o.W.top.z - J.pos.z); if (d < 30 && t - (F.lp ?? -9) > 1.4) { h.parcel = 1; F.lp = t; } if (F.lp && t - F.lp > .5) S.shift(); } F.note = D.map(o => o.done); } };
