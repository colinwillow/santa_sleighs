// ---------------------------------------------------------------- SANTA (lane F, slice b): THE COZY ROOM -- what he finds at the bottom of the chimney.
// His ask (DESIGN.md "COZY INTERIORS + TIPTOE"): warm and magical, not neon. A real fire that flickers and lights the room, stockings on the mantel, a lit
// tree with presents under it, string lights, milk + cookies on a little table, an armchair + a rug, snow falling outside the windows; stairs up to a
// landing (for the kids, slice c). The house shell (05zz_chimney: walls / floor / ceiling colliders, the chimney breast, the flue) is separate, so lane G's
// fracture house can take its place later.
// LIGHT WITHOUT LIGHTS: a new scene light would recompile every lit material (the engine keeps the light COUNT fixed), so the room is unlit materials with
// the light BAKED into vertex colours: the fire, the tree, the string lights and the cold windows, each a soft falloff with a wrapped n.l, over a warm
// ambient. The whole bake breathes with the fire (one colour multiplier a frame). Glows are additive sprites; bulbs are instanced and twinkle.
// One merged mesh per material: ~14 draws for the whole room. chimDress(G, O, list) is called by chimRoom; chimRoomTick(dt) by chimPre while the pocket shows.
const CRM = { t: 0, flick: 1, mats: [], bulbs: [], glows: [], flames: null, snow: [], twT: 0, err: 0, n: 0 };
/* the baked lights (room local): position, colour, strength, reach (m) */
const CRL = [
  { p: [0, .7, -4.6], c: [1, .5, .18], k: 3.0, r: 4.2 },
  { p: [4.6, 2.2, -3.2], c: [1, .78, .45], k: 1.1, r: 2.6 },
  { p: [-3.2, 5.8, 0], c: [1, .72, .42], k: .55, r: 4.5 }, { p: [3.2, 5.8, 3], c: [1, .72, .42], k: .55, r: 4.5 },
  { p: [-6.9, 2.1, 0], c: [.4, .5, .9], k: .5, r: 2.2 }, { p: [-6.9, 2.1, 3.8], c: [.4, .5, .9], k: .5, r: 2.2 }, { p: [6.9, 2.1, 1.4], c: [.4, .5, .9], k: .5, r: 2.2 }];
const CRA = [.2, .13, .1];
const _crV = new THREE.Vector3(), _crN = new THREE.Vector3(), _crC = new THREE.Color();
/* bake one geometry (already in room space) into vertex colours: base colour x (ambient + the lights); glow = self-lit share (bulbs, flames, ornaments) */
function crBake(g, hex, glow = 0) { g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, n = P.count, col = new Float32Array(n * 3); _crC.set(hex);
  for (let i = 0; i < n; i++) { _crV.fromBufferAttribute(P, i); _crN.fromBufferAttribute(N, i); let r = CRA[0], gg = CRA[1], b = CRA[2];
    for (const L of CRL) { const dx = L.p[0] - _crV.x, dy = L.p[1] - _crV.y, dz = L.p[2] - _crV.z, d = Math.hypot(dx, dy, dz) + 1e-3, ndl = Math.max(0, (_crN.x * dx + _crN.y * dy + _crN.z * dz) / d) * .7 + .3, a = L.k * ndl / (1 + (d / L.r) * (d / L.r));
      r += L.c[0] * a; gg += L.c[1] * a; b += L.c[2] * a; }
    const lo = .78 + .22 * Math.min(1, _crV.y / 1.2);
    col[i * 3] = Math.min(1.6, _crC.r * (r * lo * (1 - glow) + glow * 1.3)); col[i * 3 + 1] = Math.min(1.6, _crC.g * (gg * lo * (1 - glow) + glow * 1.3)); col[i * 3 + 2] = Math.min(1.6, _crC.b * (b * lo * (1 - glow) + glow * 1.3)); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; }
/* a parts list per material: put(key, geometry, colour, matrix-ish placement, glow) -> merged + baked at the end */
function crKit() { const K = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const put = (key, geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, glow = 0, sx = 1, sy = 1, sz = 1) => { m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)); const g = crBake(geo.clone().applyMatrix4(m4), hex, glow); if (key === 'brick') crUvW(g, 1.1); (K[key] || (K[key] = [])).push(g); };
  return { K, put }; }
