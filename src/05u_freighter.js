// ---------------------------------------------------------------- THE SKY FREIGHTER, first slice (his, Dec 8: "more verticality ... jet-powered container ships
// stacked with block crates that drift or hover over the city, dock crane arms loading them ... climb buildings, up the crates, onto a freighter"; the spark: a
// T-shirt, images/reference/sky_freighter/shirt_crane_ship_tetris.webp). ONE freighter + ONE dock crane, on its own, before anything is populated.
//   THE SHIP (local: +Z = bow, +X = port side): a container hull in the city's own block paint (01 pjMat, by ROLE: a dark keel row, portholes, a magenta trim
//   band, a hazard-striped bow, the deck) out of 1 m cells -- one instanced draw per style; a bridge tower at the stern (glass + tech panels, neon corners, a
//   mast); four thrusters under the hull, their flames pointing down (the jet's shader flame, 05q); running lights (port red, starboard green, a white masthead,
//   an amber bow blink). THE CARGO: tetromino pieces dropped onto the deck Tetris-style (deterministic) -- uneven, climbable 1 m steps, coloured by piece.
//   It hovers SF.alt over the roofs by her spawn, drifts round a slow circle and bobs. It CARRIES her: standing on any of its boxes (P.grounded on a top) she
//   moves with it; a box that rises into her lifts her; one that slides into her shoves her out (the 05c crane's rules). Its colliders (hull, bow steps, bridge,
//   the cargo columns merged into runs) are live STATIC boxes while she is within SF.near m (so bullets / the grapple / the jet hit them), off further out.
//   THE DOCK CRANE: on the tallest roof near it, a mast + a slewing jib + a trolley + a hook. Its loop: hook down onto the dock pad's crate, hoist, slew
//   (tracking the drifting ship), trolley + lower onto the bow pad, let go -- the crate rides the ship a while (a collider too) -- hoist, slew back; a new crate
//   waits on the dock. Perf PERFORMANCE: SKY FREIGHTER ON / OFF + its draws / tris. NOT YET: lanes / traffic, more ships, shooting crates loose.
const SFCULL = (() => { try { return localStorage.getItem('santa.sfcull') !== '0'; } catch (e) { return true; } })();
const SF = { on: (() => { try { return localStorage.getItem('santa.skyf2') === '1'; } catch (e) { return false; }   /* (Colin, Dec 14: OFF for now, 64 draws and he never goes up there; rebuild it better later) */ })(), built: false, g: null, crane: null, pos: new THREE.Vector3(), home: new THREE.Vector3(), t: 0,
  alt: 3.5, drift: 1.2, driftT: 48, bob: .32, bobT: 6.5, near: 90, boxes: [], live: false, rideB: null, carried: 0, draws: 0, tris: 0, cyc: 0, err: 0, cull: SFCULL };
const _sfA = new THREE.Vector3(), _sfB = new THREE.Vector3(), _sfM = new THREE.Matrix4(), _sfQ = new THREE.Quaternion(), _sfS = new THREE.Vector3(1, 1, 1);
function sfRand(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// ---- the look
function sfCrateTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#b4b4b4'; for (let x = 6; x < 60; x += 7) g.fillRect(x, 6, 3, 52); g.strokeStyle = '#5a5a5a'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.fillStyle = '#ffffff'; g.fillRect(8, 8, 6, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function sfBuild() { if (SF.built) return; SF.built = true; const G = SF.g = new THREE.Group(); G.name = 'sky freighter'; const cells = new Map();   /* style -> matrices */
  const put = (st, x, y, z, sx = 1, sy = 1, sz = 1) => { (cells.get(st) || cells.set(st, []).get(st)).push(new THREE.Matrix4().compose(_sfA.set(x, y, z), _sfQ.identity(), _sfB.set(sx, sy, sz))); };
  const halfW = z => z > 8 ? Math.max(.9, 4.5 - (z - 8) * .8) : 4.5, inHull = (x, y, z) => y > 0 && y < 3 && Math.abs(z) < 13 && Math.abs(x) < halfW(z), inBr = (x, y, z) => y > 3 && y < 7 && x > -3 && x < 3 && z > -13 && z < -9;
  for (let z = -12.5; z <= 12.5; z++) for (let y = .5; y < 3; y++) for (let x = -4; x <= 4; x++) { if (!inHull(x, y, z)) continue;
    const shell = !inHull(x - 1, y, z) || !inHull(x + 1, y, z) || !inHull(x, y - 1, z) || !inHull(x, y + 1, z) || !inHull(x, y, z - 1) || !inHull(x, y, z + 1); if (!shell) continue;
    const side = !inHull(x - 1, y, z) || !inHull(x + 1, y, z); let st = 0;
    if (y < 1) st = 5; else if (z > 10.5) st = 10; else if (y > 2 && side) st = 2; else if (y > 1 && y < 2 && side && ((z + 12.5) % 3 === 1)) st = 4; else if (side && z < -10) st = 7; else if (y > 2) st = 0;
    put(st, x, y, z); }
  for (let z = -12.5; z <= -9.5; z++) for (let y = 3.5; y < 7; y++) for (let x = -2.5; x <= 2.5; x++) { const sh = !inBr(x - 1, y, z) || !inBr(x + 1, y, z) || !inBr(x, y + 1, z) || !inBr(x, y, z - 1) || !inBr(x, y, z + 1); if (!sh) continue;
    const corner = (Math.abs(x) > 2 && (z < -12 || z > -10)); put(corner ? 9 : y > 4.5 && y < 6.5 && (z > -10 || Math.abs(x) > 2) ? 4 : y > 6 ? 3 : 8, x, y, z); }
  for (let y = 7.5; y < 10; y++) put(1, 0, y, -11, .5, 1, .5);   /* the mast */
  SF.meshes = []; for (const [st, L] of cells) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pjMat(st), L.length); L.forEach((M, i) => m.setMatrixAt(i, M)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); SF.meshes.push(m); }
  sfCargoBuild(G);
  sfJetsBuild(G);
  /* (1994, his 1993 slowdown: 'sky freighter 64' in the draw census) its instanced hull + cargo were frustumCulled = false (an instanced mesh's own bounds
     follow its instances; the cargo's change) -- drawn in every view and every shadow pass wherever the ship was. Now each has ONE fixed sphere round the whole
     ship (ship-local, the mast + the tallest cargo inside it): three culls it per camera, the shadow cameras included. Perf PERFORMANCE: SKY FREIGHTER CULL. */
  if (SF.cull) for (const m of [...SF.meshes, ...SF.cm.values()]) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4.5, 0), 17); m.frustumCulled = true; }
  // running lights
  { const lb = (c, x, y, z, s = .4) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, y, z); G.add(m); return m; };
    SF.lights = [lb(0xff2a2a, 4.62, 2.6, 0), lb(0xff2a2a, 4.62, 2.6, -8), lb(0x2aff6a, -4.62, 2.6, 0), lb(0x2aff6a, -4.62, 2.6, -8), lb(0xffffff, 0, 10.15, -11, .3)]; SF.blink = lb(0xffb02a, 0, 3.15, 12.4, .35);
    SF.pad = lb(0xffd23a, 0, 3.02, 10.3, 1); SF.pad.scale.set(2.2, .04, 2.2); }   /* the bow pad the crane sets its crate on */
  // the colliders (ship-local): the hull + its bow steps, the bridge; the cargo's own (per pallet, rebuilt when a block goes / comes back) follow
  SF.hullBoxes = [[-4.5, 0, -13, 4.5, 3, 8], [-3.7, 0, 8, 3.7, 3, 10], [-2.1, 0, 10, 2.1, 3, 12], [-.9, 0, 12, .9, 3, 13], [-3, 3, -13, 3, 7, -9]].map(l => ({ l, min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'metal', sf: 1 }));
  for (const P of SF.pal) sfPalBoxes(P); sfBoxList();
  sfPlace(); scene.add(G); try { sfCrane2(); } catch (e) { console.error('sf crane', e); } sfCount(); }
