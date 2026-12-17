// ---------------------------------------------------------------- CRANE: THE LOOK (build 202, the LOOK worker's file)
// (his, Dec 1: "I wanna spend time making things look good before we just populate the world with really low poly shitty crappy design stuff")
// craneBuild(o) returns a THREE.Group with NAMED parts the play file drives:
//   mast (Group: mast_0.. sections + the mast head), slew (Group, turns on the mast top), jib (Group: jib_0, jib_1 + counter-jib), counter
//   (the stacked weights), cab, head (the tower head / A-frame + pendant ties), trolley (slides along the jib, local +Z), cable, hook
// o = { h: mast height m, jib: jib length m, style: 'neon' | 'works' | 'violet', lod: 0 near / 1 far }. No random draws: lod 1 is the same frame, coarser.
// CABLE: a unit-length strand pair CENTRED on its origin (y -.5..+.5): for a hang of L metres set cable.scale.y = L and cable.position.y =
//   CRANE.cableTop - L / 2, and put the hook at CRANE.cableTop - L (the default build hangs CRANE.hang m).
// Every breakable chunk lists itself in g.userData.chunks = [{ m, hp }] so the play file can shoot pieces off.
// THE LOOK: one structure = one PJ block style, parts by ROLE (his modular sheet, images/reference/pj_modular_building.png): the mast's four
// corner chords are PILLARS (cyan light strip, a collar every 2 m), the jib + counter-jib chords are unbroken magenta TRIM bands, the decks
// and caps are the yellow ROOF course, the cab is GLASS, the winch house VENTS + TECH, the weights FOUNDATION stone + HAZARD; the lattice
// bracing is painted yellow steel, the pendant ties are thin cyan light lines, red beacons blink on the head, the jib tip and the weights.
// ONE material for every crane (the PJ paint, its style per VERTEX + local-space pattern so nothing crawls while it slews): one shader
// compile, no lights, one draw per part. Static geometry merges per part; identical cranes share their geometry.
const CRANE = { cell: .5, chordCell: 2, cableTop: -.55, hang: 8, glow: { cy: [.25, .95, 1], mg: [1, .18, .75], red: [1, .12, .1], warm: [1, .55, .18], tie: [.12, .5, .6] } };
const CRANE_STY = {
  neon:   { paint: 0xd9a01e, steel: 0x34323c, chord: 1, trim: 2, acc: 8 },
  works:  { paint: 0xe0a419, steel: 0x2e3036, chord: 1, trim: 10, acc: 7 },
  violet: { paint: 0x7a4a86, steel: 0x302c3a, chord: 1, trim: 2, acc: 9 } };
let CRANE_M = null; const CRANE_GEO = new Map();
function craneMat() { // the PJ paint (01_world pjMat) with the style read per VERTEX (aSt) and the pattern in LOCAL space
  if (CRANE_M) return CRANE_M; const m = pjMat(0), prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { prev(sh, r);
    sh.vertexShader = 'attribute float aSt; attribute vec3 aCC; varying float vSt; varying vec3 vCC;\n' + sh.vertexShader.replace('vPW = (modelMatrix * pw).xyz;', 'vPW = pw.xyz; vSt = aSt; vCC = aCC;');
    sh.fragmentShader = 'varying float vSt; varying vec3 vCC;\n' + sh.fragmentShader.replace('pjPaint(uStyle, vPU, vPT, vPW, pc, pjG);', `
      if (vSt > 19.5) { vec2 q = abs(fract(vPU) - .5); float e = .5 - max(q.x, q.y), wr = texture2D(uPJGrain, vPU * .37 + vPW.xz * .21 + vPW.y * .13).r;
        pc = vCC * (.78 + .4 * wr) * mix(.55, 1., smoothstep(.0, .05, e)); pjG = vec3(0.);   /* 20 painted steel: wear + panel seams */
        if (vSt > 20.5) { float bl = vSt > 21.5 ? .15 + .85 * step(.55, fract(uGT * .8 + vPW.y * .031 + vPW.z * .017)) : 1.; pjG = vCC * bl; pc = mix(pc, vCC, .7); } }   /* 21 light, 22 beacon */
      else pjPaint(vSt, fract(vPU), vPT, vPW, pc, pjG);`); };
  m.customProgramCacheKey = () => 'crane1'; return CRANE_M = m; }
