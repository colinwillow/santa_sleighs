// ---------------------------------------------------------------- ENEMY BLOCKS (his, Dec 14, from the cube centipede -- a shot segment turns into blocks, Centipede's
// mushrooms: "for ALL enemies: they explode and a piece of them falls into a block or a few blocks... flying enemies' blocks fall out of the sky, guys on the ground
// leave blocks... and you could break through them, or jump on them"). Every enemy that dies (the central hurtGolem path, plus a per-frame sweep for any other) leaves
// EBK.n[kind] BLOCKS: each a 1 m cube of 2 x 2 x 2 of the world's own 0.5 m cells (01 addCell: the painted block family EBK.fam, tinted to that enemy -- c.cc), anchored,
// so they are SOLID (her floor, a jump-off, walls the enemies' steering and the bullets see) and BREAKABLE through the normal cell code (shots / melee / blasts, the
// block debris). A FLYER's / wasp's block (it died in the air): FALL (default) = one shared instanced falling cube with gravity, a thud + dust where it lands, then cells;
// FLOAT = cells where it died for EBK.floatT s (stepping stones in the air), then it drops. At most EBK.cap blocks: the oldest crumble first; each crumbles on its own
// after EBK.life s (10 / 20 / 40 / FOREVER). No physics bodies: landed blocks are cells. The centipede keeps its own (05f cenBlock). Perf DEBUG: ENEMY BLOCKS ON / OFF,
// ENEMY BLOCKS AIR FALL / FLOAT, ENEMY BLOCKS LIFE. Debug: JAX.ebk (.list, .spawn(x, y, z, kind, n), .stat()).
const EBK = { on: (() => { try { return localStorage.getItem('santa.ebk2') === '1'; } catch (e) { return false; } })(),   /* (1995, his: 'we can't afford it right now') default OFF -- a new key, so a phone that saved ON gets OFF; the switch brings it back */
  air: (() => { try { return localStorage.getItem('santa.ebkAir') === 'FLOAT' ? 'FLOAT' : 'FALL'; } catch (e) { return 'FALL'; } })(),
  life: (() => { try { const v = +localStorage.getItem('santa.ebkLife'); return [10, 20, 40, 0].includes(v) && localStorage.getItem('santa.ebkLife') !== null ? v : 20; } catch (e) { return 20; } })(),
  cap: 60, floatT: 4, fam: 'pj2', g: 22, list: [], fall: [], mesh: null, n: { wasp: 1, flyer: 1, spider: 1, walker: 1, golem: 2, kasa: 2, robot: 3, mech: 4 },
  col: { wasp: 0xf2c230, waspP: 0xb05ce0, flyer: 0xff4fb0, spider: 0xff5ad2, walker: 0xff5ad2, golem: 0xff5ad2, mech: 0xff5ad2, kasa: 0xff8a30, robot: 0xd040c0 }, made: 0, crumbled: 0 };
function ebkKind(G) { return G.mech ? 'mech' : G.robot ? 'robot' : G.wasp ? 'wasp' : G.flyer ? 'flyer' : G.kasa ? 'kasa' : G.spider ? 'spider' : G.walker ? 'walker' : 'golem'; }
function ebkCol(kind) { return kind === 'wasp' && typeof HORNET !== 'undefined' && HORNET.skin === 'PURPLE' ? EBK.col.waspP : EBK.col[kind] ?? 0xd060c0; }
function ebkMesh() { if (EBK.mesh) return EBK.mesh; const g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.MeshStandardMaterial({ roughness: .55, metalness: .25 });
  const M = new THREE.InstancedMesh(g, m, EBK.cap); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.castShadow = true; M.count = 1; M.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -80, 0)); M.setColorAt(0, new THREE.Color(1, 1, 1));
  scene.add(M); EBK.mesh = M; return M; }   /* count 1 far below at boot: its one program compiles with the level, not on the first falling block */