// ---- THE CARGO (pass 2, his on 1318: "PALLETS stacked with our in-game style breakable blocks ... mixed styles ... not the Rubik's-cube boxes ... EVERYTHING
// BUILDS ON EVERYTHING"): 9 x 4 pallets (1.5 m, a slatted wood deck) on the hold, each a stack of the world's own 0.5 m painted blocks (01 pjMat styles, by
// role: a body style + a cap course; heights heaped mid-deck so the top of the cargo stays the ship's high point). They break like the world's: a bullet takes
// ONE block (debris in its colour + its surface's impact, 09 bulletHit), a blast takes everything in its radius (03 explode), the blocks above drop into the
// gap; left alone SF.reb s, the missing ones rebuild lowest first (a cyan flash as each lands). Colliders: per pallet, its columns merged into boxes,
// rebuilt on every change. (Not the world's cell grid: the ship moves -- its blocks live in the ship's frame, drawn one instanced mesh per style.)
const SFC = { cell: .5, pal: 2, N: 4, deck: 3, slab: .15, xs: [-3, -1, 1, 3], zs: [-7, -5, -3, -1, 1, 3, 5, 7],   /* (Dec 8, his: no wall-run on the crates -- 2 m pallets, 4 x 4 blocks, butted together: long continuous faces, no 0.3 m gaps) */ reb: 7, rate: 18, flashT: .35, broken: 0, rebuilt: 0, blast: 0 };
const SFC_BODY = [0, 1, 5, 6, 7, 8, 2, 10, 0, 5], SFC_CAP = [3, 9, 2, 3, 8, 3];
function sfCargoBuild(G) { const R = sfRand(9071); SF.pal = []; let n = 0;
  for (const z of SFC.zs) for (const x of SFC.xs) { const mound = 1 - Math.abs(x) / 3 * .45 - Math.abs(z) / 7 * .55, r = R(), r2 = R();
    if (r < .1 && Math.abs(z) > 2 && !(Math.abs(x) === 3 && Math.abs(z) <= 5)) { SF.pal.push(sfPalMake(x, z, null, 0, 0, R)); continue; }   /* an empty pallet: a step / a gap to walk */
    const wall = Math.abs(x) === 3 && Math.abs(z) <= 5;   /* (his: wall-run on the ship) the side rows amidships: a long flat face 4-4.5 m high, either side (a jump clears 3 m: lower, she just lands on top) */
    const h = wall ? 8 + Math.floor(r2 * 2) : Math.max(1, Math.min(9, Math.round(1 + mound * 8 * (.55 + r2 * .6)))), body = SFC_BODY[Math.floor(R() * SFC_BODY.length)], cap = R() < .7 ? SFC_CAP[Math.floor(R() * SFC_CAP.length)] : body;
    SF.pal.push(sfPalMake(x, z, body, cap, h, R, wall)); n++; }
  // the pallet decks: wood slats + runners (one merged mesh)
  { const geos = []; for (const P of SF.pal) { for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(SFC.pal - .04, .05, .24); g.translate(P.x, SFC.deck + SFC.slab - .025, P.z - .85 + k * .34); geos.push(g); }
      for (const xx of [-.85, 0, .85]) { const g = new THREE.BoxGeometry(.16, .1, SFC.pal - .04); g.translate(P.x + xx, SFC.deck + .05, P.z); geos.push(g); } }
    const m = new THREE.Mesh(sfMerge(geos), new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: .85, metalness: .05 })); m.castShadow = m.receiveShadow = true; G.add(m); }
  // one instanced mesh per block style (capacity: every block it could ever hold)
  const cap = new Map(); for (const P of SF.pal) for (const c of P.orig) for (const st of c) cap.set(st, (cap.get(st) || 0) + 1);
  SF.cm = new Map(); for (const [st, k] of cap) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(SFC.cell, SFC.cell, SFC.cell), pjMat(st), k); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.setColorAt(0, new THREE.Color(1, 1, 1)); G.add(m); SF.cm.set(st, m); }
  sfCargoDraw(); }
