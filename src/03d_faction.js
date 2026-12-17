// ---------------------------------------------------------------- FACTION COLOURS (build 598, his: "CYAN is the enemy's colour -- the power source the machines
// run on; the heroes are the opposite, pink-magenta; CYANIDE = the poison the machines made, turned against them; the world stays neutral"). A look switch
// on the perf panel: FACTION TYPES (today: each enemy kind its own colour) / CYAN vs MAGENTA (remembered, santa.faction). ONE mechanism, live (no reload):
// facPatch adds a hue turn to a material's shader -- its glow (the emissive, after every other patch has written it) and, for unlit glow materials, the
// whole colour -- driven by global uniforms, so flipping the switch is instant and TYPES restores everything exactly.
//   ENEMY side: every saturated glow -> cyan (a tiny per-kind offset keeps a hint of type; the silhouettes stay the type cue). The wasp's yellow paint too.
//   HERO side: only what is CYAN today (a hue window) -> magenta: her tracers, rockets, grenades, her own cyan glow lights; HERO HUE forced to MAGENTA.
// The sweep (every second, like the accent's) reaches every enemy (all kinds sit in golems), the centipede, the hives (+ HIVE_COLORS: the minimap / bars /
// puffs read it), the flyer bombs, and her side. The world (blocks, ground, loot, barrels) is never touched. The HUD art stays his.
const FAC = { mode: 'TYPES', modes: ['TYPES', 'CVM'], label: { TYPES: 'TYPES', CVM: 'CYAN vs MAGENTA' }, cyan: .525, magenta: .885,
  kindHue: { robot: .52, golem: .50, kasa: .54, wasp: .535, flyer: .51, walker: .495, centi: .53, hive: .525, bomb: .52 } };
try { const v = localStorage.getItem('santa.faction'); if (FAC.modes.includes(v)) FAC.mode = v; } catch (e) {}
const FACU = { uFacOn: { value: FAC.mode === 'CVM' ? 1 : 0 }, uEnCy: { value: 0 }, uEnOn: { value: 0 }, uEnHue: { value: 0 }, uEnSat: { value: 1 }, uEnVal: { value: 1 } };
/* ENEMY TINT (his, Dec 14: "ALL the robot enemies in that pink-purple style ... a region or a faction can recolour all enemies at once -- yellow region, green region,
   multiplayer team colours"): one hue turn (+ saturation / value) on EVERY enemy material's albedo AND glow, in the SAME faction patch (facPatch already reaches
   every enemy kind, the centipede, the hives, the bombs): global uniforms, so no new program per enemy (the patch's cache key moved once: fac1 -> fac2) and the
   switch is live. 0 = his textures as painted. Her side (side 'hero') is never tinted. A per-material OVERRIDE (uEnOv, turns) for factions: enemyTint(G, deg)
   (JAX.enemyTint) -- an enemy's own cloned materials (wasps, robots) take it alone; a kind that shares one material (flyers) shifts as a kind.
   Perf DEBUG: ENEMY HUE (-180..180), ENEMY SAT, ENEMY VAL, presets OFF / YELLOW / GREEN / CYAN (santa.entint). */
/* ENEMY CYAN (his, Dec 14: "CYAN is reserved as a spot colour for Cyan herself -- hair, special powers, super weapons; enemies are pink-purple, yellow and other colours").
   In the same faction patch: every enemy material's CYAN (a hue window ~150-225 deg, saturated: painted texture areas, neon, glows, eyes) is turned to THAT KIND's own
   accent (ENCY.acc: the wasps amber -- magenta on the purple skin --, robots / mechs / walkers / hives pink-magenta, kasas + bombs orange, the centipede hot pink),
   albedo + glow alike; and the enemy FX colours that go through facE (sparks, puffs, the plasma) the same way (ENCY.fx). A cleared hive's FRIENDLY cyan (05d
   HVM.friend / pulseF: hers) is left. Perf DEBUG: ENEMY CYAN REMOVED (default) / OLD (santa.enemycyan, live). */
