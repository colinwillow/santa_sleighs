// What his running, jumping and dodging draws: snow and strokes of assets/fx/strike.js. It only watches him; his blows draw their own (fight.js).
//   const K = strokes(H);  K() after the moves
import * as T from 'three';
// from, full: metres a second at the landing for no snow at all and for the most
const LAND = { from: 5, full: 33 };
export function strokes(H) {
  const { P } = H, d = new T.Vector3(), at = new T.Vector3(), way = () => { d.set(P.vel.x, 0, P.vel.z); if (d.lengthSq() < .1) d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); return d.normalize(); };
  let ground = true, foot = [false, false], jumps = 0, flicks = 0, roll = 0, froll = 0;
  return () => { const F = window.FX, g = P.grounded, own = !!H.F?.busy; if (F && H.B.root.visible) {
      if (!own && jumps !== P.jumps && !g) { if (P.jumps === 1 && P.vel.y > 5) F.jump(P.pos); else if (P.jumps === 2 && P.vel.y > 5) F.jump2(P.pos); }
      if (flicks !== (P.flicks || 0)) { F.jump2(P.pos); if (Math.hypot(P.vel.x, P.vel.z) > 2) F.dash(P.pos, way()); }
      if (g && !ground && !own && -P.lastVy > LAND.from) F.land(P.pos, Math.min(1, (-P.lastVy - LAND.from) / (LAND.full - LAND.from)));
      if ((P.rollT > 0 && roll <= 0) || (P.frollT > 0 && froll <= 0 && !own)) F.roll(P.pos, way());
      const on = H.M.step.down(P.phase, H.M.W); if (P.sprint > .5 && g) for (const s of [0, 1]) if (on[s] && !foot[s] && !(s && H.M.own === 'elf/')) F.stride(at.copy(H.M.step.foot(s)).setY(P.pos.y), .02, P.vel); foot = [on[0], on[1]];
      if (P.slideT > 0 && g) F.slide(P.pos, way()); }
    ground = g; jumps = P.jumps; flicks = P.flicks || 0; roll = P.rollT; froll = P.frollT; };
}
