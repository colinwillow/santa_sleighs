// ---------------------------------------------------------------- SKYP PADS (build 165, his: "floating platforms with jets on them so you have to
// figure out how to get up to them"). A ROUTE of 4-6 hex platforms climbs from a launch spot: each a step of 3.5-5 m across and 2.4-3.3 m up (a
// double jump, the AIR HANG + boot jets, or the jetpack / a rocket jump for the long ones), the first 3 m up. Every platform hovers on THREE JETS
// (flames + sparks out of the nozzles, a cyan ring underneath) and bobs; every other one SLIDES back and forth and carries her. The TOP one holds
// a POWER CACHE (a spinning crystal): land on it = a burst of power + bomb charges. Colliders are live STATIC boxes moved each frame; a route
// avoids the chunk's blocks (a platform that would sit in a building is raised until it is clear).
const SKYP = { hp: 4, back: 25, r: 2.2, th: .4, first: 3, step: [4.4, 6], wallGap: 1.2, /* (hive worker, his: 'the yellow platforms are too small to hop between on mobile' + 'a platform in the side of the wall I was wall-running up'): wider, and kept wallGap m off any wall */ rise: [2.4, 3.3], n: [4, 6], slide: 2.4, period: 7 };
const skyPads = [];
// (build 701, his: "everything in the game is textured... the buildings got the blocks, the yellow blocks around the outside, gray blocks on the inside...
// those yellow platforms just do not fit... make them out of blocks"): SKY PADS: BLOCKS (default) builds each pad from the city's own cells -- a
// stepped hex top (a yellow block rim with a few blue / pink accent blocks, grey inside) on a tapering stack underneath -- breakable block by block
// (ANCHSID: a hit takes one block, the rest float on) and REBUILT by the world's regrow (REB: ~6 s, then the scan-in, never into her). OLD = the
// hex meshes. Block pads stand still for now (follow-up: moving block pads). The switch applies to pads built after it (new chunks / REBUILD).
const SKYB = { mode: (() => { try { return localStorage.getItem('santa.skypads') === 'OLD' ? 'OLD' : 'BLOCKS'; } catch (e) { return 'BLOCKS'; } })() };
function skyBlocks(px, py, pz, top) { const sid = nextSid++; if (CUR) CUR.sids.push(sid); ANCHSID.add(sid);
  const jT = Math.round((py + SKYP.th / 2) / CELL) - 1, ci = Math.floor(px / CELL), ck = Math.floor(pz / CELL), R = SKYP.r + .2, n = Math.ceil(R / CELL) + 1;
  const hex = (dx, dz, r) => Math.abs(dz) <= r * .866 && Math.abs(dx) * .866 + Math.abs(dz) * .5 <= r * .866;
  for (const [L, r] of [[0, R], [1, R - .7], [2, R - 1.3], [3, R - 1.8]]) for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
    const dx = (ci + a + .5) * CELL - px, dz = (ck + b + .5) * CELL - pz; if (!hex(dx, dz, r)) continue; const rim = !hex(dx, dz, r - .5);
    const fam = !rim ? 'pj0' : L === 0 ? ((((a + b) % 7) + 7) % 7 === 3 ? 'pj4' : (((a - b) % 9) + 9) % 9 === 5 ? 'pj9' : 'pj3') : L === 1 ? 'pj2' : 'pj5';   /* the city's own: grey pj0 deck, yellow pj3 rim, blue pj4 / pink pj9 accents, trim + foundation under */
    addCell(ci + a, jT - L, ck + b, FAMCOL[fam] ?? 0x56525e, sid, fam); }
  const yTop = (jT + 1) * CELL, g = new THREE.Group(); g.position.set(px, yTop - SKYP.th / 2, pz); scene.add(g);
  const st = { min: new THREE.Vector3(px - R * .75, yTop - .3, pz - R * .75), max: new THREE.Vector3(px + R * .75, yTop, pz + R * .75), m: null, sky: 1 };   /* (not in STATIC: the cells are the floor) the claim box */
  const P = { g, st, noz: [], home: new THREE.Vector3(px, yTop, pz), ph: 0, slide: null, ch: CUR, top, prev: g.position.clone(), blocks: true, sid };
  if (top) { const gem = new THREE.Mesh(coreGemGeo(), new THREE.ShaderMaterial({ uniforms: { uT: GLOWU.uGT, uGlow: { value: .7 } }, vertexShader: CRYSTAL_VS, fragmentShader: CRYSTAL_FS, toneMapped: false }));
    gem.scale.setScalar(1.3); gem.position.y = SKYP.th / 2 + 1.1; g.add(gem); P.gem = gem; }
  return P; }
setTimeout(() => { const b = document.createElement('button'), lbl = () => b.textContent = 'SKY PADS ' + SKYB.mode; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKYB.mode = SKYB.mode === 'BLOCKS' ? 'OLD' : 'BLOCKS'; try { localStorage.setItem('santa.skypads', SKYB.mode); } catch (er) {} lbl(); sfxSet('ui', .5, 1.1, 1.2); });
  if (typeof perfRow === 'function') perfRow('LOOK', b); else { const row = document.querySelector('#perf .prow'); if (row) row.appendChild(b); } }, 0);
const SKYM = { deck: new THREE.MeshStandardMaterial({ color: 0x3a3646, roughness: .45, metalness: .5 }), rim: new THREE.MeshStandardMaterial({ color: 0xd49a2a, roughness: .35, metalness: .7, emissive: new THREE.Color(.25, .14, 0) }),
  ring: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.8, 2.4), toneMapped: false }), noz: new THREE.MeshStandardMaterial({ color: 0x22202a, roughness: .4, metalness: .8 }) };
const SKYG = { deck: new THREE.CylinderGeometry(SKYP.r, SKYP.r * .85, SKYP.th, 6), rim: new THREE.CylinderGeometry(SKYP.r + .06, SKYP.r + .06, .09, 6), ring: new THREE.TorusGeometry(SKYP.r * .62, .05, 6, 24), noz: new THREE.CylinderGeometry(.13, .2, .35, 8) };
SKYG.ring.rotateX(Math.PI / 2);
function skyRoute(x, z, R) {
  const n = SKYP.n[0] + Math.floor(R() * (SKYP.n[1] - SKYP.n[0] + 1)); let a = R() * 6.28, px = x, pz = z, py = SKYP.first; const made = [];
  for (let q = 0; q < n; q++) {
    if (q) { a += between(R, -.9, .9); const d = between(R, ...SKYP.step); px += Math.cos(a) * d; pz += Math.sin(a) * d; py += between(R, ...SKYP.rise); }
    { const clear = (x, y, zz) => { const w = SKYP.r + SKYP.wallGap; overlaps(x - w, y - .6, zz - w, x + w, y + 2.4, zz + w, GOV); return !GOV.length; };
      let ok = clear(px, py, pz); // blocked: slide sideways first (keeps the climb reachable), only then rise
      for (let t = 1; !ok && t <= 8; t++) { const aa = a + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * .8, d = 2 + Math.ceil(t / 2) * 1.5, nx = px + Math.cos(aa) * d, nz = pz + Math.sin(aa) * d; if (clear(nx, py, nz)) { px = nx; pz = nz; ok = true; } }
      for (let t = 0; !ok && t < 6; t++) { py += 2.5; ok = clear(px, py, pz); } }
    if (SKYB.mode === 'BLOCKS') { const P = skyBlocks(px, py, pz, q === n - 1); skyPads.push(P); made.push(P); (CUR.skies = CUR.skies || []).push(P); continue; }
    const g = new THREE.Group(), deck = new THREE.Mesh(SKYG.deck, SKYM.deck), rim = new THREE.Mesh(SKYG.rim, SKYM.rim), ring = new THREE.Mesh(SKYG.ring, SKYM.ring);
    rim.position.y = SKYP.th / 2; ring.position.y = -SKYP.th / 2 - .02; g.add(deck, rim, ring); const noz = [];
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(SKYG.noz, SKYM.noz), aa = k / 3 * 6.283; m.position.set(Math.cos(aa) * SKYP.r * .55, -SKYP.th / 2 - .15, Math.sin(aa) * SKYP.r * .55); g.add(m); noz.push(m); }
    deck.castShadow = true; deck.receiveShadow = true; g.position.set(px, py, pz); scene.add(g);
    const st = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null, sky: 1 }; STATIC.push(st);
    let sl = q % 2 === 1 ? new THREE.Vector3(Math.cos(a + 1.57), 0, Math.sin(a + 1.57)) : null;
    if (sl) { const w = SKYP.r + SKYP.wallGap; for (const sg of [-1, 1]) { const x = px + sl.x * SKYP.slide * sg, zz = pz + sl.z * SKYP.slide * sg; overlaps(x - w, py - .6, zz - w, x + w, py + 2.4, zz + w, GOV); if (GOV.length) { sl = null; break; } } } /* (hive worker) a sliding pad whose slide would bring it within wallGap of a wall stays put */
    const P = { g, st, noz, home: new THREE.Vector3(px, py, pz), ph: R() * 6.28, slide: sl, ch: CUR, top: q === n - 1, prev: new THREE.Vector3(px, py, pz) };
    if (P.top) { const gem = new THREE.Mesh(coreGemGeo(), new THREE.ShaderMaterial({ uniforms: { uT: GLOWU.uGT, uGlow: { value: .7 } }, vertexShader: CRYSTAL_VS, fragmentShader: CRYSTAL_FS, toneMapped: false }));
      gem.scale.setScalar(1.3); gem.position.y = SKYP.th / 2 + 1.1; g.add(gem); P.gem = gem; }
    skyPads.push(P); made.push(P); (CUR.skies = CUR.skies || []).push(P); }
  return made; }
const _sk = new THREE.Vector3();
function updateSky(dt) { const Pl = player;
  for (const P of skyPads) { if (P.broken) continue;
    if (P.blocks) { if (P.top && !P.claimed && Pl.grounded && Math.abs(Pl.pos.y - P.st.max.y) < .15 && Pl.pos.x > P.st.min.x && Pl.pos.x < P.st.max.x && Pl.pos.z > P.st.min.z && Pl.pos.z < P.st.max.z) {   /* (build 701) a block pad: still; its cache */
        P.claimed = true; powerBurst(P.home.clone().setY(P.home.y + 1.2), 30); setCharges(pickOf(Math.random, ['plasma', 'cluster', 'vortex'])); sfxSet('powerup', .8, 1, 1.1) || sfxPickup(); if (P.gem) P.gem.visible = false; }
      if (P.gem && !P.claimed) P.gem.rotation.y += dt * 1.3; continue; }
    P.prev.copy(P.g.position);
    const t = clock + P.ph; P.g.position.copy(P.home); P.g.position.y += Math.sin(t * .9) * .22;
    if (P.slide) P.g.position.addScaledVector(P.slide, Math.sin(t * 6.283 / SKYP.period) * SKYP.slide);
    P.g.rotation.y += dt * .15;
    const p = P.g.position; P.st.min.set(p.x - SKYP.r * .9, p.y - SKYP.th / 2, p.z - SKYP.r * .9); P.st.max.set(p.x + SKYP.r * .9, p.y + SKYP.th / 2 + .05, p.z + SKYP.r * .9); /* (hive worker) the top = the yellow rim's top: she stands on it and her landing marker shows over it (it sat inside the rim) */
    // she rides it: standing on top, take its motion
    const on = Pl.grounded && Math.abs(Pl.pos.y - P.st.max.y) < .15 && Pl.pos.x > P.st.min.x && Pl.pos.x < P.st.max.x && Pl.pos.z > P.st.min.z && Pl.pos.z < P.st.max.z;
    if (on) { Pl.pos.x += p.x - P.prev.x; Pl.pos.z += p.z - P.prev.z; Pl.pos.y = P.st.max.y;
      if (P.top && !P.claimed) { P.claimed = true; powerBurst(p.clone().setY(p.y + 1.2), 30); setCharges(pickOf(Math.random, ['plasma', 'cluster', 'vortex'])); sfxSet('powerup', .8, 1, 1.1) || sfxPickup(); if (P.gem) P.gem.visible = false; } }
    if (P.gem && !P.claimed) P.gem.rotation.y += dt * 1.3;
    // the jets (only near her)
    if (p.distanceTo(Pl.pos) < 34) for (const nz of P.noz) { if (Math.random() < .5) { nz.getWorldPosition(_sk); _sk.y -= .2;
        puff(_sk, new THREE.Vector3(rand(-.3, .3), -rand(3, 6), rand(-.3, .3)), rand(.14, .24), .12, .03, facH(0xd8f8ff), facH(0x30a0ff), true, 1, 3); } }
  } }
// (build 171, his: "these platforms should be destructible"): every pad has SKYP.hp; shots chip it, a blast in reach takes 3; at 0 it BREAKS --
// gold + dark chunks, a plasma burst, its jets cut out -- and drops out of the route (she falls with it). It is rebuilt SKYP.back s later.
function padHurt(P, dmg) { if (P.broken) return; P.hp = (P.hp ?? SKYP.hp) - dmg; P.g.position.y -= .06; sfxSet('imp_metal', .5, .9, 1.1);
  if (P.hp > 0) return; P.broken = true; P.g.visible = false; const i = STATIC.indexOf(P.st); if (i >= 0) STATIC.splice(i, 1); const p = P.g.position;
  for (let q = 0; q < 16; q++) spawnDebris(p.x + rand(-1.2, 1.2), p.y, p.z + rand(-1.2, 1.2), rand(-4, 4), rand(1, 6), rand(-4, 4), q % 3 ? 0x3a3646 : 0xd49a2a, rand(.15, .35), rand(2, 4), 12);
  explode(p.clone(), 1.6, .7, .5, false, LASERFIX.on ? 'crash' : 'plasma', 'plasma'); sfxSet('clang', .7, .7, .85);
  setTimeout(() => { if (!skyPads.includes(P)) return; P.broken = false; P.hp = SKYP.hp; P.g.visible = true; STATIC.push(P.st); }, SKYP.back * 1000); }
function padAt(p, pad = .25) { for (const P of skyPads) { if (P.broken || P.blocks) continue; const a = P.st.min, b = P.st.max; if (p.x > a.x - pad && p.x < b.x + pad && p.y > a.y - pad - .4 && p.y < b.y + pad && p.z > a.z - pad && p.z < b.z + pad) return P; } return null; }
function skyUnload(ch) { for (const P of ch.skies || []) { scene.remove(P.g); if (P.sid) ANCHSID.delete(P.sid); const i = STATIC.indexOf(P.st); if (i >= 0) STATIC.splice(i, 1); const j = skyPads.indexOf(P); if (j >= 0) skyPads.splice(j, 1); } }
// (the heat hunt, Colin Dec 6) GOLEMS SLEEP FAR: a golem more than GSL.far m from her ticks every GSL.every-th frame with the time banked (its own dt: the walk,
// the waddle, the timers keep their pace); near: every frame, unchanged. The list is no longer copied every frame. Perf PERFORMANCE: GOLEM SLEEP.
const GSL = { on: true, far: 70, every: 4 }; try { if (localStorage.getItem('santa.gsleep') === '0') GSL.on = false; } catch (e) {}
// (1397, his long jet / bike run: "the minimap behind me is full of enemy arrows -- every area I pass leaves its enemies") LEFT-BEHIND ENEMIES GO DORMANT.
// Measured headless, a 160 s straight run: golems 34 -> 66, the ones > 150 m behind her 0 -> 23 and climbing, walkers 0 -> 9, golem CPU x3 -- the chunks and
// their hives unload, but what a hive had SENT OUT stayed, every one still thinking (walkers never slept: GSL skips them). Now, every DORM.ms:
//  * past DORM.r m (beyond the fog: nothing to see) a golem / mech / walker is FROZEN -- not updated at all, kept exactly as it is; back inside, it goes on;
//  * past DORM.far m, one a hive base SENT OUT (G.hiveHome) is let go (removed): its base refills to its cap (2-3) only when she is back near it, and a
//    destroyed hub / base stays destroyed (HIVE.mem) -- so no endless spawns, no pile-up. Anything else (placed, chunk-made, bosses) is never removed here.
// (1399) wasps, flyers, Kasa and the robot bosses freeze past DORM.r too (state kept, never removed).
// Perf PERFORMANCE: LEFT-BEHIND ENEMIES DORMANT ON / OFF (santa.dorm); OFF = the old path (all of them run, forever).
const DORM = { on: (() => { try { return localStorage.getItem('santa.dorm') !== '0'; } catch (e) { return true; } })(), r: 125, far: 190, ms: 500, frozen: 0, gone: 0 };
setInterval(() => { try { if (selecting || typeof player === 'undefined' || !player) return; const P = player.pos; let fz = 0; const drop = [];
  for (const G of golems) { if (!G.alive || !G.pos || G.centi) { G.dorm = false; continue; }
    const d = Math.hypot(P.x - G.pos.x, P.z - G.pos.z); G.dorm = DORM.on && d > DORM.r; if (G.dorm) fz++;
    if (G.robot || G.kasa || G.wasp || G.flyer) continue; /* (1399) wasps / flyers / Kasa / robot bosses: frozen past DORM.r too (their own loops, 04 / 04b), NEVER let go */
    if (DORM.on && d > DORM.far && G.hiveHome !== undefined && G.hiveHome !== null) drop.push(G); }
  for (const G of drop) { try { removeGolem(G); DORM.gone++; } catch (e) {} } DORM.frozen = fz - drop.length; } catch (e) { console.warn('[dorm]', e); } }, DORM.ms);
