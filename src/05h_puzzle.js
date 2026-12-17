// ---------------------------------------------------------------- THE PUZZLE KIT (PUZZLES.md 1, 4, 5; sandbox ?sb=puzzles -- the cube zone, faces bare)
// His ask: "Zelda-style puzzles, push this over here, drop this down there, the Mario games' simple puzzles... a cubic world seems like a lot of
// opportunity." A PUZZLE IS A TABLE ROW (PZDEF): its pieces + what drives what. The pieces, one shape = one meaning:
//   BOX     an amber banded crate on the 1 m VOXEL lattice (the centipede's: 2 x 2 x 2 cells, world-aligned). Walk into it and keep walking: a shove,
//           it slides ONE voxel. Over nothing it FALLS along its own face's down; pushed off a CUBE EDGE it ROLLS ROUND the edge onto the next face
//           (the centipede's convex-corner rule: p + d - u, up = d) and lands there with weight -- a thud, dust, a squash. Shoot it 3x: back home.
//   PLATE   a square pad on any face: pressed by her or a box, it sinks and lights.
//   SWITCH  the cube switch's silhouette (a ring round a core on a post): shoot it or hit it -- red -> cyan. latch / toggle.
//   CAGE    bars round a reward (or a GATE: a row of bars across a way): driven by an input, the bars sink into the floor while it is on.
//   WIRE    the hive conduit look (a sheath with neon lips, a collar at each bend): dim while its input is off, cyan + travelling pulses when on.
//   TIMER   holds its input on for s seconds after it drops (a ring of lamps drains round it).
//   BEACON  each puzzle's lamp post at its start: dark until it is solved, then a light + a beam you can see from the other faces.
// SOLVED (the row's win()): the beacon lights, a jingle, a short camera CUT-AWAY to what opened (Mario style) -- no text.
// Debug: JAX.puzzle.reset(n), .solve(n), .info(), .go(n) (put her at its start).
const PZ = { sb: /[?&]sb=puzzles\b/.test(location.search), built: false, live: [], cut: null, entered: false, g: 28 * .6, push: .07, slide: .18, tumble: .45, boxHits: 2, /* (his: Metroid, not Zelda -- fast + shot-first) a pistol shove = 2 hits, a heavy shot / blast = 1 */
  KEYC: { explosive: 0xff8a1a, pierce: 0xb48cff, power: 0xff3048 } }; /* ONE COLOUR = ONE KEY: the loot session's power-up colours (05g PWD) */
