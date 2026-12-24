// ================================================================ THE FORT GOLEM (the big push, Dec 24): the first BIG enemy from pieces/enemies_big in the live game.
// A children's snow fort by the road. Come near it, or shoot at it, and it stands up: 4.5 m, two shovels for arms. Rare, one at a time, announced; slower than Santa, so running away works.
//   SMASH  both shovels up (0.95 s), down in front of it, a ring of snow round the blow (jump it).   SCOOP  digs in, the gate in its mouth opens (shoot the lantern now), throws a block where he will be.
//   Every hit knocks blocks out; with 7 gone it digs new ones out of the snow (REBUILD), again with the gate open. The lantern behind the gate counts eight times.
// The body stands in its own space: the root is put where he is, its feet are told how fast he moves. Loader, pcEnemy, pcStrike: 12p. It stands where there is clear snow, never at a fixed post. Tunables: FORT. Perf ENEMIES & BOTS: SNOW FORT (santa.pcFort).
const FORT = { on: pcFlag('Fort'), size: 1.33, loot: 9, hp: 40, flinch: 3.5, tough: 2.2, wake: 9, see: 32, speed: 2, turn: 1.5, near: 3.7, far: [6, 17], spawnR: [26, 42], gone: 90, fire: 70, apart: 22, every: 110, lie: 9, big: 12, flyT: 1.17,
  dmg: { smash: 3, ring: 1, block: 2 }, next: 45, list: [], dead: [], pool: [], busy: false, mir: false };
const FTPLAY = { FORT: 'FORT', STAND: 'STAND UP', SHOW: 'REBUILD' }, FTST = ['FORT', 'STAND', 'IDLE', 'WALK', 'ALERT', 'SMASH', 'SCOOP', 'HURT', 'REBUILD'], _ftV = new THREE.Vector3(), _ftE = new THREE.Euler();
async function ftBody() { const X = FORT.pool.pop() || await PCS.make('big-fort-golem'); X.api.flinch = FORT.flinch; X.api.tough = FORT.tough; X.api.play('FORT'); X.api.drive(0, 0); PCS.live.add(X); return X; }
function ftShelf(X) { scene.remove(X.root); PCS.live.delete(X); if (FORT.pool.length < 1) FORT.pool.push(X); else X.dispose(); }
function ftAdd(X, x, z, y) { const G = pcEnemy(X, 'fort', x, z, { hp: FORT.hp, r: 1.15 * FORT.size, h: 3.2 * FORT.size, cy: 1.75 * FORT.size, y }); X.root.scale.setScalar(FORT.size); G.yaw = Math.atan2(player.pos.x - x, player.pos.z - z); G.drop = 1; G.ox = G.pos.x; G.oz = G.pos.z; G.oy = G.yaw; G.ai.wait = 1; X.root.position.copy(G.pos); X.root.rotation.y = G.yaw; X.api.tick(.001); FORT.list.push(G); return G; }
function ftDrop(G) { const i = FORT.list.indexOf(G); if (i >= 0) FORT.list.splice(i, 1); return i >= 0; }
function ftFree(G) { if (G.alive) pcGone(G); if (ftDrop(G)) ftShelf(G.X); }
function ftSnd(G, set, vol, r0, r1) { try { sfxSet(set, vol, r0, r1, G.pos, true); } catch (e) {} }
function ftSnow(p, n, k) { for (let i = 0; i < n; i++) { const a = i / n * 6.283; puff(_ftV.copy(p).clone(), new THREE.Vector3(Math.sin(a) * 3.4 * k, rand(.8, 2.4) * k, Math.cos(a) * 3.4 * k), rand(.45, .8), .3, 1 * k, 0xffffff, 0xdfe8ff, false, .8, 2.4, -1); } }
function ftDie(G) { if (!G.alive) return; pcGone(G); ftDrop(G); if (G.X.api.state !== 'BREAK') G.X.api.play('BREAK'); FORT.dead.push({ X: G.X, t: FORT.lie }); const p = G.pos.clone().setY(G.pos.y + 1.6); for (let i = 0; i < 3; i++) powerBurst(p.clone().add(_ftV.set(rand(-1, 1), rand(-.5, .8), rand(-1, 1))), POWER.per.fodder); if (G.nsrc == null) lootBurst(G.pos.clone().setY(G.pos.y + 1), FORT.loot); /* the good loot */ ftSnow(p, 14, 1.3); ftSnd(G, 'imp_rock', .9, .55, .7); ftSnd(G, 'imp_glass', .5, .8, 1); FORT.next = Math.max(FORT.next, FORT.every); }
/* a blow from the game, turned into the piece's own space */
function ftHurt(G, dmg, push, at) { if (!G.alive) return; const A = G.X.api, R = G.X.root, st = A.state; if (st === 'STAND') return; R.updateMatrixWorld(true); const p = R.worldToLocal(at ? at.clone() : G.pos.clone().setY(G.pos.y + G.cy)), d = _ftV.copy(push).setY(0); if (d.lengthSq() < .001) d.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); d.normalize().applyAxisAngle(Y_UP, -G.yaw);
  A.onSnow = G.pos.y < .3; A.hit(p, d.clone(), Math.min(dmg, FORT.big) * 40 / FORT.hp); G.flash = .15; G.seen = true; G.hp = Math.max(.1, A.life * FORT.hp); ftSnd(G, 'imp_rock', .3, 1.1, 1.4); if (A.state === 'BREAK') ftDie(G); }
