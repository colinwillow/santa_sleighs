// THE CONTROLLER (Colin, Dec 25: the game may go on Steam). Xbox / PlayStation / Switch pads by the browser's standard layout; buttons as in Cyanide (06_audio_input.js GPMAP), but it all ends in the thumbs' own `I`, so every move works the same.
//   A jump (twice: flip)   X blow, quickly again and again = the string   RT held = shoot / wind up the big move, let go = do it   LT quick = slide, in the air the slam; held = crouch and charge, in the air the sack
//   LB held = draw a throw back, right stick up / down = nearer / further, let go = throw; quick = a short throw   B quick = weapon away / out, held = the wheel (assets/weapons/wheel.js), it stays open: right stick turns it, bumpers or d-pad left / right one groove, A or B = that one   Y held = use what is there (doors, the van)
//   RB = a swig of milk   R3 = the bag's button: it lies somewhere = find it, else put it down / take it
//   L3 quick = dodge the way the stick points, held = sprint   d-pad left = the same for his left hand, down = the other kind to throw, held = the wheel for it   START = pause, there START or B = go on, A = the button that is chosen
//   Driving: RT gas, LT brake and back, left stick steers, Y held = get out
// Buttons on the screen are pressed as a thumb would press them (`tap`), so nothing has two ways of working. const P = pad(I); P.read(dt) after I.read's own work. window.PAD = { on, id }. Not there or lost: everything it held is let go, nothing is done.
let PULL = { floor: 34, tap: .2, drag: 14, range: .55, least: 90 }; // the real one as soon as a pad is there
export const GP = { dead: .16, look: .14, curve: 1.6, rate: 3, trig: .35, off: .22, wait: .17, l3: .22, pull: .9, first: .55, reach: .9 };
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function pad(I) {
  if (!navigator.getGamepads) return { read() {} };
  let id = null, was = [], up = 0, down = 0, l3 = 0, pull = 0, off = 0, fresh = true, since = 0; const down4 = {}, S = window.PAD = { on: false, id: '' };
  const find = () => { let list = []; try { list = [...navigator.getGamepads()].filter(g => g && g.connected && g.buttons.length > 9); } catch (e) {} return list.find(g => g.id === id) || list[0] || null; };
  const el = n => { const e = document.querySelector(`.gl[aria-label="${n}"]`); return e && !e.classList.contains('off') ? e : null; }, mid = e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; };
  const send = (e, type, x, y, n) => e.dispatchEvent(new PointerEvent(type, { pointerId: 900 + n, pointerType: 'touch', isPrimary: false, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  // a button on the screen held down by a button of the pad
  const press = (n, name) => { const e = el(name); if (!e || down4[n]) return; const [x, y] = mid(e); down4[n] = { e, x, y, t: 0 }; send(e, 'pointerdown', x, y, n); }, move = (n, dx, dy) => { const q = down4[n]; if (q) send(q.e, 'pointermove', q.x + dx, q.y + dy, n); };
  const lift = (n, how = 'pointerup') => { const q = down4[n]; if (!q) return; delete down4[n]; send(q.e, how, q.px ?? q.x, q.py ?? q.y, n); };
  const drop = () => { for (const n of Object.keys(down4)) lift(+n, 'pointercancel'); up = down = l3 = pull = 0; was = []; fresh = true; S.on = false; };
  addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  // the menu stands the game still, so nobody calls read: until it is closed again it looks for itself
  const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true })),
    // the pause menu: d-pad or left stick from button to button, A = that one (none chosen: go on), B = back, START = go on
    pause = async () => { esc(); const { MENU } = await import('../menu.js'); let old = null, next = 0; const look = () => { if (!MENU.open) { drop(); return; } requestAnimationFrame(look); const g = find(); if (!g) return; const now = g.buttons.map(b => b.pressed), hit = i => old && now[i] && !old[i], [x = 0, y = 0] = g.axes, t = performance.now(), dx = now[B.RIGHT] || x > .6 ? 1 : now[B.LEFT] || x < -.6 ? -1 : 0, dy = dx ? 0 : now[B.DOWN] || y > .6 ? 1 : now[B.UP] || y < -.6 ? -1 : 0; if (!dx && !dy) next = 0; else if (t > next) { MENU.move(dx, dy); next = t + (next ? 140 : 340); } if (hit(B.START)) MENU.shut(); else if (hit(B.A)) MENU.press(); else if (hit(B.B)) esc(); old = now; }; look(); };
  return { read(dt) {
    const g = find(); if (!g) { if (S.on) drop(); id = null; return; } if (g.id !== id) { if (S.on) drop(); id = g.id; import('../../../assets/weapons/milk.js').then(m => { PULL = m.PULL || PULL; }).catch(() => {}); } S.on = true; S.id = id;
    const v = g.buttons.map((b, i) => typeof b === 'object' ? (i === B.LT || i === B.RT ? Math.max(b.value, b.pressed && !b.value ? 1 : 0) : +b.pressed) : b), on = v.map((x, i) => x > (was[i] ? GP.off : GP.trig)), hit = i => on[i] && !was[i], end = i => !on[i] && was[i];
    if (fresh) { fresh = false; was = on; return; } // what is down when it appears is no press
    const [lx = 0, ly = 0, rx = 0, ry = 0] = g.axes, l = Math.hypot(lx, ly), k = l > GP.dead ? Math.min(1, (l - GP.dead) / (.95 - GP.dead)) / l : 0, x = lx * k, y = ly * k; if (k && Math.hypot(x, y) > I.raw) { I.x = x; I.y = y; I.raw = Math.hypot(x, y); }
    const car = !!window.DRIVE?.riding?.(), c = a => { const m = Math.abs(a); return m > GP.look ? Math.sign(a) * ((m - GP.look) / (1 - GP.look)) ** GP.curve : 0; };
    if (hit(B.START)) { pause(); return; }
    // the wheel stays open by itself, the stick turns it by the clock on the wall (the game stands still)
    const WH = window.WHEEL; if (WH?.on) { WH.stick = c(rx); if (hit(B.RIGHT) || hit(B.RB)) WH.step(1); if (hit(B.LEFT) || hit(B.LB)) WH.step(-1); if (hit(B.A) || hit(B.B)) WH.release(); for (const n of [B.B, B.LEFT, B.LB, B.Y]) if (end(n)) lift(n); since = up = down = l3 = 0; was = on; return; }
    if (hit(B.Y)) press(B.Y, 'use'); if (end(B.Y)) lift(B.Y);
    if (car) { if (on[B.RT] || on[B.LT]) { I.y = v[B.LT] - v[B.RT]; I.raw = Math.max(I.raw, Math.abs(I.y)); } I.yaw -= c(rx) * GP.rate * dt; up = down = 0; was = on; return; }
    if (hit(B.A)) I.jump = true;
    // X = a swipe up; the left stick already steers a string
    if (hit(B.X)) I.upEnd = Math.max(I.upEnd, .02);
    // RT is a hold from the first moment: a gun fires at once
    if (on[B.RT]) { up = up ? up + dt : GP.wait + .01; I.up = Math.max(I.up, up); I.down = 0; } else if (up) { I.upEnd = Math.max(I.upEnd, up); up = 0; }
    if (on[B.LT] && !up) { down += dt; if (down > GP.wait) I.down = Math.max(I.down, down); } else if (down) { if (down > GP.wait) I.downEnd = down; else I.slide = true; down = 0; }
    if (on[B.L3]) { l3 += dt; if (l3 > GP.l3) I.sprint = true; } else if (l3) { if (l3 <= GP.l3) I.roll = k ? { x: lx / l, y: ly / l, t: performance.now() } : { x: 0, y: 0, t: performance.now() }; l3 = 0; }
    if (hit(B.LB)) { press(B.LB, 'throw'); pull = 0; } const q = down4[B.LB];
    if (q) { q.t += dt; if (end(B.LB)) lift(B.LB); else if (q.t > PULL.tap) { const most = Math.max(PULL.least, Math.min(PULL.range * Math.min(innerWidth, innerHeight), innerHeight - q.y - PULL.floor)); if (Math.abs(ry) > .3) pull = clamp(Math.max(pull, .15) + c(ry) * GP.reach * dt, .12, 1); else if (q.t < PULL.tap + GP.pull) pull = Math.max(pull, GP.first * (q.t - PULL.tap) / GP.pull); move(B.LB, 0, Math.max(PULL.drag + 2, pull * most)); } }
    for (const [n, name] of [[B.B, 'weapon'], [B.LEFT, 'weapon left']]) { if (hit(n)) press(n, name); if (end(n)) lift(n); }
    if (hit(B.DOWN)) since = performance.now(); if (on[B.DOWN] && since && performance.now() - since > 250) { since = 0; const [x, y] = el('throw') ? mid(el('throw')) : [0, 0]; if (el('throw')) window.MILK?.wheel('key', x, y); } if (end(B.DOWN)) { if (since) window.MILK?.swap(); since = 0; }
    if (hit(B.R3)) { press(B.R3, 'sack'); lift(B.R3); }
    if (hit(B.RB)) { press(B.RB, 'milk'); lift(B.RB); }
    I.yaw -= c(rx) * GP.rate * dt; I.look = Math.abs(rx) > GP.look; was = on; } };
}
