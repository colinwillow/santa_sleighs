// THE CHOICE. The machine pushes its tray out and spits what it has made onto it, side by side: something for him (the snow cannon), a good present for a kid. He takes one with his hands; the other hops back into the hatch, the tray goes in. Nothing is written anywhere.
//   const O = await offer(S, H, G, { took: k => ... });  O.show(['cannon', 'present']);  O.step(dt);  O.on = the tray is out
import * as T from 'three';
import { make } from '../kit.js';
import { use, uses } from '../use.js';
import { VAT, turned } from '../garage/vat.js';
import { indoors } from '../houses/roomlight.js';
import { shine } from '../weapons/loot.js';
import { OFFER } from './plan.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.min(1, Math.max(0, x)), sm = x => { x = c01(x); return x * x * (3 - 2 * x); };
// both hands on the sides of the box, as in assets/touch/data.js
const K = 1.25, BOX = { weight: .5, size: [.16 * K, .30 * K, .15 * K], grips: [1, -1].map(s => ({ kind: 'flat', at: [s * .165 * K, .15 * K, .02], n: [-s, 0, 0], r: 0, hand: s > 0 ? 'Right' : 'Left', shape: { box: [.165 * K, 0, .30 * K, .15 * K] } })) };
export async function offer(S, H, G, { took }) {
  const { K: M, out } = G, [rx, rz, ra] = OFFER.rack, hatch = out(V(...turned(VAT.hatch[0], VAT.hatch[1], VAT.hatch[2] + .10))), R = await make('loop/tray'), face = V(Math.sin(ra), 0, Math.cos(ra)), side = V(Math.cos(ra), 0, -Math.sin(ra));
  const rack = out(V(rx, 0, rz)); rack.y = .035; R.root.rotation.y = ra; R.root.visible = false; S.scene.add(R.root); R.root.traverse(m => { m.userData.noShadow = true; });
  // each thing in a group of its own, its zero at the middle of its foot
  const things = {}, box = new T.Box3(), add = async (k, id, size, turn, T0) => { const A = await make(id), g = new T.Group(), i = new T.Group(); i.rotation.set(...turn); i.scale.setScalar(size); i.add(A.root); g.add(i); g.updateMatrixWorld(true); box.makeEmpty(); A.root.traverse(m => { m.userData.noShadow = true; if (m.isMesh && !m.userData.packed && !m.geometry.isInstancedBufferGeometry && m.geometry.attributes.position) box.expandByObject(m); }); i.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    const L = new T.Mesh(new T.CircleGeometry(.42, 24), shine('float f=max(0.,1.-d*2.4); f=f*f*(3.-2.*f); gl_FragColor=vec4(vec3(1.,.70,.28)*f*k,1.);')); L.rotation.x = -Math.PI / 2; L.renderOrder = 3; L.userData.noShadow = true; g.visible = L.visible = false; S.scene.add(g, L); things[k] = { k, A, g, L, T: T0, s: '', t: 0, h: box.max.y - box.min.y, from: V(), at: V() }; };
  await Promise.all([add('cannon', 'weapons/snowblower', .85, [0, -Math.PI / 2, 0]), add('present', 'home/present', K, [0, 0, 0], BOX)]);
  const seat = (k, o) => { const [u, y] = OFFER.seats[k]; return o.copy(rack).addScaledVector(side, u).setY(rack.y + y); };
  let shut = false, on = false, slide = 0, ask = null, askT = 0, body = null, clap = false; const TH = H.TH, live = () => Object.values(things).filter(q => q.s);
  // the one he stands before, not the one the button had first: a wrong gift can't be put back
  const off = q => Math.abs((H.P.pos.x - q.at.x) * side.x + (H.P.pos.z - q.at.z) * side.z), before = q => Object.values(things).every(o => o === q || o.s !== 'there' || off(q) < off(o) + (uses.now === q.use ? .06 : 0));
  for (const k in things) { const q = things[k]; q.use = use({ at: () => q.s === 'there' ? q.at : null, r: 1.45, up: 2.2, icon: 'hand', lead: k === 'cannon' ? 0 : .02, edge: () => k === 'present' ? q.A.root : null, when: () => q.s === 'there' && !ask && before(q) && G.free() && !G.CHB?.() && !TH?.busy && !TH?.held && Math.hypot(H.P.vel.x, H.P.vel.z) < 9, go: () => { ask = q; askT = 0; } }); }
  // the others go back where they came from
  const rest = q => { for (const o of live()) if (o !== q && o.s !== 'back') { o.s = 'back'; o.t = 0; o.from.copy(o.g.position); } q.s = 'his'; q.L.visible = false; took(q.k, q); };
  function take(dt) { const q = ask; askT += dt; if (q.k === 'cannon') { if (!S.give) { ask = null; return; } q.g.visible = false; S.give('snowblower', V(q.at.x, q.at.y + .35, q.at.z), ra); ask = null; rest(q); return; }
    // both hands for the present: the bag comes off, whatever he holds goes to his belt
    if (askT <= dt * 1.5) { S.calm = true; if (S.sack && S.sack.state !== 'down') S.sack.drop(); const X = window.ARM; if (X && !X.put) X.away?.(true); X?.away?.(true, 'l'); q.g.rotation.set(0, ra, 0); q.g.updateMatrixWorld(true); q.t3 = { g: q.g, T: q.T, home: q.g.matrixWorld.clone(), face: face.clone(), depth: .20, say: v => M.say('ga_cloth', .6, 1.3) }; }
    if (TH.held === q.t3) { ask = null; rest(q); return; } if (!TH.busy && askT > .1) TH.take(q.t3); if (askT > 5) { TH.drop(); S.calm = false; ask = null; } }
  const O = { things, R, get on() { return on; }, get asking() { return ask; },
    show(list) { on = true; clap = false; R.root.visible = true; M.say('vat_rattle', .8, .8); M.say('ga_creak', .6, 1.2); list.forEach((k, i) => { const q = things[k]; q.s = 'wait'; q.t = -.7 - i * OFFER.next; }); if (!body) { body = { x: rack.x, z: rack.z, hx: .92, hz: .36, yaw: ra, y0: 0, y1: .5, n: 'tray' }; shut = false; } },
    step(dt) { const busy = live().some(q => q.s !== 'his'); slide = c01(slide + (on ? dt : -dt) / OFFER.out); R.root.position.copy(rack).addScaledVector(face, -.85 * (1 - sm(slide))); if (slide <= 0 && R.root.visible) { R.root.visible = false; if (body) { if (shut) S.solids.splice(S.solids.indexOf(body), 1); body = null; } M.say('vat_hit', .6, 1.2); }
      // it stands in nobody's way: he is right there when it comes out, so it only becomes solid once he stands before it
      if (body && !shut) { const dx = H.P.pos.x - body.x, dz = H.P.pos.z - body.z; if (dx * face.x + dz * face.z > body.hz + .4) { shut = true; S.solids.push(body); } }
      if (ask) take(dt);
      for (const q of live()) { q.t += dt; const g = q.g;
        if (q.s === 'wait') { if (q.t < 0) continue; q.s = 'fly'; q.t = 0; g.visible = true; M.say('vat_pop', 1, .7); M.say('vat_hit', .7, 1.1); }
        if (q.s === 'fly') { const u = c01(q.t / OFFER.fly); seat(q.k, q.at); g.position.lerpVectors(hatch, q.at, u); g.position.y += Math.sin(u * Math.PI) * .55; g.scale.setScalar(.25 + .75 * sm(u)); g.rotation.set(0, ra + (1 - u) * 5, 0); if (u >= 1) { q.s = 'there'; q.t = 0; M.say('vat_clang', .5, 1.2); M.say('vat_tin', .7, .8); } }
        else if (q.s === 'there') { const b = Math.exp(-6 * q.t) * Math.abs(Math.sin(q.t * 11)) * .12; if (ask !== q) { /* the one he would take now comes up to meet him */ const mine = uses.now === q.use; q.up = (q.up || 0) + (+mine - (q.up || 0)) * Math.min(1, dt * 9); g.position.copy(q.at).setY(q.at.y + b + .13 * q.up); g.rotation.y = ra + .35 * Math.sin(q.t * .9 + (q.k === 'present' ? 2 : 0)); } q.L.visible = true; q.L.position.set(q.at.x, q.at.y + .015, q.at.z); q.L.material.uniforms.k.value = Math.min(1, q.t * 2) * (.50 + .10 * Math.sin(q.t * 2.6) + .5 * (q.up || 0)); }
        else if (q.s === 'back') { const u = c01((q.t - .25) / OFFER.back); q.L.visible = false; g.position.lerpVectors(q.from, hatch, u); g.position.y += Math.sin(u * Math.PI) * .5; g.scale.setScalar(1 - .8 * u); g.rotation.y += dt * 7 * u; if (u >= 1) { g.visible = false; q.s = ''; M.say('vat_pop', .9, .6); M.say('vat_burp', 1, .8); } } }
      if (on && !live().some(q => q.s !== 'his')) { on = false; M.say('ga_creak', .6, 1); }
      return busy; } };
  return O;
}
