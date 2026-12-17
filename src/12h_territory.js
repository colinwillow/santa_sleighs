// ================================================================ TERRITORY: the DOMINATION test (docs/TERRITORY_WORLD.md), STEP (a) -- the map, the tile
// board, the teams, the timer. His: "a board of tiles laid over the terrain, like black and white tiles, mahjong / Go style ... 4 teams on a medium plus-sign
// map, one arm each, a contested middle". Its own page: ?sb=territory (the Construct's TERRITORY pad opens it with &hub=1, so the pause's BACK TO HUB returns).
//   THE MAP: a PLUS of real city chunks (the generator, untouched) -- a 7 x 7-chunk box (224 m) with a 3-chunk-wide centre and four 3-chunk-wide arms,
//   33 chunks, centred far out at chunk TER.C. Every chunk outside the plus is never generated (01 updateChunks asks terSkip). A FORCE WALL stands on the
//   plus's outline: one mesh, one shader (a soft scan grid that brightens as she nears it); she and the bots are held inside it (terHold).
//   THE BOARD: 28 x 28 tiles of 8 m -- the city's own SLOT grid (02 genChunk: every 32 m chunk is a 4 x 4 grid of 8 m slots), so a tile edge falls on a chunk
//   or slot edge. Who owns each tile lives in ONE 28 x 28 data texture (TER.own: 0 = nobody, k + 1 = team k); ONE ground mesh with ONE shader draws the whole
//   board from it: faint grid lines, each owned tile tinted in its team's colour, a bright edge where a patch meets other ground. A tile change = one byte +
//   needsUpdate. No mesh per tile, nothing per frame but a uniform.
//   THE TEAMS: 4 colours (Cyan is hers, so none is cyan), one per arm, a 2 x 2-tile base at the arm's tip. You are MAGENTA (south arm). BOTS (12 botMatch) fill
//   every empty seat: TEAM SIZE 1 / 2 / 3 = 3 / 7 / 11 bots, each respawning at its team's base (spawnFn), you at yours (04 hpTick asks terRespawn).
//   THE MATCH: a card before the start (MATCH 5 / 10 / 15 MIN, TEAM SIZE), a pill at the top (the clock + each team's tiles), the end card (most tiles wins,
//   ties by team kills; PLAY AGAIN / BACK TO HUB). Hooks for later modes: TER.mode ('tiles' now; 'hold' / 'elim' / 'lives' later) + terScore().
//   CALM: the city's own enemies (hive sectors, golems, flyer homes) stay out of the plus (04 quietAt asks TER.calm) -- the teams' own hives come in step (c).
// Step (b) builds on TER.own (terSet) + the board; nothing here allocates per frame. Perf MISC: TERRITORY rows. Debug: JAX.ter (TER, stat(), start(), end(), set(i, j, team)).
var TER = { on: /[?&]sb=territory\b/.test(location.search), C: [20, 20], cs: 32, half: 112, armH: 48, tile: 4, N: 56, wallH: 34, /* (2065, Colin: 'a QUARTER the size') 4 m tiles: each 8 m city slot split in four */ flip: 'INSTANT', encMax: 150,
  calm: true, grid: true, mode: 'tiles', st: 'idle', t: 0, left: 0, lens: [5, 10, 15], len: 10, sizes: [1, 2, 3], size: 2,
  teams: [{ name: 'MAGENTA', col: 0xff3fb4, dir: [0, 1] }, { name: 'GOLD', col: 0xffc21a, dir: [0, -1] }, { name: 'LIME', col: 0x62ff4a, dir: [-1, 0] }, { name: 'VIOLET', col: 0x8a64ff, dir: [1, 0] }],
  own: null, tex: null, board: null, decks: [], dRow: [], NR: 56, off: null, onB: null, /* (2077 VERTICAL TERRITORY, 12k) the DECKS: raised / floating paint regions, packed as extra rows of TER.own below the ground's N */ wall: null, hud: null, card: null, built: false, err: '', kills: [0, 0, 0, 0], placed: false };
try { const o = JSON.parse(localStorage.getItem('santa.ter') || 'null'); if (o) { if (o.flip === 'HOLD') TER.flip = 'HOLD'; if (TER.lens.includes(o.len)) TER.len = o.len; if (TER.sizes.includes(o.size)) TER.size = o.size; if (o.calm === false) TER.calm = false; if (o.grid === false) TER.grid = false; } } catch (e) {}
function terSave() { try { localStorage.setItem('santa.ter', JSON.stringify({ len: TER.len, size: TER.size, calm: TER.calm, grid: TER.grid, flip: TER.flip })); } catch (e) {} }
const terCX = () => TER.C[0] * TER.cs, terCZ = () => TER.C[1] * TER.cs;
// the plus in world metres: the union of two rectangles round the centre (A: the north-south bar, B: the east-west bar)
function terIn(x, z, m = 0) { const X = Math.abs(x - terCX()), Z = Math.abs(z - terCZ()), H = TER.half - m, A = TER.armH - m; return (X <= A && Z <= H) || (X <= H && Z <= A); }
// a chunk the map doesn't have (01 updateChunks + its landmark pick skip it)
function terSkip(cx, cz) { if (!TER.on) return false; const dx = Math.abs(cx - TER.C[0]), dz = Math.abs(cz - TER.C[1]); return !(dx <= 3 && dz <= 3 && (dx <= 1 || dz <= 1)); }
// tiles: (i, j) from the box's north-west corner, 8 m each; a tile is ON the board when its centre is inside the plus
const terTileX = i => terCX() - TER.half + (i + .5) * TER.tile, terTileZ = j => terCZ() - TER.half + (j + .5) * TER.tile;
function terTileAt(x, z) { const i = Math.floor((x - terCX() + TER.half) / TER.tile), j = Math.floor((z - terCZ() + TER.half) / TER.tile); return i >= 0 && j >= 0 && i < TER.N && j < TER.N ? [i, j] : null; }
function terOnBoard(i, j) { const N = TER.N; if (i < 0 || j < 0 || i >= N || j >= TER.NR) return false; if (TER.onB) return TER.onB[j * N + i] === 1;
  if (j < N) return terIn(terTileX(i), terTileZ(j)) && !(TER.off && TER.off[j * N + i]); const D = TER.dRow[j]; return !!D && i < D.nx && !(TER.off && TER.off[j * N + i]); }
// (2077) a tile's world point (ground: the street; a deck: its top) + the tile a BODY stands on (decks first, by its feet's height; the ground only near the street)
function terTileP(i, j) { if (j < TER.N) return [terTileX(i), 0, terTileZ(j)]; const D = TER.dRow[j]; return D ? [D.x0 + (i + .5) * TER.tile, D.y, D.z0 + (j - D.row + .5) * TER.tile] : [terTileX(i), 0, terTileZ(Math.min(j, TER.N - 1))]; }
function terDeckAt(x, y, z) { let B = null; for (const D of TER.decks) if (x >= D.x0 && x < D.x1 && z >= D.z0 && z < D.z1 && y > D.y - .6 && y < D.y + 3 && (!B || D.y > B.y)) B = D; return B; }   /* the HIGHEST deck under her feet (stacked terraces 2 m apart both match) */
function terTileAt3(x, y, z) { const D = terDeckAt(x, y, z); if (D) { const i = Math.floor((x - D.x0) / TER.tile), j = D.row + Math.floor((z - D.z0) / TER.tile); return terOnBoard(i, j) ? [i, j] : null; }
  return y < 3 ? terTileAt(x, z) : null; }
function terRegion(j) { if (j < TER.N) return 0; const D = TER.dRow[j]; return D ? D.k + 1 : -1; }
// a team's base: the 2 x 2 tiles at the centre of its arm's tip chunk
function terBase(k) { const d = TER.teams[k].dir, r = 3 * TER.cs; return [terCX() + d[0] * r, terCZ() + d[1] * r]; }
function terSet(i, j, team) { const O = TER.own; if (!O || i < 0 || j < 0 || i >= TER.N || j >= TER.NR || !terOnBoard(i, j)) return false; const v = team == null || team < 0 ? 0 : team + 1, q = j * TER.N + i;
  if (O[q * 4] === v) return false; O[q * 4] = v; if (TER.tex) TER.tex.needsUpdate = true; return true; }
function terOwner(i, j) { const O = TER.own; return O ? O[(j * TER.N + i) * 4] - 1 : -1; }
function terCounts() { const n = [0, 0, 0, 0], O = TER.own; if (!O) return n; for (let q = 0; q < TER.N * TER.NR; q++) { const v = O[q * 4]; if (v) n[v - 1]++; } return n; }
function terReset() { const O = TER.own; O.fill(0); for (let k = 0; k < 4; k++) { const [bx, bz] = terBase(k), t = terTileAt(bx, bz); if (!t) continue; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) terSet(t[0] + a, t[1] + b, k); } TER.tex.needsUpdate = true; }
// a clear standing spot near a team's base (ground level, nothing in the body's box), else the base centre
function terSpot(k) { let [bx, bz] = terBase(k);
  if (TER.own && TER.st === 'play' && Math.random() < .6) { const L = []; for (let j = 0; j < TER.N; j++) for (let i = 0; i < TER.N; i++) if (terOwner(i, j) === k) L.push([i, j]);   /* (ground tiles: she respawns on the street) */   /* (Colin: "respawn at your team's tiles") */
    let best = null, bs = -1; for (let n = 0; n < Math.min(8, L.length); n++) { const [i, j] = L[Math.floor(Math.random() * L.length)], x = terTileX(i), z = terTileZ(j); let d = 99; for (const b of terBodies()) if (b.t !== k) d = Math.min(d, Math.hypot(b.p.x - x, b.p.z - z)); if (d > bs) { bs = d; best = [x, z]; } }
    if (best && bs > 14) [bx, bz] = best; }
  for (let t = 0; t < 40; t++) { const a = Math.random() * 6.283, r = Math.random() * (3.5 + t * .3), x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r; if (!terIn(x, z, 2)) continue;
    const y = Math.max(0, groundUnder(x, z, 1.2)); overlaps(x - HALF, y + .02, z - HALF, x + HALF, y + HEIGHT, z + HALF, OV); if (OV.length) continue; return [x, y, z]; }
  return [bx, 0, bz]; }
