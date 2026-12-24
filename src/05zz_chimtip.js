// ---------------------------------------------------------------- SANTA (lane F, slice d): TIPTOE -- a quiet visit to the cozy room. His idea (DESIGN.md
// "COZY INTERIORS + TIPTOE"): inside a good house you have to be QUIET. Leave the presents under the tree, eat the cookies, get back up the chimney before
// anyone wakes. A WAKE-UP METER, not a fail screen: noise fills it (running, a jump + its landing, bumping into the furniture, the Gatling, hidden CREAKY
// floorboards), creeping lets it settle. Full = the house WAKES: a surprised reaction (the stand-in sleeper, the dog on its bed, jumps up with a "!"), then it
// dozes off again. The family is on hold (Colin makes the models): CRM.spots in 05zz_chimroom are where they go; this file wakes whatever sleeps there.
// Jobs ride the chimney button (05zz_chimney chimPre -> tipAction): LEAVE PRESENTS by the tree, EAT COOKIES at the table. Back up the chimney with the
// presents left = the house's lights go DELIVERED (lane C's XLIGHTS, house key 'chimhouse') + a result line. Debug: JAX.tip.
const TIP = { wake: 0, woke: false, wokeT: 0, wakes: 0, visit: false, presents: false, cookies: false, delivered: false, last: 0, wasG: true, vy: 0, spd: 0, creakCd: 0, creaks: 0, bumps: 0, el: null, bar: null, toastEl: null, toastT: 0, dog: null, noise: 0, src: '' };
/* tuning: speeds m/s; K = meter per second (held) or per event; the meter is 0..1 */
const TIPT = { quiet: 2.8, runK: .32, jumpK: .1, landK: .12, landFall: .02, bumpK: .12, fireK: .9, creakK: .16, decay: .06, decayDelay: 1.2, wokeFor: 4.5, after: .5, creakR: .6 };
/* the creaky boards (room local x, z): not marked -- the sound gives them away */
const TIPC = [[-.9, -1.3], [1.7, .7], [-3.1, 1.6], [2.9, -1.5], [.4, 3.2], [-4.6, -.4]];
const _tpA = new THREE.Vector3();
const TIPHOUSE = 'chimhouse';
function tipLocal(P) { return chL(CHIM.H.P, P.pos, _tpA); }
// ---- the meter (top centre) + a toast line
function tipEls() { if (TIP.el) return; const d = document.createElement('div'); d.id = 'tipMeter';
  d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%);width:200px;height:30px;border-radius:15px;border:2px solid #ffce54;background:rgba(30,8,12,.62);display:none;z-index:40;pointer-events:none;overflow:hidden;font:800 11px ui-monospace,monospace;color:#fff4dc;letter-spacing:1px';
  d.innerHTML = '<div style="position:absolute;left:0;top:0;bottom:0;width:0%;background:linear-gradient(90deg,#3a8cff,#ffd24a 60%,#ff3a2a);opacity:.85" id="tipBar"></div><div style="position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;text-shadow:0 1px 2px #000" id="tipTxt">SHHH... z z z</div>';
  document.body.appendChild(d); TIP.el = d; TIP.bar = d.querySelector('#tipBar'); TIP.txt = d.querySelector('#tipTxt');
  const t = document.createElement('div'); t.id = 'tipToast'; t.style.cssText = 'position:fixed;left:50%;top:24%;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:rgba(30,8,12,.7);border:2px solid #ffce54;color:#fff4dc;font:800 15px ui-monospace,monospace;letter-spacing:1px;display:none;z-index:41;pointer-events:none;text-align:center;white-space:nowrap';
  document.body.appendChild(t); TIP.toastEl = t; }
