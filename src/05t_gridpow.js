// ---------------------------------------------------------------- POWER-UPS THAT PLAY THE GRID (his, Dec 7: "in Geometry Wars you hit a certain stride and get powerful
// bullets with a blue glow ... DEFORMING THE GRID ... change the colour of the grid, make the grid form in interesting ways, do spirals ... the grid going crazy
// and changing colours, it's so mesmerizing"). All on the REAL sheet springs (03b WSheet: tint / reveal / swell / the node velocities) -- no texture fake, no
// glow balls: the light is the grid's own lines.
//   LONGER: the timed power-ups' base times are up (GPW.base, x POWER-UP TIME) and the orb charges are doubled (x the same); a DRAINING RING round the weapon
//   icon (the grenade button for orb charges) shows what is left.
//   A SIGNATURE per power (GPW.sig): TRENCH (power / pierce / plasma: each round parts the grid into a deep glowing channel with a colour trail), RINGS (explosive /
//   spread / cluster: every impact throws two or three rippling rings), SPIRAL (rapid / fast / vortex: the path corkscrews the grid, every impact leaves a
//   vortex that twists it round for a moment). While one is on, the floor round her breathes in its colour; PICKUP = a colour flood ring out from her + a
//   big shock; EXPIRY = the colour drains back into her and snaps out.
//   STRIDE (Geometry Wars' "stride"): kills with no damage taken lift her rounds a tier (6 / 14 / 26): fatter blue rounds, a bigger wake; a hit resets it.
// Cost caps: GPW.maxSrc rounds feed it a frame (nearest first), impacts + vortices capped; hidden sheets are skipped. Perf PLAYER & MOVES: GRID POWER FX,
// POWER-UP TIME x. Debug: JAX.gp.
const GPW = { on: 1, timeK: 1, maxSrc: 6, maxPop: 3, key: null, col: null, colHex: 0, sigNow: null, t: 0, rings: [], vx: [], seen: new Map(), kills: 0, n0: 0, hit0: 0, tier: 0, tierAt: [6, 14, 26], stats: { pops: 0, vort: 0, rings: 0, src: 0 },
  base: { power: 18, explosive: 16, fast: 18, rapid: 16, spread: 16, pierce: 18, shield: 12 }, old: {}, charges: { plasma: 6, cluster: 4, vortex: 2 }, oldCh: {},
  sig: { power: 'trench', pierce: 'trench', plasma: 'trench', explosive: 'rings', spread: 'rings', cluster: 'rings', rapid: 'spiral', fast: 'spiral', vortex: 'spiral', shield: null } };
try { const o = JSON.parse(localStorage.getItem('santa.gp') || 'null'); if (o) { if (typeof o.on === 'number') GPW.on = o.on; if (typeof o.timeK === 'number') GPW.timeK = o.timeK; } } catch (e) {}
const gpSave = () => { try { localStorage.setItem('santa.gp', JSON.stringify({ on: GPW.on, timeK: GPW.timeK })); } catch (e) {} };
function gpTimes() { for (const k in GPW.base) if (PWD[k]) { if (GPW.old[k] == null) GPW.old[k] = PWD[k].dur; PWD[k].dur = Math.round(GPW.base[k] * GPW.timeK); }
  try { for (const k in GPW.charges) if (ORB_KINDS[k]) { if (GPW.oldCh[k] == null) GPW.oldCh[k] = ORB_KINDS[k].charges; ORB_KINDS[k].charges = Math.max(1, Math.round(GPW.charges[k] * GPW.timeK)); } } catch (e) {} }
gpTimes();
// what is on now: a timed power-up (not a drone; the shield last) before the orb charges
function gpActive() { let best = null; for (const k in PW.on) { if (PWD[k].drone) continue; if (!best || (best === 'shield' && k !== 'shield') || (k !== 'shield' && PW.on[k].t > PW.on[best].t)) best = k; }
  if (best) return { key: best, col: PWD[best].c, sig: GPW.sig[best], frac: PW.on[best].t / PWD[best].dur, where: 'weapon' };
  const c = CHARGES[0]; if (c) return { key: 'orb:' + c, col: ORB_KINDS[c].a, sig: GPW.sig[c], frac: CHARGES.length / Math.max(1, ORB_KINDS[c].charges), where: 'bomb' }; return null; }
