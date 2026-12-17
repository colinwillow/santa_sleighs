// ---------------------------------------------------------------- THE CUBE ZONE (build 229, his: "a level that's a cube... gravity always pulls toward the
// face you're on; go over the edge and gravity shifts 90 degrees to the new face, so you can run round the cube forever -- Mario Galaxy, but cubic";
// and then: "it needs to be on a switch and be geometrically versatile" -- so it is the MAIN game on a cube, not a separate page).
// ?zone=cube (the title's CUBE ZONE button): a 40 m cube planet floats high over the world (CZ.c), the gravity field (00b_gravity) is CUBE, and she
// plays it with everything she has -- her own controller, camera, weapons, melee, jetpack.
//   * THE BODY: an unbreakable STATIC box (so her collision, the bullets and the flyers' ground read it like any other) under a painted neon grid,
//     one colour per face, glowing rims.
//   * THE FACES: each has a designed playground in the game's REAL blocks (PJ styles by role: foundation, pillars with light strips, magenta trim,
//     glass, yellow roof, hazard rim) -- stairs -> platform A -> a 3 m gap -> platform B -> a double jump onto a glass TOWER; low walls, a glass wall,
//     a corner block staircase; each face turned / mirrored. Normal cells: shot to bits and regrown like everything else (all ANCHORED -- the
//     collapse rule reads world down, which on a side face is sideways).
//   * THE SWITCHES: one per face, a red target over its tower. Shoot it: it lights in the face's colour, that face's rims light; all six = CUBE
//     POWERED (a halo, a swell, the banner) -- the hook for the next slice (the cube explodes, she flies to the next one).
//   * FLYERS start over the top face and follow her round the cube (each flies in the frame of the face under it: 04b flyFramed, build 234).
const CZ = { g: .72, /* (build 263) .6 made every jump 4 m: now ~3.3 m, floaty but controlled */ on: /[?&](zone=cube|sb=puzzles|sb=cubepaint)\b/.test(location.search), bare: /[?&]sb=(puzzles|cubepaint)\b/.test(location.search), /* (12i) ?sb=cubepaint: the cube, faces bare */ /* (puzzle kit) ?sb=puzzles: the cube, faces bare (05h) */ c: new THREE.Vector3(0, 300, 0), h: 20, /* (12i CUBE PAINT: no flyers, below) */ r: +((location.search.match(/[?&]cuber=([\d.]+)/) || [])[1] || 2), /* (build 297) the ROUNDED edges' radius (00b gravRC); ?cuber=3 to try another */ built: false, lit: 0, sw: [], powered: false, pT: 0, flyers: /[?&]sb=cubepaint\b/.test(location.search) ? 0 : 3 };
// (build 321, his: "I hate the colour of the ground on the cube -- primary, ugly; closer to [the ruins panorama]: cyan, magenta, violet -- and TEXTURE it,
// everything should be PAINTED") each face: a stone tone from images/reference/palette_ruins.jpg (base / light / dark) + its glow accent (col: the switch,
// the rim bars, the seams). Painted in code (czPaint): no texture files.
const CZFACES = [{ n: [1, 0, 0], col: '#ff3ab0', base: '#3a2160', lite: '#8a4cb8', dark: '#1c1030' }, { n: [-1, 0, 0], col: '#36f4ff', base: '#251839', lite: '#503a84', dark: '#120b20' },
  { n: [0, 1, 0], col: '#36f4ff', base: '#422560', lite: '#9a3cab', dark: '#1e1130' }, { n: [0, -1, 0], col: '#ff3ab0', base: '#2c2551', lite: '#4b549e', dark: '#141028' },
  { n: [0, 0, 1], col: '#c070ff', base: '#4a1f55', lite: '#9d54c2', dark: '#200c28' }, { n: [0, 0, -1], col: '#4ff0e0', base: '#1f2a4a', lite: '#4b6a9e', dark: '#0e1426' }];
