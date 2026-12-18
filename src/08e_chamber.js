// ---------------------------------------------------------------- THE ASSEMBLY CHAMBER (docs/ASSEMBLY_CHAMBER.md; his sheet: images/reference/assembly_chamber/
// sheet_01.webp -- "the robotic arms, the hanging tubes that connect to them, the beam down from the top, the big ring thing at the top and the platform at
// the bottom, hazard tape everywhere, the little computers, hologram screens, and a background that's mechanical, warehousey, eroded, with tubes and lights")
// The SET for the title / locker / drops room, as a KIT: every piece a builder with a stable id (CHKIT), drawn with ONE painted atlas (wear, panel lines,
// chipped edges, rust, hazard stripes are IN the texture) and merged by material: hard surface 1 draw, cables 1, glass 2, holograms 1, back wall + floor 2.
// No real lights (a new light recompiles every material on the stage): 4 FAKE neon lights in the hard-surface shader. Cables sway in the vertex shader,
// strips pulse per vertex, holograms scroll + flicker in their shader -- per frame the CPU only sets a few uniforms.
// The arms, the floor iris + the drop crates are the second worker's: they plug in at CHB.mount (+ CHB.cable / CHB.liveCable for hoses to a moving arm).
// Switches (perf LOOK): TITLE CHAMBER (default ON since 1170), CHAMBER Q, CHAMBER VIEW (TITLE / WIDE / KIT), CHB <layer> per layer. Sandbox: ?sb=chamber.
// Debug: JAX.chb.
const CHB = { on: (() => { try { return localStorage.getItem('santa.chamber3') === '1'; } catch (e) { return false; } })(), /* (Santa b156, his playtest: 'no new start / select art') OFF by default: Cyanide's cyber chamber hid lane C's snowy title art (TITLE BG: MOON); a fresh key so every phone starts without it. perf TITLE CHAMBER = the A/B */ sb: /[?&]sb=chamber\b/.test(location.search),
  q: (() => { try { return localStorage.getItem('santa.chbq') || 'HI'; } catch (e) { return 'HI'; } })(), view: 'TITLE', g: null, kitG: null, atlas: null, mats: null, live: false,
  U: { uT: { value: 0 }, uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uLC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uFL: { value: 1 }, uEm: { value: .72 }, uLift: { value: 0 } }, /* uEm: the set's emissive scale (the CALM pass: the hero is the brightest thing) */
  lay: { ring: true, platform: true, beam: true, cables: true, holo: true, env: true, dress: true, decals: true, back: true }, layers: {}, mount: {}, holoReg: {}, meshes: {}, err: 0, DECK: .82, RY: 3.6, wZoom: 1.22, /* (1321) 1.4 -> 1.22: his landscape had no headroom + the card on her legs -- a little smaller, the whole body on the plinth */ heroLight: (() => { try { return localStorage.getItem('santa.chbhero') || 'TITLE'; } catch (e) { return 'TITLE'; } })(), merge: (() => { try { return localStorage.getItem('santa.chbmerge') !== '0'; } catch (e) { return true; } })(), printer: 'HIDE' };
if (CHB.sb) CHB.on = true;
// the public face for the other lanes (the arms / iris worker): CHAMBER.anchors (built with the set; see chbBuild), CHAMBER.onBuild(cb) runs cb(anchors) each
// time the set is (re)built (the title rebuilds it after a game), CHAMBER.deck(show) hides / shows the deck disc (the iris replaces it), CHAMBER.cable(A, B, opts)
// = a hose geometry in the set's materials (static; the arms' own live hoses are theirs)
const CHAMBER = { anchors: null, ready: false, cbs: [], onBuild(cb) { this.cbs.push(cb); if (this.ready && this.anchors) cb(this.anchors); }, deck(show) { CHB.deckOn = !!show; }, cable: (A, B, o) => chbCable(A, B, o), CHB };
// the hologram cards per screen shape (offset x y z from where chbBuild placed them, + scale): landscape as built; portrait pulls them in behind the beam,
// either side of her, smaller (the screen is ~2 m wide at her)
CHB.cardsL = []; CHB.cardsP = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 1], [0, 0, 0, 1]]; /* (calm pass, his: 'really busy') portrait: no hologram cards beside the hero -- he is the one focal point */
// the fake neon lights, chamber-local: the ring's pink band, the beam's cyan, the left hologram's pink, the right console's cyan (rgb x intensity)
const CHL = [[0, 3.45, .4, 1, .17, .78, 2.2], [0, 1.9, .6, .2, .9, 1, 1.2], [-2.6, 2.4, .8, 1, .2, .8, .8], [3.2, 1.3, 1.0, .2, .85, 1, .8]]; /* (calm pass) dimmer */
function chbRng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// ---- THE ATLAS: 4 x 4 tiles of 256 (colour 1024, emissive 512). Every face shows one whole tile, so the painted chipped border reads as a bevel.
const CHT = { GUN: 0, RUST: 1, HAZ: 2, GRATE: 3, PINK: 4, CYAN: 5, HOSE: 6, YEL: 7, ARMOR: 8, TREAD: 9, CONSOLE: 10, SERVER: 11, CAB03: 12, FAN: 13, SCREEN: 14, GLOW: 15,
  PBAR: 16, PVENT: 17, LGREY: 18, PHAZ: 19, PWIN: 20, LGHAZ: 21, BIGVENT: 22, CWIN: 23, DECK: 24, SEGD: 25, SEGP: 26, SEGC: 27, ORNG: 28, PBAR2: 29, DGREY: 30, TANKF: 31, KPIL: 32, PVERT: 33, KSCR: 34, KDECK: 35, TANKB: 36,
  PURP: 37, PURPBAR: 38, VLOUV: 39, VFAN: 40, VMESH: 41, V03: 42, VFAN2: 43, VFAN3: 44, CRATEF: 45, CRATES: 46, PHAZP: 47 }; // (8 x 6 tiles)
