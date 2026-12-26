// The diner round, street.html?layout=diner_lot&fight=1. No words. The beginning; who comes then is in guests.js:
// Santa sits at the counter, the waitress pours his milk (o.drunk() = he has had some) and he drinks. The lamps flicker, the jukebox jumps, all is dark for a moment, and then something tall stands behind the glass of the door and looks in. The door shakes. Dark again: nobody there, and the door swings open.
//   const R = round({ y, on, HX, HZ, door: [x, z] }) in room(); caller(P, o) makes the shape; R.roam goes into build()'s answer, R.step(dt, p) into its step. R.then = () => {} is called when the door is open: the monsters come here
import * as T from 'three';
import { say } from '../sound.js';
import { sitter } from './sit.js';
import { dark } from './dark.js';
// the light after the fight: seconds from lamp to lamp, and how long the last one flickers
const BACK = { each: .55, flick: 1.5 };
export const FIGHT = typeof window !== 'undefined' && !!window.STAGED;
// seen against the snow: shoulders with fringes, a wide jaw, a tall hat that the frame cuts off
export function caller(P, o) {
  const [x, z] = o.door, B = P.part('caller', { at: [x, o.y, z + .34], mat: 'wood', hp: 99 }), E = P.part('caller_eyes', { at: [x, o.y + 1.66, z + .325], mat: 'glass', hp: 99 }), c = { c: 0x1d211d, e: .35, ink: 0 };
  // the street light behind it: one pale edge along shoulders, jaw and hat, a little way behind the dark shape
  const F = .70, w = .034, rim = { c: 0x9fd0c3, e: .8, ink: 0 }, EDGE = [[.62, .1], [.62, 1.12], [.66, 1.13], [.44, 1.24], [.20, 1.25], [.20, 1.33], [.30, 1.34], [.33, 1.52], [.27, 1.53], [.27, 1.79], [.36, 1.80], [.34, 1.86], [.27, 1.87], [.34, 2.6]].map(([a, b]) => [a * F, b]);
  for (const s of [-1, 1]) for (let i = 1; i < EDGE.length; i++) { const [a, b] = EDGE[i - 1], [c1, d] = EDGE[i], l = Math.hypot(c1 - a, d - b), nx = (d - b) / l * w, ny = Math.max(0, (a - c1) / l * w), P0 = [s * (a - .01), b, .012], P1 = [s * (c1 - .01), d, .012], Q0 = [s * (a + Math.max(nx, .012)), b + ny, .012], Q1 = [s * (c1 + Math.max(nx, .012)), d + ny, .012]; s > 0 ? B.quad(Q0, P0, P1, Q1, rim) : B.quad(P0, Q0, Q1, P1, rim); }
  // boards and a jaw that is a separate piece: just to be told from the dark
  const line = (x0, y0, x1, y1) => B.seg([x0 * F, y0, -.004], [x1 * F, y1, -.004], .009, 0x4d655e, 0); line(-.30, 1.42, .30, 1.42); line(-.2, 1.34, -.2, 1.42); line(.2, 1.34, .2, 1.42); line(-.31, 1.86, .31, 1.86); line(-.1, 1.90, -.12, 2.3); line(.14, 1.90, .17, 2.4); line(-.25, .5, -.25, 1.1); line(.08, .5, .08, 1.12);
  // it looks in, so its front is turned to -z
  const q = (x0, x1, y0, y1, u0 = x0, u1 = x1) => B.quad([x1 * F, y0, 0], [x0 * F, y0, 0], [u0 * F, y1, 0], [u1 * F, y1, 0], c); q(-.62, .62, .1, 1.12); q(-.66, .66, 1.12, 1.24, -.44, .44); q(-.20, .20, 1.24, 1.34); q(-.30, .30, 1.34, 1.52, -.33, .33); q(-.27, .27, 1.52, 1.80); q(-.36, .36, 1.80, 1.86, -.33, .33); q(-.27, .27, 1.86, 2.6, -.33, .33);
  for (const s of [-1, 1]) { const e = (r, k, C, d) => { for (let i = 0; i < 8; i += 2) { const p = j => { const a = j / 8 * 6.2832; return [s * .10 + Math.cos(a) * r, Math.sin(a) * r * k, d]; }; E.quad([s * .10, 0, d], p(i + 2), p(i + 1), p(i), { c: C, e: 1, ink: 0 }); } }; e(.056, 1, 0xffe9a8, 0); e(.022, 1.2, 0x1d1510, -.006); }
}
export function round(o) {
  const cold = dark(o.cold);
  let t = -1, A = null, H = null, sat = false, dim = 1, base = null, glow = null, was = 1, there = 0, shake = 0, next = 0, wait = 0, done = false, been = false; const R = { back: -1, then: null, hide: false, k: undefined, get t() { return t; } };
  // [when, for how long, how dark] the lamps are weak
  const DARK = [[5.2, .09, .25], [5.42, .05, .5], [7.6, .08, .2], [7.8, .22, .08], [8.2, .06, .4], [10.3, .07, .2], [10.5, 1.75, 0], [16.6, .1, .3], [16.85, 1.1, 0]];
  const STEPS = [[5.2, 'dn_zap', .5, 1], [6.3, 'juke'], [7.6, 'dn_zap', .7, .9], [8.6, 'juke'], [9.2, 'st_wood', .35, .5], [9.9, 'st_wood', .5, .5], [10.5, 'pl_relay', 1, .8], [10.7, 'juke'], [11.0, 'st_wood', .8, .48], [12.25, 'pl_relay', .8, 1.1], [13.6, 'shake'], [14.5, 'shake'], [16.85, 'pl_relay', 1, .8], [17.95, 'pl_relay', .8, 1.1], [18.8, 'open']];
  // the clock stands still at these moments until what is said has been said (scene.js), at most so many seconds: [when, what for, how long]
  const CUES = [[5.9, 'tap'], [7.9, 'hat'], [10.6, 'dark'], [11.3, 'eyes']], GATES = [[7.85, 9], [10.2, 14, 'home'], [11.1, 9], [12.2, 7]]; let cue = 0, gate = 0, held = 0;
  const still = dt => { const G = GATES[gate]; if (!G || t < G[0]) return false; held += dt; if (held < G[1] && (o.talk?.()?.busy || G[2] && o.ready?.() === false)) return true; gate++; held = 0; return false; };
  const near = new T.Vector3(), seat = (a, h) => { R.seat = () => { const P = h.P; a.root.localToWorld(P.pos.set(-.66, o.y, .4)); P.y = P.pos.y; const l = a.sitAt(h, 3, true); h.C.face(o.look + a.root.rotation.y - (innerWidth < innerHeight ? .36 : 0)); h.C.snap(P); return l; }; };
  R.roam = ({ A: a, P, dt, H: h }) => { if (!h || done) return; A = a; H = h; const F = window.FIRST; if (!sat && F) { /* he begins outside (pieces/corner/title/first.js): it starts when he has walked in, the door falls shut behind him, and when he sits he gets his milk */ if (!F.done || !a.sitAt || !a.holds) return; a.root.worldToLocal(near.copy(P.pos)); if (near.z > o.HZ - 1.1) return; sat = true; seat(a, h); t = 0; a.act('open', false); o.enters?.(); return; }
    if (!sat) { if (!a.sitAt) return; sat = true; a.act('open', true); a.root.updateWorldMatrix(true, false); a.root.localToWorld(P.pos.set(-.66, o.y, .4)); P.y = P.pos.y; P.vel.set(0, 0, 0); seat(a, h); a.sitAt(h, 3, true).then(() => { t = 0; h.C.face(o.look + a.root.rotation.y - (innerWidth < innerHeight ? .36 : 0)); h.C.snap(P); a.act('open', false); a.act('inside', true); }); return; }
    // it goes on when he has had his first gulp, however long the waitress takes, or has got up: that he may do at any moment
    if (t < 0) return; wait += dt; if (sitter(h).on) been = true; if (t < 5 || o.drunk() || wait > 36 || (!sitter(h).on && (been || !F || wait > 20))) { if (!still(dt)) t += dt; } while (cue < CUES.length && t >= CUES[cue][0]) o.talk?.()?.cue(CUES[cue++][1]);
    // when it breaks in the waitress goes down behind the counter: W.duck(true) is asked in room.js
    R.hide = done;
    while (next < STEPS.length && t >= STEPS[next][0]) { const [, k, v, r] = STEPS[next++]; if (k === 'juke') a.hit('juke_skip'); else if (k === 'shake') { shake = .55; say(a.parts.door, 'st_wood', 1, .7); say(a.parts.door, 'di_doorbell', .35, 1.1); } else if (k === 'open') { a.act('open', true); done = true; R.hide = true; o.talk?.()?.cue('breaks'); R.then?.(); } else say(a.parts.door, k, v, r); }
    there = t > 11.15 && t < 17.2 ? 1 : 0; };
  // the lamps: their light, and the bulbs themselves (the number in aK that says how much a surface shines)
  const lamps = (k, each) => { if (!base) { base = A.lights.map(l => l.k); glow = []; for (const n in A.parts) if (/^(hang_|ceiling$)/.test(n)) A.parts[n].traverse(m => { const a = m.geometry?.attributes.aK; if (a && !m.userData.packed) glow.push([a, a.array.slice()]); }); } A.lights.forEach((l, i) => { l.k = base[i] * (each ? each(i, base.length) : k); }); if (each || Math.abs(k - was) > .02) { was = k; glow.forEach(([a, b], j) => { const k1 = each ? each(j, glow.length) : k; for (let i = 1; i < b.length; i += 4) a.array[i] = b[i] * k1; a.needsUpdate = true; }); } };
  // and a dark sheet over the whole picture: that is what the eyes shine through
  const night = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float k; void main(){ gl_FragColor=vec4(.012,.035,.045,k); }', transparent: true, depthTest: false, depthWrite: false })); night.frustumCulled = false; night.renderOrder = 1000; night.userData.noShadow = true; night.visible = false;
  // the eyes a second time, over the sheet
  const over = new T.Group(); for (const s of [-1, 1]) for (const [r, c, n] of [[.062, 0xffe9a8, 1001], [.026, 0x1d1510, 1002]]) { const m = new T.Mesh(new T.CircleGeometry(r, 12), new T.ShaderMaterial({ uniforms: { c: { value: new T.Vector3(...[16, 8, 0].map(b => (c >> b & 255) / 255)) } }, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.); }', transparent: true, depthWrite: false })); m.position.set(s * .10, 0, r < .05 ? -.01 : -.004); m.rotation.y = Math.PI; m.renderOrder = n; m.userData.noShadow = true; over.add(m); }
  R.step = (dt, p) => { if (A && !night.parent) { A.root.add(night); A.root.add(over); } const g = p.caller, e = p.caller_eyes; if (!g) return; g.scale.setScalar(there ? 1 : .0001); const wink = there && t % 2.9 < .11 ? .08 : 1; e.scale.set(there ? 1 : .0001, there ? wink : .0001, there ? 1 : .0001); if (!A || t < 0) return;
    if (there) { const u = Math.sin(t * 1.3); g.rotation.z = .02 * u; e.position.x = o.door[0] - .02 * u; g.position.y = o.y + .012 * Math.sin(t * 2.2); }
    // it is over: the lamps come back one after the other, and the last one cannot make up its mind
    if (R.back >= 0) { const T1 = R.back += dt, each = (i, n) => { const u = T1 - .15 - i * (BACK.each * 4 / Math.max(4, n)); return u < 0 ? 0 : i < n - 1 ? (u < .07 ? .5 : 1) : u > BACK.flick ? 1 : Math.sin(u * 47) + Math.sin(u * 19) > .1 ? 1 : .12; }, d = Math.min(1, T1 / (BACK.each * 3.4)); for (const x of [0, 1, 2]) if (T1 >= .15 + x * BACK.each && T1 - dt < .15 + x * BACK.each) say(A.root, 'pl_relay', .7, 1 + x * .1); if (T1 > .15 + 3 * BACK.each && T1 < .15 + 3 * BACK.each + BACK.flick && Math.random() < dt * 5) say(A.root, 'dn_zap', .35, 1.2); lamps(d, each); dim = d; night.material.uniforms.k.value = (1 - d) * .8; night.visible = d < 1; cold.show(A, Math.min(1, Math.max(0, (.5 - d) / .4)), []); over.visible = false; if (T1 > .15 + 3 * BACK.each + BACK.flick + .1) { R.back = -1; dim = 1; lamps(1, () => 1); night.visible = false; } return; }
    let k = 1; for (const [a, l, v] of DARK) if (t >= a && t < a + l) k = v; if (R.k !== undefined) k = R.k; if (k !== 1 || dim !== 1) { dim = k; lamps(k); night.material.uniforms.k.value = (1 - k) * .8; night.visible = k < 1; cold.show(A, Math.min(1, Math.max(0, (.5 - k) / .4)), R.eyes || []); } over.visible = !!there; over.position.copy(e.position); over.scale.set(1, wink, 1);
    if (shake > 0) { shake = Math.max(0, shake - dt); p.door.rotation.y = shake ? .03 * Math.abs(Math.sin(shake * 38)) * Math.min(1, shake * 4) : 0; } };
  return R;
}
