// ---------------------------------------------------------------- SANTA (lane F, slice a): DOWN THE CHIMNEY -- one house, real time, no loading.
// His idea (DESIGN.md "DOWN THE CHIMNEY"): a small gingerbread house near the start, BIG inside. On the roof by the chimney the CHIMNEY button (or H)
// = he hops onto the rim and SQUEEZES down: the chimney is a soft mesh that BULGES around him (a vertex bulge that follows his belly), he gets STUCK at
// the rim (a wiggle), then POPS down in a puff of soot. The camera dives into the chimney after him; while it is inside the shaft he is swapped into
// the POCKET: the room is built high over the house (the street plane under the city is solid, so the pocket sits in the sky, out of sight) at its own
// big scale, with an identical flue, so the jump can't be seen. He drops out of the fireplace into the room. At the hearth the same button = back up
// the chimney (the reverse swap) and out onto the roof.
//   chimPre(P, dt): one call from 10_update after jetPre (it owns the sticks during the squeeze). The camera is DBG.camHook while it runs.
//   Debug: JAX.chim (go(), st(), H). Perf: CHIMNEY section. Next slices: (b) the room dressing, (c) bust out, (d) window interior mapping.
const CHIM = { on: !/[?&]sb=/.test(location.search), err: 0, built: false, tries: 0, H: null, where: 'out', st: '', t: 0, s: 0, btn: null, btnOn: false, n: 0,
  dbgGo: false, camP: new THREE.Vector3(), camQ: new THREE.Quaternion(), easeT: -1, easeP: new THREE.Vector3(), easeQ: new THREE.Quaternion(), lastNow: 0, roofSpot: null };
/* tuning: times (s), depths (m), the bulge, the pocket's height over the house */
const CHMT = { hop: .45, slide: .9, stuck: 1.0, pop: .35, land: 1.0, walk: .55, walkIn: .5, rise: 1.25, upStuck: .55, out: .7, ease: .7,
  stuckS: 1.2, bulgeA: .4, bulgeW: .55, belly: 1.0, pocketY: 480, camIn: .35, fov: 66 };
/* the house (local: +Z = front door, origin = the footprint centre on the street) */
const CHMH = { w: 7, d: 6, wallH: 3.2, ridge: 5.25, eave: 3.0, over: .3, cx: 1.9, cz: -1.5, top: 6.35, bot: 3.3, rIn: .45, rOut: .6 };
/* the pocket room (local, origin = its floor centre): x [-7, 7], z [-6, 6.5], the fireplace in the back wall; the flue is the same tube as outside */
const CHMR = { x0: -7, x1: 7, z0: -6, z1: 6.5, h: 6.5, fz: -5.15, fTop: 9, fBot: 2, hearthZ: -3.6 };
const _chA = new THREE.Vector3(), _chB = new THREE.Vector3(), _chC = new THREE.Vector3(), _chM = new THREE.Matrix4(), _chUp = new THREE.Vector3();
// ---- materials
/* the soft chimney: a MeshStandardMaterial with the BULGE in the vertex shader (along each vertex's own radial direction, a gaussian around uBY, a
   lumpy wobble uWig) and a procedural brick in the fragment (uMode 0 = red brick + icing mortar outside, 1 = sooty brick inside, 2 = snow rim) */
function chimMat(U, mode) { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, metalness: 0, side: mode === 1 ? THREE.BackSide : THREE.FrontSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.uniforms.uMode = { value: mode };
    sh.vertexShader = 'uniform float uBY, uBA, uBW, uWig, uTop; varying vec2 vCh;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
      { vec2 rd = normalize(position.xz + vec2(1e-5)); float dy = (position.y - uBY) / uBW; float g = exp(-dy * dy);
        float lump = 1.0 + .22 * sin(atan(rd.y, rd.x) * 2.0 + uWig) + .12 * sin(atan(rd.y, rd.x) * 3.0 - uWig * 1.7);
        transformed.xz += rd * uBA * g * lump; }
      vCh = vec2(uv.x, uTop - position.y);`);
    sh.fragmentShader = 'uniform float uMode; varying vec2 vCh;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float row = floor(vCh.y / .17); float u = vCh.x / .34 + mod(row, 2.0) * .5; vec2 b = vec2(fract(u), fract(vCh.y / .17));
        float mort = step(b.x, .07) + step(b.y, .12); float h = fract(sin(dot(vec2(floor(u), row), vec2(12.9898, 78.233))) * 43758.5453);
        vec3 brick = mix(vec3(.55, .16, .11), vec3(.72, .27, .17), h); vec3 c = mix(brick, vec3(.93, .89, .82), clamp(mort, 0.0, 1.0));
        if (uMode > 1.5) c = vec3(.97, .98, 1.0);
        else if (uMode > .5) { c = mix(c * .55, vec3(.05, .035, .03), clamp(vCh.y / 2.2, .0, .92)); }
        diffuseColor.rgb *= c; }`); };
  m.customProgramCacheKey = () => 'chimney1'; return m; }
/* a rounded-square TUBE (a superellipse, so the bulge swells it smoothly), uv.x = metres round it; y from y0 to y1 */
function chimTubeGeo(r, y0, y1, nA = 44, nY = 40) { const pos = [], uv = [], idx = [], pts = [];
  for (let i = 0; i <= nA; i++) { const a = i / nA * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / 7; pts.push([r * Math.sign(c) * Math.pow(Math.abs(c), e), r * Math.sign(s) * Math.pow(Math.abs(s), e)]); }
  const L = [0]; for (let i = 1; i <= nA; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (let j = 0; j <= nY; j++) { const y = y0 + (y1 - y0) * j / nY; for (let i = 0; i <= nA; i++) { pos.push(pts[i][0], y, pts[i][1]); uv.push(L[i], y); } }
  for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + nA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/* the RIM: a flat ring between the inner and outer squircle at the top (it bulges with the tube) */
function chimRimGeo(r0, r1, y, nA = 44) { const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nA; i++) { const a = i / nA * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / 7, sx = Math.sign(c) * Math.pow(Math.abs(c), e), sz = Math.sign(s) * Math.pow(Math.abs(s), e);
    pos.push(sx * r0, y, sz * r0, sx * r1, y, sz * r1); uv.push(i * .1, y, i * .1, y); }
  for (let i = 0; i < nA; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); g.index.array.reverse(); } return g; }
/* one chimney (outer + inner + rim + a sooty floor disc), its own bulge uniforms; top = local y of the rim */
function chimBuild(y0, top, outer = true) { const U = { uBY: { value: -99 }, uBA: { value: 0 }, uBW: { value: CHMT.bulgeW }, uWig: { value: 0 }, uTop: { value: top } }, g = new THREE.Group();
  const inner = new THREE.Mesh(chimTubeGeo(CHMH.rIn, y0, top), chimMat(U, 1)); g.add(inner);
  if (outer) { const o = new THREE.Mesh(chimTubeGeo(CHMH.rOut, y0 + .02, top), chimMat(U, 0)); o.castShadow = true; g.add(o);
    const rim = new THREE.Mesh(chimRimGeo(CHMH.rIn, CHMH.rOut + .03, top), chimMat(U, 2)); g.add(rim);
    const cap = new THREE.Mesh(chimTubeGeo(CHMH.rOut + .05, top - .16, top, 44, 2), chimMat(U, 2)); g.add(cap); }
  if (outer) { const fl = new THREE.Mesh(new THREE.CircleGeometry(CHMH.rIn + .02, 20), new THREE.MeshBasicMaterial({ color: 0x0b0806 })); fl.rotation.x = -Math.PI / 2; fl.position.y = y0 + .01; g.add(fl); }
  g.userData.U = U; return g; }
