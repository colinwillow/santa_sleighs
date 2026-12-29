// The kit every asset is made with. An asset is one item of a set; it builds itself from named parts that can move on their own.
// How to write one: docs/areas/assets.md
import { drift, spot } from './drift.js';
import * as T from 'three';
import { Build } from '../pieces/corner/build.js';
import { U, materials } from '../pieces/corner/look.js';
import { say, hum, soon, playing, addSounds, EAR } from './sound.js';
import { voice } from './voices.js';
import { sheet, LOOK } from '../pieces/corner/strips.js';
import { share } from '../pieces/corner/share.js';
import { pack, sections } from './pack.js';

export const SETS = ['street', 'yard', 'houses', 'homestreet', 'home', 'diner', 'club', 'guns', 'cars', 'monsters', 'snowmen', 'weapons', 'finds', 'junk', 'read', 'wear', 'summer', 'deer'];
export const LOOSE = { on: false };
const sets = {}, mats = new Map(), plates = new Map(); let patch = null;
export async function loadSet(name) { return sets[name] ||= import(`./${name}/index.js`).then(m => ({ name, items: [], ...m.default, base: new URL(`./${name}/`, import.meta.url).href })); }
// a page may change the materials before anything is made (the inventory's own light: studio.js)
export function onMaterials(f) { patch = f; }

// a set can bring one own picture atlas, 2048 x 2048 (same rules as pieces/corner/art/plates.webp); without one it uses the street's
// Everything shows a little of its own paint without any light (Colin's rule): that is in pieces/corner/look.js, U.uSelf = how much, for the street and all sets. One asset otherwise: self: 1.5 in its item (0 = none).
const own = (M, k) => { if (k !== 1) for (const n of ['solid', 'cut']) M[n].uniforms = { ...M[n].uniforms, uSelf: { get value() { return U.uSelf.value * k; } } }; };
// sets whose picture may come later than the first look (small things: papers, finds): plain cream until he can walk, then their own. Filled by the placing tool for a start in a town
export const LATE = new Set(); let cream = null;
export async function materialsFor(set, self = 1) {
  const key = (set.plates ? set.name : '') + '|' + self;
  if (!mats.has(key)) mats.set(key, (async () => {
    const M = materials(); patch?.(M); own(M, self); if (!set.plates) return M;
    // one picture per set, however many kinds of material look at it
    const src = new URL(set.plates, set.base).href; 
    if (LATE.has(set.name) && !LOOK.soft && !plates.has(src) && !window.READY) { cream ||= Object.assign(new T.DataTexture(new Uint8Array([214, 200, 164, 255]), 1, 1), { needsUpdate: true }); const u = { value: cream }; (async () => { while (!window.READY) await new Promise(k => setTimeout(k, 250)); if (!plates.has(src)) plates.set(src, sheet(src, u).then(() => u)); else u.value = (await plates.get(src)).value; })().catch(e => console.warn(e)); for (const k of ['solid', 'cut']) M[k].uniforms = { ...M[k].uniforms, uPl: u }; return M; }
    if (!plates.has(src)) { const u = { value: null }; plates.set(src, sheet(src, u).then(() => u)); } const x = await plates.get(src);
    for (const k of ['solid', 'cut']) M[k].uniforms = { ...M[k].uniforms, uPl: x }; return M;
  })());
  return mats.get(key);
}

