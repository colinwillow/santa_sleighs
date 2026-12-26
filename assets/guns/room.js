// The whole shop: what is built, what is shown when, what moves by itself.
import * as T from 'three';
import { bake } from '../diner/light.js';
import { see } from '../see.js';
import { shell as dark } from '../houses/shell.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { HX, HZ, FY, CEIL, Z, DOOR, GUNS5 } from './plan.js';
import { AMB, LIGHTS } from './light.js';
import { shell } from './shell.js';
import * as I from './things.js';
import { outside } from './front.js';
const y = FY, V = (a = 0, b = 0, c = 0) => new T.Vector3(a, b, c), HP = Math.PI / 2;
// a gun lies flat against the board, muzzle to the right; the crossbow stands on its end, wings spread
const UPRIGHT = (e => [e.x, e.y, e.z])(new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)), 'YXZ'));
// what belongs to the street; what one cannot see from the street through an open door
const OUTP = ['face', 'gable', 'yard', 'sign', 'deer', 'street', 'rear', 'shade'], DEEP = /^(leftwall|glow\d|cupboard|trout|tr_.*|litter|rightwall|fish71)$/;
export function room(P, o = {}) {
  // very small things have no outline of their own in here: nobody sees it
  const part = P.part.bind(P), b3 = V(); P.part = (n, q) => { const B = part(n, q); if (!B.few) { B.few = 1; const add = B.add; B.add = function (g, o = {}) { if (o.hull) { g.computeBoundingBox(); g.boundingBox.getSize(b3); if ([b3.x, b3.y, b3.z].sort((a, b) => a - b)[1] < .07) o = { ...o, hull: 0 }; } return add.call(this, g, o); }; } return B; };
  shell(P); I.counter(P); I.onTop(P); I.board(P); I.trophies(P); I.trout(P); I.walls(P); I.above(P); I.onFloor(P); I.display(P);
  // the contraptions on their hooks: the real ones, out of his own cupboard (assets/weapons)
  for (const [n, x, h, s] of GUNS5) P.put('gun_' + n, 'weapons/' + n, { at: [x, y + h, -HZ + .19], rot: n === 'crossbow' ? UPRIGHT : [0, HP, 0], s });
  const OUTS = outside(P, o); P.spot('inside', [DOOR.x - .1, y, 2.2], [0, Math.PI + .42, 0]); P.spot('door', [DOOR.x, 0, Z + 1.5], [0, Math.PI, 0]);
  // the lamps that also fall on people: six are all there are, so the street's and the room's take turns
  const LO = P.lights.splice(0); P.light([-1.0, y + 1.75, -1.2], 2.9, [1.10, .70, .30]); P.light([.6, y + 2.5, -1.9], 3.0, [.66, .80, .66]); P.light([-2.6, y + 1.7, -.3], 2.7, [1.05, .68, .28]); P.light([2.3, y + 2.0, -.6], 2.8, [.80, .60, .34]); P.light([DOOR.x - .2, y + 2.1, 2.4], 2.7, [.98, .56, .26]); P.light([-1.2, y + 1.8, 1.9], 2.9, [.86, .62, .32]); const LI = P.lights.slice(), KEEP = LI.map(l => ({ ...l })), lamps = inside => LI.forEach((l, i) => { Object.assign(l, inside ? KEEP[i] : LO[i] || { k: 0 }); l.follow = 1; l.k = inside || LO[i] ? 1 : 0; });
  let seen = '', shop = null, hide = null; const still = ['apron', 'overhead', 'front', 'door', 'display', ...OUTP], gone = new Set(), kids = GUNS5.map(g => 'gun_' + g[0]);
  const show = p => { if (!shop) return; const now = shop.inside ? 'in' : Math.abs(p.door.rotation.y) > .02 ? 'both' : 'out'; if (now === seen) return; seen = now; for (const n of P.list.keys()) { if (OUTP.includes(n)) p[n].visible = now !== 'in'; else if (still.includes(n) || P.list.get(n).parent) continue; else if (now === 'out' || (now === 'both' && DEEP.test(n)) || (n === 'pane' && now !== 'in')) { if (p[n].visible) { p[n].visible = false; gone.add(n); } } else if (gone.delete(n)) p[n].visible = true; } for (const k of kids) if (shop.kids[k]) shop.kids[k].root.visible = now !== 'out'; };
  const OUT = (X, Y, Zz) => X < -HX - .02 || X > HX + .02 || Zz > HZ + .02 || Zz < -HZ - .02 || Y > CEIL + .01;
  bake(P, (n, X, Y, Zz) => !OUTP.includes(n) && n !== 'display' && (n === 'apron' || n === 'overhead' || !OUT(X, Y, Zz)), { amb: AMB, lights: LIGHTS, floor: FY, low: .10 });
  const step = (dt, t, p) => { p.tube.rotation.x = Math.sin(t * .8) * .012; p.tube.position.y = y + 2.86; { const f = Math.sin(t * 23) > .985 && Math.sin(t * .9) > .3; if (shop?.inside && shop.lights[1]) shop.lights[1].k = f ? .55 : 1; } steam?.(t); ans?.step?.(dt); if (p.face.visible) OUTS.step(dt, t, p); show(p); };
  let steam = null, ans = null;
  const ready = A => {
    shop = A; const plane = (h, up, c) => { const m = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(up * HP), new T.MeshBasicMaterial({ color: new T.Color().setHex(c, T.LinearSRGBColorSpace) })); m.position.y = h; m.visible = false; m.userData.noShadow = m.userData.packed = 1; A.root.add(m); return m; }, under = plane(FY - .12, -1, 0x141d1a), over = plane(CEIL + .012, 1, 0x14170f); A.parts.apron.visible = A.parts.overhead.visible = false;
    // the coffee has been hot since four o'clock: two curls of steam
    { const g = new T.PlaneGeometry(.17, .34, 5, 9); g.translate(0, .17, 0); const u = { t: { value: 0 } }, m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: 'varying vec2 v; uniform float t; void main(){ v=uv; vec3 p=position; vec4 c=modelViewMatrix*vec4(0.,p.y,0.,1.); c.x+=p.x+sin(p.y*14.-t*1.6)*.022*uv.y*2.; gl_Position=projectionMatrix*c; }', fragmentShader: 'precision highp float; varying vec2 v; uniform float t; void main(){ float a=.5+.17*sin(v.y*9.-t*1.7), w=.10*(1.-v.y*.5); float k=step(abs(v.x-a),w)*step(.1,v.y); k+=step(abs(v.x-a+.27*sin(v.y*4.+t)),w*.55)*step(.3,v.y); if(k<.5||v.y>.97) discard; gl_FragColor=vec4(.86,.85,.72,.50*(1.-v.y)); }' })); m.position.set(0, .10, 0); m.userData.packed = m.userData.noShadow = 1; m.renderOrder = 6; A.parts.mug.add(m); steam = t => { u.t.value = t; }; }
    OUTS.ready(A); lamps(false);
    see(A, { door: ['face', 'sign'], high: CEIL - .05, in: [-HX, HX, -HZ, HZ + .1, FY - .1, CEIL], ceil: ['roof', 'overhead', 'tube'], walls: [{ parts: ['front', 'door', 'doorbell', 'pane', 'display'], n: [0, 1], d: HZ }, { parts: ['back', 'yarddoor', 'pegs', 'gnome*', 'seat', 'lid5', 'fish71', ...kids.map(k => A.kids[k].root)], n: [0, -1], d: HZ }, { parts: ['right', 'rightwall'], n: [1, 0], d: HX }, { parts: ['left', 'leftwall', 'trout'], n: [-1, 0], d: HX }],
      enter(here) { lamps(here); OUTS.snow(!here); A.lit?.(); A.inside = over.visible = under.visible = A.parts.apron.visible = A.parts.overhead.visible = here; const p = A.root.getWorldPosition(V()), e = new T.Euler().setFromQuaternion(A.root.getWorldQuaternion(new T.Quaternion()), 'YXZ'); if (here) CAM.small = { of: A, dist: 3.5, wide: 1, box: { x: p.x, z: p.z, yaw: e.y, through: true, hx: HX, hz: HZ, ceil: p.y + CEIL + .1 } }; else if (CAM.small?.of === A) CAM.small = null; if (here && !ans) { ans = {}; import('./touch.js').then(m => m.touch(A)).then(x => { ans = x || null; }); } (hide ||= dark(A, [16.4, 16, 16.4], [0, 7.94, 0]))(here); show(A.parts); } });
  };
  return { lay: OUTS.lay, step, ready, acts: { open: { time: .8, says: [[0, 'di_doorbell', .5, 1.05], [.05, 'st_creak', .3, 1.2], [.95, 'st_wood', .5, .9, -1]], move(k, p) { const e = 1 - (1 - k) ** 3; p.door.rotation.y = -(e + Math.sin(k * 11) * (1 - k) * .1) * 1.75; p.doorbell.rotation.z = Math.sin(k * 26) * (1 - k) * .5; } } } };
}
