// ================================================================ THE PAINT KIT (Colin on 2064 + 2066, item C), for TERRITORY (12h) and CUBE PAINT (12i). Real weapons that also paint:
//   WHAT PAINTS (perf MISC, santa.pkwhat): EXPLOSIONS (default) -- every explosion (grenades, rockets, barrels) paints its blast radius, the paint weapons paint;
//   PAINT ONLY -- only the INK JET + grenades (PAINT BOMBS); ALL -- + every bullet paints the one tile it hits. (The team: hers, or the bot whose shot it was.)
//   PAINT BOMBS: her grenades burst into a CROSS of her colour (+ the normal blast: they still kill) -- 05 updateGrenades asks paintBlast.
//   THE INK JET: a weapon in the normal weapon pill (06 WEAPONS 'ink', 09 GUNS.ink): a short wide spray of fat ink rounds -- weak but real damage -- and every
//   round paints the tile it lands on (hit or fall: 09 updateBullets asks inkLand). Its rounds wear one shared ink material.
//   VEHICLES PAINT (every mode): on the BIKE or the JET CAR the tiles under her flip as she drives -- a Tron trail, a 3 x 3 swath (12h / 12i paint ticks ask pkTrail).
//   TURRET TOWERS (territory): five towers on the plus that DEFEND whoever owns the ground under them: the owner of the tile a tower stands on is its team; it
//   shoots that team's enemies in sight (24 m, hitscan, tracers in its colour). Neutral ground = silent. Blow one up (bullets / blasts) and it is down for
//   PKT.rebuild s, then stands again for whoever owns that ground then -- so take the ground round it and the tower is yours. One shared geometry + body
//   material, one light material per tower (5, made at build), a STATIC box each.
// Perf MISC: WHAT PAINTS, PAINT BOMBS, VEHICLES PAINT, TURRET TOWERS (remembered, santa.pk). Debug: JAX.pk.
var PKIT = { bombs: true, trails: true, towers: true, what: 'EXPLOSIONS', whats: ['EXPLOSIONS', 'PAINT ONLY', 'ALL'], cross: 3, shotT: 0, towersBuilt: false, T: [] };
try { const w = localStorage.getItem('santa.pkwhat'); if (PKIT.whats.includes(w)) PKIT.what = w; } catch (e) {}
try { const o = JSON.parse(localStorage.getItem('santa.pk') || 'null'); if (o) for (const k of ['bombs', 'trails', 'towers']) if (o[k] === false) PKIT[k] = false; } catch (e) {}
function pkSave() { try { localStorage.setItem('santa.pk', JSON.stringify({ bombs: PKIT.bombs, trails: PKIT.trails, towers: PKIT.towers })); } catch (e) {} }
const pkLive = () => (typeof TER !== 'undefined' && TER.on && TER.st === 'play') || (typeof CP !== 'undefined' && CP.on && CP.st === 'play');
// paint ONE tile under a world point for a team (territory: the plus board; cube: the face tile), with the flip flash + the enclosure poke
function pkPaint(p, t) { if (t == null || t < 0) return false;
  if (TER.on && TER.st === 'play') { const ij = terTileAt3(p.x, p.y, p.z); if (!ij || !terOnBoard(ij[0], ij[1])) return false;   /* (2077) a deck's tile when the point is on one */ const q = ij[1] * TER.N + ij[0]; if (TER.own[q * 4] === t + 1) return false;
    terSet(ij[0], ij[1], t); if (TER.flash) { TER.flash[q] = 1; TER.live.add(q); } (TER.encW || (TER.encW = [0, 0, 0, 0]))[t] = 1; TER.flips = (TER.flips || 0) + 1; return true; }
  if (CP.on && CP.st === 'play') { const q = cpTileQ(p), f = Math.floor(q / 100); if (CP.lock[f] >= 0 || t > 1) return false; if (cpSet(q, t)) { (CP.encWant || (CP.encWant = [false, false]))[t] = true; CP.flips++; return true; } }
  return false; }
