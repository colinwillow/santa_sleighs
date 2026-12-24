// ================================================================ PCS (the big push, Dec 23) -- brings a piece from pieces/ (what showroom.html shows) into the live game.
// How to bring your own: docs/areas/integration.md. This part is the LOADER plus the enemies made from pieces; places are in 12pa.
//   PCS.make(id, opts)  -> { id, api, root, S, dispose() }: the module is fetched the first time it is needed, never at boot
//   PCS.lit(root)       -> the characters' self-light on the piece (12zy class 'prop'), so it reads at night like everything else that matters
// A piece never touches the game: this file turns its hit / solids / state into the game's own (golems, STATIC, player.hitDmg). Perf ENEMIES & BOTS: TIN DRILLERS (santa.pcDriller).
const pcFlag = k => { try { return localStorage.getItem('santa.pc' + k) !== '0'; } catch (e) { return true; } };
const PCS = { list: null, mods: new Map(), live: new Set(), err: 0, ms: 0,
  /* a phone gets the honest LOW version: fewer triangles, no ink pass */
  q: (() => { try { const v = localStorage.getItem('santa.pcq'); if (v) return v; return matchMedia('(pointer: coarse)').matches ? 'LOW' : 'HIGH'; } catch (e) { return 'LOW'; } })(),
  url: p => new URL('./pieces/' + p, location.href).href,
  async index() { return PCS.list ||= await fetch(PCS.url('index.json') + '?v=' + BUILD).then(r => { if (!r.ok) throw new Error('pieces/index.json ' + r.status); return r.json(); }); },
  async mod(id) { if (PCS.mods.has(id)) return PCS.mods.get(id); const m = PCS.index().then(l => { const p = l.find(x => x.id === id); if (!p) throw new Error('no piece ' + id); return import(PCS.url(p.dir + '/index.js')).then(M => ({ M, p })); }); PCS.mods.set(id, m); m.catch(() => PCS.mods.delete(id)); return m; },
  /* rest: a place awaits it between its steps, so a long build is cut into frames. gap = the longest step without a rest (ms) */
  rest() { let t = performance.now(), f = null; return f = () => { const d = performance.now() - t; f.gap = Math.max(f.gap, d); f.sum += d; if (d < 7) { f.sum -= d; return; } return new Promise(k => { let done = false; const go = () => { if (done) return; done = true; t = performance.now(); k(); }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); }); }, f.gap = 0, f.sum = 0, f; },
  async make(id, o = {}) { const { M, p } = await PCS.mod(id), t0 = performance.now(), api = await M.make({ showroom: false, quality: PCS.q, time: 'NIGHT', renderer, camera, ...o }); if (o.rest) o.rest(); PCS.clean(api.root); PCS.ms = Math.max(PCS.ms, performance.now() - t0);
    const X = { id, api, root: api.root, S: p.size, dispose() { scene.remove(X.root); PCS.live.delete(X); try { api.dispose && api.dispose(); } catch (e) { pcErr('dispose ' + id, e); } } }; if (api.ownLight) PCS.dim(X.root, o.dim || api.dim || .88); else PCS.lit(X.root); PCS.live.add(X); return X; },
  /* a place with its own light is painted for the showroom; the game's glow pass adds to it, so its lit surfaces are turned down a little */
  dim(root, k) { const seen = new Set(); root.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) { if (seen.has(m) || !(m.isMeshStandardMaterial || m.isMeshToonMaterial || m.isMeshLambertMaterial)) continue; seen.add(m); const f = m.onBeforeCompile, c = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { f && f.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= ${k.toFixed(3)};\n#include <opaque_fragment>`); }; m.customProgramCacheKey = function () { return (c ? c.call(this) : '') + '|pd' + k; }; m.needsUpdate = true; } }); },
  /* our own things never get Cyanide's cyan / pink paint splashes (03c ACCENT) */
  clean(root) { root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) m.userData.noAccent = 1; }); },
  lit(root) { root.traverse(o => { if (o.isMesh || o.isInstancedMesh) for (const m of [].concat(o.material)) try { slPatch(m, 'prop'); } catch (e) {} }); } };