// ---- the sheets: every visible one that reaches the point (within 3 m of its plane): fn(S, lx, lz, fade)
const _gpwV = new THREE.Vector3(), _gpwQ = new THREE.Quaternion();
function gpEach(p, fn) { if (typeof WSH === 'undefined') return; for (const S of WSH.list) { if (!S.group.visible || S.far) continue; const L = S.toLocal(p, _gpwV), reach = 48 * S.uk;
  if (Math.abs(L.y) >= reach || Math.abs(L.x) > S.hw || Math.abs(L.z) > S.hd) continue; fn(S, L.x, L.z, 1 - Math.abs(L.y) / reach); } }
/* a ring band (radius rU +- bU, in sheet units) round (lu, lv): tinted, shown, nudged outward (sgn -1 = inward) -- one pass over the sheet */
function gpRingStamp(S, lu, lv, rU, bU, c, amt, push) { rU *= S.uk; bU *= S.uk; S._tintOn = true; S._atRest = false;
  for (let i = 0; i < S.n; i++) { const dx = S.ru[i] - lu, dz = S.rv[i] - lv, d = Math.hypot(dx, dz), e = Math.abs(d - rU); if (e >= bU) continue; const a = amt * (1 - e / bU);
    S.tint[i * 3] = c[0]; S.tint[i * 3 + 1] = c[1]; S.tint[i * 3 + 2] = c[2]; if (a > S.tintA[i]) S.tintA[i] = Math.min(1, a); if (S.rev && a > S.rev[i]) S.rev[i] = Math.min(1, a);
    if (push && d > .01) { S.vu[i] += dx / d * push * a * S.uk; S.vv[i] += dz / d * push * a * S.uk; } } }
/* a twist round (lu, lv): the nodes spun round it (tangential), drawn in a little, lifted in arms -- the SPIRAL */
function gpTwist(S, lu, lv, R, spin, ph) { R *= S.uk; spin *= S.uk; S._atRest = false; const R2 = R * R;
  for (let i = 0; i < S.n; i++) { const dx = S.ru[i] - lu, dz = S.rv[i] - lv, d2 = dx * dx + dz * dz; if (d2 >= R2 || d2 < .01) continue; const d = Math.sqrt(d2), f = (1 - d / R), f2 = f * f;
    S.vu[i] += (-dz / d * spin - dx / d * spin * .18) * f2; S.vv[i] += (dx / d * spin - dz / d * spin * .18) * f2; S.vy[i] += Math.sin(d / R * 9 + Math.atan2(dz, dx) * 3 - ph) * spin * .35 * f2; if (S.rev) S.rev[i] = Math.max(S.rev[i], f * .9); } }
// ---- the moments
function gpRing(p, r0, r1, T, col, amt, push) { GPW.rings.push({ p: p.clone(), r0, r1, T, t: 0, c: hexRGB(col), amt, push }); if (GPW.rings.length > 6) GPW.rings.shift(); GPW.stats.rings++; }
function gpPickup(A) { const p = herW(new THREE.Vector3()), c = hexRGB(A.col); try { wsBlast(p, 16, 60, c, { rad: 140, rv: 7, carry: 14, shockMul: 1.2 }); } catch (e) {}
  gpRing(p, .5, 15, 1.3, A.col, .95, 2.5); gpRing(p, .2, 9, 1.0, A.col, .7, 1.5); }
