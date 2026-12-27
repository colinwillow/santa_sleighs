// street.html?horde=1 (and the parking lot): many small quick ones from all sides that fall fast, now and then a big one.
// Never cramped: only so many go for him at the same time (turn), from different sides, at most two of them from behind, and those are heard before they strike (NERVE.warn in hunt.js); the others stand in a wide circle and wait for their turn. That way he sees who comes next.
// S.lot = { x, z, hx, hz, gates: [[x, z], ...] } is the free ground and where they come from; without it they come out of a circle around him.
import { Vector3 } from 'three';
import { make } from '../kit.js';
import { hunt } from './hunt.js';
import { clamp } from './rig.js';
import { FAR } from '../../pieces/corner/zones.js';
import { drops } from './drops.js'; import { got } from '../got.js';
// one comes out from behind something: the snow under it, and what it is made of. The nutcracker brings his own
const COMES = { gnome: ['ms_pot', .9, 1.2], present: ['ms_rustle', 1, 1], stocking: ['ms_nuts', 1, 1], wreath: ['ms_twigs', 1, 1], snake: ['ms_clink', 1, .8], snowman: ['ms_ice', 1, .8], tree: ['ms_root', 1, .9], puffer: ['ms_nylon', 1, 1] };
// how the small ones differ here from the ones in the street: quicker, weaker. hp: a quick blow takes 1, a real one 2, the end of a string 3. gun: seconds of steady fire
export const SMALL = {
  gnome: { shy: 0, v: 3.7, hp: 3, gun: .7, knock: 5.5 },
  stocking: { v: 2.7, hp: 3, gun: .7, knock: 5.5 },
  wreath: { v: 3.8, hp: 3, gun: .8, knock: 6 },
  present: { v: 3.3, hp: 4, gun: .9, knock: 6 },
};
const BIG = { nutcracker: { short: .7 }, snowman: {} };
// how many of each are ready, how many run about at most
export const POOL = { gnome: 7, stocking: 4, wreath: 3, present: 4 };
// most: so many run about at once. turn: so many go for him at the same time, back: of them from behind. circle: how far away the others wait. gap: seconds between two arrivals in each wave, the last number for all later ones. rest: quiet between two waves. near: the full model up to here, for so many at once. cookie, milk: every so many-th beaten one leaves it (a big one always a cookie). light: so many seconds after its end one is drawn as its simple version (also in night.js); not the stocking, its pattern would be missed
export const HORDE = { most: 16, turn: 5, /* while the nutcracker does one of his big things only so many of the others dare */ awed: 1, back: 2, circle: 4.6, gap: [.5, .4, .25, .2], rest: 5, near: 7, full: 3, cookie: 8, milk: 6, light: .15,
  // when it gets crowded. crowd: from so many at once (dead ones count) only `few` ones nearer than `close` are the full model; lying: so many dead small ones stay the usual time, the others sink after `soon` seconds; far, shell: beyond so many metres the houses go without thin lines and outlines (zones.js)
  crowd: 6, few: 2, close: 4.5, lying: 1, soon: .9, far: 12, shell: 5 };