/* planar uv from room-space position (by the face's axis): the brick keeps its size on any box */
function crUvW(g, sc) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (ay > ax && ay > az) U.setXY(i, x / sc, z / sc); else if (ax > az) U.setXY(i, z / sc, y / sc); else U.setXY(i, x / sc, y / sc); } U.needsUpdate = true; }
function crBox(put, key, hex, x0, y0, z0, x1, y1, z1, glow = 0) { put(key, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), hex, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, glow); }
/* painted maps (canvas: no files to load) -- the wallpaper, the floorboards, the rug, a soft glow dot */
function crCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function crMaps() { if (CRM.maps) return CRM.maps; const M = CRM.maps = {};
  M.paper = crCanvas(256, 256, (x, w, h) => { x.fillStyle = '#1f3d33'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(255,215,150,.07)'; x.fillRect(i * 64 + 26, 0, 12, h); x.fillStyle = 'rgba(0,10,5,.25)'; x.fillRect(i * 64 + 2, 0, 3, h); }
    x.fillStyle = 'rgba(232,190,110,.42)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 64 + 32 + 32 * ((j % 2) ? 1 : 0), cy = j * 64 + 32; x.beginPath(); for (let a = 0; a < 8; a++) { const r = a % 2 ? 4 : 11, A = a / 8 * Math.PI * 2; x.lineTo(cx % w + Math.sin(A) * r, cy + Math.cos(A) * r); } x.fill(); } });
  M.wood = crCanvas(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { const l = 32 + (i * 37 % 23); x.fillStyle = `rgb(${120 + l},${78 + l * .5},${40 + l * .25})`; x.fillRect(0, i * 32, w, 32); x.fillStyle = 'rgba(30,12,4,.55)'; x.fillRect(0, i * 32, w, 2); x.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32);
      x.strokeStyle = 'rgba(60,28,10,.25)'; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(0, i * 32 + 6 + k * 5); x.bezierCurveTo(80, i * 32 + 4 + k * 5, 160, i * 32 + 9 + k * 5, 256, i * 32 + 6 + k * 5); x.stroke(); } } });
  M.rug = crCanvas(256, 256, (x, w, h) => { x.fillStyle = '#5a0f14'; x.fillRect(0, 0, w, h); for (const [r, c] of [[124, '#1f4a2a'], [112, '#d8b25a'], [104, '#7a1218'], [70, '#1f4a2a'], [64, '#d8b25a'], [58, '#8e1a20']]) { x.fillStyle = c; x.beginPath(); x.ellipse(128, 128, r, r, 0, 0, 7); x.fill(); }
    x.fillStyle = '#f2e2b0'; for (let a = 0; a < 16; a++) { const A = a / 16 * Math.PI * 2; x.beginPath(); x.arc(128 + Math.sin(A) * 88, 128 + Math.cos(A) * 88, 5, 0, 7); x.fill(); } });
  M.dot = crCanvas(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  M.dot.wrapS = M.dot.wrapT = THREE.ClampToEdgeWrapping; return M; }
function crMat(map, o) { const m = new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true, map: map || null, fog: false }, o || {})); m.userData.crBase = 1; m.userData.k0 = m.color.r; CRM.mats.push(m); return m; }
/* the fire: three crossed planes of a scrolling-noise flame (additive), its uT ticked */
function crFlameMat() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, uniforms: { uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying float vS; attribute float aSeed; void main(){ vUv = uv; vS = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uT; varying vec2 vUv; varying float vS;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ vec2 p = vUv; float t = uT * 2.3 + vS * 7.0; float q = n(p * vec2(4.0, 3.0) - vec2(0.0, t)) * .6 + n(p * vec2(9.0, 6.0) - vec2(0.0, t * 1.7)) * .4;
      float w = (1.0 - p.y) * .42 + .03; float dx = abs(p.x - .5 + (q - .5) * .28 * p.y); float a = smoothstep(w, w * .25, dx) * smoothstep(0.0, .08, p.y) * (1.0 - smoothstep(.45, 1.0, p.y + q * .35));
      if (a < .01) discard; vec3 c = mix(vec3(1.0, .28, .04), vec3(1.0, .86, .45), clamp(a * a * 1.4 - p.y * .3, 0.0, 1.0)); gl_FragColor = vec4(c * (.7 + a), a * .9); }` }); }
/* a window: the snowy night outside (a painted gradient, roof silhouettes with warm windows far off, three layers of falling snow) */
function crSnowMat() { return new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uT; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float snow(vec2 uv, float sc, float sp, float sz){ vec2 p = uv * sc; p.y += uT * sp; p.x += sin(p.y * .7 + uT * .6) * .35; vec2 c = floor(p), f = fract(p) - .5; float r = h(c); vec2 o = vec2(h(c + 3.1), h(c + 7.7)) - .5; return r > .55 ? smoothstep(sz, sz * .3, length(f - o * .6)) : 0.0; }
    void main(){ vec2 uv = vUv; vec3 sky = mix(vec3(.05, .07, .17), vec3(.16, .2, .38), uv.y); sky += vec3(.25, .22, .3) * exp(-pow((uv.y - .25) * 4.0, 2.0)) * .25;
      float hx = floor(uv.x * 5.0), roof = .18 + .1 * h(vec2(hx, 1.0)) + .07 * (1.0 - abs(fract(uv.x * 5.0) - .5) * 2.0) * step(.5, h(vec2(hx, 2.0)));
      vec3 c = uv.y < roof ? vec3(.06, .05, .08) : sky; if (uv.y < roof && uv.y > roof - .015) c = vec3(.75, .8, .95);
      vec2 wc = vec2(fract(uv.x * 15.0), fract(uv.y * 30.0)); if (uv.y < roof - .04 && wc.x > .35 && wc.x < .65 && wc.y > .3 && wc.y < .7 && h(floor(vec2(uv.x * 15.0, uv.y * 30.0))) > .72) c = vec3(1.0, .72, .32);
      if (uv.y < .1) c = mix(vec3(.62, .68, .85), vec3(.8, .85, .98), uv.y * 10.0);
      float s = snow(uv, 9.0, .25, .09) * .55 + snow(uv + 3.0, 15.0, .45, .11) * .7 + snow(uv + 7.0, 6.0, .7, .07); c = mix(c, vec3(.95, .97, 1.0), clamp(s, 0.0, 1.0));
      gl_FragColor = vec4(c, 1.0); }` }); }