setTimeout(() => { if (window.JAX) window.JAX.DORM = DORM; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'LEFT-BEHIND ENEMIES DORMANT: ' + (DORM.on ? 'ON (> ' + DORM.r + ' m frozen: ' + DORM.frozen + '; hive spawns > ' + DORM.far + ' m let go: ' + DORM.gone + ')' : 'OFF (all run)'); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DORM.on = !DORM.on; if (!DORM.on) for (const G of golems) G.dorm = false; lb(); try { localStorage.setItem('santa.dorm', DORM.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
const _gsList = [];
function updateGolems(dtAll) { let dt = dtAll;
  const P = player; _gsList.length = 0; for (const G of golems) _gsList.push(G);
  for (const G of _gsList) {
    if (!G.alive || G.robot || G.kasa || G.wasp || G.flyer || G.centi || G.piece /* 12p */) continue;
    if (G.dorm && DORM.on) continue; /* (1397) DORMANT: left far behind -- frozen as it is (below) */
    dt = dtAll; if (GSL.on && !(G.drop > 0) && !G.spider) { G.slAcc = (G.slAcc || 0) + dtAll; G.slK = (G.slK || 0) + 1; if (Math.hypot(P.pos.x - G.pos.x, P.pos.z - G.pos.z) > GSL.far && G.slK % GSL.every && G.slAcc < .3) continue; dt = G.slAcc; G.slAcc = 0; }
    try { enemyStride(G, G.spider ? 'spider' : G.mech ? 'mech' : 'golem'); } catch (e) {} /* (build 812) its footsteps, by distance covered */
    if (G.spider) { spiderUpdate(G, dt); continue; } // (the spider walker crawls on any surface: its own AI + movement, 05j)
    G.t += dt;
    if (G.drop > 0) { // falling in from the sky
      G.drop -= dt; const floor = groundUnder(G.pos.x, G.pos.z, G.pos.y);
      G.pos.y = Math.max(floor, G.pos.y - dt * 24);
      if (G.pos.y <= floor + .01 && G.drop > 0) { G.drop = 0; shk('land', .08); puff(G.pos.clone(), new THREE.Vector3(0, .5, 0), .7, .4, 1.4, facH(0xcfc4b0), facH(0x9a907f), false, .5, 2); }
      continue;
    }
    const dx = P.pos.x - G.pos.x, dz = P.pos.z - G.pos.z, d = Math.hypot(dx, dz);
    G.state = d < GOLEM.see && !selecting && G.eng !== false ? 'chase' : 'wander'; /* (build 581) the leash (05d engTick) */
    let want = 0, wyaw = G.yaw;
    if (G.state === 'chase') { wyaw = Math.atan2(dx, dz); want = d > GOLEM.reach * .8 ? GOLEM.speed : 0; }
    else { G.wander -= dt; if (G.wander <= 0) { G.wander = rand(1.5, 4); G.wdir = rand(0, 6.28); G.idle = Math.random() < .4; const h = engHome(G); if (Math.hypot(h[0] - G.pos.x, h[1] - G.pos.z) > 7) { G.wdir = Math.atan2(h[0] - G.pos.x, h[1] - G.pos.z); G.idle = false; } } wyaw = G.wdir; want = G.idle ? 0 : GOLEM.speed * .4; } /* (build 581) far from home: walk back */
    if (G.mech) { const q = mechQuirk(G, dt); want *= q.k * (G.gait || 1); wyaw += q.yaw; if (G.side) { G.side.t -= dt; wyaw += G.side.a; if (G.side.t <= 0) G.side = null; } } /* (04 MLIFE) quirks, its own pace, the side step */
    let dy = wyaw - G.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); G.yaw += G.mech ? clamp(dy * (1 - Math.exp(-4 * dt)), -2.6 * dt, 2.6 * dt) : dy * (1 - Math.exp(-6 * dt)); /* a mech turns smoothly, capped: no snap flips */
    if (G.grounded) { const vk = G.mech ? 5 : 8; G.vel.x = damp(G.vel.x, Math.sin(G.yaw) * want, vk, dt); G.vel.z = damp(G.vel.z, Math.cos(G.yaw) * want, vk, dt); }
    G.vel.y -= 24 * dt;
    // move, sliding on walls; a low block is hopped
    const nx = G.pos.x + G.vel.x * dt, nz = G.pos.z + G.vel.z * dt;
    const hop = G.mech ? 0 : 6; // (build 144) mechs do not hop: blocked = they turn and go round
    if (!golemBlocked(nx, G.pos.y, G.pos.z)) G.pos.x = nx; else if (hop && G.grounded && !golemBlocked(nx, G.pos.y + .6, G.pos.z)) G.vel.y = hop; else { G.vel.x = 0; if (!G.mech) G.wdir += 2; } /* a mech slides along it (MLIFE unstick handles the rest: no flip-flop jitter) */
    if (!golemBlocked(G.pos.x, G.pos.y, nz)) G.pos.z = nz; else if (hop && G.grounded && !golemBlocked(G.pos.x, G.pos.y + .6, nz)) G.vel.y = hop; else { G.vel.z = 0; if (!G.mech) G.wdir += 2; }
    G.pos.y += G.vel.y * dt;
    const floor = groundUnder(G.pos.x, G.pos.z, G.pos.y + .3);
    let top = floor; overlaps(G.pos.x - GOLEM.half, G.pos.y, G.pos.z - GOLEM.half, G.pos.x + GOLEM.half, G.pos.y + .5, G.pos.z + GOLEM.half, GOV);
    for (let o = 0; o < GOV.length; o += 6) if (GOV[o + 4] <= G.pos.y + .55) top = Math.max(top, GOV[o + 4]);
    if (G.pos.y <= top) { G.pos.y = top; G.vel.y = 0; G.grounded = true; } else G.grounded = false;
    if (G.mech) { mechThink(G, dt, d, dx, dz); mechUnstick(G, dt, want); }
    // the shove
    G.cd -= dt;
    if (G.state === 'chase' && d < GOLEM.reach && Math.abs(P.pos.y - G.pos.y) < 1.2 && G.cd <= 0 && !P.kd) {
      G.cd = GOLEM.cd; G.lunge = .25;
      P.vel.x += dx / (d || 1) * GOLEM.shove; P.vel.z += dz / (d || 1) * GOLEM.shove; P.vel.y = Math.max(P.vel.y, GOLEM.shoveUp); P.grounded = false; P.blastT = .25;
      shk('hurt', .2); sfxThud(); P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1);
      if (G.mech) { const hp = P.pos.clone().setY(P.pos.y + .9); for (let q = 0; q < 16; q++) spark(hp, new THREE.Vector3(rand(-4, 4), rand(0, 4), rand(-4, 4)), rand(.3, .5), rand(.3, .6), q < 4 ? q : 12 + (q % 4), facH([1.6, .6, 2]), { drag: 3 }); sfxSet('plasmaHit', .6, 1, 1.2); } // the PLASMA PUNCH
    }
    // the waddle: a rock side to side and a bob in step with its speed, a lean into a lunge, a white flash when hit
    const sp = Math.hypot(G.vel.x, G.vel.z), ph = G.t * (4 + sp * 2.2);
    G.lunge = Math.max(0, (G.lunge || 0) - dt);
    // THE FLINCH (his, build 54: "no hit animations"): a hit rocks it back AWAY from the shot and it springs upright again
    G.flinch = Math.max(0, (G.flinch || 0) - dt * 3.2); const fl = Math.sin(G.flinch * Math.PI) * G.flinch * .55, fd = G.flinchDir || 0;
    { const fk = G.mech ? .35 : 1; G.m.rotation.set(G.lunge * .5 * fk - Math.cos(fd) * fl * fk, G.yaw, Math.sin(fd) * fl * fk); }
    if (G.spider) spiderTick(G, sp, dt); else golemPose(G, sp, dt); // (the spider walker: its own gait, 05j)
    G.flash = Math.max(0, G.flash - dt);
    if (!G.mech) G.body.scale.setScalar(1 + G.flash * .8); // (build 172, his: "the robot shouldn't do the cute squash")
    if (G.pos.y < -20) removeGolem(G);
  }
  dt = dtAll;
  // THEY DON'T STACK INTO EACH OTHER (his, build 55): any two golems closer than GOLEM.space shove apart, half each, softly (a body width
  // per ~.15 s), never into a wall; a tiny nudge when they sit exactly on top of each other
  for (let a = 0; a < golems.length; a++) for (let c = a + 1; c < golems.length; c++) {
    const A = golems[a], C = golems[c]; if (!A.alive || !C.alive || A.drop > 0 || C.drop > 0 || Math.abs(A.pos.y - C.pos.y) > 1.2) continue;
    let dx = C.pos.x - A.pos.x, dz = C.pos.z - A.pos.z, d = Math.hypot(dx, dz);
    if (d >= GOLEM.space) continue; if (d < 1e-3) { dx = Math.random() - .5; dz = Math.random() - .5; d = Math.hypot(dx, dz); }
    const push = Math.min(GOLEM.space - d, 6 * dt) / 2, ux = dx / d * push, uz = dz / d * push;
    if (!golemBlocked(A.pos.x - ux, A.pos.y, A.pos.z - uz)) { A.pos.x -= ux; A.pos.z -= uz; }
    if (!golemBlocked(C.pos.x + ux, C.pos.y, C.pos.z + uz)) { C.pos.x += ux; C.pos.z += uz; }
  }
}

// ---------------------------------------------------------------- NIGHT LIGHTS: lamp posts, burning barrels, the gun light, glowing eyes.
// A POOL of real PointLights made at boot (intensity 0 by day -- adding a light later recompiles every material: Korajin's torch rule), handed each
// frame to the light sources nearest him. The lamps' glass and the flames are HDR emissive so the bloom picks them up.
const NL = { pool: 4, dist: 13, lampI: 10, fireI: 12, gunI: 5, all: (() => { try { return localStorage.getItem('santa.lamp4') === '1'; } catch (e) { return false; } })() };
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), lbl = () => b.textContent = 'LAMP LIGHTS ' + (NL.all ? 'ALL 4' : 'NEAREST 2'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NL.all = !NL.all; try { localStorage.setItem('santa.lamp4', NL.all ? '1' : '0'); } catch (er) {} lbl(); }); row.insertBefore(b, row.firstChild); }, 0);
const NLIGHTS = []; for (let i = 0; i < NL.pool; i++) { const L = new THREE.PointLight(0xffb060, 0, NL.dist, 1.8); scene.add(L); NLIGHTS.push(L); }
const LAMPS = [];
const LAMP_HOME = [[11.7, 11.7], [-11.7, 11.7], [11.7, -11.7], [-11.7, -11.7]]; // (build 607) the plaza's four corners (the avenues + loop bring their own neon lamps)
const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x2b2a28, roughness: .6, metalness: .4 });
const lampGlassMat = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: .2, roughness: .4 });
const lampGeo = { post: new THREE.CylinderGeometry(.07, .1, 3, 8), arm: new THREE.BoxGeometry(.6, .08, .08), glass: new THREE.CylinderGeometry(.16, .12, .34, 8), cap: new THREE.ConeGeometry(.24, .16, 8) };
let LAMPFM = null; function lampFmGeo() { return LAMPFM || (LAMPFM = mergeGeometries([fmCyl(lampGeo.post, .085, 3).translate(0, 1.5, 0), fmLocalBox(.6, .08, .08).translate(.25, 2.9, 0), fmCyl(lampGeo.cap, .24, .16).translate(.5, 2.92, 0)])); }   /* (1538) the plaza lamp's post / arm / cap, uv in metres */
function addLamp(x, z) {
  const y = groundUnder(x, z, 40), g = new THREE.Group();
  const glass = new THREE.Mesh(lampGeo.glass, lampGlassMat); glass.position.set(.5, 2.68, 0);
  if (FMF.on) { g.add(fmGeoMesh(lampFmGeo(), 6, [.42, .4, .48], 'metal'), glass); }   /* (1538) FLAT MAT FIX: post + arm + cap one painted draw (the glass stays its own: the shootable head, SLAMP) */
  else { const post = new THREE.Mesh(lampGeo.post, lampPostMat); post.position.y = 1.5; post.castShadow = true;
    const arm = new THREE.Mesh(lampGeo.arm, lampPostMat); arm.position.set(.25, 2.9, 0);
    const cap = new THREE.Mesh(lampGeo.cap, lampPostMat); cap.position.set(.5, 2.92, 0);
    g.add(post, arm, glass, cap); } g.position.set(x, y, z); g.rotation.y = rand(0, 6.28); scene.add(g);
  const L = { g, pos: new THREE.Vector3(), col: 0xffb060, k: NL.lampI, ph: rand(0, 9) };
  glass.getWorldPosition(L.pos); g.updateMatrixWorld(true); glass.getWorldPosition(L.pos);
  LAMPS.push(L); if (CUR) CUR.lamps.push(L); try { slampAdd({ a: L.pos.clone().setY(L.pos.y + .17), b: L.pos.clone().setY(L.pos.y - .17), r: .26, glass, lamp: L, obj: g }); } catch (e) {} /* (1297) shootable (01 SLAMP) */ return L;
}
function removeLamp(L) { scene.remove(L.g); const i = LAMPS.indexOf(L); if (i >= 0) LAMPS.splice(i, 1); }
const CRYSTALS = [];
const crystalMat = new THREE.MeshStandardMaterial({ color: 0x9effe6, emissive: 0x3fe6c0, emissiveIntensity: .35, roughness: .3, metalness: .1, flatShading: true });
const crystalGeo = new THREE.OctahedronGeometry(.5, 0); crystalGeo.scale(.55, 1.6, .55);
function addCrystals(x, z) { // a grounded CLUSTER (never a lone floating diamond): a big one, two leaning ones, little ones at the foot
  const y = groundUnder(x, z, 40), g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(crystalGeo, crystalMat), s = i === 0 ? 1.1 : rand(.35, .75);
    c.scale.setScalar(s); c.position.set(i ? rand(-.6, .6) : 0, .55 * s * 1.2 - .15, i ? rand(-.6, .6) : 0); c.rotation.set(i ? rand(-.5, .5) : 0, rand(0, 6), i ? rand(-.5, .5) : 0); c.castShadow = true; g.add(c); }
  g.position.set(x, y, z); scene.add(g);
  const C = { g, pos: new THREE.Vector3(x, y + 1, z), col: 0x5fffd0, k: 7, ph: rand(0, 9) }; CRYSTALS.push(C); if (CUR) CUR.crystals.push(C); return C;
}
function removeCrystals(C) { scene.remove(C.g); const i = CRYSTALS.indexOf(C); if (i >= 0) CRYSTALS.splice(i, 1); }
const CRYSTAL_HOME = [[9.5, 30], [-9.5, 26], [30, 9.5], [-26, -9.5]]; // (build 607) inside the loop's quarters
const _nlc = [];
function updateNightLights(dt) {
  const f = TIME.f, P = player;
  lampGlassMat.emissiveIntensity = .15 + 4.5 * f;
  crystalMat.emissiveIntensity = .35 + 3.2 * f + .4 * Math.sin(clock * 1.3);
  gunLight.intensity = NL.gunI * f * (launcher.visible ? 1 : 0);
  if (launcher.visible) { launcher.updateMatrixWorld(true); gunLight.position.set(0, .12, .7).applyMatrix4(launcher.matrixWorld); }
  eyeMat.color.setRGB(1 + 2.5 * f, .69 * (1 + 2.5 * f), .19 * (1 + 2.5 * f));
  barrelBand.emissiveIntensity = 1.2 + 2.5 * f;
  _nlc.length = 0;
  if (f > .03) {
    for (const L of LAMPS) _nlc.push([L.pos.distanceToSquared(P.pos), L.pos, L.col, L.k * (.92 + .08 * Math.sin(clock * 9 + L.ph))]);
    for (const C of CRYSTALS) _nlc.push([C.pos.distanceToSquared(P.pos), C.pos, C.col, C.k * (.8 + .2 * Math.sin(clock * 1.6 + C.ph))]);
    // BURNING BARRELS at night: a flame on top (pooled puffs) and a flickering light
    for (const b of barrels) { if (!b.alive) continue; const d2 = b.pos.distanceToSquared(P.pos); if (d2 > 900) continue;
      const fl = .8 + .2 * Math.sin(clock * 17 + b.pos.x) * Math.sin(clock * 11 + b.pos.z);
      if (Math.random() < dt * 22 * f) puff(_v.set(b.pos.x + rand(-.15, .15), b.pos.y + .6, b.pos.z + rand(-.15, .15)), new THREE.Vector3(rand(-.2, .2), rand(1.2, 2.2), rand(-.2, .2)), rand(.35, .6), .32, .08, facH(0xffe080), facH(0xff4010), true, 1, 1.2, 1.5);
      if (Math.random() < dt * 5 * f) puff(_v.set(b.pos.x, b.pos.y + 1.1, b.pos.z), new THREE.Vector3(rand(-.3, .3), rand(1, 1.6), rand(-.3, .3)), rand(1.4, 2.2), .25, 1.1, facH(0x5a5048), facH(0x2c2a28), false, .45, .6, .4);
      _nlc.push([d2, b.pos.clone().setY(b.pos.y + .9), 0xff7a28, NL.fireI * fl]); }
    _nlc.sort((a, b) => a[0] - b[0]);
  }
  const sewOn = typeof sewNL === 'function' && sewNL(_nlc, P); if (sewOn) _nlc.sort((a, b) => a[0] - b[0]);   /* (01c) below the street: the sewer's lamps, full strength day or night */
  /* (optimization pass) LAMP LIGHTS: each pool light is one more light in every lit pixel's shader. NEAREST 2 (default) keeps only the 2 nearest lamps /
     crystals / burning barrels lit; ALL 4 as before. The count never changes with the time of day (a change recompiles every lit material);
     only the switch changes it. Perf panel LAMP LIGHTS NEAREST 2 / ALL 4 (santa.lamp4). */
  const nOn = NL.all ? NLIGHTS.length : 2;   /* a fixed count, day and night (dark by day): a count change recompiles every lit material */
  for (let i = 0; i < NLIGHTS.length; i++) { const L = NLIGHTS[i], c = _nlc[i], v = i < nOn; if (L.visible !== v) L.visible = v;
    if (c && v) { L.position.copy(c[1]); L.color.setHex(c[2]); L.intensity = c[3] * (sewOn ? 1 : f); } else L.intensity = 0; }
}

