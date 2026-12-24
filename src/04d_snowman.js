// ================================================================ THE SNOWMAN MONSTER (SANTA b127) -- lane D's models/enemies/snowman.glb (2.275 m, models/enemies/SNOWMAN.md)
// takes MECH-02's place. Every golem in Cyanide is skinned as a MECH (04 mechSkin); that swap now gives it the SNOWMAN: one skinned clone of his file with
// his 13 enemy clips (e_*), the MECH's behaviour kept whole (the golem AI / chase / shove, mechThink's ranged shot, mechUnstick). What changes:
//   * the body: his skinned model (no rigid parts: G.rig stays unset, so 12h's mech batch never draws him); golemPose -> snowPose drives his clips
//     from the mech's state: idle / walk / run by speed, the shot's wind-up = his overhand THROW, the shove = a PUNCH, a hit = HIT REACT
//   * his clips carry Hips root motion: stripped in place at load (x / z held at the first key; the game moves him)
//   * death: he bursts into snow chunks + powder (in place of the mech's flying metal pieces)
// (b129) lane D's role -> clip map (SNOWMAN.md "He replaces MECH-02"): the shot's wind-up = e_scoop then e_throw HELD COCKED while he aims, released
// as the shot leaves -- and the shot is a SNOWBALL (its own flight + splat; the mech's damage + push); the shove alternates e_punch / e_swipe; a flinch
// = e_hit, or hitback from behind; quirks LOOK / SCAN = e_look (scan at part weight over the walk), STUMBLE = e_stumble; first sight = e_roar;
// death = e_die on a corpse, then the snow burst. Tunables: SNOW. Perf DEBUG: MECH = SNOWMAN / MECH-02 (a reload).
const SNOW = {
  on: (() => { try { return localStorage.getItem('santa.snowman') !== '0'; } catch (e) { return true; } })(),
  file: './models/enemies/snowman_game.glb', /* a light copy of his snowman.glb: half the triangles, his 13 enemy clips, a 1k picture (tools/snowman_light.mjs) */ scale: 1, glb: null, clips: null,
  r: .62, h: 2.15, cy: 1.1,                                   /* his hit volume (the mech: .55 / 1.55 / .85) */
  walk: .3, run: 2.4, fade: 8,                                /* speed (m/s) where walk / run take over; clip blend rate */
  clip: { idle: 'e_idle', walk: 'e_walk', run: 'e_run', scoop: 'e_scoop', throw: 'e_throw', punch: 'e_punch', swipe: 'e_swipe', hit: 'e_hit', hitback: 'hitback', look: 'e_look', stumble: 'e_stumble', roar: 'e_roar', die: 'e_die' },
  throwK: 1.4, punchK: 1.2, cocked: .42, scoopShare: .5,      /* one-shot speeds; the throw's cocked frame (share of the clip); the scoop's share of the wind-up */
  ball: { r: .17, col: 0xf4f8ff, splat: MEMSAFE.low ? 7 : 14 }, dieHold: .5, roarT: 2.0,   /* the snowball; s the corpse lies after e_die before it bursts; the roar cut to roarT s (the clip is 5.4) */
  burst: { chunks: MEMSAFE.low ? 14 : 26, size: .16, puffs: MEMSAFE.low ? 10 : 26, col: 0xf2f6ff },
  cullPad: 1.35, animFar: 45, animHalf: 20,                    /* perf: no animation past animFar m, every other frame past animHalf m */
  /* (b215, his phone: 12-24 fps in the city at the start) LOD: past lodR m he is a cheap merged stand-in (~1k tris, no skinning, no shadow) instead of
     the 10.4k-tri skinned model with 59 joints; the real one casts a shadow only within shadowR m. Perf ENEMIES & BOTS: SNOWMAN LOD (santa.snowlod) */
  lod: (() => { try { return localStorage.getItem('santa.snowlod') !== '0'; } catch (e) { return true; } })(), lodR: 24, lodHyst: 2, shadowR: 18,
};
function snowStrip(clip) { for (const t of clip.tracks) { if (!/Hips\.position$/.test(t.name)) continue; const v = t.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } return clip; }
function snowLoad() { if (!SNOW.on || typeof gltfLoader === 'undefined') return; gltfLoader.load(SNOW.file + '?v=' + BUILD, g => { try {
    SNOW.glb = g; SNOW.clips = {}; const want = new Set(Object.values(SNOW.clip)); for (const c of g.animations) if (want.has(c.name)) SNOW.clips[c.name] = snowStrip(c);
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.userData.noAccent = 1; o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius *= SNOW.cullPad; } });   /* culled like any mesh; the sphere padded for his swinging arms */
    for (const G of golems) if ((G.alive && G.mech && !G.snow) || golemPlain(G)) snowSkin(G);   /* mechs made before he loaded: re-skinned */
  } catch (e) { console.warn('[snowman] load', e); } }, undefined, e => console.warn('[snowman] load', e)); }