function terFaceIn(k) { const d = TER.teams[k].dir; return Math.atan2(-d[0], -d[1]); }   /* (yaw = atan2(dx, dz)) looking down the arm to the centre */
// 04 hpTick's respawn: hers at her base while a match is on
function terRespawn() { if (!TER.on || TER.st === 'idle') return null; const s = terSpot(0); camYaw = player.yaw = Math.atan2(terCX() - s[0], terCZ() - s[2]);   /* facing the middle */ return new THREE.Vector3(s[0], s[1] + .05, s[2]); }

// ---- THE BOARD: one ground mesh over the plus's box, one shader, the 28 x 28 ownership texture
function terBoardBuild() { const N = TER.N; if (typeof terVertLayout === 'function') try { terVertLayout(); } catch (e) { TER.err = 'layout: ' + e.message; TER.decks = []; TER.NR = N; }   /* (2077, 12k) the decks + the ground under their blocks */
  const NR = TER.NR, D = new Uint8Array(N * NR * 4); TER.own = D; if (!TER.off) TER.off = new Uint8Array(N * NR);
  TER.onB = null; { const B = new Uint8Array(N * NR); for (let j = 0; j < NR; j++) for (let i = 0; i < N; i++) B[j * N + i] = terOnBoard(i, j) ? 1 : 0; TER.onB = B; }
  const tex = TER.tex = new THREE.DataTexture(D, N, NR, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  const cols = TER.teams.map(T => new THREE.Color(T.col)), S = TER.half * 2, g = new THREE.PlaneGeometry(S, S, 1, 1); g.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uT: { value: tex }, uC: { value: cols }, uO: { value: new THREE.Vector2(terCX() - TER.half, terCZ() - TER.half) }, uH: { value: TER.half }, uA: { value: TER.armH }, uTime: { value: 0 }, uGrid: { value: TER.grid ? 1 : 0 } },
    vertexShader: `varying vec2 vW; varying float vD; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uT; uniform vec3 uC[4]; uniform vec2 uO; uniform float uH, uA, uTime, uGrid; varying vec2 vW; varying float vD;
      float own(vec2 id) { if (id.x < 0. || id.y < 0. || id.x > ${TER.N - 1}. || id.y > ${TER.N - 1}.) return 0.; return floor(texture2D(uT, (id + .5) / vec2(${TER.N}., ${TER.NR}.)).r * 255. + .5); }
      vec4 cell(vec2 id) { return texture2D(uT, (id + .5) / vec2(${TER.N}., ${TER.NR}.)); }
      vec3 tcol(float o) { return o < 1.5 ? uC[0] : o < 2.5 ? uC[1] : o < 3.5 ? uC[2] : uC[3]; }
      void main() { vec2 X = vW - uO, c = abs(X - uH); if (!((c.x <= uA && c.y <= uH) || (c.x <= uH && c.y <= uA))) discard;
        vec2 g = X / ${TER.tile}., id = floor(g), f = fract(g) * ${TER.tile}.; float o = own(id);
        float fade = 1. - smoothstep(55., 150., vD); if (fade <= 0.) discard;
        vec2 e2 = min(f, ${TER.tile}. - f); float e = min(e2.x, e2.y), aa = max(fwidth(e), .02);
        float line = (1. - smoothstep(.03, .03 + aa * 1.5, e)) * uGrid;   /* the faint board lines */
        vec3 col = vec3(.78, .82, .95); float a = line * .16;
        if (o > .5) { vec3 tc = tcol(o);
          /* a bright EDGE where this patch meets other ground: each side whose neighbour is someone else */
          float L = own(id + vec2(-1., 0.)) != o ? f.x : 99., R = own(id + vec2(1., 0.)) != o ? ${TER.tile}. - f.x : 99., U = own(id + vec2(0., -1.)) != o ? f.y : 99., Dn = own(id + vec2(0., 1.)) != o ? ${TER.tile}. - f.y : 99.;
          float ed = min(min(L, R), min(U, Dn)), edge = 1. - smoothstep(.12, .12 + aa * 2. + .35, ed);
          float pulse = .85 + .15 * sin(uTime * 2.2 + (id.x + id.y) * .35);
          col = tc * (1.15 + 1.4 * edge); a = max(a, .24 * pulse + .6 * edge); }   /* (2065) cube paint's look: a fuller fill + the bright patch edge */
        vec4 C = cell(id); float ct = floor(C.b * 255. + .5), pr = C.g, fl = C.a;
        /* TAKING IT: the taker's colour grows out from the middle of the tile as a square, a bright rim on its edge */
        if (ct > .5 && pr > .004) { vec2 q = abs(f - ${(TER.tile * .5).toFixed(2)}); float m = max(q.x, q.y), R = ${(TER.tile * .5).toFixed(2)} * pr, ins = 1. - smoothstep(R - .05, R + .05, m), rim = (1. - smoothstep(.0, .22, abs(m - R))) * step(m, R + .3);
          vec3 cc = tcol(ct); col = mix(col, cc * 1.6, ins * .85); a = max(a, ins * (.32 + .12 * sin(uTime * 14.))); col += cc * 2.2 * rim; a = max(a, rim * .9); }
        /* THE FLIP: the whole tile flashes white-hot in its new colour, then settles */
        if (fl > .004) { col = mix(col, (o > .5 ? tcol(o) : vec3(1.)) * 2.4 + vec3(.6) * fl, fl); a = max(a, fl * .95); }
        gl_FragColor = vec4(col, a * fade); }` });
  const m = TER.board = new THREE.Mesh(g, mat); m.position.set(terCX(), SW.h + .02, terCZ()); m.renderOrder = 2; m.frustumCulled = false; m.name = 'ter_board'; m.userData.noLook = true; scene.add(m); }

// ---- THE FORCE WALL: the plus's 12-cornered outline, one mesh, one shader
function terWallBuild() { const cx = terCX(), cz = terCZ(), H = TER.half, A = TER.armH, P = [[-A, -H], [A, -H], [A, -A], [H, -A], [H, A], [A, A], [A, H], [-A, H], [-A, A], [-H, A], [-H, -A], [-A, -A]];
  const pos = [], uv = [], idx = []; let s = 0;
  for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = pos.length / 3;
    pos.push(cx + a[0], 0, cz + a[1], cx + b[0], 0, cz + b[1], cx + b[0], TER.wallH, cz + b[1], cx + a[0], TER.wallH, cz + a[1]); uv.push(s, 0, s + L, 0, s + L, 1, s, 1); s += L; idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uMe: { value: new THREE.Vector3() }, uHit: { value: new THREE.Vector4(0, 0, 0, -9) }, uCol: { value: new THREE.Color(0xc9b8ff) } },
    vertexShader: `varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uMe, uCol; uniform vec4 uHit; varying vec2 vU; varying vec3 vW;
      void main() { float h = vU.y * ${TER.wallH.toFixed(1)}, d = distance(vW.xz, uMe.xz);
        vec2 q = vec2(vU.x, h) / 2.; vec2 f = abs(fract(q) - .5); float cell = 1. - smoothstep(.44, .5, max(f.x, f.y));
        float scan = .5 + .5 * sin(h * .9 - uTime * 2.4), near = 1. - smoothstep(3., 26., d), top = 1. - smoothstep(.0, 1., vU.y);
        float hit = uHit.w > 0. ? (1. - smoothstep(0., 1., abs(distance(vW, uHit.xyz) - uHit.w * 9.) * .5)) * (1. - uHit.w) : 0.;
        float a = (.035 + .05 * scan + .5 * near * (.35 + .65 * (1. - cell))) * top + hit * .8;
        gl_FragColor = vec4(uCol * a * 1.4, 1.); }` });
  const m = TER.wall = new THREE.Mesh(g, mat); m.renderOrder = 3; m.frustumCulled = false; m.name = 'ter_wall'; m.userData.noLook = true; scene.add(m); }

// ---- HOLD them inside: a body past the wall is put back on the nearest point inside, its outward speed killed (a ripple on the wall where she hit it)
const _thV = new THREE.Vector3();
function terHold(pos, vel, me) { if (terIn(pos.x, pos.z, .4)) return; const cx = terCX(), cz = terCZ(), H = TER.half - .45, A = TER.armH - .45, X = pos.x - cx, Z = pos.z - cz;
  const cl = (v, l) => Math.max(-l, Math.min(l, v)), ax = cl(X, A), az = cl(Z, H), bx = cl(X, H), bz = cl(Z, A), dA = (ax - X) ** 2 + (az - Z) ** 2, dB = (bx - X) ** 2 + (bz - Z) ** 2;
  const nx = dA < dB ? ax : bx, nz = dA < dB ? az : bz; if (vel) { if (Math.sign(X - nx) === Math.sign(vel.x) && Math.abs(X - nx) > 1e-4) vel.x = 0; if (Math.sign(Z - nz) === Math.sign(vel.z) && Math.abs(Z - nz) > 1e-4) vel.z = 0; }
  if (me && TER.wall) { const U = TER.wall.material.uniforms.uHit.value; if (U.w <= 0 || U.w > .6) U.set(pos.x, pos.y + 1, pos.z, .001); }
  pos.x = cx + nx; pos.z = cz + nz; }