// ---------------------------------------------------------------- FLYING SAUCERS: drifting overhead, wobbling, a ring of blinking lights under
// the rim, a glowing glass dome, and now and then a TRACTOR BEAM sweeping the ground. They keep to a ring round him so there are always a few up.
const SAUCER = { n: 0, alt: [16, 30], ring: [18, 60] };
const saucers = [];
{
  const hull = new THREE.MeshStandardMaterial({ color: 0x8e96a6, roughness: .35, metalness: .7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x7affe6, emissive: 0x35ffd8, emissiveIntensity: 1.6, roughness: .2, transparent: true, opacity: .85 });
  const lit = [0xff3ad0, 0x35fff0, 0xfff07a].map(c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) }));
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6affe0).multiplyScalar(.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const discG = new THREE.SphereGeometry(2.4, 24, 10); discG.scale(1, .26, 1);
  const domeG = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const bulbG = new THREE.SphereGeometry(.14, 6, 4);
  for (let i = 0; i < SAUCER.n; i++) {
    const g = new THREE.Group(), disc = new THREE.Mesh(discG, hull); disc.castShadow = true;
    const dome = new THREE.Mesh(domeG, glass); dome.position.y = .35; dome.scale.set(1, .85, 1);
    g.add(disc, dome);
    const bulbs = [];
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = new THREE.Mesh(bulbG, lit[k % 3]); b.position.set(Math.cos(a) * 2.1, -.2, Math.sin(a) * 2.1); g.add(b); bulbs.push(b); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.6, 5, 1, 24, 1, true), beamMat.clone()); beam.position.y = -.5; g.add(beam);
    scene.add(g);
    saucers.push({ g, bulbs, beam, a: Math.random() * 6.28, r: SAUCER.ring[0] + Math.random() * (SAUCER.ring[1] - SAUCER.ring[0]), y: SAUCER.alt[0] + Math.random() * (SAUCER.alt[1] - SAUCER.alt[0]),
      sp: (.04 + Math.random() * .06) * (Math.random() < .5 ? -1 : 1), ph: Math.random() * 9, beamT: 0, cx: 0, cz: 0 });
  }
}
function updateSaucers(dt) {
  const P = player;
  for (const S of saucers) {
    S.a += S.sp * dt; S.ph += dt;
    S.cx = damp(S.cx, P.pos.x, .15, dt); S.cz = damp(S.cz, P.pos.z, .15, dt); // the ring drifts after him, slowly
    S.g.position.set(S.cx + Math.cos(S.a) * S.r, S.y + Math.sin(S.ph * .7) * 1.2, S.cz + Math.sin(S.a) * S.r);
    S.g.rotation.set(Math.sin(S.ph * 1.1) * .08, S.ph * .6, Math.cos(S.ph * .9) * .08);
    S.bulbs.forEach((b, k) => { b.visible = Math.sin(S.ph * 6 - k * .9) > -.2; });
    // a TRACTOR BEAM now and then: grows down to the ground, holds, withdraws
    if (S.beamT <= 0 && Math.random() < dt * .06) S.beamT = 5;
    S.beamT -= dt; const k = S.beamT > 0 ? Math.min(1, Math.min(S.beamT, 5 - S.beamT) / .8) : 0;
    const h = S.g.position.y - groundUnder(S.g.position.x, S.g.position.z, 60);
    S.beam.scale.set(1, Math.max(.01, h * k), 1); S.beam.position.y = -.5 - h * k / 2; S.beam.material.opacity = .28 * k; S.beam.visible = k > .01;
  }
}

// ---------------------------------------------------------------- rockets
const rockets = [];
const rocketGeo = new THREE.CylinderGeometry(.07, .09, .55, 8); rocketGeo.rotateX(Math.PI / 2);
const rocketMat = new THREE.MeshStandardMaterial({ color: 0x4e5a3a, roughness: .6, metalness: .3 });
const noseGeo = new THREE.ConeGeometry(.09, .22, 8); noseGeo.rotateX(Math.PI / 2); noseGeo.translate(0, 0, .38);
const noseMat = new THREE.MeshStandardMaterial({ color: 0x8b8f80, roughness: .4, metalness: .6 });
function fireRocket(from, dir, launch = 1, extra = false) { if (!extra) lootShot('rpg', null, null, from, dir, launch); /* (build 246) ammo, (247) SPREAD rockets (05g) */
  const m = new THREE.Group(); m.add(new THREE.Mesh(rocketGeo, rocketMat), new THREE.Mesh(noseGeo, noseMat));
  m.position.copy(from); m.lookAt(from.clone().add(dir)); scene.add(m);
  rockets.push({ m, v: dir.clone().multiplyScalar(typeof RKT2 !== 'undefined' ? RKT2.v : 26), age: 0, launch, t0: performance.now(), from: from.clone() }); /* (09 ROCKET FIRE) ROCKET SPEED (was 26 m/s) */
  // back-blast + muzzle
  for (let i = 0; i < 6; i++) puff(from.clone().addScaledVector(dir, -1.2), dir.clone().multiplyScalar(-rand(3, 7)).add(new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1))), rand(.5, .9), .3, 1.1, facH(0xbdb6aa), facH(0x777068), false, .6, 2.5, .8);
  puff(from, dir.clone().multiplyScalar(2), .12, .35, .6, facH(0xffe9a0), facH(0xff7020), true);
  if (!gsyn('gs_rocket', .75, .94, 1.06)) sfxLaunch(); /* (build 828) GUN SOUNDS: SYNTH */
}
function solidAt(p) {
  if (GF.local) { GF.local = false; const r = solidAt(gfW(p, new THREE.Vector3())); GF.local = true; return r || p.y <= 0; } // (build 238) a point in a gravity frame: asked in the world
  for (const G of golems) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .55) && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.4)) return true;
  if (p.y <= 0 && !ugAir(p.x, p.y, p.z)) return true; /* (958) the street plane is solid -- but not inside a tunnel / a manhole column (01b) */
  if (GF.kind === 'cube') { const c = GF.cube.c, h = GF.cube.h; if (Math.abs(p.x - c.x) < h && Math.abs(p.y - c.y) < h && Math.abs(p.z - c.z) < h) return true; } /* the cube planet's BODY stops rockets / grenades */
  if (cellAt(p.x, p.y, p.z)) return true;
  if (typeof arnSolid === 'function' && arnSolid(p)) return true; /* (05y) the arena ball: rockets burst on it, grenades bounce off it */
  if (typeof conSolid === 'function' && conSolid(p)) return true; /* (05za) the Construct's loose cubes */
  if (craneAt(p)) return true; // (build 202) the crane's parts stop rockets / grenades (05c)
  if (hiveSolid(p)) return true; /* (hive worker) the flyer base's hull stops grenades (its open top lets them in) */
  for (const b of STATIC) if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) return true;
  for (const b of barrels) if (b.alive && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < .5 && Math.abs(p.y - b.pos.y) < .6) { b.fuse = .001; return true; }
  return false;
}
const _step = new THREE.Vector3();
function updateRockets(dt) {
  for (let r = rockets.length - 1; r >= 0; r--) {
    const R = rockets[r]; R.age += dt;
    if (R.hm) homingSteer(R, dt); else if (R.lk) rktSteer(R, dt); /* (09) a LOCK rocket */ else { if (typeof RKT2 !== 'undefined' && RKT2.curve && R.age > .04) rktCurve(R, dt); /* (09 ROCKET CURVE) a gentle bend onto a near miss */ R.v.multiplyScalar(1 + dt * (typeof RKT2 !== 'undefined' ? .25 : .9)); } // a little acceleration -- the motor (heat-seekers: 09 homingSteer); at ROCKET SPEED it starts fast, so only a touch more
    const dist = R.v.length() * dt, n = Math.ceil(dist / .2);
    _step.copy(R.v).multiplyScalar(dt / n);
    let hit = false;
    for (let s = 0; s < n && !hit && !R.boom; s++) { /* (09 ROCKET CURVE / seekers) a fuse that went off this frame: it blows HERE, not one step past */
      R.m.position.add(_step);
      if (solidAt(R.m.position) || (NET.vs && netPupAt(R.m.position, .2))) { R.m.position.sub(_step); hit = true; } /* ONLINE VERSUS: their puppet stops it too (11_net) */
    }
    if (Math.random() < .9) puff(R.m.position.clone(), new THREE.Vector3(rand(-.3, .3), rand(0, .4), rand(-.3, .3)), rand(.5, 1) * (R.hm ? .8 : 1), R.hm ? .1 : .18, R.hm ? .42 : .7, facH(0xddd6cc), facH(0x8a857e), false, .55, 1.5, .6);
    puff(R.m.position.clone(), new THREE.Vector3(), .06, .22, .1, facH(0xfff0a0), facH(0xff6010), true);
    if (hit || R.boom || R.age > (R.hm ? HOMING.life : 3)) { netBoom(R.m.position, R.org ? R.org.R : R.hm ? HOMING.R : 2.3, R.org ? R.org.power : R.hm ? HOMING.power : 1, 'boom'); /* ONLINE (11_net): the others see it go off */
      if (R.org) orgBurst(R); /* (09z) a firework */ else if (R.hm) explode(R.m.position.clone(), HOMING.R, HOMING.power, .4); else explode(R.m.position.clone(), 2.3, 1, R.launch);
      scene.remove(R.m); rockets.splice(r, 1);
    }
  }
  let nBoom = 0;
  for (const b of barrels) {
    if (!b.alive || b.fuse < 0) continue;
    b.fuse -= dt;
    if (b.fuse <= 0 && BLB.on && nBoom >= BLB.frame) { b.fuse = .001; continue; } /* (1543) BLAST BUDGET: the rest of a chain waits a frame */
    if (b.fuse <= 0) { nBoom++; b.alive = false; scene.remove(b.m); explode(b.pos.clone(), 3.2, 1.35, 1, true); lootRoll(b.pos, 'barrel'); /* (build 246) 05g */
      if (!barrelBreak(b)) for (let i = 0; i < 6; i++) spawnDebris(b.pos.x, b.pos.y, b.pos.z, rand(-8, 8), rand(6, 14), rand(-8, 8), i % 2 ? 0xc2311f : 0x3a3a3a, rand(.15, .3), 4, 14); }
  }
}

