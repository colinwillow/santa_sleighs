// THE CARS HE CAN DRIVE IN THE PARKING LOT (street.html?lot=1): the ice cream van, and the small hatchback he just fits into (drive/smallrun.js).
// The ice cream van: It is open: the hatch throws its light on the snow, the ice cream on the roof turns, the music box plays softly when he is near. Nothing else there does that.
// const L = await lotvan(S, r, cam, H, q); L.step(dt) once a frame before H.step. In and out by the hand button (drive/index.js). It steers like Cyanide's cars (wheel: 1 there)
// It stands a few steps from where he begins, so it is loaded together with the place and nothing is swapped later. It is not in layouts/lot.json for that reason: AT is its place; SMALL the same for the hatchback
import * as T from 'three';
import { drive } from './drive/index.js';
import { pool } from './fly/shots.js';
// x, z, yaw: the hatch towards him, the nose at the open ground. top: metres a second, acc: how quickly it gets there
export const VAN = { AT: [2.5, 3.2, -1.72], top: 9.5, acc: 1.1, push: 4, every: .09 };
export const SMALL = { AT: [-6.4, 2.2, .2], top: 9, acc: 1.25 };
export async function lotvan(S, r, cam, H, q) {
  const P = H.P, A = globalThis.PLACE, UP = new T.Vector3(0, 1, 0), up = new T.Vector3(), at = new T.Vector3(), qt = new T.Quaternion(), m4 = new T.Matrix4(), one = new T.Vector3();
  // the lot is cleared: no deep snow, only the tracks of its tyres, the oldest go first
  const N = 360, g = new T.PlaneGeometry(.2, .46).rotateX(-Math.PI / 2), marks = pool(S, g, N, 3), last = [], c = new T.Color(.17, .26, .235); let n = 0, w = 0; for (let i = 0; i < N; i++) marks.setColorAt(i, c);
  const snow = { ground: (x, z) => S.ground(x, z), at: () => .04, step() { }, pile() { }, blade: () => 0, show() { },
    mark(x, z, yaw, a, b, d) { if (d !== .02) return; const k = w++ % 4, o = last[k] ||= { x: 1e3, z: 0 }; const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .4) return; const mx = x - dx / 2, mz = z - dz / 2; o.x = x; o.z = z; if (l > 2) return; marks.setMatrixAt(n = (n + 1) % N, m4.compose(up.set(mx, S.ground(mx, mz) + .012 + (n % 7) * .0006, mz), qt.setFromAxisAngle(UP, Math.atan2(dx, dz)), one.set(1, 1, l / .46 * 1.08))); marks.instanceMatrix.needsUpdate = true; marks.visible = true; } };
  let next = 0; const ram = (J, dir) => { if (next > 0) return; next = VAN.every; at.set(J.pos.x + dir.x * 2.5, J.pos.y + .8, J.pos.z + dir.z * 2.5); S.shove?.(at, 1.15 + Math.abs(J.v) * .05, { x: dir.x, z: dir.z }, Math.min(VAN.push, 2.2 + Math.abs(J.v) * .4), 'body'); };
  const park = async (id, C, more) => { const stage = { A: null, dark: { visible: false }, still: true }, D = await drive(S, r, cam, H, q, { id, start: C.AT, snow, wheel: 1, top: C.top, acc: C.acc, ram, light: /cart|trash|cone|chair|sled|newsbox|crate|drum|bike|skates|bench_news|present|tins|wood_post/, gives: /round|sedan|wagon|pickup|^van|camper|dumpster|clothes_box|mailbox|kettle/, still(on) { stage.still = on; A?.shade(); }, ...more }), J = D.J; stage.A = D.A; (S.hunts ||= []).push(stage);
    // who strikes at him strikes the car: it rocks, he does not feel it
    J.struck = (p, k) => { const s = Math.cos(J.yaw) * (p.x - J.pos.x) - Math.sin(J.yaw) * (p.z - J.pos.z) > 0 ? 1 : -1; J.vl -= s * Math.min(1.2, .35 + k * .06); D.thud(); }; return D; };
  const small = await park('small', SMALL), D = await park('icecream', VAN, { open: true }), all = [D, small]; S.drive = D.J;
  let on = null; A?.shade();
  // whichever he sits in is THE car for everybody else (S.drive, window.DRIVE)
  window.LOTCARS = all;
  return { D, small, all, step(dt) { next -= dt; const now = all.find(d => d.riding()) || null; if (now !== on) { on = now; S.calm = !!on; if (on) { S.drive = on.J; window.DRIVE = on; } } let n = null; for (const d of all) { if (Math.hypot(P.pos.x - d.J.pos.x, P.pos.z - d.J.pos.z) < 40) { n ||= [0, 0]; n[0] += d.A.tris; n[1] += d.A.draws; } d.A.root.visible = !S.indoors; d.step(dt); } if (A?.extra) A.extra.car = n; } };
}
