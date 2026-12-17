// ================================================================ THE DEPLOYABLE BOOMBOX (docs/BOOMBOX.md; his concept: images/reference/boombox/boombox_ref.webp)
// "a highly complex audio system... in pieces, so a guy throws a little pad down and the pad unfolds into this boombox; change the music; hit a button
// and it folds up into a ball / cube and he grabs it again."
// Build 1 (this): the MODEL as a modular KIT. Every piece has its own pivot (a Bone): pad, core, woofer L/R, tweeter L/R, side tweeter, side block,
// right pod, screen, cassette, badge, faders, handle (+ arms + bar), antenna (3 telescoping stages), cables (L / R / front). All the geometry is in ONE
// rigid-skinned SkinnedMesh per material (each vertex rides one bone, weight 1), so the pieces move freely and it still draws in 3 calls:
//   body (worn pink armour / plum gunmetal / dark cones: vertex colours x a painted wear map), glow (pink + cyan rims, strips, icons: unlit), glass (the
//   screen + cassette window). Glow is SHAPED: lathed rims, strips, outlines. No glow balls, no halo sprites.
// Every panel is a chamfered extrusion with a bevel (no hard box edges).
// Sandbox ?sb=boombox: a dark stage up in the sky, the kit on a turntable. Perf MISC: BOOMBOX TURNTABLE, BOOMBOX VIEW (TURN / FRONT / FREE), BOOMBOX
// PIECES (EXPLODE: each piece pushed out along its own offset to show the kit), the sandbox link. Debug: JAX.bbx.
const BBX = { sb: /[?&]sb=boombox\b/.test(location.search), turn: true, view: 'TURN', explode: 0, built: false, kit: null, err: 0, S: .1,
  at: new THREE.Vector3(0, 80, 30), spin: 0, f: 1, fT: 1, fDur: 3.4, cycle: false, cycT: 0, live: true, demo: true, U: { uBeat: { value: 0 } }, A: { bass: 0, mid: 0, bands: new Float32Array(16), play: false, src: 'none' } };
// ---- shapes
function bbxCham(w, h, c) { const x = w / 2, y = h / 2, C = (Array.isArray(c) ? c : [c, c, c, c]).map(v => Math.max(0, Math.min(v, x * .95, y * .95))), P = [];
  /* corners: bottom-left, bottom-right, top-right, top-left; 0 = square */
  const pt = (a, b) => { const l = P[P.length - 1]; if (!l || Math.abs(l[0] - a) > 1e-5 || Math.abs(l[1] - b) > 1e-5) P.push([a, b]); };
  pt(-x + C[0], -y); pt(x - C[1], -y); pt(x, -y + C[1]); pt(x, y - C[2]); pt(x - C[2], y); pt(-x + C[3], y); pt(-x, y - C[3]); pt(-x, -y + C[0]);
  if (Math.abs(P[0][0] - P[P.length - 1][0]) < 1e-5 && Math.abs(P[0][1] - P[P.length - 1][1]) < 1e-5) P.pop();
  const s = new THREE.Shape(); s.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) s.lineTo(P[i][0], P[i][1]); s.closePath(); return s; }
function bbxExt(shape, d, b = .06, cs = 1) { if (!(b > 0)) { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: cs }); g.translate(0, 0, -d / 2); return g; } const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.002, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: cs });
  g.translate(0, 0, -Math.max(.002, d - 2 * b) / 2); return g; }
/* a bevelled chamfered slab, centred, w x h on the front (xy), d deep (z) */
function bbxSlab(w, h, d, c = .15, b = .06) { if (b < .045) return bbxExt(bbxCham(w, h, c), d, 0); return bbxExt(bbxCham(w - 2 * b, h - 2 * b, Array.isArray(c) ? c.map(v => Math.max(0, v - b * .4)) : Math.max(0, c - b * .4)), d, b); }
/* a chamfered plate with a round hole (the woofer frames) */
function bbxFrame(w, h, c, r, d, b = .07, n = 28) { const s = bbxCham(w - 2 * b, h - 2 * b, c); const p = new THREE.Path(); p.moveTo(r, 0); for (let i = 1; i < n; i++) { const a = -i / n * Math.PI * 2; p.lineTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); s.holes.push(p); return bbxExt(s, d, b, 1); }
/* a flat ring band lathed round z (r0 -> r1), with a raised lip: the glow rims */
function bbxRim(r0, r1, h, n = 40) { const g = new THREE.LatheGeometry([new THREE.Vector2(r1, 0), new THREE.Vector2(r1 - (r1 - r0) * .2, h), new THREE.Vector2(r0 + (r1 - r0) * .2, h), new THREE.Vector2(r0, 0)], n); g.rotateX(Math.PI / 2); return g; }
/* the same rim with a white-hot core line (vertex colours: outer edge col, top hot) */
function bbxHotRim(r0, r1, h, n, col, hot) { const g = bbxRim(r0, r1, h, n).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(col), B = new THREE.Color(hot);
  for (let i = 0; i < p.count; i++) { const k = p.getZ(i) > h * .5 ? B : A; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
/* the speaker cone: dust cap dome, the cone, the rolled surround (profile r, z), lathed round z; ring colours alternate (grooves) */
function bbxCone(R, deep, n = 32) { const P = [[0, .22], [.2, .19], [.34, .08], [.42, -.02], [.6, .02], [.78, .09], [.9, .18], [.97, .25], [1, .2]];
  const g = new THREE.LatheGeometry(P.map(([r, z]) => new THREE.Vector2(r * R, (z - .1) * deep)).reverse(), n); g.rotateX(Math.PI / 2); return g; }
function bbxRng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// ---- the painted wear map (grey, x the vertex colour): mottling, dark cracks + scratches, chipped light flecks
function bbxWear() { if (BBX.wear) return BBX.wear; const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), R = bbxRng(77);
  g.fillStyle = '#f4f2f4'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 2200; k++) { const v = 200 + R() * 55 | 0; g.fillStyle = `rgba(${v},${v - 6},${v},${.25 * R()})`; g.fillRect(R() * S, R() * S, 2 + R() * 14, 2 + R() * 8); }
  for (let k = 0; k < 40; k++) { const cx = R() * S, cy = R() * S, r = 20 + R() * 70, rg = g.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, 'rgba(120,70,100,.16)'); rg.addColorStop(1, 'rgba(120,70,100,0)'); g.fillStyle = rg; g.fillRect(cx - r, cy - r, r * 2, r * 2); }
  // cracks: jagged branching dark lines
  const crack = (x, y, a, len, w) => { g.strokeStyle = 'rgba(70,24,48,.85)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { a += (R() - .5) * 1.1; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y);
    if (R() < .12 && w > .8) { g.stroke(); crack(x, y, a + (R() - .5) * 2, len * .4 | 0, w * .6); g.beginPath(); g.moveTo(x, y); g.strokeStyle = 'rgba(70,24,48,.85)'; g.lineWidth = w; } } g.stroke(); };
  for (let k = 0; k < 22; k++) crack(R() * S, R() * S, R() * 6.3, 3 + R() * 7 | 0, .8 + R() * 1.1);
  // scratches: short straight light + dark pairs
  for (let k = 0; k < 120; k++) { const x = R() * S, y = R() * S, a = R() * 6.3, l = 6 + R() * 30; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    g.strokeStyle = 'rgba(80,30,60,.35)'; g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + 1 + Math.cos(a) * l, y + 1 + Math.sin(a) * l); g.stroke(); }
  // chips: light flecks with a dark under-edge
  for (let k = 0; k < 90; k++) { const x = R() * S, y = R() * S, r = 1.5 + R() * 5; g.fillStyle = 'rgba(60,20,40,.5)'; g.beginPath(); g.ellipse(x + 1, y + 1.5, r, r * .6, R() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,248,.85)'; g.beginPath(); g.ellipse(x, y, r, r * .6, R() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (BBX.wear = t); }
// ---- palette
const BBC = { pink: 0xe8689a, pinkL: 0xf4a9c4, pinkD: 0xc04a7c, plum: 0x3a2434, plumD: 0x24161f, black: 0x140d12, grey: 0x8c7f88, cone: 0x4a2b42, coneL: 0x5c3653, dome: 0x7a3c66, domeL: 0x96507e,
  G: 0xff2fc4, GH: 0xff8ae2, C: 0x36eeff, glass: 0x0c0614 };
// ---- THE KIT. bbxKit() -> { root (Group, the boombox's base centre on the floor), bones { name: Bone }, rest { name: [pos, quat] }, meshes, tris, draws }
// Model units: 1 = 10 cm (root.scale = BBX.S puts it in metres: ~1.1 m wide, 0.95 m to the antenna tip).
const BBX_PIECES = ['root', 'pad', 'core', 'wooferL', 'wooferR', 'tweeterL', 'tweeterR', 'sideTw', 'sideBlock', 'podR', 'screen', 'cassette', 'reelL', 'reelR', 'badge', 'faders',
  'handle', 'armL', 'armR', 'bar', 'ant0', 'ant1', 'ant2', 'cableL', 'cableR', 'cableF'];
/* each piece: parent, pivot (model units), the explode offset (the kit view) */
const BBX_RIG = { root: [null, [0, 0, 0]], pad: ['root', [0, .3, 0]], core: ['pad', [0, .6, 0], [0, 0, -1.2]],
  wooferL: ['core', [-2.65, 2.85, 1.0], [-1.4, 0, 2.2]], wooferR: ['core', [2.65, 2.85, 1.0], [1.4, 0, 2.2]],
  tweeterL: ['core', [-2.95, 5.15, .4], [-.6, 1.4, 1.2]], tweeterR: ['core', [2.75, 5.15, .4], [.6, 1.4, 1.2]],
  sideTw: ['core', [-4.4, 1.6, .6], [-1.8, -.2, 1.2]], sideBlock: ['core', [-4.6, 4.4, 0], [-1.6, 1.2, -.4]], podR: ['core', [4.4, 2, 0], [1.6, 0, .4]],
  screen: ['core', [0, 4.45, .6], [0, 1.6, 1.8]], cassette: ['core', [0, 2.75, 1.0], [0, 0, 2.6]], reelL: ['cassette', [-.38, 2.8, 1.42]], reelR: ['cassette', [.38, 2.8, 1.42]],
  badge: ['core', [-.15, 1.1, 1.0], [-.3, -.6, 2.2]], faders: ['core', [1.45, .95, 1.0], [.7, -.6, 2.2]],
  handle: ['core', [0, 6.1, -.35], [0, 2.2, -.8]], armL: ['handle', [-2.35, 6.1, -.35]], armR: ['handle', [2.0, 6.1, -.35]], bar: ['handle', [-.4, 8.15, -.35]],
  ant0: ['sideBlock', [-4.55, 6.9, -.5], [0, .8, 0]], ant1: ['ant0', [-4.55, 8.0, -.5]], ant2: ['ant1', [-4.55, 9.0, -.5]],
  cableL: ['core', [-4.2, 5.6, -.6], [-2.2, .4, -.6]], cableR: ['core', [4.3, 4.2, -.4], [2.2, .2, -.6]], cableF: ['pad', [.4, .5, 1.6], [0, -.3, 2.4]],
  /* (build 2: the living parts) the cones ride their own bones (they pump), the 16 EQ bars too (pivot at the foot: they scale) */
  coneL: ['wooferL', [-2.65, 2.85, 1.08]], coneR: ['wooferR', [2.65, 2.85, 1.08]], stwCone: ['sideTw', [-5.05, 1.65, 1.2]] };
for (let i = 0; i < 16; i++) { BBX_PIECES.push('eq' + i); BBX_RIG['eq' + i] = ['screen', [-.94 + i * .125, 4.55, 1.31]]; }
BBX_PIECES.push('coneL', 'coneR', 'stwCone');
/* (build 3: THE FOLD) the CUBE SHELL: five armoured lids hinged on the cube's bottom edges (the top lid on the back lid's top edge). Their rest pose is SHUT
   (the cube, 36 cm a side); unfolding flips them flat and sinks them under the pad. */
const BBX_C = 3.6;
Object.assign(BBX_RIG, { lidF: ['root', [0, 0, BBX_C / 2]], lidB: ['root', [0, 0, -BBX_C / 2]], lidL: ['root', [-BBX_C / 2, 0, 0]], lidR: ['root', [BBX_C / 2, 0, 0]], lidT: ['lidB', [0, BBX_C, -BBX_C / 2]] });
BBX_PIECES.push('lidF', 'lidB', 'lidL', 'lidR', 'lidT');
/* THE FOLD TIMELINE, f = 0 (the cube) .. 1 (the boombox). Each piece: [from, to] in f, and its FOLDED pose relative to rest (p: offset in its parent's
   units, r: euler, s: scale). Between from and to it eases from folded to rest. The order is the unfold: the lids flip open, the pad spreads, the chassis
   grows up out of it, the woofers slide out, the tweeters + side pods swing out, the screen rises, the deck slides out, the handle rises, the antenna
   telescopes, the cables uncoil. Folding runs it backwards. */
const BBX_FOLD = { pad: [.12, .34, { s: [.32, 1, 1.15] }], core: [.18, .42, { s: [.34, .5, .9] }],
  wooferL: [.3, .52, { p: [2.0, 0, -1.0], s: .3 }], wooferR: [.32, .54, { p: [-2.0, 0, -1.0], s: .3 }],
  tweeterL: [.44, .6, { r: [-1.57, 0, 0], s: .5 }], tweeterR: [.46, .62, { r: [-1.57, 0, 0], s: .5 }],
  sideTw: [.4, .56, { p: [1.5, 0, 0], r: [0, 1.6, 0], s: .5 }], sideBlock: [.38, .56, { p: [1.6, -1.5, 0], r: [0, 0, -.8], s: .5 }], podR: [.4, .56, { p: [-1.2, 0, 0], r: [0, -1.5, 0], s: .5 }],
  screen: [.52, .7, { p: [0, -1.6, -.6], s: .6 }], cassette: [.58, .72, { p: [0, 0, -1.2] }], badge: [.6, .74, { p: [0, 0, -.9] }], faders: [.62, .76, { p: [0, -.6, -.8] }],
  handle: [.68, .86, { p: [0, -.8, 0], r: [-1.5, 0, 0] }], ant0: [.76, .86, { r: [0, 0, 1.57] }], ant1: [.84, .92, { p: [0, -1.0, 0] }], ant2: [.88, .97, { p: [0, -1.0, 0] }],
  cableL: [.86, 1, { s: .05 }], cableR: [.86, 1, { s: .05 }], cableF: [.84, 1, { p: [0, 0, -1.4], s: .1 }] };
/* the lids run the other way: rest = shut; open = flipped flat (over [0, .14]), then sunk + shrunk under the pad (over [.16, .3]) */
const BBX_LID = { lidF: [1.5708, 0, 0], lidB: [-1.5708, 0, 0], lidL: [0, 0, 1.5708], lidR: [0, 0, -1.5708], lidT: [-1.5708, 0, 0] };
function bbxKit() { const t0 = performance.now(), wear = bbxLite() ? null : bbxWear(); BBX.lite = !wear;
  const L = { body: [], glow: [], glass: [] }, bi = {}; BBX_PIECES.forEach((n, i) => bi[n] = i);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
  /* add(piece, list, geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz): put it in model space, paint it, tag it with its bone */
  const add = (pc, li, geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { let g = geo.index ? geo.toNonIndexed() : geo;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m); const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.attributes.color) { const c = new THREE.Color(col), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), b = bi[pc]; for (let i = 0; i < n; i++) { si[i * 4] = b; sw[i * 4] = 1; }
    BBX.per = BBX.per || {}; BBX.per[pc] = (BBX.per[pc] || 0) + n / 3; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k); L[li].push(g); return g; };
  /* ring colours on a lathe (alternating light / dark rings: cone grooves) */
  const rings = (geo, a, b, every = 1) => { const g = geo.toNonIndexed(), p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), A = new THREE.Color(a), B = new THREE.Color(b);
    for (let i = 0; i < n; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), k = Math.floor(r * 10 / every) % 2 ? A : B; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const cyl = (r, h, n = 12) => new THREE.CylinderGeometry(r, r, h, n, 1);
  const bar = (w, h, d = .08) => bbxExt(bbxCham(w, h, Math.min(w, h) * .3), d, 0);
  const P = BBC;
  // ---------- PAD (the base plinth = the pad he throws down): a chamfered slab, a dark foot, pink light strips in its front face
  add('pad', 'body', bbxSlab(10.6, .55, 3.0, [.25, .25, .1, .1], .08), P.plum, -.45, .3, -.05);
  add('pad', 'body', bbxSlab(10.2, .25, 2.8, .1, .05), P.black, -.45, .1, -.05);
  for (const [x, w] of [[-4.6, 1.2], [-3.0, .25], [3.55, .25], [4.4, .9], [-.15, 1.1]]) add('pad', 'glow', bar(w, .12), P.G, x, .32, 1.47);
  // ---------- CORE: the chassis box, the upper tier, the centre column + its trim, the transport keys, the knob, the slot grille
  add('core', 'body', bbxSlab(8.9, 4.3, 2.4, .35, .1), P.plum, 0, 2.85, -.15);                      // main box
  add('core', 'body', bbxSlab(7.4, 1.7, 2.0, [.1, .1, .5, .5], .1), P.pinkD, -.3, 5.45, -.4);       // upper tier
  add('core', 'body', bbxSlab(2.5, 3.9, .5, [.2, .2, .3, .3], .07), P.pinkL, 0, 2.45, 1.05);       // centre column armour
  add('core', 'body', bbxSlab(2.2, 1.05, .25, .12, .04), P.plumD, 0, 4.1, 1.33);                     // transport strip
  for (const x of [-.72, 0, .72]) add('core', 'body', bbxSlab(.62, .78, .2, .08, .04), P.black, x, 4.1, 1.45);
  { const tri = (x, d, s = .14) => { const sh = new THREE.Shape(); sh.moveTo(-s * .8 * d, -s); sh.lineTo(s * .8 * d, 0); sh.lineTo(-s * .8 * d, s); sh.closePath(); return new THREE.ShapeGeometry(sh).translate(x, 0, 0); };
    add('core', 'glow', tri(0, 1, .18), P.G, 0, 4.1, 1.56); add('core', 'glow', tri(-.06, -1), P.G, -.72, 4.1, 1.56); add('core', 'glow', tri(.1, -1), P.G, -.72, 4.1, 1.56);
    add('core', 'glow', tri(-.1, 1), P.G, .72, 4.1, 1.56); add('core', 'glow', tri(.06, 1), P.G, .72, 4.1, 1.56); }
  add('core', 'glow', bar(1.3, .13), P.C, 0, 3.47, 1.34); add('core', 'glow', bar(.4, .13), P.G, -.95, 3.47, 1.34); add('core', 'glow', bar(.4, .13), P.G, .95, 3.47, 1.34);
  add('core', 'body', cyl(.32, .3, 10), P.plumD, -1.55, 4.85, 1.0, Math.PI / 2); add('core', 'body', cyl(.18, .2, 10), P.grey, -1.55, 4.85, 1.2, Math.PI / 2);    // the knob
  add('core', 'body', cyl(.24, .2, 8), P.black, -1.2, 3.75, 1.36, Math.PI / 2); add('core', 'body', cyl(.24, .2, 8), P.black, 1.2, 3.75, 1.36, Math.PI / 2); // small ports
  add('core', 'glow', bbxRim(.2, .26, .04, 12), P.G, -1.2, 3.75, 1.44); add('core', 'glow', bbxRim(.2, .26, .04, 12), P.G, 1.2, 3.75, 1.44);
  add('core', 'body', bbxSlab(.55, 1.2, .4, .08, .04), P.plumD, 1.62, 4.95, 1.0); for (let k = 0; k < 3; k++) add('core', 'body', bbxSlab(.12, .95, .12, .03, .02), P.grey, 1.48 + k * .14, 4.95, 1.22); // slot grille
  add('core', 'glow', bar(.12, .7), P.C, 1.95, 4.95, 1.0);
  // back armour: two worn plates, a dark vent with pink slats, a cyan service light
  for (const x of [-2.4, 2.4]) add('core', 'body', bbxSlab(3.9, 3.5, .4, [.5, .5, .3, .3], .07), P.pink, x, 2.75, -1.35);
  add('core', 'body', bbxSlab(1.0, 3.0, .3, .15, .05), P.black, 0, 2.6, -1.3);
  for (let k = 0; k < 5; k++) add('core', 'glow', bar(.7, .1), P.G, 0, 1.6 + k * .45, -1.47);
  add('core', 'glow', bar(1.2, .12), P.C, -2.4, 4.25, -1.58); add('core', 'glow', bar(.6, .12), P.G, 2.6, 1.3, -1.58);
  // ---------- WOOFERS: an octagonal armour frame, a dark inner surround, the glow rim, the cone (+ its dust cap), two white tabs on the rim
  for (const [pc, x, s] of [['wooferL', -2.65, -1], ['wooferR', 2.65, 1]]) { const y = 2.85;
    add(pc, 'body', bbxFrame(3.7, 3.8, [.95, .95, .8, .8], 1.62, .6, .08, 20), P.pink, x, y, 1.15);
    add(pc, 'body', new THREE.RingGeometry(1.34, 1.66, 20, 1), P.plumD, x, y, 1.2);
    add(pc, 'glow', bbxHotRim(1.34, 1.52, .1, 30, P.G, P.GH), 0, x, y, 1.26);
    const cn = s < 0 ? 'coneL' : 'coneR'; add(cn, 'body', rings(bbxCone(1.38, .9, 16), P.cone, P.coneL, 1), 0, x, y, 1.08);
    add(cn, 'body', rings(new THREE.SphereGeometry(.42, 12, 4, 0, Math.PI * 2, 0, Math.PI * .4).rotateX(Math.PI / 2), P.dome, P.domeL, 2), 0, x, y, .96);
    for (const a of [Math.PI * .5 - s * .5 + (s > 0 ? Math.PI : 0), Math.PI * 1.08]) add(pc, 'glow', bar(.16, .3, .06), P.GH, x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.7, 1.47, 0, 0, a);
    add(pc, 'glow', bar(.5, .1), P.G, x + s * .9, y - 1.62, 1.46); }
  // ---------- TOP TWEETERS: square pods, a dark baffle, a domed tweeter, a glow ring
  for (const [pc, x] of [['tweeterL', -2.95], ['tweeterR', 2.75]]) { const y = 5.6;
    add(pc, 'body', bbxSlab(1.75, 1.75, 1.0, .3, .08), P.pink, x, y, .55);
    add(pc, 'body', bbxFrame(1.45, 1.45, .2, .6, .3, .03, 12), P.plumD, x, y, 1.02);
    add(pc, 'body', rings(bbxCone(.56, .4, 12), P.dome, P.cone, 1), 0, x, y, 1.1);
    add(pc, 'glow', bbxHotRim(.47, .58, .06, 20, P.G, P.GH), 0, x, y, 1.16); }
  // ---------- SIDE TWEETER (front-left, low)
  add('sideTw', 'body', bbxSlab(1.7, 2.1, 1.6, [.3, .1, .1, .45], .08), P.pink, -5.05, 1.65, .4);
  add('sideTw', 'body', bbxFrame(1.4, 1.5, .3, .62, .3, .03, 12), P.plumD, -5.05, 1.65, 1.15);
  add('stwCone', 'body', rings(bbxCone(.6, .5, 12), P.dome, P.cone, 1), 0, -5.05, 1.65, 1.2);
  add('sideTw', 'glow', bbxHotRim(.5, .62, .06, 20, P.G, P.GH), 0, -5.05, 1.65, 1.28);
  // ---------- SIDE BLOCK (upper-left): an armour block, pink vent slats, a cyan pill light + a button, the diamond, a cyan strip
  add('sideBlock', 'body', bbxSlab(1.7, 2.0, 2.2, [.1, .1, .1, .4], .08), P.pinkL, -5.05, 3.65, .05);
  add('sideBlock', 'body', bbxSlab(2.0, 2.3, 2.3, [.1, .1, .3, .5], .08), P.pink, -4.6, 5.75, -.35);
  for (let k = 0; k < 3; k++) add('sideBlock', 'glow', bar(.9, .12), P.G, -5.05, 4.2 - k * .24, 1.18);
  add('sideBlock', 'body', cyl(.22, .2, 12), P.plumD, -5.4, 3.25, 1.15, Math.PI / 2); add('sideBlock', 'glow', bbxRim(.14, .2, .03, 10), P.G, -5.4, 3.25, 1.26);
  add('sideBlock', 'glow', bar(.14, .5), P.C, -4.85, 3.25, 1.17);
  { const sh = new THREE.Shape(); sh.moveTo(0, .28); sh.lineTo(.2, 0); sh.lineTo(0, -.28); sh.lineTo(-.2, 0); sh.closePath(); const ho = new THREE.Path(); ho.moveTo(0, .16); ho.lineTo(-.1, 0); ho.lineTo(0, -.16); ho.lineTo(.1, 0); ho.closePath(); sh.holes.push(ho);
    add('sideBlock', 'glow', new THREE.ShapeGeometry(sh), P.GH, -4.65, 6.1, .83); }
  add('sideBlock', 'glow', bar(1.1, .16), P.C, -4.65, 5.05, .83);
  // ---------- RIGHT POD (the right flank): a dark block, pink vertical slats
  add('podR', 'body', bbxSlab(1.0, 2.6, 2.2, [.3, .1, .1, .3], .08), P.plum, 4.65, 2.1, -.1);
  add('podR', 'body', bbxSlab(.9, 1.6, .3, .12, .04), P.pink, 4.72, 2.1, 1.0);
  for (let k = 0; k < 3; k++) add('podR', 'glow', bar(.11, 1.0), P.G, 4.5 + k * .22, 2.1, 1.17);
  add('podR', 'glow', bar(.5, .12), P.G, 4.7, .9, 1.0);
  // ---------- SCREEN: a framed panel, the glass, the equalizer bars, grid lines, a pink strip along the top
  add('screen', 'body', bbxSlab(2.9, 2.0, .7, [.12, .12, .35, .35], .07), P.pinkL, 0, 5.15, .85);
  add('screen', 'body', bbxSlab(2.45, 1.5, .2, .08, .03), P.black, 0, 5.12, 1.18);
  add('screen', 'glass', new THREE.PlaneGeometry(2.2, 1.28), P.glass, 0, 5.12, 1.29);
  add('screen', 'glow', bar(2.2, .1), P.G, 0, 6.0, 1.08);
  { const H = [.18, .3, .25, .45, .38, .62, .5, .82, .58, .95, .7, .5, .64, .4, .3, .22];
    H.forEach((h, i) => { const x = -.94 + i * .125, hh = .95; add('eq' + i, 'glow', new THREE.PlaneGeometry(.075, hh), i % 5 === 3 ? P.C : P.G, x, 4.55 + hh / 2, 1.31); }); BBX.eqRest = H;
    for (let k = 0; k < 4; k++) add('screen', 'glow', new THREE.PlaneGeometry(2.1, .012), 0x1a4a66, 0, 4.6 + k * .3, 1.3);
    add('screen', 'glow', new THREE.PlaneGeometry(.35, .2), 0x245a78, .8, 5.55, 1.305); }
  // ---------- CASSETTE DECK: a light frame, the dark window, the cassette's glowing outline + label, the two reels (own bones: they spin)
  add('cassette', 'body', bbxSlab(2.25, 1.55, .5, .15, .06), P.pinkL, 0, 2.75, 1.1);
  add('cassette', 'body', bbxSlab(1.85, 1.0, .2, .08, .03), P.black, 0, 2.7, 1.28);
  add('cassette', 'glass', new THREE.PlaneGeometry(1.7, .85), P.glass, 0, 2.7, 1.4);
  { const sh = bbxCham(1.4, .62, .08), ho = new THREE.Path(); ho.moveTo(-.64, -.25); ho.lineTo(.64, -.25); ho.lineTo(.64, .25); ho.lineTo(-.64, .25); ho.closePath(); sh.holes.push(ho);
    add('cassette', 'glow', new THREE.ShapeGeometry(sh), P.G, 0, 2.72, 1.41); add('cassette', 'glow', new THREE.PlaneGeometry(.5, .14), P.GH, 0, 2.62, 1.415); }
  for (const [pc, x] of [['reelL', -.38], ['reelR', .38]]) { add(pc, 'glow', bbxRim(.1, .16, .02, 16), P.GH, x, 2.8, 1.41);
    for (let k = 0; k < 3; k++) add(pc, 'glow', new THREE.PlaneGeometry(.03, .14), P.G, x + Math.cos(k * 2.09) * .06, 2.8 + Math.sin(k * 2.09) * .06, 1.415, 0, 0, k * 2.09 + Math.PI / 2); }
  for (let k = 0; k < 4; k++) add('cassette', 'body', bbxSlab(.26, .12, .12, .03, .02), k ? P.plumD : P.grey, -.6 + k * .38, 3.4, 1.28);
  // ---------- BADGE: a dark plate, the triangle logo (outline + inner), cyan side bars, pink strips under it
  add('badge', 'body', bbxSlab(1.4, 1.1, .4, .12, .05), P.pinkD, -.15, 1.25, 1.2);
  add('badge', 'body', bbxSlab(1.05, .8, .15, .06, .03), P.black, -.15, 1.3, 1.4);
  { const tri = (s, w) => { const sh = new THREE.Shape(); sh.moveTo(-s, s * .6); sh.lineTo(s, s * .6); sh.lineTo(0, -s * .9); sh.closePath(); const ho = new THREE.Path(); const t = s - w; ho.moveTo(-t, t * .6 + w * .1); ho.lineTo(0, -t * .9 + w * .2); ho.lineTo(t, t * .6 + w * .1); ho.closePath(); sh.holes.push(ho); return new THREE.ShapeGeometry(sh); };
    add('badge', 'glow', tri(.26, .06), P.GH, -.15, 1.32, 1.48); add('badge', 'glow', tri(.1, .035), P.G, -.15, 1.32, 1.48); }
  add('badge', 'glow', bar(.08, .55), P.C, -.82, 1.3, 1.36); add('badge', 'glow', bar(.08, .55), P.C, .52, 1.3, 1.36);
  add('badge', 'glow', bar(1.1, .09), P.G, -.15, .78, 1.42); add('badge', 'glow', bar(1.1, .09), P.G, -.15, .6, 1.38);
  // ---------- FADERS: a dark block, four slots, four caps (at different heights)
  add('faders', 'body', bbxSlab(.95, 1.15, .5, .1, .05), P.plum, 1.45, 1.15, 1.1);
  [.2, -.12, .1, -.2].forEach((o, k) => { const x = 1.15 + k * .2; add('faders', 'body', bbxSlab(.06, .85, .1, .02, .01), P.black, x, 1.15, 1.36); add('faders', 'body', bbxSlab(.15, .12, .14, .03, .02), P.grey, x, 1.15 + o, 1.42); });
  add('faders', 'glow', bar(.75, .08), P.G, 1.45, .5, 1.3);
  // ---------- HANDLE: two angled arms (armour knuckles + a cyan light at each joint) and the bar with its pink light tube
  for (const [pc, x, s] of [['armL', -2.35, -1], ['armR', 2.0, 1]]) {
    add(pc, 'body', bbxSlab(.9, .9, 1.1, .25, .07), P.pinkL, x, 6.4, -.35);                                       // base knuckle
    add(pc, 'body', bbxSlab(.62, 1.6, .8, [.1, .1, .2, .2], .06), P.pink, x - s * .15, 7.25, -.35, 0, 0, s * .32);   // the riser, leaning in
    add(pc, 'body', bbxSlab(1.0, .95, 1.0, [.15, .15, .4, .15].map((v, i) => s < 0 ? [.15, .15, .15, .4][i] : v), .07), P.pinkL, x - s * .55, 8.15, -.35); // the top knuckle
    add(pc, 'glow', bar(.1, .35), P.C, x - s * .05, 6.95, .1, 0, 0, s * .32); }
  add('bar', 'body', bbxSlab(3.1, .62, .85, .15, .06), P.plumD, -.17, 8.15, -.35);
  add('bar', 'glow', bar(2.7, .2, .1), P.G, -.17, 8.15, .12); add('bar', 'glow', bar(2.5, .06, .05), P.GH, -.17, 8.15, .18);
  // ---------- ANTENNA: a socket, three telescoping stages, a tip knob
  add('ant0', 'body', cyl(.2, .5, 10), P.plumD, -4.55, 7.05, -.5); add('ant0', 'body', cyl(.09, 1.3, 8), P.black, -4.55, 7.8, -.5);
  add('ant1', 'body', cyl(.065, 1.2, 8), P.plum, -4.55, 8.7, -.5); add('ant2', 'body', cyl(.045, 1.2, 8), P.black, -4.55, 9.6, -.5); add('ant2', 'body', cyl(.1, .22, 8), P.plumD, -4.55, 10.2, -.5);
  // ---------- CABLES: ribbed hoses (ribs = alternating ring colours), coiling off the left top, the right flank, and out across the floor in front
  const hose = (pc, pts, r, col) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg = Math.max(14, cv.getLength() * 4.5 | 0), g = new THREE.TubeGeometry(cv, seg, r, 4, false).toNonIndexed();
    const n = g.attributes.position.count, c = new Float32Array(n * 3), uv = g.attributes.uv, A = new THREE.Color(col), B = new THREE.Color(col).multiplyScalar(.45); for (let i = 0; i < n; i++) { const k = Math.floor(uv.getX(i) * seg * 1.5 + .5) % 2 ? A : B; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); add(pc, 'body', g, 0); };
  hose('cableL', [[-3.9, 6.0, -.6], [-5.4, 6.4, -.5], [-6.2, 5.2, -.2], [-6.1, 3.6, .2], [-5.9, 2.6, .5], [-5.6, 2.4, .7]], .17, P.pinkD);
  hose('cableR', [[4.2, 4.4, -.6], [5.3, 4.2, -.3], [5.6, 3.0, .1], [5.4, 1.6, .4], [5.0, 1.1, .6]], .16, P.pinkD);
  hose('cableF', [[.2, .55, 1.3], [.5, .3, 2.2], [1.6, .2, 2.6], [3.0, .18, 2.3], [3.6, .18, 1.9]], .15, P.pinkD);
  // ---------- THE CUBE SHELL (the folded state): five lids, worn pink armour with dark seams, cyan corner lights, a pink edge line, the logo on top
  { const C = BBX_C, h = C / 2, T = .24;
    add('lidF', 'body', bbxSlab(C, C, T, [.1, .1, .5, .5], .07), P.pink, 0, h, h - T / 2); add('lidB', 'body', bbxSlab(C, C, T, [.1, .1, .5, .5], .07), P.pinkD, 0, h, -h + T / 2);
    add('lidL', 'body', bbxSlab(T, C - .02, C - 2 * T, .05, .05), P.pinkL, -h + T / 2, h, 0); add('lidR', 'body', bbxSlab(T, C - .02, C - 2 * T, .05, .05), P.pinkL, h - T / 2, h, 0);
    add('lidT', 'body', bbxSlab(C - .1, T, C - .1, .3, .07), P.pink, 0, C - T / 2, 0);
    add('lidF', 'body', bbxSlab(2.2, 2.2, .1, .4, .03), P.plumD, 0, h, h + .02);
    { const tri = (s, w) => { const sh = new THREE.Shape(); sh.moveTo(-s, s * .6); sh.lineTo(s, s * .6); sh.lineTo(0, -s * .9); sh.closePath(); const ho = new THREE.Path(), t = s - w; ho.moveTo(-t, t * .6 + w * .1); ho.lineTo(0, -t * .9 + w * .2); ho.lineTo(t, t * .6 + w * .1); ho.closePath(); sh.holes.push(ho); return new THREE.ShapeGeometry(sh); };
      add('lidF', 'glow', tri(.6, .1), P.GH, 0, h + .1, h + .08); add('lidT', 'glow', tri(.7, .1), P.G, 0, C + .01, 0, -Math.PI / 2); }
    add('lidF', 'glow', bar(2.9, .1), P.G, 0, .35, h + .01); add('lidB', 'glow', bar(2.9, .1), P.G, 0, .35, -h - .01);
    add('lidL', 'glow', bar(.1, 2.6), P.C, -h - .01, h, 0, 0, Math.PI / 2); add('lidR', 'glow', bar(.1, 2.6), P.C, h + .01, h, 0, 0, Math.PI / 2);
    for (const [x, z] of [[-1, 1], [1, 1]]) add('lidF', 'glow', bar(.3, .1), P.C, x * 1.3, C - .35, h + .01); }
  // ---------- merge by material, rig it
  const root = new THREE.Group(); root.name = 'boombox'; root.scale.setScalar(BBX.S);
  const bones = {}, list = BBX_PIECES.map(n => { const b = new THREE.Bone(); b.name = 'bbx_' + n; bones[n] = b; return b; });
  for (const n of BBX_PIECES) { const [par, pv] = BBX_RIG[n], b = bones[n], pp = par ? BBX_RIG[par][1] : [0, 0, 0]; b.position.set(pv[0] - pp[0], pv[1] - pp[1], pv[2] - pp[2]); if (par) bones[par].add(b); }
  const holder = new THREE.Group(); holder.add(bones.root); holder.updateMatrixWorld(true); const skel = new THREE.Skeleton(list);
  const mats = bbxMats(wear), meshes = {}; let tris = 0;
  /* (1276, the iOS memory edge) the glass rides the BODY material now (it was its own program + draw + buffer); no shadow on the box (a skinned depth program) */
  L.body.push(...L.glass); L.glass = [];
  for (const k of ['body', 'glow', 'glass']) { if (!L[k].length) continue; const g = mergeGeometries(L[k], false); L[k].forEach(x => x.dispose()); g.computeBoundingSphere();
    const m = new THREE.SkinnedMesh(g, mats[k]); m.name = 'bbx_' + k; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; holder.add(m); m.bind(skel, new THREE.Matrix4()); meshes[k] = m; tris += g.attributes.position.count / 3; }
  root.add(holder); const rest = {}; for (const n of BBX_PIECES) rest[n] = [bones[n].position.clone(), bones[n].quaternion.clone()];
  const K = { root, holder, bones, rest, meshes, mats, skel, tris: Math.round(tris), draws: Object.keys(meshes).length, ms: Math.round(performance.now() - t0) };
  return K; }
function bbxMats(wear) { if (BBX.mats) return BBX.mats;
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, map: wear || null, roughness: .62, metalness: .15 });
  // the wear map in box-projected model space (every face gets its scratches, at ~2 repeats per metre), not the extrusions' own uvs
  body.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vec3 bbxP = position * .2; vec3 bbxN = abs(normal);\n#ifdef USE_MAP\n vMapUv = bbxN.x > bbxN.y && bbxN.x > bbxN.z ? bbxP.zy : bbxN.y > bbxN.z ? bbxP.xz : bbxP.xy;\n#endif'); };
  body.customProgramCacheKey = () => 'bbxbody';
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  glow.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.9 * (.82 + .4 * uBeat);').replace('void main() {', 'uniform float uBeat;\nvoid main() {'); sh.uniforms.uBeat = BBX.U.uBeat; }; glow.customProgramCacheKey = () => 'bbxglow';
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .6, transparent: false });
  return (BBX.mats = { body, glow, glass }); }
/* pose: explode k (0..1) pushes each piece out along its kit offset */
const _bbxE = new THREE.Euler(), _bbxQ = new THREE.Quaternion(), _bbxS = new THREE.Vector3(), bbxEase = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
/* the fold pose: f 0 = the cube .. 1 = the boombox (then the explode offsets on top) */
function bbxFoldPose(K, f, ex = 0) { const B = K.bones, R = K.rest;
  for (const n of BBX_PIECES) { const b = B[n], r = R[n]; b.position.copy(r[0]); b.quaternion.copy(r[1]); b.scale.set(1, 1, 1);
    const F = BBX_FOLD[n]; if (F) { const u = 1 - bbxEase((f - F[0]) / (F[1] - F[0])), o = F[2]; if (u > 0) {
      if (o.p) b.position.add(_bbxV.set(o.p[0], o.p[1], o.p[2]).multiplyScalar(u)); if (o.r) b.quaternion.multiply(_bbxQ.setFromEuler(_bbxE.set(o.r[0] * u, o.r[1] * u, o.r[2] * u)));
      if (o.s !== undefined) { const S = Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]; b.scale.set(1 + (S[0] - 1) * u, 1 + (S[1] - 1) * u, 1 + (S[2] - 1) * u); } } }
    const L = BBX_LID[n]; if (L) { const k1 = bbxEase(f / .14), k2 = bbxEase((f - .16) / .14); b.quaternion.multiply(_bbxQ.setFromEuler(_bbxE.set(L[0] * k1, L[1] * k1, L[2] * k1)));
      if (n !== 'lidT') { b.position.y -= k2 * .25; b.scale.setScalar(Math.max(.001, 1 - k2)); } }
    const o = BBX_RIG[n][2]; if (o && ex) b.position.add(_bbxV.set(o[0], o[1], o[2]).multiplyScalar(ex)); } }
function bbxPose(K, ex = 0) { return bbxFoldPose(K, BBX.f === undefined ? 1 : BBX.f, ex); }
function bbxPoseOld(K, ex = 0) { for (const n of BBX_PIECES) { const b = K.bones[n], r = K.rest[n], o = BBX_RIG[n][2]; b.position.copy(r[0]); b.quaternion.copy(r[1]); if (o && ex) b.position.add(_bbxV.set(o[0], o[1], o[2]).multiplyScalar(ex)); } }
const _bbxV = new THREE.Vector3();
// ---- THE LIVING PARTS (build 2). bbxHear(dt) reads the music: the 10d analyser (MUSS / musAn) while a song plays, else (BBX.demo) a made-up
// 120 bpm groove so the sandbox is never dead; else silence. bbxLive(kit, dt) then: the woofer + side cones PUMP on the bass (push out along z, a touch
// of scale), the 16 EQ bars on the screen follow 16 log-spaced bands, the cassette reels turn while it plays, every glow line PULSES on the beat (one uniform).
function bbxHear(dt) { const A = BBX.A, an = typeof musAn === 'function' && typeof musPlaying === 'function' && musPlaying() ? musAn() : null; let bass = 0, tgt = A._t || (A._t = new Float32Array(16));
  if (an && MUSS.fd) { an.getByteFrequencyData(MUSS.fd); const f = MUSS.fd, n = f.length; A.src = 'music'; A.play = true;
    for (let i = 0; i < 16; i++) { const a = Math.floor(Math.pow(n * .7, i / 16)), b = Math.max(a + 1, Math.floor(Math.pow(n * .7, (i + 1) / 16))); let m = 0; for (let k = a; k < b; k++) m = Math.max(m, f[k]); tgt[i] = m / 255; }
    bass = Math.max(tgt[0], tgt[1], tgt[2]) ; bass = Math.max(0, (bass - .45) / .55); }
  else if (BBX.demo) { const t = performance.now() / 1000, ph = (t * 2) % 1, kick = Math.exp(-ph * 9), sn = Math.exp(-((t * 2 + .5) % 1) * 12) * ((Math.floor(t * 2) % 2) ? 1 : .2); A.src = 'demo'; A.play = true; bass = kick;
    for (let i = 0; i < 16; i++) tgt[i] = Math.min(1, (i < 4 ? kick * (1 - i * .12) : i < 11 ? .25 + .3 * sn + .2 * Math.sin(t * 3 + i) ** 2 : .15 + .45 * sn * Math.random()) * (.85 + .15 * Math.sin(t * 1.3 + i * .7))); }
  else { A.src = 'none'; A.play = false; tgt.fill(0); }
  for (let i = 0; i < 16; i++) { const v = tgt[i], c = A.bands[i]; A.bands[i] = v > c ? c + (v - c) * Math.min(1, dt * 30) : c + (v - c) * Math.min(1, dt * 6); }
  A.bass = bass > A.bass ? bass : A.bass + (bass - A.bass) * Math.min(1, dt * 10); }
function bbxLive(K, dt) { const A = BBX.A, B = K.bones, R = K.rest, on = BBX.live;
  const pump = on ? A.bass : 0;
  for (const [n, d, s] of [['coneL', .28, .06], ['coneR', .28, .06], ['stwCone', .14, .05]]) { B[n].position.copy(R[n][0]); B[n].position.z += pump * d; B[n].scale.setScalar(1 + pump * s); }
  for (let i = 0; i < 16; i++) B['eq' + i].scale.y = on ? Math.max(.06, A.bands[i]) : (BBX.eqRest ? BBX.eqRest[i] : .5);
  if (on && A.play) { B.reelL.rotation.z -= dt * 3.2; B.reelR.rotation.z -= dt * 3.2; }
  BBX.U.uBeat.value = on ? A.bass : .3; }
// ================================================================ GAME HOOKS (the sandbox, the perf panel). Everything above is the pure kit.
function bbxSandbox() { if (BBX.built) return; BBX.built = true; const c = BBX.at, g = new THREE.Group(); g.position.copy(c); scene.add(g); BBX.g = g;
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d1820, roughness: .55, metalness: .4 }), pinkL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2bd6).multiplyScalar(1.6), toneMapped: false });
  const room = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 7, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x141118, roughness: .9, metalness: .1, side: THREE.BackSide })); room.position.y = 3.5; g.add(room);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshStandardMaterial({ color: 0x1a171e, roughness: .45, metalness: .5 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .01; fl.receiveShadow = true; g.add(fl);
  const tt = new THREE.Mesh(new THREE.CylinderGeometry(.82, .88, .12, 40), dark); tt.position.y = .06; tt.receiveShadow = true; g.add(tt); BBX.tt = tt;
  const tl = new THREE.Mesh(new THREE.TorusGeometry(.85, .012, 4, 64), pinkL); tl.rotation.x = Math.PI / 2; tl.position.y = .1; g.add(tl);
  const K = bbxKit(); BBX.kit = K; K.root.position.y = .12; g.add(K.root);
  K.meshes.body.onBeforeRender = () => bbxFrame1();
  if (typeof STATIC !== 'undefined') STATIC.push({ min: new THREE.Vector3(c.x - 8, c.y - 1, c.z - 8), max: new THREE.Vector3(c.x + 8, c.y + .02, c.z + 8), m: null, surf: 'metal' });
  if (typeof player !== 'undefined' && player.pos) { player.pos.set(c.x + 1.6, c.y + .1, c.z + 2.6); if (player.vel) player.vel.set(0, 0, 0); }
  console.log('boombox kit', K.tris, 'tris', K.draws, 'draws', K.ms, 'ms'); }
let _bbxT = 0;
function bbxFrame1() { const now = performance.now(), dt = Math.min(.05, _bbxT ? (now - _bbxT) / 1000 : 0); _bbxT = now; const K = BBX.kit; if (!K) return;
  if (BBX.sb) { if (BBX.turn) BBX.spin += dt * .45; K.root.rotation.y = BBX.spin; if (BBX.tt) BBX.tt.rotation.y = BBX.spin; }
  if (BBX.cycle) { BBX.cycT += dt; if (BBX.cycT > BBX.fDur + 2.2) { BBX.cycT = 0; BBX.fT = BBX.fT > .5 ? 0 : 1; } }
  const f0 = BBX.f; if (BBX.f !== BBX.fT) { const st = dt / BBX.fDur; BBX.f = BBX.fT > BBX.f ? Math.min(BBX.fT, BBX.f + st) : Math.max(BBX.fT, BBX.f - st); bbxFoldSfx(f0, BBX.f); }
  const ex = BBX.explode; if (ex !== BBX._ex || BBX.f !== BBX._f) { BBX._ex = ex; BBX._f = BBX.f; bbxFoldPose(K, BBX.f, ex); }
  try { bbxHear(dt); bbxLive(K, dt); } catch (e) { if (!BBX.err++) console.warn('boombox live', e); } }
function bbxCam(cam) { const g = BBX.g; if (!g) return; const o = g.position, v = BBX.view;
  if (v === 'FRONT') { cam.position.set(o.x - .05, o.y + .62, o.z + 1.6); cam.lookAt(o.x - .02, o.y + .53, o.z); } else { cam.position.set(o.x + .25, o.y + .95, o.z + 1.65); cam.lookAt(o.x - .03, o.y + .5, o.z); } }
// ---- THE FOLD SOUNDS (synthesized, no files): as f crosses a piece's window start a SERVO whirr (a filtered saw sweeping up on unfold, down on fold),
// at its end a CLUNK (a low thump + a short filtered click); the lids' latch is a sharper click. Max one of each per 90 ms.
const BBXS = { on: true, vol: .5, t: { s: 0, c: 0 } };
function bbxTone(kind, k = 1, up = true) { if (!BBXS.on || typeof AC === 'undefined' || !AC || typeof OUT !== 'function') return; const now = AC.currentTime; if (now - BBXS.t[kind[0]] < .09) return; BBXS.t[kind[0]] = now;
  try { const g = AC.createGain(), V = BBXS.vol * k; g.connect(OUT());
    if (kind === 'servo') { const o = AC.createOscillator(), bp = AC.createBiquadFilter(); o.type = 'sawtooth'; bp.type = 'bandpass'; bp.Q.value = 6; const f0 = up ? 180 : 420, f1 = up ? 460 : 170;
      o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f1, now + .26); bp.frequency.setValueAtTime(f0 * 3, now); bp.frequency.exponentialRampToValueAtTime(f1 * 3, now + .26);
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(V * .16, now + .03); g.gain.linearRampToValueAtTime(0, now + .3); o.connect(bp); bp.connect(g); o.start(now); o.stop(now + .32); }
    else { const o = AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(kind === 'latch' ? 240 : 120, now); o.frequency.exponentialRampToValueAtTime(45, now + .12);
      g.gain.setValueAtTime(V * (kind === 'latch' ? .35 : .6), now); g.gain.exponentialRampToValueAtTime(.001, now + .16); o.connect(g); o.start(now); o.stop(now + .18);
      const n = AC.createBufferSource(), L = AC.sampleRate * .05 | 0, b = AC.createBuffer(1, L, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3);
      const hp = AC.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = kind === 'latch' ? 3200 : 1600; hp.Q.value = 1.2; const g2 = AC.createGain(); g2.gain.value = V * .5; n.buffer = b; n.connect(hp); hp.connect(g2); g2.connect(OUT()); n.start(now); } } catch (e) {} }
function bbxFoldSfx(a, b) { const up = b > a, lo = Math.min(a, b), hi = Math.max(a, b), hit = x => x > lo && x <= hi;
  if (hit(.005) || hit(.14)) bbxTone(up ? 'clunk' : 'latch', .8, up);
  for (const n in BBX_FOLD) { const F = BBX_FOLD[n]; if (hit(up ? F[0] : F[1])) bbxTone('servo', .7, up); if (hit(up ? F[1] : F[0])) bbxTone('clunk', n === 'pad' || n === 'core' ? 1 : .55, up); } }
// the sandbox's fold bar: FOLD / UNFOLD buttons + a scrub slider (dragging it sets f directly)
function bbxFoldUI() { if (BBX.ui || !document.body) return; const el = document.createElement('div'); el.id = 'bbxfold'; BBX.ui = el;
  el.innerHTML = '<button data-k="0">FOLD</button><input type="range" min="0" max="1000" value="1000"><button data-k="1">UNFOLD</button><button data-k="c">CYCLE</button>';
  const st = document.createElement('style'); st.textContent = '#bbxfold { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom) + 14px); transform: translateX(-50%); z-index: 30; display: flex; gap: 8px; align-items: center; background: rgba(20,8,20,.72); border: 1px solid #ff2fc4; border-radius: 10px; padding: 6px 10px; }'
    + '#bbxfold button { font: 800 11px system-ui, sans-serif; color: #fff; background: #3a1834; border: 1px solid #ff2fc4; border-radius: 6px; padding: 6px 9px; } #bbxfold input { width: min(46vw, 260px); accent-color: #ff2fc4; } body.selecting #bbxfold { display: none; }';
  document.head.appendChild(st); document.body.appendChild(el); const r = el.querySelector('input');
  for (const b of el.querySelectorAll('button')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const k = b.dataset.k; if (k === 'c') { BBX.cycle = !BBX.cycle; b.style.background = BBX.cycle ? '#ff2fc4' : ''; } else { BBX.cycle = false; BBX.fT = +k; } });
  for (const ev of ['pointerdown', 'pointermove', 'touchstart', 'touchmove']) r.addEventListener(ev, e => e.stopPropagation());
  r.addEventListener('input', () => { BBX.cycle = false; const v = r.value / 1000; bbxFoldSfx(BBX.f, v); BBX.f = BBX.fT = v; });
  setInterval(() => { if (document.activeElement !== r) r.value = Math.round(BBX.f * 1000); }, 100); }
// ================================================================ IN GAME (build 4): THROW -> UNFOLD -> PICK A TRACK -> FOLD -> CATCH
// N (keyboard) or the MUSIC button in the HUD: she tosses the folded cube ~1.7 m ahead (an arc, tumbling); it lands (clunk), turns to face her and UNFOLDS
// (the fold timeline, BBG.dur s). Open + her within BBG.near m = the track panel (MUSN cards with musCover art, PREV / PLAY / NEXT, FOLD, close). FOLD (the
// panel, N again, the button again, or walking off past BBG.far m) folds it; the cube then flies back to her hand and is gone. The music itself is the
// 10d player (musPick / musToggle): picks are local, per phone (docs/MUSIC_STATION.md section 2). Others don't see the box yet (needs the pose stream).
// Perf MISC: BOOMBOX IN GAME (the button + key), BOOMBOX MULTIPLAYER (allowed while online), BOOMBOX FOLD TIME etc. JAX.bbx.BBG.
const BBG = { on: (() => { try { return localStorage.getItem('santa.bbxg') !== '0'; } catch (e) { return true; } })(), mp: (() => { try { return localStorage.getItem('santa.bbxmp') !== '0'; } catch (e) { return true; } })(),
  st: 'off', t: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), yaw: 0, near: 3.2, far: 14, dur: 2.6, panel: null, closed: false, btn: null, inited: false };
function bbgSave() { try { localStorage.setItem('santa.bbxg', BBG.on ? '1' : '0'); localStorage.setItem('santa.bbxmp', BBG.mp ? '1' : '0'); } catch (e) {} }
function bbgAllowed() { if (!BBG.on || BBX.sb) return false; if (typeof selecting !== 'undefined' && selecting) return false; if (!BBG.mp && typeof NET !== 'undefined' && NET.on) return false; return true; }
// (1276) MEMORY. The kit's own cost: the wear map (512^2, ~1.4 MB with mips), its bone texture (tiny), ~1.6 MB of vertex buffers, 2 programs (body, glow).
// LITE: when the tracked GPU textures are already past BBX.liteMB, the kit is built without the wear map (vertex colours only). WARM: in play, the kit is
// built + drawn once, hidden far below, while the play loader is still up (it is small), so the first MUSIC tap compiles / uploads nothing. The chip gets a
// line 'box +N MB' (what the kit added: textures + buffers, + its programs) once it exists.
BBX.liteMB = 380;
function bbxTexMB() { let b = 0; try { if (typeof GMEM !== 'undefined') for (const v of GMEM.m.values()) b += v.b; } catch (e) {} return b / 1048576; }
function bbxLite() { if (BBX.sb) return false; return bbxTexMB() > BBX.liteMB; }
function bbxMeasure(K) { let geo = 0; for (const m of Object.values(K.meshes)) for (const a of Object.values(m.geometry.attributes)) geo += a.array.byteLength; let tex = 0; if (!BBX.lite) tex += 512 * 512 * 4 * 1.33; const nb = K.skel.bones.length; tex += Math.max(4, Math.pow(2, Math.ceil(Math.log2(Math.sqrt(nb * 4))))) ** 2 * 16;
  return { geoMB: geo / 1048576, texMB: tex / 1048576 }; }
function bbgWarm() { if (BBX.kit || BBX.warmed || BBX.sb || !BBG.on) return; if (typeof PLOAD === 'undefined' || !PLOAD.on || (typeof selecting !== 'undefined' && selecting)) return;
  BBX.warmed = true; const p0 = renderer.info.programs.length; const K = bbgKit(); K.root.visible = true; K.root.position.set(0, -500, 0); BBX.warmP0 = p0; BBX.warmT = 0; }
function bbgWarmTick() { const K = BBX.kit; if (!K || BBX.warmT === undefined || BBX.warmT < 0) return; if (++BBX.warmT > 30) { if (BBG.st === 'off') K.root.visible = false; BBX.progs = Object.values(K.meshes).filter(m => { try { const q = renderer.properties.get(m.material); return !!(q.currentProgram || (q.programs && q.programs.size)); } catch (e) { return false; } }).length; /* its own programs (a program-count delta is noisy: the loader frees programs meanwhile) */ BBX.warmT = -1; bbxNote(); } }
function bbxNote(quiet) { const K = BBX.kit; if (!K) return; const M = BBX.mem || bbxMeasure(K); BBX.mem = M;  BBX.memNote = 'box +' + (M.geoMB + M.texMB).toFixed(1) + ' MB (tex ' + M.texMB.toFixed(1) + ', geo ' + M.geoMB.toFixed(1) + (BBX.throwProgs != null ? ', 1st throw +' + BBX.throwProgs + ' progs' : '') + (BBX.lite ? ', LITE' : '') + (BBX.warmed ? ', warmed' : '') + ')';
  if (!quiet) console.log('[boombox]', BBX.memNote); }
setTimeout(() => { if (typeof fpsChip !== 'function') return; fpsChip = (fc => function (fps, worst, more) { if (BBX.memNote) { try { bbxNote(true); } catch (e) {} } return fc.call(this, fps, worst, BBX.memNote ? (more ? more + ' · ' : '') + BBX.memNote : more); })(fpsChip); }, 0);
/* p = a + v t - g t^2 / 2 (the grenades' gravity, NADE_G) */
function bbxBallistic(out, a, v, t) { const g = typeof NADE_G !== 'undefined' ? NADE_G : 26; return out.set(a.x + v.x * t, a.y + v.y * t - .5 * g * t * t, a.z + v.z * t); }
function bbgKit() { if (BBX.kit) return BBX.kit; const K = bbxKit(); BBX.kit = K; K.root.visible = false; scene.add(K.root); K.meshes.body.onBeforeRender = () => bbxFrame1(); BBX.f = BBX.fT = 0; BBX._f = -1; return K; }
function bbgHand(v) { const hb = typeof handBone === 'function' && handBone(); if (hb) hb.getWorldPosition(v); else v.copy(player.pos).y += 1.2; return v; }
/* the button: N or the HUD MUSIC button */
function bbgPress() { if (!bbgAllowed() && BBG.st === 'off') return; if (BBG.st === 'off') bbgThrow(); else if (BBG.st === 'open' || BBG.st === 'unfold') bbgFold(); }
function bbgThrow() { BBG.T = BBG.H = 0; BBG.v0 = null; const cold = !BBX.kit, p0 = renderer.info.programs.length; if (BBX.throwP0 == null) { BBX.throwP0 = p0; BBX.throwT = performance.now(); } const K = bbgKit(); if (cold) { BBX.warmP0 = p0; BBX.warmT = 0; }
  const P = player.pos, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw); bbgHand(BBG.a); let x = P.x + fx * 1.7, z = P.z + fz * 1.7, y = P.y;
  try { const g = groundUnder(x, z, P.y + 1.2); if (g > P.y - 3) y = g; } catch (e) {} BBG.b.set(x, y, z); BBG.yaw = player.yaw + Math.PI; BBX.f = BBX.fT = 0; BBX._f = -1; BBX.fDur = BBG.dur;
  K.root.visible = true; K.root.position.copy(BBG.a); BBG.st = 'fly'; BBG.t = 0; BBG.closed = false; try { if (typeof sfxThrow === 'function') sfxThrow(); } catch (e) {} }
function bbgFold() { BBX.fT = 0; BBG.st = 'fold'; bbgPanel(false); }
function bbgTick(dt) { if (!BBG.inited) bbgInit(); try { bbgWarm(); bbgWarmTick(); if (BBX.throwP0 != null && BBX.throwProgs == null && performance.now() - BBX.throwT > 2500) { BBX.throwProgs = Math.max(0, renderer.info.programs.length - BBX.throwP0); bbxNote(); } } catch (e) {} const K = BBX.kit; if (BBG.btn) BBG.btn.style.display = bbgAllowed() || BBG.st !== 'off' ? '' : 'none';
  if (BBG.st === 'off' || !K) return; const R = K.root;
  if (typeof selecting !== 'undefined' && selecting) { BBG.st = 'off'; R.visible = false; bbgPanel(false); return; }
  BBG.t += dt; const P = player.pos, d = Math.hypot(R.position.x - P.x, R.position.z - P.z);
  if (BBG.st === 'fly') { const k = Math.min(1, BBG.t / (BBG.T || .55)); if (BBG.v0) bbxBallistic(R.position, BBG.a, BBG.v0, Math.min(BBG.t, BBG.T)); else { R.position.lerpVectors(BBG.a, BBG.b, k); R.position.y += Math.sin(k * Math.PI) * (BBG.H || .7); } R.rotation.set(k * 6.3 * (1 - k * .0), BBG.yaw + (1 - k) * 4, 0);
    if (k >= 1) { R.position.copy(BBG.b); R.rotation.set(0, BBG.yaw, 0); BBG.st = 'land'; BBG.t = 0; bbxTone('clunk', 1); } }
  else if (BBG.st === 'land') { R.position.y = BBG.b.y + Math.abs(Math.sin(BBG.t * 14)) * .06 * Math.max(0, 1 - BBG.t * 3); if (BBG.t > .45) { BBG.st = 'unfold'; BBX.fT = 1; } }
  else if (BBG.st === 'unfold') { if (BBX.f >= 1) BBG.st = 'open'; }
  else if (BBG.st === 'open') { const want = d < BBG.near && !BBG.closed; if (d > BBG.near + 1.5) BBG.closed = false; bbgPanel(want); if (d > BBG.far) bbgFold(); }
  else if (BBG.st === 'fold') { if (BBX.f <= 0) { BBG.st = 'ret'; BBG.t = 0; BBG.a.copy(R.position); } }
  else if (BBG.st === 'ret') { const k = Math.min(1, BBG.t / .45); bbgHand(BBG.b); R.position.lerpVectors(BBG.a, BBG.b, k * k); R.position.y += Math.sin(k * Math.PI) * .5; R.rotation.y += dt * 9; R.scale.setScalar(BBX.S * (1 - k * .6));
    if (k >= 1) { R.visible = false; R.scale.setScalar(BBX.S); BBG.st = 'off'; bbxTone('latch', .8); } }
  try { if (typeof MUSS !== 'undefined') MUSS.boxOpen = BBG.st === 'open'; } catch (e) {} }
/* the track panel: a strip at the bottom (no CSS filter), MUSN cards + the transport + FOLD + close */
function bbgPanel(show) { let el = BBG.panel; if (!show) { if (el) el.style.display = 'none'; return; } if (typeof MUSN === 'undefined') return;
  if (!el) { el = BBG.panel = document.createElement('div'); el.id = 'bbxpanel'; const st = document.createElement('style');
    st.textContent = '#bbxpanel { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom) + 10px); transform: translateX(-50%); z-index: 31; width: min(94vw, 520px); background: rgba(22,8,24,.86); border: 1px solid #ff2fc4; border-radius: 12px; padding: 8px; font: 700 11px system-ui, sans-serif; color: #fff; }'
      + '#bbxpanel .bbr { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 6px; } #bbxpanel .bbc { flex: 0 0 auto; width: 82px; background: #2a1028; border: 1px solid #5a2a52; border-radius: 8px; padding: 4px; text-align: center; }'
      + '#bbxpanel .bbc.on { border-color: #36eeff; } #bbxpanel .bbc canvas { width: 72px; height: 72px; border-radius: 6px; display: block; margin: 0 auto 3px; } #bbxpanel .bbc small { display: block; color: #f6a8d8; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }'
      + '#bbxpanel .bbt { display: flex; gap: 6px; justify-content: center; } #bbxpanel button { font: 800 12px system-ui, sans-serif; color: #fff; background: #3a1834; border: 1px solid #ff2fc4; border-radius: 7px; padding: 7px 12px; } #bbxpanel .bbx { position: absolute; right: 6px; top: -30px; }'
      + '#bbxpanel .bbn { text-align: center; margin: 2px 0 6px; color: #36eeff; letter-spacing: .5px; }';
    document.head.appendChild(st); el.innerHTML = '<button class="bbx" data-k="x">✕</button><div class="bbr"></div><div class="bbn"></div><div class="bbt"><button data-k="p">◀◀</button><button data-k="t">▶ ❚❚</button><button data-k="n">▶▶</button><button data-k="f">FOLD</button></div>';
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend']) el.addEventListener(ev, e => e.stopPropagation());
    el.addEventListener('pointerdown', e => { const b = e.target.closest('button'), c = e.target.closest('.bbc'); e.preventDefault(); try { if (typeof sfxSet === 'function') sfxSet('ui', .5, 1.1, 1.2); } catch (er) {}
      if (c) musPick(+c.dataset.i, true); else if (b) { const k = b.dataset.k; if (k === 'p') musPick(MUSIC.i - 1, true); else if (k === 'n') musPick(MUSIC.i + 1, true); else if (k === 't') musToggle(); else if (k === 'f') bbgFold(); else if (k === 'x') { BBG.closed = true; bbgPanel(false); } } bbgPanelSync(); });
    document.body.appendChild(el); }
  if (el.dataset.n != MUSN.length) { const r = el.querySelector('.bbr'); r.innerHTML = ''; MUSN.forEach((T, i) => { const c = document.createElement('div'); c.className = 'bbc'; c.dataset.i = i; c.appendChild(musCover(T, 96)); const s1 = document.createElement('small'); s1.textContent = T.t; const s2 = document.createElement('small'); s2.textContent = T.by || ''; c.append(s1, s2); r.appendChild(c); }); el.dataset.n = MUSN.length; }
  if (el.style.display !== 'block') { el.style.display = 'block'; } bbgPanelSync(); }
function bbgPanelSync() { const el = BBG.panel; if (!el || typeof MUSN === 'undefined') return; const T = MUSN[MUSIC.i] || {}; el.querySelector('.bbn').textContent = (musPlaying() ? '♪ ' : '❚❚ ') + (T.t || '') + (T.by ? '  ·  ' + T.by : '');
  el.querySelectorAll('.bbc').forEach(c => c.classList.toggle('on', +c.dataset.i === MUSIC.i)); }
function bbgInit() { BBG.inited = true; addEventListener('keydown', e => { if (e.code === 'KeyN' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) bbgPress(); });
  /* (1176) the button is its OWN fixed element, docked just above the camera button (or the goggles, or the left edge): build 1175 put it inside #hud, which
     the top HUD (body.thud, his default) hides -- so on his phone it never showed */
  const b = document.createElement('button'); b.id = 'bbxbtn'; b.innerHTML = '<span>♫</span><small>MUSIC</small>'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (BBG.st === 'off' && thrSwapOn() && thrSwapIn('box', b)) return; bbgPress(); }); document.body.appendChild(b); BBG.btn = b;
  const st = document.createElement('style'); st.textContent = '#bbxbtn { position: fixed; left: calc(env(safe-area-inset-left) + 14px); bottom: calc(env(safe-area-inset-bottom) + 34% + 52px); z-index: 6; width: 48px; height: 40px; border-radius: 20px; padding: 0;'
    + ' display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; background: rgba(10,14,10,.22); border: 1px solid rgba(255,120,220,.45); color: #ffd6f4; touch-action: none; opacity: var(--hudop, .85); }'
    + ' #bbxbtn span { font: 700 16px/1 system-ui, sans-serif; } #bbxbtn small { font: 800 7px/1 system-ui, sans-serif; letter-spacing: .12em; } #bbxbtn.on { background: rgba(255,47,196,.28); }'
    + ' body.selecting #bbxbtn, body.film #bbxbtn { display: none !important; }'; document.head.appendChild(st);
  setInterval(() => { if (PEZ.on) return; const cam = document.getElementById('cam'), gog = document.getElementById('gog'), vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, A = vis(cam) ? cam : vis(gog) ? gog : null;
    b.classList.toggle('on', BBG.st !== 'off'); if (!A) { b.style.top = ''; b.style.left = ''; return; } const r = A.getBoundingClientRect();
    /* portrait: above the anchor; landscape (the power-up grid sits above it there): beside it */
    if (innerWidth > innerHeight) { b.style.left = Math.round(r.right + 10) + 'px'; b.style.top = Math.round(r.top + (r.height - 40) / 2) + 'px'; } else { b.style.left = Math.round(r.left + (r.width - 48) / 2) + 'px'; b.style.top = Math.round(Math.max(8, r.top - 50)) + 'px'; } b.style.bottom = 'auto'; }, 400); }
// ================================================================ THE VEHICLE CUBE (Colin, Dec 6: "a kill-streak: earn points, when your power charges a button
// LIGHTS UP; tap it = you're holding a VEHICLE CUBE; THROW it and it UNFOLDS into the vehicle -- the bike or the jet, whichever your LOADOUT picked")
// * CHARGE: VOLTS she picks up (LOOT.volts) fill it, VCB.need volts = full. The button (docked by the MUSIC one, the same glass family) shows the charge as a
//   ring; full = it lights (pink / cyan, a breathing border -- no CSS filter). Y on a keyboard.
// * TAP = the cube in her hand (it rides her hand bone). TAP again = THROW (the boombox arc, ~3.5 m out). It LANDS (clunk, a cyan ring line runs out on the
//   ground), the five lids flip open (servo + clunks), and the VEHICLE grows up out of it with a turn; the lids sink away. Then it's a normal vehicle: get on.
// * BIKE = the 05m city bike (the one live bike is moved to the cube and shown). JET = jetSpawn(pos, yaw) when the jet lane exposes it (until then: the bike).
// * WORLD VEHICLES (default OFF): the parked bikes are hidden (the live one parked out of reach) until a cube brings it; ON = as before.
// Perf MISC: VEHICLE CUBE, VEHICLE LOADOUT, VEHICLE CHARGE FULL (debug), VEHICLE CHARGE NEED, WORLD VEHICLES. JAX.bbx.VCB.
const VCB = { on: (() => { try { return localStorage.getItem('santa.vcb') !== '0'; } catch (e) { return true; } })(), world: (() => { try { return localStorage.getItem('santa.worldveh') === '1'; } catch (e) { return false; } })(),
  pick: (() => { try { return localStorage.getItem('santa.vcbpick') || 'BIKE'; } catch (e) { return 'BIKE'; } })(), need: 20, charge: 0, v0: null, st: 'idle', t: 0, g: null, lids: [], ring: null,
  a: new THREE.Vector3(), b: new THREE.Vector3(), yaw: 0, btn: null, hid: false, decoys: null, spawned: false, veh: null, C: .42 };
function vcbSave() { try { localStorage.setItem('santa.vcb', VCB.on ? '1' : '0'); localStorage.setItem('santa.worldveh', VCB.world ? '1' : '0'); localStorage.setItem('santa.vcbpick', VCB.pick); } catch (e) {} }
/* the cube: five lids on hinges (the boombox shell's pattern), dark gunmetal + cyan seams + the triangle; one group, ~12 draws only while it's out */
function vcbBuild() { if (VCB.g) return VCB.g; const g = new THREE.Group(), C = VCB.C, h = C / 2, T = .035, U = 1 / BBX.S;
  const body = new THREE.MeshStandardMaterial({ color: 0x2c2733, roughness: .5, metalness: .55, map: bbxWear() }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x36eeff).multiplyScalar(1.8), toneMapped: false, side: THREE.DoubleSide });
  const pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2fc4).multiplyScalar(1.8), toneMapped: false, side: THREE.DoubleSide });
  const lid = (hx, hy, hz, w, hh, d, cx, cy, cz, rot) => { const pv = new THREE.Group(); pv.position.set(hx, hy, hz); const m = new THREE.Mesh(bbxSlab(w * U, hh * U, d * U, .3, .05).scale(BBX.S, BBX.S, BBX.S), body); m.position.set(cx - hx, cy - hy, cz - hz); m.castShadow = true; pv.add(m); pv.userData.rot = rot; g.add(pv); VCB.lids.push(pv); return pv; };
  const F = lid(0, 0, h, C, C, T, 0, h, h - T / 2, [1.5708, 0, 0]), B = lid(0, 0, -h, C, C, T, 0, h, -h + T / 2, [-1.5708, 0, 0]), Lf = lid(-h, 0, 0, T, C - .004, C - 2 * T, -h + T / 2, h, 0, [0, 0, 1.5708]), R = lid(h, 0, 0, T, C - .004, C - 2 * T, h - T / 2, h, 0, [0, 0, -1.5708]);
  const Tp = new THREE.Group(); Tp.position.set(0, C, -h + 0); const tm = new THREE.Mesh(bbxSlab((C - .01) * U, T * U, (C - .01) * U, .3, .05).scale(BBX.S, BBX.S, BBX.S), body); tm.position.set(0, -T / 2, h); tm.castShadow = true; Tp.add(tm); Tp.userData.rot = [-1.5708, 0, 0]; B.add(Tp); Tp.position.set(0, C, 0); VCB.lids.push(Tp);
  // seams + the logo: cyan lines round each face, the pink triangle on the front + top
  const line = (par, w, hh, x, y, z, ry = 0, mat = glow) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), mat); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); };
  for (const [par, z, ry] of [[F, h + .002 - 0, 0], [B, -h - .002, Math.PI]]) { const o = par.position; line(par, C * .8, .008, 0 - o.x, .05 - o.y, z - o.z, ry); line(par, C * .8, .008, 0 - o.x, C - .05 - o.y, z - o.z, ry); }
  for (const [par, x, ry] of [[Lf, -h - .002, -Math.PI / 2], [R, h + .002, Math.PI / 2]]) { const o = par.position; line(par, .008, C * .7, x - o.x, h - o.y, 0 - o.z, ry); }
  { const sh = new THREE.Shape(), s = .09, w = .018; sh.moveTo(-s, s * .6); sh.lineTo(s, s * .6); sh.lineTo(0, -s * .9); sh.closePath(); const ho = new THREE.Path(), t = s - w; ho.moveTo(-t, t * .6 + w * .1); ho.lineTo(0, -t * .9 + w * .2); ho.lineTo(t, t * .6 + w * .1); ho.closePath(); sh.holes.push(ho);
    const tri = new THREE.Mesh(new THREE.ShapeGeometry(sh), pink); tri.position.set(0, h, .003); F.add(tri); const t2 = tri.clone(); t2.rotation.x = -Math.PI / 2; t2.position.set(0, .002, h); Tp.add(t2); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 48), glow); ring.rotation.x = -Math.PI / 2; ring.visible = false; VCB.ring = ring;
  g.visible = false; scene.add(g); scene.add(ring); return (VCB.g = g); }
function vcbLids(k1, k2) { for (const L of VCB.lids) { const r = L.userData.rot; L.rotation.set(r[0] * k1, r[1] * k1, r[2] * k1); const top = L.parent !== VCB.g; if (!top) { L.scale.setScalar(Math.max(.001, 1 - k2)); L.position.y = -k2 * .05; } } }
/* the world's parked bikes: hidden (and the live one out of reach) unless WORLD VEHICLES, or once a cube has brought it */
function vcbWorld() { if (typeof BIKE === 'undefined' || !BIKE.built || !BIKE.root) return; const B = BIKE;
  if (!VCB.world && !VCB.hid) { VCB.hid = true; VCB.decoys = B.decoys; B.decoys = []; for (const d of VCB.decoys) d.root.visible = false; if (!VCB.spawned && !B.ride) { B.root.visible = false; vcbPark(B); } }
  else if (VCB.world && VCB.hid) { VCB.hid = false; if (VCB.decoys) { B.decoys = VCB.decoys; for (const d of B.decoys) d.root.visible = true; } B.root.visible = true; if (B.pos.y < -20 || Math.abs(B.pos.x) > 3000) { const P = player; B.pos.set(P.pos.x + Math.sin(P.yaw) * 2.5, P.pos.y, P.pos.z + Math.cos(P.yaw) * 2.5); B.v.set(0, 0, 0); } }
  if (VCB.hid && !VCB.spawned && !B.ride && B.root.visible) B.root.visible = false;
  if (VCB.hid && !VCB.spawned && !B.ride && (B.pos.y > -20 || Math.abs(B.pos.x) < 3000)) vcbPark(B); }
/* out of reach: far off in x / z and under the world, still (its physics keeps ticking; nothing there) */
function vcbPark(B) { B.pos.set(4000, -60, 4000); B.v.set(0, 0, 0); B.speed = 0; B.vy = 0; B.air = false; }
function vcbGod() { return typeof GOD !== 'undefined' && GOD.on && VCB.godAll; }
/* kind: 'BIKE' / 'JET' (a button's own vehicle, for this throw only) or undefined = the loadout */
/* (Colin, on 1777: "the motorcycle goes out and then there's nothing there") the cube's BIKE needs the bike to EXIST: it is built only with CITY BIKES on
   (05m bkCityBuild, santa.citybike) or ?sb=bike, and its tick (10) runs only then -- with CITY BIKES: OFF (or any ?sb= page) BIKE.root stayed null, vcbVehicle
   returned, and the cube opened on nothing. Now the cube switches the bike on and builds it ON DEMAND at the toss (as jetSpawn builds the jet); its parked
   twins stay hidden (vcbWorld), so no city bikes appear. */
function vcbBikeEnsure() { if (typeof BIKE === 'undefined') return false; const B = BIKE; if (!B.on && !B.city) B.city = true;
  if (!B.built && typeof bkCityBuild === 'function' && player && !(typeof selecting !== 'undefined' && selecting)) { try { bkCityBuild(); VCB.bikeBuilt = (VCB.bikeBuilt || 0) + 1; } catch (e) { console.warn('vcb bike build', e); } }
  return !!B.root; }
function vcbPress(kind) { if (!VCB.on || BBX.sb || (typeof selecting !== 'undefined' && selecting)) return; if (VCB.st === 'idle' && (VCB.charge >= 1 || vcbGod())) { VCB.cur = kind || VCB.pick; if (VCB.cur !== 'JET') vcbBikeEnsure(); vcbBuild(); VCB.st = 'hold'; VCB.g.visible = true; vcbLids(0, 0); try { sfxSet('ui', .6, .9, 1); } catch (e) {} bbxTone('latch', .8); }
  else if (VCB.st === 'hold') vcbThrow(); }
VCB.godAll = (() => { try { return localStorage.getItem('santa.godveh') !== '0'; } catch (e) { return true; } })();
function vcbThrow() { VCB.T = VCB.H = 0; VCB.v0 = null; const P = player, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw); VCB.a.copy(VCB.g.position); let x = P.pos.x + fx * 3.5, z = P.pos.z + fz * 3.5, y = P.pos.y;
  try { const gg = groundUnder(x, z, P.pos.y + 1.2); if (gg > P.pos.y - 3) y = gg; } catch (e) {} VCB.b.set(x, y, z); VCB.yaw = player.yaw; VCB.st = 'fly'; VCB.t = 0; VCB.charge = 0; try { if (typeof sfxThrow === 'function') sfxThrow(); } catch (e) {} }
/* (1240) A CLEAR LANDING SPOT: the vehicle's footprint (VCB.foot: half length x half width, m) on LEVEL ground (5 floor samples within VCB.level m) with clear
   headroom (no block / box at .3 / .85 / 1.4 m over 9 footprint points), not far above or below her. The landing point first, then rings out to VCB.reach m,
   nearest wins. Returns { x, y, z } or null. */
VCB.foot = [1.2, .5]; VCB.level = .22; VCB.reach = 4;
const _vcS = new THREE.Vector3();
function vcbSpotOK(x, z, yRef, yaw) { if (typeof floorBelow !== 'function') return null; const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx, [L, W] = VCB.foot, top = yRef + 1.6;
  const fl = []; for (const [a, r] of [[0, 0], [L, W], [L, -W], [-L, W], [-L, -W]]) fl.push(floorBelow(x + fx * a + rx * r, z + fz * a + rz * r, top));
  const lo = Math.min(...fl), hi = Math.max(...fl); if (hi - lo > VCB.level || Math.abs(fl[0] - yRef) > 1.3) return null; const y = fl[0];
  if (typeof solidAt === 'function') for (const [a, r] of [[0, 0], [L, 0], [-L, 0], [0, W], [0, -W], [L, W], [L, -W], [-L, W], [-L, -W]]) for (const h of [.3, .85, 1.4]) if (solidAt(_vcS.set(x + fx * a + rx * r, y + h, z + fz * a + rz * r))) return null;
  return { x, y, z }; }
function vcbSpot(x, z, yRef, yaw) { let s = vcbSpotOK(x, z, yRef, yaw); if (s) return s;
  for (let r = .75; r <= VCB.reach + 1e-3; r += .75) { let best = null, bd = 1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, c = vcbSpotOK(cx, cz, yRef, yaw); if (c) { const d = Math.hypot(cx - player.pos.x, cz - player.pos.z); if (d < bd) { bd = d; best = c; } } } if (best) return best; }
  return null; }
function vcbVehicle(k, first) { const pos = VCB.b, yaw = VCB.yaw + (1 - k) * Math.PI * 1.5;
  if (VCB.cur === 'JET' && typeof jetSpawn === 'function') { if (first) { try { VCB.veh = jetSpawn(pos.clone(), VCB.yaw); } catch (e) { VCB.veh = null; console.warn('jetSpawn', e); } } const R = VCB.veh && (VCB.veh.root || VCB.veh.isObject3D && VCB.veh); if (R && R.scale) R.scale.setScalar(Math.max(.05, k)); return; }
  if (typeof BIKE === 'undefined' || !BIKE.root) return; const B = BIKE; if (first) { VCB.spawned = true; if (B.ride) return; } if (B.ride) return;
  B.pos.copy(pos); if (VCB.settle) B.pos.y = VCB.settle[0] + (VCB.settle[1] - VCB.settle[0]) * bbxEase(k); B.yaw = B.camYaw = yaw; B.v.set(0, 0, 0); B.speed = 0; B.vy = 0; B.air = false; B.root.visible = true; B.root.scale.setScalar(Math.max(.05, k)); }
function vcbTick(dt) { if (!VCB.inited) vcbInit(); vcbWorld(); const P = player;
  if (typeof LOOT !== 'undefined') { if (VCB.v0 === null || LOOT.volts < VCB.v0) VCB.v0 = LOOT.volts; if (LOOT.volts > VCB.v0) { if (VCB.st === 'idle') VCB.charge = Math.min(1, VCB.charge + (LOOT.volts - VCB.v0) / VCB.need); VCB.v0 = LOOT.volts; } }
  if (vcbGod() && VCB.st === 'idle') VCB.charge = 1; /* GOD MODE: ALL VEHICLES -- always charged, refills at once */
  if (VCB.jbtn) { const sj = VCB.on && !BBX.sb && vcbGod() && typeof jetSpawn === 'function'; VCB.jbtn.style.display = sj ? '' : 'none'; VCB.jbtn.classList.toggle('ready', VCB.st === 'idle'); VCB.jbtn.classList.toggle('hold', VCB.st === 'hold' && VCB.cur === 'JET'); }
  if (VCB.btn) { const show = VCB.on && !BBX.sb, b = VCB.btn; b.style.display = show ? '' : 'none'; b.style.setProperty('--c', Math.round(VCB.charge * 100) + '%'); b.classList.toggle('ready', VCB.charge >= 1 && VCB.st === 'idle'); b.classList.toggle('hold', VCB.st === 'hold' && VCB.cur !== 'JET');
    const lb = PEZ.collapsed && VCB.st === 'idle' ? (PEZ.lastVeh === 'jet' ? 'JET ▴▾' : 'BIKE ▴▾') : VCB.st === 'hold' && VCB.cur !== 'JET' ? 'THROW' : (vcbGod() ? 'BIKE' : VCB.pick === 'JET' && typeof jetSpawn === 'function' ? 'JET' : 'BIKE'); if (b.dataset.l !== lb) { b.dataset.l = lb; b.querySelector('small').textContent = lb; } }
  if (VCB.st === 'idle' || !VCB.g) return; VCB.dbg = VCB.st; const g = VCB.g; VCB.t += dt;
  if (typeof selecting !== 'undefined' && selecting) { VCB.st = 'idle'; g.visible = false; VCB.ring.visible = false; return; }
  if (VCB.st === 'hold') { bbgHand(g.position); g.position.y -= VCB.C / 2; g.rotation.set(0, P.yaw + Math.sin(VCB.t * 2) * .2, 0); }
  else if (VCB.st === 'fly') { const k = Math.min(1, VCB.t / (VCB.T || .6)); if (VCB.v0) bbxBallistic(g.position, VCB.a, VCB.v0, Math.min(VCB.t, VCB.T)); else { g.position.lerpVectors(VCB.a, VCB.b, k); g.position.y += Math.sin(k * Math.PI) * (VCB.H || 1.1); } g.rotation.set(k * 6.283, VCB.yaw + (1 - k) * 3, 0);
    if (k >= 1) { g.position.copy(VCB.b); g.rotation.set(0, VCB.yaw, 0); bbxTone('clunk', 1); try { if (typeof shake !== 'undefined') shake = Math.max(shake, .12); } catch (e) {}
      let sp = null; try { sp = vcbSpot(VCB.b.x, VCB.b.z, P.pos.y, VCB.yaw); } catch (e) {} VCB.settle = null;
      if (sp && Math.hypot(sp.x - VCB.b.x, sp.z - VCB.b.z) > .3) { VCB.a.copy(VCB.b); VCB.b.set(sp.x, sp.y, sp.z); VCB.st = 'hop'; VCB.t = 0; }   /* a bad spot: it hops to the nearest good one */
      else { if (sp) VCB.b.y = sp.y; else { /* none near: it opens here; the vehicle settles to the floor under it while it grows */ let f = VCB.b.y; try { if (typeof bkGround === 'function' && typeof bkNear === 'function') { bkNear(_vcS.set(VCB.b.x, VCB.b.y, VCB.b.z), 3); const fx = Math.sin(VCB.yaw), fz = Math.cos(VCB.yaw), L = VCB.foot[0] * .8; f = Math.min(...[0, L, -L].map(a => bkGround(VCB.b.x + fx * a, VCB.b.z + fz * a, VCB.b.y + .1))); /* the lowest under its wheels: on a ledge it settles off it, not falls */ } else f = floorBelow(VCB.b.x, VCB.b.z, VCB.b.y + .1); } catch (e) {} VCB.settle = [VCB.b.y, Math.min(VCB.b.y, f)]; /* the bike's own ground (what it will rest on), never upward */ } VCB.st = 'open'; VCB.t = 0; VCB.vehK = -1; VCB.ring.visible = true; } } }
  else if (VCB.st === 'hop') { const d = Math.hypot(VCB.b.x - VCB.a.x, VCB.b.z - VCB.a.z), T = .28 + d * .07, k = Math.min(1, VCB.t / T); g.position.lerpVectors(VCB.a, VCB.b, k); g.position.y += Math.sin(k * Math.PI) * (.25 + d * .08);
    const ax = Math.atan2(VCB.b.x - VCB.a.x, VCB.b.z - VCB.a.z); g.rotation.set(k * Math.PI / 2 * Math.max(1, Math.round(d / 1.2)) * Math.cos(ax - VCB.yaw), VCB.yaw, -k * Math.PI / 2 * Math.max(1, Math.round(d / 1.2)) * Math.sin(ax - VCB.yaw));
    if (k >= 1) { g.position.copy(VCB.b); g.rotation.set(0, VCB.yaw, 0); bbxTone('clunk', .8); VCB.st = 'open'; VCB.t = 0; VCB.vehK = -1; VCB.ring.visible = true; } }
  else if (VCB.st === 'open') { const t = VCB.t, E = bbxEase, k1 = E(t / .45), kv = E((t - .4) / .9), k2 = E((t - 1.25) / .4); g.position.y = VCB.b.y + Math.abs(Math.sin(t * 16)) * .05 * Math.max(0, 1 - t * 4);
    const r = VCB.ring; r.position.set(VCB.b.x, VCB.b.y + .02, VCB.b.z); const rk = Math.min(1, t / .7); r.scale.setScalar(.2 + rk * 2.6); r.material.opacity = 1; r.visible = rk < 1;
    if (t > .02 && !VCB.s1) { VCB.s1 = 1; bbxTone('servo', .9, true); } if (t > .45 && !VCB.s2) { VCB.s2 = 1; bbxTone('clunk', .7); bbxTone('servo', .9, true); }
    vcbLids(k1, k2); if (kv > 0) { vcbVehicle(kv, VCB.vehK < 0); VCB.vehK = kv; }
    if (VCB.settle) g.position.y = VCB.settle[0] + (VCB.settle[1] - VCB.settle[0]) * bbxEase((t - .3) / 1.1);
    if (t > 1.7) { vcbVehicle(1, false); VCB.settle = null; if (typeof BIKE !== 'undefined' && BIKE.root) BIKE.root.scale.setScalar(1); g.visible = false; VCB.st = 'idle'; VCB.s1 = VCB.s2 = 0; bbxTone('clunk', 1); } } }
function vcbInit() { VCB.inited = true; addEventListener('keydown', e => { if (e.code === 'KeyY' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) vcbPress(); });
  const b = document.createElement('button'); b.id = 'vcbbtn'; b.innerHTML = '<span>▣</span><small>BIKE</small>'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (PEZ.collapsed && VCB.st === 'idle') { /* one VEHICLE slot: tap = the last used, hold = switch */ b._t0 = performance.now(); b._held = false; clearTimeout(b._tm); b._tm = setTimeout(() => { if (!b._t0) return; b._held = true; PEZ.lastVeh = PEZ.lastVeh === 'jet' ? 'bike' : 'jet'; try { sfxSet('ui', .5, 1.2, 1.3); haptic(15); } catch (er) {} }, 450); return; }
    if (VCB.st === 'idle' && thrSwapOn() && thrSwapIn(vcbGod() ? 'bike' : VCB.pick === 'JET' && typeof jetSpawn === 'function' ? 'jet' : 'bike', b)) return; vcbPress(vcbGod() ? 'BIKE' : undefined); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, e => { if (!b._t0) return; e.preventDefault(); e.stopPropagation(); clearTimeout(b._tm); const held = b._held; b._t0 = 0; if (held || ev === 'pointercancel') return; const k = PEZ.lastVeh === 'jet' && typeof jetSpawn === 'function' ? 'jet' : 'bike'; if (thrSwapOn() && thrSwapIn(k, b)) return; vcbPress(k.toUpperCase()); }); document.body.appendChild(b); VCB.btn = b;
  /* (GOD: ALL VEHICLES) the JET cube's own button, docked beside the bike one */
  const j = document.createElement('button'); j.id = 'vcbjet'; j.className = 'vcbx'; j.innerHTML = '<span>✈</span><small>JET</small>'; j.style.display = 'none'; j.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (VCB.st === 'idle' && thrSwapOn() && thrSwapIn('jet', j)) return; if (VCB.st === 'hold' && VCB.cur === 'JET') vcbThrow(); else vcbPress('JET'); }); document.body.appendChild(j); VCB.jbtn = j;
  const st = document.createElement('style'); st.textContent = '#vcbbtn, #vcbjet { position: fixed; left: calc(env(safe-area-inset-left) + 14px); bottom: calc(env(safe-area-inset-bottom) + 34% + 104px); z-index: 6; width: 48px; height: 40px; border-radius: 20px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;'
    + ' color: rgba(255,255,255,.55); border: 1px solid rgba(255,255,255,.22); touch-action: none; opacity: var(--hudop, .85); --c: 0%;'
    + ' background: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(10,14,10,.22) var(--c)); }'
    + ' #vcbbtn span, #vcbjet span { font: 700 15px/1 system-ui, sans-serif; } #vcbbtn small, #vcbjet small { font: 800 7px/1 system-ui, sans-serif; letter-spacing: .12em; }'
    + ' #vcbbtn.ready, #vcbjet.ready { color: #fff; border-color: #36eeff; background: rgba(255,47,196,.32); animation: vcbBreath 1.1s ease-in-out infinite; } #vcbbtn.hold, #vcbjet.hold { color: #fff; border-color: #ff2fc4; background: rgba(255,47,196,.5); }'
    + ' @keyframes vcbBreath { 0%,100% { border-color: #36eeff; background-color: rgba(255,47,196,.22); } 50% { border-color: #ff8ae2; background-color: rgba(255,47,196,.5); } }'
    + ' body.selecting #vcbbtn, body.film #vcbbtn, body.selecting #vcbjet, body.film #vcbjet { display: none !important; }'; document.head.appendChild(st);
  setInterval(() => { if (PEZ.on) return; const m = document.getElementById('bbxbtn'); if (!m) return; const r = m.getBoundingClientRect(); if (!r.width) return; if (innerWidth > innerHeight) { b.style.left = Math.round(r.right + 8) + 'px'; b.style.top = Math.round(r.top) + 'px'; } else { b.style.left = Math.round(r.left) + 'px'; b.style.top = Math.round(Math.max(8, r.top - 48)) + 'px'; } b.style.bottom = 'auto';
    const rb = b.getBoundingClientRect(); j.style.left = Math.round(rb.right + 8) + 'px'; j.style.top = Math.round(rb.top) + 'px'; j.style.bottom = 'auto'; }, 400); }
// ================================================================ THE THROWABLE REVOLVER (Colin, Dec 7: "things that are thrown are all thrown the same way ... the grenade
// button: click any of the other things that are basically balls (the motorcycle, the jet, the music box) and a coloured version of it flies over, hits the
// grenade button and swaps places with it. Or a revolver you spin ... and you throw it exactly the way you throw grenades")
// * THE CYLINDER: the grenade button (06 bombBtn) holds the LOADED throwable: GRENADES (always), the BIKE cube / JET cube (when charged; both with
//   GOD: ALL VEHICLES), the BOOMBOX (when it isn't out). A ring of chambers round the button shows them (a dot each, the loaded one at the top, lit in
//   its colour); the button wears the loaded item's icon + a badge.
// * SELECT (perf THROW SELECT): SWAP = tap the MUSIC / BIKE / JET button: a coloured copy of its icon flies into the grenade button and loads (a revolver
//   click); SPIN = tap / swipe the chamber ring: it turns one chamber (clicks); BOTH (default); OFF = the old separate buttons.
// * THROW: the grenade button's own input, untouched (tap = quick toss, hold = the aim stick / the sling, release = throw): her grenade wind-up + throw,
//   and at the release frame (05 updateThrow -> thrCubeRelease) the cube leaves her hand for the grenade's aimed point instead of a grenade, lands and
//   unfolds as before. The cylinder then goes back to GRENADES. While a cube is loaded her hand holds a small cube, not a grenade.
const THR = { sel: (() => { try { const v = localStorage.getItem('santa.thrsel2'); return ['BOTH', 'SWAP', 'SPIN', 'OFF'].includes(v) ? v : 'SWAP'; } catch (e) { return 'SWAP'; } })(), mode: (() => { try { const v = localStorage.getItem('santa.thrmode'); return ['THROW', 'AUTO', 'SKY DROP'].includes(v) ? v : 'THROW'; } catch (e) { return 'THROW'; } })(), cur: 'nade', ring: null, ico: null, badge: null, proxy: null, inited: false,
  K: { nade: { i: '●', c: '#ffd0ee', n: 'GRENADES' }, bike: { i: '▣', c: '#36eeff', n: 'BIKE' }, jet: { i: '✈', c: '#8fd0ff', n: 'JET' }, box: { i: '♫', c: '#ff5fd2', n: 'BOOMBOX' } } };
function thrSwapOn() { return THR.sel === 'BOTH' || THR.sel === 'SWAP'; }
function thrSpinOn() { return THR.sel === 'BOTH' || THR.sel === 'SPIN'; }
function thrItems() { const L = ['nade']; if (THR.sel === 'OFF' || BBX.sb) return L; const vOK = VCB.on && VCB.st === 'idle' && (VCB.charge >= 1 || vcbGod()), jet = typeof jetSpawn === 'function';
  if (vOK && (vcbGod() || VCB.pick !== 'JET' || !jet)) L.push('bike'); if (vOK && jet && (vcbGod() || VCB.pick === 'JET')) L.push('jet'); if (typeof bbgAllowed === 'function' && bbgAllowed() && BBG.st === 'off') L.push('box'); return L; }
function thrLoad(k, quiet) { if (!thrItems().includes(k)) k = 'nade'; const was = THR.cur; THR.cur = k; if (!quiet && k !== was) { try { sfxSet('ui', .5, .7, .75); } catch (e) {} bbxTone('latch', .7); try { haptic(12); } catch (e) {} } thrDraw(true); }
function thrSpin(d) { const L = thrItems(); if (L.length < 2) { thrLoad('nade', true); return; } const i = Math.max(0, L.indexOf(THR.cur)); THR.dir = d * 360 / L.length; thrLoad(L[(i + d + L.length) % L.length]);
  for (let q = 0; q < 2; q++) setTimeout(() => { try { sfxSet('ui', .25, 1.5 + q * .2, 1.6 + q * .2); } catch (e) {} }, 40 + q * 55); }
/* SWAP: the coloured copy of the source button's icon flies into the grenade button, then loads */
function thrSwapIn(k, src) { if (k === 'bike' || k === 'jet') PEZ.lastVeh = k; if (k === 'bike') vcbBikeEnsure(); if (!thrItems().includes(k) || typeof bombBtn === 'undefined') return false; const a = src.getBoundingClientRect(), b = bombBtn.getBoundingClientRect(); if (!b.width) return false; const K = THR.K[k];
  const f = document.createElement('div'); f.textContent = K.i; f.style.cssText = `position:fixed;left:${a.left + a.width / 2 - 20}px;top:${a.top + a.height / 2 - 20}px;width:40px;height:40px;border-radius:20px;z-index:40;pointer-events:none;display:flex;align-items:center;justify-content:center;font:800 20px/1 system-ui,sans-serif;color:#fff;background:${K.c};border:2px solid #fff;opacity:.95`;
  document.body.appendChild(f); THR.flying = f; const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2); try { sfxSet('whoosh', .35, 1.3, 1.45); } catch (e) {}
  f.animate([{ transform: 'translate(0,0) scale(1) rotate(0)' }, { transform: `translate(${dx * .5}px,${dy * .5 - 40}px) scale(1.25) rotate(200deg)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.8) rotate(360deg)` }], { duration: THR.swapMs || 420, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => { f.remove(); THR.flying = null; THR.dir = 90; thrLoad(k); try { thrAfterLoad(k); } catch (er) { console.warn('throw mode', er); }
    try { bombBtn.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 180 }); } catch (e) {} }; return true; }
/* the release frame (05 updateThrow): a loaded cube leaves her hand for the grenade's aimed point instead of a grenade */
function thrCubeRelease(hand, tgt) { if (THR.cur === 'nade' || THR.sel === 'OFF') return false; const k = THR.cur; if (!thrItems().includes(k)) { thrLoad('nade', true); return false; }
  const P = player, to = new THREE.Vector3(tgt.x, tgt.y, tgt.z); try { const g = groundUnder(to.x, to.z, to.y + 1.5); if (g > to.y - 4) to.y = g; } catch (e) {} const d = Math.hypot(to.x - hand.x, to.z - hand.z), T = (.45 + d * .055) * (typeof slLoft === 'function' ? slLoft() : 1), H = 0;
  /* (1304, his 'the arc is flat') the GRENADE's own lob: the same velocity solve (05 throwVel), the same gravity, the same flight time -- so the cube flies the dotted arc */
  const v0 = typeof throwVel === 'function' ? throwVel(hand, to, new THREE.Vector3()) : null;
  try { if (k === 'box') { const K = bbgKit(); BBG.a.copy(hand); BBG.b.copy(to); BBG.yaw = Math.atan2(P.pos.x - to.x, P.pos.z - to.z); BBX.f = BBX.fT = 0; BBX._f = -1; BBX.fDur = BBG.dur; K.root.visible = true; K.root.position.copy(hand); BBG.st = 'fly'; BBG.t = 0; BBG.closed = false; BBG.T = T; BBG.H = H; BBG.v0 = v0;
      if (BBX.throwP0 == null) { BBX.throwP0 = renderer.info.programs.length; BBX.throwT = performance.now(); } }
    else { vcbBuild(); VCB.cur = k === 'jet' ? 'JET' : 'BIKE'; VCB.g.visible = true; vcbLids(0, 0); VCB.a.copy(hand); VCB.b.copy(to); VCB.yaw = P.yaw; VCB.charge = 0; VCB.st = 'fly'; VCB.t = 0; VCB.T = T; VCB.H = H; VCB.v0 = v0; VCB.g.position.copy(hand); } } catch (e) { console.warn('throw cube', e); return false; }
  THR.thrown = (THR.thrown || 0) + 1; thrLoad('nade', true); return true; }
/* the SLINGSHOT (12d) throws straight from the pouch, no release frame: with a cube loaded the cube leaves the pouch for the sling's target instead */
setTimeout(() => { if (typeof slingRelease !== 'function') return; slingRelease = (sr => function (G) { if (!G || !G.sling || THR.cur === 'nade' || THR.sel === 'OFF') return sr.apply(this, arguments);
  const P = player; if (nadeCd > 0 || P.rollT > 0 || GF.kind !== 'flat' || !model) return true; const t = gbTarget(G); if (!t) return true; const from = SLSHOT.pouchW.lengthSq() > 0 ? SLSHOT.pouchW.clone() : handPos(new THREE.Vector3());
  P.yaw = Math.atan2(t.x - P.pos.x, t.z - P.pos.z); SLSHOT.rel = true; SLSHOT.relE = typeof ssPull === 'function' ? ssPull(G.kx, G.ky) : 1; let ok = false; try { ok = thrCubeRelease(from, t); } finally { SLSHOT.rel = false; } if (!ok) return sr.apply(this, arguments); /* the sling's own (flatter) loft, as its preview */ nadeCd = SLSHOT.cd; SLSHOT.whip = { t: 0, b0: SLSHOT.back }; SLSHOT.e = 0;
  try { sfxSet('whoosh', .5, 1.55, 1.8); haptic(22); } catch (e) {} BSLING.notch = 0; return true; })(slingRelease); }, 0);
// ================================================================ THE PEZ STACK (Colin, Dec 7: "think of that section like a PEZ machine: the bottom one is the closest it can
// get to you, spot number one. Every time you get something it goes into spot two, then three. If you use something in spot two and there's something
// above it, they all move down a notch. Always as close to your thumb as they can be, without intersecting where your thumb typically is")
// * ONE column on the left (safe-area aware): the 'ultimate powers' -- MUSIC (the boombox), BIKE, JET, future summons. Slot 1 = just ABOVE the X-ray goggles
//   button (it stays where it is, above the left thumb's pad zone); slots stack upward. An item ENTERS at the next free slot (a pop-in); when one leaves (used,
//   loaded into the grenade slot, not charged) everything above it SLIDES DOWN a notch (eased, CSS transition on top, no pops).
// * In landscape the column sits just right of the power-up grid when the grid is in its way, the same bottom-up order.
// * The CAMERA button moves up out of the stack: under the bars, top-left (CAMERA BUTTON: HIGH, default; OLD = where it was).
// * A vehicle button is IN the stack only when it's ready (charged, or GOD: ALL VEHICLES); the loaded one is out (it's in the grenade slot).
// Perf MISC: LEFT STACK: PEZ / OLD, CAMERA BUTTON: HIGH / OLD, THROW MODE: THROW / AUTO / SKY DROP.
const PEZ = { mode: (() => { try { const v = localStorage.getItem('santa.pez2'); return ['SMART', 'PEZ', 'OLD'].includes(v) ? v : 'SMART'; } catch (e) { return 'SMART'; } })(), lastVeh: 'bike', on: true, camHigh: (() => { try { return localStorage.getItem('santa.camhigh') !== '0'; } catch (e) { return true; } })(),
  order: [], h: 40, gap: 10, ids: ['bbxbtn', 'vcbbtn', 'vcbjet'], st: null };
function pezWants(id) { const e = document.getElementById(id); if (!e) return false; if (typeof selecting !== 'undefined' && selecting) return false;
  if (id === 'bbxbtn') { if (typeof BBG === 'undefined' || !(bbgAllowed() || BBG.st !== 'off')) return false; return !(THR.cur === 'box'); }
  if (id === 'vcbbtn') { if (!VCB.on || BBX.sb) return false; if (VCB.st !== 'idle' && VCB.cur !== 'JET') return VCB.st === 'hold'; const ready = VCB.charge >= 1 || vcbGod(); if (!ready) return false; return THR.cur !== 'bike' && !(THR.cur === 'jet' && !vcbGod()); }
  if (id === 'vcbjet') { if (!VCB.on || BBX.sb || !vcbGod() || typeof jetSpawn !== 'function') return false; if (VCB.st === 'hold' && VCB.cur === 'JET') return true; return VCB.st === 'idle' && THR.cur !== 'jet'; }
  if (PEZ.extra[id]) { try { return !!PEZ.extra[id](); } catch (e) { return false; } } return false; }
/* a future summon / power item joins the stack: PEZ.add('its-button-id', () => is it ready) */
/* (Dec 9) the robot SUMMON button ('hbsum', 05w) sits DIRECTLY ABOVE the goggles in every layout (the stack is built bottom-up) */
function pezAboveGog(w) { const i = w.indexOf('hbsum'); if (i < 0 || w.indexOf('gog') < 0) return w; w.splice(i, 1); w.splice(w.indexOf('gog') + 1, 0, 'hbsum'); return w; }
PEZ.on = PEZ.mode !== 'OLD'; PEZ.extra = {}; PEZ.add = (id, wants) => { PEZ.extra[id] = wants; if (!PEZ.ids.includes(id)) PEZ.ids.push(id); };
function pezStyle() { if (PEZ.st) return; PEZ.st = document.createElement('style'); PEZ.st.textContent = /* (1318, his landscape: 'that box + the column eat a quarter of the screen') LANDSCAPE SMART: the power-up grid becomes ONE narrow frameless column (no frame, no empty-slot circles, 36 px buttons); the ultimates sit in a second narrow column right beside it, 40 x 34 */
    'body.pezland #pwrail.lgrid { display: flex !important; flex-direction: column !important; width: auto !important; min-height: 0 !important; height: auto !important; padding: 0 !important; gap: 6px !important; background: none !important; border-color: transparent !important; clip-path: none !important; }'
    + ' body.pezland #pwrail.lgrid > * { width: 36px !important; height: 36px !important; } body.pezland #bbxbtn, body.pezland #vcbbtn, body.pezland #vcbjet { width: 40px !important; height: 34px !important; border-radius: 17px !important; } body.pezland #bbxbtn small, body.pezland #vcbbtn small, body.pezland #vcbjet small { font-size: 6px !important; }'
    + ' .pezi { transition: top var(--pezt, .28s) cubic-bezier(.3,.9,.4,1.15), left var(--pezt, .28s) ease; } .pezo { visibility: hidden !important; pointer-events: none !important; }'; document.head.appendChild(PEZ.st); }
/* the other left-side elements, as rects (each visible rail button, the camera, the goggles, the bars, the gun label) */
function pezObstacles() { const out = [], add = e => { if (!e) return; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.left < innerWidth * .5) { r.el = e; out.push(r); } };
  const rail = typeof invRail === 'function' ? invRail() : null; if (rail && getComputedStyle(rail).display !== 'none') { const rr = rail.getBoundingClientRect(); for (const c of rail.children) { const q = c.getBoundingClientRect(); if (q.bottom <= rr.top + 1 || q.top >= rr.bottom - 1) continue; /* scrolled out of the rail's window: not on screen */ add(c); const o = out[out.length - 1]; if (o && o.el === c) { const t = Math.max(o.top, rr.top), b = Math.min(o.bottom, rr.bottom); out[out.length - 1] = { left: o.left, right: o.right, top: t, bottom: b, width: o.width, height: b - t, el: c }; } } }
  for (const id of ['cam', 'gog', 'hudstack', 'wpnlabel']) add(document.getElementById(id)); return out; }
/* the readout: how many px the left column's rects overlap (0 = clean) -- every pair among the obstacles + the stack's own buttons */
function pezOverlap() { const R = pezObstacles().filter(r => r.top > 30), mine = PEZ.ids.map(id => document.getElementById(id)).filter(e => e && !e.classList.contains('pezo') && getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); r.el = e; return r; }).filter(r => r.width);
  const all = [...R, ...mine]; let px = 0; PEZ.ovPairs = []; for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) { const A = all[a], B = all[b]; if (A.el && B.el && (A.el.contains(B.el) || B.el.contains(A.el))) continue; /* a child inside its own panel (the gun label on the bars) is not an overlap */
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top); if (w > 1 && h > 1) { px += Math.round(h); PEZ.ovPairs.push([(A.el && (A.el.id || A.el.title || A.el.className)) || 'pez', (B.el && (B.el.id || B.el.title || B.el.className)) || 'pez', Math.round(h)]); } } return px; }
/* how far the left HUD reaches in from the safe edge (rail buttons, the ultimates, the goggles / camera), px */
function pezWidth() { const sal = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0, R = pezObstacles().filter(r => r.el && r.el.id !== 'hudstack' && r.el.id !== 'wpnlabel'), mine = PEZ.ids.map(id => document.getElementById(id)).filter(e => e && !e.classList.contains('pezo') && getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect()).filter(r => r.width);
  const all = [...R, ...mine]; return all.length ? Math.round(Math.max(...all.map(r => r.right)) - sal) : 0; }
// (1353, his 1351 shot: "move MUSIC up next to the camera ... the left buttons should match the right column: same size, same look, same vertical rhythm,
// the most-used lowest, in thumb reach, matching the right column's height band") LEFT BUTTONS: MATCH (portrait, default): JET / BIKE / the goggles become the
// right column's 50 px glass circles (icon only, the same fill + border), stacked bottom-up from the right column's lowest button (BIKE lowest, then JET,
// then the goggles) on its 62 px rhythm, round the power-up rail; MUSIC sits beside the camera at the top. PILLS = the 1316 layout.
PEZ.match = (() => { try { return localStorage.getItem('santa.lmatch') !== '0'; } catch (e) { return true; } })();
const PZI = { bike: '<svg class="lic" viewBox="0 0 24 24" width="26" height="26"><circle cx="5.5" cy="16" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18.5" cy="16" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 16l4-6h5l4 6M9.5 10l-1.5-3h-2.5M14.5 10l2-3h2.5M11 13.5h3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jet: '<svg class="lic" viewBox="0 0 24 24" width="26" height="26"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12h12.2l5 2-5 2H3.5z"/><path d="M4.6 12L3.6 9.2h2l1.4 2.8"/><path d="M8.2 12c.5-1.3 1.6-1.9 3.3-1.9"/><path d="M14.6 12l1.2-3h1.9"/><path d="M10.6 16v1.8"/><rect x="6" y="17.8" width="9.2" height="3" rx="1.5"/></g><path d="M8 23h1.6M11.6 23h1.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></svg>', /* (Colin, on 1777) the JET BIKE, side on: hull + nose, saddle, bars, tail fin, a booster pod on its arm, hover dashes -- was a plane */

  music: '<svg class="lic" viewBox="0 0 24 24" width="22" height="22"><path d="M9 17.5V5.5l10-2v12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.6" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.6" fill="currentColor"/></svg>' };
PEZ.one = (() => { try { return localStorage.getItem('santa.lone') !== '0'; } catch (e) { return true; } })();
PEZ.gogLow = (() => { try { return localStorage.getItem('santa.goglow') !== '0'; } catch (e) { return true; } })();
function pezMatchStyle() { if (PEZ.mst) return; PEZ.mst = document.createElement('style'); PEZ.mst.textContent = 'body.lhud #vcbbtn, body.lhud #vcbjet, body.lhud #bbxbtn, body.lhud #gog { width: 50px !important; height: 50px !important; border-radius: 25px !important; padding: 0 !important; border: 1px solid rgba(255,255,255,.3) !important; color: rgba(255,214,244,.92) !important; }'
    + ' body.lhud #vcbbtn, body.lhud #vcbjet, body.lhud #bbxbtn { background-color: rgba(10,14,10,.3) !important; } body.lhud #vcbbtn { background-image: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(0,0,0,0) var(--c)) !important; }'
    + ' body.lhud #vcbbtn.ready, body.lhud #vcbjet.ready { border-color: #36eeff !important; background-color: rgba(255,47,196,.26) !important; } body.lhud #vcbbtn.hold, body.lhud #vcbjet.hold { border-color: #ff2fc4 !important; background-color: rgba(255,47,196,.45) !important; }'
    + ' body.lhud #vcbbtn > span, body.lhud #vcbbtn > small, body.lhud #vcbjet > span, body.lhud #vcbjet > small, body.lhud #bbxbtn > span, body.lhud #bbxbtn > small { display: none !important; } .lic { display: none; } body.lhud .lic { display: block; }'
    + ' body.lhud #bbxbtn { width: 44px !important; height: 44px !important; }'; document.head.appendChild(PEZ.mst);
  for (const [id, k] of [['vcbbtn', 'bike'], ['vcbjet', 'jet'], ['bbxbtn', 'music']]) { const e = document.getElementById(id); if (e && !e.querySelector('.lic')) e.insertAdjacentHTML('beforeend', PZI[k]); } }
function pezMatch() { const land = innerWidth > innerHeight, on = PEZ.on && PEZ.mode === 'SMART' && PEZ.match && !land && !(typeof selecting !== 'undefined' && selecting); document.body.classList.toggle('lhud', on); if (!on) return false;
  pezStyle(); pezMatchStyle(); const vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, S = 50, STEP = 62, sal = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0, x = 14 + sal;
  // the band: down to the right column's lowest button (the grenade / the reload)
  let floor = innerHeight * .73; const rb = ['bombbtn', 'arBtn'].map(id => document.getElementById(id)).filter(vis).map(e => e.getBoundingClientRect()); if (rb.length) floor = Math.max(...rb.map(r => r.bottom));
  const gog = document.getElementById('gog'), hasG = vis(gog) || (gog && gog.dataset.pz === '1'), veh = [...['vcbbtn', 'vcbjet'].filter(pezWants), ...PEZ.ids.filter(id => PEZ.extra[id] && pezWants(id))];
  const want = pezAboveGog(PEZ.gogLow ? [...(hasG ? ['gog'] : []), ...veh] : [...veh, ...(hasG ? ['gog'] : [])]);
  const obs = pezObstacles().filter(r => !r.el || (r.el.id !== 'gog' && r.el.id !== 'hudstack' && r.el.id !== 'wpnlabel'));
  const hs = document.getElementById('hudstack'), ceil = hs && hs.getBoundingClientRect().height ? hs.getBoundingClientRect().bottom + 90 : 120; const pos = [], xs = []; let y = floor;
  const hitAt = (xx, top) => obs.find(r => r.left < xx + S && r.right > xx - 2 && r.top < top + S + 3 && r.bottom > top - 3);
  if (PEZ.gogLow) { /* (his: 'the goggles went to the TOP -- that's not reachable') LOW: the goggles take the lowest slot; what doesn't fit under the power-up rail goes
       in a second column beside it (x + STEP), bottom-up from the same floor -- everything stays in the right column's low band, nothing jumps over the rail */
    let y0 = floor, y1 = floor, x1 = x + STEP; for (const id of want) { const t0 = y0 - S; if (!hitAt(x, t0) && t0 >= ceil) { pos.push(t0); xs.push(x); y0 = t0 - (STEP - S); continue; }
      let t1 = y1 - S, g = 0; while (hitAt(x1, t1) && g++ < 12) t1 = hitAt(x1, t1).top - (STEP - S) - S; pos.push(t1); xs.push(x1); y1 = t1 - (STEP - S); y0 = -1e9; } }
  else for (let k = 0; k < want.length; k++) { let top = y - S, g = 0; for (;;) { const hit = hitAt(x, top); if (!hit || g++ > 12) break; top = hit.top - (STEP - S) - S; } pos.push(top); xs.push(x); y = top - (STEP - S); }
  PEZ.collapsed = false; PEZ.order = want.slice();
  for (const id of [...PEZ.ids, 'gog']) { const e = document.getElementById(id); if (!e || id === 'bbxbtn') continue; const i = want.indexOf(id); if (i < 0) { if (id !== 'gog') { e.classList.add('pezo'); e.dataset.pz = ''; } continue; }
    const top = Math.round(Math.max(ceil, pos[i])), left = Math.round(xs[i]); if (e.dataset.pz !== '1') { e.classList.remove('pezi'); e.style.top = top + 'px'; e.style.left = left + 'px'; e.style.bottom = 'auto'; void e.offsetWidth; e.classList.add('pezi'); e.dataset.pz = '1'; }
    else { if (e.style.top !== top + 'px') e.style.top = top + 'px'; if (e.style.left !== left + 'px') e.style.left = left + 'px'; e.style.bottom = 'auto'; } if (id !== 'gog') e.classList.remove('pezo'); }
  // the camera HIGH, MUSIC beside it
  const cam = document.getElementById('cam'), mus = document.getElementById('bbxbtn'); if (vis(cam) && PEZ.camHigh && hs) { const r = hs.getBoundingClientRect(); cam.style.top = Math.round(r.bottom + 26) + 'px'; cam.style.bottom = 'auto'; cam.dataset.pzcam = '1'; }
  if (mus) { if (pezWants('bbxbtn')) { let l = x, t = (hs ? hs.getBoundingClientRect().bottom : 100) + 26; if (vis(cam)) { const r = cam.getBoundingClientRect(); l = r.right + 10; t = r.top + (r.height - 44) / 2; }
      mus.style.left = Math.round(l) + 'px'; mus.style.top = Math.round(t) + 'px'; mus.style.bottom = 'auto'; mus.classList.remove('pezo'); mus.dataset.pz = '1'; } else { mus.classList.add('pezo'); mus.dataset.pz = ''; } }
  return true; }
// ---- the WEAPON FOLD BUTTON (08 #railfold, the '-' over the weapon buttons that folds them into one pill): his 'I don't know why you would minimize two
// buttons into one... it's just extra stuff' -> hidden (perf WEAPON FOLD BUTTON, default OFF). A rack already folded is unfolded once, so nothing is stuck.
const FOLDB = { on: (() => { try { return localStorage.getItem('santa.foldbtn') === '1'; } catch (e) { return false; } })(), st: null };
function foldbApply() { if (!FOLDB.st) { FOLDB.st = document.createElement('style'); document.head.appendChild(FOLDB.st); } FOLDB.st.textContent = FOLDB.on ? '' : '#railfold { display: none !important; }';
  if (!FOLDB.on) try { if (typeof HPILL !== 'undefined' && HPILL.st && HPILL.st.rail) { HPILL.st.rail = 0; if (typeof hpillSave === 'function') hpillSave(); if (typeof hpillTick === 'function') hpillTick(true); } } catch (e) {} }
setTimeout(foldbApply, 0);
// ---- SAFE AREAS (his 1491 landscape: the left buttons under the iPhone's camera cut-out). The HUD placed from JS read --sal / --sar / --sab, which were
// never defined (= 0). A probe with env(safe-area-inset-*) padding is read on resize / rotation (and every 2 s) into those vars, in px, on :root; a debug
// override (JAX.bbx.SAFE.ov = { l, r, t, b }) stands in for a phone in a headless test.
const SAFE = { l: 0, r: 0, t: 0, b: 0, ov: null, el: null };
function safeRead() { if (!SAFE.el) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(d); SAFE.el = d; }
  const cs = getComputedStyle(SAFE.el), o = SAFE.ov || {}; const v = { l: o.l ?? (parseFloat(cs.paddingLeft) || 0), r: o.r ?? (parseFloat(cs.paddingRight) || 0), t: o.t ?? (parseFloat(cs.paddingTop) || 0), b: o.b ?? (parseFloat(cs.paddingBottom) || 0) };
  const R = document.documentElement.style; for (const [k, n] of [['l', '--sal'], ['r', '--sar'], ['t', '--sat'], ['b', '--sab']]) if (SAFE[k] !== v[k] || !R.getPropertyValue(n)) { SAFE[k] = v[k]; R.setProperty(n, v[k] + 'px'); } }
addEventListener('resize', () => setTimeout(safeRead, 60)); addEventListener('orientationchange', () => setTimeout(safeRead, 250)); setInterval(safeRead, 2000); setTimeout(safeRead, 0);
// ---- HUD LAYOUT: CORE BAR (his, on 1491: 'the core ones -- the robot, the goggles, for now the bike + the jet -- along the bottom, in the middle or the
// corners, easy for the fingers but out of the way; the left side for the power-ups'). The pads float (a touch on either half becomes that stick), so the
// least-used strip is the bottom middle, just over the home bar: the CORE BAR = ROBOT (05w #hbsum), GOGGLES, JET, BIKE in one row, one style (46 px glass
// circles, the same SVG icons in both orientations: no more pink-filled labels in landscape vs the cyan outline in portrait), centred between the safe
// edges. The JET + BIKE are next to each other so they can later fold into one BACKPACK slot. The LEFT COLUMN = the power-up rail (all of it) + MUSIC +
// the camera. OLD = the 1421 one-column layout. Perf: HUD LAYOUT.
const HUDL = { flush: (() => { try { return localStorage.getItem('santa.dockflush') !== '0'; } catch (e) { return true; } })(), dock: (() => { try { return localStorage.getItem('santa.dock') !== '0'; } catch (e) { return true; } })(), core: (() => { try { return localStorage.getItem('santa.hudl') !== 'OLD'; } catch (e) { return true; } })(), /* (no LS here: it is declared further down this part) */ ids: ['hbsum', 'gog', 'vcbjet', 'vcbbtn'], S: 46, G: 12, st: null };
function hudlStyle() { if (HUDL.st) return; HUDL.st = document.createElement('style'); const sel = k => HUDL.ids.map(id => 'body.corebar #' + id + k + ', body.corebar.pezland #' + id + k + ', body.corebar.lhud #' + id + k).join(', ');
  HUDL.st.textContent = sel('') + ' { width: 46px !important; height: 46px !important; border-radius: 23px !important; padding: 0 !important; border: 1px solid rgba(255,255,255,.34) !important; background-color: rgba(10,14,10,.3) !important; color: rgba(255,214,244,.92) !important; display: flex !important; align-items: center !important; justify-content: center !important; box-shadow: none !important; }'
    + ' body.corebar #vcbbtn > span, body.corebar #vcbbtn > small, body.corebar #vcbjet > span, body.corebar #vcbjet > small { display: none !important; } body.corebar #vcbbtn .lic, body.corebar #vcbjet .lic, body.corebar #gog .lic { display: block !important; }'
    + ' body.corebar #vcbbtn { background-image: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(0,0,0,0) var(--c)) !important; } body.corebar #vcbbtn.ready, body.corebar #vcbjet.ready { border-color: #36eeff !important; } body.corebar #vcbbtn.hold, body.corebar #vcbjet.hold { border-color: #ff2fc4 !important; background-color: rgba(255,47,196,.45) !important; }'
    + ' body.corebar #gog svg, body.corebar #hbsum svg { width: 24px !important; height: 24px !important; }'
    + ' ' + HUDL.ids.map(id => 'body.corebar.cdock #' + id + ', body.corebar.cdock.pezland #' + id + ', body.corebar.cdock.lhud #' + id).join(', ') + ' { width: 58px !important; height: 46px !important; border-radius: 16px 16px 0 0 !important; border-bottom: 0 !important; background-color: rgba(12,14,22,.55) !important; background-image: linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 55%) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18) !important; }'
    + ' body.corebar.cdock #vcbbtn { background-image: linear-gradient(0deg, rgba(54,238,255,.30) var(--c), rgba(0,0,0,0) var(--c)), linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 55%) !important; }'
    + ' ' + HUDL.ids.map(id => 'html.dk body.corebar #' + id + ', html.dk body.corebar.pezland #' + id).join(', ') + ' { width: calc(46px * var(--dk)) !important; height: calc(46px * var(--dk)) !important; border-radius: calc(23px * var(--dk)) !important; }'
    + ' ' + HUDL.ids.map(id => 'html.dk body.corebar.cdock #' + id + ', html.dk body.corebar.cdock.pezland #' + id).join(', ') + ' { width: calc(58px * var(--dk)) !important; height: calc(46px * var(--dk)) !important; border-radius: calc(16px * var(--dk)) calc(16px * var(--dk)) 0 0 !important; }'
    + ' html.dk body.corebar #gog svg, html.dk body.corebar #hbsum svg, html.dk body.corebar .lic { width: calc(24px * var(--dk)) !important; height: calc(24px * var(--dk)) !important; }'
    + ' html.dk #bbxbtn { transform: scale(var(--dk)); transform-origin: 0 100%; } /* (1599) desktop: the MUSIC button */'
    + ' #fpschip.coremini { top: var(--fpsT) !important; right: var(--fpsR) !important; left: auto !important; } .trshide { display: none !important; }';
  document.head.appendChild(HUDL.st); }
function coreBarIds() { const vis = e => e && getComputedStyle(e).display !== 'none'; const out = []; for (const id of HUDL.ids) { const e = document.getElementById(id); if (!e) continue;
    if (typeof PEZ !== 'undefined' && PEZ.ids.includes(id)) { if (typeof pezWants === 'function' && !pezWants(id)) { e.classList.add('pezo'); continue; } e.classList.remove('pezo'); } else if (!vis(e)) continue;
    if ((id === 'vcbbtn' || id === 'vcbjet') && !e.querySelector('.lic')) e.insertAdjacentHTML('beforeend', PZI[id === 'vcbbtn' ? 'bike' : 'jet']); out.push(e); } return out; }
function coreBar() { const on = HUDL.core && !(typeof selecting !== 'undefined' && selecting); document.body.classList.toggle('corebar', on); if (!on) return false; hudlStyle(); if (typeof pezMatchStyle === 'function') pezMatchStyle();
  document.body.classList.toggle('cdock', HUDL.dock); /* (his, on 1530: 'along the bottom bottom... the bottoms flat against the wall... side to side, a bit of flat between') BOTTOM DOCK: the row sits ON the bottom safe edge as one strip of flat-bottomed, round-topped tabs */
  const dk = document.documentElement.classList.contains('dk') ? (window.DKS || 1) : 1; /* (1599, desktop pass 5: the HUD) the bottom row sizes from the desktop scale (index --dk; phones 1) */
  const L = coreBarIds(), S = (HUDL.dock ? 58 : HUDL.S) * dk, Hh = (HUDL.dock ? 46 : HUDL.S) * dk, G = (HUDL.dock ? 4 : HUDL.G) * dk, n = L.length; if (!n) return true; const AH = window.__APPFIT && window.__APPFIT.on ? window.__APPFIT.H : innerHeight, w = n * S + (n - 1) * G, cx = (SAFE.l + innerWidth - SAFE.r) / 2, y = Math.round(AH - (HUDL.dock && HUDL.flush ? 0 : SAFE.b) - (HUDL.dock ? 0 : 12) - Hh) /* (his, on 1793: 'the bottom of those buttons aligns with the bottom of the screen') FLUSH: the dock's flat bottom ON the screen edge, over the home-indicator strip (a tap there is a tap; only an upward swipe is the system's) */;
  L.forEach((e, i) => { const x = Math.round(cx - w / 2 + i * (S + G)); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.bottom = 'auto'; e.style.right = 'auto'; e.dataset.pz = '1'; });
  HUDL.rect = { x: Math.round(cx - w / 2), y, w, h: Hh }; return true; }
/* the debug readouts: the mini FPS pill (his 'the 30 badge floats off the gun' -- it is the FPS pill, not ammo) gets its own spot under the map with 'fps' on
   it; the full 'fps . worst . res . draws' line hides while the pill is collapsed, else sits clear of the bars (portrait: under the map row) */
function coreReadouts() { if (!HUDL.core || typeof FPSC === 'undefined') return; const map = document.getElementById('thudmap') || document.getElementById('minimap'), hs = document.getElementById('hudstack');
  const mr = map && map.getBoundingClientRect(), base = Math.max(mr && mr.height ? mr.bottom : 0, hs && hs.getBoundingClientRect().height ? hs.getBoundingClientRect().bottom : 0) + 6;
  const E = FPSC.el; if (E) { E.classList.toggle('coremini', !!FPSC.mini); if (FPSC.mini) { const HF = typeof HLAY !== 'undefined' && HLAY.on && HLAY.fps; E.style.setProperty('--fpsT', (HF ? HF[1] : Math.round(mr && mr.height ? mr.bottom + 4 : base)) + 'px'); E.style.setProperty('--fpsR', (HF ? HF[0] : Math.round(SAFE.r + 8)) + 'px');   /* (HLAY: the solver's spot) */ if (/^\d+$/.test(E.textContent)) E.textContent += ' fps'; } }
  if (typeof TRES !== 'undefined' && TRES.el) TRES.el.classList.toggle('trshide', !(typeof selecting !== 'undefined' && selecting)); /* in play the FPS chip / pill already carries it: the duplicate line (it sat ghosted behind the bars) shows on the title only */ }
// ---- LEFT COLUMN: ONE (his, on 1403: 'the JET sits one column over and sticks out -- nothing should really be sticking out'): every left button in ONE
// aligned column at the safe edge, in thumb reach, nothing overlapping, both orientations. Bottom-up from the floor: the goggles, BIKE, JET (+ the other
// summons; landscape: MUSIC too, the camera is hidden there), then the POWER-UP RAIL moved up to sit right above them (its max-height = the room left: it
// scrolls if it holds more than fits), the camera on top (portrait, with MUSIC beside it, as 1353). Out of room -> the two vehicles fold into the ONE
// VEHICLE slot (tap = the last used, hold = switch: the 1308 fold). Floor: portrait = the right column's lowest button; landscape = near the bottom.
// TWO = the 1403 layout (the vehicles in a second column beside the rail).
function pezOneOff() { const rail = typeof invRail === 'function' ? invRail() : null; if (rail && rail.dataset.one != null) { rail.style.top = rail.dataset.one; rail.style.maxHeight = rail.dataset.oneMh; if (rail.dataset.oneOv != null) { rail.style.overflowY = ''; rail.style.overflowX = ''; rail.style.overflow = rail.dataset.oneOv; delete rail.dataset.oneOv; } delete rail.dataset.one; delete rail.dataset.oneMh; } }
function pezOne() { const land = innerWidth > innerHeight, sel = typeof selecting !== 'undefined' && selecting;
  if (!PEZ.one || !PEZ.on || PEZ.mode !== 'SMART' || sel || (!land && !PEZ.match)) { pezOneOff(); return false; }
  document.body.classList.toggle('lhud', !land); document.body.classList.toggle('pezland', land); PEZ.h = land ? 34 : 40; PEZ.gap = land ? 6 : 10; pezStyle(); if (!land) pezMatchStyle();
  const vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, css = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0, x = 14 + css('--sal');
  const G = land ? 6 : 10, H = id => land ? (id === 'gog' ? 40 : 34) : 50, W = id => land ? (id === 'gog' ? 48 : 40) : 50;
  let floor; if (land) floor = innerHeight - css('--sab') - 12; else { floor = innerHeight * .73; const rb = ['bombbtn', 'arBtn'].map(id => document.getElementById(id)).filter(vis).map(e => e.getBoundingClientRect()); if (rb.length) floor = Math.max(...rb.map(r => r.bottom)); }
  const hs = document.getElementById('hudstack'), cam = document.getElementById('cam'), mus = document.getElementById('bbxbtn'), gog = document.getElementById('gog'), rail = typeof invRail === 'function' ? invRail() : null;
  let ceil = hs && hs.getBoundingClientRect().height ? hs.getBoundingClientRect().bottom + (land ? 8 : 26) : 100;
  if (!land && vis(cam) && PEZ.camHigh) { cam.style.top = Math.round(ceil) + 'px'; cam.style.bottom = 'auto'; cam.dataset.pzcam = '1'; ceil = ceil + cam.getBoundingClientRect().height + G; }
  const core = HUDL.core; const hasG = !core && (vis(gog) || (gog && gog.dataset.pz === '1')); let veh = core ? PEZ.ids.filter(id => id !== 'bbxbtn' && !HUDL.ids.includes(id) && PEZ.extra[id] && pezWants(id)) : [...['vcbbtn', 'vcbjet'].filter(pezWants), ...PEZ.ids.filter(id => id !== 'bbxbtn' && PEZ.extra[id] && pezWants(id))];
  if (land && pezWants('bbxbtn')) veh.push('bbxbtn');
  const railH = rail && vis(rail) ? Math.min(rail.scrollHeight, 400) : 0, railMin = Math.min(railH, land ? 82 : 92) /* the rail may scroll: at least two power-ups showing */, need = list => list.reduce((a, id) => a + H(id) + G, 0) + (railMin ? railMin + G : 0);
  PEZ.collapsed = false; if (need([...(hasG ? ['gog'] : []), ...veh]) > floor - ceil && veh.includes('vcbbtn') && veh.includes('vcbjet')) { PEZ.collapsed = true; veh = veh.filter(id => id !== 'vcbjet'); }
  const want = pezAboveGog([...(hasG ? ['gog'] : []), ...veh]); let y = floor; PEZ.order = want.slice();
  for (const id of [...PEZ.ids, 'gog']) { const e = document.getElementById(id); if (!e) continue; if (!land && id === 'bbxbtn') continue; if (core && HUDL.ids.includes(id)) continue; const i = want.indexOf(id);
    if (i < 0) { if (id !== 'gog') { e.classList.add('pezo'); e.dataset.pz = ''; } continue; } }
  for (const id of want) { const e = document.getElementById(id); if (!e) continue; const top = Math.round(Math.max(ceil, y - H(id))), left = Math.round(x + (land ? (48 - W(id)) / 2 : 0));
    if (e.dataset.pz !== '1') { e.classList.remove('pezi'); e.style.top = top + 'px'; e.style.left = left + 'px'; e.style.bottom = 'auto'; void e.offsetWidth; e.classList.add('pezi'); e.dataset.pz = '1'; }
    else { if (e.style.top !== top + 'px') e.style.top = top + 'px'; if (e.style.left !== left + 'px') e.style.left = left + 'px'; e.style.bottom = 'auto'; } if (id !== 'gog') e.classList.remove('pezo'); y = top - G; }
  if (rail && vis(rail)) { if (rail.dataset.one == null) { rail.dataset.one = rail.style.top || ''; rail.dataset.oneMh = rail.style.maxHeight || ''; }
    /* whole power-ups only: the visible height snaps to a whole number of rail buttons (it scrolls for the rest), sitting right on top of the stack */
    const kids = [...rail.children].filter(c => getComputedStyle(c).display !== 'none'), kh = kids.length ? kids[0].getBoundingClientRect().height : 40, kg = parseFloat(getComputedStyle(rail).rowGap || getComputedStyle(rail).gap) || 8, pad = 4;
    const room = y - ceil, n = Math.max(1, Math.min(kids.length, Math.floor((room - pad + kg) / (kh + kg)))), h = Math.min(railH, n * kh + (n - 1) * kg + pad);
    rail.style.top = Math.round(y - h) + 'px'; rail.style.maxHeight = Math.round(h) + 'px'; if (rail.style.overflowY !== 'auto') { rail.dataset.oneOv = rail.style.overflow || ''; rail.style.overflow = ''; rail.style.overflowY = 'auto'; rail.style.overflowX = 'hidden'; } PEZ.railShow = n; }
  if (!land && mus) { if (pezWants('bbxbtn')) { let l = x, t = (hs ? hs.getBoundingClientRect().bottom : 100) + 26; if (vis(cam)) { const r = cam.getBoundingClientRect(); l = r.right + 10; t = r.top + (r.height - 44) / 2; }
      mus.style.left = Math.round(l) + 'px'; mus.style.top = Math.round(t) + 'px'; mus.style.bottom = 'auto'; mus.classList.remove('pezo'); mus.dataset.pz = '1'; } else { mus.classList.add('pezo'); mus.dataset.pz = ''; } }
  return true; }
function pezTick() { try { safeRead.n = (safeRead.n || 0) + 1; if (safeRead.n === 1) safeRead(); coreBar(); coreReadouts(); } catch (e) { if (!HUDL.err) { HUDL.err = 1; console.warn('core bar', e); } } try { if (pezOne()) return; } catch (e) { if (!PEZ.oerr) { PEZ.oerr = 1; console.warn('pez one', e); } } try { if (pezMatch()) return; } catch (e) { if (!PEZ.merr) { PEZ.merr = 1; console.warn('pez match', e); } } { const pl = PEZ.mode === 'SMART' && innerWidth > innerHeight && !(typeof selecting !== 'undefined' && selecting); document.body.classList.toggle('pezland', pl); PEZ.h = pl ? 34 : 40; PEZ.gap = pl ? 6 : 10; }
  if (!PEZ.on) { for (const id of PEZ.ids) { const e = document.getElementById(id); if (e) e.classList.remove('pezi', 'pezo'); } return; } pezStyle();
  const gog = document.getElementById('gog'), vis = e => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0, land = innerWidth > innerHeight;
  // the floor: just above the goggles (or, if they're hidden, a third of the way up from the bottom)
  let floor = innerHeight * .66, x = 14 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0); if (vis(gog)) { const r = gog.getBoundingClientRect(); floor = r.top - PEZ.gap; x = r.left + (r.width - 48) / 2; }
  let ceil = 8; const cam = document.getElementById('cam'); if (vis(cam)) { const r = cam.getBoundingClientRect(); if (r.bottom < floor) ceil = Math.max(ceil, r.bottom + 8); }
  const hs = document.getElementById('hudstack'); if (hs && hs.getBoundingClientRect().height) ceil = Math.max(ceil, hs.getBoundingClientRect().bottom + (land ? 6 : 26));
  if (land) { const rail = typeof invRail === 'function' ? invRail() : null; if (vis(rail)) { const r = rail.getBoundingClientRect(); if (r.bottom > ceil && r.top < floor) { const kids = [...rail.children].filter(c => getComputedStyle(c).display !== 'none').map(c => c.getBoundingClientRect()).filter(q => q.width);
      if (PEZ.mode === 'SMART' && kids.length && vis(gog)) { const gt = Math.round(Math.max(...kids.map(q => q.bottom)) + 8); if (Math.abs(gog.getBoundingClientRect().top - gt) > 1) { gog.style.top = gt + 'px'; gog.style.bottom = 'auto'; } } /* the goggles right under the single rail column */ x = (kids.length ? Math.max(...kids.map(q => q.right)) : r.right) + (PEZ.mode === 'SMART' ? 6 : 10); if (vis(gog)) floor = gog.getBoundingClientRect().bottom; /* beside the grid, clear of the goggles: down to their foot */ } } }
  const want = PEZ.ids.filter(pezWants); PEZ.order = PEZ.order.filter(id => want.includes(id)); for (const id of want) if (!PEZ.order.includes(id)) PEZ.order.push(id); /* arrivals enter on top, in arrival order */
  // (1308, his overlap: the BIKE / JET rings sat on the power-up rail's shield / dash / lightning) SMART: every live left element is an OBSTACLE (each rail
  // button, the camera, the goggles, the bars + gun label) and the slots stack bottom-up in the gaps between them; out of room -> the two vehicles fold
  // into ONE VEHICLE slot (tap = the last used, hold = switch); still out -> the column moves just right of the obstacles. PEZ = the 1303 layout.
  let order = PEZ.order.slice(), pos = null; PEZ.collapsed = false;
  if (PEZ.mode === 'SMART') { const obs = pezObstacles(); const tryAt = (xx, ord) => { const P = []; let y = floor; for (let k = 0; k < ord.length; k++) { let top = y - PEZ.h, guard = 0;
        for (;;) { const hit = obs.find(r => r.left < xx + 50 && r.right > xx - 2 && r.top < top + PEZ.h + 3 && r.bottom > top - 3); if (!hit || guard++ > 12) break; top = hit.top - PEZ.gap - PEZ.h; } P.push(top); y = top - PEZ.gap; }
      return { P, over: P.length && P[P.length - 1] < ceil }; };
    let R = tryAt(x, order); if (R.over && order.includes('vcbbtn') && order.includes('vcbjet')) { PEZ.collapsed = true; order = order.filter(id => id !== 'vcbjet'); R = tryAt(x, order); }
    if (R.over) { const band = obs.filter(r => r.left < x + 50 && r.right > x - 2 && r.bottom > ceil && r.top < floor); const x2 = band.length ? Math.max(...band.map(r => r.right)) + 10 : x; if (x2 !== x) { const R2 = tryAt(x2, order); if (!R2.over || R2.P[R2.P.length - 1] > R.P[R.P.length - 1]) { R = R2; x = x2; } } }
    pos = R.P; }
  const n = order.length, step = n > 1 ? Math.min(PEZ.h + PEZ.gap, Math.max(PEZ.h + 4, (floor - ceil - PEZ.h) / (n - 1))) : 0; /* PEZ (1303): an even stack; a tall one runs on upward */
  for (const id of PEZ.ids) { const e = document.getElementById(id); if (!e) continue; const i = order.indexOf(id); if (i < 0) { e.classList.add('pezo'); e.dataset.pz = ''; continue; }
    const top = Math.round(pos ? pos[i] : floor - PEZ.h - i * step), left = Math.round(x); if (e.dataset.pz !== '1') { e.classList.remove('pezi'); e.style.top = top + 'px'; e.style.left = left + 'px'; e.style.bottom = 'auto'; void e.offsetWidth; e.classList.add('pezi');
      try { e.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .7 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } catch (er) {} e.dataset.pz = '1'; }
    else { if (e.style.top !== top + 'px') e.style.top = top + 'px'; if (e.style.left !== left + 'px') e.style.left = left + 'px'; e.style.bottom = 'auto'; } e.classList.remove('pezo'); }
  // the camera, HIGH: under the bars + the gun label, top-left (portrait; landscape keeps its own place)
  if (vis(cam)) { if (PEZ.camHigh && !land && hs) { const r = hs.getBoundingClientRect(); cam.style.top = Math.round(r.bottom + 26) + 'px'; cam.style.bottom = 'auto'; cam.dataset.pzcam = '1'; } else if (cam.dataset.pzcam) { cam.style.top = ''; cam.style.bottom = ''; delete cam.dataset.pzcam; } } }
/* THROW MODE (perf): THROW = load it, throw it with the grenade button (default); AUTO = the swap throws it at once (her quick grenade toss at the aim);
   SKY DROP = it falls out of the sky onto the aim point (no throw) */
function thrAim() { const P = player, v = new THREE.Vector3(); try { if (typeof TPS !== 'undefined' && !TPS.tgt && typeof tpsTarget === 'function') (typeof tpsTargetHere === 'function' ? tpsTargetHere() : tpsTarget()); if (typeof qnTarget === 'function' && TPS.tgt) return qnTarget(v); } catch (e) {} return v.set(P.pos.x + Math.sin(P.yaw) * 6, P.pos.y, P.pos.z + Math.cos(P.yaw) * 6); }
function thrAfterLoad(k) { if (k === 'nade' || THR.mode === 'THROW') return; if (THR.mode === 'AUTO') { if (typeof TPS !== 'undefined' && !TPS.on && typeof tpsTarget === 'function') (typeof tpsTargetHere === 'function' ? tpsTargetHere() : tpsTarget()); if (typeof quickNade === 'function') quickNade(); return; }
  const t = thrAim(), from = t.clone(); from.y += 28; if (thrCubeRelease(from, t)) { const S = VCB.st === 'fly' ? VCB : BBG; S.T = 1.1; S.H = 0; S.v0 = null; try { sfxSet('whoosh', .5, .6, .7); } catch (e) {} } }
// ---- THE THROW FAILSAFE (1307, his 'the throw got stuck' after a vehicle dismount: the aim stick up, never released, her held in the wind-up). The grenade
// button's release lives on its own pointerup; if that is ever missed (the vehicle UI took the pointer, capture lost, a touch the browser swallowed), nothing
// ends the hold. Now: (1) a window-level pointerup / pointercancel for the button's pointer ends it exactly as the button would (it THROWS: he let go);
// (2) lost pointer capture or every finger gone, and the button still holding a moment later = CANCEL; (3) an odd state (KO'd, knocked down,
// the title) while holding = CANCEL; (4) the wind-up flag left on with no press behind it = cleared. None of the cube hooks can hold a release: they
// return false (the grenade path) on anything unexpected.
const THF = { n: 0, last: '' };
function thfCancel(why) { try { if (typeof gb === 'undefined' || !gb) return; const id = gb.id; THF.n++; THF.last = why; gbEnd({ pointerId: id, type: 'pointercancel', preventDefault() {}, stopPropagation() {} }); } catch (e) {}
  try { if (typeof gb !== 'undefined' && gb) { gb = null; } if (typeof QN !== 'undefined') QN.held = false; if (typeof gsShow === 'function') gsShow(false); } catch (e) {} }
setTimeout(() => { if (typeof gbEnd !== 'function' || typeof bombBtn === 'undefined') return;
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { try { if (gb && e.pointerId === gb.id) { const id = gb.id; setTimeout(() => { if (gb && gb.id === id) { THF.n++; THF.last = 'window ' + e.type; gbEnd(e); } }, 0); } } catch (er) {} }, true);
  bombBtn.addEventListener('lostpointercapture', e => { try { if (gb && e.pointerId === gb.id) { const id = gb.id; setTimeout(() => { if (gb && gb.id === id && !THF.down.has(id)) thfCancel('lost capture'); }, 120); } } catch (er) {} });
  THF.down = new Set(); addEventListener('pointerdown', e => THF.down.add(e.pointerId), true); for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => THF.down.delete(e.pointerId), true);
  addEventListener('touchend', e => { try { if (gb && e.touches.length === 0) setTimeout(() => { if (gb && (!e.touches || true)) { const t = navigator.maxTouchPoints; if (gb) thfCancel('no fingers'); } }, 150); } catch (er) {} }, true);
  addEventListener('blur', () => thfCancel('blur')); document.addEventListener('visibilitychange', () => { if (document.hidden) thfCancel('hidden'); }); }, 0);
function thfTick() { try { if (typeof gb === 'undefined') return; const P = player, odd = (typeof selecting !== 'undefined' && selecting) || P.down || P.kd;
  if (gb && odd) thfCancel('odd state'); if (!gb && typeof QN !== 'undefined' && QN.held) { THF.qn = (THF.qn || 0) + 1; if (THF.qn > 20) { QN.held = false; THF.n++; THF.last = 'stale wind-up'; if (typeof gsShow === 'function') gsShow(false); } } else THF.qn = 0; } catch (e) {} }
// ================================================================ THE FOOTBALL THROW (Colin, Dec 8: "slingshot only ... I never asked to literally slingshot: the CHARACTER goes
// into a cocked-back FOOTBALL THROW pose while aiming, the torso twisted back, then a real throw on release ... replace the full arc with a short line from her
// hand showing the initial direction + the up/down angle")
// * INPUT (THROW STYLE: FOOTBALL, default): on the ground every drag on the bomb button is the slingshot pull (06 gbDecide): pull back = throw ahead, the
//   pull's length = the distance (12d gbTarget). The old push-forward aim stick is muted. A TAP is unchanged (ground = quick toss, air = the drop).
// * POSE: no fork / band / pouch and no arm IK (12d slingTick skipped): she holds the grenade (or the loaded cube) in her throwing hand in the throw clip's
//   wind-up (08 cocked: QN.held), side-on to the throw (12d SLSHOT.live), the torso TWISTED BACK (spine yaw, eased with the pull).
// * RELEASE: the real throw motion (her throw clip from the wind-up, P.throwT = 0): the grenade / cube leaves her hand at the clip's release frame (05
//   updateThrow) on the sling's own loft (slLoft at the pull's strength), so it lands where the preview said.
// * GUIDE (THROW GUIDE: LINE, default): the arc + landing marker hidden; a short arrow from her hand along the launch velocity (heading + up/down angle),
//   ~1.5 m. ARC = the full trajectory as before.
// Perf PLAYER & MOVES: THROW STYLE (FOOTBALL / SLING PROP), THROW GUIDE (LINE / ARC), FOOTBALL TWIST.
const THS = { on: (() => { try { return localStorage.getItem('santa.thstyle') !== 'sling'; } catch (e) { return true; } })(), guide: (() => { try { const v = localStorage.getItem('santa.thguide2'); return ['START', 'LINE', 'ARC'].includes(v) ? v : 'START'; } catch (e) { return 'START'; } })(), get line() { return this.guide !== 'ARC'; },
  lift: (() => { try { const v = +localStorage.getItem('santa.thlift'); return v >= 1 && v <= 1.8 ? v : 1.25; } catch (e) { return 1.25; } })(), twist: .55, w: 0, relE: null, arrow: null, n: 0 };
function thsArrow() { if (THS.arrow) return THS.arrow; const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe6a0).multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: .9, depthWrite: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6, 1, true).translate(0, .5, 0), m), head = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 8).translate(0, .08, 0), m);
  /* the dashes: three short gaps cut by darker rings so it reads as a guide, not a beam */
  g.add(shaft, head); g.userData = { shaft, head }; g.visible = false; g.renderOrder = 4; for (const o of [shaft, head]) o.frustumCulled = false; scene.add(g); return (THS.arrow = g); }
const _tsA = new THREE.Vector3(), _tsB = new THREE.Vector3(), _tsV = new THREE.Vector3(), _tsQ = new THREE.Quaternion(), _tsY = new THREE.Vector3(0, 1, 0);
/* START+RING (Colin, Dec 8: "show the BEGINNING and the END, not the middle"): the first ~1.6 m of the TRUE trajectory from her hand as a tapering ribbon
   (fading to nothing) with a small arrowhead at its tip, and a LANDING RING where the stepped path really hits (a roof, a block, the street); nothing between */
const LS = (k, d, ok) => { try { const v = localStorage.getItem(k); if (v != null && ok(v)) return v; } catch (e) {} return d; };
const THG = { n: 18, len: 1.7, rib: null, head: null, ring: null, off: +LS('santa.thgoff', '.5', v => isFinite(+v)), frac: +LS('santa.thgfrac', '.35', v => isFinite(+v)) };
function thgBuild() { if (THG.rib) return; const n = THG.n;
  /* (1331, his: 'it looks like primitive objects thrown together') THE OLD GUIDE'S OWN LOOK: the start piece is a strip with the old arc's shader (05 ribbonMat:
     the soft-edged strip of flowing beads, additive, its colour + clock shared), faded out along its length; the ring is a clone of the old landing reticle
     (05 reticle: the turning segments, ticks, pulse, core); the arrowhead a soft chevron drawn in the same light. No cones, no tubes, no balls. */
  const RU = typeof ribbonMat !== 'undefined' ? ribbonMat.uniforms : { uT: { value: 0 }, uC: { value: new THREE.Color(0x7dffd8) } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: RU.uT, uC: RU.uC, uLen: { value: THG.len } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uLen; uniform vec3 uC; varying vec2 vUv;
      void main(){ float edge = 1. - smoothstep(.35, 1., abs(vUv.y)); float s = vUv.x * uLen / ${(typeof NG !== 'undefined' ? NG.beadLen : .5).toFixed(2)} - uT * ${(typeof NG !== 'undefined' ? NG.beadSpeed : 2).toFixed(2)}; float f = fract(s);
        float bead = smoothstep(0., .18, f) * (1. - smoothstep(.45, .7, f)); float fade = smoothstep(0., .3, vUv.x) * pow(max(1. - vUv.x, 0.), 1.1); /* (his: start a bit IN FRONT of the ball, fade in, then thin) */
        gl_FragColor = vec4(uC * (1.2 + bead * .8), edge * (.35 + .65 * bead) * fade); }` });
  THG.rib = new THREE.Mesh(stripGeo(n + 1), mat); THG.rib.frustumCulled = false; THG.rib.renderOrder = 6; THG.rib.visible = false; scene.add(THG.rib);
  const chev = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: RU.uT, uC: RU.uC },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vUv;
      float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }
      void main(){ float d = min(seg(vUv, vec2(-.7, -.25), vec2(0., .45)), seg(vUv, vec2(.7, -.25), vec2(0., .45))); float core = 1. - smoothstep(.04, .12, d), halo = (1. - smoothstep(.1, .35, d)) * .35;
        float pulse = .8 + .2 * sin(uT * 6.); gl_FragColor = vec4(uC * (1.3 + core * .6), (core + halo) * .55 * pulse); }` });
  THG.head = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), chev); THG.head.renderOrder = 6; THG.head.visible = false; THG.head.frustumCulled = false; scene.add(THG.head);
  THG.ring = typeof reticle !== 'undefined' ? reticle.clone() : new THREE.Mesh(new THREE.RingGeometry(.42, .55, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd070 })); THG.ring.visible = false; scene.add(THG.ring); }
const _tgP = new THREE.Vector3(), _tgQ = new THREE.Vector3(), _tgT = new THREE.Vector3(), _tgS = new THREE.Vector3(), _tgC = new THREE.Vector3();
function thgHide() { if (THG.rib) THG.rib.visible = THG.head.visible = THG.ring.visible = false; }
/* a, v, g: the start + launch velocity + gravity; draws the start ribbon + the arrowhead, steps the whole path for the impact -> the ring */
function thgDraw(a, v, g, shift = true) { thgBuild(); const n = THG.n, P = THG.rib.geometry.attributes.position.array, cam = camera.position, sp = Math.max(.5, v.length());
  // the impact first: step the true path (blocks / boxes / roofs / the street); the ring sits flat on that top; T = the flight time
  /* (NADE EXACT) the true parabola at each step (no Euler sag), and the contact refined between the last free step and the first blocked one (6 halvings) */
  const at = (t, o) => o.set(a.x + v.x * t, a.y + v.y * t - .5 * g * t * t, a.z + v.z * t), FB = typeof floorBelow === 'function', SA = typeof solidAt === 'function';
  const blocked = (q, py) => (FB ? q.y <= floorBelow(q.x, q.z, py + .3) : q.y <= 0) || (SA && solidAt(q));
  let hit = null, T = 0; for (let i = 1; i <= 160; i++) { const t1 = i * .025, py = at(t1 - .025, _tgQ).y; at(t1, _tgP); T = t1;
    if (blocked(_tgP, py)) { let lo = t1 - .025, hi = t1; for (let j = 0; j < 6; j++) { const m = (lo + hi) / 2; if (blocked(at(m, _tgP), at(lo, _tgQ).y)) hi = m; else lo = m; } at(hi, _tgP); T = hi;
      const top = FB ? floorBelow(_tgP.x, _tgP.z, Math.max(at(lo, _tgQ).y, _tgP.y) + .3) : 0; hit = _tgC.set(_tgP.x, top, _tgP.z).clone(); break; } }
  if (hit) { THG.ring.position.set(hit.x, hit.y + .06, hit.z); if (typeof reticle !== 'undefined') THG.ring.scale.copy(reticle.scale); THG.ring.visible = true; } else THG.ring.visible = false;
  /* (his, on 1355: 'a little CURVE, starting a bit in front of the ball'): the strip begins THG.off m along the launch (not out of the ball's centre), fades in,
     and runs THG.frac of the true flight as the real bending arc (the grenade-arc games' skipped + faded first stretch), the chevron at its end */
  if (shift && typeof tarcSet === 'function') tarcSet(a, v, g, T); else if (typeof THARC !== 'undefined') THARC.on = false; /* (05 THROW ARC FROM) the shown start at her hips; the ring above = the true impact */
  const t0 = Math.min(THG.off / sp, T * .5), t1 = Math.max(t0 + .05, Math.max(t0 + THG.len * .6 / sp, T * THG.frac)), dt = (t1 - t0) / n; let len = 0;
  for (let i = 0; i <= n; i++) { const t = t0 + i * dt; _tgP.set(a.x + v.x * t, a.y + v.y * t - .5 * g * t * t, a.z + v.z * t); _tgT.set(v.x, v.y - g * t, v.z); if (shift && typeof tarcAdd === 'function') { tarcAdd(_tgP, t); tarcVel(_tgT, t); } len += i ? _tgT.length() * dt : 0; _tgT.normalize(); _tgC.subVectors(cam, _tgP).normalize(); _tgS.crossVectors(_tgT, _tgC).normalize();
    const w = .11 * (1 - .55 * i / n); for (let s2 = 0; s2 < 2; s2++) { const k = (i * 2 + s2) * 3, sg = s2 ? 1 : -1; P[k] = _tgP.x + _tgS.x * w * sg; P[k + 1] = _tgP.y + _tgS.y * w * sg; P[k + 2] = _tgP.z + _tgS.z * w * sg; }
    if (i === n) { THG.head.position.copy(_tgP); const x = _tgS.clone(), y = _tgT.clone(); THG.head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y).normalize())); THG.head.scale.setScalar(.8); } }
  THG.rib.material.uniforms.uLen.value = Math.max(.3, len); const D = THG.dbg || (THG.dbg = {}); D.t0 = t0; D.t1 = t1; D.T = T; D.len = len;
  THG.rib.geometry.attributes.position.needsUpdate = true; THG.rib.visible = THG.head.visible = true; }
function thsDraw(held) { if (THS.guide !== 'START') thgHide(); const A = thsArrow(); if (!THS.line || !held || GF.kind !== 'flat') { A.visible = false; thgHide(); return; } /* (his, the CUBE: 'on the ground the trajectory indicator ... he's all tangled, you can't drop it below you') off the flat world this guide (flat gravity, the hand in the pose frame) stands down and hid the face-frame arc (05 drawGuide, 1881): that one shows */ let tgt = null; try { tgt = gb && gb.sling ? gbTarget(gb) : (typeof TPS !== 'undefined' && TPS.tgt && typeof qnTarget === 'function' ? qnTarget(new THREE.Vector3()) : null); } catch (e) {}
  if (!tgt) { A.visible = false; thgHide(); return; } try { const hb = typeof handBone === 'function' && handBone(); if (NGRIP.live && performance.now() - NGRIP.t < 200) _tsA.copy(NGRIP.c); else if (hb) hb.getWorldPosition(_tsA); else _tsA.copy(player.pos).y += 1.4; } catch (e) { _tsA.copy(player.pos).y += 1.4; }
  if (typeof nadeRelAt === 'function' && GF.kind === 'flat') nadeRelAt(tgt, _tsA); /* (05 RING FROM RELEASE) the ring from where the hand will really let go */
  throwVel(_tsA, tgt, _tsV); if (THS.guide === 'START') { A.visible = false; thgDraw(_tsA, _tsV, typeof NADE_G !== 'undefined' ? NADE_G : 24); if (typeof ribbon !== 'undefined') { ribbon.visible = false; if (typeof ribShadow !== 'undefined') ribShadow.visible = false; } if (typeof mark !== 'undefined') mark.visible = false; return; }
  const L = 1.1 + .5 * Math.min(1, _tsV.length() / 20); _tsV.normalize(); A.position.copy(_tsA); A.quaternion.copy(_tsQ.setFromUnitVectors(_tsY, _tsV));
  A.userData.shaft.scale.set(1, L, 1); A.userData.head.position.set(0, L, 0); A.visible = true;
  if (typeof ribbon !== 'undefined') { ribbon.visible = false; if (typeof ribShadow !== 'undefined') ribShadow.visible = false; } if (typeof mark !== 'undefined') mark.visible = false; }
setTimeout(() => {
  // INPUT: on the ground every drag is the pull
  if (typeof gbDecide === 'function') gbDecide = (gd => function () { const r = gd.apply(this, arguments); try { if (THS.on && gb && gb.decided && !gb.air && GF.kind === 'flat' && !(typeof airArcOn === 'function' && airArcOn())) gb.sling = true; /* (his, the CUBE: 'press and hold ... on release she does NOT throw, the grenade just vanishes') off the flat world a hold stays the plain aimed throw (06: its preview + release work in her face's frame) -- the sling's release below bailed off the flat world */ } catch (e) {} return r; })(gbDecide);
  // POSE: the wind-up + the twist, no prop / IK; the guide line
  if (typeof slingTick === 'function') slingTick = (st => function (dt) { if (!THS.on) { if (THS.arrow) THS.arrow.visible = false; return st.apply(this, arguments); }
    const P = player, held = !!THS.force || (GF.kind === 'flat' && typeof gb !== 'undefined' && gb && gb.stick && !gb.air && !selecting && !!model && !P.kd); /* (cube) the QB hold pose is aimed in the flat world's frame: off it she holds the plain grenade pose (no tangle) */   /* THS.force: (debug, tools/throwshot) the hold pose without the button */ try { SSG.g.visible = false; } catch (e) {}
    if (THS.force && !(typeof gb !== 'undefined' && gb)) { SLSHOT.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); SLSHOT.e = THS.force.pull != null ? THS.force.pull : .6; }
    const sl = !!(held && (THS.force || gb.sling)); SLSHOT.live = sl; SLSHOT.whip = null; THS.w += ((held ? 1 : 0) - THS.w) * Math.min(1, dt * (held ? 14 : 8));
    if (held && !THS.force && gb.sling) { const l = Math.hypot(gb.kx, gb.ky), ang = l > 4 ? Math.atan2(-gb.kx, gb.ky) : 0, a = camYaw - ang; SLSHOT.dir.set(Math.sin(a), 0, Math.cos(a)); SLSHOT.e = ssEase(ssPull(gb.kx, gb.ky)); }
    const k = THS.w * (.45 + .55 * (sl ? SLSHOT.e : .6)); THS.pose = { w: THS.w, k, held: !!held, sling: sl, pull: SLSHOT.e || 0, dir: SLSHOT.dir }; /* (1331) the QB stance layer's input */
    THS.dt = dt; if (typeof THS.poseHook === 'function') { try { THS.poseHook(THS.pose, dt); } catch (e) { if (!THS.hookErr) { THS.hookErr = 1; console.warn('throw pose hook', e); } } } else if (k > .01 && typeof B !== 'undefined' && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const sp = [B.Spine1 || B.Spine, B.Spine2].filter(Boolean); for (const b of sp) b.rotateY(-THS.twist * k / sp.length); }
    if (!THS.force) thsDraw(held); })(slingTick);
  // RELEASE: the real throw (the clip), launched at its release frame on the pull's loft
  if (typeof slingRelease === 'function') slingRelease = (sr => function (G) { if (!THS.on || !G || !G.sling) return sr.apply(this, arguments);
    const P = player; if (GF.kind !== 'flat' && nadeCd <= 0 && P.rollT <= 0 && model) { gbTarget(G); /* the SAME target the hold showed (its sling pull: 06 gbTarget lays it on her face) */ if (typeof quickNade === 'function') quickNade(); return true; } /* (cube) never a silent no-throw: the face-frame quick throw */
    if (nadeCd > 0 || P.rollT > 0 || GF.kind !== 'flat' || !model) return true; const t = gbTarget(G); if (!t) return true;
    P.yaw = Math.atan2(t.x - P.pos.x, t.z - P.pos.z); P.throwYaw = P.yaw; P.combatYaw = P.yaw; P.throwT = 0; P.nadePend = t.clone(); /* a COPY: t is the shared TPS.tgt, which the pad's aim rewrites every frame (the RB charge throw flew to the crosshair, ~4 m) */ QN.thr = true; nadeCd = .55; THS.relE = ssPull(G.kx, G.ky); THS.n++;
    try { sfxWhoosh(); haptic(18); } catch (e) {} BSLING.notch = 0; return true; })(slingRelease);
  // the loft at the release frame = the pull's (as the preview showed it)
  if (typeof slLoft === 'function') slLoft = (sl => function () { let k; if (THS.on && THS.relE != null && player.nadePend && !(typeof gb !== 'undefined' && gb)) { if (!SLSHOT.loft) return 1; k = Math.sqrt(SLSHOT.apex * (.75 + .25 * THS.relE)); } else k = sl.apply(this, arguments);
    /* THROW LOFT (his 'not too flat'): the football pull's flight time x THS.lift (its apex x lift^2), never above the old high lob */ if (THS.on && k < 1) k = Math.min(1, k * THS.lift); return k; })(slLoft);
}, 0);
// THE QB WIND-UP (his, on 1323: "her animation pose looks dorky as fuck" -- the torso ~90 deg to the RIGHT, side-on to the target; the THROWING arm back, elbow
// bent, the hand up holding the ball; the OTHER arm NOT raised high and straight ('a Nazi salute') but bent, the hand loosely up in front of her face like a
// QB's guide arm; then the release follows through). A posed layer AFTER the clips (slingTick, 10), over whatever her legs do (stand / run / air):
//  * CHEST: turned QBP.chest rad right of the throw line (SLSHOT.dir), spread over Spine / Spine1 / Spine2 about the world's up -- the hips stay the legs'.
//  * THROWING ARM (right, where the grenade rides: handBone = the fist's grip point): two-bone IK, the hand up + back by her ear (QBP.hand, in arm lengths
//    from her shoulder), the elbow out at shoulder height (pole: out + a little down), the hand's fingers turned up + back under the ball.
//  * GUIDE ARM (left): the hand in front of her face toward the target (QBP.guide), the elbow bent + low (pole: down + forward), the hand pointing at the target.
//  * Sizes in arm lengths (each hero's own), so it fits every hero (NEW-HERO rule); k eased with the hold (THS.w), out with the release (the throw clip).
const QBP = { chest: 1.45, max: 1.4, head: 1.2, spread: [.25, .35, .4], hand: { up: .42, back: .38, out: .2 }, elbow: { out: 1, down: .35, back: .25 }, guide: { fwd: .62, up: .3, inn: .18 }, gpole: { down: 1, fwd: .35, out: .3 } };
const _qbA = new THREE.Vector3(), _qbB = new THREE.Vector3(), _qbC = new THREE.Vector3(), _qbT = new THREE.Vector3(), _qbP = new THREE.Vector3(), _qbQ = new THREE.Quaternion(), _qbW = new THREE.Quaternion(), _qbUp = new THREE.Vector3(0, 1, 0);
function thsPose(P, k) { const W = wrBones(); if (!W || !model) return; const rc = RECS[charId]; let S2 = null, S1 = null, S0 = null, Hd = null;
  if (!rc.qbB) { rc.qbB = {}; rc.scene.traverse(o => { if (!o.isBone) return; for (const n of ['Spine2', 'Spine1', 'Spine', 'Head', 'RightHandMiddle1', 'LeftHandMiddle1']) if (!rc.qbB[n] && o.name.endsWith(n) && !o.name.endsWith('Hand' + n)) rc.qbB[n] = o; }); }
  ({ Spine2: S2, Spine1: S1, Spine: S0, Head: Hd } = rc.qbB);
  const d = SLSHOT.dir.lengthSq() > .5 ? SLSHOT.dir : _qbT.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), ty = Math.atan2(d.x, d.z);
  // 1 the chest: QBP.chest right of the throw line (yaw down = clockwise from above = negative)
  let dy = ty - QBP.chest - P.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; dy = Math.max(-QBP.max, Math.min(QBP.max, dy)) * k; /* (1352, his RELIC 'over-twisted: the right arm ends on his LEFT side, he looks off to the right') the whole hip -> chest twist is capped at QBP.max (~80 deg) shared over the spine (every hero has the same three Mixamo spine bones; the spread sums to 1) -- it was 1.9 rad (109 deg) */
  [S0, S1, S2].forEach((b, i) => { if (!b) return; _qbQ.setFromAxisAngle(_qbUp, dy * QBP.spread[i]); b.getWorldQuaternion(_qbW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); b.updateMatrixWorld(true); });
  /* the HEAD stays toward the aim: counter-turned by what the chest took off it, so the look follows the throw line, not the chest */
  if (Hd) { const cy = P.yaw + dy, hd = Math.max(-QBP.head, Math.min(QBP.head, Math.atan2(Math.sin(ty - cy), Math.cos(ty - cy)))) * k; _qbQ.setFromAxisAngle(_qbUp, hd); Hd.getWorldQuaternion(_qbW); const pq = Hd.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); Hd.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); THS.twistDbg = { dy: +dy.toFixed(2), head: +hd.toFixed(2) }; }
  model.updateMatrixWorld(true);
  const fwd = d, back = _qbB.copy(d).negate(), up = _qbUp;
  // 2 the throwing arm (right)
  { W.RightArm.getWorldPosition(_qbA); W.RightForeArm.getWorldPosition(_qbC); const L = _qbA.distanceTo(_qbC) + _qbC.distanceTo(W.RightHand.getWorldPosition(_qbP));
    const out = _qbP.copy(_qbA).sub(S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(_qbA.y)).setY(0).normalize();
    _qbT.copy(_qbA).addScaledVector(up, QBP.hand.up * L).addScaledVector(back, QBP.hand.back * L).addScaledVector(out, QBP.hand.out * L);
    const pole = new THREE.Vector3().copy(out).multiplyScalar(QBP.elbow.out).addScaledVector(up, -QBP.elbow.down).addScaledVector(back, QBP.elbow.back).normalize();
    wrLimb(W.RightArm, W.RightForeArm, W.RightHand, _qbT, pole, k);
    if (rc.qbB.RightHandMiddle1) wrAim(W.RightHand, rc.qbB.RightHandMiddle1, new THREE.Vector3().copy(up).addScaledVector(back, .45).addScaledVector(out, .2).normalize(), k * .85); }
  // 3 the guide arm (left)
  { W.LeftArm.getWorldPosition(_qbA); W.LeftForeArm.getWorldPosition(_qbC); const L = _qbA.distanceTo(_qbC) + _qbC.distanceTo(W.LeftHand.getWorldPosition(_qbP));
    const hy = Hd ? Hd.getWorldPosition(new THREE.Vector3()).y : _qbA.y + .15 * L, inn = _qbP.copy(S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos).setY(0).sub(_qbC.copy(_qbA).setY(0)).normalize();
    _qbT.copy(_qbA).addScaledVector(fwd, QBP.guide.fwd * L).addScaledVector(inn, QBP.guide.inn * L); _qbT.y = Math.min(hy, _qbA.y + QBP.guide.up * L);
    const pole = new THREE.Vector3(0, -QBP.gpole.down, 0).addScaledVector(fwd, QBP.gpole.fwd).addScaledVector(inn, -QBP.gpole.out).normalize();
    wrLimb(W.LeftArm, W.LeftForeArm, W.LeftHand, _qbT, pole, k);
    if (rc.qbB.LeftHandMiddle1) wrAim(W.LeftHand, rc.qbB.LeftHandMiddle1, new THREE.Vector3().copy(fwd).addScaledVector(up, .35).normalize(), k * .7); }
  model.updateMatrixWorld(true); }
/* (Colin on 1892: "I've always hated this ready-to-throw pose ... your elbow would be bent; you wouldn't have your arm straight, shoulder straight up, elbow locked
   ... you'd have your torso turned slightly to the right so you're cocked back") THE COCKED WIND-UP (THROW POSE: COCKED, default): a pitcher / QB load, posed
   after the clips over whatever the legs do (stand / run / air), every size from the hero's own arm lengths:
   * TORSO: turned TPC.chest (~30 deg, deepened by the pull's charge up to +TPC.charge) away from the throw line, the throwing shoulder back -- spread up the
     spine so the hips take the least (TPC.spread); a slight lean BACK (TPC.lean) about the chest's side axis; the head counter-turned onto the throw line.
   * THROWING ARM (right, the grenade's): the upper arm OUT to the side + a little back, level to just above the shoulder; the elbow bent ~90 deg; the forearm
     UP (tipped back) -- the hand behind + above the head's side. Arm + ForeArm + Hand only (two-bone IK from the shoulder joint; the clavicle untouched).
   * OFF ARM (left): forward + across at shoulder height, pointing down the throw line, the elbow soft (bent down + out); the hand's fingers toward the target.
   RELEASE = the throw clip's own follow-through, uncoiling from this as THS.w eases out. OLD = the clip's wind-up + the small twist (1329's CLASSIC). */
const TPC = { chest: .52, charge: .14, spread: [.18, .34, .48], lean: .13, head: 1.1, el: { out: 1, back: .38, up: .18 }, fa: { up: 1, back: .32, out: .05 }, off: { fwd: .78, inn: .22, up: .04 }, opole: { down: .8, out: .6 } };
/* the chest's side axis (left -> right shoulder, flat) from the CLAVICLE roots (LeftShoulder / RightShoulder sit rigid on Spine2: the clip's clavicle swing
   in the throw doesn't skew it, as the upper-arm joints did), else the upper-arm joints */
function thsChestSide(W) { const rc = RECS[charId]; if (rc.qbS === undefined) { rc.qbS = null; const S = {}; rc.scene.traverse(o => { if (o.isBone && /(Left|Right)Shoulder$/.test(o.name)) S[/Left/.test(o.name) ? 'L' : 'R'] = o; }); if (S.L && S.R) rc.qbS = S; }
  const R = rc.qbS ? rc.qbS.R : W.RightArm, L = rc.qbS ? rc.qbS.L : W.LeftArm; return R.getWorldPosition(new THREE.Vector3()).sub(L.getWorldPosition(new THREE.Vector3())).setY(0); }
function thsCocked(P, k, pull) { const W = wrBones(); if (!W || !model) return; const rc = RECS[charId];
  if (!rc.qbB) { rc.qbB = {}; rc.scene.traverse(o => { if (!o.isBone) return; for (const n of ['Spine2', 'Spine1', 'Spine', 'Head', 'RightHandMiddle1', 'LeftHandMiddle1']) if (!rc.qbB[n] && o.name.endsWith(n) && !o.name.endsWith('Hand' + n)) rc.qbB[n] = o; }); }
  const { Spine2: S2, Spine1: S1, Spine: S0, Head: Hd } = rc.qbB;
  const d = SLSHOT.dir.lengthSq() > .5 ? SLSHOT.dir : _qbT.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), ty = Math.atan2(d.x, d.z), fwd = _qbP.copy(d).setY(0).normalize().clone(), up = _qbUp;
  // 1 the torso: the throwing (right) shoulder back = the chest yawed clockwise from above (negative), off the throw line; then the lean back
  /* the chest's CURRENT facing from the shoulders (whatever the clips left: the throw clip's own wind-up twists it), then turned to TPC.chest past the throw line */
  const rs = thsChestSide(W), cf = new THREE.Vector3().crossVectors(up, rs), cy0 = cf.lengthSq() > 1e-6 ? Math.atan2(cf.x, cf.z) : P.yaw;
  let dy = ty - (TPC.chest + TPC.charge * (pull || 0)) - cy0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; dy = Math.max(-1.4, Math.min(1.4, dy)) * k;
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize();   /* + lean about this = the top toward fwd; we want back: -lean */
  [S0, S1, S2].forEach((b, i) => { if (!b) return; _qbQ.setFromAxisAngle(_qbUp, dy * TPC.spread[i]); const lq = new THREE.Quaternion().setFromAxisAngle(side, -TPC.lean * k * TPC.spread[i]); _qbQ.premultiply(lq);
    b.getWorldQuaternion(_qbW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); b.updateMatrixWorld(true); });
  if (Hd) { const cy = cy0 + dy, hd = Math.max(-TPC.head, Math.min(TPC.head, Math.atan2(Math.sin(ty - cy), Math.cos(ty - cy)))) * k; _qbQ.setFromAxisAngle(_qbUp, hd); Hd.getWorldQuaternion(_qbW); const pq = Hd.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); Hd.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); }
  model.updateMatrixWorld(true); const back = fwd.clone().negate(), cen = S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos.clone();
  // 2 the throwing arm: elbow out (+ back, + a touch up) at the upper arm's length, the hand straight up (+ back) from it at the forearm's
  { const A = W.RightArm.getWorldPosition(new THREE.Vector3()), E0 = W.RightForeArm.getWorldPosition(new THREE.Vector3()), H0 = W.RightHand.getWorldPosition(new THREE.Vector3()), la = A.distanceTo(E0), lb = E0.distanceTo(H0);
    const out = A.clone().sub(cen).setY(0).normalize(), e = out.clone().multiplyScalar(TPC.el.out).addScaledVector(back, TPC.el.back).addScaledVector(up, TPC.el.up).normalize();
    const E = A.clone().addScaledVector(e, la), f = up.clone().multiplyScalar(TPC.fa.up).addScaledVector(back, TPC.fa.back).addScaledVector(out, TPC.fa.out).normalize(), T = E.clone().addScaledVector(f, lb);
    wrLimb(W.RightArm, W.RightForeArm, W.RightHand, T, e, k);
    if (rc.qbB.RightHandMiddle1) wrAim(W.RightHand, rc.qbB.RightHandMiddle1, up.clone().addScaledVector(back, .5).normalize(), k * .8); THS.cockDbg = { la: +la.toFixed(2), lb: +lb.toFixed(2), dy: +dy.toFixed(2) }; }
  // 3 the off arm: forward + across at shoulder height, pointing down the throw line, the elbow soft
  { const A = W.LeftArm.getWorldPosition(new THREE.Vector3()), E0 = W.LeftForeArm.getWorldPosition(new THREE.Vector3()), L = A.distanceTo(E0) + E0.distanceTo(W.LeftHand.getWorldPosition(new THREE.Vector3()));
    const inn = cen.clone().sub(A).setY(0).normalize(), T = A.clone().addScaledVector(fwd, TPC.off.fwd * L).addScaledVector(inn, TPC.off.inn * L).addScaledVector(up, TPC.off.up * L);
    const pole = new THREE.Vector3(0, -TPC.opole.down, 0).addScaledVector(inn, -TPC.opole.out).normalize(); wrLimb(W.LeftArm, W.LeftForeArm, W.LeftHand, T, pole, k);
    if (rc.qbB.LeftHandMiddle1) wrAim(W.LeftHand, rc.qbB.LeftHandMiddle1, fwd.clone().addScaledVector(up, .1).normalize(), k * .7); }
  model.updateMatrixWorld(true); }
/* (Colin: "a real follow-through is more or less full body ... you'd step through with your right foot / leg, and you'd throw and your arm would cross your
   body, like a baseball throw") THE COCKED FOLLOW-THROUGH: from the throw's start (P.throwT back to 0: the release lands at THROW.relT, ~40% into the
   uncoil TPF.U) a full pitch over whatever the clips do:
   * TORSO uncoils from the cocked twist THROUGH square to TPF.past the other way, the spine flexing forward (TPF.flex); the head stays on the target.
   * THROWING ARM whips over the top (high in front at the release) and finishes ACROSS the body, down by the opposite hip; the OFF ARM pulls in to the body.
   * LEGS (standing still only): a step-through with the throwing-side foot (a small forward step, lifted on an arc), then back; moving / airborne = upper only.
   * Holds TPF.hold at the finish, then blends back to the gun / idle over TPF.rec. */
const TPF = { U: .3, hold: .15, rec: .28, past: .42, flex: .32, step: .38, lift: .12, t: -1, last: 9, moving: false };
function thsFollow(P, dt) { const F = TPF; if (P.throwT < F.last - .02 && P.throwT < .08) { F.t = P.throwT; F.U = typeof THROW !== 'undefined' ? THROW.relT / .4 : .3; F.moving = !P.grounded || Math.hypot(P.vel.x, P.vel.z) > 1.2; F.dir = (SLSHOT.dir.lengthSq() > .5 ? SLSHOT.dir.clone() : new THREE.Vector3(Math.sin(P.throwYaw != null ? P.throwYaw : P.yaw), 0, Math.cos(P.throwYaw != null ? P.throwYaw : P.yaw))).setY(0).normalize(); F.foot = null; }
  F.last = P.throwT; if (F.t < 0) return; F.t += dt; const T = F.U + F.hold + F.rec; if (F.t > T) { F.t = -1; return; }
  const W = wrBones(); if (!W || !model) return; const rc = RECS[charId]; if (!rc.qbB) return; const { Spine2: S2, Spine1: S1, Spine: S0, Head: Hd } = rc.qbB;
  const sm = x => x * x * (3 - 2 * x), p = Math.min(1, F.t / F.U), e = sm(p), k = F.t < F.U + F.hold ? 1 : 1 - sm((F.t - F.U - F.hold) / F.rec), up = _qbUp, fwd = F.dir, back = fwd.clone().negate(), ty = Math.atan2(fwd.x, fwd.z);
  // torso: the chest from the cocked angle through square to TPF.past the other way; the spine flexes forward
  const rs = thsChestSide(W), cf = new THREE.Vector3().crossVectors(up, rs), cy0 = cf.lengthSq() > 1e-6 ? Math.atan2(cf.x, cf.z) : P.yaw;
  let dy = ty + (-TPC.chest * (1 - e) + F.past * e) - cy0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; dy = Math.max(-1.4, Math.min(1.4, dy)) * k;
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize(), lean = (-TPC.lean * (1 - e) + F.flex * e) * k;
  [S0, S1, S2].forEach((b, i) => { if (!b) return; _qbQ.setFromAxisAngle(_qbUp, dy * TPC.spread[i]).premultiply(new THREE.Quaternion().setFromAxisAngle(side, lean * TPC.spread[i])); b.getWorldQuaternion(_qbW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); b.updateMatrixWorld(true); });
  if (Hd) { const cy = cy0 + dy, hd = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(ty - cy), Math.cos(ty - cy)))) * k; _qbQ.setFromAxisAngle(_qbUp, hd).premultiply(new THREE.Quaternion().setFromAxisAngle(side, -lean * .6)); Hd.getWorldQuaternion(_qbW); const pq = Hd.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); Hd.quaternion.copy(pq.multiply(_qbQ.multiply(_qbW))); }
  model.updateMatrixWorld(true); const cen = S2 ? S2.getWorldPosition(new THREE.Vector3()) : P.pos.clone().setY(P.pos.y + 1.2);
  // the throwing arm: cocked (behind + above) -> over the top (high in front, the release) -> across the body by the opposite hip
  { const A = W.RightArm.getWorldPosition(new THREE.Vector3()), E0 = W.RightForeArm.getWorldPosition(new THREE.Vector3()), la = A.distanceTo(E0), lb = E0.distanceTo(W.RightHand.getWorldPosition(new THREE.Vector3())), L = la + lb;
    const out = A.clone().sub(cen).setY(0).normalize(), inn = out.clone().negate();
    const eo = out.clone().multiplyScalar(TPC.el.out).addScaledVector(back, TPC.el.back).addScaledVector(up, TPC.el.up).normalize(), H0 = A.clone().addScaledVector(eo, la).addScaledVector(up.clone().multiplyScalar(TPC.fa.up).addScaledVector(back, TPC.fa.back).normalize(), lb);
    const H1 = A.clone().addScaledVector(fwd, .62 * L).addScaledVector(up, .52 * L).addScaledVector(inn, .1 * L), H2 = A.clone().addScaledVector(fwd, .42 * L).addScaledVector(inn, .78 * L).addScaledVector(up, -.88 * L);
    const a = Math.min(1, p / .4), b = Math.max(0, (p - .4) / .6), T = p < .4 ? H0.clone().lerp(H1, sm(a)) : H1.clone().lerp(H2, sm(b));
    const pole = out.clone().addScaledVector(up, p < .4 ? .3 : -.2).addScaledVector(fwd, p < .4 ? -.2 : .5).normalize(); wrLimb(W.RightArm, W.RightForeArm, W.RightHand, T, pole, k); }
  // the off arm: pulls in to the body
  { const A = W.LeftArm.getWorldPosition(new THREE.Vector3()), E0 = W.LeftForeArm.getWorldPosition(new THREE.Vector3()), L = A.distanceTo(E0) + E0.distanceTo(W.LeftHand.getWorldPosition(new THREE.Vector3())), inn = cen.clone().sub(A).setY(0).normalize();
    const Ta = A.clone().addScaledVector(fwd, TPC.off.fwd * L).addScaledVector(inn, TPC.off.inn * L), Tb = A.clone().addScaledVector(fwd, .12 * L).addScaledVector(inn, .3 * L).addScaledVector(up, -.55 * L).addScaledVector(back, .12 * L);
    wrLimb(W.LeftArm, W.LeftForeArm, W.LeftHand, Ta.lerp(Tb, e), new THREE.Vector3(0, -.6, 0).addScaledVector(back, .7).addScaledVector(inn, -.3).normalize(), k); }
  // the step-through (standing still): the throwing-side foot forward on a little arc, then back with the blend
  if (!F.moving && P.grounded) { const Ft = W.RightFoot.getWorldPosition(new THREE.Vector3()), Lg = W.RightUpLeg.getWorldPosition(new THREE.Vector3()).distanceTo(W.RightLeg.getWorldPosition(new THREE.Vector3())) * 2;
    const st = sm(Math.max(0, Math.min(1, (p - .25) / .6))), T = Ft.addScaledVector(fwd, F.step * Lg * st).addScaledVector(up, F.lift * Lg * Math.sin(Math.PI * st)), kn = fwd.clone().addScaledVector(up, .2).normalize();
    wrLimb(W.RightUpLeg, W.RightLeg, W.RightFoot, T, kn, k); }
  model.updateMatrixWorld(true); { const c2 = new THREE.Vector3().crossVectors(up, thsChestSide(W)); F.dbg = { t: +F.t.toFixed(2), p: +p.toFixed(2), k: +k.toFixed(2), chest: +Math.atan2(Math.sin(Math.atan2(c2.x, c2.z) - ty), Math.cos(Math.atan2(c2.x, c2.z) - ty)).toFixed(2), cy0: +(cy0 - ty).toFixed(2) }; } }
// plugged into the throw worker's stance hook (1331: THS.poseHook(THS.pose, dt), after the clips): the COCKED wind-up (default), the QB wind-up above, or OLD
THS.pose2 = LS('santa.thpose2', 'COCKED', v => v === 'COCKED' || v === 'CLASSIC' || v === 'QB');
THS.poseHook = (pose) => { if (THS.pose2 === 'COCKED') { if (THS.w > .01 && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const k = THS.w * THS.w * (3 - 2 * THS.w); try { thsCocked(player, k, pose.sling ? pose.pull : .5); } catch (e) { if (!THS.perr) { THS.perr = 1; console.warn('thsCocked', e); } } }
    if (!(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) try { thsFollow(player, THS.dt || 1 / 60); } catch (e) { if (!THS.ferr) { THS.ferr = 1; console.warn('thsFollow', e); } } return; }
  if (THS.pose2 !== 'QB') { /* CLASSIC (his, on 1329 vs 1337: the pre-QB wind-up was 'pretty much perfect'): the clip's own wind-up + the small FOOTBALL TWIST, as 1329 */ const k = pose.k; if (k > .01 && typeof B !== 'undefined' && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const sp = [B.Spine1 || B.Spine, B.Spine2].filter(Boolean); for (const b of sp) b.rotateY(-THS.twist * k / sp.length); } return; }
  if (THS.w > .01 && !(typeof BIKE !== 'undefined' && BIKE.ride) && !(typeof JETV !== 'undefined' && JETV.ride)) { const k = THS.w * THS.w * (3 - 2 * THS.w); try { thsPose(player, k); } catch (e) { if (!THS.perr) { THS.perr = 1; console.warn('thsPose', e); } } } };
/* (Dec 8, his jetpack hold: push UP = the drop look, then pull DOWN into the slingshot: "the camera never comes back up") THE AIR-THROW CAMERA HAND-BACK:
   the look-down is the grenade's while its drop-aim is live (P.dropBend); the moment the gesture leaves it (the pull-in eased out), and on any release /
   cancel, the down-shot camera's linger (CAMLK.downT) + its keep-the-floor extra are cleared, so the view eases straight back to the forward / slingshot
   view. And the gun's air-aim loop (09 ACF: a closed loop that HOLDS the current pitch) is kept off the grenade hold: ACF.on is parked while a grenade hold
   is live in the air, restored the moment it ends. Perf: AIR THROW CAM HAND-BACK ON / OFF. */
THS.camBack = (() => { try { return localStorage.getItem('santa.thcam') !== '0'; } catch (e) { return true; } })();
function thsCam() { if (!THS.camBack) return; const P = player, hold = typeof gb !== 'undefined' && !!gb && !!gb.stick && !P.grounded, dropLook = (P.dropBend || 0) < -.05 || (typeof AIRG !== 'undefined' && AIRG.cu > .05) || (typeof AIRNADE !== 'undefined' && AIRNADE.on);
  if (typeof ACF !== 'undefined') { if (hold && ACF.on && THS.acfPark == null) { THS.acfPark = ACF.on; ACF.on = false; } else if (!hold && THS.acfPark != null) { ACF.on = THS.acfPark; THS.acfPark = null; } }
  if (dropLook && (hold || (typeof QN !== 'undefined' && QN.held))) { THS.dsOwn = true; return; }
  if (THS.dsOwn) { /* the drop look just ended (the gesture changed, or the hold was released / cancelled): hand the camera back now */ THS.dsOwn = false; THS.handBack = (THS.handBack || 0) + 1;
    try { if (typeof CAMLK !== 'undefined' && !input.downShot && !(typeof RF !== 'undefined' && RF.dsHold)) CAMLK.downT = 0; if (typeof DSCAM !== 'undefined') DSCAM.extra = 0; } catch (e) {} } }
THS.pointer = (() => { try { return localStorage.getItem('santa.thpointer') === '1'; } catch (e) { return false; } })();
/* the bomb stick's yellow DASHED line (06 slingDraw .slA: the slingshot's 'the throw goes the other way' pointer, from the knob through the button and on): OFF by default */
setTimeout(() => { if (typeof slingDraw === 'function') slingDraw = (sd => function () { const r = sd.apply(this, arguments); try { if (!THS.pointer && typeof gStick !== 'undefined') { const a = gStick.querySelector('.slA'); if (a) a.style.display = 'none'; } } catch (e) {} return r; })(slingDraw); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.ths = THS; THS.tpf = TPF; window.JAX.thsDir = () => SLSHOT.dir; } }, 0);
function thsTick() { try { thsCam(); } catch (e) {} if (THS.relE != null && !player.nadePend && !(typeof gb !== 'undefined' && gb)) THS.relE = null; }
// ---- THROW AIM in the AIR + HELD DROPS from the JET (Colin, Dec 8: "in the air, press and hold: with the slingshot, pulling the thumb UP aims straight DOWN ...
// on vehicles, press and HOLD the bomb button to aim drops, exactly as when jetpacking, not only the tap")
// * THROW AIM: SLINGSHOT (default) = in the air the held stick's vertical is inverted (pull UP = in close / straight down, pull DOWN = out far); DIRECT =
//   as before (drag DOWN aims down). On the ground the football pull is already a slingshot.
// * THE JET's BOMB BAY (05q, while she rides it): a TAP drops a bomb as before; a HOLD (> VDROP.hold s) opens the drop aim: a pink ring on the ground at
//   where the bomb will land, moved by the drag (SLINGSHOT: pull back = further ahead, up = in under the jet; DIRECT: the drag's own way), out to VDROP.far m
//   round the natural landing point; RELEASE = the bomb drops with the velocity that lands it on the ring. Perf: JET DROP AIM ON / OFF.
const VDROP = { on: (() => { try { return localStorage.getItem('santa.vdrop') !== '0'; } catch (e) { return true; } })(), hold: .18, far: 22, p: null, ring: null, tgt: new THREE.Vector3(), n: 0 };
THS.aim = (() => { try { return localStorage.getItem('santa.thaim') === 'DIRECT' ? 'DIRECT' : 'SLINGSHOT'; } catch (e) { return 'SLINGSHOT'; } })();
setTimeout(() => { if (typeof gbAimInput === 'function') gbAimInput = (ga => function () { const r = ga.apply(this, arguments); try { if (THS.on && THS.aim === 'SLINGSHOT' && gb && gb.stick && !gb.sling && typeof airArcOn === 'function' && airArcOn() && typeof SLSHOT !== 'undefined') {
    /* (1331, his 'in the air it doesn't rotate like on the ground') the air hold turns like the ground pull: past the side edge, toward the throw (pulled left = the view swings right), faster further out */
    const sx = clamp(gb.kx / GBTN.R, -1, 1), a = Math.abs(sx), E = SLSHOT.edge * .6; input.turn = a > E ? -Math.sign(sx) * Math.min(1, Math.pow((a - E) / (1 - E), CTRL.curve) * SLSHOT.edgeK) : 0; } } catch (e) {} return r; })(gbAimInput); }, 0);
setTimeout(() => { if (typeof gbTarget === 'function') gbTarget = (gt => function (G, dt) { try { if (THS.aim === 'SLINGSHOT' && G && !G.sling && typeof airArcOn === 'function' && airArcOn()) return gt.call(this, Object.assign({}, G, { ky: -G.ky }), dt); } catch (e) {} return gt.apply(this, arguments); })(gbTarget); }, 0);
function vdRing() { if (VDROP.ring) return VDROP.ring; const m = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3aa0).multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: .85, depthWrite: false }));
  const c = new THREE.Mesh(new THREE.RingGeometry(.12, .22, 16).rotateX(-Math.PI / 2), m.material); m.add(c); m.renderOrder = 8; m.visible = false; scene.add(m); return (VDROP.ring = m); }
function vdOn() { return VDROP.on && typeof JETV !== 'undefined' && JETV.ride && typeof JV !== 'undefined' && JV.bombOn; }
/* where a straight drop lands now (the jet's own prediction), then the aim offset round it */
function vdAim() { const J = JETV, V = VDROP.p; if (!V) return null; const a = new THREE.Vector3().copy(J.pos).add(new THREE.Vector3(0, -.45, 0)), v = new THREE.Vector3().copy(J.vel).add(new THREE.Vector3(0, -2, 0));
  for (let i = 0; i < 80; i++) { v.y -= 18 * .04; a.addScaledVector(v, .04); const g = floorBelow(a.x, a.z, a.y + 1); if (a.y <= g + .15 || solidAt(a)) { a.y = g; break; } }
  const k = Math.min(1, Math.hypot(V.kx, V.ky) / (typeof ssRange === 'function' ? ssRange() : 200)), s = THS.aim === 'SLINGSHOT' ? -1 : 1, l = Math.hypot(V.kx, V.ky) || 1, fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx;
  const fwd = s * (-V.ky / l) * k * VDROP.far, side = s * (V.kx / l) * k * VDROP.far * .6; /* screen up = ahead (DIRECT); SLINGSHOT flips it: pull back = ahead */
  const x = a.x + fx * fwd + rx * side, z = a.z + fz * fwd + rz * side; return VDROP.tgt.set(x, floorBelow(x, z, J.pos.y), z); }
addEventListener('pointerdown', e => { if (!vdOn() || !e.target || !e.target.closest || !e.target.closest('#bombbtn')) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); VDROP.p = { id: e.pointerId, x: e.clientX, y: e.clientY, kx: 0, ky: 0, t0: performance.now() }; }, { capture: true, passive: false });
addEventListener('touchstart', e => { if (vdOn() && e.target && e.target.closest && e.target.closest('#bombbtn')) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
addEventListener('pointermove', e => { const V = VDROP.p; if (!V || e.pointerId !== V.id) return; V.kx = e.clientX - V.x; V.ky = e.clientY - V.y; e.stopImmediatePropagation(); }, { capture: true });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { const V = VDROP.p; if (!V || e.pointerId !== V.id) return; e.stopImmediatePropagation(); VDROP.p = null; if (VDROP.ring) VDROP.ring.visible = false; if (ev === 'pointercancel' || !vdOn()) return;
  const held = (performance.now() - V.t0) / 1000 > VDROP.hold || Math.hypot(V.kx, V.ky) > 14; let t = null; if (held) { VDROP.p = V; t = vdAim(); VDROP.p = null; }
  if (typeof jvBombDrop !== 'function' || !jvBombDrop()) return; if (!t) return;
  const J = JETV, b = J.bombs.find(x => x.live && x.age === 0) || J.bombs.filter(x => x.live).at(-1); if (!b) return; const p = b.m.position, vy = b.v.y, dy = p.y - t.y, tt = (vy + Math.sqrt(Math.max(0, vy * vy + 36 * Math.max(.1, dy)))) / 18;
  b.v.x = (t.x - p.x) / tt; b.v.z = (t.z - p.z) / tt; VDROP.n++; }, { capture: true });
function vdTick() { const V = VDROP.p; if (V && vdOn() && typeof SLSHOT !== 'undefined') { try { const sx = V.kx / (typeof ssRange === 'function' ? ssRange() : 200), a = Math.abs(sx), E = SLSHOT.edge; if (a > E) camYaw += -Math.sign(sx) * Math.min(1, Math.pow((a - E) / (1 - E), CTRL.curve) * SLSHOT.edgeK) * CTRL.rate * (player.dtLast || .016) * camTurnDir(); } catch (e) {} } if (!V || !vdOn()) { if (VDROP.ring) VDROP.ring.visible = false; if (VDROP.drew) { VDROP.drew = false; thgHide(); } if (V && !vdOn()) VDROP.p = null; return; } const held = (performance.now() - V.t0) / 1000 > VDROP.hold || Math.hypot(V.kx, V.ky) > 14; const R = vdRing(); if (!held) { R.visible = false; return; } VDROP.drew = true;
  const t = vdAim(); if (!t) return; R.position.set(t.x, t.y + .07, t.z); R.visible = true; try { if (JETV.mark) JETV.mark.visible = false; } catch (e) {}
  if (THS.guide === 'START') { /* the bomb's own start: from the bay, the velocity the release will give it */ const J = JETV, a = new THREE.Vector3().copy(J.pos).add(new THREE.Vector3(0, -.45, 0)), v = new THREE.Vector3().copy(J.vel).add(new THREE.Vector3(0, -2, 0)), dy = a.y - t.y, tt = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 36 * Math.max(.1, dy)))) / 18;
    v.x = (t.x - a.x) / tt; v.z = (t.z - a.z) / tt; thgDraw(a, v, 18, false); R.visible = false; /* START's own ring = the true impact */ } }
// ================================================================ HUD CLEARANCE (Colin, Dec 8, his 1344 shot: the floating "RIFLE / RARE" box label sat on the reload button, the
// "-" and the weapon pill; the reload "R" sat too high, out of thumb reach)
// * hudRects(): the HUD's button rects (right column, left column, the bars, the map), CACHED: re-measured at most every 250 ms.
// * hudClear(x, y, w, h): a label anchored at its bottom-centre (x, y) slid clear of every HUD rect, toward the screen centre, kept near its anchor.
//   05k's weapon-box label calls it after its projection (one guarded line there).
// * THE RELOAD BUTTON (09h #arBtn): a little MAGAZINE icon (inline SVG, house style, no filter) instead of "R"; placed IN the right column, under the weapon pill
//   (portrait: under the pill, centred on it; landscape: under the weapon row's right end), stepped down past anything in the way (the grenade button + its
//   ring, the "-", the pill) and never off the bottom. Perf MISC: RELOAD BUTTON: LOW (new) / OLD.
const HCLR = { t: 0, rects: [], low: (() => { try { return localStorage.getItem('santa.arlow') !== '0'; } catch (e) { return true; } })(), near: (() => { try { return localStorage.getItem('santa.arnear') !== '0'; } catch (e) { return true; } })(), n: 0 };
function hudRects() { const now = performance.now(); if (now - HCLR.t < 250) return HCLR.rects; HCLR.t = now; const out = [], add = (e, pad = 4) => { if (!e) return; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) out.push({ l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad, id: e.id }); };
  for (const id of ['wswap', 'wpair', 'bombbtn', 'arBtn', 'thrring', 'hudstack', 'minimap', 'mapframe', 'thudmap', 'cam', 'gog', 'bbxbtn', 'vcbbtn', 'vcbjet', 'perfbtn', 'menu', 'bbxpanel']) add(document.getElementById(id));
  for (const e of document.querySelectorAll('#wswap ~ .hpill, .hpill, #railfold')) add(e); const rail = typeof invRail === 'function' ? invRail() : null; if (rail) for (const c of rail.children) add(c);
  HCLR.rects = out; return out; }
function hudClear(x, y, w, h) { const R = hudRects(), cx = innerWidth / 2; let X = x, Y = y; for (let k = 0; k < 8; k++) { const l = X - w / 2, t = Y - h, r = X + w / 2, b = Y; const hit = R.find(q => q.l < r && q.r > l && q.t < b && q.b > t); if (!hit) break;
    HCLR.n++; if (X > cx) X = Math.min(X, hit.l - 4 - w / 2); else X = Math.max(X, hit.r + 4 + w / 2); /* slide toward the middle, just clear of it */ }
  X = Math.max(w / 2 + 4, Math.min(innerWidth - w / 2 - 4, X)); return [X, Y]; }
const MAG_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" style="display:block"><path d="M8.2 3.5h6.6l.9 3.2-1.2 13.2a1.6 1.6 0 0 1-1.6 1.4h-3.4a1.6 1.6 0 0 1-1.6-1.5L7.3 6.7z" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 9.2h5.6M9.2 12.4h5.1M9.4 15.6h4.6" stroke="#9ff3ff" stroke-width="1.4" stroke-linecap="round"/><path d="M10.2 3.5l.4-1.6h2.6l.4 1.6" fill="#ffd36b" stroke="#ffd36b" stroke-width="1" stroke-linejoin="round"/></svg>';
function hudArPlace() { if (typeof arEls !== 'function') return false; const E = arEls(), ws = document.getElementById('wswap'); const r = ws && ws.getBoundingClientRect(); if (!r || !r.width) return false;
  if (RLB.on) return rlbPlace(E, r);
  if (E.btn.dataset.mag !== '1') { E.btn.dataset.mag = '1'; E.btn.innerHTML = MAG_SVG; E.btn.setAttribute('aria-label', 'reload'); } E.btn.style.width = E.btn.style.height = '38px'; E.btn.style.borderRadius = '19px';
  if (WPAIR.on && wpairArPlace(E)) return true; E.btn.classList.remove('wpn'); WPAIR.arNest = false;
  const S = 38, land = innerWidth > innerHeight, cx = land ? r.right - S / 2 : r.left + r.width / 2; let top = Math.round(r.bottom + 8);
  const obs = []; for (const id of ['bombbtn', 'thrring', 'minimap', 'mapframe']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none') continue; const q = e.getBoundingClientRect(); if (q.width) obs.push(q); }
  const bombR = typeof GBTN !== 'undefined' ? GBTN.R : 0, bb = document.getElementById('bombbtn'); /* the grenade ring folds out GBTN.R round the button while held: keep out of that too */
  if (bb) { const q = bb.getBoundingClientRect(); if (q.width) { const c = [q.left + q.width / 2, q.top + q.height / 2]; obs.push({ left: c[0] - bombR * .7, right: c[0] + bombR * .7, top: c[1] - bombR * .7, bottom: c[1] + bombR * .7 }); } }
  const maxTop = innerHeight - S - 8 - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0); let x = Math.round(cx - S / 2);
  if (HCLR.near && bb) { /* NEAR: tucked in beside the bomb button, under the gun pill, inside the right column's band (not below it) */ const q = bb.getBoundingClientRect(), sar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sar')) || 0;
    if (q.width) { const hard = obs.slice(0, obs.length - 1).concat([r]), cands = [[q.right + 6, q.top + q.height / 2 - S / 2], [q.right + 6, q.bottom - S], [q.left - S - 6, q.bottom - S], [q.right - S / 2, q.bottom + 6]];
      for (const [cx2, cy2] of cands) { const X = Math.round(cx2), Y = Math.round(cy2); if (X < 4 || X + S > innerWidth - 4 - sar || Y < 4 || Y > maxTop) continue; if (hard.some(o => o.left < X + S + 3 && o.right > X - 3 && o.top < Y + S + 3 && o.bottom > Y - 3)) continue; E.btn.style.left = X + 'px'; E.btn.style.top = Y + 'px'; HCLR.slot = [X, Y]; return true; } } }
  for (let k = 0; k < 40; k++) { const hit = obs.find(q => q.left < x + S + 3 && q.right > x - 3 && q.top < top + S + 3 && q.bottom > top - 3); if (!hit) break; top = Math.round(hit.bottom + 6); if (top > maxTop) { top = Math.round(r.bottom + 8); x = Math.round(Math.min(innerWidth - S - 6, Math.max(...obs.map(o => o.right)) + 6)); /* no room under: beside, toward the edge */ break; } }
  E.btn.style.left = x + 'px'; E.btn.style.top = Math.min(top, maxTop) + 'px'; return true; }
setTimeout(() => { if (typeof arBtn === 'function') arBtn = (ab => function () { const r = ab.apply(this, arguments); try { if (HCLR.force && AR.el && AR.el.btn.style.display === 'none') { AR.el.btn.style.display = 'flex'; arPlace(); } } catch (e) {} return r; })(arBtn); }, 0); /* debug (JAX.bbx.arShow): keep it shown for a frame grab */
setTimeout(() => { if (typeof arPlace === 'function') arPlace = (ap => function () { if ((HCLR.low || RLB.on) && hudArPlace()) return; return ap.apply(this, arguments); })(arPlace); }, 0);
setInterval(() => { try { if ((HCLR.low || RLB.on) && typeof AR !== 'undefined' && AR.el && AR.el.btn.style.display !== 'none') hudArPlace(); } catch (e) {} }, 300);
function thrInit() { THR.inited = true; if (typeof bombBtn === 'undefined') return;
  const NS = 'http://www.w3.org/2000/svg', rg = document.createElementNS(NS, 'svg'); rg.setAttribute('viewBox', '-50 -50 100 100'); rg.id = 'thrring';
  rg.style.cssText = 'position:fixed;width:96px;height:96px;z-index:5;display:none;touch-action:none;overflow:visible;pointer-events:none'; rg.innerHTML = '<circle r="40" fill="none" stroke="rgba(255,255,255,.001)" stroke-width="20" style="pointer-events:stroke"/><circle r="40" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.2" style="pointer-events:none"/><g class="ch" style="pointer-events:none;transition:transform .24s cubic-bezier(.3,1.4,.6,1)"></g>';
  document.body.appendChild(rg); THR.ring = rg; let sw = null;
  rg.addEventListener('pointerdown', e => { if (!thrSpinOn()) return; e.preventDefault(); e.stopPropagation(); sw = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { rg.setPointerCapture(e.pointerId); } catch (er) {} });
  const end = e => { if (!sw || e.pointerId !== sw.id) return; e.preventDefault(); e.stopPropagation(); const r = rg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, a0 = Math.atan2(sw.y - cy, sw.x - cx), a1 = Math.atan2(e.clientY - cy, e.clientX - cx);
    let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const mv = Math.hypot(e.clientX - sw.x, e.clientY - sw.y); sw = null; thrSpin(mv < 10 ? 1 : da >= 0 ? 1 : -1); };
  rg.addEventListener('pointerup', end); rg.addEventListener('pointercancel', () => { sw = null; });
  for (const ev of ['pointermove', 'touchstart', 'touchmove']) rg.addEventListener(ev, e => { if (sw) e.stopPropagation(); });
  const ic = document.createElement('div'); ic.style.cssText = 'position:absolute;inset:0;display:none;align-items:center;justify-content:center;font:800 22px/1 system-ui,sans-serif;pointer-events:none;border-radius:25px'; bombBtn.appendChild(ic); THR.ico = ic;
  const bd = document.createElement('div'); bd.style.cssText = 'position:absolute;left:-5px;top:-5px;min-width:15px;height:15px;padding:0 3px;box-sizing:border-box;border-radius:8px;font:800 9px/15px system-ui;color:#101018;text-align:center;pointer-events:none;display:none'; bombBtn.appendChild(bd); THR.badge = bd;
  // the cube in her hand (while a cube is loaded, in place of the grenade)
  const px = new THREE.Group(), pm = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), new THREE.MeshStandardMaterial({ color: 0x2c2733, roughness: .5, metalness: .5 })), pe = new THREE.LineSegments(new THREE.EdgesGeometry(pm.geometry), new THREE.LineBasicMaterial({ color: 0xff2fc4 }));
  px.add(pm, pe); px.visible = false; scene.add(px); THR.proxy = px; THR.pe = pe; }
function thrDraw(force) { const rg = THR.ring; if (!rg || typeof bombBtn === 'undefined') return; const L = thrItems(); if (!L.includes(THR.cur)) THR.cur = 'nade';
  const key = L.join() + '|' + THR.cur + '|' + THR.sel, vis = bombBtn.style.display !== 'none' && thrSpinOn() && L.length > 1 && !(typeof selecting !== 'undefined' && selecting);
  rg.style.display = vis ? '' : 'none'; rg.firstChild.style.pointerEvents = thrSpinOn() ? 'stroke' : 'none'; const r = bombBtn.getBoundingClientRect(); if (vis && r.width) { rg.style.left = Math.round(r.left + r.width / 2 - 48) + 'px'; rg.style.top = Math.round(r.top + r.height / 2 - 48) + 'px'; }
  if (key === THR.key && !force) return; THR.key = key; const g = rg.querySelector('.ch'), n = L.length, ci = Math.max(0, L.indexOf(THR.cur));
  g.innerHTML = L.map((k, i) => { const a = (i - ci) / n * Math.PI * 2 - Math.PI / 2, on = i === ci, K = THR.K[k], x = (Math.cos(a) * 40).toFixed(1), y = (Math.sin(a) * 40).toFixed(1); return `<circle cx="${x}" cy="${y}" r="${on ? 7.5 : 5.5}" fill="${on ? K.c : 'rgba(20,10,24,.75)'}" stroke="${K.c}" stroke-width="1.6"/><text x="${x}" y="${(+y + 3).toFixed(1)}" text-anchor="middle" font-size="${on ? 8 : 6.5}" font-weight="800" fill="${on ? '#101018' : K.c}">${K.i}</text>`; }).join('');
  /* the turn: the chambers start rotated by the step just taken and spring to rest */
  g.style.transition = 'none'; g.style.transform = `rotate(${THR.dir || 0}deg)`; THR.dir = 0; requestAnimationFrame(() => requestAnimationFrame(() => { g.style.transition = ''; g.style.transform = 'rotate(0deg)'; }));
  const svg = bombBtn.querySelector('svg'), K = THR.K[THR.cur], cube = THR.cur !== 'nade'; if (svg) svg.style.display = cube ? 'none' : ''; THR.ico.style.display = cube ? 'flex' : 'none'; THR.ico.textContent = K.i; THR.ico.style.color = K.c;
  bombBtn.style.borderColor = cube ? K.c : ''; THR.badge.style.display = cube ? 'block' : 'none'; THR.badge.style.background = K.c; THR.badge.textContent = THR.cur === 'box' ? '♪' : (vcbGod() ? '∞' : '1'); }
function thrTick() { if (!THR.inited) thrInit(); if (!THR.ring) return; const L = thrItems(); if (!L.includes(THR.cur)) thrLoad('nade', true); thrDraw(false);
  const cube = THR.cur !== 'nade'; try { if (typeof handNade !== 'undefined') { const show = cube && handNade.visible; handNade.scale.setScalar(cube ? .001 : 1); THR.proxy.visible = show; if (show) { THR.proxy.position.copy(handNade.position); THR.proxy.rotation.y += .03; THR.pe.material.color.set(THR.K[THR.cur].c); } } } catch (e) {} }
// ---- HUD BUTTONS: PAIRED (his "cookie-bite" design): the weapon is one big circle; the SUB-WEAPON is a smaller circle tucked on its
// diagonal with a BITE cut from its outline (an SVG mask = the big circle's silhouette + a gap, subtracted), and the RELOAD magazine nests
// on the other diagonal the same way. Tap the small one = it slides + grows into the main seat while the main shrinks into the small seat,
// and the swap plays (06 swapTo). Tap the main = the small seat steps to the next carried gun (so 3+ guns stay reachable). The old pill
// (#wswap) stays in the layout under the big circle (one slot shown), so everything anchored to it still finds it. SVG only, no CSS filter.
const WPAIR = { on: (() => { try { return localStorage.getItem('santa.wpair') !== 'old'; } catch (e) { return true; } })(), R: 27, r: 18, rr: 15, gap: 4, sub: null, cur: null, key: '', anim: null, ms: 200, svg: null, was: false };
function wpairCarried() { return WEAPONS.filter(w => w !== 'grenade' && (typeof loadHas !== 'function' || loadHas(w))); }
function wpairIcon(w, x, y, wd) { const src = document.querySelector('#wswap [data-w="' + w + '"] svg'); if (!src) return null; const c = src.cloneNode(true), h = wd / 2;
  c.setAttribute('x', (x - wd / 2).toFixed(1)); c.setAttribute('y', (y - h / 2).toFixed(1)); c.setAttribute('width', wd); c.setAttribute('height', h); c.removeAttribute('style');
  const st = src.getAttribute('style') || '', col = (st.match(/fill:\s*([^;]+)/) || [])[1] || '#fff'; c.setAttribute('fill', col); c.setAttribute('stroke', col); c.style.pointerEvents = 'none'; return c; }
function wpairLayout() { const land = innerWidth > innerHeight, R = WPAIR.R, r = WPAIR.r, rr = WPAIR.rr, u = Math.SQRT1_2;
  const sub = [-u * (R + r * .5), u * (R + r * .5)]; /* lower-left: toward the thumb */
  const rl = land ? [8, R + rr * .8] : [-30, -20]; /* portrait: upper-left, clear of the rail's fold tab; landscape: under the circle (the map is above) */
  return { sub, rl, land }; }
function wpairBuild() { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.id = 'wpair'; s.setAttribute('viewBox', '-80 -80 160 160');
  s.style.cssText = 'position:fixed;width:160px;height:160px;z-index:7;pointer-events:none;overflow:visible;display:none;opacity:var(--hudop,.85);touch-action:none';
  s.innerHTML = '<defs><mask id="wpbite" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160"><rect x="-80" y="-80" width="160" height="160" fill="#fff"/><circle cx="0" cy="0" r="' + (WPAIR.R + WPAIR.gap) + '" fill="#000"/></mask></defs><g class="rlm" mask="url(#wpbite)"><g class="rl"></g></g><g class="subm" mask="url(#wpbite)"><g class="sub"></g></g><g class="main"></g>';
  document.body.appendChild(s); WPAIR.svg = s;
  const tap = (g, fn) => { g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} fn(); }); for (const ev of ['touchstart', 'touchmove', 'touchend']) g.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }); };
  tap(s.querySelector('.sub'), wpairSwap); tap(s.querySelector('.main'), wpairCycle);
  const st = document.createElement('style'); st.textContent = 'body.wpair #wswap{background:transparent!important;border-color:transparent!important;box-shadow:none!important}body.wpair #wswap .slot{opacity:0!important}body.wpair #wswap .slot:not(.wpk){display:none!important}body.wpair #arBtn.wpn{border-color:transparent!important;background:transparent!important}'; document.head.appendChild(st); }
function wpairCycle() { const L = wpairCarried().filter(w => w !== WPAIR.cur); if (!L.length) return; const i = L.indexOf(WPAIR.sub); WPAIR.sub = L[(i + 1) % L.length]; WPAIR.key = ''; try { sfxSet('ui', .55, 1.05, 1.15); } catch (e) {} }
function wpairSwap() { if (!WPAIR.sub || WPAIR.anim || typeof swapTo !== 'function') return; const to = WEAPONS.indexOf(WPAIR.sub); if (to < 0) return;
  WPAIR.anim = { t0: performance.now(), from: WPAIR.cur, to: WPAIR.sub }; WPAIR.sub = WPAIR.cur; try { sfxSet('ui', .6, 1.2, 1.3); } catch (e) {} swapTo(to); }
function wpairDraw(M) { const s = WPAIR.svg, L = wpairLayout(), R = WPAIR.R, r = WPAIR.r, NS = 'http://www.w3.org/2000/svg', A = WPAIR.anim;
  let k = 0; if (A) { k = Math.min(1, (performance.now() - A.t0) / WPAIR.ms); if (k >= 1) { WPAIR.anim = null; WPAIR.key = ''; } }
  const ar = document.getElementById('arBtn'), arOn = !!(ar && WPAIR.arNest && ar.style.display !== 'none');
  const key = WPAIR.cur + '|' + WPAIR.sub + '|' + arOn + '|' + L.land + '|' + (A ? 'a' : '') + '|' + WPAIR.ammo;
  const mg = s.querySelector('.main'), sg = s.querySelector('.sub'), rg = s.querySelector('.rl');
  if (key !== WPAIR.key) { WPAIR.key = key; const A2 = WPAIR.anim, mainW = A2 ? A2.from : WPAIR.cur, subW = A2 ? A2.to : WPAIR.sub;
    mg.innerHTML = '<circle r="' + R + '" fill="rgba(10,14,10,.3)" stroke="rgba(255,255,255,.3)" stroke-width="1" style="pointer-events:all"/>'; const mi = mainW && wpairIcon(mainW, 0, -1, 34); if (mi) mg.appendChild(mi);
    if (WPAIR.ammo && !A2) { const t = document.createElementNS(NS, 'text'); t.setAttribute('y', 17); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', 9); t.setAttribute('font-weight', 800); t.setAttribute('fill', '#fff'); t.style.pointerEvents = 'none'; t.textContent = WPAIR.ammo; mg.appendChild(t); }
    sg.innerHTML = ''; sg.style.display = subW ? '' : 'none'; if (subW) { sg.innerHTML = '<circle r="' + r + '" fill="rgba(10,14,10,.3)" stroke="rgba(255,255,255,.38)" stroke-width="1" style="pointer-events:all"/>'; const si = wpairIcon(subW, 0, 0, 24); if (si) sg.appendChild(si); }
    rg.innerHTML = arOn ? '<circle r="' + WPAIR.rr + '" fill="rgba(10,14,30,.4)" stroke="rgba(255,255,255,.45)" stroke-width="1"/>' : ''; rg.setAttribute('transform', 'translate(' + L.rl[0] + ' ' + L.rl[1] + ')'); }
  /* the swap: the small seat's gun slides + grows into the main seat, the main's shrinks into the small seat (no bite while they pass) */
  const e = k * k * (3 - 2 * k), sx = L.sub[0], sy = L.sub[1], sc = r / R;
  const sm = sg.parentNode; /* the mask sits on an untransformed wrapper: a mask resolves in the masked element's own (translated) space */
  if (A) { sm.removeAttribute('mask'); mg.setAttribute('transform', 'translate(' + (sx * e).toFixed(1) + ' ' + (sy * e).toFixed(1) + ') scale(' + (1 + (sc - 1) * e).toFixed(3) + ')'); sg.setAttribute('transform', 'translate(' + (sx * (1 - e)).toFixed(1) + ' ' + (sy * (1 - e)).toFixed(1) + ') scale(' + (1 + (1 / sc - 1) * e).toFixed(3) + ')'); s.appendChild(sm); }
  else { sm.setAttribute('mask', 'url(#wpbite)'); s.insertBefore(sm, mg); mg.removeAttribute('transform'); sg.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ')'); }
  s.style.left = Math.round(M[0] - 80) + 'px'; s.style.top = Math.round(M[1] - 80) + 'px'; }
function wpairArPlace(E) { if (!WPAIR.on || !WPAIR.M) { WPAIR.arNest = false; E.btn.classList.remove('wpn'); return false; } const L = wpairLayout(), S = WPAIR.rr * 2;
  E.btn.classList.add('wpn'); E.btn.style.width = E.btn.style.height = S + 'px'; E.btn.style.borderRadius = WPAIR.rr + 'px'; E.btn.style.left = Math.round(WPAIR.M[0] + L.rl[0] - WPAIR.rr) + 'px'; E.btn.style.top = Math.round(WPAIR.M[1] + L.rl[1] - WPAIR.rr) + 'px'; WPAIR.arNest = true; return true; }
function wpairTick() { const ws = document.getElementById('wswap'); if (!ws) return; const sel = typeof selecting !== 'undefined' && selecting;
  const on = WPAIR.on && !sel && getComputedStyle(ws).display !== 'none'; document.body.classList.toggle('wpair', WPAIR.on);
  if (!on) { if (WPAIR.svg) WPAIR.svg.style.display = 'none'; if (WPAIR.was) { WPAIR.was = false; WPAIR.M = null; WPAIR.arNest = false; try { bombPlaced = ''; } catch (e) {} try { const b = document.getElementById('arBtn'); if (b) { b.classList.remove('wpn'); arPlace(); } } catch (e) {} for (const el of ws.querySelectorAll('.wpk')) el.classList.remove('wpk'); } return; }
  if (!WPAIR.svg) wpairBuild(); WPAIR.was = true;
  const cur = typeof weapon === 'function' ? weapon() : null, w = cur && cur !== 'none' ? cur : WEAPONS[wpn];
  for (const el of ws.querySelectorAll('[data-w]')) el.classList.toggle('wpk', el.dataset.w === w);
  if (w !== WPAIR.cur) { if (WPAIR.cur && WPAIR.cur !== w && !WPAIR.anim) WPAIR.sub = WPAIR.cur; WPAIR.cur = w; }
  const C = wpairCarried().filter(x => x !== w); if (!C.includes(WPAIR.sub)) WPAIR.sub = C[0] || null;
  const am = ws.querySelector('[data-w="' + w + '"] .ammo'); WPAIR.ammo = am && am.style.display !== 'none' ? am.textContent : '';
  const q = ws.getBoundingClientRect(); if (!q.width) return; const M = [q.left + q.width / 2, q.top + q.height / 2]; WPAIR.M = M; WPAIR.svg.style.display = ''; wpairDraw(M);
  /* the bomb steps clear of the pair: portrait under the cluster, landscape left of it */
  if (typeof bombBtn !== 'undefined' && !(typeof gb !== 'undefined' && gb)) { const L = wpairLayout(), lo = M[1] + Math.max(WPAIR.R, L.sub[1] + WPAIR.r, L.land ? L.rl[1] + WPAIR.rr : 0), lf = M[0] + Math.min(-WPAIR.R, L.sub[0] - WPAIR.r);
    if (!L.land) { const t = Math.round(lo + 8) + 'px'; if (bombBtn.style.top !== t) bombBtn.style.top = t; }
    else { const rt = Math.round(Math.max(GBTN.R + 7, innerWidth - (lf - 8))) + 'px', t = Math.round(M[1] - 25) + 'px'; if (bombBtn.style.right !== rt) bombBtn.style.right = rt; if (bombBtn.style.top !== t) bombBtn.style.top = t; } } }
// ---- BALL NGRIP: PALMED (his, on 1351: 'the ball isn't HELD -- its centre sits at the centre of the hand, it reads as passing through the palm'). Every hero
// palms it like a basketball: the ball sits ON the palm side, out along the hand's MEASURED palm normal by its radius (the plane through the wrist + the
// index / pinky knuckles, so any rig works), and each finger + thumb joint curls toward the ball's surface (a small angle search per joint: its child onto
// the sphere, never into it). After the clips + the pose + updateThrow (05: handNade at the grip bone), so it only moves the ball + the fingers.
const NGRIP = { on: LS('santa.grip', '1', v => v === '0' || v === '1') === '1', r: .14, sink: .9, c: new THREE.Vector3(), t: 0, n: new THREE.Vector3() };
const _ngA = new THREE.Vector3(), _ngB = new THREE.Vector3(), _ngC = new THREE.Vector3(), _ngD = new THREE.Vector3(), _ngQ = new THREE.Quaternion(), _ngW = new THREE.Quaternion(), _ngX = new THREE.Vector3();
function ngripBones(rc) { if (rc.grB !== undefined) return rc.grB; const F = {}; rc.scene.traverse(o => { if (!o.isBone) return; const m = o.name.match(/RightHand(Thumb|Index|Middle|Ring|Pinky)?(\d)?$/); if (m) F[(m[1] || 'Hand') + (m[2] || '')] = o; });
  if (!F.Hand || !F.Index1 || !F.Pinky1 || !F.Middle1) return (rc.grB = null); const ch = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map(f => [1, 2, 3, 4].map(i => F[f + i]).filter(Boolean)).filter(c => c.length >= 2);
  return (rc.grB = { F, ch }); }
function ngripTick() { NGRIP.live = false; if (!NGRIP.on || typeof handNade === 'undefined' || !handNade.visible || !model || !charId || !RECS[charId]) return; const G = ngripBones(RECS[charId]); if (!G) return; const F = G.F;
  F.Hand.getWorldPosition(_ngA); F.Middle1.getWorldPosition(_ngB); F.Index1.getWorldPosition(_ngC); F.Pinky1.getWorldPosition(_ngD);
  const fwd = _ngX.subVectors(_ngB, _ngA), across = _ngD.sub(_ngC); const n = NGRIP.n.crossVectors(across, fwd).normalize(); /* right hand: (index -> pinky) x (wrist -> knuckles) = out of the palm */
  if (!isFinite(n.x)) return; const R = NGRIP.r, C = NGRIP.c.copy(_ngA).addScaledVector(fwd, .6).addScaledVector(n, R * NGRIP.sink); handNade.position.copy(C); NGRIP.live = true; NGRIP.t = performance.now();
  for (const chain of G.ch) for (let j = 0; j < chain.length - 1; j++) { const b = chain[j], c = chain[j + 1]; b.getWorldPosition(_ngA); c.getWorldPosition(_ngB);
    const v = _ngB.clone().sub(_ngA), toC = _ngC.subVectors(C, _ngA), ax = new THREE.Vector3().crossVectors(v, toC); if (ax.lengthSq() < 1e-10) continue; ax.normalize();
    let best = 0, bc = 1e9; for (let th = -.3; th <= 1.5; th += .06) { const p = v.clone().applyAxisAngle(ax, th).add(_ngA), d = p.distanceTo(C), cost = Math.abs(d - R * 1.04) + (d < R ? (R - d) * 4 : 0) + Math.abs(th) * .002; if (cost < bc) { bc = cost; best = th; } }
    if (Math.abs(best) < .01) continue; _ngQ.setFromAxisAngle(ax, best); b.getWorldQuaternion(_ngW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_ngQ.multiply(_ngW))); b.updateMatrixWorld(true); } }
// ---- PERFECT RELOAD FX (his: 'the perfect reload makes the bullets stronger (09h AR.mult) but you can't TELL'). While the boost lasts (AR.boost > 0):
//  1) her tracers swap to a SHELLED tracer: the hot core + a cyan OUTLINE shell round it (one geometry, one additive shader: the shell draws only its face
//     edges = a cyan frame, with bands of light running down its length) -- no sprites, no halo balls, the same one draw per bullet;
//  2) the GRID WARP (03b) kicks in, harder: the mode is forced to PRX.mode for the boost when he has it OFF (not saved), its gain x PRX.gain, and the boosted
//     rounds paint cyan into the grid (B.col). When the boost ends, the mode + gain go back. Perf: PERFECT RELOAD FX ON / OFF, PRX WARP MODE.
const PRXC = { MAGENTA: 0xff3ad2, CYAN: 0x35f4ff };
const PRX_STYLE0 = LS('santa.prxst', 'FLAME', v => v === 'FLAME' || v === 'OUTLINE');   /* MAGENTA = the reload bar's PERFECT zone (09h) */
const PRX = { on: LS('santa.prfx', '1', v => v === '0' || v === '1') === '1', mode: LS('santa.prfxm', 'SHEET', v => ['SHEET', 'REVEAL', 'MIX'].includes(v)), colK: LS('santa.prfxc', 'MAGENTA', v => v in PRXC), gain: 2.2, get col() { return PRXC[this.colK]; }, live: false, forced: false, g0: 1, style: PRX_STYLE0, geoO: null, geoF: null, mat: null, t: { value: 0 }, n: 0 };
/* (his, on 1380: 'the cyan outline doesn't read -- the tracers are already white-ish') THE BOOSTED ROUND, v2: a hot core inside a thick outlined DART -- a
   four-sided shell narrowing to a point at the front, flaring at the tail (a little 'fire bullet'): its facet edges + the tail's rim are drawn as thick
   lines in the PERFECT zone's magenta (PRX COLOUR), with light running down it; its faces stay empty (the negative space -- the grid is pushed round it, wchTick) */
/* (his, on 1388: 'the outline reads as an outlined rectangle -- a blockout. Put a bit of heat behind them, a fire streak, so they feel powerful') THE BOOSTED
   ROUND, v3 FLAME (default; OUTLINE = the 1388 dart, perf BOOST ROUND): a SHAPED core -- a lathed spindle, pointed head, rounded body, soft tail, white-hot
   shading to the boost colour -- and a short HEAT STREAK behind it: two crossed tapered planes with a flame shader (widest just behind the core, thinning
   to nothing, flickering, white at the root -> the boost colour -> gone). No sprites, no dots. ONE material for both looks (aLay picks the part), so the
   program compiles once at boot (both meshes are pre-warmed hidden): no compile on the first boosted shot; still one draw a round. The grid's wake is
   shaped to match (wchTick: a narrow push at the round widening into a rounded flame arc behind it, then closing). */
function prxBuild() { if (PRX.geoF) return;
  const lay = (g, f) => { const n = g.attributes.position.count, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i); g.setAttribute('aLay', new THREE.BufferAttribute(a, 1)); return g; };
  // OUTLINE (1388)
  const core = new THREE.BoxGeometry(.034, .034, .5); core.translate(0, 0, -.3);
  const sh = new THREE.CylinderGeometry(.022, .12, .8, 4, 1, false); sh.rotateX(Math.PI / 2); sh.rotateZ(Math.PI / 4); sh.translate(0, 0, -.4);
  const shn = sh.toNonIndexed(), side = sh.groups[0] ? sh.groups[0].count : 0; const cn = lay(core.toNonIndexed(), () => 0); lay(shn, i => i < side ? 1 : 2);
  PRX.geoO = mergeGeos([cn, shn]);
  // FLAME (1420s): the lathed spindle + the crossed flame planes
  const prof = [[0, 0], [.016, -.03], [.028, -.08], [.034, -.15], [.03, -.25], [.018, -.36], [0, -.43]].map(([r, y]) => new THREE.Vector2(r, y));
  const sp = new THREE.LatheGeometry(prof, 10); sp.rotateX(Math.PI / 2); const spn = lay(sp.toNonIndexed(), () => 4);
  const f1 = new THREE.PlaneGeometry(.2, 1.1, 1, 8); f1.rotateX(-Math.PI / 2); f1.translate(0, 0, -.66); const f2 = f1.clone(); f2.rotateZ(Math.PI / 2);
  const fl = [f1, f2].map(g => lay(g.toNonIndexed(), () => 3)); PRX.geoF = mergeGeos([spn, ...fl]);
  Object.defineProperty(PRX, 'geo', { get() { return PRX.style === 'OUTLINE' ? PRX.geoO : PRX.geoF; }, configurable: true });
  PRX.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: PRX.t, uC: { value: new THREE.Color(PRX.col) } },
    vertexShader: 'attribute float aLay; varying float vL; varying vec2 vUv; varying float vZ; varying float vS; void main(){ vL = aLay; vUv = uv; vZ = position.z; vS = modelMatrix[3].x * 1.7 + modelMatrix[3].z * 2.3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; varying float vL; varying vec2 vUv; varying float vZ; varying float vS;
      void main(){
        if (vL > 3.5) { float t = clamp(-vZ / .43, 0., 1.); vec3 c = mix(vec3(1., .97, 1.) * 3.2, uC * 2.2 + .3, smoothstep(.45, 1., t)); gl_FragColor = vec4(c, 1.); return; }   /* the spindle: white-hot head, the colour at the tail */
        if (vL > 2.5) { float t = vUv.y, s = abs(vUv.x - .5) * 2.;   /* the heat streak: t 0 = just behind the core .. 1 = its end */
          float n = .5 + .5 * sin(t * 15. - uT * 41. + vS), n2 = .5 + .5 * sin(t * 33. + uT * 57. + vS * 1.7);
          float w = (1. - t) * (.55 + .45 * smoothstep(0., .25, t)) * (.85 + .2 * n);   /* widest a little behind the root, tapering out */
          float e = 1. - smoothstep(w * .35, w, s + (n2 - .5) * .16 * t);
          float a = e * pow(1. - t, 1.5) * smoothstep(0., .05, t) * (.7 + .3 * n);
          vec3 c = mix(vec3(1., .95, 1.) * 1.9, uC * 1.7, smoothstep(0., .5, t + s * .5));
          gl_FragColor = vec4(c, a * .9); return; }
        float band = .6 + .4 * smoothstep(.4, 1., sin(vZ * 22. + uT * 34.));
        if (vL < .5) { gl_FragColor = vec4(mix(vec3(1.), uC, .35) * 1.7, 1.); return; }
        float edge;
        if (vL < 1.5) { float f = fract(vUv.x * 4.); float d = min(f, 1. - f); edge = 1. - smoothstep(.07, .15, d); edge = max(edge, 1. - smoothstep(.05, .12, vUv.y)); }
        else { float r = length(vUv - .5) * 2.; edge = smoothstep(.62, .8, r); }
        gl_FragColor = vec4(uC * (1.4 + band * .8), edge * band); }` });
  for (const g of [PRX.geoO, PRX.geoF]) { const w = new THREE.Mesh(g, PRX.mat); w.visible = false; w.frustumCulled = false; scene.add(w); } /* warmAll compiles the one program at boot */
  /* (perf) the boost FORCES the SHEET warp when he has it OFF: its line + fill materials were then created -- and compiled -- on the first boosted shot,
     mid-fight (+2 programs measured). A tiny hidden sheet built the same way (03b WSheet, its own materials) is compiled by warmAll at boot instead. */
  try { if (typeof WSheet === 'function' && !PRX.warmSheet) { PRX.warmSheet = [0, 1].map(k => { const S = new WSheet({ cols: 3, rows: 3, radial: .72, fill: true }); S.group.visible = false; if (k && S.fill) S.fill.material.userData.gi = 1; return S; }); /* the real sheet's fill compiles BOTH ways (un-patched at its first draw, GI-patched a little later): one warm copy of each */ } } catch (e) {} }
function mergeGeos(gs) { const out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'aLay']) { const arrs = gs.map(g => g.attributes[k].array), n = arrs.reduce((a, b) => a + b.length, 0), A = new Float32Array(n); let o = 0; for (const a of arrs) { A.set(a, o); o += a.length; } out.setAttribute(k, new THREE.BufferAttribute(A, gs[0].attributes[k].itemSize)); } return out; }
try { prxBuild(); } catch (e) {}
setTimeout(() => { if (typeof arShot === 'function') arShot = (as => function (w, U) { const was = typeof AR !== 'undefined' && AR.boost > 0; const r = as.apply(this, arguments);
  try { if (was && PRX.on && U && U.m) { prxBuild(); U.m.geometry = PRX.geo; U.m.material = PRX.mat; U.col = PRX.col; U.prx = 1; PRX.n++; prxShotFx(U); } } catch (e) {} return r; })(arShot); }, 0);
/* (his, on 1446: 'I can't tell the perfect-reload rounds apart in a firefight') THE BOOST, LOUDER: each boosted shot -- the round PRX.big (x1.8 thick, x2.4
   long: the heat streak ~2.6 m), a MAGENTA muzzle flash (the gun light tinted, bigger) + a small magenta burst at the muzzle, a low THUMP layered on the
   shot (rate-limited); each boosted hit -- a magenta + white burst and a bigger grid ring (wchTick); while the boost lasts the weapon button / pill pulses
   magenta (body.prxb). Puffs, the light and the sound reuse what exists: no new material, no new program. Perf: BOOST LOUD ON / OFF. */
const PRXL = { on: LS('santa.prxl', '1', v => v === '0' || v === '1') === '1', big: [1.8, 1.8, 2.4], thumpT: 0 };
function prxShotFx(U) { if (!PRXL.on || PRX.style !== 'FLAME') return; try { U.m.scale.x *= PRXL.big[0]; U.m.scale.y *= PRXL.big[1]; U.m.scale.z *= PRXL.big[2];
    if (typeof flashLight !== 'undefined') { flashLight.color.setHex(PRX.col); flashT = FLASH.t * 1.8; flashS = Math.max(flashS, 1.5); PRXL.flashUntil = performance.now() + 140; }
    const o = U.o || U.m.position, d = U.v ? _pxD.copy(U.v).normalize() : _pxD.set(0, 0, 1);
    for (let i = 0; i < 3; i++) puff(o.clone().addScaledVector(d, .25 + i * .18), d.clone().multiplyScalar(3 + i * 2).add(_pxR.set(rand(-.6, .6), rand(-.3, .6), rand(-.6, .6))), .16 + i * .04, .08, .3 - i * .05, PRX.col, 0xffffff, true, .9, 4);
    const now = performance.now(); if (now - PRXL.thumpT > 90) { PRXL.thumpT = now; sfxSet('boom', .2, .42, .5); } } catch (e) {} }
function prxHitFx(q) { if (!PRXL.on || PRX.style !== 'FLAME') return; try { for (let i = 0; i < 5; i++) puff(q.clone(), _pxR.set(rand(-3, 3), rand(.5, 3.5), rand(-3, 3)).clone(), rand(.18, .3), .1, .4, i < 2 ? 0xffffff : PRX.col, PRX.col, true, .95, 3); } catch (e) {} }
const _pxD = new THREE.Vector3(), _pxR = new THREE.Vector3();
function prxTick(dt) { PRX.t.value += dt; if (PRXL.flashUntil && performance.now() < PRXL.flashUntil && typeof flashLight !== 'undefined') flashLight.color.setHex(PRX.col); /* 05g mgTick resets the gun light to white every frame (non-MG): the boosted flash stays magenta for its moment */ { const b = PRXL.on && typeof AR !== 'undefined' && AR.boost > 0 && !selecting; if (b !== PRXL.hud) { PRXL.hud = b; document.body.classList.toggle('prxb', b); if (!PRXL.st) { PRXL.st = document.createElement('style'); PRXL.st.textContent = '@keyframes prxpulse { from { border-color: rgba(255,58,210,.35); } to { border-color: rgba(255,58,210,1); } } @keyframes prxpulse2 { from { stroke-opacity: .35; } to { stroke-opacity: 1; } } body.prxb #wswap { border-color: #ff3ad2 !important; animation: prxpulse .32s ease-in-out infinite alternate; } body.prxb #wpair .main circle { stroke: #ff3ad2; stroke-width: 3; animation: prxpulse2 .32s ease-in-out infinite alternate; } body.prxb #wpair .main text { fill: #ff8ae6; }'; document.head.appendChild(PRXL.st); } } } const on = PRX.on && typeof AR !== 'undefined' && AR.boost > 0 && !selecting && typeof WARP !== 'undefined';
  if (on && !PRX.live) { PRX.live = true; if (WARP.mode === 'OFF') { PRX.forced = true; WARP.mode = PRX.mode; for (const S of WSH.list) { S._full = true; S._atRest = false; S._dirty = true; } } }
  else if (!on && PRX.live) { PRX.live = false; if (PRX.forced) { PRX.forced = false; WARP.mode = 'OFF'; try { WGF.clear(); WRINGS.length = 0; KL.wsrc.n = 0; } catch (e) {} } } }
// ---- WEAPON WARP CHARACTER (his follow-up: 'each WEAPON TYPE gets its own warp COLOUR and character'): whenever the grid warp is live (his GRID WARP mode, or
// the perfect-reload boost), each round paints its weapon's colour (U.col, unless a power-up already gave it one) and kicks the sheet in its own way:
//   wake: 'slice' = a thin, sharp line cut along its path (the long rifle / sniper); 'buzz' = a busy jittering ripple (the uzi, the auto rifle); 'chunk' =
//   heavy thumps (the minigun); 'none' = the stock wake only (the pistols). ring = the impact ring's size + push (the shotgun: a wide one per pellet).
//   Rockets and explosions keep their big orange blast rings (03 explode -> warpBlast). Perf: WEAPON WARP CHARACTER ON / OFF.
const WCH = { on: LS('santa.wch', '1', v => v === '0' || v === '1') === '1', max: 6, live: new Map(),
  K: { pistol: { c: 0x36e8ff, wake: 'none', ring: [36, 2] }, dual: { c: 0x6ad0ff, wake: 'none', ring: [34, 2] }, uzi: { c: 0xffe14a, wake: 'buzz', ring: [24, 1.4] },
    arc: { c: 0x7ff0ff, wake: 'buzz', ring: [30, 1.8] }, rifle: { c: 0xd8e4ff, wake: 'slice', ring: [18, 5] }, rifle_auto: { c: 0x40ffb0, wake: 'buzz', ring: [30, 2.2] },
    mg: { c: 0xff5a3a, wake: 'chunk', ring: [46, 3.2] }, shotgun: { c: 0xff9a2a, wake: 'none', ring: [52, 1.6] } } };
setTimeout(() => { if (typeof arShot === 'function') arShot = (as => function (w, U) { const r = as.apply(this, arguments); try { if (WCH.on && U && WCH.K[w]) { U.wt = w; if (U.col == null) U.col = WCH.K[w].c; } } catch (e) {} return r; })(arShot); }, 0);
/* the FLAME ARC wake: the sheet parted round the round's recent path (03b swell: lines bowed out from the flight line), narrow at the round, widening
   into a rounded arc behind it, closing at its end -- the negative space reads as a flame behind it. Within the 1391 cap; a few swells a round, 20 /s. */
const PRXARC = { L: 2.4, pts: [.12, .35, .6, .85], r0: .3, r1: 1.05, k: 2.2 }, _paD = new THREE.Vector3(), _paQ = new THREE.Quaternion();
function prxArc(B, c, g) { if (typeof WSH === 'undefined' || !B.v) return; for (const S of WSH.list) { if (!S.group.visible || S.far) continue; const L = S.toLocal(B.m.position), m = 16 * S.uk; if (Math.abs(L.y) > 3 * m) continue;
    const D = _paD.copy(B.v).applyQuaternion(_paQ.copy(S.group.quaternion).invert()); const dl = Math.hypot(D.x, D.z) || 1, fx = D.x / dl, fz = D.z / dl, lift = 1 - Math.max(0, L.y) / (3 * m);
    for (const t of PRXARC.pts) { const R = PRXARC.r0 + (PRXARC.r1 - PRXARC.r0) * Math.sin(Math.PI * t), back = t * PRXARC.L * m;
      S.swell(L.x - fx * back, L.z - fz * back, fx, fz, R * 16, PRXARC.k * g * lift * (1 - t * .5), 0); } if (c) S.tintLocal(L.x, L.z, 18, c, .5); } }
function wchTick(dt) { const L = WCH.live; if (!WCH.on || typeof wSheet !== 'function' || !wSheet() || !WSH.list.length) { if (L.size) L.clear(); return; }
  const seen = new Set(); let n = 0; const g = WARP.gain;
  for (const B of bullets) { if (!B.m || !B.wt) continue; seen.add(B); const K = WCH.K[B.wt], c = hexRGB(B.col != null ? B.col : K.c), p = B.m.position, prev = L.get(B); L.set(B, p.clone());
    if (n++ >= WCH.max || !prev) continue;
    if (B.prx) { B._wp2 = (B._wp2 || 0) + dt; if (B._wp2 > (PRX.style === 'FLAME' ? .05 : .1)) { B._wp2 = 0; if (PRX.style === 'FLAME') prxArc(B, c, g); else wsBlast(p, 1.6 * g * PRX.gain * .5, 42, c, { rad: 26, shockMul: 0, carry: 1.2, ky: .3 }); } } /* the boosted round's negative space (rate-limited) */
    if (K.wake === 'slice') { const d = prev.distanceTo(p), steps = Math.min(8, Math.ceil(d / .7)); for (let i = 1; i <= steps; i++) wsBlast(_wchP.lerpVectors(prev, p, i / steps), 1.6 * g, 34, c, { rad: 9, shockMul: 0, carry: .8, ky: 0 }); }
    else if (K.wake === 'buzz') { _wchP.copy(p).add(_wchQ.set((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5)); wsBlast(_wchP, 1.1 * g, 30, c, { rad: 14, shockMul: .9, carry: .6, ky: .2 }); }
    else if (K.wake === 'chunk') { B._wc = (B._wc || 0) + dt; if (B._wc > .12) { B._wc = 0; wsBlast(p, 1.8 * g, 36, c, { rad: 28, shockMul: .2, carry: 1.2, ky: .25 }); } } }
  for (const [B, q] of L) if (!seen.has(B)) { L.delete(B); const K = WCH.K[B.wt], bk = B.prx && PRXL.on ? 1.5 : 1; if (B.prx) prxHitFx(q); if (K) wsBlast(q, K.ring[1] * g * bk, 40, hexRGB(B.col != null ? B.col : K.c), { rad: K.ring[0] * bk, shockMul: .6, carry: 2, ky: .3, rv: K.ring[0] * bk / 22 }); } }
const _wchP = new THREE.Vector3(), _wchQ = new THREE.Vector3();
// ---- GRENADE COOK in the slingshot (his: 'the fuse used to start the moment you PULL IT BACK'): 09c cookHeld refuses a sling pull (the 12d prop held it in a
// pouch, it could not go off in her hand). The FOOTBALL throw holds the ball in her hand, so its pull cooks like every other hold: the fuse starts at the pull,
// the hand band + the speeding tick show it, the rest carries into the throw (05 updateThrow -> cookApply), held to the end = 09c cookOver. Perf: GRENADE COOK.
const SCOOK = { on: LS('santa.scook', '1', v => v === '0' || v === '1') === '1' };
setTimeout(() => { if (typeof cookHeld === 'function') cookHeld = (ch => function () { try { if (THS.on && typeof gb !== 'undefined' && gb && gb.sling && gb.stick && !gb.air) { if (SCOOK.on) return true; COOK.armed = false; COOK.t = 0; return false; /* OFF: the fuse starts at the release, full (the press's first frame, before the pull reads as a sling, had armed a silent cook) */ } } catch (e) {} return ch.apply(this, arguments); })(cookHeld); }, 0);
// ---- WARP IDLE SKIP (perf pass: REVEAL cost 12.5 ms a frame on his phone -- the sheets stepped + rebuilt + re-uploaded while nothing he can see moved).
// Same look, less work (perf WARP IDLE SKIP; OFF = the old path):
//  * REVEAL only draws lines where something stamped a reveal: her RUNNING WAKE (an in-plane push, never a reveal) is invisible there but kept the ground
//    sheet awake + rebuilding all the time she moved -> in REVEAL her speed is not fed to the sheet;
//  * a SETTLED sheet / field (at rest, no shocks, no tint, no reveal) skips its scroll as she crosses a cell: at rest the grid is the same after the shift,
//    so no wake-up, no step, no full rebuild, no upload;
//  * PHONES (coarse pointer; or santa.w30 = 1): the sheets' rebuild + upload and the field's step run at 30 Hz (every other frame; the springs still step
//    at 60, the field steps with the two frames' dt).
const WIDLE = { on: LS('santa.widle', '1', v => v === '0' || v === '1') === '1', hz30: matchMedia('(pointer: coarse)').matches || LS('santa.w30', '0', v => v === '0' || v === '1') === '1', fr: 0, skipS: 0, skipF: 0, skipR: 0 };
setTimeout(() => { if (typeof WSheet !== 'function' || WSheet.prototype._idleW) return; WSheet.prototype._idleW = true;
  const st = WSheet.prototype.step, sc = WSheet.prototype.scroll, rb = WSheet.prototype._rebuild;
  WSheet.prototype.step = function (pl, spd) { if (WIDLE.on && WARP.mode === 'REVEAL' && !this._cubeWall) spd = 0; return st.call(this, pl, spd); };
  WSheet.prototype.scroll = function () { if (WIDLE.on && this._atRest && !this.shocks.length && !this._tintOn && !this._revOn && this.beat <= .003) { WIDLE.skipS++; return; } return sc.apply(this, arguments); };
  WSheet.prototype._rebuild = function (partial) { if (WIDLE.on && WIDLE.hz30 && partial && !this._full && (WIDLE.fr & 1)) { WIDLE.skipR++; return; } return rb.apply(this, arguments); };
  const fs = WarpField.prototype.scroll, fst = WarpField.prototype.step;
  WarpField.prototype.scroll = function () { if (WIDLE.on && !this.awake && !this.shocks.length) { WIDLE.skipF++; return; } return fs.apply(this, arguments); };
  WarpField.prototype.step = function (dt) { if (WIDLE.on && WIDLE.hz30) { this._acc = (this._acc || 0) + dt; if (WIDLE.fr & 1) return false; dt = Math.min(1 / 20, this._acc); this._acc = 0; } return fst.call(this, dt); };
}, 1);
// ---- WARP PROFILE (debug, JAX.bbx.WPROF): ms + upload bytes per frame of the warp's parts (the field step, the sheet steps, the rebuilds), averaged
const WPROF = { wake: {}, f: { fld: 0, stp: 0, reb: 0, up: 0, nS: 0, nR: 0 }, avg: { fld: 0, stp: 0, reb: 0, up: 0, nS: 0, nR: 0 }, frames: 0 };
setTimeout(() => { const T = (proto, name, key, up) => { if (!proto || !proto[name] || proto[name]._wp) return; const o = proto[name]; proto[name] = function () { const t = performance.now(), r = o.apply(this, arguments); WPROF.f[key] += performance.now() - t; if (key === 'stp' && r) WPROF.f.nS++; if (up) { const b = up(this, r); if (b) WPROF.f.nR++; WPROF.f.up += b; } return r; }; proto[name]._wp = 1; };
  for (const m of ['push', 'shock', 'seg', 'paint', 'swirl', 'scroll']) { const pr = WarpField.prototype, o = pr[m]; if (o && !o._wk) { pr[m] = function () { WPROF.wake[m] = (WPROF.wake[m] || 0) + 1; return o.apply(this, arguments); }; pr[m]._wk = 1; } }
  try { T(WarpField.prototype, 'step', 'fld', (F, r) => r ? F.px.byteLength : 0); T(WSheet.prototype, 'step', 'stp'); T(WSheet.prototype, '_rebuild', 'reb', S => S._dirty ? 0 : S.posAttr.array.byteLength + S.colAttr.array.byteLength + (S.fill ? S.fillPos.array.byteLength + S.fillA.array.byteLength + (S.revPx && S._rv ? S.revPx.byteLength : 0) : 0)); } catch (e) {} }, 5);   /* after the WARP CAP wrap: its clamp counts in 'stp' */
function wprofTick() { const a = WPROF.avg, f = WPROF.f; for (const k in f) { a[k] += (f[k] - a[k]) * .05; f[k] = 0; } WPROF.frames++; }
// ---- AIR THROW AIM: ANGLE (his: 'throwing in the air -- jetpack or jet feet -- the arc goes angled DOWN when I'm high up, even though I'm trying to throw it
// up and straight'): every airborne throw aimed a lob at a GROUND point (05 throwVel(hand, target)), so the higher she was, the steeper it launched down.
// ANGLE (default): in the air, the drag picks a LAUNCH PITCH relative to the horizon, independent of altitude -- the target's horizontal distance d (what the
// drag already sets: GREN mid = neutral) maps to: d = mid -> straight OUT (0 deg), d = max -> up AIRANG.up, d -> 0 -> straight down; the speed = the ground
// throw's to mid (the same arm). The preview (05 drawGuide) runs that launch for its real flight time and the landing marker sits where it actually lands
// (stepped: gravity, blocks, the ground). The release throws the same launch. On the ground nothing changes. Perf: AIR THROW AIM ANGLE / GROUND POINT.
const AIRANG = { on: LS('santa.airang', 'ANGLE', v => v === 'ANGLE' || v === 'GROUND') === 'ANGLE', up: 35, land: new THREE.Vector3(), T: 0, f: -1, live: 0, pitch: 0 };
function airAngOK(from) { const P = player; return AIRANG.on && !P.grounded && GF.kind === 'flat' && !selecting && from.distanceTo(P.pos) < 3.5; }
function airAngVel(from, to, out) { const P = player, dx = to.x - P.pos.x, dz = to.z - P.pos.z, d = Math.hypot(dx, dz), /* from HER (not the moving hand): the preview + the release read the same angle */ mid = (GREN.min + GREN.max) / 2, u = d / mid;
  const pitch = u >= 1 ? Math.min(1, (u - 1) / (GREN.max / mid - 1)) * AIRANG.up * Math.PI / 180 : -(1 - u) * Math.PI / 2;
  const T0 = (.45 + mid * .055) * (typeof slLoft === 'function' ? slLoft() : 1), S = Math.hypot(mid / T0, .5 * NADE_G * T0), hx = d > 1e-3 ? dx / d : Math.sin(camYaw), hz = d > 1e-3 ? dz / d : Math.cos(camYaw);
  out.set(hx * Math.cos(pitch) * S, Math.sin(pitch) * S, hz * Math.cos(pitch) * S); AIRANG.pitch = pitch * 180 / Math.PI; AIRANG.S = S;
  // its real flight: to the first solid / the ground
  const p = _aaP.copy(from), v = _aaV.copy(out); let t = 0; for (; t < 6; t += .02) { v.y -= NADE_G * .02; p.addScaledVector(v, .02); if ((typeof solidAt === 'function' && solidAt(p)) || p.y <= groundUnder(p.x, p.z, p.y + .5)) break; }
  AIRANG.land.set(p.x, Math.max(p.y, groundUnder(p.x, p.z, p.y + .5)), p.z); AIRANG.T = Math.max(.1, t); AIRANG.f = WPROF.frames; return out; }
const _aaP = new THREE.Vector3(), _aaV = new THREE.Vector3();
setTimeout(() => {
  if (typeof throwVel === 'function') throwVel = (tv => function (from, to, out) { let r; try { if (airAngOK(from)) r = airAngVel(from, to, out); } catch (e) {} if (!r) r = tv.apply(this, arguments); try { if (!player.grounded) AIRANG.lastPitch = +(Math.atan2(r.y, Math.hypot(r.x, r.z)) * 180 / Math.PI).toFixed(1); } catch (e) {} return r; })(throwVel);
  if (typeof drawGuide === 'function') drawGuide = (dg => function (from, vel, T, dt) { if (AIRANG.f === WPROF.frames && airAngOK(from)) { T = AIRANG.T; AIRANG.live = WPROF.frames; } return dg.call(this, from, vel, T, dt); })(drawGuide);
}, 0);
function airAngTick() { if (AIRANG.live === WPROF.frames && typeof mark !== 'undefined' && mark.visible) mark.position.set(AIRANG.land.x, AIRANG.land.y + .1, AIRANG.land.z); }
// ---- WARP SAFETY (his 1389 frames: heavy MG + a perfect-reload boost into explosions -> the sheet became metres-tall spikes, then the WebGL context was lost).
// Measured headless in his case (1388): REVEAL max node height 8.6 m / in-plane 13.6 m; forced SHEET 2.8 m / 10.5 m -- the springs never caught up with
// every round + blast kicking every frame. Three guards, all ON by default (perf WARP CAP):
//  * every sheet node is clamped after each spring step (03b WSheet.step): height <= WCAP.y m, in-plane <= WCAP.xz m, velocities capped (so it can't wind up);
//  * a KICK BUDGET: past WCAP.kicks wsBlast calls in one frame, each further kick is scaled down (k / n) and past 3x the budget dropped;
//  * the boost no longer multiplies WARP.gain (it compounded with every blast): only its own per-round kicks are stronger, and those are rate-limited.
const WCAP = { on: LS('santa.wcap', '1', v => v === '0' || v === '1') === '1', y: .3, xz: .4, v: .06, kicks: 10, n: 0, drop: 0, peak: 0 };
setTimeout(() => {
  if (typeof WSheet === 'function' && !WSheet.prototype._capW) { const st = WSheet.prototype.step; WSheet.prototype._capW = true;
    WSheet.prototype.step = function () { const r = st.apply(this, arguments); if (!WCAP.on || !r) return r; /* (perf) only a sheet that stepped: an at-rest one was clamped already */ const m = 16 * this.uk, Y = WCAP.y * m, X = WCAP.xz * m, V = WCAP.v * m;
      for (let i = 0; i < this.n; i++) { let dy = this.y[i] - this.ry[i]; if (dy > Y) { this.y[i] = this.ry[i] + Y; if (this.vy[i] > 0) this.vy[i] = 0; } else if (dy < -Y) { this.y[i] = this.ry[i] - Y; if (this.vy[i] < 0) this.vy[i] = 0; }
        const du = this.u[i] - this.ru[i], dv = this.v[i] - this.rv[i], d = Math.hypot(du, dv); if (d > X) { const k = X / d; this.u[i] = this.ru[i] + du * k; this.v[i] = this.rv[i] + dv * k; this.vu[i] *= .5; this.vv[i] *= .5; }
        if (this.vy[i] > V) this.vy[i] = V; else if (this.vy[i] < -V) this.vy[i] = -V; if (this.vu[i] > V) this.vu[i] = V; else if (this.vu[i] < -V) this.vu[i] = -V; if (this.vv[i] > V) this.vv[i] = V; else if (this.vv[i] < -V) this.vv[i] = -V; }
      return r; }; }
  if (typeof wsBlast === 'function') wsBlast = (wb => function (p, power) { if (WCAP.on) { const n = ++WCAP.n; if (n > WCAP.kicks * 3) { WCAP.drop++; return; } if (n > WCAP.kicks) { const a = [...arguments]; a[1] = power * WCAP.kicks / n; return wb.apply(this, a); } } return wb.apply(this, arguments); })(wsBlast);
}, 0);
function wcapTick() { WCAP.peak = Math.max(WCAP.peak * .98, WCAP.n); WCAP.n = 0; }
// ---- PERF PANEL SEARCH (his: '~1000 switches across the sub-menus, I can't find anything -- e.g. HELPER ROBOT (DEV) in PLAYER & MOVES'): a text field pinned at the
// top of the panel. Typing filters live across EVERY section and sub-menu (case-insensitive; the label, its current value text and its section name): the
// matching controls stay the real ones, in place (a tap works exactly as before), every other row + the section heads are hidden, sub-menus holding a match
// are opened for the search only, and each match carries its section as a small grey breadcrumb. Empty = the normal panel; the x clears; the query is kept
// for the session. 16 px text (no zoom-on-focus on the phone); while the keyboard is up the panel is sized to the visual viewport so it scrolls above it.
// The index (each section's control rows) is built when the panel opens; no CSS filter.
const PSRCH = { el: null, inp: null, idx: null, open: false, q: (() => { try { return sessionStorage.getItem('santa.psq') || ''; } catch (e) { return ''; } })() };
const PS_CTL = 'button, select, input, textarea, [data-p]';
function psrchIndex() { const out = []; for (const n of PSEC.names) { const b = PSEC.el[n]; if (!b) continue; for (const e of b.querySelectorAll('*')) { if (e.matches(PS_CTL) || e.querySelector(PS_CTL)) out.push({ e, sec: n }); } } PSRCH.idx = out; return out; }
function psrchClear() { const box = PSEC.box; for (const e of box.querySelectorAll('.psm, .psa')) { e.classList.remove('psm', 'psa'); delete e.dataset.pscrumb; } box.classList.remove('pss'); }
function psrchRun() { const box = PSEC.box; if (!box || !PSRCH.inp) return; const q = PSRCH.inp.value.trim().toLowerCase(); PSRCH.q = PSRCH.inp.value; try { sessionStorage.setItem('santa.psq', PSRCH.q); } catch (e) {}
  PSRCH.x.style.visibility = q ? 'visible' : 'hidden'; psrchClear(); if (!q) { PSRCH.n.textContent = ''; return; }
  const idx = PSRCH.idx || psrchIndex(), hit = new Set();
  for (const it of idx) { if (!it.e.isConnected) continue; const t = ((it.e.textContent || '') + ' ' + (it.e.value || '') + ' ' + it.sec).toLowerCase(); if (t.includes(q)) hit.add(it); }
  const els = new Map([...hit].map(it => [it.e, it])); /* the deepest matching control rows only: drop any match that holds another match */
  for (const it of hit) { let p = it.e.parentElement; while (p && p !== box) { if (els.has(p)) els.delete(p); p = p.parentElement; } }
  let n = 0; for (const [e, it] of els) { e.classList.add('psm'); e.dataset.pscrumb = it.sec; n++; let p = e.parentElement; while (p && p !== box) { p.classList.add('psa'); p = p.parentElement; } }
  box.classList.add('pss'); PSRCH.n.textContent = n ? n + (n === 1 ? ' match' : ' matches') : 'no matches'; }
function psrchKb() { const box = PSEC.box, vv = window.visualViewport; if (!box || !vv) return; if (document.activeElement === PSRCH.inp) { const top = box.getBoundingClientRect().top; box.style.maxHeight = Math.max(160, Math.round(vv.height + vv.offsetTop - top - 8)) + 'px'; } else box.style.maxHeight = ''; }
function psrchInit() { if (PSRCH.el || typeof PSEC === 'undefined' || !PSEC.box) return !!PSRCH.el; const box = PSEC.box;
  const st = document.createElement('style'); st.textContent = '#psrch { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 6px; margin: -2px -2px 6px; padding: 6px 4px; background: rgba(6,10,20,.96); border-bottom: 1px solid rgba(120,240,255,.25); }'
    + ' #psrch input { flex: 1; min-width: 0; font: 16px/1.2 system-ui, sans-serif; color: #e8fbff; background: rgba(255,255,255,.08); border: 1px solid rgba(120,240,255,.4); border-radius: 8px; padding: 7px 9px; outline: none; -webkit-appearance: none; appearance: none; }'
    + ' #psrch input::placeholder { color: rgba(200,230,240,.45); } #psrch .psx { font: 700 16px/1 system-ui; width: 34px; height: 34px; border-radius: 17px; border: 1px solid rgba(255,255,255,.3); background: rgba(255,255,255,.08); color: #fff; padding: 0; }'
    + ' #psrch .psn { font: 11px system-ui; color: #8fb6c0; white-space: nowrap; }'
    + ' #perf.pss > .psh, #perf.pss #perfnums, #perf.pss #psecs > .psh { display: none !important; } #perf.pss #psecs .psb { display: block !important; }'
    + ' #perf.pss #psecs .psb *:not(.psm):not(.psa):not(.psm *) { display: none !important; } #perf.pss #psecs .psa { display: block !important; }'
    + ' #perf.pss .psm { margin-top: 4px; } #perf.pss .psm::before { content: attr(data-pscrumb); display: block; font: 600 10px/1.3 system-ui, sans-serif; letter-spacing: .06em; color: #8a93a0; text-align: left; margin-bottom: 2px; }';
  document.head.appendChild(st);
  const w = document.createElement('div'); w.id = 'psrch'; const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = 'Search switches...'; inp.setAttribute('autocomplete', 'off'); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('autocapitalize', 'off'); inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'search');
  const n = document.createElement('span'); n.className = 'psn'; const x = document.createElement('button'); x.className = 'psx'; x.textContent = '✕'; x.setAttribute('aria-label', 'clear search');
  x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); inp.value = ''; psrchRun(); });
  for (const ev of ['keydown', 'keyup', 'keypress']) inp.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') inp.blur(); if (ev === 'keydown' && e.key === 'Escape') { inp.value = ''; psrchRun(); } });   /* typing never drives her (the game's keys) */
  for (const ev of ['pointerdown', 'touchstart', 'touchend', 'mousedown']) inp.addEventListener(ev, e => e.stopPropagation());
  inp.addEventListener('input', psrchRun); inp.addEventListener('focus', () => setTimeout(psrchKb, 50)); inp.addEventListener('blur', () => setTimeout(psrchKb, 50));
  if (window.visualViewport) { visualViewport.addEventListener('resize', psrchKb); visualViewport.addEventListener('scroll', psrchKb); }
  w.append(inp, n, x); box.insertBefore(w, box.firstChild); PSRCH.el = w; PSRCH.inp = inp; PSRCH.n = n; PSRCH.x = x; inp.value = PSRCH.q; x.style.visibility = PSRCH.q ? 'visible' : 'hidden'; return true; }
setInterval(() => { if (!psrchInit()) return; const on = PSEC.box.classList.contains('on'); if (on && !PSRCH.open) { PSRCH.idx = null; psrchIndex(); if (PSRCH.inp.value.trim()) psrchRun(); } PSRCH.open = on; }, 300);
// ---------------------------------------------------------------- THE LOOT LCR (his models/powerups/crate.glb -> tools/crate_prep.py -> crate_1k.glb: the 2K texture at 1K).
// His design: guns + power-ups no longer lie around loose -- they sit INSIDE crates. OPEN: walk up, HOLD (the equip hold: the right thumb down + still / G /
// gamepad X, LCR.holdT) -> she KICKS it (a leg flick on her bones), it SHAKES, the LID (a child of the body, its pivot on the hinge) swings open, and the
// item RISES out of it as a HOLOGRAM of itself (one shared scanline material, cyan -> magenta, flicker, the drop's own slow spin; pre-warmed at boot) and
// hovers over the open crate; the normal pickup takes it (a gun: the equip hold / slide; a power-up: walk into it). BREAK: a crate is a PROP (09
// smashProp): shots / melee / blasts BLOW IT APART -- the lid + body fly off as pieces (double-sided: the model's planes have no thickness) with debris, and
// the hologram item is there. Placed where the loose ones were: the start guns (05g LOAD.start), the gun beacons (05k gbSpawn), + a few power-up crates
// round the start; seated on the ground under them (groundUnder). Perf: CRATES ON / OFF. Debug: JAX.bbx.crate*.
const LCR = { on: LS('santa.crates', '1', v => v === '0' || v === '1') === '1', k: 1.25, holdT: .35, reach: 1.9, list: [], tpl: null, loading: false, holo: null, hold: 0, kick: null, nPow: 4 };
function lcrLoad() { if (LCR.tpl || LCR.loading || typeof gltfLoader === 'undefined') return; LCR.loading = true;
  gltfLoader.load('models/powerups/crate_1k.glb', g => { const root = g.scene; let lid = null, body = null; root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; } if (o.name === 'top') lid = o; if (o.name === 'bottom') body = o; });
    LCR.tpl = root; LCR.lidName = lid ? lid.name : null; const w = root.clone(); w.position.set(0, -60, 0); scene.add(w); /* warmAll compiles it */ LCR.warm = w; }, undefined, e => { console.warn('crate', e); LCR.loading = false; }); }
function lcrHolo() { if (LCR.holo) return LCR.holo; LCR.holo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: PRX.t },
    vertexShader: 'varying vec3 vW; varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vW; varying vec3 vN; varying vec3 vV;
      void main(){ float fr = pow(1. - abs(dot(normalize(vN), vV)), 2.); float sl = .55 + .45 * smoothstep(.35, .5, abs(fract(vW.y * 22. - uT * 1.6) - .5)); float fl = .85 + .15 * sin(uT * 37. + vW.y * 3.) * sin(uT * 13.);
        vec3 c = mix(vec3(.2, .95, 1.), vec3(1., .25, .85), clamp(fract(vW.y * .7 + uT * .15) * 1.2, 0., 1.)); gl_FragColor = vec4(c * (.75 + fr * 1.1), min(1., (.55 + fr * .7) * sl * fl)); }` });
  const w = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), LCR.holo); w.position.set(0, -60, 0); scene.add(w); /* pre-warmed: warmAll compiles it at boot */ return LCR.holo; }
function lcrAt(x, z, item, yHint = 20) { if (!LCR.tpl) return null; const y = groundUnder(x, z, yHint), g = LCR.tpl.clone(true); g.scale.setScalar(LCR.k); g.position.set(x, y, z); g.rotation.y = rand(0, 6.283);
  const mats = []; g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } }); scene.add(g); let lid = null; g.traverse(o => { if (o.name === 'top') lid = o; });
  const hw = .5 * LCR.k, st = { min: new THREE.Vector3(x - hw, y, z - hw), max: new THREE.Vector3(x + hw, y + .27 * LCR.k, z + hw), m: null, surf: 'wood' }; STATIC.push(st);
  const C = { g, lid, mats, item, st, x, y, z, state: 'closed', t: 0, D: null, hp: 2, id: 'crate', alive: true, c: new THREE.Vector3(x, y + .2, z), home: g.position.clone(), lcrate: true }; C.g0 = g; PROPS.push(C); LCR.list.push(C); return C; }
function lcrRemove(C) { scene.remove(C.g); const i = PROPS.indexOf(C); if (i >= 0) PROPS.splice(i, 1); const j = STATIC.indexOf(C.st); if (j >= 0) STATIC.splice(j, 1); const k = LCR.list.indexOf(C); if (k >= 0) LCR.list.splice(k, 1); for (const p of C.pieces || []) scene.remove(p.m); }
function lcrItem(C) { if (C.D) return; const it = C.item || {}; let D = null; const p = new THREE.Vector3(C.x, C.y + .1, C.z);
  try { if (it.weapon) D = worldGun(it.weapon, p); else if (it.power) D = lootDrop('power', p, it.power); } catch (e) { console.warn('crate item', e); }
  if (!D) return; C.D = D; D.v.set(0, 0, 0); D.rest = true; D.hold = true; D.floor = C.y + .05; D.spin = 1.1; D.crate = C; C.rise = 0; const H = lcrHolo();
  D.m.traverse(o => { if (o.isMesh && o.material && !o.userData.holoMat0) { o.userData.holoMat0 = o.material; o.material = H; } }); D.m.scale.multiplyScalar(1.5); D.holoK = 1.5; C.holoOn = true; }
function lcrHoloOff(D) { if (!D || !D.m) return; D.m.traverse(o => { if (o.userData.holoMat0) { o.material = o.userData.holoMat0; delete o.userData.holoMat0; } }); if (D.holoK) { D.m.scale.multiplyScalar(1 / D.holoK); D.holoK = 0; } }
function lcrOpen(C) { if (!C || C.state !== 'closed') return; C.state = 'kick'; C.t = 0; C.alive = false; /* opened: no longer a breakable */ const P = player; P.yaw = Math.atan2(C.x - P.pos.x, C.z - P.pos.z); LCR.kick = { t: 0, C }; sfxSet('ui', .35, .7, .8); }
function lcrBreak(C, push) { if (!C || C.state === 'broken') return; C.state = 'broken'; C.alive = false; C.t = 0; const j = STATIC.indexOf(C.st); if (j >= 0) STATIC.splice(j, 1);
  C.g.visible = false; C.pieces = []; const pv = push ? push.clone().setY(0) : new THREE.Vector3();
  /* the pieces: the lid + the body, each a double-sided copy flying off with a tumble (the planes have no thickness: DoubleSide keeps them solid from behind) */
  for (const src of [C.lid, C.g]) { if (!src) continue; const m = src === C.g ? LCR.tpl.children.find(o => o.name === 'bottom') : src; if (!m) continue; const piece = (src === C.g ? m : src).clone(false); piece.children.length = 0; if (!piece.isMesh) continue;
    piece.material = C.mats[0]; const wp = new THREE.Vector3(), wq = new THREE.Quaternion(); (src === C.g ? C.g : src).getWorldPosition(wp); (src === C.g ? C.g : src).getWorldQuaternion(wq); piece.position.copy(wp); piece.quaternion.copy(wq); piece.scale.setScalar(LCR.k); scene.add(piece);
    C.pieces.push({ m: piece, v: new THREE.Vector3(pv.x * 1.5 + rand(-2.5, 2.5), rand(4, 7), pv.z * 1.5 + rand(-2.5, 2.5)), w: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), t: 0 }); }
  for (let q = 0; q < 18; q++) spawnDebris(C.x + rand(-.5, .5), C.y + rand(.05, .35), C.z + rand(-.5, .5), pv.x * 2 + rand(-4, 4), rand(3, 8), pv.z * 2 + rand(-4, 4), pickOf(Math.random, [0x3a3f4a, 0x23272f, 0xd0a040, 0x6a7080]), rand(.06, .16), rand(2, 3.5), 12);
  for (let q = 0; q < 4; q++) puff(C.c.clone(), new THREE.Vector3(rand(-2, 2), rand(.5, 2.5), rand(-2, 2)), rand(.5, .8), .2, .8, facH(0xd8c4a0), facH(0x8a7a5a), false, .5, 2);
  sfxSet('imp_wood', .8, .7, .85); sfxSet('clang', .4, .8, .9); shake = Math.max(shake, .1); lcrItem(C); }
setTimeout(() => {
  if (typeof smashProp === 'function') smashProp = (sp => function (R, push, fall) { if (R && R.lcrate) { if (R.state === 'closed') lcrBreak(R, push); return; } return sp.apply(this, arguments); })(smashProp);
  if (typeof loadTick === 'function') loadTick = (lt => function () { try { if (LCR.on && !LOAD.placed && !selecting && model && LCR.tpl) { LOAD.placed = true; const cx = 0, cz = -37 + (typeof SLICE !== 'undefined' ? SLICE.dz : 0);
        for (const [g, x, z] of LOAD.start) lcrAt(cx + (x - cx) * 1.7, cz + (z - cz) * 1.7, { weapon: g });
        const pw = Object.keys(PWD).filter(q => !PWD[q].drone); for (let i = 0; i < LCR.nPow; i++) { const a = i / LCR.nPow * 6.283 + .4, r = 7.5; lcrAt(cx + Math.sin(a) * r, cz + Math.cos(a) * r, { power: pickOf(Math.random, pw) }); } } } catch (e) { console.warn('crates', e); } return lt.apply(this, arguments); })(loadTick);
  if (typeof gbSpawn === 'function') gbSpawn = (gs => function (B) { if (!LCR.on || !LCR.tpl) return gs.apply(this, arguments); try { if (B.crate) lcrRemove(B.crate); B.crate = lcrAt(B.p.x, B.p.z, { weapon: B.gun, beacon: B }, B.p.y + 2); B.D = null; B.t = 0; if (!B.crate) return gs.apply(this, arguments); } catch (e) { return gs.apply(this, arguments); } })(gbSpawn);
}, 0);
const _lcA = new THREE.Vector3(), _lcQ = new THREE.Quaternion(), _lcW = new THREE.Quaternion();
function lcrKickPose(k) { if (!model || !charId || !RECS[charId]) return; const rc = RECS[charId]; if (!rc.ckB) { rc.ckB = {}; rc.scene.traverse(o => { if (!o.isBone) return; for (const n of ['RightUpLeg', 'RightLeg']) if (!rc.ckB[n] && o.name.endsWith(n)) rc.ckB[n] = o; }); }
  const P = player, right = _lcA.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); /* her right: the hip's pitch axis */
  const rot = (b, ang) => { if (!b) return; _lcQ.setFromAxisAngle(right, ang); b.getWorldQuaternion(_lcW); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_lcQ.multiply(_lcW))); b.updateMatrixWorld(true); };
  const up = Math.sin(Math.min(1, k) * Math.PI); rot(rc.ckB.RightUpLeg, -1.25 * up); rot(rc.ckB.RightLeg, .9 * Math.max(0, 1 - k * 2.2) * up); }
// LOOT FALLS (his, Dec 12: "crates stacked on crates -- shoot the bottom one and the gun just floats"): a crate (closed / open / broken) re-checks what holds
// it a few times a second (groundUnder from just under its own top, so it never stands on itself); support gone -> it FALLS with gravity, a small bounce, and
// settles. Its hologram item hangs off C.y (lcrTick), so it falls with it and hovers again at the new height; a crate stacked on it follows on its next check.
// Loose drops already do this (05g lootTick re-check, build 518). Perf: LOOT FALLS ON / OFF. Debug: JAX.bbx.LFALL.
const LFALL = { on: LS('santa.lootfall', '1', v => v === '0' || v === '1') === '1', g: 18, bounce: .28, chk: .12, n: 0 };
function lcrSettle(C, dt) { if (!LFALL.on || C.state === 'kick' || C.state === 'opening') return;
  if (!C.fall) { if ((C.sChk = (C.sChk ?? Math.random() * LFALL.chk) - dt) > 0) return; C.sChk = LFALL.chk; if (groundUnder(C.x, C.z, C.y - .26) >= C.y - .04) return; C.fall = { vy: 0 }; LFALL.n++; }
  const F = C.fall; F.vy -= LFALL.g * Math.min(dt, .05); let y = C.y + F.vy * Math.min(dt, .05); const f = groundUnder(C.x, C.z, C.y - .26);
  if (y <= f) { y = f; if (F.vy < -3) { F.vy = -F.vy * LFALL.bounce; sfxSet('imp_wood', .25, 1.1, 1.3); } else C.fall = null; }
  const dy = y - C.y; if (!dy) return; C.y = y; C.g.position.y += dy; C.st.min.y += dy; C.st.max.y += dy; C.c.y += dy; if (C.home) C.home.y += dy; }
function lcrTick(dt) { if (!LCR.on) { for (const C of LCR.list.slice()) lcrRemove(C); return; } lcrLoad(); lcrHolo(); if (!LCR.tpl || selecting) return;
  const P = player; let near = null, nd = LCR.reach;
  for (const C of LCR.list) { C.t += dt; const d = Math.hypot(C.x - P.pos.x, C.z - P.pos.z);
    if (C.state === 'closed' && d < nd && Math.abs(P.pos.y - C.y) < 1.4) { near = C; nd = d; }
    for (const m of C.mats) { const e = C === near ? .25 + .2 * Math.sin(clock * 8) : 0; if (m.emissive && Math.abs(m.emissive.r - e) > .01) m.emissive.setRGB(e, e * .8, e * .2); }
    if (C.state === 'kick' && C.t > .16) { C.state = 'opening'; C.t = 0; sfxSet('clang', .5, .9, 1); sfxSet('imp_wood', .4, 1.1, 1.2); }
    if (C.state === 'opening') { const sh = Math.max(0, 1 - C.t / .3); C.g.position.set(C.x + Math.sin(C.t * 90) * .03 * sh, C.y + Math.abs(Math.sin(C.t * 70)) * .02 * sh, C.z + Math.cos(C.t * 83) * .03 * sh);
      const u = Math.min(1, Math.max(0, (C.t - .1) / .45)), e = 1 - Math.pow(1 - u, 3); if (C.lid) C.lid.rotation.x = -(1.95 + .18 * Math.sin(u * Math.PI)) * e;
      if (C.t > .25 && !C.D) { lcrItem(C); sfxSet('powerup', .25, 1.3, 1.4); } if (C.t > .8) { C.state = 'open'; C.g.position.set(C.x, C.y, C.z); } }
    if (C.state === 'broken' && C.pieces) for (const p of C.pieces) { p.t += dt; p.v.y -= 18 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt;
      const f = groundUnder(p.m.position.x, p.m.position.z, p.m.position.y + .5); if (p.m.position.y < f + .05) { p.m.position.y = f + .05; p.v.multiplyScalar(.4); p.v.y = Math.abs(p.v.y) * .3; p.w.multiplyScalar(.5); } if (p.t > 4) p.m.scale.setScalar(Math.max(.001, LCR.k * (1 - (p.t - 4) / 1))); }
    lcrSettle(C, dt); /* LOOT FALLS: its support gone -> it drops (and its item with it) */
    /* the hologram item rises out of it, then hovers over the open crate (a beacon's gun is handed back to its beacon once up) */
    if (C.D) { const D = C.D; if (!drops.includes(D)) { lcrHoloOff(D); C.D = null; C.taken = true; } else { C.rise = Math.min(1, (C.rise || 0) + dt / .7); const e = 1 - Math.pow(1 - C.rise, 3); D.rest = true; D.hold = true; D.floor = C.y + .05 + e * .95; D.m.position.x = C.x; D.m.position.z = C.z; if (D.pull) lcrHoloOff(D);
        if (C.rise >= 1 && C.item && C.item.beacon && !C.item.beacon.D) { C.item.beacon.D = D; } } }
    if ((C.taken || C.state === 'broken') && C.t > 20 && !C.D) { /* emptied: it fades away after a while */ lcrRemove(C); break; } }
  /* the open hold */ const R = pads.R, thumb = R.id !== null && !R.pend && R.trav < .35, held = !!near && !LCR.kick && (thumb || (typeof keys !== 'undefined' && keys.KeyG) || (typeof LOAD !== 'undefined' && LOAD.padHold));
  LCR.hold = held ? LCR.hold + dt : 0; LCR.near = near; if (LCR.hold >= LCR.holdT && near) { LCR.hold = 0; lcrOpen(near); }
  if (LCR.kick) { const K = LCR.kick; K.t += dt; lcrKickPose(K.t / .38); if (K.t > .38) LCR.kick = null; } }
// ---- PICKUP LOOK (his: 'the hologram of the gun I like, but this hologram BOX around them that's always been there, I don't love it -- just the gun
// floating, maybe a little beam up from the ground, more like a cone, or just some particles'). The gun beacons' holo plinth (05k: base ring + laser lines +
// wireframe CAGE + scan plane, instanced) is hidden; in its place, per live beacon: a soft light CONE (narrow at the floor, opening up to hip height,
// fading out at its top, a slow scanline climbing it, brighter at its rim -- tinted by the gun's TIER colour, 05k GB.tierCol) + a few small rising
// streaks inside it. No ground disc. Cheap: two InstancedMeshes, one material each, all the motion in the shaders (pre-warmed). The long sky column
// (05k 'sky', the far-off marker of the rare guns) is kept. Perf: PICKUP LOOK CONE / PARTICLES ONLY / OLD BOX.
const PKL = { mode: (() => { try { const v = localStorage.getItem('santa.pkl'); return ['CONE', 'PARTICLES', 'OLD'].includes(v) ? v : 'CONE'; } catch (e) { return 'CONE'; } })(), N: 96, P: 8, cone: null, dots: null, uT: { value: 0 } };
function pklBuild() { if (PKL.cone) return;
  const cg = new THREE.CylinderGeometry(.62, .06, 1.75, 22, 1, true).translate(0, .875, 0); cg.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(PKL.N * 3), 3));
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: PKL.uT },
    vertexShader: 'attribute vec3 aC; varying vec3 vC; varying float vY; varying float vR; void main(){ vC = aC; vY = uv.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal); vR = 1. - abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vC; varying float vY; varying float vR;
      void main(){ float y = vY; float fade = smoothstep(0., .08, y) * pow(1. - y, 1.7); float scan = .55 + .45 * smoothstep(.75, 1., fract(y * 6. - uT * .45)); float rim = .25 + .75 * pow(vR, 1.6);
        gl_FragColor = vec4(vC * (.9 + scan * .5), fade * scan * rim * .55); }` });
  PKL.cone = new THREE.InstancedMesh(cg, cm, PKL.N); PKL.cone.count = 1; PKL.cone.frustumCulled = false; PKL.cone.renderOrder = 3; scene.add(PKL.cone);
  const NP = PKL.N * PKL.P, dg = new THREE.PlaneGeometry(.022, .12); dg.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(NP * 4), 4)); dg.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3));
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: PKL.uT },
    vertexShader: `uniform float uT; attribute vec4 aP; attribute vec3 aC; varying vec3 vC; varying float vA; varying vec2 vUv;
      void main(){ float t = fract(uT * (.28 + fract(aP.w * 7.3) * .2) + aP.w); float a = aP.w * 6.2832 + t * 1.4; float r = .05 + t * (.18 + fract(aP.w * 3.1) * .22);
        vec3 w = aP.xyz + vec3(cos(a) * r, .05 + t * 1.45, sin(a) * r); vec4 mv = viewMatrix * vec4(w, 1.); mv.xy += position.xy * (1. - t * .4); vC = aC; vA = sin(3.14159 * t); vUv = uv; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying vec3 vC; varying float vA; varying vec2 vUv; void main(){ float e = 1. - abs(vUv.x - .5) * 2.; gl_FragColor = vec4(vC * 1.6, vA * e * .8); }' });
  PKL.dots = new THREE.InstancedMesh(dg, dm, NP); PKL.dots.count = 1; PKL.dots.frustumCulled = false; PKL.dots.renderOrder = 3; scene.add(PKL.dots); }
const _pklM = new THREE.Matrix4(), _pklV = new THREE.Vector3(), _pklQ = new THREE.Quaternion(), _pklS = new THREE.Vector3();
function pklTick(dt) { pklBuild(); PKL.uT.value += dt; if (typeof GB === 'undefined' || !GB.holo || PKL.mode === 'OLD' || GB.plinth !== 'holo') { PKL.cone.count = 0; PKL.dots.count = 0; return; }
  for (const k of ['base', 'lines', 'cage', 'plane']) if (GB.holo[k]) GB.holo[k].count = 0; /* the box / cage / laser plinth: gone */
  const cam = camera.position, camF = _pklV.set(0, 0, -1).applyQuaternion(camera.quaternion), fx = camF.x, fz = camF.z; let n = 0, m = 0; const C = PKL.cone.geometry.attributes.aC, A = PKL.dots.geometry.attributes.aP, D = PKL.dots.geometry.attributes.aC;
  for (const B of GB.list) { if (!B.D || n >= PKL.N) continue; const vx = B.p.x - cam.x, vz = B.p.z - cam.z; if (Math.hypot(vx, vz) > GB.sleep || vx * fx + vz * fz < -3) continue;
    const col = GB.tierCol[GB.tier[B.gun] || 0] || [.4, 1.6, 1.8], k = .8;
    if (PKL.mode === 'CONE') { _pklM.compose(B.p, _pklQ.identity(), _pklS.set(1, (GB.hip + .55) / 1.75, 1)); PKL.cone.setMatrixAt(n, _pklM); C.setXYZ(n, col[0] * k, col[1] * k, col[2] * k); }
    for (let i = 0; i < PKL.P; i++, m++) { A.setXYZW(m, B.p.x, B.p.y, B.p.z, ((B.spin || 0) * .013 + i / PKL.P + (B.p.x * .17 % 1)) % 1); D.setXYZ(m, col[0], col[1], col[2]); } n++; }
  PKL.cone.count = PKL.mode === 'CONE' ? n : 0; PKL.dots.count = m; if (n) { PKL.cone.instanceMatrix.needsUpdate = true; C.needsUpdate = true; } if (m) { A.needsUpdate = true; D.needsUpdate = true; } }
// ---- CANVAS FILL, v2 (his: the home-screen app launches three ways -- a bar at the BOTTOM, a bar at the TOP, or truly full screen; he wants full every time).
// The launch-time size race: 00 rszApply sized the canvas from innerWidth / innerHeight, which iOS can report before the standalone window is final (minus
// the status-bar strip or the home-indicator strip). In a HOME-SCREEN app now:
//  * the main canvas is laid out by CSS, never from an early innerHeight: position fixed, left / top 0, 100vw x 100lvh (the physical screen), !important
//    over the renderer's inline px; the HUD keeps its safe-area insets for its buttons only, never for the canvas;
//  * the renderer + camera are sized from the canvas's OWN measured box (clientWidth / clientHeight, or the lvh probe / visualViewport if larger),
//    re-measured on load, pageshow, visibilitychange -> visible, resize, orientationchange, every 250 ms for the first 3 s, then twice a second;
//    00 rszApply is routed through the same measure (no fight);
//  * the TOP case: any scroll offset is zeroed (scrollTo 0, 0) and the canvas's top is pinned to 0.
// Browser tabs keep the old behaviour. Perf DEBUG: CANVAS FILL ON / OFF + a line with the TOP and BOTTOM gaps.
const FILL = { on: true, n: 0, probe: null, t0: performance.now(), sa: (() => { try { return !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches); } catch (e) { return false; } })() };
function fillCss(on) { if (!FILL.st) { FILL.st = document.createElement('style'); FILL.st.textContent = 'canvas.maincv.fillsa { position: fixed !important; left: 0 !important; top: 0 !important; width: 100vw !important; height: 100vh !important; height: 100lvh !important; margin: 0 !important; }'; document.head.appendChild(FILL.st); }
  try { renderer.domElement.classList.add('maincv'); renderer.domElement.classList.toggle('fillsa', !!on); } catch (e) {} }
function fillCheck(force) { try { if (!FILL.probe) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'; document.body.appendChild(d); FILL.probe = d; }
  const on = FILL.on && FILL.sa; fillCss(on); const cv = renderer.domElement, lvh = Math.round(FILL.probe.getBoundingClientRect().height), vv = window.visualViewport;
  if (on && (scrollX || scrollY)) scrollTo(0, 0);
  const A = window.__APPFIT || {}, r = cv.getBoundingClientRect(), scrH = Math.max(lvh, innerHeight, vv ? Math.round(vv.height + vv.offsetTop) : 0, A.on ? A.H : 0), top = Math.round(r.top), bot = Math.round(scrH - r.bottom);
  FILL.info = 'canvas ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' at y ' + top + ' · gap top ' + top + ' / bottom ' + bot + ' px · innerH ' + innerHeight + ' · screen ' + screen.width + 'x' + screen.height + ' · vvH ' + (vv ? Math.round(vv.height) : '-') + ' · lvh ' + lvh + ' · env top ' + SAFE.t + ' / bottom ' + SAFE.b + ' · appH ' + (A.on ? A.H : 'off') + ' (fits ' + (A.n || 0) + ') · ' + (FILL.sa ? 'home-screen' : 'browser') + ' · resizes ' + FILL.n;
  if (!on) return;
  const W = A.on ? A.W : (Math.max(cv.clientWidth, Math.round(vv ? vv.width : 0)) || innerWidth), H = A.on ? A.H : Math.max(cv.clientHeight, lvh, innerHeight);
  const pr = renderer.getPixelRatio(), bw = Math.round(W * pr), bh = Math.round(H * pr);
  if (force || Math.abs(cv.width - bw) > 2 || Math.abs(cv.height - bh) > 2 || Math.abs(camera.aspect - W / H) > .002) { renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); if (typeof RSZ !== 'undefined') { RSZ.w = innerWidth; RSZ.h = innerHeight; } FILL.n++; } } catch (e) {} }
{ const kick = () => { fillCheck(); setTimeout(fillCheck, 120); setTimeout(fillCheck, 400); };
  for (const ev of ['load', 'pageshow', 'resize', 'orientationchange']) addEventListener(ev, kick); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });
  const fast = setInterval(() => { fillCheck(); if (performance.now() - FILL.t0 > 3000) clearInterval(fast); }, 250); setInterval(fillCheck, 500); }
setTimeout(() => { if (typeof rszApply === 'function') rszApply = (ra => function () { if (FILL.on && FILL.sa) { fillCheck(true); return; } return ra.apply(this, arguments); })(rszApply); }, 0);
/* every renderer.setSize caller (00 boot, the dynamic resolution 10 / 08 / 12f: setSize(innerWidth, innerHeight)) gets the app's real size while APP FILL is on
   -- they fed the short innerHeight back in and the check thrashed (114 resizes in the test) */
try { if (!renderer._fillW) { const rs = renderer.setSize.bind(renderer); renderer._fillW = true; renderer.setSize = function (w, h, u) { const A = window.__APPFIT; if (FILL.on && A && A.on) { w = A.W; h = A.H; if (typeof camera !== 'undefined' && Math.abs(camera.aspect - w / h) > .002) { camera.aspect = w / h; camera.updateProjectionMatrix(); } } return rs(w, h, u); }; } } catch (e) {}
addEventListener('resize', () => { const A = window.__APPFIT; if (FILL.on && A && A.on) { camera.aspect = A.W / A.H; camera.updateProjectionMatrix(); } }); /* after 00's own resize listener set it from innerHeight */
/* camera.setViewOffset(innerWidth, innerHeight, ...) (the title framing 10, the lens shift 10, the cine 08c) re-sets the camera's ASPECT from the full size it is
   given (three.js): fed the short innerHeight every frame, it undid the fill -- scaled to the app's real size while APP FILL is on */
try { if (!camera._fillV) { const sv = camera.setViewOffset.bind(camera); camera._fillV = true; camera.setViewOffset = function (fw, fh, x, y, w, h) { const A = window.__APPFIT; if (FILL.on && A && A.on && fw > 0 && fh > 0) { const kx = A.W / fw, ky = A.H / fh; return sv(A.W, A.H, x * kx, y * ky, w * kx, h * ky); } return sv(fw, fh, x, y, w, h); }; } } catch (e) {}
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CANVAS FILL: ' + (FILL.on ? 'ON (home-screen app: the canvas = the whole physical screen)' : 'OFF (sized from innerWidth / innerHeight)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FILL.on = !FILL.on; l(); fillCheck(true); if (!FILL.on && typeof rszApply === 'function') { try { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); } catch (er) {} } }); perfRow('DEBUG', b); const d = document.createElement('div'); d.style.cssText = 'font-size:11px;color:#2ff;padding:2px 0'; perfRow('DEBUG', d); setInterval(() => { d.textContent = FILL.info || ''; }, 1000); }, 0);
function boomboxTick(dt) { if (BBX.sb) try { bbxFoldUI(); } catch (e) {} if (!BBX.sb) { try { bbgTick(dt); } catch (e) { if (!BBX.err++) console.warn('boombox game', e); } try { vcbTick(dt); } catch (e) { if (!VCB.err) { VCB.err = 1; console.warn('vehicle cube', e); } } try { thrTick(); } catch (e) { if (!THR.err) { THR.err = 1; console.warn('throw revolver', e); } } try { thfTick(); thsTick(); vdTick(); } catch (e) {} try { pezTick(); } catch (e) { if (!PEZ.err) { PEZ.err = 1; console.warn('pez', e); } } airAngTick(); wcapTick(); wprofTick(); WIDLE.fr++; try { pklTick(dt); } catch (e) { if (!PKL.err) { PKL.err = 1; console.warn('pickup look', e); } } try { lcrTick(dt); } catch (e) { if (!LCR.err) { LCR.err = 1; console.warn('crate', e); } } try { wchTick(dt); } catch (e) { if (!WCH.err) { WCH.err = 1; console.warn('wch', e); } } try { prxTick(dt); } catch (e) { if (!PRX.err) { PRX.err = 1; console.warn('prx', e); } } try { ngripTick(); } catch (e) { if (!NGRIP.err) { NGRIP.err = 1; console.warn('grip', e); } } try { wpairTick(); } catch (e) { if (!WPAIR.err) { WPAIR.err = 1; console.warn('wpair', e); } } return; } try { bbxSandbox(); if (typeof DBG !== 'undefined') { if (BBX.view !== 'FREE') DBG.camHook = bbxCam; else if (DBG.camHook === bbxCam) DBG.camHook = null; } } catch (e) { if (!BBX.err++) console.warn('boombox', e); } }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const sw = (lbl, get, set) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ' ' + get(); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); lb(); }); perfRow('MISC', b); };
  sw('BOOMBOX TURNTABLE', () => BBX.turn ? 'ON' : 'OFF', () => { BBX.turn = !BBX.turn; });
  sw('BOOMBOX VIEW', () => BBX.view, () => { const V = ['TURN', 'FRONT', 'FREE']; BBX.view = V[(V.indexOf(BBX.view) + 1) % V.length]; if (BBX.view === 'FRONT') { BBX.turn = false; BBX.spin = 0; } });
  sw('BOOMBOX LIVE', () => BBX.live ? 'ON' : 'OFF', () => { BBX.live = !BBX.live; });
  sw('BOOMBOX DEMO BEAT', () => BBX.demo ? 'ON' : 'OFF', () => { BBX.demo = !BBX.demo; });
  sw('BOOMBOX IN GAME', () => BBG.on ? 'ON' : 'OFF', () => { BBG.on = !BBG.on; bbgSave(); if (!BBG.on && BBG.st !== 'off') bbgFold(); });
  sw('BOOMBOX MULTIPLAYER', () => BBG.mp ? 'ON' : 'OFF', () => { BBG.mp = !BBG.mp; bbgSave(); });
  { const g = document.createElement('button'), lg = () => g.textContent = 'GOD MODE: ALL VEHICLES ' + (VCB.godAll ? 'ON (with god mode: every vehicle cube charged, instant recharge, a JET button)' : 'OFF'); lg(); g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); VCB.godAll = !VCB.godAll; try { localStorage.setItem('santa.godveh', VCB.godAll ? '1' : '0'); } catch (er) {} lg(); }); perfRow('ENEMIES & BOTS', g); }
  { const row = (lab, get, set) => { const b = document.createElement('button'), l = () => b.textContent = lab + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); l(); }); perfRow('PLAYER & MOVES', b); };
    row('THROW STYLE', () => THS.on ? 'FOOTBALL (pull back = aim, her wind-up + throw)' : 'SLING PROP (the fork + band, push = the old stick)', () => { THS.on = !THS.on; try { localStorage.setItem('santa.thstyle', THS.on ? 'football' : 'sling'); } catch (er) {} });
    row('NADE FLIGHT EXACT', () => NADE_EXACT.on ? 'ON (the true parabola at any frame rate: lands on the ring)' : 'OFF (old Euler: sags short at low fps)', () => { NADE_EXACT.on = !NADE_EXACT.on; try { localStorage.setItem('santa.nadeexact', NADE_EXACT.on ? '1' : '0'); } catch (er) {} });
    row('THROW ARC FROM', () => ({ HEAD: 'HEAD (the shown arc starts .3 m in front of her head, centred; the grenade still leaves her hand, same apex + landing)', HIPS: 'HIPS (the shown arc starts at her centre; the grenade still leaves her hand, same apex + landing)', CHEST: 'CHEST (starts at her chest)', HAND: 'HAND (old: from the grenade in her hand)' })[THARC.from], () => { const V = ['HEAD', 'HIPS', 'CHEST', 'HAND']; THARC.from = V[(V.indexOf(THARC.from) + 1) % 3]; try { localStorage.setItem('santa.tharc', THARC.from); } catch (er) {} });
    row('THROW GUIDE', () => ({ START: 'START+RING (the first stretch of the arc + the landing ring)', LINE: 'LINE (a short arrow from her hand)', ARC: 'ARC (the full trajectory)' })[THS.guide], () => { const V = ['START', 'LINE', 'ARC']; THS.guide = V[(V.indexOf(THS.guide) + 1) % 3]; try { localStorage.setItem('santa.thguide2', THS.guide); } catch (er) {} });
    row('THROW AIM (in the air)', () => THS.aim === 'SLINGSHOT' ? 'SLINGSHOT (pull UP = straight down)' : 'DIRECT (drag DOWN = down)', () => { THS.aim = THS.aim === 'SLINGSHOT' ? 'DIRECT' : 'SLINGSHOT'; try { localStorage.setItem('santa.thaim', THS.aim); } catch (er) {} });
    row('AIR THROW AIM', () => AIRANG.on ? 'ANGLE (in the air the drag sets the launch angle: neutral = straight out, up = up)' : 'GROUND POINT (the old lob at a point on the ground)', () => { AIRANG.on = !AIRANG.on; try { localStorage.setItem('santa.airang', AIRANG.on ? 'ANGLE' : 'GROUND'); } catch (er) {} });
    row('JET DROP AIM', () => VDROP.on ? 'ON (hold the bomb button: aim the drop ring)' : 'OFF (tap drops only)', () => { VDROP.on = !VDROP.on; try { localStorage.setItem('santa.vdrop', VDROP.on ? '1' : '0'); } catch (er) {} });
    row('THROW LOFT (ground pull throws)', () => 'x' + THS.lift.toFixed(2) + ' (apex x' + (THS.lift * THS.lift).toFixed(2) + ' of the flat sling)', () => { const V = [1, 1.15, 1.25, 1.4, 1.6, 1.8]; THS.lift = V[(V.indexOf(THS.lift) + 1) % V.length]; try { localStorage.setItem('santa.thlift', String(THS.lift)); } catch (er) {} });
    row('AIR THROW CAM HAND-BACK', () => THS.camBack ? 'ON (the view comes back when the drop aim ends)' : 'OFF', () => { THS.camBack = !THS.camBack; try { localStorage.setItem('santa.thcam', THS.camBack ? '1' : '0'); } catch (er) {} });
    row('STICK THROW POINTER', () => THS.pointer ? 'ON (the dashed line on the bomb stick)' : 'OFF', () => { THS.pointer = !THS.pointer; try { localStorage.setItem('santa.thpointer', THS.pointer ? '1' : '0'); } catch (er) {} });
    row('GRENADE COOK (slingshot)', () => SCOOK.on ? 'ON (the fuse starts at the pull-back, the rest carries into the throw)' : 'OFF (the fuse starts at the release)', () => { SCOOK.on = !SCOOK.on; try { localStorage.setItem('santa.scook', SCOOK.on ? '1' : '0'); } catch (er) {} });
    row('PICKUP LOOK', () => ({ CONE: 'CONE (a light cone + rising streaks, no box)', PARTICLES: 'PARTICLES ONLY (no box, no cone)', OLD: 'OLD BOX (the holo cage + lasers)' })[PKL.mode], () => { const V = ['CONE', 'PARTICLES', 'OLD']; PKL.mode = V[(V.indexOf(PKL.mode) + 1) % 3]; try { localStorage.setItem('santa.pkl', PKL.mode); } catch (er) {} });
    row('LOOT FALLS', () => LFALL.on ? 'ON (a crate / its item falls + settles when what holds it breaks)' : 'OFF (stays where it was)', () => { LFALL.on = !LFALL.on; try { localStorage.setItem('santa.lootfall', LFALL.on ? '1' : '0'); } catch (er) {} });
    row('CRATES', () => LCR.on ? 'ON (guns + power-ups in loot crates: hold to kick open, or blow them apart)' : 'OFF (loose pickups)', () => { LCR.on = !LCR.on; try { localStorage.setItem('santa.crates', LCR.on ? '1' : '0'); } catch (er) {} });
    row('PERFECT RELOAD FX', () => PRX.on ? 'ON (cyan-shelled tracers + the grid warp while the boost lasts)' : 'OFF', () => { PRX.on = !PRX.on; try { localStorage.setItem('santa.prfx', PRX.on ? '1' : '0'); } catch (er) {} });
    row('WEAPON WARP CHARACTER', () => WCH.on ? 'ON (each gun its own warp colour + wake: rifle slices, uzi buzzes, minigun thumps, shotgun wide rings)' : 'OFF', () => { WCH.on = !WCH.on; try { localStorage.setItem('santa.wch', WCH.on ? '1' : '0'); } catch (er) {} });
    row('WARP IDLE SKIP', () => WIDLE.on ? 'ON (no step / rebuild / upload while settled; 30 Hz on phones)' : 'OFF (the old path)', () => { WIDLE.on = !WIDLE.on; try { localStorage.setItem('santa.widle', WIDLE.on ? '1' : '0'); } catch (er) {} });
    row('WARP CAP', () => WCAP.on ? 'ON (sheet nodes <= ' + WCAP.y + ' m tall / ' + WCAP.xz + ' m sideways, ' + WCAP.kicks + ' kicks a frame)' : 'OFF (uncapped: can spike)', () => { WCAP.on = !WCAP.on; try { localStorage.setItem('santa.wcap', WCAP.on ? '1' : '0'); } catch (er) {} });
    row('BOOST LOUD', () => PRXL.on ? 'ON (bigger rounds, magenta muzzle flash + hit bursts, a thump, the weapon button pulses)' : 'OFF (1446)', () => { PRXL.on = !PRXL.on; try { localStorage.setItem('santa.prxl', PRXL.on ? '1' : '0'); } catch (er) {} });
    row('BOOST ROUND', () => PRX.style === 'FLAME' ? 'FLAME (a shaped core + a heat streak; the grid carves a flame arc)' : 'OUTLINE (1388: the outlined dart)', () => { PRX.style = PRX.style === 'FLAME' ? 'OUTLINE' : 'FLAME'; try { localStorage.setItem('santa.prxst', PRX.style); } catch (er) {} });
    row('PRX COLOUR', () => PRX.colK + (PRX.colK === 'MAGENTA' ? ' (the PERFECT zone)' : ' (1380)'), () => { PRX.colK = PRX.colK === 'MAGENTA' ? 'CYAN' : 'MAGENTA'; try { localStorage.setItem('santa.prfxc', PRX.colK); } catch (er) {} if (PRX.mat) PRX.mat.uniforms.uC.value.setHex(PRX.col); });
    row('PRX WARP MODE (when GRID WARP is OFF)', () => PRX.mode, () => { const V = ['SHEET', 'REVEAL', 'MIX']; PRX.mode = V[(V.indexOf(PRX.mode) + 1) % 3]; try { localStorage.setItem('santa.prfxm', PRX.mode); } catch (er) {} });
    row('THROW POSE', () => THS.pose2 === 'COCKED' ? 'COCKED (pitcher load: chest ~30 deg back, elbow 90, forearm up, off arm pointing)' : THS.pose2 === 'QB' ? 'QB (1337: side-on chest, IK arms)' : 'OLD (1329 CLASSIC: the clip wind-up + the small twist)', () => { const L = ['COCKED', 'CLASSIC', 'QB']; THS.pose2 = L[(L.indexOf(THS.pose2) + 1) % 3]; try { localStorage.setItem('santa.thpose2', THS.pose2); } catch (er) {} });
    row('BALL NGRIP', () => NGRIP.on ? 'PALMED (on the palm, fingers round it)' : 'OLD (centred in the fist)', () => { NGRIP.on = !NGRIP.on; try { localStorage.setItem('santa.grip', NGRIP.on ? '1' : '0'); } catch (er) {} });
    row('GUIDE START OFFSET', () => THG.off.toFixed(1) + ' m ahead of the ball', () => { const V = [0, .3, .5, .7, 1]; THG.off = V[(V.indexOf(THG.off) + 1) % V.length]; try { localStorage.setItem('santa.thgoff', String(THG.off)); } catch (er) {} });
    row('GUIDE ARC LENGTH', () => Math.round(THG.frac * 100) + '% of the flight', () => { const V = [.2, .35, .5, .75]; THG.frac = V[(V.indexOf(THG.frac) + 1) % V.length]; try { localStorage.setItem('santa.thgfrac', String(THG.frac)); } catch (er) {} });
    row('FOOTBALL TWIST', () => THS.twist.toFixed(2) + ' rad', () => { const V = [.3, .55, .8, 1.05]; THS.twist = V[(V.indexOf(THS.twist) + 1) % V.length]; }); }
  sw('RELOAD BUTTON', () => !HCLR.low ? 'OLD (above the weapon pill)' : HCLR.near ? 'NEAR (beside the bomb, under the gun)' : 'LOW (1351: under the column, clear of the bomb ring)', () => { if (HCLR.low && HCLR.near) HCLR.near = false; else if (HCLR.low) HCLR.low = false; else { HCLR.low = true; HCLR.near = true; } try { localStorage.setItem('santa.arlow', HCLR.low ? '1' : '0'); localStorage.setItem('santa.arnear', HCLR.near ? '1' : '0'); } catch (er) {} try { arPlace(); } catch (er) {} });
  sw('HUD BUTTONS', () => WPAIR.on ? 'PAIRED (cookie-bite: the weapon + a bitten sub-weapon circle + the reload nested; tap the small one = swap)' : 'OLD (the weapon pill)', () => { WPAIR.on = !WPAIR.on; try { localStorage.setItem('santa.wpair', WPAIR.on ? 'paired' : 'old'); } catch (er) {} try { bombPlaced = ''; arPlace(); } catch (er) {} });
  sw('ARENA CAM BUTTON', () => ACAM.on ? 'ONE (the camera button toggles NORMAL / BALL CAM; no extra pill)' : 'PILL (the arena\'s own NORMAL CAM pill)', () => { ACAM.on = !ACAM.on; try { localStorage.setItem('santa.acam', ACAM.on ? '1' : '0'); } catch (er) {} acamApply(); });
  sw('RELOAD BAR', () => ARSLIM.on ? 'SLIM (half as tall, .8 opacity, same width)' : 'OLD (16 px, solid)', () => { ARSLIM.on = !ARSLIM.on; try { localStorage.setItem('santa.arslim', ARSLIM.on ? '1' : '0'); } catch (er) {} arslimApply(); });
  sw('VEHICLE BUTTON', () => VEH1.on ? 'ONE (tap = the selected vehicle unfolds beside her / folds away; hold = pick BIKE / JET)' : 'TWO (old: a BIKE button + a JET button, aimed throw)', () => { VEH1.on = !VEH1.on; try { localStorage.setItem('santa.veh1', VEH1.on ? '1' : '0'); } catch (er) {} veh1UI(); });
  sw('RELOAD BTN', () => RLB.on ? 'LOW (a full-size ring button in the gun\'s column, under the grenade; the ring fills as it reloads)' : 'OLD (the small capsule by the gun)', () => { RLB.on = !RLB.on; try { localStorage.setItem('santa.rlbtn', RLB.on ? 'LOW' : 'OLD'); } catch (er) {} try { const E = arEls(); E.btn.dataset.mag = ''; E.btn.style.left = E.btn.style.top = ''; if (!RLB.on) { E.btn.style.background = 'rgba(10,14,30,.4)'; E.btn.style.border = '1px solid rgba(255,255,255,.45)'; } arPlace(); } catch (er) {} });
  sw('INTERACT SPOT', () => ISPOT.on ? 'FIXED (every hold prompt -- talk, pick up, ride / fly -- at one thumb-rest spot, clear of the HUD buttons)' : 'FOLLOW THUMB (old: where the right thumb last touched)', () => { ISPOT.on = !ISPOT.on; ISPOT.t = 0; try { localStorage.setItem('santa.ispot', ISPOT.on ? 'FIXED' : 'FOLLOW'); } catch (er) {} });
  sw('BOTTOM BAR EDGE', () => HUDL.flush ? 'FLUSH (the tabs touch the screen\'s bottom edge)' : 'SAFE (1548: above the home-indicator strip)', () => { HUDL.flush = !HUDL.flush; try { localStorage.setItem('santa.dockflush', HUDL.flush ? '1' : '0'); } catch (er) {} });
  sw('BOTTOM DOCK', () => HUDL.dock ? 'ON (the core row as flat-bottomed tabs ON the bottom edge)' : 'OFF (round buttons, raised)', () => { HUDL.dock = !HUDL.dock; try { localStorage.setItem('santa.dock', HUDL.dock ? '1' : '0'); } catch (er) {} });
  sw('HUD LAYOUT', () => HUDL.core ? 'CORE BAR (robot / goggles / jet / bike along the bottom; the left side = power-ups)' : 'OLD (1421: one left column)', () => { HUDL.core = !HUDL.core; try { localStorage.setItem('santa.hudl', HUDL.core ? 'CORE' : 'OLD'); } catch (er) {} for (const id of HUDL.ids) { const e = document.getElementById(id); if (e) e.dataset.pz = ''; } if (!HUDL.core && FPSC && FPSC.el) FPSC.el.classList.remove('coremini'); if (!HUDL.core && typeof TRES !== 'undefined' && TRES.el) TRES.el.classList.remove('trshide'); });
  sw('LEFT COLUMN', () => PEZ.one ? 'ONE (every left button in one aligned column, the rail above the vehicles)' : 'TWO (1403: the vehicles beside the rail)', () => { PEZ.one = !PEZ.one; try { localStorage.setItem('santa.lone', PEZ.one ? '1' : '0'); } catch (er) {} for (const id of ['vcbbtn', 'vcbjet', 'bbxbtn', 'gog']) { const e = document.getElementById(id); if (e) e.dataset.pz = ''; } });
  sw('WEAPON FOLD BUTTON', () => FOLDB.on ? 'ON (the little - over the weapon buttons)' : 'OFF (removed)', () => { FOLDB.on = !FOLDB.on; try { localStorage.setItem('santa.foldbtn', FOLDB.on ? '1' : '0'); } catch (er) {} foldbApply(); });
  sw('GOGGLES SPOT', () => PEZ.gogLow ? 'LOW (the lowest left slot, thumb reach; the vehicles beside the rail)' : 'TOP (1353: above the stack)', () => { PEZ.gogLow = !PEZ.gogLow; try { localStorage.setItem('santa.goglow', PEZ.gogLow ? '1' : '0'); } catch (er) {} });
  sw('LEFT BUTTONS', () => PEZ.match ? 'MATCH (round, like the right column; MUSIC by the camera)' : 'PILLS (1316)', () => { PEZ.match = !PEZ.match; try { localStorage.setItem('santa.lmatch', PEZ.match ? '1' : '0'); } catch (er) {} for (const id of ['vcbbtn', 'vcbjet', 'bbxbtn', 'gog']) { const e = document.getElementById(id); if (e) e.dataset.pz = ''; } const g = document.getElementById('gog'); if (g && !PEZ.match) { g.style.top = ''; g.style.left = ''; g.style.bottom = ''; } });
  sw('LEFT STACK', () => ({ SMART: 'SMART (one column round the rail + camera + goggles, never overlapping)', PEZ: 'PEZ (1303: one even column)', OLD: 'OLD (side by side)' })[PEZ.mode], () => { const V = ['SMART', 'PEZ', 'OLD']; PEZ.mode = V[(V.indexOf(PEZ.mode) + 1) % 3]; PEZ.on = PEZ.mode !== 'OLD'; try { localStorage.setItem('santa.pez2', PEZ.mode); } catch (er) {} });
  { const d = document.createElement('div'); d.style.cssText = 'font-size:11px;color:#2ff;padding:2px 0'; perfRow('DEBUG', d); setInterval(() => { let n = 0; try { n = pezOverlap(); } catch (e) {} PEZ.overlap = n; let w = 0; try { w = pezWidth(); } catch (e) {} PEZ.width = w; d.textContent = 'left overlap ' + n + ' px' + (n ? '' : ' (clean)') + ' · left width ' + w + ' px' + (PEZ.collapsed ? ' · vehicles folded into one slot' : ''); }, 500); }
  sw('CAMERA BUTTON', () => PEZ.camHigh ? 'HIGH (under the bars)' : 'OLD', () => { PEZ.camHigh = !PEZ.camHigh; try { localStorage.setItem('santa.camhigh', PEZ.camHigh ? '1' : '0'); } catch (er) {} });
  sw('THROW MODE', () => THR.mode, () => { const V = ['THROW', 'AUTO', 'SKY DROP']; THR.mode = V[(V.indexOf(THR.mode) + 1) % 3]; try { localStorage.setItem('santa.thrmode', THR.mode); } catch (er) {} });
  sw('THROW SELECT', () => THR.sel + ({ BOTH: ' (tap MUSIC / BIKE / JET to swap in + spin the ring)', SWAP: ' (tap a button: it flies into the grenade slot)', SPIN: ' (spin the ring round the grenade button)', OFF: ' (separate buttons, as before)' })[THR.sel], () => { const V = ['BOTH', 'SWAP', 'SPIN', 'OFF']; THR.sel = V[(V.indexOf(THR.sel) + 1) % 4]; try { localStorage.setItem('santa.thrsel2', THR.sel); } catch (er) {} thrLoad('nade', true); });
  sw('VEHICLE CUBE', () => VCB.on ? 'ON' : 'OFF', () => { VCB.on = !VCB.on; vcbSave(); });
  sw('VEHICLE LOADOUT', () => VCB.pick + (VCB.pick === 'JET' && typeof jetSpawn !== 'function' ? ' (jet not wired yet: bike)' : ''), () => { VCB.pick = VCB.pick === 'BIKE' ? 'JET' : 'BIKE'; vcbSave(); });
  sw('VEHICLE CHARGE FULL', () => Math.round(VCB.charge * 100) + '%', () => { VCB.charge = 1; });
  sw('VEHICLE CHARGE NEED', () => VCB.need + ' volts', () => { const N = [10, 20, 40, 80]; VCB.need = N[(N.indexOf(VCB.need) + 1) % N.length]; });
  sw('WORLD VEHICLES', () => VCB.world ? 'ON (parked bikes)' : 'OFF (vehicles come from the cube)', () => { VCB.world = !VCB.world; vcbSave(); });
  sw('BOOMBOX FOLD', () => BBX.fT > .5 ? 'OPEN' : 'CUBE', () => { BBX.cycle = false; BBX.fT = BBX.fT > .5 ? 0 : 1; });
  sw('BOOMBOX FOLD CYCLE', () => BBX.cycle ? 'ON' : 'OFF', () => { BBX.cycle = !BBX.cycle; });
  sw('BOOMBOX FOLD SOUND', () => BBXS.on ? 'ON' : 'OFF', () => { BBXS.on = !BBXS.on; });
  sw('BOOMBOX FOLD TIME', () => BBX.fDur.toFixed(1) + ' s', () => { const T = [2.2, 3.4, 5, 8]; BBX.fDur = T[(T.indexOf(BBX.fDur) + 1) % T.length]; });
  sw('BOOMBOX PIECES', () => BBX.explode ? 'EXPLODED' : 'ASSEMBLED', () => { BBX.explode = BBX.explode ? 0 : 1; });
  const d = document.createElement('button'); d.textContent = 'BOOMBOX (?sb=boombox)'; d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./index.html?sb=boombox&go=1'); }); perfRow('MISC', d);
  if (window.JAX) window.JAX.bbx = { FILL, fillCheck, get VEH1() { return VEH1; }, RIDEP, ride: { bikeOn: () => bkMount(player, false), bikeOff: () => bikeOff(true), jetOn: () => jvBoard(player, false), jetOff: () => jvEject(player, false) }, get PL() { return typeof player !== 'undefined' ? player : null; }, get VCB() { return VCB; }, get BIKE() { return typeof BIKE !== "undefined" ? BIKE : null; }, get JETV() { return typeof JETV !== "undefined" ? JETV : null; }, get GB() { return typeof GB !== 'undefined' ? GB : null; }, PKL, SAFE, safeRead, HUDL, lookCam: (tx, ty, tz, fx, fy, fz) => { if (tx == null) { DBG.camHook = null; return; } DBG.camHook = cam => { cam.position.set(fx, fy, fz); cam.lookAt(tx, ty, tz); }; }, LCR, LFALL, THARC, NADE_EXACT, NREL, crateAt: (item = { weapon: 'rifle' }, dist = 2.6) => { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); return lcrAt(P.pos.x + f.x * dist, P.pos.z + f.z * dist, item, P.pos.y + .5); }, crateOpen: C => lcrOpen(C), crateBreak: C => lcrBreak(C), PSRCH, psrchRun, HCLR, WPAIR, NGRIP, THG, PRX, WCH, WCAP, WPROF, WIDLE, AIRANG, airAngVel, prxDemo: (k = 4) => { prxBuild(); const f = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw)), m = PRX.demo || (PRX.demo = new THREE.Mesh(PRX.geo, PRX.mat)); m.frustumCulled = false; m.visible = true; m.position.copy(player.pos).add(new THREE.Vector3(0, 1.4, 0)).addScaledVector(f, 1.2); m.lookAt(m.position.clone().add(f)); m.scale.setScalar(k); scene.add(m); return m.position.toArray(); }, prxShoot: (n = 1, spread = .03, pitch = -.06, slow = 1) => { const w = weapon(), GN = GUNS[w] || GUNS.pistol; for (let i = 0; i < n; i++) { const f = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw)), d = f.clone().add(new THREE.Vector3((Math.random() - .5) * spread, pitch + (Math.random() - .5) * spread, (Math.random() - .5) * spread)).normalize(), from = player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)).addScaledVector(f, .6); fireBullet(from, d, GN); const U = bullets[bullets.length - 1]; lootShot(w, U, GN, from, d); if (slow !== 1 && U) { U.v.multiplyScalar(slow); U.life = (U.life || 1) / slow; } } return bullets.length; }, closeCam: (side = 'front', dist = 1.3) => { if (side === 'off') { DBG.camHook = null; return; } DBG.camHook = (cam, P) => { const hb = handBone(); if (!hb) return; const h = hb.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(f.z, 0, -f.x), d = side === 'side' ? r.clone().multiplyScalar(-1) : side === 'back' ? f.clone().multiplyScalar(-1).add(r.clone().multiplyScalar(-.5)).normalize() : f.clone().add(r.clone().multiplyScalar(-.6)).normalize(); const c = h.clone().lerp(P.pos.clone().setY(h.y - .25), .35); cam.position.copy(c).addScaledVector(d, dist).y += .15; cam.lookAt(c); }; }, hudClear, arShow: () => { HCLR.force = true; const E = arEls(); E.btn.style.display = 'flex'; arPlace(); return E.btn.getBoundingClientRect().toJSON(); }, BBX, BBXS, BBG, bbgPress, VCB, vcbPress, PEZ, THF, THS, THG, VDROP, THR, thrLoad, thrSpin, thrSwapIn, bbxKit, bbxPose, bbxFoldPose }; }, 0);

// ================================================================ ARENA CAM BUTTON (Colin, on 1630: "we literally have a camera button") ONE (default): in the
// ball arena the arena's own NORMAL CAM pill (05y #ballcam) is hidden and the EXISTING camera button (#cam) does it: one tap swaps NORMAL (the close regular
// cam) <-> BALL CAM (05y bcamSet, saved santa.ballcam as before). Its icon follows: the camera for NORMAL, a ball for BALL CAM. Outside the arena #cam is untouched
// (top / close / auto). The arena forces the close cam WITHOUT overwriting her saved santa.cam. PILL = the old pill back. No gamepad button cycles the camera today.
var ACAM = { on: (() => { try { return localStorage.getItem('santa.acam') !== '0'; } catch (e) { return true; } })(), camSvg: null, forced: false };
const ACAM_BALL = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6"/><path d="M12 8.2l3.3 2.4-1.3 3.9h-4l-1.3-3.9z" fill="rgba(10,14,10,.6)"/>'
  + '<path d="M12 8.2V4M15.3 10.6l3.9-1.3M14 14.5l2.4 3.3M10 14.5l-2.4 3.3M8.7 10.6l-3.9-1.3" stroke="rgba(10,14,10,.6)" stroke-width="1.3" fill="none"/></svg>';
function acamArena() { return typeof ARN !== 'undefined' && ARN.on && typeof BCAM !== 'undefined'; }
function acamApply() { const cam = document.getElementById('cam'); if (!cam) return; if (!ACAM.camSvg) { const s = cam.querySelector('svg'); ACAM.camSvg = s ? s.outerHTML : ''; }
  const own = ACAM.on && acamArena(); document.body.classList.toggle('acam', own);
  if (own && !ACAM.forced && typeof setCam === 'function') { let keep = null; try { keep = localStorage.getItem('santa.cam'); } catch (e) {}
    setCam('close', true); try { if (keep == null) localStorage.removeItem('santa.cam'); else localStorage.setItem('santa.cam', keep); } catch (e) {} ACAM.forced = true; }
  const ball = own && BCAM.on, want = ball ? ACAM_BALL : ACAM.camSvg, s = cam.querySelector('svg');
  if (s && cam.dataset.acam !== (ball ? 'b' : 'c')) { s.outerHTML = want; cam.dataset.acam = ball ? 'b' : 'c'; }
  if (own) { cam.classList.toggle('on', BCAM.on); const bd = cam.querySelector('span'); if (bd) bd.textContent = ''; cam.setAttribute('aria-label', BCAM.on ? 'ball cam' : 'normal cam'); } else if (cam.dataset.acamWas !== '0' && typeof camMode !== 'undefined') { cam.classList.toggle('on', camMode !== 'top'); cam.setAttribute('aria-label', 'camera'); }
  cam.dataset.acamWas = own ? '1' : '0';
  /* landscape: #cam is normally hidden there, so it has no slot; in the arena it sits just right of MUSIC at the same height (portrait already pairs them) */
  const mus = document.getElementById('bbxbtn'), land = innerWidth > innerHeight, mv = mus && getComputedStyle(mus).display !== 'none' && mus.getBoundingClientRect().width > 0;
  if (own && land && mv) { const r = mus.getBoundingClientRect(), ch = cam.getBoundingClientRect().height || 42; cam.style.left = Math.round(r.right + 10) + 'px'; cam.style.top = Math.round(r.top + (r.height - ch) / 2) + 'px'; cam.style.bottom = 'auto'; cam.dataset.acamPos = '1'; }
  else if (cam.dataset.acamPos) { cam.style.left = ''; cam.style.top = ''; cam.style.bottom = ''; delete cam.dataset.acamPos; } }
{ const st = document.createElement('style'); st.textContent = 'body.acam #ballcam { display: none !important; } body.acam.camhide #cam { display: flex !important; }'; /* landscape hides #cam (11b LCOL, the view is in SETTINGS); in the arena it is the only ball cam toggle, so it stays */ document.head.appendChild(st); }
addEventListener('pointerdown', e => { if (!(ACAM.on && acamArena())) return; const cam = document.getElementById('cam'); if (!cam || !cam.contains(e.target)) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (typeof audio === 'function') audio(); bcamSet(!BCAM.on); acamApply(); }, true);
setTimeout(() => { acamApply(); setInterval(acamApply, 300); }, 0);

// ================================================================ RELOAD BAR SLIM (Colin, on 1636: "too fat") SLIM (default): the timed reload bar (09h #arBar) keeps its WIDTH
// (the timing window) and goes half as tall: 16 -> 8 px body, the good zone inside it, the PERFECT zone and the marker scaled to match (still standing proud of
// the body), the whole bar at .8 opacity. Overridden by stylesheet !important over 09h's inline styles, so 09h's own flashes (PERFECT white, JAM red) still run.
// The bar was never the touch target (pointer-events none: the tap is R / anywhere), so the touch area is unchanged. OLD = the 16 px solid bar.
var ARSLIM = { on: (() => { try { return localStorage.getItem('santa.arslim') !== '0'; } catch (e) { return true; } })() };
{ const st = document.createElement('style'); st.textContent = 'body.arslim #arBar { height: 8px !important; border-width: 1px 2px !important; border-radius: 5px !important; }'
  + ' body.arslim #arBar > div:nth-child(1) { top: 1px !important; bottom: 1px !important; border-radius: 2px !important; }'
  + ' body.arslim #arBar > div:nth-child(2) { top: -3px !important; bottom: -3px !important; border-width: 1.5px !important; }'
  + ' body.arslim #arBar > div:nth-child(3) { top: -6px !important; height: 18px !important; width: 4px !important; }'
  + ' body.arslim #arBar > div:nth-child(4) { top: 15px !important; }'; document.head.appendChild(st); }
function arslimApply() { document.body.classList.toggle('arslim', ARSLIM.on); }
setTimeout(() => { arslimApply(); /* the .8 rides on 09h's own opacity (its lead-in fade .25 -> 1), so the fade still plays */
  if (typeof arBarDraw === 'function') arBarDraw = (f => function () { const r = f.apply(this, arguments); try { const E = AR.el; if (ARSLIM.on && E && !AR.ui) E.bar.style.opacity = ((parseFloat(E.bar.style.opacity) || 1) * .8).toFixed(2); } catch (e) {} return r; })(arBarDraw); }, 0);

// ================================================================ ONE VEHICLE BUTTON (Colin, Dec 12) ONE (default): the BIKE + JET buttons are one VEHICLE button (#vcbbtn; #vcbjet
// hidden, so the bar closes the gap), built like 05w's helper button. Real pointer timing: TAP (let go < VEH1.tap s, not slid off) = she tosses the cube down
// beside her (her throw clip, no aim) and it unfolds into the SELECTED vehicle right there (the existing land / spot / open / spawn of vcbTick). TAP again = it
// FOLDS back up (shrinks + spins into the cube, the lids close, the cube zips back to her hand) and is gone; riding it, she hops off first. HOLD (>= VEH1.hold s,
// a fill ring) = an icon fan ABOVE the button (BIKE / JET): slide onto one + let go = the selection (saved, santa.vcbpick); one of the other kind out = it folds and
// the new one comes out. Between VEH1.tap and VEH1.hold = nothing (an unsure press). The button shows the selected vehicle, lit while it is out. The charge
// (volts) still gates a NEW toss; folding one away gives the cube back (charged). Keyboard Y = the same tap. TWO = the old two buttons.
var VEH1 = { footB: [1.2, .5], footJ: [1.7, 1.25], minD: 0, on: (() => { try { return localStorage.getItem('santa.veh1') !== '0'; } catch (e) { return true; } })(), tap: .3, hold: .4, move: 16, out: null, next: null, rel: 0, dis: 0, ft: 0, p: null, open: false, sel: null, chips: [], prevSt: 'idle', n: { tap: 0, hold: 0, dep: 0, fold: 0 } };
const _v1A = new THREE.Vector3(), _v1B = new THREE.Vector3();
function veh1Kind() { const k = VCB.pick === 'JET' && typeof jetSpawn === 'function' ? 'JET' : 'BIKE'; return k; }
function veh1Riding() { return (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof JETV !== 'undefined' && JETV.ride); }
function veh1Deploy(kind) { if (!VCB.on || BBX.sb || (typeof selecting !== 'undefined' && selecting) || VCB.st !== 'idle' || !player) return false;
  if (!(VCB.charge >= 1 || vcbGod())) { const b = VCB.btn; if (b) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 }); try { sfxSet('ui', .4, .6, .65); } catch (e) {} return false; }
  VCB.cur = kind; if (kind !== 'JET') vcbBikeEnsure(); vcbBuild(); VCB.st = 'hold'; VCB.g.visible = true; vcbLids(0, 0); VCB.t = 0; const P = player; P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = null; try { sfxWhoosh(); } catch (e) {} bbxTone('latch', .8);
  VCB.st = 'v1toss'; VCB.t = 0; VEH1.n.dep++; return true; }
/* the toss: from her hand (the clip's release, ~.12 s) in a short low arc to BESIDE her (her right, a little ahead), facing her way; then vcbTick's own landing */
function veh1Toss(dt) { const P = player, g = VCB.g; VCB.t += dt;
  if (VCB.t < .12) { bbgHand(g.position); g.position.y -= VCB.C / 2; g.rotation.set(0, P.yaw, 0); return; }
  if (!VCB.v1a) { VCB.v1a = true; VCB.a.copy(g.position); const jet = VCB.cur === 'JET', fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), side = jet ? 2.6 : 1.7;
    /* a CLEAR spot BESIDE her, sized for the craft (VEH1.foot) and never closer than VEH1.minD: her right, left, a little ahead, behind -- the first that fits */
    VCB.foot = jet ? VEH1.footJ : VEH1.footB; VEH1.minD = jet ? 2.1 : 1.35; let x = P.pos.x - fz * side + fx * .5, z = P.pos.z + fx * side + fz * .5, y = P.pos.y;
    for (const [sx, ax] of [[-1, .5], [1, .5], [0, side + .6], [0, -(side + .6)]]) { const cx = P.pos.x + fz * side * sx + fx * ax, cz = P.pos.z - fx * side * sx + fz * ax; let c = null; try { c = vcbSpotOK(cx, cz, P.pos.y, P.yaw); } catch (e) {} if (c) { x = cx; z = cz; break; } }
    try { const gg = groundUnder(x, z, P.pos.y + 1.2); if (gg > P.pos.y - 3) y = gg; } catch (e) {} VCB.b.set(x, y, z); VCB.yaw = P.yaw; VCB.charge = 0; VCB.tt = 0; }
  VCB.tt += dt; const k = Math.min(1, VCB.tt / .34); g.position.lerpVectors(VCB.a, VCB.b, k); g.position.y += Math.sin(k * Math.PI) * .55; g.rotation.set(k * 6.283, VCB.yaw + (1 - k) * 2, 0);
  if (k >= 1) { VCB.v1a = false; VCB.st = 'fly'; VCB.T = .34; VCB.t = 9; VCB.v0 = null; } }   /* (vcbTick's fly branch at k = 1: the clunk, the clear-spot hop, the unfold) */
function veh1Fold() { if (VCB.st !== 'idle' || !VEH1.out) return false; VEH1.n.fold++;
  if (veh1Riding()) { try { if (typeof BIKE !== 'undefined' && BIKE.ride) bikeOff(true); if (typeof JETV !== 'undefined' && JETV.ride) jvEject(player, false); } catch (e) {} VEH1.dis = .45; VCB.st = 'v1wait'; return true; }
  veh1FoldGo(); return true; }
function veh1FoldGo() { const k = VEH1.out; VCB.cur = k; vcbBuild(); VCB.settle = null;
  if (k === 'JET') { const J = JETV; VCB.veh = J.root; VCB.b.copy(J.pos); VCB.yaw = J.yaw; } else { const B = BIKE; VCB.b.copy(B.pos); VCB.yaw = B.yaw; }
  VCB.g.position.copy(VCB.b); VCB.g.rotation.set(0, VCB.yaw, 0); VCB.g.visible = true; vcbLids(1, 1); VCB.st = 'v1fold'; VCB.t = 0; bbxTone('servo', .9, true); }
function veh1FoldTick(dt) { const t = (VCB.t += dt), E = bbxEase, g = VCB.g, P = player, kv = 1 - E(t / .6);
  if (t < .62) { vcbVehicle(Math.max(.05, kv), false); g.position.copy(VCB.b); vcbLids(1 - E((t - .35) / .3), 1 - E(t / .3)); if (t > .4 && !VCB.f1) { VCB.f1 = 1; bbxTone('clunk', .7); } return; }
  if (!VCB.f2) { VCB.f2 = 1; vcbLids(0, 0); if (VEH1.out === 'JET') { const J = JETV; J.on = false; J.near = false; J.hold = 0; if (J.root) { J.root.visible = false; J.root.scale.setScalar(1); } } else { VCB.spawned = false; BIKE.near = false; BIKE.hold = 0; if (BIKE.root) { BIKE.root.scale.setScalar(1); BIKE.root.visible = false; } vcbPark(BIKE); } VCB.a.copy(g.position); }
  const u = Math.min(1, (t - .62) / .3); bbgHand(_v1A); g.position.lerpVectors(VCB.a, _v1A, u * u); g.position.y += Math.sin(u * Math.PI) * .4; g.scale.setScalar(1 - .7 * u); g.rotation.y += dt * 9;
  if (u >= 1) { g.visible = false; g.scale.setScalar(1); VCB.st = 'idle'; VCB.f1 = VCB.f2 = 0; VEH1.out = null; VCB.charge = 1; bbxTone('latch', .7); veh1UI();
    if (VEH1.next) { const n = VEH1.next; VEH1.next = null; setTimeout(() => veh1Deploy(n), 120); } } }
function veh1Tap() { if (!VEH1.on) return; VEH1.n.tap++; if (VEH1.out) veh1Fold(); else veh1Deploy(veh1Kind()); }
function veh1Pick(kind) { VCB.pick = kind; vcbSave(); veh1UI(); try { sfxSet('ui', .5, 1.15, 1.25); } catch (e) {}
  if (VEH1.out && VEH1.out !== kind) { VEH1.next = kind; veh1Fold(); } }
function veh1UI() { document.body.classList.toggle('veh1', VEH1.on); const b = VCB.btn; if (!b) return; if (!VEH1.on) { b.classList.remove('vout'); return; }
  const k = veh1Kind(), ic = b.querySelector('.lic'), want = k === 'JET' ? 'jet' : 'bike'; if (ic && ic.dataset.k !== want) { ic.outerHTML = PZI[want]; const n = b.querySelector('.lic'); if (n) n.dataset.k = want; } else if (!ic) { b.insertAdjacentHTML('beforeend', PZI[want]); const n = b.querySelector('.lic'); if (n) n.dataset.k = want; }
  b.classList.toggle('vout', !!VEH1.out); b.setAttribute('aria-label', 'vehicle: ' + want); const sm = b.querySelector('small'); if (sm) sm.textContent = want === 'jet' ? 'JET' : 'BIKE'; }
{ const st = document.createElement('style'); st.textContent = 'body.veh1 #vcbjet { display: none !important; }'
  + ' html body.veh1 #vcbbtn.vout.vout { border-color: #36f4ff !important; background: rgba(54,244,255,.42) !important; color: #fff !important; animation: none !important; box-shadow: inset 0 0 0 1px rgba(54,244,255,.9) !important; } html body.veh1 #vcbbtn.vout.vout .lic { color: #fff !important; }';   /* (lit while out: specific enough to beat the dock's tab style, which is added later) */ document.head.appendChild(st); }
setTimeout(() => {
  if (typeof pezWants === 'function') pezWants = (f => function (id) { if (VEH1.on && VCB.on) { if (id === 'vcbjet') return false; if (id === 'vcbbtn') return !BBX.sb && !(typeof selecting !== 'undefined' && selecting); } return f.apply(this, arguments); })(pezWants);
  if (typeof vcbSpotOK === 'function') vcbSpotOK = (f => function (x, z) { if (VEH1.minD > 0 && player && Math.hypot(x - player.pos.x, z - player.pos.z) < VEH1.minD) return null; return f.apply(this, arguments); })(vcbSpotOK);   /* (the hop's search keeps it off her too) */
  if (typeof vcbTick === 'function') vcbTick = (f => function (dt) { if (VEH1.on) { try { if (VCB.st === 'v1toss') veh1Toss(dt); else if (VCB.st === 'v1fold') veh1FoldTick(dt); else if (VCB.st === 'v1wait' && (VEH1.dis -= dt) <= 0) veh1FoldGo(); } catch (e) { if (!VEH1.err) { VEH1.err = 1; console.warn('veh1', e); } VCB.st = 'idle'; } }
    const r = f.apply(this, arguments); if (VEH1.minD && (VCB.st === 'open' || VCB.st === 'idle')) { VEH1.minD = 0; VCB.foot = VEH1.footB; } if (VEH1.prevSt === 'open' && VCB.st === 'idle' && VCB.cur) { VEH1.out = VCB.cur === 'JET' ? 'JET' : 'BIKE'; veh1UI(); } VEH1.prevSt = VCB.st;
    if (VEH1.on && VCB.btn) { VCB.btn.classList.toggle('ready', !VEH1.out && VCB.st === 'idle' && (VCB.charge >= 1 || vcbGod())); VCB.btn.classList.remove('hold'); if ((VEH1.uiT = (VEH1.uiT || 0) - dt) <= 0) { VEH1.uiT = .25; veh1UI(); } } return r; })(vcbTick);
  veh1UI(); }, 0);
/* the press: the 05w helper button's fill ring + icon fan, here fanned UP (the bar is at the bottom), never over the bar; window capture so the old
   two-button handlers on #vcbbtn never see it while ONE is on */
{ const ring = document.createElement('div'); ring.style.cssText = 'position:fixed;z-index:40;pointer-events:none;display:none;width:60px;height:60px';
  ring.innerHTML = '<svg width="60" height="60" viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle class="f" cx="30" cy="30" r="26" fill="none" stroke="#36f4ff" stroke-width="4" stroke-linecap="round" stroke-dasharray="163.4" stroke-dashoffset="163.4" transform="rotate(-90 30 30)"/></svg>';
  const menu = document.createElement('div'); menu.id = 'veh1menu'; menu.style.cssText = 'position:fixed;inset:0;z-index:41;pointer-events:none;display:none';
  const add = () => { if (!ring.parentNode) { document.body.appendChild(ring); document.body.appendChild(menu); } }; const rf = () => ring.querySelector('.f');
  for (const k of ['BIKE', 'JET']) { const c = document.createElement('div'); c.dataset.k = k; c.style.cssText = 'position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .08s;background:rgba(10,14,22,.92);border:2px solid #36f4ff;color:#bff';
    c.innerHTML = PZI[k === 'JET' ? 'jet' : 'bike'].replace('class="lic"', 'class="v1ic"') + '<span style="font:800 7px/1 system-ui,sans-serif;letter-spacing:.12em;margin-top:1px">' + (k === 'JET' ? 'JET' : 'BIKE') + '</span>'; menu.appendChild(c); VEH1.chips.push(c); }
  const close = () => { VEH1.p = null; VEH1.open = false; VEH1.sel = null; ring.style.display = 'none'; menu.style.display = 'none'; };
  function openMenu() { VEH1.open = true; VEH1.n.hold++; ring.style.display = 'none'; const b = VCB.btn, r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = 90, n = VEH1.chips.length, a0 = -Math.PI / 2;
    VEH1.chips.forEach((c, i) => { const a = a0 + (i - (n - 1) / 2) * .9; let x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; x = Math.min(innerWidth - 32, Math.max(32, x)); y = Math.min(r.top - 34, Math.max(32, y));
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.transform = 'scale(1)'; const on = c.dataset.k === veh1Kind(); c.style.boxShadow = on ? '0 0 0 3px rgba(54,244,255,.35)' : 'none'; c.style.opacity = on || !VEH1.out ? '1' : '.85'; });
    menu.style.display = ''; try { sfxSet('ui', .6, 1.3, 1.4); } catch (e) {} try { haptic(12); } catch (e) {} }
  function hover(x, y) { let best = null, bd = 44 * 44; for (const c of VEH1.chips) { const dx = parseFloat(c.style.left) - x, dy = parseFloat(c.style.top) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = c; } }
    if (best !== VEH1.sel) { if (VEH1.sel) VEH1.sel.style.transform = 'scale(1)'; VEH1.sel = best; if (best) { best.style.transform = 'scale(1.22)'; try { sfxSet('ui', .45, 1.1, 1.2); } catch (e) {} } } }
  const mine = e => VEH1.on && VCB.on && VCB.btn && e.target && VCB.btn.contains(e.target);
  addEventListener('pointerdown', e => { if (!mine(e)) return; e.preventDefault(); e.stopImmediatePropagation(); add(); try { audio(); } catch (er) {} VEH1.p = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), ts: e.timeStamp }; VEH1.open = false;
    const r = VCB.btn.getBoundingClientRect(); ring.style.left = (r.left + r.width / 2 - 30) + 'px'; ring.style.top = (r.top + r.height / 2 - 30) + 'px'; rf().setAttribute('stroke-dashoffset', '163.4'); ring.style.display = '';
    const tick = () => { const P = VEH1.p; if (!P || VEH1.open) return; const u = (performance.now() - P.t0) / 1000 / VEH1.hold; if (u > .25) rf().setAttribute('stroke-dashoffset', (163.4 * (1 - Math.min(1, u))).toFixed(1)); if (u >= 1) openMenu(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick); }, true);
  addEventListener('pointermove', e => { const P = VEH1.p; if (!P || e.pointerId !== P.id) return; if (VEH1.open) { e.stopImmediatePropagation(); hover(e.clientX, e.clientY); return; } if (Math.hypot(e.clientX - P.x, e.clientY - P.y) > VEH1.move) close(); }, true);
  addEventListener('pointerup', e => { const P = VEH1.p; if (!P || e.pointerId !== P.id) { if (mine(e)) { e.preventDefault(); e.stopImmediatePropagation(); } return; } e.preventDefault(); e.stopImmediatePropagation(); const dt = (e.timeStamp && P.ts ? e.timeStamp - P.ts : performance.now() - P.t0) / 1000; VEH1.lastDt = dt;   /* the events' own times (the finger's), not when a slow frame got round to them */
    if (VEH1.open) { hover(e.clientX, e.clientY); const s = VEH1.sel; close(); if (s) veh1Pick(s.dataset.k); else try { sfxSet('ui', .4, .8, .85); } catch (er) {} return; }
    close(); if (dt < VEH1.tap) { VEH1.lastTap = performance.now(); veh1Tap(); } }, true);
  addEventListener('pointercancel', e => { if (VEH1.p && e.pointerId === VEH1.p.id) close(); if (mine(e)) e.stopImmediatePropagation(); }, true);
  addEventListener('click', e => { if (mine(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('keydown', e => { if (VEH1.on && VCB.on && e.code === 'KeyY' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { e.stopImmediatePropagation(); veh1Tap(); } }, true);
  VEH1.dbg = { open: () => { add(); VEH1.p = { id: -1, x: 0, y: 0, t0: 0 }; openMenu(); }, close, pick: k => { close(); veh1Pick(k); }, tap: veh1Tap }; }
// ================================================================ ONE RIDE-PROMPT WRITER (Colin, on 1793: "the button to get onto it remained on the HUD ... even though the jet bike
// wasn't in the scene"). The RIDE / FLY hold ring (05m bkP) had TWO writers, each inside its own vehicle's tick: 05m bkPrompt (bikePost) and 05q jvPrompt
// (jetPost). Folding the jet away (J.on = false) stopped jetPost, so its FLY ring stayed up for good (and with the bike's tick off nothing cleared it either).
// Now both only stash their hold progress; ridePrompt() is the one writer, every frame (its own rAF, whatever runs), from what actually EXISTS: the craft
// built, its tick live, visible, she is near it (re-measured, < RIDEP.r m) or riding / holding, not selecting. The fold also clears near / hold.
var RIDEP = { r: 4.2, on: '', n: 0 };
function ridePromptWant() { if (typeof bkP === 'undefined' || !player || (typeof selecting !== 'undefined' && selecting)) return null; const P = player;
  if (typeof BIKE !== 'undefined') { const B = BIKE; if ((B.on || B.city) && B.root && B.root.visible) { const d = Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z);
      if ((B.near && d < RIDEP.r) || (B.ride && B.hold > .03)) return { k: 'bike', u: clamp(B.hold / BK.holdT, 0, 1), t: B.ride ? 'GET OFF' : 'RIDE' }; } }
  if (typeof JETV !== 'undefined') { const J = JETV; if (J.on && J.root && J.root.visible && !J.ride && J.state === 'park' && J.near && J.pos.distanceTo(P.pos) < RIDEP.r)
      return { k: 'jet', u: clamp(J.hold / JV.holdT, 0, 1), t: 'FLY' }; }
  return null; }
function ridePrompt() { if (typeof bkP === 'undefined') return; const W = ridePromptWant(), show = !!W, disp = show ? 'flex' : 'none'; if (bkP.style.display !== disp) bkP.style.display = disp;
  RIDEP.on = W ? W.k : ''; if (!show) return; const R = pads.R, sp = ISPOT.on ? ispotXY() : null; bkP.style.left = (sp ? sp[0] : R.ox > 0 ? R.ox : innerWidth * .8) + 'px'; bkP.style.top = (sp ? sp[1] : R.oy > 0 ? R.oy : innerHeight * .72) + 'px';
  if (bkP._u !== W.u) { bkP._u = W.u; bkPf.setAttribute('stroke-dashoffset', (402.1 * (1 - W.u)).toFixed(1)); }
  if (bkPt.textContent !== W.t) bkPt.textContent = W.t; }
setTimeout(() => {
  /* the two old writers: the bike's keeps only its side job (05m bkDbBtn, the debug button); the jet's does nothing */
  if (typeof bkPrompt === 'function') bkPrompt = function () { if (typeof bkDbBtn === 'function') bkDbBtn(); };
  if (typeof jvPrompt === 'function') jvPrompt = function () {};
  const loop = () => { try { ridePrompt(); RIDEP.n++; } catch (e) { if (!RIDEP.err) { RIDEP.err = 1; console.warn('ridePrompt', e); } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }, 0);

// ================================================================ RELOAD BTN (Colin, Dec 13: "I never even realized that little tiny thing was a reload button ... it's so hard to hit")
// LOW (default): the reload button (09h #arBtn: its own show / hide + tap stay 09h's) is a FULL-SIZE ring button (RLB.S = the grenade button's 52 px, the gun
// button's ring style) in the GUN's column (centred on its x), just BELOW the grenade button (RLB.gap px under the lower of grenade / gun), clamped over the
// bottom bar and the safe area. Its icon: a circular arrow round a magazine. The reload's progress = its ring FILLING (cyan) every frame. It leaves the
// paired weapon button's nest (no bite drawn). The perfect-reload timing bar stays where it is. OLD = the small capsule (HCLR / WPAIR as before).
var RLB = { on: (() => { try { return localStorage.getItem('santa.rlbtn') !== 'OLD'; } catch (e) { return true; } })(), S: 52, gap: 10, C: 2 * Math.PI * 23 };
const RLB_SVG = '<svg viewBox="0 0 52 52" width="52" height="52" style="position:absolute;left:0;top:0;pointer-events:none"><circle cx="26" cy="26" r="23" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="3"/>'
  + '<circle class="rlp" cx="26" cy="26" r="23" fill="none" stroke="#36f4ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="144.5" stroke-dashoffset="144.5" transform="rotate(-90 26 26)"/></svg>'
  + '<svg viewBox="0 0 24 24" width="28" height="28" style="position:relative;display:block"><g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.4 13.2A7.6 7.6 0 1 1 17.1 6.4"/><path d="M17.6 2.8v3.9h-3.9"/></g>'
  + '<rect x="10" y="8.6" width="4" height="7.2" rx=".9" fill="rgba(159,243,255,.25)" stroke="#9ff3ff" stroke-width="1.3"/><path d="M10.9 11h2.2M10.9 13.2h2.2" stroke="#9ff3ff" stroke-width="1"/></svg>';
function rlbPlace(E, gr) { const b = E.btn; if (b.dataset.mag !== 'rl') { b.dataset.mag = 'rl'; b.innerHTML = RLB_SVG; b.setAttribute('aria-label', 'reload'); RLB.ring = b.querySelector('.rlp'); }
  b.classList.remove('wpn'); if (typeof WPAIR !== 'undefined') WPAIR.arNest = false; const S = RLB.S;
  Object.assign(b.style, { width: S + 'px', height: S + 'px', borderRadius: S / 2 + 'px', background: 'rgba(10,14,10,.3)', border: '1px solid rgba(255,255,255,.3)', boxSizing: 'border-box', position: 'fixed' });
  const bb = document.getElementById('bombbtn'), q = bb && getComputedStyle(bb).display !== 'none' ? bb.getBoundingClientRect() : null, cx = gr.left + gr.width / 2;
  let top = Math.round(Math.max(gr.bottom, q && q.width ? q.bottom : 0) + RLB.gap);
  let floor = innerHeight - (typeof SAFE !== 'undefined' ? SAFE.b : 0) - 8; if (typeof HUDL !== 'undefined' && HUDL.rect && document.body.classList.contains('corebar')) { const hr = HUDL.rect; if (cx + S / 2 > hr.x - 6 && cx - S / 2 < hr.x + hr.w + 6) floor = Math.min(floor, hr.y - 8); }
  if (top + S > floor) top = Math.max(8, floor - S); RLB.over = top < Math.max(gr.bottom, q && q.width ? q.bottom : 0) + 2;   /* (no room: it still sits on the floor; RLB.over says it squeezed) */
  b.style.left = Math.round(cx - S / 2) + 'px'; b.style.top = top + 'px'; b.style.right = b.style.bottom = 'auto'; return true; }
function rlbRing() { if (!RLB.on || !RLB.ring || typeof AR === 'undefined') return; const S = AR.st; let u = 0; if (S) u = clamp((S.t - (S.lead || 0)) / Math.max(.01, S.end - (S.lead || 0)), 0, 1);
  if (RLB.u !== u) { RLB.u = u; RLB.ring.setAttribute('stroke-dashoffset', (144.5 * (1 - u)).toFixed(1)); } }
{ const loop = () => { try { rlbRing(); } catch (e) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
// ================================================================ HUD SURGE + BREAK-OFF (Colin, Dec 14: "really dynamic, and shows you, man, you just got hit")
// One shared effect: hudPulse(el, 'hit' | 'gain', strength) -- the 11b hudPulse(kind, s, el) still works as before (its LIT layer); an ELEMENT first = this.
//   SURGE: a bright band sweeps the element left -> right (HSG.dur s) and lights its see-through glass for a moment. A pre-made gradient band in a clip layer,
//   moved with transform + opacity only. On the top HUD panel the layer is MASKED by the panel art (it lights the glass, not the empty corners); a div gets
//   the layer inside it (its corners); an svg / img gets a short-lived fixed overlay over its box. 'hit' = white-hot core, red edges + a red wash; 'gain' =
//   cyan / green. Hits within HSG.merge s MERGE (the surge already running carries on, no restart, no mush).
//   HIT on the health bar (an hpDraw wrap): the panel surges; each lost chunk flashes green -> RED, cracks off its slot and FALLS (a jolt out, a drop with
//   gravity + spin, fade; a DOM clone, transform / opacity, gone ~.6 s after it breaks); big hits shake the panel, scaled by the damage (a chip vs a chunk).
//   HEAL: a cyan surge, the new chunks pop in (0 -> 1.1 -> 1) with a glint. GAINS elsewhere: POWER / VOLTS values, the power-up rail button, the weapon on ammo.
//   No CSS filter / drop-shadow / backdrop-filter; nothing runs between events. Perf LOOK: HUD PULSE (this surge) ON / OFF, HUD BREAK-OFF ON / OFF (OFF =
//   the old fall). (11b's own HUD PULSES switch is its LIT neon layer, separate.)
var HSG = { on: (() => { try { return localStorage.getItem('santa.hudsurge') !== '0'; } catch (e) { return true; } })(), brk: (() => { try { return localStorage.getItem('santa.hudbreak') !== '0'; } catch (e) { return true; } })(),
  dur: .25, merge: .12, n: { hit: 0, gain: 0, merged: 0, fall: 0 } };
function hsgLayer(el) { if (el._hsg) return el._hsg; const L = document.createElement('div'); L.className = 'hsg';
  L.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4;border-radius:inherit;opacity:0';
  if (el === (typeof hudStack !== 'undefined' ? hudStack : null)) { const im = typeof hudStackImg !== 'undefined' && hudStackImg.src; if (im) { L.style.webkitMaskImage = L.style.maskImage = 'url("' + im + '")'; L.style.webkitMaskSize = L.style.maskSize = '100% 100%'; L.dataset.mask = im; } }
  const wash = document.createElement('div'); wash.style.cssText = 'position:absolute;inset:0'; const band = document.createElement('div'); band.style.cssText = 'position:absolute;top:-10%;bottom:-10%;left:0;width:46%;transform:translateX(-110%)';
  L.append(wash, band); el.appendChild(L); return el._hsg = { L, wash, band, t: 0, a: [] }; }
function hsgCols(kind) { return kind === 'hit' ? { band: 'linear-gradient(90deg,rgba(255,60,80,0),rgba(255,90,110,.55) 30%,rgba(255,255,255,.95) 50%,rgba(255,90,110,.55) 70%,rgba(255,60,80,0))', wash: 'rgba(255,50,70,.30)' }
  : { band: 'linear-gradient(90deg,rgba(54,244,255,0),rgba(80,255,190,.5) 30%,rgba(220,255,250,.95) 50%,rgba(80,255,190,.5) 70%,rgba(54,244,255,0))', wash: 'rgba(54,244,255,.24)' }; }
function hudSurge(el, kind = 'hit', s = 1) { if (!HSG.on || !el || !el.isConnected) return false; s = Math.max(.2, Math.min(1, +s || 1)); const now = performance.now() / 1000;
  let host = el, tmp = null; const tag = (el.tagName || '').toLowerCase(); if (tag === 'svg' || tag === 'img' || el instanceof SVGElement) {   /* can't hold the layer: a fixed overlay over its box, removed after */
    const r = el.getBoundingClientRect(); if (!r.width) return false; tmp = document.createElement('div'); tmp.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${Math.min(r.width, r.height) / 2}px;pointer-events:none;z-index:30`; document.body.appendChild(tmp); host = tmp; }
  else if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const H = hsgLayer(host); if (!tmp && H.L.dataset.mask && typeof hudStackImg !== 'undefined' && H.L.dataset.mask !== hudStackImg.src) { H.L.style.webkitMaskImage = H.L.style.maskImage = 'url("' + hudStackImg.src + '")'; H.L.dataset.mask = hudStackImg.src; }
  if (!tmp && H.kind === kind && now - H.t < HSG.merge) { HSG.n.merged++; return true; }   /* a burst: the surge already running carries it */
  H.kind = kind; H.t = now; HSG.n[kind] = (HSG.n[kind] || 0) + 1; for (const a of H.a) a.cancel(); const C = hsgCols(kind); H.band.style.background = C.band; H.wash.style.background = C.wash; const ms = HSG.dur * 1000 * (.85 + .3 * s);
  H.a = [H.L.animate([{ opacity: 0 }, { opacity: .55 + .45 * s, offset: .12 }, { opacity: .5 + .4 * s, offset: .7 }, { opacity: 0 }], { duration: ms + 220, easing: 'ease-out' }),
    H.band.animate([{ transform: 'translateX(-110%)' }, { transform: 'translateX(230%)' }], { duration: ms, easing: 'cubic-bezier(.3,0,.25,1)', fill: 'both' }),
    H.wash.animate([{ opacity: 0 }, { opacity: .9 * s, offset: .3 }, { opacity: 0 }], { duration: ms + 220, easing: 'ease-out' })];
  if (tmp) H.a[0].onfinish = () => tmp.remove(); return true; }
/* the chunk BREAK-OFF: a clone over the empty slot -- green, flashes RED (two stacked images cross-fading + a swell), cracks out, falls (gravity + spin), fades */
function hsgFall(d, c, delay = 0) { const r = d.firstChild && d.firstChild.getBoundingClientRect(); if (!r || !r.width) return; HSG.n.fall++; const side = Math.random() < .5 ? -1 : 1, T = 900, dl = delay * 1000;
  const box = document.createElement('div'); box.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:21;pointer-events:none;will-change:transform,opacity`;
  const g = document.createElement('img'), rd = document.createElement('img'); g.alt = rd.alt = ''; g.src = hudArt('hud_chunk_' + (c || 'green')); rd.src = hudArt('hud_chunk_red');
  for (const i of [g, rd]) i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; rd.style.opacity = '0'; box.append(g, rd); document.body.appendChild(box);
  const dx = side * (16 + Math.random() * 22), dy = 64 + Math.random() * 40, rot = side * (70 + Math.random() * 110);
  rd.animate([{ opacity: 0 }, { opacity: 0, offset: .1 }, { opacity: 1, offset: .26 }, { opacity: 1 }], { duration: T, delay: dl, fill: 'both' });
  const A = box.animate([{ transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1, offset: 0 }, { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1, offset: .12 },
      { transform: 'translate(0,-2px) rotate(0) scale(1.18)', opacity: 1, offset: .26, easing: 'ease-out' }, { transform: `translate(${side * 5}px,-5px) rotate(${side * 10}deg) scale(1.08)`, opacity: 1, offset: .34, easing: 'cubic-bezier(.55,0,1,.6)' },
      { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(.85)`, opacity: 0, offset: 1 }], { duration: T, delay: dl, fill: 'both' });
  A.onfinish = () => box.remove();
  const col = c === 'amber' ? '#ffc23a' : '#ff4a5a'; for (let k = 0; k < 3; k++) { const s = document.createElement('div'), sz = 3 + Math.random() * 4; s.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${sz}px;height:${sz}px;z-index:21;pointer-events:none;background:${k ? col : '#fff'};clip-path:polygon(50% 0,100% 100%,0 70%);opacity:0`;
    document.body.appendChild(s); const a = (Math.random() - .5) * 2.4; s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.sin(a) * 26}px,${30 + Math.random() * 26}px) rotate(${Math.random() * 360}deg)`, opacity: 0 }],
      { duration: 520, delay: dl + T * .3, easing: 'cubic-bezier(.3,.4,.8,1)', fill: 'both' }).onfinish = () => s.remove(); } }
function hsgGlint(d, delay) { const r = d.getBoundingClientRect(); if (!r.width) return; const box = document.createElement('div'); box.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;overflow:hidden;pointer-events:none;z-index:22`;
  const b = document.createElement('div'); b.style.cssText = 'position:absolute;top:-20%;bottom:-20%;left:0;width:60%;transform:translateX(-120%) skewX(-20deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(230,255,250,.85),rgba(255,255,255,0))'; box.appendChild(b); document.body.appendChild(box);
  b.animate([{ transform: 'translateX(-120%) skewX(-20deg)' }, { transform: 'translateX(220%) skewX(-20deg)' }], { duration: 360, delay: delay + 120, easing: 'ease-out', fill: 'both' }).onfinish = () => box.remove(); }
var HSGHP = { lastHit: 0, lastBreak: 0 };
setTimeout(() => {
  if (typeof hudPulse === 'function') hudPulse = (f => function (a, b, c) { if (a && typeof a === 'object' && a.nodeType === 1) return hudSurge(a, b, c); const r = f.apply(this, arguments);
    try { const s = +b || 1; if (a === 'power' && typeof powEl !== 'undefined') hudSurge(powEl, 'gain', s); else if (a === 'volts' && typeof voltsEl !== 'undefined') hudSurge(voltsEl, 'gain', s);
      else if (a === 'powerup') { const el = typeof c === 'string' && typeof INV !== 'undefined' ? INV.btn[c] : c; if (el && el.nodeType === 1) hudSurge(el, 'gain', 1); } } catch (e) {} return r; })(hudPulse);
  if (typeof hpChunkFall === 'function') { const old = hpChunkFall; hpChunkFall = function (d, c) { if (!HSG.brk) return old.apply(this, arguments); HSGHP.lastBreak = performance.now() / 1000; return hsgFall(d, c, 0); }; }
  if (typeof hpDraw === 'function') hpDraw = (f => function () { const was = HPBAR.shown; const r = f.apply(this, arguments); const hp = HPBAR.shown;
    try { if (was >= 0 && hp !== was && typeof hudStack !== 'undefined') { const max = (typeof HP !== 'undefined' && HP.max) || 10;
        if (hp < was) { const dmg = was - hp, s = Math.min(1, .45 + dmg / max * 2.2); hudSurge(hudStack, 'hit', s); const now = performance.now() / 1000;
          if (dmg >= Math.max(2, max * .2) && now - HSGHP.lastHit > HSG.merge) { const a = 2 + Math.min(7, dmg / max * 18); hudStack.animate([{ translate: '0 0' }, { translate: `${-a}px ${a * .5}px` }, { translate: `${a * .8}px ${-a * .4}px` }, { translate: `${-a * .4}px ${a * .2}px` }, { translate: '0 0' }], { duration: 260 + dmg * 12, easing: 'ease-out' }); }
          HSGHP.lastHit = now; }
        else { hudSurge(hudStack, 'gain', Math.min(1, .5 + (hp - was) / max * 2)); for (let i = was; i < hp; i++) { const d = hpSegs[i]; if (!d) continue; for (const an of d.getAnimations()) an.cancel();
            d.animate([{ scale: '0', opacity: 0 }, { scale: '1.1', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 320, delay: (i - was) * 50, easing: 'ease-out', fill: 'backwards' }); hsgGlint(d, (i - was) * 50); } } } } catch (e) { if (!HSG.err) { HSG.err = 1; console.warn('hud surge', e); } }
    return r; })(hpDraw);
  if (typeof sfxAmmo === 'function') sfxAmmo = (f => function () { const r = f.apply(this, arguments); try { const W = typeof WPAIR !== 'undefined' && WPAIR.on && WPAIR.svg ? WPAIR.svg.querySelector('.main') || WPAIR.svg : document.getElementById('wswap'); if (W) hudSurge(W, 'gain', .8); } catch (e) {} return r; })(sfxAmmo);
  if (typeof perfRow === 'function') for (const [lbl, k, ls] of [['HUD PULSE', 'on', 'santa.hudsurge'], ['HUD BREAK-OFF', 'brk', 'santa.hudbreak']]) { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + (HSG[k] ? 'ON' : 'OFF') + (k === 'on' ? ' (a surge sweeps the glass on a hit / a gain)' : ' (a lost chunk flashes red, breaks off + falls)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HSG[k] = !HSG[k]; try { localStorage.setItem(ls, HSG[k] ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.hsg = { HSG, hit: (n = 3) => { player.hp = Math.max(1, (player.hp ?? HP.max) - n); hpDraw(); }, heal: (n = 3) => hpHeal(n), pulse: (el, k, s) => hudSurge(typeof el === 'string' ? document.getElementById(el) : el, k, s) }; }, 0);

// ================================================================ INTERACT SPOT (Colin, Dec 14: the TALK ring "appears wherever my right thumb last was ... on top of the grenade button")
// FIXED (default): every press-and-hold interact prompt -- the hub NPC TALK ring (12g hubTalkP), PICK UP (05g eqP), RIDE / FLY (bkP, ridePrompt) -- sits at ONE
// spot: the right thumb's natural rest (ISPOT.pref: fractions of the safe area, per orientation), or the NEAREST point to it where the prompt's ring (ISPOT.r
// px + ISPOT.pad) clears every HUD button (grenade, gun, the reload button at its LOW place even while hidden, the bottom bar, the maps / rails / vehicle / camera
// buttons), on the right half, inside the safe area. Recomputed on a resize / rotate and once a second (layout changes), never per frame. Only WHERE the ring
// is drawn: the hold itself (thumb held still anywhere on the right pad, G, the pad's bound button) is unchanged. FOLLOW THUMB = the old (the last touch-down).
var ISPOT = { on: (() => { try { return localStorage.getItem('santa.ispot') !== 'FOLLOW'; } catch (e) { return true; } })(), r: 64, pad: 12, t: 0, xy: null, key: '',
  pref: { P: [.74, .73], L: [.74, .66] }, ids: ['bombbtn', 'wswap', 'arBtn', 'thrring', 'minimap', 'thudmap', 'mapframe', 'hudstack', 'vcbbtn', 'gog', 'hbsum', 'cam', 'bbxbtn', 'pwrail', 'jvExit', 'perfbtn', 'menu'] };
function ispotRects() { const out = [], vis = e => e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  for (const id of ISPOT.ids) { const e = document.getElementById(id); if (!vis(e) || (id === 'arBtn' && RLB.on)) continue; const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) out.push([q.left, q.top, q.right, q.bottom]); }
  if (RLB.on) { const ws = document.getElementById('wswap'), bb = document.getElementById('bombbtn'); const g = ws && ws.getBoundingClientRect(), q = bb && vis(bb) ? bb.getBoundingClientRect() : null;   /* the reload button's LOW place, shown or not */
    if (g && g.width) { const cx = g.left + g.width / 2, top = Math.max(g.bottom, q && q.width ? q.bottom : 0) + RLB.gap; out.push([cx - RLB.S / 2, top, cx + RLB.S / 2, top + RLB.S]); } }
  if (typeof WPAIR !== 'undefined' && WPAIR.svg && WPAIR.svg.style.display !== 'none') for (const sel of ['.main', '.sub']) { const g = WPAIR.svg.querySelector(sel); if (!g || g.style.display === 'none') continue; const q = g.getBoundingClientRect(); if (q.width > 2) out.push([q.left, q.top, q.right, q.bottom]); }   /* the paired gun + its sub circle */
  if (typeof HUDL !== 'undefined' && HUDL.rect && document.body.classList.contains('corebar')) { const h = HUDL.rect; out.push([h.x, h.y, h.x + h.w, h.y + h.h]); }
  return out; }
function ispotCompute() { const W = innerWidth, H = innerHeight, land = W > H, S = typeof SAFE !== 'undefined' ? SAFE : { l: 0, r: 0, t: 0, b: 0 }, R = ISPOT.r + ISPOT.pad;
  const x0 = Math.max(W / 2 + R * .4, S.l + R), x1 = W - S.r - R, y0 = S.t + R, y1 = H - S.b - R, pf = ISPOT.pref[land ? 'L' : 'P'];
  const px = S.l + (W - S.l - S.r) * pf[0], py = S.t + (H - S.t - S.b) * pf[1], rects = ispotRects();
  const free = (x, y) => { for (const q of rects) { const nx = Math.max(q[0], Math.min(x, q[2])), ny = Math.max(q[1], Math.min(y, q[3])); if ((nx - x) ** 2 + (ny - y) ** 2 < R * R) return false; } return true; };
  let best = null, bd = 1e9; for (let y = y0; y <= y1; y += 6) for (let x = x0; x <= x1; x += 6) { const d = (x - px) ** 2 + (y - py) ** 2 * 1.3; if (d < bd && free(x, y)) { bd = d; best = [Math.round(x), Math.round(y)]; } }
  ISPOT.fallback = !best; return best || [Math.round(Math.min(x1, Math.max(x0, px))), Math.round(Math.min(y1, Math.max(y0, py)))]; }
function ispotXY() { const now = performance.now(), key = innerWidth + 'x' + innerHeight; if (!ISPOT.xy || key !== ISPOT.key || now - ISPOT.t > 1000) { ISPOT.key = key; ISPOT.t = now; ISPOT.xy = ispotCompute(); } return ISPOT.xy; }
function ispotApply(el) { if (!ISPOT.on || !el || el.style.display === 'none') return; const sp = ispotXY(); el.style.left = sp[0] + 'px'; el.style.top = sp[1] + 'px'; }
setTimeout(() => {
  if (typeof eqPromptTick === 'function') eqPromptTick = (f => function () { const r = f.apply(this, arguments); try { ispotApply(eqP); } catch (e) {} return r; })(eqPromptTick);
  if (typeof hubTalkTick === 'function') hubTalkTick = (f => function () { const r = f.apply(this, arguments); try { ispotApply(hubTalkP); } catch (e) {} return r; })(hubTalkTick);
  addEventListener('resize', () => { ISPOT.t = 0; });
  if (window.JAX) window.JAX.ispot = { ISPOT, xy: () => { ISPOT.t = 0; return ispotXY(); }, rects: ispotRects }; }, 0);
// ================================================================ FILTER BUTTON (Colin, Dec 14: flip the look filter OFF / ON while playing and see what it costs -- he drops to ~15 fps)
// A small round button top-left, right of the health / power panel, in the camera / music buttons' style (a little TV glyph). TAP = the filter OFF <-> the last
// mode that was on (05zh KL.flt.mode: CRT / PIXEL / TOON / TOON+CRT; first time = TOON). The SAME switch the perf LOOK > FILTER row writes: it saves santa.flt
// and refreshes those rows (VFL.rows), so the menu shows it. The last on-mode: santa.fltlast. A small FPS chip under it (the last second's average, 2 x a
// second, from one rAF counter) to compare on vs off. Hidden in RECORD MODE (html.recmode), FILM (body.film) and the select screens. No filter / shadow /
// backdrop. Perf LOOK: HUD: FILTER BUTTON ON / OFF (default ON).
var FLB = { on: (() => { try { return localStorage.getItem('santa.fltbtn') !== '0'; } catch (e) { return true; } })(), last: (() => { try { return localStorage.getItem('santa.fltlast') || ''; } catch (e) { return ''; } })(), fr: 0, t0: 0, fps: 0, n: 0 };
function flbMode() { return typeof KL !== 'undefined' && KL.flt ? KL.flt.mode : 'OFF'; }
function flbSet(mode) { if (typeof KL === 'undefined' || !KL.flt) return; const F = KL.flt; if (F.mode !== 'OFF') { FLB.last = F.mode; try { localStorage.setItem('santa.fltlast', F.mode); } catch (e) {} }
  F.mode = mode; try { localStorage.setItem('santa.flt', mode); } catch (e) {} try { if (typeof VFL !== 'undefined') for (const f of VFL.rows) f(); } catch (e) {} FLB.n++; flbUI(); }
function flbToggle() { const m = flbMode(); flbSet(m === 'OFF' ? (FLB.last && FLB.last !== 'OFF' ? FLB.last : 'TOON') : 'OFF'); try { sfxSet('ui', .45, 1.1, 1.2); } catch (e) {} }
{ const b = document.createElement('div'); b.id = 'fltbtn'; b.setAttribute('role', 'button');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="6" width="18" height="12.5" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 2.8 12 6l3.5-3.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M6.5 10h11M6.5 12.4h11M6.5 14.8h11" stroke="currentColor" stroke-width="1" opacity=".55"/><path class="x" d="M5 20.5 19 4" stroke="#ff6a8a" stroke-width="2" stroke-linecap="round"/></svg><small></small>';
  const fps = document.createElement('div'); fps.id = 'fltfps';
  const st = document.createElement('style'); st.textContent = '#fltbtn { position: fixed; z-index: 7; width: 40px; height: 40px; border-radius: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center;'
    + ' background: rgba(10,14,10,.22); border: 1px solid rgba(255,255,255,.22); color: rgba(255,255,255,.7); touch-action: none; box-sizing: border-box; opacity: var(--hudop, .85); }'
    + ' #fltbtn small { font: 800 6.5px/1 system-ui, sans-serif; letter-spacing: .08em; margin-top: 1px; } #fltbtn.on { border-color: rgba(54,244,255,.75); color: #bff; background: rgba(54,244,255,.2); } #fltbtn:not(.on) .x { display: inline; } #fltbtn.on .x { display: none; }'
    + ' #fltfps { position: fixed; z-index: 7; font: 800 10px/1.15 system-ui, sans-serif; color: #dff; background: rgba(5,8,14,.55); border-radius: 6px; padding: 3px 4px; pointer-events: none; white-space: nowrap; text-align: center; transform: translateX(-50%); }'
    + ' #fltfps span { font-size: 7px; letter-spacing: .06em; opacity: .8; }'
    + ' html.recmode #fltbtn, html.recmode #fltfps, body.film #fltbtn, body.film #fltfps, body.selecting #fltbtn, body.selecting #fltfps, body.noflb #fltbtn, body.noflb #fltfps { display: none !important; }';
  document.head.appendChild(st); document.body.appendChild(b); document.body.appendChild(fps); FLB.btn = b; FLB.fpsEl = fps;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} flbToggle(); });
  for (const ev of ['pointerup', 'click', 'touchstart', 'touchend']) b.addEventListener(ev, e => { e.stopPropagation(); if (e.cancelable && ev !== 'click') e.preventDefault(); }, { passive: false }); }
function flbUI() { const b = FLB.btn; if (!b) return; const m = flbMode(), on = m !== 'OFF'; b.classList.toggle('on', on); const t = on ? m.replace('TOON+CRT', 'T+CRT') + (/CRT/.test(m) && KL.flt && !KL.flt.curve ? ' FLAT' : '') : 'OFF';   /* CRT CURVE OFF shows as CRT FLAT */ const sm = b.querySelector('small'); if (sm.textContent !== t) sm.textContent = t;
  b.setAttribute('aria-label', 'look filter ' + (on ? m : 'off')); }
function flbPlace() { const b = FLB.btn, f = FLB.fpsEl; if (!b) return; document.body.classList.toggle('noflb', !FLB.on); if (!FLB.on) return;
  const hs = document.getElementById('hudstack'), r = hs && getComputedStyle(hs).display !== 'none' ? hs.getBoundingClientRect() : null, S = typeof SAFE !== 'undefined' ? SAFE : { l: 0, t: 0 };
  let x = r && r.width ? r.right + 8 : S.l + 14, y = r && r.width ? r.top + 4 : S.t + 60;
  const mm = document.getElementById('thudmap') || document.getElementById('minimap'), q = mm && getComputedStyle(mm).display !== 'none' ? mm.getBoundingClientRect() : null;
  if (q && q.width && x + 40 > q.left - 6 && y < q.bottom) { x = r ? r.left + 8 : S.l + 14; y = (r ? r.bottom : S.t + 60) + 8; }   /* no room between the panel and the map: under the panel */
  b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px'; f.style.left = Math.round(x + 20) + 'px'; f.style.top = Math.round(y + 44) + 'px'; }   /* (centred under it: two short lines, clear of the map) */
{ let last = performance.now(), frames = 0; const loop = now => { frames++; if (now - last >= 500) { FLB.fps = frames * 1000 / (now - last); frames = 0; last = now;
      if (FLB.on && FLB.fpsEl && getComputedStyle(FLB.fpsEl).display !== 'none') { const h = Math.round(FLB.fps) + ' fps<br><span>' + (flbMode() === 'OFF' ? 'no filter' : flbMode()) + '</span>'; if (FLB.fpsEl.innerHTML !== h) FLB.fpsEl.innerHTML = h; } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
setTimeout(() => { flbUI(); flbPlace(); setInterval(() => { try { flbPlace(); flbUI(); } catch (e) {} }, 700); addEventListener('resize', () => setTimeout(flbPlace, 60));
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'HUD: FILTER BUTTON: ' + (FLB.on ? 'ON (top left: tap = the look filter off / on, + an fps chip)' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FLB.on = !FLB.on; try { localStorage.setItem('santa.fltbtn', FLB.on ? '1' : '0'); } catch (er) {} flbPlace(); l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.flb = { FLB, toggle: flbToggle, mode: flbMode }; }, 0);
// ================================================================ HUD LAYOUT RULE (Colin, on 2066 territory: "No UI or HUD elements should overlap. The winning bar should definitely
// not be drawn in the centre of the screen ... Why would there be two maps?"). HLAY: a HUD panel REGISTERS (hlayReg: its elements, an anchor, a search region,
// a priority); every HLAY.ms + on a resize the solver places each visible panel, in priority order, at the free spot NEAREST its anchor (top-left corner,
// HLAY.step px grid, the y distance weighted HLAY.wy) clear of every fixed HUD button / frame (hlayObst: the health panel + weapon label, the map frame, gun /
// grenade / reload (its LOW place), the paired gun circles, the bottom bar, camera / music / rail / vehicle buttons, the mode label) and of the panels already placed,
// inside the safe area -- portrait and landscape alike. Registered here: the territory / cube-paint SCORE BAR (12h #terpill + its colour strip, slimmed;
// top centre in the HUD's top band, else just under it, centred; the mode label FOLDS into it as a small tag) and the FILTER button + its fps chip (one group).
// ONE MAP: territory's tile board is drawn INTO the square minimap as its ground layer (a secMapFill wrap: world-space tiles, team colours) and its own panel
// is hidden; cube paint's 3-D trackball cube (or its FLAT net) takes the minimap's SLOT (the map hidden under its frame), not a second place. ONE FPS: with
// the filter button showing, its chip is the fps readout and the debug fps mini-pill hides. Perf LOOK: HUD LAYOUT RULE ON / OFF (OFF = the old placements).
var HLAY = { on: (() => { try { return localStorage.getItem('santa.hlay') !== '0'; } catch (e) { return true; } })(), ms: 300, step: 2, wy: 3, pad: 2, regs: [], placed: [], n: 0 };
const hlayVis = e => !!e && e.isConnected && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 2;
function hlayReg(R) { HLAY.regs = HLAY.regs.filter(r => r.id !== R.id); HLAY.regs.push(R); HLAY.regs.sort((a, b) => a.prio - b.prio); }
function hlayObst() { const out = [], add = (e, tag) => { if (!hlayVis(e)) return; const q = e.getBoundingClientRect(); out.push([q.left, q.top, q.right, q.bottom, tag]); };
  for (const id of ['hudstack', 'wpnlabel', 'thudmap', 'mapframe', 'mappill', 'wswap', 'bombbtn', 'thrring', 'cam', 'bbxbtn', 'gog', 'hbsum', 'vcbbtn', 'skbtn', 'jvExit', 'shieldbar']) add(document.getElementById(id), id);
  { const m = document.getElementById('minimap'); if (hlayVis(m) && !document.body.classList.contains('cpslot')) add(m, 'minimap'); }
  { const pr = document.getElementById('pwrail'); if (pr && pr.getBoundingClientRect().width > 10) add(pr, 'pwrail'); }
  { const sl = document.getElementById('sblabel'); if (!document.body.classList.contains('hlfold')) add(sl, 'sblabel'); }
  if (typeof CPM !== 'undefined' && CPM.el && document.body.classList.contains('cpslot')) add(CPM.el, 'cube');
  if (typeof RLB !== 'undefined' && RLB.on) { const ws = document.getElementById('wswap'), bb = document.getElementById('bombbtn'), g = ws && ws.getBoundingClientRect(), q = bb && hlayVis(bb) ? bb.getBoundingClientRect() : null;
    if (g && g.width) { const cx = g.left + g.width / 2, top = Math.max(g.bottom, q && q.width ? q.bottom : 0) + RLB.gap; out.push([cx - RLB.S / 2, top, cx + RLB.S / 2, top + RLB.S, 'reload']); } }
  if (typeof WPAIR !== 'undefined' && WPAIR.svg && WPAIR.svg.style.display !== 'none') for (const sel of ['.main', '.sub']) { const g = WPAIR.svg.querySelector(sel); if (g && g.style.display !== 'none') { const q = g.getBoundingClientRect(); if (q.width > 2) out.push([q.left, q.top, q.right, q.bottom, 'wpair' + sel]); } }
  if (typeof HUDL !== 'undefined' && HUDL.rect && document.body.classList.contains('corebar')) { const h = HUDL.rect; out.push([h.x, h.y, h.x + h.w, h.y + h.h, 'corebar']); }
  return out; }
function hlaySolve(w, h, anchor, region, obst) { const P = HLAY.pad, hit = (x, y) => { let a = 0; for (const q of obst) { const ix = Math.min(x + w, q[2] + P) - Math.max(x, q[0] - P), iy = Math.min(y + h, q[3] + P) - Math.max(y, q[1] - P); if (ix > 0 && iy > 0) a += ix * iy; } return a; };
  let best = null, bd = 1e18, low = null, la = 1e18; const st = HLAY.step, al = (v0, a) => v0 + (((Math.round(a) - v0) % st) + st) % st, [rx0, ry0, x1, y1] = region, x0 = al(rx0, anchor[0]), y0 = al(ry0, anchor[1]);   /* the grid runs THROUGH the anchor: a panel that fits there lands exactly there */
  const XS = [], YS = []; for (let x = x0; x <= x1 - w; x += st) XS.push(x); for (let y = y0; y <= y1 - h; y += st) YS.push(y);
  for (const q of obst) { for (const x of [q[2] + P, q[0] - P - w]) if (x >= rx0 && x <= x1 - w) XS.push(Math.round(x)); for (const y of [q[3] + P, q[1] - P - h]) if (y >= ry0 && y <= y1 - h) YS.push(Math.round(y)); }   /* + flush against every edge: exact fits */
  for (const y of YS) for (const x of XS) { const d = (x - anchor[0]) ** 2 + HLAY.wy * (y - anchor[1]) ** 2, a = hit(x, y);
    if (a === 0 && d < bd) { bd = d; best = [x, y]; } else if (a > 0 && (a < la || (a === la && d < (low ? (low[0] - anchor[0]) ** 2 + HLAY.wy * (low[1] - anchor[1]) ** 2 : 1e18)))) { la = a; low = [x, y]; } }
  return best ? { xy: best, ok: true } : { xy: low || [Math.max(x0, Math.min(x1 - w, anchor[0])), Math.max(y0, Math.min(y1 - h, anchor[1]))], ok: false }; }
function hlayRun() { if (!HLAY.on) return; document.body.classList.toggle('hlfold', hlayVis(document.getElementById('terpill')) && !!hlayModeName());   /* (decided first: the label folds into the score bar only while it shows) */
  const W = innerWidth, H = innerHeight, S = typeof SAFE !== 'undefined' ? SAFE : { l: 0, r: 0, t: 0, b: 0 }, obst = hlayObst(); HLAY.placed = []; HLAY.n++;
  for (const R of HLAY.regs) { let vis = false; try { vis = R.vis(); } catch (e) {} if (!vis) continue; const [w, h] = R.size(), ctx = { W, H, S, obst }; const a = R.anchor(ctx, w, h), rg = R.region(ctx, w, h);
    const res = hlaySolve(w, h, a, rg, obst); R.apply(res.xy[0], res.xy[1], w, h); const rect = [res.xy[0], res.xy[1], res.xy[0] + w, res.xy[1] + h, R.id]; obst.push(rect); HLAY.placed.push({ id: R.id, rect: rect.slice(0, 4).map(Math.round), ok: res.ok }); } }
/* ---- the SCORE BAR (territory + cube paint): 12h #terpill + whichever colour strip shows, slimmed + stacked as one panel */
{ const st = document.createElement('style'); st.textContent = 'body.hlay #terpill { padding: 2px 8px !important; gap: 4px !important; font-size: 10px !important; border-radius: 10px !important; }'
    + ' body.hlay #terpill b { font-size: 11px !important; min-width: 32px !important; } body.hlay #terpill i { padding: 1px 4px !important; } body.hlay #terpill i s { width: 7px !important; height: 7px !important; }'
    + ' body.hlay #terpill::before { content: attr(data-mode); font: 800 7px/1 system-ui, sans-serif; letter-spacing: .14em; opacity: .7; margin-right: 2px; } body.hlfold #sblabel { display: none !important; }'
    + ' body.hlay .terstrip { height: 3px !important; border-radius: 2px !important; border: 0 !important; } body.cpslot #minimap { visibility: hidden !important; }';
  document.head.appendChild(st); }
function hlayStrip() { const s = []; if (typeof TER !== 'undefined' && TER.hud && TER.hud.bar) s.push(TER.hud.bar); if (typeof CP !== 'undefined' && CP.hud && CP.hud.bar) s.push(CP.hud.bar); const v = s.find(hlayVis); for (const e of s) e.classList.add('terstrip'); return v || null; }
function hlayModeName() { const sl = document.getElementById('sblabel'); if (!sl) return ''; let t = ''; for (const n of sl.childNodes) if (n.nodeType === 3 || (n.tagName && n.tagName !== 'I')) t += ' ' + n.textContent; return t.trim().replace(/\s+/g, ' ').split(' ').slice(0, 2).join(' ').toUpperCase(); }
hlayReg({ id: 'score', prio: 2, vis: () => hlayVis(document.getElementById('terpill')),
  size: () => { const p = document.getElementById('terpill'), q = p.getBoundingClientRect(), s = hlayStrip(); return [Math.ceil(q.width), Math.ceil(q.height) + (s ? 3 : 0)]; },
  anchor: (c, w) => [Math.round(c.W / 2 - w / 2), c.S.t + 3], region: (c, w) => [c.S.l + 4, c.S.t + 2, c.W - c.S.r - 4, Math.round(c.H * .45)],
  apply: (x, y, w, h) => { const p = document.getElementById('terpill'), s = hlayStrip(), m = hlayModeName(); if (p.dataset.mode !== m) p.dataset.mode = m;
    Object.assign(p.style, { left: x + 'px', top: y + 'px', transform: 'none', right: 'auto' }); if (s) Object.assign(s.style, { left: x + 'px', top: (y + h - 3) + 'px', width: w + 'px', transform: 'none' }); } });
/* ---- THE FPS PILL (his, on 2067: "bring it back where it used to be"): the debug fps mini-pill (08 FPSC, tap = the debug panel) registered FIRST, anchored at
   its old spot (right-aligned under the map frame); the solver keeps it off the gun / grenade and the score bar keeps off it */
hlayReg({ id: 'fps', prio: 0, vis: () => typeof FPSC !== 'undefined' && FPSC.mini && FPSC.el && hlayVis(FPSC.el) && !(typeof HUDC !== 'undefined' && HUDC.on),
  size: () => { const q = FPSC.el.getBoundingClientRect(); return [Math.ceil(q.width), Math.ceil(q.height)]; },
  anchor: (c, w) => { const m = document.getElementById('thudmap') || document.getElementById('minimap'), q = hlayVis(m) ? m.getBoundingClientRect() : null; return q ? [Math.round(q.right - w), Math.round(q.bottom + 4)] : [c.W - c.S.r - 8 - w, c.S.t + 100]; },
  region: c => [Math.round(c.W * .45), c.S.t + 2, c.W - c.S.r - 2, Math.round(c.H * .6)],
  apply: (x, y, w) => { HLAY.fps = [Math.round(innerWidth - x - w), y]; FPSC.el.style.setProperty('--fpsT', y + 'px'); FPSC.el.style.setProperty('--fpsR', HLAY.fps[0] + 'px'); } });
/* ---- the FILTER button: (his, on 2067: "it sits in the middle of the top ... intrusive") one more button in the LEFT group with the CAMERA + MUSIC buttons,
   their size + look, in line with them (right of MUSIC, or of the camera when music is hidden); no fps of its own (the old fps pill on the right is the readout) */
function hlayLeftRef() { for (const id of ['bbxbtn', 'cam']) { const e = document.getElementById(id); if (hlayVis(e)) return e; } return null; }
function hlayFltSize() { const r = hlayLeftRef(); if (!r) return [40, 40]; const q = r.getBoundingClientRect(); const s = Math.round(Math.max(36, Math.min(52, Math.max(q.width, q.height)))); return [r.id === 'bbxbtn' ? Math.round(q.width) : s, Math.round(q.height)]; }
hlayReg({ id: 'filter', prio: 1, vis: () => typeof FLB !== 'undefined' && FLB.on && hlayVis(FLB.btn), size: () => hlayFltSize(),
  anchor: (c, w, h) => { const r = hlayLeftRef(); if (!r) return [c.S.l + 14, Math.round(c.H * .3)]; const q = r.getBoundingClientRect(); return [Math.round(q.right + 10), Math.round(q.top + q.height / 2 - h / 2)]; },
  region: c => [c.S.l + 4, c.S.t + 2, Math.round(c.W * .5), c.H - c.S.b - 2],
  apply: (x, y, w, h) => { const b = FLB.btn, r = hlayLeftRef(); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px';
    if (r) { const cs = getComputedStyle(r); if (b.dataset.look !== r.id + cs.borderRadius + cs.backgroundColor + cs.borderTopColor) { b.dataset.look = r.id + cs.borderRadius + cs.backgroundColor + cs.borderTopColor;
        Object.assign(b.style, { borderRadius: cs.borderRadius, backgroundColor: cs.backgroundColor, border: cs.borderTopWidth + ' solid ' + cs.borderTopColor, boxShadow: cs.boxShadow }); } } } });
{ const st = document.createElement('style'); st.textContent = 'body.hlay #fltfps { display: none !important; } body.hlay #fltbtn.on { background-color: rgba(54,244,255,.22) !important; border-color: rgba(54,244,255,.75) !important; }'; document.head.appendChild(st); }
setTimeout(() => {
  /* the filter button: the solver places it while the rule is on (flbPlace keeps the old spot for OFF) */
  if (typeof flbPlace === 'function') flbPlace = (f => function () { if (HLAY.on && FLB.on) { document.body.classList.toggle('noflb', false); return; } return f.apply(this, arguments); })(flbPlace);
  /* ONE MAP, territory: the tiles as the minimap's ground (world space, under the dots); 12h's own tile panel hidden */
  if (typeof secMapFill === 'function') secMapFill = (f => function (g) { const r = f.apply(this, arguments); try { if (HLAY.on && typeof TER !== 'undefined' && TER.on && TER.st === 'play' && TER.own) { const N = TER.N, t = TER.tile, x0 = terCX() - TER.half, z0 = terCZ() - TER.half;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!terOnBoard(i, j)) continue; const o = terOwner(i, j); g.fillStyle = o >= 0 ? terHex(o) : 'rgba(150,150,180,1)'; g.globalAlpha = o >= 0 ? .62 : .14; g.fillRect(x0 + i * t + .25, z0 + j * t + .25, t - .5, t - .5); } g.globalAlpha = 1; } } catch (e) {} return r; })(secMapFill);
  if (typeof terBarMap === 'function') terBarMap = (f => function () { const r = f.apply(this, arguments); try { if (HLAY.on && TER.hud && TER.hud.map) TER.hud.map.style.display = 'none'; } catch (e) {} return r; })(terBarMap);
  /* ONE MAP, cube paint: the trackball cube (or the FLAT net) in the minimap's slot, the minimap hidden under its frame */
  if (typeof cpMapTick === 'function') cpMapTick = (f => function (dt, show) { const r = f.apply(this, arguments); try { hlayCubeSlot(show); } catch (e) {} return r; })(cpMapTick);
  /* (his, on 2067) ONE FPS = the old fps pill on the right again (tap it = the debug panel); the filter button has no fps of its own */
  setInterval(() => { try { document.body.classList.toggle('hlay', HLAY.on); if (!HLAY.on) document.body.classList.remove('hlfold'); hlayRun(); } catch (e) { if (!HLAY.err) { HLAY.err = 1; console.warn('hud layout', e); } } }, HLAY.ms);
  addEventListener('resize', () => setTimeout(() => { try { hlayRun(); } catch (e) {} }, 80));
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'HUD LAYOUT RULE: ' + (HLAY.on ? 'ON (panels register + get placed clear of every HUD button; one map, one fps)' : 'OFF (the old placements)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HLAY.on = !HLAY.on; try { localStorage.setItem('santa.hlay', HLAY.on ? '1' : '0'); } catch (er) {} if (!HLAY.on) { document.body.classList.remove('hlay', 'hlfold', 'cpslot'); try { flbPlace(); } catch (er) {} } l(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.hlay = { HLAY, run: hlayRun, obst: hlayObst, reg: hlayReg }; }, 0);
function hlayCubeSlot(show) { const on = HLAY.on && show && typeof CPM !== 'undefined'; const slotEl = document.getElementById('minimap'), fr = document.getElementById('thudmap');
  const cube = CPM.el, flat = typeof CP !== 'undefined' && CP.hud && CP.hud.map, act = CPM.mode === '3D' ? cube : flat; document.body.classList.toggle('cpslot', !!(on && act));
  if (!on || !act) return; const q = (slotEl && slotEl.getBoundingClientRect().width > 4 ? slotEl : fr || slotEl).getBoundingClientRect(); if (!q || !q.width) return;
  const s = Math.round(Math.min(q.width, q.height) * (CPM.mode === '3D' ? 1.05 : 1)), w = CPM.mode === '3D' ? s : Math.round(Math.min(q.width, q.height * 4 / 3)), h = CPM.mode === '3D' ? s : Math.round(w * .75);
  Object.assign(act.style, { left: Math.round(q.left + q.width / 2 - w / 2) + 'px', top: Math.round(q.top + q.height / 2 - h / 2) + 'px', right: 'auto', width: w + 'px', height: h + 'px' }); }