if (PZ.sb) { CEN.count = 0; CZ.flyers = 0; } /* the sandbox is calm: no wandering centipedes / flyers (puzzle 2 brings its own) */
const _pzCol = new THREE.Color(), _pzA = new THREE.Vector3(), _pzB = new THREE.Vector3(), _pzC = new THREE.Vector3(), _pzD = new THREE.Vector3(), _pzQ = new THREE.Quaternion(), _pzQ2 = new THREE.Quaternion();
const PZAX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a));
// ---- face coords: (x, z) metres across face f from its centre, y metres up off it (CZFR: x = tx, up = n, z = tz)
function pzW(f, x, z, y = 0, out = new THREE.Vector3()) { return czWorld(CZFR[f], x, y, z, out); }
function pzVox(f, i, k, j = 0) { return pzW(f, i + .5, k + .5, j + .5).floor(); }         // the voxel [i, k] on face f, j up
const pzC = (v, out = new THREE.Vector3()) => out.set(v.x + .5, v.y + .5, v.z + .5);       // a voxel's centre
const pzFrame = (u, out = new THREE.Quaternion()) => gravFrame(u, out);                    // a frame whose Y is u (exact for an axis)
// ---- the materials (made once; one look per meaning, readable day / dream / night: the lights are unlit HDR colours)
const PZM = {
  box: new THREE.MeshStandardMaterial({ color: 0x9a7444, roughness: .55, metalness: .35, emissive: 0x2a1404 }),
  boxBand: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.35, .22), toneMapped: false }),
  metal: new THREE.MeshStandardMaterial({ color: 0x4c4858, roughness: .4, metalness: .75 }),
  off: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .2, .16), toneMapped: false }),
  on: new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, 2.6, 2.2), toneMapped: false }),
  wireOff: new THREE.MeshBasicMaterial({ color: new THREE.Color(.16, .42, .4), toneMapped: false }),
  bar: new THREE.MeshStandardMaterial({ color: 0x8c8aa0, roughness: .3, metalness: .9, emissive: 0x101018 }),
  gold: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, .5), toneMapped: false }),
  glass: new THREE.MeshStandardMaterial({ color: 0x203048, roughness: .1, metalness: .6, transparent: true, opacity: .32, depthWrite: false, emissive: 0x081a28 }),
  roof: new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.1, 1.3), transparent: true, opacity: .12, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
  edge: new THREE.LineBasicMaterial({ color: new THREE.Color(.5, 2.2, 2.4), toneMapped: false }),
  hazard: new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, .03, .18), toneMapped: false }),
  hazLine: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .2, .9), toneMapped: false }),
  vault: new THREE.MeshStandardMaterial({ color: 0x3e3a4a, roughness: .5, metalness: .7 }),
  crack: new THREE.MeshStandardMaterial({ color: 0x8a8494, roughness: .85, metalness: .1, map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#77727e'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; g.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 20, 4 + Math.random() * 20); }
    g.strokeStyle = 'rgba(20,16,24,.85)'; g.lineWidth = 2.2; for (let c = 0; c < 5; c++) { let x = 128 + (Math.random() - .5) * 60, y = 128 + (Math.random() - .5) * 60; g.beginPath(); g.moveTo(x, y);
      const a0 = Math.random() * 6.28; for (let k = 0; k < 7; k++) { const a = a0 + (Math.random() - .5) * 1.2; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })() }),
  beam: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.6, 1.4), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
};
const PZG = {
  box: new THREE.BoxGeometry(.94, .94, .94),
  band: mergeGeometries([0, 1, 2].flatMap(ax => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => { const g = new THREE.BoxGeometry(ax === 0 ? 1.02 : .11, ax === 1 ? 1.02 : .11, ax === 2 ? 1.02 : .11);
    const o = [a * .47, b * .47]; g.translate(ax === 0 ? 0 : o[0], ax === 1 ? 0 : ax === 0 ? o[0] : o[1], ax === 2 ? 0 : o[1]); g.deleteAttribute('uv'); return g; }))), /* the 12 edges: the same from every side */
  padBase: new THREE.BoxGeometry(.98, .1, .98).translate(0, .05, 0), pad: new THREE.BoxGeometry(.74, .08, .74).translate(0, .04, 0),
  padRim: mergeGeometries([[0, .44, .9, .05], [0, -.44, .9, .05], [.44, 0, .05, .9], [-.44, 0, .05, .9]].map(([x, z, w, d]) => { const g = new THREE.BoxGeometry(w, .03, d); g.translate(x, .11, z); g.deleteAttribute('uv'); return g; })),
  ring: new THREE.TorusGeometry(.6, .06, 8, 32), core: new THREE.OctahedronGeometry(.32), post: new THREE.CylinderGeometry(.05, .07, 1, 6).translate(0, .5, 0),
  bar: new THREE.CylinderGeometry(.045, .045, 1, 6).translate(0, .5, 0), rail: new THREE.BoxGeometry(1, .08, .08),
  gem: new THREE.OctahedronGeometry(.36), lamp: new THREE.SphereGeometry(.22, 12, 8), pillar: new THREE.CylinderGeometry(.12, .2, 1.1, 8).translate(0, .55, 0),
  unit: new THREE.BoxGeometry(1, 1, 1), edges: new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  beam: new THREE.CylinderGeometry(.18, .18, 30, 8, 1, true).translate(0, 15, 0), tick: new THREE.BoxGeometry(.12, .05, .2),
};
// ---- THE PUZZLES (data). at = [i, k] voxel on face f (box / plate) or [x, z] metres (cage / switch / beacon / start); wires: lists of [f, x, z]
//   points (a face change goes over the edge: the point before it sits on the edge). win(S): S = the row's pieces by id.
const PZDEF = [
  { n: 1, name: 'OVER THE EDGE', start: { f: 2, at: [-15, 2], look: [1, 0, 0] }, cut: 'g',
    /* the box on the TOP face, the plate on the +X face right under the A/B edge, the reward caged far back on the top face: standing on the plate
       opens the cage but she can't be in two places -- the box can, and the only way it gets onto face B is OVER THE EDGE */
    pieces: [{ t: 'beacon', f: 2, at: [-15, 5] }, { t: 'box', id: 'b', f: 2, at: [15, 0], goal: 'p' }, { t: 'plate', id: 'p', f: 0, at: [19, -1] },
      { t: 'cage', id: 'g', f: 2, at: [-8, 0], r: 1.1, h: 2.4, in: 'p', reward: 1 }],
    wires: [{ from: 'p', pts: [[0, 19.5, -.5], [0, 19.5, 1.6], [0, 20, 1.6], [2, 20, -1.6], [2, -6.7, -1.6], [2, -6.7, -.4]] }],
    win: S => S.p.byBox },
  { n: 2, name: 'PLUG IT', start: { f: 2, at: [-16.5, -13.5], look: [1, 0, 0] }, cut: 'br',
    /* a capped TUBE (unbreakable walls, a see-through roof 3 m over the walkway) over an 18 m HAZARD TRENCH -- under that roof her best jump (double
       + the firing hover) is well short of it, and touching the trench floor zaps her back. The centipede patrols the tube (fenced in); a segment
       shot while it crawls through the trench leaves its block IN the trench, flush with the walkway: shoot it into stepping stones. On the far
       side a latch plate slides out a bridge home (the cut-away) and a gem waits. */
    pieces: [{ t: 'beacon', f: 2, at: [-16.5, -10] },
      { t: 'cells', f: 2, boxes: [[-13, -15, 4, 3, 1], [9, -15, 4, 3, 1]], fam: 'pj5', top: 'pj2' },
      { t: 'wall', f: 2, boxes: [[-13, -15.25, 13.25, -15, 4.2], [-13, -12, 13.25, -11.75, 4.2], [13, -15.25, 13.25, -11.75, 4.2], [-13, -15.25, 13.25, -11.75, 4.2, 4]] },
      { t: 'hazard', f: 2, at: [-9, -15, 9, -12], back: [-11, -13.5, 1] },
      { t: 'centipede', id: 'c', f: 2, at: [11, -14, 1], dir: [-1, 0, 0], n: 12, fence: [-13, -15, 13, -12, 1] },
      { t: 'plate', id: 'pl', f: 2, at: [10, -14], j: 1, latch: 1 }, { t: 'gem', f: 2, at: [11.6, -12.8], y: 2.1 },
      { t: 'bridge', id: 'br', f: 2, from: [9, -13.5], to: [-9, -13.5], w: 1.4, y: 1, in: 'pl' }],
    wires: [{ from: 'pl', pts: [[2, 10.5, -13.5, 1], [2, 9.3, -13.5, 1]] }],
    win: S => S.pl.on },
  { n: 3, name: 'KEYS', start: { f: 2, at: [-17.5, 10], look: [1, 0, 0] }, cut: 'v2',
    /* METROID, light + shot-first: a CRACKED block hides an EXPLOSIVE token -> the ORANGE door (explosive opens it: the token's rounds, a rocket,
       a grenade) holds a PIERCE token -> the VIOLET door (pierce only) holds the gem. One colour = one key, the loot power-ups' own colours. */
    pieces: [{ t: 'beacon', f: 2, at: [-17.5, 13.5] }, { t: 'crack', f: 2, at: [-12, 10], s: 2, hp: 4, gives: ['power', 'explosive'] },
      { t: 'vault', id: 'v1', f: 2, at: [-4, 10], key: 'explosive', door: '-x', gives: ['power', 'pierce'] },
      { t: 'vault', id: 'v2', f: 2, at: [5, 10], key: 'pierce', door: '-x' }, { t: 'gem', f: 2, at: [5, 10], y: 1.1 }],
    win: S => S.v2.open },
];
// ---- build: once, the first buildLevel in the cube zone (the meshes live in PZ.root; puzzles that use real cells add them every buildLevel)
function puzzleBuild() {
  if (!PZ.sb || !CZ.on) return;
  for (const D of PZDEF) for (const d of D.pieces) if (d.t === 'cells') pzCells(d);
  if (!PZ.built) { PZ.built = true; if (CZ.count) CZ.count.style.display = 'none'; /* no cube-switch counter on bare faces */ PZ.root = new THREE.Group(); scene.add(PZ.root); for (const D of PZDEF) PZ.live.push(pzMake(D)); try { warmObj(PZ.root); } catch (e) {} }
}
function pzMake(D) {
  const S = { D, by: {}, list: [], boxes: [], wires: [], solved: false, t: 0 };
  for (const d of D.pieces) { const p = pzPiece(S, d); S.list.push(p); if (d.id) S.by[d.id] = p; if (p.t === 'box') S.boxes.push(p); }
  for (const w of D.wires || []) S.wires.push(pzWire(S, w));
  return S; }
