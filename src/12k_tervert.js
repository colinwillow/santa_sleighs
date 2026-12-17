// ================================================================ VERTICAL TERRITORY (2077, Colin: "the level is like 50% of the game ... right now it's all just the
// same area, not a lot of ups and downs, you can't take over anything that's in the air"). docs/TERRITORY_WORLD.md "Vertical territory".
//   THE DECKS: raised and floating paint regions over the plus -- block tops (a plaza, roofs, terraces, a tower), slabs (a bridge, an overpass) and FLOATING
//   platforms (one big contested CROWN over the centre, a sky deck over each arm, the east arm's islands). Each deck is its own 4 m tile grid, packed as extra
//   rows of TER.own under the ground's N rows (one blank row between decks), so one index q, one texture and the same paint / enclosure / flash code serve
//   every level (12h terTileAt3 picks the deck a body's feet are on; terEnclose runs per region: a deck's rim is its edge). Tiles under a block (or a
//   stair) are OFF the board (TER.off), so a footprint never holds a pocket.
//   THE WAYS UP (sized from the move table: a single jump ~2.4 m, a double ~4.8, a full-speed wall-run ~9.7, the jetpack ~35): STAIRS of 0.5 m risers
//   (the step-up both she and the bots walk), 2 m terrace ledges (one jump), the block faces (wall-run), aimed JUMP PADS (ground -> roof / deck, deck ->
//   sky deck, spire -> crown through its hole), and a JETPACK pickup in each arm + on the plaza.
//   BOTS: 12h terGoal asks terVertRoute for the next waypoint -- a BFS over the levels (up = a stair / a ledge hop / a jet climb, down = walk off the edge);
//   a jet climb (medium and up, sk.jet) is started from its launch point (12 botSteer's br.climb). Easy bots skip decks with no walkable way up.
//   THE MAP: 12h terBarMap + the HUD worker's world-space minimap draw the decks over the ground tiles, higher = brighter rim (terVertMap).
//   Perf MISC: VERTICAL MAP ON / OFF (santa.tervert, next load). Debug: JAX.tv (TVX, decks, route(bot), stat()).
var TVX = { on: (() => { try { return localStorage.getItem('santa.tervert') !== '0'; } catch (e) { return true; } })(), built: false, ups: [], meshes: [], pads: [], deckMesh: null, stat: null };
// THE LAYOUT, metres from the plus's centre (+z = south = MAGENTA's arm, -z = GOLD, -x = LIME, +x = VIOLET); every deck rect is on the 4 m tile grid.
//   block: solid from base (0 = the street) to y, its top the deck; slab: a 0.8 m plate whose top is y; hole: a rect of tiles cut out (no plate there).
const TVL = {
  decks: [
    { id: 'plaza', n: 'SPIRE PLAZA', r: [-16, -16, 16, 16], y: 2, kind: 'block', col: 0x6a6688 },
    { id: 'spire', n: 'THE SPIRE', r: [-8, -8, 8, 8], y: 8, base: 2, kind: 'block', col: 0x77689e },
    { id: 'crown', n: 'THE CROWN', r: [-12, -12, 12, 12], y: 16, kind: 'slab', hole: [-4, -4, 4, 4], col: 0x9c7cff, glow: 1 },
    { id: 'roofW', n: 'WEST ROOF', r: [-40, 60, -24, 76], y: 7, kind: 'block', col: 0x86687c },
    { id: 'roofE', n: 'EAST ROOF', r: [24, 60, 40, 76], y: 7, kind: 'block', col: 0x86687c },
    { id: 'bridge', n: 'THE BRIDGE', r: [-24, 64, 24, 72], y: 7, kind: 'slab', col: 0x9a7a8e },
    { id: 'skyS', n: 'SOUTH SKY DECK', r: [-12, 76, 12, 88], y: 14, kind: 'slab', col: 0xff7ac8, glow: 1 },
    { id: 'over', n: 'THE OVERPASS', r: [12, -88, 20, -52], y: 5, kind: 'slab', col: 0x8c8266, legs: [[16, -80], [16, -60]] },
    { id: 'towerN', n: 'GOLD TOWER', r: [-36, -80, -24, -68], y: 10, kind: 'block', col: 0x8c8266 },
    { id: 'skyN', n: 'NORTH SKY DECK', r: [-8, -76, 8, -64], y: 15, kind: 'slab', col: 0xffd76a, glow: 1 },
    { id: 'terr1', n: 'TERRACE 1', r: [-80, 16, -56, 40], y: 2, kind: 'block', col: 0x6c8868 },
    { id: 'terr2', n: 'TERRACE 2', r: [-80, 24, -64, 40], y: 4, base: 2, kind: 'block', col: 0x6c8868 },
    { id: 'terr3', n: 'TERRACE 3', r: [-80, 32, -72, 40], y: 6, base: 4, kind: 'block', col: 0x6c8868 },
    { id: 'skyW', n: 'WEST SKY DECK', r: [-88, -12, -64, 12], y: 12, kind: 'slab', col: 0x8dff7a, glow: 1 },
    { id: 'isle1', n: 'ISLE 1', r: [60, -36, 72, -24], y: 4, kind: 'slab', col: 0xa58cff, glow: 1 },
    { id: 'isle2', n: 'ISLE 2', r: [76, -20, 88, -8], y: 8, kind: 'slab', col: 0xa58cff, glow: 1 },
    { id: 'isle3', n: 'ISLE 3', r: [60, 0, 76, 16], y: 12, kind: 'slab', col: 0xa58cff, glow: 1 } ],
  // STAIRS: footprint [x0, z0, x1, z1], the way it RISES (+x / -x / +z / -z), from y0 to y1 in 0.5 m risers on 1 m treads (its length along `up` = 2 x the rise)
  stairs: [
    { r: [-2, -20, 2, -16], up: '+z', y0: 0, y1: 2, to: 'plaza' }, { r: [-2, 16, 2, 20], up: '-z', y0: 0, y1: 2, to: 'plaza' },
    { r: [16, -2, 20, 2], up: '-x', y0: 0, y1: 2, to: 'plaza' }, { r: [-20, -2, -16, 2], up: '+x', y0: 0, y1: 2, to: 'plaza' },
    { r: [-12, 2, -8, 14], up: '-z', y0: 2, y1: 8, to: 'spire', from: 'plaza', land: [-12, -2, -8, 2], pts: [[-10, 2, 15.6], [-10, 8, 0], [-5, 8, 0]] },
    { r: [-36, 76, -32, 90], up: '-z', y0: 0, y1: 7, to: 'roofW' }, { r: [32, 76, 36, 90], up: '-z', y0: 0, y1: 7, to: 'roofE' },
    { r: [12, -98, 16, -88], up: '+z', y0: 0, y1: 5, to: 'over' }, { r: [12, -52, 16, -42], up: '-z', y0: 0, y1: 5, to: 'over' },
    { r: [-56, 24, -52, 28], up: '-x', y0: 0, y1: 2, to: 'terr1' } ],
  // bot-only LEDGE HOPS (2 m: one jump) + DOWN steps between stacked blocks + the walk across from a roof onto the bridge
  hops: [ { a: 'terr1', b: 'terr2', pts: [[-60, 2, 32], [-67, 4, 32]] }, { a: 'terr2', b: 'terr3', pts: [[-69, 4, 36], [-75, 6, 36]] },
    { a: 'terr3', b: 'terr2', pts: [[-69, 4, 36]] }, { a: 'terr2', b: 'terr1', pts: [[-61, 2, 28]] }, { a: 'spire', b: 'plaza', pts: [[12.5, 2, -4]] },
    { a: 'roofW', b: 'bridge', pts: [[-26, 7, 68], [-20, 7, 68]] }, { a: 'roofE', b: 'bridge', pts: [[26, 7, 68], [20, 7, 68]] },
    { a: 'bridge', b: 'roofW', pts: [[-22, 7, 68], [-28, 7, 68]] }, { a: 'bridge', b: 'roofE', pts: [[22, 7, 68], [28, 7, 68]] } ],
  // JET CLIMBS (bots with the jetpack skill): from a launch point (outside the deck's plate) up to a point on it
  jets: [ { a: 0, b: 'skyS', at: [0, 0, 91], to: [0, 14, 83] }, { a: 'bridge', b: 'skyS', at: [0, 7, 70], to: [0, 14, 79] }, { a: 0, b: 'bridge', at: [0, 0, 75], to: [0, 7, 68] },
    { a: 'plaza', b: 'crown', at: [14.5, 2, 0], to: [9, 16, 0] }, { a: 0, b: 'towerN', at: [-30, 0, -64.5], to: [-30, 10, -72] },
    { a: 'over', b: 'skyN', at: [13, 5, -70], to: [4, 15, -70] }, { a: 0, b: 'skyN', at: [-4, 0, -61], to: [-4, 15, -69] }, { a: 0, b: 'skyW', at: [-76, 0, 14.6], to: [-76, 12, 7] },
    { a: 0, b: 'isle1', at: [66, 0, -21], to: [66, 4, -29] }, { a: 0, b: 'isle2', at: [82, 0, -5], to: [82, 8, -13] }, { a: 0, b: 'isle3', at: [68, 0, 19.5], to: [68, 12, 10] } ],
  // JUMP PADS (hers): the pad's base point -> the landing point (01 hubPad's aimed throw: up to 1.4 m over it, then across)
  //   (a pad ~2-3 m outside the plate, its landing ~3 m inside: the across-push is ~5-6 m, so she lands at ~17 m/s and her grip stops her well before the far rim)
  pads: [ [[0, 0, 75.5], [0, 7, 70]], [[0, 7, 71], [0, 14, 77.5]], [[0, 8, 0], [0, 16, 5.5]], [[-30, 0, -64.5], [-30, 10, -70]], [[12.6, 5, -70], [6, 15, -70]],
    [[-76, 0, 14.6], [-76, 12, 9.5]], [[66, 0, -21], [66, 4, -26.5]], [[82, 0, -5], [82, 8, -10.5]], [[68, 0, 19.5], [68, 12, 14]], [[-30, 0, 57], [-30, 7, 62.5]], [[30, 0, 57], [30, 7, 62.5]] ],
  jetpacks: [[13.5, -13.5], [8, 58], [-16, -56], [-64, -24], [80, 30]] };