// ---------------------------------------------------------------- FIRE (build 126, his: "borrow the fire sprites from KORAJIN so we can do actual fire in the
// barrels"): Korajin's flame flipbook (images/fire_sprites_01 -> textures/fire_sheet.webp, 4 x 4: a tongue flares, curls and burns out over its life) on
// ONE points system (every fire in the level = 1 draw). Every barrel burns in its open top; a lit fuse makes it ROAR; the fires light the ground (GI).
const FLAME = { max: 700, n: 0, i: 0, rate: 16, fuseRate: 70, life: [.6, 1.0], size: [.55, .95] };
{ const N = FLAME.max, geo = new THREE.BufferGeometry();
  FLAME.pos = new Float32Array(N * 3); FLAME.siz = new Float32Array(N); FLAME.frm = new Float32Array(N); FLAME.alp = new Float32Array(N); FLAME.age = new Float32Array(N).fill(9); FLAME.lf = new Float32Array(N).fill(1); FLAME.vy = new Float32Array(N); FLAME.vx = new Float32Array(N); FLAME.vz = new Float32Array(N); FLAME.s0 = new Float32Array(N);
  geo.setAttribute('position', new THREE.BufferAttribute(FLAME.pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(FLAME.siz, 1)); geo.setAttribute('aFrame', new THREE.BufferAttribute(FLAME.frm, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(FLAME.alp, 1));
  const tex = texL.load('./textures/fire_sheet.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
  FLAME.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aSize, aFrame, aAlpha; varying float vF, vA; uniform float uScale; void main() { vF = aFrame; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / max(.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uMap; varying float vF, vA; void main() { if (vA <= .001) discard; float f = floor(vF); vec2 cell = vec2(mod(f, 4.), 3. - floor(f / 4.)); vec2 uv = (cell + vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)) / 4.; vec4 c = texture2D(uMap, uv); gl_FragColor = vec4(c.rgb * c.a * vA * 2.2, c.a * vA); }' });
  FLAME.pts = new THREE.Points(geo, FLAME.mat); FLAME.pts.frustumCulled = false; FLAME.pts.renderOrder = 5; scene.add(FLAME.pts); }
function fireEmit(x, y, z, k = 1, v = null) { const i = FLAME.i; FLAME.i = (FLAME.i + 1) % FLAME.max; // (build 174) v: a thrust velocity (a jet nozzle)
  FLAME.pos[i * 3] = x + rand(-.12, .12); FLAME.pos[i * 3 + 1] = y; FLAME.pos[i * 3 + 2] = z + rand(-.12, .12); FLAME.age[i] = 0; FLAME.lf[i] = rand(FLAME.life[0], FLAME.life[1]) * (.8 + .4 * k);
  FLAME.s0[i] = rand(FLAME.size[0], FLAME.size[1]) * k; FLAME.vy[i] = rand(.7, 1.3) * (.8 + .5 * k); FLAME.vx[i] = rand(-.15, .15); FLAME.vz[i] = rand(-.15, .15);
  if (v) { FLAME.vx[i] = v.x; FLAME.vy[i] = v.y; FLAME.vz[i] = v.z; FLAME.lf[i] *= .35; } }
function updateFire(dt) {
  FLAME.mat.uniforms.uScale.value = renderer.domElement.height * .5 / Math.tan(camera.fov * Math.PI / 360);
  for (const b of barrels) { if (!b.alive) continue; const d2 = b.pos.distanceToSquared(player.pos); if (d2 > 1600) continue;
    const fuse = b.fuse >= 0, rate = fuse ? FLAME.fuseRate : FLAME.rate; b.fireAcc = (b.fireAcc || 0) + dt * rate;
    while (b.fireAcc >= 1) { b.fireAcc--; fireEmit(b.pos.x, b.pos.y + .5, b.pos.z, fuse ? 1.6 : 1); } }
  let live = 0; for (let i = 0; i < FLAME.max; i++) { if (FLAME.age[i] >= FLAME.lf[i]) { FLAME.alp[i] = 0; continue; } live++; FLAME.age[i] += dt; const u = FLAME.age[i] / FLAME.lf[i];
    FLAME.pos[i * 3] += FLAME.vx[i] * dt; FLAME.pos[i * 3 + 1] += FLAME.vy[i] * dt; FLAME.pos[i * 3 + 2] += FLAME.vz[i] * dt;
    FLAME.frm[i] = Math.min(15.99, u * 16); FLAME.siz[i] = FLAME.s0[i] * (.7 + .5 * u); FLAME.alp[i] = Math.min(1, u * 8) * (1 - Math.max(0, u - .75) * 4); }
  /* (idle uploads) all flames dead and already sent dead: no re-upload of the 700-sprite pool */
  if (!live && FLAME.idle) return; FLAME.idle = !live; const g = FLAME.pts.geometry; for (const k of ['position', 'aSize', 'aFrame', 'aAlpha']) g.attributes[k].needsUpdate = true;
}

// ---------------------------------------------------------------- grenades
const grenades = [];
const nadeGeo = new THREE.SphereGeometry(.13, 12, 9); nadeGeo.scale(1, 1.2, 1);
const nadeMat = new THREE.MeshStandardMaterial({ color: 0x3f4a2c, roughness: .6, metalness: .3 });
const nadeLed = new THREE.MeshBasicMaterial({ color: 0xff2a10 });
const NADE_G = 24;
// THE THROW GUIDE (his, build 61: "the arc feels cheap... a white dash line... glitches when you go higher and lower... something more
// stylized that shows height and distance"): a glowing RIBBON (thin at the hand, fullest at the apex, soft beads flowing toward the
// target), its SHADOW on the ground beneath (the gap between them IS the height), and a RETICLE on the ground the size of the real blast
// (3 m) -- turning segments, a pulse. The landing height glides onto ledges instead of snapping (no more jumping arc).
const NG = { n: 48, w: .085, beadLen: .55, beadSpeed: 1.6, col: new THREE.Color(0x7dffd8), blast: 3.0 };
function stripGeo(n) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  const uv = new Float32Array(n * 4); for (let i = 0; i < n; i++) { uv[i * 4] = uv[i * 4 + 2] = i / (n - 1); uv[i * 4 + 1] = -1; uv[i * 4 + 3] = 1; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); return g; }
const ribbonMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uLen: { value: 10 }, uC: { value: NG.col } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT, uLen; uniform vec3 uC; varying vec2 vUv;
    void main(){ float edge = 1. - smoothstep(.35, 1., abs(vUv.y));                                   // soft sides
      float s = vUv.x * uLen / ${NG.beadLen.toFixed(2)} - uT * ${NG.beadSpeed.toFixed(2)}; float f = fract(s);
      float bead = smoothstep(0., .18, f) * (1. - smoothstep(.45, .7, f));                           // a soft pill every beadLen m, flowing
      float a = edge * (.28 + .72 * bead) * smoothstep(0., .12, vUv.x) * (1. - smoothstep(.9, 1., vUv.x) * .6);
      gl_FragColor = vec4(uC * (1.2 + bead * .8), a); }` });
const shadowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide,
  uniforms: {}, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 vUv; void main(){ float a = (1. - smoothstep(.2, 1., abs(vUv.y))) * smoothstep(0., .15, vUv.x) * .38; gl_FragColor = vec4(.02, .04, .08, a); }' });
const ribbon = new THREE.Mesh(stripGeo(NG.n), ribbonMat), ribShadow = new THREE.Mesh(stripGeo(NG.n), shadowMat);
for (const m of [ribbon, ribShadow]) { m.frustumCulled = false; m.visible = false; scene.add(m); } ribbon.renderOrder = 6; ribShadow.renderOrder = 4;
const reticleMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, /* (his: the ground ring z-fought) */ blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uC: { value: NG.col } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vUv;
    void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x);
      float seg = step(.28, fract((a + uT * .5) / 6.2832 * 6.));                                     // the blast edge: six turning segments
      float ring = (1. - smoothstep(.0, .035, abs(r - .93))) * seg;
      float tick = (1. - smoothstep(.0, .02, abs(r - .8))) * step(.9, fract(a / 6.2832 * 24.)) * .6;  // fine inner ticks
      float pulse = fract(uT * .9); float pr = (1. - smoothstep(0., .03, abs(r - pulse * .9))) * (1. - pulse) * .7;
      float core = (1. - smoothstep(.05, .14, r)) + (1. - smoothstep(.0, .025, abs(r - .22))) * .8;
      float fill = (1. - smoothstep(.6, .95, r)) * .06;
      float v = ring + tick + pr + core + fill; if (r > 1.) v = 0.;
      gl_FragColor = vec4(uC * 1.4, clamp(v, 0., 1.)); }` });
const reticle = new THREE.Mesh(new THREE.PlaneGeometry(NG.blast * 2, NG.blast * 2), reticleMat);
reticle.rotation.x = -Math.PI / 2; reticle.renderOrder = 5; reticle.visible = false; scene.add(reticle);
/* (his: 'the end marker doesn't turn to the surface') ADAPTIVE MARKER for the stick / pad / crosshair arc: the true flight stepped against the street, the boxes,
   the walls (as 05s thgDraw): the face it meets = the normal (the axis whose step from the last free point blocks), a slope tilts it by the ground's even gradient */
const _mkP = new THREE.Vector3(), _mkN = new THREE.Vector3(), _mkZ = new THREE.Vector3(0, 0, 1), _mkQ = new THREE.Vector3(), _mkS = new THREE.Vector3();
function nadeHitN(a, v, g, outP, outN) { const at = (t, o) => o.set(a.x + v.x * t, a.y + v.y * t - .5 * g * t * t, a.z + v.z * t);
  const flo = (q, py) => q.y <= floorBelow(q.x, q.z, py + .3), blk = (q, py) => flo(q, py) || solidAt(q);
  for (let i = 1; i <= 160; i++) { const t1 = i * .025, py = at(t1 - .025, _mkQ).y; at(t1, outP); if (!blk(outP, py)) continue;
    let lo = t1 - .025, hi = t1; for (let j = 0; j < 6; j++) { const m = (lo + hi) / 2; if (blk(at(m, outP), at(lo, _mkQ).y)) hi = m; else lo = m; } at(hi, outP); const L = at(lo, _mkQ); outN.set(0, 1, 0);
    if (solidAt(outP) && !flo(outP, L.y)) { let best = 0; for (const ax of ['x', 'y', 'z']) { const dd = outP[ax] - L[ax]; if (Math.abs(dd) < 1e-5) continue; _mkS.copy(L); _mkS[ax] = outP[ax]; if (solidAt(_mkS) && Math.abs(dd) > best) { best = Math.abs(dd); outN.set(0, 0, 0); outN[ax] = -Math.sign(dd); } }
      if (!best) outN.set(v.x, v.y - g * hi, v.z).normalize().negate(); outP.copy(L); return true; }
    const yb = Math.max(L.y, outP.y) + .3, h0 = floorBelow(outP.x, outP.z, yb), e = .35, fb = (dx, dz) => floorBelow(outP.x + dx, outP.z + dz, yb) - h0; outP.y = h0;
    const xa = fb(e, 0), xb = -fb(-e, 0), za = fb(0, e), zb = -fb(0, -e), even = (p, q) => Math.abs(p - q) < .06 && Math.abs(p) < e * 1.5;
    if (even(xa, xb) && even(za, zb) && (Math.abs(xa + xb) > .02 || Math.abs(za + zb) > .02)) outN.set(-(xa + xb) / (2 * e), 1, -(za + zb) / (2 * e)).normalize(); return true; }
  return false; }
const arc = ribbon, mark = reticle, _mkFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); // (old names, still read elsewhere)
const _rc = new THREE.Vector3(), _rt = new THREE.Vector3(), _rs = new THREE.Vector3(), _rp = [];
const _rpS = [];
function drawGuide(from, vel, T, dt) {
  const n = NG.n, pr = ribbon.geometry.attributes.position, ps = ribShadow.geometry.attributes.position;
  if (cubeGLive() && GF.local) { /* TRUE cube gravity: simulate the flight in the world (the same steps the grenade takes), n points evenly by time */
    const P0 = gfW(from, _cgPts[0] = _cgPts[0] || new THREE.Vector3()); const v = _cgV.copy(vel).applyQuaternion(GF.Qd), h = 1 / 60, L = []; const p = P0.clone(); let t = 0;
    for (; t < 3.5; t += h) { L.push(p.clone()); gravUp(p, CUBEG.up); v.addScaledVector(CUBEG.up, -NADE_G * h); p.addScaledVector(v, h); if (cubeGIn(p)) { L.push(p.clone()); break; } }
    for (let i = 0; i < n; i++) { const k = Math.min(L.length - 1, Math.round(i / (n - 1) * (L.length - 1))); (_rp[i] = _rp[i] || new THREE.Vector3()).copy(L[k]); gravUp(L[k], CUBEG.up);
      const c = GF.cube.c, hh = GF.cube.h, r = GF.cube.r || 0, hi = hh - r, q = _cgD.set(Math.max(-hi, Math.min(hi, L[k].x - c.x)), Math.max(-hi, Math.min(hi, L[k].y - c.y)), Math.max(-hi, Math.min(hi, L[k].z - c.z)));
      (_rpS[i] = _rpS[i] || new THREE.Vector3()).copy(c).add(q).addScaledVector(CUBEG.up, r + .08); }   /* its shadow: on the cube's surface under each point */
    drawGuide.sim = 1; drawGuide.land = L[L.length - 1]; }
  else { drawGuide.sim = 0; tarcSet(from, vel, NADE_G, T); for (let i = 0; i < n; i++) { const t = T * i / (n - 1); tarcAdd((_rp[i] = _rp[i] || new THREE.Vector3()).set(from.x + vel.x * t, from.y + vel.y * t - .5 * NADE_G * t * t, from.z + vel.z * t), t); } /* THROW ARC FROM: the shown start moved */
  /* (his, the CUBE ZONE: the stick-aim arc never showed) off the flat world the aim runs in HER face's frame (the pose window: GF.local), so the arc's points are
     local -- written straight into the (world) ribbon they were drawn ~300 m away. Each point (+ its shadow, on her face's plane at the landing's height) is mapped
     to the world first */
  } const loc = !drawGuide.sim && typeof GF !== 'undefined' && GF.local && GF.kind !== 'flat'; if (loc) for (let i = 0; i < n; i++) { (_rpS[i] = _rpS[i] || new THREE.Vector3()).set(_rp[i].x, nadeTarget.y + .08, _rp[i].z); gfW(_rpS[i], _rpS[i]); gfW(_rp[i], _rp[i]); }
  let len = 0; for (let i = 1; i < n; i++) len += _rp[i].distanceTo(_rp[i - 1]);
  camera.getWorldPosition(_rc);
  for (let i = 0; i < n; i++) {
    const p = _rp[i], q = _rp[Math.min(n - 1, i + 1)], o = _rp[Math.max(0, i - 1)], u = i / (n - 1);
    _rt.subVectors(q, o).normalize(); _rs.subVectors(_rc, p).cross(_rt).normalize();
    const w = NG.w * (.45 + .9 * Math.sin(Math.PI * Math.min(1, u * 1.15))); // thin at the hand, fullest near the apex
    pr.setXYZ(i * 2, p.x - _rs.x * w, p.y - _rs.y * w, p.z - _rs.z * w); pr.setXYZ(i * 2 + 1, p.x + _rs.x * w, p.y + _rs.y * w, p.z + _rs.z * w);
    if (loc) { const S = _rpS[i], sw = .07 + .05 * u; ps.setXYZ(i * 2, S.x - _rs.x * sw, S.y - _rs.y * sw, S.z - _rs.z * sw); ps.setXYZ(i * 2 + 1, S.x + _rs.x * sw, S.y + _rs.y * sw, S.z + _rs.z * sw); continue; } /* (cube) the shadow on her face */
    const gy = groundUnder(p.x, p.z, p.y) + .08, sx = -_rt.z, sz = _rt.x, sl = Math.hypot(sx, sz) || 1, sw = .07 + .05 * u;
    ps.setXYZ(i * 2, p.x - sx / sl * sw, gy, p.z - sz / sl * sw); ps.setXYZ(i * 2 + 1, p.x + sx / sl * sw, gy, p.z + sz / sl * sw);
  }
  pr.needsUpdate = ps.needsUpdate = true; ribbonMat.uniforms.uLen.value = len; ribbonMat.uniforms.uT.value += dt; reticleMat.uniforms.uT.value += dt;
}
const nadeTarget = new THREE.Vector3();
let nadeCd = 0;
function throwVel(from, to, out) { // a lob that lands on `to`: the flight is longer the further it goes
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz), T = (.45 + d * .055) * (typeof slLoft === 'function' ? slLoft() : 1); /* (12d) the sling's flatter loft: the apex scales by slLoft^2 */
  throwVel.T = T; return out.set(dx / T, (to.y - from.y + .5 * NADE_G * T * T) / T, dz / T);
}
const _hand = new THREE.Vector3(), _tv = new THREE.Vector3();
const NADE_SMOOTH = 7; // how fast the landing ring follows the thumb (lower = more drag)
const nadeOff = new THREE.Vector2(), _qt = new THREE.Vector3(); let nadeShown = false, nadeY = 0;
// THE RELEASE POINT: one fixed spot over her right shoulder -- the guide starts here and the grenade leaves from here (it used to start
// from a guess while the real throw left the moving hand, so the arc never began where the grenade did)
function handPos(out) { const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); return out.set(P.pos.x - fz * .22 + fx * .15, P.pos.y + 1.75, P.pos.z + fx * .22 + fz * .15); }
// THROW ARC FROM (his, Dec 12: the arc starting at the grenade in her hand throws him off -- start it at her CENTRE so it sits mid-screen, easier to place).
// DISPLAY ONLY: the grenade still leaves her hand on the true path, the landing ring / marker is that path's real impact. The drawn curve = the true path +
// (start - hand) x (1 - smoothstep(0, t_apex, t)): it begins at her hips (or chest), leaves along the true launch direction, and from the APEX on it IS the true
// arc (same apex height, same landing, C1 -- no kink). Perf: THROW ARC FROM HEAD (default: .3 m in front of her head along the camera) / HIPS / CHEST / HAND (old). Used by drawGuide (ARC) + 05s thgDraw (START+RING).
const THARC = { fwd: .3, from: (() => { try { const v = localStorage.getItem('santa.tharc'); return ['HEAD', 'HIPS', 'CHEST', 'HAND'].includes(v) ? v : 'HEAD'; } catch (e) { return 'HEAD'; } })(), o: new THREE.Vector3(), h: new THREE.Vector3(), ta: 1, on: false, mdl: null, b: {} };
function tarcSet(a, v, g, T) { THARC.on = false; if (THARC.from === 'HAND' || !model || (typeof GF !== 'undefined' && GF.kind !== 'flat')) return;
  if (THARC.mdl !== model) { THARC.mdl = model; THARC.b = {}; model.traverse(o => { if (o.isBone) for (const n of ['Hips', 'Spine2', 'Head']) if (!THARC.b[n] && o.name.endsWith(n)) THARC.b[n] = o; }); }
  const F = THARC.from, b = THARC.b[F === 'HIPS' ? 'Hips' : F === 'HEAD' ? 'Head' : 'Spine2']; const dy0 = F === 'HIPS' ? 1 : F === 'HEAD' ? 1.62 : 1.35; let dy = dy0; if (b) { b.getWorldPosition(THARC.h); dy = THARC.h.y - player.pos.y; if (!(dy > .3 && dy < 3)) dy = dy0; }
  /* (06 NADE GUIDE = INPUT ONLY: the stub wobbled with her idle bob / run sway) the start = HER spot + the bone's height, the height eased hard (~.03 a frame): no animation in it */
  const kk = F + '|' + charId; THARC.dy = THARC.dy || {}; THARC.dy[kk] = THARC.dy[kk] == null || window.__ngiOff ? dy : THARC.dy[kk] + (dy - THARC.dy[kk]) * .03; THARC.h.set(player.pos.x, player.pos.y + THARC.dy[kk], player.pos.z);
  if (F === 'HEAD') { const cy = typeof camYaw !== 'undefined' ? camYaw : player.yaw; THARC.h.x += Math.sin(cy) * THARC.fwd; THARC.h.z += Math.cos(cy) * THARC.fwd; } /* HEAD (his reference: 'right out of the head-ish, a foot in front, centred'): THARC.fwd m along the camera's forward */
  THARC.o.subVectors(THARC.h, a); THARC.ta = Math.max(.08, Math.min(T > 0 ? T : 9, v.y / g)); THARC.on = true; }
