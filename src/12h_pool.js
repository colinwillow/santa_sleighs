// ================================================================ CITY PERF (Colin, Dec 14: "pretty regularly I get down to about 15 fps just playing the normal game
// ... anytime I skate through the city and come up on an enemy, even though I've seen 100 of them already, the textures rebuild for that enemy. Use a POOL").
// Measured headless (tools/cityperf.mjs: the same 60-90 s skate + fight through the city every run): 26-34 programs compiled IN PLAY after a full warm-up.
//
// PROGRAM KEEP (the "100th enemy rebuilds" itself): three.js counts how many materials use each shader program, and DESTROYS the program when the last one
// is disposed. Enemies / drops / death pieces dispose their materials on a kill (04 dropFree / robotFree ..), so when the last kasa of a wave died, the
// kasa's programs were deleted -- and the next kasa compiled them AGAIN (a 50-1200 ms freeze on the phone, every time the city ran out of one kind). Worse,
// a ShaderMaterial's key is the id of its SOURCE TEXT in three's shader cache, and that entry is forgotten too when its last material goes: the next drop
// core / spark / goggles shader got a NEW id = a new key = a new program, even with the program kept. PROGRAM KEEP: every program three makes is held
// (its use count +1, once: it never reaches 0, so it is never destroyed), and the shader-source cache never forgets a source (its delete is a no-op), so a
// thing compiled once in play is never compiled again in this session. Held from the play loader's fade on (the warm-up's throwaway programs are still freed):
// the resident count is what play itself uses (5-min city run: 41 programs new in play either way, but 84 LINKS without the keep = 43 rebuilds of freed ones). Perf PERFORMANCE: PROGRAM KEEP (santa.pkeep, default ON; OFF =
// three's own release, next load).
const PKEEP = { on: (() => { try { return localStorage.getItem('santa.pkeep') !== '0'; } catch (e) { return true; } })(), kept: 0, stages: null, held: 0 };
function pkeepHub() { return typeof selecting !== 'undefined' && selecting || (typeof CON !== 'undefined' && CON && CON.on && CON.st !== 'gone'); }   /* the title / the hub: every hero swap makes its own programs -- never held there */
function pkeepScan() { if (!PKEEP.on || !(typeof PLOAD !== 'undefined' && PLOAD.ms > 0) || pkeepHub() || PKEEP.off) return;   /* (Dec 14, his crashes on program count) held only from the loader's fade: the warm-up's throwaways are still freed, the resident set stays what play uses */ const L = renderer.info.programs; if (!L || (L.length === PKEEP.n && (PKEEP.c = (PKEEP.c || 0) + 1) % 20)) return; PKEEP.n = L.length; for (let i = 0; i < L.length; i++) { const p = L[i]; if (p && !p._pkeep) { p._pkeep = 1; p.usedTimes++; PKEEP.kept++; } } }
if (PKEEP.on) { /* the shader-source cache: found by its shape on its first set (key = the source text, value = { id, code, usedTimes }), its delete made a no-op */
  const set0 = Map.prototype.set; const hook = () => { Map.prototype.set = function (k, v) { if (typeof k === 'string' && v && v.code === k && typeof v.id === 'number' && 'usedTimes' in v && !this._pkeep) {
      this._pkeep = 1; this.delete = function () { PKEEP.held++; return false; }; PKEEP.stages = this; Map.prototype.set = set0; } return set0.call(this, k, v); }; };
  hook(); try { renderer.domElement.addEventListener('webglcontextrestored', () => { PKEEP.stages = null; hook(); }); } catch (e) {}   /* a restored context builds new caches */
  { const r0 = renderer.render.bind(renderer); renderer.render = function (s, c) { const r = r0(s, c); pkeepScan(); return r; }; }
  { const c0 = renderer.compile.bind(renderer); renderer.compile = function (...a) { const r = c0(...a); pkeepScan(); return r; }; } }
// ONE COMPILE PATH (Dec 15, the program census: 389 programs live in a city fight, only 126 of them drawn in 30 s, and 63 of the 64 'srgb' ones -- the CANVAS
// path -- never drawn at all): with the LOOK on, play and the title draw every scene into the look's linear render target (look.js postDraw), never straight
// onto the canvas; but ~25 warm-ups (pickWarm / warmObj / the hive / goggles / sewer / arena / blades / puck ... renderer.compile with no target bound)
// compiled each material for the canvas too: a second program per material that nothing uses. CPATH: a compile made while no render target is bound and
// the LOOK is on goes to a 4 x 4 linear target (the same key the look's target gives -- 10 wuPathCompile's), so it compiles what play will draw. Plain
// LOOK (KL.on false) = untouched. Perf PERFORMANCE: ONE COMPILE PATH (santa.cpath, default ON; OFF = next load).
const CPATH = { on: (() => { try { return localStorage.getItem('santa.cpath') !== '0'; } catch (e) { return true; } })(), n: 0, rt: null };
if (CPATH.on) { const c1 = renderer.compile; renderer.compile = function (...a) { if (!(typeof KL !== 'undefined' && KL.on) || renderer.getRenderTarget() !== null) return c1.apply(this, a);
  if (!CPATH.rt) CPATH.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); CPATH.n++; renderer.setRenderTarget(CPATH.rt); try { return c1.apply(this, a); } finally { renderer.setRenderTarget(null); } }; }