const tvX = x => terCX() + x, tvZ = z => terCZ() + z;
const tvIn = (x, z, r) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
// ---- the layout -> TER.decks, TER.NR, TER.off (12h terBoardBuild calls this first)
function terVertLayout() { const N = TER.N, s = TER.tile; TER.decks = []; TER.dRow = []; if (!TVX.on) { TER.NR = N; TER.off = new Uint8Array(N * N); return; }
  let row = N + 1; TVL.decks.forEach((L, k) => { const nx = Math.round((L.r[2] - L.r[0]) / s), nz = Math.round((L.r[3] - L.r[1]) / s);
    const D = { k, id: L.id, n: L.n, nx, nz, row, y: L.y, base: L.base || 0, kind: L.kind, x0: tvX(L.r[0]), z0: tvZ(L.r[1]), x1: tvX(L.r[2]), z1: tvZ(L.r[3]), L };
    TER.decks.push(D); for (let j = 0; j < nz; j++) TER.dRow[row + j] = D; row += nz + 1; });
  TER.NR = row; const off = TER.off = new Uint8Array(N * row);
  // OFF: a tile whose centre is inside a footprint standing on its level (a block on the street / on a deck, a stair, a stair's landing); a deck's hole
  const foot = (r, y0) => { if (y0 === 0) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (tvIn(terTileX(i) - terCX(), terTileZ(j) - terCZ(), r)) off[j * N + i] = 1; return; }
    for (const D of TER.decks) { if (Math.abs(D.y - y0) > .01) continue; for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) { const x = D.x0 + (i + .5) * s - terCX(), z = D.z0 + (j + .5) * s - terCZ(); if (tvIn(x, z, r)) off[(D.row + j) * N + i] = 1; } } };
  for (const L of TVL.decks) if (L.kind === 'block') foot(L.r, L.base || 0);
  for (const S of TVL.stairs) { foot(S.r, S.y0); if (S.land) foot(S.land, S.y0); }
  for (const D of TER.decks) if (D.L.hole) for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) { const x = D.x0 + (i + .5) * s - terCX(), z = D.z0 + (j + .5) * s - terCZ(); if (tvIn(x, z, D.L.hole)) off[(D.row + j) * N + i] = 1; }
  // the route graph: region ids (0 = the street, k + 1 = deck k)
  const rg = id => id === 0 ? 0 : (TER.decks.find(D => D.id === id) || { k: -2 }).k + 1, P = p => [tvX(p[0]), p[1], tvZ(p[2])];
  TVX.ups = [];
  for (const S of TVL.stairs) { const a = S.from ? rg(S.from) : 0, b = rg(S.to), [x0, z0, x1, z1] = S.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const bot = S.up === '+z' ? [cx, S.y0, z0 - 1.6] : S.up === '-z' ? [cx, S.y0, z1 + 1.6] : S.up === '+x' ? [x0 - 1.6, S.y0, cz] : [x1 + 1.6, S.y0, cz];
    const top = S.up === '+z' ? [cx, S.y1, z1 + 2] : S.up === '-z' ? [cx, S.y1, z0 - 2] : S.up === '+x' ? [x1 + 2, S.y1, cz] : [x0 - 2, S.y1, cz];
    const pts = (S.pts || [bot, top]).map(P); TVX.ups.push({ a, b, pts, kind: 'stair' }); TVX.ups.push({ a: b, b: a, pts: pts.slice().reverse().slice(1), kind: 'stair' }); }
  for (const H of TVL.hops) TVX.ups.push({ a: rg(H.a), b: rg(H.b), pts: H.pts.map(P), kind: 'hop' });
  for (const J of TVL.jets) TVX.ups.push({ a: rg(J.a), b: rg(J.b), pts: [P(J.at), P(J.to)], kind: 'jet', jet: 1 }); }
