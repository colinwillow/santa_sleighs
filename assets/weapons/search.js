// Things in the street with something in them. What is inside is the same every time at the same place, so that players can tell each other.
// Nothing is written: when he is near the lid lifts a little, warm light comes through the crack and a bell rings inside. What rocks by itself and has eyes bites.
// He looks in when he walks against it, or by a tap on it (E): both arms in, a tug, and out it comes with a pop.
import * as T from 'three';
import { make, place } from '../kit.js';
import { bakeShadow } from '../../pieces/corner/look.js';
import { shine } from './loot.js';
// at: x, z, turn. mouth: where the thing comes out (its own axes). gap: how far the lid lifts as a hint (0..1 of `open`). lid: the action that opens it. gives: a weapon, cookie, bite, duck, or breath (somebody at the other end, who hangs up); with own moves a list is given one after the other. cough: spits first. own: its own moves instead of his, late: seconds until what it gives comes out, shy: how far he jumps back from it, call: how it draws attention
export const SPOTS = {
  street: [
    { id: 'street/dumpster', far: 1, opt: { shut: 1 }, at: [5.35, -14.3, -Math.PI / 2], mouth: [0, 1.15, .5], wide: 1.9, lid: 'open', gap: .34, gives: 'snowblower' },
    { id: 'street/mailbox', far: 1, at: [-3.05, -23.6, Math.PI / 2], mouth: [0, 1.0, .3], wide: .5, lid: 'cough', gap: 0, gives: 'cookie' },
    { id: 'street/bin_light', far: 1, at: [3.0, -26.6, -1.2], mouth: [0, .84, .1], wide: .5, lid: 'open', gap: .3, gives: 'bite' },
    // the vending machine belongs to the street already: only its slot is needed, size = its box
    { size: [1.48, 2.6, 1.06], at: [4.49, -10.29, -1.2], mouth: [-.1, 1.02, .6], wide: .55, gap: 0, own: [], late: .3, gives: ['duck', 'milk'] },
    // a kick, and the wrong thing falls out; another kick, and it is milk. The next two do something of their own: the box chews and spits out what it does not like, the phone rings and drops its receiver
    { id: 'street/clothes_box', far: 1, at: [3.95, -23.3, -Math.PI / 2], mouth: [0, 1.25, .45], wide: .85, gap: 0, call: 'burp', own: ['feed'], shy: 3.6, again: 5 },
    { id: 'street/booth', far: 1, at: [-3.75, -20.2, Math.PI / 2], mouth: [0, 1.15, .5], wide: .8, gap: 0, call: 'ring', own: ['open', 'phone'], late: .9, gives: ['breath'], again: 14 },
  ],
};
// the same for things that somebody has put into a town, by their name. gives: a list; which of them is in it follows from the place where it stands. side: it opens there and not in front. spot: a place of its own instead of mouth. spare: only right at its mouth
export const KINDS = {
  dumpster: { mouth: [0, 1.15, .5], wide: 1.9, lid: 'open', gap: .34, gives: ['cookie', 'snowblower', 'gatling', 'cookie', 'bauble'] },
  mailbox: { mouth: [0, 1.0, .3], wide: .5, lid: 'cough', gap: 0, gives: ['cookie'] },
  bin: { mouth: [0, .84, .1], wide: .5, lid: 'open', gap: .3, gives: ['cookie', 'bite', 'cookie'] },
  clothes_box: { mouth: [0, 1.25, .45], wide: .85, gap: 0, call: 'burp', own: ['feed'], shy: 3.6, again: 5 },
  booth: { mouth: [0, 1.15, .5], wide: .8, gap: 0, call: 'ring', own: ['open', 'phone'], late: .9, gives: ['breath'], again: 14 },
  icecream: { spot: 'cone', side: Math.PI / 2, wide: .5, gap: 0, own: ['oops'], again: 6 },
  car: { mouth: [0, 1.0, -2.35], side: Math.PI, spare: 1, wide: 1.3, lid: 'trunk', gap: .16, gives: ['crossbow', 'cookie', 'sack', 'milk'] },
  cocoa_cart: { mouth: [0, 1.15, .5], wide: .7, gap: 0, own: ['serve'], late: 1.3, gives: ['cookie'] },
  fridge: { mouth: [0, .9, .3], wide: .6, lid: 'open', gap: .12, gives: ['milk'] },
};
const ALIAS = { dumpster_shut: 'dumpster', dumpster_green: 'dumpster', bin_open: 'bin', bin_light: 'bin', fridge_teal: 'fridge' }, kindOf = A => { const n = A.item?.id?.split('/').pop(); return KINDS[n] ? n : ALIAS[n] || (A.state?.trunk && A.state.doorFL ? 'car' : null); };
// near, reach: metres to its edge. push: seconds he has to walk against it. in, tug, out: the scene, in seconds. down, up: seconds in the big blow, whose way down is his way in, and backwards his way out. again: seconds until what bites bites again
export const LOOK_IN = { far: 5.2, round: 2.4, fight: .9, gone: 34, near: 4.2, reach: .75, push: .22, in: .24, tug: .3, out: .16, top: .42, down: .82, up: .3, again: 2.5, bell: [1.6, 2.8], back: 7 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), K = LOOK_IN;
export async function search(S, r, H, F, snd, { smash, free, give, list, live }) {
  const { P, I, C } = H, all = [], a = V(), b = V(), ray = new T.Raycaster(), disc = new T.CircleGeometry(1, 24), eye = new T.CircleGeometry(.03, 10).scale(1, .8, 1); let now = null, t = 0, push = 0, sum = 0;
  const glow = () => { const o = new T.Mesh(disc, shine('float f=max(0.,1.-d); f=f*f*(3.-2.*f); gl_FragColor=vec4(vec3(1.,.66,.26)*f*k,1.);')); o.userData.noShadow = 1; o.renderOrder = 3; o.visible = false; return o; };
  // some have no size of their own: measured, unturned
  const measure = A => { const o = A.root, q = o.quaternion.clone(); o.quaternion.identity(); o.updateMatrixWorld(true); const z = new T.Box3().setFromObject(o).getSize(V()).toArray(); o.quaternion.copy(q); o.updateMatrixWorld(true); return z.map(x => Math.min(x, 2.4)); };
  function enter(s, A) { A.root.updateMatrixWorld(true); const [w, , d] = s.size || A.item.size || measure(A), y = s.at[2] + (s.side || 0), e = { s, A, hx: w / 2, hz: d / 2, m: V(...(s.spot && A.spots[s.spot]?.at || s.spot && A.spots[s.spot] || s.mouth)).applyMatrix4(A.root.matrixWorld), front: V(Math.sin(y), 0, Math.cos(y)), inv: A.root.matrixWorld.clone().invert(), light: glow(), k: 0, ring: rnd(.2, .8), done: false, wait: 0, eyes: null, D: 99 };
    e.light.scale.set(s.wide * .62, .3, 1); e.light.position.copy(e.m).addScaledVector(e.front, .16); e.light.rotation.y = y; S.scene.add(e.light);
    if (s.gives === 'bite') { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xf2c33c }), n = new T.MeshBasicMaterial({ color: 0x14130d }); for (const x of [-1, 1]) { const o = new T.Mesh(eye, m), q = new T.Mesh(eye, n); o.position.set(x * .075, 0, 0); q.position.set(x * .07, 0, .004); q.scale.set(.3, .8, 1); g.add(o, q); } g.scale.setScalar(1.5); g.position.set(0, .8, .2); g.traverse(o => { o.userData.noShadow = 1; }); A.root.add(g); g.visible = false; e.eyes = g; }
    all.push(e); return e; }
  for (const s of list) { const A = s.id ? await make(s.id, null, s.opt || {}) : { root: new T.Group(), item: { size: s.size }, state: {}, step() {} }; if (s.id) place(S, A, ...s.at); else { A.root.position.set(s.at[0], S.ground(s.at[0], s.at[1]), s.at[1]); A.root.rotation.y = s.at[2]; } const e = enter(s, A);
    // from far away its simple version, and none at all where nobody could tell
    if (s.far) { e.F = await make(s.id, null, { ...s.opt, far: 1 }); e.F.root.position.copy(A.root.position); e.F.root.quaternion.copy(A.root.quaternion); e.F.root.visible = false; e.F.root.traverse(o => { o.userData.noShadow = 1; }); S.scene.add(e.F.root); } }
  if (list.length) bakeShadow(r, S.scene);
  // what stands in a town comes and goes as he walks; what he has emptied stays empty
  const empty = new Set(); let look0 = 0;
  function around() { const now2 = new Set(live().filter(A => A?.root.visible)); for (let i = all.length; i--;) { const e = all[i]; if (e.key && !now2.has(e.A) && now?.e !== e) { if (e.done) empty.add(e.key); S.scene.remove(e.light); if (e.eyes) e.A.root.remove(e.eyes); all.splice(i, 1); } }
    for (const A of now2) { const p = A.root.position; if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) > 9 || all.some(e => e.A === A)) continue; const k = kindOf(A); if (!k) continue; const key = k + Math.round(p.x) + ',' + Math.round(p.z), K0 = KINDS[k], n = Math.abs(Math.round(p.x) * 7 + Math.round(p.z) * 13); A.root.updateMatrixWorld(true); a.set(0, 0, 1).transformDirection(A.root.matrixWorld); const e = enter({ ...K0, gives: K0.own ? K0.gives : K0.gives?.[n % K0.gives.length], at: [p.x, p.z, Math.atan2(a.x, a.z)] }, A); e.key = key; e.done = empty.has(key); } }
  // how far he is from its edge
  const far = e => { a.copy(P.pos).applyMatrix4(e.inv); return Math.hypot(Math.max(0, Math.abs(a.x) - e.hx), Math.max(0, Math.abs(a.z) - e.hz)); };
  const ready = e => (!e.s.side || Math.hypot(e.m.x - P.pos.x, e.m.z - P.pos.z) < 1.25) && !now && !e.done && e.wait <= 0 && e.D < K.reach && P.grounded && free();
  const start = e => { if (!ready(e)) return false; if (e.s.own) { for (const n of e.s.own) e.A.act(n, 1); snd.go('tok', .6, .6); if (e.s.shy) { a.copy(P.pos).sub(e.m).setY(0).normalize(); P.vel.set(a.x * e.s.shy, 3.2, a.z * e.s.shy); P.grounded = false; P.air = .13; P.jumps = 1; } e.wait = e.s.again || .9; if (e.s.gives) e.owes = e.s.late; return true; } bit = false; now = { e, t: 0, out: false }; P.vel.set(0, 0, 0); smash.go(); smash.t = K.top; return true; };
  let down = null, skip = false;
  addEventListener('pointerdown', e => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; }, true);
  addEventListener('pointerup', e => { if (!down || down.id !== e.pointerId || e.timeStamp - down.t > 260 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), F.cam); for (const x of all) if (ray.ray.distanceToPoint(b.copy(x.m).setY(x.m.y - .3)) < x.s.wide * .5 + .35 && start(x)) { skip = true; break; } }, true);
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat) for (const x of all) if (start(x)) break; });
  // his arms: the big blow, its time laid by hand; and he stands still meanwhile
  { const read = I.read; I.read = dt => { if (now) { const u = now.t, e = u < K.in ? u / K.in : 1, back = Math.max(0, (u - K.in - K.tug) / K.out), tug = u > K.in && !back ? Math.sin((u - K.in) * 42) * .035 : 0; smash.t = Math.max(.02, back ? K.down + (K.up - K.down) * Math.min(1, back) : K.top + (K.down - K.top) * e * e - tug) - dt; } read(dt); if (skip) I.jump = skip = false; if (now) { I.x = I.y = 0; I.jump = false; } }; }
  // what is small would be hidden behind his back: the camera comes round to the side for that second
  let near = 0, eye0 = null; const side = V(), look = V(), q0 = new T.Quaternion(), m4 = new T.Matrix4(), UP = V(0, 1, 0);
  function pick(e) { let best = -1; for (const u of [1.15, -1.15, .85, -.85, 1.5, -1.5]) { const y = e.s.at[2] + u; b.set(Math.sin(y), .2, Math.cos(y)).normalize(); a.copy(e.m).setY(e.m.y + .25); const h = F.W.ray(a, b, 3.5), l = h ? h.t - .3 : 3.2, k = l - Math.abs(Math.sin(turn(y - C.yaw)) - 0) * .15 - Math.abs(turn(y - C.yaw)) * .25; if (k > best) { best = k; side.copy(a).addScaledVector(b, Math.min(3.2, l)); look.copy(e.m).addScaledVector(e.front, .35); look.y += .12; } } eye0 = best > 1.4; }
  { const placeC = C.place; C.place = (p, dt) => { placeC(p, dt); const on = now && now.e.s.wide < 1; if (on && now.t < .05 && near < .01) pick(now.e); near = Math.max(0, Math.min(1, near + (on ? dt / .2 : after > 0 ? 0 : -dt / .35))); after -= dt; if (near <= 0 || !eye0) return; const k = near * near * (3 - 2 * near), cam = F.cam; cam.position.lerp(side, k); q0.setFromRotationMatrix(m4.lookAt(side, look, UP)); cam.quaternion.slerp(q0, k); }; } let after = 0, bit = false;
  function lid(e, k) { const s = e.A.state[e.s.lid]; if (s && Math.abs(s.to - k) > .01) s.to = k; }
  function scene(dt) { const { e } = now, { s, A } = e, u = (now.t += dt), y = Math.atan2(e.m.x - P.pos.x, e.m.z - P.pos.z); P.vel.x = P.vel.z = 0; P.yaw += turn(y - P.yaw) * (1 - Math.exp(-18 * dt)); lid(e, 1); if (s.lid && s.lid !== 'cough') A.state[s.lid].k = Math.max(A.state[s.lid].k, Math.min(1, u / K.in));
    if (!now.heard && u > K.in * .8) { now.heard = true; snd.go('tok', .5, .7); F.spray(e.m, 5, [F.cols.WHITE], .05, 1.6, null, 1.4); }
    if (u > K.in && !now.out) A.hit?.('knock');
    if (s.gives === 'bite' && u > K.in + K.tug * .55) { lid(e, 0); A.state[s.lid].k = .25; a.copy(P.pos).sub(e.m).setY(0).normalize(); P.vel.set(a.x * K.back, 4, a.z * K.back); P.grounded = false; P.air = .13; P.jumps = 1; P.frollT = .5; S.hurt?.(1, e.m, a); snd.go('slam', .6, 1.5); smash.stop(); e.wait = K.again; now = null; bit = true; after = .16; return; }
    if (u > K.in + K.tug && !now.out) { now.out = true; out(e); }
    if (u > K.in + K.tug + K.out) { smash.stop(); e.done = true; now = null; after = .35; } }
  function out(e) { let g = e.s.gives; if (e.s.own) { g = e.s.gives[e.n = e.n || 0]; if (g !== 'breath' && ++e.n >= e.s.gives.length) e.done = true; } if (g === 'breath') { snd.go('breath', .7, .8); e.hang = 1.7; return; } snd.go('pop', .7, .75); F.spray(e.m, 16, [F.cols.WHITE, F.cols.CREAM, F.cols.GOLD], .06, 3, V(0, 1, 0), 2.4); if (g === 'duck') return toy(e); if (g === 'cookie') S.drop?.('cookie', { x: e.m.x, y: e.m.y, z: e.m.z }, e.front); else give(g, a.copy(e.m), e.s.at[2]); }
  // what he did not want: hops out, bounces, lies in the snow
  const toys = [], duck = list.some(s => s.gives?.includes?.('duck')) ? await make('junk/duck') : null; if (duck) { duck.root.visible = false; duck.root.scale.setScalar(1.8); S.scene.add(duck.root); }
  function toy(e) { if (!duck) return; duck.root.visible = true; toys[0] = { p: V().copy(e.m), v: V(e.front.x * 2.1 + rnd(-.4, .4), 3.6, e.front.z * 2.1 + rnd(-.4, .4)), a: e.s.at[2], w: 7, n: 0 }; snd.go('squeak', .6, 1.3); }
  function toyStep(dt) { const d = toys[0]; if (!d || d.n > 3) return; d.v.y -= 13 * dt; d.p.addScaledVector(d.v, dt); const y = S.ground(d.p.x, d.p.z); if (d.p.y < y && d.v.y < 0) { d.p.y = y; d.v.y *= -.45; d.v.x *= .5; d.v.z *= .5; d.w *= .5; if (++d.n < 3) snd.go('squeak', .4 / d.n, 1.5); } const o = duck.root; o.position.copy(d.p); o.rotation.set(d.n > 2 ? 0 : Math.sin(t * 9) * .5, d.a += d.w * dt, 0); }
  function step(dt) { t += dt; toyStep(dt); if (live && !now && (look0 -= dt) < 0) { look0 = .4; around(); } const F0 = (S.foes || []).some(f => f.alive && !f.asleep && !f.thing && f.pos.y > -50) ? K.fight : window.NIGHT ? K.round : K.far; let first = null; for (const e of all) { e.D = far(e); if (!first || e.D < first.D) first = e; } for (const e of all) { if (e.F) { const f = e.D > (now?.e === e || e.owes > 0 || e.hang > 0 ? 99 : e !== first ? .3 : e.low ? F0 - .4 : F0 + .4); e.low = f; e.A.root.visible = !f; e.F.root.visible = f && e.D < (F0 === K.fight ? 22 : K.gone); } e.wait -= dt; const bites = e.s.gives === 'bite', close = e.D < K.near && !e.done && e.wait <= 0; e.k += ((close ? 1 : 0) - e.k) * (1 - Math.exp(-5 * dt)); if (now?.e !== e && !e.done && e.s.gap) lid(e, close ? e.s.gap * (.75 + .25 * Math.sin(t * (bites ? 9 : 3.1))) : 0);
      const L = e.light; L.visible = !bites && e.k > .02; if (L.visible) L.material.uniforms.k.value = e.k * (1.05 + .3 * Math.sin(t * 5.3) * Math.sin(t * 3.7)); if (e.eyes) { e.eyes.visible = e.k > .3 && Math.sin(t * 1.9) > -.96; e.eyes.position.y = .76 + .06 * e.k; }
      if (close && now?.e !== e && (e.ring -= dt) < 0) { e.ring = rnd(...K.bell); if (bites) { e.A.hit?.('knock'); e.A.act?.('knock', 1); } else { snd.go('bell', .13 * (1 - e.D / (K.near + 1)) + .03, 2.1); e.A.act?.(e.s.call || 'knock', 1); } }
      if (e.owes > 0 && (e.owes -= dt) <= 0) out(e); if (e.hang > 0 && (e.hang -= dt) <= 0) { snd.go('hang', .8, 1.2); for (const n of e.s.own) e.A.act(n, 0); }
      if (!e.low && !e.key) e.A.step(dt, t); }
    if (now) return scene(dt);
    // walking against it is asking
    sum = Math.hypot(I.x, I.y);
    const e = all.reduce((m, x) => !m || x.D < m.D ? x : m, null); if (e && ready(e) && sum > .5 && e.D < .5) { b.copy(e.m).sub(P.pos).setY(0).normalize(); const y = P.yaw; push = Math.sin(y) * b.x + Math.cos(y) * b.z > .75 && Math.hypot(P.vel.x, P.vel.z) < 1.2 ? push + dt : 0; if (push > K.push) { push = 0; start(e); } } else push = 0; }
  return { all, step, start, get on() { return !!now || (bit && near > .12); } };
}