function chbBunny(g, x, y, s) { g.beginPath(); g.ellipse(x, y + s * .18, s * .36, s * .3, 0, 0, Math.PI * 2); g.fill(); for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + k * s * .16, y - s * .28, s * .09, s * .3, k * .18, 0, Math.PI * 2); g.fill(); } }
function chbAtlas() { if (CHB.atlas) return CHB.atlas; const G = chbAtlasGen(); while (!G.next().done); return CHB.atlas; }
// (the hitch pass) painted a tile group per step, so the build can spread it over frames
function* chbAtlasGen() { if (CHB.atlas) return; const S = 256, cv = document.createElement('canvas'); cv.width = S * 8; cv.height = S * 6; const g = cv.getContext('2d');
  const ev = document.createElement('canvas'); ev.width = 1024; ev.height = 768; const e = ev.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 768); e.scale(.5, .5);
  const R = chbRng(1144), at = i => [(i % 8) * S, Math.floor(i / 8) * S];
  const noise = (x, y, w, h, n, a, lum) => { for (let k = 0; k < n; k++) { const v = lum + (R() - .5) * 60 | 0; g.fillStyle = `rgba(${v},${v},${v + 6},${a * R()})`; g.fillRect(x + R() * w, y + R() * h, 1 + R() * 6, 1 + R() * 3); } };
  const grime = (x, y) => { const gr = g.createLinearGradient(0, y, 0, y + S); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.7, 'rgba(10,6,4,.12)'); gr.addColorStop(1, 'rgba(10,6,4,.45)'); g.fillStyle = gr; g.fillRect(x, y, S, S);
    for (let k = 0; k < 5; k++) { const cx = x + R() * S, cy = y + R() * S, r = 20 + R() * 60, rg = g.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, 'rgba(8,6,6,.22)'); rg.addColorStop(1, 'rgba(8,6,6,0)'); g.fillStyle = rg; g.fillRect(cx - r, cy - r, r * 2, r * 2); } };
  const rust = (x, y, n) => { for (let k = 0; k < n; k++) { const sx = x + 10 + R() * (S - 20), sy = y + R() * S * .7, h = 20 + R() * 90, w = 2 + R() * 7, gr = g.createLinearGradient(0, sy, 0, sy + h); gr.addColorStop(0, 'rgba(150,70,25,.75)'); gr.addColorStop(1, 'rgba(110,50,20,0)'); g.fillStyle = gr; g.fillRect(sx, sy, w, h);
    g.fillStyle = 'rgba(120,55,22,.6)'; g.beginPath(); g.ellipse(sx + w / 2, sy, w * 1.4, w, 0, 0, 7); g.fill(); } };
  // the chipped border: a dark seam at the very edge, a lit worn bevel inside it, chips of bare light metal knocked out of it
  const edge = (x, y, lit = 'rgba(220,214,224,.55)', bare = 'rgba(200,196,206,.85)', b = 7) => { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x, y, S, 2); g.fillRect(x, y + S - 2, S, 2); g.fillRect(x, y, 2, S); g.fillRect(x + S - 2, y, 2, S);
    g.fillStyle = lit; g.fillRect(x + 2, y + 2, S - 4, 3); g.fillRect(x + 2, y + 2, 3, S - 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 2, y + S - 2 - b, S - 4, b); g.fillRect(x + S - 2 - b, y + 2, b, S - 4);
    g.fillStyle = bare; for (let k = 0; k < 34; k++) { const s = R() * 4 | 0, t = R() * (S - 8), r = 1.5 + R() * 5; let cx, cy; if (s === 0) { cx = x + 4 + t; cy = y + 3 + R() * 4; } else if (s === 1) { cx = x + 4 + t; cy = y + S - 4 - R() * 4; } else if (s === 2) { cx = x + 3 + R() * 4; cy = y + 4 + t; } else { cx = x + S - 4 - R() * 4; cy = y + 4 + t; }
      g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx - r * .3, cy - r * .8); g.lineTo(cx + r, cy - r * .2); g.lineTo(cx + r * .4, cy + r * .9); g.closePath(); g.fill(); } };
  const panel = (x, y, ins = 22, rv = true) => { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.strokeRect(x + ins, y + ins, S - ins * 2, S - ins * 2); g.strokeStyle = 'rgba(255,255,255,.09)'; g.strokeRect(x + ins + 2, y + ins + 2, S - ins * 2, S - ins * 2);
    g.beginPath(); g.moveTo(x + ins, y + S * .5); g.lineTo(x + S - ins, y + S * .5); g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke();
    if (rv) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const cx = x + ins + 8 + a * (S - ins * 2 - 16), cy = y + ins + 8 + b * (S - ins * 2 - 16); g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(cx + 1, cy + 1, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(190,186,196,.8)'; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill(); } };
  const metal = (i, c, lum) => { const [x, y] = at(i); g.fillStyle = c; g.fillRect(x, y, S, S); noise(x, y, S, S, 900, .18, lum); grime(x, y); };
  const glowE = (i, draw) => { const [x, y] = at(i); e.save(); e.translate(x, y); draw(e); e.restore(); };
  const stripTile = (i, col, hot) => { const [x, y] = at(i); metal(i, '#2b2932', 60); g.fillStyle = '#121016'; g.fillRect(x + 10, y + S * .34, S - 20, S * .32); g.fillStyle = col; g.fillRect(x + 16, y + S * .4, S - 32, S * .2); g.fillStyle = hot; g.fillRect(x + 22, y + S * .46, S - 44, S * .08);
    for (let k = 1; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 16 + k * (S - 32) / 6 - 1, y + S * .4, 3, S * .2); } edge(x, y);
    glowE(i, c => { c.fillStyle = col; c.fillRect(16, S * .4, S - 32, S * .2); c.fillStyle = hot; c.fillRect(22, S * .45, S - 44, S * .1); for (let k = 1; k < 6; k++) { c.fillStyle = '#000'; c.fillRect(16 + k * (S - 32) / 6 - 1, S * .4, 3, S * .2); } }); };
  // GUN + RUST: worn gunmetal panels
  yield; for (const i of [CHT.GUN, CHT.RUST]) { const [x, y] = at(i); metal(i, i ? '#37343d' : '#3d3a44', 66); panel(x, y); if (i) rust(x, y, 9); else rust(x, y, 2); edge(x, y); }
  // HAZ: worn diagonal yellow / black
  yield; { const [x, y] = at(CHT.HAZ); g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.fillStyle = '#16141a'; g.fillRect(x, y, S, S); g.fillStyle = '#e8b21c'; for (let k = -4; k < 8; k++) { g.beginPath(); g.moveTo(x + k * 64, y + S); g.lineTo(x + k * 64 + 32, y + S); g.lineTo(x + k * 64 + 32 + S, y); g.lineTo(x + k * 64 + S, y); g.closePath(); g.fill(); }
    noise(x, y, S, S, 1400, .35, 40); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${30 + R() * 30 | 0},${26 + R() * 20 | 0},${24},${.5 + R() * .4})`; g.beginPath(); g.ellipse(x + R() * S, y + R() * S, 2 + R() * 9, 1 + R() * 5, R() * 3, 0, 7); g.fill(); } grime(x, y); g.restore(); edge(x, y, 'rgba(240,210,120,.4)', 'rgba(150,146,150,.8)'); }
  // GRATE: a frame with dark slots
  yield; { const [x, y] = at(CHT.GRATE); metal(CHT.GRATE, '#34313a', 60); g.fillStyle = '#060508'; for (let k = 0; k < 9; k++) g.fillRect(x + 26, y + 28 + k * 23, S - 52, 13); g.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 9; k++) g.fillRect(x + 26, y + 41 + k * 23, S - 52, 2); edge(x, y); }
  yield; stripTile(CHT.PINK, '#ff2bd6', '#ffd2f6'); stripTile(CHT.CYAN, '#19e6ff', '#d4fbff');
  // HOSE: dark ribbed rubber (ribs across the length = vertical lines: the tube's u runs along it)
  yield; { const [x, y] = at(CHT.HOSE); g.fillStyle = '#1a1820'; g.fillRect(x, y, S, S); for (let k = 0; k < 64; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.55)' : 'rgba(120,116,130,.16)'; g.fillRect(x + k * 4, y, 2, S); } const gr = g.createLinearGradient(0, y, 0, y + S); gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(.35, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = gr; g.fillRect(x, y, S, S); noise(x, y, S, S, 300, .2, 50); }
  // YEL: hazard-yellow paint, chipped to the dark metal
  yield; { const [x, y] = at(CHT.YEL); g.fillStyle = '#e2a91a'; g.fillRect(x, y, S, S); noise(x, y, S, S, 1200, .25, 150); for (let k = 0; k < 70; k++) { g.fillStyle = 'rgba(40,36,40,.85)'; g.beginPath(); g.ellipse(x + R() * S, y + R() * S, 1 + R() * 7, 1 + R() * 3, R() * 3, 0, 7); g.fill(); } rust(x, y, 3); grime(x, y); }
  // ARMOR: the ring's pale mauve-grey plate (chips show the dark metal under the paint)
  yield; { const [x, y] = at(CHT.ARMOR); metal(CHT.ARMOR, '#9c9099', 150); panel(x, y, 30); edge(x, y, 'rgba(255,250,255,.5)', 'rgba(50,46,54,.85)'); rust(x, y, 2); }
  // TREAD: diamond plate
  yield; { const [x, y] = at(CHT.TREAD); metal(CHT.TREAD, '#302e36', 56); for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const cx = x + a * 16 + (b % 2) * 8 + 4, cy = y + b * 16 + 6; g.save(); g.translate(cx, cy); g.rotate((a + b) % 2 ? .6 : -.6); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-5, 0, 10, 3); g.fillStyle = 'rgba(200,196,210,.22)'; g.fillRect(-5, -1, 10, 1.5); g.restore(); } edge(x, y); }
  // CONSOLE: a panel with buttons + small lights
  yield; { const [x, y] = at(CHT.CONSOLE); metal(CHT.CONSOLE, '#33303a', 60); panel(x, y, 14, false); const L = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { const bx = x + 28 + a * 34, by = y + 150 + b * 26; g.fillStyle = '#121016'; g.fillRect(bx, by, 24, 16); const c = ['#ff2bd6', '#19e6ff', '#ffc02a', '#222'][(a * 3 + b * 5) % 4]; g.fillStyle = c; g.fillRect(bx + 3, by + 3, 18, 10); L.push([bx - x + 3, by - y + 3, c]); }
    g.fillStyle = '#08070c'; g.fillRect(x + 24, y + 26, S - 48, 104); g.fillStyle = '#19e6ff'; g.font = '700 14px monospace'; for (let k = 0; k < 6; k++) g.fillText(['SYS 03 ONLINE', 'SYNC 98.2%', 'ARM L  OK', 'ARM R  OK', 'BEAM 4.2 GW', 'NEURAL ---'][k], x + 32, y + 44 + k * 16); edge(x, y);
    glowE(CHT.CONSOLE, c => { for (const [bx, by, col] of L) if (col !== '#222') { c.fillStyle = col; c.fillRect(bx, by, 18, 10); } c.fillStyle = '#0b5560'; c.fillRect(24, 26, S - 48, 104); c.fillStyle = '#19e6ff'; c.font = '700 14px monospace'; for (let k = 0; k < 6; k++) c.fillText(['SYS 03 ONLINE', 'SYNC 98.2%', 'ARM L  OK', 'ARM R  OK', 'BEAM 4.2 GW', 'NEURAL ---'][k], 32, 44 + k * 16); }); }
  // SERVER: vents + a pink vertical strip
  yield; { const [x, y] = at(CHT.SERVER); metal(CHT.SERVER, '#36333d', 62); panel(x, y, 16, true); g.fillStyle = '#08070b'; for (let k = 0; k < 14; k++) g.fillRect(x + 30, y + 30 + k * 14, 120, 7); g.fillStyle = '#ff2bd6'; g.fillRect(x + 176, y + 26, 22, S - 52); g.fillStyle = '#ffd2f6'; g.fillRect(x + 183, y + 30, 8, S - 60); rust(x, y, 3); edge(x, y);
    glowE(CHT.SERVER, c => { c.fillStyle = '#ff2bd6'; c.fillRect(176, 26, 22, S - 52); c.fillStyle = '#ffd2f6'; c.fillRect(183, 30, 8, S - 60); }); }
  // CAB03: the "03 bunny" cabinet face
  yield; { const [x, y] = at(CHT.CAB03); metal(CHT.CAB03, '#8e848e', 140); rust(x, y, 6); g.fillStyle = '#ff2bd6'; g.fillRect(x + 14, y + 20, 12, S - 40); g.fillStyle = '#ff4fe0'; chbBunny(g, x + 140, y + 92, 70); g.font = 'italic 900 64px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('03', x + 140, y + 200); g.textAlign = 'left'; edge(x, y, 'rgba(255,250,255,.45)', 'rgba(50,46,54,.85)');
    glowE(CHT.CAB03, c => { c.fillStyle = '#ff2bd6'; c.fillRect(14, 20, 12, S - 40); chbBunny(c, 140, 92, 70); c.font = 'italic 900 64px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('03', 140, 200); }); }
  // FAN: a grille over a fan
  yield; { const [x, y] = at(CHT.FAN); metal(CHT.FAN, '#34313a', 60); const cx = x + S / 2, cy = y + S / 2; g.fillStyle = '#060508'; g.beginPath(); g.arc(cx, cy, 100, 0, 7); g.fill(); g.fillStyle = '#3a3742'; for (let k = 0; k < 7; k++) { g.save(); g.translate(cx, cy); g.rotate(k * .9); g.beginPath(); g.ellipse(46, 0, 48, 16, .5, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#4a4752'; g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,146,160,.7)'; g.lineWidth = 3; for (let r = 30; r <= 100; r += 14) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - 100, cy); g.lineTo(cx + 100, cy); g.moveTo(cx, cy - 100); g.lineTo(cx, cy + 100); g.stroke(); edge(x, y); }
  // SCREEN: dark glass, cyan UI (emissive)
  yield; { const [x, y] = at(CHT.SCREEN); const ui = (c, ox, oy) => { c.strokeStyle = '#19e6ff'; c.lineWidth = 3; c.strokeRect(ox + 14, oy + 14, S - 28, S - 28); c.fillStyle = '#19e6ff'; c.font = '700 18px monospace'; c.fillText('ASSEMBLY 03', ox + 26, oy + 44); c.fillRect(ox + 26, oy + 54, 120, 4);
      c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 40; k++) { const px = ox + 26 + k * 5, py = oy + 110 + Math.sin(k * .7) * 14 * Math.sin(k * .21); k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      for (let k = 0; k < 8; k++) { const h = 14 + (k * 37 % 60); c.fillStyle = k % 3 ? '#19e6ff' : '#ff2bd6'; c.fillRect(ox + 30 + k * 24, oy + 220 - h, 14, h); } };
    g.fillStyle = '#05090d'; g.fillRect(x, y, S, S); g.globalAlpha = .9; ui(g, x, y); g.globalAlpha = 1; glowE(CHT.SCREEN, c => ui(c, 0, 0)); }
  // GLOW: a full-lit tile (conduits, lamp lenses, the light bands): pale in colour, white in the emissive layer -- the piece's aGlow tints it
  yield; { const [x, y] = at(CHT.GLOW); g.fillStyle = '#34323c'; g.fillRect(x, y, S, S); glowE(CHT.GLOW, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, S, S); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(k * 16, 0, 4, S); } }); }

  // ---- (the close-ups: platform_*, ceiling_ring_*) the chamfered-block faces
  const plate = (i, c, lum) => { const [x, y] = at(i); metal(i, c, lum); for (const [a, b] of [[16, 16], [S - 22, 16], [16, S - 22], [S - 22, S - 22]]) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(x + a + 1, y + b + 1, 4.5, 0, 7); g.fill(); g.fillStyle = '#c98a3a'; g.beginPath(); g.arc(x + a, y + b, 3.5, 0, 7); g.fill(); } rust(x, y, 3); return [x, y]; };
  const slots = (x, y, n = 3, w = 34) => { g.fillStyle = '#121016'; g.fillRect(x, y, w, n * 7 + 4); g.fillStyle = '#4a4652'; for (let k = 0; k < n; k++) g.fillRect(x + 3, y + 3 + k * 7, w - 6, 3); };
  const bar = (i, x, y, w, h, col, hot) => { g.fillStyle = '#100e14'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = hot; g.fillRect(x + 6, y + h * .3, w - 12, h * .4);
    glowE(i, c => { const [ox, oy] = at(i); c.fillStyle = col; c.fillRect(x - ox, y - oy, w, h); c.fillStyle = hot; c.fillRect(x - ox + 6, y - oy + h * .3, w - 12, h * .4); }); };
  yield; { const [x, y] = plate(CHT.PBAR, '#4a4550', 72); slots(x + 40, y + 50); slots(x + S - 74, y + 50); bar(CHT.PBAR, x + 34, y + 150, S - 68, 46, '#ff2bd6', '#ffd2f6'); edge(x, y); }
  yield; { const [x, y] = plate(CHT.PBAR2, '#4a4550', 72); bar(CHT.PBAR2, x + 30, y + S / 2 - 22, S - 60, 44, '#ff2bd6', '#ffd2f6'); edge(x, y); }
  yield; { const [x, y] = plate(CHT.PVENT, '#4a4550', 72); slots(x + 40, y + 100); slots(x + S - 74, y + 100); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 100, y + 190, 56, 6); edge(x, y); }
  yield; { const [x, y] = plate(CHT.LGREY, '#8c8692', 132); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x + 40, y + 60, 14, 34); g.fillStyle = '#e08a1e'; g.fillRect(x + S - 60, y + 70, 10, 24); rust(x, y, 5); edge(x, y, 'rgba(255,255,255,.5)', 'rgba(60,56,64,.9)'); }
  yield; { const [x, y] = plate(CHT.DGREY, '#3c3842', 64); edge(x, y); }
  yield; { const [x, y] = plate(CHT.PHAZ, '#4a4550', 72); g.save(); g.beginPath(); g.rect(x + 30, y + 130, S - 60, 70); g.clip(); g.fillStyle = '#16141a'; g.fillRect(x + 30, y + 130, S - 60, 70); g.fillStyle = '#eba51e'; for (let k = -2; k < 9; k++) { g.beginPath(); g.moveTo(x + 30 + k * 40, y + 200); g.lineTo(x + 52 + k * 40, y + 200); g.lineTo(x + 92 + k * 40, y + 130); g.lineTo(x + 70 + k * 40, y + 130); g.closePath(); g.fill(); } g.restore(); slots(x + 40, y + 50); slots(x + S - 74, y + 50); edge(x, y); }
  yield; { const [x, y] = plate(CHT.LGHAZ, '#8c8692', 132); g.save(); g.beginPath(); g.rect(x + 10, y + 180, S - 20, 50); g.clip(); g.fillStyle = '#1a181e'; g.fillRect(x, y + 180, S, 50); g.fillStyle = '#eba51e'; for (let k = -2; k < 10; k++) { g.beginPath(); g.moveTo(x + k * 34, y + 230); g.lineTo(x + 18 + k * 34, y + 230); g.lineTo(x + 46 + k * 34, y + 180); g.lineTo(x + 28 + k * 34, y + 180); g.closePath(); g.fill(); } g.restore(); edge(x, y, 'rgba(255,255,255,.5)', 'rgba(60,56,64,.9)'); }
  yield; { const [x, y] = plate(CHT.PWIN, '#4a4550', 72); bar(CHT.PWIN, x + 40, y + 60, S - 80, S - 120, '#ff3ad8', '#ffc8f4'); edge(x, y); }
  yield; { const [x, y] = plate(CHT.CWIN, '#4a4550', 72); bar(CHT.CWIN, x + 70, y + 90, S - 140, 70, '#19e6ff', '#d8fcff'); edge(x, y); }
  yield; { const [x, y] = plate(CHT.BIGVENT, '#4a4550', 72); g.fillStyle = '#100e14'; g.fillRect(x + 50, y + 70, S - 100, 110); g.fillStyle = '#5a5662'; for (let k = 0; k < 8; k++) g.fillRect(x + 56, y + 78 + k * 13, S - 112, 5); edge(x, y); }
  yield; { const [x, y] = at(CHT.DECK); metal(CHT.DECK, '#2e2b34', 52); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y + k * 64 + 2); g.lineTo(x + S, y + k * 64 + 2); g.stroke(); } edge(x, y); }
  // segmented conduits (u runs ALONG the tube): dark ribs; the P / C ones have lit sections between dark collars
  yield; for (const [i, col] of [[CHT.SEGD, null], [CHT.SEGP, '#ff2bd6'], [CHT.SEGC, '#19e6ff']]) { const [x, y] = at(i); metal(i, '#3c3842', 64); rust(x, y, 4); /* (his: 'the tubes look flat -- use the deck cubes' worn gunmetal') the DGREY tile's paint (the pods' sides) under the ribs */
    for (let k = 0; k < 8; k++) { const sx = x + k * 32; if (col && k % 3 === 1) { g.fillStyle = col; g.fillRect(sx, y, 32, S); glowE(i, c => { c.fillStyle = col; c.fillRect(k * 32, 0, 32, S); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(k * 32, S * .35, 32, S * .3); }); }
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(sx, y, 3, S); g.fillStyle = 'rgba(160,156,170,.25)'; g.fillRect(sx + 3, y, 2, S); }
    for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(200,196,206,.5)'; g.fillRect(x + R() * S, y + R() * S, 1 + R() * 3, 1); } /* scuffs */
    const gr = g.createLinearGradient(0, y, 0, y + S); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.4, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(x, y, S, S); }
  yield; { const [x, y] = at(CHT.ORNG); g.fillStyle = '#d98a1c'; g.fillRect(x, y, S, S); noise(x, y, S, S, 800, .3, 140); rust(x, y, 4); for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(50,40,30,.7)'; g.fillRect(x + R() * S, y + R() * S, 2 + R() * 6, 1 + R() * 3); } edge(x, y, 'rgba(255,220,150,.4)', 'rgba(60,50,40,.8)'); }

  // ---- (console_kiosk, fluid_tank) the kiosk's pillar face, its screen + key deck, a vertical pink bar, the tank's fluid (bunny 03 inside) + base panel
  yield; { const [x, y] = plate(CHT.KPIL, '#8c8692', 132); bar(CHT.KPIL, x + 40, y + 20, 40, 120, '#ff2bd6', '#ffd2f6'); g.fillStyle = '#ff3ad8'; chbBunny(g, x + 170, y + 120, 56); g.font = '900 42px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('03', x + 170, y + 205); g.textAlign = 'left';
    glowE(CHT.KPIL, c => { c.fillStyle = '#c0209e'; chbBunny(c, 170, 120, 56); c.font = '900 42px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('03', 170, 205); }); edge(x, y, 'rgba(255,255,255,.5)', 'rgba(60,56,64,.9)'); }
  yield; { const [x, y] = plate(CHT.PVERT, '#4a4550', 72); bar(CHT.PVERT, x + 96, y + 40, 64, S - 80, '#ff2bd6', '#ffd2f6'); slots(x + 100, y + S - 30, 1, 56); edge(x, y); }
  yield; { const [x, y] = plate(CHT.TANKB, '#7a7086', 116); g.save(); g.beginPath(); g.rect(x + 40, y + 170, S - 80, 50); g.clip(); g.fillStyle = '#1a181e'; g.fillRect(x, y + 170, S, 50); g.fillStyle = '#eba51e'; for (let k = -2; k < 9; k++) { g.beginPath(); g.moveTo(x + 40 + k * 34, y + 220); g.lineTo(x + 58 + k * 34, y + 220); g.lineTo(x + 84 + k * 34, y + 170); g.lineTo(x + 66 + k * 34, y + 170); g.closePath(); g.fill(); } g.restore(); g.fillStyle = '#e08a1e'; g.beginPath(); g.arc(x + S - 50, y + 60, 6, 0, 7); g.fill(); edge(x, y); }
  yield; { const [x, y] = at(CHT.TANKF); const f = (c, ox, oy, hi) => { const gr = c.createLinearGradient(0, oy, 0, oy + S); gr.addColorStop(0, hi ? '#bbb' : '#8ff4ff'); gr.addColorStop(.5, hi ? '#777' : '#2cc8e0'); gr.addColorStop(1, hi ? '#ccc' : '#9ff6ff'); c.fillStyle = gr; c.fillRect(ox, oy, S, S);
      c.fillStyle = hi ? '#fff' : '#d8fdff'; chbBunny(c, ox + S / 2, oy + 86, 60); c.font = '900 40px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('03', ox + S / 2, oy + 168); c.textAlign = 'left';
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(ox + 100 + k * 20, oy + 206); c.lineTo(ox + 112 + k * 20, oy + 206); c.lineTo(ox + 124 + k * 20, oy + 190); c.lineTo(ox + 112 + k * 20, oy + 190); c.closePath(); c.fill(); }
      for (let k = 0; k < 14; k++) { c.strokeStyle = hi ? 'rgba(255,255,255,.8)' : 'rgba(220,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(ox + 20 + (k * 71) % (S - 40), oy + 20 + (k * 113) % (S - 40), 3 + k % 4, 0, 7); c.stroke(); } };
    f(g, x, y, false); glowE(CHT.TANKF, c => f(c, 0, 0, true)); }
  yield; { const [x, y] = at(CHT.KSCR); const ui = (c, ox, oy) => { c.strokeStyle = '#3ff0ff'; c.lineWidth = 2; c.strokeRect(ox + 22, oy + 22, S - 44, S - 44); c.fillStyle = '#3ff0ff'; c.fillRect(ox + 120, oy + 20, 120, 4);
      c.lineWidth = 2; c.beginPath(); c.ellipse(ox + 52, oy + 60, 9, 11, 0, 0, 7); c.moveTo(ox + 40, oy + 76); c.lineTo(ox + 64, oy + 76); c.lineTo(ox + 70, oy + 140); c.lineTo(ox + 62, oy + 220); c.moveTo(ox + 40, oy + 76); c.lineTo(ox + 34, oy + 140); c.lineTo(ox + 42, oy + 220); c.stroke();
      for (let k = 0; k < 4; k++) c.fillRect(ox + 100, oy + 50 + k * 16, 70 - k * 10, 6); c.strokeRect(ox + 178, oy + 40, 66, 70); chbBunny(c, ox + 202, oy + 78, 28); c.font = '900 16px system-ui, sans-serif'; c.fillText('03', ox + 218, oy + 62);
      c.beginPath(); c.arc(ox + 124, oy + 160, 22, 0, 7); c.moveTo(ox + 136, oy + 160); c.arc(ox + 124, oy + 160, 12, 0, 7); c.stroke(); c.strokeRect(ox + 160, oy + 130, 84, 54); c.beginPath(); for (let k = 0; k <= 40; k++) { const px = ox + 164 + k * 2, py = oy + 158 + (k % 9 === 4 ? -14 : k % 9 === 5 ? 10 : Math.sin(k) * 2); k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      c.fillRect(ox + 100, oy + 210, 144, 5); };
    g.fillStyle = '#8c8692'; g.fillRect(x, y, S, S); g.fillStyle = '#0a1e26'; g.fillRect(x + 16, y + 16, S - 32, S - 32); ui(g, x, y); edge(x, y, 'rgba(255,255,255,.5)', 'rgba(60,56,64,.9)'); glowE(CHT.KSCR, c => { c.fillStyle = '#06343c'; c.fillRect(0, 0, S, S); ui(c, 0, 0); }); }
  yield; { const [x, y] = plate(CHT.KDECK, '#8c8692', 132); for (const k of [0, 1]) bar(CHT.KDECK, x + 22, y + 90 + k * 40, 50, 22, '#ff2bd6', '#ffd2f6'); g.fillStyle = '#16141a'; g.fillRect(x + 92, y + 84, 70, 74); bar(CHT.KDECK, x + 102, y + 112, 50, 18, '#ff2bd6', '#ffd2f6');
    g.fillStyle = '#16141a'; g.fillRect(x + 172, y + 84, 70, 74); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { g.fillStyle = a === 3 && b > 0 ? '#eba51e' : '#d8d2dc'; g.fillRect(x + 178 + a * 16, y + 92 + b * 21, 12, 15); } edge(x, y, 'rgba(255,255,255,.5)', 'rgba(60,56,64,.9)'); }

  // ---- (kit_vents_ducts, kit_glass_tubes, crate_rail) the purple-grey family: plain plate, plate + pink bar, louvre, fan, mesh, bunny 03 panel, double /
  // triple fan panels (drawn squashed so the 2:1 / 3:1 faces come out round), the crate's front + side, a hazard band
  const P0 = '#6e6078', P1 = 112, pinkB = (i, x, y, w, h) => bar(i, x, y, w, h, '#ff2bd6', '#ffd2f6');
  const fan = (c, cx, cy, rx, ry, hub) => { c.save(); c.translate(cx, cy); c.scale(rx / 100, ry / 100); c.fillStyle = '#16121a'; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.fill(); c.fillStyle = '#5a4e64'; for (let k = 0; k < 5; k++) { c.save(); c.rotate(k * 1.2566); c.beginPath(); c.ellipse(48, 10, 46, 20, .5, 0, 7); c.fill(); c.restore(); }
    c.strokeStyle = '#3a3044'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 96, 0, 7); c.stroke(); c.fillStyle = hub; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.restore(); };
  yield; { const [x, y] = plate(CHT.PURP, P0, P1); edge(x, y); }
  yield; { const [x, y] = plate(CHT.PURPBAR, P0, P1); pinkB(CHT.PURPBAR, x + 50, y + S / 2 - 34, S - 100, 68); edge(x, y); }
  yield; { const [x, y] = plate(CHT.PHAZP, P0, P1); g.save(); g.beginPath(); g.rect(x + 20, y + 170, S - 40, 46); g.clip(); g.fillStyle = '#1a161e'; g.fillRect(x, y + 170, S, 46); g.fillStyle = '#eba51e'; for (let k = -2; k < 10; k++) { g.beginPath(); g.moveTo(x + k * 32, y + 216); g.lineTo(x + 16 + k * 32, y + 216); g.lineTo(x + 40 + k * 32, y + 170); g.lineTo(x + 24 + k * 32, y + 170); g.closePath(); g.fill(); } g.restore(); edge(x, y); }
  yield; { const [x, y] = plate(CHT.VLOUV, P0, P1); g.fillStyle = '#120e16'; g.fillRect(x + 30, y + 48, S - 60, S - 96); for (let k = 0; k < 6; k++) { g.fillStyle = '#5a4e64'; g.fillRect(x + 34, y + 56 + k * 26, S - 68, 12); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 34, y + 56 + k * 26, S - 68, 3); }
    pinkB(CHT.VLOUV, x + 80, y + 20, S - 160, 14); pinkB(CHT.VLOUV, x + 80, y + S - 34, S - 160, 14); edge(x, y); }
  yield; { const [x, y] = plate(CHT.VFAN, P0, P1); fan(g, x + S / 2, y + S / 2, 100, 100, '#ff3ad8'); glowE(CHT.VFAN, c => { c.fillStyle = '#ff3ad8'; c.beginPath(); c.arc(S / 2, S / 2, 18, 0, 7); c.fill(); }); edge(x, y); }
  yield; { const [x, y] = plate(CHT.VMESH, P0, P1); g.fillStyle = '#120e16'; g.fillRect(x + 36, y + 36, S - 72, S - 72); g.strokeStyle = '#5a4e64'; g.lineWidth = 3; g.save(); g.beginPath(); g.rect(x + 36, y + 36, S - 72, S - 72); g.clip(); for (let k = -10; k < 20; k++) { g.beginPath(); g.moveTo(x + k * 16, y); g.lineTo(x + k * 16 + S, y + S); g.stroke(); g.beginPath(); g.moveTo(x + k * 16 + S, y); g.lineTo(x + k * 16, y + S); g.stroke(); } g.restore(); edge(x, y); }
  yield; { const [x, y] = plate(CHT.V03, P0, P1); g.fillStyle = '#2a2230'; g.fillRect(x + 36, y + 30, S - 72, S - 90); g.fillStyle = '#ff3ad8'; chbBunny(g, x + S / 2, y + 90, 64); g.font = '900 48px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('03', x + S / 2, y + 170); g.textAlign = 'left';
    glowE(CHT.V03, c => { c.fillStyle = '#d02aae'; chbBunny(c, S / 2, 90, 64); c.font = '900 48px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('03', S / 2, 170); }); g.fillStyle = '#eba51e'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 70 + k * 26, y + S - 30); g.lineTo(x + 84 + k * 26, y + S - 30); g.lineTo(x + 100 + k * 26, y + S - 52); g.lineTo(x + 86 + k * 26, y + S - 52); g.closePath(); g.fill(); } edge(x, y); }
  yield; for (const [i, n] of [[CHT.VFAN2, 2], [CHT.VFAN3, 3]]) { const [x, y] = plate(i, P0, P1); for (let k = 0; k < n; k++) { const cx = x + S * (k + .5) / n; fan(g, cx, y + S / 2, 86 / n, 86, '#ff3ad8'); glowE(i, c => { c.fillStyle = '#ff3ad8'; c.beginPath(); c.ellipse(cx - x, S / 2, 16 / n, 16, 0, 0, 7); c.fill(); }); } pinkB(i, x + 70, y + 12, S - 140, 12); pinkB(i, x + 70, y + S - 24, S - 140, 12); edge(x, y); }
  yield; { const [x, y] = plate(CHT.CRATEF, P0, P1); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.strokeRect(x + 40, y + 40, 150, 130); pinkB(CHT.CRATEF, x + 50, y + 140, 70, 18); for (const lx of [36, 200]) { g.fillStyle = '#1a161e'; g.fillRect(x + lx, y + 8, 22, 28); g.fillStyle = '#e08a1e'; g.fillRect(x + lx + 4, y + 18, 14, 14); }
    g.save(); g.beginPath(); g.rect(x + 120, y + 200, 120, 36); g.clip(); g.fillStyle = '#1a161e'; g.fillRect(x + 120, y + 200, 120, 36); g.fillStyle = '#eba51e'; for (let k = -1; k < 6; k++) { g.beginPath(); g.moveTo(x + 120 + k * 28, y + 236); g.lineTo(x + 134 + k * 28, y + 236); g.lineTo(x + 152 + k * 28, y + 200); g.lineTo(x + 138 + k * 28, y + 200); g.closePath(); g.fill(); } g.restore(); g.fillStyle = '#16121a'; g.fillRect(x + 20, y + 205, 80, 40); edge(x, y); }
  yield; { const [x, y] = plate(CHT.CRATES, P0, P1); g.fillStyle = '#1a161e'; g.fillRect(x + 50, y + 40, 130, 54); pinkB(CHT.CRATES, x + 60, y + 48, 110, 12); slots(x + 80, y + 150, 4, 90); pinkB(CHT.CRATES, x + 210, y + 120, 12, 70); edge(x, y); }
  const map = new THREE.CanvasTexture(cv), emi = new THREE.CanvasTexture(ev); for (const t of [map, emi]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
  CHB.atlas = { map, emi, cv, ev }; }
// UVs: a 0..1 face into the tile (2 texel inset so the mips bleed less)
function chbTileUV(geo, tile, a = 0, b = geo.attributes.uv.count, rot = false) { const uv = geo.attributes.uv, su = .125, sv = 1 / 6, pu = 2 / 2048, pv = 2 / 1536, u0 = (tile % 8) * su, v0 = 1 - (Math.floor(tile / 8) + 1) * sv;
  for (let i = a; i < b; i++) { let u = uv.getX(i), v = uv.getY(i); if (rot) [u, v] = [v, u]; uv.setXY(i, u0 + pu + u * (su - 2 * pu), v0 + pv + v * (sv - 2 * pv)); } return geo; }
// the per-vertex extras every hard-surface geometry carries: aGlow (emissive tint), aPulse (0 = steady, else a phase), aSway + aPh (cables)
function chbAttr(geo, glow = [1, 1, 1], pulse = 0, sway = null, ph = 0) { const n = geo.attributes.position.count, G = new Float32Array(n * 3), P = new Float32Array(n).fill(pulse), W = new Float32Array(n), H = new Float32Array(n).fill(ph);
  for (let i = 0; i < n; i++) { G[i * 3] = glow[0]; G[i * 3 + 1] = glow[1]; G[i * 3 + 2] = glow[2]; if (sway) W[i] = sway(i); }
  geo.setAttribute('aGlow', new THREE.BufferAttribute(G, 3)); geo.setAttribute('aPulse', new THREE.BufferAttribute(P, 1)); geo.setAttribute('aSway', new THREE.BufferAttribute(W, 1)); geo.setAttribute('aPh', new THREE.BufferAttribute(H, 1)); geo.setAttribute('aOrb', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.clearGroups(); return geo; }
// ORBIT: the piece circles the chamber's axis at `sp` rad/s, in the vertex shader (no CPU, no extra draw) -- the emitter pods + light segments round the beam
function chbOrb(geo, sp) { geo.attributes.aOrb.array.fill(sp); return geo; }
const CHGL = { pink: [4, .55, 3.4], pinkS: [2.6, .5, 2.2], cyan: [.6, 3.2, 4], cyanS: [.45, 2.2, 2.8], white: [1, 1, 1], warm: [3, 2.2, 1.2], off: [0, 0, 0] };
// a box, a tile per face: t = number | { s (sides), t (top), b (bottom), f (front +z), k (back -z), l (-x), r (+x) }; glow + pulse for the whole box
function chbBox(w, h, d, t, glow, pulse = 0) { const geo = new THREE.BoxGeometry(w, h, d), T = typeof t === 'number' ? { s: t } : t, s = T.s ?? CHT.GUN;
  [T.r ?? s, T.l ?? s, T.t ?? s, T.b ?? s, T.f ?? s, T.k ?? s].forEach((tile, f) => chbTileUV(geo, tile, f * 4, f * 4 + 4)); return chbAttr(geo, glow || CHGL.white, pulse); }
// a CHAMFERED BLOCK (the close-ups' block rhythm): a front profile -- bottom width w, top width w - 2 * lean, the top corners chamfered c -- extruded d deep
// with a c bevel all round, so every edge is cut; UVs per face by its normal (front +z / back / sides / top / bottom), each face one whole tile
function chbChamfer(w, h, d, t, o = {}) { if (typeof t === 'object') o = Object.assign({}, t, o); const c = o.c ?? Math.min(.06, w * .12, h * .2), lean = o.lean || 0, sh = new THREE.Shape(), x0 = w / 2 - c, x1 = w / 2 - lean - c, y0 = c * .5, y1 = h - c, cc = Math.min(c * 1.4, (x1 + x0) * .2);
  sh.moveTo(-x0, y0); sh.lineTo(x0, y0); sh.lineTo(x1, y1 - cc); sh.lineTo(x1 - cc, y1); sh.lineTo(-x1 + cc, y1); sh.lineTo(-x1, y1 - cc); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.01, d - 2 * c), bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, curveSegments: 1 }); geo.translate(0, 0, -(d - 2 * c) / 2);
  if (o.tz) geo.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, o.tz, 0, 0)); /* lean back (the ring's sloped faces) */
  chbNormUV(geo, t); return chbAttr(geo, o.glow || CHGL.white, o.pulse || 0); }
function chbNormUV(geo, t) { const T = typeof t === 'number' ? { s: t } : t, s = T.s ?? CHT.GUN, P = geo.attributes.position, N = geo.attributes.normal, uv = geo.attributes.uv; geo.computeBoundingBox(); const B = geo.boundingBox, sz = B.getSize(new THREE.Vector3());
  for (let f = 0; f < P.count; f += 3) { let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { nx += N.getX(f + k); ny += N.getY(f + k); nz += N.getZ(f + k); }
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), tile = ay > ax && ay > az ? (ny > 0 ? T.t ?? s : T.b ?? s) : az >= ax ? (nz > 0 ? T.f ?? s : T.k ?? s) : (nx > 0 ? T.r ?? s : T.l ?? s);
    for (let k = 0; k < 3; k++) { const i = f + k, px = (P.getX(i) - B.min.x) / sz.x, py = (P.getY(i) - B.min.y) / sz.y, pz = (P.getZ(i) - B.min.z) / sz.z; let u, v;
      if (ay > ax && ay > az) { u = px; v = 1 - pz; } else if (az >= ax) { u = nz > 0 ? px : 1 - px; v = py; } else { u = nx > 0 ? 1 - pz : pz; v = py; } uv.setXY(i, u, v); }
    chbTileUV(geo, tile, f, f + 3); } return geo; }
// a lathe band (one face of a stepped profile, hard edges): r0,y0 -> r1,y1 walked so the face looks OUT (up the outside, inward across a top), cut into n
// tiles round (each segment shows one whole tile), sub facets per tile
function chbBand(r0, y0, r1, y1, n, tile, o = {}) { const out = [], sub = o.sub || Math.max(1, Math.round((CHB.q === 'LO' ? 32 : 64) / n)), a0 = o.a0 || 0, span = o.span || Math.PI * 2;
  for (let k = 0; k < n; k++) { const geo = new THREE.LatheGeometry([new THREE.Vector2(r0, y0), new THREE.Vector2(r1, y1)], sub, a0 + k * span / n, span / n); chbTileUV(geo, Array.isArray(tile) ? tile[k % tile.length] : tile);
    out.push(chbAttr(geo, o.glow ? (Array.isArray(o.glow[0]) ? o.glow[k % o.glow.length] : o.glow) : CHGL.white, o.pulse ? o.pulse + k * .07 : 0)); } return out; }
function chbAt(geo, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)); geo.applyMatrix4(m); return geo; }
// a hanging hose: A -> B sagging `sag` m below the straight line (a U for a big sag), r thick, collars near the ends (+ every `every` of the length);
// aSway = how free that point is (0 at the ends, 1 mid) -- the shader swings it. glow: a lit conduit (the GLOW tile tinted)
function chbCable(A, B, o = {}) { const sag = o.sag ?? .6, r = o.r || .045, n = o.n || (CHB.q === 'LO' ? 14 : 26), ph = o.ph ?? Math.random() * 6.283, pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3().lerpVectors(A, B, t).add(new THREE.Vector3(0, -sag * Math.sin(Math.PI * t) * (o.flat ? Math.min(1, Math.sin(Math.PI * t) * 3) : 1), 0)).add(o.bow ? o.bow.clone().multiplyScalar(Math.sin(Math.PI * t)) : new THREE.Vector3())); }
  const cur = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(cur, n, r, o.rad || 6, false), out = [];
  const sw = t => Math.pow(Math.sin(Math.PI * t), 1.3) * (o.sway ?? 1);
  chbTileUV(tube, o.tile ?? (o.glow ? CHT.GLOW : CHT.HOSE)); out.push(chbAttr(tube, o.glow || CHGL.white, o.glow || o.tile ? (o.pulse || 0) : 0, i => sw(Math.floor(i / ((o.rad || 6) + 1)) / n), ph));
  const cols = o.collars || [.05, .95]; for (const t of cols) { const p = cur.getPointAt(t), tg = cur.getTangentAt(t), c = new THREE.CylinderGeometry(r * 1.45, r * 1.45, r * 3.2, 10, 1, true); chbTileUV(c, o.ctile ?? CHT.GUN);
    c.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg), new THREE.Vector3(1, 1, 1))); const s = sw(t); out.push(chbAttr(c, CHGL.white, 0, () => s, ph)); }
  return out; }
// a bent rail (the yellow guard rails): a polyline with rounded corners, a tube along it
function chbRail(P, r = .035, tile = CHT.YEL) { const pts = []; for (let i = 0; i < P.length; i++) { const p = new THREE.Vector3(...P[i]); if (i && i < P.length - 1) { const a = new THREE.Vector3(...P[i - 1]), b = new THREE.Vector3(...P[i + 1]), ra = .12;
      pts.push(p.clone().add(a.clone().sub(p).setLength(ra)), p.clone().lerp(a.clone().add(b).multiplyScalar(.5), .04), p.clone().add(b.clone().sub(p).setLength(ra))); } else pts.push(p); }
  let len = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]); const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .08), Math.max(6, Math.round(len * (CHB.q === 'LO' ? 8 : 14))), r, CHB.q === 'LO' ? 6 : 8, false); chbTileUV(tube, tile); return chbAttr(tube); }
// ---- THE DECALS (his decals_sheet_1: "CYBER-LAB DECALS 1/3"): their own 1024 x 1536 canvas, auto-packed rows of 128; clean painted marks (a little
// wear knocked out of them), white / pink / cyan / hazard yellow. ONE alpha-cut mesh for every decal in the room (the hard-surface shader: aGlow lights the
// glowing ones, 0 = paint only). CHB.decal(acc, id, x, y, z, ry, w, o) places one; ids: CHDC.
const CHDC = {}; const CHDP = '#ff2bd6', CHDW = '#ecebf2', CHDCY = '#19e6ff', CHDY = '#f0b020';
function chbDecalTex() { if (CHB.decTex) return CHB.decTex; const G = chbDecalGen(); while (!G.next().done); return CHB.decTex; }
function* chbDecalGen() { if (CHB.decTex) return; const W = 1024, Hh = 1536, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d'); g.clearRect(0, 0, W, Hh);
  let cx = 0, cy = 0; const R = chbRng(31), add = (id, w, f) => { if (cx + w > W) { cx = 0; cy += 128; } g.save(); g.beginPath(); g.rect(cx, cy, w, 128); g.clip(); g.translate(cx, cy); f(w, 128); g.restore(); CHDC[id] = [cx / W, 1 - (cy + 128) / Hh, w / W, 128 / Hh, w / 128]; cx += w; };
  const font = (sz, it = true) => `${it ? 'italic ' : ''}900 ${sz}px system-ui, sans-serif`, txt = (t, x, y, sz, c, al = 'center', it = true) => { g.font = font(sz, it); g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const chev = (x, y, s, c, fill = true) => { g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .55, y - s); g.lineTo(x + s * 1.35, y); g.lineTo(x + s * .55, y + s); g.lineTo(x, y + s); g.lineTo(x + s * .8, y); g.closePath(); if (fill) { g.fillStyle = c; g.fill(); } else { g.strokeStyle = c; g.lineWidth = 7; g.stroke(); } };
  const stripes = (w, h, c, step = 32, bg = null) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = c; for (let x = -h; x < w + h; x += step) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + step / 2, h); g.lineTo(x + step / 2 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); } };
  const pill = (w, h, t, c, fillC = 'rgba(20,16,24,.85)', sz = 46) => { const r = 34, x0 = 10, y0 = 24, x1 = w - 10, y1 = h - 24; g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath(); if (fillC) { g.fillStyle = fillC; g.fill(); } g.strokeStyle = c; g.lineWidth = 7; g.stroke(); txt(t, w / 2, h / 2 + 2, sz, c, 'center', false); };
  const tri = (cx0, cy0, s, c, glyph) => { g.beginPath(); g.moveTo(cx0, cy0 - s); g.lineTo(cx0 + s * 1.1, cy0 + s * .8); g.lineTo(cx0 - s * 1.1, cy0 + s * .8); g.closePath(); g.strokeStyle = c; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke(); g.fillStyle = c; glyph(cx0, cy0 + s * .2); };
  const corners = (w, h, c, m = 18, L = 34) => { g.strokeStyle = c; g.lineWidth = 9; for (const [x, y, dx, dy] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * L); g.lineTo(x, y); g.lineTo(x + dx * L, y); g.stroke(); } };
  yield; for (let k = 1; k <= 10; k++) add(String(k).padStart(2, '0'), 128, (w, h) => txt(String(k).padStart(2, '0'), w / 2, h / 2 + 4, 92, k === 3 ? CHDP : CHDW, 'center', false));
  yield; add('unit03', 384, (w, h) => { g.font = font(70); const a1 = g.measureText('UNIT-').width, a2 = g.measureText('03').width, x0 = (w - a1 - a2) / 2; txt('UNIT-', x0, h / 2 + 4, 70, CHDW, 'left'); txt('03', x0 + a1, h / 2 + 4, 70, CHDP, 'left'); });
  yield; add('bunny', 128, () => { g.fillStyle = CHDP; chbBunny(g, 64, 70, 84); g.fillStyle = '#2a0a22'; g.beginPath(); g.arc(52, 80, 5, 0, 7); g.arc(76, 80, 5, 0, 7); g.fill(); });
  yield; add('tri', 128, () => { g.strokeStyle = CHDP; g.lineWidth = 10; g.beginPath(); g.moveTo(16, 26); g.lineTo(112, 26); g.lineTo(64, 112); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(40, 40); g.lineTo(88, 40); g.lineTo(64, 86); g.closePath(); g.stroke(); });
  yield; add('hex', 128, () => { g.fillStyle = CHDP; const hx = (x, y) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(x + Math.cos(a) * 25, y + Math.sin(a) * 25); } g.closePath(); g.fill(); }; hx(64, 40); hx(40, 84); hx(88, 84); });
  yield; add('atom', 128, () => { g.strokeStyle = CHDW; g.lineWidth = 5; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(64, 64, 52, 18, k * Math.PI / 3, 0, 7); g.stroke(); } g.fillStyle = CHDP; g.beginPath(); g.arc(64, 64, 10, 0, 7); g.fill(); });
  yield; add('chev3', 128, () => { g.fillStyle = CHDP; for (let k = 0; k < 3; k++) { const y = 18 + k * 30; g.beginPath(); g.moveTo(22, y); g.lineTo(64, y + 30); g.lineTo(106, y); g.lineTo(106, y + 20); g.lineTo(64, y + 50); g.lineTo(22, y + 20); g.closePath(); g.fill(); } });
  yield; add('power', 128, () => { g.strokeStyle = CHDP; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(64, 70, 38, -Math.PI * .32, Math.PI * 1.32); g.stroke(); g.beginPath(); g.moveTo(64, 18); g.lineTo(64, 66); g.stroke(); });
  yield; add('ringdots', 128, () => { g.strokeStyle = CHDW; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.stroke(); g.setLineDash([14, 8]); g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.stroke(); g.setLineDash([]); });
  yield; add('reticle', 128, () => { g.strokeStyle = CHDW; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 38, 0, 7); g.moveTo(64, 10); g.lineTo(64, 118); g.moveTo(10, 64); g.lineTo(118, 64); g.stroke(); g.fillStyle = CHDP; g.beginPath(); g.arc(64, 64, 7, 0, 7); g.fill(); });
  yield; add('target', 128, () => { g.strokeStyle = CHDP; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 24, 0, 7); g.stroke(); g.fillStyle = CHDP; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); });
  yield; add('radiation', 128, () => { g.strokeStyle = CHDP; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = CHDP; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 - Math.PI / 2; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 40, a - .5, a + .5); g.closePath(); g.fill(); } g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(64, 64, 13, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = CHDP; g.beginPath(); g.arc(64, 64, 8, 0, 7); g.fill(); });
  yield; add('gear', 128, () => { g.fillStyle = CHDP; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? 40 : 52; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(64, 64, 18, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; });
  yield; for (const [id, c, fill] of [['chevP', CHDP, true], ['chevW', CHDW, true], ['chevC', CHDCY, true], ['chevO', CHDP, false]]) add(id, 256, () => { for (let k = 0; k < 3; k++) chev(20 + k * 70, 64, 40, c, fill); });
  yield; add('arrowL', 128, () => { g.strokeStyle = CHDCY; g.lineWidth = 9; g.lineJoin = 'round'; for (const x of [80, 108]) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x - 56, 64); g.lineTo(x, 108); g.stroke(); } });
  yield; add('triC', 128, () => { g.strokeStyle = CHDCY; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, 18); g.lineTo(104, 64); g.lineTo(30, 110); g.closePath(); g.stroke(); });
  yield; add('triP', 128, () => { g.fillStyle = CHDP; g.beginPath(); g.moveTo(30, 18); g.lineTo(108, 64); g.lineTo(30, 110); g.closePath(); g.fill(); });
  yield; add('bracketL', 128, () => { g.strokeStyle = CHDW; g.lineWidth = 14; g.beginPath(); g.moveTo(92, 22); g.lineTo(40, 22); g.lineTo(40, 106); g.lineTo(92, 106); g.stroke(); });
  yield; add('bracketR', 128, () => { g.strokeStyle = CHDW; g.lineWidth = 14; g.beginPath(); g.moveTo(36, 22); g.lineTo(88, 22); g.lineTo(88, 106); g.lineTo(36, 106); g.stroke(); });
  yield; add('tape', 256, (w, h) => { g.save(); g.beginPath(); g.rect(0, 36, w, 56); g.clip(); stripes(w, h, CHDY, 44); g.restore(); });
  const sign = (id, glyph) => add(id, 128, () => tri(64, 64, 46, CHDY, glyph));
  yield; sign('signWarn', (x, y) => { g.fillRect(x - 5, y - 26, 10, 26); g.beginPath(); g.arc(x, y + 12, 6, 0, 7); g.fill(); });
  yield; sign('signVolt', (x, y) => { g.beginPath(); g.moveTo(x + 6, y - 30); g.lineTo(x - 12, y + 2); g.lineTo(x + 2, y + 2); g.lineTo(x - 6, y + 26); g.lineTo(x + 14, y - 6); g.lineTo(x, y - 6); g.closePath(); g.fill(); });
  yield; sign('signRad', (x, y) => { for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 - Math.PI / 2; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 22, a - .5, a + .5); g.closePath(); g.fill(); } });
  yield; sign('signBio', (x, y) => { g.lineWidth = 6; g.strokeStyle = CHDY; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 12, 0, 7); g.stroke(); } });
  yield; sign('signFire', (x, y) => { g.beginPath(); g.moveTo(x, y - 26); g.quadraticCurveTo(x + 22, y, x + 12, y + 20); g.quadraticCurveTo(x, y + 26, x - 12, y + 20); g.quadraticCurveTo(x - 20, y, x, y - 26); g.fill(); });
  yield; add('caution', 256, (w, h) => pill(w, h, 'CAUTION', '#1a1206', CHDY, 46)); add('warning', 256, (w, h) => pill(w, h, 'WARNING', '#1a0614', CHDP, 46)); add('danger', 256, (w, h) => pill(w, h, 'DANGER', CHDP, 'rgba(30,8,24,.9)', 46));
  yield; for (const [id, t, c] of [['access', 'ACCESS', CHDW], ['maint', 'MAINT.', CHDW], ['service', 'SERVICE', CHDW], ['pwr', 'PWR', CHDW], ['coolant', 'COOLANT', CHDW], ['data', 'DATA', CHDW], ['override', 'OVERRIDE', CHDP], ['lock', 'LOCK', CHDP], ['restricted', 'RESTRICTED', CHDP]]) add(id, 256, (w, h) => pill(w, h, t, c, c === CHDP ? null : 'rgba(20,16,24,.85)', t.length > 8 ? 34 : 42));
  yield; add('stripeP', 256, (w, h) => { g.save(); g.beginPath(); g.rect(0, 30, w, 68); g.clip(); stripes(w, h, CHDP, 46); g.restore(); });
  yield; add('plate', 256, (w, h) => { g.fillStyle = '#9a96a2'; g.beginPath(); g.moveTo(24, 22); g.lineTo(w - 10, 22); g.lineTo(w - 10, h - 22); g.lineTo(10, h - 22); g.lineTo(10, 36); g.closePath(); g.fill(); for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .12})`; g.fillRect(R() * w, 22 + R() * (h - 44), 2, 1); }
    g.save(); g.beginPath(); g.rect(120, 40, 120, 48); g.clip(); stripes(w, h, CHDP, 40); g.restore(); g.fillStyle = '#4a4652'; for (const [x, y] of [[26, 34], [w - 22, 34], [22, h - 34], [w - 22, h - 34]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
  yield; add('corners', 128, (w, h) => corners(w, h, CHDW)); add('cornersC', 128, (w, h) => corners(w, h, CHDCY)); add('cross', 128, () => { g.fillStyle = CHDW; g.fillRect(60, 14, 8, 100); g.fillRect(14, 60, 100, 8); }); add('crossP', 128, () => { g.fillStyle = CHDP; g.fillRect(60, 14, 8, 100); g.fillRect(14, 60, 100, 8); g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); });
  // wear: specks knocked out of every mark
  g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 9000; k++) { g.fillStyle = `rgba(0,0,0,${.3 + R() * .7})`; g.fillRect(R() * W, R() * Hh, 1 + R() * 3, 1 + R() * 2); } g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; CHB.decCv = cv; CHB.decTex = t; }
