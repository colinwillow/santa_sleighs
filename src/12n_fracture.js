// ================================================================ (SANTA SLAYS, lane G) Cyanide's FRACTURE (colinwillow/jax 12n, head: pass 2-4 fixes + CRUMBLE) with the
// three 2128 houses (tools/fracture/houses.py, slice-1 surfaces, no neon / signs; warm lit windows). ?sb=fracture. Keys santa.frx*. Hooks: the end of this file. docs/FRACTURE.md.
// ================================================================ FRACTURE SANDBOX (sandbox ?sb=fracture; Colin, Dec 17: "houses that look like normal houses -- not
// blocks -- and blow apart into huge numbers of varied pieces, and it still runs on a phone. See how far we can push the same idea, optimised.")
// SLICE 1, no enemies. PASS 2 (Dec 18): the CITY SET -- a shop-house, a small tower, a noodle bar (neon, roll shutters, AC units, pipes, lit windows), night;
// her / grenade boxes follow the standing chunks, double-sided chunks, bullet pieces fly free, the chunk meshes uploaded at load (no first-break hitch).
// THE ASSETS are pre-fractured OFFLINE (tools/fracture/houses.py under the Blender pipeline's headless python + Draco): per house ONE glb with three meshes --
//   intact (the house as normal meshes), big (level 1: Voronoi chunks of every part), small (level 2: every big chunk fractured again) -- plus a json:
//   per big chunk its centre / box / part / neighbours / anchored / small range; per small its centre + half size. Cut faces carry their own core
//   surface (broken plaster, broken brick, raw wood, concrete, glass).
// DRAWING: one material (one shader program) for everything. Every vertex knows its chunk (_chunk) and its surface (_tile, a layer of one 12-layer
//   texture array drawn here at load). A chunk's POSE (position, scale, quaternion) is two texels of a float texture: the vertex shader moves the chunk.
//   So each house is 1 draw intact, then 2 draws broken (big + small), however many pieces fly: no per-piece draw, no per-piece material. The small mesh is
//   drawn only over the index range of the big chunks opened so far (the big chunks are Morton-ordered offline, so a blast's pieces sit close together).
// BREAKING: a hit / blast swaps the house's intact mesh for its big chunks. Only the chunks inside the blast go dynamic: the CORE breaks straight to small
//   chunks (level 2), the ring round it goes as big chunks. A bullet knocks a few small pieces out of the big chunk it hits. Then THE SUPPORT GRAPH
//   (chunk -> the chunks it touches; anchored = on the ground; glass / trim / shutters are WEAK: held, never holding) is walked from the ground: what
//   still connects HANGS, what doesn't COLLAPSES as one compound body per island (a roof falls as a roof). A body that lands hard breaks: an island into
//   a few slabs, a big chunk into its small chunks.
// PHYSICS (perf MISC: FRACTURE PHYSICS): RAPIER (default) = big chunks + islands are real rigid bodies (convex hulls) in their own Rapier world, landing
//   on the still-standing house (its chunks are fixed hulls) and on each other; the small chunks ride our own light solver (gravity, spin, a rubble
//   height grid of everything standing + settled: floors, wall tops, rubble piles, no piece-to-piece). OWN = everything on the light solver (no download).
//   OFF = no simulation: a broken piece just vanishes in dust (the render cost alone).
//   Bodies SLEEP fast (still for .35 s) and freeze into rubble (a fixed hull: the next pieces land on it). Small pieces lie for DEBRIS LIFETIME, then sink
//   into the ground and are gone. HARD CAPS: ACTIVE BODIES (awake big chunks + islands) and DEBRIS (awake small pieces): past the cap the oldest piece
//   freezes / sinks early. Dust puffs ride along (a puff per broken chunk, impacts, a trail off the fast ones -- all budgeted per frame).
// HUD (top left): bodies, debris, chunks drawn, draws, tris, frame ms, physics ms + RESET. Perf MISC: FRACTURE LEVEL / ACTIVE BODY CAP / DEBRIS CAP /
//   DEBRIS LIFETIME / PHYSICS + RESET. Debug: JAX.frx (state), JAX.frxBlast(x, y, z, R), JAX.frxShot(x, y, z).
var FRX = { crQ: [], clk: 0, coll: (() => { try { return localStorage.getItem('santa.frxcoll') === 'SLABS' ? 'SLABS' : 'CRUMBLE'; } catch (e) { return 'CRUMBLE'; } })(), wakeQ: [], chBoxes: 0, on: false, mix: false, C: [0, -192], ready: false, loading: false, err: null, houses: [], placed: false,
  phone: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
  lvl: 2, cap: 0, dcap: 0, life: 4, phys: 'RAPIER', bodies: [], debris: [], g: 18, W: null, wReady: false, colQ: [], acc: 0, msPh: 0, msPhS: 0, fx: 0, snd: 0,
  hud: null, hudT: 0, dc0: 0, tc0: 0, fT: 0, fms: 0, fmsS: 0, dirty: false, n: { blasts: 0, shots: 0 }, statics: [] };
/* (Santa, lane G, push d) WHERE: ?sb=fracture = the sandbox lot (sb); the MAIN GAME (no ?sb) = CITY: some of the city's satellite lots get a house (02 megaBuild,
   wrapped below), perf MISC: FRACTURE HOUSES IN THE CITY (santa.frxcity). Other sandboxes: off. */
FRX.sb = /[?&]sb=fracture\b/.test(location.search);
FRX.city = !FRX.sb && !/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('santa.frxcity') !== '0'; } catch (e) { return true; } })();
FRX.on = FRX.sb || FRX.city; FRX.types = {};
FRX.cap = FRX.phone ? 40 : 100; FRX.dcap = FRX.phone ? 450 : 1200;
for (const [k, key, lo, hi] of [['lvl', 'santa.frxlvl', 1, 2], ['cap', 'santa.frxcap', 4, 400], ['dcap', 'santa.frxdcap', 0, 4000], ['life', 'santa.frxlife', .5, 30]]) try { const v = parseFloat(localStorage.getItem(key)); if (v >= lo && v <= hi) FRX[k] = v; } catch (e) {}
try { const v = localStorage.getItem('santa.frxphys'); if (v === 'OWN' || v === 'OFF' || v === 'RAPIER') FRX.phys = v; } catch (e) {}
function frxShk(d) { try { shk('collapse', .35 * Math.max(0, 1 - d / 30), d); } catch (e) {} }   /* (Santa) a collapse shakes the camera (Cyanide's shk 'collapse') */
function frxSkip(cx, cz) { if (!FRX.sb) return false; const cs = CH.size; return Math.abs(cx * cs - FRX.C[0]) < 44 + cs / 2 && Math.abs(cz * cs - FRX.C[1]) < 30 + cs / 2; }
const FRXH = [{ f: 'house_a', x: -14, z: 2, y: 'yard_1' }, { f: 'house_b', x: 1, z: 1, y: 'yard_2' }, { f: 'house_c', x: 15.5, z: 2, y: 'yard_1' }, { f: 'house_g', x: 29, z: 2, y: 'yard_2' }];   /* (b213) + a snowy YARD in front of each */   /* (push c) + the GINGERBREAD cottage */   /* (Santa, lane G) the three 2128 houses: the colonial, the bungalow, the townhouse */
const FRXT = { SIDING: 0, SHINGLE: 1, BRICK: 2, PAINT: 3, PLASTER: 4, WOOD: 5, TRIM: 6, GLASS: 7, DOOR: 8, CONCRETE: 9, BRICKCUT: 10, FLOOR: 11, GLOWWIN: 12 };
const FRXWEAK = { glass: 1, trim: 1, shutter: 1, door: 1, ac: 1, pipe: 1, neon: 1, sign: 1, snow: 1, ice: 1 };
const FRXSND = { wall: 'imp_wood', roof: 'imp_wood', floor: 'imp_wood', trim: 'imp_wood', shutter: 'imp_wood', door: 'imp_wood', post: 'imp_wood', glass: 'imp_glass', found: 'imp_rock', chimney: 'imp_rock' };