const ENCY = { on: (() => { try { return localStorage.getItem('santa.enemycyan') !== 'OLD'; } catch (e) { return true; } })(), fx: .9,
  acc: { robot: .9, golem: .92, kasa: .07, wasp: .1, waspP: .86, flyer: .88, walker: .92, centi: .95, hive: .9, bomb: .07 } };
FACU.uEnCy.value = ENCY.on ? 1 : 0;   /* (FACU is declared above: set it here, never read ENCY before it exists) */
function encyAcc(kind) { if (kind === 'wasp' && typeof HORNET !== 'undefined' && HORNET.skin === 'PURPLE') return ENCY.acc.waspP; return ENCY.acc[kind] ?? ENCY.fx; }
const ENT = { hue: 0, sat: 1, val: 1, presets: { OFF: 0, YELLOW: 100, GREEN: 165, CYAN: -130 } };
try { const o = JSON.parse(localStorage.getItem('santa.entint') || 'null'); if (o) { if (Math.abs(o.hue) <= 180) ENT.hue = +o.hue; if (o.sat >= 0 && o.sat <= 2) ENT.sat = +o.sat; if (o.val >= .3 && o.val <= 2) ENT.val = +o.val; } } catch (e) {}
function entApply(save = true) { FACU.uEnHue.value = ENT.hue / 360; FACU.uEnSat.value = ENT.sat; FACU.uEnVal.value = ENT.val; FACU.uEnOn.value = ENT.hue !== 0 || ENT.sat !== 1 || ENT.val !== 1 ? 1 : 0;
  try { entHive(); } catch (e) {}   /* (1963) HIVE_COLORS lives in 05d: at load it is still uninitialised, and typeof on it THROWS -- that killed the boot */
  if (save) try { localStorage.setItem('santa.entint', JSON.stringify({ hue: ENT.hue, sat: ENT.sat, val: ENT.val })); } catch (e) {} }
/* the 2-D colours (minimap markers, the base bars, the spawn sparks: HIVE_COLORS hex + HDR rgb, shared with HVK) follow the same hue turn; their own base values kept,
   the minimap's colour cache cleared. Skipped in CYAN vs MAGENTA (facHive owns them there). */
function entHive() { if (typeof HIVE_COLORS === 'undefined' || FAC.mode === 'CVM') return; const C = HIVE_COLORS, B = ENT.hiveBase || (ENT.hiveBase = {}), t = new THREE.Color();
  for (const k of ['flyer', 'wasp', 'golem']) { const c = C[k]; if (!c) continue; if (!B[k]) B[k] = { hex: c.hex, rgb: c.rgb.slice() }; const b = B[k];
    c.hex = '#' + t.set(b.hex).offsetHSL(ENT.hue / 360, 0, 0).getHexString(); const m = Math.max(...b.rgb) || 1; t.setRGB(b.rgb[0] / m, b.rgb[1] / m, b.rgb[2] / m).offsetHSL(ENT.hue / 360, 0, 0);
    c.rgb.splice(0, 3, t.r * m, t.g * m, t.b * m);
    const K = typeof HVK !== 'undefined' && HVK[k]; if (K && K.rgb && K.rgb !== c.rgb) { if (!b.krgb) b.krgb = K.rgb.slice(); const km = Math.max(...b.krgb) || 1; t.setRGB(b.krgb[0] / km, b.krgb[1] / km, b.krgb[2] / km).offsetHSL(ENT.hue / 360, 0, 0); K.rgb.splice(0, 3, t.r * km, t.g * km, t.b * km); } }   /* the minimap reads HVK[kind].rgb */
  if (typeof MAPKC !== 'undefined') for (const k in MAPKC) delete MAPKC[k]; }
entApply(false); { let n = 0; const iv = setInterval(() => { try { entHive(); clearInterval(iv); } catch (e) { if (++n > 120) clearInterval(iv); } }, 500); }
function enemyTint(G, deg) { const root = G && (G.m || (G.flyer && (G.flyer.root || G.flyer.g)) || (G.robot && G.robot.root) || (G.wasp && G.wasp.root) || G.root); if (!root || !root.traverse) return 0; let n = 0; if (G) G.tintHue = deg;
  root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) for (const m of [].concat(o.material)) if (m && m.userData && m.userData.facU) { m.userData.facU.uEnOv.value = (deg || 0) / 360; n++; } }); return n; }