function pcErr(w, e) { if (++PCS.err < 6) console.warn('[pieces] ' + w, e); }

// ---- A PIECE AS AN ENEMY. The proxy G sits in `golems` like the robot's and the kasa's, so bullets, blades, blasts, aim assist, the minimap and co-op find it. Its body (X.root) stays at the
// world's origin and is told where to stand; G.m is an empty group the net code can move. think(G, dt, mine): the brain; mine = false on a mirror (its owner thinks, this phone only shows + feels it)
function pcEnemy(X, kind, x, z, o) { const m = new THREE.Group(); m.position.set(x, groundUnder(x, z, o.y ?? 40), z); scene.add(m, X.root);
  const G = { m, body: m, rig: null, pos: m.position, vel: new THREE.Vector3(), yaw: rand(0, 6.28), hp: o.hp, alive: true, cd: 1, state: 'wander', t: 0, drop: 0, flash: 0, grounded: true, r: o.r, h: o.h, cy: o.cy, piece: kind, X, ai: { n: 0, wait: 1 } };
  /* a body that walks inside its own root: its bounds have to walk too, or it is culled as if it stood at the world's origin */
  G.balls = []; X.root.traverse(q => { if (q.isSkinnedMesh && q.boundingSphere) G.balls.push(q.boundingSphere); }); golems.push(G); return G; }
function pcGone(G) { G.alive = false; scene.remove(G.m); const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1); }
/* he slides along walls; true = something stopped him */
function pcMove(G, dx, dz) { let hit = false; if (!golemBlocked(G.pos.x + dx, G.pos.y + .5, G.pos.z)) G.pos.x += dx; else hit = true; if (!golemBlocked(G.pos.x, G.pos.y + .5, G.pos.z + dz)) G.pos.z += dz; else hit = true; return hit; }
/* a blow on this phone's player: the shove, the flinch, the damage, as the mech's */
function pcStrike(dx, dz, push, up, dmg) { const P = player, d = Math.hypot(dx, dz) || 1; if (P.kd || P.down || P.hitT > .2) return false; P.vel.x += dx / d * push; P.vel.z += dz / d * push; P.vel.y = Math.max(P.vel.y, up); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, dmg); shk('hurt', .25); sfxThud(); return true; }