// a decal quad: width w (its height from the decal's aspect, or o.h), at x y z facing +z after ry / rx (o.rx: -PI/2 = flat on the floor), o.glow = emissive tint
CHB.decal = (acc, id, x, y, z, ry = 0, w = .5, o = {}) => { chbDecalTex(); const r = CHDC[id]; if (!r) return; const h = o.h || w / r[4], geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * r[2], r[1] + uv.getY(i) * r[3]); chbAttr(geo, o.glow || [0, 0, 0], o.pulse || 0); chbAt(geo, x, y, z, ry, o.rx || 0, o.rz || 0); (acc.d || (acc.d = [])).push(geo); };
// ---- pipe + cable helpers (the kits): an 8-faced collar (a pink window per face) + its end rings, a glass pipe (collars, glass, the cyan fluid), an
// elbow (glass torus + fluid + collars), a junction hub with arms, a cable junction, an S-bend
function chbCollar(r, y0, h, t = CHT.PURPBAR) { return [...chbBand(r, y0, r, y0 + h, 8, t, { sub: 1 }), ...chbBand(r * .78, y0 + h, r, y0 + h, 8, CHT.PURP, { sub: 1 }), ...chbBand(r, y0, r * .78, y0, 8, CHT.PURP, { sub: 1 })]; }
function chbPipe(L, cap) { const h = [...chbCollar(.22, 0, .16), ...chbCollar(.22, L - .16, .16), ...chbBand(.13, .16, .13, L - .16, 4, CHT.GLOW, { glow: [.06, .55, .7], pulse: .6 })], g = [new THREE.CylinderGeometry(.17, .17, L - .32, 20, 1, true).translate(0, L / 2, 0)];
  chbGlassAttr(g[0], [.3, .85, 1.0], .8); if (cap) { h.push(...chbBand(.24, L, .24, L + .1, 8, CHT.PURP, { sub: 1 }), ...chbBand(.24, L + .1, 0, L + .1, 4, CHT.PURP)); h.push(chbRail([[-.1, L + .1, 0], [-.1, L + .24, 0], [.1, L + .24, 0], [.1, L + .1, 0]], .03, CHT.PURP)); } return { h, g }; }
function chbElbow(arc) { const R = .42, fl = new THREE.TorusGeometry(R, .13, 8, 14, arc), gl = new THREE.TorusGeometry(R, .17, 12, 16, arc); chbTileUV(fl, CHT.GLOW); chbGlassAttr(gl, [.3, .85, 1.0], .9);
  const h = [chbAttr(fl, [.06, .55, .7], .6), ...chbCollar(.22, -.16, .16).map(c => c.translate(R, 0, 0)), ...chbCollar(.22, 0, .16).map(c => c.translate(R, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(arc)))];
  return { h, g: [gl] }; }
function chbJunction(dirs) { const h = [chbChamfer(.4, .4, .38, { s: CHT.GLOW, f: CHT.GLOW, c: .06 }, { glow: [.06, .55, .7] }).translate(0, -.2, 0)], g = [];
  for (const d of dirs) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d)), m = new THREE.Matrix4().makeRotationFromQuaternion(q);
    for (const c of chbCollar(.22, .2, .16)) h.push(c.applyMatrix4(m)); const gl = new THREE.CylinderGeometry(.17, .17, .2, 12, 1, true).translate(0, .1, 0).applyMatrix4(m); chbGlassAttr(gl, [.3, .85, 1.0], .8); g.push(gl); } return { h, g }; }
function chbCJunc(dirs) { const c = [chbChamfer(.2, .2, .16, { s: CHT.PURP, c: .03 }).translate(0, -.1, 0)]; for (const [x, y] of dirs) { const L = .26, cy = new THREE.CylinderGeometry(.055, .055, L, 10, 1, true).translate(0, L / 2 + .08, 0); chbTileUV(cy, CHT.SEGP, 0, undefined, true);
    const m = new THREE.Matrix4().makeRotationZ(Math.atan2(-x, y)); c.push(chbAttr(cy.applyMatrix4(m), CHGL.white, .3), ...chbCollar(.08, L + .02, .1, CHT.PURP).map(g => chbAttr(g.applyMatrix4(m)))); } return { c }; }
