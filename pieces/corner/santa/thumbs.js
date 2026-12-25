// The two thumbs, as in the game (06_audio_input.js): left stick moves, right stick turns the view, tap = jump, flick left = dodge that way, right swipe down = slide.
// Mouse: drag looks. Keys: WASD, Space, Shift, C. Everything ends in `I`, read once a frame.
const PAD = 65, FL = { at: .8, within: 160, let: 140 }, TURN = { dead: .22, curve: 1.6, rate: 2.8, pitch: 1.1 };
export function thumbs(el) {
  const I = { x: 0, y: 0, yaw: 0, pitch: 0, jump: false, roll: null, slide: false }, key = {}, mk = () => ({ id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, far: 0, hist: [], pend: null, turned: 0, tilted: 0, age: 0 }), L = mk(), R = mk(), M = { id: null, x: 0, y: 0 };
  const now = e => { const n = performance.now(), t = e.timeStamp; return t > n - 3000 && t <= n ? t : n; }, free = p => { p.id = null; p.x = p.y = 0; p.pend = null; };
  el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType === 'mouse') { Object.assign(M, { id: e.pointerId, x: e.clientX, y: e.clientY }); return; }
    if (e.isPrimary) for (const q of [L, R]) if (q.id !== null && q.id !== e.pointerId) free(q); let p = e.clientX < innerWidth / 2 ? L : R; if (p.id !== null) p = p === L ? R : L; if (p.id !== null) return;
    const t = now(e); Object.assign(p, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, t0: t, far: 0, pend: null, hist: [{ x: 0, y: 0, t }], turned: 0, tilted: 0, age: 0 }); });
  addEventListener('pointermove', e => { if (e.pointerId === M.id) { const k = 2.6 / Math.min(innerWidth, innerHeight); I.yaw += (M.x - e.clientX) * k; I.pitch += (e.clientY - M.y) * k * .7; M.x = e.clientX; M.y = e.clientY; return; }
    for (const p of [L, R]) { if (p.id !== e.pointerId) continue; let x = (e.clientX - p.ox) / PAD, y = (e.clientY - p.oy) / PAD; const l = Math.hypot(x, y); if (l > 1) { p.ox += x / l * (l - 1) * PAD; p.oy += y / l * (l - 1) * PAD; x /= l; y /= l; }
      p.x = x; p.y = y; p.far = Math.max(p.far, Math.hypot(x, y)); const mid = (e.getCoalescedEvents ? e.getCoalescedEvents() : []).slice(0, -1).map(c => { const a = (c.clientX - p.ox) / PAD, b = (c.clientY - p.oy) / PAD, q = Math.max(1, Math.hypot(a, b)); return { x: a / q, y: b / q, t: now(c) }; });
      for (const h of [...mid, { x, y, t: now(e) }]) { p.hist.push(h); while (p.hist.length > 1 && h.t - p.hist[0].t > FL.within) p.hist.shift(); const a = h.x - p.hist[0].x, b = h.y - p.hist[0].y; if (Math.hypot(a, b) > FL.at) { p.pend = { x: a, y: b, t: h.t }; p.hist = [h]; } } } });
  const up = e => { if (e.pointerId === M.id) { M.id = null; return; } for (const p of [L, R]) { if (p.id !== e.pointerId) continue; if (e.type === 'pointercancel') { free(p); continue; } const t = now(e), f = p.pend && t - p.pend.t < FL.let ? p.pend : null;
      if (f && p === L) { const l = Math.hypot(f.x, f.y); I.roll = { x: f.x / l, y: f.y / l, t }; } else if (f && p === R) { I.yaw -= p.turned; I.pitch -= p.tilted; if (f.y > Math.abs(f.x)) I.slide = true; } else if (t - p.t0 < 220 && p.far < .35) I.jump = true; free(p); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const drop = () => { for (const k in key) key[k] = 0; free(L); free(R); M.id = null; }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  addEventListener('keydown', e => { key[e.code] = 1; if (e.repeat) return; if (e.code === 'Space') { I.jump = true; e.preventDefault(); } if (/^(Shift|KeyQ)/.test(e.code)) I.roll = { x: 0, y: 0, t: performance.now() }; if (e.code === 'KeyC') I.slide = true; }); addEventListener('keyup', e => key[e.code] = 0); document.addEventListener('gesturestart', e => e.preventDefault()); el.addEventListener('contextmenu', e => e.preventDefault());
  // what the sticks ask for this frame: x right, y back; the view turns by I.yaw / I.pitch (taken by the camera)
  I.read = dt => { const K = (a, b) => key[a] || key[b] ? 1 : 0; let x = L.x + K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), y = L.y + K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp'); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } else if (l > .02 && l < .2) { x *= .2 / l; y *= .2 / l; } else if (l <= .02) x = y = 0; I.x = x; I.y = y; I.raw = Math.hypot(x, y);
    const c = v => { const a = Math.abs(v); return a > TURN.dead ? Math.sign(v) * ((a - TURN.dead) / (1 - TURN.dead)) ** TURN.curve : 0; }; if (R.id !== null) { R.age += dt; const a = -c(R.x) * TURN.rate * dt, b = c(R.y) * Math.max(0, 1 - Math.abs(R.x)) * TURN.pitch * dt; I.yaw += a; I.pitch += b; if (R.age < .3) { R.turned += a; R.tilted += b; } else R.turned = R.tilted = 0; } };
  // the right thumb itself, for the sleigh (assets/cars/fly)
  I.R = R; return I;
}