// ---- THE TIN DRILLER (toy-driller). In pairs. Lunge = a line he cannot leave; floor drill = a crack that runs forward (jump it); after a few of those his spring runs down until the other one winds him.
const DRILL = { on: pcFlag('Driller'), hp: 10, see: 19, seeIn: 36, speed: 1.9, near: 3.1, far: 7.5, turn: 2.6, spent: 3, down: 8, cap: 2, spawnR: [30, 44], goneR: 85, every: 25, dmg: { lunge: 2, crack: 1 }, list: [], dead: [], pool: [], busy: false, next: 6, lib: null };
async function drillBody() { const X = DRILL.pool.pop(); if (X) { X.api.play('IDLE'); PCS.live.add(X); return X; } DRILL.lib ||= await import(PCS.url('enemies_toys/_lib/toy.js')); return PCS.make('toy-driller'); }
function drillAdd(X, x, z, y) { const G = pcEnemy(X, 'driller', x, z, { hp: DRILL.hp, r: .62, h: 2.2, cy: 1.15, y }); X.api.play('WALK'); X.api.drive(G.pos.x, G.pos.z, G.yaw, true); G.ai.wait = rand(.4, 1.6); G.ai.dir = rand(0, 6.28); DRILL.list.push(G); return G; }
/* the point behind his back where the comrade stands to turn the key */
const drillBack = G => { const s = Math.sin(G.yaw), c = Math.cos(G.yaw); return [G.pos.x + .4 * c - 1.2 * s, G.pos.z - .4 * s - 1.2 * c]; };
function drillTurn(G, a, dt) { const d = Math.atan2(Math.sin(a - G.yaw), Math.cos(a - G.yaw)); G.yaw += clamp(d, -DRILL.turn * dt, DRILL.turn * dt); return Math.abs(d); }
function drillThink(G, dt) { const A = G.X.api, B = G.ai, P = player, st = A.state, dx = P.pos.x - G.pos.x, dz = P.pos.z - G.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); let want = 0;
  const sees = d < (typeof PLC !== "undefined" && plcHere() ? DRILL.seeIn : DRILL.see) && Math.abs(P.pos.y - G.pos.y) < 5 && !selecting && !P.down; G.state = sees ? 'chase' : 'wander'; B.wait -= dt;
  if (st === 'RUN DOWN') { B.downT = (B.downT || 0) + dt; if (B.downT > DRILL.down) { B.downT = 0; B.n = 0; A.windFrom(.3); A.play('WIND UP'); } return 0; } B.downT = 0;
  if (st === 'WIND UP' || st === 'HURT' || st === 'ATTACK' || st === 'FLOOR DRILL' || st === 'ALERT') return 0;
  /* a comrade has run down: go behind him and wind. One hit on the winder before the third click and it was for nothing */
  if (st === 'CRANK') { const C = B.wind; if (!C || !C.alive) { A.play('WALK'); B.wind = null; return 0; } drillTurn(G, C.yaw, dt); if ((B.crankT += dt) > 2.5) { C.ai.n = 0; A.play('WALK'); B.wind = null; B.wait = .5; } return 0; }
  if (B.wind && !(B.wind.alive && B.wind.X.api.state === 'RUN DOWN')) B.wind = null;
  if (!B.wind) for (const C of DRILL.list) if (C !== G && C.alive && C.nsrc == null && C.X.api.state === 'RUN DOWN' && C.pos.distanceTo(G.pos) < 16) B.wind = C;
  if (B.wind) { const C = B.wind, [bx, bz] = drillBack(C), ex = bx - G.pos.x, ez = bz - G.pos.z, e = Math.hypot(ex, ez); if (e < .3) { B.crankT = 0; const L = DRILL.lib; A.crank(() => L.where(C.X.api.toy, 'key', [.17, 0, .3])); C.X.api.windFrom(.3); C.X.api.play('WIND UP'); return 0; }
    /* round him, not through him */
    let a = Math.atan2(ex, ez); const cx = C.pos.x - G.pos.x, cz = C.pos.z - G.pos.z, cd = Math.hypot(cx, cz); if (cd < 1.7 && e > 1) { const ca = Math.atan2(cx, cz), off = Math.atan2(Math.sin(a - ca), Math.cos(a - ca)); if (Math.abs(off) < 1.2) a = ca + (off < 0 ? -1.25 : 1.25); } G.yaw += Math.atan2(Math.sin(a - G.yaw), Math.cos(a - G.yaw)) * (1 - Math.exp(-6 * dt)); return DRILL.speed; }
  if (!sees) { if (st === 'IDLE' && B.wait < 0) { A.play('WALK'); B.wait = rand(3, 7); B.dir = rand(0, 6.28); } if (B.wait < 0) { A.play('IDLE'); B.wait = rand(1, 3); return 0; } B.seen = false; if (A.state !== 'WALK') return 0; drillTurn(G, B.dir, dt); if (B.stuck) { B.dir += 2; B.stuck = false; } return DRILL.speed * .55; }
  if (!B.seen) { B.seen = true; A.play('ALERT'); try { robotSfx('alert', G.pos, { who: 'D' }); } catch (e) {} return 0; }
  const off = drillTurn(G, to + (B.stuck ? 1 : 0), dt); B.stuck = false;
  if (B.wait < 0) { if (B.n >= DRILL.spent) { A.play('RUN DOWN'); return 0; } const flat = Math.abs(P.pos.y - G.pos.y) < 1.6; if (flat && off < .22 && d < DRILL.near) { A.play('ATTACK'); B.n++; B.did = false; B.wait = rand(1.1, 1.8); return 0; } if (flat && off < .16 && d < DRILL.far && d > DRILL.near + .6 && B.far !== B.n) { B.far = B.n; if (Math.random() < .6) { A.play('FLOOR DRILL'); B.n++; B.did = false; B.wait = rand(1.4, 2.2); return 0; } } }
  want = d > 2.1 ? DRILL.speed : 0; if (want && st === 'IDLE') A.play('WALK'); else if (!want && st === 'WALK') A.play('IDLE'); return want; }
