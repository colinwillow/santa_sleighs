// ================================================================ NEW HOUSES (HOUSES worker): the painted breakable houses of pieces/houses (the gingerbread mansion, the red
// family house, the dark house) standing in the REAL game, on the street behind the spawn. docs/areas/houses.md. OPTIONS > NEW HOUSES (santa.newhouses, on by default).
// 12n does the breaking (support graph, solver, blasts, shots, melee, co-op events); this part gives those houses: their own painted sheet + toon material (baked lamplight),
// index lists that hold only the chunks still there (a collapse stays cheap), a far version, a jolt on every hit, the door that gives way, the sleigh ploughing through,
// and one small message that makes the same parts gone on every phone.
const NHS = { on: FRX.city && (() => { try { return localStorage.getItem('santa.newhouses') !== '0'; } catch (e) { return true; } })(), T: {}, cur: null, U: null, far: 46, /* a blast by hand (R under sky) counts as hand / power squared at most: one red bauble must not fell a house, the sleigh's bomb may */ hand: 3, sill: .34, wade: 1.6, sky: 3.6, up: [], lod: FRX.phone ? { at: [13, 27], min: [24, 44, 60], glow: [8, 16, 26] } : { at: [24, 48], min: [0, 32, 60], glow: [0, 8, 26] }, bite: .58, ruin: .28, shaken: .04,
  /* PUNCH: how wide (m, radius) one hit opens the wall. Rounds are told apart by their damage (09 GUNS dmg; every phone knows it from the 'fr' event), a gun that is not listed takes the row nearest to its own */
  punch: { ink: [.2, .2], uzi: [.45, .5], mg: [.55, .68], rifle_auto: [.6, .55], shotgun_arc: [.7, .5], pistol_dual: [1, .55], heavy: [2, .85], rifle: [4, 1.1] }, swing: 1.25, swingFin: 1.35, t: 0, placed: [], why: [], skipped: [], q: null, px: FRX.phone ? 256 : 384,
  /* house, x and z of its middle from the spawn, quarter turns (0 = its front looks north, back at the spawn; 1 = east). The roads run every 32 m (x +-16, z -80, -112, -144): keep 6 m off them */
  lots: [['house_ginger', -17, -20, 1], ['house_red', 0, -60, 0]], slide: [0, -2, 2, -4, 4, -6, 6, -9, 9, -12, 12],
  types: { house_ginger: { dir: 'ginger', sheet: 'sheet_ginger', lamp: 0xffa03c, lod: FRX.phone ? { at: [8, 24], min: [40, 56, 61], glow: [8, 16, 26] } : null }, house_red: { dir: 'red', sheet: 'sheet_wood', lamp: 0xffa848 }, house_dark: { dir: 'dark', sheet: 'sheet_dark', lamp: 0x5cffa0 },
    house_bungalow: { sill: 1, lod: FRX.phone ? { at: [8, 15], min: [24, 44, 60], glow: [8, 16, 26] } : null, dir: 'bungalow', sheet: 'sheet_wood', lamp: 0xffa848 }, house_bungalow_m: { sill: 1, lod: FRX.phone ? { at: [8, 15], min: [24, 44, 60], glow: [8, 16, 26] } : null, dir: 'bungalow', sheet: 'sheet_wood', lamp: 0xffa848, mirror: 1 } },
  /* wall and trim of a bungalow: which painted boards (layers of the sheet) */
  walls: { red: [0, 1, 1], cream: [1, 0, 1], pine: [2, 1, 1], green: [3, 1, 1] } };

// ---------------------------------------------------------------- loading: glb + json + the painted sheet as one texture array (16..19 drawn here: plain, glow, ice, glass)
function nhAtlas(url) { const S = NHS.px; return new Promise((res, rej) => { const im = new Image(); im.onerror = () => rej(new Error('no sheet ' + url)); im.onload = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const q = im.width / 4, NL = Math.round(im.height / q) * 4 + 4, g = cv.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(S * S * 4 * NL), u = S / 256;
  let sd = 5; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < NL; i++) { const k = i < 16 ? i : i - 4;
    if (i < 16 || i > 19) g.drawImage(im, (i % 4) * q, (k >> 2) * q, q, q, 0, 0, S, S);
    else { g.fillStyle = i === 19 ? '#3c4a78' : '#ffffff'; g.fillRect(0, 0, S, S);
      if (i === 16) for (let n = 0; n < 260; n++) { g.strokeStyle = `rgba(${r() < .5 ? '120,110,150' : '255,255,255'},${.05 + r() * .1})`; g.lineWidth = (2 + r() * 9) * u; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (30 + r() * 60) * u, y - (10 + r() * 16) * u); g.stroke(); }
      if (i === 18) for (let n = 0; n < 60; n++) { g.strokeStyle = `rgba(110,150,225,${.1 + r() * .25})`; g.lineWidth = (2 + r() * 8) * u; const x = r() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
      if (i === 19) for (let n = 0; n < 7; n++) { g.fillStyle = `rgba(190,215,255,${.1 + r() * .25})`; const x = r() * S, w = (10 + r() * 30) * u; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - S * .4, S); g.lineTo(x - S * .4, S); g.fill(); } }
    data.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); }
  const t = new THREE.DataArrayTexture(data, S, S, NL); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = FRX.phone ? 2 : 4; t.needsUpdate = true; res(t); };
  im.src = url; }); }
/* Draco hands the triangles back in its own order: put them in chunk order, remember each chunk's run */
function nhRuns(g, N) { const ix = g.index.array, ch = g.attributes._chunk, n = ix.length, run = new Uint32Array(N + 1), src = new Uint32Array(n);
  for (let i = 0; i < n; i += 3) run[Math.round(ch.getX(ix[i])) + 1] += 3;
  for (let i = 0; i < N; i++) run[i + 1] += run[i];
  const at = run.slice(); for (let i = 0; i < n; i += 3) { const k = Math.round(ch.getX(ix[i])), o = at[k]; at[k] += 3; src[o] = ix[i]; src[o + 1] = ix[i + 1]; src[o + 2] = ix[i + 2]; }
  g.setIndex(new THREE.BufferAttribute(src, 1)); return run; }
/* the same house with its garage on the other side */
function nhMirror(J, M) { const sw = b => { const a = b.lo[0]; b.lo[0] = -b.hi[0]; b.hi[0] = -a; if (b.c) b.c[0] = -b.c[0]; }; sw(J); J.big.forEach(sw); for (const q of J.small) { if (q.lo) sw(q); else q.c[0] = -q.c[0]; } for (const p of J.parts) { sw(p); for (const [l, h] of p.col || []) { const a = l[0]; l[0] = -h[0]; h[0] = -a; } }
  for (const k in M) { const g = M[k], P = g.attributes.position, N = g.attributes.normal, ix = g.index.array; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.boundingSphere = g.boundingBox = null; } }
/* a house may bring its own far coat (mesh "coat" in its glb: the same house in a few hundred big faces). It goes behind the whole one in the same buffers, so changing over is only another index */
function nhCoat(g, c) { const n = g.attributes.position.count; for (const k in g.attributes) { const a = g.attributes[k], b = c.attributes[k]; if (!b || b.itemSize !== a.itemSize) return null; const A = new a.array.constructor(a.array.length + b.array.length); A.set(a.array); A.set(b.array, a.array.length); g.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); }
  return new THREE.BufferAttribute(Uint32Array.from(c.index.array, i => i + n), 1); }
/* the far version: the same house without its small things (every loose piece whose box is under .9 m across) */
function nhFar(g) { const P = g.attributes.position, ix = g.index.array, n = P.count, up = new Int32Array(n), seen = new Map(), root = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 500) + ',' + Math.round(P.getY(i) * 500) + ',' + Math.round(P.getZ(i) * 500), o = seen.get(k); if (o === undefined) { seen.set(k, i); up[i] = i; } else up[i] = o; }
  for (let i = 0; i < ix.length; i += 3) { const a = root(ix[i]); up[root(ix[i + 1])] = a; up[root(ix[i + 2])] = a; }
  const B = new Map(); for (let i = 0; i < n; i++) { const r = root(i); let b = B.get(r); if (!b) B.set(r, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); const v = [P.getX(i), P.getY(i), P.getZ(i)]; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], v[a]); b[a + 3] = Math.max(b[a + 3], v[a]); } }
  const out = []; for (let i = 0; i < ix.length; i += 3) { const b = B.get(root(ix[i])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > .9) out.push(ix[i], ix[i + 1], ix[i + 2]); }
  return new THREE.BufferAttribute(new Uint32Array(out), 1); }