function sfPalMake(x, z, body, cap, h, R, wall) { const P = { x, z, cols: [], orig: [], boxes: [], hitT: -99, flash: [] };
  const shape = body === null || wall ? 0 : Math.floor(R() * 4);   /* 0 block, 1 stepped, 2 pyramid, 3 a tower in the middle */
  const N = SFC.N, mid = v => v === 1 || v === 2; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { let hh = h; if (body === null) hh = 0; else if (shape === 1) hh = Math.max(1, h - Math.floor(a / 2) * 2); else if (shape === 2) hh = Math.max(1, h - (!mid(a)) - (!mid(b))); else if (shape === 3 && mid(a) && mid(b)) hh = Math.min(10, h + 2);
    const col = []; for (let y = 0; y < hh; y++) col.push(y === hh - 1 && hh > 1 ? cap : body); P.cols.push(col); P.orig.push(col.slice()); }
  return P; }
function sfMerge(geos) { let n = 0; for (const g of geos) n += g.index.count; const pos = [], nor = [], idx = []; let base = 0;
  for (const g of geos) { const p = g.attributes.position.array, q = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); } for (const i of g.index.array) idx.push(i + base); base += p.length / 3; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out; }
const _sfC = new THREE.Color(), _sfCW = new THREE.Color(1, 1, 1), _sfCF = new THREE.Color(.55, 2.2, 2.6);
/* the column height at grid (gx, gz) over the whole hold (pallets butt together): for the buried-block cull */
function sfColH(gx, gz) { const N = SFC.N, pa = Math.floor(gx / N), pb = Math.floor(gz / N); const P = SF.palAt && SF.palAt[pa * 64 + pb]; if (!P) return 0; return P.cols[(gx - pa * N) * N + (gz - pb * N)].length; }
function sfCargoDraw() { for (const m of SF.cm.values()) m.count = 0; const now = SF.t, N = SFC.N; let culled = 0;
  if (!SF.palAt) { SF.palAt = {}; SF.gx0 = Math.round((SFC.xs[0] - SFC.pal / 2) / SFC.cell); SF.gz0 = Math.round((SFC.zs[0] - SFC.pal / 2) / SFC.cell);
    for (const P of SF.pal) { P.ga = Math.round((P.x - SFC.pal / 2) / SFC.cell) - SF.gx0; P.gb = Math.round((P.z - SFC.pal / 2) / SFC.cell) - SF.gz0; SF.palAt[(P.ga / N) * 64 + P.gb / N] = P; } }
  for (const P of SF.pal) for (let c = 0; c < N * N; c++) { const a = Math.floor(c / N), b = c % N, col = P.cols[c], gx = P.ga + a, gz = P.gb + b;
    const hm = Math.min(sfColH(gx - 1, gz), sfColH(gx + 1, gz), sfColH(gx, gz - 1), sfColH(gx, gz + 1));   /* a block below this height, under another block, is walled in on every side */
    for (let y = 0; y < col.length; y++) { if (y < col.length - 1 && y < hm && !(P.flash[c * 16 + y] && now - P.flash[c * 16 + y] < SFC.flashT)) { culled++; continue; }   /* (buried: not drawn; the colliders + hits are unchanged) */
      const m = SF.cm.get(col[y]), i = m.count++; m.setMatrixAt(i, _sfM.makeTranslation(P.x - SFC.pal / 2 + (a + .5) * SFC.cell, SFC.deck + SFC.slab + (y + .5) * SFC.cell, P.z - SFC.pal / 2 + (b + .5) * SFC.cell));
      const fl = P.flash[c * 16 + y]; m.setColorAt(i, fl && now - fl < SFC.flashT ? _sfC.copy(_sfCF).lerp(_sfCW, (now - fl) / SFC.flashT) : _sfCW); } }
  for (const m of SF.cm.values()) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } SF.cargoDirty = false; SFC.culled = culled; }
// a pallet's colliders: rows of equal-height columns merged, then equal rows merged; + the slatted deck
function sfPalBoxes(P) { const out = [[P.x - SFC.pal / 2, SFC.deck, P.z - SFC.pal / 2, P.x + SFC.pal / 2, SFC.deck + SFC.slab, P.z + SFC.pal / 2]], runs = [];
  const N = SFC.N; for (let a = 0; a < N; a++) { let b = 0; while (b < N) { const h = P.cols[a * N + b].length; if (!h) { b++; continue; } let e = b; while (e + 1 < N && P.cols[a * N + e + 1].length === h) e++; runs.push([a, a, b, e, h]); b = e + 1; } }
  for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) { const A = runs[i], B = runs[j]; if (A && B && B[0] === A[1] + 1 && B[2] === A[2] && B[3] === A[3] && B[4] === A[4]) { A[1] = B[0]; runs[j] = null; } }
  for (const r of runs) if (r) out.push([P.x - SFC.pal / 2 + r[0] * SFC.cell, SFC.deck + SFC.slab, P.z - SFC.pal / 2 + r[2] * SFC.cell, P.x - SFC.pal / 2 + (r[1] + 1) * SFC.cell, SFC.deck + SFC.slab + r[4] * SFC.cell, P.z - SFC.pal / 2 + (r[3] + 1) * SFC.cell]);
  const live = SF.live; if (live) for (const b of P.boxes) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); }
  P.boxes = out.map(l => ({ l, min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'concrete', sf: 1, pal: P })); if (SF.pos) sfBoxPlace(P.boxes); if (live) for (const b of P.boxes) STATIC.push(b); }
function sfBoxList() { SF.boxes = SF.hullBoxes.slice(); for (const P of SF.pal) for (const b of P.boxes) SF.boxes.push(b); }
function sfBoxPlace(L) { for (const b of L) { const l = b.l; b.min.set(SF.pos.x + l[0], SF.pos.y + l[1], SF.pos.z + l[2]); b.max.set(SF.pos.x + l[3], SF.pos.y + l[4], SF.pos.z + l[5]); } }
// which block a world point is in: [pallet, column, level] or null
function sfCellAt(p) { if (!SF.built || !SF.on || !SF.pal) return null; const lx = p.x - SF.pos.x, ly = p.y - SF.pos.y - SFC.deck - SFC.slab, lz = p.z - SF.pos.z; if (ly < 0 || ly > 6 || Math.abs(lx) > 4.05 || Math.abs(lz) > 8.05) return null;
  for (const P of SF.pal) { const u = lx - (P.x - SFC.pal / 2), v = lz - (P.z - SFC.pal / 2); if (u < 0 || v < 0 || u >= SFC.pal || v >= SFC.pal) continue; const c = Math.floor(u / SFC.cell) * SFC.N + Math.floor(v / SFC.cell), y = Math.floor(ly / SFC.cell);
    return y < P.cols[c].length ? [P, c, y] : null; } return null; }