// making something big while he plays: PAUSE.on = async () => { wait for the next frame when this one has had enough }. null = all at once
export const PAUSE = { on: null };
// without PAUSE.on: nothing waits before the first picture, and once he plays all builders together get one small share of a frame (pieces/corner/share.js)
// who: a name for all that is built for one thing (make's option `turn`), so that it can go before the rest
const rest = who => PAUSE.on ? PAUSE.on() : share(false, who);
class Parts {
  constructor() { this.list = new Map(); this.solids = []; this.lights = []; this.spots = {}; this.puts = []; this.panes = []; }
  // a part that can move: its own origin (the hinge) at `at`, in the axes of `parent`
  part(name, o = {}) { if (this.list.has(name)) return this.list.get(name).B; const B = new Build(); this.list.set(name, { B, name, at: o.at || [0, 0, 0], rot: o.rot || [0, 0, 0], parent: o.parent, mat: o.mat || 'wood', hp: o.hp ?? 0 }); return B; }
  // another asset standing in this one: put('radio', 'home/radio', { at, rot, s: size, parent: part name, opt }). Its actions become 'radio.open', its spots 'radio.seat'.
  // still: true = it never moves by itself: it is poured into part `parent` (or the first part) and costs no draws. Only for things of the same set, or of a set without own plates.
  put(name, what, o = {}) { this.puts.push({ name, what, at: [0, 0, 0], rot: [0, 0, 0], s: 1, opt: {}, ...o }); }
  // what stops you, in the asset's own axes; `part` = it stops you only while that part is where it rests (a closed door). n: 'roof' = he stands under it, the camera comes close
  // bump: 'knock' = when he runs against it, that action plays once by itself (0 to 1, then at rest again), at most once a second
  // bump: 'slide', then: 'plop' = the first time 'slide' goes on and stays on, every time after that 'plop' plays once
  box(x0, x1, y0, y1, z0, z1, part, n, o) { this.solids.push({ x0, x1, y0, y1, z0, z1, part, n, bump: o?.bump, then: o?.then }); }
  round(x, z, r, y0, y1, part, n, o) { this.solids.push({ x, z, r, y0, y1, part, n, bump: o?.bump, then: o?.then }); }
  // a named place on it: seat, handle, muzzle, slot for a present ...
  spot(name, at, rot = [0, 0, 0], part) { this.spots[name] = { at, rot, part }; }
  // a window somebody could stand behind: its middle, which way it looks, how wide and high, lit or dark. All of them are found again through near()
  pane(at, ry, w, h, lit) { this.panes.push({ at, ry, w, h, lit }); }
  // a painted patch of light. step() may dim it: lights[0].k = 0..1
  light(at, reach, color, part) { this.lights.push({ at, reach, color, part, k: 1 }); }
}

// pours one builder into another, moved by matrix m
function pour(D, S, m) {
  const v = new T.Vector3(), r = new T.Matrix3().getNormalMatrix(m), s = Math.cbrt(Math.abs(m.determinant())), all = (a, b) => { for (let i = 0; i < b.length; i++) a.push(b[i]); };
  const pos = (a, b, n = 3) => { for (let i = 0; i < b.length; i += n) { v.fromArray(b, i).applyMatrix4(m); a.push(v.x, v.y, v.z); if (n > 3) a.push(b[i + 3] * s); } }, nor = (a, b, k) => { for (let i = 0; i < b.length; i += 4) { v.fromArray(b, i).applyMatrix3(r).normalize(); if (k > 1) a.push(Math.round(v.x * k), Math.round(v.y * k), Math.round(v.z * k), 0); else a.push(v.x, v.y, v.z, 0); } };
  for (const k of ['solid', 'free', 'cut']) { pos(D[k].p, S[k].p); nor(D[k].n, S[k].n, 1); all(D[k].c, S[k].c); all(D[k].u, S[k].u); all(D[k].k, S[k].k); }
  pos(D.hull.p, S.hull.p); nor(D.hull.n, S.hull.n, 127); pos(D.L.a, S.L.a, 4); pos(D.L.b, S.L.b, 4); all(D.L.c, S.L.c); all(D.L.s, S.L.s);
}