/* what his drill does to THIS phone's player, for his own and for mirrored ones */
function drillBite(G) { const A = G.X.api, B = G.ai, P = player, t = A.t; if (B.did || (A.state !== 'ATTACK' && A.state !== 'FLOOR DRILL')) return; const s = Math.sin(G.yaw), c = Math.cos(G.yaw), dx = P.pos.x - G.pos.x, dz = P.pos.z - G.pos.z, f = dx * s + dz * c, w = dx * c - dz * s, y = P.pos.y - G.pos.y;
  if (A.state === 'ATTACK') { if (t > .86 && t < 1.25 && f > -.1 && f < 1.75 && Math.abs(w) < .75 && y < 1.9 && y > -1) B.did = pcStrike(s, c, 9, 3.5, DRILL.dmg.lunge); return; }
  const q = t - .98; if (q > 0 && q < 1.05) { const head = 1 + .3 + Math.min(2.6, q * 14 * .16); if (y < .45 && y > -1 && Math.abs(f - head) < .55 && Math.abs(w) < .6) B.did = pcStrike(s, c, 4, 5.5, DRILL.dmg.crack); } }
function drillStep(G, dt) { const A = G.X.api, L = A.L, mine = G.nsrc == null; G.t += dt; G.flash = Math.max(0, G.flash - dt);
  if (mine) { const st0 = A.state, want = drillThink(G, dt), v = A.state === 'WALK' ? want : 0;
    /* knocked about by blasts and blows; heavy, so it dies down fast */
    const k = Math.exp(-7 * dt), kx = G.vel.x * .35 * dt, kz = G.vel.z * .35 * dt; G.vel.x *= k; G.vel.z *= k; G.vel.y = 0; if (pcMove(G, Math.sin(G.yaw) * v * dt + kx, Math.cos(G.yaw) * v * dt + kz) && v) G.ai.stuck = true;
    const y = enemyGround(G.pos.distanceTo(player.pos), G.pos.x, G.pos.z, G.pos.y + .7); G.pos.y = y > G.pos.y ? damp(G.pos.y, y, 14, dt) : Math.max(y, G.pos.y - 9 * dt); G.m.rotation.set(0, G.yaw, 0); if (G.pos.y < -20) return drillFree(G); }
  else { _pcE.setFromQuaternion(G.m.quaternion, 'YXZ'); G.yaw = _pcE.y; }
  A.drive(G.pos.x, G.pos.z, G.yaw); G.X.root.position.y = G.pos.y; for (const b of G.balls) b.center.set(G.pos.x, 1, G.pos.z); const far = G.pos.distanceTo(player.pos), x0 = L.x, z0 = L.z; G.acc = (G.acc || 0) + dt;
  /* far off he moves in half steps: cheaper, nobody sees it */
  if (far > 24 && (G.skip = !G.skip)) return; A.tick(Math.min(.08, G.acc)); G.acc = 0; G.X.root.visible = !selecting;
  /* the lunge and the recoil move him themselves: the walls have the last word */
  if (mine && (L.x !== x0 || L.z !== z0)) { pcMove(G, L.x - x0, L.z - z0); L.x = G.pos.x; L.z = G.pos.z; }
  drillBite(G); if (A.state === 'WALK') try { enemyStride(G, 'mech'); } catch (e) {} }
