// THE WAY TO THE MOUNTAINS (street.html?town=3): the barrier across the drift road, west end of Play Street. Whoever drives at it goes through: the boards fly, the bank bursts, and the back country begins (street.html?country=1) in the car he sits in. On foot it stays shut.
//   const L = pass(S, r, cam, H, TW); L.before(dt) once a frame before H.step, after the cars.  await L.arrive() while the loading picture is still there: ?from=country&ride=<car> = he comes back through the same barrier, at the wheel
// The way back begins at the arch out there (assets/road/country.js, `gate` of the area). Where the barrier stands: DRIFT in plan3.js; it is made by pieces/corner/place/rim.js.
import * as T from 'three';
import { Build } from '../corner/build.js';
import { debris } from '../../assets/monsters/debris.js';
import { seat, seated, shift } from '../../assets/cars/drive/seat.js';
import { say, addSounds } from '../../assets/sound.js';
import { DRIFT } from './plan3.js';
// nose: metres from the middle of a car to its bumper; from: m/s towards it that count; keeps: how much of his speed is left; dark: seconds until the picture comes, go: until the page changes; boards: how many fly whole; fall: m/s2; roll: how fast he comes back; most: seconds the picture waits for the town, sits: and for him to get in
export const PASS = { nose: { coupe: 3.0, truck: 3.2, plow: 3.6, mail: 2.6, icecream: 2.7, tinker: 2.9, small: 2.0 }, from: .5, keeps: .8, dark: .42, go: .95, boards: 9, fall: 13, roll: 5, most: 25, sits: 20 };
const RED = { c: 0xa8402e, t: 'paint', ink: .012 }, PALE = { c: 0xe4dcc2, t: 'paint', ink: .012 }, rnd = (a, b) => a + Math.random() * (b - a), wait = ms => new Promise(k => setTimeout(k, ms));
export function pass(S, r, cam, H, TW) {
  const P = H.P, q = new URLSearchParams(location.search), [X, Z] = DRIFT.at, IN = X + 1.5; let left = -1, gone = false, own = null; const boards = [], ax = new T.Vector3(), dir = new T.Vector3(), at = new T.Vector3();
  addSounds('pass', { one: { pass_wood: ['br_wood_1', 'br_wood_2', 'br_wood_3'], pass_fall: ['br_woodfall_1', 'br_woodfall_2'] } });
  const which = D => D === TW.car?.D ? 'plow' : D === TW.CL?.D ? 'coupe' : D === TW.GT?.D ? 'truck' : D === own?.D ? own.id : [...(window.DEBUG?.mine.values() || [])].find(M => M.D === D)?.v.car;
  function burst(D, id) {
    const J = D.J, v = Math.abs(J.v); left = 0; S.scene.traverse(o => { const b = o.userData.barrier; if (b && Math.hypot(b[0] - X, b[1] - Z) < 3) o.visible = false; });
    // the boards and the frozen bank behind them let him through; the page ends a second later
    for (let i = S.solids.length - 1; i >= 0; i--) { const s = S.solids[i]; if (s.n === 'barrier' && Math.hypot(s.x - X, s.z - Z) < 3 || s.n === 'edge' && Math.abs(s.x - X) < 3 && Math.abs(s.z - Z) < s.hz) S.solids.splice(i, 1); }
    const y = S.ground(IN, Z), k = Math.min(1.6, .7 + v * .07); debris(S, cam); dir.set(-1, .3, 0).normalize();
    for (let i = 0; i < PASS.boards; i++) { const B = new Build(), l = rnd(.45, 1.1); B.box(-l / 2, l / 2, -.13, .13, -.025, .025, i % 2 ? RED : PALE); const g = new T.Group(); g.add(...B.meshes(S.mats).filter(m => m.geometry.attributes.position?.count)); g.traverse(m => { m.userData.noShadow = true; m.frustumCulled = false; }); g.position.set(IN, y + rnd(.5, 1.1), Z + (i / (PASS.boards - 1) - .5) * 4.4); g.rotation.y = Math.PI / 2; S.scene.add(g); boards.push({ g, v: new T.Vector3(-(v * .75 + rnd(1, 5)), rnd(3, 7) * k, (g.position.z - Z) * rnd(.8, 2.2)), a: new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), w: rnd(5, 13) }); }
    for (const z of [-1.7, -.6, .6, 1.7]) S.shards(at.set(IN, y + .8, Z + z), dir, 9, ['splinter', 'splinter', 'chip'], [0xa8402e, 0xe4dcc2, 0x8a6238], k, 2.2); S.pow(at.set(IN + .3, y + .9, Z), dir, 2, 'wood', 6); D.fling(X - .6, y + .9, Z, 46, -v * .5, 4.5, 0, .2);
    say(D.A.root, 'pass_wood', 1, .9); say(D.A.root, 'pass_fall', .8, 1); D.thud(); D.thud(); window.FX?.shake?.(.6); J.v *= PASS.keeps; J.vp += .45; leave.id = id;
  }
  // the first picture of the car's film lies over it, and the next page begins with that film
  function cover() { const e = document.createElement('div'), h = document.documentElement; e.className = 'wait'; e.style.cssText = `position:fixed;inset:0;z-index:99;opacity:0;transition:opacity .35s linear;touch-action:none;background:#284c44 url(images/load/car_${innerWidth > innerHeight ? 'w' : 't'}.webp) center/cover`; document.body.append(e); e.offsetWidth; e.style.opacity = 1; h.classList.add('film'); }
  const leave = () => { gone = true; const to = `street.html?country=1${leave.id in PASS.nose ? `&car=${leave.id}&in=1` : ''}&film=car`; L.to = to; if (!window.HALT) location.href = to; };
  const L = { get own() { return own?.D; }, get left() { return left; }, to: null, before(dt) {
    if (own && !S.shut) { const D = own.D, J = D.J, on = D.riding(), d = Math.hypot(P.pos.x - J.pos.x, P.pos.z - J.pos.z); if (on) { S.ride = true; S.trail = 9; if (window.DRIVE !== D) { window.DRIVE = D; S.drive = J; } } else if (window.DRIVE === D) { window.DRIVE = TW.car.D; S.drive = TW.car.D.J; } D.A.root.visible = !S.indoors && (on || !S.seen || S.seen(J.pos.x, J.pos.z, 4)); if (on || d < 60) D.step(dt); if (D.A.root.visible && d < 40) { const c = globalThis.PLACE.extra.car ||= [0, 0]; c[0] += D.A.tris; c[1] += D.A.draws || 3; } }
    for (const b of boards) { b.v.y -= PASS.fall * dt; b.g.position.addScaledVector(b.v, dt); b.g.rotateOnAxis(ax.copy(b.a), b.w * dt); const y = S.ground(b.g.position.x, b.g.position.z) + .05; if (b.g.position.y < y) { b.g.position.y = y; b.v.multiplyScalar(.3).y *= -.6; b.w *= .4; } }
    /* the road goes on through the covered bridge (outside.js): nothing to break here any more */ if (TW.OUT) return; if (gone) return; if (left >= 0) { const l = left; left += dt; if (l < PASS.dark && left >= PASS.dark) cover(); if (left > PASS.go) leave(); return; }
    const D = window.DRIVE; if (!D?.riding?.() || D.J.state !== 'drive') return; const J = D.J; if (Math.abs(J.pos.z - Z) > 3.4 || J.pos.x > X + 9 || J.pos.y > S.ground(X + 2, Z) + 1.6) return; const w = Math.sin(J.yaw) * J.v; if (-w < PASS.from) return; const id = which(D), n = (PASS.nose[id] || 2.8) * Math.abs(Math.sin(J.yaw)) + 1.2 * Math.abs(Math.cos(J.yaw)); if (J.pos.x - n + w * dt * 2 < IN + .15) burst(D, id); },
  // back from out there: the car he sat in stands before the barrier, he in it
  async arrive() {
    if (q.get('from') !== 'country') return; const [x, z, yaw] = DRIFT.back, A = globalThis.PLACE, id = q.get('ride'), put = () => { P.pos.set(x, S.ground(x, z), z - 2.6); P.y = P.pos.y; P.yv = 0; P.vel.set(0, 0, 0); P.grounded = true; P.yaw = yaw; H.C.face(yaw - Math.PI); H.C.snap(P); }; put(); let D = null;
    if (id === 'plow') D = TW.car.D; else if (id === 'coupe') D = await TW.CL.bare(); else if (id === 'truck') D = await TW.GT?.load(); else if (id in PASS.nose) { const { drive } = await import('../../assets/cars/drive/index.js'), was = window.DRIVE, sd = S.drive, stage = { A: null, dark: { visible: false }, still: true }; D = await drive(S, r, cam, H, new URLSearchParams(''), { id, start: [x, z, yaw], snow: TW.car.snow, road: null, all: TW.car.all, knock: TW.car.SH.knock, still(s) { stage.still = s; A.shade(); } }); window.DRIVE = was; S.drive = sd; stage.A = D.A; (S.hunts ||= []).push(stage); own = { D, id }; }
    const t0 = performance.now(), late = () => performance.now() - t0 > PASS.most * 1000; let calm = 0; while (!late() && calm < 8) { calm = A.TN?.ready && !A.TN.busy ? calm + 1 : 0; if (Math.hypot(P.pos.x - x, P.pos.z - z) > 4) put(); await wait(60); }
    if (!D) return; shift(D, H, DRIFT.back); A.shade(); if (!seat(D, H, S)) return; const t1 = performance.now(); while (performance.now() - t1 < PASS.sits * 1000 && !seated(D)) await wait(30); if (seated(D)) { D.J.v = PASS.roll; H.C.face(yaw - Math.PI); H.C.snap(P); }
  } };
  return L;
}
