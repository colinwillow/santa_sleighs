// ================================================================ THE SLEIGH INSIDE A PLACE (Dec 24, for THE ROUND 12pd and every street behind the arch, 12pa).
//   It stands parked near the start of every street (the place's own spots.sleigh = [x, y, z, yaw] if it has one, else the nearest clear spot).
//   CALL works in there: the sleigh comes in over the houses at the place's own height, and stays between its edges (SLP.edge m inside) and under SLP.top m. In THE ROUND its bay is set to presents.
//   Out of the place it stands again where it stood in the city. Inside houses (int-...) there is no room for it: it waits outside. A flight through the arch leaves it outside too.
const SLP = { top: 25, edge: 6, from: 38, L: null, save: null, gift: null, calls: 0 };
const slpIn = L => !!L && !L.room && Math.abs(JETV.pos.y - L.O.y) < 60;
function slpCur() { return typeof PLC !== 'undefined' ? PLC.cur : null; }
function slpRoof() { const L = slpCur(); return slpIn(L) ? L.O.y + SLP.top : 170; }
/* our own world (Dec 24): the snow under the sleigh, whatever its height: the far hills are solid, he skims over them and never comes out below. Boxes and roofs are asked elsewhere */
function slpSnow(x, z) { if (typeof HOMEW === 'undefined' || !HOMEW || !PLC.home || PLC.cur) return -1e9; return PLC.home.A.height(x, z, -99); }
function slpLift() { const J = JETV, h = slpSnow(J.pos.x, J.pos.z) + jvRest(); if (J.state === 'dead' || J.pos.y >= h) return; J.pos.y = h; if (J.vel.y < 0) J.vel.y = 0; J.onGround = true; }
function slpFloor(c) { const L = slpCur(); return L && c.y > L.O.y - 15 ? c.y : 0; }
function slpKeep(L) { const J = JETV, e = SLP.edge; for (const [q, v, a, b] of [['x', 'x', L.lo[0] + L.O.x, L.hi[0] + L.O.x], ['z', 'z', L.lo[1] + L.O.z, L.hi[1] + L.O.z]]) { const m = (a + b) / 2, lo = Math.min(m, a + e), hi = Math.max(m, b - e); if (J.pos[q] < lo) { J.pos[q] = lo; if (J.vel[v] < 0) J.vel[v] = 0; } else if (J.pos[q] > hi) { J.pos[q] = hi; if (J.vel[v] > 0) J.vel[v] = 0; } } }
/* where it comes from: over the houses, as far off as the place allows, in front of him if there is room */
function slpBring(L, P) { const J = JETV, d = camera.getWorldDirection(new THREE.Vector3()), a0 = Math.atan2(d.x, d.z), e = SLP.edge + 1; let b = null, bs = -1; for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) for (let r = SLP.from; r > 6; r -= 4) { const x = P.pos.x + Math.sin(a0 + o) * r, z = P.pos.z + Math.cos(a0 + o) * r; if (x < L.O.x + L.lo[0] + e || x > L.O.x + L.hi[0] - e || z < L.O.z + L.lo[1] + e || z > L.O.z + L.hi[1] - e) continue; const s = r - Math.abs(o) * 6; if (s > bs) { bs = s; b = [x, z]; } break; } b ||= [P.pos.x, P.pos.z];
  if (!SLP.save) SLP.save = { pos: J.pos.clone(), yaw: J.yaw, home: J.home ? J.home.clone() : null, homeYaw: J.homeYaw }; J.pos.set(b[0], L.O.y + SLP.top - 2, b[1]); J.vel.set(0, 0, 0); J.yaw = Math.atan2(P.pos.x - b[0], P.pos.z - b[1]); J.home = P.pos.clone(); J.homeYaw = J.yaw; J.state = 'fly'; J.root.visible = true; jvOrient(); SLP.calls++; }
/* parked at the start, nose the way he looks */
function slpStand(L) { const J = JETV, P = player, q = L.A.spots && !Array.isArray(L.A.spots) && L.A.spots.sleigh; if (!J.root || J.state === 'dead') return false; const s = q ? new THREE.Vector3(L.O.x + q[0], L.O.y + (q[1] || 0), L.O.z + q[2]) : jvSpot(P.pos, 7, 30, camYaw + .5); if (!s) return false; if (!SLP.save) SLP.save = { pos: J.pos.clone(), yaw: J.yaw, home: J.home ? J.home.clone() : null, homeYaw: J.homeYaw };
  J.home = s; J.homeYaw = q && q[3] != null ? q[3] : camYaw; jvPark(false); return true; }
function slpHome() { const J = JETV, S = SLP.save; SLP.save = null; if (SLP.gift != null) { if (SLBOMB.gift !== SLP.gift) slbGiftSet(SLP.gift); SLP.gift = null; } if (!J.root) return; if (J.ride) { const p = player.pos.clone(), y = player.yaw, c = camYaw; J.ejWhy = 'place'; jvEject(player, false); player.pos.copy(p); player.vel.set(0, 0, 0); player.yaw = y; camYaw = c; }
  for (const b of J.bombs || []) { b.live = false; b.sitT = 0; b.m.visible = false; } if (!S) return; J.home = S.home || S.pos.clone(); J.homeYaw = S.homeYaw || S.yaw; if (J.state !== 'dead') jvPark(false); }
function slpTick() { const L = slpCur(), J = JETV; if (L !== SLP.L) { SLP.L = L; slpHome(); SLP.stand = L && !L.room ? 40 : 0; }
  if (SLP.stand > 0 && !J.ride && !(J.auto === 2) && --SLP.stand % 10 === 0 && slpStand(L)) SLP.stand = 0; if (!L || !J.ride) return; if (typeof RND !== 'undefined' && RND.L && SLP.gift == null) { SLP.gift = !!SLBOMB.gift; if (!SLBOMB.gift) slbGiftSet(true); } }
setTimeout(() => {
  jvCall = (f => function (P) { const L = slpCur(), J = JETV; if (L && L.room) { return false; } if (L && !slpIn(L) && !J.ride && J.root && J.state !== 'dead' && !PLC.tp) slpBring(L, P); return f.apply(this, arguments); })(jvCall);
  jvMove = (f => function (dt) { const r = f.apply(this, arguments), L = slpCur(), J = JETV; if (!L) slpLift(); if (L && slpIn(L)) { slpKeep(L);
    /* coming in it swings round until its nose points where he looks: he takes off into the street, not out of it */
    if (J.auto === 2 && Math.hypot(J.pos.x - player.pos.x, J.pos.z - player.pos.z) < 16) { J.yaw += Math.atan2(Math.sin(camYaw - J.yaw), Math.cos(camYaw - J.yaw)) * (1 - Math.exp(-3 * dt)); J.yr = 0; J.homeYaw = J.yaw; } } return r; })(jvMove);
  update = (f => function () { const r = f.apply(this, arguments); try { slpTick(); } catch (e) { pcErr('sleigh place', e); } return r; })(update);
  if (window.JAX) window.JAX.sleighPlace = { SLP, call: () => jvCall(player), pads: () => RND.recs.map(R => ({ x: R.doors[1].x, y: R.doors[1].y, z: R.doors[1].z, done: R.done })), cookies: () => RND.cookies, wrapLand: g => { dvLand = (f => (...a) => { const r = f(...a); g(a[0].toArray(), a[1], r); return r; })(dvLand); }, drop: () => jvBombDrop() }; }, 0);