/* (Colin, Dec 24: "I don't need those little helper messages") NO helper text on the screen: tipToast, lootToast (05g) and hiveToast (05d) show nothing. Say it with a picture, a sound or a movement. Never add another way to write on the screen */
function tipToast(s, t = 2.6) { TIP.lastToast = s; return; tipEls(); TIP.toastEl.textContent = s; TIP.toastEl.style.display = 'block'; TIP.toastT = t; TIP.lastToast = s; }
// ---- the stand-in sleeper: the DOG on its bed (primitives), its Z's; awake it stands up, head up, a "!" over it
function tipZ(ch, col) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = '900 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(20,10,30,.8)'; x.strokeText(ch, 32, 34); x.fillStyle = col; x.fillText(ch, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }); }
function tipDog() { if (TIP.dog || !CHIM.H || typeof CRM === 'undefined' || !CRM.spots) return TIP.dog; const S = CRM.spots.dogBed, G = new THREE.Group(), M = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  G.position.set(S[0], .12, S[2]); G.rotation.y = S[3]; CHIM.H.pocket.add(G); const fur = M(0x9a6a3e), dark = M(0x5a3a22), nose = M(0x1a1010);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), fur); body.scale.set(1.35, .62, .8); body.position.y = .17; G.add(body);
  const head = new THREE.Group(); head.position.set(.38, .16, 0); G.add(head); const hd = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 9), fur); head.add(hd);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), fur); snout.scale.set(1.3, .8, .9); snout.position.set(.14, -.03, 0); head.add(snout); const nz = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), nose); nz.position.set(.24, -.01, 0); head.add(nz);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), dark); e.scale.set(.6, 1.4, .5); e.position.set(-.02, .02, .12 * s); e.rotation.x = .5 * s; head.add(e); }
  const legs = []; for (const [x, z] of [[.22, .12], [.22, -.12], [-.22, .12], [-.22, -.12]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .2, 6), fur); l.position.set(x, -.02, z); G.add(l); legs.push(l); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, .3, 6), dark); tail.position.set(-.42, .2, 0); tail.rotation.z = 1.2; G.add(tail);
  const zs = []; for (let i = 0; i < 3; i++) { const z = new THREE.Sprite(tipZ('z', '#bfe0ff')); z.scale.set(.25, .25, 1); G.add(z); zs.push(z); }
  const bang = new THREE.Sprite(tipZ('!', '#ffd24a')); bang.scale.set(.55, .55, 1); bang.position.set(.35, 1.0, 0); bang.visible = false; G.add(bang);
  TIP.dog = { G, body, head, legs, tail, zs, bang, up: 0 }; return TIP.dog; }
function tipDogTick(dt) { const D = tipDog(); if (!D) return; const t = performance.now() / 1000, up = D.up += ((TIP.woke ? 1 : 0) - D.up) * (1 - Math.exp(-(TIP.woke ? 9 : 2) * dt));
  const br = 1 + .05 * Math.sin(t * 2.2) * (1 - up); D.body.scale.set(1.35, .62 * br, .8); D.body.position.y = .17 + up * .2;
  D.head.position.set(.38, .16 + up * .42, 0); D.head.rotation.z = up * .25 + (1 - up) * -.25; D.head.rotation.y = up * Math.sin(t * 5) * .35;
  for (const l of D.legs) { l.scale.y = 1 + up * 1.3; l.position.y = -.02 + up * .12; } D.tail.rotation.z = 1.2 - up * .6 + up * Math.sin(t * 18) * .4;
  D.zs.forEach((z, i) => { const u = (t * .35 + i / 3) % 1; z.visible = !TIP.woke; z.position.set(.3 + u * .25, .45 + u * .7, Math.sin(u * 6 + i) * .08); z.material.opacity = Math.sin(u * Math.PI) * .9; const s = .14 + u * .2; z.scale.set(s, s, 1); });
  D.bang.visible = TIP.woke; if (TIP.woke) { const s = .5 + .08 * Math.sin(t * 12); D.bang.scale.set(s, s, 1); } }