const Y_UP = new THREE.Vector3(0, 1, 0);
/* where the thrown block comes down: along his own line, FORT.reach metres out (the piece aims its block at the same place) */
function ftThink(G, dt) { const A = G.X.api, B = G.ai, P = player, st = A.state, dx = P.pos.x - G.pos.x, dz = P.pos.z - G.pos.z, d = Math.hypot(dx, dz), flat = Math.abs(P.pos.y - G.pos.y) < 6, sees = !selecting && !P.down && flat && d < FORT.see; B.wait -= dt; G.state = sees ? 'chase' : 'wander'; B.turn = 0;
  if (st === 'FORT') { if (sees && d < FORT.wake) A.play('STAND UP'); return 0; } if (st === 'BREAK' || st === 'STAND' || st === 'HURT' || st === 'REBUILD' || st === 'SHOW') return 0;
  if (!sees) { if (st === 'WALK') A.play('IDLE'); return 0; }
  const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - G.yaw), Math.cos(Math.atan2(dx, dz) - G.yaw)), slow = st === 'SMASH' ? (A.t < .7 ? .6 : 0) : st === 'SCOOP' ? (A.t < 1.2 ? .8 : 0) : 1; B.turn = clamp(off * 4, -FORT.turn, FORT.turn) * slow; G.yaw += B.turn * dt;
  if (st === 'SCOOP' && A.t < 1.2) A.reach = clamp(d + (P.vel.x * dx + P.vel.z * dz) / (d || 1) * .5, 3, 18) / FORT.size;
  if (st !== 'IDLE' && st !== 'WALK') return 0;
  if (B.wait < 0 && Math.abs(off) < .3) { if (d < FORT.near && P.pos.y - G.pos.y < 3) { A.play('SMASH'); B.did = 0; B.wait = rand(3.2, 4.2); return 0; } if (d > FORT.far[0] && d < FORT.far[1]) { A.play('SCOOP'); B.did = 0; B.wait = rand(3.8, 5.4); return 0; } }
  const go = d > 2.3 * FORT.size; if (go && st === 'IDLE') A.play('WALK'); else if (!go && st === 'WALK') A.play('IDLE'); return go && Math.abs(off) < 1 ? FORT.speed : 0; }