// ---- THE HUD: the top pill (clock + tiles per team) and the cards (start / end). DOM, built once.
function terHudBuild() { const st = document.createElement('style'); st.textContent = `
  #terpill { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 96px); transform: translateX(-50%); z-index: 8; display: none; gap: 6px; align-items: center; padding: 4px 10px; border-radius: 14px;
    background: rgba(10,8,24,.72); border: 1px solid rgba(200,184,255,.35); color: #fff; font: 800 12px/1 system-ui, sans-serif; letter-spacing: .06em; pointer-events: none; user-select: none; -webkit-user-select: none; }
  #terpill b { font-size: 14px; min-width: 42px; text-align: center; } #terpill i { font-style: normal; display: inline-flex; align-items: center; gap: 3px; padding: 2px 5px; border-radius: 8px; }
  #terpill i s { display: inline-block; width: 9px; height: 9px; border-radius: 2px; text-decoration: none; } #terpill i.me { outline: 1px solid rgba(255,255,255,.7); }
  #tercard { position: fixed; inset: 0; z-index: 45; display: none; align-items: center; justify-content: center; background: rgba(6,4,16,.45); touch-action: none; }
  #tercard .c { min-width: 260px; max-width: 92vw; padding: 16px 18px; border-radius: 16px; background: rgba(14,10,32,.94); border: 1px solid rgba(200,184,255,.4); color: #fff; font: 700 12px/1.3 system-ui, sans-serif; text-align: center; }
  #tercard h2 { margin: 0 0 2px; font: 900 20px/1.1 system-ui, sans-serif; letter-spacing: .12em; } #tercard h3 { margin: 0 0 12px; font: 700 10px/1.2 system-ui, sans-serif; letter-spacing: .2em; opacity: .7; }
  #tercard .r { display: flex; gap: 6px; justify-content: center; align-items: center; margin: 8px 0; } #tercard .r span { min-width: 84px; text-align: right; font-size: 10px; letter-spacing: .14em; opacity: .8; }
  #tercard button { font: 800 12px/1 system-ui, sans-serif; letter-spacing: .08em; color: #fff; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.25); border-radius: 10px; padding: 9px 12px; min-width: 48px; }
  #tercard button.on { background: #ff3fb4; border-color: #ff9ad8; } #tercard button.go { margin-top: 10px; min-width: 180px; padding: 12px; font-size: 14px; background: #ff3fb4; border-color: #ff9ad8; }
  #tercard .tm { display: flex; gap: 6px; justify-content: center; margin: 8px 0 4px; } #tercard .tm div { padding: 6px 8px; border-radius: 8px; font-size: 11px; background: rgba(255,255,255,.06); }`;
  document.head.appendChild(st);
  const p = document.createElement('div'); p.id = 'terpill'; document.body.appendChild(p); const c = document.createElement('div'); c.id = 'tercard'; c.innerHTML = '<div class="c"></div>'; document.body.appendChild(c);
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  TER.hud = { p, c, inner: c.firstChild, last: '' }; }
const terHex = k => '#' + new THREE.Color(TER.teams[k].col).getHexString();
function terBtn(lbl, on, f, cls = '') { const b = document.createElement('button'); b.textContent = lbl; if (on) b.classList.add('on'); if (cls) b.classList.add(cls); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {} f(); }); return b; }
function terCardStart() { const H = TER.hud, C = H.inner; C.innerHTML = '<h2>TERRITORY</h2><h3>DOMINATION · TEST</h3>';
  const row = (lbl, list, cur, set, fmt) => { const r = document.createElement('div'); r.className = 'r'; const s = document.createElement('span'); s.textContent = lbl; r.appendChild(s); for (const v of list) r.appendChild(terBtn(fmt(v), v === cur, () => { set(v); terSave(); terCardStart(); })); C.appendChild(r); };
  row('MATCH', TER.lens, TER.len, v => TER.len = v, v => v + ' MIN'); row('TEAM SIZE', TER.sizes, TER.size, v => TER.size = v, v => v + (v === 1 ? ' (SOLO)' : ''));
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = TER.teams.map((T, k) => `<div style="border:1px solid ${terHex(k)}"><b style="color:${terHex(k)}">${T.name}</b><br>${k ? 'BOTS ' + TER.size : 'YOU' + (TER.size > 1 ? ' + ' + (TER.size - 1) : '')}</div>`).join(''); C.appendChild(t);
  const n = document.createElement('div'); n.style.cssText = 'margin-top:8px;font-size:10px;opacity:.75'; n.textContent = 'Most tiles when the clock runs out wins. Building comes next build.'; C.appendChild(n);
  C.appendChild(terBtn('START', false, terStart, 'go')); H.c.style.display = 'flex'; }
function terCardEnd(n, w) { const H = TER.hud, C = H.inner, K = TER.kills; C.innerHTML = w < 0 ? '<h2>DRAW</h2>' : `<h2 style="color:${terHex(w)}">${TER.teams[w].name} WINS</h2>`; C.insertAdjacentHTML('beforeend', `<h3>${w === 0 ? 'YOUR TEAM HOLDS THE CITY' : 'TILES WHEN THE CLOCK RAN OUT'}</h3>`);
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = TER.teams.map((T, k) => `<div style="border:1px solid ${terHex(k)}"><b style="color:${terHex(k)}">${T.name}</b><br>${n[k]} TILES<br>${K[k]} KO</div>`).join(''); C.appendChild(t);
  C.appendChild(terBtn('PLAY AGAIN', false, () => { H.c.style.display = 'none'; terCardStart(); }, 'go'));
  const hub = typeof hubBackUrl === 'function' ? hubBackUrl() : null; if (hub) { const b = terBtn('BACK TO HUB', false, () => navGo(hub)); b.style.marginTop = '8px'; b.style.display = 'block'; b.style.margin = '8px auto 0'; C.appendChild(b); }
  H.c.style.display = 'flex'; }
function terPill() { const H = TER.hud; if (!H) return; const show = TER.st === 'play' && !selecting; H.p.style.display = show ? 'flex' : 'none'; if (!show) return;
  const n = terCounts(), s = Math.max(0, Math.ceil(TER.left)), clock = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), key = clock + n.join();
  if (key === H.last) return; H.last = key; H.p.innerHTML = `<b>${clock}</b>` + n.map((v, k) => `<i class="${k === 0 ? 'me' : ''}"><s style="background:${terHex(k)}"></s>${v}</i>`).join(''); }

// ---- THE MATCH
function terTeamsOf(S) { const L = []; for (let q = 0; q < S - 1; q++) L.push(0); for (let k = 1; k < 4; k++) for (let q = 0; q < S; q++) L.push(k); return L; }
function terStart() { const H = TER.hud; H.c.style.display = 'none'; terReset(); if (typeof pkTowersReset === 'function') pkTowersReset(); TER.kills = [0, 0, 0, 0]; TER.k0 = null; TER.left = TER.len * 60; TER.t = 0; TER.st = 'play';
  const teams = terTeamsOf(TER.size); TER.seatT = teams; TER.seat = []; if (TER.cap) { TER.cap.fill(0); TER.capT.fill(-1); TER.flash.fill(0); TER.live.clear(); } BOT.recFn = terSeatRec; BOT.goalFn = terGoal;
  try { botMatch(teams.length, { teams, youTeam: 0, spawn: B => terSpot(B.team >= 0 && B.team < 4 ? B.team : 1) }); } catch (e) { TER.err = 'bots: ' + e.message; }
  for (const B of BOT.list || []) try { botSpawn(B); } catch (e) {}   /* PLAY AGAIN: every bot back to its base */
  const P = player, s = terSpot(0); P.pos.set(s[0], s[1] + .05, s[2]); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); camYaw = P.yaw = terFaceIn(0); P.hp = HP.max; try { hpDraw(); } catch (e) {}
  try { if (typeof toastSay === 'function') toastSay('HOLD THE MOST TILES'); } catch (e) {} }
function terScore() { return terCounts(); }   /* (later modes: 'hold' = points per second per held zone, 'elim' / 'lives' = bodies left) */
function terEnd() { if (TER.st !== 'play') return; TER.st = 'end'; terKills(); const n = terScore(), K = TER.kills; let w = -1, best = -1, tie = false;
  for (let k = 0; k < 4; k++) { const v = n[k] * 1000 + K[k]; if (v > best) { best = v; w = k; tie = false; } else if (v === best) tie = true; }
  if (tie) w = -1; BOT.goalFn = null; try { botMatch(0, { teams: [], youTeam: 0 }); } catch (e) {} terCardEnd(n, w); }
// team kills: hers + her team's bots + each team's bots (from the bots' own tallies, counted since the start)
function terKills() { const K = [0, 0, 0, 0], k0 = TER.k0 || (TER.k0 = { you: BOT.youK || 0 }); K[0] += (BOT.youK || 0) - k0.you; for (const B of BOT.list || []) { const t = B.team; if (t >= 0 && t < 4) K[t] += B.k || 0; } TER.kills = K; }

