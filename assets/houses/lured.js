// street.html?deliver=1&night=1: the light attracts them. Everything near the houses is a harmless thing, until a house comes on: then one or two of them wake and go for it, not for Santa.
// Each pulls a string of bulbs off the eave and tears at it; with every blow a bit of the house goes dark, first the bulbs, then window by window, the door last. A house lit through the chimney holds out twice as long.
// Who is hit leaves the string and turns on Santa for a while. As soon as nobody pulls any more the light comes back by itself. All five lit at the same moment, and the last one long enough that its own monsters are already on their way: the street glows, and what is left of them falls over as the things they were.
// The monsters are assets/monsters/hunt.js as it is: only whom they are after is somebody else, a spot under the eave instead of Santa. All of them in their light version (_far): there are eight, and a whole house stands beside them.
import * as T from 'three';
import { make } from '../kit.js';
import { hunt } from '../monsters/hunt.js';
import { say, addSounds } from '../sound.js';
const SOUNDS = { one: { lu_spark: ['el_spark_1', 'el_spark_2'], lu_bulb: ['br_glass_1', 'br_glass_2'] } };
// at: where it lies as a thing [x, z, turn]; to: which corner of the roof it goes for (the house's roof in deliver.js); after: seconds from the light to its waking
const WHO = {
  narrow: [{ id: 'present', at: [-2.5, -22.6, .6], to: 1, after: 3.5 }],
  trailer: [{ id: 'stocking', at: [2.3, -15.2, -.9], to: 0, after: 4 }],
  bungalow: [{ id: 'gnome', at: [-2.5, -26.1, .7], to: 0, after: 3.5 }, { id: 'wreath', at: [-2.4, -32.3, .9], to: 1, after: 10 }],
  lights: [{ id: 'present', at: [2.4, -26.4, -.6], to: 0, after: 3.5 }, { id: 'stocking', at: [2.4, -33.2, -.7], to: 1, after: 10 }],
  tower: [{ id: 'wreath', at: [-2.4, -36, .7], to: 1, after: 4 }, { id: 'gnome', at: [-2.4, -41.6, .6], to: 0, after: 5 }],
};
// bite: how much of the light one blow takes, door or chimney. back: how much comes back a second, calm: so many seconds after the last blow. mad: how long one that was hit is after Santa.
// They come for the light: when a house has been dark for `full` seconds they let go and are things again for `nap` seconds; after so many `meals` they have had enough for good. So a round ends even for somebody who never hits one
export const TEAR = { bite: { door: .1, chimney: .05 }, back: .14, calm: 3, mad: 6, full: 2.5, nap: 20, meals: 2 };
// when he is near one at a string his own belly would hide it: the camera goes round him until it stands beside him. clear: metres to the side, near: from which distance, max: how far round
export const ASIDE = { clear: 1, near: 5, max: .62 };
// how high the middle line of one that has tipped over lies above the ground
const LIE = { gnome: .24, present: .42, stocking: .1, wreath: 0 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), sm = (x, a = 0, b = 1) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export async function lured(D, S, r, cam, H, q) {
  addSounds('lured', SOUNDS); const P = H.P, C = H.C, all = [], v = V(), a = V(), b = V(); S.cover ||= []; S.hunts ||= [];
  // the shadow of the street is baked anew when one wakes: what moves is not in it
  const out = o => S.hunts.push({ A: { root: o }, dark: { visible: false }, still: false }); D.hide.forEach(out);
  for (const e of D.list) for (const w of WHO[e.id]) {
    const eave = V(...e.roof[w.to]).applyMatrix4(e.A.root.matrixWorld), goal = V(eave.x, 0, eave.z).addScaledVector(e.out, .75); goal.y = S.ground(goal.x, goal.z);
    const m = { ...w, e, eave, goal, mad: 0, dead: false, on: -1, grip: 0, jerk: 0, meals: 0, dark: 0, swing: 0, sv: 0 }, calm = V(), yaw = Math.atan2(e.out.x, e.out.z);
    // whom it is after: Santa while it is angry, otherwise the spot under the eave
    const prey = new Proxy(P, { get: (t, k) => m.mad > 0 ? t[k] : k === 'pos' ? m.goal : k === 'vel' ? calm.set(0, 0, 0) : k === 'yaw' ? yaw : k === 'rollT' ? 0 : t[k], set: (t, k, x) => { if (m.mad > 0) t[k] = x; return true; } });
    m.h = await hunt(S, r, cam, Object.assign(Object.create(H), { P: prey }), q, { id: m.id + '_far', spots: [m.at], hold: true, once: true, fell: () => { m.dead = true; m.old = 0; } });
    const f = m.h.foe, hit = f.hit; f.id = m.id; f.hit = (...x) => { const y = hit(...x); if (y) { m.mad = TEAR.mad; m.grip = Math.min(m.grip, .3); } return y; };
    m.long = Math.max(2.4, eave.y - goal.y); m.rope = await make('houses/take_loose', null, { long: m.long }); m.rope.root.visible = false; m.rope.root.traverse(o => { o.userData.noShadow = true; o.frustumCulled = false; }); m.rope.root.position.copy(eave); S.scene.add(m.rope.root); out(m.rope.root); all.push(m);
  }
  // from which side of the picture a place is heard
  const pan = p => { v.copy(p).sub(cam.position).setY(0).normalize(); a.setFromMatrixColumn(cam.matrixWorld, 0); return .85 * v.dot(a); };
  // a blow that lands on the house instead of on Santa
  S.cover.push((pos, to, foe) => { const m = all.find(m => m.h.foe === foe); if (!m || m.mad > 0) return false; const e = m.e; if (e.state === 'awake' && e.t > e.total + 1) { e.power = Math.max(0, e.power - TEAR.bite[e.how]); e.torn = 0; m.jerk = 1; m.spark = e.power > 0; m.sv += (Math.random() < .5 ? -1 : 1) * 5; if (e.power > 0) { const o = { reach: 16, pan: pan(m.eave) }; say(m.rope.root, 'lu_spark', .9, .9 + Math.random() * .2, o); say(m.rope.root, 'lu_bulb', .35, 1.5 + Math.random() * .3, o); } if (e.power === 0) say(e.leaf, 'switch', .8, .7); } return true; });
  D.on(k => { for (const m of all) if (m.e.A === k.A) m.on = 0; });
  let T0 = 0, won = -1; const UP = V(0, 1, 0), qt = new T.Quaternion();
  // over: it is a thing again where it stands: one hop, and what stands as a thing (gnome, present) tips over; stocking and wreath lie anyway.
  // The body walks about inside its root and goes home when it sleeps, so the root is put under it first
  const over = (m, dt) => {
    const u = (m.over += dt), g = m.h.A.root, f = m.h.foe; if (u < 0) return;
    if (!m.toy) {
      m.toy = true; f.alive = false; const i = S.foes.indexOf(f); if (i >= 0) S.foes.splice(i, 1);
      m.base = V(f.pos.x, S.ground(f.pos.x, f.pos.z), f.pos.z); g.rotation.y += m.h.A.beast.yaw || 0; m.q0 = g.quaternion.clone(); m.ax = V(Math.cos(cam.rotation.y), 0, -Math.sin(cam.rotation.y)).applyAxisAngle(UP, 1.2 + m.to * .7);
      for (const x of S.hunts) if (x.A === m.h.A) x.dark.visible = false;
      m.h.A.beast.setState('asleep'); m.h.A.step(0, T0); say(g, 'put', .8, .8);
    }
    const tips = m.id === 'gnome' || m.id === 'present', k = tips ? sm(u, .08, .42) : 0; qt.setFromAxisAngle(m.ax, (m.to ? 1 : -1) * 1.5 * k); g.quaternion.copy(qt).multiply(m.q0);
    g.position.copy(m.base); g.position.y += .5 * Math.max(0, Math.sin(c01(u / .42) * Math.PI)) + .12 * Math.max(0, Math.sin(c01((u - .42) / .22) * Math.PI)) + LIE[m.id] * (tips ? k : sm(u, 0, .2));
  };
  // had enough: it lets go and lies there as a thing, where it stands
  const rest = m => {
    const f = m.h.foe, g = m.h.A.root; m.meals++; m.dark = 0; m.after = m.meals >= TEAR.meals ? Infinity : m.on + TEAR.nap; const i = S.foes.indexOf(f); if (i >= 0) S.foes.splice(i, 1); f.thing = true; f.call = false;
    g.position.set(f.pos.x, S.ground(f.pos.x, f.pos.z), f.pos.z); g.rotation.y += m.h.A.beast.yaw || 0; m.h.A.beast.setState('asleep'); say(g, 'put', .8, .8);
  };
  // the camera: only the picture goes round him, the stick keeps its direction
  let lean = 0, side = 1; const place = C.place; C.place = (p, dt) => {
    let want = 0, best = ASIDE.near; if (won < 0) for (const m of all) { if (m.dead || (m.grip < .3 && m.mad <= 0)) continue; const x = m.h.foe.pos.x - p.pos.x, z = m.h.foe.pos.z - p.pos.z, d = Math.hypot(x, z); if (d >= best) continue; const ph = Math.atan2(x * Math.cos(C.yaw) - z * Math.sin(C.yaw), -x * Math.sin(C.yaw) - z * Math.cos(C.yaw)); if (Math.abs(ph) > 1.1) continue; best = d;
      if (Math.abs(lean) < .15) { const w = Math.abs(p.pos.x + 4 * Math.sin(C.yaw + .5)), u = Math.abs(p.pos.x + 4 * Math.sin(C.yaw - .5)); side = w > 3.4 && u < w ? -1 : 1; }
      const need = Math.asin(Math.min(.95, ASIDE.clear / Math.max(d, .5))) * sm(ASIDE.near - d, 0, 1.2); want = side * Math.min(ASIDE.max, Math.max(0, need - side * ph)); }
    // it stays over the road and the pavement, never in somebody's porch
    const off = k => Math.abs(p.pos.x + 4.3 * Math.sin(C.yaw + k)); for (let i = 0; i < 10 && off(want) > 3 && off(want) > off(0); i++) want *= .75;
    lean += (want - lean) * (1 - Math.exp(-3 * dt)); const y = C.yaw; C.yaw = y + lean; place(p, dt); C.yaw = y;
  };
  // (never more than three flashes a second: people who can't bear flicker play this too)
  // every blow is a flash above the roof, for whoever stands at the other end of the street; near by the string itself says enough
  // the string: from the eave down to whoever pulls; it springs back up when nobody does
  function rope(m, dt) { { const far = sm(Math.hypot(m.eave.x - cam.position.x, m.eave.z - cam.position.z), 5, 16); D.flash(m.e, m.to, won < 0 && m.spark ? far * 5.5 * Math.sqrt(m.jerk > .02 ? m.jerk : 0) : 0); } const g = m.rope.root, f = m.h.foe, s = m.h.A.beast.state, near = !m.dead && won < 0 && m.on >= 0 && m.mad <= 0 && (s === 'go' || s === 'stand' || s === 'attack') && Math.hypot(f.pos.x - m.goal.x, f.pos.z - m.goal.z) < 2.6; m.grip += ((near ? 1 : 0) - m.grip) * (1 - Math.exp(-(near ? 4 : 7) * dt)); m.jerk *= Math.exp(-5 * dt); g.visible = m.grip > .03; if (!g.visible) return;
    a.copy(f.pos); a.y += f.h * .62; b.copy(m.goal).sub(f.pos).setY(0).normalize(); a.addScaledVector(b, f.r * .7); if (s === 'attack') a.y += .16 * Math.sin(T0 * 26); a.y -= .3 * m.jerk; m.sv += (-38 * m.swing - 2.2 * m.sv) * dt; m.swing += m.sv * dt; a.addScaledVector(v.set(-b.z, 0, b.x), m.swing * .8); v.copy(m.eave); v.y -= .5; a.lerp(v, 1 - m.grip); g.position.copy(m.eave); g.lookAt(a); g.scale.set(1, 1, Math.max(.05, g.position.distanceTo(a) / m.long)); m.rope.wires.F.value = m.e.power > .02 ? (m.jerk < .5 && Math.sin(T0 * 15 + m.at[1]) > .75 ? 1000 : 0) : 1000; m.rope.step(dt, T0); }
  // while the street is looked at, nobody stands right before the lens or is drawn as a dot far away
  const aside = f => { const d = Math.hypot(f.pos.x - cam.position.x, f.pos.z - cam.position.z); return d < 4.5 || d > 24; };
  return { all, TEAR, get won() { return won; }, step(dt) { T0 += dt; if (D.glow >= 0 && won < 0) { won = 0; all.forEach(m => { if (!m.dead && m.h.info().state !== 'asleep') m.over = -.3 - Math.abs(m.at[1] + 40) * .06; }); }
      for (const e of D.list) { if (e.state !== 'awake') continue; e.torn = (e.torn ?? 9) + dt; e.shy = won < 0 && e.torn < .8 && Math.floor(e.torn * 5) % 2 === 0 ? 1 - e.torn / .8 * .5 : 0; if (won >= 0) e.power = Math.min(1, e.power + dt * .8); else if (e.torn > TEAR.calm && e.power < 1) { const pulled = all.some(m => m.e === e && m.grip > .5); if (!pulled || e.torn > 9) e.power = Math.min(1, e.power + TEAR.back * dt); } }
      for (const m of all) { const f = m.h.foe, A = m.h.A; if (m.on >= 0 && !m.dead && won < 0) { m.on += dt; if (f.thing && m.on > m.after) { f.thing = false; f.call = true; S.foes.push(f); } } m.mad -= dt; if (m.on >= 0 && !m.dead && !f.thing && won < 0) { m.dark = m.e.power <= 0 && m.mad <= 0 ? m.dark + dt : 0; if (m.dark > TEAR.full) rest(m); } if (m.over !== undefined) { over(m, dt); if (m.over < 0) m.h.step(dt); } else m.h.step(dt); rope(m, dt);
        if (m.dead && !m.gone && (m.old += dt) > 5) { const d = Math.hypot(f.pos.x - cam.position.x, f.pos.z - cam.position.z); v.set(f.pos.x, 1, f.pos.z).project(cam); m.gone = d > 14 || (d > 3 && (v.z > 1 || Math.abs(v.x) > 1.4)); } A.root.visible = !m.gone && !(D.glow > 1.4 && aside(f)); } } };
}
