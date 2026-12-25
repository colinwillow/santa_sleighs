// THE STREET LAMP THAT LISTENS (our own newspaper: "Streetlight seen leaning in to listen"). A cast foot, a neck of ribbed hose, an enamel shade like an ear.
// When Santa stands still near it, it bends down behind him in small creaking shoves and holds its breath. When he walks off or looks up it stands straight again, a bit too quickly, looks the other way, and trembles.
// step gets nothing from the street by itself: machines.js calls A.hear(H, dt) every frame
import * as T from 'three';
import { K, metal, lathe, ring, bolt, drift, INK } from './bits.js';
const N = 11, LEN = .295, FOOT = 1.02, REACH = [.9, 3.9], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// where the end of the neck is when the lower half bends by a and the upper half by b (each joint)
const tip = (a, b) => { let x = 0, y = FOOT, w = 0; for (let i = 0; i < N; i++) { w += i < 5 ? a : b; x += Math.sin(w) * LEN; y += Math.cos(w) * LEN; } return [x, y, w]; };
// the bend that brings it to (d, h), as round as possible
function reach(d, h) { let best = [0, 0], m = 1e9; for (let a = -.12; a <= .34; a += .02) for (let b = 0; b <= .42; b += .02) { const [x, y] = tip(a, b), e = (x - d) ** 2 + (y - h) ** 2 + (a - b) ** 2 * .25; if (e < m) { m = e; best = [a, b]; } } return best; }