const FACFN = `uniform float uFacOn, uFacHue, uFacWin, uFacPaint, uEnOn, uEnHue, uEnSat, uEnVal, uEnOv, uEnSide, uEnCy, uEnCyH;
vec3 facHsv(vec3 c) { vec4 K = vec4(0., -1. / 3., 2. / 3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1e-10)), d / (q.x + 1e-10), q.x); }
vec3 facRgb(vec3 c) { vec3 p = abs(fract(c.xxx + vec3(1., 2. / 3., 1. / 3.)) * 6. - 3.); return c.z * mix(vec3(1.), clamp(p - 1., 0., 1.), c.y); }
vec3 facHue(vec3 c) { if (uFacOn < .5) return c; float M = max(c.r, max(c.g, c.b)); if (M < 1e-4) return c; vec3 h = facHsv(c / M);
  float w = smoothstep(.22, .4, h.y) * (uFacWin > .5 ? 1. - smoothstep(.06, .11, abs(fract(h.x - .52 + .5) - .5)) : 1.);   /* hero: only the cyans; enemy: every saturated hue */
  return w <= 0. ? c : mix(c, facRgb(vec3(uFacHue, h.y, 1.)) * M, w); }
vec3 enCyan(vec3 c) { if (uEnCy < .5 || uEnSide < .5 || uEnCyH < 0.) return c; float M = max(c.r, max(c.g, c.b)); if (M < 1e-4) return c; vec3 h = facHsv(c / M);   /* ENEMY CYAN: the cyan window -> the kind's accent */
  float d = abs(fract(h.x - .515 + .5) - .5), w = smoothstep(.2, .32, h.y) * (1. - smoothstep(.075, .11, d)); return w <= 0. ? c : mix(c, facRgb(vec3(uEnCyH, h.y, 1.)) * M, w); }
vec3 enTint(vec3 c) { if (uEnSide < .5 || (uEnOn < .5 && uEnOv == 0.)) return c; float M = max(c.r, max(c.g, c.b)); if (M < 1e-4) return c * uEnVal; vec3 h = facHsv(c / M);   /* ENEMY TINT: hue turn + sat / val, albedo + glow */
  return facRgb(vec3(fract(h.x + uEnHue + uEnOv), clamp(h.y * uEnSat, 0., 1.), 1.)) * M * uEnVal; }
`;
function facPatch(m, side, hue, cyh) { if (!m || !m.isMaterial || m.userData.facP || m.isShaderMaterial) return; const lit = m.isMeshStandardMaterial || m.isMeshPhysicalMaterial, basic = m.isMeshBasicMaterial;
  if (!lit && !basic) return; m.userData.facP = side;
  const U = { uFacHue: { value: hue }, uFacWin: { value: side === 'hero' ? 1 : 0 }, uFacPaint: { value: side === 'paint' ? 1 : 0 }, uEnOv: { value: 0 }, uEnSide: { value: side === 'hero' ? 0 : 1 }, uEnCyH: { value: cyh ?? ENCY.fx } }; m.userData.facU = U;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, FACU, U);
    if (lit && sh.fragmentShader.indexOf('#include <lights_physical_fragment>') >= 0) sh.fragmentShader = FACFN + sh.fragmentShader.replace('#include <lights_physical_fragment>',
      'totalEmissiveRadiance = enTint(enCyan(facHue(totalEmissiveRadiance))); if (uFacPaint > .5) diffuseColor.rgb = facHue(diffuseColor.rgb); diffuseColor.rgb = enTint(enCyan(diffuseColor.rgb));   /* FACTION + ENEMY TINT (after every emissive patch) */\n#include <lights_physical_fragment>');
    else if (basic && sh.fragmentShader.indexOf('#include <opaque_fragment>') >= 0) sh.fragmentShader = FACFN + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = enTint(enCyan(facHue(outgoingLight)));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|fac3'; }; m.needsUpdate = true; }
