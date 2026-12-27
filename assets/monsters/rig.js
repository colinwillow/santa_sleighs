// What every monster shares: springs with weight, feet that stay where they are put, falling to pieces, and the few calls a game needs.
//   A.setState(name)   asleep wake stand walk (on the spot) go (forwards) attack hit dead
//   A.aimAt(x, y, z)   what the eyes follow, in the monster's own axes; aimAt() = look about by itself
//   A.drive(vx, vz, turn)  metres and radians a second for `go`, in the axes it is facing; without it, it walks round in a ring
//   A.pos, A.yaw       where it has got to;  A.state2 its state;  A.hot = its blow counts right now
import * as T from 'three';
import { rnd } from '../../pieces/corner/build.js';
import { pack } from './skin.js';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, ramp = (a, b, x) => clamp((x - a) / (b - a));
export const back = (k, s = 1.7) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2, snap = k => 1 - (1 - k) ** 4;
export class Spring { constructor(k = 120, c = 12, x = 0) { this.k = k; this.c = c; this.x = this.to = x; this.v = 0; } step(dt) { const n = Math.max(1, Math.ceil(dt * 150)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.to - this.x) * this.k * h; this.v *= Math.exp(-this.c * h); this.x += this.v * h; } return this.x; } set(x) { this.x = this.to = x; this.v = 0; } }
const Y = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), m1 = new T.Matrix4();
// a limb of two pieces from h to e, bending towards `up`; pieces are built along +y, their width along x
const d = new T.Vector3(), s = new T.Vector3(), b = new T.Vector3(), kn = new T.Vector3(), z = new T.Vector3();
export function along(g, from, dir, side) { z.crossVectors(side, dir).normalize(); s.crossVectors(dir, z).normalize(); m1.makeBasis(s, dir, z); g.quaternion.setFromRotationMatrix(m1); g.position.copy(from); }
export function limb(up, low, h, e, la, lb, bend, k = 1) {
  la *= k; lb *= k; d.subVectors(e, h); let D = d.length() || 1e-4; const st = Math.max(1, D / ((la + lb) * .985)); la *= st; lb *= st; D = Math.max(D, Math.abs(la - lb) * 1.02 + .001); d.normalize(); b.copy(bend).addScaledVector(d, -bend.dot(d)).normalize(); const side = v3.crossVectors(b, d).normalize().clone(), c = clamp((la * la + D * D - lb * lb) / (2 * la * D), -1, 1);
  kn.copy(h).addScaledVector(d, la * c).addScaledVector(b, la * Math.sqrt(1 - c * c)); v1.subVectors(kn, h).normalize(); along(up, h, v1.clone(), side); up.scale.set(k, st * k, k); v1.subVectors(e, kn).normalize(); along(low, kn, v1.clone(), side); low.scale.set(k, st * k, k); return kn;
}
export class Beast {
  constructor(o = {}) { this.o = o; this.R = rnd(o.seed || 1); this.pos = new T.Vector3(); this.yaw = 0; this.v = new T.Vector3(); this.turn = 0; this.state = 'asleep'; this.t = 0; this.aim = null; this.hot = false; this.S = {}; this.bits = null; this.want = null; this.gone = new Set(); this.gaze = { x: 0, y: 0, tx: 0, ty: 0, n: 0 }; this.on = false; }
  spring(n, k, c, x) { return this.S[n] = new Spring(k, c, x); }
  // hung on the object the kit returns
  ready(A, soft) { if (this.on) return; this.on = true; pack(A, soft, this.constructor.name.toLowerCase()); this.A = A; this.p = A.parts; this.rest = {}; for (const n in A.parts) { const g = A.parts[n]; this.rest[n] = { par: g.parent, p: g.position.clone(), q: g.quaternion.clone() }; }
    Object.assign(A, { beast: this, setState: s => this.setState(s), aimAt: (x, y, z) => { this.aim = x === undefined ? null : new T.Vector3(x, y, z); }, drive: (x, z, t) => { this.want = x === undefined ? null : [x, z, t]; }, pos: this.pos }); Object.defineProperties(A, { yaw: { get: () => this.yaw }, hot: { get: () => this.hot }, state2: { get: () => this.state } }); this.reset(); this.step(0, 0); }
  acts() { const o = {}; for (const s of this.states) o[s] = { time: .01, start: (_, p) => this.go1(s, p) }; return o; }
  go1(s, parts) { if (!this.on) this.late(parts); this.setState(s); }
  late(parts) { const k = Object.keys(parts)[0]; let r = parts[k]; while (r.parent && !r.userData.stage && r.name) r = r.parent; this.ready({ root: r, parts }, this.soft); }
  tick(dt, t, parts) { if (!this.on) this.late(parts); this.step(Math.min(dt, .05), t); if (this.A?.lean) { const e = this.A.root.matrixWorld.elements; this.A.lean(this.bits ? 'still' : this.state === 'wake' ? 'still' : this.gone.size || this.torn || e[5] < .93 * Math.hypot(e[4], e[5], e[6]) ? 'all' : this.state === 'asleep' ? 'asleep' : 'whole', dt); } if (this.A) this.A.moving ||= this.state !== 'asleep' && !(this.bits && this.bits.every(b => b.still > .5)); }
  setState(s) { if (this.bits && s !== 'dead') this.together(); if (s === 'asleep' || (s === 'wake' && this.state !== 'asleep')) this.reset(); else if (this.state === 'asleep' && s !== 'wake') this.up(); this.state = s; this.t = 0; this.hot = false; this.enter?.(s); }
  after(t0, dt, at) { return t0 < at && t0 + dt >= at; }
  // the eyes: jumps, not sweeps; now and then a long stare
  look(dt, wide = 1) { const g = this.gaze; g.n -= dt; if (this.aim) { v1.copy(this.aim).sub(v2.set(this.pos.x, this.eyeY || .7, this.pos.z)); const a = Math.atan2(v1.x, v1.z) - this.yaw; g.tx = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -.9, .9); g.ty = clamp(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -.6, .6); } else if (g.n < 0) { g.n = this.R() < .3 ? 1.2 + this.R() * 1.6 : .18 + this.R() * .7; g.tx = (this.R() - .5) * 1.5 * wide; g.ty = (this.R() - .55) * .55 * wide; if (this.R() < .35) g.tx = g.ty = 0; } const k = 1 - Math.exp(-28 * dt); g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k; return g; }
  // to pieces. Every piece is a box that falls, bounces, slides and lies down on its flat side; round ones roll
  apart(names, power = 1, up = 1, round = {}) {
    this.bits = []; const r = this.A.root; r.updateMatrixWorld(true); const mid = v1.set(this.pos.x, 0, this.pos.z).clone(), off = [...this.gone].map(n => this.p[n]), up1 = new Map(names.map(n => [n, this.p[n] && (g => { while (g) { if (off.includes(g)) return true; g = g.parent; } return false; })(this.p[n])])), lying = n => up1.get(n);
    for (const n of names) { const g = this.p[n]; if (!g || lying(n)) continue; r.attach(g); const f = this.A.info[n], c = f.c.clone().multiply(g.scale).applyQuaternion(g.quaternion).add(g.position), a = c.clone().sub(mid); a.y = 0; if (a.length() < .02) a.set(this.R() - .5, 0, this.R() - .5); a.normalize();
      this.bits.push({ g, f, n, c, r: round[n] || 0, h: f.h.clone().multiply(g.scale).max(v2.set(.006, .006, .006)), v: a.multiplyScalar(power * (.5 + this.R() * 1.5)).add(v2.set(0, up * (1 + this.R() * 1.7), 0)).clone(), w: new T.Vector3(this.R() - .5, this.R() - .5, this.R() - .5).multiplyScalar(9 * power + 3), still: 0, wait: 0, flat: -1 }); const B = this.bits.at(-1), z = [B.h.x, B.h.y, B.h.z], o = [0, 1, 2].sort((i, j) => z[i] - z[j]); if (z[o[0]] < z[o[1]] * .6) B.flat = o[0]; }
    this.enterBits?.(this.bits); }
  together() { for (const n in this.rest) { const g = this.p[n], r = this.rest[n]; r.par.add(g); g.position.copy(r.p); g.quaternion.copy(r.q); g.scale.set(1, 1, 1); } this.bits = null; }
  fall(dt) { for (const b of this.bits) { if (b.still > .5) continue; if (b.wait > 0) { b.wait -= dt; continue; } const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let i = 0; i < n; i++) { b.v.y -= 17 * h; b.c.addScaledVector(b.v, h); const w = b.w.length(); if (w > .01) b.g.quaternion.premultiply(q1.setFromAxisAngle(v1.copy(b.w).divideScalar(w), w * h)); m1.makeRotationFromQuaternion(b.g.quaternion); const e = m1.elements, low = b.r || Math.abs(e[1]) * b.h.x + Math.abs(e[5]) * b.h.y + Math.abs(e[9]) * b.h.z;
        if (b.c.y < low + .002) { b.c.y = Math.max(b.c.y, low); if (b.v.y < -.7) { b.w.multiplyScalar(.7); b.v.y *= -.32; } else b.v.y = Math.max(0, b.v.y);
          if (b.r) { const f = Math.exp(-1.7 * h); b.v.x *= f; b.v.z *= f; b.w.set(b.v.z, 0, -b.v.x).divideScalar(b.r); if (Math.hypot(b.v.x, b.v.z) < .05) b.still += h; }
          else { const f = Math.exp(-7 * h); b.v.x *= f; b.v.z *= f; b.w.multiplyScalar(Math.exp(-6 * h)); let best = 0, ax = b.flat; if (ax < 0) for (let k = 0; k < 3; k++) { const sc = Math.abs(e[k * 4 + 1]) / Math.max(.02, b.h.getComponent(k)); if (sc > best) { best = sc; ax = k; } } v1.set(e[ax * 4], e[ax * 4 + 1], e[ax * 4 + 2]); const sg = b.sign || (v1.y < 0 ? -1 : 1); v1.multiplyScalar(sg); v2.crossVectors(v1, Y); b.w.addScaledVector(v2, 90 * h); if (v2.length() < .03 && b.v.length() < .15) b.still += h; } } }
      b.g.position.copy(b.c).sub(v1.copy(b.f.c).multiply(b.g.scale).applyQuaternion(b.g.quaternion)); } this.rolled?.(dt); }
  // walking: moves the body and tells planted feet how far the ground went under it (on the spot)
  travel(dt, vx, vz, turn, spot) { this.yaw += turn * dt; const c = Math.cos(this.yaw), s2 = Math.sin(this.yaw), dx = (vx * c + vz * s2) * dt, dz = (vz * c - vx * s2) * dt; this.v.set(dx / (dt || 1), 0, dz / (dt || 1)); if (spot) for (const f of this.feet || []) { f.p.x -= dx; f.p.z -= dz; } else { this.pos.x += dx; this.pos.z += dz; } }
  // a point given in the body's axes, in the monster's root axes
  out(x, y, z2, o = new T.Vector3()) { const c = Math.cos(this.yaw), s2 = Math.sin(this.yaw); return o.set(this.pos.x + x * c + z2 * s2, y, this.pos.z + z2 * c - x * s2); }
}