setTimeout(() => { if (window.JAX) window.JAX.CPATH = CPATH; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ONE COMPILE PATH: ' + (CPATH.on ? 'ON (warm-ups compile for the look\'s target only; ' + CPATH.n + ' redirected)' : 'OFF (warm-ups also compile a canvas copy)') + ' -- next load'; l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CPATH.on = !CPATH.on; l(); try { localStorage.setItem('santa.cpath', CPATH.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.PKEEP = PKEEP; if (typeof perfRow !== 'function') return; const b = document.createElement('button'),
  l = () => b.textContent = 'PROGRAM KEEP: ' + (PKEEP.on ? 'ON (' + PKEEP.kept + ' programs held, ' + PKEEP.held + ' source forgets stopped: nothing compiles twice)' : 'OFF (three frees a program with its last material)') + ' -- next load'; l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PKEEP.on = !PKEEP.on; l(); try { localStorage.setItem('santa.pkeep', PKEEP.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);

// PLAY REHEARSAL 2 (the first-time variants): the play loader (10) already spawns a wasp, a flyer and a golem far away under the cover; the city run still
// compiled ~30 programs IN PLAY, each the first of its kind: a KASA's body + its death pieces (05 flingK, the 'mk' shards = its skinned materials on plain
// meshes), a MECH's blow-apart pieces, a golem WALKER HIVE + its plinth (the city's chunk hives), the SKY FREIGHTER (built on her first approach, never in
// the warm), every LOOT drop kind, the JET pickup, a BARREL's batched pieces (the warm breaks one only on FULL; phones run LIGHT). wuPlay2 (called by the
// play loader, after its own rehearsal, still 600 m away under the cover, sound muted): makes each of them, two warm passes (look / GI / hit / accent
// patches + the late sweeps that add a patch a half-second later), kills / breaks them, two more warm passes over the pieces, then removes every trace.
// Perf PERFORMANCE: PLAY REHEARSAL 2 (santa.wu2, default ON; the readout says how many programs it added and how long it took).
const WU2 = { on: (() => { try { return localStorage.getItem('santa.wu2') !== '0'; } catch (e) { return true; } })(), n: 0, ms: 0, err: '' };
async function wuPlay2(ax, az, frame, wait) { if (!WU2.on) return; const t0 = performance.now(), p0 = renderer.info.programs.length, y0 = camera.position.y, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const T = (n, f) => { if (HOMEW && /freighter|kasa|wasp|flyer|walker|chunks|jet|debris families/.test(n)) return null; const a = renderer.info.programs.length; try { return f(); } catch (e) { WU2.err += n + ' '; console.warn('[wu2] ' + n, e); return null; } finally { WU2.st.push(n + ' ' + (renderer.info.programs.length - a)); } };
  /* (phones) warmAll is skipped under SAFE BOOT / LOW WARM (10 LOWWARM.act: every phone boots SAFE) -- so this rehearsal compiles what IT made itself:
     every scene child added since it began, shown + un-culled for the call, on the path play draws with (10 wuPathCompile) */
  const kids0 = new Set(scene.children); const own = () => scene.children.filter(o => !kids0.has(o) || (WU2.mb && WU2.mb.includes(o)));
  const warm = (extra = []) => { newObjPatch(scene); try { warpSweep(); kSweep(scene); ehitSweep(); accentSweep(true); giSweep(scene); } catch (e) {} if (!LOWWARM.act()) { try { renderer.shadowMap.needsUpdate = true; } catch (e) {} warmAll(); return; }   /* (Dec 16) the shadow map re-drawn in that warm render: the shadow-DEPTH programs of what the rehearsal made */
    /* (Dec 16) + the WARM STUBS parked below the world (the drone model at y -60, 12c DMOD.warm: 'warmAll compiles it' -- but phones skip warmAll, so its
       program + 20 textures came with the first drone) */
    const parked = scene.children.filter(o => !o.isLight && o.position.y < -40 && o.visible !== false);
    /* (Dec 16, phone leftovers: the city's pipes, the goggles' x-ray set, a street piece -- in the scene at load but off screen / hidden, so a phone (no
       warmAll) compiled each the first time it came into view) every top-level set with a material that has NO program yet joins this warm (shown +
       un-culled for it). Only on the phone path, once (WU2.unc), and never her own root (her gear is warmed by the loader). */
    if (!WU2.unc) { WU2.unc = 1; const P = renderer.properties; for (const o of scene.children) { if (o.isLight || o.isCamera || (typeof GFROOT !== 'undefined' && o === GFROOT) || parked.includes(o)) continue; let need = false;
        o.traverse(c => { if (need || !c.material) return; for (const m of [].concat(c.material)) { const pr = m && P.get(m); if (m && (!pr || !pr.currentProgram)) { need = true; break; } } }); if (need) { parked.push(o); WU2.uncN = (WU2.uncN || 0) + 1; } } }
    const sh = [], cu = []; for (const o of [...own(), ...extra, ...parked]) { o.traverse(c => { if (!c.visible && !c.isLight) { c.visible = true; sh.push(c); } if (c.frustumCulled) { c.frustumCulled = false; cu.push(c); } }); try { wuPathCompile(o, scene); } catch (e) {} }
    /* (Dec 16, the hitch log: shadow-DEPTH programs -- the barrel pieces' batch, death pieces -- were compiled on their first real draw: compile() makes none)
       one real render, into a 4 x 4 target, shadows on: every un-culled new thing is drawn into the shadow map + the target (hidden under the loader) */
    try { const pv = renderer.getRenderTarget(); if (!CPATH.rt) CPATH.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(CPATH.rt); try { renderer.render(scene, camera); } finally { renderer.setRenderTarget(pv); } WU2.rend = (WU2.rend || 0) + 1; } catch (e) {}
    for (const c of sh) c.visible = false; for (const c of cu) c.frustumCulled = true; };
  WU2.st = []; const combo0 = { n: COMBO.n, t: COMBO.t, best: COMBO.best }, motes0 = POWER.motes.length, volts0 = LOOT.volts, d0 = drops.length, c0 = CORES.length;
  T('freighter', () => { if (typeof sfBuild === 'function') sfBuild(); });
  const G = T('mech', () => addGolem(ax - 4, az + 4, 0));
  T('mech batch', () => { if (MBAT.on && mbatBuild()) for (const k in MBAT.I) { const I = MBAT.I[k]; I.count = 1; I.setMatrixAt(0, new THREE.Matrix4().makeTranslation(ax - 4, y0, az + 4)); I.visible = true; WU2.mb = (WU2.mb || []).concat(I); } });
  T('loot', () => { let i = 0; const at = () => V(ax - 6 + (i++ % 4) * 1.5, y0, az - 6 - Math.floor(i / 4) * 1.5);
    lootDrop('volts', at()); lootDrop('health', at()); lootDrop('ammo', at(), 'rifle'); for (const g of ['rifle', 'mg', 'shotgun', 'rpg']) T('loot ' + g, () => lootDrop('weapon', at(), g));
    for (const k of Object.keys(PWD)) T('loot ' + k, () => lootDrop('power', at(), k)); });   /* (Dec 16) every power-up, the DRONES too: one loaded its model + 22 textures mid-play */
  /* (Dec 16, the desktop hitch log: a wasp's death compiled the debris of a PJ block style -- 'pj1|wf2|ac1|klook3|gi2' -- made the first time that style
     shatters) one real debris chip of EVERY block family, so their meshes exist and take their patches the way play does (the next frames' sweeps) */
  const NEW16 = (() => { try { return localStorage.getItem('santa.wu2new') !== '0'; } catch (e) { return true; } })();   /* (A/B: santa.wu2new = 0 skips the two Dec 16 steps) */
  if (NEW16) T('debris families', () => { const fams = new Set(['stone', 'moss', 'tile', 'orange']); for (let i = 0; i <= 10; i++) fams.add('pj' + i); try { for (const k of Object.keys(FAM)) if (k !== 'pjall') fams.add(k); } catch (e) {}
    for (const f of fams) try { spawnDebris(ax - 10, y0 + 3, az - 10, 0, 1, 0, 0x808080, .3, 1.5, 4, f); } catch (e) {} WU2.fams = fams.size; });
  /* (Dec 16, the desktop hitch log: walking on compiled the street grid's materials -- a new chunk's road / grit with its own patch mix) three not-yet-
     loaded chunks of HER district (4 chunks out: past the load radius, so the walk would build them later) built now, held through the warm (ch.keepT), then
     left to the chunk unloader */
  WU2.ch = []; if (NEW16) T('chunks ahead', () => { if (typeof genChunk !== 'function') return; const cs = CH.size, bx = Math.round(player.pos.x / cs), bz = Math.round(player.pos.z / cs);
    for (const [dx, dz] of [[4, 0], [-4, 1], [1, -4]]) { const k = (bx + dx) + ',' + (bz + dz); if (chunks.has(k)) continue; try { const ch = genChunk(bx + dx, bz + dz); if (ch) { ch.keepT = performance.now() + 30000; WU2.ch.push(ch); } } catch (e) {} } });
  T('jet pickup', () => { if (typeof addJetPickup === 'function') { const n = jetPickups.length; addJetPickup(ax + 8, az - 8); WU2.jet = jetPickups.slice(n); } });
  T('barrel', () => { if (typeof barrelBreak === 'function') barrelBreak({ pos: V(ax + 6, y0, az - 3), ry: 0 }); });
  await frame(); await frame(); T('warm1', () => warm()); await wait(600); T('warm2', () => warm()); await frame();
  /* SKIN TWINS: a skinned enemy's death pieces (04 waspDie / kasaDie: its body cut into plain meshes) draw its materials WITHOUT skinning -- a second program
     per material. Every skinned material in the scene, patched as play has it, is drawn once more on a plain box here. */
  T('skin twins', () => { const box = new THREE.BoxGeometry(.1, .1, .1), seen = new Set(), L = []; scene.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) if (m && !seen.has(m) && !m.isMeshBasicMaterial && !m.isShaderMaterial && !/skinning_vertex/.test(String(m.onBeforeCompile))) {   /* (2096) not the unlit / skin-only patches (12e's shield: objectNormal exists only when skinned) */ seen.add(m); const p = new THREE.Mesh(box, m); p.position.set(ax, y0, az); L.push(p); } });
    for (const p of L) scene.add(p); try { warm(); } finally { for (const p of L) scene.remove(p); box.dispose(); } WU2.twins = L.length; });
  WU2.st.push('mech ' + !!(G && G.mech));
  T('mech kill', () => { if (G && G.alive) hurtGolem(G, 999, V(0, 0, 1)); }); T('core', () => dropCore(V(ax, y0 + 1, az - 9)));
  await frame(); await frame(); T('warm3', () => warm()); await wait(500); T('warm4', () => warm()); await frame();
  /* every trace gone: the hive, the drops, the jet pickup, the combo / volts / motes the kills gave */
  /* (Dec 16) the programs of everything this rehearsal made are HELD before it frees them (the core, the pieces, the hive): PROGRAM KEEP only holds from the
     loader's fade, so freeing them here destroyed them (the desktop hitch log: the drop core compiled again on the first kill) */
  T('hold', () => { if (!PKEEP.on) return; const P = renderer.properties, held = new Set(); for (const o of own()) o.traverse(c => { for (const m of c.material ? [].concat(c.material) : []) { const pr = m && P.get(m); if (pr && pr.programs) for (const p of pr.programs.values()) held.add(p); } });
    for (const p of held) if (p && !p._pkeep) { p._pkeep = 1; p.usedTimes++; PKEEP.kept++; } WU2.held = held.size; });
  T('chunks let go', () => { for (const ch of WU2.ch || []) ch.keepT = 0; });
  T('mech batch reset', () => { for (const I of WU2.mb || []) { I.count = 0; I.visible = false; } WU2.mb = null; });
  T('core free', () => { for (const C of CORES.splice(c0)) dropFree(C.g, C.beam, C.floor); });
  T('drops free', () => { for (const D of drops.splice(d0)) if (D.m && D.m.parent) D.m.parent.remove(D.m); });
  T('jet free', () => { for (const J of WU2.jet || []) { for (const o of [J.m, J.ring]) if (o && o.parent) o.parent.remove(o); for (const L of [jetPickups, CUR && CUR.pickups]) { const i = L ? L.indexOf(J) : -1; if (i >= 0) L.splice(i, 1); } } WU2.jet = null; });
  POWER.motes.length = Math.min(POWER.motes.length, motes0); Object.assign(COMBO, combo0); LOOT.volts = volts0;
  WU2.n = renderer.info.programs.length - p0; WU2.ms = Math.round(performance.now() - t0); console.log('[wu2] +' + WU2.n + ' programs, ' + WU2.ms + ' ms | ' + WU2.st.join(', ') + (WU2.err ? ' (failed: ' + WU2.err + ')' : '')); }
setTimeout(() => { if (window.JAX) window.JAX.WU2 = WU2; if (typeof perfRow !== 'function') return; const b = document.createElement('button'),
  l = () => b.textContent = 'PLAY REHEARSAL 2 (kasa, mech, walker hive, freighter, loot, jet, barrel under the loader): ' + (WU2.on ? 'ON' + (WU2.ms ? ' (+' + WU2.n + ' programs, ' + WU2.ms + ' ms)' : '') : 'OFF') + ' -- next load'; l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WU2.on = !WU2.on; l(); try { localStorage.setItem('santa.wu2', WU2.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);

// BLAST FX BUDGET (Colin, Dec 14 on 2041: "idle 60-62 fps; shoot ONE barrel -> ~30 fps; an enemy breaking -> ~40; several at once far worse; the CRT filter makes no
// difference"). Measured headless (cityperf --eval boom): one barrel's 2 s after cost +9 ms of CPU but +60 % frame time -- the GPU, FILLING the blast's puffs:
// 03 explode makes 16 fireballs (up to R x 1.3 = 4 m across) + 14 smoke clouds (up to R x 1.8 = 6 m) + 18 sparks, groundFx 12-30 more, each a screen-filling
// transparent quad for ~2 s at full resolution, drawn again in the hi-res "fx over her" pass. PFX (default OFF until his phone A/B: headless swiftshader can't measure fill): a BIG puff (it grows past PFX.big
// m) is kept 1 in PFX.keep (its alpha raised so the cloud reads as dense), and at most PFX.max big ones live at once (more = skipped, the small sparks always
// stay). Perf PERFORMANCE: BLAST FX BUDGET (santa.pfx: ON / OFF) + the live count on the chip.
const PFX = { on: (() => { try { const v = localStorage.getItem('santa.pfx'); return v === null ? MEMSAFE.low : v === '1'; }   /* a phone: the cap is always ON. Build 228 only had it through the memory DEGRADE below, which stopped tripping once memory went under the limit */ catch (e) { return true; } })(), big: 1.5, keep: 2, max: 22, k: 1.35, i: 0, skip: 0, live: 0 };
function pfxLive() { let n = 0; for (const P of PARTS) if (P.live && P.s1 >= PFX.big) n++; return PFX.live = n; }
puff = (f => function (p, v, life, s0, s1, c0, c1, add, a = 1, drag, rise) { if (PFX.on && s1 >= PFX.big) { if ((!PFX.all && (PFX.i++ % PFX.keep) !== 0) || pfxLive() >= PFX.max) { PFX.skip++; return; } if (!PFX.all) a = Math.min(1, a * PFX.k); }
  return f.call(this, p, v, life, s0, s1, c0, c1, add, a, drag, rise); })(puff);
// BLAST LIGHT (03 flash): ONE point light lives in the scene for the blasts. three evaluates every point light in EVERY lit pixel whatever its intensity, so it
// costs all the time, not only during a blast. OFF (next load) takes it out of the scene before anything compiles (no recompile in play): blasts lose their
// orange light on the walls, every lit pixel loses one light. Default ON (the look). Perf PERFORMANCE: BLAST LIGHT (santa.blight).
const BLIGHT = { on: (() => { try { return localStorage.getItem('santa.blight') !== '0'; } catch (e) { return true; } })() };
if (!BLIGHT.on) try { scene.remove(flash); } catch (e) {}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { PFX, BLIGHT, pfxLive }); if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), l = () => b.textContent = 'BLAST FX BUDGET: ' + (PFX.on ? 'ON (big fire / smoke 1 in ' + PFX.keep + ', max ' + PFX.max + ' live; ' + PFX.live + ' now, ' + PFX.skip + ' skipped)' : 'OFF (every puff)'); l(); setInterval(l, 1000);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PFX.on = !PFX.on; l(); try { localStorage.setItem('santa.pfx', PFX.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }
  if (typeof perfStep === 'function') perfStep('BLAST FX: MAX BIG PUFFS LIVE', () => PFX.max, v => { PFX.max = v; }, 4, 4, 120, v => v + '', 'PERFORMANCE');
  { const b = document.createElement('button'), l = () => b.textContent = 'BLAST LIGHT: ' + (BLIGHT.on ? 'ON (one point light, in every lit pixel)' : 'OFF (no blast light on the walls)') + ' -- next load'; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLIGHT.on = !BLIGHT.on; l(); try { localStorage.setItem('santa.blight', BLIGHT.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }
  if (typeof perfStep === 'function') perfStep('DEBRIS CAP (barrel pieces live)', () => BARREL.soft, v => { BARREL.soft = v; BARREL.hard = Math.max(v + 10, Math.round(v * 1.4)); try { localStorage.setItem('santa.debcap', v); } catch (e) {} }, 10, 20, 120, v => v + ' (hard ' + BARREL.hard + ')', 'PERFORMANCE');
}, 0);
try { const v = +localStorage.getItem('santa.debcap'); if (v >= 20 && v <= 120) { BARREL.soft = v; BARREL.hard = Math.max(v + 10, Math.round(v * 1.4)); } } catch (e) {}
// THE CHIP (12f fpsChip): live debris / FX / lights, so a phone shows what a fight costs
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { let lit = 0; scene.traverseVisible(o => { if (o.isLight && o.intensity > 0) lit++; }); let fx = 0; for (const P of PARTS) if (P.live) fx++;
  x = '\nFX ' + fx + ' puffs (' + pfxLive() + ' big' + (PFX.on ? ', budget ' + PFX.max : '') + ') · debris ' + (debris.length + (typeof BARREL !== 'undefined' ? BARREL.pieces.length : 0)) + (RPH.on ? ' · rapier ' + RPH.bodies.length : '') + ' · lights lit ' + lit + (PKEEP.on ? ' · keep ' + PKEEP.kept : ''); } catch (e) {}
  return fc.call(this, fps, worst, (more || '') + x); })(fpsChip);
setTimeout(() => { if (window.JAX) window.JAX.WSH = WSH; }, 0);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { WGF: typeof WGF !== 'undefined' ? WGF : null, WARPO: WARP, warpTickF: () => warpTick, wsTickF: () => wsTick }); }, 0);