// ---- noise -> the meter
function tipNoise(k, why) { if (TIP.woke || k <= 0) return; TIP.wake = Math.min(1, TIP.wake + k); TIP.last = performance.now(); TIP.src = why; TIP.noise += k; if (TIP.wake >= 1) tipWakeUp(why); }
function tipWakeUp(why) { TIP.woke = true; TIP.wokeT = TIPT.wokeFor; TIP.wakes++; try { sfxSet('rs_squeak', .55, .8, .9); } catch (e) {} try { sfxSet('imp_wood', .4, .6, .7); } catch (e) {} try { shk('land', .15); } catch (e) {}
  tipToast(why === 'gun' ? 'BANG! THE HOUSE WOKE UP!' : 'UH OH -- THE HOUSE WOKE UP!', 3); }
function tipTick(P, dt, inRoom) { if (TIP.toastT > 0 && (TIP.toastT -= dt) <= 0 && TIP.toastEl) TIP.toastEl.style.display = 'none';
  if (!inRoom || !CHIM.H || CHIM.st) { if (TIP.el && TIP.el.style.display !== 'none' && !inRoom) TIP.el.style.display = 'none'; TIP.wasG = true; return; }
  tipEls(); if (TIP.el.style.display === 'none') TIP.el.style.display = 'block'; tipDogTick(dt);
  const L = tipLocal(P), spd = Math.hypot(P.vel.x, P.vel.z), g = !!P.grounded;
  if (g && spd > TIPT.quiet) tipNoise(TIPT.runK * dt * ((spd - TIPT.quiet) / Math.max(.5, 6.8 - TIPT.quiet) + .3), 'run');
  if (TIP.wasG && !g && P.vel.y > 3) tipNoise(TIPT.jumpK, 'jump');
  if (!TIP.wasG && g) { tipNoise(TIPT.landK + TIPT.landFall * Math.max(0, -TIP.vy - 4), 'land'); try { sfxSet('imp_wood', .25, .6, .7); } catch (e) {} }
  if (g && TIP.spd > 3 && spd < .8 && Math.hypot(input.move.x, input.move.y) > .5) { tipNoise(TIPT.bumpK, 'bump'); TIP.bumps++; try { sfxSet('imp_wood', .45, .75, .85); } catch (e) {} }
  if (input.firing) tipNoise(TIPT.fireK * dt * 3, 'gun');
  TIP.creakCd -= dt; if (g && spd > .35 && TIP.creakCd <= 0) for (const [cx, cz] of TIPC) if (Math.hypot(L.x - cx, L.z - cz) < TIPT.creakR) { TIP.creakCd = .9; TIP.creaks++; tipNoise(TIPT.creakK * (spd > TIPT.quiet ? 1.6 : 1), 'creak');
    try { sfxSet('step_wood', .55, .42, .5); } catch (e) {} try { sfxSet('imp_wood', .2, .45, .5); } catch (e) {} break; }
  if (!TIP.woke && performance.now() - TIP.last > TIPT.decayDelay * 1000) TIP.wake = Math.max(0, TIP.wake - TIPT.decay * dt);
  if (TIP.woke && (TIP.wokeT -= dt) <= 0) { TIP.woke = false; TIP.wake = TIPT.after; tipToast('...they dozed off again. Shhh.', 2); }
  TIP.wasG = g; TIP.vy = P.vel.y; TIP.spd = spd;
  TIP.bar.style.width = Math.round(TIP.wake * 100) + '%'; const k = TIP.wake;
  { const e = TIP.woke ? 3 : k < .35 ? 0 : k < .7 ? 1 : 2; if (TIP.eye !== e) { TIP.eye = e; TIP.txt.innerHTML = '<svg viewBox="0 0 30 18" width="30" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' + ['<path d="M3 8q12 9 24 0M8 13l-2 3M15 14.500v3M22 13l2 3"/>', '<path d="M3 10q12 7 24 0M3 10q12-3 24 0"/>', '<path d="M3 9q12-7 24 0q-12 8-24 0"/><circle cx="15" cy="10" r="2.500" fill="currentColor"/>', '<path d="M3 9Q15-6 27 9Q15 24 3 9"/><circle cx="15" cy="9" r="4" fill="currentColor"/>'][e] + '</svg>'; } }
  TIP.el.style.borderColor = TIP.woke ? '#ff3a2a' : '#ffce54'; }
