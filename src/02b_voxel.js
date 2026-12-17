// ---------------------------------------------------------------- THE VOXEL MESHER SANDBOX (build 248+, ?sb=voxel; his: "what if the cube itself was
// built of cubes, so you're actually whittling away at the world? ... only render the outer shell, only recompute what you're shooting, and solidify it
// into a shape so you're not drawing each cube individually").
// CHUNKED GREEDY MESHING, the standard answer:
//   * THE GRID: one byte per voxel (0 = air, else 1 + its PJ block style), VOX.n per axis, VOX.vs m each (1 m; 0.5 m on the switch / ?vs=0.5).
//     A solid 40 m cube = 64,000 voxels (512,000 at 0.5 m) -- interior voxels cost one byte and NOTHING to draw.
//   * CHUNKS of VOX.CS^3 voxels: each is ONE mesh holding only its EXPOSED faces (a face exists only where the neighbour is air), GREEDY-merged:
//     coplanar same-style faces in a slice become the biggest rectangles that fit, so an untouched 16 x 16 face is ONE quad (2 tris), not 256.
//     One geometry group per block style in it (a chunk = 1-3 draws), each chunk frustum-culled by its own bounds.
//   * DIRTY + BUDGET: a carved voxel marks its chunk (and the neighbour chunk when it sits on a border) dirty; at most VOX.budget chunks rebuild per
//     frame from a queue. Collision is instant (it reads the grid), only the picture waits a frame or two.
//   * THE LOOK survives the merge: the paint is the game's own PJ block paint (01_world PJCODE / pjPaint), but the cell and its face uv come from the
//     WORLD position in the shader (cell = floor(p / vs), uv = fract(p / vs) on the face plane), so one big quad still paints as single blocks, with
//     a fake bevel (the normal tilts in the last few % of each cell) and the grout at every cell boundary. 'Up' = the cube face the cell is under.
//   * COLLISION reads the grid directly: overlaps() (07) asks voxOverlaps for the solid voxels in its box; cellAt (01) / gravCellAt (00b) fall back
//     to voxAt; bullets (09 bulletHit) and blasts (03 explode) carve; the chips fly as the game's PJ debris, falling to the cube along ITS gravity.
// THE NUMBERS (perf panel: tap the BUILD badge) -- voxels, chunks, quads / tris drawn, draws, rebuilds this frame, last rebuild ms.
// VERSUS THE CURRENT WAY (01_world: one instanced 12-tri bevelled box per 0.5 m cell, the BURIED ones hidden), the same solid 40 m cube:
//   instanced 0.5 m cells: 512,000 cells (MAXCELLS is 22,000 -- it cannot even be built); just its shell = 80^3 - 78^3 = 37,448 visible cells
//     = 449k tris, + a JS object, a Map entry and 76 B of instance data per cell (~ 512k objects / ~40 MB for the whole cube), draws = 1 per
//     shard per family. Carving re-uploads the shard's whole instance buffer.
//   chunked greedy, 1 m voxels (MEASURED, build 253): 64 KB of grid, 27 chunks (26 with faces); untouched = 126 quads = 252 TRIS in all (the
//     magenta edge trim splits some faces), ~17 chunks / 29 draws in view. Two 3.5 m blast craters: 294 quads. Built in ~45 ms; a chunk rebuild 0.5-1.2 ms.
//     0.5 m voxels: 512 KB of grid, 125 chunks (98 with faces), 270 quads = 540 tris untouched, ~50 chunks / 72 draws in view; two craters: 819 quads.
//   => ~1,800x fewer triangles than the instanced shell, ~80x less memory, and carving costs one or two small chunk rebuilds. DRAWS are the cost
//     to watch (one per chunk per style in view): 1 m voxels + 16^3 chunks is the sweet spot; 0.5 m would want 32^3 chunks.
// MOVING THE GAME ONTO IT (not done -- his call): the cube zone first: its body becomes this grid (the PJ playgrounds as voxel styles written into it, so
//   switches / towers stay), gravity + collision already read it. Then the flat world: one grid per city chunk (01's CHUNK streaming already loads by
//   chunk), the building generator writing voxels instead of addCell; the 'sid' structures + collapse would need a voxel flood-fill. Far LOD per chunk.
var VOX = null; // (a var: the hooks in 00b / 01 / 07 may ask before this part has run -- it reads null = no voxels)
const VOXSB = /[?&]sb=voxel\b/.test(location.search);
function voxNew(vs) {
  const old = VOX; if (old) { for (const C of old.chunks) if (C.mesh) { scene.remove(C.mesh); C.mesh.geometry.dispose(); } }
  const H = 20, n = Math.round(2 * H / vs), CS = 16, nc = Math.ceil(n / CS);
  const c = old ? old.c : new THREE.Vector3(0, 300, (typeof CZ !== 'undefined' && CZ.on) ? 140 : 0);
  const V = VOX = { on: true, vs, H, n, CS, nc, c, org: new THREE.Vector3(c.x - H, c.y - H, c.z - H), g: new Uint8Array(n * n * n), chunks: [], dirty: [], dset: new Set(),
    budget: 2, blastK: 1.15, grav: .6, cutR: 4.5, holes: new Map(), rain: [], racc: 0, reg: old ? old.reg : { on: true, delay: 12, rate: 40, fall: .55, height: 7 }, rbN: 0, rbMs: 0, rbTot: 0, solid: 0, mats: old ? old.mats : null, U: old ? old.U : { uCZ: { value: new THREE.Vector4(c.x, c.y, c.z, H) }, uVS: { value: vs }, uCut: { value: new THREE.Vector4() }, uCamP: { value: new THREE.Vector3() }, uCutUp: { value: new THREE.Vector3(0, 1, 0) } } };
  V.U.uVS.value = vs;
  // the cube's layers, by depth under its surface (in metres): a bolted grey CRUST, magenta TRIM along its 12 edges, dark FOUNDATION stone inside,
  // and a glowing cyan GLASS core 7 m round the centre -- something to dig for
  const m = n - 1, core = 7 / vs;
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const di = Math.min(i, m - i), dj = Math.min(j, m - j), dk = Math.min(k, m - k), dep = Math.min(di, dj, dk) * vs;
    const edge = (di * vs < 1) + (dj * vs < 1) + (dk * vs < 1) >= 2;
    const r = Math.hypot(i - m / 2, j - m / 2, k - m / 2);
    let st = dep < 1 ? (edge ? 2 : 0) : 5; if (r < core) st = 4;
    V.g[i + n * (j + n * k)] = st + 1; }
  V.solid = n * n * n;
  for (let ck = 0; ck < nc; ck++) for (let cj = 0; cj < nc; cj++) for (let ci = 0; ci < nc; ci++) V.chunks.push({ ci, cj, ck, mesh: null, quads: 0, groups: 0 });
  if (!V.mats) V.mats = [];
  const t0 = performance.now(); for (const C of V.chunks) voxMesh(C); V.buildMs = performance.now() - t0;
  return V;
}
const voxI = (i, j, k) => i + VOX.n * (j + VOX.n * k);
function voxGet(i, j, k) { const n = VOX.n; if (i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= n) return 0; return VOX.g[i + n * (j + n * k)]; }
// ---- the material: the PJ paint, its cell + face uv from the world position (so a merged quad still paints block by block)
function voxMat(st) {
  const V = VOX; if (V.mats[st]) return V.mats[st];
  const m = new THREE.MeshStandardMaterial({ roughness: .72, metalness: .12, side: THREE.DoubleSide });   /* back faces = the SECTION fill: seen only through the cutaway, solid reads as solid */
  m.onBeforeCompile = sh => { sh.uniforms.uStyle = { value: st }; sh.uniforms.uGT = GLOWU.uGT; sh.uniforms.uPJGrain = { value: GRAIN.tex }; sh.uniforms.uGin = { value: GINTEX }; sh.uniforms.uGinG = { value: GINGLOW }; sh.uniforms.uCZ = V.U.uCZ; sh.uniforms.uVS = V.U.uVS; sh.uniforms.uCut = V.U.uCut; sh.uniforms.uCamP = V.U.uCamP; sh.uniforms.uCutUp = V.U.uCutUp; for (const k in VW.U) sh.uniforms[k] = VW.U[k];
    sh.vertexShader = 'varying vec3 vVW; varying vec3 vVN; varying float vVwS; varying vec4 vVwK;\n' + VWVS + '\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 vwN0 = objectNormal, vwD = vec3(0.); vVwS = 0.; vVwK = vec4(0.); if (uVwOn > .5) vwWarp(position, objectNormal, vwD, vVwS, vVwK);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vVW = (modelMatrix * vec4(transformed, 1.)).xyz; vVN = vwN0; transformed += vwD;   /* the paint stays on the block: it is read from the UNMOVED position */`);
    sh.fragmentShader = 'uniform float uStyle; uniform float uGT; uniform float uVwGl; varying float vVwS; varying vec4 vVwK; uniform sampler2D uPJGrain; uniform vec4 uCZ; uniform float uVS; uniform vec4 uCut; uniform vec3 uCamP; uniform vec3 uCutUp; varying vec3 vVW; varying vec3 vVN;\n' + PJCODE + `
      vec3 voxTilt; vec2 voxUV(out float top, out vec3 W) {
        vec3 N = normalize(vVN), P = vVW / uVS, cc = (floor(P - N * .5) + .5) * uVS, d = cc - uCZ.xyz, a = abs(d);
        vec3 U = a.x >= a.y && a.x >= a.z ? vec3(sign(d.x), 0., 0.) : a.y >= a.z ? vec3(0., sign(d.y), 0.) : vec3(0., 0., sign(d.z));
        float nu = dot(N, U); top = nu > .5 ? 1. : 0.; vec2 u;
        if (abs(nu) < .5) { vec3 Hh = cross(U, N); u = vec2(fract(dot(P, Hh)), fract(dot(P, U))); }
        else { vec3 A = abs(N.x) > .5 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), B = cross(N, A); u = vec2(fract(dot(P, abs(A))), fract(dot(P, abs(B)))); }
        W = vec3(cc.x + cc.z * 1.7, dot(vVW - uCZ.xyz, U) - uCZ.w, cc.y);
        /* the fake bevel: in the last 9% of a cell the normal leans out over the edge (per world axis, so it needs no signs) */
        vec3 f = fract(P), an = abs(N), T = vec3(1.) - step(.5, an); voxTilt = T * (smoothstep(.91, 1., f) - (1. - smoothstep(0., .09, f)));
        return u; }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (uCut.w > .01) { vec3 ab = uCut.xyz - uCamP; float t = clamp(dot(vVW - uCamP, ab) / dot(ab, ab), 0., 1.);   /* THE CUTAWAY: a cone from the camera to her */
        if (t < .96 && dot(vVW - uCut.xyz, uCutUp) > -.85 && length(vVW - uCamP - ab * t) < uCut.w * (.3 + .7 * t)) discard; }   /* never her floor */
      vec3 pjG; float vTop; vec3 vW; vec2 vU = voxUV(vTop, vW); { vec3 pc; pjPaint(uStyle, vU, vTop, vW, pc, pjG); diffuseColor.rgb *= pc; }
      if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.02, .018, .026); pjG = vec3(.018, .004, .014); voxTilt = vec3(0.); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + mat3(viewMatrix) * voxTilt * .55);`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (!gl_FrontFacing) gl_FragColor.rgb = vec3(.014, .012, .02);   /* the section fill: flat, unlit (lights + GI made it a glowing maroon disc) */`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += pjG * ${PJ.glow.toFixed(2)};
      if (gl_FrontFacing && (vVwS > .004 || vVwK.a > .004)) { float t = clamp(vVwS, 0., 1.) * 3.; vec3 P0 = vec3(.2, .88, 1.), P1 = vec3(.47, .94, 1.), P2 = vec3(.78, .47, 1.), P3 = vec3(1., .31, .7);   /* ROBITS' stress ramp (cyan -> violet -> magenta) */
        vec3 sc = t < 1. ? mix(P0, P1, t) : t < 2. ? mix(P1, P2, t - 1.) : mix(P2, P3, t - 2.); if (vVwK.a > .004) sc = mix(sc, vVwK.rgb / vVwK.a, min(1., vVwK.a * 2.8));
        float gl = smoothstep(.02, .5, vVwS); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (.4 + sc), gl * .6);
        totalEmissiveRadiance += sc * (gl * gl * 1.1 + vVwK.a * .45) * uVwGl * (.35 + .65 * smoothstep(.0, .1, min(min(vU.x, 1. - vU.x), min(vU.y, 1. - vU.y))) ); }`); };
  m.customProgramCacheKey = () => 'vox2'; return V.mats[st] = m;
}
// ---- THE GREEDY MESHER: one chunk -> one geometry of merged exposed faces, grouped by style
const _vmask = new Int16Array(64 * 64);
function voxMesh(C) {
  const V = VOX, n = V.n, CS = V.CS, vs = V.vs, g = V.g, lo = [C.ci * CS, C.cj * CS, C.ck * CS], hi = [Math.min(n, lo[0] + CS), Math.min(n, lo[1] + CS), Math.min(n, lo[2] + CS)];
  const per = new Map(); // style -> [positions, normals]
  const x = [0, 0, 0], q = [0, 0, 0];
  for (let d = 0; d < 3; d++) { const u = (d + 1) % 3, v = (d + 2) % 3, W = hi[u] - lo[u], Hh = hi[v] - lo[v]; q[0] = q[1] = q[2] = 0;
    for (const s of [1, -1]) { q[d] = s;
      for (x[d] = lo[d]; x[d] < hi[d]; x[d]++) {
        // the mask: this slice's faces that look out (toward s) onto air
        let any = false;
        for (let b = 0; b < Hh; b++) for (let a = 0; a < W; a++) { x[u] = lo[u] + a; x[v] = lo[v] + b;
          const me = g[x[0] + n * (x[1] + n * x[2])]; let val = 0;
          if (me && !voxGet(x[0] + q[0], x[1] + q[1], x[2] + q[2])) { val = me; any = true; }
          _vmask[a + b * W] = val; }
        if (!any) continue;
        // greedy: the widest run, then as many rows of it as match
        for (let b = 0; b < Hh; b++) for (let a = 0; a < W;) { const st = _vmask[a + b * W]; if (!st) { a++; continue; }
          let w = 1; if (!VW.mode) while (a + w < W && _vmask[a + w + b * W] === st) w++;   /* (the warp needs every block's own corners: no merging while it is on) */
          let h = 1; if (!VW.mode) grow: for (; b + h < Hh; h++) for (let k = 0; k < w; k++) if (_vmask[a + k + (b + h) * W] !== st) break grow;
          for (let hh = 0; hh < h; hh++) for (let k = 0; k < w; k++) _vmask[a + k + (b + hh) * W] = 0;
          let L = per.get(st); if (!L) per.set(st, L = [[], [], 0, []]);
          const P = L[0], N = L[1], Cc = L[3], pl = x[d] + (s > 0 ? 1 : 0), p = [0, 0, 0];
          x[u] = lo[u] + a; x[v] = lo[v] + b;
          const corner = (da, db) => { p[d] = pl; p[u] = lo[u] + a + da; p[v] = lo[v] + b + db; P.push(p[0] * vs, p[1] * vs, p[2] * vs); N.push(q[0], q[1], q[2]); Cc.push((x[0] + .5) * vs, (x[1] + .5) * vs, (x[2] + .5) * vs); };
          corner(0, 0); corner(w, 0); corner(w, h); corner(0, h); L[2]++;   // (u x v = +d: counter-clockwise from +d)
          a += w; } } } }
  // the geometry: one vertex buffer, indices ordered by style, a group per style
  let nq = 0; for (const L of per.values()) nq += L[2];
  if (C.mesh) { scene.remove(C.mesh); C.mesh.geometry.dispose(); C.mesh = null; }
  C.quads = nq; C.groups = per.size; if (!nq) return;
  const pos = new Float32Array(nq * 12), nor = new Float32Array(nq * 12), cen = new Float32Array(nq * 12), idx = new Uint32Array(nq * 6), geo = new THREE.BufferGeometry(), mats = [];
  let vq = 0, ii = 0;
  for (const [st, L] of per) { const g0 = ii;
    pos.set(L[0], vq * 12); nor.set(L[1], vq * 12); cen.set(L[3], vq * 12);
    for (let k = 0; k < L[2]; k++) { const b = (vq + k) * 4, flip = L[1][k * 12 + 0] + L[1][k * 12 + 1] + L[1][k * 12 + 2] < 0;
      if (!flip) idx.set([b, b + 1, b + 2, b, b + 2, b + 3], ii); else idx.set([b, b + 2, b + 1, b, b + 3, b + 2], ii); ii += 6; }
    vq += L[2]; geo.addGroup(g0, ii - g0, mats.length); mats.push(voxMat(st - 1)); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aC', new THREE.BufferAttribute(cen, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  // its bounds = the chunk's box (cheap, and the frustum cull is per chunk)
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(lo[0] * vs, lo[1] * vs, lo[2] * vs), new THREE.Vector3(hi[0] * vs, hi[1] * vs, hi[2] * vs));
  geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
  const M = new THREE.Mesh(geo, mats); M.position.copy(V.org); M.receiveShadow = true; M.castShadow = false; M.matrixAutoUpdate = false; M.updateMatrix(); M.userData.vox = 1;
  scene.add(M); C.mesh = M;
}
// ---- dirty + the per-frame budget
function voxDirty(i, j, k) { const V = VOX, CS = V.CS, nc = V.nc;
  const mark = (ci, cj, ck) => { if (ci < 0 || cj < 0 || ck < 0 || ci >= nc || cj >= nc || ck >= nc) return; const id = ci + nc * (cj + nc * ck); if (!V.dset.has(id)) { V.dset.add(id); V.dirty.push(id); } };
  const ci = Math.floor(i / CS), cj = Math.floor(j / CS), ck = Math.floor(k / CS); mark(ci, cj, ck);
  if (i % CS === 0) mark(ci - 1, cj, ck); if (i % CS === CS - 1) mark(ci + 1, cj, ck);
  if (j % CS === 0) mark(ci, cj - 1, ck); if (j % CS === CS - 1) mark(ci, cj + 1, ck);
  if (k % CS === 0) mark(ci, cj, ck - 1); if (k % CS === CS - 1) mark(ci, cj, ck + 1); }