// THE PAINTED FACE (build 321): a 1024 px tile (8 m: repeated 5x across a face) of carved stone SLABS (a 4 x 4 staggered course, 2 m each) -- every slab
// its own tone, laid in with soft BRUSH STROKES (lit from the top-left, shaded bottom-right), worn speckle, CRACKS (a few of them glowing), and the
// seams between slabs dark with a cyan / magenta glow line along some of them. Drawn wrapped, so it tiles with no seam.
function czPaint(F) { const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = Math.random, S = N / 4;
  const mix = (a, b, t) => { const A = new THREE.Color(a), B = new THREE.Color(b); return '#' + A.lerp(B, t).getHexString(); };
  const wrap = fn => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } };
  g.fillStyle = F.dark; g.fillRect(0, 0, N, N);
  const slabs = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) slabs.push([q * S + (r % 2) * S / 2, r * S]);
  for (const [x0, y0] of slabs) { const gap = 7, x = x0 + gap, y = y0 + gap, w = S - 2 * gap, h = S - 2 * gap, tone = R();
    wrap(() => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = mix(F.base, F.lite, tone * .5); g.fillRect(x, y, w, h);
      for (let k = 0; k < 140; k++) { const px = x + R() * w, py = y + R() * h, lt = (1 - (px - x) / w) * .5 + (1 - (py - y) / h) * .5; /* lit top-left */
        g.globalAlpha = .12 + R() * .22; const z = R(); g.fillStyle = z < .07 ? mix(F.lite, '#ff5ac8', .6) : z < .5 ? mix(F.base, F.lite, .2 + lt * 1.1) : mix(F.base, F.dark, (1 - lt) * .9);
        g.beginPath(); g.ellipse(px, py, 22 + R() * 60, 5 + R() * 12, (R() - .5) * .9, 0, 6.283); g.fill(); }
      g.globalAlpha = .5; g.fillStyle = mix(F.lite, '#ffffff', .25); g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h);     /* a lit lip on the carved edge */
      g.fillStyle = F.dark; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h);
      for (let k = 0; k < 160; k++) { g.globalAlpha = .1 + R() * .2; g.fillStyle = R() < .5 ? F.dark : F.lite; g.fillRect(x + R() * w, y + R() * h, 1 + R() * 3, 1 + R() * 3); } /* wear */
      g.restore(); }); }
  for (let k = 0; k < 7; k++) { const glow = k < 2; let px = R() * N, py = R() * N, a = R() * 6.283; const pts = [[px, py]];   /* cracks */
    for (let s = 0; s < 6 + R() * 8; s++) { a += (R() - .5) * 1.2; px += Math.cos(a) * (10 + R() * 22); py += Math.sin(a) * (10 + R() * 22); pts.push([px, py]); }
    wrap(() => { g.globalAlpha = glow ? .9 : .7; g.strokeStyle = glow ? F.col : F.dark; g.lineWidth = glow ? 2 : 2.5; g.shadowColor = F.col; g.shadowBlur = glow ? 10 : 0;
      g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(u, v) : g.moveTo(u, v)); g.stroke(); g.shadowBlur = 0; }); }
  wrap(() => { g.globalAlpha = .55; g.strokeStyle = F.col; g.lineWidth = 2; g.shadowColor = F.col; g.shadowBlur = 8;   /* glowing seams, some of them */
    for (const [x0, y0] of slabs) { if (R() < .45) { g.beginPath(); g.moveTo(x0, y0 + 2); g.lineTo(x0 + S, y0 + 2); g.stroke(); } if (R() < .35) { g.beginPath(); g.moveTo(x0 + 2, y0); g.lineTo(x0 + 2, y0 + S); g.stroke(); } }
    g.shadowBlur = 0; });
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.anisotropy = 8; return t; }
// each face's frame: x = tx, y = the face normal, z = tz (right-handed), so a face's playground is written once in (i, j, k) cells
const CZFR = CZFACES.map(f => { const n = new THREE.Vector3(...f.n), tx = Math.abs(n.y) > .5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); return { n, tx, tz: new THREE.Vector3().crossVectors(tx, n) }; });
function czWorld(F, x, y, z, out = new THREE.Vector3()) { return out.copy(CZ.c).addScaledVector(F.tx, x).addScaledVector(F.n, CZ.h + y).addScaledVector(F.tz, z); }
// (build 298, his: "bring the height back up a little now that it's fixed") CUBE FLOAT: LOW (297's feel) / MID / HIGH -- the planet's gravity (CZ.g, x the
// flat world's) and the edge lift (00b gravEdgeLift: x her speed, out along UP, once as she leaves the surface near an edge). The button top right.
const CZFLOAT = { LOW: { g: .72, lift: 0 }, MID: { g: .6, lift: .18 }, HIGH: { g: .5, lift: .25 } };
CZ.float = 'HIGH' /* (build 340, his standard) */; try { const v = localStorage.getItem('santa.cubeFloat'); if (CZFLOAT[v]) CZ.float = v; } catch (e) {}
function czFloat(k) { CZ.float = k; const F = CZFLOAT[k]; CZ.g = F.g; GF.rc.lift = F.lift; if (GF.kind === 'cube' && GF.cube.r > 0) GF.g = F.g;
  if (CZ.floatBtn) CZ.floatBtn.textContent = 'CUBE FLOAT ' + k; try { localStorage.setItem('santa.cubeFloat', k); } catch (e) {} }