function gpExpire(col) { const p = herW(new THREE.Vector3()); gpRing(p, 14, .3, .75, col, .85, -2.2); GPW.snapT = .75; GPW.snapC = col; }
// ---- every frame (05g lootTick)
function gpTick(dt) { const t0 = performance.now(); gpTick0(dt); const ms = performance.now() - t0; GPW.ms = (GPW.ms || 0) * .95 + ms * .05; GPW.msMax = Math.max(GPW.msMax || 0, ms); }
function gpTick0(dt) { if (!GPW.on || typeof WSH === 'undefined' || !WSH.list.length || selecting) { GPW.seen.clear(); gpRingEl(null); return; } const P = player; GPW.t += dt;
  const A = gpActive(), key = A ? A.key : null;
  if (key !== GPW.key) { if (GPW.key && GPW.colHex && (!A || A.col !== GPW.colHex)) gpExpire(GPW.colHex); if (A && (!GPW.key || A.col !== GPW.colHex)) gpPickup(A); GPW.key = key; GPW.colHex = A ? A.col : 0; GPW.col = A ? hexRGB(A.col) : null; GPW.sigNow = A ? A.sig : null; }
  gpRingEl(A);
  if (GPW.snapT > 0 && (GPW.snapT -= dt) <= 0) { try { wsBlast(herW(new THREE.Vector3()), 5, 40, hexRGB(GPW.snapC), { rad: 40, rv: 2.5, shockMul: .8 }); } catch (e) {} }   /* the drain lands: a small snap */
  // STRIDE: kills since the last hit (COMBO.n counts them; a new chain restarts it from 1)
  { const n = COMBO.n; if (n > GPW.n0) GPW.kills += n - GPW.n0; else if (n < GPW.n0 && n > 0) GPW.kills += n; GPW.n0 = n; const h = P.hitN || 0; if (h !== GPW.hit0) { GPW.hit0 = h; if (GPW.tier) lootToast('STRIDE LOST', 0x7a8aa0); GPW.kills = 0; }
    let tr = 0; for (const a of GPW.tierAt) if (GPW.kills >= a) tr++; if (tr > GPW.tier) { lootToast('STRIDE ' + tr, 0x3a9aff); gpRing(herW(new THREE.Vector3()), .3, 7 + tr * 2, .8, COMBO.blue, .8, 2); } GPW.tier = tr; }
  // the colour round her: a slow breathing wash in the power's colour
  if (GPW.col && (GPW.washT = (GPW.washT || 0) - dt) <= 0) { GPW.washT = .1; const br = .75 + .25 * Math.sin(GPW.t * 2.2), pw = herW(new THREE.Vector3()), col = GPW.col;
    gpEach(pw, (S, lx, lz, fo) => { S.tintLocal(lx, lz, (5.5 + 1.2 * Math.sin(GPW.t * 1.1)) * 16, col, .42 * br * fo); S.revStamp(lx, lz, 4.5 * 16, .32 * br * fo); }); }
  // the rings (pickup / expiry / stride)
  for (let i = GPW.rings.length - 1; i >= 0; i--) { const R = GPW.rings[i]; R.t += dt; const u = Math.min(1, R.t / R.T), e = 1 - (1 - u) * (1 - u), r = R.r0 + (R.r1 - R.r0) * e;
    gpEach(R.p, (S, lx, lz, fo) => gpRingStamp(S, lx, lz, r * 16, 1.3 * 16, R.c, R.amt * fo * (1 - u * .5), R.push * fo)); if (u >= 1) GPW.rings.splice(i, 1); }
  // her rounds: the nearest GPW.maxSrc carve the signature; the ones gone since last frame hit something
  const sig = GPW.sigNow, tier = GPW.tier, col = GPW.col || (tier ? hexRGB(COMBO.blue) : null), pw = herW(_gpwP), live = GPW._live || (GPW._live = new Set()); live.clear();
  const list = GPW._l || (GPW._l = []); list.length = 0; for (const B of bullets) if (B.m) list.push(B);
  if (list.length > GPW.maxSrc) { for (const B of list) B._gd = B.m.position.distanceToSquared(pw); list.sort((a, b) => a._gd - b._gd); list.length = GPW.maxSrc; }
  GPW.stats.src = (sig || tier) ? list.length : 0;
  for (const B of bullets) { if (!B.m) continue; live.add(B); if (tier && !B._gpT) { B._gpT = 1; B.m.scale.x *= 1 + .35 * tier; B.m.scale.y *= 1 + .35 * tier; if (B.col == null) B.col = COMBO.blue; } }
  if (sig || tier) for (const B of list) { const p = B.m.position, D = B.v, amp = 1 + .45 * tier; B._gpA = (B._gpA || 0) + dt;
    gpEach(p, (S, lx, lz, fo) => { const Dl = _gpwV.copy(D).applyQuaternion(_gpwQ.copy(S.group.quaternion).invert());
      if (sig === 'trench') { S.swell(lx, lz, Dl.x, Dl.z, 2.4 * 16, 11 * amp * fo, 1.2 * fo); S.tintLocal(lx, lz, 1.6 * 16, col, .95 * fo); S.revStamp(lx, lz, 2.6 * 16, fo); }
      else if (sig === 'spiral') { S.swirlAxis(lx, lz, Dl.x, Dl.z, 3.2 * amp * fo, 2.6 * 16, B._gpA * 22); gpTwist(S, lx, lz, 1.8 * 16, 1.5 * amp * fo, B._gpA * 14); S.tintLocal(lx, lz, 1.4 * 16, col, .8 * fo); }
      else if (sig === 'rings') { S.swell(lx, lz, Dl.x, Dl.z, 1.4 * 16, 4 * amp * fo, .6 * fo); S.tintLocal(lx, lz, 1.1 * 16, col, .7 * fo); S.revStamp(lx, lz, 1.6 * 16, fo * .8); }
      else { S.swell(lx, lz, Dl.x, Dl.z, (1.4 + .5 * tier) * 16, 4 * amp * fo, .8 * fo); S.tintLocal(lx, lz, 1.2 * 16, col, .7 * fo); S.revStamp(lx, lz, (1.8 + .4 * tier) * 16, fo); } }); }   /* STRIDE alone: a bigger blue wake */
  let pops = 0; for (const [B, p] of GPW.seen) { if (live.has(B)) { p.copy(B.m.position); continue; } GPW.seen.delete(B);
    if (!sig || pops >= GPW.maxPop || p.distanceToSquared(pw) > 60 * 60) continue; pops++; const c = GPW.col || hexRGB(COMBO.blue);
    if (sig === 'rings') { GPW.stats.pops++; try { wsBlast(p, 7, 40, c, { rad: 60, rv: 3, shockMul: 1.1, carry: 6 }); } catch (e) {} gpRing(p, .2, 4.5, .55, GPW.colHex, .8, 1.6); setTimeout(() => gpRing(p, .2, 7, .8, GPW.colHex, .6, 1.2), 140); }
    else if (sig === 'spiral') { GPW.stats.vort++; GPW.vx.push({ p: p.clone(), t: 0, T: .9 }); if (GPW.vx.length > 4) GPW.vx.shift(); }
    else if (sig === 'trench') { try { wsBlast(p, 4, 40, c, { rad: 36, rv: 2.4, shockMul: .6 }); } catch (e) {} } }
  for (const B of bullets) if (B.m && !GPW.seen.has(B) && GPW.seen.size < 64) GPW.seen.set(B, B.m.position.clone());
  for (let i = GPW.vx.length - 1; i >= 0; i--) { const V = GPW.vx[i]; V.t += dt; const u = V.t / V.T; if (u >= 1) { GPW.vx.splice(i, 1); continue; }
    gpEach(V.p, (S, lx, lz, fo) => { gpTwist(S, lx, lz, 3.4 * 16, 2.6 * (1 - u) * (1 - u) * fo, V.t * 10); if (GPW.col) S.tintLocal(lx, lz, 2.8 * 16, GPW.col, .8 * (1 - u) * fo); }); } }