function chbSBend() { return []; }
// ---- THE KIT: id -> a bundle { h: hard-surface geos, c: cable geos, g: glass geos, k: beam-core geos, o: hologram cards [{ id, w, h, m }] }
const CHKIT = {
  // THE CEILING RING (ceiling_ring_a / _b): a stacked disc of chamfered blocks -- a wide flat top disc, an outer band (light grey + hazard + pink bars),
  // the big middle blocks (light grey with hazard feet either side of a dark VENT panel at the front, pink windows, sloped out), a dark lower drum, the
  // PINK NEON RING under it, a hanging front panel with a cyan window, and the emitter (an orange band, the cyan disc). Y = the lower drum's underside.
  'ring.ceiling': () => { const h = [], Y = CHB.RY, sym = (k, n) => Math.min(k, n - k);
    h.push(...chbBand(3.05, Y + .95, 3.05, Y + 1.12, 20, [CHT.DGREY, CHT.PBAR2, CHT.DGREY, CHT.DGREY, CHT.PBAR2]), ...chbBand(3.05, Y + 1.12, .9, Y + 1.12, 12, CHT.DGREY), ...chbBand(.9, Y + .95, 3.05, Y + .95, 16, CHT.DGREY)); // the top disc
    for (let k = 0; k < 20; k++) { const a = (k + .5) / 20 * Math.PI * 2, m = sym(k, 20); if (m % 3 === 1) h.push(chbAt(chbChamfer(.62, .2, .3, { s: CHT.DGREY, f: CHT.PVENT }), Math.sin(a) * 2.95, Y + 1.12, Math.cos(a) * 2.95, a)); } // rim lumps on top
    for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * Math.PI * 2, m = sym(k, 16), t = [CHT.LGHAZ, CHT.PBAR2, CHT.LGREY, CHT.LGHAZ, CHT.PBAR2, CHT.DGREY, CHT.LGHAZ, CHT.PBAR2, CHT.LGREY][m];
      h.push(chbAt(chbChamfer(1.12, .34, .42, { s: CHT.DGREY, f: t, t: CHT.DGREY }, ), Math.sin(a) * 2.62, Y + .58, Math.cos(a) * 2.62, a)); }                                   // the outer band
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, m = sym(k, 12), f = [CHT.BIGVENT, CHT.LGHAZ, CHT.PWIN, CHT.LGHAZ, CHT.PVENT, CHT.PWIN, CHT.LGREY][m], light = f === CHT.LGHAZ || f === CHT.LGREY, w = m === 0 ? .95 : light ? .9 : .82;
      h.push(chbAt(chbChamfer(w, light ? 1.0 : .78, light ? .74 : .64, { s: light ? CHT.LGREY : CHT.DGREY, f, t: CHT.DGREY, b: CHT.DGREY, tz: light ? .12 : .32, c: .07 }, ), Math.sin(a) * (light ? 2.22 : 2.12), Y + (light ? .3 : .42), Math.cos(a) * (light ? 2.22 : 2.12), a)); } // the big middle blocks
    h.push(...chbBand(1.86, Y - .02, 1.86, Y + .5, 16, [CHT.DGREY, CHT.PVENT, CHT.DGREY, CHT.DGREY]), ...chbBand(.86, Y - .02, 1.86, Y - .02, 16, CHT.DGREY), ...chbBand(1.86, Y + .5, 2.1, Y + .5, 16, CHT.DGREY)); // the lower drum
    { const t = new THREE.TorusGeometry(1.5, .08, 8, CHB.q === 'LO' ? 40 : 72).rotateX(Math.PI / 2).translate(0, Y - .17, 0); chbTileUV(t, CHT.GLOW); h.push(chbAttr(t, CHGL.pink, .02)); }   // the PINK NEON RING
    for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * Math.PI * 2; h.push(chbAt(chbBox(.06, .16, .06, CHT.DGREY), Math.sin(a) * 1.5, Y - .09, Math.cos(a) * 1.42, a)); }
    h.push(chbAt(chbChamfer(.46, .7, .28, { s: CHT.DGREY, f: CHT.CWIN, c: .05 }, ), 0, Y - .3, 1.92), chbAt(chbChamfer(.34, .12, .2, { s: CHT.ORNG }), 0, Y + .44, 2.0));    // the hanging front panel + its orange tab
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .26, b = chbBox(.36, 1.4, .36, { s: CHT.GUN, f: CHT.CYAN }, CHGL.white, .5 + k * .2); h.push(chbAt(b, Math.sin(a) * 1.6, Y + 1.8, Math.cos(a) * 1.6, a)); } // hanger struts up into the dark
    return { h }; },
  'ring.emitter': () => { const h = [], Y = CHB.RY - .4; h.push(...chbBand(.86, Y + .16, .86, Y + .38, 12, [CHT.ORNG, CHT.DGREY]), ...chbBand(.8, Y, .8, Y + .16, 12, CHT.DGREY), ...chbBand(.8, Y + .16, .86, Y + .16, 12, CHT.DGREY));
    h.push(...chbBand(0, Y - .001, .62, Y - .001, 8, CHT.GLOW, { glow: CHGL.cyanS, pulse: .05 }), ...chbBand(.62, Y, .8, Y, 12, CHT.DGREY)); // the cyan disc underneath (a flat disc, never a ball)
    return { h }; },
  // THE PLATFORM (platform_side_* / platform_34_*): a 2-tier round plinth of chamfered blocks on a thin skirt. Base tier: dark panels with recessed PINK
  // BARS, light grey corner blocks, a hazard panel either side, a low pink-bar step at the front. Upper tier: dark vent panels, a pink-bar front, pink
  // sloped buttresses on the diagonals. The deck: dark, a segmented CYAN ring. Two light posts (two dark posts + a chamfered head with a pink panel) and
  // a yellow U rail each side, mirrored.
  'platform': () => { const h = [], D = CHB.DECK, B = .46, sym = (k, n) => Math.min(k, n - k);
    h.push(...chbBand(2.82, 0, 2.82, .06, 16, CHT.DGREY), ...chbBand(2.82, .06, 2.6, .06, 16, CHT.DGREY));                                                                      // the skirt
    { const seq = [[CHT.PVENT, 1.15], [CHT.LGREY, .62], [CHT.PBAR, 1.2], [CHT.PHAZ, 1.0], [CHT.LGREY, .62], [CHT.PBAR, 1.1], [CHT.PVENT, 1.0], [CHT.LGREY, .62], [CHT.PBAR, 1.1]], R0 = 2.28; // the block rhythm (front -> back, mirrored), laid by arc length
      const tot = seq.reduce((t, [, w], i) => t + (i ? w : w / 2), 0), k = Math.PI * R0 / tot; let at = 0;
      seq.forEach(([f, w], i) => { const W = w * k, mid = i ? at + W / 2 : 0, light = f === CHT.LGREY; at = i ? at + W : W / 2;
        for (const sd of i ? [-1, 1] : [1]) { const a = sd * mid / R0; h.push(chbAt(chbChamfer(W - .03, light ? B : B - .02, .7, { s: light ? CHT.LGREY : CHT.DGREY, f, t: light ? CHT.LGREY : CHT.DGREY, tz: light ? -.3 : -.12, c: .04 }), Math.sin(a) * (light ? R0 + .06 : R0), .04, Math.cos(a) * (light ? R0 + .04 : R0), a)); } }); }
    h.push(chbAt(chbChamfer(1.15, .22, .34, { s: CHT.DGREY, f: CHT.PBAR2, t: CHT.DGREY, tz: -.2, c: .04 }), 0, .04, 2.78));                                                          // the low front step
    h.push(...chbBand(2.0, B + .005, 1.7, B + .005, 16, CHT.DGREY));                                                                       // the base tier's top
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, m = sym(k, 12), f = m === 0 ? CHT.PBAR2 : CHT.PVENT;
      h.push(chbAt(chbChamfer(.8, D - B + .02, .56, { s: CHT.DGREY, f, t: CHT.DGREY, tz: -.08, c: .04 }), Math.sin(a) * 1.47, B - .02, Math.cos(a) * 1.47, a)); }
    for (const a of [.79, -.79, 2.36, -2.36]) h.push(chbAt(chbChamfer(.44, D - B, .46, { s: CHT.DGREY, f: CHT.PWIN, t: CHT.DGREY, tz: -.6, c: .04 }, ), Math.sin(a) * 1.86, B, Math.cos(a) * 1.86, a)); // the pink buttresses
    return { h }; },
  'platform.deck': () => { const h = [...chbBand(1.22, CHB.DECK + .003, .8, CHB.DECK + .003, 8, CHT.DECK)]; /* (the iris lane) a HOLE r .8 at the centre: the shaft is platform.shaft */
    for (let k = 0; k < 12; k++) h.push(...chbBand(.88, CHB.DECK + .004, .82, CHB.DECK + .004, 1, CHT.GLOW, { glow: [.25, 1.5, 1.9], pulse: .15 + k * .02, a0: k / 12 * Math.PI * 2 + .03, span: Math.PI * 2 / 12 - .06, sub: 3 })); // the segmented cyan ring
    h.push(...chbBand(.96, CHB.DECK + .003, .92, CHB.DECK + .003, 8, CHT.DGREY));
    h.push(chbAt(chbBox(.34, .02, .1, { s: CHT.DGREY, t: CHT.GLOW }, CHGL.pinkS), 0, CHB.DECK + .01, -1.05)); return { h }; },
  // THE IRIS SHAFT (05r's drop): an open well r .8 from the deck down 2.6 m (inner walls dark with a hazard band at the top, a dark floor) -- the loot
  // boxes rise out of it through the arms lane's iris
  'platform.shaft': () => ({ h: [...chbBand(.8, CHB.DECK, .8, CHB.DECK - .3, 8, CHT.PHAZ), ...chbBand(.8, CHB.DECK - .3, .8, -1.95, 8, [CHT.DGREY, CHT.PVENT]), ...chbBand(.8, -1.95, 0, -1.95, 6, CHT.GRATE)] }),
  // the LIGHT POST (platform close-ups): two dark posts on chamfered feet, a chamfered head across them tilted down inward, a pink panel on top
  'platform.post': () => { const h = [], cyl = (r, l) => { const c = new THREE.CylinderGeometry(r, r, l, 10, 1, true); chbTileUV(c, CHT.DGREY); return chbAttr(c); };
    for (const [z, l] of [[.36, 1.0], [-.36, 1.18]]) { h.push(chbAt(chbChamfer(.26, .2, .3, { s: CHT.DGREY, tz: -.3, c: .03 }), 0, 0, z), cyl(.055, l).translate(0, l / 2 + .1, z)); }
    h.push(chbAt(chbChamfer(.32, .18, 1.12, { s: CHT.LGREY, t: CHT.PWIN, c: .045 }, CHGL.white), 0, 1.16, 0, 0, -.18)); return { h }; },
  // THE BEAM (Colin: "the image doesn't have a glass tube -- just BLUE LIGHT, like lasers, an atomic / particle ASSEMBLER, glowing from the bottom and the
  // top, not a physical thing"): no glass, no rims, no ribs. A soft cyan light column (fading at its edges) + a faint haze round it, laser lines, scan
  // sheets sliding up and down, rising bits; RINGS OF LIGHT where it leaves the deck and enters the emitter; emitter pods + light segments ORBITING it
  // at different speeds top and bottom (in the vertex shader). k = the beam shader's geometry (aMode 0 column, 1 haze, 2 scan sheet), h = hard surface.
  'beam': () => { const top = CHB.RY - .4, H = top - CHB.DECK, mid = (top + CHB.DECK) / 2, lo = CHB.q === 'LO', k = [], h = [];
    const bm = (geo, mode, sp = 0, amp = 0) => { const n = geo.attributes.position.count; geo.setAttribute('aMode', new THREE.BufferAttribute(new Float32Array(n).fill(mode), 1)); geo.setAttribute('aSp', new THREE.BufferAttribute(new Float32Array(n).fill(sp), 1)); geo.setAttribute('aAmp', new THREE.BufferAttribute(new Float32Array(n).fill(amp), 1)); return geo; };
    // (his, 1170: "the characters are faded because of the blue tube -- just SPOTLIGHT effects instead") nothing in front of the hero: two light cones
    // BEHIND her only (the back half of an open cone; the set faces the camera, so local -z is behind) -- one down from the emitter, one up from the
    // deck -- and a lit POOL on the deck under her feet
    const back = (rTop, rBot, y0, y1, mode, up) => { const c = new THREE.CylinderGeometry(rTop, rBot, y1 - y0, lo ? 12 : 24, 1, true, Math.PI / 2 + .25, Math.PI - .5).translate(0, (y0 + y1) / 2, 0); if (up) { const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); } return bm(c, mode, up ? 1 : 0); };
    k.push(back(.42, 1.05, CHB.DECK + .02, top, 3, false), back(1.0, .62, CHB.DECK + .02, CHB.DECK + 1.5, 3, true), bm(new THREE.CircleGeometry(1.15, lo ? 24 : 40).rotateX(-Math.PI / 2).translate(0, CHB.DECK + .012, 0), 4));
    for (const [y, r] of [[CHB.DECK + .015, .64], [top - .015, .64]]) { const t = new THREE.TorusGeometry(r, .03, 6, lo ? 32 : 56).rotateX(Math.PI / 2).translate(0, y, 0); chbTileUV(t, CHT.GLOW); h.push(chbAttr(t, [1.6, 7, 8.4], .12)); } // the rings of light
    { const t = new THREE.TorusGeometry(.74, .012, 4, lo ? 32 : 56).rotateX(Math.PI / 2).translate(0, CHB.DECK + .05, 0); chbTileUV(t, CHT.GLOW); h.push(chbAttr(t, [.5, 2.6, 3.2], .4)); }
    for (const [y, r, n, sp] of [[CHB.DECK + .07, .8, 4, .8], [top - .07, .8, 4, -.6]]) for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2; h.push(chbOrb(chbAt(chbBox(.2, .035, .05, { s: CHT.GLOW }, [.6, 3.4, 4.2], .3 + q * .1), Math.sin(a) * r, y, Math.cos(a) * r, a + Math.PI / 2), sp)); } // orbiting light segments
    for (const [y, r, n, sp] of [[CHB.DECK + .07, 1.32, 3, .4], [top - .3, 1.0, 3, -.5]]) /* (his 1214: the low pods passed through her boots) the low ring rides OUT on the plinth's top tier (r 1.32, past every stance) and LOW (top .13 m over the deck: under the title camera's sightline to the soles) */ for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2 + y; for (const g of [chbChamfer(.18, .13, .12, { s: CHT.DGREY, f: CHT.CWIN, c: .02 }, { pulse: .5 + q * .2 }).translate(0, -.065, 0), chbBox(.03, .03, .12, { s: CHT.GLOW }, [.6, 3.4, 4.2]).translate(0, 0, .1)]) h.push(chbOrb(chbAt(g, Math.sin(a) * r, y, Math.cos(a) * r, a + Math.PI), sp)); } // emitter pods (cyan window toward the beam)
    return { k, h }; },
  'rails': () => ({ h: [chbRail([[0, 0, .45], [0, .95, .45], [0, .95, -.45], [0, 0, -.45]]), ...[.45, -.45].map(z => chbAt(new THREE.CylinderGeometry(.06, .07, .05, 10), 0, .025, z)).map(c => chbAttr(chbTileUV(c, CHT.GUN)))] }),
  'mod.ringseg': () => ({ h: [...chbBand(1.5, 0, 1.5, .3, 3, CHT.PINK, { span: 1.4, a0: -.7, pulse: .2 }), ...chbBand(1.5, .3, .9, .3, 3, CHT.GUN, { span: 1.4, a0: -.7 }), ...chbBand(.9, .3, .9, 0, 3, CHT.HAZ, { span: 1.4, a0: -.7 }), ...chbBand(.9, 0, 1.5, 0, 3, CHT.GUN, { span: 1.4, a0: -.7 })] }),
  'mod.capsule': (col = CHGL.cyan) => { const h = [], g = [];
    for (const y of [0, 1.15]) { h.push(...chbBand(.3, y, .3, y + .16, 6, CHT.GUN), ...chbBand(.3, y + .16, .2, y + .16, 6, CHT.GUN), ...chbBand(.2, y, .3, y, 6, CHT.GUN)); } h.push(...chbBand(.3, 1.31, 0, 1.31, 4, CHT.GUN));
    h.push(...chbBand(.17, .16, .17, .95, 6, CHT.GLOW, { glow: col.map(v => v * .55), pulse: .6 }), ...chbBand(.17, .95, 0, .95, 3, CHT.GLOW, { glow: col.map(v => v * .4) }));
    const gl = new THREE.CylinderGeometry(.24, .24, .99, 24, 1, true).translate(0, .655, 0); chbGlassAttr(gl, col.map(v => v * .3), .9); g.push(gl); return { h, g }; },
  // THE CONSOLE KIOSK (console_kiosk): a hazard-striped square foot (yellow corner caps, pink floor lights), a chamfered light-grey pillar (pink slot,
  // bunny 03) between dark flank blocks, a tilted key deck (pink keys, a slot, a keypad) and a tilted screen in a light-grey frame with yellow side handles
  'env.kiosk': () => { const h = [], gl = (o) => Object.assign({ c: .03 }, o);
    h.push(chbChamfer(.78, .16, .72, gl({ s: CHT.LGREY, f: CHT.PHAZ, t: CHT.LGREY, k: CHT.PBAR, l: CHT.PBAR, r: CHT.PBAR })));
    for (const [x, z] of [[-.34, .31], [.34, .31], [-.34, -.31], [.34, -.31]]) h.push(chbAt(chbBox(.12, .06, .12, { s: CHT.ORNG }), x, .17, z));
    for (const sx of [-1, 1]) h.push(chbAt(chbChamfer(.12, .26, .34, gl({ s: CHT.DGREY, tz: -.4 })), sx * .2, .16, 0));
    h.push(chbAt(chbChamfer(.28, .92, .26, gl({ s: CHT.DGREY, f: CHT.KPIL })), 0, .16, .02), chbAt(chbChamfer(.42, .3, .34, gl({ s: CHT.DGREY, tz: .25 })), 0, .86, 0));
    h.push(chbAt(chbChamfer(.98, .12, .46, gl({ s: CHT.LGREY, t: CHT.KDECK })), 0, 1.12, .08, 0, .32));
    { const fr = chbChamfer(1.0, .66, .1, gl({ s: CHT.LGREY, f: CHT.KSCR, c: .04 })); h.push(chbAt(fr, 0, 1.2, -.1, 0, -.3)); }
    for (const sx of [-1, 1]) h.push(chbAt(chbBox(.06, .36, .07, CHT.ORNG), sx * .54, 1.52, -.2, 0, -.3));
    return { h }; },
  // THE FLUID TANK (fluid_tank): an octagonal base (pink side lights, a hazard panel, handles), pink-lit collars, a glass cylinder of cyan fluid with a
  // bunny 03 + bubbles, a stacked cap with a hazard band and a handle on top
  'mod.tank': (fl = [.35, 1.7, 2.1]) => { const h = [], g = [];
    const prism = (r, y0, y1, tiles, rot = Math.PI / 8) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + rot, w = 2 * r * Math.tan(Math.PI / 8); h.push(chbAt(chbChamfer(w + .01, y1 - y0, .14, { s: CHT.DGREY, f: tiles[k % tiles.length], t: CHT.DGREY, c: .025 }), Math.sin(a) * (r - .07), y0, Math.cos(a) * (r - .07), a)); } };
    prism(.5, 0, .1, [CHT.DGREY], 0); prism(.46, .1, .52, [CHT.TANKB, CHT.PVERT, CHT.DGREY, CHT.PVERT], 0); h.push(...chbBand(.46, .52, 0, .52, 8, CHT.DGREY));
    for (const sx of [-1, 1]) h.push(chbRail([[sx * .3, .52, -.12], [sx * .3, .66, -.12], [sx * .3, .66, .12], [sx * .3, .52, .12]], .022, CHT.LGREY));
    h.push(...chbBand(.3, .52, .3, .78, 8, [CHT.PBAR2, CHT.DGREY]), ...chbBand(.3, .78, .27, .78, 8, CHT.DGREY));
    h.push(...chbBand(.24, .78, .24, 1.6, 2, CHT.TANKF, { glow: fl, pulse: .5, sub: 12, a0: -Math.PI / 2 }), ...chbBand(.24, 1.6, 0, 1.6, 4, CHT.GLOW, { glow: CHGL.cyanS }));
    h.push(...chbBand(.3, 1.6, .3, 1.74, 8, CHT.DGREY), ...chbBand(.32, 1.74, .32, 1.86, 8, [CHT.PBAR2, CHT.HAZ]), ...chbBand(.38, 1.86, .38, 2.04, 8, CHT.DGREY), ...chbBand(.38, 2.04, .24, 2.04, 8, CHT.DGREY), ...chbBand(.24, 2.04, .24, 2.12, 8, CHT.DGREY), ...chbBand(.24, 2.12, 0, 2.12, 4, CHT.DGREY));
    h.push(chbRail([[-.14, 2.12, 0], [-.14, 2.3, 0], [.14, 2.3, 0], [.14, 2.12, 0]], .035, CHT.DGREY));
    const gl = new THREE.CylinderGeometry(.27, .27, .82, 24, 1, true).translate(0, 1.19, 0); chbGlassAttr(gl, [.25, .75, .9], .7); g.push(gl); return { h, g }; },
  // ---- THE GLASS PIPE KIT (kit_glass_tubes): cyan glass with fluid in chunky 8-sided collars (a pink window on every face); 45 / 90 elbows, T, cross,
  // a covered section, the floor flange, rings / an end cap, single + double saddles. Vertical along +y unless named; the kit page lays them out
  'pipe.straight': (L = 1.0) => chbPipe(L), 'pipe.short': () => chbPipe(.5), 'pipe.long': () => chbPipe(1.7, true),
  'pipe.covered': () => { const h = [...chbCollar(.21, 0, .14), ...chbBand(.2, .14, .2, .66, 8, [CHT.PURP, CHT.PHAZP, CHT.PURP, CHT.PURPBAR], { sub: 1 }), ...chbCollar(.21, .66, .14)]; return { h }; },
  'pipe.elbow90': () => chbElbow(Math.PI / 2), 'pipe.elbow45': () => chbElbow(Math.PI / 4),
  'pipe.t': () => chbJunction([[0, 1, 0], [-1, 0, 0], [1, 0, 0]]), 'pipe.cross': () => chbJunction([[0, 1, 0], [0, -1, 0], [-1, 0, 0], [1, 0, 0]]),
  'pipe.flange': () => ({ h: [...chbBand(.42, 0, .42, .14, 8, [CHT.PURPBAR, CHT.PHAZP], { sub: 1 }), ...chbBand(.42, .14, .26, .26, 8, CHT.PURP, { sub: 1 }), ...chbBand(.26, .26, .2, .26, 8, CHT.PURP, { sub: 1 }), ...chbCollar(.2, .26, .16)] }),
  'pipe.ring': () => ({ h: chbCollar(.21, 0, .14) }), 'pipe.cap': () => ({ h: [...chbCollar(.21, 0, .14), ...chbBand(.21, .14, 0, .14, 4, CHT.PURP)] }),
  'pipe.saddle': (n = 1) => { const h = [chbChamfer(.4 + (n - 1) * .46, .08, .34, { s: CHT.PURP, f: CHT.PHAZP, c: .02 }).translate((n - 1) * .23, 0, 0)];
    for (let k = 0; k < n; k++) { const t = new THREE.TorusGeometry(.2, .06, 6, 20).translate(k * .46, .28, 0); chbTileUV(t, CHT.PURP); h.push(chbAttr(t)); h.push(chbBox(.14, .1, .14, CHT.PURP).translate(k * .46, .1, 0)); } return { h }; },
  'pipe.saddle2': () => CHKIT['pipe.saddle'](2),
  // ---- THE CABLES KIT (kit_cables): ceiling bracket bars with sockets and bundles of sagging conduits (dark / lit pink / lit cyan sections, collars),
  // S-bends, elbows, U-loops, Y / cross / T junctions, a clamp, hangers, straight runs (ribbed, cyan, segmented pink), strapped bundles
  'cable.bracket': (n = 3) => { const W = .7 + n * .45, h = [chbChamfer(W, .2, .4, { s: CHT.PURP, f: CHT.PURPBAR, c: .04 }).translate(0, 0, 0)], c = [], T = [CHT.SEGP, CHT.SEGD, CHT.SEGC, CHT.SEGD, CHT.SEGP];
    const sx = k => -W / 2 + .35 + k * (W - .7) / Math.max(1, n - 1); for (let k = 0; k < n; k++) { h.push(...chbCollar(.09, -.18, .18, CHT.PURP).map(g => g.translate(sx(k), 0, 0))); }
    for (let k = 0; k < n; k++) { const j = (k + 1 + (k % 2)) % n === k ? (k + 1) % n : (k + 1 + (k % 2)) % n; const A = new THREE.Vector3(sx(k), -.18, 0), B = new THREE.Vector3(sx(j) + .001, -.18, .02 * k);
      c.push(...chbCable(A, B, { sag: .55 + k * .18, r: .055, tile: T[k % T.length], ctile: CHT.PURP, collars: [.04, .5, .96], pulse: .3 + k * .2, sway: .4 })); } return { h, c }; },
  'cable.sbend': (t = CHT.SEGP) => ({ c: chbCable(new THREE.Vector3(0, 0, 0), new THREE.Vector3(.5, .9, 0), { sag: 0, bow: new THREE.Vector3(.18, 0, 0), r: .055, tile: t, ctile: CHT.PURP, collars: [.04, .96], sway: 0 }).concat(chbSBend(t)) }),
  'cable.uloop': (t = CHT.SEGC) => ({ c: chbCable(new THREE.Vector3(0, 0, 0), new THREE.Vector3(.6, 0, 0), { sag: .45, r: .055, tile: t, ctile: CHT.PURP, collars: [.04, .96], sway: 0 }) }),
  'cable.elbow': () => { const t = new THREE.TorusGeometry(.35, .055, 8, 16, Math.PI / 2); chbTileUV(t, CHT.SEGD); return { c: [chbAttr(t), ...chbCollar(.08, -.07, .14, CHT.PURP).map(g => chbAttr(g.rotateZ(Math.PI / 2).translate(.35, .0, 0)))] }; },
  'cable.y': () => chbCJunc([[0, 1], [-.87, -.5], [.87, -.5]]), 'cable.cross': () => chbCJunc([[0, 1], [0, -1], [-1, 0], [1, 0]]), 'cable.t': () => chbCJunc([[-1, 0], [1, 0], [0, -1]]),
  'cable.clamp': () => { const t = new THREE.TorusGeometry(.12, .045, 6, 12, Math.PI).translate(0, .1, 0); chbTileUV(t, CHT.PURP); return { h: [chbAttr(t), chbBox(.36, .04, .16, CHT.PURP).translate(0, .02, 0)] }; },
  'cable.hanger': () => ({ h: [chbChamfer(.5, .1, .24, { s: CHT.PURP, f: CHT.PURPBAR, c: .02 }).translate(0, .5, 0), chbBox(.1, .45, .1, { s: CHT.PHAZP }).translate(0, .05, 0)] }),
  'cable.run': (t = CHT.SEGD) => { const c = new THREE.CylinderGeometry(.05, .05, 1.6, 10, 1, true).rotateZ(Math.PI / 2); chbTileUV(c, t, 0, undefined, true); return { c: [chbAttr(c, CHGL.white, .4), ...[-.8, .8].flatMap(x => chbCollar(.075, -.06, .12, CHT.PURP).map(g => chbAttr(g.rotateZ(Math.PI / 2).translate(x, 0, 0))))] }; },
  'cable.bundle': (n = 3) => { const c = [], T = [CHT.SEGD, CHT.SEGP, CHT.SEGC, CHT.SEGD]; for (let k = 0; k < n; k++) c.push(...chbCable(new THREE.Vector3(-.9, k * .12, 0), new THREE.Vector3(.9, k * .12, 0), { sag: -.05, bow: new THREE.Vector3(0, .06 * (k % 2 ? 1 : -1), 0), r: .05, tile: T[k % 4], collars: [], sway: 0, pulse: .2 * k }));
    const h = [-.4, .45].map(x => chbChamfer(.18, n * .12 + .08, .16, { s: CHT.PURP, f: CHT.PHAZP, c: .02 }).translate(x, -.08, 0)); return { c, h }; },
  // ---- THE VENTS / DUCTS KIT (kit_vents_ducts): wall panels (louvre, fan, mesh, bunny 03, double, double / triple fan), square ducts with pink-lit collars,
  // an elbow, a cross, wall hoods, a roof fan, a turbine cap
  'vent.louver': () => ({ h: [chbChamfer(.7, .7, .12, { s: CHT.PURP, f: CHT.VLOUV, c: .04 })] }), 'vent.fan': () => ({ h: [chbChamfer(.7, .7, .12, { s: CHT.PURP, f: CHT.VFAN, c: .04 })] }),
  'vent.mesh': () => ({ h: [chbChamfer(.7, .7, .12, { s: CHT.PURP, f: CHT.VMESH, c: .04 })] }), 'vent.03': () => ({ h: [chbChamfer(.7, .7, .12, { s: CHT.PURP, f: CHT.V03, c: .04 }, { pulse: .3 })] }),
  'vent.double': () => ({ h: [chbChamfer(1.3, .5, .12, { s: CHT.PURP, f: CHT.VLOUV, c: .04 })] }), 'vent.fan2': () => ({ h: [chbChamfer(1.3, .65, .12, { s: CHT.PURP, f: CHT.VFAN2, c: .04 })] }),
  'vent.fan3': () => ({ h: [chbChamfer(1.9, .65, .12, { s: CHT.PURP, f: CHT.VFAN3, c: .04 })] }),
  'duct.straight': () => ({ h: [chbChamfer(.42, .42, .9, { s: CHT.PURP, f: CHT.DGREY, k: CHT.DGREY, l: CHT.PHAZP, c: .03 }), ...[-.4, .4].map(z => chbChamfer(.5, .5, .12, { s: CHT.PURPBAR, f: CHT.DGREY, k: CHT.DGREY, c: .03 }).translate(0, -.04, z))].map(g => g.rotateY(Math.PI / 2)) }),
  'duct.elbow': () => { const h = []; for (let k = 0; k < 3; k++) h.push(chbAt(chbChamfer(.42, .42, .34, { s: CHT.PURP, c: .03 }), Math.sin(k * Math.PI / 4) * .4 - .4, 0, Math.cos(k * Math.PI / 4) * .4 - .4, k * Math.PI / 4 + Math.PI / 2));
    h.push(chbAt(chbChamfer(.5, .5, .12, { s: CHT.PURPBAR, c: .03 }), -.4, -.04, .0, Math.PI / 2), chbAt(chbChamfer(.5, .5, .12, { s: CHT.PURPBAR, c: .03 }), 0, -.04, -.4, 0)); return { h }; },
  'duct.cross': () => ({ h: [chbChamfer(.42, 1.2, .42, { s: CHT.PURP, c: .03 }).translate(0, -.6, 0), chbChamfer(1.2, .42, .42, { s: CHT.PURP, c: .03 }).translate(0, -.21, 0), ...[[0, .55], [0, -.67], [-.6, -.06], [.6, -.06]].map(([x, y]) => chbChamfer(x ? .12 : .5, x ? .5 : .12, .5, { s: CHT.PURPBAR, c: .03 }).translate(x, y - (x ? .19 : 0), 0))] }),
  'duct.hood': () => ({ h: [chbChamfer(.8, .45, .55, { s: CHT.PURP, f: CHT.VLOUV, t: CHT.PURP, tz: -.6, c: .04 }), chbChamfer(.9, .06, .6, { s: CHT.PURPBAR, c: .02 }).translate(0, -.03, 0)] }),
  'duct.roof': () => ({ h: [...chbBand(.4, 0, .4, .12, 8, CHT.PURPBAR, { sub: 1 }), ...chbBand(.4, .12, .3, .26, 8, CHT.VMESH, { sub: 1 }), ...chbBand(.22, .26, .22, .5, 8, CHT.VLOUV, { sub: 1 }), ...chbBand(.22, .5, 0, .5, 4, CHT.DGREY)] }),
  'duct.turbine': () => { const h = [...chbBand(.36, 0, .36, .08, 8, CHT.PURPBAR, { sub: 1 }), ...chbBand(.22, .08, .22, .3, 8, CHT.PURP, { sub: 1 })], d = new THREE.LatheGeometry([0, 1, 2, 3, 4, 5].map(k => new THREE.Vector2(Math.cos(k / 5 * Math.PI / 2) * .3 + .001, .3 + Math.sin(k / 5 * Math.PI / 2) * .26)), 16);
    chbTileUV(d, CHT.PURP); h.push(chbAttr(d)); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; h.push(chbAt(chbBox(.03, .26, .06, CHT.DGREY), Math.sin(a) * .29, .43, Math.cos(a) * .29, a, 0, 0)); } return { h }; },
  // THE RAIL CRATE (crate_rail): a chamfered purple equipment crate (latches, a pink light, a hazard foot panel, pink-lit side handle recess), two handles on
  // the lid, a yellow pipe rail grid standing on its back edge with two grab loops
  'mod.crate': () => { const h = [chbChamfer(1.3, .62, .8, { s: CHT.CRATES, f: CHT.CRATEF, k: CHT.CRATEF, t: CHT.PURP, c: .06 }), chbChamfer(1.36, .14, .86, { s: CHT.PURP, t: CHT.PURP, c: .05 }).translate(0, .6, 0)];
    for (const x of [-.36, .36]) h.push(chbRail([[x - .14, .74, .15], [x - .14, .82, .15], [x + .14, .82, .15], [x + .14, .74, .15]], .025, CHT.PURP));
    const Y = .74, Z = -.3; h.push(chbRail([[-.6, Y, Z], [-.6, Y + .75, Z], [.6, Y + .75, Z], [.6, Y, Z]], .035, CHT.YEL), chbRail([[-.6, Y + .38, Z], [.6, Y + .38, Z]], .03, CHT.YEL));
    for (const x of [-.2, .2]) h.push(chbRail([[x, Y, Z], [x, Y + .75, Z]], .03, CHT.YEL)); for (const x of [-.4, .4]) h.push(chbRail([[x - .1, Y + .75, Z], [x - .1, Y + .92, Z], [x + .1, Y + .92, Z], [x + .1, Y + .75, Z]], .03, CHT.YEL));
    return { h }; },
  'mod.capsule.pink': () => CHKIT['mod.capsule'](CHGL.pink),
  'mod.panel': () => ({ h: [chbBox(1.2, 1.6, .08, { s: CHT.GUN, f: CHT.RUST })] }),
  'mod.grate': () => ({ h: [chbBox(1.2, .06, 1.2, { s: CHT.GUN, t: CHT.GRATE })] }),
  'mod.hazard': () => ({ h: [chbChamfer(1.3, .44, .5, { s: CHT.HAZ, t: CHT.DGREY, l: CHT.DGREY, r: CHT.DGREY, c: .05 }), ...[-.45, .45].map(x => chbChamfer(.2, .08, .56, { s: CHT.DGREY, c: .02 }).translate(x, -.04, 0))] }),
  'mod.strip': () => ({ h: [chbBox(1.2, .5, .1, { s: CHT.GUN, f: CHT.PINK }, CHGL.white, .7)] }),
  'mod.slab': () => ({ h: [chbBox(1.6, .3, .6, { s: CHT.ARMOR, t: CHT.ARMOR, f: CHT.HAZ })] }),
  'mod.cab03': () => ({ h: [chbChamfer(.95, 2.2, .62, { s: CHT.DGREY, f: CHT.CAB03, t: CHT.RUST, l: CHT.PVERT, r: CHT.PVERT, c: .04 }, { pulse: .35 }).translate(0, .08, 0), chbChamfer(1.03, .1, .7, { s: CHT.DGREY, f: CHT.PHAZ, c: .025 }), chbChamfer(1.05, .12, .72, { s: CHT.HAZ, t: CHT.DGREY, c: .03 }).translate(0, 2.28, 0)] }),
  'cable.hose': () => ({ c: chbCable(new THREE.Vector3(0, 2.4, 0), new THREE.Vector3(.5, 2.4, 0), { sag: 2.0, r: .055, collars: [.04, .3, .7, .96] }) }),
  'cable.cyan': () => ({ c: chbCable(new THREE.Vector3(0, 2.4, 0), new THREE.Vector3(.4, 2.4, 0), { sag: 1.8, r: .045, glow: CHGL.cyan, collars: [.04, .5, .96] }) }),
  'cable.pink': () => ({ c: chbCable(new THREE.Vector3(0, 2.4, 0), new THREE.Vector3(.45, 2.4, 0), { sag: 1.9, r: .06, glow: CHGL.pink, collars: [.04, .25, .75, .96] }) }),
  'env.console': () => { const h = [chbBox(.52, 1.0, .42, { s: CHT.GUN, f: CHT.CONSOLE, k: CHT.RUST }).translate(0, .5, 0), chbAt(chbBox(.95, .62, .1, { s: CHT.GUN, f: CHT.SCREEN }), 0, 1.25, .05, 0, -.42), chbAt(chbBox(.7, .06, .5, { s: CHT.GUN, t: CHT.CONSOLE }), 0, .96, .18, 0, .25)];
    return { h }; },
  'env.desk': () => { const h = [chbChamfer(1.5, .08, .7, { s: CHT.DGREY, f: CHT.PHAZ, t: CHT.KDECK, c: .02 }).translate(0, .8, 0)]; /* (detail pass) two leg cabinets, a chamfered top with the key deck, a framed screen on a stand, a fan box */
    for (const sx of [-1, 1]) h.push(chbChamfer(.32, .8, .6, { s: CHT.DGREY, f: sx < 0 ? CHT.PVENT : CHT.PVERT, c: .025 }).translate(sx * .58, 0, 0));
    h.push(chbAt(chbChamfer(.95, .58, .07, { s: CHT.LGREY, f: CHT.KSCR, c: .03 }), 0, 1.08, -.2, 0, -.12), chbChamfer(.1, .26, .1, { s: CHT.DGREY, c: .02 }).translate(0, .88, -.24), chbChamfer(.42, .04, .24, { s: CHT.DGREY, c: .015 }).translate(0, .88, -.24));
    h.push(chbChamfer(.46, .46, .46, { s: CHT.PURP, f: CHT.VFAN, t: CHT.VMESH, c: .03 }).translate(.95, 0, .05)); return { h }; },
  'env.server': () => { const h = [chbChamfer(.8, 1.82, .7, { s: CHT.DGREY, f: CHT.SERVER, k: CHT.RUST, t: CHT.PVENT, l: CHT.PVERT, r: CHT.PVERT, c: .04 }).translate(0, .1, 0), chbChamfer(.88, .1, .78, { s: CHT.DGREY, f: CHT.PHAZ, c: .025 }), chbChamfer(.84, .08, .74, { s: CHT.DGREY, t: CHT.GRATE, c: .025 }).translate(0, 1.92, 0)]; /* (detail pass) plinth, cap, side light panels, handles, a cable port */
    for (const sx of [-1, 1]) h.push(chbRail([[sx * .42, .7, .2], [sx * .47, .7, .2], [sx * .47, 1.3, .2], [sx * .42, 1.3, .2]], .018, CHT.ORNG));
    h.push(chbChamfer(.26, .12, .2, { s: CHT.DGREY, f: CHT.CWIN, c: .02 }).translate(.2, 2.0, -.15)); return { h }; },
  'env.floorplate': () => ({ h: [chbBox(1.6, .04, 1.6, { s: CHT.GUN, t: CHT.TREAD }).translate(0, .02, 0)] }),
  'env.vent': () => ({ h: [chbBox(1.3, .7, .12, { s: CHT.GUN, f: CHT.GRATE })] }),
  'env.fanbox': () => ({ h: [chbChamfer(.72, .7, .55, { s: CHT.PURP, f: CHT.VFAN, t: CHT.VMESH, l: CHT.PURPBAR, r: CHT.PURPBAR, c: .035 }), chbChamfer(.76, .05, .58, { s: CHT.DGREY, c: .015 })] }),
  'env.lamp': () => ({ h: [chbBox(.7, .14, .3, { s: CHT.GUN, b: CHT.GLOW }, CHGL.warm, .0)] }),
  'env.pipes': () => { const h = [], cyl = (r, l, tile, glow) => { const c = new THREE.CylinderGeometry(r, r, l, 12, 1, true); chbTileUV(c, tile); return chbAttr(c, glow || CHGL.white); };
    for (const [x, r] of [[-.6, .22], [0, .14], [.45, .3]]) { h.push(cyl(r, 9, CHT.GUN).translate(x, 4.5, 0)); for (const y of [1.2, 3.4, 5.8, 8.0]) h.push(cyl(r * 1.25, .16, CHT.HAZ).translate(x, y, 0)); }
    h.push(chbAt(cyl(.12, 3, CHT.GLOW, CHGL.cyanS), -1.1, 4.5, .1), chbAt(cyl(.17, 1.4, CHT.GUN), -1.1, 4.5, .1)); return { h }; },
};
function chbGlassAttr(geo, col, k) { const n = geo.attributes.position.count, C = new Float32Array(n * 3), K = new Float32Array(n).fill(k); for (let i = 0; i < n; i++) C.set(col, i * 3);
  geo.setAttribute('aCol', new THREE.BufferAttribute(C, 3)); geo.setAttribute('aK', new THREE.BufferAttribute(K, 1)); return geo; }