// world <-> voxel
function voxIdx(x, y, z, out) { const V = VOX; out[0] = Math.floor((x - V.org.x) / V.vs); out[1] = Math.floor((y - V.org.y) / V.vs); out[2] = Math.floor((z - V.org.z) / V.vs); return out; }
const _vi = [0, 0, 0], _vj = [0, 0, 0];
const VOXCELL = { color: 0x56525e, fam: 'pj0', sid: -1, vox: 1, anchored: true };
// the hooks' answers: a solid voxel at a world point (cellAt's fallback), the solid voxels in a world box (overlaps)
function voxAt(x, y, z) { if (!VOX || !VOX.on) return null; voxIdx(x, y, z, _vi); const s = voxGet(_vi[0], _vi[1], _vi[2]); if (!s) return null;
  VOXCELL.fam = 'pj' + (s - 1); VOXCELL.color = FAMCOL[VOXCELL.fam] ?? 0x56525e; return VOXCELL; }
function voxOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { const V = VOX; if (!V || !V.on) return;
  const o = V.org, vs = V.vs; if (maxx <= o.x || maxy <= o.y || maxz <= o.z || minx >= o.x + V.n * vs || miny >= o.y + V.n * vs || minz >= o.z + V.n * vs) return;
  voxIdx(minx, miny, minz, _vi); voxIdx(maxx - 1e-6, maxy - 1e-6, maxz - 1e-6, _vj);
  for (let k = Math.max(0, _vi[2]); k <= Math.min(V.n - 1, _vj[2]); k++) for (let j = Math.max(0, _vi[1]); j <= Math.min(V.n - 1, _vj[1]); j++) for (let i = Math.max(0, _vi[0]); i <= Math.min(V.n - 1, _vj[0]); i++)
    if (V.g[i + V.n * (j + V.n * k)]) out.push(o.x + i * vs, o.y + j * vs, o.z + k * vs, o.x + (i + 1) * vs, o.y + (j + 1) * vs, o.z + (k + 1) * vs); }