setTimeout(snowLoad, 0);
function snowSkin(G) { const m = skClone(SNOW.glb.scene); m.scale.setScalar(SNOW.scale);
  for (const c of [...G.m.children]) G.m.remove(c); G.m.add(m);
  let hand = null, hips = null; m.traverse(o => { if (o.isBone && !hand && /RightHand$/.test(o.name)) hand = o; if (o.isBone && !hips && /Hips$/.test(o.name)) hips = o; });
  const mixer = new THREE.AnimationMixer(m), A = {};
  for (const k in SNOW.clip) { const c = SNOW.clips[SNOW.clip[k]]; if (!c) continue; const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); if (!['idle', 'walk', 'run'].includes(k)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } A[k] = a; }
  const shotO = new THREE.Object3D(); G.m.add(shotO);
  G.snow = { m, mixer, A, w: { idle: 1 }, hand, once: null, onceT: 0, wind0: 0, lunge0: 0, flinch0: 0, q0: null, seen: false, punchN: 0, hold: false, shotO };
  G.rig = null; G.body = m; G.mech = true; G.r = SNOW.r; G.h = SNOW.h; G.cy = SNOW.cy; G.scd = G.scd || rand(...MECH2.shot.cd); }
function snowOnce(S, k, ts, w = 1) { const a = S.A[k]; if (!a) return false; if (S.once && S.once !== k && S.A[S.once]) S.A[S.once].setEffectiveWeight(0); a.reset(); a.timeScale = ts || 1; a.setEffectiveWeight(w); a.play(); S.once = k; S.onceW = w; S.onceT = a.getClip().duration / (ts || 1); return true; }
function snowPose(G, sp, dt) { const S = G.snow; if (!S) return; const W = G.wind || 0, wind = MECH2.shot.wind;
  /* the shot: scoop for the first share of the wind-up, then the throw up to its cocked frame, HELD (until the shot leaves: snowRelease) */
  if (W > 0 && !(S.wind0 > 0)) { const sc = S.A.scoop; if (sc) snowOnce(S, 'scoop', sc.getClip().duration / Math.max(.15, wind * SNOW.scoopShare)); else S.phase = 'cock'; S.phase = sc ? 'scoop' : 'cock'; }
  if (W > 0 && S.phase === 'scoop' && (S.once !== 'scoop' || S.onceT <= .02)) S.phase = 'cock';
  if (W > 0 && S.phase === 'cock') { S.phase = 'held'; const t = S.A.throw; if (t) { const D = t.getClip().duration, left = Math.max(.08, W); snowOnce(S, 'throw', (D * SNOW.cocked) / left); S.onceT = 1e9; S.cockAt = D * SNOW.cocked; } }
  if (S.phase === 'held' && S.A.throw && S.A.throw.time >= (S.cockAt || 0)) { S.A.throw.time = S.cockAt; S.A.throw.timeScale = 0; }
  if (W <= 0 && S.wind0 > 0 && S.phase !== 'released') snowRelease(G); S.wind0 = W;
  /* the shove: punch / swipe in turn */
  const lu = G.lunge || 0; if (lu > .05 && !(S.lunge0 > .05) && !(W > 0)) snowOnce(S, (S.punchN++ % 2) && S.A.swipe ? 'swipe' : 'punch', SNOW.punchK); S.lunge0 = lu;
  /* a flinch: from behind = hitback, else e_hit (never over the throw) */
  const fl = G.flinch || 0; if (fl > .9 && !(S.flinch0 > .9) && !(W > 0) && S.once !== 'punch' && S.once !== 'swipe') { const fd = Math.atan2(Math.sin(G.flinchDir || 0), Math.cos(G.flinchDir || 0)); snowOnce(S, Math.abs(fd) < .9 && S.A.hitback ? 'hitback' : 'hit', 1.3); } S.flinch0 = fl;
  /* first sight: a roar; the quirks */
  if (G.state === 'chase' && !S.seen) { S.seen = true; if (!S.once && snowOnce(S, 'roar', 1.15)) S.onceT = Math.min(S.onceT, SNOW.roarT); } else if (G.state !== 'chase' && G.state !== 'attack') S.seen = false;
  const q = G.q && G.q.k; if (q && q !== S.q0 && !S.once) { const ok = q === 'look' ? snowOnce(S, 'look', 1) : q === 'scan' ? snowOnce(S, 'look', 1.2, .55) : q === 'stumble' ? snowOnce(S, 'stumble', 1.25) : false; if (ok && q !== 'stumble') S.onceT = Math.min(S.onceT, (G.q.T || 2) + .2); } S.q0 = q;   /* e_look is 11 s: cut to the quirk's own length */
  if (S.once) { S.onceT -= dt; if (S.onceT <= 0) { const a = S.A[S.once]; if (a) a.setEffectiveWeight(0); S.once = null; S.phase = S.phase === 'scoop' && (G.wind || 0) > 0 ? 'cock' : null; } }
  const loop = sp > SNOW.run ? 'run' : sp > SNOW.walk ? 'walk' : 'idle', k = 1 - Math.exp(-SNOW.fade * dt), oneW = S.once ? (S.onceW ?? 1) : 0;
  for (const n of ['idle', 'walk', 'run']) { const a = S.A[n]; if (!a) continue; S.w[n] = (S.w[n] || 0) + ((n === loop ? 1 : 0) - (S.w[n] || 0)) * k; a.setEffectiveWeight(S.w[n] * (1 - oneW)); }
  if (S.A.walk) S.A.walk.timeScale = clamp(sp / 1.2, .6, 1.6); if (S.A.run) S.A.run.timeScale = clamp(sp / 3.5, .7, 1.4);
  const dd = G.pos.distanceTo(player.pos); try { snowLod(G, dd); } catch (e) {} S.acc = (S.acc || 0) + dt; if (dd > SNOW.animFar || S.far) return;   /* (b215) a far stand-in needs no animation */ if (dd > SNOW.animHalf && (S.skip = !S.skip)) return; S.mixer.update(S.acc); S.acc = 0; }