/* THREE STAGES of a whole house by distance (NHS.lod). shell.bin (_gen/shell.mjs) says for each triangle how big it ever gets from outside (0 = never seen). Without the file: whole, whole, far */
function nhStages(T, sh) { const src = T.ixI.array, n = src.length / 3; if (!sh || sh.length !== n) { T.ixL = [T.ixI, T.ixI, T.ixF]; return; } const big = new Set(); { const f = T.ixF.array; for (let i = 0; i < f.length; i += 3) big.add(f[i] * 1048576 + f[i + 1]); }
  const ti = T.tile.array, LD = NHS.types[T.f].lod || NHS.lod; /* the coloured bulbs stay: they are the Christmas in it */
  T.ixL = LD.min.map((m, k) => { const o = []; for (let i = 0; i < n; i++) if (Math.round(ti[src[i * 3]]) === 44 ? sh[i] > LD.glow[k] : sh[i] > m && (k < 2 || big.has(src[i * 3] * 1048576 + src[i * 3 + 1]))) o.push(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]); return new THREE.BufferAttribute(new Uint32Array(o), 1); }); }
/* the shadow pass draws the coarse stage: same mesh, another index for that moment */
function nhShade(H) { const I = H.I.m, B = H.B.m, T = H.nh; I.onBeforeShadow = () => { I.nIx = I.geometry.index; I.geometry.index = T.ixL[2]; }; I.onAfterShadow = () => { I.geometry.index = I.nIx; };
  B.onBeforeShadow = () => { B.nDr = B.geometry.drawRange.count; if (H.nB && H.nBs) B.geometry.drawRange.count = H.nBs; }; B.onAfterShadow = () => { B.geometry.drawRange.count = B.nDr; }; H.S.m.castShadow = !FRX.phone; }
/* 12n lets weak parts hang only on strong ones and never stand on the ground: a gumdrop on the path, a lamp on a string. What would drop at the first touch gets a footing here */
function nhFoot(J) { const n = J.big.length, W = i => FRXWEAK[J.parts[J.big[i].p].k], stood = new Set();
  J.big.forEach((b, i) => { if (b.a && W(i)) stood.add(b.p); }); for (const p of stood) J.parts[p].k = 'found';
  const up = new Uint8Array(n), q = [], flow = () => { while (q.length) { const i = q.pop(), wi = W(i); for (const j of J.big[i].n) if (!up[j] && (!wi || W(j))) { up[j] = 1; q.push(j); } } };
  for (let i = 0; i < n; i++) if (J.big[i].a) { up[i] = 1; q.push(i); } flow(); let tied = 0;
  for (let i = 0; i < n; i++) { if (up[i]) continue; const a = J.big[i]; let bi = -1, bd = 1e9; for (let j = 0; j < n; j++) { if (!up[j] || (W(j) && !W(i))) continue; const b = J.big[j]; let d = 0; for (let k = 0; k < 3; k++) { const g = Math.max(a.c[k] + a.lo[k] - b.c[k] - b.hi[k], b.c[k] + b.lo[k] - a.c[k] - a.hi[k], 0); d += g * g; } if (d < bd) { bd = d; bi = j; } }
    if (bi < 0) continue; a.n.push(bi); J.big[bi].n.push(i); up[i] = 1; q.push(i); flow(); tied++; } return { stood: stood.size, tied }; }
async function nhLoad(f) { const D = NHS.types[f], u = './pieces/houses/'; D.st = 'loading';
  try { const [J, G, A, SH] = await Promise.all([fetch(u + D.dir + '/house.json?v=' + BUILD).then(r => r.json()), new Promise((res, rej) => gltfLoader.load(u + D.dir + '/house.glb?v=' + BUILD, res, undefined, rej)), nhAtlas(u + '_rt/' + D.sheet + '.webp?v=' + BUILD), fetch(u + D.dir + '/shell.bin?v=' + BUILD).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
    const M = {}; G.scene.traverse(o => { if (o.isMesh) M[o.name] = o.geometry; }); if (D.mirror) nhMirror(J, M);
    for (const p of J.parts) if (p.w && !FRXWEAK[p.k]) p.k = 'pipe';
    /* the steps up to the porch were too thin for the model to give them a box: they get one down to the ground, so the porch can be walked up to */
    for (const p of J.parts) if (p.k === 'floor' && !(p.col || []).length && p.hi[1] < .6 && p.lo[2] > 4) p.col = [[[p.lo[0], -.1, p.lo[2]], p.hi]];
    /* the stone base is a step he walks up (NHS.sill), else a hole in the wall above it is only a window */
    for (const p of J.parts) if (p.k === 'found') for (const [, h] of p.col || []) if (h[1] < .85) h[1] = Math.min(h[1], NHS.sill);
    /* a crooked frame may lean into its doorway: whatever solid stands in it is trimmed back until a body fits through (1.05 m) */
    for (const d of J.parts) if (d.k === 'door') { const w = d.hi[0] - d.lo[0] > d.hi[2] - d.lo[2] ? 0 : 2, o = 2 - w, m = (d.lo[w] + d.hi[w]) / 2, a = m - .525, b = m + .525;
      for (const p of J.parts) if (p !== d && p.k !== 'floor' && p.k !== 'found') for (const [l, h] of p.col || []) { if (h[o] < d.lo[o] - .5 || l[o] > d.hi[o] + .5 || l[1] > d.lo[1] + 1.9 || h[1] < d.lo[1] + .3 || h[w] <= a || l[w] >= b) continue; if ((l[w] + h[w]) / 2 < m) { if (l[w] < a - .02) h[w] = a; } else if (h[w] > b + .02) l[w] = b; } }
    const foot = nhFoot(J);
    const T = { f, J, G, A, runB: nhRuns(M.big, J.big.length), runS: nhRuns(M.small, J.small.length), ixB: M.big.index, ixS: M.small.index, ixI: M.intact.index, lamp: new THREE.Color(D.lamp), doors: [] };
    const cn = M.coat && nhCoat(M.intact, M.coat); if (cn) T.cg = M.coat; T.ixF = nhFar(M.intact); T.tile = M.intact.attributes._tile; nhStages(T, SH && new Uint8Array(SH)); if (cn) T.ixL[2] = T.ixF = cn; T.tris = { stages: T.ixL.map(q => q.count / 3).join(), whole: M.intact.index.count / 3, far: T.ixF.count / 3, big: M.big.index.count / 3, ...foot };
    NHS.T[f] = T; FRX.types[f] = { J, G }; D.st = 'in'; console.log('[houses] ' + f, JSON.stringify(T.tris)); }
  catch (e) { D.st = 'failed'; console.warn('[houses] ' + f, e); } }

// ---------------------------------------------------------------- the look: the kit's toon steps, the chunk's pose out of 12n's float texture, the baked lamplight in the colour's alpha
const NHRAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([62, 66, 72, 84, 128, 150, 156, 164, 206, 226, 232, 236, 244, 252, 255, 255]), 16, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const NHG = { uTime: { value: 0 }, uWarm: { value: 1 }, uSelf: { value: .1 } };
const NHVS = `attribute float _chunk; attribute float _tile; uniform highp sampler2D uPose; uniform int uW; uniform vec4 uHit; uniform vec3 uHitD; flat varying vec3 vT; varying vec2 vU; varying float vW;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void pose(out vec4 P, out vec4 Q) { int i = int(_chunk + .5); ivec2 c = ivec2((i % uW) * 2, i / uW); P = texelFetch(uPose, c, 0); Q = texelFetch(uPose, c + ivec2(1, 0), 0); }
`;
function nhVert(s, nrm) { s = NHVS + s;
  if (nrm) s = s.replace('#include <uv_vertex>', '#include <uv_vertex>\n vec4 pP, pQ; pose(pP, pQ);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = qrot(pQ, normal);\n').replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.); vW = color.a; vT = vec3(_tile - 27., _chunk, pP.w > 5. ? 0. : 1.); vU = uv;');
  return s.replace('#include <begin_vertex>', (nrm ? '' : 'vec4 pP, pQ; pose(pP, pQ);') + ' vec3 transformed = qrot(pQ, position) * (pP.w > 5. ? pP.w - 10. : pP.w) + pP.xyz; { vec3 hv = transformed - uHit.xyz; transformed += uHitD * (uHit.w * exp(-dot(hv, hv) * .7)); }'); }
function nhMat(tex, W) { const T = NHS.cur, U = { uPose: { value: tex }, uW: { value: W }, uAtlas: { value: T.A }, ...NHG, ...NHS.U }, m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: NHRAMP }); m.name = 'new house';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = nhVert(s.vertexShader, true);
    s.fragmentShader = nhFrag(s.fragmentShader, 'uniform'); };
  m.customProgramCacheKey = () => 'nh1'; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = nhVert(s.vertexShader, false); }; d.customProgramCacheKey = () => 'nh1d'; return { m, d }; }
