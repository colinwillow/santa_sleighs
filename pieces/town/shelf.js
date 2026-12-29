// THE SHELF (Dec 28, for his phone): what has been invisible for a while is no longer in the scene at all, with everything that stops him there. One lap round the town left 7,000 objects in it, each of them walked through and reckoned anew every picture, and a hundred were to be seen.
// Nobody has to know about it: whoever makes his thing visible again finds it back in the scene in the same moment. Broken things stay broken, nothing is made anew.
//   const SH = shelf(S, P);   SH.step(dt) every frame;   SH.when(root, () => true) = this one is only wanted while that is so
//   A thing with stops of its own (kit.js place) tells how to take them away: root.userData.stops(on)
// every: seconds between two looks; wait: so long invisible; small: fewer objects than this are left alone; solid: nearer than this (metres) what stops him is always there
export const SHELF = { every: .4, wait: 1.6, small: 6, solid: 26 };
export function shelf(S, P) {
  // held loosely: whoever throws his thing away while it lies here has thrown it away for good (every lap 33 of them stayed)
  const list = new Set(), at = new WeakMap(), off = { has: o => list.has(at.get(o)), get: o => { const e = at.get(o); return list.has(e) ? e : undefined; }, set(o) { const e = { r: new WeakRef(o), solid: true }; at.set(o, e); list.add(e); }, delete(o) { list.delete(at.get(o)); } };
  const seen = new WeakMap(), asked = new Map(), sizes = new WeakMap(); let t = 0;
  const count = o => { let n = sizes.get(o); if (n === undefined) { n = 0; o.traverse(() => n++); sizes.set(o, n); } return n; };
  // its `visible` is watched from the first time it goes on the shelf
  const watch = o => { let v = o.visible; Object.defineProperty(o, 'visible', { configurable: true, enumerable: true, get: () => v, set(on) { v = on; if (on && off.has(o)) back(o); } }); };
  const stops = (o, on) => { const e = off.get(o); if (!e || e.solid === on) return; e.solid = on; o.userData.stops?.(on); };
  const back = o => { stops(o, true); off.delete(o); if (!o.parent) S.scene.add(o); /* it may have moved meanwhile (the mail truck on its round) */ o.updateMatrixWorld(true); }, away = o => { if (!seen.get(o)?.w) { watch(o); seen.get(o).w = true; } off.set(o); S.scene.remove(o); };
  const near = o => { return Math.hypot(o.position.x - P.pos.x, o.position.z - P.pos.z) < SHELF.solid + (o.userData.reach || 0); };
  return { get size() { return list.size; }, when(o, f) { asked.set(o, f); }, back, step(dt) {
    if ((t -= dt) > 0) return; t = SHELF.every; for (const [o, f] of asked) { const on = !!f(); if (o.visible !== on) o.visible = on; }
    for (const o of [...S.scene.children]) { if (o.isLight || o.isCamera || o.userData.unshelved || !o.children.length) continue; let e = seen.get(o); if (!e) seen.set(o, e = { t: 0, w: false }); if (o.visible) { e.t = 0; continue; } if ((e.t += SHELF.every) < SHELF.wait || count(o) < SHELF.small) continue; away(o); }
    for (const e of list) { const o = e.r.deref(); if (!o) { list.delete(e); continue; } if (o.parent) { stops(o, true); off.delete(o); continue; } if (o.userData.stops) stops(o, near(o)); } } };
}
