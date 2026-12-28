// What the green truck does while Santa drives it (and what goes on in its bed): every wheel goes up and down by itself over what lies there, axles, coils and dampers with it; the body rocks long after; the whip antenna swings;
// the snow slides off the roof, once and for good; the tree and the milk crate stand loose in the bed; and HIS BAG: has he got it with him when he wants to get in, he heaves it into the bed first (assets/sack), there it slides a little in curves, and he pulls it out again when he is out.
// const C = await crew(S, H, A, J, snow, snd, o); C.first(enter), C.after(), C.step(dt) once a frame, after the truck is where it belongs
import * as T from 'three';
import { V, clamp } from '../rig.js';
import { K } from '../car.js';
import { REST } from '../truck.js';
// travel: how far a wheel comes up and hangs down (m); pack: how much of loose snow is left under a tyre; ahead: so far before the hub it meets it; heave: the body on its springs (k, damping)
export const RUN = { up: .15, down: .17, pack: .62, ahead: .34, heave: [46, .17], give: .55,
  // the whip: how quickly it swings, how long, how far the wind presses it back
  whip: [88, .045, .040],
  // the snow on the roof: after so many seconds' driving, or a hard curve / a hard brake (m/s2)
  snow: { first: 2.0, last: 11, curve: 3.4, brake: 3.2 },
  // loose things: from which pull on they begin to slide, how strongly it brakes them (m/s2); where they can go [x0, x1, z0, z1], car's own metres, seen from where they stand
  grip: 1.5, rub: 1.1, crate: [-.05, .16, -.10, .10], tree: [-.10, .06, -.08, .10], bag: [-.17, .17, -.16, .22] };
