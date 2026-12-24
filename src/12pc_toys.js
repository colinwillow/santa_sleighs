// ================================================================ WIND-UP TOYS (the big push, Dec 24): Biting Jack, the mouse parade, the humming top and the rocking horse in the live game.
// The loader, pcEnemy, pcStrike and the driller are 12p. The THINKING is pieces/enemies_toys/_lib/brain.js, the very file the arena plays with: what is tuned there is tuned here.
//   * one Fight for everything this phone runs (own bodies think, mirrors only show and hurt). Walls, steps and slopes come from the game: tsWalls / tsGround.
//   * every body stands at ground 0 while it is thought about and is lifted to its street afterwards, so the piece never knows about hills.
//   * co-op: the owner's snapshot carries 'p:<kind>' and [state, x, z] (x, z = where Jack's leap comes down); a mirror plays the state and hurts the player of its own phone.
// Tunables: TOYS + TOYS.kind. Perf ENEMIES & BOTS: WIND-UP TOYS ON / OFF (santa.pcToys).
const TOYS = { on: pcFlag('Toys'), first: 16, every: 32, see: 20, keep: 27, gone: 85, high: 3, apart: 24, lie: 7,
  /* hp = pistol hits on a spot that is not weak; again / dmg: what differs from the arena, where Santa has other numbers */
  kind: { jack: { id: 'toy-jack', hp: 13, r: .62, h: 1.9, cy: .95 }, mice: { id: 'toy-mice', hp: 12, r: 1.5, h: .9, cy: .45, swarm: { dmg: 1, again: 1.3 }, drum: .55 }, top: { id: 'toy-top', hp: 10, r: .72, h: 1.5, cy: .7 }, horse: { id: 'toy-horse', hp: 18, r: .85, h: 2, cy: 1 } },
  party: [['jack'], ['mice'], ['top'], ['horse'], ['jack', 'top']], turn: Math.floor(Math.random() * 5), next: 16, list: [], dead: [], pool: {}, busy: 0, lib: null, fight: null, marks: null, high0: 0 };
const _toyV = new THREE.Vector3(), _toyE = new THREE.Euler(), tsMine = k => typeof k === 'string' && k in TOYS.kind;
const tsShut = (G, x, z) => golemBlocked(x, G.pos.y + .5, z);
/* where a jump over the snow ends: as far as the way is free */
function tsReach(G, x, z) { const dx = x - G.pos.x, dz = z - G.pos.z, d = Math.hypot(dx, dz), n = Math.ceil(d / .4); let k = 0; for (let i = 1; i <= n; i++) { if (tsShut(G, G.pos.x + dx * i / n, G.pos.z + dz * i / n)) break; k = i / n; } return [G.pos.x + dx * k, G.pos.z + dz * k]; }
/* the brain's fence, with the city as the fence: gives back which way the wall looks, so the horse stops at it and the top bounces off it */
function tsWalls(f, r) { const G = f.G; if (!G) return null; const ox = G.pos.x, oz = G.pos.z, pad = Math.max(0, Math.min(r, .8) - GOLEM.half); let n = null; if (tsShut(G, ox, oz)) return null;
  const sx = Math.sign(f.x - ox), sz = Math.sign(f.z - oz); if (sx && tsShut(G, f.x + sx * pad, oz)) { f.x = ox; n = [-sx, 0]; } if (sz && tsShut(G, f.x, f.z + sz * pad)) { f.z = oz; n = [0, -sz]; } return n; }
async function tsLib() { if (TOYS.fight) return; const [B, Y] = await Promise.all([import(PCS.url('enemies_toys/_lib/brain.js')), import(PCS.url('enemies_toys/_lib/yard.js'))]); TOYS.lib = B; const F = new B.Fight({ half: null, blocks: [], max: 2 }), think = F.think, hurt = F.hurt, back = F.back, ahead = F.ahead;
  F.fence = tsWalls; F.ahead = function (f, ...a) { const [x, z] = ahead.call(this, f, ...a); return tsReach(f.G, x, z); };
  /* a copy of somebody else's body: its owner thinks, here it only goes where it is told */
  F.think = function (f, dt, people) { if (f.G.nsrc != null) return tsFollow(f, dt); return think.call(this, f, dt, people); };
  F.back = function (f, ...a) { if (f.G.nsrc == null) return back.call(this, f, ...a); };
  /* heights are counted from the street he stands on. A far player (ghost) is hurt on his own phone */
  F.hurt = function (f, dt, people) { const y = player.pos.y - f.G.pos.y; return hurt.call(this, f, dt, people.filter(q => !q.ghost).map(q => ({ ...q, y }))); };
  const g = new THREE.Group(); scene.add(g); TOYS.marks = { g, T: new Y.Things(g) }; TOYS.fight = F; }
