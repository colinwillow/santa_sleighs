// The camera of a fight inside a small room. The game's camera stays as it is and is only led: it is turned the way a thumb would turn it, so the stick always means what one sees.
//   phone lying: it swings round until the nearest monster stands beside him and not between him and the lens
//   phone upright: it looks along the line between the two, over his shoulder, from higher up and further back: he stands low in the picture and the monster above him
// and it steps back as far as it takes for that monster to fill no more than HALF of the picture's height, with its face in the picture, and Santa whole. A swipe of the player's has the say for a while.
// One camera has the picture (camera.js: F.place): inside the room's, outside the street's, whether there is a fight or not. in() says which: true from the door line on, false again only a metre outside it (A.holds, assets/see.js). A stool or a blow never changes it.
//   const L = lens(H, cam, () => foes that are awake, { in(), on(): a fight in here, box: () => the room for CAM.small, she: () => the waitress }); L.step(dt) every frame, L.end(); L.big: do not draw her now
import * as T from 'three';
import { CAM } from '../../pieces/corner/santa/camera.js';
// she is left out of the picture only when the camera is this near to her (m): her head coming up over the counter is what one is to see
const LENS = 1.25;
export const BACK = { half: .5, edge: .92, most: 2, out: 4.5, home: 1.3, near: 3.6, swing: 3.4, fastest: 2.5, hands: 1.8 }, TALL = { near: 8, over: .40, big: .10, from: .30, to: .08, dist: 5.8, down: .27, least: .7, /* nobody about: nearer and flatter, in so many times per second */ calm: 4.0, flat: .10, ease: 1.6 };
export function lens(H, cam, foes, o) {
  const { C, P } = H, was = C.place, f = new T.Vector3(), r = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), flat = new T.Vector3(); let back = 0, want = 0, side = 1, hand = 0, fed = 0, one = null, going = false, small = null, big = false; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), tall = () => innerHeight > innerWidth;
  // how far to turn, and which way
  const aim = () => { let d1 = 1e9, best = null; for (const q of foes()) { const d = Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z) - (q === one ? .8 : 0); if (d < d1) { d1 = d; best = q; } } one = best; if (!one) return 0; const x = one.pos.x - P.pos.x, z = one.pos.z - P.pos.z, d = Math.hypot(x, z), T1 = tall(); if (d < .2 || d > (T1 ? TALL.near : BACK.near)) return 0; const gap = wrap(Math.atan2(x, z) - C.yaw);
    if (T1) { /* gap = PI: it stands straight behind him. a little beside that, so that he does not cover it */ const over = (one.h > 2 ? TALL.big : TALL.over), g = wrap(gap - Math.PI); if (Math.abs(g) > .1) side = Math.sign(g); const go = g - side * over; if (Math.abs(go) > (one.h > 2 ? .15 : TALL.from)) going = true; else if (Math.abs(go) < TALL.to) going = false; return going ? go : 0; }
    const wide = Math.asin(Math.min(1, .5 * cam.projectionMatrixInverse.elements[0] * Math.hypot(cam.position.x - P.pos.x, cam.position.z - P.pos.z) / d)), room = Math.min(1.6, .3 + .5 * one.h, wide), g = Math.abs(gap); if (g > .1) side = Math.sign(gap); return g < room ? -side * (room - g) * Math.min(1, (BACK.near - d) * 1.2) : 0; };
  C.place = (p, dt) => { was(p, dt); want = 0; const m = cam.projectionMatrix.elements, H1 = 1 / m[5], W1 = 1 / m[0];
    if (o.on()) { cam.updateMatrixWorld(true); const e = cam.matrixWorld.elements; r.set(e[0], e[1], e[2]); u.set(e[4], e[5], e[6]); f.set(-e[8], -e[9], -e[10]);
      // a point must lie inside the picture: how far back for that
      const need = (x, y, z, side) => { v.set(x, y, z).sub(cam.position); const D = v.dot(f), h = Math.abs(v.dot(u)), w = Math.abs(v.dot(r)); want = Math.max(want, h / (H1 * BACK.edge) - D); if (side) want = Math.max(want, w / (W1 * BACK.edge) - D); };
      need(P.pos.x, P.pos.y, P.pos.z); need(P.pos.x, P.pos.y + 1.95, P.pos.z);
      for (const q of foes()) { const h = q.pos; v.set(h.x, h.y + q.h * .5, h.z).sub(cam.position); const D = v.dot(f), w = Math.abs(v.dot(r)); if (D < -1.2 || w > W1 * Math.max(D, .6) * 1.15 + q.r || Math.hypot(h.x - P.pos.x, h.z - P.pos.z) > 6) continue; want = Math.max(want, q.h / (2 * H1 * BACK.half) - D); const F = q.head().pos; need(F.x, F.y, F.z, true); need(h.x, h.y + q.h, h.z); }
      want = Math.min(BACK.most, Math.max(tall() && foes().length ? TALL.least : 0, want)); }
    back += (want - back) * (1 - Math.exp(-(want > back ? BACK.out : BACK.home) * dt)); if (back >= .004) { cam.getWorldDirection(flat).setY(0).normalize(); cam.position.addScaledVector(flat, -back); }
    // she crouches behind the counter: right before the lens she is not drawn
    const W = o.she?.(); big = !!(W && W.stage === 'down' && o.on() && v.copy(W.pos).setY(P.pos.y + .5).sub(cam.position).length() < LENS); };
  const free = () => { if (small && CAM.small === small) CAM.small = null; small = null; };
  return { get big() { return big; }, get back() { return back; }, get want() { return want; }, step(dt) { const I = H.I, y = I.yaw || 0; if (Math.abs(y) > 1e-4 && Math.abs(y - fed) > 1e-4) hand = BACK.hands; else hand -= dt; fed = 0;
    if (tall() && o.in()) { if (!small && !CAM.small) CAM.small = small = { dist: TALL.calm, wide: 1, down: TALL.flat, plain: true, box: { ...o.box(), through: true } }; if (small) { const k = 1 - Math.exp(-TALL.ease * dt), f = o.on(); { const b = small.box, c = Math.cos(b.yaw), n = Math.sin(b.yaw), dx = P.pos.x - b.x, dz = P.pos.z - b.z, out = Math.max(Math.abs(c * dx - n * dz) - b.hx, Math.abs(n * dx + c * dz) - b.hz), u = Math.min(1, Math.max(0, (out + 1) / 1)); b.free = 3 * u * u * (3 - 2 * u); } small.dist += ((f ? TALL.dist : TALL.calm) - small.dist) * k; small.down += ((f ? TALL.down : TALL.flat) - small.down) * k; } } else free(); if (!o.on()) return;
    if (hand > 0 || dt <= 0) return; const go = aim(), k = go * (1 - Math.exp(-BACK.swing * dt)), m = BACK.fastest * dt; fed = Math.max(-m, Math.min(m, k)); I.yaw = y + fed; if (y) fed = I.yaw; }, end() { free(); C.place = was; } };
}
