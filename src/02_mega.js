// ---------------------------------------------------------------- MEGA (build 158, his: "the hero building never generates anywhere else... the
// pieces should lay down in new variations... like TETRIS: sub-structures that fit together into super-structures... build SYSTEMS that work on
// systems, so you get unforeseen structures to explore and blow up"). A grammar, not a model:
//   1. FOOTPRINT: a random polyomino of 3 m TILES (3-7 of them, grown cell by cell in a 4 x 4 box -- tetrominoes and friends).
//   2. STACKING: each LEVEL (2.5 m: a slab + 2 m of wall) is a smaller connected polyomino carved out of the one below, so it climbs in
//      TERRACES you double-jump up; sometimes one tile shoots up as a TOWER.
//   3. ROLES paint every .5 m cell with the hero building's styles: foundation course, corner PILLARS + light strips at convex corners, a TRIM
//      band at every floor, a yellow ROOF rim on every exposed deck, DOORS into the ground floor, and each face's middle gets the structure's
//      ACCENT (glass / vents / tech / neon / hazard -- one PALETTE per structure, so it reads as one building); tower levels are all energy glass.
//   4. Hollow inside (2 m rooms you walk into), every cell breakable and collapsing like the rest.
// One per chunk in the MEGA themes (megablock / megaport), plus a satellite in town / industrial / outpost chunks.
const MEGA = { tile: 6, lvl: 5, maxTiles: 7, minTiles: 3, box: 4, towerP: .45,
  palettes: [ { name: 'glass', acc: ['pj4', 'pj4', 'pj8'], low: 'pj5' }, { name: 'industrial', acc: ['pj7', 'pj8', 'pj7'], low: 'pj10' },
    { name: 'neon', acc: ['pj9', 'pj4', 'pj9'], low: 'pj5' }, { name: 'tech', acc: ['pj8', 'pj4', 'pj7'], low: 'pj5' } ] };
// (build 161) THE OLD STYLES, GENERATED: the same grammar in the plain painted blocks (family 'base', the colour picks the painted atlas tile).
// A STYLE maps each ROLE to a colour; `win` = 'hole' cuts real windows; `erode` knocks courses out of the top (ruins); `hat` lays a stepped
// tile roof over each top deck (houses).
const MSTYLE = {
  brick:  { found: () => jitter(0x6a6460, .05), wall: (i, j, k) => jitter(((i + k + (j & 1)) % 2) ? 0xa8513c : 0x9a4634, .06), pillar: () => jitter(0x8a8278, .05),
            trim: () => jitter(0xb8b2a6, .04), rim: () => jitter(0x7a3224, .05), deck: () => jitter(0x6f6a64, .04), win: 'hole', hat: true },
  plaster:{ found: () => jitter(0x7a6f60, .05), wall: () => jitter(pickOf(Math.random, [0xd8cdb4, 0xcfc2a4]), .04), pillar: () => jitter(0x8a5a32, .05),
            trim: () => jitter(0x7b4f2b, .05), rim: () => jitter(0x8c3b2a, .05), deck: () => jitter(0x8a8076, .04), win: 'hole', hat: true },
  ruin:   { found: () => jitter(0x8f8c86, .08), wall: (i, j) => jitter(j % 2 ? 0xc9a36a : 0xbd955c, .05), pillar: () => jitter(0xa8885a, .05),
            trim: () => jitter(0x9a7e56, .05), rim: () => jitter(0xb89260, .05), deck: () => jitter(0xa48a62, .05), win: 'hole', erode: .5 },
  works:  { found: () => jitter(0x3a3a40, .05), wall: () => jitter(0x6a6e74, .05), pillar: () => jitter(0x2e3036, .04), trim: () => jitter(0xd0a020, .05),
            rim: () => jitter(0xd0a020, .05), deck: () => jitter(0x55585e, .04), win: () => jitter(0x7a8a96, .04) } };