/* own = 'uniform' for one house, 'flat varying' where many are drawn as one (12pdh) */
function nhFrag(src, own) { return `precision highp sampler2DArray; uniform sampler2DArray uAtlas; uniform float uWarm, uTime, uSelf; ${own} vec3 uLamp; ${own} vec4 uPane; ${own} vec3 uWall; flat varying vec3 vT; varying vec2 vU; varying float vW;\n` + src
      .replace('#include <map_fragment>', 'float lay = floor(vT.x + .5); lay = lay == 0. ? uWall.x : lay == 1. ? uWall.y : lay; diffuseColor.rgb *= texture(uAtlas, vec3(vU, lay)).rgb;')
      .replace('#include <emissivemap_fragment>', `{ bool gl = lay == 17., wi = lay == 8. || lay == 9.; float on = vT.z * uWarm;
        if (gl) { float tw = .72 + .28 * smoothstep(-.35, .35, sin(uTime * 2.1 + vW * 40.)); vec3 q = diffuseColor.rgb; float f = pow(max(0., dot(normalize(normal), normalize(vViewPosition))), 1.6); totalEmissiveRadiance += (q * q * .55 + q * .45 + q * f * .35) * (vW < .003 ? 1. : tw) * (.12 + .88 * on * uWall.z); diffuseColor.rgb *= .35; }
        else if (wi) { /* held: the panes burn in the lamp's own hue, their painting stays */ diffuseColor.rgb = mix(diffuseColor.rgb, uPane.rgb * (dot(diffuseColor.rgb, vec3(.333)) * 1.7 + .05), uPane.a); totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * vec3(2.3, 1.9, 1.6) * on + diffuseColor.rgb * .15; diffuseColor.rgb *= mix(vec3(.35, .42, .7), vec3(.25), on); }
        else { vec3 a = diffuseColor.rgb; totalEmissiveRadiance += a * (uSelf + (lay == 6. ? .05 : 0.)) + (a * .8 + .06) * uLamp * vW * on; if (lay == 18.) totalEmissiveRadiance += vec3(.12, .17, .3) * (1.2 - abs(dot(normalize(normal), normalize(vViewPosition)))); } }`); }

// ---------------------------------------------------------------- the index lists: only what is still there is drawn
function nhFill(H, big) { if (big) H.nBs = 0; const T = H.nh, M = big ? H.B : H.S, run = big ? T.runB : T.runS, src = (big ? T.ixB : T.ixS).array, A = M.P.a, N = big ? H.nb : H.ns, at = big ? H.nB : H.nS, out = at.array; let n = 0, live = 0;
  /* the big plain pieces come first: the shadow pass draws only those (nhShade) */
  for (let g = big ? 0 : 1; g < 2; g++) { for (let i = 0; i < N; i++) { if (A[i * 8 + 3] === 0) continue; if (big) { if (H.nBulk[i] !== 1 - g) continue; live++; if (H.nLod && H.nTiny[i] >= 3 - H.nLod) continue; } else live++; const a = run[i], b = run[i + 1]; if (b > a) { out.set(src.subarray(a, b), n); n += b - a; } } if (big && !g) H.nBs = n; }
  at.clearUpdateRanges(); at.addUpdateRange(0, n); at.needsUpdate = true; const g = M.m.geometry;
  if (big) { g.setDrawRange(0, n); H.nBn = live; H.triB = n / 3; H.nBt = FRX.clk; } else { g.clearGroups(); if (n) g.addGroup(0, n, 0); H.nSn = live; H.triS = n / 3; } }
function nhLive(P, N) { let n = 0; const a = P.a; for (let i = 0; i < N; i++) if (a[i * 8 + 3] !== 0) n++; return n; }
function nhIndex(H) { if (!H.broken) return;
  if (!H.nB) { H.nB = new THREE.BufferAttribute(new Uint32Array(H.nh.ixB.count), 1).setUsage(THREE.DynamicDrawUsage); H.nS = new THREE.BufferAttribute(new Uint32Array(H.nh.ixS.count), 1).setUsage(THREE.DynamicDrawUsage); H.B.m.geometry.setIndex(H.nB); H.S.m.geometry.setIndex(H.nS); H.sRDirty = true; nhFill(H, true); }
  if (H.sRDirty) { H.sRDirty = false; nhFill(H, false); } else if (H.sDirty && nhLive(H.S.P, H.ns) < H.nSn * .8) nhFill(H, false);
  if (H.bDirty) H.nBd = 1;
  if (H.nBd) { const n = nhLive(H.B.P, H.nb); if (n < H.nBn * .95 || FRX.clk - H.nBt > .3) { H.nBd = 0; if (n !== H.nBn) nhFill(H, true); } } }

// ---------------------------------------------------------------- the hits: the same randomness on every phone, a jolt through the house, heavier rounds bite wider
function nhSeed(p, f) { const mr = Math.random; let s = (Math.round(p.x * 1000) * 73856093 ^ Math.round(p.y * 1000) * 19349663 ^ Math.round(p.z * 1000) * 83492791) >>> 0 || 1;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = mr; } }
/* WHAT FLIES: icing dust, biscuit crumbs and candy off the mansion, snow and red splinters off the family house, soot and mould off the dark one; k = how much (a round .3 .. a bomb 2). One budget per frame */
const NHFLY = { left: 0, max: FRX.phone ? 18 : 34, k: 1.35, house_ginger: { dust: [0xfff4f2, 0xf3b9cb], bits: [0x9c5a28, 0x7a4220, 0xe8323c, 0xfffaf5, 0x46b45c, 0xf7b42c, 0x9a55d8] }, house_red: { dust: [0xf4f7ff, 0xb9c6e4], bits: [0x9c2024, 0x7a4326, 0xf4f7ff, 0x7c1a1e] }, house_dark: { dust: [0xa9b8ac, 0x4b564f], bits: [0x3c332c, 0x55604f, 0x2c2a30, 0x7fdcae] } };
function nhFly(p, k, dir = null, H = null) { H = H || frxHit(p, 1.5).find(h => h.nh); const F = H && NHFLY[H.nh.f]; if (!F || NHFLY.left <= 0) return; k *= NHFLY.k; const s = Math.min(1.6, .5 + k * .5), x = dir ? -dir.x : (p.x - H.x) * .2, z = dir ? -dir.z : (p.z - H.z) * .2;
  const np = Math.min(NHFLY.left, Math.max(1, Math.round(k * 5))), nb = Math.max(1, Math.round(k * 7)); NHFLY.left -= np + nb * .5;
  for (let i = 0; i < np; i++) puff(new THREE.Vector3(p.x + rand(-.4, .4) * s, p.y + rand(-.3, .4) * s, p.z + rand(-.4, .4) * s), new THREE.Vector3(x * rand(.6, 2.4) + rand(-1.4, 1.4) * s, rand(.2, 1.8), z * rand(.6, 2.4) + rand(-1.4, 1.4) * s), rand(.7, 1.3) + k * .3, .25 * s, rand(.9, 1.5) * s, facH(F.dust[0]), facH(F.dust[1]), false, .75, 1.8, .2);
  for (let i = 0; i < nb; i++) spawnDebris(p.x + rand(-.25, .25) * s, p.y + rand(-.2, .3) * s, p.z + rand(-.25, .25) * s, x * rand(2, 5) + rand(-2.5, 2.5) * s, rand(2, 5) + k * 1.5, z * rand(2, 5) + rand(-2.5, 2.5) * s, F.bits[Math.floor(Math.random() * F.bits.length)], rand(.06, .15), rand(1.4, 2.8), 14); }
/* a bomb that goes off on something in the front yard, up to 2 m short of the wall, goes off at the wall */
function nhPull(p) { if (FRXNET.in) return p; const H = frxHit(p, .5).find(h => h.nh); if (!H) return p; const g = H.gy || 0, y = clamp(p.y, g + .9, g + (H.J.hi[1] - g) * .6), d = new THREE.Vector3(H.x - p.x, 0, H.z - p.z).normalize(), q = new THREE.Vector3();
  for (let k = 0; k <= 2; k += .1) { q.set(p.x, y, p.z).addScaledVector(d, k); const i = frxChunkAt(H, q, .05); if (i >= 0 && !FRXWEAK[H.J.parts[H.J.big[i].p].k]) return k < .25 ? p : q; } return p; }
