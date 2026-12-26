// The whole room. What moves by itself is at the bottom.
import * as T from 'three';
import { bake } from '../diner/light.js';
import { pt } from '../diner/geo.js';
import { see } from '../see.js';
import { shell as dark } from '../houses/shell.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { HX, HZ, FY, H, CEIL, WALL, BAR, TOP, SPOT, CURT, SX, SZ, SH, DOOR, WINR } from './plan.js';
import { AMB, LIGHTS } from './light.js';
import { shell } from './shell.js';
import { bar, stools, litter, seatOf } from './bar.js';
import { stage, pole, curtain, spotlight, snowmachine, sweaters, PANELS, SNOW } from './stage.js';
import * as I from './things.js';
import { loose, play } from './play.js';
import { outside } from './front.js';
import * as M from './fill.js';
import * as D from './dive.js';
import { guests, company } from './guests.js';
const y = FY, V = (a, b, c) => new T.Vector3(a, b, c), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = k => k * k * (3 - 2 * k);
const OUTP = ['face', 'yard', 'man', 'lid', 'sign', 'barber', 'board', 'awning', 'vent', 'ventdrop', 'rope', 'cat', 'sil0', 'sil1', 'sil2', 'sil3', 'sil4', 'street', 'next'], INNER = /^(eye\d|lt\d+|blades|cathead|cateyes|cattail|claw|clawline|finger\d|prize|pinlit|pinbob|receiver|snowyhead|peep|pupils)$/;
// what one cannot see from the street through an open door
const DEEP = /^(shelf|hung|litter|coats|crates|chair\d|plant|piano|tv|mop|candy|stool_roger|right|lamp[4-7]|pics_[lfr]|juke|clawbox|pinball|deer|payphone|paper|tables|disco|e_milk|g_milk)$/;
export const on = (B, s, off, r, f) => { B.push(...pt(BAR, s, off, y + TOP + .008), r); f(); B.pop(); };
export function room(P, o = {}) {
  // very small things have no outline of their own in here: nobody sees it
  const part = P.part.bind(P), b3 = new T.Vector3(); P.part = (n, q) => { const B = part(n, q); if (!B.few) { B.few = 1; const add = B.add; B.add = function (g, o = {}) { if (o.hull) { g.computeBoundingBox(); g.boundingBox.getSize(b3); if ([b3.x, b3.y, b3.z].sort((a, b) => a - b)[1] < .11) o = { ...o, hull: 0 }; } return add.call(this, g, o); }; } return B; };
  shell(P, o); stage(P); pole(P); curtain(P); spotlight(P); snowmachine(P); sweaters(P); bar(P); stools(P); litter(P); I.taps(P); I.shelf(P); I.telly(P); I.pianola(P); I.above(P); I.walls(P); I.signs(P, on); M.lamps(P); M.ceiling(P); M.tables(P); M.round(P); M.more(P, on); M.roger(P, on); { const q = seatOf(7); P.spot('roger_next', [q.x, y + .8, q.z], [0, q.ry, 0]); } loose(P, I.hat); D.machines(P); D.pictures(P); D.trophies(P); D.ceilings(P); guests(P); const OUTS = o.out === 0 ? null : outside(P, o);
  P.spot('inside', [DOOR.x, y, 3.6], [0, Math.PI, 0]); P.spot('door', [DOOR.x, 0, HZ + 1.6], [0, Math.PI, 0]); P.spot('gloria_mark', [SX, y + SH, SZ]); P.spot('gloria_curtain', [SX, y + SH - .01, CURT.z - .3]);
  // the lamps that also fall on people
  const LO = P.lights.splice(0); P.light([0, y + 2.2, SZ], 2.9, [1.35, 1.0, .5]); P.light([-3.0, y + 2.1, .7], 2.8, [1.0, .72, .36]); P.light([3.0, y + 2.1, .7], 2.8, [1.0, .72, .36]); P.light([-3.9, y + 2.0, 3.0], 2.7, [1.1, .7, .34]); P.light([.4, y + 2.2, 2.7], 2.9, [.95, .7, .38]); P.light([-3.6, y + 2.2, -2.9], 2.4, [.8, .86, .7]); const LI = P.lights.slice(), KEEP = LI.map(l => ({ ...l }));
  // only six lamps can be painted at once: out on the street they are the tube over the door and the window
  const lamps = inside => { if (OUTS) LI.forEach((l, i) => { Object.assign(l, inside ? KEEP[i] : LO[i] || { k: 0 }); l.follow = 1; l.k = inside || LO[i] ? 1 : 0; }); };
  // from the street nobody sees the room as long as the door is shut; from inside nobody sees the brick
  let seen = ''; const RM = P.list, still = ['front', 'door', ...OUTP]; let club = null;
  const show = p => { if (!OUTS || !club) return; const now = club.inside ? 'in' : Math.abs(p.door.rotation.y) > .02 || club.burst ? 'both' : 'out'; if (now === seen) return; seen = now; for (const n of RM.keys()) { if (OUTP.includes(n)) p[n].visible = now !== 'in'; else if (INNER.test(n)) continue; else if (!still.includes(n)) { if (now === 'out' || (now === 'both' && DEEP.test(n))) { if (p[n].visible) { p[n].visible = false; gone.add(n); } } else if (gone.delete(n)) p[n].visible = true; } } pool.visible = now !== 'out'; }, gone = new Set();
  const OUT = (n, X, Y, Z, nx, ny, nz) => X < -HX - .02 || X > HX + .02 || Z > HZ + .02 || Z < -HZ - .02 || Y > CEIL + .01;
  bake(P, (n, X, Y, Z) => !OUTP.includes(n) && !INNER.test(n) && (n === 'apron' || !OUT(n, X, Y, Z)), { amb: AMB, lights: LIGHTS, floor: FY, low: .05 });
  const aim = { yaw: 0, tilt: 0, to: V(SX, y + 1.0, SZ - .05), floor: y + SH }; let beam = null, pool = null, hide = null;
  const flakes = { t: -1, n: 3, wait: 6 }, game = play({ aim, flakes }), den = D.dive(), folk = company();
  const step = (dt, t, p, st) => {
    p.pole.rotation.y = t * .55; for (let i = 0; i < PANELS; i++) { const g = p['tin' + i], d = Math.max(0, Math.sin(t * .37 - i * .35)) ** 3; g.rotation.x = -.012 + Math.sin(t * 1.3 + i * .8) * .008 - d * .075; g.rotation.z = Math.sin(t * .9 + i * 1.7) * .009; }
    p.fan.rotation.y = t * .8; p.fan.rotation.z = .07 + Math.sin(t * .8) * .02; { const u = t % 3.1, d = p.drip; d.visible = u < .95; d.position.y = y + H - .02 - (u < .35 ? 0 : 4.9 * (u - .35) ** 2 * 1.6); d.scale.setScalar(Math.min(1, u * 3 + .01)); if (d.position.y < y + .24) d.visible = false; } p.plant.rotation.z = Math.sin(t * .6) * .02; p.snowfan.rotation.z += dt * (flakes.t >= 0 ? 14 : 1.2);
    // the light head looks where it is told to
    { const dx = aim.to.x - SPOT[0], dy = aim.to.y - SPOT[1], dz = aim.to.z - SPOT[2], f = Math.hypot(dx, dz); aim.yaw = Math.atan2(dx, dz); aim.tilt = -Math.atan2(dy, f); p.yoke.rotation.y = aim.yaw; p.spot.rotation.x = aim.tilt; if (beam) { const l = Math.hypot(dx, dy, dz) + .5; beam.scale.set(1, 1, l); pool.position.set(aim.to.x, aim.floor + .012, aim.to.z); } }
    // three flakes, a cough, nothing
    if (flakes.t < 0) { flakes.wait -= dt; if (flakes.wait <= 0) { flakes.t = 0; } } else { flakes.t += dt; if (flakes.t > 6.5) { flakes.t = -1; flakes.wait = 22; flakes.n = 3; } }
    for (let i = 0; i < 4; i++) { const g = p['flake' + i], u = (flakes.t - i * .55) / 4.2, vis = flakes.t >= 0 && i < flakes.n && u > 0 && u < 1.35; g.visible = vis; if (!vis) continue; const k = Math.min(1, u); g.position.set(SNOW.out[0] - .25 * i * .4 + Math.sin(k * 9 + i * 2) * .14, SNOW.out[1] - .08 - (SNOW.out[1] - y - SH - .1) * k, SNOW.out[2] + .1 + Math.cos(k * 7 + i) * .12 + k * .25); g.rotation.set(k < 1 ? k * 5 + i : -1.5, k * 4, k * 3); }
    game.step(dt, p); den.step(dt, p); if (OUTS && p.face.visible) OUTS.step(dt, t, p); show(p); den.hush = game.show.on; folk.step(Math.min(dt, .05), p, game.show);
  };
  const ready = A => {
    // the beam: a soft cone of lit dust, and the ring it makes on the boards
    const g = new T.CylinderGeometry(.62, .17, 1, 22, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); const glow = (frag, more) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec3 q; varying vec3 n; varying vec3 e; void main(){ q=position; vec4 v=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }', fragmentShader: `precision highp float; varying vec3 q; varying vec3 n; varying vec3 e; uniform float k; void main(){ ${frag} }`, ...more });
    beam = new T.Mesh(g, glow('float a=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(vec3(1.,.84,.52)*k*.17*smoothstep(.0,.75,a)*(1.-.62*q.z)*step(.02,q.z),1.);')); beam.position.set(0, 0, .29); beam.userData.noShadow = beam.userData.packed = 1; beam.renderOrder = 5; A.parts.spot.add(beam);
    const c = new T.CircleGeometry(.78, 30); c.rotateX(-Math.PI / 2); pool = new T.Mesh(c, glow('float r=length(q.xz)/.78; gl_FragColor=vec4(vec3(1.,.80,.44)*k*.62*(step(r,.86)*.75+.25)*step(r,1.),1.);', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); pool.userData.noShadow = pool.userData.packed = 1; pool.renderOrder = 4; A.root.add(pool);
    // under everything while he is in here, so that nobody looks past the edge of the floor into the snow
    const under = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color().setHex(0x141d1a, T.LinearSRGBColorSpace) })); under.position.y = FY - .12; const over = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color().setHex(0x14170f, T.LinearSRGBColorSpace) })); over.position.y = CEIL + .012; over.visible = false; over.userData.noShadow = over.userData.packed = 1; A.root.add(over); under.visible = A.parts.apron.visible = false; under.userData.noShadow = under.userData.packed = 1; A.root.add(under);
    // at the door (assets/fade.js): the depth of the room, and from inside the outer face of the house, come last
    { const e = V(), inside = () => { const c = globalThis.CORNER?.cam; return !!c && A.root.worldToLocal(e.copy(c.position)).z < HZ; }; for (const n in A.parts) if (DEEP.test(n)) A.parts[n].userData.late = 1; else if (/^(sign|barber|board|awning|vent|ventdrop|man|cat|rope|next|yard|club_snow|sil\d)$/.test(n)) A.parts[n].userData.late = 1; else if (n === 'face') A.parts[n].userData.late = inside; }
    club = A; OUTS?.ready(A); lamps(false);
    A.club = { aim, flakes, beam, pool }; game.ready(A, A.club); if (OUTS) { const hit = A.strike; A.strike = (force, side, h) => OUTS.strike(h) || struck(h) || (hit ? hit(force, side, h) : false); A.club.letters = OUTS.letters; } A.club.pile(1); A.club.clap = folk.clap; A.club.folk = folk; A.club.den = den; den.ready(A); folk.ready(A); const at = V(), struck = h => { if (!h?.p || !A.inside) return false; folk.fright(); return den.strike(A.root.worldToLocal(at.copy(h.p))); };
    see(A, { high: CEIL - .05, in: [-HX, HX, -HZ, HZ + .1, FY - .1, CEIL], ceil: ['roof', 'hung', 'plant', 'yoke', 'lamp*', 'fan', 'disco'], look(c, m) { /* a lampshade between the camera and him goes out of the way */ const q = V(), e = V(m.x, m.y + 1.1, m.z), l = new T.Line3(c, e); for (let i = 0; i < 8; i++) { const g = A.parts['lamp' + i], d = l.closestPointToPoint(g.position, true, q).distanceTo(g.position); g.scale.setScalar(d < (g.scale.x < .5 ? .75 : .6) ? .0001 : 1); } }, walls: [{ parts: ['front', 'door', 'candy', 'pics_f'], n: [0, 1], d: HZ }, { parts: ['back', 'taps', 'cow*', 'chute', 'snowbox', 'shelf2'], n: [0, -1], d: HZ }, { parts: ['right', 'coats', 'mop', 'pics_r', 'deer', 'payphone'], n: [1, 0], d: HX }, { parts: ['left', 'shelf', 'tv', 'piano', 'plant', 'crates', 'pics_l', 'juke', 'clawbox', 'pinball'], n: [-1, 0], d: HX }],
      enter(here) { lamps(here); OUTS?.snow(!here); A.lit?.(); A.inside = over.visible = under.visible = A.parts.apron.visible = here; const p = A.root.getWorldPosition(V()), e = new T.Euler().setFromQuaternion(A.root.getWorldQuaternion(new T.Quaternion()), 'YXZ'); if (here) CAM.small = { of: A, dist: 3.7, wide: 1, box: { x: p.x, z: p.z, yaw: e.y, through: true, hx: HX, hz: HZ, ceil: p.y + CEIL + .1 } }; else if (CAM.small?.of === A) CAM.small = null; (hide ||= dark(A, [34, 16, 34], [0, 7.94, 0]))(here); show(A.parts); } });
  };
  return { lay: OUTS?.lay, roam: x => { folk.see(x.P); return game.roam(x); }, acts: { ...game.acts, open: { time: .8, move(k, p) { const e = 1 - (1 - k) ** 3; p.door.rotation.y = -(e + Math.sin(k * 11) * (1 - k) * .1) * 1.75; } } }, step, ready };
}