async function tsBody(kind) { await tsLib(); const X = (TOYS.pool[kind] ||= []).pop(); if (X) { X.api.renew(); PCS.live.add(X); return X; } const N = await PCS.make(TOYS.kind[kind].id); N.root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return N; }
function tsShelf(kind, X) { scene.remove(X.root); PCS.live.delete(X); const P = TOYS.pool[kind] ||= []; if (P.length < 1) P.push(X); else X.dispose(); }
function tsAdd(X, kind, x, z, y) { const K = TOYS.kind[kind], G = pcEnemy(X, kind, x, z, { ...K, y }); X.root.position.y = 0; const f = TOYS.fight.add(X.api, K.id, { x: G.pos.x, z: G.pos.z, yaw: G.yaw }), D = TOYS.lib.FOES[K.id]; f.G = G; G.foe = f; G.vy = 0;
  /* his health in this game's hits; the mice bite with this game's numbers */
  f.D = { ...D, health: K.hp, power: 0 }; f.count = K.hp; if (K.drum) X.api.tune.drum = K.drum; if (K.swarm) f.D.moves = { SWARM: { ...D.moves.SWARM, hits: D.moves.SWARM.hits.map(h => ({ ...h, ...K.swarm })) } }; TOYS.list.push(G); return G; }
function tsDrop(G) { const i = TOYS.list.indexOf(G); if (i >= 0) TOYS.list.splice(i, 1); if (G.foe) TOYS.fight.remove(G.foe); }
/* out of the world without a death */
function tsFree(G) { if (G.alive) pcGone(G); if (!TOYS.list.includes(G)) return; tsDrop(G); tsShelf(G.piece, G.X); }
function tsDie(G) { if (!G.alive) return; pcGone(G); tsDrop(G); if (G.X.api.state !== 'BREAK') G.X.api.play('BREAK'); TOYS.dead.push({ X: G.X, kind: G.piece, t: TOYS.lie }); powerBurst(G.pos.clone().setY(G.pos.y + 1), POWER.per.fodder); try { robotSfx('death', G.pos, { who: 'D', force: true }); } catch (e) {} shk('misc', .15); if (!TOYS.list.length) TOYS.next = Math.max(TOYS.next, TOYS.every); }
/* a blow from the game. Points come in on his street, the piece thinks at ground 0 */
function tsHurt(G, dmg, push, at) { if (!G.alive) return; const f = G.foe, A = G.X.api, R = G.X.root, y = R.position.y, d = _toyV.copy(push).setY(0); if (d.lengthSq() < .001) d.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); const dir = d.normalize().clone(), p = at ? at.clone() : G.pos.clone().setY(G.pos.y + G.cy); p.y -= y; R.position.y = 0; R.updateMatrixWorld(true);
  dmg = Math.min(dmg, 99); if (A.targets) { /* the parade: the mouse that was hit, or for a blast the nearest few */ const L = A.targets().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), n = dmg >= 90 ? 99 : dmg >= 3 ? 3 : 1; for (const m of L.slice(0, n)) if (A.state !== 'BREAK') TOYS.fight.hit(f, new THREE.Vector3(m.x, m.y, m.z), dir, dmg); }
  else TOYS.fight.hit(f, p, dir, dmg);
  R.position.y = y; R.updateMatrixWorld(true); TOYS.fight.shove(f, dir.x * 1.6, dir.z * 1.6); G.flash = .15; G.seen = true; G.hp = Math.max(.1, A.life * G.foe.D.health);
  if (dmg >= 90 || f.dead || A.state === 'BREAK') tsDie(G); else try { robotSfx('hurt', G.pos, { who: 'D' }); } catch (e) {} }