// ---- the jobs on the chimney button
function tipAction(P) { if (!CHIM.H || typeof CRM === 'undefined') return null; const L = tipLocal(P);
  if (!TIP.presents && Math.hypot(L.x - 4.6, L.z + 3.2) < 2.4) return { label: 'LEAVE PRESENTS', go: tipPresents };
  if (!TIP.cookies && CRM.table && Math.hypot(L.x - CRM.table[0], L.z - CRM.table[1]) < 1.35) return { label: 'EAT COOKIES', go: tipCookies };
  return null; }
function tipPresents() { const H = CHIM.H; TIP.presents = true; const G = new THREE.Group(); G.name = 'tipPresents'; H.pocket.add(G); TIP.pG = G;
  const M = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  for (const [x, z, w, h, c, rb] of [[3.4, -1.9, .5, .45, 0x2a6ae8, 0xfff6ea], [4.1, -1.7, .38, .32, 0xd8202a, 0xffd24a], [5.6, -2.0, .55, .5, 0xffd24a, 0x1f6a34]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), M(c)); b.position.set(x, h / 2, z); b.rotation.y = x; G.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(w + .02, h + .02, .07), M(rb)); b.add(r); const r2 = new THREE.Mesh(new THREE.BoxGeometry(.07, h + .02, w + .02), M(rb)); b.add(r2);
    for (let i = 0; i < 6; i++) puff(chW(H.P, x, h, z, new THREE.Vector3()), new THREE.Vector3(rand(-1, 1), rand(1, 2.5), rand(-1, 1)), rand(.5, .9), .06, .02, 0xfff2a0, 0xffc040, true, 1, 1.5, .5); }
  try { sfxSet('jingle', .45, .95, 1.05); } catch (e) {} try { sfxSet('pu_chime', .35, 1, 1.1); } catch (e) {} tipToast(TIP.cookies ? 'PRESENTS LEFT -- now back up the chimney!' : 'PRESENTS LEFT', 2.4); }
function tipCookies() { const H = CHIM.H; TIP.cookies = true; if (CRM.snack) CRM.snack.visible = false; const p = chW(H.P, CRM.table[0] - .1, .8, CRM.table[1], new THREE.Vector3());
  for (let i = 0; i < 10; i++) puff(p.clone(), new THREE.Vector3(rand(-.6, .6), rand(.5, 1.4), rand(-.6, .6)), rand(.4, .7), .04, .02, 0xc88a48, 0x8a5a2a, false, 1, 3, -1);
  try { sfxSet('ck_crunch', .6, .95, 1.05); } catch (e) {} setTimeout(() => { try { sfxSet('ck_crunch', .5, .9, 1.0); } catch (e) {} }, 260); tipNoise(.03, 'munch');
  tipToast(TIP.presents ? 'MMM, COOKIES -- now back up the chimney!' : 'MMM, COOKIES + MILK', 2.4); }
// ---- a visit: in = start listening; out (back up the chimney) = the result + the house lights
function tipVisit(where) { if (where === 'in') { if (!TIP.visit) { TIP.visit = true; TIP.wake = 0; TIP.woke = false; TIP.noise = 0; TIP.wakesV = TIP.wakes; tipToast('SHHH... everyone is asleep', 2.4); } return; }
  if (where !== 'out' || !TIP.visit) return; TIP.visit = false; if (TIP.el) TIP.el.style.display = 'none';
  const woke = TIP.wakes > (TIP.wakesV || 0);
  if (TIP.presents) { TIP.delivered = true; try { if (window.XLIGHTS) XLIGHTS.setState(TIPHOUSE, 'delivered'); } catch (e) {} try { sfxSet('pu_chime', .5, 1.05, 1.15); } catch (e) {}
    tipToast(woke ? 'DELIVERED -- but they woke up!' : 'DELIVERED -- nobody woke up' + (TIP.cookies ? ' + COOKIES' : ''), 3.5); }
  else tipToast(TIP.cookies ? 'COOKIES EATEN -- but no presents left!' : 'NO PRESENTS LEFT', 3); }