/* the wall under the line of a round: the first standing wall piece at hip height on the way in (it may have gone through the window over it) */
function nhUnder(q, dir) { const H = frxHit(q, .3).find(h => h.nh), t = new THREE.Vector3(); if (!H) return null; for (let k = 3; k >= -.2; k -= .1) { t.set(q.x - dir.x * k, (H.gy || 0) + .95, q.z - dir.z * k); const i = frxChunkAt(H, t, .06); if (i < 0) continue; const n = H.J.parts[H.J.big[i].p].k; if (n === 'wall' || n === 'post' || n === 'door' || n === 'frame') return nhR(t); } return null; }
/* what stands under a hole at chest height (boards, studs and the paper behind them, up to the window sill) goes with it: every spot can be got into. Only houses that say so (types: sill) */
function nhSill(q, dir, gy) { if (q.y < gy + .7 || q.y > gy + 2.2) return; const H = frxHit(q, .3).find(h => h.nh && NHS.types[h.nh.f].sill); if (!H) return; const ax = Math.abs(dir.x) > Math.abs(dir.z), u = ax ? q.z - H.z : q.x - H.x, v = ax ? q.x - H.x : q.z - H.z, i = ax ? 2 : 0, j = ax ? 0 : 2, sg = Math.sign(ax ? dir.x : dir.z), out = dir.clone().multiplyScalar(5).setY(2);
  for (let n = 0; n < H.nb; n++) { if (H.bSt[n] !== 0 && !(H.bSt[n] === 1 && H.bLeft[n] > 0)) continue; const b = H.J.big[n], k = H.J.parts[b.p].k; if (k === 'roof' || k === 'floor' || k === 'found' || k === 'chimney' || k === 'snow') continue; const y0 = b.c[1] + b.lo[1], y1 = b.c[1] + b.hi[1], t = (b.c[j] - v) * sg, stud = (k === 'post' || k === 'wall') && y1 > gy + 1.75; if (y1 < gy + .45 || (stud ? y0 > gy + 1.9 : y0 > gy + 1.1 || y1 > gy + 1.75)) continue; if (t < -1.4 || t > .55 || u < b.c[i] + b.lo[i] - .4 || u > b.c[i] + b.hi[i] + .4) continue; frxShatter(H, n, out, 1); FRX.dirty = true; } }
/* each blast shakes the house: the share it may lose before it all comes down shrinks (a big one counts 1, an organ rocket .2). One bomb never fells it by this rule, the third or fourth does */
function nhRuin(H) { return Math.max(NHS.ruin * .45, NHS.ruin - NHS.shaken * Math.max(0, (H.nHit || 0) - 1)); }
/* THE FRONT BURSTS OPEN from inside, the house stays up (enemies come out). H: a standing house (NHS.placed). It goes over the net like any hit. Gives the doorstep and the way out in the world, null = no front door */
function nhFront(H) { const D = H.J.parts.filter(p => p.k === 'door'); if (!FRX.ready || !D.length) return null; const mid = p => [(p.lo[0] + p.hi[0]) / 2, (p.lo[2] + p.hi[2]) / 2], out = [[0, 1], [1, 0], [0, -1], [-1, 0]][(H.D.k || 0) & 3], d = D.sort((a, b) => mid(b)[0] * out[0] + mid(b)[1] * out[1] - mid(a)[0] * out[0] - mid(a)[1] * out[1])[0], [x, z] = mid(d), dir = new THREE.Vector3(out[0], .25, out[1]).normalize();
  for (const y of [.7, 1.7]) for (const s of [-.55, .55]) frxImpact(new THREE.Vector3(H.x + x + out[1] * s, d.lo[1] + y, H.z + z + out[0] * s), .95, 1.6, dir); return { at: new THREE.Vector3(H.x + x, d.lo[1], H.z + z), dir: new THREE.Vector3(out[0], 0, out[1]) }; }
function nhPunch(dmg) { let R = .4, bd = 1e9; for (const k in NHS.punch) { const [d, h] = NHS.punch[k], e = Math.abs(Math.log(Math.max(.05, dmg) / d)); if (e < bd) { bd = e; R = h; } } return R; }
const nhR = p => new THREE.Vector3(frxR3(p.x), frxR3(p.y), frxR3(p.z));
function nhNear(p, R) { return NHS.placed.length && frxHit(p, R).some(H => H.nh); }
function nhJolt(p, R, amp, dir) { for (const H of frxHit(p, R)) { if (!H.nh) continue; const u = H.nU; u.uHit.value.set(p.x - H.x, p.y, p.z - H.z, u.uHit.value.w); if (dir) u.uHitD.value.copy(dir).setY(dir.y * .4); else u.uHitD.value.set(H.x - p.x, .3, H.z - p.z); u.uHitD.value.normalize(); H.nJ = Math.min(.22, Math.max(H.nJ || 0, amp)); H.nJt = 0; } }
function nhLost(H) { let big = 0, small = 0; for (let i = 0; i < H.nb; i++) if (H.bSt[i] >= 2) big++; for (let i = 0; i < H.ns; i++) if (H.sSt[i] >= 2) small++; return { big, small, of: H.nb }; }

// ---------------------------------------------------------------- one truth for everybody: a house that has changed sends which big chunks are gone; the others drop those too
const nhKey = H => H.nid || H.nh.f;
function nhMask(H) { const b = new Uint8Array(Math.ceil(H.nb / 8)); for (let i = 0; i < H.nb; i++) if (H.bSt[i] >= 2) b[i >> 3] |= 1 << (i & 7); return b; }
function nhNet(dt) { if ((NHS.nt = (NHS.nt || 0) + dt) < .5 || typeof NET === 'undefined' || !NET.on || NET.myId == null) return; NHS.nt = 0;
  const who = Object.keys(NET.peers).sort().join(); if (!who) { NHS.who = ''; return; } const join = who !== NHS.who; NHS.who = who;
  for (const H of NHS.placed) { if (!H.broken) continue; const n = nhLost(H).big; if (n !== H.nN) { H.nN = n; H.nQ = 3; } else if (join) H.nQ = 1; if (H.nQ > 0 && --H.nQ === 0) { const m = btoa(String.fromCharCode(...nhMask(H))); if (m !== H.nGot || join) netEv('nh', { h: nhKey(H), m }); } } }
function nhNetIn(m) { const H = NHS.placed.find(q => nhKey(q) === m.h); if (H && H.nNew && FRX.clk - H.nNew < 3) return; /* just built again: that was the old one */ if (!H) { (NHS.wait || (NHS.wait = {}))[m.h] = m; return; }
  const s = atob(m.m), L = []; for (let i = 0; i < H.nb; i++) if ((s.charCodeAt(i >> 3) >> (i & 7)) & 1 && H.bSt[i] < 2) L.push(i); H.nGot = m.m; if (!L.length) return;
  frxBreakHouse(H); if (L.length > 40) for (const i of L) { if (H.bSt[i] === 1) { const b = H.J.big[i]; for (let k = b.s0; k < b.s0 + b.sn; k++) if (H.sSt[k] === 1) frxSmallHide(H, k); H.bLeft[i] = 0; H.bSt[i] = 4; frxLeave(H, i); } else { H.B.P.a[i * 8 + 3] = 0; H.bDirty = true; frxLeave(H, i); H.bSt[i] = 4; } }
  else for (const i of L) frxShatter(H, i, new THREE.Vector3(0, 1, 0), 1);
  FRX.dirty = true; }

// ---------------------------------------------------------------- where they stand: the street behind the spawn, one after another as they load
function nhDoors(H) { const T = H.nh; if (!T.doors.length) H.J.big.forEach((b, i) => { if (H.J.parts[b.p].k === 'door') T.doors.push(i); }); }
/* A HOUSE ON A GROUND OF ITS OWN HEIGHT (a place floats 600 m up; 12n knows only y = 0): the house's own data is lifted, so shots, blasts, boxes and pieces are all in the world's metres;
   the ground under it is told to the light solver (frxFloor) and to Rapier (a slab). await nhBuild('house_red', x, y, z, quarterTurns, id) -> H; nhRaze(H) takes it away; nhAgain(H) -> a whole one in its place.
   Same id on every phone. Everything else (nhFront, nhLost, guns, bombs, melee, net) works as in the street */
function nhGround(p) { for (const H of NHS.up) if (p.y > H.gy - 3 && Math.abs(p.x - H.x) < 15 && Math.abs(p.z - H.z) < 15) return H.gy; return 0; }
function nhLift(J, y, G) { const v = c => [c[0], c[1] + y, c[2]]; const L = Object.assign({}, J, { lo: J.lo, hi: v(J.hi), _yaw: null, _hull: frxHulls(J, G), parts: J.parts.map(p => Object.assign({}, p, { lo: v(p.lo), hi: v(p.hi), col: (p.col || []).map(([a, b]) => [v(a), v(b)]) })),
    big: J.big.map(b => Object.assign({}, b, { c: v(b.c) })), small: J.small.map(q => Object.assign({}, q, { c: v(q.c) })) }); L._base = L; return L; }