function pzGroup(f, x, z, y = 0) { const g = new THREE.Group(), F = CZFR[f]; g.position.copy(pzW(f, x, z, y)); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.tx, F.n, F.tz)); /* local x / z = the face's x / z */ PZ.root.add(g); return g; }
function pzMesh(geo, mat, par, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; par.add(m); return m; }
function pzPiece(S, d) {
  const p = { ...d, on: false };
  if (d.t === 'box') { p.home = { v: pzVox(d.f, d.at[0], d.at[1]), u: CZFR[d.f].n.clone() }; p.v = p.home.v.clone(); p.u = p.home.u.clone();
    p.g = new THREE.Group(); PZ.root.add(p.g); p.inner = new THREE.Group(); p.g.add(p.inner); const body = new THREE.Group(); body.position.y = .5; p.inner.add(body); p.inner.position.y = -.5;
    pzMesh(PZG.box, PZM.box, body); pzMesh(PZG.band, PZM.boxBand, body, false);
    p.st = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null, pz: 1 }; STATIC.push(p.st);
    p.anim = null; p.pushT = 0; p.cd = 0; p.land = 9; p.squash = 0; p.hits = 0; p.lost = 0; pzBoxPose(p); }
  else if (d.t === 'plate') { p.v = pzVox(d.f, d.at[0], d.at[1], d.j || 0); p.u = CZFR[d.f].n.clone(); p.g = pzGroup(d.f, d.at[0] + .5, d.at[1] + .5, (d.j || 0) + .005);
    pzMesh(PZG.padBase, PZM.metal, p.g, false); p.pad = pzMesh(PZG.pad, PZM.off, p.g, false); p.pad.position.y = .1; p.rim = pzMesh(PZG.padRim, PZM.off, p.g, false); p.k = 0; }
  else if (d.t === 'switch') { p.g = pzGroup(d.f, d.at[0], d.at[1]); pzMesh(PZG.post, PZM.metal, p.g); p.head = new THREE.Group(); p.head.position.y = (d.y || 1.6); p.g.add(p.head);
    p.r1 = pzMesh(PZG.ring, PZM.off, p.head, false); p.r2 = pzMesh(PZG.ring, PZM.off, p.head, false); p.r2.rotation.y = Math.PI / 2; p.core = pzMesh(PZG.core, PZM.off, p.head, false); p.k = 0; }
  else if (d.t === 'cage') { const r = d.r || 1, H = d.h || 2.4; p.g = pzGroup(d.f, d.at[0], d.at[1]); p.bars = new THREE.Group(); p.g.add(p.bars); p.H = H; p.open = 0;
    const n = Math.max(3, Math.round(2 * r / .32));
    for (let s = 0; s < 4; s++) for (let q = 0; q < n; q++) { const a = -r + 2 * r * q / n, b = pzMesh(PZG.bar, PZM.bar, p.bars); b.scale.y = H; s === 0 ? b.position.set(a, 0, -r) : s === 1 ? b.position.set(r, 0, a) : s === 2 ? b.position.set(-a, 0, r) : b.position.set(-r, 0, -a); }
    for (const y of [.12, H]) for (let s = 0; s < 4; s++) { const m = pzMesh(PZG.rail, y > 1 ? PZM.metal : PZM.metal, p.bars); m.scale.x = 2 * r + .1; m.position.set(s === 1 ? r : s === 3 ? -r : 0, y, s === 0 ? -r : s === 2 ? r : 0); if (s % 2) m.rotation.y = Math.PI / 2; }
    { const lid = pzMesh(new THREE.BoxGeometry(2 * r + .12, .1, 2 * r + .12), PZM.metal, p.bars); lid.position.y = H + .04; }
    p.lamp = pzMesh(PZG.lamp, PZM.off, p.bars, false); p.lamp.position.y = H + .3;
    if (d.reward) { p.gem = pzMesh(PZG.gem, PZM.gold, p.g, false); p.gem.position.y = 1.1; p.taken = false; }
    // collision: four walls + the lid, world AABBs from the face frame (a signed permutation: boxes stay boxes)
    p.cols = [[-r, 0, -r - .06, r, H + .1, -r + .06], [-r, 0, r - .06, r, H + .1, r + .06], [-r - .06, 0, -r, -r + .06, H + .1, r], [r - .06, 0, -r, r + .06, H + .1, r], [-r, H, -r, r, H + .1, r]]
      .map(a => pzAabb(d.f, d.at[0], d.at[1], a)); for (const c of p.cols) STATIC.push(c); p.colOn = true; }
  else if (d.t === 'beacon') { p.g = pzGroup(d.f, d.at[0], d.at[1]); pzMesh(PZG.pillar, PZM.metal, p.g); p.lamp = pzMesh(PZG.lamp, PZM.off, p.g, false); p.lamp.position.y = 1.25;
    p.beam = pzMesh(PZG.beam, PZM.beam, p.g, false); p.beam.position.y = 1.3; p.beam.visible = false; }
  else if (d.t === 'wall') { p.cols = []; for (const b of d.boxes) { const c = pzAabb(d.f, 0, 0, [b[0], b[5] || 0, b[1], b[2], b[4], b[3]]); STATIC.push(c); p.cols.push(c);
      const roof = (b[5] || 0) > 0, m = new THREE.Mesh(PZG.unit, roof ? PZM.roof : PZM.glass); m.position.addVectors(c.min, c.max).multiplyScalar(.5); m.scale.subVectors(c.max, c.min); m.renderOrder = 2; PZ.root.add(m);
      const e = new THREE.LineSegments(PZG.edges, PZM.edge); e.position.copy(m.position); e.scale.copy(m.scale); PZ.root.add(e); } }
  else if (d.t === 'hazard') { const [x0, z0, x1, z1] = d.at; p.g = pzGroup(d.f, (x0 + x1) / 2, (z0 + z1) / 2, .02); const m = pzMesh(PZG.unit, PZM.hazard, p.g, false); m.scale.set(x1 - x0, .04, z1 - z0);
      for (let x = x0 + 1; x < x1; x += 2) { const s = pzMesh(PZG.unit, PZM.hazLine, p.g, false); s.scale.set(.25, .06, z1 - z0 - .1); s.position.x = x - (x0 + x1) / 2; s.rotation.y = .5; } p.zapT = 0; }
  else if (d.t === 'centipede') { p.at = pzVox(d.f, d.at[0], d.at[1], d.at[2] || 0); p.dir = new THREE.Vector3(...d.dir); p.wait = 99; p.kills = 0;
    const [x0, z0, x1, z1, jm] = d.fence, F = CZFR[d.f]; p.box = [x0, z0, x1, z1, jm];
    const ends = [pzW(d.f, x0 + .5, (z0 + z1) / 2, .5), pzW(d.f, x1 - .5, (z0 + z1) / 2, .5)]; /* PATROL: end to end of the stage, over and over (it crosses the trench every lap) */
    p.goalFn = (C, at) => { if (C.pzLeg === undefined) C.pzLeg = at.distanceTo(ends[0]) > at.distanceTo(ends[1]) ? 0 : 1; if (at.distanceTo(ends[C.pzLeg]) < 2.2) C.pzLeg ^= 1; return ends[C.pzLeg]; };
    /* THE FENCE: every voxel column outside the stage's footprint is solid to this centipede (walls it turns at; no invisible ceiling to crawl on) */
    p.fenceFn = v => { const o = _pzD.set(v.x + .5 - CZ.c.x, v.y + .5 - CZ.c.y, v.z + .5 - CZ.c.z), x = o.dot(F.tx), z = o.dot(F.tz); return !(x > x0 && x < x1 && z > z0 && z < z1); }; }
  else if (d.t === 'vault') { const r = d.r || 1.3, H = d.h || 2.8, t = .2, side = d.door || '-x'; p.g = pzGroup(d.f, d.at[0], d.at[1]); p.col = new THREE.Color(PZ.KEYC[d.key]);
    p.open = false; p.flash = 0; p.clinkT = 0; p.slide = 0; p.H = H; p.cols = [];
    const W = { '-x': [-r - t, 0, -r - t, -r, H, r + t], '+x': [r, 0, -r - t, r + t, H, r + t], '-z': [-r, 0, -r - t, r, H, -r], '+z': [-r, 0, r, r, H, r + t] };
    for (const sd in W) if (sd !== side) { const c = pzAabb(d.f, d.at[0], d.at[1], W[sd]); STATIC.push(c); p.cols.push(c); pzBoxMesh(c, PZM.vault); }
    { const c = pzAabb(d.f, d.at[0], d.at[1], [-r - t, H, -r - t, r + t, H + .25, r + t]); STATIC.push(c); p.cols.push(c); pzBoxMesh(c, PZM.vault); }
    p.doorCol = pzAabb(d.f, d.at[0], d.at[1], W[side]); STATIC.push(p.doorCol);
    p.doorMat = new THREE.MeshBasicMaterial({ color: p.col.clone().multiplyScalar(1.3), toneMapped: false }); p.door = pzBoxMesh(p.doorCol, p.doorMat); p.door0 = p.door.position.clone();
    p.frame = new THREE.LineSegments(PZG.edges, PZM.edge); p.frame.position.copy(p.door.position); p.frame.scale.copy(p.door.scale).multiplyScalar(1.02); PZ.root.add(p.frame);
    /* the key's own token shape on the hatch (05g PWD parts), so the lock reads as "the thing that opens it" */
    p.emb = new THREE.Group(); const D = PWD[d.key]; for (const [geo, x, y, z, rx, ry, rz] of D.parts) { const me = new THREE.Mesh(PWGEO[geo], PWMAT[d.key]); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); p.emb.add(me); }
    const out = { '-x': [-1, 0], '+x': [1, 0], '-z': [0, -1], '+z': [0, 1] }[side]; p.emb.scale.setScalar(2.2); p.emb.position.copy(pzW(d.f, d.at[0] + out[0] * (r + t + .35), d.at[1] + out[1] * (r + t + .35), H * .55)); PZ.root.add(p.emb); p.emb0 = p.emb.position.clone(); }
  else if (d.t === 'crack') { const h = d.s || 2; p.st = pzAabb(d.f, d.at[0], d.at[1], [-h / 2, 0, -h / 2, h / 2, h, h / 2]); STATIC.push(p.st); p.g = pzBoxMesh(p.st, PZM.crack); p.hp0 = p.hp = d.hp || 4; p.broken = false; p.flash = 0; }
  else if (d.t === 'gem') { p.g = pzGroup(d.f, d.at[0], d.at[1], d.y || 1.1); p.gem = pzMesh(PZG.gem, PZM.gold, p.g, false); p.taken = false; }
  else if (d.t === 'bridge') { p.g = pzGroup(d.f, d.from[0], d.from[1], d.y); const dx = d.to[0] - d.from[0], dz = d.to[1] - d.from[1]; p.len = Math.hypot(dx, dz); p.g.rotateY(Math.atan2(dx, dz)); p.ext = 0;
    p.slab = new THREE.Group(); p.g.add(p.slab); const sm = pzMesh(PZG.unit, PZM.metal, p.slab); sm.scale.set(d.w, .16, 1); sm.position.set(0, -.08, .5);
    for (const sx of [-1, 1]) { const e = pzMesh(PZG.unit, PZM.on, p.slab, false); e.scale.set(.08, .04, 1); e.position.set(sx * d.w / 2, .01, .5); }
    p.slab.scale.z = .001; p.st = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null, pz: 1 }; p.stOn = false; }
  else if (d.t === 'timer') { p.last = -99; if (d.f !== undefined) { p.g = pzGroup(d.f, d.at[0], d.at[1], .02); p.ticks = [];
      for (let q = 0; q < 8; q++) { const m = pzMesh(PZG.tick, PZM.wireOff, p.g, false); const a = q / 8 * 6.283; m.position.set(Math.sin(a) * .55, 0, Math.cos(a) * .55); m.rotation.y = a; p.ticks.push(m); } } }
  return p; }
