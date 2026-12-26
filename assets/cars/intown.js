// Car and sleigh in a whole town (or on any other free ground: ?lot=1, a yard): they go wherever there is room, over the roads, through the snowbanks, across the yards. ?drive=... and ?fly=1 come through here, once the place stands.
// const V = await intown(S, r, cam, H, q); V.step(dt) once a frame before H.step; V.fight = what lies in the road to be run into
import { roadOff } from '../../pieces/corner/place/empty.js';
import { materials } from '../../pieces/corner/look.js';
import { Build } from '../../pieces/corner/build.js';
import * as T from 'three';
import { space } from './fly/space.js';
// what stands about in the whole town, loaded or not: x0, x1, z0, z1, how high
export const things = TN => (TN?.list || []).flatMap(g => g.items).filter(t => t.b && !t.gone && !t.out && t.top > .6 && Math.max(t.b[1] - t.b[0], t.b[3] - t.b[2]) < 18).map(t => [...t.b, t.top]);
export async function intown(S, r, cam, H, q) {
  const P = H.P, A = globalThis.PLACE, TN = A?.TN; let list = S.solids, n = -1, t = 0, far = [];
  // everything solid: what really stands there, and boxes for houses that are only pictures while he is fast
  let fast = null; const all = () => { const p = fast?.J.pos || P.pos; if ((t -= 1) < 0) { t = 12; far = TN?.squares.length > 1 ? TN.boxes(p.x, p.z, 26) : []; n = -1; } if (n !== S.solids.length) { n = S.solids.length; list = far.length ? S.solids.concat(far) : S.solids; } return list; };
  const still = stage => on => { stage.still = on; A.shade(); }, X = P.pos.x, Z = P.pos.z;
  // the nearest spot in the middle of a road before him, room for something long
  const spot = d => { let best = [X, Z - d, Math.PI], bc = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d, c = roadOff(x, z) * 3 + Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) + (S.solids.some(s => s.n !== 'edge' && Math.hypot(s.x - x, s.z - z) < 2.6 + (s.r ?? Math.max(s.hx, s.hz))) ? 5 : 0); if (c < bc) { bc = c; best = [x, z, a]; } } return best; };
  // up there one sees further: the town's edge, snow to the horizon, and the firs and roofs stand further back
  const horizon = () => { const B = S.box, M = materials(), far0 = 46, E = 420, F2 = new Build(), put = (x0, x1, z0, z1) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0, 4, 4); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, .74, (z0 + z1) / 2); F2.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 }); }, G = 72, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  // two rows of dark hills all round, behind the firs and roofs; the factory stands on them
  for (const [d, h, c, o] of [[92, 11, 0x31544a, 3], [84, 6.5, 0x2a4a40, 0]]) for (let k = 0; k < 4; k++) { F2.push(cx, 0, cz, -k * Math.PI / 2); const z = -((k % 2 ? B.x1 - B.x0 : B.z1 - B.z0) / 2 + far0 + d - 30), top = i => h * (.62 + .24 * Math.sin(i * 1.3 + k * 2 + o) + .14 * Math.sin(i * 2.9 + o)); for (let i = -14; i < 14; i++) F2.poly([[i * 18, -1, z], [i * 18 + 18, -1, z], [i * 18 + 18, top(i + 1), z], [i * 18, top(i), z]], { c, e: 1, ink: 0 }); F2.pop(); }
  { const z = B.z0 - far0 - 139, m = [[-95, -1], [-62, 5], [-40, 8.6], [-8, 9.4], [22, 8.7], [44, 6], [85, -1]]; for (let i = 1; i < m.length; i++) F2.poly([[cx + m[i - 1][0], -1, z], [cx + m[i][0], -1, z], [cx + m[i][0], m[i][1], z], [cx + m[i - 1][0], m[i - 1][1], z]], { c: 0x2a4a40, e: 1, ink: 0 }); }
  put(B.x0 - E, B.x1 + E, B.z0 - E, B.z0 - G); put(B.x0 - E, B.x1 + E, B.z1 + G, B.z1 + E); put(B.x0 - E, B.x0 - G, B.z0 - G, B.z1 + G); put(B.x1 + G, B.x1 + E, B.z0 - G, B.z1 + G); for (const m of F2.meshes(M)) if (m.geometry.attributes.position?.count) { m.userData.noShadow = 1; m.frustumCulled = false; S.scene.add(m); }
    S.rimAt?.({ x0: B.x0 - far0, x1: B.x1 + far0, z0: B.z0 - far0, z1: B.z1 + far0 }); return { x0: B.x0 - 10, x1: B.x1 + 10, z0: B.z0 - 10, z1: B.z1 + 10 }; };
  // the stretch of road with the most room round it, for the big one
  const wide = () => { const L = things(TN), B = S.box; let best = [...spot(6.1)], bc = -1e9; if (L.length) for (let x = X - 40; x <= X + 40; x += 1.5) for (let z = Z - 40; z <= Z + 40; z += 1.5) { if (x < B.x0 + 14 || x > B.x1 - 14 || z < B.z0 + 14 || z > B.z1 - 14 || roadOff(x, z) > .4) continue; let d = 8; for (const [x0, x1, z0, z1] of L) d = Math.min(d, Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0))); const along = roadOff(x, z - 8) + roadOff(x, z + 8) < roadOff(x - 8, z) + roadOff(x + 8, z), c = d - Math.hypot(x - X, z - Z) * .02; if (c > bc) { bc = c; best = [x, z, along ? Math.PI : Math.PI / 2]; } } return best; };
  if (q.has('drive')) {
    const { drive } = await import('./drive/index.js'), { town } = await import('./drive/snow.js'), id = q.get('drive') === '1' ? 'plough' : q.get('drive'), large = id === 'tinker' && q.has('big'), at = large ? wide() : spot(6.1), depth = { mail: .09, icecream: .09, small: .09, plough: .2, tinker: .17 }[id] ?? .2, stage = { A: null, dark: { visible: false }, still: true };
    // fences, letter boxes, snowmen, dustbins: no match for a car. They go over the way he drives, and stay down
    const LIGHT = /fence|postbox|letterbox|mailbox|snowman|bin\b|trash|crate|clothesline|flamingo|sled|barrel|drum|cone|hedge|gravestone|bench|sign_(?!post)/, down = [], ax = new T.Vector3(), knock = (s, J, fling, snd) => { if (!TN || s.n === 'edge' || s.n === 'house' || s.far || s.y1 - s.y0 > 3.4) return false; const A0 = TN.fell(s.x, s.z, LIGHT); if (!A0) return false; n = -1; const g = Math.sign(J.v), fx = Math.sin(J.yaw) * g, fz = Math.cos(J.yaw) * g; down.push({ g: A0.root, t: 0, q: A0.root.quaternion.clone(), ax: new T.Vector3(fz, 0, -fx), y: A0.root.position.y }); fling(s.x, .6, s.z, 9, fx * 2.5, 3, fz * 2.5, .09); snd.go(/snowman/.test(s.n) ? 'snow' : 'wood', .8, .9 + Math.random() * .2); snd.go('thud', .5); J.v *= .82; J.vp += .12 * g; A.shade(); return true; };
    const falls = dt => { for (const d of down) { if (d.t >= 1) continue; d.t = Math.min(1, d.t + dt * 2.6); const k = d.t * d.t, b = d.t > .8 ? Math.sin((d.t - .8) * 15.7) * .06 : 0; d.g.quaternion.setFromAxisAngle(ax.copy(d.ax), 1.48 * k - b).multiply(d.q); d.g.position.y = d.y + .06 * k; if (d.t >= 1) A.shade(); } };
    let floors = null, seen = 0; const bare = () => { if (!TN) return []; if (!floors || performance.now() - seen > 4000) { floors = TN.floors(); seen = performance.now(); } return floors; };
    const snow = town(S, depth, roadOff, bare); snow.step(Z - 4, X, true); const D = await drive(S, r, cam, H, q, { ...(large && { big: { things: () => things(TN), W: space(S, { town: 1, all, off: roadOff }) } }), id: large ? 'plow' : id, start: at, snow, all, knock, dz: Math.round(Z - 2), still: still(stage) }); stage.A = D.A; (S.hunts ||= []).push(stage); fast = D;
    if (large) { const R = horizon(); Object.assign(D.big.W.range, R); D.big.seat(); }
    const fight = !large && ['plough', 'mail', 'icecream', 'tinker'].includes(id) && q.get('hunt') !== '0' ? await (await import('./drive/pack.js')).pack(S, r, cam, H, q, id, Math.round(Z - 2)) : null; A.shade();
    return { D, fight, step(dt) { const on = D.riding(); if (A.extra) A.extra.car = on || Math.hypot(P.pos.x - D.J.pos.x, P.pos.z - D.J.pos.z) < 40 ? [D.A.tris + (D.big ? D.big.BG.tris : 0) + 7000 + (fight ? id === 'plough' ? 32000 : 15000 : 0), D.A.draws + 6 + (fight ? 10 : 0)] : null; snow.show(!S.indoors); falls(dt); D.A.root.visible = !S.indoors; D.step(dt); } };
  }
  const { fly } = await import('./fly/index.js'), stage = { A: null, dark: { visible: false }, still: true }, at = spot(6.6), F = await fly(S, r, cam, H, { at, town: { town: 1, all, off: roadOff }, still: still(stage) }); stage.A = F.A; (S.hunts ||= []).push(stage); fast = F;
  const elf = q.get('sleigh') === '2' && q.get('elf') !== '0' && q.get('santa') !== 'elf' ? await (await import('../../pieces/corner/people/beside.js')).company(S, F) : null;
  Object.assign(F.W.range, horizon()); A.shade();
  return { F, fight: null, step(dt) { if (A.extra) A.extra.car = [F.A.tris, F.A.draws]; F.A.root.visible = !S.indoors; F.step(dt); elf?.step(dt); } };
}