/* what it does to THIS phone's player, for its own and for a mirrored one */
function ftBite(G, dt) { const A = G.X.api, B = G.ai, P = player, st = A.state, t = A.t, s = Math.sin(G.yaw), c = Math.cos(G.yaw), at = x => t >= x && B.t0 < x;
  if (st !== B.st0) { if (st === 'STAND') { ftSnd(G, 'imp_rock', .8, .5, .6); try { tipToast('THE SNOW FORT IS STANDING UP', 2.6); } catch (e) {} } if (st === 'REBUILD') ftSnd(G, 'st_dirt', .8, .5, .7); B.st0 = st; B.t0 = -1; }
  if (st === 'STAND') { G.drop = 0; for (const x of [.8, 1.1, 1.4, 1.7, 2]) if (at(x)) ftSnd(G, 'imp_rock', .45, .7, 1); if (at(2.3)) { ftSnd(G, 'boom', .35, .7, .8); ftSnow(G.pos, 12, 1.2); } }
  if (st === 'SMASH' && at(1.05)) { const p = _ftV.set(G.pos.x + s * 1.9 * FORT.size, G.pos.y + .1, G.pos.z + c * 1.9 * FORT.size).clone(), dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), y = P.pos.y - G.pos.y; ftSnow(p, 16, 1.25); ftSnd(G, 'imp_rock', .9, .5, .65); if (d < 1.45 * FORT.size && y < 2.4 && y > -1) pcStrike(dx || s, dz || c, 11, 5, FORT.dmg.smash); else if (d < 3 * FORT.size && y < .5 && y > -1) pcStrike(dx, dz, 5, 4, FORT.dmg.ring); }
  if (st === 'SCOOP') { if (at(.72)) ftSnd(G, 'st_dirt', .8, .6, .8); if (at(1.27)) { B.fly = { t: 0, x: G.pos.x + s * A.reach * FORT.size, z: G.pos.z + c * A.reach * FORT.size, x0: G.pos.x + s, z0: G.pos.z + c, y: G.pos.y }; ftSnd(G, 'st_dirt', .6, 1, 1.2); } } B.t0 = t;
  const F = B.fly; if (F) { F.t += dt; const u = Math.min(1, F.t / FORT.flyT), x = F.x0 + (F.x - F.x0) * u, z = F.z0 + (F.z - F.z0) * u, y = F.y + 3.2 + 2.6 * F.t - 4.5 * F.t * F.t, dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz); if (!F.did && d < .8 && Math.abs(P.pos.y + .9 - y) < 1.1) F.did = pcStrike(F.x - F.x0, F.z - F.z0, 9, 4, FORT.dmg.block);
    if (u >= 1) { const p = new THREE.Vector3(x, F.y + .2, z); ftSnow(p, 12, 1); try { sfxSet('imp_rock', .7, .8, 1, p, true); } catch (e) {} if (!F.did && d < 1.5 && Math.abs(P.pos.y - F.y) < 1.4) pcStrike(dx || F.x - F.x0, dz || F.z - F.z0, 7, 4, FORT.dmg.block); B.fly = null; } } }