function pzCells(d) { for (const [i0, k0, w, dd, h] of d.boxes) { const sid = nextSid++;
  for (let i = i0; i < i0 + w; i++) for (let k = k0; k < k0 + dd; k++) for (let j = 0; j < h; j++) { const v = pzVox(d.f, i, k, j), fam = j === h - 1 && d.top ? d.top : d.fam;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const ci = v.x * 2 + a, cj = v.y * 2 + b, ck = v.z * 2 + c; addCell(ci, cj, ck, FAMCOL[fam] ?? 0x56525e, sid, fam); const cl = cells.get(key(ci, cj, ck)); if (cl) cl.anchored = true; } } } }
function pzBoxMesh(c, mat) { const m = new THREE.Mesh(PZG.unit, mat); m.position.addVectors(c.min, c.max).multiplyScalar(.5); m.scale.subVectors(c.max, c.min); m.castShadow = m.receiveShadow = true; PZ.root.add(m); return m; }
function pzAabb(f, x, z, a) { const F = CZFR[f], mn = new THREE.Vector3(Infinity, Infinity, Infinity), mx = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const X of [a[0], a[3]]) for (const Y of [a[1], a[4]]) for (const Z of [a[2], a[5]]) { pzW(f, x + X, z + Z, Y, _pzA); mn.min(_pzA); mx.max(_pzA); }
  return { min: mn, max: mx, m: null, pz: 1 }; }
// ---- a wire: the hive conduit look (HVG / HVM from 05d), lying on the faces
function pzWire(S, w) {
  const pts = []; let pf = null;
  for (const [f, x, z, y] of w.pts) { const p = pzW(f, x, z, (y || 0) + .16); if (pf !== null && pf !== f) pts.push(pts[pts.length - 1].clone().addScaledVector(CZFR[f].n, .16)); pts.push(p); pf = f; }
  const W = { from: w.from, segs: [], pulses: [], L: 0, on: false, cores: [] }, g = new THREE.Group(); PZ.root.add(g);
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], len = a.distanceTo(b); if (len < 1e-3) continue; const mid = a.clone().add(b).multiplyScalar(.5);
    const q = new THREE.Quaternion().setFromUnitVectors(_pzA.set(0, 0, 1), _pzB.subVectors(b, a).normalize());
    const sh = new THREE.Mesh(HVG.box, HVM.cable); sh.position.copy(mid); sh.quaternion.copy(q); sh.scale.set(.2, .2, len + .2); g.add(sh);
    const core = new THREE.Mesh(HVG.cross, PZM.wireOff); core.position.copy(mid); core.quaternion.copy(q); core.scale.set(.78, .78, len + .02); g.add(core); W.cores.push(core);
    const cl = new THREE.Mesh(HVG.collar, HVM.trim); cl.position.copy(b); cl.scale.setScalar(.8); g.add(cl);
    W.segs.push({ a, b, len, s0: W.L }); W.L += len; }
  for (let k = 0; k < Math.max(2, Math.round(W.L / 5)); k++) { const m = new THREE.Mesh(HVG.pulse, HVM.pulseF); m.scale.setScalar(.75); m.visible = false; g.add(m); W.pulses.push(m); }
  return W; }
function pzWireAt(W, s, out) { for (const g of W.segs) if (s <= g.s0 + g.len) return out.copy(g.a).lerp(g.b, (s - g.s0) / g.len); return out.copy(W.segs[W.segs.length - 1].b); }
// ---- THE BOX on the lattice
function pzSolid(v, self) {
  const c = CZ.c, h = CZ.h;
  if (v.x >= c.x - h && v.x < c.x + h && v.y >= c.y - h && v.y < c.y + h && v.z >= c.z - h && v.z < c.z + h) return true;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let d = 0; d < 2; d++) if (cells.has(key(v.x * 2 + a, v.y * 2 + b, v.z * 2 + d))) return true;
  for (const S of PZ.live) { for (const B of S.boxes) if (B !== self && B.v.equals(v)) return true;
    for (const p of S.list) if (p.t === 'cage' && p.colOn) { pzC(v, _pzD); for (const c of p.cols) if (_pzD.x > c.min.x - .45 && _pzD.x < c.max.x + .45 && _pzD.y > c.min.y - .45 && _pzD.y < c.max.y + .45 && _pzD.z > c.min.z - .45 && _pzD.z < c.max.z + .45) return true; } }
  return false; }