// GRID WARP LITE (Colin, Dec 14: one barrel = 60 -> 30 fps). Measured after one barrel (cityperf --eval): the grid's spring SHEETS (03b WSheet, 48 x 48 nodes,
// the ground sheet + the far one) cost the most of warpTick: every 1/60 s of lag owes one more sim step (up to 3 a frame), so a slow frame makes the next one
// slower; then the lines are rebuilt as Catmull-Rom curves (WSH.sd segments an edge) and uploaded. LITE: at most ONE sheet step a frame (at 60 fps nothing
// changes; below it the ripple runs a little slower instead of costing more), and straight edges (1 segment, next load: half the rebuild). FULL = as before.
// Headless, warp ms a frame FULL -> LITE: idle 2.1 -> 1.4, the 2 s after one barrel 7.0 -> 4.6, after four 4.6 -> 2.7. Perf LOOK: GRID WARP FULL / LITE (santa.gwlite).
const GWL = { lite: (() => { try { const v = localStorage.getItem('santa.gwlite'); return v === null ? MEMSAFE.low : v === 'LITE'; } catch (e) { return false; } })() };   /* phones (LOW) default LITE: images/perf/grid_warp_full_vs_lite_2045.webp */
if (GWL.lite) WSH.sd = 1;
wsTick = (f => function (dt) { if (!GWL.lite) return f.call(this, dt); if (WSH.acc >= 1 / 60) WSH.acc = 1 / 60 - 1e-6; return f.call(this, Math.min(dt, 1 / 60)); })(wsTick);
setTimeout(() => { if (window.JAX) window.JAX.GWL = GWL; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GRID WARP: ' + (GWL.lite ? 'LITE (one sheet step a frame, straight edges)' : 'FULL (catch-up steps, curved edges)') + ' -- straight edges: next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWL.lite = !GWL.lite; l(); try { localStorage.setItem('santa.gwlite', GWL.lite ? 'LITE' : 'FULL'); } catch (er) {} }); perfRow('LOOK', b); }, 0);