// paint a shape round a world point: offsets in tiles along the board's own axes (territory: x / z; cube: the face's tx / tz)
const _pkiV = new THREE.Vector3();
function pkShape(p, t, pts) { let n = 0; if (TER.on) { const s = TER.tile; for (const [a, b] of pts) if (pkPaint(_pkiV.set(p.x + a * s, p.y, p.z + b * s), t)) n++; return n; }
  if (CP.on) { const f = cpFaceOf(p), F = CZFR[f], s = CP.T; for (const [a, b] of pts) { _pkiV.copy(p).addScaledVector(F.tx, a * s).addScaledVector(F.tz, b * s); const nn = _pkiV.clone(); const nv = F.n.clone(); cpFold(nn, nv); if (pkPaint(nn, t)) n++; } } return n; }
const PK_CROSS = (() => { const L = [[0, 0]]; for (let k = 1; k <= 3; k++) L.push([k, 0], [-k, 0], [0, k], [0, -k]); L.push([1, 1], [1, -1], [-1, 1], [-1, -1]); return L; })();   /* a cross over a small disc */
const PK_SQ = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const PK_DISC2 = (() => { const L = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= 5) L.push([a, b]); return L; })();
// EXPLOSIONS (03 explode, WHAT PAINTS = EXPLOSIONS / ALL): its blast radius paints, in the colour of whoever set it off (a bot's shot: its team, else hers)
const PK_DISC = r => { const L = [], n = Math.ceil(r); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (a * a + b * b <= r * r + .5) L.push([a, b]); return L; };
function paintExplode(p, R) { if (PKIT.what === 'PAINT ONLY' || !pkLive()) return; const sh = typeof BOT !== 'undefined' ? BOT.shooter : null, t = sh ? sh.team : 0; if (t == null || t < 0 || t > 3) return;
  pkShape(p, t, PK_DISC(Math.max(.6, R / (TER.on ? TER.tile : CP.T)))); }
// THE INK JET: its rounds' look (one shared material, her colour) + where they land
let INKMAT = null; function inkShot(m) { if (!INKMAT) INKMAT = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3fb4).multiplyScalar(1.6), transparent: true, opacity: .95, depthWrite: false, toneMapped: false }); m.material = INKMAT; m.scale.set(3.2, 3.2, 1.4); }
function inkLand(p) { if (!pkLive()) return; PKIT.nInk = (PKIT.nInk || 0) + 1; if (TER.on) { const D = terDeckAt(p.x, p.y, p.z); if (!D && p.y > 7) return; _pkiV.set(p.x, D ? p.y : 0, p.z); pkPaint(_pkiV, 0); return; }   /* (2077) a drop on a deck paints the deck */ if (CP.on) { const c = CZ.c, d = Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y), Math.abs(p.z - c.z)); if (d < CZ.h + 6) pkPaint(p, 0); } }
// PAINT BOMBS (05 updateGrenades): her grenade bursts -> a cross in her colour
function paintBlast(q, r = 3) { if (!PKIT.bombs || !pkLive()) return; const n = pkShape(q, 0, r >= 3 ? PK_CROSS : PK_SQ); if (n) { try { sfxSet('ui', .5, 1.35, 1.45); } catch (e) {} if (typeof toastSay === 'function' && n > 6) try { toastSay('PAINT BOMB · ' + n + ' TILES'); } catch (e) {} } }
// VEHICLE TRAILS: is she riding something that paints wide?
function pkWide() { if (!PKIT.trails) return false; try { if (typeof BIKE !== 'undefined' && BIKE.ride) return true; if (typeof JETV !== 'undefined' && JETV.ride) return true; } catch (e) {} return false; }   /* the bike + the jet car (not the skates) */
function pkTrail(p) { if (!pkWide()) return; if (TER.on && p.y > 6 && !terDeckAt(p.x, p.y, p.z)) return; pkShape(p, 0, PK_SQ); }
// PAINTING SHOTS (09 bulletHit): a hit on the ground paints its tile (her shots: her team; a bot's: its team)
function paintShot(p) { if (PKIT.what !== 'ALL' || !pkLive()) return; const now = performance.now(); if (now - PKIT.shotT < 40) return;
  const sh = typeof BOT !== 'undefined' ? BOT.shooter : null, t = sh ? sh.team : 0; if (t == null || t < 0 || t > 3) return;
  if (TER.on) { if (p.y > SW.h + .7) return; } else if (CP.on) { const c = CZ.c, d = Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y), Math.abs(p.z - c.z)); if (d > CZ.h + .7) return; }
  if (pkPaint(p, t)) PKIT.shotT = now; }