const _pcE = new THREE.Euler();
/* out of the world without a death (too far, somebody else's zone): his body goes back on the shelf */
function drillFree(G) { if (G.alive) pcGone(G); const i = DRILL.list.indexOf(G); if (i >= 0) DRILL.list.splice(i, 1); scene.remove(G.X.root); PCS.live.delete(G.X); if (DRILL.pool.length < DRILL.cap) DRILL.pool.push(G.X); else G.X.dispose(); }
function drillHurt(G, dmg, push, at) { const A = G.X.api; if (!G.alive) return; const dir = _v.copy(push).setY(0); if (dir.lengthSq() < .001) dir.set(Math.sin(G.yaw), 0, Math.cos(G.yaw)); dir.normalize(); const d = dir.clone(), p = (at ? at.clone() : G.pos.clone().setY(G.pos.y + 1.1)); p.y -= G.X.root.position.y;
  const st = A.state, name = A.hit(p, d, Math.min(dmg, 99)); G.flash = .15; G.vel.addScaledVector(d, 4);
  /* the same sum the piece does: the key and the back x3, run down x2 */
  const back = name === 'key' || (d.x * Math.sin(G.yaw) + d.z * Math.cos(G.yaw) > .4 && ['torso', 'plate', 'hips'].includes(name)); G.hp = Math.max(.1, G.hp - dmg * (back ? 3 : 1) * (st === 'RUN DOWN' ? 2 : 1));
  if (st === 'CRANK' && A.state !== 'BREAK') { const C = G.ai.wind; if (C && C.alive && C.X.api.state === 'WIND UP') C.X.api.play('RUN DOWN'); G.ai.wind = null; A.play('HURT'); }
  G.ai.seen = true; if (G.ai.wait > .3) G.ai.wait = .3;   /* a hit makes him answer, so a stream of bullets does not hold him still */
  if (A.state !== 'BREAK') { try { robotSfx('hurt', G.pos, { who: 'D' }); } catch (e) {} return; }
  pcGone(G); const i = DRILL.list.indexOf(G); if (i >= 0) DRILL.list.splice(i, 1); DRILL.dead.push({ X: G.X, t: 7 }); powerBurst(G.pos.clone().setY(G.pos.y + 1), POWER.per.fodder); try { robotSfx('death', G.pos, { who: 'D', force: true }); } catch (e) {} shk('misc', .15); DRILL.next = Math.max(DRILL.next, DRILL.every); }
/* where a pair may step into the world: on the street, out of her sight distance, never in the calm ring round the start */
function drillSpot() { const P = player.pos; for (let i = 0; i < 14; i++) { const a = rand(0, 6.283), r = rand(...DRILL.spawnR), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, y = groundUnder(x, z, 40); if (y > .8 || quietAt(x, z) || golemBlocked(x, y + .1, z) || golemBlocked(x + 1.8, y + .1, z + .6) || (NET.on && NET.coop && !netMineAt(x, z))) continue; return [x, z]; } return null; }
function drillWanted() { return DRILL.on && !NOROB.on && ENEMY.on && !selecting && !player.down && GF.kind === 'flat' && player.pos.y < 200 && !NET.match && !NET.vs && !/[?&]sb=/.test(location.search); }
async function drillPair(x, z, y) { if (DRILL.busy) return; DRILL.busy = true; try { for (let i = 0; i < 2 && DRILL.list.length < DRILL.cap; i++) { const X = await drillBody(); if (!DRILL.on || selecting) { DRILL.pool.push(X); scene.remove(X.root); break; } drillAdd(X, x + i * 1.8, z + i * .6, y); await new Promise(r => setTimeout(r, 250)); } } catch (e) { pcErr('driller', e); DRILL.next = 60; } DRILL.busy = false; }
function drillTick(dt) { for (let i = DRILL.list.length - 1; i >= 0; i--) { const G = DRILL.list[i]; if (!G.alive) { drillFree(G); continue; } if (G.nsrc == null && G.pos.distanceTo(player.pos) > DRILL.goneR) { drillFree(G); continue; } drillStep(G, dt); }
  if ((DRILL.next -= dt) < 0) { DRILL.next = 3; if (!DRILL.busy && !DRILL.list.length && drillWanted()) { const s = drillSpot(); if (s) drillPair(...s); } } }
