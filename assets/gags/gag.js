// WHAT ALL GAGS SHARE: one clock, fixed cameras, sounds and lines at their second, no thumbs while it plays, a finger held for a second skips it (assets/scene.js), and afterwards everything is as it was before.
//   const g = gag(S, H, cam, G, {
//     id, end,                       its name, its last second
//     beats: [{ from, up, wide, ... }],   one line a picture. up, wide: the camera on a phone held upright and sideways: eye, look, w, h = half of what must be seen at 1 m; to: { eye, look } = where the camera has got to when the next picture comes (sm: 1 = it eases; by: .5 = it is there at half time and rests)
//     at: [x, z], nick: [x, z, yaw]  where the place's zero is in the world, where Nick is meanwhile (in the place)
//     sounds: [[second, thing, name, loud, rate]],  lines: [[second, () => ...]],
//     dim: 0..1, dark: k => {}       how bright the room's own lamps are meanwhile, and who is told
//     begin(), pose(t, n, k, dt), after(dt), over() })     the figures: before anybody moves; n = which picture, k = 0..1 through it; after his own pose; when it is over
//   g.step(dt) after H.step.   g.go(), g.skip().   g.hold = n keeps one picture (its middle), 0 = plays
import { film } from '../scene.js';
import { say } from '../sound.js';
import { NEAR } from '../../pieces/corner/santa/clear.js';
import * as T from 'three';
export const WAIT = 1.2;
export function gag(S, H, cam, G, o) {
  const { P, I, C: F } = H, [ox, oz] = o.at, Q = new URLSearchParams(location.search), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), w3 = (p, v) => v.set(p[0] + ox, p[1], p[2] + oz), sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  let mode = 'wait', t = 0, free = 0, hold = +(Q.get('beat') || 0), sent = 0, begun = false, before = null; const which = () => { if (hold) return hold - 1; let i = o.beats.length - 1; while (i && t < o.beats[i].from) i--; return i; }, through = i => { const e = o.beats[i + 1]?.from ?? o.end; return Math.min(1, Math.max(0, (t - o.beats[i].from) / (e - o.beats[i].from))); };
  const list = [...(o.sounds || []).map(([s, g, n, v, r]) => [s, () => say(typeof g === 'function' ? g() : g, n, v, r)]), ...(o.lines || [])].sort((x, y) => x[0] - y[0]);
  // the picture
  const place0 = F.place, base = new T.Matrix4(); let own = false; F.place = (p1, dt) => { if (own) { cam.projectionMatrix.copy(base); cam.projectionMatrixInverse.copy(base).invert(); own = false; } place0(p1, dt); if (mode !== 'play') return; NEAR.film = true; const as = innerWidth / innerHeight, i = which(), s = o.beats[i][as < 1 ? 'up' : 'wide'], g = Math.min(1, through(i) / (s.by || 1)), k = s.sm ? sm(g) : g; w3(s.eye, a); w3(s.look, b); if (s.to) { if (s.to.eye) a.lerp(w3(s.to.eye, d), k); if (s.to.look) b.lerp(w3(s.to.look, d), k); } cam.position.copy(a); cam.up.set(0, 1, 0); cam.lookAt(b); base.copy(cam.projectionMatrix); own = true; const h = Math.max(s.h, s.w / as), E = cam.projectionMatrix.elements; E[5] = 1 / h; E[0] = 1 / (h * as); E[8] = E[9] = 0; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); window.GARAGE?.see?.(); };
  // whatever else lives in the place keeps still (feed.js asks the toy swallower)
  { const CH = G?.CH, was = CH && Object.getOwnPropertyDescriptor(CH, 'busy'); if (was?.get) Object.defineProperty(CH, 'busy', { configurable: true, enumerable: true, get: () => mode === 'play' || mode === 'wait' && free > 0 || was.get.call(CH) }); }
  if (!document.getElementById('gag-css')) { const c = document.createElement('style'); c.id = 'gag-css'; c.textContent = 'body[data-gag] :is(.gl,.wring,#mn-b,#fps){opacity:0!important;visibility:hidden!important;pointer-events:none!important}'; document.head.append(c); }
  const hand0 = H.hand; H.hand = () => mode === 'play' || !!hand0?.(); const read = I.read; I.read = dt => { read(dt); if (mode !== 'play') return; I.jump = I.slide = I.sprint = false; I.roll = I.flick = null; I.up = I.upEnd = I.down = I.downEnd = 0; I.yaw = I.x = I.y = 0; };
  const nick = () => { P.pos.set(o.nick[0] + ox, .035, o.nick[1] + oz); P.y = .035; P.vel.set(0, 0, 0); P.yaw = o.nick[2]; }, still = () => { const l = H.F?.hat?.life; if (l && l.mode !== 'head' && l.mode !== 'hand') l.sit(); };
  function go() { if (mode === 'play') return; const SK = window.SACK, VO = window.VOICE; before = { pos: P.pos.clone(), y: P.y, yaw: P.yaw, calm: S.calm, film: NEAR.film, hush: VO?.hush ?? null, bag: !!SK && /back|drag/.test(SK.state) }; if (before.bag) SK.drop(); SK?.show(false); if (VO) { VO.hush = ['start', 'idle', 'hello']; VO.place(o.id, 1); } mode = 'play'; t = 0; sent = 0; document.body.dataset.gag = o.id; o.dark?.(o.dim ?? 1); nick(); o.begin?.(); }
  function skip() { if (mode !== 'play') return; mode = 'done'; delete document.body.dataset.gag; o.dark?.(1); if (window.VOICE) window.VOICE.hush = before.hush; S.calm = before.calm; NEAR.film = before.film; P.pos.copy(before.pos); P.y = before.y; P.yaw = before.yaw; P.vel.set(0, 0, 0); o.over?.(); F.face(0); F.snap?.(P); window.SACK?.show(true); if (before.bag) window.SACK.hold(); after = .4; }
  const FI = film({ on: () => mode === 'play', skip }); let after = 0;
  const hstep = H.step; H.step = (dt, ...x) => { const d1 = Math.min(dt, .05); FI.step(); if (mode === 'wait') { const ok = (o.ready ? o.ready() : true) && !H.TH?.busy && !window.SACK?.two && P.grounded && /^(down|pocket|cargo|drag|back|undefined)$/.test(window.SACK?.state); free = ok ? free + dt : 0; if (free > WAIT) go(); }
    if (mode === 'play') { S.calm = true; if (hold) { const e = o.beats[hold]?.from ?? o.end; t = Math.min(o.beats[hold - 1].from + (e - o.beats[hold - 1].from) * .6, t + d1); if (t < o.beats[hold - 1].from) t = o.beats[hold - 1].from; } else if (!FI.wait || begun) { begun = true; t += d1; while (sent < list.length && t >= list[sent][0]) list[sent++][1](); } if (t >= o.end) skip(); else { nick(); const i = which(); o.pose(t, i + 1, through(i), d1); } }
    hstep(dt, ...x); if (mode === 'play' && t < .4 || (after -= dt) > 0) still(); };
  return { go, skip, start() { begun = true; }, step(dt) { if (mode === 'play') o.after?.(t, which() + 1, dt); }, get mode() { return mode; }, get t() { return t; }, set t(x) { t = x; }, get n() { return which() + 1; }, get hold() { return hold; }, set hold(x) { hold = x; if (x) t = o.beats[x - 1].from; } };
}