// who comes, one after the other; after the last one it goes on from `again`, two more each time
const many = (g, s2, w, p) => { const L = [], n = { gnome: g, stocking: s2, present: p, wreath: w }; while (Object.values(n).some(x => x > 0)) for (const k in n) if (n[k]-- > 0) L.push(k); return L; };
export const WAVES = [
  many(4, 1, 0, 0),
  many(4, 2, 0, 2),
  many(7, 3, 2, 3),
  ['nutcracker', ...many(6, 3, 0, 3)],
  many(8, 5, 4, 5),
  ['snowman', ...many(6, 3, 0, 3)],
];
const again = 2;
export async function horde(S, r, cam, H, q) {
  const P = H.P, all = [], R = Math.random, big = id => id in BIG, most = +q.get('horde') > 1 ? +q.get('horde') : HORDE.most;
  async function one(id) { const e = { id, on: false, old: 0, dead: false }; e.h = await hunt(S, r, cam, H, q, { id, spots: [[0, -60, 0, 0]], opt: id === 'snowman' ? { lite: 1 } : undefined, hold: true, once: true, loose: true, unlit: true, kind: SMALL[id] || BIG[id], fell: () => { e.dead = true; e.old = 0; e.no = ++kills; } });
    const F = e.F = await make(`monsters/${id}_far`), A = e.h.A; F.beast.setState('asleep'); F.step(0, 0); F.root.traverse(m => { m.userData.noShadow = true; m.frustumCulled = false; }); F.root.visible = false; F.root.matrixAutoUpdate = false; S.scene.add(F.root); e.h.foe.feel.paint(F.meshes);
    const pairs = Object.keys(F.parts).filter(n => A.parts[n]).map(n => [F.parts[n], A.parts[n]]); e.pose = () => { A.root.updateMatrixWorld(true); for (const [f, a] of pairs) { f.matrixAutoUpdate = f.matrixWorldAutoUpdate = false; f.matrixWorld.copy(a.matrixWorld); } }; e.h.gone(); all.push(e); return e; }
  const wide = { from: FAR.from, shell: FAR.shell }; let packed = false;
  let kills = 0, n = -1, quiet = HORDE.rest - 1, queue = [], next = 0, round = 0; const DR = await drops(S, H), v = new Vector3(), who = [...new Set(WAVES.flat())].filter(id => !q.get('who1') || q.get('who1') === id); for (const id of who) for (let i = 0; i < (POOL[id] || 1); i++) await one(id);
  // where the next one comes from: far enough away, not where two came already
  // on open ground they come out from behind what stands there: a car, a dumpster, the camper; on the side he does not see
  const field = () => { if (S.lot || !q.has('lot') || !S.box) return; const B = S.box; S.lot = { x: (B.x0 + B.x1) / 2, z: (B.z0 + B.z1) / 2, hx: (B.x1 - B.x0) / 2 - 1.5, hz: (B.z1 - B.z0) / 2 - 1.5 }; }; const inside = (x, z, r = .55) => S.solids.some(s => { if (s.foe || s.y1 < .4 || s.y0 > 1.5) return false; const a = x - s.x, b = z - s.z; if (s.r != null) return Math.hypot(a, b) < s.r + r; const c = Math.cos(s.yaw || 0), m = Math.sin(s.yaw || 0); return Math.abs(c * a - m * b) < s.hx + r && Math.abs(m * a + c * b) < s.hz + r; });
  // no further than the map of ways reaches (path.js: 16 m round him). If there is nothing to hide behind: where the picture does not look
  const sees = (x, z) => { const e = cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14], l = Math.hypot(dx, dz) || 1; return (-dx * e[8] - dz * e[10]) / l > .8; }, open = (x, z) => { const L = S.lot; return Math.abs(x - L.x) < L.hx && Math.abs(z - L.z) < L.hz && !inside(x, z) && S.ground(x, z) < .6; };
  let seen = []; function behind(far) { const C = [], E = cam.matrixWorld.elements, add = (X, Z, w) => C.push([X, Z, w + 9 * seen.filter(p => Math.hypot(p[0] - X, p[1] - Z) < 5).length + R() * 4]);
    for (const s of S.solids) { if (s.foe || s.n === 'edge' || s.y1 < 1.1 || s.y0 > .6) continue; const x = s.x - E[12], z = s.z - E[14], l = Math.hypot(x, z) || 1; for (let d = .8; d < 5; d += .4) { const X = s.x + x / l * d, Z = s.z + z / l * d, D = Math.hypot(X - P.pos.x, Z - P.pos.z); if (D > 15) break; if (inside(X, Z)) continue; if (D > 7 && open(X, Z)) add(X, Z, Math.max(0, D - far - 3)); break; } }
    for (let i = 0; i < 12; i++) { const a = R() * 6.283, D = far + 1 + R() * 3, X = P.pos.x + Math.sin(a) * D, Z = P.pos.z + Math.cos(a) * D; if (open(X, Z) && !sees(X, Z)) add(X, Z, 5); }
    if (!C.length) return null; C.sort((a, b) => a[2] - b[2]); seen = [C[0], ...seen].slice(0, 5); return C[0]; }
  // he has run away from one: out of the picture it comes again from nearer by
  const lag = e => { const p = e.h.foe.pos; if (!S.lot || big(e.id) || p.y < -50 || Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 17 || sees(p.x, p.z)) return; const g = behind(9.5); if (g) e.h.fresh(g[0], g[1], Math.atan2(P.pos.x - g[0], P.pos.z - g[1])); };
  // in the lot it begins when he has taken a weapon, or gone some way
  let from = null; const ready = () => { if (!q.has('lot')) return true; field(); if (!S.lot) return false; from ||= { x: P.pos.x, z: P.pos.z, n: window.ARM?.own.size }; return n >= 0 || (window.ARM && from.n !== undefined && ARM.own.size > from.n) || Math.hypot(P.pos.x - from.x, P.pos.z - from.z) > 12; };
  let last = 0; const gate = far => { if (S.lot && !S.lot.gates) { const g = behind(far); if (g) return g; } const L = S.lot?.gates; if (L?.length) { const g = L.map((g, i) => [g, Math.hypot(g[0] - P.pos.x, g[1] - P.pos.z), i]).filter(g => g[1] > 5 && g[2] !== last), s = (g.length ? g : [[L[0], 0, 0]])[R() * Math.max(1, g.length) | 0]; last = s[2]; return s[0]; }
    for (let i = 0; i < 24; i++) { last += 2.4 + R() * .5; const D = far + R() * 3, x = clamp(P.pos.x + Math.sin(last) * D, -4.2, 4.2), z = P.pos.z + Math.cos(last) * D; if (Math.hypot(x - P.pos.x, z - P.pos.z) < 6 || S.ground(x, z) > .6 || S.solids.some(s => !s.foe && s.y1 > .5 && s.y0 < 1.5 && Math.hypot(x - s.x, z - s.z) < (s.r ?? Math.hypot(s.hx, s.hz)) + .5)) continue; return [x, z]; } return [0, P.pos.z - 12]; };
  const come = id => { const e = all.find(e => e.id === id && !e.on); if (!e) return false; const [x, z] = gate(big(id) ? 12 : 9.5); e.on = true; e.dead = false; e.old = e.sunk = 0; e.y0 = null; e.turn = false; e.h.fresh(x, z, Math.atan2(P.pos.x - x, P.pos.z - z)); if (COMES[id]) { got('snow', { root: e.h.A.root, rate: big(id) ? .7 : 1 }); e.h.A.say?.(...COMES[id]); } return true; };
  // whose turn it is, and where the others stand
  function turns(dt) { const L = all.filter(e => e.on && !e.dead); if (!L.length) return; v.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize(); for (const e of L) { const p = e.h.foe.pos, x = p.x - P.pos.x, z = p.z - P.pos.z; e.D = Math.hypot(x, z) || .01; e.a = Math.atan2(x, z); e.back = (x * v.x + z * v.z) / e.D < .15; }
    // who has struck or was struck goes back into the circle, now and then
    for (const e of L) if (e.turn) { const s = e.h.A.beast.state; if (s === 'attack') e.struck = true; else if (e.struck) { e.struck = false; e.turn = false; e.wait = 1 + R(); } } else e.wait = (e.wait || 0) - dt;
    // he has turned round: whoever is one too many behind him now and has not begun yet waits again
    let m = 0; for (const e of L) if (e.turn && e.back && ++m > HORDE.back && e.h.A.beast.state !== 'attack') { e.turn = false; e.wait = .3; }
    // their lights on the ground behind him together are as bright as one
    const B = L.filter(e => e.back); for (const e of L) e.h.foe.dim = e.turn ? 1 / Math.max(1, B.filter(x => x.turn).length) : 0;
    let k = L.filter(e => e.turn).length, b = L.filter(e => e.turn && e.back).length; const free = L.filter(e => !e.turn && (e.wait <= 0 || L.length <= HORDE.turn)), T = L.filter(e => e.turn), apart = e => Math.min(3.2, ...T.map(t => Math.abs(Math.atan2(Math.sin(e.a - t.a), Math.cos(e.a - t.a))))); const awe = L.some(e => e.h.foe.show), most1 = awe ? HORDE.awed + 1 : HORDE.turn; while (k < most1 && free.length) { let g = -1, bs = -99; free.forEach((e, i) => { if (e.back && b >= HORDE.back) return; const w = (big(e.id) ? 9 : 0) + apart(e) * 1.5 - e.D * .35 - (e.back ? .8 : 0); if (w > bs) { bs = w; g = i; } }); if (g < 0) break; const e = free.splice(g, 1)[0]; e.turn = true; T.push(e); k++; if (e.back) b++; }
    if (awe) { let n = 0; for (const e of T) if (!e.h.foe.show && ++n > HORDE.awed && e.h.A.beast.state !== 'attack') { e.turn = false; e.wait = .4 + R() * .4; } }
    // the circle: everybody at his own angle, apart from the next one
    const C = L.filter(e => !e.turn).sort((a, c) => a.a - c.a), gap = Math.min(.75, 6.283 / Math.max(1, C.length)); for (const e of L) if (e.turn) e.h.foe.ring = null; C.forEach((e, i) => { let a = e.a; const p = C[(i + C.length - 1) % C.length], m = C[(i + 1) % C.length]; if (C.length > 1) { const d1 = ((a - p.a) % 6.283 + 6.283) % 6.283, d2 = ((m.a - a) % 6.283 + 6.283) % 6.283; if (d1 < gap) a += (gap - d1) * .5; if (d2 < gap) a -= (gap - d2) * .5; } const q2 = e.h.foe.ring ||= { x: 0, z: 0 }, c = HORDE.circle + (i % 2) * .8; q2.x = P.pos.x + Math.sin(a) * c; q2.z = P.pos.z + Math.cos(a) * c; if (S.lot) { q2.x = clamp(q2.x, S.lot.x - S.lot.hx, S.lot.x + S.lot.hx); q2.z = clamp(q2.z, S.lot.z - S.lot.hz, S.lot.z + S.lot.hz); } });
  }
  return window.HORDE = { all, drops: DR, info: () => ({ n, kills, queue: queue.length, on: all.filter(e => e.on).map(e => `${e.id} ${e.dead ? 'dead' : e.h.info().state} ${e.h.info().D.toFixed(1)}${e.turn ? ' !' : ''}`) }), come,
    step(dt) { const real = dt; DR.step(dt); const busy = all.filter(e => e.on && !e.dead).length; turns(dt);
      if (!queue.length && !busy && ready()) { quiet += dt; if (quiet > HORDE.rest) { quiet = 0; n++; let w = WAVES[n]; if (!w) { w = WAVES[again + (n - WAVES.length) % (WAVES.length - again)]; round = 1 + ((n - WAVES.length) / (WAVES.length - again) | 0); w = [...w, ...Array.from({ length: Math.min(6, round * 2) }, () => ['gnome', 'stocking', 'present'][R() * 3 | 0])]; } queue = w.filter(id => who.includes(id)); next = 0; } }
      next -= dt; if (queue.length && next <= 0 && busy < most && !S.down) { const i = queue.findIndex(id => all.some(e => e.id === id && !e.on)); if (i >= 0 && come(queue[i])) { queue.splice(i, 1); next = HORDE.gap[Math.min(n, HORDE.gap.length - 1)] * (.7 + R() * .6); } }
      const near = all.filter(e => e.on).sort((a, b) => a.h.info().D - b.h.info().D); const thick = near.length >= HORDE.crowd, full0 = thick ? HORDE.few : HORDE.full, dead = near.filter(e => e.dead && !big(e.id)).sort((a, b) => a.old - b.old); if (thick !== packed) { packed = thick; FAR.from = thick ? HORDE.far : wide.from; FAR.shell = thick ? HORDE.shell : wide.shell; } near.forEach((e, i) => { dt = Math.min(dt, e.h.step(real)); const p = e.h.foe.pos;
        if (!e.dead) lag(e); if (e.dead) { const t0 = e.old; e.old += real; if (t0 < .4 && e.old >= .4 && (big(e.id) || e.no % HORDE.milk === 0 || e.no % HORDE.cookie === 0)) if (!big(e.id) && e.no % HORDE.milk === 0) DR.leave(p, { x: P.pos.x - p.x, z: P.pos.z - p.z }); else S.drop?.('cookie', { x: p.x, z: p.z }, { x: P.pos.x - p.x, z: P.pos.z - p.z });
          // the pieces lie there for a while, then the snow takes them
          const t2 = big(e.id) ? 6 : dead.indexOf(e) < HORDE.lying ? 2.6 : HORDE.soon; if (e.old > t2) e.sunk += real; const k = clamp(e.sunk); e.y0 ??= e.h.A.root.position.y; if (k > 0) e.h.A.root.position.y = e.y0 - k * k * 1.3; if (k >= 1) { e.on = false; e.h.gone(); e.F.root.visible = false; return; } }
        const D = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), full = !(e.dead && e.id !== 'stocking' && e.old > HORDE.light) && i < full0 && D < (thick ? HORDE.close : HORDE.near) + (e.full ? .5 : 0); e.full = full; if (!full) e.pose(); e.F.root.visible = !full; e.h.A.root.visible = full; }); return dt; } };
}