function pzHerIn(v) { const P = player; gravUp(P.pos, _pzD); for (const y of [.3, 1.2]) { _pzC.copy(P.pos).addScaledVector(_pzD, y); if (Math.abs(_pzC.x - v.x - .5) < .5 + HALF && Math.abs(_pzC.y - v.y - .5) < .5 + HALF && Math.abs(_pzC.z - v.z - .5) < .5 + HALF) return true; } return false; }
function pzBoxPose(B) { pzC(B.v, B.g.position); pzFrame(B.u, B.g.quaternion); pzBoxCol(B); }
function pzBoxCol(B) { const p = B.g.position; B.st.min.set(p.x - .5, p.y - .5, p.z - .5); B.st.max.set(p.x + .5, p.y + .5, p.z + .5); }
// one shove in direction d (a unit axis across its face): slide one voxel / roll round a cube edge / slide and fall
function pzPush(B, d) {
  const t = B.v.clone().add(d), below = t.clone().sub(B.u);
  if (pzSolid(t, B) || pzHerIn(t)) { B.squash = .12; B.land = 0; sfxSet('imp_metal', .25, .55, .65); B.cd = .3; return false; }   // blocked: a bump
  sfxSet('slam', .35, .7, .85); B.cd = PZ.slide + .06;
  if (!pzSolid(below, B)) { gravUp(pzC(below, _pzA), _pzB);
    if (_pzB.dot(d) > .5 && !pzSolid(below, B) && !pzHerIn(below)) { // ROUND THE EDGE: it rolls over the cube's edge onto the next face (up = d)
      const pivot = pzC(B.v).addScaledVector(d, .5).addScaledVector(B.u, -.5), axis = new THREE.Vector3().crossVectors(B.u, d).normalize();
      B.anim = { k: 'tumble', t: 0, dur: PZ.tumble, pivot, axis, off: pzC(B.v).sub(pivot), q0: B.g.quaternion.clone() };
      B.v.copy(below); B.u.copy(d); B.cd = PZ.tumble + .1; return true; } }
  B.anim = { k: 'slide', t: 0, dur: PZ.slide, a: pzC(B.v), b: pzC(t) }; B.v.copy(t); return true; }
// after any move: on something -> land (thud); over nothing -> fall along its face's down until something holds it
function pzSettle(B, h) {
  let n = 0; const w = B.v.clone(); while (n < 40 && !pzSolid(_pzA.copy(w).sub(B.u), B)) { w.sub(B.u); n++; }
  if (n >= 40) { B.anim = null; B.lost = 1; return pzBoxHome(B, true); }
  if (n > 0) { B.anim = { k: 'fall', t: 0, dur: Math.sqrt(2 * n / PZ.g), a: pzC(B.v), b: pzC(w), h: n }; B.v.copy(w); return; }
  B.anim = null; pzBoxPose(B); pzThud(B, h); }
function pzThud(B, h) { const k = Math.min(1, .35 + h * .22), c = pzC(B.v, _pzA).addScaledVector(B.u, -.48);
  B.land = 0; B.squash = .1 + .14 * k; shake = Math.max(shake, .05 + .1 * k);
  sfxSet('land', .5 + .3 * k, .55, .7); sfxSet('imp_metal', .3 * k, .45, .55);
  const t1 = Math.abs(B.u.x) > .5 ? _pzB.set(0, 1, 0) : _pzB.set(1, 0, 0), t2 = _pzC.crossVectors(B.u, t1);
  for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283, v = new THREE.Vector3().addScaledVector(t1, Math.cos(a)).addScaledVector(t2, Math.sin(a)).multiplyScalar(rand(1.5, 3.2) * k).addScaledVector(B.u, rand(.2, .8));
    puff(c.clone().addScaledVector(v, .18), v, rand(.5, .9), .25, .7, 0x9a9088, 0x4a4540, false, .7, 2.5, 0); } }
function pzBoxHome(B, poof) { const old = pzC(B.v);
  if (poof) for (let q = 0; q < 12; q++) puff(old.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(1, 3)), rand(.3, .6), .2, .5, 0xffd080, 0x704010, true, 1, 2);
  B.v.copy(B.home.v); B.u.copy(B.home.u); B.anim = null; B.hits = 0; pzBoxPose(B); B.land = 0; B.squash = .2;
  if (poof) { sfxSet('pop', .5, .9, 1.1); for (let q = 0; q < 10; q++) puff(pzC(B.v), new THREE.Vector3().randomDirection().multiplyScalar(rand(1, 2.5)), rand(.3, .6), .2, .5, 0xffd080, 0x704010, true, 1, 2); } }
function pzBoxTick(B, dt) {
  B.cd = Math.max(0, B.cd - dt); const A = B.anim;
  if (A) { A.t += dt; const u = Math.min(1, A.t / A.dur);
    if (A.k === 'slide') { const e = 1 - Math.pow(1 - u, 2.2); B.g.position.lerpVectors(A.a, A.b, e); }
    else if (A.k === 'fall') { B.g.position.lerpVectors(A.a, A.b, u * u); }
    else { const e = u * u * (1.6 - .6 * u), q = _pzQ.setFromAxisAngle(A.axis, Math.PI * e); B.g.position.copy(A.pivot).add(_pzA.copy(A.off).applyQuaternion(q)); B.g.quaternion.copy(A.q0).premultiply(q); }
    pzBoxCol(B); if (u >= 1) pzSettle(B, A.k === 'fall' ? A.h : A.k === 'tumble' ? 2 : .2); }
  B.land += dt; const s = B.squash * Math.exp(-B.land * 7) * Math.cos(B.land * 24); B.inner.scale.set(1 + s * .6, 1 - s, 1 + s * .6); }
// her shove: on the box's face, against one side, walking into it for PZ.push s
function pzPushTick(B, dt) {
  const P = player; if (B.anim || B.cd > 0 || !P.grounded || P.kd) { B.pushT = 0; return; }
  gravUp(P.pos, _pzA); if (_pzA.dot(B.u) < .9) { B.pushT = 0; return; }
  const o = _pzB.copy(P.pos).sub(pzC(B.v, _pzC)).addScaledVector(B.u, .5), hy = o.dot(B.u); if (hy < -.3 || hy > .7) { B.pushT = 0; return; }
  const face = gravDir(_pzC.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))), mv = input.move.lengthSq() > .1;
  for (const d of PZAX) { if (Math.abs(d.dot(B.u)) > .5) continue; const al = o.dot(d); if (al > -(.5 + HALF - .14) || al < -(.5 + HALF + .25)) continue;
    const ac = o.length() ** 2 - al * al - hy * hy; if (ac > .5 * .5) continue;
    if (mv && face.dot(d) > .6) { B.pushT += dt; if (B.pushT > PZ.push) { B.pushT = 0; pzPush(B, d); } return; } }
  B.pushT = 0; }