// ================================================================ (2049, Colin played 2048: "basically just Deathmatch, I didn't see the takeover"; "every bot is cyan";
// "team colour is really really really not obvious"; "when you die you don't explode, you just fall") THE TAKEOVER, BOT HEROES, TEAM COLOURS, THE DEATH.
//   TAKEOVER: a tile under a body flips to that body's team over TER.capS (2 s) while no enemy stands on it (two teams on it = it holds); leave it and the
//   progress drains (TER.drain s). Shown on the board (the taker's colour grows out from the tile's middle, the flip flashes white-hot), a sound, the score bar
//   (team tile counts) + the plus MAP top-right. Bots go for it: with nobody to fight, a roaming bot heads for a tile its team doesn't own and stands in it (BOT.goalFn).
//   BOT HEROES: TER.heroN more heroes load on this page (random from the roster, low textures as bots wear them -- 12 botLowTex); every seat gets a hero, no repeats
//   inside a team where the pool allows (BOT.recFn). The pool waits up to 20 s for them, then takes what is loaded.
//   TEAM COLOURS (no new art): ONE patch on every hero material (bots share their hero's materials, so the tint is found by WORLD POSITION, the same trick as
//   09's hit flash): each body's feet + team go in a 16-slot uniform; a hero pixel inside a body's column (r .9 m, -.3..2.4 m) is that body's team -- its
//   ARMOUR (saturated albedo, not skin-like, not her cyan) is turned to the team colour, and a team-colour RIM lights its silhouette. A per-hero MASK replaces
//   the guess when images/heroes/<id>_teammask.webp exists (the body texture's UV layout; white = tint, black = keep). MARKERS: a chevron over each teammate,
//   a diamond over each enemy you can see, in its team colour, dark-outlined (DOM, over the CRT pass).
//   DEATH: she SHATTERS (11 netKoBurstMe, the online versus death, gear and all), the K.O. beat, then a countdown ("BACK IN 3") and she is back on her team's
//   tiles; bots shatter (11 NETKO.botBurst) and come back on theirs (spawnFn).
Object.assign(TER, { capS: 2, drain: 3, downT: 4, heroN: 3, heroes: [], seat: [], seatT: null, cap: null, capT: null, flash: null, live: new Set(), heroT0: 0 });
// every body on the board right now: { p, t (team), me }
const _terB = []; function terBodies() { _terB.length = 0; const P = player; if (P && !P.down) _terB.push({ p: P.pos, t: 0, me: 1 });
  for (const B of BOT.list || []) if (!B.down && B.root && B.root.visible && B.team >= 0 && B.team < 4) _terB.push({ p: B.pos, t: B.team, B }); return _terB; }
// ---- THE TAKEOVER (10 x a second)
function terCapTick(dt) { const N = TER.N, M = N * TER.NR; if (!TER.cap) { TER.cap = new Float32Array(M); TER.capT = new Int8Array(M).fill(-1); TER.flash = new Float32Array(M); }
  if (TER.flip === 'INSTANT') return terPaintTick(dt);
  const occ = new Map(); for (const b of terBodies()) { const t = terTileAt3(b.p.x, b.p.y, b.p.z); if (!t || !terOnBoard(t[0], t[1])) continue; const q = t[1] * N + t[0]; occ.set(q, (occ.get(q) || 0) | (1 << b.t)); }
  const C = TER.cap, CT = TER.capT, F = TER.flash, O = TER.own; let dirty = false;
  for (const [q, mask] of occ) { const solo = (mask & (mask - 1)) === 0; if (!solo) continue; const t = Math.log2(mask), own = O[q * 4] - 1;   /* contested: it holds */
    if (own === t) { if (C[q] > 0 && CT[q] !== t) { C[q] = Math.max(0, C[q] - dt / TER.drain * 2); TER.live.add(q); } continue; }   /* a defender on its own tile pushes a taker's progress back */
    if (CT[q] !== t) { if (C[q] > 0) { C[q] = Math.max(0, C[q] - dt / TER.drain * 2); TER.live.add(q); continue; } CT[q] = t; }
    C[q] += dt / TER.capS; TER.live.add(q);
    if (C[q] >= 1) { const i = q % N, j = (q - i) / N; terSet(i, j, t); C[q] = 0; CT[q] = -1; F[q] = 1; terFlipFx(i, j, t, own); } }
  for (const q of TER.live) { if (!occ.has(q) && C[q] > 0) { C[q] = Math.max(0, C[q] - dt / TER.drain); if (C[q] === 0) CT[q] = -1; }
    if (F[q] > 0) F[q] = Math.max(0, F[q] - dt * 1.4);
    O[q * 4 + 1] = Math.round(Math.min(1, C[q]) * 255); O[q * 4 + 2] = CT[q] + 1; O[q * 4 + 3] = Math.round(F[q] * 255); dirty = true;
    if (C[q] <= 0 && F[q] <= 0) TER.live.delete(q); }
  if (dirty) TER.tex.needsUpdate = true; }
// (2065, Colin: "TERRITORY = CUBE PAINT RULES") INSTANT: a tile flips the moment a body stands on it (two teams on it: it holds); ENCLOSURE 4 x a second for a
// team that painted: the on-board tiles that are not its own split into regions (4-neighbour; off the plus = a wall), every region but the biggest, up to
// TER.encMax tiles, flips to it. HOLD (perf MISC) = the 2 s flip of 2049.
function terPaintTick(dt) { const N = TER.N, O = TER.own, F = TER.flash, occ = new Map(); let dirty = false; const touched = [0, 0, 0, 0];
  for (const b of terBodies()) { const t = terTileAt3(b.p.x, b.p.y, b.p.z); if (!t || !terOnBoard(t[0], t[1])) continue; const q = t[1] * N + t[0]; occ.set(q, (occ.get(q) || 0) | (1 << b.t)); }
  if (typeof pkTrail === 'function' && !player.down) pkTrail(player.pos); /* (12j) PAINT TRAILS: bike / jet / skates paint a 3 x 3 swath */
  for (const [q, mask] of occ) { if (mask & (mask - 1)) continue; const t = Math.log2(mask), own = O[q * 4] - 1; if (own === t) continue; const i = q % N, j = (q - i) / N;
    if (own === 0 && t !== 0) terRev(q, t, 'walk'); terSet(i, j, t); F[q] = 1; TER.live.add(q); touched[t] = 1; TER.flips = (TER.flips || 0) + 1; if (t === 0 || own === 0) terTick1(i, j, t, own); }
  TER.encT = (TER.encT || 0) - dt; TER.encW = TER.encW || [0, 0, 0, 0]; for (let t = 0; t < 4; t++) if (touched[t]) TER.encW[t] = 1;
  if (TER.encT <= 0) { TER.encT = .25; for (let t = 0; t < 4; t++) if (TER.encW[t]) { TER.encW[t] = 0; terEnclose(t); } }
  for (const q of TER.live) { if (F[q] > 0) F[q] = Math.max(0, F[q] - dt * 1.6); O[q * 4 + 1] = 0; O[q * 4 + 2] = 0; O[q * 4 + 3] = Math.round(F[q] * 255); dirty = true; if (F[q] <= 0) TER.live.delete(q); }
  if (dirty) TER.tex.needsUpdate = true; }
function terTick1(i, j, t, was) { const now = performance.now(); if (now - (TER.sndT || 0) < 90) return; TER.sndT = now; const tp = terTileP(i, j); try { if (t === 0) sfxSet('ui', .3, 1.7, 1.9); else if (was === 0 && Math.hypot(player.pos.x - tp[0], player.pos.z - tp[2]) < 40) sfxSet('clang', .25, 1.3, 1.4); } catch (e) {} }
// (2071) THE REVERT LOG: every tile of hers that turns another team's, by source (walk = an enemy body on it; enclose = a capture), counted in TER.rev and a
// black-box line (index.html ldlog) at most once a second: 'TER REVERT n hers -> GOLD (enclose)'.
function terRev(q, t, src) { const R = TER.rev || (TER.rev = { walk: 0, enclose: 0, n: 0, t0: 0, pend: {} }); R[src] = (R[src] || 0) + 1; R.n++; const k = TER.teams[t].name + ' (' + src + ')'; R.pend[k] = (R.pend[k] || 0) + 1;
  const now = performance.now(); if (now - R.t0 < 1000) return; R.t0 = now; try { if (typeof ldlog === 'function') ldlog('TER REVERT ' + Object.entries(R.pend).map(([a, b]) => b + ' hers -> ' + a).join(', ')); } catch (e) {} R.pend = {}; }
function terEnclose(t) { const N = TER.N, M = N * TER.NR, seen = new Int32Array(M).fill(-1), qs = new Int32Array(M), comps = [];   /* (2077) per LEVEL: the ground and each deck are their own regions (a deck's rim is its edge) */
  for (let s0 = 0; s0 < M; s0++) { if (seen[s0] >= 0) continue; const i0 = s0 % N, j0 = (s0 - i0) / N; if (!terOnBoard(i0, j0) || terOwner(i0, j0) === t) continue;
    const id = comps.length, L = [], rg = terRegion(j0); let h = 0, n = 0, edge = false; qs[n++] = s0; seen[s0] = id;
    while (h < n) { const q = qs[h++], i = q % N, j = (q - i) / N; L.push(q); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= TER.NR || !terOnBoard(ii, jj) || terRegion(jj) !== rg) { edge = true; continue; } const r = jj * N + ii; if (seen[r] >= 0 || terOwner(ii, jj) === t) continue; seen[r] = id; qs[n++] = r; } }
    L.edge = edge; L.rg = rg; comps.push(L); }
  if (comps.length < 2) return; const bigR = new Map(); for (let k = 0; k < comps.length; k++) { const b = bigR.get(comps[k].rg); if (b === undefined || comps[k].length > comps[b].length) bigR.set(comps[k].rg, k); }   /* each region's biggest = its outside */
  /* (2071, Colin: "the tiles I walked on would turn pink, then a moment later not be pink any more") a pocket cut off with the BOARD EDGE's help (a line from wall
     to wall, a bot's trail across an arm) used to hand everything in it -- her fresh trail included -- to the team that cut it. Now only a TRUE loop (a pocket
     ringed by the team's own tiles, never touching the edge) takes other teams' tiles; an edge pocket takes only its NEUTRAL ground. */
  for (let k = 0; k < comps.length; k++) { if (bigR.get(comps[k].rg) === k) continue; let L = comps[k]; if (L.edge) { if (L.length > TER.encMax) continue; L = L.filter(q => TER.own[q * 4] === 0); if (!L.length) continue; }   /* (2073, Colin: NO LIMIT) a TRUE loop takes everything inside, however big; an edge pocket (neutral only) keeps the 150 cap, so one line across an arm can't hand out the whole arm */
    for (const q of L) { const i = q % N, j = (q - i) / N, was = TER.own[q * 4] - 1; if (was === 0 && t !== 0) terRev(q, t, 'enclose'); terSet(i, j, t); if (TER.flash) { TER.flash[q] = 1; TER.live.add(q); } }
    TER.enc = (TER.enc || 0) + 1; const q = L[Math.floor(L.length / 2)], i = q % N, j = (q - i) / N; terFlipFx(i, j, t, -1); if (t === 0 || L.some(q2 => TER.own[q2 * 4] - 1 === 0)) try { if (typeof toastSay === 'function') toastSay((t === 0 ? 'ENCLOSED ' : TER.teams[t].name + ' ENCLOSED ') + L.length + ' TILES'); } catch (e) {} } }