// PROGRAM KEEP RELEASE: every held program gets its use back; one no material uses any more is destroyed as three would have (12h HARD BUDGET, the hub).
function pkeepRelease(why) { const L = renderer.info.programs; if (!L) return 0; let n = 0, freed = 0;
  for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; if (!p || !p._pkeep) continue; p._pkeep = 0; n++; if (--p.usedTimes === 0) { L[i] = L[L.length - 1]; L.pop(); try { p.destroy(); } catch (e) {} freed++; } }
  PKEEP.kept = 0; PKEEP.n = -1; PKEEP.rel = (PKEEP.rel || 0) + freed; if (n) console.log('[pkeep] released', n, 'freed', freed, why || ''); return freed; }
setInterval(() => { try { if (PKEEP.on && pkeepHub() && PKEEP.kept) pkeepRelease('hub / title'); } catch (e) {} }, 1000);

// ================================================================ HARD BUDGET (Colin's iPhone, Dec 14: killed in play at 53-131 s, every run; the black box at death: programs 418-441,
// textures 150-162 MB -- iOS kills the page past its GPU-process memory, with no warning). Every HBUD.ms in play: live programs (three's list) and GPU texture MB
// (12f GMEM, what was really uploaded). Over HBUD.progs: the held programs go back (PROGRAM KEEP stops holding: what no material uses is freed now) + the
// DEGRADE set. Over HBUD.tex: the DEGRADE set. DEGRADE (cosmetics, nothing gameplay): BLAST FX BUDGET on, every blast drawn cheap (03 BLB.force: no shock ring /
// ground fx, a quarter of the puffs), the debris cap halved. Back under 90 % of
// both for HBUD.calm s: the set is undone. The black box logs each trip ('BUDGET ...'). Defaults: a phone (LOW) 410 programs (2101: +30 for what the 2100 rehearsal now compiles up front instead of on first sight) / 135 MB; elsewhere off.
// Perf PERFORMANCE: HARD BUDGET (santa.hb) + its two caps (steps). The chip: 'budget' with the live numbers.
const HBUD = { on: (() => { try { const v = localStorage.getItem('santa.hb'); return v === null ? MEMSAFE.low : v === '1'; } catch (e) { return false; } })(),
  progs: (() => { try { return +localStorage.getItem('santa.hbp') || 410; } catch (e) { return 410; } })(), tex: (() => { try { return +localStorage.getItem('santa.hbt') || 135; } catch (e) { return 135; } })(),
  ms: 1000, calm: 20, deg: false, trips: 0, t0: 0, last: '', mb: 0, p: 0, keep: null };