function craneAcc() { // collects tagged geometry for one mesh
  const A = [], C = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
  const tag = (gg, st, col, bev) => { const n = gg.attributes.position.count, S = new Float32Array(n), K = new Float32Array(n * 3);
    if (Array.isArray(col)) C.setRGB(col[0], col[1], col[2]); else C.setHex(col);
    for (let i = 0; i < n; i++) { S[i] = st; K[i * 3] = C.r; K[i * 3 + 1] = C.g; K[i * 3 + 2] = C.b; }
    gg.setAttribute('aSt', new THREE.BufferAttribute(S, 1)); gg.setAttribute('aCC', new THREE.BufferAttribute(K, 3));
    if (bev) bevTag(gg); else { gg.setAttribute('aBoxC', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); gg.setAttribute('aBoxH', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); }
    A.push(gg); return gg; };
  const cells = (gg, sx, sy, sz, cu) => { // a box's per-face uv counts .5 m CELLS (the paint fract()s them): patterns tile, nothing stretches
    const c = Array.isArray(cu) ? cu : [cu, cu, cu], N = [Math.max(1, Math.round(sx / c[0])), Math.max(1, Math.round(sy / c[1])), Math.max(1, Math.round(sz / c[2]))];
    const uv = gg.attributes.uv, F = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]]; // px nx py ny pz nz: (u axis, v axis)
    const sw = sz > sx * 1.5; // a long-in-Z box: its top + bottom cells turn so a band runs ALONG it (an unbroken trim line, not dashes)
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, a = uv.getX(i) * N[F[f][0]], b = uv.getY(i) * N[F[f][1]];
      if (sw && (f === 2 || f === 3)) uv.setXY(i, uv.getY(i) * N[2], uv.getX(i) * N[0]); else uv.setXY(i, a, b); } };
  return {
    A,
    box(cx, cy, cz, sx, sy, sz, st, col = 0xffffff, cu = CRANE.cell) { const gg = new THREE.BoxGeometry(sx, sy, sz); cells(gg, sx, sy, sz, cu); gg.translate(cx, cy, cz); return tag(gg, st, col, true); },
    beam(a, b, t, st, col = 0xffffff, cu = CRANE.cell, spin = 0) { _d.subVectors(b, a); const L = _d.length(); if (L < 1e-3) return;
      const gg = new THREE.BoxGeometry(t, L, t); cells(gg, t, L, t, cu); if (spin) gg.rotateY(spin);
      _q.setFromUnitVectors(up, _d.normalize()); gg.applyQuaternion(_q); gg.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return tag(gg, st, col, false); },
    geo(gg, st, col = 0xffffff, bev = false) { return tag(gg, st, col, bev); },
    merge() { return A.length ? mergeGeometries(A) : null; } }; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function craneGeo(h, jl, sty, lod) { // -> { part: BufferGeometry }, all in part-local space
  const S = CRANE_STY[sty] || CRANE_STY.neon, P = S.paint, D = S.steel, G = CRANE.glow, far = lod > 0, out = {}, mk = n => out[n] = out[n] || craneAcc();
  const R = 1.0, ct = .38, bt = far ? .22 : .13, sec = far ? 7.5 : 2.5, cu = CRANE.chordCell;
  // ---- MAST: a foundation plinth, four PILLAR chords, yellow K-bracing; split into ~10 m sections (mast_0..) so pieces can be shot off
  const base = mk('mast_base');
  base.box(0, .5, 0, 5.2, 1, 5.2, 5); base.box(0, 1.12, 0, 5.4, .24, 5.4, 3);
  if (!far) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { base.box(sx * 2.3, 1.55, sz * 2.3, .5, .7, .5, S.chord); base.box(sx * 2.3, 1.98, sz * 2.3, .6, .16, .6, 3); base.box(sx * 2.62, .62, sz * 2.62, .1, .1, .1, 22, G.red); }
    for (const [sx, sz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) base.box(sx * 2.61, .62, sz * 2.61, ry ? .04 : 3.2, .09, ry ? 3.2 : .04, 21, G.mg); }
  const y0 = 1.24, yTop = h - 1.1, nSec = Math.max(1, Math.round((yTop - y0) / 10));
  const secOf = y => Math.min(nSec - 1, Math.floor((y - y0) / ((yTop - y0) / nSec)));
  for (let s = 0; s < nSec; s++) { const a = y0 + (yTop - y0) * s / nSec, b = y0 + (yTop - y0) * (s + 1) / nSec, M = mk('mast_' + s);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * R, (a + b) / 2, sz * R, ct, b - a, ct, S.chord, 0xffffff, [.5, cu, .5]); }
  const nB = Math.max(2, Math.round((yTop - y0) / sec)), dy = (yTop - y0) / nB, fr = R - ct * .3;
  for (let i = 0; i < nB; i++) { const ya = y0 + i * dy, yb = ya + dy, M = mk('mast_' + secOf(ya + dy * .5));
    for (let f = 0; f < 4; f++) { const c = Math.cos(f * Math.PI / 2), sn = Math.sin(f * Math.PI / 2), P0 = (u, y) => V3(c * fr - sn * u, y, sn * fr + c * u); // face f: normal (c, 0, sn)
      M.beam(P0(-R, ya + .05), P0(R, ya + .05), bt, 20, P);
      if (far) { M.beam(P0(-R, ya), P0(R, yb), bt, 20, P); M.beam(P0(R, ya), P0(-R, yb), bt, 20, P); }
      else { const dir = (i + f) & 1 ? 1 : -1; M.beam(P0(-R * dir, ya + .05), P0(R * dir, yb - .05), bt, 20, P, CRANE.cell, Math.PI / 4); } } }
  // the mast head: a stone collar with an unbroken magenta TRIM band, then the slewing ring and its light ring
  const MH = mk('mast_' + (nSec - 1));
  MH.box(0, yTop + .3, 0, 2.6, .6, 2.6, 0); MH.box(0, yTop + .75, 0, 2.75, .3, 2.75, S.trim); MH.box(0, yTop + .97, 0, 2.6, .14, 2.6, 3);
  if (!far) { const ring = new THREE.CylinderGeometry(1.45, 1.45, .12, 20, 1, true); ring.translate(0, h - .04, 0); MH.geo(ring, 21, G.cy); }
  // ---- SLEW: the turntable deck (stone core + yellow roof course)
  const SL = mk('slew_body'); SL.box(0, .22, 0, 3.2, .44, 3.6, 0); SL.box(0, .55, 0, 3.35, .22, 3.75, 3);
  if (!far) { const r = new THREE.CylinderGeometry(1.5, 1.5, .1, 20, 1, true); r.translate(0, .02, 0); SL.geo(r, 20, D); }
  // ---- HEAD (the tower head): four cyan-strip legs converge to the apex; a tech cap, an antenna, blinking beacons; the pendant TIES
  const HD = mk('head'), ay = far ? 7.4 : 7.6, lg = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of lg) HD.beam(V3(sx * .95, .66, sz * .95), V3(sx * .2, ay, sz * .2), far ? .32 : .3, S.chord, 0xffffff, 1);
  if (!far) for (const yy of [2.6, 4.8]) { const k = 1 - (yy - .66) / (ay - .66), w = .2 + (.95 - .2) * k;
    for (let f = 0; f < 4; f++) { const [ax, az] = lg[f], [bx, bz] = lg[(f + 1) % 4]; HD.beam(V3(ax * w, yy, az * w), V3(bx * w, yy, bz * w), .12, 20, P); } }
  HD.box(0, ay + .35, 0, 1.1, .7, 1.1, S.acc); HD.box(0, ay + .76, 0, 1.25, .16, 1.25, 3); HD.box(0, ay - .05, 0, 1.2, .12, 1.2, S.trim);
  if (!far) { HD.beam(V3(.25, ay + .8, .25), V3(.25, ay + 2.1, .25), .06, 20, D); HD.box(.25, ay + 2.15, .25, .14, .14, .14, 22, G.red); HD.box(-.35, ay + .93, -.35, .18, .18, .18, 22, G.red); }
  const cl = Math.max(7, jl * .38), tieJ = jl * .62, jy = .76, jtop = z => jy + (z > jl - 3 ? .5 + 1.0 * (jl - z) / 3 : 1.5);
  const tw = far ? .09 : .055;
  for (const sx of [-1, 1]) { HD.beam(V3(sx * .14, ay + .1, .2), V3(sx * .14, jtop(tieJ) + .05, tieJ), tw, 21, G.tie); HD.beam(V3(sx * .14, ay + .1, -.2), V3(sx * .55, 1.55, -cl + 1.2), tw, 21, G.tie); }
  // ---- JIB: a triangular truss -- two bottom chords (the trolley rails) + a top chord as unbroken TRIM bands, Warren bracing in yellow steel
  const z0 = 1.5, half = (z0 + jl) / 2, js = z => mk(z < half ? 'jib_0' : 'jib_1'), jw = .78, pt = far ? 6 : 2;
  for (const sx of [-1, 1]) { mk('jib_0').box(sx * jw, jy, (z0 + half) / 2, .32, .32, half - z0, S.trim, 0xffffff, [.5, .5, cu]); mk('jib_1').box(sx * jw, jy, (half + jl) / 2, .32, .32, jl - half, S.trim, 0xffffff, [.5, .5, cu]); }
  { const tz = jl - 3; mk('jib_0').box(0, jy + 1.5, (z0 + half) / 2, .28, .28, half - z0, S.trim, 0xffffff, [.5, .5, cu]); mk('jib_1').box(0, jy + 1.5, (half + tz) / 2, .28, .28, tz - half, S.trim, 0xffffff, [.5, .5, cu]);
    mk('jib_1').beam(V3(0, jy + 1.5, tz), V3(0, jy + .5, jl), .28, S.trim, 0xffffff, 1); }
  const nP = Math.max(2, Math.round((jl - z0) / pt)), pz = (jl - z0) / nP;
  for (let i = 0; i < nP; i++) { const za = z0 + i * pz, zm = za + pz / 2, zb = za + pz, J = js(zm), t = far ? .2 : .12;
    J.beam(V3(-jw, jy - .02, za), V3(jw, jy - .02, za), t, 20, P);
    for (const sx of [-1, 1]) { J.beam(V3(sx * jw, jy + .1, za), V3(0, jtop(zm) - .1, zm), t, 20, P, CRANE.cell, Math.PI / 4); J.beam(V3(0, jtop(zm) - .1, zm), V3(sx * jw, jy + .1, zb), t, 20, P, CRANE.cell, Math.PI / 4); } }
  { const J0 = mk('jib_0'), J1 = mk('jib_1'); J0.box(0, jy + .2, z0 - .05, 2.0, 1.0, .5, 0); J0.box(0, jy + .78, z0 - .05, 2.1, .18, .6, 3);
    J1.box(0, jy + .15, jl + .1, 1.9, .7, .5, S.acc); J1.box(0, jy + .58, jl + .1, 2.0, .16, .6, 3);
    if (!far) { J1.box(-.6, jy - .26, jl + .2, .16, .16, .16, 22, G.red); J1.box(.6, jy - .26, jl + .2, .16, .16, .16, 22, G.red);
    } }
  // ---- COUNTER-JIB: two TRIM chords, a grating deck, railings with a cyan handrail light, the winch house (VENT + TECH)
  const CJ = mk('cjib'), cw = 1.0;
  for (const sx of [-1, 1]) CJ.box(sx * cw, jy, -(1.4 + cl) / 2, .32, .36, cl - 1.4, S.trim, 0xffffff, [.5, .5, cu]);
  CJ.box(0, jy + .2, -(1.4 + cl) / 2, 1.8, .08, cl - 1.4, 20, D, [.5, .5, .5]);
  if (!far) { for (let z = -1.6; z > -cl; z -= 1.6) { CJ.beam(V3(-cw, jy - .1, z), V3(cw, jy - .1, z), .12, 20, P); for (const sx of [-1, 1]) CJ.beam(V3(sx * 1.12, jy + .2, z), V3(sx * 1.12, jy + 1.15, z), .07, 20, D); }
    for (const sx of [-1, 1]) { CJ.box(sx * 1.12, jy + 1.17, -(1.4 + cl) / 2, .07, .07, cl - 1.4, 20, P); CJ.box(sx * 1.12, jy + .7, -(1.4 + cl) / 2, .03, .04, cl - 1.4, 21, G.cy); } }
  if (!far) for (const sx of [-1, 1]) { const x = sx * 1.2, zc = -(1.4 + cl) / 2 - .4, sl = Math.min(4.2, cl - 3.2);   // the SIGN boards: his banner's glowing down-triangle
    CJ.box(x, jy + 1.05, zc, .08, 1.0, sl, 20, D, [.5, .5, .5]); CJ.box(x, jy + 1.6, zc, .1, .1, sl + .1, 3); CJ.box(x, jy + .5, zc, .1, .1, sl + .1, 3);
    const xo = x + sx * .06, tri = [V3(xo, jy + 1.42, zc - .45), V3(xo, jy + 1.42, zc + .45), V3(xo, jy + .66, zc)];
    for (let i = 0; i < 3; i++) CJ.beam(tri[i], tri[(i + 1) % 3], .05, 21, G.mg);
    for (const d of [-1, 1]) CJ.box(xo, jy + 1.04, zc + d * (sl / 2 - .55), .03, .05, .8, 21, G.cy); }
  { const hz = -1.6 - 1.2; CJ.box(0, jy + 1.0, hz, 1.5, 1.4, 2.2, 7); CJ.box(.77, jy + .95, hz, .06, .9, 1.2, 8); CJ.box(0, jy + 1.78, hz, 1.65, .16, 2.35, 3);
    if (!far) { const dr = new THREE.CylinderGeometry(.42, .42, 1.3, 12); dr.rotateZ(Math.PI / 2); dr.translate(0, jy + .72, hz - 1.75); CJ.geo(dr, 20, D); } }
  // ---- COUNTER: the stacked weights at the tail (FOUNDATION slabs, a HAZARD slab on top, a yellow cap, red corner beacons)
  const CW = mk('counter'), wz = -cl + .6;
  for (let i = 0; i < 4; i++) CW.box(0, -1.9 + i * .9 + .42, wz, 2.6, .84, 1.0, i === 3 ? 10 : 5);
  CW.box(0, 1.78, wz, 2.75, .22, 1.12, 3);
  if (!far) { CW.box(1.4, 1.95, wz - .45, .14, .14, .14, 22, G.red); CW.box(-1.4, 1.95, wz - .45, .14, .14, .14, 22, G.red); for (let i = 1; i < 4; i++) CW.box(0, -1.9 + i * .9 - .03, wz, 2.66, .05, 1.06, 21, G.mg); }   // magenta seams wrap the stack
  // ---- CAB: hung off the deck beside the jib root -- GLASS walls (cyan-lit), a raked windscreen, a TECH back, a TRIM band, a yellow roof
  const CB = mk('cab'), cx = 2.35, cy0 = -1.0, cz = 1.0;
  CB.box(cx, cy0 + .15, cz, 1.9, .3, 2.2, 5);
  if (far) CB.box(cx, cy0 + 1.25, cz, 1.8, 1.9, 2.0, 4);
  else { CB.box(cx + .86, cy0 + 1.2, cz - .15, .14, 1.8, 1.8, 4); CB.box(cx - .86, cy0 + 1.2, cz - .15, .14, 1.8, 1.8, 4); CB.box(cx, cy0 + 1.2, cz - 1.03, 1.86, 1.8, .14, S.acc);
    const ws = new THREE.BoxGeometry(1.6, 1.85, .12); { const uv = ws.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 4); }
    ws.rotateX(-.32); ws.translate(cx, cy0 + 1.18, cz + .92); CB.geo(ws, 4);
    for (const sx of [-1, 1]) CB.box(cx + sx * .88, cy0 + 1.2, cz + .78, .2, 1.85, .2, S.chord); }
  CB.box(cx, cy0 + 2.2, cz, 2.0, .22, 2.3, S.trim); CB.box(cx, cy0 + 2.42, cz - .05, 2.1, .22, 2.45, 3);
  if (!far) { CB.box(cx, cy0 + 2.07, cz + 1.16, 1.5, .04, .04, 21, G.warm); for (const sx of [-1, 1]) CB.box(cx + sx * .62, cy0 + .5, cz + 1.12, .2, .1, .05, 21, G.cy);
    CB.beam(V3(cx - .9, cy0 + 2.3, cz - .7), V3(1.2, .4, cz - .7), .18, 20, D); CB.beam(V3(cx - .9, cy0 + .4, cz - .7), V3(1.3, .1, cz - .2), .14, 20, P); }
  // ---- TROLLEY (origin on the rails' underside), its sheaves; CABLE (unit, centred); HOOK block (hazard + cyan ring + the hook)
  const TR = mk('trolley');
  TR.box(0, -.3, 0, 1.6, .42, 1.3, 0); TR.box(0, -.04, 0, 1.75, .16, 1.42, 3);
  if (!far) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.CylinderGeometry(.13, .13, .1, 10); w.rotateZ(Math.PI / 2); w.translate(sx * .62, .06, sz * .45); TR.geo(w, 20, D); }
    for (const sx of [-1, 1]) { TR.box(sx * .81, -.32, 0, .03, .06, 1.1, 21, G.cy); const sh = new THREE.CylinderGeometry(.16, .16, .1, 10); sh.rotateZ(Math.PI / 2); sh.translate(sx * .18, -.56, 0); TR.geo(sh, 20, D); }
    TR.box(.7, -.48, .58, .1, .1, .06, 22, G.red); TR.box(-.7, -.48, -.58, .1, .1, .06, 22, G.red); }
  const CA = mk('cable'); for (const sx of [-1, 1]) { const c = new THREE.CylinderGeometry(.035, .035, 1, far ? 4 : 6, 1, true); c.translate(sx * .18, 0, 0); CA.geo(c, 20, 0x2a2a30); }
  const HK = mk('hook');
  HK.box(0, -.5, 0, .85, .95, .5, 10); HK.box(0, -.02, 0, .95, .16, .58, 3);
  if (!far) { const rg = new THREE.TorusGeometry(.36, .035, 6, 18); rg.translate(0, -.5, .27); HK.geo(rg, 21, G.cy); const rg2 = rg.clone(); rg2.translate(0, 0, -.54); HK.geo(rg2, 21, G.cy);
    HK.beam(V3(0, -.95, 0), V3(0, -1.35, 0), .16, 20, D); const hk = new THREE.TorusGeometry(.3, .08, 6, 14, Math.PI * 1.5); hk.rotateZ(Math.PI * .75); hk.translate(.0, -1.62, 0); HK.geo(hk, 20, P); }
  else HK.box(0, -1.3, 0, .3, .6, .3, 20, P);
  const res = {}; for (const k in out) res[k] = out[k].merge(); return res; }