// ---- co-op
const tsStates = A => A.moves.filter(m => m !== 'BREAK');
function tsOut(G) { const A = G.X.api, s = G.foe.spot; return [Math.max(0, tsStates(A).indexOf(A.state)), ...(s ? [r3(s.x), r3(s.z)] : [])]; }
function tsIn(G, hp, o) { const A = G.X.api, f = G.foe; if (A.state === 'BREAK' || !Array.isArray(o)) return; const st = tsStates(A)[o[0]] || 'IDLE', had = A.life * f.D.health;
  /* it sheds the same parts as its health falls */
  if (hp < had - .5 && A.state !== 'ATTACK') { const R = A.targets ? A.targets().pop() : null, y = G.X.root.position.y; G.X.root.position.y = 0; G.X.root.updateMatrixWorld(true); const was = A.state; A.hit(R ? new THREE.Vector3(R.x, R.y, R.z) : new THREE.Vector3(G.pos.x, G.cy, G.pos.z), new THREE.Vector3(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)), Math.min(had - hp, had - .6) * f.D.own / f.D.health); G.X.root.position.y = y; if (A.state !== 'BREAK' && A.state !== was && was === st) A.play(st); }
  G.hp = Math.max(.1, hp); if (A.leapTo && o.length > 2) { A.leapTo(o[1], o[2]); f.goal = [o[1], o[2]]; }
  if (G.si !== o[0]) { G.si = o[0]; if (A.state !== st) A.play(st); const M = Object.entries(f.D.moves).find(([, m]) => m.play === st); f.had.clear(); f.prev = []; f.crackAt = null; f.moveT = 0; f.move = M ? M[0] : null; f.mode = M ? 'DO' : 'ROAM'; f.goal = null; } }
function tsFollow(f, dt) { const G = f.G, L = f.piece.L, S = f.D.moves[f.move]?.spot; f.x = G.pos.x; f.z = G.pos.z; f.yaw = G.yaw; f.moveT += dt; f.piece.drive(f.x, f.z, f.yaw); if (L) { L.x = f.x; L.z = f.z; } if (f.piece.foot && f.mode === 'DO' && !f.piece.aloft) { /* Jack stands where he hopped to last: during a move he has to stand where his owner's does */ const F = f.piece.foot, k = 1 - Math.exp(-8 * dt); F[0] += (f.x - F[0]) * k; F[1] += (f.z - F[1]) * k; } f.spot = S && f.goal && f.moveT > S.at && f.moveT < S.land ? { x: f.goal[0], z: f.goal[1], r: S.r, k: (f.moveT - S.at) / (S.land - S.at) } : null; if (f.piece.hunt) f.piece.hunt(player.pos.x, player.pos.z, dt); }
function tsMirror(src, e) { const kind = e[1].slice(2); if (!TOYS.on || TOYS.mir) return null; TOYS.mir = 1; tsBody(kind).then(X => { TOYS.mir = 0; const k = src + '|' + e[0]; if (NET.mir.has(k) || !NET.on) return tsShelf(kind, X); const G = tsAdd(X, kind, e[2], e[4], e[3] + 1); G.nnid = e[0]; G.nsrc = src; G.hp = e[9]; NET.mir.set(k, G); }).catch(er => { TOYS.mir = 0; pcErr('toy mirror', er); }); return null; }