// ---------------------------------------------------------------- THE SURFACES: one texture array, 12 layers of 512 px, drawn once (all tinted by the vertex colour)
function frxAtlas() { if (FRX.atlas) return FRX.atlas; const S = FRX.phone ? 256 : 320, N = 27,   /* (push d) 256 px on a phone: 9 MB, not 14 */ data = new Uint8Array(S * S * 4 * N), cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true }); let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const grit = (n, a, s0 = 1, s1 = 3, dark = true) => { for (let i = 0; i < n; i++) { const v = dark ? Math.floor(rnd() * 90) : 160 + Math.floor(rnd() * 95); g.fillStyle = `rgba(${v},${v},${v},${a * (.4 + rnd() * .6)})`; const s = s0 + rnd() * (s1 - s0); g.fillRect(rnd() * S, rnd() * S, s, s); } };
  const base = v => { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, 0, S, S); };
  const L = [
    () => { base(236); const n = 8, h = S / n; for (let i = 0; i < n; i++) { const y = i * h; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#c9c9c9'); gr.addColorStop(.12, '#f4f4f4'); gr.addColorStop(.85, '#e6e6e6'); gr.addColorStop(1, '#a8a8a8'); g.fillStyle = gr; g.fillRect(0, y, S, h); }   /* SIDING: 8 clapboards a tile (25 cm), a shadow line under each lap */
      for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(120,120,120,${.04 + rnd() * .05})`; g.lineWidth = 1; const y = rnd() * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + rnd() * 2 - 1); g.stroke(); } grit(900, .08, 1, 2); },
    () => { base(150); const rows = 10, h = S / rows; for (let r = 0; r < rows; r++) { let x = (r % 2) * -26 - rnd() * 20; while (x < S) { const w = 34 + rnd() * 30, v = 120 + Math.floor(rnd() * 70);   /* SHINGLES: staggered tabs, each its own grey, a dark gap + a shadow at the butt */
          g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, r * h, w - 3, h); g.fillStyle = 'rgba(30,30,30,.55)'; g.fillRect(x, r * h + h - 5, w, 5); g.fillStyle = 'rgba(20,20,20,.6)'; g.fillRect(x + w - 3, r * h, 3, h); x += w; } } grit(2500, .18, 1, 3); grit(800, .12, 1, 2, false); },
    () => { base(205); const rows = 16, h = S / rows, bw = S / 4; for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) { const x = c * bw + (r % 2) * bw / 2, v = 150 + Math.floor(rnd() * 70);   /* BRICK: running bond, mortar lines, every brick its own tone */
          g.fillStyle = `rgb(${v},${Math.floor(v * .97)},${Math.floor(v * .95)})`; g.fillRect(x + 3, r * h + 3, bw - 6, h - 6); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 3, r * h + h - 7, bw - 6, 4); } grit(2200, .14, 1, 3); },
    () => { base(238); grit(3000, .035, 1, 4); grit(1200, .04, 1, 3, false); },   /* PAINT (inside walls): a faint roller texture */
    () => { base(220); for (let i = 0; i < 1600; i++) { const v = 150 + Math.floor(rnd() * 90), s = 2 + rnd() * 12; g.fillStyle = `rgba(${v},${v},${v},.55)`; g.beginPath(); g.arc(rnd() * S, rnd() * S, s, 0, 7); g.fill(); }   /* PLASTER (broken): crumbly gypsum lumps + pits */
      grit(5000, .25, 1, 3); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 1 + rnd(); g.beginPath(); let x = rnd() * S, y = rnd() * S; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd() * 40 - 20; y += rnd() * 40 - 20; g.lineTo(x, y); } g.stroke(); } },
    () => { base(200); for (let i = 0; i < 140; i++) { const y = rnd() * S, v = 120 + Math.floor(rnd() * 90); g.strokeStyle = `rgba(${v},${v * .9 | 0},${v * .8 | 0},.5)`; g.lineWidth = 1 + rnd() * 4; g.beginPath(); g.moveTo(0, y);   /* WOOD: long grain + a few knots */
        for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i) * 4); g.stroke(); } for (let i = 0; i < 7; i++) { const x = rnd() * S, y = rnd() * S; for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(70,50,30,${.12 + k * .04})`; g.beginPath(); g.ellipse(x, y, k * 5, k * 2.2, 0, 0, 7); g.stroke(); } } grit(1500, .1, 1, 2); },
    () => { base(244); grit(1400, .03, 1, 3); },   /* TRIM: smooth paint */
    () => { const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(.42, '#2c2c2c'); gr.addColorStop(.5, '#9a9a9a'); gr.addColorStop(.56, '#303030'); gr.addColorStop(1, '#1e1e1e'); g.fillStyle = gr; g.fillRect(0, 0, S, S); },   /* GLASS: a dark pane + one reflection streak */
    () => { base(215); g.fillStyle = 'rgba(0,0,0,.28)'; for (const [x, y, w, h] of [[.14, .08, .3, .34], [.56, .08, .3, .34], [.14, .55, .3, .37], [.56, .55, .3, .37]]) { g.fillRect(x * S, y * S, w * S, h * S); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x * S + 6, y * S + 6, w * S - 12, h * S - 12); g.fillStyle = 'rgba(0,0,0,.28)'; }   /* DOOR: four raised panels + a knob */
      g.fillStyle = '#c9a23a'; g.beginPath(); g.arc(S * .86, S * .5, 9, 0, 7); g.fill(); grit(1200, .06, 1, 3); },
    () => { base(190); grit(6000, .18, 1, 3); grit(2500, .15, 1, 2, false); for (let i = 0; i < 25; i++) { g.strokeStyle = 'rgba(70,70,70,.25)'; g.beginPath(); let x = rnd() * S, y = rnd() * S; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd() * 60 - 30; y += rnd() * 60 - 30; g.lineTo(x, y); } g.stroke(); } },   /* CONCRETE */
    () => { base(170); for (let i = 0; i < 700; i++) { const v = 120 + Math.floor(rnd() * 100); g.fillStyle = `rgba(${v},${v * .92 | 0},${v * .88 | 0},.7)`; g.beginPath(); g.moveTo(rnd() * S, rnd() * S); for (let k = 0; k < 4; k++) g.lineTo(rnd() * S, rnd() * S); g.fill(); }   /* BROKEN BRICK: shards + grey mortar crumbs */
      for (let i = 0; i < 900; i++) { const v = 200 + Math.floor(rnd() * 40); g.fillStyle = `rgba(${v},${v},${v},.6)`; g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 2 + rnd() * 5); } grit(3000, .2, 1, 3); },
    () => { base(190); const n = 8, h = S / n; for (let i = 0; i < n; i++) { const v = 160 + Math.floor(rnd() * 60); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i * h, S, h - 3); g.fillStyle = 'rgba(30,20,10,.6)'; g.fillRect(0, i * h + h - 3, S, 3);   /* FLOOR: boards with joints + grain */
        const j = rnd() * S; g.fillRect(j, i * h, 3, h); } for (let i = 0; i < 160; i++) { const y = rnd() * S; g.strokeStyle = 'rgba(80,60,40,.18)'; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + rnd() * 3); g.stroke(); } },
  ];
  // (Santa, lane G) the slice-1 (2128) house surfaces 0-11 as they were + 12 = a warm LIT WINDOW (emissive). Cyanide's city layers (panels, metal, neon, signs) are gone.
  L.push(() => { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#f4f4f4'); gr.addColorStop(1, '#b8b8b8'); g.fillStyle = gr; g.fillRect(0, 0, S, S);   /* 12 A LIT WINDOW (emissive): blinds, a few dark shapes inside */
      g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < S * .55; y += 9) g.fillRect(0, y, S, 3); g.fillStyle = 'rgba(10,10,20,.55)'; for (let i = 0; i < 3; i++) { const w = 30 + rnd() * 70, h = 40 + rnd() * 120; g.fillRect(rnd() * (S - w), S - h, w, h); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, S, 8); g.fillRect(0, S - 8, S, 8); g.fillRect(0, 0, 8, S); g.fillRect(S - 8, 0, 8, S); });
  // (Santa, lane G, push b) WINTER: 13 = SNOW (soft drifts, blue hollows, sparkle), 14 = ICE (icicles: streaky, clear), 15 = NEEDLES (a wreath's fir)
  L.push(() => { base(246); for (let i = 0; i < 60; i++) { const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,165,200,.16)'); gr.addColorStop(1, 'rgba(150,165,200,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${.5 + rnd() * .5})`; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 1.5, 1 + rnd() * 1.5); } grit(500, .05, 1, 2); },
    () => { const gr = g.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, '#c8d6e6'); gr.addColorStop(.35, '#ffffff'); gr.addColorStop(.55, '#a9bdd4'); gr.addColorStop(1, '#e2ecf6'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${.15 + rnd() * .3})`; g.lineWidth = 1 + rnd() * 3; const x = rnd() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd() * 10 - 5, S); g.stroke(); } },
    () => { base(120); for (let i = 0; i < 2600; i++) { const v = 70 + Math.floor(rnd() * 150), x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = 6 + rnd() * 14; g.strokeStyle = `rgba(${v},${v},${v},.8)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  // (Santa, lane G, push c) 16-26 = lane C's GINGERBREAD tiles (textures/gingerbread/ginger_atlas_1k.webp: 4 x 4 cells of 256 px, an 8 px gutter): cookie, iced
  // panel, snowflake, crumb, chocolate shingles, icing drape, candy stripe, peppermint, gumdrop (greyed: the vertex colour tints it), cookie stone, frosted
  // window. True colour (the houses' vertex colour is white on them), flipped so the image's top is the face's top. No image (offline): flat stand-ins.
  for (const [ti, fb, grey] of [[0, '#b8743c'], [1, '#b8743c'], [3, '#b8743c'], [4, '#d9b07a'], [5, '#5a3018'], [6, '#f4efe6'], [7, '#e23a3a'], [8, '#e23a3a'], [9, '#cfcfcf', 1], [10, '#9a5e30'], [11, '#ffd27a']])
    L.push(() => { const im = FRX.ginImg; if (!im) { g.fillStyle = fb; g.fillRect(0, 0, S, S); grit(900, .1, 1, 3); return; }
      g.save(); g.translate(0, S); g.scale(1, -1); g.drawImage(im, (ti % 4) * 256 + 8, Math.floor(ti / 4) * 256 + 8, 240, 240, 0, 0, S, S); g.restore();
      if (grey) { const d = g.getImageData(0, 0, S, S), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = Math.min(255, (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) * 1.45); a[i] = a[i + 1] = a[i + 2] = l; } g.putImageData(d, 0, 0); } });
  for (let i = 0; i < N; i++) { g.clearRect(0, 0, S, S); L[i](); data.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); }
  const T = new THREE.DataArrayTexture(data, S, S, N); T.format = THREE.RGBAFormat; T.type = THREE.UnsignedByteType; T.colorSpace = THREE.SRGBColorSpace;
  T.wrapS = T.wrapT = THREE.RepeatWrapping; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = true; T.anisotropy = FRX.phone ? 2 : 4; T.needsUpdate = true;
  FRX.atlasMB = +(S * S * 4 * N * 1.33 / 1048576).toFixed(1); return (FRX.atlas = T); }

// ---------------------------------------------------------------- THE CHUNK SHADER: a MeshStandardMaterial + a pose fetch in the vertex shader + the atlas
const FRXVS = `attribute float _chunk; attribute float _tile; uniform highp sampler2D uFrxPose; uniform int uFrxW; varying float vFrxTile; varying vec2 vFrxUv;
vec3 frxRot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void frxPose(out vec4 P0, out vec4 Q) { int id = int(_chunk + .5); ivec2 c = ivec2((id % uFrxW) * 2, id / uFrxW); P0 = texelFetch(uFrxPose, c, 0); Q = texelFetch(uFrxPose, c + ivec2(1, 0), 0); }
`;
function frxPatchV(vs, normals) { let s = FRXVS + vs;
  if (normals) s = s.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { vec4 fP, fQ; frxPose(fP, fQ); objectNormal = frxRot(fQ, objectNormal); }');
  return s.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec4 fP, fQ; frxPose(fP, fQ); transformed = frxRot(fQ, transformed) * fP.w + fP.xyz; vFrxTile = _tile; vFrxUv = uv; }'); }
const FRXLIFT = { value: 0 };   /* (pass 4) a little light of their own at night (the city's glow on them): the buildings READ */
function frxMat(poseTex, W, tint, self) { const A = frxAtlas(), TN = new THREE.Vector3(...(tint || [1, 1, 1])), SL = { value: self || 0 };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0, envMapIntensity: .6, flatShading: true, side: THREE.DoubleSide });   /* (pass 2) double-sided: a broken wall never shows through */ m.name = 'frx chunks';   /* flat: every face is flat, the assets carry no normals */
  m.onBeforeCompile = sh => { sh.uniforms.uFrxPose = { value: poseTex }; sh.uniforms.uFrxW = { value: W }; sh.uniforms.uFrxAtlas = { value: A }; sh.uniforms.uFrxTint = { value: TN }; sh.uniforms.uFrxLift = FRXLIFT; sh.uniforms.uFrxSelf = SL;
    sh.vertexShader = frxPatchV(sh.vertexShader, false);
    sh.fragmentShader = 'uniform highp sampler2DArray uFrxAtlas; uniform vec3 uFrxTint; uniform float uFrxLift, uFrxSelf; varying float vFrxTile; varying vec2 vFrxUv;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n vec4 frxT = texture(uFrxAtlas, vec3(vFrxUv, floor(vFrxTile + .5))); diffuseColor.rgb *= frxT.rgb * (abs(vFrxTile) < .5 ? uFrxTint : vec3(1.));')   /* (pass 4) the facade tinted per building */
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float frxL = floor(vFrxTile + .5); totalEmissiveRadiance += diffuseColor.rgb * ((frxL == 12. ? .75 : frxL == 13. ? .1 : frxL == 26. ? .85 : 0.) + uFrxLift + uFrxSelf); }')   /* (pass 2) LIT windows, NEON, signs glow */
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = abs(vFrxTile - 7.0) < .5 || abs(vFrxTile - 14.0) < .5 ? .12 : vFrxTile > 19.5 && vFrxTile < 24.5 ? .38 : clamp(roughnessFactor * (1.15 - .35 * frxT.g), .35, 1.0);'); };
  m.customProgramCacheKey = () => 'frx1';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = sh => { sh.uniforms.uFrxPose = { value: poseTex }; sh.uniforms.uFrxW = { value: W }; sh.vertexShader = frxPatchV(sh.vertexShader, false); sh.fragmentShader = 'varying float vFrxTile; varying vec2 vFrxUv;\n' + sh.fragmentShader; };
  d.customProgramCacheKey = () => 'frx1d'; return { m, d }; }
function frxPoseTex(n) { const W = 64, H = Math.max(1, Math.ceil(n / W)), a = new Float32Array(W * 2 * H * 4); const t = new THREE.DataTexture(a, W * 2, H, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return { t, a, W }; }

// ---------------------------------------------------------------- loading: the glb (Draco) + json per house; the rubble grid; the lawn
// (big push) DRACO REORDERS TRIANGLES when it packs a mesh, so the json's i0..i1 (which triangles are big chunk b's splinters) pointed at the WRONG
// splinters: a broken house drew somebody else's. Put the small mesh's triangles back in chunk order once, at load, and read i0..i1 off the sorted index.
function frxSortSmall(J, G) { let m = null; G.scene.traverse(o => { if (o.isMesh && o.name === 'small') m = o; }); if (!m || !m.geometry.index) return;
  const ix = m.geometry.index, A = ix.array, ch = m.geometry.attributes._chunk, n = A.length / 3 | 0, N = J.small.length, at = new Uint32Array(N + 1), id = new Uint32Array(n);
  for (let t = 0; t < n; t++) { const c = Math.min(N - 1, Math.max(0, Math.round(ch.getX(A[t * 3])))); id[t] = c; at[c + 1]++; }
  for (let c = 0; c < N; c++) at[c + 1] += at[c];
  let bad = 0; const own = new Int32Array(N).fill(-1); J.big.forEach((b, i) => { for (let k = b.s0; k < b.s0 + b.sn; k++) own[k] = i; });
  for (let t = 0; t < n; t++) { const b = J.big[own[id[t]]]; if (!b || t * 3 < b.i0 || t * 3 >= b.i1) bad++; }
  const B = new A.constructor(A.length), w = at.slice(); for (let t = 0; t < n; t++) { const d = w[id[t]]++ * 3; B[d] = A[t * 3]; B[d + 1] = A[t * 3 + 1]; B[d + 2] = A[t * 3 + 2]; }
  A.set(B); ix.needsUpdate = true; let moved = 0; for (const b of J.big) { const i0 = at[b.s0] * 3, i1 = at[b.s0 + b.sn] * 3; if (i0 !== b.i0 || i1 !== b.i1) moved++; b.i0 = i0; b.i1 = i1; }
  (FRX.sorted || (FRX.sorted = {}))[J.name || '?'] = { tris: n, wasWrong: bad, rangesChanged: moved }; }
async function frxLoad() { if (FRX.loading || FRX.ready) return; FRX.loading = true; const t0 = performance.now();
  try {
    await new Promise(res => { const im = new Image(); im.onload = () => { FRX.ginImg = im; res(); }; im.onerror = () => { console.warn('[fracture] no gingerbread atlas'); res(); }; im.src = './textures/gingerbread/ginger_atlas_1k.webp?v=' + BUILD; });   /* (push c) lane C's tiles, before the atlas is drawn */
    frxAtlas(); const ox = FRX.C[0], oz = FRX.C[1];
    const types = FRX.sb ? [...new Set(FRXH.flatMap(D => [D.f, D.y].filter(Boolean)))] : FRXCITY.types.concat(FRXCITY.yards);
    await Promise.all(types.map(f => Promise.all([fetch('./models/fracture/' + f + '.json?v=' + BUILD).then(r => r.json()),   /* each asset ONCE: instances share its geometry (GPU buffers) */
      new Promise((res, rej) => gltfLoader.load('./models/fracture/' + f + '.glb?v=' + BUILD, res, undefined, rej))]).then(([J, G]) => { frxSortSmall(J, G); FRX.types[f] = { J, G }; })));
    FRXG.st = new Map(); FRXG.rub = new Map();
    if (FRX.sb) { for (const D of FRXH) { const H = frxPlace(D, ox + D.x, oz + D.z); if (H && D.y) H.yard = frxYard(H, D.y); }
      FRX.houses.forEach((H, hi) => { if (H.J.blocks && H.J.blocks.length) frxBlocks(H, hi); });   /* (pass 3) BLOCK + FRACTURE: its blocks, the game's own cells */
      frxLawn(); try { TIME.mode = 'NIGHT'; } catch (e) {} }   /* (pass 2) the sandbox at NIGHT (in memory: his saved time is untouched; his weather stands) */
    FRX.ready = true; FRX.loadMs = Math.round(performance.now() - t0);
    console.log('[fracture] loaded', Object.entries(FRX.types).map(([f, T]) => f + ' ' + T.J.big.length + ' big / ' + T.J.small.length + ' small').join(', '), FRX.loadMs, 'ms', FRX.city ? '(city lots)' : '');
    if (FRX.phys === 'RAPIER') frxRapier();
  } catch (e) { FRX.err = String(e && e.message || e); console.warn('[fracture] load', e); }
  FRX.loading = false; }
// (push d) a HOUSE INSTANCE: its own pose textures, chunk state, collision + grid entries over the type's shared buffers. frxFree undoes all of it.
// THE FIRST-BREAK HITCH (pass 2): a type's chunk meshes are drawn ONCE at scale 0 the first time it is placed (the upload happens then, not on the first hit).
// (b194) A HOUSE TURNED in quarter turns (D.k = 0..3, its front = +z turned by k x 90 deg about up): the type's json is turned ONCE per k (centres, boxes,
// collision, small pieces, hulls: frxYawJ) so every box test stays world-axis-aligned; the shader keeps the type's own geometry and every pose written
// gets the turn folded in (q_world * H.yq). k = 0 is the type itself.
const _frYQ = new THREE.Quaternion(), FRXUP = new THREE.Vector3(0, 1, 0);
function frxYawJ(J, k) { k = ((k % 4) + 4) % 4; if (!k) return J; J._yaw = J._yaw || []; if (J._yaw[k]) return J._yaw[k];
  const a = k * Math.PI / 2, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), R = (x, z) => [x * c + z * sn, -x * sn + z * c];
  const P = v => { const [x, z] = R(v[0], v[2]); return [x, v[1], z]; }, Bx = (lo, hi) => { const A = R(lo[0], lo[2]), B = R(hi[0], hi[2]); return [[Math.min(A[0], B[0]), lo[1], Math.min(A[1], B[1])], [Math.max(A[0], B[0]), hi[1], Math.max(A[1], B[1])]]; };
  const [lo, hi] = Bx(J.lo, J.hi), Y = Object.assign({}, J, { lo, hi, _base: J, _k: k, _yaw: null,
    parts: J.parts.map(q => { const [l, h] = Bx(q.lo, q.hi); return Object.assign({}, q, { lo: l, hi: h, col: (q.col || []).map(([a0, b0]) => Bx(a0, b0)) }); }),
    big: J.big.map(b => { const [l, h] = Bx(b.lo, b.hi); return Object.assign({}, b, { c: P(b.c), lo: l, hi: h }); }),
    small: J.small.map(q => Object.assign({}, q, { c: P(q.c), h: k % 2 ? [q.h[2], q.h[1], q.h[0]] : q.h })),
    eaves: (J.eaves || []).map(e => { const a = P([e[0], e[1], e[2]]), b = P([e[3], e[4], e[5]]); return [...a, ...b, e[6]]; }),
    porch: (J.porch || []).map(e => { const a = P([e[0], e[1], e[2]]), b = P([e[3], e[4], e[5]]); return [...a, ...b, e[6]]; }),
    wins: (J.wins || []).map(w => { const c0 = P([w[0], w[1], w[2]]), n = R(w[5], w[6]); return [...c0, w[3], w[4], n[0], n[1], w[7], w[5], w[6]]; }) });
  return (J._yaw[k] = Y); }
function frxHulls(J, G) { const Jb = J._base || J; if (!Jb._hull) { let src = null; G.scene.traverse(o => { if (o.isMesh && o.name === 'big') src = o; }); const g = src.geometry, pos = g.attributes.position, ch = g.attributes._chunk, n = Jb.big.length, L = Array.from({ length: n }, () => []);
    for (let i = 0; i < pos.count; i++) { const c = Math.round(ch.getX(i)); if (c >= 0 && c < n) L[c].push(pos.getX(i), pos.getY(i), pos.getZ(i)); } Jb._hull = L.map(a => { const f = new Float32Array(a.length); f.set(a); return f; }); }
  if (J === Jb) return Jb._hull; if (!J._hull) { const k = J._k, a = k * Math.PI / 2, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
    J._hull = Jb._hull.map(f => { const o = new Float32Array(f.length); for (let i = 0; i < f.length; i += 3) { o[i] = f[i] * c + f[i + 2] * sn; o[i + 1] = f[i + 1]; o[i + 2] = -f[i] * sn + f[i + 2] * c; } return o; }); } return J._hull; }
// (b213) SNOWY STREETS: a YARD (tools/fracture/houses.py yard_1 / yard_2: a picket fence, a mailbox, a snowman, the ploughed snowbank along the curb, a
// pile, a lit lamp post, a parked car snowed in) in front of a house: the house's front line + .2 m, turned with it. Its own instance (1 draw intact),
// breakable + synced like the houses; freed with its house.
function frxYard(H, f) { const T = FRX.types[f], Tb = FRX.types[H.D.f]; if (!T || !Tb) return null; const k = H.D.k || 0, a = k * Math.PI / 2, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), hz = Tb.J.hi[2] + .2;
  const Y = frxPlace({ f, k }, H.x + hz * sn, H.z + hz * c); if (Y) Y.yardOf = H; return Y; }
function frxPlace(D, x, z) { const T = FRX.types[D.f]; if (!T) return null;
  const H = frxHouse(D, frxYawJ(T.J, D.k || 0), T.G, x, z); H.D = D; FRX.houses.push(H); frxGridAdd(H);
  if (!T.warm) { T.warm = 1; const A = H.B.P.a; for (let i = 0; i < H.nb; i++) A[i * 8 + 3] = 0; H.B.P.t.needsUpdate = true; H.B.m.visible = H.S.m.visible = true; H.S.m.geometry.addGroup(0, 3, 0);
    H.warmB = H.warmS = 0; H.warmF = 1; H.warmT = 0; H.B.m.onAfterRender = () => { H.warmB++; }; H.S.m.onAfterRender = () => { H.warmS++; }; }
  if (FRX.W) { H.col = new Array(H.nb).fill(null); for (let i = 0; i < H.nb; i++) FRX.colQ.push([H, i]); FRX.wReady = false; }
  return H; }
function frxFree(H) { const k = FRX.houses.indexOf(H); if (k < 0) return; FRX.houses.splice(k, 1);
  for (const B of FRX.bodies.slice()) if (B.H === H) { frxRubUnstatic(B); frxBodyGone(B); }
  FRX.debris = FRX.debris.filter(D => D.H !== H); FRX.sinking = FRX.debris.filter(D => D.sink > 0).length; FRX.crQ = FRX.crQ.filter(c => c.H !== H); FRX.colQ = FRX.colQ.filter(c => c[0] !== H);
  if (H.col && FRX.W) for (let i = 0; i < H.nb; i++) frxColDrop(H, i);
  const drop = s => { let j = STATIC.indexOf(s); if (j >= 0) STATIC.splice(j, 1); j = FRX.statics.indexOf(s); if (j >= 0) FRX.statics.splice(j, 1); };
  for (const L of H.pStatic) for (const s of L) drop(s); for (const s of H.bBox) if (s) { try { frxUnstat(s); } catch (e) {} drop(s); }
  frxLightsOff(H); frxGridDel(H); scene.remove(H.grp);
  for (const M of [H.I, H.B, H.S]) { try { M.P.t.dispose(); [].concat(M.m.material).forEach(m => m.dispose()); M.m.customDepthMaterial.dispose(); } catch (e) {} }   /* (the geometry's buffers are the type's: kept) */
  FRX.dirty = true; }
function frxHouse(D, J, G, x, z) { const H = { yq: new THREE.Quaternion().setFromAxisAngle(FRXUP, (J._k || 0) * Math.PI / 2), name: J.name, J, x, z, broken: false, opened: 0, sLo: 1e9, sHi: -1, nb: J.big.length, ns: J.small.length, parts: J.parts };
  const grp = H.grp = new THREE.Group(); grp.position.set(x, 0, z); grp.name = 'fracture ' + J.name; scene.add(grp);
  const meshes = {}; G.scene.traverse(o => { if (o.isMesh) meshes[o.name] = o; });
  const mk = (name, n) => { const src = meshes[name]; if (!src) throw new Error(J.name + ': no ' + name + ' mesh'); const P = frxPoseTex(n), M = frxMat(P.t, P.W, D.tint, D.self), sg = new THREE.BufferGeometry(); for (const k in src.geometry.attributes) sg.setAttribute(k, src.geometry.attributes[k]); sg.setIndex(src.geometry.index); { if (!src.geometry.boundingSphere) src.geometry.computeBoundingSphere(); const bs = src.geometry.boundingSphere; sg.boundingSphere = J._k ? new THREE.Sphere(new THREE.Vector3(0, bs.center.y, 0), bs.radius + Math.hypot(bs.center.x, bs.center.z)) : bs; }   /* (b194) turned: a sphere about the turn's axis */ const m = new THREE.Mesh(sg, M.m);   /* own groups, SHARED buffers */
    m.customDepthMaterial = M.d; m.castShadow = m.receiveShadow = true; m.name = 'fracture ' + J.name + ' ' + name; grp.add(m); return { m, P }; };
  H.I = mk('intact', 1); H.I.P.a.set([0, 0, 0, 1, H.yq.x, H.yq.y, H.yq.z, H.yq.w]); H.I.P.t.needsUpdate = true;
  H.B = mk('big', H.nb); H.S = mk('small', H.ns); H.S.m.material = [H.S.m.material]; H.S.m.geometry.clearGroups(); H.sR = []; H.B.m.visible = H.S.m.visible = false; H.B.m.frustumCulled = H.S.m.frustumCulled = false;
  // rest state
  H.bSt = new Int8Array(H.nb); H.bLeft = new Int16Array(H.nb); H.bHp = new Float32Array(H.nb); H.sSt = new Int8Array(H.ns); H.bBody = new Array(H.nb).fill(null);
  for (let i = 0; i < H.nb; i++) { const b = J.big[i]; H.bLeft[i] = b.sn; H.bHp[i] = FRXWEAK[J.parts[b.p].k] ? 1 : 3; }
  frxRestPoses(H);
  // the big chunks' hull points (chunk-relative), from the big mesh
  H.hull = frxHulls(J, G);   /* (push d) once per type (and turn) */
  // her collision: the parts' boxes (world), each part's share of its chunks still standing
  H.partN = new Int16Array(J.parts.length); H.partAlive = new Int16Array(J.parts.length); for (const b of J.big) H.partN[b.p]++; H.partAlive.set(H.partN);
  H.pSplit = new Uint8Array(J.parts.length); H.bBox = new Array(H.nb).fill(null); H.partBigs = J.parts.map(() => []); J.big.forEach((b, i) => H.partBigs[b.p].push(i));
  H.pStatic = J.parts.map(p => (p.col || []).map(([a, b]) => { const s = { min: new THREE.Vector3(a[0] + x, a[1], a[2] + z), max: new THREE.Vector3(b[0] + x, b[1], b[2] + z), m: null, surf: 'wood', frx: 1 }; STATIC.push(s); FRX.statics.push(s); return s; }));
  return H; }
function frxRestPoses(H) { const J = H.J, B = H.B.P.a, S = H.S.P.a;
  const y = H.yq; for (let i = 0; i < H.nb; i++) { const c = J.big[i].c; B.set([c[0], c[1], c[2], 1, y.x, y.y, y.z, y.w], i * 8); }
  for (let i = 0; i < H.ns; i++) { const c = J.small[i].c; S.set([c[0], c[1], c[2], 0, y.x, y.y, y.z, y.w], i * 8); }
  H.B.P.t.needsUpdate = H.S.P.t.needsUpdate = true; }
// THE RUBBLE GRID (the light solver's world): 25 cm cells over the lot; each cell lists the STANDING big chunks over it (bottom / top) + the settled rubble.
// floorAt(x, z, y) = the highest top at or under y (+ a step); a cell holding something that spans y blocks a piece's sideways move.
const FRXG = { cs: .25, x0: 0, z0: 0, nx: 0, nz: 0, st: null, rub: null };
function frxGK(gx, gz) { return (gx + 65536) * 131072 + (gz + 65536); }   /* (push d) UNBOUNDED: the houses can be anywhere in the city (+-16 km at .25 m) */
function frxGridAdd(H) { H.bCells = []; const cs = FRXG.cs; for (let i = 0; i < H.nb; i++) { const b = H.J.big[i], L = [];
    const x0 = Math.floor((H.x + b.c[0] + b.lo[0]) / cs), x1 = Math.floor((H.x + b.c[0] + b.hi[0]) / cs), z0 = Math.floor((H.z + b.c[2] + b.lo[2]) / cs), z1 = Math.floor((H.z + b.c[2] + b.hi[2]) / cs);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) { const k = frxGK(gx, gz); let a = FRXG.st.get(k); if (!a) FRXG.st.set(k, a = []); a.push({ H, i, bot: b.c[1] + b.lo[1], top: b.c[1] + b.hi[1] }); L.push(k); }
    H.bCells.push(L); } }
function frxGridDel(H) { for (const L of H.bCells || []) for (const k of L) { const a = FRXG.st.get(k); if (!a) continue; const b = a.filter(e => e.H !== H); if (b.length) FRXG.st.set(k, b); else FRXG.st.delete(k); }
  const cs = FRXG.cs, J = H.J; for (let gx = Math.floor((H.x + J.lo[0] - 6) / cs); gx <= Math.floor((H.x + J.hi[0] + 6) / cs); gx++) for (let gz = Math.floor((H.z + J.lo[2] - 6) / cs); gz <= Math.floor((H.z + J.hi[2] + 6) / cs); gz++) FRXG.rub.delete(frxGK(gx, gz)); }
function frxCell(x, z) { return frxGK(Math.floor(x / FRXG.cs), Math.floor(z / FRXG.cs)); }
function frxStanding(e) { const H = e.H, s = H.bSt[e.i]; return s === 0 || (s === 1 && H.bLeft[e.i] > 0); }
function frxFloor(x, z, y, loose) { const k = frxCell(x, z); let f = 0; if (k < 0) return 0; const a = loose ? null : FRXG.st.get(k); if (a) for (const e of a) if (e.top <= y + .3 && e.top > f && frxStanding(e)) f = e.top;
  const r = FRXG.rub.get(k); if (r) for (const e of r) if (e.top <= y + .3 && e.top > f) f = e.top;
  if (FRX.blkOn) for (let yy = y + .2; yy > Math.max(f, y - 1.6); yy -= CELL) if (cellAt(x, yy, z)) { const t = (Math.floor(yy / CELL) + 1) * CELL; if (t > f && t <= y + .3) f = t; break; }   /* (pass 3) the block house's cells */
  return f; }
function frxWall(x, z, y) { const k = frxCell(x, z); if (k < 0) return false; const a = FRXG.st.get(k); if (a) for (const e of a) if (e.bot < y - .05 && e.top > y + .3 && frxStanding(e)) return true; return false; }
function frxRubAdd(lo, hi, own) { const cs = FRXG.cs; for (let gx = Math.floor(lo.x / cs); gx <= Math.floor(hi.x / cs); gx++) for (let gz = Math.floor(lo.z / cs); gz <= Math.floor(hi.z / cs); gz++) {
  const k = frxGK(gx, gz); let a = FRXG.rub.get(k); if (!a) FRXG.rub.set(k, a = []); let e; if (a.length < 6) a.push(e = { bot: lo.y, top: hi.y }); else { a.sort((p, q) => p.top - q.top); a[0] = e = { bot: lo.y, top: Math.max(hi.y, a[0].top) }; } if (own) (own.rubE || (own.rubE = [])).push([a, e]); } }
function frxLawn() { // (pass 2) a city lot: a concrete pavement round the buildings + a dark street strip in front (2 draws)
  const mk = (w, d, x, z, col, rep, off) => { const t = GTEX && GTEX.cem ? GTEX.cem.clone() : null; if (t) { t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / rep, d / rep); t.colorSpace = THREE.SRGBColorSpace; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: col, map: t, roughness: .85, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off * 2 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); m.receiveShadow = true; scene.add(m); return m; };
  FRX.lawn = mk(80, 48, FRX.C[0], FRX.C[1] - 10, 0x80838e, 3, -1); FRX.lawn.name = 'fracture pavement';
  FRX.paths = mk(76, 9, FRX.C[0], FRX.C[1] + 16.5, 0x34363e, 6, -2); FRX.paths.name = 'fracture street'; }
// ---------------------------------------------------------------- RAPIER (its own world: gravity FRX.g; the standing chunks as fixed hulls, made a few a frame)
function frxRapier() { if (FRX.W || !FRX.on) return; if (typeof RPH === 'undefined') return; if (!RPH.ready) { if (!RPH.loading) rphLoad(); setTimeout(frxRapier, 300); return; }
  const R = RPH.R, W = FRX.W = new R.World({ x: 0, y: -FRX.g, z: 0 }); W.timestep = 1 / 60;
  W.createCollider(R.ColliderDesc.cuboid(20000, 1, 20000).setTranslation(0, -1, 0).setFriction(.9).setRestitution(.05));
  FRX.fixed = W.createRigidBody(R.RigidBodyDesc.fixed()); FRX.colQ.length = 0;
  for (const H of FRX.houses) { H.col = new Array(H.nb).fill(null); for (let i = 0; i < H.nb; i++) if (H.bSt[i] === 0 || H.bSt[i] === 1) FRX.colQ.push([H, i]); if (H.blk) { H.blk.col = new Map(); for (const K of H.blk.keys) FRX.colQ.push([H, -1, K]); } } FRX.wReady = false; }
function frxHullDesc(H, i) { const R = RPH.R; let d = null; try { d = R.ColliderDesc.convexHull(H.hull[i]); } catch (e) {} if (!d) { const b = H.J.big[i]; d = R.ColliderDesc.cuboid(Math.max(.02, (b.hi[0] - b.lo[0]) / 2), Math.max(.02, (b.hi[1] - b.lo[1]) / 2), Math.max(.02, (b.hi[2] - b.lo[2]) / 2)); } return d.setFriction(.8).setRestitution(.05); }
function frxColPump() { if (!FRX.W || !FRX.colQ.length) { if (FRX.W && !FRX.wReady) FRX.wReady = true; return; } const t0 = performance.now();
  while (FRX.colQ.length && performance.now() - t0 < 3) { const [H, i, K] = FRX.colQ.shift(); if (i < 0) { const c = cells.get(K); if (c && !H.blk.col.has(K)) H.blk.col.set(K, FRX.W.createCollider(RPH.R.ColliderDesc.cuboid(CELL / 2, CELL / 2, CELL / 2).setTranslation((c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL).setFriction(.8), FRX.fixed)); continue; }
    if (H.col[i] || !(H.bSt[i] === 0 || H.bSt[i] === 1)) continue; const b = H.J.big[i]; H.col[i] = FRX.W.createCollider(frxHullDesc(H, i).setTranslation(H.x + b.c[0], b.c[1], H.z + b.c[2]), FRX.fixed); } }
function frxColDrop(H, i) { if (H.col && H.col[i]) { try { FRX.W.removeCollider(H.col[i], false); } catch (e) {} H.col[i] = null; } }

// ---------------------------------------------------------------- bodies: B = one big chunk, C = an island (compound), S = one small piece (always the light solver)
const _frQ = new THREE.Quaternion(), _frV = new THREE.Vector3(), _frV2 = new THREE.Vector3();
function frxUseRapier() { return FRX.phys === 'RAPIER' && FRX.W && FRX.wReady; }
function frxActive() { let n = 0; for (const b of FRX.bodies) if (!b.rest && (b.rb || !frxUseRapier())) n++; return n; }   /* (pass 4) the cap counts the RIGID bodies */
function frxOwnActive() { let n = 0; for (const b of FRX.bodies) if (!b.rest && !b.rb) n++; return n; }
function frxGrounded(B) { const h = [(B.hi.x - B.lo.x) / 2, (B.hi.y - B.lo.y) / 2, (B.hi.z - B.lo.z) / 2], bot = B.p.y + (B.hi.y + B.lo.y) / 2 - frxSupportY(B.q, h); return bot - frxFloor(B.p.x, B.p.z, bot + .3) < .35; }
function frxDemote(B) { if (B.rb && FRX.W) { try { FRX.W.removeRigidBody(B.rb); } catch (e) {} } B.rb = null; }   /* off Rapier, on with the light solver, same pose + velocity */
function frxUnrest(B) { if (!B.rest) return; B.rest = false; B.still = 0; B.posed = false; if (B.rubE) { for (const [a, e] of B.rubE) { const k = a.indexOf(e); if (k >= 0) a.splice(k, 1); } B.rubE = null; } frxRubUnstatic(B);
  if (B.rb) { if (frxActive() < FRX.cap) { try { B.rb.setBodyType(RPH.R.RigidBodyType.Dynamic, true); } catch (e) {} } else frxDemote(B); } }
function frxBodyMake(H, ids, v, w, noRb) { // ids: big chunk ids (1 = a chunk, more = an island)
  const J = H.J; let cx = 0, cy = 0, cz = 0, m = 0; for (const i of ids) { const b = J.big[i], mv = Math.max(.002, b.v); cx += b.c[0] * mv; cy += b.c[1] * mv; cz += b.c[2] * mv; m += mv; } cx /= m; cy /= m; cz /= m;
  const B = { t: ids.length > 1 ? 'C' : 'B', H, ids, off: ids.map(i => { const c = J.big[i].c; return [c[0] - cx, c[1] - cy, c[2] - cz]; }), p: new THREE.Vector3(H.x + cx, cy, H.z + cz), q: new THREE.Quaternion(), v: v.clone(), w: w ? w.clone() : new THREE.Vector3(),
    age: 0, still: 0, rest: false, mass: m, pv: v.clone(), lo: new THREE.Vector3(1e9, 1e9, 1e9), hi: new THREE.Vector3(-1e9, -1e9, -1e9), rb: null, dust: 0 };
  ids.forEach((i, k) => { const b = J.big[i], o = B.off[k]; B.lo.min(_frV.set(o[0] + b.lo[0], o[1] + b.lo[1], o[2] + b.lo[2])); B.hi.max(_frV.set(o[0] + b.hi[0], o[1] + b.hi[1], o[2] + b.hi[2])); H.bSt[i] = 2; H.bBody[i] = B; });
  if (frxUseRapier() && !noRb) { const R = RPH.R, rb = B.rb = FRX.W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(B.p.x, B.p.y, B.p.z).setLinvel(v.x, v.y, v.z).setAngvel(B.w).setLinearDamping(.05).setAngularDamping(.35).setCanSleep(true));
    ids.forEach((i, k) => { const o = B.off[k]; FRX.W.createCollider(frxHullDesc(H, i).setTranslation(o[0], o[1], o[2]).setDensity(FRXWEAK[J.parts[J.big[i].p].k] ? .5 : 1), rb); }); }
  FRX.bodies.push(B); return B; }
function frxBodyGone(B) { const k = FRX.bodies.indexOf(B); if (k >= 0) FRX.bodies.splice(k, 1); if (B.rb && FRX.W) { try { FRX.W.removeRigidBody(B.rb); } catch (e) {} } B.rb = null; }
// a body to rubble: it stays where it lies (a fixed hull in Rapier, its box in the rubble grid)
// she collides with SETTLED big rubble: a STATIC box per resting chunk (its box shrunk -- a rotated chunk's box overstates it), at most FRX.rubMax
FRX.rubS = []; FRX.rubMax = 160;
function frxRubStatic(B, lo, hi) { if (FRX.rubS.length >= FRX.rubMax || hi.y - lo.y < .22) return; const cx = (lo.x + hi.x) / 2, cz = (lo.z + hi.z) / 2, hx = (hi.x - lo.x) * .36, hz = (hi.z - lo.z) * .36;
  const s = { min: new THREE.Vector3(cx - hx, lo.y, cz - hz), max: new THREE.Vector3(cx + hx, lo.y + (hi.y - lo.y) * .8, cz + hz), m: null, surf: 'stone', frx: 2 }; STATIC.push(s); FRX.rubS.push(s); (B.st || (B.st = [])).push(s); }
function frxRubUnstatic(B) { if (!B.st) return; for (const s of B.st) { let k = STATIC.indexOf(s); if (k >= 0) STATIC.splice(k, 1); k = FRX.rubS.indexOf(s); if (k >= 0) FRX.rubS.splice(k, 1); } B.st = null; }
function frxRest(B) { if (B.rest) return; B.rest = true; B.v.set(0, 0, 0); B.w.set(0, 0, 0); if (B.rb) { try { B.rb.setBodyType(RPH.R.RigidBodyType.Fixed, false); } catch (e) {} }
  const lo = _frV.set(1e9, 1e9, 1e9), hi = _frV2.set(-1e9, -1e9, -1e9); for (const [sx, sy, sz] of [[0, 0, 0], [1, 1, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0]]) { const c = new THREE.Vector3(sx ? B.hi.x : B.lo.x, sy ? B.hi.y : B.lo.y, sz ? B.hi.z : B.lo.z).applyQuaternion(B.q).add(B.p); lo.min(c); hi.max(c); }
  if (B.t === 'C') { for (const i of B.ids) { const b = B.H.J.big[i], o = B.off[B.ids.indexOf(i)], c = new THREE.Vector3(o[0], o[1], o[2]).applyQuaternion(B.q).add(B.p); const lo2 = new THREE.Vector3(c.x - .3, c.y - .3, c.z - .3), hi2 = new THREE.Vector3(c.x + .3, c.y + Math.min(.5, (b.hi[1] - b.lo[1]) / 2), c.z + .3); frxRubAdd(lo2, hi2, B); frxRubStatic(B, lo2, hi2); } }
  else { frxRubAdd(lo, hi, B); frxRubStatic(B, lo, hi); } B.wlo = lo.clone(); B.whi = hi.clone(); }
// small pieces: the light solver only (no piece-to-piece): gravity, spin, the rubble grid; they lie for DEBRIS LIFETIME, sink and are gone
function frxSmall(H, si, v, w) { if (FRX.phys === 'OFF') { frxSmallHide(H, si); return null; } const s = H.J.small[si];
  const D = { H, i: si, p: new THREE.Vector3(H.x + s.c[0], s.c[1], H.z + s.c[2]), q: new THREE.Quaternion(), v: v.clone(), w: w || new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), h: s.h, age: 0, rest: 0, sink: 0, lie: FRX.life * rand(.75, 1.25) };
  H.sSt[si] = 2; FRX.debris.push(D); if (FRX.debris.length - FRX.sinking > FRX.dcap) frxDebrisCap(); return D; }
function frxSmallHide(H, si) { H.sSt[si] = 5; const a = H.S.P.a; a[si * 8 + 3] = 0; H.sDirty = true; }
function frxDebrisCap() { let over = FRX.debris.length - FRX.sinking - FRX.dcap; for (const D of FRX.debris) { if (over <= 0) break; if (!D.sink) { D.sink = .001; D.fast = 1; FRX.sinking++; over--; } } }
FRX.sinking = 0;

// ---------------------------------------------------------------- breaking
function frxBreakHouse(H) { if (H.broken) return; H.broken = true; H.I.m.visible = false; H.B.m.visible = true; }
function frxOpen(H, i) { // a big chunk -> its small chunks, in place (static)
  if (H.bSt[i] !== 0) return; const b = H.J.big[i]; H.bSt[i] = 1; H.B.P.a[i * 8 + 3] = 0; H.bDirty = true; const S = H.S.P.a;
  for (let k = b.s0; k < b.s0 + b.sn; k++) { if (H.sSt[k] === 0) { H.sSt[k] = 1; S[k * 8 + 3] = 1; } } H.sDirty = true; H.opened++;
  frxSRange(H, b); H.S.m.visible = true; }
// THE SMALL MESH draws only the opened chunks' index ranges: up to 6 groups (the nearest runs merged; big chunks are Morton-ordered, so a blast's
// chunks are mostly one run). Groups = draws: 1-6 for the small mesh instead of 1 over everything between the first and the last opened chunk.
function frxSRange(H, b) { (H.sR || (H.sR = [])).push([b.i0, b.i1]); H.sRDirty = true; }
function frxSGroups(H) { H.sRDirty = false; const L = H.sR.slice().sort((a, q) => a[0] - q[0]), M = [];
  for (const r of L) { const t = M[M.length - 1]; if (t && r[0] <= t[1]) t[1] = Math.max(t[1], r[1]); else M.push([r[0], r[1]]); }
  while (M.length > 6) { let k = 0, g = 1e12; for (let i = 0; i < M.length - 1; i++) { const d = M[i + 1][0] - M[i][1]; if (d < g) { g = d; k = i; } } M[k][1] = M[k + 1][1]; M.splice(k + 1, 1); }
  H.sR = M.map(r => r.slice()); const G = H.S.m.geometry; G.clearGroups(); for (const [a, q] of M) G.addGroup(a, q - a, 0); H.sTris = M.reduce((n, r) => n + (r[1] - r[0]) / 3, 0); }
// (pass 2, his: "grenades bounce off an invisible wall") HER / GRENADE / ROCKET BOXES FOLLOW WHAT STANDS: a whole part is its own box(es) until its
// first chunk goes; then the part's boxes are swapped for ONE box per standing chunk (its box, 8 % in), and each goes when its chunk goes. Weak parts
// (glass, trim, signs...) get none once broken. Rockets / bullets also use frxAt (the chunks themselves).
function frxStat(H, j) { const b = H.J.big[j], k = .92, c = b.c, s = { min: new THREE.Vector3(H.x + c[0] + b.lo[0] * k, c[1] + b.lo[1] * k, H.z + c[2] + b.lo[2] * k), max: new THREE.Vector3(H.x + c[0] + b.hi[0] * k, c[1] + b.hi[1] * k, H.z + c[2] + b.hi[2] * k), m: null, surf: 'stone', frx: 3 };
  STATIC.push(s); H.bBox[j] = s; FRX.chBoxes++; }
function frxUnstat(s) { const k = STATIC.indexOf(s); if (k >= 0) STATIC.splice(k, 1); }
function frxLeave(H, i) { // a big chunk stops standing: the part's share, her boxes, the fixed hull, the support graph
  const p = H.J.big[i].p; H.partAlive[p]--;
  if (!H.pSplit[p]) { H.pSplit[p] = 1; for (const s of H.pStatic[p]) frxUnstat(s); if (!FRXWEAK[H.J.parts[p].k] && H.pStatic[p].length) for (const j of H.partBigs[p]) if (j !== i && (H.bSt[j] === 0 || H.bSt[j] === 1)) frxStat(H, j); }
  if (H.bBox[i]) { frxUnstat(H.bBox[i]); H.bBox[i] = null; FRX.chBoxes--; }
  frxColDrop(H, i); FRX.dirty = true; { const b = H.J.big[i]; FRX.wakeQ.push([H.x + b.c[0] + b.lo[0] - .35, b.c[1] + b.lo[1], H.z + b.c[2] + b.lo[2] - .35, H.x + b.c[0] + b.hi[0] + .35, H.z + b.c[2] + b.hi[2] + .35]); } }   /* (pass 4) what lay on it wakes (frxWake) */
function frxSmallOut(H, si, v, w) { // one static small piece of an opened chunk flies
  if (H.sSt[si] !== 1) return; const s = H.J.small[si], b = s.b; frxSmall(H, si, v, w); H.bLeft[b]--; if (H.bLeft[b] === Math.floor(H.J.big[b].sn * .5)) frxLeave(H, b); if (H.bLeft[b] <= 0) H.bSt[b] = 4; }
function frxShatter(H, i, v, spread = 3) { // a big chunk -> all its small pieces flying (level 2) or the chunk as a body (level 1)
  const st = H.bSt[i]; if (FRX.lvl < 2) { if (st === 0) { if (FRX.phys === 'OFF') { frxGone(H, i); return; } frxCapRoom(); frxBodyMake(H, [i], v, new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))); frxLeave(H, i); } return; }
  if (st === 0) frxOpen(H, i); const b = H.J.big[i];
  for (let k = b.s0; k < b.s0 + b.sn; k++) if (H.sSt[k] === 1) frxSmallOut(H, k, _frV.set(v.x + rand(-spread, spread), v.y + rand(-spread * .4, spread), v.z + rand(-spread, spread)));
  H.bSt[i] = 4; }
function frxGone(H, i) { if (H.bSt[i] === 0) { H.B.P.a[i * 8 + 3] = 0; H.bDirty = true; frxLeave(H, i); } H.bSt[i] = 4; const b = H.J.big[i]; if (FRX.fx < 6) { FRX.fx++; frxDust(H.x + b.c[0], b.c[1], H.z + b.c[2], 1.2); } }
function frxCapRoom() { // a HARD cap: (pass 4) the oldest rigid body settles if it is down + slow, else it falls on with the light solver (nothing freezes in the air)
  if (frxUseRapier()) { for (let guard = 0; guard < 64 && frxActive() >= FRX.cap; guard++) { let best = null; for (const B of FRX.bodies) if (!B.rest && B.rb && (!best || B.age > best.age)) best = B; if (!best) break;
      if (best.v.lengthSq() < 1 && frxGrounded(best)) frxRest(best); else frxDemote(best); }
    for (let guard = 0; guard < 64 && frxOwnActive() > FRX.cap * 3; guard++) { let best = null; for (const B of FRX.bodies) if (!B.rest && !B.rb && (!best || B.age > best.age)) best = B; if (!best) break; frxOverflow(best); }
    return; }
  for (let guard = 0; guard < 64 && frxActive() >= FRX.cap; guard++) { let best = null; for (const B of FRX.bodies) if (!B.rest && (!best || B.age > best.age)) best = B; if (!best) break; frxOverflow(best); } }
function frxOverflow(best) { // past every cap: down + slow -> rubble; a chunk in the air -> its small pieces; an island in the air -> dust (its chunks gone)
  if (best.v.lengthSq() < 1 && frxGrounded(best)) { frxRest(best); return; }
  if (best.t === 'B' && FRX.lvl >= 2) { const H = best.H, i = best.ids[0], o = best.off[0], p = new THREE.Vector3(o[0], o[1], o[2]).applyQuaternion(best.q).add(best.p), q = best.q.clone(), v = best.v.clone(); frxBodyGone(best); frxChunkPieces(H, i, p, q, v); return; }
  const H = best.H; frxBodyGone(best); for (const i of best.ids) { H.B.P.a[i * 8 + 3] = 0; H.bSt[i] = 4; } H.bDirty = true; if (FRX.fx < 10) { FRX.fx++; frxDust(best.p.x, best.p.y, best.p.z, 2, 3); } }
function frxCapRoomOld() {
  for (let guard = 0; guard < 64 && frxActive() >= FRX.cap; guard++) { let best = null; for (const B of FRX.bodies) if (!B.rest && (!best || (B.v.lengthSq() < 4) > (best.v.lengthSq() < 4) || ((B.v.lengthSq() < 4) === (best.v.lengthSq() < 4) && B.age > best.age))) best = B;
    if (!best) return; if (best.v.lengthSq() < 9 || FRX.lvl < 2 || best.t === 'C') frxRest(best); else { const H = best.H, i = best.ids[0], o = best.off[0], p = new THREE.Vector3(o[0], o[1], o[2]).applyQuaternion(best.q).add(best.p), q = best.q.clone(), v = best.v.clone(); frxBodyGone(best); frxChunkPieces(H, i, p, q, v); } } }
function frxDust(x, y, z, s = 1, n = 1) { if (typeof puff !== 'function') return; for (let k = 0; k < n; k++) puff(new THREE.Vector3(x + rand(-.3, .3) * s, y + rand(-.2, .3) * s, z + rand(-.3, .3) * s), new THREE.Vector3(rand(-.8, .8), rand(.2, 1), rand(-.8, .8)),
  rand(1.1, 2.2), .5 * s, 1.9 * s, facH(0xc4bba9), facH(0x8f877a), false, .55, 1.6, .35); }
function frxHit(p, R) { return FRX.houses.filter(H => p.x > H.x + H.J.lo[0] - R && p.x < H.x + H.J.hi[0] + R && p.z > H.z + H.J.lo[2] - R && p.z < H.z + H.J.hi[2] + R && p.y < H.J.hi[1] + R); }
function frxDist(H, i, p) { const b = H.J.big[i], cx = H.x + b.c[0], cy = b.c[1], cz = H.z + b.c[2]; const dx = Math.max(cx + b.lo[0] - p.x, 0, p.x - cx - b.hi[0]), dy = Math.max(cy + b.lo[1] - p.y, 0, p.y - cy - b.hi[1]), dz = Math.max(cz + b.lo[2] - p.z, 0, p.z - cz - b.hi[2]); return Math.hypot(dx, dy, dz); }
// A BLAST (03_fx explode -> here): the core to small pieces, the ring as big chunks, the near rubble kicked
function frxBlast(p, R = 2.3, power = 1) { if (!FRX.ready) return; const Hs = frxHit(p, R * 2); if (!Hs.length && !FRX.bodies.length && !FRX.debris.length) return; FRX.n.blasts++;
  const Re = R * 1.55 * Math.max(.6, power), Rc = Re * .55, out = new THREE.Vector3();
  for (const H of Hs) { let any = false;
    for (let i = 0; i < H.nb; i++) { const st = H.bSt[i]; if (st !== 0 && st !== 1) continue; const d = frxDist(H, i, p), weak = FRXWEAK[H.J.parts[H.J.big[i].p].k]; if (d > (weak ? Re * 1.5 : Re)) continue;   /* (bug 2) glass / trim / signs go first: 1.5 x the reach */ if (!any) { any = true; frxBreakHouse(H); }
      const b = H.J.big[i]; out.set(H.x + b.c[0] - p.x, b.c[1] - p.y + .4, H.z + b.c[2] - p.z); const L = out.length() || 1; out.multiplyScalar(1 / L); const k = 1 - d / Re, sp = (6 + 16 * k) * power;
      if (d < Rc || weak || st === 1 || FRX.bodies.length >= FRX.cap * 3) frxShatter(H, i, out.clone().multiplyScalar(sp).add(_frV2.set(0, 2.5 * k, 0)), 2 + 3 * k);
      else if (FRX.phys === 'OFF') frxGone(H, i);
      else { frxCapRoom(); frxBodyMake(H, [i], out.clone().multiplyScalar(sp * .55), new THREE.Vector3(rand(-4, 4), rand(-4, 4), rand(-4, 4)).multiplyScalar(k + .3)); frxLeave(H, i); }
      if (FRX.fx < 10 && Math.random() < .35) { FRX.fx++; frxDust(H.x + b.c[0], b.c[1], H.z + b.c[2], 1.1); } }
    if (any) { FRX.dirty = true; if (FRX.snd < 2) { FRX.snd++; try { sfxSet('crash', .9, .85, 1.05, p, true); } catch (e) {} } } }
  for (const B of FRX.bodies) { const d = B.p.distanceTo(p); if (d > Re * 1.2) continue; out.copy(B.p).sub(p).normalize().multiplyScalar((1 - d / (Re * 1.2)) * 9 * power); B.v.add(out); if (B.rest) { if (B.t !== 'B' || frxActive() >= FRX.cap) { B.v.set(0, 0, 0); continue; } B.rest = false; B.still = 0; B.posed = false; frxRubUnstatic(B); if (B.rb) try { B.rb.setBodyType(RPH.R.RigidBodyType.Dynamic, true); } catch (e) {} } if (B.rb) try { B.rb.setLinvel(B.v, true); } catch (e) {} }   /* settled rubble wakes only while the cap has room */
  for (const D of FRX.debris) { if (D.sink) continue; const d = D.p.distanceTo(p); if (d > Re * 1.2) continue; out.copy(D.p).sub(p).normalize().multiplyScalar((1 - d / (Re * 1.2)) * 10 * power); D.v.add(out).add(_frV2.set(0, 3, 0)); D.rest = 0; }
  frxDust(p.x, p.y, p.z, 1.6, 4); }
// (bug 1) MELEE + SLAM (09 melSweep / slamImpact -> here): a close impact -- the small pieces within R of p fly off along dir (+ out), weak parts in reach
// shatter whole, and a heavy one (power >= 1.4: a finisher, a smash, the slam) breaks the chunks it lands square on. Returns the pieces knocked out.
function frxImpact(p, R, power = 1, dir = null) { if (!FRX.ready) return 0; const Hs = frxHit(p, R); let n = 0; const out = new THREE.Vector3();
  for (const H of Hs) { const J = H.J; for (let i = 0; i < H.nb; i++) { const st = H.bSt[i]; if (st !== 0 && st !== 1) continue; const d = frxDist(H, i, p); if (d > R) continue; const b = J.big[i], weak = FRXWEAK[J.parts[b.p].k];
      if (!n) frxBreakHouse(H); out.set(H.x + b.c[0] - p.x, b.c[1] - p.y, H.z + b.c[2] - p.z).normalize(); if (dir) out.multiplyScalar(.45).addScaledVector(dir, .9); out.y += .35;
      const sp = (5 + 6 * power) * (1 - d / R * .5);
      if (weak || (power >= 1.4 && d < R * .45) || FRX.lvl < 2) { frxShatter(H, i, out.clone().multiplyScalar(sp), 2); n += 4; continue; }
      if (st === 0) frxOpen(H, i); const lp = _frV.set(p.x - H.x, p.y, p.z - H.z);
      for (let k = b.s0; k < b.s0 + b.sn; k++) { if (H.sSt[k] !== 1) continue; const c = J.small[k].c; if ((c[0] - lp.x) ** 2 + (c[1] - lp.y) ** 2 + (c[2] - lp.z) ** 2 > R * R) continue;
        frxSmallOut(H, k, _frV2.copy(out).multiplyScalar(sp * rand(.7, 1.2)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(0, 2), rand(-1.5, 1.5))), new THREE.Vector3(rand(-12, 12), rand(-12, 12), rand(-12, 12))); n++; } }
    if (n) { FRX.dirty = true; if (FRX.fx < 8) { FRX.fx++; frxDust(p.x, p.y, p.z, .5 + R * .3, 2); } } }
  FRX.n.impacts = (FRX.n.impacts || 0) + (n ? 1 : 0); return n; }
// A BULLET (09 bulletHit -> here): a few small pieces knocked out of the chunk it hit (level 1: the chunk's hit points, then the chunk)
function frxShot(p, dir, dmg = 1) { if (!FRX.ready) return null; const Hs = frxHit(p, .3); for (const H of Hs) { const i = frxChunkAt(H, p, .04); if (i < 0) continue; FRX.n.shots++; frxBreakHouse(H);
    const J = H.J, b = J.big[i], kind = J.parts[b.p].k, v = new THREE.Vector3(-dir.x, -dir.y * .5 + .45, -dir.z).normalize().multiplyScalar(rand(4, 6.5));   /* (pass 2) a real kick back toward the gun */
    if (FRX.lvl >= 2) { if (H.bSt[i] === 0) frxOpen(H, i); const lp = _frV.set(p.x - H.x, p.y, p.z - H.z), L = []; for (let k = b.s0; k < b.s0 + b.sn; k++) if (H.sSt[k] === 1) { const c = J.small[k].c; L.push([(c[0] - lp.x) ** 2 + (c[1] - lp.y) ** 2 + (c[2] - lp.z) ** 2, k]); }
      L.sort((a, q) => a[0] - q[0]); const n = kind === 'glass' ? L.length : Math.min(L.length, Math.max(1, Math.round(dmg * (1 + Math.random() * 1.6)))); for (let k = 0; k < n; k++) frxSmallOut(H, L[k][1], _frV2.copy(v).add(new THREE.Vector3(rand(-1.5, 1.5), rand(0, 2), rand(-1.5, 1.5))), new THREE.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)));
      if (kind === 'glass') H.bSt[i] = 4; }
    else { H.bHp[i] -= dmg; if (H.bHp[i] <= 0) frxShatter(H, i, v); }
    if (FRX.fx < 8) { FRX.fx++; frxDust(p.x, p.y, p.z, .45); } FRX.dirty = true; return kind === 'floor' || kind === 'roof' ? 'block_wood' : kind === 'wall' || kind === 'found' || kind === 'post' ? 'stone' : 'block_metal'; } return null; }
function frxCGrid(H) { const g = H.cg = { c: 1, x0: H.J.lo[0] - .1, z0: H.J.lo[2] - .1, nx: 0, nz: 0, L: null }; g.nx = Math.ceil((H.J.hi[0] - g.x0 + .1) / g.c); g.nz = Math.ceil((H.J.hi[2] - g.z0 + .1) / g.c); g.L = Array.from({ length: g.nx * g.nz }, () => []);
  H.J.big.forEach((b, i) => { for (let gx = Math.max(0, Math.floor((b.c[0] + b.lo[0] - .1 - g.x0) / g.c)); gx <= Math.min(g.nx - 1, Math.floor((b.c[0] + b.hi[0] + .1 - g.x0) / g.c)); gx++) for (let gz = Math.max(0, Math.floor((b.c[2] + b.lo[2] - .1 - g.z0) / g.c)); gz <= Math.min(g.nz - 1, Math.floor((b.c[2] + b.hi[2] + .1 - g.z0) / g.c)); gz++) g.L[gx * g.nz + gz].push(i); }); }
function frxChunkAt(H, p, tol) { const J = H.J, lx = p.x - H.x, ly = p.y, lz = p.z - H.z; let best = -1, bd = 1e9; if (!H.cg) frxCGrid(H); const g = H.cg, gx = Math.floor((lx - g.x0) / g.c), gz = Math.floor((lz - g.z0) / g.c); if (gx < 0 || gz < 0 || gx >= g.nx || gz >= g.nz) return -1;
  for (const i of g.L[gx * g.nz + gz]) { const st = H.bSt[i]; if (st !== 0 && !(st === 1 && H.bLeft[i] > 0)) continue; const b = J.big[i]; if (lx < b.c[0] + b.lo[0] - tol || lx > b.c[0] + b.hi[0] + tol || ly < b.c[1] + b.lo[1] - tol || ly > b.c[1] + b.hi[1] + tol || lz < b.c[2] + b.lo[2] - tol || lz > b.c[2] + b.hi[2] + tol) continue;
    if (st === 1) { let hit = false; for (let k = b.s0; k < b.s0 + b.sn && !hit; k++) { if (H.sSt[k] !== 1) continue; const s = J.small[k]; if (Math.abs(lx - s.c[0]) < s.h[0] + tol && Math.abs(ly - s.c[1]) < s.h[1] + tol && Math.abs(lz - s.c[2]) < s.h[2] + tol) hit = true; } if (!hit) continue; }
    const d = (lx - b.c[0]) ** 2 + (ly - b.c[1]) ** 2 + (lz - b.c[2]) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
function frxAt(p) { if (!FRX.ready || !FRX.on) return false; for (const H of FRX.houses) { if (!H.broken) { if (p.x > H.x + H.J.lo[0] && p.x < H.x + H.J.hi[0] && p.z > H.z + H.J.lo[2] && p.z < H.z + H.J.hi[2] && p.y < H.J.hi[1] && frxChunkAt(H, p, 0) >= 0) return true; continue; }
  if (p.x > H.x + H.J.lo[0] && p.x < H.x + H.J.hi[0] && p.z > H.z + H.J.lo[2] && p.z < H.z + H.J.hi[2] && p.y < H.J.hi[1] && frxChunkAt(H, p, 0) >= 0) return true; } return false; }

const FRXLV = { k: .38, step: 1 };
function frxLevels(H) { if (H.lv) return H.lv; const J = H.J, top = J.hi[1], h = []; for (let y = .5; y < top - .3; y += FRXLV.step) h.push(y); const a = new Float32Array(h.length), e = new Array(H.nb).fill(null);
  J.big.forEach((b, i) => { const k = J.parts[b.p].k; if (FRXWEAK[k] || k === 'floor' || k === 'roof' || k === 'found') return;   /* the foundation / steps stand on the ground themselves */ const y0 = b.c[1] + b.lo[1], y1 = b.c[1] + b.hi[1], ar = b.v / Math.max(.1, y1 - y0);   /* walls, posts, the chimney, the foundation carry */
    let k0 = -1, k1 = -1; h.forEach((y, k) => { if (y0 <= y && y1 >= y) { if (k0 < 0) k0 = k; k1 = k; a[k] += ar; } }); if (k0 >= 0) e[i] = [k0, k1, ar]; });
  const mx = Math.max(0, ...a); for (let k = 0; k < a.length; k++) if (a[k] < mx * .25) a[k] = 0;   /* a level that is only a porch / a sign is no storey */
  return (H.lv = { h, a, e }); }
// (pass 3) BLOCK + FRACTURE: the house's block boxes (json) laid as the game's own 0.5 m cells -- they break / fall like the city's blocks (melee, slam,
// shots, blasts, block collapse). The two support systems meet both ways: a fractured chunk resting on a block top (bb) stands only while blocks are
// under it; the slab cells resting on the fractured walls (anchored by their STATIC boxes when laid) lose their anchor once no chunk is under them, and
// the block collapse takes them down. A check every .4 s catches blocks broken under a house nothing has hit yet.
function frxBlocks(H, hi) { FRX.blkOn = true; const B = H.blk = { keys: [], band: [], sids: [], col: new Map() }, cs = CELL;
  H.J.blocks.forEach(([x0, y0, z0, x1, y1, z1, fam], bi) => { const sid = 7700000 + hi * 10 + bi; B.sids.push(sid); const col = FAMCOL[fam] ?? 0x56525e;
    const f = v => Math.floor(v / cs + 1e-6), c = v => Math.ceil(v / cs - 1e-6);   /* every cell the box touches (the walls' tops included) */
    for (let i = f(H.x + x0); i < c(H.x + x1); i++) for (let j = f(y0); j < c(y1); j++) for (let k = f(H.z + z0); k < c(H.z + z1); k++) {
      addCell(i, j, k, col, sid, fam); const K = key(i, j, k), cl = cells.get(K); if (!cl) continue; B.keys.push(K);
      if (y0 > 0 && j === f(y0)) { B.band.push([K, (i + .5) * cs, j * cs, (k + .5) * cs, sid]); if (frxChunkAt(H, new THREE.Vector3((i + .5) * cs, j * cs - .12, (k + .5) * cs), .3) >= 0) cl.anchored = true; } } });   /* a band cell over a fractured wall (within .3 m) is held by it */
  try { cellsDirty(); } catch (e) {} }
function frxOnBlock(H, i) { const b = H.J.big[i], y = b.c[1] + b.lo[1] - .2; for (const [fx, fz] of [[0, 0], [-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { const x = H.x + b.c[0] + (fx < 0 ? b.lo[0] : b.hi[0]) * Math.abs(fx) * 2 * (fx ? 1 : 0), z = H.z + b.c[2] + (fz < 0 ? b.lo[2] : b.hi[2]) * Math.abs(fz) * 2 * (fz ? 1 : 0); if (cellAt(x, y, z)) return true; } return false; }
function frxBlkCheck() { for (const H of FRX.houses) { if (!H.blk) continue; if (FRX.W && H.blk.col) for (const [K, c] of H.blk.col) if (!cells.has(K)) { try { FRX.W.removeCollider(c, false); } catch (e) {} H.blk.col.delete(K); }   /* a broken cell's cuboid goes */ if (!H.broken) { let lost = false; for (let i = 0; i < H.nb && !lost; i++) if (H.J.big[i].bb && !frxOnBlock(H, i)) lost = true; if (lost) { frxBreakHouse(H); FRX.dirty = true; } } else FRX.dirty = true; } }
// ---------------------------------------------------------------- THE SUPPORT GRAPH: from the ground through the standing chunks; weak parts are held, never holding
function frxSupport() { FRX.dirty = false; const t0 = performance.now();
  for (const H of FRX.houses) { if (!H.broken) continue; const J = H.J, n = H.nb, up = new Uint8Array(n), alive = i => { const s = H.bSt[i]; return s === 0 || (s === 1 && H.bLeft[i] > J.big[i].sn * .5); }; const q = [];
    for (let i = 0; i < n; i++) if (alive(i) && (J.big[i].a || (J.big[i].bb && H.blk && frxOnBlock(H, i))) && !FRXWEAK[J.parts[J.big[i].p].k]) { up[i] = 1; q.push(i); }   /* on the ground, or on a block that is still there */
    while (q.length) { const i = q.pop(), wi = FRXWEAK[J.parts[J.big[i].p].k]; for (const j of J.big[i].n) if (!up[j] && alive(j) && (!wi || FRXWEAK[J.parts[J.big[j].p].k])) { up[j] = 1; q.push(j); } }   /* a weak part holds only other weak parts (glass in its frame), never a wall */
    // (bug 3, his: "a whole floor wiped out and the building above just hangs") STRUCTURE: at every 1 m level, the standing load-bearing cross-section
    // (strong chunks spanning it: volume / height) vs the intact one; the LOWEST level under FRXLV.k loses everything wholly above it (it falls too)
    if (J.lo[1] < .5) { const L = frxLevels(H), cur = new Float32Array(L.h.length); for (let i = 0; i < n; i++) { if (!alive(i)) continue; const e = L.e[i]; if (e) for (let k = e[0]; k <= e[1]; k++) cur[k] += e[2]; }
      let fail = -1; for (let k = 0; k < L.h.length; k++) if (L.a[k] > .05 && cur[k] < L.a[k] * FRXLV.k) { fail = k; break; } H.lvFail = fail;
      if (fail >= 0) { const y = L.h[fail]; for (let i = 0; i < n; i++) if (up[i] && J.big[i].c[1] + J.big[i].lo[1] >= y - .05) up[i] = 0; } }
    // (pass 3) the slab's cells that rested on the walls: no standing chunk under them any more -> unanchored, and the block collapse decides
    if (H.blk) { const ss = new Set(), pr = new THREE.Vector3(); for (const [K, x, y, z, sid] of H.blk.band) { const c = cells.get(K); if (!c || !c.anchored) continue; if (frxChunkAt(H, pr.set(x, y - .12, z), .3) >= 0) continue; c.anchored = false; ss.add(sid); FRX.n.unanch = (FRX.n.unanch || 0) + 1; }
      if (ss.size) try { collapse([...ss]); cellsDirty(); } catch (e) { console.warn('[fracture] block collapse', e); } }
    // the rest falls: one body per island
    const seen = new Uint8Array(n); let falls = 0;
    for (let i = 0; i < n; i++) { if (up[i] || seen[i] || !alive(i)) continue; const isl = [], st = [i]; seen[i] = 1;
      while (st.length) { const a = st.pop(); isl.push(a); for (const j of J.big[a].n) if (!seen[j] && !up[j] && alive(j)) { seen[j] = 1; st.push(j); } }
      falls++; frxFall(H, isl); }
    // an opened chunk's leftover pieces whose chunk no longer counts: they drop
    for (let i = 0; i < n; i++) if (H.bSt[i] === 1 && !alive(i) && H.bLeft[i] > 0) { const b = J.big[i]; for (let k = b.s0; k < b.s0 + b.sn; k++) if (H.sSt[k] === 1) frxSmallOut(H, k, _frV.set(rand(-1, 1), rand(-.5, .5), rand(-1, 1))); }
    if (falls && FRX.snd < 3) { FRX.snd++; try { sfxSet('rumble', .8, .8, 1, new THREE.Vector3(H.x, 2, H.z), true); } catch (e) {} } }
  FRX.msSup = +(performance.now() - t0).toFixed(2); }
function frxFall(H, isl) { // an unsupported island: the opened chunks in it go to pieces, the rest falls as ONE body (OFF: it is gone)
  const keep = []; for (const i of isl) { if (H.bSt[i] === 1) { const b = H.J.big[i]; for (let k = b.s0; k < b.s0 + b.sn; k++) if (H.sSt[k] === 1) frxSmallOut(H, k, _frV.set(rand(-.6, .6), 0, rand(-.6, .6))); H.bSt[i] = 4; } else keep.push(i); }
  if (!keep.length) return; for (const i of keep) frxLeave(H, i);
  if (FRX.phys === 'OFF') { for (const i of keep) frxGone(H, i); return; }
  if (FRX.coll === 'CRUMBLE') { frxCrumble(H, keep); return; }   /* (pass 5) the blocks' way */
  if (keep.length > 160) { keep.sort((a, b) => H.J.big[a].c[1] - H.J.big[b].c[1]); const g = Math.ceil(keep.length / 130); for (let k = 0; k < g; k++) frxFallBody(H, keep.slice(Math.floor(k * keep.length / g), Math.floor((k + 1) * keep.length / g))); return; }   /* (bug 3) a tall top falls as storey slabs */
  frxFallBody(H, keep); }
// (pass 5, his: "it isn't as smooth as our blocks") THE CRUMBLE (COLLAPSE: CRUMBLE, default): an unsupported island lets go the way the blocks do -- chunk by
// chunk, all sharing the island's drift, released BOTTOM-UP in a fast cascade (35 ms a metre), each on the LIGHT solver (no Rapier cost): it lands on the
// rubble grid, sleeps fast, big rubble stays (small pieces fade). Past the light solver's cap a released chunk goes to its small pieces, past the debris cap
// to dust. SLABS = the old way (the island as one rigid compound, broken on landing). Rapier stays for the capped hero chunks a blast throws.
function frxCrumble(H, keep) { const J = H.J; let y0 = 1e9, cx = 0, cz = 0; for (const i of keep) { const b = J.big[i]; y0 = Math.min(y0, b.c[1]); cx += b.c[0]; cz += b.c[2]; } cx /= keep.length; cz /= keep.length;
  const drift = new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)), now = FRX.clk || 0;
  for (const i of keep) { const b = J.big[i]; H.bSt[i] = 2; const out = new THREE.Vector3(b.c[0] - cx, 0, b.c[2] - cz); const L = out.length() || 1; out.multiplyScalar(.6 / L);
    FRX.crQ.push({ H, i, t: now + (b.c[1] - y0) * .035 + Math.random() * .06, v: drift.clone().add(out).add(new THREE.Vector3(rand(-.4, .4), rand(-.6, 0), rand(-.4, .4))) }); }
  FRX.crQ.sort((a, b) => a.t - b.t);
  if (FRX.fx < 10) { FRX.fx++; frxDust(H.x + cx, y0 + 1, H.z + cz, 1.6, 3); } if (keep.length >= 15 && typeof player !== 'undefined') frxShk(Math.hypot(player.pos.x - H.x - cx, player.pos.z - H.z - cz)); }
function frxCrumbleTick() { const Q = FRX.crQ; let n = 0; while (Q.length && Q[0].t <= FRX.clk && n < 60) { const e = Q.shift(), H = e.H, i = e.i; n++; if (H.bSt[i] !== 2 || H.bBody[i]) continue;
    const gone = () => { H.B.P.a[i * 8 + 3] = 0; H.bDirty = true; H.bSt[i] = 4; if (FRX.fx < 8 && Math.random() < .3) { FRX.fx++; const b = H.J.big[i]; frxDust(H.x + b.c[0], b.c[1], H.z + b.c[2], 1.1); } };   /* (it has left already: no second frxLeave) */
    if (FRX.phys === 'OFF') { gone(); continue; }
    if (frxOwnActive() >= FRX.cap * 3) { const b = H.J.big[i]; if (FRX.lvl >= 2 && FRX.debris.length - FRX.sinking < FRX.dcap) frxChunkPieces(H, i, new THREE.Vector3(H.x + b.c[0], b.c[1], H.z + b.c[2]), new THREE.Quaternion(), e.v); else gone(); continue; }
    const B = frxBodyMake(H, [i], e.v, new THREE.Vector3(rand(-1.2, 1.2), rand(-.8, .8), rand(-1.2, 1.2)), true); B.crumb = 1;
    if (FRX.fx < 9 && Math.random() < .12) { FRX.fx++; frxDust(B.p.x, B.p.y, B.p.z, .9); } } }
function frxFallBody(H, keep) {
  { frxCapRoom(); const B = frxBodyMake(H, keep, new THREE.Vector3(rand(-.4, .4), -.5, rand(-.4, .4)), new THREE.Vector3(rand(-.3, .3), rand(-.2, .2), rand(-.3, .3))); B.fall = 1;
    if (FRX.fx < 10) { FRX.fx++; frxDust(B.p.x, B.p.y, B.p.z, 1.5, 2); } if (keep.length >= 15 && typeof player !== 'undefined') frxShk(B.p.distanceTo(player.pos)); } }   /* (SCREEN SHAKE) a building coming down close by */
// a body that lands hard breaks: an island into a few slabs (by its long axis), a chunk into its small pieces (level 2)
function frxBodyBreak(B, why) { const H = B.H; if (B.t === 'C' && B.ids.length > 1) {
    const parts = frxSplit(B, Math.min(6, Math.max(2, Math.ceil(B.ids.length / 10)))); const poses = B.ids.map((i, k) => { const o = B.off[k]; return new THREE.Vector3(o[0], o[1], o[2]).applyQuaternion(B.q).add(B.p); });
    const q = B.q.clone(), v = B.v.clone(); frxBodyGone(B);
    for (const grp of parts) { if (FRX.lvl >= 2 && grp.length === 1 && frxActive() >= FRX.cap) { frxChunkPieces(H, grp[0], poses[B.ids.indexOf(grp[0])], q, v); continue; }
      frxCapRoom(); const nb = frxBodyMake(H, grp, v.clone().multiplyScalar(.5).add(_frV.set(rand(-1.5, 1.5), rand(0, 1.5), rand(-1.5, 1.5))), new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)));
      // place it where its chunks are now
      let cx = 0, cy = 0, cz = 0; for (const i of grp) { const p = poses[B.ids.indexOf(i)]; cx += p.x; cy += p.y; cz += p.z; } nb.p.set(cx / grp.length, cy / grp.length, cz / grp.length); nb.q.copy(q);
      nb.off = grp.map(i => { const p = poses[B.ids.indexOf(i)].clone().sub(nb.p).applyQuaternion(_frQ.copy(q).invert()); return [p.x, p.y, p.z]; });
      if (nb.rb) { try { FRX.W.removeRigidBody(nb.rb); } catch (e) {} const R = RPH.R; nb.rb = FRX.W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(nb.p.x, nb.p.y, nb.p.z).setRotation(q).setLinvel(nb.v.x, nb.v.y, nb.v.z).setAngvel(nb.w).setLinearDamping(.05).setAngularDamping(.35));
        grp.forEach((i, k) => { const o = nb.off[k], rq = new THREE.Quaternion(); FRX.W.createCollider(frxHullDesc(H, i).setTranslation(o[0], o[1], o[2]).setRotation(rq), nb.rb); }); } }
    if (FRX.fx < 10) { FRX.fx++; frxDust(B.p.x, B.p.y, B.p.z, 1.8, 3); } if (FRX.snd < 3) { FRX.snd++; try { sfxSet('crash', .7, .8, 1, B.p, true); } catch (e) {} } return; }
  if (FRX.lvl >= 2) { const i = B.ids[0], o = B.off[0]; const p = new THREE.Vector3(o[0], o[1], o[2]).applyQuaternion(B.q).add(B.p); const q = B.q.clone(), v = B.v.clone(); frxBodyGone(B); frxChunkPieces(H, i, p, q, v); } }
function frxChunkPieces(H, i, p, q, v) { // a moving big chunk -> its small pieces at its current pose
  const b = H.J.big[i], S = H.S.P.a; H.bSt[i] = 4; H.B.P.a[i * 8 + 3] = 0; H.bDirty = true; H.S.m.visible = true; frxSRange(H, b);
  for (let k = b.s0; k < b.s0 + b.sn; k++) { if (H.sSt[k] !== 0 && H.sSt[k] !== 1) continue; const s = H.J.small[k]; const D = frxSmall(H, k, _frV.set(v.x * .6 + rand(-2, 2), Math.abs(v.y) * .25 + rand(.5, 3), v.z * .6 + rand(-2, 2)));
    if (!D) continue; D.p.set(s.c[0] - b.c[0], s.c[1] - b.c[1], s.c[2] - b.c[2]).applyQuaternion(q).add(p); D.q.copy(q); }
  if (FRX.fx < 10) { FRX.fx++; frxDust(p.x, p.y, p.z, 1); } }
function frxSplit(B, k) { // the island's chunks cut into k groups along its longest axis (in its own frame)
  const L = B.ids.map((i, n) => [i, B.off[n]]); const ext = [0, 1, 2].map(a => Math.max(...L.map(e => e[1][a])) - Math.min(...L.map(e => e[1][a]))); const ax = ext.indexOf(Math.max(...ext));
  L.sort((a, b) => a[1][ax] - b[1][ax]); const out = []; for (let g = 0; g < k; g++) { const s = L.slice(Math.floor(g * L.length / k), Math.floor((g + 1) * L.length / k)).map(e => e[0]); if (s.length) out.push(s); } return out; }

// ---------------------------------------------------------------- the step: Rapier bodies, the light solver, the poses
function frxWake() { const Q = FRX.wakeQ; if (!Q.length) return; let n = 0;   /* (pass 4) debris / rubble resting on a chunk that just went falls again -- nothing is left floating */
  for (const D of FRX.debris) { if (!D.rest || D.sink) continue; for (const q of Q) if (D.p.x > q[0] && D.p.x < q[3] && D.p.z > q[2] && D.p.z < q[4] && D.p.y > q[1] - .1) { D.rest = 0; D.posed = false; n++; break; } }
  for (const B of FRX.bodies) { if (!B.rest || !B.wlo) continue; for (const q of Q) if (B.whi.x > q[0] && B.wlo.x < q[3] && B.whi.z > q[2] && B.wlo.z < q[4] && B.wlo.y > q[1] - .3) { frxUnrest(B); n++; break; } }
  Q.length = 0; FRX.n.woke = (FRX.n.woke || 0) + n; }
function frxStep(dt) { FRX.clk += dt; frxCrumbleTick(); frxWake(); const t0 = performance.now(); FRX.fx = Math.max(0, FRX.fx - 1); FRX.snd = 0; const g = FRX.g, h = 1 / 60;
  FRX.acc = Math.min(FRX.acc + dt, h * 3); let steps = 0; while (FRX.acc >= h && steps < 3) { FRX.acc -= h; steps++; }
  if (!steps) { frxPoses(); FRX.msPh = performance.now() - t0; return; }
  const sh = h * steps;
  // Rapier bodies
  if (FRX.W && FRX.bodies.some(B => B.rb && !B.rest)) { for (const B of FRX.bodies) if (B.rb && !B.rest) { const v = B.rb.linvel(); B.pv.set(v.x, v.y, v.z); } for (let s = 0; s < Math.min(steps, 2); s++) FRX.W.step(); }
  for (let n = FRX.bodies.length - 1; n >= 0; n--) { const B = FRX.bodies[n]; if (B.rest) continue; B.age += sh;
    if (B.rb) { const t = B.rb.translation(), r = B.rb.rotation(), v = B.rb.linvel(), w = B.rb.angvel(); B.p.set(t.x, t.y, t.z); B.q.set(r.x, r.y, r.z, r.w); B.v.set(v.x, v.y, v.z); B.w.set(w.x, w.y, w.z);
      const dv = _frV.copy(B.v).sub(B.pv).length(); if (dv > (B.t === 'C' ? 6 : 8.5) && B.age > .15 && B.pv.length() > 5) { frxBodyBreak(B, 'hit'); continue; }
      if (B.rb.isSleeping() || (B.v.lengthSq() < .09 && B.w.lengthSq() < .25 && (B.still += sh) > .35)) frxRest(B); else if (B.v.lengthSq() >= .09) B.still = 0;
      if (B.p.y < -20) { frxRest(B); } }
    else frxOwnBody(B, sh, g);
    if (!B.rest && B.v.lengthSq() > 30 && FRX.fx < 8 && Math.random() < .08) { FRX.fx++; frxDust(B.p.x, B.p.y, B.p.z, .7); } }
  // small pieces
  for (let n = FRX.debris.length - 1; n >= 0; n--) { const D = FRX.debris[n]; D.age += sh;
    if (D.sink) { D.sink += sh * (D.fast ? 2.5 : 1); D.p.y -= sh * (D.fast ? 1.2 : .45); if (D.sink > 1.4) { frxSmallHide(D.H, D.i); FRX.debris.splice(n, 1); FRX.sinking--; } continue; }
    if (D.rest) { D.rest += sh; if (D.rest > D.lie) { D.sink = .001; FRX.sinking++; } continue; }
    frxOwnSmall(D, sh, g); }
  frxPoses(); FRX.msPh = performance.now() - t0; FRX.msPhS = FRX.msPhS * .9 + FRX.msPh * .1; }
function frxSupportY(q, h) { // the half height of a box (half sizes h) along world up at rotation q
  const x = q.x, y = q.y, z = q.z, w = q.w; return Math.abs(2 * (x * y - w * z)) * h[0] + Math.abs(1 - 2 * (x * x + z * z)) * h[1] + Math.abs(2 * (y * z + w * x)) * h[2]; }
function frxIntQ(q, w, dt) { _frQ.set(w.x * dt * .5, w.y * dt * .5, w.z * dt * .5, 0).multiply(q); q.x += _frQ.x; q.y += _frQ.y; q.z += _frQ.z; q.w += _frQ.w; q.normalize(); }
function frxOwnSmall(D, dt, g) { const v = D.v; v.y -= g * dt; const px = D.p.x, pz = D.p.z; D.p.addScaledVector(v, dt); frxIntQ(D.q, D.w, dt); const hy = frxSupportY(D.q, D.h), bot = D.p.y - hy;
  if (D.age > .3 && frxWall(D.p.x, D.p.z, bot + hy)) {   /* (pass 2) a grace: it starts INSIDE its own wall's cells */ D.p.x = px; D.p.z = pz; v.x *= -.3; v.z *= -.3; }
  const f = frxFloor(D.p.x, D.p.z, bot + Math.max(.05, -v.y * dt), D.age < .3); if (bot < f) { D.p.y = f + hy;   /* (pass 2) loose for .3 s: it starts overlapping the chunk under it */ const iv = -v.y; if (typeof brkLand === 'function') { if (iv > 3) try { brkLand(D.H, D.H.J.small[D.i].b, D.p, Math.max(D.h[0], D.h[1], D.h[2]), iv); } catch (e) {} } else if (iv > 4 && FRX.snd < 2 && Math.random() < .2) { FRX.snd++; try { sfxSet('deb_tok', .25, .9, 1.25, D.p); } catch (e) {} }   /* (push d) lane E's landing sounds (12o), budgeted there */
    v.y = iv > 2 ? iv * .22 : 0; v.x *= .62; v.z *= .62; D.w.multiplyScalar(.55); if (v.lengthSq() < .25 && D.w.lengthSq() < 1.5) { D.rest = .001; v.set(0, 0, 0); } }
  if (D.p.y < -5) { D.rest = D.lie; } }
function frxOwnBody(B, dt, g) { const v = B.v; B.pv.copy(v); v.y -= g * dt; const px = B.p.x, pz = B.p.z; B.p.addScaledVector(v, dt); frxIntQ(B.q, B.w, dt);
  const h = [(B.hi.x - B.lo.x) / 2, (B.hi.y - B.lo.y) / 2, (B.hi.z - B.lo.z) / 2], hy = frxSupportY(B.q, h), cy = (B.hi.y + B.lo.y) / 2, bot = B.p.y + cy - hy;
  if (B.t === 'B' && frxWall(B.p.x, B.p.z, B.p.y)) { B.p.x = px; B.p.z = pz; v.x *= -.25; v.z *= -.25; }
  const f = frxFloor(B.p.x, B.p.z, bot + Math.max(.05, -v.y * dt)); if (bot < f) { B.p.y = f + hy - cy; const iv = -v.y; if (iv > 2.5 && typeof brkLand === 'function') try { brkLand(B.H, B.ids[0], B.p, Math.max(h[0], h[1], h[2]), iv); } catch (e) {}   /* (push d) lane E's landing thud (12o) */
    if (iv > (B.t === 'C' ? 6 : B.crumb ? 12 : 8.5) && B.age > .15) { frxBodyBreak(B, 'hit'); return; }   /* a crumbling chunk breaks only off a real drop */
    if (iv > 3 && FRX.fx < 8) { FRX.fx++; frxDust(B.p.x, f + .2, B.p.z, B.t === 'C' ? 1.6 : .9); }
    v.y = iv > 2 ? iv * .15 : 0; v.x *= .55; v.z *= .55; B.w.multiplyScalar(.5); if (v.lengthSq() < .2 && B.w.lengthSq() < .6) { if ((B.still += dt) > .2) frxRest(B); } } }
function frxPoses() { for (const H of FRX.houses) H.bDirty = H.bDirty || false;
  for (const B of FRX.bodies) { if (B.rest && B.posed) continue; B.posed = B.rest; const H = B.H, A = H.B.P.a; B.ids.forEach((i, k) => { const o = B.off[k]; _frV.set(o[0], o[1], o[2]).applyQuaternion(B.q).add(B.p); const j = i * 8;
    const q = _frYQ.multiplyQuaternions(B.q, H.yq); A[j] = _frV.x - H.x; A[j + 1] = _frV.y; A[j + 2] = _frV.z - H.z; A[j + 3] = 1; A[j + 4] = q.x; A[j + 5] = q.y; A[j + 6] = q.z; A[j + 7] = q.w; }); H.bDirty = true; }
  for (const D of FRX.debris) { if (D.rest && !D.sink && D.posed) continue; D.posed = !!D.rest; const H = D.H, A = H.S.P.a, j = D.i * 8; A[j] = D.p.x - H.x; A[j + 1] = D.p.y; A[j + 2] = D.p.z - H.z;
    A[j + 3] = D.sink ? Math.max(0, 1 - D.sink * .5) : 1; const q = _frYQ.multiplyQuaternions(D.q, H.yq); A[j + 4] = q.x; A[j + 5] = q.y; A[j + 6] = q.z; A[j + 7] = q.w; H.sDirty = true; }
  for (const H of FRX.houses) { if (H.sRDirty) frxSGroups(H); if (H.bDirty) { H.B.P.t.needsUpdate = true; H.bDirty = false; } if (H.sDirty) { H.S.P.t.needsUpdate = true; H.sDirty = false; } } }

// ---------------------------------------------------------------- IVY (mixed styles: "point the nature creepers / plant bomb at its faces, the ivy climbs the tower;
// ivy on a chunk RIDES that chunk when it breaks off"). frxIvy(x, z, ...) grows tendrils UP the face of the building nearest that point: each tendril walks
// up the face in .22 m steps with a sway and a few side shoots; leaves (and stem bits) every step. Every leaf is BOUND to the chunk under it -- its big
// chunk AND the small chunk it sits on -- as rest offsets from their centres; the leaf shader reads the SAME pose textures as the building: while the big
// chunk shows it follows the big pose, once that chunk has opened it follows its small piece, gone with it. Zero CPU per leaf after growing.
// ONE instanced draw per building with ivy; it grows in over IVY.grow s (revealed by distance along its tendril).
const IVY = { grow: 7, cap: 7000, n: 0 };
const IVYV = `attribute vec4 aB, aS, aO, aN; uniform highp sampler2D uPB, uPS; uniform int uWB, uWS; uniform float uT; varying vec2 vU; varying float vK, vL, vG;
  vec3 ivRot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void main() { int ib = int(aB.w + .5), is = int(aS.w + .5); ivec2 cb = ivec2((ib % uWB) * 2, ib / uWB), cs = ivec2((is % uWS) * 2, is / uWS);
    vec4 PB = texelFetch(uPB, cb, 0), QB = texelFetch(uPB, cb + ivec2(1, 0), 0), PS = texelFetch(uPS, cs, 0), QS = texelFetch(uPS, cs + ivec2(1, 0), 0);
    float useB = step(.5, PB.w), useS = (1. - useB) * step(.5, PS.w); vec4 Q = useB > .5 ? QB : QS; vec3 base = useB > .5 ? PB.xyz + ivRot(QB, aB.xyz) : PS.xyz + ivRot(QS, aS.xyz);
    float grow = clamp((uT - aO.z) * 3., 0., 1.), sz = aO.y * grow * (useB + useS);
    vec3 n = normalize(aN.xyz), up = abs(n.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), tu = normalize(cross(up, n)), tv = cross(n, tu);
    float a = aO.x; vec3 ax = cos(a) * tu + sin(a) * tv, ay = -sin(a) * tu + cos(a) * tv;   /* the leaf's long axis (ax) along its angle in the face plane */
    float stem = step(.5, aN.w); vec2 p = position.xy; vec3 off = ax * (p.y + .5) * sz * mix(1., 1.6, stem) + ay * p.x * sz * mix(.62, .12, stem) + n * (p.y + .5) * sz * mix(.35, 0., stem);
    vec3 w = base + ivRot(Q, off + n * .02); vU = p + .5; vK = stem; vL = fract(aO.w * 7.31); vG = dot(ivRot(Q, n), normalize(vec3(.3, .8, .5)));
    gl_Position = sz > 0. ? projectionMatrix * modelViewMatrix * vec4(w, 1.) : vec4(0., 0., 2., 1.); }`;
const IVYF = `uniform float uNight; varying vec2 vU; varying float vK, vL, vG;
  void main() { vec2 q = vU - vec2(.5, 0.); float w = vK > .5 ? .5 : .5 * sin(3.14159 * clamp(vU.y, 0., 1.)) * (1. - .25 * vU.y); if (abs(q.x) > w) discard;
    vec3 c = vK > .5 ? vec3(.2, .22, .1) : mix(vec3(.08, .28, .1), vec3(.25, .5, .16), vL); float lt = .55 + .45 * clamp(vG, 0., 1.); c *= lt * (1. - .45 * uNight);
    c += vec3(.05, .25, .2) * uNight * (1. - abs(q.x) / max(w, .01)) * .25;   /* a cool night edge so it reads under the neon */
    gl_FragColor = vec4(c, 1.); }`;
function frxIvyMesh(H) { if (H.ivy) return H.ivy; const N = IVY.cap, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  const A = {}; for (const k of ['aB', 'aS', 'aO', 'aN']) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute(k, A[k]); } g.instanceCount = 0;
  const U = { uPB: { value: H.B.P.t }, uPS: { value: H.S.P.t }, uWB: { value: H.B.P.W }, uWS: { value: H.S.P.W }, uT: { value: 0 }, uNight: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: IVYV, fragmentShader: IVYF, side: THREE.DoubleSide })); m.frustumCulled = false; m.name = 'ivy ' + H.name; H.grp.add(m);
  H.ivy = { m, A, n: 0, t: 0 }; return H.ivy; }
function frxIvy(x, z, opt = {}) { if (!FRX.ready) return null; let H = null, bd = 1e9; for (const Q of FRX.houses) { const cx = Q.x + (Q.J.lo[0] + Q.J.hi[0]) / 2, cz = Q.z + (Q.J.lo[2] + Q.J.hi[2]) / 2, d = Math.hypot(x - cx, z - cz) - Math.max(Q.J.hi[0] - Q.J.lo[0], Q.J.hi[2] - Q.J.lo[2]) / 2; if (Q.J.lo[1] < .5 && d < bd) { bd = d; H = Q; } }
  if (!H) return null; const J = H.J, wl = J.parts.filter(p => p.k === 'wall'), xmin = Math.min(...wl.map(p => p.lo[0])), xmax = Math.max(...wl.map(p => p.hi[0])), zmin = Math.min(...wl.map(p => p.lo[2])), zmax = Math.max(...wl.map(p => p.hi[2]));
  const lx = x - H.x, lz = z - H.z, dx = Math.max(xmin - lx, lx - xmax), dz = Math.max(zmin - lz, lz - zmax);   // the face nearest the seed
  let n, fx, fz, ux, uz, u0, u1; if (dx > dz) { n = new THREE.Vector3(lx > xmax ? 1 : -1, 0, 0); fx = lx > xmax ? xmax : xmin; ux = 0; uz = 1; u0 = zmin; u1 = zmax; } else { n = new THREE.Vector3(0, 0, lz > zmax ? 1 : -1); fz = lz > zmax ? zmax : zmin; ux = 1; uz = 0; u0 = xmin; u1 = xmax; }
  const I = frxIvyMesh(H), A = I.A, T0 = I.t, rng = (() => { let a = (opt.seed || (Math.random() * 1e9)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const uc = THREE.MathUtils.clamp(dx > dz ? lz : lx, u0 + .3, u1 - .3), H0 = opt.fit ? THREE.MathUtils.clamp((J.hi[1] - J.lo[1]) * .75, opt.h || 14, 30) : (opt.h || 16), nT = Math.max(3, Math.round((opt.n || 9) * (opt.fit ? Math.min(1, 1.3 * (opt.h || 14) / H0) : 1))), speed = H0 / IVY.grow; let added = 0, tb = 1e9;
  const put = (u, y, ang, size, stem, d) => { if (I.n >= IVY.cap || tb <= 0) return; const px = dx > dz ? fx : u, pz = dx > dz ? u : fz, lp = new THREE.Vector3(px + n.x * .01, y, pz + n.z * .01);
    const probe = new THREE.Vector3(H.x + px - n.x * .08, y, H.z + pz - n.z * .08), bi = frxChunkAt(H, probe, .06); if (bi < 0) return; const b = J.big[bi];
    let si = -1, sd = 1e9; for (let k = b.s0; k < b.s0 + b.sn; k++) { const c = J.small[k].c, dd = (c[0] - lp.x) ** 2 + (c[1] - lp.y) ** 2 + (c[2] - lp.z) ** 2; if (dd < sd) { sd = dd; si = k; } }
    const i = I.n++, sc = J.small[si].c; A.aB.array.set([lp.x - b.c[0], lp.y - b.c[1], lp.z - b.c[2], bi], i * 4); A.aS.array.set([lp.x - sc[0], lp.y - sc[1], lp.z - sc[2], si], i * 4);
    A.aO.array.set([ang, size, T0 + d / speed, rng()], i * 4); A.aN.array.set([n.x, n.y, n.z, stem ? 1 : 0], i * 4); added++; tb--; };
  /* (look worker, Colin: ivy must really GROW -- not a uniform march): each tendril its own PACE (some race, some lag), STALLS now and then, its heading has
     MOMENTUM (it wanders, leans back up), side shoots branch off later and SAG toward sideways-down, a few stop short. The birth stamp is the tip's TIME, not its distance. */
  const walk = (u, y, ang, len, d0, depth) => { let d = 0, tt = 0, va = 0, stall = 0; const spd = (.5 + rng() * 1.15) * (depth ? .8 : 1);
    while (d < len && y < (opt.top || 58) && y > .05) { va = va * .7 + (rng() - .5) * .3; ang += va; if (depth) ang += ((ang > Math.PI / 2 ? Math.PI + .5 : -.5) - ang) * .04; else ang += (Math.PI / 2 - ang) * .06;
      ang = depth ? THREE.MathUtils.clamp(ang, -.7, Math.PI + .7) : THREE.MathUtils.clamp(ang, .35, 2.8); const st = .22, du = Math.cos(ang) * st, dy = Math.sin(ang) * st;
      if (!stall && rng() < .03) stall = 3 + Math.floor(rng() * 8); const sp = stall ? (stall--, .12) : spd, ds = d0 + tt * speed;
      put(u, y, Math.atan2(dy, du) - Math.PI / 2, .24 * (depth ? .8 : 1), true, ds); for (const sd of [-1, 1]) if (rng() < .85) put(u + sd * .04, y + .05, Math.atan2(dy, du) - Math.PI / 2 + sd * (.7 + rng() * .8), .14 + rng() * .14, false, ds + .3 * speed);
      u = THREE.MathUtils.clamp(u + du, u0 + .05, u1 - .05); y += dy; d += st; tt += st / speed / sp;
      if (depth < 2 && rng() < (depth ? .03 : .07) && tb > bud * .4) walk(u, y, ang + (rng() < .5 ? 1 : -1) * (.8 + rng() * .6), len * (.2 + rng() * .3), ds + (.3 + rng() * .5) * speed, depth + 1);
      if (!depth && rng() < .004) break; } };
  const bud = Math.min(opt.max || 4500, IVY.cap - I.n) / nT;   /* (2191) each tendril its share of the leaf budget: a tall climb's branching can't eat the cap */
  for (let k = 0; k < nT; k++) if ((tb = bud) > 0) walk(uc + (rng() - .5) * 2.4, .1, Math.PI / 2 + (rng() - .5) * .6, H0 * (.55 + rng() * .5), 0, 0);
  for (const k in A) A[k].needsUpdate = true; I.m.geometry.instanceCount = I.n; IVY.n += added; return { house: H.name, leaves: added, total: I.n }; }
function frxIvyTick(dt) { for (const H of FRX.houses) if (H.ivy) { H.ivy.t += dt; const U = H.ivy.m.material.uniforms; U.uT.value = H.ivy.t; U.uNight.value = typeof TIME !== 'undefined' ? TIME.f : 0; } }
// ---------------------------------------------------------------- RESET: every house whole again, the bodies, the debris, the rubble, her boxes
function frxReset() { if (!FRX.ready) return; FRX.crQ.length = 0; for (const B of FRX.bodies.slice()) frxBodyGone(B); FRX.bodies.length = 0; FRX.debris.length = 0; FRX.sinking = 0;
  if (FRX.W) { try { FRX.W.free(); } catch (e) {} FRX.W = null; FRX.wReady = false; }
  for (const H of FRX.houses) { for (const s of H.bBox) if (s) frxUnstat(s); H.bBox.fill(null); H.pSplit.fill(0); } FRX.chBoxes = 0;
  for (const s of FRX.statics) if (!STATIC.includes(s)) STATIC.push(s); for (const s of FRX.rubS) { const k = STATIC.indexOf(s); if (k >= 0) STATIC.splice(k, 1); } FRX.rubS.length = 0;
  for (const H of FRX.houses) { H.broken = false; H.opened = 0; H.sLo = 1e9; H.sHi = -1; H.bSt.fill(0); H.sSt.fill(0); H.bBody.fill(null); H.partAlive.set(H.partN);
    for (let i = 0; i < H.nb; i++) { H.bLeft[i] = H.J.big[i].sn; H.bHp[i] = FRXWEAK[H.J.parts[H.J.big[i].p].k] ? 1 : 3; } frxRestPoses(H); H.I.m.visible = true; H.B.m.visible = H.S.m.visible = false; H.sR = []; H.S.m.geometry.clearGroups(); }
  FRX.houses.forEach((H, hi) => { if (!H.blk) return; for (const K of H.blk.keys) { const c = cells.get(K); if (c) try { removeCell(c); } catch (e) {} } frxBlocks(H, hi); });   /* the blocks laid again */
  FRXG.rub = new Map(); for (const H of FRX.houses) { frxLightsOff(H); H.xlTried = 0; } if (FRX.phys === 'RAPIER') frxRapier(); }

// ---------------------------------------------------------------- the tick (10_update, every frame in play) + the HUD
function frxTick(dt) { if (!FRX.on) return; if (!FRX.ready) { if (!FRX.loading && !FRX.err) frxLoad(); return; }
  // her at the lot's front, facing the houses: once play has really begun (not on the title / under the play loader), and again if the start put her elsewhere
  if (FRX.sb && typeof player !== 'undefined' && player && !selecting && !(typeof WARMUP !== 'undefined' && WARMUP.hold) && (!FRX.placed || (FRX.placedT < 3 && Math.hypot(player.pos.x - FRX.C[0], player.pos.z - FRX.C[1]) > 50))) {
    const P = player; P.pos.set(FRX.C[0] + 1, .05, FRX.C[1] + 17); P.vel.set(0, 0, 0); P.yaw = Math.PI; try { camYaw = Math.PI; } catch (e) {} FRX.placed = true; }
  if (FRX.placed) FRX.placedT = (FRX.placedT || 0) + dt;
  for (const H of FRX.houses) if (H.warmF && (H.warmT += dt) > .1 && (H.broken || (H.warmB > 1 && H.warmS > 1) || H.warmT > 20)) { H.warmF = 0; FRX.warmMs = Math.round(H.warmT * 1000);   /* only once each mesh has really been DRAWN (uploaded) */
    H.B.m.onAfterRender = H.S.m.onAfterRender = () => {}; if (!H.broken) { H.S.m.geometry.clearGroups(); H.B.m.visible = H.S.m.visible = false; frxRestPoses(H); } }
  if (FRX.city) { frxCityTick(dt); frxStreetTick(dt); } frxNetTick(dt); frxLightsTick(dt);
  FRXLIFT.value = .16 * (typeof TIME !== 'undefined' ? TIME.f || 0 : 0); frxIvyTick(dt); if ((FRX.blkT = (FRX.blkT || 0) + dt) > .4) { FRX.blkT = 0; frxBlkCheck(); } frxColPump(); if (FRX.dirty) frxSupport(); frxStep(Math.min(dt, .1)); if (FRX.dirty) frxSupport(); if (FRX.sb) frxHud(); }
function frxCount() { let n = 0; for (const H of FRX.houses) { if (!H.broken) { n++; continue; } for (let i = 0; i < H.nb; i++) if (H.bSt[i] === 0 || H.bSt[i] === 2) n++; for (let i = 0; i < H.ns; i++) if (H.sSt[i] >= 1 && H.sSt[i] <= 3) n++; } return n; }
function frxHud() { const now = performance.now(); if (FRX.fT) { const ms = now - FRX.fT; FRX.fmsS = FRX.fmsS ? FRX.fmsS * .9 + ms * .1 : ms; } FRX.fT = now;
  { const dc = FRX.lastCalls || 0, tc = FRX.lastTris || 0; if (dc > 0) { FRX.dpf = FRX.dpf ? Math.round(FRX.dpf * .8 + dc * .2) : dc; FRX.tpf = FRX.tpf ? Math.round(FRX.tpf * .8 + tc * .2) : tc; } }   /* last frame's draws (caught at the frame loop's info.reset) */
  if (now - FRX.hudT < 250) return; FRX.hudT = now;
  if (!FRX.hud) { const el = FRX.hud = document.createElement('div'); el.id = 'frxhud'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = '#frxhud { position: fixed; left: calc(env(safe-area-inset-left) + 8px); top: calc(env(safe-area-inset-top) + 96px); z-index: 7; font: 700 10px/1.35 ui-monospace, Menlo, monospace; color: #e9fbff; background: rgba(4,14,22,.55); border: 1px solid rgba(160,230,255,.25); border-radius: 8px; padding: 5px 7px; pointer-events: auto; white-space: pre; } #frxhud b { color: #7ff0ff; } #frxhud button { margin-top: 4px; font: 800 10px system-ui, sans-serif; letter-spacing: .1em; color: #04121a; background: #9ff3ff; border: 0; border-radius: 6px; padding: 5px 10px; } body.film #frxhud, body.sel #frxhud { display: none; }';
    document.head.appendChild(st); el.innerHTML = '<span></span><br><button>RESET</button>';   /* (Santa) Cyanide's PLANT IVY button is off (no nature here; frxIvy stays for later) */ const bs = el.querySelectorAll('button'); bs[0].addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); frxReset(); }); }
  const sp = FRX.hud.querySelector('span'); if (sp) sp.innerHTML = `<b>FRACTURE</b> L${FRX.lvl} ${FRX.phys}${FRX.phys === 'RAPIER' && !FRX.wReady ? ' (loading)' : ''}\nbodies ${frxActive()}/${FRX.cap}  rubble ${FRX.bodies.length - frxActive()}\ndebris ${FRX.debris.length - FRX.sinking}/${FRX.dcap}  chunks ${frxCount()}\ndraws ${FRX.dpf || 0}  tris ${Math.round((FRX.tpf || 0) / 1000)}k\nframe ${FRX.fmsS.toFixed(1)} ms  phys ${FRX.msPhS.toFixed(2)} ms`;
}
// last frame's draws / tris: renderer.info is reset by hand at each frame's start (10 frame loop); read it just before that
{ const I = renderer.info, r0 = I.reset; I.reset = function () { FRX.lastCalls = this.render.calls; FRX.lastTris = this.render.triangles; return r0.apply(this, arguments); }; }
// the perf panel (MISC): the switches
setTimeout(() => { if (!FRX.on) return; const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  if (typeof perfStep === 'function') {
    perfStep('FRACTURE LEVEL (1 big / 2 big + small)', () => FRX.lvl, v => { FRX.lvl = v; save('santa.frxlvl', v); }, 1, 1, 2, v => v === 1 ? '1: BIG ONLY' : '2: BIG + SMALL', 'MISC');
    perfStep('FRACTURE ACTIVE BODY CAP', () => FRX.cap, v => { FRX.cap = v; save('santa.frxcap', v); }, 4, 4, 400, v => String(v), 'MISC');
    perfStep('FRACTURE DEBRIS CAP (small pieces)', () => FRX.dcap, v => { FRX.dcap = v; save('santa.frxdcap', v); frxDebrisCap(); }, 50, 0, 4000, v => String(v), 'MISC');
    perfStep('FRACTURE DEBRIS LIFETIME (s)', () => FRX.life, v => { FRX.life = v; save('santa.frxlife', v); }, .5, .5, 30, v => v.toFixed(1) + ' s', 'MISC'); }
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lbl = () => { b.textContent = 'FRACTURE PHYSICS: ' + FRX.phys + (FRX.phys === 'RAPIER' ? ' (big) + OWN (small)' : FRX.phys === 'OWN' ? ' (all, light solver)' : ' (pieces just vanish)'); };
    { const c = document.createElement('button'), lc = () => c.textContent = 'FRACTURE COLLAPSE: ' + FRX.coll + (FRX.coll === 'CRUMBLE' ? ' (like the blocks: chunk by chunk, bottom-up, light solver)' : ' (rigid islands, broken on landing)'); lc();
      c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FRX.coll = FRX.coll === 'CRUMBLE' ? 'SLABS' : 'CRUMBLE'; save('santa.frxcoll', FRX.coll); lc(); }); perfRow('MISC', c); }
    lbl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FRX.phys = FRX.phys === 'RAPIER' ? 'OWN' : FRX.phys === 'OWN' ? 'OFF' : 'RAPIER'; save('santa.frxphys', FRX.phys); lbl(); frxReset(); }); perfRow('MISC', b);
    const r = document.createElement('button'); r.textContent = 'FRACTURE: RESET (all houses whole)'; r.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); frxReset(); }); perfRow('MISC', r); } }, 1500);
try { Object.assign(JAX, { frx: FRX, frxBlast: (x, y, z, R = 2.3, pw = 1) => { const p = new THREE.Vector3(x, y, z); explode(p, R, pw); }, frxShot: (x, y, z, dx = 0, dy = 0, dz = -1) => frxShot(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz).normalize(), 1), frxReset, frxSupport, frxImpact, FRXLV, frxFloorAt: (x, z, y) => frxFloor(x, z, y), TIME: typeof TIME !== 'undefined' ? TIME : null, frxKillBand: (hi, y0, y1, keepX) => { const H = FRX.houses[hi]; frxBreakHouse(H); let n = 0; H.J.big.forEach((b, i) => { const k = H.J.parts[b.p].k; if (FRXWEAK[k] || (H.bSt[i] !== 0)) return; if (b.c[1] < y0 || b.c[1] > y1) return; if (keepX != null && b.c[0] > keepX) return; frxGone(H, i); n++; }); FRX.dirty = true; return n; }, frxIvy, IVY, solidAt: p => solidAt(new THREE.Vector3(p.x, p.y, p.z)), STATIC, frxCam: y => { camYaw = y; } }); } catch (e) {}
try { if (window.JAX) window.JAX.frxIvy = (x, z, o) => frxIvy(x, z, o); } catch (e) {}   /* (look worker) for tools/frxivyshot.mjs */


// ---------------------------------------------------------------- (Santa, lane G, push d) HOUSES ON THE CITY'S LOTS (Cyanide docs/CITY_GRID.md 2b: a lot holds a BLOCK
// building OR a pre-fractured house). The lot = one generated superstructure's PLAN (02 megaEmit): a city block's quadrant round its plaza (13 m apart) or a
// chunk's satellite (14 m kept clear). Past FRXCITY.minR from the start, a seeded share of them (p) roll a house instead (its type seeded too; siding tinted
// per lot), centred on the plan. Not the styled town plans (8 m slots), not a plan a sky-bridge enters. The plan was already drawn, so the chunk is otherwise the same.
// FALLBACK (2b): the houses not loaded yet, or FRXCITY.max standing already -> the block building, as before. A house is FREED (frxFree) once she is past
// freeR (its chunk has unloaded by then); the chunk built again = the house again, whole. Not yet: turned to face the road (they face +z), saved damage.
const FRXCITY = { types: ['house_a', 'house_b', 'house_c', 'house_g', 'house_gc'], yards: ['yard_1', 'yard_2'], q: .2, p: .75, minR: 105, max: FRX.phone ? 10 : 14, freeR: CH.unload + 26, lots: new Map(), log: [], n: { placed: 0, full: 0, freed: 0, early: 0 }, t: 0,
  tints: [[1, 1, 1], [1.08, .96, .86], [.86, .98, 1.08], [1.06, 1.02, .82], [.92, 1.06, .94], [1.1, .9, .92]] };
function frxHash(x, z, k) { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); }
function frxCityLot(Pl, skip) { const C = FRXCITY; C.n.calls = (C.n.calls || 0) + 1;
  if (!FRX.city || !Pl || !Pl.H || Pl.st) { C.n.styled = (C.n.styled || 0) + 1; return null; }   /* (the styled town / ruin / works plans sit in 8 m slots: too tight) */
  const T6 = MEGA.tile, span = Pl.box * T6, cx = (Pl.I0 + span / 2) * CELL, cz = (Pl.K0 + span / 2) * CELL, key = Math.round(cx) + ',' + Math.round(cz), had = C.lots.get(key);
  const sp = typeof SLICE !== 'undefined' && SLICE.spawn ? SLICE.spawn : [0, 0, 0]; if (Math.hypot(cx - sp[0], cz - sp[2]) < C.minR) { C.n.near = (C.n.near || 0) + 1; return null; }
  /* (b203) DETERMINISTIC (every phone the same houses, whatever the order it walked): a seeded share of CHUNKS (q) are RESIDENTIAL, and in one a seeded share
     of its plain lots (p) are houses -- a little street. No live-count rule decides it any more; max is only a safety net (it should never bind). */
  if (frxHash(Math.round(cx / CH.size), Math.round(cz / CH.size), 7) > C.q) { C.n.notres = (C.n.notres || 0) + 1; return null; }
  if (frxHash(Math.round(cx), Math.round(cz), 1) > C.p) { C.n.roll = (C.n.roll || 0) + 1; return null; }
  if (skip && skip.size) for (const k of skip) { const a = k.split(','), I = +a[0], K = +a[2]; if (I >= Pl.I0 - 2 && I < Pl.I0 + span + 2 && K >= Pl.K0 - 2 && K < Pl.K0 + span + 2) { C.n.bridge = (C.n.bridge || 0) + 1; return null; } }   /* a sky-bridge comes in: block */
  if (!had) { if (!FRX.ready) { C.n.early++; return null; } if (FRX.houses.filter(q => q.lot).length >= C.max) { C.n.full++; console.warn('[fracture] city safety cap hit', C.max); return null; } }
  let H = had; if (!H) { const LT = C.types.filter(q => q !== 'house_gc'), f = LT[Math.floor(frxHash(Math.round(cx), Math.round(cz), 2) * LT.length)], T = FRX.types[f]; if (!T) return null;
    /* (b194) FACING THE ROAD: the front turned out of the chunk (its streets run round it): the axis it sits further out on (a tie: seeded) */
    const cs = CH.size, dx = cx - Math.round(cx / cs) * cs, dz = cz - Math.round(cz / cs) * cs, ax = Math.abs(dx) > Math.abs(dz) + 1 ? 'x' : Math.abs(dz) > Math.abs(dx) + 1 ? 'z' : frxHash(Math.round(cx), Math.round(cz), 4) < .5 ? 'x' : 'z';
    const k = ax === 'z' ? (dz >= 0 ? 0 : 2) : (dx >= 0 ? 1 : 3), J = frxYawJ(T.J, k);
    H = frxPlace({ f, k, tint: C.tints[Math.floor(frxHash(Math.round(cx), Math.round(cz), 3) * C.tints.length)] }, cx - (J.lo[0] + J.hi[0]) / 2, cz - (J.lo[2] + J.hi[2]) / 2); if (!H) return null; H.lot = key; C.lots.set(key, H); C.n.placed++; H.yard = frxYard(H, C.yards[Math.floor(frxHash(Math.round(cx), Math.round(cz), 5) * C.yards.length)]); C.log.push([f, Math.round(H.x), Math.round(H.z), k]); if (C.log.length > 30) C.log.shift(); }
  return { n: 0, top: { x: cx, z: cz, y: H.J.hi[1] }, tiles: 0, pal: 'frx', frx: H }; }
function frxCityTick(dt) { const C = FRXCITY; if ((C.t += dt) < .5) return; C.t = 0; if (typeof player === 'undefined' || !player) return; const P = player.pos;
  for (const H of FRX.houses.slice()) if (H.lot && Math.hypot(H.x - P.x, H.z - P.z) > C.freeR) { C.lots.delete(H.lot); if (H.yard) frxFree(H.yard); frxFree(H); C.n.freed++; } }
if (FRX.city) { setTimeout(() => { megaEmit = (f => function (Pl, skip) { try { const r = frxCityLot(Pl, skip); if (r) return r; } catch (e) { FRX.err = String(e && e.message || e); console.warn('[fracture] lot', e); } return f.apply(this, arguments); })(megaEmit); }, 0);   /* OUTERMOST (after 12w's wrap): a house lot never reaches the safe-house recorder */
  setTimeout(() => { if (!FRX.ready && !FRX.loading) frxLoad(); }, 300); }   /* the house types load early (under the title), so the first lots out of town have them */
setTimeout(() => { if (typeof perfRow !== 'function' || (/[?&]sb=/.test(location.search) && !FRX.sb)) return; const b = document.createElement('button'); let on = FRX.city || FRX.sb;
  try { on = localStorage.getItem('santa.frxcity') !== '0'; } catch (e) {}
  const lb = () => b.textContent = 'FRACTURE HOUSES IN THE CITY: ' + (on ? 'ON' : 'OFF') + ' (reload; some out-of-town lots are real houses: lane G)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.frxcity', on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('MISC', b); }, 1600);




// ---------------------------------------------------------------- (b216) THE WINTER STREET AT THE START (the producer, from his phone: "he only ever saw block houses"). In the main
// game, the open strip behind the spawn (SLICE.spawn, south) becomes a residential street: FRXSTREET.lots, three houses a side with their yards, all facing
// the street, never freed (they are not city lots). A lot is skipped if a block / box (not lane F's placeholder, not ours) stands in its footprint. Placed
// on the first frame of play (the start's chunks are in by then); the player is turned once to look down it. The middle house on the right is the
// CHIMNEY HOUSE (house_gc: the gingerbread cottage without a chimney of its own; lane F's soft chimney, squeeze and pocket room go there): window.FRXCHIM.
const FRXSTREET = { on: true, x: 16, slide: [0, -3, 3, -6, 6, -9], lots: [[-1, -4, 'house_a', 'yard_1'], [-1, -19, 'house_b', 'yard_2'], [-1, -34, 'house_c', 'yard_1'], [1, -4, 'house_b', 'yard_1'], [1, -19, 'house_gc', 'yard_2', 1], [1, -34, 'house_a', 'yard_2']],
  done: false, placed: [], skipped: [], why: [], turnT: 0 };
function frxClear(x0, z0, x1, z1) { for (const S of STATIC) { if (S.frx || S.chim || S.max.y < .3) continue; if (S.max.x > x0 && S.min.x < x1 && S.max.z > z0 && S.min.z < z1) { FRXSTREET.why.push(['box', S.surf || '', S.min.toArray().map(Math.round), S.max.toArray().map(Math.round), Object.keys(S).join('/')]); return false; } }
  for (let x = x0; x <= x1; x += CELL) for (let z = z0; z <= z1; z += CELL) for (const y of [.25, 1.25, 2.75]) { const c = cellAt(x, y, z); if (c) { FRXSTREET.why.push(['cell', Math.round(x), Math.round(y), Math.round(z), c.fam || c.f || '']); return false; } } return true; }
function frxStreet() { const S = FRXSTREET; if (S.done || !FRX.city || !S.on || !FRX.ready) return; if (typeof selecting !== 'undefined' && selecting) return; if (typeof WARMUP !== 'undefined' && WARMUP.hold) return;
  S.done = true; const sp = typeof SLICE !== 'undefined' ? SLICE.spawn : [0, 0, 0];
  for (const [side, dz, f0, yf, chim] of S.lots) for (const f of chim ? [f0] : [f0, 'house_g', 'house_c']) { const T = FRX.types[f], TY = FRX.types[yf]; if (!T) continue; const k = side < 0 ? 1 : 3, J = frxYawJ(T.J, k);   /* (b217) a lot that won't take its house tries the smaller ones */
    const cx = sp[0] + side * S.x, yd = TY ? TY.J.hi[2] + .2 : 0, x = cx - (J.lo[0] + J.hi[0]) / 2;   /* yd: the yard's reach toward the street, past the house's front */
    const ex = side < 0 ? [x + J.lo[0] - .5, x + J.hi[0] + yd] : [x + J.lo[0] - yd, x + J.hi[0] + .5]; let z = null;
    for (const sl of S.slide) { const zz = sp[2] + dz + sl - (J.lo[2] + J.hi[2]) / 2; if (S.placed.some(Q => Q.street && Math.sign(Q.x - sp[0]) === side && Math.abs(Q.z - zz) < 10.5)) continue; if (frxClear(ex[0], zz + J.lo[2] - .5, ex[1], zz + J.hi[2] + .5)) { z = zz; break; } }   /* slid along the street to clear ground */
    if (z == null) { S.skipped.push(f + '@' + Math.round(cx) + ',' + Math.round(sp[2] + dz)); continue; }   /* (the next type)  */
    const H = frxPlace({ f, k, tint: FRXCITY.tints[(S.placed.length * 2 + 1) % FRXCITY.tints.length] }, x, z); if (!H) continue; H.street = 1; S.placed.push(H);
    if (TY) H.yard = frxYard(H, yf);
    if (chim) { H.xlKeyWant = 'chimhouse'; frxChimSet(H); } break; }
  console.log('[fracture] winter street:', S.placed.length, 'houses', S.skipped.length ? 'skipped ' + S.skipped.join(' ') : '');
  try { const P = player; if (Math.hypot(P.pos.x - sp[0], P.pos.z - sp[2]) < 10) S.turnT = .6; } catch (e) {} }
function frxStreetTick(dt) { frxStreet(); const S = FRXSTREET; if (S.turnT > 0) { S.turnT -= dt; try { player.yaw = Math.PI; camYaw = Math.PI; } catch (e) {} } frxChimTick(); }
// THE CHIMNEY HOUSE handle for lane F (05zz_chimney reads it every frame): world coordinates, the house's own quarter turns.
//   ready, top [x, y, z] (the chimney mouth's centre at the rim), base (y where it meets the roof), w [x, z] (its section, turned), yaw (quarter turns),
//   roofSpot [x, y, z] (a walkable spot on the roof by it), ridge [x, y, z] (for the star), H (the house), broken (the roof round it gone), gen (+1 each placing)
const FRXCHIM = window.FRXCHIM = { ready: false, top: null, base: 0, w: null, yaw: 0, roofSpot: null, ridge: null, H: null, broken: false, gen: 0, key: 'chimhouse' };
/* (b221) a spot near p where a player's body (half .32, height 1.7) stands on the house's own collision boxes without touching another: the nearest within 1.2 m */
function frxBodySpot(H, p, hw = .32, ht = 1.7) { const B = [].concat(...H.pStatic); let best = null, bd = 1e9;
  for (let dx = -1.2; dx <= 1.21; dx += .1) for (let dz = -1.2; dz <= 1.21; dz += .1) { const x = p[0] + dx, z = p[2] + dz; let f = -1;
    for (const S of B) if (x > S.min.x && x < S.max.x && z > S.min.z && z < S.max.z && S.max.y <= p[1] + .6 && S.max.y > f) f = S.max.y;
    if (f < 0) continue; const y = f + .01; let ok = true;
    for (const S of B) if (S.max.x > x - hw && S.min.x < x + hw && S.max.z > z - hw && S.min.z < z + hw && S.max.y > y + .02 && S.min.y < y + ht) { ok = false; break; }
    const d = Math.hypot(dx, dz) + Math.abs(y - p[1]) * .5; if (ok && d < bd) { bd = d; best = [+x.toFixed(3), +y.toFixed(3), +z.toFixed(3)]; } }
  return best || p; }
function frxChimSet(H) { const c = H.J._base ? H.J._base.chim : H.J.chim; if (!c) return; const k = H.D.k || 0, a = k * Math.PI / 2, co = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a));
  const W = v => [H.x + v[0] * co + v[2] * sn, v[1], H.z - v[0] * sn + v[2] * co];
  Object.assign(FRXCHIM, { top: W(c.top), base: c.base, w: k % 2 ? [c.w[1], c.w[0]] : c.w.slice(), yaw: k, roofSpot: frxBodySpot(H, W(c.spot)), ridge: W(c.ridge), H, broken: false, gen: FRXCHIM.gen + 1 });   /* (b221) roofSpot: where a whole body fits (lane F) */
  const t = FRXCHIM.top, lt = [t[0] - H.x, t[2] - H.z]; H.chimRoof = [];   /* the roof chunks under the chimney: when any goes, the house is open there */
  H.J.big.forEach((b, i) => { const q = H.J.parts[b.p].k; if ((q === 'roof' || q === 'floor') && lt[0] > b.c[0] + b.lo[0] - .5 && lt[0] < b.c[0] + b.hi[0] + .5 && lt[1] > b.c[2] + b.lo[2] - .5 && lt[1] < b.c[2] + b.hi[2] + .5) H.chimRoof.push(i); });
  FRXCHIM.ready = true; }
function frxChimTick() { const H = FRXCHIM.H; if (!H) return; if (FRX.houses.indexOf(H) < 0) { FRXCHIM.ready = false; FRXCHIM.H = null; return; } FRXCHIM.broken = !!(H.broken && H.chimRoof.some(i => H.bSt[i] !== 0)); }

// ---------------------------------------------------------------- (b214) CHRISTMAS LIGHTS on the eaves (lane C's window.XLIGHTS, 12zx). The tool records each roof's eave line
// (just under the slab's lip, a hair out: the json's 'eaves'); here each eave is cut into ONE STRING PER ROOF CHUNK it runs along, so when that chunk breaks or
// falls its string goes dark with a spit of sparks (frxLightsTick, the chunk states: synced online, so the lights go the same way everywhere). The house's key
// for XLIGHTS.setState is H.xlKey ('frx:' + its lot). Scheme seeded per house (the gingerbread cottage: candy).
function frxLights(H) { if (typeof XLIGHTS === 'undefined' || !H.J.eaves || !H.J.eaves.length) return; const J = H.J;
  H.xlKey = H.xlKeyWant || ('frx:' + (H.lot || (Math.round(H.x) + ',' + Math.round(H.z)))); H.xl = [];
  const sch = /^house_g/.test(J.name) ? 'candy' : ['classic', 'warm', 'candy', 'blue', 'classic'][Math.floor(frxHash(Math.round(H.x), Math.round(H.z), 9) * 5)];
  for (const e of J.eaves) { const pi = e[6], cand = H.partBigs[pi] || [], L = Math.hypot(e[3] - e[0], e[4] - e[1], e[5] - e[2]), n = Math.max(2, Math.ceil(L / .45)); let run = null;
    const at = (x, z) => { let bi = -1, bd = 1e9; for (const i of cand) { const b = J.big[i], cx = b.c[0], cz = b.c[2]; if (x < cx + b.lo[0] - .3 || x > cx + b.hi[0] + .3 || z < cz + b.lo[2] - .3 || z > cz + b.hi[2] + .3) continue; const d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; bi = i; } } return bi; };
    const flush = () => { if (run && run.pts.length > 1) H.xl.push({ ids: [run.i], pts: run.pts, id: XLIGHTS.addString(run.pts, { scheme: sch, house: H.xlKey, spacing: .2, sag: .05 }) }); };
    for (let k = 0; k <= n; k++) { const u = k / n, x = e[0] + (e[3] - e[0]) * u, y = e[1] + (e[4] - e[1]) * u, z = e[2] + (e[5] - e[2]) * u, i = at(x, z), p = [H.x + x, y, H.z + z];
      if (!run || i !== run.i) { if (run) run.pts.push(p); flush(); run = { i, pts: [p] }; } else run.pts.push(p); }
    flush(); }
  /* (b216 / b217) a frame of bulbs round EVERY window; dies with any chunk of its glass. (b217) + a scalloped swag under each porch beam (dies with the beam) */
  for (const e of J.porch || []) { const ids = H.partBigs[e[6]] || [], a = [H.x + e[0], e[1], H.z + e[2]], b = [H.x + e[3], e[4], H.z + e[5]]; H.xl.push({ ids, pts: [a, b], id: XLIGHTS.addPorch(a, b, 0, { scheme: sch, house: H.xlKey, drop: .9, spacing: .18 }) }); }
  for (const w of J.wins || []) { const ids = H.partBigs[w[7]] || [], c = [H.x + w[0], w[1], H.z + w[2]];
    H.xl.push({ ids, pts: [c], id: XLIGHTS.addWindow(c, w[3], w[4], [w[5], 0, w[6]], { scheme: sch, house: H.xlKey }) }); } }
function frxLightsOff(H) { if (typeof XLIGHTS !== 'undefined' && H.xlKey) XLIGHTS.removeHouse(H.xlKey); H.xl = null; }
function frxLightsTick(dt) { if ((FRX.xlT = (FRX.xlT || 0) + dt) < .25 || typeof XLIGHTS === 'undefined') return; FRX.xlT = 0;
  for (const H of FRX.houses) { if (!H.xl) { if (!H.xlTried) { H.xlTried = 1; frxLights(H); } continue; } if (!H.broken) continue;
    for (const E of H.xl) if (E.id && E.ids.some(i => i < 0 || H.bSt[i] !== 0)) { XLIGHTS.remove(E.id); E.id = 0; let q = 0;   /* the chunk went: the string dies, spitting sparks */
      for (const p of E.pts) for (let s = 0; s < 2 && q < 10; s++, q++) try { spark(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Vector3(rand(-2.5, 2.5), rand(.5, 3.5), rand(-2.5, 2.5)), rand(.25, .55), rand(.14, .26), 8 + (q % 4), [2.6, 1.7, .7], { drag: 2 }); } catch (e) {} } } }

// ---------------------------------------------------------------- (b203) MULTIPLAYER: a house broken on one phone is broken on every phone. Every impact that HITS a
// house here (a blast, a melee / slam / slide impact, a round) is queued (world position: every phone has the same houses on the same lots) and sent as one
// 'fr' event every .1 s; the other phones apply the same impacts (FRXNET.in: not sent back). The support graph does the rest the same way, so the same chunks
// stand and fall; the flying pieces' own paths are each phone's. netBoom's replayed blast no longer touches the houses (explode above): the 'fr' event carries it.
// Not yet: a phone that joins late sees the houses whole.
const FRXNET = { q: [], t: 0, in: 0, n: { sent: 0, got: 0, applied: 0 } };
const frxR3 = v => Math.round(v * 1000) / 1000;
function frxNetPush(k, p, a, b, d) { if (FRXNET.in || typeof NET === 'undefined' || !NET.on || NET.myId == null || NET.replay) return; if (FRXNET.q.length < 120) FRXNET.q.push([k, frxR3(p.x), frxR3(p.y), frxR3(p.z), frxR3(a), frxR3(b), d ? [frxR3(d.x), frxR3(d.y), frxR3(d.z)] : 0]); }
function frxNetTick(dt) { if (!FRXNET.q.length || (FRXNET.t += dt) < .1) return; FRXNET.t = 0; try { netEv('fr', { h: FRXNET.q.splice(0, 60) }); FRXNET.n.sent++; } catch (e) {} }
function frxNetApply(m) { if (!FRX.ready || !m || !Array.isArray(m.h)) return; FRXNET.n.got++; FRXNET.in = 1;
  try { for (const [k, x, y, z, a, b, d] of m.h) { const p = new THREE.Vector3(x, y, z), v = d ? new THREE.Vector3(d[0], d[1], d[2]) : null;
      if (k === 'b') frxBlast(p, a, b); else if (k === 'i') frxImpact(p, a, b, v); else if (k === 's' && v) frxShot(p, v, a); FRXNET.n.applied++; } } catch (e) { console.warn('[fracture] net', e); } finally { FRXNET.in = 0; } }
if (FRX.on) {
  frxBlast = (f => function (p, R = 2.3, power = 1) { const hit = FRX.ready && frxHit(p, R * 2).length; const r = f.apply(this, arguments); if (hit) frxNetPush('b', p, R, power); return r; })(frxBlast);
  frxImpact = (f => function (p, R, power = 1, dir = null) { const r = f.apply(this, arguments); if (r) frxNetPush('i', p, R, power, dir); return r; })(frxImpact);
  frxShot = (f => function (p, dir, dmg = 1) { const r = f.apply(this, arguments); if (r) frxNetPush('s', p, dmg, 0, dir); return r; })(frxShot);
  setTimeout(() => { if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (m && m.e === 'fr') { frxNetApply(m); return; } return f.apply(this, arguments); })(netEvent3); }, 0);
}

// ---------------------------------------------------------------- (SANTA, lane G) THE HOOKS. Cyanide put a line in each caller; here the callers are lane A's,
// so the hooks WRAP their functions (only in ?sb=fracture: off the sandbox nothing is wrapped, nothing costs). One line stays in lane A's files: the melee sweep
// (09 melSweep, mid-loop) and the city lot skip (01 updateChunks); the sandbox row is one line in 10's SANDBOXES.
//   explode     -> frxBlast   every blast: rockets, grenades, MILK JUGS (05 nadeStep), the SLEIGH's ornament / milk bombs + its crash (05q), barrels
//   bulletHit   -> frxShot    every round: the GATLING (09k, the MG's rounds), pistols, bots' shots
//   slamImpact  -> frxImpact  the ground slam (its radius as 09 works it out)
//   slideTackle -> frxImpact  the slide tackle, every .06 s, reach + power from his speed
//   solidAt / laserTouch / wSolid -> frxAt   the standing chunks stop rockets, grenades, jugs, lasers, his aim rays
//   update      -> frxTick    the frame
if (FRX.on) {
  const frxE = (w, e) => { FRX.err = String(e && e.message || e); if (!FRX.errLogged) { FRX.errLogged = 1; console.warn('[fracture] ' + w, e); } };
  explode = (f => function (p, R = 2.3, power = 1) { const r = f.apply(this, arguments); if (FRX.ready && !(typeof NET !== 'undefined' && NET.replay)) try { frxBlast(p, R, power); } catch (e) { frxE('blast', e); } return r; })(explode);
  bulletHit = (f => function (p, dir, dmg) { if (FRX.ready) try { const fh = frxShot(p, dir, dmg == null ? PISTOL.dmg : dmg); if (fh) return fh; } catch (e) { frxE('shot', e); } return f.apply(this, arguments); })(bulletHit);
  slamImpact = (f => function (p, h = 1) { const r = f.apply(this, arguments); if (FRX.ready) try { const k = clamp((h - SLAM.lowH) / (SLAM.highH - SLAM.lowH), 0, 1); frxImpact(p, SLAM.R * (1 + k * 1.6) * 1.1, 1.6 + k, null); } catch (e) { frxE('slam', e); } return r; })(slamImpact);
  slideTackle = (f => function (P, dt) { const r = f.apply(this, arguments);
    if (FRX.ready && P && P.slideDir && (P.frxSlT = (P.frxSlT || 0) - dt) <= 0) { P.frxSlT = .06; const sp = Math.hypot(P.vel.x, P.vel.z);
      if (sp > 2) try { const dir = P.slideDir.clone().setY(0).normalize(); frxImpact(P.pos.clone().addScaledVector(dir, .55).add(new THREE.Vector3(0, .6, 0)), .55 + sp * .04, .8 + sp / 12, dir); } catch (e) { frxE('slide', e); } }
    return r; })(slideTackle);
  solidAt = (f => function (p) { const r = f.apply(this, arguments); return r || (FRX.ready && !GF.local && frxAt(p)) || r; })(solidAt);
  laserTouch = (f => function (p) { const r = f.apply(this, arguments); return r || (FRX.ready && frxAt(p)) || r; })(laserTouch);
  wSolid = (f => function (p) { const r = f.apply(this, arguments); return r || (FRX.ready && frxAt(p)) || r; })(wSolid);
  update = (f => function (dt) { const r = f.apply(this, arguments); try { frxTick(dt); } catch (e) { frxE('tick', e); } return r; })(update);
}
try { if (window.JAX) Object.assign(window.JAX, { frxImpact: (...a) => frxImpact(...a), frxCity: FRXCITY, frxStreet: FRXSTREET, frxNet: FRXNET, frxNetSt: () => (typeof NET !== 'undefined' ? [NET.on, NET.myId, Object.keys(NET.peers || {}).length] : null), frxNetApply: m => frxNetApply(m), frxPlaceAt: (f, x, z, k = 0) => frxPlace({ f, k }, x, z), frxPlayer: () => player, frxSpawn: () => (typeof SLICE !== 'undefined' ? SLICE.spawn : [0, 0, 0]), frxInfo: () => ({ calls: FRX.lastCalls, tris: FRX.lastTris }), frxCells: () => cells.size, frxOcc: (x0, z0, R, s) => { const n = Math.round(2 * R / s), A = new Uint8Array(n * n); for (const c of cells.values()) { const a = Math.floor((c.i * CELL - x0 + R) / s), b = Math.floor((c.k * CELL - z0 + R) / s); if (a >= 0 && b >= 0 && a < n && b < n) A[b * n + a] = Math.max(A[b * n + a], Math.min(255, 40 + c.j * 8)); } for (const S of STATIC) { if (S.max.y < .3) continue; for (let x = S.min.x; x <= S.max.x; x += s * .5) for (let z = S.min.z; z <= S.max.z; z += s * .5) { const a = Math.floor((x - x0 + R) / s), b = Math.floor((z - z0 + R) / s); if (a >= 0 && b >= 0 && a < n && b < n && !A[b * n + a]) A[b * n + a] = 30; } } return Array.from(A); }, frxCellNear: (x, z, r) => { for (const c of cells.values()) if (c.j > 3 && Math.hypot(c.i * CELL - x, c.k * CELL - z) < r) return [(c.i + .5) * CELL, (c.j + .5) * CELL, (c.k + .5) * CELL]; return null; }, frxChunks: () => { const t = {}; for (const ch of chunks.values()) t[ch.theme || '?'] = (t[ch.theme || '?'] || 0) + 1; return t; } }); } catch (e) {}   /* (debug handles: LAST, every const above is live) */
