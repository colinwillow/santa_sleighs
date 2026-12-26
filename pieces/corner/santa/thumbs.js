// The two thumbs, as in Cyanide (06_audio_input.js, same numbers), rules in docs/PLAY.md. Left stick: walk, tap = jump, flick = dodge that way.
// Right stick: left / right turns the camera; up / down never tilts it. A tap = jump. A quick swipe gives back what it turned the camera by.
//   I.up    seconds it has been held up, 0 = not. From HOLD.wait on it is a hold and stays one until the thumb lifts, also while it turns the camera
//   I.upEnd set for the one frame in which it is let go: seconds held (a swipe: less than HOLD.wait)
//   I.down  seconds it has been held down, 0 = not (a hold in the same way)       I.downEnd  for one frame, only after a hold; a swipe down sets I.slide
// Read them after I.read(dt) in the same frame. A touch the phone takes away: I.up falls to 0 without I.upEnd.
// Mouse: drag turns. Keys: WASD, Space, Shift, C = slide, F = up, V = down, J / L = turn. Controller: pad.js. Everything ends in `I`, read once a frame.
//   I.offY where the right thumb was when it lifted, up is less than 0 (snowballs: rolled down, flicked up and off = the heave)
//   I.rest seconds since this thumb went down, while it rests in the middle, else 0 (in the air: the sack, fight.js)
//   I.sprint true while the right thumb has rested in the middle from the start (REST.dead, REST.wait); once it is, a push to the side only turns the camera. Up or down past HOLD.at ends it
// Shift: short = dodge, held = sprint.
import { pad } from './pad.js';
export const /* while a string of blows runs (I.chain, set by fight.js) a flick of the right thumb any way = I.flick { x, y }, y towards him; straight up within `straight` radians stays the plain swipe up. The camera gets back what the flick turned it by */ CHAIN = { straight: .52 }, HOLD = { at: .6, back: .1, wait: .17 }, REST = { dead: .2, wait: .25 };
const PAD = 65, FL = { at: .8, within: 160, let: 140 }, TURN = { dead: .22, curve: 1.6, rate: 2.8 };
export function thumbs(el) {
  const I = { x: 0, y: 0, sprint: false, yaw: 0, pitch: 0, jump: false, roll: null, slide: false, up: 0, upEnd: 0, down: 0, downEnd: 0, flick: null, chain: false }, key = {}, kh = { up: 0, down: 0 }, mk = () => ({ id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, far: 0, hist: [], pend: null, turned: 0, age: 0, up: 0, down: 0 }), L = mk(), R = mk(), M = { id: null, x: 0, y: 0 };
  const now = e => { const n = performance.now(), t = e.timeStamp; return t > n - 3000 && t <= n ? t : n; }, free = p => { p.id = null; p.x = p.y = p.up = p.down = 0; p.pend = null; }; let upQ = 0, downQ = 0;
  el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType === 'mouse') { Object.assign(M, { id: e.pointerId, x: e.clientX, y: e.clientY }); return; }
    if (e.isPrimary) for (const q of [L, R]) if (q.id !== null && q.id !== e.pointerId) free(q); let p = e.clientX < innerWidth / 2 ? L : R; if (p.id !== null) p = p === L ? R : L; if (p.id !== null) return;
    const t = now(e); Object.assign(p, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, t0: t, far: 0, pend: null, hist: [{ x: 0, y: 0, t }], turned: 0, age: 0, up: 0, down: 0, out: 0, rest: false }); });
  addEventListener('pointermove', e => { if (e.pointerId === M.id) { const k = 2.6 / Math.min(innerWidth, innerHeight); I.yaw += (M.x - e.clientX) * k; M.x = e.clientX; M.y = e.clientY; return; }
    for (const p of [L, R]) { if (p.id !== e.pointerId) continue; let x = (e.clientX - p.ox) / PAD, y = (e.clientY - p.oy) / PAD; const l = Math.hypot(x, y); if (l > 1) { p.ox += x / l * (l - 1) * PAD; p.oy += y / l * (l - 1) * PAD; x /= l; y /= l; }
      p.x = x; p.y = y; if (Math.abs(y) < HOLD.at - HOLD.back) p.out = 0; else if (!p.out && Math.abs(y) > HOLD.at) p.out = now(e); p.far = Math.max(p.far, Math.hypot(x, y)); const mid = (e.getCoalescedEvents ? e.getCoalescedEvents() : []).slice(0, -1).map(c => { const a = (c.clientX - p.ox) / PAD, b = (c.clientY - p.oy) / PAD, q = Math.max(1, Math.hypot(a, b)); return { x: a / q, y: b / q, t: now(c) }; });
      for (const h of [...mid, { x, y, t: now(e) }]) { p.hist.push(h); while (p.hist.length > 1 && h.t - p.hist[0].t > FL.within) p.hist.shift(); const a = h.x - p.hist[0].x, b = h.y - p.hist[0].y; if (Math.hypot(a, b) > FL.at) { p.pend = { x: a, y: b, t: h.t }; p.hist = [h]; } } } });
  const up = e => { if (e.pointerId === M.id) { M.id = null; return; } for (const p of [L, R]) { if (p.id !== e.pointerId) continue; if (e.type === 'pointercancel') { free(p); continue; } const t = now(e), f = p.pend && t - p.pend.t < FL.let ? p.pend : null;
      // by the touch's own clock, so that a frame that hangs never makes a hold out of a swipe
      const swipe = f && t - p.out < HOLD.wait * 1000 && Math.max(p.up, p.down) < .4;
      if (p === R && !swipe && p.up > HOLD.wait) upQ = p.up; else if (p === R && !swipe && p.down > HOLD.wait) downQ = p.down;
      else if (f && p === L) { const l = Math.hypot(f.x, f.y); I.roll = { x: f.x / l, y: f.y / l, t }; } else if (f && p === R && I.chain && Math.abs(Math.atan2(f.x, -f.y)) > CHAIN.straight) { I.yaw -= p.turned; const l = Math.hypot(f.x, f.y); I.flick = { x: f.x / l, y: f.y / l }; } else if (f && p === R) { if (Math.abs(f.y) > Math.abs(f.x)) { I.yaw -= p.turned; if (f.y > 0) I.slide = true; else upQ = Math.max(.01, Math.min(p.up, HOLD.wait)); } } else if (p === R && p.up > 0 && !p.gone && Math.abs(p.y) > Math.abs(p.x)) upQ = p.up; else if (t - p.t0 < 220 && p.far < .35) I.jump = true; if (p === R) I.offY = p.y; free(p); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  let shift = 0; const dodge = () => I.roll = { x: 0, y: 0, t: performance.now() };
  const drop = () => { for (const k in key) key[k] = 0; kh.up = kh.down = 0; free(L); free(R); M.id = null; }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  addEventListener('keydown', e => { key[e.code] = 1; if (e.repeat) return; if (e.code === 'Space') { I.jump = true; e.preventDefault(); } if (/^Shift/.test(e.code)) shift = performance.now(); if (e.code === 'KeyQ') dodge(); if (e.code === 'KeyC') I.slide = true; }); addEventListener('keyup', e => { key[e.code] = 0; if (/^Shift/.test(e.code) && performance.now() - shift < REST.wait * 1000) dodge(); }); document.addEventListener('gesturestart', e => e.preventDefault()); el.addEventListener('contextmenu', e => e.preventDefault());
  // what the sticks ask for this frame: x right, y back; the view turns by I.yaw (taken by the camera; I.pitch is there for scenes, no thumb touches it)
  I.read = dt => { const K = (a, b) => key[a] || key[b] ? 1 : 0; let x = L.x + K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), y = L.y + K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } else if (l > .02 && l < .2) { x *= .2 / l; y *= .2 / l; } else if (l <= .02) x = y = 0; I.x = x; I.y = y; I.raw = Math.hypot(x, y);
    const c = v => { const a = Math.abs(v); return a > TURN.dead ? Math.sign(v) * ((a - TURN.dead) / (1 - TURN.dead)) ** TURN.curve : 0; }; if (R.id !== null) { R.age += dt; const a = -c(R.x) * TURN.rate * dt; I.yaw += a; if (R.age < .3) R.turned += a; else R.turned = 0; } I.yaw += (K('KeyJ') - K('KeyL')) * TURN.rate * dt;
    // up and down: held once it is out past HOLD.at for HOLD.wait, and then until the thumb lifts
    const u = -R.y, on = (p, v) => p > HOLD.wait || v > HOLD.at - (p ? HOLD.back : 0); // a swipe that comes back by itself has struck as well: nobody has to lift for it
    if (R.id !== null) { if (R.up > 0 && R.up < HOLD.wait && u < HOLD.at - HOLD.back && u > -HOLD.at) { upQ = R.up; R.gone = true; R.pend = null; R.hist = [{ x: R.x, y: R.y, t: performance.now() }]; } else if (R.up) R.gone = false; R.up = !R.down && on(R.up, u) ? R.up + dt : 0; R.down = !R.up && on(R.down, R.down ? -u : -u > Math.abs(R.x) ? -u : 0) ? R.down + dt : 0; }
    if (R.id !== null) { if (R.up || R.down || Math.abs(R.y) > HOLD.at) R.rest = false; else if (R.far < REST.dead && !R.pend && R.age > REST.wait) R.rest = true; } I.rest = R.id !== null && R.rest ? R.age : 0; I.sprint = (R.id !== null && R.rest) || (!!(key.ShiftLeft || key.ShiftRight) && performance.now() - shift > REST.wait * 1000);
    for (const [k, q] of [['KeyF', 'up'], ['KeyV', 'down']]) { if (key[k]) kh[q] += dt; else if (kh[q]) { if (q === 'up') upQ = kh.up; else if (kh.down > HOLD.wait) downQ = kh.down; kh[q] = 0; } }
    I.up = R.up || kh.up; I.down = I.up ? 0 : R.down || kh.down; I.upEnd = upQ; I.downEnd = downQ; upQ = downQ = 0; };
  // the thumbs themselves: right for the sleigh (assets/cars/fly), both for assets/sticks.js
  I.L = L; I.R = R; const read = I.read, gp = pad(I); I.read = dt => { read(dt); gp.read(dt); }; return I;
}
