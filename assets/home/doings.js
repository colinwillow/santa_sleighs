// What he can do in the living room, over the hand button (assets/use.js, press and hold): eat a cookie, drink the milk, put a present under the tree, television, record player, fridge. No words: the thing has a light edge, the empty place under the tree shows the outline of the present that belongs there.
// doings(live, H, L): L = limbs(). d.step(dt, free) after his pose. Present and cookie are done by hands.js, for every room the same.
import * as T from 'three';
import { soot } from './soot.js';
import { say, hum } from '../sound.js';
import { use } from '../use.js';
import { hands } from './hands.js';
import { facing } from '../houses/facing.js';
const sm = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export async function doings(S, live, H, L, scene, put) {
  const HA = await hands(S, H, L);
  const { P } = H, K = live.kids, tab = K.table, V = (...a) => new T.Vector3(...a), at = V(), p = V(), q = V(), m = V(), me = V(), ax2 = V(), fing = V(), pole = V(), turnQ = new T.Quaternion(), parQ = new T.Quaternion(), crumbs = soot([.62, .43, .24], [.36, .22, .12]); scene.add(crumbs.mesh); let eaten = 0, drunk = false, given = 0, on = null, t = 0, beat = 0, beats = 0, still = V(), side = 0;
  const gifts = [7, 8, 9].map(i => K['gift' + i].root), rest = gifts.map(g => g.position.clone()), size = gifts.map(g => g.scale.x), where = o => o.getWorldPosition(V()), pick = (n, o) => () => (typeof o === 'function' ? o() : o), spot = n => () => V(...live.spots[n].at).applyMatrix4(live.root.matrixWorld);
  for (const g of gifts) g.visible = false;
  const cookie = () => tab.parts['cookie' + (3 - eaten)], glass = [tab.parts.glass, tab.parts.milk], home = new Map(); for (const o of [...glass, ...[0, 1, 2, 3].map(i => tab.parts['cookie' + i])]) home.set(o, o.position.clone());
  // a part goes with the hand: k = 0 where it stands, 1 in his hand
  const carry = (o, k, lift = 0) => { L.hand('Right', q); o.parent.worldToLocal(q); q.y += lift; o.position.lerpVectors(home.get(o), q, k); };
  const THINGS = [
    // the glass stands in his fist, thumb up; over his lips it tips
    { n: 'milk', a: 1.95, r: 1.05, ok: () => !drunk, at: () => where(tab.parts.glass), time: 2.7, go(dt) { const up = sm(t, .45, .95) * (1 - sm(t, 1.85, 2.3)), tip = 1.15 * sm(t, .85, 1.25) * (1 - sm(t, 1.75, 2)), k = sm(t, 0, .32) * (1 - sm(t, 2.32, 2.7)), GH = .068; if (t < .36) { HA.close(on.p, dt); still.copy(P.pos); } L.bend(.82 * sm(t, 0, .34) * (1 - up) * (1 - sm(t, 2.3, 2.7)) - .2 * up * sm(t, .85, 1.2), P.yaw);
        const s = Math.sin(P.yaw), c = Math.cos(P.yaw), ax = q.set(-c, 0, s), lift = ax2.set(0, 1, 0).applyAxisAngle(ax, tip); L.mouth(m); m.y += .06; m.x += s * .035; m.z += c * .035; m.addScaledVector(lift, -(.13 - GH)); const g0 = me.copy(on.p); g0.y += GH; p.copy(g0).lerp(m, up); p.y += .05 * Math.sin(Math.PI * up) * (1 - up);
        HA.stretch(p, k); HA.A.reach('Right', p, lift, fing.set(c * .75 + s * .5, 0, -s * .75 + c * .5), pole.set(-c * .8 - s * .1, -.7, s * .8 - c * .1), k); HA.A.grab('Right', .72 * sm(t, .22, .4) * (1 - sm(t, 2.25, 2.4)));
        if (t > .38 && t < 2.32) for (const o of glass) { const y = home.get(o).y - home.get(glass[0]).y; m.copy(p).addScaledVector(lift, y - GH); o.parent.worldToLocal(m); o.position.copy(m); turnQ.setFromAxisAngle(ax, tip); parQ.setFromRotationMatrix(o.parent.matrixWorld); o.quaternion.copy(parQ).invert().multiply(turnQ).multiply(parQ); o.updateMatrixWorld(true); } else for (const o of glass) { o.position.copy(home.get(o)); o.quaternion.identity(); }
        if (t > .95 && !on.done) { on.done = 1; drunk = true; live.act('table.drink', 1); }
      if (t > .95 && !on.g1) { on.g1 = 1; say(tab.root, 'hm_gulp'); } if (t > 1.4 && !on.g2) { on.g2 = 1; say(tab.root, 'hm_gulp', .9, .92); }
      // then a burp that the pictures feel 
      if (t > 1.95 && !on.burp) { on.burp = 1; say(tab.root, 'hm_burp', 1, .82); for (const n of ['town.bump', 'ship.bump', 'stag.bump', 'ivy.bump', 'tube.bump']) live.act(n); } } },
    { n: 'tv', r: 1.15, ok: () => true, at: spot('tv.knob'), time: .8, go() { const k = sm(t, 0, .25) * (1 - sm(t, .4, .8)); L.bend(.62 * k, P.yaw); L.arm('Right', on.p, k, true); if (t > .28 && !on.done) { on.done = 1; const s = live.state['tv.off']; live.act('tv.off', s.to ? 0 : 1); say(K.tv.root, 'hm_switch'); if (!s.to) live.act('tv.channel'); live.act('tv.hit'); } } },
    { n: 'records', r: 1.1, ok: () => true, at: spot('player.needle'), time: .9, go() { const k = sm(t, 0, .25) * (1 - sm(t, .5, .9)); L.bend(.4 * k, P.yaw); L.arm('Right', on.p, k, true); if (t > .28 && !on.done) { on.done = 1; live.act('player.play'); say(K.player.root, live.state['player.play'].to ? 'hm_needle' : 'hm_switch', live.state['player.play'].to ? 1 : .5); beat = 0; beats = 0; } } },
    { n: 'fridge', a: 1.15, r: 1.25, ok: () => true, at: () => (live.state['fridge.open'].to ? p.set(3.12, 1.1, -.75) : p.set(...live.spots['fridge.handle'].at)).clone().applyMatrix4(live.root.matrixWorld), time: 1.0, go() { const k = sm(t, 0, .25) * (1 - sm(t, .5, .95)); L.arm('Right', on.p, k); if (t > .26 && !on.done) { on.done = 1; live.act('fridge.open'); live.act('fridge.letter.flutter'); if (live.state['fridge.open'].to) { live.act('ktable.bump'); live.act('pendant.bump'); } } } }];
  // ---- the hand button
  const EDGE = { milk: () => tab.parts.glass, tv: () => K.tv.parts.knob || K.tv.root, records: () => K.player.root, fridge: () => K.fridge.parts.door }, ICO = { milk: 'milk' }, offered = []; let free = false; const idle = () => free && !on && !HA.on;
  for (const n of [0, 1, 2, 3]) tab.parts['half' + n].visible = false;
  const start = g => { on = { g, p: g.at().clone(), i: given }; t = 0; still.copy(P.pos); side = 0; };
  // everything stands close together in here: what he looks at counts, more than what is nearest
  let best = null; const offer = o => { const ok = o.when; o.when = () => idle() && best === o; o.ok = ok; offered.push(o); use(o); };
  const choose = () => { let b = null, bd = 9; for (const o of offered) { if (!o.ok()) continue; const v = o.at(), x = v.x - P.pos.x, z = v.z - P.pos.z, l = Math.hypot(x, z); if (l > o.r + (o === best ? .15 : 0)) continue; const d = l + 1.3 * (1 - (x * Math.sin(P.yaw) + z * Math.cos(P.yaw)) / Math.max(l, .01)) - (o === best ? .1 : 0); if (d < bd) { bd = d; b = o; } } best = b; };
  for (const g of THINGS) offer({ at: () => g.at(), r: Math.max(1.3, g.r), icon: ICO[g.n] || 'hand', edge: EDGE[g.n], when: () => g.ok(), go: () => start(g) });
  // a cookie: the top one first. What he leaves of it lies on the plate again
  offer({ at: () => where(cookie() || tab.parts.cookie0), r: 1.3, icon: 'cookie', edge: () => cookie(), when: () => eaten < 4, go: () => { const n = 3 - eaten, c = tab.parts['cookie' + n]; if (HA.eat({ cookie: c, half: tab.parts['half' + n], bite: () => { eaten++; live.act('sofa.bounce'); } })) { side = 0; cam = null; eats = true; } } });
  // a present: the outline at its place is there as long as he comes near with his sack, stronger the nearer he is
  const ghosts = gifts.map(g => { const o = HA.ghost(g); live.root.add(o.root); o.root.visible = false; return o; }), place = i => V().copy(rest[i]).applyMatrix4(live.root.matrixWorld);
  offer({ at: () => place(Math.min(2, given)), r: 1.35, icon: 'gift', when: () => given < 3 && !!S.sack && /back|drag|down/.test(S.sack.state), go: () => { const i = given, st = d.story?.(i); if (HA.give({ gift: gifts[i], ...st, down: () => { given++; put(i); live.act('tree.knock'); live.act('gift' + (7 + i) + '.shake'); live.act('gift2.shake'); st?.down?.(); } })) { side = 0; cam = { p: place(i), a: 1.35 }; } } });
  let cam = null, eats = false; const FA = facing(H); let clock = 0;
  const d = { mesh: crumbs.mesh, crumbs, HA, hide() { gifts.forEach((g, i) => { g.visible = i < given; }); }, get now() { return on?.g.n || HA.on; }, get state() { return { eaten, drunk, given }; }, gifts, rest, size,
    // where the camera should stand while he is at it: beside him, on the side with more room (room(yaw) = metres free that way). Gives the turn for this frame
    turn(yaw, dt, room) { const c = HA.on ? cam : on && t < on.g.time * .7 ? { p: on.p, a: on.g.a || 1.15 } : null; if (!c) return 0; const w = Math.atan2(c.p.x - P.pos.x, c.p.z - P.pos.z) + Math.PI, a = c.a, near = q => Math.abs(Math.atan2(Math.sin(q - yaw), Math.cos(q - yaw))); if (!side) { const f = q => Math.min(room(q), 2.2) - near(q) * .15; side = f(w + a) > f(w - a) ? 1 : -1; } if (room(w + a * side) < 1.3) return 0; const d = w + a * side - yaw; return Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-7 * dt)); },
    stop() { if (!on) return; for (const [o, v] of home) o.position.copy(v); on = null; },
    // what goes on by itself: the snow on the screen hisses, the record turns (slow at first, slow at the end), the fridge hums
    hums() { if (!live.state['tv.off'].to) hum(K.tv.root, 'hm_static', .16); const r = live.state['player.play'], w = r.to ? sm(r.k, .45, 1) : r.k; if (w > .05) hum(K.player.root, 'hm_music', .6 * Math.min(1, w * 1.5), .55 + .45 * w); hum(K.fridge.root, 'hm_fridge', live.state['fridge.open'].to ? .8 : .3); },
    step(dt, now) { if (eats && !HA.on) eats = false; /* his face straight on while he eats */ if (eats && HA.t > .3 && HA.t < 2.6) FA(); free = now; choose(); crumbs.step(dt); clock += dt;
      ghosts.forEach((o, i) => { const l = Math.hypot(place(i).x - P.pos.x, place(i).z - P.pos.z), k = i === given && now && !HA.on && S.sack ? sm(3.2 - l, 0, 1.6) : 0; o.show(k * (.62 + .38 * Math.sin(clock * 4.2))); });
      if (on) { t += dt; if (Math.hypot(P.vel.x, P.vel.z) < .4 && !on.done) { const w = Math.atan2(on.p.x - P.pos.x, on.p.z - P.pos.z) - P.yaw; P.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-12 * dt)); } on.g.go(dt); if (t >= on.g.time) { for (const [o, v] of home) o.position.copy(v); on = null; } }
      // while the record turns the room moves along with it, one thing after the other
      if (live.state['player.play'].k > .95) { beat -= dt; if (beat <= 0) { beat = .62; const S = [['ivy.bump', 'gift1.shake'], ['tube.bump'], ['gift0.shake', 'ship.bump'], ['pendant.bump', 'gift3.shake'], ['ivy.bump', 'gift6.shake'], ['stag.bump', 'gift2.shake']]; for (const n of S[beats++ % S.length]) live.act(n); } } } };
  return d;
}