// ---- every frame
function tsPeople() { const P = player, L = []; if (!P.down && !selecting) L.push({ id: 'me', x: P.pos.x, y: 0, z: P.pos.z, vx: P.vel.x, vz: P.vel.z, r: .35, h: P.pos.y }); if (NET.on && NET.coop && NET.myId != null) for (const w of netWho()) if (w.id !== String(NET.myId)) { const B = NET.peers[w.id]?.buf, b = B && B[B.length - 1]; if (b) L.push({ id: w.id, x: w.x, y: 0, z: w.z, vx: 0, vz: 0, r: .35, h: b.P[1], ghost: 1 }); } return L; }
function tsTick(dt) { const F = TOYS.fight; for (const G of TOYS.list.slice()) if (!G.alive || (G.nsrc == null && G.pos.distanceTo(player.pos) > TOYS.gone) || G.pos.y < -20 || (G.pos.y > 500 && typeof PLC !== 'undefined' && !PLC.cur)) tsFree(G);
  if ((TOYS.next -= dt) < 0) { TOYS.next = 3; if (!TOYS.busy && !TOYS.list.length && tsWanted()) { const s = drillSpot(); if (s && !DRILL.list.some(D => Math.hypot(D.pos.x - s[0], D.pos.z - s[1]) < TOYS.apart)) tsParty(TOYS.party[TOYS.turn++ % TOYS.party.length], ...s); } }
  if (!F || !TOYS.list.length) { if (TOYS.marks) TOYS.marks.g.visible = false; return; }
  const all = tsPeople(); let near = 1e9; for (const G of TOYS.list) { near = Math.min(near, G.pos.distanceTo(player.pos)); G.X.root.position.y = 0; G.flash = Math.max(0, G.flash - dt); if (G.nsrc != null) { _toyE.setFromQuaternion(G.m.quaternion, 'YXZ'); G.yaw = _toyE.y; }
    /* blasts and blows push him through the game's own G.vel */
    else if (G.vel.lengthSq() > .04) { F.shove(G.foe, G.vel.x * .35, G.vel.z * .35); G.vel.set(0, 0, 0); } }
  /* whom they know of: near enough, on the same level */
  const seen = all.filter(q => TOYS.list.some(G => Math.abs(q.h - G.pos.y) < TOYS.high && Math.hypot(q.x - G.pos.x, q.z - G.pos.z) < (G.seen ? TOYS.keep : TOYS.see)));
  /* nobody has met them for a while: gone, the next party comes somewhere else */
  TOYS.alone = seen.length || near < 30 ? 0 : (TOYS.alone || 0) + dt; if (TOYS.alone > 35) { TOYS.alone = 0; for (const G of TOYS.list.slice()) if (G.nsrc == null) tsFree(G); return; }
  /* far off everything runs in half steps: cheaper, nobody sees it */
  TOYS.acc = (TOYS.acc || 0) + dt; const skip = near > 38 && (TOYS.skip = !TOYS.skip); if (!skip) { for (const e of F.tick(Math.min(.05, TOYS.acc), seen)) tsEvent(e); TOYS.acc = 0; }
  /* nobody seen: they stroll, roughly to where Santa is, with pauses */
  if (!seen.length) for (const G of TOYS.list) if (G.nsrc == null && (G.strollT = (G.strollT || 0) - dt) < 0) { const f = G.foe; G.strollT = rand(3, 8); if (f.goto && Math.random() < .3) { f.goto = null; continue; } /* no headway since the last time: a wall is in the way, so anywhere else */ const lost = f.goto && G.was && Math.hypot(G.pos.x - G.was[0], G.pos.z - G.was[1]) < 2; G.was = [G.pos.x, G.pos.z]; const a = rand(0, 6.28), r = lost ? 14 : rand(4, 14), o = lost ? G.pos : player.pos, dx = o.x + Math.sin(a) * r - G.pos.x, dz = o.z + Math.cos(a) * r - G.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, rand(8, 16) / d); f.goto = [G.pos.x + dx * k, G.pos.z + dz * k]; }
  for (const G of TOYS.list.slice()) { const f = G.foe; if (G.nsrc == null) { if (f.dead || G.X.api.state === 'BREAK') { tsDie(G); continue; } G.seen = seen.length > 0; G.state = G.seen ? 'chase' : 'wander'; G.pos.x = f.x; G.pos.z = f.z; G.yaw = f.yaw; G.m.rotation.set(0, G.yaw, 0); const y = groundUnder(G.pos.x, G.pos.z, G.pos.y + .7); G.pos.y = y > G.pos.y ? damp(G.pos.y, y, 14, dt) : Math.max(y, G.pos.y - 9 * dt); G.hp = Math.max(.1, G.X.api.life * f.D.health); }
    G.X.root.position.y = G.pos.y; G.X.root.visible = !selecting; }
  const M = TOYS.marks, k = F.marks()[0]; M.g.visible = true; if (k) M.g.position.y = groundUnder(k.x, k.z, player.pos.y + 1.5) + .02; M.T.draw(F, { slowT: 0 }, dt, () => {}); }
