// ================================================================ THE LOOK (Dec 24) -- two switches in the options, both live. What makes what: docs/areas/look.md.
//   LOOK: NOW / PAINTED (santa.lookp)   PAINTED = the showroom's light on the real game: no CRT, no colour fringes, one calm moonlit blanket of snow, amber and red instead of cyan and pink.
//                                       NOW is Colin's own tuning and stays the default. PAINTED only writes over numbers in memory and puts every one of them back: it never saves one of his settings.
//   PROPS: CHRISTMAS / OLD (santa.props) the supply crates are wooden present crates (guns) and coal chests (power-ups), the start's steel floor is planks and stone.
// Another part may read PNT.on; a piece that wants to know when it changes pushes a function on PNT.hear.
const PNT = { on: false, sv: null, hear: [], tone: null,
  /* the light, same keys as TIME.P (00_core). NIGHT is pieces/_kit/stage.js NIGHT, brought into the game's units */
  P: { DAY:     { sun: 0xffe8c8, sunI: 2.1, sky: 0xc4d4ff, gnd: 0x9a9cc8, hemiI: 1.0, fog: 0xc3d2f0, fillI: .5, env: .5, exp: .9 },
       EVENING: { sun: 0xffa86a, sunI: 1.7, sky: 0x9a86d8, gnd: 0x54406e, hemiI: .95, fog: 0x9a7aa6, fillI: .5, env: .4, exp: .9 },
       NIGHT:   { sun: 0xb0c0ff, sunI: 2.4, sky: 0x7c86d0, gnd: 0x40356e, hemiI: .5, fog: 0x3a3878, fillI: .25, env: .22, exp: .8 } },
  dream: .85,                                  /* DREAM leans further into the night: the snow needs a dark sky to glow against */
  snow: [.98, .3, .7, .82, .62, .66, .98, 1],    /* SNOWU p + c */
  edge: [0, 0, 0], dash: [0, 0, 0],   /* the painted lines lie under the snow; 01d draws sled tracks instead */
  tint: [.03, .03, .07], pool: [1.1, .55, .16],
  lip: [.5, .42, .4], tubeA: [3, 1.5, .5], tubeB: [2.6, 1.1, .3], zebra: [.55, .5, .55], holoA: [1, .78, .38], holoB: [1, .42, .2] };
function pntList() { const L = [], S = STREETM, P = PNT, put = (o, k, v) => { if (o && k in o) L.push([o, k, v]); }, vec = (v, a) => { if (v) L.push([v, 'vec', a]); };
  put(TIME, 'P', P.P); put(TIME, 'dream', P.dream);
  /* the screen: no scan lines, no bend, no fringes; the soft bands the TOON filter gave the light are kept, they cost nothing */
  put(KL.flt, 'mode', 'OFF'); put(KL, 'wscr', 0); put(KL, 'bloomK', .3); put(KL, 'bloomT', 1.6); put(KL, 'sat', 1.04); put(KL, 'vig', .22); put(KL, 'sharpen', .4); vec(KL.warm, [1.03, 1, .98]); put(KL.cg, 'con', 1.12); put(KL.cg, 'sat', 1.06);
  if (typeof SLFX !== 'undefined') { put(SLFX, 'chroma', 0); put(SLFX, 'warp', 0); }
  put(WARP, 'mode', 'OFF'); put(NBOARD, 'on', false); put(HLUM, 'ground', 0);
  put(ACCU.uAcOn, 'value', 0); put(GU.uGV, 'value', 0); put(GU.uGN, 'value', 0); put(CYBU.uWarm, 'value', 1);
  vec(RDU.uRdE.value, P.edge); vec(RDU.uRdD.value, P.dash); vec(RDU.uRdT.value, P.tint); vec(RDU.uRdG.value, P.pool);
  for (const w in S) for (const [k, c] of [['lip', P.lip], ['edge', P.edge], ['dash', P.dash], ['zebra', P.zebra], ['tubeP', P.tubeA], ['tubeC', P.tubeB]]) if (S[w][k]) vec(S[w][k].color, c);
  if (LCR.holo) { vec(LCR.holo.uniforms.uHa.value, P.holoA); vec(LCR.holo.uniforms.uHb.value, P.holoB); }
  if (GSCAT.M) { L.push([GSCAT.M.tuft.color, 'vec', [1, 1, 1]], [GSCAT.M.tuft.emissive, 'vec', [0, 0, 0]], [GSCAT.tuft, 'geometry', PNT.tuftG || (PNT.tuftG = pntTuft())], [GSCAT.M.crys.color, 'vec', [.3, .34, .5]]); }
  /* what flies and glows in the sky of the old city */
  for (const m of SKYX) L.push([m, 'hide', 1]); if (typeof SKYLIFE !== 'undefined') L.push([SKYLIFE.g, 'hide', 1]); L.push([cybL[2], 'hide', 1]);
  /* the skyline, the black hills and the flying ships step aside: the snow mountains (SNP) were behind them all the time */
  for (const k of ['cfar', 'cmid', 'cnear', 'cmark', 'edge', 'terr']) put(HZN.on, k, false); put(TBD, 'on', false);
  /* the jump ramps: boards with red arrows */
  if (JK.mat && PNT.wood) { put(JK.mat, 'map', PNT.wood); vec(JK.mat.color, [1, .86, .78]); vec(JK.haz.color, [.5, .035, .03]); }
  if (SNOWU.p) { L.push([SNOWU.p, 'arr', P.snow.slice(0, 4)], [SNOWU.c, 'arr', P.snow.slice(4)]); }
  return L; }
