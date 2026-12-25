// Monsters for the vans to run into: a gnome, a stocking and a wreath lie about in the road. Far off each is its light version, and beyond FAR it is not drawn.
// const H = await pack(S, r, cam, H, q, id); dt = H.step(dt), like hunt()
import { hunt } from '../../monsters/hunt.js';
import { make } from '../../kit.js';
const FAR = 21, NEAR = 7, SPOTS = { gnome: [[.55, -19.5, .2], [-.8, -36, -.2], [.7, -9, .3]], stocking: [[-.8, -25.5, .6], [.9, -39, -.5], [-.6, -12, .4]], wreath: [[.7, -31.5, .3], [-.7, -42, .2], [.4, -15.5, -.3]] }, PLOUGH = { gnome: [[.55, -16.8, .2]], stocking: [[-.7, -22.2, .6]], wreath: [[.6, -28, .3]] };
export async function pack(S, r, cam, H, q, id, dz = 0) {
  const P = H.P, first = id === 'plough' ? await hunt(S, r, cam, H, new URLSearchParams('hunt=snowman')) : null, all = [];
  for (const n of ['gnome', 'stocking', 'wreath']) { const h = await hunt(S, r, cam, H, q, { id: n, spots: (id === 'plough' ? PLOUGH : SPOTS)[n].map(([x, z, a]) => [x, z + dz, a]) }), F = await make('monsters/' + n + '_far'); F.beast.setState('asleep'); F.step(0, 0); F.root.traverse(m => { m.userData.noShadow = true; }); F.root.visible = false; S.scene.add(F.root); all.push({ n, h, F: F.root, vis: true }); }
  return window.HUNT = { all, info: () => all.map(e => [e.n, e.h.info()]), step(dt) { if (first) dt = first.step(dt); for (const e of all) { dt = e.h.step(dt); const f = e.h.foe, D = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z), far = f.alive && f.pos.y > -50 && e.h.info().state === 'asleep' && D > NEAR; e.F.visible = far && D < FAR; if (e.F.visible) { e.F.position.copy(e.h.A.root.position); e.F.rotation.copy(e.h.A.root.rotation); } const vis = !far; if (vis !== e.vis) e.h.A.root.visible = e.vis = vis; } return dt; } };
}
