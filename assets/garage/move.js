// Where every moving part of the garage is at second T of the scene (plan.js, CUT). Everything in the axes of the room, except what hangs on the right wall (parent: station).
import * as T from 'three';
import { ROOM as R, CUT as C, CRATE, RAIL, CRADLE, MUG, RAMP, CRANE, sm, lin, wob, back, e01 } from './plan.js';
import { lay } from '../clockin/move.js';
import { tilt as lean } from './pour.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), a = V(), b = V(), c = V(), u = V(), w = V(), HP = Math.PI / 2, FRONT = V(0, 0, 1), ACROSS = V(1, 0, 0);
// from the axes of the right wall into those of the room
export const off = (x, y, z, o = V()) => o.set(R.x1 - z, y, x);
const set = (p, n, f) => { if (p[n]) f(p[n]); }, along = (P, k) => { const n = P.length - 1, L = [], s = []; let t = 0; for (let i = 0; i < n; i++) { L[i] = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); s[i] = t; t += L[i]; } k *= t; let i = 0; while (i < n - 1 && k > s[i + 1]) i++; const q = (k - s[i]) / L[i]; return P[i].map((v, j) => v + (P[i + 1][j] - v) * q); };
// the crane: trolley above, tongs at p. Ten slats cross between them, the pins sit in the crossings; way = which way across they open
// dir: which way the tongs point (down when they only carry), yaw: which way the cookie looks, twist: the scissors turned against it, so that they stand edge on before his face
const DOWN = V(0, -1, 0), qd = new T.Quaternion(), qy = new T.Quaternion(), UP = V(0, 1, 0);
export function crane(p, trolley, at, open = 0, dir = DOWN, yaw = Math.PI / 2, twist = 0) {
  qd.setFromUnitVectors(DOWN, dir).multiply(qy.setFromAxisAngle(UP, yaw));
  const { n, l, y } = CRANE; set(p, 'bridge', g => { g.position.z = trolley.z; }); set(p, 'trolley', g => { g.position.copy(trolley); }); a.set(trolley.x, y - .12, trolley.z); b.copy(at).addScaledVector(dir, -.07); u.subVectors(b, a); const len = Math.min(n * l * .985, u.length()); u.normalize(); const h = len / n, s = Math.sqrt(Math.max(.0004, l * l - h * h)) / 2; w.set(Math.cos(yaw + twist), 0, -Math.sin(yaw + twist)); w.addScaledVector(u, -w.dot(u)).normalize();
  for (let i = 0; i < n; i++) for (const k of [0, 1]) set(p, 'slat' + (i * 2 + k), g => { const e = k ? 1 : -1, q = V().copy(a).addScaledVector(u, h * i).addScaledVector(w, e * s), r = V().copy(a).addScaledVector(u, h * (i + 1)).addScaledVector(w, -e * s); lay(g, q, r); }); for (let i = 0; i <= n; i++) set(p, 'pin' + i, g => { const m = i < n; g.position.copy(a).addScaledVector(u, h * (m ? i + .5 : i)); });
  set(p, 'tongs', g => { g.position.copy(at); g.quaternion.copy(qd); }); for (const s of [-1, 1]) set(p, 'tong' + s, g => { g.rotation.x = -s * .34 * open; });
}
// S: him { mouth, belly }, feed = null | { at, trolley, open, cookie } while he walks about, clock { door1.., pop1.., punch: how far each is out, 0 to 1; t1, t2, t3: where to, in the clock's own axes }, lie = how far his chair is down, gate
// A cookie is brought to a place on his face: it leans in from outside, its edge comes first, the tongs stay behind it. tip = the edge, n = away from his face, k = how far it leans (0 hanging, 1 as far as it goes)
export const REACH = .323, lean3 = (n, k, dir) => dir.set(0, -Math.cos(1.08 * k), 0).addScaledVector(n, -Math.sin(1.08 * k)).normalize(), hold = (tip, dir, at) => at.copy(tip).addScaledVector(dir, -REACH);
const where = V(), tr = V(), dir = V(0, -1, 0), tipp = V(), spot = V(), dirIn = V(); export const last = where;
export function pose(p, Tm, S) {
  const t = S.scene ? Tm : 99, W = MUG;
  // ---- the bottle: claw down, clamp, up, along, into the cradle, cap off, over it goes
  { const down = sm(t, .25, .8), up = sm(t, C.lift, C.go), go = sm(t, C.go, C.there), sink = sm(t, C.there + .1, C.seat), free = sm(t, C.seat + .25, C.seat + .8); const x = CRATE[0] + (CRADLE[0] - CRATE[0]) * go - .7 * sm(t, C.seat + .8, C.seat + 2), low = CRATE[1] + .36, hi = 2.14, top = CRADLE[1] + .27; let y = 2.3 + (low - 2.3) * down; if (t > C.lift) y = low + (hi - low) * up; if (t > C.there) y = hi + (top - hi) * sink; if (t > C.seat + .25) y = top + (2.3 - top) * free; const sway = .10 * (wob(t, C.go + .1, 7, 1.6) * (1 - sink) - wob(t, C.there, 8, 2) * (1 - sink));
    set(p, 'claw_cart', g => { g.position.x = x; }); set(p, 'claw_rope', g => { g.position.x = x; g.rotation.z = sway; g.scale.y = Math.max(.05, RAIL - .05 - y - .09); }); set(p, 'claw', g => { g.position.set(x + sway * (RAIL - y), y, CRATE[2]); g.rotation.z = sway; }); const o = .55 * (1 - sm(t, C.clamp - .1, C.clamp)) + .55 * sm(t, C.seat + .1, C.seat + .25); for (const s of [-1, 1]) set(p, 'claw' + s, g => { g.rotation.z = s * o; });
    const tip = lean(t); set(p, 'cradle', g => { g.rotation.z = -tip; }); set(p, 'bottle', g => { if (t < C.clamp) g.position.set(...CRATE), g.rotation.z = 0; else if (t < C.seat) { g.position.set(x + sway * (RAIL - y + .3), y - .34, CRATE[2]); g.rotation.z = sway; } else { const q = -tip; g.position.set(CRADLE[0] + Math.sin(q) * .10, CRADLE[1] - Math.cos(q) * .10, CRADLE[2]); g.rotation.z = q; } });
    set(p, 'cap', g => { const k = t - C.cap; g.visible = t > C.cap - .02 && k < 1.2; g.position.set(CRADLE[0] - .5 * k, CRADLE[1] + .22 + 2.2 * k - 4.9 * k * k, CRADLE[2] + .45 * k); g.rotation.set(k * 9, 0, k * 14); }); }
  // ---- the milk itself: pour.js
  // ---- the cookie: pin up, down the ramp, into the tongs, a dip, off across the room
  set(p, 'gatepin', g => { g.position.y = 2.46 + .10 * back(t, C.roll - .15, C.roll) * (1 - sm(t, C.roll + .5, C.roll + .8)); });
  const F = S.feed, ck = p.cookie; let open = 0, has = true, bit = false, yaw = 0, twist = 0; dir.set(0, -1, 0);
  if (F) { where.copy(F.at); tr.copy(F.trolley); open = F.open; dir.copy(F.dir); has = F.cookie; bit = F.bit; yaw = F.turn; twist = F.twist; }
  else {
    off(RAMP[2][0] + .10, RAMP[2][1] + .30, RAMP[2][2], a); off(W[0] + .058, W[1] + .50, W[2] + .02, b); off(W[0] + .058, W[1] + .40, W[2] + .02, c); const m = S.him.mouth, f = S.him.face;
    where.copy(a); where.y += .16 * (1 - sm(t, C.caught - .5, C.caught - .1)) - .16 * sm(t, C.caught - .1, C.caught); open = 1 - sm(t, C.caught, C.caught + .12); where.lerp(b, sm(t, C.caught + .15, C.dip)); where.lerp(c, sm(t, C.dip, C.wet - .1) * (1 - sm(t, C.up - .05, C.up + .3))); if (t > C.dip && t < C.up) where.y += .02 * Math.sin((t - C.dip) * 16); const over = u.copy(m).addScaledVector(f, .60).setY(m.y + .50).clone(), lift = V().copy(b); lift.y = 1.95; where.lerp(lift, sm(t, C.up + .2, C.cross)); where.lerp(over, sm(t, C.cross - .1, C.over)); where.y += .12 * Math.sin(Math.PI * lin(t, C.cross, C.over)) + .05 * wob(t, C.over, 8, 2.5);
    // to his lips from the front, leaning in; it stops there, he bites, it goes back the way it came
    const n = S.him.front, lean = sm(t, C.reach - .5, C.reach + .35) * (1 - sm(t, C.chew + .7, C.chew + 1.5)), off3 = .003 + .27 * (1 - sm(t, C.reach + .15, C.mouth)) + .30 * sm(t, C.chew + .18, C.chew + .95) - .010 * wob(t, C.chew, 30, 12); lean3(n, lean, dir); hold(tipp.copy(S.him.lips).addScaledVector(n, off3), dir, spot); where.lerp(spot, sm(t, C.reach - .5, C.reach + .2) * (1 - sm(t, C.chew + .8, C.chew + 1.7))); if (t > C.chew + 1.0) where.y += .42 * sm(t, C.chew + 1.0, C.chew + 2.6); twist = 1.35 * sm(t, C.cross + .6, C.over); bit = t > C.chew; yaw = S.him.yaw * sm(t, C.cross, C.over) + HP * (1 - sm(t, C.cross, C.over)); tr.copy(where); const lag = V().copy(where); if (t > C.cross - .3 && t < C.over + 1) { const q = Math.sin(Math.PI * lin(t, C.cross - .2, C.over)); lag.x += -.16 * q; lag.z += .02 * q; } tr.set(lag.x, CRANE.y, Math.min(R.d - .35, lag.z)); }
  crane(p, tr, where, open, dir, yaw, twist);
  if (ck) { const r = lin(t, C.roll, C.caught - .1); if (!F && S.scene && t < C.caught - .1) { const q = along(RAMP, r * r * .55 + r * .45); off(q[0], q[1] + .088, q[2], ck.position); ck.rotation.set(-(r * 1.95 / .088) , 0, HP, 'YXZ'); ck.rotation.set(0, HP, 0); ck.rotateX(HP); ck.rotateY(r * 1.95 / .088); ck.visible = t > .01; }
    else { ck.visible = has; ck.position.copy(where).addScaledVector(dir, .235); ck.quaternion.copy(qd); ck.rotateX(HP); ck.rotateY(-HP); }
    set(p, 'ck_whole', g => { g.visible = !bit; }); set(p, 'ck_bit', g => { g.visible = bit; }); set(p, 'wet', g => { g.visible = !bit && (F ? true : t > C.wet - .1); }); }
  // crumbs fall from his beard
  for (let i = 0; i < 7; i++) set(p, 'crumb' + i, g => { const k = Tm - (S.scene ? C.chew + .15 + i * .22 : S.crumb + i * .06), r = i * 2.4; g.visible = k > 0 && k < .5; if (!g.visible) return; const m = S.him.mouth, f = S.him.face; const e = Math.cos(r) * .05, o = .045 + .95 * k; g.position.set(m.x + f.x * o + f.z * e, m.y - .02 + .5 * k - 4.9 * k * k, m.z + f.z * o - f.x * e); g.rotation.set(k * 12, r, k * 7); });
  // ---- his chair
  const l = S.lie; set(p, 'backrest', g => { g.rotation.x = -.16 - .52 * l; }); set(p, 'footrest', g => { g.rotation.x = HP * .98 - (HP * .98 + .10) * l; }); set(p, 'chair_lever', g => { g.rotation.x = .9 * l; });
  // ---- the clock
  const k = S.clock; for (const n of ['door1', 'door2', 'door3']) set(p, n, g => { g.rotation.y = -1.95 * k[n]; });
  for (const [n, y] of [[1, 1.09], [2, .80]]) { const e = k['pop' + n], t = k['t' + n]; a.set(0, y, .06); b.copy(a).lerp(t, e); b.y += .10 * Math.sin(Math.PI * Math.min(1, e)); u.subVectors(b, a); const len = u.length(); set(p, 'door' + n + '_pop', g => { g.visible = e > .02; g.position.copy(b); g.rotation.y = Math.atan2(t.x, t.z - .06) * Math.min(1, e * 2); if (n > 1) g.scale.setScalar(1 + .12 * k.blow); }); set(p, 'arm' + n, g => { g.visible = e > .02; g.position.copy(a); g.scale.z = Math.max(.02, len - .06); if (len > .01) g.quaternion.setFromUnitVectors(FRONT, u.divideScalar(len)); }); }
  a.set(0, 1.545, .04); b.copy(a).lerp(k.t3, k.punch); u.subVectors(b, a); { const len = Math.max(.02, u.length()); u.divideScalar(len); if (len < .03) u.copy(FRONT); set(p, 'punch', g => { g.visible = k.door3 > .05; g.position.copy(b); g.quaternion.setFromUnitVectors(ACROSS, u); }); set(p, 'spring', g => { g.visible = k.door3 > .05; g.position.copy(a); g.scale.x = Math.max(.02, len - .10); g.quaternion.setFromUnitVectors(ACROSS, u); }); }
  const h = S.time; set(p, 'hand_m', g => { g.rotation.z = -h * Math.PI * 2; }); set(p, 'hand_h', g => { g.rotation.z = -h * Math.PI / 6; }); set(p, 'pendulum', g => { g.rotation.z = .11 * Math.sin(S.t * Math.PI); });
  // ---- the gate: every board goes up and then in under the roof
  const [, , H] = R.gate, sh = H / 7; for (let i = 0; i < 7; i++) set(p, 'board' + i, g => { const s = i * sh + H * S.gate, r = .22, v = H - .1; if (s < v) { g.position.set(0, s, 0); g.rotation.x = 0; } else { const q = Math.min(HP, (s - v) / r); g.position.set(0, v + Math.sin(q) * r, (1 - Math.cos(q)) * r + (w => w < .7 ? w : .7 + (w - .7) * .12)(Math.max(0, s - v - HP * r))); g.position.y += .05 * Math.max(0, (s - v - HP * r - .7) / sh); g.rotation.x = q; } });
}
