// THE CHRISTMAS BALL WITH A PIN (Colin, Dec 25): a fat old glass ball off the tree, the works of a grenade where its hook was. He pulls the pin with his teeth, it blinks three times from inside, then bang.js.
// Origin = the middle of the ball, its works look up. Parts: ball, lever, pin.
//   const O = ornaments(S, F, snd, blast);  O.fly(at, v, left);  O.pin(at, v);  O.step(dt)
import { floor as snowTop } from '../../pieces/corner/people/floor.js';
import * as T from 'three';
import { C, pl, post, strap, bolts, ring } from './bits.js';
// blinks: seconds after the fuse starts, bang: when it goes. cook: 0 = the fuse starts when he lets go, 1 = it burns from the pulled pin on while he aims (least = what is always left then). on: how long one blink is
// short: it comes down so many metres before the ring and rolls into it
// back: how much of its speed it keeps when it bounces, along: how much along the ground, roll: how fast it stops rolling
export const BOMB = { r: .15, g: 24, blinks: [.22, .88, 1.36], bang: 1.72, on: .13, cook: 0, least: .35, short: 1.9, back: .40, along: .24, roll: 3.6, lies: 14 };
const R = BOMB.r, brass = { c: C.brass, t: 'metal' }, iron = { c: 0x8c8a76, t: 'metal' };
export function shell(B, glow = 0, seg = 12) { const g = new T.SphereGeometry(R * (glow ? 1.03 : 1), seg, seg * .6 | 0); B.add(g, glow ? { c: 0xffdf8a, e: 1, hull: 1, ink: 0 } : { c: 0xe8ab34, e: .1, hull: 1, ink: 0, gloss: .6 });
  if (glow) return; { const on = (u, y, k = 1.006) => { const r = Math.sqrt(1 - y * y) * R * k; return [Math.sin(u) * r, y * R * k, Math.cos(u) * r]; }, N = 10, strip = (y0, y1, c, zig) => { for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, za = zig * (i % 2), zb = zig * ((i + 1) % 2); B.quad(on(a, y0 + za), on(b, y0 + zb), on(b, y1 + zb), on(a, y1 + za), { c, ink: 0 }); if (zig) { B.seg(on(a, y0 + za, 1.012), on(b, y0 + zb, 1.012), .004); B.seg(on(a, y1 + za, 1.012), on(b, y1 + zb, 1.012), .004); } } }; strip(-.24, -.02, 0xa8301f, .20); strip(.36, .42, 0xf0dcae, 0); strip(-.52, -.46, 0xf0dcae, 0); }
  for (const [a, h, l] of [[.4, .3, 5], [2.6, -.2, 4], [4.3, .45, 4]]) { let p = null; for (let i = 0; i < l; i++) { const u = a + i * .13 * (i % 2 ? 1.6 : .6), y = h + i * .16 * (i % 2 ? .4 : 1), r = Math.sqrt(1 - Math.min(.98, y * y)) * R * 1.004, q = [Math.cos(u) * r, y * R, Math.sin(u) * r]; if (p) B.seg(p, q, .0045, 0x1a1410, .002); p = q; } } }
// the works: a crimped brass cap, an iron block with a lever that hangs down along the glass
function works(B, L) { post(B, 0, 0, R * .90, R * 1.10, R * .46, brass, 8); for (let i = 0; i < 6; i++) { const a = i * 1.047; B.push(Math.sin(a) * R * .47, R * .90, Math.cos(a) * R * .47, a); B.box(-.014, .014, -.016, .006, -.006, .006, { ...brass, c: 0x9c7430, ink: .002 }); B.pop(); }
  post(B, 0, 0, R * 1.10, R * 1.34, R * .27, iron, 7); B.box(-.026, .026, R * 1.32, R * 1.62, -.021, .021, { ...iron, c: 0x6f7263, ink: .004 }); bolts(B, [[0, R * 1.47, .021]], .01);
  strap(L, [[-.024, R * 1.64, 0], [.028, R * 1.70, 0], [.075, R * 1.58, 0], [.118, R * 1.18, 0], [.146, R * .62, 0], [.153, R * .02, 0], [.166, -R * .22, 0]], .036, .010, { c: 0xb9884a, t: 'metal' }, [0, 0, 1]); }