function nhSlab(H) { if (!FRX.W || H.nSW === FRX.W) return; const R = RPH.R; H.nSW = FRX.W; H.nSlab = FRX.W.createCollider(R.ColliderDesc.cuboid(16, 1, 16).setTranslation(H.x, H.gy - 1, H.z).setFriction(.9).setRestitution(.05)); }
async function nhBuild(f0, x, y, z, k = 0, id = f0 + '@' + Math.round(x) + ',' + Math.round(z), o = {}) { const f = f0 + (o.flip && NHS.types[f0 + '_m'] ? '_m' : ''); if (!NHS.on || !NHS.types[f]) return null; const D = NHS.types[f]; for (let n = 0; n < 600 && (!FRX.ready || D.st !== 'in') && D.st !== 'failed'; n++) { if (FRX.ready && !D.st) nhLoad(f); await new Promise(r => setTimeout(r, 100)); } if (D.st !== 'in') return null;
  const old = NHS.placed.find(H => H.nid === id); if (old) nhRaze(old); const T = NHS.T[f], J0 = frxYawJ(T.J, k), key = f + '^' + k + '^' + y.toFixed(2); if (!FRX.types[key]) FRX.types[key] = { J: nhLift(J0, y, T.G), G: T.G, warm: 1 }; NHS.T[key] = T;
  const H = frxPlace({ f: key, k: 0 }, x, z); H.gy = y; H.J0 = J0; H.D = { f: key, k }; H.nid = id; H.I.P.a[1] = y; H.I.P.t.needsUpdate = true; for (const M of [H.I, H.B, H.S]) { const b = M.m.geometry.boundingSphere = M.m.geometry.boundingSphere.clone(); b.center.y += y; M.m.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-b.radius, y - 1, -b.radius), new THREE.Vector3(b.radius, y + b.radius * 1.5, b.radius)); } H.nArg = [f0, x, y, z, k, id, o]; if (NHS.walls[o.wall]) H.nU.uWall.value.set(...NHS.walls[o.wall]); nhDoors(H); NHS.placed.push(H); NHS.up.push(H); nhSlab(H);
  if (NHS.wait && NHS.wait[id]) nhNetIn(NHS.wait[id]); return H; }
function nhRaze(H) { for (const L of [NHS.placed, NHS.up]) { const i = L.indexOf(H); if (i >= 0) L.splice(i, 1); } if (H.nSlab && FRX.W === H.nSW) try { FRX.W.removeCollider(H.nSlab, false); } catch (e) {} H.nSlab = null; if (NHS.wait) delete NHS.wait[H.nid]; frxFree(H); }
function nhAgain(H) { return nhBuild(...H.nArg); }
/* who holds the house: nhLamp(H, 0x5cffa0) = its light and its windows burn in that colour; nhLamp(H) = its own again */
function nhLamp(H, hex) { const U = H.nU, p = U.uPane.value; if (hex == null) { U.uLamp.value.copy(H.nh.lamp); p.w = 0; return; } const c = new THREE.Color(hex), m = Math.max(c.r, c.g, c.b, .01); U.uLamp.value.copy(c).multiplyScalar(1.3); p.set(c.r / m, c.g / m, c.b / m, 1); }
function nhStand() { if (!FRXSTREET.done || !FRX.ready || !NHS.q) return; const L = NHS.q[0]; if (!L) return; const [f, lx, dz, k] = L, D = NHS.types[f];
  if (!D.st) { nhLoad(f); return; } if (D.st === 'loading') return; NHS.q.shift(); if (D.st !== 'in') return;
  const T = NHS.T[f], sp = SLICE.spawn, J = frxYawJ(T.J, k), x = sp[0] + lx - (J.lo[0] + J.hi[0]) / 2; let z = null; FRXSTREET.why.length = 0;
  for (const s of NHS.slide) { const zz = sp[2] + dz + s - (J.lo[2] + J.hi[2]) / 2, z0 = zz + J.lo[2] - .4, z1 = zz + J.hi[2] + .4; if (FRX.houses.some(H => H.x + H.J.hi[0] > x + J.lo[0] && H.x + H.J.lo[0] < x + J.hi[0] && H.z + H.J.hi[2] > z0 && H.z + H.J.lo[2] < z1)) continue; if (frxClear(x + J.lo[0], z0, x + J.hi[0], z1)) { z = zz; break; } }
  if (z == null) { NHS.skipped.push(f); NHS.why = FRXSTREET.why.slice(0, 6); console.warn('[houses] no room for ' + f, JSON.stringify(NHS.why)); return; }
  const H = frxPlace({ f, k }, x, z); H.street = 1; NHS.placed.push(H); nhDoors(H);
  console.log('[houses] ' + f + ' stands at', x.toFixed(1), z.toFixed(1)); if (NHS.wait && NHS.wait[f]) nhNetIn(NHS.wait[f]); }

/* AT REST A HOUSE IS CHEAP. Everything that walks, flies or looks goes through the whole list of solid boxes (STATIC), one by one, and a house has 360 to 480 of them: three untouched houses took a third of the frame.
   So an untouched house shows the world about 20 big boxes (its body as one block, porch, roof, chimney); the exact ones are back the moment it is hit (frxBreakHouse) or someone is up on its roof */
function nhMerge(L, T) { L = L.map(b => b.slice()); let go = true, n = 0; while (go && n++ < 12) { go = false; for (let ax = 0; ax < 3; ax++) { L.sort((a, b) => a[ax] - b[ax]); const o = [(ax + 1) % 3, (ax + 1) % 3 + 3, (ax + 2) % 3, (ax + 2) % 3 + 3];
      for (let i = 0; i < L.length; i++) { const A = L[i]; if (!A) continue; for (let j = i + 1; j < L.length; j++) { const B = L[j]; if (!B) continue; if (B[ax] > A[ax + 3] + T / 2) break; let ok = o.every(k => Math.abs(A[k] - B[k]) <= T);
          if (!ok) for (const [P, Q] of [[A, B], [B, A]]) { let out = 0, bad = false; for (let k = 0; k < 3; k++) { const e = Math.max(P[k] - Q[k], Q[k + 3] - P[k + 3]); if (e > .03) out++; if (e > T) bad = true; } if (!bad && (out <= 1 || T > .3)) { ok = true; break; } }
          if (ok) { for (let k = 0; k < 3; k++) { A[k] = Math.min(A[k], B[k]); A[k + 3] = Math.max(A[k + 3], B[k + 3]); } L[j] = null; go = true; } } } L = L.filter(Boolean); } } return L; }
function nhCoarse(J) { const all = [], W = []; for (const p of J.parts) for (const [a, b] of p.col || []) { const c = [...a, ...b]; all.push(c); if (p.k === 'wall' && c[4] > .5 && c[1] < 3) W.push(c); } if (!W.length) return all;
  const q = (k, t) => W.map(b => b[k]).sort((a, b) => a - b)[Math.floor(W.length * t)], B = [q(0, .07), .1, q(2, .07), q(3, .93), 3.9, q(5, .93)], out = all.filter(b => ![0, 1, 2].every(k => b[k] > B[k] - .35 && b[k + 3] < B[k + 3] + .35));
  return [B, ...nhMerge(out.filter(b => b[1] < 2.4), .2), ...nhMerge(out.filter(b => b[1] >= 2.4), .7)]; }
function nhDropStatic(set) { let n = 0; for (let i = 0; i < STATIC.length; i++) if (!set.has(STATIC[i])) STATIC[n++] = STATIC[i]; STATIC.length = n; sgDirty(); }
function nhFold(H) { if (H.nF || H.broken) return; const T = H.nh; if (!T.coarse) T.coarse = nhCoarse(T.J); nhDropStatic(new Set(H.pStatic.flat())); const k = (H.D.k || 0) & 3, c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k], g = H.gy || 0;
  H.nF = T.coarse.map(b => { const x0 = b[0] * c + b[2] * s, z0 = -b[0] * s + b[2] * c, x1 = b[3] * c + b[5] * s, z1 = -b[3] * s + b[5] * c; return { min: new THREE.Vector3(H.x + Math.min(x0, x1), g + b[1], H.z + Math.min(z0, z1)), max: new THREE.Vector3(H.x + Math.max(x0, x1), g + b[4], H.z + Math.max(z0, z1)), m: null, surf: 'wood', frx: 1 }; }); STATIC.push(...H.nF); }
function nhUnfold(H) { if (!H.nF) return; nhDropStatic(new Set(H.nF)); H.nF = null; STATIC.push(...H.pStatic.flat()); }
/* a broken house nobody is near (he 45 m away, no bot within 14): its boxes wait outside the list */
function nhAway(H) { const P = player.pos, d = Math.hypot(P.x - H.x, P.z - H.z), aw = d > (H.nOut ? 42 : 45) && !nhBodies().some(B => B !== player && Math.hypot(B.pos.x - H.x, B.pos.z - H.z) < 14); if (aw === !!H.nOut) return; H.nOut = aw;
  const L = []; H.pStatic.forEach((q, p) => { if (!H.pSplit[p]) L.push(...q); }); for (const b of H.bBox) if (b) L.push(b); nhDropStatic(new Set(L)); if (!aw) STATIC.push(...L); }
function nhRest(H) { if (H.broken) return; const g = (H.gy || 0) + 2.6, up = nhBodies().some(B => B.pos.y > g && Math.abs(B.pos.x - H.x) < 11 && Math.abs(B.pos.z - H.z) < 11); if (up) nhUnfold(H); else nhFold(H); }
/* its hulls for the physics world: only once he is near (18 m) or it is hit, not three houses' 5,000 at the start */
function nhHulls(H) { if (H.nCol || !FRX.W) return; H.nCol = 1; for (let i = 0; i < H.nb; i++) if (H.bSt[i] < 2) FRX.colQ.push([H, i]); FRX.wReady = false; }
function nhNoHulls() { for (const H of FRX.houses) if (H.nh) { H.nCol = 0; if (!H.col && FRX.W) H.col = new Array(H.nb).fill(null); } FRX.colQ = FRX.colQ.filter(c => !c[0].nh); for (const H of FRX.houses) if (H.nh && H.broken) nhHulls(H); }

