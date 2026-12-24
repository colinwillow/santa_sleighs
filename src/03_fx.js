// ---------------------------------------------------------------- debris
const MAXDEB = 1400;
const debMat = new THREE.MeshStandardMaterial({ roughness: .9 }); blockPaint(debMat, 'blockpaint-deb'); // (build 185, his: "the bricks lose their stone shader when they fall")
// (build 390, his: "100% perfect square cube boxes, not even bevelled"): every debris / chunk piece is ONE shared CHIPPED geometry -- a unit box whose
// corners are cut in (each by its own amount) and whose edge midpoints dip a little, flat-shaded, so it reads as a broken stone, not a cube; each
// piece also gets its own non-uniform scale (d.sc: slabs, bars, lumps) and spin. Same instanced meshes, same draws; the painted family materials keep their uv.
const CHIPGEO = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), P = g.attributes.position, h = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = (Math.abs(x) > .49) + (Math.abs(y) > .49) + (Math.abs(z) > .49);
    if (n < 2) continue; const k = n === 3 ? .1 + .16 * h(x, y, z) : .03 + .05 * h(x, y, z);   // a corner is chipped deep, an edge midpoint shallow
    P.setXYZ(i, x * (1 - k * 2 * (Math.abs(x) > .49)), y * (1 - k * 2 * (Math.abs(y) > .49)), z * (1 - k * 2 * (Math.abs(z) > .49))); }
  const q = g.toNonIndexed(); q.computeVertexNormals(); return q; })();
const debMesh = new THREE.InstancedMesh(bevTag(CHIPGEO.clone()), debMat, MAXDEB);
debMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXDEB * 3), 3);
debMesh.castShadow = true; debMesh.receiveShadow = true; debMesh.frustumCulled = false; debMesh.count = 0;
debMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(debMesh);
const debris = []; // ring of live pieces
let debHead = 0;
// (build 115, his: "the bricks are normal when I shoot them but when they fall they turn into plain grey cubes") debris and the rebuild rain from a
// KIT / neon block draw with THAT family's own painted material (FAMDEB, one instanced mesh per family, made on first use) -- not the flat-colour one
const FAMDEB = {};
function famDeb(fam) { if (!fam || fam === 'base') return null; if (FAMDEB[fam]) return FAMDEB[fam]; const src = famMesh(fam); if (!src) return null;
  const m = new THREE.InstancedMesh(fam.startsWith('crate') ? src.geometry : bevTag(CHIPGEO.clone()), src.material, 400); m.count = 0; m.castShadow = true; m.frustumCulled = false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3).fill(1), 3); m.userData.n = 0; m.userData.k = fam.startsWith('crate') ? 1 / (CELL * .985) : 1; scene.add(m); return FAMDEB[fam] = m; }
function spawnDebris(x, y, z, vx, vy, vz, color, size, life, spin = 6, fam = null) {
  if (RPH.on && size >= RPH.min && !GF.local && !ugDeep(x, y, z)) { const r = rphSpawn(x, y, z, vx, vy, vz, color, size, life, spin, fam); if (r) return r; } /* (build 383) PHYSICS: RAPIER -- a real rigid body (02c) */
  const d = { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), q: new THREE.Quaternion(),
    w: new THREE.Vector3(rand(-spin, spin), rand(-spin, spin), rand(-spin, spin)), size, life, age: 0, color, rest: false, fm: famDeb(fam),
    sc: fam && fam.startsWith('crate') ? null : new THREE.Vector3(rand(.7, 1.15), rand(.55, 1.05), rand(.7, 1.15)) }; /* (build 390) its own shape */
  if (debris.length < MAXDEB) debris.push(d); else { const old = debris[debHead]; if (old && old.piled) pileAdd(old, -1); debris[debHead] = d; debHead = (debHead + 1) % MAXDEB; }
  return d; /* (build 250) the voxel sandbox tags its chips (02b) */
}
const _e = new THREE.Euler(), _dq = new THREE.Quaternion();
let jkH = null; /* (1999) the JUMP KIT's ramp surface (05m jkRampH), set when that part loads */
function groundUnder(x, z, y) { // highest solid top at or below y (static boxes + ground)
  if (GF.local) return gravFloor(x, z, y); // (build 226) in her local frame: the top under her along her own down
  let top = ugFloor(x, z, y); /* (958) the street plane -- or, over a manhole / below the street, the tunnel floor (01b) */
  for (const b of sgAt(x, z)) if (!b.jk && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y + .3) top = Math.max(top, b.max.y);   /* (1999) a ramp's walking steps: its exact slope below instead */
  if (jkH) { const h = jkH(x, z); if (h !== null && h <= y + .3 && h > top) top = h; }
  
  top = Math.max(top, bkGroundAt(x, z, y)); /* (05m) the bike track's surface (?sb=bike) */
  return top;
}
/* (fight perf, Colin Dec 18: "big fights got hot and slow") FXOPT: the fight's FX cuts, one switch (perf MISC: FIGHT FX OPT ON / OFF).
   groundUnderFx = groundUnder for the PIECES only (debris landing, the death breakup's bits): the same tops, but the static boxes come from a 4 m grid
   (rebuilt when STATIC changes size, else every .5 s) instead of a walk over every box in the city -- several hundred boxes, a few hundred calls a frame
   in a big fight. Her, the enemies, the AI keep the exact groundUnder. */
const FXO = { on: (() => { try { return localStorage.getItem('santa.fxopt') !== 'OFF'; } catch (e) { return true; } })(), c: 4, m: new Map(), big: [], n: -1, t: 0, hit: 0 };
function fxoGrid() { const c = FXO.c, M = FXO.m; M.clear(); FXO.big.length = 0;
  for (const b of STATIC) { if (b.jk) continue; const i0 = Math.floor(b.min.x / c), i1 = Math.floor(b.max.x / c), k0 = Math.floor(b.min.z / c), k1 = Math.floor(b.max.z / c);
    if ((i1 - i0 + 1) * (k1 - k0 + 1) > 48) { FXO.big.push(b); continue; } for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const K = i * 73856093 ^ k * 19349663; let L = M.get(K); if (!L) M.set(K, L = []); L.push(b); } }
  FXO.n = STATIC.length; FXO.t = performance.now(); }
function groundUnderFx(x, z, y) { if (!FXO.on || GF.local || SGRID.on) return groundUnder(x, z, y);   /* (01_world NEAR BOXES does this for everybody, exactly) */ if (STATIC.length !== FXO.n || performance.now() - FXO.t > 500) fxoGrid(); FXO.hit++;
  let top = ugFloor(x, z, y); const L = FXO.m.get(Math.floor(x / FXO.c) * 73856093 ^ Math.floor(z / FXO.c) * 19349663), y3 = y + .3;
  if (L) for (const b of L) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y3 && b.max.y > top) top = b.max.y;
  for (const b of FXO.big) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y3 && b.max.y > top) top = b.max.y;
  if (jkH) { const h = jkH(x, z); if (h !== null && h <= y3 && h > top) top = h; }
  top = Math.max(top, bkGroundAt(x, z, y)); return top; }