// ---- the body (built once; the cells are rebuilt with every buildLevel)
function czBody() {
  const H = CZ.h, c = CZ.c;
  CZ.mats = CZFACES.map(f => new THREE.MeshStandardMaterial({ map: czPaint(f), roughness: .85, metalness: .05, emissive: new THREE.Color(f.base), emissiveIntensity: .25 }));
  const body = new THREE.Mesh(czRoundBox(H, CZ.r), CZ.mats); body.position.copy(c); body.receiveShadow = true; scene.add(body); CZ.body = body;
  STATIC.push({ min: c.clone().subScalar(H), max: c.clone().addScalar(H), m: null, cz: 1 });
  PJCZ.value.set(c.x, c.y, c.z, H); // the PJ block paint: 'up' = the face each block stands on (01_world pjMat)
  { const hi = H - CZ.r, e = hi + (CZ.r + .03) * Math.SQRT1_2, pts = []; /* (build 297) the glowing rims run along the middle of each rounded edge */
    for (const a of [0, 1, 2]) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const b = (a + 1) % 3, c2 = (a + 2) % 3, p0 = [0, 0, 0], p1 = [0, 0, 0];
      p0[a] = -hi; p1[a] = hi; p0[b] = p1[b] = s1 * e; p0[c2] = p1[c2] = s2 * e; pts.push(new THREE.Vector3(...p0), new THREE.Vector3(...p1)); }
    CZ.edges = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color(.6, 2.2, 2.6), toneMapped: false })); }
  CZ.edges.position.copy(c); scene.add(CZ.edges);
  // the switches + each face's rim bars (dim until its switch is lit)
  const ringG = new THREE.TorusGeometry(.85, .07, 8, 40), coreG = new THREE.OctahedronGeometry(.45), poleG = new THREE.CylinderGeometry(.04, .04, 1.4, 6), OFF = new THREE.Color(1.6, .25, .2);
  CZFR.forEach((F, f) => { const col = new THREE.Color(CZFACES[f].col), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.tx, F.n, F.tz));
    const g = new THREE.Group(); g.quaternion.copy(q); scene.add(g); const spin = new THREE.Group(); g.add(spin);
    const ringM = new THREE.MeshBasicMaterial({ color: OFF.clone(), toneMapped: false }), coreM = new THREE.MeshBasicMaterial({ color: OFF.clone().multiplyScalar(.7), toneMapped: false });
    const r1 = new THREE.Mesh(ringG, ringM), r2 = new THREE.Mesh(ringG, ringM); r1.rotation.x = Math.PI / 2; spin.add(r1, r2); const core = new THREE.Mesh(coreG, coreM); spin.add(core);
    const pole = new THREE.Mesh(poleG, new THREE.MeshBasicMaterial({ color: 0x334455 })); pole.position.y = -1.2; g.add(pole);
    const barM = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(.12), toneMapped: false }), bars = new THREE.Group(); bars.quaternion.copy(q); czWorld(F, 0, .03, 0, bars.position);
    const HB = H - CZ.r; /* (build 297) on the flat part, where the rounding starts */ for (const [x, z, w, d] of [[0, HB - .2, 2 * HB - .4, .22], [0, -HB + .2, 2 * HB - .4, .22], [HB - .2, 0, .22, 2 * HB - .4], [-HB + .2, 0, .22, 2 * HB - .4]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .06, d), barM); b.position.set(x, 0, z); bars.add(b); }
    scene.add(bars); CZ.sw.push({ f, g, spin, r2, core, ringM, coreM, barM, col, OFF, lit: false, t: 0 }); });
  const gt = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  CZ.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: new THREE.Color(.25, .9, 1.3), transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  CZ.halo.position.copy(c); CZ.halo.scale.setScalar(130); CZ.halo.renderOrder = -10; scene.add(CZ.halo);
  CZ.banner = document.createElement('div'); CZ.banner.textContent = 'CUBE POWERED';
  Object.assign(CZ.banner.style, { position: 'fixed', left: 0, right: 0, top: '28%', textAlign: 'center', color: '#fff', font: '900 40px system-ui, sans-serif', letterSpacing: '.3em', textShadow: '0 0 18px #36f4ff, 0 0 40px #ff3ab0', opacity: 0, transition: 'opacity .6s', pointerEvents: 'none', zIndex: 50 });
  document.body.appendChild(CZ.banner);
  CZ.count = document.createElement('div'); Object.assign(CZ.count.style, { position: 'fixed', left: '50%', top: 'calc(env(safe-area-inset-top) + 58px)', transform: 'translateX(-50%)', color: '#ffd0f0', font: '900 12px system-ui, sans-serif', letterSpacing: '.16em', textShadow: '0 0 6px #ff3ab0', pointerEvents: 'none', zIndex: 50 });
  CZ.count.textContent = 'CUBE SWITCHES 0 / 6'; document.body.appendChild(CZ.count);
  czFloat(CZ.float); czHud(false); /* (build 312, his: "everything goes in the debug menu") the FLOAT switch lives on the perf panel now (10_update) */
}
// (build 297) THE ROUNDED BODY: a box with its segments packed into the rounding (even steps of angle), each vertex pushed onto the rounded cube
// (the closest point on the inner box + r along the way out) -- the same shape the gravity field walks her on (00b gravRC)
function czRoundBox(H, r) { const hi = H - r, K = 8, M = 32, vals = [];
  for (let i = K; i >= 1; i--) vals.push(-hi - r * Math.tan(Math.PI / 4 * i / K));
  for (let i = 0; i <= M; i++) vals.push(-hi + 2 * hi * i / M);
  for (let i = 1; i <= K; i++) vals.push(hi + r * Math.tan(Math.PI / 4 * i / K));
  const N = vals.length - 1, g = new THREE.BoxGeometry(2 * H, 2 * H, 2 * H, N, N, N), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  const m = x => vals[Math.round((x + H) / (2 * H) * N)];
  for (let i = 0; i < p.count; i++) { v.set(m(p.getX(i)), m(p.getY(i)), m(p.getZ(i))); q.set(Math.max(-hi, Math.min(hi, v.x)), Math.max(-hi, Math.min(hi, v.y)), Math.max(-hi, Math.min(hi, v.z)));
    const d = v.sub(q); if (d.lengthSq() < 1e-12) d.set(n.getX(i), n.getY(i), n.getZ(i)); d.normalize(); n.setXYZ(i, d.x, d.y, d.z); d.multiplyScalar(r).add(q); p.setXYZ(i, d.x, d.y, d.z); }
  p.needsUpdate = n.needsUpdate = true; g.computeBoundingSphere(); return g; }
