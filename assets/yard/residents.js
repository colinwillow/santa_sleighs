// WHO LIVES IN THE OTHER YARDS. One thing in each that has a will of its own: the long johns of number 13 walk when nobody looks, the chair by the trailer wants to be sat on, the inflatable Santa of the lost competition gets up to be the bigger one, and somebody small in the garden of the empty house is only ever prints in the snow.
// All of them only do it where Santa walks; in the inventory they are the things they were.
import * as T from 'three';
import { say, hum } from '../sound.js';
import { santa, egg, lerp, clamp, smooth, SNOW } from './util.js';
import { root } from './feud.js';
import { walls } from './balls.js';
import { washing, swings } from './play.js';
import { chair } from './small.js';
import { inflatable } from './inflatable.js';
const A = new T.Vector3(), Q = new T.Vector3(), him = () => globalThis.CORNER?.H?.P, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (a, r) => Math.max(r[0], Math.min(r[1], a)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// is a place of the thing (its own axes) in the picture he sees
const seen = (g, x, y, z) => { const c = globalThis.CORNER?.cam; if (!c) return true; g.localToWorld(A.set(x, y, z)); if (A.distanceTo(c.position) > 26) return false; A.project(c); return A.z < 1 && Math.abs(A.x) < 1.12 && Math.abs(A.y) < 1.25; };
// out of whatever stands in the yard. b = { x, z } in the axes of the thing, r how wide
const body = { p: new T.Vector3(), v: new T.Vector3(), r: .2, hit: 0 }, clear = (g, b, r) => { const S = globalThis.CORNER?.S; if (!S) return; g.localToWorld(body.p.set(b.x, .6, b.z)); body.r = r; body.v.set(0, 0, 0); walls(S, body); g.worldToLocal(body.p); b.x = body.p.x; b.z = body.p.z; };
// which way he looks, in the axes of the thing
const facing = g => wrap(him().yaw - g.rotation.y);
// ---- NUMBER 13. They froze on the line. When nobody looks they are on their way, always to the place right behind him
export function walkers(P, o = {}) {
  const w = washing(P, o), { step: _, stand: __, ...acts } = w.acts, R = o.yard || [[-5.4, 1.05], [.75, 3.45]], rest = [], N = 5, u = { on: 'line', x: 0, z: 0, yaw: 0, tilt: 0, hop: 1, fx: 0, fz: 0, blind: 0, n: 0, fall: 0, fy: 0, calm: 0 };
  const print = p => { const q = p['print' + (1 + u.n++ % N)]; if (!q) return; q.visible = true; q.position.set(u.x, .066, u.z); q.rotation.y = u.yaw; }, back = p => { u.on = 'line'; p.johns.userData.down = false; p.johns.position.set(...rest[0]); p.johns.rotation.set(...rest[1]); for (let i = 1; i <= N; i++) if (p['print' + i]) p['print' + i].visible = false; };
  return { acts, step(dt, t, p, s) {
    const j = p.johns; if (!rest.length) { rest.push(j.position.toArray(), [j.rotation.x, j.rotation.y, j.rotation.z]); back(p); } w.step(dt, t, p, { ...s, stand: { k: 0 } }); const m = santa(p), g = root(p), P = him(); if (!m || !P) { if (u.on !== 'line') back(p); return; }
    const hang = u.on === 'line', d = Math.hypot(m.x - (hang ? rest[0][0] : u.x), m.z - (hang ? .7 : u.z)), look = hang ? seen(g, rest[0][0], 1.3, .3) : seen(g, u.x, .7, u.z); u.blind = look ? 0 : u.blind + dt;
    if (d > 17 && u.blind > .5 && !hang) return back(p);
    if (hang) { if (u.blind > .5 && d < 11 && !s.knock.k) { u.on = 'out'; u.x = u.fx = rest[0][0]; u.z = u.fz = .8; u.yaw = Math.atan2(m.x - u.x, m.z - u.z); u.hop = 1; u.wait = .5; j.userData.down = true; say(j, 'yd_ms_ice', .8, .9); say(j, 'yd_ms_woodstep', .7, .8); print(p); } else return; }
    if (u.on === 'fallen') { u.fall = Math.min(1, u.fall + dt / .42); if (u.fall === 1 && u.blind > 2.2) { u.on = 'out'; u.wait = .6; u.fall = 0; say(j, 'yd_ms_ice', .6, 1.1); } }
    else { const v = Math.hypot(P.vel.x, P.vel.z); if (d < .58 && v > .8) { u.on = 'fallen'; u.fall = 0; u.fy = Math.atan2(u.x - m.x, u.z - m.z); say(j, 'yd_ms_clack', 1, .8); }
      else if (u.hop < 1) { u.hop = look ? 1 : Math.min(1, u.hop + dt / .17); if (u.hop === 1) { say(j, 'yd_ms_woodstep', .75, .82 + (u.n % 2) * .1); print(p); } }
      else if (u.blind > .22 && (u.wait -= dt) <= 0) { const f = facing(g), tx = near(m.x - Math.sin(f) * 1.05, R[0]), tz = near(m.z - Math.cos(f) * 1.05, R[1]), l = Math.hypot(tx - u.x, tz - u.z); if (l > .3) { const st = Math.min(.42, l), a = Math.atan2(tx - u.x, tz - u.z); u.fx = u.x; u.fz = u.z; u.x += Math.sin(a) * st; u.z += Math.cos(a) * st; clear(g, u, .16); const to = Math.atan2(m.x - u.x, m.z - u.z); u.tilt = (u.n % 2 ? 1 : -1) * (.06 + Math.random() * .06); u.yaw = to + (l < 1.2 || Math.random() < .72 ? 0 : 2.4 * (u.n % 2 ? 1 : -1)); u.hop = 0; u.wait = .16 + Math.random() * .14; } } }
    const k = u.hop, e = u.on === 'fallen' ? u.fall * u.fall : 0; j.position.set(lerp(u.fx, u.x, k) + Math.sin(u.fy) * e * .75, lerp(1.06, .16, e) + Math.sin(k * Math.PI) * .07, lerp(u.fz, u.z, k) + Math.cos(u.fy) * e * .75);
    if (e > 0) { j.rotation.set(Math.cos(wrap(u.fy - u.yaw)) >= 0 ? e * 1.5 : -e * 1.5, Math.cos(wrap(u.fy - u.yaw)) >= 0 ? u.fy : u.fy + Math.PI, u.tilt * (1 - e), 'YXZ'); } else j.rotation.set(.05, u.yaw, u.tilt, 'YXZ'); } };
}
// ---- THE TRAILER. It has been kept free so long that it comes to you. It wants to stand behind you when you stop
export function hopeful(P, o = {}) {
  const c = chair(P, o), R = o.yard || [[-6.2, 2.0], [-.4, 4.3]], h = { x: 0, z: 0, yaw: 0, k: 1, fx: 0, fz: 0, wait: 0, sad: 0, on: 'home', still: 0, joy: 0, n: 0 }; let sit = null, asked = false, busy = false;
  return { ...c, step(dt, t, p, s) {
    const m = santa(p), g = root(p), P = him(), q = p.chair; if (!m || !P) { h.x = h.z = h.yaw = h.sad = 0; h.k = 1; h.on = 'home'; q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); return; }
    if (!asked) { asked = true; import('../diner/sit.js').then(v => { sit = v.sitter(globalThis.CORNER.H); }).catch(e => console.warn('chair', e)); }
    const d = Math.hypot(m.x - h.x, m.z - h.z), v = Math.hypot(P.vel.x, P.vel.z), out = m.x < R[0][0] - 2 || m.x > R[0][1] + 2 || m.z > R[1][1] + 1.9 || m.y > 1.2 || m.y < -.6, f = facing(g); h.joy = Math.max(0, h.joy - dt); h.still = v < .3 && !out ? h.still + dt : 0;
    if (busy) { q.rotation.set(0, h.yaw, Math.sin(t * 16) * .012 * h.joy, 'YXZ'); return; }
    if (h.on === 'home' && d < 5.5 && !out) { h.on = 'come'; h.wait = .45; h.joy = 1; say(q, 'yd_st_squeal', .4, 1.5); } if (h.on !== 'home' && h.on !== 'back' && out) { h.sad += dt; } else if (h.on === 'come') h.sad = Math.max(0, h.sad - dt * 3);
    if (h.on === 'come' && h.sad > 6) { h.on = 'back'; } if (h.on === 'back' && !out && d < 4.5) { h.on = 'come'; h.joy = 1; h.sad = 0; }
    // where to: right behind him; when he has left, as near as the yard goes; at last home again
    const gap = h.still > .1 ? .5 : 1.05, tx = h.on === 'back' ? 0 : near(m.x - Math.sin(f) * gap, R[0]), tz = h.on === 'back' ? 0 : near(m.z - Math.cos(f) * gap, R[1]), l = Math.hypot(tx - h.x, tz - h.z), slow = h.on === 'back'; let to = h.on === 'home' ? 0 : slow ? (l > .2 ? Math.atan2(tx - h.x, tz - h.z) : 0) : out ? Math.atan2(m.x - h.x, m.z - h.z) : l < .5 ? f : Math.atan2(m.x - h.x, m.z - h.z);
    if (h.k < 1) { h.k = Math.min(1, h.k + dt / (slow ? .42 : .17)); if (h.k === 1) say(q, 'yd_st_wood', slow ? .3 : .45, 1.5 + (h.n % 2) * .15); } else if (h.on !== 'home' && (h.wait -= dt) <= 0 && l > (out ? .25 : .12)) { const st = Math.min(slow ? .3 : .5, l); let a = Math.atan2(tx - h.x, tz - h.z); const da = wrap(Math.atan2(m.x - h.x, m.z - h.z) - a); if (!slow && d < 1.1 && d < l && Math.abs(da) < .9) a -= Math.sign(da || 1) * 1.15; h.fx = h.x; h.fz = h.z; h.x += Math.sin(a) * st; h.z += Math.cos(a) * st; if (l > .4) clear(g, h, .27); h.n++; h.k = 0; h.wait = slow ? .3 : .02; } else if (slow && l <= .12) { h.on = 'home'; h.sad = 0; }
    h.yaw += wrap(to - h.yaw) * (1 - Math.exp(-(slow ? 4 : 11) * dt)); const e = Math.sin(h.k * Math.PI), sad = clamp(h.sad / 2.5), wag = h.k === 1 && !sad ? Math.sin(t * 19) * (h.on === 'come' && d < 2 ? .035 : 0) + Math.sin(t * 24) * .06 * h.joy : 0;
    q.position.set(lerp(h.fx, h.x, h.k), e * (slow ? .03 : .09) + (h.on === 'home' ? 0 : .01), lerp(h.fz, h.z, h.k)); q.rotation.set((h.n % 2 ? 1 : -1) * e * .07 + smooth(sad) * .13, h.yaw + wag * 1.5, (h.n % 2 ? 1 : -1) * e * .1 + wag, 'YXZ'); q.scale.set(1, 1 - .1 * smooth(sad), 1);
    // it has him: a nudge in the back of the knees
    if (sit && !sit.on && h.on === 'come' && h.still > 2.1 && l < .2 && h.k === 1 && Math.abs(wrap(h.yaw - f)) < .25 && P.grounded !== false) { h.still = -1; busy = true; h.joy = 1; const w = (x, z) => { const S = globalThis.CORNER.S; g.localToWorld(A.set(x, 0, z)); return new T.Vector3(A.x, S.ground(A.x, A.z), A.z); }; say(q, 'yd_hm_creak', .8); sit.sit({ clip: 'sit_booth', yaw: h.yaw + g.rotation.y, pos: w(h.x + Math.sin(h.yaw) * .1, h.z + Math.cos(h.yaw) * .1), out: w(h.x + Math.sin(h.yaw) * .75, h.z + Math.cos(h.yaw) * .75), on: () => { h.joy = 1.2; }, gone: () => { busy = false; h.joy = 1; h.still = -3; h.wait = .5; } }); } } };
}
// ---- THE LOST COMPETITION. He gets up as soon as there is another one, stands closer than needed, and must not be touched
export function vain(P, o = {}) {
  const g = inflatable(P, { flat: 1, ...o }), rise = g.acts.rise, turn = o.turn || 0; let fly = -1, tired = 0, yaw = 0, was = 0;
  return { ...g, step(dt, t, p, s) {
    const m = santa(p), q = p.santa, P = him(), d = m ? Math.hypot(m.x, m.z) : 30; tired -= dt; if (m && P && fly < 0) { if (d < 4.4 && tired < 0) s.rise.to = 1; else if (d > 7.5) s.rise.to = 0; if (s.rise.to && s.rise.k > 0 && s.rise.k < 1) s.rise.k = Math.min(1, s.rise.k + dt * .16); if (s.rise.to && was < .02 && s.rise.k >= .02) say(q, 'yd_ms_breathin', .9, .7); }
    if (s.rise.to && s.rise.k < 1) hum(q, 'ms_fan_loop', .45, .9); g.step(dt, t, p, s); const k = s.rise.k, up = smooth((k - .75) / .25);
    if (fly < 0) { yaw = ease(yaw, m && up > 0 ? near(wrap(Math.atan2(m.x, m.z)), [-1.5, 1.5]) * up : 0, 2.6, dt); q.position.set(0, 0, 0); q.rotation.set((d < 2.6 ? .13 : .02) * up + Math.sin(t * .9) * .02 * up, yaw, Math.sin(t * 1.25) * .03 * up, 'YXZ');
      if (m && P && up > .9 && d < 1.0) { fly = 0; s.rise.to = 0; say(q, 'yd_ms_pop', 1, .9); say(q, 'yd_ms_raspberry', 1, .8); const l = Math.max(.1, d); if (P.vel) { const w = root(p).rotation.y, x = m.x / l, z = m.z / l; P.vel.x += (x * Math.cos(w) + z * Math.sin(w)) * 3; P.vel.z += (-x * Math.sin(w) + z * Math.cos(w)) * 3; } } }
    else { const T0 = 3.9, b = fly; fly = Math.min(1, fly + dt / T0); s.rise.k = Math.max(0, 1 - fly * 1.05); s.rise.to = 0; for (const x of [.24, .5, .72]) if (b < x && fly >= x) say(q, 'yd_ms_raspberry', .9 - x * .4, .9 + x * .5); const e = Math.sin(Math.min(1, fly * 1.02) * Math.PI) ** .7, a = fly * (1.6 - fly * .5) * 17; q.position.set(Math.sin(a) * 1.9 * e, e * 2.1 + Math.sin(a * 2.3) * .5 * e, (1 - Math.cos(a)) * 1.1 * e); q.rotation.set(Math.sin(a * 1.7) * 1.3 * e, wrap(yaw * (1 - fly)) + a * 1.2 * e, Math.cos(a * 1.3) * 1.2 * e, 'YXZ'); p.ties.visible = false; if (fly === 1) { fly = -1; tired = 5; yaw = 0; s.rise.k = 0; rise.move(0, p); q.position.set(0, 0, 0); say(q, 'yd_fi_cloth', 1, .7); } } was = s.rise.k; } };
}
// ---- NOBODY HOME. The swing stops in the air, prints run to the next hiding place, and from there comes a snowball
export function shy(P, o = {}) {
  const w = swings(P, o), N = 30, HIDE = o.hide || [[-5.75, -1.0], [2.75, 3.55], [1.25, -2.5]], HOME = [.56, .5], R = [], u = { at: 'swing', x: HOME[0], z: HOME[1], to: null, spot: -1, t: 0, go: 0, n: 0, d: 0, throw: 2 }, B = { on: false, k: 0, T: 1, a: new T.Vector3(), b: new T.Vector3(), burst: 9 };
  for (let i = 0; i < N; i++) { const q = P.part('step' + i, { at: [0, -.5, 0], mat: 'snow' }); q.poly([[0, -.075], [.028, -.05], [.022, 0], [.029, .04], [0, .066], [-.029, .04], [-.022, 0], [-.028, -.05]].map(([a, b]) => [a * 1.5, 0, b * 1.4]).reverse(), { c: 0x3c6d66, ink: 0 }); q.path([[-.04, .001, .063], [0, .001, .095], [.04, .001, .063]], .01, 0x24483f, 0); R.push(q); }
  egg(P.part('snowball', { at: [0, -1, 0], mat: 'snow' }), 0, 0, 0, .085, .08, .085, { c: SNOW, snow: 1 }, 8, 6); for (let i = 0; i < 6; i++) egg(P.part('bit' + i, { at: [0, -1, 0], mat: 'snow' }), 0, 0, 0, .035 + (i % 3) * .012, .03, .035, { c: SNOW, snow: 1, hull: i % 2 }, 5, 4);
  const DIR = Array.from({ length: 6 }, (_, i) => [Math.sin(i * 1.05) * (1 + i % 2 * .5), 1.2 + (i % 3) * .7, Math.cos(i * 1.05) * (1 + (i + 1) % 2 * .4)]), hideAll = p => { for (let i = 0; i < N; i++) p['step' + i].visible = false; p.snowball.visible = false; for (let i = 0; i < 6; i++) p['bit' + i].visible = false; };
  const run = (p, spot) => { u.spot = spot; u.to = spot < 0 ? HOME : HIDE[spot]; u.at = 'run'; u.d = 0; }; let first = true;
  return { ...w, step(dt, t, p, s) {
    if (first) { first = false; hideAll(p); } const m = santa(p), g = root(p), P = him(); if (!m || !P) { if (u.at !== 'swing') { u.at = 'swing'; u.x = HOME[0]; u.z = HOME[1]; s.hush.to = 0; } hideAll(p); w.step(dt, t, p, s); return; }
    const d = Math.hypot(m.x - u.x, m.z - u.z), pick = () => { let best = 0, b = -9; HIDE.forEach((h, i) => { if (i === u.spot) return; const a = Math.hypot(h[0] - m.x, h[1] - m.z), l = Math.hypot(h[0] - u.x, h[1] - u.z) || 1, q = clamp(((m.x - u.x) * (h[0] - u.x) + (m.z - u.z) * (h[1] - u.z)) / l / l), c = Math.hypot(lerp(u.x, h[0], q) - m.x, lerp(u.z, h[1], q) - m.z), v = Math.min(a, 6) + Math.min(c, 2) * 1.5 + Math.random() - (i === 2 ? 3 : 0); if (v > b) { b = v; best = i; } }); return best; }; u.t += dt;
    if (u.at === 'swing') { if (d < 4.6) { if (!s.hush.to) { s.hush.to = 1; u.t = 0; } if (u.t > 1.15) { say(p.busy, 'yd_ms_patter', .5, 1.4); run(p, pick()); } } }
    else if (u.at === 'run') { const l = Math.hypot(u.to[0] - u.x, u.to[1] - u.z), st = Math.min(l, 4.3 * dt), a = Math.atan2(u.to[0] - u.x, u.to[1] - u.z); u.x += Math.sin(a) * st; u.z += Math.cos(a) * st; u.d += st; if (u.d > .3) { u.d -= .3; const q = p['step' + u.n % N], e = u.n % 2 ? 1 : -1; q.visible = true; q.position.set(u.x + Math.cos(a) * e * .08, .088, u.z - Math.sin(a) * e * .08); q.rotation.y = a - e * .12; u.n++; if (u.n % 2) say(q, 'yd_sa_snow', .55, 1.5); } if (l < .03) { u.t = 0; if (u.spot < 0) { u.at = 'swing'; s.hush.to = 0; } else { u.at = 'hidden'; u.throw = 1.1; } } }
    else { if (d < 2.3) run(p, pick()); else if (u.t > 6 && Math.hypot(m.x - HOME[0], m.z - HOME[1]) > 6.8) run(p, -1); else if (!B.on && d < 11 && (u.throw -= dt) <= 0) { u.throw = 3.2 + Math.random() * 2.5; B.on = true; B.k = 0; B.T = .35 + d * .075; B.a.set(u.x, .55, u.z); const k = Math.random() < .7 ? .9 : 0, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); B.b.set(m.x + (P.vel.x * c - P.vel.z * n) * B.T * k, m.y + 1.15, m.z + (P.vel.x * n + P.vel.z * c) * B.T * k); say(p.snowball, 'yd_fi_cloth', .4, 1.7); } }
    if (B.on) { B.k += dt / B.T; const q = p.snowball; q.visible = true; q.position.lerpVectors(B.a, B.b, B.k); q.position.y += Math.sin(Math.min(1, B.k) * Math.PI) * (.5 + B.T * .5) - Math.max(0, B.k - 1) * 2; const hit = B.k > .5 && Math.hypot(q.position.x - m.x, q.position.z - m.z) < .42 && q.position.y > m.y && q.position.y < m.y + 1.8; if (hit || q.position.y < .06) { B.on = false; B.burst = 0; Q.copy(q.position); q.visible = false; if (hit) say(p.busy, 'yd_st_snow_plop', 1, 1.3); else say(p.busy, 'yd_st_snow_plop', .5, 1.6); } }
    if (B.burst < 1) { B.burst += dt / .7; for (let i = 0; i < 6; i++) { const q = p['bit' + i], v = DIR[i], a = B.burst * .7; q.visible = B.burst < 1; q.position.set(Q.x + v[0] * a, Math.max(.05, Q.y + v[1] * a - 5 * a * a), Q.z + v[2] * a); q.scale.setScalar(1 - B.burst * .6); } }
    w.step(dt, t, p, s); } };
}