setTimeout(() => { if (window.JAX) window.JAX.FXO = FXO; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'FIGHT FX OPT: ' + (FXO.on ? 'ON (grid ground for debris / bits, no per-death geometry copies, lean debris push)' : 'OFF (the old paths)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FXO.on = !FXO.on; try { localStorage.setItem('santa.fxopt', FXO.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('MISC', b); }, 1600);
function floorBelowFx(x, z, y) { if (!FXO.on) return floorBelow(x, z, y); let top = groundUnderFx(x, z, y);
  for (let j = Math.floor(y / CELL); j >= 0 && (j + 1) * CELL > top; j--) if (cellAt(x, (j + .5) * CELL, z)) { top = Math.max(top, (j + 1) * CELL); break; } return top; }
// ---------------------------------------------------------------- PICKUP SEAT (his, Dec 9: "pickups sometimes sit half inside the ground ... where there's a
// layer of blocks on the floor ... a smart general fix"). groundUnder sees the street + the solid boxes but NOT the breakable voxel CELLS (the block layers),
// so a pickup seated by it sat inside them. pickFloor = the highest real top at or below y under a pickup's FOOTPRINT (its centre + 4 points PSEAT.r out):
// the street / tunnel floor, every static box (roofs, platforms, decks), the arrival piece, the bike track, and the voxel cells. seatPickup(p, h, from) puts a
// pickup on it: cast down from `from` m over its spot (3 at a spawn, its own height on a re-check, so a ceiling over it is never taken for its floor); deep
// inside a solid (a wall, a tall block) it is NUDGED to the nearest clear column within 2 m instead of lifted onto the top. Every pickup family uses it: the
// jetpacks (09), the power orbs (05), the loot drops -- guns / ammo / health / power-ups / volts / world guns (05g lootFloor) -- and the kill drops, cores +
// greens (04); each RE-CHECKS ~4x a second, so a pickup whose block is broken falls and re-seats, and one a block grows into is lifted out.
// Perf MISC: PICKUP SEAT ON / OFF (santa.pseat) + the readout: pickups re-seated N, max lift X m.
const PSEAT = { on: (() => { try { return localStorage.getItem('santa.pseat') !== '0'; } catch (e) { return true; } })(), r: .28, n: 0, max: 0, nudged: 0 };
function pickCellTop(x, z, y, f) { if (typeof cells === 'undefined' || !cells.size) return f; const i = Math.floor(x / CELL), k = Math.floor(z / CELL);
  for (let j = Math.floor((y + .1) / CELL), j0 = Math.floor(f / CELL); j >= j0; j--) if (cells.has(key(i, j, k))) return Math.max(f, (j + 1) * CELL); return f; }
function pickFloor(x, z, y) { const g = groundUnder(x, z, y), c = pickCellTop(x, z, y, g), r = PSEAT.r; let f = c;
  for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const e = pickCellTop(x + dx, z + dz, y, g); if (e <= c + .6) f = Math.max(f, e); }   // a low ledge it straddles counts; a WALL beside it does not (it would climb it)
  return f; }
function seatPickup(p, h = 1, from = 3) { if (!PSEAT.on) return p.y;   // p: { x, y (its floor now), z } -- may move p.x / p.z; returns its floor
  let f = pickFloor(p.x, p.z, p.y + from);
  if (f - p.y > Math.min(1.6, from * .85)) { let best = null, bd = 1e9;   // deep in a solid: the nearest clear column (1-2 m round) beats climbing onto the top
    for (const r of [1, 2]) for (let a = 0; a < 8; a++) { const nx = p.x + Math.cos(a * Math.PI / 4) * r, nz = p.z + Math.sin(a * Math.PI / 4) * r, f2 = pickFloor(nx, nz, p.y + from);
      if (f2 - p.y <= .6 && r < bd) { bd = r; best = [nx, nz, f2]; } if (best) break; }
    if (best) { p.x = best[0]; p.z = best[1]; f = best[2]; PSEAT.nudged++; } }
  f = pseatFree(p, f, h);   // its body still in a block (a block's edge, a deck over it): the nearest clear spot
  pseatNote(f - p.y); return f; }
// the RE-CHECK for a pickup that holds its own floor (o[k]): ~4x a second (staggered) its real floor under its own height; lower -> it FALLS there
// (gravity, a frame at a time), higher (a block grew into it) -> lifted out / nudged; m = its object (x / z read, moved by a nudge)
function pseatTick(o, k, m, h, dt) { if (!PSEAT.on) return;
  if (o.pfT != null) { o.pfV = (o.pfV || 0) - 20 * dt; o[k] += o.pfV * dt; if (o[k] <= o.pfT) { o[k] = o.pfT; o.pfT = null; o.pfV = 0; } return; }
  if ((o.pfC = (o.pfC ?? Math.random() * .25) - dt) > 0) return; o.pfC = .25;
  const p = { x: m.position.x, y: o[k], z: m.position.z }, f = pickFloor(p.x, p.z, p.y + Math.min(h, .9));
  if (f < p.y - .03) { o.pfT = f; o.pfV = 0; PSEAT.n++; return; }
  if (f > p.y + .03 || pseatHit(p.x, p.y, p.z, h)) { o[k] = seatPickup(p, h, h); m.position.x = p.x; m.position.z = p.z; } }
// its BODY in a block? (the footprint, centre + 4 points .2 m out, at three heights over its floor f) -- the test a buried pickup fails
function pseatHit(x, f, z, h) { if (typeof cells === 'undefined' || !cells.size) return false;
  for (const [dx, dz] of [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const i = Math.floor((x + dx) / CELL), k = Math.floor((z + dz) / CELL);
    for (const y of [f + .08, f + h * .5, f + h - .05]) if (cells.has(key(i, Math.floor(y / CELL), k))) return true; }
  return false; }
// a body in a block: the NEAREST clear spot (rings .35-2 m, 12 ways; a step up / down of .6 at most), else climbed out on top; returns its floor (p.x / p.z moved)
function pseatFree(p, f, h = 1) { if (!PSEAT.on || !pseatHit(p.x, f, p.z, h)) return f;
  for (const r of [.35, .7, 1, 1.5, 2]) for (let a = 0; a < 12; a++) { const nx = p.x + Math.cos(a * Math.PI / 6) * r, nz = p.z + Math.sin(a * Math.PI / 6) * r, f2 = pickFloor(nx, nz, f + .6);
    if (Math.abs(f2 - f) <= .6 && !pseatHit(nx, f2, nz, h)) { p.x = nx; p.z = nz; PSEAT.nudged++; return f2; } }
  let f2 = f; while (pseatHit(p.x, f2, p.z, h) && f2 < f + 6) f2 = (Math.floor(f2 / CELL) + 1) * CELL; return f2; }
function pseatClear(p, f, h = 1) { const x = p.x, z = p.z, f2 = pseatFree(p, f, h); if (f2 === f && x === p.x && z === p.z) return false; pseatNote(f2 - f); p.y = p.y + (f2 - f); return true; }
function pseatNote(lift) { if (lift > .03) { PSEAT.n++; PSEAT.max = Math.max(PSEAT.max, lift); } }
setTimeout(() => { if (window.JAX) window.JAX.pseat = { PSEAT, pickFloor, seatPickup, groundUnder, cells, CELL,   /* the headless pickup test: every spawner + list */
    addJet: typeof addJetPickup === 'function' ? addJetPickup : null, jets: typeof jetPickups !== 'undefined' ? jetPickups : null, ORBS: typeof ORBS !== 'undefined' ? ORBS : null,
    makeOrb: typeof makeOrb === 'function' ? makeOrb : null, lootDrop: typeof lootDrop === 'function' ? lootDrop : null, drops: typeof drops !== 'undefined' ? drops : null,
    dropCore: typeof dropCore === 'function' ? dropCore : null, dropGreen: typeof dropGreen === 'function' ? dropGreen : null, CORES: typeof CORES !== 'undefined' ? CORES : null, GREENS: typeof GREENS !== 'undefined' ? GREENS : null }; if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), lb = () => { const t = 'PICKUP SEAT ' + (PSEAT.on ? 'ON' : 'OFF') + ' -- re-seated ' + PSEAT.n + ', max lift ' + PSEAT.max.toFixed(2) + ' m' + (PSEAT.nudged ? ', nudged ' + PSEAT.nudged : ''); if (b.textContent !== t) b.textContent = t; }; lb(); setInterval(lb, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PSEAT.on = !PSEAT.on; try { localStorage.setItem('santa.pseat', PSEAT.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('MISC', b); }, 0);
// RUBBLE THAT PILES (his, build 66: "when this building falls all of the cubes go through each other"): no rigid bodies -- two cheap rules.
// 1. a HEIGHT MAP of rubble on a PILE.cell grid: a piece that comes to rest sits on what is already there and raises the columns under it
//    (by its footprint), so a collapse heaps into a mound; when it fades it gives the height back.
// 2. in the air, pieces in the same PILE.hash cell are PUSHED APART (a spatial hash: only neighbours are tested) so a falling wall tumbles
//    as separate blocks, not one overlapping mass.
const PILE = { cell: .25, hash: .6, fill: .8 }, pileH = new Map();
const pk = (i, k) => i * 73856093 ^ k * 19349663;
function pileAt(x, z, s) { const r = Math.max(0, Math.floor(s / 2 / PILE.cell)), i0 = Math.floor(x / PILE.cell), k0 = Math.floor(z / PILE.cell); let h = 0;
  for (let i = i0 - r; i <= i0 + r; i++) for (let k = k0 - r; k <= k0 + r; k++) h = Math.max(h, pileH.get(pk(i, k)) || 0); return h; }
function pileAdd(d, sign) { const r = Math.max(0, Math.floor(d.size / 2 / PILE.cell)), i0 = Math.floor(d.p.x / PILE.cell), k0 = Math.floor(d.p.z / PILE.cell);
  for (let i = i0 - r; i <= i0 + r; i++) for (let k = k0 - r; k <= k0 + r; k++) { const K = pk(i, k), v = Math.max(0, (pileH.get(K) || 0) + sign * d.size * PILE.fill); if (v > 1e-3) pileH.set(K, v); else pileH.delete(K); } }
const _hash = new Map();
function debrisPush() {
  /* (FXOPT) the cells' arrays are KEPT and emptied (a fight re-made hundreds of arrays a frame), and a crowded cell pushes its first 12 apart (not n x n) */
  const H = PILE.hash, fo = FXO.on; if (!fo || _hash.size > 3000) _hash.clear(); else for (const a of _hash.values()) a.length = 0;
  for (const d of debris) if (d && !d.rest) { const K = pk(Math.floor(d.p.x / H), Math.floor(d.p.z / H)) ^ Math.floor(d.p.y / H) * 83492791; let a = _hash.get(K); if (!a) _hash.set(K, a = []); a.push(d); }
  for (const a of _hash.values()) { const m = fo ? Math.min(a.length, 12) : a.length; for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
    const A = a[i], B = a[j]; _v.subVectors(B.p, A.p); const want = (A.size + B.size) * .48, d2 = _v.lengthSq();
    if (d2 >= want * want) continue; const dd = Math.sqrt(d2) || 1e-3; if (d2 < 1e-6) _v.set(rand(-1, 1), rand(0, 1), rand(-1, 1)).normalize(); else _v.divideScalar(dd);
    const push = (want - dd) * .5; A.p.addScaledVector(_v, -push); B.p.addScaledVector(_v, push);
    const rel = (B.v.x - A.v.x) * _v.x + (B.v.y - A.v.y) * _v.y + (B.v.z - A.v.z) * _v.z; if (rel < 0) { A.v.addScaledVector(_v, rel * .5); B.v.addScaledVector(_v, -rel * .5); }
  } }
}
/* (idle uploads) upN: send only the first n instances of an attribute to the GPU, and nothing when n is 0
   (a 0-count mesh draws nothing, so its stale buffer is never read). Was a full-buffer re-upload every frame. */
function upN(a, n) { if (!a || !(n > 0)) return; a.clearUpdateRanges(); a.addUpdateRange(0, Math.min(a.count, n) * a.itemSize); a.needsUpdate = true; }
function updateDebris(dt) {
  let n = 0; rphStep(dt); /* (build 383) PHYSICS: RAPIER bodies step first (02c) */
  debrisPush();
  for (const f in FAMDEB) FAMDEB[f].userData.n = FAMDEB[f].userData.rn || 0; // (the rain already filled the front of each family mesh this frame)
  for (let idx = 0; idx < debris.length; idx++) {
    const d = debris[idx]; if (!d) continue;
    d.age += dt;
    if (d.age > d.life) { if (d.piled) pileAdd(d, -1); debris[idx] = null; continue; }
    if (d.vg && !d.rest) voxDeb(d, dt); /* (build 250) a voxel chip falls to the cube (02b) */
    else if (!d.rest) {
      d.v.y -= 24 * dt;
      d.p.addScaledVector(d.v, dt);
      const base = floorBelowFx(d.p.x, d.p.z, d.p.y + d.size), floor = base + pileAt(d.p.x, d.p.z, d.size) + d.size * .5;
      if (d.p.y < floor) {
        d.p.y = floor; if (d.v.y < -3) { try { sfxRubble(d.p, d.size, -d.v.y); } catch (e) {} }   /* (2225) RUBBLE IMPACTS (06) */
        if (Math.abs(d.v.y) < 2.2) { d.v.set(0, 0, 0); d.w.multiplyScalar(0); d.rest = true; d.life = Math.min(d.life, d.age + 1.5); if (d.size > .12) { pileAdd(d, 1); d.piled = true; } } /* (build 387, his: 'they don't really go away when you explode them'): a piece at rest sinks away within 1.5 s -- rubble never piles up for good */
        else { d.v.y *= -.32; d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.6); }
      }
      _dq.setFromEuler(_e.set(d.w.x * dt, d.w.y * dt, d.w.z * dt)); d.q.premultiply(_dq);
    }
    const fade = Math.min(1, (d.life - d.age) / .6);
    _s.setScalar(d.size * fade); if (d.sc) _s.multiply(d.sc); if (d.rest && fade < 1) d.p.y -= d.size * .6 * dt / .6; /* (build 387) and sinks as it shrinks */
    if (d.fm) { const F = d.fm, k = F.userData.n; if (k < 400) { _s.multiplyScalar(F.userData.k); _m.compose(d.p, d.q, _s); F.setMatrixAt(k, _m); F.userData.n++; } continue; }
    _m.compose(d.p, d.q, _s); debMesh.setMatrixAt(n, _m);
    _c.setHex(d.color); debMesh.setColorAt(n, _c); n++;
  }
  // compact nulls occasionally
  if (debris.length > 64 && n < debris.length * .5) { const live = debris.filter(Boolean); debris.length = 0; debris.push(...live); debHead = 0; }
  n = rphDraw(n); /* (build 383) the Rapier bodies draw in these same meshes (02c) */
  debMesh.count = n;
  upN(debMesh.instanceMatrix, n); upN(debMesh.instanceColor, n);
  for (const f in FAMDEB) { const F = FAMDEB[f]; F.count = F.userData.n; upN(F.instanceMatrix, F.count); }
}

// ---------------------------------------------------------------- particles (fire, smoke, sparks) -- one pool of sprites
const puffTex = canvasTex(64, 64, (g2, w, h) => {
  const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g2.fillStyle = `rgba(0,0,0,${rand(.03, .12)})`; g2.beginPath(); g2.arc(rand(10, 54), rand(10, 54), rand(2, 7), 0, 7); g2.fill(); }
});
// THE PUFFS IN ONE DRAW (frame-rate pass, his cube at 804 draws: "it slows way down"): the 340 puffs were 340 Sprites, each its own draw while alive --
// steady gunfire kept ~90 alive (+90 draws), a fight with blasts far more. Now every live puff is one instance of a camera-facing quad in ONE batch,
// sorted far-to-near every frame exactly as the sprites were, with the same texture, colour fade, opacity, growth, spin and fog. Normal and additive
// puffs share it through premultiplied blending (ONE, ONE_MINUS_SRC_ALPHA): a normal puff writes (rgb * a, a), an additive one (rgb * a, 0) -- which
// is SrcAlpha + One -- so smoke and fire still interleave by depth like the sprites did.
const PARTS = [], PUFFB = (() => {
  const pl = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
  const n = 340, ip = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), ic = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), isr = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  for (const a of [ip, ic, isr]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', ip); g.setAttribute('iCol', ic); g.setAttribute('iSR', isr); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: puffTex } }]), fog: true, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 iPos; attribute vec4 iCol; attribute vec3 iSR; varying vec2 vUv; varying vec4 vCol; varying float vAdd;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vCol = iCol; vAdd = iSR.z; vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0); vec2 c = position.xy * iSR.x; float s = sin(iSR.y), co = cos(iSR.y);
        mvPosition.xy += vec2(co * c.x - s * c.y, s * c.x + co * c.y); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol; varying float vAdd;
      #include <fog_pars_fragment>
      void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(vCol.rgb * t.rgb, vCol.a * t.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, vAdd > .5 ? 0.0 : gl_FragColor.a);
      }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.visible = false; scene.add(me); return { me, g, ip, ic, isr, order: [] }; })();
