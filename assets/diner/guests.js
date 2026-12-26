// Who comes through the door of the diner once it stands open (round.js). No words, no counter, no bar.
// First two small ones that stood outside as harmless things all the time: the present, a little later the gnome. When both are in pieces it is quiet, the lamps get weak, heavy steps, and then comes the one that looked through the glass: the nutcracker.
// The gnome only moves when nobody looks at it. So the lamps drop out every few seconds while it is about, and each time they are back it stands nearer.
// He has nothing in his hands here: what helps is the room itself (fight.js: pies, plates, the milk jug, the counter as cover) and his belly. What a bite does to him: assets/weapons/hurt.js.
// When the last one lies there the light goes out once more, and when it is back everything stands in its place, he sits on his stool, the waitress pours, and he finishes his milk.
//   const G = await guests(S, A, H, o); G.step(dt) every frame; o: { y, HX, HZ, door, back: [x, z], closet: [x, z] its corner in the room, shelf: the front edge of the shelf behind the counter, R the round, milk: { there, left, drink() }, tidy(), seat }
import * as T from 'three';
import { hunt } from '../monsters/hunt.js';
import { shots } from '../weapons/shots.js';
import { ears } from '../weapons/ears.js';
import { hurt } from '../weapons/hurt.js';
import { sitter } from './sit.js';
import { say } from '../sound.js';
// who, where it stands outside (axes of the diner, z towards the road), which wave, how many seconds after the wave has begun it comes
export const LIST = [{ id: 'present', at: [.9, 6.6], wave: 0, after: 0 }, { id: 'gnome', at: [-3.0, 5.0], wave: 0, after: 3 }, { id: 'nutcracker', at: [-1.2, 8.4], wave: 1, after: 0 }];
// how much of him one sees at the window (m)
const PEEP = .62;
// the quiet between the waves: [when, for how long, how dark], and what is heard
const WEAK = [[3.0, .08, .3], [3.2, .06, .5], [5.1, .1, .15], [5.35, .5, .06], [7.0, .08, .3]], STEPS = [[3.0, 'dn_zap', .5, 1], [4.2, 'st_wood', .5, .5], [5.1, 'st_wood', .75, .46], [5.35, 'pl_relay', .8, .8], [6.0, 'st_wood', 1, .42]], QUIET = 6.4, STUCK = 22, BLINK = { every: 5, off: 1.15, dark: .05 }, DARK = 2.6, LIGHT = 4.9;
export async function guests(S, A, H, o) {
  const { r, cam } = window.CORNER, q = new URLSearchParams(), P = H.P, L = [], v = new T.Vector3(), R = o.R; A.root.updateWorldMatrix(true, false); const world = (x, z) => A.root.localToWorld(v.set(x, o.y, z)), door = world(...o.door).clone();
  // what the gnome takes for his eyes: the camera, turned round while it is dark
  const eyes = cam.clone(), about = new T.Matrix4().makeRotationY(Math.PI); let blink = 0; const see = dark => { eyes.projectionMatrix.copy(cam.projectionMatrix); eyes.projectionMatrixInverse.copy(cam.projectionMatrixInverse); eyes.matrixWorld.copy(cam.matrixWorld); eyes.position.copy(cam.position); if (dark) eyes.matrixWorld.multiply(about); eyes.matrixWorldInverse.copy(eyes.matrixWorld).invert(); };
  for (const g of LIST) { const p = world(...g.at).clone(), h = await hunt(S, r, g.id === 'gnome' ? eyes : cam, H, q, { id: g.id, spots: [[p.x, p.z, Math.atan2(door.x - p.x, door.z - p.z)]], hold: true, once: true, unlit: true, inside: true, fell: () => { e.dead = true; } }), e = { ...g, h, dead: false, on: false, t: 0 }; /* its bounds stay where it first stood: without this it vanishes once that place is out of the picture */ h.A.root.traverse(m => { if (m.isSkinnedMesh) m.frustumCulled = false; }); L.push(e); }
  // the dust and splinters of the weapons, in the paint of the first one
  let paint = null, hull = null; L[0].h.A.root.traverse(m => { if (!m.isMesh || m.userData.packed) return; if (m.material.uniforms?.uPl && m.geometry.attributes.aK) paint ||= m.material; else if (m.material.side === T.BackSide) hull ||= m.material; });
  const F = await shots(S, cam, { solid: paint, cut: paint, hull, line: null }, () => [A], ears()), HU = await hurt(S, H, F, ears(), () => false);
  let wave = -1, t = 0, next = 0, end = -1, sat = false, wait = 0, gone = false, inside = false;
  const home = () => { A.root.worldToLocal(v.copy(P.pos)); return Math.abs(v.x) < 9 && Math.abs(v.z) < 8; };
  const awake = () => L.filter(e => e.on && !e.dead && !['asleep', 'dead'].includes(e.h.info().state)).map(e => e.h.foe), LN = o.lens;
  // a bite may throw him against the wall, never through it (nor into the toilet, whose door is locked): out he goes by a door only
  // the shelf along the back wall is no place to stand (nothing reaches him there): off it he slides, to the floor behind the counter
  const keep = dt => { A.root.worldToLocal(v.copy(P.pos)); if (P.grounded && v.y > o.y + .5 && v.z < o.shelf + .12 && Math.abs(v.x) < o.HX) { v.z += 1.7 * dt; const y = P.pos.y; A.root.localToWorld(v); P.pos.set(v.x, y, v.z); A.root.worldToLocal(v.copy(P.pos)); } { const [x, z] = o.closet, dx = v.x - x + .3, dz = z + .3 - v.z; if (dx > 0 && dz > 0 && v.y < o.y + 3 && v.x < o.HX && v.z > -o.HZ) { if (dx < dz) { v.x -= dx; P.vel.x *= .2; } else { v.z += dz; P.vel.z *= .2; } const y = P.pos.y; A.root.localToWorld(v); P.pos.set(v.x, y, v.z); A.root.worldToLocal(v.copy(P.pos)); } } const X = o.HX - .32, Z = o.HZ - .32, was = inside; inside = Math.abs(v.x) < o.HX && Math.abs(v.z) < o.HZ && v.y > o.y - .4 && v.y < o.y + 3; if (!was || (Math.abs(v.x) < X && Math.abs(v.z) < Z)) return; if ([[...o.door, A.state.open], [...o.back, A.state.back]].some(([x, z, d]) => d?.k > .3 && Math.hypot(v.x - x, v.z - z) < 1.1)) return; v.x = Math.max(-X, Math.min(X, v.x)); v.z = Math.max(-Z, Math.min(Z, v.z)); inside = true; const y = P.pos.y; A.root.localToWorld(v); P.pos.x = v.x; P.pos.z = v.z; P.pos.y = y; P.vel.x *= .2; P.vel.z *= .2; };
  const G0 = L.find(e => e.id === 'gnome'), blinks = dt => { const s = G0.h.info().state, on = G0.on && !G0.dead && s !== 'asleep' && s !== 'wake'; if (!on) { blink = BLINK.every - BLINK.off - .8; return false; } const was = blink; blink = (blink + dt) % BLINK.every; const d = blink > BLINK.every - BLINK.off; if (d && was <= BLINK.every - BLINK.off) say(A.root, 'dn_zap', .6, .8); return d && !(blink > BLINK.every - BLINK.off * .72 && blink < BLINK.every - BLINK.off * .64); };
  // before all that: something small at the window. The gnome from outside, only his hat and his eyes over the sill (k 0..1 = how far up). Nobody sees what he stands on
  const peep = (x, z, sill, k) => { const g = G0.h.A.root; if (G0.on) return; if (!(k > 0)) { if (peep.on) { peep.on = false; const p = world(...G0.at).clone(); G0.h.sleep(p.x, p.z, Math.atan2(door.x - p.x, door.z - p.z)); } return; } peep.on = true; const w = world(x, z); g.position.set(w.x, A.root.position.y + sill - G0.h.foe.h + PEEP * k, w.z); g.rotation.set(0, A.root.rotation.y + Math.PI, .05 * Math.sin(k * 9)); g.visible = true; };
  return { L, LN, awake, peep, get fights() { return wave >= 0 && end < 0; }, get wave() { return wave; }, get end() { return end; }, get harm() { return HU.harm; }, go() { wave = 0; t = 0; }, step(dt) { const dark = blinks(dt); /* it wakes unseen, outside */ see(dark || G0.h.info().state === 'wake');
    if (!gone) for (const e of L) e.h.step(dt); F.step(dt); HU.step(dt); if (wave < 0) return; if (!sitter(H).on) keep(dt); t += dt; R.k = dark ? BLINK.dark : undefined; R.eyes = dark && !G0.dead ? [G0.h.foe] : null; o.offer(sitter(H));
    if (end < 0) {
      if (wave === 1 && t < QUIET) { for (const [a, l, k] of WEAK) if (t >= a && t < a + l) R.k = k; while (next < STEPS.length && t >= STEPS[next][0]) { const [, k, a, b] = STEPS[next++]; say(A.parts.door, k, a, b); } return; }
      const now = L.filter(e => e.wave === wave), t0 = wave ? t - QUIET : t; for (const e of now) { if (t0 < e.after && now.some(x => x !== e && !x.dead)) continue; if (!e.on) { e.on = true; e.h.foe.thing = false; S.foes.push(e.h.foe); } e.h.foe.call = true; e.t += dt; if (e.t > STUCK && e.h.info().state === 'asleep') e.h.A.beast.setState('wake'); }
      if (now.every(e => e.dead)) { wave++; t = 0; next = 0; if (wave > 1) end = 0; } return; }
    // it is over
    if (end === 0) { if (t > 1) R.hide = false; if (t < DARK || HU.on || !home()) return; end = 1; t = 0; say(A.root, 'pl_relay', 1, .8); }
    if (end === 1) { R.k = t < LIGHT - DARK ? 0 : undefined; if (t > .5 && !sat) { sat = true; const M = sitter(H); M.up(); for (const e of L) e.h.end(); gone = true; o.tidy(); A.act('open', false); P.vel.set(0, 0, 0); o.seat(); for (let i = 0; i < 3 && HU.harm > 0; i++) S.onEat?.('milk'); } if (t >= LIGHT - DARK) { end = 2; t = 0; R.back = 0; A.act('juke_slap', true); A.act('juke_slap', false); } return; }
    // the glass, down to the last drop, unless he gets up
    if (end === 2) { if (!sitter(H).on) { end = 3; return; } if (o.milk.there && !o.milk.held) { wait += dt; if (wait > 1.5) { if (o.milk.left < .05) end = 3; else { wait = 0; o.milk.drink(); } } } } } };
}