function nhBodies() { const L = []; if (player && player.pos) L.push(player); if (typeof BOT !== 'undefined') for (const B of BOT.list) if (B.pos && !B.down) L.push(B); return L; }
function nhTick(dt) { NHS.t += dt; NHFLY.left = NHFLY.max; NHG.uTime.value = NHS.t; const nf = typeof TIME !== 'undefined' ? TIME.f || 0 : 0; NHG.uWarm.value = .6 + .4 * nf; NHG.uSelf.value = .1 + .06 * nf;
  if (!NHS.q) NHS.q = NHS.lots.slice(); nhStand(); if (!NHS.placed.length) return; const P = player.pos;
  const nf0 = (NHS.nT = ((NHS.nT || 0) + 1) % 10) === 0;
  for (const H of NHS.up) { nhSlab(H); const v = Math.abs(P.y - H.gy) < 90; if (H.grp.visible !== v) H.grp.visible = v; if (!v && !H.broken) nhFold(H); }
  for (const H of NHS.placed) { if (H.gy && !H.grp.visible) continue; const u = H.nU.uHit.value; if (H.nJ > .001) { H.nJt += dt; H.nJ *= Math.exp(-7 * dt); u.w = H.nJ * Math.cos(H.nJt * 34); } else u.w = 0;
    const dst = Math.hypot(P.x - H.x, P.z - H.z), far = dst > NHS.far + (H.isFar ? -4 : 0), D = (NHS.types[H.nh.f].lod || NHS.lod).at, lod = dst > D[1] - (H.nLod > 1 ? 3 : 0) ? 2 : dst > D[0] - (H.nLod > 0 ? 2 : 0) ? 1 : 0; H.isFar = far; if (!H.broken) { if (!H.nF || nf0) nhRest(H); if (dst < 18) nhHulls(H); } else if (nf0) nhAway(H); if (lod !== H.nLod) { H.nLod = lod; H.I.m.geometry.setIndex(H.nh.ixL[lod]); if (H.nB) nhFill(H, true); }
    if (far) continue;
    /* the door gives way to whoever walks into it */
    for (const i of H.nh.doors) { if (H.bSt[i] !== 0) continue; const b = H.J.big[i], x = H.x + b.c[0], z = H.z + b.c[2]; for (const B of nhBodies()) { const q = B.pos; if (Math.abs(q.y + .9 - b.c[1]) > 1.6 || Math.hypot(q.x - x, q.z - z) > .85 + Math.max(b.hi[0], b.hi[2]) * .4) continue; const d = new THREE.Vector3(x - q.x, 0, z - q.z).normalize(); frxImpact(new THREE.Vector3(x, b.c[1], z), .6, 1, d); break; } } }
  nhNet(dt); }