// a flip: a ring of team-colour sparks off the tile's edges, a sound (by how near she is; hers louder + brighter)
function terFlipFx(i, j, t, was) { const tp = terTileP(i, j), x = tp[0], z = tp[2], y0 = tp[1] + SW.h, d = Math.hypot(player.pos.x - x, player.pos.z - z); TER.flips = (TER.flips || 0) + 1; if (d > 60) return;
  const c = new THREE.Color(TER.teams[t].col), rgb = [c.r * 3, c.g * 3, c.b * 3], P = new THREE.Vector3();
  for (let k = 0; k < 16; k++) { const s = k % 4, u = (k >> 2) / 4 + .125, ex = s === 0 ? -4 : s === 1 ? 4 : -4 + u * 8, ez = s === 2 ? -4 : s === 3 ? 4 : -4 + u * 8; P.set(x + (s < 2 ? ex : ex), y0 + .1, z + (s < 2 ? -4 + u * 8 : ez));
    try { spark(P, new THREE.Vector3(Math.sign(P.x - x) * rand(.5, 2), rand(3, 6), Math.sign(P.z - z) * rand(.5, 2)), rand(.4, .7), rand(.12, .2), k, rgb, { drag: 2.5 }); } catch (e) {} }
  try { const v = Math.max(.15, 1 - d / 60); if (t === 0) sfxSet('ui', .75 * v, 1.55, 1.65); else sfxSet('clang', .4 * v, was === 0 ? .7 : 1.25, was === 0 ? .8 : 1.35); } catch (e) {}   /* hers: a bright chime; theirs: a clank, low when it was hers */
  if (was === 0 && d < 40) try { if (typeof toastSay === 'function') toastSay(TER.teams[t].name + ' TOOK A TILE'); } catch (e) {} }
// ---- BOTS: the objective (12 botPlan's roam asks BOT.goalFn)
function terGoal(B) { if (!TER.on || TER.st !== 'play') return null; const t = B.team, cur = terTileAt3(B.pos.x, B.pos.y, B.pos.z);
  if (cur && terOnBoard(cur[0], cur[1]) && terOwner(cur[0], cur[1]) !== t) { const p = terTileP(cur[0], cur[1]); return _terGV(B).set(p[0] + rand(-1.5, 1.5), p[1], p[2] + rand(-1.5, 1.5)); }   /* standing in one: stay in it */
  const g = B.terG; if (g && terOwner(g[0], g[1]) !== t && BOT.t - g[2] < 14) return terGoTo(B, g[0], g[1]);
  let best = null, bs = 1e9; for (let n = 0; n < 28; n++) { const i = Math.floor(Math.random() * TER.N), j = Math.floor(Math.random() * TER.NR); if (!terOnBoard(i, j)) continue; const o = terOwner(i, j); if (o === t) continue;
    if (j >= TER.N && typeof terVertCan === 'function' && !terVertCan(B, j)) continue;   /* (2077) a deck it has no way up to */
    const p = terTileP(i, j), d = Math.hypot(p[0] - B.pos.x, p[2] - B.pos.z) * rand(.7, 1.3) + Math.hypot(p[0] - terCX(), p[2] - terCZ()) * .25 - (o >= 0 ? 6 : 0) + Math.abs(p[1] - B.pos.y) * .8 - (j >= TER.N ? 10 : 0); if (d < bs) { bs = d; best = [i, j]; } }
  if (!best) return null; B.terG = [best[0], best[1], BOT.t]; return terGoTo(B, best[0], best[1]); }
// (2077) the way to a tile: on its level, straight there; on another, the route's next waypoint (12k terVertRoute: stairs, hops, a jet climb)
function terGoTo(B, i, j) { const p = terTileP(i, j); if (typeof terVertRoute === 'function') { const w = terVertRoute(B, j); if (w) return _terGV(B).set(w[0], w[1], w[2]); } return _terGV(B).set(p[0], p[1], p[2]); }
function _terGV(B) { return B._terGV || (B._terGV = new THREE.Vector3()); }
// ---- BOT HEROES
function terHeroLoad() { if (TER.heroT0) return; TER.heroT0 = performance.now(); const pool = CHARS.filter(c => c.id !== charId && !c.dev); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const want = pool.slice(0, TER.heroN + 2); let got = 0;   /* a spare or two: a hero without the pistol pack can't be a bot */
  const next = () => { const def = want.shift(); if (!def || got >= TER.heroN) return; try { loadChar(hvarCur ? hvarCur(def) || def : def).then(r => { try { terPatchRec(r); heroWarm(r); } catch (e) {} const key = Object.keys(RECS).find(k => RECS[k] === r); if (key && r.act && r.act.p_run) { got++; TER.heroes.push(key); } next(); }, () => next()); } catch (e) { next(); } };
  next(); }
function terRecIds() { const ids = [charId, ...TER.heroes].filter(id => RECS[id] && RECS[id].act && RECS[id].act.p_run); return [...new Set(ids)]; }
// each seat's hero: no repeats inside a team where the pool allows; your own team never wears your hero
function terSeatRec(i) { if (!TER.on || TER.st === 'idle') return undefined; const T = TER.seatT; if (!T) return undefined;
  if (TER.seat[i] && RECS[TER.seat[i]]) return RECS[TER.seat[i]];
  const ids = terRecIds(), waited = performance.now() - TER.heroT0 > 8000; if (ids.length < Math.min(1 + TER.heroN, 4) && !waited) return null;   /* still loading: the seat waits */
  const team = T[i], used = new Set(TER.seat.filter((s, k) => s && T[k] === team)); if (team === 0) used.add(charId);
  const count = id => TER.seat.filter(s => s === id).length; let pick = ids.filter(id => !used.has(id)).sort((a, b) => count(a) - count(b))[0]; if (!pick) pick = ids.filter(id => id !== charId)[0] || ids[0];
  TER.seat[i] = pick; return RECS[pick]; }
// a seat re-made in place (same index, same team) with a better hero: when the pool grew after it was made, at its death (it is shattered + hidden then)
function terRemake(B) { const k = BOT.list.indexOf(B); if (k < 0) return false; const old = TER.seat[B.i]; TER.seat[B.i] = null; let nb = null; try { nb = botMake(B.i); } catch (e) {} if (!nb) { TER.seat[B.i] = old; return false; }
  nb.k = B.k || 0; nb.d = B.d || 0; try { botFree(B); } catch (e) {} BOT.list[k] = nb; try { botTeams(); } catch (e) {} if (B.down > 0) { nb.down = B.down; nb.root.visible = false; nb.goneFx = 1; } return true; }
function terBetter(B) { const ids = terRecIds(), id = TER.seat[B.i]; if (!id || ids.length < 2) return false; const T = TER.seatT; if (!T) return false;
  const mates = TER.seat.filter((s, k) => s === id && k !== B.i && T[k] === T[B.i]).length; if (!(mates > 0 || (T[B.i] === 0 && id === charId))) return false;
  const used = new Set(TER.seat.filter((s, k) => s && k !== B.i && T[k] === T[B.i])); if (T[B.i] === 0) used.add(charId); return ids.some(x => !used.has(x)); }
function terReseat() { for (const B of (BOT.list || []).slice()) if ((B.down > .3 || !B.root.visible || B.pos.distanceTo(camera.position) > 32) && terBetter(B)) { terRemake(B); break; } }   /* one a second: a dead one, or one far from her camera (the swap is out of sight) */
// ---- TEAM COLOURS: the hero patch
const TERU = { uTB: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uTU: { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 1, 0)) },   /* (2059) each slot's UP: the cube paint's side faces */ uTC: { value: TER.teams.map(T => new THREE.Color(T.col)) }, uTRim: { value: .55 }, uTArm: { value: .5 } };
const TERBLANK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); TERBLANK.needsUpdate = true;
// ---- (2056) HERO SPOT COLOUR (Colin re-textures each hero: its armour / spot-colour region painted in KEY GREEN, docs/TERRITORY_WORLD.md "Hero spot colour").
// ONE patch on every hero material, on EVERY page (applied before the hero's first compile: 08 heroWarm + 10 wuHero call it first; a 1 s sweep catches the rest):
//   the albedo's KEY GREEN (green far above red and blue: #00FF00 shaded by value) is recoloured BEFORE lighting, keeping its painted value: in TERRITORY to the
//   team colour of the body it is on (the world-position slots below), everywhere else to that hero's own default HERO_SPOT[id]. Soft edges by purity. A
//   material whose texture has no key green (a CPU look at its map when patched) has uSpotOn 0 and is untouched, so heroes not re-textured look as before.
//   In territory a hero WITHOUT key green keeps the automatic guess (or its mask, images/heroes/<id>_teammask.webp); every body gets its team RIM.
//   Same program for every hero (per-material values are uniforms): no new program per hero.
const HERO_SPOT = { _: '#ff3aa8', jax: '#ff8a2a', gillie: '#7cff4a', cyanb: '#ff3aa8', cyanrobe: '#b06cff', cyan: '#ff3aa8', cyber: '#ff3aa8', cyber2: '#ff4fd8', cyberx: '#ffd23c', cyber3: '#ff6a3a',
  cyber4: '#ffb31a', robot: '#ff7a2a', roach: '#9cff3a', peaches: '#ff5a8a', hero_new: '#c23aff', pink: '#ff6ab8', pink2: '#ff3a7a', moussa: '#ffcf3a', relic: '#d8b46a', r0h4: '#ff4a4a',
  stretch: '#ff9a3a', bunny: '#ff8ad8', bunnybase: '#ff8ad8', rodeo: '#e0702a', havoc: '#ff2a3a', bug: '#a0ff3a', mammoth: '#8aa0ff', kilo: '#ffde3a', bunnymix: '#ff8ad8' };
