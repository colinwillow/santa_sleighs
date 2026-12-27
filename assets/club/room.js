// The whole room. What moves by itself is at the bottom.
import * as T from 'three';
import { bake } from '../diner/light.js';
import { pt } from '../diner/geo.js';
import { see } from '../see.js';
import { shell as dark } from '../houses/shell.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { HX, HZ, FY, H, CEIL, WALL, BAR, TOP, SPOT, CURT, SX, SZ, BACK, SH, CEIL0, DOOR, WINR } from './plan.js';
import { AMB, LIGHTS } from './light.js';
import { shell } from './shell.js';
import { bar, stools, litter, seatOf } from './bar.js';
import { mic, pole, curtain, spotlight, snowmachine, sweaters, PANELS, SNOW } from './stage.js';
import * as I from './things.js';
import { loose, play } from './play.js';
import { outside } from './front.js';
import * as M from './fill.js';
import * as D from './dive.js';
import { guests, company } from './guests.js';
import * as F from './floor.js';
import { glow as floorGlow } from './glow.js';
import { tube, sad } from './sad.js';
const y = FY, V = (a, b, c) => new T.Vector3(a, b, c), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = k => k * k * (3 - 2 * k);
const OUTP = ['face', 'yard', 'man', 'lid', 'sign', 'barber', 'board', 'awning', 'vent', 'ventdrop', 'rope', 'cat', 'sil0', 'sil1', 'sil2', 'sil3', 'sil4', 'street', 'next'], INNER = /^(eye\d|lt\d+|blades|cathead|cateyes|cattail|claw|clawline|finger\d|prize|pinlit|pinbob|receiver|snowyhead|peep|pupils)$/;
// what one cannot see from the street through an open door
// what comes in only when the wall with the door has gone (.25 s, assets/fade.js): dear, and at the edge of the picture
// the lens backs off into the street while he walks out: from .. to (his z in the room), how many metres
const DOORWAY = [2.8, 4.4, 3.1], at5 = new T.Vector3();
const EDGE = /^(hung|clawbox|shelf)$/;
const DEEP = /^(shelf|hung|litter|coats|arm\d|booth|toupee|chair\d|plant|piano|mop|candy|stool_roger|right|lamp[4-7]|pics_[lfr]|juke|clawbox|pinball|deer|payphone|nook|dale|dalemenu|nookmilk|sadlamp|tables|disco|elves)$/;
export const on = (B, s, off, r, f) => { B.push(...pt(BAR, s, off, y + TOP + .008), r); f(); B.pop(); };
export function room(P, o = {}) {
  // very small things have no outline of their own in here: nobody sees it
  const part = P.part.bind(P), b3 = new T.Vector3(); P.part = (n, q) => { const B = part(n, q); if (!B.few) { B.few = 1; const add = B.add; B.add = function (g, o = {}) { if (o.hull) { g.computeBoundingBox(); g.boundingBox.getSize(b3); if ([b3.x, b3.y, b3.z].sort((a, b) => a - b)[1] < .11) o = { ...o, hull: 0 }; } return add.call(this, g, o); }; } return B; };
  shell(P, o); F.catwalk(P); F.armchairs(P); F.cans(P); F.booth(P); F.restrooms(P); F.rules(P); mic(P); pole(P); curtain(P); spotlight(P); snowmachine(P); sweaters(P); bar(P); stools(P); litter(P); I.taps(P); I.shelf(P); I.pianola(P); I.above(P); I.walls(P); I.signs(P, on); M.lamps(P); M.ceiling(P); M.tables(P); M.round(P); M.more(P, on); M.roger(P, on); { const q = seatOf(5); P.spot('roger_next', [q.x, y + .8, q.z], [0, q.ry, 0]); } loose(P, I.hat); D.machines(P); D.pictures(P); D.trophies(P); D.ceilings(P); guests(P); tube(P); const OUTS = o.out === 0 ? null : outside(P, o);
  P.spot('inside', [DOOR.x, y, 3.6], [0, Math.PI, 0]); P.spot('door', [DOOR.x, 0, HZ + 1.6], [0, Math.PI, 0]); P.spot('gloria_mark', [SX, y + SH, SZ]); P.spot('gloria_curtain', [SX, y + SH - .01, CURT.z - .3]);
  // the lamps that also fall on people
  const LO = P.lights.splice(0); P.light([-2.2, y + 2.1, -2.0], 2.9, [1.12, .66, .52]); P.light([.3, y + 2.1, -2.2], 2.8, [.88, .52, 1.10]); P.light([SX, y + 2.3, .9], 2.9, [1.05, .80, .60]); P.light([1.0, y + 2.0, 1.75], 3.6, [1.05, 1.22, 1.02]); P.light([-4.2, y + 2.0, 2.4], 2.9, [1.0, .64, .32]); P.light([1.6, y + 2.1, 3.4], 3.1, [.90, .64, .34]); const LI = P.lights.slice(), KEEP = LI.map(l => ({ ...l }));
  // only six lamps can be painted at once: out on the street they are the tube over the door and the window
  const lamps = inside => { if (OUTS) LI.forEach((l, i) => { Object.assign(l, inside ? KEEP[i] : LO[i] || { k: 0 }); l.follow = 1; l.k = inside || LO[i] ? 1 : 0; }); };
  // from the street nobody sees the room as long as the door is shut; from inside nobody sees the brick
  let seen = ''; const RM = P.list, still = ['front', 'door', ...OUTP]; let club = null;
  const show = p => { if (!OUTS || !club) return; const now = club.inside ? (club.fade5?.on ? 'door' : 'in') : Math.abs(p.door.rotation.y) > .02 || club.burst ? 'both' : 'out'; if (now === seen) return; seen = now; for (const n of RM.keys()) { if (OUTP.includes(n)) p[n].visible = now !== 'in' && now !== 'door'; else if (INNER.test(n)) continue; else if (!still.includes(n)) { if (now === 'out' || (now === 'both' && DEEP.test(n)) || (now === 'door' && EDGE.test(n))) { if (p[n].visible) { p[n].visible = false; gone.add(n); } } else if (gone.delete(n)) p[n].visible = true; } } pool.visible = now !== 'out'; }, gone = new Set();
  const OUT = (n, X, Y, Z, nx, ny, nz) => X < -HX - .02 || X > HX + .02 || Z > HZ + .02 || Z < -HZ - .02 || Y > CEIL + .01;
  bake(P, (n, X, Y, Z) => !OUTP.includes(n) && !INNER.test(n) && (n === 'apron' || !OUT(n, X, Y, Z)), { amb: AMB, lights: LIGHTS, floor: FY, low: .05 });
  const aim = { yaw: 0, tilt: 0, to: V(SX, y + 1.0, SZ - .05), floor: y + SH }; let beam = null, pool = null, dusk5 = null, hide = null;
  let shine = null, gloom = null; const flakes = { t: -1, n: 3, wait: 6 }, game = play({ aim, flakes }), den = D.dive(), folk = company();
  const step = (dt, t, p, st) => {
    p.pole.rotation.y = t * .55; { const g = p.toupee, b = Math.max(0, Math.sin(t * .7)) ** 6; g.rotation.set(-.10 * b, Math.sin(t * .5) * .35, Math.sin(t * 1.9) * .05); g.position.y = y + 1.12 + .05 * b * Math.sin(t * 9); } for (let i = 0; i < PANELS; i++) { const g = p['tin' + i], d = Math.max(0, Math.sin(t * .37 - i * .35)) ** 3; g.rotation.x = -.012 + Math.sin(t * 1.3 + i * .8) * .008 - d * .075; g.rotation.z = Math.sin(t * .9 + i * 1.7) * .009; }
    p.fan.rotation.y = t * .8; p.fan.rotation.z = .07 + Math.sin(t * .8) * .02; { const u = t % 3.1, d = p.drip; d.visible = u < .95; d.position.y = y + H - .02 - (u < .35 ? 0 : 4.9 * (u - .35) ** 2 * 1.6); d.scale.setScalar(Math.min(1, u * 3 + .01)); if (d.position.y < y + .24) d.visible = false; } p.plant.rotation.z = Math.sin(t * .6) * .02; p.snowfan.rotation.z += dt * (flakes.t >= 0 ? 14 : 1.2);
    // the light head looks where it is told to
    { const dx = aim.to.x - SPOT[0], dy = aim.to.y - SPOT[1], dz = aim.to.z - SPOT[2], f = Math.hypot(dx, dz); aim.yaw = Math.atan2(dx, dz); aim.tilt = -Math.atan2(dy, f); p.yoke.rotation.y = aim.yaw; p.spot.rotation.x = aim.tilt; if (beam) { const l = Math.hypot(dx, dy, dz) + .5; const n5 = 1 - .52 * (club?.club?.star?.close || 0); beam.scale.set(n5, n5, l); pool.scale.set(n5, 1, n5); dusk5.material.opacity = 1.25 * (1 - n5); dusk5.visible = n5 < .99 && !!club?.inside; pool.position.set(aim.to.x, aim.floor + .012, aim.to.z); } }
    // three flakes, a cough, nothing
    if (flakes.t < 0) { flakes.wait -= dt; if (flakes.wait <= 0) { flakes.t = 0; } } else { flakes.t += dt; if (flakes.t > 6.5) { flakes.t = -1; flakes.wait = 22; flakes.n = 3; } }
    for (let i = 0; i < 4; i++) { const g = p['flake' + i], u = (flakes.t - i * .55) / 4.2, vis = flakes.t >= 0 && i < flakes.n && u > 0 && u < 1.35; g.visible = vis; if (!vis) continue; const k = Math.min(1, u); g.position.set(SNOW.out[0] - .25 * i * .4 + Math.sin(k * 9 + i * 2) * .14, SNOW.out[1] - .08 - (SNOW.out[1] - y - SH - .1) * k, SNOW.out[2] + .1 + Math.cos(k * 7 + i) * .12 + k * .25); g.rotation.set(k < 1 ? k * 5 + i : -1.5, k * 4, k * 3); }
    game.step(dt, p); den.step(dt, p); shine?.step(dt, !!club?.inside || !!club?.burst, 1 - .6 * (club?.club?.star?.close || 0)); if (OUTS && p.face.visible) OUTS.step(dt, t, p); show(p); den.hush = game.evening.on; gloom?.step(dt, !!club?.inside); if (club?.inside && gloom) { const c5 = 1 - .62 * (club.club?.star?.close || 0); LI.forEach((l, i) => { l.k = c5 * (i === 3 ? .35 + .65 * gloom.lum : 1); }); club.lit?.(); } folk.step(Math.min(dt, .05), p);
    // in the doorway the lens may back off into the street, or he walks out right into it: DOORWAY = from .. to (metres before the front wall), how far
    if (club?.inside && CAM.small?.of === club) { const q = club.root.worldToLocal(at5.copy(globalThis.CORNER?.H?.P.pos || club.root.position)); const u = Math.min(1, Math.max(0, (q.z - DOORWAY[0]) / (DOORWAY[1] - DOORWAY[0]))) * (Math.abs(q.x - DOOR.x) < 1.3 ? 1 : 0); CAM.small.box.near = DOORWAY[2] * u * u * (3 - 2 * u); }
  };
  const ready = A => {
    // the beam: a soft cone of lit dust, and the ring it makes on the boards
    const g = new T.CylinderGeometry(.62, .17, 1, 22, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); const glow = (frag, more) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec3 q; varying vec3 n; varying vec3 e; void main(){ q=position; vec4 v=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }', fragmentShader: `precision highp float; varying vec3 q; varying vec3 n; varying vec3 e; uniform float k; void main(){ ${frag} }`, ...more });
    beam = new T.Mesh(g, glow('float a=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(vec3(1.,.84,.52)*k*.17*smoothstep(.0,.75,a)*(1.-.62*q.z)*step(.02,q.z),1.);')); beam.position.set(0, 0, .29); beam.userData.noShadow = beam.userData.packed = 1; beam.renderOrder = 5; A.parts.spot.add(beam);
    const c = new T.CircleGeometry(.78, 30); c.rotateX(-Math.PI / 2); pool = new T.Mesh(c, glow('float r=length(q.xz)/.78; gl_FragColor=vec4(vec3(1.,.80,.44)*k*.62*(step(r,.86)*.75+.25)*step(r,1.),1.);', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); pool.userData.noShadow = pool.userData.packed = 1; pool.renderOrder = 4; A.root.add(pool);
    // the last note of a number: the stage behind her goes dark
    dusk5 = new T.Mesh(new T.PlaneGeometry(BACK.x1 - BACK.x0 + .3, CEIL - FY - .1), new T.MeshBasicMaterial({ color: 0x05030a, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); dusk5.position.set((BACK.x0 + BACK.x1) / 2, (CEIL + FY) / 2, BACK.z1 + .02); dusk5.userData.noShadow = dusk5.userData.packed = 1; dusk5.renderOrder = 6; dusk5.visible = false; A.root.add(dusk5);
    // under everything while he is in here, so that nobody looks past the edge of the floor into the snow
    const under = new T.Mesh(new T.PlaneGeometry(40, 40, 16, 16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color().setHex(0x141d1a, T.LinearSRGBColorSpace) })); under.position.y = FY - .12; const over = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color().setHex(0x14170f, T.LinearSRGBColorSpace) })); over.position.y = CEIL0 + .012; over.visible = false; over.userData.noShadow = over.userData.packed = 1; A.root.add(over); under.visible = A.parts.apron.visible = false; under.userData.noShadow = under.userData.packed = 1; A.root.add(under);
    club = A; shine = floorGlow(A); OUTS?.ready(A); lamps(false);
    A.club = { aim, flakes, beam, pool }; gloom = A.club.sad = sad(A); game.ready(A, A.club); if (OUTS) { const hit = A.strike; A.strike = (force, side, h) => OUTS.strike(h) || struck(h) || (hit ? hit(force, side, h) : false); A.club.letters = OUTS.letters; } A.club.pile(1); A.club.clap = folk.clap; A.club.folk = folk; A.club.den = den; den.ready(A); folk.ready(A); const at = V(), struck = h => { if (!h?.p || !A.inside) return false; folk.fright(); return den.strike(A.root.worldToLocal(at.copy(h.p))); };
    A.root.userData.holes = { box: [-HX, HX, -HZ, HZ] };
    see(A, { door: ['face', 'awning', 'sign'], high: CEIL - .05, in: [-HX, HX, -HZ, HZ + .1, FY - .1, CEIL], ceil: ['roof', 'hung', 'plant', 'yoke', 'lamp*', 'fan', 'disco', 'sadlamp'], look(c, m) { /* a lampshade between the camera and him goes out of the way */ const q = V(), e = V(m.x, m.y + 1.1, m.z), l = new T.Line3(c, e); for (let i = 0; i < 8; i++) { const g = A.parts['lamp' + i]; if (!g) continue; const d = l.closestPointToPoint(g.position, true, q).distanceTo(g.position); g.scale.setScalar(d < (g.scale.x < .5 ? .75 : .6) ? .0001 : 1); } }, walls: [{ parts: ['front', 'door', 'candy', 'pics_f'], n: [0, 1], d: HZ }, { parts: ['back', 'taps', 'cow*', 'chute', 'snowbox', 'shelf2'], n: [0, -1], d: HZ }, { parts: ['right', 'shelf', 'mop', 'pics_r', 'deer', 'payphone'], n: [1, 0], d: HX }, { parts: ['left', 'coats', 'booth', 'toupee', 'piano', 'plant', 'pics_l', 'juke', 'clawbox', 'pinball'], n: [-1, 0], d: HX }],
      enter(here) { lamps(here); OUTS?.snow(!here); A.lit?.(); A.inside = over.visible = under.visible = A.parts.apron.visible = here; const p = A.root.getWorldPosition(V()), e = new T.Euler().setFromQuaternion(A.root.getWorldQuaternion(new T.Quaternion()), 'YXZ'); if (here) CAM.small = { of: A, dist: 3.7, wide: 1, box: { x: p.x, z: p.z, yaw: e.y, through: true, hx: HX, hz: HZ, ceil: p.y + CEIL + .1 } }; else if (CAM.small?.of === A) CAM.small = null; (hide ||= dark(A, [34, 16, 34], [0, 7.94, 0]))(here); show(A.parts); } });
  };
  return { lay: OUTS?.lay, roam: x => { folk.see(x.P); return game.roam(x); }, acts: { ...game.acts, open: { time: .8, move(k, p) { const e = 1 - (1 - k) ** 3; p.door.rotation.y = -(e + Math.sin(k * 11) * (1 - k) * .1) * 1.75; } } }, step, ready };
}