function ftStep(G, dt) { const A = G.X.api, R = G.X.root, mine = G.nsrc == null; G.t += dt; G.flash = Math.max(0, G.flash - dt);
  if (mine) { const v = ftThink(G, dt), k = Math.exp(-7 * dt), kx = G.vel.x * .12 * dt, kz = G.vel.z * .12 * dt; G.vel.x *= k; G.vel.z *= k; G.vel.y = 0; if (v || kx || kz) pcMove(G, Math.sin(G.yaw) * v * dt + kx, Math.cos(G.yaw) * v * dt + kz);
    const y = groundUnder(G.pos.x, G.pos.z, G.pos.y + .9); G.pos.y = y > G.pos.y ? damp(G.pos.y, y, 14, dt) : Math.max(y, G.pos.y - 9 * dt); G.m.rotation.set(0, G.yaw, 0); if (G.pos.y < -20) return ftFree(G); }
  else { _ftE.setFromQuaternion(G.m.quaternion, 'YXZ'); G.yaw = _ftE.y; }
  /* the feet step by how far he really came */
  const mx = (G.pos.x - G.ox) / dt, mz = (G.pos.z - G.oz) / dt, s = Math.sin(G.yaw), c = Math.cos(G.yaw), tr = Math.atan2(Math.sin(G.yaw - G.oy), Math.cos(G.yaw - G.oy)) / dt, k = 1 - Math.exp(-8 * dt); G.vf = (G.vf || 0) + (clamp(mx * s + mz * c, -4, 4) - (G.vf || 0)) * k; G.vs = (G.vs || 0) + (clamp(mx * c - mz * s, -4, 4) - (G.vs || 0)) * k; G.vt = (G.vt || 0) + (clamp(tr, -3, 3) - (G.vt || 0)) * k; G.ox = G.pos.x; G.oz = G.pos.z; G.oy = G.yaw;
  A.drive(Math.abs(G.vs) < .05 ? 0 : G.vs / FORT.size, Math.abs(G.vf) < .05 ? 0 : G.vf / FORT.size, Math.abs(G.vt) < .05 ? 0 : G.vt); R.position.copy(G.pos); R.rotation.y = G.yaw; R.visible = !selecting; const near = G.pos.distanceTo(player.pos), far = near > 24; if (far !== G.far) { G.far = far; A.far(far); }
  /* asleep, a fire burns inside the walls: flames, embers and a thin warm smoke, so it is seen from across the lots */
  if (A.state === 'FORT' && near < FORT.fire && (G.fire = (G.fire || 0) - dt) < 0) { G.fire = .13; const p = new THREE.Vector3(G.pos.x + rand(-.35, .35), G.pos.y + 1.5, G.pos.z + rand(-.35, .35)); puff(p, new THREE.Vector3(rand(-.25, .25), rand(1.8, 3), rand(-.25, .25)), rand(.8, 1.2), 1.5, .25, 0xffc060, 0xff5a14, true, .9, .6, .5);
    if (Math.random() < .35) puff(p.clone().setY(p.y + 1.6), new THREE.Vector3(rand(-.3, .5), rand(1.6, 2.2), rand(-.3, .3)), rand(2.6, 3.4), .7, 2.6, 0xffb070, 0xb4a4cc, false, .8, .3, .3); }
  A.tick(Math.min(.05, dt)); ftBite(G, dt); if (mine && A.state === 'BREAK') ftDie(G); }
/* clear ground for the whole ring of blocks, out of the calm around the start, away from other pieces */
function ftSpot() { const P = player.pos; for (let i = 0; i < 24; i++) { const a = rand(0, 6.283), r = rand(...FORT.spawnR), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, y = groundUnder(x, z, 40); if (y > .3 || quietAt(x, z) || (NET.on && NET.coop && !netMineAt(x, z)) || golems.some(G => G.piece && Math.hypot(G.pos.x - x, G.pos.z - z) < FORT.apart)) continue; let ok = !golemBlocked(x, y + .5, z); for (let q = 0; ok && q < 8; q++) for (const w of [1.4, 2.8]) if (golemBlocked(x + Math.sin(q * .785) * w, y + .5, z + Math.cos(q * .785) * w)) { ok = false; break; } if (ok) return [x, z]; } return null; }
function ftWanted() { return FORT.on && !NOROB.on && ENEMY.on && !selecting && !player.down && GF.kind === 'flat' && player.pos.y < 200 && !NET.match && !NET.vs && !/[?&]sb=/.test(location.search); }
async function ftPlace(x, z, y) { if (FORT.busy) return; FORT.busy = true; try { const X = await ftBody(); if (!FORT.on || selecting) ftShelf(X); else ftAdd(X, x, z, y); } catch (e) { pcErr('fort', e); FORT.next = 90; } FORT.busy = false; }
function ftTick(dt) { for (const G of FORT.list.slice()) { if (!G.alive || (G.nsrc == null && G.pos.distanceTo(player.pos) > FORT.gone)) { ftFree(G); continue; } ftStep(G, Math.max(.001, dt)); }
  if ((FORT.next -= dt) < 0) { FORT.next = 3; if (!FORT.busy && !FORT.list.length && ftWanted()) { const s = ftSpot(); if (s) ftPlace(...s); } } }