export const listener = { id: 'lamp_listens', name: 'Street lamp that listens', tags: ['street', 'light', 'machine'], size: [.9, 4.7, .9],
  build(P) {
    const B = P.part('foot', { mat: 'metal', hp: 200 }), iron = { c: 0x55604f, t: 'metal' }, brass = { c: 0xb58a3c, t: 'metal', gloss: .4 };
    B.rbox(-.25, .25, 0, .16, -.25, .25, .03, { c: 0x9a917a, t: 'metal', ink: .01 }); lathe(B, [[.2, .16], [.2, .21], [.15, .25], [.12, .34], [.105, .62], [.12, .66], [.12, .72], [.09, .76], [.082, .98], [.1, 1], [.1, 1.05], [.001, 1.06]], iron, 10); for (const [y, r] of [[.21, .202], [.66, .122], [.72, .122], [1, .102]]) ring(B, y, r, .009, INK, 14);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; bolt(B, Math.cos(a) * .2, .17, Math.sin(a) * .2, .022, { up: 1 }); }
    // the little door in the foot; behind it somebody's alarm clock spring keeps it going. A key sticks in it
    B.push(0, .47, .112); B.box(-.055, .055, -.1, .1, -.01, .012, metal(0x7c745e, { ink: .008 })); bolt(B, .035, 0, .014, .012); { const g = new T.TorusGeometry(.03, .009, 5, 10); g.translate(-.012, .03, .06); B.add(g, { ...brass, ink: 0, hull: 1 }); B.pipe([[-.012, 0, .005], [-.012, 0, .055]], .008, { ...brass, ink: 0 }, 5); } B.pop();
    drift(B, .5, .5, 31, { n: 7, k: 1 }); P.round(0, 0, .22, 0, 1.1); P.round(0, 0, .1, 1.1, 2);
    // the neck: every joint is a part of its own, standing on the one below
    let up = 'turn'; P.part('turn', { at: [0, FOOT, 0], mat: 'metal', hp: 80 });
    for (let i = 0; i < N; i++) { const Q = P.part('n' + i, { parent: up, at: [0, i ? LEN : 0, 0], mat: 'metal', hp: 40 }), r = .062 - i * .0018; up = 'n' + i;
      { const g = new T.CylinderGeometry(r * .82, r * .82, LEN + .05, 6, 1, true); g.translate(0, LEN / 2, 0); Q.add(g, { c: 0x39423a, t: 'metal', ink: 0 }); } for (let k = 0; k < 3; k++) { const y = .05 + k * LEN / 3, g = new T.CylinderGeometry(r, r, LEN / 3 * .66, 7, 1, true); g.translate(0, y, 0); Q.add(g, { ...(i % 4 === 3 && k === 1 ? brass : iron), hull: 1, ink: 0 }); ring(Q, y - .032, r + .001, .006, INK, 7); } }
    // the head: a brass knuckle, an enamel shade, one bulb. Straight up it hangs over like a shower head
    const H = P.part('head', { parent: up, at: [0, LEN, 0], rot: [0, 0, -1.9], mat: 'metal', hp: 20 }).push(0, 0, 0, 0, 0, 0, 1.3), L = P.part('bulb', { parent: 'head', at: [0, .26, 0], mat: 'glass', hp: 2 }).push(0, 0, 0, 0, 0, 0, 1.3);
    { const g = new T.SphereGeometry(.075, 8, 5); H.add(g, { ...brass, hull: 1, ink: 0 }); } lathe(H, [[.05, .04], [.062, .09], [.075, .13], [.13, .17], [.225, .25], [.27, .335], [.282, .34]], { c: 0x47705f, t: 'paint', gloss: .5, ink: 0 }, 13); lathe(H, [[.276, .338], [.262, .33], [.215, .255], [.12, .185], [.001, .16]], { c: 0xe6dab4, e: .55, hull: 0 }, 13); ring(H, .34, .281, .014, INK, 18); ring(H, .13, .077, .009, INK, 12); ring(H, .245, .222, .006, 0x2c4a3e, 16);
    // where the enamel has jumped off
    for (const [a, y, r] of [[.6, .2, .176], [2.5, .29, .25], [4.4, .24, .216]]) H.poly([[0, 0], [.035, .012], [.042, .045], [.012, .06], [-.02, .035]].map(([u, v]) => { const w = a + u / r, k = r + v * .85 + .004; return [Math.cos(w) * k, y + v, Math.sin(w) * k]; }), { c: K.rust, ink: 0 });
    { const g = new T.SphereGeometry(.085, 8, 6); g.scale(1, 1.25, 1); g.translate(0, .06, 0); L.add(g, { c: 0xfff0b8, e: 1, ink: 0, hull: 1, free: 1 }); lathe(L, [[.045, -.07], [.045, 0], [.05, .01]], { c: 0x8c8b79, t: 'metal' }, 8); }
    P.light([.5, 4.1, 0], 2.7, [.98, .82, .5]);

    let mode = 'up', still = 0, k = 0, v = 0, rest = 4, t0 = 0, want = [0, 0], a = 0, b = 0, va = 0, vb = 0, yaw = .5, home = .5, nod = 0, pitch = 0, shove = 0, dim = 1, A = null; const p = new T.Vector3(), q = new T.Vector3();
    const pose = (parts, t) => { parts.turn.rotation.y = yaw; let w = 0; for (let i = 0; i < N; i++) { const z = (i < 5 ? a : b) + Math.sin(t * .7 + i * .5) * .003; w += z; parts['n' + i].rotation.z = -z; } };
    return { ready(x) { A = x; x.hear = hear; x.listens = () => mode; x.root.userData.noShadow = 1; },
      acts: { lean: { time: 3, move(u) { if (mode === 'by hand' || u > 0) { mode = u > 0 ? 'by hand' : 'up'; k = u; want = reach(2.1, 2.5); a = want[0] * u; b = want[1] * u; } } } },
      step(dt, t, parts, st, lights) {
        if (mode === 'down' || mode === 'there') {
          // it comes in shoves: one, a pause to see whether he noticed, the next
          if (mode === 'down') { shove -= dt; if (shove < 0) { k = Math.min(1, k + .2); shove = .95 + Math.random() * .5; A.say('creak', .22 + .1 * Math.random(), 1.15 - k * .3); if (k >= 1) { mode = 'there'; t0 = 0; } } } else t0 += dt;
          a = damp(a, want[0] * k, 3.2, dt); b = damp(b, want[1] * k, 3.2, dt); va = vb = 0; } else if (mode === 'up') { // back: a stiff spring, it swings past
          va += (-150 * a - 7 * va) * dt; vb += (-120 * b - 5.5 * vb) * dt; a += va * dt; b += vb * dt; }
        dim = damp(dim, mode === 'there' && t0 > 1.2 ? .55 : 1, 2, dt); nod = mode === 'there' ? Math.sin(t0 * 1.1) * .12 * Math.min(1, t0) : damp(nod, 0, 6, dt);
        pose(parts, t); let w = 0; for (let i = 0; i < N; i++) w += i < 5 ? a : b;
        // the ear turns to him: down when it stands, along its bend when it leans
        parts.head.rotation.z = -clamp(2.0 - w * .28, 1.1, 2.1) + Math.sin(t * 40) * .02 * Math.min(1, Math.abs(vb)); parts.head.rotation.x = nod; const off = mode === 'up' && rest > 4.7 && rest < 4.82; parts.bulb.visible = !off;
        if (A) { A.root.updateMatrixWorld(); p.set(0, .3, 0); parts.head.localToWorld(p); A.root.worldToLocal(p); lights[0].at = p.toArray(); lights[0].follow = true; lights[0].k = off ? .1 : dim; } } };
    // H = Santa (pos, how fast, and the camera's pitch)
    function hear(H, dt, busy) {
      const P = H.P.pos, R = A.root, dx = P.x - R.position.x, dz = P.z - R.position.z, d = Math.hypot(dx, dz), slow = Math.hypot(H.P.vel.x, H.P.vel.z) < .15 && !busy; rest -= dt; still = slow && d > REACH[0] && d < REACH[1] ? still + dt : 0;
      if (mode === 'up') { home = yaw; if (rest < 0 && still > 2.6) { mode = 'down'; k = 0; shove = 0; pitch = H.C.pitch ?? 0; want = reach(clamp(d - .42, .7, 3), 2.56 + P.y - R.position.y); } }
      else if (mode === 'down' || mode === 'there') { const u = Math.atan2(-dz, dx) - R.rotation.y; yaw += clamp(wrap(u - yaw), -.9 * dt, .9 * dt);
        if (!still || (H.C.pitch ?? 0) < pitch - .16) { mode = 'up'; rest = 5; home = yaw + 2.2; va = -6 * Math.sign(a || 1) * k; vb = -7 * k; if (k > .3) { A.say('spring', .5, .8); A.say('tin', .3, 1.3); } } }
      if (mode === 'up') yaw += clamp(wrap((rest > 0 ? home : yaw) - yaw), -5 * dt, 5 * dt); }
  } };