function hbudTexMB() { let t = 0; try { for (const v of GMEM.m.values()) t += v.b; } catch (e) {} return t / 1048576; }
function hbudDegrade(on, why) { if (HBUD.deg === on) return; HBUD.deg = on;
  if (on) { HBUD.keep = { pfx: PFX.on, blb: BLB.force, soft: BARREL.soft, hard: BARREL.hard }; PFX.on = true; BLB.force = true; BARREL.soft = Math.max(20, Math.round(BARREL.soft / 2)); BARREL.hard = Math.max(30, Math.round(BARREL.hard / 2)); HBUD.trips++;
    HBUD.last = why; try { bbEv('BUDGET ' + why); } catch (e) {} console.warn('[budget] DEGRADE', why); }
  else if (HBUD.keep) { PFX.on = HBUD.keep.pfx; BLB.force = HBUD.keep.blb; BARREL.soft = HBUD.keep.soft; BARREL.hard = HBUD.keep.hard; HBUD.keep = null; console.log('[budget] back to full'); } }
setInterval(() => { if (!HBUD.on || selecting || (typeof PLOAD !== 'undefined' && PLOAD.on)) return; try {
  const p = HBUD.p = renderer.info.programs.length, mb = HBUD.mb = Math.round(hbudTexMB()), now = performance.now();
  if (p > HBUD.progs) { if (PKEEP.kept) pkeepRelease('budget'); PKEEP.off = true; }
  const over = p > HBUD.progs || mb > HBUD.tex; if (over) { HBUD.t0 = now; hbudDegrade(true, (p > HBUD.progs ? 'progs ' + p + '/' + HBUD.progs : '') + (mb > HBUD.tex ? ' tex ' + mb + '/' + HBUD.tex + ' MB' : '')); }
  else if (HBUD.deg && p < HBUD.progs * .9 && mb < HBUD.tex * .9 && now - HBUD.t0 > HBUD.calm * 1000) { hbudDegrade(false); PKEEP.off = false; } } catch (e) { console.warn('[budget]', e); } }, HBUD.ms);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { HBUD, pkeepRelease }); if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'HARD BUDGET: ' + (HBUD.on ? 'ON (' + HBUD.progs + ' programs / ' + HBUD.tex + ' MB; now ' + HBUD.p + ' / ' + HBUD.mb + (HBUD.deg ? ' -- DEGRADED: ' + HBUD.last : '') + ', trips ' + HBUD.trips + ')' : 'OFF'); l(); setInterval(l, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HBUD.on = !HBUD.on; if (!HBUD.on) { hbudDegrade(false); PKEEP.off = false; } l(); try { localStorage.setItem('santa.hb', HBUD.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b);
  if (typeof perfStep === 'function') { perfStep('HARD BUDGET: PROGRAMS', () => HBUD.progs, v => { HBUD.progs = v; try { localStorage.setItem('santa.hbp', v); } catch (e) {} }, 10, 250, 600, v => v + '', 'PERFORMANCE');
    perfStep('HARD BUDGET: TEXTURE MB', () => HBUD.tex, v => { HBUD.tex = v; try { localStorage.setItem('santa.hbt', v); } catch (e) {} }, 5, 80, 300, v => v + ' MB', 'PERFORMANCE'); } }, 0);
fpsChip = (fc => function (fps, worst, more) { let x = ''; try { if (HBUD.on) x = ' · budget ' + HBUD.p + '/' + HBUD.progs + ' progs ' + HBUD.mb + '/' + HBUD.tex + ' MB' + (HBUD.deg ? ' DEGRADED' : ''); } catch (e) {} return fc.call(this, fps, worst, (more || '') + x); })(fpsChip);
setTimeout(() => { if (window.JAX) window.JAX.GMEM = GMEM; }, 0);

// ================================================================ MECH BATCH (Colin, Dec 14: "a POOL ... they can be literal instances"). The city's walker hives keep ~40-60
// mechs round her; each mech drew its 6 rigid parts as 6 meshes (+ 6 again in the shadow pass): ~150 of the ~410 draws in view (cityperf --nofight census).
// Every mech shares the same 6 part geometries and ONE material (04 mechSkin: MECH2.parts + MECH2.mat), so: 6 InstancedMeshes, one a part; each frame (just
// before the world draw) every shown mech's part matrices are copied in, and its own part meshes are hidden from the draw (kept for the rig / the
// blow-apart / hits: nothing else changes). 6 draws for every mech on screen (+6 shadow). The instanced material runs the very same patch chain as MECH2.mat
// (look / GI / faction / accent / hit flash), with the two world-position patches (hit flash, layers) taught the instance matrix. Past MBAT.cap mechs the rest
// draw as before. Perf PERFORMANCE: MECH BATCH (santa.mbatch, default ON) + its live count.
const MBAT = { on: (() => { try { return localStorage.getItem('santa.mbatch') !== '0'; } catch (e) { return true; } })(), cap: 96, K: ['torso', 'head', 'armL', 'armR', 'legL', 'legR'], I: null, mat: null, n: 0, hid: new Set(), warm: false };
function mbatMat() { const B = MECH2.mat; if (!B) return null; const m = B.clone(); m.userData = B.userData;   /* the SAME flags: no sweep patches it a second time */
  m.onBeforeCompile = function (sh, r) { if (B.onBeforeCompile) B.onBeforeCompile.call(this, sh, r);
    sh.vertexShader = sh.vertexShader.replace(/modelMatrix \* vec4\(transformed, 1\.0?\)/g, 'modelMatrix * instanceMatrix * vec4(transformed, 1.)').replace(/mat3\(modelMatrix\) \* objectNormal/g, 'mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal'); };
  m.customProgramCacheKey = function () { return (B.customProgramCacheKey ? B.customProgramCacheKey.call(B) : '') + '|mbat1'; }; return m; }
function mbatBuild() { if (MBAT.I || !MECH2.parts || !MECH2.mat) return false; const mat = MBAT.mat = mbatMat(); if (!mat) return false; MBAT.I = {};
  for (const k of MBAT.K) { const g = MECH2.parts[k]; if (!g) continue; const I = new THREE.InstancedMesh(g, mat, MBAT.cap); I.count = 0; I.frustumCulled = false; I.castShadow = true; I.receiveShadow = true; I.userData.shKeep = 1; I.name = 'mech batch ' + k;
    I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(I); MBAT.I[k] = I; } return true; }