// HIVE_COLORS (05d: the minimap markers, the bars, the puffs + each kind's shared neon material): cyan in CVM, restored in TYPES
function facHive(on) { if (typeof HIVE_COLORS === 'undefined') return; const C = HIVE_COLORS;
  if (!FAC.hiveOrig) { FAC.hiveOrig = {}; for (const k of ['flyer', 'wasp', 'golem']) FAC.hiveOrig[k] = { hex: C[k].hex, rgb: C[k].rgb.slice(), neon: C[k].neon ? C[k].neon.color.clone() : null, krgb: typeof HVK !== 'undefined' && HVK[k] && HVK[k].rgb ? HVK[k].rgb.slice() : null }; }
  const CY = { flyer: ['#38e4ff', [.5, 2.2, 2.9]], wasp: ['#4ff0ff', [.6, 2.5, 2.8]], golem: ['#30d8ff', [.4, 2.0, 2.9]] };
  for (const k of ['flyer', 'wasp', 'golem']) { const O = FAC.hiveOrig[k], c = C[k];
    if (on) { c.hex = CY[k][0]; c.rgb.splice(0, 3, ...CY[k][1]); if (c.neon) c.neon.color.setRGB(...CY[k][1]); }
    else { c.hex = O.hex; c.rgb.splice(0, 3, ...O.rgb); if (c.neon && O.neon) c.neon.color.copy(O.neon); }
    if (O.krgb && HVK[k].rgb !== c.rgb) HVK[k].rgb.splice(0, 3, ...(on ? CY[k][1] : O.krgb)); }   /* the minimap reads HVK[kind].rgb ... */
  if (typeof MAPKC !== 'undefined') for (const k in MAPKC) delete MAPKC[k]; }   /* ... and caches it: re-read */
function facSweep() { const deep = (root, side, hue) => root && root.traverse && root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) for (const m of [].concat(o.material)) facPatch(m, side, hue); });
  if (typeof golems !== 'undefined') for (const G of golems) { if (!G) continue; const kind = G.robot ? 'robot' : G.wasp ? 'wasp' : G.flyer ? 'flyer' : G.kasa ? 'kasa' : G.centi ? 'centi' : G.walker || G.spider ? 'walker' : 'golem';
    if (G.centi) continue; deep(G.m || (G.flyer && (G.flyer.root || G.flyer.g)) || (G.robot && G.robot.root) || (G.wasp && G.wasp.root), kind === 'wasp' ? 'paint' : 'enemy', FAC.kindHue[kind], encyAcc(kind)); }
  if (typeof cenShellMat !== 'undefined') { facPatch(cenShellMat, 'enemy', FAC.kindHue.centi, encyAcc('centi')); facPatch(cenBandMat, 'enemy', FAC.kindHue.centi, encyAcc('centi')); facPatch(cenEyeMat, 'enemy', FAC.kindHue.centi, encyAcc('centi')); }
  if (typeof HVM !== 'undefined') for (const k in HVM) facPatch(HVM[k], 'enemy', FAC.kindHue.hive, k === 'friend' || k === 'pulseF' ? -1 : encyAcc('hive'));   /* a cleared hive's cyan is hers: kept */
  if (typeof HVK !== 'undefined') for (const k in HVK) for (const n in HVK[k]) { const v = HVK[k][n]; if (v && v.isMaterial) facPatch(v, 'enemy', FAC.kindHue.hive, encyAcc(k)); }
  if (typeof fbombs !== 'undefined') for (const B of fbombs) deep(B.m || B.g, 'enemy', FAC.kindHue.bomb, encyAcc('bomb'));
  if (typeof robots !== 'undefined') for (const R of robots) { if (R.beam) facPatch(R.beam.material, 'enemy', FAC.kindHue.robot, encyAcc('robot')); if (R.aim) facPatch(R.aim.material, 'enemy', FAC.kindHue.robot, encyAcc('robot')); }   /* (build 602) their beams */
  /* HER side: only what is cyan today turns magenta */
  if (typeof bulMat !== 'undefined') facPatch(bulMat, 'hero', FAC.magenta);
  if (typeof grenades !== 'undefined') for (const N of grenades) deep(N.m, 'hero', FAC.magenta);
  if (typeof rockets !== 'undefined') for (const R of rockets) deep(R.m, 'hero', FAC.magenta);
  if (window.JAX && window.JAX.model) deep(window.JAX.model, 'hero', FAC.magenta); }