// ---- THE HOLOGRAM ATLAS (one canvas, every card's content in its own region; the shader draws the frame, scanlines, flicker + scroll).
// CHB.holo(id) -> { g (2d context, translated to the region), w, h, commit() }: the menu can draw onto a card later.
const CHR = { body: [0, 0, 400, 560], brain: [400, 0, 420, 300], wave: [400, 300, 420, 130], bars: [400, 430, 210, 130], reticle: [610, 430, 210, 130], title: [0, 560, 820, 150], prog: [0, 710, 820, 60], menu: [0, 770, 1024, 254], side: [820, 0, 204, 560] };
function chbHoloAtlas() { if (CHB.holoTex) return CHB.holoTex; const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), P = '#ff4fe0', PH = '#ffc4f4', C = '#4ff0ff';
  const reg = (id, f) => { const [x, y, w, h] = CHR[id]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const grid = (w, h, s, a) => { g.strokeStyle = `rgba(255,79,224,${a})`; g.lineWidth = 1; for (let x = 0; x <= w; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += s) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } };
  const txt = (s, x, y, sz = 14, c = P, b = 700) => { g.fillStyle = c; g.font = `${b} ${sz}px monospace`; g.fillText(s, x, y); };
  reg('body', (w, h) => { grid(w, h, 20, .12); const cx = w / 2 + 20; g.strokeStyle = PH; g.lineWidth = 2.5; g.fillStyle = 'rgba(255,79,224,.10)';
    const body = new Path2D(`M${cx} 70 c-24 0 -30 22 -28 40 c2 20 12 30 28 30 c16 0 26 -10 28 -30 c2 -18 -4 -40 -28 -40 z M${cx - 14} 140 l-4 18 c-30 6 -46 14 -52 34 l-14 90 c-4 30 -8 60 -10 80 l12 2 c6 -30 14 -62 22 -92 l8 -30 c4 30 2 60 -4 90 c-6 40 -8 80 -6 120 l6 120 l18 0 l8 -116 l12 -80 l12 80 l8 116 l18 0 l6 -120 c2 -40 0 -80 -6 -120 c-6 -30 -8 -60 -4 -90 l8 30 c8 30 16 62 22 92 l12 -2 c-2 -20 -6 -50 -10 -80 l-14 -90 c-6 -20 -22 -28 -52 -34 l-4 -18 z`);
    g.fill(body); g.stroke(body); g.strokeStyle = 'rgba(255,196,244,.35)'; g.lineWidth = 1; for (let y = 150; y < 520; y += 26) { g.beginPath(); g.moveTo(cx - 60, y); g.lineTo(cx + 60, y); g.stroke(); }
    txt('SUBJECT 03', 16, 30, 18, PH); txt('BODY SCAN', 16, 50, 12); for (let k = 0; k < 9; k++) { txt(['HGT 1.68', 'MASS 52', 'SYNC 98%', 'CORE OK', 'L-ARM  ', 'R-ARM  ', 'SPINE  ', 'NEURAL', 'SKIN 03'][k], 14, 110 + k * 34, 12); g.fillStyle = P; g.fillRect(14, 116 + k * 34, 30 + (k * 23 % 50), 4); }
    g.strokeStyle = C; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 28, 210); g.lineTo(cx + 110, 180); g.lineTo(w - 10, 180); g.stroke(); txt('ARMOR 72%', cx + 70, 172, 12, C);
    g.beginPath(); g.moveTo(cx - 10, 420); g.lineTo(cx + 110, 450); g.lineTo(w - 10, 450); g.stroke(); txt('LOCK', cx + 90, 442, 12, C); });
  reg('brain', (w, h) => { grid(w, h, 22, .1); g.strokeStyle = PH; g.lineWidth = 2.5; const hd = new Path2D('M60 250 c-10 -40 -16 -80 -10 -110 c10 -60 56 -100 120 -104 c62 -4 112 34 120 96 c6 40 -8 66 -22 86 l8 28 l-26 6 l4 30 l-36 4 c-14 2 -24 -6 -30 -18');
    g.stroke(hd); g.strokeStyle = P; g.lineWidth = 1.5; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(170, 120, 92 - k * 9, 66 - k * 6, -.2, k * .6, Math.PI * 1.6 + k * .4); g.stroke(); }
    for (let k = 0; k < 7; k++) { const bh = 20 + (k * 41 % 70); g.fillStyle = k % 2 ? P : C; g.fillRect(310 + k * 14, 240 - bh, 9, bh); } txt('NEURAL MAP', 300, 30, 13, PH); txt('0x03F7', 300, 50, 12); txt('ALPHA ' + 72, 300, 120, 12); txt('THETA ' + 41, 300, 140, 12); });
  reg('wave', (w, h) => { txt('BIO SIGNAL', 10, 20, 12, PH); for (const [c, a, f, o] of [[P, 30, .09, 0], [C, 14, .23, 1.3]]) { g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); for (let x = 0; x <= w; x += 3) { const y = h * .58 + Math.sin(x * f + o) * a * Math.sin(x * .013 + o) + (x % 97 < 6 ? -a * 1.2 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
  reg('bars', (w, h) => { txt('LOAD', 8, 18, 12, PH); for (let k = 0; k < 9; k++) { const bh = 18 + (k * 53 % 80); g.fillStyle = k === 6 ? C : P; g.fillRect(10 + k * 22, h - 8 - bh, 15, bh); } });
  reg('reticle', (w, h) => { const cx = w / 2, cy = h / 2; g.strokeStyle = P; g.lineWidth = 2; for (const r of [56, 40, 22]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } g.strokeStyle = PH; g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx, cy, 48, k * Math.PI / 2 + .3, k * Math.PI / 2 + 1.1); g.stroke(); }
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 64, cy); g.lineTo(cx - 28, cy); g.moveTo(cx + 28, cy); g.lineTo(cx + 64, cy); g.moveTo(cx, cy - 64); g.lineTo(cx, cy - 28); g.moveTo(cx, cy + 28); g.lineTo(cx, cy + 64); g.stroke(); g.fillStyle = C; g.fillRect(cx - 3, cy - 3, 6, 6); });
  reg('title', (w, h) => { g.fillStyle = 'rgba(255,79,224,.10)'; g.fillRect(0, 0, w, h); g.strokeStyle = P; g.lineWidth = 3; g.strokeRect(6, 10, 440, h - 20);
    g.fillStyle = PH; g.font = '900 52px system-ui, sans-serif'; g.fillText('SIMULATION', 26, 72); g.fillStyle = P; g.font = '800 30px system-ui, sans-serif'; g.fillText('ASSEMBLY CHAMBER', 26, 112);
    g.font = 'italic 900 92px system-ui, sans-serif'; g.fillStyle = P; g.fillText('03', 470, 112); g.fillStyle = PH; chbBunny(g, 640, 80, 70); g.fillStyle = P; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(700 + k * 24, 116); g.lineTo(716 + k * 24, 116); g.lineTo(740 + k * 24, 44); g.lineTo(724 + k * 24, 44); g.closePath(); g.fill(); } });
  reg('prog', (w, h) => { g.strokeStyle = P; g.lineWidth = 3; g.strokeRect(4, 10, w - 8, h - 20); for (let k = 0; k < 30; k++) { g.fillStyle = k < 22 ? P : 'rgba(255,79,224,.25)'; g.beginPath(); g.moveTo(14 + k * 26, h - 16); g.lineTo(30 + k * 26, h - 16); g.lineTo(40 + k * 26, 16); g.lineTo(24 + k * 26, 16); g.closePath(); g.fill(); } });
  reg('side', (w, h) => { grid(w, h, 16, .1); for (let k = 0; k < 30; k++) txt(['0x' + (k * 4093 % 65535).toString(16).toUpperCase(), 'SEQ ' + (k * 17 % 100), 'ARM.' + (k % 4), '>> OK'][k % 4], 12, 24 + k * 18, 12, k % 5 ? P : C); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; CHB.holoCv = cv; return CHB.holoTex = t; }
CHB.holo = id => { chbHoloAtlas(); const [x, y, w, h] = CHR[id], g = CHB.holoCv.getContext('2d'); g.save(); g.translate(x, y); return { g, w, h, commit() { g.restore(); CHB.holoTex.needsUpdate = true; } }; };
// ---- MATERIALS
function chbPatch(m, sway) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, CHB.U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aGlow; attribute float aPulse; attribute float aSway; attribute float aPh; attribute float aOrb; uniform float uT; uniform float uLift; varying vec3 vGlow; varying float vPulse; vec3 chbRotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = chbRotY(objectNormal, uT * aOrb);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = chbRotY(transformed, uT * aOrb); vGlow = aGlow; vPulse = aPulse; transformed.y += uLift * smoothstep(1.95, 2.45, transformed.y) * (1. - smoothstep(3.3, 4.1, length(transformed.xz))); /* (08h SELECT WAKE) the rig rises: chamber-local, above the deck, inside the ring; 0 everywhere else (the hub) */' + (sway ? '\ntransformed += vec3(sin(uT * .8 + aPh) * .11 + sin(uT * 2.3 + aPh * 3.) * .025, sin(uT * 1.3 + aPh * 2.) * .025, sin(uT * .63 + aPh * 1.7) * .09 + sin(uT * 1.9 + aPh) * .02) * aSway; /* (his: tubes swinging dynamically) two swings layered */' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec3 uLP[4]; uniform vec3 uLC[4]; uniform float uFL; uniform float uEm; varying vec3 vGlow; varying float vPulse;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= vGlow * uEm * (vPulse > 0. ? .82 + .18 * sin(uT * 1.3 + vPulse * 6.283) : 1.); /* calmer, slower breathing */
        if (uFL > 0.) { vec3 Pv = -vViewPosition; for (int i = 0; i < 4; i++) { vec3 L = uLP[i] - Pv; float d2 = dot(L, L); totalEmissiveRadiance += diffuseColor.rgb * uLC[i] * (max(dot(normal, L * inversesqrt(d2)), 0.) * .85 + .15) / (1. + d2 * .4) * uFL; } }`); };
  m.customProgramCacheKey = () => 'chb' + (sway ? 's' : 'h'); return m; }
const CHSH = { glassV: 'attribute vec3 aCol; attribute float aK; varying vec3 vC; varying float vK; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main() { vC = aCol; vK = aK; vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  glassF: 'uniform float uT; varying vec3 vC; varying float vK; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main() { float f = pow(1. - abs(dot(normalize(vN), vV)), 2.2); float ends = smoothstep(.16, 0., vU.y) + smoothstep(.84, 1., vU.y) * .8;' +
    ' float st = pow(.5 + .5 * sin(vU.x * 6.283 * 9. + sin(vU.y * 4. + uT * .6) * .6), 24.) * (.55 + .45 * sin(vU.y * 26. - uT * 4.)); float rib = step(.93, fract(vU.y * 7.)) * .35;' +
    ' float fs = gl_FrontFacing ? .5 : 1.; gl_FragColor = vec4(vC * vK * fs * (.05 + f * 1.1 + ends * .9 + st * .45 + rib * f), 1.); }',
  coreV: 'attribute float aMode; attribute float aSp; attribute float aAmp; uniform float uT; uniform float uLift; varying vec2 vU; varying vec3 vN; varying vec3 vV; varying float vM; varying float vSp; void main() { vU = uv; vM = aMode; vSp = aSp; vec3 p = position; if (aMode > 1.5) p.y += aAmp * (.5 + .5 * sin(uT * aSp * 3.)); p.y += uLift; /* (08h) the beam rides up with the rig, whole */ vec4 w = modelMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  coreF: 'uniform float uT; uniform vec3 uCol; varying vec2 vU; varying vec3 vN; varying vec3 vV; varying float vM; varying float vSp; float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main() { vec3 c;' +
    ' if (vM > 3.5) { float d = length(vU - .5) * 2.; float rip = .5 + .5 * sin(d * 18. - uT * 2.5); c = uCol * smoothstep(1., .2, d) * (.14 + .05 * rip) + uCol * smoothstep(.06, .0, abs(d - .86)) * .35; }' +
    ' else if (vM > 2.5) { float face = abs(dot(normalize(vN), vV)); float y = vU.y; float src = smoothstep(0., 1., y) * (vSp > .5 ? .8 : 1.); float edge = smoothstep(0., .25, vU.x) * smoothstep(1., .75, vU.x); float mote = pow(.5 + .5 * sin(vU.x * 70. + sin(y * 9. + uT) * 2.), 30.) * (.5 + .5 * sin(y * 14. - uT * 1.6));' +
    '  c = uCol * (pow(src, 1.6) * .26 + mote * .06 * src) * edge * (.4 + .6 * face); }' +
    ' else if (vM > 1.5) { float d = length(vU - .5) * 2.; float a = smoothstep(1., .93, d) * (.02 + 1.1 * smoothstep(.8, .98, d)); c = uCol * a * 1.5; }' +
    ' else { float face = abs(dot(normalize(vN), vV)); float y = vU.y; float ends = smoothstep(.3, 0., y) * 1.6 + smoothstep(.62, 1., y) * 1.2;' +
    '  if (vM > .5) { c = uCol * pow(face, 3.) * (.05 + ends * .05); } else {' +
    '  float soft = pow(face, 1.6); float las = pow(.5 + .5 * sin(vU.x * 6.283 * 11. + sin(y * 5. + uT) * .4), 38.) * (.4 + .6 * step(.5, fract(y * 3. - uT * .9 + vU.x * 7.)));' +
    '  float scan = smoothstep(.01, .0, abs(fract(y * .9 - uT * .23) - .5)) + smoothstep(.006, .0, abs(fract(y * 1.3 + uT * .31) - .5)) * .7;' +
    '  vec2 q = vec2(vU.x * 52., y * 40. - uT * 2.2); vec2 cl = floor(q); float h = hs(cl); vec2 f = abs(fract(q) - .5); float bit = step(.9, h) * step(max(f.x, f.y), .22) * (.55 + .45 * sin(uT * 4. + h * 30.)) * smoothstep(1., .55, y);' +
    '  c = uCol * (soft * (.1 + ends * .22) + las * soft * .55 + scan * (.35 + soft) + bit * 1.5); c *= gl_FrontFacing ? .6 : 1.; } }' +
    ' gl_FragColor = vec4(c, 1.); }',
  holoV: 'attribute vec4 aRect; attribute vec3 aCol; attribute float aPh; attribute float aScr; attribute float aId; attribute vec3 aC; uniform vec4 uCard[10]; varying vec2 vL; varying vec4 vR; varying vec3 vC; varying float vPh; varying float vS;' +
    ' void main() { vL = uv; vR = aRect; vC = aCol; vPh = aPh; vS = aScr; vec4 o = uCard[int(aId + .5)]; vec3 p = (position - aC) * o.w + aC + o.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
  holoF: 'uniform sampler2D map; uniform float uT; uniform float uOp; varying vec2 vL; varying vec4 vR; varying vec3 vC; varying float vPh; varying float vS; float hs(float n) { return fract(sin(n) * 43758.5453); }' +
    ' void main() { vec2 l = vL; l.x = fract(l.x + uT * vS); vec4 t = texture2D(map, vR.xy + l * vR.zw); float sl = .7 + .3 * step(.5, fract(vL.y * 110. - uT * 2.)); float band = smoothstep(.0, .04, fract(vL.y * .6 - uT * .22 + vPh)) * (1. - smoothstep(.04, .1, fract(vL.y * .6 - uT * .22 + vPh)));' +
    ' float fl = (.95 + .05 * sin(uT * 23. + vPh * 9.)) * (step(.008, hs(floor(uT * 4.) + vPh * 17.)) * .5 + .5); vec2 e = min(vL, 1. - vL); float fr = step(min(e.x * 1.4, e.y), .012); vec2 cn = step(e, vec2(.07)); float crn = step(min(e.x, e.y), .03) * cn.x * cn.y;' +
    ' vec3 c = t.rgb * t.a * (sl * fl + band * .8) * 1.35 + vC * (.035 + fr * .7 + crn * 1.2 + band * .05) * fl; gl_FragColor = vec4(c * uOp, 1.); }' };
function chbMats() { if (CHB.mats) return CHB.mats; const A = chbAtlas();
  const hard = chbPatch(new THREE.MeshStandardMaterial({ map: A.map, emissiveMap: A.emi, emissive: 0xffffff, emissiveIntensity: 1, metalness: .55, roughness: .55 }), false);
  const cab = chbPatch(new THREE.MeshStandardMaterial({ map: A.map, emissiveMap: A.emi, emissive: 0xffffff, emissiveIntensity: 1, metalness: .45, roughness: .36 }), true); /* (1396) a sheen so the hoses read round */
  const add = (v, f, u, side = THREE.FrontSide) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side });
  const glass = add(CHSH.glassV, CHSH.glassF, { uT: CHB.U.uT }, THREE.DoubleSide), core = add(CHSH.coreV, CHSH.coreF, { uT: CHB.U.uT, uLift: CHB.U.uLift, uCol: { value: new THREE.Color(.22, .85, 1.0) } }, THREE.DoubleSide);
  const holo = add(CHSH.holoV, CHSH.holoF, { map: { value: chbHoloAtlas() }, uT: CHB.U.uT, uOp: { value: .62 }, uCard: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 1)) } }, THREE.DoubleSide);
  const decal = chbPatch(new THREE.MeshStandardMaterial({ map: chbDecalTex(), emissiveMap: chbDecalTex(), emissive: 0xffffff, metalness: .3, roughness: .6, alphaTest: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
  return CHB.mats = { hard, cab, glass, core, holo, decal }; }
// ---- THE BACK: an eroded warehouse wall (painted: columns, girders, pipes, broken panels, grime, small lights) + a worn floor
function chbBackTex() { const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), ev = document.createElement('canvas'); ev.width = W / 2; ev.height = H / 2; const e = ev.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, W / 2, H / 2); e.scale(.5, .5);
  const R = chbRng(77); g.fillStyle = '#17151c'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 64) for (let x = 0; x < W; x += 96) { const v = 22 + R() * 14 | 0; g.fillStyle = `rgb(${v},${v - 2},${v + 6})`; g.fillRect(x + 2, y + 2, 92, 60); if (R() < .12) { g.fillStyle = '#07060a'; g.fillRect(x + 6, y + 6, 84, 52); g.strokeStyle = 'rgba(80,76,90,.5)'; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + 6 + R() * 84, y + 6 + R() * 52); g.stroke(); } }
  for (let k = 0; k < 40; k++) { const x = R() * W, y = R() * H, r = 20 + R() * 90, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, R() < .5 ? 'rgba(90,45,20,.28)' : 'rgba(0,0,0,.4)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (const x of [0, 256, 512, 768]) { g.fillStyle = '#25222c'; g.fillRect(x + 100, 0, 56, H); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 100, 0, 4, H); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 152, 0, 4, H); for (let y = 20; y < H; y += 60) { g.fillStyle = 'rgba(180,176,190,.25)'; g.fillRect(x + 108, y, 5, 5); g.fillRect(x + 144, y, 5, 5); } }
  for (const y of [90, 300]) { g.fillStyle = '#211e27'; g.fillRect(0, y, W, 26); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y + 22, W, 4); for (let x = 0; x < W; x += 40) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y + 26); g.lineTo(x + 40, y); g.stroke(); } }
  for (let k = 0; k < 14; k++) { const x = R() * W | 0, w = 6 + R() * 16 | 0; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#0c0b10'); gr.addColorStop(.4, '#3a3742'); gr.addColorStop(1, '#0c0b10'); g.fillStyle = gr; g.fillRect(x, 0, w, H); for (let y = R() * 60; y < H; y += 70 + R() * 60) { g.fillStyle = '#4a4752'; g.fillRect(x - 3, y, w + 6, 7); } }
  for (let k = 0; k < 4; k++) { const y = 150 + R() * 200, gr = g.createLinearGradient(0, y, 0, y + 14); gr.addColorStop(0, '#0c0b10'); gr.addColorStop(.4, '#3a3742'); gr.addColorStop(1, '#0c0b10'); g.fillStyle = gr; g.fillRect(0, y, W, 12 + k * 2); }
  g.fillStyle = '#e8b21c'; for (let x = 0; x < W; x += 36) { g.beginPath(); g.moveTo(x, H - 30); g.lineTo(x + 18, H - 30); g.lineTo(x + 36, H - 6); g.lineTo(x + 18, H - 6); g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,.45)'; for (let k = 0; k < 200; k++) g.fillRect(R() * W, H - 32 + R() * 26, 2 + R() * 8, 2 + R() * 4);
  const lit = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); e.fillStyle = c; e.fillRect(x, y, w, h); };
  for (let k = 0; k < 46; k++) lit(R() * W, R() * (H - 60), 3 + R() * 7, 2 + R() * 3, ['#ff2bd6', '#19e6ff', '#ffb03a', '#ff2bd6'][k % 4]);
  for (const x of [40, 430, 860]) { lit(x, 60, 60, 8, '#ff2bd6'); lit(x + 8, 72, 44, 3, '#ffd2f6'); } for (const x of [300, 640]) { lit(x, 220, 8, 50, '#19e6ff'); } for (const x of [180, 560, 940]) lit(x, 40, 24, 10, '#ffe2b0');
  for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, W, 1); }
  const map = new THREE.CanvasTexture(cv), emi = new THREE.CanvasTexture(ev); for (const t of [map, emi]) { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; } return { map, emi }; }
// the floor's REFLECTIONS (scene_wide's glossy floor): the platform's pink lights + the cyan beam pooled under it, streaks stretched toward the camera under
// the kiosks / tanks / wall lights, a pink ring round the plinth -- painted once (floor plane 26 x 20 m centred 1.5 m back; the plinth at u .5, v .575)
function chbFloorGlow() { const W = 512, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), px = x => W / 2 + x * W / 26, py = z => H * (1 - .575) + z * H / 20;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const pool = (x, z, rx, rz, c, a) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0)); g.save(); g.translate(px(x), py(z)); g.scale(rx * W / 26, rz * H / 20); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  const streak = (x, z, len, w, c, a) => { const gr = g.createLinearGradient(0, py(z), 0, py(z + len)); gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0)); g.fillStyle = gr; g.fillRect(px(x) - w * W / 52, py(z), w * W / 26, len * H / 20); };
  pool(0, 0, 3.6, 3.4, 'rgba(255,40,200,A)', .32); pool(0, .6, 1.2, 1.8, 'rgba(40,230,255,A)', .35); g.strokeStyle = 'rgba(255,60,210,.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(px(0), py(0), 3.05 * W / 26, 3.05 * H / 20, 0, 0, 7); g.stroke();
  for (const [x, z, c] of [[-3.05, .9, 'rgba(40,230,255,A)'], [3.05, .9, 'rgba(40,230,255,A)'], [-5.2, 1.3, 'rgba(40,230,255,A)'], [-5.9, .4, 'rgba(40,230,255,A)'], [5.6, 1.8, 'rgba(40,230,255,A)'], [-4.3, -1.2, 'rgba(255,40,200,A)'], [4.4, -1.2, 'rgba(255,40,200,A)'], [5.2, -.4, 'rgba(255,40,200,A)'], [-1.8, 2.6, 'rgba(255,40,200,A)'], [1.8, 2.6, 'rgba(255,40,200,A)']]) streak(x, z, 3.2, .7, c, .4);
  for (let k = 0; k < 10; k++) streak(-9 + k * 2, -7.4, 6, .25, k % 2 ? 'rgba(255,40,200,A)' : 'rgba(40,230,255,A)', .18);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function chbFloorTex() { const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), R = chbRng(9); g.fillStyle = '#1c1a21'; g.fillRect(0, 0, S, S);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const v = 26 + R() * 10 | 0; g.fillStyle = `rgb(${v},${v - 2},${v + 5})`; g.fillRect(a * 128 + 2, b * 128 + 2, 124, 124); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(a * 128, b * 128, 128, 2); g.fillRect(a * 128, b * 128, 2, 128);
    if ((a + b) % 3 === 0) { g.fillStyle = '#0a090d'; for (let k = 0; k < 7; k++) g.fillRect(a * 128 + 14, b * 128 + 14 + k * 15, 100, 7); } for (const [x, y] of [[8, 8], [118, 8], [8, 118], [118, 118]]) { g.fillStyle = 'rgba(170,166,180,.4)'; g.fillRect(a * 128 + x, b * 128 + y, 3, 3); } }
  for (let k = 0; k < 30; k++) { const x = R() * S, y = R() * S, r = 10 + R() * 60, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, R() < .4 ? 'rgba(90,45,20,.25)' : 'rgba(0,0,0,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let k = 0; k < 2500; k++) { const v = 40 + R() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v},${R() * .2})`; g.fillRect(R() * S, R() * S, 1 + R() * 3, 1); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 6); t.anisotropy = 4; return t; }
// ---- ASSEMBLY: place kit pieces, merge per material
function chbPlace(acc, id, x = 0, y = 0, z = 0, ry = 0, s = 1, arg) { const B = CHKIT[id](arg), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
  for (const k of ['h', 'c', 'g', 'k']) for (const geo of B[k] || []) { geo.applyMatrix4(m); (acc[k] || (acc[k] = [])).push(geo); } return acc; }