// ---- TURRET TOWERS (territory): they DEFEND whoever owns the ground they stand on
const PKT = { hp: 30, range: 24, fire: .6, rebuild: 20, H: 6.2 };
function pkTowersBuild() { if (PKIT.towersBuilt || !PKIT.towers || !TER.on) return; PKIT.towersBuilt = true; const cx = terCX(), cz = terCZ(), spots = [[13, 13], [0, 56], [0, -56], [56, 0], [-56, 0]];   /* (2077) the centre one stands on the SPIRE PLAZA (12k) */
  const parts = []; const box = (w, h, d, y) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y, 0); parts.push(g); };
  box(2.4, .5, 2.4, .25); box(1.1, 4.6, 1.1, 2.8); box(1.8, .5, 1.8, 5.2); box(.35, .35, 1.6, 5.7);   /* base, column, head, barrel */
  const geo = mergeGeometries(parts.map(g => g.toNonIndexed())); parts.forEach(g => g.dispose());
  const lightG = new THREE.BoxGeometry(1.86, .16, 1.86); lightG.translate(0, 5.05, 0);
  const bodyM = new THREE.MeshStandardMaterial({ color: 0x5a5470, roughness: .55, metalness: .4 });
  for (const [ox, oz] of spots) { const x = cx + ox, z = cz + oz; let y = 0; try { y = Math.max(0, groundUnder(x, z, 3)); } catch (e) {}
    const g = new THREE.Group(); g.position.set(x, y, z); const body = new THREE.Mesh(geo, bodyM), lm = new THREE.MeshBasicMaterial({ color: 0xb8b8c8, toneMapped: false }), light = new THREE.Mesh(lightG, lm); g.add(body, light); scene.add(g);
    const col = { min: new THREE.Vector3(x - 1.2, y, z - 1.2), max: new THREE.Vector3(x + 1.2, y + PKT.H, z + 1.2), m: null, pkt: 1 }; STATIC.push(col);
    const ij = terTileAt3(x, y + .1, z); PKIT.T.push({ g, body, light, lm, col, ij, p: new THREE.Vector3(x, y, z), head: new THREE.Vector3(x, y + 5.7, z), team: -1, down: 0, hp: PKT.hp, fireT: rand(0, .6) }); }
  for (const T of PKIT.T) try { if (typeof wuPathCompile === 'function') wuPathCompile(T.g, scene); } catch (e) {} }
function pkTowerCol(T) { if (T.down > 0) T.lm.color.setRGB(.22, .2, .28); else if (T.team < 0) T.lm.color.setHex(0x8a8a9a); else T.lm.color.set(TER.teams[T.team].col).multiplyScalar(1.6); }
function pkTowerHurt(T, dmg, byTeam) { if (T.down > 0 || T.team < 0 || (byTeam != null && byTeam === T.team)) return false; T.hp -= dmg; T.lm.color.setRGB(2, 2, 2); setTimeout(() => pkTowerCol(T), 60);
  if (T.hp <= 0) { T.down = PKT.rebuild; T.body.rotation.z = .35; T.body.position.y = -1.4; try { explode(T.head.clone(), 3.2, .6, 1, false); } catch (e) {} pkTowerCol(T);
    try { if (typeof toastSay === 'function' && T.p.distanceTo(player.pos) < 60) toastSay((T.team === 0 ? 'YOUR TOWER IS DOWN' : TER.teams[T.team].name + ' TOWER DOWN') + ' · BACK IN ' + PKT.rebuild + ' s'); } catch (e) {} } return true; }
