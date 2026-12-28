// THE HILL BEHIND THE TOWN (street.html?town=3): the west road runs out through a gap in the bank, and right behind it the test slope falls away (assets/slope, the same run as ?slope=1). No other page, nothing to wait for.
// On foot he stays the Santa of the town, with everything he carries; the run is just ground that goes on. The hood lies at the top: stepping onto it = the ride, stepping off it = on foot again, wherever that is. Down there the hood brings him back up to the gap.
//   prepare(S) before the ground is laid      const D = downhill(S, r, cam, H, TW)   D.before(dt) before H.step (true = nothing of the town goes on), D.step(dt) after it
import * as T from 'three';
import { U, LAMP } from '../corner/look.js';
import { Build } from '../corner/build.js';
import { ground, mid, base, LAST } from '../../assets/slope/course.js';
// at: where metre 0 of the run lies in the town (x, y, z); gap: the way through the bank (x, z, half its width); from: metre of the run where its snow begins; wide: so far to each side the town's flat snow ends; hold: so near the gap the run is made; spot: where he stands when the hood has brought him back up (metres beside the run's middle, metre of the run)
export const DOWN = { at: [-78.5, .98, -100], gap: [-78.5, -83, 3.6], from: -13, wide: 47, side: 41, load: 80, after: 9, bit: 5, air: 95, far: 5200, away: 1.6, town: 78, still: 26, eye: .75, spot: [2.6, 1], veil: .22, hop: [2.7, 7] };
const [OX, OY, OZ] = DOWN.at, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, nap = () => new Promise(requestAnimationFrame);
// how far down the run a place in the town lies
const along = z => OZ - z;
export const CUT = { x0: OX - DOWN.wide, x1: OX + DOWN.wide, z0: -400, z1: OZ - DOWN.from - 6.5, h: 9, e: 0, hole: 1 };
// only lines for the net of the town's snow, so that it can follow the hill where the two overlap
export const SEAM = { x0: CUT.x0, x1: CUT.x1, z0: OZ - DOWN.from - 4.6, z1: OZ - DOWN.from - 2.3, h: 9, e: 0 };
export function prepare(S) {
  (S.through ||= []).push(DOWN.gap); const flat = S.ground;
  S.ground = (x, z) => { const s = along(z); if (s < DOWN.from - 3 || Math.abs(x - OX) > 90) return flat(x, z); const k = sm(DOWN.from - 3, DOWN.from + .5, s), y = OY + ground(x - OX, z - OZ); return k < 1 ? flat(x, z) * (1 - k) + y * k : y; };
}
export function downhill(S, r, cam, H, TW) {
  const { P, B, C } = H, off = new T.Vector3(OX, OY, OZ), v = new T.Vector3(), inv = new T.Matrix4(), D = window.DOWNHILL = { ride: false, out: false, ready: false };
  let still = null, live = null, L = null, X = null, W = null, MOON = null, HOOD = null, job = null, t0 = 0, T0 = 0, away = false, gone = [], air = null, dark = null, me = [], box = null, veil = null, hide = [], wait = 0;
  const sink = []; let works = null;
  // ---- the town's flat snow, its firs and houses far off make way
  const drop = (m, no) => { const g = m.geometry, a = g?.attributes.position; if (!a || a.isInterleavedBufferAttribute) return; const I = g.index, n = I ? I.count : a.count; let any = false; m.updateWorldMatrix(true, false); for (let i = 0; i + 2 < n; i += 3) { const id = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); let x = 0, z = 0; for (const k of id) { v.fromBufferAttribute(a, k).applyMatrix4(m.matrixWorld); x += v.x / 3; z += v.z / 3; } if (!no(x, z)) continue; any = true; for (const k of id) a.setXYZ(k, a.getX(id[0]), -99, a.getZ(id[0])); } if (any) a.needsUpdate = true; };
  S.rim.updateMatrixWorld(true); S.rim.traverse(o => { if (o.userData.rise) works = o; }); S.rim.traverse(m => { if (!m.isMesh) return; for (let o = m; o; o = o.parent) if (o === works) return; drop(m, (x, z) => Math.abs(x - OX) < 92 && z < -96); }); S.under.traverse(m => { if (m.isMesh) drop(m, (x, z) => Math.abs(x - OX) < 62 && z < CUT.z1 - 4); });
  // where the two snows overlap (the slope's edge is torn, assets/slope/land.js) the town's lies just under the other one
  S.scene.traverse(o => { if (o.name !== 'snow') return; o.traverse(m => { const a = m.geometry?.attributes.position; if (!m.isMesh || !a || a.isInterleavedBufferAttribute) return; let any = false; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); if (Math.abs(x - OX) > DOWN.wide + .1 || along(z) < DOWN.from - 2 || z < CUT.z1 - .1) continue; const y = S.ground(x, z) - (z < SEAM.z0 + .1 ? .7 : .05); if (a.getY(i) > y) { a.setY(i, y); any = true; } } if (any) a.needsUpdate = true; }); });
  // four logs across the gap, snow on their heads: he walks between them, no car does
  { const b = new Build(), z = DOWN.gap[1] - 1.2; [-2.7, -.9, .9, 2.7].forEach((u, i) => { const x = OX + u, y = S.ground(x, z), h = .86 + .09 * Math.sin(i * 2.3), n = .05 * Math.sin(i * 1.7 + 1); b.pipe([[x, y - .3, z], [x + n, y + h, z]], .17, { c: i % 2 ? 0x6b4630 : 0x5a3a28, t: 'wood', ink: .012 }, 9); b.lump(x + n, y + h - .02, z, .23, .13, .23, 40 + i, 9); S.solids.push({ x, z, r: .19, y0: y - .3, y1: y + h, n: 'log' }); }); const g = new T.Group(); g.name = 'logs'; g.add(...b.meshes(S.mats).filter(m => m.geometry.attributes.position?.count)); S.scene.add(g); }
  const rest = async () => { if (performance.now() - t0 > DOWN.bit) { await nap(); t0 = performance.now(); } };
  D.load = () => job ||= (async () => {
    const [LA, PA, HO] = await Promise.all([import('../../assets/slope/land.js'), import('../../assets/slope/page.js'), import('../../assets/slope/hood.js')]); ({ W, MOON } = LA); W.uEnd.value = OZ - DOWN.from; HOOD = HO; await nap(); t0 = performance.now();
    still = new T.Group(); still.name = 'downhill'; still.position.copy(off); live = new T.Group(); live.name = 'ride'; live.visible = false; still.updateMatrixWorld(true);
    L = await LA.land({ scene: still }, { from: DOWN.from, rest, sky: false }); L.near(-99); await nap();
    // his body is lent to it for a moment, so that it can learn how he stands; then he has it back as it was
    const bones = Object.values(B.bones), was = bones.map(b => [b.quaternion.clone(), b.position.clone()]), p = B.root.position.clone(), home = B.root.parent;
    X = await PA.ride({ r, cam, scene: live, L, B, I: H.I, q: new URLSearchParams(''), swing: H.swing, draw() {}, host: { at: off, place, off: down, again() {} } }); bones.forEach((b, i) => { b.quaternion.copy(was[i][0]); b.position.copy(was[i][1]); }); B.root.position.copy(p); B.root.rotation.set(0, P.yaw, 0); if (B.root.parent !== home) home.add(B.root); B.root.updateMatrixWorld(true);
    still.add(X.HD.root); live.position.copy(off); S.scene.add(still, live); still.updateMatrixWorld(true); D.X = X; D.L = L; await nap();
    await Promise.race([r.compileAsync(still, cam, S.scene).catch(() => {}), new Promise(k => setTimeout(k, 4000))]); await Promise.race([r.compileAsync(live, cam, S.scene).catch(() => {}), new Promise(k => setTimeout(k, 4000))]);
    const aside = new T.WebGLRenderTarget(4, 4), list = []; for (const g of [still, live]) g.traverse(m => { if (m.isMesh) list.push(m); }); t0 = performance.now();
    for (const m of list) { await rest(); const f = m.frustumCulled, k = m.layers.mask, l = cam.layers.mask, vis = []; for (let o = m; o; o = o.parent) { vis.push([o, o.visible]); o.visible = true; } m.frustumCulled = false; m.layers.set(9); cam.layers.set(9); r.setRenderTarget(aside); r.render(S.scene, cam); r.setRenderTarget(null); cam.layers.mask = l; m.layers.mask = k; m.frustumCulled = f; for (const [o, q] of vis) o.visible = q; }
    aside.dispose(); D.ready = true; })().catch(e => { console.warn('downhill', e); D.broken = true; });
  // ---- the ride
  const all = o => { live.position.copy(o); live.updateMatrixWorld(true); }, NIL = new T.Vector3();
  function place() { all(off); W.uHd.value.x += OX; W.uHd.value.y += OY; W.uHd.value.z += OZ; cam.position.add(off); cam.updateMatrixWorld(); P.pos.copy(B.root.position).add(off); P.y = P.pos.y; }
  // on the hood both hands are his own: the buttons of the street are put away
  { const st = document.createElement('style'); st.textContent = 'body.hoodride .gl.c,body.hoodride .use,body.hoodride .pl-g{display:none!important}'; document.head.append(st); } const bare = v => document.body.classList.toggle('hoodride', v);
  const step0 = H.step, hand0 = H.hand; H.hand = () => D.ride || !!hand0?.();
  H.step = (dt, free, blind) => { if (!D.ride) return step0(dt, free, blind); all(NIL); cam.position.sub(off); X.step(dt, blind); };
  function on() { TW.OUT?.EY.go(); D.ride = true; bare(true); away = false; live.visible = true; live.add(B.root, X.HD.root); B.hide(false); B.ghost(0); if (S.sack) { hide.push(S.sack.D.root); S.scene.remove(S.sack.D.root); } P.vel.set(0, 0, 0); cam.aspect = innerWidth / innerHeight; H.I.chain = true; X.top(); all(NIL); }
  // he hops off to the side; from here on he is the Santa of the town again
  function down(O, view) {
    const a = X.R.a; TW.OUT?.EY.go(); D.ride = false; bare(false); away = false; live.visible = false; all(off); still.add(X.HD.root); still.updateMatrixWorld(true); S.scene.add(B.root, ...hide.splice(0));
    P.pos.copy(O.p).add(off); P.pos.y += .2; P.y = P.pos.y; P.yaw = a + Math.PI / 2; Object.assign(P, { grounded: false, air: .1, jumps: 1, jumpT: 0, jumpBuf: 0, flip: null, slideT: 0, rollT: 0, frollT: 0, evade: null, face: null }); P.vel.set(Math.cos(a) * DOWN.hop[0], DOWN.hop[1] * .5, Math.sin(a) * DOWN.hop[0]); B.root.rotation.set(0, P.yaw, 0); B.model.position.set(0, 0, 0); B.model.rotation.set(0, 0, 0); H.I.chain = false; H.I.flick = null; C.lens(innerWidth, innerHeight); C.face(-view); C.snap(P); }
  // up again: his hood lies at the top once more, he stands beside it, the town behind him
  function up() { if (veil) return; veil = document.createElement('div'); veil.style.cssText = `position:fixed;inset:0;z-index:3;pointer-events:none;background:#cfc6aa;opacity:0;transition:opacity ${DOWN.veil}s`; document.body.append(veil); requestAnimationFrame(() => { veil.style.opacity = 1; }); setTimeout(() => { lies(); const x = OX + mid(DOWN.spot[1]) + DOWN.spot[0], z = OZ - DOWN.spot[1]; P.pos.set(x, S.ground(x, z), z); P.y = P.pos.y; P.vel.set(0, 0, 0); P.yaw = 0; C.face(-Math.PI); C.snap(P); away = false; veil.style.opacity = 0; setTimeout(() => { veil.remove(); veil = null; }, DOWN.veil * 1000); }, DOWN.veil * 1000 + 30); }
  // the hood back at the top, as it waits for him
  function lies() { X.top(); X.O.p.copy(X.R.pos); const h = X.HD.root, x = X.R.pos.x, z = X.R.pos.z, n = new T.Vector3(ground(x - .5, z) - ground(x + .5, z), 1, ground(x, z - .5) - ground(x, z + .5)).normalize(), f = new T.Vector3(0, 0, -1).addScaledVector(n, n.z).normalize(), l = new T.Vector3().crossVectors(n, f); h.matrix.makeBasis(l, n, f).setPosition(x, ground(x, z) + .03, z); h.matrixWorldNeedsUpdate = true; still.add(h); still.updateMatrixWorld(true); }
  // ---- which land is drawn: far enough down nothing of the town
  function show(town) { if (town === !gone.length) return; if (!town) { const mine = new Set([still, live, B.root, H.life?.line, cam, S.sack?.D.root, window.ROGER?.root]); gone = S.scene.children.filter(o => !mine.has(o) && o.material !== S.mats.sky && (o.isMesh || o.isPoints || o.isGroup || !o.isLight && o.children.length)); S.scene.remove(...gone); } else { S.scene.add(...gone); gone = []; } }
  // ---- what stops him near him: trunks, rocks, the hood
  function around() { for (const s of me) { const i = S.solids.indexOf(s); if (i >= 0) S.solids.splice(i, 1); } me = []; const x = P.pos.x - OX, z = P.pos.z - OZ, k = Math.floor(-z / 20); for (const i of [k - 1, k, k + 1]) for (const o of X.R.box.get(i) || []) if (Math.hypot(o.x - x, o.z - z) < 9 && -o.z > DOWN.from + 6) me.push({ x: o.x + OX, z: o.z + OZ, r: o.r, y0: OY + ground(o.x, o.z) - 1, y1: OY + o.y1, n: o.n }); const e = X.HD.root.matrixWorld.elements; if (Math.hypot(e[12] - P.pos.x, e[14] - P.pos.z) < 12) me.push({ x: e[12], z: e[14], yaw: Math.atan2(e[8], e[10]), hx: HOOD.HALF.w - .1, hz: HOOD.HALF.l - .1, y0: e[13] - .3, y1: e[13] + HOOD.TOP, n: 'hood' }); S.solids.push(...me); }
  D.before = dt => {
    T0 += dt; const p = P.pos, s = along(p.z), d = Math.abs(p.x - OX), near = Math.hypot(p.x - DOWN.gap[0], p.z - DOWN.gap[1]); if (!job && window.READY && (near < DOWN.load || TW.OUT && (TW.OUT.ready || TW.OUT.broken) && (wait += dt) > DOWN.after)) D.load(); if (!still) { if (s > DOWN.from - 1 && d < 30) { p.z = OZ - DOWN.from + 1; P.vel.z = Math.max(0, P.vel.z); } return false; }
    if (!D.ready) { if (s > DOWN.from - 1 && d < 30) { p.z = OZ - DOWN.from + 1; P.vel.z = Math.max(0, P.vel.z); } return false; }
    if (D.first === undefined) { D.first = 1; lies(); }
    const here = s > DOWN.from - 6 && d < 60; if (!D.ride) { if (here) { around(); if (s > 2) { p.x = OX + Math.min(DOWN.side, Math.max(-DOWN.side, p.x - OX - mid(s))) + mid(s); if (s > LAST - 70) p.z = OZ - (LAST - 70); } const h = X.HD.root.matrixWorld; v.setFromMatrixPosition(h); if (Math.hypot(v.x - p.x, v.z - p.z) > DOWN.away) away = true; if (away && P.grounded && !veil) { v.copy(p).applyMatrix4(inv.copy(h).invert()); if (Math.abs(v.x) < HOOD.HALF.w + .1 && Math.abs(v.z) < HOOD.HALF.l + .1 && Math.abs(v.y) < .5) { if (-h.elements[14] + OZ > 40) up(); else on(); } } } else if (me.length) { for (const o of me) { const i = S.solids.indexOf(o); if (i >= 0) S.solids.splice(i, 1); } me = []; } }
    // his light: the lamps of the town up to the gap, then the moon over the mountains
    const moon = D.ride || here && s > DOWN.from + 5; if (moon !== !!dark) { if (moon) { dark = U.uSh.value; for (const q of U.uP.value) q.set(-99, 0, 0, 1); U.uSh.value = TW.OUT.empty; U.uMoon.value.set(MOON.x, MOON.y, MOON.z, 1); } else { U.uSh.value = dark; dark = null; U.uMoon.value.w = 0; W.uHd.value.w = 0; window.PLACE?.shade(); } } if (moon) LAMP.set(p.x + MOON.x * 9, p.y + 10, p.z + MOON.z * 9);
    D.out = D.ride || here && s > DOWN.still; return D.out; };
  D.step = dt => {
    if (!D.ready) return; const c = cam.position, s = along(c.z), d = Math.abs(c.x - OX), here = s > DOWN.from - 14 && d < 70;
    // on foot the lens never goes into the hill behind him
    if (!D.ride && s > DOWN.from) { const y = S.ground(c.x, c.z) + DOWN.eye; if (c.y < y) { const p = P.pos, a = Math.atan2(c.y - p.y - 1.2, Math.hypot(c.x - p.x, c.z - p.z)); c.y = y; const b = Math.atan2(y - p.y - 1.2, Math.hypot(c.x - p.x, c.z - p.z)); cam.rotateX(-(b - a)); cam.updateMatrixWorld(); } }
    if (!X) return; L.near(D.ride ? X.R.s : s, here || D.ride ? 1e9 : 95, 40); show(!(D.ride || here) || s < DOWN.town); const k = sm(DOWN.from - 24, DOWN.from + 4, s) * (d < 60 || D.ride ? 1 : 0); L.far.visible = k > 0; L.far.position.y = -(1 - k) * 420; if (works) { works.position.y = -70 * k; works.visible = k < 1; }
    if (here || D.ride) { if (air === null) air = U.uAir.value; U.uAir.value = air + (DOWN.air - air) * sm(DOWN.from - 14, 30, s); } else if (air !== null) { U.uAir.value = air; air = null; }
    if (!D.ride && dark) { const e = X.HD.root.matrixWorld; v.set(0, .06, HOOD.HALF.l).applyMatrix4(e); W.uHd.value.set(v.x, v.y, v.z, 1); v.set(0, -.10, 1).transformDirection(e); W.uHv.value.copy(v); }
    const e = cam.projectionMatrix.elements; if (k > 0 && Math.abs(e[2]) + Math.abs(e[6]) < 1e-6) { const nz = e[14] / (e[10] - 1), f = DOWN.far; e[10] = -(f + nz) / (f - nz); e[14] = -2 * f * nz / (f - nz); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } };
  D.on = on; D.up = up; return D;
}