/* ---- (b215) THE FAR STAND-IN: one merged, vertex-coloured mesh (his silhouette: the squat snow body, head, top hat + red band, red scarf, fists, feet) */
let _snLodGeo = null, _snLodMat = null;
function snowLodGeo() { if (_snLodGeo) return _snLodGeo; const T = THREE, L = [], col = (g, c) => { const n = g.attributes.position.count, C = new Float32Array(n * 3), k = new T.Color(c); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; };
  const put = (g, c, x, y, z, sx = 1, sy = 1, sz = 1) => { g.scale(sx, sy, sz); g.translate(x, y, z); L.push(col(g.index ? g.toNonIndexed() : g, c)); };
  const snow = 0xe8edf6, hat = 0x4a2c1a, red = 0xc8222c, carrot = 0xe8862a;
  put(new T.SphereGeometry(.62, 12, 9), snow, 0, 1.05, 0, 1.12, .95, .9);
  put(new T.SphereGeometry(.38, 10, 8), snow, 0, 1.72, .12);
  put(new T.CylinderGeometry(.27, .27, .42, 10), hat, 0, 2.12, .08); put(new T.CylinderGeometry(.42, .42, .05, 12), hat, 0, 1.93, .08); put(new T.CylinderGeometry(.28, .28, .08, 10), red, 0, 1.99, .08);
  put(new T.TorusGeometry(.34, .09, 6, 14).rotateX(Math.PI / 2), red, 0, 1.5, .1);
  put(new T.ConeGeometry(.05, .26, 6).rotateX(Math.PI / 2), carrot, 0, 1.72, .52);
  for (const s of [-1, 1]) { put(new T.SphereGeometry(.26, 8, 6), snow, s * .78, .78, .1, 1, 1.3, 1); put(new T.SphereGeometry(.3, 8, 6), snow, s * .34, .25, .05, 1.1, .7, 1.2); }
  _snLodGeo = mergeGeometries(L); _snLodGeo.computeVertexNormals(); _snLodGeo.computeBoundingSphere(); _snLodMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }); return _snLodGeo; }