export function pinOf(N) { N.path([[0, 0, -.05], [0, 0, .035]], .011, 0xd9d3bd, .001); N.path([[0, 0, -.05], [.008, .012, -.064], [0, 0, -.07]], .007, 0xd9d3bd, .001); N.push(0, -.032, .046, Math.PI / 2 - .5); ring(N, 0, 0, 0, .040, .0075, { c: 0xd8c69a, t: 'metal' }, 9, 4); N.pop(); }
export function ornament(P) { const B = P.part('ball', { mat: 'glass', hp: 2 }); shell(B); const L = P.part('lever', { at: [0, 0, 0], parent: 'ball', mat: 'metal', hp: 2 }); works(B, L); pinOf(P.part('pin', { at: [0, R * 1.50, .024], parent: 'ball', mat: 'metal', hp: 1 })); P.box(-R, R, -R, R, -R, R); P.spot('grip', [0, 0, 0]); P.spot('muzzle', [0, 0, 0]); P.spot('second', [0, -R, 0]); P.spot('strapA', [0, R, 0]); P.spot('strapB', [0, -R, 0]);
  return { acts: { stow: { time: .3, move() {} }, fire: { time: .4, move(k, p) { p.pin.position.z = .024 + .3 * k; p.pin.visible = k < .98; } }, reload: { time: .3, move() {} } } }; }

