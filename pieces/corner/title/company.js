// Who waits under the sign: Santa, who has had enough milk, the snowman, whose eyes wander, and what lies about.
import * as T from 'three';
import { Build, INK } from '../build.js';
import { materials } from '../look.js';
import { eyes } from '../things.js';
import { bottle as milk } from '../../../assets/milkbottle.js';
const R = Math.random, HOME = [-5.02, .32, -11.1, .46, 1];
// 0 = drunk up
const bottle = (B, full = .7) => milk(B, { full, cap: 1 });
export function company(S, H) {
  // the snowman's eyes: new ones laid over the painted ones, the pupils on their own
  const M = materials(), W = new Build(), balls = []; eyes(W, (m, w) => { if (S.man.userData.bored) return; const b = new Build(), n = 10; b.poly(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + Math.PI * i / n; return [Math.cos(a) * w * .45, .02 + Math.sin(a) * w * .62, .005]; }), { c: 0x10120d, e: 1, ink: 0 }); const g = new T.Group(), k = new T.Group(); g.matrix.copy(m); g.matrixAutoUpdate = false; k.add(...b.meshes(M)); g.add(k); S.man.add(g); balls.push({ k, w }); }, .036); if (!S.man.userData.bored) S.man.add(...W.meshes(M));
  let at = 0, to = 0, wait = 7 + R() * 5; function look(dt) { wait -= dt; if (wait < 0) { if (to) { to = 0; wait = 9 + R() * 16; } else { to = 1; wait = 1.6 + R() * 1.9; } } at += (to - at) * (1 - Math.exp(-(to ? 5 : 3.2) * dt)); put(); } const put = () => balls.forEach(({ k, w }) => { k.position.x = w * (.12 - .56 * at); });
  // milk: a crate, three on the ground, one of them fallen over; a shovel nobody uses
  const B = new Build(), wood = { c: 0x9a7a52, t: 'wood', ink: .01 }; B.push(-.86, 0, .62, .32); for (const y of [.03, .17]) { B.box(-.27, .27, y, y + .1, .18, .205, wood); B.box(-.27, .27, y, y + .1, -.205, -.18, wood); for (const x of [-.27, .245]) B.box(x, x + .025, y, y + .1, -.18, .18, wood); } B.box(-.26, .26, .0, .02, -.19, .19, wood); [[-.17, .09, 0], [0, .09, .75], [.17, .09, 0], [-.17, -.09, .75], [.17, -.09, .4]].forEach(([x, z, f]) => { B.push(x, .065, z, x * 9); bottle(B, f); B.pop(); }); B.pop();
  /* the two that stand: a good step beside him, never under his open hand (there one looked as if it hung in the air), and each with its shadow */ for (const [x, z, f, ry] of [[1.06, .40, .35, .3], [.90, .62, 0, 0]]) { B.poly(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.2832; return [x + .035 + Math.cos(a) * .115, .009, z + .02 - Math.sin(a) * .075]; }), { c: 0x16231f, ink: 0 }); B.push(x, 0, z, ry); bottle(B, f); B.pop(); } B.push(-.12, .054, .72, 2.7, 0, Math.PI / 2 + .06); bottle(B, 0); B.pop();
  { const p = [], n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, r = .13 + .04 * Math.sin(a * 3 + 1) + .03 * Math.sin(a * 5); p.push([.10 + Math.cos(a) * r * 1.5, .012, .86 - Math.sin(a) * r]); } B.poly(p, { c: 0xd8cfb4, ink: 0 }); B.path([...p, p[0]], .012, INK, .002); }
  B.push(-.78, 0, -.62, .35, -.10, .12); { const p = (a, b, r, o) => { const g = new T.CylinderGeometry(r, r, b - a, 8); g.translate(0, (a + b) / 2, 0); B.add(g, { hull: 1, ink: 0, keepUV: [.2, b - a], ...o }); }; p(.36, 1.25, .022, { c: 0x8a6238, t: 'wood' }); B.push(0, 1.25, 0, 0, 0, Math.PI / 2); p(-.09, .09, .022, { c: 0x8a6238, t: 'wood' }); B.pop(); B.prism([[-.15, .0], [-.11, -.05], [.11, -.05], [.15, .0], [.15, .36], [.05, .41], [-.05, .41], [-.15, .36]], -.012, .012, { c: 0x7a7f74, t: 'metal', ink: .013 }); B.lump(0, -.03, .05, .36, .16, .28, 71, 10); } B.pop();
  const stuff = new T.Group(); stuff.add(...B.meshes(M)); S.scene.add(stuff);
  // Santa: the drunk clips he already has, and a constant slump on top (bones by name: another Santa works too)
  const bend = [['Spine', .08], ['Spine1', .07], ['Neck', -.06], ['Head', -.14]].map(([n, a]) => ({ b: H.B.bones['mixamorig_' + n], a, base: new T.Quaternion(), set: null })).filter(x => x.b), q = new T.Quaternion(), X = new T.Vector3(1, 0, 0); let slump = 1;
  return {
    stuff, place(x, z, yaw) { const y = S.ground(x, z), P = H.P; if (stuff.position.x === x && stuff.position.z === z) return false; P.pos.set(x, y, z); P.y = y; P.yv = 0; P.vel.set(0, 0, 0); P.yaw = yaw; stuff.position.set(x, y, z); return true; },
    // on an upright phone the snowman waits next to him, smaller and nearer, so that both fit whole; null = back by the porch
    man(m) { if (S.at && !S.solids.some(s => s.n === 'snowman')) return; const [x0, y, z0, yaw, k] = m || HOME, x = x0 + (S.at?.[0] || 0), z = z0 + (S.at?.[1] || 0); S.man.position.set(x, y, z); S.man.rotation.y = yaw; S.man.userData.bored ? S.man.scale.setScalar(k) : S.man.scale.set(1.04 * k, .88 * k, 1.04 * k); const s = S.solids.find(s => s.n === 'snowman'); s.x = x; s.z = z; s.r = 1.3 * k; s.y1 = 3.8 * k; },
    look(k) { to = at = k; wait = 9; put(); }, ease(k) { slump = k; },
    step(dt) { look(dt); for (const x of bend) { if (!x.set || !x.b.quaternion.equals(x.set)) x.base.copy(x.b.quaternion); x.b.quaternion.copy(x.base).multiply(q.setFromAxisAngle(X, x.a * slump)); x.set = (x.set || new T.Quaternion()).copy(x.b.quaternion); } H.B.root.updateMatrixWorld(true); },
  };
}