// ---- CARVING: a bullet takes the voxel it hits, a blast a ragged sphere, melee a few; the chips fly as the game's PJ debris (voxDeb: they fall to
// the cube along ITS gravity and settle on the voxels). Collision is updated at once; the chunk's picture is queued (voxDirty).
const _vc = new THREE.Vector3(), _vu = new THREE.Vector3();
function voxKill(i, j, k) { const V = VOX, id = i + V.n * (j + V.n * k), s = V.g[id]; if (!s) return 0; V.g[id] = 0; V.solid--; voxDirty(i, j, k); V.holes.set(id, { s, t: clock }); return s; }
function voxChip(x, y, z, vx, vy, vz, s, size, life) { const fam = 'pj' + (s - 1), d = spawnDebris(x, y, z, vx, vy, vz, FAMCOL[fam] ?? 0x56525e, size, life, 10, fam); if (d) d.vg = 1; }
function voxCarve(p, R, push = null, cap = 36) { const V = VOX; if (!V || !V.on) return 0; const vs = V.vs, o = V.org;
  voxIdx(p.x - R, p.y - R, p.z - R, _vi); voxIdx(p.x + R, p.y + R, p.z + R, _vj); let n = 0, sp = 0;
  for (let k = Math.max(0, _vi[2]); k <= Math.min(V.n - 1, _vj[2]); k++) for (let j = Math.max(0, _vi[1]); j <= Math.min(V.n - 1, _vj[1]); j++) for (let i = Math.max(0, _vi[0]); i <= Math.min(V.n - 1, _vj[0]); i++) {
    if (!V.g[i + V.n * (j + V.n * k)]) continue; _vc.set(o.x + (i + .5) * vs, o.y + (j + .5) * vs, o.z + (k + .5) * vs);
    const d = _vc.distanceTo(p); if (d > R - vs * .2 + Math.random() * vs * .6) continue;   /* a ragged edge, not a perfect ball */
    const s = voxKill(i, j, k); n++;
    if (sp < cap || Math.random() < .06) { sp++; _vu.subVectors(_vc, p).normalize(); if (push) _vu.lerp(push, .5);
      const f = (1 - d / (R + vs)) * 11 + 3, c2 = Math.random() < .35;
      for (let q = 0; q < (c2 ? 2 : 1); q++) voxChip(_vc.x, _vc.y, _vc.z, _vu.x * f + rand(-2, 2), _vu.y * f + rand(-2, 2), _vu.z * f + rand(-2, 2), s, vs * (c2 ? rand(.22, .36) : rand(.36, .55)), rand(2.5, 4.5)); } }
  return n; }