function chbCards(acc, cards) { acc.o = (acc.o || []).concat(cards); return acc; }
function chbMeshes(acc, root, layer = 'set') { const M = chbMats(), out = {};
  const mk = (k, mat, nm) => { if (!acc[k] || !acc[k].length) return; const L = acc[k].map(g => g.index ? g.toNonIndexed() : g), geo = mergeGeometries(L, false); for (const g of L) if (!acc[k].includes(g)) g.dispose(); for (const g of acc[k]) g.dispose(); const me = new THREE.Mesh(geo, mat); me.name = 'chb.' + nm; me.frustumCulled = false; root.add(me); out[nm] = me; };
  mk('h', M.hard, 'hard'); mk('c', M.cab, 'cables'); mk('g', M.glass, 'glass'); mk('k', M.core, 'core'); mk('d', M.decal, 'decals');
  if (out.glass) out.glass.renderOrder = 3; if (out.core) out.core.renderOrder = 2;
  if (acc.o && acc.o.length) { const gs = acc.o.map((c, i) => { const [x, y, w, h] = CHR[c.id], geo = new THREE.PlaneGeometry(c.w, c.h), n = 4, rect = [x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024];
      geo.applyMatrix4(c.m); const at = (nm, v, s) => geo.setAttribute(nm, new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => v).flat()), s));
      at('aRect', rect, 4); at('aCol', c.col || [1, .3, .85], 3); at('aPh', [i * .137], 1); at('aScr', [c.scr || 0], 1); at('aId', [c.slot ?? 0], 1); at('aC', new THREE.Vector3().setFromMatrixPosition(c.m).toArray(), 3); return geo; });
    const me = new THREE.Mesh(mergeGeometries(gs, false), M.holo); me.name = 'chb.holo'; me.frustumCulled = false; me.renderOrder = 4; root.add(me); out.holo = me; }
  if (out.hard) out.hard.onBeforeRender = (r, s, cam) => chbLights(cam, root); return out; }
const _chbV = new THREE.Vector3();
function chbLights(cam, root) { const on = CHB.q !== 'LO'; CHB.U.uFL.value = on ? 1 : 0; if (!on) return; for (let i = 0; i < 4; i++) { const L = CHL[i]; _chbV.set(L[0], L[1], L[2]); root.localToWorld(_chbV); _chbV.applyMatrix4(cam.matrixWorldInverse); CHB.U.uLP.value[i].copy(_chbV);
    const p = .85 + .15 * Math.sin(CHB.U.uT.value * 2.1 + i); CHB.U.uLC.value[i].set(L[3] * L[6] * p, L[4] * L[6] * p, L[5] * L[6] * p); } }
const chbCard = (id, w, h, x, y, z, ry = 0, o = {}) => ({ id, w, h, col: o.col, scr: o.scr, slot: o.slot, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, ry, 0)), new THREE.Vector3(1, 1, 1)) });
// the platform as placed (plinth + posts + rails), and the ring's hanging FRINGE -- shared by the composed set and the PIECE views
function chbPlatformSet(a) { chbPlace(a, 'platform');
  for (const sx of [-1, 1]) { const ap = sx * 1.6, ar = sx * 1.05; chbPlace(a, 'platform.post', Math.sin(ap) * 1.9, .46, Math.cos(ap) * 1.9, ap + Math.PI / 2); chbPlace(a, 'rails', Math.sin(ar) * 2.0, .46, Math.cos(ar) * 2.0, ar + Math.PI / 2, .9); } }
function chbFringe(push) { const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // the FRINGE under the ring (ceiling_ring_*): U-loops of segmented conduit -- dark, or with lit PINK / CYAN sections -- from the lower drum's underside,
    // orange collars at the roots; two straight CYAN tubes hang down at the front with lit ends
    { const Y = CHB.RY - .02, T = [CHT.SEGD, CHT.SEGD, CHT.SEGP, CHT.SEGD, CHT.SEGC]; /* (calm pass) mostly dark hoses */
      for (const sd of [-1, 1]) for (let k = 0; k < 7; k += (k < 2 ? 1 : 2)) { /* (calm pass) 5 a side, not 7 */ const a0 = sd * (.4 + k * .36), da = sd * (.6 + (k % 2) * .3), r = k % 2 ? 1.25 : 1.7, sag = 1.0 + (k % 3) * .3 + (k > 3 ? .25 : 0);  /* a mirrored fan of wide U-loops */
        push(chbCable(V(Math.sin(a0) * r, Y, Math.cos(a0) * r), V(Math.sin(a0 + da) * r, Y, Math.cos(a0 + da) * r), { sag, r: .045, tile: T[k % T.length], ctile: CHT.ORNG, collars: [.03, .97], pulse: .2 + k * .1, ph: k * 1.3 + sd })); }
      for (const sx of [-1, 1]) { const x = sx * .55, z = 1.05, L = 1.5; push(chbCable(V(x, Y, z), V(x + sx * .001, Y - L, z), { sag: 0, sway: .25, r: .04, tile: CHT.SEGC, ctile: CHT.ORNG, collars: [.05, .4], pulse: .5 }));
        const cap = new THREE.CylinderGeometry(.05, .05, .22, 10); chbTileUV(cap, CHT.GLOW); cap.translate(x, Y - L - .08, z); push([chbAttr(cap, CHGL.cyan, .5, () => .25)]); } }
}

// ---- THE CHAIN FRINGE (his: "those thick chunky tubes hanging from the ceiling ... if they're tubes they need to be much thinner, rigged dynamically
// with joint chains so they get hit around. Maybe spark sometimes"): thin ribbed hoses (2-3 cm) as VERLET chains under the ring, pinned at the SIDES and the
// BACK only (behind the arm mounts: nothing between the camera and the arms / the hero), U-loops pinned both ends + a few free hanging ends; gravity, a
// little air, the ARMS' bone segments push them (05r: shoulder > elbow > wrist > tool as capsules); a hard knock on a free (frayed) end throws a short
// spark -- shaped line streaks, no glow balls. ONE mesh (the cable material, positions rewritten each frame) + one LineSegments pool. Ticks only while
// the title shows the chamber (chbTick).
const CHC = { list: [], mesh: null, sp: null, spN: 28, spI: 0, segs: 12, rad: 8, rs: 40, t: 0 };
function chbChains(root) { const L = CHC.list = [], Y = CHB.RY - .03, P = (a, r) => new THREE.Vector3(Math.sin(a) * r, Y, Math.cos(a) * r), T = [CHT.SEGD, CHT.SEGD, CHT.SEGP, CHT.SEGD, CHT.SEGC, CHT.SEGD];
  for (const sd of [-1, 1]) { [[1.55, 2.05, 1.45, 1.3], [1.75, 2.35, 1.2, 1.5], [2.1, 2.6, 1.5, 1.15], [2.45, 2.95, 1.3, 1.4], [1.4, 1.9, 1.15, .95]].forEach(([a0, a1, r, sag], k) => L.push({ A: P(sd * a0, r), B: P(sd * a1, r * .95), sag, free: false, tile: T[(k + (sd > 0 ? 1 : 0)) % T.length], rr: .022 + (k % 2) * .008, ph: k * 1.7 + sd }));
    for (const [a, r, len] of [[1.65, 1.62, 1.6], [2.7, 1.35, 1.9]]) L.push({ A: P(sd * a, r), B: null, len, free: true, tile: CHT.SEGD, rr: .02, ph: a * 3 + sd }); }
  CHC.root = root; chbChainsGeo(root); }
// (re)build the one chain mesh for CHC.list (again when the arms' hoses join)
function chbChainsGeo(root) { const L = CHC.list; if (CHC.mesh) { root.remove(CHC.mesh); CHC.mesh.geometry.dispose(); CHC.mesh = null; } if (CHC.sp) { root.remove(CHC.sp.sl); CHC.sp.sl.geometry.dispose(); CHC.sp.sl.material.dispose(); CHC.sp = null; }
  const S = CHC.segs, R = CHC.rad, RS = CHC.rs, nV = L.length * (RS + 1) * (R + 1), pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = []; /* (his 1396: 'straight segments with kinks') RS render rings along a smooth curve through the S + 1 sim points */
  L.forEach((C, ci) => { const keep = C.p && C.p.length === S + 1; if (!keep) { C.p = []; C.o = []; } const base = ci * (RS + 1) * (R + 1);
    if (!keep) for (let i = 0; i <= S; i++) { const t = i / S, q = C.free ? C.A.clone().add(new THREE.Vector3(0, -C.len * t, 0)) : new THREE.Vector3().lerpVectors(C.A, C.B, t).add(new THREE.Vector3(0, -C.sag * Math.sin(Math.PI * t), 0)); C.p.push(q); C.o.push(q.clone()); }
    for (let i = 0; i <= RS; i++) for (let j = 0; j <= R; j++) { const v = base + i * (R + 1) + j; uv[v * 2] = i / RS; uv[v * 2 + 1] = j / R; if (i < RS && j < R) { const a = v, b = v + R + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    if (!keep) C.rest = C.p[0].distanceTo(C.p[1]) * (C.free ? 1 : .97); C.v0 = base; });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  L.forEach(C => { const n = (RS + 1) * (R + 1); for (let v = C.v0; v < C.v0 + n; v++) { const u = uv[v * 2], w = uv[v * 2 + 1]; const su = .125, sv = 1 / 6, t = C.tile, u0 = (t % 8) * su, v0 = 1 - (Math.floor(t / 8) + 1) * sv; uv[v * 2] = u0 + .002 + u * (su - .004); uv[v * 2 + 1] = v0 + .002 + w * (sv - .004); } });
  chbAttr(geo, CHGL.white, .4); geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(nV), 1));
  const m = new THREE.Mesh(geo, chbMats().cab); m.name = 'chb.chains'; m.frustumCulled = false; root.add(m); CHC.mesh = m;
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(CHC.spN * 6), sc = new Float32Array(CHC.spN * 6); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3).setUsage(THREE.DynamicDrawUsage));
  const sl = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sl.frustumCulled = false; sl.name = 'chb.sparks'; root.add(sl);
  CHC.sp = { sl, P: [], n: 0 }; for (let k = 0; k < CHC.spN; k++) CHC.sp.P.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }); chbChainsDraw(); }
// THE ARMS' HOSES as chains too (one owner for every hanging tube): per arm a thin cyan FEED from its ring cable anchor (CHAMBER.anchors.cables) to the
// elbow + two short pink loops from the mount into the shoulder, both ends pinned to the live bones each frame; the arms lane's own shader hoses are
// switched off while the chamber shows (RARM.cables, runtime only)
function chbChainsArms(root) { const fk = typeof RARM !== 'undefined' && !!RARM.feedOffOK; if (CHC.armsOf === (typeof ACH !== 'undefined' && ACH.arms[0]) && CHC.fk === fk) return; CHC.fk = fk; const arms = typeof ACH !== 'undefined' ? ACH.arms : []; if (!arms.length || !CHAMBER.anchors) return; CHC.armsOf = arms[0];
  CHC.list = CHC.list.filter(C => !C.arm); const W = (o, off) => () => { const v = o.getWorldPosition(new THREE.Vector3()); if (off) v.add(off); return root.worldToLocal(v); };
  arms.forEach((A, i) => { const cab = CHAMBER.anchors.cables[i], mnt = CHAMBER.anchors.ring[i]; if (!cab || !A.elbow) return;
    const mk = (pa, pb, slack, tile, rr, ph) => { const a = pa(), b = pb(), d = a.distanceTo(b), S = CHC.segs, p = [], o = []; for (let k = 0; k <= S; k++) { const t = k / S, q = new THREE.Vector3().lerpVectors(a, b, t); q.y -= Math.sin(Math.PI * t) * d * .25; p.push(q); o.push(q.clone()); }
      CHC.list.push({ arm: 1, pinA: pa, pinB: pb, A: a, B: b, p, o, rest: d * slack / S, free: false, tile, rr, ph }); };
    mk(W(cab), () => root.worldToLocal(A.elbow.localToWorld(new THREE.Vector3(0, -.42, .11))), 1.22, CHT.SEGC, .018, i * 2.1); /* the forearm attach (05r) */
    if (!(typeof RARM !== 'undefined' && RARM.feedOffOK)) for (const sx of [-1, 1]) mk(W(mnt, new THREE.Vector3(sx * .11, -.06, 0).applyQuaternion(mnt.getWorldQuaternion(new THREE.Quaternion()))), () => root.worldToLocal(A.shoulder.localToWorld(new THREE.Vector3(sx * .07, sx > 0 ? -.8 : -.66, -.16))), 1.3, CHT.SEGP, .022, i + sx); }); /* (05r) the conduits' shoulder ends: shoulder-local (+-.07, -.8 / -.66, -.16) */
  chbChainsGeo(root); }
const _ccA = new THREE.Vector3(), _ccB = new THREE.Vector3(), _ccC = new THREE.Vector3(), _ccT = new THREE.Vector3(), _ccN = new THREE.Vector3(), _ccM = new THREE.Vector3(), _ccUp = new THREE.Vector3(0, 1, 0);
function chbChainsTick(dt, root) { if (!CHC.mesh || !CHC.list.length) return; dt = Math.min(dt, 1 / 30); CHC.t += dt; const g = -6.5 * dt * dt, damp = .982, t = CHC.t;
  // the arms as capsules (chamber-local): their bone chain shoulder > elbow > wrist > tool tip
  const caps = []; if (typeof RARM !== 'undefined' && typeof RARM.capsules === 'function') { for (const c of RARM.capsules()) caps.push([root.worldToLocal(c.a.clone()), root.worldToLocal(c.b.clone()), c.r]); } /* (05r) the live arm capsules, world space */
  else if (typeof ACH !== 'undefined' && ACH.arms) for (const A of ACH.arms) { const J = [A.shoulder, A.elbow, A.wrist, A.tool].filter(Boolean); for (let k = 0; k + 1 < J.length; k++) { const a = root.worldToLocal(J[k].getWorldPosition(new THREE.Vector3())), b = root.worldToLocal(J[k + 1].getWorldPosition(new THREE.Vector3())); caps.push([a, b, k ? .13 : .17]); } }
  chbChainsArms(root); if (typeof RARM !== 'undefined') { if (RARM.feedOffOK) RARM.feedOff = true; /* (05r, agreed) they keep the short shoulder conduits, I own the long feeds */ else { if (CHC.rc === undefined) CHC.rc = RARM.cables; RARM.cables = false; } }
  for (const C of CHC.list) { const P = C.p, O = C.o, n = P.length; if (C.pinA) { C.A = C.pinA(); C.B = C.pinB(); }
    for (let i = 1; i < n; i++) { if (!C.free && i === n - 1) continue; const p = P[i], o = O[i]; _ccA.subVectors(p, o).multiplyScalar(damp); o.copy(p); p.add(_ccA); p.y += g;
      p.x += Math.sin(t * .7 + C.ph + i * .3) * .00035; p.z += Math.cos(t * .53 + C.ph * 1.3 + i * .2) * .00035; /* a little air */
      for (const [a, b, r] of caps) { _ccB.subVectors(b, a); const L2 = _ccB.lengthSq(); if (L2 < 1e-6) continue; const u = THREE.MathUtils.clamp(_ccC.subVectors(p, a).dot(_ccB) / L2, 0, 1); _ccM.copy(a).addScaledVector(_ccB, u); _ccC.subVectors(p, _ccM); const d = _ccC.length(), rr = r + C.rr;
        if (d < rr && d > 1e-5) { const pen = rr - d; p.addScaledVector(_ccC, pen / d); if (C.free && i > n - 4 && pen > .03 && Math.random() < .25) chbSpark(p, _ccC.clone().normalize()); } } }
    P[0].copy(C.A); if (!C.free) P[n - 1].copy(C.B);
    for (let it = 0; it < 4; it++) for (let i = 0; i + 1 < n; i++) { const a = P[i], b = P[i + 1]; _ccA.subVectors(b, a); const d = _ccA.length() || 1e-5, k = (d - C.rest) / d * .5; const pa = i === 0 ? 0 : 1, pb = (!C.free && i + 1 === n - 1) ? 0 : 1, w = pa + pb; if (!w) continue; _ccA.multiplyScalar(k * 2 / w); if (pa) a.add(_ccA); if (pb) b.sub(_ccA); }
    if (C.free && Math.random() < dt * .04) chbSpark(P[n - 1], _ccN.set(Math.random() - .5, -.3, Math.random() - .5).normalize()); } /* a frayed end crackles now and then */
  chbChainsDraw(); chbSparksTick(dt); }
const _ccP = new THREE.Vector3(), _ccQ = [];
function chbCR(P, u, out) { const n = P.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)], t2 = t * t, t3 = t2 * t; /* uniform Catmull-Rom through the chain points */
  out.x = .5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  out.y = .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  out.z = .5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3); return out; }
function chbChainsDraw() { const RS = CHC.rs, R = CHC.rad, pos = CHC.mesh.geometry.attributes.position, nor = CHC.mesh.geometry.attributes.normal; while (_ccQ.length <= RS) _ccQ.push(new THREE.Vector3());
  for (const C of CHC.list) { const P = C.p; for (let i = 0; i <= RS; i++) chbCR(P, i / RS, _ccQ[i]); let prevN = null;
    for (let i = 0; i <= RS; i++) { _ccT.subVectors(_ccQ[Math.min(RS, i + 1)], _ccQ[Math.max(0, i - 1)]).normalize(); if (i === 0) { _ccN.crossVectors(_ccT, _ccUp); if (_ccN.lengthSq() < 1e-6) _ccN.set(1, 0, 0); } else { _ccN.addScaledVector(_ccT, -_ccN.dot(_ccT)); } _ccN.normalize(); _ccM.crossVectors(_ccT, _ccN); /* parallel transport: no twisting */
      const u = i / RS, collar = (i === 1 || i === 2 || i === RS - 2 || i === RS - 1 || i === (RS >> 1)) ? 1.45 : 1, rib = 1 + .07 * (i % 2), r = C.rr * collar * rib * (C.free && i === RS ? .6 : 1); /* collars at the ends + the middle, ribbing between */
      for (let j = 0; j <= R; j++) { const a = j / R * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), v = C.v0 + i * (R + 1) + j, nx = _ccN.x * cs + _ccM.x * sn, ny = _ccN.y * cs + _ccM.y * sn, nz = _ccN.z * cs + _ccM.z * sn;
        pos.setXYZ(v, _ccQ[i].x + nx * r, _ccQ[i].y + ny * r, _ccQ[i].z + nz * r); nor.setXYZ(v, nx, ny, nz); } } }
  pos.needsUpdate = nor.needsUpdate = true; }
function chbSpark(p, dir) { const S = CHC.sp; if (!S) return; for (let k = 0; k < 5; k++) { const q = S.P[CHC.spI = (CHC.spI + 1) % CHC.spN]; q.p.copy(p); q.v.copy(dir).multiplyScalar(1.2 + Math.random() * 1.6).add(_ccA.set((Math.random() - .5) * 1.4, Math.random() * .8, (Math.random() - .5) * 1.4)); q.life = .25 + Math.random() * .3; } }
function chbSparksTick(dt) { const S = CHC.sp; if (!S) return; const pa = S.sl.geometry.attributes.position, ca = S.sl.geometry.attributes.color;
  S.P.forEach((q, k) => { if (q.life > 0) { q.life -= dt; q.v.y -= 6 * dt; q.p.addScaledVector(q.v, dt); } const on = q.life > 0, f = on ? Math.min(1, q.life * 4) : 0;
    pa.setXYZ(k * 2, q.p.x, q.p.y, q.p.z); pa.setXYZ(k * 2 + 1, q.p.x - q.v.x * .035, q.p.y - q.v.y * .035, q.p.z - q.v.z * .035); ca.setXYZ(k * 2, 2.4 * f, 2.0 * f, 2.6 * f); ca.setXYZ(k * 2 + 1, 2.2 * f, .4 * f, 1.8 * f); });
  pa.needsUpdate = ca.needsUpdate = true; }

// ---- THE NAME CARD (his: "the character title card should be a physical object in the scene ... on the plinth's front face, part of it ... it retracts
// every time you change character: down into a slot, a little spark, then the next one comes out"): a HOLDER designed into the front block of the plinth's
// upper tier (a chamfered frame, a hazard SLOT lip at the bottom, a pink light lip on top, two cyan emitter studs) and the CARD: one quad, the hero's
// name-card art (images/ui/heroes/<id>.webp, the same images the DOM card preloads) drawn into ONE canvas texture on the swap (no per-hero textures), a
// shader that clips it at the slot so it slides INTO the plinth. On a hero change: the card drops into the slot (ease-in, ~.18 s), the slot lip spits sparks
// (the chain fringe's line streaks), a latch clunk, the art swaps, the new card rises with a small overshoot (~.32 s); a quick flick chains cleanly.
// The DOM card hides while it shows (body.ncard3d). Perf LOOK > NAME CARD 3D / DOM (santa.ncard3d)
const CHNC = { mode: (() => { try { return localStorage.getItem('santa.ncard3d') || '3D'; } catch (e) { return '3D'; } })(), m: null, cv: null, tex: null, U: null, shown: null, want: null, ph: 'idle', t: 0, off: 0, W: .62, H: .207, Y: .905, Z: 1.8, slot: .797, lift: .045 }; /* lift: the card rides up out of its slot this far at rest (his: 'conveyor-belt up a little to show it') */ /* the card stands up off the front edge of the deck, in front of the iris housing (the face his circle marks), its slot sunk into the tier's top */
function chbCardBuild(a, root) { const W = CHNC.W, H = CHNC.H, Y = CHNC.Y, Z = CHNC.Z, h = (a.h || (a.h = []));
  h.push(chbChamfer(W + .1, .055, .12, { s: CHT.DGREY, f: CHT.PHAZ, t: CHT.DGREY, c: .015 }).translate(0, CHNC.slot - .055, Z - .02)); /* the slot lip (hazard) */
  /* (1950, Colin: 'the brackets stay up, hanging there empty' after a pick) the BRACES are their own pieces now (3 meshes on the chamber's material): the top lip rides
     down with the card, the side posts fold in on a hinge at the slot (staggered), slide in + tuck under the slot lip; reversed on BACK (chbBraceTick) */
  const mk = (geos, x, y, z) => { const g = new THREE.Group(), m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], chbMats().hard); m.frustumCulled = false; g.add(m); g.position.set(x, y, z); root.add(g); return g; };
  const top = mk([chbChamfer(W + .1, .03, .1, { s: CHT.DGREY, f: CHT.GLOW, c: .01 }, { glow: CHGL.pinkS, pulse: .4 }).translate(0, -.015, 0)], 0, Y + H / 2 + .045, Z - .03); /* the pink light lip on top (centre pivot) */
  const sides = [-1, 1].map(sx => mk([chbChamfer(.045, H + .11, .1, { s: CHT.LGREY, f: CHT.LGREY, c: .012 }), chbChamfer(.03, .03, .03, { s: CHT.GLOW }, { glow: CHGL.cyan, pulse: .7 }).translate(0, Y + H / 2 + .02 - CHNC.slot, .055)], sx * (W / 2 + .045), CHNC.slot, Z - .03)); /* a post + its stud, pivot = the hinge at the slot */
  CHNC.br = { top, sides, z0: Z - .03, y0: top.position.y, x0: sides.map(g => g.position.x), k: 0, clk: [0, 0, 0] };
  const cv = CHNC.cv = document.createElement('canvas'); cv.width = 768; cv.height = 256; const tex = CHNC.tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const U = CHNC.U = { map: { value: tex }, uOff: { value: -H - .02 }, uCut: { value: CHNC.slot }, uK: { value: 1.15 }, uT: CHB.U.uT };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, Y, Z + .04), /* (his 1363: the pink lip cut across the card's top) the card plane rides IN FRONT of the lip + posts (their fronts at Z + .02) */ new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true,
    vertexShader: 'uniform float uOff; varying vec2 vU; varying float vY; void main() { vU = uv; vec3 p = position; p.y += uOff; vY = p.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float uCut; uniform float uK; uniform float uT; varying vec2 vU; varying float vY; void main() { if (vY < uCut) discard; vec4 c = texture2D(map, vU); float sl = .94 + .06 * step(.5, fract(vU.y * 70. - uT * 1.5)); vec2 e = min(vU, 1. - vU); float rim = smoothstep(.03, .0, min(e.x * .333, e.y)) * .35; gl_FragColor = vec4(c.rgb * uK * sl + vec3(.4, .9, 1.) * rim, max(c.a, rim)); }' }));
  m.name = 'chb.namecard'; m.frustumCulled = false; m.renderOrder = 5; root.add(m); CHNC.m = m; CHNC.shown = null; CHNC.ph = 'idle'; CHNC.off = -H - .02; }
function chbCardId() { try { const nm = (selName.textContent || '').replace(/…|\.\.\.$/g, '').trim(), d = CHARS.find(c => c.name === nm); return d && NCARD.ids.includes(d.id) && NCARD.ok[d.id] !== false ? d.id : null; } catch (e) { return null; } }
function chbCardDraw(id) { const g = CHNC.cv.getContext('2d'); g.clearRect(0, 0, 768, 256); if (id) { const im = new Image(); im.src = './images/ui/heroes/' + id + '.webp?v=' + BUILD; const go = () => { if (CHNC.shown !== id) return; g.clearRect(0, 0, 768, 256); const ia = im.naturalWidth / im.naturalHeight, w = ia >= 3 ? 768 : 256 * ia, h = ia >= 3 ? 768 / ia : 256; g.drawImage(im, (768 - w) / 2, (256 - h) / 2, w, h); /* one rect for every hero (letterboxed if an art's aspect differs) */ CHNC.tex.needsUpdate = true; }; if (im.complete && im.naturalWidth) go(); else im.onload = go; }
  CHNC.tex.needsUpdate = true; }