/* his pieces lie in the snow for a while, then the body goes back on the shelf */
function drillDeadTick(dt) { for (let i = DRILL.dead.length - 1; i >= 0; i--) { const D = DRILL.dead[i]; D.t -= dt; D.X.api.tick(Math.min(.05, dt)); if (D.t > 0) continue; DRILL.dead.splice(i, 1); scene.remove(D.X.root); PCS.live.delete(D.X); if (DRILL.pool.length < DRILL.cap) DRILL.pool.push(D.X); else D.X.dispose(); } }

// ---- co-op (11_net): the owner's snapshot carries the kind 'p:<piece>' and the state; a mirror is made here, plays the same state and sheds the same parts as its health falls
const DRSTATE = ['IDLE', 'WALK', 'ALERT', 'ATTACK', 'FLOOR DRILL', 'RUN DOWN', 'WIND UP', 'HURT', 'CRANK'];
function pcNetOut(G) { return Math.max(0, DRSTATE.indexOf(G.X.api.state)); }
function pcNetIn(G, hp, si) { const A = G.X.api, st = DRSTATE[si] || 'IDLE'; if (A.state === 'BREAK') return; if (hp < G.hp - .05) { const k = G.hp - hp; _v.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw)); A.hit(new THREE.Vector3(G.pos.x, 1.1, G.pos.z), _v.clone(), Math.min(k, Math.max(0, G.hp - .5)) / (A.state === 'RUN DOWN' ? 2 : 1)); } G.hp = Math.max(.1, hp);
  if (G.ai.si !== si) { G.ai.si = si; G.ai.did = false; if (A.state !== st) { if (st === 'CRANK') A.crank(null); else { if (st === 'WIND UP') A.windFrom(.3); A.play(st); } } } }
function pcMirror(src, e) { if (e[1] !== 'p:driller' || !DRILL.on || DRILL.mirBusy) return null; DRILL.mirBusy = true; drillBody().then(X => { DRILL.mirBusy = false; const k = src + '|' + e[0]; if (NET.mir.has(k) || !NET.on) { DRILL.pool.push(X); return; } const G = drillAdd(X, e[2], e[4], e[3] + 1); G.nnid = e[0]; G.nsrc = src; G.hp = e[9]; NET.mir.set(k, G); }).catch(er => { DRILL.mirBusy = false; pcErr('mirror', er); }); return null; }

setTimeout(() => {
  hurtGolem = (f => function (G, dmg, push, at) { if (!G.piece) return f.apply(this, arguments); if (NET.coop && netCoopHurt(G, dmg, push, at)) return; try { drillHurt(G, dmg, push || new THREE.Vector3(), at); } catch (e) { pcErr('hurt', e); } })(hurtGolem);
  removeGolem = (f => function (G) { if (G.piece) return drillFree(G); return f.apply(this, arguments); })(removeGolem);
  updateGolems = (f => function (dt) { const r = f.apply(this, arguments); if (!skTurn.sub) try { drillTick(Math.min(.1, dt)); } catch (e) { pcErr('drill tick', e); } return r; })(updateGolems);
  netMirSpawn = (f => function (src, e) { return typeof e[1] === 'string' && e[1].startsWith('p:') ? pcMirror(src, e) : f.apply(this, arguments); })(netMirSpawn);
  update = (f => function (dt) { const r = f.apply(this, arguments); try { drillDeadTick(Math.min(.1, dt || 0)); } catch (e) { pcErr('tick', e); } return r; })(update);
  if (window.JAX) window.JAX.pieces = { PIECES: PCS, step: dt => update(dt), groundUnder, DRILL, pair: (x, z, y) => drillPair(x, z, y), hit: (...a) => hurtGolem(...a), spot: drillSpot, free: drillFree, golems };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TIN DRILLERS (new enemy): ' + (DRILL.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRILL.on = !DRILL.on; try { localStorage.setItem('santa.pcDriller', DRILL.on ? '1' : '0'); } catch (er) {} if (!DRILL.on) for (const G of DRILL.list.slice()) drillFree(G); l(); }); perfRow('ENEMIES & BOTS', b); }, 0);