function towerShot(p, dmg) { if (!PKIT.towers || !TER.on || TER.st !== 'play') return false; for (const T of PKIT.T) { const dx = p.x - T.p.x, dz = p.z - T.p.z; if (dx * dx + dz * dz > 1.5 || p.y < T.p.y - .2 || p.y > T.p.y + PKT.H) continue;
    const sh = typeof BOT !== 'undefined' ? BOT.shooter : null; pkTowerHurt(T, dmg * (sh ? 1 : 1.5), sh ? sh.team : 0); return true; } return false; }
function towerBlast(p, R) { if (!PKIT.towers || !TER.on || TER.st !== 'play') return; for (const T of PKIT.T) { const d = T.head.distanceTo(p); if (d < R + 1.5) { const sh = typeof BOT !== 'undefined' ? BOT.shooter : null; pkTowerHurt(T, 14 * (1 - d / (R + 1.5)) + 4, sh ? sh.team : 0); } } }
function pkTowersTick(dt) { if (!PKIT.towers || !TER.on) return; if (!PKIT.towersBuilt) { if (TER.built && TER.placed) pkTowersBuild(); return; } if (TER.st !== 'play') return;
  const bodies = terBodies();
  for (const T of PKIT.T) {
    if (T.down > 0) { T.down -= dt; if (T.down <= 0) { T.down = 0; T.hp = PKT.hp; T.body.rotation.z = 0; T.body.position.y = 0; T.team = -2; } else continue; }
    const own = T.ij ? terOwner(T.ij[0], T.ij[1]) : -1; if (own !== T.team) { const was = T.team; T.team = own; pkTowerCol(T); if (own >= 0 && was !== -2 && T.p.distanceTo(player.pos) < 70) try { if (typeof toastSay === 'function') toastSay(own === 0 ? 'A TOWER DEFENDS YOUR GROUND' : TER.teams[own].name + ' HOLDS A TOWER'); } catch (e) {} }
    if (T.team < 0) continue;   /* neutral ground: silent */
    T.nA = (T.nA || 0) + 1; T.fireT -= dt; if (T.fireT > 0) continue; T.fireT = PKT.fire; let best = null, bd = PKT.range;
    for (const b of bodies) { if (b.t === T.team) continue; const d = b.p.distanceTo(T.head); if (d >= bd) continue; _pkiV.set(b.p.x, b.p.y + 1.1, b.p.z); let ok = true; try { const o = T.eye || (T.eye = new THREE.Vector3()); o.copy(_pkiV).sub(T.head).setY(0).normalize().multiplyScalar(1.6).add(T.head); o.y = T.head.y + .8; ok = losClear(o, _pkiV); } catch (e) {}   /* from just outside its own box (the tower's STATIC box blocked its own sight) */ if (ok) { bd = d; best = b; } }
    T.nT = (T.nT || 0) + 1; if (!best) continue; T.nS = (T.nS || 0) + 1; const to = new THREE.Vector3(best.p.x, best.p.y + 1.1, best.p.z), hit = Math.random() < .6; if (!hit) to.add(new THREE.Vector3(rand(-1.4, 1.4), rand(-1, 1), rand(-1.4, 1.4)));
    const c = new THREE.Color(TER.teams[T.team].col), rgb = [c.r * 2.6, c.g * 2.6, c.b * 2.6], dir = to.clone().sub(T.head).normalize(), P = new THREE.Vector3();
    for (let k = 0; k < 6; k++) { P.lerpVectors(T.head, to, (k + Math.random()) / 6); try { spark(P, dir.clone().multiplyScalar(20), .12, .1, k, rgb, { drag: 0 }); } catch (e) {} }
    try { if (T.p.distanceTo(player.pos) < 45) sfxPistol(); } catch (e) {}
    if (!hit) continue; T.nH = (T.nH || 0) + 1; if (best.me) { const Pl = player; if (Pl.down || Pl.grace > 0) continue; T.nM = (T.nM || 0) + 1; Pl.hitT = .55; Pl.hitN = (Pl.hitN || 0) + 1; Pl.hitDmg = Math.max(Pl.hitDmg || 0, 1); Pl.netHit = 1; Pl.hitKind = 'bullet'; Pl.hitFrom = T.head.clone(); Pl.hitFromT = performance.now(); }
    else if (best.B) try { botHurt(best.B, 1.5, dir, null, 'bullet', to); } catch (e) {} } }
