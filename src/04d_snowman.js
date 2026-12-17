// ================================================================ THE SNOWMAN MONSTER (SANTA b127) -- lane D's models/enemies/snowman.glb (2.275 m, models/enemies/SNOWMAN.md)
// takes MECH-02's place. Every golem in Cyanide is skinned as a MECH (04 mechSkin); that swap now gives it the SNOWMAN: one skinned clone of his file with
// his 13 enemy clips (e_*), the MECH's behaviour kept whole (the golem AI / chase / shove, mechThink's ranged shot, mechUnstick). What changes:
//   * the body: his skinned model (no rigid parts: G.rig stays unset, so 12h's mech batch never draws him); golemPose -> snowPose drives his clips
//     from the mech's state: idle / walk / run by speed, the shot's wind-up = his overhand THROW, the shove = a PUNCH, a hit = HIT REACT
//   * his clips carry Hips root motion: stripped in place at load (x / z held at the first key; the game moves him)
//   * death: he bursts into snow chunks + powder (in place of the mech's flying metal pieces)
// NOT YET (the next refinements): the shot is still the mech's plasma bolt (a snowball look next), e_scoop before the throw, e_roar on spotting her,
// lane D's own role -> clip mapping (SNOWMAN.md, coming). Tunables: SNOW. Perf DEBUG: MECH = SNOWMAN / MECH-02 (a reload).
const SNOW = {
  on: (() => { try { return localStorage.getItem('santa.snowman') !== '0'; } catch (e) { return true; } })(),
  file: './models/enemies/snowman.glb', scale: 1, glb: null, clips: null,
  r: .62, h: 2.15, cy: 1.1,                                   /* his hit volume (the mech: .55 / 1.55 / .85) */
  walk: .3, run: 2.4, fade: 8,                                /* speed (m/s) where walk / run take over; clip blend rate */
  clip: { idle: 'e_idle', walk: 'e_walk', run: 'e_run', throw: 'e_throw', punch: 'e_punch', hit: 'e_hit', die: 'e_die' },
  throwK: 1.4, punchK: 1.2,                                   /* time scale of the one-shots (the mech's wind-up is .6 s) */
  burst: { chunks: 26, size: .16, puffs: 26, col: 0xf2f6ff },
  cullPad: 1.35, animFar: 45, animHalf: 20,                    /* perf: no animation past animFar m, every other frame past animHalf m */
};
function snowStrip(clip) { for (const t of clip.tracks) { if (!/Hips\.position$/.test(t.name)) continue; const v = t.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } return clip; }
function snowLoad() { if (!SNOW.on || typeof gltfLoader === 'undefined') return; gltfLoader.load(SNOW.file + '?v=' + BUILD, g => { try {
    SNOW.glb = g; SNOW.clips = {}; for (const c of g.animations) if (/^e_/.test(c.name)) SNOW.clips[c.name] = snowStrip(c);
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius *= SNOW.cullPad; } });   /* culled like any mesh; the sphere padded for his swinging arms */
    for (const G of golems) if (G.alive && G.mech && !G.snow) snowSkin(G);   /* mechs made before he loaded: re-skinned */
  } catch (e) { console.warn('[snowman] load', e); } }, undefined, e => console.warn('[snowman] load', e)); }
setTimeout(snowLoad, 0);
function snowSkin(G) { const m = skClone(SNOW.glb.scene); m.scale.setScalar(SNOW.scale);
  for (const c of [...G.m.children]) G.m.remove(c); G.m.add(m);
  let hand = null, hips = null; m.traverse(o => { if (o.isBone && !hand && /RightHand$/.test(o.name)) hand = o; if (o.isBone && !hips && /Hips$/.test(o.name)) hips = o; });
  const mixer = new THREE.AnimationMixer(m), A = {};
  for (const k in SNOW.clip) { const c = SNOW.clips[SNOW.clip[k]]; if (!c) continue; const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); if (['throw', 'punch', 'hit', 'die'].includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } A[k] = a; }
  const shotO = new THREE.Object3D(); G.m.add(shotO);
  G.snow = { m, mixer, A, w: { idle: 1 }, hand, once: null, onceT: 0, wind0: 0, lunge0: 0, flash0: 0, shotO };
  G.rig = null; G.body = m; G.mech = true; G.r = SNOW.r; G.h = SNOW.h; G.cy = SNOW.cy; G.scd = G.scd || rand(...MECH2.shot.cd); }
