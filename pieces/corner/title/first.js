// THE LOADING PICTURE OF A PLACE IS ITS FIRST SHOT (Colin's wish, Dec 26; docs/areas/waiting.md). The picture (wait.js) was taken by exactly this eye, of exactly this moment, so when the place has loaded it melts into the living scene and nothing shifts. There he rests, small things go on; a tap, and the camera glides down behind Santa. A pushed stick counts at once, a second tap is there already. No words.
//   which(q) -> 'diner', 'diner_town' or null, asked before anything loads (wait.js shows that picture). ?tap=0: no waiting, he starts behind Santa
//   const F = await first(id, S, H, cam); await F.ready() = everything stands as in the picture, time stands still; F.live() = time goes on; F.on = he has not tapped yet. window.FIRST = the same
import * as T from 'three';
import { PICS, SIZE, frame } from './wait.js';
import { NEAR } from '../santa/clear.js';
export const GO = { hold: .06, glide: 2.0 };
// p, l, fov: the eye of the picture, over its whole width. him: where he stands (x, z), to: what he looks at. off: where the same place lies in the town, arm: he has something in his fist there
const DINER = { p: [3.9, 1.9, -12.7], l: [-7, 3.35, -9.3], fov: 54, him: [-3.5, -8.95], to: [-5.6, -9.5], off: [0, 0, 0] };
// in the town he has the cane in his hand and the road is another one: a picture of its own
export const SHOTS = { diner: DINER, diner_town: { ...DINER, arm: 1, off: [0, 0, -26] } };
export function which(q) { if (q.has('shot') || q.get('tap') === '0') return null; if (q.has('fight') && q.get('layout') === 'diner_lot') return 'diner'; if (q.get('town') === '1' && q.get('at') === 'diner') return 'diner_town'; return null; }
const sleep = ms => new Promise(k => setTimeout(k, ms)), ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, V = a => new T.Vector3(...a);
export function first(id, S, H, cam) {
  const D = SHOTS[id], P = H.P, C = H.C, I = H.I, off = V(D.off), eye = V(D.p).add(off), look = V(D.l).add(off), Q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye, look, new T.Vector3(0, 1, 0))), M = new T.Matrix4(), pic = new T.PerspectiveCamera(D.fov, SIZE[0] / SIZE[1], .08, 400), q = new T.Quaternion(), p = new T.Vector3();
  // from this eye nothing is in the way: no holes of dots in the snow before the lens
  NEAR.off = true;
  // still: nothing moves yet (loading); rest: the living shot; glide; then nothing of this is left
  let mode = 'still', t = 0, gulp = false, up = true, skip = false; const dn = new Map(), css = document.createElement('style'); css.textContent = 'body.rest .gl,body.rest .pl,body.rest #fps,body.rest #pad,body.rest #mn-b{visibility:hidden!important}'; document.head.append(css); document.body.classList.add('rest');
  // the same window on the same picture as wait.js, as a lens
  const lens = () => { const w = innerWidth, h = innerHeight, f = window.HOLD ? { s: w / SIZE[0], left: 0, top: 0 } : frame(PICS[id], w, h); pic.setViewOffset(SIZE[0] * f.s, SIZE[1] * f.s, -f.left, -f.top, w, h); return pic.projectionMatrix; };
  const show = m => { cam.projectionMatrix.copy(m); cam.projectionMatrixInverse.copy(m).invert(); };
  const place = C.place, veil = C.veil, inside = C.inside, read = I.read;
  C.place = (P, dt) => { if (mode === 'off') return place(P, dt); if (mode === 'glide') { C.lens(innerWidth, innerHeight); place(P, dt); t += dt; const u = skip ? 1 : Math.min(1, Math.max(0, t - GO.hold) / GO.glide), k = ease(u); if (u >= 1) { mode = 'off'; css.remove(); return; }
    p.copy(cam.position); q.copy(cam.quaternion); M.copy(cam.projectionMatrix); cam.position.lerpVectors(eye, p, k); cam.quaternion.slerpQuaternions(Q, q, k); const a = lens().elements, b = M.elements; for (let i = 0; i < 16; i++) M.elements[i] = a[i] + (b[i] - a[i]) * k; show(M); cam.updateMatrixWorld(); return; }
    cam.position.copy(eye); cam.quaternion.copy(Q); show(lens()); cam.updateMatrixWorld(); };
  if (inside) C.inside = p => mode === 'off' ? inside(p) : false; if (veil) C.veil = (p, dt) => mode === 'off' ? veil(p, dt) : 0;
  function go() { if (mode !== 'rest') return; mode = 'glide'; NEAR.off = false; t = 0; gulp = true; up = skip = false; document.body.classList.remove('rest'); }
  addEventListener('pointerdown', e => { if (!e.target?.closest?.('canvas')) return; if (mode === 'rest') go(); else if (mode === 'glide') dn.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]); });
  addEventListener('pointerup', e => { up = true; const d = dn.get(e.pointerId); dn.delete(e.pointerId); if (d && mode === 'glide' && e.timeStamp - d[2] < 350 && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 14) skip = gulp = true; });
  addEventListener('pointercancel', () => { up = true; }); addEventListener('keyup', () => { up = true; });
  addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; if (mode === 'rest') go(); else if (mode === 'glide' && /^(Space|Enter)$/.test(e.code)) skip = true; });
  // the tap that starts is not a jump, nor is the second one
  I.read = dt => { read(dt); if (mode === 'off' && !gulp) return; if (mode === 'still' || mode === 'rest') { const b = navigator.getGamepads && [...navigator.getGamepads()].some(g => g?.buttons.some(b => b.pressed)); I.x = I.y = I.yaw = I.pitch = I.up = I.down = I.upEnd = I.downEnd = 0; I.raw = 0; I.jump = I.slide = I.held = false; I.roll = null; if (b) go(); return; } I.jump = false; if (up && mode === 'off') gulp = false; };
  const put = () => { const [x, z] = D.him, [a, b] = D.to; P.pos.set(x + off.x, 0, z + off.z); P.pos.y = P.y = S.ground(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); P.yaw = Math.atan2(a - x, b - z); C.face(P.yaw - Math.PI); C.snap(P); };
  put();
  const F = window.FIRST = { id, get mode() { return mode; }, get on() { return mode === 'still' || mode === 'rest'; }, get still() { return mode === 'still'; }, get done() { return mode === 'off'; }, go, /* HOLD: the tool that takes the picture (tools/load_pics.mjs) */ live() { if (mode === 'still' && !window.HOLD) mode = 'rest'; },
    // who belongs in the picture is waited for with time standing still, then everybody gets the same second of time as when it was taken
    async ready() { const { step } = window.CORNER; put(); let A = null; for (let i = 0; i < 160 && !(A?.she && (!D.arm || window.ARM)); i++) { A = [...window.PLACE.V.values()].map(w => w.A).find(A => A?.item?.id === 'diner_whole'); step(0, true); await sleep(50); }
      /* what he holds comes a moment later than the rest */ await Promise.race([Promise.all([window.GEAR, window.BOTTLE]).catch(() => {}), sleep(5000)]);
      if (A) { /* the real room behind the windows, not the painted guests */ A.act('inside', 1); } if (A?.she) { const p = A.she.p; p.go('smoke'); p.A.smoke.time = 1.2; } for (let i = 0; i < 20; i++) { step(.05, true); if (i % 5 === 4) await sleep(0); } put(); step(0); F.house = A; } };
  return F;
}