if (NHS.on) {
  frxMat = (f => function (tex, W) { return NHS.cur ? nhMat(tex, W) : f.apply(this, arguments); })(frxMat);
  frxHouse = (f => function (D, J, G, x, z) { const T = NHS.T[D.f]; if (!T) return f.apply(this, arguments); NHS.cur = T; NHS.U = { uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uHitD: { value: new THREE.Vector3(0, 0, 1) }, uLamp: { value: T.lamp.clone() }, uPane: { value: new THREE.Vector4(0, 0, 0, 0) }, uWall: { value: new THREE.Vector3(0, 1, 1) } }; let H; try { H = f.apply(this, arguments); } finally { NHS.cur = null; }
    H.nh = T; H.nU = NHS.U; H.nTiny = new Float32Array(H.nb); J.big.forEach((b, i) => { H.nTiny[i] = Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) ; H.nTiny[i] = H.nTiny[i] < .35 ? 2 : H.nTiny[i] < .6 ? 1 : 0; }); H.nBulk = Uint8Array.from(J.big, (b, i) => H.nTiny[i] ? 0 : +['wall', 'roof', 'floor', 'chimney', 'post'].includes(J.parts[b.p].k)); nhShade(H); H.nLod = 0; H.I.m.geometry.setIndex(T.ixL[0]);
    for (const M of [H.B, H.S]) { M.m.frustumCulled = true; const s = M.m.geometry.boundingSphere = M.m.geometry.boundingSphere.clone(); s.radius += 6; } return H; })(frxHouse);
  /* 12n drops everything above a storey that has lost 62 % of its walls; these stand on more small parts, so a storey goes at 80 %; knee height does not count (there it is the boiler, the tree and the fence that stand, not the walls).
     And with NHS.ruin of all its pieces gone the rest of the walls gives up too: rockets at one side alone would only hollow that side out */
  frxLevels = (f => function (H) { const had = H.lv, J = H.J; let L; if (H.gy && !had) { H.J = H.J0; try { L = f.call(this, H); L.h = L.h.map(y => y + H.gy); } finally { H.J = J; } } else L = f.apply(this, arguments); if (!H.nh || L.a.length < 2) return L; if (!had) { for (let k = 0; k < L.a.length; k++) L.a[k] *= k ? .53 : 0; L.a1 = L.a[1]; } L.a[1] = nhLost(H).big > H.nb * nhRuin(H) ? 1e9 : L.a1; return L; })(frxLevels);
  frxBreakHouse = (f => function (H) { if (H.nh && !H.broken) { nhUnfold(H); nhHulls(H); if (!H.nB) H.B.m.geometry.setDrawRange(0, Infinity); } return f.apply(this, arguments); })(frxBreakHouse);
  /* (the warm-up draw of the hidden big mesh: one triangle is enough to make its buffers ready, not 40,000 for up to 20 s) */
  frxPlace = (f => function () { const q = FRX.colQ, was = FRX.wReady, H = f.apply(this, arguments); if (H && H.nh) { H.nCol = 0; FRX.colQ = q.filter(c => c[0] !== H); FRX.wReady = was; if (H.warmF && !H.broken) H.B.m.geometry.setDrawRange(0, 3); } return H; })(frxPlace);
  frxFree = (f => function (H) { if (H.nh) nhUnfold(H); const k = NHS.placed.indexOf(H); if (k >= 0) NHS.placed.splice(k, 1); return f.apply(this, arguments); })(frxFree);
  frxReset = (f => function () { for (const H of NHS.placed) { nhUnfold(H); H.nOut = false; } const r = f.apply(this, arguments); for (const H of NHS.placed) { H.nB = H.nS = null; H.nBd = 0; H.nN = 0; H.B.m.geometry.setIndex(H.nh.ixB); H.B.m.geometry.setDrawRange(0, Infinity); H.S.m.geometry.setIndex(H.nh.ixS); } return r; })(frxReset);
  /* a loose chunk loses the lamplight on it: its scale is written as 10 + scale */
  frxPoses = (f => function () { for (const H of NHS.placed) nhIndex(H); f.apply(this, arguments); if (!NHS.placed.length) return;
    for (const B of FRX.bodies) { if (!B.H.nh) continue; const A = B.H.B.P.a; for (const i of B.ids) { const k = i * 8 + 3; if (A[k] > 0 && A[k] < 5) A[k] += 10; } }
    for (const D of FRX.debris) { if (!D.H.nh) continue; const A = D.H.S.P.a, k = D.i * 8 + 3; if (A[k] > 0 && A[k] < 5) A[k] += 10; } })(frxPoses);
  /* (a sweet house is made of small parts: the same blast reaches less far into it, or one rocket takes half) */
  frxBlast = (f => function (p, R = 2.3, power = 1) { if (!FRX.ready || !nhNear(p, R * 2)) return f.apply(this, arguments); const q = nhR(nhPull(p)); for (const H of frxHit(q, 1)) if (H.nh) H.nHit = (H.broken ? H.nHit || 0 : 0) + (R > 2.2 ? 1 : .2); nhJolt(q, R * 2, .16, null); nhFly(q, Math.min(2.4, R * .7)); return nhSeed(q, () => f.call(this, q, FRXNET.in ? R : frxR3((R < NHS.sky ? Math.min(R, NHS.hand / Math.max(.6, power * power)) : R) * NHS.bite), power)); })(frxBlast);
  frxImpact = (f => function (p, R, power = 1, dir = null) { if (!FRX.ready || !nhNear(p, R)) return f.apply(this, arguments); if (!NHS.fine) R = Math.max(R, .6); const q = nhR(p), n = nhSeed(q, () => f.call(this, q, R, power, dir)); if (n && !NHS.fine) { nhJolt(q, R, .05 + .05 * power, dir); nhFly(q, Math.min(1.6, R * power * .7), dir); } return n; })(frxImpact);
  /* a round that stops on a wall's box where the piece is already gone carries on to the next thing standing behind the hole; nothing there: the wall's last crumbs go */
  frxShot = (f => function (p, dir, dmg = 1) { if (!FRX.ready || !nhNear(p, .3)) return f.apply(this, arguments); let q = nhR(p), r = nhSeed(q, () => f.call(this, q, dir, dmg));
    if (!r && !FRXNET.in && !solidAt(p)) return r;
    for (let k = 1; !r && k <= 32; k++) { const t = nhR(p.clone().addScaledVector(dir, k * .04)); if (FRX.houses.some(H => H.nh && frxChunkAt(H, t, .04) >= 0)) { q = t; r = nhSeed(q, () => f.call(this, q, dir, dmg)); } }
    const hole = nhPunch(dmg); if (!r) { const n = frxImpact(q, Math.max(.4, hole), .8, dir); return n ? 'block_wood' : r; } nhJolt(q, .3, .03 + .08 * hole, dir); nhFly(q, hole * .7, dir);
    { const was = FRXNET.in; FRXNET.in = 1; NHS.fine = 1; try { frxImpact(q, hole, .9 + hole * .6, dir); /* a big round at chest height takes the wall under it too: a way in, not a window */ const gy = NHS.up.length ? nhGround(q) : 0; if (hole >= .65 && q.y > gy + .7 && q.y < gy + 2.2) { const w = nhUnder(q, dir); if (w) { frxImpact(w, hole + .1, 1, dir); w.y = gy + 1.95; frxImpact(w, hole + .1, 1, dir); } } if (hole >= .45) nhSill(q, dir, gy); } finally { FRXNET.in = was; NHS.fine = 0; } } return r; })(frxShot);
  /* A SWING (fists, sword, any blade weapon) opens the wall he stands at, once per swing, at chest height: two make a way through */
  melSweep = (f => function (m) { const r = f.apply(this, arguments); try { if (FRX.ready && NHS.placed.length && m && m.hitT && !m.hitT.has(NHS) && nhNear(player.pos, 2.6)) { const d = new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h)), q = new THREE.Vector3();
      for (let k = .3; k <= 2; k += .15) { q.copy(player.pos).addScaledVector(d, k); q.y += 1.05; if (!FRX.houses.some(H => H.nh && frxChunkAt(H, q, .12) >= 0)) continue; m.hitT.set(NHS, m.t); const R = m.fin || m.sm ? NHS.swingFin : NHS.swing; frxImpact(q, R, 1.5, d); if (q.y < 2 + (NHS.up.length ? nhGround(q) : 0)) { q.y += .85; frxImpact(q, R * .8, 1.5, d); } break; } } } catch (e) { if (!NHS.err) { NHS.err = String(e); console.warn('[houses] swing', e); } } return r; })(melSweep);
  frxStreet = (f => function () { if (!NHS.cut) { NHS.cut = 1; FRXSTREET.lots = FRXSTREET.lots.filter(L => L[4]); } return f.apply(this, arguments); })(frxStreet);
  frxFloor = (f => function (x, z, y) { const r = f.apply(this, arguments); for (const H of NHS.up) if (y > H.gy - 3 && Math.abs(x - H.x) < 15 && Math.abs(z - H.z) < 15) return Math.max(r, H.gy); return r; })(frxFloor);
  frxStat = (f => function (H, j) { f.apply(this, arguments); const s = H.bBox[j]; if (H.nh && s && H.J.parts[H.J.big[j].p].k === 'found' && s.max.y < (H.gy || 0) + .85) s.max.y = Math.min(s.max.y, (H.gy || 0) + NHS.sill); })(frxStat);
  /* loose rubble of a new house under NHS.wade high is no wall: a gap shot open stays open, he wades through the bits */
  frxRubStatic = (f => function (B, lo, hi) { if (B.H.nh && hi.y - lo.y < NHS.wade) return; return f.apply(this, arguments); })(frxRubStatic);
  /* a big house comes down a little slower than a cottage, and more of it may be on the move at once: a heap is left, not a puff */
  frxCrumble = (f => function (H, keep) { const n = FRX.crQ.length; NHS.quiet = H.nh && keep.length < H.nb * .3; let r; try { r = f.apply(this, arguments); } finally { NHS.quiet = false; }
    if (H.nh && keep.length > H.nb * .3) { NHFLY.left = NHFLY.max * 2.5; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; nhFly(new THREE.Vector3(H.x + Math.sin(a) * 3.6, (H.gy || 0) + .6 + (i % 3) * 1.3, H.z + Math.cos(a) * 3.6), 1.1, null, H); } }
    if (H.nh && FRX.crQ.length > n) { const own = new Set(keep), t0 = FRX.clk; for (const e of FRX.crQ) if (e.H === H && own.has(e.i)) e.t = t0 + (e.t - t0) * 2.2 + (H.J.parts[H.J.big[e.i].p].k === 'chimney' ? 1.1 : 0); /* the chimney stands a moment longer */ FRX.crQ.sort((a, b) => a.t - b.t); } return r; })(frxCrumble);
  frxOwnActive = (f => function () { const n = f.apply(this, arguments); return NHS.placed.length ? n / 1.5 : n; })(frxOwnActive);
  /* their lots are theirs: the town's generator builds nothing on them, on any phone (12n's own wrap comes in a timeout too: this one goes outside it) */
  /* fences, broken walls and rubble come block by block, some of them after the house: none inside it (blocks a player builds are not the generator's and stay allowed) */
  addCell = (f => function (i, j, k) { if (recording && NHS.placed.length && j < 24) { const x = (i + .5) * CELL, z = (k + .5) * CELL; for (const H of NHS.placed) if (x > H.x + H.J.lo[0] - .6 && x < H.x + H.J.hi[0] + .6 && z > H.z + H.J.lo[2] - .6 && z < H.z + H.J.hi[2] + .6) return; } return f.apply(this, arguments); })(addCell);
  setTimeout(() => { megaEmit = (f => function (Pl, skip) { try { if (Pl && Pl.H) { const sp = SLICE.spawn, span = Pl.box * MEGA.tile * CELL, x0 = Pl.I0 * CELL, z0 = Pl.K0 * CELL; for (const [, lx, dz] of NHS.lots) { const cx = sp[0] + lx, cz = sp[2] + dz; if (x0 < cx + 8.5 && x0 + span > cx - 8.5 && z0 < cz + 7 && z0 + span > cz - 7) { NHS.cleared = (NHS.cleared || 0) + 1; return { n: 0, top: { x: x0 + span / 2, z: z0 + span / 2, y: 0 }, tiles: 0, pal: 'frx' }; } } } } catch (e) { console.warn('[houses] lot', e); } return f.apply(this, arguments); })(megaEmit); }, 0);
  frxTick = (f => function (dt) { const r = f.apply(this, arguments); if (FRX.ready && !(typeof selecting !== 'undefined' && selecting)) nhTick(dt); return r; })(frxTick);
  frxAt = (f => function () { return NHS.ram ? false : f.apply(this, arguments); })(frxAt);
  /* the screen shakes for a whole house only */
  frxShk = (f => function () { if (!NHS.quiet) return f.apply(this, arguments); })(frxShk);
  /* THE SLEIGH ploughs through: whatever its hull is about to touch breaks first, and it pays with a little speed */
  jvMove = (f => function (dt) { const J = JETV; try { const sp = J.vel.length(); if (sp > 5 && NHS.placed.length && nhNear(J.pos, 4)) { const d = J.vel.clone().normalize(), a = sp * dt + .5; let n = 0; const G = J.glb ? SLGM.probes : SLGM.probes0;
      for (const [x, y, z] of G.hull) { const q = jvLocal(x, y, z, new THREE.Vector3()).addScaledVector(d, a); if (frxAt(q)) n += frxImpact(q, .7 + sp * .035, 1.5, d); }
      if (n) { J.vel.multiplyScalar(.93); if ((J.nhT || 0) < performance.now()) { J.nhT = performance.now() + 250; shk('big', .3); try { sfxSet('crash', .8, .85, 1.05, J.pos, true); } catch (e) {} } } } } catch (e) { if (!NHS.err) { NHS.err = String(e); console.warn('[houses] sleigh', e); } }
    /* while it ploughs, the walls round its hull do not throw it back (a wall whose pieces are half gone still has its whole box): lifted out of the way for this one move */
    const up = []; if (J.vel && J.vel.length() > 5) for (const H of NHS.placed) { if (Math.abs(J.pos.x - H.x) > 14 || Math.abs(J.pos.z - H.z) > 14) continue; const off = s => { if (s && s.max.y > .8 && s.min.x < J.pos.x + 4 && s.max.x > J.pos.x - 4 && s.min.z < J.pos.z + 4 && s.max.z > J.pos.z - 4 && s.min.y < J.pos.y + 4) { up.push(s); s.min.y += 4000; s.max.y += 4000; } };
      if (H.nF) H.nF.forEach(off); for (const L of H.pStatic) if (L) L.forEach(off); if (H.bBox) for (const k in H.bBox) off(H.bBox[k]); }
    NHS.ram = up.length > 0; try { return f.apply(this, arguments); } finally { NHS.ram = false; for (const s of up) { s.min.y -= 4000; s.max.y -= 4000; } } })(jvMove);
  setTimeout(() => { if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (m && m.e === 'nh') { try { nhNetIn(m); } catch (e) { console.warn('[houses] net', e); } return; } return f.apply(this, arguments); })(netEvent3); }, 0);
}
/* NO STUTTER: the breaking spread over frames. (1) at most NHQ.bits new loose pieces a frame, the rest are gone in the dust; (2) a piece that shattered leaves the physics world a little later (one that flies as a body: at once);
   (3) the physics world takes the standing walls in while nothing moves, batch by batch, not all of them in the frame of the first blast */