function chbCardTick(dt) { const on = CHNC.mode === '3D' && !!CHNC.m && CHNC.m.parent && CHNC.m.parent.visible !== false;
  /* the DOM card hides only while the 3-D one is ON SCREEN (landscape's closer camera puts the plinth face below the frame: the DOM card stays there) */
  let vis = false; if (on && CHB.live && (typeof selWideCard3d === 'function' ? selWideCard3d() : innerWidth <= innerHeight)) { /* (1321) landscape: the 3-D plinth card is off (his: it covered the platform + the hero's legs) -- the DOM card goes in the right panel */ _chbA.set(0, CHNC.Y, CHNC.Z); CHNC.m.parent.localToWorld(_chbA); _chbA.project(camera); vis = Math.abs(_chbA.x) < .9 && _chbA.y > -.92 && _chbA.y < .9 && _chbA.z < 1; } document.body.classList.toggle('ncard3d', vis); if (!CHNC.m) return; CHNC.m.visible = on && (typeof selWideCard3d === 'function' ? selWideCard3d() : innerWidth <= innerHeight); /* (1611) CENTRED wide: the 3-D card in its holder */ if (!on) return;
  const want = (typeof FLOW !== 'undefined' && FLOW.steps && FLOW.step !== 'fighter') ? null : chbCardId(), /* (1493, his: the card hung behind the next menu) once a hero is PICKED it drops back into its slot (its own retract, ~.18 s + the latch) and rises again on BACK to the hero choice; a name change can't bring it back while the next menu is up */ H = CHNC.H, down = -H - .02, ease = x => x * x, back = x => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
  if (want !== CHNC.shown && CHNC.ph !== 'down') { CHNC.ph = 'down'; CHNC.t = 0; CHNC.from = CHNC.off; if (CHNC.from > -H + .02) try { if (typeof sfxCard === 'function') sfxCard('down', .18); } catch (e) {} } /* (sound) the retract whirr, only if a card is showing */
  if (CHNC.ph === 'down') { CHNC.t += dt / (want ? .18 : .3); /* (1493) the retract on a pick is a touch slower (~.3 s) */ const k = Math.min(1, CHNC.t); CHNC.off = CHNC.from + (down - CHNC.from) * ease(k);
    if (k >= 1) { CHNC.shown = want; chbCardDraw(want); try { if (typeof tsfx === 'function') tsfx('latch'); } catch (e) {} try { if (typeof sfxCard === 'function') { sfxCard('latch'); if (want) sfxCard('up', .32); } } catch (e) {} /* (sound) the chunk + the extend whirr */ if (typeof chbSpark === 'function' && CHNC.from > down + .05) for (const x of [-.3, 0, .3]) chbSpark(new THREE.Vector3(x, CHNC.slot + .01, CHNC.Z + .03), new THREE.Vector3(x * .6, .9, .7).normalize());
      CHNC.ph = want ? 'up' : 'idle'; CHNC.t = 0; } }
  else if (CHNC.ph === 'up') { CHNC.t += dt / .36; const k = Math.min(1, CHNC.t); CHNC.off = down + (CHNC.lift - down) * back(k); if (k >= 1) { CHNC.off = CHNC.lift; CHNC.ph = 'idle'; } }
  CHNC.U.uOff.value = CHNC.off; chbBraceTick(dt, want); chbCardFit(); }
// (1950) THE BRACES leave with the card: k 0 (up, holding the plaque) -> 1 (tucked). Picked (no card wanted) = 1, else 0; ~.45 s each way. Stages on k: the top lip
// rides down to the slot (0-.5) then folds shut sideways (.5-.75); the side posts swing in about their slot hinge (.12-.6, the right one a beat behind) then sink
// into the slot (.55-.95). A clack as each lands. The same curve runs backwards on BACK.
function chbBraceTick(dt, want) { const B = CHNC.br; if (!B) return; const T = want == null && typeof FLOW !== 'undefined' && FLOW.steps && FLOW.step !== 'fighter' ? 1 : 0, k0 = B.k;
  B.k = T > B.k ? Math.min(T, B.k + dt / .45) : Math.max(T, B.k - dt / .45); if (B.fk != null) B.k = B.fk; /* (debug) pinned */ const k = B.k, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, H = CHNC.H;
  const d = ss(0, .5, k), f = ss(.5, .75, k); B.top.position.y = B.y0 - (B.y0 - CHNC.slot - .02) * d; B.top.scale.set(Math.max(.001, 1 - f), 1, 1); B.top.visible = f < .999;
  B.sides.forEach((g, i) => { const sx = i ? 1 : -1, a = ss(.12 + i * .08, .6 + i * .08, k), sl = ss(.55, .95, k); g.rotation.z = sx * a * Math.PI / 2; g.position.x = B.x0[i] - sx * sl * .03; g.position.y = CHNC.slot - .1 * sl; g.position.z = B.z0 + .012 * i; /* inward across the slot (the right one stacked a hair in front), then down into it */ g.visible = sl < .999; });
  const clack = (i, at, v) => { if ((k0 < at) !== (k < at)) try { if (typeof sfxSet === 'function') sfxSet('deb_tok', v, 1.1 + i * .12, 1.25 + i * .12); if (i === 2 && typeof tsfx === 'function') tsfx('latch'); } catch (e) {} };
  if (k !== k0) { clack(0, .5, .35); clack(1, .62, .3); clack(1, .7, .3); clack(2, .95, .4); } }
// (his, 1223: "the card is CUT OFF by the big SELECT button") FIT: each frame the card + holder are scaled about the card's centre and lifted so the whole card
// sits in the gap between her soles and the top of the SELECT button on THIS screen (measured: the projected deck point under her feet, #flowgo's rect)
const _cfC = new THREE.Vector3(), _cfU = new THREE.Vector3(), _cfS = new THREE.Vector3();
function chbTitleTop() { const t = typeof FLOW !== 'undefined' && FLOW.el; if (!t || innerWidth > innerHeight || !t.classList.contains('logo') || t.offsetParent === null || !document.body.classList.contains('flowfighter') || !SELLOGO.low) return null; return t.getBoundingClientRect().top; } /* (1540) portrait: the CHOOSE YOUR BADDIE logo sits between the card and SELECT -- the card fits above it */
function chbCardFit() { const G = CHNC.m && CHNC.m.parent; if (!G) return; const btn = document.getElementById('flowgo'), r = btn && btn.offsetParent !== null ? btn.getBoundingClientRect() : null, P = G.parent;
  if (!r || !r.height || !P || CHB.feetLock == null) return; /* keep whatever fit we have (a hidden SELECT on a sub-page must not reset it) */
  // (his, 1248: "after BACK it comes back lower") ONE fit per SCREEN SIZE, taken only once the SELECT rect has held still for ~20 frames (no transitions), cached and
  // re-applied on every return -- never recomputed against a SELECT / camera mid-transition
  // (1540, his 1538 iPhone shot: the card sat LOWER, under SELECT) the key was the window size only, but the 1519 canvas fill resizes the canvas + camera
  // after boot (window size unchanged) -- a fit taken against the old canvas was re-applied for good. The key is now the canvas's OWN box + the camera aspect +
  // SELECT's top + the title logo's top; every projection maps into the canvas's real box, not innerHeight
  const cv = renderer.domElement.getBoundingClientRect(), tl = chbTitleTop(), size = [cv.left, cv.top, cv.width, cv.height, r.top, r.height, tl || 0].map(Math.round).join(':') + ':' + camera.aspect.toFixed(3), C = CHNC.fits || (CHNC.fits = {}); if (C[size]) { if (CHNC.fitKey !== size) { CHNC.fitKey = size; const F = C[size]; G.scale.setScalar(F.s); G.position.copy(F.p); CHNC.fit = F.info; } return; }
  const rk = Math.round(r.top) + ':' + Math.round(r.height); if (CHNC.rk !== rk) { CHNC.rk = rk; CHNC.rn = 0; return; } if (++CHNC.rn < 20 || !(typeof FLOW === 'undefined' || FLOW.step === 'fighter')) return;
  G.scale.setScalar(1); G.position.set(0, 0, 0); G.updateMatrixWorld(true);
  const px = v => { const q = P.localToWorld(v.clone()).project(camera); return cv.top + (1 - q.y) / 2 * cv.height; };
  _cfC.set(0, CHNC.Y + CHNC.lift, CHNC.Z); _cfU.set(0, CHNC.Y + CHNC.lift + 1, CHNC.Z); const ppm = px(_cfC) - px(_cfU); if (!(ppm > 1)) return;
  const sole = px(_cfS.set(0, CHB.DECK + .01, 0)) + 6, bot = (tl != null ? Math.min(r.top, tl) : r.top) - 14 * innerHeight / 852; /* (his: 'separate the card from SELECT') a clear ~14 px gap (on 393x852) under the card */
  const s = THREE.MathUtils.clamp((bot - sole) / ((CHNC.H + .04) * ppm), 1, 1.2), Hp = CHNC.H * s * ppm, want = Math.min(bot, sole + Hp) - Hp / 2, dy = (px(_cfC) - want) / ppm;
  const pos = new THREE.Vector3(0, (CHNC.Y + CHNC.lift) * (1 - s) + dy, CHNC.Z * (1 - s)), info = { s: +s.toFixed(2), sole: Math.round(sole), selTop: Math.round(r.top), cardTop: Math.round(want - Hp / 2), cardBot: Math.round(want + Hp / 2) };
  C[size] = { s, p: pos, info }; CHNC.fitKey = size; G.scale.setScalar(s); G.position.copy(pos); CHNC.fit = info; }
// THE COMPOSED CHAMBER (chamber-local: origin = the floor under the deck centre, +z toward the title camera). Each layer its own group (CHB <layer> switches)
// (the hitch pass) the build runs as a GENERATOR, ~6 ms of it a frame (chbBuild steps it): the atlas, the decal + hologram canvases, the materials, then a
// layer per step; the set is shown once it is whole (the title fades in meanwhile). Everything it painted is DISPOSED when play starts (chbFree) --
// nothing title-only stays in memory in game -- so a title return repaints, spread the same way
function chbBuild() { if (CHB.ready && CHB.g) return CHB.g; if (!CHB.gen) { CHB.gen = chbBuildGen(); CHB.bt0 = performance.now(); CHB.steps = 0; CHB.stepMs = []; CHB.slMax = 0; } const t0 = performance.now();
  do { CHB.steps++; const ts = performance.now(), r = CHB.gen.next(); (CHB.stepMs || (CHB.stepMs = [])).push(Math.round(performance.now() - ts)); if (r.done) { CHB.gen = null; CHB.ready = true; CHB.buildMs = Math.round(performance.now() - CHB.bt0); break; } } while (performance.now() - t0 < (CHB.budget || 6));
  CHB.slMax = Math.max(CHB.slMax || 0, performance.now() - t0); return CHB.ready ? CHB.g : null; } /* slMax: the worst slice (JAX.chb.stat) */
function* chbBuildGen() { const t0 = performance.now(); yield* chbAtlasGen(); yield; yield* chbDecalGen(); yield; chbHoloAtlas(); yield; chbMats(); yield;
  if (typeof RING !== 'undefined' && RING.capM && CHB.atlas && RING.capM.map !== CHB.atlas.map) { RING.capM.map = CHB.atlas.map; RING.capM.emissiveMap = CHB.atlas.emi; RING.capM.needsUpdate = true; } /* the ring menu's end posts: the fresh atlas */
  const root = new THREE.Group(); root.name = 'chamber'; root.userData.tkeep = 1; root.visible = false; CHB.g = root; CHB.layers = {};
  // MERGE (perf CHAMBER MERGE, default ON; his phone: 27-30 fps at ~192 title draws): the static layers' hard surface + glass go into ONE mesh each (the
  // per-layer switches then only show / hide the layers kept apart: beam light, cables, holo, decals, deck, back). OFF = a mesh per layer (the A/B)
  const MERGED = ['platform', 'ring', 'env', 'dress'], SH = {}, merge = CHB.merge !== false;
  const L = (nm, f) => { const g = new THREE.Group(); g.name = 'chb.' + nm; root.add(g); const acc = {}; f(acc); if (CHB.hubBuild && typeof conPlatGrow === 'function') conPlatGrow(nm, acc); /* (05za, hub build only) the bigger STAGE + its rising pieces */ if (merge && MERGED.includes(nm)) for (const k of ['h', 'g']) if (acc[k]) { (SH[k] || (SH[k] = [])).push(...acc[k]); delete acc[k]; }
    CHB.layers[nm] = { g, m: chbMeshes(acc, g) }; g.visible = CHB.lay[nm] !== false; };
  yield; L('deck', a => chbPlace(a, 'platform.deck'));
  yield; L('platform', a => { chbPlatformSet(a); chbPlace(a, 'platform.shaft'); });
  yield; L('ring', a => { chbPlace(a, 'ring.ceiling'); chbPlace(a, 'ring.emitter'); });
  yield; L('beam', a => chbPlace(a, 'beam'));
  yield; L('cables', a => { const V = (x, y, z) => new THREE.Vector3(x, y, z), push = geos => (a.c || (a.c = [])).push(...geos);
    /* (his, 1194: 'thick chunky tubes... must be much thinner, rigged dynamically, getting hit around') the ring fringe is the CHAIN fringe now (chbChains) */
    // the long sagging runs off to the walls + the floor runs to the consoles
    for (const [A, B, sag, o] of [[V(-2.4, 4.3, .3), V(-7.5, 6.0, -3), 1.6, {}], [V(2.4, 4.2, .2), V(7.6, 5.8, -2.5), 1.9, { r: .07 }], [V(-1.8, 4.7, -1.6), V(-5, 7.5, -7.5), 1.2, {}], [V(1.9, 4.6, -1.7), V(5.5, 7.2, -7.5), 1.5, { glow: CHGL.pinkS, r: .04 }],
      [V(-2.6, .05, .4), V(-3.3, .05, .3), 0, { r: .05, sway: 0 }], [V(2.5, .05, .6), V(3.4, .05, .5), 0, { r: .05, sway: 0 }]]) push(chbCable(A, B, Object.assign({ sag, collars: [.04, .5, .96] }, o))); });
  yield; chbChains(root);
  yield; { const g = new THREE.Group(); g.name = 'chb.card'; root.add(g); const acc = {}; chbCardBuild(acc, g); CHB.layers.card = { g, m: chbMeshes(acc, g) }; }
  yield; L('env', a => { chbPlace(a, 'env.kiosk', -3.05, 0, .6, .42); chbPlace(a, 'env.server', -4.3, 0, -1.6, .35); chbPlace(a, 'mod.cab03', -5.25, 0, -2.4, .5); chbPlace(a, 'env.fanbox', -4.7, 0, -.35, .4); chbPlace(a, 'env.fanbox', -4.7, .72, -.35, .3);
    chbPlace(a, 'env.kiosk', 3.05, 0, .6, -.42); chbPlace(a, 'env.desk', 4.3, 0, 1.6, -.7); chbPlace(a, 'env.server', 4.4, 0, -1.6, -.4); chbPlace(a, 'env.server', 5.2, 0, -.8, -.6); chbPlace(a, 'mod.tank', 4.95, 0, .3, -.3, 1, [2.0, .35, 1.6]); /* (detail pass) the first-pass pink capsule is a pink tank now */
    chbPlace(a, 'mod.hazard', -3.1, .04, -1.5, .3); chbPlace(a, 'mod.hazard', 3.1, .04, -1.45, -.3); chbPlace(a, 'mod.tank', -5.2, 0, 1.0, .3); chbPlace(a, 'mod.tank', -5.9, 0, .1, .3); chbPlace(a, 'mod.tank', 5.6, 0, 1.5, -.3);
    for (const [x, z] of [[-3.6, -.8], [3.6, -.6], [-2.2, 3.2], [2.2, 3.2], [0, -3.3], [-3.2, 2.3], [3.2, 2.0]]) chbPlace(a, 'env.floorplate', x, 0, z, 0); chbPlace(a, 'mod.grate', 0, .03, 3.9);
    for (const x of [-6, -2.2, 2.2, 6]) chbPlace(a, 'env.pipes', x, 0, -7.3, 0); for (const [x, y] of [[-4.2, 2.2], [4.0, 2.6], [-1.2, 1.4], [1.4, 1.6]]) chbPlace(a, 'env.vent', x, y, -7.35, 0); for (const [x, y] of [[-3.5, 1.2], [3.4, 1.0]]) chbPlace(a, 'mod.strip', x, y, -7.3, 0);
    for (const [x, z] of [[-3.5, -4.5], [3.5, -4.5], [0, -6.0]]) chbPlace(a, 'env.lamp', x, 7.6, z, 0); chbPlace(a, 'mod.cab03', 5.6, 0, -6.6, -.2); chbPlace(a, 'env.server', -6.2, 0, -6.4, .2); chbPlace(a, 'env.server', -5.4, 0, -6.7, .1); });
  yield; L('dress', a => { // (the kits in the room, as scene_wide): crates with their rails, wall vents + the big 03 panel, glass pipe runs + ducts on the back wall, cable brackets overhead
    chbPlace(a, 'mod.crate', 4.6, 0, -2.6, -.35); chbPlace(a, 'mod.crate', -4.9, 0, -2.0, .45); chbPlace(a, 'mod.crate', 5.9, 0, -.9, -.8);
    for (const [id, x, y, z, ry] of [['vent.03', 6.4, 3.2, -4.2, -.7], ['vent.fan2', -5.6, 2.6, -6.6, .2], ['vent.louver', -6.6, 1.4, -5.6, .5], ['vent.fan3', 3.6, 5.6, -7.2, 0], ['vent.mesh', 5.3, 1.6, -5.9, -.4], ['duct.hood', -2.6, 5.4, -7.1, 0], ['vent.louver', 1.4, 2.6, -7.2, 0]]) chbPlace(a, id, x, y, z, ry, id === 'vent.03' ? 2.2 : 1.3);
    for (const [x, y, z, L] of [[-4.6, 4.3, -7.0, 3.4], [1.2, 3.6, -7.0, 2.6]]) { const B = chbPipe(L); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)), new THREE.Vector3(1, 1, 1)); for (const k of ['h', 'g']) for (const geo of B[k]) { geo.applyMatrix4(m); (a[k] || (a[k] = [])).push(geo); } }
    for (const [x, z, ry] of [[-4.0, -4.6, .2], [4.2, -4.8, -.2]]) { const B = CHKIT['cable.bracket'](3), m = new THREE.Matrix4().compose(new THREE.Vector3(x, 6.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1.4, 1.4, 1.4)); for (const k of ['h', 'c']) for (const geo of B[k]) { geo.applyMatrix4(m); (a[k] || (a[k] = [])).push(geo); } }
    chbPlace(a, 'pipe.flange', -6.2, 0, -3.6, 0, 1.2); chbPlace(a, 'duct.turbine', 6.6, 0, -6.6, 0, 1.4); });
  yield; L('decals', a => { const D = (id, x, y, z, ry, w, o) => CHB.decal(a, id, x, y, z, ry, w, o), F = -Math.PI / 2, G = (c, k = 1) => ({ glow: c.map(v => v * k) }), at = (px, pz, ry, lx, ly, lz) => [px + Math.sin(ry) * lz + Math.cos(ry) * lx, ly, pz + Math.cos(ry) * lz - Math.sin(ry) * lx];
    // FLOOR: flow chevrons up to the plinth, CAUTION in front of the step, tape at the diagonals, bracket marks on the pads, the kiosks' numbers
    D('chevC', 0, .006, 4.6, Math.PI / 2, 1.1, { rx: F, rz: -Math.PI / 2, ...G([.3, 1.6, 2]) }); D('chevC', 0, .006, 5.8, Math.PI / 2, 1.1, { rx: F, rz: -Math.PI / 2, ...G([.3, 1.6, 2], .6) });
    D('caution', 0, .006, 3.45, 0, 1.0, { rx: F }); for (const a0 of [.8, -.8, 2.4, -2.4]) D('tape', Math.sin(a0) * 3.25, .006, Math.cos(a0) * 3.25, a0 + Math.PI / 2, 1.2, { rx: F });
    for (const [x, z] of [[-3.6, -.8], [3.6, -.6], [0, -3.3]]) D('corners', x, .045, z, 0, 1.45, { rx: F }); D('cornersC', 2.2, .045, 3.2, 0, 1.4, { rx: F, ...G([.3, 1.6, 2], .7) }); D('crossP', -2.2, .045, 3.2, 0, .8, { rx: F });
    for (const [x, n, ry] of [[-3.05, '01', .42], [3.05, '02', -.42]]) { const p = at(x, .6, ry, 0, 0, .62); D(n, p[0], .006, p[2], ry, .42, { rx: F }); }
    // the IRIS / arms: warning + danger on the plinth's front step and light posts' feet, restricted on the deck edge
    D('warning', 0, .2, 2.96, 0, .62); D('signWarn', -.48, .3, 2.95, 0, .2); D('signWarn', .48, .3, 2.95, 0, .2);
    for (const sx of [-1, 1]) { const a0 = sx * 1.6, p = [Math.sin(a0) * 2.32, .3, Math.cos(a0) * 2.32]; D('signVolt', p[0] + Math.sin(a0) * .36, .28, p[2] + Math.cos(a0) * .36, a0, .22); }
    // the TANKS' + CRATES' numbers, the radiation / bio signs on the tanks
    for (const [x, z, ry, n] of [[-5.2, 1.0, .3, '04'], [-5.9, .1, .3, '05'], [5.6, 1.5, -.3, '06']]) { const p = at(x, z, ry, 0, .4, .45); D(n, p[0], p[1] - .02, p[2], ry, .22); const q = at(x, z, ry, 0, .4, .45); D(n === '05' ? 'signBio' : 'signRad', q[0], 1.95, q[2], ry, .18); }
    for (const [x, z, ry, n] of [[4.6, -2.6, -.35, '07'], [-4.9, -2.0, .45, '08'], [5.9, -.9, -.8, '09']]) { const p = at(x, z, ry, .38, .44, .41); D(n, p[0], p[1], p[2], ry, .26); }
    // ACCESS labels on panels, ducts, servers, the kiosks
    for (const [id, x, y, z, ry, w] of [['maint', 1.4, 2.12, -7.12, 0, .62], ['coolant', -3.0, 3.95, -6.9, 0, .7], ['pwr', -5.6, 1.95, -6.48, .2, .5], ['service', -2.6, 5.0, -7.05, 0, .6], ['override', 6.2, 2.0, -4.05, -.7, .66], ['lock', 6.25, 1.72, -3.95, -.7, .5]]) D(id, x, y, z, ry, w);
    for (const [x, z, ry] of [[4.4, -1.6, -.4], [5.2, -.8, -.6]]) { const p = at(x, z, ry, 0, 1.6, .36); D('data', p[0], p[1], p[2], ry, .42); } { const p = at(-4.3, -1.6, .35, 0, 1.6, .36); D('access', p[0], p[1], p[2], .35, .42); }
    for (const [x, ry] of [[-3.05, .42], [3.05, -.42]]) { const p = at(x, .6, ry, 0, .12, .38); D('restricted', p[0], .085, p[2], ry, .44); }
    // FLOW chevrons along the glass pipe runs, the back wall's symbols + UNIT-03 (glowing), a bolted plate
    for (let k = 0; k < 3; k++) D('chevP', -5.6 + k * 1.1, 4.0, -6.98, 0, .5, G([2.6, .4, 2.2], .8)); for (let k = 0; k < 2; k++) D('chevW', 1.8 + k * 1.1, 3.3, -6.98, 0, .5);
    D('unit03', -4.0, 6.2, -7.64, 0, 2.2, G([2.2, 2.2, 2.4], .55)); D('atom', 3.0, 4.6, -7.64, 0, .8); D('gear', 5.6, 4.4, -7.64, 0, .5, G([2.6, .4, 2.2], .5)); D('hex', -1.4, 6.6, -7.64, 0, .6, G([2.6, .4, 2.2], .5));
    D('plate', -6.4, 1.2, -7.64, 0, 1.0); D('radiation', -6.6, 2.6, -7.64, 0, .55); D('stripeP', 4.6, 1.0, -7.64, 0, 1.2); D('chev3', 6.6, 2.4, -7.64, 0, .5, G([2.6, .4, 2.2], .6)); });
  yield; L('holo', a => chbCards(a, [chbCard('body', 1.35, 1.89, -2.35, 2.35, .7, .42, { slot: 0 }), chbCard('brain', 1.45, 1.04, 2.4, 2.7, .7, -.42, { slot: 1 }), chbCard('wave', 1.45, .45, 2.4, 1.92, .7, -.42, { slot: 2, scr: .05 }),
    chbCard('bars', .8, .5, -3.2, 1.55, 1.1, .55, { slot: 3 }), chbCard('reticle', .8, .5, 3.25, 3.5, .3, -.5, { slot: 4, col: [.3, .95, 1] }), chbCard('side', .5, 1.37, -3.25, 2.4, .2, .55, { slot: 5, scr: 0 }),
    chbCard('title', 3.6, .66, 0, 7.0, -6.6, 0, { slot: 6 }), chbCard('prog', 3.6, .26, 0, 6.45, -6.6, 0, { slot: 7 })]));
  yield; L('back', a => {});
  yield; if (merge) { const g = new THREE.Group(); g.name = 'chb.set'; root.add(g); CHB.layers.set = { g, m: chbMeshes(SH, g) }; }
  yield; { const B = chbBackTex(), bm = chbPatch(new THREE.MeshStandardMaterial({ map: B.map, emissiveMap: B.emi, emissive: 0xffffff, emissiveIntensity: .8, metalness: .2, roughness: .85, color: 0x6e6a7a }), false), geos = []; /* (calm pass) the back wall quieter + darker */
    const pl = (w, h, rep, x, y, z, ry) => { const p = new THREE.PlaneGeometry(w, h); const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * rep); chbAttr(p); chbAt(p, x, y, z, ry); geos.push(p); };
    pl(24, 12, 2, 0, 5.6, -7.7, 0); pl(14, 12, 1.2, -10.5, 5.6, -2.2, Math.PI / 2 - .25); pl(14, 12, 1.2, 10.5, 5.6, -2.2, -Math.PI / 2 + .25);
    const wall = new THREE.Mesh(mergeGeometries(geos, false), bm); wall.name = 'chb.wall'; wall.frustumCulled = false; wall.onBeforeRender = (r, s, cam) => chbLights(cam, root); CHB.layers.back.g.add(wall); CHB.layers.back.m.wall = wall;
    const flS = new THREE.Shape([new THREE.Vector2(-13, -10), new THREE.Vector2(13, -10), new THREE.Vector2(13, 10), new THREE.Vector2(-13, 10)]); flS.holes.push(new THREE.Path().absarc(0, -1.5, .8, 0, Math.PI * 2, true)); /* the iris shaft's hole (the plinth centre sits 1.5 m in front of the floor's centre) */
    const flG = new THREE.ShapeGeometry(flS, 24); { const P = flG.attributes.position, U = flG.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + 13) / 26, (P.getY(i) + 10) / 20); } flG.rotateX(-Math.PI / 2);
    const fl = new THREE.Mesh(flG, new THREE.MeshStandardMaterial({ map: chbFloorTex(), metalness: .8, roughness: .3, color: 0x1c1a22, envMapIntensity: .3, emissive: 0xffffff, emissiveMap: chbFloorGlow(), emissiveIntensity: 1.1 })); /* glossy, + his pink / cyan reflections painted in */ fl.name = 'chb.floor'; fl.position.set(0, -.002, -1.5); CHB.layers.back.g.add(fl); CHB.layers.back.m.floor = fl; }
  // the anchors the second worker's arms / iris / crates plug into (chamber-local)
  const Y = CHB.RY - .05; CHB.mount = { 'arm.L': new THREE.Vector3(-2.25, Y, .95), 'arm.R': new THREE.Vector3(2.25, Y, .95), 'arm.BL': new THREE.Vector3(-1.9, Y, -1.5), 'arm.BR': new THREE.Vector3(1.9, Y, -1.5), iris: new THREE.Vector3(0, CHB.DECK, 0), crate: new THREE.Vector3(0, -1.2, 0), emitter: new THREE.Vector3(0, CHB.RY - .4, 0) };
  // THE ANCHORS for the arms / iris worker (05r): Object3Ds in the chamber group (they follow it). ring[]: arm mounts on the ring's middle layer, +z toward
  // the beam, -y down (L, R, BL, BR); cables[]: the ring-side ends for each arm's hanging tubes (on the lower drum's underside, above its mount);
  // floor: the iris spot at the deck centre (+y up; the deck disc platform.deck is CHB.layers.platform -- hide it via CHAMBER.deck(false) if the iris replaces it)
  { const A = CHAMBER.anchors = { ring: [], cables: [], floor: null }, Y = CHB.RY, mk = (nm, x, y, z) => { const o = new THREE.Object3D(); o.name = 'chb.anchor.' + nm; o.position.set(x, y, z); root.add(o); return o; };
    for (const [nm, a] of [['L', -1.25], ['R', 1.25], ['BL', -2.35], ['BR', 2.35]]) { const o = mk(nm, Math.sin(a) * 2.15, Y + .05, Math.cos(a) * 2.15); o.lookAt(0, Y + .05, 0); /* lookAt on an Object3D points +z at the target */ o.updateMatrix(); A.ring.push(o);
      A.cables.push(mk('cable.' + nm, Math.sin(a) * 1.5, Y - .03, Math.cos(a) * 1.5)); }
    A.floor = mk('floor', 0, CHB.DECK, 0); A.root = root; CHAMBER.ready = true; for (const f of CHAMBER.cbs) try { f(A); } catch (e) { console.warn('chamber anchor cb', e); } }
  CHB.irisHole = true; /* the deck + floor are cut and the shaft is built (05r reads this) */
  return root; }