function snowOnce(S, k, ts) { const a = S.A[k]; if (!a) return; a.reset(); a.timeScale = ts || 1; a.setEffectiveWeight(1); a.play(); S.once = k; S.onceT = a.getClip().duration / (ts || 1); }
function snowPose(G, sp, dt) { const S = G.snow; if (!S) return;
  if (G.wind > 0 && !(S.wind0 > 0)) snowOnce(S, 'throw', SNOW.throwK); S.wind0 = G.wind || 0;
  const lu = G.lunge || 0; if (lu > .05 && !(S.lunge0 > .05) && S.once !== 'throw') snowOnce(S, 'punch', SNOW.punchK); S.lunge0 = lu;
  const fl = G.flash || 0; if (fl > .5 && !(S.flash0 > .5) && !S.once) snowOnce(S, 'hit', 1.3); S.flash0 = fl;
  if (S.once) { S.onceT -= dt; if (S.onceT <= 0) { const a = S.A[S.once]; if (a) a.setEffectiveWeight(0); S.once = null; } }
  const loop = sp > SNOW.run ? 'run' : sp > SNOW.walk ? 'walk' : 'idle', k = 1 - Math.exp(-SNOW.fade * dt), oneW = S.once ? 1 : 0;
  for (const n of ['idle', 'walk', 'run']) { const a = S.A[n]; if (!a) continue; S.w[n] = (S.w[n] || 0) + ((n === loop ? 1 : 0) - (S.w[n] || 0)) * k; a.setEffectiveWeight(S.w[n] * (1 - oneW)); }
  if (S.A.walk) S.A.walk.timeScale = clamp(sp / 1.2, .6, 1.6); if (S.A.run) S.A.run.timeScale = clamp(sp / 3.5, .7, 1.4);
  const dd = G.pos.distanceTo(player.pos); S.acc = (S.acc || 0) + dt; if (dd > SNOW.animFar) return; if (dd > SNOW.animHalf && (S.skip = !S.skip)) return; S.mixer.update(S.acc); S.acc = 0; }
setTimeout(() => {
  if (typeof mechSkin === 'function') mechSkin = (f => function (G) { if (SNOW.on && SNOW.glb) return snowSkin(G); return f.apply(this, arguments); })(mechSkin);
  if (typeof golemPose === 'function') golemPose = (f => function (G, sp, dt) { if (G.snow) return snowPose(G, sp, dt); return f.apply(this, arguments); })(golemPose);
  /* the mech's shot leaves from rig.armR's fist: for him, a stand-in placed so that point is his right hand */
  if (typeof mechThink === 'function') mechThink = (f => function (G) { if (!G.snow) return f.apply(this, arguments); const S = G.snow; let w = null;
    try { if (S.hand) { G.m.updateMatrixWorld(true); w = S.hand.getWorldPosition(new THREE.Vector3()); S.shotO.position.copy(G.m.worldToLocal(w)).sub(new THREE.Vector3(-.05, -.4, .25)); S.shotO.updateMatrixWorld(true); } } catch (e) {}
    G.rig = { armR: S.shotO }; try { return f.apply(this, arguments); } finally { G.rig = null; } })(mechThink);
  if (typeof mechBlowApart === 'function') mechBlowApart = (f => function (G, push) { if (!G.snow) return f.apply(this, arguments); const c = G.pos.clone().setY(G.pos.y + 1), B = SNOW.burst;
    for (let i = 0; i < B.chunks; i++) spawnDebris(c.x + rand(-.4, .4), c.y + rand(-.6, .8), c.z + rand(-.4, .4), rand(-4, 4) + push.x * 3, rand(2, 7), rand(-4, 4) + push.z * 3, B.col, B.size * rand(.5, 1.4), rand(1, 1.8), 6);
    for (let i = 0; i < B.puffs; i++) puff(c.clone(), new THREE.Vector3(rand(-1, 1), rand(-.2, 1.4), rand(-1, 1)).multiplyScalar(rand(1.5, 5)), rand(.5, 1), .3, 1.1, 0xffffff, 0xdfe8ff, false, .9, 2.4, -1);
    try { sfxSet('imp_wood', .5, .5, .65, c); } catch (e) {} try { if (typeof cookieCrunch === 'function') cookieCrunch(1.6); } catch (e) {} })(mechBlowApart);
  if (window.JAX) window.JAX.snow = { SNOW, list: () => golems.filter(G => G.snow && G.alive).length, mechs: () => golems.filter(G => G.mech && G.alive).length };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MECH = ' + (SNOW.on ? 'SNOWMAN (lane D)' : 'MECH-02 (Cyanide)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNOW.on = !SNOW.on; try { localStorage.setItem('santa.snowman', SNOW.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