/* a clump of snow with a few dry stalks through it, as many triangles as the spiky one */
function pntTuft() { const put = (g, a, b) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) C.push(...(P.getY(i) > .3 ? b : a)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  const heap = new THREE.SphereGeometry(.34, 7, 2, 0, 6.2832, 0, 1.57); heap.scale(1, .34, .8); const L = [put(heap, [1.6, 1.34, 1.05], [1.6, 1.34, 1.05])];   /* the scatter tints every tuft blue: these numbers take that back */
  for (let i = 0; i < 4; i++) { const h = .3 + (i % 3) * .1, g = new THREE.ConeGeometry(.026, h, 3, 1, true); g.translate(0, h / 2, 0); g.rotateZ((i - 1.5) * .3); g.rotateY(i * 1.7); g.translate(Math.cos(i * 2.4) * .07, .06, Math.sin(i * 2.4) * .07); L.push(put(g, [2.6, 1.45, .42], [2.9, 1.9, .8])); }
  const g = mergeGeometries(L); g.computeVertexNormals(); g.setAttribute('aGsP', GSCAT.tuft.geometry.attributes.aGsP); return g; }
/* the painted night: LAYOUT's sky (pieces/layout/roads/sky.js: stars, moon, clouds, northern lights, two ranges; one draw) lies over the old sky pictures; the old peaks and clouds step aside. By day the old sky stays */
const PNTSKY = { S: null, busy: false, on: false, was: null, gain: 1, fog: 0x2f2f6c, moon: 1.63, high: .56 };
async function pntSkyLoad() { if (PNTSKY.S || PNTSKY.busy) return; PNTSKY.busy = true; try { const F = await import(PCS.url('layout/roads/sky.js')); PNTSKY.S = F.nightSky(scene, { moon: PNTSKY.moon, high: PNTSKY.high, fog: PNTSKY.fog, low: PCS.q === 'LOW' }); const m = PNTSKY.S.mesh; m.renderOrder = -.9; m.visible = false; m.userData.noLook = true;
  m.material.toneMapped = false; m.material.uniforms.uGain = { value: PNTSKY.gain }; m.material.fragmentShader = 'uniform float uGain;\n' + m.material.fragmentShader.replace('gl_FragColor = c;', 'gl_FragColor = vec4(c.rgb * uGain, c.a);'); } catch (e) { console.warn('[look] sky', e); } }
function pntSkyTick(dt) { const K = PNTSKY; if (!K.S) return; const on = PNT.on && TIME.f > .5 && !GF.local && !selecting; if (on !== K.on) { K.on = on; K.S.mesh.visible = on; if (on) { K.was = [SNP.on, CLD.mode]; SNP.on = false; CLD.mode = 'OFF'; cldMesh.visible = false; } else [SNP.on, CLD.mode] = K.was; } if (on) K.S.tick(dt); }
const pntGet = (o, k) => k === 'vec' ? o.toArray() : k === 'arr' ? Array.from(o) : k === 'hide' ? o.scale.x : o[k];
const pntPut = (o, k, v) => { if (k === 'vec') o.fromArray(v); else if (k === 'arr') o.set(v); else if (k === 'hide') o.scale.setScalar(v === 1 ? 1e-5 : v); else o[k] = v; };
function pntSet(on, save) { if (on !== PNT.on) {
    if (on) { PNT.on = true; PNT.sv = new Map(); pntMore(); }
    else { PNT.on = false; for (const [o, m] of PNT.sv) for (const k in m) { if (k === 'hide') o.scale.setScalar(m[k]); else pntPut(o, k, m[k]); } PNT.sv = null; }
    try { vflToon(); } catch (e) {}
    if (on) PNT.tone = [LOOKU.uLkBandK.value, LOOKU.uLkRimK.value, LSU.uLsBand.value, LOOKU.uLkEdge.value];
    for (const S of WSH.list) { S._full = true; S._atRest = false; S._dirty = true; } if (on) { try { WGF.clear(); KL.wsrc.n = 0; } catch (e) {} }
    for (const f of PNT.hear) try { f(PNT.on); } catch (e) { console.warn('[look]', e); } }
  if (save) try { localStorage.setItem('santa.lookp', on ? '1' : '0'); } catch (e) {} }