// ---- the playgrounds: written per face in local cells (i, k across, j up), each solid cell added to the world as a normal PJ cell
function czFaces() { if (CZ.bare) return; /* ?sb=puzzles: bare faces for the puzzle stages (05h) */
  const CELLS = [];
  CZFR.forEach((F, f) => { let sid = nextSid++; const rot = f % 4, flip = f >= 3 ? -1 : 1, grid = new Map();
    const put = (i, j, k, st) => { let a = i, b = k; if (flip < 0) a = -a - 1; for (let r = 0; r < rot; r++) [a, b] = [-b - 1, a]; grid.set(a + ',' + j + ',' + b, [a, j, b, st, sid]); };
    const T = (i, k, w, d) => { let a = [i, k, i + w - 1, k + d - 1]; if (flip < 0) a = [-a[2] - 1, a[1], -a[0] - 1, a[3]]; for (let r = 0; r < rot; r++) a = [-a[3] - 1, a[0], -a[1] - 1, a[2]];
      return [Math.min(a[0], a[2]), Math.min(a[1], a[3]), Math.abs(a[2] - a[0]) + 1, Math.abs(a[3] - a[1]) + 1]; };
    // a block by role (in the un-turned layout; put() turns each cell): corners PILLARS, top course TRIM (or ROOF / HAZARD rim), bottom FOUNDATION, glass bands
    const B = (i0, k0, w, d, h, o = {}) => { sid = nextSid++; for (let i = i0; i < i0 + w; i++) for (let k = k0; k < k0 + d; k++) for (let j = 0; j < h; j++) {
      const eI = i === i0 || i === i0 + w - 1, eK = k === k0 || k === k0 + d - 1, corner = eI && eK, top = j === h - 1; let st = 0;
      if (j === 0 && h > 2) st = 5; if (o.glass && !corner && (eI || eK) && j > 1 && j < h - 2 && ((eI ? k : i) % 3 !== 0)) st = 4;
      if (corner && h > 2 && !top) st = 1; if (top) st = o.roof ? 3 : (o.hazard && (eI || eK) ? 10 : 2);
      put(i, j, k, st); } };
    sid = nextSid++; for (let s = 0; s < 3; s++) for (let r = 0; r < 2; r++) for (let w = 0; w < 4; w++) for (let j = 0; j <= s; j++) put(-18 + s * 2 + r, j, -27 + w, j === s ? (w === 0 || w === 3 ? 2 : 3) : 0); // 3 steps up
    B(-12, -29, 8, 8, 3, { hazard: 1 });          // platform A: 1.5 m, a hazard rim
    B(2, -29, 8, 8, 4);                           // platform B: 2 m, past a 3 m gap
    B(4, -21, 6, 6, 9, { roof: 1, glass: 1 });    // the TOWER: 4.5 m, glass walls, a yellow roof; its switch floats over it
    { const [a, b, w, d] = T(4, -21, 6, 6); CZ.sw[f].g.position.copy(czWorld(F, (a + w / 2) * CELL, 9 * CELL + 1.9, (b + d / 2) * CELL)); CZ.sw[f].home = CZ.sw[f].g.position.clone(); }
    B(-20, -6, 16, 1, 2); B(6, 4, 1, 14, 2); B(-14, 12, 12, 1, 2); B(14, -8, 10, 1, 2);   // low walls (1 m)
    B(-28, 20, 1, 10, 3, { glass: 1 });           // a 1.5 m glass wall
    B(18, 18, 4, 4, 2); B(22, 22, 4, 4, 4); B(26, 26, 4, 4, 6);   // a staircase of blocks in the far corner (1, 2, 3 m)
    const W = new THREE.Vector3();
    for (const [i, j, k, st, s] of grid.values()) { czWorld(F, (i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL, W); const fam = 'pj' + st;
      CELLS.push([Math.floor(W.x / CELL), Math.floor(W.y / CELL), Math.floor(W.z / CELL), FAMCOL[fam] ?? 0x56525e, s, fam]); } });
  for (const a of CELLS) addCell(...a);
  for (const a of CELLS) { const cl = cells.get(key(a[0], a[1], a[2])); if (cl) cl.anchored = true; } // held to the cube, whichever way is down
}
// called at the end of buildLevel's cells (recording on, so they regrow), and once more for the body
function cubeZoneBuild() { if (!CZ.on) return; if (!CZ.built) { CZ.built = true; czBody(); } czFaces(); hiveCubeRegrow(); /* (build 328) a level restart regrows the cube's hives (05d) */ }
// PLAY: she arrives on the top face (her own portal stays back home), the field turns CUBE
function cubeZoneEnter() { orbEnter(); if (!CZ.on) return; const P = player;
  P.pos.copy(CZ.c).add(new THREE.Vector3(-4, CZ.h, 2)); P.vel.set(0, 0, 0); P.yaw = Math.PI;
  gravSet('cube', { c: CZ.c, h: CZ.h, g: CZ.g, r: CZ.r }, P.pos); // (build 244) the planet's gravity: CZ.g of the flat world's camLook.set(P.pos.x, P.pos.y + 1, P.pos.z); camPos.copy(camLook);
  for (let q = 0; q < CZ.flyers; q++) { const a = q / CZ.flyers * 6.283, x = CZ.c.x + Math.sin(a) * 9, z = CZ.c.z + Math.cos(a) * 9; czFlyer(x, z); } }
function czFlyer(x, z) { const h = [x, z]; h.cz = 1; spawnFlyer(x, z, h); czFlyFix(h, 0); }   // (the model may still be loading: spawnFlyer queues it)
function czFlyFix(h, n) { const F = flyers.find(f => f.home === h); if (!F) { if (n < 80) setTimeout(() => czFlyFix(h, n + 1), 250); return; }   // lift it to the cube's top face
  F.root.position.y = CZ.c.y + CZ.h + F.alt; F.G.pos.y = F.root.position.y; F.homeW = new THREE.Vector3(h[0], CZ.c.y + CZ.h, h[1]); }
// a bullet at p: a switch it touches lights
function cubeShot(p) { if (!CZ.on) return false; for (const s of CZ.sw) if (!s.lit && s.g.position.distanceTo(p) < 1.1) { czLight(s); return true; } return false; }
function czLight(s) { if (s.lit) return; s.lit = true; s.t = 0; CZ.lit++;
  s.ringM.color.copy(s.col).multiplyScalar(2.6); s.coreM.color.setRGB(2.4, 2.4, 2.4); s.barM.color.copy(s.col).multiplyScalar(3);
  sfxSet('powerup', .7, .9 + CZ.lit * .08, 1 + CZ.lit * .08);
  for (let q = 0; q < 22; q++) puff(s.g.position.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 7)), rand(.25, .5), .06, .02, 0xffffff, s.col.getHex(), true, 1, 1.5);
  CZ.count.textContent = CZ.lit === 6 ? 'ALL CUBE SWITCHES LIT' : `CUBE SWITCHES ${CZ.lit} / 6`;
  if (CZ.lit === 6) { CZ.powered = true; CZ.pT = 0; sfxSet('powerup', 1, .5, .55); sfxSet('boom', .5, .6, .7); shake = Math.max(shake, .35); CZ.banner.style.opacity = 1; setTimeout(() => CZ.banner.style.opacity = 0, 3500); window.CUBE_POWERED = true; } }
