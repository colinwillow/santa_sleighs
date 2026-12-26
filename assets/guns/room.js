// The whole shop: what is built, what is shown when, what moves by itself.
import * as T from 'three';
import { bake } from '../diner/light.js';
import { see } from '../see.js';
import { shell as dark } from '../houses/shell.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { HX, HZ, FY, CEIL, Z, X0, DOOR, BACK, YARD, SPIN, GUNS5 } from './plan.js';
import { AMB, LIGHTS } from './light.js';
import { shell } from './shell.js';
import * as I from './things.js';
import { stuff, hung } from './stuff.js';
import { outside } from './front.js';
import { YLAMPS } from './yard.js';
import { make, place } from '../kit.js';
const y = FY, V = (a = 0, b = 0, c = 0) => new T.Vector3(a, b, c), HP = Math.PI / 2;
// a gun lies flat against the board, muzzle to the right; the crossbow stands on its end, wings spread
const UPRIGHT = (e => [e.x, e.y, e.z])(new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)), 'YXZ'));
// what belongs to the street; what one cannot see from the street through an open door
const OUTP = ['face', 'gable', 'yard', 'sign', 'deer', 'street', 'rear', 'shade'], DEEP = /^(leftwall|glow\d|cupboard|trout|tr_.*|litter|rightwall|fish71)$/;
export function room(P, o = {}) {
  // very small things have no outline of their own in here: nobody sees it
  const part = P.part.bind(P), b3 = V(); P.part = (n, q) => { const B = part(n, q); if (!B.few) { B.few = 1; const add = B.add; B.add = function (g, o = {}) { if (o.hull) { g.computeBoundingBox(); g.boundingBox.getSize(b3); if ([b3.x, b3.y, b3.z].sort((a, b) => a - b)[1] < .07) o = { ...o, hull: 0 }; } return add.call(this, g, o); }; } return B; };
  shell(P); I.counter(P); I.onTop(P); I.knitting(P); I.board(P); I.trophies(P); I.trout(P); I.walls(P); I.above(P); I.onFloor(P); I.display(P); stuff(P); hung(P);
  // the contraptions on their hooks: the real ones, out of his own cupboard (assets/weapons)
  for (const [n, x, h, s] of GUNS5) P.put('gun_' + n, 'weapons/' + n, { at: [x, y + h, -HZ + .24], rot: n === 'crossbow' ? UPRIGHT : [0, HP, 0], s });
  const OUTS = outside(P, o); P.spot('inside', [DOOR.x - .05, y, 2.1], [0, Math.PI + .42, 0]); P.spot('door', [DOOR.x, 0, Z + 1.5], [0, Math.PI, 0]);
  // the lamps that also fall on people: six are all there are, so the street's and the room's take turns
  const LO = P.lights.splice(0); P.light([-.6, y + 1.7, -.2], 3.0, [1.12, .90, .62]); P.light([.8, y + 2.5, -1.6], 3.1, [.92, .96, .82]); P.light([-2.5, y + 1.7, .8], 2.9, [1.20, .88, .52]); P.light([2.6, y + 1.7, -1.4], 2.8, [1.05, .84, .58]); P.light([DOOR.x - .2, y + 2.1, 2.1], 2.9, [1.15, .84, .54]); P.light([-.9, y + 2.0, 1.8], 3.0, [1.12, .88, .60]); const LI = P.lights.slice(), KEEP = LI.map(l => ({ ...l })), LY = YLAMPS.map(([at, reach, color]) => ({ at, reach, color })), /* where: 0 the street, 1 the room, 2 the yard */ lamps = where => LI.forEach((l, i) => { const o = [LO, KEEP, LY][where][i]; if (o) { l.at = o.at; l.reach = o.reach; l.color = o.color; } l.follow = 1; l.k = o ? 1 : 0; });
  let seen = '', shop = null, hide = null; const still = ['yarddoor', 'apron', 'overhead', 'front', 'door', 'display', ...OUTP], gone = new Set(), kids = GUNS5.map(g => 'gun_' + g[0]);
  const gate = p => Math.abs(p.yarddoor.rotation.y - Math.PI) > .02;
  const show = p => { if (!shop) return; const now = shop.inside ? 'in' : Math.abs(p.door.rotation.y) > .02 || gate(p) ? 'both' : 'out'; if (now === seen) return; seen = now; for (const n of P.list.keys()) { if (OUTP.includes(n)) p[n].visible = now !== 'in'; else if (still.includes(n) || P.list.get(n).parent) continue; else if (now === 'out' || (now === 'both' && DEEP.test(n)) || (n === 'pane' && now !== 'in')) { if (p[n].visible) { p[n].visible = false; gone.add(n); } } else if (gone.delete(n)) p[n].visible = true; } for (const k of kids) if (shop.kids[k]) shop.kids[k].root.visible = now !== 'out' && !shop.taken?.has(k.slice(4)); };
  const OUT = (X, Y, Zz) => X < -HX - .02 || X > HX + .02 || Zz > HZ + .02 || Zz < -HZ - .02 || Y > CEIL + .01;
  bake(P, (n, X, Y, Zz) => !OUTP.includes(n) && n !== 'display' && (n === 'apron' || n === 'overhead' || !OUT(X, Y, Zz)), { amb: AMB, lights: LIGHTS, floor: FY, low: .10 });
  const step = (dt, t, p) => { p.tube.rotation.x = Math.sin(t * .8) * .012; p.tube.position.y = y + 2.86; if (p.isle.visible) { const H5 = globalThis.CORNER?.H?.P; spun += (.12 - spun) * Math.min(1, dt * .5); if (H5 && shop) { shop.root.worldToLocal(lp.copy(H5.pos)); if (Math.hypot(lp.x - SPIN[0], lp.z - SPIN[1]) < .85) spun = Math.max(spun, Math.hypot(H5.vel?.x || 0, H5.vel?.z || 0) * .9); } p.spin.rotation.y += spun * dt; p.canoe.rotation.z = .03 + Math.sin(t * .5) * .008; p.flathead.rotation.x = .82 + Math.sin(t * .7) * .05; } { const f = Math.sin(t * 23) > .985 && Math.sin(t * .9) > .3; if (shop?.inside && shop.lights[1]) shop.lights[1].k = f ? .55 : 1; } steam?.(t); ans?.step?.(dt); for (const g of guests) { g.body.visible = seen !== 'out'; if (g.body.visible) g.X.step?.(dt, t); } out(dt, t, p); if (p.face.visible) OUTS.step(dt, t, p); show(p); };
  let spun = .12, steam = null, ans = null, Y5 = null, near5 = false, wide = null; const lp = V(), lc = V();
  // THE NUGGET (yard.js): there only while its door is open or he is in it. In it, with the lens still in the shop, the shop is not drawn: he looks at the targets, not at the back of a wall
  const out = (dt, t, p) => {
    if (!Y5) return; const C = globalThis.CORNER; if (!C?.H) return; shop.root.worldToLocal(lp.copy(C.H.P.pos)); shop.root.worldToLocal(lc.copy(C.cam.position)); const m = near5 ? .25 : 0, on = Math.abs(lp.x) < YARD.hx + m && lp.z < -Z - .12 + m && lp.z > YARD.z1 - m && lp.y < 5, open = gate(p);
    if (on !== near5) { near5 = shop.inYard = on; const w = shop.root.localToWorld(V(0, 0, (YARD.z0 + YARD.z1) / 2)), e = new T.Euler().setFromQuaternion(shop.root.getWorldQuaternion(new T.Quaternion()), 'YXZ'); if (on) { lamps(2); shop.lit?.(); CAM.small = { of: Y5, dist: 3.6, wide: 1, box: { x: w.x, z: w.z, yaw: e.y, through: true, hx: YARD.hx, hz: (YARD.z0 - YARD.z1) / 2 } }; } else { if (CAM.small?.of === Y5) CAM.small = null; lamps(shop.inside ? 1 : 0); shop.lit?.(); } }
    const see5 = on || open; if (Y5.root.visible !== see5) Y5.root.visible = see5; const v = !(on && lc.z > -Z - .15 && lc.z < Z + .3 && Math.abs(lc.x) < X0 + .3 && lc.y < 5.2); if (shop.root.visible !== v) shop.root.visible = v;
    if (shop.inside) { wide ||= dark(shop, [16.4, 16, 28.4], [0, 7.94, -6.0]); if (open !== shop.wide5) { shop.wide5 = open; if (open) { hide?.(false); wide(true); } else { wide(false); hide?.(true); } } } else if (shop.wide5) { shop.wide5 = false; wide(false); }
    Y5.step(dt, t);
  };
  const ready = A => {
    shop = A; const plane = (h, up, c) => { const m = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(up * HP), new T.MeshBasicMaterial({ color: new T.Color().setHex(c, T.LinearSRGBColorSpace) })); m.position.y = h; m.visible = false; m.userData.noShadow = m.userData.packed = 1; A.root.add(m); return m; }, under = plane(FY - .12, -1, 0x141d1a), over = plane(CEIL + .012, 1, 0x14170f); A.parts.apron.visible = A.parts.overhead.visible = false;
    // the coffee has been hot since four o'clock: two curls of steam
    { const g = new T.PlaneGeometry(.17, .34, 5, 9); g.translate(0, .17, 0); const u = { t: { value: 0 } }, m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: 'varying vec2 v; uniform float t; void main(){ v=uv; vec3 p=position; vec4 c=modelViewMatrix*vec4(0.,p.y,0.,1.); c.x+=p.x+sin(p.y*14.-t*1.6)*.022*uv.y*2.; gl_Position=projectionMatrix*c; }', fragmentShader: 'precision highp float; varying vec2 v; uniform float t; void main(){ float a=.5+.17*sin(v.y*9.-t*1.7), w=.10*(1.-v.y*.5); float k=step(abs(v.x-a),w)*step(.1,v.y); k+=step(abs(v.x-a+.27*sin(v.y*4.+t)),w*.55)*step(.3,v.y); if(k<.5||v.y>.97) discard; gl_FragColor=vec4(.86,.85,.72,.50*(1.-v.y)); }' })); m.position.set(0, .10, 0); m.userData.packed = m.userData.noShadow = 1; m.renderOrder = 6; A.parts.mug.add(m); steam = t => { u.t.value = t; }; }
    OUTS.ready(A); lamps(0);
    see(A, { door: ['face', 'sign'], high: CEIL - .05, in: [-HX, HX, -HZ, HZ + .1, FY - .1, CEIL], ceil: ['roof', 'overhead', 'tube', 'canoe', 'hang'], walls: [{ parts: ['front', 'door', 'doorbell', 'pane', 'display'], n: [0, 1], d: HZ }, { parts: ['back', 'yarddoor', 'pegs', 'gnome*', 'seat', 'lid5', 'fish71', ...kids.map(k => A.kids[k].root)], n: [0, -1], d: HZ }, { parts: ['right', 'rightwall'], n: [1, 0], d: HX }, { parts: ['left', 'leftwall', 'trout'], n: [-1, 0], d: HX }],
      enter(here) { lamps(here ? 1 : 0); OUTS.snow(!here); A.lit?.(); A.inside = over.visible = under.visible = A.parts.apron.visible = A.parts.overhead.visible = here; const p = A.root.getWorldPosition(V()), e = new T.Euler().setFromQuaternion(A.root.getWorldQuaternion(new T.Quaternion()), 'YXZ'); if (here) CAM.small = { of: A, dist: 3.5, wide: 1, down: .24, box: { x: p.x, z: p.z, yaw: e.y, through: true, hx: HX, hz: HZ, ceil: p.y + CEIL + .1, top: p.y + CEIL - 1.0 } }; else if (CAM.small?.of === A) CAM.small = null; if (here && !ans) { ans = {}; import('./touch.js').then(m => m.touch(A)).then(x => { ans = x || null; }); } (hide ||= dark(A, [16.4, 16, 16.4], [0, 7.94, 0]))(here); show(A.parts); } });
  };
  // THE LADY and THE REINDEER, when their models are there: A.come('lady' | 'deer', body, { step(dt, t) }) stands the body in its place and steps it while the room is shown; gives back what sends it away
  const guests = new Set();
  const lay = (S, A, x, z, yaw) => { A.come = (who, body, X = {}) => { const { at, rot } = A.spots[who]; body.position.set(...at); body.rotation.set(...rot); A.root.add(body); const g = { body, X }; guests.add(g); return () => { guests.delete(g); body.removeFromParent(); }; }; const a = OUTS.lay?.(S, A, x, z, yaw); let b = null, off5 = null, gone = false; if (o.yard !== 0) make('guns/yard').then(Y => { if (gone) return; b = place(S, Y, x, z, yaw, { y: A.root.position.y }); Y.him = A.him; Y.root.visible = false; Y.root.userData.unread = 1; /* it answers shots itself (A.ray), arm.js finds it in this list */ (S.folks ||= []).push(Y); off5 = () => { const i = S.folks.indexOf(Y); if (i >= 0) S.folks.splice(i, 1); }; A.yard = Y5 = Y; }); let bye = null; if (o.lady !== 0) import('./lady.js').then(m => gone ? null : m.lady(S, A)).then(f => { bye = f; if (gone) f?.(); }).catch(e => console.error(e)); return () => { gone = true; bye?.(); a?.(); b?.(); off5?.(); Y5 = null; }; };
  return { lay, step, ready, acts: { yard: { quiet: true, time: .9, says: [[0, 'gu_hinge', .6, .8], [.06, 'st_creak', .4, .9], [.98, 'st_wood', .6, .8, -1]], move(k, p) { const e = 1 - (1 - k) ** 3; p.yarddoor.rotation.y = Math.PI - (e + Math.sin(k * 11) * (1 - k) * .06) * 1.8; } }, open: { time: .8, says: [[0, 'di_doorbell', .5, 1.05], [.05, 'st_creak', .3, 1.2], [.95, 'st_wood', .5, .9, -1]], move(k, p) { const e = 1 - (1 - k) ** 3; p.door.rotation.y = -(e + Math.sin(k * 11) * (1 - k) * .1) * 1.75; p.doorbell.rotation.z = Math.sin(k * 26) * (1 - k) * .5; } } } };
}