const SPOT = { n: 0, on: 0, ids: {}, pend: [] };
const SPOTU = { uTerOn: { value: 0 } };   /* (2065, Colin: 'the team tint LEAKS out of territory') OFF at load, everywhere: only a match in PLAY turns it on, each frame (terTick / cpTick: terTintOn) */
function terTintOn(on) { SPOTU.uTerOn.value = on ? 1 : 0; if (!on) { for (const v of TERU.uTB.value) v.w = 0; } }
// does this material's map hold key green? (64 x 64 look; > 0.2 % of pixels with g well above r and b)
function spotDetect(m, MU) { const t = m.map, im = t && t.image; if (!im || !(im.width > 0)) return false;
  try { const c = spotDetect.c || (spotDetect.c = document.createElement('canvas')); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 64, 64); g.drawImage(im, 0, 0, 64, 64);
    const d = g.getImageData(0, 0, 64, 64).data; let n = 0; for (let i = 0; i < d.length; i += 4) { const G = d[i + 1]; if (G > 24 && d[i] < G * .3 && d[i + 2] < G * .3) n++; }
    if (n > 8) { MU.uSpotOn.value = 1; SPOT.on++; return true; } } catch (e) {} return false; }
function terPatchMat(m, id) { if (!m || m.userData.terT || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) return; m.userData.terT = 1; SPOT.n++;
  const MU = m.userData.terMU = { uTMask: { value: TERBLANK }, uTMOn: { value: 0 }, uSpotOn: { value: 0 }, uKeyA: { value: 100 }, uKeyB: { value: 140 }, uSpotCol: { value: new THREE.Color(HERO_SPOT[id] || HERO_SPOT._) } };
  if (spotDetect(m, MU)) { if (id) SPOT.ids[id] = (SPOT.ids[id] || 0) + 1; } else if (m.map && !(m.map.image && m.map.image.width > 0)) SPOT.pend.push([m, MU, id]);   /* its texture still decoding: looked at again by the sweep (a uniform: no recompile) */
  if (TER.on) terMaskLoad(id, MU);
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, TERU, SPOTU, MU);
    sh.vertexShader = 'varying vec3 vTW;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vTW = (modelMatrix * vec4(transformed, 1.)).xyz;\n#include <project_vertex>');
    sh.fragmentShader = 'uniform vec4 uTB[16]; uniform vec3 uTU[16]; uniform vec3 uTC[4]; uniform float uTRim, uTArm, uTMOn, uTerOn, uSpotOn, uKeyA, uKeyB; uniform vec3 uSpotCol; uniform sampler2D uTMask; varying vec3 vTW;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      int tkT = -1; vec3 tcT = vec3(0.);
      if (uTerOn > .5) { for (int i = 0; i < 16; i++) { vec4 b = uTB[i]; if (b.w < .5) continue; vec3 dv = vTW - b.xyz, up = uTU[i]; float hh = dot(dv, up); vec3 rr = dv - up * hh; if (dot(rr, rr) < .81 && hh > -.3 && hh < 2.4) { tkT = int(b.w - .5); break; } }
        if (tkT >= 0) tcT = tkT == 0 ? uTC[0] : tkT == 1 ? uTC[1] : tkT == 2 ? uTC[2] : uTC[3]; }
      if (uSpotOn > .5) { vec3 ka = diffuseColor.rgb; float kmx = max(max(ka.r, ka.g), ka.b), kmn = min(min(ka.r, ka.g), ka.b), kdl = kmx - kmn, ksat = kmx > .0001 ? kdl / kmx : 0., kh = 0.;
        if (kdl > .0001) { kh = kmx == ka.r ? mod((ka.g - ka.b) / kdl, 6.) : kmx == ka.g ? (ka.b - ka.r) / kdl + 2. : (ka.r - ka.g) / kdl + 4.; kh *= 60.; }
        float key = smoothstep(uKeyA - 6., uKeyA + 2., kh) * (1. - smoothstep(uKeyB - 2., uKeyB + 6., kh)) * smoothstep(.35, .6, ksat) * step(.003, kmx);   /* (2067) the KEY GREEN band: its hue window per material (Colin paints a lime, ~75-95 deg), its value kept */
        diffuseColor.rgb = mix(ka, (tkT >= 0 ? tcT : uSpotCol) * kmx, key); }`)
      .replace('#include <opaque_fragment>', `
      if (tkT >= 0) { vec3 tc = tcT;
        if (uSpotOn < .5) { vec3 al = diffuseColor.rgb; float mx = max(max(al.r, al.g), al.b), mn = min(min(al.r, al.g), al.b), sat = mx > .002 ? (mx - mn) / mx : 0., hue = 0., dl = mx - mn;
          if (dl > .0001) { hue = mx == al.r ? mod((al.g - al.b) / dl, 6.) : mx == al.g ? (al.b - al.r) / dl + 2. : (al.r - al.g) / dl + 4.; hue /= 6.; }
          float skin = (hue < .14 || hue > .94) && sat < .75 ? 1. : 0., cy = (hue > .43 && hue < .57) ? 1. : 0.;   /* not re-textured yet: the automatic guess (skin-like + her cyan kept) */
          float w = smoothstep(.45, .8, sat) * smoothstep(.12, .3, mx) * (1. - skin) * (1. - cy);   /* (2065: 'one solid magenta body') only strong accent colours; skin, face, hair, darks + most of the paint kept */
          #ifdef USE_MAP
          if (uTMOn > .5) w = texture2D(uTMask, vMapUv).r;
          #endif
          float L = dot(outgoingLight, vec3(.299, .587, .114)); outgoingLight = mix(outgoingLight, tc * (L * 2. + .02), w * uTArm); }
        float rim = pow(max(0., 1. - abs(dot(normalize(normal), normalize(vViewPosition)))), 3.2); outgoingLight += tc * rim * uTRim; }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|spot3'; }; m.needsUpdate = true; }
function terPatchRec(r) { if (!r || !r.scene) return; const id = Object.keys(RECS).find(k => RECS[k] === r); r.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) terPatchMat(m, id); }); }
// the per-hero MASK (Colin's spot-colour region): images/heroes/<id>_teammask.webp, same UV layout as the hero's body texture; white = team colour, black = as painted
const TERMASK = {}; function terMaskLoad(id, MU) { if (!id) return; const k = id; const done = t => { MU.uTMask.value = t; MU.uTMOn.value = 1; };
  if (TERMASK[k] === 'none') return; if (TERMASK[k] && TERMASK[k].isTexture) return done(TERMASK[k]); if (TERMASK[k]) { TERMASK[k].push(done); return; } TERMASK[k] = [done];
  new THREE.TextureLoader().load('./images/heroes/' + id + '_teammask.webp?v=' + BUILD, t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; const L = TERMASK[k]; TERMASK[k] = t; for (const f of L) f(t); }, undefined, () => { TERMASK[k] = 'none'; }); }
// every hero that has loaded (hers before her first play compile, the bots' as they come) + any bot body not yet seen (they share their hero's materials)
function terPatchAll() { for (const id in RECS) terPatchRec(RECS[id]); if (model && !model.userData.terT) { model.userData.terT = 1; model.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) terPatchMat(m, charId); }); }
  for (const B of BOT.list || []) if (B.root && !B._ter) { B._ter = 1; const id = Object.keys(RECS).find(k => RECS[k] === B.rec); B.root.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) terPatchMat(m, id); }); } }
function terTintTick() { const V = TERU.uTB.value; let n = 0; for (const b of terBodies()) { if (n >= 16) break; V[n++].set(b.p.x, b.p.y, b.p.z, b.t + 1); } for (; n < 16; n++) V[n].w = 0; }
// ---- MARKERS: a chevron over each teammate, a diamond over each enemy she can see (DOM: over the CRT pass, the same size at any distance)
const TERMK = { el: [], los: new Map(), t: 0 }; const _tmV = new THREE.Vector3(), _tmE = new THREE.Vector3();
function terMarkers(dt) { const L = TERMK.el, show = TER.st === 'play' && !selecting; let n = 0; TERMK.t += dt; const losNow = TERMK.t > .25; if (losNow) TERMK.t = 0;
  if (show) for (const B of BOT.list || []) { if (B.down || !B.root || !B.root.visible || B.team < 0 || B.team > 3) continue; const ally = B.team === 0;
    if (B.bones && B.bones.Head) B.bones.Head.getWorldPosition(_tmV); else _tmV.copy(B.pos).setY(B.pos.y + 1.7); _tmV.y += .62; const d = _tmV.distanceTo(camera.position); if (d > 120) continue;
    if (!ally) { if (losNow) { _tmE.copy(camera.position); let v = true; try { v = losClear(_tmE, _tmV); } catch (e) {} TERMK.los.set(B, v); } if (!TERMK.los.get(B) && d > 10) continue; }
    _tmE.copy(_tmV).project(camera); if (_tmE.z > 1 || Math.abs(_tmE.x) > 1.1 || Math.abs(_tmE.y) > 1.1) continue;
    let e = L[n]; if (!e) { e = L[n] = document.createElement('div'); e.style.cssText = 'position:fixed;left:0;top:0;z-index:5;pointer-events:none;will-change:transform;font:900 18px/1 system-ui,sans-serif;text-align:center;width:24px;margin:-12px 0 0 -12px;-webkit-text-stroke:2px rgba(0,0,0,.85);paint-order:stroke fill'; document.body.appendChild(e); }
    const col = terHex(B.team), sym = ally ? '▼' : '◆', key = sym + col; if (e._k !== key) { e._k = key; e.textContent = sym; e.style.color = col; e.style.textShadow = `0 0 6px ${col}, 0 0 2px #000`; e.style.fontSize = ally ? '20px' : '16px'; }
    e.style.transform = `translate(${((_tmE.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-_tmE.y * .5 + .5) * innerHeight).toFixed(1)}px)`; e.style.display = ''; n++; }
  for (let k = n; k < L.length; k++) if (L[k].style.display !== 'none') L[k].style.display = 'none'; }
