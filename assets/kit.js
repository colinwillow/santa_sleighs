// The kit every asset is made with. An asset is one item of a set; it builds itself from named parts that can move on their own.
// How to write one: docs/areas/assets.md
import * as T from 'three';
import { Build } from '../pieces/corner/build.js';
import { U, materials } from '../pieces/corner/look.js';

export const SETS = ['street', 'yard', 'houses', 'home', 'diner', 'cars', 'monsters', 'weapons', 'finds'];
const sets = {}, mats = new Map();
export async function loadSet(name) { return sets[name] ||= import(`./${name}/index.js`).then(m => ({ name, items: [], ...m.default, base: new URL(`./${name}/`, import.meta.url).href })); }

// a set can bring one own picture atlas, 2048 x 2048 (same rules as pieces/corner/art/plates.webp); without one it uses the street's
async function materialsFor(set) {
  if (!mats.has(set.name)) mats.set(set.name, (async () => {
    const M = materials(); if (!set.plates) return M;
    const i = new Image(); i.src = new URL(set.plates, set.base).href; await i.decode();
    const x = new T.Texture(i); x.flipY = false; x.premultiplyAlpha = false; x.anisotropy = 4; x.minFilter = T.LinearMipmapLinearFilter; x.needsUpdate = true;
    for (const k of ['solid', 'cut']) M[k].uniforms = { ...U, uPl: { value: x } }; return M;
  })());
  return mats.get(set.name);
}

class Parts {
  constructor() { this.list = new Map(); this.solids = []; this.lights = []; this.spots = {}; }
  // a part that can move: its own origin (the hinge) at `at`, in the axes of `parent`
  part(name, o = {}) { if (this.list.has(name)) return this.list.get(name).B; const B = new Build(); this.list.set(name, { B, name, at: o.at || [0, 0, 0], rot: o.rot || [0, 0, 0], parent: o.parent, mat: o.mat || 'wood', hp: o.hp ?? 0 }); return B; }
  // what stops you, in the asset's own axes; `part` = it goes when that part moves away
  box(x0, x1, y0, y1, z0, z1, part) { this.solids.push({ x0, x1, y0, y1, z0, z1, part }); }
  round(x, z, r, y0, y1, part) { this.solids.push({ x, z, r, y0, y1, part }); }
  // a named place on it: seat, handle, muzzle, slot for a present ...
  spot(name, at, rot = [0, 0, 0], part) { this.spots[name] = { at, rot, part }; }
  light(at, reach, color, part) { this.lights.push({ at, reach, color, part }); }
}

// makes one: { root, parts, acts, act(name, on), step(dt, t), solids, spots, lights, tris, draws, item }
export async function make(set, id, opt = {}) {
  if (typeof set === 'string') set = await loadSet(set);
  const item = set.items.find(i => i.id === id); if (!item) throw new Error(`no asset ${set.name}/${id}`);
  const M = await materialsFor(set), P = new Parts(), got = item.build(P, opt) || {}, root = new T.Group(), parts = {}; let tris = 0, draws = 0;
  for (const p of P.list.values()) {
    const g = parts[p.name] = new T.Group(); g.name = p.name; g.position.set(...p.at); g.rotation.set(...p.rot, 'YXZ'); g.userData = { mat: p.mat, hp: p.hp };
    const c = p.B.count(); tris += c.solid + c.free + c.cut + c.hull + c.lines * .5; const ms = p.B.meshes(M).filter(m => m.geometry.attributes.position.count); draws += ms.length; if (ms.length) g.add(...ms);
  }
  for (const p of P.list.values()) (p.parent ? parts[p.parent] : root).add(parts[p.name]);
  // acts: { open: { time: .6, move(k, parts) } }  k runs 0..1 and back; ease and overshoot belong in move
  const acts = got.acts || {}, st = {}; for (const k in acts) { st[k] = { k: 0, to: 0 }; acts[k].move?.(0, parts); }
  const A = { item, root, parts, acts, state: st, solids: P.solids, spots: P.spots, lights: P.lights, tris: Math.round(tris), draws,
    act(n, on) { const s = st[n]; if (!s) return; s.to = on === undefined ? +!s.to : +on; acts[n].start?.(s.to, parts); },
    step(dt, t) { for (const k in st) { const s = st[k]; if (s.k !== s.to) { const d = dt / (acts[k].time || .6); s.k = s.to > s.k ? Math.min(s.to, s.k + d) : Math.max(s.to, s.k - d); acts[k].move?.(s.k, parts, t); } } got.step?.(dt, t, parts, st); } };
  return A;
}