function tarcAdd(p, t) { if (!THARC.on) return p; const u = Math.min(1, t / THARC.ta); return p.addScaledVector(THARC.o, 1 - u * u * (3 - 2 * u)); }
function tarcVel(d, t) { if (!THARC.on) return d; const u = Math.min(1, t / THARC.ta); return u >= 1 ? d : d.addScaledVector(THARC.o, -6 * u * (1 - u) / THARC.ta); } /* the shown curve's tangent */
// (12i, Colin on the cube: "the grenade aim line is straight") CUBE GRENADE GRAVITY: TRUE (default) -- on the cube a grenade falls along the field where IT is
// (00b gravUp: the rounded box's own normal), so it bends round an edge; each step its frame is turned to that field (the velocity carried over). The arc
// preview runs the same flight (a world-space simulation against the cube's body) and the landing ring sits where it lands. FRAME = the old fixed throw frame.
const CUBEG = { on: (() => { try { return localStorage.getItem('santa.cubenade') !== 'FRAME'; } catch (e) { return true; } })(), q: new THREE.Quaternion(), up: new THREE.Vector3(), Y: new THREE.Vector3(0, 1, 0) };
function cubeGLive() { return CUBEG.on && typeof GF !== 'undefined' && GF.kind === 'cube' && !GF.orb; }
function nadeReframe(G, p) { if (!G.Q) return; if (!G.Qown) { G.Q = G.Q.clone(); G.Qown = 1; } gravUp(p, CUBEG.up); CUBEG.q.setFromUnitVectors(CUBEG.Y, CUBEG.up);
  G.v.applyQuaternion(G.Q).applyQuaternion(_cgI.copy(CUBEG.q).invert()); G.Q.copy(CUBEG.q); }
const _cgI = new THREE.Quaternion(), _cgP = new THREE.Vector3(), _cgV = new THREE.Vector3(), _cgD = new THREE.Vector3(), _cgPts = [];
// inside the cube's rounded body? (the bare paint cube: its body is the only solid)
function cubeGIn(p) { const c = GF.cube.c, h = GF.cube.h, r = GF.cube.r || 0, hi = h - r; _cgD.set(Math.max(-hi, Math.min(hi, p.x - c.x)), Math.max(-hi, Math.min(hi, p.y - c.y)), Math.max(-hi, Math.min(hi, p.z - c.z)));
  return _cgP.set(p.x - c.x, p.y - c.y, p.z - c.z).distanceTo(_cgD) < r + .05 || (Math.abs(p.x - c.x) < h && Math.abs(p.y - c.y) < h && Math.abs(p.z - c.z) < h && r === 0); }
function grenadeAim(dt, aimNow) {
  nadeCd -= dt;
  // (build 118, his: "back to equipping a bomb and throwing it with the right stick how it was -- I'm not feeling the down thing") the slingshot is gone:
  // the GRENADE slot in the weapon pill, then the right stick UP aims (orbit; any push in twin aim), its push = distance, letting go throws
  const P = player, showPad = weapon() === 'grenade' && pads.R.id !== null && (CTRL.mode === 'orbit' && !nadeShown ? -pads.R.y > .3 : Math.hypot(pads.R.x, Math.min(pads.R.y, 0)) > .3); // (build 152) up starts it; once shown, any push up-or-sideways holds it
  const showMouse = weapon() === 'grenade' && mouse.active && !TPS.lock && pads.R.id === null && pads.L.id === null && aimNow;
  if (showPad) { // stick push = distance, 3 .. 18 m, eased (fine control near), and the landing point DRAGS after the thumb
    const push = CTRL.mode === 'orbit' ? Math.max(.31, -pads.R.y) : Math.hypot(pads.R.x, pads.R.y); // (build 173) the UP push = the distance; sideways only steers
    const m = Math.pow(clamp((push - .3) / .7, 0, 1), 1.4), dist = 3 + m * 15;
    const rx = aimW.x * dist, rz = aimW.z * dist;
    if (!nadeShown) nadeOff.set(rx, rz); else { nadeOff.x = damp(nadeOff.x, rx, NADE_SMOOTH, dt); nadeOff.y = damp(nadeOff.y, rz, NADE_SMOOTH, dt); }
    nadeTarget.set(P.pos.x + nadeOff.x, 0, P.pos.z + nadeOff.y);
  } else if (showMouse) {
    raycaster.setFromCamera(new THREE.Vector2(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera);
    plane.set(new THREE.Vector3(0, 1, 0), 0); raycaster.ray.intersectPlane(plane, nadeTarget);
    const dx = nadeTarget.x - P.pos.x, dz = nadeTarget.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 20) { nadeTarget.x = P.pos.x + dx / d * 20; nadeTarget.z = P.pos.z + dz / d * 20; }
  }
  const showQ = !showPad && !showMouse && QN.held && !!qnTarget(_qt); /* RB held: the arc to the crosshair's point (where the release throws) */
  if (showQ) { nadeTarget.copy(_qt); nadeY = arc.visible ? damp(nadeY, _qt.y, 10, dt) : _qt.y; nadeTarget.y = nadeY; }
  if (showPad || showMouse || showQ) {
    if (!showQ && GF.kind !== 'flat') { /* (12i, Colin on the cube: 'the grenade line is straight') off the flat world the ground under the target is HER face, ~her height (in her frame): the old query looked under 50 m -- the world street 0, 320 m below the cube */
      let y = ngiOn() ? P.pos.y : groundUnder(nadeTarget.x, nadeTarget.z, P.pos.y + 12); if (!(y > P.pos.y - 14)) y = P.pos.y; /* (06 NADE GUIDE = INPUT ONLY) */ nadeY = arc.visible ? damp(nadeY, y, 10, dt) : y; nadeTarget.y = nadeY; }
    else if (!showQ) { nadeTarget.y = groundUnder(nadeTarget.x, nadeTarget.z, 50);
    const cTop = Math.max(floorBelow(nadeTarget.x, nadeTarget.z, 40), (() => { let y = nadeTarget.y; for (let j = 0; j < 60; j++) if (cellAt(nadeTarget.x, (j + .5) * CELL, nadeTarget.z)) y = Math.max(y, (j + 1) * CELL); return y; })()); // (build 173) every surface: blocks, street decks, sky pads, static boxes
    nadeY = arc.visible ? damp(nadeY, cTop, 10, dt) : cTop; nadeTarget.y = nadeY; } /* glides onto a ledge, never snaps */
    handPos(_hand); throwVel(_hand, nadeTarget, _tv);
    drawGuide(_hand, _tv, throwVel.T, dt); /* the lob's OWN flight time (slLoft included): the drawn arc ended past the ring (into the cube) whenever the loft was not 1 */
    ribbon.visible = ribShadow.visible = true;
    mark.position.set(nadeTarget.x, nadeTarget.y + .1, nadeTarget.z); if (typeof GF !== 'undefined' && GF.local && GF.kind !== 'flat') { gfW(mark.position, mark.position); mark.quaternion.copy(GF.Qd).multiply(_mkFlat); } else if (nadeHitN(_hand, _tv, NADE_G, _mkP, _mkN)) { mark.position.copy(_mkP).addScaledVector(_mkN, .08); mark.quaternion.setFromUnitVectors(_mkZ, _mkN); } else mark.rotation.set(-Math.PI / 2, 0, 0); mark.visible = true; /* (cube) the landing ring on her face */
  } else { ribbon.visible = ribShadow.visible = false; mark.visible = false; }
  const wasShown = nadeShown; nadeShown = showPad;
  if (throwReq.z) {
    const ok = weapon() === 'grenade' && nadeCd <= 0 && P.rollT <= 0;
    if (ok && throwReq.z === 1 && wasShown) { // the pad came off: throw exactly where the (smoothed) arc was showing
      nadeTarget.set(P.pos.x + nadeOff.x, nadeY, P.pos.z + nadeOff.y); // exactly the landing the guide showed
      P.yaw = Math.atan2(nadeOff.x, nadeOff.y);
    } else if (ok && throwReq.z === 2) { // (build 147) the QUICK TOSS: along the swipe (screen direction), onto the nearest enemy within 30 deg + 22 m that way, else 11 m out
      const dir = _tv.copy(camR).multiplyScalar(throwReq.x).addScaledVector(camF, throwReq.y).setY(0).normalize(); let best = null, bs = 0;
      for (const G of golems) { if (!G.alive || G.drop > 0) continue; const dx = G.pos.x - P.pos.x, dz = G.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 2 || d > 22) continue;
        const c = (dx * dir.x + dz * dir.z) / d; if (c > .866 && c / d > bs) { bs = c / d; best = G; } }
      if (best) nadeTarget.set(best.pos.x, groundUnder(best.pos.x, best.pos.z, best.pos.y + 1), best.pos.z);
      else { nadeTarget.set(P.pos.x + dir.x * 11, 0, P.pos.z + dir.z * 11); nadeTarget.y = groundUnder(nadeTarget.x, nadeTarget.z, 50); }
      P.yaw = Math.atan2(nadeTarget.x - P.pos.x, nadeTarget.z - P.pos.z);
    } else if (ok && throwReq.z === 1) { // a quick release that never showed an arc: from the stick
      const m = clamp((Math.hypot(throwReq.x, throwReq.y) - .3) / .7, 0, 1), dist = 3 + m * 15;
      const dir = _tv.copy(camR).multiplyScalar(throwReq.x).addScaledVector(camF, throwReq.y).normalize();
      P.yaw = Math.atan2(dir.x, dir.z);
      nadeTarget.set(P.pos.x + dir.x * dist, 0, P.pos.z + dir.z * dist); nadeTarget.y = groundUnder(nadeTarget.x, nadeTarget.z, 50);
    }
    if (ok) { P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = nadeTarget.clone(); nadeCd = throwReq.z === 2 ? .38 : .6; sfxWhoosh(); } // released at the throw's release frame (updateThrow)
    throwReq.set(0, 0, 0);
  }
}
// the grenade in his hand while cocked / mid-throw, and the release itself
const handNade = new THREE.Mesh(nadeGeo, nadeMat); handNade.castShadow = true; handNade.visible = false; scene.add(handNade);
// FOOT CONTACT: each toe's height above her feet, per frame -- a toe that was LIFTED (STEPS.up) and comes DOWN (STEPS.down) is a footfall:
// the sound of the surface under it (a block by its family, a set piece = stone, the ground = grass), louder the faster she goes
const STEPS = { up: .11, down: .055, gap: .16, vol: .42, feet: null, st: [1, 1], t: [0, 0] };
// (R0-H4, his: "a BIG BOY ... interesting WEIGHT") HEFT: a row's def.heft (> 1; none = 1 = every other hero) makes the hero land and step HEAVY -- each footfall
// lower (pitch x (1 - step.pitch * h)) with a low thud under it, a small dust kick at the foot and (running) a faint camera thump; each landing more dust, a deeper
// body dip, a lower thud and a small camera thump even off a plain jump. h = heft - 1 (capped 1.5). Perf LOOK: HEFT ON / OFF (santa.heft), HEFT CAM ON / OFF (santa.heftcam)
const HEFT = { on: (() => { try { return localStorage.getItem('santa.heft') !== 'OFF'; } catch (e) { return true; } })(), cam: (() => { try { return localStorage.getItem('santa.heftcam') !== 'OFF'; } catch (e) { return true; } })(),
  step: { thud: .16, pitch: .22, dust: 3, shake: .012 }, land: { dust: 1, dip: .6, shake: .05, pitch: .25, vol: .4 }, n: 0 };