function tsEvent(e) { const G = e.foe && e.foe.G; if (!G) return; if (e.type === 'hit' && e.to.id === 'me') { const [x, z] = e.push, p = Math.hypot(x, z); pcStrike(x, z, Math.min(p, 11), p > 9 ? 5 : 3.5, Math.max(1, e.dmg)); } else if (e.type === 'warn') try { robotSfx('alert', G.pos, { who: 'D' }); } catch (er) {} }
function tsWanted() { return TOYS.on && !NOROB.on && ENEMY.on && !selecting && !player.down && GF.kind === 'flat' && player.pos.y < 200 && !NET.match && !NET.vs && !/[?&]sb=/.test(location.search); }
async function tsParty(kinds, x, z, y) { if (TOYS.busy) return; TOYS.busy = 1; try { for (const [i, k] of kinds.entries()) { const X = await tsBody(k); if (!TOYS.on || selecting) { tsShelf(k, X); break; } tsAdd(X, k, x + i * 2.4, z + i * .8, y); await new Promise(r => setTimeout(r, 300)); } } catch (e) { pcErr('toys', e); TOYS.next = 60; } TOYS.busy = 0; }
/* for a place (12pa): one toy at this spot. toyPlace('jack', x, z, y) */
function toyPlace(kind, x, z, y) { return TOYS.on && tsMine(kind) ? tsParty([kind], x, z, y) : null; }
function tsDeadTick(dt) { for (let i = TOYS.dead.length - 1; i >= 0; i--) { const D = TOYS.dead[i]; D.t -= dt; D.X.api.tick(Math.min(.05, dt)); if (D.t <= 0) { TOYS.dead.splice(i, 1); tsShelf(D.kind, D.X); } } }

/* after 12p has put its own hooks in: ours answer only for our kinds and pass everything else on */
setTimeout(() => {
  hurtGolem = (f => function (G, dmg, push, at) { if (!G || !tsMine(G.piece)) return f.apply(this, arguments); if (NET.coop && netCoopHurt(G, dmg, push, at)) return; try { tsHurt(G, dmg, push || new THREE.Vector3(), at); } catch (e) { pcErr('toy hurt', e); } })(hurtGolem);
  removeGolem = (f => function (G) { if (G && tsMine(G.piece)) return tsFree(G); return f.apply(this, arguments); })(removeGolem);
  updateGolems = (f => function (dt) { const r = f.apply(this, arguments); if (!skTurn.sub) try { tsTick(Math.min(.1, dt)); } catch (e) { pcErr('toy tick', e); } return r; })(updateGolems);
  netMirSpawn = (f => function (src, e) { return typeof e[1] === 'string' && e[1].startsWith('p:') && tsMine(e[1].slice(2)) ? tsMirror(src, e) : f.apply(this, arguments); })(netMirSpawn);
  pcNetOut = (f => function (G) { return tsMine(G.piece) ? tsOut(G) : f.apply(this, arguments); })(pcNetOut);
  pcNetIn = (f => function (G, hp, o) { return tsMine(G.piece) ? tsIn(G, hp, o) : f.apply(this, arguments); })(pcNetIn);
  update = (f => function (dt) { const r = f.apply(this, arguments); try { tsDeadTick(Math.min(.1, dt || 0)); } catch (e) { pcErr('toy dead', e); } return r; })(update);
  if (window.JAX) window.JAX.toys = { TOYS, place: toyPlace, party: tsParty, free: tsFree, add: tsAdd, body: tsBody, out: tsOut, in: tsIn, spot: drillSpot };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'WIND-UP TOYS (new enemies): ' + (TOYS.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TOYS.on = !TOYS.on; try { localStorage.setItem('santa.pcToys', TOYS.on ? '1' : '0'); } catch (er) {} if (!TOYS.on) for (const G of TOYS.list.slice()) tsFree(G); l(); }); perfRow('ENEMIES & BOTS', b); }, 0);