function sfBreak(P, c, y, burst) { const st = P.cols[c][y], a = Math.floor(c / SFC.N), b = c % SFC.N; P.cols[c].splice(y, 1); P.hitT = SF.t; SFC.broken++;
  const wx = SF.pos.x + P.x - SFC.pal / 2 + (a + .5) * SFC.cell, wy = SF.pos.y + SFC.deck + SFC.slab + (y + .5) * SFC.cell, wz = SF.pos.z + P.z - SFC.pal / 2 + (b + .5) * SFC.cell, col = (typeof FAMCOL !== 'undefined' && FAMCOL['pj' + st]) || 0x6a6470;
  try { for (let i = 0; i < (burst ? 5 : 3); i++) spawnDebris(wx + rand(-.15, .15), wy + rand(-.1, .15), wz + rand(-.15, .15), rand(-2.5, 2.5) * (burst ? 2 : 1), rand(1.5, 4.5), rand(-2.5, 2.5) * (burst ? 2 : 1), col, rand(.09, .16), 2.5, 8, 'pj' + st); } catch (e) {}
  for (let k = y; k < 16; k++) P.flash[c * 16 + k] = undefined;   /* (the blocks above drop one course: no stale flash) */
  return st; }
// 09 bulletHit: a shot inside a cargo block takes it
function sfCargoShot(p) { if (sfDwShot(p)) return 'block_metal'; const h = sfCellAt(p); if (!h) return null; const st = sfBreak(h[0], h[1], h[2], false); sfPalBoxes(h[0]); sfBoxList(); SF.cargoDirty = true; return 'block_' + ((typeof PJSURF !== 'undefined' && PJSURF[st]) || 'rock'); }
// 03 explode: a blast takes every block in its radius
function sfCargoBlast(p, R) { if (!SF.built || !SF.on || !SF.pal || p.distanceTo(SF.pos) > R + 12) return; let n = 0;
  for (const P of SF.pal) { let hit = false; for (let c = 0; c < SFC.N * SFC.N; c++) { const a = Math.floor(c / SFC.N), b = c % SFC.N, x = SF.pos.x + P.x - SFC.pal / 2 + (a + .5) * SFC.cell, z = SF.pos.z + P.z - SFC.pal / 2 + (b + .5) * SFC.cell;
      for (let y = P.cols[c].length - 1; y >= 0; y--) { const wy = SF.pos.y + SFC.deck + SFC.slab + (y + .5) * SFC.cell; if (Math.hypot(x - p.x, wy - p.y, z - p.z) < R) { sfBreak(P, c, y, true); hit = true; n++; } } }
    if (hit) sfPalBoxes(P); }
  if (n) { sfBoxList(); SF.cargoDirty = true; SFC.blast += n; } }
// the rebuild: a pallet left alone SFC.reb s gets its blocks back, lowest course first, SFC.rate a second
function sfCargoTick(dt) { SF.rebAcc = (SF.rebAcc || 0) + dt * SFC.rate; let budget = Math.floor(SF.rebAcc); SF.rebAcc -= budget; let changed = false;
  for (const P of SF.pal) { if (SF.t - P.hitT < SFC.reb) continue; let any = false;
    while (budget > 0) { let best = -1, by = 99; for (let c = 0; c < SFC.N * SFC.N; c++) { const L = P.cols[c].length; if (L < P.orig[c].length && L < by) { by = L; best = c; } } if (best < 0) break;
      P.cols[best].push(P.orig[best][by]); P.flash[best * 16 + by] = SF.t; budget--; any = true; SFC.rebuilt++; }
    if (any) { sfPalBoxes(P); changed = true; } if (budget <= 0) break; }
  if (changed) { sfBoxList(); SF.cargoDirty = true; try { sfxSet('clang', .08, 1.6, 1.8); } catch (e) {} }
  if (SF.cargoDirty || SF.pal.some(P => P.flash.some(t => t !== undefined && SF.t - t < SFC.flashT + .05))) sfCargoDraw(); }
// ---- THE JETS (pass 2, his: "they read as unclear and look UPSIDE DOWN ... nozzles point down, with housings, glow inside the bell, a heat shimmer / exhaust, no
// glow balls"): four nacelles on pylons under the hull. Each: a ribbed housing (collar + band + intake grille), a BELL nozzle (a lathe that flares DOWN, dark
// outside, a hot gradient inside), a glowing throat disc up in the bell, a flame that is WIDE at the throat and tapers DOWN (the jet's flame shader, 05q), and
// a heat-shimmer plume under it (two crossed planes, a scrolling noise, additive and faint). Gimballed a few degrees with the drift.
const SFJ_FS = `uniform float uT; uniform vec3 uC; varying vec2 vU;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ float y = vU.y, x = abs(vU.x - .5) * 2.; float w = n(vec2(vU.x * 5. + sin(y * 9. + uT * 3.) * .4, y * 4. + uT * 3.2)) * n(vec2(vU.x * 11., y * 7. + uT * 5.));
    float a = w * smoothstep(1., .35, x) * smoothstep(0., .25, y) * smoothstep(1., .55, y) * .55; gl_FragColor = vec4(uC * a, a); }`;