function heftK() { const r = typeof RECS !== 'undefined' && RECS[charId], d = r && r.def; return HEFT.on && d && d.heft > 1 ? Math.min(1.5, d.heft - 1) : 0; }
// SURFACE FOOTSTEPS (build 807, his: "tag different materials as metal, asphalt, dirt, grass, maybe wood for crates... the footsteps should make different
// noises depending on what you're walking on"). surfAt(x, y, z) -> 'asphalt' | 'concrete' | 'metal' | 'wood' | 'grass' | 'dirt' | 'glass' | 'water', from the
// first that answers: (1) a BLOCK under the foot (09 cellSurf: metal / wood / glass, else concrete); (2) the highest STATIC box whose top is at her feet --
// its own surf tag (kit pieces via slice_arch KITSURF: floor_trim / grate / platform / pad = metal, crates = wood, stone / tile / slab = concrete; the hive,
// loot crates, pads = metal; the skyway deck = asphalt) or by its flags (sky pads, the cube zone, puzzle pieces = metal), else concrete; (3) on the ground:
// a short ray down onto the STREET meshes (01 SURFM: road = asphalt, sidewalk / kerb = concrete); (4) the painted ground's lot under her (01 gLotAt:
// city lot = asphalt, paving = concrete, sand / dirt = dirt, moss = grass; the street / apron band = concrete; the home turf = grass). SURFSND.cur = the last one.
const SURFSND = { on: (() => { try { return localStorage.getItem('santa.surfsnd') !== '0'; } catch (e) { return true; } })(),
  vol: (() => { try { const v = parseFloat(localStorage.getItem('santa.stepvol')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(), cur: '-', why: '',
  set: { asphalt: 'st_asphalt', concrete: 'step_stone', metal: 'step_metal', wood: 'step_wood', grass: 'step_grass', dirt: 'st_dirt', glass: 'st_glass', water: 'st_water' },
  gain: { asphalt: .36, concrete: 1, metal: 1, wood: 1, grass: 1.1, dirt: .4, glass: .32, water: .38 }, land: .42 };
const _sfRay = new THREE.Raycaster(), _sfO = new THREE.Vector3(), _sfD = new THREE.Vector3(0, -1, 0);
function surfAt(x, y, z) {
  const cl = cellAt(x, y - .15, z); if (cl) { const m = cellSurf(cl); SURFSND.why = 'block'; return m === 'metal' || m === 'wood' || m === 'glass' ? m : 'concrete'; }
  let best = null; for (const b of STATIC) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && Math.abs(b.max.y - y) < .3 && (!best || b.max.y > best.max.y)) best = b;
  if (best) { SURFSND.why = best.surf ? 'tag' : 'box'; return best.surf || (best.sky || best.cz || best.pz ? 'metal' : 'concrete'); }
  if (y < .6 && SURFM.length) { _sfO.set(x, y + .5, z); _sfRay.set(_sfO, _sfD); _sfRay.far = 1.2; const live = SURFM.filter(m => m.parent); if (live.length !== SURFM.length) { SURFM.length = 0; SURFM.push(...live); }
    const h = _sfRay.intersectObjects(SURFM, false)[0]; if (h && h.object.userData.surf) { SURFSND.why = 'street'; return h.object.userData.surf; } }
  if (y > .6) { SURFSND.why = 'high'; return 'concrete'; }
  const k = typeof gLotAt === 'function' ? gLotAt(x, z) : 0; SURFSND.why = 'ground';
  return k === 1 ? 'asphalt' : k === 2 || k === -1 ? 'concrete' : k === 3 ? 'dirt' : 'grass'; }
// (1403, Colin on BUNNY BASIC: "her FEET SINK through the ground on some surfaces -- feet under the sidewalk") the street's SIDEWALK slabs are drawn SW.h (9 cm)
// up but have no collider: every hero stood 9 cm into them. SURFACE LIFT: a short ray down onto the drawn street (01 SURFM) under her, every SLIFT.dt s or
// SLIFT.step m moved (the merged street meshes are not cheap to cast), and her body is lifted by the drawn surface's height over her collider (eased; 0..SLIFT.max).
// Only on the flat world near the ground, grounded. Perf PLAYER & MOVES: SURFACE LIFT (santa.slift).
const SLIFT = { on: (() => { try { return localStorage.getItem('santa.slift') !== '0'; } catch (e) { return true; } })(), dt: .1, step: .1, max: .15, rate: 14, t: 0, tgt: 0, cur: 0, lx: 1e9, lz: 1e9, hits: 0 };
function surfLift(P, dt) { if (!SLIFT.on || !SURFM.length || (typeof gravRound === 'function' && gravRound()) || P.pos.y > .6) { SLIFT.tgt = 0; }
  else if (P.grounded) { SLIFT.t -= dt; if (SLIFT.t <= 0 || Math.hypot(P.pos.x - SLIFT.lx, P.pos.z - SLIFT.lz) > SLIFT.step) { SLIFT.t = SLIFT.dt; SLIFT.lx = P.pos.x; SLIFT.lz = P.pos.z;
    _sfO.set(P.pos.x, P.pos.y + .5, P.pos.z); _sfRay.set(_sfO, _sfD); _sfRay.far = .5 + SLIFT.max + .05; const live = SURFM.filter(m => m.parent); if (live.length !== SURFM.length) { SURFM.length = 0; SURFM.push(...live); }
    const h = _sfRay.intersectObjects(SURFM, false)[0]; SLIFT.tgt = h ? Math.max(0, Math.min(SLIFT.max, h.point.y - P.pos.y)) : 0; if (h) SLIFT.hits++; } }
  SLIFT.cur += (SLIFT.tgt - SLIFT.cur) * (1 - Math.exp(-SLIFT.rate * dt)); return SLIFT.cur; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SURFACE LIFT ' + (SLIFT.on ? 'ON (feet on the drawn sidewalk) · ' + Math.round(SLIFT.cur * 100) + ' cm' : 'OFF (feet on the collider)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLIFT.on = !SLIFT.on; try { localStorage.setItem('santa.slift', SLIFT.on ? '1' : '0'); } catch (er) {} lb(); }); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 1000);
  try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) { window.JAX.SLIFT = SLIFT; window.JAX.SURFM = SURFM; } }, 0);
// (build 810, his: "Let's do it!") PUDDLES: when it rains (WETU.uWet), a foot plant on the OPEN GROUND answers WATER where the ground shader paints a puddle --
// the same field as 01 WETROUGH's 'pud' term (gHash / gNoise ported 1:1 to JS, float32-rounded like the GPU), weighted by uWet so a dry day never splashes.
// (The road's wet shader is one even slick, no puddle pattern, so only the open ground puddles.) PUDDLE.at = the threshold on uWet * pud.
const PUDDLE = { at: .3, wetMin: .3 }, _f = Math.fround;
function gHashJ(x, y) { const fr = v => _f(v - Math.floor(v)), m = _f(.1031); let a = fr(_f(x * m)), b = fr(_f(y * m)), c = a;
  const d = _f(_f(_f(a * _f(b + 33.33)) + _f(b * _f(c + 33.33))) + _f(c * _f(a + 33.33))); a = _f(a + d); b = _f(b + d); c = _f(c + d); return fr(_f(_f(a + b) * c)); }
function gNoiseJ(x, y) { x = _f(x); y = _f(y); const ix = Math.floor(x), iy = Math.floor(y); let fx = _f(x - ix), fy = _f(y - iy); fx = _f(fx * fx * (3 - 2 * fx)); fy = _f(fy * fy * (3 - 2 * fy));
  const a = gHashJ(ix, iy), b = gHashJ(ix + 1, iy), c = gHashJ(ix, iy + 1), d = gHashJ(ix + 1, iy + 1), u = a + (b - a) * fx, v = c + (d - c) * fx; return u + (v - u) * fy; }
function puddleAt(x, z) { const w = WETU.uWet.value; if (!(w > PUDDLE.wetMin)) return 0; const ss = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  x = _f(x); z = _f(z); const S = (k, o) => [_f(_f(x * k) + o), _f(_f(z * k) + o)];   /* q * k + o in float32, as the shader does */
  const grain = gNoiseJ(...S(_f(2.7), 0)), pud = ss(.6, .74, gNoiseJ(...S(_f(.085), _f(3.1))) * .7 + gNoiseJ(...S(_f(.31), _f(9.7))) * .3) * (.75 + .25 * grain); return pud * w; }
function stepSurf(x, y, z) { let s = surfAt(x, y, z); if (!SURFSND.set[s]) s = /metal/.test(s || '') ? 'metal' : /wood/.test(s || '') ? 'wood' : /glass/.test(s || '') ? 'glass' : 'concrete'; /* a tag outside the step table (the freighter's 'block_metal'...) -> its nearest set (it threw in sfxSet on his 1385) */ if (SURFSND.why === 'ground' && puddleAt(x, z) > PUDDLE.at) { s = 'water'; SURFSND.why = 'puddle'; } SURFSND.cur = s; return s; }
// a footfall / a landing on the surface under (x, y, z): v = the old loudness (the step sets were balanced at 1); OFF = the build-114 four sets (grass / stone / wood / metal)
function sfxStep(x, y, z, v, land = false, rate = 1) { const s = stepSurf(x, y, z), V = v * SURFSND.vol; /* rate: the pitch (HEFT: a heavy hero's steps lower) */
  if (s === 'water' && SURFSND.why === 'puddle') try { const n = land ? 9 : 4; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = rand(.8, 2.2) * (land ? 1.4 : 1); puff(new THREE.Vector3(x, y + .03, z), new THREE.Vector3(Math.cos(a) * r, rand(1.6, 3.2), Math.sin(a) * r), rand(.25, .4), .05, .02, 0xcfe6ff, 0x8fb0d8, false, .55, 1, -9); } } catch (e) {} /* a little splash of droplets */
  if (!SURFSND.on) { const o = s === 'metal' ? 'metal' : s === 'wood' ? 'wood' : s === 'grass' || s === 'dirt' ? 'grass' : 'stone'; if (!land) sfxSet('step_' + o, V, .92 * rate, 1.08 * rate); return s; }
  if (land) { sfxSet('ld_' + s, V * SURFSND.land, .94 * rate, 1.06 * rate); return s; }
  sfxSet(SURFSND.set[s], V * SURFSND.gain[s], .92 * rate, 1.08 * rate); return s; }
// (build 812, his "Let's do it!") ENEMIES USE SURFACES: enemyStep(x, y, z, size) = a surface-aware footstep for a walker (the same surfAt + puddles as hers),
// HEAVIER + LOWER by body size (rate ~1.05 - .18 x size; a sub thump under the big ones), quieter with distance (squared, silent past ESTEP.far), and CAPPED:
// at most ESTEP.cap enemy steps sounding at once + one per ESTEP.gap s overall, so a crowd never floods the mix. Golems / mechs / spiders have no foot contact:
// enemyStride steps them by the DISTANCE they cover (one plant per stride length of their kind); the giant ROBOT steps on its real stomps (04).
// ESTEP.on = AUDIO > ENEMY STEPS (santa.estep), ESTEP.vol = its slider (santa.estepvol).
const ESTEP = { on: (() => { try { return localStorage.getItem('santa.estep') !== '0'; } catch (e) { return true; } })(),
  vol: (() => { try { const v = parseFloat(localStorage.getItem('santa.estepvol')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(), far: 30, cap: 4, gap: .045, live: [], t: -9,
  kind: { golem: { stride: 1.0, size: 1.0 }, mech: { stride: 1.15, size: 1.35 }, spider: { stride: .55, size: .6 }, robot: { size: 2.6 } } };
const _esAt = new THREE.Vector3();
function enemyStep(x, y, z, size = 1) { if (typeof AC === 'undefined' || !AC || !ESTEP.on) return false; const P = player, d = Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z);
  if (!(d < ESTEP.far)) return false; const now = AC.currentTime; if (now - ESTEP.t < ESTEP.gap) return false; for (let i = ESTEP.live.length - 1; i >= 0; i--) if (ESTEP.live[i] < now) ESTEP.live.splice(i, 1);
  if (ESTEP.live.length >= ESTEP.cap) return false; let k = 1 - d / ESTEP.far; k *= k;
  const why = SURFSND.why; let s = surfAt(x, y, z); if (SURFSND.why === 'ground' && puddleAt(x, z) > PUDDLE.at) s = 'water'; SURFSND.why = why;   /* (her readout untouched) */
  const r = clamp(1.05 - .18 * size, .55, 1.05), v = ESTEP.vol * k * (.3 + .28 * size) * (SURFSND.on ? SURFSND.gain[s] : 1), set = SURFSND.on ? SURFSND.set[s] : 'step_' + (s === 'metal' || s === 'wood' || s === 'grass' ? s : 'stone');
  const W = SFXW.fall, at = W ? _esAt.set(x, y, z) : null, kk = W ? 1 / Math.max(k, 1e-3) : 1;   /* (2032) SFX FALLOFF: local hearing (06 sfxFall) instead of the step's own 35 m fade */
  sfxSet(set, v * kk, r * .95, r * 1.05, at); if (size >= 1.3) sfxSet('land', Math.min(.5, .1 * size) * k * kk * ESTEP.vol, .55 / Math.sqrt(size), .65 / Math.sqrt(size), at); /* the weight under a big one */
  ESTEP.t = now; ESTEP.live.push(now + .3 + .1 * size); return true; }
function enemyStride(G, kind) { const K = ESTEP.kind[kind]; if (!K || !G.pos) return; const p = G.pos, o = G._sp || (G._sp = { x: p.x, z: p.z }), d = Math.hypot(p.x - o.x, p.z - o.z); o.x = p.x; o.z = p.z;
  if (d > 2 || (kind !== 'spider' && G.grounded === false)) return; G._sd = (G._sd || 0) + d; if (G._sd >= K.stride) { G._sd -= K.stride; enemyStep(p.x, p.y, p.z, K.size); } }
function updateSteps(dt) {
  const P = player, rec = RECS[charId]; if (!rec || !model || selecting) return;
  if (!rec.toes) { rec.toes = []; rec.scene.traverse(o => { if (o.isBone && /(Left|Right)ToeBase$/.test(o.name)) rec.toes.push(o); }); if (rec.toes.length < 2) { rec.toes = []; rec.scene.traverse(o => { if (o.isBone && /(Left|Right)Foot$/.test(o.name)) rec.toes.push(o); }); } }
  const sp = Math.hypot(P.vel.x, P.vel.z), on = P.grounded && !P.kd && !P.mel && P.slideT <= 0 && P.rollT <= 0 && sp > .6 && !P.sk;   /* (2116, Colin: a sound rapid-firing a second into a city boost) NO FOOTSTEPS ON SKATES: the skate stride's toes crossed the step line every few frames at boost speed (stride x1.9) -- step_stone / st_asphalt machine-gunned over the skates' own rolling voice */
  rec.toes.forEach((b, i) => { STEPS.t[i] += dt; const y = b.getWorldPosition(_t).y - P.pos.y;
    if (y > STEPS.up) STEPS.st[i] = 1;
    else if (y < STEPS.down && STEPS.st[i] && on && STEPS.t[i] > STEPS.gap) { STEPS.st[i] = 0; STEPS.t[i] = 0; STEPS.n = (STEPS.n || 0) + 1;
      const h = heftK(), sv = STEPS.vol * clamp(.35 + sp / RUN * .8, .35, 1.1); sfxStep(_t.x, P.pos.y, _t.z, sv, false, 1 - HEFT.step.pitch * h);
      if (typeof FSPR !== 'undefined' && FSPR.feel.DUST && fsprK() > .5) for (let q = 0; q < 4; q++) { const bx = -Math.sin(P.yaw), bz = -Math.cos(P.yaw); puff(new THREE.Vector3(_t.x, P.pos.y + .05, _t.z), new THREE.Vector3(bx * rand(.8, 2) + rand(-.5, .5), rand(.2, .6), bz * rand(.8, 2) + rand(-.5, .5)), rand(.3, .45), .07, .22, 0xcfc4b0, 0x8a8174, false, .4, 3); }   /* (07b SPRINT DUST) a kick back off each footfall */
      if (h) { HEFT.n++; sfxSet('land', sv * HEFT.step.thud * h, .6, .7); /* (HEFT) the low thud under a heavy step */
        for (let q = 0; q < HEFT.step.dust; q++) { const a = Math.random() * 6.283, r = rand(.4, 1.1) * (.6 + h); puff(new THREE.Vector3(_t.x, P.pos.y + .05, _t.z), new THREE.Vector3(Math.cos(a) * r, rand(.15, .45), Math.sin(a) * r), rand(.35, .55), .08, .3 + .2 * h, 0xcfc4b0, 0x8a8174, false, .4, 3); }
        if (HEFT.cam && sp > RUN * .5) shk('land', HEFT.step.shake * h); } }
    else if (y < STEPS.down) STEPS.st[i] = 0; });
}
function updateThrow(dt) {
  const P = player;
  const before = P.throwT; P.throwT += dt;
  const hb = handBone();
  const show = ((weapon() === 'grenade' || nadeQuick()) && !!hb && (nadeShown || QN.held || (P.throwT < THROW.relT))) || (!!hb && AD.on && AD.k > .3 && (AIRNADE.on || !!AD.pend)); /* (09c) the AIR DROP pose holds a grenade */
  handNade.visible = show && !selecting && !(typeof SLSHOT !== 'undefined' && (SLSHOT.live || SLSHOT.whip) && !(typeof THS !== 'undefined' && THS.on)); /* (QB wind-up) the FOOTBALL throw holds the ball in her hand (only the old sling prop hides it in the pouch) */ /* (12d) a sling pull: the grenade sits in the pouch instead */
  if (hb) { hb.getWorldPosition(_hand); handNade.position.copy(_hand); }
  if (P.nadePend && before < THROW.relT && P.throwT >= THROW.relT) {
    if (GF.kind === 'flat' && typeof thrCubeRelease === 'function' && typeof THR !== 'undefined' && THR.cur !== 'nade') { if (TH2.on && hb) hb.getWorldPosition(_hand); else handPos(_hand); if (thrCubeRelease(_hand.clone(), P.nadePend)) { P.nadePend = null; nadeHud(); } } /* (05s) a loaded CUBE leaves her hand instead of a grenade */
  }
  if (P.nadePend && before < THROW.relT && P.throwT >= THROW.relT) {
    if (GF.kind !== 'flat') { gravLocalDo(() => handPos(_hand)); const v = throwVel(_hand, P.nadePend, new THREE.Vector3()); // (build 238) off the flat world: the lob in her frame
      throwGrenade(gfW(_hand, new THREE.Vector3()), v, CHARGES.shift() || null, GF.Qd.clone()); cookApply(grenades.at(-1), true); P.nadePend = null; nadeHud(); }
    else { if (TH2.on && hb) hb.getWorldPosition(_hand); else handPos(_hand); nadeRelNote(_hand, P.nadePend); /* (NADE EXACT) where the hand really lets go, for the next ring */ /* (09c NEW) from the ACTUAL hand at the release frame -- the aimed velocity is solved from there */ // from the guide's own start point, so it flies the arc that was shown
    throwGrenade(_hand.clone(), throwVel(_hand, P.nadePend, new THREE.Vector3()), CHARGES.shift() || null); cookApply(grenades.at(-1), true); /* (09c) the COOKED fuse */ P.nadePend = null; nadeHud(); }
  }
}
// PLASMA STICKY GRENADES (build 568, his: "make our grenades sticky, and have them flash before they're about to explode -- plasma sticky grenades. You throw them,
// they pulse, then pulse, then pulse a little faster -- maybe three pulses, each a different colour, the last one RED before it explodes. They have little rings
// slightly orbiting them, very small, just to give them some intrigue. They need to be sticky because I tried to blow up the generator core and the grenade just
// bounced off, because it's a ball"). STICK.mode STICKY (perf panel GRENADE, remembered) / BOUNCE (the old ball). Sticky: the flight is swept in short steps;
// the first contact -- ground, block, wall, prop, the hive's hubs / core / generators, a sky pad, an enemy, a bot -- it sits FLUSH there (backed out along the
// measured surface normal), riding an enemy / bot that carries it. Then STICK.fuse s: three pulses at STICK.at, cyan -> magenta -> RED, each a flash of the core
// + a rising tick, then the blast (the shared explode: everything in reach, the hive core included). Orbs stick too (their own fuse); cluster bomblets still bounce.
const STICK = { mode: 'BOUNCE', /* (hive worker, his: 'the standard grenade should be a regular grenade (bounces, rolls, fuse)'): the default; STICKY stays on the perf panel */ fuse: 1.6, at: [0, .7, 1.2], cols: [0x3affe8, 0xff3ad2, 0xff2a20], beep: [1.3, 1.6, 2.05], flash: .16, step: .12, nudge: .05, maxFlight: 4 };
try { const m = localStorage.getItem('santa.nadeMode2'); if (m === 'STICKY' || m === 'BOUNCE' || m === 'IMPACT') STICK.mode = m; } catch (e) {} /* (1111) + IMPACT: goes off at the first contact (the sticky's swept flight, no stick) */ /* (a new key: an old saved STICKY no longer overrides the regular default) */
const stickCoreGeo = new THREE.SphereGeometry(.075, 14, 10), stickRingGeo = new THREE.TorusGeometry(.14, .0055, 5, 40), stickShellGeo = new THREE.SphereGeometry(.1, 14, 10);
function makeSticky() { const m = new THREE.Group();
  const shell = new THREE.Mesh(stickShellGeo, new THREE.MeshStandardMaterial({ color: 0x1c1830, roughness: .35, metalness: .7, transparent: true, opacity: .55 })); shell.castShadow = true;
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(STICK.cols[0]).multiplyScalar(1.6), toneMapped: false }), core = new THREE.Mesh(stickCoreGeo, coreM);
  const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(stickRingGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(i === 1 ? 0xff5ad8 : 0x5affe8).multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: .85 }));
    r.rotation.set(rand(0, 3.14), rand(0, 3.14), 0); r.userData.w = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(2.5, 4.5)); r.scale.setScalar(1 + i * .12); rings.push(r); m.add(r); }
  m.add(shell, core); m.userData = { sticky: true, core, coreM, rings }; return m; } /* (605) sticky: the flag -- a power orb (fx_orbs makeOrb) has a userData.core too, and no rings: that froze the world on 600 */
