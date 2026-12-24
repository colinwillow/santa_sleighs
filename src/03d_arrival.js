// ---------------------------------------------------------------- THE ARRIVAL PIECE (build 563, his: "this piece I made in ROBITS was part of a level -- a
// platform ring... an animated part of the level with a couple of joints, constantly moving. It's pretty big and it's a platform. We made it out of GRID
// SHEETS so it deformed. Have it FLOATING IN THE AIR above the area right when you come into the level, pushed back a little").
// models/environment/platform_02.glb (skinned, clip 'level_move', 6 joints) floats over the arrival, set back up the view from the spawn, as a landmark.
// The look is ROBITS' deform asset (tools/ref/robits_ring): a QUAD wireframe (each quad's diagonal dropped) over a dark translucent fill, cyan -> magenta
// with displacement. It is CPU-SKINNED every frame (2,840 verts: one pass drives the look, the ripple and the collider -- ROBITS kept animated assets
// unmerged for the same reason), then every vertex rides a spring along its normal: shots, blasts, slams, landings and melee (the 03b warp feeds: wsBlast /
// wsWake) kick it and ring across it. WALKABLE: a heightfield of its up-facing triangles (cell ARR.cell m, rebuilt ARR.hz times a second) answers the
// player's box tests (07 overlaps) and groundUnder (03); standing on it she rides the surface under her feet.
// ring_platform.glb (ROBITS' walkable annulus, no clip) is on the switch too: perf panel LOOK, ARRIVAL PIECE PLATFORM / RING / OFF (santa.arrival).
// 2 draws (fill + wire), no textures.
const ARR = { look: 'CYANIDE', looks: ['CYANIDE', 'DARK', 'ROBITS'], mode: 'PLATFORM', modes: ['PLATFORM', 'RING', 'OFF'], files: { PLATFORM: 'platform_02', RING: 'ring_platform' }, W: { PLATFORM: 30, RING: 26 },
  wk: .45, warpR: 3.4, warpK: 260, warpS: 18, warpD: 6, up: 5, back: 66, side: -5, cell: .75, hz: 15, K: 36, damp: 6, amp: .55,   /* (589, his: "the grid deforming on it is way too much") ~45% of 588 (ARR.wk), settling quicker */ cur: null, loading: null, hf: null, ms: 0 };
try { const w = parseFloat(localStorage.getItem('santa.arrwk')); if (w >= 0 && w <= 1.5) ARR.wk = w * .45; } catch (e) {}
try { const m = localStorage.getItem('santa.arrival'); if (ARR.modes.includes(m)) ARR.mode = m; const l = localStorage.getItem('santa.arrlook'); if (ARR.looks.includes(l)) ARR.look = l; } catch (e) {}
function arrLook(l) { ARR.look = l; try { localStorage.setItem('santa.arrlook', l); } catch (e) {} const A = ARR.cur; if (A) arrShow(A); if (arrLook.lbl) arrLook.lbl(); }
// (build 573, his: "the lines were the PROPER lines -- the actual geometry... now the mapping is completely ARBITRARY... just COLOUR them differently. And
// the lines were DEFORMING... in three dimensions like the ground grid sheets"): every look draws the MODEL'S OWN quad wire (566's topology), sharing the
// deformed vertices with the surface under it. CYANIDE = the wire in OUR grid's colours over the painted plating + accent patches; DARK = the same wire
// over the dark translucent fill; ROBITS = 566's colours over the dark fill. (The 568 2 m inlay and the separate edge trims are gone.)
function arrShow(A) { const c = ARR.look === 'CYANIDE'; A.fill.visible = !c; A.wire.visible = true; A.body.visible = c; A.edge.visible = false; }
const _arV = new THREE.Vector3(), _arM = new THREE.Matrix4();
function arrSet(m) { if (!ARR.modes.includes(m)) return; ARR.mode = m; try { localStorage.setItem('santa.arrival', m); } catch (e) {} arrDrop(); if (arrSet.lbl) arrSet.lbl(); }
function arrDrop() { const A = ARR.cur; if (!A) return; scene.remove(A.fill, A.wire, A.body, A.edge, A.holder); for (const o of [A.fill, A.wire, A.body, A.edge]) o.geometry.dispose(); ARR.cur = null; ARR.hf = null; }
function arrLoad(mode) { if (ARR.loading === mode) return; ARR.loading = mode;
  gltfLoader.load('./models/environment/' + ARR.files[mode] + '.glb?v=' + BUILD, g => { ARR.loading = null; if (ARR.mode !== mode || ARR.cur) return; arrMake(g, mode); }, undefined, e => { ARR.loading = null; console.warn('arrival piece', e); }); }
