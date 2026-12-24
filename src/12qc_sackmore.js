// ================================================================ FOUR MORE THINGS OUT OF THE SACK (the big push, Dec 24): the present bomb, the ornament cluster, the wreath net, the snowman kit.
// Pieces in pieces/sack/; 12q_sack flies them, stands them up, counts their hits and tells the other phones. Here: what each of them does. Numbers: the rows.
Object.assign(SKK, {
  pbomb:   { img: './images/ui/sack_pbomb.webp', grp: 'throw', id: 'sack-present-bomb', lim: 2, name: 'PRESENT BOMB', say: 'three punches, then a bang', life: 9, hp: 99, speed: 1.35, size: 2.05, end: 'BREAK', nofold: true, boom: 'gift', snd: { open: 'pu_bell', hit: 'bh_wood', gone: 'br_wood' }, box: { x: .24, y: .42, z: .24, n: 1 }, r: 6.5, first1: .25, every: .95, punches: 3, long: 3.6, wide: 1.15, dmg: 3, push: 15, up: 7.5, bang: { r: 3.6, pow: 1.25, launch: 1.8 } },
  cluster: { img: './images/ui/sack_cluster.webp', grp: 'throw', id: 'sack-ornament-cluster', lim: 2, name: 'ORNAMENT CLUSTER', say: 'spits a dozen small ones', life: 6, hp: 99, speed: 1.25, size: 1.5, nofold: true, snd: { open: 'clang', hit: 'imp_glass', gone: 'br_glass' }, box: { x: .2, y: .4, z: .2, n: 1 }, r: 1.7, dmg: 2, push: 6 },
  net:     { img: './images/ui/sack_net.webp', grp: 'throw', id: 'sack-wreath-net', lim: 3, name: 'WREATH NET', say: 'catches whoever is under it', life: 6, hp: 99, speed: 1.2, size: 1.95, nofold: false, snd: { open: 'whoosh', hit: 'pu_bell', gone: 'pu_bell' }, box: { x: 1.05, y: 1.3, z: 1.05, n: 1, hit: -9 }, r: 2.05, late: .4, dmg: 1, me: 2.5 },
  guard:   { img: './images/ui/sack_guard.webp', grp: 'build', id: 'sack-snowman-kit', lim: 1, name: 'SNOWMAN KIT', say: 'a bodyguard, 25 s', life: 25, hp: 16, speed: 1.25, size: 1.75, boom: 'snow', snd: { open: 'br_snow', hit: 'br_snow', gone: 'br_snow' }, box: { x: .42, y: 1.15, z: .36, n: 1 }, lure: 5, v: 5.6, near: 2.4, see: 8, leash: 11, reach: 1.75, every: .8, dmg: 3, push: 13, up: 5 },
});
for (const [k, o] of [['pbomb', 3], ['cluster', 3], ['net', 3], ['guard', 2]]) { SKPK.odds[k] = o; SKORD.push(k); }
for (const k of ['pbomb', 'cluster', 'net', 'guard']) SKK[k].boxes = () => [];
/* upright on any ground, looking the way it was thrown */
const skUpright = L => { L.q = new THREE.Quaternion().setFromAxisAngle(_skU, L.yaw); };
for (const k of ['pbomb', 'cluster', 'net', 'guard']) SKK[k].place = skUpright;
const skMove = L => { L.q.setFromAxisAngle(_skU, L.yaw); L.X.root.position.copy(L.p); L.X.root.quaternion.copy(L.q); L.m.compose(L.p, L.q, _skBSack.setScalar(L.s)); L.im.copy(L.m).invert(); };
/* everybody it is against, within r: f(kind, body, position). kind: 'g' enemy, 'b' bot, 'me' the player of this phone */
function skAgainst(L, r, f) { skEnemies(L.p, r, G => f('g', G, G.pos)); skBots(L.p, r, L.own, B => f('b', B, B.pos)); if (skFoe(L.own) && !player.down && player.pos.distanceTo(L.p) < r) f('me', player, player.pos); }
const skNearest = (L, r) => { let b = 1e9, T = null; skAgainst(L, r, (w, o, p) => { const d = Math.hypot(p.x - L.p.x, p.z - L.p.z); if (d < b) { b = d; T = { w, o, p, d }; } }); return T; };
/* a blow: hurt, pushed off along d, up into the air */
function skBlow(L, w, o, d, dmg, push, up) { const q = o.pos.clone().setY(o.pos.y + 1); if (w === 'me') { L.dm = 0; skHitMe(Math.min(2, dmg), d, L); player.vel.x += d.x * push * .6; player.vel.z += d.z * push * .6; player.vel.y = Math.max(player.vel.y, up * .8); player.grounded = false; return; }
  if (!L.mine) return; if (w === 'b') { botHurt(o, dmg, d.clone(), L.own.bot || BOT.you, 'melee', q); if (o.vel) { o.vel.x += d.x * push * .7; o.vel.z += d.z * push * .7; o.vel.y = Math.max(o.vel.y || 0, up * .8); o.grounded = false; } return; }
  hurtGolem(o, dmg, d.clone(), q); if (o.vel) { o.vel.x += d.x * push; o.vel.z += d.z * push; if (!skOdd(o)) { o.vel.y = Math.max(o.vel.y || 0, up); o.grounded = false; } } }