const SFJ_VS = 'varying vec2 vU; void main(){ vU = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
function sfJetsBuild(G) { SF.flames = []; SF.jets = []; SF.shim = [];
  const mH = new THREE.MeshStandardMaterial({ color: 0x2c3048, roughness: .45, metalness: .65 }), mBand = pjMat(9), mDark = new THREE.MeshStandardMaterial({ color: 0x15161e, roughness: .6, metalness: .7, side: THREE.DoubleSide });
  const mIn = new THREE.ShaderMaterial({ side: THREE.BackSide, toneMapped: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; varying float vY; void main(){ float k = smoothstep(-.8, 0., vY); vec3 c = mix(vec3(.05, .25, .35), vec3(1.2, 2.4, 2.6), k * k) * (.9 + .1 * sin(uT * 31.)); gl_FragColor = vec4(c, 1.); }' });
  const bellPts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; bellPts.push(new THREE.Vector2(.46 + .42 * Math.pow(u, 1.6), -u * .8)); }
  const bell = new THREE.LatheGeometry(bellPts, 22), inner = new THREE.LatheGeometry(bellPts.map(p => new THREE.Vector2(p.x - .035, p.y)), 22);
  const hous = new THREE.CylinderGeometry(.7, .62, 1.05, 16), collar = new THREE.CylinderGeometry(.76, .76, .14, 16), band = new THREE.CylinderGeometry(.74, .74, .1, 16), rib = new THREE.BoxGeometry(.08, .9, .12), pyl = new THREE.BoxGeometry(.5, .6, 1.6), throat = new THREE.CircleGeometry(.44, 20);
  const fl = new THREE.ConeGeometry(.42, 1, 18, 1, true); fl.rotateX(Math.PI); fl.translate(0, -.5, 0);   /* (pass 2: WIDE at the throat, the tip DOWN -- it was flipped) */
  const plane = new THREE.PlaneGeometry(1.5, 3.2); plane.translate(0, -1.6, 0);
  for (const [x, z] of [[2.6, 6.8], [-2.6, 6.8], [2.6, -6.6], [-2.6, -6.6]]) { const J = new THREE.Group(); J.position.set(x, -.05, z); G.add(J);
    const add = (geo, mat, y, sx = 1) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; J.add(m); return m; };
    add(pyl, mH, -.05); const nac = new THREE.Group(); nac.position.y = -.3; J.add(nac); const N = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; nac.add(m); return m; };
    { const at = (g, x, y, z, ry = 0) => g.clone().applyMatrix4(_sfM.compose(_sfA.set(x, y, z), _sfQ.setFromAxisAngle(_sfB.set(0, 1, 0), ry), _sfS.set(1, 1, 1)));   /* (one mesh per material per nacelle: 4 draws, not 14) */
      N(sfMerge([at(hous, 0, -.55, 0), at(collar, 0, -.05, 0)]), mH, 0); const dk = [at(collar, 0, -1.05, 0), at(bell, 0, -1.1, 0)];
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; dk.push(at(rib, Math.sin(a) * .68, -.55, Math.cos(a) * .68, a)); } N(sfMerge(dk), mDark, 0); }
    N(band, mBand, -.62); const bi = N(inner, mIn, -1.1); const th = N(throat, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 2.8), toneMapped: false }), -1.12); th.rotation.x = Math.PI / 2;
    const f = new THREE.Mesh(fl, typeof jvFlameMat === 'function' ? jvFlameMat('#f2ffff', '#36f4ff') : new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.y = -1.14; f.scale.set(1, 2.1, 1); f.renderOrder = 3; nac.add(f); SF.flames.push(f);
    for (let k = 0; k < 2; k++) { const sm = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(.45, .8, 1) } }, vertexShader: SFJ_VS, fragmentShader: SFJ_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
      const p = new THREE.Mesh(plane, sm); p.position.y = -1.9; p.rotation.y = k * Math.PI / 2 + .4; p.renderOrder = 4; nac.add(p); SF.shim.push(p); }
    SF.jets.push({ J, nac, inner: bi }); }
  SF.jetIn = mIn; }
function sfJetsTick(dt) { for (let i = 0; i < SF.flames.length; i++) { const f = SF.flames[i]; f.scale.y = 2.0 + Math.sin(SF.t * 23 + i) * .15 + Math.sin(SF.t * 41 + i * 2) * .06; f.scale.x = f.scale.z = 1 + Math.sin(SF.t * 37 + i) * .04; if (f.material.uniforms) { f.material.uniforms.uK.value = .85; f.material.uniforms.uT.value = SF.t; } }
  for (const p of SF.shim) p.material.uniforms.uT.value = SF.t; if (SF.jetIn) SF.jetIn.uniforms.uT.value = SF.t;
  const vx = (SF.vx || 0), vz = (SF.vz || 0); for (const J of SF.jets) { J.nac.rotation.x += (clamp(-vz * .35, -.12, .12) - J.nac.rotation.x) * Math.min(1, 3 * dt); J.nac.rotation.z += (clamp(vx * .35, -.12, .12) - J.nac.rotation.z) * Math.min(1, 3 * dt); } }
// where: the roofs near her spawn -- the ship over the tallest stretch it can clear, the crane on the tallest roof beside it
function sfPlace() { const P = player, c = P.pos.clone(); let best = null;
  for (let r = 16; r <= 46; r += 6) for (let a = 0; a < 6.283; a += .5) { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; let top = 0; for (let dx = -8; dx <= 8; dx += 2) for (let dz = -16; dz <= 16; dz += 2) top = Math.max(top, floorBelow(x + dx, z + dz, 80));
    const s = -Math.abs(top - 14) - r * .05; if (!best || s > best.s) best = { s, x, z, top }; }
  SF.home.set(best.x, best.top + SF.alt + 1.2, best.z); SF.pos.copy(SF.home); SF.g.position.copy(SF.pos); SF.roofTop = best.top; }