export async function crew(S, H, A, J, snow, snd, { fling, D }) {
  const p = A.parts, v = V(0, 0, 0), m4 = new T.Matrix4(), q = new T.Quaternion(), WH = ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR'], off = [0, 0, 0, 0], R = Math.random;
  const rest = (REST.top - REST.axle - .05) * K, top = REST.top * K, half = .60 * K;
  let sag = 0, vs = 0, lat = 0, lon = 0, on = false;
  // ---- wheels, axles, springs
  const lies = (x, z) => { const h = snow.at(x, z); return snow.ground(x, z) + (h > .05 ? (h - .05) * RUN.pack : 0); };
  const legs = dt => { const c = Math.cos(J.yaw), n = Math.sin(J.yaw), e = Math.abs(J.v) > .15 ? Math.sign(J.v) * RUN.ahead : 0; let mean = 0; const h = WH.map((w, i) => { const s = i % 2 ? -1 : 1, z = (i > 1 ? D.rear : D.rear + D.base) + e, x = s * .89 * K; return lies(J.pos.x + c * x + n * z, J.pos.z - n * x + c * z); }), plane = h.map((_, i) => { const s = i % 2 ? -1 : 1, z = i > 1 ? D.rear : D.rear + D.base, x = s * .89 * K; return snow.ground(J.pos.x + c * x + n * z, J.pos.z - n * x + c * z); });
    for (let i = 0; i < 4; i++) { const to = clamp(h[i] - plane[i], 0, .34); off[i] += (to - off[i]) * (1 - Math.exp(-(to > off[i] ? 16 : 11) * dt)); mean += off[i] / 4; }
    // the body follows what the wheels do, late, and too far
    const [k, d] = RUN.heave; const pull = -mean * RUN.give; vs += (k * (pull - sag) - 2 * Math.sqrt(k) * d * vs) * dt; sag = clamp(sag + vs * dt, -.24, .10); J.sag = sag; J.vl += ((off[0] + off[2] - off[1] - off[3]) * 1.1) * dt * 8 * clamp(Math.abs(J.v)); J.vp -= ((off[0] + off[1] - off[2] - off[3]) * .8) * dt * 8 * clamp(Math.abs(J.v));
    // what the springs cannot give any more takes the body along
    WH.forEach((w, i) => { const g = p[w], y0 = REST.axle * K, y = g.position.y + off[i]; g.position.y = clamp(y, y0 - RUN.down, y0 + RUN.up); });
    for (const [ax, l, r, s] of [['axleF', 0, 1, 'F'], ['axleB', 2, 3, 'B']]) { const a = p[WH[l]].position, b = p[WH[r]].position, g = p[ax], y = (a.y + b.y) / 2, t = (a.y - b.y) / (a.x - b.x || 1); g.position.y = y; g.rotation.z = Math.atan(t); for (const [n1, x] of [['L', half], ['R', -half]]) { const C = p['spring' + s + n1]; if (C) C.scale.y = clamp((top - (y + t * x) - .05 * K) / rest, .45, 1.6); } } };
  // ---- the whip: three pieces, each bends a third
  let ax = 0, wx = 0, az = 0, wz = 0, lean0 = 0, pitch0 = 0; const whip = dt => { const [k, d, wind] = RUN.whip, n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; const kickX = clamp((J.lean - lean0) / Math.max(dt, .004), -3, 3), kickZ = clamp((J.pitch - pitch0) / Math.max(dt, .004), -3, 3); lean0 = J.lean; pitch0 = J.pitch; for (let i = 0; i < n; i++) { wx += (k * (-lat * .030 - ax) - 2 * Math.sqrt(k) * d * wx - kickX * 7) * h; ax += wx * h; wz += (k * (-lon * .028 - J.v * Math.abs(J.v) * wind * .1 - az) - 2 * Math.sqrt(k) * d * wz + kickZ * -7) * h; az += wz * h; } ax = clamp(ax, -.8, .8); az = clamp(az, -.8, .8); for (let i = 0; i < 3; i++) p['ant' + i]?.rotation.set(az * (.24 + i * .10), 0, -ax * (.24 + i * .10)); };
  // ---- the snow on the roof
  const roof = p.roofsnow, r0 = roof?.position.clone(); let fall = roof ? { ph: 'lies', t: 0 } : null; const dir = V(0, 0, 0), at = V(0, 0, 0), vel = V(0, 0, 0), mw = new T.Matrix4(), eu = new T.Euler(); let spin = V(0, 0, 0), turn = V(0, 0, 0), drove = 0;
  const slide = dt => { if (!fall) return; const F = fall; if (F.ph === 'lies') { if (J.state === 'drive' && Math.abs(J.v) > 1.5) drove += dt; const s = RUN.snow; if (J.state !== 'drive' || drove < s.first) return; if (Math.abs(lat) > s.curve) dir.set(-Math.sign(lat), 0, 0); else if (lon < -s.brake) dir.set(0, 0, 1); else if (drove > s.last) dir.set(R() < .5 ? 1 : -1, 0, 0); else return; F.ph = 'goes'; F.t = 0; snd.go('slip', .8, .8); return; }
    F.t += dt;
    if (F.ph === 'goes') { /* first a jerk, it holds once more, then it goes */ const u = F.t, l = (u < .35 ? .10 * Math.sin(u / .35 * 1.571) : .10 + Math.max(0, u - .55) ** 2 * 3.4) * K; roof.position.copy(r0).addScaledVector(dir, l); const far = l > (dir.z ? .80 : .74) * K, tip = clamp((l - .35 * K) / (.4 * K)) * .42; roof.rotation.set(dir.z * tip, 0, -dir.x * tip); if (tip > 0) roof.position.y -= tip * .16; if (far) { roof.updateWorldMatrix(true, false); at.setFromMatrixPosition(roof.matrixWorld); q.setFromRotationMatrix(m4.extractRotation(roof.matrixWorld)); turn.setFromEuler(eu.setFromQuaternion(q)); v.copy(dir).applyQuaternion(A.root.quaternion); vel.set(Math.sin(J.yaw) * J.v + v.x * 2.4, -.6, Math.cos(J.yaw) * J.v + v.z * 2.4); spin.set(dir.z * 2.6, .3, -dir.x * 2.6); F.ph = 'falls'; F.t = 0; } return; }
    if (F.ph === 'falls') { vel.y -= 9.8 * dt; at.addScaledVector(vel, dt); turn.addScaledVector(spin, dt); const g = snow.ground(at.x, at.z); if (at.y < g + .30) { roof.visible = false; F.ph = 'gone'; fling(at.x, g + .3, at.z, 34, vel.x * .4, 3.2, vel.z * .4, .19); snow.pile(at.x, at.z, .95, .34); snd.go('snow', 1, .7); snd.go('thump', .7, .8); fall = null; return; } mw.compose(at, q.setFromEuler(eu.set(turn.x, turn.y, turn.z)), v.set(1, 1, 1)); m4.copy(roof.parent.matrixWorld).invert().multiply(mw).decompose(roof.position, roof.quaternion, roof.scale); } };
  // ---- what is loose in the bed: o.x, o.z = how far it has slid
  const thing = (box, home, set, hit) => ({ x: 0, z: 0, vx: 0, vz: 0, box, home, set, hit }), loose = [];
  if (p.crate) loose.push(thing(RUN.crate, p.crate.position.clone(), (o, dt) => { p.crate.position.set(o.home.x + o.x, o.home.y, o.home.z + o.z); }, h => { snd.go('glass', Math.min(.5, h * .35), 1.2); }));
  if (p.tree) loose.push(thing(RUN.tree, p.tree.position.clone(), (o, dt) => { p.tree.position.set(o.home.x + o.x, o.home.y, o.home.z + o.z); p.tree.rotation.set(REST.treeRot[0] + J.sagv * .05, REST.treeRot[1], REST.treeRot[2] - o.x * .9); }, h => { snd.go('wood', Math.min(.35, h * .25), .8); }));
  const SP = A.spots?.cargo, spot = SP?.at || SP, bagHome = spot && [...spot], bag = spot && thing(RUN.bag, V(0, 0, 0), o => { spot[0] = bagHome[0] + o.x; spot[2] = bagHome[2] + o.z; }, h => { snd.go('thump', Math.min(.7, h * .5), .9); J.vl += Math.sign(lat) * -.12 * h; });
  const drift = (o, dt) => { const step1 = (a, v0) => { if (Math.abs(v0) < .02 && Math.abs(a) < RUN.grip) return 0; const f = Math.sign(v0 || a) * RUN.rub; let w = v0 + (a * .55 - f) * dt; if (v0 && Math.sign(w) !== Math.sign(v0) && Math.abs(a) < RUN.grip) w = 0; return w; }; o.vx = step1(-lat, o.vx); o.vz = step1(-lon, o.vz); o.x += o.vx * dt; o.z += o.vz * dt; const [a, b, c, d] = o.box; const wall = (k, w, lo, hi) => { if (o[k] < lo || o[k] > hi) { const h = Math.abs(o[w]); o[k] = clamp(o[k], lo, hi); o[w] *= -.18; if (h > .28) o.hit(h); } }; wall('x', 'vx', a * K, b * K); wall('z', 'vz', c * K, d * K); o.set(o, dt); };
  // ---- his bag
  const sack = () => S.sack, mineBag = () => sack()?.state === 'cargo' && S.sleigh?.A === A; if (spot) S.sleigh ||= { A, J }; let put = false;
  const E = { off, get sag() { return sag; }, get snowed() { return fall ? fall.ph : 'gone'; }, bag, loose,
    first(go) { const K2 = sack(); if (put || !K2 || S.sleigh?.A !== A || J.state !== 'park' || K2.state === 'cargo') return false; put = true; const r = !!K2.load(() => { go(); put = false; }); if (!r) put = false; return r; },
    after() { if (mineBag()) setTimeout(() => sack()?.unload?.(), 0); },
    step(dt) { if (dt <= 0) return; J.sagv = vs; { const w = clamp(J.turn ? J.turn * J.v : 0, -9, 9), a = J.state === 'drive' ? clamp(J.acc || 0, -9, 9) : 0; lat += ((J.state === 'drive' ? w : 0) - lat) * (1 - Math.exp(-7 * dt)); lon += (a - lon) * (1 - Math.exp(-9 * dt)); }
      
      legs(dt); whip(dt); slide(dt); for (const o of loose) drift(o, dt); const has = mineBag(); if (has && !on) { /* it has just come down in there */ vs += 1.0; J.vp -= .10; snd.go('thump', .9, .7); } on = has; if (bag) { if (has) { drift(bag, dt); A.root.updateMatrixWorld(true); sack().ride(dt); } else { bag.x = bag.z = bag.vx = bag.vz = 0; bag.set(bag); } } } };
  return E;
}