// ---- THE PRESENT BOMB: turns to the nearest one, punches, three times; then the box itself goes
SKK.pbomb.use = (L, dt) => { const K = L.K; if (L.pn == null) { L.pn = 0; L.pt = K.first1; skSnd('rs_snap', .8, L.p); } if (L.hitAt != null && (L.hitAt -= dt) <= 0) { L.hitAt = null; const s = Math.sin(L.yaw), c = Math.cos(L.yaw), d = new THREE.Vector3(s, 0, c); let n = 0; skAgainst(L, K.long + 1, (w, o, p) => { const x = p.x - L.p.x, z = p.z - L.p.z, f = x * s + z * c, a = Math.abs(x * c - z * s); if (f > -.4 && f < K.long + (o.r || .4) && a < K.wide + (o.r || .4)) { n++; skBlow(L, w, o, d, K.dmg, K.push, K.up); } }); if (n) { skSnd('body', .9, L.p, .7, .85); skPow(new THREE.Vector3(L.p.x + s * 2, L.p.y + 1.1, L.p.z + c * 2)); } }
  const T = skNearest(L, K.r); if (T && L.hitAt == null) { const a = Math.atan2(T.p.x - L.p.x, T.p.z - L.p.z); L.yaw += Math.atan2(Math.sin(a - L.yaw), Math.cos(a - L.yaw)) * (1 - Math.exp(-14 * dt)); skMove(L); }
  if ((L.pt -= dt) > 0) return; if (L.pn >= K.punches) { if (L.mine || L.t > K.life - 1) skBreak(L); return; } L.pn++; L.pt = L.pn >= K.punches ? .6 : K.every; L.hitAt = .1; L.X.api.punch(); skSnd('whoosh', .7, L.p, .7, .85); skSnd('rs_squeak', .4, L.p, .6, .75); };
/* a small spiked flash where the glove lands */
function skPow(p) { skShape('star', p, { size: 1.5, t: [.05, .1, .12] }); }