function crGlow(G, x, y, z, s, hex, a = .8) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: crMaps().dot, color: hex, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  m.position.set(x, y, z); m.scale.set(s, s, 1); G.add(m); CRM.glows.push({ m, s, a, ph: Math.random() * 6 }); return m; }
/* string-light bulbs: one instanced mesh, each bulb its own colour, a few twinkle at a time */
const CRB = [0xff3a2a, 0xffd24a, 0x3aff6a, 0x4aa8ff, 0xff7ad0, 0xfff2cc];
function crBulbs(G, pts, size = .06, pal = CRB) { const I = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), pts.length), m4 = new THREE.Matrix4();
  pts.forEach((p, i) => { I.setMatrixAt(i, m4.makeTranslation(p[0], p[1], p[2])); I.setColorAt(i, new THREE.Color(pal[i % pal.length]).multiplyScalar(1.6)); }); I.instanceColor.needsUpdate = true; G.add(I);
  CRM.bulbs.push({ I, base: pts.map((p, i) => pal[i % pal.length]) }); return I; }
/* a sagging string of bulbs from a to b */
function crSag(a, b, n, sag) { const L = []; for (let i = 0; i <= n; i++) { const u = i / n; L.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]); } return L; }
function chimDress(G, O, list) { const R = CHMR, { K, put } = crKit(), M = crMaps(), box = (k, hex, x0, y0, z0, x1, y1, z1, gl) => crBox(put, k, hex, x0, y0, z0, x1, y1, z1, gl);
  const W = R.x1 - R.x0, D = R.z1 - R.z0, cz = (R.z0 + R.z1) / 2, WN = 1.1;
  /* ---- the shell: wallpaper above a wood wainscot, a crown moulding, ceiling beams; floorboards. Planes face in (a camera outside looks straight in). */
  const wallP = (x0, z0, x1, z1, ry) => { const w = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, R.h - WN, Math.ceil(w), 6), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.6, uv.getY(i) * (R.h - WN) / 1.6);
    put('paper', g, 0xffffff, (x0 + x1) / 2, WN + (R.h - WN) / 2, (z0 + z1) / 2, 0, ry);
    const p2 = new THREE.PlaneGeometry(w, WN, Math.ceil(w), 2), u2 = p2.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setXY(i, u2.getY(i) * .6, u2.getX(i) * w / 2.2); put('wood', p2, 0x7a5030, (x0 + x1) / 2, WN / 2, (z0 + z1) / 2, 0, ry); };
  wallP(R.x0, R.z0, R.x1, R.z0, 0); wallP(R.x1, R.z1, R.x0, R.z1, Math.PI); wallP(R.x0, R.z1, R.x0, R.z0, Math.PI / 2); wallP(R.x1, R.z0, R.x1, R.z1, -Math.PI / 2);
  { const g = new THREE.PlaneGeometry(W, D, 14, 12), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 2.4, uv.getY(i) * D / 2.4); put('wood', g, 0xd8a870, 0, .004, cz, -Math.PI / 2); }
  for (const [x0, x1, z0, z1] of [[R.x0, R.x1, -4.4, R.z1], [R.x0, -1.8, R.z0, -4.4], [1.8, R.x1, R.z0, -4.4]]) put('flat', new THREE.PlaneGeometry(x1 - x0, z1 - z0, 6, 6), 0x6a3a26, (x0 + x1) / 2, R.h, (z0 + z1) / 2, Math.PI / 2);
  for (const z of [-2.2, 1.2, 4.4]) box('flat', 0x3a1c0c, R.x0, R.h - .3, z - .14, R.x1, R.h, z + .14);
  for (const [x0, z0, x1, z1] of [[R.x0, R.z0, R.x1, R.z0 + .08], [R.x0, R.z1 - .08, R.x1, R.z1], [R.x0, R.z0, R.x0 + .08, R.z1], [R.x1 - .08, R.z0, R.x1, R.z1]]) { box('flat', 0xd8b25a, x0, R.h - .5, z0, x1, R.h - .4, z1); box('flat', 0x5a2e14, x0, WN - .04, z0 - .02, x1, WN + .06, z1 + .02); box('flat', 0x3a1c0c, x0, 0, z0, x1, .16, z1); }
  /* ---- the fireplace: brick breast (the shell's colliders), a stone surround, the mantel, a hearth; logs, embers, the fire */
  for (const [x0, x1, y0, y1, z0, z1] of [[-1.8, -1.1, 0, R.h, R.z0, -4.4], [1.1, 1.8, 0, R.h, R.z0, -4.4], [-1.1, 1.1, 0, R.h, R.z0, -5.6], [-1.1, 1.1, 2, R.h, -4.7, -4.4], [-1.1, -.6, 2, R.h, -5.6, -4.7], [.6, 1.1, 2, R.h, -5.6, -4.7]])
    box('brick', 0xffffff, x0, y0, z0, x1, y1, z1);
  box('flat', 0x2a1a14, -1.1, 0, -5.6, 1.1, .02, -4.4);
  box('flat', 0x8a7866, -2.0, 0, -4.45, -1.1, 2.05, -4.3); box('flat', 0x8a7866, 1.1, 0, -4.45, 2.0, 2.05, -4.3); box('flat', 0x8a7866, -1.1, 1.85, -4.45, 1.1, 2.05, -4.3);
  box('flat', 0x6a3418, -2.3, 2.05, -4.8, 2.3, 2.28, -4.05); box('flat', 0xd8b25a, -2.32, 2.0, -4.07, 2.32, 2.05, -4.02);
  box('flat', 0x8a7a6a, -2.1, 0, -4.4, 2.1, .14, -3.4);
  for (const [x, ry] of [[-.25, .25], [.3, -.3], [0, 1.4]]) put('flat', new THREE.CylinderGeometry(.11, .12, 1.0, 10), 0x4a2a14, x * .5, .16 + (ry > 1 ? .2 : 0), -5.05, 0, ry, Math.PI / 2);
  box('flat', 0x1a1210, -.9, .02, -5.55, .9, .05, -4.6);
  for (let i = 0; i < 18; i++) put('flat', new THREE.SphereGeometry(.05 + Math.random() * .04, 6, 4), 0xff6a1a, rand(-.6, .6), .07, rand(-5.4, -4.7), 0, 0, 0, .85);
  { const g = new THREE.BufferGeometry(), pos = [], uv = [], sd = [], idx = []; let b = 0;
    for (const [x, sc, a] of [[0, 1.25, 0], [-.3, .95, 1.05], [.32, 1.0, -1.0], [.05, .8, 2.1]]) { const w = .9 * sc, h = 1.25 * sc, c = Math.cos(a), s = Math.sin(a), seed = Math.random();
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(x + (u - .5) * w * c, .12 + v * h, -5.05 + (u - .5) * w * s); uv.push(u, v); sd.push(seed); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); b += 4; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx);
    const f = new THREE.Mesh(g, crFlameMat()); f.renderOrder = 2; f.frustumCulled = false; G.add(f); CRM.flames = f; }
  CRM.fireGlow = crGlow(G, 0, .8, -4.7, 3.2, 0xff8a3a, .55); crGlow(G, 0, .35, -4.9, 1.6, 0xffc070, .7);
  /* the stockings on the mantel (red / green / white cuffs), the garland with lights along the mantel */
  for (let i = 0; i < 4; i++) { const x = -1.65 + i * 1.1, c = [0xc0182a, 0x1f6a34, 0xc0182a, 0x1f6a34][i]; box('flat', 0xd8b25a, x - .02, 2.0, -4.06, x + .02, 2.12, -4.0);
    put('flat', new THREE.CylinderGeometry(.15, .14, .55, 10), c, x, 1.72, -3.94); put('flat', new THREE.CylinderGeometry(.13, .15, .3, 10), c, x + .1, 1.42, -3.94, 0, 0, Math.PI / 2 - .25, 0, 1, 1, 1.0);
    put('flat', new THREE.CylinderGeometry(.17, .17, .14, 10), 0xfff6ea, x, 2.0, -3.94); put('flat', new THREE.SphereGeometry(.13, 8, 6), c, x + .2, 1.4, -3.94); }
  { const g = []; for (let i = 0; i <= 22; i++) { const u = i / 22, x = -2.3 + u * 4.6, y = 2.3 - Math.sin(u * Math.PI * 4) * .06; g.push([x, y, -4.04]); put('flat', new THREE.SphereGeometry(.11, 7, 5), 0x1e4a26, x, y, -4.1); } crBulbs(G, g.filter((p, i) => i % 2 === 0).map(p => [p[0], p[1] + .02, p[2] + .07]), .045); }
  /* ---- the TREE (fir tiers), ornaments, a gold star, bulbs spiralling up, presents under it */
  const TX = 4.6, TZ = -3.2;
  box('flat', 0x5a3418, TX - .12, 0, TZ - .12, TX + .12, .5, TZ + .12); put('flat', new THREE.CylinderGeometry(.45, .55, .35, 12), 0xa8202a, TX, .18, TZ);
  for (let i = 0; i < 6; i++) { const y = .5 + i * .6, r = 1.45 - i * .22; put('tree', new THREE.ConeGeometry(r, 1.1, 14, 1, true), 0x2a6a34, TX, y + .55, TZ, 0, i * .7);
    put('tree', new THREE.CircleGeometry(r, 14), 0x1a4422, TX, y, TZ, Math.PI / 2); }
  { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .12 : .3, a = i / 10 * Math.PI * 2; if (i) st.lineTo(Math.sin(a) * r, Math.cos(a) * r); else st.moveTo(Math.sin(a) * r, Math.cos(a) * r); }
    put('flat', new THREE.ExtrudeGeometry(st, { depth: .06, bevelEnabled: false }), 0xffd24a, TX, 4.35, TZ + .03, 0, 0, 0, .95); CRM.star = crGlow(G, TX, 4.35, TZ + .1, 1.2, 0xffd870, .75); }
  { const orn = [0xd8202a, 0xffd24a, 0x3a7aff, 0xe8e8f0, 0xb040c0], bl = []; for (let i = 0; i < 28; i++) { const u = Math.random(), y = .7 + u * 3.3, r = (1.4 - u * 1.25) * .92, a = Math.random() * Math.PI * 2;
      put('flat', new THREE.SphereGeometry(.09, 8, 6), orn[i % 5], TX + Math.sin(a) * r, y, TZ + Math.cos(a) * r, 0, 0, 0, .35); }
    for (let i = 0; i < 70; i++) { const u = i / 70, y = .65 + u * 3.45, r = (1.45 - u * 1.3) * .98, a = u * Math.PI * 2 * 5.5; bl.push([TX + Math.sin(a) * r, y, TZ + Math.cos(a) * r]); } crBulbs(G, bl, .05, [0xfff0c0, 0xffd24a, 0xff5a3a, 0xfff0c0, 0x7ab8ff]); }
  crGlow(G, TX, 2.0, TZ, 4.2, 0xffc878, .22);
  { const pr = [[TX - 1.1, TZ + .6, .55, .4, .45, 0xc0182a, 0xffd24a], [TX - .3, TZ + 1.2, .5, .5, .5, 0x1f6a34, 0xfff6ea], [TX + .6, TZ + 1.0, .7, .35, .45, 0x3a5ac8, 0xffd24a], [TX + 1.15, TZ + .1, .4, .6, .4, 0xffd24a, 0xc0182a], [TX - 1.2, TZ - .4, .45, .3, .6, 0xf0f0f0, 0xc0182a], [TX + .2, TZ + 1.7, .35, .3, .35, 0xb040c0, 0xfff6ea]];
    for (const [x, z, w, h, d, c, rb] of pr) { const ry = (x * 7.3) % 1; put('flat', new THREE.BoxGeometry(w, h, d), c, x, h / 2, z, 0, ry); put('flat', new THREE.BoxGeometry(w + .02, h + .02, .07), rb, x, h / 2, z, 0, ry); put('flat', new THREE.BoxGeometry(.07, h + .02, d + .02), rb, x, h / 2, z, 0, ry);
      put('flat', new THREE.TorusGeometry(.08, .025, 5, 10), rb, x, h + .05, z, 0, ry); chStatic(O, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, list, 'wood'); } }
  chStatic(O, TX - .75, 0, TZ - .75, TX + .75, 4, TZ + .75, list, 'wood');
  /* ---- the rug, the armchair (red velvet, by the fire), the little table: milk + a plate of cookies */
  { const g = new THREE.CircleGeometry(1, 40); g.scale(2.6, 1.7, 1); put('rug', g, 0xffffff, 0, .012, -1.4, -Math.PI / 2); }
  { const AX = -3.4, AZ = -2.2, ry = .75, ch = new THREE.Group(); const prt = [[0, .25, 0, 1.0, .45, .95, 0x8e1a20], [0, .55, .02, .86, .12, .8, 0xa82228], [0, .95, -.42, 1.0, .9, .22, 0x8e1a20], [.44, .7, 0, .16, .45, .95, 0x7a1418], [-.44, .7, 0, .16, .45, .95, 0x7a1418]];
    for (const [x, y, z, w, h, d, c] of prt) { const c0 = Math.cos(ry), s0 = Math.sin(ry); put('flat', new THREE.BoxGeometry(w, h, d), c, AX + c0 * x + s0 * z, y, AZ - s0 * x + c0 * z, 0, ry); }
    for (const [x, z] of [[.4, .4], [-.4, .4], [.4, -.4], [-.4, -.4]]) { const c0 = Math.cos(ry), s0 = Math.sin(ry); put('flat', new THREE.CylinderGeometry(.04, .03, .1, 6), 0x3a1c0c, AX + c0 * x + s0 * z, .03, AZ - s0 * x + c0 * z); }
    chStatic(O, AX - .6, 0, AZ - .6, AX + .6, .9, AZ + .6, list, 'wood'); }
  { const TX2 = -1.95, TZ2 = -2.8; put('flat', new THREE.CylinderGeometry(.42, .42, .05, 18), 0x6a3418, TX2, .72, TZ2); put('flat', new THREE.CylinderGeometry(.05, .07, .7, 8), 0x5a2e14, TX2, .36, TZ2); put('flat', new THREE.CylinderGeometry(.24, .28, .04, 12), 0x5a2e14, TX2, .02, TZ2);
    put('flat', new THREE.CylinderGeometry(.44, .44, .02, 18), 0xf4ecdc, TX2, .755, TZ2);
    put('flat', new THREE.CylinderGeometry(.06, .05, .2, 10, 1, true), 0xdde6f0, TX2 + .16, .86, TZ2 - .05, 0, 0, 0, .25); put('snack', new THREE.CylinderGeometry(.052, .046, .17, 10), 0xfafaff, TX2 + .16, .845, TZ2 - .05, 0, 0, 0, .25);
    put('flat', new THREE.CylinderGeometry(.17, .15, .02, 14), 0xe8eef8, TX2 - .1, .775, TZ2 + .06);
    for (let i = 0; i < 4; i++) put('snack', new THREE.CylinderGeometry(.065, .065, .018, 10), 0xb87a3a, TX2 - .1 + Math.sin(i * 1.6) * .06, .795 + i * .016, TZ2 + .06 + Math.cos(i * 1.6) * .05);
    CRM.table = [TX2, TZ2]; chStatic(O, TX2 - .42, 0, TZ2 - .42, TX2 + .42, .78, TZ2 + .42, list, 'wood'); }
  /* ---- a sofa under the left windows (a sleeper spot: dad dozing, a kid asleep under a blanket), a blanket + two cushions */
  { const SX = -6.35, SZ = 1.9; box('flat', 0x2a4a3a, SX - .45, 0, SZ - 1.5, SX + .45, .45, SZ + 1.5); box('flat', 0x335a46, SX - .45, .45, SZ - 1.4, SX + .4, .6, SZ + 1.4); box('flat', 0x2a4a3a, SX - .55, .45, SZ - 1.5, SX - .25, 1.05, SZ + 1.5);
    box('flat', 0x2a4a3a, SX - .45, .45, SZ - 1.6, SX + .45, .8, SZ - 1.4); box('flat', 0x2a4a3a, SX - .45, .45, SZ + 1.4, SX + .45, .8, SZ + 1.6);
    put('flat', new THREE.BoxGeometry(.18, .4, .5), 0xd8b25a, SX - .2, .82, SZ - 1.0, 0, 0, .25); put('flat', new THREE.BoxGeometry(.18, .4, .5), 0xa8202a, SX - .2, .82, SZ + 1.05, 0, 0, .25);
    put('flat', new THREE.BoxGeometry(.85, .05, 1.1), 0xc8a070, SX + .05, .63, SZ + .5, 0, .12); chStatic(O, SX - .55, 0, SZ - 1.6, SX + .45, .6, SZ + 1.6, list, 'wood'); }
  /* the house's PEOPLE SPOTS (the family is on hold: Colin makes the models; lane D sends the clips -- sleep, doze / read, peek, wake up, startled ...):
     room-local [x, y, z, facing yaw]. Slice c puts them here; slice d (tiptoe) wakes them. */
  CRM.spots = { armchair: [-3.4, .55, -2.2, .75 + Math.PI], sofa: [-6.25, .62, 1.9, Math.PI / 2], sofaKid: [-6.25, .62, 3.0, Math.PI / 2], rug: [-.6, 0, -1.0, Math.PI],
    stairPeek: [3.6, 2.68, 5.6, -Math.PI / 2], landing: [5.8, 3.2, 5.4, -Math.PI / 2], doorway: [6.6, 3.2, 5.4, -Math.PI / 2], dogBed: [2.3, 0, -3.6, Math.PI * .8] };
  { const g = new THREE.CircleGeometry(.55, 20); put('rug', g, 0xb88050, 2.3, .02, -3.6, -Math.PI / 2); put('flat', new THREE.TorusGeometry(.5, .12, 6, 18), 0x7a4a2a, 2.3, .1, -3.6, Math.PI / 2); }
  /* ---- the windows: a snowy night outside, frames, a sill with snow, wreaths */
  { const g = [], mS = crSnowMat(); CRM.snow.push(mS);
    for (const [x, z, ry] of [[R.x0 + .02, 0, Math.PI / 2], [R.x0 + .02, 3.8, Math.PI / 2], [R.x1 - .02, 1.4, -Math.PI / 2]]) { const p = new THREE.PlaneGeometry(1.6, 2.0); p.rotateY(ry); p.translate(x, 2.1, z); g.push(p);
      const sx = Math.abs(Math.sin(ry)), cx = Math.cos(ry), fr = (w, h, d, ox, oy) => put('flat', new THREE.BoxGeometry(w, h, d), 0xf2ecdc, x + Math.sign(Math.sin(ry)) * .05, 2.1 + oy, z + ox, 0, ry);
      fr(1.8, .12, .12, 0, 1.05); fr(1.8, .12, .12, 0, -1.05); put('flat', new THREE.BoxGeometry(.12, 2.2, .12), 0xf2ecdc, x + Math.sign(Math.sin(ry)) * .05, 2.1, z + .85 * 1); put('flat', new THREE.BoxGeometry(.12, 2.2, .12), 0xf2ecdc, x + Math.sign(Math.sin(ry)) * .05, 2.1, z - .85);
      put('flat', new THREE.BoxGeometry(.06, 2.0, .06), 0xf2ecdc, x + Math.sign(Math.sin(ry)) * .04, 2.1, z); put('flat', new THREE.BoxGeometry(.06, .06, 1.6), 0xf2ecdc, x + Math.sign(Math.sin(ry)) * .04, 2.4, z);
      put('flat', new THREE.BoxGeometry(.3, .08, 2.0), 0xf2ecdc, x + Math.sign(Math.sin(ry)) * .14, 1.05, z); put('flat', new THREE.BoxGeometry(.2, .06, 1.7), 0xffffff, x + Math.sign(Math.sin(ry)) * .14, 1.12, z, 0, 0, 0, .3);
      put('flat', new THREE.TorusGeometry(.28, .1, 6, 14), 0x1e5a2a, x + Math.sign(Math.sin(ry)) * .1, 3.5, z, 0, ry); put('flat', new THREE.SphereGeometry(.07, 6, 5), 0xd8202a, x + Math.sign(Math.sin(ry)) * .2, 3.25, z, 0, 0, 0, .4);
      crGlow(G, x + Math.sign(Math.sin(ry)) * .3, 2.1, z, 2.4, 0x6a80d0, .16); }
    const w = new THREE.Mesh(mergeGeometries(g), mS); G.add(w); }
  /* ---- the stairs up to a landing (front right; slice c puts the kids up there), a banister, a dark doorway */
  { const n = 12, x0 = -.6, x1 = 4.6, top = 3.2, z0 = R.z1 - 1.4, dx = (x1 - x0) / n; for (let i = 0; i < n; i++) { const y = (i + 1) * top / n, xa = x0 + i * dx; box('flat', 0x7a4422, xa, 0, z0, xa + dx + .02, y, R.z1); box('flat', 0x9a5a30, xa - .02, y - .04, z0 - .03, xa + dx + .02, y, R.z1); chStatic(O, xa, 0, z0, xa + dx, y, R.z1, list, 'wood'); }
    box('flat', 0x7a4422, x1, top - .25, z0 - 1.0, R.x1, top, R.z1); chStatic(O, x1, 0, z0 - 1.0, R.x1, top, R.z1, list, 'wood'); box('flat', 0x4a2410, x1, 0, z0 - 1.0, R.x1, top - .25, z0 - .9);
    for (let i = 0; i <= n; i++) box('flat', 0xf2ecdc, x0 + i * dx - .03, (i + .5) * top / n, z0 + .02, x0 + i * dx + .03, (i + .5) * top / n + .85, z0 + .08);
    put('flat', new THREE.BoxGeometry(Math.hypot(x1 - x0, top) + .2, .09, .12), 0x5a2e14, (x0 + x1) / 2, top / 2 + .95, z0 + .05, 0, 0, Math.atan2(top, x1 - x0));
    box('flat', 0x5a2e14, x1, top + .85, z0 - 1.0, x1 + .1, top + .95, z0); box('flat', 0x05030a, R.x1 - .03, top, z0 - .9, R.x1, top + 2.3, z0 + .4);
    CRM.landing = [5.8, top, R.z1 - 1.0]; }
  /* ---- the string lights round the top of the room (sagging runs, corner to corner) */
  { const y = R.h - .55, L = []; for (const [a, b] of [[[R.x0 + .2, y, R.z0 + .2], [-1.8, y, R.z0 + .2]], [[1.8, y, R.z0 + .2], [R.x1 - .2, y, R.z0 + .2]], [[R.x1 - .2, y, R.z0 + .2], [R.x1 - .2, y, R.z1 - .2]], [[R.x1 - .2, y, R.z1 - .2], [R.x0 + .2, y, R.z1 - .2]], [[R.x0 + .2, y, R.z1 - .2], [R.x0 + .2, y, R.z0 + .2]]]) {
      const segs = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3.2)); for (let s = 0; s < segs; s++) { const u0 = s / segs, u1 = (s + 1) / segs, A = [a[0] + (b[0] - a[0]) * u0, y, a[2] + (b[2] - a[2]) * u0], B = [a[0] + (b[0] - a[0]) * u1, y, a[2] + (b[2] - a[2]) * u1]; L.push(...crSag(A, B, 7, .32).slice(s ? 1 : 0)); } }
    crBulbs(G, L, .06); }
  /* merge + add: one mesh per material */
  const mats = { paper: crMat(M.paper), wood: crMat(M.wood), rug: crMat(M.rug), brick: crMat(crBrickMap(), { color: 0xd8d0c8 }), flat: crMat(null), snack: crMat(null), tree: crMat(null, { side: THREE.DoubleSide }) };
  for (const k in K) { const g = mergeGeometries(K[k], false); if (!g) { console.warn('chimney room: merge', k); continue; } const m = new THREE.Mesh(g, mats[k]); m.matrixAutoUpdate = false; m.updateMatrix(); G.add(m); CRM.n++; if (k === 'snack') CRM.snack = m; } }