function czHud(show) { const d = show ? '' : 'none'; for (const el of [CZ.count]) if (el && el.style.display !== d) el.style.display = d; } /* (build 311, his: "what is this FLOAT MID button just floating on the screen" -- it showed over the title) */
function cubeZoneTick(dt) { orbTick(dt); czHud(!!(CZ.on && CZ.built && !selecting)); if (!CZ.on || !CZ.built) return; const now = clock;
  for (const s of CZ.sw) { s.spin.rotation.y += dt * (s.lit ? 2.4 : .9); s.r2.rotation.x = Math.sin(now * 1.3 + s.f) * .6; s.spin.position.y = Math.sin(now * 2 + s.f) * .12;
    if (s.lit) { s.t += dt; s.core.scale.setScalar(1 + 2 * Math.exp(-s.t * 3)); } else s.coreM.color.copy(s.OFF).multiplyScalar(.5 + .4 * Math.sin(now * 5 + s.f)); }
  if (CZ.powered) { CZ.pT += dt; const t = CZ.pT, k = Math.min(1, t / 1.5); CZ.halo.material.opacity = k * (.4 + .1 * Math.sin(t * 3));
    for (const m of CZ.mats) m.emissiveIntensity = .06 + k * (.35 + .1 * Math.sin(t * 4)); CZ.edges.material.color.setRGB(.6 + k * 2, 2.2 + k * 1.2, 2.6 + k); } }