function facSet(m) { if (!FAC.modes.includes(m)) return; const was = FAC.mode; FAC.mode = m; const on = m === 'CVM'; FACU.uFacOn.value = on ? 1 : 0;
  try { localStorage.setItem('santa.faction', m); } catch (e) {} facHive(on);
  if (typeof heroHueSet === 'function' && typeof HUE !== 'undefined') { if (on) { if (HUE.mode !== 'MAGENTA') { FAC.hueWas = HUE.mode; heroHueSet('MAGENTA'); } } else if (was === 'CVM' && FAC.hueWas) { heroHueSet(FAC.hueWas); FAC.hueWas = null; } }
  document.body.classList.toggle('fac', on); if (facSet.lbl) facSet.lbl();
  scene.traverse(o => { const m = o.material; if (m && m.userData && m.userData.facBase !== undefined && m.uniforms && m.uniforms.col) m.uniforms.col.value.set(facH(m.userData.facBase)); }); }   /* (build 602) the waypoint beacon */
/* (1653, the combat A/B's worst frame: a new ROBOT's first draw compiled its body + glass -- the same as the wasp in 1534: the faction patch came on facSweep's
   1 s tick, after the first draw) every enemy that joins golems is patched AT ONCE (facSweep skips what is already patched): its first program is its last */
setTimeout(() => { try { if (typeof golems !== 'undefined' && !golems._facP) { const gp = golems.push.bind(golems); golems.push = (...a) => { const r = gp(...a); try { facSweep(); } catch (e) {}
      /* (1658) ...and the rest of an enemy's patches, NOW and in the order the boot enemies got them (faction, hit flash, accent, GI): the program key is
         built in patch order, so a new robot's first draws compiled the half-patched '…fac1|ac1' variant (the combat A/B's 241 ms frame) */
      try { for (const G of a) { const R0 = G && (G.m || (G.flyer && (G.flyer.root || G.flyer.g)) || (G.robot && G.robot.root) || (G.wasp && G.wasp.root)); if (!R0) continue;
          R0.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && typeof ehitPatch === 'function') ehitPatch(m); });
          if (typeof accentSweep === 'function') accentSweep(true); if (typeof giSweep === 'function') giSweep(R0); } } catch (e) {} return r; }; golems._facP = 1; } } catch (e) {} }, 0);
setTimeout(() => { facSweep(); facSet(FAC.mode); setInterval(facSweep, 1000);
  const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'); facSet.lbl = () => b.textContent = 'FACTION ' + FAC.label[FAC.mode]; facSet.lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); facSet(FAC.modes[(FAC.modes.indexOf(FAC.mode) + 1) % FAC.modes.length]); }); row.appendChild(b);
  if (window.JAX) window.JAX.fac = { FAC, set: facSet, sweep: facSweep }; }, 0);
// (build 602) the per-call FX colours: spark rgb arrays, puff / ring hexes, CSS strings, THREE.Colors. facE = the enemy side (every saturated colour ->
// cyan), facH = her side (only what is cyan -> magenta). Both return their input untouched in TYPES, so a call site wrapped in them is unchanged by default.
const _fcC = new THREE.Color(), _fcH = {};
function facCol(x, side) { if (x == null) return x; let r, g, b, M = 1, kind = typeof x;
  if (kind === 'number') { _fcC.setHex(x); r = _fcC.r; g = _fcC.g; b = _fcC.b; } else if (kind === 'string') { if (x[0] !== '#') return x; _fcC.set(x); r = _fcC.r; g = _fcC.g; b = _fcC.b; }
  else if (Array.isArray(x)) { if (x.length < 3) return x; [r, g, b] = x; } else if (x.isColor) { r = x.r; g = x.g; b = x.b; } else return x;
  M = Math.max(r, g, b); if (M < 1e-4) return x; _fcC.setRGB(r / M, g / M, b / M); _fcC.getHSL(_fcH); const s = (M - Math.min(r, g, b)) / M; if (s < .25) return x;
  if (side === 'hero') { const d = Math.abs(((_fcH.h - .52 + 1.5) % 1) - .5); if (d > .11) return x; }
  if (side === 'cyan') { const d = Math.abs(((_fcH.h - .515 + 1.5) % 1) - .5); if (d > .1) return x; }   /* (ENEMY CYAN) only the cyans */
  _fcC.setHSL(side === 'hero' ? FAC.magenta : side === 'cyan' ? ENCY.fx : FAC.cyan, _fcH.s, _fcH.l); const o = [_fcC.r * M, _fcC.g * M, _fcC.b * M];
  if (kind === 'number') return _fcC.setRGB(o[0], o[1], o[2]).getHex(); if (kind === 'string') return '#' + _fcC.setRGB(o[0], o[1], o[2]).getHexString();
  if (Array.isArray(x)) return x.length > 3 ? [...o, ...x.slice(3)] : o; return new THREE.Color(o[0], o[1], o[2]); }