setTimeout(() => { try { ebkMesh(); } catch (e) {} }, 0);
const _ebC = new THREE.Color(), _ebM = new THREE.Matrix4(), _ebQ = new THREE.Quaternion(), _ebS = new THREE.Vector3(1, 1, 1), _ebE = new THREE.Euler();
// one block (2 x 2 x 2 cells) whose min corner is the cell (i, j, k); returns the record or null (no room)
function ebkPlace(i, j, k, kind, t0) { const P = player, sid = nextSid++, B = { keys: [], sid, kind, t: 0, t0: t0 ?? clock, i, j, k, float: 0 }, cc = _ebC.setHex(ebkCol(kind)).multiplyScalar(.75);
  const bx = (i + 1) * CELL, by = (j + 1) * CELL, bz = (k + 1) * CELL; if (Math.hypot(P.pos.x - bx, P.pos.z - bz) < .85 && P.pos.y < by + .6 && P.pos.y + 1.7 > by - .6) return null;   /* never inside her */
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let d = 0; d < 2; d++) { const K = key(i + a, j + b, k + d); if (cells.has(K)) continue; addCell(i + a, j + b, k + d, 0xffffff, sid, EBK.fam); const c = cells.get(K);
    if (c) { c.anchored = true; c.cc = cc.clone().offsetHSL(0, 0, (Math.random() - .5) * .06); c.ebk = 1; hideCell(c); showCell(c); B.keys.push(K); } }
  if (!B.keys.length) return null; EBK.list.push(B); EBK.made++; while (EBK.list.length > EBK.cap) ebkCrumble(EBK.list[0], true); return B; }
function ebkCrumble(B, quiet) { const i = EBK.list.indexOf(B); if (i >= 0) EBK.list.splice(i, 1);
  for (const K of B.keys) { const c = cells.get(K); if (!c) continue; const x = (c.i + .5) * CELL, y = (c.j + .5) * CELL, z = (c.k + .5) * CELL;
    if (!quiet || Math.random() < .5) spawnDebris(x, y, z, rand(-1.5, 1.5), rand(.5, 2.5), rand(-1.5, 1.5), (c.cc ? c.cc.getHex() : 0xd060c0), CELL * rand(.35, .55), rand(.8, 1.6), 10, c.fam); removeCell(c); }
  EBK.crumbled++; }
// the floor under a falling / landing block: the cells' top included (they stack on each other)
function ebkFloor(x, z, y) { return typeof floorBelow === 'function' ? floorBelow(x, z, y) : groundUnder(x, z, y); }
// an enemy died at p: its blocks
function ebkSpawn(p, kind, n, vel) { if (!EBK.on) return; n = n ?? EBK.n[kind] ?? 1; const S = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]], air = p.y - ebkFloor(p.x, p.z, p.y + .5) > 1.6;
  const ci = Math.floor(p.x) * 2, ck = Math.floor(p.z) * 2;   /* the 1 m grid: a block's min cell is even */
  for (let q = 0; q < n; q++) { const o = S[q % S.length], i = ci + o[0] * 2, k = ck + o[1] * 2, x = (i + 1) * CELL, z = (k + 1) * CELL;
    if (air && EBK.air === 'FALL') { EBK.fall.push({ x, z, y: p.y + q * .3, vy: (vel ? vel.y : 0) * .3 + 2, i, k, kind, rot: new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3)), a: new THREE.Vector3(), t: 0 }); continue; }
    const base = air ? p.y - 1 : ebkFloor(x, z, p.y + 1), j = Math.max(0, Math.round(base / CELL)) + (air ? 0 : Math.floor(q / 4) * 2), B = ebkPlace(i, j, k, kind);
    if (B && air) B.float = EBK.floatT; }
  if (!air) { sfxSet('stone', .35, .8, .95); for (let q = 0; q < 8; q++) puff(p.clone().setY(p.y + .3), new THREE.Vector3(rand(-2, 2), rand(.5, 2), rand(-2, 2)), rand(.4, .7), .3, 1.1, 0xd8c8d8, 0x6a5a70, false, .5, 2); } }
