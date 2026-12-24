// HANDS ON 1: THE BODY. What a character's skeleton and skin say about reaching: limbs, palms, finger joints, and how fat he is at every height. Measured, never typed in, so any Mixamo
// character works (Santa, the elves, stocky bodies). Works on top of whatever clip plays: everything here writes bone quaternions in world terms, after the mixer.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;
const FING = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'], SIDES = ['Left', 'Right'], TORSO = ['Hips', 'Spine', 'Spine1', 'Spine2'];
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _p = V(), _u = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _m = new THREE.Matrix4();
export const HB = 9, AB = 20;

export class Body { constructor(scene, data = {}) { this.scene = scene; this.data = data; this.b = {}; scene.traverse(o => { if (o.isBone || /^mixamorig/.test(o.name)) this.b[o.name.replace(/^mixamorig_?:?/, '')] ??= o; if (o.isSkinnedMesh && (!this.skin || o.geometry.attributes.position.count > this.skin.geometry.attributes.position.count)) this.skin = o; });
    this.rest = new Map(); this.measure(); }

  /* ---- once, in the bind pose */
  measure() { const B = this.b, S = this.skin, sk = S.skeleton, keep = new Map(); for (const o of sk.bones) keep.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    sk.pose(); /* the root keeps what the file says: its parent may carry a scale the skeleton does not know */ for (const o of sk.bones) if (!o.parent.isBone) { const [q, r, z] = keep.get(o); o.position.copy(q); o.quaternion.copy(r); o.scale.copy(z); } this.scene.updateMatrixWorld(true); for (const o of sk.bones) this.rest.set(o, o.quaternion.clone());
    const w = n => B[n].getWorldPosition(V()), up = V(0, 1, 0); this.fwd0 = V().crossVectors(up, w('RightArm').sub(w('LeftArm'))).setY(0).normalize().negate(); if (B.LeftToeBase && w('LeftToeBase').sub(w('LeftFoot')).dot(this.fwd0) < 0) this.fwd0.negate();
    this.arm = {}; this.leg = {}; this.hand = {};
    for (const s of SIDES) { this.arm[s] = [w(s + 'Arm').distanceTo(w(s + 'ForeArm')), w(s + 'ForeArm').distanceTo(w(s + 'Hand'))]; this.leg[s] = [w(s + 'UpLeg').distanceTo(w(s + 'Leg')), w(s + 'Leg').distanceTo(w(s + 'Foot'))]; }
    this.foot0 = {}; for (const s of SIDES) this.foot0[s] = { p: w(s + 'Foot'), q: B[s + 'Foot'].getWorldQuaternion(new THREE.Quaternion()) };
    this.shoulderW = w('LeftArm').distanceTo(w('RightArm')); this.hipH = w('Hips').y; this.shoulderH = w('RightArm').y;
    /* skin points by the bone that owns them, in that bone's own space */
    const g = S.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, own = new Map(), nm = sk.bones.map(o => o.name.replace(/^mixamorig_?:?/, '')); this.low = 1e9; this.top = -1e9;
    for (let i = 0; i < P.count; i++) { let bi = 0, bw = 0; for (let j = 0; j < 4; j++) { const k = W.getComponent(i, j); if (k > bw) { bw = k; bi = I.getComponent(i, j); } } S.getVertexPosition(i, _a).applyMatrix4(S.matrixWorld); this.low = Math.min(this.low, _a.y); this.top = Math.max(this.top, _a.y); let L = own.get(nm[bi]); if (!L) own.set(nm[bi], L = []); L.push(_a.clone()); }
    this.legTop = w('LeftUpLeg').y - this.low;
    this.own = own; this.height = this.top - this.low;
    for (const s of SIDES) { const H = B[s + 'Hand'], h = w(s + 'Hand'), m1 = w(s + 'HandMiddle1'), i1 = w(s + 'HandIndex1'), p1 = w(s + 'HandPinky1'), x = m1.clone().sub(h).normalize(), ac = p1.sub(i1), n = V().crossVectors(ac, x).normalize(); if (s === 'Right') n.negate();
      n.addScaledVector(x, -n.dot(x)).normalize(); const L = h.distanceTo(m1), pts = own.get(s + 'Hand') || [], c0 = h.clone().addScaledVector(x, L * .62), near = pts.filter(q => { const d = q.clone().sub(c0), t = d.dot(x); return Math.abs(t) < L * .4 && d.addScaledVector(x, -t).length() < L; }).map(q => q.clone().sub(c0).dot(n)).filter(q => q > 0).sort((a, b) => a - b), thick = near.length ? near[Math.floor(near.length * .85)] : L * .25;
      const inv = H.getWorldQuaternion(new THREE.Quaternion()).invert(), chain = FING.map(f => { const js = [1, 2, 3, 4].map(k => B[s + 'Hand' + f + k]).filter(Boolean), use = js.slice(0, 3), pos = js.map(o => o.getWorldPosition(V())); if (!js.length) return null; const tipPts = own.get(s + 'Hand' + f + 3) || own.get(s + 'Hand' + f + js.length) || [], dir = pos[pos.length - 1].clone().sub(pos[0]).normalize(); let far = 0, rad = []; const o3 = pos[Math.min(2, pos.length - 1)]; for (const q of tipPts) { const d = q.clone().sub(o3), t = d.dot(dir); far = Math.max(far, t); if (t > 0) rad.push(d.addScaledVector(dir, -t).length()); } rad.sort((a, b) => a - b);
        const r = rad.length ? rad[Math.floor(rad.length * .5)] : L * .1, tip = Math.max(far - r, r), thumb = f === 'Thumb', to = thumb ? n.clone().multiplyScalar(.75).addScaledVector(ac.clone().normalize(), .65).normalize() : n;
        /* the axis of each joint in its parent's space: turning about it by + brings the finger to the palm */
        return { f, thumb, r, tip, js: use.map((o, k) => { const d = (pos[k + 1] ? pos[k + 1].clone().sub(pos[k]) : dir.clone()).normalize(), ax = V().crossVectors(d, to).normalize(), pin = o.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); return { o, ax: ax.applyQuaternion(pin), q0: o.quaternion.clone(), end: pos[k + 1] ? o.worldToLocal(pos[k + 1].clone()) : o.worldToLocal(pos[k].clone().addScaledVector(dir, tip)), a: 0, to: 0 }; }), last: use.length }; }).filter(Boolean);
      for (const c of chain) if (c.js.length === 3) { const j = c.js[2], p = j.o.getWorldPosition(V()), d = (B[s + 'Hand' + c.f + 4] ? B[s + 'Hand' + c.f + 4].getWorldPosition(V()).sub(p) : p.clone().sub(c.js[1].o.getWorldPosition(V()))).normalize(); j.end = j.o.worldToLocal(p.addScaledVector(d, c.tip)); }
      this.hand[s] = { bone: H, L, thick, chain, x: x.clone().applyQuaternion(inv), n: n.clone().applyQuaternion(inv), fk: 0 }; }
    /* the torso: the outermost skin of every height and direction, kept on its bone; put together again each frame by torso() */
    this.fat = []; const y0 = w('Hips').y - .28 * this.height * .5, y1 = (B.Neck ? w('Neck') : w('Head')).y, best = new Map(), ax0 = w('Hips'), ax1 = B.Neck ? w('Neck') : w('Head');
    for (const n of TORSO) for (const q of own.get(n) || []) { const h = clamp((q.y - y0) / (y1 - y0), 0, .9999), cx = ax0.x + (ax1.x - ax0.x) * clamp((q.y - ax0.y) / (ax1.y - ax0.y)), cz = ax0.z + (ax1.z - ax0.z) * clamp((q.y - ax0.y) / (ax1.y - ax0.y)), a = Math.atan2(q.x - cx, q.z - cz), k = Math.floor(h * HB) * AB + ((Math.floor((a / TAU + 1) * AB)) % AB), r = Math.hypot(q.x - cx, q.z - cz), o = best.get(k); if (!o || r > o.r) best.set(k, { r, q, n }); }
    for (const { q, n } of best.values()) this.fat.push({ o: B[n], p: B[n].worldToLocal(q.clone()) }); this.y0 = (y0 - ax0.y) / (ax1.y - ax0.y); this.tab = new Float32Array(HB * AB);
    this.belly = Math.max(...[...best.values()].filter(o => o.q.clone().sub(ax0).setY(0).normalize().dot(this.fwd0) > .8).map(o => o.r));
    for (const [o, [p, q, s]] of keep) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); } this.scene.updateMatrixWorld(true); }

  /* ---- each frame somebody asks: the torso as a table radius(height, direction) round the line hips to neck */
  torso() { const B = this.b, t = this.tab, A = this.ax0 ??= V(), Z = this.axd ??= V(); B.Hips.getWorldPosition(A); (B.Neck || B.Head).getWorldPosition(Z); Z.sub(A); this.axl = Z.length(); Z.divideScalar(this.axl); const X = this.axx ??= V(), Y = this.axy ??= V(); this.front(X); X.addScaledVector(Z, -X.dot(Z)).normalize(); Y.crossVectors(Z, X); t.fill(0);
    for (const f of this.fat) { _a.copy(f.p).applyMatrix4(f.o.matrixWorld).sub(A); const h = _a.dot(Z) / this.axl, u = Math.floor((h - this.y0) / (1 - this.y0) * HB); if (u < 0 || u >= HB) continue; const x = _a.dot(X), y = _a.dot(Y), a = Math.floor((Math.atan2(y, x) / TAU + 1) * AB) % AB, r = Math.hypot(x, y); if (r > t[u * AB + a]) t[u * AB + a] = r; }
    for (let u = 0; u < HB; u++) for (let a = 0; a < AB; a++) if (!t[u * AB + a]) { let s = 0, n = 0; for (const [i, j] of [[u, a + 1], [u, a - 1], [u, a + 2], [u, a - 2], [u - 1, a], [u + 1, a]]) if (i >= 0 && i < HB) { const r = t[i * AB + (j + AB) % AB]; if (r) { s += r; n++; } } if (n) t[u * AB + a] = s / n; } return this; }
  front(o) { return o.copy(this.face || this.fwd0); }
  /* metres from the skin of the belly (minus = inside); out = the way to safety */
  clear(p, out) { _a.copy(p).sub(this.ax0); const h = _a.dot(this.axd) / this.axl, x = _a.dot(this.axx), y = _a.dot(this.axy), r = Math.hypot(x, y); if (out) out.set(0, 0, 0).addScaledVector(this.axx, x / (r || 1)).addScaledVector(this.axy, y / (r || 1)); const u = (h - this.y0) / (1 - this.y0) * HB - .5; if (u > HB + .5 || u < -1.5) return 9; const u0 = clamp(Math.floor(u), 0, HB - 1), u1 = Math.min(HB - 1, u0 + 1), fu = clamp(u - u0), a = (Math.atan2(y, x) / TAU + 1) * AB - .5, a0 = Math.floor(a), fa = a - a0, T = (i, j) => this.tab[i * AB + ((j % AB) + AB) % AB], R = (T(u0, a0) * (1 - fa) + T(u0, a0 + 1) * fa) * (1 - fu) + (T(u1, a0) * (1 - fa) + T(u1, a0 + 1) * fa) * fu; return r - R; }
  /* how far his front sticks out at this height over the floor, straight ahead of the hips */
  frontAt(y) { const h = (y - this.ax0.y) / this.axl, u = clamp(Math.floor((h - this.y0) / (1 - this.y0) * HB), 0, HB - 1); let r = 0; for (const a of [AB - 2, AB - 1, 0, 1]) r = Math.max(r, this.tab[u * AB + a]); return r; }

  /* ---- turning bones in world terms */
  turn(n, axis, a) { const b = typeof n === 'string' ? this.b[n] : n; if (!b || Math.abs(a) < 1e-5) return; _q.setFromAxisAngle(axis, a); this.spin(b, _q); }
  spin(b, q) { b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq).invert(); b.quaternion.copy(_pq.multiply(_q2.copy(q).multiply(_wq))).normalize(); b.updateMatrixWorld(true); }
  aim(b, child, to, k = 1) { b.getWorldPosition(_a); child.getWorldPosition(_b); _u.subVectors(_b, _a).normalize(); _q.setFromUnitVectors(_u, to); if (k < 1) _q.slerp(_q2.identity(), 1 - k); this.spin(b, _q.clone()); }
  /* two bones: `end` onto target, the joint towards pole */
  limb(up, mid, end, target, pole, k = 1) { up.getWorldPosition(_a); mid.getWorldPosition(_b); end.getWorldPosition(_c); const la = _a.distanceTo(_b), lb = _b.distanceTo(_c), d = clamp(_d.subVectors(target, _a).length(), Math.abs(la - lb) + .002, (la + lb) * .998); _d.normalize(); _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, 1, 0); _p.normalize(); const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    _e.copy(_d).multiplyScalar(ca).addScaledVector(_p, sa).normalize(); this.aim(up, mid, _e, k); mid.getWorldPosition(_b); _e.subVectors(target, _b).normalize(); this.aim(mid, end, _e, k); }
  /* where the elbow would be */
  elbow(s, target, pole, out) { const [la, lb] = this.arm[s]; this.b[s + 'Arm'].getWorldPosition(_a); const d = clamp(_d.subVectors(target, _a).length(), Math.abs(la - lb) + .002, (la + lb) * .998); _d.normalize(); _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1); return out.copy(_a).addScaledVector(_d, la * ca).addScaledVector(_p, la * Math.sqrt(1 - ca * ca)); }

  /* ---- the hand: its palm onto a point, facing `n` (out of the palm), fingers along `x` */
  palm(s, out = V()) { const H = this.hand[s]; H.bone.getWorldPosition(out); H.bone.getWorldQuaternion(_wq); return out.addScaledVector(_e.copy(H.x).applyQuaternion(_wq), H.L * .62).addScaledVector(_e.copy(H.n).applyQuaternion(_wq), H.thick); }
  handQ(s, n, x, out) { const H = this.hand[s], N = _a.copy(n).normalize(), X = _b.copy(x).addScaledVector(N, -x.dot(N)).normalize(), Z = _c.crossVectors(X, N); _m.makeBasis(X, N, Z); out.setFromRotationMatrix(_m); const z = _d.crossVectors(H.x, H.n); _m.makeBasis(H.x, H.n, z); return out.multiply(_q.setFromRotationMatrix(_m).invert()); }
  wrist(s, at, q, out) { const H = this.hand[s]; return out.copy(at).sub(_e.copy(H.x).multiplyScalar(H.L * .62).addScaledVector(H.n, H.thick).applyQuaternion(q)); }
  setHand(s, q, k = 1) { const b = this.hand[s].bone; b.getWorldQuaternion(_wq); _q.copy(_wq).slerp(q, k); b.parent.getWorldQuaternion(_pq).invert(); b.quaternion.copy(_pq.multiply(_q)).normalize(); b.updateMatrixWorld(true); }

  /* ---- fingers. close(): curl every joint until the skin meets the thing. dist(p) = metres from its surface */
  curl(s, f, k, a) { const j = this.hand[s].chain[f].js[k]; j.o.quaternion.setFromAxisAngle(j.ax, a).multiply(j.q0); j.o.updateMatrixWorld(true); }
  close(s, dist, { max = [1.45, 1.6, 1.15], tmax = [.7, .8, .8], open = -.12 } = {}) { const H = this.hand[s]; H.chain.forEach((c, f) => { const M = c.thumb ? tmax : max; c.js.forEach((j, k) => { this.curl(s, f, k, k ? 0 : open); });
      c.js.forEach((j, k) => { let a = k ? 0 : open, lo = a; const hit = x => { this.curl(s, f, k, x); for (let m = k; m < c.js.length; m++) { const o = c.js[m]; o.o.localToWorld(_p.copy(o.end)); if (dist(_p) < c.r * .8) return true; o.o.getWorldPosition(_u).lerp(_p, .5); if (dist(_u) < c.r * .85) return true; } return false; };
        while (a < M[k] && !hit(a)) { lo = a; a += .12; } if (a >= M[k]) a = M[k]; else { let hi = a; for (let n = 0; n < 4; n++) { const m = (lo + hi) / 2; if (hit(m)) hi = m; else lo = m; } a = lo; } j.to = a; this.curl(s, f, k, a); }); }); return this; }
  shape(s, a) { this.hand[s].chain.forEach(c => c.js.forEach((j, k) => { j.to = c.thumb ? a[1][k] : a[0][k]; })); }
  /* the fingers on top of the clip: fk 0 = the clip's, 1 = as closed */
  fingers(s, fk, dt = 1) { const H = this.hand[s], g = 1 - Math.exp(-22 * dt); H.chain.forEach(c => c.js.forEach(j => { j.a += (j.to - j.a) * g; if (fk <= .001) return; _q.setFromAxisAngle(j.ax, j.a).multiply(j.q0); j.o.quaternion.slerp(_q, fk); })); if (fk > .001) H.bone.updateMatrixWorld(true); }
}
export { V, clamp, SIDES, FING };