// ---- build: the blocks / slabs / stairs (STATIC: she, the bots, bullets and LOS all see them), the deck board, the pads, the jetpacks
function terVertBuild() { if (!TVX.on || TVX.built || !TER.decks.length) return; TVX.built = true; const t0 = performance.now(), nS0 = STATIC.length;
  const box = (x0, y0, z0, x1, y1, z1, col, glow) => { addStatic(tvX((x0 + x1) / 2), (y0 + y1) / 2, tvZ((z0 + z1) / 2), x1 - x0, y1 - y0, z1 - z0, col); const b = STATIC[STATIC.length - 1]; b.surf = 'metal'; b.tv = 1;
    if (b.m) { b.m.userData.tv = 1; TVX.meshes.push(b.m); if (glow) { b.m.material.emissive = new THREE.Color(col); b.m.material.emissiveIntensity = .22; } } return b; };
  for (const L of TVL.decks) { const [x0, z0, x1, z1] = L.r;
    if (L.kind === 'block') box(x0, L.base || 0, z0, x1, L.y, z1, L.col);
    else { const y0 = L.y - .8, H = L.hole; if (!H) box(x0, y0, z0, x1, L.y, z1, L.col, L.glow);
      else { box(x0, y0, z0, x1, L.y, H[1], L.col, L.glow); box(x0, y0, H[3], x1, L.y, z1, L.col, L.glow); box(x0, y0, H[1], H[0], L.y, H[3], L.col, L.glow); box(H[2], y0, H[1], x1, L.y, H[3], L.col, L.glow); } }
    for (const [lx, lz] of L.legs || []) box(lx - .8, 0, lz - .8, lx + .8, L.y - .8, lz + .8, L.col); }
  // STAIRS: invisible steps (the step-up walks them) + one merged visible mesh of the treads
  const sg = []; for (const S of TVL.stairs) { const [x0, z0, x1, z1] = S.r, n = Math.round((S.y1 - S.y0) / .5);
    for (let k = 0; k < n; k++) { const top = S.y0 + (k + 1) * .5; let a0, a1, b0, b1;
      if (S.up === '+z') { a0 = x0; a1 = x1; b0 = z0 + k; b1 = z0 + k + 1; } else if (S.up === '-z') { a0 = x0; a1 = x1; b0 = z1 - k - 1; b1 = z1 - k; }
      else if (S.up === '+x') { a0 = x0 + k; a1 = x0 + k + 1; b0 = z0; b1 = z1; } else { a0 = x1 - k - 1; a1 = x1 - k; b0 = z0; b1 = z1; }
      const b = { min: new THREE.Vector3(tvX(a0), S.y0, tvZ(b0)), max: new THREE.Vector3(tvX(a1), top, tvZ(b1)), m: null, surf: 'metal', tv: 1 }; STATIC.push(b);
      const g = new THREE.BoxGeometry(a1 - a0, top - S.y0, b1 - b0); g.translate(tvX((a0 + a1) / 2), (S.y0 + top) / 2, tvZ((b0 + b1) / 2)); sg.push(g.toNonIndexed()); g.dispose(); }
    if (S.land) { const [l0, m0, l1, m1] = S.land; box(l0, S.y0, m0, l1, S.y1, m1, 0x77689e); } }
  if (sg.length) { const m = new THREE.Mesh(mergeGeometries(sg), new THREE.MeshStandardMaterial({ color: 0x9a96b4, roughness: .7, metalness: .2 })); sg.forEach(g => g.dispose()); m.castShadow = m.receiveShadow = true; m.name = 'tv_stairs'; scene.add(m); TVX.meshes.push(m); }
  tvDeckMesh();
  // JUMP PADS: the kit's pad + an aimed SL.pads entry (not 01 hubPad: a pad off the street there waits for voxel cells under it)
  for (const [a, b] of TVL.pads) { const x = tvX(a[0]), y = a[1], z = tvZ(a[2]), g = kitBuild('pad'); g.position.set(x, y, z); g.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); scene.add(g);
    SL.pads.push({ x0: x - .5, x1: x + .5, z0: z - .5, z1: z + .5, top: y + .22, to: [tvX(b[0]), b[1], tvZ(b[2])] }); STATIC.push({ min: new THREE.Vector3(x - .5, y, z - .5), max: new THREE.Vector3(x + .5, y + .22, z + .5), m: null, surf: 'metal', tv: 1 });
    (SL.hubPads || (SL.hubPads = [])).push(g); TVX.pads.push(g); }
  for (const [x, z] of TVL.jetpacks) try { addJetPickup(tvX(x), tvZ(z)); } catch (e) {}
  let tris = 0; for (const m of TVX.meshes.concat(TVX.deckMesh ? [TVX.deckMesh] : [])) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; }
  TVX.stat = { decks: TER.decks.length, tiles: TER.onB ? TER.onB.reduce((a, v, q) => a + (q >= TER.N * TER.N ? v : 0), 0) : 0, statics: STATIC.length - nS0, meshes: TVX.meshes.length + 1, pads: TVX.pads.length, tris: Math.round(tris), ms: +(performance.now() - t0).toFixed(1) };
  try { if (typeof ldlog === 'function') ldlog('TER VERT ' + JSON.stringify(TVX.stat)); } catch (e) {} }