function crBrickMap() { return crCanvas(256, 256, (x, w, h) => { x.fillStyle = '#e8dccb'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const l = (r * 13 + c * 7) % 5; x.fillStyle = ['#8a2a1c', '#9e3422', '#7a2418', '#a8402a', '#8e3020'][l]; x.fillRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } }); }
function chimRoomTick(dt) { const C = CRM; C.t += dt;
  const f = .86 + .1 * Math.sin(C.t * 7.1) + .05 * Math.sin(C.t * 13.7 + 1.3) + .04 * Math.sin(C.t * 23.3); C.flick = f;
  for (const m of C.mats) m.color.setScalar((m.userData.k0 || 1) * (.9 + .1 * f));
  if (C.flames) C.flames.material.uniforms.uT.value = C.t; for (const s of C.snow) s.uniforms.uT.value = C.t;
  if (C.fireGlow) { const s = 3.2 * (.85 + .25 * f); C.fireGlow.scale.set(s, s, 1); C.fireGlow.material.opacity = .4 + .25 * f; }
  for (const g of C.glows) if (g.m !== C.fireGlow) g.m.material.opacity = g.a * (.85 + .15 * Math.sin(C.t * 1.7 + g.ph));
  C.twT -= dt; if (C.twT <= 0) { C.twT = .12; for (const B of C.bulbs) { const I = B.I, n = I.count; for (let k = 0; k < Math.max(1, n / 12); k++) { const i = Math.floor(Math.random() * n), on = Math.random() < .75; _crC.set(B.base[i]).multiplyScalar(on ? 1.6 : .35); I.setColorAt(i, _crC); } I.instanceColor.needsUpdate = true; } }
  if (Math.random() < dt * 5) { try { const H = CHIM.H; if (H) puff(chW(H.P, rand(-.4, .4), .5, -5.0 + rand(-.1, .2), new THREE.Vector3()), new THREE.Vector3(rand(-.2, .2), rand(.8, 1.6), rand(-.1, .2)), rand(.6, 1.1), .03, .015, 0xffa040, 0xff4010, true, 1, .5, .8); } catch (e) {} } }
