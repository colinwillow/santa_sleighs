// INSANE: the toy army all round him, he jumps and comes down in the middle of them
export default { q: 'army=1&n=80&arm=cane', sec: 2.4, pre: 1,
  async warm(F) { F.run(6.3); const n = F.army = window.ARMY.men.filter(m => Math.hypot(m.x - F.P.pos.x, m.z - F.P.pos.z) < 3.2).length; F.note = [n, F.P.pos.toArray(), F.P.yaw, F.S.sack?.state]; F.c = F.P.pos.clone(); },
  each(t, F) { const f = Math.round(t * 30); if (f === 3) F.do('jump'); if (f === 18) F.do('slide'); },
  cam(t, F) { const c = F.c, h = F.hand(t, 2), up = Math.max(0, F.P.pos.y - c.y); return { at: [c.x + 3.7 + h[0], c.y + .5 + h[1], c.z + 1.5], look: [F.P.pos.x, c.y + 1.05 + up * .75, F.P.pos.z], fov: 50, roll: -.04 }; } };