// the hooks: bulletHit (09) and explode (03)
function voxShot(p, dir) { const V = VOX; if (!V || !V.on) return false; voxIdx(p.x, p.y, p.z, _vi); const i = _vi[0], j = _vi[1], k = _vi[2], s = voxGet(i, j, k); if (!s) return false;
  voxKill(i, j, k); const vs = V.vs, cx = V.org.x + (i + .5) * vs, cy = V.org.y + (j + .5) * vs, cz = V.org.z + (k + .5) * vs;
  for (let q = 0; q < 3; q++) voxChip(cx, cy, cz, -dir.x * rand(2, 5) + rand(-2, 2), -dir.y * rand(2, 5) + rand(-2, 2), -dir.z * rand(2, 5) + rand(-2, 2), s, vs * rand(.25, .45), rand(2, 3.5));
  voxWarpHit(p); return s === 5 ? 'block_glass' : 'block_rock'; } /* (build 334) the cube's crust / trim / foundation are STONE (was 'metal'); the core glass */
function voxMelee(p, R, push, cap) { if (!VOX || !VOX.on) return 0; return voxCarve(p, Math.max(R, VOX.vs * .75), push, cap); }   /* the pick (09 pickHit) + the sword / fists (09 melSweep) */
function voxDeep() { return !!VOX && VOX.on && GF.kind === 'cube' && GF.cube.c.equals(VOX.c); }   /* she is on the voxel planet: no hard floor at the face plane (10_update, 00b gravFloor) */
function voxBlast(p, R, power = 1) { if (!VOX || !VOX.on) return; voxCarve(p, R * VOX.blastK); voxWarpBlast(p, R, power); }
// a chip of the cube: falls toward the face under it (gravUp round the cube), bounces, settles on the voxels
function voxDeb(d, dt) { const V = VOX; if (!V) { d.vg = 0; return; } gravUp(d.p, _vu); d.v.addScaledVector(_vu, -24 * V.grav * dt); d.p.addScaledVector(d.v, dt);
  if (voxAt(d.p.x - _vu.x * d.size * .5, d.p.y - _vu.y * d.size * .5, d.p.z - _vu.z * d.size * .5)) {
    const ax = Math.abs(_vu.x) > .5 ? 'x' : Math.abs(_vu.y) > .5 ? 'y' : 'z', sg = Math.sign(_vu[ax]), o = V.org[ax], vs = V.vs;   /* out onto the top of that voxel */
    const top = o + (Math.floor((d.p[ax] - sg * d.size * .5 - o) / vs) + (sg > 0 ? 1 : 0)) * vs; d.p[ax] = top + sg * d.size * .5;
    const vn = d.v.dot(_vu); if (Math.abs(vn) < 2.2) { d.v.set(0, 0, 0); d.w.multiplyScalar(0); d.rest = true; }
    else { d.v.addScaledVector(_vu, -vn * 1.32); d.v.multiplyScalar(.6); d.w.multiplyScalar(.6); } }
  _dq.setFromEuler(_e.set(d.w.x * dt, d.w.y * dt, d.w.z * dt)); d.q.premultiply(_dq); }
// ---- REGROW (step 4): a hole left alone VOX.reg.delay s comes back in the order it was dug, each voxel dropping in along the cube's up like the
// game's rebuild rain (02_mega updateRebuild: the same painted family meshes, the front 200 of each). A voxel never lands in her: it hovers until she steps out.
const _vq = new THREE.Quaternion(), _ve = new THREE.Euler(), _vm = new THREE.Matrix4(), _vsz = new THREE.Vector3(), _vx = new THREE.Vector3();
function voxRegrow(dt) { const V = VOX, R = V.reg, n = V.n, vs = V.vs, P = player;
  if (R.on) { V.racc = Math.min(V.racc + dt * R.rate, 4);
    for (const [id, h] of V.holes) { if (V.racc < 1 || V.rain.length > 300 || clock - h.t < R.delay) break; V.holes.delete(id); V.racc -= 1; V.rain.push({ id, s: h.s, t: 0, spin: rand(-1, 1) }); } }
  let landed = 0;
  for (let r = V.rain.length - 1; r >= 0; r--) { const D = V.rain[r]; D.t += dt; const i = D.id % n, j = Math.floor(D.id / n) % n, k = Math.floor(D.id / (n * n));
    _vx.set(V.org.x + (i + .5) * vs, V.org.y + (j + .5) * vs, V.org.z + (k + .5) * vs); gravUp(_vx, _vu);
    if (D.t >= R.fall) { _vc.copy(P.pos).addScaledVector(gravUp(P.pos, _vc.clone()), .85);
      if (_vc.distanceTo(_vx) > vs * .5 + 1.05) { if (!V.g[D.id]) { V.g[D.id] = D.s; V.solid++; voxDirty(i, j, k); } V.rain.splice(r, 1); landed++;
        if (Math.random() < .2) puff(_vx.clone().addScaledVector(_vu, -vs * .4), _vu.clone().multiplyScalar(.3), .6, .2, .7, 0xcfc4b0, 0x9a907f, false, .4, 2); continue; }
      D.t = R.fall; }
    const f = D.t / R.fall, F = famDeb('pj' + (D.s - 1)); if (!F || F.userData.rn >= 200) continue;
    _vq.setFromEuler(_ve.set(D.spin * (1 - f) * 3, 0, D.spin * (1 - f) * 2));
    _vm.compose(_vx.addScaledVector(_vu, R.height * (1 - f * f)), _vq, _vsz.setScalar(vs * .985)); F.setMatrixAt(F.userData.rn++, _vm); }
  if (landed) sfxBuildIn(_vx.x, _vx.y, _vx.z); } /* (build 524) the soft build-in thock (06); was a metallic sfxTick */