// ---- THE DOCK CRANE (pass 2, his: "the crane floats in mid-air with nothing holding it up ... a real grounded tower crane ... really tall, maybe climbable"):
// the city's own tower crane (05c craneMake: the 05b look, ledges spiralling up the mast, shootable / collapsing / raining back, the riding tiles) on the
// STREET beside the ship, tall enough that its jib clears the cargo; its working cycle: a container from the street by its foot -> the freighter's bow pad.
// THE DUMBWAITER (his old idea): the mast is hollow -- a lift car rides INSIDE it. Press LIFT standing in it (or SHOOT the call panel at its foot) and it ZINGS
// her up to the top ledge (DW.v m/s); then it sinks back down slowly -- the RECHARGE (DW.charge s): the panel is red with a filling bar, green when ready.
const DW = { v: 16, acc: 30, hold: 1.4, charge: 12, st: 'ready', y: 0, vy: 0, t: 0, ride: false, rides: 0, shots: 0 };
function sfCrane2() { const hp = SF.home, pad = _sfA.set(hp.x, 0, hp.z + 10.3).clone(); let best = null;
  for (let gx = -30; gx <= 30; gx += 1.5) for (let gz = -30; gz <= 34; gz += 1.5) { const x = hp.x + gx, z = hp.z + gz; if (Math.abs(gx) < 8 && gz > -17 && gz < 17) continue;   /* (not under the hull) */
    const d = Math.hypot(x - pad.x, z - pad.z); if (d < 10 || d > 22) continue; if (floorBelow(x, z, 3) > .45) continue; let ok = true;
    for (let dx = -3; dx <= 3 && ok; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) if (floorBelow(x + dx, z + dz, 60) > .6) { ok = false; break; }   /* a clear 6 x 6 m of street, nothing over it */
    if (!ok) continue; const sc = Math.abs(d - 15); if (!best || sc < best.sc) best = { sc, x, z, d }; }
  if (!best) { console.warn('sf crane: no clear street'); return; }
  const gy = groundUnder(best.x, best.z, 1), h = Math.round(hp.y + 13 - gy), jib = Math.ceil(best.d + 7);
  const C = SF.crane = craneMake(best.x, best.z, { h, jib }); C.sf = 1;
  const away = _sfB.set(best.x - pad.x, 0, best.z - pad.z).normalize(); craneProgram(C, [best.x + away.x * 7, best.z + away.z * 7], [pad.x, pad.z]);
  sfDwBuild(C); }
// the shaft: the mast's solid boxes come out; three thin walls (the door face open: the one the top ledge sits on) + a ceiling under the mast head
function sfDwBuild(C) { const mb = new THREE.Box3(); for (const ch of C.chunks) if (/^mast_\d/.test(ch.name)) mb.union(new THREE.Box3().copy(ch.box).applyMatrix4(ch.m.matrixWorld));
  for (let i = C.tiles.length - 1; i >= 0; i--) { const T = C.tiles[i]; if (T.box && T.ch && /^mast_\d/.test(T.ch.name) && T.obj === T.ch.m) { craneTileOn(T, false); C.tiles.splice(i, 1); } }
  const cx = (mb.min.x + mb.max.x) / 2, cz = (mb.min.z + mb.max.z) / 2, y0 = Math.max(C.base.y + 1.24, ...C.chunks.filter(ch => ch.name === 'mast_base').map(ch => new THREE.Box3().copy(ch.box).applyMatrix4(ch.m.matrixWorld).max.y)),   /* (the car rests ON the plinth's collider) */ last = C.ledges[C.ledges.length - 1], f = (C.ledges.length - 1) % 4, top = last.getWorldPosition(new THREE.Vector3()).y + .175, yTop = mb.max.y - 1.15;
  DW.C = C; DW.cx = cx; DW.cz = cz; DW.y0 = y0; DW.top = top; DW.y = y0; DW.face = f; const W = (x0, z0, x1, z1, ya, yb) => ({ min: new THREE.Vector3(x0, ya, z0), max: new THREE.Vector3(x1, yb, z1), m: null, surf: 'metal', dw: 1 });
  const r0 = .98, r1 = 1.22, walls = []; for (let k = 0; k < 4; k++) { if (k === f) continue; const dx = k === 0 ? 1 : k === 2 ? -1 : 0, dz = k === 1 ? 1 : k === 3 ? -1 : 0;
    walls.push(dx ? W(cx + (dx > 0 ? r0 : -r1), cz - r1, cx + (dx > 0 ? r1 : -r0), cz + r1, y0, yTop + 1.1) : W(cx - r1, cz + (dz > 0 ? r0 : -r1), cx + r1, cz + (dz > 0 ? r1 : -r0), y0, yTop + 1.1)); }
  walls.push(W(cx - 1.3, cz - 1.3, cx + 1.3, cz + 1.3, Math.max(top + 2.3, yTop - .1), yTop + 1.1));   /* the ceiling: the mast head */
  DW.walls = walls; DW.plate = W(cx - .8, cz - .8, cx + .8, cz + .8, y0 - .15, y0); for (const w of walls) STATIC.push(w); STATIC.push(DW.plate);
  // the car: a yellow deck, four neon posts, a rail ring; the shaft's rails; the call panel on the door face at her chest height
  const car = DW.car = new THREE.Group(); { const d = new THREE.Mesh(new THREE.BoxGeometry(1.6, .15, 1.6), pjMat(3)); d.position.y = -.075; d.castShadow = d.receiveShadow = true; car.add(d);
    const pm = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.6, 1.8), toneMapped: false }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.07, 1.1, .07), pm); p.position.set(sx * .74, .55, sz * .74); car.add(p); }
    for (const yy of [.02, 1.1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.04, .025, 4, 4), pm); r.rotation.set(Math.PI / 2, 0, Math.PI / 4); r.position.y = yy; car.add(r); } }
  car.position.set(cx, y0, cz); scene.add(car);
  { const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(.15, .7, .85), toneMapped: false }), L = yTop - y0; for (const [ax, az] of [[-1, -1], [1, 1]]) { const fx = f === 0 ? -1 : f === 2 ? 1 : ax, fz = f === 1 ? -1 : f === 3 ? 1 : az;
      const r = new THREE.Mesh(new THREE.BoxGeometry(.05, L, .05), rm); r.position.set(cx + fx * .9, y0 + L / 2, cz + fz * .9); scene.add(r); (DW.rails || (DW.rails = [])).push(r); } }
  const n = new THREE.Vector3(f === 0 ? 1 : f === 2 ? -1 : 0, 0, f === 1 ? 1 : f === 3 ? -1 : 0), side = new THREE.Vector3(-n.z, 0, n.x);
  const pan = DW.panel = new THREE.Group(); pan.position.set(cx + n.x * 1.34 + side.x * 1.55, y0 + 1.15, cz + n.z * 1.34 + side.z * 1.55); pan.lookAt(pan.position.clone().add(n)); scene.add(pan);
  { const bx = new THREE.Mesh(new THREE.BoxGeometry(.5, .7, .16), pjMat(8)); pan.add(bx); DW.lamp = new THREE.Mesh(new THREE.CircleGeometry(.13, 16), new THREE.MeshBasicMaterial({ color: 0x2aff6a, toneMapped: false })); DW.lamp.position.set(0, .12, .085); pan.add(DW.lamp);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(.36, .07), new THREE.MeshBasicMaterial({ color: 0x101018 })); bg.position.set(0, -.18, .083); pan.add(bg);
    DW.bar = new THREE.Mesh(new THREE.PlaneGeometry(.34, .05).translate(.17, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.6, 1.8), toneMapped: false })); DW.bar.position.set(-.17, -.18, .086); pan.add(DW.bar);
    const ar = new THREE.Mesh(new THREE.ConeGeometry(.08, .12, 3), DW.lamp.material); ar.position.set(0, .3, .085); pan.add(ar); }
  try { aimRegister(2, 'lift', add => { if (SF.on && DW.st === 'ready' && DW.C && DW.C.state === 'run') add(() => DW.panel.getWorldPosition(new THREE.Vector3()), .4, DW); }); } catch (e) {} }