// the first thing a sticky grenade meets (world point): null, true (static), or the carrier { pos } it rides
function stickHit(p) { if (solidAt(p)) { for (const G of golems) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .55) + .05 && p.y > G.pos.y && p.y < G.pos.y + (G.h || 1.4)) return { G }; return true; }
  if (GF.local) return false; if (hiveAt(p, .05) || propAt(p, .03) || padAt(p, .02)) return true;
  if (typeof botAt === 'function' && BOT.list.length) { const B = botAt(p, .05); if (B) return { B }; }
  return false; }
const _stN = new THREE.Vector3(), _stP = new THREE.Vector3(), _stD = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function stickTo(G, p, v, hit) { // p: the last free point. The normal = away from whichever probes around it are solid
  _stN.set(0, 0, 0); for (const [x, y, z] of _stD) if (stickHit(_stP.set(p.x + x * .16, p.y + y * .16, p.z + z * .16))) _stN.add(_stP.set(-x, -y, -z));
  if (_stN.lengthSq() < .01) _stN.copy(v).normalize().negate(); _stN.normalize();
  G.stuck = { n: _stN.clone(), t: 0, k: -1 }; G.v.set(0, 0, 0); G.spin.set(0, 0, 0);
  if (hit && hit.G) G.stuck.G = hit.G, G.stuck.off = p.clone().sub(hit.G.pos); else if (hit && hit.B) G.stuck.B = hit.B, G.stuck.off = p.clone().sub(hit.B.root.position);
  if (G.m.userData.sticky) G.m.quaternion.setFromUnitVectors(_stP.set(0, 1, 0), G.stuck.n); /* sat flush: its up out of the surface */
  if (!G.drop && !G.kind) G.fuse = STICK.fuse; else if (G.kind && G.kind !== 'bomblet') G.fuse = Math.max(G.fuse, .5);
  sfxClink(); if (hit && hit.G && hit.G.vel) hit.G.vel.addScaledVector(v, .05); /* a jolt as it lands on one */ }
function stickTick(G, dt) { const U = G.m.userData, S = G.stuck; if (!U.sticky) return; /* (his 600 frame error: 'r of U.rings' undefined froze the world -- a core without rings) */
  for (const r of (U.rings || [])) { r.rotation.x += r.userData.w.x * dt; r.rotation.y += r.userData.w.y * dt; r.rotation.z += r.userData.w.z * dt; }
  if (!S) { U.coreM.color.setHex(STICK.cols[0]).multiplyScalar(1.2 + .3 * Math.sin(clock * 20)); return; }
  S.t += dt; let k = -1; for (let i = 0; i < 3; i++) if (S.t >= STICK.at[i]) k = i;
  if (k !== S.k && k >= 0) { S.k = k; S.fl = STICK.flash; sfxSet('ui', .5 + k * .12, STICK.beep[k], STICK.beep[k] * 1.03); for (let q = 0; q < 6; q++) puff(G.m.position.clone(), new THREE.Vector3(rand(-1.5, 1.5), rand(-1.5, 1.5), rand(-1.5, 1.5)).addScaledVector(S.n, 1.6), .28, .05, .01, facH(0xffffff), STICK.cols[k], true, 1, 3); }
  S.fl = Math.max(0, (S.fl || 0) - dt); const f = S.fl / STICK.flash, c = STICK.cols[Math.max(0, S.k)];
  U.coreM.color.setHex(c).multiplyScalar(1 + 5 * f * f); U.core.scale.setScalar(1 + .9 * f); for (const r of (U.rings || [])) { r.material.color.setHex(c).multiplyScalar(1.2 + 2 * f); r.scale.setScalar(r.scale.x); } }
/* (his, the CUBE ZONE: "she does the pose and throw but the grenade just disappears the minute you let go" -- not reproducible headless on any route / mode / frame
   rate) GRENADE LIFE NOTE: each grenade's end -- its age, how (fuse / swallowed by a hive nest or port / an ERROR in its step, with the message) and where (world + her
   frame) -- is kept in NADEDBG and shown on the debug chip for 15 s after a throw, so a phone screenshot names the cause. Debug: JAX.NADEDBG. */
var NADEDBG = { last: '', t: -99, n: 0 };
function nadeGone(G, why) { try { const age = G.t0 != null ? clock - G.t0 : -1, p = G.m.position, l = typeof GF !== 'undefined' && GF.kind !== 'flat' && typeof gfL === 'function' ? gfL(p, new THREE.Vector3()) : null;
  NADEDBG.last = 'NADE ' + why + ' @' + age.toFixed(2) + 's [' + p.toArray().map(v => v.toFixed(0)).join(',') + ']' + (l ? ' local [' + l.toArray().map(v => v.toFixed(1)).join(',') + ']' : ''); NADEDBG.t = performance.now(); NADEDBG.n++; } catch (e) {} }
setTimeout(() => { if (window.JAX) window.JAX.NADEDBG = NADEDBG; if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { const n = performance.now() - NADEDBG.t < 15000 ? NADEDBG.last : ''; return fc.call(this, fps, worst, n ? (more ? more + ' · ' + n : n) : more); })(fpsChip); }, 0);
function throwGrenade(p, v, kind = null, Q = null) { // (build 238) Q: thrown in a gravity frame -- p is world, v in that frame; it flies + bounces there
  let m, led = null;
  if (kind && kind !== 'bomblet') { m = makeOrb(kind); m.scale.setScalar(.55); } // a POWER ORB flies as itself
  else if (!kind && STICK.mode === 'STICKY') m = makeSticky(); /* (build 568) the plasma sticky */
  else { m = new THREE.Group(); const b = new THREE.Mesh(nadeGeo, nadeMat); b.castShadow = true; led = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), nadeLed); led.position.y = .16; m.add(b, led);
    if (kind === 'bomblet') m.scale.setScalar(.6); }
  m.position.copy(p); scene.add(m);
  grenades.push({ m, led, v, kind, Q, t0: clock, sticky: (STICK.mode === 'STICKY' || (STICK.mode === 'IMPACT' && !kind)) && kind !== 'bomblet', impact: STICK.mode === 'IMPACT' && !kind, fuse: kind === 'bomblet' ? rand(.55, 1.0) : (STICK.mode === 'STICKY' || STICK.mode === 'IMPACT') && !kind ? STICK.maxFlight : 1.7, spin: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)) });
  if (kind !== 'bomblet') sfxThrow();
}
// ---------------------------------------------------------------- POWER ORBS (his, build 64: "little power-up balls... single, double, triple...
// designing the visual around what they do when they explode"): pick one up = your grenade slot holds that many charges of it (CHARGES);
// a throw uses the next charge. fx_orbs.js draws them all as shader NOISE BALLS.
const CHARGES = [];
const STARCOLS = [[0xffc23a, 0xff3a7a, 0xffffff], [0x3affd0, 0x3a8aff, 0xffffff], [0xff5a2a, 0xffe03a], [0xc23aff, 0xff3ad2, 0xffffff], [0x7dff3a, 0x3affd0]];
// [kind, x, z, floor y] -- the floor given where it is breakable cells (groundUnder sees only solid boxes): the tier top 2 m, the lookout 8 m
const ORB_HOME = [['plasma', -4, -32 + SLICE.dz], ['cluster', 5.5, -25.2 + SLICE.dz, 2], ['vortex', 0, -22.5 + SLICE.dz, 8], ['plasma', 8, -6], ['cluster', -10, 2]];
const ORBS = ORB_HOME.map(([kind, x, z, fy]) => { const g = makeOrb(kind); const y = (fy ?? groundUnder(x, z, 40)) + .9; g.position.set(x, y, z); scene.add(g); return { g, kind, t: -1 }; });
const PULLS = [];
function setCharges(kind) { const q = document.getElementById('nadeq'), was = q ? [q.textContent, q.style.background] : null; CHARGES.length = 0; for (let i = 0; i < ORB_KINDS[kind].charges; i++) CHARGES.push(kind); nadeHud(); if (typeof chargeFly === 'function') try { chargeFly(kind, was); } catch (e) { console.warn('chargeFly', e); nadeHud(); } }
function nadeHud() {
  const el = document.getElementById('nadeq'); if (!el) return;
  const k = CHARGES[0]; el.textContent = k ? CHARGES.length : ''; el.style.background = k ? '#' + new THREE.Color(ORB_KINDS[k].a).getHexString() : 'transparent';
  NG.col.set(k ? ORB_KINDS[k].a : 0x7dffd8); reticle.scale.setScalar(k ? ORB_KINDS[k].R / NG.blast : 1);
}
function updateOrbs(dt) {
  const P = player;
  for (const O of ORBS) {
    if (O.t > 0) { O.t -= dt; if (O.t <= 0) O.g.visible = true; }
    if (O.g.visible) { if (O.fy == null) O.fy = O.g.position.y - .9; pseatTick(O, 'fy', O.g, 1, dt); O.g.position.y = O.fy + .9; } /* (03 PICKUP SEAT) */
    tickOrb(O.g, clock + O.g.position.x);
    if (O.g.visible && P.pos.distanceTo(_v.copy(O.g.position).setY(O.g.position.y - .9)) < 1.2) {
      O.g.visible = false; O.t = O.drop ? 1e9 : 25; if (O.drop) scene.remove(O.g); setCharges(O.kind); if (!sfxSet('powerup', .6)) sfxPickup();
      for (let q = 0; q < 14; q++) puff(O.g.position.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 5), rand(-3, 3)), rand(.3, .6), .1, .02, ORB_KINDS[O.kind].a, ORB_KINDS[O.kind].b, true, 1, 2);
    }
  }
  // VORTEX pulls: golems, barrels and (gently) her drawn to the centre for the beat before it blows
  for (let i = PULLS.length - 1; i >= 0; i--) { const V = PULLS[i]; V.t -= dt;
    for (const G of golems) if (G.alive) { _a.subVectors(V.p, G.pos).setY(0); const d = _a.length(); if (d < 7 && d > .3) G.vel.addScaledVector(_a.normalize(), 22 * dt * (1 - d / 7)); }
    _a.subVectors(V.p, P.pos).setY(0); { const d = _a.length(); if (d < 6 && d > .5 && !P.kd) P.vel.addScaledVector(_a.normalize(), 9 * dt * (1 - d / 6)); }
    if (V.t <= 0) { explode(V.p.clone(), ORB_KINDS.vortex.R, 1.6, 1.8, false, 'boom', 'vortex'); sfxSet('boom', .7, .7, .8); vortexBlast(scene, V.p); PULLS.splice(i, 1); }
  }
  updateFX(dt);
}
function updateGrenades(dt) { // (build 605) each grenade on its own: one bad one is dropped, never the rest of the frame (his 600 freeze: the world stopped, she still ran)
  for (let i = grenades.length - 1; i >= 0; i--) { const G = grenades[i]; try { nadeStep(G, i, dt); } catch (e) { console.warn('grenade', e); nadeGone(G, 'ERROR ' + (e && e.message || e)); const j = grenades.indexOf(G); if (j >= 0) { scene.remove(G.m); grenades.splice(j, 1); } } }
}
// NADE EXACT (his, Dec 12: the landing ring and the real landing 0.7 m apart on full throws): the flight was semi-implicit Euler (gravity into v, then
// p += v dt), which sinks 0.5 g dt T below the true parabola -- ~0.4 m at 60 fps, ~0.6 m at 30, 1.25 m headless -- so a full throw came down short of the ring
// (the throw's velocity is solved for the exact parabola: throwVel). Now the step moves by the AVERAGE vertical speed: exact for constant gravity, at any frame rate.
// The ring's own stepping (05s thgDraw) evaluates the exact path too. Perf: NADE FLIGHT EXACT ON / OFF (old Euler). Debug: JAX.bbx.NADE_EXACT.
const NADE_EXACT = { on: (() => { try { return localStorage.getItem('santa.nadeexact') !== '0'; } catch (e) { return true; } })() };
// RING FROM RELEASE: the ring was solved from her hand DURING the hold, the grenade leaves the hand at the clip's release frame (~0.5 m away) -- two parabolas
// to the same target that clip a block edge / a wall differently. Each real release notes where the hand let go in her throw frame (forward / right / up off
// her feet, facing the target); the ring (05s thsDraw) is then solved from that point turned to the current target. Seeded from a measured release.
const NREL = { f: .1, r: -.15, y: 1.72, ok: true, n: 0 }; /* the seed: a measured RB charge release (headless, Dec 12) */
function nadeRelNote(h, t) { if (!t) return; const P = player, y = Math.atan2(t.x - P.pos.x, t.z - P.pos.z), s = Math.sin(y), c = Math.cos(y), dx = h.x - P.pos.x, dz = h.z - P.pos.z;
  NREL.f = dx * s + dz * c; NREL.r = dx * c - dz * s; NREL.y = h.y - P.pos.y; NREL.ok = true; NREL.n++; }
