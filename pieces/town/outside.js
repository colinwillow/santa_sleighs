// THE WAY OUT OF THE TOWN without another page (street.html?town=3): Play Street runs west into a covered bridge (bridge.js), and behind the bend in it lies the back country (assets/road/areas/back_country.json, the same as ?country=1, turned by half and put where the bridge ends).
// Nothing is moved: he, his car, his bag and the camera just go on. In the bend, where neither end is in sight, the one land stops and the other goes on:
//   what is DRAWN depends on where the camera looks while it is in there: towards the far end the country, back towards the town the town. Never both
//   what COUNTS (ground, what stops him, people, cars) changes when he passes the middle
//   prepare(S)                      before the ground is laid: a road through the bank, S.ground
//   const X = outside(S, r, cam, H, TW);   X.before(dt) before H.step, X.step(dt) after it (TW.before, TW.step);  X.out = he is out there: nothing of the town goes on
import * as T from 'three';
import { U, LAMP } from '../corner/look.js';
import { CAM } from '../corner/santa/camera.js';
import { sounds } from '../../assets/cars/fly/sound.js';
import { shift } from '../../assets/cars/drive/seat.js';
import { BRIDGE, LONG, MID, way, along, bridge } from './bridge.js';
import { level } from './hills.js';
import { share } from '../corner/share.js';
import { DRIFT } from './plan3.js';
// load: so near the bridge the country is made, a little every picture (../corner/share.js), and from `soon` metres on it goes first; hang: only so near the bridge it is in the scene at all; air: how clear the night is out there, far: metres one sees; past: metres past the middle before it changes (and back); arch: metres from the end of the bridge to the arch; room: how far beside the middle still counts as inside
export const OUT = { load: 95, soon: 40, hang: 45, air: 105, far: 950, past: .6, arch: 13, room: BRIDGE.half + .5, near: 34, gone: 150, lamps: 3, lamp: 3.4, /* the eye: this high at most under the beams, it begins to sink so many metres before the mouth; seconds from the town's camera at the wheel to the open road's and back */ eye: 3.05, sink: 15, glide: 1.1 };
// the camera ducks under the beams, and goes over softly from one way of following a car to the other
function eyes(cam, him) {
  const off = new T.Vector3(), q0 = new T.Quaternion(), e0 = new Float32Array(16), last = { off: new T.Vector3(), q: new T.Quaternion(), e: new Float32Array(16) }, a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), own = new Float64Array(16); let t = 0, lent = false;
  // the lens is only lent for the picture: the car's camera reckons from what it finds in there, so it gets its own back before it goes on
  return { back() { if (!lent) return; lent = false; cam.projectionMatrix.fromArray(own); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }, go() { t = OUT.glide; off.copy(last.off); q0.copy(last.q); e0.set(last.e); }, step(dt) {
    const p = him(); if (t > 0) { t = Math.max(0, t - dt); const k = 1 - t / OUT.glide, w = k * k * (3 - 2 * k), e = cam.projectionMatrix.elements; cam.position.lerpVectors(a.copy(p).add(off), b.copy(cam.position), w); q.copy(cam.quaternion); cam.quaternion.copy(q0).slerp(q, w); cam.projectionMatrix.toArray(own); lent = true; for (const i of [0, 5, 8, 9]) e[i] = e0[i] + (e[i] - e0[i]) * w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    const c = cam.position; if (c.x < BRIDGE.at[0] + OUT.sink && c.x > -150) { const l = along(c.x, c.z), k = clamp(Math.min((l.s + OUT.sink) / (OUT.sink - 2), (LONG + 6 - l.s) / 5)), top = OUT.eye + (1 - k * k * (3 - 2 * k)) * 7; if (k > 0 && Math.abs(l.u) < OUT.room + 2 && c.y > top && Math.hypot(p.x - c.x, p.z - c.z) > 1) { a.copy(p); a.y += 1; b.copy(a).sub(c).normalize(); c.y = top; a.sub(c).normalize(); cam.quaternion.premultiply(q.setFromUnitVectors(b, a)); } }
    last.off.copy(c).sub(p); last.q.copy(cam.quaternion); last.e.set(cam.projectionMatrix.elements); } };
}
const inside = (x, z) => { if (x > BRIDGE.at[0] + 1 || x < -150) return null; const a = along(x, z); return a.s > -.2 && a.s < LONG + .2 && Math.abs(a.u) < OUT.room ? a : null; };
const nap = () => new Promise(requestAnimationFrame), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let X0 = null; export function prepare(S) {
  S.through = [[-100.5, BRIDGE.at[1], BRIDGE.half + .35]];
  const base = S.ground; S.ground = (x, z) => inside(x, z) ? .035 : X0?.out ? X0.A.at(x, z, X0.lev).y : base(x, z);
}
export function outside(S, r, cam, H, TW) {
  const { P, B, C } = H, PL = globalThis.PLACE, X = X0 = { out: false, d: 1e9, show: 'town', ready: false, lev: 1e9, A: null, home() { flip(false); } }, BR = bridge(S.mats); S.scene.add(BR.root); S.solids.push(...BR.solids);
  let step = false, root = null, L = null, RO = null, DS = null, moonless = null, job = null, gone = [], keep = null, T0 = 0, air = U.uAir.value, lit = false; const focus = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3(), lamp0 = new T.Vector3(), dir = new T.Vector3();
  // ---- the country, made while he is still in the town, a few milliseconds a picture
  const rest = () => share(X.d < OUT.soon);
  X.load = () => job ||= (async () => {
    const [{ area, turned }, { view }, { roam }, { moon, MOON, W }, { RIDES }] = await Promise.all([import('../../assets/road/area.js'), import('../../assets/road/view.js'), import('../../assets/road/roam.js'), import('../../assets/slope/land.js'), import('../../assets/road/rides.js')]), J0 = await (await fetch(new URL('../../assets/road/areas/back_country.json', import.meta.url))).json();
    // the end of its road comes to lie at the end of the bridge, and the road runs on into it as far as the bend
    const p = J0.roads.find(q => q.id === J0.gate.road).p, [ex, ez, ey] = p[p.length - 1], E = way(LONG), on = []; for (let s = LONG - 5; s > MID - 5; s -= 5) { const q = way(s); on.push([q.x, q.z, -.2]); /* under the boards */ } let far = 0; for (let i = 0, a = [E.x, E.z]; i < on.length; i++) { far += Math.hypot(on[i][0] - a[0], on[i][1] - a[1]); a = on[i]; }
    const A = X.A = area(turned(J0, { x: E.x + ex, z: E.z + ez, y: -ey }, on, far + OUT.arch - J0.gate.back)); { const at = A.at; /* the boards of the bridge lie over it */ A.at = (...q) => { const o = at(...q); if (q[0] > BRIDGE.at[0] || q[0] < -150) return o; const l = along(q[0], q[1]); if (l.s > 0 && l.s < LONG + 7 && Math.abs(l.u) < OUT.room) { /* no step at its end, or a car flies off it */ const k = clamp((LONG + 7 - l.s) / 14); o.y += (.035 - o.y) * k * k * (3 - 2 * k); o.ice = 0; } return o; }; } await nap(); Object.assign(X, { W, MOON, RIDES, moonless: null });
    root = X.root = new T.Group(); root.name = 'backcountry'; root.userData.keep = true; root.visible = false; const stage = X.stage = Object.create(S, { scene: { value: root } });
    L = X.L = await view(stage, A, { rest }); const snd = sounds(cam, {}, { thud: ['impact_thud_a_1.jxa', 'impact_thud_a_2.jxa'], clang: ['imp_metal_hit_03.jxa', 'imp_metal_hit_04.jxa'], snow: ['br_snow_1.jxa', 'br_snow_2.jxa', 'br_snow_3.jxa'] });
    RO = X.RO = roam(stage, A, L, H, cam, snd); /* only during his own step: whoever hangs something new onto his step meanwhile gets the plain one */ RO.on = () => X.out && step; for (const s of BR.solids) RO.add(s); const { dress } = await import('../../assets/road/dress.js'); await rest(); DS = X.DS = await dress(stage, A, L, { add: RO.add, solid: () => RO.fresh() }); await nap();
    // everything once through the graphics chip, a few things a picture
    S.scene.add(root); await Promise.race([r.compileAsync(root, cam, S.scene).catch(() => {}), new Promise(k => setTimeout(k, 4000))]); const aside = new T.WebGLRenderTarget(4, 4), list = []; root.traverse(m => { if (m.isMesh) list.push(m); });
    for (const m of list) { await rest(); const f = m.frustumCulled, k = m.layers.mask, l = cam.layers.mask, vis = []; for (let o = m; o; o = o.parent) { vis.push([o, o.visible]); o.visible = true; } m.frustumCulled = false; m.layers.set(9); cam.layers.set(9); r.setRenderTarget(aside); r.render(S.scene, cam); r.setRenderTarget(null); cam.layers.mask = l; m.layers.mask = k; m.frustumCulled = f; for (const [o, q] of vis) o.visible = q; }
    aside.dispose(); X.ready = true; })().catch(e => { console.warn('back country', e); X.broken = true; });
  // ---- which land is drawn
  const empty = new T.WebGLRenderTarget(4, 4, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: Object.assign(new T.DepthTexture(4, 4, T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) });
  r.setRenderTarget(empty); r.clear(); r.setRenderTarget(null);
  // no fir and no far house of the horizon stands in the bridge
  S.rim.updateMatrixWorld(true); S.rim.traverse(m => { const g = m.geometry?.attributes.position; if (!g || g.isInterleavedBufferAttribute) return; const I = m.geometry.index, n = I ? I.count : g.count, q = new T.Vector3(); let any = false; for (let i = 0; i + 2 < n; i += 3) { const id = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k), hit = id.some(k => { q.fromBufferAttribute(g, k).applyMatrix4(m.matrixWorld); if (q.x > BRIDGE.at[0] + 4 || q.x < -145) return false; const a = along(q.x, q.z); return a.s < LONG + 4 && Math.abs(a.u) < 6.5; }); if (hit) { any = true; for (const k of id) g.setXYZ(k, 0, -99, 0); } } if (any) g.needsUpdate = true; });
  const cars = () => [TW.car?.D, TW.CL?.D, TW.GT?.D, TW.PS?.own, ...[...(window.DEBUG?.mine?.values() || [])].map(m => m.D)].filter(Boolean), debug = D => [...(window.DEBUG?.mine?.values() || [])].some(m => m.D === D);
  function show(to) {
    if (to === X.show) return; X.show = to; if (to === 'out') { const mine = new Set([BR.root, root, B.root, H.life?.line, cam]); if (S.sack) mine.add(S.sack.D.root); if (window.ROGER?.root) mine.add(window.ROGER.root); for (const D of cars()) if (D.riding?.() || D.outside) mine.add(D.A.root);
      gone = S.scene.children.filter(o => !mine.has(o) && !o.userData.keep && o.material !== S.mats.sky && (o.isMesh || o.isPoints || o.isGroup || !o.isLight && o.children.length)); air = U.uAir.value; S.scene.remove(...gone); }
    else { S.scene.add(...gone); gone = []; U.uAir.value = air; C.lens(innerWidth, innerHeight); }
    root.visible = to === 'out'; level(to === 'out');
  }
  // ---- which land counts
  const snow = () => TW.car?.snow; let own = null, rides = null;
  function flip(out) {
    if (out === X.out) return; X.out = out; const D = window.DRIVE, on = D?.riding?.() ? D : null; if (on) { EY.go(); /* at the wheel nobody sets the lens anew, so the town's camera would go on from the one out there */ if (!out) H.C.lens(innerWidth, innerHeight); }
    if (out) {
      keep = { solids: S.solids.slice(), foes: S.foes, halls: CAM.halls.slice(), box: S.box, p: U.uP.value.map(q => q.clone()), c: U.uC.value.map(q => q.clone()), sh: U.uSh.value }; lamp0.copy(LAMP); S.solids.length = 0; S.foes = []; CAM.halls.length = 0; S.box = { x0: X.A.X0 + 12, x1: BRIDGE.at[0] + 12, z0: X.A.Z0 + 12, z1: X.A.Z1 - 12 }; for (const q of U.uP.value) q.set(-99, 0, 0, 1); U.uSh.value = empty.depthTexture; U.uMoon.value.set(X.MOON.x, X.MOON.y, X.MOON.z, 1); RO.fresh();
      if (on) { on.outside = true; own = car(on); const Q = X.RIDES[own.id]; if (Q && on.D) { rides = [on.D, on.D.fwd, on.D.acc]; on.D.fwd = Math.max(on.D.fwd, Q.top); on.D.acc = Q.acc; } }
    } else {
      RO.clear(); const left = S.solids.filter(s => !BR.solids.includes(s)); S.solids.length = 0; S.solids.push(...keep.solids); if (on) for (const s of left) if (!S.solids.includes(s)) S.solids.push(s); S.foes = keep.foes; CAM.halls.push(...keep.halls); S.box = keep.box; U.uP.value.forEach((q, i) => q.copy(keep.p[i])); U.uC.value.forEach((q, i) => q.copy(keep.c[i])); U.uSh.value = keep.sh; U.uMoon.value.w = 0; LAMP.copy(lamp0); X.W.uHd.value.w = 0; if (rides) { [rides[0].fwd, rides[0].acc] = rides.slice(1); rides = null; } S.ride = false; S.trail = 5; RO.me = null;
      // a car he left out there is brought back to the mouth of the bridge
      for (const D of cars()) if (D.outside) { D.outside = false; if (D !== on) shift(D, H, DRIFT.back); D.J.pos.y = 0; } own = null; PL?.shade();
    }
  }
  const NAMES = () => new Map([[TW.car?.D, 'plow'], [TW.CL?.D, 'coupe'], [TW.GT?.D, 'truck']]);
  const car = D => { const id = NAMES().get(D) || [...(window.DEBUG?.mine?.values() || [])].find(m => m.D === D)?.v.car || 'small', q = X.RIDES[id] || X.RIDES.small, k = { id, D, J: D.J, C: D.D || {}, high: q.high, long: q.long }; k.snow = RO.snowFor(k); return k; };
  // the snow every car in the town asks: out there it is the country's, in the bridge there is none
  { const wrap = s => { for (const n of ['ground', 'at', 'off', 'mark', 'pile', 'blade', 'step', 'show']) { const f = s[n]; if (!f) continue; s[n] = (...a) => { if ((n === 'ground' || n === 'at') && inside(a[0], a[1])) return n === 'at' ? 0 : .035; if (n === 'off' && a[0] < DRIFT.at[0] + 3 && a[0] > -150 && Math.abs(along(a[0], a[1]).u) < OUT.room) return 0; if (!X.out) return f(...a); return own ? own.snow[n](...a) : n === 'ground' ? S.ground(...a) : 0; }; } }; if (snow()) wrap(snow()); }
  const him = () => { const D = window.DRIVE; return D?.riding?.() && (D.J.state === 'drive') ? D.J.pos : P.pos; };
  const EY = eyes(cam, him);
  X.before = dt => { EY.back();
    T0 += dt; const p = him(), a = inside(p.x, p.z), d = Math.hypot(p.x - BRIDGE.at[0], p.z - BRIDGE.at[1]); X.d = d; if (!job && window.READY && d < OUT.load && !document.body.classList.contains('ttl')) X.load();
    if (X.ready) { const on = X.out || X.show === 'out' || d < OUT.hang; if (on !== !!root.parent) on ? S.scene.add(root) : root.removeFromParent(); }
    if (a) { if (!X.out && a.s > MID + OUT.past) { if (X.ready) flip(true); else { /* not made yet: he gets no farther for this moment */ const q = way(MID); p.x = q.x; p.z = q.z; const D = window.DRIVE; if (D?.riding?.()) D.J.v = Math.min(D.J.v, 0); else P.vel.set(0, 0, 0); } } else if (X.out && a.s < MID - OUT.past) flip(false); }
    else if (X.out && p.x > BRIDGE.at[0] + 6) flip(false); else if (!X.out && X.ready && p.x < BRIDGE.at[0] - 30) flip(true);
    if (!X.out) return false; const D = window.DRIVE, on = D?.riding?.() ? D : cars().find(D => D.riding?.()); if (on && own?.D !== on) { on.outside = true; own = car(on); } S.ride = !!on; S.trail = on ? 9 : 5; RO.me = on ? own : null; if (on) { RO.act = on.J; S.drive = on.J; if (window.DRIVE !== on) window.DRIVE = on; }
    focus.copy(on ? on.J.pos : P.pos); X.lev = focus.y + .6; RO.solid(focus.x, focus.z); LAMP.set(focus.x + X.MOON.x * 9, 10, focus.z + X.MOON.z * 9);
    for (const D of cars()) { if (!D.outside) continue; const q = D.J.pos, l = Math.hypot(q.x - focus.x, q.z - focus.z); D.A.root.visible = l < OUT.gone; if (D !== on && l > OUT.near) continue; if (!debug(D)) D.step(dt); if (D !== on && D.J.state === 'park') RO.R.stand(D.J, D.D || {}, D.A.root); } step = true; return true; };
  // ---- after his step and the camera's: the picture
  X.step = dt => {
    step = false; EY.step(dt);
    const c = cam.position, a = X.ready && inside(c.x, c.z), roof = a && c.y < BRIDGE.ridge + (X.show === 'town' ? 0 : 1); if (X.ready) { let to = X.out ? 'out' : 'town'; if (roof) { const q = way(clamp(a.s, 0, LONG)); cam.getWorldDirection(dir); to = dir.x * q.dx + dir.z * q.dz > 0 ? 'out' : 'town'; } show(to); }
    const p = him(), i = inside(p.x, p.z); if (i || roof) { lit = true; const near = BR.bulbs.slice().sort((e, f) => Math.abs(e[3] - (i ? i.s : a.s)) - Math.abs(f[3] - (i ? i.s : a.s))); for (let k = 0; k < OUT.lamps; k++) { U.uP.value[5 - k].set(near[k][0], near[k][1], near[k][2], OUT.lamp); U.uC.value[5 - k].set(1.6, 1.12, .6); } } else if (lit) { lit = false; if (X.out) for (const q of U.uP.value) q.set(-99, 0, 0, 1); else PL?.shade(); }
    if (X.show !== 'out') return; U.uAir.value = a ? air + (OUT.air - air) * clamp((a.s - 4) / (LONG - 8)) : OUT.air; const me = RO.me; if (!X.out) focus.copy(p); L.step(focus); const D = me?.D, W = X.W; if (me && me.J.state !== 'park') { v.set(0, .75, 2.2).applyMatrix4(D.A.root.matrixWorld); w.set(0, -.10, 1).transformDirection(D.A.root.matrixWorld); W.uHd.value.set(v.x, v.y, v.z, 1); W.uHv.value.copy(w); } else W.uHd.value.w = 0;
    RO.RU.step(dt, focus, cam, me ? Math.abs(me.J.v) : 0, RO.EYE.boost, me ? me.J.yaw : P.yaw); DS?.step(dt, focus, cam, T0, me); const e = cam.projectionMatrix.elements; if (Math.abs(e[2]) + Math.abs(e[6]) < 1e-6) { const nz = e[14] / (e[10] - 1); e[10] = -(OUT.far + nz) / (OUT.far - nz); e[14] = -2 * OUT.far * nz / (OUT.far - nz); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } };
  X.EY = EY; X.empty = empty.depthTexture; window.OUTSIDE = X; return X;
}