function sfDwGo(src) { if (DW.st !== 'ready' || !DW.C || DW.C.state !== 'run') return false; const P = player;
  DW.ride = Math.abs(P.pos.x - DW.cx) < .85 && Math.abs(P.pos.z - DW.cz) < .85 && P.pos.y > DW.y - .3 && P.pos.y < DW.y + .9; DW.st = 'up'; DW.vy = 0; DW.src = src; if (DW.ride) DW.rides++;
  try { sfxSet('clang', .3, 1.5, 1.7); if (typeof sfxSet === 'function') sfxSet('powerup', .35, 1.3, 1.4); } catch (e) {} return true; }
function sfDwShot(p) { if (!DW.panel || !DW.panel.visible) return false; if (DW.panel.getWorldPosition(_sfA).distanceTo(p) > .45) return false; DW.shots++; sfDwGo('shot'); return true; }
function sfDwTick(dt) { if (!DW.car) return; const C = DW.C, P = player, on = SF.on && C.state === 'run';
  DW.car.visible = DW.panel.visible = on; for (const r of DW.rails) r.visible = on; for (const w of [...DW.walls, DW.plate]) { const i = STATIC.indexOf(w); if (on && i < 0) STATIC.push(w); else if (!on && i >= 0) STATIC.splice(i, 1); }
  if (!on) { DW.st = 'ready'; DW.y = DW.y0; DW.ride = false; return; }
  const onCar = Math.abs(P.pos.x - DW.cx) < .85 && Math.abs(P.pos.z - DW.cz) < .85 && Math.abs(P.pos.y - DW.y) < .2 && P.vel.y <= .5;
  if (DW.st === 'up') { DW.vy = Math.min(DW.v, DW.vy + DW.acc * dt); DW.y = Math.min(DW.top, DW.y + DW.vy * dt); if (DW.ride || onCar) { P.pos.y = DW.y; P.vel.y = 0; DW.ride = true; }
    if (Math.random() < dt * 40) try { puff(new THREE.Vector3(DW.cx + rand(-.6, .6), DW.y - .3, DW.cz + rand(-.6, .6)), new THREE.Vector3(0, -3, 0), .35, .06, .2, 0xffffff, 0x36f4ff, true, .8, 2); } catch (e) {}
    if (DW.y >= DW.top) { DW.st = 'top'; DW.t = DW.hold; try { sfxSet('clang', .3, .9, 1); } catch (e) {} } }
  else if (DW.st === 'top') { if (onCar) { P.pos.y = DW.y; if (P.vel.y < 0) P.vel.y = 0; } if ((DW.t -= dt) <= 0) { DW.st = 'down'; DW.ride = false; } }
  else if (DW.st === 'down') { const sp = (DW.top - DW.y0) / DW.charge; DW.y = Math.max(DW.y0, DW.y - sp * dt); if (onCar) { P.pos.y = DW.y; if (P.vel.y < 0) P.vel.y = 0; }
    if (DW.y <= DW.y0) { DW.st = 'ready'; try { sfxSet('ui', .3, 1.5, 1.6); } catch (e) {} } }
  else if (onCar && P.vel.y < 0) P.vel.y = 0;
  DW.car.position.y = DW.y; DW.plate.min.y = DW.y - .15; DW.plate.max.y = DW.y;
  const k = DW.st === 'ready' ? 1 : DW.st === 'down' ? 1 - (DW.y - DW.y0) / (DW.top - DW.y0) : 0; DW.bar.scale.x = Math.max(.02, k); DW.lamp.material.color.setHex(DW.st === 'ready' ? 0x2aff6a : 0xff3a3a);
  // the LIFT button: standing in the car (or at its door) while it is ready
  const near = Math.hypot(P.pos.x - DW.cx, P.pos.z - DW.cz) < 2.2 && Math.abs(P.pos.y - DW.y0) < 1.6 && DW.st === 'ready' && !selecting; const b = sfDwBtn(); const d = near ? 'flex' : 'none'; if (b.style.display !== d) b.style.display = d; }
