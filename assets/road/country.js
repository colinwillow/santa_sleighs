// ?deer=1: the clearing with the herd (assets/deer), the same kind of page.
// street.html?country=1 (or ?country=<area>): a country made from one text file (areas/<name>.json) that he drives through with everything that has wheels, and the sleigh over it. A page of its own; how an area is written: docs/areas/road.md
import * as T from 'three';
import { menu, MENU } from '../../pieces/corner/menu.js';
import { U, LAMP, bakeShadow } from '../../pieces/corner/look.js';
import { LOOK, sharpen } from '../../pieces/corner/strips.js';
import { sharp } from '../../pieces/corner/sharp.js';
import { empty } from '../../pieces/corner/place/empty.js';
import { santa } from '../../pieces/corner/santa/index.js';
import { onMaterials } from '../kit.js';
import { EAR } from '../sound.js';
import { drive } from '../cars/drive/index.js';
import { fly } from '../cars/fly/index.js';
import { pool } from '../cars/fly/shots.js';
import { sounds } from '../cars/fly/sound.js';
import { moon, MOON, W } from '../slope/land.js';
import { area } from './area.js';
import { view } from './view.js';
import { hills } from './hills.js';
import { chase } from './chase.js';
import { rush } from './rush.js';
import { seat, seated } from '../cars/drive/seat.js';
// every car on open road: top speed (m/s), how quickly it gets there; high, long: metres, for the camera (chase.js). The rest of how it drives is its own
export const RIDES = { truck: { top: 14, acc: .5, high: 1.9, long: 4.4 }, coupe: { top: 17, acc: .55, high: 1.4, long: 4.9 }, plow: { top: 11, acc: .5, high: 1.8, long: 4.8 }, mail: { top: 13.5, acc: .55, high: 2.5, long: 4.6 }, icecream: { top: 12, acc: .5, high: 2.35, long: 4.6 }, tinker: { top: 12.5, acc: .55, high: 1.5, long: 4.6 }, small: { top: 15, acc: .6, high: 1.4, long: 3.6 } };
// near: within so many metres of him a parked car moves and is drawn whole, gone: beyond, not at all; solid: so far round him things stop him; air: how clear the night is; sky: how high the sleigh flies over the ground; rim: so far from the edge it comes about by itself; ahead: seconds it looks ahead for hills
const SEE = { near: 34, gone: 150, solid: 46, air: 105, sky: 42, far: 950, rim: 78, ahead: [0, .35, .7, 1.1, 1.5, 2] };
export async function page(q) {
  const shot = q.has('shot'), name = !q.has('country') ? 'clearing' : q.get('country') === '1' ? 'back_country' : q.get('country').replace(/\W/g, ''); if (!shot) menu(); const LD = shot ? null : (await import('../../pieces/corner/title/load.js')).loader({ title: false, starts: ['road'], santa: '' }); if (LD) await LD.files();
  const r = new T.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); r.outputColorSpace = T.LinearSRGBColorSpace; document.body.append(r.domElement); LOOK.soft = !shot && !navigator.webdriver;
  const SH = sharp(r, q), cam = new T.PerspectiveCamera(50, 1, .08, 400); let lens = null; SH.changed = () => { if (SH.whole) fit(); };
  function fit() { const w = innerWidth, h = innerHeight; let d = Math.min(q.has('dpr') ? +q.get('dpr') : devicePixelRatio || 1, 2); SH.fit(w, h, d); if (SH.step < d && SH.whole) d = SH.step; r.setPixelRatio(d); r.setSize(w, h, false); U.uPx.value.set(w * d, h * d, Math.max(.75, Math.min(w, h) * d / 1024)); lens?.(w, h); }
  // ---- the country
  const J = await (await fetch(new URL(`./areas/${name}.json`, import.meta.url))).json(), A = area(J), S = await empty(r); for (const o of [S.road, S.kerbs, S.rim]) S.scene.remove(o); for (const o of [...S.scene.children]) if (/^(snow|bank|kerbs|horizon|road)$/.test(o.name)) S.scene.remove(o); if (LD) await LD.step(.88);
  U.uAir.value = SEE.air; bakeShadow(r, new T.Scene()); onMaterials(M => { moon(M.solid); moon(M.cut); }); const L = view(S, A); if (LD) await LD.step(.91);
  // which level he is on: under the bridge or on it
  let level = 1e9; S.ground = (x, z) => A.at(x, z, level).y; const first = A.spots.find(s => s.what === J.row.spot), into = [Math.sin(first.yaw), Math.cos(first.yaw)], along = [into[1], -into[0]];
  const H = await santa(S, r, cam), P = H.P, C = H.C, M = H.M; lens = C.lens; if (LD) await LD.step(.95); const n = J.row.cars.length, put = i => { const u = (i - (n - 1) / 2) * J.row.step; return [first.x + along[0] * u, first.z + along[1] * u, first.yaw]; };
  // what stops him and the cars: only what is near is in the list
  const all = L.solids, own = new Set(); let sx = 1e9, sz = 1e9; const G = 24, grid = new Map(), key = (a, b) => a * 4096 + b, add = s => { const k = key(Math.floor(s.x / G), Math.floor(s.z / G)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }; all.forEach(add);
  const solid = (x, z) => { if (Math.hypot(x - sx, z - sz) < 9) return; sx = x; sz = z; for (let i = S.solids.length; i--;) if (own.has(S.solids[i])) S.solids.splice(i, 1); own.clear(); const R = Math.ceil(SEE.solid / G), a0 = Math.floor(x / G), b0 = Math.floor(z / G); for (let a = a0 - R; a <= a0 + R; a++) for (let b = b0 - R; b <= b0 + R; b++) for (const s of grid.get(key(a, b)) || []) { own.add(s); S.solids.push(s); } };
  // tyre tracks: the oldest go first
  const N = 420, marks = pool(S, new T.PlaneGeometry(.2, .46).rotateX(-Math.PI / 2), N, 3), last = [], m4 = new T.Matrix4(), qt = new T.Quaternion(), qy = new T.Quaternion(), one = new T.Vector3(), at = new T.Vector3(), up = new T.Vector3(0, 1, 0), nor = new T.Vector3(); { const c = new T.Color(.17, .26, .235); for (let i = 0; i < N; i++) marks.setColorAt(i, c); } let mi = 0, wi = 0;
  const mark = (get, x, z) => { const k = wi++ % 4, o = last[k] ||= { x: 1e3, z: 0 }, dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .55) return; const mx = x - dx / 2, mz = z - dz / 2, y = get(mx, mz); o.x = x; o.z = z; if (l > 3) return; nor.set(get(mx - .5, mz) - get(mx + .5, mz), 1, get(mx, mz - .5) - get(mx, mz + .5)).normalize(); qt.setFromUnitVectors(up, nor).multiply(qy.setFromAxisAngle(up, Math.atan2(dx, dz))); marks.setMatrixAt(mi = (mi + 1) % N, m4.compose(at.set(mx, y, mz).addScaledVector(nor, .045 + (mi % 7) * .0008), qt, one.set(1, 1, l / .46 * 1.06))); marks.instanceMatrix.needsUpdate = true; marks.visible = true; };
  const snowFor = me => { const o = {}, get = (x, z) => A.at(x, z, (me.J ? me.J.pos.y : 1e9) + .5, o).y; return { ground: get, at: (x, z) => { get(x, z); return o.ice ? 0 : o.r ? o.out > 0 ? .3 : .04 : .16; }, off: (x, z) => o.ice ? 0 : Math.max(0, A.off(x, z)) + 1.2, step() { }, pile() { }, blade: () => 0, show() { }, mark(x, z, yaw, a, b, d) { if (d === .19 || d > .11 || me.J !== act || R.air > .03) return; get(x, z); if (!o.ice) mark(get, x, z); } }; };
  // ---- his step and the camera's go through here, whatever cars are loaded later: what the last car put there is `move1`, `place1`
  const snd = sounds(cam, {}, { thud: ['impact_thud_a_1.jxa', 'impact_thud_a_2.jxa'], clang: ['imp_metal_hit_03.jxa', 'imp_metal_hit_04.jxa'], snow: ['br_snow_1.jxa', 'br_snow_2.jxa', 'br_snow_3.jxa'] }), R = hills(A, snd), EYE = chase(A, S, cam), RU = rush(S, A), cars = []; let act = null, me = null, inside = false, F = null, move1 = M.move, place1 = C.place; const was = { x: 0, y: 0, z: 0, v: 0 };
  const move = dt => { if (!me) return move1(dt); const p = me.J.pos; was.x = p.x; was.y = p.y; was.z = p.z; was.v = me.J.v; const w0 = me.J.wheel; if (!me.J.air) me.J.wheel = w0 * R.wheel(me.J); move1(dt); me.J.wheel = w0; R.move(me.J, me.C, dt, was); p.y = me.J.pos.y; if (me.J.state === 'drive') { P.pos.copy(p); P.y = p.y; } }, place = (p, dt) => { EYE.save(); place1(p, dt); R.look(cam, me?.J || null, dt, !!me && me.J.state !== 'out'); EYE.place(me, R, dt); };
  Object.defineProperty(M, 'move', { get: () => inside ? move : move1, set: f => { move1 = f; } }); Object.defineProperty(C, 'place', { get: () => inside ? place : place1, set: f => { place1 = f; } });
  // ---- the cars. LAMPS: the six painted lights belong to whoever he sits in
  // how far anything may go here; without it the jet car, off its wheels, is kept in the little street's box (coupefly.js go)
  S.box = { x0: A.X0 + 12, x1: A.X1 - 12, z0: A.Z0 + 12, z1: A.Z1 - 12 };
  const CARS = {}; for (const id in RIDES) CARS[id] = { }; const spare = () => { for (const v of U.uP.value) v.set(-99, 0, 0, 1); }, near = () => S.solids;
  async function car(id, i) { const [x, z, yaw] = put(i), k = { id, J: null, D: null, tris: 0 }, D = await drive(S, r, cam, H, q, { id, start: [x, z, yaw], snow: snowFor(k), all: near, wheel: 1, top: RIDES[id].top, acc: RIDES[id].acc, still() { }, light: /cone|fence_small/, gives: /^never$/ }); spare(); k.D = D; k.J = D.J; k.C = D.D || {}; k.high = RIDES[id].high; k.long = RIDES[id].long; k.J.pos.y = D.snow.ground(x, z); D.J.struck = (p, f) => { D.J.vl -= .4; D.thud(); }; cars.push(k); S.drive = D.J; return k; }
  async function sleigh(i) { const [x, z, yaw] = put(i); F = await fly(S, r, cam, H, { at: [x, z, yaw], which: 'sleigh2', gifts: false, town: { town: 1, all: near, off: (a, b) => Math.max(0, A.off(a, b)) }, still() { } }); spare(); const e = F.W.edge; F.W.edge = (p, a, b, c, o) => e(p, a, b, c, { high: A.at(p.x, p.z, p.y).y + SEE.sky }); const e2 = SEE.rim; Object.assign(F.W.range, { x0: A.X0 + e2, x1: A.X1 - e2, z0: A.Z0 + e2, z1: A.Z1 - e2 }); /* in the air it follows the hills: the floor is the highest ground on his way in the next two seconds */ const fl = F.W.floor; F.W.floor = (a, b) => { let y = fl(a, b); if (F.J.state === 'air') { const u = F.J.vel; for (const t of SEE.ahead) y = Math.max(y, A.at(a + u.x * t, b + u.z * t).y + 1.5); } return y; }; return F; }
  // Santa begins in front of the first car
  const i0 = Math.max(0, J.row.cars.indexOf(q.get('car') || J.row.first)); { const [x, z] = put(i0), a = [x + into[0] * 5.6 + along[0] * 1.6, z + into[1] * 5.6 + along[1] * 1.6]; P.pos.set(a[0], 0, a[1]); level = 1e9; P.y = P.pos.y = S.ground(a[0], a[1]); P.yaw = first.yaw + Math.PI; if (J.him) { P.pos.set(J.him[0], 0, J.him[1]); P.y = P.pos.y = S.ground(J.him[0], J.him[1]); P.yaw = J.him[2]; } solid(P.pos.x, P.pos.z); C.face(P.yaw + Math.PI - (J.him ? 0 : .35)); C.snap(P); }
  const order = J.row.cars.map((id, i) => [id, i]).sort((a, b) => Math.abs(a[1] - i0) - Math.abs(b[1] - i0)); const load = ([id, i]) => id === 'sleigh' ? sleigh(i) : car(id, i); if (!q.has('bare')) await load(order[0]);
  const dress = q.get('dress') === '0' ? null : await import('./dress.js').then(m => m.dress(S, A, L, { add, solid: () => { sx = 1e9; } })).catch(e => (console.warn(e), null));
  // ?deer=1, the clearing (areas/clearing.json, `herd`): five reindeer (assets/deer), and his weapons, for a shot in the air
  const HE = J.herd && !q.has('bare') ? await import('../deer/herd.js').then(m => m.herd(S, { at: J.herd.at, reach: J.herd.reach, range: J.herd.range, ground: (x, z) => A.at(x, z).y, near: (x, z) => { const l = [], a = Math.floor((x - 9) / G), b = Math.floor((z - 9) / G), a2 = Math.floor((x + 9) / G), b2 = Math.floor((z + 9) / G); for (let i = a; i <= a2; i++) for (let k = b; k <= b2; k++) { const g = grid.get(key(i, k)); if (g) l.push(...g); } return l; } })) : null; let ARM = null; if (HE && !shot && q.get('arm') !== '0') Promise.all([import('../weapons/arm.js'), import('../weapons/list.js')]).then(async ([m, { GUNS }]) => { const a = await m.arm(S, r, cam, H, new URLSearchParams('arm=' + (q.get('arm') || 'pistol'))); for (const k in GUNS) if (!GUNS[k].extra) a.own.add(k); ARM = a; }).catch(e => console.warn(e)); if (HE) EAR.at = cam.position;
  // ?country=1&deer=1: he lies on the roof of the green truck (assets/deer/ride.js)
  let LO = null; if (!J.herd && q.has('deer')) { const k = cars.find(k => k.id === 'truck'); if (k) { LO = await import('../deer/ride.js').then(m => m.load(S, k.D)).catch(e => (console.warn(e), null)); EAR.at = cam.position; } }
  // what stands far off is drawn in a simpler form, and changes over in dots (pieces/corner/afar.js)
  S.only = { truck: 10, coupe: 10, tinker: 9, plow: 9, mail: 9, icecream: 9, small: 10, sleigh2: 9 }; const AF = q.get('afar') === '0' ? null : await (await import('../../pieces/corner/afar.js')).afar(S, cam);
  // at the wheel he only passes the others: simple from a few metres on
  const WALK = { ...S.only }, RIDE = 2.5, plain = on => { for (const n in WALK) S.only[n] = on ? RIDE : WALK[n]; };
  // ---- one picture
  let T0 = 0; const v = new T.Vector3(), w = new T.Vector3(), focus = new T.Vector3();
  function lights(k) { if (!k || k.J.state === 'park') { W.uHd.value.w = 0; return; } const g = k.D.A.root; v.set(0, .75, 2.2).applyMatrix4(g.matrixWorld); w.set(0, -.10, 1).transformDirection(g.matrixWorld); W.uHd.value.set(v.x, v.y, v.z, 1); W.uHv.value.copy(w); }
  // through the arch he is on his way home: it gets dark, then the town
  let gone = 0; const G0 = J.gate && A.byId[J.gate.road], g0 = G0 && A.spot(G0, G0.len - J.gate.back); const home = p => { if (!g0 || gone || shot || (p.x - g0.x) * Math.sin(g0.yaw) + (p.z - g0.z) * Math.cos(g0.yaw) < 1 || Math.hypot(p.x - g0.x, p.z - g0.z) > 9 || Math.abs(p.y - g0.y) > 6) return; gone = 1; const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#0b1512;opacity:0;transition:opacity .7s;z-index:99'; document.body.append(d); d.offsetWidth; d.style.opacity = 1; if (!window.HALT) setTimeout(() => { location.href = J.gate.to + (me ? '&ride=' + me.id : ''); }, 800); };
  const flies = () => F && F.J.state !== 'park';
  function step(dt, blind) { const real = dt; if (H.F) dt = H.F.time(dt); T0 += dt; S.update(T0); me = cars.find(k => k.D.riding()) || null; if (me) act = me.J; S.calm = !!me || !!flies(); if (me) { S.drive = me.J; window.DRIVE = me.D; }
    focus.copy(me ? me.J.pos : flies() ? F.J.pos : P.pos); level = focus.y + .6; solid(focus.x, focus.z); LAMP.set(focus.x + MOON.x * 9, 10, focus.z + MOON.z * 9);
    for (const k of cars) { const p = k.J.pos, d = Math.hypot(p.x - focus.x, p.z - focus.z); k.D.A.root.visible = d < SEE.gone; if (k !== me && d < SEE.near) { k.D.step(dt); R.stand(k.J, k.C, k.D.A.root); } } if (F) { const d = Math.hypot(F.J.pos.x - focus.x, F.J.pos.z - focus.z); F.A.root.visible = d < SEE.gone; if (d < SEE.near) F.step(dt); }
    inside = true; try { H.step(dt, undefined, blind); } finally { inside = false; } if (H.after) H.after(dt); if (ARM && !me) ARM.step(dt); if (HE) HE.step(dt, P, cam.position); if (LO) LO.step(dt);
    L.step(focus); home(focus); lights(me); RU.step(real, focus, cam, me ? Math.abs(me.J.v) : flies() ? 12 : 0, EYE.boost, me ? me.J.yaw : flies() ? F.J.yaw : P.yaw); dress?.step(dt, focus, cam, T0, me); const e = cam.projectionMatrix.elements; if (Math.abs(e[2]) + Math.abs(e[6]) < 1e-6) { const nz = e[14] / (e[10] - 1); e[10] = -(SEE.far + nz) / (SEE.far - nz); e[14] = -2 * SEE.far * nz / (SEE.far - nz); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    if (window.EYE) window.EYE(cam, me); cam.updateMatrixWorld(); if (AF) { plain(!!me && me.J.state === 'drive'); AF.step(); } if (blind) return; SH.draw(S.scene, cam); }
  addEventListener('resize', fit); fit(); window.CORNER = window.COUNTRY = { HE, LO, AF, A, H, P, S, R, L, cars, cam, r, step, get F() { return F; }, get me() { return me; }, get gone() { return gone; }, dress, EYE, RU, eye: null, info: () => ({ ...r.info.render }), H1: H,
    // for pictures and tests: a car onto the road, s metres along it
    set(x, y, z, a, b, f = 50) { window.EYE = () => { cam.position.set(x, y, z); cam.rotation.set(b, a, 0, 'YXZ'); const h = .1 * Math.tan(f * Math.PI / 360), w = h * innerWidth / innerHeight; cam.projectionMatrix.makePerspective(-w, w, h, -h, .1, SEE.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }; }, play() { window.EYE = null; },
    car(id, road, s, u = 0) { const k = cars.find(k => k.id === id), o = A.spot(A.byId[road], s, u); k.J.pos.set(o.x, o.y, o.z); k.J.yaw = o.yaw; k.J.v = 0; R.J = null; k.D.snow.ground(o.x, o.z); return o; } };
  // &in=1: he comes out of the town at the wheel (pieces/town/pass.js), in through the arch
  if (q.get('in') === '1' && g0 && cars[0]) { const k = cars[0], [x, z] = [g0.x - Math.sin(g0.yaw) * 14, g0.z - Math.cos(g0.yaw) * 14], a = k.J; a.pos.set(x, A.at(x, z).y, z); a.yaw = a.face = g0.yaw + Math.PI; level = a.pos.y + 3; solid(x, z); k.D.snow.ground(x, z); k.D.step(1 / 60); if (seat(k.D, H, S)) for (let i = 0; i < 500 && !seated(k.D); i++) step(1 / 30, true); a.v = 5; }
  if (LD) await LD.step(.98); step(1 / 60); await Promise.race([r.compileAsync(S.scene, cam).catch(() => { }), new Promise(k => setTimeout(k, 6000))]); step(1 / 60);
  const { rescue } = await import('../use.js'); let then = performance.now(); if (!shot) (function loop(n) { requestAnimationFrame(loop); const ms = n - then, dt = Math.min(.1, Math.max(0, ms / 1000)); then = n; if (MENU.open || window.HALT) return; SH.tick(ms); try { step(window.WHEEL ? WHEEL.time(dt) : dt); } catch (e) { rescue(); (window.reportError || console.error)(e); } })(then);
  LOOK.play = true; setTimeout(sharpen, 1200); if (q.get('fps') !== '0' && !shot) import('../fps.js').then(m => m.counter(() => MENU?.open || document.body.classList.contains('ld'))); if (!shot) import('../sticks.js').then(m => m.sticks(H)).catch(() => { }); window.READY = 1; if (LD) LD.done();
  // the others come one after another while he already looks round
  if (!q.has('bare') && q.get('cars') !== '1') for (const o of order.slice(1)) { try { await load(o); } catch (e) { console.warn(o[0], e); } await new Promise(k => setTimeout(k, 60)); } window.ALLCARS = 1;
}