for (let i = 0; i < 340; i++) PARTS.push({ s: { position: new THREE.Vector3(), sc: 1, rot: 0, add: false, col: new THREE.Color(), op: 0 }, v: new THREE.Vector3(), age: 0, life: 1, s0: 1, s1: 2, c0: new THREE.Color(), c1: new THREE.Color(), a: 1, drag: 1, rise: 0, live: false });
let partHead = 0;
function puff(p, v, life, s0, s1, c0, c1, add, a = 1, drag = 2, rise = 0) {
  if (GF.fx) { p = gfW(p, new THREE.Vector3()); v = gravDir(v.clone()); } // (build 235) made from her local frame (gravFx)
  const P = PARTS[partHead]; partHead = (partHead + 1) % PARTS.length;
  P.s.position.copy(p); P.v.copy(v); P.age = 0; P.life = life; P.s0 = s0; P.s1 = s1; P.c0.setHex(c0); P.c1.setHex(c1);
  P.a = a; P.drag = drag; P.rise = rise; P.live = true; P.s.add = !!add; P.s.rot = rand(0, 6.28);
}
function updateParts(dt) { leanMarks(dt);
  for (const P of PARTS) {
    if (!P.live) continue;
    P.age += dt; const t = P.age / P.life;
    if (t >= 1) { P.live = false; continue; }
    P.v.multiplyScalar(Math.exp(-P.drag * dt)); P.v.y += P.rise * dt;
    P.s.position.addScaledVector(P.v, dt);
    P.s.sc = P.s0 + (P.s1 - P.s0) * Math.sqrt(t);
    P.s.col.copy(P.c0).lerp(P.c1, Math.min(1, t * 1.6));
    P.s.op = P.a * (1 - t) * Math.min(1, t * 12 + .3);
  }
  puffBatch();
}
// fill the batch from the live puffs, far-to-near (as sorted sprites drew)
const _pfv = new THREE.Vector3();
function puffBatch() { const B = PUFFB, cp = camera.position, ord = B.order; ord.length = 0;
  for (const P of PARTS) if (P.live) { P._d = _pfv.copy(P.s.position).sub(cp).lengthSq(); ord.push(P); }
  ord.sort((a, b) => b._d - a._d);
  for (let i = 0; i < ord.length; i++) { const S = ord[i].s; B.ip.setXYZ(i, S.position.x, S.position.y, S.position.z); B.ic.setXYZW(i, S.col.r, S.col.g, S.col.b, S.op); B.isr.setXYZ(i, S.sc, S.rot, S.add ? 1 : 0); }
  const n = ord.length; B.g.instanceCount = n; B.me.visible = n > 0; if (n) for (const a of [B.ip, B.ic, B.isr]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }

// blast light + ground scorch ring
const flash = new THREE.PointLight(0xffa040, 0, 18, 1.6); scene.add(flash);
let shake = 0;
/* ONE SHAKE SYSTEM (Colin, Dec 17: the Reddit trailer -- "atrocious", "made me sick"). Every shake goes through shk(kind, v, d, power):
     FULL   = the old feel exactly (shake = max(shake, v): a .45 m POSITION jitter at ~10 + 24 Hz, decay 7/s), kept to compare.
     SUBTLE = (default) a TRAUMA value 0..SHK.cap that events ADD to; shake = trauma^2 (small adds barely register); smooth low-frequency noise
              (~4-9 Hz sums of sines, not a fresh random per frame) as mostly ROTATION (yaw / pitch / a little roll) + a few cm of position;
              linear decay SHK.decay / s. RESERVED: only these kinds shake --
                boom  (an explosion NEAR her: falls to 0 at SHK.boomR m),  hurt (a HEAVY hit taken: v >= .3),
                big   (a set piece: a core / beacon / cube going up, the crane's cable, a goal),  super (her ground slam / crash),
                collapse (a building coming down close by: 12n)
              -- and nothing for her own guns, bullet / melee hits she deals, steps, landings, boosts, pickups, clunks (gun, bhit, melee, land, boost, misc).
     OFF    = none (also for recording).
   The rotation is put on for the DRAW only (12o wraps lookRender): aim, rays and the camera rig never see it. Perf CAMERA: SCREEN SHAKE. */
var SHK = { mode: (() => { try { const v = localStorage.getItem('santa.shake'); return v === 'OFF' || v === 'FULL' ? v : 'SUBTLE'; } catch (e) { return 'SUBTLE'; } })(),
  t: 0, cap: .6, decay: 1.5, boomR: 16, rot: [.035, .035, .05], pos: .05, ph: [Math.random() * 9, Math.random() * 9, Math.random() * 9, Math.random() * 9], clk: 0,
  n: {}, last: '',
  boomMin: 1.4, kinds: { boom: 1, hurt: 0, big: 1, super: 0, collapse: 1 } };
/* (Santa, Colin Dec 19: "no screen shake unless it's like a really big explosion") SUBTLE also needs a blast of power >= SHK.boomMin (a sleigh crash 1.4,
   a robot / hive death 1.8+, the sleigh bomb, the vortex; NOT a grenade 1.35, a milk jug 1.2, a rocket 1), and SHK.kinds switches a kind off: hurt + super (slam)
   are off, big set pieces + a fracture collapse close by stay. Perf CAMERA: SHAKE BLAST MIN. */
function shk(kind, v, d, power = 1) { if (!(v > 0)) return; SHK.n[kind] = (SHK.n[kind] || 0) + 1;
  if (SHK.mode === 'FULL') { shake = Math.max(shake, v); return; } if (SHK.mode === 'OFF') return;
  let a = 0; if (!SHK.kinds[kind]) return;
  if (kind === 'boom') { const dd = d == null ? 99 : d; if (dd < SHK.boomR && power >= SHK.boomMin) a = .45 * Math.min(1.3, power) * Math.pow(1 - dd / SHK.boomR, 1.5); }
  else if (kind === 'hurt') { if (v >= .3) a = .3 + .2 * Math.min(1, (v - .3) / .3); }
  else if (kind === 'big') a = (.3 + .3 * Math.min(1, v)) * (d == null ? 1 : Math.max(0, 1 - d / 40));
  else if (kind === 'super') a = .25 + .2 * Math.min(1, v);
  else if (kind === 'collapse') a = .35 * (d == null ? 1 : Math.max(0, 1 - d / 30));
  if (a > 0) { SHK.t = Math.min(SHK.cap, SHK.t + a); SHK.last = kind + ' +' + a.toFixed(2); } }

// ---------------------------------------------------------------- explosions
// GROUND FX (his, build 132: "the bazooka, the robot slam, shooting down at the ground all make this yellow 2-D ring... they should all be
// different custom particle / plasma effects, some subtle, some literal plasma rings"): the flat ring is GONE. Each kind of impact writes
// its own ground mark out of particles, skimming along the ground under it:
//   blast  -- rockets, barrels, grenades: a low skirt of fire licking outward, a dark smoke roll behind it, embers skittering
//   plasma -- plasma orbs: a violet / cyan plasma ripple in two waves
//   pop    -- bomblets: a small ring of coloured sparks
//   vortex -- the vortex: a swirl of violet wisps spiralling outward
//   robot  -- the robot's leap / death: a heavy dust WALL rolling out, rock chunks, hot orange sparks, a second slower dust wave
//   land   -- her hard landing: a soft dust skirt, scaled by the fall
// (her height SLAM has its own plasma burst in slamImpact.) Only when the blast is near the ground.
function groundFx(p, kind, power = 1, R = 2.3) {
  if (kind === 'land') { warpLand(p, power); voxWarpLand(p, power); } /* GRID WARP (03b) + the voxel planet's (02b) */
  const gy = groundUnder(p.x, p.z, p.y + .5); if (p.y - gy > R + 1) return;
  const g = new THREE.Vector3(p.x, gy + .15, p.z), V = (a, sp, up) => new THREE.Vector3(Math.sin(a) * sp, up, Math.cos(a) * sp);
  if (kind === 'blast') {
    const n = LEANB.on ? 0 : Math.round(12 + power * 6); for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.15, .15); puff(g, V(a, rand(6, 10) * (.6 + R * .15), rand(0, .6)), rand(.3, .5), .4, R * .55, facH(0xffe0a0), facH(0xff3a08), true, .9, 3.2); }
    for (let q = 0; q < n; q++) { const a = rand(0, 6.283); puff(g, V(a, rand(3, 6) * (.6 + R * .15), rand(.2, .8)), rand(1, 1.8), R * .3, R * .8, facH(0x4a423c), facH(0x262422), false, .55, 2, .5); }
    for (let q = 0; q < 10; q++) { const a = rand(0, 6.283); puff(g, V(a, rand(8, 14), rand(1, 3)), rand(.4, .7), .1, .03, facH(0xffd890), facH(0xff5010), true, 1, 1, -16); }
  } else if (kind === 'plasma') {
    for (const [n, sp, c1, life] of [[22, 10, 0xb060ff, .45], [16, 5.5, 0x40e8ff, .7]]) for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.06, .06); puff(g, V(a, sp * rand(.9, 1.1) * (.7 + R * .12), rand(0, .5)), life, .45, 1.3, facH(0xf0e8ff), c1, true, .9, 2.4); }
  } else if (kind === 'pop') {
    const c = pickOf(Math.random, [0xff60c0, 0x60f0ff, 0xfff060, 0x80ff80]); for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283; puff(g, V(a, rand(5, 7), rand(.5, 1.5)), rand(.3, .45), .18, .05, facH(0xffffff), c, true, 1, 2, -6); }
  } else if (kind === 'vortex') {
    for (let q = 0; q < 26; q++) { const a = q / 26 * 6.283, sp = rand(3, 6); const v = new THREE.Vector3(Math.sin(a) * sp + Math.cos(a) * sp * 1.3, rand(.2, 1), Math.cos(a) * sp - Math.sin(a) * sp * 1.3); puff(g, v, rand(.6, 1), .3, 1.1, facH(0xe8d0ff), facH(0x7040ff), true, .85, 1.6); }
  } else if (kind === 'robot') {
    for (const [n, sp, life, s1] of LEANB.on ? [[8, 9, .7, 2], [4, 4.5, .9, 2.4]] : [[22, 9, .9, 2.4], [16, 4.5, 1.4, 3]]) for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.1, .1); puff(g, V(a, sp * rand(.85, 1.15), rand(.5, 2)), life * rand(.85, 1.2), .6, s1, facH(0xd0c2a8), facH(0x7a6e60), false, .7, 2.2, .4); }
    for (let q = 0; q < 16; q++) { const a = rand(0, 6.283); puff(g, V(a, rand(9, 16), rand(2, 6)), rand(.3, .6), .14, .04, facH(0xfff0c0), facH(0xff6a10), true, 1, 1, -18); }
    for (let q = 0; q < 12; q++) { const a = rand(0, 6.283), sp = rand(3, 7); spawnDebris(g.x, g.y, g.z, Math.sin(a) * sp, rand(5, 10), Math.cos(a) * sp, jitter(0x5f4a30, .1), rand(.15, .32), rand(1.5, 3), 12); }
  } else if (kind === 'land') {
    const n = Math.round(8 + power * 10); for (let q = 0; q < n; q++) { const a = q / n * 6.283 + rand(-.2, .2); puff(g, V(a, rand(3, 5) * (.6 + power * .6), rand(.1, .5)), rand(.45, .7), .2, .6 + power * .5, facH(0xcfc4b0), facH(0x8a8174), false, .5, 3); }
  }
}
/* (1543) BLAST BUDGET (his 1538 black box: died ~57 s after a GPU-loss restore, in a storm of 66+ blasts). The 3rd+ blast inside BLB.win s is CHEAP: its
   gameplay is whole (carving, damage, pushes, the barrels it lights, the sound) but no grid warp, no shock ring, no ground fx, a quarter of the puffs and few
   chips; and at most BLB.frame barrels go off in one frame (the rest wait a frame, so a chain can't fan out at once). Perf PERFORMANCE: BLAST BUDGET. */