function snowLod(G, dd) { const S = G.snow; if (!S) return; if (!SNOW.lod) { if (S.lodM && S.lodM.visible) { S.lodM.visible = false; S.m.visible = true; } return; }
  if (!S.lodM) { const g = snowLodGeo(); S.lodM = new THREE.Mesh(g, _snLodMat); S.lodM.castShadow = false; S.lodM.visible = false; S.lodM.scale.setScalar(SNOW.scale); G.m.add(S.lodM); S.far = false; }
  const far = S.far ? dd > SNOW.lodR - SNOW.lodHyst : dd > SNOW.lodR + SNOW.lodHyst; if (far !== S.far || S.m.visible === far) { S.far = far; S.m.visible = !far; S.lodM.visible = far; }
  const sh = !far && dd < SNOW.shadowR; if (S.sh !== sh) { S.sh = sh; S.m.traverse(o => { if (o.isMesh) o.castShadow = sh; }); } }
function snowRelease(G) { const S = G.snow; if (!S) return; S.phase = 'released'; const t = S.A.throw; if (t && S.once === 'throw') { t.timeScale = SNOW.throwK; S.onceT = (t.getClip().duration - t.time) / SNOW.throwK; } }
// ---- THE SNOWBALL: the mech's bolt, as a ball of snow (its own list: the same speed, line, reach, damage + push on her; a splat where it lands)
const SNOWB = [], _sbV = new THREE.Vector3(); let _sbGeo = null, _sbMat = null;
function snowBall(B) { try { window.JAX && JAX.snow && JAX.snow.seen.balls++; } catch (e) {} if (!_sbGeo) { _sbGeo = new THREE.IcosahedronGeometry(SNOW.ball.r, 1); _sbMat = new THREE.MeshStandardMaterial({ color: SNOW.ball.col, roughness: .9, emissive: 0x1a1e26 }); }
  const m = new THREE.Mesh(_sbGeo, _sbMat); m.castShadow = true; m.position.copy(B.p); scene.add(m); SNOWB.push({ p: B.p.clone(), v: B.v.clone(), t: 0, m, by: B.by }); }
function snowSplat(p, n) { for (let i = 0; i < n; i++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 1.4), rand(-1, 1)).multiplyScalar(rand(1, 3.5)), rand(.3, .6), .1, .4, 0xffffff, 0xdfe8ff, false, .95, 2.6, -5);
  for (let i = 0; i < 5; i++) spawnDebris(p.x, p.y, p.z, rand(-2.5, 2.5), rand(1, 4), rand(-2.5, 2.5), SNOW.ball.col, rand(.04, .08), rand(.4, .8), 6); try { sfxSet('st_dirt', .35, .9, 1.1, p); } catch (e) {} }
function snowBallsTick(dt) { const P = player, SH = MECH2.shot;
  for (let i = SNOWB.length - 1; i >= 0; i--) { const B = SNOWB[i]; B.t += dt; B.p.addScaledVector(B.v, dt); B.m.position.copy(B.p); B.m.rotation.x += dt * 9; B.m.rotation.z += dt * 6;
    const hitP = B.p.distanceTo(_sbV.copy(P.pos).setY(P.pos.y + .9)) < SH.r && !P.kd, gnd = B.p.y < groundUnder(B.p.x, B.p.z, B.p.y + .5) + .05 || !!cellAt(B.p.x, B.p.y, B.p.z) || sgAt(B.p.x, B.p.z).some(S => !S.sky && B.p.x > S.min.x && B.p.x < S.max.x && B.p.y > S.min.y && B.p.y < S.max.y && B.p.z > S.min.z && B.p.z < S.max.z);
    if (hitP || gnd || B.t > SH.life) { snowSplat(B.p, SNOW.ball.splat);
      if (hitP) { const k = B.v.clone().setY(0).normalize(); P.vel.x += k.x * SH.push; P.vel.z += k.z * SH.push; P.vel.y = Math.max(P.vel.y, 4); P.grounded = false; P.blastT = .3; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); shk('hurt', .25); }
      scene.remove(B.m); SNOWB.splice(i, 1); } } }