export function ornaments(S, F, snd, blast) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), body = F.flock(8, B => { shell(B); works(B, B); }, 1), glow = F.flock(8, B => { shell(B, 1); }, 1), pins = F.flock(6, pinOf, 1), live = [], lost = [], m = new T.Matrix4(), q = new T.Quaternion(), d = V(), n = V(), o = V(), s = V(), Y = V(0, 1, 0);
  const lamp = { k: -1 }; let snowed = 0;
  // one step of its way: whatever it meets it leaves again, slower
  function move(P, dt) { if (P.rest) return; P.v.y -= BOMB.g * dt; const y0 = snowTop(S, P.p.x, P.p.z) + R; if (P.roll) { const k = Math.exp(-BOMB.roll * dt); P.v.x *= k; P.v.z *= k; }
    let left = P.v.length() * dt; for (let i = 0; i < 3 && left > 1e-4; i++) { const sp = P.v.length(); if (sp < 1e-4) break; d.copy(P.v).divideScalar(sp); const w = F.ray(P.p, d, left + R * .95), f = F.foeHit(P.p, d, left, R); let h = w && w.n && w.n.dot(d) < -.02 ? { t: Math.max(0, w.t - R * .95), n: w.n, A: w.A, snow: w.snow, bump: w.bump, pane: w.pane } : null; if (f && (!h || f.t < h.t) && f.t > 0) { n.set(f.p.x - f.f.pos.x, .25, f.p.z - f.f.pos.z).normalize(); h = { t: f.t, n: n.clone(), f: f.f }; }
      if (!h) { P.p.addScaledVector(d, left); break; } P.p.addScaledVector(d, h.t); left -= h.t; if (h.pane && sp > 6) { F.glass({ ...w }, 3); }
      const into = -P.v.dot(h.n), up = h.n.y > .6; if (into > 1.2) { snd.go(h.f ? 'flesh' : h.snow ? 'snow' : 'tock', Math.min(.6, .12 + into * .035), h.f ? 1.3 : 1.05); if (h.f && !P.met) { P.met = h.f; h.f.hit(.5, P.p.clone(), d.clone(), 'shot'); } }
      P.v.addScaledVector(h.n, into * (1 + (into > 1.6 ? h.f ? .12 : h.snow ? BOMB.back * .55 : BOMB.back : 0))); if (up || h.f) { const v = P.v.y; P.v.multiplyScalar(P.touch ? .8 : BOMB.along); P.v.y = v; P.touch = true; } if (up && into < 1.6) { P.roll = true; } left *= .5; P.p.addScaledVector(h.n, .004); }
    const y = snowTop(S, P.p.x, P.p.z) + R; if (P.p.y < y - .01 && y - P.p.y < .6) { P.p.y = y; if (P.v.y < 0) { const u = -P.v.y; if (u > 1.2) { snd.go('tock', Math.min(.6, .12 + u * .035), 1.05); const k = P.touch ? .7 : BOMB.along; P.v.x *= k; P.v.z *= k; } P.touch = true; P.v.y = u > 1.6 ? u * BOMB.back : 0; P.roll = P.roll || !P.v.y; } } if (P.roll && Math.hypot(P.v.x, P.v.z) < .06) P.v.set(0, P.v.y, 0);
    // it turns over the way it runs
    const h = Math.hypot(P.v.x, P.v.z); if (h > .05) { o.set(P.v.z / h, 0, -P.v.x / h); q.setFromAxisAngle(o, h * dt / R * (P.touch ? 1 : .55)); P.q.premultiply(q); } }
  return { live, lost, teeth: null, get blinking() { return live.some(P => P.on > 0); },
    fly(at, v, left = BOMB.bang) { live.push({ p: at.clone(), v: v.clone(), q: new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .6), t: BOMB.bang - left, n: 0, on: 0 }); if (live.length > 8) live[0].t = 99; return live.at(-1); },
    pin(at, v) { lost.push({ p: at.clone(), v: v.clone(), a: Math.random() * 6, w: 17, t: 0 }); if (lost.length > 6) lost.shift(); },
    step(dt) { let lit = null; for (let i = live.length - 1; i >= 0; i--) { const P = live[i], t0 = P.t; P.t += dt; const k = Math.max(1, Math.ceil(dt / .017)); for (let j = 0; j < k; j++) move(P, dt / k);
        for (const [j, b] of BOMB.blinks.entries()) if (t0 < b && P.t >= b) { P.on = BOMB.on; P.n = j + 1; snd.go('blink', .5, 1 + j * .22); }
        if (P.t >= BOMB.bang) { live.splice(i, 1); blast(P.p); continue; } P.on -= dt; const on = P.on > 0 || P.t > BOMB.bang - .07; if (on) lit = P; m.compose(P.p, P.q, s.setScalar(on ? 1.06 + .05 * P.n : 1)); body.put(m); if (on) glow.put(m); }
      if (lit && lamp.k < 0) lamp.k = F.lamp(); if (lamp.k >= 0) { if (lit) F.light(lamp.k, lit.p, 2.6 + lit.n * .8, [1.15, .62, .22]); else { F.light(lamp.k); lamp.k = -1; } }
      for (let i = lost.length - 1; i >= 0; i--) { const P = lost[i]; P.t += dt; if (P.t > BOMB.lies) { lost.splice(i, 1); continue; } if (!P.rest) { P.v.y -= 13 * dt; P.p.addScaledVector(P.v, dt); P.a += P.w * dt; const y = snowTop(S, P.p.x, P.p.z) + .016; if (P.p.y < y) { P.p.y = y; if (P.v.y < -1.4) { P.v.set(P.v.x * .5, -P.v.y * .34, P.v.z * .5); P.w *= .6; snd.go('clink', .25, 1.5); } else P.rest = true; } } q.setFromEuler(P.rest ? new T.Euler(0, P.a, Math.PI / 2) : new T.Euler(P.a, P.a * .4, P.a * .7)); m.compose(P.p, q, s.setScalar(1.7 * Math.min(1, (BOMB.lies - P.t) * 3))); pins.put(m); }
      if (this.teeth) pins.put(m.copy(this.teeth).scale(s.setScalar(1.5))); body.done(); glow.done(); pins.done(); } };
}