function megaPoly(R, n, within, box = MEGA.box) { // grow a connected polyomino of n tiles inside `within` (a Set of 'a,b'), else a box x box square
  const inside = (a, b) => within ? within.has(a + ',' + b) : a >= 0 && b >= 0 && a < box && b < box;
  const start = within ? pickOf(R, [...within]).split(',').map(Number) : [Math.floor(R() * box), Math.floor(R() * box)];
  const S = new Set([start.join(',')]);
  for (let guard = 0; S.size < n && guard < 200; guard++) { const [a, b] = pickOf(R, [...S]).split(',').map(Number), [da, db] = pickOf(R, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (inside(a + da, b + db)) S.add((a + da) + ',' + (b + db)); }
  return S; }
// (build 159) PLAN then EMIT: a plan is the stack (tile heights) + where it sits, so a CITY BLOCK can route sky-bridges between plans and carve
// their doorways BEFORE any cell is laid (megaEmit skips the carved keys).
function megaPlan(cx, cz, R, o = {}) {
  const box = o.box || MEGA.box, minT = o.minT || MEGA.minTiles, maxT = Math.min(o.maxT || MEGA.maxTiles, box * box), T = MEGA.tile, Lc = MEGA.lvl;
  const H = new Map(); let lvl = megaPoly(R, minT + Math.floor(R() * (maxT - minT + 1)), null, box), L = 1;
  for (const t of lvl) H.set(t, 1);
  while (lvl.size > 1 && R() < .85) { const n = Math.max(1, Math.round(lvl.size * between(R, .45, .75))); lvl = megaPoly(R, n, lvl); L++; for (const t of lvl) H.set(t, L); }
  let tower = null; if (R() < (o.towerP ?? MEGA.towerP)) { tower = pickOf(R, [...lvl]); H.set(tower, H.get(tower) + (o.towerUp ? o.towerUp[0] + Math.floor(R() * (o.towerUp[1] - o.towerUp[0] + 1)) : 2 + Math.floor(R() * 3))) /* (build 200) city towers go much taller: SKY TOWERS */; }
  const hAt = (a, b) => H.get(a + ',' + b) || 0, doors = [];
  for (const t of H.keys()) { const [a, b] = t.split(',').map(Number); for (const [da, db] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (!hAt(a + da, b + db)) doors.push([a, b, da, db]); }
  const door = new Set(); for (let q = 0; q < 1 + (R() < .5 ? 1 : 0); q++) door.add(pickOf(R, doors).join(','));
  let tall = null; for (const t of H.keys()) if (!tall || H.get(t) > H.get(tall)) tall = t;
  return { H, hAt, tower, door, tall, pal: pickOf(R, MEGA.palettes), st: o.style ? MSTYLE[o.style] : null, R, I0: g(cx) - box * T / 2, K0: g(cz) - box * T / 2, box, sid: 0 };
}
function megaEmit(Pl, skip) {
  const T = MEGA.tile, Lc = MEGA.lvl, { H, hAt, door, pal, I0, K0 } = Pl, sid = newSid(); let n = 0, top = { y: 0, x: 0, z: 0 };
  const facAcc = (a, b, da, db) => pal.acc[Math.floor(hash01((a * 7 + b * 13 + da * 3 + db * 5 + 101) % 99991) * pal.acc.length)];
  for (const t of H.keys()) { const [ta, tb] = t.split(',').map(Number), h = H.get(t), tower = Pl.tower === t, topY = h * Lc;
    if (topY * CELL + CELL > top.y) top = { y: topY * CELL + CELL, x: (I0 + ta * T + T / 2) * CELL, z: (K0 + tb * T + T / 2) * CELL };
    for (let la = 0; la < T; la++) for (let lb = 0; lb < T; lb++) for (let b = 0; b <= topY; b++) {
      const I = I0 + ta * T + la, K = K0 + tb * T + lb; if (skip && skip.has(I + ',' + b + ',' + K)) continue;
      const L0 = Math.floor(b / Lc), lc = b % Lc, lvlN = L0 + 1;
      const exW = la === 0 && hAt(ta - 1, tb) < lvlN, exE = la === T - 1 && hAt(ta + 1, tb) < lvlN, exS = lb === 0 && hAt(ta, tb - 1) < lvlN, exN = lb === T - 1 && hAt(ta, tb + 1) < lvlN;
      const exX = exW || exE, exZ = exS || exN, ext = exX || exZ;
      let fam = null;
      if (lc === 0) fam = b === 0 ? (ext ? 'pj5' : 'pj0') : ext ? (b === topY ? 'pj3' : 'pj2') : 'pj0';
      else if (ext) { const along = exX ? lb : la, mid = along >= 2 && along <= 3, dirA = exW ? -1 : exE ? 1 : 0, dirB = exS ? -1 : exN ? 1 : 0, dk = [ta, tb, dirA, dirB].join(',');
        if (exX && exZ) fam = 'pj1';
        else if ((exX && (lb === 0 || lb === T - 1) && !hAt(ta, tb + (lb === 0 ? -1 : 1))) || (exZ && (la === 0 || la === T - 1) && !hAt(ta + (la === 0 ? -1 : 1), tb))) fam = 'pj6';
        else if (L0 === 0 && door.has(dk) && mid && lc <= 3) fam = null;
        else if (L0 === 0 && door.has(dk) && (along === 1 || along === 4) && lc <= 3) fam = 'pj9';
        else if (tower && L0 >= 1 && mid) fam = 'pj4';
        else if (mid && (lc === 2 || lc === 3)) fam = facAcc(ta, tb + L0 * 17, dirA, dirB);
        else if (L0 === 0 && lc === 1) fam = pal.low;
        else fam = 'pj0'; }
      if (!fam) continue;
      if (Pl.st) { const S = Pl.st, role = { pj5: 'found', pj1: 'pillar', pj6: 'pillar', pj2: 'trim', pj3: 'rim', pj9: 'pillar', pj10: 'found' }[fam];
        let col; if (role) col = S[role](la, b, lb); else if (fam === 'pj0') col = ext ? S.wall(I, b, K) : S.deck(); else { if (S.win === 'hole') continue; col = S.win(); } // accents -> windows
        if (S.erode && b > topY - 4 && hash01((I * 31 + b * 7 + K * 13) % 100003) < S.erode * (b - (topY - 4)) / 4) continue; // ruins: the top crumbles
        addCell(I, b, K, col, sid); n++; continue; }
      addCell(I, b, K, FAMCOL[fam] || 0x56525e, sid, fam); n++; } }
  if (Pl.st && Pl.st.hat) for (const t of H.keys()) { const [ta, tb] = t.split(',').map(Number), h = H.get(t); // a stepped tile roof on each top deck
    for (let st = 0; st < 3; st++) for (let la = st; la < T - st; la++) for (let lb = st; lb < T - st; lb++) { const I = I0 + ta * T + la, K = K0 + tb * T + lb; addCell(I, h * Lc + 1 + st, K, Pl.st.rim(), sid); n++; } }
  return { n, top, tiles: H.size, pal: pal.name };
}
function megaBuild(cx, cz, R, o) { return megaEmit(megaPlan(cx, cz, R, o)); }
// CITY BLOCK (build 159): 2-4 smaller superstructures round a plaza in one chunk, and SKY-BRIDGES between neighbours' tallest tiles: a 1.5 m
// deck at the LOWER of the two roofs (a floor slab of the taller one), L-routed, neon rails where it hangs in the air, and a 2 m doorway
// carved through every wall it enters. Climb one, cross, keep going up.
/* (CHUNKS spike, Colin's b2220 overlay: one frame "Chunks 208 ms") a city block's 2-4 tiles are emitted one per STEP when a staged chunk build passes Y
   (its pause / resume: the same recording hand-off as genChunkG's own stages); called plainly it runs to the end in one go, the same seeded result */
function cityBlock(cx, cz, R, DH) { const g = cityBlockG(cx, cz, R, DH, null); let r; do { r = g.next(); } while (!r.done); return r.value; }
function* cityBlockG(cx, cz, R, DH, Y) {   /* (2002) DH: a district's height profile (01 DISTRICTS .h: { small, big }) */
  const T = MEGA.tile, Lc = MEGA.lvl, Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], plans = [];
  const k = 2 + Math.floor(R() * 3), start = Math.floor(R() * 4);
  for (let q = 0; q < k; q++) { const [sx, sz] = Q[(start + q) % 4], big = R() < .4;
    plans.push(megaPlan(cx + sx * 6.5 + between(R, -.5, .5), cz + sz * 6.5 + between(R, -.5, .5), R, DH ? (big ? DH.big : DH.small) : big ? { box: 3, minT: 3, maxT: 6, towerP: .55, towerUp: [2, 5] } : { box: 2, minT: 2, maxT: 4, towerP: .7, towerUp: [3, 6] } /* (build 202) pulled back from build 200's [4, 9]: 19 fps, 668k tris on his phone */)); }
  const tc = P => { const [a, b] = P.tall.split(',').map(Number); return [P.I0 + a * T + T / 2, P.K0 + b * T + T / 2, P.H.get(P.tall)]; };
  const skip = new Set(), deck = [], rails = []; let bridges = 0;
  for (let q = 0; q < plans.length; q++) { const A = plans[q], B = plans[(q + 1) % plans.length]; if (plans.length === 2 && q === 1) break; if (R() < .25) continue;
    const [ai, ak, ah] = tc(A), [bi, bk, bh] = tc(B), lv = Math.min(ah, bh); if (lv < 2) continue; const y = lv * Lc; bridges++;
    const path = []; for (let i = Math.min(ai, bi); i <= Math.max(ai, bi); i++) path.push([i, ak, 'x']); for (let kk = Math.min(ak, bk); kk <= Math.max(ak, bk); kk++) path.push([bi, kk, 'z']);
    for (const [i, kk, ax] of path) for (let w = -1; w <= 1; w++) { const I = ax === 'x' ? i : i + w, K = ax === 'x' ? kk + w : kk;
      deck.push([I, y, K]); for (let h = 1; h <= 4; h++) skip.add(I + ',' + (y + h) + ',' + K); }
    for (const [i, kk, ax] of path) for (const w of [-2, 2]) rails.push([ax === 'x' ? i : i + w, y + 1, ax === 'x' ? kk + w : kk]); }
  const out = []; for (let q = 0; q < plans.length; q++) { if (q && Y) { Y.pause(); yield 1; Y.resume(); } out.push(megaEmit(plans[q], skip)); } if (Y) { Y.pause(); yield 1; Y.resume(); } const sid = newSid();
  for (const [I, y, K] of deck) if (!cells.has(key(I, y, K))) addCell(I, y, K, FAMCOL.pj0, sid, 'pj0');
  const deckSet = new Set(deck.map(d => d.join(',')));
  for (const [I, y, K] of rails) if (!deckSet.has(I + ',' + (y - 1) + ',' + K) && !cells.has(key(I, y - 1, K)) && !cells.has(key(I, y, K)) && !skip.has(I + ',' + y + ',' + K)) addCell(I, y, K, FAMCOL.pj9, sid, 'pj9'); // rails only where the deck hangs in the air
  let top = out[0].top; for (const o of out) if (o.top.y > top.y) top = o.top;
  return { n: out.reduce((a, o) => a + o.n, 0) + deck.length, top, tiles: out.length, pal: out.map(o => o.pal).join('+'), bridges };
}
const PIECES = {
  mTown(x, z, R) { megaBuild(x, z, R, { box: 2, minT: 2, maxT: 4, towerP: .2, style: R() < .5 ? 'brick' : 'plaster' }); }, // (build 161) generated, in the old styles
  mRuin(x, z, R) { megaBuild(x, z, R, { box: 2, minT: 2, maxT: 4, towerP: .5, style: 'ruin' }); },
  mWorks(x, z, R) { megaBuild(x, z, R, { box: 2, minT: 2, maxT: 4, towerP: .3, style: 'works' }); },
  house(x, z, R) { // plaster house with a stepped, overhanging tile roof
    const w = 4 + Math.floor(R() * 3), d = 4 + Math.floor(R() * 2), h = 3 + Math.floor(R() * 2) * .5;
    const x0 = x - w / 2, z0 = z - d / 2; const sid = newSid();
    buildBox(x0, 0, z0, w, h, d, plaster, { hollow: true, door: { w: 2, h: 4 }, windows: true, roof: false, sid });
    for (let s = 0; s < Math.ceil(d / 2) + 1; s++) buildBox(x0 - .5, h + s * .5, z0 - .5 + s * .5, w + 1, .5, Math.max(.5, d + 1 - s), roofTile, { sid });
  },
  tower(x, z, R) { buildBox(x - 1.75, 0, z - 1.75, 3.5, 8 + Math.floor(R() * 8), 3.5, pickOf(R, [concrete, brick, stone]), { hollow: true, windows: true }); },
  ruins(x, z, R) { // broken walls: every column its own height, gaps knocked out
    const sid = newSid(), len = 10 + Math.floor(R() * 6), alongX = R() < .5;
    for (let a = 0; a < len; a++) {
      const hgt = Math.max(0, Math.floor((3 + Math.sin(a * .7 + R() * 3) * 2 + R() * 2) / .5));
      if (R() < .12) continue;
      for (let j = 0; j < hgt; j++) for (let t = 0; t < 2; t++) {
        const i = g(x - len * .25) + (alongX ? a : t), k = g(z) + (alongX ? t : a - Math.floor(len / 2));
        addCell(i, j, k, stone(), sid);
      }
    }
    if (R() < .6) for (let c = 0; c < 6; c++) cellSphere(x + between(R, -3, 3), .25, z + between(R, -3, 3), .5, stone, sid); // rubble
  },
  ziggurat(x, z, R) { // a stepped sandstone pyramid: climb it, or blow the top off
    const sid = newSid(), base = 7 + Math.floor(R() * 2) * 1;
    for (let s = 0; s * 1 < base / 2; s++) buildBox(x - base / 2 + s, s, z - base / 2 + s, base - 2 * s, 1, base - 2 * s, sandstone, { sid });
  },
  watchtower(x, z, R) { // four stilts, a platform with rails, a little roof; a crate stair beside it
    const sid = newSid(), H = 4.5;
    for (const [dx, dz] of [[-1.5, -1.5], [1, -1.5], [-1.5, 1], [1, 1]]) buildBox(x + dx, 0, z + dz, .5, H, .5, wood, { sid });
    buildBox(x - 2, H, z - 2, 4, .5, 4, wood, { sid });
    for (let a = 0; a < 8; a++) for (const [i, k] of [[a, 0], [a, 7], [0, a], [7, a]]) if (a % 2 === 0) addCell(g(x - 2) + i, g(H) + 1, g(z - 2) + k, wood(0, 1), sid);
    for (const [dx, dz] of [[-2, -2], [1.5, -2], [-2, 1.5], [1.5, 1.5]]) buildBox(x + dx, H + .5, z + dz, .5, 2, .5, wood, { sid });
    buildBox(x - 2.5, H + 2.5, z - 2.5, 5, .5, 5, roofTile, { sid });
    buildBox(x + 2.5, 0, z - .5, 1, 1, 1, wood); buildBox(x + 2.5, 1, z - .5, 1, 1, 1, wood); buildBox(x + 3.5, 0, z - .5, 1, 1, 1, wood);
  },
  container(x, z, R) { // shipping containers, sometimes stacked; open at one end
    const n = 1 + (R() < .45 ? 1 : 0) + (R() < .2 ? 1 : 0);
    for (let s = 0; s < n; s++) {
      const col = pickOf(R, [0xb0402c, 0x2f5f8f, 0x3f7a45, 0xd08a2a, 0x6f6f72]);
      const rot = R() < .5, ox = between(R, -.5, .5) * s;
      if (rot) buildBox(x - 1.25 + ox, s * 2.5, z - 3, 2.5, 2.5, 6, containerCol(col), { hollow: true, door: { w: 4, h: 4 } });
      else buildBox(x - 3 + ox, s * 2.5, z - 1.25, 6, 2.5, 2.5, containerCol(col), { hollow: true });
    }
  },
  watertank(x, z, R) { // a tank on legs: shoot a leg and it comes down
    const sid = newSid(), H = 4;
    for (const [dx, dz] of [[-1.5, -1.5], [1, -1.5], [-1.5, 1], [1, 1]]) buildBox(x + dx, 0, z + dz, .5, H, .5, steelC, { sid });
    const I0 = g(x - 2), K0 = g(z - 2);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) {
      const dx = i - 3.5, dk = k - 3.5, r = Math.hypot(dx, dk);
      if (r > 3.9 || (r < 2.9 && j > 0 && j < 5)) continue;
      addCell(I0 + i, g(H) + j, K0 + k, j === 5 ? steelC() : rust(), sid);
    }
  },
  tree(x, z, R) {
    const sid = newSid(), th = 2 + Math.floor(R() * 3) * .5, r = 1.3 + R() * .9;
    buildBox(x - .25, 0, z - .25, .5, th + r * .6, .5, bark, { sid });
    cellSphere(x, th + r * .7, z, r, leaf, sid, .85);
    if (R() < .5) cellSphere(x + between(R, -.8, .8), th + r * 1.35, z + between(R, -.8, .8), r * .6, leaf, sid);
  },
  grove(x, z, R) { for (let t = 0; t < 3; t++) PIECES.tree(x + between(R, -2.5, 2.5), z + between(R, -2.5, 2.5), R); },
  sandbags(x, z, R) { // a curved low wall to hide behind
    const sid = newSid(), r = 2.5 + R() * 1.5, a0 = R() * 6.28;
    for (let a = 0; a < 2.4; a += .12) for (let j = 0; j < 2; j++) addCell(g(x + Math.cos(a0 + a) * r), j, g(z + Math.sin(a0 + a) * r), sandbag(), sid);
  },
  fence(x, z, R) {
    const sid = newSid(), along = R() < .5, len = 12 + Math.floor(R() * 6);
    for (let a = 0; a < len; a++) { const i = along ? g(x - len / 4) + a : g(x), k = along ? g(z) : g(z - len / 4) + a;
      if (a % 4 === 0) { for (let j = 0; j < 3; j++) addCell(i, j, k, wood(0, 0), sid); } else addCell(i, 1, k, wood(0, 1), sid); }
  },
  statue(x, z, R) { // an obelisk on a plinth
    const sid = newSid(); buildBox(x - 1, 0, z - 1, 2, 1, 2, stone, { sid }); buildBox(x - .5, 1, z - .5, 1, 5 + Math.floor(R() * 4), 1, sandstone, { sid });
    buildBox(x - .75, 1, z - .75, 1.5, .5, 1.5, stone, { sid });
  },
  rocks(x, z, R) { // UNBREAKABLE boulders: cover and steps that stay
    const n = 2 + Math.floor(R() * 3);
    for (let r = 0; r < n; r++) { const s = between(R, 1.2, 3), h = between(R, .8, 2.6);
      addStatic(x + between(R, -2.5, 2.5), h / 2, z + between(R, -2.5, 2.5), s, h, s * between(R, .7, 1.3), pickOf(R, [0x9a958c, 0xa8a296, 0x8f8a82]), 'rock'); }
  },
  parkour(x, z, R) { // unbreakable pillars climbing to a jetpack
    let h = 1, px = x - 3, pz = z - 3;
    for (let s = 0; s < 4; s++) { addStatic(px, h / 2, pz, 1.8, h, 1.8, 0xa59f92); px += between(R, 1.6, 2.6); pz += between(R, 1.2, 2.2); h += between(R, 1.1, 1.7); }
    addStatic(px, h / 2, pz, 3, h, 3, 0x9a9488);
    addJetPickup(px, pz);
  },
  crates(x, z, R) { const n = 2 + Math.floor(R() * 4); for (let c = 0; c < n; c++) { const cx = x + between(R, -2, 2), cz = z + between(R, -2, 2), st = 1 + Math.floor(R() * 3); for (let s = 0; s < st; s++) buildBox(cx, s, cz, 1, 1, 1, wood); } },
};
const THEMES = {
  town:       { floor: 'paving',  big: ['mTown', 'mTown', 'house', 'tower'], small: ['tree', 'fence', 'crates', 'statue'], barrels: 4 },
  ruins:      { floor: 'sand',    big: ['mRuin', 'mRuin', 'ziggurat', 'ruins'], small: ['statue', 'rocks', 'ruins', 'sandbags'], barrels: 2 },
  forest:     { floor: 'moss',    big: ['grove', 'watchtower'], small: ['tree', 'tree', 'rocks', 'grove'], barrels: 1 },
  industrial: { floor: 'asphalt', big: ['mWorks', 'mWorks', 'container', 'watertank'], small: ['crates', 'sandbags', 'container'], barrels: 8 },
  outpost:    { floor: 'dirt',    big: ['watchtower', 'parkour'], small: ['sandbags', 'rocks', 'crates', 'fence'], barrels: 4 },
  // (build 158) the MEGA themes: a generated superstructure in the middle of the chunk (megaBuild), small pieces round it
  megablock:  { floor: 'asphalt', mega: 1, big: [], small: ['crates', 'container', 'sandbags'], barrels: 3 },
  megaport:   { floor: 'paving',  mega: 1, big: [], small: ['crates', 'fence', 'statue'], barrels: 2 },
  megaplex:   { floor: 'asphalt', mega: 1, big: [], small: ['crates', 'container'], barrels: 4 },
};
// ---------------- MATERIALISE: a new chunk does not pop. Every block falls into place from APPEAR.height, staggered lowest-first with
// a little randomness (so a house assembles course by course), boulders / barrels / pickups drop after, the ground patch spreads out.
// Collision is final from the first frame (he is never near a chunk when it appears).
// staggered (his, build 34: "so it doesn't look so uniform"): each STRUCTURE starts at its own moment, and every block gets its own
// drop height, fall time, delay and tumble; still roughly bottom-up within a structure
const APPEAR = { hMin: 7, hMax: 26, fMin: .35, fMax: 1.05, perCourse: .03, jitter: 1.1, perStruct: 1.4, spin: 5, props: .9, street: .5 };
// (build 489, his: "the street just comes out in one big sheet, it doesn't even fall down... it looks really cheesy... lay down a segment at a time"):
// THE STREET LAYS ITSELF. While its chunk appears, each street mesh wears a per-chunk CLONE of its material (same shader program, so no new
// compile) with a LAY front: a circle growing from the chunk corner nearest her at LAY.v m/s. Ahead of the front nothing is drawn; in the front's
// LAY.band m the road / walks / kerbs / lamps drop the last LAY.drop m into place, so each street lays down along its length in a curved wave.
// LAY.lag m behind it a second front DRAWS THE LINES: the neon edges, dashes and lips light up behind a bright pen-stroke head. The blocks rain
// onto the laid streets (APPEAR.street s later). Done -> the shared materials go back: no extra draws, no extra samplers.
const LAY = { v: 36, band: 3, drop: 2.4, lag: 12 };
function layMat(m0, U) {
  const m = m0.clone(), prev = m0.onBeforeCompile, k0 = m0.customProgramCacheKey ? m0.customProgramCacheKey() : m0.type;
  const VD = 'uniform vec4 uLay; varying float vLay; varying float vLine;\n';
  const VC = `{ vec4 lw = modelMatrix * vec4(transformed, 1.); float ld = distance(lw.xz, uLay.xy), a = clamp((uLay.z - ld) / ${LAY.band.toFixed(1)}, 0., 1.);
    vLay = a; vLine = clamp((uLay.w - ld) / 1.5, 0., 1.); transformed.y += (1. - a) * (1. - a) * ${LAY.drop.toFixed(1)}; }\n`;
  if (m0.isShaderMaterial) { m.uniforms = { ...m0.uniforms, uLay: U };
    m.vertexShader = VD + m0.vertexShader.replace('void main() {', 'void main() { vec3 transformed = position;\n' + VC).replace(/vec4\(position, 1\.0?\)/g, 'vec4(transformed, 1.)');
    m.fragmentShader = 'varying float vLay; varying float vLine;\n' + m0.fragmentShader.replace('void main() {', 'void main() { if (vLay < .02) discard;')
      .replace(/gl_FragColor = vec4\(([^;]*)\);/, 'gl_FragColor = vec4($1); gl_FragColor.rgb *= vLine;'); return m; }
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uLay = U;
    sh.vertexShader = VD + sh.vertexShader.replace('#include <project_vertex>', VC + '#include <project_vertex>');
    sh.fragmentShader = 'varying float vLay; varying float vLine;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (vLay < .02) discard;')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n  totalEmissiveRadiance *= vLine * (1. + (1. - vLine) * 4.);')   /* the lines draw on, a bright head */
      .replace('#include <opaque_fragment>', m0.isMeshBasicMaterial ? 'outgoingLight *= vLine * (1. + (1. - vLine) * 3.);\n#include <opaque_fragment>' : '#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => k0 + '|lay1'; return m; }
function layStreets(ch, T) {
  const S = ch.decor.filter(m => m.userData.street); if (!S.length) return true;
  if (!ch.lay && typeof conNoLay === 'function' && conNoLay()) return true;   /* (05za SKYDIVE) a chunk streamed in under her fall: its streets are simply there (the lay would compile its programs mid-fall, unseen from up there) */
  if (!ch.lay) { const cs = CH.size, P = player.pos; let ox = 0, oz = 0, bd = 1e9;   // the corner nearest her: the streets run out from there
      for (const a of [-.5, .5]) for (const b of [-.5, .5]) { const x = (ch.cx + a) * cs, z = (ch.cz + b) * cs, d = Math.hypot(x - P.x, z - P.z); if (d < bd) { bd = d; ox = x; oz = z; } }
    ch.lay = { U: { value: new THREE.Vector4(ox, oz, 0, -LAY.lag) }, end: (Math.hypot(cs, cs) + LAY.lag + LAY.band) / LAY.v + .2, on: true };
    for (const m of S) { m.userData.mat0 = m.material; m.material = layMat(m.material, ch.lay.U); }
    if (LAYQ.on) { ch.lay.pend = S.slice(); ch.lay.T0 = null; for (const m of S) m.visible = false; LAYQ.list.push(ch); } else ch.lay.T0 = 0; }
  const L = ch.lay; if (!L.on) return true;
  if (L.T0 == null) { if (L.pend.length) return false; L.T0 = T; for (const m of S) m.visible = true; } /* (1610) its programs are ready: the lay starts now */
  const R = (T - L.T0) * LAY.v; L.U.value.z = R; L.U.value.w = R - LAY.lag;
  if (T - L.T0 < L.end) return false;
  for (const m of S) { if (m.userData.mat0) { const k = m.userData.mat0.uuid; if (LAYKEEP.has(k)) m.material.dispose(); else LAYKEEP.set(k, m.material); m.material = m.userData.mat0; m.userData.mat0 = null; } } L.on = false; return true; }
/* (1549, the stress run's 1.3 s BIKE frame: +9 programs, all streetGrid) the lay clones were all disposed when a lay ended -- the last user of each lay
   program, so three deleted the program and EVERY new chunk compiled its ~9 street programs again (and freed them). One finished clone per street
   material is KEPT (never drawn): its programs stay cached, a new chunk's lay compiles nothing. ~9 small materials, no textures of their own. */
const LAYKEEP = new Map();
const appearing = [];
const hash01 = k => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
const _apM = new Set();
function appearStep(ch, dt) {
  ch.appear += dt; const T = ch.appear; let done = true;
  const fallOf = (d, fall = .55, h = 14) => { const u = clamp((T - d) / fall, 0, 1); if (u < 1) done = false; return { u, off: h * (1 - u) * (1 - u) }; };
  /* (optimization pass) the per-frame loop ran over ALL ~4-5k blocks of every building-in chunk until the last one landed (1.7 ms a frame headless, with
     6 chunks building in). Now each block's start time is worked out once (ch.apK); a block still WAITING keeps the pose it was given at the start (written
     once), a LANDED one is written once more at rest and leaves the list -- only the falling ones cost anything. */
  const AK = ch.apK || (ch.apK = ch.keys.map(K => { const c = cells.get(K); return { K, c, i: -2, m: null, d: c ? APPEAR.street + hash01(c.sid * 3.7 + .5) * APPEAR.perStruct + c.j * APPEAR.perCourse + hash01(K % 100003) * APPEAR.jitter : 0, w: 0 }; }));
  for (let ai = AK.length - 1; ai >= 0; ai--) { const A = AK[ai], K = A.K, delay = A.d;
    if (T < delay && A.w && A.c.idx === A.i && A.c.m === A.m) { done = false; continue; }   /* waiting, its start pose already written (in the same slot) */
    const c = cells.get(K); if (!c) { AK[ai] = AK[AK.length - 1]; AK.pop(); continue; }
    const r1 = hash01(K % 100003), r2 = hash01((K % 99991) + 7.3), r3 = hash01((K % 99989) + 19.1);
    const fall = APPEAR.fMin + r2 * (APPEAR.fMax - APPEAR.fMin), h = APPEAR.hMin + r3 * (APPEAR.hMax - APPEAR.hMin);
    const { u, off } = fallOf(delay, fall, h);
    const sp = (1 - u) * APPEAR.spin * (r1 - .5), sc = T < delay ? 1e-4 : .3 + .7 * u;   /* (the look, Dec 24) a block still waiting is not drawn: hundreds of them hung in the sky as black specks */
    _q.setFromEuler(_e.set(sp, sp * (r2 - .5) * 2, sp * (r3 - .5) * 2));
    _m.compose(_v.set((c.i + .5) * CELL, (c.j + .5) * CELL + off, (c.k + .5) * CELL), _q, _s.set(sc, sc, sc));
    if (c.idx >= 0) { cellPose(c, u >= 1 ? null : _m); _apM.add(c.m); } /* (01 BLOCK FACES: every face slot of the cell) */ A.w = 1; A.c = c; A.i = c.idx; A.m = c.m;
    if (u >= 1) { AK[ai] = AK[AK.length - 1]; AK.pop(); }
  }
  const tProps = APPEAR.props;
  ch.statics.forEach((b, i) => { if (b.y0 === undefined) b.y0 = b.m.position.y; b.m.position.y = b.y0 + fallOf(tProps + hash01(i + 3.1) * 1.2, .5 + hash01(i + 9.7) * .5, 12 + hash01(i) * 10).off; });
  ch.barrels.forEach((b, i) => { if (b.y0 === undefined) b.y0 = b.pos.y; b.pos.y = b.y0 + fallOf(tProps + .3 + hash01(i + 5.5) * 1.4, .4 + hash01(i + 2.2) * .5, 10 + hash01(i + 8) * 12).off; });
  for (const J of ch.pickups) { J.m.visible = fallOf(tProps + 1.6).u >= 1 && J.taken < 0; }
  for (const m of ch.decor) if (!m.userData.street) m.scale.setScalar(Math.max(.001, clamp(T / .6, 0, 1)));
  if (!layStreets(ch, T)) done = false;
  /* (optimization pass) only the shards this chunk's blocks sit in re-upload their matrices -- cellsDirty() here re-sent EVERY shard's matrices AND
     colours to the GPU every frame a chunk was building in (all the time while running through the city) */
  for (const M of _apM) M.instanceMatrix.needsUpdate = true; _apM.clear();
  return done;
}
/* (hitch hunt 5) BUILD-IN ON A BUDGET: with several chunks building in at once (a new area) the step ran ~8-22 ms in a frame. Chunks are now stepped in
   rotation until APB.ms (6 ms) of the frame is spent; a chunk skipped this frame keeps its time (ch._pd) and catches up next frame, so the drop-in
   keeps its pace. And a finished chunk no longer calls cellsDirty() -- that re-sent EVERY shard's matrices + colours; the cells its cull hides mark
   their own shard already. */
const APB = { ms: 6, i: 0 };
/* (1610, the stress run's 1.8 s BIKE frame: +10 programs, every first lay of a street kind -- also any first visit to a new street kind in play) LAY
   PRE-COMPILE: a chunk's streets stay hidden while their lay clones get the same patches play gives them (look, GI) and compile in the path play draws with,
   LAYQ.ms a frame (a cached program is ~free; at most one real compile runs past it); then the lay starts. Perf PERFORMANCE: STREET LAY PRE-COMPILE. */
const LAYQ = { on: (() => { try { return localStorage.getItem('santa.layq') !== '0'; } catch (e) { return true; } })(), list: [], ms: 4, n: 0 };
function layPump() { if (!LAYQ.list.length) return; const t0 = performance.now();
  while (LAYQ.list.length && performance.now() - t0 < LAYQ.ms) { const ch = LAYQ.list[0], L = ch.lay; if (!L || !L.pend || !L.pend.length || !chunks.has(ch.cx + ',' + ch.cz)) { if (L && L.pend) L.pend.length = 0; LAYQ.list.shift(); continue; }
    const m = L.pend.shift(); if (!m.parent) continue; m.visible = true;
    try { if (typeof kSweep === 'function') kSweep(m); if (typeof giSweep === 'function') giSweep(m);
      if (KL.on) { if (!WARMUP.rt) WARMUP.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const pv = renderer.getRenderTarget(); renderer.setRenderTarget(WARMUP.rt); try { renderer.compile(m, camera, scene); } finally { renderer.setRenderTarget(pv); } }
      else renderer.compile(m, camera, scene); } catch (e) {}
    m.visible = false; LAYQ.n++; } }
setTimeout(() => { if (window.JAX) window.JAX.LAYQ = LAYQ; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'STREET LAY PRE-COMPILE: ' + (LAYQ.on ? 'ON (a new street kind compiles before it lays, ' + LAYQ.ms + ' ms a frame; ' + LAYQ.n + ' done)' : 'OFF (compiles on its first draw)'); lb(); setInterval(lb, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LAYQ.on = !LAYQ.on; lb(); try { localStorage.setItem('santa.layq', LAYQ.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function updateAppear(dt) { layPump(); const n = appearing.length; if (!n) return; const t0 = performance.now(), fin = []; let k = 0;
  for (const ch of appearing) ch._pd = (ch._pd || 0) + dt;
  for (; k < n; k++) { if (k > 0 && performance.now() - t0 > APB.ms) break; const ch = appearing[(APB.i + k) % n], done = appearStep(ch, ch._pd); ch._pd = 0;
    if (done || !chunks.has(ch.cx + ',' + ch.cz)) fin.push([ch, done]); }
  APB.i = (APB.i + k) % n;
  for (const [ch, done] of fin) { if (done) cullKeys(ch.keys); const j = appearing.indexOf(ch); if (j >= 0) appearing.splice(j, 1); } }

/* (1530) GENT: where a chunk's build time goes (the stress run's 418 / 311 ms "Chunks" frames); JAX.gent */
const GENT = { last: null, log: [], unl: [] }; setTimeout(() => { if (window.JAX) window.JAX.gent = GENT; }, 0);
function* genChunkG(cx, cz) {
  const R = rng(cx, cz), cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2;
  const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] };
  chunks.set(cx + ',' + cz, ch);
  CURV.mask = null;   /* (2013) a build stopped mid-way never left its mask on */
  if (bkChunkSkip(cx, cz) || (typeof arnChunkSkip === 'function' && arnChunkSkip(cx, cz)) || (typeof conChunkSkip === 'function' && conChunkSkip(cx, cz)) /* (05za) the Construct: its own dimension */) { ch.skip = 1; return ch; }   /* + (05y) the ball arena's ground */   /* (05m) the bike's track zone (?sb=bike) stays clear */   /* (05m) the bike's track zone (?sb=bike) stays clear */
  CUR = ch; recording = true; const gt0 = performance.now(), GT = GENT.last = { at: gt0, id: cx + ',' + cz }; let gt = gt0; const gm = k => { const t = performance.now(); GT[k] = (GT[k] || 0) + t - gt; gt = t; };
  const FS = CHSTG.fine, Y = FS ? { pause: () => { recording = false; CUR = null; }, resume: () => { CUR = ch; recording = true; gt = performance.now(); } } : null;   /* (CHUNKS spike) finer steps: CHUNK STEPS FINE */
  const themeName = themePick(R, distTW(cx, cz)), T = THEMES[themeName]; // (build 200) weighted: mostly city   /* (2002) its DISTRICT's weights (01 distTW) */
  const DD = distR(cx, cz), DH = distH(cx, cz); ch.dist = distOf(cx, cz);
  groundPatch(cx * cs, cz * cs, cs * between(R, .7, .95), cs * between(R, .7, .95), PATCH[T.floor], R); if (Y) { gm('pre'); Y.pause(); yield 1; Y.resume(); }
  ch.theme = themeName;
  ch.streets = streetGrid(cx, cz); CURV.mask = curvMaskFor(cx, cz);   /* (2013) the bent roads round it: no blocks there (01 addCell) */
  if (Y) { gm('pre'); Y.pause(); yield 1; Y.resume(); } ugChunk(ch); /* (958) THE UNDERGROUND: its tunnel piece + manhole plugs (01b) */ if (Y) { gm('pre'); Y.pause(); yield 1; Y.resume(); }
  // (build 163) streets round the chunk: its slots pull in so nothing (barrels, lamps, golems, pieces) sits on a road or a junction
  const stOn = ch.streets || cityAt(cx, cz) || cityAt(cx + 1, cz) || cityAt(cx, cz + 1) || cityAt(cx - 1, cz) || cityAt(cx, cz - 1), S0 = stOn ? 6.5 : 4, SP = stOn ? 6.33 : 8; // (build 160) the neon avenue grid round city chunks
  // a 4x4 grid of 8 m slots; a few stay empty so there is room to run and fight
  const slots = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) slots.push([a, b]);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  let n = 5 + Math.floor(R() * 4);
  if (T.mega || R() < .3) { // (build 158) a generated SUPERSTRUCTURE: in the middle for the mega themes, else a smaller satellite in a corner
    const sat = stOn ? [10.5, 21.5] : [8, 24], mx = T.mega ? cx * cs + between(R, -2, 2) : x0 + (R() < .5 ? sat[0] : sat[1]), mz = T.mega ? cz * cs + between(R, -2, 2) : z0 + (R() < .5 ? sat[0] : sat[1]);
    gm('pre'); recording = false; CUR = null; yield 1; CUR = ch; recording = true; gt = performance.now(); const M = T.mega ? (Y ? yield* cityBlockG(mx, mz, R, DH, { pause: () => { GT.city = (GT.city || 0) + performance.now() - gt; Y.pause(); }, resume: Y.resume }) : cityBlock(mx, mz, R, DH)) : megaBuild(mx, mz, R, DH ? DH.big : { box: 3, maxT: 6 }); ch.mega = M; gm(T.mega ? 'city' : 'mega'); recording = false; CUR = null; yield 1; CUR = ch; recording = true; gt = performance.now();
    if (R() < .35) addJetPickup(M.top.x, M.top.z); // a reward on the roof
    const reach = T.mega ? 15 : 7, free = slots.filter(([a, b]) => !(Math.abs(x0 + S0 + a * SP - mx) < reach && Math.abs(z0 + S0 + b * SP - mz) < reach));
    if (!free.length) free.push([0, 0]);
    slots.length = 0; for (let q = 0; q < 16; q++) slots.push(free[q % free.length]); // (the later picks index 0..15: the free slots, cycled)
    n = Math.min(n, T.mega ? 3 : 4, free.length); }
  if (DD.empty) n = Math.max(1, Math.round(n * (1 - DD.empty)));   /* (2002) a district's EMPTY slots: room to ride */
  for (let s = 0; s < n; s++) {
    const [a, b] = slots[s], x = x0 + S0 + a * SP + between(R, -1, 1), z = z0 + S0 + b * SP + between(R, -1, 1);
    const big = s < 2 && T.big.length; PIECES[big ? pickOf(R, T.big) : pickOf(R, T.small)](x, z, R);
  }
  gm('pieces'); recording = false; CUR = null; yield 1; CUR = ch; recording = true; gt = performance.now();
  for (let b = 0; b < T.barrels; b++) { const [a, c] = slots[n + (b % (16 - n))] || slots[15]; addBarrel(x0 + S0 + a * SP + between(R, -3, 3), z0 + S0 + c * SP + between(R, -3, 3)); }
  if (Y) { gm('props'); Y.pause(); yield 1; Y.resume(); } if (R() < .15) { const [a, c] = slots[15]; addJetPickup(x0 + S0 + a * SP, z0 + S0 + c * SP); }
  if (themeName === 'ruins' || themeName === 'forest' || R() < .25) { const [a, c] = slots[(n + 10) % 16]; addCrystals(x0 + S0 + a * SP - 2, z0 + S0 + c * SP - 2); }
  for (let l = 0; l < (themeName === 'town' || themeName === 'outpost' ? 3 : 1); l++) { const [a, c] = slots[(n + 7 + l) % 16]; addLamp(x0 + S0 + a * SP + 3, z0 + S0 + c * SP + 3); }
  if (Y) { gm('props'); Y.pause(); yield 1; Y.resume(); } const ng = Math.round((2 + Math.floor(R() * 3)) * DD.ground); for (let g2 = 0; g2 < ng; g2++) { const [a, c] = slots[(n + 3 + g2) % 16]; if (quietAt(x0 + S0 + a * SP, z0 + S0 + c * SP)) continue; const gx = x0 + S0 + a * SP + between(R, -2, 2), gz = z0 + S0 + c * SP + between(R, -2, 2), cid = cx + ',' + cz + ':' + g2; if (HIVE.gone.has(cid)) continue; addGolem(gx, gz, 1.2 + g2 * .4).cid = cid; } /* (build 553) a killed chunk golem is remembered: never back */
  if (Y) { gm('props'); Y.pause(); yield 1; Y.resume(); } if (T.mega ? R() < .8 : R() < .35) { const [a, c] = slots[(n + 5) % 16]; skyRoute(x0 + S0 + a * SP, z0 + S0 + c * SP, R); } // (build 165) a SKY ROUTE of jet platforms
  gm('props'); recording = false; CUR = null; yield 1; gt = performance.now(); { const K = ch.keys, B = CHSTG.fine ? CHSTG.faceB >> 1 : CHSTG.faceB; if (CHSTG.live && K.length > B) { for (let i = 0; i < K.length; i += B) { cellFacesKeys(K.slice(i, i + B)); gm('faces'); yield 1; gt = performance.now(); } } else { cellFacesKeys(K); gm('faces'); } } /* (01 BLOCK FACES) the chunk's cells faced in one pass, now its neighbours exist */
  yield 1; gt = performance.now(); hiveChunk(ch); gm('hive'); yield 1; gt = performance.now(); /* (build 553) a HIVE SECTOR, its own seeded roll (05d) */
  try { gunBeaconChunk(ch); } catch (e) { (window.__gbq = window.__gbq || []).push(ch); }
  if (Y) { gm('beacons'); yield 1; gt = performance.now(); } try { grEmit(ch); } catch (e) { if (e instanceof ReferenceError) (window.__grq = window.__grq || []).push(ch); else console.warn('grind rails', e); } /* (968) THE RAIL GENERATOR: rails grown from this chunk's blocks (07c; off unless ?sb=grind or GRIND RAILS IN CITY) */ /* GUN BEACONS: its own seeded roll (05k); a chunk made before 05k has run is queued */
  if (Y) { gm('rails'); yield 1; gt = performance.now(); } try { qpChunk(ch); } catch (e) { if (e instanceof ReferenceError) (window.__qpq = window.__qpq || []).push(ch); else console.warn('vert walls', e); } /* (2020) VERT WALLS at building bases (05z) */
  if (Y) { gm('vert'); yield 1; gt = performance.now(); } try { jkChunk(ch); } catch (e) { if (e instanceof ReferenceError) (window.__jkq = window.__jkq || []).push(ch); else console.warn('jump kit', e); } /* (1999) THE JUMP KIT: kickers + launches on its roads (05m) */
  gm('beacons+rails'); yield 1; gt = performance.now(); ch.appear = 0; appearing.push(ch); appearStep(ch, 0); gm('appear0'); GT.cells = ch.keys.length; GT.ms = Object.keys(GT).reduce((a, k) => a + (k !== 'at' && typeof GT[k] === 'number' ? GT[k] : 0), 0); GT.wall = performance.now() - gt0; GENT.log.push(GT); if (GENT.log.length > 40) GENT.log.shift(); // it builds itself in: blocks drop from the sky, props after
  CURV.mask = null; cellsDirty(); return ch;
}
/* (1925, his Hazard City fly test on 1924: 'Chunks' 46-57 ms a frame, 321 ms spikes; headless a chunk = 78 ms in one call -- faces 27, city block 19, appear 8,
   props 7) CHUNK BUILD STAGED: genChunk is a generator, its stages in the same order (the same seeded roll); in play updateChunks advances the chunk being
   built within CHSTG.ms a frame (at least one stage), faces in batches of CHSTG.faceB cells. Elsewhere (boot / robugs) genChunk runs it to the end at once.
   Perf PERFORMANCE: CHUNK BUILD STAGED ON / OFF + budget (santa.chstg) */
const CHSTG = { on: (() => { try { return localStorage.getItem('santa.chstg') !== '0'; } catch (e) { return true; } })(), ms: 8, faceB: 260, live: false, g: null, ch: null, n: 0 , fine: (() => { try { return localStorage.getItem('santa.chfine') !== '0'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CHUNK STEPS FINE: ' + (CHSTG.fine ? 'ON (a city block one tile a step, the prep / props / rails split, faces ' + (CHSTG.faceB >> 1) + ' cells a step)' : 'OFF (the old stages)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHSTG.fine = !CHSTG.fine; l(); try { localStorage.setItem('santa.chfine', CHSTG.fine ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CHUNK BUILD STAGED: ' + (CHSTG.on ? 'ON (' + CHSTG.ms + ' ms a frame, ' + CHSTG.n + ' built)' : 'OFF (one chunk in one frame)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHSTG.on = !CHSTG.on; try { localStorage.setItem('santa.chstg', CHSTG.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.CHSTG = CHSTG; }, 0);
/* (1938, for the Construct's warp tunnel) CHSTG.prebuild(list, opt): build the chunks in list ([[cx, cz], ...], nearest first is the caller's order) over frames,
   opt.ms a frame (default 6), each marked ALREADY APPEARED (no drop-in) unless opt.appeared === false, and HELD from unloading for opt.hold s (default 30) so
   a ring built far from her (she is still in the hub) survives until she arrives. Skips chunks that exist. Returns a Promise of the built chunks. */
CHSTG.prebuild = (list, opt = {}) => new Promise(res => { const L = (list || []).slice(), ms = opt.ms || 6, hold = (opt.hold ?? 30) * 1000, out = []; let g = null, key = null;
  const fin = ch => { if (!ch) return; ch.keepT = performance.now() + hold; if (opt.appeared !== false) { try { appearStep(ch, 1e4); cullKeys(ch.keys); const j = appearing.indexOf(ch); if (j >= 0) appearing.splice(j, 1); } catch (e) { console.warn('prebuild appear', e); } } out.push(ch); };
  const step = () => { const t0 = performance.now(); const lv = CHSTG.live; CHSTG.live = true;
    try { while (performance.now() - t0 < ms) { if (!g) { let n = null; while (L.length && !n) { const c = L.shift(); if (c && !chunks.has(c[0] + ',' + c[1])) n = c; } if (!n) { CHSTG.live = lv; res(out); return; } key = n[0] + ',' + n[1]; g = genChunkG(n[0], n[1]); }
        const r = g.next(); { const ch = chunks.get(key); if (ch && !(ch.keepT > performance.now() + 1000)) ch.keepT = performance.now() + hold; } /* held from the first step: a far ring must not be unloaded mid-build */ if (r.done) { fin(chunks.get(key)); g = null; } } } catch (e) { console.warn('prebuild', e); g = null; try { recording = false; CUR = null; } catch (er) {} } finally { CHSTG.live = lv; }
    requestAnimationFrame(step); }; requestAnimationFrame(step); });
function genChunk(cx, cz) { const lv = CHSTG.live; CHSTG.live = false; try { const g = genChunkG(cx, cz); let r; while (!(r = g.next()).done); return r.value; } finally { CHSTG.live = lv; } }

// connectivity: after a blast, every cell of a touched structure that cannot reach an anchored cell falls
// COLLAPSE (build 95, his: "you blow them up, they fall, but pieces are still floating in the air"): support was checked only inside the
// structure that was hit, so anything RESTING ON another structure (a crate on a crate, the outpost's glass tower on its roof) hung in the
// air when what held it went. Now the check floods every block TOUCHING the hit area, whatever structure it belongs to, from the hit
// structures' blocks and the neighbours of every block removed since the last check (REMOVED); what no longer reaches the ground falls.
const COLL = { cap: 260, full: (() => { try { return localStorage.getItem('santa.collfull') === '1'; } catch (e) { return false; } })() };
COLL.sideHold = (() => { try { return localStorage.getItem('santa.sidehold') === '1'; } catch (e) { return false; } })();   /* (1378) false = a neighbour's side wall no longer holds a building up; perf PERFORMANCE: BUILDINGS HELD BY NEIGHBOURS */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BUILDINGS HELD BY NEIGHBOURS: ' + (COLL.sideHold ? 'YES (old: a shared wall holds it up)' : 'NO (only what is under it)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COLL.sideHold = !COLL.sideHold; lb(); try { localStorage.setItem('santa.sidehold', COLL.sideHold ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), lbl = () => b.textContent = 'COLLAPSE DEBRIS ' + (COLL.full ? 'FULL' : 'CHUNKED'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COLL.full = !COLL.full; try { localStorage.setItem('santa.collfull', COLL.full ? '1' : '0'); } catch (er) {} lbl(); }); row.appendChild(b); }, 0);
function collapse(sids) {
  const seeds = [];
  for (const sid of sids) { const set = structs.get(sid); if (set) for (const K of set) { const c = cells.get(K); if (c) seeds.push(c); } }
  for (const [i, j, k] of REMOVED) for (const [a, b, d] of NB6) { const n = cells.get(key(i + a, j + b, k + d)); if (n) seeds.push(n); }
  REMOVED.length = 0;
  const region = new Set(), stack = [];
  for (const c of seeds) if (!region.has(c.K)) { region.add(c.K); stack.push(c); }
  while (stack.length && region.size < 30000) { const c = stack.pop();
    for (const [a, b, d] of NB6) { const K = key(c.i + a, c.j + b, c.k + d); if (region.has(K)) continue; const n = cells.get(K); if (n) { region.add(K); stack.push(n); } } }
  /* (1378, his: "shot out the whole BASE of a tower and the building stayed floating") support spreads from the GROUND / a static floor through every touching
     block -- but a FLOATING structure (ANCHSID: the block sky pads, shafts) used to anchor the same way, so a sky pad touching a tower held the whole tower up
     after its base was gone (measured: 1,636 blocks over a cut base, held by a pad at j 19-28). Now a floating structure holds only ITS OWN blocks. */
  const held = new Set(), self = [];
  for (const K of region) { const c = cells.get(K); if (!c.anchored) continue; if (c.j > 0 && ANCHSID.has(c.sid)) self.push(c); else { held.add(K); stack.push(c); } }
  /* ...and support passes BETWEEN structures only UPWARD (a building resting ON another stands; one merely touching a neighbour's wall does not -- measured: a
     45-high tower with its whole base shot out stayed up through two side walls it shared with the next buildings) */
  while (stack.length) { const c = stack.pop();
    for (const [a, b, d] of NB6) { const K = key(c.i + a, c.j + b, c.k + d); if (held.has(K) || !region.has(K)) continue; const n = cells.get(K); if (n.sid !== c.sid && b !== 1 && COLL.sideHold === false) continue; held.add(K); stack.push(n); } }
  for (const c of self) { if (held.has(c.K)) continue; held.add(c.K); stack.push(c); }
  while (stack.length) { const c = stack.pop();
    for (const [a, b, d] of NB6) { const K = key(c.i + a, c.j + b, c.k + d); if (held.has(K) || !region.has(K)) continue; const n = cells.get(K); if (n.sid !== c.sid) continue; held.add(K); stack.push(n); } }
  const drift = new Map(), loose = [];
  for (const K of region) { if (held.has(K)) continue; const c = cells.get(K); if (c) loose.push(c); }
  // (optimization pass) COLLAPSE CHUNKS: one debris piece per loose block let a felled tower spawn the whole 1400-piece ring in one frame (a 2745-block
  // building: 32 ms headless, 1400 pieces then simulated for 5-8 s). Over COLL.cap loose blocks they fall as CHUNKS -- the blocks binned into b x b x b
  // groups (b the smallest of 2..5 that fits the cap), one piece per group at its centre, b x the size, the group's first block's colour + family. The
  // mass still comes down; it's coarser. Perf panel: COLLAPSE DEBRIS CHUNKED / FULL (santa.collfull).
  let bs = 1; if (!COLL.full && loose.length > COLL.cap) { for (bs = 2; bs < 5; bs++) { const S = new Set(); for (const c of loose) S.add(key(Math.floor(c.i / bs), Math.floor(c.j / bs), Math.floor(c.k / bs))); if (S.size <= COLL.cap) break; } }
  const bins = new Map();
  for (const c of loose) { const bk = bs === 1 ? c.K : key(Math.floor(c.i / bs), Math.floor(c.j / bs), Math.floor(c.k / bs)); let B = bins.get(bk); if (!B) bins.set(bk, B = { c, n: 0, x: 0, y: 0, z: 0 }); B.n++; B.x += c.i; B.y += c.j; B.z += c.k; }
  for (const B of bins.values()) { const c = B.c;
    let dv = drift.get(c.sid); if (!dv) drift.set(c.sid, dv = new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)));   // a loose block falls as debris that keeps its structure's shared drift + a little spin
    _c.setHex(c.color); const sz = bs === 1 ? 1 : Math.max(1, Math.cbrt(B.n));
    spawnDebris((B.x / B.n + .5) * CELL, (B.y / B.n + .5) * CELL, (B.z / B.n + .5) * CELL, dv.x + rand(-.4, .4), rand(-.5, .5), dv.z + rand(-.4, .4), _c.getHex(), CELL * .98 * sz, rand(5, 8), .6, c.fam); }
  /* removeCell per block re-showed each block's covered neighbours -- mostly blocks about to go too: all leave first, then the survivors they uncover show */
  for (const c of loose) { hideCell(c); if (REMOVED.length < 4000) REMOVED.push([c.i, c.j, c.k]); cells.delete(c.K); structs.get(c.sid)?.delete(c.K); }
  for (const c of loose) for (const [a, b, d] of NB6) { const n = cells.get(key(c.i + a, c.j + b, c.k + d)); if (n) cellUncover(n); }
  REMOVED.length = 0;
  archLantern();
}

function markHit(sids) { for (const sid of sids) { SIDHIT.set(sid, clock); rebuildQ.delete(sid); } }
const rainMesh = new THREE.InstancedMesh(cellGeo, cellMat, 600);
rainMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(600 * 3), 3);
rainMesh.castShadow = true; rainMesh.frustumCulled = false; rainMesh.count = 0; rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(rainMesh);
// (build 456) THE SCAN-IN: each materialising brick wears a bright cyan shell (additive, a hair bigger than the cell) that fades as the brick
// grows up out of its slot -- the simulation drawing it in. One instanced mesh, drawn only while bricks are coming in.
const scanMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 1.08, CELL * 1.08, CELL * 1.08), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), 600);
scanMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(600 * 3), 3); scanMesh.frustumCulled = false; scanMesh.count = 0; scanMesh.visible = false; scanMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(scanMesh);
let rebAcc = 0;
function updateRebuild(dt) {
  if (window.JAX && !window.JAX.rain) window.JAX.rain = { rain, REB, scanMesh }; // debug handle
  clock += dt; for (const f in FAMDEB) FAMDEB[f].userData.rn = 0;
  // start / feed the queues
  for (const [sid, t] of SIDHIT) {
    if (clock - t < REB.delay) continue;
    let q = rebuildQ.get(sid);
    if (!q) {
      q = []; for (const o of ORIG.values()) if (o.sid === sid && !cells.has(o.K) && !inFlight.has(o.K)) q.push(o);
      q.sort((a, b) => a.j - b.j || Math.random() - .5);
      if (!q.length) { SIDHIT.delete(sid); continue; }
      rebuildQ.set(sid, q);
    }
  }
  rebAcc += dt * REB.rate;
  while (rebAcc >= 1 && rebuildQ.size && rain.length < 600) {
    rebAcc -= 1;
    for (const [sid, q] of rebuildQ) {
      const o = q.shift();
      if (!q.length) rebuildQ.delete(sid);
      if (o && !cells.has(o.K) && !inFlight.has(o.K)) { inFlight.add(o.K); rain.push({ c: o, t: 0, spin: rand(-1, 1) }); }
      break;
    }
  }
  if (!rebuildQ.size) rebAcc = 0;
  // fall + land
  let n = 0, landed = false, sn = 0;
  for (let r = rain.length - 1; r >= 0; r--) {
    const R = rain[r]; R.t += dt; const c = R.c;
    if (!ORIG.has(c.K)) { rain.splice(r, 1); inFlight.delete(c.K); continue; } // its chunk unloaded
    const x = (c.i + .5) * CELL, y = (c.j + .5) * CELL, z = (c.k + .5) * CELL;
    if (R.t >= REB.fall) {
      // never drop a brick into him: it hovers until he steps out of its slot
      const P = player;
      const inMe = x + CELL / 2 > P.pos.x - HALF && x - CELL / 2 < P.pos.x + HALF && z + CELL / 2 > P.pos.z - HALF && z - CELL / 2 < P.pos.z + HALF && y + CELL / 2 > P.pos.y && y - CELL / 2 < P.pos.y + HEIGHT;
      if (!inMe) {
        addCell(c.i, c.j, c.k, c.color, c.sid, c.fam); inFlight.delete(c.K); rain.splice(r, 1); landed = true;
        if (Math.random() < .25) puff(new THREE.Vector3(x, y - CELL * .4, z), new THREE.Vector3(rand(-1, 1), .3, rand(-1, 1)), .6, .2, .7, 0xcfc4b0, 0x9a907f, false, .4, 2);
        sfxBuildIn(x, y, z); /* (build 524) a soft muffled thock, throttled + distance-faded (06); was a metallic sfxTick on 12% */
        continue;
      }
      R.t = REB.fall;
    }
    // (build 456) MATERIALISE: it grows up out of its slot (height 0 -> 1, anchored at its foot), a little proud of it, settling the last REB.height m
    const f = Math.min(1, R.t / REB.fall), gy = Math.max(.04, Math.min(1, f * 1.6)), yy = y + REB.height * (1 - f) * (1 - f) - (1 - gy) * CELL * .5;
    _q.identity();
    if (sn < 600) { const g = (1 - f) * (1 - f) * 1.4; _m.compose(_v.set(x, y + REB.height * (1 - f) * (1 - f), z), _q, _s.set(1, 1, 1)); scanMesh.setMatrixAt(sn, _m); scanMesh.setColorAt(sn, _c.setRGB(.25 * g, .95 * g, 1.1 * g)); sn++; }
    const F = famDeb(c.fam); if (F) { const k = F.userData.rn, kk = F.userData.k === 1 ? CELL * .985 : 1; if (k < 200) { _m.compose(_v.set(x, yy, z), _q, _s.set(kk, kk * gy, kk)); F.setMatrixAt(k, _m); F.userData.rn++; } continue; }
    _m.compose(_v.set(x, yy, z), _q, _s.set(1, gy, 1)); rainMesh.setMatrixAt(n, _m);
    _c.setHex(c.color); rainMesh.setColorAt(n, _c); n++;
  }
  scanMesh.count = sn; scanMesh.visible = sn > 0; if (sn) { upN(scanMesh.instanceMatrix, sn); upN(scanMesh.instanceColor, sn); }
  rainMesh.count = n; upN(rainMesh.instanceMatrix, n); upN(rainMesh.instanceColor, n);
  if (landed) { cellsDirty(); }
}