function mbatShown(o) { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === scene) return true; } return false; }
const _mbF = new THREE.Frustum(), _mbM = new THREE.Matrix4(), _mbS = new THREE.Sphere();
function mbatTick() { if (!MBAT.on || selecting) { if (MBAT.n) mbatOff(); return; } if (!MBAT.I && !mbatBuild()) return; let n = 0;
  camera.updateMatrixWorld(); _mbF.setFromProjectionMatrix(_mbM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const cp = camera.position;   /* per-mech cull: in view, or near enough to throw a shadow into it */
  for (const G of golems) { if (!G.mech || !G.m || !G.rig || n >= MBAT.cap) continue; const parts = G._mbP || (G._mbP = MBAT.K.map(k => G.rig[k] && G.rig[k].children.find(c => c.userData.mechPart === k)));
    if (!mbatShown(G.m)) continue; _mbS.center.set(G.pos.x, G.pos.y + 1, G.pos.z); _mbS.radius = 1.8; const inV = _mbF.intersectsSphere(_mbS) || G.pos.distanceToSquared(cp) < 144;
    if (!inV) { for (const p of parts) if (p && p.visible) { p.visible = false; MBAT.hid.add(p); } continue; }   /* off screen: drawn by nobody (its own meshes stay hidden) */
    G.m.updateMatrixWorld(true);
    for (let j = 0; j < 6; j++) { const p = parts[j]; if (!p) continue; MBAT.I[MBAT.K[j]].setMatrixAt(n, p.matrixWorld); if (p.visible) { p.visible = false; MBAT.hid.add(p); } } n++; }
  for (const p of MBAT.hid) { let live = false; for (let q = p; q; q = q.parent) if (q === scene) { live = true; break; } if (!live) MBAT.hid.delete(p); }   /* a dead mech's parts: let go */
  for (const k of MBAT.K) { const I = MBAT.I[k]; if (!I) continue; I.count = n; upN(I.instanceMatrix, n); I.visible = n > 0; } MBAT.n = n; }
function mbatOff() { for (const p of MBAT.hid) p.visible = true; MBAT.hid.clear(); if (MBAT.I) for (const k in MBAT.I) { MBAT.I[k].count = 0; MBAT.I[k].visible = false; } MBAT.n = 0; }
/* the hidden parts must be SHOWN for anything that renders the mech another way (a warm, the goggles' x-ray) -- they are hidden only for the draw */
lookRender = (f => function (sc) { if (sc === scene) try { mbatTick(); } catch (e) { if (!MBAT.err) { MBAT.err = 1; console.warn('[mbatch]', e); } } return f.apply(this, arguments); })(lookRender);
setTimeout(() => { if (window.JAX) window.JAX.MBAT = MBAT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MECH BATCH: ' + (MBAT.on ? 'ON (' + MBAT.n + ' mechs in 6 draws)' : 'OFF (6 draws a mech)'); l(); setInterval(l, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MBAT.on = !MBAT.on; if (!MBAT.on) mbatOff(); l(); try { localStorage.setItem('santa.mbatch', MBAT.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
fpsChip = (fc => function (fps, worst, more) { return fc.call(this, fps, worst, (more || '') + (MBAT.on && MBAT.n ? ' · mechs batched ' + MBAT.n : '')); })(fpsChip);

// ================================================================ LEAVE CLEAN (Colin, 2064: HUB -> TERRITORY crashed; "going from the hub anywhere often introduces a lot of issues").
// Every hub gate / mode jump is already a full page load (00 navGo), so no JS state rides along: measured headless, territory through the hub gate = territory
// from the debug menu (316 programs / 121 MB at load, ~340 / 123 MB at 30 s either way). What rides along on iOS is the OLD page's GPU memory: WebKit frees a
// page's WebGL context some time after the next page has started, so the new page builds its title / loader on top of the hub's ~400 programs + ~150 MB
// still resident -- his black box: dead 10 s into the next page at only 98 programs / 33 MB. NAVOUT: just before navGo leaves, the context is released
// NOW (WEBGL_lose_context), so its memory is gone before the next page allocates. The release is ours, not a GPU fault: a capture listener stops the
// game's own context-loss handlers (LOW for 3 boots, the 'GPU loss' count, the crumb) from seeing it. Perf PERFORMANCE: RELEASE GPU ON LEAVE (santa.navout).
const NAVOUT = { on: (() => { try { return localStorage.getItem('santa.navout') === '1'; } catch (e) { return false; } })(), leaving: false };
document.addEventListener('webglcontextlost', e => { if (NAVOUT.leaving) e.stopPropagation(); }, true);
navGo = (f => function (url) { if (NAVOUT.on && !NAVOUT.leaving) { NAVOUT.leaving = true; try { localStorage.setItem('santa.navout.t', String(Date.now())); } catch (e) {} try { renderer.forceContextLoss(); } catch (e) {} } return f.call(this, url); })(navGo);
setTimeout(() => { if (window.JAX) { window.JAX.NAVOUT = NAVOUT; window.JAX.navGo = u => navGo(u); } if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RELEASE GPU ON LEAVE: ' + (NAVOUT.on ? 'ON (a page jump frees the GPU before the next page starts)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NAVOUT.on = !NAVOUT.on; l(); try { localStorage.setItem('santa.navout', NAVOUT.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);

// ================================================================ SAFE TARGETS (Colin, 2066 / 2068: the TITLE died 2-4 s into a page that came in by a reload, at 87-134 programs / 46 MB
// textures -- but render buffers 30 MB). Measured headless (iPhone portrait, LOW): the title's first frames allocate 24 MB of render buffers at once (7: the
// look's 4x MSAA colour + depth at 1.25x, half float) plus an 8.4 MB environment map at 10 s; on a phone whose GPU process is still full (the page before
// just died / just left) that burst is what tips it. After a crash or a GPU loss (00 MEMSAFE.why 'after crash' / 'after GPU loss N' -- the SAFE MODE boots
// that kept dying in a loop) the look takes 2 MSAA samples, not 4: the burst roughly halves, AA stays on. Perf LOOK: SAFE MSAA 2X AFTER A CRASH (santa.safemsaa).
const SAFEMS = { on: (() => { try { return localStorage.getItem('santa.safemsaa') !== '0'; } catch (e) { return true; } })(), act: false };
SAFEMS.act = SAFEMS.on && /crash|GPU loss/.test(MEMSAFE.why || ''); if (SAFEMS.act) KL.msaaMax = 2;
renderer.domElement.addEventListener('webglcontextlost', () => { if (SAFEMS.on) { KL.msaaMax = 2; SAFEMS.act = true; } });   /* a loss in this session: the same from now on */
setTimeout(() => { if (window.JAX) window.JAX.SAFEMS = SAFEMS; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SAFE MSAA 2X AFTER A CRASH: ' + (SAFEMS.on ? 'ON' + (SAFEMS.act ? ' (active now: 2 samples)' : ' (not needed now)') : 'OFF (4 samples always)'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SAFEMS.on = !SAFEMS.on; KL.msaaMax = SAFEMS.on && SAFEMS.act ? 2 : 0; l(); try { localStorage.setItem('santa.safemsaa', SAFEMS.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
// THE BLACK BOX, two more facts: how this page ARRIVED (a jump from another page of the game: which one, how long after it left -- a reload loop shows as
// seconds) and, at the play loader's fade, the ZONE (city / territory / a sandbox / the hub).
{ let a = null; try { a = JSON.parse(localStorage.getItem('santa.nav.from') || 'null'); } catch (e) {} if (a && Date.now() - a.t < 60000) try { bbEv('ARRIVED from ' + a.from + ' ' + ((Date.now() - a.t) / 1000).toFixed(1) + ' s after it left' + (a.rel ? ' (GPU released)' : '')); } catch (e) {}
  try { localStorage.removeItem('santa.nav.from'); } catch (e) {} }
navGo = (f => function (url) { try { const q = location.search.replace(/[?&](b|t|x|go|noacct|rec)=[^&]*/g, '').replace(/^&/, '?'); localStorage.setItem('santa.nav.from', JSON.stringify({ from: (typeof CON !== 'undefined' && CON.on && CON.st !== 'gone' ? 'HUB' : selecting ? 'TITLE' : 'PLAY') + (q && q !== '?' ? ' ' + q.slice(0, 40) : ''), t: Date.now(), rel: !!(NAVOUT.on) })); } catch (e) {} return f.call(this, url); })(navGo);
function zoneName() { try { if (typeof CON !== 'undefined' && CON.on && CON.st !== 'gone') return 'HUB'; if (typeof SBNOW !== 'undefined' && SBNOW) return SBNOW.name; const m = /[?&](sb|zone)=([^&]+)/.exec(location.search); if (m) return m[2].toUpperCase(); } catch (e) {} return 'CITY'; }
{ let done = false; setInterval(() => { if (done || typeof PLOAD === 'undefined' || !(PLOAD.ms > 0)) return; done = true; try { bbEv('ZONE ' + zoneName() + (MEMSAFE.low ? ' LOW' : '') + ' at ' + renderer.info.programs.length + ' progs'); } catch (e) {} }, 1000); }
setTimeout(() => { if (window.JAX) window.JAX.FXSAFE = FXSAFE; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SAFE FX 256 AFTER A CRASH: ' + (FXSAFE.on ? 'ON' + (FXSAFE.dec ? ' (active this run: ' + FXSAFE.n + ' sheets at 256, ' + (FXSAFE.saved / 1048576).toFixed(1) + ' MB saved)' : ' (not needed this run)') : 'OFF (FX sheets at 512)') + ' -- next load'; l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FXSAFE.on = !FXSAFE.on; l(); try { localStorage.setItem('santa.safefx', FXSAFE.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);

// ================================================================ HITCH LOG (Colin on desktop, Dec 16: "the frame rate will be at 60 and things still hitch... that's warming / loading /
// compiling shaders"). Every frame over HITCH.ms is logged with what the GL / the page did since the frame before: programs LINKED (+ which: the new programs'
// names + the material that took them), texture uploads (count + MB), buffer uploads (MB), new geometries, audio decodes, JS heap growth (desktop Chrome),
// the heaviest systems of that frame (10 SYS). JAX.hitches() = the list (worst first); the worst of each 10 s goes to the black box ('HITCH 48 ms: ...');
// perf DEBUG shows the last ones. Watching costs a counter per GL call, nothing else.
const HITCH = { on: true, ms: 25, list: [], cur: { link: 0, tex: 0, texB: 0, buf: 0, bufB: 0, aud: 0, names: [] }, last: 0, p0: 0, g0: 0, h0: 0, bbT: 0, worst: null };
{ const gl = renderer.getContext(), C = () => HITCH.cur;
  const lp = gl.linkProgram.bind(gl); gl.linkProgram = function (p) { const c = C(); c.link++; if (!c.stack) try { c.stack = (new Error().stack || '').split('\n').slice(2, 40).map(l => l.trim()).filter(l => !/three\.(module|core)|vendor\//.test(l)).map(l => l.replace(/^at /, '').replace(/\(?(blob|https?):[^)]*?:(\d+):\d+\)?/, '@$2')).filter(l => !/linkProgram|^(Object\.)?(render|compile)\b|renderer\.render|^r0|^c[01] /.test(l)).slice(0, 6).join(' < '); } catch (e) {} return lp(p); };
  for (const n of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'texImage3D', 'texStorage2D']) { const f = gl[n] && gl[n].bind(gl); if (!f) continue; gl[n] = function (...a) { const c = C(); c.tex++; const w = typeof a[3] === 'number' ? a[3] : (a[5] && a[5].width) || 0, h = typeof a[4] === 'number' ? a[4] : (a[5] && a[5].height) || 0; if (n !== 'texSubImage2D' && w && h) c.texB += w * h * 4; return f(...a); }; }
  for (const n of ['bufferData', 'bufferSubData']) { const f = gl[n].bind(gl); gl[n] = function (...a) { const c = C(); c.buf++; const d = a[1]; c.bufB += d && d.byteLength ? d.byteLength : typeof d === 'number' ? d : 0; return f(...a); }; } }
{ const A = window.AudioContext || window.webkitAudioContext; if (A && A.prototype.decodeAudioData) { const f = A.prototype.decodeAudioData; A.prototype.decodeAudioData = function (...a) { HITCH.cur.aud++; return f.apply(this, a); }; } }
function hitchWho(p) { let who = ''; try { scene.traverse(o => { if (who || !o.material) return; for (const m of [].concat(o.material)) { const pr = m && renderer.properties.get(m); if (pr && pr.currentProgram === p) { let t = o; while (t.parent && t.parent !== scene) t = t.parent; who = (m.name || m.type) + ' on ' + (o.name || o.type) + ' < ' + (t.name || t.userData._by || t.type); return; } } }); } catch (e) {} return who; }
function hitchTick(now) { requestAnimationFrame(hitchTick); const dt = now - (HITCH.last || now); HITCH.last = now; const c = HITCH.cur;
  const P = renderer.info.programs, g = renderer.info.memory.geometries, hp = performance.memory ? performance.memory.usedJSHeapSize : 0;
  if (HITCH.on && (dt > HITCH.ms || (HITCH.byCause && (c.link || c.aud || c.texB > 5e5))) && !selecting && !(typeof PLOAD !== 'undefined' && PLOAD.on)) { const newP = P.length > HITCH.p0 ? P.slice(HITCH.p0) : [];
    const sys = (typeof SYS !== 'undefined' && SYS.f) ? [...SYS.f].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + ' ' + v.toFixed(0)) : [];
    const H = { t: +(now / 1000).toFixed(1), ms: Math.round(dt), link: c.link, progs: newP.map(p => (p.name || p.cacheKey.slice(0, 12)) + (hitchWho(p) ? ' [' + hitchWho(p).slice(0, 60) + ']' : '')).slice(0, 4), tex: c.tex, texMB: +(c.texB / 1048576).toFixed(1),
      bufMB: +(c.bufB / 1048576).toFixed(1), stack: c.stack || '', geo: g - HITCH.g0, aud: c.aud, heapMB: hp && HITCH.h0 ? +((hp - HITCH.h0) / 1048576).toFixed(1) : null, sys };
    H.why = (H.link ? H.link + ' compiles' : '') + (H.texMB >= .5 ? ' ' + H.tex + ' tex ' + H.texMB + ' MB' : '') + (H.bufMB >= .5 ? ' buffers ' + H.bufMB + ' MB' : '') + (H.geo > 4 ? ' +' + H.geo + ' geo' : '') + (H.aud ? ' ' + H.aud + ' audio decode' : '') + (H.heapMB > 4 ? ' heap +' + H.heapMB + ' MB' : '') || ('no GL work: ' + sys.join(', '));
    HITCH.list.push(H); if (HITCH.list.length > (HITCH.cap || 60)) HITCH.list.shift(); if (!HITCH.worst || H.ms > HITCH.worst.ms) HITCH.worst = H;
    if (now - HITCH.bbT > 10000 && HITCH.worst) { HITCH.bbT = now; try { bbEv('HITCH ' + HITCH.worst.ms + ' ms @' + HITCH.worst.t + 's: ' + HITCH.worst.why.trim().slice(0, 70) + (HITCH.worst.progs[0] ? ' (' + HITCH.worst.progs[0].slice(0, 40) + ')' : '')); } catch (e) {} HITCH.worst = null; } }
  HITCH.p0 = P.length; HITCH.g0 = g; HITCH.h0 = hp; HITCH.cur = { link: 0, tex: 0, texB: 0, buf: 0, bufB: 0, aud: 0 }; }
requestAnimationFrame(hitchTick);
setTimeout(() => { if (window.JAX) window.JAX.HITCH = HITCH; if (window.JAX) window.JAX.hitches = () => [...HITCH.list].sort((a, b) => b.ms - a.ms); if (typeof perfRow !== 'function') return; const d = document.createElement('div'); d.style.cssText = 'color:#cff;font:700 10px system-ui,sans-serif;white-space:normal;padding:2px 0';
  setInterval(() => { if (!d.offsetParent) return; const L = HITCH.list.slice(-4).reverse(); d.textContent = 'HITCHES (> ' + HITCH.ms + ' ms): ' + (L.length ? L.map(h => h.ms + ' ms @' + h.t + 's ' + h.why.trim().slice(0, 60)).join(' | ') : 'none'); }, 1000); perfRow('DEBUG', d); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.dropCoreT = () => dropCore(player.pos.clone().add(new THREE.Vector3(2, 1, 2))); }, 0);
/* LOOKS THAT FIRST TURN UP IN A FIGHT, built just after the start (speed, Dec 24): the snowball and the ice and stars on an enemy the sack has frozen or dazzled (the pack on his back: WULAST, below).
   One at a time (05q vhWarm), when the patches of the first seconds are on, so it is the same shader play asks for. santa.latewarm = 0 leaves it out */
const LATEW = { on: (() => { try { return localStorage.getItem('santa.latewarm') !== '0'; } catch (e) { return true; } })(), after: 2.5, st: 0 };
if (LATEW.on) { const id = setInterval(() => { if (selecting || WARMUP.hold || PLOAD.on) { LATEW.st = 0; return; } LATEW.st += .5; if (LATEW.st < LATEW.after) return; clearInterval(id);
  try { if (!SKMSack.ice) skMarkGeo(); const g = new THREE.Group(); g.add(new THREE.Mesh(SKMSack.ice, SKMSack.mat)); snowBallGeo(); g.add(new THREE.Mesh(_sbGeo, _sbMat)); facPatch(_sbMat, 'enemy', FAC.kindHue.golem, encyAcc('golem')); g.position.y = -60; scene.add(g);
    /* in the scene for a second, below the ground: the sweeps that patch new things find them there */
    setTimeout(() => vhWarm(g).catch(e => console.warn('late warm', e)).finally(() => { scene.remove(g); LATEW.done = true; }), 1500); } catch (e) { console.warn('late warm', e); } }, 500); }
// THE LAST LOOK (Dec 24): things warmed early and patched again before play (the chimney room's light on Santa's gear, NOSNOW, the jug's own picture) were built a second time on their first
// real draw: .7 s for the first milk jug, 1 s for the first exit from the sleigh. The last step of the loader brings every such thing up to date, also while it is hidden. Things that never had a shader are left alone.
const WULAST = { n: 0, ms: 0, err: 0, names: [] };
async function wuLast(frame) { const t0 = performance.now(), P = renderer.properties, p0 = renderer.info.programs.length; try { facPatch(nadeMat, 'hero', FAC.magenta); /* 03d does this to a thrown jug within a second: now it is done before the first one */ snowcMark(); snowcSweep(); newObjPatch(scene); } catch (e) { WULAST.err++; }
  const seen = new Set(), L = []; scene.traverse(o => { if (!o.material || o.isSprite) return; for (const m of [].concat(o.material)) { const k = m && P.get(m); if (!k || !k.currentProgram || k.__version === m.version) continue; const id = m.uuid + (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' : ''); if (seen.has(id)) continue; seen.add(id); L.push(o); break; } });
  if (JETPK.root) JETPK.root.traverse(o => { if (o.material && !L.includes(o)) L.push(o); });   /* one material on a skinned and a plain mesh = two shaders */
  let t = performance.now(); for (const o of L) { try { wuPathCompile(o, scene); } catch (e) { WULAST.err++; } WULAST.names.push(o.name || o.type); if (performance.now() - t > 40) { await frame(); t = performance.now(); } }
  /* drawn once, 4 x 4 pixels: the driver finishes a shader at its first draw. Shown only for this one drawing */
  const sh = [], cu = [], pv = renderer.getRenderTarget(); for (const o of L) { if (o.frustumCulled) { o.frustumCulled = false; cu.push(o); } for (let q = o; q && q !== scene; q = q.parent) if (!q.visible) { q.visible = true; sh.push(q); } }
  try { renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(WARMUP.rt || null); if (WARMUP.rt) renderer.render(scene, camera); } catch (e) { WULAST.err++; } finally { renderer.setRenderTarget(pv); for (const o of sh) o.visible = false; for (const o of cu) o.frustumCulled = true; }
  /* the jet on his back, worn for three real frames under the cover: he gets it when he leaves the sleigh, and the pass that draws him has its own first time */
  { const f0 = JET.fuel; try { JET.fuel = JET.max; for (let i = 0; i < 3; i++) await frame(); WULAST.jet = !!(JETPK.root && JETPK.root.visible); } finally { JET.fuel = f0; } await frame(); }
  WULAST.n = renderer.info.programs.length - p0; WULAST.ms = Math.round(performance.now() - t0); }
setTimeout(() => { if (window.JAX) window.JAX.WULAST = WULAST; }, 0);