// a big one is built in bites: its build is a generator (function*) that says `yield` between two pieces of work, and gives back what others give back at once (the club was 0.9 s in one go, Dec 29)
const built = async (g, who) => { if (typeof g?.next !== 'function') return g; for (;;) { const r = g.next(); if (r.done) return r.value; const w = rest(who); if (w) await w; } };
// first the plan: builders, and one empty group for every part, standing as it rests
async function plan(set, id, opt) {
  if (typeof set === 'string') { if (set.includes('/')) [set, id] = set.split('/'); set = await loadSet(set); }
  const item = set.items.find(i => i.id === id); if (!item) throw new Error(`no asset ${set.name}/${id}`);
  const who = opt?.turn; await rest(who); const P = new Parts(), got = await built(item.build(P, { ...item.opt, ...opt }), who) || {}, root = new T.Group(), parts = {}, acts = { ...got.acts }, kids = {}; root.name = id; root.userData.kit = 1; addSounds(set.name, set.sounds); for (const k in acts) { const w = item.says?.[k] || (/_far$|_light$/.test(id) ? null : voice(set.name, id, k)); if (w) acts[k] = { ...acts[k], says: w }; }
  await rest(who);
  for (const p of P.list.values()) { const g = parts[p.name] = new T.Group(); g.name = p.name; g.position.set(...p.at); g.rotation.set(...p.rot, 'YXZ'); g.userData = { mat: p.mat, hp: p.hp }; }
  for (const p of P.list.values()) (p.parent ? parts[p.parent] : root).add(parts[p.name]); for (const k in acts) acts[k].move?.(0, parts, 0); root.updateMatrixWorld(true);
  for (const q of P.puts) {
    await rest(who); const K = await plan(q.what, null, who ? { ...q.opt, turn: who } : q.opt), h = q.parent ? parts[q.parent] : root; K.root.position.set(...q.at); K.root.rotation.set(...q.rot, 'YXZ'); K.root.scale.setScalar(q.s); h.add(K.root); K.root.updateMatrixWorld(true); const m = K.root.matrixWorld, v = new T.Vector3(), yaw = Math.atan2(m.elements[8], m.elements[0]), at = a => v.set(...a).applyMatrix4(m).toArray();
    for (const n in K.P.spots) { const s = K.P.spots[n]; P.spots[q.name + '.' + n] = { at: at(s.at), rot: [s.rot[0], s.rot[1] + yaw, s.rot[2]] }; } for (const l of K.P.lights) { l.at = at(l.at); l.reach *= q.s; P.lights.push(l); }
    for (const w of K.P.panes) P.panes.push({ ...w, at: at(w.at), ry: w.ry + yaw, w: w.w * q.s, h: w.h * q.s });
    for (const s of K.P.solids) { const round = s.r != null, c = at([round ? s.x : (s.x0 + s.x1) / 2, 0, round ? s.z : (s.z0 + s.z1) / 2]), o = { y0: c[1] + s.y0 * q.s, y1: c[1] + s.y1 * q.s, n: s.n || K.item.id, bump: s.bump && q.name + '.' + s.bump, then: s.then && q.name + '.' + s.then, g: s.g || (s.part && K.parts[s.part]) }; P.solids.push(round ? { ...o, x: c[0], z: c[2], r: s.r * q.s } : { ...o, x: c[0], z: c[2], hx: (s.hx ?? Math.abs(s.x1 - s.x0) / 2) * q.s, hz: (s.hz ?? Math.abs(s.z1 - s.z0) / 2) * q.s, yaw: yaw + (s.yaw || 0) }); }
    if (q.still && !Object.keys(K.kids).length && (!K.set.plates || K.set === set)) { const to = q.parent || P.list.keys().next().value, inv = parts[to].matrixWorld.clone().invert(); for (const p of K.P.list.values()) pour(P.list.get(to).B, p.B, inv.clone().multiply(K.parts[p.name].matrixWorld)); h.remove(K.root); continue; }
    kids[q.name] = K; for (const k in K.acts) { const a = K.acts[k]; acts[q.name + '.' + k] = { ...a, near: a.near && ((e, s) => [e[0], e[2], a.near[2] * s])(at([a.near[0], 0, a.near[1]]), q.s), move: a.move && ((x, _, t) => a.move(x, K.parts, t)), again: a.again && (x => a.again(x, K.parts)), start: a.start && (x => a.start(x, K.parts)) }; }
  }
  return { set, item, P, got, root, parts, acts, kids };
}
async function mesh(D, all, who) {
  const M = await materialsFor(D.set, D.item.self); let tris = 0, draws = 0;
  for (const p of D.P.list.values()) { await rest(who); const c = p.B.count(); tris += c.solid + c.free + c.cut + c.hull + c.lines * .5; const ms = p.B.meshes(M).filter(m => m.geometry.attributes.position.count); draws += ms.length; all.push(...ms); if (ms.length) D.parts[p.name].add(...ms); }
  for (const k in D.kids) { const c = await mesh(D.kids[k], all, who); tris += c.tris; draws += c.draws; } return { tris, draws };
}

