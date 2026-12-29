// Milk on the floor: whoever runs into it slips. A monster goes down (foe.fall(seconds) in assets/monsters/hunt.js, one that is too heavy for that only staggers), Santa only slides: for as long as he stands in it he keeps the speed he came with and turns late.
//   const s = slips();  s.at(x, z, r) a puddle in the axes of the asset; s.step(A, S, P, dt) from A.danger; s.show(part, dt) the part that is the puddle (drawn .6 m wide around its origin); s.dry()
import * as T from 'three';
// the puddle itself: lies in y = 0 of the build, .6 m wide, round lobes, a dark wet edge round it and a few drops
export function puddle(B, o = {}) {
  const N = 24, kx = o.wide || 1.2, r = a => .54 + .045 * Math.sin(a * 2 + .6) + .04 * Math.sin(a * 3 + 1) + .022 * Math.sin(a * 5), at = (i, d, y) => { const a = i / N * 6.2832, q = r(a) + d; return [Math.cos(a) * q * kx, y, Math.sin(a) * q]; }, milk = { c: 0xf4eed8, e: .55, ink: 0 }, wet = { c: 0x2e3a38, e: .3, ink: 0 }, lit = { c: 0xb9c2b0, e: .4, ink: 0 };
  for (let i = 0; i < N; i += 2) B.quad([0, .004, 0], at(i + 2, 0, .004), at(i + 1, 0, .004), at(i, 0, .004), milk);
  for (let i = 0; i < N; i++) { const w = j => .05 + .025 * Math.sin(j / N * 6.2832 * 4 + 2); B.quad(at(i, -.01, .002), at(i + 1, -.01, .002), at(i + 1, w(i + 1), 0), at(i, w(i), 0), wet); if (i > 13 && i < 20) B.quad(at(i, -.075, .008), at(i + 1, -.075, .008), at(i + 1, -.045, .008), at(i, -.045, .008), lit); }
  for (const [x, z, q] of [[.86, .28, .055], [-.70, .50, .04], [.30, -.76, .045]]) for (let i = 0; i < 8; i += 2) { const p = j => { const a = j / 8 * 6.2832; return [x + Math.cos(a) * q, .004, z + Math.sin(a) * q]; }; B.quad([x, .004, z], p(i + 2), p(i + 1), p(i), milk); }
}
export function slips() {
  const v = new T.Vector3(), last = new T.Vector3(), was = new WeakMap(); let o = null, k = 0, on = false;
  const inside = (A, p) => { A.root.worldToLocal(v.copy(p)); return Math.hypot((v.x - o.x) / 1.2, v.z - o.z) < o.r * k && v.y < o.y + 1; };
  return { get wet() { return !!o; }, at(x, z, r, y = 1) { o = { x, z, r, y }; k = .2; }, dry() { o = null; k = 0; }, grow(r) { if (o) { o.r = r; k = 1; } },
    show(g, dt) { if (!g) return; if (o) { k = Math.min(1, k + dt * 1.6); g.position.x = o.x; g.position.z = o.z; } g.scale.setScalar(o ? Math.max(.0001, 1 - (1 - k) ** 2) * (o.r / .6) : .0001); },
    step(A, S, P, dt) { if (!o) { on = false; return; } A.root.updateWorldMatrix(true, false);
      for (const f of S.foes || []) { if (f.alive === false) continue; let w = was.get(f); if (!w) was.set(f, w = { p: f.pos.clone(), t: 0 }); w.t -= dt; const sp = w.p.distanceTo(f.pos) / Math.max(dt, .004); w.p.copy(f.pos); if (w.t > 0 || sp < .3 || sp > 20 || !inside(A, f.pos)) continue; w.t = 5; if (f.fall?.(1.8)) { /* down */ } else if (f.blind) f.blind(1.3); else f.hold?.(1.5); A.say?.('dn_flop', 1, .6); }
      // his own speed changes only slowly in there
      const wet = P.grounded && inside(A, P.pos); if (wet) { if (on) { const a = 1 - Math.exp(-3.2 * dt); P.vel.x = last.x + (P.vel.x - last.x) * a; P.vel.z = last.z + (P.vel.z - last.z) * a; } last.copy(P.vel); } on = wet; },
  };
}