// ---- per frame: the rebuild queue (budgeted), the counts the perf panel shows
const _vfr = new THREE.Frustum(), _vpm = new THREE.Matrix4(), _vbx = new THREE.Box3();
function voxTick(dt) { const V = VOX; if (!V || !V.on) return;
  V.rbN = 0; const t0 = performance.now();
  while (V.dirty.length && V.rbN < V.budget) { const id = V.dirty.shift(); V.dset.delete(id); voxMesh(V.chunks[id]); V.rbN++; }
  if (V.rbN) { V.rbMs = (performance.now() - t0) / V.rbN; V.rbTot += V.rbN; }
  voxRegrow(dt); vwTick(dt);
  // (step 3) IN A TUNNEL: when voxels stand between the camera and her, the cutaway opens (uCut.w eases to VOX.cutR) so she is seen digging
  { const P = player, ch = _vc.set(P.pos.x, P.pos.y, P.pos.z).addScaledVector(gravUp(P.pos, _vu), 1.1), cam = camera.position; let hit = false;
    const L = cam.distanceTo(ch), st = Math.max(1, Math.ceil(L / (V.vs * .5)));
    for (let s = 2; s < st - 1 && !hit; s++) { const t = s / st; voxIdx(cam.x + (ch.x - cam.x) * t, cam.y + (ch.y - cam.y) * t, cam.z + (ch.z - cam.z) * t, _vi); if (voxGet(_vi[0], _vi[1], _vi[2])) hit = true; }
    const W = V.U.uCut.value; W.w = damp(W.w, hit ? V.cutR : 0, hit ? 8 : 3, dt); W.x = ch.x; W.y = ch.y; W.z = ch.z; V.U.uCamP.value.copy(cam); V.U.uCutUp.value.copy(_vu); }
  if (!PERF.on) return;
  _vfr.setFromProjectionMatrix(_vpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  let ch = 0, vis = 0, q = 0, qv = 0, dr = 0; for (const C of V.chunks) if (C.mesh) { ch++; q += C.quads; _vbx.copy(C.mesh.geometry.boundingBox).translate(V.org); if (_vfr.intersectsBox(_vbx)) { vis++; qv += C.quads; dr += C.groups; } }
  V.stat = { ch, vis, q, qv, dr }; }
function voxPerf() { const V = VOX; if (!V || !V.on || !V.stat) return ''; const S = V.stat;
  return `<br><b>VOXEL ${V.vs} m</b> ${(V.solid / 1000).toFixed(1)}k voxels &nbsp; ${S.ch}/${V.chunks.length} chunks (${S.vis} in view)<br>${S.qv} quads drawn = ${S.qv * 2} tris (${S.q} total) &nbsp; ${S.dr} draws<br>rebuilds ${V.rbN}/frame (queue ${V.dirty.length}) &nbsp; last ${V.rbMs.toFixed(2)} ms` + (vwOn() ? `<br>warp ${VW.modes[VW.mode]} ${VW.ms.toFixed(2)} ms ${VW.steps} steps ${VW.U.uVwOn.value ? 'MOVING' : 'at rest'}` : ''); }
// ---- THE VOXEL WARP (build 278, his: "MIX ROBITS with this -- you can take bits away AND the shots DEFORM it... the cubes are physical cubes that move
// around"). ROBITS' GridSheet springs (03b WSheet, line for line in its own units: 16 = 1 m, a fixed 60 Hz step) on each of the planet's six faces, 41 x 41
// nodes at 1 m; NO lines are drawn -- the voxel chunk meshes sample the sheets in their VERTEX shader:
//   BLOCKS (default): every voxel is a rigid little cube: it is SHOVED by the field at its own centre and TILTED by the field's slope across it, so a
//     shock ring rolls through the blocks like jelly cubes on a tray (gaps open and close between them); JELLY: every corner follows the field (one
//     continuous rubber skin). A sheet's pull fades with DEPTH under its face (VW.dep m), all six summed -- so a tunnel near a face wobbles with it and
//     no crack opens at the cube's edges (a ROBITS sheet's rim is pinned at 0).
//   Out of the face it BULGES (03b's flipY for the cube: a dip into a planet would vanish into it). The stress lights the blocks in ROBITS' cyan ->
//   violet -> magenta ramp, the projectile's colour painted in. Digging still removes voxels; physics / collision never move (the picture does).
// Fed by: blasts (03 explode -> voxBlast: impactLocal + its shock, a crater's ring of smaller ones), bullet hits (voxShot), bullets / rockets in flight
// (the dimple wake / the corkscrew swirl), her slam (09) + hard landings (03), her running wake. Switch: VOXEL WARP BLOCKS / JELLY / OFF (perf panel).
const VW = { mode: 1, modes: ['OFF', 'BLOCKS', 'JELLY'], N: 41, amp: 3, dep: 7, gain: .55, glow: 1, acc: 0, sheets: null, steps: 0, ms: 0,
  U: { uVwOn: { value: 0 }, uVwT: { value: null }, uVwK: { value: null }, uVwRig: { value: 1 }, uVwA: { value: 4 }, uVwN: { value: 41 }, uVwDep: { value: 7 }, uVwGl: { value: 1 } } };
try { const m = localStorage.getItem('santa.voxwarp'); if (m !== null && VW.modes[+m]) VW.mode = +m; } catch (e) {}
const VWVS = `uniform float uVwOn, uVwRig, uVwA, uVwN, uVwDep, uVS; uniform vec4 uCZ; uniform sampler2D uVwT, uVwK; attribute vec3 aC;
  vec4 vwS(int f, vec2 uv) { return texture2D(uVwT, vec2((float(f) * uVwN + .5 + uv.x * (uVwN - 1.)) / (6. * uVwN), (.5 + uv.y * (uVwN - 1.)) / uVwN)); }
  void vwWarp(vec3 pos, inout vec3 nrm, inout vec3 D, inout float S, inout vec4 K) {
    vec3 w0 = (modelMatrix * vec4(pos, 1.)).xyz, wc = (modelMatrix * vec4(aC, 1.)).xyz, q = mix(w0, wc, uVwRig), rr = w0 - wc, nt = vec3(0.); float e = .5 / uCZ.w;
    for (int f = 0; f < 6; f++) { int ax = f / 2; float sg = f - ax * 2 == 0 ? 1. : -1.;
      vec3 n = ax == 0 ? vec3(sg, 0., 0.) : ax == 1 ? vec3(0., sg, 0.) : vec3(0., 0., sg), A = ax == 0 ? vec3(0., 1., 0.) : ax == 1 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), B = cross(n * sg, A);
      vec3 d = q - uCZ.xyz; float w = 1. - clamp((uCZ.w - dot(d, n)) / uVwDep, 0., 1.); if (w <= 0.) continue;
      vec2 uv = vec2(dot(d, A), dot(d, B)) / (2. * uCZ.w) + .5; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) continue;
      vec4 s = vwS(f, uv); D += ((s.x - .5) * A + (s.y - .5) * B + (s.z - .5) * n) * 2. * uVwA * w; S = max(S, s.w * w);
      K = max(K, texture2D(uVwK, vec2((float(f) * uVwN + .5 + uv.x * (uVwN - 1.)) / (6. * uVwN), (.5 + uv.y * (uVwN - 1.)) / uVwN)) * w);
      if (uVwRig > .5) { float gu = (vwS(f, uv + vec2(e, 0.)).z - vwS(f, uv - vec2(e, 0.)).z) * uVwA * w, gv = (vwS(f, uv + vec2(0., e)).z - vwS(f, uv - vec2(0., e)).z) * uVwA * w;   /* the slope across the block (per m) */
        D += n * (dot(rr, A) * gu + dot(rr, B) * gv) - (A * gu + B * gv) * dot(rr, n); nt += n * (dot(nrm, A) * gu + dot(nrm, B) * gv) - (A * gu + B * gv) * dot(nrm, n); } }   /* a small rigid TILT */
    nrm = normalize(nrm + nt); }`;
// one face: ROBITS GridSheet (03b WSheet) without its lines
class VSheet {
  constructor(N) { this.nx = this.nz = N; this.cell = 16; this.n = N * N; this.hw = this.hd = (N - 1) * 8;
    for (const k of ['ru', 'rv', 'u', 'v', 'y', 'vu', 'vv', 'vy', 'tintA']) this[k] = new Float32Array(this.n); this.tint = new Float32Array(this.n * 3);
    for (let k = 0, r = 0; r < N; r++) for (let c = 0; c < N; c++, k++) { this.ru[k] = this.u[k] = -this.hw + c * 16; this.rv[k] = this.v[k] = -this.hd + r * 16; }
    this.shocks = []; this.beat = 0; this.rest = true; this.tintOn = false; this.sleep = 0; }
  tintLocal(lu, lv, R, c, amt) { if (!c) return; this.tintOn = true; this.rest = false; for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - lu, dz = this.rv[i] - lv, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
    const a = amt * (1 - Math.sqrt(d2) / R); if (a > .02) { this.tint[i * 3] = c[0]; this.tint[i * 3 + 1] = c[1]; this.tint[i * 3 + 2] = c[2]; if (a > this.tintA[i]) this.tintA[i] = Math.min(1, a); } } }
  shock(lu, lv, str, c) { this.rest = false; const s = { u: lu, v: lv, r: 0, str, life: 1 }; if (c) { s.cr = c[0]; s.cg = c[1]; s.cb = c[2]; } this.shocks.push(s); if (this.shocks.length > 10) this.shocks.shift(); }
  dimple(lu, lv, amt) { const fc = (lu + this.hw) / 16, fr = (lv + this.hd) / 16, c0 = Math.floor(fc), r0 = Math.floor(fr); if (c0 < 0 || c0 >= this.nx - 1 || r0 < 0 || r0 >= this.nz - 1) return;
    this.rest = false; const tx = fc - c0, tz = fr - r0, nx = this.nx, i = r0 * nx + c0; this.vy[i] -= amt * (1 - tx) * (1 - tz); this.vy[i + 1] -= amt * tx * (1 - tz); this.vy[i + nx] -= amt * (1 - tx) * tz; this.vy[i + nx + 1] -= amt * tx * tz; }
  swirlAxis(lu, lv, du, dv, strength, radius, phase) { this.rest = false; const r2 = radius * radius, nl = Math.hypot(du, dv) || 1, fx = du / nl, fz = dv / nl, ppx = -fz, ppz = fx;
    for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - lu, dz = this.rv[i] - lv, d2 = dx * dx + dz * dz; if (d2 >= r2) continue;
      const d = Math.sqrt(d2) || .01, fall = 1 - d / radius, f2 = fall * fall, t = dx * fx + dz * fz, s = dx * ppx + dz * ppz, ph = phase + t * .05;
      this.vy[i] += Math.cos(ph) * (s / radius) * strength * f2 * 1.3 + Math.sin(ph * 1.7 - s * .06) * strength * f2 * .55; this.vu[i] += -dz / d * strength * .05 * f2; this.vv[i] += dx / d * strength * .05 * f2; } }
  impactLocal(lu, lv, power, c, opt) { const sm = opt && opt.shockMul != null ? opt.shockMul : 1; if (sm > 0) this.shock(lu, lv, power * sm, c);   /* (a cube wall: ROBITS' full strength) */
    const rad = opt && opt.rad != null ? opt.rad : 40 + power * 10; this.rest = false;
    for (let i = 0; i < this.n; i++) { const dx = this.ru[i] - lu, dz = this.rv[i] - lv, d2 = dx * dx + dz * dz; if (d2 < rad * rad && d2 > .01) { const d = Math.sqrt(d2), f = (1 - d / rad) * power * .4; this.vu[i] += dx / d * f; this.vv[i] += dz / d * f; this.vy[i] -= f * .4; } }
    this.beat = Math.min(1, this.beat + Math.min(.5, power * .05)); }
  step(pl, pspd) { const near = pl && Math.abs(pl.y) < 24 && Math.abs(pl.x) < this.hw + 24 && Math.abs(pl.z) < this.hd + 24;
    if (this.rest && !this.shocks.length && !this.tintOn && this.beat <= .003 && !near) return false; this.rest = false; const dt = 1 / 60, n = this.n;
    for (let si = this.shocks.length - 1; si >= 0; si--) { const sk = this.shocks[si]; sk.r += 480 * dt; sk.life -= dt * 1.5; const band = 28;
      for (let i = 0; i < n; i++) { const dx = this.u[i] - sk.u, dz = this.v[i] - sk.v, d = Math.sqrt(dx * dx + dz * dz) || .01; if (Math.abs(d - sk.r) >= band) continue;
        const f = ((band - Math.abs(d - sk.r)) / band) * sk.str * sk.life, no = Math.sin(i * 2.7 + sk.r * .08) * .4;
        this.vu[i] += ((dx / d) * Math.cos(no) - (dz / d) * Math.sin(no)) * f * dt * 16; this.vv[i] += ((dx / d) * Math.sin(no) + (dz / d) * Math.cos(no)) * f * dt * 16; this.vy[i] += Math.sin(i * 1.9 + sk.r * .12) * f * dt * 42;
        if (sk.cr != null) { const ta = Math.min(1, (band - Math.abs(d - sk.r)) / band * sk.life * 1.1); if (ta > this.tintA[i]) { this.tint[i * 3] = sk.cr; this.tint[i * 3 + 1] = sk.cg; this.tint[i * 3 + 2] = sk.cb; this.tintA[i] = ta; this.tintOn = true; } } }
      if (sk.life <= 0 || sk.r > 800) this.shocks.splice(si, 1); }
    if (near) { const tt = Math.min(pspd / 220, 1), R = 100; for (let i = 0; i < n; i++) { const dx = this.ru[i] - pl.x, dz = this.rv[i] - pl.z, d2 = dx * dx + dz * dz;   /* her running wake (in-plane) */
      if (d2 < R * R && d2 > .01) { const d = Math.sqrt(d2), fo = (1 - d / R) * (1 - d / R); this.vu[i] += dx / d * fo * (.15 + tt * .2) * tt; this.vv[i] += dz / d * fo * (.15 + tt * .2) * tt; } } }
    let moved = 0; const N = this.nx;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const i = r * N + c;
      if (r === 0 || r === N - 1 || c === 0 || c === N - 1) { this.u[i] = this.ru[i]; this.v[i] = this.rv[i]; this.y[i] = 0; this.vu[i] = this.vv[i] = this.vy[i] = 0; continue; }   // ROBITS: the rim is pinned
      this.vu[i] = (this.vu[i] + (this.ru[i] - this.u[i]) * .012) * .92; this.vv[i] = (this.vv[i] + (this.rv[i] - this.v[i]) * .012) * .92; this.vy[i] = (this.vy[i] - this.y[i] * .014) * .91;
      this.u[i] += this.vu[i]; this.v[i] += this.vv[i]; this.y[i] += this.vy[i]; moved += Math.abs(this.vu[i]) + Math.abs(this.vv[i]) + Math.abs(this.vy[i]); }
    this.beat *= .9;
    if (this.tintOn) { let any = 0; for (let i = 0; i < n; i++) { if (this.tintA[i] > .02) { this.tintA[i] *= .988; any = 1; } else this.tintA[i] = 0; } if (!any) this.tintOn = false; }
    const busy = this.shocks.length > 0 || (near && pspd > 5) || this.beat > .003 || moved > n * .0007 || this.tintOn;
    if (busy) this.sleep = 0; else if (++this.sleep > 2) { this.rest = true; this.u.set(this.ru); this.v.set(this.rv); this.y.fill(0); this.vu.fill(0); this.vv.fill(0); this.vy.fill(0); }
    return true; }
}
// the six sheets: face f = +x -x +y -y +z -z; in-plane axes A, B (A x B = the axis, sheet u along A, v along B), 'y' = out of the face (in sheet units)
const VWAX = [0, 1, 2].map(ax => { const A = [0, 0, 0], B = [0, 0, 0]; A[(ax + 1) % 3] = 1; B[(ax + 2) % 3] = 1; return { A, B }; });
function vwSheets() { if (VW.sheets) return VW.sheets; const N = VW.N, W = 6 * N; VW.sheets = Array.from({ length: 6 }, () => new VSheet(N));
  VW.px = new Uint8Array(W * N * 4); VW.kx = new Uint8Array(W * N * 4);
  for (const [k, a] of [['tex', VW.px], ['ktex', VW.kx]]) { const t = VW[k] = new THREE.DataTexture(a, W, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; }
  VW.U.uVwT.value = VW.tex; VW.U.uVwK.value = VW.ktex; vwPack(true); return VW.sheets; }
// a world point -> face f's sheet units (u, v in the plane, y = out of it)
function vwLoc(f, p, o) { const V = VOX, ax = f >> 1, sg = f & 1 ? -1 : 1, X = VWAX[ax], d = [p.x - V.c.x, p.y - V.c.y, p.z - V.c.z];
  o.x = (d[0] * X.A[0] + d[1] * X.A[1] + d[2] * X.A[2]) * 16; o.z = (d[0] * X.B[0] + d[1] * X.B[1] + d[2] * X.B[2]) * 16; o.y = (d[ax] * sg - V.H) * 16; return o; }
const _vwL = { x: 0, y: 0, z: 0 };
function vwOn() { return VW.mode > 0 && VOX && VOX.on; }
// ROBITS gridSheetsBlast: every face within reach (units) of p
function vwBlastAt(p, power, reach, c, opt) { if (!vwOn()) return; const S = vwSheets(); power *= VW.gain;
  for (let f = 0; f < 6; f++) { const L = vwLoc(f, p, _vwL), s = S[f]; if (Math.abs(L.y) >= reach || Math.abs(L.x) > s.hw + reach || Math.abs(L.z) > s.hd + reach) continue;
    const fo = 1 - Math.abs(L.y) / reach; if (fo > .02) s.impactLocal(Math.max(-s.hw, Math.min(s.hw, L.x)), Math.max(-s.hd, Math.min(s.hd, L.z)), power * fo, c, opt); } }
function vwWake(p, amt, c, tR = 20, tA = .5) { for (let f = 0; f < 6; f++) { const L = vwLoc(f, p, _vwL), s = VW.sheets[f]; if (Math.abs(L.y) < 16 * 1.4 && Math.abs(L.x) < s.hw && Math.abs(L.z) < s.hd) { s.dimple(L.x, L.z, amt); if (c) s.tintLocal(L.x, L.z, tR, c, tA); } } }
function vwSwirl(p, dir, strength, radius, phase, c) { for (let f = 0; f < 6; f++) { const L = vwLoc(f, p, _vwL), s = VW.sheets[f]; if (Math.abs(L.y) >= radius || Math.abs(L.x) > s.hw || Math.abs(L.z) > s.hd) continue;
  const X = VWAX[f >> 1], du = dir.x * X.A[0] + dir.y * X.A[1] + dir.z * X.A[2], dv = dir.x * X.B[0] + dir.y * X.B[1] + dir.z * X.B[2], fo = 1 - Math.abs(L.y) / radius;
  s.swirlAxis(L.x, L.z, du, dv, strength * fo, radius, phase); if (c) s.tintLocal(L.x, L.z, radius * .5, c, .45 * fo); } }
const vwRGB = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
// the feeders (03b's strengths: a rocket 12, a crater / barrel 9; a bullet 2, a heavy round 4 x; the slam 4.5 x (1 + 2k))
function voxWarpBlast(p, R = 2.3, power = 1) { if (!vwOn()) return; const pw = Math.min(2, Math.max(.5, power)), crater = R >= 2.9, c = vwRGB(crater ? 0xff5a1a : 0xff8a1a), P = (crater ? 9 : 12) * pw, reach = (R * 2 + 1.5) * 16;
  vwBlastAt(p, P, reach, c); if (crater) for (let q = 0; q < 4; q++) { const a = q * 1.57 + .4; vwBlastAt(_vc.set(p.x + Math.cos(a) * R * .6, p.y, p.z + Math.sin(a) * R * .6), P * .45, reach * .6, c); } }
function voxWarpHit(p) { if (vwOn()) vwBlastAt(p, 2, 40, vwRGB(0x36e8ff), { rad: 40, shockMul: .35 }); }
function voxWarpSlam(p, k = 0) { if (!vwOn()) return; const q = p; /* (09 slamImpact hands the world point) */ vwBlastAt(q, 4.5 * (1 + 2 * k), 60, vwRGB(0x6ff7ff), { rad: Math.min(56, 38 + (1 + 2 * k) * 20) * (1 + k * .6) }); }
function voxWarpLand(p, k = 1) { if (!vwOn()) return; const q = GF.local ? gfW(p, new THREE.Vector3()) : p; vwBlastAt(q, 6 * k, 95, null, { rad: 40 + k * 16 }); }
// pack the sheets into the textures: (f * N + c, r) = offset u, v, OUT (bulging: -y), stress | tint rgb, amount
function vwPack(all) { const N = VW.N, W = 6 * N, A = VW.amp * 16, px = VW.px, kx = VW.kx;
  for (let f = 0; f < 6; f++) { const s = VW.sheets[f]; if (!all && !s.dirty) continue; s.dirty = false;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const i = r * N + c, o = (r * W + f * N + c) * 4, du = s.u[i] - s.ru[i], dv = s.v[i] - s.rv[i], dy = -s.y[i];
      px[o] = Math.max(0, Math.min(255, Math.round(127.5 + du / A * 127.5))); px[o + 1] = Math.max(0, Math.min(255, Math.round(127.5 + dv / A * 127.5))); px[o + 2] = Math.max(0, Math.min(255, Math.round(127.5 + dy / A * 127.5)));
      px[o + 3] = Math.min(255, (Math.min(Math.hypot(du, dv, dy * 1.5) / 28, 1) + s.beat * .14) * 255) | 0;
      const ta = s.tintA[i]; kx[o] = s.tint[i * 3] * ta * 255 | 0; kx[o + 1] = s.tint[i * 3 + 1] * ta * 255 | 0; kx[o + 2] = s.tint[i * 3 + 2] * ta * 255 | 0; kx[o + 3] = ta * 255 | 0; } }
  VW.tex.needsUpdate = true; VW.ktex.needsUpdate = true; }