// what answers to things that happen in the street, in every street by itself: all that has windows, and the snowmen. near(scene, x, z, r) = those that stand in the scene within r metres
// the simple version of a house (id_far) has the windows of the real one
const known = [], panesOf = new Map(), know = A => { const id = A.item.id, far = id.endsWith('_far'); if (A.panes.length) panesOf.set(id, A.panes); else if (far) { const none = A.panes; Object.defineProperty(A, 'panes', { get: () => panesOf.get(id.slice(0, -4)) || none }); known.push(new WeakRef(A)); return; } if (A.panes.length || /^snow(_|m)/.test(A.item.id) && !/_far$/.test(A.item.id)) known.push(new WeakRef(A)); };
export function near(scene, x, z, r) { const out = []; for (let i = known.length - 1; i >= 0; i--) { const A = known[i].deref(); if (!A) { known.splice(i, 1); continue; } let o = A.root, on = o.visible; while (on && o.parent) { o = o.parent; on = o.visible; } if (!on || o !== scene) continue; const e = A.root.matrixWorld.elements; if (Math.hypot(e[12] - x, e[14] - z) < r) out.push(A); } return out; }

// makes one: { root, parts, acts, act(name, on), step(dt, t), solids, spots, lights, kids, tris, draws, item }.  make('street', 'bench', opt) or make('street/bench', null, opt)
export async function make(set, id, opt = {}) {
  const l = ready.get(keyOf(set, id, opt)); return l?.length ? l.shift() : fresh(set, id, opt);
}
// ahead('monsters/gnome', null, opt): makes one now, while nobody minds; the next make() of the same thing with the same options gets that one at once
const ready = new Map(), keyOf = (set, id, o) => typeof set !== 'string' || Object.values(o || {}).some(v => typeof v === 'function') ? null : (id ? set + '/' + id : set) + JSON.stringify(o || {});
export const waiting = () => [...ready.values()].flat();
export async function ahead(set, id, opt = {}) { const k = keyOf(set, id, opt), A = await fresh(set, id, opt); ready.has(k) ? ready.get(k).push(A) : ready.set(k, [A]); }
async function fresh(set, id, opt) {
  const D = await plan(set, id, opt), { item, P, root, parts, acts, kids } = D, all = [], { tris, draws } = await mesh(D, all, opt?.turn), st = {}; for (const k in acts) st[k] = { k: 0, to: 0 };
  let one = null, DF = null;
  // a child sees its own actions under its own names
  const steps = [], walk = (d, pre) => { if (d.got.step) { const own = {}; for (const k in d.got.acts || {}) own[k] = st[pre + k]; steps.push((dt, t) => d.got.step(dt, t, d.parts, own, d.P.lights)); } for (const k in d.kids) walk(d.kids[k], pre + k + '.'); }; walk(D, '');
  // once: true = a tap plays it once and it is at rest again, ready for the next time (not on and off)
  // acts: { open: { time: .6, move(k, parts, t) } }  k runs 0..1 and back; ease and overshoot belong in move
  const A = { item, got: D.got, set: D.set, root, parts, acts, state: st, solids: P.solids, spots: P.spots, panes: P.panes, lights: P.lights, kids, tris: Math.round(tris), draws, moving: false,
    // sounds (assets/sound.js): once; or every frame as long as something goes on
    say: (k, vol, rate) => say(root, k, vol, rate), hum: (k, vol, rate, tone, at) => hum(root, k, vol, rate, tone, at), soon: k => soon(root, k), playing: k => playing(root, k),
    act(n = Object.keys(acts)[0], on) { const s = st[n]; if (!s) return; if (acts[n].lasts && s.to && !on) { DF?.back(); return; } if (on === undefined && acts[n].once) return A.hit(n); s.once = false; s.to = on === undefined ? +!s.to : +on; acts[n].start?.(s.to, parts); },
    // plays an action once and is at rest again, without playing it backwards
    // a finger on it: the next action in turn. Left out: what starts by itself (near) and what only answers a knock (quiet); an act with `then` stays done and plays that one from then on
    tap() { const l = Object.keys(acts).filter(k => !acts[k].near && !acts[k].quiet); if (!l.length) return false; const n = l[A.taps = ((A.taps ?? -1) + 1) % l.length], c = acts[n], s = st[n]; if (c.once && s.k) return true; if (c.then && s.to) { if (s.k === 1) A.hit(c.then); } else A.act(n); return true; },
    hit(n) { const s = st[n]; if (!s || s.k || s.to) return false; A.act(n, 1); s.once = true; return true; },
    step(dt, t) { A.moving = false; let was0 = null, back0 = false; for (const k in st) { const s = st[k]; if (s.k !== s.to) { A.moving = true; if (DF) { was0 ||= DF.before(); if (s.to < s.k || (s.once && !acts[k].lasts && s.k + dt / (acts[k].time || .6) >= 1)) back0 = true; } const d = dt / (acts[k].time || .6); const was = s.k; s.k = s.to > s.k ? Math.min(s.to, s.k + d) : Math.max(s.to, s.k - d); for (const [at, name, vol, rate, back] of acts[k].says || []) if (name[0] === '~') continue; else if (back < 0 ? was > s.k && (at >= 1 ? was >= 1 : at < was && at >= s.k) : s.k > was && (at <= 0 ? was <= 0 : at > was && at <= s.k)) say(root, name, vol, rate); acts[k].move?.(s.k, parts, t); if (s.k === 1 && acts[k].lasts) { s.once = false; DF?.done(); } else if (s.once && s.k === 1) { s.once = false; if (DF) was0 = DF.before(); s.k = s.to = 0; acts[k].move?.(0, parts, t); } } } if (was0) DF.after(was0, back0); for (const k in st) if (st[k].k > 0) for (const [at, name, vol, rate, end = 1] of acts[k].says || []) if (name[0] === '~' && st[k].k >= at && st[k].k <= end) hum(root, name.slice(1), vol, rate); for (const f of steps) f(dt, t); one?.check(); A.lit?.(); A.stops?.(); } };
  // all parts in 1 to 4 draws, moving or not (pack.js). LOOSE.on = every part by itself, to compare
  await rest(opt?.turn); D.got.ready?.(A); await rest(opt?.turn); const whole = all.filter(m => m.parent), mine = opt.sections ? sections(whole, opt.sections) : whole, other = A.draws - all.length; one = LOOSE.on || opt.loose ? null : pack(root, mine); if (one) { const more = mine.filter(m => m.parent && m.layers.mask).length + Math.max(0, other); A.pack = one; Object.defineProperty(A, 'draws', { get: () => one.draws + more }); } DF = A.drift = drift(A, D, () => one?.check()); know(A); return A;
}