const BLB = { on: (() => { try { return localStorage.getItem('santa.blb') !== '0'; } catch (e) { return true; } })(), win: .25, full: 2, frame: 2, force: false, roundGap: .2, q: [], n: 0, cheap: 0 };
/* (1995, his: "lots of explosions + lots of enemies" = heavy even with no filter) BLAST FX CAP (LOW only): past BFX.n blasts inside BLB.win s, a blast draws NOTHING
   new -- no puffs, no chips, no ring / warp / ground fx; its damage, carving, pushes, sound and the light flash stay. Perf PERFORMANCE: BLAST FX CAP. */
const BFX = { on: (() => { try { return localStorage.getItem('santa.bfxcap') !== '0'; } catch (e) { return true; } })(), n: 3, capped: false, nCap: 0 };
function blbCheap() { const t = performance.now(), q = BLB.q; while (q.length && t - q[0] > BLB.win * 1000) q.shift(); BFX.capped = BFX.on && MEMSAFE.low && q.length >= BFX.n; if (BFX.capped) BFX.nCap++; const c = BFX.capped || (BLB.on && (BLB.force || q.length >= BLB.full)); q.push(t); BLB.n++; if (c) BLB.cheap++; return c; }
setTimeout(() => { if (window.JAX) { window.JAX.BFX = BFX; window.JAX.explode = explode; window.JAX.xerr = XERR; } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BLAST FX CAP: ' + (BFX.on ? 'ON (LOW: past ' + BFX.n + ' blasts in ' + BLB.win + ' s, damage + sound + flash only; ' + BFX.nCap + ' capped)' : 'OFF'); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BFX.on = !BFX.on; lb(); try { localStorage.setItem('santa.bfxcap', BFX.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.BLB = BLB; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BLAST BUDGET: ' + (BLB.on ? 'ON (3rd+ blast in ' + BLB.win + ' s cheap: no warp / ring / ground fx, 1/4 puffs; ' + BLB.frame + ' barrels a frame; ' + BLB.cheap + ' of ' + BLB.n + ' cheap)' : 'OFF (every blast full)'); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLB.on = !BLB.on; lb(); try { localStorage.setItem('santa.blb', BLB.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
const _xpV = new THREE.Vector3();   /* (fight perf) the blast's puffs share one velocity vector: puff copies it */
/* (Santa b219, his phone: "the block buildings won't break at all") FAIL-SAFE BREAKING. Headless (Chromium, iPhone emulation) every blast / grenade / jug /
   Gatling round carves on main and on b195, so his phone must take a path that THROWS before the carve (an iOS-Safari-only error in the effects, sounds or
   side hooks that run first). The carve can no longer be stopped by them: explode runs inside a guard; if it throws before reaching '// carve the voxels'
   (XERR.carved), the cells in the blast are removed anyway and the building collapses (explodeCarve). bulletHit the same (09). Every such error is counted
   and shown for 8 s in a small pill (top centre: BLAST ERROR / SHOT ERROR + the message) so a screenshot from his phone names it. */
const XERR = { carved: 0, n: 0, last: '', el: null, t: 0 };
queueMicrotask(() => { explode = (f => function (p, R = 2.3) { XERR.carved = 0; try { return f.apply(this, arguments); } catch (e) { xerr('blast', e); if (!XERR.carved && p) try { explodeCarve(p, R); } catch (er) { xerr('blast', er); } } })(explode); });   /* innermost: installed before the other parts' setTimeout wraps */
function xerr(what, e) { XERR.n++; XERR.last = what + ': ' + String(e && e.message || e).slice(0, 90); try { console.warn('[xerr]', what, e); } catch (er) {}
  try { if (!XERR.el) { const d = XERR.el = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 36px);transform:translateX(-50%);z-index:99;max-width:90vw;padding:4px 10px;border-radius:8px;background:rgba(120,0,0,.85);color:#fff;font:700 11px ui-monospace,monospace;pointer-events:none;display:none'; document.body.appendChild(d); }
    XERR.el.textContent = (what === 'blast' ? 'BLAST' : 'SHOT') + ' ERROR x' + XERR.n + ' -- ' + XERR.last; XERR.el.style.display = 'block'; clearTimeout(XERR.t); XERR.t = setTimeout(() => { if (XERR.el) XERR.el.style.display = 'none'; }, 8000); } catch (er) {} }
function explodeCarve(p, R) { const touched = new Set(), r1 = R + CELL;
  for (let i = Math.floor((p.x - r1) / CELL); i <= Math.floor((p.x + r1) / CELL); i++) for (let j = Math.max(0, Math.floor((p.y - r1) / CELL)); j <= Math.floor((p.y + r1) / CELL); j++) for (let k = Math.floor((p.z - r1) / CELL); k <= Math.floor((p.z + r1) / CELL); k++) {
    const c = cells.get(key(i, j, k)); if (!c) continue; _v.set((i + .5) * CELL - p.x, (j + .5) * CELL - p.y, (k + .5) * CELL - p.z); if (_v.length() > R + Math.random() * CELL * 1.2) continue; touched.add(c.sid);
    try { spawnDebris((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, rand(-4, 4), rand(2, 7), rand(-4, 4), c.color, CELL * .7, rand(3, 6), 10, c.fam); } catch (e) {} removeCell(c); }
  if (touched.size) { try { collapse(touched); markHit(touched); } catch (e) { xerr('blast', e); } } }
// LUMPS OF SNOW: loose snow was drawn with the street's stone shader and read as grey rocks. One shared mesh of soft white lumps, used by the lean blast and by a snowman falling apart.
{ const g = new THREE.IcosahedronGeometry(.62, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + .16 * Math.sin(x * 9.1 + y * 5.3) * Math.cos(z * 7.7 + y * 3.1); P.setXYZ(i, x * k, y * k * .86, z * k); } g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, emissive: 0xdfe4ff, emissiveIntensity: .8 }), 400); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1200).fill(1), 3); m.userData.n = 0; m.userData.k = 1; m.name = 'snow lumps'; scene.add(m); FAMDEB.snowlump = m; }
function snowLump(x, y, z, vx, vy, vz, size, life) { const r = RPH.on; RPH.on = false; try { return spawnDebris(x, y, z, vx, vy, vz, 0xffffff, size, life, 8, 'snowlump'); } finally { RPH.on = r; } }
// THE LEAN BLAST (Dec 24, his phone: 34 big see-through clouds at once from ONE blast; it asked for 68). On a phone a blast makes 11 big puffs and they are gone in under a second; its weight is one very short
// bright flash, the ring on the ground and lumps of snow flying off (solid, so they cost next to nothing). Damage, carving, pushes, light and sound are the same. santa.leanb 0 / 1 forces it off / on.
const LEANB = { on: (() => { try { const v = localStorage.getItem('santa.leanb'); return v === null ? MEMSAFE.low : v === '1'; } catch (e) { return true; } })(), flash: [.2, 1.1, 2.1], fire: 4, smoke: 3, snow: 3, lumps: 14, big: 8, bigSize: [.42, .66], size: [.16, .34], mark: { n: 4, a: .75, r: .8, life: 4 } };
// THE MARK ON THE SNOW: a small dark burn with torn edges and specks of soot thrown round it; it fades in a few seconds. A pool of LEANB.mark.n flat meshes, one draw each, never a new one.
const LEANM = (() => { const V = [], blob = (cx, cz, r0, n, tear) => { const pt = []; for (let i = 0; i < n; i++) { const h = Math.sin(i * 12.99 + cx * 7.3 + cz * 3.1) * 43758.5; pt.push(r0 * (1 - tear * (h - Math.floor(h)))); } for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = i / n * 6.283, b = j / n * 6.283; V.push(cx, 0, cz, cx + Math.sin(a) * pt[i], 0, cz + Math.cos(a) * pt[i], cx + Math.sin(b) * pt[j], 0, cz + Math.cos(b) * pt[j]); } };
  blob(0, 0, .8, 26, .5); for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .95 + (i * .37 % 1) * .95; blob(Math.sin(a) * d, Math.cos(a) * d, .035 + (i * .61 % 1) * .09, 6, .4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeBoundingSphere(); const L = [];
  for (let i = 0; i < LEANB.mark.n; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2b2136, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.visible = false; m.name = 'burn mark'; scene.add(m); L.push({ m, t: 0 }); } return { L, i: 0 }; })();
