// A HOUSE HE CAN WALK INTO, as a zone (z_club.js, z_guns.js). Outside stands its front alone, with a door that does not open; the real one, room, people and all, is made on the way there and takes its place only when it is COMPLETE (Colin's phone, Dec 28: the women appeared a second or two after he was in).
// When he has gone away it is taken out of the scene and off the graphics chip. What was worked out stays in the ordinary memory, so the second visit costs next to nothing.
//   room({ id, what, front, C, box, heavy: [[near], [far]], reach, S, H, r, cam })
import * as T from 'three';
import { make, place, among } from '../../assets/kit.js';
import { share, SHARE } from '../corner/share.js';
// metres from its door: make: it is begun, soon: it goes before everything else that is built; its shapes leave the graphics chip again by themselves (../corner/chip.js)
export const ROOMS = { make: 34, soon: 11 };
// everything once through the graphics chip, one thing at a time, so that no picture has to carry all of it
export async function warm(r, cam, S, root, now) {
  const own = root.parent; if (!own) S.scene.add(root); await Promise.race([r.compileAsync(root, cam, S.scene).catch(() => {}), new Promise(k => setTimeout(k, 4000))]); if (!own) root.removeFromParent(); const aside = new T.WebGLRenderTarget(4, 4), list = []; /* not the parts that have been poured into one mesh (assets/pack.js): their numbers would be up there twice */ root.traverse(m => { if (m.isMesh && m.layers.mask) list.push(m); });
  for (const m of list) { await share(now?.()); const p = root.parent; if (!p) S.scene.add(root); const f = m.frustumCulled, k = m.layers.mask, l = cam.layers.mask, vis = []; for (let o = m; o; o = o.parent) { vis.push([o, o.visible]); o.visible = true; } m.frustumCulled = false; m.layers.set(9); cam.layers.set(9); r.setRenderTarget(aside); r.render(S.scene, cam); r.setRenderTarget(null); cam.layers.mask = l; m.layers.mask = k; m.frustumCulled = f; for (const [o, q] of vis) o.visible = q; if (!p) root.removeFromParent(); }
  aside.dispose();
}
export async function room({ id, what, front, C, box, heavy, reach, S, H, r, cam }) {
  const far = await make(front, null, { street: 0, /* its yard reaches from the street to the back: only what the lens sees of it */ sections: 2.5 }); let near = null, full = false, job = null, off = null, on = null, t = 0, state = 0, d = 1e9;
  const stand = A => { if (on === A) return; if (off) { off(); off = null; } on?.root.removeFromParent(); on = A; if (A) { A.him = H; off = place(S, A, C.x, C.z, C.a); } S.heavy && (S.heavy[id] = [C.x, C.z, reach, ...(A === near && A ? heavy[0] : A ? heavy[1] : [0, 0])]); };
  const soon = () => d < ROOMS.soon, fill = () => job ||= (async () => {
    const A = await make(what, null, { street: 0 }); A.him = H; /* where it will stand: its people look for their places there */ A.root.position.set(C.x, S.ground(C.x, C.z), C.z); A.root.rotation.y = C.a; A.root.updateMatrixWorld(true); await A.fill?.(S); await warm(r, cam, S, A.root, soon); S.chip?.keep(A.root, () => d + 5); near = A; full = true; if (state === 2) stand(near); })().catch(e => { console.warn(id, e); job = null; });
  return { id, box, get A() { return near; }, get now() { return !on ? 'asleep' : on === far ? 'dozing' : 'awake'; }, get inside() { return !!near?.inside; }, get full() { return full; },
    awake() { state = 2; fill(); stand(full ? near : far); }, doze() { state = 1; stand(far); }, sleep() { state = 0; stand(null); },
    // the front goes on while it dozes; the rest thinks only when he is there
    step(dt) { if (on === near && near && !S.guests) among(S, [near], H, cam.position, dt); },
    always(dt, P) { d = Math.hypot(P.x - box.door[0], P.z - box.door[1]); if (d < ROOMS.make && !job && globalThis.CORNER) fill(); SHARE.rush[id] = !!job && !full && soon(); if (on) { t += dt; on.step(dt, t); } } };
}