// ---- the logic: inputs -> outputs, each frame
function pzIn(S, id) { if (Array.isArray(id)) return id.every(i => pzIn(S, i)); const p = S.by[id]; return !!(p && p.on); }
function pzTick(S, dt) {
  const P = player; S.t += dt;
  for (const B of S.boxes) { pzBoxTick(B, dt); pzPushTick(B, dt); }
  for (const p of S.list) {
    if (p.t === 'plate') { p.byBox = S.boxes.some(B => !B.anim && B.v.equals(p.v)); let her = false;
      if (P.grounded) { gravUp(P.pos, _pzA); if (_pzA.dot(p.u) > .9) { const o = _pzB.copy(P.pos).sub(pzC(p.v, _pzC)).addScaledVector(p.u, .5); const hy = o.dot(p.u); o.addScaledVector(p.u, -hy); her = Math.abs(hy) < .4 && Math.max(Math.abs(o.x), Math.abs(o.y), Math.abs(o.z)) < .62; } }
      const was = p.on; p.on = p.byBox || her || (p.latch && was); if (p.on !== was) { sfxSet(p.on ? 'clang' : 'imp_metal', .35, p.on ? 1.3 : .8, p.on ? 1.4 : .9); p.pad.material = p.rim.material = p.on ? PZM.on : PZM.off; }
      p.pad.material = p.rim.material = p.on ? PZM.on : PZM.off; p.k = damp(p.k, p.on ? 1 : 0, 14, dt); p.pad.position.y = .1 - .07 * p.k; }
    else if (p.t === 'switch') { if (P.mel && p.g.position.distanceTo(P.pos) < 2.4) pzHit(S, p);
      p.head.rotation.y += dt * (p.on ? 2.6 : .8); p.r2.rotation.x = Math.sin(S.t * 1.4) * .5; p.k = Math.max(0, p.k - dt * 3); p.core.scale.setScalar(1 + p.k); }
    else if (p.t === 'timer') { const i = pzIn(S, p.in); if (i) p.last = S.t; p.on = i || S.t - p.last < p.s; const left = i ? 1 : Math.max(0, 1 - (S.t - p.last) / p.s);
      if (p.ticks) p.ticks.forEach((m, q) => { m.material = p.on && q / 8 < left ? PZM.on : PZM.wireOff; }); }
    else if (p.t === 'hazard') { p.zapT = Math.max(0, p.zapT - dt); const [x0, z0, x1, z1] = p.at, F = CZFR[p.f], o = _pzA.copy(P.pos).sub(CZ.c), hy = o.dot(F.n) - CZ.h, x = o.dot(F.tx), z = o.dot(F.tz);
      if (p.zapT <= 0 && hy < .25 && hy > -.5 && x > x0 && x < x1 && z > z0 && z < z1 && gravUp(P.pos, _pzB).dot(F.n) > .9) { /* (build 262) only on ITS face: near an edge the next face projected into the zone and shoved her back */ p.zapT = .5; const c = P.pos.clone();
        for (let q = 0; q < 18; q++) puff(c.clone().addScaledVector(F.n, rand(0, 1.4)), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 6)), rand(.2, .4), .08, .02, 0xffffff, 0xff3080, true, 1, 1.5);
        sfxSet('imp_metal', .6, 1.6, 1.8); shake = Math.max(shake, .15); P.pos.copy(pzW(p.f, p.back[0], p.back[1], (p.back[2] || 0) + .05)); GF.tpTag = 'puzzle hazard'; P.vel.set(0, 0, 0); } }
    else if (p.t === 'centipede') { let live = false; for (const C of centis) if (C.fence === p.fenceFn && C.alive && C.segs.length) { live = true; C.laneN = 99; }
      for (const C of centis) if (C.fence === p.fenceFn && C.alive && C.segs.length) { const o = _pzA.copy(C.trail[0].p).addScalar(.5).sub(CZ.c), F = CZFR[p.f]; /* climbed out (up a wall, off the stage): gone, a fresh one comes */
        if (o.dot(F.n) - CZ.h > p.box[4] + 2.5) { for (const sg of C.segs) { sg.G.alive = false; const i = golems.indexOf(sg.G); if (i >= 0) golems.splice(i, 1); } C.segs.length = 0; C.alive = false; } }
      for (let i = centis.length - 1; i >= 0; i--) if (centis[i].fence === p.fenceFn && !centis[i].segs.length) centis.splice(i, 1); /* no arcade lane-reverse mid-tube: it turns at the ends */
      if (!live) { p.wait += dt; if (p.wait > 2.5) { p.wait = 0; const C = spawnCentipede(pzC(p.at), p.n, p.dir.clone()); if (C) { C.fence = p.fenceFn; C.goal = p.goalFn; } } } else p.wait = 0; }
    else if (p.t === 'vault') { p.clinkT = Math.max(0, p.clinkT - dt); p.flash = Math.max(0, p.flash - dt * 5); p.doorMat.color.copy(p.col).multiplyScalar(1.3).lerp(_pzCol.setRGB(3, 3, 3), p.flash);
      p.emb.rotation.y += dt * 1.6; p.slide = Math.max(0, Math.min(1, p.slide + (p.open ? 1 : -1) * dt / .6)); const e = p.slide * p.slide * (3 - 2 * p.slide), n = CZFR[p.f].n;
      p.door.position.copy(p.door0).addScaledVector(n, -(p.H + .1) * e); p.frame.position.copy(p.door.position); p.emb.position.copy(p.emb0).addScaledVector(n, -(p.H + .5) * e); }
    else if (p.t === 'crack' && !p.broken) { p.flash = Math.max(0, p.flash - dt * 6); p.g.scale.copy(p.st.max).sub(p.st.min).multiplyScalar(1 + .03 * p.flash); }
    else if (p.t === 'gem') { if (!p.taken) { p.gem.rotation.y += dt * 2; p.gem.position.y = Math.sin(S.t * 2.2) * .1;
      if (p.gem.getWorldPosition(_pzA).distanceTo(_pzB.copy(P.pos).addScaledVector(gravUp(P.pos, _pzC), .9)) < 1.2) pzTake(S, p); } }
    else if (p.t === 'bridge') { const want = pzIn(S, p.in) ? 1 : 0; if (want && p.ext === 0) sfxSet('rumble', .5, 1.1, 1.2); p.ext = Math.max(0, Math.min(1, p.ext + (want ? 1 : -1) * dt / 1.4));
      const e = p.ext * p.ext * (3 - 2 * p.ext); p.slab.scale.z = Math.max(.001, e * p.len); p.slab.updateMatrixWorld();
      if (e > .02) { const d = p, a = pzW(d.f, d.from[0], d.from[1], d.y - .16), b = pzW(d.f, d.from[0] + (d.to[0] - d.from[0]) * e, d.from[1] + (d.to[1] - d.from[1]) * e, d.y), F = CZFR[d.f];
        const side = _pzC.crossVectors(F.n, _pzD.subVectors(b, a).addScaledVector(F.n, -_pzD.dot(F.n)).normalize()).multiplyScalar(d.w / 2);
        p.st.min.copy(a).min(b).min(_pzA.copy(a).add(side)).min(_pzA.copy(a).sub(side)); p.st.max.copy(a).max(b).max(_pzA.copy(b).add(side)).max(_pzA.copy(b).sub(side)); }
      const on = e > .02; if (on !== p.stOn) { p.stOn = on; const i = STATIC.indexOf(p.st); if (on && i < 0) STATIC.push(p.st); else if (!on && i >= 0) STATIC.splice(i, 1); } }
    else if (p.t === 'cage') { const want = pzIn(S, p.in) ? 1 : 0, was = p.on; p.on = !!want; if (p.on !== was) sfxSet('rumble', .45, p.on ? 1.2 : .9, p.on ? 1.3 : 1);
      p.open = Math.max(0, Math.min(1, p.open + (want ? 1 : -1) * dt / (want ? .5 : .7))); const e = p.open * p.open * (3 - 2 * p.open);
      p.bars.position.y = -(p.H + .2) * e; p.lamp.material = p.on ? PZM.on : PZM.off;
      const col = p.open < .6; if (col !== p.colOn && !(col && pzCageHer(p))) { p.colOn = col; for (const c of p.cols) { const i = STATIC.indexOf(c); if (col && i < 0) STATIC.push(c); else if (!col && i >= 0) STATIC.splice(i, 1); } }
      if (p.gem && !p.taken) { p.gem.rotation.y += dt * 2; p.gem.position.y = 1.1 + Math.sin(S.t * 2.2) * .1;
        if (p.open > .7 && p.gem.getWorldPosition(_pzA).distanceTo(_pzB.copy(P.pos).addScaledVector(gravUp(P.pos, _pzC), .9)) < 1.2) pzTake(S, p); } }
  }
  for (const W of S.wires) { const on = pzIn(S, W.from); if (on !== W.on) { W.on = on; for (const c of W.cores) c.material = on ? PZM.on : PZM.wireOff; for (const m of W.pulses) m.visible = on; }
    if (on) W.pulses.forEach((m, k) => { const s = ((S.t * 6 + k * W.L / W.pulses.length) % W.L); pzWireAt(W, s, m.position); }); }
  if (!S.solved && S.D.win(S.by)) pzSolve(S);
  for (const p of S.list) if (p.t === 'beacon') { p.lamp.material = S.solved ? PZM.on : PZM.off; p.beam.visible = S.solved; if (S.solved) p.beam.material.opacity = .25 + .1 * Math.sin(S.t * 3); }
}
function pzCageHer(p) { const P = player; for (const c of p.cols) if (P.pos.x > c.min.x - HALF && P.pos.x < c.max.x + HALF && P.pos.y > c.min.y - 1.7 && P.pos.y < c.max.y && P.pos.z > c.min.z - HALF && P.pos.z < c.max.z + HALF) return true; return false; }
function pzHit(S, p) { if (p.mode === 'toggle') { if (p.k > .2) return; p.on = !p.on; } else if (p.on) return; else p.on = true;
  p.k = 1.2; const m = p.on ? PZM.on : PZM.off; p.r1.material = p.r2.material = p.core.material = m; sfxSet('ping', .6, 1.1, 1.2);
  const c = p.head.getWorldPosition(new THREE.Vector3()); for (let q = 0; q < 16; q++) puff(c.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 6)), rand(.2, .45), .06, .02, 0xffffff, 0x60fff0, true, 1, 1.5); }