function sfDwBtn() { if (DW.btn) return DW.btn; const b = document.createElement('div'); b.textContent = 'LIFT ▲'; b.style.cssText = 'position:fixed;right:18px;top:42%;padding:10px 14px;border-radius:12px;border:2px solid #2aff6a;background:rgba(10,20,16,.6);color:#bfffd8;display:none;align-items:center;justify-content:center;font:800 14px system-ui,sans-serif;letter-spacing:.12em;z-index:41;touch-action:none;user-select:none;-webkit-user-select:none';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sfDwGo('button'); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(b); return DW.btn = b; }
// ---- every frame (10 update, after the crane)
function sfTick(dt) { if (!SF.on) { if (SF.built) { SF.g.visible = false; if (SF.crane) { SF.crane.g.visible = false; for (const T of SF.crane.tiles) craneTileOn(T, false); const i = cranes.indexOf(SF.crane); if (i >= 0) cranes.splice(i, 1); } sfDwTick(0); sfLive(false); } return; }
  if (selecting) return; if (!SF.built) { if (!model || !player) return; sfBuild(); } SF.g.visible = true; if (SF.crane && !cranes.includes(SF.crane)) { cranes.push(SF.crane); SF.crane.g.visible = true; for (const T of SF.crane.tiles) if (!T.ch || !T.ch.dead) craneTileOn(T, true); } SF.t += dt; const P = player;
  // she rides? (before it moves): grounded on the top of one of its boxes
  SF.rideB = null; if (SF.live && P.grounded) for (const b of SF.boxes) if (Math.abs(P.pos.y - b.max.y) < .15 && P.pos.x > b.min.x - .1 && P.pos.x < b.max.x + .1 && P.pos.z > b.min.z - .1 && P.pos.z < b.max.z + .1) { SF.rideB = b; break; }
  const old = _sfB.copy(SF.pos), w = SF.t / SF.driftT * 6.283; SF.pos.set(SF.home.x + Math.sin(w) * SF.drift, SF.home.y + Math.sin(SF.t / SF.bobT * 6.283) * SF.bob, SF.home.z + Math.cos(w) * SF.drift * .6);
  const dx = SF.pos.x - old.x, dy = SF.pos.y - old.y, dz = SF.pos.z - old.z; SF.g.position.copy(SF.pos); SF.g.rotation.z = Math.sin(SF.t * .7) * .012; SF.g.rotation.x = Math.sin(SF.t * .53) * .008;   /* (a hair of roll for life; the colliders stay level) */
  sfBoxPlace(SF.boxes); SF.vx = dx / Math.max(1e-4, dt); SF.vz = dz / Math.max(1e-4, dt);
  const near = Math.hypot(P.pos.x - SF.pos.x, P.pos.z - SF.pos.z) < SF.near; sfLive(near);
  if (SF.rideB) { P.pos.x += dx; P.pos.y = SF.rideB.max.y; P.pos.z += dz; if (P.vel.y < 0) P.vel.y = 0; SF.carried += Math.hypot(dx, dz); }   /* carried: its move is hers */
  if (near) for (const b of SF.boxes) { if (b === SF.rideB) continue; if (P.pos.x + HALF <= b.min.x || P.pos.x - HALF >= b.max.x || P.pos.z + HALF <= b.min.z || P.pos.z - HALF >= b.max.z || P.pos.y >= b.max.y || P.pos.y + HEIGHT <= b.min.y) continue;
    if (b.max.y - P.pos.y < .6) { P.pos.y = b.max.y; if (P.vel.y < 0) P.vel.y = 0; continue; }   /* a top that rose into her feet lifts her */
    const px = Math.min(P.pos.x + HALF - b.min.x, b.max.x - (P.pos.x - HALF)), pz = Math.min(P.pos.z + HALF - b.min.z, b.max.z - (P.pos.z - HALF)); if (px < pz) P.pos.x += P.pos.x < (b.min.x + b.max.x) / 2 ? -px : px; else P.pos.z += P.pos.z < (b.min.z + b.max.z) / 2 ? -pz : pz; }
  sfJetsTick(dt); sfCargoTick(dt);
  SF.blink.visible = Math.sin(SF.t * 3.2) > .2; sfDwTick(dt); }
function sfLive(on) { if (on === SF.live) return; SF.live = on; const add = b => { if (!STATIC.includes(b)) STATIC.push(b); }, rem = b => { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); };
  for (const b of SF.boxes) on ? add(b) : rem(b); }
function sfCount() { let d = 0, t = 0; const walk = o => { o.traverse(m => { if (!m.isMesh || !m.visible) return; d++; const g = m.geometry, tr = (g.index ? g.index.count : g.attributes.position.count) / 3; t += tr * (m.isInstancedMesh ? m.count : 1); }); };
  walk(SF.g); if (SF.crane) walk(SF.crane.g); if (DW.car) { walk(DW.car); walk(DW.panel); d += 2; } SF.draws = d; SF.tris = Math.round(t); }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKY FREIGHTER: ' + (SF.on ? 'ON' : 'OFF') + (SF.built ? '  (' + SF.draws + ' draws, ' + (SF.tris / 1000).toFixed(1) + 'k tris, ' + SF.boxes.length + ' colliders)' : ''); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SF.on = !SF.on; try { localStorage.setItem('santa.skyf2', SF.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.sf = { SF, top: () => { let best = null; for (const b of SF.boxes) if (b.pal && (!best || b.max.y > best.max.y)) best = b; return best && [(best.min.x + best.max.x) / 2, best.max.y, (best.min.z + best.max.z) / 2]; },
  info: () => ({ on: SF.on, built: SF.built, pos: SF.pos.toArray().map(v => +v.toFixed(2)), live: SF.live, riding: !!SF.rideB, carried: +SF.carried.toFixed(2), draws: SF.draws, tris: SF.tris, boxes: SF.boxes.length, blocks: SF.pal ? SF.pal.reduce((n, P) => n + P.cols.reduce((m, c) => m + c.length, 0), 0) : 0, broken: SFC.broken, rebuilt: SFC.rebuilt, roof: SF.roofTop, crane: SF.crane ? { base: SF.crane.base.toArray().map(v => +v.toFixed(1)), state: SF.crane.state, leg: SF.crane.legs && SF.crane.legs[SF.crane.leg].k, ledges: SF.crane.ledges.length } : null, dw: { st: DW.st, y: +(DW.y - DW.y0).toFixed(2), top: +(DW.top - DW.y0).toFixed(2), rides: DW.rides, shots: DW.shots, face: DW.face } }) }; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKY FREIGHTER CULL: ' + (SF.cull ? 'ON (the ship skipped when out of view)' : 'OFF (drawn in every view, as before)') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SF.cull = !SF.cull; l(); try { localStorage.setItem('santa.sfcull', SF.cull ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