window.CZ = CZ; // (debug) CZ.sw.forEach(czLight) from the console powers the cube

// ---------------------------------------------------------------- (build 3xx) GRAVITY BODIES, step 1: ?sb=orbit -- the flat world + ONE small cube floating
// above it, with its own pull (00b gravOrbit). A LAUNCHER PAD beside it throws her up into its influence; the cube captures her and she turns onto it;
// jetpack down off its bottom (or fall from its lower sides) into the world's pull and she turns back upright and lands. The same painted rounded body
// as the cube zone (czRoundBox / czPaint), 14 m. Numbers on ORB / GF.orb.
const ORB = { on: /[?&]sb=orbit\b/.test(location.search), g: .95, h: 7, r: 1.5, at: [0, 40, -78], cubes: [[0, 40, -78], [15, 60, -78]], /* (step 2) A, and B up + across: their nearest faces ~10 m apart */ pad: [12, -78], padV: 40, padH: 2.5, built: false };
function orbEnter() { if (!ORB.on) return; const P = player, c = new THREE.Vector3(...ORB.at);
  if (!ORB.built) { ORB.built = true;
    const mats = CZFACES.map(f => new THREE.MeshStandardMaterial({ map: czPaint(f), roughness: .85, metalness: .05, emissive: new THREE.Color(f.base), emissiveIntensity: .25 }));
    mats.forEach(m => m.map.repeat.set(1.75, 1.75));
    const geo = czRoundBox(ORB.h, ORB.r); ORB.bodies = ORB.cubes.map(a => { const cc = new THREE.Vector3(...a), body = new THREE.Mesh(geo, mats); body.position.copy(cc); body.castShadow = body.receiveShadow = true; scene.add(body);
      STATIC.push({ min: cc.clone().subScalar(ORB.h), max: cc.clone().addScalar(ORB.h), m: null, cz: 1, czI: ORB.cubes.indexOf(a) });   /* bullets / rockets / enemies stop on it; she skips it while it owns her */
      return { c: cc, h: ORB.h, r: ORB.r, mesh: body }; });
    const pad = new THREE.Group(); pad.position.set(ORB.pad[0], .02, ORB.pad[1]); scene.add(pad); ORB.padG = pad;
    const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.4, 2.8), toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, .08, 8, 40), ringM); ring.rotation.x = Math.PI / 2; pad.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), new THREE.MeshBasicMaterial({ color: 0xff3ab0, transparent: true, opacity: .35, toneMapped: false })); disc.rotation.x = -Math.PI / 2; pad.add(disc); ORB.ring = ring; }
  GF.cube.c.copy(c); GF.cube.h = ORB.h; GF.cube.r = ORB.r; GF.hs = ORB.h; GF.g = ORB.g; GF.rc.lift = 0; /* (build 6xx, his: 'particularly floaty') the small cubes: near-world gravity, no edge lift -- not the cube zone's FLOAT */
  GF.orb = { bodies: ORB.bodies, ws: [], own: 'world', y0: 0, ceil: 26, band: 12, R: 10, B: 5, gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: P.pos.clone() };
  // (his on 879, GRAVITY ORBIT: "I cannot find the cubes for the life of me... I don't think they're here") selGo drops her at the start PORTAL, ~80 m from
  // the cubes and with them 40-60 m up behind the city. Now: she starts beside the launcher pad facing it and the cubes, the camera beat frames them (05n
  // sbReveal, once the loader is gone), a beam + hoops stand up from the pad to cube A, and the map shows them (a HIVE.live entry: kind 'gcube', 11b)
  if (!ORB.placed) { ORB.placed = true; const px = ORB.pad[0] + 2, pz = ORB.pad[1] + 9; P.pos.set(px, 0, pz); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(c.x - px, c.z - pz); GF.orb.home.copy(P.pos);
    if (typeof sbReveal === 'function') sbReveal(new THREE.Vector3((ORB.cubes[0][0] + ORB.cubes[1][0]) / 2, (ORB.cubes[0][1] + ORB.cubes[1][1]) / 2, ORB.cubes[0][2]));
    const pad = ORB.padG, d = c.clone().setY(c.y - ORB.h).sub(pad.position), len = d.length() - 1, bg = new THREE.Group(); bg.position.y = .3; bg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); pad.add(bg); ORB.beamG = bg;
    const add = c3 => ({ color: new THREE.Color(...c3), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    bg.add(new THREE.Mesh(new THREE.CylinderGeometry(.35, 1.0, len, 12, 1, true).translate(0, len / 2, 0), new THREE.MeshBasicMaterial({ ...add([.3, 1.4, 1.7]), opacity: .14 })));
    ORB.hoops = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.1, .06, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ ...add([.5, 2.4, 2.8]), opacity: .9 })); bg.add(m); return m; }); ORB.beamLen = len;
    const big = new THREE.Mesh(new THREE.TorusGeometry(2.2, .07, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.6), toneMapped: false })); big.rotation.x = Math.PI / 2; pad.add(big);
    try { MAPKC.gcube = '#36f4ff'; HIVE.live.push({ D: { id: 'orbit', kind: 'gcube', style: 'orbit' }, M: { open: false }, style: 'orbit', hubs: [], c: c.clone(), awake: true, t: 0, bst: 'sealed', blown: false, B: { alive: true }, tick: null }); } catch (e) {} }
  window.ORB = ORB; }