/* streets, scatter and sky pieces are made while he walks: whatever is new gets its painted value too (every 2 s, a few dozen numbers) */
function pntMore() { for (const [o, k, v] of pntList()) { let m = PNT.sv.get(o); if (!m) PNT.sv.set(o, m = {}); if (k in m) continue; m[k] = pntGet(o, k); pntPut(o, k, v); } }

// ---------------------------------------------------------------- PROPS
const PRP = { on: (() => { try { return localStorage.getItem('santa.props') !== '0'; } catch (e) { return true; } })(), lib: null, kit: null, crate: null, busy: false,
  /* the start's kit materials: which painted surface each one wears, and what its lamps become */
  wear: { tile: 'planksCream', orange: 'timber', stone: 'stone', stoneMoss: 'stone', magenta: 'planksRed', teal: 'planksPine', dark: 'iron', wood: 'timber' },
  glow: { glowC: [0xffb050, 1.5], glowM: [0xff5a36, 1.5], glowO: [0xffb050, 2.2] } };
/* a surface's cell out of the painted sheet, on a canvas the size of the kit's own (256), so it can take that picture's place without a new shader */
function prpCells(url, cells) { return new Promise((ok, no) => { const im = new Image(); im.onerror = no; im.onload = () => { const N = Object.keys(cells), out = {}; for (const n of new Set(Object.values(PRP.wear))) { const i = N.indexOf(n), c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(im, i % 4 * 512, Math.floor(i / 4) * 512, 512, 512, 0, 0, 256, 256); out[n] = c; } ok(out); }; im.src = url; }); }
function prpBuild(F, coal) { const { Painted } = F, bow = 0xe0b050, B = () => new Painted(), b = B(), l = B(), W = .96, D = .45, z0 = -.01;
  /* the lid turns about its hinge: its own space starts at the back edge */
  const X = -.3456, Y = -.2489, Z = .2382 + z0;
  if (!coal) { b.box(W, .22, D, 'planksRed', { at: [0, .125, z0] }); for (const x of [-1, 1]) { b.box(.07, .25, .5, 'timber', { at: [x * .455, .125, z0] }).box(.05, .23, .475, 'candy', { at: [x * .2, .126, z0] }); }
    b.box(.98, .035, .49, 'timber', { at: [0, .02, z0] });
    l.box(1, .06, .5, 'timber', { at: [X, Y + .28, Z] }).box(.9, .07, .42, 'planksRed', { at: [X, Y + .315, Z] }); for (const x of [-1, 1]) l.box(.05, .085, .51, 'candy', { at: [X + x * .2, Y + .3, Z] });
    for (const x of [-1, 1]) l.add(new THREE.TorusGeometry(.075, .024, 6, 12), 'velvet', { at: [X + x * .08, Y + .39, Z], rot: [0, .35 * x, .5 * x], scale: [1.25, .8, 1] }); l.ball(.036, bow, { at: [X, Y + .375, Z + .01] }); }
  else { const dark = { tint: 0xd8ccd0 }; b.box(W, .22, D, 'timber', { at: [0, .125, z0], ...dark }); for (const x of [-.44, 0, .44]) b.box(.07, .24, .475, 'iron', { at: [x, .125, z0] }); b.box(1, .04, .5, 'iron', { at: [0, .022, z0] });
    l.cyl(.235, .235, W, 'timber', { at: [X, Y + .25, Z], rot: [0, 0, Math.PI / 2], scale: [.62, 1, 1], ...dark }); for (const x of [-.44, 0, .44]) l.cyl(.245, .245, .07, 'iron', { at: [X + x, Y + .25, Z], rot: [0, 0, Math.PI / 2], scale: [.64, 1, 1] });
    l.box(.12, .13, .03, 'brass', { at: [X, Y + .22, Z + .245] }); for (const [x, y, z, r] of [[-.24, .4, .03, .05], [-.17, .395, -.04, .04], [.22, .4, 0, .055], [.3, .385, .07, .035]]) l.ball(r, 0x2a2434, { at: [X + x, Y + y, Z + z], snow: false }); }
  return { bottom: b.geo(), top: l.geo() }; }
