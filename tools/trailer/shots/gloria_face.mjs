// CALM, 1 s: Gloria's big entrance, only faces: hers goes by in front, his does not move. The frame ends at her collar. Best 0 to 1.1
export default { q: 'club=1&santa=1', sec: 2, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.rest(5000); F.run(4); TRY.A.club?.evening?.jump(0, 30); F.run(2);
    const R = TRY.A.root, p = R.localToWorld(F.V(-1.0, .3, 3.1)); F.put(p.x, p.z, Math.PI + R.rotation.y); F.a = R.localToWorld(F.V(.95, 1.8, .8)).toArray();
    const all = []; F.S.scene.traverse(o => { if (o.isBone && /Head$/.test(o.name)) all.push(o); }); F.heads = all; F.note = all.length; },
  cam(t, F) { const him = F.head(0), h = F.hand(t, .4);
    if (!F.her) { let d = 9; for (const b of F.heads) { const v = b.getWorldPosition(F.V()), k = v.distanceTo(him); if (k > .25 && k < d) { d = k; F.her = b; } } }
    const g = F.her.getWorldPosition(F.V()), s = F.s ??= g.clone(); s.lerp(g, .2);
    return { at: [F.a[0] + h[0], F.a[1] + .1 + h[1], F.a[2]], look: [F.mix(him.x, s.x, .6), F.mix(him.y, s.y, .6) + .2, F.mix(him.z, s.z, .6)], fov: 19 }; } };
