// LIGHT AND MATERIAL OF A ROOM (docs/LIGHT.md), by data: a room says which lamps hang where and what its things are made of; the rest is the same everywhere.
//   const L = roomlook([A, K], { cells, lamps, ambient, self, split, floor, calm, matter, glow, key, hole }, { S, at: [x, z] })
//   L.step(on)   every step, on = he is in there or can look in;   L.set('bench', 0..1)   a lamp dimmer, off, on;   L.move('bench', [x, y, z])   a lamp that swings: its hard patch and its mirror go with it
//   L.lend('hang', [x, y, z, reach, strength, colour])   a lamp that is there for a while (a fridge, a cut scene), two at a time; null = gone. It gets a hard patch and a mirror
//   dim: { k: 1 }   an object of the room's own: all its lamps, painted light and mirrors times k, at once
// Before anything is packed. Costs: what is painted is painted once. While he is in the room its lamps stand in the place of the street's six patches (look.js, uLP), so no pixel does more than outside, and the floor's mirror is one draw, two triangles a lamp.
//   lamps: { id, at, color, reach, cone, k, pool: [reach, strength, colour], mirror: { w, k, c, h: [low, high], pull }, }
//     color, reach: the light painted into the things round it. cone = how wide it opens (metres across for each metre down): a pool with an edge on floor and wall. pool: the hard patch that also falls on him and on everybody else; the first four lamps with one get it
//   shine: [{ at: [x, z], h: [low, high], w, k, c, by }, ...]   what else stands on its head in the floor: a lit wall, a coloured bulb; by = the lamp it lives from
//   calm: [[/part/, how grey 0..1, how bright], ...]   shelves of small things go together and step back
//   matter: [[/part/, 'metal' | 'glass' | 'rubber' | 'floor' | 'dull'], ...]   without a line: tin and car paint are metal, what has gloss is glass, all else dull
//   glow: [[/part/, e => e], ...]   what shines of itself, dimmed or put out
import * as T from 'three';
import { U } from '../pieces/corner/look.js';
import { indoors, MATTER, KEYS, DARK } from './houses/roomlight.js';
import { wet } from './wet.js';
const LUM = [.3, .55, .15];
export function prepare(A, o) {
  A.root.traverse(m => { const g = m.isMesh && m.geometry.attributes; if (!g?.aK || !g.color) return; const n = m.parent.name, K = g.aK, C = g.color, w = o.matter?.find(q => q[0].test(n)), c = o.calm?.find(q => q[0].test(n)), e = o.glow?.find(q => q[0].test(n));
    for (let i = 0; i < K.count; i++) { const k = K.getX(i), shines = K.getY(i); if (k > 125) continue; if (k < 55 || w) K.setZ(i, MATTER[w ? w[1] : k === 2 || k === 8 ? 'metal' : K.getW(i) >= 50 ? 'glass' : 'dull']); if (e && shines) K.setY(i, Math.max(0, Math.min(255, Math.round(e[1](shines / 100) * 100)))); if (c && shines < 5) { const q = i * 4, a = C.array, y = a[q] * LUM[0] + a[q + 1] * LUM[1] + a[q + 2] * LUM[2]; for (let j = 0; j < 3; j++) a[q + j] = Math.min(255, (a[q + j] + (y * [1.02, .98, .84][j] - a[q + j]) * c[1]) * c[2]); } } });
}
export function roomlook(list, o, { S, at = [0, 0] }) {
  const L = o.lamps, by = Object.fromEntries(L.map((l, i) => [l.id, i])), k = L.map(l => l.k ?? 1), lent2 = new Map(), where = L.map(l => l.at.slice()), C = o.cells[0], [near, far, reach] = o.fine || [.38, 1.3, 1.25];
  // small pieces only where the edge of a pool runs, big ones in the dark
  const max = p => { for (const l of L) { if (!l.cone) continue; const dy = l.at[1] - p.y, r = Math.hypot(p.x - l.at[0], p.z - l.at[2]); if (dy > 0 && Math.abs(r - dy * l.cone) < reach) return near; } return far; };
  for (const A of list) { prepare(A, o); indoors(A, { cells: o.cells, doors: o.doors, lights: L.filter(l => l.color), ambient: o.ambient, self: o.self, max, look: 1, split: o.split.filter(n => A.parts[n]) })(); }
  const mir = [...L.filter(l => l.mirror).map(l => ({ at: [l.at[0], l.at[2]], h: [l.at[1] - .3, l.at[1]], w: .3, pull: 1.5, ...l.mirror, by: l.id, lamp: 1 }))  , ...(o.shine || []), ...[0, 1].map(() => ({ at: [0, 0], h: [1.2, 1.7], w: .34, pull: 1.4, c: 0xe8a040, spare: 1 }))], W = wet(S.scene, mir.map(m => ({ ...m, at: [m.at[0] + at[0], m.at[1] + at[1]], pull: m.pull ?? .8, k: m.k ?? 1 })), { y: (o.floor ?? .035) + .0034, room: 1, hole: o.hole && [o.hole.x0 + at[0], o.hole.x1 + at[0], o.hole.z0 + at[1], o.hole.z1 + at[1]] });
  W.mesh.name = 'roommirror'; W.mesh.visible = false; const pools = L.map((l, i) => l.pool ? i : -1).filter(i => i >= 0).slice(0, 4), SPARE = mir.length - 2, dim = o.dim || { k: 1 }; let was = false;
  const place = () => { (o.key || pools).slice(0, 2).forEach((n, j) => { const i = typeof n === 'string' ? by[n] : n; KEYS[j].value.set(where[i][0] + at[0], where[i][1], where[i][2] + at[1], k[i]); }); };
  const api = { lamps: L, W, mirror: W.mesh, open: false, hint: null,
    lend(n, h) { h ? lent2.set(n, h) : lent2.delete(n); },
    set(id, v) { k[by[id]] = v; }, move(id, p) { where[by[id]] = p; W.at(mir.findIndex(m => m.lamp && m.by === id), p[0] + at[0], p[2] + at[1]); },
    step(on) {
      if (on !== was) { was = on; W.mesh.visible = on; /* a hand wider than the walls, or they flicker between two sets of lamps */ U.uRm.value.set(C.x0 + at[0] - .12, C.x1 + at[0] + .12, C.z0 + at[1] - .12, C.z1 + at[1] + .12); U.uRk.value = on ? o.figures ?? .6 : 0; }
      if (!on) return; place(); W.hole(api.open);
      const lamp = (n, p, r, c, v) => { U.uLP.value[n].set(p[0] + at[0], p[1], p[2] + at[1], v > .01 ? r : .001); U.uLC.value[n].set(c[0] * v, c[1] * v, c[2] * v); };
      DARK.value = Math.max(.12, dim.k); for (let n = 0; n < 4; n++) { const i = pools[n]; if (i == null) { U.uLP.value[n].w = .001; continue; } const [r, v, c] = L[i].pool; lamp(n, where[i], r, c, v * k[i] * dim.k); }
      // something in the room wants to be seen, a fridge stands open, a scene brings its own: the last two places
      const more = [api.hint, ...lent2.values()].filter(Boolean); for (const n of [0, 1]) { const h = more[n]; if (h) { lamp(4 + n, h, h[3], h[5] || [1, .78, .44], h[4]); W.at(SPARE + n, h[0] + at[0], h[2] + at[1]); } else U.uLP.value[4 + n].w = .001; W.set(SPARE + n, h ? Math.min(1, h[4]) : 0); }
      mir.forEach((m, j) => { if (!m.spare) W.set(j, (m.by ? k[by[m.by]] : 1) * dim.k); });
    } };
  return api;
}