function ftDeadTick(dt) { for (let i = FORT.dead.length - 1; i >= 0; i--) { const D = FORT.dead[i]; D.t -= dt; D.X.api.tick(Math.min(.05, dt)); if (D.t <= 0) { FORT.dead.splice(i, 1); ftShelf(D.X); } } }

// ---- co-op: the owner sends [state, how far the block flies]; a mirror plays it and hurts the player of its own phone
function ftOut(G) { const s = G.X.api.state; return [Math.max(0, FTST.indexOf(s === 'SHOW' ? 'REBUILD' : s)), Math.round(G.X.api.reach * 10) / 10]; }
function ftIn(G, hp, o) { const A = G.X.api; if (A.state === 'BREAK' || !Array.isArray(o)) return; const st = FTST[o[0]] || 'IDLE', had = A.life * FORT.hp; if (hp < had - .4 && A.state !== 'FORT' && A.state !== 'STAND') { const was = A.state; A.hit(new THREE.Vector3(0, 1.2, .7), new THREE.Vector3(0, 0, -1), Math.min(had - hp, had - .5) * 40 / FORT.hp); if (A.state === 'BREAK') return; if (A.state !== was) A.play(FTPLAY[st] || st); }
  G.hp = Math.max(.1, hp); A.reach = o[1] || 8; if (G.si !== o[0]) { G.si = o[0]; if (st !== 'FORT') G.drop = 0; if (A.state !== st) A.play(FTPLAY[st] || st); } }
function ftMirror(src, e) { if (!FORT.on || FORT.mir) return null; FORT.mir = true; ftBody().then(X => { FORT.mir = false; const k = src + '|' + e[0]; if (NET.mir.has(k) || !NET.on) return ftShelf(X); const G = ftAdd(X, e[2], e[4], e[3] + 1); G.nnid = e[0]; G.nsrc = src; G.hp = e[9]; NET.mir.set(k, G); }).catch(er => { FORT.mir = false; pcErr('fort mirror', er); }); return null; }

/* after 12p has put its own hooks in: ours answer only for the fort */
setTimeout(() => { const mine = G => !!G && G.piece === 'fort';
  hurtGolem = (f => function (G, dmg, push, at) { if (!mine(G)) return f.apply(this, arguments); if (NET.coop && netCoopHurt(G, dmg, push, at)) return; try { ftHurt(G, dmg, push || new THREE.Vector3(), at); } catch (e) { pcErr('fort hurt', e); } })(hurtGolem);
  removeGolem = (f => function (G) { if (mine(G)) { if (G.nsrc != null && G.X.api.life < .12) return ftDie(G); return ftFree(G); } return f.apply(this, arguments); })(removeGolem);
  updateGolems = (f => function (dt) { const r = f.apply(this, arguments); if (!skTurn.sub) try { ftTick(Math.min(.1, dt)); } catch (e) { pcErr('fort tick', e); } return r; })(updateGolems);
  netMirSpawn = (f => function (src, e) { return e[1] === 'p:fort' ? ftMirror(src, e) : f.apply(this, arguments); })(netMirSpawn);
  pcNetOut = (f => function (G) { return mine(G) ? ftOut(G) : f.apply(this, arguments); })(pcNetOut);
  pcNetIn = (f => function (G, hp, o) { return mine(G) ? ftIn(G, hp, o) : f.apply(this, arguments); })(pcNetIn);
  update = (f => function (dt) { const r = f.apply(this, arguments); try { ftDeadTick(Math.min(.1, dt || 0)); } catch (e) { pcErr('fort dead', e); } return r; })(update);
  if (window.JAX) window.JAX.fort = { FORT, place: ftPlace, spot: ftSpot, free: ftFree, out: ftOut, in: ftIn };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SNOW FORT (big new enemy, rare): ' + (FORT.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FORT.on = !FORT.on; try { localStorage.setItem('santa.pcFort', FORT.on ? '1' : '0'); } catch (er) {} if (!FORT.on) for (const G of FORT.list.slice()) ftFree(G); l(); }); perfRow('ENEMIES & BOTS', b); }, 0);