// ---- DEATH (04 hpTick, after the K.O.): she shatters, then a countdown; back on her team's tiles (terRespawn)
function terKO() { const P = player; if (TER.st === 'idle') return; P.down = TER.downT; if (!(NET.on && NET.vs)) try { netKoBurstMe(); } catch (e) {} TER.koT = TER.downT; }
function terKoHud() { const H = TER.hud; if (!H) return; let e = H.ko; if (!e) { e = H.ko = document.createElement('div'); e.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 36vh);transform:translateX(-50%);z-index:40;pointer-events:none;text-align:center;color:#fff;font:900 15px/1.2 system-ui,sans-serif;letter-spacing:.16em;text-shadow:0 0 10px #000,0 2px 0 rgba(0,0,0,.6);display:none'; document.body.appendChild(e); }
  const P = player, on = TER.st === 'play' && P.down > 0 && !selecting; if (!on) { if (e.style.display !== 'none') e.style.display = 'none'; return; }
  const s = Math.max(1, Math.ceil(P.down)), k = 'ko' + s; if (e._k !== k) { e._k = k; e.innerHTML = `ELIMINATED<br><b style="font-size:44px;color:${terHex(0)}">${s}</b><br><small style="font-size:10px;opacity:.8">BACK ON YOUR TILES</small>`; } e.style.display = ''; }
// ---- THE SCORE BAR (team tile counts, proportional) under the pill + the plus MAP (top-right, under the minimap)
function terBarMap(dt) { const H = TER.hud; if (!H) return; const show = TER.st === 'play' && !selecting;
  if (!H.bar) { H.bar = document.createElement('div'); H.bar.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 122px);transform:translateX(-50%);width:min(64vw,260px);height:9px;border-radius:5px;overflow:hidden;display:none;z-index:8;pointer-events:none;background:rgba(10,8,24,.7);border:1px solid rgba(255,255,255,.3)';
    H.segs = TER.teams.map((T, k) => { const s = document.createElement('i'); s.style.cssText = `display:block;float:left;height:100%;background:${terHex(k)};transition:width .4s`; H.bar.appendChild(s); return s; }); document.body.appendChild(H.bar);
    const c = H.map = document.createElement('canvas'); c.width = c.height = 112; c.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 6px);top:calc(env(safe-area-inset-top) + 100px);width:84px;height:84px;z-index:6;pointer-events:none;display:none;border-radius:10px;background:rgba(8,6,20,.72);border:1px solid rgba(200,184,255,.35)'; document.body.appendChild(c); }
  H.bar.style.display = H.map.style.display = show ? '' : 'none'; if (!show) return;
  const n = terCounts(), tot = Math.max(1, n[0] + n[1] + n[2] + n[3]); n.forEach((v, k) => { const w = (v / tot * 100).toFixed(1) + '%'; if (H.segs[k].style.width !== w) H.segs[k].style.width = w; });
  H.mt = (H.mt || 0) - dt; if (H.mt > 0) return; H.mt = .25; const g = H.map.getContext('2d'), N = TER.N, s = 112 / TER.N; g.clearRect(0, 0, 112, 112);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!terOnBoard(i, j)) continue; const o = terOwner(i, j), q = j * N + i; g.fillStyle = o >= 0 ? terHex(o) : 'rgba(150,150,180,.22)'; g.globalAlpha = o >= 0 ? .95 : 1; g.fillRect(i * s, j * s, s - .6, s - .6);
    if (TER.cap && TER.cap[q] > 0 && TER.capT[q] >= 0) { g.globalAlpha = .9; g.fillStyle = terHex(TER.capT[q]); const w = (s - .6) * TER.cap[q]; g.fillRect(i * s + (s - .6 - w) / 2, j * s + (s - .6 - w) / 2, w, w); } }
  g.globalAlpha = 1; const px = x => (x - terCX() + TER.half) / TER.tile * s, pz = z => (z - terCZ() + TER.half) / TER.tile * s;
  if (typeof terVertMap === 'function') try { terVertMap(g, px, pz, s / TER.tile); } catch (e) {}   /* (2077) the decks over the ground, by height */
  for (const b of terBodies()) { g.beginPath(); g.arc(px(b.p.x), pz(b.p.z), b.me ? 3.4 : 2.4, 0, 6.283); g.fillStyle = b.me ? '#fff' : terHex(b.t); g.fill(); g.lineWidth = 1; g.strokeStyle = '#000'; g.stroke(); } }

// ---- THE FRAME (10 update, after the bots)
function terTick(dt) { if (!TER.on) return; if (!TER.built) { TER.built = true; try { terBoardBuild(); terWallBuild(); if (typeof terVertBuild === 'function') try { terVertBuild(); } catch (e) { TER.err = 'vert: ' + e.message; console.warn('territory vert', e); } terHudBuild(); terReset(); terPatchAll(); terWarm(); } catch (e) { TER.err = String(e && e.stack || e).slice(0, 300); console.warn('territory', e); TER.on = false; return; } }
  if (selecting) { terTintOn(false); terPill(); return; }
  if (!TER.placed) { if (document.getElementById('load')) return; /* the loading screen still up: wait (the card would sit on it) */ TER.placed = true; const P = player, s = terSpot(0); P.pos.set(s[0], s[1] + .05, s[2]); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); camYaw = P.yaw = terFaceIn(0); try { botMatch(0, { teams: [], youTeam: 0 }); } catch (e) {} terCardStart(); terHeroLoad(); }
  const t = (TER.board.material.uniforms.uTime.value += dt); TER.wall.material.uniforms.uTime.value = t; TER.wall.material.uniforms.uMe.value.copy(player.pos);
  { const U = TER.wall.material.uniforms.uHit.value; if (U.w > 0) { U.w += dt * 1.4; if (U.w >= 1) U.w = -9; } }
  terHold(player.pos, player.vel, true); for (const B of BOT.list || []) if (B.pos) terHold(B.pos, B.vel, false);
  TER.ptT = (TER.ptT || 0) - dt; if (TER.ptT <= 0) { TER.ptT = .5; terPatchAll(); }
  if (typeof pkTowersTick === 'function') try { pkTowersTick(dt); } catch (e) { TER.err = 'towers: ' + e.message; } /* (12j) TURRET TOWERS */
  terTintOn(TER.st === 'play' && !selecting); if (SPOTU.uTerOn.value) terTintTick(); terMarkers(dt); terKoHud(); terBarMap(dt); if (TER.st === 'play') { TER.rsT = (TER.rsT || 0) - dt; if (TER.rsT <= 0) { TER.rsT = 1; try { terReseat(); } catch (e) {} } }
  if (TER.st === 'play') { TER.capAcc = (TER.capAcc || 0) + dt; if (TER.capAcc >= .1) { try { terCapTick(TER.capAcc); } catch (e) { TER.err = 'cap: ' + e.message; } TER.capAcc = 0; } TER.t += dt; TER.left -= dt; if ((TER.kt = (TER.kt || 0) + dt) > .5) { TER.kt = 0; terKills(); } if (TER.left <= 0) terEnd(); }
  terPill(); }
// every new material compiled now, at build, through the look's own path (no compile in play)
function terWarm() { const L = [TER.board, TER.wall]; if (model) L.push(model);
  { const cv = document.createElement('canvas'); cv.width = cv.height = 4; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, toneMapped: false, depthWrite: false })); sp.position.copy(player.pos); scene.add(sp); L.push(sp); TER.warmSp = sp; }   /* the bots' name tags (12 botTag): the same settings, so the first bot doesn't compile in play */
  for (const m of L) try { if (typeof wuPathCompile === 'function') wuPathCompile(m, scene); else renderer.compile(m, camera, scene); } catch (e) {} if (TER.warmSp) { scene.remove(TER.warmSp); TER.warmSp.material.map.dispose(); TER.warmSp.material.dispose(); TER.warmSp = null; } }