/* a clone that keeps the painted shader (three's own clone forgets it): each crate glows by itself when he is near */
function prpMat(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.emissiveIntensity = .4; return c; }
function prpDress(C) { if (!C || C.state === 'broken') return; const on = PRP.on && !!PRP.crate, G = PRP.crate && PRP.crate[C.item && C.item.power ? 'coal' : 'gift']; C.mats.length = 0;
  C.g.traverse(o => { if (!o.isMesh || (o.name !== 'top' && o.name !== 'bottom')) return; const u = o.userData; if (on && !u.old) { u.old = [o.geometry, o.material]; o.geometry = G[o.name]; o.material = prpMat(PRP.crate.mat); } else if (!on && u.old) { o.material.dispose(); [o.geometry, o.material] = u.old; delete u.old; } C.mats.push(o.material); }); }
async function prpLoad() { if (PRP.busy || PRP.crate) return; PRP.busy = true;
  try { const F = await import(PCS.url('surfaces/surfaces.js')); const [cells] = await Promise.all([prpCells(F.SHEETS.main.url, F.SHEETS.main.cells), F.ready({ low: PCS.q === 'LOW' })]); PRP.kit = cells; { const t = new THREE.CanvasTexture(cells.timber); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; PNT.wood = t; }
    PRP.crate = { mat: prpMat(F.surfaceMat({ snow: .55, self: .2, side: THREE.DoubleSide })), gift: prpBuild(F, false), coal: prpBuild(F, true) };
    PRP.crate.mat.color.setRGB(1.2, 1.14, .92);
    const w = new THREE.Mesh(PRP.crate.gift.bottom, PRP.crate.mat); w.position.set(0, -60, 0); w.receiveShadow = true; scene.add(w); prpApply(); } catch (e) { console.warn('[props]', e); } }
const prpOld = new Map();
function prpApply() { const M = kitMats(), on = PRP.on && !!PRP.kit;
  for (const k in PRP.wear) { const t = M[k] && M[k].map; if (!t || !t.image) continue; if (on && !prpOld.has(k)) { prpOld.set(k, t.image); t.image = PRP.kit[PRP.wear[k]]; t.needsUpdate = true; } else if (!on && prpOld.has(k)) { t.image = prpOld.get(k); prpOld.delete(k); t.needsUpdate = true; } }
  for (const k in PRP.glow) { const m = M[k]; if (!m) continue; if (on && !prpOld.has(k)) { prpOld.set(k, [m.emissive.getHex(), m.emissiveIntensity]); m.emissive.setHex(PRP.glow[k][0]); m.emissiveIntensity = PRP.glow[k][1]; } else if (!on && prpOld.has(k)) { const o = prpOld.get(k); prpOld.delete(k); m.emissive.setHex(o[0]); m.emissiveIntensity = o[1]; } }
  if (PRP.crate) for (const C of LCR.list) prpDress(C); }
function prpSet(on) { PRP.on = on; try { localStorage.setItem('santa.props', on ? '1' : '0'); } catch (e) {} if (on && !PRP.crate) prpLoad(); else prpApply(); }

setTimeout(() => {
  lcrAt = (f => function () { const C = f.apply(this, arguments); if (C && PRP.crate) try { prpDress(C); } catch (e) { console.warn('[props]', e); } return C; })(lcrAt);
  /* smashed: the box flies off as a copy of the old model's; it takes the painted shape too */
  lcrBreak = (f => function (C) { const r = f.apply(this, arguments); if (PRP.on && PRP.crate && C && C.pieces) for (const q of C.pieces) if (q.m.name === 'bottom') q.m.geometry = PRP.crate[C.item && C.item.power ? 'coal' : 'gift'].bottom; return r; })(lcrBreak);
  if (PRP.on) prpLoad();
  let want = false; try { want = localStorage.getItem('santa.lookp') === '1'; } catch (e) {} if (/[?&]look=painted/.test(location.search)) want = true; if (want) pntSet(true);
  PNT.hear.push(on => { if (on) pntSkyLoad(); }); if (PNT.on) pntSkyLoad(); update = (f => function (dt) { const r = f.apply(this, arguments); pntSkyTick(Math.min(.1, dt || 0)); return r; })(update);
  setInterval(() => { if (PNT.on) try { pntMore(); } catch (e) { console.warn('[look]', e); } }, 2000);
  const row = (label, get, set) => { const b = document.createElement('button'), l = () => b.textContent = label + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); l(); }); perfRow('LOOK', b); };
  if (typeof perfRow === 'function') { row('LOOK', () => PNT.on ? 'PAINTED (Christmas: moonlit snow, lamps, no CRT)' : 'NOW (as you tuned it)', () => pntSet(!PNT.on, true)); row('PROPS', () => PRP.on ? 'CHRISTMAS (present crates, coal chests, planks)' : 'OLD (supply crates, steel floor)', () => prpSet(!PRP.on)); }
  if (window.JAX) window.JAX.look2 = { PNT, PRP, set: pntSet, props: prpSet }; }, 0);