function nadeRelAt(t, out) { if (!NADE_EXACT.on || !NREL.ok || !t) return null; const P = player, y = Math.atan2(t.x - P.pos.x, t.z - P.pos.z), s = Math.sin(y), c = Math.cos(y);
  return out.set(P.pos.x + NREL.f * s + NREL.r * c, P.pos.y + NREL.y, P.pos.z + NREL.f * c - NREL.r * s); }
function nadeStep(G, i, dt) {
  { const p = G.m.position;
    G.fuse -= dt;
    if (G.led && !(G.cookF && COOK.after)) G.led.visible = Math.sin(G.fuse * (G.fuse < .6 ? 60 : 22)) > 0; /* (09c) a cooked one blinks on the cook's curve */
    if (G.sticky) { stickTick(G, dt); // (build 568) STICKY: ride the carrier, or fly swept until the first contact
      const S = G.stuck;
      if (S) { if (S.G) { if (!S.G.alive) S.G = null; else p.copy(S.G.pos).add(S.off); } else if (S.B) p.copy(S.B.root.position).add(S.off); }
      else { if (G.Q && cubeGLive()) nadeReframe(G, p); if (G.Q && GF.kind !== 'flat') flyIn(G.Q, p); G.v.y -= NADE_G * dt;
        const n = Math.max(1, Math.ceil(G.v.length() * dt / STICK.step)); let hit = false;
        for (let k = 0; k < n && !hit; k++) { _stP.copy(p); p.addScaledVector(G.v, dt / n); if (NADE_EXACT.on) p.y += .5 * NADE_G * dt * dt / n * (2 * (n - k) - 1) / n; /* NADE_EXACT: substep k of the exact drop */ hit = stickHit(p); if (hit) { /* the contact, to ~2 mm: bisect free (_stP) .. in (p) */ const a = _stP.clone(), b = p.clone();
          for (let j = 0; j < 6; j++) { const m = a.clone().lerp(b, .5); if (stickHit(m)) b.copy(m); else a.copy(m); } p.copy(a); } }
        if (hit && G.impact) { G.fuse = 0; G.v.set(0, 0, 0); } /* (1111) IMPACT: it goes off right there */
        else if (hit) { const v0 = G.v.clone(); stickTo(G, p, v0, hit); p.addScaledVector(G.stuck.n, STICK.nudge); if (G.stuck.off) G.stuck.off.addScaledVector(G.stuck.n, STICK.nudge); }
        if (G.Q && GF.kind !== 'flat') flyOut(p);
        if (!G.stuck) { G.m.rotation.x += G.spin.x * dt; G.m.rotation.z += G.spin.z * dt; if (Math.random() < .5) puff(p.clone(), new THREE.Vector3(0, 0, 0), .28, .05, .008, facH(0xffffff), G.kind ? facH(0xffd04a) : STICK.cols[0], true, .45, 3); } /* the faint trail */ }
    } else {
    if (G.Q && cubeGLive()) nadeReframe(G, p); /* (12i) TRUE cube gravity: its frame turned to the field where it is */ if (G.Q && GF.kind !== 'flat') flyIn(G.Q, p); // (build 238) in its throw's frame: falls toward that face
    const vy0 = G.v.y; G.v.y -= NADE_G * dt;
    // move each axis on its own so a wall bounces the right component
    for (const ax of ['x', 'y', 'z']) {
      const d = (ax === 'y' && NADE_EXACT.on ? (vy0 + G.v.y) * .5 : G.v[ax]) * dt; p[ax] += d; /* NADE_EXACT: the average vertical speed over the step = the exact parabola */
      if (solidAt(p)) { p[ax] -= d; G.v[ax] *= -.38; if (ax === 'y') { G.v.x *= .7; G.v.z *= .7; G.spin.multiplyScalar(.7); if (Math.abs(G.v.y) > 2) sfxClink(); } }
    }
    if (G.Q && GF.kind !== 'flat') flyOut(p);
    G.m.rotation.x += G.spin.x * dt; G.m.rotation.z += G.spin.z * dt; }
    if (G.kind && G.kind !== 'bomblet') tickOrb(G.m, clock * 2);
    if (G.fuse <= 0) {
      const q = G.stuck ? p.clone().addScaledVector(G.stuck.n, .15) /* off the surface it sat on */ : G.Q && GF.kind !== 'flat' ? p.clone().add(_gw.set(0, .2, 0).applyQuaternion(G.Q)) : p.clone().setY(p.y + .2);
      if (typeof paintBlast === 'function' && G.kind !== 'vortex') paintBlast(q, G.kind === 'bomblet' ? 1 : 3); /* (12j) PAINT BOMBS */
      if (G.kind !== 'vortex') netBoom(q, G.kind === 'plasma' ? ORB_KINDS.plasma.R : G.kind === 'cluster' ? ORB_KINDS.cluster.R : G.kind === 'bomblet' ? 1.9 : 3, G.kind === 'bomblet' ? .8 : 1.2, G.kind === 'plasma' ? 'plasma' : G.kind === 'bomblet' ? 'pop' : 'boom'); /* ONLINE (11_net) */
      if (G.kind === 'plasma') { explode(q, ORB_KINDS.plasma.R, 1.3, 1.7, false, 'plasma'); sfxSet('plasmaHit', .7, .8, .9); plasmaBlast(scene, q); }
      else if (G.kind === 'cluster') { explode(q, ORB_KINDS.cluster.R, .7, 1); clusterPop(scene, q);
        for (let b = 0; b < 5; b++) { const a = b / 5 * 6.283 + rand(-.3, .3), sp = rand(4.5, 7.5); throwGrenade(G.Q ? q.clone().add(_gw.set(0, .3, 0).applyQuaternion(G.Q)) : q.clone().setY(q.y + .3), new THREE.Vector3(Math.sin(a) * sp, rand(6, 9), Math.cos(a) * sp), 'bomblet', G.Q); } }
      else if (G.kind === 'bomblet') { explode(q, 1.9, .8, 1, false, 'pop'); fireworkStar(scene, q, pickOf(Math.random, STARCOLS)); }
      else if (G.kind === 'vortex') { vortexPull(scene, q, .75); PULLS.push({ p: q, t: .75 }); }
      else { const sty = STY.on; STY.quiet = sty; try { explode(q, 3.0, 1.2, 1.7); } finally { STY.quiet = false; } if (sty) styNade(q, G.stuck ? G.stuck.n : (G.Q && GF.kind !== 'flat' ? _gw.set(0, 1, 0).applyQuaternion(G.Q) : null), 3.0); /* (1571) GRENADE FX: STYLIZED (03g): the old puffs / shock ring / ground fx skip */ if (G.m.userData.sticky) { for (let d = 0; d < 10; d++) spawnDebris(q.x, q.y, q.z, rand(-6, 6), rand(3, 8), rand(-6, 6), d & 1 ? 0x3affe8 : 0xff3ad2, rand(.05, .11), rand(.8, 1.4), 10); ringFx(q.clone(), { kind: 'shock', r: 2.2, T: .3, normal: G.stuck ? G.stuck.n.clone() : gravDir(new THREE.Vector3(0, 1, 0)), tint: facH([2.2, .5, .4]), sparks: 10 }); } } /* (568) the sticky: + plasma chips + a red ring off its surface */
      nadeGone(G, 'fuse'); scene.remove(G.m); grenades.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------- THE START PORTAL (build 206)
// (his, Dec 1: "I added a portal model... for now maybe you just come out of the portal, put a fun light effect when you go through it";
// later a central hub of portals to the zones). models/environment/portal.glb (Tripo neon ring gate, 1 m wide in the file) stands at her
// spawn, facing the way she runs. Its opening holds a live VORTEX (a spiral shader on a disc: two arms turning, cyan into magenta, a dark
// eye -- shaped, moving light, no glow ball). When START is pressed she steps OUT of it: the vortex flares, a ring of light shoots outward
// along the gate's axis, sparks spray forward, a whoosh. The two side posts collide; the opening does not.
const PORTAL = { on: false /* (his, Dec 1: "get it out of there" -- removed from the start until the HQ portal hub; the model + vortex stay for later) */, file: './models/environment/portal.glb', S: 6, at: [0, -.3, -43.2 + SLICE.dz], yaw: 0, /* (build 610) the Gate moved: she still arrives on its entry plaza */ eye: [0, .335, 0], r: .205, flare: 0, g: null, disc: null, ring: null };
{ const U = { uT: { value: 0 }, uF: { value: 0 } };
  const discMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uF; varying vec2 vU;
      void main() { float r = length(vU), a = atan(vU.y, vU.x);
        float sp = sin(a * 2. + r * 9. - uT * 3.2) * .5 + .5, sp2 = sin(a * 3. - r * 6. + uT * 2.1) * .5 + .5;
        float arms = pow(sp, 3.) * .8 + pow(sp2, 4.) * .45, edge = smoothstep(1., .82, r), eye = smoothstep(.08, .45, r);
        vec3 c = mix(vec3(.2, 2.2, 2.6), vec3(2.4, .35, 1.9), smoothstep(.2, .95, r + .15 * sin(a * 2. - uT)));
        float k = arms * edge * eye * (.55 + 1.6 * uF) + smoothstep(.95, .7, r) * smoothstep(.55, .95, r) * .25;
        gl_FragColor = vec4(c * k, 1.); }` });
  PORTAL.U = U; PORTAL.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), discMat);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.6, 3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  PORTAL.ring = RFX.single('shock', { tint: [.9, 1.3, 1.5] }); PORTAL.ring.visible = false; } /* (build 449) the shared ring (03c) */
if (PORTAL.on) setTimeout(() => gltfLoader.load(PORTAL.file + '?v=' + BUILD, g => { /* (deferred: gltfLoader is declared in a later part) */ const P = PORTAL, s = g.scene; s.scale.setScalar(P.S); s.position.set(...P.at); s.rotation.y = P.yaw;
  s.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); scene.add(s); P.g = s;
  P.disc.scale.setScalar(P.r * P.S); P.disc.position.set(P.at[0], P.at[1] + P.eye[1] * P.S, P.at[2]); P.disc.rotation.y = P.yaw; scene.add(P.disc, P.ring);
  // the side posts collide (the opening is clear): measured off the file's 1 m width, the ring's inner edge ~.21, its outer ~.42
  for (const sx of [-1, 1]) { const a = sx * .27 * P.S, b = sx * .5 * P.S; STATIC.push({ min: new THREE.Vector3(P.at[0] + Math.min(a, b), 0, P.at[2] - .5), max: new THREE.Vector3(P.at[0] + Math.max(a, b), P.at[1] + .62 * P.S, P.at[2] + .5), m: null }); }
  giSweep(s); kSweep(s); renderer.compile(s, camera, scene); }, undefined, e => console.warn('portal', e)), 0);
// she steps out: called when START is pressed
function portalArrive() { const P = PORTAL, pl = player;
  pl.pos.set(P.at[0], 0, P.at[2] + 1.8); pl.vel.set(0, 0, 0); pl.yaw = P.yaw; if (!P.on) return; P.flare = 1;
  P.ring.visible = true; P.ring.position.copy(P.disc.position); P.ring.rotation.y = P.yaw; P.ring.scale.setScalar(P.r * P.S);
  const c = P.disc.position, fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  for (let q = 0; q < 26; q++) { const a = rand(0, 6.283), rr = P.r * P.S * rand(.3, 1);
    puff(new THREE.Vector3(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr, c.z), fw.clone().multiplyScalar(rand(4, 10)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-1, 2), rand(-1.5, 1.5))),
      rand(.35, .7), .09, .02, q % 2 ? facH(0x9ff8ff) : facH(0xff8ae8), q % 2 ? facH(0x30c0ff) : facH(0xc020a0), true, 1, 2.5); }
  shk('misc', .12); sfxSet('powerup', .8, .7, .8) || sfxSet('boom', .4, 1.4, 1.6); }
function portalTick(dt) { const P = PORTAL; if (!P.g) return; P.U.uT.value += dt; P.flare = Math.max(0, P.flare - dt * .9); P.U.uF.value = P.flare * P.flare;
  if (P.ring.visible) { const k = 1 - P.flare; P.ring.scale.setScalar(P.r * P.S * (1 + k * 2.6)); P.ring.position.z = P.disc.position.z + Math.cos(P.yaw) * k * 6;
    P.ring.u = .2 + .75 * (1 - P.flare); P.ring.a = Math.min(1, P.flare * 1.5); if (P.flare <= 0) P.ring.visible = false; } }

setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'GOLEM SLEEP: ' + (GSL.on ? 'ON (> ' + GSL.far + ' m: 1/' + GSL.every + ' frames)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GSL.on = !GSL.on; lb(); try { localStorage.setItem('santa.gsleep', GSL.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); if (window.JAX) window.JAX.GSL = GSL; }, 0);