// ---- THE CLUSTER: every small one is a bang of its own, in its own colour
SKK.cluster.use = L => { const K = L.K, A = L.X.api; if (!L.cl) { L.cl = true; skBoom('red', L.p, .55); skSnd('br_glass', .8, L.p); A.onpop = (p, kind) => { A.onpopN = (A.onpopN || 0) + 1; const q = p.clone().multiplyScalar(L.s).applyQuaternion(L.q).add(L.p); skMini(kind, q); skSnd(A.onpopN % 3 ? 'imp_glass' : 'br_glass', .55, q, 1.05, 1.4); if (A.onpopN % 2) skSnd('body', .5, q, 1.1, 1.3); if (L.st !== 'open') return; const C = { ...L, p: q }; skAgainst(C, K.r, (w, o, u) => { const d = new THREE.Vector3(u.x - q.x, 0, u.z - q.z).normalize(); skBlow(C, w, o, d, K.dmg, K.push, 3); }); }; }
  if (A.state === 'DONE') { A.onpop = null; if (L.mine || L.t > K.life) skFold(L, !L.mine); } };
function skMini(k, p) { if (p.distanceTo(player.pos) > 45) return; const M = SKFX.M || {}, C = { red: [M.RED_, 0xd8101e, 0xffe0c0], green: [M.GREEN_, 0x1f8a3c, 0x9be07a], gold: [M.GOLD_, 0xffb21e, 0xfff0b0], blue: [M.BLUE_, 0x2a70e8, 0xf2fbff] }[k]; SKFX.y = Math.max(0, p.y - .15); skCloud(C[0], p, 5, .4, .95, 5, .55, 1); skBits(SKBIT.glass, p, 5, 5, 5, C[1], C[2]); }

// ---- THE NET: whoever is under it when it drops (or walks into it in the first moment) hangs in it till it folds. Held as the ice does it, without the ice
SKK.net.use = (L, dt) => { const K = L.K; L.held ||= new Set(); if (L.t < K.late) skAgainst(L, K.r, (w, o, p) => { if (Math.hypot(p.x - L.p.x, p.z - L.p.z) > K.r || L.held.has(o)) return; L.held.add(o); skSnd('pu_bell', .5, p, 1, 1.3); if (w === 'me') { SACK.skFz = Math.max(SACK.skFz || 0, clock + K.me); return; } o.skNt = o.skFz = clock + K.life - L.t; if (L.mine && w === 'g') hurtGolem(o, K.dmg, new THREE.Vector3(0, .1, 0), p.clone().setY(p.y + 1)); });
  let n = 0; for (const o of L.held) if (o !== player && o.alive !== false && !o.down) { n++; const x = o.pos.x - L.p.x, z = o.pos.z - L.p.z, d = Math.hypot(x, z), m = K.r * .62; if (d > m && o.nsrc == null) { const k = 1 - Math.exp(-6 * dt); o.pos.x += (x / d * m - x) * k; o.pos.z += (z / d * m - z) * k; } } if (L.held.size && !n && L.t > 1 && L.mine) return skFold(L);
  if (n && (L.tug = (L.tug || .5) - dt) <= 0) { L.tug = rand(.35, .9); L.X.api.tug(rand(-1, 1), rand(-1, 1), 1); skSnd('pu_bell', .22, L.p, 1.2, 1.7); } if (!n && L.t > 2.2 && L.mine) skFold(L); };