// ---- THE DECK BOARD: one mesh (a quad per on-tile, at its deck's top), one shader -- the ground board's look + a white RIM on every deck edge
function tvDeckMesh() { const N = TER.N, NR = TER.NR, s = TER.tile, pos = [], at = [];
  for (const D of TER.decks) for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) { if (!TER.onB[(D.row + j) * N + i]) continue; const x0 = D.x0 + i * s, z0 = D.z0 + j * s, y = D.y + .03, r = D.row + j;
    const c = [[x0, z0, i, r], [x0 + s, z0, i + 1, r], [x0 + s, z0 + s, i + 1, r + 1], [x0, z0 + s, i, r + 1]];
    for (const q of [0, 2, 1, 0, 3, 2]) { pos.push(c[q][0], y, c[q][1]); at.push(c[q][2], c[q][3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 2));
  const B = new Uint8Array(N * NR * 4); for (let q = 0; q < N * NR; q++) B[q * 4] = TER.onB[q] ? 255 : 0;
  const bt = TER.onTex = new THREE.DataTexture(B, N, NR, THREE.RGBAFormat, THREE.UnsignedByteType); bt.magFilter = bt.minFilter = THREE.NearestFilter; bt.generateMipmaps = false; bt.flipY = false; bt.needsUpdate = true;
  const U = TER.board.material.uniforms, NS = `vec2(${N}., ${NR}.)`;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uT: U.uT, uC: U.uC, uTime: U.uTime, uGrid: U.uGrid, uB: { value: bt } },
    vertexShader: `attribute vec2 aT; varying vec2 vT; varying float vD; void main() { vT = aT; vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uT, uB; uniform vec3 uC[4]; uniform float uTime, uGrid; varying vec2 vT; varying float vD;
      float onb(vec2 id) { if (id.x < 0. || id.y < 0. || id.x > ${N - 1}. || id.y > ${NR - 1}.) return 0.; return texture2D(uB, (id + .5) / ${NS}).r; }
      float own(vec2 id) { if (onb(id) < .5) return -1.; return floor(texture2D(uT, (id + .5) / ${NS}).r * 255. + .5); }
      vec3 tcol(float o) { return o < 1.5 ? uC[0] : o < 2.5 ? uC[1] : o < 3.5 ? uC[2] : uC[3]; }
      void main() { vec2 id = floor(vT), f = fract(vT) * ${s}.; float o = own(id); if (o < 0.) discard;
        float fade = 1. - smoothstep(80., 190., vD); if (fade <= 0.) discard;
        vec2 e2 = min(f, ${s}. - f); float e = min(e2.x, e2.y), aa = max(fwidth(e), .02), line = (1. - smoothstep(.03, .03 + aa * 1.5, e)) * uGrid;
        float L = onb(id + vec2(-1., 0.)) < .5 ? f.x : 99., R = onb(id + vec2(1., 0.)) < .5 ? ${s}. - f.x : 99., U = onb(id + vec2(0., -1.)) < .5 ? f.y : 99., Dn = onb(id + vec2(0., 1.)) < .5 ? ${s}. - f.y : 99.;
        float rd = min(min(L, R), min(U, Dn)), rim = 1. - smoothstep(.1, .1 + aa * 2. + .25, rd);
        vec3 col = vec3(.8, .82, 1.); float a = .1 + line * .2;
        if (o > .5) { vec3 tc = tcol(o); float L2 = own(id + vec2(-1., 0.)) != o ? f.x : 99., R2 = own(id + vec2(1., 0.)) != o ? ${s}. - f.x : 99., U2 = own(id + vec2(0., -1.)) != o ? f.y : 99., D2 = own(id + vec2(0., 1.)) != o ? ${s}. - f.y : 99.;
          float ed = min(min(L2, R2), min(U2, D2)), edge = 1. - smoothstep(.12, .12 + aa * 2. + .35, ed), pulse = .85 + .15 * sin(uTime * 2.2 + (id.x + id.y) * .35);
          col = tc * (1.15 + 1.4 * edge); a = max(a, .3 * pulse + .6 * edge); }
        col = mix(col, vec3(1.), rim * .55); a = max(a, rim * .75);   /* the deck's own RIM: you see where the platform ends */
        float fl = texture2D(uT, (id + .5) / ${NS}).a; if (fl > .004) { col = mix(col, (o > .5 ? tcol(o) : vec3(1.)) * 2.4 + vec3(.6) * fl, fl); a = max(a, fl * .95); }
        gl_FragColor = vec4(col, a * fade); }` });
  const m = TVX.deckMesh = new THREE.Mesh(g, mat); m.renderOrder = 2; m.frustumCulled = false; m.name = 'ter_decks'; m.userData.noLook = true; scene.add(m); }