// its lights take the free places among the six the street can paint; lets go again with the function it returns
export function lamps(A) {
  A.root.updateMatrixWorld(true); const got = [], s = A.root.getWorldScale(new T.Vector3()).x;
  for (const l of A.lights) { const i = U.uP.value.findIndex(p => p.x < -90); if (i < 0) break; const v = new T.Vector3(...l.at).applyMatrix4(A.root.matrixWorld); U.uP.value[i].set(v.x, v.y, v.z, l.reach * s); got.push([i, l]); }
  A.lit = () => { for (const [i, l] of got) { if (l.follow) { const v = A.root.localToWorld(new T.Vector3(...l.at)); U.uP.value[i].x = v.x; U.uP.value[i].y = v.y; U.uP.value[i].z = v.z; } U.uP.value[i].w = Math.max(.001, l.reach * s), U.uC.value[i].set(l.color[0] * l.k, l.color[1] * l.k, l.color[2] * l.k); } }; A.lit(); return () => { for (const [i] of got) U.uP.value[i].set(-99, 0, 0, 1); A.lit = null; };
}

// stands it in the real street: on the ground at x, z, turned by yaw; what stops you goes into `S.solids` (S = what street() gives). Returns a function that takes it away again.
// The street's shadow is drawn only once: after placing, call bakeShadow (try.js shows how).
export function place(S, A, x, z, yaw = 0, o = {}) {
  const y = o.y ?? S.ground(x, z), c = Math.cos(yaw), n = Math.sin(yaw), list = [], q = new T.Quaternion(); A.root.position.set(x, y, z); A.root.rotation.y = yaw; S.scene.add(A.root); (S.here ||= new Set()).add(A); A.drift?.at(spot(A.item.id, x, z)); const dark = lamps(A);
  const lift = A.got.lay?.(S, A, x, z, yaw);
  for (const s of A.solids) { const r = s.r != null, b = s.hx != null, a = r || b ? s.x : (s.x0 + s.x1) / 2, d = r || b ? s.z : (s.z0 + s.z1) / 2, e = { x: x + c * a + n * d, z: z - n * a + c * d, y0: y + s.y0 - (s.y0 < .05 ? .5 : 0), y1: y + s.y1, n: s.n || A.item.id }; if (r) e.r = s.r; else { e.hx = b ? s.hx : Math.abs(s.x1 - s.x0) / 2; e.hz = b ? s.hz : Math.abs(s.z1 - s.z0) / 2; e.yaw = yaw + (s.yaw || 0); }
    const g = s.g || (s.part && A.parts[s.part]);
    // monsters open this one instead of walking round it (monsters/path.js)
    if (s.part === 'door' && A.acts?.open) e.door = A; if (A.leaves?.[s.part]) e.leaf = A.leaves[s.part];
    list.push({ e, g, bump: s.bump, then: s.then, s, wait: 0, p: g?.position.clone(), q: g?.quaternion.clone(), in: true }); S.solids.push(e); }
  const out = e => { const i = S.solids.indexOf(e); if (i >= 0) S.solids.splice(i, 1); };
  A.stops = () => { for (const l of list) if (l.g) { const rest = l.g.position.distanceTo(l.p) < .1 && l.g.quaternion.angleTo(l.q) < .3; if (rest !== l.in) { l.in = rest; rest ? S.solids.push(l.e) : out(l.e); } } };
  // who runs against a stop that has `bump`: how fast he came the frame before counts, the stop itself takes his speed away
  // an act with near: [x, z, r] (the asset's own axes) goes on while he is in that circle and off when he leaves
  const B = list.filter(l => l.bump), Z = Object.keys(A.acts).filter(k => A.acts[k].near).map(k => ({ k, on: false })), w = new T.Vector3(); let vx = 0, vz = 0;
  A.bumps = B.length || Z.length ? (P, dt) => { if (Z.length) { A.root.worldToLocal(w.copy(P.pos)); for (const z of Z) { const [x, d, R] = A.acts[z.k].near, on = Math.hypot(w.x - x, w.z - d) < R + (z.on ? .15 : 0); if (on !== z.on) { z.on = on; A.act(z.k, on); } } } for (const l of B) { const e = l.e, C = Math.cos(e.yaw || 0), N = Math.sin(e.yaw || 0), dx = P.pos.x - e.x, dz = P.pos.z - e.z; let nx = dx, nz = dz, gap; if (e.r != null) gap = Math.hypot(dx, dz) - e.r; else { const u = C * dx - N * dz, w = N * dx + C * dz, a = u - T.MathUtils.clamp(u, -e.hx, e.hx), b = w - T.MathUtils.clamp(w, -e.hz, e.hz); gap = Math.hypot(a, b); nx = C * a + N * b; nz = -N * a + C * b; } const d = Math.hypot(nx, nz) || 1, on = l.in && gap < .36 && P.pos.y < e.y1 && P.pos.y + 1.7 > e.y0; l.wait -= dt; if (on && !l.on && l.wait <= 0 && -(vx * nx + vz * nz) / d > 1 && (!l.then ? A.hit(l.bump) : A.state[l.bump].to ? A.state[l.bump].k === 1 && A.hit(l.then) : (A.act(l.bump, 1), true))) l.wait = 1; l.on = on; } vx = P.vel.x; vz = P.vel.z; } : null;
  // something that goes places by itself (a cart): roam({ A, P, S, dt, own, go, H }) from build() is called every frame; go(x, z, yaw, y, solid) stands it somewhere else, stops and all; own = its stops in S.solids
  // off the stage for a while, and back (pieces/town/shelf.js)
  let kept5 = null; A.root.userData.stops = on => { if (!on && !kept5) { kept5 = list.filter(l => S.solids.includes(l.e)); for (const l of kept5) out(l.e); } else if (on && kept5) { for (const l of kept5) if (!S.solids.includes(l.e)) S.solids.push(l.e); kept5 = null; } };
  const own = new Set(list.map(l => l.e)), go = A.go = (X, Zz, w, Y = S.ground(X, Zz), solid = true) => { const k = A.root.scale.x, C = Math.cos(w) * k, N = Math.sin(w) * k; A.root.position.set(X, Y, Zz); A.root.rotation.y = w; for (const l of list) { const s = l.s, a = s.r != null || s.hx != null ? s.x : (s.x0 + s.x1) / 2, d = s.r != null || s.hx != null ? s.z : (s.z0 + s.z1) / 2; l.e.x = X + C * a + N * d; l.e.z = Zz - N * a + C * d; l.e.y0 = Y + s.y0 * k - .5; l.e.y1 = Y + s.y1 * k; if (s.r == null) l.e.yaw = w + (s.yaw || 0); if (solid !== S.solids.includes(l.e)) solid ? S.solids.push(l.e) : out(l.e); } };
  A.roam = A.got.roam ? (P, dt, H) => A.got.roam({ A, P, S, dt, own, go, H }) : null;
  return () => { delete A.root.userData.stops; lift?.(); dark(); A.drift?.off(); S.here.delete(A); for (const k in A.leaves) S.leaves?.delete(A.leaves[k]); S.scene.remove(A.root); for (const l of list) out(l.e); A.stops = A.bumps = A.roam = A.go = null; };
}

