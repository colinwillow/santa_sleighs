// His old coupe (../coupe.js) while he drives it. He shuts the door, and it opens along its own seams: bonnet a hand's width, two round engines out of the rear fenders, the boot in two flaps, presents and milk between them.
// The round rocket button (or Q), held: four boosters fold out of the boot, the car goes down on its back wheels and shoves. Let go: they fold in again. He gets out: it shuts, and is an old car.
// His elbow lies on the door and his milk stands there; when it has run smoothly for a while he takes a swig. Getting in and sitting: cabs.js.
//   E.gas(l) = how much of the car's speed the thumb gets, E.shove = it goes on without the thumb
import * as T from 'three';
import { V, clamp, mix } from '../rig.js';
import { K } from '../car.js';
import { JET, BOOST, boosterAt } from '../coupe.js';
import { holder } from '../../sack/hold.js';
import { glass } from '../../glass.js';
import { bigfire } from './bigfire.js';
import { damp, sm } from '../../../pieces/corner/santa/moves.js';
import { flask } from '../../../pieces/corner/santa/milk/index.js';
// fast: x its own top speed; acc: x how quickly; squat: how hard the back goes down, up: how far at most (radians); ready: from here on (0..1 of the folding) they burn
export const PUSH = { fast: 2.35, acc: 5.5, squat: 2.4, up: .13, ready: .84, shake: .5 };
// white and pale orange, the smoke plain grey-beige
const LOOK = { extra: 9, smoke: [.80, .70, .54], hue: 'k>.80?vec3(1.25,1.18,.98):k>.52?vec3(1.18,.80,.46):k>.40?vec3(.86,.66,.48)', tail: [.60, .40, .22], under: [.9, .55, .28], trail: 34 };
const REST = [.935, 1.005, .40], SIP = { every: 9, len: 4.2, a: .55, b: 1.35, c: 3.0, d: 3.7 };
export async function crew(S, H, A, J, snow, snd, { fling, D }) {
  const p = A.parts, B = H.B, hold = holder(B), F = bigfire(S, LOOK), acc = D.acc, v = V(0, 0, 0), w = V(0, 0, 0), u = V(0, 0, 0), q = new T.Quaternion(), UP = V(0, 1, 0), at = (o, x, y, z) => o.set(x * K, y * K, z * K).applyMatrix4(A.root.matrixWorld), way = (o, x, y, z) => o.set(x, y, z).applyQuaternion(A.root.quaternion);
  const E = { held: false, on: false, k: 0, F, PUSH }, key = {}, later = [], after = (t, f) => later.push([t, f]), kick = (a, b = 0) => { J.vp += a; J.vl += b; }, puff = (x, y, z, n, s = .08) => { at(v, x, y, z); fling(v.x, v.y, v.z, n, 0, 2.2, 0, s); }; let t0 = 0, spin = 0, roar = false, was = 0;
  addEventListener('keydown', e => { key[e.code] = 1; }); addEventListener('keyup', e => { key[e.code] = 0; }); addEventListener('blur', () => { for (const n in key) key[n] = 0; E.held = false; });
  // ---- the button is held, not tapped
  const bt = glass({ slot: 4, icon: 'rocket', label: 'boost' }); bt.show(false); let shown = false; bt.el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bt.el.setPointerCapture?.(e.pointerId); if (shown) { E.held = true; bt.on(true); bt.pop(.9); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bt.el.addEventListener(n, () => { E.held = false; bt.on(false); });
  // ---- it opens and it shuts
  const open = on => { A.act('open', on); if (on) { snd.go('drop', .8, .9); kick(-.12); after(.26, () => { snd.go('rail', .8, .9); snd.go('up', .6, 1.2); }); after(.74, () => { snd.go('clang', .8, .8); kick(.30, .10); puff(1.2, .5, -1.6, 5); puff(-1.2, .5, -1.6, 5); }); after(1.0, () => { snd.go('flap', .8, 1); kick(.18); }); after(1.28, () => snd.go('click', .8, 1)); after(1.42, () => { snd.go('click', .8, 1.15); snd.go('jet', .5, 1.2); }); } else { snd.go('rail', .7, 1.1); after(.5, () => snd.go('flap', .7, .9)); after(1.0, () => { snd.go('shut', .8, .9); kick(.15); }); } };
  const push = on => { A.act('boost', on); snd.go(on ? 'up' : 'rail', .7, on ? 1.35 : 1.2); if (on) { after(.30, () => { snd.go('clang', .7, 1); kick(-.12); }); after(.55, () => snd.go('clang', .7, 1.15)); } else after(.55, () => { snd.go('clang', .5, 1.2); kick(.1); }); };
  E.gas = l => (E.k > 0 && !J.pulled ? mix(1, PUSH.fast, E.k) / Math.max(l, .3) : 1); Object.defineProperty(E, 'shove', { get: () => E.k > .2 && !J.pulled ? mix(1, PUSH.fast, E.k) : 0, enumerable: true });
  // ---- his milk on the door
  const milk = flask(B), bp = V(0, 0, 0), bd = V(0, 1, 0), mouth = V(0, 0, 0), door0 = p.doorL.position.clone(); milk.bottle.userData.sharp = 1; S.scene.add(milk.bottle); let calm = 0, sip = -1, hx = 0; E.sip = () => { calm = 99; }; E.bottle = milk.bottle;
  const swig = dt => { const smooth = J.state === 'drive' && Math.abs(J.steer) < .22 && !E.k; if (sip < 0) { calm = smooth && J.v > 1.5 ? calm + dt : Math.max(0, calm - dt); if (calm > SIP.every) { calm = 0; sip = 0; } } else { const old = sip; sip += dt; if (J.state !== 'drive') sip = Math.max(sip, SIP.c); for (const g of [1.45, 1.95, 2.45]) if (old < g && sip >= g) snd.go('gulp', .7); if (sip > SIP.len) sip = -1; }
    const head = B.bones.mixamorig_Head, tilt = sip > SIP.a && sip < SIP.c ? -.30 : 0; hx = damp(hx, tilt, 9, dt); if (Math.abs(hx) > .01 && J.state === 'drive') { head.parent.getWorldQuaternion(q); const r = new T.Quaternion().setFromAxisAngle(way(w, 1, 0, 0), hx); head.quaternion.premultiply(q.clone().invert().multiply(r).multiply(q)); }
    const k = sip < 0 ? 0 : sm(sip, SIP.a, SIP.b) * (1 - sm(sip, SIP.c, SIP.d)); head.updateWorldMatrix(true, false); mouth.set(0, .035, .175).applyQuaternion(head.getWorldQuaternion(q)).add(u.setFromMatrixPosition(head.matrixWorld)); way(bd, 0, 1, 0).lerp(way(u, -.42, -.30, -.86), k).normalize(); p.doorL.updateWorldMatrix(true, false); bp.set(...REST).multiplyScalar(K).sub(door0).applyMatrix4(p.doorL.matrixWorld); w.copy(mouth).addScaledVector(bd, -milk.top); bp.lerp(w, k); if (k > 0 && k < 1) bp.addScaledVector(way(u, .25, .55, .35), Math.sin(k * Math.PI) * .22);
    milk.bottle.position.copy(bp); milk.bottle.quaternion.setFromUnitVectors(UP, bd); milk.bottle.updateMatrixWorld(true); const kb = sip < 0 || J.state !== 'drive' ? 0 : sm(sip, .1, SIP.a) * (1 - sm(sip, SIP.d, SIP.len)); if (kb > 0) { v.copy(bp).addScaledVector(bd, .13); hold.reach('Left', v, w.copy(bd).clone(), way(u, -.8, 0, .5).clone(), way(V(0, 0, 0), .85, -.7, -.1), kb); hold.grab('Left', kb); } };
  // ---- the fire: four mouths, and the two of them that light the snow
  const noz = Array.from({ length: BOOST.n }, () => ({ p: V(0, 0, 0), d: V(0, 0, -1), k: 0 })), tail = V(0, 0, 0), under = V(0, 0, 0), dir = V(0, 0, 0), vel = V(0, 0, 0), smoke = V(0, 0, 0); let owed = 0;
  const burn = dt => { const on = E.k > .05; vel.set(Math.sin(J.yaw) * J.v, 0, Math.cos(J.yaw) * J.v); way(dir, 0, .03, -1); noz.forEach((n, i) => { at(n.p, ...boosterAt(i)); n.d.copy(dir); n.p.addScaledVector(dir, .9 + E.k * .5); n.k = 0; const f = p['fl' + i], a = E.k * (.86 + .10 * Math.sin(t0 * 41 + i * 2.1) + .06 * Math.sin(t0 * 67 + i * 4)); f.visible = a > .02; f.scale.set(.8 + .3 * E.k, .8 + .3 * E.k, Math.max(.01, a * 1.35)); f.rotation.z = Math.floor(t0 * 14 + i) * 1.3; });
    // behind the fire the smoke: plain, one ball after another, it stays where it came out
    if (on) { owed += dt * LOOK.trail * (1 + Math.abs(J.v) * .12); while (owed > 1) { owed--; at(smoke, (Math.random() - .5) * 2.3, .10 + Math.random() * .14, BOOST.z - BOOST.l - .9 - Math.random() * 1.4); const s = Math.random() * 6.283; F.C.ball({ p: smoke, v: v.set(Math.cos(s) * .7, .15 + Math.random() * .5, Math.sin(s) * .7).addScaledVector(vel, .5), life: .8 + Math.random() * 1.0, r: .20 + Math.random() * .26, c: LOOK.smoke, heat: 0, fast: 1.1, drag: 1.6, g: -.5, wind: .2, floor: J.pos.y }); } }
    at(tail, 0, .5, BOOST.z - BOOST.l - .4); at(under, 0, .3, -1.6); F.step(dt, { on, at: tail, dir, vel, power: E.k, lampOnly: true, more: noz, under, glow: 0, ground: J.pos.y }); };
  E.step = dt => { t0 += dt; for (let i = later.length; i--;) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
    const st = A.state, should = J.state === 'drive' && !J.out ? 1 : 0; if (st.open.to !== should && (should || st.boost.k <= 0)) open(should); const may = should && st.open.k >= 1, want = may && !J.pulled && (E.held || !!key.KeyQ || !!key.ShiftLeft) ? 1 : 0; if (st.boost.to !== want) push(want); if (may !== shown) { shown = may; bt.show(!!may); if (!may) { E.held = false; bt.on(false); } }
    const lit = st.boost.k > PUSH.ready && want; E.on = !!lit; if (lit && !roar) { roar = true; snd.go('boom', .8, 1.1); kick(-.55); at(v, 0, .2, -3.4); fling(v.x, v.y, v.z, 26, -Math.sin(J.yaw) * 5, 2.4, -Math.cos(J.yaw) * 5, .06); } if (!lit) roar = false; E.k = damp(E.k, lit ? 1 : 0, lit ? 7 : 6, dt); if (E.k < .01 && !lit) E.k = 0;
    D.acc = acc * mix(1, PUSH.acc, E.k); if (J.state === 'drive') { J.vp -= PUSH.squat * E.k * dt; J.vl += (Math.random() - .5) * PUSH.shake * E.k * dt * 8; if (E.k > 0 && J.pitch < -PUSH.up) { J.pitch = -PUSH.up; J.vp = Math.max(0, J.vp); } }
    const o = st.open.k; spin += dt * o * (5 + Math.abs(J.v) * 2.5 + E.k * 22); for (const n of ['fanL', 'fanR']) if (p[n]) p[n].rotation.z = spin; snd.loop('jet', o * (.05 + J.gas * .03) + E.k * .34, .75 + Math.abs(J.v) * .02 + E.k * .5); swig(dt); burn(dt); };
  E.info = () => ({ open: +A.state.open.k.toFixed(2), boost: +A.state.boost.k.toFixed(2), k: +E.k.toFixed(2), v: +J.v.toFixed(2), state: J.state }); return E;
}