// ---- BOTS: the route to another level (12h terGoTo asks this; null = go straight there)
function tvRegAt(p) { const D = terDeckAt(p.x, p.y, p.z); return D ? D.k + 1 : p.y < 3 ? 0 : -1; }
function tvPath(a, b, jet) { if (a === b) return []; const prev = new Map([[a, null]]), Q = [a];
  while (Q.length) { const r = Q.shift(), next = [];
    for (const e of TVX.ups) if (e.a === r && (jet || !e.jet)) next.push([e.b, e]); if (r !== 0) next.push([0, null]);   /* down to the street: walk off the edge */
    for (const [s, e] of next) { if (prev.has(s)) continue; prev.set(s, [r, e]); if (s === b) { const L = []; let c = s; while (prev.get(c)) { const [pr, pe] = prev.get(c); L.unshift(pe); c = pr; } return L; } Q.push(s); } }
  return null; }
function tvCanJet() { try { return !!botSk().jet; } catch (e) { return false; } }
function terVertCan(B, j) { const tgt = terRegion(j); if (tgt < 0) return false; let cur = tvRegAt(B.pos); if (cur < 0) cur = B.tvR || 0; return !!tvPath(cur, tgt, tvCanJet()); }
function terVertRoute(B, j) { if (!TVX.built) return null; const tgt = terRegion(j); let cur = tvRegAt(B.pos); if (cur < 0) cur = B.tvR != null ? B.tvR : 0; else B.tvR = cur;
  if (cur === tgt) { B.tvW = null; return null; }
  let W = B.tvW; if (W && (W.tgt !== tgt || (cur !== W.e.a && cur !== W.e.b) || BOT.t - W.t0 > 25)) W = B.tvW = null;   /* fell off / a new target / gave up */
  if (W && cur === W.e.b) { B.tvW = null; W = null; }   /* this edge done: the next one (or straight there) */
  if (!W) { const path = tvPath(cur, tgt, tvCanJet()); if (!path || !path.length) return null; const e = path[0];
    if (!e) { const n = path.find(x => x); return n ? n.pts[0] : null; }   /* down first: head for the next edge's foot (walks off this deck) */
    W = B.tvW = { e, k: 0, tgt, t0: BOT.t }; }
  const e = W.e; let p = e.pts[W.k];
  if (Math.hypot(p[0] - B.pos.x, p[2] - B.pos.z) < 1.7 && Math.abs(p[1] - B.pos.y) < 2.6) { W.k++;
    if (e.jet && W.k === 1) { const br = B.brain; if (B.fuel > 1.6 && B.grounded) { br.climb = { top: e.pts[1][1] + 1.6, t: 4.2 }; B.I.jump = true; } else { W.k = 0; return p; } }   /* the climb: 12 botSteer holds the jet to the top */
    if (W.k >= e.pts.length) { B.tvW = null; return null; } p = e.pts[W.k]; }
  return p; }