const _vwP = { x: 0, y: 0, z: 0 };
function vwTick(dt) { const U = VW.U; if (!vwOn()) { U.uVwOn.value = 0; return; } const t0 = performance.now(), S = vwSheets();
  U.uVwRig.value = VW.mode === 1 ? 1 : 0; U.uVwA.value = VW.amp; U.uVwDep.value = VW.dep; U.uVwGl.value = VW.glow;
  for (const B of bullets) if (B.m) vwWake(B.m.position, 2.6, vwRGB(B.col != null ? B.col : 0x36e8ff), 20, ((B._vwt = (B._vwt || 0) + 1) & 1) ? .5 : 0);
  for (const R of rockets) if (R.m) { R._vwa = (R._vwa || 0) + dt; vwSwirl(R.m.position, R.v, .32 * (R.hm ? .55 : 1), 52, R._vwa * 14, vwRGB(R.hm ? 0xff5ac8 : 0xffa040)); vwWake(R.m.position, 1.6); }
  const P = player, spd = Math.hypot(P.vel.x, P.vel.y, P.vel.z) * 16;
  VW.acc = Math.min(VW.acc + dt, 3 / 60); let st = 0, any = false;
  while (VW.acc >= 1 / 60) { VW.acc -= 1 / 60; st++; for (let f = 0; f < 6; f++) { const L = vwLoc(f, P.pos, _vwP); if (S[f].step(L, spd)) { S[f].dirty = true; any = true; } } }
  VW.steps = st; if (any) vwPack(false);
  U.uVwOn.value = S.some(s => !s.rest || s.tintOn) ? 1 : 0; VW.ms = performance.now() - t0; }