function facE(x) { return FAC.mode === 'CVM' ? facCol(x, 'enemy') : ENCY.on ? facCol(x, 'cyan') : x; }   /* (ENEMY CYAN) an enemy FX colour's cyan -> magenta */
function facH(x) { return FAC.mode === 'CVM' ? facCol(x, 'hero') : x; }
// the grid warp's paint colour per cause (03b WKCOL): in CVM her warps paint magenta, the enemies' cyan (the resting ramp goes neutral there, uWfFac)
function facWarp(hex, kind) { return FAC.mode !== 'CVM' ? hex : kind === 'robot' ? 0x30e0ff : 0xff3ad2; }

setTimeout(() => { if (window.JAX) { window.JAX.ENT = ENT; window.JAX.enemyTint = enemyTint; window.JAX.entApply = entApply; if (typeof HORNET !== 'undefined') window.JAX.HORNET = HORNET; } if (typeof perfStep !== 'function') return;
  perfStep('ENEMY HUE (all enemies)', () => ENT.hue, v => { ENT.hue = v; entApply(); }, 10, -180, 180, v => (v > 0 ? '+' : '') + v + '\u00b0', 'DEBUG');
  perfStep('ENEMY SAT', () => ENT.sat, v => { ENT.sat = +v.toFixed(2); entApply(); }, .1, 0, 2, v => 'x' + v.toFixed(1), 'DEBUG');
  perfStep('ENEMY VAL', () => ENT.val, v => { ENT.val = +v.toFixed(2); entApply(); }, .1, .3, 2, v => 'x' + v.toFixed(1), 'DEBUG');
  if (typeof perfRow === 'function') { const cb = document.createElement('button'), cl = () => cb.textContent = 'ENEMY CYAN: ' + (ENCY.on ? 'REMOVED (cyan is hers: enemy cyans -> each kind\'s accent)' : 'OLD (the enemies keep their cyan)'); cl();
    cb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ENCY.on = !ENCY.on; FACU.uEnCy.value = ENCY.on ? 1 : 0; try { localStorage.setItem('santa.enemycyan', ENCY.on ? 'REMOVED' : 'OLD'); } catch (er) {} cl(); }); perfRow('DEBUG', cb); }
  if (typeof perfRow === 'function') { const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap';
    for (const [k, h] of Object.entries(ENT.presets)) { const b = document.createElement('button'); b.textContent = 'ENEMY ' + k; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ENT.hue = h; ENT.sat = 1; ENT.val = 1; entApply(); }); row.appendChild(b); }
    perfRow('DEBUG', row);
    const hb = document.createElement('button'), hl = () => hb.textContent = 'HORNET SKIN: ' + (typeof HORNET === 'undefined' ? '?' : ({ YELLOW: 'YELLOW (his 2K paint at 1K)', PURPLE: 'PURPLE (his pink-purple paint)', OFF: 'OFF (the model\'s own + the old recolour)' })[HORNET.skin] + ' -- new wasps; the hive colours on reload'); hl();
    hb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (typeof HORNET === 'undefined') return; const V = ['YELLOW', 'PURPLE', 'OFF']; HORNET.skin = V[(V.indexOf(HORNET.skin) + 1) % 3]; try { localStorage.setItem('santa.hornet2', HORNET.skin); } catch (er) {} if (HORNET.on) hornetTex(); hl(); }); perfRow('DEBUG', hb); } }, 0);