// ---- THE MAP: the decks over the ground (12h terBarMap: px / pz map world metres to the canvas, sc = its pixels per metre; the HUD worker's map: world space)
function terVertMap(g, px, pz, sc) { if (!TVX.built || !TER.own) return; const N = TER.N, s = TER.tile, L = TER.decks.slice().sort((a, b) => a.y - b.y);
  for (const D of L) { const hk = Math.min(1, D.y / 16);
    g.globalAlpha = 1; g.fillStyle = 'rgba(10,8,24,.55)'; g.fillRect(px(D.x0) - sc * .6, pz(D.z0) - sc * .6, (D.x1 - D.x0) * sc + sc * 1.2, (D.z1 - D.z0) * sc + sc * 1.2);   /* a shadow: it reads as ABOVE */
    for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) { const q = (D.row + j) * N + i; if (!TER.onB[q]) continue; const o = TER.own[q * 4] - 1;
      g.fillStyle = o >= 0 ? terHex(o) : 'rgba(190,190,225,1)'; g.globalAlpha = o >= 0 ? .95 : .3; g.fillRect(px(D.x0 + i * s) + sc * .3, pz(D.z0 + j * s) + sc * .3, s * sc - sc * .6, s * sc - sc * .6); }
    g.globalAlpha = .5 + .5 * hk; g.strokeStyle = '#fff'; g.lineWidth = Math.max(.6, sc * (.4 + .5 * hk)); g.strokeRect(px(D.x0), pz(D.z0), (D.x1 - D.x0) * sc, (D.z1 - D.z0) * sc); }
  g.globalAlpha = 1;
  const me = terDeckAt(player.pos.x, player.pos.y, player.pos.z); if (me) { g.strokeStyle = '#7ff9ff'; g.lineWidth = Math.max(1, sc * 1.1); g.strokeRect(px(me.x0), pz(me.z0), (me.x1 - me.x0) * sc, (me.z1 - me.z0) * sc); } }
if (typeof secMapFill === 'function') secMapFill = (f => function (g) { const r = f.apply(this, arguments); try { if (typeof HLAY !== 'undefined' && HLAY.on && TER.on && TER.st === 'play' && TER.own) terVertMap(g, x => x, z => z, 1); } catch (e) {} return r; })(secMapFill);
setTimeout(() => { if (window.JAX) window.JAX.tv = { TVX, TVL, decks: () => TER.decks.map(D => [D.id, D.y, D.nx + 'x' + D.nz]), stat: () => TVX.stat, route: B => B && B.tvW ? { a: B.tvW.e.a, b: B.tvW.e.b, k: B.tvW.k, kind: B.tvW.e.kind } : null, regAt: tvRegAt, path: tvPath, routeTo: (B, j) => terVertRoute(B, j) };
  if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'VERTICAL MAP (territory: decks, bridges, sky decks): ' + (TVX.on ? 'ON' : 'OFF') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TVX.on = !TVX.on; try { localStorage.setItem('santa.tervert', TVX.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