// Once a frame, after Santa and the camera have moved, for everything that stands in the street: list = the assets, who = Santa: what santa() gives back (with it he can hold on to things, ride.js), or only his P (pos, vel; still: true = nobody walks there, only the walls are put back); eye = the camera's position.
// Walls of a room the camera stands behind go away (see.js), the street's own things and the falling snow are gone while he is in a room, and what he runs against answers (bump), what notices him is told where he is (A.meet(pos, eye), assets/diner/near.js), what minds monsters gets the street with S.foes (A.danger(S, P, dt), assets/diner/fight.js). Gives back true while he is in a room.
export function among(S, list, who, eye, dt) {
  const P = who.P || who, H = who.P ? who : null; EAR.at = eye; let room = false; S.peep = false; for (const A of list) { A.peeps = !!S.only; if (A.see?.(eye, P.pos, list.filter(q => q !== A).map(q => q.root))) { room = true; if (A.peep) S.peep = true; } if (P.still) continue; A.wade?.(P, dt); A.meet?.(P.pos, eye); A.bumps?.(P, dt); A.roam?.(P, dt, H); A.danger?.(S, P, dt); }
  const f = S.falling ||= S.scene.children.find(m => m.isPoints && m.renderOrder === 4) || {}; f.visible = !room;
  // the street's own things (all that street() built, up to its snowman; not the road, not the sky) are off the stage meanwhile. Off the stage, not `visible`: the street switches that itself every frame
  const own = S.own ||= S.man ? S.scene.children.slice(0, S.scene.children.indexOf(S.man) + 1).filter(m => m !== S.road && m.material?.side !== T.BackSide && m.renderOrder !== 3 && !m.isPoints) : [];
  if (S.indoors !== room) { S.indoors = room; if (own.length) S.scene[room ? 'remove' : 'add'](...own); } return room;
}