// ---- THE CORPSE: e_die plays where he fell, then the snow burst
const SNOWDEAD = [];
function snowCorpse(G, push) { const S = G.snow; if (!S || !S.A.die) return false; G.m.updateMatrixWorld(true); const m = S.m; m.matrixWorld.decompose(m.position, m.quaternion, m.scale); scene.add(m);
  for (const k in S.A) S.A[k].setEffectiveWeight(0); const a = S.A.die; a.reset(); a.setEffectiveWeight(1); a.play(); SNOWDEAD.push({ m, mixer: S.mixer, t: a.getClip().duration + SNOW.dieHold, push: push ? push.clone() : new THREE.Vector3() }); return true; }
function snowBurst(c, push) { const B = SNOW.burst;
  for (let i = 0; i < B.chunks; i++) spawnDebris(c.x + rand(-.4, .4), c.y + rand(-.6, .8), c.z + rand(-.4, .4), rand(-4, 4) + push.x * 3, rand(2, 7), rand(-4, 4) + push.z * 3, B.col, B.size * rand(.5, 1.4), rand(1, 1.8), 6);
  for (let i = 0; i < B.puffs; i++) puff(c.clone(), new THREE.Vector3(rand(-1, 1), rand(-.2, 1.4), rand(-1, 1)).multiplyScalar(rand(1.5, 5)), rand(.5, 1), .3, 1.1, 0xffffff, 0xdfe8ff, false, .9, 2.4, -1);
  try { sfxSet('imp_wood', .5, .5, .65, c); } catch (e) {} try { if (typeof cookieCrunch === 'function') cookieCrunch(1.6, c); } catch (e) {} }
function snowDeadTick(dt) { for (let i = SNOWDEAD.length - 1; i >= 0; i--) { const D = SNOWDEAD[i]; D.t -= dt; D.mixer.update(dt); if (D.t > 0) continue;
    snowBurst(D.m.position.clone().setY(D.m.position.y + .6), D.push); scene.remove(D.m); D.mixer.stopAllAction(); SNOWDEAD.splice(i, 1); } }
setTimeout(() => {
  if (typeof mechSkin === 'function') mechSkin = (f => function (G) { if (SNOW.on && SNOW.glb) return snowSkin(G); return f.apply(this, arguments); })(mechSkin);
  if (typeof golemPose === 'function') golemPose = (f => function (G, sp, dt) { if (G.snow) return snowPose(G, sp, dt); return f.apply(this, arguments); })(golemPose);
  /* the mech's shot leaves from rig.armR's fist: for him, a stand-in placed so that point is his right hand */
  if (typeof mechThink === 'function') mechThink = (f => function (G) { if (!G.snow) return f.apply(this, arguments); const S = G.snow; let w = null;
    try { if (S.hand) { G.m.updateMatrixWorld(true); w = S.hand.getWorldPosition(new THREE.Vector3()); S.shotO.position.copy(G.m.worldToLocal(w)).sub(new THREE.Vector3(-.05, -.4, .25)); S.shotO.updateMatrixWorld(true); } } catch (e) {}
    G.rig = { armR: S.shotO }; const n0 = mshots.length; try { return f.apply(this, arguments); } finally { G.rig = null; if (mshots.length > n0) { const B = mshots.pop(); snowBall(B); snowRelease(G); } } })(mechThink);
  if (typeof mechBlowApart === 'function') mechBlowApart = (f => function (G, push) { if (!G.snow) return f.apply(this, arguments); if (!snowCorpse(G, push)) snowBurst(G.pos.clone().setY(G.pos.y + 1), push || new THREE.Vector3()); })(mechBlowApart);
  if (typeof updateMechShots === 'function') updateMechShots = (f => function (dt) { const r = f.apply(this, arguments); try { snowBallsTick(dt); snowDeadTick(dt); } catch (e) { if (!SNOW.err) { SNOW.err = 1; console.warn('[snowman] tick', e); } } return r; })(updateMechShots);
  if (window.JAX) window.JAX.snow = { SNOW, SNOWB, SNOWDEAD, seen: { balls: 0 }, list: () => golems.filter(G => G.snow && G.alive).length, mechs: () => golems.filter(G => G.mech && G.alive).length };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'MECH = ' + (SNOW.on ? 'SNOWMAN (lane D)' : 'MECH-02 (Cyanide)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNOW.on = !SNOW.on; try { localStorage.setItem('santa.snowman', SNOW.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('DEBUG', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SNOWMAN LOD (far stand-in past ' + SNOW.lodR + ' m): ' + (SNOW.lod ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SNOW.lod = !SNOW.lod; try { localStorage.setItem('santa.snowlod', SNOW.lod ? '1' : '0'); } catch (er) {} lb(); }); perfRow('ENEMIES & BOTS', b); }, 0);