function vwSet(m) { VW.mode = m; try { localStorage.setItem('santa.voxwarp', String(m)); } catch (e) {} if (VOX) for (const C of VOX.chunks) voxMesh(C); }   /* the mesh: merged quads off, every block's own corners on */
// ---- the sandbox: build at load, play on the cube's top face (the gravity field CUBE round it)
function voxEnter() { if (!VOXSB || !VOX) return; const P = player, V = VOX;
  P.pos.set(V.c.x - 3, V.c.y + V.H, V.c.z + 6); P.vel.set(0, 0, 0); P.yaw = Math.PI;
  gravSet('cube', { c: V.c, h: V.H, g: .6, r: 0 }, P.pos); /* (build 297) r 0: the voxel planet keeps the face field */ }
setTimeout(() => { if (!VOXSB) return; voxNew(/[?&]vs=0?\.5\b/.test(location.search) ? .5 : 1);
  console.log('[voxel]', VOX.n + '^3', VOX.chunks.length, 'chunks', VOX.buildMs.toFixed(1) + ' ms');
  const row = document.querySelector('#perf .prow'); if (row) { const b = document.createElement('button'); b.textContent = 'VOXEL ' + VOX.vs + ' m';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); voxNew(VOX.vs === 1 ? .5 : 1); b.textContent = 'VOXEL ' + VOX.vs + ' m'; sfxSet('ui', .5, 1.1, 1.2); });
    row.insertBefore(b, row.firstChild);
    const r = document.createElement('button'), lab = () => r.textContent = 'VOXEL REGROW ' + (VOX.reg.on ? 'ON' : 'OFF'); lab();
    r.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VOX.reg.on = !VOX.reg.on; lab(); sfxSet('ui', .5, 1.1, 1.2); });
    row.insertBefore(r, b.nextSibling);
    const w = document.createElement('button'), wl = () => w.textContent = 'VOXEL WARP ' + VW.modes[VW.mode]; wl();
    w.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); vwSet((VW.mode + 1) % 3); wl(); sfxSet('ui', .5, 1.1, 1.2); });
    row.insertBefore(w, r.nextSibling); } }, 0);
window.VOXDBG = () => ({ V: VOX, P: player, GF, clock, perf: voxPerf, VW, boom: (x, y, z, R = 2.3, pw = 1) => explode(new THREE.Vector3(x, y, z), R, pw), slamAt: (k) => slamImpact(player.pos.clone(), k), warp: (x, y, z, R, pw) => voxWarpBlast(new THREE.Vector3(x, y, z), R, pw), slam: (x, y, z, k) => voxWarpSlam(new THREE.Vector3(x, y, z), k), carve: (x, y, z, r) => voxCarve(new THREE.Vector3(x, y, z), r) });