function craneBuild(o = {}) {
  const h = o.h ?? 40, jl = o.jib ?? 26, sty = o.style || 'neon', lod = o.lod ? 1 : 0, ck = [h, jl, sty, lod].join('|');
  if (!CRANE_GEO.has(ck)) CRANE_GEO.set(ck, craneGeo(h, jl, sty, lod));
  const GG = CRANE_GEO.get(ck), M = craneMat(), g = new THREE.Group(); g.name = 'crane';
  const mesh = (name, parent, gk = name) => { const m = new THREE.Mesh(GG[gk], M); m.name = name; m.castShadow = !lod; m.receiveShadow = !lod; parent.add(m); return m; };
  const grp = (name, parent) => { const q = new THREE.Group(); q.name = name; parent.add(q); return q; };
  const mast = grp('mast', g), chunks = [];
  chunks.push({ m: mesh('mast_base', mast), hp: 30 });
  for (let s = 0; GG['mast_' + s]; s++) chunks.push({ m: mesh('mast_' + s, mast), hp: 14 });
  const slew = grp('slew', g); slew.position.y = h; mesh('slew_body', slew);
  const head = mesh('head', slew), jib = grp('jib', slew);
  const j0 = mesh('jib_0', jib), j1 = mesh('jib_1', jib), cj = mesh('cjib', jib);
  const counter = mesh('counter', slew), cab = mesh('cab', slew);
  const trolley = grp('trolley', slew); trolley.position.set(0, .6, jl * .6); mesh('trolley_body', trolley, 'trolley');
  const cable = mesh('cable', trolley); cable.scale.y = CRANE.hang; cable.position.y = CRANE.cableTop - CRANE.hang / 2; cable.userData.unit = 1; cable.castShadow = false;
  const hook = mesh('hook', trolley); hook.position.y = CRANE.cableTop - CRANE.hang;
  chunks.push({ m: head, hp: 8 }, { m: j0, hp: 10 }, { m: j1, hp: 8 }, { m: cj, hp: 8 }, { m: counter, hp: 10 }, { m: cab, hp: 6 }, { m: trolley.children[0], hp: 5 }, { m: hook, hp: 4 });
  g.userData.chunks = chunks; g.userData.lod = lod;
  g.userData.tris = Object.values(GG).reduce((t, x) => t + (x ? (x.index ? x.index.count : x.attributes.position.count) / 3 : 0), 0);
  return g; }