function orbTick(dt) { if (!ORB.on || !ORB.built) return; const P = player; ORB.ring.rotation.z += dt * 2; if (ORB.hoops) ORB.hoops.forEach((m, k) => { const u = (clock * .35 + k / 4) % 1; m.position.y = u * ORB.beamLen; m.material.opacity = .9 * Math.sin(Math.PI * u); m.scale.setScalar(1 - .5 * u); }); /* (879 fix) hoops streaming up the beam to the cube */
  if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5); /* (build 6xx) the sandbox has no fuel pickups: the jetpack (escape / hop) refills while she stands, on the ground or a cube */
  if (GF.kind === 'flat' && P.grounded && Math.hypot(P.pos.x - ORB.pad[0], P.pos.z - ORB.pad[1]) < 1.3 && P.pos.y < ORB.padH) {   /* THE LAUNCHER: up + toward the cube */
    const c = GF.cube.c, dx = c.x + ORB.h + 3.5 - P.pos.x, dz = c.z - P.pos.z, t = ORB.padV / GRAV; P.vel.set(dx / (2 * t), ORB.padV, dz / (2 * t)); P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 0;
    sfxLaunch(); for (let q = 0; q < 14; q++) puff(new THREE.Vector3(P.pos.x + rand(-.5, .5), .1, P.pos.z + rand(-.5, .5)), new THREE.Vector3(rand(-1, 1), rand(4, 9), rand(-1, 1)), rand(.2, .4), .08, .02, 0xeafff6, 0x50ffc0, true, 1, 1.5); } }
// (build 742) the AIM TARGETS (09 aimRegister): an unlit cube switch is an objective
setTimeout(() => aimRegister(2, 'cubeswitch', add => { if (!CZ.on || !CZ.built) return; for (const s of CZ.sw) if (!s.lit) add(() => s.g.position.clone(), 1, null); }), 0);
