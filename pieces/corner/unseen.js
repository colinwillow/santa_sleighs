// WHAT IS SWITCHED OFF IS NOT WALKED THROUGH. Five of six objects in the town belong to something that is not visible just now (shops asleep, a car that comes later, another evening's snow), and before every picture three.js went through all their parts, to put them where they already were.
//   unseen(scene, keep)     once. keep() = the roots that are always gone through, hidden or not (Santa: weapons, sack and camera read his bones)
// Only whole things that hang right in the scene, are hidden and were so at the last picture too. Every UNSEEN.every pictures one gets its turn all the same, and the moment it is shown it is gone through before it is drawn. What moves as a whole while it is hidden (the mail truck on its round) and whoever has bones is never left out: things hang on hands. scene.updateMatrixWorld(true) = everything, as ever.
export const UNSEEN = { on: new URLSearchParams(globalThis.location?.search).get('unseen') !== '0', every: 8, left: 0 };
const boned = o => { if (o.isBone || o.isSkinnedMesh && !o.userData.packed) return true; for (const c of o.children) if (boned(c)) return true; return false; };
export function unseen(scene, keep = () => []) {
  const nap = new WeakMap(), whole = scene.updateMatrixWorld; let n = 0;
  scene.updateMatrixWorld = function (force) {
    if (!UNSEEN.on || force || !this.matrixAutoUpdate) { whole.call(this, force); return; }
    this.updateMatrix(); if (this.matrixWorldAutoUpdate) this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; n++; UNSEEN.left = 0; const c = this.children, k = keep();
    for (let i = 0; i < c.length; i++) { const o = c[i]; if (o.visible || k.includes(o)) { nap.delete(o); o.updateMatrixWorld(true); continue; } const s = nap.get(o), p = o.position, q = o.quaternion; if (!s || !s.free || s.x !== p.x || s.y !== p.y || s.z !== p.z || s.w !== q.w || s.t !== q.y || (n + o.id) % UNSEEN.every === 0) { nap.set(o, { free: !boned(o), x: p.x, y: p.y, z: p.z, w: q.w, t: q.y }); o.updateMatrixWorld(true); } else UNSEEN.left++; }
  };
}
