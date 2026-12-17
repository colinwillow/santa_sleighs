// ================================================================ THE CONSTRUCT, slice 1 (docs/CONSTRUCT.md; Colin's concepts images/reference/construct/*): the neutral zone /
// home base -- a white-box boot zone crossed with a machine architect's room, sanitized + polished + white, the deliberate CONTRAST to the dark rainy neon city.
// Sandbox ?sb=construct (DEV PLACES: THE CONSTRUCT), inside the game on its real systems. Its OWN DIMENSION: no city chunks (02 conChunkSkip), the sky /
// backdrops / weather / street plane hidden, a white fog + clear colour + a white-room env (conLight, at every scene render: the last word over the time of day).
//   THE HALL (round, R 36 m; HALL SIZE 90 = R 45): a polished white tile floor with neon INLAY RINGS + spokes, a 24 m tiered white wall with two
//   walkable GALLERIES (8 m, 16 m) and a walkable top, the CENTERPIECE (a purple / tan stepped hub, 3 tiers, crowned by a holo DAIS at 6.5 m: the beam
//   and the destination HOLOGRAM rise out of it), the floating segmented RING (y 16, turning once per ~90 s, WALKABLE: it carries her; RING: RIDE /
//   DECOR), ONE GIANT GATE (north, facing her arrival) and the destination PADS before the centerpiece (CON_DEST rows: STORY, BALL ARENA), ~140
//   FLOATING CUBES (one InstancedMesh, bobbing), static HOP CUBES (routes to both galleries), white floor-block clusters.
//   SCALE (her 1.75 m; jump 2.4, double 4.8, jetpack ~30 m): every walked rise <= 2 m; the tank refills on the ground here; no fall damage matters (no combat).
// DRAWS: the whole static hall (wall, arches, tower, blocks, hop cubes AND their neon) is merged into 3 meshes in ONE material (white blocks + neon share it: a
//   per-vertex glow attribute -> emissive), the ring one more (same material), the cubes one instanced draw, the floor, the beam (+ helix), the gate + its dial + membrane,
//   the pads + their holograms: ~16 draws + her. Floor reflection: PAINTED (a static emissive pool map + a white-room PMREM sheen, zero passes) / MIRROR (the hall drawn flipped under a
//   78 % floor, +5 draws, double tris) / OFF.
// COLLISION (its own, small): pieces sit at odd turns and the game's statics are axis boxes, so the hall keeps a list of ROTATED boxes (floor:
//   conFloor via 01 ugFloor, step-up within .35 m; sides: conPush after her axis moves, 10), ANNULUS surfaces (galleries, wall top, the ring: jump-through
//   from below) and a RADIAL wall clamp by height. No allocation per frame.
// Built once at the sandbox's first play frame, every program compiled then (renderer.compile). Debug: JAX.construct (CON, stat()).
var CON = { on: /[?&]sb=construct\b/.test(location.search), built: false, c: new THREE.Vector3(0, 0, -1500), R: 36, s: 1, H: 24, ringY: 16, ringR: 12,
  ringSpin: Math.PI * 2 / 90, ringA: 0, ride: true, her: true, wrun: true, spin: true, refl: 'PAINTED', cubesN: 140, beam: true, fog: true, ao: true, exp: 1, g: null, draws: 0, tris: 0,
  boxes: [], ann: [], hide: null, env: null, bg: new THREE.Color(0xf1f0f6), t: 0, err: 0,
  st: 'hall', go: null, skySet: new Set(), act: new Array(8).fill(0), hidVis: new Map(), cityOn: new Set(), buildR: 0, bg0: null, env0: null, prevLz: [] };
(() => { const g = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  if (g('santa.conBig', '0') === '1') CON.R = 45; CON.s = CON.R / 36; CON.ringR = 12 * (1 + (CON.s - 1) * .5);
  CON.ride = g('santa.conRide', '1') === '1'; CON.spin = g('santa.conSpin', '1') === '1'; CON.refl = g('santa.conRefl', 'PAINTED'); CON.cubesN = +g('santa.conCubes', 140) || 0;
  CON.beam = g('santa.conBeam', '1') === '1'; CON.fog = g('santa.conFog', '1') === '1'; CON.ao = g('santa.conAO', '1') === '1'; CON.her = g('santa.conHer', '1') === '1'; CON.wrun = g('santa.conWrun', '1') === '1'; CON.pl0 = g('santa.conPL', '1') === '1'; CON.pz0 = g('santa.conPZ', '1') === '1'; CON.exp = +g('santa.conExp', 1) || 1; })();
// ---- (Colin OK'd the plan, images/feedback/hub_layout_plan_topdown.png) HUB LAYOUT: CIRCLE (default) / CLASSIC (reloads). CIRCLE: ONE main circle (R 30, 60 m
// across) + four SIDE ROOMS centred on its rim, Venn style (each room's near half IS the main floor: the doorway is the whole overlap): NORTH the PORTAL
// (24 m, the gate at its centre), SOUTH the GARAGE (30 m: the title set across the rim, its deck + front in the hub, its back in the room), EAST + WEST open
// (24 m, dressed: murals, the hop route east, the voxel stack west; room for the heroes later). The pads on a ring at 24 m in 8 slots (none in front of a
// doorway; the two south slots are under the set). The wall: the same three tiers + galleries, as ARCS on every circle, a tall PYLON on each of the 8 seams;
// her collision is the UNION of the circles (conPush / conFloor / conOverlaps). CLASSIC = 1870's hall (one 72 m circle, the set at its centre).
const CONLAY = { mode: (() => { try { return localStorage.getItem('santa.hubLayout') === 'CLASSIC' ? 'CLASSIC' : 'CIRCLE'; } catch (e) { return 'CIRCLE'; } })(), R: 30, padR: 24, setZ: 21.2, rooms: [] };
CONLAY.on = CONLAY.mode === 'CIRCLE';
if (CONLAY.on) { CON.R = CONLAY.R; CON.s = 1; CON.ringR = 12; }
CON.sc = CONLAY.on ? new THREE.Vector3(CON.c.x, 0, CON.c.z + CONLAY.setZ) : CON.c;   /* the title set's centre (CLASSIC: the hall's) */
CONLAY.C = [{ id: 'main', x: CON.c.x, z: CON.c.z, r: CON.R, a: 0, main: 1 }];
if (CONLAY.on) for (const [id, a, r] of [['garage', 0, 15], ['east', Math.PI / 2, 12], ['portal', Math.PI, 12], ['west', Math.PI * 1.5, 12]]) {
  const Q = { id, a, r, x: CON.c.x + CON.R * Math.sin(a), z: CON.c.z + CON.R * Math.cos(a), th: Math.acos(-r / (2 * CON.R)), be: 2 * Math.asin(r / (2 * CON.R)) }; CONLAY.rooms.push(Q); CONLAY.C.push(Q); }   /* th: the room wall's half arc (about its outward axis); be: the main wall's half gap */
CONLAY.Rf = CON.R + 33;   /* the floor disc (under every room) */
const conAngIn = (a, a0, a1) => { const d = ((a - a0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return d <= a1 - a0; };
const CONU = { uPL: { value: CON.pl0 === false ? 0 : 1 }, uDis: { value: new THREE.Vector4(0, 0, 0, -1) }, uPT: { value: 0 }, uAO: { value: CON.ao ? 1 : 0 }, uGK: { value: 4.6 }, uT: { value: 0 } };
/* (1724, Colin: "everything needs to be white and beautiful, white and gold, almost neutral colours, a heaven machine, ethereal") the purples -> gold / pale,
   the darks -> pale grey, the pink light -> warm gold light, a few cyan accents kept. conMerge also remaps every merged piece (conPalV) so no stray purple survives. */
const CONC = { white: 0xf5f4f1, pale: 0xe8e7e3, grey: 0xd2d0cb, plate: 0xb8b6b1, purple: 0xe6dcc6, purple2: 0xdedcd7, purple3: 0xece2cc, tan: 0xd9b468,
  pink: 0xffd89a, cyan: 0x3fe8ff, mag: 0xffe2a8, TRIM: [0x3fe8ff, 0xffd27a, 0xfff2d8, 0x9fe8ff, 0x9fd8ff, 0xffd25a] };
const CONPAL = { on: (() => { try { return localStorage.getItem('santa.conPal') !== 'OLD'; } catch (e) { return true; } })(),
  /* (1752, Colin: the hub should feel like the SAME game as the title stage + the dark city / stadium) HUB LOOK: DARK (default) -- the title stage's dark set:
     deep blue-black / violet surfaces (charcoal to slate, the shade variation kept), magenta + cyan neon (+ a little amber), a dark env, dark fog + background,
     a cool cyan rim light; the sigil, pads, holograms glow against it (neon gain 3.0, under ~4 HDR). WHITE = the 1724 heaven look. Reload. */
  dark: (() => { try { return localStorage.getItem('santa.hubLook') !== 'WHITE'; } catch (e) { return true; } })() };
CONPAL.hv = CONPAL.on && !CONPAL.dark;
/* (1759, Colin: the title stage reads finished because its surfaces have real texture; the hub's were flat) HUB TEXTURES: ON (default, DARK look) -- REUSED maps,
   nothing new loaded: the city block atlas's riveted METAL PANEL quadrant on the walls / blocks (box-UV by the dominant world axis, 3 m panels, seam-safe
   textureGrad) + the GRAIN map as wear, roughness / metalness varied by it; the trim keeps the brushed streaks; the floor = the city's riveted PLATING (2 m
   plates on the tile grid) + grain wear. Surface textures only: no new objects or overlays (decals held, Colin: strip the hub back first). Live switch (santa.hubTex). */
CONU.uHt = { value: (() => { try { return localStorage.getItem('santa.hubSkin') === 'PLAIN' ? 0 : 2; } catch (e) { return 2; } })() };
/* (1778, Colin: "nothing in the hub is painted ... everything is made with glowing lines and glowing shapes ... I want it reading like Hazard City") HUB SKIN: CITY
   (default) = uHt 2: the hall's shell (walls, floor, pillars, pad bases, the gate frame -- every piece of the shared block material) wears Hazard City's PAINTED
   BLOCKS (the block atlas by the city's own formula, see conMat) + the city's riveted plating on the floor, and the neon drops to accents (gain x .45). PLAIN = flat.
   Shader-only: the same draws. Live switch (santa.hubSkin). */
const CONSKIN = { gk: () => (CONPAL.dark && CONPAL.on ? 3.0 : 4.6) * (CONU.uHt.value > 1.5 ? .45 : 1) }; CONU.uGK.value = CONSKIN.gk();
const CONTX = () => ({ pnl: typeof BLOCKTEX !== 'undefined' ? BLOCKTEX : null, grn: typeof GRAIN !== 'undefined' ? GRAIN.tex : null, plt: typeof GTEX !== 'undefined' ? GTEX.plate : null });   /* the heaven-only tints (floor, pools, motes, the light rig) */
if (CONPAL.on && CONPAL.dark) { CON.bg.setHex(0x08070e); CONU.uGK.value = CONSKIN.gk(); }
/* the DARK remap: whites / greys -> charcoal-slate-violet (lightness kept as the shade), gold trim -> deep magenta-violet, purple -> dark violet; glow: cyan stays,
   white -> pale cyan, warm -> amber, the rest -> magenta */
/* (1780, Colin: "do the lighting and colour pass on the hub" -- painted now, but much darker + bluer than Hazard City's warm, colourful blocks) HUB LIGHT:
   WARM (default) -- (1) the rig: a warm amber KEY under a cool sky + a cyan rim (the city's own sun / hemisphere palette as the reference), the other time modes
   DERIVED from it (CONTODW: DREAM blended toward the city's own DAY / EVENING / NIGHT set); (2) COLOUR BY ROLE, the city's block families: the pale shells (walls)
   VIOLET varied panel by panel, the mid greys (pillars, blocks) TEAL, the purple rims / trims PINK, the tan armour / chevrons AMBER, the dark plates slate --
   the painted skin keeps each hue (no more one uniform violet); (3) LOCAL LIGHT POOLS, analytic in the hall + floor shaders (no lights, no meshes): the gate,
   each pad (its destination colour), two amber wall fixtures -- light pooling on the floor + walls. OLD = 1778. Rig + pools live; the role colours on a reload. */
const CONLW = { on: (() => { try { return localStorage.getItem('santa.hubLight') !== 'OLD'; } catch (e) { return true; } })() };
CONU.uWarm = { value: CONLW.on ? 1 : 0 }; CONU.uPLp = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 1)) }; CONU.uPLc = { value: Array.from({ length: 6 }, () => new THREE.Color(0, 0, 0)) };
const CONPOOL = `uniform vec4 uPLp[6]; uniform vec3 uPLc[6]; uniform float uWarm;
  vec3 conPool(vec3 P, vec3 N) { vec3 s = vec3(0.); for (int i = 0; i < 6; i++) { vec3 d = uPLp[i].xyz - P; float r2 = dot(d, d), R = uPLp[i].w, f = 1. / (1. + r2 / (R * R)); f *= f;
    s += uPLc[i] * f * (.3 + .7 * max(dot(N, d * inversesqrt(r2 + 1e-4)), 0.)); } return s; }
  /* (HUB MOOD LIGHTING, 05zc) the hall's shadow half (uMood: on, centre x z, the key's angle) + the small fake lights of its LEDs + dark-corner spots */
  uniform vec4 uMood; uniform vec4 uMSp[12]; uniform vec3 uMSc[12];
  float conShadeK(vec3 P) { if (uMood.x < .5) return 1.; vec2 d = P.xz - uMood.yz; float r = length(d), a = atan(d.x, d.y), s = sin(a - uMood.w) + .3 * sin(3. * a + 1.3);
    float dk = smoothstep(-.3, .5, s) * smoothstep(${(5 * CON.s).toFixed(2)}, ${(15 * CON.s).toFixed(2)}, r) + smoothstep(${(24 * CON.s).toFixed(2)}, ${(34 * CON.s).toFixed(2)}, r) * .45 + smoothstep(14., 26., P.y) * .5;
    return mix(1., .16, clamp(dk, 0., 1.)); }
  vec3 conMoodL(vec3 P, vec3 N) { vec3 s = vec3(0.); if (uMood.x < .5) return s; for (int i = 0; i < 12; i++) { vec3 d = uMSp[i].xyz - P; float r2 = dot(d, d), R = uMSp[i].w, f = 1. / (1. + r2 / (R * R)); f *= f;
    s += uMSc[i] * f * (.25 + .75 * max(dot(N, d * inversesqrt(r2 + 1e-4)), 0.)); } return s; }
  void conMoodApply(inout ReflectedLight rl, vec3 dc, vec3 P, vec3 N) { float k = conShadeK(P); rl.directDiffuse *= k; rl.indirectDiffuse *= k; rl.directSpecular *= k; rl.indirectSpecular *= mix(1., k, .75); rl.directDiffuse += dc * conMoodL(P, N); }`;
CONU.uMood = { value: new THREE.Vector4(0, 0, 0, 0) }; CONU.uMSp = { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, -999, 0, 1)) }; CONU.uMSc = { value: Array.from({ length: 12 }, () => new THREE.Color(0, 0, 0)) };
/* (1816, Colin: "the colors in the hub feel a little disjointed ... in Hazard City the palette feels congruent") HUB PALETTE: CITY (default) -- Hazard City's
   one family + two accents: every hub SURFACE a dark PLUM (the city's purple-plum blocks: shells lighter, pillars / blocks mid, plates near-black, the panel
   variation in lightness only, the hue held within +-.015), trims MAGENTA-plum; every GLOW / light / label / pad / FX colour onto CYAN or AMBER (+ the magenta
   trim glow) -- the destinations (pads, their pools, labels, holograms) re-coloured amber / cyan / magenta; the floor plating pulled from blue to plum; the
   rig's sky plum. Stray hues (teal, rose, green-grey, orange armour) cut. OLD = the 1780 role colours. Reload. */
const CONPC = { mode: (() => { try { const v = localStorage.getItem('santa.hubPal'); return v === 'CITY' || v === 'OLD' ? v : 'REF'; } catch (e) { return 'REF'; } })() };
CONPC.on = CONPC.mode !== 'OLD'; CONPC.ref = CONPC.mode === 'REF';
/* (1822, Colin's own reference: images/reference/construct/hub_palette_ref.webp, Havoc's loading screen -- "the blue and the pink and the orange and grey ... not too
   pink, not too blue") HUB PALETTE: REF (default) -- the big surfaces DEEP AUBERGINE / plum-black; the structure (pillars, blocks, pipes, trims) WARM GREY armour
   metal (mauve-grey, gunmetal); HOT PINK leads every glow (strips, pad rims, pools, the rim light); CYAN kept sparingly (a hashed ~1 in 5 of the old cyan strips,
   the sigil / holo lines); ORANGE / brass the small warm accent (the old amber, the tan fittings). The painted skin keeps the vertex lightness (no lift), so the
   dark shells and the grey armour stay apart. CITY = 1816, OLD = 1780. Reload. */
function conPalRef(c, glow, hv) { c.getHSL(_cpH); const h = _cpH.h, sat = _cpH.s, l = _cpH.l, j = hv - .5, warm = sat > .3 && h >= .02 && h < .16, purp = sat > .2 && (h > .66 || h < .02), cy = h > .42 && h < .6 && sat > .3;
  if (glow > .01) { if (cy && hv < .2) c.setHSL(.52, .95, Math.min(.5, l)); else if (warm && hv < .3) c.setHSL(.07, .95, .5); else c.setHSL(.9, .92, .55); return c; }
  if (warm && hv > .85) c.setHSL(.09, .55, .2 + j * .03);   /* brass / orange fittings (a few) */
  else if (warm) c.setHSL(.95 + j * .02, .12, .16 + j * .04);   /* the old tan armour: grey armour metal */
  else if (purp) c.setHSL(.96, .28, .3 + l * .1 + j * .04);   /* trims: light mauve-grey armour */
  else if (l < .36) c.setHSL(.86, .25, .012 + j * .004);   /* plates: plum-black */
  else if (l > .74) c.setHSL(.88 + j * .02, .3, .022 + l * .014 + j * .01);   /* the big shells: deep aubergine */
  else c.setHSL(.95 + j * .02, .14 + j * .06, .13 + l * .1 + j * .04); return c; }   /* the structure: warm grey armour metal */
function conPalCity(c, glow, hv) { c.getHSL(_cpH); const h = _cpH.h, sat = _cpH.s, l = _cpH.l, j = hv - .5, warm = sat > .3 && h >= .02 && h < .16, purp = sat > .2 && (h > .66 || h < .02);
  if (glow > .01) { if (h > .42 && h < .6 && sat > .3) c.setHSL(.52, .95, Math.min(.5, l)); else if (sat < .15) c.setHSL(.52, .55, .55); else if (warm) c.setHSL(.1, .95, .5); else if (purp) c.setHSL(.9, .9, .5); else c.setHSL(.1, .95, .5); return c; }
  if (purp) c.setHSL(.9, .42, .13 + l * .08 + j * .02); else if (l < .36) c.setHSL(.8, .22, .045); else if (l > .74) c.setHSL(.83 + j * .03, .26, .075 + l * .1 + j * .04); else c.setHSL(.82 + j * .02, .2, .06 + l * .09 + j * .03); return c; }
function conPalDark(c, glow, hv = .5) { if (CONPC.ref) return conPalRef(c, glow, hv); if (CONPC.on) return conPalCity(c, glow, hv); if (CONLW.on && glow <= .01) { c.getHSL(_cpH); const h = _cpH.h, sat = _cpH.s, l = _cpH.l, warm = sat > .3 && h >= .02 && h < .16, purp = sat > .2 && (h > .66 || h < .02), j = hv - .5;
    if (warm) c.setHSL(.075, .55, .2 + l * .12 + j * .03); else if (purp) c.setHSL(.93, .45, .16 + l * .1 + j * .03); else if (l < .36) c.setHSL(.66, .15, .055);
    else if (l > .74) c.setHSL(.73 + j * .06, .24 + j * .1, .07 + l * .12 + j * .045); else c.setHSL(.5 + j * .03, .3, .07 + l * .13 + j * .03); return c; }
  c.getHSL(_cpH); const h = _cpH.h, sat = _cpH.s, l = _cpH.l, warm = sat > .3 && h >= .02 && h < .16, purp = sat > .2 && (h > .66 || h < .02);
  if (glow > .01) { if (h > .42 && h < .6 && sat > .3) c.setHSL(.52, .95, Math.min(.5, l)); else if (sat < .15) c.setHSL(.52, .5, .55); else if (warm) c.setHSL(.08, .95, .48); else c.setHSL(.9, .9, .5); return c; }
  if (warm) c.setHSL(.87, .42, .16 + l * .1); else if (purp) c.setHSL(.75, .32, .1 + l * .1); else c.setHSL(.7, .2, .045 + l * .16); return c; }
const _cpC = new THREE.Color(), _cpH = {};
/* one vertex colour (r, g, b, glow) -> the heaven palette: purple / magenta -> gold (dark) or pale gold (light); tan / orange -> gold; dark -> pale grey; glow pink /
   purple -> warm gold light (cyan glow kept) */
function conPalV(c, glow, hv) { if (CONPAL.dark) return conPalDark(c, glow, hv); c.getHSL(_cpH); const h = _cpH.h, sat = _cpH.s, l = _cpH.l, purp = sat > .2 && (h > .66 || h < .02), warm = sat > .35 && h >= .02 && h < .16;
  if (glow > .01) { if (purp) c.setHSL(.11, .85, Math.min(.8, .55 + l * .3)); return c; }
  if (l < .36) c.setHSL(.09, .03, .66 + l * .3); else if (purp) c.setHSL(.11, .22, l < .55 ? .78 : .86); else if (warm) c.setHSL(.115, .5, Math.max(.6, Math.min(.7, l))); else if (sat > .04) c.setHSL(.09, Math.min(sat, .05), l);
  return c; }
function conRng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function conChunkSkip(cx, cz) { if (!CON || !CON.on || CON.st === 'gone') return false; const k = cx + ',' + cz; if (CON.preAllow && CON.preAllow.has(k)) return false;   /* (the story pad's pre-build ring: real content) */
  const sk = CON.st !== 'build' || Math.hypot(cx * CH.size - player.pos.x, cz * CH.size - player.pos.z) > CON.buildR; if (sk) (CON.skipped || (CON.skipped = new Set())).add(k); return sk; }   /* (02) its own dimension: no city chunk generates in the hall; THE BUILD-UP lets them in from her outward.
   (Colin on 1964: the city DESOLATE via the hub) a skipped chunk is registered EMPTY (02 ch.skip) and never regenerated -- conChunkPurge drops them once she is in the city */
function conChunkPurge() { const S = CON.skipped; if (!S || !S.size) return 0; let n = 0; try { for (const k of S) { const ch = chunks.get(k); if (ch && ch.skip) { chunks.delete(k); n++; } } } catch (e) { console.warn('chunk purge', e); } S.clear(); CON.purged = (CON.purged || 0) + n; return n; }   /* THE BUILD-UP: the city's chunks are let in from her outward (each one materialises: 02 APPEAR) */
// the hall's physics are live in the hall and while it dissolves; from the build-up on she is in the city
function conPhys() { return CON.on && CON.built && (CON.st === 'hall' || CON.st === 'dissolve'); }
// THE DISSOLVE (every Construct material): 0.5 m cells drop out by distance from the arch she walked through (uDis.xyz), a little noise per cell, a cyan edge
const CONDIS = `if (uDis.w > 0.) { vec3 dq = floor(DWP * 2.); float dn = fract(sin(dot(dq, vec3(12.9898, 78.233, 37.719))) * 43758.5453); float dd = distance(DWP, uDis.xyz) + dn * 5.;
    if (dd < uDis.w) discard; disE = 1. - smoothstep(0., 2.2, dd - uDis.w); }`;
// ---- the block material: white blocks AND neon in one program (aG = glow: the vertex colour as emissive x uGK; aAO = the baked crease / floor-contact shade)
const CONTEX = { tex: null }; function conHvTex() { if (CONTEX.tex) return CONTEX.tex; const t = new THREE.TextureLoader().load('./textures/mat_heaven.webp?v=' + BUILD); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return CONTEX.tex = t; }
CONU.uHv = { value: null }; CONU.uHvK = { value: CONPAL.on ? 1 : 0 };
const CONCH0 = { value: new THREE.Vector4(0, 0, 0, 0) }, CONLOC0 = { value: 0 };   /* (GATE CHASE) the rim's slot chase: (cx, cy, k, phase); 0 = off for every other block material (same program) */
function conMat(gk, ch) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: 0, envMapIntensity: .55 }); m.userData.noLook = true; m.userData.gi = 1; m.userData.dis = 1; CONU.uHv.value = conHvTex();
  m.onBeforeCompile = s => { s.uniforms.uAO = CONU.uAO; s.uniforms.uGK = gk || CONU.uGK; s.uniforms.uHv = CONU.uHv; s.uniforms.uHvK = CONU.uHvK; s.uniforms.uWarm = CONU.uWarm; s.uniforms.uPLp = CONU.uPLp; s.uniforms.uPLc = CONU.uPLc; s.uniforms.uMood = CONU.uMood; s.uniforms.uMSp = CONU.uMSp; s.uniforms.uMSc = CONU.uMSc; { const X = CONTX(); s.uniforms.uPnl = { value: X.pnl }; s.uniforms.uGrn = { value: X.grn }; s.uniforms.uHt = CONU.uHt; }
    s.uniforms.uDis = CONU.uDis; s.uniforms.uPL = CONU.uPL; s.uniforms.uGch = ch || CONCH0; s.uniforms.uLoc = m.userData.uLoc || CONLOC0;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; attribute float aAO; uniform float uLoc; varying float vG; varying float vAO; varying vec3 vWp; varying vec3 vWn; varying vec3 vTp; varying vec3 vTn;').replace('#include <begin_vertex>', `#include <begin_vertex>
  vG = aG; vAO = aAO; { vec4 cwp = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    cwp = instanceMatrix * cwp;
  #endif
    vWp = (modelMatrix * cwp).xyz; vec3 wn = objectNormal;
  #ifdef USE_INSTANCING
    wn = mat3(instanceMatrix) * wn;
  #endif
    vWn = normalize(mat3(modelMatrix) * wn); vTp = uLoc > .5 ? cwp.xyz : vWp; vTn = uLoc > .5 ? normalize(wn) : vWn; }`);   /* (Colin on 1933: the turning ring's texture swam) uLoc: the panel / grain textures in the mesh's OWN space */
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAO, uGK, uPL, uHvK, uHt; uniform sampler2D uHv, uPnl, uGrn; uniform vec4 uDis, uGch; ' + CONPOOL + ' varying float vG; varying float vAO; varying vec3 vWp; varying vec3 vWn; varying vec3 vTp; varying vec3 vTn;')
      .replace('void main() {', 'void main() { float disE = 0., cGold = 0., cWhite = 0., cGrey = 0.; vec3 cTx = vec3(.5);\n' + CONDIS.replace(/DWP/g, 'vWp'))
      .replace('#include <color_fragment>', `#include <color_fragment>
  if (uHvK > 0. && vG < .01) { /* (1724) the heaven MATERIALS by the vertex colour: GOLD = brushed metal, WHITE = matte ceramic, the rest = pale panelled metal; detail from
     mat_heaven (R ceramic, G brushed, B panel grain), one planar sample by the dominant world axis (+ a finer one for the brushing) */
    vec3 vc = vColor.rgb; float mx = max(vc.r, max(vc.g, vc.b)), mn = min(vc.r, min(vc.g, vc.b));
    cGold = smoothstep(.1, .22, vc.r - vc.b) * step(.35, mx); cWhite = (1. - cGold) * smoothstep(.8, .9, mn); cGrey = (1. - cGold) * (1. - cWhite);
    vec3 an = abs(vTn); vec2 pp = an.x > .6 ? vTp.zy : an.y > .6 ? vTp.xz : vTp.xy;
    cTx = texture2D(uHv, pp / 2.6).rgb; float brush = texture2D(uHv, vec2(pp.x / 1.4, pp.y / 1.4 + .37) * (an.y > .6 ? vec2(1.) : vec2(1., 1.))).g;
    float det = cWhite * (.93 + (cTx.r - .5) * .22) + cGold * (.86 + (brush - .5) * .42) + cGrey * (.9 + (cTx.b - .5) * .45);
    diffuseColor.rgb *= mix(1., det / .9, uHvK); cTx.g = brush; }
  ${CONPAL.dark && CONTX().pnl ? `if (uHt > .5 && vG < .01) { /* HUB SKIN CITY (uHt 2): Hazard City's PAINTED BLOCKS -- the block atlas tile (carved STONE on the lighter shells, riveted
     METAL on the darker pieces), box-UV 2 m tiles, the city's own paint formula (x tile / .31, .9) over a mid-dark violet base lifted from the remapped colour
     (its shade kept), trims keep their hue; + grain. (uHt 1 = the 1759 metal panel) */
    vec3 an2 = abs(vTn); bool city = uHt > 1.5; vec2 pq = (an2.x > .6 ? vTp.zy : an2.y > .6 ? vTp.xz : vTp.xy) / (city ? 2. : 3.);
    float lv = dot(diffuseColor.rgb, vec3(.3333)), ti = city ? (lv > .011 ? 0. : 3.) : 3.; vec2 o = vec2(mod(ti, 2.), 1. - floor(ti / 2.)) * .5, sc = vec2(city ? .484 : .5);
    vec3 pt = textureGrad(uPnl, o + (city ? .008 : 0.) + fract(pq) * sc, dFdx(pq) * sc, dFdy(pq) * sc).rgb; float pl = dot(pt, vec3(.3, .59, .11)), gr = texture2D(uGrn, pq * .6).r;
    if (city) { float tl = ${CONPC.ref ? 'lv * 1.1 + .004' : 'mix(.06, .21, clamp((lv - .003) * 34., 0., 1.))'}; vec3 base = uWarm > .5 ? diffuseColor.rgb / max(lv, .0015) * tl * .9 : mix(vec3(.05, .042, .09), vec3(.2, .17, .31), clamp((lv - .003) * 34., 0., 1.));   /* WARM: the role hue kept */ base = mix(base, diffuseColor.rgb * 3.4, cGold);
      diffuseColor.rgb = base * mix(vec3(1.), pt / .31, .9) * (.84 + .32 * gr); }
    else diffuseColor.rgb *= mix((.45 + 1.7 * pl) * (.78 + .44 * gr), 1., cGold * .6);
    cTx.b = pl; cTx.r = gr; }` : ''}
  diffuseColor.rgb *= mix(1., vAO, uAO) * (1. - vG * .75);
  if (uPL > 0. && vG < .01) { vec3 an = abs(vTn); vec2 pp = an.x > .6 ? vTp.zy : an.y > .6 ? vTp.xz : vTp.xy; vec2 q = pp / 1.2 + .5; vec2 f = fract(q), w = fwidth(q) * 1.2 + .004;   /* PANEL LINES: faint seams + an inset line, world-space */
    float seam = max(1. - smoothstep(0., w.x, min(f.x, 1. - f.x)), 1. - smoothstep(0., w.y, min(f.y, 1. - f.y)));
    float ins = 1. - smoothstep(0., w.x * 1.5, abs(min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) - .1));
    diffuseColor.rgb *= 1. - (seam * .13 + ins * .045) * uPL; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, cWhite * (.5 + (cTx.r - .5) * .2) + cGold * (.26 + (cTx.g - .5) * .2) + cGrey * (.36 + (cTx.b - .5) * .25), uHvK * step(vG, .01));`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor = mix(metalnessFactor, cGold * .85 + cGrey * .3, uHvK * step(vG, .01));
  ${CONPAL.dark ? 'if (uHt > .5 && vG < .01) { roughnessFactor = clamp(.66 - cTx.b * .5 + (cTx.r - .5) * .3, .18, .9); metalnessFactor = mix(.5, .85, cGold); }' : ''}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  float gch = 1.; if (uGch.z > 0.) { float ga = atan(vWp.y - uGch.y, vWp.x - uGch.x); gch = 1. + uGch.z * (2.6 * pow(.5 + .5 * sin(ga * 3. - uGch.w), 8.) - .35); }\n  totalEmissiveRadiance += vColor.rgb * vG * uGK * gch + vec3(.4, 2.2, 2.6) * disE * 2.;\n  conMoodApply(reflectedLight, material.diffuseColor, vWp, normalize(vWn));\n  if (uWarm > .5) reflectedLight.directDiffuse += material.diffuseColor * conPool(vWp, normalize(vWn));'); };
  m.customProgramCacheKey = () => 'construct-blk2' + (CONPAL.dark ? 'd' : ''); return m; }
// ---- the geometry kit: every piece a chamfered box (kit cbox) or a plain box (neon), baked into the shared lists with colour / glow / AO
const _cM = new THREE.Matrix4(), _cM2 = new THREE.Matrix4(), _cQ = new THREE.Quaternion(), _cE = new THREE.Euler(), _cP = new THREE.Vector3(), _cS = new THREE.Vector3(1, 1, 1), _cC = new THREE.Color(), _cV = new THREE.Vector3();
// F = a frame {x, y, z, ry} (world, a turn about y); a piece at local (x, y, z) turned (rx, ry, rz); col = register a ROTATED BOX collider (her floor + sides)
function conBlk(L, F, w, h, d, x, y, z, col, opt = {}) { const glow = opt.glow || 0, ch = opt.ch ?? Math.min(.09, w * .1, h * .1, d * .1);
  let g = glow ? new THREE.BoxGeometry(w, h, d) : cbox(w, h, d, ch).clone(); if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } g.deleteAttribute('uv'); g.clearGroups(); if (g.attributes.uv1) g.deleteAttribute('uv1');
  _cE.set(opt.rx || 0, opt.ry || 0, opt.rz || 0); _cM.compose(_cP.set(x, y, z), _cQ.setFromEuler(_cE), _cS.set(1, 1, 1));
  _cM2.compose(_cP.set(F.x, F.y || 0, F.z), _cQ.setFromAxisAngle(_cV.set(0, 1, 0), F.ry || 0), _cS.set(1, 1, 1)).multiply(_cM); g.applyMatrix4(_cM2);
  const p = g.attributes.position, n = p.count, C = new Float32Array(n * 3), G = new Float32Array(n), A = new Float32Array(n); _cC.setHex(col);
  _cC.convertSRGBToLinear();
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const yy = p.getY(i); if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  const base = opt.base ?? 0;
  for (let i = 0; i < n; i++) { const yy = p.getY(i), k = glow ? 1 : (.8 + .2 * Math.min(1, Math.max(0, (yy - base) / 2.6))) * (y1 - y0 > .01 ? .86 + .14 * (yy - y0) / (y1 - y0) : 1);
    C[i * 3] = _cC.r; C[i * 3 + 1] = _cC.g; C[i * 3 + 2] = _cC.b; G[i] = glow; A[i] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); L.push(g);
  if (opt.solid) { const cs = Math.cos(F.ry || 0), sn = Math.sin(F.ry || 0), wx = F.x + cs * x + sn * z, wz = F.z - sn * x + cs * z, ry = (F.ry || 0) + (opt.ry || 0);
    CON.boxes.push({ x: wx, z: wz, c: Math.cos(ry), s: Math.sin(ry), hx: w / 2, hz: d / 2, y0: (F.y || 0) + y - h / 2, y1: (F.y || 0) + y + h / 2 }); }
  return g; }
const conGlow = (L, F, w, h, d, x, y, z, col, k = 1, opt = {}) => conBlk(L, F, w, h, d, x, y, z, col, Object.assign({ glow: k }, opt));
// the inverted-triangle SIGIL (the game's mark): three neon bars on a face, centred at (x, y), facing +z at z
function conSigil(L, F, x, y, z, s, col, k = 1.2) { const t = s * .14, h = s * .866;
  conGlow(L, F, s, t, .05, x, y + h / 3, z, col, k); for (const sd of [-1, 1]) conGlow(L, F, s * 1.02, t, .05, x + sd * s / 4, y - h / 6 + .0, z, col, k, { rz: sd * Math.PI / 3 }); }
function conMerge(L) { const g = mergeGeometries(L); for (const q of L) q.dispose(); L.length = 0; if (CONPAL.on && g.attributes.color) { const C = g.attributes.color, G = g.attributes.aG, PS = g.attributes.position; for (let i = 0; i < C.count; i++) { const hx = Math.floor(PS.getX(i) / 2.4), hy = Math.floor(PS.getY(i) / 2.4), hz = Math.floor(PS.getZ(i) / 2.4), hv = Math.abs(Math.sin(hx * 12.9898 + hy * 78.233 + hz * 37.719) * 43758.5453) % 1;   /* a panel-ish hash: the role colours vary panel by panel */ conPalV(_cpC.setRGB(C.getX(i), C.getY(i), C.getZ(i)), G ? G.getX(i) : 0, hv); C.setXYZ(i, _cpC.r, _cpC.g, _cpC.b); } C.needsUpdate = true; } g.computeBoundingSphere(); return g; }
function conBox(F, x, z, hx, hz, y0, y1) { const cs = Math.cos(F.ry || 0), sn = Math.sin(F.ry || 0); return { x: F.x + cs * x + sn * z, z: F.z - sn * x + cs * z, c: cs, s: sn, hx, hz, y0, y1 }; }
// ---- THE CENTERPIECE, flat (Colin on 1679: "turn it into a FLAT mechanical PAD on the floor -- a Stargate-like ring / dais laid on the ground, cables and wires
// running out from it across the floor, panels, lights; the HOLOGRAM projects UP from that pad"). Two shallow steps (.3 + .3 m: walkable, annulus floors): a
// purple segmented RIM with tan chevron blocks + pink edge light, a dark mechanical DECK of panels with cyan light slots, an IRIS ring, the EMITTER at the
// centre (the beam, the hologram and the presence rise from it), and CABLES running out across the floor to sockets at the wall foot.
function conTube(L, pts, r, col, glow = 0) { const g0 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 6), r, 6, false), g = g0.toNonIndexed(); g0.dispose(); g.deleteAttribute('uv');
  const n = g.attributes.position.count, C = new Float32Array(n * 3), G = new Float32Array(n).fill(glow), A = new Float32Array(n).fill(glow ? 1 : .8); _cC.setHex(col).convertSRGBToLinear();
  for (let i = 0; i < n; i++) C.set([_cC.r, _cC.g, _cC.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); L.push(g); }
function conCenterPad(L, c) { const PU = CONC.purple, P2 = CONC.purple2, P3 = CONC.purple3, TN = CONC.tan, PK = CONC.pink, CY = CONC.cyan, DK = 0x4a3d5c, DK2 = 0x5a4b6e, R = CON.R;
  const ring = (r, depth, h, y, n, colFn, opt = {}) => { for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * Math.PI / n, F = { x: c.x + r * Math.sin(a), z: c.z + r * Math.cos(a), ry: a };
      conBlk(L, F, 2 * (r + depth / 2) * Math.sin(Math.PI / n) * 1.02, h, depth, 0, y, 0, colFn(i), Object.assign({ ch: .05 }, opt)); if (opt.each) opt.each(F, i, a); } };
  // the RIM (step 1, top .3): purple chord blocks, a pink light on its outer face, tan CHEVRONS every 4th (taller, a cyan slot on top)
  ring(8.4, 1.6, .3, .15, 36, i => i % 2 ? PU : P2, { each: (F, i) => { conGlow(L, F, 1.4, .06, .04, 0, .2, .82, PK, 1.3);
    if (i % 4 === 0) { conBlk(L, F, 1.2, .5, 1.3, 0, .25, 0, TN, { ch: .08 }); conGlow(L, F, .7, .04, .18, 0, .51, 0, CY, 1.6); } } });
  // the DECK (step 2, top .6): two rings of dark mechanical panels, cyan light slots radiating out, small bolts
  ring(6.4, 2.4, .6, .3, 28, i => i % 3 ? DK : DK2, { each: (F, i) => { if (i % 2 === 0) conGlow(L, F, .12, .04, 1.8, 0, .61, 0, CY, 1.4); else conBlk(L, F, .9, .05, .5, 0, .62, .5, CONC.plate, { ch: .01 }); } });
  ring(4.0, 2.4, .6, .3, 20, i => i % 2 ? DK2 : DK, { each: (F, i) => { if (i % 2) conGlow(L, F, .1, .04, 1.4, 0, .61, 0, PK, 1.2); } });
  // the IRIS (top .66): purple segments with a pink inner edge; the EMITTER: a dark disc, two cyan light rings
  ring(2.25, 1.3, .66, .33, 16, i => i % 2 ? P3 : P2, { each: (F) => conGlow(L, F, .6, .04, .05, 0, .67, -.62, PK, 1.5) });
  ring(.85, 1.2, .62, .31, 12, () => CONC.plate, { each: (F, i) => { conGlow(L, F, .42, .03, .05, 0, .63, .55, CY, 2); conGlow(L, F, .25, .03, .05, 0, .63, -.15, CY, 2); } });
  CON.ann.push({ r0: 0, r1: 7.6, y: .6 }, { r0: 7.6, r1: 9.2, y: .3 }); conCables(L, c, 9.1); }
// the CABLES: out across the floor to the wall (clear of the pads, the call plate, her lane and the gate), clamps along them, a socket at the wall
function conCables(L, c, r0) { const TN = CONC.tan, CY = CONC.cyan, PK = CONC.pink, R = CON.R;
  for (const [k, phi] of [1.22, 1.6, 2.75, -1.22, -1.6, -2.4, -2.75].entries()) { const pts = [], r1 = R - .6, sw = (k % 2 ? 1 : -1) * .07;
    for (let s = 0; s <= 12; s++) { const u = s / 12, r = r0 + (r1 - r0) * u, a = phi + Math.sin(u * Math.PI) * sw; pts.push(new THREE.Vector3(c.x + r * Math.sin(a), .13 + .05 * Math.sin(u * 9), c.z + r * Math.cos(a))); }
    conTube(L, pts, .15, 0x2e2638); for (const off of [-.32, .32]) conTube(L, pts.map((p, i) => { const a = Math.atan2(p.x - c.x, p.z - c.z); return new THREE.Vector3(p.x + Math.cos(a) * off, .08, p.z - Math.sin(a) * off); }), .07, k % 2 ? 0x45324f : 0x3a3448);
    for (let s = 2; s < 12; s += 3) { const p = pts[s], a = Math.atan2(p.x - c.x, p.z - c.z); conBlk(L, { x: p.x, z: p.z, ry: a }, 1.1, .32, .4, 0, .16, 0, s % 2 ? TN : CONC.pale, { ch: .05 }); conGlow(L, { x: p.x, z: p.z, ry: a }, .5, .04, .05, 0, .33, .21, k % 2 ? CY : PK, 1.5); }
    const pe = pts[pts.length - 1], ae = Math.atan2(pe.x - c.x, pe.z - c.z); conBlk(L, { x: pe.x, z: pe.z, ry: ae }, 1.6, .9, .9, 0, .45, .2, TN, { ch: .08 }); conGlow(L, { x: pe.x, z: pe.z, ry: ae }, .9, .08, .05, 0, .6, -.27, CY, 1.4); } }
// ================================================================ THE SIGIL CENTREPIECE (Colin, build 1707: "the loading sigil ... turned on its side so it lies flat as
// the floor centrepiece, built in 3-D"; ref images/feedback/colin_loader_sigil_ref_1707.webp). The SAME mark as the loader (index.html embMount: its viewBox numbers,
// centre 500,175, x SGK m a unit): the notched cyan TRIANGLE (hairline + tick row), the inner hairline triangle + its brackets, the three CORNER triangles (caps,
// inner triangle, eye), the RUNE rings (base 104-117, middle 70-80), the dot ring (54), the MAGENTA core (6 thick arcs 26-34, 4 cross bars, the eye rings), the
// ECHOES (the triangle's magenta trail swelling out) and the WAVES (tick / mote / rune rings launched from the centre, carried out + up, fading).
// Lying flat over a dark round BASE (in the hub mesh, walkable, top .24), each layer at its own height. Motion (his "emanates in three dimensions"): every ring
// turns at its own rate (the middle one ratchets), the layers breathe out + in on the loader's beats, drift up + down out of step; triangles NEVER rotate
// (his standing rule): they pulse from the centre. ONE DRAW: every line is a flat strip (aV across it: a white-hot core, the colour body, a soft halo -- the
// loader's tline / circ strokes), every motion is per-vertex in the shader (aL turn / ratchet / drift, aM breathe / push, aW wave). No discs, no glow balls.
// Perf LOOK: CONSTRUCT CENTRE: SIGIL / PAD (reloads), CONSTRUCT SIGIL MOTION.
const SGK = .073, SGC = { cy: 0x36f4ff, rune: 0x8ff6ff, mg: 0xff3ad2, hot: 0xff9fe6 };
CON.sig = (() => { try { return localStorage.getItem('santa.conSig') !== 'PAD'; } catch (e) { return true; } })();
CON.padR = CONLAY.on ? CONLAY.padR : CON.sig ? 16.5 : 12.8; CON.callZ = CON.sig ? 21 : 10.4;   /* (hub) behind the middle pad, on her way in */ CON.hubY = CON.sig ? .24 : .6;   /* the pads + the call plate stand clear of the bigger base */
/* (1728, Colin: the sigil "reads as flat 2-D on the ground: nothing is extruded, it looks horrendous") SIGIL 3-D (default): every layer is a SOLID band too --
   EXTRUDED + bevelled (white ceramic / brushed gold, emissive light on the sides), stacked from .24 m to ~3.3 m, some TILTED (a slow wobble), the rings ORBIT /
   ratchet, the triangles + the core BREATHE (expand / contract, the corners attract in + push out), everything RISES + FALLS out of step. The light lines (cyan /
   magenta) ride on each band's top: lines + solids share ONE motion function (SGMOVE), so they move as one. 2 draws (the solids + the lines). FLAT = the 1710 sigil. */
CON.sig3 = (() => { try { return localStorage.getItem('santa.conSig3') !== 'FLAT'; } catch (e) { return true; } })();
const SGY = (flat, solid) => CON.sig3 ? solid : flat;
CON.sigMo = (() => { try { const v = localStorage.getItem('santa.conSigMo'); return v === null || isNaN(+v) ? 1 : +v; } catch (e) { return 1; } })();
function conSigilBase(L, c) { const PU = CONC.purple, P2 = CONC.purple2, TN = CONC.tan, PK = CONC.pink, CY = CONC.cyan;
  const disc = (r, y0, y1, col, n = 96) => { const g0 = new THREE.CylinderGeometry(r, r, y1 - y0, n, 1), g = g0.toNonIndexed(); g0.dispose(); g.deleteAttribute('uv'); g.translate(c.x, (y0 + y1) / 2, c.z);
    const m = g.attributes.position.count, C = new Float32Array(m * 3), G = new Float32Array(m), A = new Float32Array(m).fill(.9); _cC.setHex(col).convertSRGBToLinear(); for (let i = 0; i < m; i++) C.set([_cC.r, _cC.g, _cC.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); L.push(g); };
  disc(12.7, 0, .24, 0x211b2d);   /* the dark deck: the sigil's lines read on it as on the loader's night */
  const ring = (r, depth, h, y, n, colFn, each) => { for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * Math.PI / n, F = { x: c.x + r * Math.sin(a), z: c.z + r * Math.cos(a), ry: a };
      conBlk(L, F, 2 * (r + depth / 2) * Math.sin(Math.PI / n) * 1.02, h, depth, 0, y, 0, colFn(i), { ch: .05 }); if (each) each(F, i); } };
  ring(13.1, .9, .32, .16, 56, i => i % 2 ? PU : P2, (F, i) => { conGlow(L, F, 1.1, .06, .04, 0, .2, .47, PK, 1.3); if (i % 7 === 0) { conBlk(L, F, 1.1, .48, 1.0, 0, .24, 0, TN, { ch: .08 }); conGlow(L, F, .6, .04, .16, 0, .49, 0, CY, 1.6); } });   /* the rim: purple + tan chevrons */
  ring(12.45, .12, .02, .245, 96, () => 0x3a3150); ring(9.6, .08, .02, .245, 80, () => 0x342c48);   /* two inlaid seams in the deck */
  CON.ann.push({ r0: 0, r1: 12.6, y: .24 }, { r0: 12.6, r1: 13.6, y: .32 }); conCables(L, c, 13.5); }
// THE LAYERS: motion (sc breathe / dir push, per beat, ph, L = [turn rad/s, ratchet, drift m, drift phase], T = [tilt x, tilt z, pivot y, wobble phase]) + the
// solid band (y0 base, h height) -- the line layer sits on the band's top (y0 + h + .012) in 3-D, at its 1710 height in FLAT
const SGL = (() => { const D = (o) => Object.assign(o, { ln(flatY, x = {}, dy = 0) { const solid = this.y0 + this.h + .012 + dy; return Object.assign({ y: SGY(flatY, solid), sc: this.sc || 0, per: this.per || 0, ph: this.ph || 0, L: CON.sig3 ? this.L : this.L0, T: CON.sig3 ? this.T : [0, 0, 0, 0] }, x); } });
  return { tri: D({ y0: .24, h: .22, sc: .03, per: 4.8, L0: [0, 0, .05, 0], L: [0, 0, .06, 0], T: [0, 0, 0, 0] }),
    rune0: D({ y0: .62, h: .16, sc: .015, per: 5.6, L0: [-Math.PI * 2 / 60, 0, .04, .7], L: [-Math.PI * 2 / 60, 0, .12, .7], T: [.035, 0, .7, 0] }),
    corner: D({ y0: .95, h: .2, per: 4.8, ph: .12, L0: [0, 0, .06, 2.4], L: [0, 0, .22, 2.4], T: [0, 0, 0, 0] }),
    itri: D({ y0: 1.3, h: .12, sc: -.05, per: 4.8, L0: [0, 0, .07, 1.3], L: [0, 0, .2, 1.3], T: [.07, -.04, 1.36, 1.1] }),
    rune1: D({ y0: 1.75, h: .14, sc: .04, per: 4.8, ph: .5, L0: [0, Math.PI / 8, .1, 3.1], L: [0, Math.PI / 8, .18, 3.1], T: [-.05, .12, 1.8, 2.2] }),
    dots: D({ y0: 2.25, h: .22, sc: .14, per: 3.2, L0: [Math.PI * 2 / 40, 0, .12, 2], L: [Math.PI * 2 / 40, 0, .25, 2], T: [.09, .05, 2.3, 3.4] }),
    arcs: D({ y0: 2.7, h: .2, sc: .04, per: 1.6, L0: [-Math.PI * 2 / 12, 0, .1, 3], L: [-Math.PI * 2 / 12, 0, .14, 3], T: [-.08, -.06, 2.8, .5] }),
    bars: D({ y0: 2.72, h: .16, per: 1.6, L0: [0, 0, .1, 3], L: [0, 0, .14, 3], T: [-.08, -.06, 2.8, .5] }),
    eye: D({ y0: 3.02, h: .26, sc: .12, per: 1.6, ph: .25, L0: [0, 0, .1, 3], L: [0, 0, .16, 3.3], T: [.1, .1, 3.1, 4.4] }) }; })();
// the shared MOTION (lines + solids): breathe / push, a wave, turn / ratchet, the TILT wobble about the layer's pivot, drift, the pulse
const SGMOVE = `attribute vec4 aL, aM, aW, aT; uniform float uT, uP, uMo;
  vec3 sgMove(vec3 p, inout vec3 n, out float a) { a = 1.;
    if (aM.z > 0.) p.xz += aM.xy * uMo * sin(6.2832 * (uT / aM.z + aM.w));
    if (aW.x > 0.) { float u = fract(uT / aW.x + aW.y); p.xz *= aW.z + (aW.w - aW.z) * u; p.y += .9 * u; a = min(1., u / .12) * (1. - pow(u, 2.4)); }
    float ang = aL.x * uT * uMo; if (aL.y != 0.) { float k = uT / 2.4; ang += aL.y * (floor(k) + smoothstep(0., .3, fract(k))); }
    float cs = cos(ang), sn = sin(ang); p.xz = vec2(cs * p.x - sn * p.z, sn * p.x + cs * p.z); n.xz = vec2(cs * n.x - sn * n.z, sn * n.x + cs * n.z);
    if (aT.x != 0. || aT.y != 0.) { float w = 1. + .45 * sin(uT * .45 + aT.w) * uMo, tx = aT.x * w, tz = aT.y * w; p.y -= aT.z;
      float c1 = cos(tx), s1 = sin(tx); p.yz = vec2(c1 * p.y - s1 * p.z, s1 * p.y + c1 * p.z); n.yz = vec2(c1 * n.y - s1 * n.z, s1 * n.y + c1 * n.z);
      float c2 = cos(tz), s2 = sin(tz); p.xy = vec2(c2 * p.x - s2 * p.y, s2 * p.x + c2 * p.y); n.xy = vec2(c2 * n.x - s2 * n.y, s2 * n.x + c2 * n.y); p.y += aT.z; }
    p.y += aL.z * uMo * sin(uT * .8 + aL.w) + uP * .3 * step(.8, p.y); p.xz *= 1. + .08 * uP; return p; }`;
function conSigilGeo() { const K = SGK, CX = 500, CY = 175, P = [], C = [], V = [], I = [], AL = [], AM = [], AW = [], D2R = Math.PI / 180;
  let o = null; const AT = []; const set = q => { o = Object.assign({ col: SGC.cy, I: 1, y: .3, L: [0, 0, 0, 0], sc: 0, dir: null, per: 0, ph: 0, W: [0, 0, 0, 0], T: [0, 0, 0, 0] }, q); _cC.setHex(o.col).convertSRGBToLinear(); o.c = [_cC.r, _cC.g, _cC.b]; };
  const vb = (x, y) => [(x - CX) * K, (y - CY) * K];
  const seg = (A, B, wv) => { const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); if (l < 1e-5) return; const ux = dx / l, uz = dz / l, bw = Math.max(wv * K, .045), hw = bw * 1.4, ex = bw * .5;
    const a = [A[0] - ux * ex, A[1] - uz * ex], b = [B[0] + ux * ex, B[1] + uz * ex], nx = -uz * hw, nz = ux * hw;
    const Q = [[a[0] + nx, a[1] + nz, 1], [a[0] - nx, a[1] - nz, -1], [b[0] + nx, b[1] + nz, 1], [b[0] - nx, b[1] - nz, -1]];
    for (const k of [0, 1, 2, 2, 1, 3]) { const q = Q[k]; P.push(q[0], o.y, q[1]); C.push(...o.c); V.push(q[2]); I.push(o.I); AL.push(...o.L);
      const m = o.dir ? o.dir : o.sc ? [q[0] * o.sc, q[1] * o.sc] : [0, 0]; AM.push(m[0], m[1], o.per, o.ph); AW.push(...o.W); AT.push(...o.T); } };
  const poly = (pts, closed, wv) => { for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) seg(vb(...pts[i]), vb(...pts[(i + 1) % pts.length]), wv); };
  const Pp = (r, a) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  const arc = (r, a0, a1, wv) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r * K * 9)), pts = []; for (let i = 0; i <= n; i++) pts.push(Pp(r, a0 + (a1 - a0) * i / n)); poly(pts, false, wv); };
  const circ = (r, wv) => arc(r, 0, Math.PI * 2 + .001, wv);
  const sg = (r0, r1, a, wv) => poly([Pp(r0, a), Pp(r1, a)], false, wv);
  const runes = (r0, r1, n, w) => { const rm = (r0 + r1) / 2, h = r1 - r0, da = x => x / rm; circ(r0, w * .9); circ(r1, w * .7);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = [0, 1, 2, 1][i % 4];
      if (k === 0) { sg(r0 + h * .15, r1 - h * .15, a, w); poly([Pp(rm, a - da(h * .25)), Pp(rm, a + da(h * .25))], false, w); }
      else if (k === 1) { sg(r0 + h * .2, r1 - h * .2, a - da(h * .16), w); sg(r0 + h * .2, r1 - h * .2, a + da(h * .16), w); }
      else poly([Pp(r0 + h * .2, a - da(h * .22)), Pp(r1 - h * .2, a), Pp(r0 + h * .2, a + da(h * .22))], false, w); } };
  const ticks = (r, n, Lk, w) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, l = i % 6 === 0 ? Lk * 1.9 : i % 2 ? Lk * .6 : Lk; sg(r, r + l, a, w); } circ(r, w * .6); };
  const motes = (r, n, w) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = w * .5 / r; poly([Pp(r, a - d), Pp(r, a + d)], false, w * 1.6); } };
  // ---- the big TRIANGLE (apex to the gate): 3 notched heavy edges, a hairline inside, a tick row -- breathes out on the 4.8 s beat
  const TA = [CX, CY - 161.7], TB = [CX + 140, CY + 80.8], TC = [CX - 140, CY + 80.8];
  set(SGL.tri.ln(.3));
  for (const [A, B] of [[TA, TB], [TB, TC], [TC, TA]]) { const ex = B[0] - A[0], ey = B[1] - A[1], len = Math.hypot(ex, ey), ux = ex / len, uy = ey / len; let nx = uy, ny = -ux; if ((CX - A[0]) * nx + (CY - A[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const s0 = 22, s1 = len - 22, pt = (q, k) => [A[0] + ux * q + nx * k, A[1] + uy * q + ny * k], L3 = s1 - s0;
    for (let q = 0; q < 3; q++) poly([pt(s0 + L3 * q / 3 + (q ? 3.5 : 0), 0), pt(s0 + L3 * (q + 1) / 3 - (q < 2 ? 3.5 : 0), 0)], false, 4.2);
    poly([pt(s0 + 8, 10), pt(s1 - 8, 10)], false, .9); for (let sx = s0 + 14; sx <= s1 - 14; sx += 11) poly([pt(sx, 4.2), pt(sx, Math.round((sx - s0) / 11) % 3 === 0 ? 8.5 : 6.5)], false, .7); }
  // the inner hairline triangle + brackets: a layer up, breathing against the outer
  set(SGL.itri.ln(.5));
  { const ip = Q => [CX + (Q[0] - CX) * .7, CY + (Q[1] - CY) * .7], IA = ip(TA), IB = ip(TB), IC = ip(TC); poly([IA, IB, IC], true, .8);
    for (const Q of [IA, IB, IC]) { const vx = Q[0] - CX, vy = Q[1] - CY, vl = Math.hypot(vx, vy), ux = vx / vl, uy = vy / vl, nx = -uy, ny = ux, b = 9, oo = 6;
      poly([[Q[0] + ux * oo + nx * b, Q[1] + uy * oo + ny * b], [Q[0] + ux * (oo + 5), Q[1] + uy * (oo + 5)], [Q[0] + ux * oo - nx * b, Q[1] + uy * oo - ny * b]], false, 1.4); } }
  // the CORNER triangles: each pushes out along its own line + back
  for (const Cn of [TA, TB, TC]) { const dx = Cn[0] - CX, dy = Cn[1] - CY, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, k = d - 52, cx = CX + ux * k, cy = CY + uy * k, R = 46 * .866 * 2 / 3, a = Math.atan2(uy, ux);
    const p = (r, t) => [cx + Math.cos(a + t) * r, cy + Math.sin(a + t) * r];
    set(SGL.corner.ln(.42, { dir: [ux * .45, uy * .45] }));
    poly([p(R, 0), p(R, 2.094), p(R, -2.094)], true, 3.4); for (const t0 of [0, 2.094, -2.094]) poly([p(R + 6, t0 - .2), p(R + 11, t0), p(R + 6, t0 + .2)], false, 1.3);
    set(SGL.corner.ln(.56, { dir: [ux * .6, uy * .6], ph: .2 }, .004)); poly([p(R * .5, 0), p(R * .5, 2.094), p(R * .5, -2.094)], true, .7);
    { const e = []; for (let i = 0; i <= 12; i++) e.push([cx + Math.cos(i / 12 * 6.2832) * 2.6, cy + Math.sin(i / 12 * 6.2832) * 2.6]); poly(e, false, .9); } }
  // the ECHOES: the triangle's magenta trail, two swelling out half a cycle apart (they never turn)
  for (const ph of [0, .5]) { set({ y: .28, col: SGC.mg, I: 1.3, W: [2.6, ph, 1, 1.62] }); poly([TA, TB, TC], true, 2.4); }
  // the RUNE rings: the base (turns once a minute, the other way) and the middle (ratchets 22.5 deg)
  set(SGL.rune0.ln(.55, { col: SGC.rune })); runes(104, 117, 24, .8);
  set(SGL.rune1.ln(.95, { col: SGC.rune })); runes(70, 80, 16, .75);
  // the DOT ring: pink-white dots on a hairline, breathing wide (.84-1.12) on the 3.2 s beat, turning slowly
  set(SGL.dots.ln(1.3, { col: SGC.hot, I: 1.4 })); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, q = Pp(54, a); poly([[q[0] - 2.4 * Math.sin(a), q[1] + 2.4 * Math.cos(a)], [q[0] + 2.4 * Math.sin(a), q[1] - 2.4 * Math.cos(a)]], false, 4.2); }
  set(SGL.dots.ln(1.3, { col: SGC.cy, I: .6 }, -.06)); circ(54, .45);
  // the MAGENTA core: six thick arcs (spin), the cross bars (push out on the 1.6 s beat), the eye rings (a heartbeat)
  set(SGL.arcs.ln(1.62, { col: SGC.mg, I: 1.5 })); for (let k = 0; k < 6; k++) { const a0 = k / 6 * Math.PI * 2 - Math.PI / 2; arc(30, a0, a0 + 44 * D2R, 6.5); }
  set(SGL.arcs.ln(1.63, { col: SGC.hot, I: .8 }, .002)); for (let k = 0; k < 6; k++) { const a0 = k / 6 * Math.PI * 2 - Math.PI / 2; arc(25.6, a0, a0 + 44 * D2R, .9); arc(34.4, a0, a0 + 44 * D2R, .9); }
  for (const [ux, uy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { set(SGL.bars.ln(1.66, { col: SGC.mg, I: 1.4, dir: [ux * 7 * K, uy * 7 * K] })); poly([[CX + ux * 40, CY + uy * 40], [CX + ux * 50, CY + uy * 50]], false, 6.5); }
  set(SGL.eye.ln(1.68, { col: SGC.mg, I: 1.6 })); circ(15, 2.5); circ(6.6, 4.6);
  set(SGL.eye.ln(1.69, { col: SGC.hot, I: 1 }, .002)); circ(2.2, 2.2);
  // the WAVES: launched from near the centre, carried out + up, fading (the loader's ripples: [period, phase, start, end scale], turn)
  set({ y: .3, col: SGC.cy, I: 1.1, W: [3.0, 0, .78, 2.1], L: [-Math.PI * 2 / 40, 0, 0, 0] }); ticks(100, 72, 6, 1.0);
  set({ y: .32, col: SGC.rune, I: 1.2, W: [3.0, .5, .82, 2.3], L: [Math.PI * 2 / 30, 0, 0, 0] }); motes(100, 48, 3.4);
  set({ y: .34, col: SGC.rune, I: 1, W: [4.6, .25, .85, 2.0], L: [Math.PI * 2 / 70, 0, 0, 0] }); runes(94, 106, 24, .95);
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  g.setAttribute('position', F(P, 3)); g.setAttribute('aC', F(C, 3)); g.setAttribute('aV', F(V, 1)); g.setAttribute('aI', F(I, 1)); g.setAttribute('aL', F(AL, 4)); g.setAttribute('aM', F(AM, 4)); g.setAttribute('aW', F(AW, 4)); g.setAttribute('aT', F(AT, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30); return g; }
const SGU = { uT: CONU.uT, uP: { value: 0 }, uA: { value: 1 }, uMo: { value: CON.sigMo }, uDis: CONU.uDis };
function conSigilBuild(G) { if (CON.sig3) conSigilSolidBuild(G); const m = new THREE.Mesh(conSigilGeo(), new THREE.ShaderMaterial({ uniforms: SGU,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aC; attribute float aV, aI; varying vec3 vC, vW; varying float vV, vI, vA; ${SGMOVE}
      void main() { float a; vec3 nn = vec3(0., 1., 0.); vec3 p = sgMove(position, nn, a);
        vA = a; vC = aC; vV = aV; vI = aI; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uA, uP; uniform vec4 uDis; varying vec3 vC, vW; varying float vV, vI, vA;
      void main() { if (uDis.w > 0. && distance(vW, uDis.xyz) < uDis.w) discard;
        float d = abs(vV), body = 1. - smoothstep(.27, .38, d), core = 1. - smoothstep(.07, .15, d), halo = (1. - d) * (1. - d) * .36 * vI;
        vec3 c = mix(vC, mix(vC, vec3(1.), .8), core) * (1. + 1.2 * uP); float al = max(body, halo) * vA * uA; if (al < .01) discard;
        gl_FragColor = vec4(c, min(1., al)); }` }));
  m.position.set(CON.c.x, 0, CON.c.z); m.frustumCulled = false; m.renderOrder = 3; G.add(m); CON.sigM = m; return m; }
// ---- THE SOLID BANDS (3-D): every layer extruded + bevelled from the loader's shapes (the same units as the lines), one merged geometry, one draw
function conSigilSolidGeo() { const K = SGK, CX = 500, CY = 175, L = [], WH = CONPAL.dark ? 0x2a2638 : 0xf4f2ee, GD = CONPAL.dark ? 0x4a2252 : 0xe6d2a2, vb = (x, y) => [(x - CX) * K, (y - CY) * K];
  const Pp = (r, a) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  /* one extruded piece: pts in loader units (closed outline), holes optional; lay = a SGL layer; col body, ec the side light; mot(x, z) -> aM.xy */
  const ext = (pts, holes, lay, col, ec, mot, bev = .035) => { const sh = new THREE.Shape(pts.map(q => { const v = vb(...q); return new THREE.Vector2(v[0], -v[1]); }));
    for (const H of holes || []) sh.holes.push(new THREE.Path(H.map(q => { const v = vb(...q); return new THREE.Vector2(v[0], -v[1]); })));
    const g0 = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.02, lay.h - bev * 2), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .8, bevelSegments: 2, curveSegments: 6 });
    g0.rotateX(-Math.PI / 2); g0.translate(0, lay.y0 + bev, 0); const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); g.deleteAttribute('uv');
    const n = g.attributes.position.count, P = g.attributes.position.array, C = [], E = [], AL = [], AM = [], AW = [], AT = [], c1 = new THREE.Color(col).convertSRGBToLinear(), c2 = new THREE.Color(ec).convertSRGBToLinear();
    for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], m = mot ? mot(x, z) : [x * (lay.sc || 0), z * (lay.sc || 0)]; C.push(c1.r, c1.g, c1.b); E.push(c2.r, c2.g, c2.b); AL.push(...lay.L); AM.push(m[0], m[1], lay.per || 0, lay.ph || 0); AW.push(0, 0, 0, 0); AT.push(...lay.T); }
    const F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('aC', F(C, 3)); g.setAttribute('aE', F(E, 3)); g.setAttribute('aL', F(AL, 4)); g.setAttribute('aM', F(AM, 4)); g.setAttribute('aW', F(AW, 4)); g.setAttribute('aT', F(AT, 4)); L.push(g); };
  const sector = (r0, r1, a0, a1, n = 8) => { const o = []; for (let i = 0; i <= n; i++) o.push(Pp(r1, a0 + (a1 - a0) * i / n)); for (let i = n; i >= 0; i--) o.push(Pp(r0, a0 + (a1 - a0) * i / n)); return o; };
  const CYN = SGC.cy, MG = SGC.mg, GL = CONPAL.dark ? 0xffa64a : 0xfff0d0;   /* the side light: cyan on the white bands, warm gold on the gold, magenta only on the core arcs */
  // THE BIG TRIANGLE: 3 notched heavy bands per edge (the loader's), white ceramic, cyan light on the sides
  const TA = [CX, CY - 161.7], TB = [CX + 140, CY + 80.8], TC = [CX - 140, CY + 80.8];
  for (const [A, B] of [[TA, TB], [TB, TC], [TC, TA]]) { const ex = B[0] - A[0], ey = B[1] - A[1], len = Math.hypot(ex, ey), ux = ex / len, uy = ey / len; let nx = uy, ny = -ux; if ((CX - A[0]) * nx + (CY - A[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const s0 = 22, s1 = len - 22, L3 = s1 - s0, pt = (q, k) => [A[0] + ux * q + nx * k, A[1] + uy * q + ny * k];
    for (let q = 0; q < 3; q++) { const a = s0 + L3 * q / 3 + (q ? 3.5 : 0), b = s0 + L3 * (q + 1) / 3 - (q < 2 ? 3.5 : 0); ext([pt(a, -5), pt(b, -5), pt(b, 13), pt(a, 13)], null, SGL.tri, q === 1 ? WH : 0xeeebe5, CYN); } }
  // the inner triangle frame (0.7): a thin white band, tilted
  { const ip = (Q, k) => [CX + (Q[0] - CX) * k, CY + (Q[1] - CY) * k]; ext([TA, TB, TC].map(Q => ip(Q, .74)), [[TA, TC, TB].map(Q => ip(Q, .66))], SGL.itri, WH, CYN); }
  // the CORNER triangles: gold frames, pushing out along their line + attracting back in
  for (const Cn of [TA, TB, TC]) { const dx = Cn[0] - CX, dy = Cn[1] - CY, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, k = d - 52, cx = CX + ux * k, cy = CY + uy * k, Rr = 46 * .866 * 2 / 3, a = Math.atan2(uy, ux);
    const p = (r, t) => [cx + Math.cos(a + t) * r, cy + Math.sin(a + t) * r], push = [ux * .45, uy * .45];
    ext([p(Rr + 3, 0), p(Rr + 3, 2.094), p(Rr + 3, -2.094)], [[p(Rr * .55, 0), p(Rr * .55, -2.094), p(Rr * .55, 2.094)]], SGL.corner, GD, GL, () => push); }
  // the RUNE rings: the base (24 white blocks + a gold every 4th) and the middle (16, tilted)
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; ext(sector(104, 117, a - .1, a + .1, 4), null, SGL.rune0, i % 4 ? WH : GD, i % 4 ? CYN : GL); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ext(sector(70, 80, a - .14, a + .14, 5), null, SGL.rune1, i % 2 ? WH : 0xeae6dd, CYN); }
  // the DOT ring: 20 gold studs orbiting
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; ext(sector(50.5, 57.5, a - .055, a + .055, 2), null, SGL.dots, GD, GL); }
  // the CORE: six thick arcs (white, magenta light), four gold cross bars, the EYE ring (gold) + its pupil
  for (let k = 0; k < 6; k++) { const a0 = k / 6 * Math.PI * 2 - Math.PI / 2; ext(sector(25, 35, a0, a0 + 44 * Math.PI / 180, 8), null, SGL.arcs, WH, MG); }
  for (const [ux, uy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const nx = -uy, ny = ux, q = (r, w) => [CX + ux * r + nx * w, CY + uy * r + ny * w]; ext([q(39, -3.4), q(51, -3.4), q(51, 3.4), q(39, 3.4)], null, SGL.bars, GD, GL, () => [ux * 7 * K, uy * 7 * K]); }
  { const ring = (r0, r1, n = 28) => { const o = [], h = []; for (let i = 0; i < n; i++) { o.push(Pp(r1, i / n * Math.PI * 2)); h.push(Pp(r0, -i / n * Math.PI * 2)); } return [o, h]; };
    const [o1, h1] = ring(9, 16.5); ext(o1, [h1], SGL.eye, GD, GL); const pu = []; for (let i = 0; i < 18; i++) pu.push(Pp(4.6, i / 18 * Math.PI * 2)); ext(pu, null, Object.assign({}, SGL.eye, { h: SGL.eye.h + .1 }), WH, MG); }
  const g = mergeGeometries(L); for (const q of L) q.dispose(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 14); return g; }
function conSigilSolidBuild(G) { const m = new THREE.Mesh(conSigilSolidGeo(), new THREE.ShaderMaterial({ uniforms: Object.assign({ uHv: CONU.uHv }, SGU), toneMapped: false,
    vertexShader: `attribute vec3 aC, aE; varying vec3 vC, vE, vN, vW; ${SGMOVE}
      void main() { float a; vec3 n = normal; vec3 p = sgMove(position, n, a); vC = aC; vE = aE; vN = n; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uP; uniform vec4 uDis; uniform sampler2D uHv; varying vec3 vC, vE, vN, vW;
      void main() { if (uDis.w > 0. && distance(vW, uDis.xyz) < uDis.w) discard;
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW), Ld = normalize(vec3(.35, .9, .25)); float gold = smoothstep(.08, .2, vC.r - vC.b);
        vec3 an = abs(N); vec2 pp = an.y > .6 ? vW.xz : an.x > .6 ? vW.zy : vW.xy; vec3 tx = texture2D(uHv, pp / 1.6).rgb; float det = mix(.94 + (tx.r - .5) * .2, .85 + (tx.g - .5) * .45, gold);
        float dif = .62 + .38 * max(dot(N, Ld), 0.), hem = .82 + .18 * (N.y * .5 + .5), fr = pow(1. - max(dot(N, V), 0.), 3.), sp = pow(max(dot(reflect(-Ld, N), V), 0.), mix(18., 40., gold));
        vec3 c = vC * det * dif * hem + vec3(1., .97, .9) * fr * .22 + mix(vec3(.25), vec3(1., .93, .78), gold) * sp * (.25 + .6 * gold);
        float side = 1. - smoothstep(.15, .5, abs(N.y)); c += vE * side * (.32 - .14 * gold + .5 * uP) + vE * fr * .25;   /* the emissive light on the sides + the rim */
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.position.set(CON.c.x, 0, CON.c.z); m.frustumCulled = false; G.add(m); CON.sigS = m; return m; }
// ---- THE RING (its own mesh: it turns): 48 chord pieces, tan armour every 4th, a sigil block at 4 points, pink bands in + out, cyan slots
function conRingGeo(R) { const L = [], N = 48, PU = CONC.purple, P2 = CONC.purple2, TN = CONC.tan, PK = CONC.pink, CY = CONC.cyan, w = 2 * Math.PI * R / N * 1.03;
  for (let i = 0; i < N; i++) { const a = i * 2 * Math.PI / N, F = { x: R * Math.sin(a), z: R * Math.cos(a), ry: a, y: 0 };
    conBlk(L, F, w, 1.6, 2.4, 0, 0, 0, i % 2 ? PU : P2, { ch: .1 });
    conGlow(L, F, w * 1.01, .2, .05, 0, .15, 1.22, PK, 1.3); conGlow(L, F, w * 1.01, .2, .05, 0, .15, -1.22, PK, 1.3); conGlow(L, F, w * 1.01, .05, .3, 0, .81, -.95, PK, 1.1);
    if (i % 4 === 0 && i % 12 !== 0) { conBlk(L, F, 1.55, 1.95, 2.95, 0, .02, 0, TN, { ch: .12 }); conGlow(L, F, .7, .16, .05, 0, -.35, 1.49, CY, 1.3); }
    else if (i % 12 === 0) { conBlk(L, F, 1.9, 2.1, 3.1, 0, .05, 0, P2, { ch: .12 }); conSigil(L, F, 0, .2, 1.57, 1.0, PK, 1.5); conGlow(L, F, .9, .14, .05, 0, -.75, 1.57, CY, 1.4); conSigil(L, F, 0, .2, -1.57, 1.0, PK, 1.2); }
    else if (i % 2) conGlow(L, F, .45, .14, .05, 0, -.4, 1.22, CY, 1.1); }
  return conMerge(L); }
// ---- THE WALL: three receding tiers of white blocks, gallery slabs (8, 16), the top cap; cyan strips under every lip; vertical cyan slots
function conWall(L, c, R) { const N = Math.round(2 * Math.PI * R / 4.8), W = CONC.white, PA = CONC.pale, CY = CONC.cyan;
  const T = [[R, 0, 7.6, 2], [R + 1.5, 8, 15.6, 2], [R + 3, 16, 24, 1]];
  for (let i = 0; i < N; i++) { const a = (i + .5) * 2 * Math.PI / N, sn = Math.sin(a), cs = Math.cos(a);
    for (const [r, y0, y1, n] of T) { const F = { x: c.x + r * sn, z: c.z + r * cs, ry: a + Math.PI }, w = 2 * r * Math.sin(Math.PI / N) * 1.02, h = (y1 - y0) / n;
      for (let k = 0; k < n; k++) conBlk(L, F, w * (1 - .015 * ((i + k) % 2)), h - .04, 1.0 + .12 * ((i + k) % 2), 0, y0 + h * (k + .5), -.5, (i + k) % 3 ? W : PA, { ch: .1 });
      const wc = sn > .2 ? 0xffb84a : CY; /* the MODES half (her right, +x): warm */
      if (i % 2 === 1) conGlow(L, F, .16, (y1 - y0) * .55, .05, 0, (y0 + y1) / 2, .04, wc, 1.2); else conGlow(L, F, w * .55, .1, .05, 0, y0 + (y1 - y0) * .3, .04, i % 4 ? wc : CONC.pink, 1.1); }   /* the MODES half (her right, -x): warm slots */
    for (const [ri, ro, y, lip] of [[R - 2.2, R + 1.5, 8, 1], [R - .5, R + 3, 16, 1], [R + 3, R + 6.5, 24.6, 0]]) { const rc = (ri + ro) / 2, F = { x: c.x + rc * sn, z: c.z + rc * cs, ry: a + Math.PI }, w = 2 * ro * Math.sin(Math.PI / N) * 1.02;
      conBlk(L, F, w, .4, ro - ri, 0, y - .2 + (i % 2) * .014, 0, PA, { ch: .06 });   /* (z-fight) neighbours overlap 2 %: alternate 14 mm */ if (lip) conGlow(L, F, 2 * ri * Math.sin(Math.PI / N) * 1.04, .07, .05, 0, y - .3, (ro - ri) / 2 + .02, CY, 1.3); } }
  CON.ann.push({ r0: R - 2.2, r1: R + 1.5, y: 8 }, { r0: R - .5, r1: R + 3, y: 16 }, { r0: R + 3, r1: R + 6.5, y: 24.6 }); }
// (HUB LAYOUT CIRCLE) the wall as ARCS (conWall's tiers, galleries + strips) on any circle: centre cx cz, radius R, from angle a0 to a1 (the circle's own angle)
function conWallArc(L, cx, cz, R, a0, a1, dy = 0) { const W = CONC.white, PA = CONC.pale, CY = CONC.cyan, N = Math.max(2, Math.round((a1 - a0) * R / 4.8)), da = (a1 - a0) / N;
  const T = [[R, 0, 7.6, 2], [R + 1.5, 8, 15.6, 2], [R + 3, 16, 24, 1]];
  for (let i = 0; i < N; i++) { const a = a0 + (i + .5) * da, sn = Math.sin(a), cs = Math.cos(a);
    for (const [r, y0, y1, n] of T) { const F = { x: cx + r * sn, z: cz + r * cs, ry: a + Math.PI }, w = 2 * r * Math.sin(da / 2) * 1.02, h = (y1 - y0) / n;
      for (let k = 0; k < n; k++) conBlk(L, F, w * (1 - .015 * ((i + k) % 2)), h - .04, 1.0 + .12 * ((i + k) % 2), 0, y0 + h * (k + .5), -.5, (i + k) % 3 ? W : PA, { ch: .1 });
      const wc = F.x - CON.c.x > 6 ? 0xffb84a : CY;   /* the MODES half (+x): warm */
      if (i % 2 === 1) conGlow(L, F, .16, (y1 - y0) * .55, .05, 0, (y0 + y1) / 2, .04, wc, 1.2); else conGlow(L, F, w * .55, .1, .05, 0, y0 + (y1 - y0) * .3, .04, i % 4 ? wc : CONC.pink, 1.1); }
    for (const [ri, ro, y, lip] of [[R - 2.2, R + 1.5, 8, 1], [R - .5, R + 3, 16, 1], [R + 3, R + 6.5, 24.6, 0]]) { const rc = (ri + ro) / 2, F = { x: cx + rc * sn, z: cz + rc * cs, ry: a + Math.PI }, w = 2 * ro * Math.sin(da / 2) * 1.02;
      conBlk(L, F, w, .4, ro - ri, 0, y - .2 + (i % 2) * .014 + dy, 0, PA, { ch: .06 });   /* (z-fight) neighbours overlap 2 %: alternate 14 mm; a room's arcs +dy where they meet the main circle's */ if (lip) conGlow(L, F, 2 * ri * Math.sin(da / 2) * 1.04, .07, .05, 0, y - .3 + dy, (ro - ri) / 2 + .02, CY, 1.3); } }
  for (const [r0, r1, y] of [[R - 2.2, R + 1.5, 8], [R - .5, R + 3, 16], [R + 3, R + 6.5, 24.6]]) CON.ann.push({ r0, r1, y, cx, cz, a0, a1 }); }
// the CIRCLE hall's walls: the main circle's four arcs between the doorways, each room's arc outside the main circle, a PYLON on every seam (solid, lit)
function conLayWalls(L) { const c = CON.c, R = CON.R, rm = CONLAY.rooms.slice().sort((p, q) => p.a - q.a);
  for (let k = 0; k < rm.length; k++) { const A = rm[k], B = rm[(k + 1) % rm.length], a0 = A.a + A.be, a1 = B.a - B.be + (k === rm.length - 1 ? Math.PI * 2 : 0); conWallArc(L, c.x, c.z, R, a0, a1); }
  for (const Q of rm) { conWallArc(L, Q.x, Q.z, Q.r, Q.a - Q.th, Q.a + Q.th, .03);
    for (const sd of [-1, 1]) { const a = Q.a + sd * Q.be, F = { x: c.x + (R + .9) * Math.sin(a), z: c.z + (R + .9) * Math.cos(a), ry: a + Math.PI };
      conBlk(L, F, 3.6, 25.4, 3.6, 0, 12.7, 0, CONC.purple2, { solid: 1, ch: .14 }); conBlk(L, F, 4.2, .5, 4.2, 0, 25.65, 0, CONC.tan, { ch: .1 });
      for (const y of [8, 16]) conBlk(L, F, 4.0, .5, 4.0, 0, y, 0, CONC.tan, { ch: .08 });
      conGlow(L, F, .18, 23, .06, 0, 12.6, 1.82, CY_LAY(Q), 1.4); for (const y of [3.2, 11.6, 19.8]) conGlow(L, F, 1.6, .12, .06, 0, y, 1.82, CONC.pink, 1.3); } } }
const CY_LAY = Q => Q.id === 'portal' ? CONC.cyan : Q.id === 'garage' ? CONC.pink : 0xffb84a;
// (CIRCLE) the hop route on any circle (conBlocks' south routes): floor block -> cubes (rise <= 2 m) -> the 8 m gallery -> cubes -> the 16 m gallery
function conHop(L, cx, cz, R, phi) { const W = CONC.white, CY = CONC.cyan, ux = Math.sin(phi), uz = Math.cos(phi), tx = Math.cos(phi), tz = -Math.sin(phi);
  for (const [r, t, top, sz] of [[R - 7, 0, 1.2, 2.2], [R - 6, 2.8, 3.0, 1.6], [R - 5, .4, 5.0, 1.6], [R - 4, -2.4, 7.0, 1.6], [R - 4, 3.0, 10.0, 1.6], [R - 5, 5.5, 12.0, 1.6], [R - 3, 7.6, 14.0, 1.6]]) {
    const F = { x: cx + ux * r + tx * t, z: cz + uz * r + tz * t, ry: phi + Math.PI }, h = top < 2 ? top : sz;
    conBlk(L, F, sz, h, sz, 0, top - h / 2, 0, W, { solid: 1, ch: .09 }); conGlow(L, F, sz * .7, .07, .05, 0, top - h + .25, sz / 2 + .01, CY, 1.4); conGlow(L, F, .07, sz * .5, .05, -sz / 2 + .2, top - h / 2, sz / 2 + .01, CY, 1.1); } }
// (CIRCLE) the floor-block clusters, off the pads, the set + the doorways; the EAST room's hop route
function conLayBlocks(L, rng) { const c = CON.c, W = CONC.white, PA = CONC.pale, CY = CONC.cyan, PK = CONC.pink;
  const cluster = (x0, z0, phi, big) => { const F = { x: x0, z: z0, ry: phi + Math.PI };
    const L2 = big ? [[0, 0, 2.2, 1.6, 2.2], [2.0, .4, 1.6, 1.0, 1.8], [-.4, -1.9, 1.6, 1.2, 1.4]] : [[0, 0, 1.4, 1.1, 1.4]];
    for (const [x, z, w, h, d] of L2) { conBlk(L, F, w, h, d, x, h / 2, z, rng() < .5 ? W : PA, { solid: 1, ch: .1 }); conGlow(L, F, w * .9, .06, .05, x, .1, z + d / 2 + .01, CY, 1.3);
      if (w > 1.5) conSigil(L, F, x, h * .55, z + d / 2 + .02, Math.min(.8, h * .5), PK, 1.3); } };
  const at = (phi, r, big) => cluster(c.x + r * Math.sin(phi), c.z + r * Math.cos(phi), phi, big);
  for (const sd of [-1, 1]) { at(sd * 1.0, CONLAY.inner ? 21.5 : 17, 0); at(Math.PI + sd * .5, CONLAY.inner ? 21.5 : 17, 0); at(sd * 2.0, 18.5, 1); }   /* (PAD RING INNER) the small clusters out of the pads' way */
  const E = CONLAY.rooms.find(q => q.id === 'east'), Wr = CONLAY.rooms.find(q => q.id === 'west');
  if (E) conHop(L, E.x, E.z, E.r, E.a);
  if (Wr) { cluster(Wr.x - 4.2, Wr.z + 4.6, -Math.PI / 2, 1); cluster(Wr.x - 5.5, Wr.z - 4.2, -Math.PI / 2 - .4, 0); } }
// floor-block clusters (the ref's foreground cubes: white, a cyan base strip, a pink sigil) + the HOP CUBES (routes up the wall)
function conBlocks(L, c, R, rng) { const W = CONC.white, PA = CONC.pale, CY = CONC.cyan, PK = CONC.pink, s = CON.s;
  const cluster = (phi, r, big) => { const F = { x: c.x + r * Math.sin(phi), z: c.z + r * Math.cos(phi), ry: phi + Math.PI };
    const L2 = big ? [[0, 0, 2.2, 1.6, 2.2], [2.0, .4, 1.6, 1.0, 1.8], [-.4, -1.9, 1.6, 1.2, 1.4]] : [[0, 0, 1.4, 1.1, 1.4]];
    for (const [x, z, w, h, d] of L2) { conBlk(L, F, w, h, d, x, h / 2, z, rng() < .5 ? W : PA, { solid: 1, ch: .1 }); conGlow(L, F, w * .9, .06, .05, x, .1, z + d / 2 + .01, CY, 1.3);
      if (w > 1.5) conSigil(L, F, x, h * .55, z + d / 2 + .02, Math.min(.8, h * .5), PK, 1.3); } };
  for (const sd of [-1, 1]) { cluster(sd * .33, 25 * s, 1); cluster(sd * .98, (CON.sig ? 17.5 : 15) * s, 0); cluster(Math.PI + sd * .5, (CON.sig ? 18 : 16) * s, 0); cluster(sd * 2.1, 22 * s, 1); }
  // the HOP ROUTES in three wall gaps (60, 180, 300 deg): floor block -> cubes (rise <= 2 m) -> the 8 m gallery -> cubes -> the 16 m gallery
  for (const phi of [.4, Math.PI - .75]) {   /* south: beside her arrival lane, on the STORY side */ const ux = Math.sin(phi), uz = Math.cos(phi), tx = Math.cos(phi), tz = -Math.sin(phi);
    for (const [r, t, top, sz] of [[R - 7, 0, 1.2, 2.2], [R - 6, 2.8, 3.0, 1.6], [R - 5, .4, 5.0, 1.6], [R - 4, -2.4, 7.0, 1.6], [R - 4, 3.0, 10.0, 1.6], [R - 5, 5.5, 12.0, 1.6], [R - 3, 7.6, 14.0, 1.6]]) {
      const F = { x: c.x + ux * r + tx * t, z: c.z + uz * r + tz * t, ry: phi + Math.PI }, h = top < 2 ? top : sz;
      conBlk(L, F, sz, h, sz, 0, top - h / 2, 0, W, { solid: 1, ch: .09 }); conGlow(L, F, sz * .7, .07, .05, 0, top - h + .25, sz / 2 + .01, CY, 1.4); conGlow(L, F, .07, sz * .5, .05, -sz / 2 + .2, top - h / 2, sz / 2 + .01, CY, 1.1); } } }
// ---- THE FLOOR: polished white tiles (2 m, grout from world x / z), the neon INLAY rings + spokes (exact, in the shader), the PAINTED reflection map
function conFloorMat(R, arches) { const m = new THREE.MeshStandardMaterial({ color: CONPAL.dark && CONPAL.on ? 0x16131f : CONPAL.on ? 0xf0efec : 0xe4e2ec, roughness: .1, metalness: 0, envMapIntensity: 1.0, emissive: 0xffffff, emissiveIntensity: CON.refl === 'PAINTED' ? .7 : 0, emissiveMap: conPaint(R, arches) });
  m.userData.noLook = true; m.userData.gi = 1; m.userData.dis = 1; const AX = new Array(16).fill(99); arches.forEach((A, i) => { if (i < 16) AX[i] = A.phi; });
  const U = { uA: { value: AX }, uPT: CONU.uPT, uR: { value: new THREE.Vector4(9 * CON.s, 14 * CON.s, CONLAY.on ? 19.5 : 22 * CON.s, R - 1.3) }, uC: { value: new THREE.Vector2(CON.c.x, CON.c.z) }, uGK: CONU.uGK };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); { const X = CONTX(); s.uniforms.uPlt = { value: X.plt }; s.uniforms.uGrn = { value: X.grn }; s.uniforms.uHt = CONU.uHt; s.uniforms.uWarm = CONU.uWarm; s.uniforms.uPLp = CONU.uPLp; s.uniforms.uPLc = CONU.uPLc; s.uniforms.uMood = CONU.uMood; s.uniforms.uMSp = CONU.uMSp; s.uniforms.uMSc = CONU.uMSc; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vFW = (modelMatrix * vec4(transformed, 1.)).xz;');
    s.uniforms.uDis = CONU.uDis;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uA[16]; uniform float uPT; uniform vec4 uR; uniform vec2 uC; uniform float uGK; uniform vec4 uDis; uniform sampler2D uPlt, uGrn; uniform float uHt; varying vec2 vFW;\n' + CONPOOL + '')
      .replace('void main() {', 'void main() { float disE = 0.;\n' + CONDIS.replace(/DWP/g, 'vec3(vFW.x, 0., vFW.y)'))
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 fp = vFW - uC; vec2 tq = fp / 2.; vec2 tf = fract(tq); vec2 tw = fwidth(tq) * 1.2 + .006; float grout = max(1. - smoothstep(0., tw.x, min(tf.x, 1. - tf.x)), 1. - smoothstep(0., tw.y, min(tf.y, 1. - tf.y)));
  float th = fract(sin(dot(floor(tq), vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= (.96 + th * .07) * (1. - grout * .38);
  float rr = length(fp), an = atan(fp.x, fp.y), aw = fwidth(rr) + .01; vec3 inl = vec3(0.);
  inl += vec3(.25, .9, 1.) * (1. - smoothstep(.06, .06 + aw, abs(rr - uR.x))) + vec3(.25, .9, 1.) * (1. - smoothstep(.04, .04 + aw, abs(rr - uR.x * .56)));
  inl += ${CONPAL.hv ? 'vec3(1., .8, .45)' : 'vec3(1., .25, .85)'} * ((1. - smoothstep(.07, .07 + aw, abs(rr - uR.y + .3))) + (1. - smoothstep(.05, .05 + aw, abs(rr - uR.y - .3))));
  float sp8 = rr * abs(mod(an + .3927, .7854) - .3927); inl += vec3(.25, .9, 1.) * (1. - smoothstep(.05, .05 + fwidth(sp8) + .01, sp8)) * step(uR.x + .2, rr) * step(rr, uR.y - .6);
  inl += vec3(.25, .9, 1.) * (1. - smoothstep(.05, .05 + aw, abs(rr - uR.w)));
  float sect = 9.; for (int i = 0; i < 16; i++) { float d = abs(mod(an - uA[i] + 3.14159, 6.28318) - 3.14159); sect = min(sect, d); } /* the angle to the nearest arch axis */
  vec3 hcol = vec3(.25, .9, 1.); /* MODES amber (her right, +x) / STORY cyan */
  inl += hcol * (1. - smoothstep(.07, .07 + aw, abs(rr - uR.z))) * smoothstep(.05, .07, sect);
  float sp = rr * sect, spw = fwidth(sp) + .01; inl += ${CONPAL.hv ? 'vec3(1., .8, .45)' : 'vec3(1., .25, .85)'} * (1. - smoothstep(.06, .06 + spw, abs(sp - 1.3))) * step(uR.z + .6, rr) * step(rr, uR.z + 2.6) * step(sect, .2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1), clamp(inl.r + inl.b, 0., 1.) * .6);
  vec3 pe = texture2D(emissiveMap, vEmissiveMapUv).rgb; float pl = max(pe.r, max(pe.g, pe.b)); /* the PAINTED reflection as a TINT: the colour of what stands above, not a white wash */
  vec3 hue = pe / max(pl, .001); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * hue * hue, clamp(pl * uPT, 0., .9));
  ${CONPAL.dark && CONTX().plt ? 'if (uHt > .5) { vec3 plt = texture2D(uPlt, fp / 8.).rgb; float gw = texture2D(uGrn, fp / 7.).r; diffuseColor.rgb = mix(diffuseColor.rgb, plt * (.75 + .5 * gw) * (uHt > 1.5 ? 1.8 : 1.) * ' + (CONPC.ref ? 'vec3(.62, .4, .55)' : CONPC.on ? 'vec3(1.4, .68, .95)' : 'vec3(1.)') + ', uHt > 1.5 ? .92 : .85) * (1. - grout * (uHt > 1.5 ? .15 : .3)); }' : ''}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += inl * uGK * .9 + vec3(.4, 2.2, 2.6) * disE * 2.;\n  conMoodApply(reflectedLight, material.diffuseColor, vec3(vFW.x, 0., vFW.y), vec3(0., 1., 0.));\n  if (uWarm > .5) reflectedLight.directDiffuse += material.diffuseColor * conPool(vec3(vFW.x, 0., vFW.y), vec3(0., 1., 0.));'); };
  m.customProgramCacheKey = () => 'construct-floor' + (CONPAL.dark ? 'd' : ''); return m; }
// the painted reflection (chamber 08e chbFloorGlow's trick): the hub's purple + pink under it, the beam's cyan core, each arch's colour pooled in front of it,
// the ring's pink + the wall's cyan as faint bands -- painted once into a 512 map over the disc (u, v = the disc's own uv)
function conPaint(R, arches) { const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), Rf = CONLAY.on ? CONLAY.Rf : R + 7, px = x => S / 2 + x * S / (2 * Rf), pz = z => S / 2 + z * S / (2 * Rf) /* (the disc's v = 1 is world -z: canvas top) */, k = S / (2 * Rf);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); if (!CONHUB.pools) { const t0 = new THREE.CanvasTexture(cv); t0.colorSpace = THREE.SRGBColorSpace; return t0; } g.globalCompositeOperation = 'lighter';
  const pool = (x, z, rx, rz, rot, col, a) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.save(); g.translate(px(x), pz(z)); g.rotate(rot); g.scale(rx * k, rz * k); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  const band = (r, w, col, a) => { g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = w * k; g.beginPath(); g.arc(px(0), pz(0), r * k, 0, 7); g.stroke(); };
  pool(0, 0, 13, 13, 0, (CONPAL.hv ? '214,206,190' : CONPAL.dark ? '70,44,140' : '150,80,170'), .85); pool(0, 0, 10, 10, 0, (CONPAL.hv ? '240,230,210' : CONPAL.dark ? '30,150,180' : '255,79,184'), .45); pool(0, 9, 5.5, 10, 0, (CONPAL.hv ? '226,220,206' : CONPAL.dark ? '80,56,150' : '166,111,182'), .7); pool(0, 13, 2.2, 9, 0, (CONPAL.hv ? '240,230,210' : CONPAL.dark ? '40,170,200' : '255,79,184'), .5);   /* the hub + its streak toward her arrival */
  pool(0, 0, 3.2, 3.2, 0, '63,232,255', 1); pool(0, 11, 1.3, 13, 0, '63,232,255', .75);   /* the beam: its core under the tower + its streak */
  band(CON.ringR, 3.4, (CONPAL.hv ? '240,230,210' : '255,79,184'), .3); band(CON.ringR + 1.6, .8, (CONPAL.hv ? '250,238,214' : '240,192,138'), .2); band(R - .6, 1.8, '63,232,255', .35);
  pool(0, -CONGATE.r * CON.s + 6, 5, 7, 0, '63,232,255', .7); pool(0, -CONGATE.r * CON.s + 3, 8, 3.5, 0, '255,255,255', .35);   /* the gate's pool toward the hall */
  for (const D of CON_DEST) { const r = CON.padR * CON.s, cc = new THREE.Color(D.col); pool(r * Math.sin(D.phi), r * Math.cos(D.phi), 2.6, 2.6, 0, `${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0}`, .8); }
  for (const A of arches) { const r = A.r - 4.5, x = r * Math.sin(A.phi), z = r * Math.cos(A.phi), c = new THREE.Color(A.trim); pool(x, z, 2.6, 7.5, -A.phi, `${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0}`, .95); pool(x * .93, z * .93, 1.4, 4, -A.phi, '255,255,255', .25); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
// the white room's env (the floor's + the blocks' sheen): a small PMREM of a white box with cyan / pink strips, built once
// (1756) the hub's env PMREM is made at the CITY env's cube-UV size: three keys every lit program by that size, so a smaller hub env compiled the city's
// materials once for it and AGAIN for the city's after the hand-back (+~10 programs in the skydive). Same size = the same programs.
function conEnvSize(e) { const h = e && e.image && e.image.height; return h && h >= 64 ? Math.round(h / 4) : 128; }
function conEnvMake(size) { try { const sc = new THREE.Scene(), b = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: CONPAL.dark ? 0x0c0a14 : 0xeeedf4, side: THREE.BackSide })); b.position.y = 12; sc.add(b);
    const st = (w, h, d, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); sc.add(m); };
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * 29, z = Math.cos(a) * 29; st(Math.abs(Math.cos(a)) * 50 + 1, .6, Math.abs(Math.sin(a)) * 50 + 1, x, 7.6, z, CONPC.on && CONPAL.dark ? 0x7a3a8a : CONC.cyan, 1.6); }
    st(14, 4, 14, 0, 3, 0, CONPAL.dark ? (CONPC.on ? 0x3a1a40 : 0x3a2470) : CONC.purple, 1); st(26, .8, 26, 0, 18, 0, CONPAL.dark ? (CONPC.ref ? 0x6a1a4c : CONPC.on ? 0x6a3a22 : 0x1d7a96) : CONC.pink, 1.4); st(2, 26, 2, 0, 20, 0, CONC.cyan, 2);
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(sc, .03, .1, 60, { size: size || 128 }).texture; pm.dispose(); sc.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return t; } catch (e) { console.warn('construct env', e); return null; } }
// ---- the beam (+ two helix ribbons in the same draw: aK 0 = the column, 1 = a ribbon) and the portal panels (dark glass, a glowing rim, a faint cube grid)
function conBeam(c, R) { const cyl = new THREE.CylinderGeometry(1.0, 1.0, 26, 24, 1, true); cyl.translate(0, .7 + 13, 0); const parts = [cyl];
  for (const ph of [0, Math.PI]) { const pts = []; for (let i = 0; i <= 140; i++) { const u = i / 140, a = ph + u * Math.PI * 2 * 3.2; pts.push(new THREE.Vector3(1.75 * Math.sin(a), .8 + u * 9.5, 1.75 * Math.cos(a))); }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .05, 5, false)); }
  for (const g of parts) { const n = g.attributes.position.count, k = new Float32Array(n).fill(g === cyl ? 0 : 1); g.setAttribute('aK', new THREE.BufferAttribute(k, 1)); g.deleteAttribute('uv'); }
  const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)); parts.forEach(p => p.dispose()); g.translate(c.x, 0, c.z);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT, uBC: { value: new THREE.Color(0x3fe8ff).convertSRGBToLinear() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'attribute float aK; varying float vK; varying vec3 vN, vV; varying float vY; void main() { vK = aK; vY = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uT; uniform vec3 uBC; varying float vK; varying vec3 vN, vV; varying float vY;
      void main() { vec3 cy = uBC;   /* (1605) ALPHA-blended, not additive: over the white room additive light reads white -- now the body is CYAN, the core near-white */
        if (vK > .5) { float p = .75 + .25 * sin(vY * 3. - uT * 5.); gl_FragColor = vec4(mix(cy, vec3(.75, 1., 1.), .25 * p), .95); return; }
        float f = abs(dot(normalize(vN), normalize(vV))), st = .8 + .2 * sin(vY * 1.7 - uT * 4.) * sin(vY * .6 + uT * 1.3);
        float fade = smoothstep(.7, 1.6, vY) * (1. - smoothstep(20., 27., vY)), core = smoothstep(.82, .98, f);
        gl_FragColor = vec4(mix(cy * (.75 + .25 * st), vec3(.85, 1., 1.), core), (.35 + .55 * pow(f, 1.5)) * fade); }` }));
  m.frustumCulled = false; m.renderOrder = 4; return m; }
// ================================================================ THE GATE + THE PADS (Colin, Dec 11: "ONE GIANT GATE instead of many arches": a single big
// portal ring; round the CENTERPIECE, WEIGHTED PADS on the floor, one per destination, each with a tiny hint of where it goes. STEP ON a pad = it sinks
// (click + light), the centerpiece shows a 3-D HOLOGRAM MINIATURE of that place, the destination is ARMED in the gate (its chevrons light, its membrane
// opens in that colour) and that place PRE-WARMS in the background while she walks to it (the city: its hidden pieces' programs compiled; the arena:
// built + compiled). Walk through the gate = that world builds around her (the dissolve + build-up below). One destination previews / loads at a time.
// A new destination = one row here (+ its arrive() and prewarm()).
// (Colin, Dec 12: "the Construct IS THE HUB": the game starts here -- the title's JACK IN -- and the quick menus are shortcuts) THREE destinations for now.
// A page destination (url) warps, dissolves, then loads its own page with &hub=1 (its pause BACK TO HUB returns here); the others build in this page.
const CON_DEST = [
  { id: 'story', name: 'HAZARD CITY', col: 0xff8a2a, phi: -.3, holo: 'city', hs: 1.25 },
  { id: 'arena', name: 'BALL ARENA', col: 0x3fe8ff, phi: 0, holo: 'arena', hs: 1.5 },
  { id: 'cube', name: 'CUBE ARENA', col: 0xb06cff, phi: .3, holo: 'cube', hs: 1.5, url: './index.html?zone=cube&go=1&hub=1&via=gate', spin: 1 },
  { id: 'territory', name: 'TERRITORY', col: 0x62ff4a, phi: -1.2, holo: 'city', hs: 1.25, url: './index.html?sb=territory&go=1&hub=1&via=gate' },
  { id: 'cubepaint', name: 'CUBE PAINT', col: 0xffc21a, phi: 1.2, holo: 'cube', hs: 1.5, url: './index.html?sb=cubepaint&go=1&hub=1&via=gate', spin: 1 } ];   /* (12i) */   /* (12h) the DOMINATION test, its own page */
if (CONPC.on && CONPAL.dark) { const M = CONPC.ref ? { story: 0xff7a2a, arena: 0x3fe8ff, cube: 0xff3fd2 } : { story: 0xffa628, arena: 0x3fe8ff, cube: 0xff4fd2 }; for (const D of CON_DEST) if (M[D.id]) D.col = M[D.id]; }   /* (HUB PALETTE CITY) amber / cyan / magenta */
// (Colin on 1849: "stepping on a destination pad should LOCK that destination ... add a CHARACTER / GARAGE pad that brings the set back up") PAD LOCK: ON (default)
// -- a destination pad LOCKS the set down + the hologram to that place (stays after she steps off; another destination pad switches it); the new CHARACTER pad
// (only with the hub title set) brings the set back up, the hologram down and disarms the gate. OFF = 1849 (the set rises as soon as she steps off).
CON.padLock = (() => { try { return localStorage.getItem('santa.padLock') !== 'OFF'; } catch (e) { return true; } })();
if (CON.padLock && (() => { try { return localStorage.getItem('santa.hubTitleSet') !== 'OFF'; } catch (e) { return true; } })()) CON_DEST.push({ id: 'garage', name: 'CHARACTER', col: 0xff4fd8, phi: -.62, holo: 'garage', hs: 1.2, set: 1 });
CONLAY.inner = CONLAY.on && (() => { try { return localStorage.getItem('santa.padRing') !== 'OUTER'; } catch (e) { return true; } })();   /* (Colin: "scattered round the perimeter, you wouldn't even know they're there") PAD RING: INNER (default: round the courtyard, at the diagonals) / OUTER */
if (CONLAY.inner) { CONLAY.padR = 16.2; CON.padR = CONLAY.padR; }
if (CONLAY.on) { const B = CONLAY.inner ? { story: 320, arena: 40, cube: 140, garage: 220, territory: 270, cubepaint: 90 } : { story: 327, arena: 33, cube: 303, garage: 237, territory: 270, cubepaint: 90 }; for (const D of CON_DEST) if (B[D.id] != null) D.phi = Math.PI - B[D.id] * Math.PI / 180; }   /* (HUB LAYOUT CIRCLE) compass slots (deg from north, clockwise): HAZARD CITY 327 + BALL 33 either side of the north path, CUBE 303, CHARACTER 237 (by the garage); free: 57, 123 */
CONLAY.slots = [33, 57, 123, 147, 213, 237, 303, 327];
CON.hub = /[?&]hub=1(&|$)/.test(location.search);
// (Colin after 1755: "the hub is pretty messy ... we got ahead of ourselves") THE STRIP-BACK: from her spawn it reads "three pads, pick one". Every removed
// piece is on its own switch (perf LOOK, reloads), all OFF: HUB SIGIL (the 3-D loader sigil; the dark deck stays), HUB MOTES (the floating cubes, the particle
// zones + river; the knockable blocks stay only out by the wall, framing the space), HUB EXTRA HOLOS (the presence in the beam, the beam, the CALL plate, the
// light cones; ONE hologram is left: over the centre, only while she stands on a pad), HUB POOLS (the painted colour pools / bands on the floor).
const CONHUB = (() => { const g = k => { try { return localStorage.getItem('santa.hub' + k) === '1'; } catch (e) { return false; } }; return { sigil: g('Sigil'), motes: g('Motes'), holos: g('Holos'), pools: g('Pools') }; })();
const CON_HUB_URL = './index.html?sb=construct&go=1&hub=1';
setTimeout(() => { if (!CON.hub) return; const el = document.getElementById('sblabel'); if (el) el.innerHTML = '<i>HUB</i>' + (CON.on ? 'THE CONSTRUCT' : /[?&]zone=cube/.test(location.search) ? 'CUBE ARENA' : (typeof SBNOW !== 'undefined' && SBNOW ? SBNOW.name : '')); }, 0);   /* the hub is the game, not a sandbox */
// pause BACK TO HUB (08 pause menu): from a destination reached through the hub -- this page once the hall is gone, or a destination's own page opened with &hub=1
function hubBackUrl() { if (CON.on && CON.hub) return CON.st === 'gone' ? CON_HUB_URL : null; return /[?&]hub=1(&|$)/.test(location.search) ? CON_HUB_URL : null; }
const CONGFL = { on: (() => { try { return localStorage.getItem('santa.gateFlood') !== 'OFF'; } catch (e) { return true; } })() };   /* (GATE FLOOD) */
const CONGATE = { r: CONLAY.on ? CONLAY.R : 27, ri: 6.4, ro: 8.4, cy: 7.3, plinth: 1.2, N: 40, chev: 9 };   /* (CIRCLE) at the PORTAL room's centre, on the rim */
// ---- the gate (its own mesh + material: its chevrons glow up when armed), the inner DIAL ring (turns while it locks on), the MEMBRANE (opens armed)
function conGateBuild(G, mat0) { const c = CON.c, s = CON.s, gz = -CONGATE.r * s, F = { x: c.x, z: c.z + gz, ry: 0 }, L = [], W = CONC.white, PA = CONC.pale, CY = CONC.cyan;
  const { ri, ro, cy: Cy, plinth: ph, N } = CONGATE, rm = (ri + ro) / 2;
  conBlk(L, F, 19, ph, 7, 0, ph / 2, 0, W, { solid: 1, ch: .12 }); conGlow(L, F, 18.6, .06, .06, 0, ph - .06, 3.52, CY, 1.2);   /* the plinth + its lit lip */
  for (let i = 0; i < 6; i++) { const top = ph - .2 * (i + 1); conBlk(L, F, 9, top, .42, 0, top / 2, 3.7 + i * .4, i % 2 ? W : PA, { solid: 1, ch: .03 }); conGlow(L, F, 8.6, .045, .04, 0, top - .07, 3.91 + i * .4, CY, 1.1); }
  for (const sd of [-1, 1]) { conBlk(L, F, 3.4, 4.6, 5.2, sd * 7.6, ph + 2.3, 0, CONC.tan, { solid: 1, ch: .12 }); conSigil(L, F, sd * 7.6, ph + 2.6, 2.62, 1.2, CY, 1.2);   /* the two feet */
    conBlk(L, F, 2.4, 1.6, 4.4, sd * 9.8, ph + .8, 0, W, { solid: 1, ch: .1 }); conGlow(L, F, .1, 3.4, .05, sd * 6.2, ph + 1.9, 2.62, CY, 1.1); }
  // the ring: N chord blocks (the lowest sunk in the plinth: the threshold is walkable), the inner track, the 9 CHEVRONS (tan, the sigil, glow by uGK)
  for (let i = 0; i < N; i++) { const a = (i + .5) * 2 * Math.PI / N, w = 2 * rm * Math.sin(Math.PI / N) * 1.03, x = rm * Math.cos(a), y = Cy + rm * Math.sin(a); if (y + 1.2 < ph) continue;
    conBlk(L, F, w, ro - ri, 1.9 + (i % 2) * .14, x, y, 0, i % 3 ? CONC.purple2 : CONC.purple, { rz: a - Math.PI / 2, ch: .1 });   /* the hub's purple: it reads against the white wall */
    conGlow(L, F, 2 * (ri + .05) * Math.sin(Math.PI / N) * 1.04, .1, .5, (ri + .02) * Math.cos(a), Cy + (ri + .02) * Math.sin(a), 0, CY, 1.1, { rz: a - Math.PI / 2 }); }
  for (let k = 0; k < CONGATE.chev; k++) { const a = Math.PI / 2 + k * 2 * Math.PI / CONGATE.chev, x = (ro - .3) * Math.cos(a), y = Cy + (ro - .3) * Math.sin(a); if (y < ph + 1.4) continue;
    conBlk(L, F, 1.7, 2.6, 2.5, x, y, 0, CONC.tan, { rz: a - Math.PI / 2, ch: .14 });
    conBlk(L, { x: F.x, z: F.z, ry: 0 }, 1.1, 1.1, .12, x, y, 1.26, CONC.plate, { rz: a - Math.PI / 2, ch: .03 });
    conGlow(L, F, .9, .14, .06, x, y, 1.33, CY, 2.2, { rz: a - Math.PI / 2 }); }
  // colliders: the ring's sides above the plinth as boxes (local x / y), its top walkable (jetpack)
  for (let k = 0; k < 16; k++) { const a = k * 2 * Math.PI / 16, x = rm * Math.cos(a), y = Cy + rm * Math.sin(a); if (y - 1 < ph) continue; CON.boxes.push(conBox(F, x, 0, 1.25, 1.0, y - 1.25, y + 1.25)); }
  const gm = conMat(CON.gateGK = { value: 1.6 }, CON.gateCh = { value: new THREE.Vector4(0, 0, 0, 0) }); gm.userData.uLoc = { value: 1 };   /* the dial turns: textures in its own space (the gate's geometry is built in place, so own space = world for it) */ const gate = new THREE.Mesh(conMerge(L), gm); gate.frustumCulled = false; G.add(gate); CON.gate = gate;
  // the inner DIAL (its own mesh, turned about the gate's axis while it locks): 40 small blocks with glyph slots
  { const D = []; for (let i = 0; i < 40; i++) { const a = i * 2 * Math.PI / 40, x = (ri - .35) * Math.cos(a), y = (ri - .35) * Math.sin(a);
      conBlk(D, { x: 0, z: 0, ry: 0 }, .9, .55, .6, x, y, 0, CONC.purple3, { rz: a - Math.PI / 2, ch: .05 }); if (i % 2 === 0) conGlow(D, { x: 0, z: 0, ry: 0 }, .3, .14, .05, (ri - .35) * Math.cos(a), (ri - .35) * Math.sin(a), .32, CY, 1.4, { rz: a - Math.PI / 2 }); }
    const dm = new THREE.Mesh(conMerge(D), gm); dm.position.set(F.x, Cy, F.z + .05); dm.frustumCulled = false; G.add(dm); CON.dial = dm; }
  // the MEMBRANE: a disc in the ring (below the plinth top it is cut), the armed destination's colour, ripples + a rim; opens with a burst
  { const g = new THREE.CircleGeometry(ri - .62, 64); g.translate(F.x, Cy, F.z); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT, uO: { value: 0 }, uCol: { value: new THREE.Color() }, uC: { value: new THREE.Vector3(F.x, Cy, F.z) }, uR: { value: ri - .62 }, uDis: CONU.uDis, uPh: { value: ph }, uHit: { value: new THREE.Vector4(0, 0, 0, -99) }, uNear: { value: new THREE.Vector4(0, 0, 0, 0) } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `uniform vec4 uNear; uniform float uT; varying vec3 vW; void main() { vec3 p = position; float d = distance(p.xy, uNear.xy); p.z += uNear.w * exp(-d * d * .18) * (.6 + .4 * sin(uT * 6. - d * 3.));   /* it bulges toward her as she nears */
        vW = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float uT, uO, uR, uPh; uniform vec3 uCol, uC; uniform vec4 uDis, uHit; varying vec3 vW;
        void main() { if (vW.y < uPh + .01) discard;   /* (title worker, Colin's warp pick 1) the dissolve no longer cuts the gate disc: through a cut the room behind the wall showed */
          vec2 p = vec2(vW.x - uC.x, vW.y - uC.y); float r = length(p) / uR, a = atan(p.y, p.x);
          float w = sin(r * 26. - uT * 3.2 + sin(a * 5. + uT) * .6) * .5 + .5, w2 = sin(r * 11. + uT * 1.7 + a * 3.) * .5 + .5;
          float open = smoothstep(0., 1., uO * 1.25 - r * .25);   /* the opening runs out from the centre */
          float ht = uT - uHit.w, hd = distance(vW.xy, uHit.xy), hr = exp(-pow((hd - ht * 7.) * 2.2, 2.)) * exp(-ht * 1.4) * step(0., ht);   /* rings spreading from where she touched it */
          vec3 c = uCol * (.45 + .35 * w + .2 * w2 + hr * 1.6) + vec3(.85, .95, 1.) * (pow(w * w2, 6.) * .5 + hr * .8) + uCol * smoothstep(.82, 1., r) * 1.2;
          gl_FragColor = vec4(c, open * (.72 + .2 * w)); }` }));
    m.renderOrder = 5; m.visible = false; G.add(m); CON.memb = m;
    if (CONHOLE.on) { const o = m.material; m.material = conHoleMat(o.uniforms); o.dispose(); m.onBeforeRender = conHoleRender; CONHOLE.gc = new THREE.Vector3(F.x, Cy, F.z); conHoleBuild(); m.visible = true; try { conPathCompile(m); } catch (e) {} m.visible = false; } }
  CON.gateF = F; CON.gateC = new THREE.Vector3(F.x, Cy, F.z); CON.prevGz = undefined; }
// ---- the HOLOGRAM miniatures (one shader; each one merged draw): the city (the plus, its lots of towers, neon tops) and the stadium (the bowl, goals, a ball)
// ---- (Colin on 1796: "it should look like an actual hole into another dimension ... a physical hole in reality, not a plane") GATE LOOK: HOLE (default) / OLD.
// The membrane disc shows a small DESTINATION PREVIEW world rendered by a second camera that sits exactly where the player camera sits relative to the gate
// (same rotation + projection; the preview world's doorway is the gate, its ground is the hall floor's height), so through the ring the far place lines up and
// moves in true 3-D parallax. The disc samples that render at its own screen position (+ a lens warp at the boundary + a thin living rim). The preview: a sky
// dome, a ground grid (only beyond the doorway) and ONE instanced box set laid out per destination (3 draws, 3 programs, pre-compiled at build), into ONE 384-px
// tall target (allocated once, resized only if the aspect changes). It renders only from the disc's own onBeforeRender = only while the gate is open + the disc
// is drawn + the camera is on the hall side (the disc is FRONT side only: from behind / the side the ring is just a ring).
const CONHOLE = { idle: (() => { try { return localStorage.getItem('santa.portalIdle') !== 'OFF'; } catch (e) { return true; } })(), look: (() => { try { const v = localStorage.getItem('santa.gateLook2'); return v === 'HOLE' || v === 'OLD' ? v : 'VOXEL'; } catch (e) { return 'VOXEL'; } })(), H: 384, N: 230, rt: null, sc: null, cam: null, dest: null, frame: -1, ms: 0, n: 0 };
CONHOLE.on = CONHOLE.look !== 'OLD'; CONHOLE.vox = CONHOLE.look === 'VOXEL';
// (Colin on 1811: "I was picturing the portal being a bit VOXEL: simulated, endless simulation, hologram hall ... from the left or the right it bends and looks
// very 3-D") GATE LOOK: VOXEL (default) -- the same hole, but the place through it is a VOXEL SIMULATION of itself: every block a glowing voxel shell (its
// cells' edges lit, dim dithered faces, a scan band sweeping up, rare cells dropping out), an endless voxel floor receding into the fog (a pulse running out),
// far blocks ASSEMBLING (falling into place, on a loop), a matrix-ish dark sky; + a ring of floating voxel cubes just behind the doorway (strong parallax from
// the side), and the lens bends harder the more obliquely she looks through it. Same 3 draws, its own 3 programs.
// (1827, Colin: "the blocks ... are the wrong colours ... a Rubik's-cube palette ... literally the palette of the place you're going to") ONE small palette per
// place, SAMPLED from a real frame of it (k-means on its own render): a dark BASE, a MID, a LIGHT, its ACCENT (glow only), + a small HAZARD tone where it has one.
// The voxel world + the hologram use only these; the hub reference frames them (the pink rim, the CYAN scan-lines).
const CONDP = { story: { b: 0x241e41, m: 0x533f69, l: 0xaa94a9, a: 0xf8bf75, hz: 0xd78650 },   /* HAZARD CITY: indigo-plum blocks, mauve-grey, amber light */
  arena: { b: 0x3e3459, m: 0x6d5f8c, l: 0xc2b4ce, a: 0xfd73d4, hz: 0xd8b850 },   /* BALL ARENA: the lavender deck + its pink team light (the goals' thin yellow band) */
  cube: { b: 0x201138, m: 0x692a81, l: 0x90588b, a: 0xdebd69, hz: 0xdb57b5 } };   /* CUBE: deep violet + its gold grid */
const CONVX = { u: { uAcc: { value: new THREE.Color() }, uT: CONU.uT, uHor: { value: new THREE.Color() }, uFN: { value: 40 }, uFF: { value: 420 } } };
const CONVX_HASH = `float vxh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vxn(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;
function conVoxBlockMat() { return new THREE.ShaderMaterial({ uniforms: CONVX.u, vertexColors: true,
  vertexShader: `uniform float uT; uniform vec3 uAcc; varying vec3 vW, vN, vC; varying float vS, vF; ${CONVX_HASH}
    void main() { vec3 ip = instanceMatrix[3].xyz; float s = vxh(ip.xz + ip.y); vS = s; float far = smoothstep(170., 300., -ip.z + abs(ip.x) * .3); vF = far;
      vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); float ph = fract(uT * .09 + s); w.y += far * pow(1. - smoothstep(0., .3, ph), 2.) * 70.;   /* far blocks ASSEMBLE: they fall into place, on a loop */
      vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vC = instanceColor * color; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uT, uFN, uFF; uniform vec3 uHor, uAcc; varying vec3 vW, vN, vC; varying float vS, vF; ${CONVX_HASH}
    void main() { vec3 n = abs(vN); vec2 f = n.x > .5 ? vW.zy : (n.y > .5 ? vW.xz : vW.xy); float vs = 1.6; vec2 cl = floor(f / vs), g = abs(fract(f / vs) - .5);
      float ln = smoothstep(.41, .49, max(g.x, g.y)), ch = vxh(cl + vS * 17.); if (ch > .985 - vF * .25 && vxh(cl + floor(uT * 3.)) > .5) discard;   /* cells drop out (more at the far edge) */
      vec3 c = vC * (.45 + .3 * ch) * (.8 + .2 * step(.5, vxn(gl_FragCoord.xy))) + uAcc * 1.5 * ln;   /* (1827) dim near-monochrome faces in the place's tones, EDGES in its accent */
      c += vec3(.2, .85, 1.) * 1.1 * exp(-(fract(vW.y * .025 - uT * .22 + vS) - .5) * (fract(vW.y * .025 - uT * .22 + vS) - .5) * 256.);   /* the SCAN band sweeping up: CYAN */
      c *= .78 + .22 * step(1., mod(gl_FragCoord.y, 3.)); if (vxh(vec2(vS, floor(uT * 9.))) > .975) c *= .35;   /* scan-lines + a rare flicker */
      c = mix(c, uHor * .55, smoothstep(uFN, uFF, distance(vW, cameraPosition))); gl_FragColor = vec4(c, 1.); }` }); }
function conVoxGndMat() { return new THREE.ShaderMaterial({ uniforms: Object.assign({ uA: { value: new THREE.Color() }, uL: { value: new THREE.Color() } }, CONVX.u),
  vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 uA, uL, uHor; uniform float uT, uFN, uFF; varying vec3 vW; ${CONVX_HASH}
    void main() { vec2 f = vW.xz / 4., cl = floor(f), g = abs(fract(f) - .5); float ln = smoothstep(.43, .5, max(g.x, g.y)), h = vxh(cl), d = distance(vW, cameraPosition);
      float wv = exp(-pow((length(vW.xz) - mod(uT * 45., 520.)) * .08, 2.));   /* a PULSE running out across the endless floor */
      vec3 c = uA * (.7 + .5 * h * h) + uL * ln * .9 + vec3(.2, .85, 1.) * wv * (.4 + ln); c *= .8 + .2 * step(1., mod(gl_FragCoord.y, 3.));
      c = mix(c, uHor * .55, smoothstep(uFN * .5, uFF * 1.3, d)); gl_FragColor = vec4(c, 1.); }` }); }
function conHoleBuild() { const H = CONHOLE, S = new THREE.Scene(); S.fog = new THREE.Fog(0xffffff, 60, 560); H.sc = S;
  H.sky = new THREE.Mesh(new THREE.SphereGeometry(640, 24, 12), new THREE.ShaderMaterial({ uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uVox: { value: H.vox ? 1 : 0 }, uT: CONU.uT }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 uTop, uHor; uniform float uVox, uT; varying vec3 vD; void main() { float y = vD.y; vec3 c = mix(uHor, uTop, pow(clamp(y, 0., 1.), .55)); c += uHor * .35 * exp(-abs(y) * 22.);
      if (uVox > .5) { c *= .32; float col = floor(atan(vD.x, -vD.z) * 90.), r = fract(sin(col * 12.9898) * 43758.5453); c += uHor * .5 * step(.86, r) * pow(fract(y * 2.5 + uT * (.1 + .3 * r) + r), 6.) * smoothstep(-.05, .3, y); }   /* the matrix: dim streams of light falling */
      gl_FragColor = vec4(c, 1.); }` }));
  H.sky.renderOrder = -1; H.sky.frustumCulled = false; S.add(H.sky);
  { const g = new THREE.PlaneGeometry(1400, 700, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, -350);   /* only BEYOND the doorway */
    if (H.vox) { g.dispose(); const g2 = new THREE.PlaneGeometry(2400, 1200, 1, 1); g2.rotateX(-Math.PI / 2); g2.translate(0, 0, -600); H.gnd = new THREE.Mesh(g2, conVoxGndMat()); } else
    H.gnd = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uA: { value: new THREE.Color() }, uL: { value: new THREE.Color() }, uHor: { value: new THREE.Color() } },
      vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uA, uL, uHor; varying vec3 vW; void main() { vec2 q = abs(fract(vW.xz / 8.) - .5); float ln = 1. - smoothstep(.0, .035, min(q.x, q.y)); float d = distance(vW, cameraPosition);
        vec3 c = mix(uA, uL, ln * (1. - smoothstep(40., 260., d)) * .8); c = mix(c, uHor, smoothstep(60., 560., d)); gl_FragColor = vec4(c, 1.); }` }));
    H.gnd.frustumCulled = false; S.add(H.gnd); }
  { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); const n = g.attributes.position.count, N = g.attributes.normal, C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = N.getY(i) > .5 ? 1 : N.getY(i) < -.5 ? .35 : Math.abs(N.getX(i)) > .5 ? .62 : .8; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    H.blk = new THREE.InstancedMesh(g, H.vox ? conVoxBlockMat() : new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), H.N); H.blk.instanceMatrix.setUsage(THREE.DynamicDrawUsage); H.blk.frustumCulled = false;
    for (let i = 0; i < H.N; i++) H.blk.setColorAt(i, _cC.setRGB(1, 1, 1)); S.add(H.blk); }
  H.cam = new THREE.PerspectiveCamera(); H.cam.matrixAutoUpdate = false; H.cam.matrixWorldAutoUpdate = false;
  H.rt = new THREE.WebGLRenderTarget(Math.round(H.H * (camera.aspect || .5)), H.H, { depthBuffer: true }); H.rt.texture.colorSpace = THREE.SRGBColorSpace; H.mat.uniforms.uTex.value = H.rt.texture;
  conHoleSet(CON_DEST[0]); H.dest = null; H.cam.projectionMatrix.copy(camera.projectionMatrix); H.cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); try { renderer.compile(S, H.cam); } catch (e) {} }
function conHoleSet(D) { const H = CONHOLE, B = H.blk, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), rng = conRng(11); let k = 0;
  const box = (x, y, z, w, h, d, col, ry = 0) => { if (k >= H.N) return; Q.setFromAxisAngle(V.set(0, 1, 0), ry); B.setMatrixAt(k, M.compose(V.set(x, y, z), Q, Sc.set(w, h, d))); B.setColorAt(k, _cC.setHex(col)); k++; };
  const DP = CONDP[D.id] || CONDP.story, hor = new THREE.Color(DP.m).lerp(new THREE.Color(DP.a), .3), P = [new THREE.Color(DP.b).multiplyScalar(.55).getHex(), hor.getHex(), new THREE.Color(DP.b).multiplyScalar(.8).getHex(), DP.a];   /* (1827) the place's own: sky / horizon / ground / its accent lines */
  CONVX.u.uAcc.value.setHex(DP.a);   /* (hub palette REF) dark plum, PINK leading; each place's own accent only in its blocks */
  H.sky.material.uniforms.uTop.value.setHex(P[0]); H.sky.material.uniforms.uHor.value.setHex(P[1]); H.gnd.material.uniforms.uA.value.setHex(P[2]); H.gnd.material.uniforms.uL.value.setHex(P[3]); H.gnd.material.uniforms.uHor.value.setHex(P[1]); H.sc.fog.color.setHex(P[1]); CONVX.u.uHor.value.setHex(P[1]);
  if (H.vox) { const nc = [0xff4fd8, 0x3fe8ff, 0xff4fd8, 0xff8a2a], r2 = conRng(29); for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, z = -(2.5 + r2() * 26), x = sd * (4 + r2() * 11), y = 1 + r2() * 15, sz = .8 + r2() * 2.4;   /* floating voxel cubes just behind the doorway: the side-on PARALLAX */
      box(x, y, z, sz, sz, sz, nc[i % 4], r2() * 3); } }
  if (D.id === 'story') { const C = [0x4a3a48, 0x5a4a58, 0x6a5a66, 0x3e2e40, 0xff4fd8];   /* HAZARD CITY: a street straight ahead, blocks both sides, hazard bands, a crane */
    for (let i = 0; i < 112; i++) { const sd = i % 2 ? 1 : -1, z = -(14 + Math.pow(rng(), .8) * 380), x = sd * (10 + rng() * (18 + -z * .25)), w = 6 + rng() * 12, h = 8 + rng() * (14 + -z * .14);
      box(x, 0, z, w, h, w * (.7 + rng() * .6), C[Math.floor(rng() * C.length)]); if (i % 3 === 0) box(x, h * (.35 + rng() * .4), z, w * 1.03, .9, w * (.7 + .6 * .5) * 1.03, rng() < .35 ? 0xff8a2a : 0xff4fd8); }
    const mx = 26, mz = -70; box(mx, 0, mz, 1.6, 52, 1.6, 0xff8a2a); box(mx - 8, 52, mz, 34, 1.4, 1.4, 0xff8a2a); box(mx - 22, 44, mz, .2, 8, .2, 0xffd8f2); box(mx + 6, 51, mz, 4, 3, 3, 0x3fe8ff); }
  else if (D.id === 'arena') { const cz = -70;   /* the BALL ARENA: a bowl of stands round a pitch, pylons, the big ball */
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, x = Math.sin(a) * 52, z = cz + Math.cos(a) * 34; box(x, 0, z, 9, 5 + (i % 2) * 1.5, 4, i % 2 ? 0xff4fd8 : 0x3fe8ff, a); box(x * 1.12, 0, cz + (z - cz) * 1.18, 9, 10 + (i % 3) * 2, 4, i % 4 ? 0x4a2a4a : 0xff4fd8, a); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 40, 0, cz + sz * 24, 1.2, 26, 1.2, 0xff8a2a);
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (x * x + y * y + z * z <= 5) box(x * 2.4, 9 + y * 2.4, cz + z * 2.4, 2.5, 2.5, 2.5, (x + y + z) % 2 ? 0x3fe8ff : 0xffd8f2); }
  else if (D.id === 'territory') { const cz = -70, tc = [0xff3fb4, 0xffc21a, 0x62ff4a, 0x8a64ff];   /* (12h) TERRITORY: the plus-shaped board of tiles, each arm its team's colour, low blocks on it */
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { if (Math.abs(i) > 2 && Math.abs(j) > 2) continue; const arm = Math.abs(i) <= 2 && Math.abs(j) <= 2 ? -1 : j > 2 ? 0 : j < -2 ? 1 : i < -2 ? 2 : 3;
      box(i * 5.2, -.3, cz + j * 5.2, 4.9, .5, 4.9, arm < 0 ? 0x4a3a58 : tc[arm]); if (rng() < .3) box(i * 5.2, 0, cz + j * 5.2, 2.6, 2 + rng() * 7, 2.6, 0x3a2e48); } }
  else { const cz = -120, cols = [0xff4fd8, 0x3fe8ff, 0xd23aa8, 0xff8a2a, 0x3fe8ff, 0xff4fd8];   /* the CUBE ARENA: one huge cube hanging in a violet sky, its edges lit, small cubes round it */
    box(0, 14, cz, 44, 44, 44, 0x3a1e3e, .4); for (let i = 0; i < 40; i++) { const a = rng() * Math.PI * 2, r = 40 + rng() * 120, sz = 2 + rng() * 7; box(Math.sin(a) * r, 4 + rng() * 70, cz + Math.cos(a) * r * .7, sz, sz, sz, cols[i % 6], rng() * 3); } }
  { const used = k, T = [new THREE.Color(DP.b), new THREE.Color(DP.m), new THREE.Color(DP.l)], r3 = conRng(41); for (let i = 0; i < used; i++) { const u = r3(); B.setColorAt(i, u < .68 ? T[0] : u < .94 ? T[1] : T[2]); } }   /* (1827) ONE palette: mostly the dark base, some mid, a little light -- no multi-hue blocks */
  for (; k < H.N; k++) B.setMatrixAt(k, M.makeScale(0, 0, 0)); B.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true; H.dest = D.id; }
const _hfM = new THREE.Matrix4();
function conHoleRender(r, sc, cam) { const H = CONHOLE; if (!H.rt || !cam.isPerspectiveCamera) return; const f = r.info.render.frame; if (f === H.frame) return; H.frame = f;
  const FL = H.floorC; if (FL ? cam.position.y < FL.y + .05 : cam.position.z < H.gc.z + .02) return;   /* behind the gate (FLOOR: under the floor): no other world */
  const D = H.showD !== undefined ? H.showD : CON.arm && CON_DEST.find(d => d.id === CON.arm), idle = !D && H.idleOn; if (!D && !idle) return; if (D && H.dest !== D.id) conHoleSet(D);   /* (PORTAL IDLE) no destination: the mirror's starfield */
  const t0 = performance.now(), w = Math.max(64, Math.round(H.H * (cam.aspect || .5))); if (H.rt.width !== w) H.rt.setSize(w, H.H);
  { const dx = cam.position.x - H.gc.x, dz = cam.position.z - H.gc.z; H.mat.uniforms.uObl.value = 1 - Math.abs(dz) / Math.max(.001, Math.hypot(dx, dz)); }   /* how side-on she looks through it */
  const C = H.cam; C.projectionMatrix.copy(cam.projectionMatrix); C.projectionMatrixInverse.copy(cam.projectionMatrixInverse); C.matrixWorld.copy(cam.matrixWorld); const e = C.matrixWorld.elements; if (FL) { e[12] -= FL.x; e[13] -= FL.y; e[14] -= FL.z; _hfM.makeRotationX(Math.PI / 2); C.matrixWorld.premultiply(_hfM); e[13] += H.gc.y; } else { e[12] -= H.gc.x; e[14] -= H.gc.z; }   /* her camera, relative to the doorway (FLOOR: the floor iris, turned so DOWN is into the tunnel) */
  C.matrixWorldInverse.copy(C.matrixWorld).invert(); H.sky.position.set(e[12], e[13], e[14]); H.sky.updateMatrixWorld();
  const rt0 = r.getRenderTarget(), xr = r.xr.enabled, sa = r.shadowMap.autoUpdate, ac = r.autoClear; r.xr.enabled = false; r.shadowMap.autoUpdate = false; r.autoClear = true;
  try { r.setRenderTarget(H.rt); r.clear(); const hs = typeof placesHoleScene === 'function' && placesHoleScene(idle ? null : D, C); if (!hs && idle) return; r.render(hs || H.sc, C); }   /* (title worker's PORTAL VIEW REAL: their pano scene, else mine) */ finally { r.setRenderTarget(rt0); r.xr.enabled = xr; r.shadowMap.autoUpdate = sa; r.autoClear = ac; }
  const ms = performance.now() - t0; H.ms = H.ms ? H.ms * .9 + ms * .1 : ms; H.n++; }
function conHoleMat(U0) { const U = Object.assign({}, U0, { uTex: { value: null }, uObl: { value: 0 }, uBend: { value: CONHOLE.vox ? 1 : 0 } }); const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true, side: THREE.FrontSide,   /* (1822) writes depth + its mesh at its REAL centre; the holograms are ordered against it by real distance each frame (conHoloOrder). It was renderOrder 5 with no depth: always drawn after the hologram, over it, from any angle */
    vertexShader: `uniform vec3 uC; varying vec3 vW; varying vec4 vS, vK; void main() { vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vS = gl_Position; vK = projectionMatrix * viewMatrix * vec4(uC, 1.); }`,
    fragmentShader: `uniform float uT, uO, uR, uPh, uObl, uBend; uniform vec3 uCol, uC; uniform vec4 uDis, uHit; uniform sampler2D uTex; varying vec3 vW; varying vec4 vS, vK;
      void main() { if (vW.y < uPh + .01) discard;   /* (title worker, Colin's warp pick 1) the dissolve no longer cuts the gate disc: through a cut the room behind the wall showed */
        vec2 d = (vW.xy - uC.xy) / uR; float r = length(d), R0 = max(.001, min(1., uO * 1.08)), rr = r / R0; if (rr > 1.) discard; float a = atan(d.y, d.x);
        vec2 su = vS.xy / vS.w * .5 + .5, ku = vK.xy / vK.w * .5 + .5;
        float e = smoothstep(.62 - uBend * .25 * uObl, 1., rr), bk = .16 + uBend * uObl * .38; su = ku + (su - ku) * (1. - e * e * bk + sin(a * 7. + uT * 1.5) * e * e * .012);   /* (VOXEL) it bends harder side-on */   /* the LENS: space bends in toward the boundary */
        float ht = uT - uHit.w, hd = distance(vW.xy, uHit.xy), hr = exp(-pow((hd - ht * 7.) * 2.2, 2.)) * exp(-ht * 1.4) * step(0., ht); su += (su - ku) * hr * .03;
        vec3 c = texture2D(uTex, su).rgb;
        c *= 1. - .4 * smoothstep(.72, .9, rr);   /* the cut's inner edge: it reads as depth */
        float fl = .5 + .5 * sin(a * 13. + uT * 2.6 - rr * 34.), f2 = .5 + .5 * sin(a * 5. - uT * 1.3), band = smoothstep(.9, .975, rr) * (1. - smoothstep(.985, 1., rr) * .6);
        c = mix(c, uCol * (1.1 + 1.5 * fl), band * (.55 + .45 * f2));   /* the LIVING RIM: a thin flowing edge, no glow disc */
        gl_FragColor = vec4(c, smoothstep(1., .985, rr) * smoothstep(0., .08, uO));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); CONHOLE.mat = m; return m; }
function conHoloMat(acc) { return new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT, uRev: { value: 0 }, uH: { value: 3.2 }, uA: { value: 1 }, uTwo: { value: 0 }, uLoud: { value: 0 }, uDet: { value: CONHD.on ? 1 : 0 }, uAcc: { value: new THREE.Color(acc == null ? 0x000000 : acc) } }, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
  vertexShader: `attribute float aB; varying vec3 vC, vN, vV; varying float vY; uniform float uT;
    void main() { vec3 p = position; p.y += aB * abs(sin(uT * 2.2)) * .9; vC = color; vY = p.y; vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uT, uRev, uH, uA, uTwo, uDet, uLoud; uniform vec3 uAcc; varying vec3 vC, vN, vV; varying float vY;
    void main() { float front = uRev * (uH + .4);
      if (uTwo > .5) { float fb = uRev * (uH * .5 + .25), ft = uH - fb; if (vY > fb && vY < ft) discard; front = vY <= fb ? fb : uH + 1. - (vY - ft) * 0. ; front = vY <= fb ? fb : vY + (vY - ft < .25 ? .25 - (vY - ft) : 9.); }   /* (boot-up) built from BOTH ends: up from the deck + down from the ceiling beams, meeting in the middle */
      else if (vY > front) discard;
      float fr = pow(clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.), 2.), scan = .72 + .28 * step(.5, fract(vY * 9. - uT * 1.6)), flick = .93 + .07 * sin(uT * 37.);
      float edge = smoothstep(.25, 0., front - vY) * step(uRev, .999);
      vec3 c = vC * (.6 + .7 * fr * (1. - uDet * .5)) * scan * flick + uAcc * pow(fr, 3.) * .9 * uDet + vec3(.7, 1., 1.) * edge * 1.5;   /* (1827) the rim in the place's ACCENT */
      float al = (.62 + .38 * fr) * scan * uA + edge * .5;
      if (uDet > .5) { float sl = .7 + .3 * step(.45, fract(vY * 26. - uT * 2.2)), gb = step(.965, fract(sin(floor(vY * 7.) * 91.7 + floor(uT * 7.)) * 43758.5)), dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        c *= sl * (1. + gb * .8); al = al * sl; c += vec3(.2, .85, 1.) * step(.9, fract(vY * 26. - uT * 2.2)) * .55;   /* CYAN scan-lines */ if (uA > .99 && dn > .55 + .45 * fr + edge) c *= .55; else if (uA < .99 && dn > al + .25) discard; }   /* (HOLO DETAIL) fine scan-lines, a glitch band, a DITHER */
      if (uLoud > .5) { float lum = dot(vC, vec3(.3, .5, .2)), sw = exp(-((fract(vY / max(.5, uH) * .5 - uT * .22) - .5) * 9.) * ((fract(vY / max(.5, uH) * .5 - uT * .22) - .5) * 9.)), ln = step(.84, fract(vY * 11. - uT * 1.6));
        c = vec3(.012, .035, .06) + vec3(.1, .4, .55) * lum * .35 + vec3(.5, 1., 1.) * (1.5 * pow(fr, 3.) + .35 * ln + .9 * sw) * (.92 + .08 * sin(uT * 31.)) + vec3(.7, 1., 1.) * edge * 1.6; al = .8 + .2 * fr; }   /* (HOLO LOUD) dark body, cyan-white edges + scan + sweep */
      gl_FragColor = vec4(c, al); }` }); }
function conHoloBox(L, w, h, d, x, y, z, col, bob = 0) { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); g.translate(x, y + h / 2, z);
  const n = g.attributes.position.count, C = new Float32Array(n * 3); _cC.setHex(col).convertSRGBToLinear(); for (let i = 0; i < n; i++) C.set([_cC.r, _cC.g, _cC.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(bob), 1)); L.push(g); }
function conHoloGeo(L, g0, col, bob = 0) { const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); if (g.attributes.uv) g.deleteAttribute('uv'); const n = g.attributes.position.count, C = new Float32Array(n * 3); _cC.setHex(col).convertSRGBToLinear();
  for (let i = 0; i < n; i++) C.set([_cC.r, _cC.g, _cC.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(bob), 1)); L.push(g); }
const _chM = new THREE.Matrix4(), _chQ = new THREE.Quaternion(), _chE = new THREE.Euler();
function conHoloRot(L, w, h, d, x, y, z, rx, ry, rz, col) { const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(_chM.compose(_cV.set(x, y, z), _chQ.setFromEuler(_chE.set(rx, ry, rz)), _cS.set(1, 1, 1))); conHoloGeo(L, g, col); }
// ---- (Colin on 1811: "the holograms in the centre ... aside from the labels they don't really look like the places they represent") HOLO DETAIL: ON (default) --
// each hologram a recognisable MINIATURE of its place, in the city palette family (the holo shader adds fine scan-lines, a glitch band, a dither):
//   HAZARD CITY: the street grid -- a main avenue (dashed line, tiny cars) + cross streets, ~20 lots of block buildings (tiers, lit window rows on the street
//     faces, yellow / black HAZARD bands, roof units, antennas), the tower crane; BALL ARENA: the long bowl (a rounded rectangle, the wall curving up in tiers,
//     blue half / orange half), its pitch markings + boost pads, GOALS built of yellow / black hazard cubes, the ball, stands + pylons;
//   CUBE ARENA: the cube planet with PLATFORMS standing off every face (ramps, blocks), small cubes orbiting.
const CONHD = { on: (() => { try { return localStorage.getItem('santa.holoDetail') !== 'OFF'; } catch (e) { return true; } })() };
// (hub palette REF: pink leading, cyan second, small orange) every DETAIL hologram's colours remapped into the family: purple / red / magenta -> pink,
// green / blue / cyan -> cyan, orange / yellow kept as the small accent, greys -> warm metal / pale pink, darks -> plum. Nothing green or stray.
function conHoloPal(g, DP) { if (DP) return conHoloPalD(g, DP); const C = g.attributes.color, c = new THREE.Color(), hsl = {}, T = { pk: new THREE.Color(0xff4fd8), pk2: new THREE.Color(0xc0389c), cy: new THREE.Color(0x3fe8ff), or: new THREE.Color(0xff8a2a), mt: new THREE.Color(0xa8949e), wp: new THREE.Color(0xffd8f2), pl: new THREE.Color(0x5a2a5a) };
  for (let i = 0; i < C.count; i++) { c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); c.getHSL(hsl); const h = hsl.h, sat = hsl.s, l = hsl.l; let t;
    if (sat < .18) t = l > .75 ? T.wp : l > .3 ? T.mt : T.pl; else if (h >= .03 && h < .15) t = T.or; else if (h >= .15 && h < .7) t = l < .12 ? T.pl : T.cy; else t = l < .1 ? T.pl : l < .3 ? T.pk2 : T.pk;
    C.setXYZ(i, t.r, t.g, t.b); } C.needsUpdate = true; return g; }
// (1827) a hologram in its PLACE's palette: bright saturated details (windows, rims, lines) -> its ACCENT, the hazard tones -> its small HAZARD tone, the rest
// by lightness -> mostly its MID (a hologram has to glow: the dark base would vanish), some LIGHT. The shader's rim takes the accent, the scan-lines are cyan.
function conHoloPalD(g, DP) { const C = g.attributes.color, c = new THREE.Color(), hsl = {}, A = new THREE.Color(DP.a), Z = new THREE.Color(DP.hz), Mi = new THREE.Color(DP.m), Li = new THREE.Color(DP.l), Ba = new THREE.Color(DP.b);
  for (let i = 0; i < C.count; i++) { c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); c.getHSL(hsl); const h = hsl.h, sat = hsl.s, l = hsl.l; let t;
    if (sat > .5 && l > .35 && h >= .03 && h < .16) t = Z; else if (sat > .45 && l > .3) t = A; else if (l > .5) t = Li; else if (l > .08) t = Mi; else t = Ba;
    C.setXYZ(i, t.r, t.g, t.b); } C.needsUpdate = true; return g; }
// the CHARACTER / GARAGE pad's icon: a mannequin on a turntable + a wrench (the customise / locker room)
function conHoloGarage() { const L = [], PK = 0xff4fd8, CY = 0x3fe8ff, W = 0xffd8f2, M = 0x8a7a86;
  conHoloBox(L, 4.4, .08, 4.4, 0, 0, 0, 0x5a2a5a); conHoloBox(L, 3.2, .12, .12, 0, .08, 1.6, CY); conHoloBox(L, 3.2, .12, .12, 0, .08, -1.6, CY);
  for (const sx of [-1, 1]) { conHoloBox(L, .42, 1.7, .42, sx * .32, .2, 0, M); conHoloBox(L, .3, 1.5, .3, sx * 1.05, 2.05, 0, M); }   /* legs, arms */
  conHoloBox(L, 1.4, 1.7, .7, 0, 1.9, 0, PK); conHoloBox(L, .62, .7, .62, 0, 3.65, 0, W); conHoloBox(L, .8, .12, .5, 0, 3.0, .15, CY);   /* torso, head, a visor */
  conHoloRot(L, .22, 2.2, .22, 2.0, 2.6, .6, 0, 0, -.6, W); conHoloBox(L, .7, .35, .3, 2.65, 3.55, .6, W);   /* the WRENCH */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
function conHoloCity2() { const L = [], rng = conRng(7), OR = 0xff8a1a, YE = 0xffc83a, BK = 0x2a2230, W = [0x9a8a92, 0x8a7a86, 0xa8949e, 0xb09aa6, 0x7a6a76, 0x5a5060], ST = 0x3a2a3a;   /* luminous: the city's warm stone + purple, lit */
  conHoloBox(L, 6.4, .05, 6.4, 0, 0, 0, 0x2a2228); conHoloBox(L, .7, .02, 6.4, 0, .05, 0, ST);   /* the lot + the AVENUE */
  for (let i = 0; i < 13; i++) conHoloBox(L, .05, .02, .22, 0, .07, -3 + i * .5, YE);   /* its dashed line */
  for (const z of [-1.88, -.62, .62, 1.88]) conHoloBox(L, 6.4, .02, .26, 0, .05, z, ST);   /* cross streets */
  for (const [x, z, c] of [[-.17, -2.3, OR], [.17, -.9, 0x3fe8ff], [-.17, 1.2, YE], [.17, 2.5, OR]]) { conHoloBox(L, .16, .1, .3, x, .07, z, c); conHoloBox(L, .12, .06, .16, x, .17, z, 0xffffff); }   /* tiny cars */
  const xs = [-2.45, -1.2, 1.2, 2.45], zs = [-2.55, -1.25, 0, 1.25, 2.55];
  for (const x of xs) for (const z of zs) { if (x === -1.2 && z === -1.25) continue;   /* the crane's lot */
    const w = .82 + rng() * .18, d = .82 + rng() * .18, h = .35 + Math.pow(rng(), 1.4) * 2.3 * (1 - Math.abs(z) * .08), col = W[Math.floor(rng() * W.length)], sx = x > 0 ? -1 : 1;
    const h1 = rng() < .45 ? h * .62 : h; conHoloBox(L, w, h1, d, x, .05, z, col); if (h1 < h) conHoloBox(L, w * .68, h - h1, d * .68, x, .05 + h1, z, col);   /* a SETBACK tier */
    for (let y = .22; y < h1 - .1; y += .26) conHoloBox(L, .02, .05, d * .78, x + sx * (w / 2 + .01), .05 + y, z, rng() < .75 ? 0xff4fd8 : 0x3fe8ff);   /* lit WINDOW rows on the avenue face */
    if (rng() < .35) { const yb = .05 + h1 * (.3 + rng() * .4); for (let k = 0; k < 6; k++) conHoloBox(L, .03, .12, d / 6 * .98, x + sx * (w / 2 + .02), yb, z - d / 2 + (k + .5) * d / 6, k % 2 ? BK : YE);   /* a HAZARD band */
      conHoloBox(L, w * 1.02, .12, .03, x, yb, z + d / 2 + .02, OR); }
    conHoloBox(L, .22, .12, .22, x + (rng() - .5) * .4, .05 + h, z + (rng() - .5) * .4, 0x8a8aa0); if (rng() < .3) conHoloBox(L, .03, .5, .03, x, .05 + h, z, 0xffffff); }   /* roof unit, antenna */
  const mx = -1.2, mz = -1.25, H = 3.9; for (let k = 0; k < 9; k++) { const y = .05 + k * H / 9; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) conHoloBox(L, .05, H / 9, .05, mx + sx * .13, y, mz + sz * .13, YE); conHoloBox(L, .3, .04, .3, mx, y, mz, OR); }   /* the CRANE */
  conHoloBox(L, .4, .3, .4, mx, .05 + H, mz, OR); conHoloBox(L, 3.4, .14, .16, mx + 1.3, .05 + H + .3, mz, YE); conHoloBox(L, 1.1, .14, .16, mx - .85, .05 + H + .3, mz, YE); conHoloBox(L, .45, .4, .3, mx - 1.2, .05 + H + .05, mz, BK);
  conHoloBox(L, .03, 1.5, .03, mx + 2.6, .05 + H - 1.2, mz, 0xffffff); conHoloBox(L, .2, .15, .2, mx + 2.6, .05 + H - 1.35, mz, OR, 1);
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
function conHoloArena2() { const L = [], X = 2.7, Z = 1.45, rc = .7, BL = 0x3fe8ff, OR = 0xff4fd8, CY = 0xffd8f2, YE = 0xff8a2a, BK = 0x2a2230;   /* (palette REF) the halves PINK / CYAN, the hazard goals the small orange */
  conHoloBox(L, 2 * X + .2, .05, 2 * Z + .2, 0, 0, 0, 0x1d3a6a); conHoloBox(L, .04, .02, 2 * Z, 0, .05, 0, 0xffffff);   /* the pitch + halfway line */
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; conHoloBox(L, .08, .02, .08, Math.cos(a) * .55, .05, Math.sin(a) * .55, 0xffffff); }   /* centre circle */
  const per = []; { const sx = X - rc, sz = Z - rc, N = 56; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), q = Math.max(Math.abs(c) / (sx + rc), Math.abs(sn) / (sz + rc));
      let px = c / q, pz = sn / q; const ex = Math.max(0, Math.abs(px) - sx), ez = Math.max(0, Math.abs(pz) - sz); if (ex > 0 && ez > 0) { const k = rc / Math.hypot(ex, ez); px = Math.sign(px) * (sx + ex * k); pz = Math.sign(pz) * (sz + ez * k); } per.push([px, pz]); } }   /* the ROUNDED rectangle */
  per.forEach(([px, pz], i) => { const [qx, qz] = per[(i + 1) % per.length], len = Math.hypot(qx - px, qz - pz) * 1.12, ry = -Math.atan2(qz - pz, qx - px), mx = (px + qx) / 2, mz = (pz + qz) / 2, r = Math.hypot(mx, mz), ux = mx / r, uz = mz / r, col = mx < 0 ? BL : OR;
    for (let t = 0; t < 4; t++) { const o = t * t * .07, y = .1 + t * .22; conHoloRot(L, len, .2, .06, mx + ux * o, y, mz + uz * o, 0, ry, 0, t === 3 ? (mx < 0 ? 0x3fe8ff : 0xff4fd8) : (t % 2 ? 0x6a6a6a : 0x5a5a5a)); }   /* (1827) neutral tiers (-> the arena's own tones), only the top RIM lit */   /* the wall CURVES up in tiers: blue half / orange half */
    conHoloRot(L, len, .5, .25, mx + ux * 1.0, .5, mz + uz * 1.0, 0, ry, 0, i % 2 ? 0x8a8a8a : 0x4a4a4a); });   /* stands round it */
  for (const sd of [-1, 1]) { const gx = sd * (X + .12), c = .14;   /* the GOALS: hazard cubes (posts, crossbar) */
    for (let k = 0; k < 6; k++) for (const pz of [-.56, .56]) conHoloBox(L, c, c * .96, c, gx, .05 + k * c, pz, k % 2 ? BK : YE);
    for (let k = 0; k <= 8; k++) conHoloBox(L, c, c * .96, c, gx, .05 + 6 * c, -.56 + k * .14, k % 2 ? BK : YE); conHoloBox(L, .03, .8, 1.1, gx + sd * .3, .05, 0, 0x8a8aa0); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) conHoloBox(L, .08, 2.2, .08, sx * (X + 1.3), 0, sz * (Z + 1.2), 0xffb84a);   /* pylons */
  { const g = new THREE.IcosahedronGeometry(.32, 1); g.translate(.3, .55, .1); conHoloGeo(L, g, 0xffd27a, 1); }   /* the BALL */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
function conHoloCube2() { const L = [conHoloCube()], S = 2.4, h = S / 2, cy = 1.7, cols = [0xff3fd2, 0x3fe8ff, 0xb06cff, 0xffc83a, 0x46ff9a, 0x6a8aff], rng = conRng(13);
  [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(([dx, dy, dz], f) => { const col = cols[f], ax = dx ? 'x' : dy ? 'y' : 'z';
    for (let k = 0; k < 2; k++) { const u = (k ? .45 : -.5) + (rng() - .5) * .2, v = (rng() - .5) * .8, off = h + .32 + k * .12, P = { x: dx * off, y: cy + dy * off, z: dz * off };   /* PLATFORMS standing off every face */
      if (ax === 'x') { P.z += u; P.y += v; } else if (ax === 'y') { P.x += u; P.z += v; } else { P.x += u; P.y += v; }
      const sz = ax === 'x' ? [.06, .5, .8] : ax === 'y' ? [.8, .06, .5] : [.8, .5, .06]; conHoloBox(L, sz[0], sz[1], sz[2], P.x, P.y - sz[1] / 2, P.z, col);
      const b = .14; conHoloBox(L, b, b, b, P.x + dx * .1 + (ax !== 'x' ? .2 : 0), P.y + dy * .1 - b / 2 + (ax !== 'y' ? .12 : 0), P.z + dz * .1, 0xffffff);   /* a block on it */
      const st = ax === 'x' ? [.32, .04, .12] : ax === 'y' ? [.12, .32, .04] : [.04, .12, .32]; conHoloBox(L, st[0], st[1], st[2], P.x - dx * .16, P.y - dy * .16 - st[1] / 2, P.z - dz * .16, col); } });   /* its strut back to the face */
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = 2.2 + (i % 3) * .25, c = .12 + (i % 2) * .06; conHoloBox(L, c, c, c, Math.cos(a) * r, cy + Math.sin(a * 2) * .5 - c / 2, Math.sin(a) * r, cols[i % 6]); }   /* small cubes in ORBIT */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
// HAZARD CITY: hazard-tape blocks (orange / purple bands) on a purple lot + the tower CRANE (mast, jib, counter-jib, hook)
function conHoloCity() { const L = [], rng = conRng(5), OR = 0xff8a1a, PU = 0x8a3cff, YE = 0xffc83a;
  conHoloBox(L, 6.2, .05, 6.2, 0, 0, 0, 0x5a2a9a);
  for (const [x, z, w, h] of [[-1.9, -1.6, 1.1, 1.6], [-.5, -1.9, .9, 1.0], [1.0, -1.7, 1.2, 2.1], [2.2, -.3, .8, .9], [-2.1, .2, .9, 1.2], [-.8, .6, 1.0, .7], [.9, .9, 1.1, 1.4], [2.0, 1.8, .9, 1.0], [-1.6, 1.9, 1.0, 1.8]]) {
    const nb = Math.max(3, Math.round(h / .22)), bh = h / nb; for (let b = 0; b < nb; b++) conHoloBox(L, w, bh * .96, w, x, .05 + b * bh, z, b % 2 ? PU : OR);   /* the TAPE: bands */
    conHoloBox(L, w * 1.04, .05, w * 1.04, x, .05 + h, z, OR); }
  const mx = .3, mz = -.1, H = 4.1; for (let k = 0; k < 9; k++) { const y = .05 + k * H / 9; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) conHoloBox(L, .05, H / 9, .05, mx + sx * .13, y, mz + sz * .13, YE); conHoloBox(L, .3, .04, .3, mx, y, mz, OR); }   /* the lattice MAST */
  conHoloBox(L, .4, .3, .4, mx, .05 + H, mz, OR); conHoloBox(L, 3.6, .14, .16, mx + 1.4, .05 + H + .3, mz, YE); conHoloBox(L, 1.2, .14, .16, mx - .9, .05 + H + .3, mz, YE);   /* cab, JIB, counter-jib */
  conHoloBox(L, .45, .4, .3, mx - 1.3, .05 + H + .05, mz, PU); conHoloBox(L, .03, 1.6, .03, mx + 2.7, .05 + H - 1.3, mz, 0xffffff); conHoloBox(L, .2, .15, .2, mx + 2.7, .05 + H - 1.45, mz, OR, 1);   /* the weight, the line, the HOOK (it bobs) */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
// BALL ARENA: the stadium BOWL (a ring of raked stands round an oval pitch, light pylons) + the BIG BALL bouncing in it
function conHoloArena() { const L = [], CY = 0x3fe8ff, PK = 0xff3fd2, A = 0xffb84a, X = 2.5, Z = 1.6;
  conHoloBox(L, 2 * X, .05, 2 * Z, 0, 0, 0, 0x2a7aff); conHoloBox(L, .05, .06, 2 * Z, 0, .05, 0, CY);
  const N = 28; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), rx = X + .55, rz = Z + .55;
    conHoloRot(L, 2 * Math.PI * Math.max(rx, rz) / N * 1.05, .9, .12, ca * rx, .55, sa * rz, -.75 * 0, -a + Math.PI / 2, 0, i % 2 ? 0x46b8ff : 0x8a7aff);   /* the raked STANDS */
    const g = new THREE.BoxGeometry(2 * Math.PI * Math.max(rx, rz) / N * 1.05, .1, .9); g.applyMatrix4(_chM.compose(_cV.set(ca * (rx + .35), 1.0, sa * (rz + .35)), _chQ.setFromEuler(_chE.set(0, -a + Math.PI / 2, 0)), _cS.set(1, 1, 1))); conHoloGeo(L, g, i % 4 ? CY : PK); }
  for (const sd of [-1, 1]) { conHoloBox(L, .4, .5, .8, sd * (X - .2), .05, 0, sd < 0 ? CY : PK); for (const sz of [-1, 1]) conHoloBox(L, .08, 2.2, .08, sd * (X + .9), 0, sz * (Z + .9), A); }   /* goals + pylons */
  { const g = new THREE.IcosahedronGeometry(.8, 1); g.translate(.2, .85, 0); conHoloGeo(L, g, 0xffd27a, 1); }   /* the BIG BALL: it bounces */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
// CUBE ARENA: the giant CUBE planet (its face grid, a playground block + a tower on each face, glowing rims) -- the hologram SPINS on two axes
function conHoloCube() { const L = [], S = 2.4, h = S / 2, cy = 1.7, cols = [0xff3fd2, 0x3fe8ff, 0xb06cff, 0xffc83a, 0x46ff9a, 0x6a8aff];
  conHoloBox(L, S, S, S, 0, cy - h, 0, 0x3a2a6a);
  const face = (k, put) => { for (let i = -2; i <= 2; i++) { put(i * S / 5, 0, S * 1.002, .03, S * 1.01); put(0, i * S / 5, S * 1.01, S * 1.002, .03); } };
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  dirs.forEach(([dx, dy, dz], f) => { const col = cols[f], nx = Math.abs(dx), ny = Math.abs(dy);
    for (let i = -2; i <= 2; i++) { const o = i * S / 5;   /* the face GRID */
      if (nx) { conHoloBox(L, .04, S, .03, dx * (h + .01), cy - h, o, col); conHoloBox(L, .04, .03, S, dx * (h + .01), cy + o, 0, col); }
      else if (ny) { conHoloBox(L, S, .04, .03, 0, cy + dy * (h + .01), o, col); conHoloBox(L, .03, .04, S, o, cy + dy * (h + .01), 0, col); }
      else { conHoloBox(L, S, .03, .04, 0, cy + o, dz * (h + .01), col); conHoloBox(L, .03, S, .04, o, cy - h, dz * (h + .01), col); } }
    const t = .5, c0 = [dx * (h + t / 2), cy + dy * (h + t / 2), dz * (h + t / 2)];   /* a TOWER + a block on each face */
    const g = new THREE.BoxGeometry(nx ? t * 1.6 : .35, ny ? t * 1.6 : .35, (!nx && !ny) ? t * 1.6 : .35); g.translate(c0[0] + (ny || (!nx && !ny) ? .5 : 0) * 0, c0[1], c0[2]); g.translate(dx * t * .3, dy * t * .3, dz * t * .3); conHoloGeo(L, g, col);
    const g2 = new THREE.BoxGeometry(.5, .5, .5); g2.translate(dx * (h + .2) + (nx ? 0 : -.6), cy + dy * (h + .2) + (ny ? 0 : -.5), dz * (h + .2) + ((!nx && !ny) ? 0 : .5)); conHoloGeo(L, g2, 0xffffff); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { conHoloBox(L, .06, S, .06, sx * h, cy - h, sz * h, 0xffffff); conHoloBox(L, S, .06, .06, 0, cy - h + (sx > 0 ? S : 0), sz * h, 0xffffff); conHoloBox(L, .06, .06, S, sx * h, cy - h + (sz > 0 ? S : 0), 0, 0xffffff); }   /* the glowing RIMS */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
// the pad's LABEL: the destination name in the hub's small HUD type (800, spaced, pale cyan), a billboard over its icon
function conLabel(text, col) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const g = cv.getContext('2d'); g.font = '800 50px system-ui, sans-serif';
  try { g.letterSpacing = '6px'; } catch (e) {} g.textAlign = 'center'; g.textBaseline = 'middle'; _cC.setHex(col);
  g.fillStyle = '#0d0f1c'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#' + _cC.getHexString(); g.fillRect(0, 0, 512, 10); g.fillRect(0, 102, 512, 10);   /* (strip-back) an OPAQUE plate: solid, readable, nothing seen through it */
  g.fillStyle = '#f2fbff'; g.fillText(text, 256, 58); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, .64), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })); return m; }
// ================================================================ (Colin, Dec 13: MERGE THE TITLE SET INTO THE HUB, step 1) HUB TITLE SET: ON (default) / OFF.
// The title's own set -- the ASSEMBLY CHAMBER (08e chbBuild, the title/select lane's kit: platform + deck, ceiling ring + emitter, beam, cables, holograms,
// env, dress, decals, back wall) -- built ONCE into the hub at its centre on a round LIFT, facing the gate (her title camera stands between the set and the gate,
// so later she walks off it toward the portal). The chamber frees its set whenever the title is not up (08e: a 1.5 s sweep of CHB.g), so the hub builds it in
// one go and then OWNS the root: CHB.g is handed back empty (the title, if it ever comes back on this page, builds its own) -- nothing in 08e is edited.
// The destination hologram moves off the centre to a HOLO STAND beside the pads. The real title screen is untouched (its own scene).
const CONGFD = { on: (() => { try { return localStorage.getItem('santa.garageFold') === 'ON'; } catch (e) { return false; } })() };   /* GARAGE FOLD: OFF (default) / ON */
const CONTS = { on: (() => { try { return localStorage.getItem('santa.hubTitleSet') !== 'OFF'; } catch (e) { return true; } })(), root: null, ms: 0, liftY: .62, ry: Math.PI, err: null, box: null, stand: null };
// (Colin on 1879: "the STAGE is a bit small: make the main deck bigger (~1.4x the main platform area), keep the title camera framing right") STAGE SIZE: BIG
// (default) / TITLE (reloads). The hub's chamber is built with its DECK + PLATFORM layers remapped radially outside the shaft (r > .8: r' = .8 + (r - .8) * k,
// k 1.25: the 2.82 m platform -> 3.33 m, 1.39x its area; the shaft + the iris hole untouched), the props that stood at its edge (env / dress / decals near
// it) moved out by the same growth. The title's chamber is never touched (08e calls conPlatGrow only while CHB.platK is set: the hub build). Her deck collider,
// the steps, the chamber colliders' clear zone + the STAGE entry follow conPlatR.
CONTS.platK = (() => { try { return localStorage.getItem('santa.stageSize') === 'TITLE' ? 1 : 1.25; } catch (e) { return 1.25; } })();
const conPlatR = r => r <= .8 ? r : .8 + (r - .8) * CONTS.platK;
// (Colin on 1915: "when you jack in the first time the ceiling feels low, and the overall stage could be bigger") SET SCALE: BIG (default) / OLD (reloads).
// The whole chamber root scaled S (1.3: the deck 1.3x across, everything round it out by the same) and, in the hub build, everything ABOVE her head
// (chamber-local y > the deck + 2.3 m) stretched a further KY up (1.15: the ceiling / overhead rig ~1.5x higher). conPlatW = a deck radius in WORLD metres.
const CONBIG = { on: (() => { try { return localStorage.getItem('santa.setScale') !== 'OLD'; } catch (e) { return true; } })(), KY: 1.15, LIFT: 1.3 };   /* (Colin on 1924: the halo rig sat 2.1 m over her) everything above 1.95 m local lifted; (on 1929: 2.6 was too high, not the select stage's look) 1.3 m local: 3.8 m clear over the deck */ CONBIG.S = CONBIG.on ? 1.3 : 1;
const conPlatW = r => conPlatR(r) * CONBIG.S;
/* (Colin via the orchestrator, on 2016: "while the platform is down the RIM BLOCKS of the floor around it z-fight") the chamber's floor plates round the stage
   (chb.hard, y .074 world, r 4.6 .. 6.3 m from the stage centre) are separate pieces with their TOPS at the same height, overlapping (0 mm apart): coplanar
   faces. Measured on the pieces before the merge (every layer; the rising deck / platform too: its core's own pieces met at y .377 under the deck lip, seen through the slot over the rise ring): a piece whose top meets an earlier piece's top (within .3 mm)
   over an overlapping footprint is LIFTED by the first step of 1.2 mm (local; 1.6 mm world) that clears every overlapping level -- a real offset, each top its own height */
const CONZF = { on: (() => { try { return localStorage.getItem('santa.stageZfix') !== 'OFF'; } catch (e) { return true; } })(), tops: [], moved: 0 };   /* perf STAGE Z-FIX: ON / OFF (reloads) */
function conZfixPieces(nm, acc) { if (!CONZF.on) return; const A = acc.h; if (!A || !A.length) return; const p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
  for (const g of A) { if (!g || !g.isBufferGeometry || !g.attributes.position) continue; const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, lv = new Map();
    for (let i = 0; i + 2 < n; i += 3) { p.fromBufferAttribute(P, I ? I.getX(i) : i); q.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1); r.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2);
      if (Math.abs(p.y - q.y) > 1e-5 || Math.abs(p.y - r.y) > 1e-5) continue; const ny = (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x); if (ny > -1e-7) continue;   /* flat + facing UP (y of (q-p) x (r-p) < 0 in xz order = up) */
      const k = Math.round(p.y / .0002); let L = lv.get(k); if (!L) lv.set(k, L = { y: p.y, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }); for (const v of [p, q, r]) { L.x0 = Math.min(L.x0, v.x); L.x1 = Math.max(L.x1, v.x); L.z0 = Math.min(L.z0, v.z); L.z1 = Math.max(L.z1, v.z); } }
    if (!lv.size) continue; const hit = d => { for (const L of lv.values()) for (const t of CONZF.tops) if (Math.abs(t.y - (L.y + d)) < .0006 && Math.min(t.x1, L.x1) - Math.max(t.x0, L.x0) > .005 && Math.min(t.z1, L.z1) - Math.max(t.z0, L.z0) > .005) return true; return false; };
    let d = 0; for (let j = 0; j <= 8; j++) { d = .0012 * j; if (!hit(d)) break; }   /* the first lift that clears every overlapping level */ if (d) { g.translate(0, d, 0); CONZF.moved++; } for (const L of lv.values()) CONZF.tops.push({ y: L.y + d, x0: L.x0, x1: L.x1, z0: L.z0, z1: L.z1 }); } }
function conPlatGrow(nm, acc) { try { conZfixPieces(nm, acc); } catch (e) { console.warn('zfix', e); } conPlatGrow2(nm, acc); conSetTall(nm, acc); if (CONRISE.on && (nm === 'deck' || nm === 'platform') && acc.h && acc.h.length) { for (const g of acc.h) CONRISE.geos.push([nm, g]); delete acc.h; } }   /* (STAGE RISE) its pieces: not merged */
function conSetTall(nm, acc) { if (!CONBIG.on || CONBIG.KY === 1 || nm === 'holo' || nm === 'card' || nm === 'deck' || nm === 'platform') return; const y0 = CHB.DECK + 1.95, k = CONBIG.KY, lift = CONBIG.LIFT;   /* (SET SCALE) above her head: up (+LIFT, then stretched) */
  for (const key in acc) { const A = acc[key]; if (!Array.isArray(A)) continue; for (const g of A) { if (!g || !g.isBufferGeometry || !g.attributes.position) continue; const P = g.attributes.position; let ch = 0;
      for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > y0) { P.setY(i, y0 + lift + (y - y0) * k); ch = 1; } } if (ch) { P.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null; } } } }
function conPlatGrow2(nm, acc) { const k = CHB.platK || 1; if (k === 1) return; const grow = (2.82 - .8) * (k - 1), V = new THREE.Vector3(), Bx = new THREE.Box3();
  for (const key in acc) { const A = acc[key]; if (!Array.isArray(A)) continue; for (const g of A) { if (!g || !g.isBufferGeometry || !g.attributes.position) continue; const P = g.attributes.position;
      if (nm === 'deck' || nm === 'platform') { for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); if (r > .8) { const f = (.8 + (r - .8) * k) / r; P.setXYZ(i, x * f, P.getY(i), z * f); } } P.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null; }
      else if (nm === 'env' || nm === 'dress' || nm === 'decals') { Bx.setFromBufferAttribute(P); Bx.getCenter(V); const r = Math.hypot(V.x, V.z); if (r > 1.9 && r < 4.2 && V.y < 3) g.translate(V.x / r * grow, 0, V.z / r * grow); } } } }
// (Colin on 1924: "a piece of the stage is missing" vs the title) STAGE ARMS: ON (default) / OFF (reloads). The title's four ROBOTIC ARMS (05r) hang off the
// chamber's ring there (armChamberBuild, only for the TITLE's chamber); the hub's chamber got none. Made here on the hub chamber's own ring anchors (lifted
// with SET SCALE's ceiling lift first), idling (05r's tick). No hoses: 05r's one cable mesh is a city piece the Construct hides.
const CONARM = { on: (() => { try { return localStorage.getItem('santa.stageArms') !== 'OFF'; } catch (e) { return true; } })(), arms: [] };
/* (Colin on 1929: the hanging tubes ended in mid-air) the chamber's CHAIN fringe (08e chbChains: simulated, built outside the layer hook, so not lifted):
   its anchors + every sim point mapped with SET SCALE's lift, so they hang from the lifted ring again */
function conTsChainsLift() { if (!CONBIG.on || typeof CHC === 'undefined' || !CHC.list || !CHC.list.length) return; const y0 = CHB.DECK + 1.95, f = v => { if (v && v.y > y0) v.y = y0 + CONBIG.LIFT + (v.y - y0) * CONBIG.KY; };
  for (const C of CHC.list) { const dA = C.A ? (C.A.y > y0 ? CONBIG.LIFT + (C.A.y - y0) * (CONBIG.KY - 1) : 0) : 0; f(C.A); f(C.B); for (const q of (C.p || []).concat(C.o || [])) q.y += dA; }   /* the chain moves with its top: same length, same sag */
  if (typeof chbChainsDraw === 'function' && CHC.mesh) chbChainsDraw(); }
// (Colin on 1929: "she looks like she's floating" over the deck's centre hole) DECK GRID: ON (default) / OFF (reloads). A glowing HEX laser grid across the
// hole: thin cyan lines, a slow shimmer + a sweep, a RIPPLE ring from her feet while she stands on it; it rides the stage rise. One draw (additive), only
// near the stage. CONDG.open (0..1) retracts it from the centre out, for later.
const CONDG = { on: (() => { try { return localStorage.getItem('santa.deckGrid') !== 'OFF'; } catch (e) { return true; } })(), m: null, r: 1.12, U: { uT: { value: 0 }, uF: { value: new THREE.Vector3(0, 0, 0) }, uR: { value: 1.12 }, uOpen: { value: 0 }, uA: { value: 1 } } };
function conDeckGridBuild(MV) { if (!CONDG.on) return; const c = CON.sc, R = CONDG.r = .86 * CONBIG.S, g = new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2); CONDG.U.uR.value = R;
  const m = new THREE.ShaderMaterial({ uniforms: CONDG.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uR, uOpen, uA; uniform vec3 uF; varying vec2 vP;
      void main() { float rr = length(vP); if (rr < uOpen * uR) discard; vec2 h = vP / .2, k = vec2(1., 1.7320508), a = mod(h, k) - k * .5, b = mod(h - k * .5, k) - k * .5, q = dot(a, a) < dot(b, b) ? a : b;
        float hx = max(abs(q.x) * .8660254 + abs(q.y) * .5, abs(q.y)), ln = smoothstep(.06, 0., .5 - hx);   /* the hex edges */
        float sh = .65 + .35 * sin(uT * 2.6 + vP.x * 5. + vP.y * 3.7), swx = fract(vP.x * .35 + vP.y * .2 - uT * .3) - .5, sw = exp(-swx * swx * 60.);
        float d = length(vP - uF.xy), rip = uF.z * sin(d * 22. - uT * 9.) * .5 + uF.z * .5; rip *= exp(-d * 2.4) * smoothstep(0., .08, d);
        float edge = smoothstep(uR, uR - .08, rr), rim = smoothstep(uR - .12, uR - .02, rr) * edge;
        vec3 col = vec3(.25, .95, 1.1) * (ln * (.55 * sh + .9 * sw + 1.4 * rip) + .05 + rim * .8) + vec3(.6, 1., 1.) * ln * rip * .6;
        gl_FragColor = vec4(col * edge * (.18 + .82 * uA), 1.); }` });   /* pressure-lit (uA: her weight on the platform), a faint grid when off */
  const M = CONDG.m = new THREE.Mesh(g, m); M.position.set(c.x, CONTS.liftY + .014, c.z); M.renderOrder = 5; M.frustumCulled = true; g.computeBoundingSphere(); MV.add(M); }
/* (title worker's sigilKit, 08g) the loading-screen SIGIL under her on the hub stage too, on the deck under the grid; gated on their SIGIL FLOOR switch.
   Charge: a calm .35, up with the stage rise, a surge on the rise's boot */
const CONSG = { K: null, surge: 0 };
function conStageSigilTick(dt) { if (typeof sigilKit !== 'function' || typeof SIGF === 'undefined' || !CONTS.mov) return; const S = CONSG;
  if (!SIGF.on || CON.st !== 'hall') { if (S.K) S.K.mesh.visible = false; return; }
  if (!S.K) { S.K = sigilKit({ r: .78, facing: 'floor', k: 2.4, lw: .5 }); S.K.mesh.material.opacity = 0; CONTS.mov.add(S.K.mesh); }   /* (Colin on 1938) smaller (the whole circle inside the platform top), half-weight lines */
  const M = S.K.mesh, c = CON.sc, Rz = CONRISE, P = player, on = Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < conPlatW(1.72) && Math.abs(P.pos.y - (CONTS.liftY + (Rz.dy || 0))) < .4;   /* PRESSURE-LIT: only while she stands on the platform */
  S.f = Math.max(0, Math.min(1, (S.f || 0) + (on || CONSW.ph ? dt : -dt) / .4)); CONDG.U.uA.value = S.f; M.material.opacity = S.f; M.visible = S.f > .005; M.position.set(c.x, CONTS.liftY + .009 + (Rz.dy || 0), c.z);
  if (Rz.boot > 0) S.surge = 1; S.surge = Math.max(0, S.surge - dt * .8); const core = Rz.P && Rz.P[0] ? Math.max(0, Math.min(1, Rz.P[0].v)) : 0; S.K.set(.35 + .4 * core + .25 * S.surge + .45 * CONSW.k + .4 * CONSW.fl); }
function conDeckGridTick(dt) { try { conStageSigilTick(dt); } catch (e) {} const G = CONDG; if (!G.m) return; G.U.uT.value += dt; G.m.position.y = CONTS.liftY + .014 + (CONRISE.dy || 0); const P = player, c = CON.sc, dx = P.pos.x - c.x, dz = P.pos.z - c.z, on = Math.hypot(dx, dz) < G.r + .2 && Math.abs(P.pos.y - G.m.position.y) < .4;
  G.U.uF.value.x = dx; G.U.uF.value.y = dz; G.U.uF.value.z += ((on ? 1 : 0) - G.U.uF.value.z) * Math.min(1, dt * 6); }
function conTsArms(R) { if (!CONARM.on || typeof RARM === 'undefined' || !RARM.on || typeof CHAMBER === 'undefined' || !CHAMBER.anchors) return; const AN = CHAMBER.anchors; if (!AN.ring || AN.ring.length < 4) return;
  let inR = false; for (let a = AN.ring[0]; a; a = a.parent) if (a === R) inR = true; if (!inR) return; R.updateMatrixWorld(true);
  if (CONBIG.on) { const y0 = CHB.DECK + 1.95, V = new THREE.Vector3(); for (const m of AN.ring) { m.getWorldPosition(V); R.worldToLocal(V); if (V.y > y0) { V.y = y0 + CONBIG.LIFT + (V.y - y0) * CONBIG.KY; R.localToWorld(V); m.parent.worldToLocal(V); m.position.copy(V); } } R.updateMatrixWorld(true); }   /* the mounts ride the lifted ring */
  const kinds = ['claw', 'grip3', 'drill', 'laser']; for (let i = 0; i < 4; i++) { const A = RARM.make(kinds[i], { parent: AN.ring[i], home: new THREE.Vector3(0, -1.75, i < 2 ? 1.05 : .85), cables: [] }); A.hubArm = 1; CONARM.arms.push(A); } }
function conTsBuild(G, La, mat) { if (!CONTS.on || typeof chbBuild !== 'function' || typeof CHB === 'undefined') return; const t0 = performance.now(), c = CON.sc;
  if (CHB.gen || CHB.g) { const o = CHB.g; CHB.gen = null; CHB.g = null; CHB.ready = false; CHB.layers = {}; CONTS.rebuilt = 1;   /* a title-side build started first (a slice at a time) without the hub's hook: start the hub's own, the old one freed (geometry; the materials are shared) */
    if (o) { if (o.parent) o.parent.remove(o); o.traverse(q => { if (q.geometry && !q.isSkinnedMesh) q.geometry.dispose(); }); } }
  const b0 = CHB.budget; CHB.budget = 1e9; CHB.platK = CONTS.platK; CHB.hubBuild = true; let R = null; try { R = chbBuild(); } finally { CHB.budget = b0; CHB.platK = 1; CHB.hubBuild = false; }   /* (STAGE SIZE) the hub's chamber built with the bigger platform; the title's never */ if (!R) throw new Error('chamber did not finish');
  CHB.g = null; CHB.ready = false;   /* the hub owns this root now: 08e's sweep (no title on this page) finds nothing to free */
  if (CHB.layers.card) CHB.layers.card.g.visible = false;   /* the 3-D name card: a title-only thing */
  if (CHB.layers.holo && CHB.layers.holo.m.holo) { const C = CHB.layers.holo.m.holo.material.uniforms.uCard.value, L = innerWidth < innerHeight ? CHB.cardsP : CHB.cardsL; for (let i = 0; i < C.length; i++) { const v = L[i] || [0, 0, 0, 1]; C[i].set(v[0], v[1], v[2], v[3]); } }
  CONTS.layers = CHB.layers; CHB.layers = {};
  const MV = CONTS.mov = new THREE.Group(); G.add(MV); R.scale.setScalar(CONBIG.S); R.position.set(c.x, CONTS.liftY - CHB.DECK * CONBIG.S, c.z); R.rotation.set(0, CONTS.ry, 0);   /* (SET SCALE) */ R.visible = true; MV.add(R);   /* MV: everything that rides the LIFT */ CONTS.root = R; R.updateMatrixWorld(true);
  try { conTsChainsLift(); } catch (e) { console.warn('stage chains', e); }
  try { conTsArms(R); } catch (e) { console.warn('stage arms', e); CONTS.armErr = String(e && e.message || e); }
  CONTS.box = new THREE.Box3().setFromObject(R); CONTS.sph = CONTS.box.getBoundingSphere(new THREE.Sphere());
  R.traverse(o => { if ((o.isMesh || o.isPoints) && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) { try { if (o.isInstancedMesh) o.computeBoundingSphere(); else o.geometry.computeBoundingSphere(); const bs = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; if (bs) { bs.radius += .6; o.frustumCulled = true; } } catch (e) {} } });   /* PER-MESH culling (the chamber ships them unculled; its bounding sphere spans the hall): off screen = not drawn; +.6 m for the cables' sway */
  { const Lf = { frame: [], walkF: [], walkL: [], walkR: [], cab: [], crate: [], steps: [] }, nb0 = CON.boxes.length; conTsDress(MV, Lf); CONTS.cols = CON.boxes.slice(nb0).map(b => ({ b, y0: b.y0, y1: b.y1 }));   /* the dressing rides the lift: a mesh per moving PART (the hall material: no new programs), its colliders follow */
    CONTS.parts = {}; for (const k in Lf) if (Lf[k].length) { const m = new THREE.Mesh(conMerge(Lf[k]), mat); m.frustumCulled = true; MV.add(m); CONTS.parts[k] = m; } CONTS.dressM = CONTS.parts.frame; }
  CONTS.hatch = new THREE.Mesh(new THREE.RingGeometry(2.999, 3.0, 8, 1), new THREE.MeshStandardMaterial({ color: 0x2c2832, metalness: .55, roughness: .45, side: THREE.DoubleSide })); CONTS.hatch.rotation.x = -Math.PI / 2; CONTS.hatch.position.set(c.x, .36, c.z); CONTS.hatch.visible = false; G.add(CONTS.hatch);
  try { conStageRiseBuild(R); } catch (e) { console.warn('stage rise', e); CONRISE.err = String(e && e.message || e); }
  try { conDeckGridBuild(MV); } catch (e) { console.warn('deck grid', e); }
  CONTS.rootY = R.position.y; try { conTsChamberCols(R); } catch (e) { console.warn('chamber colliders', e); }
  try { conBackdropBuild(R); } catch (e) { console.warn('stage backdrop', e); CONBD.err = String(e && e.message || e); }
  try { conSetSides(R); } catch (e) { console.warn('set sides', e); CONSS.err = String(e && e.message || e); }
  conTsLift(La); conTsLamps(G);   /* (1843) no holo stand: the hologram is back at the centre, the set sinks out of its way */
  CONTS.ms = Math.round(performance.now() - t0); }
// ---- THE DRESSING (Colin: "messy comic-book cyberpunk ... it reads from every angle"): the chamber's back wall is one-sided (from behind you saw straight
// in, its sign mirrored) and its sides a flat black slab. Behind it (the pads' side) a SCAFFOLD FACADE: poles, rails, plank walkways, cross braces, corrugated
// sheets in some bays (gaps in the rest: never a solid wall), hanging CABLES, string LIGHTS, CRATES at its two ends (the walkway past the middle pad stays
// clear); a scaffold TOWER down each side. In the hub's own material (the hall merge: the hub palette where it meets the set); the comic POSTERS (one
// painted atlas, one draw) in the title's pink / cyan / hazard yellow. Colliders on the facade, the towers + the crates.
const CONTSD = { metal: 0x3a3440, metal2: 0x55505e, haz: 0xf0b020, pink: 0xff2bd6, cyan: 0x19e6ff, ply: 0x7a6650, sheet: 0x6a6476, crate: 0x5a4a3c };
function conTsPosterTex() { const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), R = conRng(77);
  const P = '#ff2bd6', C = '#19e6ff', Y = '#f0b020', D = '#160f1c', Wt = '#ecebf2';
  const tile = (i, f) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 256; g.save(); g.translate(x, y); g.beginPath(); g.rect(4, 4, 248, 248); g.clip(); f(); g.restore(); };
  const drips = (col, n, y0) => { g.fillStyle = col; for (let k = 0; k < n; k++) { const x = 20 + R() * 216, w = 4 + R() * 8, h = 20 + R() * 70; g.fillRect(x, y0, w, h); g.beginPath(); g.arc(x + w / 2, y0 + h, w / 2 + 1, 0, Math.PI * 2); g.fill(); } };
  const dots = (col, a) => { g.fillStyle = col; g.globalAlpha = a; for (let y = 8; y < 256; y += 12) for (let x = 8 + (y % 24 ? 6 : 0); x < 256; x += 12) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const word = (t, col, sz, y, rot, ol) => { g.save(); g.translate(128, y); g.rotate(rot); g.font = `900 italic ${sz}px Impact, Arial Black, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = ol || D; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
  const bg = (a, b) => { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
  tile(0, () => { bg('#2a0f30', '#0c0712'); dots(P, .35); word('CYAN', C, 76, 110, -.12); word('IDE', P, 86, 190, -.12); drips(P, 5, 196); });
  tile(1, () => { bg(Y, '#c88a10'); g.fillStyle = D; for (let k = -6; k < 12; k++) { g.beginPath(); g.moveTo(k * 40, 256); g.lineTo(k * 40 + 20, 256); g.lineTo(k * 40 + 276, 0); g.lineTo(k * 40 + 256, 0); g.fill(); } g.fillStyle = Y; g.fillRect(28, 84, 200, 88); word('JACK IN', D, 54, 150, 0, Y); });
  tile(2, () => { bg('#0b1c26', '#05080d'); dots(C, .3); g.fillStyle = P; if (typeof chbBunny === 'function') chbBunny(g, 128, 128, 170); word('BADDIES', Wt, 40, 236, -.05); });
  tile(3, () => { bg('#200a1e', '#0a0610'); g.fillStyle = Wt; g.beginPath(); g.arc(128, 104, 62, 0, 7); g.fill(); g.fillStyle = D; for (const x of [104, 152]) { g.beginPath(); g.arc(x, 104, 17, 0, 7); g.fill(); } g.fillRect(96, 150, 64, 34); g.fillStyle = Wt; for (let x = 100; x < 160; x += 14) g.fillRect(x, 150, 8, 30); word('NO REFUNDS', P, 30, 232, 0); drips(C, 4, 20); });
  tile(4, () => { bg('#ff2bd6', '#7a1068'); dots(D, .25); word('POWER', Wt, 64, 104, -.18); word('JACKED', Y, 64, 178, -.18); });
  tile(5, () => { bg('#0d1a1f', '#020405'); g.strokeStyle = C; g.lineWidth = 6; for (let r = 30; r < 130; r += 22) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } word('SIM 03', P, 52, 142, 0); });
  tile(6, () => { bg('#1a1424', '#0b0810'); g.font = '900 34px Arial Black, sans-serif'; g.fillStyle = C; g.fillText('シアナイド', 22, 70); g.fillStyle = P; g.fillText('サイバー', 40, 120); g.fillStyle = Y; g.fillRect(20, 140, 216, 14); word('DANGER', Y, 50, 220, .06); });
  tile(7, () => { bg('#120c18', '#05030a'); for (let k = 0; k < 9; k++) { g.strokeStyle = [P, C, Y][k % 3]; g.lineWidth = 5 + R() * 7; g.beginPath(); g.moveTo(R() * 256, R() * 256); g.bezierCurveTo(R() * 256, R() * 256, R() * 256, R() * 256, R() * 256, R() * 256); g.stroke(); } word('TAG', Wt, 80, 160, -.2, P); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function conTsDress(G, Lf) { CONTS._t0 = CON.boxes.length; const tag = p => { for (let i = CONTS._t0; i < CON.boxes.length; i++) CON.boxes[i].part = p; CONTS._t0 = CON.boxes.length; }, c = CON.sc, D = CONTSD, z0 = c.z + 11.9, X = 13.2, F = { x: c.x, z: z0, ry: 0 }, rng = conRng(91), PL = [];
  const poster = (x, y, z, ry, w, h, i) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, u0 = (i % 4) * .25, v0 = 1 - (Math.floor(i / 4) + 1) * .5; for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + .004 + uv.getX(k) * .242, v0 + .008 + uv.getY(k) * .484); g.rotateY(ry); g.translate(x, y, z); const nn = g.attributes.position.count; g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(nn).fill(y - h / 2), 1)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(nn).fill(y + h / 2), 1)); PL.push(g); };
  // the FACADE (the pads' side): poles, rails, walkways, braces, sheets, posters, lights, cables
  const lv = [0, 2.8, 5.6, 8.4, 11.2];
  for (let x = -X; x <= X + .01; x += 2.64) conBlk(Lf.frame, F, .14, 11.3, .14, x, 5.65, 0, D.metal, { ch: .02, solid: 1 });
  for (const y of lv.slice(1)) { conBlk(Lf.frame, F, 2 * X + .3, .1, .1, 0, y, .05, D.metal2, { ch: .015 }); conBlk(Lf.walkF, F, 2 * X + .3, .07, .7, 0, y - .1, .42, D.ply, { ch: .01, solid: 1 }); tag('walk'); conBlk(Lf.walkF, F, 2 * X + .3, .14, .03, 0, y - .2, .78, D.haz, { ch: .005 }); }   /* rail + plank walkway + its hazard kick-board */
  for (let b = 0; b < 10; b++) for (let l = 0; l < 4; l++) { const x = -X + 1.32 + b * 2.64, y = lv[l] + 1.4, r = rng();
    if (r < .38) { conBlk(Lf.frame, F, 2.46, 2.6, .05, x, y, -.16, r < .19 ? D.sheet : D.metal2, { ch: .01, solid: 1 }); for (let k = -2; k <= 2; k++) conBlk(Lf.frame, F, .03, 2.5, .07, x + k * .5, y, -.12, D.metal, { ch: .005 }); if (rng() < .7) poster(x + (rng() - .5) * .6, y + (rng() - .5) * .3, z0 - .1, 0, 1.6 + rng() * .5, 1.6 + rng() * .5, Math.floor(rng() * 8)); }   /* a corrugated SHEET + a poster */
    else if (r < .62) conBlk(Lf.frame, F, 3.7, .08, .08, x, y, .02, D.metal2, { ch: .01, rz: (b + l) % 2 ? .82 : -.82 });   /* a cross BRACE */ }
  for (let x = -X; x < X; x += .9) conGlow(Lf.frame, F, .14, .14, .14, x + .45, 11.05, .3, (Math.round(x / .9) % 2) ? D.pink : D.cyan, 1.4);   /* string LIGHTS along the top */
  for (const x of [-9.2, -3.9, 3.9, 9.2]) { conGlow(Lf.frame, F, .5, .12, .12, x, 5.45, .78, D.cyan, 1.6); conGlow(Lf.frame, F, .5, .12, .12, x, 8.25, .78, D.pink, 1.6); }   /* work lamps on the walkways */
  for (let sp = 0; sp < 6; sp++) { const xa = -X + 2.64 + sp * 4.4, xb = xa + 3.4, ya = 10.6 - (sp % 2) * 2.8, sag = 1.2 + rng(), N = 7; let px = xa, py = ya;   /* hanging CABLES (a catenary of short pieces) */
    for (let i = 1; i <= N; i++) { const u = i / N, x = xa + (xb - xa) * u, y = ya - sag * 4 * u * (1 - u), dx = x - px, dy = y - py, L = Math.hypot(dx, dy); conBlk(Lf.cab, F, L + .04, .07, .07, (x + px) / 2, (y + py) / 2, .9, sp % 3 ? 0x1c1a22 : D.pink, { ch: .01, rz: Math.atan2(dy, dx) }); px = x; py = y; } }
  tag('frame');   /* (1862) per piece: poles + sheets solid, the open bays walk-through (was one box over the whole facade) */
  // (STEP 2) she stands on the deck (its top at CONTS.liftY) + walks off on the GATE side: a solid deck + two steps down (they ride the lift)
  { const Rd = conPlatW(1.72), q = Rd * .74, w = Rd * .5; for (const [hx, hz] of [[q, q], [Rd - .05, w], [w, Rd - .05]]) CON.boxes.push({ x: c.x, z: c.z, c: 1, s: 0, hx, hz, y0: 0, y1: CONTS.liftY }); } tag('deck');   /* (STAGE SIZE) the deck top out to its upper tier's edge: a square + a plus (round enough) */
  for (const [dz, h] of [[-conPlatW(1.62), .42], [-conPlatW(2.08), .21]]) { conBlk(Lf.steps, { x: c.x, z: c.z + dz, ry: 0 }, 1.9, h, .46, 0, h / 2, 0, CONTSD.metal2, { ch: .03, solid: 1 }); conBlk(Lf.steps, { x: c.x, z: c.z + dz, ry: 0 }, 1.92, .03, .1, 0, h + .005, -.18, CONTSD.haz, { ch: .005 }); }
  tag('steps');
  // CRATES at the facade's two ends (the walk past the middle pad stays open), hazard-taped, a few glowing
  for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const sz = .9 + rng() * .5, x = sd * (12.0 + rng() * 1.3), z = 1.1 + rng() * 1.2,   /* (1858) out past the CHARACTER pad */ st = rng() < .5 ? 1 : 0, Fc = { x: c.x, z: z0, ry: (rng() - .5) * .4 };
    conBlk(Lf.crate, Fc, sz, sz, sz, x, sz / 2, z, D.crate, { ch: .05, solid: 1 }); conBlk(Lf.crate, Fc, sz * 1.01, .1, sz * 1.01, x, sz * .7, z, D.haz, { ch: .01 }); if (st) conBlk(Lf.crate, Fc, sz * .8, sz * .8, sz * .8, x + (rng() - .5) * .2, sz + sz * .4, z, D.crate, { ch: .04 });
    if (k % 3 === 0) conGlow(Lf.crate, Fc, sz * .6, .06, .03, x, sz * .45, z + sz / 2 + .02, sd < 0 ? D.pink : D.cyan, 1.5); }
  tag('crate');
  // the side TOWERS: scaffold down both sides of the set (its black slab), sheets + posters facing out, lamps
  for (const sd of [-1, 1]) { const xs = c.x + sd * (X + .6), Fs = { x: xs, z: c.z, ry: sd * Math.PI / 2 };   /* local +z faces out */
    for (let z = -7.8; z <= 11.3; z += 2.7) conBlk(Lf.frame, Fs, .14, 9.6, .14, z * -sd, 4.8, 0, D.metal, { ch: .02, solid: 1 });
    for (const y of [2.8, 5.6, 8.4]) { conBlk(Lf.frame, Fs, 19.4, .1, .1, 1.75 * -sd, y, .05, D.metal2, { ch: .015 }); conBlk((sd < 0 ? Lf.walkL : Lf.walkR), Fs, 19.4, .07, .6, 1.75 * -sd, y - .1, .38, D.ply, { ch: .01, solid: 1 }); tag('walk'); }
    for (let b = 0; b < 7; b++) for (let l = 0; l < 3; l++) { const zz = (-6.45 + b * 2.7) * -sd, y = 1.4 + l * 2.8, r = rng();
      if (r < .45) { conBlk(Lf.frame, Fs, 2.5, 2.6, .05, zz, y, -.16, r < .22 ? D.sheet : D.metal2, { ch: .01, solid: 1 }); if (rng() < .75) { const w = 1.5 + rng() * .5, wx = xs + sd * (-.1 + .02), wz = c.z + (-6.45 + b * 2.7); poster(wx + sd * .04, y, wz, sd * Math.PI / 2, w, w, Math.floor(rng() * 8)); } }
      else if (r < .7) conBlk(Lf.frame, Fs, 3.7, .08, .08, zz, y, .02, D.metal2, { ch: .01, rz: (b + l) % 2 ? .82 : -.82 }); }
    for (const z of [-4, 3, 9]) conGlow(Lf.frame, Fs, .5, .12, .12, z * -sd, 8.25, .7, sd < 0 ? D.pink : D.cyan, 1.6);
    tag('frame'); }
  const pg = mergeGeometries(PL); PL.forEach(q => q.dispose()); const pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: conTsPosterTex(), side: THREE.DoubleSide, toneMapped: false }));
  pm.material.color.setScalar(.85); pm.material.onBeforeCompile = sh => { sh.uniforms.uRoll = CONTS.uRoll; sh.vertexShader = 'attribute float aB; attribute float aT; uniform float uRoll;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y = max(transformed.y, aB + (aT - aB) * uRoll);'); }; pm.frustumCulled = true;   /* (SET FOLD) the posters ROLL UP */ G.add(pm); CONTS.posters = pm; }
// the round LIFT under the deck: a steel ring in the floor, a hazard band, 8 lamps, 4 piston heads (the lift that will later carry the set up + down)
function conTsLift(La) { const c = CON.sc, F = { x: c.x, z: c.z, ry: 0 }, N = 24, r = 3.4;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, Fi = { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r, ry: a };
    conBlk(La, Fi, 2 * Math.PI * r / N * 1.04, .32, .9, 0, .16, 0, CONTSD.metal2, { ch: .03 }); conBlk(La, Fi, 2 * Math.PI * r / N * 1.04, .05, .2, 0, .335, -.2, i % 2 ? CONTSD.haz : 0x1c1a22, { ch: .005 });
    if (i % 3 === 0) conGlow(La, Fi, .4, .06, .06, 0, .3, .47, i % 2 ? CONTSD.pink : CONTSD.cyan, 1.6); }
  for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * Math.PI * 2, Fk = { x: c.x + Math.sin(a) * 2.75, z: c.z + Math.cos(a) * 2.75, ry: a }; conBlk(La, Fk, .55, .5, .55, 0, .25, 0, CONTSD.metal, { ch: .05 }); conGlow(La, Fk, .4, .05, .4, 0, .52, 0, CONTSD.haz, 1.2); } }
// the HOLO STAND (the destination hologram moved off the centre): beside the pads, front left, on a stubby column with a lit ring
function conTsStand(La) { const c = CON.c, x = c.x - 9.5, z = c.z + 20.5, F = { x, z, ry: 0 }; CONTS.stand = new THREE.Vector3(x, 1.15, z);
  conBlk(La, F, 1.6, .9, 1.6, 0, .45, 0, CONTSD.metal2, { ch: .08, solid: 1 }); conBlk(La, F, 2.4, .12, 2.4, 0, .96, 0, CONTSD.metal, { ch: .03 }); for (const sd of [-1, 1]) { conGlow(La, F, 2.42, .05, .05, 0, 1.0, sd * 1.21, CONTSD.cyan, 1.5); conGlow(La, F, .05, .05, 2.42, sd * 1.21, 1.0, 0, CONTSD.pink, 1.5); } }
// ---- (1843, Colin: "when I step on a pad the centerpiece doesn't fold away, so I can't see the hologram") THE LIFT: her weight on any pad -> the set (the
// chamber + its dressing + posters) SINKS into the floor (CONTS.sink m, 1.2 s eased, a clunk + a rumble, hazard lamps spinning round the well), then the
// destination hologram rises at the centre at its old size. Off the pad: the hologram goes down FIRST, then the set rises back (lamps, a softer clunk).
CONTS.sink = 12.2; CONTS.dur = 1.2; CONTS.k = 0; CONTS.want = 0; CONTS.lock = false; CONTS.uRoll = { value: 0 };
// (Colin on 1849: "the set going away should feel mechanical and well made ... pieces fold and retract at different rates") SET FOLD: INTRICATE (default) /
// SIMPLE (1849's one-piece slide). INTRICATE, 2.8 s each way, every part on its own window (seconds) and its own sound:
//   SINK: posters ROLL UP + the beam / holo cards off -> cables REEL IN -> walkways FOLD flat -> the chamber retracts (shrinks + sinks into the well) while the
//   scaffold poles TELESCOPE down -> crates + steps drop -> the IRIS HATCH closes over the well -> a seal THUNK + a small shake.
//   RISE (its own order): the hatch opens -> the chamber rises + unfolds -> steps, crates -> poles extend -> walkways drop open -> cables pay out -> posters
//   unroll -> the beam + holo cards on. Colliders follow their parts (the deck only solid while the chamber is up).
CONTS.fold = (() => { try { return localStorage.getItem('santa.setFold') === 'SIMPLE' ? 'SIMPLE' : 'INTRICATE'; } catch (e) { return 'INTRICATE'; } })();
const CONFO = { TT: 2.8, SINK: { post: [0, .55], holo: [0, .4], cab: [.15, .9], walk: [.35, 1.05], chamber: [.8, 2.3], frame: [.9, 1.9], crate: [1.5, 2.1], steps: [1.6, 2.0], hatch: [2.3, 2.75] },
  RISE: { hatch: [0, .4], chamber: [.35, 1.8], steps: [.5, .9], crate: [.6, 1.1], frame: [1.0, 2.0], walk: [1.7, 2.3], cab: [1.9, 2.6], post: [2.2, 2.75], holo: [2.4, 2.8] }, p: {}, was: {} };
function conFoldSnd(k, dir) { try { const D = dir > 0;
    if (k === 'post') { conClicks(5, 60, .1, 2400); sfxSet('imp_metal', .25, 1.4, 1.6); }   /* latch + ratchet */
    else if (k === 'cab') conTone('sawtooth', D ? 380 : 260, D ? 900 : 520, .7, .05, 1800);   /* a servo whine (the reel) */
    else if (k === 'walk') { sfxSet('whoosh', .3, .45, .55); conClicks(3, 90, .12, 1500); }   /* hydraulic hiss + hinge clicks */
    else if (k === 'chamber') { conTone('sawtooth', D ? 120 : 70, D ? 60 : 140, 1.4, .1, 500); sfxSet('rumble', .4, .7, .8); }   /* the big servo + rumble */
    else if (k === 'frame') conClicks(8, 110, .12, 1900);   /* telescoping ratchets */
    else if (k === 'crate') sfxSet('imp_metal', .35, .6, .7);
    else if (k === 'hatch') { conTone('triangle', 220, D ? 120 : 260, .45, .07, 1200); sfxSet('whoosh', .2, .7, .8); } } catch (e) {} }
function conFoldApply(dt) { const T = CONTS, F = CONFO, dir = T.want ? 1 : -1, S = dir > 0 ? F.SINK : F.RISE, t = (dir > 0 ? T.k : 1 - T.k) * F.TT, e = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  for (const k in S) { const [a, b] = S[k], x = Math.max(0, Math.min(1, (t - a) / (b - a))), p = dir > 0 ? e(x) : 1 - e(x), was = F.was[k] ?? p;
    if (T.k > 0 && T.k < 1 && ((dir > 0 && was <= 0 && p > 0) || (dir < 0 && was >= 1 && p < 1))) conFoldSnd(k, dir); F.was[k] = p; F.p[k] = p; }
  const P = F.p, R = T.root, Pt = T.parts || {}, c = CON.sc, z0 = c.z + 11.9, xL = c.x - 13.8, xR = c.x + 13.8, sc = v => Math.max(.02, 1 - v);
  T.uRoll.value = P.post; for (const nm of ['beam', 'holo', 'decals']) if (T.layers && T.layers[nm]) T.layers[nm].g.visible = P.holo < .5;
  if (Pt.cab) { const q = sc(P.cab); Pt.cab.scale.y = q; Pt.cab.position.y = 11 * (1 - q); } conReel(sc(P.cab));
  if (Pt.walkF) { const q = sc(P.walk); Pt.walkF.scale.z = q; Pt.walkF.position.z = z0 * (1 - q); } if (Pt.walkL) { const q = sc(P.walk); Pt.walkL.scale.x = q; Pt.walkL.position.x = xL * (1 - q); } if (Pt.walkR) { const q = sc(P.walk); Pt.walkR.scale.x = q; Pt.walkR.position.x = xR * (1 - q); }
  if (Pt.frame) Pt.frame.scale.y = sc(P.frame); if (Pt.steps) Pt.steps.scale.y = sc(P.steps); if (Pt.crate) Pt.crate.position.y = -1.8 * P.crate;
  if (R) { R.position.y = T.rootY - T.sink * P.chamber; R.scale.setScalar(1 - .88 * P.chamber); }
  const H = T.hatch; if (H) { H.visible = P.hatch > .01; if (H.visible && Math.abs((H.userData.p ?? -1) - P.hatch) > .005) { H.userData.p = P.hatch; H.geometry.dispose(); H.geometry = new THREE.RingGeometry(Math.max(.001, 3.0 * (1 - P.hatch)), 3.02, 8, 1); } }   /* the IRIS closing over the well */
  for (const C of T.cols || []) { const b = C.b, pt = b.part; if (pt === 'frame') { const q = sc(P.frame); b.y0 = C.y0 * q; b.y1 = C.y1 * q; } else if (pt === 'walk') { b.y1 = P.walk > .1 ? -20 : C.y1; } else if (pt === 'deck' || pt === 'chamber') b.y1 = P.chamber > .05 ? -20 : C.y1; else if (pt === 'steps') b.y1 = C.y0 + (C.y1 - C.y0) * sc(P.steps); else { b.y0 = C.y0 - 1.8 * P.crate; b.y1 = C.y1 - 1.8 * P.crate; } }   /* each collider follows ITS part */
  T.mov.visible = T.k < 1; }
// (Colin: "parts of the set are archways you should walk THROUGH ... walls solid ... decks walkable") THE CHAMBER'S OWN COLLIDERS, from its visible geometry: every
// solid chamber mesh (not the cables / holograms / beam / decals / card / deck) is sampled over its triangles in world space; a 0.5 m floor cell holding
// geometry in her BODY band (0.25 .. 2.0 m over the floor) is solid -- an arch's lintel is above it (open), its posts are in it (solid), floors + decks are
// below it (walkable) -- the deck + the gate-side steps kept clear (her walk off the set); runs merged into boxes, tagged 'chamber' (off once the set folds).
function conTsChamberCols(R) { const c = CON.sc, CS = .5, B0 = .25, B1 = 2.0, cells = new Map(), skip = new Set(['cables', 'holo', 'beam', 'decals', 'card', 'deck']), L = CONTS.layers || {}, skipG = new Set(Object.keys(L).filter(k => skip.has(k)).map(k => L[k].g));
  const A = new THREE.Vector3(), Bv = new THREE.Vector3(), Cv = new THREE.Vector3(), P = new THREE.Vector3(); R.updateMatrixWorld(true);
  R.traverse(o => { if (!(o.isMesh) || !o.geometry || !o.geometry.attributes.position) return; for (let q = o; q && q !== R; q = q.parent) if (skipG.has(q)) return;
    const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count, M = o.matrixWorld, inst = o.isInstancedMesh ? o.count : 1, IM = new THREE.Matrix4(), W = new THREE.Matrix4();
    for (let k = 0; k < inst; k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, IM); W.multiplyMatrices(M, IM); } else W.copy(M);
      for (let t = 0; t + 2 < n; t += 3) { const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
        A.fromBufferAttribute(pos, i0).applyMatrix4(W); Bv.fromBufferAttribute(pos, i1).applyMatrix4(W); Cv.fromBufferAttribute(pos, i2).applyMatrix4(W);
        if (Math.max(A.y, Bv.y, Cv.y) < B0 || Math.min(A.y, Bv.y, Cv.y) > B1) continue; { const ux = Bv.x - A.x, uy = Bv.y - A.y, uz = Bv.z - A.z, vx = Cv.x - A.x, vy = Cv.y - A.y, vz = Cv.z - A.z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1; if (Math.abs(ny) / nl > .7) continue; }   /* flat faces (decks, tops) never make a wall */
        const e = Math.max(A.distanceTo(Bv), Bv.distanceTo(Cv), Cv.distanceTo(A)), m = Math.min(40, Math.max(1, Math.ceil(e / (CS * .5))));
        for (let a = 0; a <= m; a++) for (let b = 0; b <= m - a; b++) { const u = a / m, v = b / m; P.copy(A).multiplyScalar(1 - u - v).addScaledVector(Bv, u).addScaledVector(Cv, v); if (P.y < B0 || P.y > B1) continue;
          const lx = P.x - c.x, lz = P.z - c.z; if (Math.hypot(lx, lz) < conPlatW(1.45) || (Math.abs(lx) < 1.1 * CONBIG.S && lz < -conPlatW(1.2) && lz > -6.6 * CONBIG.S)) continue;   /* the deck + her walk off it (gate side) */
          const key = Math.floor(lx / CS) + ',' + Math.floor(lz / CS); cells.set(key, Math.max(cells.get(key) || 0, P.y)); } } } });
  // greedy: runs along x per z row -> boxes
  const rows = new Map(); for (const [k, y] of cells) { const [ix, iz] = k.split(',').map(Number); (rows.get(iz) || rows.set(iz, []).get(iz)).push([ix, y]); } let nb = 0;   /* a LEDGE (geometry only up to 1.2 m) is a box with its own top: she can stand on it; taller = a wall */
  for (const [iz, xs0] of rows) { xs0.sort((a, b) => a[0] - b[0]); const xs = xs0.map(q => q[0]), ys = xs0.map(q => q[1] < 1.2 ? 1 : 0); let s0 = xs[0], p = xs[0], ty = ys[0], my = xs0[0][1];
    const flush = (a, b, led, top) => { CON.boxes.push({ x: c.x + (a + b + 1) / 2 * CS, z: c.z + (iz + .5) * CS, c: 1, s: 0, hx: (b - a + 1) * CS / 2, hz: CS / 2, y0: 0, y1: led ? top : 2.6, part: 'chamber' }); const bx = CON.boxes[CON.boxes.length - 1]; (CONTS.cols || (CONTS.cols = [])).push({ b: bx, y0: bx.y0, y1: bx.y1 }); nb++; };
    for (let i = 1; i < xs.length; i++) { if (xs[i] === p + 1 && ys[i] === ty) { p = xs[i]; my = Math.max(my, xs0[i][1]); continue; } flush(s0, p, ty, my); s0 = p = xs[i]; ty = ys[i]; my = xs0[i][1]; } flush(s0, p, ty, my); }
  CONTS.chamberCols = { cells: cells.size, boxes: nb }; }
function conTsLamps(G) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .75, .1), toneMapped: false }), L = [];
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, g = new THREE.BoxGeometry(.5, .22, .22); g.translate(0, 0, 3.75); g.rotateY(a); L.push(g); }
  const M = new THREE.Mesh(mergeGeometries(L), m); L.forEach(q => q.dispose()); M.position.set(CON.sc.x, .42, CON.sc.z); M.visible = false; G.add(M); CONTS.lamps = M; }
function conTsLiftTick(dt) { const T = CONTS; if (!T.mov) return; const anyOn = T.anyOn = !!(CON.pads && CON.pads.some(p => p.on));
  const hv = CON.pads ? Math.max(...CON.pads.map(p => p.holo.material.uniforms.uRev.value)) : 0;
  T.want = (CON.st !== 'hall') ? 1 : !CONGFD.on ? 0 : (CON.padLock ? T.lock : anyOn) ? 1 : (hv > .04 ? 1 : 0);   /* (Colin on 1915: GARAGE STAYS) a pad no longer folds the set away unless GARAGE FOLD is ON */   /* up again only once the hologram is down (PAD LOCK: the lock holds it down) */
  const k0 = T.k, dur = T.fold === 'INTRICATE' ? CONFO.TT : T.dur; T.k = T.want ? Math.min(1, T.k + dt / dur) : Math.max(0, T.k - dt / dur);
  if (T.fold !== 'INTRICATE' && (k0 === 0 && T.k > 0 || k0 === 1 && T.k < 1)) { if (MECH.g.lift && SFX.mech.liftDown) { try { (k0 === 0 ? SFX.mech.liftDown : SFX.mech.liftUp)(dur, .6); } catch (e) {} } else { try { sfxSet('rumble', .45, .7, .8); sfxSet('imp_metal', .45, .5, .6); } catch (e) {} conTone('sawtooth', 70, 42, 1.2, .1, 300); } }   /* (2015) MECH LIFT: the big lift's motor + its clunk */   /* the lift sets off */
  if (k0 < 1 && T.k === 1 || k0 > 0 && T.k === 0) { try { if (!MECH.g.lift) sfxSet('slam', T.k ? .5 : .35, .55, .65); } catch (e) {} shake = Math.max(shake, .05); }   /* (2015) MECH LIFT: the clunk is in the lift file */   /* it hits its stop: CLUNK */
  if (T.fold === 'INTRICATE') { if (T.k !== T.kA || T.k > 0 && T.k < 1) conFoldApply(dt); T.kA = T.k; } else { const u = T.k, e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, dy = -T.sink * e; T.mov.position.y = dy; T.mov.visible = e < .995;
  for (const C of T.cols || []) { C.b.y0 = C.y0 + dy; C.b.y1 = C.y1 + dy; } }
  const L = T.lamps; if (L) { L.visible = T.k > 0 && T.k < 1; L.rotation.y += dt * 6; } }
// ---- (Colin, STEP 2: "when you press Jack In you literally walk off that stage and you're in the hub") HUB ENTRY: STAGE (default) / OLD. The hub opens
// with the camera at the TITLE pose (matched: 6.32 m in front of her, .97 m over the deck, fov 34, the 9 px lens shift) and her standing on the set's deck in
// her idle, facing it -- the title screen come alive; a beat, then the camera SWINGS round her (1.5 s, eased, an orbit round her side -- never through her)
// to the game's own follow camera behind her, facing the gate, and the control is hers: she walks off the deck, down two steps, toward the portal.
// Only from the title / a fresh open (not a hub return from a zone page / a sandbox). The camera is overridden at render and the game's own camera put
// back after every render (scene.onAfterRender, chained) -- the follow rig never sees the override.
const CONIN = { mode: (() => { try { return localStorage.getItem('santa.hubEntry2') === 'OLD' ? 'OLD' : 'STAGE'; } catch (e) { return 'STAGE'; } })(), ph: null, t: 0, hold: 1.0, swing: 1.5, sv: null };
CONIN.want = CONIN.mode === 'STAGE' && !/[?&](sb|zone)=/.test(document.referrer || '');
function conInStart() { try { sndQueue('jack-in', () => { SFX.mech.lever(.55); setTimeout(() => SFX.mech.liftUp(2.2, .5), 120); }); } catch (e) {} /* (2015) THE JACK-IN SOUND: lever + the lift rising (queued: a locked page plays it on the unlock tap, in place of the old banked boom) */ const P = player, c = CON.sc; CONIN.ph = 'hold'; CONIN.t = 0; P.pos.set(c.x, CONTS.liftY + .02, c.z); P.vel.set(0, 0, 0); P.yaw = Math.PI; camYaw = Math.PI;
  conInHook(); }
function conInHook() { if (conInStart.hooked) return; conInStart.hooked = true; const prev = scene.onAfterRender; scene.onAfterRender = function (...a) { conInRestore(); return prev ? prev.apply(this, a) : undefined; }; }
function conInTick(dt) { const I = CONIN, P = player; if (!I.ph) { if (I.want && CONTS.root && CON.st === 'hall' && !(typeof loadUp === 'function' && loadUp()) && !(typeof WARMUP !== 'undefined' && WARMUP.hold)) { I.want = false; conInStart(); } return; }
  I.t += dt; if (I.ph !== 'done') { const c = CON.sc; P.pos.set(c.x, CONTS.liftY + .02, c.z); P.vel.set(0, 0, 0); P.grounded = true; P.yaw = Math.PI; camYaw = Math.PI; }   /* hers again only after the swing */
  if (I.ph === 'hold' && I.t >= I.hold) { I.ph = 'swing'; I.t = 0; } else if (I.ph === 'swing' && I.t >= I.swing) { I.ph = 'done'; I.t = 0; } else if (I.ph === 'done') I.ph = null; }
const _cinA = new THREE.Vector3(), _cinL = new THREE.Vector3(), _cinB = new THREE.Vector3(), _cinF = new THREE.Vector3();
function conInCam() { const I = CONIN; if (!I.ph || I.ph === 'done') return; const c = CON.sc; let u = 0; if (I.ph === 'swing') { const x = Math.min(1, I.t / I.swing); u = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  conInPose(_cinP.set(c.x, CONTS.liftY, c.z), u); }
const _cinP = new THREE.Vector3();
/* the title pose round a point on the deck (base: her feet, the deck top), u 0 = the title pose .. 1 = the game's own camera (round her side, one way) */
function conInPose(base, u) { conInPose2(base, u); try { if (KL.hiK && KL.boxCrop && HIRES.roots && HIRES.roots.size) heroBoxCalc([...HIRES.roots]); } catch (e) {} }   /* the hi-res pass's crop box measured again from THIS camera (10 measured it from the game's: her top was cut) */
function conInPose2(base, u) { const I = CONIN, cam = camera; conInHook();
  if (!I.sv) I.sv = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 0, vo: null };
  I.sv.p.copy(cam.position); I.sv.q.copy(cam.quaternion); I.sv.fov = cam.fov; I.sv.vo = cam.view && cam.view.enabled ? cam.view.offsetY : null; I.sv.on = true;   /* the game's own camera, put back after the render */
  const piv = _cinB.set(base.x, base.y + 1.0, base.z), A = _cinA.set(base.x - .43, base.y + .97, base.z - 6.32), LA = _cinL.set(base.x + .21, base.y + (CONIN.lookY != null ? CONIN.lookY : 1.32), base.z + 3.66);   /* the title pose (the matched one) */
  if (u <= 0) { cam.position.copy(A); cam.lookAt(LA); cam.fov = 34; cam.updateProjectionMatrix(); cam.setViewOffset(innerWidth, innerHeight, 0, 9, innerWidth, innerHeight); cam.updateMatrixWorld(); return; }
  const B = I.sv.p, aA = Math.atan2(A.x - piv.x, A.z - piv.z), aB = Math.atan2(B.x - piv.x, B.z - piv.z), rA = Math.hypot(A.x - piv.x, A.z - piv.z), rB = Math.hypot(B.x - piv.x, B.z - piv.z);
  let da = aB - aA; while (da <= -Math.PI) da += Math.PI * 2; while (da > Math.PI) da -= Math.PI * 2; if (Math.abs(da) > Math.PI * .9) da = Math.abs(da);   /* round her side: one way, never through her */
  const a = aA + da * u, r = rA + (rB - rA) * u, y = A.y + (B.y - A.y) * u; cam.position.set(piv.x + Math.sin(a) * r, y, piv.z + Math.cos(a) * r);
  _cinF.set(0, 0, -10).applyQuaternion(I.sv.q).add(B); LA.lerp(_cinF, u); cam.lookAt(LA); cam.fov = 34 + (I.sv.fov - 34) * u; cam.updateProjectionMatrix();
  const vo = 9 + ((I.sv.vo ?? 0) - 9) * u; cam.setViewOffset(innerWidth, innerHeight, 0, vo, innerWidth, innerHeight); cam.updateMatrixWorld(); }
function conInRestore() { try { conSwGearShow(); } catch (e) {} const I = CONIN; if (!I.sv || !I.sv.on) return; I.sv.on = false; const cam = camera; cam.position.copy(I.sv.p); cam.quaternion.copy(I.sv.q); cam.fov = I.sv.fov; if (I.sv.vo == null) cam.clearViewOffset(); else cam.setViewOffset(innerWidth, innerHeight, 0, I.sv.vo, innerWidth, innerHeight); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
// (Colin via the orchestrator, after 2003: "walking back onto it is the in-world, live version of the select screen, so there's no going back to the title")
// PLATFORM SWAP: ON (default) / OFF (live). On the stage deck the SHARED interact prompt (05s ridePromptWant, the right-thumb ring) offers SWAP; held (the
// interact convention: right thumb down + still, G, pad X), she turns to face the front and the camera glides (CONSW.glide s, round her side) to the TITLE
// SELECT framing (conInPose: the jack-in pose, matched to 08's title camera), the platform's light comes up. The select screen's OWN UI shows live over the
// hub (its #select DOM, only the hero row + name card + skin bar: body.conswap): the hero arrows step CHARS (selIdx), the skin bar steps hvarList (texture
// skins + variant models). A pick loads on the game's hero path (loadChar -> heroWarm -> warmP -> useChar) while the platform BEAM flares; she materialises
// in it (the title's reveal clip plane TW.clip, scanned up from her feet). Walking off (the stick), BACK or pad B: the camera glides back, control is hers.
// Pad: LB / RB / d-pad left-right = hero, d-pad up / down = skin. CONSW.hook.onSwap: fn(id) after each swap; CONSW.parts: the slot for part-by-part
// customising (a later slice: forearm, hat ...). JAX.construct.swap.
const CONSW = { on: (() => { try { return localStorage.getItem('santa.platSwap') !== 'OFF'; } catch (e) { return true; } })(), ph: null, k: 0, glide: .9, hold: 0, holdT: .6, armT: 0, keyLock: false, near: false, was: false,
  base: new THREE.Vector3(), fl: 0, flT: 0, scan: -1, scanT: .6, tok: 0, busy: false, want: null, wantI: null, beam: null, U: { uT: { value: 0 }, uA: { value: 0 }, uH: { value: 3.2 } }, ui: null, gp: [], log: [],
  hook: { onSwap: [] }, parts: { slots: [], open: null }, armed: false, onT: 0, armT3: 3, hud: [], look: .45, log2: [], rimR: .42, crtDom: true, shared: true, tmode: false, dt: .016, stepWait: 350, freed: 0, unarm: true, feet: true, armOff: 1.5, armT: 1, offT: 0, gT: 0, exitT: .45, xt: null, zoneR: 1.0, turnT: .5, riseOK: false, holdRise: false, walkT: .45, dance: true, hid: [], liftY: 0, lift: null, rv: null,
  fx: (() => { try { return localStorage.getItem('santa.swapFx') === 'LIFT' ? 'LIFT' : 'TITLE'; } catch (e) { return 'TITLE'; } })() };   /* look: the swap framing's look height (the title's 1.32 pitched down: her feet + the rim card in frame) */
/* (Colin on 2028: "all of this was already solved on the selection screen, so just use literally exactly that") SHARED POSE: the select screen's own pipeline
   (08, 2035): heroTitleMode(true, her root) for the whole swap screen (animate plays her SELECT dance + layers, the title gun), heroTitleGround (her title
   SCALE + soles on the deck) + heroTitlePose (head lift, reveal + swarm, title gun arm, free arm, dance feet, gun clear, grip) once a frame at render,
   heroSwap for a hero change (the swarm out / in, or the reveal). The hub's own dance / foot lock / holster / reveal stand down while it is on. Perf SWAP SHARED POSE */
/* (on 2036, Colin's iPhone: the fixes did not hold) THE HUB LOG: one line per event that matters on a phone -- the music unlock (each play() attempt + its
   result), the swap's arming, the swap card's screen position -- into the black box (SYS.spikes) and localStorage santa.hubLog (the last 16) */
function conLog(txt) { const l = Math.round(performance.now() / 100) / 10 + 's ' + txt; try { if (typeof SYS !== 'undefined' && SYS.spikes) SYS.spikes.push([Math.round(performance.now()), 'HUB ' + txt]); } catch (e) {}
  try { const L = JSON.parse(localStorage.getItem('santa.hubLog') || '[]'); L.push((typeof BUILD !== 'undefined' ? BUILD + ' ' : '') + l); while (L.length > 16) L.shift(); localStorage.setItem('santa.hubLog', JSON.stringify(L)); } catch (e) {} CONSW.log2.push(l); if (CONSW.log2.length > 40) CONSW.log2.shift(); }
/* iOS unlocks a media element only inside touchend / click (never pointerdown): FTU (00) eats the gesture's down events and stops at its first up event, so
   the music is (re)tried from the touchend / click of the SAME tap too -- each attempt logged with its result */
function conMusicTry(ev) { try { if (typeof MUSIC === 'undefined' || !MUSIC.on || MUSIC.started || selecting) return; if (typeof musicStart === 'function') musicStart(); const el = MUSIC.el; if (!el) { conLog('music ' + ev + ': no element'); return; }
    const p = el.play(); if (p && p.then) p.then(() => { MUSIC.started = true; conLog('music ' + ev + ': PLAYING'); }, e => conLog('music ' + ev + ': ' + (e && e.name || 'refused'))); } catch (e) { conLog('music ' + ev + ': error ' + (e && e.message)); } }
for (const ev of ['touchend', 'click']) addEventListener(ev, () => { if (CON.on && !(typeof MUSIC !== 'undefined' && MUSIC.started)) conMusicTry(ev); }, { capture: true, passive: true });
/* (on 2036: crouched / shrunk heroes on the swap screen) her select dance BUILT on the fresh hero, as on the title (in bind pose, unscaled, before she is
   ever drawn): built later, while she is scaled + moving in play, its grounding came out lower (ROBOT's hips 30.8 vs the title's 45.6 cm in the clip) */
function conSwDancePrep(r) { if (!r || typeof ensureDanceAct !== 'function' || typeof heroDance !== 'function' || r.scene.parent) return r; const key = heroDance(r.def.id);
  if (r.act && r.act.groove && r.danceKey && r.danceKey.groove === key) return r; const s0 = r.scene.scale.x; r.scene.scale.setScalar(1); r.scene.position.set(0, 0, 0); r.scene.updateMatrixWorld(true);
  ensureDanceAct(r, 'groove', key); return new Promise(res => { const t0 = performance.now(); (function w() { if ((r.act.groove && r.danceKey && r.danceKey.groove === key) || performance.now() - t0 > 4000) { if (s0 !== 1) r.scene.scale.setScalar(s0); res(r); } else setTimeout(w, 50); })(); }); }
function conSwShared() { return CONSW.shared && typeof heroTitleMode === 'function' && typeof heroTitlePose === 'function'; }
function conSwTitleOn(on) { const S = CONSW; if (!!on === S.tmode) return; S.tmode = !!on; try { heroTitleMode(!!on, on && model ? model.parent : null, scene); } catch (e) { console.warn('title mode', e); }
  if (!on && model) { model.scale.setScalar(1); model.position.set(0, 0, 0); try { TW.clip.constant = 1e5; } catch (e) {} } }
function conSwMeasure() { if (!model) return null; model.updateMatrixWorld(true); const B = {}; model.traverse(o => { if (!o.isBone) return; for (const k of ['Head', 'LeftArm', 'RightArm', 'LeftFoot', 'RightFoot', 'Hips']) if (!B[k] && new RegExp('(^|[_:])' + k + '$').test(o.name)) B[k] = o.getWorldPosition(new THREE.Vector3()); });
  if (!B.Head || !B.LeftFoot) return null; const foot = Math.min(B.LeftFoot.y, B.RightFoot ? B.RightFoot.y : 1e9); return { hero: charId, scale: +model.scale.x.toFixed(3), head: +(B.Head.y - foot).toFixed(3), shoulders: B.LeftArm && B.RightArm ? +B.LeftArm.distanceTo(B.RightArm).toFixed(3) : null, hips: B.Hips ? +(B.Hips.y - foot).toFixed(3) : null }; }
function conSwWant() { return null; /* (on 2016) no prompt: the platform is a pressure plate */ const S = CONSW; if (!S.on || !S.near || S.ph) return null; return { k: 'swap', u: Math.min(1, S.hold / S.holdT), t: 'SWAP' }; }
setTimeout(() => { try { if (typeof readPad === 'function') { const rp = readPad, own = new Set([0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15]);   /* (on 2008) the pad's buttons + right stick are the swap screen's while it is up; the left stick still walks her off */
      readPad = function () { const g = rp(); if (!g || !CONSW.ph || CONSW.ph === 'out') return g; return Object.assign({}, g, { rx: 0, ry: 0, lt: 0, rt: 0, hit: i => own.has(i) ? false : g.hit(i), held: i => own.has(i) ? false : g.held(i) }); }; } } catch (e) {}
  try { if (typeof ridePromptWant === 'function') { const prev = ridePromptWant; ridePromptWant = function () { return conSwWant() || prev(); }; } } catch (e) {}   /* the shared prompt: SWAP first on the deck */
  try { if (typeof idleDanceTick === 'function') { const idt = idleDanceTick; idleDanceTick = function (dt, sp, rc) { const S = CONSW;   /* (Colin on 2009) the TITLE dances on the platform: her own (heroDance), as the select screen plays it */
      if (!S.tmode && S.dance && S.ph && S.ph !== 'out' && !S.walk && rc && model) { try { ensureDanceAct(rc, 'groove', heroDance(rc.def.id)); } catch (e) {} if (act.groove) { IDLED.cur = 'groove'; return 'groove'; } } return idt(dt, sp, rc); }; } } catch (e) {}
  try { if (typeof selDanceW === 'function') { const sw = selDanceW; selDanceW = function () { const S = CONSW; if (!selecting && !S.tmode && S.dance && S.feet && S.ph && S.ph !== 'out') { const rc = RECS[charId]; if (!rc || !rc.W || rc.scene !== model) return 0; let w = 0; for (const n of DANCEN) if (rc.W[n]) w = Math.max(w, rc.W[n].lo || 0); return w; } return sw(); }; } } catch (e) {}   /* (on 2018) the title's DANCE FEET lock (08 dfeetLock) for the swap dance: its weight outside the title too */
  try { if (typeof audio === 'function') { const a0 = audio; let inA = false; audio = function () { const r = a0.apply(this, arguments);   /* (Colin on 2028: the hub song only started on his SECOND tap, which also jumped him) 00's FTU eats the first tap with stopImmediatePropagation, so 10's pointerdown music starter never saw it: start the music INSIDE that eaten gesture (iOS needs play() in the touch) */
      if (!inA && typeof FTU !== 'undefined' && FTU.eating && typeof MUSIC !== 'undefined' && MUSIC.on && !MUSIC.started && typeof musicStart === 'function') { inA = true; try { const ev = (window.event && window.event.type) || '?'; CONSW.musT = Math.round(performance.now()); conMusicTry('ftu ' + ev); } catch (e) {} inA = false; } return r; }; } } catch (e) {}
  try { if (typeof hiRoots === 'function') { const hr = hiRoots; hiRoots = function () { const L = hr(); try { const C = CONSWC; if (C.hi && C.m && C.m.visible && C.m.parent) L.push(C.m); } catch (e) {} return L; }; } } catch (e) {}   /* (on 2028) the curved name card drawn in the HERO HI-RES pass (full device res, then the CRT like everything else) */
  try { if (typeof vflOverlay === 'function') { const vo = vflOverlay; vflOverlay = function () { const S = CONSW;   /* (Colin on 2035: DONE / GEAR UP / the skin bar drawn WITHOUT the CRT) the swap screen is a MENU: the DOM CRT overlay as on the title (FILTER MENUS, full strength + the rolling band), the 3-D pass's own lines dropped so they are not doubled */
      if (S.crtDom && S.ph && S.ph !== 'out' && document.body.classList.contains('conswap')) { const O = window.CRTOV, F = KL.flt; if (!O) return; O.want = true; const crt = F.mode === 'CRT' || F.mode === 'TOON+CRT', on = crt && F.ovMenus, k = F.crtK * (F.blend != null ? F.blend : 1), key = on + 'S' + k + F.scan + F.curve; O.curve = F.curve; F.ovl = on; if (key !== VFLT.ok) { VFLT.ok = key; O.holes = []; O.set(on, k, F.scan, on); } return; }
      return vo.apply(this, arguments); }; } } catch (e) {}
  try { if (typeof heroKeep === 'function') { const hk = heroKeep; heroKeep = function () { const k = hk(); if (CONSW.want) k.add(CONSW.want); return k; }; } } catch (e) {} }, 0);   /* a hero mid-load is never freed */
function conSwBeam() { const S = CONSW; if (S.beam || !CONTS.mov) return S.beam; const r = conPlatW(.5), g = new THREE.CylinderGeometry(r, r * 1.08, 1, 40, 1, true).translate(0, .5, 0);
  const m = new THREE.ShaderMaterial({ uniforms: S.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vU; varying float vF; uniform float uH; void main() { vU = uv; vec4 p = vec4(position.x, position.y * uH, position.z, 1.); vec3 n = normalize(normalMatrix * normal), v = normalize(-(modelViewMatrix * p).xyz); vF = 1. - abs(dot(n, v)); gl_Position = projectionMatrix * modelViewMatrix * p; }',
    fragmentShader: `uniform float uT, uA; varying vec2 vU; varying float vF;
      void main() { float y = vU.y, fade = (1. - y) * (1. - y) * smoothstep(0., .03, y), ln = smoothstep(.82, 1., sin((y * 34. - uT * 3.2) * 6.2832) * .5 + .5), sw = exp(-pow((fract(y * .6 - uT * .45) - .5) * 9., 2.));
        float e = .25 + .75 * vF * vF; vec3 c = mix(vec3(.2, .95, 1.1), vec3(1., .3, .85), .25 + .2 * sin(uT * 1.7 + vU.x * 12.566));
        gl_FragColor = vec4(c * fade * e * (.35 + .5 * ln + .9 * sw) * uA, 1.); }` });   /* the platform's BEAM: an open column (never a disc / ball), bright at the deck, scan lines rising */
  const M = S.beam = new THREE.Mesh(g, m); M.renderOrder = 6; M.visible = false; M.frustumCulled = false; CONTS.mov.add(M);
  try { renderer.compile(M, camera, scene); } catch (e) {}   /* its one program compiled with the hub, never on the first press */ return M; }
/* (Colin on 2009) the two buttons: DONE (no SELECT: whoever stands on the platform IS your hero) + GEAR UP (customise; a COMING SOON panel for now --
   CONSW.parts.open is the hook for the part-swap slice). Their LABELS live here, one place: a panel image images/ui/menu/panel/<id>.webp (id = the label in
   lower case, other runs -> _) in images/ui/menu/panel/ is used when it exists, else the label as text */
const CONSWB = { done: 'DONE', gear: 'GEAR UP', lit: { done: 1 } };   /* (on 2021) the PANEL family (the title's BACK / the JACK IN panel): images/ui/menu/panel/<id>.webp (+ <id>_lit.webp where lit) */
function conSwBtnId(l) { return String(l).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
function conSwGear(on) { const S = CONSW; if (!S.ui) return; if (typeof S.parts.open === 'function' && on !== false) { try { S.parts.open(); } catch (e) {} return; }
  const el = S.ui.soon, v = on === undefined ? !el.classList.contains('on') : on; el.classList.toggle('on', v); clearTimeout(S.soonT); if (v) { S.soonT = setTimeout(() => el.classList.remove('on'), 2600); try { sfxSet('ui', .4, 1.1, 1.2); } catch (e) {} } }
function conSwUi(on) { const S = CONSW; if (!S.ui) { const st = document.createElement('style'); st.textContent = `body.conswap #select { display: block !important; z-index: 30; }
      body.conswap #select > *:not(.row):not(#skbar):not(.conswbtn):not(#conswsoon) { display: none !important; }
      body.conswap #select .row { position: fixed !important; display: flex !important; left: 0 !important; right: 0 !important; top: auto !important; bottom: calc(env(safe-area-inset-bottom) + 13%) !important; width: auto !important; transform: none !important; justify-content: center; align-items: center; gap: 10px; }
      body.conswap #select .row > * { position: relative !important; left: auto !important; top: auto !important; right: auto !important; bottom: auto !important; transform: none !important; }
      body.conswap #selcard { visibility: visible !important; width: min(56vw, 240px) !important; height: auto !important; } body.conswap.namecard #selname { display: none !important; } body.conswap #selprev, body.conswap #selnext { flex: 0 0 auto; }   /* the 2-D name card (the title shows a 3-D one on its plinth) */
      body.conswap.conswcv #selcard { display: none !important; } body.conswap.conswcv #select .row { top: calc(var(--cswy, 80vh) - 26px) !important; bottom: auto !important; gap: var(--cswg, 240px) !important; transform: translateX(var(--cswx, 0px)) !important; }   /* (SWAP CARD CURVED) the card is in the world: the arrows flank it */
      body.conswap #skbar { display: none !important; }
      /* (Colin on 2021: the vertical strip "looks bad") the SKIN selector: a compact HUD control under the curved name card, centred: thin glass frame,
         small chevrons, the skin name in the HUD type (system-ui 800), a hairline pip row -- no bulky box (no CSS filter) */
      body.conswap.conswsk #skbar { display: flex !important; flex-direction: row; align-items: center; position: fixed !important; left: 50% !important; right: auto !important; top: calc(var(--cswy, 78vh) + 30px) !important; bottom: auto !important;
        transform: translateX(calc(-50% + var(--cswx, 0px))) !important; margin: 0 !important; width: auto !important; min-width: 168px; height: 30px !important; padding: 0 2px; clip-path: none !important;
        background: linear-gradient(180deg, rgba(10,22,36,.62), rgba(6,12,22,.72)) !important; border: 1px solid rgba(54,244,255,.55); border-radius: 3px; box-shadow: 0 0 10px rgba(54,244,255,.18), inset 0 0 8px rgba(54,244,255,.08); }
      body.conswap.conswsk #skbar::before { display: none !important; }
      body.conswap.conswsk #skbar .skc { flex: 0 0 26px !important; height: 100%; border: 0 !important; background: none !important; } body.conswap.conswsk #skbar .skc svg { transform: none; width: 7px !important; height: 11px !important; stroke-width: 2 !important; }
      body.conswap.conswsk #skbar .skc:active svg { stroke: #fff !important; }
      body.conswap.conswsk #skbar .skm { flex-direction: column !important; gap: 3px !important; padding: 0 4px; } body.conswap.conswsk #skbar .skt { writing-mode: horizontal-tb; font: 800 11px/1 system-ui, sans-serif !important; letter-spacing: .14em !important; color: #e8fdff !important; text-shadow: 0 0 6px rgba(54,244,255,.55); text-transform: uppercase; }
      body.conswap.conswsk #skbar .skt small { font: 700 8px/1 system-ui, sans-serif !important; letter-spacing: .2em !important; color: #7fe9ff !important; opacity: .8; }
      body.conswap.conswsk #skbar .skp { flex-direction: row !important; gap: 3px !important; justify-content: center; } body.conswap.conswsk #skbar .skp i { width: 8px !important; height: 1.5px !important; background: rgba(54,244,255,.25) !important; } body.conswap.conswsk #skbar .skp i.c { background: #36f4ff !important; box-shadow: 0 0 4px #36f4ff; } body.conswap.conswsk #skbar .skp i.l { background: rgba(255,255,255,.1) !important; }
      /* DONE (leaves the platform with the hero she is) + GEAR UP (customise: coming soon) -- the PANEL family (images/ui/menu/panel/<id>.webp, like the title's BACK) */
      .conswbtn { display: none; position: fixed; top: calc(env(safe-area-inset-top) + 10px); pointer-events: auto; touch-action: none; padding: 0; border: 0; background: none; width: 128px; }
      #conswdone { width: 106px; } .conswbtn img { display: block; width: 100%; height: auto; } .conswbtn img.lit { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .12s; } .conswbtn:active img.lit { opacity: 1; }   /* DONE at the title BACK's size (106 px), its lit art on the press like BACK */ .conswbtn span { display: block; padding: 9px 12px; border: 1.5px solid #36f4ff; background: rgba(4,18,30,.7); color: #bff; font: 800 14px/1 system-ui, sans-serif; letter-spacing: .12em; text-align: center; }
      .conswbtn:active { transform: scale(.96); } #conswdone { left: calc(env(safe-area-inset-left) + 8px); } #conswgear { right: calc(env(safe-area-inset-right) + 8px); }
      body.conswap .conswbtn { display: block !important; }
      #conswsoon { display: none; position: fixed; left: 50%; top: 22%; transform: translateX(-50%); padding: 14px 22px; pointer-events: auto; border: 1.5px solid #ff3ad2; background: rgba(20,4,30,.88); color: #ffe6fa; font: 800 15px/1.3 system-ui, sans-serif; letter-spacing: .14em; text-align: center; box-shadow: 0 0 18px rgba(255,58,210,.45); }
      #conswsoon small { display: block; font-size: 10px; letter-spacing: .2em; color: #9ff3ff; margin-top: 6px; } body.conswap #conswsoon.on { display: block !important; }`; document.head.appendChild(st);
    const sel = document.getElementById('select'), mk = (id, label) => { const b = document.createElement('button'); b.id = id; b.className = 'conswbtn'; b.setAttribute('aria-label', label); const im = new Image(); im.alt = label; im.draggable = false;
      im.onerror = () => { b.innerHTML = '<span>' + label + '</span>'; }; const pid = conSwBtnId(label); im.src = './images/ui/menu/panel/' + pid + '.webp?v=' + BUILD; b.appendChild(im);
      if (CONSWB.lit[pid]) { const li = new Image(); li.className = 'lit'; li.alt = ''; li.draggable = false; li.onerror = () => li.remove(); li.src = './images/ui/menu/panel/' + pid + '_lit.webp?v=' + BUILD; b.style.position = 'fixed'; b.appendChild(li); }
      if (sel) sel.appendChild(b); return b; };   /* a renamed label with no panel art yet shows as text */
    const soon = document.createElement('div'); soon.id = 'conswsoon'; soon.innerHTML = CONSWB.gear + '<small>COMING SOON</small>'; if (sel) sel.appendChild(soon);
    S.ui = { st, done: mk('conswdone', CONSWB.done), gear: mk('conswgear', CONSWB.gear), soon };
    addEventListener('pointerdown', e => { if (!CONSW.ph || CONSW.ph === 'out') return; const t = e.target && e.target.closest ? e.target.closest('#selprev, #selnext, #skbar button, #skrim .skc, #conswdone, #conswgear, #conswsoon') : null; if (!t) return;   /* the select UI's own buttons, read here first while it is live in the hub */
      e.preventDefault(); e.stopImmediatePropagation(); if (t.id === 'conswdone') conSwExit('done'); else if (t.id === 'conswgear') conSwGear(); else if (t.id === 'conswsoon') conSwGear(false); else if (t.classList && t.classList.contains('skc') && t.closest('#skrim')) { conSwSkin(+t.dataset.d || 1); try { t.classList.add('press'); setTimeout(() => t.classList.remove('press'), 160); } catch (er) {} } else if (t.id === 'selprev') conSwStep(-1); else if (t.id === 'selnext') conSwStep(1); else conSwSkin(+t.dataset.d || 1); }, true); }
  conSwHud(!!on); try { conSwRim(!!on); } catch (e) {} document.body.classList.toggle('conswap', !!on); if (!on && S.ui) S.ui.soon.classList.remove('on'); if (on) conSwSkinBar(); else document.body.classList.remove('conswsk'); }
/* (on 2008) the game HUD FADES while the swap UI is up: every top-level HUD element (not the game canvas, the select UI, a loader, a full-screen look overlay)
   marked data-cswh, faded .3 s; the touch pads keep their input (the stick walks her off) */
function conSwHud(on) { const S = CONSW; if (!S.hudSt) { S.hudSt = document.createElement('style'); S.hudSt.textContent = `body.conswhT [data-cswh] { transition: opacity .3s ease !important; } body.conswap [data-cswh] { opacity: 0 !important; pointer-events: none !important; } body.conswap #pads[data-cswh], body.conswap #pads[data-cswh] * { pointer-events: auto !important; }`; document.head.appendChild(S.hudSt); }
  clearTimeout(S.hudT); document.body.classList.add('conswhT');
  if (on) { const W = innerWidth, H = innerHeight; for (const e of document.body.children) { if (e.tagName === 'CANVAS' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.id === 'select' || e.id === 'skrim' || e.id === 'crtov' || e.id === 'load' || e.classList.contains('cpw') || e.hasAttribute('data-cswh')) continue;
      const r = e.getBoundingClientRect(); if (r.width >= W * .95 && r.height >= H * .95 && getComputedStyle(e).pointerEvents === 'none' && !e.id) continue;   /* a full-screen look overlay stays */
      e.setAttribute('data-cswh', ''); S.hud.push(e); } }
  else S.hudT = setTimeout(() => { for (const e of S.hud) e.removeAttribute('data-cswh'); S.hud.length = 0; document.body.classList.remove('conswhT'); }, 350); }
/* (08 2047, the title worker) the SKIN control etched along the stage RIM (#skrim): anchored at the deck centre (rides the rise), radius = the title's
   SKUI.r x the hub set's scale; its chevrons routed to the swap's skin step (08's hvarPick is title-only); the old bar only in SKIN UI: BAR */
function conSwRim(on) { const S = CONSW; if (typeof skinRimAnchor !== 'function') return; if (!on) { skinRimAnchor(null); try { SKUI.cam = null; } catch (e) {} return; }
  if (!S.rimA && CONTS.mov) { S.rimA = new THREE.Object3D(); S.rimA.name = 'swap rim anchor'; CONTS.mov.add(S.rimA); } if (!S.rimA) return;
  S.rimA.position.set(CON.sc.x, CONTS.liftY + (CONRISE.dy || 0) + .01, CON.sc.z); if (!S.rimCam) S.rimCam = camera.clone(); try { SKUI.cam = S.rimCam; } catch (e) {} skinRimAnchor(S.rimA, S.rimR * CONBIG.S, S.rimCam); }
function conSwRimRim() { return typeof SKUI !== 'undefined' && SKUI.mode === 'RIM' && typeof skinRimAnchor === 'function'; }
function conSwSkinBar() { const el = document.getElementById('skbar'); if (!el || typeof hvarList !== 'function' || !CHARS[selIdx]) return; const L = hvarList(CHARS[selIdx].id), on = L.length > 1 && !conSwRimRim(); document.body.classList.toggle('conswsk', on); if (!on) return;
  const ci = CONSW.wantI != null ? CONSW.wantI : hvarIdx(L), lk = L.filter(e => !skinOwned(e.e)).length, t = el.querySelector('.skt'), p = el.querySelector('.skp');
  if (t) t.innerHTML = '<small>SKIN ' + (ci + 1) + '/' + L.length + (lk ? ' \u{1F512}' + lk : '') + '</small>' + L[ci].name + (CONSW.busy ? '…' : '');
  if (p) p.innerHTML = L.map((e, i) => '<i class="' + (i === ci ? 'c' : !skinOwned(e.e) ? 'l' : '') + '"></i>').join(''); }
function conSwEnter() { try { conLog('swap OPEN at ' + Math.hypot(player.pos.x - CON.sc.x, player.pos.z - CON.sc.z).toFixed(2) + ' m (armed ' + CONSW.armed + ')'); } catch (e) {} const S = CONSW, P = player; if (S.ph) return; S.ph = 'in'; S.hold = 0; S.base.set(CON.sc.x, CONTS.liftY + (CONRISE.dy || 0), CON.sc.z); S.walk = { x0: P.pos.x, z0: P.pos.z, t: 0 }; { let da = Math.PI - P.yaw; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; S.turn = { y0: P.yaw, da, t: 0 }; } S.riseOK = false; S.moveLock = true; try { if (S.unarm && !conSwShared() && typeof HOL !== 'undefined') { S.hol0 = HOL.on; HOL.on = true; } } catch (e) {} conSwBeam(); conSwRvWarm();   /* (Colin on 2009: centre her) the framing is the platform's CENTRE; she walks onto its mark (CONSW.walkT s) */
  const lead = (typeof HVAR !== 'undefined' && HVAR.lead[charId]) || charId, i = CHARS.findIndex(c => c.id === lead); if (i >= 0) selIdx = i;
  try { selName.textContent = (CHARS[selIdx] || {}).name || selName.textContent; } catch (e) {} try { SFX.mech.lever(.45); } catch (e) {}   /* the plate clicks; the UI waits for the rise */ S.log.push({ ev: 'in', t: +clock.toFixed(2), hero: charId }); }
function conSwExit(why) { const S = CONSW; if (!S.ph || S.ph === 'out') return; S.ph = 'out'; CONSWC.logged = 0; CONSW.selT = 0; conSwTitleOn(false); clearTimeout(S.stepT); S.xt = { t: 0, y0: player.yaw }; setTimeout(() => { try { heroFree(); } catch (e) {} }, 800); try { if (S.hol0 != null && typeof HOL !== 'undefined') { HOL.on = S.hol0; S.hol0 = null; } } catch (e) {} S.armed = false; S.seen = false; S.onT = 0; S.tok++; S.walk = null; S.turn = null; S.riseOK = false; if (S.lift) { if (S.lift.ph === 'down') { S.lift = null; } else S.lift.t = Math.max(S.lift.t, .6); } if (S.rv) S.rv.t = Math.max(S.rv.t, S.rv.flash + S.rv.scan); S.busy = false; S.want = null; S.wantI = null; S.flT = 0; conSwUi(false); S.armT = performance.now(); try { sfxSet('ui', .3, .9, 1); SFX.mech.liftUp(S.glide, .45); } catch (e) {} S.log.push({ ev: 'out', why, t: +clock.toFixed(2), hero: charId }); }
function conSwStep(d) { const S = CONSW; if (!S.ph || S.ph === 'out' || !CHARS.length) return; const N = CHARS.length; selIdx = (selIdx + d + N) % N; const def = hvarCur(CHARS[selIdx]); S.wantI = null;
  selName.textContent = CHARS[selIdx].name + (RECS[def.id] ? '' : '…'); conSwSkinBar(); try { sfxSet('ui', .3, 1.2, 1.3); } catch (e) {} clearTimeout(S.stepT); S.stepT = setTimeout(() => { if (S.ph && S.ph !== 'out' && hvarCur(CHARS[selIdx]) === def) conSwLoad(def, null); }, S.stepWait); }   /* (on 2028: a GPU loss after changing heroes) a quick flick loads only the hero it STOPS on, never every one passed */
function conSwSkin(d) { const S = CONSW; if (!S.ph || S.ph === 'out') return; const lead = CHARS[selIdx] && CHARS[selIdx].id, L = lead ? hvarList(lead) : []; if (L.length < 2) return;
  let i = S.wantI != null ? S.wantI : hvarIdx(L); for (let k = 0; k < L.length; k++) { i = (i + d + L.length) % L.length; if (skinOwned(L[i].e)) break; } S.wantI = i; const e = L[i];
  try { localStorage.setItem('santa.var.' + lead, e.id); localStorage.setItem('santa.skin.' + e.id, String(e.i)); } catch (er) {} try { sfxSet('ui', .5, 1.1, 1.2); } catch (er) {}
  if (e.id === charId && !S.busy) { if (RECS[e.id] && RECS[e.id].def.skins) skinSet(e.id, e.i); S.wantI = null; S.fl = Math.max(S.fl, .7); if (S.tmode) { try { heroSwap(model, model, model.parent, () => {}); } catch (er) { conSwScan(); } } else conSwScan(); conSwSkinBar(); return; }
  conSwLoad(CHARS_ALL.find(c => c.id === e.id), e.i); conSwSkinBar(); }
function conSwLoad(def, skinI) { const S = CONSW; if (!def) return; const tok = ++S.tok, t0 = performance.now(); S.busy = true; S.want = def.id; S.flT = 1; try { SFX.mech.whine(.32); } catch (e) {}   /* (2015) the lift motor under the beam flare */   /* the beam flares for the whole load */
  loadChar(def).then(r => { heroWarm(r); return r.warmP || r; }).then(r => conSwDancePrep(r)).then(r => { if (tok !== S.tok || !S.ph || S.ph === 'out') return;
    if (skinI != null && r.def.skins && r.def.skins.length > 1) skinApply(r, skinI); if (def.id !== charId) { if (S.fx === 'LIFT') conSwLiftGo(def.id); else conSwPut(def.id); } else if (S.tmode) { try { heroSwap(model, model, model.parent, () => {}); } catch (e) { conSwScan(); } } else conSwScan();
    S.log.push({ ev: 'swap', id: def.id, ms: Math.round(performance.now() - t0) }); if (S.log.length > 60) S.log.splice(0, 10); })
    .catch(e => console.warn('platform swap load', def.id, e && e.message)).finally(() => { if (tok === S.tok) { S.busy = false; S.want = null; S.wantI = null; S.flT = 0; try { conSwSkinBar(); } catch (e) {} } }); }
function conSwPut(id) { const old = model; useChar(id); clearTimeout(CONSW.freeT); CONSW.freeT = setTimeout(() => { if (CONSW.noFree) return; try { heroFree(); CONSW.freed++; } catch (e) {} }, 1500);   /* the old hero's textures + geometry DISPOSED once she is built (08 heroFree: keeps the one she wears + any loading), never left to the 15 s sweep */ if (model) { model.position.set(0, 0, 0); model.scale.setScalar(1); model.visible = true; } if (CONSW.fx === 'LIFT' && CONSW.lift) CONSW.lift.ph = 'up'; else if (CONSW.tmode) { try { heroSwap(old, model, model.parent, () => {}); } catch (e) { console.warn('heroSwap', e); conSwScan(); } } else conSwScan(); for (const f of CONSW.hook.onSwap) try { f(id); } catch (e) {} }
function conSwScan() { const S = CONSW; S.scan = -1; S.rv = { t: 0, flash: .12, scan: .73, end: .15, h: 1.75, clang: 0 }; try { renderer.localClippingEnabled = true; TW.clip.constant = player.pos.y - .05; } catch (e) { S.rv = null; }   /* hidden from the first frame */
  try { const rec = RECS[charId]; if (rec && model) { if (!rec.twHub) { let h = null; model.traverse(o => { if (!h && o.isBone && /Head$/.test(o.name)) h = o; }); model.updateMatrixWorld(true); rec.twHub = h ? h.getWorldPosition(new THREE.Vector3()).y - player.pos.y + .22 : 1.75; } S.rv.h = rec.twHub; } } catch (e) {}
  try { sfxSet('plasma', .22, 1.55, 1.7); } catch (e) {} }
/* (Colin on 2009: "it doesn't play our cool effect") SWAP FX: TITLE (default): the title select's own hero REVEAL (08 twRevealFx: the scan ring + its core
   line, four laser threads from an emitter ring over her head down to the scan plane, sparks off the edge, a light column at the start, a ring burst at her
   head + a clang), built once and moved into the hub, driven here round her on the platform with the same timing (.12 flash, .73 scan, .15 end) and the same
   clip plane (TW.clip) building her up from her feet */
function conSwRvTick(dt) { const S = CONSW, R = S.rv; let F = null; try { F = typeof twRevealFx === 'function' ? twRevealFx() : null; } catch (e) {} if (!R) { if (F && F.g.userData.hub) F.g.visible = false; return; } if (!F) { S.rv = null; return; }
  if (!F.g.userData.hub && CONTS.mov) { F.g.userData.hub = 1; CONTS.mov.add(F.g); }
  R.t += dt; const P = player, u = R.t, T = R.flash + R.scan + R.end, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, base = _cswRv.set(P.pos.x, P.pos.y, P.pos.z);
  const y = u < R.flash ? -.05 : -.05 + (R.h + .1) * sm((u - R.flash) / R.scan); try { TW.clip.constant = base.y + y; } catch (e) {}
  F.g.visible = true; F.g.position.copy(base); const scanOn = u >= R.flash && u < R.flash + R.scan, t = performance.now() / 1000, top = 2.0;
  F.band.position.y = F.core.position.y = y; F.band.visible = F.core.visible = scanOn; F.core.scale.setScalar(.97 + .05 * Math.sin(u * 50));
  F.beams.forEach((b, i) => { b.visible = F.nodes[i].visible = scanOn; const a = t * 9 * (i % 2 ? -1 : 1) + i * 1.571, aa = a + 1.6 * (i % 2 ? -1 : 1), from = _cswA.set(Math.sin(a) * .5, top, Math.cos(a) * .5), to = _cswB.set(Math.sin(aa) * .42, y, Math.cos(aa) * .42);
    F.nodes[i].position.copy(from); b.position.copy(from); b.scale.set(1, from.distanceTo(to), 1); b.quaternion.setFromUnitVectors(_cswD.set(0, -1, 0), to.sub(from).normalize()); });
  { const Pp = F.sp, V = F.sv, L = F.sl; for (let k = 0; k < F.NS; k++) { if (L[k] <= 0 && scanOn && Math.random() < .35) { const a = Math.random() * 6.283; Pp[k * 3] = Math.sin(a) * .43; Pp[k * 3 + 1] = y; Pp[k * 3 + 2] = Math.cos(a) * .43; V[k * 3] = Math.sin(a) * (.4 + Math.random() * .8); V[k * 3 + 1] = .3 + Math.random() * 1.1; V[k * 3 + 2] = Math.cos(a) * (.4 + Math.random() * .8); L[k] = .25 + Math.random() * .35; }
      if (L[k] > 0) { L[k] -= dt; V[k * 3 + 1] -= 4 * dt; Pp[k * 3] += V[k * 3] * dt; Pp[k * 3 + 1] += V[k * 3 + 1] * dt; Pp[k * 3 + 2] += V[k * 3 + 2] * dt; } else Pp[k * 3 + 1] = -99; }
    F.sparks.geometry.attributes.position.needsUpdate = true; F.sparks.visible = u < R.flash + R.scan + .4; }
  const c0 = u < R.flash ? 1 - u / R.flash : 0; F.col.visible = c0 > 0; F.col.material.opacity = c0 * .7; F.col.scale.set(1 + (1 - c0) * 3, 1, 1 + (1 - c0) * 3);
  const e0 = u > R.flash + R.scan ? (u - R.flash - R.scan) / R.end : -1; F.burst.visible = e0 >= 0 && e0 < 1; F.burst.position.y = R.h - .05; F.burst.scale.setScalar(1 + e0 * 2.5); F.burst.material.opacity = 1 - Math.max(0, e0);
  if (!R.clang && u >= R.flash + R.scan) { R.clang = 1; try { tsfx('seal'); } catch (e) {} }
  if (u >= T) { S.rv = null; try { TW.clip.constant = 1e5; } catch (e) {} F.g.visible = false; } }
function conSwRvWarm() { if (CONSW.fx !== 'TITLE' || CONSW.rvWarm) return; CONSW.rvWarm = 1; try { const F = twRevealFx(); if (!F.g.userData.hub && CONTS.mov) { F.g.userData.hub = 1; CONTS.mov.add(F.g); } F.g.position.copy(player.pos); const vis = []; F.g.traverse(o => { vis.push([o, o.visible]); o.visible = true; }); renderer.compile(F.g, camera, scene); for (const [o, v] of vis) o.visible = v; F.g.visible = false; } catch (e) { console.warn('swap reveal warm', e); } }   /* its programs compiled at the swap's open, never on the first pick */
const _cswRv = new THREE.Vector3(), _cswA = new THREE.Vector3(), _cswB = new THREE.Vector3(), _cswD = new THREE.Vector3();
/* SWAP FX: LIFT (Colin's idea, a prototype): the deck's centre opens (the hex laser grid retracts, CONDG uOpen), the old hero SINKS through the hole as if on a
   lift (.45 s), the swap happens below the deck, the new hero RISES up on it (.6 s, a small settle), the grid closes. Her height offset is applied at RENDER
   (10_update sets model.position every frame) and undone after it */
function conSwLiftGo(id) { const S = CONSW; S.lift = { ph: 'down', t: 0, id, y: 0 }; try { SFX.mech.liftDown(.45, .5); } catch (e) {} }
function conSwLiftTick(dt) { const S = CONSW, L = S.lift, G = CONDG.U && CONDG.U.uOpen; if (!L) { S.liftY = 0; if (G && G.value > 0) G.value = Math.max(0, G.value - dt * 3); return; } const D = 2.4;
  if (G) G.value = Math.min(1, G.value + dt * 5);
  if (L.ph === 'down') { L.t = Math.min(1, L.t + dt / .45); S.liftY = -D * L.t * L.t; if (L.t >= 1) { L.t = 0; conSwPut(L.id); L.ph = 'up'; S.liftY = -D; try { SFX.mech.liftUp(.6, .5); } catch (e) {} } }
  else if (L.ph === 'up') { L.t = Math.min(1, L.t + dt / .6); const k = L.t - 1, e = 1 + 2.2 * k * k * k + 1.2 * k * k; S.liftY = -D * (1 - e); if (L.t >= 1) { S.liftY = 0; S.lift = null; } } }
/* her GEAR off while the swap screen is up (the title shows heroes bare): the jetpack (mounted in her Spine2, never clipped by the reveal: it hung in the air while
   she scanned in), the held / holstered weapon + the blade (everything mounted on her weapon-root bones + her holster); hidden at RENDER and put back after, so their own show / hide logic is untouched */
function conSwGearList() { const S = CONSW, now = performance.now(); if (S.gearL && S.gearFor === model && now - S.gearT < 500) return S.gearL; const L = [], rec = RECS[charId]; S.gearFor = model; S.gearT = now;
  try { if (typeof JETPK !== 'undefined' && JETPK.root) L.push(JETPK.root); } catch (e) {} try { L.push(pick, swordPivot); } catch (e) {}
  if (model) model.traverse(o => { if (o.isBone && (/weapon_root/.test(o.name) || (rec && o === rec.holster))) for (const c of o.children) if (!c.isBone && !c.isSkinnedMesh) L.push(c); });   /* whatever is mounted in her hands + on her holster */
  return S.gearL = L; }
function conSwGearHide() { const S = CONSW; if (S.hidOn) return; S.hidOn = true; const L = conSwGearList();
  for (const o of L) if (o && o.visible) { o.visible = false; S.hid.push(o); } S.hidN = S.hid.length; if (S.liftY && model) { S.liftP = model.position.y; model.position.y += S.liftY; model.updateMatrixWorld(true); } }
function conSwGearShow() { const S = CONSW; if (!S.hidOn) return; S.hidOn = false; for (const o of S.hid) o.visible = true; S.hid.length = 0; if (S.liftP != null && model) { model.position.y = S.liftP; S.liftP = null; model.updateMatrixWorld(true); } }
function conSwTick(dt) { const S = CONSW, P = player; if (!P || !CONTS.root) return; const c = CON.sc, R = pads.R, keyH = !!(keys.KeyG || (typeof LOAD !== 'undefined' && LOAD.padHold)); if (S.keyLock && !keyH) S.keyLock = false;
  if (!S.on || CON.st !== 'hall' || selecting) { if (S.tmode) conSwTitleOn(false); if (S.hol0 != null) { try { HOL.on = S.hol0; } catch (e) {} S.hol0 = null; } if (S.xt) { if (S.xt.fr != null) MV.faceRun = S.xt.fr; S.xt = null; } if (S.ph) { S.ph = null; S.k = 0; conSwUi(false); } S.near = false; S.hold = 0; if (S.beam) S.beam.visible = false; return; }
  const dy = CONRISE.dy || 0, onDeck = Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < conPlatW(1.72) && Math.abs(P.pos.y - (CONTS.liftY + dy)) < .4;
  /* (Colin on 2016: "no hold prompt -- the platform is a PRESSURE PLATE") ARMED only once she has walked OFF the platform (never on arrival: the jack-in puts her on it);
     back ON, reaching the centre zone (CONSW.zoneR m) starts the swap by itself. Exiting disarms it until she leaves again */
  if (CONIN.ph || CONIN.want) { if (S.armed || S.offT) conLog('swap arm RESET (jack-in)'); S.armed = false; S.offT = 0; S.seen = false; }   /* (on 2036) nothing before / during the jack-in counts: her spawn before it is placed on the deck had armed it */
  else { const far = Math.hypot(P.pos.x - c.x, P.pos.z - c.z) > conPlatW(1.72) + S.armOff; if (onDeck) S.seen = true; S.offT = far && P.grounded && S.seen && !CONIN.ph && !S.ph ? (S.offT || 0) + dt : 0; if (S.offT >= S.armT && !S.armed) { S.armed = true; conLog('swap ARMED: walked off ' + Math.hypot(P.pos.x - c.x, P.pos.z - c.z).toFixed(1) + ' m from the centre for ' + S.offT.toFixed(1) + ' s'); } }   /* (Colin on 2028: a jump landed him back on it) ARMED only after she has WALKED off: > CONSW.armOff m past its edge, on the ground, for CONSW.armT s */
  S.gT = P.grounded ? (S.gT || 0) + dt : 0;
  S.near = false; const cd = Math.hypot(P.pos.x - c.x, P.pos.z - c.z);
  if (!S.ph && S.armed && onDeck && cd < S.zoneR && S.gT > .3 && !CONIN.ph && !CONAR.ph && !CONSD.ph && P.grounded && !(typeof LOAD !== 'undefined' && LOAD.near)) conSwEnter();
  S.holdRise = !!(S.armed && !S.riseOK);   /* the deck stays down while she walks on: it rises once she stands at the centre facing front */
  if (S.ph === 'in' || S.ph === 'sel') { S.k = Math.min(1, S.k + dt / S.glide);
    /* the WALK to the centre mark (eased, her velocity set from it so the locomotion plays) + the TURN to face front (eased, shortest arc, CONSW.turnT s, from the yaw she had) */
    if (S.walk) { const W = S.walk; W.t = Math.min(1, W.t + dt / S.walkT); const t = W.t, e = t * t * (3 - 2 * t), de = 6 * t * (1 - t) / S.walkT, dx = S.base.x - W.x0, dz = S.base.z - W.z0;
      P.pos.x = W.x0 + dx * e; P.pos.z = W.z0 + dz * e; P.vel.x = dx * de; P.vel.z = dz * de; if (W.t >= 1) { S.walk = null; P.vel.x = P.vel.z = 0; } }
    else { P.pos.x = S.base.x; P.pos.z = S.base.z; P.vel.x = P.vel.z = 0; }
    if (S.turn) { const T = S.turn; T.t = Math.min(1, T.t + dt / S.turnT); const e = T.t * T.t * (3 - 2 * T.t); P.yaw = T.y0 + T.da * e; if (T.t >= 1) { P.yaw = Math.PI; S.turn = null; } } else P.yaw = Math.PI; camYaw = P.yaw;
    if (S.ph === 'in') { if (!S.walk && !S.turn && !S.riseOK) { S.riseOK = true; S.riseT = 0; if (conSwShared()) conSwTitleOn(true); }   /* at the mark, facing front: the deck rises (its own motor sound) */
      if (S.riseOK) { S.riseT += dt; const up = (CONRISE.dy || 0) >= .97 * ((CONRISE.P[0] && CONRISE.P[0].H) || .4) || !CONRISE.on || S.riseT > 2.5; if (up && S.k >= 1) { S.ph = 'sel'; conSwUi(true); } } }   /* risen: the swap UI */
    if (S.moveLock && input.move.lengthSq() < .04) S.moveLock = false;   /* the stick that walked her on has to be let go first */
    if (!S.moveLock && input.move.lengthSq() > .25) conSwExit('walk');   /* walking off */
    try { const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null; if (gp) { const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), e = i => b(i) && !S.gp[i];
        if (e(4) || e(14)) conSwStep(-1); if (e(5) || e(15)) conSwStep(1); if (e(12)) conSwSkin(-1); if (e(13)) conSwSkin(1); if (e(1)) conSwExit('pad B'); for (let i = 0; i < 16; i++) S.gp[i] = b(i); } } catch (e) {} }
  else if (S.ph === 'out') { S.k = Math.max(0, S.k - dt / S.glide); if (S.k <= 0) S.ph = null; }
  /* (on 2020) the EASED EXIT TURN: from the front-facing pose to where she walks, over CONSW.exitT s (smoothstep, shortest arc), the game's own facing chase
     calmed meanwhile (MV.faceRun) -- its exponential starts at full speed: the pop */
  if (S.xt) { const X = S.xt; if (X.fr == null && typeof MV !== 'undefined') { X.fr = MV.faceRun; MV.faceRun = 2; } X.t = Math.min(1, X.t + dt / S.exitT); const sp = Math.hypot(P.vel.x, P.vel.z);
    if (sp > .4) X.to = Math.atan2(P.vel.x, P.vel.z); if (X.to != null) { let d = X.to - X.y0; d = Math.atan2(Math.sin(d), Math.cos(d)); const e = X.t * X.t * (3 - 2 * X.t); P.yaw = X.y0 + d * e; }
    if (X.t >= 1) { if (X.fr != null) MV.faceRun = X.fr; S.xt = null; } }
  S.fl += ((S.flT > 0 || S.scan >= 0 ? 1 : 0) - S.fl) * Math.min(1, dt * (S.flT > 0 ? 9 : 2.5));
  if (S.scan >= 0) { S.scan += dt / S.scanT; const u = Math.min(1, S.scan), sm = u * u * (3 - 2 * u); try { TW.clip.constant = P.pos.y - .05 + 2.6 * sm; if (S.scan >= 1) { TW.clip.constant = 1e5; S.scan = -1; } } catch (e) { S.scan = -1; } }
  S.dfDone = false; S.dt = dt;
  try { conSwRvTick(dt); } catch (e) { if (!CONSW.rvErr) { CONSW.rvErr = String(e && e.message || e); console.warn('swap reveal', e); } } try { conSwLiftTick(dt); } catch (e) {}
  try { conSwCardTick(dt); } catch (e) { if (!CONSWC.err) { CONSWC.err = String(e && e.message || e); console.warn('swap card', e); } }
  const B = S.beam, a = S.ph ? (.22 * Math.min(1, S.k * 1.5) + .95 * S.fl) : .85 * S.fl; if (B) { B.visible = a > .004; if (B.visible) { S.U.uT.value += dt; S.U.uA.value = a; B.position.set(S.base.x, CONTS.liftY + .02 + dy, S.base.z); } } }
// (Colin via the orchestrator, on 2009: "the stage is round; put the name card IN the world on the stage's front edge") SWAP CARD: CURVED (default) / FLAT
// (live). The hero's name-card art (images/ui/heroes/<id>.webp, 08 NCARD's files) on a band BENT to the stage's front rim: a section of a cylinder measured on the
// deck's front lip (conSwCardRim: rays down the front, at the swap's first open), facing the swap camera, just proud of the rim (polygonOffset,
// drawn after the deck; OPAQUE + alphaTest: a transparent one joins the hi-res pass's fx layer, cropped to her box, and drew on her boots). Mipmapped + max anisotropy, unlit (toneMapped off, a little over 1: it reads at night). A swap FLIPS it (squash to the rim's
// line, the new art, back with a small overshoot) as the beam flares. The DOM card hides while it shows (body.conswcv; heroes with no card art keep the DOM
// name); the hero arrows ride its screen height, flanking it. Both modes use the swap framing (CONSW.look: the camera pitched down to take her feet + rim).
const CONSWC = { mode: (() => { try { return localStorage.getItem('santa.swapCard') === 'FLAT' ? 'FLAT' : 'CURVED'; } catch (e) { return 'CURVED'; } })(), m: null, tex: {}, cur: null, want: null, ph: '', t: 0,
  y0: -.29, y1: -.55, rT: 0, rB: 0, dyRef: 0, W: 0, H: 0, px: null, centre: true,
  hi: (() => { try { return localStorage.getItem('santa.cardHi') !== 'OFF'; } catch (e) { return true; } })() };   /* hi: CARD HI-RES (the hero's hi-res pass) */
function conSwCardId() { if (typeof NCARD === 'undefined' || !CHARS[selIdx]) return null; const id = CHARS[selIdx].id; return NCARD.ids.includes(id) && NCARD.ok[id] !== false ? id : null; }
function conSwCardTex(id) { const C = CONSWC; if (C.tex[id]) return C.tex[id]; const t = new THREE.TextureLoader().load('./images/ui/heroes/' + ((NCARD.file || {})[id] || id) + '.webp?v=' + BUILD, () => { t.ready = true; }, undefined, () => { t.bad = true; });
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return C.tex[id] = t; }
function conSwCardRim() { const C = CONSWC, c = CON.sc, rc = new THREE.Raycaster(), L = []; CONTS.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.visible && o.name !== 'chb.namecard') L.push(o); });
  /* the rim as BUILT (the STAGE RISE lifts its pieces in the vertex shader: aPc = the piece, uRise[pc] its lift): rays every 2 cm down the front, each hit
     tagged with its piece; the tallest straight run of one piece (r 1.4 .. 2.8 m) is the band the card sits on, and the card rides that piece's rise */
  const H = []; for (let y = .1; y >= -.9; y -= .02) { rc.set(new THREE.Vector3(c.x, CONTS.liftY + y, c.z - 9), new THREE.Vector3(0, 0, 1)); rc.far = 9; const h = rc.intersectObjects(L, false)[0]; if (!h) { H.push(null); continue; }
    const a = h.object.geometry.attributes.aPc, pc = a && h.face ? Math.round(a.getX(h.face.a)) : -1; H.push({ y, r: 9 - h.distance, pc, o: h.object }); }
  C.probe = H.filter(Boolean).map(h => [+h.y.toFixed(2), +h.r.toFixed(3), h.pc]);
  /* the DECK LIP (the face under her deck's front edge + the recess below it, down to the rise ring's top): the band the camera sees -- the ring's own face
     hides behind the stairs once the stage rises. The card rides the deck's rise (the core piece: CONRISE.dy) */
  const lip = H.find(h => h && h.y <= 0 && h.y > -.06 && h.r > 1.2 && h.r < 2.6); if (!lip) { C.y0 = -.02; C.y1 = -.26; C.rT = C.rB = 1.85; C.pc = 0; C.sy = 1; return; }
  const ring = H.find(h => h && h.y < lip.y - .06 && h.r > lip.r + .05 && h.r < lip.r + .4), bot = ring ? ring.y + .015 : lip.y - .24;
  C.y0 = -.015; C.y1 = Math.max(bot, C.y0 - .3); C.rT = C.rB = lip.r + .012; C.pc = 0; C.sy = 1; C.run = [+C.y0.toFixed(3), +C.y1.toFixed(3), +lip.r.toFixed(3), ring ? +ring.r.toFixed(3) : null]; }
function conSwCardRise() { return CONRISE.dy || 0; }
function conSwCardBuild() { const C = CONSWC; if (C.m || !CONTS.mov) return C.m; conSwCardRim(); const H = C.H = C.y0 - C.y1, W = C.W = H * 3, R = (C.rT + C.rB) / 2, th = W / R, off = .006;
  const g = new THREE.CylinderGeometry(C.rT + off, C.rB + off, H, 32, 1, true, Math.PI - th / 2, th);   /* centred on PI: the -z face, the swap camera's side; u runs screen-left to right from there */
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaTest: .5, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const M = C.m = new THREE.Mesh(g, m); M.renderOrder = 7; M.visible = false; M.frustumCulled = false; CONTS.mov.add(M); return M; }
function conSwCardTick(dt) { const C = CONSWC, S = CONSW, want = C.mode === 'CURVED' && S.ph && S.ph !== 'out' ? conSwCardId() : null; if (!want && C.cur == null && !(C.m && C.m.visible)) { document.body.classList.remove('conswcv'); return; } document.body.classList.toggle('conswcv', !!want && S.ph !== 'out');
  if (!want && (!C.m || !C.m.visible)) return; const M = conSwCardBuild(); if (!M) return; const c = CON.sc, dy = CONRISE.dy || 0;
  M.position.set(c.x, CONTS.liftY + conSwCardRise() + (C.y0 + C.y1) / 2, c.z);
  { const R = (C.rT + C.rB) / 2, xl = -.43 + .64 * ((6.32 - R) / 9.98); M.rotation.y = C.centre ? Math.asin(Math.max(-1, Math.min(1, -xl / R))) : 0; }   /* (Colin on 2028: off-centre) round the rim to where the swap camera's centre line crosses it (the title pose looks across: x -.43 -> +.21) */
  if (want !== C.cur && C.ph !== 'down') { C.ph = 'down'; C.t = 0; if (want) conSwCardTex(want); }
  if (C.ph === 'down') { C.t += dt / .12; const k = Math.min(1, C.t); M.scale.y = Math.max(.001, 1 - k * k); const T = want && C.tex[want]; if (k >= 1 && (!want || T.ready || T.bad)) { const old = C.cur; if (old && old !== want && C.tex[old]) { const ot = C.tex[old]; setTimeout(() => { try { if (M.material.map !== ot) ot.dispose(); } catch (e) {} }, 0); delete C.tex[old]; }   /* (on 2028) ONE card texture kept: the old hero's is disposed (it was ~2.5 MB a hero, never freed) */ C.cur = want; if (want && T.ready) { M.material.map = T; M.material.needsUpdate = true; } C.ph = want && T.ready ? 'up' : ''; C.t = 0; if (C.ph) try { tsfx('latch'); } catch (e) {} } }
  else if (C.ph === 'up') { C.t += dt / .2; const k = Math.min(1, C.t), b = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); M.scale.y = Math.max(.001, b); if (k >= 1) { M.scale.y = 1; C.ph = ''; } }
  M.visible = !!C.cur && !!M.material.map && S.ph && S.ph !== 'out' || (C.ph === 'down' && M.scale.y > .01 && !!M.material.map);
  const fl = S.fl || 0; M.material.color.setScalar(1.15 + .9 * fl); }
/* the hero arrows flank the curved card: the row on its screen height, its gap the card's screen width */
function conSwCardRow() { const C = CONSWC, row = document.getElementById('select'); if (!row) return;   /* the vars on #select: the row + the skin bar read them */ if (!document.body.classList.contains('conswcv') || !C.m) { if (C.px) { row.style.removeProperty('--cswy'); row.style.removeProperty('--cswg'); row.style.removeProperty('--cswx'); C.px = null; } return; }
  const c = CON.sc, y = CONTS.liftY + conSwCardRise() + (C.y0 + C.y1) / 2, Rr = (C.rT + C.rB) / 2, ry = C.m.rotation.y, cx = c.x - Rr * Math.sin(ry), z = c.z - Rr * Math.cos(ry), v = new THREE.Vector3(cx, y, z).project(camera), w = new THREE.Vector3(cx + C.W / 2, y, z).project(camera);
  if (v.z > 1) return; const sy = (-v.y * .5 + .5) * innerHeight, hw = Math.abs(w.x - v.x) * .5 * innerWidth; row.style.setProperty('--cswy', sy.toFixed(0) + 'px'); row.style.setProperty('--cswx', ((v.x * .5) * innerWidth).toFixed(0) + 'px'); row.style.setProperty('--cswg', Math.max(60, hw * 2 + 16).toFixed(0) + 'px'); C.px = [Math.round(sy), Math.round(hw)]; const cxp = Math.round((v.x * .5 + .5) * innerWidth); if (!C.logged && CONSW.ph === 'sel' && (CONSW.selT = (CONSW.selT || 0) + 1) > 30) { C.logged = 1; let hx = null; try { const h = model.getWorldPosition(new THREE.Vector3()).project(camera); hx = Math.round((h.x * .5 + .5) * innerWidth); } catch (e) {} conLog('swap card x ' + cxp + ' px, hero x ' + hx + ' px, screen ' + innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio + ', canvas ' + renderer.domElement.clientWidth + 'x' + renderer.domElement.clientHeight); } }
function conSwCam() { const S = CONSW; if (!S.ph || S.k <= 0) return false; const x = S.k, e = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; if (S.tmode && !S.dfDone) { S.dfDone = true; try { heroTitleGround(CONTS.liftY + (CONRISE.dy || 0), model ? model.parent : null); heroTitlePose(S.dt); }   /* (08 2041: the IDLE FEET PLANT on a flat floor at the deck top outside the title) */ catch (er) { if (!S.tpErr) { S.tpErr = String(er && er.message || er); console.warn('swap title pose', er); } } }   /* the select screen's own chain, once a frame after 10's update */
  if (!S.tmode && !S.dfDone && S.feet) { S.dfDone = true; try { dfeetLock(); } catch (er) { if (!S.dfErr) { S.dfErr = String(er && er.message || er); console.warn('swap feet', er); } } }   /* once a frame, on the pose the mixer just made */
  conSwGearHide(); CONIN.lookY = S.look; conInPose(S.base, 1 - e); CONIN.lookY = null; if (S.rimCam) { try { S.rimCam.copy(camera); S.rimCam.updateMatrixWorld(); S.rimCam.updateProjectionMatrix(); } catch (er) {} } if (S.rimA) S.rimA.position.y = CONTS.liftY + (CONRISE.dy || 0) + .01; try { conSwCardRow(); } catch (er) {} S.cam = [camera.position.x, camera.position.y, camera.position.z, camera.fov].map(v => +v.toFixed(2)); return true; }
// (Colin via the orchestrator, after 1875: "the follow camera sits INSIDE the set when she stands right in front of it -- she walks off from there, it's the
// first thing he sees") SET CAMERA: CLEAR (default) / OFF (live). The game's smart camera only knows the voxel cells, never the set's meshes. Once a frame, at
// render (as the STAGE entry camera does), the line from her head to the camera is cast against the set's SOLID meshes (the chamber minus its cables /
// holograms / beam / decals / card, + the scaffold, walkways, crates, steps, posters): blocked -> the boom PULLS IN to just short of the hit if that leaves
// >= CONCC.minD m, else the camera LIFTS (+3 / 6 / 9 / 12 m, the first clear) and, failing all, pulls in as far as it must. Cast at 12 Hz, eased (in fast,
// out slow), re-aimed at the same look point. Only near the set, only while it is up; the title-pose intro and the debug cam are left alone.
const CONCC = { hv: 0, hid: false, on: (() => { try { return localStorage.getItem('santa.setCam') === 'ON'; } catch (e) { return false; } })(), list: null, rc: new THREE.Raycaster(), k: 1, lift: 0, tk: 1, tl: 0, t: 0, f: -1, last: 0, minD: 3.4, hits: 0, ms: 0, err: null };
const _cscP = new THREE.Vector3(), _cscD = new THREE.Vector3(), _cscC = new THREE.Vector3(), _cscF = new THREE.Vector3(), _cscL = new THREE.Vector3();
function conCamList() { const L = [], skip = new Set(), Ly = CONTS.layers || {}; for (const k of ['cables', 'holo', 'beam', 'decals', 'card']) if (Ly[k] && Ly[k].g) skip.add(Ly[k].g);
  CONTS.root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return; for (let q = o; q && q !== CONTS.root; q = q.parent) if (skip.has(q)) return; const m = o.material; if (m && (m.transparent || m.blending === THREE.AdditiveBlending)) return; L.push(o); });
  for (const k of ['frame', 'walkF', 'walkL', 'walkR', 'crate', 'steps']) if (CONTS.parts && CONTS.parts[k]) L.push(CONTS.parts[k]); if (CONTS.posters) L.push(CONTS.posters); return L; }
function conCamCast(piv, to) { _cscD.subVectors(to, piv); const len = _cscD.length(); if (len < .01) return 1; _cscD.multiplyScalar(1 / len); const rc = CONCC.rc; rc.set(piv, _cscD); rc.near = .3; rc.far = len + .4;
  const H = rc.intersectObjects(CONCC.list, false); for (const h of H) if (h.object.visible !== false) return Math.max(0, (h.distance - .45) / len); return 1; }
function conCamClip() { const C = CONCC, fr = renderer.info.render.frame; if (fr === C.f) return; C.f = fr; const now = performance.now(), dt = Math.min(.1, (now - (C.last || now)) / 1000); C.last = now;
  const R = CONTS.root, P = player; let act = C.on && R && R.visible && CON.st === 'hall' && CONTS.k < .3 && !CON.camOv && !CONIN.ph && typeof P !== 'undefined';
  if (act) { _cscP.set(P.pos.x, P.pos.y + 1.55, P.pos.z); act = Math.hypot(_cscP.x - CON.sc.x, _cscP.z - CON.sc.z) < 34; }
  if (!act) { C.tk = 1; C.tl = 0; } else { if (!C.list) C.list = conCamList(); C.t -= dt;
    if (C.t <= 0) { C.t = 1 / 12; const t0 = performance.now(), cam = camera.position; let k0 = conCamCast(_cscP, cam), pick = null;
      if (k0 >= .999) pick = [1, 0]; else { const len = cam.distanceTo(_cscP); if (k0 * len >= C.minD) pick = [k0, 0];
        else for (const up of [3, 6, 9, 12]) { _cscC.copy(cam); _cscC.y += up; const k = conCamCast(_cscP, _cscC); if (k >= .999) { pick = [1, up]; break; } if (k * _cscC.distanceTo(_cscP) >= C.minD) { pick = [k, up]; break; } }
        if (!pick) pick = [Math.max(.08, k0), 0]; C.hits++; }
      C.tk = pick[0]; C.tl = pick[1]; C.ms = C.ms * .9 + (performance.now() - t0) * .1; } }
  /* (Colin on 1879: no reel / no switching off -- the cables are DYNAMIC instead (conChainsHub), the stand lights up (conStand)) */
  const inK = C.tk < C.k ? 14 : 2.5, inL = C.tl > C.lift ? 6 : 2; C.k += (C.tk - C.k) * Math.min(1, dt * inK); C.lift += (C.tl - C.lift) * Math.min(1, dt * inL);
  if (C.k > .999 && C.lift < .01) return; if (typeof P === 'undefined') return; if (!act) _cscP.set(P.pos.x, P.pos.y + 1.55, P.pos.z);
  const cam = camera; camera.getWorldDirection(_cscF); _cscL.copy(cam.position).addScaledVector(_cscF, cam.position.distanceTo(_cscP));   /* the look point: where it aimed, at her distance */
  _cscC.copy(cam.position); _cscC.y += C.lift; cam.position.copy(_cscP).addScaledVector(_cscC.sub(_cscP), C.k); cam.lookAt(_cscL); cam.updateMatrixWorld(); }
// the chamber's hanging CABLES reeled up to their tops (q 1 = hanging, .02 = reeled): the hub builds the chamber MERGED, so they are layers.set.m.cables + the
// chb.chains mesh (layers.cables only in an unmerged build). Used by the SET FOLD (cables reel in) and the SET CAMERA (out of the camera's way).
function conReel(q) { const Ly = CONTS.layers || {}, R = CONTS.root; if (!R) return; if (CONTS.chains === undefined) CONTS.chains = R.getObjectByName('chb.chains') || null;
  for (const g of [Ly.cables && Ly.cables.g, Ly.set && Ly.set.m && Ly.set.m.cables, CONTS.chains]) if (g) { let top = CHB.RY || 3.6;
    if (g.isInstancedMesh) { if (!g.boundingBox) g.computeBoundingBox(); top = g.boundingBox.max.y; } else if (g.isMesh) { const G = g.geometry; if (!G.boundingBox) G.computeBoundingBox(); top = G.boundingBox.max.y; }
    if (g.userData.y0 === undefined) g.userData.y0 = g.position.y; g.scale.y = q; g.position.y = g.userData.y0 + top * (1 - q); } }
// ---- (Colin on 1879: "the cables / tubes hang and are DYNAMIC: when she runs through them they sway and swing, pushed by her body ... settling back") HOSE FEEL:
// PUSH (default) / STILL (live). The chamber's hanging hoses are already VERLET chains (08e chbChains: gravity, air, the title arms push them); in the hub nothing
// ticked them. Now, while she is within CONCH.near m of the set (+ CONCH.hold s after, to settle), her body is a capsule (her feet + .25 .. + 1.7 m, r .36) in the
// chamber's own space: every chain point inside it is pushed out + given a share of her velocity, then 08e's own tick integrates (the swing runs down each hose a
// beat behind: the chain's own constraints) and redraws. Only with the set up (the fold owns them otherwise). No new draws or programs.
const CONCH = { on: (() => { try { return localStorage.getItem('santa.hoseFeel') !== 'STILL'; } catch (e) { return true; } })(), near: 7.5, hold: 4, r: .36, push: .55, step: .06, idle: 99, hits: 0, ticks: 0, err: null, dmin: 99, at: null };
const _hchA = new THREE.Vector3(), _hchB = new THREE.Vector3(), _hchV = new THREE.Vector3(), _hchC = new THREE.Vector3(), _hchM = new THREE.Vector3(), _hchQ = new THREE.Quaternion();
function conChainsHub(dt) { const H = CONCH; if (!H.on || typeof CHC === 'undefined' || typeof chbChainsTick !== 'function' || !CHC.mesh || !CHC.list.length || CONTS.k > 0 || typeof player === 'undefined') return;
  const R = CONTS.root, P = player; if (!R || !R.visible || CHC.root !== R) return; const near = Math.hypot(P.pos.x - CON.sc.x, P.pos.z - CON.sc.z) < H.near; H.idle = near ? 0 : H.idle + dt; if (H.idle > H.hold) return;
  R.updateMatrixWorld(); const a = R.worldToLocal(_hchA.set(P.pos.x, P.pos.y + .25, P.pos.z)), b = R.worldToLocal(_hchB.set(P.pos.x, P.pos.y + 1.7, P.pos.z)); R.getWorldQuaternion(_hchQ).invert(); _hchV.set(P.vel.x, 0, P.vel.z).applyQuaternion(_hchQ);
  const ab = _hchM.subVectors(b, a), L2 = ab.lengthSq() || 1;
  if (near) for (const C of CHC.list) { const Pt = C.p, n = Pt.length, rr = H.r + (C.rr || .02); for (let i = 1; i < n; i++) { if (!C.free && i === n - 1) continue; const p = Pt[i];
      const u = Math.max(0, Math.min(1, _hchC.subVectors(p, a).dot(ab) / L2)); _hchC.copy(a).addScaledVector(ab, u); _hchC.subVectors(p, _hchC); const d = Math.hypot(_hchC.x, _hchC.z);
      if (d < H.dmin) { H.dmin = d; H.at = [+a.x.toFixed(2), +a.y.toFixed(2), +a.z.toFixed(2), +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +_hchC.y.toFixed(2)]; } if (d < rr && Math.abs(_hchC.y) < .05 + rr) { const nx = d > 1e-4 ? _hchC.x / d : 1, nz = d > 1e-4 ? _hchC.z / d : 0, pen = Math.min(rr - d, H.step), vx = THREE.MathUtils.clamp(_hchV.x * H.push / 60, -H.step, H.step), vz = THREE.MathUtils.clamp(_hchV.z * H.push / 60, -H.step, H.step); p.x += nx * pen + vx; p.z += nz * pen + vz; H.hits++;   /* a bounded nudge a tick (frame-rate free): the verlet carries it on */ } } }
  chbChainsTick(dt, R); H.ticks++; }
// ---- (Colin on 1879: "the stand should LIGHT UP when she stands on it: glow on, maybe a slowly rotating ring") THE STAND: two rings of lit dashes on the deck top
// (the inner on the deck band, the outer on the upper tier), cyan + pink, a pulse running round each, turning slowly opposite ways; up in .35 s as she steps on,
// down in .7 s as she steps off. 2 draws (one program) only while lit; pre-compiled at the build.
const CONSTD = { k: 0, m: [], U: { uK: { value: 0 }, uT: { value: 0 } } };
function conStandBuild(G) { const c = CON.sc, y = CONTS.liftY + .014, mat = new THREE.ShaderMaterial({ uniforms: CONSTD.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float aA; attribute vec3 aCol; varying float vA; varying vec3 vC; varying vec2 vUv; void main() { vA = aA; vC = aCol; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uK, uT; varying float vA; varying vec3 vC; varying vec2 vUv; void main() { float run = .45 + .55 * pow(.5 + .5 * sin(vA * 6.2832 * 2. - uT * 2.4), 3.); vec2 q = abs(vUv - .5) * 2.; float e = 1. - smoothstep(.55, 1., max(q.x, q.y * .7)); gl_FragColor = vec4(vC * (2.2 * run * e * uK), 1.); }' });
  const ring = (r, n, w, l, colA, colB) => { const L = [], cA = new THREE.Color(colA).convertSRGBToLinear(), cB = new THREE.Color(colB).convertSRGBToLinear();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2); g.translate(0, 0, r); g.rotateY(a); const m = g.attributes.position.count, cc = i % 3 === 2 ? cB : cA, C = new Float32Array(m * 3);
      for (let k = 0; k < m; k++) C.set([cc.r, cc.g, cc.b], k * 3); g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(m).fill(i / n), 1)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 3)); L.push(g); }
    const M = new THREE.Mesh(mergeGeometries(L), mat); L.forEach(g => g.dispose()); M.position.set(c.x, y, c.z); M.frustumCulled = false; M.renderOrder = 4; G.add(M); CONSTD.m.push(M); };
  ring(conPlatW(1.02), 30, .09, .26, CONC.cyan, CONC.pink); ring(conPlatW(1.62), 44, .07, .34, CONC.pink, CONC.cyan); }
function conStandTick(dt) { const S = CONSTD; if (!S.m.length) return; const P = player, on = CON.st === 'hall' && CONTS.k < .05 && typeof P !== 'undefined' && Math.hypot(P.pos.x - CON.sc.x, P.pos.z - CON.sc.z) < conPlatW(1.8) && Math.abs(P.pos.y - CONTS.liftY - CONRISE.dy) < .3;
  S.k += ((on ? 1 : 0) - S.k) * Math.min(1, dt * (on ? 5 : 2.2)); if (S.k < .004) S.k = 0; S.U.uK.value = S.k; S.U.uT.value += dt; S.m[0].rotation.y += dt * .3; S.m[1].rotation.y -= dt * .18; for (const M of S.m) M.visible = S.k > 0; }
// ---- (Colin on 1879: "floor tiles that light up as she walks on them ... a soft glow under each step that fades behind her, in the hub palette. Instanced, one draw")
// FLOOR GLOW: ON (default) / OFF (live). Every floor cell she stands in lights: on the hub floor its own 2 m tiles (the grout grid, from the hub centre), on a raised
// deck / the set 1 m cells; the cell under her stays full, the ones behind fade out over CONTL.fade s. One InstancedMesh (CONTL.N cells, a ring buffer), one
// program (a square: a bright inner frame + a soft fill, cyan / pink by the cell's parity), drawn only while a cell is lit.
const CONTL = { on: (() => { try { return localStorage.getItem('santa.floorGlow') === 'ON'; } catch (e) { return false; } })(), N: 40, fade: 1.8, mesh: null, i: 0, cur: -1, key: '', t: 0, lastT: -99, lit: 0 };
function conTilesBuild(G) { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), N = CONTL.N; g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-99), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage)); const cA = new THREE.Color(CONC.cyan).convertSRGBToLinear(), cB = new THREE.Color(CONC.pink).convertSRGBToLinear();
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uF: { value: CONTL.fade }, uA: { value: new THREE.Vector3(cA.r, cA.g, cA.b) }, uB: { value: new THREE.Vector3(cB.r, cB.g, cB.b) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float iT; attribute float iC; uniform float uT, uF; varying vec2 vUv; varying float vK, vC; void main() { vUv = uv; float a = uT - iT; vK = a < 0. ? 0. : pow(max(0., 1. - a / uF), 1.6); vC = iC; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 uA, uB; varying vec2 vUv; varying float vK, vC; void main() { if (vK <= 0.) discard; vec2 q = abs(vUv - .5) * 2.; float m = max(q.x, q.y), fr = smoothstep(.7, .9, m) * (1. - smoothstep(.93, 1., m)), fill = (1. - m * m) * .3; gl_FragColor = vec4(mix(uA, uB, vC) * (fr * 1.5 + fill) * vK, 1.); }' });
  const M = CONTL.mesh = new THREE.InstancedMesh(g, m, N), Z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) M.setMatrixAt(i, Z); M.frustumCulled = false; M.renderOrder = 3; G.add(M); }
const _tlM = new THREE.Matrix4();
function conTilesTick(dt) { const T = CONTL, M = T.mesh; if (!M) return; T.t += dt; M.material.uniforms.uT.value = T.t; const P = player;
  if (T.on && CON.st === 'hall' && typeof P !== 'undefined' && P.grounded && !CONIN.ph) { const low = P.pos.y < .1, gs = low ? 2 : 1, ox = low ? CON.c.x : CON.sc.x, oz = low ? CON.c.z : CON.sc.z, ix = Math.floor((P.pos.x - ox) / gs), iz = Math.floor((P.pos.z - oz) / gs), key = ix + ',' + iz + ',' + gs + ',' + P.pos.y.toFixed(1);
    const A = M.geometry.attributes; if (key !== T.key) { T.key = key; T.cur = T.i; T.i = (T.i + 1) % T.N; _tlM.makeScale(gs * .96, 1, gs * .96).setPosition(ox + (ix + .5) * gs, P.pos.y + .016, oz + (iz + .5) * gs); M.setMatrixAt(T.cur, _tlM); M.instanceMatrix.needsUpdate = true;
      A.iC.setX(T.cur, (ix + iz) & 1); A.iC.needsUpdate = true; T.lit++; }
    A.iT.setX(T.cur, T.t); A.iT.needsUpdate = true; T.lastT = T.t; } else T.key = '';
  M.visible = T.t - T.lastT < T.fade + .1; }
// ---- (Colin on 1882: "the stage she starts on is several platforms ... when she's on it or walks up close they LIGHT UP and RISE slightly, each piece at its own
// rate and delay, so it ripples up mechanically; when she walks away they LOWER back, each at its own rate; colliders ride; quiet hydraulic hiss / clunk") STAGE
// RISE: ON (default) / OFF (reloads). The hub's chamber build hands its DECK + PLATFORM hard-surface pieces to conPlatGrow (08e's layer hook) instead of the merge;
// conStageRiseBuild sorts them into PIECES by where they stand (the deck core + shaft, the 12 upper-tier blocks, the buttresses / posts, the 16 outer-ring slots, the
// base band, the skirt that stays) and (conStageRiseBuild) draws them as ONE mesh (the chamber's hard material + a piece id: uRise[] lifts each, uRL[] lights each: 1 draw, 1 program).
// conStageRiseTick: near (CONRISE.near m) -> up, far (CONRISE.far m) -> down; per piece a delay (rippling round from the front going up, from the back coming down) + its
// own duration, up with a small mechanical overshoot; every few pieces a quiet hiss as it sets off + a clunk as it stops. The deck colliders, the ledges round
// it, the steps + the stand rings ride with it. Held down through the title-pose entry + the set fold.
const CONRISE = { tight: (() => { try { return localStorage.getItem('santa.riseTight') !== 'OFF'; } catch (e) { return true; } })(), boot: 0, on: (() => { try { return localStorage.getItem('santa.stageRise2') !== 'OFF'; } catch (e) { return true; } })(), geos: [], P: [], mesh: null, want: 0, t: 9, near: 5.4, far: 7.2, litK: 1, dy: 0, out: 0, n: 0, snd: 0, err: null,
  U: { uRise: { value: new Array(40).fill(0) }, uRL: { value: new Array(40).fill(0) } } };
function conStageRiseBuild(R) { const G = CONRISE.geos; CONRISE.geos = []; if (!G.length) return; const P = CONRISE.P, keyOf = new Map(), Bx = new THREE.Box3(), V = new THREE.Vector3(), out = [], D = CHB.DECK, rng = conRng(53);
  const piece = (key, H, a, band) => { if (!keyOf.has(key)) { if (P.length >= 40) return 0; keyOf.set(key, P.length); P.push({ key, H, a, band, v: 0, from: 0, d: 0, dur: .6, j: rng(), st: 0 }); } return keyOf.get(key); };
  piece('core', .4, 0, 'core'); piece('skirt', 0, 0, 'skirt');
  for (const [nm, g0] of G) { const g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); Bx.setFromBufferAttribute(g.attributes.position); Bx.getCenter(V); const sx = Bx.max.x - Bx.min.x, sz = Bx.max.z - Bx.min.z, r = Math.hypot(V.x, V.z), a = Math.atan2(V.x, V.z);
    let id; if (nm === 'deck') id = 0;
    else if (sx > 2.5 && sz > 2.5) id = Bx.max.y < .1 ? 1 : (Bx.min.y < -.05 || Math.abs(Bx.max.y - D) < .07) ? 0 : piece('base', .26, 0, 'base');   /* a band: the skirt stays; the shaft / deck-height band = the core; the base tier's top */
    else if (r < .95) id = 0;
    else { const band = r < conPlatR(1.7) ? 'U' : r < conPlatR(2.05) ? 'B' : 'O', N = band === 'U' ? 12 : band === 'B' ? 8 : 16, bk = ((Math.round(a / (Math.PI * 2 / N)) % N) + N) % N; id = piece(band + bk, band === 'O' ? .28 : .4, bk * Math.PI * 2 / N, band); }
    g.setAttribute('aPc', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(id), 1)); out.push(g); }
  const geo = mergeGeometries(out, false); out.forEach(g => g.dispose()); if (!geo) throw new Error('stage rise: the pieces did not merge');
  const base = chbMats().hard, m = base.clone(), U = CONRISE.U; m.onBeforeCompile = (sh, rr) => { base.onBeforeCompile(sh, rr); sh.uniforms.uRise = U.uRise; sh.uniforms.uRL = U.uRL;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPc; uniform float uRise[40]; uniform float uRL[40]; varying float vRL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ int pc = int(aPc + .5); transformed.y += uRise[pc] + aPc * .0005; vRL = uRL[pc]; }');   /* (z-fight) the pieces' coplanar overlaps: .5 mm per piece apart */
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRL;').replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * (1. + vRL * .7) + vec3(.008, .04, .06) * vRL;   /* LIT as it rises: its own lights + panels brighter, a faint cyan */\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'chbrise';
  { const Pp = geo.attributes.position; let mr = 0; for (let i = 0; i < Pp.count; i++) mr = Math.max(mr, Math.hypot(Pp.getX(i), Pp.getZ(i))); CONRISE.footL = mr; }   /* (1915) the stage's footprint (chamber-local) */
  const M = CONRISE.mesh = new THREE.Mesh(geo, m); M.name = 'chb.rise'; geo.computeBoundingSphere(); geo.boundingSphere.radius += .6; M.frustumCulled = true; R.add(M); CONRISE.n = P.length; }
function conStageRiseTick(dt) { const Rz = CONRISE, P = Rz.P; if (!Rz.mesh || !P.length) return; const T = CONTS, pl = player;
  if (T.k > 0) { if (Rz.dy || Rz.out) { for (const p of P) p.v = p.from = 0; Rz.want = 0; Rz.t = 9; } }   /* the fold owns the set: down at once (it is already sinking) */
  else { const d = typeof pl !== 'undefined' ? Math.hypot(pl.pos.x - CON.sc.x, pl.pos.z - CON.sc.z) : 99, ok = Rz.on && CON.st === 'hall' && !T.want && !CONIN.ph && !(typeof CONSW !== 'undefined' && CONSW.holdRise);
    let w; if (Rz.tight) { const fR = (Rz.footL || 3.3) * CONBIG.S;   /* (Colin on 1915, STAGE RISE TIGHT) ON the deck -> a .3 s BOOT (its lights flicker on) -> it LIFTS; off its footprint (+.5 m) -> down at once */
      const dR = conPlatW(1.72), onTop = Math.abs(pl.pos.y - (CONTS.liftY + Rz.dy)) < .35;   /* (Colin on 1924: it rose from proximity) only ON the deck top: within its radius, feet on it */
      Rz.dIn = d < dR && onTop; if (!ok || d > dR + .3) { w = 0; Rz.boot = 0; } else if (Rz.want) w = 1; else if (Rz.dIn) { if (!Rz.boot) { Rz.boot = 1e-4; try { sfxSet('imp_metal', .12, 1.3, 1.5); } catch (e) {} conTone('square', 110, 220, .3, .05, 1600); } Rz.boot += dt; w = Rz.boot >= .3 ? 1 : 0; if (w) Rz.boot = 0; } else { w = 0; Rz.boot = 0; } }
    else w = !ok ? 0 : d < Rz.near ? 1 : d > Rz.far ? 0 : Rz.want;
    if (w !== Rz.want) { if (T.k === 0 && MECH.g.lift) { try { (w ? SFX.mech.liftUp : SFX.mech.liftDown)(1.3, .45); } catch (e) {} } /* (2015) the stage rising / lowering under her */ Rz.want = w; Rz.t = 0; for (const p of P) { p.from = p.v; p.st = 0; const fr = Math.abs(Math.atan2(Math.sin(p.a), Math.cos(p.a))) / Math.PI;   /* 0 = the front (the gate side), 1 = the back */
        if (w) { p.d = p.band === 'core' ? .12 : p.band === 'U' ? .2 + fr * .3 + p.j * .1 : p.band === 'B' ? .28 + fr * .35 : p.band === 'base' ? .3 : .02 + fr * .55 + p.j * .12; p.dur = .42 + p.j * .3 + (p.band === 'core' ? .25 : 0); }
        else { p.d = p.band === 'core' ? .45 : p.band === 'U' ? .3 + (1 - fr) * .25 + p.j * .1 : .05 + (1 - fr) * .5 + p.j * .15; p.dur = .5 + p.j * .35; } } }
    if (!Rz.freeze) Rz.t += dt; }
  const up = Rz.want === 1, eB = x => { const s = 1.6, y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; }, eIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  let so = 0, no = 0; P.forEach((p, i) => { const x = Math.max(0, Math.min(1, (Rz.t - p.d) / p.dur)), to = Rz.want; if (Rz.t < 9) p.v = p.from + (to - p.from) * (up ? eB(x) : eIO(x));
    if (T.k === 0 && Rz.t < 9 && p.H > 0) { if (p.st === 0 && x > 0) { p.st = 1; if (i % 4 === 0 && Rz.snd < 6) { Rz.snd++; try { sfxSet('whoosh', .07, up ? .5 : .42, up ? .6 : .5); } catch (e) {} } } if (p.st === 1 && x >= 1) { p.st = 2; if (i % 4 === 0) { try { sfxSet('imp_metal', .08, .55, .7); } catch (e) {} conClicks(1, 30, .05, 1100); } } }
    Rz.U.uRise.value[i] = p.H * p.v; Rz.U.uRL.value[i] = Math.max(Math.max(0, Math.min(1, p.v)), Rz.boot ? (Math.sin(CON.t * 47 + p.j * 31) > .1 - Rz.boot * 2 ? .9 : 0) : 0) * Rz.litK;   /* the BOOT flicker */ if (p.band === 'O') { so += p.v; no++; } });
  if (Rz.t > 3) Rz.snd = 0;
  const core = P[0].v; Rz.dy = P[0].H * core; Rz.out = no ? .28 * so / no : 0;
  if (T.k === 0) { const sq = 1 + .62 * Math.max(0, Math.min(1.1, core)), Pt = T.parts || {}; if (Pt.steps) Pt.steps.scale.y = sq;
    const rr = conPlatW(3.1);
    for (const C of T.cols || []) { const b = C.b; if (b.part === 'deck') b.y1 = C.y1 + Rz.dy; else if (b.part === 'steps') b.y1 = C.y0 + (C.y1 - C.y0) * sq; else if (b.part === 'chamber' && C.y1 < 1.2 && Math.hypot(b.x - CON.sc.x, b.z - CON.sc.z) < rr) b.y1 = C.y1 + Rz.out; }
    for (const M of CONSTD.m) M.position.y = CONTS.liftY + .014 + Rz.dy; } }
// ---- (Colin's refs images/reference/construct/stage_backdrop_ref_1/_2: "this kind of cyberpunk thing with the screens ... technology, doesn't need to be TVs")
// STAGE BACKDROP: SCREENS (default) / OFF (reloads). The chamber's dark back wall (behind her from the title / STAGE camera) becomes a cramped DEN: a deep wall of
// stacked monitors + tech boxes at angles (three depth layers: the back wall stack up to ~10 m, a mid layer of big tilted screens leaning in, low racks / amps /
// small screens either side + a DESK behind her with keyboards and three little monitors), static CABLE bundles hanging from the top + hoses on the floor, three
// directed LAMPS (a desk lamp, a clamp lamp, a hanging shade: lit heads + light cones; they + a cyan screen wash light the chamber's own surfaces through its 4
// fill lights, CHB.U.uLP / uLC, set per frame in view space). All in the chamber root's own space (it folds / sinks with the set; low pieces are colliders tagged
// 'chamber'). Draws: the bodies + cables + lamp heads (the hall material: 1), the SCREEN faces (one shader: scrolling code, graphs, glitch noise, equalizer bars,
// two hero cards; scanlines + vignette; hub palette + terminal green: 1), the lamp cones (1). Programs: +2. One 512 canvas for the two cards.
const CONBD = { on: (() => { try { return localStorage.getItem('santa.stageBackdrop') !== 'OFF'; } catch (e) { return true; } })(), n: 0, scr: 0, draws: 0, lamps: [], wash: null, U: { uT: { value: 0 }, uK: { value: 1 }, uCard: { value: null }, uSign: { value: null } }, err: null };
function conBackdropBuild(R) { if (!CONBD.on || !R) return; { conBackdropDen(R, CONBD.mode === 'SPREAD'); try { conHubScreens(CON.g); } catch (e) { console.warn('hub screens', e); CONBD.err = String(e && e.message || e); } } }
function conBackdropDen(R, small) { const rng = conRng(404), L = [], S = [], F0 = { x: 0, z: 0, ry: 0 }, CY = 0x3fe8ff, PK = 0xff3fb8, AM = 0xffa63a, GR = 0x46ff7a;
  const pal = [GR, CY, CY, PK, AM, GR, 0xb48cff], cas = [0x2a2830, 0x34303a, 0x3e3a46, 0x22202a, 0x7a7266, 0x6a6458, 0x4a4450], cols = [], R0 = R.position.clone(), V = new THREE.Vector3();
  const Mm = new THREE.Matrix4(), E = new THREE.Euler();
  /* a monitor: body (w h d) + its screen face (kind k), rotation rx ry, local position x y z (bottom-centre y); low ones are colliders */
  const mon = (x, y, z, w, h, d, rx, ry, k, beige) => { const col = beige ? cas[4 + Math.floor(rng() * 2)] : cas[Math.floor(rng() * 4)], cy = y + h / 2;
    conBlk(L, F0, w, h, d, x, cy, z, col, { rx, ry, ch: Math.min(.06, h * .08) });
    { const g = new THREE.BoxGeometry(.06, .04, .02); g.translate(w / 2 - .12, -h / 2 + .07, d / 2 + .012); g.applyMatrix4(Mm.makeRotationFromEuler(E.set(rx, ry, 0))); g.translate(x, cy, z); conGlowGeo(L, g, pal[Math.floor(rng() * pal.length)]); }   /* a power LED */
    const sw = w * (beige ? .74 : .86), sh = h * (beige ? .72 : .8), g = new THREE.PlaneGeometry(sw, sh); g.translate(beige ? -w * .08 : 0, beige ? h * .04 : 0, d / 2 + .025); g.applyMatrix4(Mm.makeRotationFromEuler(E.set(rx, ry, 0))); g.translate(x, cy, z);
    const n = g.attributes.position.count, c = new THREE.Color(pal[Math.floor(rng() * pal.length)]).convertSRGBToLinear(), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(rng() * 10), 1)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); S.push(g); CONBD.scr++;
    if (y < 1.9) cols.push([x, z, w, d, ry, y, y + h]); };
  const kindOf = () => conScrKind(rng);
  // LAYER A: the back wall stack (local z ~ -7.2), columns across x -8.7 .. 8.7, up to ~10 m; behind the desk it starts higher
  if (small) { for (const cx of [-.95, .95]) { let y = 2.3; for (let r = 0; r < 3; r++) { const h = .85 + rng() * .35; mon(cx + (rng() - .5) * .1, y, -7.1 + rng() * .2, 1.75 + rng() * .15, h, .55, (rng() - .5) * .1 - .05, -cx * .08, r === 1 ? 0 : conScrKind(rng), rng() < .3); y += h + .06; } } }   /* (SPREAD) the stack behind the desk */
  else for (let x = -8.7; x < 8.7;) { const cw = 1.15 + rng() * 1.1, cx = x + cw / 2; let y = Math.abs(cx) < 2.4 ? 2.3 : 0;
    while (y < 9.6) { const h = .8 + rng() * .9, w = cw * (.84 + rng() * .14), bg = rng() < .28; mon(cx + (rng() - .5) * .12, y, -7.15 + rng() * .25, w, h, .5 + rng() * .5, (rng() - .5) * .12 - .04, (rng() - .5) * .2, kindOf(), bg); y += h + .04 + rng() * .1; }
    conBlk(L, F0, .08, 10.2, .08, x + .02, 5.1, -6.75, 0x1c1a22, { ch: .01 }); x += cw + .03; }   /* + a rack post between columns */
  if (!small) for (const y of [2.25, 4.6, 7.0, 9.4]) conBlk(L, F0, 17.6, .08, .5, 0, y, -6.85, 0x2a2630, { ch: .01 });   /* shelf rails */
  // LAYER B: big screens leaning in over her, at angles (local z ~ -6.1); two show the hero cards
  let hk = 0; for (const [x, y, w, h] of small ? [[-3.6, 3.7, 2.0, 1.3], [3.7, 4.0, 2.1, 1.35]] : [[-5.6, 4.4, 2.3, 1.5], [5.4, 4.9, 2.5, 1.6], [-3.2, 6.9, 2.0, 1.3], [3.4, 7.2, 2.1, 1.35], [-7.2, 1.9, 1.6, 1.1], [7.1, 2.3, 1.7, 1.15], [0, 8.6, 2.6, 1.4], [-1.9, 3.9, 1.5, 1.0], [2.1, 3.7, 1.5, 1.0]]) {
    const k = small || (Math.abs(x) > 4 && Math.abs(x) < 6 && hk < 2) ? (hk++, 3) : kindOf(); mon(x, y, -6.05 + rng() * .3, w, h, .7, -(y - 3.4) * .05, -x * .045, k, false); }
  // LAYER C: low tech stacks either side (racks, amps, speakers, small screens), the DESK behind her (keyboards + three small monitors)
  for (const sd of [-1, 1]) { let y = 0; for (let i = 0; i < (small ? 1 : 4); i++) { const w = 1.0 + rng() * .8, h = .45 + rng() * .45, x = sd * (4.2 + rng() * 2.2);
      conBlk(L, F0, w, h, .8, x, y + h / 2, -5.4, cas[Math.floor(rng() * 7)], { ch: .04, ry: (rng() - .5) * .2 }); for (let k = 0; k < 3; k++) conGlow(L, F0, .08, .03, .02, x - w / 2 + .15 + k * .12, y + h - .08, -5.0 + .01, pal[(k + i) % pal.length], 1.8);
      conBlk(L, F0, w * .8, .04, .02, x, y + h * .4, -5.0, 0x0e0c12, { ch: .005 }); cols.push([x, -5.4, w, .8, 0, y, y + h]); y += h + .02; }
    mon(sd * 5.3, y, -5.5, 1.1, .8, .55, -.05, -sd * .25, kindOf(), true); if (small) continue;
    conBlk(L, F0, .9, 1.7, .8, sd * 8.3, .85, -5.6, 0x1e1c24, { ch: .05 }); for (let k = 0; k < 2; k++) { conBlk(L, F0, .62, .62, .04, sd * 8.3, .55 + k * .75, -5.19, 0x121016, { ch: .02 }); conBlk(L, F0, .3, .3, .05, sd * 8.3, .55 + k * .75, -5.17, 0x3a3640, { ch: .02 }); } cols.push([sd * 8.3, -5.6, .9, .8, 0, 0, 1.7]); }   /* speakers */
  conBlk(L, F0, 3.8, .08, .95, 0, .8, -5.2, 0x3a2c22, { ch: .02 }); for (const sx of [-1.75, 1.75]) conBlk(L, F0, .08, .76, .85, sx, .38, -5.2, 0x2a2630, { ch: .01 }); cols.push([0, -5.2, 3.8, .95, 0, 0, .84]);   /* the desk */
  for (const [x, w] of [[-.9, .9], [.6, 1.1]]) { conBlk(L, F0, w, .04, .3, x, .86, -4.95, 0x2a2830, { ch: .01 }); for (let k = 0; k < 10; k++) conBlk(L, F0, w / 12, .02, .07, x - w / 2 + (k + 1) * w / 11, .885, -4.92 - (k % 3) * .08, 0x55505e, { ch: .004 }); }   /* keyboards */
  for (const [x, w, ry] of [[-1.3, .8, .25], [0, 1.0, 0], [1.35, .8, -.25]]) mon(x, .84, -5.45, w, .62, .45, -.05, ry, kindOf(), x === 0);
  // CABLES: bundles hanging from the top between the columns, a few draped low, hoses across the floor
  for (let i = 0; i < (small ? 6 : 16); i++) { const x0 = small ? -2.6 + i * 1.05 : -8 + i * 1.07 + (rng() - .5) * .4, z0 = -6.55 - rng() * .4, y0 = 10.6, x1 = x0 + (rng() - .5) * 2.4, y1 = 5.5 + rng() * 3.5, pts = []; for (let s = 0; s <= 6; s++) { const u = s / 6; pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * (.6 + rng() * .4), z0 + .3 * Math.sin(u * 3))); }
    conTube(L, pts, .025 + rng() * .025, i % 5 === 0 ? 0x5a2a4a : 0x1a181e); if (i % 3 === 0) conTube(L, pts.map(p => p.clone().add(V.set(.07, -.04, .05))), .02, 0x22202a); }
  for (let i = 0; i < (small ? 2 : 6); i++) { const sd = i % 2 ? 1 : -1, x0 = sd * (2.2 + rng() * 5), pts = []; for (let s = 0; s <= 5; s++) { const u = s / 5; pts.push(new THREE.Vector3(x0 + (sd * -1) * u * (1.5 + rng()), .05, -5.0 + u * 1.6 + (rng() - .5) * .3)); } conTube(L, pts, .045, i % 3 ? 0x1a181e : 0x3a2a44); }
  // LAMPS: [head position, aim target, colour] -- a desk lamp (left), a clamp lamp on the right stack, a hanging shade over the desk
  const lamps = [[[-1.65, 1.55, -5.25], [-.6, .85, -4.9], AM], [[4.6, 3.5, -5.2], [3.2, .2, -3.6], AM], [[.4, 4.6, -4.6], [.2, .86, -5.0], 0xffd29a]].filter((q, i) => !small || i !== 1);
  const cg = [], up = new THREE.Vector3(0, 1, 0);
  for (const [p, t, c] of lamps) { const P = new THREE.Vector3(...p), T = new THREE.Vector3(...t), dir = T.clone().sub(P), len = dir.length(); dir.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    { const g = new THREE.CylinderGeometry(.09, .2, .26, 10, 1, true); g.applyQuaternion(q); g.translate(P.x, P.y, P.z); conGlowGeo(L, g, 0x3a3640, 0); } { const g = new THREE.CircleGeometry(.17, 10).rotateX(Math.PI / 2); g.translate(0, -.13, 0); g.applyQuaternion(q); g.translate(P.x, P.y, P.z); conGlowGeo(L, g, c, 2.4); }
    if (p[1] > 4) conTube(L, [P.clone().add(V.set(0, .1, 0)), P.clone().add(V.set(0, 3, 0)), P.clone().add(V.set(0, 6, 0))], .015, 0x1a181e); else conTube(L, [P.clone(), P.clone().add(V.set(.15, -.4, -.1)), new THREE.Vector3(P.x + .2, p[1] > 2 ? 3.2 : .86, P.z - .2)], .03, 0x2a2630);
    const g = new THREE.ConeGeometry(Math.min(1.6, len * .42), len, 18, 1, true).translate(0, -len / 2 - .12, 0); g.applyQuaternion(q); g.translate(P.x, P.y, P.z); const n = g.attributes.position.count, cc = new THREE.Color(c).convertSRGBToLinear(), C = new Float32Array(n * 3), Y = new Float32Array(n);
    const pos = g.attributes.position; for (let i = 0; i < n; i++) { C.set([cc.r, cc.g, cc.b], i * 3); V.set(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(P); Y[i] = Math.min(1, V.length() / (len + .2)); } g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aY', new THREE.BufferAttribute(Y, 1)); cg.push(g);
    CONBD.lamps.push({ P, c: new THREE.Color(c).convertSRGBToLinear() }); }
  // the meshes (children of the chamber root: they fold / sink with it)
  const body = new THREE.Mesh(conMerge(L), CON.hall ? CON.hall.material : conMat()); body.name = 'stage.backdrop'; body.frustumCulled = false; R.add(body);
  const sm = conScrMat();
  const sg = mergeGeometries(S); S.forEach(g => g.dispose()); const sc = new THREE.Mesh(sg, sm); sc.name = 'stage.screens'; sc.frustumCulled = false; R.add(sc);
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false, uniforms: { uK: CONBD.U.uK },
    vertexShader: 'attribute vec3 aC; attribute float aY; varying vec3 vC; varying float vY, vF; void main() { vC = aC; vY = aY; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uK; varying vec3 vC; varying float vY, vF; void main() { float a = pow(clamp(1. - vY, 0., 1.), 1.5) * smoothstep(0., .06, vY) * pow(vF, 1.4) * .5 * uK; gl_FragColor = vec4(vC * a, a); }' });
  const cgm = mergeGeometries(cg); cg.forEach(g => g.dispose()); const cones = new THREE.Mesh(cgm, cm); cones.name = 'stage.lampcones'; cones.renderOrder = 6; cones.frustumCulled = false; R.add(cones);
  CONBD.wash = new THREE.Vector3(0, 4.2, -5.2); CONBD.n = 3; CONBD.meshes = [body, sc, cones];
  // colliders (world space: the root turns pi), tagged 'chamber' (off while the set folds)
  R.updateMatrixWorld(true); const cs = Math.cos(R.rotation.y), sn = Math.sin(R.rotation.y);
  for (const [x, z, w, d, ry, y0, y1] of cols) { const wx = R0.x + cs * x + sn * z, wz = R0.z - sn * x + cs * z, a = ry + R.rotation.y; const b = { x: wx, z: wz, c: Math.cos(a), s: Math.sin(a), hx: w / 2, hz: d / 2, y0: R0.y + y0, y1: R0.y + y1, part: 'chamber' }; CON.boxes.push(b); (CONTS.cols || (CONTS.cols = [])).push({ b, y0: b.y0, y1: b.y1 }); }
  // the two hero cards for the screens (one 512 canvas: two cards side by side)
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 456; const g = cv.getContext('2d'); g.fillStyle = '#100c18'; g.fillRect(0, 0, 512, 456); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; CONBD.U.uCard.value = tex;
    const ids = (typeof PLOAD !== 'undefined' && PLOAD.cards) ? PLOAD.cards : []; [ids[2], ids[5]].forEach((id, i) => { if (!id) return; const im = new Image(); im.onload = () => { try { g.drawImage(im, i * 256, 0, 256, 456); tex.needsUpdate = true; } catch (e) {} }; im.src = './images/ui/hero_load/' + id + '.webp'; }); } }
function conGlowGeo(L, g, col, glow = 1.8) { if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } if (g.attributes.uv) g.deleteAttribute('uv'); const n = g.attributes.position.count, C = new Float32Array(n * 3); _cC.setHex(col).convertSRGBToLinear(); for (let i = 0; i < n; i++) C.set([_cC.r, _cC.g, _cC.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1)); g.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); L.push(g); }
// ---- (Colin on the 1885 den: "super cool, but a lot more screens than I was envisioning ... the phone kinda heats up") HUB SCREENS: SPREAD (default) / DEN (1885)
// / OFF (reloads). SPREAD: the stage keeps a SMALL cluster (the desk + its three monitors, a 2 x 3 stack behind it, the two leaning hero-card screens, a low rack
// each side: 13 screens, 2 lamps) and the rest of the hub gets four small CLUSTERS, freestanding (clear of the walls the look worker dresses): a four-way screen
// hung from the rafters over the path to the portal, a trio on a bar hung over the west side, a kiosk (rack + screens) beside the east doorway and one beside the
// west doorway, each turned to the hub centre: 15 screens. Each hub cluster is ONE draw (its casings drawn by the screen shader itself: dark, normal-shaded),
// frustum-culled on its own; the screen content steps at 10 Hz and FREEZES beyond 32 m (one shared program for every screen). 28 screens in all (DEN: 83).
CONBD.mode = (() => { try { const v = localStorage.getItem('santa.hubScreens'); if (v === 'DEN' || v === 'OFF' || v === 'SPREAD') return v; return localStorage.getItem('santa.stageBackdrop') === 'OFF' ? 'OFF' : 'DEN'; } catch (e) { return 'DEN'; } })();   /* (after 1889: measured cheap merged -> the full DEN is the default again; SPREAD = the small stage cluster) */
CONBD.on = CONBD.mode !== 'OFF'; CONBD.hub = [];
function conScrMat() { if (CONBD.mat) return CONBD.mat; return CONBD.mat = new THREE.ShaderMaterial({ uniforms: CONBD.U, toneMapped: false,
    vertexShader: 'attribute float aK; attribute float aS; attribute vec3 aC; varying vec2 vUv; varying float vK, vS; varying vec3 vC, vN, vW; void main() { vUv = uv; vK = aK; vS = aS; vC = aC; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uK; uniform sampler2D uCard, uSign; varying vec2 vUv; varying float vK, vS; varying vec3 vC, vN, vW;
      float h1(float n) { return fract(sin(n * 91.345) * 43758.545); } float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.545); }
      void main() { if (vK > 5.5 && vK < 6.5) { vec3 sg = texture2D(uSign, vUv).rgb; gl_FragColor = vec4(sg * (1.05 + .08 * sin(uT * 2.7 + vS * 3.)) * uK, 1.); return; }   /* (districts) a sign / banner / holo from the atlas */
        if (vK > 8.5) { float l = .16 + .6 * max(dot(normalize(vN), vec3(.32, .82, .47)), 0.) + .12 * max(-normalize(vN).y, 0.); gl_FragColor = vec4(vC * l * .55 * uK, 1.); return; }   /* a casing (hub clusters) */
        vec2 uv = vUv; float dc = distance(cameraPosition, vW), t = (dc > 32. ? floor(uT * .25) * 4. : floor(uT * 10.) * .1) + vS * 17.; vec3 c = vec3(0.);   /* 10 Hz steps; frozen far away */
        if (vK < .5) { float y = uv.y * 16. + t * 1.3, r = floor(y), f = fract(y), ind = floor(h1(r * 3. + vS) * 4.) * .06, len = .12 + .75 * h1(r + vS * 31.);
          float on = step(.22, f) * step(f, .78) * step(.05 + ind, uv.x) * step(uv.x, .05 + ind + len) * step(.12, h1(r + 7. + vS)) * step(.3, h2(vec2(floor(uv.x * 46.), r + vS)));
          c = vC * (on * 1.2 + .05); if (h1(r + floor(t * .5)) > .93) c = mix(c, vec3(1., .35, .7) * on, .8); }
        else if (vK < 1.5) { float g = step(.965, fract(uv.x * 8.)) + step(.955, fract(uv.y * 6.)), x = uv.x * 6. + t * .7, yv = .55 + .22 * sin(x * 1.7 + vS) + .1 * sin(x * 4.3 + vS * 2.) + .05 * sin(x * 11.);
          float line = 1. - smoothstep(0., .03, abs(uv.y - yv)), bars = step(uv.y, .08 + .2 * h1(floor(uv.x * 24.) + floor(t * 2.))) * step(fract(uv.x * 24.), .7); c = vC * (g * .16 + line * 1.4 + bars * .55 + .04); }
        else if (vK < 2.5) { vec2 b = floor(uv * vec2(14., 10.)); float n = h2(b + floor(t * 7.) * vec2(1.3, 2.1)), tear = step(.92, h1(floor(uv.y * 34.) + floor(t * 9.)));
          c = mix(vC, vec3(1., .25, .75), step(.62, n)) * n * .75 * (.55 + tear) + vec3(.8) * tear * .12; }
        else if (vK < 3.5) { vec2 q = vec2(uv.x * .5 + (vS > 5. ? .5 : 0.), uv.y); q.x += (h1(floor(uv.y * 40.) + floor(t * 4.)) > .96 ? .01 : 0.); c = texture2D(uCard, q).rgb * 1.05; }
        else if (vK < 4.5) { float bx = floor(uv.x * 18.), hgt = .12 + .78 * abs(sin(t * 2.2 + bx * .7 + vS)) * (.4 + .6 * h1(bx + floor(t * 3.))); c = vC * step(uv.y, hgt) * step(.18, fract(uv.x * 18.)) * (1.25 - uv.y * .6) + vC * .03; }
        else { vec3 wall = vS > 5. ? vec3(.12, .4, .52) : vec3(.6, .34, .16); c = wall * (.32 + .55 * uv.y) + wall * step(.955, fract(uv.y * 3.)) * .7;   /* (districts) a lit ROOM behind glass */
          float px = fract(t * .035 + vS * .13) * 1.5 - .25, fig = step(abs(uv.x - px), .045) * step(uv.y, .56) * step(.06, uv.y) + step(length(vec2((uv.x - px) * 1.6, uv.y - .64)), .055); c *= 1. - .85 * clamp(fig, 0., 1.);
          c = mix(c, vec3(.03), clamp(step(.975, fract(uv.x * 3.)) + step(.97, fract(uv.y * 2.)), 0., 1.)) * 1.3; }
        float scan = .8 + .2 * sin(uv.y * 260. + t * 4.); vec2 e = abs(uv - .5) * 2.; float vig = 1. - pow(max(e.x, e.y), 7.); float fl = .92 + .08 * step(.97, h1(floor(t * 12.) + vS));
        gl_FragColor = vec4((c * scan * vig * fl + vC * .025) * uK, 1.); }` }); }
/* a screen face / a casing box into a geometry list (aK kind: 0 code, 1 graph, 2 noise, 3 hero card, 4 bars, 9 casing), placed by matrix M */
function conScrAttr(g, k, s, col) { const n = g.attributes.position.count, c = new THREE.Color(col).convertSRGBToLinear(), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(s), 1)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; }
const CONSP = [0x46ff7a, 0x3fe8ff, 0x3fe8ff, 0xff3fb8, 0xffa63a, 0x46ff7a, 0xb48cff], CONSCAS = [0x2a2830, 0x34303a, 0x3e3a46, 0x22202a, 0x5a544c];
function conScrUnit(L, M, w, h, d, k, rng) { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.applyMatrix4(M); L.push(conScrAttr(b, 9, 0, CONSCAS[Math.floor(rng() * CONSCAS.length)]));
  const p = new THREE.PlaneGeometry(w * .86, h * .8).translate(0, 0, d / 2 + .025).toNonIndexed();   /* (1915 z-fight: 2.5 cm proud of the casing) */ p.applyMatrix4(M); L.push(conScrAttr(p, k, rng() * 10, CONSP[Math.floor(rng() * CONSP.length)])); CONBD.scr++; }
function conScrKind(rng) { const r = rng(); return r < .4 ? 0 : r < .62 ? 1 : r < .8 ? 2 : 4; }
/* the four hub clusters (world space, each ONE mesh in the hall group) */
function conHubScreens(G) { const c = CON.c, rng = conRng(808), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), mk = [];
  const at = (x, y, z, ry, rx = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')), S1);
  const cable = (L, a, b) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .5).add(new THREE.Vector3(.05, -.15, 0)), b]), 8, .022, 5, false).toNonIndexed(); L.push(conScrAttr(g, 9, 0, 0x1a181e)); };
  const face = (x, z) => Math.atan2(c.x - x, c.z - z);   /* the yaw that turns +z toward the hub centre */
  // 1) the FOUR-WAY hung from the rafters over the path to the portal (not with the DEST SCREEN: it hangs there)
  if (!CONDSC.on) { const L = [], x = c.x, y = 9.8, z = c.z - 9; at(x, y, z, 0); const b = new THREE.BoxGeometry(.8, 1.9, .8).toNonIndexed(); b.applyMatrix4(M); L.push(conScrAttr(b, 9, 0, 0x2a2830));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; conScrUnit(L, at(x + Math.sin(a) * .95, y, z + Math.cos(a) * .95, a, .14), 2.6, 1.6, .6, conScrKind(rng), rng); }
    for (const [ox, oz] of [[-.2, -.2], [.2, .2]]) cable(L, new THREE.Vector3(x + ox, y + .9, z + oz), new THREE.Vector3(x + ox, 28.4, z + oz)); mk.push(L); }
  // 2) the TRIO on a bar hung over the west side, angled to the centre
  { const L = [], x = c.x - 16.5, y = 6.6, z = c.z + 9.5, ry = face(x, z);   /* (visscan 1938: 46 % seen, a 54 deg look-up from the west court) lower + further out */ at(x, y + 1.1, z, ry); const b = new THREE.BoxGeometry(7.6, .16, .18).toNonIndexed(); b.applyMatrix4(M); L.push(conScrAttr(b, 9, 0, 0x3a3640));
    for (let i = -1; i <= 1; i++) { const lx = i * 2.55, wx = x + Math.cos(ry) * lx, wz = z - Math.sin(ry) * lx; conScrUnit(L, at(wx, y, wz, ry - i * .22, .1), 2.3, 1.45, .6, conScrKind(rng), rng); }
    for (const sd of [-1, 1]) { const wx = x + Math.cos(ry) * sd * 3.5, wz = z - Math.sin(ry) * sd * 3.5; cable(L, new THREE.Vector3(wx, y + 1.15, wz), new THREE.Vector3(wx, 28.4, wz)); } mk.push(L); }
  // 3 + 4) the KIOSKS beside the east + west doorways: a rack, three screens stacked + angled, a small one on top; solid
  for (const [x0, z0] of [[20.5, 9.8], [-20.5, -9.8]]) { const L = [], x = c.x + x0, z = c.z + z0, ry = face(x, z), KY = 1.4, F = (lx, y, lz, a = 0, rx = 0) => at(x + Math.cos(ry) * lx + Math.sin(ry) * lz, y + KY, z - Math.sin(ry) * lx + Math.cos(ry) * lz, ry + a, rx);   /* (visscan: the core's rim hid them across the court) up 1.4 m on a base */
    { const b = new THREE.BoxGeometry(2.6, KY, 1.2).toNonIndexed(); b.applyMatrix4(at(x, KY / 2, z, ry)); L.push(conScrAttr(b, 9, 0, 0x2a2830)); }
    { const b = new THREE.BoxGeometry(2.4, 1.1, 1.0).toNonIndexed(); b.applyMatrix4(F(0, .55, 0)); L.push(conScrAttr(b, 9, 0, 0x22202a)); for (let k = 0; k < 4; k++) { const g = new THREE.BoxGeometry(.07, .03, .02).toNonIndexed(); g.applyMatrix4(F(-.6 + k * .14, .95, .46)); L.push(conScrAttr(g, 4, rng() * 10, CONSP[k % CONSP.length])); } }
    conScrUnit(L, F(-.62, 1.65, .1, .18, -.06), 1.4, 1.05, .55, conScrKind(rng), rng); conScrUnit(L, F(.7, 1.7, .05, -.2, -.06), 1.5, 1.1, .55, conScrKind(rng), rng); conScrUnit(L, F(0, 2.85, -.05, 0, -.12), 2.0, 1.25, .6, conScrKind(rng), rng); conScrUnit(L, F(.7, 3.8, -.1, -.15, -.2), 1.0, .7, .4, conScrKind(rng), rng);
    CON.boxes.push({ x, z, c: Math.cos(ry), s: Math.sin(ry), hx: 1.3, hz: .6, y0: 0, y1: 1.1 + 1.4 }); mk.push(L); }
  for (const L of mk) { const g = mergeGeometries(L); L.forEach(q => q.dispose()); if (!g) continue; g.computeBoundingSphere(); g.boundingSphere.radius += .3; const m = new THREE.Mesh(g, conScrMat()); m.name = 'hub.screens'; m.frustumCulled = true; G.add(m); CONBD.hub.push(m); } }
// ---- (Colin on 1888: "there's so much real estate ... build different regions and areas ... more intriguing architecturally"; concepts images/reference/construct/
// hub_dressed_concept_1/_2) HUB DISTRICTS: ON (default, CIRCLE only) / OFF (reloads). The two big black walls either side of the stage (the SW + SE main arcs,
// between the garage doorway and the west / east doorway) each become a little district, stacked:
//   UP HIGH: their two murals move up onto the upper wall (r R + 1, 10.6 .. 18.6 m) as big hero BILLBOARDS;
//   THE MEZZANINE: the wall's own 8 m gallery (walkable already) gets a railing with a lit kick strip, two lit GLASS ROOMS against the upper wall (rooms
//     behind glass: shelves, a figure crossing now and then), PIPE runs + vents on the lower wall, BANNERS hanging off the railing (bunny emblem / chevrons);
//   STAIRS: a zigzag pair of flights from the floor up to the gallery at the stage end (12 steps each, colliders);
//   AT FLOOR LEVEL: a pocket each -- SW: a RAMEN stall (counter, stools, awning, noren, lanterns, a neon sign) + the HUB_01 directory sign; SE: a WEAPON
//     vendor (counter, a gun rack, a cyan holo-body display, the gun sign).
// Per district: the hard pieces in the hall material (1 draw) + every lit face (windows, signs, banners, holo) in the shared screen program with ONE 1024 x 512
// sign atlas (1 draw); each district culled on its own. Colliders: counters, stools, rack, stairs.
const CONDS = { on: (() => { try { return localStorage.getItem('santa.hubDistricts') !== 'OFF'; } catch (e) { return true; } })() && CONLAY.on, tex: null, meshes: [], arcs: [], tris: 0 };
CONDS.arcs = CONDS.on ? [{ id: 'SW', a0: -1.168, a1: -.505, kind: 'ramen' }, { id: 'SE', a0: .505, a1: 1.168, kind: 'guns' }] : [];
const CONDS_R = { ramen: [0, 0, 512, 160], hub: [512, 0, 256, 320], bunny: [768, 0, 128, 320], chev: [896, 0, 128, 320], gun: [0, 160, 320, 128], body: [320, 160, 160, 320], vend: [0, 288, 320, 96] };
function conDistAtlas() { if (CONDS.tex) return CONDS.tex; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
  const neon = (txt, x, y, size, col, font = 'bold') => { g.font = `${font} ${size}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = size * .45; g.fillStyle = col; g.fillText(txt, x, y); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = .55; g.fillText(txt, x, y); g.globalAlpha = 1; };
  { const [x, y, w, h] = CONDS_R.ramen; g.strokeStyle = '#ff3fb8'; g.lineWidth = 6; g.shadowColor = '#ff3fb8'; g.shadowBlur = 18; g.strokeRect(x + 10, y + 10, w - 20, h - 20); g.shadowBlur = 0; neon('ラーメン', x + w * .5, y + h * .42, 66, '#ff4fd8'); neon('RAMEN · 24H', x + w * .5, y + h * .8, 24, '#ffb84a'); }
  { const [x, y, w, h] = CONDS_R.hub; g.fillStyle = '#0c0a14'; g.fillRect(x, y, w, h); g.strokeStyle = '#3fe8ff'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, h - 12); neon('HUB_01', x + w / 2, y + 44, 40, '#3fe8ff');
    g.textAlign = 'left'; ['MISSIONS', 'VENDORS', 'HANGAR', 'SOCIAL', 'ARCHIVE'].forEach((t, i) => { g.font = 'bold 22px Arial, sans-serif'; g.fillStyle = i % 2 ? '#ff7ad8' : '#bff6ff'; g.fillText('›  ' + t, x + 26, y + 104 + i * 42); }); }
  const banner = (R, col, draw) => { const [x, y, w, h] = R; const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, col); gr.addColorStop(1, '#14081a'); g.fillStyle = gr; g.fillRect(x + 4, y, w - 8, h - 24);
    g.beginPath(); g.moveTo(x + 4, y + h - 24); g.lineTo(x + w / 2, y + h - 2); g.lineTo(x + w - 4, y + h - 24); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.strokeRect(x + 10, y + 8, w - 20, h - 44); draw(x + w / 2, y + h * .42); };
  banner(CONDS_R.bunny, '#a0186e', (cx, cy) => { g.fillStyle = '#ffe3f4'; g.beginPath(); g.ellipse(cx - 14, cy - 46, 9, 30, -.15, 0, 7); g.ellipse(cx + 14, cy - 46, 9, 30, .15, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill(); g.fillStyle = '#a0186e'; g.fillRect(cx - 16, cy - 6, 10, 6); g.fillRect(cx + 6, cy - 6, 10, 6); g.fillRect(cx - 8, cy + 12, 16, 4); });
  banner(CONDS_R.chev, '#4a1a8a', (cx, cy) => { g.strokeStyle = '#ffd0f0'; g.lineWidth = 9; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - 30, cy - 40 + i * 34); g.lineTo(cx, cy - 14 + i * 34); g.lineTo(cx + 30, cy - 40 + i * 34); g.stroke(); } });
  { const [x, y, w, h] = CONDS_R.gun; g.strokeStyle = '#ff3fb8'; g.lineWidth = 5; g.shadowColor = '#ff3fb8'; g.shadowBlur = 16; g.strokeRect(x + 8, y + 8, w - 16, h - 16);
    g.fillStyle = '#ff7ad8'; g.fillRect(x + 60, y + 44, 150, 26); g.fillRect(x + 60, y + 44, 40, 60); g.fillRect(x + 200, y + 50, 30, 12); g.shadowBlur = 0; neon('ARMS', x + 262, y + 64, 30, '#ffb84a'); }
  { const [x, y, w, h] = CONDS_R.body; g.strokeStyle = '#3fe8ff'; g.lineWidth = 3; g.shadowColor = '#3fe8ff'; g.shadowBlur = 10; const cx = x + w / 2; g.beginPath(); g.arc(cx, y + 46, 20, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(cx - 34, y + 74); g.lineTo(cx + 34, y + 74); g.lineTo(cx + 26, y + 168); g.lineTo(cx + 20, y + 300); g.lineTo(cx + 4, y + 300); g.lineTo(cx, y + 190); g.lineTo(cx - 4, y + 300); g.lineTo(cx - 20, y + 300); g.lineTo(cx - 26, y + 168); g.closePath(); g.stroke();
    for (let i = 0; i < 9; i++) { g.globalAlpha = .35; g.beginPath(); g.moveTo(x + 8, y + 70 + i * 26); g.lineTo(x + w - 8, y + 70 + i * 26); g.stroke(); } g.globalAlpha = 1; g.shadowBlur = 0; }
  { const [x, y, w, h] = CONDS_R.vend; neon('VENDOR 07', x + w / 2, y + h / 2, 40, '#3fe8ff'); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; CONDS.tex = t; CONBD.U.uSign.value = t; return t; }
/* a lit face from the atlas (kind 6) or a room window (kind 5) / a screen (0-4): plane w x h, placed by matrix M */
function conDistFace(S, M, w, h, kind, reg, s = 0, two = false) { for (const back of two ? [0, 1] : [0]) { const g = new THREE.PlaneGeometry(w, h).toNonIndexed(); if (back) g.rotateY(Math.PI); g.applyMatrix4(M); conScrAttr(g, kind, s, 0xffffff);
    if (reg) { const [x, y, rw, rh] = reg, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = back ? 1 - uv.getX(i) : uv.getX(i); uv.setXY(i, (x + u * rw) / 1024, 1 - (y + (1 - uv.getY(i)) * rh) / 512); } } S.push(g); } }
function conDistricts(G) { if (!CONDS.on) return; conDistAtlas(); const c = CON.c, R = CON.R, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  const PK = CONC.pink, CY = CONC.cyan, AM = 0xffb84a, MT = 0x3a3440, MT2 = 0x55505e, DK = 0x1e1c24, HZ = 0xf0b020;
  for (const A of CONDS.arcs) { const L = [], S = [], rng = conRng(A.id === 'SW' ? 71 : 72), sg = A.id === 'SW' ? -1 : 1;   /* sg: which side (the stage end is the small |a| end) */
    const F = (a, r, y = 0) => ({ x: c.x + r * Math.sin(a), z: c.z + r * Math.cos(a), y, ry: a + Math.PI });   /* local +z: toward the hub centre; local x: along the wall */
    const Mat = (a, r, y, rx = 0, rotY = 0) => M.compose(V.set(c.x + r * Math.sin(a), y, c.z + r * Math.cos(a)), Q.setFromEuler(E.set(rx, a + Math.PI + rotY, 0, 'YXZ')), S1);
    const aS = A.id === 'SW' ? A.a1 : A.a0, aE = A.id === 'SW' ? A.a0 : A.a1, dir = Math.sign(aE - aS), at = f => aS + (aE - aS) * f;   /* f 0 = the stage end, 1 = the doorway end */
    // --- the MEZZANINE dressing on the 8 m gallery: railing + kick strip, posts; glass rooms against the upper wall; pipes + vents on the lower wall
    const ri = R - 2.15, n = Math.round((A.a1 - A.a0) * ri / 1.6);
    for (let i = 0; i <= n; i++) { const a = A.a0 + (A.a1 - A.a0) * i / n; conBlk(L, F(a, ri), .07, 1.05, .07, 0, 8.55, 0, MT2, { ch: .01 }); }
    for (let i = 0; i < n; i++) { const a = A.a0 + (A.a1 - A.a0) * (i + .5) / n, w = 2 * ri * Math.sin((A.a1 - A.a0) / n / 2) * 1.02; conBlk(L, F(a, ri), w, .06, .06, 0, 9.08, 0, MT2, { ch: .01 }); conBlk(L, F(a, ri), w, .04, .04, 0, 8.6, 0, MT, { ch: .005 }); conGlow(L, F(a, ri - .02), w, .05, .03, 0, 8.06, .02, i % 2 ? PK : CY, 1.5); }
    for (const [f, kind] of [[.3, 5], [.72, 5]]) { const a = at(f), r = R + 1.0; conBlk(L, F(a, r), 3.4, .16, 1.2, 0, 10.6, 0, DK, { ch: .02 }); for (const sx of [-1, 1]) conBlk(L, F(a, r), .14, 2.6, 1.2, sx * 1.63, 9.3, 0, MT, { ch: .02 });
      conBlk(L, F(a, r), 3.4, .12, .08, 0, 9.35, .58, MT2, { ch: .01 }); conGlow(L, F(a, r), 3.2, .05, .05, 0, 10.48, .6, f < .5 ? CY : AM, 1.4); conDistFace(S, Mat(a, r - .55, 9.35), 3.1, 2.4, kind, null, f < .5 ? 2 : 7); }
    for (const [y, rr, col] of [[6.7, .26, MT2], [7.15, .18, 0x5a3a4a], [5.9, .12, MT]]) { const pts = []; for (let i = 0; i <= 16; i++) { const a = A.a0 + .03 + (A.a1 - A.a0 - .06) * i / 16; pts.push(new THREE.Vector3(c.x + (R - rr - .05) * Math.sin(a), y, c.z + (R - rr - .05) * Math.cos(a))); } conTube(L, pts, rr, col); }
    for (const f of [.12, .5, .9]) { const a = at(f); conBlk(L, F(a, R - .25), .3, 7.6, .3, 0, 3.8, 0, MT2, { ch: .03 }); conGlow(L, F(a, R - .42), .06, 6.8, .04, 0, 3.8, 0, f === .5 ? PK : CY, 1.2); }   /* vertical pipes / light pillars */
    for (const f of [.2, .6]) { const a = at(f); conBlk(L, F(a, R - .2), 1.6, 1.0, .3, 0, 5.0, 0, DK, { ch: .03 }); for (let k = 0; k < 5; k++) conBlk(L, F(a, R - .36), 1.45, .06, .06, 0, 4.65 + k * .17, 0, MT2, { ch: .005, rx: .5 }); conGlow(L, F(a, R - .4), 1.3, .04, .02, 0, 4.55, 0, AM, 1.3); }   /* vents */
    // --- BANNERS hanging off the railing
    for (const [f, reg] of [[.42, CONDS_R.bunny], [.84, CONDS_R.chev]]) { const a = at(f); conBlk(L, F(a, ri + .1), 1.6, .06, .06, 0, 7.95, 0, MT, { ch: .01 }); conDistFace(S, Mat(a, ri + .12, 5.9, 0), 1.4, 3.9, 6, reg, 0, true); }
    // --- STAIRS: two flights at the stage end, along the wall, up to the gallery (12 steps of .667 m rise? no: .33 m rise, .52 m run each)
    { const rise = 8 / 24, run = .5, r1 = R - .85, r2 = R - 1.95, a0 = at(.03), da = dir * run / r1;
      for (let k = 0; k < 24; k++) { const fl = k < 12 ? 0 : 1, kk = fl ? k - 12 : k, a = fl ? a0 + da * (11 - kk) : a0 + da * kk, r = fl ? r2 : r1, top = rise * (k + 1);
        conBlk(L, F(a, r), run + .02, .12, 1.0, 0, top - .06, 0, MT2, { ch: .01, solid: 1 }); conGlow(L, F(a, r), run * .8, .02, .04, 0, top - .005, .5, HZ, 1.2);
        const last = CON.boxes[CON.boxes.length - 1]; last.y0 = 0; conBlk(L, F(a, r), .06, top, .06, 0, top / 2, -.45, DK, { ch: .005 }); }
      { const a = a0 + da * 12, r = (r1 + r2) / 2; conBlk(L, F(a, r), 1.3, .12, 2.3, 0, 4 - .06, 0, MT, { ch: .01, solid: 1 }); CON.boxes[CON.boxes.length - 1].y0 = 0; conBlk(L, F(a, r), .2, 3.9, .2, 0, 1.95, 0, DK, { ch: .01 }); }   /* the landing */
      for (let k = 0; k < 12; k++) { const a = a0 + da * k; conBlk(L, F(a, r1 - .55), .05, .9, .05, 0, rise * (k + 1) + .45, 0, MT2, { ch: .005 }); } }   /* a handrail */
    // --- the floor POCKET (the doorway end of the arc): SW ramen stall + the HUB_01 sign; SE weapon vendor
    { const a = at(.62), r = R - 2.4, Fs = F(a, r), sx = 0;
      conBlk(L, Fs, 4.6, 1.05, .8, 0, .525, .3, A.kind === 'ramen' ? 0x6a3a2a : 0x2a2a38, { ch: .03, solid: 1 }); conBlk(L, Fs, 4.8, .08, 1.0, 0, 1.09, .3, A.kind === 'ramen' ? 0x8a5a3a : 0x3a3a4a, { ch: .02 }); conGlow(L, Fs, 4.6, .05, .04, 0, .98, .72, A.kind === 'ramen' ? AM : CY, 1.4);   /* the counter */
      for (const px of [-2.35, 2.35]) conBlk(L, Fs, .14, 3.2, .14, px, 1.6, .65, MT, { ch: .02 });   /* posts */
      conBlk(L, Fs, 5.2, .1, 2.4, 0, 3.25, .2, A.kind === 'ramen' ? 0x8a1a4a : 0x2a1a4a, { ch: .02, rx: -.18 }); conGlow(L, Fs, 5.2, .06, .05, 0, 3.0, 1.38, PK, 1.6);   /* the awning */
      conBlk(L, Fs, 4.4, 2.4, .2, 0, 1.6, -1.05, 0x24202a, { ch: .02 }); for (const y of [1.35, 2.05]) { conBlk(L, Fs, 4.2, .05, .35, 0, y, -.88, MT2, { ch: .005 }); for (let k = 0; k < 9; k++) conGlow(L, Fs, .12, .24, .12, -1.9 + k * .48, y + .15, -.85, [AM, PK, CY][k % 3], 1.3); }   /* the back shelves, lit bottles / goods */
      const stools = A.kind === 'ramen' ? 4 : 2; for (let k = 0; k < stools; k++) { const x = -1.5 + k * (3 / Math.max(1, stools - 1)); conBlk(L, Fs, .42, .08, .42, x, .72, 1.15, 0xb02a6a, { ch: .02, solid: 1 }); conBlk(L, Fs, .08, .7, .08, x, .35, 1.15, MT2, { ch: .005 }); conGlow(L, Fs, .44, .03, .44, x, .67, 1.15, PK, 1.1); }
      if (A.kind === 'ramen') { for (let k = 0; k < 6; k++) conBlk(L, Fs, .62, .7, .02, -1.9 + k * .76, 2.7, 1.25, 0x7a1430, { ch: .005 }); for (const lx of [-2.1, 2.1]) { conGlow(L, Fs, .34, .48, .34, lx, 2.6, 1.3, 0xff5a3a, 1.7); }   /* noren + lanterns */
        conDistFace(S, Mat(a, r - .15, 3.85, -.1), 3.4, 1.06, 6, CONDS_R.ramen, 1); conDistFace(S, Mat(at(.3), R - .32, 3.2), 2.0, 2.5, 6, CONDS_R.hub, 2); }   /* the sign; the HUB_01 directory on the wall */
      else { for (let k = 0; k < 5; k++) { conBlk(L, Fs, .9, .12, .16, -1.6 + (k % 3) * 1.4, 1.5 + Math.floor(k / 3) * .55, -.9, 0x2a2830, { ch: .01 }); conGlow(L, Fs, .2, .04, .04, -1.6 + (k % 3) * 1.4 + .3, 1.5 + Math.floor(k / 3) * .55, -.81, k % 2 ? PK : CY, 1.5); }   /* the gun rack */
        conDistFace(S, Mat(a, r - .15, 3.85, -.1), 3.0, 1.2, 6, CONDS_R.gun, 1); conDistFace(S, Mat(at(.84), R - .35, 1.7, 0), .9, 1.8, 6, CONDS_R.body, 3); conBlk(L, F(at(.84), R - .6), .9, .12, .5, 0, .06, 0, MT, { ch: .02 }); conGlow(L, F(at(.84), R - .6), .8, .03, .4, 0, .13, 0, CY, 1.6);   /* the sign; the holo-body display */
        conDistFace(S, Mat(at(.3), R - .32, 3.0), 2.4, .72, 6, CONDS_R.vend, 4); } }
    // the meshes
    const body = new THREE.Mesh(conMerge(L), CON.hall ? CON.hall.material : conMat()); body.geometry.computeBoundingSphere(); body.frustumCulled = true; body.name = 'hub.district.' + A.id; G.add(body);
    const sgm = mergeGeometries(S); S.forEach(q => q.dispose()); const scr = new THREE.Mesh(sgm, conScrMat()); sgm.computeBoundingSphere(); scr.frustumCulled = true; scr.name = 'hub.districtfaces.' + A.id; G.add(scr);
    CONDS.meshes.push(body, scr); CONDS.tris += Math.round((body.geometry.attributes.position.count + sgm.attributes.position.count) / 3); } }
// ---- (Colin on 1900: "these big black sections ... still so black and bare and empty") SET SIDES: ON (default) / OFF (reloads). The chamber's own back layer
// (chb.wall: the back wall + the two SIDE walls) is a flat black slab ~11 m tall either side of the den -- both of his shots. Both faces of each side wall are
// dressed, in the chamber root's space (it folds / sinks with the set):
//   INSIDE (toward the deck): a run of racks / servers / crates with LEDs + small screens at the floor; a BALCONY at 4.2 m (slab, railing, lit kick strip) with a
//   row of lit WINDOWS behind it; big screens + a sign + a banner higher up; pipe + cable runs; a vent band with an amber strip at the top.
//   OUTSIDE (toward the hub, behind the scaffold towers): a lit window band + a sign above the towers' top, windows seen through the open bays, light strips.
// Sizes vary per side (seeded). 2 draws (the hard pieces in the hall material; every lit face / casing in the shared screen program + the sign atlas).
const CONSS = { on: (() => { try { return localStorage.getItem('santa.setSides') !== 'OFF'; } catch (e) { return true; } })(), meshes: [], tris: 0, box: null, err: null };
function conSetSides(R) { if (!CONSS.on || !R) return; const W = R.getObjectByName('chb.wall'); if (!W) { CONSS.err = 'no chb.wall'; return; } conDistAtlas(); R.updateMatrixWorld(true);
  const Bw = new THREE.Box3().setFromObject(W), a = R.worldToLocal(Bw.min.clone()), b = R.worldToLocal(Bw.max.clone()), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), H = Math.max(a.y, b.y);
  const rc = new THREE.Raycaster(), hitL = (ox, oy, oz, dx) => { const o = R.localToWorld(new THREE.Vector3(ox, oy, oz)), d = new THREE.Vector3(dx, 0, 0).transformDirection(R.matrixWorld); rc.set(o, d); rc.far = 40; const h = rc.intersectObject(W, false)[0]; return h ? R.worldToLocal(h.point.clone()) : null; };
  const L = [], S = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), sides = [];
  const PK = CONC.pink, CY = CONC.cyan, AM = 0xffb84a, GR = 0x46ff7a, MT = 0x3a3440, MT2 = 0x55505e, DK = 0x1e1c24, cas = [0x2a2830, 0x34303a, 0x3e3a46, 0x22202a, 0x5a544c];
  for (const sd of [-1, 1]) for (const face of ['in', 'out']) {   /* each face of each side wall: its plane from two raycasts (the walls lean in toward the front) */
    const zp = [z0 + 1.2, Math.min(z1 - .6, 4.0)], P = zp.map(z => face === 'in' ? hitL(0, 5, z, sd) : hitL(sd * 30, 5, z, -sd)); if (!P[0] || !P[1]) continue;
    const t = P[1].clone().sub(P[0]); const span = t.length(); t.normalize(); let n = new THREE.Vector3(-t.z, 0, t.x); if (face === 'in' ? n.x * sd > 0 : n.x * sd < 0) n.negate();   /* n: out of the face (in: toward the deck) */
    sides.push({ sd, face, P0: P[0], t, n, span, ry: Math.atan2(n.x, n.z) }); }
  CONSS.box = sides.map(q => [q.sd, q.face, +q.P0.x.toFixed(2), +q.P0.z.toFixed(2), +q.span.toFixed(1)]);
  for (const Sd of sides) { const rng = conRng(Sd.sd * 7 + (Sd.face === 'in' ? 600 : 700)), span = Sd.span;
    const pos = (u, v) => Sd.P0.clone().addScaledVector(Sd.t, u).addScaledVector(Sd.n, v), Fr = (u, v) => { const p = pos(u, v); return { x: p.x, z: p.z, ry: Sd.ry }; };
    const Mt = (u, v, y, rx = 0) => { const p = pos(u, v); return M.compose(V.set(p.x, y, p.z), Q.setFromEuler(E.set(rx, Sd.ry, 0, 'YXZ')), S1); };
    const blk = (u, v, y, w, h, d, col, o = {}) => conBlk(L, Fr(u, v), w, h, d, 0, y, 0, col, o);   /* w along the wall, d out of it */
    if (Sd.face === 'in') {
      for (let u = -.4; u < span - .4;) { const w = .8 + rng() * 1.1, h = 1.0 + rng() * 1.6, d = .7 + rng() * .4, uc = u + w / 2; blk(uc, d / 2 + .05, h / 2, w, h, d, cas[Math.floor(rng() * cas.length)], { ch: .03 });
        for (let k = 0; k < 3 + Math.floor(rng() * 4); k++) { const p = pos(uc - w / 2 + .12 + rng() * (w - .24), d + .06); conGlow(L, { x: p.x, z: p.z, ry: Sd.ry }, .1, .05, .03, 0, .25 + rng() * (h - .4), 0, [GR, CY, PK, AM][k % 4], 1.8); }
        if (rng() < .5) conScrUnit(S, Mt(uc, d + .2, h + .45, -.08), Math.min(.9, w * .9), .6, .3, conScrKind(rng), rng); u += w + .06 + rng() * .3; }
      const yb = 4.2, dep = 1.3; blk(span / 2 - .4, dep / 2, yb - .08, span + .4, .16, dep, MT, { ch: .02 }); { const p = pos(span / 2 - .4, dep); conGlow(L, { x: p.x, z: p.z, ry: Sd.ry }, span + .4, .05, .04, 0, yb - .1, 0, PK, 1.5); }
      const nP = Math.round(span / 1.4); for (let k = 0; k <= nP; k++) blk(-.6 + k * (span + .4) / nP, dep - .04, yb + .5, .06, 1.0, .06, MT2, { ch: .005 }); blk(span / 2 - .4, dep - .04, yb + 1.0, span + .4, .06, .06, MT2, { ch: .005 });
      for (let k = 0; k < 4; k++) { const w = 1.5 + rng() * .9, u = .2 + k * (span - .4) / 4 + w / 2; if (u + w / 2 > span) break; conDistFace(S, Mt(u, .04, yb + 1.15), w, 1.7, 5, null, rng() < .5 ? 2 : 7); blk(u, .06, yb + 2.05, w + .2, .08, .1, MT2, { ch: .01 }); }
      for (const u of [-.3, span - .5]) blk(u, .6, yb / 2, .14, yb, .14, DK, { ch: .01 });
      conScrUnit(S, Mt(span * .28, .38, 7.6, .06), 2.6 + rng() * .6, 1.6, .5, conScrKind(rng), rng); conScrUnit(S, Mt(span * .72, .38, 7.8, .06), 2.0 + rng() * .8, 1.3, .5, conScrKind(rng), rng);
      conDistFace(S, Mt(span * .5, .05, 6.05), 2.6, .78, 6, CONDS_R.vend, 4); conDistFace(S, Mt(span * .5, .28, 8.7), 1.0, 2.8, 6, Sd.sd < 0 ? CONDS_R.bunny : CONDS_R.chev, 0);
      for (const [y, r, col] of [[3.5, .16, MT2], [6.2, .1, 0x5a3a4a], [9.4, .2, MT]]) { const pts = []; for (let i = 0; i <= 6; i++) { const p = pos(-.6 + (span + .6) * i / 6, r + .08); pts.push(new THREE.Vector3(p.x, y + Math.sin(i * 1.3) * .05, p.z)); } conTube(L, pts, r, col); }
      for (let i = 0; i < 4; i++) { const uc = rng() * span, pts = []; for (let s = 0; s <= 6; s++) { const u = s / 6, p = pos(uc + (u - .5) * 1.2, .2 + Math.sin(u * Math.PI) * .5); pts.push(new THREE.Vector3(p.x, H - .3 - u * (2.5 + rng()), p.z)); } conTube(L, pts, .03, 0x1a181e); }
      blk(span / 2 - .2, .18, H - 1.0, span + 1.0, .7, .3, DK, { ch: .02 }); for (let k = 0; k < 6; k++) blk(span / 2 - .2, .34, H - 1.2 + k * .09, span + .8, .03, .03, MT2, { ch: .005 }); { const p = pos(span / 2 - .2, .36); conGlow(L, { x: p.x, z: p.z, ry: Sd.ry }, span + .8, .04, .03, 0, H - 1.4, 0, AM, 1.4); }
    } else {
      for (let k = 0; k < 5; k++) { const w = 1.6 + rng() * .8, u = -.4 + k * (span + .8) / 5 + w / 2; conDistFace(S, Mt(u, .03, 10.3), w, 1.1, 5, null, rng() < .5 ? 3 : 8); }
      blk(span / 2, .08, 9.6, span + 1.2, .1, .16, MT2, { ch: .01 }); blk(span / 2, .08, 11.0, span + 1.2, .1, .16, MT2, { ch: .01 }); { const p = pos(span / 2, .17); conGlow(L, { x: p.x, z: p.z, ry: Sd.ry }, span + 1.2, .04, .03, 0, 9.55, 0, Sd.sd < 0 ? PK : CY, 1.5); }
      conDistFace(S, Mt(span * .5, .04, 8.6), 2.8, .84, 6, Sd.sd < 0 ? CONDS_R.ramen : CONDS_R.gun, 1);
      for (let k = 0; k < 4; k++) conDistFace(S, Mt((k + .5) * span / 4, .03, 2.0 + (k % 2) * 3.2), 1.2, 1.4, 5, null, rng() * 10);
      for (let k = 0; k < 3; k++) { const p = pos(k * span / 2, .06); conGlow(L, { x: p.x, z: p.z, ry: Sd.ry }, .05, H - 1, .04, 0, H / 2, 0, k % 2 ? CY : PK, 1.1); } } }
  const body = new THREE.Mesh(conMerge(L), CON.hall ? CON.hall.material : conMat()); body.name = 'set.sides'; body.frustumCulled = false; R.add(body);
  const sg = mergeGeometries(S); S.forEach(q => q.dispose()); const fm = new THREE.Mesh(sg, conScrMat()); fm.name = 'set.sidefaces'; fm.frustumCulled = false; R.add(fm);
  CONSS.meshes = [body, fm]; CONSS.tris = Math.round((body.geometry.attributes.position.count + sg.attributes.position.count) / 3); }
/* (districts) the tier-3 band over the billboards: a ring of lit windows + a long sign strip, per district arc */
function conDistUpper(G) { if (!CONDS.on) return; const c = CON.c, R = CON.R, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  for (const A of CONDS.arcs) { const L = [], S = [], rng = conRng(A.id === 'SW' ? 91 : 92), r = R + 3 - .06, n = 7;
    const F = (a, rr) => ({ x: c.x + rr * Math.sin(a), z: c.z + rr * Math.cos(a), ry: a + Math.PI });
    for (let i = 0; i < n; i++) { const a = A.a0 + .05 + (A.a1 - A.a0 - .1) * (i + .5) / n, w = 1.7 + rng() * 1.1, h = 1.2 + rng() * .9, y = 20.2 + (rng() - .5) * 1.4;
      M.compose(V.set(c.x + r * Math.sin(a), y, c.z + r * Math.cos(a)), Q.setFromEuler(E.set(0, a + Math.PI, 0, 'YXZ')), S1); conDistFace(S, M, w, h, 5, null, rng() * 10);
      conBlk(L, F(a, r - .1), w + .3, .12, .3, 0, y - h / 2 - .1, 0, 0x3a3440, { ch: .01 }); conBlk(L, F(a, r - .1), w + .3, .12, .3, 0, y + h / 2 + .08, 0, 0x3a3440, { ch: .01 }); }
    for (const [y, col] of [[18.9, CONC.pink], [23.2, CONC.cyan]]) { const nn = 14; for (let i = 0; i < nn; i++) { const a = A.a0 + (A.a1 - A.a0) * (i + .5) / nn, w = 2 * r * Math.sin((A.a1 - A.a0) / nn / 2); conGlow(L, F(a, r - .05), w * .9, .07, .05, 0, y, 0, col, 1.3); } }
    const body = new THREE.Mesh(conMerge(L), CON.hall ? CON.hall.material : conMat()); body.geometry.computeBoundingSphere(); body.frustumCulled = true; G.add(body);
    const sg = mergeGeometries(S); S.forEach(q => q.dispose()); const fm = new THREE.Mesh(sg, conScrMat()); sg.computeBoundingSphere(); fm.frustumCulled = true; G.add(fm); CONDS.meshes.push(body, fm); CONDS.tris += Math.round((body.geometry.attributes.position.count + sg.attributes.position.count) / 3); } }
// ---- (the 1900 audit) the GARAGE ROOM's own wall (r 15 round the set, 24 m tall) shows above the 11 m set + beside its towers: black. Dressed as the den's
// "far skyline": on its 8 m gallery a balcony railing (lit kick strip; clear of the towers), on tier 2 a row of lit WINDOWS, signs + screen clusters, on tier 3
// a sparser window band, two signs, vertical light strips + cable runs between the tiers. 2 draws (hall material + the shared screen program).
function conGarageWall(G) { if (!CONDS.on) return; const Q = CONLAY.rooms.find(q => q.id === 'garage'); if (!Q) return; conDistAtlas(); const L = [], S = [], rng = conRng(515), M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  const PK = CONC.pink, CY = CONC.cyan, AM = 0xffb84a, MT = 0x3a3440, MT2 = 0x55505e, t0 = -Q.th + .14, t1 = Q.th - .14;
  const F = (t, rr) => ({ x: Q.x + rr * Math.sin(t), z: Q.z + rr * Math.cos(t), ry: t + Math.PI }), Mt = (t, rr, y, rx = 0) => M.compose(V.set(Q.x + rr * Math.sin(t), y, Q.z + rr * Math.cos(t)), Qt.setFromEuler(E.set(rx, t + Math.PI, 0, 'YXZ')), S1);
  const r1 = Q.r, r2 = Q.r + 1.5, r3 = Q.r + 3, ri = Q.r - 2.15;
  // the balcony railing on the 8 m gallery (not where the set's towers reach it)
  { const n = 26; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i + .5) / n; if (Math.abs(t) > 1.3) continue; const w = 2 * ri * Math.sin((t1 - t0) / n / 2) * 1.02; conBlk(L, F(t, ri), .07, 1.0, .07, -w / 2, 8.5, 0, MT2, { ch: .01 }); conBlk(L, F(t, ri), w, .06, .06, 0, 9.02, 0, MT2, { ch: .01 }); conGlow(L, F(t, ri - .02), w, .05, .03, 0, 8.06, .02, i % 2 ? PK : CY, 1.5); } }
  // tier 2: lit windows, signs, screen clusters
  for (let t = t0 + .08; t < t1 - .08;) { const w = 1.7 + rng() * 1.1, dt = (w + .5 + rng() * .8) / r2, tc = t + dt / 2, roll = rng();
    if (roll < .62) { conDistFace(S, Mt(tc, r2 - .06, 11.2 + (rng() - .5) * 1.2), w, 1.5 + rng() * .7, 5, null, rng() * 10); conBlk(L, F(tc, r2 - .12), w + .25, .1, .26, 0, 10.0, 0, MT, { ch: .01 }); }
    else if (roll < .78) conDistFace(S, Mt(tc, r2 - .06, 11.6), w + .6, (w + .6) * .3, 6, [CONDS_R.vend, CONDS_R.ramen, CONDS_R.gun][Math.floor(rng() * 3)], rng() * 10);
    else { for (let k = 0; k < 3; k++) conScrUnit(S, Mt(tc + (k - 1) * .06, r2 - .45, 10.6 + (k % 2) * 1.3, .08), 1.0 + rng() * .5, .7, .4, conScrKind(rng), rng); }
    t += dt; }
  // tier 3: a sparser window band + two big signs, light strips
  for (let t = t0 + .1; t < t1 - .1;) { const w = 1.4 + rng() * 1.4, dt = (w + 1.2 + rng() * 1.6) / r3, tc = t + dt / 2; conDistFace(S, Mt(tc, r3 - .06, 19 + (rng() - .5) * 2.4), w, 1.1 + rng() * .8, 5, null, rng() * 10); t += dt; }
  conDistFace(S, Mt(-.55, r3 - .05, 21.6), 3.4, 4.25, 6, CONDS_R.hub, 1); conDistFace(S, Mt(.7, r3 - .05, 21.4), 1.5, 3.8, 6, CONDS_R.bunny, 2);
  for (const t of [-1.45, -.95, -.25, .35, 1.05, 1.5]) conGlow(L, F(t, r3 - .08), .06, 7.2, .04, 0, 20, 0, Math.round(t * 10) % 2 ? PK : CY, 1.2);
  for (const [y, col] of [[16.2, PK], [23.6, CY]]) { const n = 30; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i + .5) / n, w = 2 * r3 * Math.sin((t1 - t0) / n / 2); conGlow(L, F(t, r3 - .05), w * .9, .07, .05, 0, y, 0, col, 1.3); } }
  for (let i = 0; i < 9; i++) { const ta = t0 + rng() * (t1 - t0), tb = ta + (rng() - .5) * .4, pts = []; for (let s = 0; s <= 6; s++) { const u = s / 6, t = ta + (tb - ta) * u, rr = r2 - .3 - Math.sin(u * Math.PI) * .4; pts.push(new THREE.Vector3(Q.x + rr * Math.sin(t), 15.6 - Math.sin(u * Math.PI) * (1 + rng()), Q.z + rr * Math.cos(t))); } conTube(L, pts, .04, 0x1a181e); }
  const body = new THREE.Mesh(conMerge(L), CON.hall ? CON.hall.material : conMat()); body.geometry.computeBoundingSphere(); body.frustumCulled = true; G.add(body);
  const sg = mergeGeometries(S); S.forEach(q => q.dispose()); const fm = new THREE.Mesh(sg, conScrMat()); sg.computeBoundingSphere(); fm.frustumCulled = true; G.add(fm); CONDS.meshes.push(body, fm); CONDS.tris += Math.round((body.geometry.attributes.position.count + sg.attributes.position.count) / 3); }
// ---- (Colin: "the hologram, you kinda miss it") DEST SCREEN: ON (default) / OFF (reloads). A DESTINATION SHOWCASE hung over the hologram, between the rafters
// and the courtyard: a heavy CORE (a bolted housing, piston blocks, thick cables up to the rafters) carrying two back-to-back FACES (north + south, so every pad
// sees one), each a big CURVED screen in a bolted frame with brackets, a NAME marquee under it and two small data screens at its ends, on two hydraulic PISTONS.
// Idle it is FOLDED: the faces pulled in to the core + tipped flat, dark. Her weight on a destination pad: a clunk + a servo whine, the pistons push the faces
// out + they swing down into place (.9 s, a small overshoot), the cables sway, light cones flood down in the place's colour, the main screens play that place's
// gameplay loop (08f placesCardTex: its poster shots until the video plays; asked only while a pad is pressed) and the marquee GLITCHES IN the place's name in its
// palette. Off the pad: it powers down + folds (a softer clunk). The 3-D hologram still rises as before. Draws: the core (1), each face (frame + side screens: 1,
// the curved screen: 1, the marquee: 1), the pistons (1), the cones (1, only while lit); the video texture only exists while a pad is pressed.
const CONDSC = { on: (() => { try { return localStorage.getItem('santa.destScreen') !== 'OFF'; } catch (e) { return true; } })(), g: null, faces: [], k: 0, want: 0, D: null, tGl: 0, cv: null, ntex: null, sway: 0, y: 18.0, z: -22, err: null, mega: (() => { try { return localStorage.getItem('santa.megaScreen') !== 'OFF'; } catch (e) { return true; } })(),
  U: { uT: { value: 0 }, uP: { value: 0 }, uVid: { value: null }, uName: { value: null }, uGl: { value: 0 }, uCol: { value: new THREE.Color(0x3fe8ff) }, uCol2: { value: new THREE.Color(0xff4fd8) } } };
function conDestName(D) { const C = CONDSC; if (!C.cv) { C.cv = document.createElement('canvas'); C.cv.width = 1024; C.cv.height = 144; C.ntex = new THREE.CanvasTexture(C.cv); C.ntex.colorSpace = THREE.SRGBColorSpace; C.U.uName.value = C.ntex; }
  const g = C.cv.getContext('2d'), P = (typeof CONDP !== 'undefined' && CONDP[D.id]) || null, col = '#' + new THREE.Color(D.col).getHexString(), col2 = P ? '#' + new THREE.Color(P.a).getHexString() : '#ff4fd8';
  g.clearRect(0, 0, 1024, 144); g.fillStyle = '#07050c'; g.fillRect(0, 0, 1024, 144); g.strokeStyle = col2; g.lineWidth = 4; g.strokeRect(8, 8, 1008, 128);
  for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? col : col2; g.globalAlpha = .5; g.fillRect(20 + i * 8, 112, 5, 12); g.fillRect(1004 - i * 8 - 5, 112, 5, 12); } g.globalAlpha = 1;
  let fs = 96; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; while (g.measureText(D.name).width > 900 && fs > 40) { fs -= 4; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 26; g.fillStyle = col; g.fillText(D.name, 512, 70); g.shadowBlur = 0; g.globalAlpha = .6; g.fillStyle = '#ffffff'; g.fillText(D.name, 512, 70); g.globalAlpha = 1;
  C.ntex.needsUpdate = true; C.U.uCol.value.setHex(D.col); C.U.uCol2.value.setHex(P ? P.a : 0xff4fd8); }
function conDestBuild(G) { const C = CONDSC; if (!C.on || !CONLAY.on) return; const c = CON.c, y0 = C.y, mat = CON.hall ? CON.hall.material : conMat(), F0 = { x: 0, z: 0, ry: 0 }, MT = 0x3a3440, MT2 = 0x55505e, DK = 0x1e1c24, HZ = 0xf0b020, CY = CONC.cyan, PK = CONC.pink, rng = conRng(321);
  const g = C.g = new THREE.Group(); g.name = 'dest screen'; if (C.mega) { C.y = 21.5; C.z = -22.5; } C.ms = C.mega ? 1.85 : 1; g.position.set(c.x, C.y, c.z + C.z); g.scale.setScalar(C.ms); G.add(g);   /* (the reveal) above the portal, facing the courtyard; (Colin on 1915: ONE MEGA SCREEN) 1.85x: ~20 x 8.5 m */
  // the CORE: a housing, ribs + bolts, piston blocks, hazard band, cables up to the rafters
  { const L = []; conBlk(L, F0, 3.2, 3.0, 2.6, 0, 0, 0, DK, { ch: .12 }); conBlk(L, F0, 3.5, .4, 2.9, 0, 1.4, 0, MT, { ch: .06 }); conBlk(L, F0, 3.5, .4, 2.9, 0, -1.4, 0, MT, { ch: .06 }); conBlk(L, F0, 3.25, .16, 2.65, 0, -1.05, 0, HZ, { ch: .02 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { conBlk(L, F0, .5, 3.6, .5, sx * 1.55, 0, sz * 1.25, MT2, { ch: .06 }); for (let k = 0; k < 4; k++) conBlk(L, F0, .12, .12, .12, sx * 1.84, -1.2 + k * .8, sz * 1.25, 0x8a8590, { ch: .02 }); }
    for (const sz of [-1, 1]) { conBlk(L, F0, 2.2, .9, .5, 0, .3, sz * 1.5, MT, { ch: .05 }); conGlow(L, F0, 1.8, .06, .04, 0, -.1, sz * 1.76, sz > 0 ? CY : PK, 1.6); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 1.1, z = Math.sin(a) * .9, pts = [new THREE.Vector3(x, 1.5, z), new THREE.Vector3(x * 1.3 + (rng() - .5), 5, z * 1.3), new THREE.Vector3(x * 2 + (rng() - .5) * 3, 9, z * 2 + (rng() - .5) * 3)]; conTube(L, pts, .09 + rng() * .06, i % 3 ? 0x1a181e : 0x3a2a44); }
    const m = new THREE.Mesh(conMerge(L), mat); m.frustumCulled = true; m.geometry.computeBoundingSphere(); g.add(m); }
  // the two FACES (north = -z side, south = +z side): a pivot group per face, its frame + brackets + side screens, the curved screen, the marquee
  const bend = (geo, Rc) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) + Rc - Math.sqrt(Math.max(0, Rc * Rc - x * x))); } p.needsUpdate = true; geo.computeVertexNormals(); return geo; };
  const scrMat = new THREE.ShaderMaterial({ uniforms: C.U, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uVid; uniform float uP, uT; uniform vec3 uCol; varying vec2 vUv; float h1(float n) { return fract(sin(n * 91.3) * 43758.5); }
      void main() { vec2 q = vec2(vUv.x, .19 + vUv.y * .62); vec3 v = vec3(0.); if (uP > .01) v = texture2D(uVid, q).rgb; float on = smoothstep(0., .6, uP);
        float sc = .86 + .14 * sin(vUv.y * 520. + uT * 6.), roll = smoothstep(.0, .02, abs(fract(vUv.y - uT * .21) - .5)); vec2 e = abs(vUv - .5) * 2.; float vig = 1. - pow(max(e.x, e.y * 1.1), 8.);
        vec3 idle = uCol * .03 * (.6 + .4 * sin(vUv.y * 60. + uT)); vec3 c = mix(idle, v * 1.12 * sc * (.85 + .15 * roll) + uCol * .04, on) * vig; if (uP > .01 && uP < .9) c += uCol * step(.6, h1(floor(vUv.y * 40.) + floor(uT * 20.))) * (1. - uP) * .6;
        gl_FragColor = vec4(c, 1.); }` });
  const nameMat = new THREE.ShaderMaterial({ uniforms: C.U, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uName; uniform float uP, uT, uGl; uniform vec3 uCol, uCol2; varying vec2 vUv; float h1(float n) { return fract(sin(n * 91.3) * 43758.5); }
      void main() { float g = clamp(1. - uGl / .9, 0., 1.), row = floor(vUv.y * 18.), jit = (h1(row + floor(uT * 24.)) - .5) * .25 * g * step(.4, h1(row * 3.1 + floor(uT * 12.)));   /* the GLITCH-IN: row slices jump, RGB splits, it settles in .9 s */
        vec2 q = vec2(vUv.x + jit, vUv.y); float r = texture2D(uName, q + vec2(.012 * g, 0.)).r, gg = texture2D(uName, q).g, b = texture2D(uName, q - vec2(.012 * g, 0.)).b;
        vec3 c = vec3(r, gg, b) * smoothstep(0., .5, uP) * (step(.15, h1(floor(uT * 30.))) * g + (1. - g)) + uCol * .02; gl_FragColor = vec4(c * 1.2, 1.); }` });
  for (const sd of [1]) { const piv = new THREE.Group(); piv.position.set(0, 0, sd * 1.2); piv.rotation.y = sd > 0 ? 0 : Math.PI; g.add(piv);   /* local +z: out toward the viewers */
    const L = [], S = [], W = 11, Hs = 4.6, Rc = 9;
    for (const [yy, hh] of [[Hs / 2 + .25, .5], [-Hs / 2 - .25, .5]]) { for (let i = 0; i < 12; i++) { const x0 = -W / 2 + i * W / 12, x1 = x0 + W / 12, xm = (x0 + x1) / 2, zm = Rc - Math.sqrt(Rc * Rc - xm * xm), a = -Math.atan(xm / Math.sqrt(Rc * Rc - xm * xm)); conBlk(L, { x: xm, z: zm - .1, ry: a }, W / 12 * 1.04, hh, .4, 0, yy, 0, MT, { ch: .05 }); conBlk(L, { x: xm, z: zm - .1, ry: a }, .12, .12, .1, 0, yy, .22, 0x8a8590, { ch: .02 }); } }   /* top + bottom frame rails, bolted */
    for (const sx of [-1, 1]) { const x = sx * (W / 2 + .2), zm = Rc - Math.sqrt(Rc * Rc - (W / 2) * (W / 2)); conBlk(L, { x, z: zm - .1, ry: -sx * .65 }, .45, Hs + 1.4, .5, 0, 0, 0, MT2, { ch: .06 }); conGlow(L, { x, z: zm + .16, ry: -sx * .65 }, .06, Hs, .04, 0, 0, 0, sx > 0 ? CY : PK, 1.5);
      const Ms = new THREE.Matrix4().compose(new THREE.Vector3(x + sx * 1.0, -.4, zm + .4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -sx * .7, 0)), new THREE.Vector3(1, 1, 1)); conScrUnit(S, Ms, 1.5, 1.0, .35, sx > 0 ? 1 : 4, rng);
      conBlk(L, { x: x + sx * .5, z: zm - .3, ry: 0 }, 1.2, .25, .25, 0, -.4, 0, MT, { ch: .04 }); }
    conBlk(L, F0, 2.4, .5, 1.1, 0, Hs / 2 + .9, -.6, DK, { ch: .06 }); conBlk(L, F0, 2.4, .5, 1.1, 0, -Hs / 2 - .9, -.6, DK, { ch: .06 });   /* the brackets the pistons push */
    const marq = new THREE.Mesh(bend(new THREE.PlaneGeometry(W * .82, 1.15, 24, 1).translate(0, -Hs / 2 - 1.15, .12), Rc), nameMat); piv.add(marq);
    const scr = new THREE.Mesh(bend(new THREE.PlaneGeometry(W, Hs, 32, 1), Rc), scrMat); scr.position.z = .02; piv.add(scr);
    const fm = new THREE.Mesh(conMerge(L), mat); piv.add(fm); if (S.length) { const sg = mergeGeometries(S); S.forEach(q => q.dispose()); piv.add(new THREE.Mesh(sg, conScrMat())); }
    piv.traverse(o => { if (o.isMesh) { o.frustumCulled = true; o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius += 3; } });
    C.faces.push({ sd, piv, scr, marq }); }
  // the PISTONS (4: two per face; stretched between the core + each face's brackets every frame while it moves)
  { const pg = new THREE.CylinderGeometry(.16, .16, 1, 8).translate(0, .5, 0).rotateX(Math.PI / 2), L = []; const pm = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0x8a8590, metalness: .8, roughness: .3 }), 4); pm.frustumCulled = false; g.add(pm); C.pist = pm; }
  // the light CONES (down from the faces in the place's colour, only while lit)
  { const cg = [], up = new THREE.Vector3(0, -1, 0); for (const [x, z] of [[-4, -3.5], [4, -3.5], [-4, 3.5], [4, 3.5], [0, -5], [0, 5]]) { const len = (C.y - .2) / C.ms - 1.2, g2 = new THREE.ConeGeometry(2.6, len, 18, 1, true).translate(0, -len / 2, 0); g2.translate(x, -1.2, z);
      const n = g2.attributes.position.count, Y = new Float32Array(n), p = g2.attributes.position; for (let i = 0; i < n; i++) Y[i] = Math.min(1, Math.max(0, (-1.2 - p.getY(i)) / len)); g2.setAttribute('aY', new THREE.BufferAttribute(Y, 1)); cg.push(g2); }
    const cm = new THREE.ShaderMaterial({ uniforms: C.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
      vertexShader: 'attribute float aY; varying float vY, vF; void main() { vY = aY; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uCol; uniform float uP; varying float vY, vF; void main() { float a = pow(clamp(1. - vY, 0., 1.), 1.3) * smoothstep(0., .05, vY) * pow(vF, 1.5) * .3 * uP; gl_FragColor = vec4(uCol * a, a); }' });
    const cones = new THREE.Mesh(mergeGeometries(cg), cm); cg.forEach(q => q.dispose()); cones.frustumCulled = false; cones.renderOrder = 6; cones.visible = false; g.add(cones); C.cones = cones; }
  conDestPose(0); }
const _dsA = new THREE.Vector3(), _dsB = new THREE.Vector3(), _dsM = new THREE.Matrix4(), _dsQ = new THREE.Quaternion(), _dsZ = new THREE.Vector3(0, 0, 1), _dsS = new THREE.Vector3();
function conDestPose(k) { const C = CONDSC, q = k - 1, e = k <= 0 ? 0 : 1 + 2.4 * q * q * q + 1.4 * q * q;   /* eased out with a small overshoot */
  for (const F of C.faces) { const out = 1.2 + 1.9 * e, tilt = (1 - e) * 1.35 + .12 * e; F.piv.position.z = F.sd * out; F.piv.position.y = .6 * (1 - e); F.piv.rotation.x = F.sd > 0 ? tilt : -tilt; F.piv.rotation.z = Math.sin(C.sway * 2.1 + F.sd) * .02 * C.sway; }
  if (C.pist) { let i = 0; for (const F of C.faces) for (const sy of [1, -1]) { _dsA.set(0, sy * 1.1, F.sd * 1.2); F.piv.updateMatrix(); _dsB.set(0, sy * (2.3 + .9), -.6).applyMatrix4(F.piv.matrix); const d = _dsB.clone().sub(_dsA), L = Math.max(.1, d.length());
      _dsQ.setFromUnitVectors(_dsZ, d.normalize()); C.pist.setMatrixAt(i++, _dsM.compose(_dsA, _dsQ, _dsS.set(1, 1, L))); } C.pist.instanceMatrix.needsUpdate = true; } }
function conDestTick(dt) { const C = CONDSC; if (!C.g) return; const p = CON.st === 'hall' && CON.pads ? CON.pads.find(q => q.on && !q.D.set) : null, want = p ? 1 : 0;
  if (p && C.D !== p.D) { C.D = p.D; conDestName(p.D); C.tGl = 0; }
  if (want !== C.want) { C.want = want; try { if (want) { sfxSet('imp_metal', .35, .5, .6); conTone('sawtooth', 90, 220, 1.0, .07, 900); conClicks(4, 70, .08, 1600); } else { sfxSet('imp_metal', .22, .45, .55); conTone('sawtooth', 200, 80, .9, .05, 700); } } catch (e) {} C.sway = 1; }
  const k0 = C.k; C.k = want ? Math.min(1, C.k + dt / .9) : Math.max(0, C.k - dt / 1.1); C.sway = Math.max(0, C.sway - dt * .45); C.tGl += dt;
  C.U.uT.value += dt; C.U.uGl.value = C.tGl; const pw = want ? Math.max(0, (C.k - .45) / .55) : Math.min(C.U.uP.value, C.k); C.U.uP.value += (pw - C.U.uP.value) * Math.min(1, dt * 6);
  if (C.D && C.U.uP.value > .005) { C.vT = (C.vT || 0) - dt; if (C.vT <= 0) { C.vT = .5; let t = null; try { t = typeof placesCardTex === 'function' ? placesCardTex(C.D) : null; } catch (e) {} if (t) C.U.uVid.value = t; } } else if (!want && C.U.uP.value <= .005) C.U.uVid.value = null;   /* the video texture only while a pad is pressed */
  if (C.k !== k0 || C.sway > 0) conDestPose(C.k); C.cones.visible = C.U.uP.value > .01; for (const F of C.faces) { F.scr.visible = C.k > .05; F.marq.visible = C.k > .3; } }
// ---- (Colin: "the hologram blends into the background, you wouldn't even know it's there") HUB CORE: ON (default) / OFF (reloads). The centre becomes a raised
// mechanical PLINTH (0.8 m: a ring of armoured blocks with a lit rim, 8 hydraulic posts, cables out across the deck) carrying a BIG IRIS HATCH (the look worker's
// kit irisHatch, r 3.4: 8 blades). A destination pad pressed -> the iris SPIRALS OPEN and the hologram SHOOTS UP out of it to 3.6 m (top ~9 m, 1.25x bigger) in a
// LIGHT COLUMN in the place's colour, in front of a DARK VOLUME (a translucent dark cylinder round it: it reads against the den + districts from any pad).
// Pad off: the hologram sinks, the iris shuts. Cost: plinth 1 (hall material), iris 2 (ring + blades), column 1, backing 1 (the last two only while lit).
// (Colin, the JUMP GATE idea) HUB > PORTAL: GATE (default) / FLOOR (reloads). FLOOR: the portal is the centre IRIS in the floor (the core's, on its .8 m plinth:
// closed = solid floor, the plinth's rim fences it). Arming a pad opens it; she runs + drops INTO it, FALLS through the warp (the float held, sinking), and
// arrives falling out of the sky. The upright gate ring becomes the big 3-D PREVIEW: the place's hologram stands in it. The infinity tunnel shows DOWN in
// the open well (the hole's own render target, its camera turned to look down the shaft). The gate's walk-through + its disc are off.
const CONPORT = { floor: (() => { try { return localStorage.getItem('santa.portalMode') === 'FLOOR'; } catch (e) { return false; } })(), well: null, boxes: [], sink: 7 };
const CONCORE = { on: (() => { try { return localStorage.getItem('santa.hubCore') !== 'OFF'; } catch (e) { return true; } })() && CONLAY.on, h: null, e: 0, k: 0, col: null, back: null, Y: 3.6, U: { uK: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(0x3fe8ff) } } };
function conCoreBuild(G) { const C = CONCORE; if (!C.on || typeof irisHatchMake !== 'function' || typeof irisHatch !== 'function') { C.on = false; return; } const c = CON.c, L = [], MT = 0x3a3440, MT2 = 0x55505e, DK = 0x1e1c24, HZ = 0xf0b020, rng = conRng(919);
  const N = 28, r = 4.15; for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2, F = { x: c.x + r * Math.sin(a), z: c.z + r * Math.cos(a), ry: a }; conBlk(L, F, 2 * Math.PI * r / N * 1.03, .8, 1.0, 0, .4 + CON.hubY, 0, i % 2 ? MT : DK, { ch: .05 });
    conGlow(L, F, 2 * Math.PI * (r + .5) / N * .9, .06, .04, 0, .72 + CON.hubY, .51, i % 4 ? CONC.cyan : CONC.pink, 1.6); if (i % 4 === 0) conBlk(L, F, .5, .1, .6, 0, .84 + CON.hubY, 0, HZ, { ch: .02 }); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, F = { x: c.x + 4.9 * Math.sin(a), z: c.z + 4.9 * Math.cos(a), ry: a }; conBlk(L, F, .55, 1.3, .55, 0, .65 + CON.hubY, 0, MT2, { ch: .05 }); conBlk(L, F, .3, .6, .3, 0, 1.6 + CON.hubY, 0, 0x8a8590, { ch: .03 }); conGlow(L, F, .4, .05, .04, 0, 1.15 + CON.hubY, .29, CONC.cyan, 1.5);
    const pts = []; for (let s = 0; s <= 6; s++) { const u = s / 6, rr = 5.1 + u * (6.5 + rng() * 2); pts.push(new THREE.Vector3(c.x + rr * Math.sin(a + .2), .12 + CON.hubY + Math.sin(u * 9) * .03, c.z + rr * Math.cos(a + .2))); } conTube(L, pts, .11, k % 2 ? 0x1a181e : 0x3a2a44); }
  const pm = new THREE.Mesh(conMerge(L), CON.hall.material); pm.frustumCulled = true; pm.geometry.computeBoundingSphere(); G.add(pm);
  { const Rd = 4.6, q = Rd * .74, w = Rd * .5; for (const [hx, hz] of [[q, q], [Rd, w], [w, Rd]]) { const b = { x: c.x, z: c.z, c: 1, s: 0, hx, hz, y0: 0, y1: .8 + CON.hubY }; CON.boxes.push(b); CONPORT.boxes.push(b); } }   /* walkable top */
  if (CONPORT.floor) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; CON.boxes.push({ x: c.x + Math.sin(a) * 4.1, z: c.z + Math.cos(a) * 4.1, c: 1, s: 0, hx: .55, hz: .55, y0: 0, y1: .8 + CON.hubY }); }   /* (FLOOR) the rim stays solid when the middle opens */
    const wg = new THREE.CircleGeometry(3.25, 48).rotateX(-Math.PI / 2), wm = new THREE.ShaderMaterial({ uniforms: { uTex: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uK: { value: 0 }, uC: { value: new THREE.Vector2(c.x, c.z) } }, toneMapped: false, depthWrite: true,
      vertexShader: 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader: 'uniform sampler2D uTex; uniform vec2 uRes, uC; uniform float uK; varying vec3 vW; void main() { vec3 t = texture2D(uTex, gl_FragCoord.xy / uRes).rgb; float r = length(vW.xz - uC) / 3.25; gl_FragColor = vec4(t * uK * smoothstep(1., .85, r) + vec3(.3, .9, 1.) * smoothstep(.9, 1., r) * uK * .6, 1.); }' });   /* the shaft: the hole target, screen-mapped */
    const W = CONPORT.well = new THREE.Mesh(wg, wm); W.position.set(c.x, CON.hubY + .8 - .12, c.z); W.visible = false; W.frustumCulled = false; W.onBeforeRender = (rr, sc, cam) => { CONHOLE.floorC = W.position; try { conHoleRender(rr, sc, cam); } finally { CONHOLE.floorC = null; } if (CONHOLE.rt) { wm.uniforms.uTex.value = CONHOLE.rt.texture; rr.getDrawingBufferSize(wm.uniforms.uRes.value); } }; G.add(W); }
  const h = C.h = irisHatchMake({ p: new THREE.Vector3(c.x, .8 + CON.hubY + .005, c.z), r: 3.4 }); G.add(h.g); irisHatchSet(h, 0);
  // the light column (the hole -> the hologram) + the dark backing volume round the hologram
  { const hc = C.Y + .3, cg = new THREE.CylinderGeometry(1.5, 2.3, hc, 28, 1, true).translate(0, hc / 2, 0); const cm = new THREE.ShaderMaterial({ uniforms: Object.assign({ uL: CONHL.U }, C.U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
      vertexShader: `varying float vY, vF; void main() { vY = position.y / ${hc.toFixed(2)}; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: 'uniform float uK, uT, uL; uniform vec3 uCol; varying float vY, vF; void main() { float a = (1. - vY * .55) * pow(vF, 1.2) * (.8 + .2 * sin(vY * 30. - uT * 7.)) * .45 * uK; float rg = uL > .5 ? .55 + .9 * step(.82, fract(vY * 16. - uT * 1.3)) : 1.; a *= rg * (uL > .5 ? 1.35 : 1.); gl_FragColor = vec4(mix(uCol, uL > .5 ? vec3(.55, 1., 1.) : vec3(1.), uL > .5 ? .8 : .25) * a, a); }' });
    const col = C.col = new THREE.Mesh(cg, cm); col.position.set(c.x, .8 + CON.hubY, c.z); col.visible = false; col.frustumCulled = false; col.renderOrder = 5; G.add(col); }
  { const bg = new THREE.CylinderGeometry(3.6, 3.6, 7.4, 36, 1, true).translate(0, 3.7, 0); const bm = new THREE.ShaderMaterial({ uniforms: Object.assign({ uL: CONHL.U }, C.U), transparent: true, depthWrite: false, side: THREE.BackSide, fog: false,
      vertexShader: 'varying float vY; void main() { vY = position.y / 7.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uK, uL; uniform vec3 uCol; varying float vY; void main() { float a = smoothstep(0., .15, vY) * smoothstep(1., .8, vY) * (uL > .5 ? .88 : .72) * uK; gl_FragColor = vec4(uCol * (uL > .5 ? .015 : .04), a); }' });   /* dark, a hint of the place's colour: the hologram reads against it */
    const bk = C.back = new THREE.Mesh(bg, bm); bk.position.set(c.x, C.Y - .4, c.z); if (CONHL.on) bk.scale.set(1.1, 1.3, 1.1); bk.visible = false; bk.frustumCulled = false; bk.renderOrder = 3; G.add(bk); } }
function conCoreTick(dt) { const C = CONCORE; if (!C.h) return; const p = CON.pads ? CON.pads.find(q => !q.D.set && q.holo.material.uniforms.uRev.value > .02) : null, AD = CONPORT.floor && CON.st === 'hall' && CON.arm ? CON_DEST.find(d => d.id === CON.arm && !d.set) : null, want = AD || p || (CON.pads && CON.pads.some(q => q.on && !q.D.set)) ? 1 : 0;
  if (CONPORT.floor) { const open = C.e > .6 && !!AD; for (const b of CONPORT.boxes) b.y1 = open ? -30 : .8 + CON.hubY; const W = CONPORT.well; if (W) { W.visible = C.e > .05; W.material.uniforms.uK.value = Math.min(1, C.e * 1.2); }
    if (typeof sigilKit === 'function') { if (!CONPORT.sig) { CONPORT.sig = sigilKit({ r: 2.3, facing: 'floor', k: 2.4, lw: .6 }); CONPORT.sig.mesh.position.set(CON.c.x, .8 + CON.hubY + .03, CON.c.z); CON.g.add(CONPORT.sig.mesh); }   /* (FLOOR) the closed iris's idle FACE: the sigil glowing on it */
      const K = CONPORT.sig, f = Math.max(0, 1 - C.e * 1.6); CONPORT.sch = Math.max(0, Math.min(1, (CONPORT.sch || .4) + ((AD ? 1 : .4) - (CONPORT.sch || .4)) * Math.min(1, dt * 2.5))); K.set(CONPORT.sch); K.mesh.material.opacity = f; K.mesh.visible = f > .01 && CON.st === 'hall'; }   /* arming charges it; it fades as the iris spirals open */
    const P = player, c = CON.c; if (open && C.e > .9 && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 3.0 && P.pos.y < CON.hubY + .45) { _cV.set(P.pos.x, P.pos.y, P.pos.z); try { conWarpStart(_cV); } catch (e) {} conGo(AD, _cV); } }   /* (FLOOR) she dropped INTO the open iris: through */
  const e0 = C.e; C.e += ((want ? 1 : 0) - C.e) * Math.min(1, dt * (want ? 3.2 : 2.4)); if (Math.abs(C.e - e0) > .002) irisHatchSet(C.h, C.e > .995 ? 1 : C.e < .005 ? 0 : C.e);
  if ((e0 < .05) !== (C.e < .05)) { try { if (typeof ihWhirr === 'function') ihWhirr(C.e > e0); } catch (e) {} }
  C.U.uT.value += dt; C.k += ((p ? Math.min(1, p.holo.material.uniforms.uRev.value * 1.4) : 0) - C.k) * Math.min(1, dt * 5); C.U.uK.value = C.k; if (p) C.U.uCol.value.setHex(p.D.col);
  C.col.visible = C.k > .01; C.back.visible = C.k > .01 && !CONPORT.floor; }

// ---- (Colin on 1916: each destination PAD a little "station") PAD STATIONS: ON (default) / OFF (reloads). Behind each pad (the ring's OUTER side) a STAND:
// a plinth, a back plate with posts + the place's colour strips, and a TV on top of it, facing INWARD (the ring's centre), playing the place's footage
// (08f placesCardTex, asked once she is within 16 m or it is armed; the CHARACTER pad's TV shows the hero cards). Between the pad and the stand a small
// IRIS (kit irisHatch, r .6): she walks up (3.6 m from the pad) -> it spirals open and the pad's small hologram RISES out of it; she walks off (5 m) -> it
// sinks + the iris shuts. Standing on the plate arms it as before. Draws: stands 1 (hall material), TVs 1 each (4), hero-card face 1, irises 2 each + a cone.
const CONSTN = { on: (() => { try { return localStorage.getItem('santa.padStations') !== 'OFF'; } catch (e) { return true; } })(), built: false, list: [], err: null, back: 3.7, irisAt: 2.45 };
function conStationBuild(G) { const T = CONSTN; if (!T.on || !CON.pads || !CON.hall || typeof irisHatchMake !== 'function') return; const L = [], S = [], rng = conRng(771), DK = 0x1e1c24, MT = 0x3a3440, MT2 = 0x55505e, HZ = 0xf0b020;
  for (const p of CON.pads) { const ux = Math.sin(p.D.phi), uz = Math.cos(p.D.phi), sx = p.x + ux * T.back, sz = p.z + uz * T.back, F = { x: sx, z: sz, ry: p.D.phi + Math.PI };   /* local +z: toward the ring's centre */
    conBlk(L, F, 3.1, .3, 1.1, 0, .15, 0, MT, { ch: .05, solid: 1 }); conBlk(L, F, 3.16, .1, 1.16, 0, .26, 0, HZ, { ch: .01 });
    conBlk(L, F, 2.6, 2.6, .26, 0, 1.6, -.2, DK, { ch: .06 }); for (const x of [-1.42, 1.42]) { conBlk(L, F, .26, 3.3, .36, x, 1.65, -.2, MT2, { ch: .05 }); conBlk(L, F, .3, .14, .4, x, .9, -.2, 0x8a8590, { ch: .02 }); }
    for (const x of [-.95, .95]) conGlow(L, F, .07, 1.9, .04, x, 1.55, -.05, p.D.col, 1.6); conGlow(L, F, 1.6, .07, .04, 0, 2.7, -.05, p.D.col, 1.6);
    for (let k = 0; k < 4; k++) conBlk(L, F, .5, .32, .08, -.55 + (k % 2) * 1.1, 1.0 + Math.floor(k / 2) * .5, -.04, k % 3 ? 0x2a2630 : 0x3a2a44, { ch: .02 });   /* little panels on the plate */
    conBlk(L, F, 4.0, 2.4, .34, 0, 4.15, -.05, DK, { ch: .08 }); conBlk(L, F, 4.1, .14, .38, 0, 2.9, -.05, MT, { ch: .03 }); conGlow(L, F, 3.8, .05, .04, 0, 2.98, .15, p.D.col, 1.7);   /* the TV's bezel on top of the plate + its lip light */
    CON.boxes.push({ x: sx, z: sz, c: 1, s: 0, hx: 1.0, hz: 1.0, y0: 0, y1: 5.3, part: 'station' });
    const st = { p, x: sx, z: sz, e: 0, open: false, tv: null, tex: null, tT: 0 };
    if (p.D.set) { const M = new THREE.Matrix4().compose(new THREE.Vector3(sx + ux * -.18, 4.15, sz + uz * -.18), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.D.phi + Math.PI, 0)), new THREE.Vector3(1, 1, 1)); conScrUnit(S, M, 3.7, 2.08, .1, 3, rng); }
    else { const tv = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.D.col).multiplyScalar(.08), toneMapped: false })); tv.position.set(sx - ux * .14, 4.15, sz - uz * .14); tv.rotation.set(0, p.D.phi + Math.PI, 0); tv.frustumCulled = true; G.add(tv); st.tv = tv; }
    const ix = p.x + ux * T.irisAt, iz = p.z + uz * T.irisAt, h = irisHatchMake({ p: new THREE.Vector3(ix, .01, iz), r: .62, ry: p.D.phi + Math.PI }); irisHatchSet(h, 0); G.add(h.g); st.h = h; st.ix = ix; st.iz = iz;
    p.icon.position.set(ix, -.5, iz); p.icon.visible = false; p.icon.scale.setScalar(.2); T.list.push(st); }
  const m = new THREE.Mesh(conMerge(L), CON.hall.material); m.frustumCulled = true; m.geometry.computeBoundingSphere(); G.add(m);
  if (S.length) { const sg = mergeGeometries(S); S.forEach(q => q.dispose()); const sm = new THREE.Mesh(sg, conScrMat()); sm.frustumCulled = true; G.add(sm); }
  T.built = true; }
function conStationTick(dt) { const T = CONSTN; if (!T.built) return; const P = player, live = CON.st === 'hall';
  for (const st of T.list) { const p = st.p, d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
    if (live && d < 3.6) st.open = true; else if (!live || d > 5) st.open = false;
    const e0 = st.e; st.e += ((st.open ? 1 : 0) - st.e) * Math.min(1, dt * (st.open ? 3.4 : 2.6)); if (Math.abs(st.e - e0) > .002) irisHatchSet(st.h, st.e > .995 ? 1 : st.e < .005 ? 0 : st.e);
    if ((e0 < .05) !== (st.e < .05)) { try { if (typeof ihWhirr === 'function') ihWhirr(st.e > e0); } catch (e) {} }
    const u = Math.max(0, Math.min(1, (st.e - .35) / .65)), ee = u * u * (3 - 2 * u); p.icon.visible = ee > .01; p.icon.position.y = -.3 + 1.75 * ee + Math.sin(CON.t * 1.6 + p.x) * .05 * ee; p.icon.material.uniforms.uRev.value = ee;
    st.h.cone.visible = st.e > .05; st.h.cone.material.uniforms.uK.value = st.e * .9;
    if (st.tv && typeof placesCardTex === 'function' && (d < 10 || CON.arm === p.D.id)) { st.tT -= dt; if (st.tT <= 0) { st.tT = 1; let t = null; const a0 = CON.arm; try { CON.arm = p.D.id; t = placesCardTex(p.D); } catch (e) { st.tT = 5; } finally { CON.arm = a0; }   /* (Colin on 1924: play BEFORE the plate) 08f loads a card only for the armed pad: asked as if armed, within 10 m */ if (t && st.tv.material.map !== t) { st.tv.material.map = t; st.tv.material.color.setRGB(1, 1, 1); st.tv.material.needsUpdate = true; } } } } }
// ---- (Colin on 1916: "you would miss it even being there") HOLO LOUD: ON (default) / OFF (live). The centre hologram: a DARK body with bright CYAN-WHITE
// edges (fresnel) + scan-lines + a slow bright sweep up it, a thick cyan OUTLINE (its own geometry pushed out along the normals, back faces, after the body
// which now writes depth: only the rim outside the silhouette shows), the light column cyan-white with scan rings, the dark backing denser, 1.2x bigger.
const CONHL = { on: (() => { try { return localStorage.getItem('santa.holoLoud') !== 'OFF'; } catch (e) { return true; } })() }; CONHL.U = { value: CONHL.on ? 1 : 0 };
function conHoloOutline(H) { const U = H.material.uniforms, m = new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT, uRev: U.uRev, uH: U.uH, uL: CONHL.U, uW: { value: .045 } }, side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: 'uniform float uW; varying float vY; void main() { vY = position.y; vec3 p = position + normal * uW; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform float uT, uRev, uH, uL; varying float vY; void main() { if (uL < .5 || vY > uRev * (uH + .4)) discard; float f = .9 + .1 * sin(uT * 23.); gl_FragColor = vec4(vec3(.45, 1., 1.) * 1.7 * f, .95); }' });
  const o = new THREE.Mesh(H.geometry, m); o.frustumCulled = false; o.name = 'holo outline'; H.add(o); return o; }
// ---- (Colin: "a Zelda-switch moment: you step on a switch, a little jingle plays and the camera moves and shows the door open") PAD REVEAL CAM: ON (default) / OFF
// (live). A destination pad locking (conArm) -> an original rising chime + the camera EASES out (.6 s) to a wide framing from behind the courtyard (above + south
// of the hologram, a little toward her pad's side) that holds the hologram shooting up, the PORTAL lighting up and the DEST SCREEN over it together, HOLDS
// (1.5 s), eases back (.6 s). Any move of hers (she steps off / the stick) cancels it into the ease back. Applied at render + put back after (as the STAGE entry).
const CONRV = { on: (() => { try { return localStorage.getItem('santa.padReveal') !== 'OFF'; } catch (e) { return true; } })(), ph: null, t: 0, u: 0, sv: null, px: 0, hooked: false, n: 0 };
function conRevealStart(p) { const R = CONRV; if (!R.on || CON.camOv || CONIN.ph || CON.st !== 'hall' || (R.ph && R.ph !== 'out')) return; R.ph = 'in'; R.t = 0; R.px = p ? p.x - CON.c.x : 0; R.p = p || null; R.n++;
  try { if (typeof conTone === 'function') { const N = [523, 659, 784, 988, 1319]; N.forEach((f, i) => setTimeout(() => conTone('triangle', f, f * 1.003, .32, .09, 4200), i * 95)); setTimeout(() => conTone('sine', 1568, 2093, .9, .06, 5200), 560); } } catch (e) {}
  if (!R.hooked) { R.hooked = true; const prev = scene.onAfterRender; scene.onAfterRender = function (...a) { conRevealRestore(); return prev ? prev.apply(this, a) : undefined; }; } }
function conRevealTick(dt) { const R = CONRV; if (!R.ph) return; R.t += dt; const P = player, mv = typeof P !== 'undefined' && Math.hypot(P.vel.x, P.vel.z) > 1.2 && (!R.p || Math.hypot(P.pos.x - R.p.x, P.pos.z - R.p.z) > 2.4);   /* (Colin on 1915: it fired on one place only -- she was still walking onto the pad, which cancelled it) only walking OFF the pad cancels it */
  if (R.ph === 'in') { R.u = Math.min(1, R.t / .7); if (mv) { R.ph = 'out'; R.t = 0; } else if (R.t >= .7) { R.ph = 'hold'; R.t = 0; } }
  else if (R.ph === 'hold') { R.u = 1; if (mv || R.t >= 2.2) { R.ph = 'out'; R.t = 0; R.u0 = 1; } }
  else if (R.ph === 'out') { if (R.u0 === undefined) R.u0 = R.u; R.u = Math.max(0, R.u0 * (1 - R.t / .6)); if (R.u <= 0) { R.ph = null; R.u0 = undefined; } } }
const _rvP = new THREE.Vector3(), _rvL = new THREE.Vector3(), _rvQ = new THREE.Quaternion(), _rvM = new THREE.Matrix4();
function conRevealCam() { const R = CONRV; if (!R.ph || R.u <= 0) return; const cam = camera, c = CON.c; if (!R.sv) R.sv = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 };
  R.sv.p.copy(cam.position); R.sv.q.copy(cam.quaternion); R.sv.fov = cam.fov; R.sv.on = true;
  const x = R.u < .5 ? 4 * R.u * R.u * R.u : 1 - Math.pow(-2 * R.u + 2, 3) / 2, side = Math.max(-1, Math.min(1, R.px / 16));
  _rvP.set(c.x + side * 5.5, 9.5, c.z + 16); _rvL.set(c.x + side * 1.2, CONDSC.mega ? 15.6 : 11.8, c.z - 17); _rvM.lookAt(_rvP, _rvL, cam.up); _rvQ.setFromRotationMatrix(_rvM);
  cam.position.lerpVectors(R.sv.p, _rvP, x); cam.quaternion.copy(R.sv.q).slerp(_rvQ, x); const fv = R.sv.fov + ((innerHeight >= innerWidth ? (CONDSC.mega ? 68 : 62) : (CONDSC.mega ? 56 : 52)) - R.sv.fov) * x; if (Math.abs(cam.fov - fv) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
function conRevealRestore() { const R = CONRV; if (!R.sv || !R.sv.on) return; R.sv.on = false; const cam = camera; cam.position.copy(R.sv.p); cam.quaternion.copy(R.sv.q); if (cam.fov !== R.sv.fov) { cam.fov = R.sv.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
/* per frame (at render): the screens' time, the lamps + a cyan screen wash as the chamber's 4 fill lights (view space; its own shader lights its surfaces with them) */
const _bdV = new THREE.Vector3();
function conBackdropLights() { if (!CONBD.n || !CONTS.root) return; const U = CHB.U, R = CONTS.root; CONBD.U.uT.value = CON.t; if (!R.visible) return; U.uFL.value = 1;
  const put = (i, p, c, k) => { _bdV.copy(p); R.localToWorld(_bdV); _bdV.applyMatrix4(camera.matrixWorldInverse); U.uLP.value[i].copy(_bdV); U.uLC.value[i].set(c.r * k, c.g * k, c.b * k); };
  for (let i = 0; i < 3; i++) { const L = CONBD.lamps[i]; if (L) put(i, L.P, L.c, 2.6); else U.uLC.value[i].set(0, 0, 0); } put(3, CONBD.wash, { r: .25, g: .8, b: 1 }, CONBD.mode === 'SPREAD' ? 1.4 : 2.2); }
const _ctsF = new THREE.Frustum(), _ctsM = new THREE.Matrix4();
function conTsTick(dt) { const R = CONTS.root; if (!R) return; conTsLiftTick(dt); try { conDeckGridTick(dt); } catch (e) {} conInTick(dt); try { conSwTick(dt); } catch (e) { if (!CONSW.err) { CONSW.err = String(e && e.message || e); console.warn('platform swap', e); } } if (CON.beamM && CON.beamM.visible) CON.beamM.visible = false;   /* the centre beam: the set stands there now */ const show = CON.st === 'hall' || CON.st === 'dissolve' || CON.st === 'rise';
  R.visible = show && CONTS.k < .995;   /* per-mesh frustum culling does the rest */
  if (CONTS.mov) CONTS.mov.visible = CONTS.mov.visible && show; if (R.visible) CHB.U.uT.value += dt; }
// ---- the pads: a socket ring (static, in the arches mesh), a PLATE that sinks (its own mesh), the destination's tiny hologram floating over it
function conPadsBuild(G, La, mat) { const c = CON.c, s = CON.s; CON.pads = []; CON.holo = {};
  const garage = conHoloGarage(); const big = CONHD.on ? { garage: conHoloPal(garage), city: conHoloPal(conHoloCity2(), CONDP.story), arena: conHoloPal(conHoloArena2(), CONDP.arena), cube: conHoloPal(conHoloCube2(), CONDP.cube) } : { garage, city: conHoloCity(), arena: conHoloArena(), cube: conHoloCube() };
  for (const D of CON_DEST) { const r = CON.padR * s, x = c.x + r * Math.sin(D.phi), z = c.z + r * Math.cos(D.phi), F = { x, z, ry: D.phi + Math.PI };
    { const gA = Math.atan2(0, -CONGATE.r * s - (z - c.z)), rk = Array.from({ length: 8 }, (_, i) => i).map(i => [i, Math.abs(Math.atan2(Math.sin(i * Math.PI / 4 - gA), Math.cos(i * Math.PI / 4 - gA)))]).sort((a, b) => a[1] - b[1]).map(q => q[0]), seq = []; rk.forEach((i, r) => seq[i] = Math.floor(r / 2) * 2 + (r % 2));   /* the steps start at the gate side + race round both ways */
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, Fi = { x: x + 1.55 * Math.sin(a), z: z + 1.55 * Math.cos(a), ry: a };
      conBlk(La, Fi, 1.28, .26, .5, 0, .13, 0, CONC.white, { ch: .05 });
      if (!CON.padHeavy) conGlow(La, Fi, 1.2, .05, .05, 0, .27, -.22, D.col, 1.5); else { const g = conGlow(CONRIM.L, Fi, 1.2, .05, .05, 0, .27, -.22, D.col, 1.5), n = g.attributes.position.count; g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(Math.floor(seq[i] / 2)), 1)); g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(n).fill(CON_DEST.indexOf(D)), 1)); } } }
    conBlk(La, F, 2.6, .04, 2.6, 0, .02, 0, CONC.plate, { ch: .01 });
    const PL = []; conBlk(PL, { x: 0, z: 0, ry: 0 }, 2.3, .18, 2.3, 0, 0, 0, CONC.white, { ch: .06 }); conGlow(PL, { x: 0, z: 0, ry: 0 }, 2.32, .04, 2.32, 0, -.06, 0, D.col, 1.2);
    if (CON.padKor) { const Fd = { x: 0, z: 0, ry: Math.PI / 4 }; for (const sd of [1.25, .7]) for (const [ox, oz, w, d] of [[0, sd / 2, sd, .05], [0, -sd / 2, sd, .05], [sd / 2, 0, .05, sd], [-sd / 2, 0, .05, sd]]) conGlow(PL, Fd, w + .05, .014, d, ox, .095, oz, D.col, 1.3);
      conGlow(PL, { x: 0, z: 0, ry: 0 }, .22, .014, .22, 0, .095, 0, D.col, 1.4); }   /* KORAJIN's nested-DIAMOND INLAY on the slab: dull, lights while pressed (proud of the top: no coplanar faces) */
    const plate = new THREE.Mesh(conMerge(PL), conMat(D.gk = { value: 2.2 })); plate.position.set(x, .11, z); plate.rotation.y = D.phi + Math.PI; plate.frustumCulled = false; G.add(plate);
    const box = { x, z, c: 1, s: 0, hx: 1.15, hz: 1.15, y0: 0, y1: .2 }; CON.boxes.push(box);
    const icon = new THREE.Mesh(big[D.holo], conHoloMat(CONHD.on && CONDP[D.id] ? CONDP[D.id].a : null)); icon.material.uniforms.uRev.value = 1; icon.material.uniforms.uA.value = 1; icon.material.transparent = false; icon.material.depthWrite = true; icon.scale.setScalar(.22); icon.position.set(x, 1.75, z); icon.frustumCulled = false; G.add(icon); { const lb = conLabel(D.name, D.col), ux = Math.sin(D.phi), uz = Math.cos(D.phi); lb.position.set(x + ux * 2.4, .13, z + uz * 2.4); lb.rotation.set(-Math.PI / 2 + .3, D.phi, 0, 'YXZ'); lb.frustumCulled = false; G.add(lb); }   /* an opaque plate on the floor at the pad's front, tipped a little to her way in: read on the approach, never in front of the camera */
    { const g = new THREE.CylinderGeometry(.18, .95, 1.45, 16, 1, true).toNonIndexed(); g.deleteAttribute('uv'); g.translate(0, .72, 0); const n = g.attributes.position.count, C = new Float32Array(n * 3); _cC.setHex(D.col).convertSRGBToLinear();
      for (let i = 0; i < n; i++) C.set([_cC.r * .7, _cC.g * .7, _cC.b * .7], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1));
      if (!CONHUB.holos) { g.dispose(); } else { const cone = new THREE.Mesh(g, conHoloMat()); cone.material.uniforms.uRev.value = 1; cone.material.uniforms.uA.value = .35; cone.material.side = THREE.DoubleSide; cone.position.set(x, .1, z); cone.frustumCulled = false; G.add(cone); } }   /* the pad's light cone up to its icon */
    { const g = new THREE.CylinderGeometry(4.6, 2.6, 1.3, 32, 1, true).toNonIndexed(); g.deleteAttribute('uv'); g.translate(0, .65, 0); const n = g.attributes.position.count, C = new Float32Array(n * 3); _cC.setHex(D.col).convertSRGBToLinear();
      for (let i = 0; i < n; i++) C.set([_cC.r * .6, _cC.g * .6, _cC.b * .6], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1));
      const dc = new THREE.Mesh(g, conHoloMat()); dc.material.uniforms.uA.value = .28; dc.material.uniforms.uH.value = 1.3; dc.material.side = THREE.DoubleSide; dc.position.set(c.x, CONCORE.on ? -20 : CON.hubY + .02, c.z); dc.visible = false; dc.frustumCulled = false; G.add(dc); D.daisCone = dc; }
    const holo = new THREE.Mesh(big[D.holo], conHoloMat(CONHD.on && CONDP[D.id] ? CONDP[D.id].a : null)); holo.position.set(c.x, 1.9, c.z); holo.scale.setScalar((D.hs || 1.75) * (CONCORE.on ? 1.25 : 1)); { big[D.holo].computeBoundingBox(); const hh = big[D.holo].boundingBox.max.y + .2; holo.material.uniforms.uH.value = hh; icon.material.uniforms.uH.value = hh; }   /* floats a metre over the dais: the tier edge does not hide it from her eye height */ holo.visible = false; holo.frustumCulled = false; G.add(holo); CON.holo[D.id] = holo; if (!D.set) { holo.material.uniforms.uLoud = CONHL.U; holo.userData.ol = conHoloOutline(holo); if (CONHL.on && CONCORE.on) holo.scale.multiplyScalar(1.2); }
    if (CONTS.stand) { holo.position.copy(CONTS.stand); holo.scale.setScalar((D.hs || 1.75) * .42); if (D.daisCone) D.daisCone.position.set(CONTS.stand.x, CONTS.stand.y - .1, CONTS.stand.z); }   /* (HUB TITLE SET) on the holo stand beside the pads */
    CON.pads.push({ D, x, z, ry: D.phi + Math.PI, plate, box, icon, holo, down: 0, dv: 0, on: false, lagT: 0, locked: false, topped: true, armT: 0, warm: null }); }
  CON.arm = null; if (CON.padHeavy && CONRIM.L.length) conRimBuild(G); }
// (1797, Colin: "the pressure plates need time spent on them") the RIM LIGHTS step on in sequence as the plate locks: the 8 rim strips of all 3 pads in ONE
// mesh (1 draw, 1 program); per pad a lit count 0..4 (pairs from the gate side, racing round both ways), a hot flash on each step as it lights. HEAVY only.
const CONRIM = { L: [], mesh: null, u: { uL: { value: new THREE.Vector4() } } };
function conRimBuild(G) { const g = conMerge(CONRIM.L);
  const m = new THREE.ShaderMaterial({ uniforms: CONRIM.u, vertexColors: true,
    vertexShader: `attribute float aS; attribute float aP; uniform vec4 uL; varying vec3 vC; varying float vL;
      void main() { float L = aP < .5 ? uL.x : (aP < 1.5 ? uL.y : (aP < 2.5 ? uL.z : uL.w)); float lit = clamp(L - aS, 0., 1.); vL = lit + lit * (1. - clamp(L - aS - 1., 0., 1.)) * 1.4; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * (.35 + 4.2 * vL), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; G.add(M); CONRIM.mesh = M; }
// ================================================================ THE HOLOGRAM BOOT-UP (Colin: "the centre hologram powers up with beams -- light / scan waves beaming
// down from the ceiling and up from the ground that build the hologram, not a pop"). She steps on a pad: 12 thin light BEAMS shoot down from the hall's
// upper ring line onto the hologram's top and 12 up from the deck to its foot, two SCAN RINGS travel from the ceiling + the floor to its middle, and the
// hologram builds from BOTH ends at once (its shader's second front), meeting in the middle; once it is whole the beams flicker out. 3 draws, only during
// the ~1.5 s boot. Perf LOOK: CONSTRUCT HOLO BOOT: BEAMS (default) / SCAN (the old bottom-up scan).
const CONHB = { on: (() => { try { return localStorage.getItem('santa.holoBoot') !== 'SCAN'; } catch (e) { return true; } })(), p: null, t: 0, n: 12, top: 21, beams: null, rings: null };
const _chbM = new THREE.Matrix4(), _chbQ = new THREE.Quaternion(), _chbS = new THREE.Vector3(), _chbP = new THREE.Vector3(), _chbUp = new THREE.Vector3(0, 1, 0);
function conHoloBootMake(G) { const mat = new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  const B = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .035, 1, 6, 1, true), mat, CONHB.n * 2); B.frustumCulled = false; B.visible = false; G.add(B); CONHB.beams = B;
  const rm = new THREE.MeshBasicMaterial({ color: 0xc8fbff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  CONHB.rings = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 6, 64), rm); r.rotation.x = Math.PI / 2; r.visible = false; r.frustumCulled = false; G.add(r); return r; }); CONHB.rm = rm; }
function conHoloBootStart(p) { CONHB.p = p; CONHB.t = 0; const c = new THREE.Color(p.D.col); CONHB.beams.material.color.copy(c).lerp(new THREE.Color(0xffffff), .35); CONHB.rm.color.copy(c).lerp(new THREE.Color(0xffffff), .5); }
function conHoloBootTick(dt) { const B = CONHB; if (!B.p || !B.beams) return; const p = B.p, H = p.holo, U = H.material.uniforms; B.t += dt; const t = B.t;
  const sc = H.scale.x, top = H.position.y + U.uH.value * sc, bot = H.position.y, mid = (top + bot) / 2, r = Math.max(1.2, 1.05 * sc), cx = H.position.x, cz = H.position.z;
  const whole = U.uRev.value > .9; if (whole && B.done == null) B.done = t; const fade = B.done == null ? 1 : Math.max(0, 1 - (t - B.done - .2) / .5); const gone = CON.arm !== p.D.id || !H.visible;
  if (fade <= 0 || gone) { B.beams.visible = false; for (const R of B.rings) R.visible = false; B.p = null; B.done = null; return; }
  const sh = Math.min(1, t / .45), e = 1 - Math.pow(1 - sh, 3), fl = .8 + .2 * Math.sin(t * 41) * Math.sin(t * 17);
  for (let i = 0; i < B.n * 2; i++) { const dn = i < B.n, k = i % B.n, a = k / B.n * Math.PI * 2 + (dn ? 0 : Math.PI / B.n), rr = r * (dn ? 1 : .85), x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr;
    const y0 = dn ? B.top : CON.hubY + .02, y1 = dn ? top : bot + .05, tip = y0 + (y1 - y0) * e, len = Math.max(.01, Math.abs(tip - y0));
    _chbP.set(x, (y0 + tip) / 2, z); _chbS.set(1, len, 1); _chbM.compose(_chbP, _chbQ.identity(), _chbS); B.beams.setMatrixAt(i, _chbM); }
  B.beams.instanceMatrix.needsUpdate = true; B.beams.visible = true; B.beams.material.opacity = .85 * fade * fl;
  const ru = Math.min(1, t / 1.25), re = ru * ru * (3 - 2 * ru); B.rings[0].position.set(cx, B.top + (mid - B.top) * re, cz); B.rings[1].position.set(cx, CON.hubY + .05 + (mid - CON.hubY) * re, cz);
  for (const R of B.rings) { R.visible = true; R.scale.setScalar(r * (1.25 - .2 * re)); } CONHB.rm.opacity = .9 * fade * (ru < 1 ? 1 : .6); }
// ================================================================ THE CHARACTER PLAQUES (Colin, Dec 12: "billboard-style plaques around the hall walls, one per hero,
// using their existing loading-screen art as placeholders; he'll make decals later"). One per hero card (PLOAD.cards: images/ui/hero_load/<id>.webp), in a
// ring round the wall at her eye line (the gate's arc left clear), each in a dark frame with a thin lit edge. ONE 1024 px ATLAS (7 x 4 tiles of 146 x 256,
// the cards drawn down as they load -- no new files), the plaques one INSTANCED draw (a per-instance atlas tile), the frames one more: 2 draws, ~270 tris.
// Perf LOOK: CONSTRUCT HUB PLAQUES: ON (default) / OFF (reloads).
// (Colin on 1791: "a lot of flickering in those images" + "I was picturing them BIGGER -- murals") MURAL (default): 8 m tall x 4.5 m, the bottom at 1.8 m --
// too tall for the ground tier (the 8 m gallery's ledge reaches in to R - 2.2), so they HANG like banners just in front of the ledge (r = R - 2.5), all 19:
// 11 on the long arc + 8 on the short one (the gate's arc and both hop routes kept clear), a 2048 atlas (288 x 512 tiles). THE FLICKER was z-fighting: the
// frame box's front face sat ~1 cm behind the picture. Now the picture is 4 cm in front of its frame's face, the frame's back 0.5 m+ clear of any wall /
// ledge (and the near / far planes give mm precision at hall range). SMALL = the 1791 size (fixed layering), OFF. Perf LOOK: CONSTRUCT HUB PLAQUES.
/* (BUILDX, Colin: "like an old house where a big painting has its own lamps") MURAL LIGHTS: under EVERY mural two small picture lamps on short arms (steel arm, a
   brass shade, a warm glowing lens) SHINE UP onto it: the mural's shader gets a light WASH (brightest just above the lamps, fading up the painting; the rest of
   it dimmer, so each one is a lit focal point) + a soft light CONE per lamp in the air (additive, shaped by height + view: no discs). No real lights: the lamps
   are one instanced mesh on the hall's own material, the cones one more (+2 draws). Perf LOOK: MURAL LIGHTS ON / OFF (santa.muralLights, live). */
const CONML = { on: (() => { try { return localStorage.getItem('santa.muralLights') !== 'OFF'; } catch (e) { return true; } })(), uW: { value: 1 }, lamps: null, cones: null };
CONML.uW.value = CONML.on ? 1 : 0;
/* the wash (GLSL, needs vec3 c + float uW; uv = the picture's own 0..1 uv): two hot spots over the lamps, fading up the painting, the top left dim */
CONML.wash = uv => ` float hot = exp(-pow((${uv}.x - .27) / .2, 2.)) + exp(-pow((${uv}.x - .73) / .2, 2.)), w = exp(-${uv}.y * 2.) * 1.25 + hot * exp(-${uv}.y * 4.) * 1.1;
  vec3 tn = vec3(1., .86, .72), lit = c * (.13 + 1.55 * w * tn) + tn * .03 * w * w; gl_FragColor = vec4(mix(c * .8, lit, uW), 1.);`;
const CONPLQ = { mode: (() => { try { const v = localStorage.getItem('santa.hubPlaques2'); return v === 'SMALL' || v === 'OFF' ? v : 'MURAL'; } catch (e) { return 'MURAL'; } })(), cols: 7,
  res: (() => { try { const v = localStorage.getItem('santa.muralRes'); return v === 'NORMAL' || v === 'LOW' ? 'LOW' : v === 'HIGH' ? 'HIGH' : 'APPROACH'; } catch (e) { return 'APPROACH'; } })(),
  near: (() => { try { return +localStorage.getItem('santa.muralNear') || 8; } catch (e) { return 8; } })(), hw: 576, hh: 1024, pics: [], ids: [], st: [], q: [], up: 0, lastUp: 0, busy: false, atlas: null, P: null, chk: 0 };
/* (Colin: "only load the high version when you're near or looking at it") MURAL RES ON APPROACH (default): the hub boots with the LOW atlas only (one 2048, ~22 MB);
   when she is within CONPLQ.near m of a mural AND it is on screen, its 576 x 1024 version is queued (one at a time, fetched + decoded off-thread with
   createImageBitmap at its final size, >= 120 ms apart), uploaded in its own slice and swapped in (its plane shown, its atlas instance hidden). A mural that is
   high STAYS high: nothing is ever freed or downgraded on leaving (the free + reload churn made the iPhone crashes worse), so the worst case is the old ~60 MB,
   only if she walks up to every one; once all are high the atlas goes (-22 MB). HIGH = queue them all at boot (paced the same way); LOW = the atlas only. */
const _cmpF = new THREE.Frustum(), _cmpM = new THREE.Matrix4(), _cmpS = new THREE.Sphere();
function conMuralMB() { return Math.round((CONPLQ.atlas ? 22.3 : 0) + CONPLQ.up * CONPLQ.hw * CONPLQ.hh * 4 * 1.333 / 1048576); }
function conMuralWant() { const n = CONPLQ.pics.length; if (!n || CONPLQ.up >= n) return; const now = performance.now(); if (now - CONPLQ.chk < 150) return; CONPLQ.chk = now;
  if (CONPLQ.res === 'HIGH') { for (let i = 0; i < n; i++) if (!CONPLQ.st[i]) { CONPLQ.st[i] = 1; CONPLQ.q.push(i); } return; }
  if (!CON.built || CON.st === 'gone' || typeof player === 'undefined') return; camera.updateMatrixWorld(); _cmpF.setFromProjectionMatrix(_cmpM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const P = player.pos, R2 = CONPLQ.near * CONPLQ.near;
  for (let i = 0; i < n; i++) { if (CONPLQ.st[i]) continue; const m = CONPLQ.pics[i], dx = m.position.x - P.x, dz = m.position.z - P.z; if (dx * dx + dz * dz > R2) continue;
    if (!_cmpF.intersectsSphere(_cmpS.set(m.position, 3.5))) continue; CONPLQ.st[i] = 1; CONPLQ.q.push(i); } }
// (Colin: "one higher level of resolution so you can see them better") MURAL RES: HIGH (default) -- each mural its OWN 576 x 1024 texture (from the 720 x 1279
// card art; 2x the 288 x 512 atlas tile), mipmapped, anisotropy 4: 19 planes (one program; culled per plane, so only the ones on screen draw). Uploaded PACED:
// one texture per >= 50 ms slice (renderer.initTexture in its own slice), the resize canvas released right after. GPU ~ 19 x 576 x 1024 x 4 x 1.33 = ~60 MB
// (NORMAL: one 2048 atlas + mips = ~22 MB). The instanced picture mesh (CONPLQ.mesh) stays for its per-mural matrices (hidden in HIGH); the frames unchanged.
function conMuralTick() { conMuralWant(); const Q = CONPLQ.q; if (!Q.length || CONPLQ.busy) return; const now = performance.now(); if (now - CONPLQ.lastUp < 120) return; CONPLQ.lastUp = now;
  const i = Q.shift(), pic = CONPLQ.pics[i]; CONPLQ.busy = true; const done = () => { CONPLQ.busy = false; CONPLQ.lastUp = performance.now(); };
  const swap = src => { try { const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.flipY = !(typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap); t.needsUpdate = true; renderer.initTexture(t);   /* uploaded in THIS slice */
      if (src.close) src.close(); else if (src.width) src.width = src.height = 1;   /* the decoded pixels released (never re-uploaded: the texture is never freed) */
      pic.material.uniforms.map.value = t; pic.material.uniforms.uOn.value = 1; pic.visible = true; CONPLQ.st[i] = 2; CONPLQ.up++;
      const P = CONPLQ.P; if (P) { const a = P.geometry.attributes.iUV; a.setXY(i, -10, -10); a.needsUpdate = true; }   /* its atlas instance hidden */
      if (CONPLQ.up >= CONPLQ.pics.length && CONPLQ.atlas) { const A = CONPLQ.atlas; CONPLQ.atlas = null; if (P) P.visible = false; A.dispose(); } } catch (e) { console.warn('mural hi', e); CONPLQ.st[i] = 0; } done(); };
  const url = './images/ui/hero_load/' + CONPLQ.ids[i] + '.webp';
  if (typeof createImageBitmap === 'function') fetch(url).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY', resizeWidth: CONPLQ.hw, resizeHeight: CONPLQ.hh, resizeQuality: 'high' }))
    .then(bm => setTimeout(() => swap(bm), 0)).catch(e => { console.warn('mural hi', e); CONPLQ.st[i] = 0; done(); });
  else { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = CONPLQ.hw; cv.height = CONPLQ.hh; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); swap(cv); }; im.onerror = () => { CONPLQ.st[i] = 0; done(); }; im.src = url; } }
// (HUB LAYOUT CIRCLE) the mural SLOTS: the main wall's four arcs between the doorways first, then the WEST room's wall, then the EAST room's (either side of its
// hop route); each slot { cx, cz: its circle's centre, r: inset from that wall, a: its angle }, centred along each arc, sp m apart, clear of the seam pylons
function conMuralSlots(inset, sp) { const L = [], c = CON.c, R = CON.R, rm = CONLAY.rooms.slice().sort((p, q) => p.a - q.a), mg = 4.4;
  const arc = (cx, cz, r, a0, a1) => { const span = (a1 - a0) * r; if (span < 0) return; const n = Math.floor(span / sp) + 1, st = (a0 + a1) / 2 - (n - 1) * sp / 2 / r; for (let i = 0; i < n; i++) L.push({ cx, cz, r, a: st + i * sp / r }); };
  const rr = R - inset; for (let k = 0; k < rm.length; k++) { const A = rm[k], B = rm[(k + 1) % rm.length], up = CONDS.on && inset > 2 && (A.id === 'garage' || B.id === 'garage'), r = up ? R + 1 : rr, n0 = L.length; arc(c.x, c.z, r, A.a + A.be + mg / r, B.a - B.be + (k === rm.length - 1 ? Math.PI * 2 : 0) - mg / r); if (up) for (let i = n0; i < L.length; i++) L[i].y = 14.6; }   /* (HUB DISTRICTS) their two murals: BILLBOARDS up on the upper wall */
  const W = rm.find(q => q.id === 'west'), E = rm.find(q => q.id === 'east');
  if (W) { const r = W.r - inset; arc(W.x, W.z, r, W.a - W.th + mg / r, W.a + W.th - mg / r); }
  if (E) { const r = E.r - inset; arc(E.x, E.z, r, E.a - E.th + mg / r, E.a - .70); arc(E.x, E.z, r, E.a + 1.06, E.a + E.th - mg / r); }   /* (the hop route's sector left clear) */
  return L; }
function conPlaques(G) { if (CONPLQ.mode === 'OFF' || typeof PLOAD === 'undefined') return; const big = CONPLQ.mode === 'MURAL', AS = big ? 2048 : 1024, tw = big ? 288 : 146, th = big ? 512 : 256;
  const SL = CONLAY.on ? conMuralSlots(big ? 2.5 : .9, big ? 4.9 : 3.3) : null, ids = (PLOAD.cards || []).slice(0, SL ? Math.min(CONPLQ.cols * 4, SL.length) : CONPLQ.cols * 4), n = ids.length; if (!n) return;
  const hi = false, cv = document.createElement('canvas'); cv.width = cv.height = hi ? 1 : AS; const g = cv.getContext('2d'); g.fillStyle = '#120f1c'; g.fillRect(0, 0, AS, AS);   /* HIGH: no atlas at all */
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; let left = n;
  if (!hi) ids.forEach((id, i) => { const im = new Image(); im.onload = im.onerror = () => { try { if (im.naturalWidth) { const x = (i % CONPLQ.cols) * tw, y = Math.floor(i / CONPLQ.cols) * th, sc = tw / im.naturalWidth, h = im.naturalHeight * sc;
        g.drawImage(im, x, y + (th - h) / 2, tw, h); } } catch (e) {} if (--left === 0) tex.needsUpdate = true; }; im.src = './images/ui/hero_load/' + id + '.webp'; });
  const W = big ? 4.5 : 3.0, H = W * th / tw, geo = new THREE.PlaneGeometry(W, H), uvO = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uvO[i * 2] = (i % CONPLQ.cols) * tw / AS; uvO[i * 2 + 1] = 1 - (Math.floor(i / CONPLQ.cols) + 1) * th / AS; }
  geo.setAttribute('iUV', new THREE.InstancedBufferAttribute(uvO, 2));
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uS: { value: new THREE.Vector2(tw / AS, th / AS) }, uW: CONML.uW }, toneMapped: false,
    vertexShader: 'attribute vec2 iUV; uniform vec2 uS; varying vec2 vUv, vL; void main() { vUv = iUV + uv * uS; vL = uv; if (iUV.x < -5.) { gl_Position = vec4(0., 0., 2., 1.); return; } gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float uW; varying vec2 vUv, vL; void main() { vec3 c = texture2D(map, vUv).rgb;' +
      '' + CONML.wash('vL') + ' }' });
  const FD = .16, FB = big ? .35 : .24;   /* the frame: .16 deep, its FRONT face 4 cm behind the picture */
  const P = new THREE.InstancedMesh(geo, mat, n), Fm = new THREE.InstancedMesh(new THREE.BoxGeometry(W + FB, H + FB, FD), new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: .5, metalness: .4, emissive: 0x3fe8ff, emissiveIntensity: .06 }), n);
  const r = big ? CON.R - 2.5 : CON.R - .9, y = big ? 1.8 + H / 2 : 3.45, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
  const arcs = big ? [[-2.2, .2], [.6, 2.2]] : [[Math.PI + .625, Math.PI + .625 + Math.PI * 2 - 1.25]], len = arcs.reduce((t, A) => t + A[1] - A[0], 0); let k = 0;
  if (SL) for (; k < n; k++) { const q = SL[k], sx = Math.sin(q.a), sz = Math.cos(q.a); Q.setFromAxisAngle(V.set(0, 1, 0), q.a + Math.PI);   /* (CIRCLE) a slot on its own circle, facing that circle's centre */
    const yy = q.y ?? y; P.setMatrixAt(k, M.compose(V.set(q.cx + sx * q.r, yy, q.cz + sz * q.r), Q, S)); Fm.setMatrixAt(k, M.compose(V.set(q.cx + sx * (q.r + .04 + FD / 2), yy, q.cz + sz * (q.r + .04 + FD / 2)), Q, S)); }
  if (!SL) arcs.forEach((A, ai) => { const m = ai === arcs.length - 1 ? n - k : Math.round(n * (A[1] - A[0]) / len); for (let j = 0; j < m; j++, k++) { const a = A[0] + (A[1] - A[0]) * (j + .5) / m, sx = Math.sin(a), sz = Math.cos(a);
      Q.setFromAxisAngle(V.set(0, 1, 0), a + Math.PI);   /* facing the hall's centre */
      P.setMatrixAt(k, M.compose(V.set(CON.c.x + sx * r, y, CON.c.z + sz * r), Q, S)); Fm.setMatrixAt(k, M.compose(V.set(CON.c.x + sx * (r + .04 + FD / 2), y, CON.c.z + sz * (r + .04 + FD / 2)), Q, S)); } });
  for (const o of [P, Fm]) { o.frustumCulled = false; G.add(o); } CONPLQ.mesh = P;
  if (big && CONPLQ.res !== 'LOW') { CONPLQ.P = P; CONPLQ.atlas = tex; CONPLQ.ids = ids; CONPLQ.st = new Array(n).fill(0); const pg = new THREE.PlaneGeometry(W, H), M2 = new THREE.Matrix4();   /* MURAL RES HIGH: a plane per mural, its own texture, paced */
    const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fs = 'uniform sampler2D map; uniform float uOn, uW; varying vec2 vUv; void main() { vec3 c = uOn > .5 ? texture2D(map, vUv).rgb : vec3(.07, .06, .11);' + CONML.wash('vUv') + ' }';
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: { map: { value: null }, uOn: { value: 0 }, uW: CONML.uW }, toneMapped: false, vertexShader: vs, fragmentShader: fs }));
      P.getMatrixAt(i, M2); M2.decompose(m.position, m.quaternion, m.scale); m.frustumCulled = true; m.visible = false; G.add(m); CONPLQ.pics.push(m); }
    if (!CONPLQ.iv) CONPLQ.iv = setInterval(() => { try { conMuralTick(); } catch (e) {} if (CONPLQ.up >= n) { clearInterval(CONPLQ.iv); CONPLQ.iv = 0; } }, 55); }
  if (big) try { conMuralLamps(G, P, n, W, H); } catch (e) { console.warn('mural lamps', e); } }
/* the picture lamps + their light cones, placed from each mural's own matrix (local: x across, y up, +z toward the hall) */
function conMuralLamps(G, P, n, W, H) { const L = [], _cC = new THREE.Color(), col = (g, hex, glow) => { if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } g.deleteAttribute('uv'); const m = g.attributes.position.count, C = new Float32Array(m * 3), Gl = new Float32Array(m).fill(glow), A = new Float32Array(m).fill(1); _cC.setHex(hex).convertSRGBToLinear(); for (let i = 0; i < m; i++) C.set([_cC.r, _cC.g, _cC.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(Gl, 1)); g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); L.push(g); };
  /* one lamp at the origin: a wall plate, an arm out + up, the brass shade (a short cone opening up), its glowing lens */
  col(new THREE.BoxGeometry(.16, .1, .04).translate(0, -.08, -.38), 0x5a5560, 0); col(new THREE.CylinderGeometry(.018, .018, .42, 6).rotateX(Math.PI / 2 - .5).translate(0, -.02, -.2), 0x8a8590, 0);
  col(new THREE.CylinderGeometry(.17, .08, .2, 12, 1, true).translate(0, .04, 0), 0xb8862a, 0); col(new THREE.CylinderGeometry(.15, .15, .01, 12).translate(0, .13, 0), 0xffd8a0, 2.2);
  const g = mergeGeometries(L); L.forEach(q => q.dispose());
  const lamps = new THREE.InstancedMesh(g, CON.hall ? CON.hall.material : conMat(), n * 2), hC = 4.2, rC = 1.5;
  const cg = new THREE.ConeGeometry(rC, hC, 20, 1, true).rotateX(Math.PI).translate(0, hC / 2, 0);   /* the apex at the lamp, opening up */
  const cones = new THREE.InstancedMesh(cg, new THREE.ShaderMaterial({ uniforms: { uW: CONML.uW }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `varying float vY, vF; void main() { vY = position.y / ${hC.toFixed(2)}; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uW; varying float vY, vF; void main() { float a = pow(clamp(1. - vY, 0., 1.), 1.7) * smoothstep(0., .08, vY) * pow(vF, 1.3) * .42 * uW; gl_FragColor = vec4(vec3(1., .84, .66) * a, a); }` }), n * 2);
  const M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), T = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), E = new THREE.Euler();
  for (let k = 0; k < n; k++) { P.getMatrixAt(k, M); for (let j = 0; j < 2; j++) { const lx = (j ? .27 : -.27) * W, ly = -H / 2 - .12, lz = .42;
      lamps.setMatrixAt(k * 2 + j, Mi.copy(M).multiply(T.makeTranslation(lx, ly, lz)));
      cones.setMatrixAt(k * 2 + j, Mi.copy(M).multiply(T.compose(V.set(lx, ly + .06, lz), Q.setFromEuler(E.set(-.09, 0, 0)), S))); } }   /* tilted back onto the painting */
  for (const o of [lamps, cones]) { o.frustumCulled = false; o.visible = CONML.on; G.add(o); } cones.renderOrder = 6; CONML.lamps = lamps; CONML.cones = cones; }
// a pad under her (standing on it): it sinks + latches -- that destination is armed (the other pops up), the hologram swaps on the dais, the place pre-warms
// ---- THE WEIGHTED PLATE (Colin, after 1707: "like you've stepped on a giant weighted plate from Indiana Jones"): her weight on it -> a beat of LAG, then it
// SINKS (a spring: under-damped, it overshoots past the stop + settles), it LOCKS at the bottom -- a heavy gear CLUNK, ratchet CLICKS, a low RUMBLE, a short small
// camera SHAKE, dust + sparks out of its edge SEAM -- the sigil answers with a PULSE, then the destination arms (its hologram rises out of the sigil). Off it:
// the plate rises back (lag, spring, a SOFTER clunk); the destination stays armed (the gate still holds it). Perf LOOK: CONSTRUCT PAD FEEL (HEAVY / OLD).
const CONPF = { depth: .11, k: 170, c: 8.5, lag: .09, lagUp: .14, armDelay: .28, shake: .08, kick: .07, rIn: 1.2, rOut: 1.5, offT: .22, rimRate: 9 };
/* (1797) the MECH press sound (06 padMechPress) clunks .2 s after it starts: start it so the clunk lands as the plate hits its stop (the spring's .98 time) */
CONPF.t98 = (() => { let d = 0, v = 0, t = 0; const h = 1 / 240; while (d < .98 && t < 1) { v += (CONPF.k * (1 - d) - CONPF.c * v) * h; d += v * h; t += h; } return t; })(); CONPF.pressAt = Math.max(0, CONPF.lag + CONPF.t98 - .2);
CON.padFeel = (() => { try { const v = localStorage.getItem('santa.conPadFeel2'); return v === 'HEAVY' || v === 'OLD' ? v : 'KORAJIN'; } catch (e) { return 'KORAJIN'; } })();   /* (1818) KORAJIN default (new key) */
CON.padHeavy = CON.padFeel !== 'OLD'; CON.padKor = CON.padFeel === 'KORAJIN';
// (Colin: "in KORAJIN the pressure plate feels very good: the sound, maybe a subtle screen shake, a physical downward motion") PAD FEEL: KORAJIN -- KORAJIN's
// own plate, value for value (korajin IKIND.plate / ikJolt): detect = on the slab (its square + .05), the slab SINKS 5.5 cm eased 1 - exp(-18 dt) (~.15 s);
// on PRESS: a damped SPRING JOLT on the whole plate (7 Hz, z .3, 240 Hz; kick .8: drops |p| x 4 mm, tilts p x 1.5 deg on X + .6 of it on Z, random sign) --
// a low CLANG (.4, rate .45) + a THUD (.55, rate .5), a haptic tap, a stone-dust puff, the inlay (the plate's edge light) snaps from dull to its glow colour;
// on RELEASE: jolt .5, a softer thud (.3, rate .8), the inlay dull. NO camera shake / kick. (The latch, the rim lights + the shuffle grace stay.)
const CONKJ = { depth: .055, ease: 18, f: 7, z: .3, kick: .8, kickUp: .5, drop: .004, tilt: 1.5 * Math.PI / 180, armDelay: .12, dull: .7, glow: 6.5 };
function conKorJolt(p, k) { p.jv = (p.jv || 0) + k * CONKJ.f * 2 * Math.PI; p.jsg = Math.random() < .5 ? -1 : 1; }
function conKorPress(p) { p.locked = true; conKorJolt(p, CONKJ.kick); try { if (padReal()) sfxSet('pad_latch', .62, .97, 1.03); else sfxSet('clang', .4, .45, .45); sfxSet('body', .55, .5, .5); } catch (e) {}   /* (1964, REAL SFX PAD) the recorded plate + latch IS the clang layer */ try { haptic(18); } catch (e) {} conPadDust(p, .6); p.armT = CONKJ.armDelay; }
function conKorRelease(p) { p.locked = false; conKorJolt(p, CONKJ.kickUp); try { sfxSet('body', .3, .8, .8); if (padReal()) sfxSet('pad_rel', .32, .95, 1.05); } catch (e) {} }
function conClicks(n, gap, vol, f = 2100) { for (let i = 0; i < n; i++) setTimeout(() => { conTone('square', f * (1 - i * .04), f * .45, .03, vol * (1 - i * .08), 5200); conTone('triangle', 420, 160, .05, vol * .6, 1400); }, i * gap); }
function conPadLock(p) { const P = player;   /* the plate hits its stop: everything at once */
  if (typeof PADSND !== 'undefined' && PADSND.mech) { if (!p.pressed) { p.pressed = true; try { padMechPress(); } catch (e) {} } } else { /* (1726) PAD SOUND MECH (06); OLD below */
  try { sfxSet('slam', .75, .5, .58); sfxSet('imp_metal', .55, .55, .65); sfxSet('rumble', .45, .55, .65); } catch (e) {}
  conTone('triangle', 92, 42, .32, .5, 380); conTone('sawtooth', 58, 36, 1.3, .2, 150); conClicks(6, 46, .16); }
  { const nk = Math.max(.4, 1 - Math.hypot(camera.position.x - p.x, camera.position.z - p.z) / 30); shake = Math.max(shake, CONPF.shake * nk); if (p.on) camera.position.y -= CONPF.kick * nk; }   /* + a small DOWNWARD camera kick (the rig eases it back) */
  conPadDust(p, 1); CON.sigP = 1; p.armT = CONPF.armDelay; }
function conPuff(x, y, z, vx, vy, vz, ...r) { try { puff(_cV.set(x, y, z).clone(), new THREE.Vector3(vx, vy, vz), ...r); const q = PARTS[(partHead + PARTS.length - 1) % PARTS.length]; q.s.position.set(x, y, z); q.v.set(vx, vy, vz); } catch (e) {} }   /* exactly here (puff maps through the gravity frame) */
function conPadDust(p, k) { const cs = Math.cos(p.ry), sn = Math.sin(p.ry), h = 1.2, n = Math.round(32 * k);   /* out of the seam, all 4 sides: grey dust low + out, a few hot sparks */
  for (let i = 0; i < n; i++) { const sd = i % 4, u = Math.random() * 2 - 1, lx = sd < 2 ? u * h : (sd === 2 ? h : -h), lz = sd < 2 ? (sd === 0 ? h : -h) : u * h, ox = sd < 2 ? 0 : Math.sign(lx), oz = sd < 2 ? Math.sign(lz) : 0;
    const wx = p.x + cs * lx + sn * lz, wz = p.z - sn * lx + cs * lz, vx = cs * ox + sn * oz, vz = -sn * ox + cs * oz;
    const sp = 1.2 + Math.random() * 1.6; conPuff(wx, .14, wz, vx * sp, .3 + Math.random() * .7, vz * sp, .8 + Math.random() * .7, .4 * k, 1.5 * k, 0x6a6278, 0xb4adbf, false, .9, 3.0, .3);
    if (k > .6 && i % 3 === 0) { const ss = 3 + Math.random() * 3; conPuff(wx, .16, wz, vx * ss, 1.2 + Math.random() * 2.4, vz * ss, .3 + Math.random() * .25, .07, .02, 0xffe6a0, 0xff7a2a, true, 1, 1.2); } } }
function conPadTick(dt) { const P = player;
  for (const p of CON.pads) { const r = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); let in0 = r < CONPF.rIn && P.pos.y < .5 && P.grounded;
    if (CON.padKor) { const cs = Math.cos(p.ry), sn = Math.sin(p.ry), dx = P.pos.x - p.x, dz = P.pos.z - p.z, lx = cs * dx - sn * dz, lz = sn * dx + cs * dz; in0 = Math.abs(lx) < 1.2 && Math.abs(lz) < 1.2 && P.pos.y < .5 && P.grounded; }   /* KORAJIN: on the slab's square (+ .05) */
    let on = in0; if (CON.padHeavy && p.on && !in0) { const stay = r < CONPF.rOut && P.pos.y < 2.5; p.offK = stay ? 0 : (p.offK || 0) + dt; on = p.offK < CONPF.offT; } else p.offK = 0;   /* (1797) no flicker when she shuffles / hops on it: wider to leave, + a beat */
    if (!CON.padHeavy) { if (on && CON.arm !== p.D.id) conArm(p.D.id); const want = CON.arm === p.D.id ? 1 : 0; p.down += (want - p.down) * Math.min(1, dt * 12); }
    else if (CON.padKor) { if (on !== p.on) { p.on = on; if (on) conKorPress(p); else conKorRelease(p); }
      p.down += ((p.on ? 1 : 0) - p.down) * (1 - Math.exp(-CONKJ.ease * dt)); p.dv = 0;
      if (p.armT > 0) { p.armT -= dt; if (p.armT <= 0 && p.on && CON.arm !== p.D.id) conArm(p.D.id); } }
    else { if (on !== p.on) { p.on = on; p.lagT = on ? CONPF.lag : CONPF.lagUp; p.locked = false; p.topped = false; p.pressed = false; p.pressT = CONPF.pressAt; }
      if (p.on && !p.pressed && typeof PADSND !== 'undefined' && PADSND.mech) { p.pressT -= dt; if (p.pressT <= 0) { p.pressed = true; try { padMechPress(); } catch (e) {} } }   /* the sound starts WITH the sink */
      if (p.lagT > 0) p.lagT -= dt; else { const tgt = p.on ? 1 : 0, ns = Math.ceil(dt * 240), h = dt / ns; for (let q = 0; q < ns; q++) { p.dv += (CONPF.k * (tgt - p.down) - CONPF.c * p.dv) * h; p.down += p.dv * h; }   /* sub-stepped: stable at any frame rate */
        if (p.on && !p.locked && p.down >= .98) { p.locked = true; conPadLock(p); }
        if (!p.on && !p.topped && p.down <= .02 && p.dv < 0) { p.topped = true; if (typeof PADSND !== 'undefined' && PADSND.mech) { try { padMechRelease(); } catch (e) {} } else { try { sfxSet('imp_metal', .28, .85, .95); } catch (e) {} conTone('triangle', 130, 70, .16, .18, 520); conClicks(2, 60, .07, 1700); } conPadDust(p, .35); } }
      p.down = Math.max(-.25, Math.min(1.3, p.down));
      if (p.armT > 0) { p.armT -= dt; if (p.armT <= 0 && p.on && CON.arm !== p.D.id) conArm(p.D.id); } }
    const dd = Math.max(0, p.down), dep = CON.padKor ? CONKJ.depth : CONPF.depth; p.plate.position.y = .11 - dep * p.down; p.box.y1 = .2 - dep * dd;
    if (CON.padKor) { if (p.jv || p.jp) { const w = CONKJ.f * 2 * Math.PI, ns = Math.ceil(dt * 240), h = dt / ns; for (let q = 0; q < ns; q++) { p.jv += (-w * w * (p.jp || 0) - 2 * CONKJ.z * w * p.jv) * h; p.jp = (p.jp || 0) + p.jv * h; } if (Math.abs(p.jp) < 1e-4 && Math.abs(p.jv) < 1e-3) { p.jp = 0; p.jv = 0; } }   /* the JOLT spring, 240 Hz */
      const jp = p.jp || 0; p.plate.position.y -= Math.abs(jp) * CONKJ.drop; p.plate.rotation.set(jp * CONKJ.tilt, p.ry, jp * CONKJ.tilt * .6 * (p.jsg || 1), 'YXZ');
      p.D.gk.value = p.on ? CONKJ.glow : CONKJ.dull + (CON.arm === p.D.id ? 1.6 : 0); }   /* the INLAY: dull, lit while pressed (a little lit while armed) */
    else p.D.gk.value = 2.2 + 3.5 * Math.max(0, Math.min(1, p.down)) + (CON.arm === p.D.id ? 1.2 : 0); p.icon.rotation.y += dt * .8; if (p.D.spin) p.icon.rotation.x += dt * .6; if (!CONSTN.built) p.icon.position.y = 1.75 + Math.sin(CON.t * 1.6 + p.x) * .08; }
  if (typeof placesCardTex === 'function' && !CONSTN.built) for (const p of CON.pads) { if (p.D.set || !(p.card || p.cardAsk || p.on || CON.arm === p.D.id)) continue; p.cardAsk = true; p.cardT = (p.cardT || 0) - dt;   /* asked only once this pad is active (the first ask starts the loading), then ~1/s (it drives the crossfade) */ if (p.cardT > 0) continue; p.cardT = 1;   /* (title worker) the place's REAL shots on a small card over its pad; null = no card */
    let t = null; try { t = placesCardTex(p.D); } catch (e) { p.cardT = 5; } if (!t) continue;
    if (!p.card) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .9), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide })); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, .04), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.D.col).multiplyScalar(.6), toneMapped: false })); fr.position.z = -.03; m.add(fr);
      m.position.set(p.x, 3.25, p.z); m.rotation.y = p.D.phi; m.frustumCulled = true; CON.g.add(m); p.card = m; } else if (p.card.material.map !== t) { p.card.material.map = t; p.card.material.needsUpdate = true; } }
  if (CONRIM.mesh) { const U = CONRIM.u.uL.value; CON.pads.forEach((p, i) => { const k = 'xyzw'[i], want = CON.arm === p.D.id || (p.on && p.locked) ? 5 : 0, v = U[k]; U[k] = want > v ? (CON.padKor ? want : Math.min(want, v + dt * CONPF.rimRate)) : Math.max(want, v - dt * 14); }); }   /* 5 = the 4 pairs lit + the last flash settled */
  // the hologram: the armed one scans up out of the dais and turns; the beam steps back while it shows
  if (typeof placesHoloGeo === 'function') for (const p of CON.pads) { if (p.hgOK || p.D.set || CON.arm !== p.D.id) continue; p.hgT = (p.hgT || 0) - dt; if (p.hgT > 0) continue; p.hgT = .5;   /* (title worker, step 2) LAZY: asked when this hologram is first needed, re-asked until it comes */
    let g = null; try { g = placesHoloGeo(p.D); } catch (e) { p.hgT = 5; } if (!g || !g.attributes || !g.attributes.position) continue;
    if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count; if (!g.attributes.color) { const cc = new THREE.Color(CONDP[p.D.id] ? CONDP[p.D.id].m : 0xff4fd8), C = new Float32Array(n * 3); for (let k = 0; k < n; k++) C.set([cc.r, cc.g, cc.b], k * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
    if (!g.attributes.aB) g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1)); g.computeBoundingBox(); const hh = g.boundingBox.max.y + .2; p.holo.geometry = g; p.icon.geometry = g; if (p.holo.userData.ol) p.holo.userData.ol.geometry = g; p.holo.material.uniforms.uH.value = hh; p.icon.material.uniforms.uH.value = hh; p.hgOK = true; }
  for (const p of CON.pads) { const H = p.holo, U = H.material.uniforms, want = CON.arm === p.D.id && (CONHUB.holos || p.on || CON.st !== 'hall' || CON.padHeavy) && (!CONTS.mov || ((CONLAY.on || CONTS.k > .97) && ((CON.padLock ? CONTS.lock : CONTS.anyOn) || CON.st !== 'hall'))) ? 1 : 0;   /* (1843) with the set: the hologram shows while she is ON a pad (the set sunk); off it, it goes (the gate stays armed) */   /* (strip-back) the ONE hologram: only while she stands on its pad */ if (want && CONHB.on && U.uRev.value < .03 && CONHB.p !== p) conHoloBootStart(p); U.uTwo.value = CONHB.on ? 1 : 0; U.uRev.value += (want - U.uRev.value) * Math.min(1, dt * (want ? (CONHB.on ? .95 : 1.6) : 5)); H.visible = U.uRev.value > .01; H.rotation.y += dt * (p.D.spin ? .7 : .25); if (p.D.spin) H.rotation.x = Math.sin(CON.t * .5) * .5; if (CON.sig) { const u = Math.min(1, U.uRev.value), e = u * u * (3 - 2 * u); H.position.y = CONCORE.on ? CON.hubY + .9 + (CONCORE.Y - .9) * e : CON.hubY + .15 + 1.65 * e; }
      if (CONPORT.floor && CON.gateC) { const g = H.geometry; if (p.fsG !== g) { p.fsG = g; g.computeBoundingBox(); const bs = g.boundingBox.getSize(new THREE.Vector3()); p.fs = CONGATE.ri * 1.55 / Math.max(bs.x, bs.y, bs.z, .1); p.fh = bs.y; } const u = Math.min(1, U.uRev.value); H.scale.setScalar(p.fs); H.position.set(CON.gateC.x, CON.gateC.y - p.fh * p.fs * .5 + (1 - u) * -1.5, CON.gateC.z + .4); }   /* (FLOOR) the place's hologram stands IN the gate ring: the big 3-D preview */   /* (HUB CORE) up out of the iris to 3.6 m */   /* it RISES out of the sigil */ const dc = p.D.daisCone; dc.visible = H.visible && CONHUB.holos; dc.material.uniforms.uRev.value = U.uRev.value; }
  conHoloOrder();
  // the gate: armed = the dial turns + locks, the chevrons light, the membrane opens in its colour
  for (const p of CON.pads) { if (CON.arm === p.D.id && conDiveDest(p.D) && p.on && (p.locked || !CON.padHeavy) && CON.st === 'hall') { p.holdT = (p.holdT || 0) + dt; if (p.holdT > .9) conLiftStart(p); } else p.holdT = 0; }   /* (skydive) her weight on the armed pad: it RISES */
  const D0 = CON.arm && CON_DEST.find(d => d.id === CON.arm), D = conDiveDest(D0) ? null : D0, G = CON.gateGo || (CON.gateGo = { lock: 0, open: 0 });
  G.lock = D ? Math.min(1, G.lock + dt / 1.4) : 0; CON.dial.rotation.z += dt * (D ? (1 - G.lock) * 2.2 : .05);
  { /* (GATE FLOOD, title worker's portal light-up) arming: the rim's slots CHASE round (fastest while it charges), at lock 1 a FLARE (+3.4, .6 s), then a ~1 Hz pulse while armed */
    const F = CONGFL; if (!F.on) { CON.gateGK.value = 1.6 + (D ? 4.4 * G.lock : 0); if (CON.gateCh) CON.gateCh.value.z = 0; }
    else { if (D && G.lock >= 1 && !F.hit) { F.hit = 1; F.fl = 1; } if (!D) F.hit = 0; F.fl = Math.max(0, (F.fl || 0) - dt / .6); F.ph = (F.ph || 0) + dt * (D ? 4 + 8 * (1 - G.lock) + 2 : .6);
      CON.gateGK.value = 1.6 + (D ? 4.4 * G.lock + 3.4 * F.fl * F.fl + (G.lock >= 1 ? 1.1 * Math.sin(CON.t * Math.PI * 2) : 0) : 0);
      if (CON.gateCh && CON.gateC) CON.gateCh.value.set(CON.gateC.x, CON.gateC.y, D ? .5 + .5 * Math.max(F.fl, 1 - G.lock) : 0, F.ph); } } G.open += ((D && G.lock >= 1 ? 1 : 0) - G.open) * Math.min(1, dt * 2.5);
  { /* (Colin: the portal's idle STARFIELD on) PORTAL IDLE: nothing armed -> the hole stays half open on the MIRROR view's starfield (placesHoleScene(null)), dim + calm
       (no charge); arming DIPS the hole (.3 s), swaps to the place's pattern at the bottom of the dip, then it charges + opens as before: no hard cut */
    const idleOK = CONHOLE.on && CONHOLE.idle && typeof PLACES !== 'undefined' && PLACES.view === 'MIRROR' && typeof placesHoleScene === 'function' && CON.st === 'hall' && (typeof placesIdleOn !== 'function' || placesIdleOn());   /* (08f PORTAL IDLE: CLOSED -> stays shut) */
    const id = D ? D.id : null; if (id !== G.want) { G.want = id; G.dip = 1; } G.dip = Math.max(0, (G.dip || 0) - dt * 3.2); if (G.dip < .5) G.show = G.want;   /* the swap at the bottom */
    G.io = (G.io || 0) + ((idleOK && !G.show ? .9 : 0) - (G.io || 0)) * Math.min(1, dt * 2); CONHOLE.showD = G.show ? CON_DEST.find(d => d.id === G.show) : null; CONHOLE.idleOn = idleOK && !G.show; }
  const dipK = 1 - .88 * Math.sin(Math.min(1, 1 - (G.dip || 0)) * Math.PI) * ((G.dip || 0) > 0 ? 1 : 0), irisK = D && typeof placesIrisOn === 'function' && placesIrisOn() ? 1 : 0, oV = Math.max(G.open, G.io, irisK) * dipK;   /* (title worker's IRIS idle) their iris covers the hole: keep it visible through the charge */
  const M = CON.memb; M.visible = oV > .01 && !CONPORT.floor; if (D) { M.material.uniforms.uCol.value.setHex(D.col).convertSRGBToLinear(); if (CONHOLE.on) M.material.uniforms.uCol.value.lerp(_cC.setHex(0xff4fd8).convertSRGBToLinear(), .7); }   /* (hub palette REF) the rim pink-led, the place's colour a hint */ else if (G.io > .01) M.material.uniforms.uCol.value.setHex(0x2fd8e8).convertSRGBToLinear();   /* idle: teal */ M.material.uniforms.uO.value = oV;
  // her through the open membrane (the gate's plane, from the hall side, inside the ring)
  const lz = P.pos.z - CON.gateF.z, lx = P.pos.x - CON.gateF.x, ly = P.pos.y + .9 - CONGATE.cy, pz = CON.prevGz; CON.prevGz = lz;
  M.material.uniforms.uNear.value.set(lx + CON.gateF.x, P.pos.y + .9, 0, D && G.open > .3 ? Math.max(0, Math.min(1, (4 - lz) / 4)) * .7 * (lz > 0 ? 1 : 0) : 0);   /* the bulge toward her */
  if (!CONPORT.floor && D && G.open > .6 && pz !== undefined && pz > 0 && lz <= 0 && Math.hypot(lx, ly) < CONGATE.ri - .7) { conWarpStart(_cV.set(P.pos.x, P.pos.y + .9, CON.gateF.z)); conGo(D, CON.gateC); } }
// (1822, Colin: "the hologram is being drawn behind the entrance to the portal") the gate disc keeps its late renderOrder (5: after the hall's own
// transparent pieces) and now WRITES DEPTH; each frame the centre hologram (+ its cone + the boot beams) is ordered against it by real distance from the
// camera: nearer than the gate -> drawn after it (6: in front), farther -> before it (4: the disc's depth hides what is truly behind it).
function conHoloOrder() { if (!CON.gateC) return; const dg = camera.position.distanceTo(CON.gateC);
  for (const p of CON.pads) { const o = camera.position.distanceTo(p.holo.position) < dg ? 6 : 4; p.holo.renderOrder = o; if (p.holo.userData.ol) { p.holo.userData.ol.renderOrder = o + .5; p.holo.material.depthWrite = CONHL.U.value > .5; } if (p.D.daisCone) p.D.daisCone.renderOrder = o; }
  if (CONHB.beams) CONHB.beams.renderOrder = camera.position.distanceTo(CON.c) < dg ? 6 : 4; }
function conArm(id) { const DD = CON_DEST.find(d => d.id === id);
  if (DD && DD.set) { if (CONTS.lock || CON.arm) { CONTS.lock = false; CON.arm = null; CON.sigP = Math.max(CON.sigP || 0, .7); if (typeof PADSND !== 'undefined' && PADSND.mech) { try { padMechArm(); } catch (e) {} } } return; }   /* the CHARACTER pad: the set comes back up */
  CONTS.lock = true; if (CON.arm === id) return; CON.arm = id; CON.sigP = Math.max(CON.sigP || 0, .7);   /* the sigil answers: a pulse */ if (CON.gateGo) { CON.gateGo.lock = 0; } if (typeof PADSND !== 'undefined' && PADSND.mech) { try { if (!CON.padHeavy) padMechPress(); padMechArm(); } catch (e) {} } else { try { if (!CON.padHeavy) sfxSet('imp_metal', .45, 1.5, 1.7); sfxSet('whoosh', .25, 1.3, 1.5); } catch (e) {} conTone('sine', 220, 660, .7, .08, 2400); }
  const p = CON.pads.find(q => q.D.id === id); try { conRevealStart(p); } catch (e) {} if (p && !p.warm) conPrewarm(p); if (p) { CONP.look = p; CONP.lookT = 1.6; CONP.talk = Math.max(CONP.talk, .9); } }
// PRE-WARM (on the step, not on the gate): the place's programs compiled + its data uploaded while she walks to the gate -- a few objects a frame
//   story: the city's own resident pieces (the hub slice, the statics, the streets: hidden in the Construct) get their look / GI patches + compile, hidden;
//   arena: the stadium is BUILT now (its group + colliders, far off at its own spot, compiled by arnBuild) -- the gate only has to switch it on.
/* (the "desolate start": the city's chunks were only generated after she arrived, one at a time, each dropping in) the stability worker's CHSTG.prebuild:
   at the story pad press the arrival ring (5 x 5 chunks round the spawn, nearest first) is built over frames, already appeared, held 90 s -- the city is
   standing when the warp lets her out */
function conChunkPre() { if (typeof CHSTG === 'undefined' || !CHSTG.prebuild || typeof CH === 'undefined' || CON.chunkPre) return; const dp = conDropPick(), sp = [dp.x, 0, dp.z], cs = CH.size, cx0 = Math.round(sp[0] / cs), cz0 = Math.round(sp[2] / cs), L = [];   /* (DROP POINTS) the ring round the picked point */
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) L.push([cx0 + dx, cz0 + dz, dx * dx + dz * dz]); L.sort((a, b) => a[2] - b[2]);
  const t0 = performance.now(); CON.chunkPre = { n: 0, ms: 0, done: false }; CON.preAllow = new Set(L.map(q => q[0] + ',' + q[1])); try { for (const k of CON.preAllow) { const ch = chunks.get(k); if (ch && ch.skip) chunks.delete(k); } } catch (e) {}   /* an earlier hall-time EMPTY one would block the build */
  CHSTG.prebuild(L.map(q => [q[0], q[1]]), { ms: 6, hold: 90 }).then(out => { const lf = conLayFix(out); CON.chunkPre = { n: out.length, ms: Math.round(performance.now() - t0), done: true, layFixed: lf }; }, () => { CON.chunkPre.done = true; }); }
/* (Colin on 1964: the city via the hub was DESOLATE: crates on invisible ground) a pre-built chunk is finished "appeared" (02 CHSTG.prebuild), but its street LAY
   (02 layStreets) had already HIDDEN its street meshes, waiting on the lay's compile queue (LAYQ) -- and is never called again: 207 street surfaces stayed
   hidden for good. Here the lay is completed at once: the streets' own material back, visible, out of the queue */
function conLayFix(list) { let n = 0; for (const ch of list || []) { if (!ch || !ch.lay || !ch.decor) continue; for (const m of ch.decor) { if (!m.userData.street) continue; if (m.userData.mat0) { m.material = m.userData.mat0; } m.visible = true; n++; }
    ch.lay.on = false; ch.lay.pend = []; try { const i = LAYQ.list.indexOf(ch); if (i >= 0) LAYQ.list.splice(i, 1); } catch (e) {} } return n; }
function conPrewarm(p) { const t0 = performance.now(); p.warm = { t0, q: [], ms: 0, done: false };
  if (p.D.id === 'story') conChunkPre();
  if (p.D.id === 'story') { const L = []; for (const o of scene.children) if (o === SL.group || o === staticGroup || /^street_/.test(o.name || '')) L.push(o); p.warm.q.push(...L); if (CONDR.on) for (const o of L) conDrawWarmQ(o, p.warm.q); }   /* + their buffers uploaded (draw-time warm) */
  else if (p.D.id === 'arena') p.warm.q.push('arena', 'arenaKids', 'ballWait'); CON.warmQ = p.warm; }
/* (the arrival freeze, step 2) DRAW-TIME WARM: compile doesn't upload geometry -- the destination's first draws uploaded ~20 buffers at once. Each mesh is
   drawn once (a frame budget at a time, while she is still in the hub / the tunnel) into a 4 px target with ONE override material (one program: no new
   variants), lifted into a temp scene for the draw and put straight back (same parent, same transform). Only its buffers matter. */
const CONDW = { sc: null, rt: null, cam: null, n: 0 };
function conDrawWarmQ(root, Q) { const L = []; root.traverse(m => { if (m.isMesh && m.geometry && m.geometry.attributes.position && !m.isSkinnedMesh) L.push(m); }); for (let i = 0; i < L.length; i += 6) Q.push({ drawO: L.slice(i, i + 6) }); }
function conDrawWarm(L) { const W = CONDW; if (!W.sc) { W.sc = new THREE.Scene(); W.sc.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff }); W.rt = new THREE.WebGLRenderTarget(4, 4); W.cam = new THREE.PerspectiveCamera(60, 1, .1, 10); }
  const back = [], rt0 = renderer.getRenderTarget(), xr = renderer.xr.enabled, sa = renderer.shadowMap.autoUpdate; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
  try { for (const m of L) { if (!m.parent) continue; back.push([m, m.parent, m.parent.children.indexOf(m), m.visible, m.frustumCulled, m.matrixWorld.clone()]); W.sc.add(m); m.visible = true; m.frustumCulled = false; }
    renderer.setRenderTarget(W.rt); renderer.render(W.sc, W.cam); W.n += back.length; }
  catch (e) { console.warn('draw warm', e); }
  finally { renderer.setRenderTarget(rt0); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sa;
    for (let i = back.length - 1; i >= 0; i--) { const [m, par, idx, v, fc] = back[i]; par.children.splice(Math.min(idx, par.children.length), 0, m); W.sc.children.splice(W.sc.children.indexOf(m), 1); m.parent = par; m.visible = v; m.frustumCulled = fc; }
    for (const [m, , , , , mw] of back) { m.matrixWorld.copy(mw); m.traverse(q => { if (q !== m) q.updateMatrixWorld(true); }); } } }   /* (1929 regression: static pieces -- matrixAutoUpdate off -- kept the temp scene's world matrix: drawn off at the origin, their colliders in place) their world matrices put back exactly */
/* (the stability worker's finding) compile the variant PLAY draws: through the look's half-float target (10_update wuPathCompile), not the canvas */
function conPathCompile(o) { if (typeof wuPathCompile === 'function') return wuPathCompile(o, scene); return renderer.compile(o, camera, scene); }
function conWarmTick() { const W = CON.warmQ; if (!W || W.done) return; const t0 = performance.now();
  while (W.q.length && performance.now() - t0 < 6) { const o = W.q.shift();
    try { if (o === 'arena') { if (typeof arnBuild === 'function' && !ARN.built) arnBuild(); if (ARN.g) ARN.g.visible = false; try { if (typeof ballModelTick === 'function' && ARN.ball) ballModelTick(); } catch (e) {} }   /* (the arrival freeze) his textured ball GLB: its load starts now, not on the first arena tick */
      else if (o === 'ballWait') { if (typeof BALLM !== 'undefined' && BALLM.loading && performance.now() - W.t0 < 15000) { W.q.unshift('ballWait'); break; } if (typeof BALLM !== 'undefined' && BALLM.g) W.q.unshift({ envO: BALLM.g }); }
      else if (o === 'arenaKids') { if (!CONDR.on || !ARN.g) continue; const L = [], T = new Set(); for (const q of ARN.g.children) L.push(q); for (const [q] of CON.hidVis || []) if (!CON.skySet || !CON.skySet.has(q)) L.push(q);   /* (WARP DE-RES, Colin's arrival freeze) the stadium's pieces + the arena's sky layers: one compile each, a frame budget at a time; then their textures */
        for (const q of L) q.traverse(m => { const M = m.material; for (const mm of Array.isArray(M) ? M : M ? [M] : []) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap']) if (mm[k] && mm[k].isTexture) T.add(mm[k]); });
        for (const q of scene.children) if (q !== CON.g && q !== ARN.g && q.visible && !L.includes(q) && !q.isLight) L.push(q);   /* + everything else that stays (her model, the effects): their programs change with the arena's environment */
        const DQ = []; for (const q of L) conDrawWarmQ(q, DQ); W.q.unshift(...L.map(q => ({ envO: q })), ...[...T].map(t => ({ tex: t })), ...DQ); }
      else if (o.envO) { const q = o.envO, v = q.visible, e0 = scene.environment, b0 = scene.background, gv = CON.g.visible, av = ARN.g ? ARN.g.visible : false, hv = [];   /* compiled in the ARENA's state (its environment, its lights on, the hub's off): the keys it will draw with */
        q.visible = true; CON.g.visible = false; if (ARN.g) ARN.g.visible = true; for (const [h, hv0] of CON.hidVis || []) { hv.push([h, h.visible]); h.visible = hv0; } if (CON.env0) scene.environment = CON.env0; if (CON.bg0) scene.background = CON.bg0;
        try { if (typeof kSweep === 'function') kSweep(q); if (typeof giSweep === 'function') giSweep(q); conPathCompile(q); } finally { q.visible = v; scene.environment = e0; scene.background = b0; CON.g.visible = gv; if (ARN.g) ARN.g.visible = av; for (const [h, x] of hv) h.visible = x; } }
      else if (o.tex) { try { renderer.initTexture(o.tex); } catch (e) {} }
      else if (o.drawO) conDrawWarm(o.drawO);
      else { const v = o.visible; o.visible = true; try { if (typeof kSweep === 'function') kSweep(o); if (typeof giSweep === 'function') giSweep(o); conPathCompile(o); } finally { o.visible = v; } } } catch (e) { console.warn('construct prewarm', e); } }
  W.ms += performance.now() - t0; if (!W.q.length) { W.done = true; W.total = performance.now() - W.t0; } }
// ARRIVAL: where each destination puts her (and what it switches on)
function conArrive(id) { const P = player;
  if (id === 'arena') { try { if (!ARN.built) arnBuild(); ARN.on = true; if (ARN.g) ARN.g.visible = true; if (typeof arnBoot === 'function') arnBoot(); } /* the same set-up as booting ?sb=arena: its perf rows, the BALL CAM button, the skates (05y arnBoot) */ catch (e) { console.warn('construct arena', e); } P.pos.set(ARN.c.x - 12, .2, ARN.c.z); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI / 2; return; }
  { const sp = conDropPt(); P.pos.set(sp[0], (CONDROP.land && CONDROP.land.top != null ? CONDROP.land.top : SLICE.spawn[1] || 0), sp[2]); } P.vel.set(0, 0, 0); camYaw = P.yaw = 0; }   /* (DROP POINTS) */
// ================================================================ THE PRESENCE + THE CALL ZONE (Colin, Dec 11: the centerpiece "walkable: stepping onto
// different parts of it activates different things and the centerpiece transforms to show them -- like the Power Rangers command centre AI, a presence that
// reacts"). THE PRESENCE: a holographic MASK of cubes (a brow, two eye slits, a bar mouth, a crest) floating in the beam over the dais. It always turns to
// face her; its eyes come up as she nears; when she steps on a pad it glances at that pad and speaks a beat. THE CALL PLATE (the walk-on zone at the hub's
// foot, between the pads): stepping on it CALLS it -- it descends toward her eye line and speaks (the mouth bars + soft beeps), the RING tilts down toward
// her, the BEAM warms to magenta, a hologram steps aside while it talks. One holo draw (its own small shader), the plate one more.
const CONP = { y0: 6.8, yCall: 3.9, yHolo: 9.6, near: 18, talk: 0, look: null, lookT: 0, call: 0, eye: .3, mouth: 0, tilt: 0, yaw: 0, beeps: 0 };
function conPresenceGeo() { const L = [], add = (w, h, d, x, y, z, r, rz = 0, m = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); if (rz) g.rotateZ(rz); g.translate(x, y, z);
    const n = g.attributes.position.count; g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n).fill(r), 1)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(n).fill(m), 1)); L.push(g); };
  for (let i = 0; i < 26; i++) { const a = i * Math.PI * 2 / 26, x = 1.55 * Math.sin(a), y = 1.95 * Math.cos(a) - .1; add(.34, .34, .34, x, y, -.12 * Math.abs(Math.cos(a)), 0); }   /* the face's outline */
  for (const sd of [-1, 1]) { add(1.05, .15, .2, sd * .55, .62, .1, 0, sd * -.2); add(.72, .17, .16, sd * .55, .28, .12, 1); add(.4, .5, .12, sd * 1.05, -.35, .02, 0, sd * .25); }   /* brow, EYES, cheek plates */
  add(.14, .5, .14, 0, .08, .14, 0); for (let k = 0; k < 5; k++) add(.13, .28, .14, (k - 2) * .22, -.78, .12, 2, 0, k);   /* the nose bridge, the MOUTH bars */
  for (let k = -1; k <= 1; k++) add(.18, .7 - Math.abs(k) * .2, .18, k * .42, 2.2 - Math.abs(k) * .15, -.1, 0, k * -.25);   /* the crest */
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }
function conPresenceBuild(G) { const m = new THREE.Mesh(conPresenceGeo(), new THREE.ShaderMaterial({ uniforms: { uT: CONU.uT, uEye: { value: .3 }, uMouth: { value: 0 }, uCol: { value: new THREE.Color(0x3fe8ff).convertSRGBToLinear() }, uA: { value: .85 }, uHvn: { value: CONPAL.hv ? 1 : 0 } },
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `attribute float aR, aM; uniform float uT, uMouth; varying float vR, vY; varying vec3 vN, vV;
      void main() { vec3 p = position; if (aR > 1.5) p.y = -.78 + (p.y + .78) * (1. + uMouth * 2.4 * abs(sin(uT * 11. + aM * 1.7)));   /* the mouth bars speak */
        vR = aR; vY = p.y; vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uEye, uMouth, uA, uHvn; uniform vec3 uCol; varying float vR, vY; varying vec3 vN, vV;
      void main() { float fr = pow(clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.), 2.), scan = .75 + .25 * step(.5, fract(vY * 7. - uT * 1.3)), flick = .94 + .06 * sin(uT * 31.);
        /* on a WHITE room a light hologram vanishes: the body is a deep navy volume edged in its colour, the eyes + mouth glow past the bloom */
        vec3 body = mix(vec3(.015, .03, .09), uCol * .9, .25 + .75 * fr) * scan * flick;
        if (uHvn > .5) body = mix(vec3(.5, .38, .19), vec3(1., .95, .84), .2 + .8 * fr) * scan * flick + uCol * fr * .35;   /* (1731, heaven) a champagne-gold volume, white at the rim, a cyan edge -- it still reads on the white room by its depth */
        vec3 c = vR < .5 ? body : vR < 1.5 ? uCol * (1. + 2.4 * uEye) + vec3(.6, .8, .8) * uEye : uCol * (1.2 + 1.6 * uMouth);
        gl_FragColor = vec4(c, (vR < .5 ? .93 + .07 * fr : 1.) * uA); }` }));
  m.position.set(CON.c.x, CONP.y0, CON.c.z); m.frustumCulled = false; m.renderOrder = 6; G.add(m); CON.pres = m;
  // the CALL plate: a socket ring (pink) + a plate that sinks (the hub's front foot, between the pads)
  const x = CON.c.x, z = CON.c.z + CON.callZ * CON.s, PL = [], col = CONC.pink;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, Fi = { x: x + 1.4 * Math.sin(a), z: z + 1.4 * Math.cos(a), ry: a }; conBlk(CON.callL, Fi, 1.14, .24, .44, 0, .12, 0, CONC.white, { ch: .05 }); conGlow(CON.callL, Fi, 1.08, .05, .05, 0, .25, -.2, col, 1.5); }
  conBlk(PL, { x: 0, z: 0, ry: 0 }, 2.0, .16, 2.0, 0, 0, 0, CONC.white, { ch: .06 }); conGlow(PL, { x: 0, z: 0, ry: 0 }, 2.02, .04, 2.02, 0, -.05, 0, col, 1.2);
  for (const sd of [-1, 1]) conGlow(PL, { x: 0, z: 0, ry: 0 }, .7, .04, .12, sd * .3, .085, .25, col, 1.6, { ry: sd * .5 });   /* a chevron pointing at the hub */
  const plate = new THREE.Mesh(conMerge(PL), conMat(CONP.gk = { value: 2.2 })); plate.position.set(x, .1, z); plate.frustumCulled = false; G.add(plate);
  CONP.plate = { m: plate, x, z, down: 0, box: { x, z, c: 1, s: 0, hx: 1.0, hz: 1.0, y0: 0, y1: .18 } }; CON.boxes.push(CONP.plate.box); }
// each frame (in the hall): where it looks, how high it floats, the call, the ring's tilt, the beam's warmth
const _cpW = new THREE.Color(0x3fe8ff).convertSRGBToLinear(), _cpM = new THREE.Color(0xff4fd2).convertSRGBToLinear();
function conPresenceTick(dt) { const P = player, M = CON.pres, U = M.material.uniforms, Pl = CONP.plate, c = CON.c; if (!M) return;
  const dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz);
  // the call plate under her
  const onCall = Math.hypot(P.pos.x - Pl.x, P.pos.z - Pl.z) < 1.05 && P.pos.y < .5 && P.grounded;
  if (onCall && CONP.call <= 0) { CONP.talk = 2.6; CONP.beeps = 0; try { sfxSet('imp_metal', .4, 1.2, 1.35); } catch (e) {} }
  CONP.call = onCall ? Math.min(1, CONP.call + dt * 1.6) : Math.max(0, CONP.call - dt * .9);
  Pl.down += ((onCall ? 1 : 0) - Pl.down) * Math.min(1, dt * 12); Pl.m.position.y = .1 - .08 * Pl.down; Pl.box.y1 = .18 - .08 * Pl.down; CONP.gk.value = 2.2 + 3.8 * Pl.down;
  // speaking: the mouth bars + soft beeps (a talk beat)
  if (CONP.talk > 0) { CONP.talk -= dt; CONP.beeps -= dt; if (CONP.beeps <= 0 && CONP.talk > .3) { CONP.beeps = .14 + Math.random() * .12; try { if (typeof sfxBeep === 'function') sfxBeep(520 + Math.random() * 380, .05); } catch (e) {} } }
  CONP.mouth += ((CONP.talk > 0 ? 1 : 0) - CONP.mouth) * Math.min(1, dt * 10); U.uMouth.value = CONP.mouth;
  // where it looks: a pad she just pressed (a beat), else her once she is near, else a slow scan
  if (CONP.lookT > 0) CONP.lookT -= dt;
  let ty; if (CONP.lookT > 0 && CONP.look) ty = Math.atan2(CONP.look.x - c.x, CONP.look.z - c.z); else if (d < CONP.near + 10) ty = Math.atan2(dx, dz); else ty = Math.sin(CON.t * .2) * .8;
  let dy = ty - CONP.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); CONP.yaw += dy * Math.min(1, dt * 2.5); M.rotation.y = CONP.yaw;
  const fo = 1.7 + .5 * CONP.call; M.position.x = c.x + Math.sin(CONP.yaw) * fo; M.position.z = c.z + Math.cos(CONP.yaw) * fo;   /* it floats OUT of the beam toward whoever it faces (inside the column the beam washed its face) */
  const near = Math.min(1, Math.max(0, (CONP.near + 8 - d) / 10)); CONP.eye += ((.3 + .5 * near + .8 * CONP.call) - CONP.eye) * Math.min(1, dt * 4); U.uEye.value = CONP.eye;
  // how high: low when called, high while a hologram shows, else its rest; it leans toward her when called
  const holo = !!CON.arm && CONP.call < .05, yT = CONP.call > .05 ? CONP.y0 + (CONP.yCall - CONP.y0) * CONP.call : holo ? CONP.yHolo : CONP.y0;
  M.position.y += (yT + Math.sin(CON.t * 1.1) * .12 - M.position.y) * Math.min(1, dt * 2.2); M.rotation.x = -.22 * CONP.call; M.scale.setScalar(1.8 * (1 + .12 * CONP.call));
  U.uCol.value.copy(_cpW).lerp(_cpM, CONP.call * .7);
  // THE TRANSFORM: the ring tilts down toward her (its ride paused while tilted), the beam warms
  CONP.tilt += (CONP.call * .26 - CONP.tilt) * Math.min(1, dt * 1.8); const ta = Math.atan2(dx, dz);
  CON.ring.rotation.set(CONP.tilt * Math.cos(ta), CON.ringA, -CONP.tilt * Math.sin(ta), 'YXZ'); if (CON.ringMir) CON.ringMir.rotation.copy(CON.ring.rotation);
  if (CON.beamM.material.uniforms.uBC) CON.beamM.material.uniforms.uBC.value.copy(_cpW).lerp(_cpM, CONP.call); }
// ================================================================ THE DETAIL PASS (Colin, Dec 11: "it's very plain -- add detail the same way the game is
// built ... keep it bright and clean"):
//   BREAKABLES: white structures of the game's own 0.5 m BLOCKS (01 cells: real collision, rockets / melee / slam carve them, loose pieces fall, and they
//     REBUILD themselves -- the cyan scan-in -- 6 s after the last hit): four pillars, a low wall, a stepped stack.
//   LOOSE CUBES: low floating cubes she can stand on, KNOCK around (bump, melee, shots, blasts: 03 / 05 / 09 hooks beside the arena ball's) -- they tumble,
//     then drift back to their spot. One instanced draw (the floating cubes' program).
//   PARTICLE ZONES: fields of small square DATA BITS (points, no glow) that flow on their own and PART round her as she walks through (pushed by her body +
//     her speed), then flow back. One draw for all zones; updated only near her.
//   PANEL LINES: faint seams on every white block (the block shader, world-space; perf CONSTRUCT PANEL LINES).
const CONL = { n: 22, list: [], k: 2.6, damp: 1.6, mesh: null,
  /* (1727, Colin: "every cube a different shade of WHITE / GREY"; "when she runs into one it ROTATES a little and springs back to its rest pose, with a nice hollow
     sound per hit") KNOCK SPRING (default): her bump = an angular kick from the hit direction (it tips away from her) + a small nudge, the orientation SPRINGS back to
     its rest pose (rk / rc: under-damped, ~.6 s), a hollow PLUNK per hit (conPlunk: muffled wood / plastic, the cube's own pitch by its size, once per hit, .3 s
     cooldown, the volume by her speed). OLD = the 1700s push + free spin. Perf LOOK: CONSTRUCT CUBE KNOCK. */
  knock: (() => { try { return localStorage.getItem('santa.conKnock') !== 'OLD'; } catch (e) { return true; } })(), rk: 120, rc: 9, kick: .38, cd: .3 };
const CONPZ = { zones: [], N: 420, pts: null, on: CON.pz0 !== false };
function conBreakables() { const c = CON.c, cx = i => Math.floor((c.x + i) / CELL), cz = k => Math.floor((c.z + k) / CELL), W = 0xf2f1f6, P2 = 0xdcdbe6, CY = 0xbff3ff;
  CON.sids = []; const box = (x0, z0, w, d, h, col) => { const sid = nextSid++; CON.sids.push(sid); const i0 = cx(x0), k0 = cz(z0), K = []; recording = true;
    try { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) { addCell(i0 + i, j, k0 + k, col(i, j, k), sid); K.push(key(i0 + i, j, k0 + k)); } } finally { recording = false; }
    try { cullKeys(K); } catch (e) {} CON.cellN = (CON.cellN || 0) + K.length; };
  const ring = (i, j, k) => j % 4 === 3 ? CY : (i + k + j) % 5 === 0 ? P2 : W;
  for (const [ph, r] of CONLAY.on ? [[1.29, 22], [1.86, 22], [-1.29, 22], [-1.86, 22]] : [[1.35, 21], [-1.35, 21], [2.6, 21.5], [-2.6, 21.5]]) box(r * Math.sin(ph) - .75, r * Math.cos(ph) - .75, 3, 3, 8, ring);   /* four pillars, 4 m (CIRCLE: flanking the east + west doorways) */
  if (!CONLAY.on) box(21.5, 13.5, 2, 12, 3, (i, j, k) => j === 2 ? CY : (k % 3 === 0 ? P2 : W));   /* a low wall, 6 m (CIRCLE: none -- it stood across the east doorway) */
  const SX = CONLAY.on ? -32.5 : -21, SZ = CONLAY.on ? 2.5 : 15.5;   /* the stepped stack (CIRCLE: in the WEST room) */
  { const sid = nextSid++, K = []; CON.sids.push(sid); recording = true; try { for (let L = 0; L < 3; L++) { const s = 6 - 2 * L, o = L; for (let i = 0; i < s; i++) for (let k = 0; k < s; k++) for (let j = L * 2; j < L * 2 + 2; j++) {
      const I = cx(SX) + o + i, Kk = cz(SZ) + o + k; addCell(I, j, Kk, j === L * 2 + 1 && (i === 0 || k === 0 || i === s - 1 || k === s - 1) ? CY : W, sid); K.push(key(I, j, Kk)); } } } finally { recording = false; } try { cullKeys(K); } catch (e) {} CON.cellN += K.length; }   /* a stepped stack */
  try { cellsDirty(); } catch (e) {} }
// the loose cubes: home spots in the open floor (a mid band off the routes), each a little physics body pulled back to its home
function conLooseBuild(G, mat) { const c = CON.c, rng = conRng(31); CONL.list = [];
  for (let t = 0; CONL.list.length < CONL.n && t < 400; t++) { const a = rng() * Math.PI * 2, r = 14 + rng() * 13, x = c.x + r * Math.sin(a), z = c.z + r * Math.cos(a), sz = .9 + rng() * .8, y = 1.2 + rng() * 3.6;
    if (Math.abs(x - c.x) < 4 && z - c.z > 8) continue;   /* her arrival lane */
    if (CONLAY.on && (Math.abs(x - CON.sc.x) < 16 && z - CON.sc.z > -10 || CONLAY.rooms.some(q => Math.hypot(x - q.x, z - q.z) < q.r + 2))) continue;   /* (CIRCLE) off the set, out of the doorways */
    if (!CONHUB.motes && r < 22) continue;   /* (strip-back) only out by the wall: they frame the space */
    if (CON.boxes.some(b => Math.hypot(b.x - x, b.z - z) < Math.max(b.hx, b.hz) + 2.2)) continue; if (CONL.list.some(L => Math.hypot(L.h.x - x, L.h.z - z) < 3.2)) continue; if (Math.hypot(x - c.x, z - (c.z - 27 * CON.s)) < 12) continue;
    const L = { h: new THREE.Vector3(x, y, z), p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rng(), rng() * 6, rng())), w: new THREE.Vector3(), sz, ph: rng() * 7, f: (150 + 230 * (1.7 - sz) / .8) * (.88 + rng() * .24), bumpT: -9, box: { x, z, c: 1, s: 0, hx: sz / 2, hz: sz / 2, y0: y - sz / 2, y1: y + sz / 2, loose: 1 }, hitT: -9 };
    L.q0 = L.q.clone(); CONL.list.push(L); CON.boxes.push(L.box); }
  const m = new THREE.InstancedMesh(CON.cubes.geometry, mat, CONL.list.length); m.frustumCulled = false; conShades(m, 41); G.add(m); CONL.mesh = m; conLooseTick(0); }
/* every cube its own shade of white / grey (instance colour; warm-neutral, .7 - 1) */
function conShades(m, seed) { if (!CONPAL.on) return; const r = conRng(seed), C = new THREE.Color(); for (let i = 0; i < m.count; i++) { const l = CONPAL.dark ? .6 + .75 * Math.pow(r(), .7) : .7 + .3 * Math.pow(r(), .7); m.setColorAt(i, C.setRGB(l * (1 + r() * .015), l, l * (.985 + r() * .015))); } if (m.instanceColor) m.instanceColor.needsUpdate = true; }
const _clq = new THREE.Quaternion(), _clq2 = new THREE.Quaternion(), _clv = new THREE.Vector3(), _cnkA = new THREE.Vector3();
function conLooseTick(dt) { const m = CONL.mesh; if (!m) return; const t = CON.t;
  for (let i = 0; i < CONL.list.length; i++) { const L = CONL.list[i], p = L.p, v = L.v;
    if (dt > 0) { const bob = Math.sin(t * .8 + L.ph) * .15; _clv.copy(L.h).setY(L.h.y + bob).sub(p); v.addScaledVector(_clv, CONL.k * dt); v.multiplyScalar(Math.exp(-CONL.damp * dt)); p.addScaledVector(v, dt);
      if (p.y < L.sz / 2) { p.y = L.sz / 2; if (v.y < 0) v.y *= -.4; }
      if (CONL.knock && L.q0) { /* the orientation spring: w += -rk * (the rotation from rest, as a vector) dt, damped */ _clq.copy(L.q).multiply(_clq2.copy(L.q0).invert()); if (_clq.w < 0) { _clq.x = -_clq.x; _clq.y = -_clq.y; _clq.z = -_clq.z; _clq.w = -_clq.w; }
        const sh = Math.sqrt(_clq.x * _clq.x + _clq.y * _clq.y + _clq.z * _clq.z); if (sh > 1e-6) { const ang = 2 * Math.atan2(sh, _clq.w); L.w.x -= CONL.rk * _clq.x / sh * ang * dt; L.w.y -= CONL.rk * _clq.y / sh * ang * dt; L.w.z -= CONL.rk * _clq.z / sh * ang * dt; }
        L.w.multiplyScalar(Math.exp(-CONL.rc * dt)); }
      const wl = L.w.length(); if (wl > 1e-4) { _clq.setFromAxisAngle(_clv.copy(L.w).divideScalar(wl), wl * dt); L.q.premultiply(_clq); if (!CONL.knock) L.w.multiplyScalar(Math.exp(-1.2 * dt)); } }
    const B = L.box, h = L.sz / 2; B.x = p.x; B.z = p.z; B.y0 = p.y - h; B.y1 = p.y + h;
    m.setMatrixAt(i, _cM.compose(p, L.q, _cS.setScalar(L.sz))); }
  m.instanceMatrix.needsUpdate = true; }
function conLooseKick(L, imp, spin = 1) { L.v.add(imp); L.w.x += (Math.random() - .5) * 6 * spin; L.w.y += (Math.random() - .5) * 6 * spin; L.w.z += (Math.random() - .5) * 6 * spin; L.hitT = CON.t;
  if (imp.length() > 4) { try { sfxSet('imp_metal', Math.min(.5, imp.length() * .03), 1.3, 1.6); } catch (e) {} } }
const _clI = new THREE.Vector3();
function conLooseOn() { return CON && CON.on && CON.built && (CON.st === 'hall' || CON.st === 'dissolve') && CONL.list.length; }
// 09 bullets: the impact point inside a cube = it takes the shot (a push along the bullet + a spin)
function conShot(p, dir, dmg) { if (!conLooseOn()) return false; for (const L of CONL.list) { { const dx = p.x - L.p.x, dy = p.y - L.p.y, dz = p.z - L.p.z; if (dx * dx + dy * dy + dz * dz > (L.sz * .62) ** 2) continue; } conLooseKick(L, _clI.copy(dir).multiplyScalar(2.5 + Math.min(10, (dmg || 10) * .12)), .6); return true; } return false; }
// 09 melee: the swing's segment passes a cube = a strong knock along the swing
function conMelee(a, b, m, push) { if (!conLooseOn()) return null; for (const L of CONL.list) { if (segDist(L.p, a, b) > L.sz * .6 + .3) continue; const k = m.hitT.get(L); if (k !== undefined && m.t - k < .25) continue; m.hitT.set(L, m.t);
    conLooseKick(L, _clI.copy(push).setY(0).normalize().multiplyScalar(m.fin ? 16 : 11).setY(m.air ? 6 : 3.5), 1.4); return L.p.clone(); } return null; }
// 03 blasts: every cube in reach is thrown out from it; 05 solids: rockets burst on a cube, grenades bounce off it
function conBlast(p, R, power = 1) { if (!conLooseOn()) return; for (const L of CONL.list) { const d = L.p.distanceTo(p), reach = R * 2.4 + L.sz; if (d > reach) continue; const f = (1 - d / reach) * 18 * power;
    conLooseKick(L, _clI.copy(L.p).sub(p).normalize().multiplyScalar(f).setY(Math.max(3, f * .4)), 1.6); } }
function conSolid(p) { if (!conLooseOn()) return false; for (const L of CONL.list) { const dx = p.x - L.p.x, dy = p.y - L.p.y, dz = p.z - L.p.z; if (dx * dx + dy * dy + dz * dz < (L.sz * .55) ** 2) return true; } return false; } /* (Colin 1807: solidAt is also handed plain {x,y,z} points -- skates fold in the hub threw) */
// her body: walking / dashing into one shoves it (called by conPush when she meets a loose box from the side)
function conLooseBump(B, nx, nz, P) { const L = CONL.list.find(q => q.box === B); if (!L) return; const sp = Math.hypot(P.vel.x, P.vel.z) || (P.sk ? Math.hypot(P.sk.v.x, P.sk.v.z) : 0);
  if (CONL.knock) { if (CON.t - L.bumpT < CONL.cd || sp < .6) return; L.bumpT = CON.t;   /* her into it along -n: it TIPS away (axis = up x the hit dir), a small nudge, a plunk */
    _cnkA.set(-nz, 0, nx); /* = up x (-nx, 0, -nz) */ L.w.addScaledVector(_cnkA, Math.min(7, 1.6 + sp * CONL.kick * 2)); L.w.y += (Math.random() - .5) * .8; L.v.x -= nx * Math.min(1.2, sp * .12); L.v.z -= nz * Math.min(1.2, sp * .12); L.hitT = CON.t;
    conPlunk(L.f, Math.min(.55, .12 + sp * .05)); return; }
  if (sp < 1) return; conLooseKick(L, _clI.set(-nx, .15, -nz).multiplyScalar(sp * .9), .5); }
// ---- the PARTICLE ZONES: data bits that flow + part round her
function conPartBuild(G) { const c = CON.c, Z = CONPZ.zones;
  Z.push({ x: c.x - (CON.sig ? 18 : 15.5), z: c.z - 6, r: 4.6, h: 5, flow: 'up', col: CONPAL.hv ? [0x3fe8ff, 0xffffff, 0xffe2a8] : CONPAL.dark ? [0x3fe8ff, 0xff4fd2, 0xbff3ff] : [0x3fe8ff, 0xffffff, 0x9b6bff] });   /* a slow column of motes rising (left) */
  Z.push({ x: c.x, z: c.z + (CON_DEST.length > 2 ? 30 : 19.5), r: 7, h: 1.6, flow: 'river', col: CONPAL.hv ? [0x3fe8ff, 0xffffff, 0xffe9c4] : [0x3fe8ff, 0xff4fd2, 0xffffff], w: 2.4 });   /* a river of bits crossing her arrival lane */
  Z.push({ x: c.x + (CON.sig ? 18.5 : 16), z: c.z - 4, r: 4, h: 4, flow: 'swirl', col: CONPAL.hv ? [0xffffff, 0xffd25a, 0xbff3ff] : [0xff4fd2, 0xffd25a, 0xffffff] });   /* a swirl (right) */
  const N = CONPZ.N * Z.length, P = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N), rng = conRng(91); CONPZ.v = new Float32Array(N * 3); CONPZ.home = [];
  Z.forEach((z, zi) => { for (let n = 0; n < CONPZ.N; n++) { const i = zi * CONPZ.N + n, a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * z.r;
      let x = z.x + r * Math.sin(a), y = .2 + rng() * z.h, zz = z.z + r * Math.cos(a); if (z.flow === 'river') { x = z.x - z.r + rng() * 2 * z.r; zz = z.z + (rng() - .5) * z.w; y = .15 + rng() * z.h; }
      P.set([x, y, zz], i * 3); _cC.setHex(z.col[n % 3]).convertSRGBToLinear(); C.set([_cC.r, _cC.g, _cC.b], i * 3); S[i] = .07 + rng() * .09; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uScale: { value: 400 }, uT: CONU.uT }, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'attribute float aS; uniform float uScale; varying vec3 vC; void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = clamp(aS * uScale / -mv.z, 1., 24.); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; void main() { vec2 q = abs(gl_PointCoord - .5); float e = max(q.x, q.y); if (e > .5) discard; gl_FragColor = vec4(vC * (1.15 - e * .5), .92 - smoothstep(.36, .5, e) * .6); }' }));   /* a little SQUARE bit, not a glow dot */
  m.frustumCulled = false; m.renderOrder = 5; G.add(m); CONPZ.pts = m; }
function conPartTick(dt) { const m = CONPZ.pts; if (!m || !CONPZ.on || dt <= 0) return; const P = player, pos = m.geometry.attributes.position, A = pos.array, V = CONPZ.v, t = CON.t;
  try { renderer.getDrawingBufferSize(_cV); m.material.uniforms.uScale.value = _cV.y * .5 / Math.tan(camera.fov * Math.PI / 360); } catch (e) {}
  let any = false; const vx = P.vel.x, vz = P.vel.z, py = P.pos.y + .9;
  CONPZ.zones.forEach((z, zi) => { if (Math.hypot(P.pos.x - z.x, P.pos.z - z.z) > 40) return; any = true; const i0 = zi * CONPZ.N;
    for (let n = 0; n < CONPZ.N; n++) { const i = (i0 + n) * 3; let x = A[i], y = A[i + 1], zz = A[i + 2], ux = V[i], uy = V[i + 1], uz = V[i + 2];
      // the flow it wants
      let fx = 0, fy = 0, fz = 0; const dx0 = x - z.x, dz0 = zz - z.z, r0 = Math.hypot(dx0, dz0) || 1;
      if (z.flow === 'up') { fy = .55; fx = -dz0 / r0 * .25; fz = dx0 / r0 * .25; }
      else if (z.flow === 'swirl') { fx = -dz0 / r0 * 1.6 - dx0 * .12; fz = dx0 / r0 * 1.6 - dz0 * .12; fy = Math.sin(t * .7 + n) * .25; }
      else { fx = 1.4; fz = Math.sin(x * .6 + t) * .3; fy = Math.sin(t * 1.3 + n * .7) * .12; }
      ux += (fx - ux) * Math.min(1, dt * 1.5); uy += (fy - uy) * Math.min(1, dt * 1.5); uz += (fz - uz) * Math.min(1, dt * 1.5);
      // her body parts them: pushed out of a 1.7 m bubble round her, dragged along by her speed
      const hx = x - P.pos.x, hy = (y - py) * 1.3, hz = zz - P.pos.z, d2 = hx * hx + hy * hy + hz * hz;
      if (d2 < 2.9) { const d = Math.sqrt(d2) || .01, k = (1.7 - d) / 1.7; ux += (hx / d * 9 + vx * .7) * k * dt * 6; uy += (hy / d * 5 + .6) * k * dt * 6; uz += (hz / d * 9 + vz * .7) * k * dt * 6; }
      x += ux * dt; y += uy * dt; zz += uz * dt;
      // keep each in its zone (wrap the flow round)
      if (z.flow === 'river') { if (x > z.x + z.r) x -= 2 * z.r; if (x < z.x - z.r) x += 2 * z.r; if (Math.abs(zz - z.z) > z.w) { zz = z.z + Math.sign(zz - z.z) * z.w * .98; uz *= -.3; } if (y > z.h + 1.5) uy -= dt * 3; if (y < .1) { y = .1; uy = Math.abs(uy); } }
      else { if (y > z.h) { y = .2; } if (y < .1) { y = .1; uy = Math.abs(uy); } const dx = x - z.x, dz = zz - z.z, r = Math.hypot(dx, dz); if (r > z.r) { x = z.x + dx / r * z.r * .97; zz = z.z + dz / r * z.r * .97; ux *= -.2; uz *= -.2; } }
      A[i] = x; A[i + 1] = y; A[i + 2] = zz; V[i] = ux; V[i + 1] = uy; V[i + 2] = uz; } });
  if (any) pos.needsUpdate = true; }
// ---- THE BUILD
function conBuild() { if (CON.built) return; CON.built = true; const c = CON.c, R = CON.R, s = CON.s, G = CON.g = new THREE.Group(); G.name = 'the construct'; scene.add(G);
  const rng = conRng(77), L = [], La = [], Lt = [], PL = [], mat = conMat(), arches = [];
  CON.arches = arches;   /* (Dec 11) no bay arches: ONE GATE + the PADS (conGateBuild / conPadsBuild) */
  if (CON.sig) { conSigilBase(Lt, c); if (CONHUB.sigil) conSigilBuild(G); } else conCenterPad(Lt, c); if (CONLAY.on) conLayWalls(L); else conWall(L, c, R);   /* (1680) the flat pad replaced the stepped tower */ if (CONLAY.on) conLayBlocks(La, rng); else conBlocks(La, c, R, rng);
  try { conTsBuild(G, La, mat); } catch (e) { console.warn('hub title set', e); CONTS.err = String(e && e.message || e); } conPadsBuild(G, La, mat); if (CONTS.root) try { conStandBuild(G); } catch (e) { console.warn('hub stand', e); } try { conTilesBuild(G); } catch (e) { console.warn('hub tiles', e); } conHoloBootMake(G); try { conPlaques(G); } catch (e) { console.warn('construct plaques', e); } CON.callL = La; if (CONHUB.holos) conPresenceBuild(G);
  const hall = new THREE.Mesh(conMerge(L), mat), tower = new THREE.Mesh(conMerge(Lt), mat), archM = new THREE.Mesh(conMerge(La), mat);   /* the wall / the hub / the arches + blocks: 3 draws, one program */
  for (const m of [hall, tower, archM]) { m.frustumCulled = false; G.add(m); } CON.hall = hall; CON.tower = tower; CON.archM = archM; try { conDestBuild(G); } catch (e) { console.warn('dest screen', e); CONDSC.err = String(e && e.message || e); } try { conStationBuild(G); } catch (e) { console.warn('stations', e); CONSTN.err = String(e && e.message || e); } try { conCoreBuild(G); } catch (e) { console.warn('hub core', e); CONCORE.on = false; CONCORE.err = String(e && e.message || e); } try { conDistricts(G); conDistUpper(G); conGarageWall(G); } catch (e) { console.warn('hub districts', e); CONDS.err = String(e && e.message || e); }
  // the ring
  const rg = conRingGeo(CON.ringR), rmat = conMat(); rmat.userData.uLoc = { value: 1 }; const ring = new THREE.Mesh(rg, rmat);   /* its own material (same program): textures in its own space, they ride the turn */ ring.position.set(c.x, CON.ringY, c.z); ring.frustumCulled = false; G.add(ring); CON.ring = ring;
  CON.ringAnn = { r0: CON.ringR - 1.2, r1: CON.ringR + 1.2, y: CON.ringY + .8, ring: 1 }; CON.ann.push(CON.ringAnn);
  // the floor
  const fl = new THREE.Mesh(new THREE.CircleGeometry(CONLAY.on ? CONLAY.Rf : R + 7, CONLAY.on ? 128 : 96).rotateX(-Math.PI / 2), conFloorMat(R, arches)); fl.position.set(c.x, 0, c.z); fl.receiveShadow = true; fl.renderOrder = -1; G.add(fl); CON.floor = fl;
  // the beam, the portals
  CON.beamM = conBeam(c, R); G.add(CON.beamM); CON.beamM.visible = CON.beam; conGateBuild(G, mat);
  // the floating cubes (one InstancedMesh): a high band over the hall + a mid band near the wall, each bobbing + turning
  { const L2 = []; conBlk(L2, { x: 0, z: 0, ry: 0 }, 1, 1, 1, 0, 0, 0, CONC.white, { ch: .07 }); conGlow(L2, { x: 0, z: 0, ry: 0 }, .62, .06, .02, 0, -.3, .505, CONC.cyan, 1.3); conGlow(L2, { x: 0, z: 0, ry: 0 }, .02, .06, .62, .505, -.3, 0, CONC.cyan, 1.3);
    conGlow(L2, { x: 0, z: 0, ry: 0 }, .06, .45, .02, -.3, .1, .505, CONC.cyan, 1.1); const g = conMerge(L2); g.attributes.aAO.array.fill(1);
    const N = 140, m = new THREE.InstancedMesh(g, mat, N); m.frustumCulled = false; CON.cubes = m; CON.cubeD = [];
    for (let i = 0; i < N; i++) { let x, y, z, r, a; for (let t = 0; t < 30; t++) { const hi = i < 84; a = rng() * Math.PI * 2; r = hi ? 4 + rng() * (R - 6) : R - 11 + rng() * 8; y = hi ? 20 + rng() * 15 : 6 + rng() * 12;
        if (r < CON.ringR + 3.5 && r > CON.ringR - 3.5 && y > 15 && y < 22) continue; if (r < 4 && y < 36) continue; if (!hi && y < 13 && arches.some(A => Math.abs(Math.atan2(Math.sin(a - A.phi), Math.cos(a - A.phi))) < .3)) continue; break; }
      x = c.x + r * Math.sin(a); z = c.z + r * Math.cos(a); CON.cubeD.push({ x, y, z, sz: .6 + Math.pow(rng(), 1.6) * 1.9, ph: rng() * 7, sp: (rng() - .5) * .5, ry: rng() * 7, rx: (rng() - .5) * .3 }); }
    m.count = Math.min(N, CON.cubesN); conShades(m, 17); G.add(m); conCubesTick(0); m.visible = CONHUB.motes; }
  conBreakables(); conLooseBuild(G, mat); if (CONHUB.motes) conPartBuild(G); else CONPZ.on = false;
  // the MIRROR set (the hall drawn flipped under the floor; shares every geometry + material)
  { const M = CON.mir = new THREE.Group(); M.scale.y = -1; M.position.set(0, 0, 0); const add = o => { o.frustumCulled = false; M.add(o); return o; };
    add(new THREE.Mesh(tower.geometry, mat)); add(new THREE.Mesh(archM.geometry, mat)); CON.mirHer = add(new THREE.Group()); CON.ringMir = add(new THREE.Mesh(rg, mat)); CON.ringMir.position.copy(ring.position);
    CON.beamMir = add(new THREE.Mesh(CON.beamM.geometry, CON.beamM.material)); const cm = new THREE.InstancedMesh(CON.cubes.geometry, mat, CON.cubes.instanceMatrix.count); cm.instanceMatrix = CON.cubes.instanceMatrix; if (CON.cubes.instanceColor) cm.instanceColor = CON.cubes.instanceColor; CON.cubesMir = add(cm); G.add(M); }
  conRefl(CON.refl);
  CON.env = conEnvMake(conEnvSize(scene.environment));
  for (const o of [hall, tower, archM, ring, fl, CON.beamM, CON.gate, CON.dial, CON.cubes, CON.sigM].filter(Boolean)) { const g = o.geometry; CON.draws++; CON.tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }
  { const dm = (typeof conDematRender === 'function'); scene.onBeforeRender = function () { conLight.apply(this, arguments); if (dm) try { conDematRender(); } catch (e) {} }; }
  try { conPathCompile(G); } catch (e) {}   /* every program now (the mirror's too): none mid-play */
  try { conGhostWarm(); } catch (e) {} try { if (CONDR.on) { const M = conDeresMake(); M.visible = true; conPathCompile(M); M.visible = false; } } catch (e) {}   /* (WARP DE-RES) its program, warm */
  try { conDiveWarm(); } catch (e) {}
  try { conBgWarm(); } catch (e) {}
  try { const X = [conWarpMake(), conDomeMake(), conGridMake(), conWaveGridMake()]; for (const o of X) o.visible = true; for (const o of X) conPathCompile(o); for (const o of X) o.visible = false; } catch (e) {}   /* + the way out's: the warp tunnel, the sky dome, the scan grid */
  if (!GF.mover) GF.mover = conMover; }
function conRefl(mode) { CON.refl = mode; if (!CON.floor) return; const m = CON.floor.material, mir = mode === 'MIRROR';
  m.emissiveIntensity = mode === 'PAINTED' ? (CONPAL.dark ? .35 : .7) : 0; CONU.uPT.value = mode === 'PAINTED' ? 2.4 : mode === 'MIRROR' ? .7 : 0; m.transparent = mir; m.opacity = mir ? .84 : 1; m.needsUpdate = true; m.depthWrite = true; CON.mir.visible = mir; CON.floor.renderOrder = mir ? 3 : -1; }
function conCubesTick(dt) { const m = CON.cubes; if (!m) return; const t = CON.t;
  for (let i = 0; i < m.count; i++) { const D = CON.cubeD[i]; _cE.set(D.rx, D.ry + t * D.sp, 0); m.setMatrixAt(i, _cM.compose(_cP.set(D.x, D.y + Math.sin(t * .6 + D.ph) * .35, D.z), _cQ.setFromEuler(_cE), _cS.setScalar(D.sz))); }
  m.instanceMatrix.needsUpdate = true; if (CON.cubesMir) CON.cubesMir.count = m.count; }
// ---- the dimension's light + what of the city is hidden (at every scene render: after the time of day, the backdrop ticks, the weather)
function conHideList() { const L = [], t = o => { if (o && o.isObject3D) L.push(o); };
  try { t(farG); } catch (e) {} try { mtnL.forEach(t); } catch (e) {} try { t(nightG); } catch (e) {} try { t(ground); } catch (e) {} try { rays.forEach(t); } catch (e) {} try { cybL.forEach(t); } catch (e) {}
  try { t(blfMesh); } catch (e) {} try { t(TBD.g); } catch (e) {} try { Object.values(HZN.g).forEach(t); } catch (e) {} try { t(SKYLIFE.g); } catch (e) {} try { SKL.g.forEach(t); } catch (e) {}
  try { t(SL.group); } catch (e) {} try { t(staticGroup); } catch (e) {}
  for (const o of L) if (o !== ground && !(typeof SL !== 'undefined' && o === SL.group) && o !== staticGroup) CON.skySet.add(o);
  for (const o of scene.children) if (o !== CON.g && (o.renderOrder <= -2 || o.renderOrder === 5) && !L.includes(o)) { L.push(o); CON.skySet.add(o); }
  for (const o of scene.children) if (o !== CON.g && !L.includes(o) && /^(street_|slm |crane$|sky freighter$|armCables$)/.test(o.name || '')) { L.push(o); if (/^(street_|crane$)/.test(o.name || '')) CON.cityOn.add(o); }   /* the city's own pieces (1.5 km off, still drawn when in the frustum) */   /* the sky layers (clouds, sky traffic, far rings) + the rain / snow sheets */
  return L; }
const _cnlC = new THREE.Color(), _cnlS = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* the hall's light rig (conLight + the build-up's start): DARK = the title stage's -- a dim violet hemisphere, a cool lilac key, a CYAN rim fill, dark fog close in */
const CONRIG = CONPAL.dark && CONPAL.on ? { hc: 0x6c66a0, hg: 0x120e1c, hi: .75, sc: 0xc8bcff, si: 1.05, fc: 0x3fd8ff, fi: .7, env: .6, fn: 30, ff: 150 }
  : { hc: 0xffffff, hg: CONPAL.on ? 0xe6e0d2 : 0xd6cfe4, hi: 1.55, sc: 0xfff5ec, si: 1.7, fc: 0xe8ecff, fi: .45, env: .85, fn: 55, ff: 210 };
/* TIME OF DAY IN THE HUB (his, on 1759: "switching TIME OF DAY doesn't change the background / sky / lighting at all ... I want to see EVERY area in EVERY time
   mode"): the hall's rig (above) was ONE fixed set written every frame over the city's time-of-day lights. Now, with the DARK hub look (the default), each time
   mode has its own variant of the hall's OWN palette (violet hemisphere, lilac key, cyan rim, the deep violet-black void) and the rig eases to the picked one:
   DREAM = the hall exactly as before (the default), NIGHT deeper and cooler, EVENING warm (rose key, amber sun, magenta rim), DAY light (pale lavender, a lifted
   void, more exposure). Hemisphere, sun, rim fill, env, background + fog colour and exposure, live. The WHITE look keeps its one set. */
const CONTOD = { DREAM: { hc: 0x6c66a0, hi: .75, hg: 0x120e1c, sc: 0xc8bcff, si: 1.05, fc: 0x3fd8ff, fi: .7, env: .6, bg: 0x08070e, exp: 1 },
  NIGHT: { hc: 0x46447e, hi: .55, hg: 0x0a0812, sc: 0x9cb0ff, si: .8, fc: 0x2fb8ff, fi: .6, env: .4, bg: 0x030208, exp: .9 },
  EVENING: { hc: 0xd898b8, hi: 1.0, hg: 0x2a1420, sc: 0xffa070, si: 1.35, fc: 0xff7ad0, fi: .6, env: .7, bg: 0x3a1830, exp: 1.05 },
  DAY: { hc: 0xb8b2e8, hi: 1.35, hg: 0x3a3450, sc: 0xfff2e8, si: 1.6, fc: 0x8fe8ff, fi: .55, env: .85, bg: 0x4b4470, exp: 1.12 } };
const CONTODW = (() => { const D = { hc: CONPC.ref ? 0x8a6a96 : CONPC.on ? 0x8c74b0 : 0x7c86c4, hi: .72, hg: 0x241820, sc: CONPC.ref ? 0xffd8c8 : CONPC.on ? 0xffd2c0 : 0xffc48a, si: CONPC.on ? 1.2 : 1.35, fc: CONPC.ref ? 0xd86ab8 : CONPC.on ? 0x6ad0f0 : 0x3fd8ff, fi: CONPC.on ? .35 : .6, env: .55, bg: 0x0a0810, exp: 1.05, pk: 1 }, P = TIME.P, c1 = new THREE.Color(), c2 = new THREE.Color();
  const mix = (a, b, w) => c1.setHex(a).lerp(c2.setHex(b), w).getHex(), der = (C, w, bgw, pk) => ({ hc: mix(D.hc, C.sky, w), hi: D.hi + (C.hemiI - D.hi) * w, hg: mix(D.hg, C.gnd, w * .5), sc: mix(D.sc, C.sun, w), si: D.si + (C.sunI - D.si) * w,
    fc: D.fc, fi: D.fi, env: D.env + (C.env - D.env) * w, bg: mix(D.bg, C.fog, bgw), exp: D.exp + (C.exp - D.exp) * w, pk });
  /* each mode = the hub's DREAM look blended toward the city's own set for that mode (the city's DAY / EVENING / NIGHT sun, sky, ground, levels) */
  return { DREAM: D, NIGHT: der(P.NIGHT, .6, .3, 1.35), EVENING: der(P.EVENING, .55, .25, 1.1), DAY: der(P.DAY, .5, .32, .55) }; })();
function conPools(Q) { const c = CON.c, s = CON.s, Pp = CONU.uPLp.value, Pc = CONU.uPLc.value, k = (Q && Q.pk) || 1; let i = 0;
  const put = (x, y, z, R, hex, I) => { if (i > 5) return; Pp[i].set(x, y, z, R); Pc[i].setHex(hex).convertSRGBToLinear().multiplyScalar(I * k); i++; };
  { const D = CON_DEST.find(d => d.id === CON.arm); put(c.x, 2.4, c.z - CONGATE.r * s + 2.5, 9 * s, D ? D.col : 0xffa040, 1.6); }   /* the gate: its armed colour, else amber */
  for (const p of CON.pads || []) put(p.x, .9, p.z, 4.2, p.D.col, 1.25);   /* each pad, its destination colour */
  for (const sd of [-1, 1]) put(c.x + sd * (CONLAY.on ? CON.R + 2 : (CON.R - 2.5) * s), 5, c.z - (CONLAY.on ? 0 : 4 * s), CONLAY.on ? 11 : 10 * s, CONPC.ref ? 0xff3fb8 : 0xffb060, 1.1);   /* two amber wall fixtures (CIRCLE: one in each side room) */
  for (; i < 6; i++) { Pp[i].set(0, -999, 0, 1); Pc[i].setRGB(0, 0, 0); } }
const CONT = { pk: 1, hc: new THREE.Color(0x6c66a0), hg: new THREE.Color(0x120e1c), sc: new THREE.Color(0xc8bcff), fc: new THREE.Color(0x3fd8ff), bg: new THREE.Color(0x08070e), hi: .75, si: 1.05, fi: .7, env: .6, exp: 1, last: 0, init: false };
function conRigNow() { if (!(CONPAL.on && CONPAL.dark)) return null; const now = performance.now(), dt = CONT.init ? Math.min(.1, (now - CONT.last) / 1000) : 1; CONT.last = now;
  const TB = CONLW.on ? CONTODW : CONTOD, T = TB[TIME.mode] || TB.DREAM, k = CONT.init ? 1 - Math.exp(-2.5 * dt) : 1; CONT.init = true; CONT.pk += ((T.pk || 1) - CONT.pk) * k;
  for (const c of ['hc', 'hg', 'sc', 'fc', 'bg']) CONT[c].lerp(_cnlC.setHex(T[c]), k); for (const n of ['hi', 'si', 'fi', 'env', 'exp']) CONT[n] += (T[n] - CONT[n]) * k; return CONT; }
function conLight() { if (!CON.on || !CON.built || selecting) return; if (CONSD.ph) conDiveCam(); else if (CONAR.ph || CONSD.th > .002) conDivePose(); try { conBackdropLights(); } catch (e) {} if (CONIN.ph) conInCam(); else if (CONSW.ph && conSwCam()) {} else { try { conRevealCam(); } catch (e) {} try { conCamClip(); } catch (e) { if (!CONCC.err) { CONCC.err = String(e && e.message || e); console.warn('set cam', e); } } } if (CON.st === 'gone') return;
  /* (1675, his iPhone: "it's all white, it's just me") PLAYER HI-RES (10 / look.js hiPass) renders her own pass with scene.background = NULL; this hook runs on
     EVERY render, and setting the Construct's COLOR background there made three force-clear her target to opaque white -- the merge then laid that white over
     the whole world (only she + the fx pass showed). A pass that nulled the background keeps it null; null is never kept as the sky to restore. */
  const bgPass = scene.background !== null;
  if (bgPass && scene.background !== CON.bg) CON.bg0 = scene.background; if (CON.env && scene.environment && scene.environment !== CON.env) { CON.env0 = scene.environment; const sz = conEnvSize(CON.env0); if (CON.env.image && conEnvSize(CON.env) !== sz && !CON.envFix) { CON.envFix = 1; const old = CON.env; CON.env = conEnvMake(sz) || old; if (CON.env !== old) old.dispose(); } }   /* (1756) the city env came later at another size: the hub's remade to match, once */   /* the sky's own, kept for the way out */
  conWarpRender(); if (CON.st === 'build') { conBuildLight(); return; }
  if (CON.camOv) { const o = CON.camOv; camera.position.set(CON.c.x + o[0], o[1], CON.c.z + o[2]); camera.lookAt(CON.c.x + o[3], o[4], CON.c.z + o[5]); if (o[6]) { camera.fov = o[6]; camera.updateProjectionMatrix(); } if (o[7] != null) { camera.setViewOffset(innerWidth, innerHeight, 0, o[7], innerWidth, innerHeight); } camera.updateMatrixWorld(); }   /* o[7]: a lens shift in px (the title's setViewOffset) */   /* the DEBUG photo cam (JAX.construct.cam) */ if (!CON.hide || CON.hideN !== scene.children.length) { CON.hide = conHideList(); CON.hideN = scene.children.length; } for (const o of CON.hide) { if (!CON.hidVis.has(o) || o.visible) CON.hidVis.set(o, o.visible); o.visible = false; }   /* (1744) shown since we hid it = the game turned it on (a layer that loaded later): that is its state to hand back */
  const QT = conRigNow(); if (CONLW.on) conPools(QT);
  if (QT) { hemi.color.copy(QT.hc); hemi.groundColor.copy(QT.hg); hemi.intensity = QT.hi; sun.color.copy(QT.sc); sun.intensity = QT.si; fill.color.copy(QT.fc); fill.intensity = QT.fi; if (!CONSD.ph) CON.bg.copy(QT.bg); } /* (TIME OF DAY) the hall's own variant */
  else { const Q = CONRIG; hemi.color.setHex(Q.hc); hemi.groundColor.setHex(Q.hg); hemi.intensity = Q.hi; sun.color.setHex(Q.sc); sun.intensity = Q.si; fill.color.setHex(Q.fc); fill.intensity = Q.fi; }
  if (bgPass) scene.background = CON.bg; if (CON.env) { scene.environment = CON.env; scene.environmentIntensity = QT ? QT.env : CONRIG.env; } scene.fog.color.copy(CON.bg);
  scene.fog.near = CON.fog ? CONRIG.fn * CON.s : 4000; scene.fog.far = CON.fog ? CONRIG.ff * CON.s : 5000; KL.exposure = 1.0 * CON.exp * (QT ? QT.exp : 1); }
// ---- her: the floor (01 ugFloor), the sides (10, after her axis moves), the ring carrying her (00b GF.mover)
const CONTOL = .35;
function conFloor(x, z, y) { if (!CON || !conPhys()) return null; const dx = x - CON.c.x, dz = z - CON.c.z, r = Math.hypot(dx, dz); if (CONLAY.on ? !CONLAY.C.some(C => Math.hypot(x - C.x, z - C.z) < C.r + 9) : r > CON.R + 9) return null;
  let top = 0; const e = HALF * .5;
  for (const b of CON.boxes) { if (b.y1 > y + CONTOL || b.y1 <= top) continue; const ox = x - b.x, oz = z - b.z, lx = b.c * ox - b.s * oz, lz = b.s * ox + b.c * oz; if (Math.abs(lx) < b.hx + e && Math.abs(lz) < b.hz + e) top = b.y1; }
  for (const A of CON.ann) { if (A.y > y + CONTOL || A.y <= top || (A.ring && (!CON.ride || CONP.tilt > .02))) continue; let rr = r;
    if (A.cx !== undefined) { const ax = x - A.cx, az = z - A.cz; rr = Math.hypot(ax, az); if (A.a0 !== undefined && !conAngIn(Math.atan2(ax, az), A.a0 - .02, A.a1 + .02)) continue; }   /* (CIRCLE) a gallery ARC on its own circle */
    if (rr >= A.r0 - e && rr <= A.r1 + e) top = A.y; }
  return top; }
function conPush(P) { if (!CON || !conPhys() || P !== player) return; const p = P.pos, v = P.vel, rad = HALF + .02;
  for (const b of CON.boxes) { if (p.y + HEIGHT <= b.y0 || p.y >= b.y1 - CONTOL) continue; const ox = p.x - b.x, oz = p.z - b.z, lx = b.c * ox - b.s * oz, lz = b.s * ox + b.c * oz;
    const px = b.hx + rad - Math.abs(lx), pz = b.hz + rad - Math.abs(lz); if (px <= 0 || pz <= 0) continue;
    const pyb = p.y + HEIGHT - b.y0; if (v.y > 0 && pyb < .45 && pyb < Math.min(px, pz)) { p.y = b.y0 - HEIGHT - .001; v.y = 0; continue; }   /* a head bump from below */
    let nx, nz, d; if (px < pz) { const sg = lx < 0 ? -1 : 1; nx = b.c * sg; nz = -b.s * sg; d = px; } else { const sg = lz < 0 ? -1 : 1; nx = b.s * sg; nz = b.c * sg; d = pz; }
    if (b.loose) conLooseBump(b, nx, nz, P); p.x += nx * d; p.z += nz * d; const vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= nx * vn; v.z -= nz * vn; } }
  // the wall: a radial limit by height (tier faces at R / R + 1.5 / R + 3, the top cap out to R + 6.5)
  const tier = R => (p.y < 7.95 ? R : p.y < 15.95 ? R + 1.5 : p.y < 24.5 ? R + 3 : R + 6.5) - HALF;
  let dx = p.x - CON.c.x, dz = p.z - CON.c.z, r = Math.hypot(dx, dz), lim = tier(CON.R), cx0 = CON.c.x, cz0 = CON.c.z;
  if (CONLAY.on && r > lim) { let bd = r - lim;   /* (CIRCLE) the UNION of the circles: inside any one = free; else back onto the nearest */
    for (const C of CONLAY.rooms) { const ex = p.x - C.x, ez = p.z - C.z, er = Math.hypot(ex, ez), el = tier(C.r); if (er <= el) { bd = -1; break; } if (er - el < bd) { bd = er - el; dx = ex; dz = ez; r = er; lim = el; cx0 = C.x; cz0 = C.z; } }
    if (bd < 0) r = 0; }
  if (r > lim) { const nx = dx / r, nz = dz / r, ax = Math.abs(nx) >= Math.abs(nz) ? 'x' : 'z', va = v[ax];
    p.x = cx0 + nx * lim; p.z = cz0 + nz * lim; const vn = v.x * nx + v.z * nz; if (vn > 0) { v.x -= nx * vn; v.z -= nz * vn; }
    if (CON.wrun && vn > .05 && p.y < 24.5 && typeof wrHit === 'function') try { wrHit(ax, va, P.grounded); } catch (e) {} } }   /* the face hit -> the game's own WALL RUN (07b), on the axis the wall faces most */
function conMover(dt, P) { if (!conPhys() || selecting || !CON.ride || !CON.spin || !P.grounded || CONP.tilt > .02) return; const A = CON.ringAnn, dx = P.pos.x - CON.c.x, dz = P.pos.z - CON.c.z, r = Math.hypot(dx, dz);
  if (Math.abs(P.pos.y - A.y) > .06 || r < A.r0 - .3 || r > A.r1 + .3) return; const a = CON.ringSpin * Math.min(dt, .1), cs = Math.cos(a), sn = Math.sin(a);
  P.pos.x = CON.c.x + cs * dx + sn * dz; P.pos.z = CON.c.z - sn * dx + cs * dz; P.yaw += a; camYaw += a; }
// HER REFLECTION (MIRROR): each of her meshes drawn again under the flipped group, sharing geometry + material + SKELETON (no second skinning pass on the
// CPU: the bones' world matrices are hers). A skinned copy's bindMatrixInverse is held at identity (its own world = the mirror), a rigid one copies her
// mesh's world matrix each frame. Re-scanned only when her model / mesh count changes (a swap, a cosmetic).
const _conI = new THREE.Matrix4();
function conHerMirror(dt) { const G = CON.mirHer; if (!G) return; const on = CON.refl === 'MIRROR' && CON.her && !!model; G.visible = on; if (!on) return;
  let n = 0; model.traverse(o => { if (o.isMesh) n++; });
  if (CON.herSrc !== model || CON.herN !== n) { CON.herSrc = model; CON.herN = n; for (const d of G.children.slice()) G.remove(d); CON.herPairs = [];
    model.traverse(o => { if (!o.isMesh || o.userData.noMir) return; let d;
      if (o.isSkinnedMesh) { d = new THREE.SkinnedMesh(o.geometry, o.material); d.skeleton = o.skeleton; d.bindMatrix = o.bindMatrix; d.bindMode = 'detached'; d.bindMatrixInverse.identity();
        d.updateMatrixWorld = function (f) { THREE.Object3D.prototype.updateMatrixWorld.call(this, f); };   /* keep the identity: the bones already carry her world */ }
      else { d = new THREE.Mesh(o.geometry, o.material); d.matrixAutoUpdate = false; }
      d.frustumCulled = false; d.castShadow = d.receiveShadow = false; d.userData.noLook = true; G.add(d); CON.herPairs.push([o, d]); }); }
  for (const [o, d] of CON.herPairs) { let v = o.visible, q = o.parent; while (v && q && q !== scene) { v = q.visible; q = q.parent; } d.visible = v; if (v && !d.isSkinnedMesh) d.matrix.copy(o.matrixWorld); } }
// WALL RUN on the round wall: the game's wall run (07b) finds faces through overlaps() probes (short boxes). Here the wall answers those probes as the
// locally axis-aligned face it is closest to (x or z, by where she is round the hall), out to its tier's face radius -- her own moves (1.7 m boxes) are
// not answered here (the radial clamp, conPush, holds her: no snag running along the curve).
function conOverlaps(minx, miny, minz, maxx, maxy, maxz, out) { if (!conPhys() || !CON.wrun || maxy - miny > 1.64) return; const mx = (minx + maxx) / 2, mz = (minz + maxz) / 2;
  for (const C of CONLAY.C) { const R = C.r, ox = C.x, oz = C.z, cx = mx - ox, cz = mz - oz;   /* (CIRCLE) every circle's wall; CLASSIC: the one */
    if (cx * cx + cz * cz < (R - 3) * (R - 3)) continue;
    if (CONLAY.on && CONLAY.C.some(D => D !== C && Math.hypot(mx - D.x, mz - D.z) < D.r - .5)) continue;   /* in another circle's floor: no wall of this one here */
    for (const [y0, y1, Rf] of CONWB) { const rf = Rf + R; if (maxy <= y0 || miny >= y1) continue;
      if (Math.abs(cx) >= Math.abs(cz)) { const sg = cx < 0 ? -1 : 1, xw = ox + sg * Math.sqrt(Math.max(0, rf * rf - cz * cz)); if (sg > 0 ? maxx > xw : minx < xw) out.push(sg > 0 ? xw : xw - 60, y0, minz, sg > 0 ? xw + 60 : xw, y1, maxz); }
      else { const sg = cz < 0 ? -1 : 1, zw = oz + sg * Math.sqrt(Math.max(0, rf * rf - cx * cx)); if (sg > 0 ? maxz > zw : minz < zw) out.push(minx, y0, sg > 0 ? zw : zw - 60, maxx, y1, sg > 0 ? zw + 60 : zw); } } } }
const CONWB = [[0, 8, 0], [8, 16, 1.5], [16, 24.6, 3]];   /* the tier bands: y0, y1 (the top she vaults onto), the face's radius past R */
// ---- THE WAY OUT (Colin, Dec 11: "activate one of the portals and walk through it and the story mode kind of evolves around you"): through the GATE's
// open membrane (a pad armed it):
//   DISSOLVE (1.7 s): the whole Construct drops out in 0.5 m cells, radiating from the gate with a cyan edge (one uniform in every Construct material),
//     leaving her in the white void;
//   BUILD (6 s): she is at the destination (conArrive: the story's start, or the stadium); the city's chunks are let in from her outward (conChunkSkip, a growing radius), so each one
//     MATERIALISES with the game's own build-in (02 APPEAR: blocks fall into place, the streets lay themselves); the white fog front recedes with
//     that radius and the light blends from the Construct's to the city's time of day;
//   GONE: story play. The hall stays resident (hidden: no rebuild to come back). No page load, no loading screen.
const CONGO = { dis: 1.7, build: 7.5, r0: 4, r1: 120 };
// ---- (Colin on 1922: "things made of geometry should break into their lines / voxels / constituent parts and go into the ground ... offset by different
// amounts", and the hub's TV clusters / screens / planes LINGERED through the warp) WARP DE-RES: ON (default) / OLD (live). The dissolve is 1.2 s (was 1.7).
// Every hub mesh WITHOUT the block dissolve (screens, signs, the dest screen + marquee, holograms, cones, kit pieces in their own shaders) breaks with the
// front: when the front reaches its centre (+ a random .15 s) it stretches flat + sinks for .28 s, then it is scaled to nothing + hidden (put back when the
// hall is hidden at the arrival: the hall stays resident). DEBRIS: 900 voxel cubes (one instanced draw, its own tiny shader) are born ON the front as it sweeps
// the room (hub white, cyan, pink), kick out + fall + shrink into the floor. Nothing of the hub is drawn after the arrival (CON.g hidden, as before).
const CONDR = { on: (() => { try { return localStorage.getItem('santa.warpDeres') !== 'OLD'; } catch (e) { return true; } })(), list: [], deb: null, t: -1, N: 900, n: 0 };
CONGO.dis = CONDR.on ? 1.2 : 1.7;
const _drB = new THREE.Box3(), _drV = new THREE.Vector3(), _drM = new THREE.Matrix4(), _drEu = new THREE.Euler();
function conDeresMake() { if (CONDR.deb) return CONDR.deb; const N = CONDR.N, g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.instanceCount = N;
  for (const [k, n] of [['aP', 3], ['aV', 3], ['aC', 3], ['aT', 2]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * n), n));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, toneMapped: false, fog: false,
    vertexShader: `attribute vec3 aP, aV, aC; attribute vec2 aT; uniform float uT; varying vec3 vC; varying float vE;
      void main() { float a = uT - aT.x, L = .95; if (a < 0. || a > L) { gl_Position = vec4(2., 2., 2., 1.); return; } float u = a / L, sz = aT.y * (1. - u * u);
        float c = cos(a * 5. + aT.y * 9.), s = sin(a * 5. + aT.y * 9.); vec3 q = position * sz; q.xz = mat2(c, -s, s, c) * q.xz;
        vec3 p = aP + aV * a + vec3(0., -11. * a * a, 0.) + q; vC = aC; vE = u; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'varying vec3 vC; varying float vE; void main() { gl_FragColor = vec4(vC * (1.25 - vE * .5), 1.); }' });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.visible = false; M.renderOrder = 7; scene.add(M); CONDR.deb = M; return M; }
function conDeresStart(o) { const R = CONDR; if (!R.on || !CON.g) return; R.t = 0; R.list = []; const dis = CONGO.dis, rng = Math.random;
  CON.g.updateMatrixWorld(true);
  CON.g.traverseVisible(q => { if (!(q.isMesh || q.isPoints || q.isLine) || q === CON.hall || q === CON.tower || q === CON.archM) return; const m = Array.isArray(q.material) ? q.material[0] : q.material; if (!m || m.userData.dis || (m.uniforms && m.uniforms.uDis)) return;
    if (q.geometry && q.geometry.attributes.position) { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); _drB.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); if (_drB.isEmpty()) _drB.setFromCenterAndSize(q.getWorldPosition(_drV), _drV.set(.1, .1, .1)); } else return;
    _drB.getCenter(_drV); const d = _drV.distanceTo(o), th = Math.pow(Math.max(0, d - 2) / 130, 1 / 1.6) * dis + rng() * .15;
    R.list.push({ q, th, p0: q.position.clone(), s0: q.scale.clone(), done: false }); });
  // the debris: born on the front (a sphere round the gate) inside the room
  const M = conDeresMake(), g = M.geometry, P = g.attributes.aP.array, V = g.attributes.aV.array, C = g.attributes.aC.array, T = g.attributes.aT.array, c = CON.c, cols = [[.95, .93, .98], [.8, .78, .88], [.1, .9, 1.2], [1.2, .2, .85]];
  for (let i = 0; i < R.N; i++) { let ok = false, tb = 0, x = 0, y = 0, z = 0; for (let tr = 0; tr < 6 && !ok; tr++) { tb = rng() * dis * .92; const w = .01 + 130 * Math.pow(tb / dis, 1.6), h = rng() * Math.min(23, w + o.y) , dy = h - o.y, rr = Math.sqrt(Math.max(0, w * w - dy * dy)), a = (rng() - .5) * Math.PI * 1.3 + Math.atan2(c.x - o.x, c.z - o.z);
      x = o.x + Math.sin(a) * rr; y = h; z = o.z + Math.cos(a) * rr; ok = Math.hypot(x - c.x, z - c.z) < CON.R + 4 || Math.hypot(x - CON.sc.x, z - CON.sc.z) < 16; }
    if (!ok) { T[i * 2] = 99; continue; } const k = rng() < .62 ? (rng() < .6 ? 0 : 1) : rng() < .55 ? 2 : 3, cc = cols[k];
    P.set([x, y, z], i * 3); V.set([(rng() - .5) * 3, 1 + rng() * 2.5, (rng() - .5) * 3], i * 3); C.set(cc, i * 3); T.set([tb, .18 + rng() * .32], i * 2); }
  for (const k of ['aP', 'aV', 'aC', 'aT']) g.attributes[k].needsUpdate = true; M.material.uniforms.uT.value = 0; M.visible = true; }
function conDeresTick(dt) { const R = CONDR; if (R.t < 0) return; R.t += dt; const t = R.t;
  for (const it of R.list) { if (it.done || t < it.th) continue; const e = Math.min(1, (t - it.th) / .28), q = it.q;
    q.scale.set(it.s0.x * (1 + e * .35), it.s0.y * Math.max(.001, 1 - e), it.s0.z * (1 + e * .35)); q.position.y = it.p0.y - e * e * 1.2; if (e >= 1) { it.done = true; q.scale.setScalar(.0001); q.visible = false; } }
  if (R.deb) { R.deb.material.uniforms.uT.value = t; if (t > CONGO.dis + 1.1) R.deb.visible = false; } }
/* (the arrival freeze) what the arrival CREATED (the ball, the arena's boot pieces) compiles off the main thread (compileAsync: the driver's parallel compile
   where it has one) and shows once ready -- it drops in with the lay-down instead of freezing the frame */
/* (1929 regression: city pieces stayed ghosts / drew nowhere) THE ARRIVAL CHECK, 10 s after arriving: build-up GHOSTS still in the scene, and the place's own meshes
   that are hidden or whose world matrix disagrees with their parent's (drawn off their colliders). Target 0 / 0. Logged + put in the spike catcher (SYS.spikes). */
function conArriveCheck(id) { let ghosts = 0, hid = 0, off = 0; const M = new THREE.Matrix4();
  for (const o of scene.children) if (o.isMesh && o.material && o.material.uniforms && o.material.uniforms.uAx && o.visible) ghosts++;
  const roots = id === 'arena' ? [ARN.g] : [typeof SL !== 'undefined' ? SL.group : null, typeof staticGroup !== 'undefined' ? staticGroup : null, ...scene.children.filter(o => /^street_|^crane$/.test(o.name || ''))];
  for (const R of roots) { if (!R) continue; R.updateWorldMatrix(true, false); R.traverse(q => { if (!q.isMesh) return; let v = true; for (let a = q; a; a = a.parent) if (!a.visible) { v = false; break; } if (!v && q.userData.hidOK !== true) hid++;
      if (q.parent) { M.multiplyMatrices(q.parent.matrixWorld, q.matrix); const e = M.elements, f = q.matrixWorld.elements; if (Math.abs(e[12] - f[12]) + Math.abs(e[13] - f[13]) + Math.abs(e[14] - f[14]) > .05) off++; } }); }
  const txt = 'ARRIVAL CHECK (' + id + ', +10 s): ghosts ' + ghosts + ', hidden ' + hid + ', misplaced ' + off; CON.arrCheck = { id, ghosts, hid, off }; console.log('[construct] ' + txt);
  try { if (typeof SYS !== 'undefined' && SYS.spikes) SYS.spikes.push([Math.round(performance.now()), txt]); } catch (e) {} }
function conArriveDefer() { const S = CON.goObj0; if (!S || typeof renderer.compileAsync !== 'function') return; const L = []; scene.traverseVisible(q => { if (!S.has(q) && (q.isMesh || q.isPoints || q.isLine || q.isSprite) && !q.isSkinnedMesh) L.push(q); });
  for (const q of L) { try { const pr = renderer.compileAsync(q, camera, scene); q.visible = false; CONDR.defer = (CONDR.defer || 0) + 1; pr.then(() => { q.visible = true; CONDR.defer--; }, () => { q.visible = true; CONDR.defer--; }); } catch (e) {} }
  CONDR.deferN = L.length; }
function conDeresRestore() { const R = CONDR; for (const it of R.list) { it.q.position.copy(it.p0); it.q.scale.copy(it.s0); it.q.visible = true; } R.list = []; }

function conGo(D, o) { if (!D || CON.st !== 'hall') return; conBwApply(); CON.st = 'dissolve'; conUntuck(); if (CONPORT.floor) conArSink(); else if (CON.drop === 'SHORT' || D.url) conArLift();   /* (Colin: she walked on nothingness into a page destination) every gate trip: she floats from the crossing */ if (CON.memb) CON.memb.visible = false;   /* (Colin: she DISAPPEARED in the warp) the gate disc writes depth and she is through it: it goes, she stays drawn */ CON.go = { D, t: 0 }; CONU.uDis.value.set(o.x, o.y, o.z, .01); try { conDeresStart(o); } catch (e) { console.warn('deres', e); }
  try { sfxSet('whoosh', .5, .55, .7); } catch (e) {} try { shake = Math.max(shake || 0, .12); } catch (e) {} }
function conGoTick(dt) { const G = CON.go; G.t += dt;
  if (CON.st === 'dissolve') { const u = Math.min(1, G.t / CONGO.dis); if (G.D.url && u > .72 && !G.cov) { G.cov = 1; try { if (window.cpwCover) window.cpwCover(); } catch (e) {} }   /* (a page destination) the warp cover fades up over the white: it carries on across the page load (index.html) */ CONU.uDis.value.w = .01 + 130 * Math.pow(u, 1.6); if (u > .35) CON.beamM.visible = false;
    if (G.t < CONGO.dis) return;
    // into the city: she stands at the story's start, the hall hidden (kept), the city's own pieces given back their visibility
    if (G.D.url) { CON.st = 'gone'; try { navGo(G.D.url); } catch (e) { location.href = G.D.url; } return; }   /* a destination with its own page: the loader takes it from the white */
    const _t0 = performance.now(), _pr0 = renderer.info.programs ? renderer.info.programs.length : 0; CON.goPr0 = new Set(renderer.info.programs || []); CON.goObj0 = new Set(); scene.traverse(q => CON.goObj0.add(q)); if (G.D.id === 'story' && CON.drop === 'HIGH' && CON.entry !== 'SKYDIVE') conDropArrive(G.D); else { conArrive(G.D.id); if (CONAR.ph) conArArrive(); } const _t1 = performance.now(); if (CONDR.on) try { conArriveDefer(); } catch (e) { console.warn('arrive defer', e); } setTimeout(() => { try { conArriveCheck(G.D.id); } catch (e) { console.warn('arrive check', e); } }, 10000); GF.tpTag = 'construct -> ' + G.D.id + (CONSD.gate ? ' (sky drop)' : '');
    CON.g.visible = false; try { conDeresRestore(); } catch (e) {} for (const [o, v] of CON.hidVis) if (!CON.skySet.has(o)) { o.visible = v || CON.cityOn.has(o); CON.hidVis.delete(o); } if (GF.mover === conMover) GF.mover = null;   /* the city's own pieces back now; the sky stays white until the front is far */
    if (CONBU.staged) conStStart(G.D.id); else conRiseStart(G.D.id);   /* THE BUILD-UP: they rise / rain in from here */ CON.goMs = { arrive: Math.round(_t1 - _t0), st: Math.round(performance.now() - _t1), pr0: _pr0, items: CONBU.items ? CONBU.items.length : 0, frames: [] };
    CONU.uDis.value.w = -1; CON.st = 'build'; try { conChunkPurge(); } catch (e) {} G.t = 0;   /* (the hall's empty chunks: regenerated now, from her outward) */ CON.buildR = CONGO.r0; try { sfxSet('whoosh', .4, .8, .95); } catch (e) {}
    /* (1833, Colin's 1826 shot: the ball arena's whole background washed WHITE) the arena is built in place -- nothing rises, there is no city to wait for --
       but it ran the hub's full 7.5 s build-up, whose sky hand-back is the SHIELD reveal (a dome of flickering near-white hex cells, k .45-.97) while the match
       clock had already started (his frame: 0:05). The arena now gets its own sky back at once and the build-up finishes on the next tick (no dome). */
    if (G.D.id === 'arena' && !CONBW.on) { conSkyBack(); G.t = CONGO.build + .4; }
    return; }
  if (CON.st === 'build') { { const M = CON.goMs; if (M && M.frames.length < 14) { const n = performance.now(); if (M.frames.length === 8) { M.newPr = (renderer.info.programs || []).filter(p => !CON.goPr0.has(p)).length; M.newObj = []; scene.traverseVisible(q => { if (!CON.goObj0.has(q) && (q.isMesh || q.isPoints || q.isLine || q.isSprite) && M.newObj.length < 40) { let pth = q.name || q.type; for (let a = q.parent; a && a !== scene && pth.length < 80; a = a.parent) pth = (a.name || a.type) + '/' + pth; M.newObj.push(pth + ':' + (q.material && q.material.type)); } }); } M.frames.push([Math.round(n - (M.tl || n)), renderer.info.programs ? renderer.info.programs.length : 0, renderer.info.memory.textures, renderer.info.memory.geometries]); M.tl = n; } }   /* (debug) the arrival frames: ms, programs, textures, geometries */
    if (CONBU.staged) conStTick(dt); else conRiseTick(dt); if (CONBW.on && G.D.id === 'arena' && !G.sky && G.t > CONGO.build * .7) { G.sky = 1; conSkyBack(); }   /* the arena: its own sky last, no shield dome */
    if (G.t >= CONGO.build + .4) { if (CON.dome) CON.dome.visible = false; if (CONBU.staged) conStFinish(); else conRiseFinish(); conSkyBack(); CON.st = 'gone'; try { conChunkPurge(); } catch (e) {} const el = document.getElementById('sblabel'); if (el) { if (G.D.id === 'arena') el.innerHTML = '<i>' + (CON.hub ? 'HUB' : 'SANDBOX') + '</i>BALL ARENA'; else el.style.display = 'none'; } } } }
// (Colin on 1743: "when I go through the construct into the level the sky stays white") THE HAND-BACK, outside any render: the level's own sky texture,
// environment and sky layers, exactly. The swaps in conLight / conBuildLight happen INSIDE a render, and PLAYER HI-RES (look.js hiPass) restores the
// background it saw at the frame's start (the Construct's white) after its passes -- so once the Construct stopped touching it, white stuck for good.
function conSkyBack() { if (CON.bg0) scene.background = CON.bg0; if (CON.env0) scene.environment = CON.env0; for (const [o, v] of CON.hidVis) o.visible = v || CON.cityOn.has(o); CON.hidVis.clear(); if (CON.dome) CON.dome.visible = false; }
// the build-up's light: the city's own (this frame's time of day) blended in from the Construct's white as the front recedes
// ---- THE WARP (Colin on 1679: "walking through needs a real WARP -- a particle tunnel / stretched light streaks / a ripple-membrane distortion around her as she
// crosses, a whoosh, a brief FOV push"). On the crossing: a TUNNEL of stretched light streaks rushing past the camera (one draw, camera-locked, ~1.4 s), the
// screen RIPPLE (the post pass's ring, look.js uWp: two rings from the centre), an FOV PUSH (+26 deg, held through the dissolve, eased back), rings spreading through the MEMBRANE from
// where she touched it, and a layered whoosh + riser. The membrane also bulges + ripples toward her as she walks up to it.
const CONW = { t: -1, dur: 1.9, hold: 1.0, fov0: 0, n: 420 };
function conWarpMake() { if (CONW.mesh) return CONW.mesh; const N = CONW.n, P = new Float32Array(N * 18), A = new Float32Array(N * 6 * 3), rng = conRng(17);
  for (let i = 0; i < N; i++) { const th = rng() * Math.PI * 2, r = 1.4 + rng() * 5.5, z0 = -rng() * 70, len = 3 + rng() * 8, w = .05 + rng() * .1, tx = -Math.sin(th), ty = Math.cos(th), cx = r * Math.cos(th), cy = r * Math.sin(th);
    const v = [[cx - tx * w, cy - ty * w, 0], [cx + tx * w, cy + ty * w, 0], [cx + tx * w, cy + ty * w, -len], [cx - tx * w, cy - ty * w, 0], [cx + tx * w, cy + ty * w, -len], [cx - tx * w, cy - ty * w, -len]];
    const col = rng() < .55 ? 0 : rng() < .6 ? 1 : 2;
    v.forEach((q, k) => { P.set(q, i * 18 + k * 3); A.set([z0, col, k === 2 || k === 4 || k === 5 ? 1 : 0], i * 18 + k * 3); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.BufferAttribute(A, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: `attribute vec3 aW; uniform float uT; varying float vC, vTail, vZ;
      void main() { vec3 p = position; float z = mod(aW.x + uT * 85., 70.) - 70.; p.z += z; vC = aW.y; vTail = aW.z; vZ = z; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uK; varying float vC, vTail, vZ;
      void main() { vec3 c = vC < .5 ? vec3(.02, .7, 1.) : vC < 1.5 ? vec3(1., .12, .75) : vec3(.35, .3, 1.);   /* saturated: on the white they must read */ float a = (1. - vTail * .85) * smoothstep(-70., -40., vZ) * (1. - smoothstep(-3., 0., vZ));
        gl_FragColor = vec4(c, a * uK * .95); }` }));
  m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); CONW.mesh = m; return m; }
function conWarpStart(hitPos) { CONW.t = 0; CONW.fov0 = camera.fov; conWarpMake();
  try { KL.warp.set(.5, .5, 1.2, 0); } catch (e) {} try { sfxSet('whoosh', .7, .5, .6); sfxSet('whoosh', .35, 1.3, 1.5); } catch (e) {}
  if (CON.memb && hitPos) { const U = CON.memb.material.uniforms; U.uHit.value.set(hitPos.x, hitPos.y, hitPos.z, CON.t); } }
// at render (conLight): the tunnel rides the camera, the FOV push, the second ripple
function conWarpRender() { if (CONW.t < 0) return; const t = CONW.t, M = CONW.mesh, e = t < .2 ? t / .2 : t < CONW.hold ? 1 : Math.max(0, 1 - (t - CONW.hold) / (CONW.dur - CONW.hold)), ee = e * e * (3 - 2 * e);
  M.visible = t < CONW.dur; M.position.copy(camera.position); M.quaternion.copy(camera.quaternion); M.material.uniforms.uT.value = t; M.material.uniforms.uK.value = ee; M.updateMatrixWorld();
  camera.fov = CONW.fov0 + 26 * ee; camera.updateProjectionMatrix();
  if (t >= CONW.dur) { camera.fov = CONW.fov0; camera.updateProjectionMatrix(); CONW.t = -1; M.visible = false; } }
function conWarpTick(dt) { if (CONW.t < 0) return; const t0 = CONW.t; CONW.t += dt;
  if (t0 < .45 && CONW.t >= .45) { try { KL.warp.set(.5, .5, .9, 0); sfxSet('whoosh', .45, .8, .9); } catch (e) {} } }
// ---- THE CINEMATIC BUILD-UP (Colin on 1679: "the level visibly constructs itself in front of him -- voxel particles raining down and snapping into solid blocks,
// blocks rising up out of the ground, scan lines / a grid materializing, a mechanical boot-up (servos, power-up hums, warp-drive spin-up, block clacks) synced
// to it. Big masses first, details after, over a few seconds, around and ahead of her"). From her arrival point a FRONT runs out at CONBU.v m/s:
//   a SCAN GRID materialises on the ground behind its bright edge (one draw); the white fog front rides it (nothing past it exists yet);
//   the place's own BLOCKS (the hub's cells) RAIN from the sky and snap into their slots as the front reaches them -- the game's own build-in (02 appearStep),
//     stepped here on the hub's cells with a schedule by distance + course (lowest first);
//   its PIECES (the hub slice's kit, the statics, the streets; the stadium for the arena) RISE out of the ground with a settle, near to far, big masses first;
//   the chunks beyond the hub MATERIALISE as the front lets them in (02 APPEAR);
//   SOUND: a warp-drive spin-up hum, servo chirps while it builds, block clacks on the rises, a power-on chord at the end.
const CONBU = { v: 16, rise: [], ch: null, grid: null, t: 0, sv: 0, ck: 0, done: false, staged: (() => { try { return localStorage.getItem('santa.conBU') !== 'OLD'; } catch (e) { return true; } })() };
try { const v = +localStorage.getItem('santa.conBUv'); if (v > 0) CONBU.v = v; } catch (e) {}
/* the hollow PLUNK (a muffled wood / plastic box knocked): a body sine dropping 18 %, a hollow partial at 2.4 x dying fast, a short band-passed knock of noise, all
   under a low-pass -- no beads, no ring */
function conPlunk(f, vol) { try { if (!AC || vol < .01) return; const t = AC.currentTime, out = AC.createGain(), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200 + f * 2; lp.Q.value = .4; out.gain.value = vol; lp.connect(out); out.connect(OUT());
    const tone = (fr, fr1, dur, a, type) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr1, t + dur * .6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + .02); };
    tone(f, f * .82, .2, 1, 'sine'); tone(f * 2.4, f * 2.1, .07, .35, 'triangle'); tone(f * .5, f * .45, .12, .3, 'sine');
    if (!CONL.nb) { const n = AC.sampleRate * .05 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); CONL.nb = b; }
    const ns = AC.createBufferSource(), bp = AC.createBiquadFilter(), ng = AC.createGain(); ns.buffer = CONL.nb; bp.type = 'bandpass'; bp.frequency.value = f * 3.2; bp.Q.value = 1.6; ng.gain.value = .5; ns.connect(bp); bp.connect(ng); ng.connect(lp); ns.start(t); } catch (e) {} }
function conTone(type, f0, f1, dur, vol, lp = 1800, dest = null) { try { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), fl = AC.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); fl.type = 'lowpass'; fl.frequency.value = lp;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.08, dur * .25)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(dest || OUT()); o.start(t); o.stop(t + dur + .05); } catch (e) {} }
function conGridMake() { if (CONBU.grid) return CONBU.grid; const g = new THREE.CircleGeometry(150, 96).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uR: { value: 0 }, uC: { value: new THREE.Vector2() }, uK: { value: 1 } }, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uR, uK; uniform vec2 uC; varying vec2 vW;
      void main() { float r = distance(vW, uC); if (r > uR) discard; vec2 q = vW / 2.; vec2 f = abs(fract(q) - .5), w = fwidth(q) * 1.4; float line = max(1. - smoothstep(.5 - w.x, .5, f.x + .0), 1. - smoothstep(.5 - w.y, .5, f.y));
        float edge = smoothstep(uR - 4., uR, r), behind = 1. - smoothstep(0., 22., uR - r);
        vec3 c = mix(vec3(.25, .9, 1.), vec3(.9, 1., 1.), edge); gl_FragColor = vec4(c * (1. + edge * 1.5), (line * (.25 + .75 * edge) * behind + edge * .25) * uK); }` }));
  m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); CONBU.grid = m; return m; }
const _cbB = new THREE.Box3(), _cbS = new THREE.Vector3(), _cbC = new THREE.Vector3();
function conRiseStart(id) { const P = player, B = CONBU; B.rise = []; B.t = 0; B.done = false; B.sv = 0; B.ck = 0;
  const roots = []; if (id === 'arena') { if (ARN.g) roots.push(ARN.g); } else { try { roots.push(SL.group); } catch (e) {} try { roots.push(staticGroup); } catch (e) {} for (const o of scene.children) if (/^street_/.test(o.name || '')) roots.push(o); }
  for (const R of roots) for (const o of R.children) { if (!o.visible || o.isLight) continue; _cbB.setFromObject(o); if (_cbB.isEmpty()) continue; _cbB.getCenter(_cbC); _cbB.getSize(_cbS);
    const d = Math.hypot(_cbC.x - P.pos.x, _cbC.z - P.pos.z); if (d > 150) continue; const vol = _cbS.x * _cbS.y * _cbS.z, big = Math.min(.45, vol / 2500);
    const it = { o, y0: o.position.y, h: Math.min(28, _cbS.y) + 1.2, at: .3 + d / CONBU.v - big + hash01((B.rise.length * 7.13) % 1) * .18, big: vol > 400 }; o.position.y = it.y0 - it.h; o.visible = false; B.rise.push(it); }
  // the hub's own blocks: a pseudo-chunk stepped with the game's build-in, its schedule by distance from her + course
  const keys = [], AK = []; for (const [K, c] of cells) { const x = (c.i + .5) * CELL, z = (c.k + .5) * CELL, d = Math.hypot(x - P.pos.x, z - P.pos.z); if (d > 130) continue; keys.push(K); AK.push({ K, c, i: -2, m: null, d: .15 + d / CONBU.v + c.j * .018 + hash01(K % 100003) * .25, w: 0 }); }
  B.ch = keys.length ? { cx: 0, cz: 0, keys, sids: [], statics: [], barrels: [], pickups: [], decor: [], appear: 0, apK: AK } : null;
  const G = conGridMake(); G.position.set(P.pos.x, .04, P.pos.z); G.material.uniforms.uC.value.set(P.pos.x, P.pos.z); G.material.uniforms.uK.value = 1; G.visible = true;
  conTone('sawtooth', 48, 240, 3.4, .08, 900); conTone('sine', 96, 480, 3.4, .06); conTone('triangle', 30, 60, 2.2, .07, 400);   /* the warp-drive spin-up */ }
function conRiseTick(dt) { const B = CONBU; if (B.done) return; B.t += dt; const t = B.t, R = Math.min(150, 4 + CONBU.v * t); CON.buildR = R;
  const G = CONBU.grid; if (G) { G.material.uniforms.uR.value = R; G.material.uniforms.uK.value = t < 6 ? 1 : Math.max(0, 1 - (t - 6) / 1.5); }
  let clacks = 0;
  for (let i = B.rise.length - 1; i >= 0; i--) { const it = B.rise[i]; if (t < it.at) continue; if (!it.o.visible) { it.o.visible = true; if (clacks < 2 && (B.ck -= 1) <= 0) { clacks++; B.ck = 2; try { sfxSet('imp_metal', it.big ? .28 : .14, it.big ? .9 : 1.35 + Math.random() * .4, it.big ? 1.05 : 1.8); } catch (e) {} } }
    const u = Math.min(1, (t - it.at) / (it.big ? .75 : .5)), c1 = 1.70158, e = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);   /* ease-out-back: a settle */
    it.o.position.y = it.y0 - it.h * (1 - e); if (u >= 1) { it.o.position.y = it.y0; B.rise.splice(i, 1); } }
  if (B.ch) { try { if (appearStep(B.ch, dt)) { cullKeys(B.ch.keys); B.ch = null; } } catch (e) { console.warn('construct build-up blocks', e); B.ch = null; } }
  if (t < 5.5 && (B.sv -= dt) <= 0) { B.sv = .22 + Math.random() * .3; conTone('square', 340 + Math.random() * 380, 620 + Math.random() * 480, .11, .022, 2600); }   /* servos */
  if (t >= 6.2 && !B.on) { B.on = true; conTone('triangle', 220, 440, .7, .06); conTone('sine', 330, 660, .9, .05); conTone('sine', 165, 330, 1.1, .05); }   /* power on */ }
function conRiseFinish() { const B = CONBU; for (const it of B.rise) { it.o.visible = true; it.o.position.y = it.y0; } B.rise = [];
  if (B.ch) { try { appearStep(B.ch, 999); cullKeys(B.ch.keys); } catch (e) {} B.ch = null; } if (B.grid) B.grid.visible = false; B.done = true; B.on = false; }
// ================================================================ THE STAGED BUILD-UP (Colin after 1712: "staged and segmented like an Iron Man suit transform").
// On a schedule (x 16 / CONBU.v), near her first, never all at once:
//   STREETS (from .2 s): each avenue shows as a HOLOGRAM, then lays itself down SEGMENT by segment (6 m) from the end nearest her -- a clack + servo per segment;
//   BLOCKS (from 1.4 s): the small pieces (props, the kit's low parts) come DOWN from the sky or RISE out of the ground as holograms, land (a heavy THUNK at the
//     moment of impact) and MATERIALISE (a voxel fill sweeps up through the ghost: a digital SHIMMER);
//   BUILDINGS in TIERS (3.2 / 4.4 / 5.6 s): the tall kit pieces' ghosts arrive, then fill a third at a time; the hub's own BLOCKS (the voxel cells) arrive
//     as ghost cubes course by course in the same three tiers (down from the sky or up from the ground per structure), each landing with a thunk and
//     snapping solid; each TIER COMPLETING = a deeper BOOM.
// HOLOGRAM: a cyan ghost of the piece's own geometry (fresnel, scanlines, a voxel grid); MATERIALISE: below a sweeping front it is solid voxel pixels, then the
// real piece is there and the ghost fades. Pieces: a ghost mesh per mesh (shared programs, compiled with the hall), the cells: ONE instanced ghost draw.
// SOUND (conSnd): every sound fires from its event, positional (pan + distance from the camera), pooled (a gap per kind, at most 8 voices).
// Perf LOOK: CONSTRUCT BUILD-UP: STAGED / OLD (the 1692 rise), CONSTRUCT BUILD-UP SPEED (CONBU.v).
const CONST = { street: .2, block: 1.4, tier: [3.2, 4.4, 5.6], tierLen: 1.0, seg: 6, ghost: .55, fill: .35 };
const CONSND = { act: 0, max: 8, last: {}, gap: { street: .05, thunk: .06, shim: .05, boom: .3 } }, _csR = new THREE.Vector3(), _csD = new THREE.Vector3();
function conSnd(kind, p, vol = 1) { try { if (!AC || IMPMUTE) return; const now = AC.currentTime; if (now - (CONSND.last[kind] ?? -9) < CONSND.gap[kind] || CONSND.act >= CONSND.max) return; CONSND.last[kind] = now;
    _csD.copy(p).sub(camera.position); const d = _csD.length() || 1; _csR.setFromMatrixColumn(camera.matrixWorld, 0); const pan = Math.max(-1, Math.min(1, _csD.dot(_csR) / d)) * .85, att = 1 / (1 + d / 28);
    const out = AC.createGain(); out.gain.value = vol * att; if (AC.createStereoPanner) { const P = AC.createStereoPanner(); P.pan.value = pan; out.connect(P); P.connect(OUT()); } else out.connect(OUT());
    CONSND.act++; setTimeout(() => { CONSND.act--; try { out.disconnect(); } catch (e) {} }, kind === 'boom' ? 1600 : 700);
    const smp = (set, v, r0, r1) => { const L = SNDS[set]; if (!L) return; const b = sndGet(L[Math.floor(Math.random() * L.length)]); if (!b) return; const g = AC.createGain(); g.gain.value = v; g.connect(out); const src = AC.createBufferSource(); src.buffer = b; src.playbackRate.value = r0 + Math.random() * (r1 - r0); src.connect(g); src.start(); };
    if (kind === 'street') { smp('imp_metal', .45, 1.5, 1.8); conTone('triangle', 190, 85, .09, .35, 900, out); conTone('square', 480 + Math.random() * 120, 920, .1, .05, 3200, out); }   /* a clack + a servo */
    else if (kind === 'thunk') { smp('land', .8, .55, .68); conTone('sine', 84, 36, .24, .6, 320, out); }   /* a heavy landing */
    else if (kind === 'shim') { conTone('sine', 900, 2300, .22, .09, 7000, out); conTone('triangle', 1500, 3700, .16, .05, 9000, out); setTimeout(() => conTone('sine', 2700, 3300, .12, .04, 9000, out), 60); }   /* the digital materialise */
    else if (kind === 'boom') { smp('boom', .6, .5, .58); conTone('sine', 64, 28, 1.2, .7, 240, out); conTone('triangle', 128, 50, .6, .25, 500, out); } } catch (e) {} }   /* a tier completes */
function conGhostMat() { return new THREE.ShaderMaterial({ uniforms: { uF: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color(.8, .95, 1) }, uAx: { value: new THREE.Vector4(0, 1, 0, 0) }, uB: { value: new THREE.Vector2(0, 1) }, uT: CONU.uT },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: `varying vec3 vWp, vN, vV; void main() { vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        #endif
        vec4 w = modelMatrix * p; vWp = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uF, uA, uT; uniform vec3 uC; uniform vec4 uAx; uniform vec2 uB; varying vec3 vWp, vN, vV;
      float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() { float s = (dot(vWp, uAx.xyz) - uB.x) / max(.01, uB.y - uB.x); vec3 q = floor(vWp * 2.);
        if (s < uF) { float e = smoothstep(.05, 0., uF - s), n = h(q); vec3 c = uC * (.75 + .5 * n) + vec3(.2, .8, 1.) * (e * 1.2 + step(.93, n) * .5);   /* solid voxel pixels in the piece's own colour, a bright cyan front */
          gl_FragColor = vec4(c, (.92 + .08 * e) * uA); return; }
        float fr = pow(clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.), 2.), scan = .6 + .4 * step(.5, fract(vWp.y * 4. - uT * 2.)), g = fract(vWp * 2.).x, g2 = fract(vWp.z * 2.), g3 = fract(vWp.y * 2.);
        float grid = max(max(step(g, .06), step(g2, .06)), step(g3, .06));
        gl_FragColor = vec4(vec3(.25, .85, 1.) * (.7 + .8 * fr + .6 * grid), (.18 + .5 * fr + .35 * grid) * scan * uA); }` }); }
function conGhostCells(list) { const N = list.length, g0 = new THREE.BoxGeometry(CELL * .96, CELL * .96, CELL * .96), g = new THREE.InstancedBufferGeometry(); g.index = g0.index; g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', g0.attributes.normal); g.setAttribute('uv', g0.attributes.uv);
  const A = new Float32Array(N * 4), Bt = new Float32Array(N * 2); list.forEach((L, i) => { A.set([L.x, L.y, L.z, L.off], i * 4); Bt.set([L.tg, L.tl], i * 2); });
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(Bt, 2)); g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uS: { value: 0 } }, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: `attribute vec4 iP; attribute vec2 iT; uniform float uS; varying vec2 vUv; varying float vK;
      void main() { float t = uS, u = clamp((t - iT.x) / max(.01, iT.y - iT.x), 0., 1.); vK = t < iT.x ? -1. : t < iT.y ? 0. : (t - iT.y) / .22; vUv = uv;
        float e = 1. - (1. - u) * (1. - u) * (1. - u); vec3 p = position * (vK < 0. || vK > 1. ? 0. : 1.) + iP.xyz + vec3(0., iP.w * (1. - e), 0.);   /* hidden before its ghost + after its flash */
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vUv; varying float vK; void main() { vec2 f = abs(vUv - .5); float edge = step(.42, max(f.x, f.y));
        if (vK < .001) { if (edge < .5) { gl_FragColor = vec4(.25, .85, 1., .16); return; } gl_FragColor = vec4(.55, 1., 1.15, .9); return; }   /* a ghost cube: cyan wire + faint fill */
        gl_FragColor = vec4(vec3(.85, 1., 1.1) * 1.1, (1. - vK) * .9); }` }));   /* the snap: a white flash over the real block, fading */
  g0.dispose(); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m; }
/* (1837, Colin: "work on the transition ... the wireframe materialising, everything solid falling in in a nice order ... ROBITS ... lays down the grid in a wave
   fashion") LEVEL BUILD-IN: WAVE (default) -- the arrival build-up (the staged one: ghosts by distance, tiers, streets) compressed to ~3.4 s, with ROBITS' grid:
   a 2 m LATTICE (one LineSegments draw, all in the shader) whose every vertex starts LIFTED ~2.8 m + scattered and is released by a RAGGED WAVEFRONT out from her
   landing spot (distance / speed, jittered by a smooth spatial sine so neighbours go together), then SPRINGS home with overshoot (ROBITS K .055 / D .88 per 60 Hz
   frame = w ~14 rad/s, decay 7.7 /s), lit bright while it moves and fading as it settles; the solid pieces land with a spring OVERSHOOT (easeOutBack); the sky +
   far set last (the arena: its own sky handed back at ~70 %, no shield dome). Sound: a rising build HUM, soft TICKS per wave band, a settle CHIME. OLD = the
   7.5 s build-up (the arena: instant, 1833). Live for the next arrival. */
const CONBW = { on: (() => { try { return localStorage.getItem('santa.buildIn') !== 'OLD'; } catch (e) { return true; } })(), v: 35, build: 3.4, sp: 26, lift: 2.8, R: 90, cell: 2 };
function conBwApply() { if (CONBW.on) { CONBU.staged = true; CONBU.v = CONBW.v; CONGO.build = CONBW.build; } else { CONBU.v = 16; CONGO.build = 7.5; } }
function conWaveGridMake() { if (CONBU.wgrid) return CONBU.wgrid; const S = CONBW.cell, Rr = CONBW.R, n = Math.floor(Rr / S), P = [];
  for (let a = -n; a <= n; a++) { const fx = a * S, lim = Math.sqrt(Math.max(0, Rr * Rr - fx * fx)); for (let b = -n; b < n; b++) { const y0 = b * S, y1 = y0 + S; if (Math.abs(y0) > lim || Math.abs(y1) > lim) continue; P.push(fx, 0, y0, fx, 0, y1, y0, 0, fx, y1, 0, fx); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uSp: { value: CONBW.sp }, uLift: { value: CONBW.lift }, uK: { value: 1 }, uSeed: { value: 0 }, uRev: { value: 0 } },
    transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: `uniform float uT, uSp, uLift, uSeed, uRev; uniform vec2 uC; varying float vE, vA;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vec2 q = w.xz - uC; float d = length(q);
        float jit = sin(w.x * .19 + w.z * .176 + uSeed) * 2.1 + sin(w.x * .07 - w.z * .11 + uSeed * 1.7) * 1.2;   /* ROBITS: a smooth spatial sine, so neighbours release together */
        float tau = uT - (d + jit) / uSp, s;
        if (tau < 0.) { s = 1.; vA = 0.; } else { s = exp(-7.7 * tau) * cos(11.7 * tau); vA = 1.; }   /* lifted until released, then a damped spring home (overshoot) */
        if (uRev > .5) { tau = uT - (${CONBW.R.toFixed(1)} - d + jit) / uSp; if (tau < 0.) { s = 0.; vA = 1.; } else { s = (1. - exp(-5. * tau) * cos(8. * tau)) * (1. + tau); vA = max(0., 1. - tau * 1.6); } }   /* DEMATERIALISE: far first, each vertex lit, popping up + scattering off, fading -- her feet last */
        vec2 r = vec2(h(w.xz), h(w.xz + 7.3)) - .5; w.y += uLift * s * (.7 + .6 * h(w.xz + 3.1)); w.xz += r * 1.6 * s;
        vE = uRev > .5 ? (tau < 0. ? .15 : exp(-2. * tau)) : tau < 0. ? 0. : exp(-4. * tau); vA *= smoothstep(${CONBW.R.toFixed(1)}, ${(CONBW.R - 14).toFixed(1)}, d);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uK; varying float vE, vA; void main() { if (vA < .01) discard; vec3 c = mix(vec3(.25, .75, 1.), vec3(1., .45, .95), vE * .6) * (.55 + 2.2 * vE);
        gl_FragColor = vec4(c, (.22 + .78 * vE) * vA * uK); }` }));
  m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); CONBU.wgrid = m; return m; }
/* (1845) the build-in + dematerialise SOUNDS are real CC0 samples now (the game's own sets: gn_rail_charge slowed = the rising hum, ui ticks pitched up per
   wave band, pu_chime + a low pu_bell = the settle; the dematerialise: the bell falling, a whoosh, low ticks); the synth tones only if a set is missing */
function conBwSmp(set, v, r0, r1) { try { return typeof SNDS !== 'undefined' && SNDS[set] && typeof sfxSet === 'function' ? sfxSet(set, v, r0, r1) : null; } catch (e) { return null; } }
/* (1846, the sound worker) its dedicated keys first when they exist (bi_rise / bi_tick / bi_shim / bi_settle / bi_down), else today's best fits; the recorded
   pu_bell leads the settle now (pu_chime is FM synth) */
const conBwAny = (L) => { for (const [k, v, r0, r1] of L) { if (conBwSmp(k, v, r0, r1) !== null) return true; } return false; };
function conBwSound(ph) { try { if (!AC) return;
    if (ph === 'start' && conBwAny([['bi_rise', .4, 1, 1], ['gn_rail_charge', .32, .55, .6]])) { if (!SNDS.bi_rise) conBwSmp('whoosh', .22, .55, .65); return; }
    if (ph === 'tick' && conBwAny([['bi_tick', .2, .95, 1.1], ['ui', .14, 1.35, 1.75]])) return;
    if (ph === 'end' && conBwAny([['bi_settle', .45, 1, 1], ['pu_bell', .36, .96, 1.04]])) { if (!SNDS.bi_settle) setTimeout(() => conBwAny([['pu_chime', .16, 1.42, 1.5]]), 70); return; }
    if (ph === 'out') { if (conBwAny([['bi_down', .45, 1, 1]])) return; conBwSmp('pu_bell', .3, .62, .66); conBwSmp('whoosh', .38, .45, .52); for (let i = 0; i < 5; i++) setTimeout(() => conBwSmp('ui', .1, .9 - i * .08, .95 - i * .08), 150 + i * 190); return; }
    if (ph === 'start') { conTone('sawtooth', 55, 165, CONBW.build * .9, .05, 700); conTone('sine', 110, 330, CONBW.build * .9, .06, 1200); }   /* the rising build hum */
    else if (ph === 'tick') conTone('square', 2200 + Math.random() * 900, 1500, .035, .025, 5000);   /* a soft tick per wave band */
    else if (ph === 'end') { conTone('sine', 880, 880, 1.3, .09, 5000); setTimeout(() => conTone('sine', 1320, 1318, 1.1, .06, 6000), 90); setTimeout(() => conTone('triangle', 660, 660, 1.4, .05, 3000), 40); } } catch (e) {} }   /* the settle chime */
/* (1845) DEMATERIALISE (WAVE), the build-in reversed when she leaves a level for the hub (the pause menu's BACK TO HUB; any caller of conDemat): the wave grid at
   her feet in reverse (far first, every vertex lit, popping off + scattering, fading -- her feet last), the FOG closing in from the horizon to her in the violet
   limbo (0x140a2e: the far set goes first), the exposure dipping, the sounds reversed; ~1.5 s, then the page goes. OLD / not a WAVE build-in: straight away. */
const CONDM = { t: -1, dur: 1.5, url: null, col: new THREE.Color(0x140a2e), fn: 0, ff: 0, fc: new THREE.Color(), ex: 1 };
function conDemat(url) { if (!url) return; if (!CONBW.on || CONDM.t >= 0 || typeof player === 'undefined') { navGo(url); return; } try { if (typeof pmClose === 'function') pmClose(); } catch (e) {}
  try { if (typeof PAUSE !== 'undefined') PAUSE.on = false; } catch (e) {} const W = conWaveGridMake(), U = W.material.uniforms, P = player.pos;
  W.position.set(Math.round(P.x / CONBW.cell) * CONBW.cell, P.y + .05, Math.round(P.z / CONBW.cell) * CONBW.cell); U.uC.value.set(P.x, P.z); U.uT.value = 0; U.uK.value = 1; U.uRev.value = 1; U.uSeed.value = Math.random() * 6.28; W.visible = true;
  CONDM.t = 0; CONDM.last = 0; CONDM.url = url; CONDM.fn = scene.fog ? scene.fog.near : 0; CONDM.ff = scene.fog ? scene.fog.far : 0; if (scene.fog) CONDM.fc.copy(scene.fog.color); CONDM.ex = typeof KL !== 'undefined' ? KL.exposure : 1; conBwSound('out');
  setTimeout(() => { if (CONDM.url) navGo(CONDM.url); }, (CONDM.dur + 2.5) * 1000); }   /* (a backstop: the page goes even if the frame loop stalls) */
/* the LIMBO FRONT: an opaque, inside-facing sphere round the camera, its radius closing from 220 m to under a metre -- everything past it is gone (the far set first,
   she last); the violet limbo with a lit grid on the front (one draw, made on the first leave) */
function conDmSphere() { if (CONDM.sph) return CONDM.sph; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: { uE: { value: 0 }, uC: { value: CONDM.col } }, side: THREE.BackSide, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uE; uniform vec3 uC; varying vec3 vD; void main() { vec2 q = vec2(atan(vD.z, vD.x) * 9.55, asin(clamp(vD.y, -1., 1.)) * 9.55); vec2 f = abs(fract(q) - .5), w = fwidth(q) * 1.3;
      float ln = max(smoothstep(.5 - w.x - .02, .5, f.x), smoothstep(.5 - w.y - .02, .5, f.y));   /* the line at the cell edge (f = .5) */ vec3 c = uC + mix(vec3(.25, .8, 1.), vec3(1., .35, .9), .5 + .5 * sin(q.y * .4)) * ln * (.6 + 1.2 * (1. - uE));
      gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); CONDM.sph = m; return m; }
function conDematRender() { if (CONDM.t < 0) return; const now = performance.now(); CONDM.last = CONDM.last || now; if (!CONDM.hold) CONDM.t += Math.min(.5, (now - CONDM.last) / 1000); CONDM.last = now;   /* (hold: a debug freeze for frames) */   /* real time: a slow frame still finishes it on time */
  const u = Math.min(1, CONDM.t / CONDM.dur), e = u * u * (3 - 2 * u), W = CONBU.wgrid; if (W) W.material.uniforms.uT.value = CONDM.t * (CONBW.R / CONBW.sp) / CONDM.dur * .9;
  { const S = conDmSphere(); S.visible = true; S.position.copy(camera.position); const r = 220 * Math.pow(1 - e, 2.2) + .6; S.scale.setScalar(r); S.material.uniforms.uE.value = e; }   /* the LIMBO FRONT closing in */
  if (scene.fog) { scene.fog.color.copy(CONDM.fc).lerp(CONDM.col, e); scene.fog.far = CONDM.ff + (6 - CONDM.ff) * e; scene.fog.near = Math.min(scene.fog.far - 1, CONDM.fn + (1 - CONDM.fn) * e); }
  if (scene.background !== null && e > .9) scene.background = CONDM.col;   /* (1675's rule) a pass that nulled the background (PLAYER HI-RES) keeps it null; never mutate the level's own */
  if (typeof KL !== 'undefined') KL.exposure = CONDM.ex * (1 - .35 * e);
  if (u >= 1 && CONDM.url) { const url = CONDM.url; CONDM.url = null; navGo(url); } }
{ const prevBR = scene.onBeforeRender; scene.onBeforeRender = function () { if (prevBR) prevBR.apply(this, arguments); try { conDematRender(); } catch (e) {} }; }
/* (1846, the title worker's QUICK PLAY TRAPDOOR) LEVEL WAVE-IN on a NON-HUB boot (CON.on false: the hub never built): levelWaveIn({ x, z, dur }) runs the same
   staged wave (the lattice laying itself out from x, z; the city's pieces as ghosts by distance, wire -> solid, overshoot; the sounds) on its own tick, ~dur s
   (default 3.4), and every piece is its normal self when it ends. Returns true if it started (false: OLD build-in, the hub is on, one already running).
   levelWaveWarm() compiles its programs (the ghost shaders + the lattice) -- call it under the play-load cover so nothing compiles in a burst later. */
const LWI = { on: false, t: 0, dur: 3.4, warm: false };
function levelWaveWarm() { if (LWI.warm) return true; LWI.warm = true; try { conGhostWarm(); const W = conWaveGridMake(); W.visible = true; conPathCompile(W); W.visible = false; } catch (e) { return false; } return true; }
function levelWaveIn(o = {}) { if (!CONBW.on || LWI.on || (CON.on && CON.built)) return false; const dur = Math.max(1.5, Math.min(8, o.dur || CONBW.build));
  try { levelWaveWarm(); CONBU.staged = true; CONBU.v = CONBW.v * CONBW.build / dur; CONBW.buildFree = dur; conStStart(o.id || 'story');
    if (o.x !== undefined && CONBU.wgrid) { const W = CONBU.wgrid; W.position.x = Math.round(o.x / CONBW.cell) * CONBW.cell; W.position.z = Math.round(o.z / CONBW.cell) * CONBW.cell; W.material.uniforms.uC.value.set(o.x, o.z); if (o.y !== undefined) W.position.y = o.y; }   /* o.y: a floor that is not y 0 (the cube's top face) */
    LWI.on = true; LWI.t = 0; LWI.dur = dur; return true; } catch (e) { console.warn('level wave-in', e); try { conStFinish(); } catch (er) {} LWI.on = false; return false; } }
function levelWaveTick(dt) { if (!LWI.on) return; LWI.t += dt; try { conStTick(dt); } catch (e) { LWI.t = 1e9; } if (CONBU.done || LWI.t >= LWI.dur + .4) {   /* (as the hub's: the build + .4 s) */ try { conStFinish(); } catch (e) {} LWI.on = false; CONBW.buildFree = 0; } }
update = (up => function (dt) { const r = up.apply(this, arguments); if (LWI.on) levelWaveTick(Math.min(.1, dt)); return r; })(update);
// ---- (Colin: "it starts to go there and then it just goes to a loading screen ... instead of actually generating the cube arena around you") THE CUBE
// ARRIVAL THROUGH THE GATE: the hub's cube URL carries &via=gate. On that page the play loader is restyled as the PORTAL TUNNEL (no hero card: dark violet
// rings rushing out + a turning sweep, "ENTERING CUBE ARENA"), the wave's programs compile under it, and as it lifts the place BUILDS IN AROUND HER on the
// cube's top face (levelWaveIn: the lattice at her feet, the planet's pieces ghosting in).
const CONVIA = { on: /[?&]via=gate\b/.test(location.search) && /[?&]zone=cube\b/.test(location.search), ph: 0, log: [] };
if (CONVIA.on) { const css = document.createElement('style'); css.textContent = `
  #load.conportal { background: radial-gradient(circle at 50% 50%, #05010a 0%, #12042a 30%, #3a0d5a 62%, #0a0414 100%) !important; overflow: hidden; }
  #load.conportal::after, #load.conportal::before { display: none !important; } #load.conportal > *:not(#lmsg):not(#lbar):not(.cptun) { display: none !important; } #load.conportal #lbar img { display: none; }
  #load.conportal #lmsg { letter-spacing: .3em; font-weight: 900; color: #fff; text-shadow: 0 0 10px rgba(255,79,216,.8); position: relative; z-index: 2; }
  #load.conportal .cptun { position: absolute; inset: -40%; background: repeating-radial-gradient(circle at 50% 50%, rgba(255,79,216,0) 0 26px, rgba(255,79,216,.55) 27px 29px, rgba(63,232,255,0) 30px 58px, rgba(63,232,255,.45) 59px 60px); animation: cptun 1.1s linear infinite; }
  #load.conportal .cptun.b { inset: -60%; background: conic-gradient(from 0deg, rgba(255,255,255,0) 0 40deg, rgba(255,255,255,.12) 50deg, rgba(255,255,255,0) 60deg 220deg, rgba(63,232,255,.16) 235deg, rgba(255,255,255,0) 250deg); animation: cpspin 2.4s linear infinite; }
  @keyframes cptun { from { transform: scale(1); } to { transform: scale(1.19); } } @keyframes cpspin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`; document.head.appendChild(css);
  CONVIA.iv = setInterval(() => { try { const el = document.getElementById('load'), up = !!el && !el.classList.contains('out');
      if (CONVIA.ph === 0 && el && up && typeof PLOAD !== 'undefined' && PLOAD.on) { CONVIA.ph = 1; CONVIA.log.push('cover');   /* (Colin on 1935) the cover is index.html's warp tunnel now (.cpw, from the first paint): no rings, no text */ try { levelWaveWarm(); } catch (e) {} }
      
      if (CONVIA.ph >= 1 && CONVIA.ph < 2 && !up && typeof player !== 'undefined' && player && !(typeof WARMUP !== 'undefined' && WARMUP.hold) && !selecting) { CONVIA.ph = 2; const P = player;
        const ok = levelWaveIn({ x: P.pos.x, z: P.pos.z, y: P.pos.y - .05, id: 'cube', dur: 3.4 }); CONVIA.log.push('wave ' + ok);
        try { CONAR.T = 0; CONAR.log = [{ ev: 'via gate', t: 0 }]; conUntuck(P); conPoseHook(); conArArrive(); CONVIA.log.push('hang'); } catch (e) { CONVIA.log.push('hang err ' + e.message); }   /* she arrives FLOATING a few m up, hangs, drops into the hero landing */ try { sfxSet('whoosh', .45, .7, .8); } catch (e) {} }
      if (CONVIA.ph === 2) { clearInterval(CONVIA.iv); CONVIA.ph = 3; } } catch (e) { CONVIA.log.push('err ' + (e && e.message)); } }, 60); }
setTimeout(() => { if (window.JAX) { window.JAX.convia = CONVIA; window.JAX.levelWaveIn = levelWaveIn; window.JAX.levelWaveWarm = levelWaveWarm; window.JAX.LWI = LWI; } }, 0);
function conStStart(id) { const P = player, B = CONBU, k = 16 / CONBU.v; B.t = 0; B.done = false; B.items = []; B.cellL = []; B.tierBoom = [0, 0, 0]; B.k = k;
  const roots = []; if (id === 'arena') { if (ARN.g) roots.push(['kit', ARN.g]); } else if (id === 'cube') { if (typeof CZ !== 'undefined') { for (const o of [CZ.body, CZ.edges, ...(CZ.sw || []).map(w => w.g)]) if (o) roots.push(['one', o]); } } else { try { roots.push(['kit', SL.group]); } catch (e) {} try { roots.push(['kit', staticGroup]); } catch (e) {} for (const o of scene.children) if (/^street_/.test(o.name || '')) roots.push(['street', o]); }
  const rng = conRng(911);
  const pieces = []; for (const [kind, R] of roots) { if (kind === 'street') { pieces.push([R, 'street', -1]); continue; } if (kind === 'one') { pieces.push([R, 'kit', -1]); continue; }   /* (cube) the planet's own pieces, one each */
    for (const o of R.children) { if (!o.visible || o.isLight) continue; o.updateMatrixWorld(true); _cbB.setFromObject(o); if (_cbB.isEmpty()) continue;
      if (o.children.length > 1 && _cbB.max.y - _cbB.min.y > 3.2) { const y0 = _cbB.min.y, H = _cbB.max.y - y0, up = rng() < .5;   /* a building group: its parts in 3 tiers by height */
        for (const q of o.children) { if (!q.visible) continue; _cbB.setFromObject(q); if (_cbB.isEmpty()) continue; pieces.push([q, up ? 'tierU' : 'tierD', Math.min(2, Math.floor((_cbB.min.y - y0) / H * 3 + .02))]); } }
      else pieces.push([o, 'kit', -1]); } }
  for (const [o, kind, T] of pieces) { { if (!o.visible || o.isLight) continue; o.updateMatrixWorld(true); _cbB.setFromObject(o); if (_cbB.isEmpty()) continue; _cbB.getCenter(_cbC); _cbB.getSize(_cbS);
      const d = Math.hypot(_cbC.x - P.pos.x, _cbC.z - P.pos.z); if (d > 160) continue;
      if (CONBW.on && Math.max(_cbS.x, _cbS.z) > 50) { o.visible = false; B.items.push(CONDR.on && !_cbB.clone().expandByScalar(8).containsPoint(P.pos) ? { o, kind: 'drop', ghosts: [], mats: [], done: false, tg: (.12 + Math.min(1.2, d * .006) + rng() * .3) * k, p0: o.position.clone(), q0: o.quaternion.clone(), H: -(_cbS.y + 1.5), rx: 0, rz: 0 } : { o, kind: 'far', ghosts: [], mats: [], done: false, tg: 1e9 }); continue; }   /* (WARP DE-RES lay-down) the huge pieces (the bowl round her, the stands) RISE out of the ground into place (the real object, no ghost; a drop from the sky passed through her camera) */   /* (WAVE) the huge pieces (the arena's bowl, glass, far set): no ghost (a ghost that size washes the whole sky pale) -- they arrive with the sky */
      const it = { o, kind: kind === 'street' ? 'street' : T >= 0 ? 'blk' : _cbS.y > 3.2 ? 'bld' : 'blk', T, d, ghosts: [], mats: [], seg: 0, ph: 0, landed: false, filled: false, done: false };
      if (it.kind === 'street') { const ax = _cbS.x >= _cbS.z ? 0 : 2, c = ax ? _cbC.z : _cbC.x, half = (ax ? _cbS.z : _cbS.x) / 2, pp = ax ? P.pos.z : P.pos.x, sg = Math.abs(c - half - pp) < Math.abs(c + half - pp) ? 1 : -1;   /* lay away from her */
        it.ax = new THREE.Vector4(ax ? 0 : sg, 0, ax ? sg : 0, 0); it.sg = sg; it.axi = ax; it.cx = _cbC.x; it.cz = _cbC.z; it.b0 = sg > 0 ? c - half : -(c + half); it.len = half * 2; it.tg = (CONST.street + d * .006 + rng() * .3) * k; it.tf = it.tg + .35 * k; it.nseg = Math.max(2, Math.ceil(it.len / CONST.seg)); it.segT = .11 * k; it.off = 0; }
      else if (it.kind === 'blk') { it.ax = new THREE.Vector4(0, 1, 0, 0); it.b0 = _cbB.min.y; it.len = Math.max(.3, _cbS.y); it.tl = (T >= 0 ? CONST.tier[T] + .1 + d * .004 + rng() * .6 : CONST.block + d * .009 + rng() * .9) * k; it.tg = it.tl - CONST.ghost * k; it.off = T >= 0 ? (kind === 'tierD' ? 10 + rng() * 6 : -(_cbS.y + 1.5)) : rng() < .5 ? 9 + rng() * 8 : -(_cbS.y + 1.5); it.fillT = CONST.fill * k; }
      else { it.ax = new THREE.Vector4(0, 1, 0, 0); it.b0 = _cbB.min.y; it.len = _cbS.y; it.tl = (CONST.tier[0] - .15 + d * .004 + rng() * .25) * k; it.tg = it.tl - .7 * k; it.off = rng() < .5 ? 14 + rng() * 8 : -(_cbS.y + 2); }
      if (CONDR.on && it.kind !== 'street' && Math.max(_cbS.x, _cbS.y, _cbS.z) < 8 && d > 6) { it.off = 15 + rng() * 25; it.tx = (rng() - .5) * .5; it.tz = (rng() - .5) * .5; }   /* (WARP DE-RES lay-down) everything drops from the sky (15-40 m), tilted, and settles */
      o.traverse(m => { if (!m.isMesh || !m.visible || m.isSkinnedMesh) return; const gm = conGhostMat(); gm.uniforms.uAx.value.copy(it.ax); gm.uniforms.uB.value.set(it.b0, it.b0 + it.len); gm.uniforms.uF.value = 0; { const M0 = Array.isArray(m.material) ? m.material[0] : m.material; if (M0 && M0.color) gm.uniforms.uC.value.copy(M0.color).multiplyScalar(M0.map ? .55 : 1).lerp(_cnlC.setRGB(.55, .85, 1), .3); }
        const gh = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, gm, m.count) : new THREE.Mesh(m.geometry, gm); if (m.isInstancedMesh) gh.instanceMatrix = m.instanceMatrix;
        gh.matrixAutoUpdate = false; gh.matrix.copy(m.matrixWorld); gh.userData.m0 = m.matrixWorld.clone(); gh.frustumCulled = false; gh.visible = false; gh.renderOrder = 6; scene.add(gh); it.ghosts.push(gh); it.mats.push(gm); });
      o.visible = false; B.items.push(it); } }
  // the hub's own blocks (the voxel cells): ghost cubes in the 3 tiers, per structure down from the sky or up from the ground, course by course
  if (id !== 'arena') { const S = new Map(); for (const [K, c] of cells) { const x = (c.i + .5) * CELL, z = (c.k + .5) * CELL, d = Math.hypot(x - P.pos.x, z - P.pos.z); if (d > 130) continue;
      let q = S.get(c.sid); if (!q) S.set(c.sid, q = { L: [], jm: 0, d: 1e9, dn: hash01((c.sid * 7.77) % 1 + .13) < .5 }); q.L.push(c); q.jm = Math.max(q.jm, c.j); q.d = Math.min(q.d, d); }
    for (const q of S.values()) { const per = (q.jm + 1) / 3; for (const c of q.L) { const T = Math.min(2, Math.floor(c.j / per)), j0 = Math.ceil(T * per), r = hash01(key(c.i, c.j, c.k) % 100003);
        const tl = (CONST.tier[T] + q.d * .004 + (c.j - j0) * .07 + r * .35) * k, tg = tl - (.45 + r * .2) * k, y = (c.j + .5) * CELL;
        B.cellL.push({ c, x: (c.i + .5) * CELL, y, z: (c.k + .5) * CELL, off: q.dn ? 10 + r * 8 : -(y + 1.2), tg, tl, T, landed: false });
        if (c.idx >= 0) { cellPose(c, _m.makeScale(.001, .001, .001).setPosition(c.i * CELL, -50, c.k * CELL)); c.m.instanceMatrix.needsUpdate = true; } } }
    B.cellG = B.cellL.length ? conGhostCells(B.cellL) : null; B.cellL.sort((a, b) => a.tl - b.tl); B.ci = 0; }
  B.tierEnd = CONST.tier.map((t, i) => { let e = (t + CONST.tierLen) * k; for (const it of B.items) { if (it.kind === 'bld') e = Math.max(e, it.tl + (CONST.tier[i] - CONST.tier[0] + CONST.tierLen) * k); if (it.T === i) e = Math.max(e, it.tl + it.fillT); } for (const L of B.cellL || []) if (L.T === i) e = Math.max(e, L.tl); return e + .05; });
  if (CONBW.on) { const W = conWaveGridMake(), U = W.material.uniforms; W.position.set(Math.round(P.pos.x / CONBW.cell) * CONBW.cell, .05 + (P.pos.y > .5 ? 0 : 0), Math.round(P.pos.z / CONBW.cell) * CONBW.cell); U.uC.value.set(P.pos.x, P.pos.z); U.uT.value = 0; U.uK.value = 1; U.uRev.value = 0; U.uSeed.value = Math.random() * 6.28; W.visible = true; B.tick = 0; conBwSound('start'); }
  else { const G = conGridMake(); G.position.set(P.pos.x, .04, P.pos.z); G.material.uniforms.uC.value.set(P.pos.x, P.pos.z); G.material.uniforms.uK.value = 1; G.visible = true; } }
function conStTick(dt) { const B = CONBU; if (B.done) return; B.t += dt; const t = B.t, k = B.k, R = Math.min(150, 4 + CONBU.v * t); CON.buildR = R;
  const G = CONBU.grid; if (G) { G.material.uniforms.uR.value = R; G.material.uniforms.uK.value = t < 6 * k ? 1 : Math.max(0, 1 - (t - 6 * k) / 1.5); }
  { const W = CONBU.wgrid; if (W && W.visible) { W.material.uniforms.uT.value = t; W.material.uniforms.uK.value = t < (CONBW.buildFree || CONBW.build) * .75 ? 1 : Math.max(0, 1 - (t - (CONBW.buildFree || CONBW.build) * .75) / 1.2); if (t < CONBW.R / CONBW.sp * .8 && t - (B.tick || 0) > .16) { B.tick = t; conBwSound('tick'); } } }
  for (const it of B.items) if (it.kind === 'far' && !it.done && t > (CONBW.buildFree || CONBW.build) * .62) { it.o.visible = true; it.done = true; }
  for (const it of B.items) { if (it.kind !== 'drop' || it.done || t < it.tg) continue; const u = Math.min(1, (t - it.tg) / .8), q = u - 1, e = 1 + 2.2 * q * q * q + 1.2 * q * q, o = it.o;   /* ease out + a small settle */
    if (!it.ph) { it.ph = 1; o.visible = true; } o.position.copy(it.p0); o.position.y += it.H * (1 - e); o.quaternion.copy(it.q0); o.rotateX(it.rx * (1 - e)); o.rotateZ(it.rz * (1 - e));
    if (u >= 1) { o.position.copy(it.p0); o.quaternion.copy(it.q0); it.done = true; _cbB.setFromObject(o); _cbB.getCenter(_cV); conSnd('thunk', _cV, 1.2); } }
  for (const it of B.items) { if (it.done || t < it.tg || it.kind === 'drop') continue; const show = v => { for (const g of it.ghosts) g.visible = v; };
    if (!it.ph) { it.ph = 1; show(true); }
    if (it.kind === 'street') { const n = it.filled ? it.nseg : Math.max(0, Math.min(it.nseg, Math.floor((t - it.tf) / it.segT) + 1));
      if (t >= it.tf && n > it.seg) { for (let s = it.seg; s < n; s++) { const w = it.sg * (it.b0 + (s + .5) / it.nseg * it.len); _cV.set(it.axi ? it.cx : w, .3, it.axi ? w : it.cz); conSnd('street', _cV, .9); } it.seg = n; }
      const f = it.seg / it.nseg; for (const m of it.mats) m.uniforms.uF.value = f;
      if (it.seg >= it.nseg && !it.filled) { it.filled = true; it.tEnd = t; it.o.visible = true; } }
    else { const tl = it.tl, u = Math.min(1, (t - it.tg) / Math.max(.01, tl - it.tg)), e = CONBW.on ? 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2) : 1 - Math.pow(1 - u, 3), oy = it.off * (1 - e);   /* WAVE: easeOutBack, a settle overshoot */
      for (const g of it.ghosts) { g.matrix.copy(g.userData.m0); if (CONDR.on && it.tx !== undefined) { _drM.makeRotationFromEuler(_drEu.set(it.tx * (1 - e), 0, it.tz * (1 - e))); const el = g.matrix.elements, px = el[12], py = el[13], pz = el[14]; el[12] = el[13] = el[14] = 0; g.matrix.premultiply(_drM); el[12] = px; el[13] = py; el[14] = pz; } g.matrix.elements[13] += oy; }
      if (u >= 1 && !it.landed) { it.landed = true; _cbB.setFromObject(it.ghosts[0] || it.o); _cbB.getCenter(_cV); conSnd('thunk', _cV, it.kind === 'bld' ? 1 : .8); }
      if (it.landed && !it.filled) { let f; if (it.kind === 'blk') f = Math.min(1, (t - tl) / it.fillT); else { f = 0; for (let T = 0; T < 3; T++) { const a = (CONST.tier[T] - CONST.tier[0]) * k + tl, uu = Math.min(1, Math.max(0, (t - a) / (CONST.tierLen * .8 * k))); f = Math.max(f, (T + uu) / 3 * (uu > 0 ? 1 : 0)); if (uu > 0 && uu < 1 && !it['s' + T]) { it['s' + T] = 1; _cbB.setFromObject(it.o); _cbB.getCenter(_cV); conSnd('shim', _cV, .8); } } }
        if (it.kind === 'blk' && !it.s0) { it.s0 = 1; _cbB.setFromObject(it.ghosts[0] || it.o); _cbB.getCenter(_cV); conSnd('shim', _cV, .7); }
        for (const m of it.mats) m.uniforms.uF.value = f; if (f >= 1) { it.filled = true; it.tEnd = t; it.o.visible = true; } } }
    if (it.filled) { const a = 1 - (t - it.tEnd) / (.3 * k); for (const m of it.mats) m.uniforms.uA.value = Math.max(0, a); if (a <= 0) { show(false); it.done = true; } } }
  if (B.cellG) { B.cellG.material.uniforms.uS.value = t; const L = B.cellL; let thk = 0;
    while (B.ci < L.length && L[B.ci].tl <= t) { const C = L[B.ci++], c = C.c; if (c.idx >= 0) { cellPose(c, null); c.m.instanceMatrix.needsUpdate = true; } if (thk++ < 2) { _cV.set(C.x, C.y, C.z); conSnd('thunk', _cV, .55); } } }
  for (let T = 0; T < 3; T++) if (!B.tierBoom[T] && t >= B.tierEnd[T]) { B.tierBoom[T] = 1; _cV.set(player.pos.x + Math.sin(camYaw) * 30, 8 + T * 8, player.pos.z + Math.cos(camYaw) * 30); conSnd('boom', _cV, 1.4); } }
function conStFinish() { const B = CONBU; for (const it of B.items || []) { it.o.visible = true; if (it.p0) { it.o.position.copy(it.p0); it.o.quaternion.copy(it.q0); } for (const g of it.ghosts) { scene.remove(g); } for (const m of it.mats) m.dispose(); } B.items = [];
  for (const C of B.cellL || []) if (C.c.idx >= 0 && C.c.pm) { cellPose(C.c, null); C.c.m.instanceMatrix.needsUpdate = true; } B.cellL = [];
  if (B.cellG) { scene.remove(B.cellG); B.cellG.geometry.dispose(); B.cellG.material.dispose(); B.cellG = null; } if (B.grid) B.grid.visible = false; if (B.wgrid) B.wgrid.visible = false; if (CONBW.on && !B.done) conBwSound('end'); B.done = true; }
// pre-warm (with the hall): the CITY SKY's background program (BackgroundCubeMaterial). The hall's background is a plain colour, so the city's sky texture
// first drew (and compiled) on the arrival frame -- the ~200 ms hitch there. One tiny render of it into a 4 px target (the world draws into a target too: same program).
function conBgWarm() { const bg = scene.background && scene.background !== CON.bg ? scene.background : CON.bg0; if (!bg || !bg.isTexture) return;
  const sc = new THREE.Scene(), rt = new THREE.WebGLRenderTarget(4, 4), prev = renderer.getRenderTarget(); sc.background = bg; sc.backgroundBlurriness = scene.backgroundBlurriness; sc.backgroundIntensity = scene.backgroundIntensity; sc.backgroundRotation.copy(scene.backgroundRotation);
  try { renderer.setRenderTarget(rt); renderer.render(sc, camera); } finally { renderer.setRenderTarget(prev); rt.dispose(); } }
// pre-warm (with the hall): the ghost programs (plain + instanced) and the cell ghost
function conGhostWarm() { const L = []; const gm = conGhostMat(), a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), gm), b = new THREE.InstancedMesh(a.geometry, gm, 1), c = conGhostCells([{ x: 0, y: 0, z: 0, off: 0, tg: 0, tl: 1 }]); L.push(a, b, c);
  for (const o of L) { o.position.copy(CON.c); if (o !== c) scene.add(o); } try { for (const o of L) conPathCompile(o); } catch (e) {} for (const o of L) scene.remove(o); }
// THE SKY REVEAL (Colin on 1679: "the HDR background just POPPED in -- reveal it with a noise-dissolve emanating out from her"): a white dome round the camera
// (the Construct's own white, drawn just after the sky layers and before the world, no depth) dissolves away in blocky noise cells, starting straight ahead of
// her and spreading round, with a cyan edge, while the real sky + backdrops are already back behind it. One draw, only during the reveal.
// (Colin after 1712: "the HDR sky still just clicks on ... a force-field reveal, like a movie shield getting hit") THE SHIELD: the white dome is a force field of HEX
// cells (a hex grid on each cube face of the sphere, faint lines). RIPPLES start from 5 points on it (straight ahead of her first, then overhead and round
// about, staggered), their fronts wobbling with noise, growing until they merge and fill it; each front is a band of lit hex cells that FLICKER (glitch), every
// cell drops out on its own beat as the front passes, its hex outline lingering a moment, and the real sky shows through behind. Opaque, drawn after the sky
// layers and before the world with no depth test (it covers the sky, never the city); the TRANSPARENT sky layers (clouds) come back only at 85 %. One draw.
function conDomeMake() { if (CON.dome) return CON.dome; const S = []; for (let i = 0; i < 5; i++) S.push(new THREE.Vector3(0, 0, -1));
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 64, 32)   /* inside the camera's far plane (700): the 1685 dome at 900 was clipped away, the sky just popped */, new THREE.ShaderMaterial({ uniforms: { uU: { value: 0 }, uT: { value: 0 }, uS: { value: S }, uCol: { value: CON.bg.clone() } },
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uU, uT; uniform vec3 uS[5], uCol; varying vec3 vD;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float hd(vec2 p) { p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
      void main() { vec3 a = abs(vD); vec2 q; float face;
        if (a.x > a.y && a.x > a.z) { q = vD.yz / a.x; face = sign(vD.x); } else if (a.y > a.z) { q = vD.xz / a.y; face = 3. + sign(vD.y); } else { q = vD.xy / a.z; face = 6. + sign(vD.z); }
        q *= 11.; const vec2 sg = vec2(1., 1.7320508); vec4 hc = floor(vec4(q, q - vec2(.5, 1.)) / sg.xyxy) + .5; vec4 hh = vec4(q - hc.xy * sg, q - (hc.zw + .5) * sg);
        vec4 cell = dot(hh.xy, hh.xy) < dot(hh.zw, hh.zw) ? vec4(hh.xy, hc.xy) : vec4(hh.zw, hc.zw + .5); vec2 id = cell.zw + face * 41.;
        float line = 1. - smoothstep(.035, .09, .5 - hd(cell.xy));   /* the hex outline */
        float best = -9.; for (int i = 0; i < 5; i++) { float dl = i == 0 ? 0. : .06 + .07 * float(i), r = (uU - dl) * 1.75; if (r <= 0.) continue;
          float ang = acos(clamp(dot(vD, uS[i]), -1., 1.)), nz = vn(vD * 3.2 + float(i) * 4.7) - .5; best = max(best, r + nz * .55 - ang); }
        float dc = best + (h1(id) - .5) * .2;   /* each cell on its own beat */
        if (dc > .28) discard;   /* the sky shows through */
        if (dc > 0.) { float fd = 1. - dc / .28; if (line * fd < .3) discard; gl_FragColor = vec4(vec3(.45, 1.25, 1.6) * (.6 + .6 * fd), fd); return; }   /* the passed cell's outline, lingering */
        float near = smoothstep(-.34, 0., dc), fl = step(.55, h1(id + floor(uT * 15.))) * near, ring = smoothstep(-.12, 0., dc);
        vec3 c = mix(uCol, vec3(.62, 1., 1.12), line * (.1 + .9 * near)); c = mix(c, vec3(.75, 1.25, 1.45), fl * .4 + ring * .55);
        gl_FragColor = vec4(c, 1.); }` }));
  m.renderOrder = -1; m.frustumCulled = false; m.visible = false; scene.add(m); CON.dome = m; return m; }   /* opaque, after the sky layers (<= -2), before the world, no depth: it covers the sky, never the city */
function conBuildLight() { const k = Math.min(1, CON.go.t / CONGO.build), kl = CONBU.staged ? _cnlS(.08, .5, k) : _cnlS(.15, .95, k), R = CON.buildR;
  const L = (o, hex, i) => { _cnlC.copy(o.color); o.color.setHex(hex).lerp(_cnlC, kl); o.intensity = i + (o.intensity - i) * kl; };
  const Q = CONRIG; L(hemi, Q.hc, Q.hi); _cnlC.copy(hemi.groundColor); hemi.groundColor.setHex(Q.hg).lerp(_cnlC, kl); L(sun, Q.sc, Q.si); L(fill, Q.fc, Q.fi);
  const fn = scene.fog.near, ff = scene.fog.far, kf = _cnlS(.75, 1, k); _cnlC.copy(scene.fog.color); scene.fog.color.copy(CON.bg).lerp(_cnlC, _cnlS(.55, 1, k));
  const alt = CONSD.ph ? Math.max(0, camera.position.y - 2) * CONSD.fogAlt : 0; scene.fog.near = R * .45 + alt + (fn - R * .45 - alt) * kf; scene.fog.far = (R + 16 + alt) + (ff - R - 16 - alt) * kf;   /* (skydive) seen from up high: the front's fog counts her height */ KL.exposure = CON.exp + (KL.exposure - CON.exp) * kl;
  const bgPass = scene.background !== null;   /* (1675) a pass that nulled the background (PLAYER HI-RES) keeps it null */
  const u = _cnlS(.45, .97, k), D = conDomeMake(); if (CONBW.on && CON.go && CON.go.D && CON.go.D.id === 'arena') { D.visible = false; if (!CON.go.sky && bgPass) scene.background = CON.bg; return; }   /* (WAVE) the arena: no dome; its sky comes back in conGoTick */ D.material.uniforms.uCol.value.copy(CON.bg);   /* the sky reveal: the white dome dissolves over the real sky from k .45 */
  if (u <= 0) { if (bgPass) scene.background = CON.bg; if (CON.env) scene.environment = CON.env; for (const o of CON.skySet) o.visible = false; D.visible = false; }
  else { if (CON.bg0 && bgPass) scene.background = CON.bg0; if (CON.env0) scene.environment = CON.env0; if (CON.hidVis.size) { for (const [o, v] of CON.hidVis) { if (CONBU.staged && u < .85) { const TS = CON.trSky || (CON.trSky = new Map()); if (!TS.has(o)) { let tr = false; o.traverse(q => { const M = q.material; if (M && (M.transparent || (Array.isArray(M) && M.some(mm => mm.transparent)))) tr = true; }); TS.set(o, tr); } if (TS.get(o)) continue; } o.visible = v || CON.cityOn.has(o); CON.hidVis.delete(o); } }
    if (!CON.domeF) { const y = camYaw, S = D.material.uniforms.uS.value; CON.domeF = true; D.material.uniforms.uCol.value.copy(CON.bg);   /* (1833) the reveal starts from this frame's hall colour, not the one cloned at build */   /* the 5 ripple seeds: ahead of her (the camera's way), overhead, round about */
      S[0].set(Math.sin(y), .12, Math.cos(y)).normalize(); S[1].set(0, 1, 0); S[2].set(Math.sin(y + 2.1), .45, Math.cos(y + 2.1)).normalize(); S[3].set(Math.sin(y - 2.2), .3, Math.cos(y - 2.2)).normalize(); S[4].set(-Math.sin(y), .2, -Math.cos(y)).normalize(); }
    D.visible = u < .999; D.position.copy(camera.position); D.material.uniforms.uU.value = u; D.material.uniforms.uT.value = CON.t; } }
// ================================================================ PAD RISE + SKYDIVE (Colin, Dec 12, HAZARD CITY first; single player). She stands on the
// destination's OWN pad (it is armed under her, so it reads as "this pad takes me there"); after the lock + a beat it RISES like a glass elevator (24 m,
// eased), the hub DEMATERIALISES below + round her (the hall's cell dissolve from the pad out), the white goes to a dark VOID with slow wire SHAPES turning.
// Then she + the pad are 90 m over the city spawn and the city BUILDS on the ground below (the staged build-up, seen from above; the sky shield breaks over
// it). A JUMP (tap) once the first tier is down -- or by itself 3 s after the build -- and the pad dissolves: the SKYDIVE (~20 s): belly-down, the left
// stick steers where she lands (forward = tuck: faster; back = flare: slower), wind streaks + wind, the camera behind + above looking down. Near the
// ground she flips upright, drops hard, a short JET burst, and lands with the HERO LANDING; the landing spot is nudged to the nearest clear walkable top
// if her column is blocked. Shooting / the jet in the fall: the normal air rules (the jet lit = the dive lets go of her fall speed).
// Perf LOOK: CONSTRUCT HUB ENTRY: SKYDIVE (default, the city) / GATE (the walk-through).
const CONSD = { ph: null, T: 0, t: 0, rise: 4.6, riseH: 24, alt: 90, alt2: 72, base: 3.6, dive: 9.5, flare: 2.4, hs: 7.5, hand: 9, burst: 3.4, auto: 3, jumpAt: 3.0, th: 0, cw: 0, void: 0x0b0d1a,
  fogAlt: (() => { try { const v = localStorage.getItem('santa.conDiveFog'); return v === null ? 0 : +v || 0; } catch (e) { return 0; } })(), shapes: null, pad: null, wind: null, safe: null, log: [], peak: { calls: 0, tris: 0, progs: 0 } };
CON.entry = 'GATE';   /* (Colin, again on 1779: "the plates should just select ... it happened again and I wasn't trying to go") ALWAYS the gate at load: no saved key can bring the per-pad rise back (old santa.conEntry / santa.conEntry2 are ignored); the SKYDIVE comparison is a session-only debug toggle */
function conNoLay() { return !!CONSD.ph && CONSD.ph !== 'rise'; }   /* (1756, 02 layStreets) */
CON.drop = (() => { try { const v = localStorage.getItem('santa.conDrop2'); return v === 'HIGH' || v === 'GROUND' ? v : 'SHORT'; } catch (e) { return 'SHORT'; } })();   /* (1812) SHORT default (new key: everyone starts on SHORT) */
// ---- (Colin on 1796: "the minute you go through it and it launches you, you shouldn't be walking -- you should be suspended in the air until you're in the
// area, then fall a subtle (not long) distance, land on the ground in the superhero pose, for continuity") GATE DROP: SHORT. Through the membrane she is
// LIFTED (1.6 m, a little drift on through the ring, a slow bob, leaning in her air pose: no walking, no input) for the whole dissolve; in the place she is
// already up (CONAR.hang m over the arrival spot), HANGS a beat (sinking a touch) while the build-up starts, then DROPS and lands in the hero crouch.
const CONAR = { ph: null, t: 0, lift: 1.6, drift: 1.5, hang: 6.5, hangT: 1.4, th: .18, p0: new THREE.Vector3(), log: [] };
// (Colin: "if she's tucked when she jumps through the portal she STAYS tucked until the level loads") UN-TUCK: through every gate / pad transition she lets go
// of the jump / flip / tuck / roll / slam / swing state, so the game's own airborne rule plays her FLOATING loop (Mixamo Floating: limbs loose, a slow drift),
// held through the load / the build-in, and lands in the hero landing. Called at the gate and every frame of the lift / hang / dive.
function conUntuck(P = player) { if (!P) return; P.aflip = null; P.flipT = 9; P.jumpT = 9; P.air = Math.max(P.air || 0, 1); P.slam = null; P.slamAfter = 0; P.rollT = 0; P.swingT = 99; if (P.mel) P.mel = null; }
function conArSink() { const A = CONAR, P = player; A.ph = 'sink'; A.t = 0; A.p0.copy(P.pos); A.log = [{ ev: 'sink', t: 0 }]; A.T = 0; }   /* (FLOOR) she falls on down the shaft, the float held */
function conArLift() { const A = CONAR, P = player; A.ph = 'lift'; A.t = 0; A.p0.copy(P.pos); A.log = [{ ev: 'lift', t: 0, at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)) }]; A.T = 0; }
function conArArrive() { const A = CONAR, P = player, sp = conSafeTop(P.pos.x, P.pos.z, P.pos.y + 20); if (sp) { P.pos.x = sp.x; P.pos.z = sp.z; }
  let fl = P.pos.y; try { const f = floorBelow(P.pos.x, P.pos.z, P.pos.y + 20); if (f > -1e8) fl = f; } catch (e) {} P.pos.y = fl + A.hang; A.p0.copy(P.pos); try { camLook.y = P.pos.y + CAM.look; P.camY1 = P.camYL = camLook.y; } catch (e) {}   /* (the rig's own cut-snap places the camera; only the look height is snapped) */   /* the camera arrives WITH her: up there, not trailing from the ground */ A.ph = 'hang'; A.t = 0; A.log.push({ ev: 'appear', t: +A.T.toFixed(2), at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)) }); }
function conArTick(dt) { const A = CONAR, P = player, S = CONSD; A.t += dt; A.T += dt; const bob = Math.sin(A.T * 2.6) * .07;
  if (A.ph === 'sink') { const u = A.t; P.pos.set(A.p0.x, A.p0.y - Math.min(CONPORT.sink, 1.6 * u * u + 1.2 * u), A.p0.z); P.vel.set(0, -4, 0); P.grounded = false; P.dropPeak = 0; conUntuck(P); S.th += (A.th - S.th) * Math.min(1, dt * 3); S.fx = 0; return; }
  if (A.ph === 'lift' || A.ph === 'hang') { let x = A.p0.x, y = A.p0.y, z = A.p0.z;
    if (A.ph === 'lift') { const u = Math.min(1, A.t / 1.2), e = u * u * (3 - 2 * u); y += A.lift * e + bob * e; z -= A.drift * e; } else { const u = Math.min(1, A.t / A.hangT); y += bob - .3 * u * u; }
    P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.grounded = false; P.dropPeak = 0; conUntuck(P); S.th += (A.th - S.th) * Math.min(1, dt * 3); S.fx = 0;
    if (A.ph === 'hang' && A.t >= A.hangT) { A.ph = 'fall'; A.t = 0; P.vel.set(0, -3, 0); A.log.push({ ev: 'drop', t: +A.T.toFixed(2) }); try { sfxSet('whoosh', .3, 1.2, 1.4); } catch (e) {} } return; }
  if (A.ph === 'fall') { conUntuck(P); S.th *= Math.max(0, 1 - dt * 6); let h = 9; try { h = P.pos.y - floorBelow(P.pos.x, P.pos.z, P.pos.y); } catch (e) {}
    P.dropPeak = Math.max(P.dropPeak || 0, HERO.h + 1.5); if (h < 2.5 && P.vel.y > -14) P.vel.y = -14;   /* a SHORT drop that still lands as the hero crouch (07b: 8 m + -12 m/s) */
    P.vel.x *= Math.exp(-dt * 4); P.vel.z *= Math.exp(-dt * 4);
    if (P.grounded || A.t > 3) { try { if (CONDROP.land) { let fb = null; try { fb = floorBelow(P.pos.x, P.pos.z, P.pos.y + 1); } catch (e) {} CONDROP.last = { name: CONDROP.land.name, at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), grounded: !!P.grounded, floor: fb > -1e8 ? +fb.toFixed(2) : null }; } } catch (e) {}   /* (DROP POINTS) measured at landing */ A.log.push({ ev: 'landed', t: +A.T.toFixed(2), at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(2)), hero: !!(P.hlDur > 0 || P.hlaW || P.hrdT > 0), grounded: P.grounded }); A.ph = null; S.th = 0; S.pv = null; } } }
// (Colin on 1775: "falling in from the sky I could still see happening THROUGH the portal") GATE DROP: SKY -- the gate's warp ends with her out of a portal
// high over Hazard City (CONSD.alt2), falling in while the city builds below; the same steered skydive, no pad, no flat cards. GROUND = the old arrival.
// (Colin: "multiple drop points ... so when four people or more play there's different areas around the central hub") DROP POINTS: named landing spots round
// Hazard City's spawn plaza (offsets from SLICE.spawn). DROP POINT: RANDOM (default) / 1..N fixed / DIRECT (the direct boot's spawn). Picked at the story pad
// press (the chunk pre-build rings it), snapped at arrival to open STREET-LEVEL ground (floor < 1.2 m, head room clear, spiral search to 30 m).
// Multiplayer: conDropFor(k) = player k's point (k mod N), JAX.construct.drop.
const CONDROP = { pts: [['PLAZA', 0, 0], ['NORTH', 0, -64], ['EAST', 64, 0], ['SOUTH', 0, 64], ['WEST', -64, 0], ['NORTH-EAST', 46, -46]], mode: (() => { try { return localStorage.getItem('santa.dropPoint') || 'RANDOM'; } catch (e) { return 'RANDOM'; } })(), pick: null, land: null, last: null, log: [] };
function conDropFor(k) { const P = CONDROP.pts[((k % CONDROP.pts.length) + CONDROP.pts.length) % CONDROP.pts.length], sp = SLICE.spawn; return { i: CONDROP.pts.indexOf(P), name: P[0], x: sp[0] + P[1], z: sp[2] + P[2] }; }
function conDropPick() { const M = CONDROP.mode, N = CONDROP.pts.length; const i = M === 'DIRECT' ? 0 : M === 'RANDOM' ? Math.floor(Math.random() * N) : Math.max(0, Math.min(N - 1, (+M || 1) - 1)); CONDROP.pick = conDropFor(i); CONDROP.land = null; return CONDROP.pick; }
function conDropGround(x, z) { const ok = (X, Z) => { let top; try { top = floorBelow(X, Z, 80); } catch (e) { return null; } if (!(top > -1e8) || top > 1.2) return null; for (const h of [.4, 1.0, 1.6, 2.4]) if (solidAt(_cdW.set(X, top + h, Z))) return null; return top; };
  let t = ok(x, z); if (t !== null) return { x, z, top: t }; for (let r = 2; r <= 30; r += 2) for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; t = ok(X, Z); if (t !== null) return { x: X, z: Z, top: t }; } return { x, z, top: null }; }
function conDropPt() { const p = CONDROP.pick || conDropPick(); if (!CONDROP.land) { CONDROP.land = Object.assign({ name: p.name, i: p.i }, conDropGround(p.x, p.z)); CONDROP.log.push(CONDROP.land); } return [CONDROP.land.x, 0, CONDROP.land.z]; }
function conDropArrive(D) { const P = player, sp = conDropPt(), S = CONSD; P.pos.set(sp[0], S.alt2, sp[2]); P.vel.set(0, -1, 0); P.grounded = false; camYaw = P.yaw = 0;
  S.ph = 'dive'; S.t = 0; S.T = 0; S.th = Math.PI / 2 * .9; S.vf = 2; S.log = [{ ev: 'portal', t: 0, at: [sp[0], S.alt2, sp[2]] }]; S.peak = { calls: 0, tris: 0, progs: 0 }; S.minH = undefined; S.gate = 1; S.cw = 1;
  const R = conPortalRing(); R.position.set(P.pos.x, P.pos.y + 2.4, P.pos.z); R.material.color.setHex(D.col); R.visible = true; R.userData.t = 0; }
function conPortalRing() { if (CONSD.ring2) return CONSD.ring2; const m = new THREE.Mesh(new THREE.TorusGeometry(2.6, .09, 8, 64), new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false }));
  m.rotation.x = Math.PI / 2; m.visible = false; m.frustumCulled = false; scene.add(m); CONSD.ring2 = m; return m; }   /* the portal she drops out of: a solid ring of light, closing behind her (no card) */
// ---- (title worker, Dec 13: the QUICK PLAY TRAPDOOR) conSkyDive({ alt, x, z }): the steered skydive on the NORMAL game, outside the hub (CON.on false, the
// hall never built): she is put alt m (default 38) over the floor at x, z (default: where she is), belly-down, steered by the stick, the wind, the near-ground
// flip + the hero landing -- no pad, no ring, no build-up. The tick runs from conTick (it returns before anything else when CON is off); the camera + the pose
// are applied at render by a hook CHAINED onto scene.onBeforeRender (whatever was there still runs). Safe with CON.g null. Returns true if it started.
function conSkyDive(o = {}) { if (CON.on || CONSD.ph || !player || !model) return false; const P = player, S = CONSD, x = o.x ?? P.pos.x, z = o.z ?? P.pos.z;
  let fl = 0; try { const f = floorBelow(x, z, 400); if (f > -1e8) fl = f; } catch (e) {} const y = fl + (o.alt ?? 38);
  P.pos.set(x, y, z); P.vel.set(0, -1, 0); P.grounded = false; P.dropPeak = 0;
  S.ph = 'dive'; S.t = 0; S.T = 0; S.th = Math.PI / 2 * .9; S.vf = 2; S.log = [{ ev: 'skydive', t: 0, at: [x, y, z].map(v => +v.toFixed(1)) }]; S.peak = { calls: 0, tris: 0, progs: 0 }; S.minH = undefined; S.gate = 0; S.cw = 1; S.burst = false; S.pv = null;
  conPoseHook(); return true; }
function conPoseHook() { if (conPoseHook.on) return; conPoseHook.on = true; const prev = scene.onBeforeRender; scene.onBeforeRender = function (...a) { if (!CON.on && (CONSD.ph || CONSD.th > .002 || CONAR.ph)) { try { conDiveCam(); } catch (e) {} } return prev ? prev.apply(this, a) : undefined; }; }   /* the dive camera / the float pose at render, outside the hub (chained) */
function conDiveDest(D) { return !!D && D.id === 'story' && CON.entry === 'SKYDIVE'; }
function conDiveWarm() { const S = CONSD.shapes = new THREE.Group(), rng = conRng(404), geos = [new THREE.IcosahedronGeometry(1, 0), new THREE.OctahedronGeometry(1, 0), new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.TetrahedronGeometry(1.2, 0), new THREE.DodecahedronGeometry(1, 0)];
  const mat = new THREE.LineBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  for (let i = 0; i < 9; i++) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geos[i % geos.length]), i % 3 ? mat : (CONSD.mat2 || (CONSD.mat2 = new THREE.LineBasicMaterial({ color: 0xc58cff, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }))));
    const a = i / 9 * Math.PI * 2 + rng(), r = 16 + rng() * 22; e.position.set(Math.sin(a) * r, 6 + rng() * 30, Math.cos(a) * r); e.scale.setScalar(2.5 + rng() * 5); e.userData.w = [(rng() - .5) * .3, (rng() - .5) * .3, rng() * .4 + .1]; S.add(e); }
  CONSD.mat = mat; geos.forEach(g => g.dispose()); S.visible = false; S.frustumCulled = false; scene.add(S);
  const p0 = CON.pads[0]; CONSD.pad = new THREE.Mesh(p0.plate.geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); CONSD.pad.visible = false; CONSD.pad.frustumCulled = false; scene.add(CONSD.pad);
  conPortalRing(); for (const o of [S, CONSD.pad, CONSD.ring2]) { o.visible = true; o.position.copy(CON.c); try { conPathCompile(o); } catch (e) {} o.visible = false; } }
function conLiftStart(p) { if (CONSD.ph || CON.st !== 'hall') return; const P = player; CONSD.ph = 'rise'; CONSD.t = 0; CONSD.p = p; CONSD.bg0 = CON.bg.clone(); CON.st = 'rise';
  const L = CONSD.pad; L.position.set(p.x, .11, p.z); L.rotation.copy(p.plate.rotation); L.visible = true; p.plate.visible = false; CONSD.sh0 = new THREE.Vector3(p.x, 0, p.z); CONSD.shapes.position.copy(CONSD.sh0); CONSD.shapes.visible = true;
  CONU.uDis.value.set(p.x, 0, p.z, .01); CON.beamM.visible = false; CONSD.log = []; CONSD.peak = { calls: 0, tris: 0, progs: 0 };
  try { sfxSet('rumble', .5, .7, .8); sfxSet('imp_metal', .4, .6, .7); } catch (e) {} conTone('sawtooth', 55, 140, 4.4, .09, 500); conTone('sine', 110, 330, 4.6, .06, 1800); }
function conLiftArrive() { const P = player, D = CONSD.p.D, sp = SLICE.spawn, dx = P.pos.x - CONSD.p.x, dz = P.pos.z - CONSD.p.z;   /* the hall gone: over the city, the build-up below */
  GF.tpTag = 'construct -> ' + D.id + ' (skydive)'; CON.g.visible = false; try { conChunkPurge(); } catch (e) {} for (const [o, v] of CON.hidVis) if (!CON.skySet.has(o)) { o.visible = v || CON.cityOn.has(o); CON.hidVis.delete(o); } if (GF.mover === conMover) GF.mover = null;
  CONSD.c = new THREE.Vector3(sp[0], CONSD.alt, sp[2]); P.pos.set(sp[0] + dx, CONSD.alt, sp[2] + dz); P.vel.set(0, 0, 0); camYaw = P.yaw = 0; CONSD.pad.position.set(sp[0], CONSD.alt - .09, sp[2]);
  CONSD.shapes.position.set(sp[0], CONSD.alt - 30, sp[2]); CON.go = { D, t: 0 }; if (CONBU.staged) conStStart(D.id); else conRiseStart(D.id); CONU.uDis.value.w = -1; CON.st = 'build'; CON.buildR = CONGO.r0;
  CONSD.ph = 'top'; CONSD.t = 0; CONSD.goneAt = null; try { sfxSet('whoosh', .35, .7, .8); } catch (e) {} }
function conWind(k) { try { if (!AC) return; let W = CONSD.wind; if (!W && k > 0) { const n = AC.sampleRate * 2 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = b; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .7; g.gain.value = 0; src.connect(bp); bp.connect(g); g.connect(OUT()); src.start(); W = CONSD.wind = { src, bp, g }; }
    if (!W) return; const t = AC.currentTime; W.g.gain.setTargetAtTime(k * .22, t, .15); W.bp.frequency.setTargetAtTime(380 + k * 700, t, .2); if (k <= 0) { const w = W; CONSD.wind = null; setTimeout(() => { try { w.src.stop(); w.g.disconnect(); } catch (e) {} }, 900); } } catch (e) {} }
const _cdV = new THREE.Vector3(), _cdW = new THREE.Vector3();
function conSafeTop(x, z, y) { const ok = (X, Z) => { let top; try { top = floorBelow(X, Z, y); } catch (e) { return null; } if (!(top > -1e8)) return null; for (const h of [.4, 1.0, 1.6]) if (solidAt(_cdW.set(X, top + h, Z))) return null; return top; };
  if (ok(x, z) !== null) return null; for (let r = 1; r <= 10; r++) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (ok(X, Z) !== null) return { x: X, z: Z }; } return null; }
function conDiveTick(dt) { const P = player, S = CONSD; S.t += dt; S.T += dt; const i = renderer.info; if (S.ph !== 'rise') { S.peak.calls = Math.max(S.peak.calls, i.render.calls); S.peak.tris = Math.max(S.peak.tris, i.render.triangles); S.peak.progs = Math.max(S.peak.progs, i.programs ? i.programs.length : 0); }
  if (S.shapes && S.shapes.visible) { const o = S.ph === 'rise' ? Math.min(1, S.t / 1.5) : Math.max(0, 1 - S.t / 2.5); S.mat.opacity = S.mat2.opacity = .55 * o; for (const e of S.shapes.children) { const w = e.userData.w; e.rotation.x += w[0] * dt; e.rotation.y += w[1] * dt; e.position.y += w[2] * dt; } if (S.ph !== 'rise' && o <= 0) S.shapes.visible = false; }
  if (S.ph === 'rise') { const u = Math.min(1, S.t / S.rise), e = u * u * (3 - 2 * u), y = .2 + S.riseH * e, L = S.pad, p = S.p;
    L.position.y = y - .09; P.pos.y = y; P.vel.set(0, 0, 0); P.grounded = true; const dx = P.pos.x - p.x, dz = P.pos.z - p.z, dl = Math.hypot(dx, dz); if (dl > .9) { P.pos.x = p.x + dx / dl * .9; P.pos.z = p.z + dz / dl * .9; }
    CONU.uDis.value.w = .01 + 140 * Math.pow(Math.min(1, S.t / 3.6), 1.7); CON.bg.copy(S.bg0).lerp(_cnlC.setHex(S.void), _cnlS(.3, 3.6, S.t));
    if (S.t >= S.rise + .3) conLiftArrive(); return; }
  if (S.ph === 'top') { const L = S.pad, c = S.c; P.pos.y = c.y; P.vel.set(0, 0, 0); P.grounded = true; const dx = P.pos.x - c.x, dz = P.pos.z - c.z, dl = Math.hypot(dx, dz); if (dl > .9) { P.pos.x = c.x + dx / dl * .9; P.pos.z = c.z + dz / dl * .9; }
    if (CON.st === 'gone' && S.goneAt == null) S.goneAt = S.T; const go = (input.jump && CON.go && CON.go.t > S.jumpAt) || (S.goneAt != null && S.T - S.goneAt > S.auto);
    if (go) { S.ph = 'dive'; S.t = 0; S.th = 0; S.vf = -3; P.vel.set(0, 3, 0); P.grounded = false; L.visible = false; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; conPuff(L.position.x + Math.sin(a) * 1.3, L.position.y, L.position.z + Math.cos(a) * 1.3, Math.sin(a) * 3, -1, Math.cos(a) * 3, .6, .3, 1.1, 0x9ff4ff, 0x5a7aff, true, .8, 2, 0); }
      S.log.push({ ev: 'jump', t: +S.T.toFixed(1), auto: !input.jump }); try { sfxSet('whoosh', .55, .6, .7); } catch (e) {} conTone('sine', 880, 220, .5, .07, 4000); }
    return; }
  const h = P.pos.y - (() => { try { return floorBelow(P.pos.x, P.pos.z, P.pos.y); } catch (e) { return 0; } })();
  if (S.ph === 'dive') { conUntuck(P); const fy = input.move.y || 0, fx = input.move.x || 0, jet = typeof JET !== 'undefined' && JET.on;
    if (!jet) { const vf = S.base + Math.max(0, fy) * (S.dive - S.base) - Math.max(0, -fy) * (S.base - S.flare); S.vf = (S.vf ?? -P.vel.y) + (vf - (S.vf ?? -P.vel.y)) * Math.min(1, dt * 2.5); P.vel.y = -S.vf; } else S.vf = -P.vel.y;   /* her fall speed IS this (gravity would run away with it): eased between tuck + flare */
    _cdV.copy(camR).multiplyScalar(fx * S.hs).addScaledVector(camF, Math.max(-.4, fy) * S.hs); P.vel.x += (_cdV.x - P.vel.x) * Math.min(1, dt * 2.2); P.vel.z += (_cdV.z - P.vel.z) * Math.min(1, dt * 2.2);
    P.yaw = camYaw + fx * .5; S.th += (Math.PI / 2 * .9 + fy * .28 - S.th) * Math.min(1, dt * 4); conWind(.45 + .55 * Math.min(1, -P.vel.y / S.dive)); S.minH = Math.min(S.minH ?? 1e9, h);
    if (h < S.hand && S.t > 1) { S.ph = 'land'; S.t = 0; S.safe = conSafeTop(P.pos.x, P.pos.z, P.pos.y); S.log.push({ ev: 'flip', t: +S.T.toFixed(1), at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), nudge: S.safe ? [S.safe.x, S.safe.z].map(v => +v.toFixed(1)) : null }); P.vel.y = -17; } }
  else if (S.ph === 'land') { S.th *= Math.max(0, 1 - dt * 9); if (S.safe) { P.pos.x += (S.safe.x - P.pos.x) * Math.min(1, dt * 6); P.pos.z += (S.safe.z - P.pos.z) * Math.min(1, dt * 6); } P.vel.x *= Math.exp(-dt * 3); P.vel.z *= Math.exp(-dt * 3);
    if (!S.burst && h < S.burst) { S.burst = true; P.vel.y = -13.5; try { sfxSet('whoosh', .45, 1.3, 1.5); } catch (e) {} conTone('sawtooth', 140, 60, .35, .12, 900); }
    if (P.grounded || S.t > 4) { try { if (CONDROP.land) { let fb = null; try { fb = floorBelow(P.pos.x, P.pos.z, P.pos.y + 1); } catch (e) {} CONDROP.last = { name: CONDROP.land.name, at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)), grounded: !!P.grounded, floor: fb > -1e8 ? +fb.toFixed(2) : null }; } } catch (e) {}   /* (DROP POINTS) measured at landing */ S.log.push({ ev: 'landed', t: +S.T.toFixed(1), at: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(2)), hero: !!(P.hla || P.hlaW), grounded: P.grounded }); S.ph = null; S.burst = false; S.th = 0; S.pv = null; S.gate = 0; conWind(0); if (CONW.mesh) CONW.mesh.visible = false; return; } }
  S.fx = input.move.x || 0;   /* (the pose itself is set at render: conDivePose) */
  if (S.gate && CONBU.grid) CONBU.grid.visible = false;   /* no flat plane under the fall: the build-front's scan grid read as a giant disc from up there */ }
// at render, AFTER every other pose writer of the frame (Colin on 1775: "very glitchy ... rotated about her HIPS, not the root"): belly-down = her own air pose
// pitched about her real HIPS bone (the air flip's pivot: the hips found in the model's own frame, smoothed), steady, a small flutter, a lean into the steer
const _cdPv = new THREE.Vector3(), _cdR = new THREE.Vector3();
function conDivePose() { const S = CONSD; if (!model || !(S.th > .002)) return; const rc = typeof RECS !== 'undefined' ? RECS[charId] : null;
  if (rc && !rc.hipsB) rc.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rc.hipsB = o; });
  model.rotation.set(0, 0, 0); model.position.set(0, 0, 0); model.updateMatrixWorld(true);
  if (rc && rc.hipsB) { rc.hipsB.getWorldPosition(_cdPv); model.worldToLocal(_cdPv); _cdPv.multiply(model.scale); } else _cdPv.set(0, .95, 0);
  const pv = S.pv || (S.pv = _cdPv.clone()); pv.lerp(_cdPv, .2); const t = CON.on ? CON.t : S.T, fl = S.ph === 'dive' ? 1 : 0;
  model.rotation.set(S.th + fl * Math.sin(t * 5.3) * .025, 0, -(S.fx || 0) * .22 * fl + fl * Math.sin(t * 3.7) * .03, 'XZY'); model.updateMatrix();
  _cdR.copy(pv).applyEuler(model.rotation); model.position.copy(pv).sub(_cdR); model.updateMatrixWorld(true); }
// at render: the camera behind + above, looking down at the city (blended in / out); the wind streaks rising past it
const _cdC = new THREE.Vector3(), _cdL = new THREE.Vector3(), _cdF = new THREE.Vector3(), _cdQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0));
function conDiveCam() { const S = CONSD, P = player, want = S.ph === 'top' || S.ph === 'dive' ? 1 : 0; S.cw += (want - S.cw) * .08; const RG = S.ring2; if (RG && RG.visible) { RG.userData.t += 1 / 60; const u = RG.userData.t / 1.4; RG.scale.setScalar(Math.max(.001, 1 - u * u)); if (u >= 1) RG.visible = false; }
  if (S.cw < .002) { conDivePose(); return; }
  const F = camF; _cdC.set(P.pos.x - F.x * 7, P.pos.y + 5.5, P.pos.z - F.z * 7); _cdL.set(P.pos.x + F.x * 9, P.pos.y - 14, P.pos.z + F.z * 9);
  camera.getWorldDirection(_cdF); const gl = _cdF.multiplyScalar(12).add(camera.position); camera.position.lerp(_cdC, S.cw); gl.lerp(_cdL, S.cw); camera.lookAt(gl); camera.updateMatrixWorld();
  conDivePose(); }   /* (1780, Colin: "low-res square / plane card effects") no streak cards in the fall: the wind is sound only */
// ---- the tick (10): the build at the first play frame + her spawn, the ring, the cubes, the beam, the tank
function conTick(dt) { if (!CON || selecting || !model) return; if (!CON.on) { if (CONSD.ph) try { conDiveTick(Math.min(dt, .1)); } catch (e) { CONSD.ph = null; console.warn('sky dive', e); } if (CONAR.ph) try { conArTick(Math.min(dt, .1)); } catch (e) { CONAR.ph = null; console.warn('arrival', e); } return; }   /* (conSkyDive) the dive outside the hub */ try { conTsTick(Math.min(dt, .1)); } catch (e) { if (!CONTS.terr) { CONTS.terr = 1; console.warn('hub title set tick', e); } } if (CONSD.ph) conDiveTick(Math.min(dt, .1)); if (CONAR.ph) conArTick(Math.min(dt, .1)); if (CON.st === 'gone') return;
  if (CON.st === 'dissolve' || CON.st === 'build') { CON.t += dt; CONU.uT.value = CON.t; conWarpTick(Math.min(dt, .1)); conDeresTick(Math.min(dt, .1)); conGoTick(Math.min(dt, .1)); if (CON.st === 'build') return; }
  if (!CON.built) { conBuild(); const P = player; P.pos.set(CON.c.x, 0, CONLAY.on ? CON.sc.z - 10 : CON.c.z + 27 * CON.s); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; }   /* (CIRCLE) in front of the set, facing the gate */   /* (strip-back) the pads drawn together (phi +-.3): all three in her first view */
  CON.t += dt; CONU.uT.value = CON.t; const d = Math.min(dt, .1);
  if (CON.spin) { CON.ringA += CON.ringSpin * d; CON.ring.rotation.y = CON.ringA; if (CON.ringMir) CON.ringMir.rotation.y = CON.ringA; }
  if (CON.st === 'hall') { if (CON.pres) conPresenceTick(d); conLooseTick(d); conPartTick(d); } if (CONPZ.pts) CONPZ.pts.visible = CON.st === 'hall' && CONPZ.on;
  if (CON.sigM) { CON.sigP = Math.max(0, (CON.sigP || 0) - d * 1.6); CON.sigM.material.uniforms.uP.value = CON.sigP * CON.sigP; }
  conCubesTick(d); conHerMirror(d); try { conDestTick(d); conCoreTick(d); conRevealTick(d); conStationTick(d); } catch (e) { if (!CONDSC.err) { CONDSC.err = String(e && e.message || e); console.warn('dest screen', e); } } try { conTilesTick(d); conStageRiseTick(d); conStandTick(d); conChainsHub(d); } catch (e) { if (!CONCH.err) { CONCH.err = String(e && e.message || e); console.warn('hub fx', e); } } if (CON.st === 'hall') { conPadTick(d); conHoloBootTick(d); CON.beamM.visible = CON.beam && !CON.arm && CONHUB.holos; } conWarmTick(); if (CON.beamMir) CON.beamMir.visible = CON.beam && CONHUB.holos;
  const P = player; if (CON.st === 'hall' && P.grounded && typeof JET !== 'undefined' && JET.fuel < JET.max) JET.fuel = JET.max;   /* the tank refills on the ground here */ }
/* (Colin, after a reset: title -> jack in put her UP ON THE RAFTERS) a hub ALREADY BUILT, entered again from the title (a restart / quit to the title + jack in):
   08 selGoNow's portalArrive put her at the city's start-portal point (under the hall's overhead structure: the collision lifted her onto the rafters), and the
   jack-in had been used once. Every arrival into a built hub (08 selGoNow / pmRestart -> portalArrive, wrapped) now lands her ON THE STAGE: the stage spot, grounded on the deck, the jack-in replayed
   (STAGE entry), the swap screen disarmed. Any saved / carried position is ignored. Logged in the hub log */
function conHubRespawn(why) { const P = player, c = CON.sc; if (!P || !c) return; try { if (CONSW.ph) { CONSW.ph = null; CONSW.k = 0; conSwUi(false); } CONSW.armed = false; CONSW.seen = false; CONSW.offT = 0; } catch (e) {}
  P.vel.set(0, 0, 0); P.yaw = camYaw = Math.PI; if (CONIN.mode === 'STAGE' && CONTS.root) { CONIN.ph = null; CONIN.want = false; conInStart(); }
  else P.pos.set(c.x, CONTS.liftY + .02, c.z);
  P.grounded = true; try { conLog('respawn on the stage (' + why + ') at ' + [P.pos.x - CON.c.x, P.pos.y, P.pos.z - CON.c.z].map(v => v.toFixed(1)).join(',')); } catch (e) {} }
setTimeout(() => { try { if (typeof portalArrive === 'function') { const pa = portalArrive; portalArrive = function () { const r = pa.apply(this, arguments); try { if (CON.on && CON.built) conHubRespawn('portalArrive'); } catch (e) {} return r; }; } } catch (e) {} }, 0);   /* every arrival into a BUILT hub (title -> START, pause -> RESTART) lands on the stage */
function conStat() { const i = renderer.info, T = o => o ? (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1) : 0;
  let her = 0, herN = 0; if (CON.herPairs) for (const [o, d] of CON.herPairs) if (d.visible) { her += T(o); herN++; }
  const mir = { draws: 6 + herN, tris: Math.round(T(CON.tower) + T(CON.archM) + T(CON.ring) + T(CON.beamM) + T(CON.cubes) + her), herDraws: herN, herTris: Math.round(her) };
  const vis = {}; if (CON.g && CON.g.parent) for (const o of CON.g.parent.children) { if (!o.visible) continue; let n = 0; o.traverseVisible(q => { if (q.isMesh || q.isPoints || q.isLine || q.isSprite) n++; }); if (n) { const k = (o.name || o.type) + (o === CON.g ? '*' : ''); vis[k] = (vis[k] || 0) + n; } }
  return { vis, mir, parts: { wall: Math.round(T(CON.hall)), tower: Math.round(T(CON.tower)), arches: Math.round(T(CON.archM)), ring: Math.round(T(CON.ring)) }, draws: CON.draws, tris: Math.round(CON.tris), boxes: CON.boxes.length, frame: { calls: i.render.calls, tris: i.render.triangles }, programs: i.programs ? i.programs.length : -1, refl: CON.refl, R: CON.R }; }
// ---- the perf panel: LOOK
setTimeout(() => { if (!CON.on || typeof perfRow !== 'function') return; const sv = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const btn = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = lbl(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('LOOK', b); };
  btn(() => 'CONSTRUCT FLOOR: ' + CON.refl + (CON.refl === 'MIRROR' ? ' (hub + arches + ring + her flipped under the floor)' : CON.refl === 'PAINTED' ? ' (painted pools + env sheen, 0 passes)' : ''), () => { const L = ['PAINTED', 'MIRROR', 'OFF']; conRefl(L[(L.indexOf(CON.refl) + 1) % 3]); sv('santa.conRefl', CON.refl); });
  btn(() => 'CONSTRUCT HER REFLECTION: ' + (CON.her ? 'ON (in MIRROR: her meshes again, shared skeleton)' : 'OFF'), () => { CON.her = !CON.her; sv('santa.conHer', CON.her ? '1' : '0'); });
  btn(() => 'CONSTRUCT WALL RUN ON THE ROUND WALL: ' + (CON.wrun ? 'ON' : 'OFF'), () => { CON.wrun = !CON.wrun; sv('santa.conWrun', CON.wrun ? '1' : '0'); });
  btn(() => 'CONSTRUCT PANEL LINES: ' + (CONU.uPL.value ? 'ON' : 'OFF'), () => { CONU.uPL.value = CONU.uPL.value ? 0 : 1; sv('santa.conPL', CONU.uPL.value ? '1' : '0'); });
  btn(() => 'CONSTRUCT PARTICLE ZONES: ' + (CONPZ.on ? 'ON (3 zones, ' + CONPZ.N * 3 + ' bits, 1 draw)' : 'OFF'), () => { CONPZ.on = !CONPZ.on; sv('santa.conPZ', CONPZ.on ? '1' : '0'); });
  btn(() => 'CONSTRUCT RING: ' + (CON.ride ? 'RIDE (walkable, carries her)' : 'DECOR'), () => { CON.ride = !CON.ride; sv('santa.conRide', CON.ride ? '1' : '0'); });
  btn(() => 'CONSTRUCT RING SPIN: ' + (CON.spin ? 'ON (1 turn / 90 s)' : 'OFF'), () => { CON.spin = !CON.spin; sv('santa.conSpin', CON.spin ? '1' : '0'); });
  btn(() => 'CONSTRUCT CUBE KNOCK: ' + (CONL.knock ? 'SPRING (tips + springs back, a hollow plunk)' : 'OLD (pushed + free spin)'), () => { CONL.knock = !CONL.knock; sv('santa.conKnock', CONL.knock ? 'SPRING' : 'OLD'); });
  btn(() => 'MURAL LIGHTS: ' + (CONML.on ? 'ON (picture lamps washing each mural, light cones)' : 'OFF'), () => { CONML.on = !CONML.on; CONML.uW.value = CONML.on ? 1 : 0; for (const o of [CONML.lamps, CONML.cones]) if (o) o.visible = CONML.on; sv('santa.muralLights', CONML.on ? 'ON' : 'OFF'); });
  btn(() => 'LEVEL BUILD-IN: ' + (CONBW.on ? 'WAVE (~3.4 s: the grid lays itself, wire -> solid by distance, overshoot, sky last)' : 'OLD (7.5 s build-up)'), () => { CONBW.on = !CONBW.on; sv('santa.buildIn', CONBW.on ? 'WAVE' : 'OLD'); });
  btn(() => 'HUB PALETTE: ' + ({ REF: 'REF (his ref: aubergine + grey armour, pink leads)', CITY: 'CITY (plum + cyan / amber)', OLD: 'OLD (1780 role colours)' })[CONPC.mode] + ' -- reload', () => { CONPC.mode = { REF: 'CITY', CITY: 'OLD', OLD: 'REF' }[CONPC.mode]; sv('santa.hubPal', CONPC.mode); });
  btn(() => 'HUB LIGHT: ' + (CONLW.on ? 'WARM (warm key, cool rim, light pools, role colours)' : 'OLD (1778)') + ' -- colours on reload', () => { CONLW.on = !CONLW.on; CONU.uWarm.value = CONLW.on ? 1 : 0; sv('santa.hubLight', CONLW.on ? 'WARM' : 'OLD'); });
  btn(() => 'GATE FLOOD (arming: rim slots chase, flare at lock, 1 Hz pulse): ' + (CONGFL.on ? 'ON' : 'OFF'), () => { CONGFL.on = !CONGFL.on; sv('santa.gateFlood', CONGFL.on ? 'ON' : 'OFF'); });
  btn(() => 'HUB SKIN: ' + (CONU.uHt.value > 1.5 ? 'CITY (Hazard City painted blocks + plating, neon as accents)' : 'PLAIN (flat)'), () => { CONU.uHt.value = CONU.uHt.value > 1.5 ? 0 : 2; CONU.uGK.value = CONSKIN.gk(); sv('santa.hubSkin', CONU.uHt.value > 1.5 ? 'CITY' : 'PLAIN'); });
  btn(() => 'HUB LOOK: ' + (CONPAL.dark ? 'DARK (the title stage set)' : 'WHITE (heaven)') + ' -- reload', () => { CONPAL.dark = !CONPAL.dark; sv('santa.hubLook', CONPAL.dark ? 'DARK' : 'WHITE'); });
  btn(() => 'CONSTRUCT PALETTE: ' + (CONPAL.on ? 'HEAVEN (white / gold, textured)' : 'OLD (purple) -- reload'), () => { CONPAL.on = !CONPAL.on; CONU.uHvK.value = CONPAL.on ? 1 : 0; if (CON.pres) CON.pres.material.uniforms.uHvn.value = CONPAL.on ? 1 : 0; sv('santa.conPal', CONPAL.on ? 'HEAVEN' : 'OLD'); });
  btn(() => 'CONSTRUCT CUBES: ' + CON.cubesN, () => { CON.cubesN = CON.cubesN >= 140 ? 0 : CON.cubesN >= 70 ? 140 : 70; if (CON.cubes) CON.cubes.count = CON.cubesN; sv('santa.conCubes', CON.cubesN); });
  btn(() => 'CONSTRUCT BEAM: ' + (CON.beam ? 'ON' : 'OFF'), () => { CON.beam = !CON.beam; sv('santa.conBeam', CON.beam ? '1' : '0'); });
  btn(() => 'CONSTRUCT FOG: ' + (CON.fog ? 'ON (white, from ' + Math.round(55 * CON.s) + ' m)' : 'OFF'), () => { CON.fog = !CON.fog; sv('santa.conFog', CON.fog ? '1' : '0'); });
  btn(() => 'CONSTRUCT AO: ' + (CON.ao ? 'ON (baked crease + floor-contact shade)' : 'OFF'), () => { CON.ao = !CON.ao; CONU.uAO.value = CON.ao ? 1 : 0; sv('santa.conAO', CON.ao ? '1' : '0'); });
  btn(() => 'CONSTRUCT EXPOSURE: x' + CON.exp.toFixed(2), () => { const L = [.85, 1, 1.15, 1.3]; CON.exp = L[(L.indexOf(CON.exp) + 1) % L.length] || 1; sv('santa.conExp', CON.exp); });
  btn(() => 'CONSTRUCT NEON: x' + (CONU.uGK.value / 4.6).toFixed(2), () => { const L = [.6, 1, 1.4]; const k = CONU.uGK.value / 4.6; CONU.uGK.value = 4.6 * (L[(L.findIndex(v => Math.abs(v - k) < .01) + 1) % 3]); });
  btn(() => 'CONSTRUCT CENTRE: ' + (CON.sig ? 'SIGIL (the loader\'s mark, flat, 3-D layers, 1 draw)' : 'PAD (the 1685 flat pad)') + ' (reloads)', () => { sv('santa.conSig', CON.sig ? 'PAD' : 'SIGIL'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'HUB LAYOUT: ' + (CONLAY.on ? 'CIRCLE (one 60 m circle + four side rooms on its rim: PORTAL north, GARAGE / title set south, EAST + WEST open; pads round the edge at 24 m)' : 'CLASSIC (1870: one 72 m hall, the set at the centre, the pads in front of it)') + ' -- reloads', () => { sv('santa.hubLayout', CONLAY.on ? 'CLASSIC' : 'CIRCLE'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'SET CAMERA: ' + (CONCC.on ? 'ON (near the set the follow camera pulls in / lifts off its solid walls)' : 'OFF (default: the game camera as is)'), () => { CONCC.on = !CONCC.on; sv('santa.setCam', CONCC.on ? 'ON' : 'OFF'); });
  btn(() => 'HOSE FEEL: ' + (CONCH.on ? 'PUSH (the set\'s hanging hoses swing as she runs through them)' : 'STILL'), () => { CONCH.on = !CONCH.on; sv('santa.hoseFeel', CONCH.on ? 'PUSH' : 'STILL'); });
  btn(() => 'FLOOR GLOW: ' + (CONTL.on ? 'ON (the tile under each step lights, fading behind her)' : 'OFF (default, Colin on 1882)'), () => { CONTL.on = !CONTL.on; sv('santa.floorGlow', CONTL.on ? 'ON' : 'OFF'); });
  btn(() => 'PORTAL IDLE: ' + (CONHOLE.idle ? 'STARFIELD (nothing armed: the gate shows the mirror view\'s calm starfield; arming dips + swaps)' : 'CLOSED'), () => { CONHOLE.idle = !CONHOLE.idle; sv('santa.portalIdle', CONHOLE.idle ? 'ON' : 'OFF'); });
  btn(() => 'PAD REVEAL CAM: ' + (CONRV.on ? 'ON (a pad press: a chime + the camera eases out to show the hologram, the portal + the screen, then back)' : 'OFF'), () => { CONRV.on = !CONRV.on; sv('santa.padReveal', CONRV.on ? 'ON' : 'OFF'); });
  btn(() => 'HUB CORE: ' + (CONCORE.on ? 'ON (a raised plinth + a big iris at the centre: the hologram shoots up out of it in a light column, a dark volume behind it)' : 'OFF') + ' -- reloads', () => { sv('santa.hubCore', CONCORE.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'PAD RING: ' + (CONLAY.inner ? 'INNER (round the courtyard, at the diagonals, 16 m out)' : 'OUTER (1875: out by the wall, 24 m)') + ' -- reloads', () => { sv('santa.padRing', CONLAY.inner ? 'OUTER' : 'INNER'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'DEST SCREEN: ' + (CONDSC.on ? 'ON (the showcase over the hologram: curved screens play the place, its name glitches in, the rig unfolds)' : 'OFF') + ' -- reloads', () => { sv('santa.destScreen', CONDSC.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'SET SIDES: ' + (CONSS.on ? 'ON (the chamber\'s black side walls dressed both faces: racks, a balcony + lit windows, screens, signs, pipes)' : 'OFF') + ' -- reloads', () => { sv('santa.setSides', CONSS.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'HUB DISTRICTS: ' + (CONDS.on ? 'ON (the two black walls by the stage: mezzanine, glass rooms, stairs, banners, a ramen stall + a weapon vendor; their murals up as billboards)' : 'OFF') + ' -- reloads', () => { sv('santa.hubDistricts', CONDS.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'HUB SCREENS: ' + ({ SPREAD: 'SPREAD (a small cluster behind the stage + the four hub clusters: 28 screens)', DEN: 'DEN (default: the big screen wall behind the stage + the four hub clusters: 98 screens)', OFF: 'OFF' })[CONBD.mode] + ' -- reloads', () => { const L = ['SPREAD', 'DEN', 'OFF']; sv('santa.hubScreens', L[(L.indexOf(CONBD.mode) + 1) % 3]); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'STAGE RISE: ' + (CONRISE.on ? 'ON (near the stage its platforms light up + rise in a ripple, lower as she leaves)' : 'OFF') + ' -- reloads', () => { sv('santa.stageRise2', CONRISE.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'PLATFORM SWAP (the stage deck = a live select screen): ' + (CONSW.on ? 'ON' : 'OFF'), () => { CONSW.on = !CONSW.on; sv('santa.platSwap', CONSW.on ? 'ON' : 'OFF'); if (!CONSW.on) try { conSwExit('switch'); } catch (e) {} });
  btn(() => 'STAGE Z-FIX (the floor plates round the stage + the deck core lifted apart): ' + (CONZF.on ? 'ON' : 'OFF') + ' (reloads; ' + CONZF.moved + ' pieces moved)', () => { CONZF.on = !CONZF.on; sv('santa.stageZfix', CONZF.on ? 'ON' : 'OFF'); });
  btn(() => 'SWAP FX: ' + (CONSW.fx === 'LIFT' ? 'LIFT (the old hero sinks through the deck, the new one rises)' : 'TITLE (the title select\'s hero reveal)'), () => { CONSW.fx = CONSW.fx === 'LIFT' ? 'TITLE' : 'LIFT'; sv('santa.swapFx', CONSW.fx); });
  btn(() => 'SWAP DANCE FEET (the title\'s foot lock): ' + (CONSW.feet ? 'ON' : 'OFF'), () => { CONSW.feet = !CONSW.feet; });
  btn(() => 'SWAP DANCE (the title dances on the platform): ' + (CONSW.dance ? 'ON' : 'OFF'), () => { CONSW.dance = !CONSW.dance; });
  btn(() => 'SWAP SHARED POSE (the select screen\'s own pose / scale / transition, 08 heroTitle*): ' + (CONSW.shared ? 'ON' : 'OFF'), () => { CONSW.shared = !CONSW.shared; });
  btn(() => 'CARD HI-RES (the curved name card in the hero hi-res pass, then the CRT): ' + (CONSWC.hi ? 'ON' : 'OFF'), () => { CONSWC.hi = !CONSWC.hi; sv('santa.cardHi', CONSWC.hi ? 'ON' : 'OFF'); });
  btn(() => 'SWAP UNARMED DANCE (holstered on the platform: normal dance hands): ' + (CONSW.unarm ? 'ON' : 'OFF'), () => { CONSW.unarm = !CONSW.unarm; });
  btn(() => 'SWAP CARD: ' + (CONSWC.mode === 'CURVED' ? 'CURVED (the name card bent onto the stage rim)' : 'FLAT (the DOM card)'), () => { CONSWC.mode = CONSWC.mode === 'CURVED' ? 'FLAT' : 'CURVED'; sv('santa.swapCard', CONSWC.mode); });
  btn(() => 'DROP POINT (Hazard City via the hub): ' + (CONDROP.mode === 'RANDOM' ? 'RANDOM' : CONDROP.mode === 'DIRECT' ? 'SAME AS DIRECT (the plaza)' : CONDROP.mode + ' ' + CONDROP.pts[+CONDROP.mode - 1][0]), () => { const L = ['RANDOM', 'DIRECT', ...CONDROP.pts.map((p, i) => String(i + 1))]; CONDROP.mode = L[(L.indexOf(CONDROP.mode) + 1) % L.length]; sv('santa.dropPoint', CONDROP.mode); });
  btn(() => 'PORTAL: ' + (CONPORT.floor ? 'FLOOR (the centre iris: drop in + fall through; the gate ring = the 3-D preview)' : 'GATE (walk through the ring)') + ' -- reloads', () => { sv('santa.portalMode', CONPORT.floor ? 'GATE' : 'FLOOR'); location.reload(); });
  btn(() => 'WARP DE-RES: ' + (CONDR.on ? 'ON (1.2 s: the hub breaks apart with the front, voxel debris into the floor)' : 'OLD (1.7 s dissolve)'), () => { CONDR.on = !CONDR.on; CONGO.dis = CONDR.on ? 1.2 : 1.7; sv('santa.warpDeres', CONDR.on ? 'ON' : 'OLD'); });
  btn(() => 'PAD STATIONS: ' + (CONSTN.on ? 'ON (a stand + inward TV behind each pad, a small iris + hologram on approach)' : 'OFF') + ' -- reloads', () => { sv('santa.padStations', CONSTN.on ? 'OFF' : 'ON'); location.reload(); });
  btn(() => 'HOLO LOUD: ' + (CONHL.U.value > .5 ? 'ON (centre hologram: dark body, cyan-white edges, outline, scan beam)' : 'OFF'), () => { CONHL.U.value = CONHL.U.value > .5 ? 0 : 1; CONHL.on = CONHL.U.value > .5; sv('santa.holoLoud', CONHL.on ? 'ON' : 'OFF'); });
  btn(() => 'DECK GRID: ' + (CONDG.on ? 'ON (a hex laser grid across the deck\'s centre hole)' : 'OFF') + ' -- reloads', () => { sv('santa.deckGrid', CONDG.on ? 'OFF' : 'ON'); location.reload(); });
  btn(() => 'STAGE ARMS: ' + (CONARM.on ? 'ON (the title\'s 4 robotic arms on the hub stage)' : 'OFF') + ' -- reloads', () => { sv('santa.stageArms', CONARM.on ? 'OFF' : 'ON'); location.reload(); });
  btn(() => 'SET SCALE: ' + (CONBIG.on ? 'BIG (the title set 1.3x, its ceiling ~1.5x higher)' : 'OLD') + ' -- reloads', () => { sv('santa.setScale', CONBIG.on ? 'OLD' : 'BIG'); location.reload(); });
  btn(() => 'STAGE RISE TIGHT: ' + (CONRISE.tight ? 'ON (on the deck: .3 s boot -> lift; off it +.5 m: down at once)' : 'OFF (the old 5.4 / 7.2 m)'), () => { CONRISE.tight = !CONRISE.tight; sv('santa.riseTight', CONRISE.tight ? 'ON' : 'OFF'); });
  btn(() => 'GARAGE FOLD: ' + (CONGFD.on ? 'ON (a pad folds the title set away)' : 'OFF (the set stays)'), () => { CONGFD.on = !CONGFD.on; sv('santa.garageFold', CONGFD.on ? 'ON' : 'OFF'); });
  btn(() => 'MEGA SCREEN: ' + (CONDSC.mega ? 'ON (the dest screen 1.85x, above the portal)' : 'OFF (the 11 m screen)') + ' -- reloads', () => { sv('santa.megaScreen', CONDSC.mega ? 'OFF' : 'ON'); location.reload(); });
  btn(() => 'STAGE SIZE: ' + (CONTS.platK > 1 ? 'BIG (the hub stage 1.4x the title\'s platform area)' : 'TITLE (the title\'s platform)') + ' -- reloads', () => { sv('santa.stageSize', CONTS.platK > 1 ? 'TITLE' : 'BIG'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'SET FOLD: ' + (CONTS.fold === 'INTRICATE' ? 'INTRICATE (2.8 s: posters roll, cables reel, walkways fold, the chamber retracts, poles telescope, crates drop, the iris hatch seals -- each its own sound)' : 'SIMPLE (1849: the whole set slides down in 1.2 s)') + ' -- reloads', () => { sv('santa.setFold', CONTS.fold === 'INTRICATE' ? 'SIMPLE' : 'INTRICATE'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'PAD LOCK: ' + (CON.padLock ? 'ON (a destination pad locks the set down + its hologram; the CHARACTER pad brings the set back up)' : 'OFF (1849: the set rises as soon as she steps off)') + ' -- reloads', () => { sv('santa.padLock', CON.padLock ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'HUB ENTRY: ' + (CONIN.mode === 'STAGE' ? 'STAGE (from the title: the camera at the title pose, she on the set, then it swings behind her)' : 'OLD (her spawn by the pads)'), () => { CONIN.mode = CONIN.mode === 'STAGE' ? 'OLD' : 'STAGE'; sv('santa.hubEntry2', CONIN.mode); });
  btn(() => 'HUB TITLE SET: ' + (CONTS.on ? 'ON (the title chamber at the hub centre on a lift, dressed back + sides; the hologram on a stand by the pads)' : 'OFF') + ' -- reloads', () => { sv('santa.hubTitleSet', CONTS.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'CONSTRUCT HOLO DETAIL: ' + (CONHD.on ? 'ON (each hologram a miniature of its place: the city street grid + crane, the long ball bowl + hazard-cube goals, the cube planet + platforms; scan-lines, glitch, dither)' : 'OFF (the 1788 holograms)') + ' -- reloads', () => { sv('santa.holoDetail', CONHD.on ? 'OFF' : 'ON'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'CONSTRUCT GATE LOOK: ' + ({ VOXEL: 'VOXEL (the hole into a voxel SIMULATION of the place: lit voxel cells, scan band, endless voxel floor, blocks assembling, floating cubes for parallax, bends side-on)', HOLE: 'HOLE (the hole into a plain 3-D preview)', OLD: 'OLD (flat membrane)' })[CONHOLE.look] + ' -- reloads', () => { const L = ['VOXEL', 'HOLE', 'OLD']; sv('santa.gateLook2', L[(L.indexOf(CONHOLE.look) + 1) % 3]); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'CONSTRUCT PAD FEEL: ' + ({ KORAJIN: 'KORAJIN (its plate value for value: 5.5 cm eased sink, a 7 Hz spring JOLT on the slab, low clang + thud, haptic, dust, the inlay lights; no camera shake)', HEAVY: 'HEAVY (11 cm spring sink, clunk synced to the stop, camera kick, seam dust, rim lights step on)', OLD: 'OLD (quick sink, no latch)' })[CON.padFeel] + ' -- reloads', () => { const L = ['KORAJIN', 'HEAVY', 'OLD']; sv('santa.conPadFeel2', L[(L.indexOf(CON.padFeel) + 1) % 3]); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'CONSTRUCT SIGIL: ' + (CON.sig3 ? '3-D (extruded, stacked) ' : 'FLAT (1710) ') + '-- reload', () => { CON.sig3 = !CON.sig3; sv('santa.conSig3', CON.sig3 ? '3D' : 'FLAT'); });
  for (const [k, nm, d] of [['Sigil', 'HUB SIGIL', 'the 3-D loader sigil over the deck'], ['Motes', 'HUB MOTES', 'floating cubes, particle zones + river, blocks mid-hall'], ['Holos', 'HUB EXTRA HOLOS', 'presence + beam + CALL plate + light cones; OFF = one hologram, on the pad'], ['Pools', 'HUB POOLS', 'painted colour pools on the floor']])
    btn(() => nm + ': ' + (CONHUB[k.toLowerCase()] ? 'ON' : 'OFF') + ' (' + d + ') -- reloads', () => { sv('santa.hub' + k, CONHUB[k.toLowerCase()] ? '0' : '1'); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'CONSTRUCT GATE DROP: ' + ({ SHORT: 'SHORT (lifted + suspended through the gate, appears ' + CONAR.hang + ' m up, hangs a beat, drops into the hero crouch)', HIGH: 'HIGH (HAZARD CITY: the 72 m skydive out of a portal over the city)', GROUND: 'GROUND (the old walk-in arrival)' })[CON.drop], () => { const L = ['SHORT', 'HIGH', 'GROUND']; CON.drop = L[(L.indexOf(CON.drop) + 1) % 3]; sv('santa.conDrop2', CON.drop); });
  btn(() => 'CONSTRUCT HOLO BOOT: ' + (CONHB.on ? 'BEAMS (beamed down from the ceiling + up from the deck, built from both ends)' : 'SCAN (the old bottom-up scan)'), () => { CONHB.on = !CONHB.on; sv('santa.holoBoot', CONHB.on ? 'BEAMS' : 'SCAN'); });
  btn(() => 'MURAL RES: ' + (CONPLQ.res === 'APPROACH' ? 'ON APPROACH (low atlas; a mural goes 576 x 1024 when she is near + it is on screen, never back)' : CONPLQ.res === 'HIGH' ? 'HIGH (all 576 x 1024, paced)' : 'LOW (the 2048 atlas only)') + ' -- ' + CONPLQ.up + '/' + CONPLQ.pics.length + ' high, ~' + conMuralMB() + ' MB -- reloads', () => { const L = ['APPROACH', 'HIGH', 'LOW']; sv('santa.muralRes', L[(L.indexOf(CONPLQ.res) + 1) % 3]); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'MURAL APPROACH DISTANCE: ' + CONPLQ.near + ' m', () => { const L = [5, 8, 12, 16, 24]; CONPLQ.near = L[(L.indexOf(CONPLQ.near) + 1) % L.length]; sv('santa.muralNear', CONPLQ.near); });
  btn(() => 'CONSTRUCT HUB PLAQUES: ' + CONPLQ.mode + (CONPLQ.mode === 'MURAL' ? ' (8 m banners round the hall, 2048 atlas, 2 draws)' : CONPLQ.mode === 'SMALL' ? ' (the 1791 size)' : '') + ' -- reloads', () => { const L = ['MURAL', 'SMALL', 'OFF']; sv('santa.hubPlaques2', L[(L.indexOf(CONPLQ.mode) + 1) % 3]); try { navGo(location.href); } catch (e) { location.reload(); } });
  btn(() => 'CONSTRUCT HUB ENTRY: ' + (CON.entry === 'SKYDIVE' ? 'SKYDIVE (DEBUG, this session only: the old 1755 per-pad rise)' : 'GATE (the walk-through)'), () => { CON.entry = CON.entry === 'SKYDIVE' ? 'GATE' : 'SKYDIVE'; /* session only: never saved */ });
  btn(() => 'CONSTRUCT SKYDIVE FOG LIFT: ' + CONSD.fogAlt + (CONSD.fogAlt ? ' (the city seen further from up high; ~+180 draws at the top)' : ' (0: the build front reveals the city below; no draw spike)'), () => { const L = [0, .4, .75]; CONSD.fogAlt = L[(L.indexOf(CONSD.fogAlt) + 1) % L.length]; sv('santa.conDiveFog', CONSD.fogAlt); });
  btn(() => 'CONSTRUCT BUILD-UP: ' + (CONBU.staged ? 'STAGED (streets in segments, blocks, buildings in 3 tiers: hologram -> materialise, sounds per event)' : 'OLD (the 1692 rise)'), () => { CONBU.staged = !CONBU.staged; sv('santa.conBU', CONBU.staged ? 'STAGED' : 'OLD'); });
  btn(() => 'CONSTRUCT BUILD-UP SPEED: ' + CONBU.v + ' (x' + (CONBU.v / 16).toFixed(2) + ')', () => { const L = [16, 11, 22]; CONBU.v = L[(L.indexOf(CONBU.v) + 1) % L.length]; sv('santa.conBUv', CONBU.v); });
  btn(() => 'CONSTRUCT SIGIL MOTION: x' + CON.sigMo, () => { const L = [1, 1.6, .5, 0]; CON.sigMo = L[(L.indexOf(CON.sigMo) + 1) % L.length]; if (CON.sigM) CON.sigM.material.uniforms.uMo.value = CON.sigMo; sv('santa.conSigMo', CON.sigMo); });
  btn(() => 'CONSTRUCT HALL SIZE: ' + Math.round(CON.R * 2) + ' m (reloads)', () => { sv('santa.conBig', CON.R > 40 ? '0' : '1'); try { navGo(location.href); } catch (e) { location.reload(); } }); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.construct = { CON, swap: { S: CONSW, enter: conSwEnter, exit: conSwExit, step: conSwStep, skin: conSwSkin, near: () => CONSW.near, want: conSwWant, rim: (y0 = .1, y1 = -.8, st = .05) => { const c = CON.sc, rc = new THREE.Raycaster(), out = []; const L = []; CONTS.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.visible) L.push(o); }); for (let y = y0; y >= y1; y -= st) { rc.set(new THREE.Vector3(c.x, CONTS.liftY + y, c.z - 9), new THREE.Vector3(0, 0, 1)); rc.far = 9; const h = rc.intersectObjects(L, false)[0]; out.push([+y.toFixed(2), h ? +(9 - h.distance).toFixed(3) : null, h ? h.object.name || h.object.parent.name || '?' : '']); } return out; }, card: CONSWC, zfix: CONZF, measure: conSwMeasure, arrive: () => { portalArrive(); return [player.pos.x - CON.sc.x, player.pos.y, player.pos.z - CON.sc.z].map(v => +v.toFixed(2)); }, diag: () => { const rc = RECS[charId]; if (!rc) return null; const out = { hero: charId, acts: [], posTracks: [] };
    try { const keep = rc.restLocal ? rc.restLocal.map(([b]) => [b, b.quaternion.clone(), b.position.clone()]) : []; if (rc.restLocal) for (const [b, q, p] of rc.restLocal) { b.quaternion.copy(q); b.position.copy(p); } out.rest = conSwMeasure(); for (const [b, q, p] of keep) { b.quaternion.copy(q); b.position.copy(p); } } catch (e) { out.restErr = String(e); }
    try { for (const a of rc.mixer._actions) { const w = a.getEffectiveWeight(); if (w > .01) out.acts.push([a.getClip().name, +w.toFixed(2)]); for (const t of a.getClip().tracks) if (/\.position$/.test(t.name) && /Arm|Shoulder|Spine|Neck/.test(t.name) && w > .01) out.posTracks.push(a.getClip().name + ':' + t.name); } } catch (e) { out.actErr = String(e); }
    try { const sc = []; for (const a of rc.mixer._actions) { if (a.getEffectiveWeight() < .01) continue; for (const t of a.getClip().tracks) if (/\.(scale|position)$/.test(t.name)) sc.push(a.getClip().name + ':' + t.name + '=' + Array.from(t.values.slice(0, 3)).map(v => +v.toFixed(3)).join(',')); } out.scaleTracks = sc.slice(0, 14); } catch (e) {}
    try { const ws = []; model.traverse(o => { if (o.isBone && /(Hips|Spine|LeftArm|LeftShoulder)$/.test(o.name)) ws.push(o.name + ' s' + o.getWorldScale(new THREE.Vector3()).x.toFixed(3) + ' p' + o.position.toArray().map(v => v.toFixed(2)).join(',')); }); out.bones = ws.slice(0, 6); } catch (e) {}
    try { let lo = 1e9; model.traverse(o => { if (o.isBone && /(Foot|ToeBase)$/.test(o.name)) lo = Math.min(lo, o.getWorldPosition(new THREE.Vector3()).y); }); out.footVsDeck = +(lo - (CONTS.liftY + (CONRISE.dy || 0))).toFixed(3); } catch (e) {}
    try { const p = model.parent, ws = p.getWorldScale(new THREE.Vector3()); out.parent = { name: p.name || p.type, scale: p.scale.toArray().map(v => +v.toFixed(3)), world: ws.toArray().map(v => +v.toFixed(3)), modelScale: +model.scale.x.toFixed(3) }; } catch (e) {}
    out.posTracks = out.posTracks.slice(0, 12); return out; }, log: () => CONSW.log2, ftuArm: (eat) => { try { AC.suspend(); FTU.done = false; FTU.n = 0; FTU.eating = !!eat; if (MUSIC.el) MUSIC.el.pause(); MUSIC.started = false; } catch (e) { return String(e); } return 1; }, ftu: () => ({ ftu: typeof FTU !== "undefined" ? { eaten: FTU.eaten, done: FTU.done, n: FTU.n, on: FTU.on } : null, ac: typeof AC !== "undefined" && AC ? AC.state : null, started: typeof MUSIC !== "undefined" ? !!MUSIC.started : null, musT: CONSW.musT || null }), mem: () => { const M = renderer.info.memory; return { pr: renderer.getPixelRatio(), dpr: devicePixelRatio, hiK: typeof KL !== "undefined" ? KL.hiK : null, cardHi: !!(CONSWC.m && typeof HIRES !== "undefined" && HIRES.roots.has(CONSWC.m)), cardPx: CONSWC.px, tex: M.textures, geo: M.geometries, progs: renderer.info.programs ? renderer.info.programs.length : null, recs: Object.keys(RECS).length, draws: renderer.info.render.calls, tris: renderer.info.render.triangles, hero: charId }; }, rise: () => ({ dy: CONRISE.dy, out: CONRISE.out, u: CONRISE.U && CONRISE.U.uRise ? Array.from(CONRISE.U.uRise.value).map(v => +v.toFixed(3)) : null }), dbg: () => ({ inPh: CONIN.ph, sd: CONSD.ph, ar: CONAR.ph, g: player.grounded, dy: CONRISE.dy, lift: CONTS.liftY, ld: typeof LOAD !== "undefined" && LOAD.near, cam: CONSW.cam }) }, drop: { D: CONDROP, forPlayer: conDropFor, ground: conDropGround, pick: conDropPick }, worldId: () => { let seed = null, th = null; try { seed = CH.seed; } catch (e) {} const ks = []; try { for (const [k, ch] of chunks) { if (ks.length < 400 && !ch.skip) ks.push(k + ':' + ch.keys.length); } } catch (e) {} return { her: [player.pos.x, player.pos.y, player.pos.z].map(v => +v.toFixed(1)), seed, spawn: SLICE.spawn, nch: ks.length, sig: ks.filter(k => /^(0|-1|1|-2|2),(0|-1|1|-2|2|-3|3):/.test(k)).sort().join(' ') }; }, topHidBy: () => { const o = {}; for (const q of scene.children) { if (q === CON.g || q.visible || !q.isMesh || CON.hidVis.has(q)) continue; const k = (q.userData._by || '?') + (q.userData.street ? '[street]' : ''); o[k] = (o[k] || 0) + 1; } return o; }, topHidL: () => { const o = []; for (const q of scene.children) { if (q === CON.g || q.visible || !q.isMesh) continue; const m = Array.isArray(q.material) ? q.material[0] : q.material; if (!m || q.geometry.type !== 'BufferGeometry' || !/Standard|Basic/.test(m.type) || CON.hidVis.has(q)) continue; if (o.length < 8) o.push({ n: q.name, ud: Object.keys(q.userData).join(','), p: q.position.toArray().map(v => +v.toFixed(0)), m: m.type, c: m.color ? m.color.getHexString() : '', v: q.geometry.attributes.position.count }); } return o; }, topHid: () => { const o = {}; for (const q of scene.children) { if (q === CON.g || q.visible || !q.isMesh) continue; const m = Array.isArray(q.material) ? q.material[0] : q.material, k = (m ? m.type + '/' + (m.name || '') : '-') + '|' + (q.geometry ? q.geometry.type : '') + '|' + (CON.hidVis.has(q) ? 'hv' : '') + (CON.skySet.has(q) ? 'sky' : '') + (CON.cityOn.has(q) ? 'city' : '') + '|ro' + q.renderOrder; o[k] = (o[k] || 0) + 1; } return o; }, topVis: () => { const o = {}; for (const q of scene.children) { if (q === CON.g) continue; const k = (q.name || q.type) + (q.isMesh ? ':M' : ''); o[k] = o[k] || [0, 0]; o[k][q.visible ? 0 : 1]++; } return o; }, sceneStat: () => { let mv = 0, mh = 0, ic = 0, pm = 0, ct = 0, far = 0; const top = []; for (const o of scene.children) if (!o.visible && o !== CON.g) top.push(o.name || o.type);
    scene.traverse(q => { if (!q.isMesh) return; let v = true; for (let a = q; a; a = a.parent) if (!a.visible) { v = false; break; } if (v) mv++; else mh++; if (q.isInstancedMesh && v) ic += q.count; });
    try { for (const [, c] of cells) { ct++; if (c.pm) { pm++; if (c.pm.elements[13] < -20) far++; } } } catch (e) {}
    return { mv, mh, ic, cells: ct, cellsPosed: pm, cellsSunk: far, hiddenTop: top.slice(0, 40) }; }, cityHidden: () => { const out = [], roots = []; try { roots.push(SL.group); } catch (e) {} try { roots.push(staticGroup); } catch (e) {} for (const o of scene.children) if (/^street_|^crane$|^slm /.test(o.name || '')) roots.push(o);
    for (const R of roots) { if (!R) continue; R.traverse(q => { if (!q.isMesh && !q.isGroup && !q.isObject3D) return; if (!q.visible) { let pth = q.name || q.type; for (let a = q.parent; a && a !== scene && pth.length < 90; a = a.parent) pth = (a.name || a.type) + '/' + pth; out.push(pth + (q.isMesh ? ':M' : '')); } }); }
    return out; }, arrCheck: id => { conArriveCheck(id); return CON.arrCheck; }, herW: () => [player.pos.x - CON.c.x, player.pos.y, player.pos.z - CON.c.z], goDbg: id => { const D = CON_DEST.find(d => d.id === id); if (!D || !CON.gateC) return 'no'; CON.arm = id; try { conWarpStart(CON.gateC); } catch (e) {} conGo(D, CON.gateC); return CON.st; }, stat: conStat, mural: nr => (nr && (CONPLQ.near = nr), { res: CONPLQ.res, near: CONPLQ.near, up: CONPLQ.up, n: CONPLQ.pics.length, q: CONPLQ.q.length, st: CONPLQ.st.join(''), mb: conMuralMB(), atlas: !!CONPLQ.atlas }), intro: (go) => { if (go) { CONIN.ph = null; conInStart(); } return { ph: CONIN.ph, t: +CONIN.t.toFixed(2), want: CONIN.want, mode: CONIN.mode }; }, CONML, muralCam: (k = 0, d = 7.5) => { /* (debug) the photo cam on mural k, from d m out */ const P = CONPLQ.mesh; if (!P) return null; const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); P.getMatrixAt(k, M); M.premultiply(P.matrixWorld); M.decompose(p, q, sc); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q), c = CON.c; CON.camOv = [p.x - c.x + f.x * d, 1.9, p.z - c.z + f.z * d, p.x - c.x, p.y - 1, p.z - c.z, 60]; return p.toArray(); }, demat: u => { conDemat(u || './index.html?sb=construct&go=1&hub=1&dm=1'); return CONDM.t; }, CONDM, skydive: o => conSkyDive(o), anc: () => { if (typeof CHAMBER === 'undefined' || !CHAMBER.anchors) return null; camera.updateMatrixWorld(); const out = {}, v = new THREE.Vector3(); for (const [k, o] of [['floor', CHAMBER.anchors.floor], ...CHAMBER.anchors.ring.map((o, i) => ['ring' + i, o])]) { o.getWorldPosition(v); const w = v.toArray().map(x => +x.toFixed(2)); v.project(camera); out[k] = { w, px: [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)] }; } let p = CHAMBER.anchors.root, ch = []; while (p) { ch.push([p.type, p.scale.x.toFixed(3)]); p = p.parent; } out.chain = ch; out.cam = camera.position.toArray().map(x => +x.toFixed(2)); return out; }, go: id => { const D = CON_DEST.find(d => d.id === id); if (!D) return 'no dest'; conArm(id); conGo(D, player.pos.clone()); return CON.st; } /* (debug) the gate arrival into a destination */, tcam: () => { const s = selRoot.getWorldPosition(new THREE.Vector3()), q = camera.quaternion, v = camera.view; return { sel: s.toArray(), selRy: selRoot.rotation.y, cam: camera.position.toArray(), q: [q.x, q.y, q.z, q.w], fov: camera.fov, asp: camera.aspect, vo: v && v.enabled ? [v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height] : null, near: camera.near, far: camera.far, tex: STAGEBG.tex && STAGEBG.tex.image ? [STAGEBG.tex.image.width, STAGEBG.tex.image.height, STAGEBG.tex.repeat.x, STAGEBG.tex.repeat.y, STAGEBG.tex.offset.x, STAGEBG.tex.offset.y] : null, ped: STAGEBG.ped ? { p: STAGEBG.ped.position.toArray(), s: STAGEBG.ped.scale.x } : null, wide: STAGEBG.wide, chb: typeof CHB !== 'undefined' && CHB.g ? { p: CHB.g.getWorldPosition(new THREE.Vector3()).toArray(), ry: CHB.g.rotation.y, s: CHB.g.scale.x, live: CHB.live, view: CHB.view } : null, p5: camera.projectionMatrix.elements[5], p0: camera.projectionMatrix.elements[0], zoom: camera.zoom, sel: selecting }; }, dive: () => ({ ph: CONSD.ph, T: +CONSD.T.toFixed(2), st: CON.st, pos: [player.pos.x, player.pos.y, player.pos.z].map(v => +v.toFixed(1)), vy: +player.vel.y.toFixed(1), minH: CONSD.minH, peak: CONSD.peak, log: CONSD.log, frame: { calls: renderer.info.render.calls, tris: renderer.info.render.triangles } }), progs: (full) => (renderer.info.programs || []).map(q => { const k = q.cacheKey || ''; if (full === 2) return k; if (full) return (q.name || '?') + '|' + k.replace(/\s+/g, ' ').slice(0, 90) + '|' + k.length; return q.name + (k.includes('uniform vec4 uAx') ? ':ghost' : k.includes('attribute vec4 iP') ? ':cellghost' : k.includes('uS[5]') ? ':dome' : k.includes('uniform float uR, uK') ? ':grid' : ''); }), sky: () => ({ time: TIME.mode, st: CON.st, herY: +player.pos.y.toFixed(2), bg: scene.background ? (scene.background.isColor ? '#' + scene.background.getHexString() : scene.background === CON.bg0 ? 'tex(bg0)' : 'tex') : null, bg0: CON.bg0 ? (CON.bg0.isColor ? '#' + CON.bg0.getHexString() : 'tex') : null, fog: '#' + scene.fog.color.getHexString(), near: Math.round(scene.fog.near), far: Math.round(scene.fog.far), env: scene.environment === CON.env ? 'con' : scene.environment ? 'own' : null, exp: +KL.exposure.toFixed(2), dome: !!(CON.dome && CON.dome.visible), hidVis: CON.hidVis.size, skyOff: [...CON.skySet].filter(o => !o.visible).map(o => o.name || o.type), skyN: CON.skySet.size, layers: scene.children.filter(o => o !== CON.g && (o.renderOrder <= -2 || /^(hzn\.|tripo|skylife)/.test(o.name || ''))).map(o => (o.name || o.type) + (o.visible ? '+' : '-')).join(' ') }), kit: () => { const B = new THREE.Box3(), S = new THREE.Vector3(), out = []; const one = (o, pre) => { B.setFromObject(o); B.getSize(S); out.push(pre + (o.name || o.type) + (o.visible ? '+' : '-') + ' y' + (B.isEmpty() ? '?' : B.min.y.toFixed(1)) + ' ' + S.toArray().map(v => v.toFixed(1)).join('x')); }; try { for (const o of SL.group.children) { one(o, ''); if (o.children.length > 1) for (const q of o.children) if (!q.visible) one(q, '  '); } } catch (e) {} return out; }, bu: () => ({ t: +CONBU.t.toFixed(2), staged: CONBU.staged, items: (CONBU.items || []).length, cells: (CONBU.cellL || []).length, done: CONBU.done, st: CON.st }), CONL, cubeHit: (sp = 8) => { /* (debug) her bumping the loose cube nearest the arrival lane at sp m/s, the photo cam on it */ const P = player, c = CON.c;
    let L = null, bd = 1e9; for (const q of CONL.list) { const d = Math.hypot(q.p.x - c.x, q.p.z - (c.z + 20)); if (d < bd && q.p.y < 3.2) { bd = d; L = q; } } if (!L) return null;
    const dx = c.x - L.p.x, dz = c.z + 20 - L.p.z, dl = Math.hypot(dx, dz) || 1, nx = dx / dl, nz = dz / dl; P.pos.set(L.p.x + nx * (L.sz / 2 + .45), 0, L.p.z + nz * (L.sz / 2 + .45));
    CON.camOv = [L.p.x - c.x + nx * 3.2 - nz * 2.4, 1.9, L.p.z - c.z + nz * 3.2 + nx * 2.4, L.p.x - c.x, L.p.y, L.p.z - c.z, 50]; L.bumpT = -9; conLooseBump(L.box, nx, nz, { vel: { x: -nx * sp, z: -nz * sp }, sk: null });
    return { sz: +L.sz.toFixed(2), f: Math.round(L.f), w: L.w.toArray().map(v => +v.toFixed(2)), knock: CONL.knock }; }, cubeAng: () => CONL.list.map(L => +(2 * Math.acos(Math.min(1, Math.abs(L.q.dot(L.q0)))) * 57.3).toFixed(1)).filter(a => a > .5), hole: () => ({ look: CONHOLE.look, on: CONHOLE.on, dest: CONHOLE.dest, ms: +CONHOLE.ms.toFixed(2), n: CONHOLE.n, w: CONHOLE.rt ? CONHOLE.rt.width : 0, h: CONHOLE.rt ? CONHOLE.rt.height : 0 }), arr: () => ({ ph: CONAR.ph, log: CONAR.log }), pick: (nx, ny) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx, ny), camera); const H = rc.intersectObject(CON.g, true).slice(0, 4); return H.map(h => { const ch = []; for (let o = h.object; o && ch.length < 6; o = o.parent) ch.push((o.name || o.type) + (o.isInstancedMesh ? '[I]' : '')); return { d: +h.distance.toFixed(2), ch: ch.join('<'), tr: o => 0 }; }); }, riseDbg: (lit, hide, tSet) => { if (tSet !== undefined) { CONRISE.freeze = tSet !== null; if (tSet !== null) CONRISE.t = tSet; } if (lit !== undefined && lit !== null) CONRISE.litK = lit; if (hide !== undefined && CONRISE.mesh) CONRISE.mesh.visible = !hide; return CONRISE.litK; }, fx: () => ({ hose: { on: CONCH.on, hits: CONCH.hits, ticks: CONCH.ticks, idle: +Math.min(99, CONCH.idle).toFixed(1), dmin: +CONCH.dmin.toFixed(2), at: CONCH.at, n: typeof CHC !== 'undefined' ? CHC.list.length : 0, root: typeof CHC !== 'undefined' && CHC.root === CONTS.root, tip: typeof CHC !== 'undefined' && CHC.list[0] ? CHC.list[0].p[6].toArray().map(v => +v.toFixed(3)) : null, err: CONCH.err },
    stand: { k: +CONSTD.k.toFixed(2), n: CONSTD.m.length }, gate: { flood: CONGFL.on, gk: +CON.gateGK.value.toFixed(2), ch: CON.gateCh ? +CON.gateCh.value.z.toFixed(2) : null, lock: CON.gateGo ? +CON.gateGo.lock.toFixed(2) : 0 }, stations: { on: CONSTN.on, built: CONSTN.built, err: CONSTN.err, e: CONSTN.list.map(q => +q.e.toFixed(2)), tv: CONSTN.list.map(q => q.tv ? !!q.tv.material.map : 'card') }, loud: CONHL.U.value, reveal: { on: CONRV.on, ph: CONRV.ph, u: +CONRV.u.toFixed(2), n: CONRV.n }, core: { on: CONCORE.on, e: +CONCORE.e.toFixed(2), k: +CONCORE.k.toFixed(2), err: CONCORE.err || null }, dest: { on: CONDSC.on, k: +CONDSC.k.toFixed(2), p: +CONDSC.U.uP.value.toFixed(2), D: CONDSC.D && CONDSC.D.id, vid: !!CONDSC.U.uVid.value, err: CONDSC.err }, sides: { on: CONSS.on, box: CONSS.box, tris: CONSS.tris, err: CONSS.err }, districts: { on: CONDS.on, n: CONDS.meshes.length, tris: CONDS.tris, err: CONDS.err || null }, backdrop: { mode: CONBD.mode, on: CONBD.on, scr: CONBD.scr, hub: CONBD.hub.length, err: CONBD.err, tris: CONBD.meshes ? CONBD.meshes.map(m => Math.round(m.geometry.attributes.position.count / 3)) : null }, rise: { on: CONRISE.on, tight: CONRISE.tight, boot: +CONRISE.boot.toFixed(2), foot: +((CONRISE.footL || 0) * CONBIG.S).toFixed(2), setK: +CONTS.k.toFixed(2), n: CONRISE.n, rebuilt: CONTS.rebuilt || 0, want: CONRISE.want, dy: +CONRISE.dy.toFixed(3), out: +CONRISE.out.toFixed(3), t: +Math.min(9, CONRISE.t).toFixed(2), err: CONRISE.err, bands: CONRISE.P.map(p => p.band[0]).join('') }, tiles: { on: CONTL.on, lit: CONTL.lit, vis: CONTL.mesh ? CONTL.mesh.visible : null, key: CONTL.key }, platK: CONTS.platK }), setCam: on => (on !== undefined && (CONCC.on = !!on), { on: CONCC.on, hv: +CONCC.hv.toFixed(2), reel: CONTS.chains ? +CONTS.chains.scale.y.toFixed(2) : null, fk: +CONTS.k.toFixed(2), k: +CONCC.k.toFixed(2), lift: +CONCC.lift.toFixed(2), tk: +CONCC.tk.toFixed(2), tl: CONCC.tl, hits: CONCC.hits, ms: +CONCC.ms.toFixed(2), n: CONCC.list ? CONCC.list.length : 0, err: CONCC.err, cam: [+(camera.position.x - CON.c.x).toFixed(2), +camera.position.y.toFixed(2), +(camera.position.z - CON.c.z).toFixed(2)] }), lay: () => ({ mode: CONLAY.mode, R: CON.R, set: [+(CON.sc.x - CON.c.x).toFixed(1), +(CON.sc.z - CON.c.z).toFixed(1)], rooms: CONLAY.rooms.map(q => ({ id: q.id, x: +(q.x - CON.c.x).toFixed(1), z: +(q.z - CON.c.z).toFixed(1), r: q.r })),
    gate: CON.gateF ? [+(CON.gateF.x - CON.c.x).toFixed(1), +(CON.gateF.z - CON.c.z).toFixed(1)] : null, pads: (CON.pads || []).map(p => ({ id: p.D.id, x: +(p.x - CON.c.x).toFixed(1), z: +(p.z - CON.c.z).toFixed(1) })), murals: CONPLQ.mesh ? CONPLQ.mesh.count : 0, ann: CON.ann.length, boxes: CON.boxes.length,
    her: typeof player !== 'undefined' ? [+(player.pos.x - CON.c.x).toFixed(2), +player.pos.y.toFixed(2), +(player.pos.z - CON.c.z).toFixed(2)] : null }), ts: () => { const R = CONTS.root, chCols = CONTS.chamberCols, lift = { lock: CONTS.lock, k: +CONTS.k.toFixed(2), y: CONTS.mov ? +CONTS.mov.position.y.toFixed(2) : null, anyOn: CONTS.anyOn }, L = CONTS.layers || {}, bb = o => { const b = new THREE.Box3().setFromObject(o); return b.isEmpty() ? null : [b.min.toArray().map(v => +(v - 0).toFixed(1)), b.max.toArray().map(v => +v.toFixed(1))]; }; return { lift, chCols, on: CONTS.on, ms: CONTS.ms, err: CONTS.err, vis: R ? R.visible : null, c: CON.c.toArray(), box: R ? bb(R) : null, layers: Object.fromEntries(Object.keys(L).map(k => [k, L[k].g.visible ? bb(L[k].g) : 'hidden'])), meshes: R ? (() => { let n = 0; R.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) n++; }); return n; })() : 0 }; }, padFeel: () => ({ mode: CON.padFeel, jolt: CON.pads.map(p => +(p.jp || 0).toFixed(3)), gk: CON.pads.map(p => +p.D.gk.value.toFixed(2)), rim: CONRIM.u.uL.value.toArray().map(v => +v.toFixed(2)), holo: CON.pads.map(p => +p.holo.material.uniforms.uRev.value.toFixed(2)), on: CON.pads.map(p => p.on ? 1 : 0), down: CON.pads.map(p => +p.down.toFixed(2)), arm: CON.arm, gate: CON.gateGo ? +CON.gateGo.open.toFixed(2) : 0, t98: +CONPF.t98.toFixed(3), pressAt: +CONPF.pressAt.toFixed(3), pads: CON.pads.map(p => [+(p.x - CON.c.x).toFixed(2), +(p.z - CON.c.z).toFixed(2)]), gateF: CON.gateF ? [+(CON.gateF.x - CON.c.x).toFixed(2), +(CON.gateF.z - CON.c.z).toFixed(2), CONGATE.plinth] : null }), padDbg: (i = 0) => { const p = CON.pads[i], P = player; return [+p.down.toFixed(3), p.locked ? 1 : 0, CON.arm, +(CON.sigP || 0).toFixed(2), +shake.toFixed(3), +(P.pos.x - p.x).toFixed(2), +(P.pos.z - p.z).toFixed(2), +p.holo.position.y.toFixed(2)]; }, refl: conRefl, loose: () => CONL.list.map(L => ({ p: L.p.toArray().map(v => +v.toFixed(2)), h: L.h.toArray().map(v => +v.toFixed(2)), v: +L.v.length().toFixed(2) })), cells: () => CON.cellN, cellsLive: () => (CON.sids || []).reduce((n, sid) => n + ((structs.get(sid) || { size: 0 }).size), 0), boom: (x, y, z, R) => explode(new THREE.Vector3(CON.c.x + x, y, CON.c.z + z), R || 2.3), dbg: () => { const sc = CON.g.parent, gl = renderer.getContext(), pr = renderer.info.programs || []; return { fog: [sc.fog.near, sc.fog.far, sc.fog.color.getHexString()], exp: KL.exposure, bg: sc.background && (sc.background.isColor ? sc.background.getHexString() : 'tex'), env: !!sc.environment, lost: gl.isContextLost(), progs: pr.length, bad: pr.filter(q => q.diagnostics && !q.diagnostics.runnable).map(q => q.name + ':' + (q.diagnostics.fragmentShader.log || q.diagnostics.vertexShader.log || q.diagnostics.programLog).slice(0, 300)), blk: pr.filter(q => /construct/.test(q.cacheKey || '')).map(q => q.name + ' ' + (q.diagnostics ? 'diag' : 'ok')) }; }, call: () => CONP, warp: () => ({ t: +CONW.t.toFixed(2), vis: !!(CONW.mesh && CONW.mesh.visible), k: CONW.mesh ? +CONW.mesh.material.uniforms.uK.value.toFixed(2) : -1, fov: +camera.fov.toFixed(1), st: CON.st, go: CON.go ? +CON.go.t.toFixed(2) : -1 }), go: id => { conWarpStart(CON.gateC); conGo(CON_DEST.find(D => D.id === (id || 'story')), CON.gateC); }, arm: id => conArm(id), pads: () => CON.pads.map(p => ({ id: p.D.id, x: p.x - CON.c.x, z: p.z - CON.c.z, down: +p.down.toFixed(2), warm: p.warm && { done: p.warm.done, ms: Math.round(p.warm.ms), total: Math.round(p.warm.total || 0) } })), setYaw: y => { camYaw = y; }, cam: (...a) => { CON.camOv = a.length ? a : null; }, tp: (x, y, z, yaw) => { const P = player; P.pos.set(CON.c.x + x, y, CON.c.z + z); P.vel.set(0, 0, 0); if (yaw !== undefined) camYaw = P.yaw = yaw; } }; }, 0);