function terStat() { return { flips: TER.flips || 0, heroes: TER.heroes.slice(), seats: (BOT.list || []).map(B => [B.team, Object.keys(RECS).find(k => RECS[k] === B.rec) || '?']), on: TER.on, st: TER.st, left: Math.round(TER.left), len: TER.len, size: TER.size, tiles: terCounts(), kills: TER.kills, bots: (BOT.list || []).length, chunks: [...chunks.keys()].length, calm: TER.calm, err: TER.err }; }
// at load: on this page the world starts at her base (the boot builds round SLICE.spawn; quietAt / the fall rescue read it too)
if (TER.on) { const s = terBase(0); SLICE.spawn[0] = s[0]; SLICE.spawn[2] = s[1] + 4; try { player.pos.set(SLICE.spawn[0], 0, SLICE.spawn[2]); } catch (e) {} }
// perf MISC: the page + the switches
setTimeout(() => { if (window.JAX) window.JAX.ter = { TER, TERU, enclose: terEnclose, rev: () => TER.rev || null, tint: terTintTick, bodies: terBodies, seatRec: terSeatRec, stat: terStat, start: terStart, end: terEnd, set: terSet, counts: terCounts, tileAt: terTileAt };
  if (typeof perfRow !== 'function') return;
  const nav = document.createElement('button'); nav.textContent = 'TERRITORY (?sb=territory)'; nav.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./index.html?sb=territory&go=1'); }); perfRow('MISC', nav);
  const sw = (lbl, get, flip) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); flip(); terSave(); l(); }); perfRow('MISC', b); };
  sw('TERRITORY CITY ENEMIES', () => TER.calm ? 'OFF (the plus is calm)' : 'ON -- next load', () => TER.calm = !TER.calm);
  sw('TERRITORY FLIP', () => TER.flip === 'INSTANT' ? 'INSTANT + LOOPS (cube paint rules)' : 'HOLD 2 s (2049)', () => TER.flip = TER.flip === 'INSTANT' ? 'HOLD' : 'INSTANT');
  sw('TERRITORY GRID LINES', () => TER.grid ? 'ON' : 'OFF', () => { TER.grid = !TER.grid; if (TER.board) TER.board.material.uniforms.uGrid.value = TER.grid ? 1 : 0; }); }, 0);

// (2056) the spot patch on EVERY page, before a hero's first compile: heroWarm (08) + wuHero (10) patch it first; a 1 s sweep catches any other
heroWarm = (f => function (rec) { try { terPatchRec(rec); } catch (e) {} return f.apply(this, arguments); })(heroWarm);
wuHero = (f => function (rec) { try { terPatchRec(rec); } catch (e) {} return f.apply(this, arguments); })(wuHero);
setInterval(() => { try { for (const id in RECS) terPatchRec(RECS[id]); const P = SPOT.pend; for (let k = P.length - 1; k >= 0; k--) { const [m, MU, id] = P[k], im = m.map && m.map.image; if (!m.map) { P.splice(k, 1); continue; } if (im && im.width > 0) { P.splice(k, 1); if (spotDetect(m, MU) && id) SPOT.ids[id] = (SPOT.ids[id] || 0) + 1; } } } catch (e) {} }, 1000);
setTimeout(() => { if (window.JAX) window.JAX.spot = { SPOT, SPOTU, HERO_SPOT, detect: m => m.userData.terMU ? spotDetect(m, m.userData.terMU) : null, set: (id, hex) => { HERO_SPOT[id] = hex; const r = RECS[id]; if (r && r.scene) r.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.userData.terMU) m.userData.terMU.uSpotCol.value.set(hex); }); } }; }, 0);

// ---- (2067) TEAM PAINT TEXTURES (Colin's first re-textures, images/team_paint_textures/*.jpg -> images/heroes/team/<hero id>.webp): his armour / spot-colour regions
// painted in a LIME key green. A hero in TPT wears its file as its DEFAULT look (its skin 0: for BUNNY her white-armour skin, which he painted over), loaded like a
// skin (08 skinApply's sampler settings: flipY / colour space / wrap from the model's own map, 1024 on a phone); its materials switch to key mode with their own
// HUE WINDOW measured from the texture (linear-space hue of its green pixels, the 3rd..97th percentile +- 6 deg). Other skins of that hero (chosen in the locker)
// show as before. Perf MISC: TEAM PAINT TEXTURES ON / OFF (old maps), live.
const TPT = { on: (() => { try { return localStorage.getItem('santa.tpt2') === '1'; } catch (e) { return false; } })(), ids: { bunny: 1, havoc: 1, kilo: 1, rodeo: 1 }   /* (Colin, Dec 16) OFF by default: it tinted the heroes red everywhere; cyber4 (Honey) dropped, her file is mapped to the wrong model */, tex: {}, win: {}, st: {} };
function tptWindow(im) { try { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 128, 128); const d = g.getImageData(0, 0, 128, 128).data, H = [];
    const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    for (let i = 0; i < d.length; i += 4) { const r = lin(d[i]), gg = lin(d[i + 1]), b = lin(d[i + 2]), mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn; if (mx < .01 || dl / mx < .55 || mx !== gg) continue; const h = ((b - r) / dl + 2) * 60; if (h > 55 && h < 150) H.push(h); }
    if (H.length < 40) return null; H.sort((a, b) => a - b); return [Math.max(55, H[Math.floor(H.length * .03)] - 6), Math.min(150, H[Math.floor(H.length * .97)] + 6), H.length]; } catch (e) { return null; } }
function tptMats(rec) { const L = []; rec.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) if (m && m.map && !L.includes(m)) L.push(m); }); return L; }
function tptPut(rec, id) { const T = TPT.tex[id]; if (!T || !rec.scene) return; const on = TPT.on && (rec.skin == null || rec.skin === 0); const W = TPT.win[id];
  for (const m of tptMats(rec)) { const e = rec.skinMats && rec.skinMats.find(q => q.m === m); if (!m.userData.tptMap0) m.userData.tptMap0 = (e && e.map0) || m.map;
    if (on) m.map = T; else if (m.map === T) m.map = rec.skin && rec.def.skins && rec.def.skins[rec.skin] && rec.def.skins[rec.skin].map && SKINT[rec.def.skins[rec.skin].map] && SKINT[rec.def.skins[rec.skin].map].t || m.userData.tptMap0;
    const MU = m.userData.terMU; if (MU) { if (on && W) { MU.uSpotOn.value = 1; MU.uKeyA.value = W[0]; MU.uKeyB.value = W[1]; } else if (m.map !== T) { MU.uSpotOn.value = 0; MU.uKeyA.value = 100; MU.uKeyB.value = 140; } } }
  TPT.st[id] = on ? 'on' : 'off'; }
function tptLoad(rec) { const id = rec && rec.def && rec.def.id; if (!id || !TPT.ids[id] || !rec.scene) return; terPatchRec(rec); if (TPT.tex[id]) { tptPut(rec, id); return; } if (TPT.st[id] === 'loading') return; TPT.st[id] = 'loading';
  texL.load('./images/heroes/team/' + id + '.webp?v=' + BUILD, t0 => { TPT.win[id] = tptWindow(t0.image); const pr = typeof MEMSAFE !== 'undefined' && MEMSAFE.cap && typeof bmpShrinkTex === 'function' ? bmpShrinkTex(t0, 1024) : null;
    (pr ? pr.then(n => n || t0, () => t0) : Promise.resolve(t0)).then(t => { const o = tptMats(rec)[0], o0 = o && (o.userData.tptMap0 || o.map); if (o0) { t.flipY = o0.flipY; t.colorSpace = o0.colorSpace; t.wrapS = o0.wrapS; t.wrapT = o0.wrapT; t.minFilter = o0.minFilter; t.magFilter = o0.magFilter; t.generateMipmaps = o0.generateMipmaps; t.anisotropy = o0.anisotropy; t.offset.copy(o0.offset); t.repeat.copy(o0.repeat); t.rotation = o0.rotation; t.center.copy(o0.center); t.channel = o0.channel; }
      t.needsUpdate = true; try { renderer.initTexture(t); } catch (e) {} TPT.tex[id] = t; TPT.st[id] = 'ready'; tptPut(rec, id); }); }, undefined, () => { TPT.st[id] = 'missing'; }); }
heroWarm = (f => function (rec) { try { tptLoad(rec); } catch (e) {} return f.apply(this, arguments); })(heroWarm);
skinApply = (f => function (rec, i) { const r = f.apply(this, arguments); try { const id = rec && rec.def && rec.def.id; if (id && TPT.tex[id]) tptPut(rec, id); } catch (e) {} return r; })(skinApply);
setInterval(() => { try { for (const id in TPT.ids) { const r = RECS[id]; if (!r || !r.scene) continue; if (!TPT.st[id]) { tptLoad(r); continue; } const T = TPT.tex[id]; if (!T) continue;   /* a material made / swapped after the first put (the warm-up, a skin): put again */
    terPatchRec(r); if (TPT.on && (r.skin == null || r.skin === 0) && tptMats(r).some(m => m.map !== T || !m.userData.terMU || m.userData.terMU.uSpotOn.value < .5)) tptPut(r, id); } } catch (e) {} }, 1000);
setTimeout(() => { if (window.JAX) window.JAX.tpt = { TPT, rec: id => RECS[id], show: async (id, x, y, z, yaw) => { const def = CHARS_ALL.find(c => c.id === id); if (!def) return 'no def'; const r = await loadChar(def); try { heroWarm(r); } catch (e) {} const m = botClone(r); m.position.set(x, y, z); m.rotation.y = yaw; scene.add(m);   /* (debug) a hero stood in the scene in its idle */
    const a = r.act && r.act.idle; const src = a && (a.lo || a.up); if (src) { const mx = new THREE.AnimationMixer(m); mx.clipAction(src.getClip()).play(); mx.update(.4); } m.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return 'ok'; }, put: id => RECS[id] && tptPut(RECS[id], id), stat: () => Object.keys(TPT.ids).map(id => [id, TPT.st[id] || '-', TPT.win[id] ? TPT.win[id].map(v => Math.round(v)) : null]) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TEAM PAINT TEXTURES: ' + (TPT.on ? 'ON (his key-green re-textures)' : 'OFF (the old maps)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TPT.on = !TPT.on; try { localStorage.setItem('santa.tpt2', TPT.on ? '1' : '0'); } catch (er) {} l(); for (const id in TPT.ids) if (RECS[id] && TPT.tex[id]) tptPut(RECS[id], id); }); perfRow('MISC', b); }, 0);