// ---- HOW MANY, AND WHERE FROM (Dec 24, his phone at 8 fps: 20 to 34 of them stood all over the old city, 0 to 4 near him). Nobody stands about any more: while THE ROUND runs, small groups of his snowmen come
// up the street out of his sight and walk to where he is, one group after the other. They stop coming with `cap` enemies of all kinds alive (the round's own crews and the toys count too) or `near` of them close by.
// Whoever is left far behind goes. All numbers here.
const SNOWCREW = { cap: MEMSAFE.low ? 12 : 16, keep: 3, near: MEMSAFE.low ? 5 : 7, nearR: 40, group: [2, 3], first: 14, every: 14, r: [24, 40], side: 2.5, home: 8, gone: 70, next: 14, came: 0 };
function snowCrewSpot() { const L = RND.L, T = L.A.spots && L.A.spots.line, P = player.pos, f = camera.getWorldDirection(_sbV.clone()).setY(0).normalize(), C = SNOWCREW; if (!T) return null; const ok = [];
  for (const [lx, lz] of T) { const x = L.O.x + lx + rand(-C.side, C.side), z = L.O.z + lz + rand(-C.side, C.side), dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d < C.r[0] || d > C.r[1] || (dx * f.x + dz * f.z) / d > .35) continue; const y = groundUnder(x, z, P.y + 4); if (Math.abs(y - P.y) > 3 || golemBlocked(x, y + .1, z) || (NET.on && NET.coop && !netMineAt(x, z))) continue; ok.push([x, z]); } return ok.length ? pickOf(Math.random, ok) : null; }
function snowCrewTick(dt) { const C = SNOWCREW, R = RND.R; if (!R || !R.on || R.over || R.wave < 0) { C.next = C.first; return; } if ((C.next -= dt) > 0) return; C.next = 1; if (selecting || !ENEMY.on || NOROB.on || player.down || GF.kind !== 'flat') return; const P = player.pos; let n = 0, near = 0;
  for (const G of golems.slice()) { if (!G.alive) continue; const d = Math.hypot(G.pos.x - P.x, G.pos.z - P.z); if (G.crew && G.nsrc == null && d > C.gone && !(NET.on && NET.coop && netNearPeer(G.pos.x, G.pos.z))) { if (G.nid != null) NET.hostLive.delete(G.nid); netCull(G); continue; } n++; if (d < C.nearR) near++; }
  if (near >= C.near || n + C.group[0] > C.cap - C.keep) return; const s = snowCrewSpot(); if (!s) return; const k = Math.min(C.cap - C.keep - n, Math.round(rand(...C.group))), l = Math.hypot(s[0] - P.x, s[1] - P.z), hx = P.x + (s[0] - P.x) / l * C.home, hz = P.z + (s[1] - P.z) / l * C.home;
  for (let i = 0; i < k; i++) { const a = i / k * 6.283, G = addGolem(s[0] + Math.sin(a) * 1.3, s[1] + Math.cos(a) * 1.3, 0); G.crew = true; G.homePt = [hx + Math.sin(a) * 2, hz + Math.cos(a) * 2]; C.came++; } C.next = C.every; }
setTimeout(() => { updateMechShots = (f => function (dt) { const r = f.apply(this, arguments); try { snowCrewTick(dt); } catch (e) { if (!SNOWCREW.err) { SNOWCREW.err = String(e); console.warn('[snow crew]', e); } } return r; })(updateMechShots); }, 0);
