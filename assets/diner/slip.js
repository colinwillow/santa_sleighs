// Milk on the floor: whoever runs into it slips. A monster goes down (foe.fall(seconds) in assets/monsters/hunt.js, or it struggles on the spot with foe.hold), Santa only slides: for as long as he stands in it he keeps the speed he came with and turns late.
//   const s = slips();  s.at(x, z, r) a puddle in the axes of the asset; s.step(A, S, P, dt) from A.danger; s.show(part, dt) the part that is the puddle (drawn .6 m wide around its origin); s.dry()
import * as T from 'three';
export function slips() {
  const v = new T.Vector3(), last = new T.Vector3(), was = new Map(); let o = null, k = 0, on = false;
  const inside = (A, p) => { A.root.worldToLocal(v.copy(p)); return Math.hypot((v.x - o.x) / 1.2, v.z - o.z) < o.r * k && v.y < o.y + 1; };
  return { get wet() { return !!o; }, at(x, z, r, y = 1) { o = { x, z, r, y }; k = .2; }, dry() { o = null; k = 0; }, grow(r) { if (o) { o.r = r; k = 1; } },
    show(g, dt) { if (!g) return; if (o) { k = Math.min(1, k + dt * 1.6); g.position.x = o.x; g.position.z = o.z; } g.scale.setScalar(o ? Math.max(.0001, 1 - (1 - k) ** 2) * (o.r / .6) : .0001); },
    step(A, S, P, dt) { if (!o) { on = false; return; } A.root.updateWorldMatrix(true, false);
      for (const f of S.foes || []) { if (f.alive === false) continue; let w = was.get(f); if (!w) was.set(f, w = { p: f.pos.clone(), t: 0 }); w.t -= dt; const sp = w.p.distanceTo(f.pos) / Math.max(dt, .004); w.p.copy(f.pos); if (w.t > 0 || sp < .3 || sp > 20 || !inside(A, f.pos)) continue; w.t = 5; f.fall ? f.fall(1.8) : f.hold?.(1.5); A.say?.('dn_flop', 1, .6); }
      // his own speed changes only slowly in there
      const wet = P.grounded && inside(A, P.pos); if (wet) { if (on) { const a = 1 - Math.exp(-3.2 * dt); P.vel.x = last.x + (P.vel.x - last.x) * a; P.vel.z = last.z + (P.vel.z - last.z) * a; } last.copy(P.vel); } on = wet; },
  };
}