function leanMark(p, R) { const y = groundUnder(p.x, p.z, p.y + .5); if (p.y - y > R) return; const K = LEANM.L[LEANM.i++ % LEANM.L.length], q = new THREE.Vector3(p.x, y, p.z); K.t = LEANB.mark.life; K.m.visible = true; alignDecal(K.m, q, hsurfN(p.x, y, p.z, new THREE.Vector3()), .03, rand(0, 6.283)); K.m.scale.setScalar(R * LEANB.mark.r); K.m.material.opacity = LEANB.mark.a; }
function leanMarks(dt) { for (const K of LEANM.L) if (K.t > 0) { K.t -= dt; K.m.material.opacity = clamp(K.t / LEANB.mark.life * 1.5, 0, 1) * LEANB.mark.a; if (K.t <= 0) K.m.visible = false; } }
function leanGround(p, R) { const y = groundUnder(p.x, p.z, p.y + .5); return p.y - y < R ? p.clone().setY(y + .12) : p.clone(); }
function leanBlast(p, R, power, pn) { if (!pn) return; const L = LEANB, all = PFX.all; PFX.all = true; try {
  puff(p, _xpV.set(0, 0, 0), L.flash[0], R * L.flash[1], R * L.flash[2], facH(0xfffbe8), facH(0xffc060), true, 1, 1);
  for (let i = 0; i < L.fire * pn; i++) puff(p, _xpV.set(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 5) * power), rand(.38, .55), R * .5, R * 1.15, facH(0xffe9a0), facH(0xff4a10), true, 1, 3.5);
  for (let i = 0; i < L.smoke * pn; i++) puff(p, _xpV.set(rand(-1, 1), rand(.6, 1.6), rand(-1, 1)).multiplyScalar(rand(1, 3) * power), rand(.7, 1), R * .4, R * 1.15, facH(0x5a5048), facH(0x2c2a28), false, .9, 1.6, 1.2);
  for (let i = 0; i < L.snow * pn; i++) { const a = (i + Math.random() * .6) / L.snow * 6.283; puff(p, _xpV.set(Math.sin(a) * rand(4, 6), rand(.8, 2), Math.cos(a) * rand(4, 6)), rand(.55, .8), R * .3, R * .85, 0xffffff, 0xcfdcf6, false, .85, 2.4); }
  } finally { PFX.all = all; } }