function arrMake(g, mode) {
  let sm = null; g.scene.traverse(o => { if (!sm && o.isMesh) sm = o; }); if (!sm) return;
  const holder = new THREE.Group(); holder.add(g.scene); holder.visible = true; sm.visible = false; sm.frustumCulled = false; scene.add(holder);   /* the bones live here; the source mesh never draws */
  const geo = sm.geometry, BP = geo.attributes.position, n = BP.count, idx = geo.index ? geo.index.array : Array.from({ length: n }, (_, i) => i);
  const mixer = new THREE.AnimationMixer(g.scene), clip = g.animations.find(c => c.name === 'level_move') || null; if (clip) mixer.clipAction(clip).play();
  const A = { mode, holder, sm, mixer, n, idx, W: new Float32Array(n * 3), Wp: new Float32Array(n * 3), N: new Float32Array(n * 3), d: new Float32Array(n), vd: new Float32Array(n), px: new Float32Array(n), pz: new Float32Array(n), vx: new Float32Array(n), vz: new Float32Array(n), fl: new Float32Array(n), shocks: [], hfT: 0, t: 0 };
  // size + place: skin once at rest, measure, scale to a landmark, float it over the arrival, set back up the view (she arrives facing +Z)
  g.scene.updateMatrixWorld(true); arrSkin(A); let x0 = 1e9, x1 = -1e9, y0 = 1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { const x = A.W[i * 3], y = A.W[i * 3 + 1], z = A.W[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const s = ARR.W[mode] / Math.max(.01, x1 - x0, z1 - z0); g.scene.scale.multiplyScalar(s);
  holder.position.set(HUB.x - (x0 + x1) / 2 * s, ARR.up - y0 * s, HUB.z - (z0 + z1) / 2 * s);   /* (build 607) THE PLUS: it hangs over the hub's dais, the focal point of every start */
  g.scene.updateMatrixWorld(true); holder.updateMatrixWorld(true); arrSkin(A); A.Wp.set(A.W);
  // the display: one position buffer (skinned + the ripple) shared by the fill and the quad wire
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), col = new THREE.BufferAttribute(new Float32Array(n * 3), 3); pos.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', pos); fg.setIndex(Array.from(idx));
  A.fill = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0x0b0920, transparent: true, opacity: .62, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3, fog: false }));   /* a landmark: it reads through the haze */
  // the QUAD wire: every edge but a quad's diagonal (an edge shared by two coplanar triangles that is the longest side of both)
  const tri = idx.length / 3, nrm = new Float32Array(tri * 3), E = new Map(), P3 = i => [A.W[i * 3], A.W[i * 3 + 1], A.W[i * 3 + 2]], L2 = (a, b) => { const p = P3(a), q = P3(b); return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; };
  for (let t = 0; t < tri; t++) { const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], p = P3(a), q = P3(b), r = P3(c), ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nrm[t * 3] = nx / l; nrm[t * 3 + 1] = ny / l; nrm[t * 3 + 2] = nz / l;
    const ls = [[a, b], [b, c], [c, a]].map(([u, v]) => L2(u, v)), mx = Math.max(...ls);
    [[a, b], [b, c], [c, a]].forEach(([u, v], k) => { const key = u < v ? u * 65536 + v : v * 65536 + u; const e = E.get(key) || { u, v, t: [], longest: [] }; e.t.push(t); e.longest.push(ls[k] >= mx - 1e-9); E.set(key, e); }); }
  const wi = []; for (const e of E.values()) { if (e.t.length === 2 && e.longest[0] && e.longest[1]) { const p = e.t[0] * 3, q = e.t[1] * 3; if (nrm[p] * nrm[q] + nrm[p + 1] * nrm[q + 1] + nrm[p + 2] * nrm[q + 2] > .995) continue; } wi.push(e.u, e.v); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', pos); wg.setAttribute('color', col); wg.setIndex(wi);
  A.wire = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: .95, fog: false }));
  for (const o of [A.fill, A.wire]) { o.frustumCulled = false; o.userData.noLook = true; scene.add(o); }
  // THE CYANIDE LOOK (build 567, his: "it doesn't fit our game aesthetic... texture it and make its grid look like OUR grid -- metal, or stone, or lasers"):
  // the world blocks' own painted plating (01 pjMat, a tech panel style) on the skinned surface, box-mapped from the REST pose so the paint rides the
  // animation; our grid as a thin cyan neon INLAY (every 2 m) that flares magenta where the surface is hit (aDsp); and glowing neon EDGE trims on its rims
  // and creases (cyan, magenta on the lower lips) -- the kerb / tower trims. The ripple still bends it all.
  { const uv = new Float32Array(n * 2), nr = new THREE.BufferAttribute(new Float32Array(n * 3), 3), ds = new THREE.BufferAttribute(new Float32Array(n), 1); nr.setUsage(THREE.DynamicDrawUsage); ds.setUsage(THREE.DynamicDrawUsage);
    arrNormals(A); const W = A.W, N = A.N;
    for (let i = 0; i < n; i++) { const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]), az = Math.abs(N[i * 3 + 2]), x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2];
      const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y]; uv[i * 2] = u; uv[i * 2 + 1] = v; }   /* one painted panel per metre (the inlay every 2) */
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', pos); bg.setAttribute('normal', nr); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.setAttribute('aDsp', ds); bg.setIndex(Array.from(idx));
    const m = pjMat(0), prev = m.onBeforeCompile; m.side = THREE.DoubleSide; m.color.setRGB(1.7, 1.65, 1.8); m.metalness = .35; m.roughness = .5; m.polygonOffset = true; m.polygonOffsetFactor = 1.5; m.polygonOffsetUnits = 3;   /* the wire draws ON it */   /* the plating a shade brighter + a little metal sheen: it hangs in the sky, lit from below by the city */
    m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r);
      sh.vertexShader = 'attribute float aDsp; varying float vDsp; varying vec2 vAuv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vDsp = aDsp; vAuv = uv;');
      sh.fragmentShader = 'varying float vDsp; varying vec2 vAuv;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.2, .25, 1.) * pow(clamp(abs(vDsp) / .3, 0., 1.), 2.) * .3;   /* a faint magenta heat where it's displaced */`); };
    m.customProgramCacheKey = () => 'arrpj1';
    // (build 569, his: "add the accent painted patches to the platform") the accent layer (03c), the world blocks' pj family, read from the REST pose
    // (aRest / aRestN) so the patches ride the animation instead of sliding over it
    bg.setAttribute('aRest', new THREE.BufferAttribute(Float32Array.from(W), 3)); bg.setAttribute('aRestN', new THREE.BufferAttribute(Float32Array.from(N), 3));
    if (!ACCENT.arr) ACCENT.arr = Object.assign({}, ACCENT.pj, { d: .95, s: 1.1, g: .26 });
    accentPatch(m, 'arr'); { const p2 = m.onBeforeCompile, k2 = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) { p2.call(this, sh, r); const mk = 'vAcN = uAc0.w < 0. ? objectNormal : mat3(modelMatrix) * acNo; }';
        if (sh.vertexShader.indexOf(mk) >= 0) sh.vertexShader = 'attribute vec3 aRest; attribute vec3 aRestN;\n' + sh.vertexShader.replace(mk, mk + ' vAcW = aRest; vAcN = aRestN;'); };
      m.customProgramCacheKey = function () { return k2.call(this) + '|arrRest'; }; }
    A.body = new THREE.Mesh(bg, m); A.body.castShadow = false; A.body.receiveShadow = true; A.nrm = nr; A.dsp = ds;
    // the trims: boundary edges + creases sharper than ~45 degrees
    const ei = []; for (const e of E.values()) { if (e.t.length === 1) ei.push(e.u, e.v); else if (e.t.length === 2) { const p = e.t[0] * 3, q = e.t[1] * 3; if (nrm[p] * nrm[q] + nrm[p + 1] * nrm[q + 1] + nrm[p + 2] * nrm[q + 2] < .7) ei.push(e.u, e.v); } }
    const ec = new THREE.BufferAttribute(new Float32Array(n * 3), 3); ec.setUsage(THREE.DynamicDrawUsage); let ymid = 0; for (let i = 0; i < n; i++) ymid += W[i * 3 + 1]; A.ymid = ymid / n;
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', pos); eg.setAttribute('color', ec); eg.setIndex(ei);
    A.edge = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, fog: false })); A.ecol = ec;
    for (const o of [A.body, A.edge]) { o.frustumCulled = false; scene.add(o); } A.edge.userData.noLook = true; }
  A.pos = pos; A.col = col; ARR.cur = A; arrShow(A); arrNormals(A); arrHF(A); }
// skin every vertex into the world (three's own skinning maths, on the CPU)
function arrSkin(A) { const sm = A.sm, P = sm.geometry.attributes.position, W = A.W, sk = sm.isSkinnedMesh;
  for (let i = 0; i < A.n; i++) { _arV.fromBufferAttribute(P, i); if (sk) sm.applyBoneTransform(i, _arV); _arV.applyMatrix4(sm.matrixWorld); W[i * 3] = _arV.x; W[i * 3 + 1] = _arV.y; W[i * 3 + 2] = _arV.z; } }
function arrNormals(A) { const N = A.N, W = A.W, I = A.idx; N.fill(0);
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], vx = W[c] - W[a], vy = W[c + 1] - W[a + 1], vz = W[c + 2] - W[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const o of [a, b, c]) { N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } }
// the walkable HEIGHTFIELD: every up-facing triangle rasterised into cells (top = the highest surface in the cell)
function arrHF(A) { const W = A.W, I = A.idx, c = ARR.cell; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < A.n; i++) { x0 = Math.min(x0, W[i * 3]); x1 = Math.max(x1, W[i * 3]); z0 = Math.min(z0, W[i * 3 + 2]); z1 = Math.max(z1, W[i * 3 + 2]); }
  const nx = Math.ceil((x1 - x0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1, top = new Float32Array(nx * nz).fill(-1e9);
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, cc = I[t + 2] * 3, ax = W[a], ay = W[a + 1], az = W[a + 2], bx = W[b], by = W[b + 1], bz = W[b + 2], cx = W[cc], cy = W[cc + 1], cz = W[cc + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, Nx = uy * vz - uz * vy, Ny = uz * vx - ux * vz, Nz = ux * vy - uy * vx, Nl = Math.hypot(Nx, Ny, Nz) || 1;
    if (Math.abs(Ny) / Nl < .55) continue; const den = ux * vz - uz * vx; if (Math.abs(den) < 1e-9) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / c)), k0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / c)), k1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, cz) - z0) / c));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const px = x0 + (i + .5) * c - ax, pz = z0 + (k + .5) * c - az, s = (px * vz - pz * vx) / den, r = (ux * pz - uz * px) / den;
      if (s < -.08 || r < -.08 || s + r > 1.08) continue; const y = ay + uy * s + vy * r, q = k * nx + i; if (y > top[q]) top[q] = y; } }
  ARR.hf = { x0, z0, nx, nz, top }; }
// the up-facing triangle under (x, z) whose surface is highest at or just below y (+.5): its index, barycentrics and the point
function arrTri(W, I, x, z, y) { let best = null;
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = W[a], az = W[a + 2], ux = W[b] - ax, uz = W[b + 2] - az, vx = W[c] - ax, vz = W[c + 2] - az, den = ux * vz - uz * vx;
    if (Math.abs(den) < 1e-9) continue; const px = x - ax, pz = z - az, s = (px * vz - pz * vx) / den, r = (ux * pz - uz * px) / den; if (s < -.001 || r < -.001 || s + r > 1.001) continue;
    const uy = W[b + 1] - W[a + 1], vy = W[c + 1] - W[a + 1], Ny = ux * vz - uz * vx, Nl = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, Ny) || 1; if (Math.abs(Ny) / Nl < .55) continue;
    const yy = W[a + 1] + uy * s + vy * r; if (yy <= y + .5 && (!best || yy > best.y)) best = { t, s, r, x, y: yy, z }; } return best; }
function arrTopAt(x, z) { const H = ARR.hf; if (!H) return -1e9; const i = Math.floor((x - H.x0) / ARR.cell), k = Math.floor((z - H.z0) / ARR.cell); if (i < 0 || k < 0 || i >= H.nx || k >= H.nz) return -1e9; return H.top[k * H.nx + i]; }
// the collision hooks (07 overlaps, 03 groundUnder): a cell's top is a slab .6 m thick
function arrOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { const H = ARR.hf; if (!H || GF.local) return; const c = ARR.cell;
  const i0 = Math.max(0, Math.floor((minx - H.x0) / c)), i1 = Math.min(H.nx - 1, Math.floor((maxx - H.x0) / c)), k0 = Math.max(0, Math.floor((minz - H.z0) / c)), k1 = Math.min(H.nz - 1, Math.floor((maxz - H.z0) / c));
  const up = player.vel.y > .05;   /* (build 574) ONE-WAY (ROBITS Platform: "jump through from below, land on top"): rising, she passes through; a slab only holds feet already on / above it */
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const t = H.top[k * H.nx + i]; if (t < -1e8 || maxy <= t - .6 || miny >= t || up || (ARR.lastY != null ? ARR.lastY < t - .12 : miny < t - .3)) continue;   /* solid only if her feet were on / above it at the end of the last frame (a big frame step can't skip it) */ out.push(H.x0 + i * c, t - .6, H.z0 + k * c, H.x0 + (i + 1) * c, t, H.z0 + (k + 1) * c); } }
function arrGround(x, z, y) { if (GF.local) return -1e9; const t = arrTopAt(x, z); return t <= y + .3 ? t : -1e9; }
// the warp's kicks (03b wsBlast / wsWake): a punch along the normals + a ring that runs across the piece; p world, power in the sheet's units
// THE PASS-THROUGH SOUND (build 589, his: "I don't like that noise"): a soft electric shimmer -- our own whoosh slowed + low-passed, a faint foot-jet
// pfft an octave up on top; short, low-mid, no seal sound
function arrPassSfx() { if (!AC) return; const now = AC.currentTime, out = OUT();
  for (const [set, v, rate, f] of [['whoosh', .32, .62, 1400], ['fj_pfft', .14, 1.6, 3200]]) { const L = SNDS[set], buf = sndGet(L[Math.floor(Math.random() * L.length)]); if (!buf) continue;
    const src = AC.createBufferSource(), lp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = buf; src.playbackRate.value = rate * rand(.95, 1.05); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 2.2;
    g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(.001, now + .45); src.connect(lp); lp.connect(g); g.connect(out); src.start(now); src.stop(now + .5); } }
function arrKick(p, power, R, ring = true) { const A = ARR.cur; power *= ARR.wk; if (!A || !(power > 0)) return; const H = ARR.hf; if (H && (p.x < H.x0 - R || p.z < H.z0 - R || p.x > H.x0 + H.nx * ARR.cell + R || p.z > H.z0 + H.nz * ARR.cell + R)) return;
  const W = A.W, vk = power * .12, R2 = R * R; let hit = false;
  for (let i = 0; i < A.n; i++) { const dx = W[i * 3] - p.x, dy = W[i * 3 + 1] - p.y, dz = W[i * 3 + 2] - p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R2) continue; A.vd[i] -= vk * (1 - Math.sqrt(d2) / R); hit = true; }
  if (hit && ring) { A.shocks.push({ p: p.clone(), r: 0, str: power * .06, life: 1 }); if (A.shocks.length > 8) A.shocks.shift(); } }
function arrTick(dt) { const t0 = performance.now();
  if (HOMEW || ARR.mode === 'OFF' || selecting || (typeof CZ !== 'undefined' && CZ.on)) { if (ARR.cur) arrDrop(); return; }
  if (!ARR.cur || ARR.cur.mode !== ARR.mode) { if (ARR.cur) arrDrop(); arrLoad(ARR.mode); return; }
  const A = ARR.cur; A.t += dt; A.mixer.update(dt); A.sm.parent && A.holder.updateMatrixWorld(true);
  A.Wp.set(A.W); arrSkin(A);
  arrHF(A); if ((A.hfT -= dt) <= 0) { A.hfT = 1 / ARR.hz; arrNormals(A); }   /* (build 567) the collider every frame: it matches the pose she stands on exactly */
  // the springs along the normals + the rings
  const W = A.W, N = A.N, d = A.d, vd = A.vd, dm = Math.exp(-ARR.damp * dt), K = ARR.K, amp = ARR.amp;
  for (let s = A.shocks.length - 1; s >= 0; s--) { const S = A.shocks[s]; S.r += 14 * dt; S.life -= dt * 1.1; if (S.life <= 0) { A.shocks.splice(s, 1); continue; }
    const band = 1.4, f0 = S.str * S.life * dt * 30, R2 = (S.r + band) ** 2, Ri = Math.max(0, S.r - band);
    for (let i = 0; i < A.n; i++) { const dx = W[i * 3] - S.p.x, dy = W[i * 3 + 1] - S.p.y, dz = W[i * 3 + 2] - S.p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R2) continue; const r = Math.sqrt(d2); if (r <= Ri) continue;
      vd[i] += Math.sin(i * 1.9 + S.r * 2) * (1 - Math.abs(r - S.r) / band) * f0; } }
  const P = A.pos.array, C = A.col.array, ourCol = ARR.look !== 'ROBITS';
  // THE PLASMA WARP (build 574, his: "jump UP THROUGH THE BOTTOM of the platform, and the platform would PLASMA WARP around you: the lines would PART"; ROBITS
  // _platDeformFeed): airborne inside the slab's band, the verts around her body AT / ABOVE her are peeled away horizontally -- a hole opens round her and
  // closes behind (their springs pull them home), the opened lines flash; a plasma 'wah' on the break-through (throttled), a softer one as it seals
  { const Pl = player, pc = _arV.set(Pl.pos.x, Pl.pos.y + .9, Pl.pos.z), R = ARR.warpR; let hit = 0;
    if (!Pl.grounded && !GF.local && !A.ride) for (let i = 0; i < A.n; i++) { const o = i * 3, hx = W[o] - pc.x, hz = W[o + 2] - pc.z, hy = W[o + 1] - pc.y; if (hy < -2.2) continue; const d3 = Math.hypot(hx, hy, hz); if (d3 >= R) continue;
      const fo = 1 - d3 / R, hd = Math.hypot(hx, hz) || .01, k = fo * fo * ARR.warpK * ARR.wk * dt; A.vx[i] += hx / hd * k; A.vz[i] += hz / hd * k; A.fl[i] = Math.max(A.fl[i], Math.min(1, fo * 1.6)); hit++; }
    if (hit > 6 && !A.phasing) { A.phasing = true; A.passSnd = false; A.passY0 = Pl.pos.y; A.passTop = arrTopAt(Pl.pos.x, Pl.pos.z); arrKick(pc, 3, 2.2); }
    /* (build 589, his: "ONLY if you jump from the BOTTOM up through it"): the moment her feet come up out of the top, having started a body-length below it */
    if (A.phasing && !A.passSnd && A.passTop > -1e8 && A.passY0 < A.passTop - .9 && Pl.pos.y >= A.passTop - .15 && Pl.vel.y > 0) { const now = performance.now(); A.passSnd = true; if (now > (A.sndT || 0)) { A.sndT = now + 600; arrPassSfx(); } }
    if (hit <= 6 && A.phasing) A.phasing = false; }
  const kp = ARR.warpS, dp = Math.exp(-ARR.warpD * dt), FL = A.fl;
  for (let i = 0; i < A.n; i++) { vd[i] = (vd[i] - d[i] * K * dt) * dm; d[i] = Math.max(-amp, Math.min(amp, d[i] + vd[i] * dt)); const o = i * 3, dd = d[i];
    A.vx[i] = (A.vx[i] - A.px[i] * kp * dt) * dp; A.vz[i] = (A.vz[i] - A.pz[i] * kp * dt) * dp; A.px[i] += A.vx[i] * dt; A.pz[i] += A.vz[i] * dt; FL[i] *= Math.exp(-2.5 * dt);
    P[o] = W[o] + N[o] * dd + A.px[i]; P[o + 1] = W[o + 1] + N[o + 1] * dd; P[o + 2] = W[o + 2] + N[o + 2] * dd + A.pz[i];
    const tt = Math.min(1, Math.max(Math.abs(dd) / .35, Math.hypot(A.px[i], A.pz[i]) / .8, FL[i])), u = tt * tt, rim = .55 + .45 * tt;   /* cyan at rest, magenta when displaced (HDR: it blooms) */
    if (ourCol) { const P4 = WSHPAL.cube, sg = tt * 3, si = Math.min(2, sg | 0), f = sg - si, a = P4[si], b = P4[si + 1], k = WSH.bright * (WSH.restA + WSH.defA * tt) * 1.6 / 255;   /* OUR grid: the sheet's ramp + brightness */
      C[o] = (a[0] + (b[0] - a[0]) * f) * k; C[o + 1] = (a[1] + (b[1] - a[1]) * f) * k; C[o + 2] = (a[2] + (b[2] - a[2]) * f) * k; }
    else { C[o] = (.25 + (1.9 - .25) * u) * 1.6 * rim; C[o + 1] = (1.5 - 1.25 * u) * 1.6 * rim; C[o + 2] = (1.9 - .4 * u) * 1.6 * rim; } }
  A.pos.needsUpdate = true; A.col.needsUpdate = true;
  if (ARR.look === 'CYANIDE') { const D = A.dsp.array, E = A.ecol.array, NR = A.nrm.array; for (let i = 0; i < A.n; i++) { D[i] = d[i]; const o = i * 3, f = Math.min(1, Math.abs(d[i]) / .3), lo = W[o + 1] < A.ymid ? 1 : 0;
      E[o] = (lo ? 2.4 : .25 + 2.1 * f) * 1.5; E[o + 1] = (lo ? .4 : 1.6 - 1.2 * f) * 1.5; E[o + 2] = (lo ? 1.9 : 2.3 - .4 * f) * 1.5; }
    A.dsp.needsUpdate = true; A.ecol.needsUpdate = true; if (A.hfT === 1 / ARR.hz || A.nrmT !== A.hfT) { NR.set(A.N); A.nrm.needsUpdate = true; A.nrmT = A.hfT; } }
  // she RIDES it (build 567, his: "when it's moving up she's glitching up with it -- not smooth"): the moving-platform way. The triangle under her feet in
  // LAST frame's pose, the same barycentric point in THIS pose -> she moves by exactly that delta (x, y, z), and her feet sit on the surface; she stays
  // grounded (no fall / land flicker as it rises). Physics ran earlier this frame against last frame's collider; this carries her into the new one.
  const Pl = player; A.ride = false;
  if (!GF.local && (Pl.grounded || A.wasOn) && Pl.vel.y <= .5) { const T = arrTri(A.Wp, A.idx, Pl.pos.x, Pl.pos.z, Pl.pos.y);
    if (T && Math.abs(Pl.pos.y - T.y) < .3) { const I = A.idx, a = I[T.t] * 3, b = I[T.t + 1] * 3, c = I[T.t + 2] * 3, w0 = 1 - T.s - T.r;
      const nx = W[a] * w0 + W[b] * T.s + W[c] * T.r, ny = W[a + 1] * w0 + W[b + 1] * T.s + W[c + 1] * T.r, nz = W[a + 2] * w0 + W[b + 2] * T.s + W[c + 2] * T.r;
      const dy = ny - T.y; Pl.pos.x += nx - T.x; Pl.pos.z += nz - T.z; Pl.pos.y = ny; Pl.grounded = true; if (Pl.vel.y < 0) Pl.vel.y = 0; A.ride = true; A.vy = dy / Math.max(dt, 1e-4); } }
  A.wasOn = A.ride; ARR.lastY = Pl.pos.y;
  ARR.ms += (performance.now() - t0 - ARR.ms) * .05; }
setTimeout(() => { const lb = document.createElement('button'); arrLook.lbl = () => lb.textContent = 'ARRIVAL LOOK ' + ARR.look; arrLook.lbl();
  lb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); arrLook(ARR.looks[(ARR.looks.indexOf(ARR.look) + 1) % ARR.looks.length]); sfxSet('ui', .5, 1.1, 1.2); });
  if (typeof perfRow === 'function') perfRow('LOOK', lb);
  { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif' }); const t = document.createElement('span'), i = document.createElement('input');
    t.style.minWidth = '118px'; i.type = 'range'; i.min = 0; i.max = 1.5; i.step = .05; i.value = ARR.wk / .45; i.style.flex = '1'; const l = () => t.textContent = 'ARRIVAL WARP ' + (ARR.wk / .45).toFixed(2); l();
    for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation()); i.addEventListener('input', () => { ARR.wk = +i.value * .45; l(); try { localStorage.setItem('santa.arrwk', i.value); } catch (e) {} }); r.append(t, i);
    if (typeof perfRow === 'function') perfRow('LOOK', r); } }, 0);
setTimeout(() => { const b = document.createElement('button'); arrSet.lbl = () => b.textContent = 'ARRIVAL PIECE ' + ARR.mode; arrSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); arrSet(ARR.modes[(ARR.modes.indexOf(ARR.mode) + 1) % ARR.modes.length]); sfxSet('ui', .5, 1.1, 1.2); });
  if (typeof perfRow === 'function') perfRow('LOOK', b); else { const row = document.querySelector('#perf .prow'); if (row) row.appendChild(b); }
  if (window.JAX) window.JAX.arrival = { ARR, look: arrLook, set: arrSet, kick: (x, y, z, pw, R) => arrKick(new THREE.Vector3(x, y, z), pw, R) }; }, 0);
// ---- (the heat hunt, Colin Dec 6: "the phone gets HOT") THE ARRIVAL PIECE SLEEPS: profiled at ~1.5 ms of CPU EVERY frame (2,840 verts CPU-skinned + a spring
// each + the collider) wherever she was. Now: out of the camera's view and not near her -> it is skipped (its time banked); far (> ARRS.far m) -> every
// ARRS.every-th frame with the banked time (the animation keeps its pace); near / on it -> every frame as before. Perf LOOK: ARRIVAL PIECE SLEEP.
const ARRS = { on: true, far: 60, every: 3, acc: 0, k: 0, skipped: 0, ran: 0 }; try { if (localStorage.getItem('santa.arrsleep') === '0') ARRS.on = false; } catch (e) {}
const _arsF = new THREE.Frustum(), _arsM = new THREE.Matrix4(), _arsS = new THREE.Sphere(), _arsC = new THREE.Vector3();
arrTick = (at => function (dt) { const A = ARR.cur; if (!ARRS.on || !A || !A.holder || ARR.mode === 'OFF' || selecting) return at.apply(this, arguments);
  A.holder.getWorldPosition(_arsC); const P = player, d = Math.hypot(P.pos.x - _arsC.x, P.pos.z - _arsC.z), R = (ARR.W[ARR.mode] || 30) * .75, near = d < R + 12 || A.ride || A.phasing;
  ARRS.acc += dt; if (near) { const t = ARRS.acc; ARRS.acc = 0; ARRS.ran++; return at.call(this, t); }
  _arsM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _arsF.setFromProjectionMatrix(_arsM); _arsS.set(_arsC, R + 6);
  if (!_arsF.intersectsSphere(_arsS)) { ARRS.skipped++; if (ARRS.acc > 1) ARRS.acc = 1; return; } /* out of view: asleep */
  if (d > ARRS.far && ++ARRS.k % ARRS.every) { ARRS.skipped++; return; } /* far: a third of the frames */
  const t = Math.min(ARRS.acc, .2); ARRS.acc = 0; ARRS.ran++; return at.call(this, t); })(arrTick);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARRIVAL PIECE SLEEP: ' + (ARRS.on ? 'ON (off-screen / far it rests)' : 'OFF (every frame)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARRS.on = !ARRS.on; lb(); try { localStorage.setItem('santa.arrsleep', ARRS.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.ARRS = ARRS; }, 0);
