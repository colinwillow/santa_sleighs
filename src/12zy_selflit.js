// ================================================================ SELF-LIGHT (lane H, Colin Dec 19: "characters, weapons, items. Everything needs some self
// illumination so you could see it. It's all very dark ... some things get self illumination, but not full; things that need to actually glow can get a brighter
// illumination."). Cyanide's way (its heroes' albedo self-light HLU / ENEMY SELF-LIT ESL, the crates / barrels sweep of jax 4c6e831): the material's own
// albedo added to its output, x a level, brighter at night (the hero's .6 + .7 x night curve). One shared shader term, its own uniform per CLASS:
//   hero  = Santa, the elves, every skinned character that is not a snowman (on top of Cyanide's HLU hero term)
//   snow  = the snowmen (04d G.snow models)
//   gun   = everything hung on a skeleton that is not skinned (Gatling, rifle, pistol, a held jug) + the Gatling's own root (09k GATM)
//   prop  = milk jugs / grenades (05 nadeMat), cookies (05g2 VB), presents (05q slbGiftMesh, 12w dvGiftMesh), balloon kids + balloons (12x), crates, barrels
//   glow  = the things that really glow: additive basic / sprite materials (muzzle flash, fire puffs, beacons, rescue beams) x the level, the Christmas lights (12zx XLU.uK)
// The world (blocks, houses, ground) is NOT lit by this. A sweep every SELFL.every s finds new meshes; each material is patched once (no new material, no draw).
// Perf LOOK: SELF-LIGHT ON / OFF + one level per class. Saved in santa.selflit1 (JSON); the tuned values are the defaults.
const SELFL = { on: true, hero: .3, snow: .3, gun: .35, prop: .35, glow: 1.3, every: 2, n: 0, mats: 0, glowN: 0, ver: 1, t: 0, ms: 0 };
const SELFL_DEF = { on: SELFL.on, hero: SELFL.hero, snow: SELFL.snow, gun: SELFL.gun, prop: SELFL.prop, glow: SELFL.glow };
try { const o = JSON.parse(localStorage.getItem('santa.selflit1') || 'null'); if (o) for (const k in SELFL_DEF) if (o[k] != null) SELFL[k] = k === 'on' ? !!o[k] : +o[k]; } catch (e) {}
function slSave() { try { const o = {}; for (const k in SELFL_DEF) o[k] = SELFL[k]; localStorage.setItem('santa.selflit1', JSON.stringify(o)); } catch (e) {} }
const SLU = {};
for (const c of ['hero', 'snow', 'gun', 'prop']) SLU[c] = { get value() { return SELFL.on ? SELFL[c] * (.6 + .7 * ((typeof TIME !== 'undefined' && TIME.f) || 0)) : 0; } };
function slLit(m) { return !!m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial); }
/* A SHADOW STAYS A SHADOW (Dec 24): the street's snow is self-lit too, and that light filled every shadow on it (a full shadow was only 9 % darker: nobody stood on the ground). Where someone
   stands in the sun's way the whole colour goes down. gShade comes from look.js, already worked out: no extra read. Never on the heroes, snowmen or guns themselves */
const SLSHADE = '#ifdef SHADED\noutgoingLight *= mix(vec3(.42, .45, .6), vec3(1.0), gShade);\n#endif\n';
function slPatch(m, cls) { if (!slLit(m) || m.userData.slP) return; m.userData.slP = cls; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, U = SLU[cls];
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.uSLum = U;
    sh.fragmentShader = 'uniform float uSLum;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uSLum; /* SELF-LIGHT (12zy) */\n' + (cls === 'prop' ? SLSHADE : '') + '#include <opaque_fragment>'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + (cls === 'prop' ? '|sl1p' : '|sl1'); }; m.needsUpdate = true; SELFL.mats++; }
function slGlowMat(m) { return !!m && m.blending === THREE.AdditiveBlending && (m.isMeshBasicMaterial || m.isSpriteMaterial || m.isPointsMaterial) && m.color; }
function slGlowSet(m) { const u = m.userData; if (!u.slC0) { u.slC0 = m.color.clone(); SELFL.glowN++; } u.slK = SELFL.glow; m.color.copy(u.slC0).multiplyScalar(SELFL.glow); }
function slTag(root, cls) { if (root && root.userData) root.userData.slCls = cls; }
function slClassOf(o) { let bone = false; for (let p = o; p; p = p.parent) { if (p.userData && p.userData.slCls) return p.userData.slCls; if (p.isBone) bone = true; }
  return o.isSkinnedMesh ? 'hero' : bone ? 'gun' : null; }