function explode(p, R = 2.3, power = 1, launch = 1, knock = false, snd = 'boom', fx = null) { const cheap = blbCheap(); try { if (typeof hublBoom === 'function') hublBoom(p, R, power); } catch (e) {} /* (12g) the hub's NPCs stagger from it */
  const nh = NET.noHurt; /* ONLINE (11_net): a blast replayed from another phone carves + shows, but hurts / pushes nothing here */ if (!nh) { craneBlast(p, R); try { if (typeof hbBlast === 'function') hbBlast(p, R); } catch (e) {} try { if (typeof sfCargoBlast === 'function') sfCargoBlast(p, R); } catch (e) {} /* (Dec 8) the freighter's cargo (05u) */ if (BOT.list.length) botBlast(p, R, power); if (typeof CP !== 'undefined' && CP.on) cpBlast(p, R); /* (12i) */ if (typeof PKIT !== 'undefined') { towerBlast(p, R); paintExplode(p, R); } /* (12j) TOWERS + WHAT PAINTS: EXPLOSIONS */ /* BOT PLAYERS (12_bots) */ } voxBlast(p, R, power); /* (build 250) the voxel sandbox (02b) */ puzzleBlast(p, R); /* the puzzle kit: boxes, keyed doors, cracks (05h) */ if (!cheap) warpBlast(p, R, power, fx, snd, launch); /* GRID WARP (03b) */ // (build 202) and crane parts (05c), (build 216) the hive (05d)
  const styQ = STY.quiet; /* (1571) a STYLIZED grenade (03g) draws its own burst: no puffs / shock ring / ground fx here (the gameplay, debris, flash, shake, sound stay) */
  if (!styQ && !cheap && fx !== 'pop' && R >= 1.5) ringFx(LEANB.on ? leanGround(p, R) : p.clone(), { kind: 'shock', r: R * 1.35, T: .5, normal: gravDir(new THREE.Vector3(0, 1, 0)), tint: facH([1.6, .95, .55]), sparks: 12 }); /* (build 449) a ground SHOCKWAVE (03c ring) */
  try { lootBlast(p, R); } catch (e) {} /* (build 518) a blast tosses loot / world guns: they fall back and settle (05g) */
  if (!nh) try { if (typeof arnBlast === 'function') arnBlast(p, R, power, true); } catch (e) {} /* (05y) rockets / grenades push the arena ball (BALL SHOT PUSH) */
  if (!nh) try { if (typeof conBlast === 'function') conBlast(p, R, power); } catch (e) {} /* (05za) and the Construct's loose cubes */
  // fireball + smoke + sparks
  const bcap = cheap && BFX.capped, pn = styQ || bcap ? 0 : cheap ? .25 : 1;
  if (LEANB.on) leanBlast(p, R, power, pn); else {
  for (let i = 0; i < 16 * pn; i++) puff(p, _xpV.set(rand(-1, 1), rand(-.3, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 6) * power), rand(.35, .6), .8 * R * .5, R * 1.3, facH(0xffe9a0), facH(0xff4a10), true, 1, 3.5);
  for (let i = 0; i < 14 * pn; i++) puff(p, _xpV.set(rand(-1, 1), rand(0, 1.4), rand(-1, 1)).multiplyScalar(rand(1, 4) * power), rand(1.4, 2.6), R * .5, R * 1.8, facH(0x5a5048), facH(0x2c2a28), false, .75, 1.6, 1.2);
  }
  for (let i = 0; i < 18 * pn; i++) puff(p, _xpV.set(rand(-1, 1), rand(.2, 1.5), rand(-1, 1)).multiplyScalar(rand(8, 16)), rand(.25, .5), .18, .05, facH(0xffffd0), facH(0xff8020), true, 1, 1.5, -12);
  flash.color.setHex(0xffa040); flash.position.copy(p).y += .6; flash.intensity = 60 * power;
  if (!cheap && !styQ) groundFx(p, fx || (snd === 'plasma' ? 'plasma' : snd === 'pop' ? 'pop' : 'blast'), power, R);
  const dCam = player.pos.distanceTo(p); shk('boom', clamp(1.1 - dCam / 25, .15, 1) * power, dCam, power);
  { const v = clamp(1.15 - dCam / 45, .2, 1) * Math.min(1.2, power); // the recorded blast by kind (plasma / zap / pop), the synth only until it decodes
    if (snd === 'boom' && typeof gsyn === 'function' && gsyn('gs_boom', .9 * v, power > 1.2 ? .85 : .95, power > 1.2 ? .93 : 1.06)) {} /* (build 828) GUN SOUNDS: SYNTH */ else { const W = SFXW.fall, vv = W ? Math.min(1.2, power) : v, at = W ? p : null; if (!sfxSet(snd, .9 * vv, snd === 'pop' ? 1.2 : .9, snd === 'pop' ? 1.5 : 1.08, at, true)) sfxBoom(power, dCam, at); else if (snd === 'boom' && power > .75) sfxBoom(power * (power > 1 ? .8 : .55), dCam, at); } }   /* (2032) a world blast: local hearing, the BIG reach */ /* (build 329) the recorded blast's weight (crack + sub + rolling tail) under every real explosion */

  // carve the voxels
  XERR.carved = 1; const touched = new Set(); let spawned = 0;
  const r1 = R + CELL, i0 = Math.floor((p.x - r1) / CELL), i1 = Math.floor((p.x + r1) / CELL);
  const j0 = Math.max(0, Math.floor((p.y - r1) / CELL)), j1 = Math.floor((p.y + r1) / CELL);
  const k0 = Math.floor((p.z - r1) / CELL), k1 = Math.floor((p.z + r1) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    const c = cells.get(key(i, j, k)); if (!c) continue;
    _v.set((i + .5) * CELL - p.x, (j + .5) * CELL - p.y, (k + .5) * CELL - p.z);
    const d = _v.length();
    if (d > R + Math.random() * CELL * 1.2) continue;
    touched.add(c.sid);
    const col = c.color;
    if (bcap ? false : cheap ? spawned < 12 : (spawned < 70 || Math.random() < .25)) {
      const sp = (1 - d / (R + CELL)) * 13 + 3;
      _v.normalize();
      const n = Math.random() < .4 ? 2 : 1;
      for (let q = 0; q < n; q++)
        spawnDebris((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, _v.x * sp + rand(-2, 2), _v.y * sp + rand(2, 7), _v.z * sp + rand(-2, 2), col, CELL * (n === 2 ? rand(.35, .6) : rand(.6, .9)), rand(3, 6), 10, c.fam);
      spawned++;
    }
    removeCell(c);
  }
  if (touched.size) { collapse(touched); markHit(touched); }
  cellsDirty(); rphBlast(p, R, power); /* (build 383) PHYSICS: RAPIER -- the blast kicks the live bodies (02c) */
  // dirt kicked from the ground
  if (LEANB.on) { if (!cheap && !styQ && (!fx || fx === 'blast')) try { leanMark(p, R); } catch (e) {} if (!bcap && p.y - groundUnder(p.x, p.z, p.y + .5) < R) for (let i = 0; i < (cheap ? 3 : LEANB.lumps); i++) { const a = i / LEANB.lumps * 6.283 + rand(-.2, .2), v = rand(3, 7); snowLump(p.x + Math.sin(a) * .4, p.y + .15, p.z + Math.cos(a) * .4, Math.sin(a) * v, rand(5, 10), Math.cos(a) * v, rand(...(i % 7 < LEANB.big / 2 ? LEANB.bigSize : LEANB.size)), rand(1.4, 2.4)); } }
  else if (p.y < 1) for (let i = 0; i < (bcap ? 0 : cheap ? 3 : 10); i++) spawnDebris(p.x + rand(-.5, .5), .1, p.z + rand(-.5, .5), rand(-5, 5), rand(5, 10), rand(-5, 5), jitter(0x5f4a30, .08), rand(.1, .25), rand(1.5, 3), 12);

  if (!nh) for (const G of golems) if (G.alive) { const d = Math.hypot(G.pos.x - p.x, G.pos.y + (G.cy || .6) - p.y, G.pos.z - p.z); if (d < R + (G.r || .9)) { BLASTHIT.on = true; try { hurtGolem(G, 3, G.pos.clone().sub(p), p.clone()); } finally { BLASTHIT.on = false; } } enemyHitFx(G, 3, G.pos.clone().sub(p).normalize(), G.pos.clone().setY(G.pos.y + (G.cy || .6)).lerp(p, .35), !G.alive, { blast: 1 }); } // (build 180) the mesh flash + a kill's beat
  if (!nh) try { drnBlast(p, R); } catch (e) {} /* (1029) drones in reach (12c) */
  if (nh) return;
  for (const PR of PROPS) if (PR.alive && PR.c.distanceTo(p) < R + .9) smashProp(PR, PR.c.clone().sub(p));
  // barrels in range light their fuse
  for (const b of barrels) if (b.alive && b.fuse < 0 && b.pos.distanceTo(p) < R + 1.2) b.fuse = rand(.08, .22);
  // the player is pushed -- rocket jumps
  _v.copy(player.pos).add(new THREE.Vector3(0, .9, 0)).sub(p);
  const d = _v.length(), reach = R + 2.2 * Math.max(1, launch); // a stronger launch (the down shot) also reaches further up
  if (d < reach) {
    const f = (1 - d / reach);
    _v.y = Math.max(_v.y, .25); _v.normalize();
    player.vel.addScaledVector(_v, 15 * f * power * launch);
    player.vel.y += 9 * f * power * launch;
    // standing right over it throws you STRAIGHT UP (a grenade under your feet is a launch pad)
    const over = clamp((player.pos.y + .2 - p.y) / 1.2, 0, 1) * clamp(1 - Math.hypot(player.pos.x - p.x, player.pos.z - p.z) / 1.8, 0, 1);
    player.vel.y += over * 11 * launch;
    player.grounded = false; player.air = Math.max(player.air, .01); player.jumps = Math.max(player.jumps, 1);
    if (!player.jumpSide) { player.jumpSide = pads.L.id !== null ? 'R' : 'L'; player.jumpAt = performance.now(); } // launched by a blast: the free thumb flies
    player.blastT = .5;
    // KNOCKED DOWN (barrels; later anyone else's rockets -- his own rockets / grenades only launch him, so rocket jumps stay)
    // (his, build 59: he jumped over a barrel and shot down to ride its blast -- and got knocked down) ABOVE the blast it is a launch
    // pad, never a knockdown: over its centre (within 2 m sideways) and his feet at least .4 m above it
    const above = player.pos.y > p.y + .4 && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 2;
    if (knock && f > .12 && !player.kd && !above) {
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      player.kd = { ph: 'fly', t: 0, back: _v.x * fx + _v.z * fz < 0 }; // blown backwards = flies head-first on his back
      player.vel.y = Math.max(player.vel.y, KD.lift); player.rollT = 0; player.swingT = 9;
      player.hitN = (player.hitN || 0) + 1; player.hitDmg = Math.max(player.hitDmg || 0, 2); // (build 142) a blast that knocks her down hurts
    }
  }
}

setTimeout(() => { if (window.JAX) window.JAX.puffs = { PARTS, PUFFB }; }, 0); /* debug: the puff pool + its batch (frame-rate pass) */
