// THE REINDEER RIDE, 1 (docs/REINDEER_DRIVE.md): a quiet mountain road over the town, the green truck comes up it; only close by one sees what lies on its roof. He drives past the lens, Santa unmoved
export default { tall: { k: 1.7, aim: [.08, -.05] }, q: 'country=1&cars=1&car=truck&deer=1', sec: 5.4, pre: 2.4, mute: /^mu_/,
  // the road's low posts right at the lens stand in the way: out for this shot
  async warm(F) { const D = F.D = (await import('/tools/trailer/deerdrive.js')).deerdrive(F); F.J = D.J; await D.sit(1452, -.4); D.ride(3); F.c = D.spot(D.s0 + 74, -4.7); (F.S?.scene || F.scene).traverse(m => { if (!m.isInstancedMesh) return; const e = m.instanceMatrix.array, g = m.geometry; g.computeBoundingBox(); if (Math.abs(g.boundingBox.max.y - .95) > .06) return; for (let i = 0; i < m.count; i++) if (Math.hypot(e[i * 16 + 12] - F.c.x, e[i * 16 + 14] - F.c.z) < 13) { for (let k = 0; k < 11; k++) e[i * 16 + k] = 0; F.gone = (F.gone || 0) + 1; } m.instanceMatrix.needsUpdate = true; });
    F.note = [F.gone, D.s0, D.state, F.J.v, F.J.pos.toArray(), F.c]; },
  each(t, F) { F.D.steer(); },
  cam(t, F) { const p = F.J.pos, h = F.hand(t, 2), k = F.ease((t - .4) / 3.6); return { at: [F.c.x + h[0], F.c.y + 1.5 + h[1], F.c.z], look: [p.x, p.y + F.mix(1.2, 2.3, k), p.z], fov: F.mix(19, 46, F.ease((t + .2) / 4.8)), far: 900 }; } };