/* gingerbread in WORLD space off lane C's atlas (4 x 4 tiles, 480 px inside a 16 px gutter): tile (col, row), metres per tile */
function chimGinMat(col, row, sc = 1, tint = 0xffffff, o) { const m = new THREE.MeshStandardMaterial(Object.assign({ color: tint, roughness: .8, metalness: 0 }, o || {}));
  m.onBeforeCompile = sh => { sh.uniforms.uGin = { value: GINTEX }; sh.uniforms.uTile = { value: new THREE.Vector2(col, row) }; sh.uniforms.uSc = { value: sc };
    sh.vertexShader = 'varying vec3 vGw; varying vec3 vGn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGw = (modelMatrix * vec4(transformed, 1.0)).xyz; vGn = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D uGin; uniform vec2 uTile; uniform float uSc; varying vec3 vGw; varying vec3 vGn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(vGn); vec2 p = an.y > max(an.x, an.z) ? vGw.xz : an.x > an.z ? vGw.zy : vGw.xy; vec2 f = fract(p / uSc);
        vec2 tuv = (vec2(uTile.x, 3.0 - uTile.y) + (16.0 + f * 480.0) / 512.0) / 4.0; diffuseColor.rgb *= texture2D(uGin, tuv).rgb; }`); };
  m.customProgramCacheKey = () => 'chimgin1'; return m; }
// ---- placement: local <-> world (the house + the pocket share one quarter-turn yaw, so every collider stays an axis-aligned box)
function chW(O, lx, ly, lz, out) { const H = CHIM.H, c = Math.cos(H.yaw), s = Math.sin(H.yaw); return out.set(O.x + c * lx + s * lz, O.y + ly, O.z - s * lx + c * lz); }
function chL(O, p, out) { const H = CHIM.H, c = Math.cos(H.yaw), s = Math.sin(H.yaw), dx = p.x - O.x, dz = p.z - O.z; return out.set(c * dx - s * dz, p.y - O.y, s * dx + c * dz); }
function chStatic(O, x0, y0, z0, x1, y1, z1, list, surf = 'wood') { chW(O, x0, y0, z0, _chA); chW(O, x1, y1, z1, _chB);
  const b = { min: new THREE.Vector3(Math.min(_chA.x, _chB.x), Math.min(_chA.y, _chB.y), Math.min(_chA.z, _chB.z)), max: new THREE.Vector3(Math.max(_chA.x, _chB.x), Math.max(_chA.y, _chB.y), Math.max(_chA.z, _chB.z)), m: null, surf, chim: 1 };
  STATIC.push(b); list.push(b); return b; }
/* a clear lot near the start: no block / static box over the footprint (+1 m), on the street, clear of the parked sleigh */
function chimSpot() { const c = new THREE.Vector3(...SLICE.spawn); const hw = CHMH.w / 2 + 1.2, hd = CHMH.d / 2 + 1.2, R = Math.max(hw, hd);
  for (let r = 12; r <= 70; r += 3) for (let a = 0; a < 6.283; a += .3) { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; let ok = true;
    for (let u = -R; u <= R && ok; u += .9) for (let v = -R; v <= R && ok; v += .9) { if (floorBelow(x + u, z + v, 8) > .3) ok = false; else if (cellAt(x + u, .25, z + v) || cellAt(x + u, 2, z + v)) ok = false; }
    if (ok) for (const b of STATIC) if (b.max.x > x - R && b.min.x < x + R && b.max.z > z - R && b.min.z < z + R && b.max.y > .05) { ok = false; break; }
    if (ok) { const yaw = Math.round(Math.atan2(c.x - x, c.z - z) / (Math.PI / 2)) * Math.PI / 2; return { x, z, yaw }; } }
  return null; }
// ---- THE HOUSE (outside)
function chimHouse(G, O, list) { const W = CHMH.w / 2, D = CHMH.d / 2, add = (geo, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; G.add(m); return m; };
  const mWall = chimGinMat(0, 0, 1.0), mRoof = chimGinMat(1, 1, .9), mBase = chimGinMat(2, 2, .8), mIce = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: .5, emissive: 0x2a2620 });
  const mDoor = new THREE.MeshStandardMaterial({ color: 0x4a2412, roughness: .6 }), mWin = new THREE.MeshBasicMaterial({ color: 0xffc46a, toneMapped: false }), mFrame = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: .5 });
  add(new THREE.BoxGeometry(CHMH.w, CHMH.wallH, CHMH.d), mWall, 0, CHMH.wallH / 2, 0);
  add(new THREE.BoxGeometry(CHMH.w + .3, .35, CHMH.d + .3), mBase, 0, .175, 0);
  /* the gables (the triangle ends under the roof) */
  { const s = new THREE.Shape(); s.moveTo(-D, 0); s.lineTo(D, 0); s.lineTo(0, CHMH.ridge - CHMH.wallH); s.lineTo(-D, 0); const g = new THREE.ExtrudeGeometry(s, { depth: CHMH.w - .02, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-(CHMH.w - .02) / 2, 0, 0); add(g, mWall, 0, CHMH.wallH, 0); }
  /* the roof: two slabs, the back one cut round the chimney; icing along the eaves + the ridge, gumdrops on the ridge */
  const run = D + CHMH.over, rise = CHMH.ridge - CHMH.eave, len = Math.hypot(run, rise), th = Math.atan2(rise, run), T = .22, RW = CHMH.w + 2 * CHMH.over;
  const slab = (side, x0, x1, a0, a1) => { const m = add(new THREE.BoxGeometry(x1 - x0, T, a1 - a0), mRoof, 0, 0, 0); const am = (a0 + a1) / 2;
    m.position.set((x0 + x1) / 2, CHMH.ridge - Math.sin(th) * am + T / 2 * Math.cos(th) - .05, side * Math.cos(th) * am); m.rotation.x = side * th; };
  slab(1, -RW / 2, RW / 2, 0, len);
  { const a = Math.abs(CHMH.cz) / Math.cos(th), g = CHMH.rOut / Math.cos(th) + .02; slab(-1, -RW / 2, CHMH.cx - CHMH.rOut - .02, 0, len); slab(-1, CHMH.cx + CHMH.rOut + .02, RW / 2, 0, len);
    slab(-1, CHMH.cx - CHMH.rOut - .02, CHMH.cx + CHMH.rOut + .02, 0, a - g); slab(-1, CHMH.cx - CHMH.rOut - .02, CHMH.cx + CHMH.rOut + .02, a + g, len); }
  for (const s of [1, -1]) { const e = add(new THREE.CylinderGeometry(.13, .13, RW, 10), mIce, 0, CHMH.eave - .02, s * run); e.rotation.z = Math.PI / 2; }
  { const r = add(new THREE.CylinderGeometry(.16, .16, RW, 10), mIce, 0, CHMH.ridge + .12, 0); r.rotation.z = Math.PI / 2;
    const cols = [0xe8242c, 0x2fbf4a, 0xffd23a, 0xff7ad0, 0x4aa8ff]; for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: .25, emissive: cols[i % 5], emissiveIntensity: .15 }), -RW / 2 + .4 + i * (RW - .8) / 8, CHMH.ridge + .3, 0); }
  /* a gold STAR on the ridge (you can find the house from the street) */
  { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .22 : .55, a = i / 10 * Math.PI * 2; if (i) st.lineTo(Math.sin(a) * r, Math.cos(a) * r); else st.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
    const g = new THREE.ExtrudeGeometry(st, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.06); const m = add(g, new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false }), -1.6, CHMH.ridge + 1.0, 0); m.rotation.y = Math.PI / 2; CHIM.star = m; }
  /* the front: a chocolate door, candy-cane posts, glowing windows (slice d puts a room behind the glass) */
  add(new THREE.BoxGeometry(1.1, 2.1, .12), mDoor, 0, 1.2, D + .04); add(new THREE.BoxGeometry(1.3, .14, .16), mIce, 0, 2.3, D + .06);
  for (const s of [1, -1]) { const p = add(new THREE.CylinderGeometry(.11, .11, 2.4, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4 }), s * .95, 1.2, D + .12); p.userData.cane = 1;
    add(new THREE.TorusGeometry(.115, .03, 6, 12), mFrame, s * .95, .8, D + .12).rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(.115, .03, 6, 12), mFrame, s * .95, 1.6, D + .12).rotation.x = Math.PI / 2; }
  const win = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), mWin); p.position.z = .02; g.add(p); p.userData.win = 1;
    for (const [w, h, px, py] of [[1.3, .12, 0, .56], [1.3, .12, 0, -.56], [.12, 1.2, .6, 0], [.12, 1.2, -.6, 0], [1.1, .06, 0, 0], [.06, 1.0, 0, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), w > 1 || h > 1.1 ? mIce : mFrame); f.position.set(px, py, .05); g.add(f); } return g; };
  win(-2.1, 1.75, D + .01, 0); win(2.1, 1.75, D + .01, 0); win(W + .01, 1.75, -1.2, Math.PI / 2); win(W + .01, 1.75, 1.2, Math.PI / 2); win(-W - .01, 1.75, 0, -Math.PI / 2); win(0, 1.75, -D - .01, Math.PI);
  /* the colliders: the body, the stepped roof (.25 m bands: an easy walk up), the chimney's four walls + its grate */
  chStatic(O, -W, 0, -D, W, CHMH.wallH, D, list, 'wood');
  for (const s of [1, -1]) for (let a = 0; a < D + CHMH.over - 1e-3; a += .25) { const zc = a + .125, y = CHMH.ridge - rise / run * zc + .06; chStatic(O, -RW / 2, CHMH.wallH - .2, s > 0 ? a : -a - .25, RW / 2, y, s > 0 ? a + .25 : -a, list, 'wood'); }
  chimChimney(G, O, list, CHMH.wallH); }
/* the soft chimney itself: its four collider walls (from y0, house local, up to the rim), the grate over the mouth, the tube (05zz: the placeholder house; lane G's house_gc) */
function chimChimney(G, O, list, y0) {
  { const cx = CHMH.cx, cz = CHMH.cz, i = CHMH.rIn + .02, o = CHMH.rOut, y1 = CHMH.top;
    chStatic(O, cx - o, y0, cz - o, cx + o, y1, cz - i, list, 'stone'); chStatic(O, cx - o, y0, cz + i, cx + o, y1, cz + o, list, 'stone');
    chStatic(O, cx - o, y0, cz - i, cx - i, y1, cz + i, list, 'stone'); chStatic(O, cx + i, y0, cz - i, cx + o, y1, cz + i, list, 'stone');
    CHIM.grate = chStatic(O, cx - i, y1 - .1, cz - i, cx + i, y1, cz + i, list, 'stone'); }
  const ch = chimBuild(CHMH.bot, CHMH.top); ch.position.set(CHMH.cx, 0, CHMH.cz); G.add(ch); CHIM.chOut = ch; }
// ---- THE POCKET ROOM (slice a: the shell + the fireplace + its flue; slice b dresses it)
/* (b) the room's LOOK lives in 05zz_chimroom (chimDress: furniture, fire, tree, lights); this builds the colliders, the flue and, without it, the plain stand-in shell */
function chimRoom(G, O, list) { const R = CHMR, dress = typeof chimDress === 'function', add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; if (!dress) G.add(m); return m; };
  const mFloor = new THREE.MeshBasicMaterial({ color: 0x6a3e22 }), mWall = new THREE.MeshBasicMaterial({ color: 0x8e3226, side: THREE.BackSide });
  const mBrick = chimGinMat(2, 2, .7, 0xffffff, { emissive: 0x241008 }), mMantel = new THREE.MeshStandardMaterial({ color: 0x5a3018, roughness: .6, emissive: 0x1a0a04 });
  const W = R.x1 - R.x0, D = R.z1 - R.z0, cz = (R.z0 + R.z1) / 2;
  /* the shell: one inward-facing box (so a camera outside it looks straight in, a dollhouse) + the floor */
  const mCeil = mWall.clone(); mCeil.side = THREE.FrontSide; mWall.side = THREE.FrontSide;
  add(new THREE.PlaneGeometry(W, R.h), mWall, 0, R.h / 2, R.z0); add(new THREE.PlaneGeometry(W, R.h).rotateY(Math.PI), mWall, 0, R.h / 2, R.z1);
  add(new THREE.PlaneGeometry(D, R.h).rotateY(Math.PI / 2), mWall, R.x0, R.h / 2, cz); add(new THREE.PlaneGeometry(D, R.h).rotateY(-Math.PI / 2), mWall, R.x1, R.h / 2, cz);
  add(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), mFloor, 0, .005, cz);
  /* the ceiling leaves the chimney breast open (the flue runs up through it: a ceiling over it would block the view up the chimney) */
  for (const [x0, x1, z0, z1] of [[R.x0, R.x1, -4.4, R.z1], [R.x0, -1.8, R.z0, -4.4], [1.8, R.x1, R.z0, -4.4]]) add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2), mCeil, (x0 + x1) / 2, R.h, (z0 + z1) / 2);
  /* the chimney breast: pillars, the back, the lintel + the flue's sides (the firebox opening 2.2 x 2 m), a mantel shelf, a hearth */
  for (const [x0, x1, y0, y1, z0, z1, m] of [[-1.8, -1.1, 0, R.h, R.z0, -4.4, mBrick], [1.1, 1.8, 0, R.h, R.z0, -4.4, mBrick], [-1.1, 1.1, 0, R.h, R.z0, -5.6, mBrick], [-1.1, 1.1, 2, R.h, -4.7, -4.4, mBrick],
    [-1.1, -.6, 2, R.h, -5.6, -4.7, mBrick], [.6, 1.1, 2, R.h, -5.6, -4.7, mBrick], [-2.2, 2.2, 2.05, 2.3, -4.75, -4.1, mMantel], [-1.9, 1.9, 0, .12, -4.4, -3.5, mBrick]]) {
    add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (m !== mMantel) chStatic(O, x0, y0, z0, x1, y1, z1, list, 'stone'); }
  /* the fire (a stand-in glow: logs + two flickering flames; slice b makes it proper) */
  const mLog = new THREE.MeshStandardMaterial({ color: 0x3a2010, roughness: .9 }); for (const s of [1, -1]) { const l = add(new THREE.CylinderGeometry(.1, .1, 1.1, 8), mLog, 0, .14, -5.2 + s * .12); l.rotation.z = Math.PI / 2; l.rotation.y = s * .25; }
  CHIM.flames = []; for (const [x, s] of [[-.2, 1], [.22, .8]]) { const f = add(new THREE.ConeGeometry(.22 * s, .7 * s, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), x, .5 * s, -5.15); CHIM.flames.push(f); }
  /* the colliders: floor, walls, ceiling */
  chStatic(O, R.x0 - .5, -.5, R.z0 - .5, R.x1 + .5, 0, R.z1 + .5, list, 'wood'); chStatic(O, R.x0 - .5, R.h, R.z0 - .5, R.x1 + .5, R.h + .5, R.z1 + .5, list, 'wood');
  chStatic(O, R.x0 - .5, 0, R.z0 - .5, R.x0, R.h, R.z1 + .5, list); chStatic(O, R.x1, 0, R.z0 - .5, R.x1 + .5, R.h, R.z1 + .5, list);
  chStatic(O, R.x0, 0, R.z0 - .5, R.x1, R.h, R.z0, list); chStatic(O, R.x0, 0, R.z1, R.x1, R.h, R.z1 + .5, list);
  /* the flue: the same tube as outside (inner only: it only shows while he is in it) */
  const fl = chimBuild(R.fBot, R.fTop, false); fl.position.set(0, 0, R.fz); fl.visible = false; G.add(fl); CHIM.chIn = fl;
  if (dress) { CHIM.flames = []; try { chimDress(G, O, list); } catch (e) { console.warn('chimney room', e && e.stack); } } }
/* (Dec 19, his playtest: he couldn't find the interiors) THE CHIMNEY HOUSE ON LANE G'S STREET: lane G's house_gc (12n, window.FRXCHIM: the gingerbread cottage
   with no chimney of its own, on the spawn street, never freed) carries this chimney. The house-local frame is solved so the chimney's local top lands on
   FRXCHIM.top (same quarter turns as the house), so the shaft, the swap and the pocket work unchanged; the placeholder house is not built. The placeholder
   only goes up if lane G's street never comes (FRXWAIT s), and is swapped out the moment it does. */
const FRXWAIT = 14;
/* SANITY (headless b2xx: the handle's chimney top stood over the street, beside the drawn house): lane G's house is used only when its roofSpot has a
   real surface under it (a floor within FRXOK.tol of the spot), re-asked every FRXOK.every s per placing; till then the placeholder stays */
const FRXOK = { tol: .8, every: 2, t: -1, gen: -1, ok: false, why: '', fails: 0 };
function chimFrxOk() { const F = window.FRXCHIM; if (!(F && F.ready && F.top && F.H && F.roofSpot)) return false; const now = performance.now() / 1000;
  if (FRXOK.gen === F.gen && now - FRXOK.t < FRXOK.every) return FRXOK.ok; FRXOK.gen = F.gen; FRXOK.t = now; const r = F.roofSpot, fl = floorBelow(r[0], r[2], r[1] + .5);
  FRXOK.ok = Math.abs(fl - r[1]) < FRXOK.tol; FRXOK.why = 'roofSpot y ' + r[1].toFixed(2) + ', floor there ' + fl.toFixed(2);
  /* his body must FIT there (headless: the spot was inside a collider over the whole house -- he was shoved out of the house's side and fell) */
  /* a spot his body FITS (headless: lane G's roofSpot sat .14 m under one roof step and .11 m into the next): the nearest point within 1.2 m of their spot
     with a roof under it, in the chimney's reach (CHIMNEY button range) and clear of its walls; the colliders are asked as the player's own body box */
  const fits = (x, z) => { const f = floorBelow(x, z, r[1] + 1.2); if (f < r[1] - 1.2) return null; const o = []; overlaps(x - HALF, f + .06, z - HALF, x + HALF, f + HEIGHT, z + HALF, o);
    for (let i = 0; i < o.length; i += 6) { const b = STATIC.find(S => S.min.x === o[i] && S.min.y === o[i + 1] && S.min.z === o[i + 2]); if (!(b && b.chim)) return null; } return f; };
  FRXOK.spot = null; let best = 1e9; const tx = F.top[0], tz = F.top[2], cr = CHMH.rOut + HALF + .1;
  for (let dx = -1.2; dx <= 1.21; dx += .1) for (let dz = -1.2; dz <= 1.21; dz += .1) { const x = r[0] + dx, z = r[2] + dz, dd = Math.hypot(dx, dz); if (dd >= best) continue; const dc = Math.hypot(x - tx, z - tz); if (dc < cr || dc > 1.75) continue;
    const f = fits(x, z); if (f != null) { best = dd; FRXOK.spot = [x, f + .03, z]; } }
  if (!FRXOK.spot) { FRXOK.ok = false; FRXOK.why += '; no spot near the roofSpot where his body fits (roof steps / colliders in the way)'; } else FRXOK.why += '; using spot ' + FRXOK.spot.map(v => +v.toFixed(2)) + ' (' + best.toFixed(2) + ' m from the roofSpot)';
  /* and the chimney top must sit over the house AS DRAWN (its intact mesh's box turned by its own H.yq), not only over its colliders */
  try { const H = F.H, g = H.I && H.I.m && H.I.m.geometry; if (g && H.yq) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of [[b.min.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.min.z], [b.max.x, b.max.z]]) { _chA.set(x, 0, z).applyQuaternion(H.yq); x0 = Math.min(x0, H.x + _chA.x); x1 = Math.max(x1, H.x + _chA.x); z0 = Math.min(z0, H.z + _chA.z); z1 = Math.max(z1, H.z + _chA.z); }
      const J = H.J, inD = F.top[0] > x0 && F.top[0] < x1 && F.top[2] > z0 && F.top[2] < z1;
      FRXOK.drawn = [x0, x1, z0, z1].map(v => +v.toFixed(2)); FRXOK.json = J && J.lo ? [H.x + J.lo[0], H.x + J.hi[0], H.z + J.lo[2], H.z + J.hi[2]].map(v => +v.toFixed(2)) : null;
      if (!inD) { FRXOK.ok = false; FRXOK.why += '; top ' + F.top.map(v => +v.toFixed(2)) + ' is outside the drawn house x/z ' + FRXOK.drawn + ' (its json footprint ' + FRXOK.json + ')'; } } } catch (e) { FRXOK.why += '; drawn check failed: ' + e.message; } if (!FRXOK.ok && FRXOK.fails++ === 0) console.warn("[chimney] lane G's chimney house not used yet:", FRXOK.why); return FRXOK.ok; }
function chimOnFrx(G, O, list) { const H = CHIM.H, F = window.FRXCHIM; chimChimney(G, O, list, H.baseL - .35);
  if (F.ridge) { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .22 : .55, a = i / 10 * Math.PI * 2; if (i) st.lineTo(Math.sin(a) * r, Math.cos(a) * r); else st.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
    const g = new THREE.ExtrudeGeometry(st, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.06); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false })); chL(O, _chA.set(F.ridge[0], F.ridge[1] + 1.0, F.ridge[2]), m.position); G.add(m); CHIM.star = m; } }
function chimMakeFrx() { const F = window.FRXCHIM, yaw = (F.yaw || 0) * Math.PI / 2, c = Math.cos(yaw), s = Math.sin(yaw);
  const H = CHIM.H = { x: F.top[0], z: F.top[2], yaw, frx: true, gen: F.gen };
  H.O = new THREE.Vector3(F.top[0] - (c * CHMH.cx + s * CHMH.cz), F.top[1] - CHMH.top, F.top[2] - (-s * CHMH.cx + c * CHMH.cz)); H.baseL = (F.base || F.top[1] - 1.2) - H.O.y;
  chimMake(); }
function chimTeardown() { const C = CHIM, H = C.H; if (!H) return; for (const g of [H.house, H.pocket]) if (g) g.removeFromParent(); for (const b of H.statics || []) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); }
  try { if (window.XLIGHTS && H.xl) for (const id of H.xl) XLIGHTS.remove(id); } catch (e) {} if (typeof CRM !== 'undefined') { for (const k of ['mats', 'bulbs', 'glows', 'snow']) CRM[k].length = 0; CRM.flames = CRM.snack = null; }
  if (typeof TIP !== 'undefined') { TIP.dog = null; TIP.pG = null; } C.H = null; C.built = false; C.grate = null; C.chOut = C.chIn = C.star = null; C.where = 'out'; console.log('[chimney] placeholder house taken down'); }
function chimMake() { const H = CHIM.H; const hs = new THREE.Group(), pk = new THREE.Group(); if (!H.O) H.O = new THREE.Vector3(H.x, 0, H.z); H.P = new THREE.Vector3(H.x, CHMT.pocketY, H.z);
  for (const [g, o] of [[hs, H.O], [pk, H.P]]) { g.position.copy(o); g.rotation.y = H.yaw; scene.add(g); }
  H.house = hs; H.pocket = pk; H.statics = []; if (H.frx) chimOnFrx(hs, H.O, H.statics); else chimHouse(hs, H.O, H.statics); chimRoom(pk, H.P, H.statics); pk.visible = false; hs.updateMatrixWorld(true); pk.updateMatrixWorld(true);
  try { if (typeof pickWarm === 'function') { pickWarm(pk); pickWarm(hs); } } catch (e) {}
  try { if (typeof JETV !== 'undefined' && JETV.home && Math.hypot(JETV.home.x - H.x, JETV.home.z - H.z) < 7 && typeof jvPark === 'function' && !JETV.ride) jvPark(true); } catch (e) {}
  if (!H.frx) try { if (typeof chimLights === 'function') chimLights(H); } catch (e) { console.warn('chimney lights', e); }
  CHIM.built = true; console.log('[chimney] house at', H.x.toFixed(1), H.z.toFixed(1), 'yaw', (H.yaw * 180 / Math.PI).toFixed(0), H.frx ? "(lane G's house_gc)" : '(placeholder)'); }
// ---- the shafts: the outside chimney's top + the pocket flue's top (world), and the point d m below each
function chTopOut(out) { return chW(CHIM.H.O, CHMH.cx, CHMH.top, CHMH.cz, out); }
function chTopIn(out) { return chW(CHIM.H.P, 0, CHMR.fTop, CHMR.fz, out); }
function chBulge(ch, feetY, amp, wig) { const U = ch.userData.U; U.uBY.value = feetY + CHMT.belly; U.uBA.value = amp; U.uWig.value = wig; }
// ---- the button (CHIMNEY on the roof, UP at the hearth)
function chimBtn() { if (CHIM.btn) return CHIM.btn; const b = document.createElement('div'); b.id = 'chimBtn';
  b.style.cssText = 'position:fixed;right:14px;top:46%;min-width:86px;height:46px;padding:0 12px;border-radius:23px;border:2px solid #ffce54;background:rgba(60,8,12,.62);color:#fff4dc;display:none;align-items:center;justify-content:center;font:800 13px ui-monospace,monospace;letter-spacing:1px;z-index:40;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 0 10px rgba(255,180,80,.45)';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHIM.dbgGo = true; }); b.addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true });
  document.body.appendChild(b); CHIM.btn = b; return b; }
function chimBtnShow(on, label) { const b = chimBtn(); if (on && b.textContent !== label) b.textContent = label; if (on !== CHIM.btnOn) { CHIM.btnOn = on; b.style.display = on ? 'flex' : 'none'; } }
function chNearTop(P) { const H = CHIM.H; if (!H) return false; chL(H.O, P.pos, _chA); const d = Math.hypot(_chA.x - CHMH.cx, _chA.z - CHMH.cz); if (H.frx) return !H.broken && d < 1.9 && _chA.y > H.baseL - 2.2 && _chA.y < CHMH.top + 1.2; return d < 1.9 && _chA.y > CHMH.eave + .2 && _chA.y < CHMH.top + 1.2 && Math.abs(_chA.x) < CHMH.w / 2 + 1 && Math.abs(_chA.z) < CHMH.d / 2 + 1; }
function chNearHearth(P) { const H = CHIM.H; if (!H) return false; chL(H.P, P.pos, _chA); return Math.abs(_chA.y) < 1 && Math.abs(_chA.x) < 1.9 && _chA.z < CHMR.hearthZ + 1.6 && _chA.z > -5.9; }
// ---- the sequences
function chStart(st) { const C = CHIM; C.st = st; C.t = 0; C.inited = false; C.landed = false; C.feetFinal = false; C.n++; C.prevHook = DBG.camHook; DBG.camHook = chimCam; C.camP.copy(camera.position); C.camQ.copy(camera.quaternion); C.fov0 = camera.fov;
  const i = STATIC.indexOf(C.grate); if (i >= 0) STATIC.splice(i, 1); C.from = player.pos.clone(); C.yaw0 = player.yaw; chimBtnShow(false); }
function chEnd(where) { const C = CHIM; C.where = where; C.st = ''; C.netB = null; try { if (typeof tipVisit === 'function') tipVisit(where); } catch (e) {} if (STATIC.indexOf(C.grate) < 0) STATIC.push(C.grate); C.easeT = 0; C.easeP.copy(camera.position); C.easeQ.copy(camera.quaternion);
  if (C.chIn) C.chIn.visible = false; C.H.pocket.visible = where === 'in'; for (const ch of [C.chOut, C.chIn]) chBulge(ch, -99, 0, 0); player.vel.set(0, 0, 0); }
function chFreeze(P) { input.move.set(0, 0); input.jump = input.roll = input.swing = input.slide = input.slam = input.aiming = input.firing = input.fist = input.downShot = input.tpsAim = false; input.turn = 0; P.jumpBuf = 0; P.vel.set(0, 0, 0); }
const ease = u => u * u * (3 - 2 * u);
/* where he is this frame: feet + yaw; and the camera wanted (eye, look target, up) -- chimCam writes both after the frame's physics */
function chimStep(P, dt) { const C = CHIM, H = C.H; C.t += dt; const t = C.t, tO = chTopOut(_chC).clone(), tI = chTopIn(new THREE.Vector3()), F = C.feet || (C.feet = new THREE.Vector3()), E = C.eye || (C.eye = new THREE.Vector3()), L = C.look || (C.look = new THREE.Vector3());
  const camSide = C.side || (C.side = new THREE.Vector3()), fwd = chW(H.O, 0, 0, 1, new THREE.Vector3()).sub(H.O); C.up = fwd; let wig = 0, amp = 0, ch = C.chOut;
  if (C.st === 'down') {
    if (!C.inited) { C.inited = true; camSide.set(C.camP.x - tO.x, 0, C.camP.z - tO.z); if (camSide.lengthSq() < .01) camSide.copy(fwd); camSide.normalize(); C.yawFace = Math.atan2(camSide.x, camSide.z); C.swapped = false; C.puffed = 0; }
    const T1 = CHMT.hop, T2 = T1 + CHMT.slide, T3 = T2 + CHMT.stuck, T4 = T3 + CHMT.pop;
    const shot = (C.shot || (C.shot = new THREE.Vector3())).copy(tO).addScaledVector(camSide, 3.4).add(_chB.set(0, 1.5, 0)), shotL = (C.shotL || (C.shotL = new THREE.Vector3())).copy(tO).add(_chC.set(0, -.4, 0));
    if (t < T1) { const u = ease(t / T1); F.lerpVectors(C.from, tO, u); F.y += Math.sin(u * Math.PI) * 1.0 + .02 * u; C.s = 0; E.lerpVectors(C.camP, shot, u); L.copy(shotL); C.camLerpQ = 1 - u; }
    else if (t < T2) { const u = (t - T1) / CHMT.slide; C.s = CHMT.stuckS * (u * u); amp = CHMT.bulgeA * Math.min(1, u * 3); E.copy(shot); L.copy(shotL); C.camLerpQ = 0; if (u > .2 && C.puffed < 1) { C.puffed = 1; try { sfxSet('body', .35, .7, .8); } catch (e) {} } }
    else if (t < T3) { const u = (t - T2) / CHMT.stuck; wig = t * 11; C.s = CHMT.stuckS + .06 * Math.sin(t * 23) * (1 - u * .5) - .03; amp = CHMT.bulgeA * (1.1 + .25 * Math.sin(t * 17)); E.copy(shot).lerp(_chC.copy(tO).addScaledVector(camSide, 2.5).add(_chA.set(0, 1.3, 0)), ease(u)); L.copy(shotL);
      if (Math.random() < dt * 9) puff(tO.clone().add(_chA.set(rand(-.4, .4), .1, rand(-.4, .4))), new THREE.Vector3(rand(-.4, .4), rand(.6, 1.4), rand(-.4, .4)), rand(.4, .7), .12, .4, 0x2a2622, 0x6a625a, false, .7, 1.5, .4);
      if (C.puffed < 2 && u > .3) { C.puffed = 2; try { sfxSet('imp_wood', .3, .6, .7); } catch (e) {} } if (C.puffed < 3 && u > .7) { C.puffed = 3; try { sfxSet('imp_wood', .3, .55, .65); } catch (e) {} } }
    else if (!C.swapped) { const u = Math.min(1, (t - T3) / CHMT.pop); if (C.puffed < 4) { C.puffed = 4; try { sfxSet('pop', .6, .8, .9); } catch (e) {} try { shk('land', .25); } catch (e) {}
        chSoot(tO, true); }
      C.s = CHMT.stuckS + (2.6 - CHMT.stuckS) * u * u; amp = CHMT.bulgeA * (1 - u * .5);
      if (!C.popE) C.popE = new THREE.Vector3(); if (C.puffed === 4) { C.puffed = 5; C.popE.copy(C.eyeLast || E); } const k = ease(Math.min(1, u * 1.3));
      E.x = C.popE.x + (tO.x - C.popE.x) * k; E.z = C.popE.z + (tO.z - C.popE.z) * k; E.y = Math.max(C.popE.y + (tO.y - CHMT.camIn - C.popE.y) * k, tO.y - C.s + 2.45, tO.y + .35 * (1 - k), tO.y - CHMT.camIn); L.copy(tO).add(_chC.set(0, -6, 0)).addScaledVector(camSide, .02);
      if (u >= 1) { C.swapped = true; C.tSwap = t; C.vS = 7; if (C.chIn) C.chIn.visible = true; } }
    if (C.swapped) { ch = C.chIn; const d = (t - C.tSwap); C.vS += 16 * dt; C.s = Math.min(CHMR.fTop, C.s + C.vS * dt); amp = C.s < CHMR.fTop - 2.6 ? CHMT.bulgeA * .7 : 0;
      F.copy(tI).y -= C.s; const floorY = H.P.y; const fall = C.s < CHMR.fTop - .02;
      if (fall) { E.copy(tI); E.y -= Math.max(CHMT.camIn, Math.min(C.s - 2.6, CHMR.fTop - CHMR.fBot - .6)); L.copy(F).add(_chC.set(0, -3, 0)).addScaledVector(camSide, .02); C.tLand = t; }
      else { const u = Math.min(1, (t - C.tLand) / CHMT.land); if (!C.landed) { C.landed = true; try { sfxSet('land', .6, .8, .9); } catch (e) {} try { shk('land', .3); } catch (e) {}
          for (let i = 0; i < 16; i++) puff(chW(H.P, rand(-.8, .8), .2, CHMR.fz + rand(-.3, .5), new THREE.Vector3()), new THREE.Vector3(rand(-2, 2), rand(.5, 2.5), rand(0, 3)).applyAxisAngle(_chUp.set(0, 1, 0), H.yaw), rand(.7, 1.2), .3, 1.1, 0x3a3430, 0x8a8078, false, .8, 2, .3); }
        const a = chW(H.P, 0, CHMR.fBot + .5, -4.85, _chA), c = chW(H.P, 0, 1.0, -3.4, _chB), e = chW(H.P, 0, 2.4, .2, _chC), w = 1 - ease(u), k = ease(u); E.set(w * w * a.x + 2 * w * k * c.x + k * k * e.x, w * w * a.y + 2 * w * k * c.y + k * k * e.y, w * w * a.z + 2 * w * k * c.z + k * k * e.z);
        L.copy(F).y += 1.1; C.up = _chUp.set(0, 1, 0);
        const wu = clamp((t - C.tLand - .15) / CHMT.walk, 0, 1); F.copy(chW(H.P, 0, 0, CHMR.fz + (CHMR.hearthZ - CHMR.fz) * ease(wu), _chA)); C.yawFace = H.yaw;
        if (u >= 1 && wu >= 1) { C.feetFinal = true; } }
      if (C.feetFinal) { C.landed = false; C.feetFinal = false; P.pos.copy(F); chEnd('in'); return; } }
    if (!C.swapped) { F.copy(tO); F.y -= C.s; if (t < T1) F.lerpVectors(C.from, tO, ease(t / T1)).y += Math.sin(ease(t / T1) * Math.PI) * 1.0; }
    C.eyeLast = (C.eyeLast || new THREE.Vector3()).copy(E); }
  else if (C.st === 'up') {
    if (!C.inited) { C.inited = true; C.swapped = false; C.puffed = 0; C.vS = 0; C.yawFace = H.yaw + Math.PI; C.landed = false; }
    const T1 = CHMT.walkIn, fire = chW(H.P, 0, 0, CHMR.fz, new THREE.Vector3());
    if (t < T1) { const u = ease(t / T1); F.lerpVectors(C.from, fire, u); E.lerpVectors(C.camP, chW(H.P, 0, 1.7, -2.6, _chA), u); L.copy(F).y += 1.4; C.up = _chUp.set(0, 1, 0); C.camLerpQ = 1 - u; C.s = CHMR.fTop; }
    else if (!C.swapped) { const d = t - T1; if (!C.puffed) { C.puffed = 1; C.flueIn = true; if (C.chIn) C.chIn.visible = true; try { sfxSet('whoosh', .5, .7, .8); } catch (e) {} }
      C.vS = Math.min(11, C.vS + 22 * dt); C.s = Math.max(0, C.s - C.vS * dt); amp = C.s < CHMR.fTop - 2.2 ? CHMT.bulgeA * .7 : 0; ch = C.chIn; F.copy(tI).y -= C.s;
      const lo = chW(H.P, 0, 1.7, -2.6, _chB), inF = _chC.copy(tI); inF.y -= Math.max(C.s + .9, CHMT.camIn + .3); const u = clamp(d / .45, 0, 1); E.lerpVectors(lo, inF, ease(u)); if (u >= 1) E.copy(inF); E.x = E.x; L.copy(F).y += 6; L.addScaledVector(fwd, .02);
      if (C.s <= 1.9 && u >= 1) { C.swapped = true; C.tSwap = t; C.sO = C.s; } }
    if (C.swapped) { ch = C.chOut; const d = t - C.tSwap, sTop = CHMT.stuckS, T2 = .25, T3 = T2 + CHMT.upStuck, T4 = T3 + .3;
      if (d < T2) C.s = C.sO + (sTop - C.sO) * ease(d / T2);
      else if (d < T3) { C.s = sTop + .05 * Math.sin(d * 25); wig = d * 12; if (C.puffed < 2) { C.puffed = 2; try { sfxSet('imp_wood', .3, .6, .7); } catch (e) {} } }
      else if (d < T4) { const u = (d - T3) / .3; C.s = sTop - (sTop + 1.2) * u; if (C.puffed < 3) { C.puffed = 3; try { sfxSet('pop', .6, .9, 1.0); } catch (e) {} try { shk('land', .25); } catch (e) {}
          chSoot(tO, true); } }
      amp = C.s > -.6 ? CHMT.bulgeA * (C.s > sTop - .1 ? 1.1 : .8) : 0;
      if (d < T4) { F.copy(tO).y -= C.s; E.copy(tO); E.y -= Math.max(CHMT.camIn, Math.min(C.s + .9, 2.8)); L.copy(F).y += 6; L.addScaledVector(fwd, .02); (C.eyeOut || (C.eyeOut = new THREE.Vector3())).copy(E); }
      else { const u = Math.min(1, (d - T4) / CHMT.out); const land = C.roofSpot ? C.roofSpot.clone() : H.frx && FRXOK.spot ? new THREE.Vector3(...FRXOK.spot) : chW(H.O, CHMH.cx, CHMH.top, CHMH.cz + 1.6, new THREE.Vector3()).setY(0);
        if (!C.roofSpot && !H.frx) { land.y = floorBelow(land.x, land.z, CHMH.top) + .02; } const a = _chA.copy(tO); a.y += 1.2; F.lerpVectors(a, land, ease(u)); F.y += Math.sin(u * Math.PI) * 1.4;
        const sh = chW(H.O, CHMH.cx, CHMH.top + 3.2, CHMH.cz + 4.5, _chB); E.lerpVectors(C.eyeOut, sh, ease(Math.min(1, u * 1.3))); L.copy(F).y += 1; C.up = _chUp.set(0, 1, 0); C.yawFace = H.yaw;
        if (u >= 1) { P.pos.copy(F); chEnd('out'); return; } } } }
  chBulge(C.chOut, -99, 0, 0); if (C.chIn) chBulge(C.chIn, -99, 0, 0);
  const tch = ch === C.chIn ? tI : tO, feetL = (F.y - tch.y) + (ch === C.chIn ? CHMR.fTop : CHMH.top); if (amp > 0) chBulge(ch, feetL, amp, wig); C.netB = amp > 0 && ch === C.chOut ? [+feetL.toFixed(2), +amp.toFixed(2), +wig.toFixed(1)] : null;
  C.wig = wig; }
// the frame's hook (10_update, after jetPre): place the house once, the button, the sequences own the sticks
function chimPre(P, dt) { const C = CHIM; if (!C.on || selecting) return;
  C.playT = (C.playT || 0) + dt;
  if (C.built && !C.H.frx && chimFrxOk() && !C.st && C.where === 'out') chimTeardown();
  if (!C.built) { if (chimFrxOk()) chimMakeFrx(); else { if (C.playT < FRXWAIT || (C.tries++ % 30) !== 5) return; const s = chimSpot(); if (!s) { if (C.tries > 600) C.on = false; return; } C.H = s; chimMake(); } }
  if (C.H.frx && !C.st) { const F = window.FRXCHIM, br = !!(F && F.broken); if (br !== !!C.H.broken) { C.H.broken = br; if (C.chOut) C.chOut.visible = !br; if (C.star) C.star.visible = !br; } }
  if (C.star) C.star.rotation.y += dt * .8;
  if (typeof crWeather === 'function') crWeather(!!(C.H && player.pos.y > CHMT.pocketY - 60));
  if (C.H && C.H.pocket.visible && typeof chimRoomTick === 'function') { try { chimRoomTick(dt); } catch (e) { if (!C.rerr) { C.rerr = 1; console.warn('chimney room tick', e); } } }
  for (const f of C.flames || []) { f.scale.set(1 + .12 * Math.sin(performance.now() * .021 + f.id), 1 + .25 * Math.sin(performance.now() * .017 + f.id * 2), 1); }
  if (C.st) { chFreeze(P); try { chimStep(P, C.dbgT != null ? clamp(C.dbgT - C.t, 0, .05) : dt); } catch (e) { if (!C.err) { C.err = 1; console.warn('chimney', e && e.stack); } chEnd(C.where); }
    if (C.st && !isFinite(C.feet.x + C.feet.y + C.feet.z)) { if (C.err < 2) { C.err = 2; console.warn('chimney: non-finite feet', C.st, C.t); } chEnd(C.where); P.pos.copy(C.from || P.pos); }
    if (C.st) { P.pos.copy(C.feet); P.grounded = false; P.air = 1; P.jumpT = 9; P.yaw = (C.yawFace || 0) + (C.wig ? .32 * Math.sin(C.wig) : 0); } C.dbgGo = false; return; }
  if (C.where === 'in' && P.pos.distanceTo(C.H.P) > 40) { C.where = 'out'; C.H.pocket.visible = false; }
  const ride = (typeof JETV !== 'undefined' && JETV.ride) || P.kd || (P.hp ?? 1) <= 0, nTop = !ride && C.where === 'out' && chNearTop(P), nHearth = !ride && C.where === 'in' && chNearHearth(P);
  /* (d) TIPTOE (05zz_chimtip): the wake-up meter ticks while he is in the room; near the tree / the table the button is its job (LEAVE PRESENTS / EAT COOKIES) */
  if (typeof tipTick === 'function') { try { tipTick(P, dt, C.where === 'in' && !ride); } catch (e) { if (!C.terr) { C.terr = 1; console.warn('tiptoe', e); } } }
  let ta = null; if (!ride && C.where === 'in' && typeof tipAction === 'function') { try { ta = tipAction(P); } catch (e) {} }
  chimBtnShow(nTop || nHearth || !!ta, nTop ? 'CHIMNEY' : ta ? ta.label : 'UP THE CHIMNEY');
  const go = C.dbgGo || !!keys.KeyH; C.dbgGo = false; if (!go) { C.keyLock = false; return; } if (C.keyLock) return; C.keyLock = !!keys.KeyH;
  if (nTop) { C.roofSpot = P.pos.clone(); C.H.pocket.visible = true; chStart('down'); } else if (ta) ta.go(); else if (nHearth) chStart('up'); }
// the camera (DBG.camHook while a squeeze runs; then a short ease back to the game's own camera)
function chimCam(cam, P) { try { chimCam0(cam, P); } catch (e) { if (CHIM.err < 3) { CHIM.err = 3; console.warn('chimney cam', e && e.stack); } if (CHIM.st) chEnd(CHIM.where); DBG.camHook = CHIM.prevHook || null; } }
function chimCam0(cam, P) { const C = CHIM, now = performance.now(), dt = Math.min(.05, (now - (C.lastNow || now)) / 1000); C.lastNow = now;
  if (!C.st) { if (C.easeT < 0) { if (DBG.camHook === chimCam) DBG.camHook = C.prevHook || null; return; } C.easeT += dt; const u = Math.min(1, C.easeT / CHMT.ease), s = ease(u);
    cam.position.lerpVectors(C.easeP, _chA.copy(cam.position), s); cam.quaternion.slerpQuaternions(C.easeQ, _chQ.copy(cam.quaternion), s);
    if (Math.abs(cam.fov - C.fov0) > .05) { cam.fov += (C.fov0 - cam.fov) * Math.min(1, 6 * dt); cam.updateProjectionMatrix(); } if (u >= 1) { C.easeT = -1; cam.fov = C.fov0; cam.updateProjectionMatrix(); } return; }
  if (C.feet) { P.pos.copy(C.feet); root.position.copy(C.feet); root.rotation.set(0, P.yaw, 0); }
  if (!C.eye) return; cam.position.copy(C.eye); _chM.lookAt(C.eye, C.look, C.up || _chUp.set(0, 1, 0)); _chQ.setFromRotationMatrix(_chM);
  if (C.camLerpQ > 0) cam.quaternion.slerpQuaternions(_chQ, C.camQ, C.camLerpQ); else cam.quaternion.copy(_chQ);
  const f = C.fov0 + (CHMT.fov - C.fov0) * (C.st ? 1 : 0); if (Math.abs(cam.fov - f) > .05) { cam.fov += (f - cam.fov) * Math.min(1, 5 * dt); cam.updateProjectionMatrix(); } }
const _chQ = new THREE.Quaternion();
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'CHIMNEY HOUSE (one house near the start): ' + (CHIM.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHIM.on = !CHIM.on; if (CHIM.H) { CHIM.H.house.visible = CHIM.on; } chimBtnShow(false); lb(); }); perfRow('CHIMNEY', b);
  const t = document.createElement('button'); t.textContent = 'CHIMNEY: TAKE ME TO THE ROOF'; t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!CHIM.H || CHIM.st) return; if (CHIM.H.frx && FRXOK.spot) { player.pos.set(...FRXOK.spot); player.vel.set(0, 0, 0); CHIM.where = 'out'; return; } chW(CHIM.H.O, CHMH.cx, 0, CHMH.cz + 1.3, player.pos); player.pos.y = floorBelow(player.pos.x, player.pos.z, CHMH.top) + .05; player.vel.set(0, 0, 0); CHIM.where = 'out'; }); perfRow('CHIMNEY', t);
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['CHIMNEY BULGE (m)', 'bulgeA', .02, 0, 1], ['CHIMNEY BULGE WIDTH (m)', 'bulgeW', .05, .2, 1.5], ['CHIMNEY STUCK TIME (s)', 'stuck', .1, 0, 3], ['CHIMNEY SLIDE TIME (s)', 'slide', .1, .2, 3]])
    perfStep(l, () => CHMT[k], v => { CHMT[k] = v; }, st, lo, hi, v => (+v).toFixed(2), 'CHIMNEY'); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.chim = { CHIM, CHMT, CHMH, CHMR, go: () => { CHIM.dbgGo = true; }, pos: () => [player.pos.toArray().map(v => +v.toFixed(2)), player.grounded, +floorBelow(player.pos.x, player.pos.z, player.pos.y + .5).toFixed(2)], R: () => renderer, S: () => scene, FRXOK, st: () => CHIM.st || CHIM.where,
  roof: () => { if (!CHIM.H) return false; if (CHIM.H.frx && FRXOK.spot) { player.pos.set(...FRXOK.spot); player.vel.set(0, 0, 0); return player.pos.toArray(); } chW(CHIM.H.O, CHMH.cx, 0, CHMH.cz + 1.3, player.pos); player.pos.y = floorBelow(player.pos.x, player.pos.z, CHMH.top) + .05; player.vel.set(0, 0, 0); return player.pos.toArray(); },
  top: () => CHIM.H ? chTopOut(new THREE.Vector3()).toArray() : null, near: () => CHIM.H ? [chNearTop(player), chNearHearth(player)] : null }; }, 0);
// ---- MULTIPLAYER (producer + lane A's MP_AUDIT, b176: NETX rides the pose stream). Every phone puts the house on the same lot (it depends only on the
// city + the spawn), so the chimney is shared by position. ch on the pose stream: {p: 1} while this player is in the pocket (the others hide the puppet:
// it would hang in their sky at y 480), {b: [feet y (house local), amp, wig], h: [x, z]} while he squeezes through the OUTSIDE chimney (the others bulge
// their copy of it round his puppet, which their phone already draws on the roof). Event 'cs' = the soot POP at the rim (puffs + the pop sound there).
function chSoot(at, send) { for (let i = 0; i < 14; i++) puff(at.clone().add(_chA.set(rand(-.3, .3), .2, rand(-.3, .3))), new THREE.Vector3(rand(-1.5, 1.5), rand(2, 5), rand(-1.5, 1.5)), rand(.6, 1.1), .25, .9, 0x1c1a18, 0x5a5650, false, .85, 2, .6);
  if (!send) { try { sfxSet('pop', .5, .8, .95, at); } catch (e) {} return; }
  CHNET.tries++; try { if (typeof NET !== 'undefined' && NET.on && NET.myId != null && !NET.replay) { CHNET.sent++; netEv('cs', { p: [+at.x.toFixed(2), +at.y.toFixed(2), +at.z.toFixed(2)] }); } } catch (e) { CHNET.sendErr = String(e && e.message); } }
const CHNET = { hidN: 0, bulgeN: 0, pops: 0, err: 0, tries: 0, sent: 0 };
setTimeout(() => { if (typeof NETX === 'undefined') return;
  NETX.out.ch = () => { const C = CHIM; if (!C.H) return undefined; if (player.pos.y > CHMT.pocketY - 60) return { p: 1 }; if (C.netB) return { b: C.netB, h: [+C.H.x.toFixed(1), +C.H.z.toFixed(1)] }; return undefined; };
  NETX.in.ch = (P, v) => { const C = CHIM; const inP = !!(v && v.p);
    if (inP) { P.hid = 1; if (!P.chHid) { P.chHid = 1; CHNET.hidN++; } } else if (P.chHid) { P.chHid = 0; P.hid = 0; }
    const b = v && v.b, mine = !!(C.H && b && v.h && Math.hypot(v.h[0] - C.H.x, v.h[1] - C.H.z) < 2 && !C.st);
    if (mine) { chBulge(C.chOut, b[0], b[1], b[2]); P.chB = 1; CHNET.bulgeN++; } else if (P.chB) { P.chB = 0; if (C.chOut && !C.st) chBulge(C.chOut, -99, 0, 0); } };
  if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (m && m.e === 'cs') { try { if (CHIM.H && m.p) { CHNET.pops++; chSoot(new THREE.Vector3(m.p[0], m.p[1], m.p[2]), false); } } catch (e) { if (!CHNET.err) { CHNET.err = 1; console.warn('chimney net', e); } } return; } return f.apply(this, arguments); })(netEvent3);
  if (window.JAX && window.JAX.chim) window.JAX.chim.NETS = CHNET; }, 0);