// THE KIT VIEW (?sb=chamber, CHAMBER VIEW KIT): the pieces laid out in rows like his sheet, each with its id on a label card
function chbKitBuild() { if (CHB.kitG) return CHB.kitG; const root = new THREE.Group(); root.name = 'chamber.kit'; root.userData.tkeep = 1; CHB.kitG = root; const a = {};
  const rows = [[['ring.ceiling', 0, 0, 0, .6], ['platform', 0, 0, 0, .55]], [['mod.ringseg', 0, 0, 0, .6], ['mod.capsule', 0, 0, 0, 1], ['mod.capsule.pink', 0, 0, 0, 1], ['mod.panel', 0, .8, 0, 1], ['mod.grate', 0, .1, 0, 1], ['mod.hazard', 0, .25, 0, 1], ['mod.strip', 0, .3, 0, 1], ['mod.slab', 0, .15, 0, 1], ['mod.cab03', 0, 0, 0, 1]],
    [['cable.hose', 0, 0, 0, 1], ['cable.cyan', 0, 0, 0, 1], ['cable.pink', 0, 0, 0, 1], ['rails', 0, 0, 0, 1], ['env.console', 0, 0, 0, 1], ['env.desk', 0, 0, 0, 1], ['env.server', 0, 0, 0, 1], ['env.fanbox', 0, 0, 0, 1], ['env.vent', 0, .4, 0, 1], ['env.floorplate', 0, 0, 0, 1], ['env.lamp', 0, .3, 0, 1]]];
  const gap = [3.4, 1.55, 1.45], ys = [4.6, 2.1, -.9]; rows.forEach((r, ri) => { let x = -(r.length - 1) * gap[ri] / 2; for (const [id, , y, , s] of r) { chbPlace(a, id, x + (ri === 0 ? (x < 0 ? -.4 : .4) : 0), ys[ri] + y - (id === 'ring.ceiling' ? CHB.RY * s : 0), 0, ri === 0 ? .35 : .4, s); x += gap[ri]; } });
  chbCards(a, [chbCard('body', .9, 1.26, -4.6, -2.6, 0, 0, { slot: 0 }), chbCard('brain', 1.1, .78, -3.4, -2.3, 0, 0, { slot: 1 }), chbCard('wave', 1.1, .34, -3.4, -2.95, 0, 0, { slot: 2, scr: .05 }), chbCard('bars', .7, .44, -2.4, -2.3, 0, 0, { slot: 3 }),
    chbCard('reticle', .7, .44, -2.4, -2.9, 0, 0, { slot: 4, col: [.3, .95, 1] }), chbCard('title', 2.4, .44, .2, -2.3, 0, 0, { slot: 6 }), chbCard('prog', 2.4, .17, .2, -2.75, 0, 0, { slot: 7 }), chbCard('side', .36, 1.0, 2.0, -2.5, 0, 0, { slot: 5 })]);
  chbMeshes(a, root); return root; }
// THE PIECE VIEW (?sb=chamber&chview=piece&chpiece=platform | platformside | ring): one piece alone on black, the camera matched to his close-up, for the
// side-by-side frames (&chshot=1 also hides the page's UI)
const CHPC = { platform: { f: a => { chbPlatformSet(a); chbPlace(a, 'platform.deck'); }, cam: [[5.4, 3.0, 8.8], [0, .55, 0]] }, platformside: { f: a => { chbPlatformSet(a); chbPlace(a, 'platform.deck'); }, cam: [[0, .9, 7.6], [0, .75, 0]] },
  kiosk: { f: a => chbPlace(a, 'env.kiosk', 0, 0, 0, -.6), cam: [[0, 1.1, 3.6], [0, .82, 0]] }, tank: { f: a => chbPlace(a, 'mod.tank'), cam: [[0, 1.3, 5.8], [0, 1.1, 0]] },
  pipes: { f: a => { const P = (id, x, y, ry = 0, rz = 0) => { const B = CHKIT[id](), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(1, 1, 1)); for (const k of ['h', 'g', 'c']) for (const geo of B[k] || []) { geo.applyMatrix4(m); (a[k] || (a[k] = [])).push(geo); } };
      P('pipe.long', -3.3, 1.0); P('pipe.short', -2.0, 2.6, 0, Math.PI / 2); P('pipe.straight', .1, 2.6, 0, Math.PI / 2); P('pipe.covered', 2.2, 2.6, 0, Math.PI / 2);
      P('pipe.elbow45', -2.3, 1.4); P('pipe.elbow90', -1.3, 1.3); P('pipe.cross', .4, 1.6); P('pipe.t', 1.9, 1.6, 0, Math.PI);
      P('pipe.flange', -3.2, -.2); P('pipe.ring', -2.0, -.1); P('pipe.ring', -1.3, -.1); P('pipe.cap', -.6, -.1); P('pipe.saddle', .8, -.2); P('pipe.saddle2', 1.8, -.2); }, cam: [[0, 1.3, 6.4], [0, 1.25, 0]] },
  cables: { f: a => { const P = (id, x, y, arg, ry = 0) => { const B = CHKIT[id](arg), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)); for (const k of ['h', 'g', 'c']) for (const geo of B[k] || []) { geo.applyMatrix4(m); (a[k] || (a[k] = [])).push(geo); } };
      P('cable.bracket', -2.4, 3.0, 4); P('cable.bracket', 1.8, 3.0, 3); P('cable.sbend', -3.6, .9, CHT.SEGC); P('cable.sbend', -2.8, .9, CHT.SEGP); P('cable.sbend', -2.0, .9, CHT.SEGD); P('cable.elbow', -.9, 1.4); P('cable.uloop', .1, 1.8, CHT.SEGC); P('cable.uloop', 1.1, 1.8, CHT.SEGP);
      P('cable.y', -.6, .5); P('cable.cross', .2, .5); P('cable.t', 1.0, .6); P('cable.clamp', 1.8, .3); P('cable.hanger', 2.6, .2);
      P('cable.run', -2.6, -.5, CHT.SEGD); P('cable.run', -2.6, -.85, CHT.SEGC); P('cable.run', -2.6, -1.2, CHT.SEGP); P('cable.bundle', .2, -.9, 2); P('cable.bundle', 2.4, -1.0, 4); }, cam: [[0, 1.0, 8.6], [0, 1.0, 0]] },
  vents: { f: a => { const P = (id, x, y, ry = 0) => chbPlace(a, id, x, y, 0, ry);
      P('vent.louver', -3.0, 3.0); P('vent.fan', -2.2, 3.0); P('vent.louver', -1.4, 3.0); P('vent.mesh', -.6, 3.0); P('vent.03', .2, 3.0); P('vent.double', 1.4, 3.1);
      P('duct.straight', -2.9, 1.8, .5); P('duct.straight', -1.8, 1.8, .5); P('duct.elbow', -.4, 1.8, .6); P('duct.cross', 1.0, 2.1); P('duct.cross', 2.3, 2.1, .4);
      P('duct.hood', -2.9, .6, .5); P('duct.hood', -1.9, .6, .3); P('duct.roof', -.6, .6); P('duct.turbine', .5, .6); P('duct.roof', 1.5, .6);
      P('vent.louver', -3.0, -.6); P('vent.mesh', -2.2, -.6); P('vent.fan', -1.4, -.6); P('vent.louver', -.6, -.6); P('vent.fan2', .6, -.6); P('vent.fan3', 2.4, -.6); }, cam: [[0, 1.4, 8.0], [0, 1.3, 0]] },
  crate: { f: a => chbPlace(a, 'mod.crate', 0, 0, 0, -.5), cam: [[0, 1.2, 3.6], [0, .6, 0]] },
  decals: { f: a => { chbDecalTex(); const ids = Object.keys(CHDC); let x = -3.4, y = 3.0; for (const id of ids) { const w = .38 * CHDC[id][4]; if (x + w > 3.6) { x = -3.4; y -= .5; } CHB.decal(a, id, x + w / 2, y, 0, 0, w, { glow: /^(chev|tri|arrow|cornersC|unit03)/.test(id) ? [.8, .8, .8] : [0, 0, 0] }); x += w + .06; } }, cam: [[0, .9, 6.6], [0, .9, 0]] },
  ring: { f: a => { chbPlace(a, 'ring.ceiling'); chbPlace(a, 'ring.emitter'); chbFringe(g => (a.c || (a.c = [])).push(...g)); }, cam: [[0, .4, 10.6], [0, 2.95, 0]] } };
function chbPieceBuild() { const id = CHB.piece in CHPC ? CHB.piece : 'platform'; if (CHB.pieceG && CHB.pieceG.userData.id === id) return CHB.pieceG; if (CHB.pieceG) { CHB.pieceG.parent && CHB.pieceG.parent.remove(CHB.pieceG); CHB.pieceG = null; }
  const root = new THREE.Group(); root.name = 'chamber.piece'; root.userData.tkeep = 1; root.userData.id = id; const a = {}; CHPC[id].f(a); chbMeshes(a, root); return CHB.pieceG = root; }
CHB.stat = () => { const s = { draws: 0, tris: 0, layers: {} }; for (const R of [CHB.view === 'KIT' ? CHB.kitG : CHB.view === 'PIECE' ? CHB.pieceG : CHB.g]) if (R && R.visible) R.traverse(o => { if (o.isMesh && o.visible && (function v(n) { for (; n; n = n.parent) if (!n.visible) return false; return true; })(o)) { const t = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; s.draws++; s.tris += t; const ln = o.parent.name; s.layers[ln] = (s.layers[ln] || 0) + Math.round(t); } });
  s.tris = Math.round(s.tris); s.buildMs = CHB.buildMs; s.steps = CHB.steps; s.worstSlice = Math.round(CHB.slMax || 0); s.feetY = +(CHB.feetY || 0).toFixed(3); s.cardFit = CHNC.fit; return s; };
// ---- THE TITLE HOOK: built on demand while the title shows it, anchored on the hero (selRoot), faced to the camera, the deck top under her feet
const _chbA = new THREE.Vector3(), _chbB = new THREE.Vector3();
function chbStudioBack() { if (!CHB.studio || typeof TQ === 'undefined' || !TQ.studio) return; CHB.studio = 0; const L = TQ.studio.L; L[0][0].color.setHex(0xfff6ee); L[0][1] = 1.25; L[1][1] = .45; L[2][0].userData.moon = undefined; } /* the title's own rig again (08 re-applies its backdrop tint) */
function chbLive() { return CHB.on && typeof selecting !== 'undefined' && selecting; }
function chbTick(dt) { const live = chbLive(); CHB.live = live; if (typeof TBAY !== 'undefined') TBAY.off = live ? (CHB.printer === 'HIDE' ? 2 : 1) : 0; /* the bay off; 2 = the printer's gantry folded too (08 twPrinterFit: it would stand inside the beam) */
  if (!live || CHB.heroLight !== 'WARM') chbStudioBack();
  if (!live || CHB.view !== 'TITLE') document.body.classList.remove('ncard3d');
  if (!live && typeof RARM !== 'undefined') { if (CHC.rc !== undefined) { RARM.cables = CHC.rc; CHC.rc = undefined; } if (RARM.feedOffOK) RARM.feedOff = false; } /* the arms' own hoses back off the title */ /* (the haze was STRETCH's own material, not the light: the title's rig stays as it was unless HERO LIGHT WARM) */
  if (!live) { for (const O of [CHB.g, CHB.kitG, CHB.pieceG]) if (O) O.visible = false; chbStudioBack(); return; }
  try { const kit = CHB.view === 'KIT', pc = CHB.view === 'PIECE'; if (pc) chbPieceBuild(); else if (kit) chbKitBuild(); else chbBuild(); const R = pc ? CHB.pieceG : kit ? CHB.kitG : CHB.ready ? CHB.g : null; if (!R) { if (CHB.g) CHB.g.visible = false; return; } /* still building (a slice a frame) */
    for (const O of [CHB.g, CHB.kitG, CHB.pieceG]) if (O && O !== R) O.visible = false; if (!R.parent) stage.add(R); R.visible = true;
    CHB.U.uT.value += dt;
    if (!kit && !pc) try { chbCardTick(dt); } catch (e) { if (!CHNC.err) { CHNC.err = 1; console.warn('name card', e); } }
    if (!kit && !pc && CHB.lay.cables) try { chbChainsTick(dt, R); } catch (e) { if (!CHC.err) { CHC.err = 1; console.warn('chamber chains', e); } }
    /* (the title worker, 1186: "the deck top sits a few cm ABOVE the hero's soles") the soles plant on whatever is at the deck centre: the iris pad (05r) if it is
       there, else the deck -- its top measured (re-checked every ~30 frames while the arms lane builds it) and the whole set lowered by it */
    if (!kit && !pc && CHB.feetLock == null && CHAMBER.anchors && typeof model !== 'undefined' && model && (CHB.feetN = (CHB.feetN || 0) + 1) % 4 === 1) { /* (his: 'the whole stage looks like it changes orientation per character') measured ONCE (08 selGround plants every hero's soles on her root), then LOCKED: the set never moves on a hero swap */ const F = CHAMBER.anchors.floor, fy = F.getWorldPosition(_chbB).y, b = new THREE.Box3();
      let top = .003; F.traverse(o => { if (o.isMesh && o.visible && /blade/i.test(o.name)) b.expandByObject(o); }); if (!b.isEmpty()) top = b.max.y - fy; /* the closed iris blades (05r) she stands on, else the deck */
      const hb = new THREE.Box3().setFromObject(model), sole = hb.min.y - (selRoot.getWorldPosition(_chbA).y); /* this hero's soles vs her root (each hero differs) */
      const id = typeof charId !== 'undefined' ? charId : 0; if (CHB.soleId !== id) { CHB.soleId = id; CHB.soleMin = Infinity; } /* the LOWEST sole seen for this hero (her dance lifts the feet: the set must not bob) */
      if (isFinite(sole) && isFinite(top)) { CHB.soleMin = Math.min(CHB.soleMin, sole); CHB.feetY = THREE.MathUtils.clamp(CHB.soleMin - top, -.3, .15); if (!CHB.feetT0) CHB.feetT0 = performance.now(); if (performance.now() - CHB.feetT0 > 2500) CHB.feetLock = CHB.feetY; /* ~2.5 s of samples on the first hero, then fixed */ } }
    if (!kit && CHB.layers.holo && CHB.layers.holo.m.holo) { const port = innerWidth < innerHeight, C = CHB.layers.holo.m.holo.material.uniforms.uCard.value, L = port ? CHB.cardsP : CHB.cardsL;
      for (let i = 0; i < C.length; i++) { const v = L[i] || [0, 0, 0, 1]; C[i].set(v[0], v[1], v[2], v[3]); } } for (const k in CHB.lay) if (CHB.layers[k]) CHB.layers[k].g.visible = CHB.lay[k]; if (CHB.layers.deck) CHB.layers.deck.g.visible = CHB.lay.platform && CHB.deckOn !== false;
    selRoot.getWorldPosition(_chbA); const back = camera.getWorldDirection(_chbB); back.y = 0; back.normalize(); R.position.set(_chbA.x, _chbA.y - CHB.DECK + (CHB.feetY || 0) - (pc ? 60 : 0), _chbA.z); /* a PIECE stands alone 60 m under the title stage */ R.rotation.set(0, Math.atan2(-back.x, -back.z), 0);
    if (stage.fog && typeof TBAY !== 'undefined') { if (!TBAY.fog) TBAY.fog = [stage.fog.color.getHex(), stage.fog.near, stage.fog.far]; stage.fog.color.setHex(0x08060d); stage.fog.near = 9; stage.fog.far = 30; }
    if (typeof TQ !== 'undefined' && TQ.bg !== 'BAY') TQ.bg = 'BAY';
    /* (his, 1174: "still washed out, the character still has a blue haze") the hero's own light: a warm KEY, a neutral FILL (the moon look's fill was cyan),
       cyan only as the RIM from behind; set every frame while the chamber shows (08 titleRender sets them only when its backdrop flag flips) */
    if (CHB.heroLight === 'WARM' && typeof TQ !== 'undefined' && TQ.studio) { const L = TQ.studio.L; L[0][0].color.setHex(0xfff0e2); L[0][1] = 1.4; L[1][0].color.setHex(0xf4efe8); L[1][1] = .5; L[2][0].color.setHex(0x7fe6ff); L[2][1] = 1.1; L[2][0].userData.moon = true; CHB.studio = 1; } /* moon = true: 08's backdrop block sees no change and leaves these alone */ /* the plain dark backdrop behind the set (BAY's), the moon art off */
  } catch (e) { if (CHB.err++ < 3) console.warn('chamber', e); /* BOOT SAFETY (it is the start screen now): a set that throws while building is dropped and the title falls back to the old bay for this session */
    if (!CHB.g || !CHB.irisHole || CHB.err > 30) { try { chbFree(); } catch (er) {} CHB.on = false; CHB.live = false; if (typeof TBAY !== 'undefined') TBAY.off = 0; console.warn('chamber: off for this session (fallback to the bay)'); } } }
stageAnim.push(() => chbTick(Math.min(.05, typeof DBG !== 'undefined' && DBG.dt ? DBG.dt : 1 / 60)));
// leaving the title: the set disposed (it rebuilds when the title comes back)
function chbFree() { const T = new Set(), M = new Set(); for (const k of ['g', 'kitG', 'pieceG']) { const R = CHB[k]; if (!R) continue; if (R.parent) R.parent.remove(R);
    R.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of o.material ? [].concat(o.material) : []) { M.add(m); for (const q in m) if (m[q] && m[q].isTexture) T.add(m[q]); if (m.uniforms) for (const u in m.uniforms) { const v = m.uniforms[u].value; if (v && v.isTexture) T.add(v); } } }); CHB[k] = null; }
  /* (the memory pass) every painted canvas + texture + material goes too: nothing title-only stays alive in play (iOS memory kills); a title return repaints */
  for (const t of [CHB.atlas && CHB.atlas.map, CHB.atlas && CHB.atlas.emi, CHB.decTex, CHB.holoTex]) if (t) T.add(t);
  if (typeof RING !== 'undefined' && RING.capM) { RING.capM.map = RING.capM.emissiveMap = null; RING.capM.needsUpdate = true; } /* the ring menu's posts share the atlas (hidden in play): re-given it by the next build */
  for (const t of T) t.dispose(); for (const m of M) m.dispose();
  for (const c of [CHB.atlas && CHB.atlas.cv, CHB.atlas && CHB.atlas.ev, CHB.decCv, CHB.holoCv]) if (c) { c.width = c.height = 1; } /* release the canvas pixels now (Safari holds them) */
  CHB.atlas = CHB.decTex = CHB.holoTex = CHB.decCv = CHB.holoCv = CHB.mats = null; CHC.list = []; CHC.mesh = null; CHC.sp = null; CHC.armsOf = null; CHNC.m = null; if (CHNC.cv) CHNC.cv.width = CHNC.cv.height = 1; CHNC.cv = CHNC.tex = null; document.body.classList.remove('ncard3d'); CHB.gen = null; CHB.ready = false; CHB.layers = {}; CHAMBER.ready = false; CHAMBER.anchors = null; CHB.feetLock = null; CHB.feetT0 = 0; CHNC.fitKey = null; }
setInterval(() => { if (typeof selecting !== 'undefined' && !selecting && (CHB.g || CHB.kitG || CHB.pieceG)) chbFree(); }, 1500);
// the sandbox views: TITLE = the game's title camera; WIDE = the whole chamber; KIT = the pieces in rows
function chbCam(cam) { if (!chbLive() || CHB.view === 'TITLE') return; const R = CHB.view === 'KIT' ? CHB.kitG : CHB.view === 'PIECE' ? CHB.pieceG : CHB.g; if (!R) return; const port = innerWidth < innerHeight;
  if (CHB.view === 'PIECE') { const C = (CHPC[CHB.piece] || CHPC.platform).cam, k = port ? 1.6 : 1; cam.position.set(C[0][0] * k, C[0][1], C[0][2] * k); R.localToWorld(cam.position); _chbA.set(...C[1]); R.localToWorld(_chbA); cam.lookAt(_chbA); cam.updateMatrixWorld(true); return; }
  const P = CHB.view === 'KIT' ? (port ? [0, 1.4, 26] : [0, 1.6, 15.5]) : (port ? [0, 2.9, 15] : [0, 2.6, 10.5]), T = CHB.view === 'KIT' ? [0, 1.2, 0] : [0, 2.5, 0];
  cam.position.set(...P); R.localToWorld(cam.position); _chbA.set(...T); R.localToWorld(_chbA); cam.lookAt(_chbA); cam.updateMatrixWorld(true); }
{ setInterval(() => { if (chbLive() && CHB.view !== 'TITLE') { if (!DBG.camHook) DBG.camHook = chbCam; } else if (DBG.camHook === chbCam) DBG.camHook = null; }, 200); }
// ---- PERF SWITCHES (LOOK)
{ const mk = (lbl, get, set) => { const b = document.createElement('button'), d = () => b.textContent = lbl + ' ' + get(); d(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); d(); }); perfRow('LOOK', b); return b; };
  mk('TITLE CHAMBER', () => CHB.on ? 'ON' : 'OFF', () => { CHB.on = !CHB.on; try { localStorage.setItem('santa.chamber3', CHB.on ? '1' : '0'); } catch (e) {} if (CHB.on && typeof TQ !== 'undefined') TQ.bg = 'BAY'; });
  mk('CHAMBER MERGE', () => CHB.merge ? 'ON' : 'OFF', () => { CHB.merge = !CHB.merge; try { localStorage.setItem('santa.chbmerge', CHB.merge ? '1' : '0'); } catch (e) {} chbFree(); });
  mk('CHAMBER HERO LIGHT', () => CHB.heroLight, () => { CHB.heroLight = CHB.heroLight === 'WARM' ? 'TITLE' : 'WARM'; try { localStorage.setItem('santa.chbhero', CHB.heroLight); } catch (e) {} });
  mk('TW HOLO IN CHAMBER', () => typeof TW !== 'undefined' ? TW.holoCh : '-', () => { if (typeof TW === 'undefined') return; TW.holoCh = { HIDE: 'DIM', DIM: 'ON', ON: 'HIDE' }[TW.holoCh] || 'HIDE'; try { localStorage.setItem('santa.tholoch', TW.holoCh); } catch (e) {} });
  mk('TITLE DRUM IN CHAMBER', () => typeof TBAY !== 'undefined' && TBAY.drum ? 'ON' : 'OFF', () => { if (typeof TBAY !== 'undefined') TBAY.drum = !TBAY.drum; });
  mk('NAME CARD', () => CHNC.mode, () => { CHNC.mode = CHNC.mode === '3D' ? 'DOM' : '3D'; try { localStorage.setItem('santa.ncard3d', CHNC.mode); } catch (e) {} });
  mk('CHAMBER Q', () => CHB.q, () => { CHB.q = CHB.q === 'HI' ? 'LO' : 'HI'; try { localStorage.setItem('santa.chbq', CHB.q); } catch (e) {} chbFree(); });
  mk('CHAMBER PRINTER', () => CHB.printer, () => { CHB.printer = CHB.printer === 'HIDE' ? 'SHOW' : 'HIDE'; });
  mk('CHAMBER VIEW', () => CHB.view + (CHB.view === 'PIECE' ? ' ' + CHB.piece : ''), () => { if (CHB.view === 'PIECE') { const K = Object.keys(CHPC), i = K.indexOf(CHB.piece); if (i < K.length - 1) { CHB.piece = K[i + 1]; return; } } CHB.view = { TITLE: 'WIDE', WIDE: 'KIT', KIT: 'PIECE', PIECE: 'TITLE' }[CHB.view]; if (CHB.view === 'PIECE') CHB.piece = 'platform'; });
  for (const k of Object.keys(CHB.lay)) mk('CHB ' + k.toUpperCase(), () => CHB.lay[k] ? 'ON' : 'OFF', () => { CHB.lay[k] = !CHB.lay[k]; }); }
if (CHB.sb) { const q = k => (location.search.match(new RegExp('[?&]' + k + '=(\\w+)')) || [])[1], v = q('chview'); if (v) CHB.view = v.toUpperCase(); CHB.piece = q('chpiece') || 'platform';
  if (q('chshot')) { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); if (typeof TLOGO !== 'undefined') TLOGO.on = false; } }
setTimeout(() => Object.assign(window.JAX, { chamber: CHAMBER, chb: CHB, chnc: CHNC, chbKit: CHKIT, chbBuild, chbFree }), 0); /* after 10 has made window.JAX */