function pzTake(S, p) { p.taken = true; p.gem.visible = false; const c = p.gem.getWorldPosition(new THREE.Vector3());
  sfxSet('powerup', .7, 1.3, 1.35); for (let q = 0; q < 30; q++) puff(c.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 7)), rand(.3, .6), .08, .02, 0xffffff, 0xffc040, true, 1, 1.5);
  try { powerBurst(c, 40); } catch (e) {} }
// SOLVED: the light (the beacon), the jingle, the cut-away to what opened
function pzSolve(S) { S.solved = true; S.solvedAt = S.t;
  [[0, 1], [130, 1.26], [260, 1.5], [420, 2]].forEach(([ms, r]) => setTimeout(() => sfxSet('powerup', .55, r, r), ms));
  const T = S.by[S.D.cut]; if (T && T.g) { const P = player, at = T.g.getWorldPosition(new THREE.Vector3()), up = gravUp(at, new THREE.Vector3());
    const her = _pzA.copy(P.pos).sub(at); her.addScaledVector(up, -her.dot(up)); if (her.lengthSq() < .01) her.set(1, 0, 0).addScaledVector(up, -up.x); her.normalize();
    const side = new THREE.Vector3().crossVectors(up, her);
    PZ.cut = { t: -.35, dur: 2.1, look: at.clone().addScaledVector(up, 1), pos: at.clone().addScaledVector(up, 4.6).addScaledVector(her, 7).addScaledVector(side, 3.5), up }; } }
// THE CUT-AWAY: after gravOut, the camera looks at what opened for a beat (the next frame's gravTick restores her camera from GF.camP / camQ)
function pzCutTick(dt) { const C = PZ.cut; if (!C) return; C.t += dt; if (C.t >= C.dur) { PZ.cut = null; return; } if (C.t < 0) return;
  camera.position.copy(C.pos).addScaledVector(_pzA.subVectors(C.pos, C.look).normalize(), -.6 * Math.min(1, C.t / C.dur)); camera.up.copy(C.up); camera.lookAt(C.look); camera.updateMatrixWorld(); }
// ---- shots: a switch lights; a box takes PZ.boxHits shots and pops back home (the way out of a stuck box)
function puzzleShot(p, dir, dmg = 1) { if (!PZ.built) return false;
  const heavy = dmg >= 2 || !!(PW.on.power || PW.on.explosive), key = PW.on.explosive ? 'explosive' : PW.on.pierce ? 'pierce' : PW.on.power ? 'power' : null;
  for (const S of PZ.live) for (const q of S.list) {
    if (q.t === 'switch' && q.head.getWorldPosition(_pzA).distanceTo(p) < .9) { pzHit(S, q); return true; }
    if (q.t === 'beacon' && q.lamp.getWorldPosition(_pzA).distanceTo(p) < .6) { for (const B of S.boxes) if (!B.v.equals(B.home.v)) pzBoxHome(B, true); return true; } /* shoot a puzzle's lamp: its boxes come home */
    if (q.t === 'box' && !q.anim && Math.abs(p.x - q.g.position.x) < .62 && Math.abs(p.y - q.g.position.y) < .62 && Math.abs(p.z - q.g.position.z) < .62) {
      q.land = 0; q.squash = .08; q.hits += heavy ? PZ.boxHits : 1; if (q.hits >= PZ.boxHits && dir) { q.hits = 0; pzShove(q, dir); } return true; }
    if (q.t === 'vault' && !q.open && pzIn3(p, q.doorCol, .15)) { pzKey(S, q, key); return true; }
    if (q.t === 'crack' && !q.broken && pzIn3(p, q.st, .12)) { pzCrack(S, q, heavy ? 2 : 1, p); return true; } }
  return false; }
// a BLAST (rockets, grenades, explosive rounds; 03_fx explode): boxes knocked a cell away, explosive doors open, cracks break
function puzzleBlast(p, R) { if (!PZ.built) return;
  for (const S of PZ.live) for (const q of S.list) {
    if (q.t === 'box' && !q.anim && q.g.position.distanceTo(p) < R + 1) pzShove(q, _pzB.subVectors(q.g.position, p));
    if (q.t === 'vault' && !q.open && pzIn3(p, q.doorCol, R + .3)) pzKey(S, q, 'explosive');
    if (q.t === 'crack' && !q.broken && pzIn3(p, q.st, R + .3)) pzCrack(S, q, 99, p); } }
const pzIn3 = (p, c, m) => p.x > c.min.x - m && p.x < c.max.x + m && p.y > c.min.y - m && p.y < c.max.y + m && p.z > c.min.z - m && p.z < c.max.z + m;
// a shove from a shot / blast: one cell along the push's strongest direction across the box's face
function pzShove(B, dir) { let best = null, bv = .2; for (const d of PZAX) { if (Math.abs(d.dot(B.u)) > .5) continue; const v = d.dot(dir); if (v > bv) { bv = v; best = d; } } if (best && B.cd <= 0) pzPush(B, best); }
// a KEYED DOOR hit: the right key opens it for good; anything else clinks off (a white flash on the hatch)
function pzKey(S, q, key) { if (key !== q.key) { if (q.clinkT > 0) return; q.clinkT = .25; q.flash = 1; sfxSet('imp_metal', .45, 1.5, 1.7); return; }
  q.open = true; q.on = true; sfxSet('boom', .45, 1.3, 1.5); sfxSet('rumble', .5, 1.2, 1.3); const i = STATIC.indexOf(q.doorCol); if (i >= 0) STATIC.splice(i, 1);
  const c = q.door.getWorldPosition(new THREE.Vector3()); for (let k = 0; k < 24; k++) puff(c.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 6)), rand(.3, .55), .1, .03, 0xffffff, q.col.getHex(), true, 1, 1.5);
  if (q.gives) setTimeout(() => { const D = lootDrop(q.gives[0], pzW(q.f, q.at[0], q.at[1], .3), q.gives[1]); if (D) D.v.set(0, 3.5, 0); }, 450); }