// ---- THE BODYGUARD: keeps two steps beside his man, goes for whoever comes near, and they go for him
const skOwner = L => { if (L.own === SACK.mine) return player.pos; if (L.own && L.own.bot) return L.own.bot.pos; try { for (const w of netWho()) if (String(w.id) === String(L.own)) return _skCSack.set(w.x, L.p.y, w.z); } catch (e) {} return L.p; };
SKK.guard.use = (L, dt) => { const K = L.K, A = L.X.api, O = skOwner(L).clone(), dO = Math.hypot(O.x - L.p.x, O.z - L.p.z); L.pt = (L.pt || 0) - dt; let T = skNearest(L, K.see); if (T && (Math.hypot(T.p.x - O.x, T.p.z - O.z) > K.leash || dO > K.leash)) T = null;
  if (L.hitAt != null && (L.hitAt -= dt) <= 0) { L.hitAt = null; const s = Math.sin(L.yaw), c = Math.cos(L.yaw), d = new THREE.Vector3(s, 0, c); let n = 0; skAgainst(L, K.reach + .9, (w, o, p) => { if ((p.x - L.p.x) * s + (p.z - L.p.z) * c > 0) { n++; skBlow(L, w, o, d, K.dmg, K.push, K.up); } }); if (n) { skSnd('body', .8, L.p, .75, .9); skPow(new THREE.Vector3(L.p.x + s * 1.3, L.p.y + 1.2, L.p.z + c * 1.3)); } }
  let gx = 0, gz = 0, go = 0; if (T) { gx = T.p.x - L.p.x; gz = T.p.z - L.p.z; go = T.d > K.reach * .8 ? 1 : 0; } else { gx = O.x - L.p.x; gz = O.z - L.p.z; go = dO > K.near ? Math.min(1, (dO - K.near) * .9 + .15) : 0; }
  if (T || go) { const a = Math.atan2(gx, gz); L.yaw += Math.atan2(Math.sin(a - L.yaw), Math.cos(a - L.yaw)) * (1 - Math.exp(-(T ? 12 : 7) * dt)); }
  if (go) { const d = Math.hypot(gx, gz) || 1, m = K.v * go * dt * (L.pt > K.every - .35 ? .25 : 1), ux = gx / d, uz = gz / d; for (const [x, z] of [[ux, uz], [ux, 0], [0, uz]]) { const nx = L.p.x + x * m, nz = L.p.z + z * m; if (!solidAt(_skASack.set(nx + x * .5, L.p.y + .7, nz + z * .5))) { L.p.x = nx; L.p.z = nz; break; } } if ((L.st1 = (L.st1 || 0) - dt) <= 0) { L.st1 = .4; skSnd('br_snow', .25, L.p, 1.1, 1.4); } }
  const y = floorBelow(L.p.x, L.p.z, L.p.y + .7); if (isFinite(y)) L.p.y = y > L.p.y ? damp(L.p.y, y, 16, dt) : Math.max(y, L.p.y - 9 * dt); if (dO > 28 && L.mine || L.p.y < -10) { const f = L.p; f.set(O.x + 1.2, O.y, O.z + 1.2); }
  A.walk(damp(A.wk || 0, go, 8, dt)); A.wk = go; skMove(L); if (T && T.d < K.reach + (T.o.r || .4) && L.pt <= 0) { L.pt = K.every; L.hitAt = .14; A.punch(); skSnd('whoosh', .5, L.p, .8, .95); } };

setTimeout(() => {
  skMark = (f => function (G, kind) { if (kind === 'ice' && G.skNt > clock) return null; return f.apply(this, arguments); })(skMark);
  /* a body goes back on the shelf without the last one's orders */
  skShelf = (f => function (k, X) { if (X.api.onpop) X.api.onpop = null; if (X.api.walk) X.api.walk(0); return f.apply(this, arguments); })(skShelf);
  skBoom = (f => function (k, at, s = 1) { if (k !== 'gift' && k !== 'snow') return f.apply(this, arguments); if (at.distanceTo(player.pos) > 60) return; skFxLoad(); SKFX.age = 0; SKFX.y = at.y; const p = new THREE.Vector3(at.x, at.y + .8, at.z), M = SKFX.M || {}, F = SKFX.f, U = [0, 1, 0];
    if (k === 'gift') { skShape('mint', p, { size: 3 }); skCloud(M.AMBER, p, 8, .8, 1.5, 6, .55, 1); skCloud(M.GOLD_, p, 9, .7, 1.6, 8, .9, 2); if (F) { F.paper(p, U, 3); F.tinsel(p, U, 2.5); } } else { skCloud(M.POWDER, p, 14, .7, 1.6, 7, 1.1, 1); if (F) { F.snow(p, U, 3); F.wood(p, U, 8); } } })(skBoom);
}, 0);