function pkTowersReset() { for (const T of PKIT.T) { T.team = -1; T.down = 0; T.hp = PKT.hp; T.body.rotation.z = 0; T.body.position.y = 0; pkTowerCol(T); } }
setTimeout(() => { if (window.JAX) window.JAX.pk = { dbg: () => ({ w: weapon(), nb: bullets.length, ink: bullets.filter(u => u.ink).length, firing: input.firing, swap: player.swapT }), inkFire: on => { try { setWeapon(WEAPONS.indexOf('ink')); } catch (e) {} mouse.active = true; mouse.down = !!on; input.firing = !!on; }, PKIT, PKT, blast: paintBlast, shot: paintShot, explode: paintExplode, ink: inkLand, hurt: (i, d, t) => pkTowerHurt(PKIT.T[i], d, t), see: i => { const T = PKIT.T[i], o = new THREE.Vector3(), q = new THREE.Vector3(); return terBodies().map(b => { q.set(b.p.x, b.p.y + 1.1, b.p.z); o.copy(q).sub(T.head).setY(0).normalize().multiplyScalar(1.6).add(T.head); o.y = T.head.y + .8; let blk = null; const d = o.distanceTo(q); for (let t = .3; t < d; t += .25) { const s = q.clone().sub(o).normalize().multiplyScalar(t).add(o); if (wSolid(s)) { blk = [+t.toFixed(2), +s.x.toFixed(1), +s.y.toFixed(1), +s.z.toFixed(1)]; break; } } return { t: b.t, me: !!b.me, d: +b.p.distanceTo(T.head).toFixed(1), los: losClear(o, q), blk }; }); }, towers: () => PKIT.T.map(T => [T.team, T.down > 0 ? 'down' : 'up', +T.hp.toFixed(1), [T.nA | 0, T.nT | 0, T.nS | 0, T.nH | 0, T.nM | 0, +(+T.fireT).toFixed(2)]]) };
  if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), l = () => b.textContent = 'WHAT PAINTS: ' + (PKIT.what === 'EXPLOSIONS' ? 'EXPLOSIONS (every blast + the paint weapons)' : PKIT.what === 'ALL' ? 'ALL (+ every bullet paints its tile)' : 'PAINT ONLY (the ink jet + grenades)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PKIT.what = PKIT.whats[(PKIT.whats.indexOf(PKIT.what) + 1) % PKIT.whats.length]; try { localStorage.setItem('santa.pkwhat', PKIT.what); } catch (er) {} l(); }); perfRow('MISC', b); }
  for (const [k, lbl] of [['bombs', 'PAINT BOMBS (her grenades paint a cross)'], ['trails', 'VEHICLES PAINT (bike / jet car: a Tron trail)'], ['towers', 'TURRET TOWERS (territory, next match)']]) {
    const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + (PKIT[k] ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PKIT[k] = !PKIT[k]; pkSave(); l(); }); perfRow('MISC', b); } }, 0);