const NHQ = { on: true, bits: FRX.phone ? 60 : 130, n: 0, rb: FRX.phone ? 6 : 12, r: 0, hulls: 16, ms: 1.2, drop: [], W: null, add: 0 };
if (FRX.on) {
  frxSmall = (f => function (H, si) { if (NHQ.on && (++NHQ.n > NHQ.bits || (NHQ.n > NHQ.bits / 2 && NHQ.n % 2))) { frxSmallHide(H, si); return null; } return f.apply(this, arguments); })(frxSmall);
  /* (4) at most NHQ.rb new rigid bodies a frame (the rest fall with the light solver), a big falling part carries at most NHQ.hulls hulls */
  frxBodyMake = (f => function (H, ids, v, w, noRb) { if (!NHQ.on || noRb || !frxUseRapier() || (ids.length <= NHQ.hulls && NHQ.r < NHQ.rb)) { NHQ.r++; return f.apply(this, arguments); }
    const B = f.call(this, H, ids, v, w, true); if (ids.length < 2 && NHQ.r >= NHQ.rb) return B; NHQ.r++;
    const R = RPH.R, rb = B.rb = FRX.W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(B.p.x, B.p.y, B.p.z).setLinvel(v.x, v.y, v.z).setAngvel(B.w).setLinearDamping(.05).setAngularDamping(.35).setCanSleep(true)), n = Math.min(NHQ.hulls, ids.length);
    for (let q = 0; q < n; q++) { const k = Math.floor(q * ids.length / n), o = B.off[k]; FRX.W.createCollider(frxHullDesc(H, ids[k]).setTranslation(o[0], o[1], o[2]), rb); } return B; })(frxBodyMake);
  frxCapRoom = (f => function () { if (NHQ.on && NHQ.r >= NHQ.rb && FRX.bodies.length < FRX.cap * 3) return; return f.apply(this, arguments); })(frxCapRoom);
  /* (5) the wall hulls hang on NO body: on one fixed body with 6600 hulls, taking one hull away made Rapier go through all of them (18 ms, every frame of a collapse) */
  frxRapier = (f => function () { const had = FRX.W, r = f.apply(this, arguments); if (NHQ.on && FRX.W && FRX.W !== had) FRX.fixed = undefined; if (NHS.on && FRX.W && FRX.W !== had) nhNoHulls(); return r; })(frxRapier);
  frxColDrop = (f => function (H, i) { if (NHQ.on && H.col && H.col[i] && FRX.W && H.bSt[i] !== 2) { NHQ.drop.push([H, H.col[i], FRX.W]); H.col[i] = null; return; } return f.apply(this, arguments); })(frxColDrop);
  frxColPump = (f => function () { NHQ.n = NHQ.r = 0; if (FRX.W && FRX.W.numSolverIterations !== 2) FRX.W.numSolverIterations = 2; const had = FRX.colQ.length, idle = !FRX.bodies.some(B => !B.rest); if (idle && had && (NHQ.sk = ((NHQ.sk || 0) + 1) % 3)) return; const r = f.apply(this, arguments); if (!FRX.W) { NHQ.drop.length = 0; return r; }
    if (NHQ.drop.length) { const t0 = performance.now(); let k = 0; while (k < NHQ.drop.length && performance.now() - t0 < NHQ.ms) { const [, c, W] = NHQ.drop[k++]; if (W === FRX.W) try { W.removeCollider(c, false); } catch (e) {} } NHQ.drop.splice(0, k); }
    if (NHQ.on && had && !FRX.bodies.some(B => B.rb && !B.rest)) FRX.W.step(); return r; })(frxColPump); }

/* WHERE THE TIME GOES (tools/houses_game.mjs, ?nhprof): own milliseconds per frame of each step of the breaking; the worst frames are kept */
const NHP = { on: /[?&]nhprof/.test(location.search), st: [], now: {}, worst: [], sum: 0 };
if (NHP.on && NHS.on) { const w = (n, f) => function () { const t0 = performance.now(), me = { k: 0 }; NHP.st.push(me); try { return f.apply(this, arguments); } finally { NHP.st.pop(); const d = performance.now() - t0; NHP.now[n] = (NHP.now[n] || 0) + d - me.k; if (NHP.st.length) NHP.st[NHP.st.length - 1].k += d; else NHP.sum += d; } };
  frxShot = w('shot', frxShot); frxImpact = w('impact', frxImpact); frxBlast = w('blast', frxBlast); frxSupport = w('support', frxSupport); frxStep = w('step', frxStep); frxPoses = w('poses', frxPoses); frxColPump = w('colliders', frxColPump); frxCrumbleTick = w('crumble', frxCrumbleTick); frxBodyMake = w('body', frxBodyMake); frxStat = w('stat', frxStat); frxUnstat = w('unstat', frxUnstat); frxSmall = w('small', frxSmall); frxChunkPieces = w('pieces', frxChunkPieces); frxLevels = w('levels', frxLevels); frxFall = w('fall', frxFall); nhFill = w('index', nhFill); nhFly = w('fly', nhFly); spawnDebris = w('bits', spawnDebris); frxRest = w('rest', frxRest); frxRapier = w('rapier', frxRapier); nhPull = w('pull', nhPull); frxAt = w('at', frxAt); frxShatter = w('shatter', frxShatter); frxLeave = w('leave', frxLeave); frxSRange = w('range', frxSRange); frxDust = w('dust', frxDust); frxBodyBreak = w('break', frxBodyBreak); frxOwnSmall = w('ownsmall', frxOwnSmall); frxWake = w('wake', frxWake); frxHullDesc = w('hull', frxHullDesc); frxCapRoom = w('caproom', frxCapRoom); frxRapier = (f => function () { const r = f.apply(this, arguments), W = FRX.W; if (W && !W.nhp) { W.nhp = 1; W.step = w('RAPIERSTEP', W.step.bind(W)); } return r; })(frxRapier);
  frxTick = (f => function () { NHP.worst.push([NHP.sum, NHP.now]); NHP.worst.sort((a, b) => b[0] - a[0]); NHP.worst.length = Math.min(8, NHP.worst.length); NHP.sum = 0; NHP.now = {}; return f.apply(this, arguments); })(w('tick', frxTick)); }
/* OPTIONS > NEW HOUSES */
setTimeout(() => { const card = document.querySelector('#settings .card'), at = card && card.querySelector('[data-s="look"]'); if (!at) return; const r = document.createElement('div'); r.className = 'r'; r.innerHTML = '<span>NEW HOUSES</span><button>ON</button><button>OFF</button>'; at.parentNode.after(r);
  let on = NHS.on; const B = [...r.querySelectorAll('button')], show = () => { B[0].classList.toggle('on', on); B[1].classList.toggle('on', !on); r.firstChild.textContent = 'NEW HOUSES' + (on === NHS.on ? '' : ' (next start)'); }; show();
  B.forEach((b, i) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = i === 0; try { localStorage.setItem('santa.newhouses', on ? '1' : '0'); } catch (er) {} show(); })); }, 1200);
try { if (window.JAX) Object.assign(window.JAX, { frxReset: () => frxReset(), nhs: NHS, nhFly: NHFLY, nhp: NHP, nhq: NHQ, nhLost, nhFront, nhBuild, nhRaze, nhAgain, nhLamp, nhNetIn, nhMask, nhStatic: () => STATIC.length, nhV: (x, y, z) => new THREE.Vector3(x, y, z), nhBullet: (p, d, g) => bulletHit(p, d, g), nhGuns: () => GUNS, nhSleigh: () => JETV, nhMove: dt => jvMove(dt), nhBoard: () => jvBoard(player, false), nhEject: () => jvEject(player, false), nhBomb: () => jvBombDrop(), nhFire: (w, p, d) => w === 'rpg' ? fireRocket(p, d) : w === 'homing' ? explode(p.addScaledVector(d, 5), HOMING.R, HOMING.power, .4) : fireBullet(p, d, GUNS[w]), nhJug: (p, v) => throwGrenade(p, v), nhMelee: s => { if (s) MEL.style = s; return meleeGo(null); }, nhBlade: s => mwpGo(s), nhSlam: h => slamImpact(player.pos.clone(), h), nhSlide: d => { player.slideDir = d; slideTackle(player, .05); }, nhSmoke: () => NHS.placed.map(H => [nhKey(H), H.x, H.z]) }); } catch (e) {}
