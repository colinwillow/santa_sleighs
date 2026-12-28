// GLORIA'S NUMBER FOR HIM, set up for a film (shots/gloria_*.mjs):  await (await import('/tools/trailer/gloria.js')).number(F, beat)
// He sits in the armchair on the right, she has begun, and the picture starts at that beat of her number (pieces/corner/people/gloria_lap.js, BEATS). Noel and Holly stay on their stools, nobody is on the stage.
// Gives F.L = the number, F.w(x, y, z) = a place in the room, F.beats = [] fills with [second, beat] while it is filmed
export async function number(F, beat, song = 1, from = 60) {
  Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.rest(5000); F.run(4); const A = F.A = TRY.A, R = A.root; A.club.evening.jump(song, from); F.run(.5); await F.until(() => A.club.star?.D?.LP, 30); A.club.evening.show.who = -1;
  F.w = (x, y, z) => R.localToWorld(F.V(x, y, z)).toArray(); const D = A.club.star.D, L = F.L = D.LP, p = F.w(.2, .3, -1.05); F.put(p[0], p[2], -1.45 + R.rotation.y); F.run(.3); A.sitAt(F.H, 8, true); D.light(0);
  for (let i = 0; i < 160 && !L.on; i++) { F.run(.25); if (i % 6 === 0) await F.rest(150); }
  let n = 0; while (L.on && L.b < beat - 1e-3 && n++ < 4000) { F.one(1 / 60, true); if (n % 60 === 0) await F.rest(30); } F.beats = []; return L;
}
export const count = (F, t) => { const b = F.L.b, k = Math.floor(b); if (F.beats && k !== F.lastB && t >= 0) { F.beats.push([+t.toFixed(2), k]); F.lastB = k; } F.note = F.beats; };