// ---- the house's own Christmas lights (lane C's XLIGHTS: eaves, gables, the door; one house key -> its state)
function chimLights(H) { if (!window.XLIGHTS || !H.house) return; const run = CHMH.d / 2 + CHMH.over, RW = CHMH.w + 2 * CHMH.over, e = CHMH.eave - .04, r = CHMH.ridge + .05, o = { scheme: 'classic', house: TIPHOUSE, parent: H.house, spacing: .3, sag: .07 };
  H.xl = [XLIGHTS.addString([[-RW / 2, e, run + .02], [RW / 2, e, run + .02]], o), XLIGHTS.addString([[-RW / 2, e, -run - .02], [RW / 2, e, -run - .02]], o),
    XLIGHTS.addString([[-RW / 2 - .02, e, run], [-RW / 2 - .02, r, 0], [-RW / 2 - .02, e, -run]], Object.assign({}, o, { sag: .02 })), XLIGHTS.addString([[RW / 2 + .02, e, run], [RW / 2 + .02, r, 0], [RW / 2 + .02, e, -run]], Object.assign({}, o, { sag: .02 })),
    XLIGHTS.addString([[-.7, .15, CHMH.d / 2 + .1], [-.7, 2.4, CHMH.d / 2 + .1], [.7, 2.4, CHMH.d / 2 + .1], [.7, .15, CHMH.d / 2 + .1]], Object.assign({}, o, { scheme: 'candy', sag: .03, spacing: .22 }))];
  try { XLIGHTS.setState(TIPHOUSE, 'on'); } catch (e) {} }
setTimeout(() => { if (window.JAX) window.JAX.tip = { TIP, TIPT, TIPC, reset: () => { Object.assign(TIP, { presents: false, cookies: false, delivered: false, wake: 0, woke: false }); if (typeof CRM !== 'undefined' && CRM.snack) CRM.snack.visible = true; if (TIP.pG) { TIP.pG.removeFromParent(); TIP.pG = null; } try { XLIGHTS.setState(TIPHOUSE, 'on'); } catch (e) {} },
  noise: (k, w) => tipNoise(k, w || 'debug'), act: () => { const a = tipAction(player); if (a) a.go(); return a && a.label; } }; }, 0);
/* the chimney house on the MINIMAP (his: he couldn't find the interiors): a gold star, wrapped onto lane A's beacon marks (05k gbMapMarks, called by
   11b mapMarks on the minimap + the big map) -- no edit to their files. On the minimap's rim when the house is out of range, so it points the way. */
function chimMapMark(g, X, Y, Cx, Cy, Rp, sc) { const H = typeof CHIM !== 'undefined' && CHIM.H; if (!H || !CHIM.on) return; let x = X(H.x, H.z), y = Y(H.x, H.z);
  if (Rp) { const dx = x - Cx, dy = y - Cy, d = Math.hypot(dx, dy); if (d > Rp - 6) { x = Cx + dx / d * (Rp - 6); y = Cy + dy / d * (Rp - 6); } }
  const r = 5.2 * (sc || 1), done = TIP.delivered; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath();
  g.fillStyle = done ? '#9fe8a0' : '#ffd24a'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(40,10,0,.85)'; g.stroke(); }
setTimeout(() => { if (typeof gbMapMarks !== 'function') return; gbMapMarks = (f => function (g, X, Y, Cx, Cy, Rp, sc) { try { f.apply(this, arguments); } catch (e) {} try { chimMapMark(g, X, Y, Cx, Cy, Rp, sc); } catch (e) {} })(gbMapMarks); }, 0);