function pzCrack(S, q, n, p) { q.hp -= n; q.flash = 1; sfxSet('imp_rock', .45, .8 + q.hp * .1, .9 + q.hp * .1);
  for (let k = 0; k < 5; k++) puff(p.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(1, 3)), rand(.3, .6), .1, .3, 0x9a9088, 0x4a4540, false, .8, 2);
  if (q.hp > 0) return; q.broken = true; q.g.visible = false; const i = STATIC.indexOf(q.st); if (i >= 0) STATIC.splice(i, 1);
  const c = q.g.getWorldPosition(new THREE.Vector3()); sfxSet('crash', .55, .9, 1.05); shake = Math.max(shake, .15);
  for (let k = 0; k < 26; k++) puff(c.clone().add(_pzA.set(rand(-.8, .8), rand(-.8, .8), rand(-.8, .8))), new THREE.Vector3(rand(-4, 4), rand(1, 6), rand(-4, 4)), rand(.6, 1.1), .25, .5, 0x8a8478, 0x3a3630, false, .9, 2.5, -6);
  if (q.gives) { const D = lootDrop(q.gives[0], c, q.gives[1]); if (D) D.v.set(rand(-1, 1), 4, rand(-1, 1)); } }
// ---- per frame, WORLD space (after gravOut; 10_update)
function puzzleTick(dt) { if (!PZ.built || selecting) return;
  if (PZ.sb && !PZ.entered && GF.kind === 'cube') { PZ.entered = true; pzGo(1); }
  if (GF.kind === 'cube') for (const S of PZ.live) pzTick(S, dt);
  pzCutTick(dt); }
// put her at puzzle n's start, facing its `look` (a world direction)
function pzGo(n) { const S = PZ.live.find(S => S.D.n === n); if (!S) return; const st = S.D.start, P = player;
  P.pos.copy(pzW(st.f, st.at[0], st.at[1], .02)); P.vel.set(0, 0, 0); gravSet('cube', { c: CZ.c, h: CZ.h, g: CZ.g, r: CZ.r }, P.pos);
  const l = _pzA.set(...st.look).applyQuaternion(_pzQ.copy(GF.Qd).invert()); camYaw = P.yaw = Math.atan2(l.x, l.z); }
function pzReset(S) { S.solved = false; PZ.cut = null;
  for (const p of S.list) { if (p.t === 'box') pzBoxHome(p, false); if (p.t === 'switch') { p.on = false; p.r1.material = p.r2.material = p.core.material = PZM.off; }
    if ((p.t === 'cage' || p.t === 'gem') && p.gem) { p.taken = false; p.gem.visible = true; } if (p.t === 'timer') p.last = -99; if (p.t === 'plate') p.on = false;
    if (p.t === 'vault' && p.open) { p.open = p.on = false; if (STATIC.indexOf(p.doorCol) < 0) STATIC.push(p.doorCol); }
    if (p.t === 'crack' && p.broken) { p.broken = false; p.hp = p.hp0; p.g.visible = true; STATIC.push(p.st); }
    if (p.t === 'hazard') { const [x0, z0, x1, z1] = p.at, F = CZFR[p.f], gone = []; /* the stones she made go: the trench is empty again */
      for (const cl of cells.values()) { const o = _pzA.set((cl.i + .5) * CELL, (cl.j + .5) * CELL, (cl.k + .5) * CELL).sub(CZ.c), x = o.dot(F.tx), z = o.dot(F.tz), hy = o.dot(F.n) - CZ.h; if (hy > 0 && hy < 1.5 && x > x0 && x < x1 && z > z0 && z < z1) gone.push(cl); }
      for (const cl of gone) removeCell(cl); } } }
setTimeout(() => { if (!window.JAX) return; window.JAX.puzzle = { PZ, PZDEF,
  reset(n = 1) { const S = PZ.live.find(S => S.D.n === n); if (S) { pzReset(S); pzGo(n); } },
  solve(n = 1) { const S = PZ.live.find(S => S.D.n === n); if (!S) return; for (const B of S.boxes) if (B.goal) { const T = S.by[B.goal]; B.anim = null; B.v.copy(T.v); B.u.copy(T.u); pzBoxPose(B); pzThud(B, 1); }
    for (const p of S.list) if (p.t === 'switch' && p.goal !== false) pzHit(S, p); for (const p of S.list) if (p.t === 'plate' && p.latch) p.on = true; for (const p of S.list) if (p.t === 'vault' && !p.open) pzKey(S, p, p.key); },
  shot: (p, d, dmg = 1) => puzzleShot(new THREE.Vector3(...p), new THREE.Vector3(...d), dmg), blast: (p, R = 2) => explode(new THREE.Vector3(...p), R), /* (debug) a hit / a blast at a point */
  go: n => pzGo(n || 1),
  stone() { const S = PZ.live.find(S => S.D.n === 2), hz = S && S.list.find(p => p.t === 'hazard'); if (!hz) return 0; const F = CZFR[hz.f]; /* (debug) kill one centipede segment that is down in the trench */
    for (const C of centis) if (C.fence) for (const sg of C.segs) { const o = _pzA.copy(sg.pos).sub(CZ.c), x = o.dot(F.tx), z = o.dot(F.tz), hy = o.dot(F.n) - CZ.h;
      if (hy < 1 && x > hz.at[0] + .5 && x < hz.at[2] - .5 && z > hz.at[1] && z < hz.at[3]) { centiKill(sg, new THREE.Vector3(), sg.pos.clone()); return 1; } } return 0; }, push(n = 1, dir) { const S = PZ.live.find(S => S.D.n === n); const B = S && S.boxes[0]; if (B && !B.anim) pzPush(B, new THREE.Vector3(...dir)); },
  info: () => PZ.live.map(S => ({ n: S.D.n, name: S.D.name, solved: S.solved, pieces: S.list.map(p => p.t + (p.id ? ':' + p.id : '') + (p.t === 'box' ? ' ' + p.v.toArray().join(',') + ' up ' + p.u.toArray().join(',') + (p.anim ? ' ' + p.anim.k : '') : p.t === 'vault' ? (p.open ? ' OPEN' : ' shut') : p.t === 'crack' ? (p.broken ? ' broken' : ' hp ' + p.hp) : p.t === 'cage' ? ' open ' + p.open.toFixed(2) + (p.gem ? ' gem ' + (p.taken ? 'taken' : 'here') : '') : ' ' + (p.on ? 'ON' : 'off'))) })) }; }, 0);
// (build 742) the AIM TARGETS (09 aimRegister): an unlit puzzle switch is an objective
setTimeout(() => aimRegister(2, 'puzzle', add => { if (!PZ.built) return; for (const S of PZ.live) for (const q of S.list) if (q.t === 'switch' && (!q.on || q.mode === 'toggle') && q.head) add(() => q.head.getWorldPosition(new THREE.Vector3()), .9, null); }), 0);