const SLPROPM = new Set();
function slRegistry() {
  try { if (typeof golems !== 'undefined') for (const G of golems) if (G.snow && G.snow.m) slTag(G.snow.m, 'snow'); } catch (e) {}
  try { if (typeof KIDS !== 'undefined') for (const K of KIDS) { slTag(K.m, 'prop'); if (K.bal) { slTag(K.bal.G, 'prop'); slTag(K.bal.clip, 'prop'); } } } catch (e) {}
  try { if (typeof GATM !== 'undefined' && GATM.root) slTag(GATM.root, 'gun'); } catch (e) {}
  const add = m => { if (m && !SLPROPM.has(m)) SLPROPM.add(m); };
  try { if (typeof nadeMat !== 'undefined') add(nadeMat); } catch (e) {}
  try { if (typeof VB !== 'undefined') { add(VB.mat); if (VB.core) add(VB.core.material); } } catch (e) {}
  try { if (typeof CRATEMAT !== 'undefined') add(CRATEMAT[0]); } catch (e) {}
  try { if (typeof barrelMat !== 'undefined') { add(barrelMat); if (typeof barrelBand !== 'undefined') add(barrelBand); } } catch (e) {}
  try { if (typeof BARREL !== 'undefined' && BARREL.mat) add(BARREL.mat); } catch (e) {}
  try { if (typeof BLOD !== 'undefined' && BLOD.mat) add(BLOD.mat); } catch (e) {}
  try { if (typeof LTC !== 'undefined') { add(LTC.body); add(LTC.band); } } catch (e) {}
  try { if (typeof KIDM !== 'undefined' && KIDM.mats) for (const m of KIDM.mats.values()) add(m); } catch (e) {}
  for (const m of SLPROPM) slPatch(m, 'prop'); }
function slSweep() { const t0 = performance.now(); slRegistry();
  try { if (typeof XLU !== 'undefined' && XLU.uK) XLU.uK.value = SELFL.on ? SELFL.glow : 1; } catch (e) {}
  scene.traverse(o => { if (!(o.isMesh || o.isSprite || o.isPoints) || (o.userData && o.userData.xray)) return;
    const ms = [].concat(o.material);
    for (const m of ms) if (slGlowMat(m) && m.userData.slK !== (SELFL.on ? SELFL.glow : 1)) { if (SELFL.on) slGlowSet(m); else if (m.userData.slC0) { m.color.copy(m.userData.slC0); m.userData.slK = 1; } }
    if (o.userData.slV === SELFL.ver) return; o.userData.slV = SELFL.ver;
    const cls = slClassOf(o); if (!cls) return; for (const m of ms) slPatch(m, cls); SELFL.n++; });
  SELFL.ms = performance.now() - t0; }
function slTick(dt) { if ((SELFL.t -= dt) > 0) return; SELFL.t = SELFL.every; try { slSweep(); } catch (e) { if (!SELFL.err) { SELFL.err = String(e); console.warn('[selflit]', e); } } }
/* the presents: tag each new gift as a prop the moment it is made */
setTimeout(() => {
  try { if (typeof slbGiftMesh === 'function') slbGiftMesh = (f => function () { const g = f.apply(this, arguments); slTag(g, 'prop'); return g; })(slbGiftMesh); } catch (e) {}
  try { if (typeof dvGiftMesh === 'function') dvGiftMesh = (f => function () { const g = f.apply(this, arguments); slTag(g, 'prop'); return g; })(dvGiftMesh); } catch (e) {}
}, 0);
{ let last = performance.now(); const loop = () => { const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now; if (typeof selecting === 'undefined' || !selecting) slTick(dt); setTimeout(loop, 250); }; setTimeout(loop, 1500); }
setTimeout(() => { if (window.JAX) window.JAX.SELFL = { SELFL, sweep: slSweep, props: SLPROPM }; if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'SELF-LIGHT: ' + (SELFL.on ? 'ON (heroes, snowmen, guns, props partly self-lit; glows brighter)' : 'OFF (old: only the lights light them)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SELFL.on = !SELFL.on; slSave(); SELFL.t = 0; l(); }); perfRow('LOOK', b);
  if (typeof perfStep !== 'function') return;
  for (const [lb, k, hi] of [['SELF-LIGHT HEROES (Santa, elves)', 'hero', 1.5], ['SELF-LIGHT SNOWMEN', 'snow', 1.5], ['SELF-LIGHT GUNS', 'gun', 1.5], ['SELF-LIGHT PROPS (jugs, cookies, presents, kids)', 'prop', 1.5], ['GLOW (lights, fire, muzzle flash, beacons) x', 'glow', 3]])
    perfStep(lb + ' [' + SELFL_DEF[k] + ']', () => SELFL[k], v => { SELFL[k] = v; slSave(); if (k === 'glow') SELFL.t = 0; }, .05, k === 'glow' ? .5 : 0, hi, v => (+v).toFixed(2), 'LOOK'); }, 1700);