const _gpwP = new THREE.Vector3();
// ---- the draining ring (round the weapon icon; the grenade button for orb charges)
function gpRingEl(A) { let E = GPW.el; if (!E) { E = GPW.el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); E.setAttribute('viewBox', '0 0 60 60');
    E.style.cssText = 'position:fixed;width:60px;height:60px;pointer-events:none;z-index:9;display:none;transform:rotate(-90deg)';
    E.innerHTML = '<circle cx="30" cy="30" r="26" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3"/><circle class="a" cx="30" cy="30" r="26" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="163.4" stroke-dashoffset="0"/>';
    document.body.appendChild(E); GPW.arc = E.querySelector('.a'); }
  if (!A || selecting) { if (E.style.display !== 'none') E.style.display = 'none'; return; }
  const host = A.where === 'bomb' ? document.getElementById('bombbtn') : document.querySelector('#wswap .slot.on') || document.getElementById('wswap'); const r = host && host.getBoundingClientRect(); if (!r || !r.width) { E.style.display = 'none'; return; }
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2; E.style.left = (cx - 30) + 'px'; E.style.top = (cy - 30) + 'px'; E.style.display = 'block';
  const hx = '#' + new THREE.Color(A.col).getHexString(); if (GPW.arcC !== hx) { GPW.arcC = hx; GPW.arc.setAttribute('stroke', hx); }
  GPW.arc.setAttribute('stroke-dashoffset', (163.4 * (1 - clamp(A.frac, 0, 1))).toFixed(1)); }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'GRID POWER FX: ' + (GPW.on ? 'ON (power-ups carve + colour the grid)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GPW.on = GPW.on ? 0 : 1; lb(); gpSave(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('POWER-UP TIME x', () => GPW.timeK, v => { GPW.timeK = v; gpTimes(); gpSave(); }, .25, .5, 3, v => 'x' + (+v).toFixed(2)); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.gp = { GPW, active: () => gpActive(), times: () => ({ pw: Object.fromEntries(Object.keys(GPW.base).map(k => [k, [GPW.old[k], PWD[k].dur]])), orbs: Object.fromEntries(Object.keys(GPW.charges).map(k => [k, [GPW.oldCh[k], ORB_KINDS[k].charges]])) }) }; }, 0);
