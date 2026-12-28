// INSANE: the toy army all round him, he jumps and comes down in the middle of them
export default { q: 'army=1&n=80&arm=cane', sec: 2.4, pre: 1,
  async warm(F) { F.run(6.3); F.front = m => { const c = F.P.pos, x = m.x - c.x, z = m.z - c.z; return x > .1 && x < 2.2 && Math.abs(z) < 1.1; }; const n = F.army = window.ARMY.men.filter(m => Math.hypot(m.x - F.P.pos.x, m.z - F.P.pos.z) < 3.2).length; F.note = [n, F.P.pos.toArray(), F.P.yaw, F.S.sack?.state]; F.c = F.P.pos.clone(); },
  each(t, F) { /* the lens stays free, and nobody stands between it and his chest: the same men, pushed to the side of that line (at once before the shot, at a walk during it) */
    const p = F.P.pos, ax = F.c.x + 3.7, az = F.c.z + 1.5, lx = p.x - ax, lz = p.z - az, L = Math.hypot(lx, lz), ux = lx / L, uz = lz / L;
    for (const m of ARMY.men) { const x = m.x - ax, z = m.z - az, k = x * ux + z * uz, s = x * -uz + z * ux, room = k < 1.7 ? 1.75 : k < L - .7 ? 1.0 : 0; if (k < -1.2 || Math.abs(s) >= room) continue;
      const side = s < 0 ? -1 : 1, d = t < 0 ? room - Math.abs(s) : Math.min(.13, room - Math.abs(s)); m.x += -uz * side * d; m.z += ux * side * d; }
    const f = Math.round(t * 30); if (f === 3) F.do('jump'); if (f === 18) F.do('slide'); },
  cam(t, F) { const c = F.c, h = F.hand(t, 2), up = Math.max(0, F.P.pos.y - c.y); return { at: [c.x + 3.7 + h[0], c.y + .5 + h[1], c.z + 1.5], look: [F.P.pos.x, c.y + 1.05 + up * .75, F.P.pos.z], fov: 50, roll: -.04 }; } };