setTimeout(() => { if (!window.JAX || !window.JAX.chim) return; const J = window.JAX.chim; J.ROOM = CRM;
  /* headless previews: room() = straight into the pocket room; view([eye], [look]) = a fixed camera in room-local metres (null = the game's camera back) */
  J.room = (x = 0, z = -2) => { const C = CHIM; if (!C.H) return false; C.H.pocket.visible = true; C.where = 'in'; chW(C.H.P, x, .05, z, player.pos); player.vel.set(0, 0, 0); try { if (typeof tipVisit === 'function') tipVisit('in'); } catch (e) {} return true; };
  J.wview = (e, l) => { const E = new THREE.Vector3(...e), L = new THREE.Vector3(...l), f = cam => { cam.position.copy(E); cam.up.set(0, 1, 0); cam.lookAt(L); }; f.crView = 1; DBG.camHook = f; };
  J.view = (e, l) => { if (!e) { if (DBG.camHook && DBG.camHook.crView) DBG.camHook = null; return; } const H = CHIM.H, E = chW(H.P, e[0], e[1], e[2], new THREE.Vector3()), L = chW(H.P, l[0], l[1], l[2], new THREE.Vector3());
    const f = cam => { cam.position.copy(E); cam.up.set(0, 1, 0); cam.lookAt(L); }; f.crView = 1; DBG.camHook = f; }; }, 0);
/* the outside weather (lane C's 10b snow / rain meshes follow the camera) stays outside: their materials are switched off while he is in the pocket (their code
   re-shows the meshes every frame, so the switch is the material's own visible flag; nothing in 10b is edited) */
function crWeather(inside) { if (CRM.wxIn === inside) return; CRM.wxIn = inside; try { const X = window.JAX && window.JAX.wxM; if (!X) return; for (const k of ['rain', 'splash', 'bolt', 'snow', 'mist']) if (X[k] && X[k].material) X[k].material.visible = !inside; } catch (e) {} }