function ebkTick(dt) { if (!EBK.list.length && !EBK.fall.length) return; const M = ebkMesh(); let n = 0;
  for (let q = EBK.fall.length - 1; q >= 0; q--) { const F = EBK.fall[q]; F.t += dt; F.vy -= EBK.g * dt; const y1 = F.y + F.vy * dt, fl = ebkFloor(F.x, F.z, F.y + .5);
    if (y1 - .5 <= fl || F.t > 6) { EBK.fall.splice(q, 1); const j = Math.max(0, Math.round(fl / CELL)); ebkPlace(F.i, j, F.k, F.kind);   /* LANDED: it becomes cells, with a thud */
      sfxSet('stone', .45, .7, .85); sfxSet('body', .3, .6, .7); const at = new THREE.Vector3(F.x, fl + .1, F.z); for (let s = 0; s < 10; s++) puff(at, new THREE.Vector3(rand(-3, 3), rand(.3, 1.6), rand(-3, 3)), rand(.4, .7), .35, 1.2, 0xd8c8d8, 0x6a5a70, false, .5, 2);
      if (at.distanceTo(player.pos) < 14) shake = Math.max(shake, .06); continue; }
    F.y = y1; F.a.addScaledVector(F.rot, dt); _ebE.set(F.a.x, F.a.y, F.a.z); if (n < EBK.cap) { M.setMatrixAt(n, _ebM.compose(_ebS.set(F.x, F.y, F.z), _ebQ.setFromEuler(_ebE), _ebS.clone().set(1, 1, 1))); M.setColorAt(n, _ebC.setHex(ebkCol(F.kind)).multiplyScalar(.75)); n++; } }
  M.count = Math.max(1, n); if (!n) M.setMatrixAt(0, _ebM.makeTranslation(0, -80, 0)); M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  for (let q = EBK.list.length - 1; q >= 0; q--) { const B = EBK.list[q]; B.t += dt; let live = 0; for (const K of B.keys) if (cells.has(K)) live++;
    if (!live) { EBK.list.splice(q, 1); continue; }   /* shot / blasted away */
    if (B.float > 0 && (B.float -= dt) <= 0) { const x = (B.i + 1) * CELL, z = (B.k + 1) * CELL, y = (B.j + 1) * CELL; for (const K of B.keys) { const c = cells.get(K); if (c) removeCell(c); } EBK.list.splice(q, 1);   /* FLOAT: its time is up -- it drops */
      EBK.fall.push({ x, z, y, vy: 0, i: B.i, k: B.k, kind: B.kind, rot: new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)), a: new THREE.Vector3(), t: 0 }); continue; }
    if (EBK.life > 0 && B.t > EBK.life) ebkCrumble(B, false); } }
// THE HOOK: hurtGolem is the one way every enemy kind takes damage; a death through it leaves blocks where it stood / flew
hurtGolem = (hg => function (G, dmg, push, at) { const was = G && G.alive && !G.centi, p = was ? (G.pos || (G.m && G.m.position)).clone() : null, kind = was ? ebkKind(G) : null, v = was && G.vel ? G.vel.clone() : null;
  const r = hg.apply(this, arguments); try { if (was && !G.alive && !G._ebk) { G._ebk = 1; ebkSpawn(p, kind, null, v); } } catch (e) { if (!EBK.err) { EBK.err = 1; console.warn('enemy blocks', e); } } return r; })(hurtGolem);
// ... and any death that went another way (a direct waspHurt / flyerHurt): the per-frame sweep
function ebkSweep() { if (!EBK.on || typeof golems === 'undefined') return; for (const G of golems) { if (!G || G.centi) continue; if (G.alive) { G._ebkA = 1; if (G.pos) (G._ebkP || (G._ebkP = new THREE.Vector3())).copy(G.pos); continue; }
    if (G._ebkA && !G._ebk) { G._ebk = 1; ebkSpawn((G._ebkP || G.pos).clone(), ebkKind(G), null, G.vel); } } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting) { ebkSweep(); ebkTick(dt); } } catch (e) { if (!EBK.err2) { EBK.err2 = 1; console.warn('enemy blocks tick', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.ebk = { EBK, list: EBK.list, spawn: (x, y, z, kind = 'wasp', n) => ebkSpawn(new THREE.Vector3(x, y, z), kind, n), stat: () => ({ blocks: EBK.list.length, cells: EBK.list.reduce((s, B) => s + B.keys.filter(K => cells.has(K)).length, 0), falling: EBK.fall.length, made: EBK.made, crumbled: EBK.crumbled }) };
  if (typeof perfRow !== 'function') return; const mk = (lab, get, nxt) => { const b = document.createElement('button'), l = () => b.textContent = lab + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); nxt(); l(); }); perfRow('DEBUG', b); };
  mk('ENEMY BLOCKS', () => EBK.on ? 'ON (a dead enemy leaves solid, breakable blocks)' : 'OFF', () => { EBK.on = !EBK.on; try { localStorage.setItem('santa.ebk2', EBK.on ? '1' : '0'); } catch (e) {} if (!EBK.on) { for (const B of [...EBK.list]) ebkCrumble(B, true); EBK.fall.length = 0; } });
  mk('ENEMY BLOCKS AIR', () => EBK.air === 'FALL' ? 'FALL (drops with gravity, lands with a thud)' : 'FLOAT (hangs ' + EBK.floatT + ' s, then drops)', () => { EBK.air = EBK.air === 'FALL' ? 'FLOAT' : 'FALL'; try { localStorage.setItem('santa.ebkAir', EBK.air); } catch (e) {} });
  mk('ENEMY BLOCKS LIFE', () => EBK.life ? EBK.life + ' s' : 'FOREVER', () => { const V = [10, 20, 40, 0]; EBK.life = V[(V.indexOf(EBK.life) + 1) % V.length]; try { localStorage.setItem('santa.ebkLife', String(EBK.life)); } catch (e) {} }); }, 0);
