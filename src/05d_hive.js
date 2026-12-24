// ---------------------------------------------------------------- THE HIVE SECTOR (build 216+, a new game loop, sandbox first: ?sb=hive)
// (his: "I loved the little new bomb guys... I'll make more in the same vein -- flyers and ground ones -- and HIVES for them: an electronic
// robotic hive they spawn from. An area is powered by these hubs. They keep regenerating guys until you kill the hub, then they stop. Picture
// four hubs, each at the centre point of a side of a square, with a grid of lines connecting them, and at the centre a big CENTRAL BEACON --
// a big mechanical thing, big wires. Kill all four power hubs (which are also shooting out these enemies) and the main thing bursts open and
// you can get the POWER CRYSTAL inside... The grid doesn't have to be on the ground or a square: one hub could be up on a building...")
// THE SYSTEM (his models drop in later -- everything visual below is a STAND-IN made of shared-material primitives):
//  * A SECTOR is data (HIVE.sectors): an id, the beacon position, and a table of HUBS -- each {p: [x, y, z] (its foot, any height: a roof,
//    the ground, a platform), kind (the enemy it spawns: a key of HIVE_KINDS -- only 'flyer' exists now), optional via: [[x, y, z]...] (the
//    conduit's route; else auto)}. The sector REMEMBERS (HIVE.mem[id]): dead hubs stay dead, an opened beacon stays open, a taken crystal is gone.
//  * HUBS: HP (HIVE.hubHp), hit sparks + metal, a SPAWN CYCLE (its iris opens with a flash, an enemy is launched out of it; at most HIVE.cap of
//    its own alive at once; it keeps refilling while it lives and she is within HIVE.wake). Death: the game's explode, debris, its parts fly off
//    (robotBits), a burst of power; the wreck (its base) stays.
//  * CONDUITS: a cable from each hub to the beacon, routed in 3D (out from the hub, down / up to the beacon's port height, in), light pulses
//    flowing to the beacon while the hub lives; a dead hub's line goes dark and spits sparks.
//  * THE BEACON: sealed while any hub lives (shots ping off), a ring of status segments (one lit per living hub). All dead = it BURSTS OPEN
//    (rumble, a growing shake, sparks out of the seams, the panels blow off as debris, light) and the POWER CRYSTAL rises out of the core;
//    she walks into it: a hold-up beat (hit-stop), a jingle, a big burst of power. The sector is CLEARED: the lines relight friendly (cyan)
//    and the pulses flow back out to the hubs.
//  * ENEMIES a hub spawns go through the game's normal kill paths (a flyer is a flyer); its home carries .hive so it never respawns on its own.
// Hooks elsewhere (one line each): bulletHit / tpsTarget / melee (09_combat), explode (03_fx), the frame (10_update), the flyer respawn (04b).
// Debug: JAX.hive = { S, info(), kill(i), hurt(i, d), tp(i | 'beacon') }.
const HIVE = { hubHp: 24, cap: 2, cd: [4.5, 7.5], first: 2.5, open: .55, wake: 42, sleep: 110, pulses: 5, pulseV: 7, portY: 2.6, beaconR: 3.2,
  power: { hub: 20, crystal: 120 }, burst: 1.8, take: 1.9,
  sectors: [{ id: 'sb', sb: 1, kind: 'flyer', beacon: [30, 0, -38], hubs: [ /* (build 571) the hubs are the base's GENERATORS (gen): they spawn nothing; the base's pipe spawns `kind` */
    { p: [18, 0, -28], gen: 1, buried: 1, turns: 2 }, // NW: BURIED under a false floor, its line routed with two turns (build 577)
    { p: [44, 7, -38], gen: 1, out: 3.8 },          // E: up on a rooftop (the sandbox tower, 7 m)
    { p: [30, 3, -52], gen: 1, out: 2.4 },          // S: on a raised platform (3 m, a step up to it)
    { p: [16, 4.5, -38], gen: 1, out: 1.8 },        // W: on a ledge on a pillar (4.5 m)
  ] }],
  mem: {}, live: [] };
// (build 575) the WALKER BASE in the sandbox: east of her start, its door facing her (west)
HIVE.sectors.push({ id: 'sbf', sb: 3, kind: 'flyer', style: 'flyerbase', beacon: [20, 0, -50], hubs: [] }); /* (build 580) the FLYER BASE, hovering over the plaza south-west */
HIVE.sectors.push({ id: 'sbw', sb: 2, kind: 'golem', style: 'walker', face: -Math.PI / 2, beacon: [44, 0, -16], hubs: [] });
// the enemy kinds a hub can spawn: spawn(x, y, z, home) -> the enemy (or null while its model loads), alive(e)
const HIVE_KINDS = {
  flyer: { spawn(x, y, z, home) { const F = spawnFlyer(x, z, home); if (!F) return null; F.root.position.set(x, y, z); F.vel.set(rand(-2, 2), 7, rand(-2, 2)); F.G.pos.copy(F.root.position); return F; },
    mine: (home) => flyers.filter(f => f.alive && f.home === home).length },
  // (build 553) GOLEMS (ground) from a hive in the world: walked out of its foot toward the beacon side, then they hunt her like any golem
  golem: { cap: 2, ground: 1, spawn(x, y, z, home, H) { const o = H ? H.out : null, gx = o ? o.x : x, gz = o ? o.z : z; const G = addGolem(gx, gz, 1.2); if (!G) return null; G.hiveHome = home; return G; },
    mine: (home) => golems.filter(g => g.alive && g.hiveHome === home).length },
  // (build 328) WASPS from a hive (the cube): launched out of its mouth, they keep the hive as home (they circle back to it when she is out of sight)
  wasp: { cap: 3, spawn(x, y, z, home, H) { if (WSPCAP.on && MEMSAFE.low && wasps.reduce((n, w) => n + (w.alive ? 1 : 0), 0) >= WSPCAP.n) { WSPCAP.held++; return null; } /* (1996) WASP CAP (04 WSPCAP) */ if (!WASPGLB) { if (!HIVE.wLoad) { HIVE.wLoad = 1; toyFlier('wasp', g => { if (!WASPGLB) WASPGLB = g; }); } return null; }
      const W = spawnWasp(x, z, home); if (!W) return null; W.root.position.set(x, y, z); W.homeW = H ? H.b0.clone() : new THREE.Vector3(x, y, z); W.lastOk = W.root.position.clone();
      if (H) W.vel.copy(H.up).multiplyScalar(6); W.G.pos.copy(W.root.position); return W; },
    mine: (home) => wasps.filter(w => w.alive && w.home === home).length },
};
// ---- shared materials + geometry (one set for every sector)
const HVM = {
  metal: new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: .45, metalness: .7 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x5b5866, roughness: .35, metalness: .8 }),
  wreck: new THREE.MeshStandardMaterial({ color: 0x18161c, roughness: .8, metalness: .4 }),
  hot: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .45, 1.6), toneMapped: false }),   // the hive's neon (magenta: hostile)
  flash: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.5, 4.5), toneMapped: false }),   // a spawn / a hit
  dead: new THREE.MeshBasicMaterial({ color: 0x1c0c16 }),
  friend: new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, 2.6, 2.2), toneMapped: false }), // cleared (cyan)
  cable: new THREE.MeshStandardMaterial({ color: 0x3a3744, roughness: .5, metalness: .6, emissive: 0x2a0820 }), // (build 220: was near-black -- read as floating black dashes against the sky)
  pulse: new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, .8, 2.4), toneMapped: false }),
  pulseF: new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, 3.8, 3.2), toneMapped: false }),
  gem: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 3.4, 4), toneMapped: false }),
  gemShell: new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .9, 1.4), toneMapped: false, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }),
};
// ---- A HIVE (build 561; his: "a hive is a little cyberpunk robot MINI-FACTORY, a tube thing the bomb guys come out of. Not massive. Each is specific to
// its enemy kind"). Stand-in (shared materials, per-KIND neon + glass tint; his GLBs drop in by HIVE.glb[kind]): an octagon PLINTH on four clamps, a
// glass ASSEMBLY TUBE (ribs, three rails) with the next enemy FORMING inside (it grows + spins as the build progresses), a BUILD RING of neon that
// climbs the tube as the spawn timer runs (the tell: when it reaches the top, the head opens), a side VENT with a feed pipe, and the HEAD: a cap,
// a collar, the glowing EYE under a four-petal IRIS that opens with a flash and launches the enemy. ~3.5 m tall. Hit = the neon flashes white.
const HUB_H = 3.5, HUB_R = .9, HUB_TOP = 3.3;
const HVG = {
  hubBase: new THREE.CylinderGeometry(1.0, 1.2, .7, 8).translate(0, .35, 0), clamp: new THREE.BoxGeometry(.42, .5, .62).translate(0, .25, 0),
  tube: new THREE.CylinderGeometry(.6, .6, 2.3, 14, 1, true).translate(0, 1.85, 0), rib: new THREE.TorusGeometry(.65, .07, 5, 16).rotateX(Math.PI / 2),
  rail: new THREE.BoxGeometry(.1, 2.3, .1).translate(0, 1.85, 0), vent: new THREE.BoxGeometry(.5, .9, .55).translate(0, .45, 0), ventLine: new THREE.BoxGeometry(.06, .7, .57).translate(0, .45, 0),
  pipe: new THREE.CylinderGeometry(.09, .09, .55, 6).rotateZ(Math.PI / 2), cap: new THREE.CylinderGeometry(.82, .72, .3, 10).translate(0, 3.12, 0),
  hubBand: new THREE.CylinderGeometry(.84, .84, .1, 10, 1, true), buildRing: new THREE.TorusGeometry(.66, .05, 4, 18).rotateX(Math.PI / 2),
  hubCollar: new THREE.TorusGeometry(.62, .09, 6, 16).rotateX(Math.PI / 2), petal: new THREE.BoxGeometry(.52, .09, .6).translate(0, 0, .3), eye: new THREE.CylinderGeometry(.36, .36, .06, 12),
  embryo: { flyer: new THREE.OctahedronGeometry(.32, 0), wasp: new THREE.OctahedronGeometry(.3, 0).scale(.7, 1.5, .7), golem: new THREE.BoxGeometry(.42, .5, .42) },
  box: new THREE.BoxGeometry(1, 1, 1),
  pulse: new THREE.BoxGeometry(.42, .42, .42), // (build 220) big enough to read at 40 m
  cross: mergeGeometries([new THREE.BoxGeometry(.42, .07, 1), new THREE.BoxGeometry(.07, .42, 1)]), // a conduit's neon: four lips proud of the sheath, lit from any angle
  collar: new THREE.BoxGeometry(.46, .46, .46),
};
// per-kind neon + glass (the flyer's is the hive's magenta)
const HVK = { flyer: { neon: HVM.hot, rgb: [2.6, .6, 1.9], glass: [.9, .2, .6] }, wasp: { neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, .3), toneMapped: false }), rgb: [2.6, 1.8, .4], glass: [1, .65, .12] },
  golem: { neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.8, 1.0), toneMapped: false }), rgb: [.6, 2.4, 1], glass: [.2, .9, .4] } };
for (const k in HVK) { const g = HVK[k].glass; HVK[k].glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(...g), toneMapped: false, transparent: true, opacity: .28, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); }
HIVE.glb = { flyer: null, wasp: null, golem: null }; // his hive models: a path per kind (e.g. './models/hives/hive_flyer.glb'); null = the stand-in. Scaled to HUB_H tall, foot at 0.
const _hq0 = new THREE.Quaternion(), _hY = new THREE.Vector3(0, 1, 0);
const _hv = new THREE.Vector3(), _hw = new THREE.Vector3();
function hiveMem(id) { return HIVE.mem[id] || (HIVE.mem[id] = { dead: [], open: false, taken: false }); }
/* (1538) FLAT MAT FIX: the hub plinth + the pipe base's drum, painted with the city's block styles (01_world fmCyl / fmGeoMesh: the pjall program, no new shader) */
const HVFM = { geo: {}, tint: { hub: [.5, .46, .62], drum: [.5, .46, .62] }, dead: [.16, .14, .18] };
function hvFm(k, par) { const G = HVFM.geo[k] || (HVFM.geo[k] = k === 'hub' ? fmCyl(HVG.hubBase, 1.1, .7) : fmCyl(HVB.base, 3.3, 1.6)); const m = fmGeoMesh(G, 0, HVFM.tint[k], 'metal'); m.userData.shC = 0x2a2833; par.add(m); return m; }
function hvBaseMat(H, dead) { if (H.base.userData.fmf != null) fmTint(H.base, dead ? HVFM.dead : HVFM.tint.hub); else H.base.material = dead ? HVM.wreck : HVM.metal; }
function hubMake(S, i, D) { const g = new THREE.Group(), [x, y, z] = D.p, up = new THREE.Vector3(...(D.up || [0, 1, 0])).normalize(), k = D.k || 1, kind = D.kind || 'flyer', KV = HVK[kind] || HVK.flyer; g.position.set(x, y, z); /* (build 328) any surface: its axis along D.up (a cube face), D.k its size */
  g.quaternion.setFromUnitVectors(_hY, up).multiply(_hq0.setFromAxisAngle(_hY, rand(0, 6.28))); g.scale.setScalar(k);
  const mk = (geo, mat, par = g, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; par.add(m); return m; };
  const base = FMF.on ? hvFm('hub', g) : mk(HVG.hubBase, HVM.metal), parts = [], neon = []; /* (1538) FLAT MAT FIX: the hub's plinth painted (wreck = darker paint, fmTint) */
  for (let q = 0; q < 4; q++) { const c = mk(HVG.clamp, HVM.trim), a = q * Math.PI / 2 + Math.PI / 4; c.position.set(Math.sin(a) * 1.05, 0, Math.cos(a) * 1.05); c.rotation.y = a; parts.push(c); }
  const tube = mk(HVG.tube, KV.glassM, g, false); parts.push(tube);
  for (const ry of [.95, 1.5, 2.05, 2.6]) { const r = mk(HVG.rib, HVM.trim); r.position.y = ry; parts.push(r); }
  for (let q = 0; q < 3; q++) { const r = mk(HVG.rail, HVM.metal), a = q / 3 * Math.PI * 2; r.position.set(Math.sin(a) * .66, 0, Math.cos(a) * .66); parts.push(r); }
  const vent = new THREE.Group(); vent.position.set(1.0, .7, 0); g.add(vent); parts.push(mk(HVG.vent, HVM.metal, vent)); const vl = mk(HVG.ventLine, KV.neon, vent, false); vl.position.x = .23; neon.push(vl); parts.push(vl);
  const pipe = mk(HVG.pipe, HVM.trim, vent); pipe.position.set(-.45, .65, 0); parts.push(pipe);
  for (const by of [.72, 3.0]) { const b = mk(HVG.hubBand, KV.neon, g, false); b.position.y = by; neon.push(b); parts.push(b); }
  const cap = mk(HVG.cap, HVM.trim); parts.push(cap);
  const collar = mk(HVG.hubCollar, HVM.trim); collar.position.y = HUB_TOP; parts.push(collar);
  const eye = mk(HVG.eye, KV.neon, g, false); eye.position.y = HUB_TOP - .02; parts.push(eye);
  const petals = []; for (let q = 0; q < 4; q++) { const h = new THREE.Group(); h.rotation.y = q * Math.PI / 2; h.position.y = HUB_TOP + .05; g.add(h);
    const hinge = new THREE.Group(); hinge.position.z = -.3; h.add(hinge); mk(HVG.petal, HVM.metal, hinge); petals.push(hinge); }
  const ring = mk(HVG.buildRing, KV.neon, g, false); neon.push(ring); parts.push(ring);
  const emb = mk(HVG.embryo[kind] || HVG.embryo.flyer, KV.neon, g, false); emb.position.y = 1.85; parts.push(emb);
  scene.add(g);
  const H = { S, i, D, g, base, parts, neon, collar, eye, petals, ring, emb, KV, kind, gen: !!D.gen, hp: HIVE.hubHp, alive: true, cd: HIVE.first + i * .8, cdMax: HIVE.first + i * .8, st: 'idle', st_t: 0, jolt: 0, flashT: 0,
    home: Object.assign([x, z], { hive: true }), up, k, b0: g.position.clone(), mouth: g.position.clone().addScaledVector(up, (HUB_TOP + .4) * k), c: g.position.clone().addScaledVector(up, 1.8 * k), t: rand(0, 9) };
  H.col = { min: new THREE.Vector3(), max: new THREE.Vector3() }; hubCol(H, HUB_TOP); H.col.surf = 'metal'; STATIC.push(H.col); // she can't walk through it (or stand on it)
  try { hvMerge(H); } catch (e) { console.warn('hive merge', e); } hubSkin(H); return H; }
/* (1927, his Hazard City draws: 'Group<hiveBuild>@32,1092 Box/Stand 147' -- every hub is ~27 meshes) HUB STATIC MERGE: the hub's parts that never move in its group
   (the clamps, ribs, rails, cap, collar: plain trim / metal) become ONE mesh per material inside the hub's group (so its jolt / bob still carries them); the
   originals stay in place, shown, on no render layer -- the death SHATTER uses exactly them (bounds, colour, place), so a death looks the same; the merged
   copy follows wreck / revive / his model swap. Built once, never undone. Perf PERFORMANCE: HIVE MERGE ON / OFF (santa.hvmerge, next load) */
const HVMG = { on: (() => { try { return localStorage.getItem('santa.hvmerge') !== '0'; } catch (e) { return true; } })(), neonOn: (() => { try { return localStorage.getItem('santa.hvneon') !== '0'; } catch (e) { return true; } })(), n: 0, saved: 0 };
function hvMerge(H) { if (!HVMG.on || typeof mergeGeometries !== 'function') return; const g = H.g; g.updateMatrix(); const by = new Map();
  for (const m of H.parts) { if (m.parent !== g || m === H.ring || m === H.eye || m === H.emb || m === H.base || (m.material !== HVM.trim && m.material !== HVM.metal)) continue; m.updateMatrix(); let L = by.get(m.material); if (!L) by.set(m.material, L = []); L.push(m); }
  H.mg = []; for (const [mat, L] of by) { if (L.length < 2) continue; let geo = null; try { geo = mergeGeometries(L.map(m => { const c = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k); c.applyMatrix4(m.matrix); return c; }), false); } catch (e) { geo = null; } if (!geo) continue;
    const M = new THREE.Mesh(geo, mat); M.castShadow = true; M.name = 'hub merge'; g.add(M); H.mg.push(M); for (const m of L) { m.layers.disableAll(); m.userData.hvMg = 1; } HVMG.saved += L.length - 1; }
  /* (1951) the NEON bands + the vent's line: always the same material (they flash together, H.neon) -- one mesh, taking their place in H.neon */
  if (HVMG.neonOn) { const NL = H.neon.filter(m => m !== H.ring && m !== H.eye && m.material === H.neon[0].material && (m.parent === g || m.parent.parent === g)); if (NL.length >= 2) { let geo = null; try { geo = mergeGeometries(NL.map(m => { m.updateMatrix(); if (m.parent !== g) m.parent.updateMatrix(); const M4 = m.parent === g ? m.matrix : new THREE.Matrix4().multiplyMatrices(m.parent.matrix, m.matrix); const c = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k); c.applyMatrix4(M4); return c; }), false); } catch (e) { geo = null; }
    if (geo) { const M = new THREE.Mesh(geo, NL[0].material); M.castShadow = false; M.name = 'hub neon merge'; g.add(M); H.mg.push(M); for (const m of NL) { m.layers.disableAll(); m.userData.hvMg = 1; } H.neon = H.neon.filter(m => !NL.includes(m)).concat([M]); HVMG.saved += NL.length - 1; } } }
  HVMG.n++; hvMgSync(H); }
function hvRootMerge(S) { if (!HVMG.on || typeof mergeGeometries !== 'function' || !S.root) return; const R = S.root; R.updateMatrixWorld(true); const by = new Map();
  for (const m of R.children) { if (!m.isMesh || (m.material !== HVM.cable && m.material !== HVM.trim) || !m.visible) continue; m.updateMatrix(); let L = by.get(m.material); if (!L) by.set(m.material, L = []); L.push(m); }
  for (const [mat, L] of by) { if (L.length < 3) continue; let geo = null; try { geo = mergeGeometries(L.map(m => { const c = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k); c.applyMatrix4(m.matrix); return c; }), false); } catch (e) { geo = null; } if (!geo) continue;
    geo.userData.own = 1; /* freed with the sector's own geometry when its chunk unloads */ const M = new THREE.Mesh(geo, mat); M.castShadow = true; M.name = 'conduit merge'; R.add(M); for (const m of L) { m.layers.disableAll(); m.userData.hvMg = 1; } HVMG.saved += L.length - 1; } }
function hvMgSync(H) { if (!H.mg) return; const on = H.alive !== false && !H.skin; for (const M of H.mg) M.visible = on; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HIVE MERGE (hub static parts, one mesh per material): ' + (HVMG.on ? 'ON (' + HVMG.n + ' hubs, -' + HVMG.saved + ' draws)' : 'OFF') + ' -- next load'; l(); setInterval(l, 4000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HVMG.on = !HVMG.on; try { localStorage.setItem('santa.hvmerge', HVMG.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
// his model for this kind, when HIVE.glb names one: loaded once, every hive of that kind wears it (the stand-in body hides; the hits / timing stay)
function hubSkin(H) { const f = HIVE.glb[H.kind]; if (!f) return; const L = HIVE.skins || (HIVE.skins = {});
  if (!L[H.kind]) { L[H.kind] = { wait: [H] }; setTimeout(() => gltfLoader.load(f + '?v=' + BUILD, g => { const s = L[H.kind]; s.scene = g.scene; g.scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g.scene);
      s.k = HUB_H / Math.max(.01, b.max.y - b.min.y); s.y0 = -b.min.y * s.k; for (const W of s.wait) hubSkin(W); s.wait = null; }, undefined, e => console.warn('hive glb', H.kind, e)), 0); return; }
  const s = L[H.kind]; if (!s.scene) { if (s.wait && !s.wait.includes(H)) s.wait.push(H); return; } if (H.skin) return;
  const m = s.scene.clone(true); m.scale.setScalar(s.k); m.position.y = s.y0; H.g.add(m); H.skin = m; for (const p of H.parts) if (p !== H.ring && p !== H.eye) p.visible = false; H.base.visible = false; hvMgSync(H); }
function hubCol(H, h) { const k = H.k, a = new THREE.Vector3(Math.abs(H.up.x), Math.abs(H.up.y), Math.abs(H.up.z)), half = new THREE.Vector3();
  for (const ax of ['x', 'y', 'z']) half[ax] = a[ax] > .5 ? h * k / 2 : .85 * k; const ctr = H.b0.clone().addScaledVector(H.up, h * k / 2); H.col.min.copy(ctr).sub(half); H.col.max.copy(ctr).add(half); }
function hubWreck(H) { // what is left of a dead hub: the plinth, dark; everything else gone
  H.alive = false; for (const m of H.parts) m.visible = false; for (const h of H.petals) h.visible = false; if (H.skin) H.skin.visible = false; H.base.visible = true; hvBaseMat(H, true);
  hubCol(H, .7); hvMgSync(H); }
function hubRevive(H) { // (build 328) everything regenerates: the hub grows back whole (cube hives, after HIVE.regen s)
  H.alive = true; H.hp = HIVE.hubHp; H.st = 'idle'; H.cd = H.cdMax = HIVE.first; H.deadT = 0; for (const m of H.parts) m.visible = !H.skin || m === H.ring || m === H.eye; for (const h of H.petals) h.visible = true;
  if (H.skin) { H.skin.visible = true; H.base.visible = false; } hvBaseMat(H, false); hubCol(H, HUB_TOP); hvMgSync(H);
  const M = hiveMem(H.S.D.id), j = M.dead.indexOf(H.i); if (j >= 0) M.dead.splice(j, 1); if (H.S.onHubBack) H.S.onHubBack(H);
  for (let q = 0; q < 20; q++) spark(H.c, H.up.clone().multiplyScalar(rand(2, 6)).add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))), rand(.4, .7), rand(.3, .5), 8 + Math.floor(rand(0, 4)), H.KV.rgb, { drag: 2 }); sfxSet('powerup', .3, .6, .7); }
// ---- the sandbox: the structures his hubs sit on (a tower, a platform + step, a pillar with a ledge) -- in the world these are the city's own
function hiveSandbox(S) { const cur = CUR; CUR = null; const col = 0x8f8a80;
  const E = S.hubs[1].p, So = S.hubs[2].p, W = S.hubs[3].p;
  addStatic(E[0], E[1] / 2, E[2], 6, E[1], 6, col);                        // the tower (its roof = the E hub)
  addStatic(So[0], So[1] / 2, So[2], 4.5, So[1], 4.5, col); addStatic(So[0] + 3.4, .75, So[2], 2.4, 1.5, 2.4, col); // the platform + a step up
  addStatic(W[0] - .6, (W[1] - .4) / 2, W[2], 1.4, W[1] - .4, 1.4, col); addStatic(W[0], W[1] - .2, W[2], 3.4, .4, 3.4, 0x9a9488); // the pillar + its ledge
  addStatic(W[0] - 2.6, 1, W[2] + 2.2, 2, 2, 2, col); // a crate-step toward the ledge
  CUR = cur; }
function hiveBuild(D) { const M = hiveMem(D.id), S = { D, M, hubs: [], c: new THREE.Vector3(...D.beacon), awake: true, t: 0 };
  if (D.sb === 1) hiveSandbox(D);
  for (const h of D.hubs) if (h.buried) { h.k = h.k || HBUR.k; if (!h.via) h.via = hiveBuriedVia(Math.random, h.p, S.c, h.turns || 2); } /* (build 577) buried generators: compact, their line routed */
  D.hubs.forEach((h, i) => { const H = hubMake(S, i, h); S.hubs.push(H); if (M.dead.includes(i)) hubWreck(H); else if (h.buried) hiveMound(S, H);
    const dx = S.c.x - H.b0.x, dz = S.c.z - H.b0.z, l = Math.hypot(dx, dz) || 1; H.out = new THREE.Vector3(H.b0.x + dx / l * 1.9 * H.k, H.b0.y, H.b0.z + dz / l * 1.9 * H.k); }); /* (build 553) where a ground kind walks out */
  if (D.style === 'walker') hiveWalkerMake(S); else if (D.style === 'flyerbase') hiveFlyerMake(S); else if (!D.noBeacon && typeof hiveBeaconMake === 'function') hiveBeaconMake(S);
  HIVE.live.push(S); if (!D.style && !D.noBeacon) try { secHost(S); } catch (e) { console.warn('secHost', e); } /* (9xx) its SECTOR BEACON (05o) */ if (S.hubs.length) try { const seen = new Set(); for (const H of S.hubs) if (!seen.has(H.kind)) { seen.add(H.kind); warmObj(H.g); } } catch (e) {} // compile the hive's materials now, not on first sight
  return S; }
// ---- hits: a world point inside a live hub (its cylinder); the beacon adds its own
function hiveAt(p, pad = 0) { if (GF.local) p = gfW(p, _hLw); /* (build 8xx, his: 'the doors are closed and they don't open' on the cube hive) a shot / melee in a gravity body's frame arrives in her LOCAL coords: to the world first */ for (const S of HIVE.live) { if (!S.awake) continue;
    for (const H of S.hubs) { if (!H.alive) continue; _hv.subVectors(p, H.b0); const h = _hv.dot(H.up); if (h < -pad || h > HUB_H * H.k + pad) continue; /* along its own axis (any face) */
      if (_hv.addScaledVector(H.up, -h).length() < HUB_R * H.k + pad) return H; }
    if (S.beaconAt) { const B = S.beaconAt(p, pad); if (B) return B; } } return null; }
function hiveHurt(H, dmg, p) { if (H.beacon) { H.hurt(dmg, p); return; } if (!H.alive) return; if (NET.coop && netCoopHive(H, dmg, p)) return; /* ONLINE CO-OP (11_net) */ H.hp -= dmg; H.jolt = .14; H.flashT = .06;
  for (let q = 0; q < 6; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .4), rand(.25, .45), q < 3 ? q : 12 + (q % 4), q % 2 ? [2.2, .5, 1.6] : [2, 1.3, .5], { drag: 3 });
  sfxSet('imp_metal', .5, .8, 1); if (Math.random() < .35) sfxSet('clang', .25, 1.1, 1.3);
  if (H.hp <= 0) hubDie(H); }
function hiveBlast(p, R) { for (const S of HIVE.live) { if (!S.awake) continue;
    for (const H of S.hubs) if (H.alive && H.c.distanceTo(p) < R + 1.4) hiveHurt(H, 8, H.c.clone().lerp(p, .3));
    if (S.beaconBlast) S.beaconBlast(p, R); } }
function hubDie(H) { cyScore(H.beacon ? 'core_kill' : 'hive_kill'); /* (1013) the score bus (08d) */ netCoopHubDie(H); /* ONLINE CO-OP: the host tells the guests (11_net) */ if (H.thr) { thrDead(H); return; } /* (build 580) a flyer base's thruster */ if (H.beacon) { coreBlow(H.S); return; } /* (build 557) the beacon's core */ const S = H.S, c = H.c.clone(); H.hp = 0; hiveMem(S.D.id).dead.includes(H.i) || hiveMem(S.D.id).dead.push(H.i);
  // its parts fly off (body, fins, collar, petals) as the game's robot bits, then the wreck stays
  // (build 587, his: "the cylinder just lands as a whole piece and sticks, like it's floating -- it needs to break into many pieces") it SHATTERS
  for (const m of H.parts) if (m.visible && m !== H.ring && m !== H.emb) hiveShatter(m, c, 1); for (const h of H.petals) hiveShatter(h.children[0], c, 1); if (H.skin) hiveShatter(H.skin, c, 1.2);
  hubWreck(H);
  explode(c, 3, 1.2, 1, false); // (its own blast can't hit it again: it is already dead)
  for (let q = 0; q < 14; q++) spawnDebris(c.x, c.y + rand(-.5, 1), c.z, rand(-5, 5), rand(2, 7), rand(-5, 5), q % 3 ? 0x2a2833 : 0x5b5866, rand(.15, .4), rand(2.5, 5), 10);
  for (let q = 0; q < 18; q++) spark(c, new THREE.Vector3(rand(-6, 6), rand(1, 8), rand(-6, 6)), rand(.4, .7), rand(.3, .55), 8 + Math.floor(rand(0, 4)), H.KV.rgb, { drag: 2, rise: -6 });
  powerBurst(c, HIVE.power.hub); sfxSet('imp_metal', .7, .6, .75); shk('misc', .35); haptic(40);
  if (S.onHubDead) S.onHubDead(H); }
// ---- the frame
function hubTick(H, dt, near) { H.t += dt; const P = player;
  if (H.jolt > 0) { H.jolt = Math.max(0, H.jolt - dt); H.g.position.copy(H.b0).addScaledVector(H.up, Math.sin(H.jolt * 95) * H.jolt * .35); }
  if (H.flashT > 0) H.flashT -= dt;
  // the spawn cycle: idle (count down) -> open (the iris opens, the eye flashes) -> launch -> close
  const K = H.gen ? null : HIVE_KINDS[H.kind]; let open = 0; /* (build 571) a GENERATOR spawns nothing: it powers its base */
  if (H.st === 'idle') { if (near && K) { H.cd -= dt; if (H.cd <= 0) { if (hiveGate(H, K.mine(H.home), K.cap || HIVE.cap)) { H.st = 'open'; H.st_t = 0; sfxSet('whoosh', .25, .7, .8); flyBeep(H.mouth, 600, .1); } else H.cd = H.cdMax = 1; } } }
  else if (H.st === 'open') { H.st_t += dt; open = Math.min(1, H.st_t / HIVE.open);
    if (H.st_t >= HIVE.open) { const e = netZoneGuest(netHubAt(H)) ? null : K.spawn(H.mouth.x, H.mouth.y, H.mouth.z, H.home, H); /* ONLINE CO-OP: only the host's hives spawn (11_net) */ H.st = 'close'; H.st_t = 0; H.cd = H.cdMax = rand(...HIVE.cd) * wspnK(K); H.flashT = .18;
      for (let q = 0; q < 14; q++) spark(H.mouth, new THREE.Vector3(rand(-2.5, 2.5), rand(2, 7), rand(-2.5, 2.5)), rand(.3, .6), rand(.25, .5), 8 + Math.floor(rand(0, 4)), H.KV.rgb, { drag: 2.5 });
      puff(H.mouth, H.up.clone().multiplyScalar(3), .5, .3, 1.2, 0xffffff, parseInt((HIVE_COLORS[H.kind] || HIVE_COLORS.flyer).hex.slice(1), 16), true, .8, 2); sfxSet('pop', .35, 1.1, 1.3); if (!e) H.cd = H.cdMax = 1.5; } }
  else if (H.st === 'close') { H.st_t += dt; open = 1 - Math.min(1, H.st_t / .5); if (H.st_t > .5) H.st = 'idle'; }
  for (const h of H.petals) h.rotation.x = H.gen && !H.D.buried && NEST.holes ? -(.36 + .05 * Math.sin(H.t * 3.1 + h.rotation.y)) : -open * 1.15; /* (763) a generator's lid stands VENTED: its glowing heart shows -- drop a grenade in */
  // the neon breathes; a hit / a spawn flashes it
  const fl = H.flashT > 0 || (H.st === 'open' && (H.st_t * 10) % 1 < .5), nm = H.KV.neon; H.eye.material = fl ? HVM.flash : nm; for (const b of H.neon) b.material = H.flashT > 0 ? HVM.flash : nm;
  H.collar.rotation.z = Math.sin(H.t * 1.7) * .04;
  // (build 561) the BUILD: the next one forms in the tube and a neon ring climbs it as the timer runs -- at the top, the head opens
  const u = H.gen ? (H.t * .55) % 1 /* power pumping up to its conduit */ : H.st === 'idle' ? (near ? clamp(1 - H.cd / Math.max(.1, H.cdMax), 0, 1) : .15) : H.st === 'open' ? 1 : 0;
  H.ring.position.y = .85 + u * (HUB_TOP - 1.0); H.ring.scale.setScalar(1 + (u > .97 ? .08 * Math.sin(H.t * 20) : 0));
  H.emb.visible = H.st !== 'close'; H.emb.scale.setScalar(.25 + .75 * u); H.emb.rotation.y += dt * (1 + 5 * u); H.emb.position.y = 1.85 + (H.st === 'open' ? open * 1.3 : 0); }
function hiveTick(dt) { engTick(); /* (build 581) who may fight her: leash + caps */ if (selecting) return; chvLoop(dt); /* (8xx) the cube hive */ secTick(dt); /* (9xx) the sector beacons (05o) */ try { rbgTick(dt); } catch (e) { NET.err = 'robugs ' + e.message; } /* ROBUGS: the waves mode (05p) */
  if (!HIVE.built && NOROB.on) HIVE.built = 1; /* NO ROBOTS: no sector hives */
  if (!HIVE.built) { HIVE.built = 1; for (const D of HIVE.sectors) if (!D.sb || /[?&]sb=hive\b/.test(location.search)) { const S = hiveBuild(D);
      if (D.sb === 1) { const P = player; P.pos.set(S.c.x + 10, 0, S.c.z + 17); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(S.c.x - P.pos.x, S.c.z - P.pos.z); } } } // (build 221, his: "how do I find that area?") ?sb=hive drops her right at the sector, facing the beacon
  if (!HIVE.cubeDone && typeof CZ !== 'undefined' && CZ.on && CZ.built) { HIVE.cubeDone = 1; if (!CZ.bare) hiveCube(); }
  if (window.JAX && !window.JAX.hive) window.JAX.hive = { S: HIVE.live, HIVE, K: HIVE_KINDS, build: D => hiveBuild(D), top: (x, z) => hiveTop(x, z), /* (debug, 1996) a test nest anywhere: the nest profile */ bar: S => hiveCoreBar(S), /* (703, debug: the core / thrusters banner) */ near: () => hiveNear(), climb: (n, c) => hiveClimbDbg(n, c), nest: (c, i) => nestDbg(c, i), wbase: (c) => { const S = HIVE.live.find(s => s.style === 'walker'); if (!S) return null; if (c === 'blow') walkerBlow(S); if (c === 'roof') S.roof.visible = !S.roof.visible; if (c === 'padp' && S.plinth) { player.pos.copy(S.plinth.padP); player.vel.set(0, 0, 0); } if (c === 'reveal') { try { S.cache = null; S.M.loot = false; walkerReveal(S, false); return 'ok'; } catch (e) { return String(e.stack).slice(0, 600); } } if (c === 'tick') { try { walkerTick(S, .05); return 'ok'; } catch (e) { return String(e.stack).slice(0, 600); } } return { c: S.c.toArray(), bst: S.bst, cache: !!S.cache, loot: !!S.M.loot, lid: !!(S.plinth && S.plinth.lid.visible), face: S.face, pos: player.pos.toArray().map(v => +v.toFixed(2)), g: player.grounded }; }, /* (8xx debug: the walker base's false bottom) */ cube: (c, i) => chvDbg(c, i), roll: (i, go) => spiderRollDbg(i, go), /* (748, debug: n spiders at the foot of the nearest wall to a spider base, on patrol) */ gone: HIVE.gone, aware: () => golems.filter(G => G.alive && !G.centi && G._k !== 'flyer' && G._k !== 'wasp' && G.pos.distanceTo(player.pos) < 30).map(G => ({ k: G._k, d: +G.pos.distanceTo(player.pos).toFixed(1), los: G._los, eng: G.eng, st: G.state, wind: +(G.wind || 0).toFixed(2), seen: G._seenAt != null ? +(clock - G._seenAt).toFixed(1) : null, lt: G._losT != null ? +(G._losT - clock).toFixed(2) : null, spider: !!G.spider })), spider: (i = 0, hop) => { const G = golems.filter(g => g.alive && g.spider)[i]; if (G && hop) { G.spider.hop = { t: 0 }; G.spider.hopCd = 9; G.spider.hopTgt = G.spider.P.clone().addScaledVector(G.spider.F, 4); } window.__SP = G; return !!G; }, walkers: (n = 6) => { const S = HIVE.live.find(s => s.style === 'walker'); if (S) for (let q = 0; q < n; q++) walkerOut(S); return !!S; }, spiders: () => { const L = golems.filter(G => G.alive && G.spider).map(G => G.spider.P); let m = 99; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) m = Math.min(m, L[a].distanceTo(L[b])); return { n: L.length, minGap: +m.toFixed(2) }; }, ENG, eng: () => { const P = player, rad = { walker: 18, robot: 30, kasa: 28, wasp: 30, flyer: 30 }, L = golems.filter(G => G.alive && !G.centi), old = L.filter(G => Math.hypot(G.pos.x - P.pos.x, G.pos.z - P.pos.z) < rad[engKind(G)]);
      return { engaged: ENG.n, peak: ENG.peak, kinds: [...ENG.live], alive: L.length, oldRuleSees: old.length, oldKinds: [...new Set(old.map(engKind))] }; }, clear: (x, z, r = 2) => hiveClear(x, 0, z, r, 3), hit: (x, y, z, d = 3) => { const p = new THREE.Vector3(x, y, z), H = hiveAt(p, .15); if (H) hiveHurt(H, d, p); return !!H; }, blast: (x, y, z, R = 2.3) => explode(new THREE.Vector3(x, y, z), R, 1, 1, false), core: (d = 5) => { const S = hiveNear(); if (S && S.B) hiveHurt(S.B, d, S.c.clone().setY(S.c.y + HVC.cy)); }, info: () => HIVE.live.map(S => ({ id: S.D.id, d: Math.round(S.c.distanceTo(player.pos)), kinds: S.hubs.map(H => H.kind[0]).join(''), awake: S.awake, hubs: S.hubs.map(H => H.alive ? H.hp + ':' + H.st : 'x').join(' '), beacon: S.bst, flyers: flyers.filter(f => f.alive && f.home.hive).length })),
    kill: i => { const H = hiveNear()?.hubs[i]; if (H && H.alive) hiveHurt(H, 999, H.c.clone()); }, hurt: (i, d = 5) => { const H = hiveNear()?.hubs[i]; if (H) hiveHurt(H, d, H.c.clone()); },
    tp: w => { const S = hiveNear(); if (!S) return; const P = player, p = Array.isArray(w) ? new THREE.Vector3(...w) : w === 'beacon' ? S.c.clone().add(new THREE.Vector3(0, 0, 7)) : w === 'drum' ? S.c.clone().add(new THREE.Vector3(0, 1.65, .6)) : S.hubs[w].g.position.clone().add(new THREE.Vector3(2.2, .1, 0)); P.pos.copy(p); P.vel.set(0, 0, 0); }, look: (x, z) => { const P = player; camYaw = P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); } };
  const P = player;
  for (const S of HIVE.live) { const d = Math.hypot(P.pos.x - S.c.x, P.pos.z - S.c.z); S.awake = d < HIVE.sleep; if (S.root) S.root.visible = S.awake; for (const H of S.hubs) H.g.visible = S.awake;
    if (!S.awake) continue; S.t += dt;
    for (const H of S.hubs) if (H.alive) hubTick(H, dt, P.pos.distanceTo(H.b0) < HIVE.wake && !P.down);
      else if (S.D.regen && (H.deadT = (H.deadT || 0) + dt) > S.D.regen && P.pos.distanceTo(H.b0) > 14 && !secDomeAt(H.b0.x, H.b0.z)) hubRevive(H); /* (9xx) never under a beacon's dome */ /* (build 328) never in front of her */
    if (S.tick) S.tick(dt); } }
// ---- CONDUITS: a cable from each hub to the beacon, routed in 3D (out from the hub at its height, down / up to the beacon's port height,
// across on a grid -- x then z -- and in), pylons under the runs that hang in the air, a neon core strip, pulses flowing toward the beacon
function hiveRoute(S, H) { const D = H.D, [x, y, z] = D.p, c = S.c, V = (a, b, d) => new THREE.Vector3(a, b, d);
  const dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, out = D.out ?? 1.4, py = c.y + HIVE.portY;
  const p0 = D.buried ? V(x, y + HBUR.top - .2, z) /* (build 577) a buried generator: the line elbows DOWN into its lid */ : V(x + ux * .9, y + .45, z + uz * .9), port = V(c.x - ux * HIVE.beaconR, py, c.z - uz * HIVE.beaconR);
  const pts = D.via ? [p0, ...D.via.map(v => V(...v)), port] : [p0, V(x + ux * (.9 + out), p0.y, z + uz * (.9 + out))];
  if (!D.via) { const q = pts[1]; pts.push(V(q.x, py, q.z), V(port.x, py, q.z), port); }
  return pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > .05); }
function conduitMake(S, H) { const pts = hiveRoute(S, H), segs = []; let L = 0; const neon = (S.KV || HVK.flyer).neon; /* (build 577) the lines in the base's colour */
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
    const sh = new THREE.Mesh(HVG.box, HVM.cable); sh.position.copy(mid); sh.quaternion.copy(q); sh.scale.set(.26, .26, len + .26); sh.castShadow = true; S.root.add(sh);
    const core = new THREE.Mesh(HVG.cross, neon); core.position.copy(mid); core.quaternion.copy(q); core.scale.set(1, 1, len + .02); S.root.add(core); // neon lips on all four sides of the sheath
    const cl = new THREE.Mesh(HVG.collar, HVM.trim); cl.position.copy(b); cl.castShadow = true; S.root.add(cl); // a collar at every bend: corners read as built
    segs.push({ a, b, len, s0: L, core }); L += len;
    // (build 220) PYLONS under every run that hangs in the air: one at each end + every ~5 m between, down to whatever is under it (no floating segment)
    if (Math.abs(a.y - b.y) < .05 && a.y > .8) for (let k = 0, n = Math.max(1, Math.ceil(len / 5)); k <= n; k++) { const p = a.clone().lerp(b, k / n), gy = groundUnder(p.x, p.z, p.y - .3);
      if (p.y - gy < .8 || (i === pts.length - 1 && k === n)) continue; const po = new THREE.Mesh(HVG.box, HVM.trim); po.position.set(p.x, (gy + p.y) / 2, p.z); po.scale.set(.18, p.y - gy, .18); po.castShadow = true; S.root.add(po); } }
  const pulses = []; for (let k = 0; k < HIVE.pulses; k++) { const m = new THREE.Mesh(HVG.pulse, neon); S.root.add(m); pulses.push(m); }
  H.cond = { segs, L, pulses }; }
function conduitAt(C, s, out) { for (const g of C.segs) if (s <= g.s0 + g.len) return out.copy(g.a).lerp(g.b, (s - g.s0) / g.len); return out.copy(C.segs[C.segs.length - 1].b); }
function conduitTick(S, H, dt) { const C = H.cond; if (!C) return; const clear = S.bst === 'clear' || S.bst === 'open';
  if (!H.alive && !clear) { for (const m of C.pulses) m.visible = false; // dead: dark, spitting sparks
    if (Math.random() < dt * 2.2) { conduitAt(C, rand(0, C.L), _hv); for (let q = 0; q < 4; q++) spark(_hv, new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.15, .3), rand(.15, .3), q, [2.4, 1.6, .7], { drag: 3, rise: -8 }); } return; }
  for (let k = 0; k < C.pulses.length; k++) { const m = C.pulses[k]; m.visible = true; let s = (S.t * HIVE.pulseV + k * C.L / C.pulses.length) % C.L; if (clear) s = C.L - s; // live: in to the beacon; cleared: back out
    conduitAt(C, s, m.position); m.scale.setScalar(1 + .35 * Math.sin(S.t * 9 + k)); } }
function conduitLight(H, mat) { if (mat === HVM.hot && H.S.KV) mat = H.S.KV.neon; if (H.cond) for (const g of H.cond.segs) g.core.material = mat; if (H.cond) for (const m of H.cond.pulses) m.material = mat === HVM.friend ? HVM.pulseF : mat === HVM.dead ? HVM.pulse : mat; }
// ---- THE CENTRIFUGE BEACON (build 557; his: "a spinning CENTRIFUGE with multiple rings of different lengths, articulated, like the time-machine core,
// housing the POWER CRYSTAL. The spinning rings are a FORCE SHIELD: you shoot it and the bullets just whizz off. It has a base holding it up, and from the
// base, conduits jut out to the generators... Kill the hives and the central hub OPENS, so you can shoot through it, and it explodes dramatically in fire
// and you get the crystal"). Stand-in shapes, shared materials (painted metal + neon edges, no glow balls):
//  * THE BASE: the drum (a conduit PORT for each hub on its side, one STATUS LIGHT per hub on its rim: lit = that hub lives), a pedestal, the SPINDLE up
//    through the middle with a cradle under the crystal and a cap + spire over it.
//  * THE RINGS: four nested GIMBAL rings (HVC.ring radii), each turning on its own axis at its own speed inside the one around it (Y, then X, Z, Y) --
//    a painted band, a neon inner edge, bead carriages riding it. Four ARTICULATED ARMS (strut, elbow, strut) rise off the drum and hold the STATOR
//    (a flat outer ring in four arcs, one per arm) the outer ring turns in.
//  * SEALED (any hub lives): a shot that reaches the rings' sphere DEFLECTS -- ricochet sparks out along the surface + a ping, the ring neon flashes.
//  * OPENING (all hubs dead): the rings SPIN DOWN, settle flat and FOLD DOWN round the pedestal into a stacked collar; the arms swing out like petals,
//    each taking its stator arc. EXPOSED: the crystal core is open -- shoot it (HIVE.coreHp; it sparks and jolts). At 0 a FIRE EXPLOSION (the game's
//    explode at robot-death scale + two after-blasts, flames, debris, the spindle flung, a big shake); the crystal drops to hang over the drum: walk into it.
// Online: a guest's hits on the core go to the host as intents (hub index -1), the host's core death comes back as the hub-death event (11_net).
// (build 562, his: "three hives connected = THREE rings spinning, one per hive... every time you kill one hive, ONE of the rings STOPS. Those rings protect
// the core. It LAUNCHES you if you try to go into it; shoot it and the bullets ricochet. And a FORCE FIELD, shown only when you shoot it or try to explode
// it: hexagonal, like my girl's shield, invisible otherwise"): ONE RING PER HUB (its neon in that hub's kind colour, its conduit feeds it); a hub dies =
// its ring spins down, locks flat and folds onto the collar (a clunk, sparks, its status light dark), the others keep spinning -- 2 of 3 folded reads
// 'almost open'. The FIELD: a sphere at the ring radius, invisible, a HEX ripple from the impact point across it on any hit / blast / melee (her shield's
// look: fresnel rim + a spreading ring), dimmer with fewer rings spinning; walk / jump / jet into it = LAUNCHED back and up (a zap, a ripple, no damage).
const HVC = { kick: 13, kickUp: 9, cy: 4.8, pipeTop: 4.3, ring: [3.05, 2.55, 2.05, 1.55], spd: [1.1, 1.7, 2.4, 3.2], shield: 3.35, coreR: 1.05, arm: 2.85, stator: 3.5, fold: 1.6, foldT: 1.4, open: 3.3 };
HIVE.coreHp = 14; HIVE.portY = 1.1; HIVE.beaconR = 3.35;
const HVB = { field: new THREE.SphereGeometry(1, 40, 24),
  /* (build 571) THE SPAWN PIPE: the base's tube -- a thick neon-banded pipe on the drum, a heavy lip, a dark throat, an IRIS of four big petals */
  pipe: new THREE.CylinderGeometry(1.0, 1.15, HVC.pipeTop - 1.6, 16, 1, true).translate(0, (HVC.pipeTop + 1.6) / 2, 0), pipeLip: new THREE.TorusGeometry(1.08, .17, 8, 24).rotateX(Math.PI / 2).translate(0, HVC.pipeTop, 0),
  pipeThroat: new THREE.CircleGeometry(1.0, 20).rotateX(-Math.PI / 2).translate(0, HVC.pipeTop - .35, 0), pipeBand: new THREE.CylinderGeometry(1.1, 1.1, .12, 16, 1, true),
  pipeClamp: new THREE.BoxGeometry(.3, .5, .3), pipePetal: new THREE.BoxGeometry(1.0, .1, 1.05).translate(0, 0, .52), base: new THREE.CylinderGeometry(3.1, 3.5, 1.6, 16).translate(0, .8, 0), ped: new THREE.CylinderGeometry(1.25, 1.7, 1.2, 12).translate(0, 2.2, 0),
  pedBand: new THREE.CylinderGeometry(1.5, 1.5, .1, 12, 1, true).translate(0, 2.25, 0), spLo: new THREE.CylinderGeometry(.2, .26, HVC.cy - 1.45 - 2.8, 8).translate(0, (2.8 + HVC.cy - 1.45) / 2, 0),
  spHi: new THREE.CylinderGeometry(.18, .2, 2.4, 8).translate(0, HVC.cy + 1.45 + 1.2, 0), cradle: new THREE.CylinderGeometry(.55, .9, .35, 10).translate(0, HVC.cy - 1.3, 0),
  cap: new THREE.CylinderGeometry(.9, .55, .35, 10).translate(0, HVC.cy + 1.3, 0), spire: new THREE.ConeGeometry(.4, 1.6, 8).translate(0, HVC.cy + 3.4, 0),
  seg: new THREE.BoxGeometry(.55, .2, .2), port: new THREE.BoxGeometry(.7, .7, .5), bead: new THREE.BoxGeometry(.3, .3, .3),
  strutLo: new THREE.BoxGeometry(.22, 1, .22).translate(0, .5, 0), strutHi: new THREE.BoxGeometry(.18, 1, .18).translate(0, .5, 0), elbow: new THREE.BoxGeometry(.38, .38, .38),
  band: HVC.ring.map(r => new THREE.TorusGeometry(r, .13, 6, 44)), edge: HVC.ring.map(r => new THREE.TorusGeometry(r - .13, .04, 4, 44)),
  gem: (() => { const g = coreGemGeo(); g.scale(2.2, 2.6, 2.2); return g; })() };
{ const a = 1.25, g = new THREE.TorusGeometry(HVC.stator, .16, 6, 14, a).rotateX(-Math.PI / 2), m = a / 2; g.rotateY(-Math.atan2(Math.cos(m), -Math.sin(m))); HVB.arc = g; /* a quarter of the stator, centred on +Z */
  const e = new THREE.TorusGeometry(HVC.stator - .16, .045, 4, 14, a).rotateX(-Math.PI / 2); e.rotateY(-Math.atan2(Math.cos(m), -Math.sin(m))); HVB.arcEdge = e; }
const _hq = new THREE.Quaternion(), _hflat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
// the field's look: her shield's (04 SHIELD) -- a fresnel rim + a ring spreading from the hit direction -- on a HEX grid (cells in the sphere's lat / long)
const HIVEFIELD = { mat: new THREE.ShaderMaterial({ uniforms: { uT: { value: 9 }, uDir: { value: new THREE.Vector3(0, 0, 1) }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main() { vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uT; uniform vec3 uDir; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vL;
    float hexEdge(vec2 p) { p *= vec2(1., 1.1547); vec2 a = mod(p, vec2(1., 1.732)) - vec2(.5, .866), b = mod(p - vec2(.5, .866), vec2(1., 1.732)) - vec2(.5, .866);
      vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); float d = max(dot(g, vec2(.5, .866)), g.x); return smoothstep(.40, .47, d); }
    void main() { if (uK < .002) discard; float f = pow(max(0., 1. - abs(dot(normalize(vN), vV))), 1.6); float ang = acos(clamp(dot(vL, uDir), -1., 1.));
      float ring = exp(-pow(ang - uT * 6., 2.) * 10.) * exp(-uT * 4.), spot = exp(-ang * ang * 5.) * exp(-uT * 9.);
      vec2 uv = vec2(atan(vL.z, vL.x) * 3.5, asin(clamp(vL.y, -1., 1.)) * 7.); float hx = hexEdge(uv);
      vec3 c = vec3(.4, 1.6, 2.4) * (ring * (.35 + 1.4 * hx) + spot * (.6 + hx)) * uK * (.35 + .65 * f) + vec3(1.6, .5, 1.4) * f * hx * uK * .5 * exp(-uT * 3.);
      gl_FragColor = vec4(c, 1.); }` }) };
function hiveRipple(S, p, k = 1) { const U = S.fieldU; if (!U) return; U.uDir.value.subVectors(p, S.field.getWorldPosition(_hw)).normalize(); U.uT.value = 0;
  const live = S.rk.filter(R => R.st === 'spin').length; U.uK.value = (.35 + .65 * live / Math.max(1, S.rk.length)) * k; }
function hiveBeaconMake(S) { const R = S.root = new THREE.Group(), B = new THREE.Group(), n = S.hubs.length, c = S.c, cy = HVC.cy; scene.add(R); B.position.copy(c); R.add(B); S.bg = B;
  const mk = (geo, mat, par = B, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; par.add(m); return m; };
  if (FMF.on) hvFm('drum', B); else mk(HVB.base, HVM.metal); const KV = HVK[S.D.kind] || HVK.flyer; S.KV = KV;
  S.core = [mk(HVB.pipe, HVM.trim), mk(HVB.pipeLip, HVM.metal), mk(HVB.pipeThroat, HVM.cable, B, false)]; S.pipeNeon = [];
  for (const by of [2.1, 3.0, 3.85]) { const b = mk(HVB.pipeBand, KV.neon, B, false); b.position.y = by; S.core.push(b); S.pipeNeon.push(b); }
  for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2, cl = mk(HVB.pipeClamp, HVM.metal); cl.position.set(Math.sin(a) * 1.12, 1.85, Math.cos(a) * 1.12); cl.rotation.y = a; S.core.push(cl); }
  S.iris = []; for (let q = 0; q < 4; q++) { const h = new THREE.Group(); h.rotation.y = q * Math.PI / 2; h.position.y = HVC.pipeTop + .1; B.add(h); const hinge = new THREE.Group(); hinge.position.z = -1.04; h.add(hinge); S.core.push(mk(HVB.pipePetal, HVM.metal, hinge)); S.iris.push(hinge); }
  S.mouth = new THREE.Vector3(c.x, c.y + HVC.pipeTop + .5, c.z); S.home = Object.assign([c.x, c.z], { hive: true }); S.cd = HIVE.first; S.sp = 'idle'; S.spT = 0;
  S.segs = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, m = mk(HVB.seg, HVM.hot, B, false); m.position.set(Math.sin(a) * 2.95, 1.62, Math.cos(a) * 2.95); m.rotation.y = a; S.segs.push(m); }
  for (const H of S.hubs) { const a = Math.atan2(H.D.p[0] - c.x, H.D.p[2] - c.z), p = mk(HVB.port, HVM.metal); p.position.set(Math.sin(a) * (HIVE.beaconR - .15), HIVE.portY, Math.cos(a) * (HIVE.beaconR - .15)); p.rotation.y = a; }
  // the rings: one per hub (outermost = hub 0), each on its own pivot, spinning about an axis in its own plane (it sweeps the sphere), its neon its hub's colour
  S.rings = []; S.edges = []; S.rk = [];
  S.hubs.forEach((H, k) => { const r = HVC.ring[k] ?? HVC.ring[3], piv = new THREE.Group(); piv.position.y = cy; piv.rotation.set(.35 + k * .55, k * 1.1, 0); B.add(piv);
    const spin = new THREE.Group(); piv.add(spin); const ring = new THREE.Group(); spin.add(ring); const kk = Math.min(k, 3);
    mk(HVB.band[kk], HVM.trim, ring); const e = mk(HVB.edge[kk], H.KV.neon, ring, false); for (let q = 0; q < 3; q++) { const bd = mk(HVB.bead, HVM.metal, ring), t = q / 3 * Math.PI * 2 + k; bd.position.set(Math.cos(t) * r, Math.sin(t) * r, 0); }
    S.rings.push(ring); S.rk.push({ H, piv, spin, ring, edge: e, v: HVC.spd[kk] * (k % 2 ? -1 : 1), w: 1, st: H.alive ? 'spin' : 'folded', t: 0 }); });
  S.edges = []; /* the stator arcs' neon (below) */
  // THE FORCE FIELD: invisible; a hex ripple on a hit (her shield's language)
  S.fieldU = { uT: { value: 9 }, uDir: { value: new THREE.Vector3(0, 0, 1) }, uK: { value: 0 } };
  S.field = new THREE.Mesh(HVB.field, HIVEFIELD.mat.clone()); S.field.material.uniforms = S.fieldU; S.field.position.y = cy; S.field.scale.setScalar(HVC.shield); S.field.frustumCulled = false; B.add(S.field);
  // the arms: strut, elbow, strut, each holding an arc of the stator; pivots on the drum rim, swing out to open
  S.arms = []; for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * Math.PI * 2, A = new THREE.Group(); A.position.set(Math.sin(a) * HVC.arm, 1.6, Math.cos(a) * HVC.arm); A.rotation.y = a; B.add(A);
    const lo = mk(HVB.strutLo, HVM.metal, A); lo.scale.y = 2.1; lo.rotation.x = .42; const el = mk(HVB.elbow, HVM.trim, A); el.position.set(0, 2.1 * Math.cos(.42), 2.1 * Math.sin(.42));
    const hi = mk(HVB.strutHi, HVM.metal, A); hi.position.copy(el.position); const top = new THREE.Vector3(0, cy - 1.6, HVC.stator - HVC.arm); const d = top.clone().sub(el.position);
    hi.scale.y = d.length(); hi.rotation.x = Math.atan2(d.z, d.y);
    const arc = new THREE.Group(); arc.position.set(0, cy - 1.6, -HVC.arm); A.add(arc); mk(HVB.arc, HVM.trim, arc); S.edges.push(mk(HVB.arcEdge, HVM.hot, arc, false)); S.arms.push(A); }
  // the big wires: four heavy bundles off the drum's rim arching into the ground
  S.wires = []; for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2, s = Math.sin(a), co = Math.cos(a);
    const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 2.7, 1.5, co * 2.7), new THREE.Vector3(s * 4.2, 2.3, co * 4.2), new THREE.Vector3(s * 5.6, 1.1, co * 5.6), new THREE.Vector3(s * 6.2, -.2, co * 6.2)]);
    const tg = new THREE.TubeGeometry(cv, 16, .28, 7), tl = new THREE.TubeGeometry(cv, 16, .09, 5); tg.userData.own = tl.userData.own = 1; /* the sector's own: freed when its chunk unloads */
    mk(tg, HVM.cable); const ln = mk(tl, HVM.hot, B, false); ln.scale.setScalar(1.05); S.wires.push(ln); }
  S.gem = mk(HVB.gem, HVM.gem, B, false); S.gem.position.y = 3; S.gem.visible = false; S.gemShell = mk(HVB.gem, HVM.gemShell, S.gem, false); S.gemShell.scale.setScalar(1.35); /* the crystal sits in the pipe: seen when it blows */
  S.col = { min: new THREE.Vector3(c.x - 1.2, c.y, c.z - 1.2), max: new THREE.Vector3(c.x + 1.2, c.y + HVC.pipeTop, c.z + 1.2), surf: 'metal' }; STATIC.push(S.col); // the pipe
  S.colBase = { min: new THREE.Vector3(c.x - 3.1, c.y, c.z - 3.1), max: new THREE.Vector3(c.x + 3.1, c.y + 1.6, c.z + 3.1), surf: 'metal' }; STATIC.push(S.colBase);
  for (const H of S.hubs) conduitMake(S, H); try { hvRootMerge(S); } catch (e) { console.warn('hive conduit merge', e); } /* (1927) the conduits' sheaths / collars / pylons: one mesh per material */
  S.spin = 1; S.bst = 'sealed';
  S.B = { beacon: true, S, i: -1, alive: !S.M.open, hurt: (dmg, p) => beaconHurt(S, dmg, p) };
  S.beaconAt = (p, pad) => { const q = _hw.subVectors(p, c), rad = Math.hypot(q.x, q.z); if (q.y < 1.6 + pad && q.y > -pad && rad < 3.5 + pad) return S.B;
    if (S.bst === 'clear' || S.bst === 'open') return null; const d = Math.hypot(q.x, q.y - cy, q.z);
    if (S.bst === 'sealed') return d < HVC.shield + pad ? S.B : null;
    return d < HVC.coreR + .6 + pad || (rad < 1.7 + pad && q.y < cy + 3.4) ? S.B : null; }; /* (build 568) exposed: the crystal, the pedestal, the spindle (and the drum, above) all take the hit */
  S.beaconBlast = (p, R) => beaconBlastAt(S, p, R);
  S.onHubDead = H => { conduitLight(H, HVM.dead); hiveSegs(S); };
  S.onHubBack = H => { conduitLight(H, HVM.hot); hiveSegs(S); };
  S.tick = dt => beaconTick(S, dt);
  for (const H of S.hubs) if (!H.alive) conduitLight(H, HVM.dead); hiveSegs(S);
  try { const m0 = S.segs[0].material; S.segs[0].material = HVM.friend; warmObj(R); S.segs[0].material = m0; } catch (e) {} // compile everything it will show, now
  if (S.M.open) beaconOpened(S, true); else if (S.hubs.every(H => !H.alive)) { beaconFold(S, 1); S.bst = 'exposed'; S.coreHp = HIVE.coreHp; } }
// a blast that reaches the field ripples it where it touched
function beaconBlastAt(S, p, R) { if (S.bst === 'exposed') { /* (build 568, his: 'a grenade just bounces off') a blast near the opened beacon -- the crystal, the column, the drum -- hurts the core */
    const q = _hv.subVectors(p, S.c), cy = Math.max(0, Math.min(HVC.cy, q.y)), d = Math.hypot(q.x, q.y - cy, q.z); if (d < R + 2.2) beaconHurt(S, 6, p.clone()); return; }
  if (S.bst !== 'sealed') return; const ctr = S.field.getWorldPosition(_hw), d = p.distanceTo(ctr); if (d < HVC.shield + R && d > HVC.shield * .5) { hiveRipple(S, p, 1.4); sfxSet('ping', .4, .9, 1.1); } }
function hiveSegs(S) { const clear = S.bst === 'open' || S.bst === 'clear'; S.hubs.forEach((H, k) => { S.segs[k].material = clear ? HVM.friend : H.alive ? HVM.hot : HVM.dead; }); }
// the arms swing out (u 0..1) once every ring is down
function beaconFold(S, u) { const e = u * u * (3 - 2 * u); for (const A of S.arms) A.rotation.x = e * .95; if (u >= 1) for (const R of S.rk) if (R.st !== 'folded') ringFoldNow(S, R); }
// one ring's life: spin -> (its hub died) spin down -> fold onto the collar, stacked by its index
function ringFoldNow(S, R) { if (!R.fq) { S.bg.attach(R.ring); R.fq = R.ring.quaternion.clone(); R.fp = R.ring.position.clone(); } R.ring.quaternion.copy(_hflat); R.ring.position.set(0, 2.95 + S.rk.indexOf(R) * .17, 0); R.st = 'folded'; R.w = 0; R.edge.material = HVM.dead; }
function hiveRingTick(S, R, dt) {
  if (R.st === 'spin') { R.spin.rotation.x += R.v * dt; R.edge.material = S.pingT > 0 ? HVM.flash : R.H.KV.neon; if (!R.H.alive) { R.st = 'down'; R.t = 0; sfxSet('whoosh', .3, .5, .6); } return; }
  if (R.st === 'down') { R.t += dt; R.w = Math.exp(-R.t * 2.2); R.spin.rotation.x += R.v * R.w * dt; R.edge.material = (R.t * 8) % 1 < .5 ? HVM.flash : HVM.dead;
    if (R.t > 1.1) { if (!R.fq) { S.bg.attach(R.ring); R.fq = R.ring.quaternion.clone(); R.fp = R.ring.position.clone(); } R.st = 'fold'; R.t = 0; } return; }
  if (R.st === 'fold') { R.t += dt; const u = Math.min(1, R.t / .8), e = u * u * (3 - 2 * u); R.ring.quaternion.slerpQuaternions(R.fq, _hflat, e); R.ring.position.lerpVectors(R.fp, _hv.set(0, 2.95 + S.rk.indexOf(R) * .17, 0), e);
    if (u >= 1) { R.st = 'folded'; R.edge.material = HVM.dead; sfxSet('clang', .55, .7, .85); sfxSet('imp_metal', .5, .6, .7); shk('misc', .18); R.ring.getWorldPosition(_hv);
      for (let q = 0; q < 16; q++) spark(_hv.clone().add(new THREE.Vector3(rand(-2.5, 2.5), 0, rand(-2.5, 2.5))), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.3, .5), rand(.25, .45), 8 + (q % 4), [2.6, 1.6, .6], { drag: 2.5 }); } } }
function beaconHurt(S, dmg, p) { const c = S.c, q = _hv.subVectors(p, c);
  if (S.bst !== 'exposed' && q.y < 1.6 && Math.hypot(q.x, q.z) < 3.6) { for (let k = 0; k < 3; k++) spark(p, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.15, .3), rand(.2, .35), k, [2, 1.3, .5], { drag: 3 }); sfxSet('imp_metal', .3, .8, 1); return; } // the drum rings as metal
  if (S.bst === 'sealed') { // the FORCE SHIELD: it whizzes off -- sparks out along the sphere, a ping, the ring neon flashes
    const n = _hw.set(q.x, q.y - HVC.cy, q.z).normalize();
    for (let k = 0; k < 7; k++) { const t = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).cross(n).multiplyScalar(rand(3, 7)); spark(p, t.addScaledVector(n, rand(4, 9)), rand(.15, .3), rand(.2, .4), k % 4, [2.6, 2.4, 2.8], { drag: 2.5 }); }
    if (!sfxSet('ping', .4, 1.3, 1.7)) sfxSet('imp_metal', .3, 1.4, 1.6); if (Math.random() < .3) sfxSet('whoosh', .15, 1.8, 2.1); S.pingT = .12; hiveRipple(S, p); return; }
  if (S.bst !== 'exposed') return;
  for (let k = 0; k < 6; k++) spark(p, new THREE.Vector3(rand(-4, 4), rand(0, 5), rand(-4, 4)), rand(.25, .45), rand(.3, .5), 8 + (k % 4), facE([.8, 2.6, 2.6]), { drag: 2.5 });
  S.gemJolt = .18; S.coreFlash = .1; sfxSet('imp_metal', .45, .8, 1); sfxSet('clang', .25, 1.2, 1.4); _hw.copy(p); for (let k = 0; k < 4; k++) spark(_hw, new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.2, .35), rand(.4, .7), k, [2.6, 2.6, 2.8], { drag: 3 });
  if (NET.coop && netCoopHive(S.B, dmg, p)) return; /* ONLINE CO-OP: the host's core (11_net) */
  S.coreHp -= dmg; if (S.coreHp <= 0 && S.B.alive) hubDie(S.B); }
function beaconTick(S, dt) { for (const H of S.hubs) conduitTick(S, H, dt);
  const live = S.hubs.filter(H => H.alive).length; if (S.pingT > 0) S.pingT -= dt;
  for (const R of S.rk) hiveRingTick(S, R, dt);
  const spinning = S.rk.filter(R => R.st !== 'folded').length;
  if (S.bst === 'sealed' && spinning === 0) { S.bst = 'opening'; S.ot = 0; sfxSet('rumble', .7, .8, .9); flyBeep(S.c, 260, .15); }
  // the field: the ripple runs out; she walks / jumps / jets into it = LAUNCHED back and up (a zap, a ripple, no damage)
  { const U = S.fieldU; U.uT.value += dt; if (U.uT.value > 1) U.uK.value = 0; S.kbT = Math.max(0, (S.kbT || 0) - dt);
    if (S.bst === 'sealed' && S.kbT <= 0) { const P = player, ctr = S.field.getWorldPosition(_hw), q = _hv.set(P.pos.x - ctr.x, P.pos.y + .9 - ctr.y, P.pos.z - ctr.z), d = q.length();
      const onDrum = P.pos.y > S.c.y + 1.3 && Math.hypot(P.pos.x - S.c.x, P.pos.z - S.c.z) < 3.4; /* up on the drum = touching it */
      if ((d < HVC.shield + .45 || onDrum) && d > .01) { q.multiplyScalar(1 / d); hiveRipple(S, ctr.clone().addScaledVector(q, HVC.shield), 1.3); S.kbT = .5;
        P.vel.set(q.x * HVC.kick, Math.max(HVC.kickUp, q.y * HVC.kick + HVC.kickUp * .6), q.z * HVC.kick); P.pos.addScaledVector(q, .15); P.grounded = false; P.air = Math.max(P.air || 0, .01);
        if (LASERFIX.on) sfxSet('mhit', .5, .8, .9); else if (!sfxSet('plasmaHit', .55, 1.2, 1.4)) sfxSet('imp_metal', .5, 1.5, 1.7); sfxSet('whoosh', .4, 1.3, 1.5); shk('misc', .2); haptic(30);
        const at = ctr.clone().addScaledVector(q, HVC.shield); for (let k = 0; k < 14; k++) spark(at, q.clone().multiplyScalar(rand(3, 8)).add(new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3))), rand(.2, .4), rand(.25, .45), k % 4, facE([.6, 2.2, 2.8]), { drag: 3 }); } } }
  if (S.bst === 'opening') { S.ot += dt;
    beaconFold(S, Math.min(1, S.ot / HVC.foldT)); if (!S.clank && S.ot > HVC.foldT * .8) { S.clank = 1; sfxSet('clang', .6, .6, .7); shk('misc', .25); }
    if (S.ot > HVC.foldT + .3) { S.bst = 'exposed'; S.coreHp = HIVE.coreHp; nestFlip(S); sfxSet('powerup', .45, .55, .6); for (let q = 0; q < 16; q++) spark(S.gem.getWorldPosition(_hv), new THREE.Vector3(rand(-4, 4), rand(-2, 4), rand(-4, 4)), rand(.4, .7), rand(.3, .5), 8 + (q % 4), facE([.8, 2.6, 2.6]), { drag: 2 }); } }
  const edgeMat = S.bst === 'open' || S.bst === 'clear' ? HVM.friend : S.pingT > 0 ? HVM.flash : S.bst === 'exposed' ? HVM.dead : HVM.hot; for (const e of S.edges) e.material = edgeMat;
  if (false) { const g = S.gem; g.rotation.y += dt * (S.bst === 'exposed' ? 2.2 : .8); S.gemJolt = Math.max(0, (S.gemJolt || 0) - dt);
    g.position.set(rand(-1, 1) * S.gemJolt * .6, HVC.cy + Math.sin(S.t * 2) * .06, rand(-1, 1) * S.gemJolt * .6); S.gemShell.scale.setScalar(1.35 + .12 * Math.sin(S.t * (S.bst === 'exposed' ? 9 : 3))); }
  if (S.coreFlash > 0) S.coreFlash -= dt; if (!S.blown) for (const b of S.pipeNeon) b.material = S.coreFlash > 0 || (S.sp === 'open' && (S.spT * 10) % 1 < .5) ? HVM.flash : S.KV.neon;
  if (!S.blown) baseSpawnTick(S, dt); nestCue(S, dt); /* (build 763) the nest's SHOOT-ME cue, the jammed lid, the grenade holes */
  hiveCoreBar(S);
  if (S.fireT > 0) { S.fireT -= dt; const k = S.fireT / 4; for (let q = 0; q < 3; q++) if (Math.random() < k) fireEmit(S.c.x + rand(-1.6, 1.6), S.c.y + 1.6, S.c.z + rand(-1.6, 1.6), 1 + k); }
  if (S.bst === 'open' && S.gem.visible) crystalTick(S, dt); }
// the core goes: a FIRE EXPLOSION, the spindle and caps flung, the crystal drops to hang over the drum
function coreBlow(S) { if (S.style === 'walker') return walkerBlow(S); if (S.blown) return; S.blown = true; if (typeof jigCue === 'function') jigCue('core'); S.B.alive = false; S.M.open = true; const c = S.c, mid = c.clone().setY(c.y + 3);
  for (const m of S.core) hiveShatter(m, mid, 1.6); /* (build 587) the pipe shatters into many pieces */
  explode(mid, 4.5, 1.8, .5, false, 'boom', 'robot');
  setTimeout(() => explode(mid.clone().add(new THREE.Vector3(rand(-1.5, 1.5), rand(-1, 1), rand(-1.5, 1.5))), 3, 1.2, .3, false), 220);
  setTimeout(() => explode(c.clone().add(new THREE.Vector3(rand(-2, 2), 2, rand(-2, 2))), 3, 1.1, .3, false), 480);
  for (let q = 0; q < 40; q++) fireEmit(mid.x + rand(-1.5, 1.5), mid.y + rand(-2.5, 1.5), mid.z + rand(-1.5, 1.5), rand(1.4, 2.2));
  for (let q = 0; q < 30; q++) { const a = rand(0, 6.28); spawnDebris(c.x + Math.sin(a) * 1.5, c.y + rand(2, 7), c.z + Math.cos(a) * 1.5, Math.sin(a) * rand(4, 10), rand(3, 9), Math.cos(a) * rand(4, 10), q % 3 ? 0x2a2833 : 0x5b5866, rand(.2, .5), rand(3, 6), 10); }
  for (let q = 0; q < 40; q++) spark(mid, new THREE.Vector3(rand(-9, 9), rand(0, 10), rand(-9, 9)), rand(.5, .9), rand(.4, .8), 8 + Math.floor(rand(0, 4)), q % 2 ? [2.6, 1.2, .4] : facE([.7, 2.6, 2.4]), { drag: 1.5, rise: -5 });
  flash.color.setHex(0xff8030); flash.position.copy(mid); flash.intensity = 120; shk('big', 1); haptic(70); sfxSet('crash', .7, .8, .9); sfxSet('imp_metal', .8, .5, .6);
  S.fireT = 4; beaconOpened(S); S.gem.position.set(0, 2.4, 0); S.gemT = 0; hiveLootBurst(c.clone().setY(c.y + 2)); } /* (build 654) loot with the crystal */
function beaconOpened(S, quiet) { S.bst = S.M.taken ? 'clear' : 'open'; S.blown = true; S.B.alive = false; if (quiet) beaconFold(S, 1); S.fieldU.uK.value = 0; for (const R of S.rk) R.edge.material = HVM.friend;
  for (const m of S.core) m.visible = false; for (const w of S.wires) w.material = HVM.friend; for (const H of S.hubs) conduitLight(H, HVM.friend); hiveSegs(S);
  S.col.max.y = S.c.y + 1.6; S.gem.visible = !S.M.taken; if (quiet) S.gem.position.set(0, 3.1, 0); }
// ---- THE POWER CRYSTAL: it rises out of the core and hangs over the drum (she climbs the drum and walks into it); taking it = a HOLD-UP
// BEAT (the game's hit-stop, long: the world freezes), the crystal lifts over her head, a jingle, then it bursts into her as power
function crystalTick(S, dt) { const g = S.gem, c = S.c, P = player; S.gemT += dt;
  if (!S.takeT0) { g.position.y = damp(g.position.y, 3.1 + Math.sin(S.gemT * 1.8) * .18, 2, dt); g.rotation.y += dt * 1.4; S.gemShell.rotation.y -= dt * 2.6; S.gemShell.scale.setScalar(1.35 + .1 * Math.sin(S.gemT * 5));
    if (Math.random() < .5) { const a = rand(0, 6.28); g.getWorldPosition(_hv); spark(_hv.clone().add(new THREE.Vector3(Math.cos(a) * 1.1, rand(-1.4, 1.4), Math.sin(a) * 1.1)), new THREE.Vector3(-Math.sin(a), rand(.5, 1.5), Math.cos(a)), rand(.6, 1), rand(.25, .45), Math.floor(rand(0, 4)), [.8, 2.4, 2.6], { drag: .5, tw: 20 }); }
    g.getWorldPosition(_hv); if (_hv.distanceTo(_hw.set(P.pos.x, P.pos.y + 1.1, P.pos.z)) < HIVE.take) crystalTake(S);
    return; }
  // taken: it hangs over her head for the beat (real time: the hit-stop slows the game), then bursts into her
  const rt = (performance.now() - S.takeT0) / 1000; S.bg.worldToLocal(g.position.set(P.pos.x, P.pos.y + 2.5 + Math.min(rt, .3), P.pos.z)); g.rotation.y += dt * 12 + .05; g.scale.setScalar(.55 + .1 * Math.sin(rt * 20));
  if (rt > 1.1) { g.visible = false; S.bst = 'clear'; g.getWorldPosition(_hv); powerBurst(_hv.clone(), HIVE.power.crystal);
    for (let q = 0; q < 36; q++) spark(_hv, new THREE.Vector3(rand(-6, 6), rand(-2, 7), rand(-6, 6)), rand(.5, .9), rand(.35, .7), 8 + Math.floor(rand(0, 4)), [.8, 2.6, 2.6], { drag: 2, rise: -5 });
    if (!sfxSet('powerup', .9, .95, 1)) sfxPickup(); shk('misc', .3); hiveToast('POWER CRYSTAL', 'SECTOR CLEARED'); } }
function crystalTake(S) { S.takeT0 = performance.now(); S.M.taken = true; netCrystalOut(S); /* ONLINE CO-OP: the whole room's sector is cleared (11_net) */ HST.t = Math.max(HST.t, .9); haptic(50); hiveJingle(); shk('misc', .2);
  S.gem.getWorldPosition(_hv); for (let q = 0; q < 6; q++) spark(_hv, new THREE.Vector3(0, 0, 0), .5, 2 + q * .5, q % 4, [1, 2.4, 2.6], { spin: 0 }); }
function hiveJingle() { if (!AC) return; sfxSet('jingle', .75, .98, 1.02); sfxSet('powerup', .6, 1.25, 1.3); } /* (build 331) a recorded fanfare (was a synth arpeggio + chord) */
/* THE BANNERS (his, 760: "these words that come on screen, I think they're a little big... maybe make custom images for each of them... one that says
   DESTROYED, and whatever ones we need"): the centre announcements are one short WORD (bold) with a small line above it ("WALKER BASE" / DESTROYED) and
   the small subtitle under, high on the screen, at BANNER.k of the base size (default .55; perf slider BANNER SIZE %, santa.bannerk). Each WORD can be an
   IMAGE: images/ui/banner_<word>.webp (transparent background), used when it exists, the text otherwise. BANNER.words lists every word the game shows. */
const BANNER = { k: (() => { try { const v = parseFloat(localStorage.getItem('santa.bannerk')); return v >= .3 && v <= 1.5 ? v : .55; } catch (e) { return .55; } })(), img: {},
  words: ['DESTROYED', 'DOWN', 'DIRECT HIT', 'CRYSTAL', 'TREASURE', 'KO', 'READY', 'GO'],
  msg: { 'TOY FACTORY DESTROYED': ['TOY FACTORY', 'DESTROYED'], 'BAUBLE NEST DOWN': ['BAUBLE NEST', 'DOWN'], 'POWER CRYSTAL': ['POWER', 'CRYSTAL'], 'DIRECT HIT': ['', 'DIRECT HIT'], 'TREASURE': ['', 'TREASURE'] } };
const bannerSlug = w => String(w).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
function bannerImg(word) { const s = bannerSlug(word); if (!s) return null; if (BANNER.img[s] === undefined) { BANNER.img[s] = null; const im = new Image(); im.onload = () => { BANNER.img[s] = im.src; }; im.onerror = () => { BANNER.img[s] = false; }; im.src = './images/ui/banner_' + s + '.webp?v=' + BUILD; } return BANNER.img[s] || null; }
setTimeout(() => { for (const w of BANNER.words) bannerImg(w); }, 0);
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const box = document.createElement('label'); Object.assign(box.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif' });
  const t = document.createElement('span'), i = document.createElement('input'); i.type = 'range'; i.min = 30; i.max = 150; i.step = 5; i.value = Math.round(BANNER.k * 100); const lbl = () => t.textContent = 'BANNER SIZE ' + i.value + '%'; lbl();
  i.addEventListener('input', () => { BANNER.k = i.value / 100; lbl(); try { localStorage.setItem('santa.bannerk', BANNER.k); } catch (e) {} hiveToast('TOY FACTORY DESTROYED', 'IT MAKES NO MORE'); });
  box.append(t, i); row.appendChild(box); }, 0);
function hiveToast(a, b) { if (/DESTROYED|NEST DOWN|CRYSTAL/.test(a) && typeof jigCue === 'function') jigCue(a); if (typeof hudPulse === 'function') hudPulse('big'); /* (785) a wave across the top HUD */ /* (769) a big kill: her VICTORY JIG (08 JIG) */ if (!/HOST/.test(a)) return; /* no helper text (see tipToast, 05zz_chimtip); only the online host notes stay */ let el = HIVE.toastEl; if (!el) { el = HIVE.toastEl = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 15%);transform:translate(-50%,0) scale(.9);z-index:21;pointer-events:none;text-align:center;opacity:0;transition:opacity .25s,transform .25s;color:#9ffcf0;white-space:nowrap';
    document.body.appendChild(el); }
  const [pre, word] = BANNER.msg[a] || ['', a], k = BANNER.k, img = bannerImg(word), sh = 'text-shadow:0 0 10px #20e0d0,0 0 22px #1a8aff,0 2px 3px #000';
  el.innerHTML = (pre ? `<div style="font:900 ${Math.max(9, Math.round(20 * k))}px/1.1 system-ui,sans-serif;letter-spacing:.22em;opacity:.9;${sh}">${pre}</div>` : '')
    + (img ? `<img src="${img}" alt="${word}" style="display:block;margin:2px auto 0;height:${Math.round(64 * k)}px;width:auto">` : `<div style="font:900 ${Math.round(48 * k)}px/1.05 system-ui,sans-serif;letter-spacing:.12em;${sh}">${word}</div>`)
    + (b ? `<div style="font:800 ${Math.max(9, Math.round(22 * k))}px/1.2 system-ui,sans-serif;letter-spacing:.3em;color:#ff9ad8;text-shadow:0 0 8px #ff2aa8,0 1px 2px #000;margin-top:${Math.round(6 * k)}px">${b}</div>` : '');
  el.style.opacity = 1; el.style.transform = 'translate(-50%,0) scale(1)'; clearTimeout(HIVE.toastT); HIVE.toastT = setTimeout(() => { el.style.opacity = 0; el.style.transform = 'translate(-50%,0) scale(.9)'; }, 2600); }
// ---- (build 328) HIVES ON THE CUBE (his: "you can't stop them because you can't kill them -- you kill them and they're still there. I thought we were
// gonna have bases and you destroy the bases"): the cube's wasps come ONLY from its hives (the world's wasp swarms are not spawned in the cube zone).
// Two hives, each on its own face (the top, where she lands, and a side), on a clear patch of the face (no blocks in its footprint, away from her
// landing spot), 1.4x size so they read from across the face, neon (HDR) so they glow at night. Shoot / slash / blast a hive: it breaks the usual way
// and its wasps never come back; kill the ones left and the cube goes quiet. A dead hive grows back after HIVE.regen s (out of her sight), and all
// of them on a level restart (cubeZoneBuild -> hiveCubeRegrow).
HIVE.regen = 240;
const HIVECUBE = { faces: [2, 4], spots: [[-10, 12], [12, -12], [10, 10], [-12, -10], [0, 14], [14, 0], [-14, 0], [0, -14]], k: 1.4 };
function hiveCube() { const hubs = [], land = CZ.c.clone().add(new THREE.Vector3(-4, CZ.h, 2)), W = new THREE.Vector3(), Q = new THREE.Vector3();
  for (const f of HIVECUBE.faces) { const F = CZFR[f];
    for (const [x, z] of HIVECUBE.spots) { czWorld(F, x, 0, z, W); if (W.distanceTo(land) < 10) continue; let ok = true;
      for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2 && ok; b++) for (let h = .25; h < 4; h += .5) if (cellAt(...czWorld(F, x + a, h, z + b, Q).toArray())) { ok = false; break; }
      if (ok) { hubs.push({ p: W.toArray(), up: F.n.toArray(), kind: 'wasp', k: HIVECUBE.k }); break; } } }
  const S = hiveBuild({ id: 'cube', beacon: CZ.c.toArray(), hubs, regen: HIVE.regen, noBeacon: true }); console.log('[hive] cube hives', hubs.length);
  if (!WASPGLB && !HIVE.wLoad) { HIVE.wLoad = 1; toyFlier('wasp', g => { if (!WASPGLB) WASPGLB = g; }); } /* the model loads now, not at the first launch */ return S; }
function hiveCubeRegrow() { for (const S of HIVE.live) if (S.D.id === 'cube') for (const H of S.hubs) if (!H.alive) hubRevive(H); }

// ================================================================ HIVE SECTORS IN THE WORLD (build 553)
// (his: "in the procedural world the enemies are ENDLESS -- I clear an area, more come, forever. The way I want it: enemies come from HIVES... a system has
// some number of them, around a central hub... once destroyed, the enemies it was making DON'T COME ANYMORE"). So:
//  * NO ENDLESS SPAWNS (HIVE.endless = false): nothing respawns on a timer any more -- the world's golems, the robot, the kasas, the wasp swarms, the
//    bomber flyers (04 / 04b guard their respawn with it). A chunk's own golems are remembered by id (HIVE.gone): killed = never generated again.
//  * SECTORS: a generated chunk (HIVE.chunkP of them, its own seeded roll so the rest of the chunk is unchanged) gets a sector -- the beacon on a clear
//    patch of ground, 1-4 hubs round it 8-14 m out, each on whatever is there: a roof (a mega / city block top, if it is flat and open above), a
//    platform, or the street; conduits route to the beacon. Per hub a KIND: flyer (most), wasp, golem (ground hubs only: golems walk out of its foot).
//    Its id is the chunk's ('c<cx>,<cz>'), so HIVE.mem keeps it: a dead hub stays dead, a cleared sector stays cleared, across unload / reload.
//  * ONLINE: the same seeded roll on every phone = the same sectors, hub ids line up; the host's hubs spawn (11_net routes hits / deaths).
HIVE.endless = false; HIVE.gone = new Set(); HIVE.chunkP = .38;
const HIVEW = { kinds: [['flyer', .45], ['wasp', .2], ['golem', .35]], /* (build 748) more spider bases */ hubs: [1, 2, 3, 3, 4, 4], r: [10, 12, 8, 14], edge: 15, clearR: 4.5, clearH: 9 };
function hiveTop(x, z) { // the highest surface at (x, z): the static tops and the block cells (a roof); y of the top
  let top = groundUnder(x, z, 80); for (let j = Math.floor(60 / CELL); j >= 0; j--) if (cellAt(x, j * CELL + CELL / 2, z)) { top = Math.max(top, (j + 1) * CELL); break; } return top; }
function hiveClear(x, y0, z, r, h) { // nothing solid in a box round (x, z) from y0 + .25 to y0 + h: blocks, statics, barrels
  for (let a = -r; a <= r; a += 1) for (let b = -r; b <= r; b += 1) for (let y = y0 + .25; y < y0 + h; y += .5) if (cellAt(x + a, y, z + b)) return false;
  for (const B of STATIC) if (B.max.x > x - r && B.min.x < x + r && B.max.z > z - r && B.min.z < z + r && B.max.y > y0 + .2 && B.min.y < y0 + h) return false;
  for (const B of barrels) if (B.alive && Math.hypot(B.pos.x - x, B.pos.z - z) < r) return false;
  return true; }
function hiveChunk(ch) { if (typeof CZ !== 'undefined' && CZ.on) return; if (NOROB.on) return; /* NO ROBOTS: no hives */ const R = rng(ch.cx, ch.cz, 553), cs = CH.size, cx = ch.cx * cs, cz = ch.cz * cs;
  const roll = R(); if (quietAt(cx, cz)) return; let spiderOnly = false; /* (build 748, his: 'we need MORE of their bases around') a chunk without a sector can roll a SPIDER BASE on its own */
  if (typeof LMG !== 'undefined' && LMG.on && lmIs(ch.cx, ch.cz)) { /* (1943) LANDMARK GRID: this cell's set piece (always one); (1966) every other chunk rolls as before -- 1945 stopped those and the city lost ~9 in 10 of its bases */ }
  else if (roll > HIVE.chunkP) { if (roll < HIVE.chunkP + SPB.extra * SPB.bases) spiderOnly = true; else return; }
  // the beacon: the first clear patch of ground near the middle
  let bx = null, bz = 0; const offs = []; for (const a of [-8, -4, 0, 4, 8]) for (const b of [-8, -4, 0, 4, 8]) offs.push([a, b]); offs.sort(() => R() - .5);
  for (const [a, b] of offs) { const x = cx + a, z = cz + b; if (hiveTop(x, z) > .3) continue; if (hiveClear(x, 0, z, HIVEW.clearR, HIVEW.clearH)) { bx = x; bz = z; break; } }
  if (bx === null) return;
  const n = pickOf(R, HIVEW.hubs), a0 = R() * 6.283, hubs = [];
  for (let k = 0; k < n; k++) { const a = a0 + k * 6.283 / n + (R() - .5) * .5;
    for (const r of HIVEW.r) { const x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r; if (Math.abs(x - cx) > HIVEW.edge || Math.abs(z - cz) > HIVEW.edge) continue;
      const y = hiveTop(x, z); let flat = true; for (const [p, q] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) if (Math.abs(hiveTop(x + p, z + q) - y) > .3) { flat = false; break; }
      if (!flat || !hiveClear(x, y, z, 1.2, 3.4)) continue;
      // the conduit leaves a roof at its edge: how far out (toward the beacon) the surface stays this high
      const ux = (bx - x) / r, uz = (bz - z) / r; let out = 1.4; if (y > .3) { let d = 1; while (d < 12 && hiveTop(x + ux * d, z + uz * d) > y - .4) d += .5; out = Math.max(1.4, d - .9 + .6); }
      hubs.push({ p: [x, y, z], gen: 1, out }); break; } }
  let kind = 'flyer'; { const DD = distR(ch.cx, ch.cz); const W = HIVEW.kinds.map(([kk, w]) => [kk, (kk === 'golem' ? w * SPB.bases : w) * (DD.hive ? DD.hive[kk] ?? 1 : 1)]);   /* (2002) the district's spawn mix */ let u = R() * W.reduce((a, b) => a + b[1], 0); for (const [kk, w] of W) { if ((u -= w) <= 0) { kind = kk; break; } } } if (spiderOnly) kind = 'golem'; { const DD = distR(ch.cx, ch.cz); if (DD.lm && lmIs(ch.cx, ch.cz)) kind = DD.lm; } /* (2002) a district's LANDMARK kind (FLYER NEST: a flyer base) */
  if (!hubs.length && kind !== 'golem') return; /* (build 748) a spider base needs no generators */ /* (build 571) the BASE's kind: what its pipe spawns */
  for (const h of hubs) h.kind = kind; /* its generators wear its colour */
  for (const h of hubs) if (h.p[1] < .3 && R() < .5 && hiveClear(h.p[0], 0, h.p[2], HBUR.n * CELL + .4, 3)) { h.buried = 1; h.turns = 1 + Math.floor(R() * 3); h.via = hiveBuriedVia(R, h.p, new THREE.Vector3(bx, 0, bz), h.turns); } /* (build 577) half the ground ones BURIED under a false floor */
  if (kind === 'flyer') { ch.hive = hiveBuild({ id: 'c' + ch.cx + ',' + ch.cz, kind, style: 'flyerbase', beacon: [bx, 0, bz], hubs: [], chunk: 1 }); return; } /* (build 580) flyers come from a FLYER BASE in the air */
  if (kind === 'golem') { ch.hive = hiveBuild({ id: 'c' + ch.cx + ',' + ch.cz, kind, style: 'walker', face: Math.floor(R() * 4) * Math.PI / 2, beacon: [bx, 0, bz], hubs: [], chunk: ch.cx + ',' + ch.cz }); return; } /* (build 575) walkers come from a WALKER BASE: no generators */
  const S = hiveBuild({ id: 'c' + ch.cx + ',' + ch.cz, kind, beacon: [bx, 0, bz], hubs, chunk: ch.cx + ',' + ch.cz }); ch.hive = S; }
function hiveChunkUnload(ch) { const S = ch.hive; if (!S) return; ch.hive = null; try { secUnhost(S); } catch (e) {} if (S.cache) { scene.remove(S.cache); S.cache = null; } const i = HIVE.live.indexOf(S); if (i >= 0) HIVE.live.splice(i, 1);
  for (const H of S.hubs) { scene.remove(H.g); if (H.mg) { for (const M of H.mg) M.geometry.dispose(); H.mg = null; } /* (1927) its merged parts */ const j = STATIC.indexOf(H.col); if (j >= 0) STATIC.splice(j, 1); }
  if (S.plinth) scene.remove(S.plinth.g); for (const b of [S.col, S.colBase, S.doorCol, ...(S.cols || []), ...(S.plinth ? S.plinth.cols : [])]) { if (!b) continue; const j = STATIC.indexOf(b); if (j >= 0) STATIC.splice(j, 1); }
  if (S.root) { scene.remove(S.root); S.root.traverse(o => { if (o.skeleton) o.skeleton.dispose(); if (o.geometry && o.geometry.userData.own) o.geometry.dispose(); }); } }
function hiveNear() { let best = null, bd = 1e9; for (const S of HIVE.live) { const d = S.c.distanceTo(player.pos); if (d < bd) { bd = d; best = S; } } return best; }

// (build 568) THE CORE'S HP: a bar under the power readout while an exposed core is within 30 m -- so every hit visibly lands
function hiveCoreBar(S) { let el = HIVE.coreEl; const cub = S.style === 'cubehive', show = (S.bst === 'exposed' || (S.style === 'walker' && !S.blown && S.door > .3) || (S.style === 'flyerbase' && !S.blown && !S.falling) || (cub && !S.blown)) && S.c.distanceTo(player.pos) < (S.style === 'flyerbase' ? 32 : cub ? CHV.B.h + 26 : 30);
  if (!el) { if (!show) return; el = HIVE.coreEl = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 64px);transform:translateX(-50%);z-index:21;pointer-events:none;text-align:center;font:800 11px/1 system-ui,sans-serif;letter-spacing:.2em;color:#9ffcf0;text-shadow:0 0 6px #20e0c8,0 1px 2px #000';
    el.innerHTML = 'POWER CORE<div style="margin-top:4px;width:180px;height:8px;border-radius:4px;background:rgba(0,0,0,.55);box-shadow:0 0 6px #20e0c8;overflow:hidden"><div style="height:100%;width:100%;background:linear-gradient(90deg,#ff3ab0,#36f4ff);transition:width .12s"></div></div>'; document.body.appendChild(el); }
  if (show) HIVE.coreBarS = S; else if (HIVE.coreBarS !== S) return; else HIVE.coreBarS = null;
  el.style.display = show ? 'block' : 'none'; if (!show) return;
  /* (build 703, his: the THRUSTERS banner 'overlaps the minimap and the health / power / volts bars'): placed every frame BELOW whatever top HUD element shares its
     column (the stack, the minimap + its frame, MENU, BUILD, the FPS chip, the folded pills) -- measured, so it clears them in portrait and landscape */
  { const r0 = el.getBoundingClientRect(), x0 = innerWidth / 2 - Math.max(110, r0.width / 2) - 6, x1 = innerWidth / 2 + Math.max(110, r0.width / 2) + 6; let y = 0;
    for (const id of ['hudstack', 'minimap', 'mapframe', 'mappill', 'hud', 'build', 'fpschip', 'stackpill', 'railpill', 'hudpill']) { const e = document.getElementById(id); if (!e || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') continue;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (!r.width || r.top > innerHeight * .4 || r.right < x0 || r.left > x1) continue; y = Math.max(y, r.bottom); }
    el.style.top = Math.round(Math.max(y + 10, 12)) + 'px'; }
  const fb = S.style === 'flyerbase', nP = cub ? CHV.port.filter(o => o.st !== 'blown').length : 0, f = cub ? nP / CHV.port.length : fb ? S.thr.reduce((a, T) => a + Math.max(0, T.alive ? T.hp : 0), 0) / (HFB.hp * HFB.n) : S.coreHp / (S.coreMax || HIVE.coreHp);
  { const hx = (HIVE_COLORS[S.D.kind] || HIVE_COLORS.flyer).hex; const bar = el.firstElementChild.firstElementChild; bar.style.background = 'linear-gradient(90deg,' + hx + ',#fff)'; el.style.color = hx; el.style.textShadow = '0 0 6px ' + hx + ',0 1px 2px #000'; }
  el.firstChild.textContent = cub ? (CHV.port.some(o => o.st === 'armour') ? 'SHOOT THE HATCHES  ' : CHV.port.some(o => o.st === 'open') ? 'GRENADE IN  ' : '') + 'PORTS ' + nP + ' / ' + CHV.port.length : fb ? 'BALLOONS ' + S.thr.filter(T => T.alive).length + ' / ' + HFB.n : S.style === 'walker' ? 'THE BOILER' : 'POWER CORE'; el.firstElementChild.firstElementChild.style.width = Math.max(0, f * 100) + '%';
  /* (799, his: "it says its thing for a second or two, then fades out, so it doesn't stay on so long"): shown when it appears or changes (a hit), held HCB.hold s, then fades;
     every hit brings it back. Perf HUD: BASE BAR FADE ON / OFF */
  { const now = performance.now() / 1000, key = S.D.id + ':' + Math.round(f * 1000) + ':' + (HIVE.coreBarS ? 1 : 0); if (HCB.key !== key) { HCB.key = key; HCB.t = now; }
    const age = now - HCB.t, o = !HCB.on ? 1 : age < HCB.hold ? 1 : Math.max(0, 1 - (age - HCB.hold) / HCB.fade); el.style.opacity = o.toFixed(3); } }
const HCB = { on: true, hold: 2, fade: .7, key: '', t: 0 };
try { HCB.on = localStorage.getItem('santa.basebarfade') !== '0'; } catch (e) {}
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BASE BAR FADE: ' + (HCB.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HCB.on = !HCB.on; try { localStorage.setItem('santa.basebarfade', HCB.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('DEBUG', b); }, 0);

// (build 571) THE BASE SPAWNS (his: "the enemies need to come out of something -- there's a number of GENERATORS per BASE, and the BASE is what spits out
// the enemies... a TUBE that spits them out, think Mario with the pipes"): while the base stands and she is within HIVE.wake, its PIPE builds the next one
// (the neon climbs), the IRIS opens with a flash and the enemy POPS UP out of the mouth with a puff + sparks and flies / drops off -- shielded or not.
// At most HIVE.baseCap of its own alive. Its kind is the sector's (D.kind). Only the host's bases spawn online. Destroyed = it never spawns again.
HIVE.baseCap = 4; HIVE.baseCd = [2.2, 3.4]; /* (build 575) the build time of a replacement */
HIVE.roster = { flyer: 3, wasp: 4, golem: 3 }; /* (build 575, docs/HIVES.md) the ROSTER CAP: a base keeps this many of its own alive -- kill one, it sends another; only killing the base ends it */
// WASP CALM (his, Dec 13: "the wasps -- so annoying... even if you kill their base they just keep coming back, and they come back so fast"). Where wasps came from:
// a sector BASE's pipe (roster 4 alive, a replacement every 2.2-3.4 s -- the "so fast"), its HUBS (a hub's own cap 3, every 4.5-7.5 s -- they kept spawning after the
// base's core was blown, while the hub stood: the "keep coming back"), the robugs director (its own mode), and the world's swarms (spawned once at load; HIVE.endless
// is off, they never respawn). Now: a wasp replacement takes WSPN.x x as long (base + hub), at most WSPN.cap of a hive's own wasps alive, and once a sector's
// base is BLOWN its hubs spawn no more wasps. TAME (default): slower approach + dive, a longer telegraphed wind-up, longer gaps between dives (still one diving at a
// time: WASP.slots), a lower flight band (melee + the vertical auto-aim reach them) and a bigger hit body; one hit still kills. Every wasp's spawn SOURCE is logged
// (JAX.wspn.log: t, src = base:<id> / hub:<id> / robugs / swarm|debug|net). Perf DEBUG: WASP RESPAWN x, WASP CAP, WASP TAME ON / OFF.
const WSPN = { x: 3, cap: 3, cur: null, log: [], tame: (() => { try { return localStorage.getItem('santa.wtame') !== '0'; } catch (e) { return true; } })(), old: null };
try { const o = JSON.parse(localStorage.getItem('santa.wspn') || 'null'); if (o) { if (o.x >= 1 && o.x <= 8) WSPN.x = +o.x; if (o.cap >= 1 && o.cap <= 6) WSPN.cap = +o.cap; } } catch (e) {}
function wspnApply() { HIVE_KINDS.wasp.cap = WSPN.cap; HIVE.roster.wasp = WSPN.cap; if (!WSPN.old) WSPN.old = { speed: WASP.speed, dive: WASP.dive, wind: WASP.wind, cd: WASP.cd.slice(), band: WASP.band.slice(), fly: WASP.fly.slice(), ceil: WASP.ceil };
  Object.assign(WASP, WSPN.tame ? { speed: 5, dive: 13, wind: .8, cd: [2.8, 4.8], band: [2.4, 6], fly: [2.2, 3.2], ceil: 10 } : WSPN.old); }
wspnApply();
const wspnK = K => K === HIVE_KINDS.wasp ? WSPN.x : 1;   /* the replacement time multiplier, wasps only */
HIVE_KINDS.wasp.spawn = (sp => function (x, y, z, home, H) { if (H && H.S && H.S.blown) return null;   /* a blown base's hubs send no more wasps */
  WSPN.cur = H && H.S ? 'hub:' + (H.S.D && H.S.D.id) : H && H.out ? 'base' : (home && home.rb) ? 'robugs' : 'hive?'; try { return sp.apply(this, arguments); } finally { WSPN.cur = null; } })(HIVE_KINDS.wasp.spawn);
spawnWasp = (sw => function (x, z, home) { const W = sw.apply(this, arguments); if (W) { W.src = WSPN.cur || 'swarm|debug|net'; WSPN.log.push({ t: +clock.toFixed(1), src: W.src }); if (WSPN.log.length > 200) WSPN.log.shift();
    if (WSPN.tame && W.G) { W.G.r = .8; W.G.h = 1.4; W.G.cy = .6; } } return W; })(spawnWasp);
setTimeout(() => { if (window.JAX) window.JAX.wspn = WSPN; if (typeof perfStep !== 'function') return; const sv = () => { try { localStorage.setItem('santa.wspn', JSON.stringify({ x: WSPN.x, cap: WSPN.cap })); } catch (e) {} wspnApply(); };
  perfStep('WASP RESPAWN x (the replacement time)', () => WSPN.x, v => { WSPN.x = v; sv(); }, .5, 1, 8, v => 'x' + v.toFixed(1), 'DEBUG'); perfStep('WASP CAP (a hive\'s own alive)', () => WSPN.cap, v => { WSPN.cap = v; sv(); }, 1, 1, 6, v => String(v), 'DEBUG');
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'WASP TAME: ' + (WSPN.tame ? 'ON (slower, lower, bigger to hit, longer gaps)' : 'OFF (the old wasps)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WSPN.tame = !WSPN.tame; try { localStorage.setItem('santa.wtame', WSPN.tame ? '1' : '0'); } catch (er) {} wspnApply(); l(); }); perfRow('DEBUG', b); } }, 0);
function baseSpawnTick(S, dt) { const P = player, K = HIVE_KINDS[S.D.kind || 'flyer']; if (!K) return; let open = 0; S.spT += dt;
  if (S.sp === 'idle') { if (P.pos.distanceTo(S.c) < HIVE.wake && !P.down) { S.cd -= dt; if (S.cd <= 0) { if (hiveGate(S, K.mine(S.home), HIVE.roster[S.D.kind] || HIVE.baseCap)) { S.sp = 'open'; S.spT = 0; sfxSet('whoosh', .3, .6, .7); flyBeep(S.mouth, 520, .12); } else S.cd = 1; } } }
  else if (S.sp === 'open') { open = Math.min(1, S.spT / .55);
    if (S.spT >= .55) { const out = S.c.clone().add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).setY(0).normalize().multiplyScalar(4.3)); /* a walker lands beside the drum */
      const e = netZoneGuest(S.c) || rbgQuiet(S) ? null : K.spawn(S.mouth.x, S.mouth.y, S.mouth.z, S.home, { out, b0: S.mouth, up: new THREE.Vector3(0, 1, 0) }); /* ROBUGS: the director spawns here instead (05p) */
      S.sp = 'close'; S.spT = 0; S.cd = e || netZoneGuest(S.c) || rbgQuiet(S) ? rand(...HIVE.baseCd) * wspnK(K) : 1.5; S.coreFlash = .15;
      for (let q = 0; q < 22; q++) spark(S.mouth, new THREE.Vector3(rand(-3, 3), rand(3, 9), rand(-3, 3)), rand(.3, .6), rand(.3, .55), 8 + Math.floor(rand(0, 4)), S.KV.rgb, { drag: 2.5 });
      for (let q = 0; q < 6; q++) puff(S.mouth, new THREE.Vector3(rand(-1.5, 1.5), rand(2, 5), rand(-1.5, 1.5)), rand(.5, .8), .4, 1.6, 0xffffff, parseInt((HIVE_COLORS[S.D.kind] || HIVE_COLORS.flyer).hex.slice(1), 16), true, .8, 2);
      sfxSet('pop', .55, .9, 1.1); sfxSet('whoosh', .35, 1.2, 1.4); if (S.c.distanceTo(P.pos) < 25) shk('misc', .08); } }
  else if (S.sp === 'close') { open = 1 - Math.min(1, S.spT / .6); if (S.spT > .6) S.sp = 'idle'; }
  for (const h of S.iris) h.rotation.x = -open * 1.25; }
// ================================================================ THE WALKER BASE (build 575; docs/HIVES.md, his: "an armoured shell with a DOOR. The door
// opens, a walker steps out, the door shuts. The shell can't be hurt. While the door is open you can see a PLASMA CORE at the back: throw a grenade in,
// or put enough shots / rockets inside, and it blows. Timing the door is the skill. No generators needed.") Stand-in (painted metal + the kind's neon;
// his model can replace the shell later -- the logic reads only the local boxes in HWB):
//  * THE SHELL: a bunker HWB.w x HWB.d x HWB.h -- floor, back + side walls, a roof with armour plates and a neon edge, a front wall with a doorway framed
//    in neon; real wall colliders (it sits square to the world: its turn is a multiple of 90 degrees). Shots on it RICOCHET (sparks, a whine): no damage.
//  * THE DOOR: two halves that slide into the walls. CYCLE: shut HWB.shut s -> the TELL (HWB.tell s: the two amber lights over the door blink fast,
//    a hiss) -> it opens -> HWB.open s open (a walker steps out of the dark if the roster has room) -> it shuts.
//  * THE PLASMA CORE at the back: a plasma column in a glass shell, two turning rings, a cage -- seen only through the doorway. A hit that lands INSIDE
//    the chamber (bullets / melee through the open door) damages it; a BLAST inside the chamber (a grenade thrown or stuck in there, a rocket through the
//    door) takes HWB.blast -- that is a grenade's kill; a blast at the doorway takes half. HP HIVE.coreHp; the core bar shows while it is in reach.
//  * DEAD: a big fire explosion inside, the door + roof flung, the walls left dark and burning, a big burst of power; no more walkers, ever (sector memory).
const HWB = { w: 5.2, d: 4.6, h: 3.6, t: .35, dw: 2.1, dh: 2.6, shut: [1.6, 2.8], tell: 1.1, open: 1.9, slide: .45, blast: 14, door: 7 };
const HWG = { box: new THREE.BoxGeometry(1, 1, 1), col: new THREE.CylinderGeometry(.42, .42, 1.8, 12, 1, true).translate(0, .9, 0), colBase: new THREE.CylinderGeometry(.6, .75, .4, 10).translate(0, .2, 0),
  colRing: new THREE.TorusGeometry(.52, .05, 5, 18).rotateX(Math.PI / 2), shell: new THREE.CylinderGeometry(.58, .58, 1.8, 12, 1, true).translate(0, .9, 0) };
function hiveWalkerMake(S) { walkerPlinth(S); const R = S.root = new THREE.Group(), B = new THREE.Group(), c = S.c, KV = HVK[S.D.kind] || HVK.golem; S.KV = KV; scene.add(R); R.add(B); S.bg = B;
  const face = Math.round((S.D.face || 0) / (Math.PI / 2)) * Math.PI / 2; S.face = face; B.position.copy(c); B.rotation.y = face; S.style = 'walker';
  /* (1525) FLAT MAT FIX: the shell's metal + trim boxes are painted with the city's block styles (01_world fmBox: same program as the city, real-size uv) */
  const FMT = FMF.on ? new Map([[HVM.metal, [0, [.5, .46, .62], 0x2a2833, 'plate']], [HVM.trim, [0, [.8, .75, .92], 0x5b5866, 'metal']]]) : null; /* (1549) TEXTURED: riveted plate walls, metal trim */
  const { w, d, h, t, dw, dh } = HWB, box = (sx, sy, sz, x, y, z, mat, par = B, sh = true) => { const F = FMT && FMT.get(mat); let m;
    if (F) { m = fmBox(sx, sy, sz, F[0], F[1], F[3]); m.userData.shC = F[2]; } else { m = new THREE.Mesh(HWG.box, mat); m.scale.set(sx, sy, sz); }
    m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; par.add(m); return m; };
  S.walls = [box(w, h, t, 0, h / 2, -d / 2 + t / 2, HVM.metal), box(t, h, d, -w / 2 + t / 2, h / 2, 0, HVM.metal), box(t, h, d, w / 2 - t / 2, h / 2, 0, HVM.metal),
    box((w - dw) / 2, h, t, -(dw / 2 + (w - dw) / 4), h / 2, d / 2 - t / 2, HVM.trim), box((w - dw) / 2, h, t, dw / 2 + (w - dw) / 4, h / 2, d / 2 - t / 2, HVM.trim), box(dw, h - dh, t, 0, dh + (h - dh) / 2, d / 2 - t / 2, HVM.trim)];
  S.roof = new THREE.Group(); B.add(S.roof); box(w + .5, .4, d + .5, 0, h + .2, 0, HVM.trim, S.roof); box(w * .45, .3, d + .3, -w * .22, h + .5, 0, HVM.metal, S.roof).rotation.z = .12; box(w * .45, .3, d + .3, w * .22, h + .5, 0, HVM.metal, S.roof).rotation.z = -.12;
  S.neon = [box(w + .55, .08, .08, 0, h + .02, d / 2 + .26, KV.neon, S.roof, false), box(.1, dh + .1, .1, -dw / 2 - .05, dh / 2, d / 2 + .02, KV.neon, B, false), box(.1, dh + .1, .1, dw / 2 + .05, dh / 2, d / 2 + .02, KV.neon, B, false), box(dw + .2, .1, .1, 0, dh + .05, d / 2 + .02, KV.neon, B, false)];
  for (const sx of [-1, 1]) for (const z of [-1.2, 0, 1.2]) S.walls.push(box(.16, h * .85, .3, sx * (w / 2 + .08), h * .45, z, HVM.trim)); // armour ribs
  { const L = [], st = (sx, sy, sz, x, y, z) => L.push(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z)), e = .07; /* (build 8xx, his: 'the bases are black and hard to see -- colour-coordinate them with the pink enemies') GLOWING ACCENTS in the spiders' pink: one merged mesh */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) st(e, h, e, sx * (w / 2 + .03), h / 2, sz * (d / 2 + .03));                       /* the four corners */
    st(w + .1, e, e, 0, h + .42, -d / 2 - .27); for (const sx of [-1, 1]) st(e, e, d + .55, sx * (w / 2 + .27), h + .42, 0);            /* the roof's rim (the front one exists) */
    st(w + .02, .05, .05, 0, h * .55, -d / 2 - .02); for (const sx of [-1, 1]) st(.05, .05, d + .02, sx * (w / 2 + .17), h * .55, 0); /* a panel seam round the back + sides */
    for (const sx of [-1, 1]) for (const z of [-1.2, 0, 1.2]) st(.05, h * .7, .05, sx * (w / 2 + .17), h * .45, z);                     /* the ribs' light strips */
    const acc = new THREE.Mesh(mergeGeometries(L), KV.neon); acc.geometry.userData.own = 1; B.add(acc); S.neon.push(acc); }
  S.lamps = [box(.32, .22, .22, -dw / 2 - .35, dh + .35, d / 2 + .05, HVM.dead, B, false), box(.32, .22, .22, dw / 2 + .35, dh + .35, d / 2 + .05, HVM.dead, B, false)];
  S.doors = [box(dw / 2, dh, .2, -dw / 4, dh / 2, d / 2 - t / 2, HVM.metal), box(dw / 2, dh, .2, dw / 4, dh / 2, d / 2 - t / 2, HVM.metal)];
  for (const D2 of S.doors) { const sm = box(.06, dh * .8, .22, 0, 0, 0, KV.neon, D2, false); if (D2.scale.x === 1) sm.scale.set(.06, dh * .8, .22); else sm.scale.set(.06 / (dw / 2), .8, 1.1); } // a neon seam down each half (a painted door is real size: scale 1)
  // the PLASMA CORE at the back
  S.coreG = new THREE.Group(); S.coreG.position.set(0, .2, -d / 2 + 1.0); B.add(S.coreG); const cm = (geo, mat, y = 0, sh = false) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = sh; S.coreG.add(m); return m; };
  cm(HWG.colBase, HVM.trim, 0, true); S.plasma = cm(HWG.col, KV.neon, .4); cm(HWG.shell, KV.glassM, .4); S.coreRings = [cm(HWG.colRing, HVM.trim, .9), cm(HWG.colRing, HVM.trim, 1.5)]; cm(HWG.colBase, HVM.trim, 2.1, true).scale.set(.8, .6, .8);
  // colliders: the walls (square to the world), the door while shut
  const lb = (x0, y0, z0, x1, y1, z1) => { const a = new THREE.Vector3(x0, y0, z0).applyAxisAngle(_hY, face).add(c), b = new THREE.Vector3(x1, y1, z1).applyAxisAngle(_hY, face).add(c);
    return { min: a.clone().min(b), max: a.clone().max(b) }; };
  S.cols = [lb(-w / 2, 0, -d / 2, w / 2, h + .4, -d / 2 + t), lb(-w / 2, 0, -d / 2, -w / 2 + t, h + .4, d / 2), lb(w / 2 - t, 0, -d / 2, w / 2, h + .4, d / 2), lb(-w / 2, 0, d / 2 - t, -dw / 2, h + .4, d / 2), lb(dw / 2, 0, d / 2 - t, w / 2, h + .4, d / 2),
    lb(-dw / 2, dh, d / 2 - t, dw / 2, h + .4, d / 2), lb(-w / 2, h, -d / 2, w / 2, h + .4, d / 2)]; for (const b of S.cols) { b.surf = 'metal'; STATIC.push(b); }
  S.doorCol = lb(-dw / 2, 0, d / 2 - t, dw / 2, dh, d / 2); STATIC.push(S.doorCol); S.col = null; S.colBase = null;
  S.home = Object.assign([c.x, c.z], { hive: true }); S.door = 0; S.wst = 'shut'; S.wt = rand(1.5, 3); S.coreHp = S.coreMax = SPB.hp; /* (build 748, his: 'their bases are super easy to kill') */ S.bst = S.M.open ? 'open' : 'walker';
  S.B = { beacon: true, S, i: -1, alive: !S.M.open, hurt: (dmg, p) => walkerHurt(S, dmg, p) };
  S.beaconAt = (p, pad) => { if (S.blown) return null; const q = walkerLocal(S, p); const ins = Math.abs(q.x) < w / 2 + pad && q.y > -pad && q.y < h + .6 + pad && Math.abs(q.z) < d / 2 + pad; if (!ins) return null;
    if (walkerInDoor(q) && S.door > .55) return null; /* the open doorway: let it through, into the chamber */ return S.B; };
  S.beaconBlast = (p, R) => walkerBlast(S, p, R);
  S.tick = dt => walkerTick(S, dt);
  try { const m0 = S.lamps[0].material; S.lamps[0].material = HVK.wasp.neon; warmObj(R); S.lamps[0].material = m0; } catch (e) {}
  if (S.M.open) walkerWreck(S, true); }
const _hY0 = new THREE.Vector3();
function walkerLocal(S, p) { return _hY0.subVectors(p, S.c).applyAxisAngle(_hY, -S.face); }
function walkerInDoor(q) { return Math.abs(q.x) < HWB.dw / 2 && q.y < HWB.dh && q.z > HWB.d / 2 - HWB.t - .05; }
function walkerInside(q, m = 0) { const { w, d, h, t } = HWB; return Math.abs(q.x) < w / 2 - t + m && q.y > -m && q.y < h + m && q.z > -d / 2 + t - m && q.z < d / 2 - t + m; }
function walkerHurt(S, dmg, p, blast) { if (S.blown) return; const q = walkerLocal(S, p).clone();
  if (walkerInside(q, .05) && (S.door > .3 || blast)) { /* (build 654) a BLAST inside counts with the door shut too (a grenade the door closed on) */ // INSIDE the chamber through the open door: the core takes it
    S.coreFlash = .1; S.gemJolt = .18; for (let k = 0; k < 6; k++) spark(p, new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), rand(.25, .45), rand(.3, .5), 8 + (k % 4), S.KV.rgb, { drag: 2.5 });
    sfxSet('imp_metal', .45, .8, 1); sfxSet('clang', .25, 1.2, 1.4); if (NET.coop && netCoopHive(S.B, dmg, p)) return; /* ONLINE CO-OP: the host's core (11_net) */
    S.coreHp -= dmg; if (S.coreHp <= 0 && S.B.alive) hubDie(S.B); return; }
  // the SHELL: it ricochets
  const n = new THREE.Vector3(q.x / (HWB.w / 2), (q.y - HWB.h / 2) / HWB.h, q.z / (HWB.d / 2)).applyAxisAngle(_hY, S.face).normalize();
  for (let k = 0; k < 5; k++) spark(p, n.clone().multiplyScalar(rand(3, 7)).add(new THREE.Vector3(rand(-2, 2), rand(0, 3), rand(-2, 2))), rand(.15, .3), rand(.2, .35), k % 4, [2.6, 2.4, 2], { drag: 3 });
  if (!sfxSet('bh_rico', .45, .9, 1.15)) sfxSet('ping', .3, 1.3, 1.6); S.pingT = .1; }
function walkerBlast(S, p, R) { if (S.blown) return; const q = walkerLocal(S, p).clone();
  if (walkerInside(q, .2)) { walkerHurt(S, HWB.blast, S.coreG.getWorldPosition(new THREE.Vector3()).setY(S.c.y + 1.2), true); return; } /* a grenade / rocket INSIDE: the core takes the blast */
  if (S.door > .3 && Math.hypot(q.x, q.y - 1, q.z - HWB.d / 2) < R + .6) { walkerHurt(S, HWB.blast / 2, S.coreG.getWorldPosition(new THREE.Vector3()).setY(S.c.y + 1.2)); return; } /* at the open doorway */
  sfxSet('bh_rico', .4, .7, .9); }
function walkerTick(S, dt) { if (S.blown) { hiveCacheTick(S, dt); walkerPitTick(S, dt); if (S.fireT > 0) { S.fireT -= dt; const k = S.fireT / 5; for (let q = 0; q < 3; q++) if (Math.random() < k) fireEmit(S.c.x + rand(-2, 2), S.c.y + .4, S.c.z + rand(-2, 2), 1 + k); } return; }
  const P = player, near = P.pos.distanceTo(S.c) < HIVE.wake && !P.down; S.wt -= dt; if (S.pingT > 0) S.pingT -= dt;
  if (S.wst === 'shut') { S.door = Math.max(0, S.door - dt / HWB.slide); const Kw = HIVE_KINDS[S.D.kind || 'golem'], room = netZoneGuest(S.c) || !Kw || Kw.mine(S.home) < SPB.cap; if (S.wt <= 0 && !room) S.wt = .4; /* (build 748) full: the door stays shut until one dies */ if (S.wt <= 0 && near && room) { S.wst = 'tell'; S.wt = HWB.tell; sfxSet('whoosh', .35, .45, .55); flyBeep(S.c, 880, .12); } }
  else if (S.wst === 'tell') { const on = (S.wt * 8) % 1 < .5; for (const l of S.lamps) l.material = on ? HVK.wasp.neon : HVM.dead; if (on !== S.lampOn) { S.lampOn = on; if (on) flyBeep(S.c, 1150, .07, true); }
    if (S.wt <= 0) { S.wst = 'open'; S.wt = HWB.open; S.walked = false; const i = STATIC.indexOf(S.doorCol); if (i >= 0) STATIC.splice(i, 1); sfxSet('whoosh', .45, .7, .8); sfxSet('imp_metal', .3, .5, .6);
      for (let q = 0; q < 8; q++) puff(new THREE.Vector3(0, .3, HWB.d / 2).applyAxisAngle(_hY, S.face).add(S.c), new THREE.Vector3(rand(-2, 2), rand(0, 1), rand(1, 3)).applyAxisAngle(_hY, S.face), rand(.5, .9), .3, 1.4, 0xd8d4e0, 0x8a8494, false, .6, 2); } }
  else if (S.wst === 'open') { S.door = Math.min(1, S.door + dt / HWB.slide); for (const l of S.lamps) l.material = HVK.wasp.neon;
    if (!S.walked && S.door > .9) { S.walked = true; const K = HIVE_KINDS[S.D.kind || 'golem']; if (K && !netZoneGuest(S.c) && K.mine(S.home) < SPB.cap && !secDomeAt(S.c.x, S.c.z)) walkerOut(S); } /* (build 748, his: 'the door opened, nothing came out'): an open door ALWAYS releases one -- no refill delay for spiders, they're the fodder */
    if (S.wt <= 0) { S.wst = 'shut'; S.wt = rand(...HWB.shut) / SPB.rate; if (STATIC.indexOf(S.doorCol) < 0) STATIC.push(S.doorCol); for (const l of S.lamps) l.material = HVM.dead; sfxSet('imp_metal', .45, .45, .55); sfxSet('clang', .3, .5, .6); } }
  // the door halves slide into the walls; the core pulses, its rings turn; a hit flashes it
  const o = S.door * HWB.dw / 2; S.doors[0].position.x = -HWB.dw / 4 - o; S.doors[1].position.x = HWB.dw / 4 + o;
  S.coreRings[0].rotation.y += dt * 2; S.coreRings[1].rotation.y -= dt * 3; S.plasma.scale.set(1 + .1 * Math.sin(S.t * 9), 1, 1 + .1 * Math.sin(S.t * 9));
  if (S.coreFlash > 0) S.coreFlash -= dt; S.plasma.material = S.coreFlash > 0 ? HVM.flash : S.KV.neon; S.gemJolt = Math.max(0, (S.gemJolt || 0) - dt); S.coreG.position.x = rand(-1, 1) * S.gemJolt * .5;
  if (S.door > .3 && Math.random() < .3) { S.plasma.getWorldPosition(_hv); spark(_hv.clone().add(new THREE.Vector3(rand(-.3, .3), rand(.2, 1.4), rand(-.3, .3))), new THREE.Vector3(0, rand(.5, 1.5), 0), rand(.4, .7), rand(.2, .35), 4 + Math.floor(rand(0, 4)), S.KV.rgb, { drag: .5 }); }
  hiveCoreBar(S); }
// a walker steps out of the chamber, through the door
function walkerOut(S) { const fw = new THREE.Vector3(0, 0, 1).applyAxisAngle(_hY, S.face), p = S.c.clone().addScaledVector(fw, HWB.d / 2 - 1.3);
  const G = addGolem(p.x, p.z, 0); if (!G) return; G.hiveHome = S.home; G.pos.set(p.x, S.c.y + .2, p.z); G.vel.copy(fw).multiplyScalar(4.5); G.yaw = Math.atan2(fw.x, fw.z);
  G.homePt = [S.c.x + fw.x * (HWB.d / 2 + 4), S.c.z + fw.z * (HWB.d / 2 + 4)]; /* its perimeter: in front of the door, not inside the bunker */
  /* (his: "they weren't coming out of the home, they were spawning on top of it") the spider takes its surface point when it is skinned -- addGolem had put it on the bunker's ROOF collider:
     now it is skinned on the chamber FLOOR, faces the door and WALKS OUT through it (S.exitT) before its AI takes over */
  if (spiderSkin(G) !== false && G.spider) { const Sp = G.spider; Sp.P.set(p.x, S.c.y + .2, p.z); Sp.U.set(0, 1, 0); Sp.Ut.set(0, 1, 0); Sp.F.copy(fw); Sp.exitT = 1.6; Sp.exitDir = fw.clone(); Sp.air = false; spiderPlace(G); }
  for (let q = 0; q < 10; q++) spark(p.clone().setY(S.c.y + 1), fw.clone().multiplyScalar(rand(2, 5)).add(new THREE.Vector3(rand(-1, 1), rand(0, 2), rand(-1, 1))), rand(.3, .5), rand(.25, .4), 8 + (q % 4), S.KV.rgb, { drag: 2.5 }); sfxSet('pop', .4, .7, .8); }
function walkerBlow(S) { if (S.blown) return; S.blown = true; S.B.alive = false; S.M.open = true; S.bst = 'open'; const mid = S.coreG.getWorldPosition(new THREE.Vector3()).setY(S.c.y + 1.4);
  explode(mid, 4.5, 1.8, .4, false, 'boom', 'robot'); setTimeout(() => explode(mid.clone().add(new THREE.Vector3(rand(-1, 1), 1.5, rand(-1, 1))), 3.2, 1.3, .3, false), 240); setTimeout(() => explode(mid.clone().setY(S.c.y + HWB.h), 3, 1.1, .3, false), 520);
  const fling = (m, k = 1) => hiveShatter(m, mid, 1.4 * k); /* (build 587) door + roof shatter */
  for (const m of S.doors) fling(m, 1.2); for (const m of [...S.roof.children]) fling(m, .8); for (const m of S.neon) m.visible = false; S.coreG.visible = false;
  while (robotBits.length > 70) { const b = robotBits.shift(); bitFree(b); }
  for (let q = 0; q < 40; q++) fireEmit(mid.x + rand(-1.8, 1.8), S.c.y + rand(.3, 3), mid.z + rand(-1.8, 1.8), rand(1.4, 2.2));
  for (let q = 0; q < 28; q++) spawnDebris(mid.x, mid.y + rand(0, 2), mid.z, rand(-8, 8), rand(3, 10), rand(-8, 8), q % 3 ? 0x2a2833 : 0x5b5866, rand(.2, .5), rand(3, 6), 10);
  for (let q = 0; q < 36; q++) spark(mid, new THREE.Vector3(rand(-9, 9), rand(0, 10), rand(-9, 9)), rand(.5, .9), rand(.4, .8), 8 + Math.floor(rand(0, 4)), q % 2 ? [2.6, 1.2, .4] : S.KV.rgb, { drag: 1.5, rise: -5 });
  flash.color.setHex(0xff8030); flash.position.copy(mid); flash.intensity = 120; shk('big', 1); haptic(70); sfxSet('crash', .7, .8, .9);
  powerBurst(mid, HIVE.power.crystal); hiveToast('TOY FACTORY DESTROYED', 'IT MAKES NO MORE'); walkerWreck(S, false); S.fireT = 5;
  setTimeout(() => { if (!S.M.loot && !S.cache && HIVE.live.includes(S)) walkerReveal(S, false); }, 900); } /* (build 8xx) the TREASURE: its false bottom gives way, after the after-blasts */
function walkerWreck(S, quiet) { S.blown = true; S.B.alive = false; for (const w of S.walls) { if (w.userData.fmf != null) fmTint(w, [.16, .14, .18]); else w.material = HVM.wreck; } if (S.plinth && S.plinth.neon) S.plinth.neon.material = HVM.dead; for (const m of S.neon) m.visible = false; for (const l of S.lamps) l.material = HVM.dead; S.coreG.visible = false;
  if (quiet) { S.roof.visible = false; for (const m of S.doors) m.visible = false; if (!S.M.loot) walkerReveal(S, true); } for (const b of [S.doorCol, S.cols[S.cols.length - 1], S.cols[S.cols.length - 2]]) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); } hiveCoreBar(S); }

// ================================================================ BURIED GENERATORS + ROUTED LINES (build 577; docs/HIVES.md step 3, his: "coloured lines show the
// system... they run off, turn, turn again, elbow DOWN into the ground. You follow the lines... a FALSE FLOOR of blocks: jump above it, shoot the blocks
// out, and the generator is underneath; destroy it"). The ground can't be dug, so the pit is a MOUND: a hollow box of the game's own breakable blocks
// (walls + a dark false-floor lid, HBUR) over a compact generator (k HBUR.k). The blocks really occlude: a shot breaks a block before it can reach
// the generator, so she has to open it up -- shoot / slam / blast the lid or a wall -- and then destroy what is inside. Its line leaves the base's port,
// runs out on pylons at port height, takes 1-3 grid TURNS (HBUR.turns, data: D.turns), climbs over the mound and elbows down into the lid, in the
// base's colour, pulsing to the base. The mound's blocks belong to the chunk (they go when it unloads); they don't regrow.
const HBUR = { n: 3, h: 5, top: 2.5, k: .52, wall: 'pj0', lid: 'pj5' };
function hiveMound(S, H) { const [x, y, z] = H.D.p, ci = Math.floor(x / CELL), ck = Math.floor(z / CELL), j0 = Math.round(y / CELL), sid = nextSid++, keys = [];
  for (let a = -HBUR.n; a <= HBUR.n; a++) for (let b = -HBUR.n; b <= HBUR.n; b++) for (let j = 0; j < HBUR.h; j++) {
    const edge = Math.abs(a) === HBUR.n || Math.abs(b) === HBUR.n, lid = j === HBUR.h - 1; if (!edge && !lid) continue;
    const fam = lid ? HBUR.lid : HBUR.wall; addCell(ci + a, j0 + j, ck + b, FAMCOL[fam] ?? 0x56525e, sid, fam); const K = key(ci + a, j0 + j, ck + b), c = cells.get(K); if (c) { c.anchored = true; keys.push(K); } }
  cellsDirty(); H.mound = keys; H.moundSid = sid; if (S.D.chunk) { const ch = chunks.get(S.D.chunk); if (ch) { ch.keys.push(...keys); ch.sids.push(sid); } } }
// the line's route, as data (a via list from the generator to the base): over the mound, out, down to port height, 1-3 grid turns, in radially
function hiveBuriedVia(R, gp, c, turns) { const py = c.y + HIVE.portY, top = gp[1] + HBUR.top + .5, dx = c.x - gp[0], dz = c.z - gp[2], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  const e = HBUR.n * CELL + 1.2, A = [gp[0] + ux * e, py, gp[2] + uz * e], Bp = [c.x - ux * (HIVE.beaconR + 2.2), py, c.z - uz * (HIVE.beaconR + 2.2)], via = [[gp[0], top, gp[2]], [A[0], top, A[2]], A];
  const j = () => (R() - .5) * 8, mid = (a, b) => a + (b - a) * (.3 + R() * .4) + j();
  if (turns <= 1) via.push([Bp[0], py, A[2]]);
  else if (turns === 2) { const m = mid(A[0], Bp[0]); via.push([m, py, A[2]], [m, py, Bp[2]]); }
  else { const m1 = mid(A[0], Bp[0]), m2 = mid(A[2], Bp[2]); via.push([m1, py, A[2]], [m1, py, m2], [Bp[0], py, m2]); }
  via.push(Bp); return via; }
// ================================================================ THE FLYER BASE (build 580; his: "do the FLYER BASE next, floating in the air"). A hovering hive HFB.h m up
// over a street / plaza -- out of jump reach (the jetpack, a high wall-run) -- a rounded POD (painted hull, magenta neon rings, a dome, a downward
// spawn MOUTH with an iris), bobbing, drifting, slowly turning, held up by HFB.n THRUSTER pods round its rim (nacelle, nozzle, a flickering additive
// plume + flame licks pointing down, a low hum). SPAWN: the belly iris opens, a flyer drops out, then powers up and flies off (the roster cap).
// THE KILL: the hull is armoured -- shots ricochet. The THRUSTERS are the weak points (HFB.hp each, a thin HP ring round each that shrinks, a white
// flash when hit; a blast or a stuck grenade on one hurts it): shot out, it bursts and goes dark, and the base LISTS toward the dead side and sinks.
// All dead = it FALLS: tumbles, smashes into the ground / a roof -- a big fire explosion, after-blasts, debris, flames, a shake; whatever is under it
// is hurt (enemies by the blast, her if she is under it) -- and the POWER CRYSTAL pops out of the wreck. No more flyers. Online: the host owns it; a
// thruster's death syncs as a hub death (index -2 - t), a late joiner gets the dead ones.
const HFB = { seg: 12, hole: 1.1, h: 12, n: 4, r: 2.75, hp: 8, sink: 1.6, list: .2, blast: 6, fall: 18 };
const HFG = { hull: new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, .55, Math.PI - .55).scale(2.3, 1.35, 2.3), /* (build 653) OPEN at the top: drop a grenade in */ dome: new THREE.TorusGeometry(Math.sin(.55) * 2.3, .14, 6, 26).rotateX(Math.PI / 2).translate(0, Math.cos(.55) * 1.35, 0),
  belt: new THREE.TorusGeometry(2.32, .09, 6, 36).rotateX(Math.PI / 2), mouthRim: new THREE.TorusGeometry(.85, .16, 6, 20).rotateX(Math.PI / 2).translate(0, -1.3, 0),
  petal: new THREE.BoxGeometry(.8, .08, .85).translate(0, 0, .42), nacelle: new THREE.CylinderGeometry(.45, .55, 1.1, 10), nozzle: new THREE.CylinderGeometry(.5, .32, .45, 10).translate(0, -.75, 0),
  strut: new THREE.BoxGeometry(.25, .22, 1), plume: new THREE.ConeGeometry(.42, 2.2, 12, 1, true).rotateX(Math.PI).translate(0, -2.0, 0), ringOk: new THREE.TorusGeometry(.72, .035, 4, 24).rotateX(Math.PI / 2) };
const HFM = { inner: new THREE.MeshStandardMaterial({ color: 0x141318, roughness: .7, metalness: .4, side: THREE.BackSide }), plume: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .6, 1.8), toneMapped: false, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }) };
function hiveFlyerMake(S) { const R = S.root = new THREE.Group(), F = new THREE.Group(), c = S.c, KV = HVK.flyer; S.KV = KV; scene.add(R); R.add(F); S.fg = F; S.style = 'flyerbase';
  const mk = (geo, mat, par = F, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; par.add(m); return m; };
  S.hull = [mk(HFG.hull, HVM.metal), mk(HFG.dome, HVM.trim), mk(HFG.mouthRim, HVM.trim), mk(HFG.hull, HFM.inner, F, false)]; S.neon = [mk(HFG.belt, KV.neon, F, false)]; { const b2 = mk(HFG.belt, KV.neon, F, false); b2.position.y = .55; b2.scale.setScalar(.86); S.neon.push(b2); }
  { const L = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, pts = []; for (let i = 0; i <= 10; i++) { const t = .62 + i / 10 * (Math.PI - 1.3); pts.push(new THREE.Vector3(Math.sin(t) * 2.33 * Math.sin(a), Math.cos(t) * 1.37, Math.sin(t) * 2.33 * Math.cos(a))); } L.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .035, 4)); } /* (8xx) glowing RIBS down the hull, its rim + a belly ring: the dark saucer reads in the flyers' magenta */
    L.push(new THREE.TorusGeometry(Math.sin(.55) * 2.3 + .06, .045, 4, 32).rotateX(Math.PI / 2).translate(0, Math.cos(.55) * 1.35 + .08, 0), new THREE.TorusGeometry(1.0, .05, 4, 28).rotateX(Math.PI / 2).translate(0, -1.3, 0));
    const acc = new THREE.Mesh(mergeGeometries(L), KV.neon); acc.geometry.userData.own = 1; F.add(acc); S.neon.push(acc); }
  S.iris = []; for (let q = 0; q < 4; q++) { const h = new THREE.Group(); h.rotation.y = q * Math.PI / 2; h.position.y = -1.38; F.add(h); const hinge = new THREE.Group(); hinge.position.z = -.82; h.add(hinge); mk(HFG.petal, HVM.metal, hinge); S.iris.push(hinge); }
  S.thr = []; const M = S.M; M.thr = M.thr || [];
  for (let t = 0; t < HFB.n; t++) { const a = (t + .5) / HFB.n * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.sin(a) * HFB.r, -.2, Math.cos(a) * HFB.r); F.add(g);
    const st = mk(HFG.strut, HVM.trim, F); st.position.set(Math.sin(a) * (HFB.r - .7), -.15, Math.cos(a) * (HFB.r - .7)); st.rotation.y = a;
    const parts = [mk(HFG.nacelle, HVM.trim, g), mk(HFG.nozzle, HVM.metal, g)], plume = mk(HFG.plume, HFM.plume, g, false), ring = mk(HFG.ringOk, KV.neon, g, false); ring.position.y = .2;
    const T = { beacon: true, thr: true, S, t, i: -2 - t, g, parts, plume, ring, hp: HFB.hp, alive: !M.thr.includes(t), flashT: 0, hurt: (dmg, p) => thrHurt(T, dmg, p) }; S.thr.push(T); if (!T.alive) thrDead(T, true); }
  S.gem = mk(HVB.gem, HVM.gem, F, false); S.gem.position.y = -.1; S.gem.scale.setScalar(.6); S.gemShell = mk(HVB.gem, HVM.gemShell, S.gem, false); S.gemShell.scale.setScalar(1.35); /* (build 653) the crystal glows INSIDE, seen through the open top: the target */
  S.home = Object.assign([c.x, c.z], { hive: true }); S.cd = HIVE.first; S.sp = 'idle'; S.spT = 0; S.h = HFB.h; S.yaw = 0; S.tilt = new THREE.Quaternion(); S.bst = 'hover';
  S.B = { beacon: true, S, i: -1, alive: !M.open, hurt: (dmg, p) => fbHullHurt(S, dmg, p) };
  S.beaconAt = (p, pad) => { if (S.blown || S.falling) return null; const q = F.worldToLocal(_hY0.copy(p)); for (const T of S.thr) if (T.alive && q.distanceTo(T.g.position) < (T.hr || .9) + pad) return T;
    if (Math.hypot(q.x, q.z) < HFB.hole && q.y > -.35) return null; /* the OPEN TOP: shots + grenades fall in */
    return (q.x / (2.3 + pad)) ** 2 + (q.y / (1.5 + pad)) ** 2 + (q.z / (2.3 + pad)) ** 2 < 1 ? S.B : null; };
  S.beaconBlast = (p, R2) => { if (S.blown || S.falling) return; { const q = F.worldToLocal(_hY0.copy(p)); if (Math.hypot(q.x, q.z) < HFB.hole + .3 && q.y > -1.1 && q.y < 1.9) { /* (build 653, his: 'the top is OPEN: fly over it and drop a GRENADE into it') a blast INSIDE the pod: every thruster goes */
      hiveToast('DIRECT HIT', 'THE NEST IS GOING DOWN'); for (const T of S.thr) if (T.alive) thrHurt(T, 999, T.g.getWorldPosition(new THREE.Vector3())); return; } } for (const T of S.thr) if (T.alive && T.g.getWorldPosition(_hw).distanceTo(p) < R2 + (T.hr || .9)) thrHurt(T, HFB.blast, p.clone()); };
  // (build 675, his: "you can't land on the flying base, you just go through it -- you should be able to LAND on it or drop INTO it") COLLISION: a ring of
  // HFB.seg boxes round the open top (from the belly up to the rim: the rim walkable, the sides solid) + a FLOOR inside the hole; live STATIC boxes that
  // follow the pod each frame (fbCols); standing on one she is CARRIED with the pod's drift, bob and turn. Gone once it falls.
  S.cols = []; S.colL = [];
  for (let k = 0; k < HFB.seg; k++) { const a = k / HFB.seg * Math.PI * 2, r = (HFB.hole + 2.2) / 2; S.colL.push({ c: new THREE.Vector3(Math.sin(a) * r, .05, Math.cos(a) * r), h: [.52, 1.1, .52] }); }
  S.colL.push({ c: new THREE.Vector3(0, -.55, 0), h: [HFB.hole * .85, .18, HFB.hole * .85] });
  for (const L of S.colL) { const b = { min: new THREE.Vector3(), max: new THREE.Vector3(), sky: 1 }; S.cols.push(b); STATIC.push(b); }
  S.tick = dt => fbTick(S, dt); fbPose(S, 0); fbCols(S);
  try { warmObj(R); } catch (e) {}
  if (M.open) fbWreck(S, null, true); }
function fbPose(S, dt) { const c = S.c, t = S.t || 0, dead = S.thr.filter(T => !T.alive), lean = new THREE.Vector3();
  for (const T of dead) lean.add(T.g.position); lean.y = 0; const want = new THREE.Quaternion(); if (lean.lengthSq() > .01) { lean.normalize(); want.setFromAxisAngle(new THREE.Vector3(lean.z, 0, -lean.x), HFB.list * dead.length); }
  S.tilt.slerp(want, 1 - Math.exp(-1.5 * dt)); S.h = damp(S.h, HFB.h - dead.length * HFB.sink, 1, dt); S.yaw += dt * .15;
  S.fg.position.set(c.x + Math.sin(t * .23) * 2, c.y + S.h + Math.sin(t * 1.1) * .35, c.z + Math.cos(t * .19) * 2);
  S.fg.quaternion.setFromAxisAngle(_hY, S.yaw).premultiply(S.tilt); S.fg.updateMatrixWorld(true); }
function thrHurt(T, dmg, p) { const S = T.S; if (!T.alive || S.blown) return; T.flashT = .16; T.jolt = .18;
  // (build 676, his: "I couldn't tell if I was affecting it -- the little jets need to be FLASHING and have HIT MARKERS") every hit: a white-hot flash + a jolt,
  // a hot spark burst, a clang, the game's HIT MARKER on the reticle (12b onHit, a kill marker when it blows), the HP ring shrinks; and DAMAGE STAGES (fbTick):
  // below 2/3 it SMOKES, below 1/3 its plume SPUTTERS with flame licks
  for (let k = 0; k < 10; k++) spark(p, new THREE.Vector3(rand(-4, 4), rand(-2, 4), rand(-4, 4)), rand(.2, .45), rand(.3, .5), 8 + (k % 4), [2.8, 2.4, 1.4], { drag: 2.5 });
  sfxSet('imp_metal', .55, 1, 1.2); sfxSet('clang', .3, 1.3, 1.5);
  if (NET.coop && netCoopHive(T, dmg, p)) return; /* ONLINE CO-OP: the host's (11_net) */
  T.hp -= dmg; fbRing(T); const kill = T.hp <= 0;
  try { const tp = T.g.getWorldPosition(new THREE.Vector3()); onHit({ type: 'enemy', ref: T.hitRef || (T.hitRef = { pos: tp, h: 1, alive: true }) }, dmg, tp.clone().sub(player.pos).normalize(), 'bullet', p.clone(), { mine: true, killed: kill }); } catch (e) {}
  if (kill) hubDie(T); }
function fbRing(T) { const f = Math.max(0, T.hp / HFB.hp); if (T.ring.geometry !== HFG.ringOk) T.ring.geometry.dispose(); T.ring.geometry = f >= 1 ? HFG.ringOk : new THREE.TorusGeometry(.72, .035, 4, 24, Math.max(.05, f) * Math.PI * 2).rotateX(Math.PI / 2); }
function fbHullHurt(S, dmg, p) { const n = _hv.subVectors(p, S.fg.position).normalize(); for (let k = 0; k < 5; k++) spark(p, n.clone().multiplyScalar(rand(3, 7)).add(new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2))), rand(.15, .3), rand(.2, .35), k % 4, [2.6, 2.4, 2], { drag: 3 });
  if (!sfxSet('bh_rico', .45, .9, 1.15)) sfxSet('ping', .3, 1.3, 1.6); }
function thrDead(T, quiet) { T.alive = false; T.plume.visible = false; T.ring.visible = false; for (const m of T.parts) m.material = HVM.wreck; const M = T.S.M; if (!M.thr.includes(T.t)) M.thr.push(T.t);
  if (quiet) return; const p = T.g.getWorldPosition(new THREE.Vector3()); explode(p, 2.4, 1, .3, false);
  for (let q = 0; q < 16; q++) spark(p, new THREE.Vector3(rand(-6, 6), rand(-4, 5), rand(-6, 6)), rand(.4, .7), rand(.3, .5), 8 + (q % 4), [2.6, 1.2, .5], { drag: 2 });
  for (let q = 0; q < 8; q++) fireEmit(p.x + rand(-.4, .4), p.y - .5, p.z + rand(-.4, .4), 1.4); sfxSet('crash', .45, 1.1, 1.3); shk('misc', .3); }
function fbTick(S, dt) { const P = player;
  if (S.blown) { if (S.fireT > 0) { S.fireT -= dt; const k = S.fireT / 6; for (let q = 0; q < 3; q++) if (Math.random() < k) fireEmit(S.wreckP.x + rand(-2, 2), S.wreckP.y + .3, S.wreckP.z + rand(-2, 2), 1 + k); }
    if (S.bst === 'open' && S.gem.visible) crystalTick(S, dt); return; }
  if (S.falling) { S.vel.y -= HFB.fall * dt; S.fg.position.addScaledVector(S.vel, dt); S.fg.quaternion.premultiply(_hq.setFromAxisAngle(S.spinAx, S.spinV * dt)); S.fg.updateMatrixWorld(true);
    const f = S.fg.position, top = Math.max(groundUnder(f.x, f.z, f.y + 1), hiveTop(f.x, f.z) <= f.y ? hiveTop(f.x, f.z) : 0); if (Math.random() < .6) fireEmit(f.x + rand(-1, 1), f.y + 1, f.z + rand(-1, 1), 1.6);
    if (f.y - 1.3 <= top) fbCrash(S, top); return; }
  const ride = fbRiding(S); fbPose(S, dt); fbCols(S, ride);
  for (const T of S.thr) { if (!T.alive) continue; T.flashT -= dt; const fl = T.flashT > 0; T.ring.material = fl ? HVM.flash : S.KV.neon; for (const m of T.parts) m.material = fl ? HVM.flash : m.geometry === HFG.nozzle ? HVM.metal : HVM.trim;
    const hf = T.hp / HFB.hp, sput = hf < .34 && (S.t * 9 + T.t) % 1 < .35; T.plume.visible = !sput; T.plume.scale.set(1 + rand(-.08, .08), (1 + rand(-.2, .25)) * (hf < .34 ? .6 : 1), 1 + rand(-.08, .08));
    if (Math.random() < .35) { T.g.getWorldPosition(_hv); fireEmit(_hv.x, _hv.y - (T.fy || 1.1), _hv.z, T.fy ? .5 : .9, new THREE.Vector3(rand(-.3, .3), T.fy ? 1.2 : -3, rand(-.3, .3))); }
    if (hf < .67 && Math.random() < (hf < .34 ? .5 : .25)) { T.g.getWorldPosition(_hv); puff(_hv.clone().setY(_hv.y + .2), new THREE.Vector3(rand(-.4, .4), rand(1, 2), rand(-.4, .4)), rand(.8, 1.4), .3, 1.2, 0x5a5048, 0x2c2a28, false, .6, 1.4, .6); } /* damaged: SMOKE */
    if (hf < .34 && Math.random() < .3) { T.g.getWorldPosition(_hv); fireEmit(_hv.x + rand(-.3, .3), _hv.y + .1, _hv.z + rand(-.3, .3), 1.1); spark(_hv, new THREE.Vector3(rand(-2, 2), rand(-1, 2), rand(-2, 2)), .3, .25, 8 + Math.floor(rand(0, 4)), [2.6, 1.2, .4], { drag: 3 }); } /* critical: flame licks + sparks */
    if (T.jolt > 0) { T.jolt = Math.max(0, T.jolt - dt); T.g.position.y = (T.y0 ?? -.2) + Math.sin(T.jolt * 80) * T.jolt * .6; } }
  S.humT = (S.humT || 0) - dt; if (S.humT <= 0 && S.c.distanceTo(P.pos) < 30) { S.humT = 1.6; sfxSet('whoosh', .12, .35, .42); }
  fbSpawnTick(S, dt);
  if (S.thr.every(T => !T.alive)) { fbColsOff(S); S.falling = true; S.vel = new THREE.Vector3(rand(-1, 1), 1.5, rand(-1, 1)); S.spinAx = new THREE.Vector3(rand(-1, 1), rand(-.3, .3), rand(-1, 1)).normalize(); S.spinV = rand(1.2, 2.2);
    sfxSet('whoosh', .6, .5, .6); sfxSet('rumble', .6, .9, 1); for (const n of S.neon) n.material = HVM.flash; }
  hiveCoreBar(S); }
function fbSpawnTick(S, dt) { const P = player, K = HIVE_KINDS.flyer; let open = 0; S.spT += dt;
  if (S.sp === 'idle') { if (P.pos.distanceTo(S.c) < HIVE.wake + HFB.h && !P.down) { S.cd -= dt; if (S.cd <= 0) { if (hiveGate(S, K.mine(S.home), HIVE.roster.flyer || 3)) { S.sp = 'open'; S.spT = 0; sfxSet('whoosh', .3, .6, .7, S.c); } else S.cd = 1; } } }
  else if (S.sp === 'open') { open = Math.min(1, S.spT / .55);
    if (S.spT >= .55) { const m = S.fg.localToWorld(new THREE.Vector3(0, -1.9, 0)), F = netZoneGuest(S.c) ? null : K.spawn(m.x, m.y, m.z, S.home); if (F) { F.vel.set(rand(-1, 1), -5, rand(-1, 1)); }
      S.sp = 'close'; S.spT = 0; S.cd = F || netZoneGuest(S.c) ? rand(...HIVE.baseCd) : 1.5;
      for (let q = 0; q < 16; q++) spark(m, new THREE.Vector3(rand(-3, 3), rand(-7, -2), rand(-3, 3)), rand(.3, .6), rand(.3, .5), 8 + Math.floor(rand(0, 4)), S.KV.rgb, { drag: 2.5 });
      puff(m, new THREE.Vector3(0, -3, 0), .5, .3, 1.4, 0xffe0f4, 0xff3ab0, true, .8, 2); sfxSet('pop', .5, .9, 1.1, m); } }   /* (2033) local hearing + the voice cap */
  else if (S.sp === 'close') { open = 1 - Math.min(1, S.spT / .6); if (S.spT > .6) S.sp = 'idle'; }
  for (const h of S.iris) h.rotation.x = open * 1.2; }
function fbCrash(S, top) { const f = S.fg.position, p = new THREE.Vector3(f.x, top + .6, f.z); S.falling = false;
  explode(p, 5.5, 2.2, .6, false, 'boom', 'robot'); setTimeout(() => explode(p.clone().add(new THREE.Vector3(rand(-2, 2), 1, rand(-2, 2))), 3.5, 1.4, .4, false), 200); setTimeout(() => explode(p.clone().add(new THREE.Vector3(rand(-2, 2), 2, rand(-2, 2))), 3, 1.2, .3, false), 460);
  const P = player; if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 4.5 && Math.abs(P.pos.y - p.y) < 4 && !P.kd) { P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 3); } /* crushed under it */
  for (let q = 0; q < 50; q++) fireEmit(p.x + rand(-2.5, 2.5), p.y + rand(0, 2.5), p.z + rand(-2.5, 2.5), rand(1.4, 2.3));
  for (let q = 0; q < 34; q++) spawnDebris(p.x, p.y + rand(0, 2), p.z, rand(-10, 10), rand(3, 11), rand(-10, 10), q % 3 ? 0x2a2833 : 0x5b5866, rand(.2, .55), rand(3, 6), 10);
  for (let q = 0; q < 40; q++) spark(p, new THREE.Vector3(rand(-10, 10), rand(0, 10), rand(-10, 10)), rand(.5, .9), rand(.4, .8), 8 + Math.floor(rand(0, 4)), q % 2 ? [2.6, 1.2, .4] : S.KV.rgb, { drag: 1.5, rise: -5 });
  flash.color.setHex(0xff8030); flash.position.copy(p); flash.intensity = 140; shk('big', 1.2); haptic(80); sfxSet('crash', .8, .7, .8);
  powerBurst(p, HIVE.power.hub * 2); hiveLootBurst(p.clone().setY(p.y + 1)); hiveToast('BAUBLE NEST DOWN', 'IT HATCHES NO MORE'); S.M.open = true; S.B.alive = false; fbWreck(S, top, false); }
function fbWreck(S, top, quiet) { fbColsOff(S); const c = S.c; S.blown = true; S.B.alive = false; if (top == null) top = Math.max(groundUnder(c.x, c.z, 60), hiveTop(c.x, c.z));
  if (quiet) { S.fg.position.set(c.x, top + .9, c.z); S.fg.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, .4).normalize(), .5); } else S.fg.position.y = top + .9;
  for (const m of S.hull) m.material = HVM.wreck; for (const n of S.neon) n.visible = false; for (const T of S.thr) { T.plume.visible = T.ring.visible = false; for (const m of T.parts) m.material = HVM.wreck; } for (const h of S.iris) h.visible = false;
  S.wreckP = S.fg.position.clone(); S.fireT = quiet ? 0 : 6; S.bg = new THREE.Group(); S.bg.position.set(S.wreckP.x, top - 1.3, S.wreckP.z); S.root.add(S.bg); S.bg.add(S.gem);
  S.gem.position.set(0, quiet ? 3.1 : 2.2, 0); S.gem.quaternion.identity(); S.gem.scale.setScalar(1); S.gem.visible = !S.M.taken; S.gemT = 0; S.bst = S.M.taken ? 'clear' : 'open'; hiveCoreBar(S); }
// ================================================================ NO MORE SWARMS (build 581; his, after the full world: "absolute mayhem... I shouldn't be getting
// swarmed by 13 wasps and 13 flyers and 13 ground walkers. They need range. Maybe two types at once, definitely not more than two, most of the time one,
// because you go to a base and those enemies are around THEIR base: they have a PERIMETER. They don't walk from every angle of the map to come find you").
// Every enemy has a HOME (its base; a world enemy: its own spawn spot) and a LEASH: it engages only while she is within ENG.leash m of its home
// (flyers ENG.leashF) and gives up ENG.chase m past that -- then it goes back and idles round its home. On top, two caps, decided once a frame here:
//  * at most ENG.kinds enemy KINDS engage at once (the nearest homes first; a kind already fighting her keeps its slot while it can);
//  * at most ENG.max attackers at once (the nearest); the rest hold back at home.
// Each AI reads G.eng (04 golems / robot / kasas / wasps, 04b flyers): false = it behaves as if it cannot see her. Flat world only (the cube's own
// enemies keep their face rules). Perf panel: ENEMY LEASH and MAX KINDS ENGAGED sliders; MAX ATTACKERS.
const ENG = { leash: 35, leashF: 45, chase: 18, kinds: 2, max: 7, live: new Set(), n: 0, peak: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.eng') || 'null'); if (o) Object.assign(ENG, { leash: +o.leash || ENG.leash, kinds: +o.kinds || ENG.kinds, max: +o.max || ENG.max }); } catch (e) {}
// (build 659, his: "I'm way up on top of a building and the little robots on the ground are shooting me THROUGH the building. They shouldn't know I'm there.
// Their awareness should be capped at a distance, THREE-DIMENSIONAL, so they go wander and do something else") AWARENESS: a GROUND enemy (walker / mech /
// robot / kasa) notices her only within ENG.aware m in 3D (height counts; flyers / wasps keep their leash) AND with LINE OF SIGHT: a ray from its eye to her
// chest against the blocks + the solid boxes, rechecked ENG.losHz times a second per enemy (staggered). It remembers her for ENG.mem s after it loses sight,
// then goes back to wandering. Its shots: fired only with sight, and they stop on blocks / walls (04 mechThink / updateMechShots).
Object.assign(ENG, { aware: 24, los: true, losHz: 3, mem: 1.5, repMin: 6, repMax: 12, stagger: 3 });
try { const o = JSON.parse(localStorage.getItem('santa.eng2') || 'null'); if (o) { ENG.aware = +o.aware || ENG.aware; ENG.los = o.los !== false; if (o.repMin != null) ENG.repMin = +o.repMin; if (o.repMax != null) ENG.repMax = +o.repMax; } } catch (e) {}
const _lA = new THREE.Vector3(), _lB = new THREE.Vector3();
function engLos(a, b) { const d = a.distanceTo(b), n = Math.ceil(d / .45); for (let i = 1; i < n; i++) { _lB.lerpVectors(a, b, i / n); if ((_lB.y <= 0 && !ugAir(_lB.x, _lB.y, _lB.z)) || cellAt(_lB.x, _lB.y, _lB.z)) return false;
    for (const S of STATIC) if (!S.sky && _lB.x > S.min.x && _lB.x < S.max.x && _lB.y > S.min.y && _lB.y < S.max.y && _lB.z > S.min.z && _lB.z < S.max.z) return false; } return true; }
function engEye(G) { const X = G.robot || G.kasa; if (X && X.root) return _lA.copy(X.root.position).setY(X.root.position.y + (G.robot ? 3 : 0)); return _lA.set(G.pos.x, G.pos.y + (G.cy || .8) + .3, G.pos.z); }
function engAware(G, k) { if (k === 'flyer' || k === 'wasp') return true; const P = player, e = engEye(G), d3 = Math.hypot(P.pos.x - e.x, P.pos.y + 1.1 - e.y, P.pos.z - e.z);
  if (d3 > ENG.aware) { G._seen = 99; G._los = false; return false; }
  if (!ENG.los) { G._los = true; return true; }
  const now = clock; if (!G._losT || now >= G._losT) { G._losT = now + (1 + Math.random() * .3) / ENG.losHz; G._los = engLos(e, _lB.set(P.pos.x, P.pos.y + 1.1, P.pos.z).clone()); if (G._los) G._seenAt = now; }
  return G._los || (G._seenAt != null && now - G._seenAt < ENG.mem); }
const engKind = G => G.robot ? 'robot' : G.kasa ? 'kasa' : G.wasp ? 'wasp' : G.flyer ? 'flyer' : G.centi ? null : 'walker';
function engHome(G) { if (G.homePt) return G.homePt; const X = G.robot || G.kasa || G.wasp || G.flyer; const h = (X && X.home) || G.hiveHome || G.home; if (h) return h;
  return G._home || (G._home = [G.pos.x, G.pos.z]); }
function engTick() { const P = player; if (typeof GF !== 'undefined' && GF.kind !== 'flat') { for (const G of golems) G.eng = true; return; }
  const cand = new Map(), list = [];
  for (const G of golems) { if (!G.alive) continue; if ((G.aggroUntil || 0) > clock && !selecting && !P.down) { G.eng = true; continue; } /* (04 THE BOSS FIGHT) just hit: engaged, past the leash / awareness / kind slots */ const k = engKind(G); if (!k) continue; const h = engHome(G), dh = Math.hypot(P.pos.x - h[0], P.pos.z - h[1]), L = (k === 'flyer' ? ENG.leashF : ENG.leash) * ENG.leash / 35;
    const inR = dh < L || (G.eng && dh < L + ENG.chase); G._dh = dh; G._k = k; if (!inR || selecting || P.down) { G.eng = false; continue; }
    if (!engAware(G, k)) { G.eng = false; continue; } /* (build 659) a 3D awareness cap + line of sight */
    list.push(G); const c = cand.get(k); if (c === undefined || dh < c) cand.set(k, dh); }
  // the kinds: the ones already engaged keep their slot, then the nearest homes
  const kinds = [...cand.keys()].sort((a, b) => (ENG.live.has(b) - ENG.live.has(a)) || cand.get(a) - cand.get(b)).slice(0, ENG.kinds), ok = new Set(kinds);
  ENG.live = ok; let n = 0; list.sort((a, b) => a.pos.distanceToSquared(P.pos) - b.pos.distanceToSquared(P.pos));
  for (const G of list) { G.eng = ok.has(G._k) && n < ENG.max; if (G.eng) n++; }
  ENG.n = n; ENG.peak = Math.max(ENG.peak, n); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.eng', JSON.stringify({ leash: ENG.leash, kinds: ENG.kinds, max: ENG.max })); } catch (e) {} };
  { const sv2 = () => { try { localStorage.setItem('santa.eng2', JSON.stringify({ aware: ENG.aware, los: ENG.los, repMin: ENG.repMin, repMax: ENG.repMax })); } catch (e) {} }, b = document.createElement('button'), lb = () => b.textContent = 'ENEMY LOS ' + (ENG.los ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ENG.los = !ENG.los; lb(); sv2(); }); perfRow('ENEMIES', b); ENG._sv2 = sv2; }
  for (const [n, k, lo, hi, st] of [['ENEMY LEASH (m)', 'leash', 15, 80, 1], ['MAX KINDS ENGAGED', 'kinds', 1, 5, 1], ['MAX ATTACKERS', 'max', 2, 20, 1], ['AWARE 3D (m)', 'aware', 8, 60, 1], ['RESPAWN DELAY MIN (s)', 'repMin', 0, 30, .5], ['RESPAWN DELAY MAX (s)', 'repMax', 0, 40, .5]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = ENG[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + ENG[k]; lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { ENG[k] = +i.value; lb(); save(); if (ENG._sv2) ENG._sv2(); }); r.append(t, i); perfRow('ENEMIES', r); } }, 0);

// (build 587) A PART SHATTERS: its world box broken into the game's own rigid CHUNKS (09b chunkSpawn: they tumble, land on the ground / static tops, bounce,
// rest, sink away) in its own colour, plus small debris bits; a thin / small part only throws bits. Nothing is flung whole any more. It hides.
const _hsB = new THREE.Box3(), _hsC = new THREE.Color();
function hiveShatter(m, from, k = 1) { if (!m) return; m.updateWorldMatrix(true, true); _hsB.setFromObject(m); m.visible = false; if (_hsB.isEmpty()) return;
  const sz = _hsB.getSize(new THREE.Vector3()), ctr = _hsB.getCenter(new THREE.Vector3()), mat = Array.isArray(m.material) ? m.material[0] : m.material;
  if (m.userData.shC != null) _hsC.set(m.userData.shC); else if (mat && mat.color) _hsC.copy(mat.color); else _hsC.set(0x2a2833); const r = Math.max(_hsC.r, _hsC.g, _hsC.b); if (r > 1) _hsC.multiplyScalar(1 / r); const col = _hsC.getHex();
  const push = ctr.clone().sub(from).setY(0); if (push.lengthSq() < .01) push.set(rand(-1, 1), 0, rand(-1, 1)); push.normalize().multiplyScalar(rand(3, 6) * k).setY(rand(2, 5) * k);
  const glass = mat && mat.transparent, vol = sz.x * sz.y * sz.z, big = !glass && vol > .12 && Math.min(sz.x, sz.y, sz.z) > .12;
  if (glass) { for (let q = 0; q < 14; q++) spark(new THREE.Vector3(ctr.x + rand(-sz.x, sz.x) * .4, ctr.y + rand(-sz.y, sz.y) * .4, ctr.z + rand(-sz.z, sz.z) * .4), new THREE.Vector3(push.x + rand(-4, 4), push.y + rand(0, 4), push.z + rand(-4, 4)), rand(.4, .8), rand(.2, .4), 8 + Math.floor(rand(0, 4)), [2, 1.4, 2.2], { drag: 2, rise: -9 }); sfxSet('imp_glass', .35, .9, 1.1); } /* glass: SHARDS */
  if (big && typeof chunkSpawn === 'function') chunkSpawn(_hsB.min.clone(), _hsB.max.clone(), col, push, vol > 1.5 ? 8 : vol > .5 ? 6 : 4, .85);
  for (let q = 0, n = big ? 4 : 3; q < n; q++) spawnDebris(ctr.x + rand(-sz.x, sz.x) * .4, ctr.y + rand(-sz.y, sz.y) * .4, ctr.z + rand(-sz.z, sz.z) * .4, push.x * rand(.6, 1.4) + rand(-2, 2), push.y + rand(0, 3), push.z * rand(.6, 1.4) + rand(-2, 2), col, rand(.1, .22), rand(2.5, 4.5), 10); }
// ================================================================ ONE KIND = ONE COLOUR (build 590; his: "we should be COLOUR COORDINATING things: wasps -- make them
// YELLOW, and their base yellow"). The table every system reads (bases, generators, conduits, rings, spawn flashes, the bars, the minimap markers):
// HIVE_COLORS[kind] = { hex: '#rrggbb' (CSS / the map), rgb: [r, g, b] (HDR, for the spark sheet), neon: the shared neon material }.
const HIVE_COLORS = { flyer: { hex: '#5cf0a4', rgb: [.6, 2.4, 1.1] } /* the bauble nest: sour mint (was pink) */, wasp: { hex: '#ffe02a', rgb: [2.6, 2.3, .3] }, golem: { hex: '#3aff7a', rgb: [.6, 2.4, 1] } };
HIVE_COLORS.golem = { hex: '#ff7a5a', rgb: [2.8, 1.2, .5] }; HVK.golem.neon.color.setRGB(2.9, 1.1, .5); HVK.golem.rgb = HIVE_COLORS.golem.rgb; HVK.flyer.rgb = HIVE_COLORS.flyer.rgb; if (HVK.golem.glassM) HVK.golem.glassM.color.setRGB(1, .5, .3); /* Dec 24: the toy factory and its crabs, warm red (was pink) */ /* (build 8xx) the walker bases spawn the PINK spiders: their kind wears pink (was green) */
HIVE_COLORS.walker = HIVE_COLORS.golem;
if (typeof HORNET !== 'undefined' && HORNET.skin === 'PURPLE') { HIVE_COLORS.wasp = { hex: '#c65cff', rgb: [2.0, .8, 2.9] }; HVK.wasp.neon.color.setRGB(2.2, .85, 3.0); HVK.wasp.rgb = HIVE_COLORS.wasp.rgb; HVK.wasp.glassM.color.setRGB(.8, .38, 1); }   /* (Dec 14) HORNET SKIN PURPLE: the map / bars / sparks / its base's neon match his paint (YELLOW / OFF: the yellow below) */
else { HVK.wasp.neon.color.setRGB(3.0, 2.6, .25); HVK.wasp.rgb = HIVE_COLORS.wasp.rgb; HVK.wasp.glassM.color.setRGB(1, .88, .12); }
for (const k of ['flyer', 'wasp', 'golem']) HIVE_COLORS[k].neon = HVK[k].neon;
window.HIVE_COLORS = HIVE_COLORS;
// THE WASP MODEL, YELLOW: his GLB keeps its shapes, shading and darks; every SATURATED colour on it (the red-orange shell, the pink + cyan accents) is
// turned to the wasp yellow at the same saturation + brightness, and its bright accents glow yellow (the cyan / magenta glow keys no longer match).
function waspYellow(m) { if (!m || m.userData.waspY) return; m.userData.waspY = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float wyA = 0.; { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-4);
        wyA = smoothstep(.16, .32, sat); vec3 y = vec3(1., .8, .05); vec3 yc = mix(vec3(mx), y * mx * 1.1, min(1., sat * 1.7)); diffuseColor.rgb = mix(c, yc, wyA); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float em = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)); totalEmissiveRadiance = vec3(1., .8, .1) * em; /* its painted emissive (the pink specks) glows yellow */
        float l = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); totalEmissiveRadiance += vec3(1., .8, .1) * wyA * smoothstep(.55, .85, l) * 1.4; }`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|waspY'; }; m.needsUpdate = true; }

// (build 653) the flyer base's hull is SOLID to grenades / rockets (05 solidAt): they bounce off it or stick to it -- its open top lets them fall in
function hiveSolid(p) { for (const S of HIVE.live) if (S.style === 'flyerbase' && S.awake && !S.blown && !S.falling && Math.abs(p.x - S.fg.position.x) < 3.5 && Math.abs(p.z - S.fg.position.z) < 3.5 && S.beaconAt(p, 0) === S.B) return true; return false; }
// ================================================================ LOOT IN THE BASES (build 654; his: "pretty much every base should have some kind of loot in it... the
// crawler base: after it blows up there's a hole; the loot is NOT revealed straight away -- the ground under it is the breakable blocks you can shoot / smash,
// and the treasure is underneath"). The ground can't be dug, so the WALKER BASE leaves a HEAP of the game's own breakable blocks in its wreck (HLOOT) with a
// TREASURE CACHE (the loot crate, a glow halo) buried in its hollow middle: shoot / smash / blast in, walk into it = a burst of loot rolls from the tank table
// (volts, ammo, power-ups, orbs, sometimes a gun) + power, TREASURE. The pipe base and the flyer base pop loot with their crystal. Taken = remembered.
const HLOOT = { n: 3, h: 4, rolls: 5, base: 3 };
function hiveHeap(S, x, y, z) { const ci = Math.floor(x / CELL), ck = Math.floor(z / CELL), j0 = Math.round(y / CELL), sid = nextSid++, keys = [];
  for (let a = -HLOOT.n; a <= HLOOT.n; a++) for (let b = -HLOOT.n; b <= HLOOT.n; b++) for (let j = 0; j < HLOOT.h; j++) {
    if (Math.abs(a) <= 1 && Math.abs(b) <= 1 && j < HLOOT.h - 1) continue; /* the hollow the cache sits in */
    if (j === HLOOT.h - 1 && (Math.abs(a) === HLOOT.n || Math.abs(b) === HLOOT.n) && Math.random() < .5) continue; /* a ragged top: rubble */
    const fam = j === HLOOT.h - 1 ? 'pj5' : pickOf(Math.random, ['pj0', 'pj6', 'pj0']); addCell(ci + a, j0 + j, ck + b, FAMCOL[fam] ?? 0x56525e, sid, fam); const K = key(ci + a, j0 + j, ck + b), c = cells.get(K); if (c) { c.anchored = true; keys.push(K); } }
  cellsDirty(); if (S.D.chunk && S.D.chunk !== 1) { const ch = chunks.get(S.D.chunk); if (ch) { ch.keys.push(...keys); ch.sids.push(sid); } }
  const g = lootCrate((ci + .5) * CELL, j0 * CELL, (ck + .5) * CELL); g.scale.setScalar(1.15); const halo = new THREE.Mesh(HVG.buildRing, HVK.wasp.neon); halo.position.y = .2; halo.scale.setScalar(1.3); g.add(halo);
  S.cache = g; S.cacheP = g.position.clone(); }
function hiveCacheTick(S, dt) { const g = S.cache; if (!g || S.M.loot) return; g.rotation.y += dt * .8; g.children[g.children.length - 1].rotation.z += dt * 2;
  if (Math.random() < .2) spark(S.cacheP.clone().add(new THREE.Vector3(rand(-.4, .4), rand(.2, .9), rand(-.4, .4))), new THREE.Vector3(0, rand(.4, 1), 0), rand(.5, .9), rand(.15, .3), 4 + Math.floor(rand(0, 4)), [2.6, 2.1, .4], { drag: .5, tw: 20 });
  if (player.pos.distanceTo(_hv.copy(S.cacheP).setY(S.cacheP.y - .2)) < 1.7) { S.M.loot = true; scene.remove(g); S.cache = null; const p = S.cacheP.clone().setY(S.cacheP.y + .6);
    for (let q = 0; q < HLOOT.rolls; q++) setTimeout(() => lootRoll(p, 'tank'), q * 120); powerBurst(p, 25); hiveToast('TREASURE', 'BASE LOOTED'); if (!sfxSet('powerup', .8, 1.05, 1.15)) sfxPickup(); shk('misc', .15);
    for (let q = 0; q < 26; q++) spark(p, new THREE.Vector3(rand(-5, 5), rand(1, 7), rand(-5, 5)), rand(.5, .9), rand(.3, .6), 8 + Math.floor(rand(0, 4)), [2.6, 2.1, .4], { drag: 2, rise: -6 }); } }
function hiveLootBurst(p, n = HLOOT.base) { for (let q = 0; q < n; q++) setTimeout(() => lootRoll(p.clone(), 'tank'), 300 + q * 140); }

// (build 675) the pod's colliders: each box centred where its local point now is (the tilt is small: boxes stay square to the world)
const _fbM = new THREE.Matrix4(), _fbV = new THREE.Vector3();
function fbCols(S, ride) { if (!S.cols || S.falling || S.blown) return; S.fg.updateMatrixWorld(true);
  S.colL.forEach((L, i) => { const b = S.cols[i]; S.fg.localToWorld(_fbV.copy(L.c)); const [hx, hy, hz] = L.h; b.min.set(_fbV.x - hx, _fbV.y - hy, _fbV.z - hz); b.max.set(_fbV.x + hx, _fbV.y + hy, _fbV.z + hz); });
  if (ride) { const P = player; S.fg.localToWorld(_fbV.copy(ride)); P.pos.x = _fbV.x; P.pos.z = _fbV.z; P.pos.y = _fbV.y; } }
// she stands on one of the pod's boxes: remember her point in the pod's frame (before it moves) to carry her after
function fbRiding(S) { const P = player; if (!S.cols || !P.grounded) return null;
  for (const b of S.cols) if (Math.abs(P.pos.y - b.max.y) < .2 && P.pos.x > b.min.x - .2 && P.pos.x < b.max.x + .2 && P.pos.z > b.min.z - .2 && P.pos.z < b.max.z + .2) { S.fg.updateMatrixWorld(true); return S.fg.worldToLocal(P.pos.clone()); }
  return null; }
function fbColsOff(S) { for (const b of S.cols || []) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); } S.cols = []; S.colL = []; }

// (build 680, his: "the rate bases produce extra guys -- after you kill a guy it produces another one -- should NOT be immediate. Somewhat delayed, somewhat
// staggered... wait at least 5-10 seconds") THE REFILL GATE for every base / hive (o = its sector or hub): a kill of one of its own (its alive count drops)
// holds its refill ENG.repMin..repMax s (randomised per kill), and it never spawns twice within ENG.stagger s -- a wave's refill trickles out. Caps unchanged.
function hiveGate(o, n, cap) { if (o._n != null && n < o._n) o.refillAt = Math.max(o.refillAt || 0, clock + rand(Math.min(ENG.repMin, ENG.repMax), Math.max(ENG.repMin, ENG.repMax)));
  o._n = n; if (n >= cap || clock < (o.refillAt || 0) || clock - (o.lastSp ?? -99) < ENG.stagger) return false; o.lastSp = clock; o._n = n + 1; return true; }
// (build 742) the AIM TARGETS (09 aimRegister): the generators (hubs) and the flyer base's thrusters are objectives -- the touch assist and the ADS snap pick them
setTimeout(() => aimRegister(2, 'hive', add => { for (const S of HIVE.live) { if (!S.awake) continue;
  for (const H of S.hubs) if (H.alive) add(() => H.b0.clone().addScaledVector(H.up, HUB_H * H.k * .55), HUB_R * H.k, H);
  if (S.thr && !S.blown && !S.falling) for (const T of S.thr) if (T.alive) add(() => T.g.getWorldPosition(new THREE.Vector3()), T.hr || .9, T); } }), 0);

// (build 748, his: "you can have these guys spawning like crazy -- they're super easy. It's the WASPS that are the annoying ones") SPIDERS ARE THE FODDER:
// more spider bases (HIVEW.kinds + a spider-only roll on chunks without a sector), each keeps SPB.cap alive through a fast door that always releases one
// (the wasps keep their refill delay), and a tougher core (SPB.hp, ~3 grenades inside). Perf ENEMIES: SPIDER BASES x (new chunks), SPIDER SPAWN x. Remembered.
const SPB = { cap: 6, hp: 30, extra: .3, bases: 1, rate: 1 };
try { const o = JSON.parse(localStorage.getItem('santa.spb') || 'null'); if (o) { if (o.bases != null) SPB.bases = +o.bases; if (o.rate != null) SPB.rate = Math.max(.25, +o.rate); } } catch (e) {}
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [n, k, lo, hi] of [['SPIDER BASES x', 'bases', 0, 3], ['SPIDER SPAWN x', 'rate', .25, 4]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = .25; i.value = SPB[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + SPB[k]; lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { SPB[k] = +i.value; lb(); try { localStorage.setItem('santa.spb', JSON.stringify({ bases: SPB.bases, rate: SPB.rate })); } catch (e) {} }); r.append(t, i); perfRow('ENEMIES', r); } }, 0);
function hiveClimbDbg(n = 5, clean) { const S = HIVE.live.find(s => s.style === 'walker'); if (!S) return null; let best = null;
  if (clean) for (const G of golems.slice()) if (G.alive && !G.spider && G.pos.distanceTo(S.c) < 60) removeGolem(G); /* (debug: a quiet street for the frame) */
  for (let q = 0; q < 24; q++) { const a = q / 24 * 6.283, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), o = S.c.clone().addScaledVector(d, 6); o.y = .5; const h = worldRay(o, d, 30); if (h && h.n.y < .5 && hiveTop(h.p.x - h.n.x * .3, h.p.z - h.n.z * .3) > 6 && cellAt(h.p.x - h.n.x * .3, 4.2, h.p.z - h.n.z * .3) && cellAt(h.p.x - h.n.x * .3, 8.2, h.p.z - h.n.z * .3) && (!best || h.t < best.t)) best = { t: h.t, h, a }; }
  if (!best) return null; const W = best.h, side = new THREE.Vector3(-W.n.z, 0, W.n.x), out = [];
  for (let q = 0; q < n; q++) { walkerOut(S); const G = golems[golems.length - 1]; if (!G || !G.spider) continue; const Sp = G.spider; Sp.exitT = 0;
    Sp.P.copy(W.p).addScaledVector(W.n, .35).addScaledVector(side, (q - (n - 1) / 2) * 1.4); Sp.P.y = 0; Sp.U.set(0, 1, 0); Sp.Ut.set(0, 1, 0); Sp.F.copy(W.n).negate(); Sp.air = false; spiderPlace(G);
    G.wdir = Math.atan2(-W.n.x, -W.n.z); G.wander = 30; G.idle = false; G.homePt = [W.p.x, W.p.z]; out.push(G); }
  return { wall: [+W.p.x.toFixed(1), +W.p.z.toFixed(1)], n: [W.n.x, W.n.z], top: hiveTop(W.p.x - W.n.x * .3, W.p.z - W.n.z * .3), spiders: out.length }; }

// ================================================================ (build 763) THE NEST, READABLE. His: "you blow up all the generators, and then there needs
// to be something that makes it evident that you still need to kill the hive -- the main piece... the middle thing should PULSE... the lid that opens to let
// the wasps out stays STUCK OPEN, so you can just drop a grenade in there. And the generators... holes in the lid... throw grenades inside them."
//  * THE FLIP (nestFlip): the last generator down -> the shield drops with a beat (a hit-stop, a shock ring, a jolt, a heavy clang + a power-down / power-up).
//  * THE CUE (nestCue, while exposed): the pipe CRACKS open in light (emissive fissures up its skin) and its bands + throat PULSE in a wave that climbs it;
//    an amber edge ARROW points at it while it is off-screen (within NEST.arrowR). Shielded, it already sparks + pings off the field (the contrast).
//  * THE LID JAMS OPEN: the wasp hatch hangs open, twitching, trying to shut (a clank, sparks) -- a grenade that lands in it is SWALLOWED: a muffled thump
//    inside, then the blast bursts out of the hatch and the core goes (one shot).
//  * THE GENERATOR HOLES: every generator's lid stands vented, its heart glowing through; a grenade that drops in = an OVERLOAD (a bigger blast, a kill).
//  * Aim targets (the exposed core + its hatch); the goggles show the exposed heart big + bright. Perf ENEMIES: HIVE CORE CUE, GRENADE INTO HOLES.
const NEST = { cue: true, holes: true, arrowR: 80, hatchR: 1.15, holeR: .78, swallow: .38 };
try { const o = JSON.parse(localStorage.getItem('santa.nest') || 'null'); if (o) { NEST.cue = o.cue !== false; NEST.holes = o.holes !== false; } } catch (e) {}
const NESTG = { crack: new THREE.BoxGeometry(.05, .62, .03) };
function nestFlip(S) { if (!NEST.cue) return; const m = S.mouth.clone(); HST.t = Math.max(HST.t, .22); shk('big', .45); haptic(60);
  sfxSet('clang', .7, .45, .55); sfxSet('crash', .45, .6, .7); setTimeout(() => sfxSet('powerup', .55, .5, .6), 180);
  ringFx(m.clone().setY(S.c.y + 2.6), { kind: 'shock', r: 6, T: .55, tint: S.KV.rgb.map(v => v / 2.6) }); ringFx(m, { kind: 'shock', r: 3.5, T: .4 });
  for (let q = 0; q < 30; q++) spark(m, new THREE.Vector3(rand(-6, 6), rand(1, 8), rand(-6, 6)), rand(.4, .8), rand(.3, .55), 8 + (q % 4), S.KV.rgb, { drag: 2 }); }
function nestFx(S) { if (S.nfx) return S.nfx; const B = S.bg, KV = S.KV, mats = [0, 1, 2].map(() => KV.neon.clone()), cracks = [];
  for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283 + rand(-.15, .15), y = 1.9 + (q * 7 % 11) / 11 * (HVC.pipeTop - 2.3), r = 1.15 - (y - 1.6) / (HVC.pipeTop - 1.6) * .15 + .02, band = Math.min(2, Math.floor((y - 1.6) / (HVC.pipeTop - 1.6) * 3));
    for (let z = 0; z < 3; z++) { const m = new THREE.Mesh(NESTG.crack, mats[band]); m.position.set(Math.sin(a + z * .05) * r, y + z * .5, Math.cos(a + z * .05) * r); m.rotation.set(0, a, (z % 2 ? .5 : -.45) + rand(-.2, .2)); m.visible = false; B.add(m); cracks.push(m); } }
  return (S.nfx = { mats, cracks, base: KV.neon.color.clone(), jam: 0, tryT: rand(1, 2), t: 0 }); }
function nestCue(S, dt) { if (S.style) return; const X = S.bst === 'exposed' && !S.blown, F = X || S.nfx ? nestFx(S) : null;
  if (F) { F.t += dt; const on = X && NEST.cue; for (const m of F.cracks) m.visible = on;
    if (on) { F.mats.forEach((M, k) => { const w = .5 + .5 * Math.sin(F.t * 5.5 - k * 1.3); M.color.copy(F.base).multiplyScalar(.45 + 1.6 * w * w); }); /* the wave climbs the pipe */
      for (let k = 0; k < S.pipeNeon.length; k++) S.pipeNeon[k].material = S.coreFlash > 0 ? HVM.flash : F.mats[k % 3]; S.core[2].material = F.mats[2]; }
    else if (S.core[2].material !== HVM.cable && !S.blown) S.core[2].material = HVM.cable;
    if (X) { /* THE LID JAMS OPEN: hangs open, twitches, and now and then tries to shut -- a clank, sparks, it springs back */
      F.tryT -= dt; let o = .98 + Math.sin(F.t * 31) * .025; if (F.tryT < 0) { const u = -F.tryT / .45; o -= Math.sin(Math.min(1, u) * Math.PI) * .45; if (u >= 1) { F.tryT = rand(1.2, 2.6); sfxSet('imp_metal', .35, .7, .9);
          for (let q = 0; q < 8; q++) spark(S.mouth, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.2, .4), rand(.25, .4), q % 4, [2.6, 1.6, .5], { drag: 3 }); } }
      for (const h of S.iris) h.rotation.x = -o * 1.25; if (Math.random() < dt * 3) spark(S.mouth, new THREE.Vector3(rand(-1, 1), rand(1, 3), rand(-1, 1)), rand(.2, .4), rand(.2, .35), 8, S.KV.rgb, { drag: 2 });
      if (NEST.holes && !netZoneGuest(S.c)) nestSwallow(S.mouth, NEST.hatchR, HVC.pipeTop - .6 + S.c.y, HVC.pipeTop + 1.3 + S.c.y, q => { /* the blast bursts out of the hatch, the core goes */
        explode(q, 4, 1.6, 1.2, false, 'boom', 'robot'); ringFx(q.clone(), { kind: 'shock', r: 4, T: .45 }); for (let k = 0; k < 24; k++) spark(q, new THREE.Vector3(rand(-3, 3), rand(5, 13), rand(-3, 3)), rand(.4, .8), rand(.3, .6), 8 + (k % 4), [2.6, 1.6, .5], { drag: 1.5 });
        if (S.B.alive && S.bst === 'exposed') beaconHurt(S, (S.coreHp || HIVE.coreHp) + 1, q); }); } }
  if (NEST.holes && !netZoneGuest(S.c)) for (const H of S.hubs) if (H.alive && H.gen && !H.D.buried) { const top = _hNs.copy(H.b0).addScaledVector(H.up, (HUB_TOP + .1) * H.k);
    if (Math.random() < dt * 2.5) spark(top, H.up.clone().multiplyScalar(rand(1, 2.5)).add(new THREE.Vector3(rand(-.5, .5), 0, rand(-.5, .5))), rand(.15, .3), rand(.3, .5), 8, H.KV.rgb, { drag: 1.5 }); /* its heart breathes out of the vent */
    nestSwallow(top, NEST.holeR * H.k, top.y - .5 * H.k, top.y + 1.1 * H.k, q => { explode(q, 4.2, 1.6, 1.3, false, 'boom', 'robot'); ringFx(q.clone(), { kind: 'shock', r: 4.5, T: .5 }); /* OVERLOAD */
      for (let k = 0; k < 20; k++) spark(q, H.up.clone().multiplyScalar(rand(4, 11)).add(new THREE.Vector3(rand(-3, 3), 0, rand(-3, 3))), rand(.4, .8), rand(.3, .6), 8 + (k % 4), H.KV.rgb, { drag: 1.5 }); if (H.alive) hiveHurt(H, 999, q); }); }
  nestArrow(); }
const _hNs = new THREE.Vector3(), _hLw = new THREE.Vector3(), _hCol = new THREE.Color();
// a grenade inside the volume (within r of p's axis, between y0 and y1) drops IN: it vanishes, a muffled thump inside, then boom(p) bursts out
function nestSwallow(p, r, y0, y1, boom) { for (let i = grenades.length - 1; i >= 0; i--) { const G = grenades[i], q = G.m.position; if (G.kind === 'vortex' || q.y < y0 || q.y > y1 || Math.hypot(q.x - p.x, q.z - p.z) > r) continue;
    if (typeof nadeGone === 'function') nadeGone(G, 'swallowed by a hive nest'); scene.remove(G.m); grenades.splice(i, 1); const at = p.clone(); sfxThud(); sfxSet('imp_knock', .6, .45, .55); sfxSet('clang', .3, .4, .5); puff(at.clone(), new THREE.Vector3(0, 2, 0), .6, .4, 1.2, 0x333333, 0x111111, false, .6, 2);
    setTimeout(() => { if (!selecting) boom(at); }, NEST.swallow * 1000); } }
// the off-screen ARROW: the nearest exposed core within NEST.arrowR, while it is off the screen
function nestArrow() { let el = NEST.el, best = null, bd = NEST.arrowR; if (NEST.cue) for (const S of HIVE.live) if (!S.style && S.bst === 'exposed' && !S.blown) { const d = S.c.distanceTo(player.pos); if (d < bd) { bd = d; best = S; } }
  if (!best) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = NEST.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;border-left:16px solid transparent;border-right:16px solid transparent;border-bottom:30px solid #ffc83a;filter:drop-shadow(0 0 8px #ffb000) drop-shadow(0 0 16px #ff8a00);margin:-15px 0 0 -16px'; document.body.appendChild(el); }
  const v = _hNs.copy(best.mouth).project(camera), behind = v.z > 1, W = innerWidth, Hh = innerHeight;
  if (!behind && Math.abs(v.x) < .9 && Math.abs(v.y) < .88) { el.style.display = 'none'; return; }
  let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const a = Math.atan2(-y, x), m = 46, cx = W / 2, cy = Hh / 2, k = Math.min((cx - m) / Math.max(1e-3, Math.abs(Math.cos(a))), (cy - m) / Math.max(1e-3, Math.abs(Math.sin(a))));
  const pu = .55 + .45 * Math.sin(performance.now() / 150);
  el.style.display = 'block'; el.style.transform = 'translate(' + (cx + Math.cos(a) * k) + 'px,' + (cy + Math.sin(a) * k) + 'px) rotate(' + (a + Math.PI / 2) + 'rad) scale(' + (.85 + .3 * pu) + ')'; el.style.opacity = .5 + .5 * pu; }
setTimeout(() => aimRegister(2, 'nest', add => { for (const S of HIVE.live) if (!S.style && S.awake && S.bst === 'exposed' && !S.blown) add(() => S.mouth.clone().setY(S.c.y + HVC.pipeTop - .2), 1.3, S.B); }), 0);
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [n, k] of [['HIVE CORE CUE', 'cue'], ['GRENADE INTO HOLES', 'holes']]) { const b = document.createElement('button');
    const lb = () => b.textContent = n + ' ' + (NEST[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NEST[k] = !NEST[k]; lb(); try { localStorage.setItem('santa.nest', JSON.stringify({ cue: NEST.cue, holes: NEST.holes })); } catch (e) {} }); perfRow('ENEMIES', b); } }, 0);
// (763, debug: JAX.hive.nest('gens') kills the pipe nest's live generators but one (or all, with i = 'all'); 'hub', i drops a grenade onto generator i's vent;
// 'hatch' drops one into the nest's hatch; 'cam' returns the nest's centre + its generators' tops)
function nestDbg(c, i = 0) { const S = HIVE.live.find(s => !s.style); if (!S) return null; const live = S.hubs.filter(H => H.alive);
  if (c === 'gens') { const L = i === 'all' ? live : live.slice(1); for (const H of L) hiveHurt(H, 999, H.c.clone()); return S.hubs.filter(H => H.alive).length; }
  if (c === 'hub') { const H = live[i]; if (!H) return null; const t = H.b0.clone().addScaledVector(H.up, (HUB_TOP + 1.4) * H.k); throwGrenade(t, new THREE.Vector3(0, -1, 0)); return t.toArray(); }
  if (c === 'hatch') { const t = S.mouth.clone(); t.y += 1.5; throwGrenade(t, new THREE.Vector3(0, -1, 0)); return S.bst; }
  return { c: S.c.toArray(), bst: S.bst, hp: S.coreHp, hubs: S.hubs.map(H => [H.alive, H.gen, ...H.b0.toArray().map(v => +v.toFixed(1))]) }; }
// ================================================================ (build 8xx) THE CUBE HIVE -- the centipede's hive, a little "Death Star" over the city.
// His: "I like the cube level and want its dynamic in the real world... a much SMALLER cube with its own gravity, the hive of the CENTIPEDE. You can see it
// floating in an area. A pad under it shoots you up onto it (or jetpack up). A little centipede on it that only fights you while you're ON the cube. Pieces
// on the cube you uncover, drop grenades into and blow up... when they're all blown, the whole thing explodes, the gravity ends, and you fall back."
// Built on the orbit sandbox's GRAVITY BODIES (00b gravOrbit / orbTake, 05e czRoundBox / czPaint): ONE rounded cube body over a street crossing, its own
// pull (the rounded-box field: continuous over edges + corners), not rotating. Behind ?sb=cubehive until its cost is measured (perf report).
//  * THE BODY: CHV.h half size (integer: the centipede's 1 m lattice), floats with its bottom CHV.lift up -- raised clear of the tallest roof in its
//    footprint (chvFit re-checks as the chunks load). Past CHV.lod m a 12-triangle silhouette replaces the rounded body.
//  * THE PAD under it (the street): step on = launched straight up into the cube's capture band (she lands on the underside / the nearest face); a jetpack
//    climb into the band captures her too (gravOrbit).
//  * THE CENTIPEDE: spawned on its top face when she is first captured; it only hunts her while the cube owns her (cenTarget), walks every face.
//  * THE PORTS (CHV.ports faces: top, +x, -z, -x, +z, bottom): an ARMOURED HATCH (shoot / smash it: CHV.portHp) -> the plates fly off, a glowing HOLE ->
//    a grenade dropped in (swallowed: a thump, then the blast) or a rocket / blast at it -> it BLOWS. The base bar reads PORTS n / N.
//  * THE FINALE: the last port -> CHV.charge s of build-up (the paint glows hot and flickers, alarms, shakes, sparks off the edges) -> it EXPLODES (a flash,
//    shock rings, chunks flung under gravity), the field switches OFF (she's let go: her frame turns upright as she falls), loot rains, CUBE HIVE DESTROYED.
//  * Perf ENEMIES: CUBE SIZE, CUBE HEIGHT, CUBE PORTS, CUBE GRAVITY (applied on the next load), CUBE CENTIPEDE ON / OFF.
const CHV = { on: /[?&]sb=cubehive\b/.test(location.search), at: [40, -24], /* (a scan of the hub: the open patch -- roofs within 11 m <= 3 m) */ h: 9, r: 1.5, lift: 32, g: .95, ports: 3, cent: true, portHp: 8, pull: 10, lod: 85, charge: 2.6, built: false, t: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.chv') || 'null'); if (o) for (const k of ['h', 'lift', 'ports', 'g', 'cent', 'pull']) if (o[k] != null) CHV[k] = o[k]; } catch (e) {}
const CHVF = [[0, 1, 0], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [0, -1, 0]];
const CHVG = { plate: new THREE.BoxGeometry(1.15, .32, 2.3), ring: new THREE.TorusGeometry(1.05, .16, 6, 20).rotateX(Math.PI / 2), hole: new THREE.CircleGeometry(.86, 20).rotateX(-Math.PI / 2), well: new THREE.CylinderGeometry(.86, .86, .5, 16, 1, true).translate(0, -.25, 0), bolt: new THREE.CylinderGeometry(.09, .09, .1, 6) };
function chvTopAt(x, z, r) { let t = 0; /* the tallest ROOF in the footprint: block cells + static boxes (not the sky pads, not its own body) */
  for (const B of STATIC) if (B !== CHV.st && !B.sky && !B.cz && B.max.x > x - r && B.min.x < x + r && B.max.z > z - r && B.min.z < z + r && B.max.y < 120) t = Math.max(t, B.max.y);
  for (let a = -r; a <= r; a += 1) for (let b = -r; b <= r; b += 1) for (let j = Math.floor(90 / CELL); j > t / CELL; j--) if (cellAt(x + a, j * CELL + CELL / 2, z + b)) { t = Math.max(t, (j + 1) * CELL); break; }
  return t; }
function chvBuild() { const [x, z] = CHV.at, h = Math.round(CHV.h), P = player; CHV.h = h; CHV.built = true;
  const gy = hiveTop(x, z), bottom = Math.max(CHV.lift, chvTopAt(x, z, h + 2) + 10), c = new THREE.Vector3(x, Math.round(bottom + h), z);
  const mats = CZFACES.map(f => new THREE.MeshStandardMaterial({ map: czPaint(f), roughness: .85, metalness: .05, emissive: new THREE.Color(f.base), emissiveIntensity: .25 }));
  mats.forEach(m => m.map.repeat.set(1.75 * h / 7, 1.75 * h / 7)); CHV.mats = mats;
  const body = new THREE.Mesh(czRoundBox(h, CHV.r), mats); body.position.copy(c); body.castShadow = body.receiveShadow = true; scene.add(body); CHV.mesh = body;
  const lo = new THREE.Mesh(new THREE.BoxGeometry(2 * h, 2 * h, 2 * h), new THREE.MeshBasicMaterial({ color: 0x2a1840 })); lo.position.copy(c); lo.visible = false; scene.add(lo); CHV.lo = lo;
  const B = CHV.B = { c, h, r: CHV.r, mesh: body }; CHV.st = { min: c.clone().subScalar(h), max: c.clone().addScalar(h), m: null, cz: 1, czI: 0 }; STATIC.push(CHV.st);
  // the PAD on the street under it
  const pad = new THREE.Group(); pad.position.set(x, gy + .02, z); scene.add(pad); CHV.pad = pad; CHV.padY = gy;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, .09, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .6, 1.9), toneMapped: false })); ring.rotation.x = Math.PI / 2; pad.add(ring); CHV.ring = ring;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32), new THREE.MeshBasicMaterial({ color: 0xff3ab0, transparent: true, opacity: .35, toneMapped: false })); disc.rotation.x = -Math.PI / 2; pad.add(disc);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.2, bottom - gy, 12, 1, true).translate(0, (bottom - gy) / 2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, .2, .6), transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pad.add(beam); CHV.beam = beam;
  // the gravity: the world + this one body (the orbit sandbox's numbers, its capture band just under the cube)
  GF.cube.c.copy(c); GF.cube.h = h; GF.cube.r = CHV.r; GF.hs = h; GF.g = CHV.g; if (GF.rc) GF.rc.lift = 0;
  GF.orb = { bodies: [B], ws: [], own: 'world', y0: 0, ceil: 1e4, band: 12, R: CHV.pull, B: CHV.pull / 2, /* (8xx) the world pulls at full strength at ANY height: the cube wins within ~.7 R of its skin (a pad shot or a jetpack climb is caught), and jetting ~.8 R off it breaks free (she falls to the city) */ gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: new THREE.Vector3(x + 6, gy, z + 8) };
  // the PORTS
  CHV.port = []; for (let i = 0; i < Math.max(1, Math.min(6, CHV.ports)); i++) { const n = new THREE.Vector3(...CHVF[i]), pc = c.clone().addScaledVector(n, h), g = new THREE.Group(); g.position.copy(pc); g.quaternion.setFromUnitVectors(_hY, n); scene.add(g);
    const neon = HVK.flyer.neon.clone(), mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
    mk(CHVG.ring, HVM.metal); const hole = mk(CHVG.hole, neon); hole.position.y = .05; hole.visible = false; /* the glowing HOLE shows when the plates come off */
    const plates = [-1, 1].map(s => { const m = mk(CHVG.plate, HVM.trim); m.position.set(s * .58, .16, 0); return m; });
    const plM = HVM.trim.clone(); for (const m of plates) m.material = plM; /* its own: the plates glow hotter as they're shot */
    const Pt = { i, n, pc, g, neon, plates, plM, plC: plM.color.clone(), hole, st: 'armour', hp: CHV.portHp, t: rand(0, 6) }; Pt.T = { beacon: true, S: null, alive: true, port: Pt, hurt: (d, p) => chvPortHurt(Pt, d, p) }; CHV.port.push(Pt); }
  const S = CHV.S = { D: { id: 'cubehive', kind: 'flyer', style: 'cubehive' }, M: { open: false }, style: 'cubehive', hubs: [], c, awake: true, t: 0, bst: 'sealed', blown: false,
    beaconAt: (p, pad) => { for (const Pt of CHV.port) { if (Pt.st === 'blown') continue; const q = _hv.subVectors(p, Pt.pc), hn = q.dot(Pt.n); if (hn < -.7 - pad || hn > .9 + pad) continue; if (q.addScaledVector(Pt.n, -hn).length() < 1.4 + pad) return Pt.T; } return null; },
    beaconBlast: (p, R) => { for (const Pt of CHV.port) { const d = p.distanceTo(Pt.pc); if (Pt.st === 'open' && d < R * .6 + 1.3) chvPortBlow(Pt); else if (Pt.st === 'armour' && d < R + 1.2) chvPortHurt(Pt, 5, Pt.pc.clone().lerp(p, .4)); } },
    tick: null }; for (const Pt of CHV.port) Pt.T.S = S; S.B = { alive: true }; HIVE.live.push(S);
  if (!CHV.placed) { CHV.placed = true; P.pos.set(x, gy, z + 9); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); }
  try { warmObj(body); for (const Pt of CHV.port) warmObj(Pt.g); } catch (e) {} }
function chvFit() { const B = CHV.B; if (!B || CHV.dead) return; const top = chvTopAt(B.c.x, B.c.z, B.h + 2), want = Math.round(Math.max(CHV.lift, top + 10) + B.h); if (want <= B.c.y) return; /* a tall roof loaded under it: lift it clear */
  const dy = want - B.c.y; B.c.y = want; CHV.mesh.position.y += dy; CHV.lo.position.y += dy; CHV.st.min.y += dy; CHV.st.max.y += dy; for (const Pt of CHV.port) { Pt.pc.y += dy; Pt.g.position.y += dy; }
  if (GF.orb && GF.orb.own === 'world') GF.cube.c.copy(B.c); const b = CHV.beam; b.geometry.dispose(); b.geometry = new THREE.CylinderGeometry(.5, 1.2, B.c.y - B.h - CHV.padY, 12, 1, true).translate(0, (B.c.y - B.h - CHV.padY) / 2, 0); }
function chvPortHurt(Pt, dmg, p) { if (Pt.st !== 'armour') { if (Pt.st === 'open') { for (let q = 0; q < 3; q++) spark(p, new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.15, .3), rand(.2, .3), q, [2.6, .7, 1.9], { drag: 3 }); sfxSet('ping', .25, 1.2, 1.5); } return; }
  p = Pt.pc.clone().addScaledVector(Pt.n, .4).add(new THREE.Vector3(rand(-.5, .5), rand(-.5, .5), rand(-.5, .5))); /* sparks on the hatch (the hit point may be in her local frame) */
  Pt.hp -= dmg; Pt.jolt = .15; CHV.S.hit = clock; { const k = 1 - Math.max(0, Pt.hp) / CHV.portHp; Pt.plM.color.copy(Pt.plC).lerp(_hCol.setRGB(2.4, .7, .2), k * .8); if (Pt.plM.emissive) Pt.plM.emissive.setRGB(k * 1.6, k * .45, k * .1); } /* the DAMAGE STAGE: it glows hotter */
  for (let q = 0; q < 5; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .4), rand(.25, .4), q % 4, [2.6, 1.6, .5], { drag: 3 }); sfxSet('imp_metal', .5, .8, 1); if (Math.random() < .4) sfxSet('clang', .3, 1, 1.2);
  if (Pt.hp <= 0) { Pt.st = 'open'; Pt.hole.visible = true; const from = Pt.pc.clone().addScaledVector(Pt.n, -1); for (const m of Pt.plates) hiveShatter(m, from, 1.2); sfxSet('crash', .45, .9, 1); sfxSet('powerup', .35, .8, .9); shk('misc', .15);
    for (let q = 0; q < 16; q++) spark(Pt.pc, Pt.n.clone().multiplyScalar(rand(3, 8)).add(new THREE.Vector3(rand(-3, 3), rand(-3, 3), rand(-3, 3))), rand(.3, .6), rand(.3, .5), 8 + (q % 4), [2.6, .6, 1.9], { drag: 2 }); } }
function chvPortBlow(Pt) { if (Pt.st === 'blown') return; Pt.st = 'blown'; Pt.T.alive = false; const q = Pt.pc.clone().addScaledVector(Pt.n, .6);
  explode(q, 4, 1.5, 1, false, 'boom', 'robot'); ringFx(q.clone(), { kind: 'shock', r: 5, T: .5, normal: Pt.n }); ringFx(q.clone(), { kind: 'shock', r: 3, T: .35 }); shk('big', .5); haptic(50);
  for (let k = 0; k < 30; k++) spark(q, Pt.n.clone().multiplyScalar(rand(5, 13)).add(new THREE.Vector3(rand(-4, 4), rand(-4, 4), rand(-4, 4))), rand(.4, .8), rand(.3, .6), 8 + (k % 4), k % 2 ? [2.6, 1.6, .5] : [2.6, .6, 1.9], { drag: 1.5 });
  Pt.hole.material = HVM.dead; CHV.fireP = (CHV.fireP || []).concat([{ p: q, t: 3 }]);
  const left = CHV.port.filter(o => o.st !== 'blown').length; CHV.S.hit = clock; if (!left) { CHV.S.bst = 'charging'; CHV.chargeT = 0; sfxSet('powerup', .8, .4, .45); } }
function chvSwallow(Pt) { for (let i = grenades.length - 1; i >= 0; i--) { const G = grenades[i], q = _hNs.subVectors(G.m.position, Pt.pc), hn = q.dot(Pt.n); if (G.kind === 'vortex' || hn < -.9 || hn > 1.6) continue;
    if (q.addScaledVector(Pt.n, -hn).length() > 1.0) continue; if (typeof nadeGone === 'function') nadeGone(G, 'swallowed by a cube-hive port'); scene.remove(G.m); grenades.splice(i, 1); sfxThud(); sfxSet('imp_knock', .6, .45, .55); Pt.st = 'eating';
    setTimeout(() => { if (Pt.st === 'eating') { Pt.st = 'open'; chvPortBlow(Pt); } }, NEST.swallow * 1000); return; } }
function chvTick(dt) { const P = player, S = CHV.S, B = CHV.B; CHV.t += dt; S.t += dt; S.awake = true;
  if (CHV.t < 12 && Math.floor(CHV.t) !== Math.floor(CHV.t - dt)) chvFit();
  CHV.ring.rotation.z += dt * 2; CHV.beam.material.opacity = CHV.dead || (GF.orb && GF.orb.own === 0) ? 0 : .1 + .05 * Math.sin(CHV.t * 3); /* (it hides while she's on the cube) */
  const far = camera.position.distanceTo(B.c) > CHV.lod && !CHV.dead, hd = !!CHV.hideDbg; CHV.mesh.visible = !far && !CHV.dead && !hd; CHV.lo.visible = far && !hd; for (const Pt of CHV.port) Pt.g.visible = !CHV.dead && !hd; CHV.pad.visible = !hd;
  // THE PAD: up into the capture band (a straight-up shot: she lands on the underside)
  if (!CHV.dead && GF.kind === 'flat' && P.grounded && Math.hypot(P.pos.x - CHV.pad.position.x, P.pos.z - CHV.pad.position.z) < 1.5 && Math.abs(P.pos.y - CHV.padY) < 1.5) {
    const up = B.c.y - B.h - CHV.padY + 2; P.vel.set(0, Math.sqrt(2 * GRAV * up), 0); P.grounded = false; P.jumps = 1; P.air = .1; P.jumpT = 0; sfxLaunch();
    for (let q = 0; q < 16; q++) puff(new THREE.Vector3(P.pos.x + rand(-.6, .6), CHV.padY + .1, P.pos.z + rand(-.6, .6)), new THREE.Vector3(rand(-1, 1), rand(4, 9), rand(-1, 1)), rand(.2, .4), .08, .02, 0xffe6f6, 0xff3ab0, true, 1, 1.5); }
  const on = !!(GF.orb && GF.orb.own === 0); if (on && !CHV.wasOn && CHV.cent && !CHV.dead && !(CHV.cen && CHV.cen.alive) && typeof spawnCentipede === 'function' && CEN.on) { /* its keeper wakes */
    const a = rand(0, 6.28), C = spawnCentipede(new THREE.Vector3(B.c.x + Math.sin(a) * (B.h - 3), B.c.y + B.h, B.c.z + Math.cos(a) * (B.h - 3)), 10); if (C) { C.chv = true; CHV.cen = C; } }
  if (on && !CHV.wasOn) JET.fuel = Math.max(JET.fuel, JET.max); if (on && P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 3); /* (8xx, his: 'I can't get off') on the cube she always has a jetpack: jet away from it to break free */
  CHV.wasOn = on; if (on) CHV.landT = 0;
  // the ports: idle twitch, the open ones glow + swallow grenades
  for (const Pt of CHV.port) { Pt.t += dt; if (Pt.jolt > 0) { Pt.jolt -= dt; Pt.g.position.copy(Pt.pc).addScaledVector(Pt.n, Math.sin(Pt.jolt * 90) * Pt.jolt * .3); }
    if (Pt.st === 'open' || Pt.st === 'eating') { const w = .5 + .5 * Math.sin(Pt.t * 6); Pt.neon.color.setRGB(2.6, .6, 1.9).multiplyScalar(.5 + 1.3 * w); if (NEST.holes) chvSwallow(Pt);
      if (Math.random() < dt * 4) spark(Pt.pc, Pt.n.clone().multiplyScalar(rand(1, 3)), rand(.2, .4), rand(.25, .4), 8, [2.6, .6, 1.9], { drag: 1.5 }); } }
  for (const F of CHV.fireP || []) if (F.t > 0) { F.t -= dt; if (Math.random() < .6) fireEmit(F.p.x + rand(-.6, .6), F.p.y, F.p.z + rand(-.6, .6), 1 + F.t / 3); }
  // the FINALE
  if (S.bst === 'charging') { CHV.chargeT += dt; const k = Math.min(1, CHV.chargeT / CHV.charge); shk('misc', .1 + .3 * k);
    for (const m of CHV.mats) m.emissiveIntensity = .25 + k * 2.2 * (.6 + .4 * Math.sin(CHV.t * (14 + 20 * k)));
    if (Math.floor(CHV.chargeT * 4) !== Math.floor((CHV.chargeT - dt) * 4)) flyBeep(B.c, Math.floor(CHV.chargeT * 4) % 2 ? 660 : 990, .25, true);
    for (let q = 0; q < 3; q++) { const e = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)), ax = Math.floor(rand(0, 3)); e.setComponent(ax, Math.sign(e.getComponent(ax)) || 1); const p = B.c.clone().addScaledVector(e.clampScalar(-1, 1), B.h);
      spark(p, e.multiplyScalar(rand(3, 8)), rand(.3, .6), rand(.3, .5), 8 + q, [2.6, 1.4, .6], { drag: 2 }); }
    if (CHV.chargeT >= CHV.charge) chvBoom(); }
  if (CHV.dead && CHV.landT != null && P.grounded && GF.kind === 'flat') { const p = P.pos.clone(); for (let q = 0; q < 14; q++) puff(p.clone().setY(p.y + .1), new THREE.Vector3(rand(-3, 3), rand(.5, 2), rand(-3, 3)), rand(.3, .6), .2, .6, 0xffffff, 0xff3ab0, true, .8, 1.5); sfxThud(); shk('misc', .15); CHV.landT = null; } /* the soft landing */
  hiveCoreBar(S); }
function chvBoom() { const S = CHV.S, B = CHV.B, P = player, c = B.c.clone(); S.bst = 'open'; S.blown = true; S.B.alive = false; CHV.dead = true; CHV.landT = 0;
  // the gravity lets go: she is the world's again (her frame turns upright as she falls), the body leaves every list
  if (GF.orb) { if (GF.orb.own === 0) orbTake('world', P); GF.orb.bodies.length = 0; GF.orb.ceil = 1e4; } /* the world's pull, full strength at any height: she falls */ const j = STATIC.indexOf(CHV.st); if (j >= 0) STATIC.splice(j, 1);
  for (const C of centis) if (C.chv) { for (const s of C.segs) { s.G.alive = false; const i = golems.indexOf(s.G); if (i >= 0) golems.splice(i, 1); } C.alive = false; }
  CHV.mesh.visible = false; CHV.lo.visible = false; for (const Pt of CHV.port) Pt.g.visible = false;
  flash.color.setHex(0xff60d0); flash.position.copy(c); flash.intensity = 200; shk('big', 1.2); haptic(90); HST.t = Math.max(HST.t, .25);
  explode(c, 6, 2, .5, false, 'boom', 'robot'); sfxSet('crash', .9, .6, .7); sfxSet('boom', .8, .5, .6);
  for (let k = 0; k < 4; k++) setTimeout(() => explode(c.clone().add(new THREE.Vector3(rand(-B.h, B.h), rand(-B.h, B.h), rand(-B.h, B.h))), 4, 1.3, .3, false), 120 + k * 160);
  ringFx(c.clone(), { kind: 'shock', r: B.h * 2.6, T: .7 }); ringFx(c.clone(), { kind: 'shock', r: B.h * 1.6, T: .5, normal: new THREE.Vector3(1, 0, 0) }); ringFx(c.clone(), { kind: 'shock', r: B.h * 1.6, T: .5, normal: new THREE.Vector3(0, 0, 1) });
  const n = 3, s = 2 * B.h / n; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let d = 0; d < n; d++) { const mn = new THREE.Vector3(c.x - B.h + a * s, c.y - B.h + b * s, c.z - B.h + d * s), mx = mn.clone().addScalar(s), mid = mn.clone().add(mx).multiplyScalar(.5);
      const push = mid.clone().sub(c).normalize().multiplyScalar(rand(6, 14)); push.y += rand(2, 8); if (typeof chunkSpawn === 'function') chunkSpawn(mn, mx, CZFACES[(a + b * 2 + d) % 6].base ? new THREE.Color(CZFACES[(a + b + d) % 6].base).getHex() : 0x3a2160, push, 4, .8); }
  for (let q = 0; q < 60; q++) spark(c, new THREE.Vector3().randomDirection().multiplyScalar(rand(8, 22)), rand(.6, 1.2), rand(.5, .9), 8 + (q % 4), q % 2 ? [2.6, .6, 1.9] : facE([.6, 2.4, 2.6]), { drag: 1.2, rise: -6 });
  const g = new THREE.Vector3(c.x, CHV.padY + 1, c.z); setTimeout(() => { hiveLootBurst(g.clone(), 14); powerBurst(g.clone().setY(g.y + 2), HIVE.power.crystal); }, 900);
  hiveToast('CUBE HIVE DESTROYED', 'THE GRAVITY IS GONE'); }
BANNER.msg['CUBE HIVE DESTROYED'] = ['CUBE HIVE', 'DESTROYED'];
// its hook in the hive loop: built once the city is there, ticked with the hives (its S lives in HIVE.live: hits / blasts / melee reach the ports)
function chvLoop(dt) { if (!CHV.on || selecting) return; if (!CHV.built) { CHV.wait = (CHV.wait || 0) + dt; if (CHV.wait > 1.2) { try { chvBuild(); } catch (e) { CHV.err = String(e && e.stack || e).slice(0, 300); CHV.on = false; console.warn('cubehive', e); } } return; } chvTick(dt); } /* ticked here, near or far (the LOD + the pad) */
setTimeout(() => aimRegister(2, 'cubehive', add => { if (!CHV.built || CHV.dead) return; for (const Pt of CHV.port) if (Pt.st !== 'blown') add(() => Pt.pc.clone().addScaledVector(Pt.n, .4), 1.3, Pt.T); }), 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.chv', JSON.stringify({ h: CHV.h, lift: CHV.lift, ports: CHV.ports, g: CHV.g, cent: CHV.cent, pull: CHV.pull })); } catch (e) {} };
  for (const [n, k, lo, hi, st] of [['CUBE SIZE (half m)', 'h', 6, 12, 1], ['CUBE HEIGHT m', 'lift', 20, 50, 1], ['CUBE PORTS', 'ports', 1, 6, 1], ['CUBE GRAVITY', 'g', .5, 1.5, .05], ['CUBE PULL RANGE m', 'pull', 6, 18, 1]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = CHV[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + CHV[k] + ' (reload)'; lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { CHV[k] = +i.value; lb(); save(); }); r.append(t, i); perfRow('ENEMIES', r); }
  const b = document.createElement('button'), lb = () => b.textContent = 'CUBE CENTIPEDE ' + (CHV.cent ? 'ON' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHV.cent = !CHV.cent; lb(); save(); }); perfRow('ENEMIES', b); }, 0);
// (debug) JAX.hive.cube('info' | 'pad' (put her on the pad) | 'open', i | 'blow', i | 'nade', i (a grenade dropped onto port i) | 'all' (blow every port))
function chvDbg(c, i = 0) { if (!CHV.built) return { on: CHV.on, wait: CHV.wait, err: CHV.err }; const Pt = CHV.port[i], P = player;
  if (c === 'pad') { P.pos.set(CHV.pad.position.x, CHV.padY + .05, CHV.pad.position.z); P.vel.set(0, 0, 0); return true; }
  if (c === 'shootL' && Pt) { if (GF.kind === 'flat') return 'not on the cube'; const w = Pt.pc.clone().addScaledVector(Pt.n, .3), l = gfL(w, new THREE.Vector3()), was = GF.local; GF.local = true; let T; try { T = hiveAt(l, .15); if (T) hiveHurt(T, 1, l.clone()); } finally { GF.local = was; } return [!!T, Pt.hp, Pt.st]; }
  if (c === 'away') { const B = CHV.B, d = P.pos.clone().sub(B.c).normalize(); P.pos.copy(B.c).addScaledVector(d, B.h * 1.8 + i); P.vel.copy(d).multiplyScalar(2); return P.pos.toArray().map(v => +v.toFixed(1)); }
  if (c === 'shoot' && Pt) { const T = hiveAt(Pt.pc.clone().addScaledVector(Pt.n, .3), .15); if (T) hiveHurt(T, 1, Pt.pc.clone()); return [!!T, Pt.hp, Pt.st]; }
  if (c === 'open' && Pt) { chvPortHurt(Pt, 999, Pt.pc.clone()); return Pt.st; } if (c === 'blow' && Pt) { if (Pt.st === 'armour') chvPortHurt(Pt, 999, Pt.pc.clone()); chvPortBlow(Pt); return CHV.S.bst; }
  if (c === 'all') { for (const o of CHV.port) chvDbg('blow', o.i); return CHV.S.bst; }
  if (c === 'scan') { const out = [], [x0, z0] = i || [0, 0]; for (let x = x0 - 64; x <= x0 + 64; x += 8) for (let z = z0 - 64; z <= z0 + 64; z += 8) { if (!chunks.has(Math.floor((x + 16) / 32) + ',' + Math.floor((z + 16) / 32)) && !chunks.has(Math.round(x / 32) + ',' + Math.round(z / 32))) continue; out.push([x, z, +chvTopAt(x, z, 11).toFixed(1), +hiveTop(x, z).toFixed(1)]); } out.sort((a, b) => a[2] - b[2]); return { n: out.length, best: out.slice(0, 15), keys: [...chunks.keys()].slice(0, 30) }; }
  if (c === 'perf') { const r = renderer.info.render; return { calls: r.calls, tris: r.triangles, hidden: !!CHV.hideDbg, far: CHV.lo.visible }; } if (c === 'hide') { CHV.hideDbg = !!i; return CHV.hideDbg; }
  if (c === 'nade' && Pt) { throwGrenade(Pt.pc.clone().addScaledVector(Pt.n, 1.4), Pt.n.clone().multiplyScalar(-2)); return Pt.st; }
  return { c: CHV.B.c.toArray(), h: CHV.B.h, own: GF.orb && GF.orb.own, kind: GF.kind, bst: CHV.S.bst, ports: CHV.port.map(o => o.st), pos: P.pos.toArray().map(v => +v.toFixed(1)), cen: !!(CHV.cen && CHV.cen.alive), padY: CHV.padY }; }

// ================================================================ (build 8xx) THE FALSE BOTTOM. His: "the BURIED TREASURE... isn't actually underground, it's above
// ground, covered by some bricks that aren't there until you blow up the hut. It should be literally UNDER the ground, and the ground layer is made of bricks
// like a FALSE BOTTOM." The city's ground is one flat plane (nothing can be dug into it), so the walker base now stands on its own BRICK GROUND: an unbreakable
// plinth HPL.h (3 m: a mound, a stair down from the door) under the hut + a little apron, a step at the door (static boxes: grenades / the base's own blast never chew it). The hut's floor IS its top. In the middle, a real CAVITY (3.5 m square, 3 m down to
// the street; a jump pad in its corner throws her back out) holds the treasure; its lid is the FALSE BOTTOM -- flush with the floor, a touch lighter, a dark seam round it (a sharp eye sees it). Until the base dies it is floor like the rest (she walks on it, it stops shots). When the hut blows the false bottom gives way: the lid
// shatters into the pit (chunks, dust, a thud, the treasure jingle) and the crate glows down in the hole -- drop in to take it.
// FUTURE (his): this pit is the ENTRANCE to an UNDERGROUND TUNNEL SYSTEM (found with the goggles' x-ray) -- keep its walls free for a doorway.
const HPL = { h: 3.0, apron: .3, hole: 1.75, lid: .3, stepH: .5, stepD: .7, padV: 0 }; /* (build 8xx, his: 'the chamber should go DEEPER... WIDER... you definitely need to be able to go down into it') a 3 m mound, a 3.5 m hole */
const HPLM = { base: new THREE.MeshStandardMaterial({ color: 0x5a5463, roughness: .92, metalness: .05 }), lid: new THREE.MeshStandardMaterial({ color: 0x625a6c, roughness: .9, metalness: .05 }), seam: new THREE.MeshBasicMaterial({ color: 0x1c1822 }), pit: new THREE.MeshBasicMaterial({ color: 0x0c0a10, side: THREE.BackSide }) };
function walkerPlinth(S) { if (S.plinth) return; const c = S.c, f = Math.round((S.D.face || 0) / (Math.PI / 2)) & 3, odd = f & 1, hx = (odd ? HWB.d : HWB.w) / 2 + HPL.apron, hz = (odd ? HWB.w : HWB.d) / 2 + HPL.apron, a = HPL.hole, H = HPL.h, y0 = c.y;
  const g = new THREE.Group(); scene.add(g); const cols = [];
  const fB = FMF.on ? { [HPLM.base.id]: [], [HPLM.lid.id]: [] } : null; /* (1525) FLAT MAT FIX: the blocks gather into one painted draw (01_world fmMesh) */
  const blk = (x0, z0, x1, z1, ya, yb, mat) => { if (fB) { fB[mat.id].push([c.x + x0, y0 + ya, c.z + z0, c.x + x1, y0 + yb, c.z + z1]); const col = { min: new THREE.Vector3(c.x + x0, y0 + ya, c.z + z0), max: new THREE.Vector3(c.x + x1, y0 + yb, c.z + z1), surf: 'concrete' }; STATIC.push(col); cols.push(col); return [null, col]; }
    const m = new THREE.Mesh(HWG.box, mat); m.scale.set(x1 - x0, yb - ya, z1 - z0); m.position.set(c.x + (x0 + x1) / 2, y0 + (ya + yb) / 2, c.z + (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; g.add(m);
    const col = { min: new THREE.Vector3(c.x + x0, y0 + ya, c.z + z0), max: new THREE.Vector3(c.x + x1, y0 + yb, c.z + z1), surf: 'concrete' }; STATIC.push(col); cols.push(col); return [m, col]; };
  // the brick ground round the CAVITY (four blocks), the cavity's floor is the street (y0)
  blk(-hx, -hz, -a, hz, 0, H, HPLM.base); blk(a, -hz, hx, hz, 0, H, HPLM.base); blk(-a, a, a, hz, 0, H, HPLM.base); blk(-a, -hz, a, -a, 0, H, HPLM.base);
  // a STEP at the door
  /* the STAIR down from the door: HPL.stepH risers, HPL.stepD treads, out in front */
  const fw = [[0, 1], [1, 0], [0, -1], [-1, 0]][f], sw = HWB.dw / 2 + .5, nS = Math.round(H / HPL.stepH) - 1;
  for (let q = 1; q <= nS; q++) { const top = H - q * HPL.stepH, o0 = (q - 1) * HPL.stepD, o1 = q * HPL.stepD; if (fw[0]) { const x0 = fw[0] > 0 ? hx + o0 : -hx - o1; blk(x0, -sw, x0 + HPL.stepD, sw, 0, top, HPLM.base); } else { const z0 = fw[1] > 0 ? hz + o0 : -hz - o1; blk(-sw, z0, sw, z0 + HPL.stepD, 0, top, HPLM.base); } }
  // the FALSE BOTTOM: a lid flush with the floor, a touch lighter, a dark seam round it
  let [lid, lidCol] = blk(-a, -a, a, a, H - HPL.lid, H, HPLM.lid);
  if (fB) { /* the mound + the stair: bolted grey stone, a violet cast (the street's light); the TREADS get a lighter nosing course; the false bottom a touch lighter (as before) */
    g.add(fmMesh(fB[HPLM.base.id], 0, [.74, .69, .86], 'concrete')); lid = fmMesh(fB[HPLM.lid.id], 0, [.86, .81, .98], 'concreteLid'); lid.userData.shC = 0x7a7088; g.add(lid);
    const fw0 = [[0, 1], [1, 0], [0, -1], [-1, 0]][f], sw0 = HWB.dw / 2 + .5, nS0 = Math.round(H / HPL.stepH) - 1, N = [], nd = .16, nh = .035;
    for (let q = 1; q <= nS0; q++) { const tp = y0 + H - q * HPL.stepH, o = q * HPL.stepD; /* the front lip of tread q: o metres out from the mound */
      if (fw0[0]) { const xe = fw0[0] > 0 ? c.x + hx + o : c.x - hx - o, xi = xe - fw0[0] * nd; N.push([Math.min(xe, xi), tp, c.z - sw0, Math.max(xe, xi), tp + nh, c.z + sw0]); }
      else { const ze = fw0[1] > 0 ? c.z + hz + o : c.z - hz - o, zi = ze - fw0[1] * nd; N.push([c.x - sw0, tp, Math.min(ze, zi), c.x + sw0, tp + nh, Math.max(ze, zi)]); } }
    g.add(fmMesh(N, 3, [1.25, 1.2, 1.1], 'nosing')); } const seam = new THREE.Mesh(HWG.box, HPLM.seam); seam.scale.set(2 * a + .06, .02, 2 * a + .06); seam.position.set(c.x, y0 + H - .005, c.z); g.add(seam);
  const pit = new THREE.Mesh(HWG.box, HPLM.pit); pit.scale.set(2 * a - .02, H - .02, 2 * a - .02); pit.position.set(c.x, y0 + H / 2, c.z); pit.visible = false; g.add(pit); /* the hole's dark walls, once open */
  // the way OUT: a jump pad on the pit floor, in a corner (lit once the lid is gone)
  const pad = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 6, 24).rotateX(Math.PI / 2), HVK.golem.neon); const pp = new THREE.Vector3(c.x + (-fw[0] - fw[1]) * (a - .7), y0 + .05, c.z + (-fw[1] + fw[0]) * (a - .7)); /* the back corner, away from the door */ pad.position.copy(pp); pad.visible = false; g.add(pad);
  { const L = [], e = .06, top = y0 + H + .02; for (const [x0, z0, x1, z1] of [[-hx, -hz, hx, -hz], [-hx, hz, hx, hz], [-hx, -hz, -hx, hz], [hx, -hz, hx, hz]]) L.push(new THREE.BoxGeometry(Math.abs(x1 - x0) + e, e, Math.abs(z1 - z0) + e).translate(c.x + (x0 + x1) / 2, top, c.z + (z0 + z1) / 2));
    for (let q = 1; q <= nS; q++) { const tp = y0 + H - q * HPL.stepH + .02, o = q * HPL.stepD - HPL.stepD; if (fw[0]) { const x = fw[0] > 0 ? c.x + hx + o : c.x - hx - o; L.push(new THREE.BoxGeometry(e, e, 2 * sw).translate(x, tp, c.z)); } else { const z = fw[1] > 0 ? c.z + hz + o : c.z - hz - o; L.push(new THREE.BoxGeometry(2 * sw, e, e).translate(c.x, tp, z)); } }
    var plNeon = new THREE.Mesh(mergeGeometries(L), HVK.golem.neon); plNeon.geometry.userData.own = 1; g.add(plNeon); } /* (8xx) the mound's top edge + every stair nosing glow pink: the base reads from afar, at night */
  S.plinth = { g, cols, lid, lidCol, seam, pit, pad, padP: pp, bottom: y0, a, neon: plNeon }; c.y += H; /* the hut stands on it */ }
// the pit, once open: the jump pad throws her back up to the floor (she can never be stuck down there)
function walkerPitTick(S, dt) { const P0 = S.plinth; if (!P0 || P0.lid.visible) return; const P = player; P0.pad.visible = true; P0.pad.rotation.y += dt * 3; P0.pad.scale.setScalar(1 + .08 * Math.sin(S.t * 6));
  if (P.grounded && P.pos.y < P0.bottom + .6 && Math.hypot(P.pos.x - P0.padP.x, P.pos.z - P0.padP.z) < .6) { const vy = Math.sqrt(2 * GRAV * (HPL.h + 1.4)), T = vy / GRAV * 1.6, dx = Math.sin(S.face), dz = Math.cos(S.face), tx = S.c.x + dx * (HWB.d / 2 + 1.2), tz = S.c.z + dz * (HWB.d / 2 + 1.2); P.vel.set((tx - P.pos.x) / T, vy, (tz - P.pos.z) / T); /* up and OUT through the doorway, onto the top of the stair */ P.grounded = false; P.jumps = 1; P.air = .1; sfxLaunch();
    for (let q = 0; q < 10; q++) puff(P0.padP.clone(), new THREE.Vector3(rand(-1, 1), rand(3, 7), rand(-1, 1)), rand(.2, .4), .08, .02, 0xeafff0, 0x3aff7a, true, 1, 1.4); } }
function walkerReveal(S, quiet) { if (S.cache || S.M.loot || !S.plinth) return; const P0 = S.plinth, x = S.c.x, z = S.c.z, y0 = P0.bottom;
  if (P0.lid.visible) { const i = STATIC.indexOf(P0.lidCol); if (i >= 0) STATIC.splice(i, 1); P0.seam.visible = false; P0.pit.visible = true;
    if (quiet) P0.lid.visible = false; else { hiveShatter(P0.lid, new THREE.Vector3(x, y0 + HPL.h + 2, z), .4); for (let q = 0; q < 10; q++) puff(new THREE.Vector3(x + rand(-.7, .7), y0 + HPL.h, z + rand(-.7, .7)), new THREE.Vector3(rand(-1, 1), rand(.5, 2), rand(-1, 1)), rand(.4, .7), .3, 1.2, 0xcfc4b8, 0x6a6058, false, .6, 2); } }
  const g = lootCrate(x, y0 + .02, z); g.scale.setScalar(.9); const halo = new THREE.Mesh(HVG.buildRing, HVK.wasp.neon); halo.position.y = .2; halo.scale.setScalar(1.1); g.add(halo); /* down IN the hole */
  S.cache = g; S.cacheP = g.position.clone().setY(y0 + .6); const glow = new THREE.Mesh(HVG.buildRing, HVK.wasp.neon); glow.position.y = -.4; glow.scale.setScalar(2.2); g.add(glow); /* lit at the bottom: a neon ring under it */
  if (!quiet) { sfxThud(); sfxSet('imp_knock', .7, .5, .6); setTimeout(() => { if (typeof hiveJingle === 'function') hiveJingle(); }, 350); shk('misc', .2);
    for (let q = 0; q < 18; q++) spark(new THREE.Vector3(x, y0 + .3, z), new THREE.Vector3(rand(-1.5, 1.5), rand(2, 6), rand(-1.5, 1.5)), rand(.5, .9), rand(.25, .45), 4 + (q % 4), [2.6, 2.1, .4], { drag: 1.5 }); } }
// ================================================================ (build 8xx) GRIM'S CIGAR. His: "the new hero is GRIM... he smokes a CIGAR, on the title screen AND
// in game": a cigar on his Head bone at the corner of his mouth (a slight droop, dark leaf + a gold band), its tip an EMBER that brightens + fades in slow
// puffs (an emissive tip, no glow ball). SMOKE: thin curling WISPS rise off the tip -- soft cards (a canvas wisp texture) that stretch, roll and fade,
// drifting up + with the wind, inheriting a little of his motion; every few seconds a bigger EXHALE from his mouth. One instanced draw (CIG.n cards, a
// per-card alpha), unlit (it reads at night). Its own loop (it runs on the title too). Perf LOOK: GRIM CIGAR ON / OFF (santa.cigar); the mouth is found
// in his face geometry (cigMouth, below).
const CIG = { on: true, id: 'hero_new', off: [0, 0, 0], droop: .26, turn: .42, side: 1, len: .11, r: .0105, n: 72, life: [3.0, 4.4], rise: .34, puffT: [4, 7], smoke: true, dens: 1, t: 0, puff: 0 }; /* (build 9xx) off: cm from the MOUTH found in his face geometry (cigMouth); droop / turn: radians */
try { if (localStorage.getItem('santa.cigar') === '0') CIG.on = false; if (localStorage.getItem('santa.cigsmoke') === '0') CIG.smoke = false; const d = parseFloat(localStorage.getItem('santa.cigdens')); if (d >= 0 && d <= 3) CIG.dens = d; } catch (e) {}
try { const o = JSON.parse(localStorage.getItem('santa.cigar2') || 'null'); if (o && o.off) { CIG.off = o.off; CIG.droop = o.droop; CIG.turn = o.turn; } } catch (e) {} /* (9xx) a fresh key: the old hand-tuned santa.cigarAt is ignored */
function cigTex() { /* (9xx, his: 'fat billowing smoke') a soft PUFF: overlapping blurred blobs, a curl of denser smoke through it */ const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.filter = 'blur(6px)';
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, r = 18 + (k % 3) * 6, x = 64 + Math.cos(a) * r * .8, y = 64 + Math.sin(a) * r * .7, R = 22 + (k % 4) * 5, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 34); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function cigTexWisp() { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.filter = 'blur(3px)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round';
  for (let k = 0; k < 3; k++) { g.lineWidth = 7 - k * 2; g.globalAlpha = .55 - k * .12; g.beginPath(); for (let y = 120; y >= 8; y -= 4) { const x = 32 + Math.sin(y * .07 + k) * (6 + (120 - y) * .12) + k * 3; y === 120 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
// (9xx, his: "the cigar is nowhere near his mouth -- it's just floating") THE MOUTH, FROM HIS FACE: the skinned vertices bound to his Head bone, in the BIND pose
// (bindMatrix: metres, the model's frame -- +Z forward, +Y up), give the nose tip (the front-most point of the head's middle band) and the chin / beard
// bottom (the lowest front point); the mouth sits a third of the way from the nose down to the chin, on the face's front surface, its corner a quarter of
// the face's width out. That point + the cigar's direction are carried into the Head bone's LOCAL frame through its boneInverse -- so any armature scale
// (his ~.01) or title / game scale rides along, nothing in centimetres is guessed. CIG.off / droop / turn (perf sliders) nudge it from there.
function cigMouth(rec) { const head = rec.head; let M = null; rec.scene.traverse(o => { if (o.isSkinnedMesh && o.skeleton.bones.includes(head) && (!M || o.geometry.attributes.position.count > M.geometry.attributes.position.count)) M = o; }); if (!M) return null;
  const hi = M.skeleton.bones.indexOf(head), P = M.geometry.attributes.position, SI = M.geometry.attributes.skinIndex, SW = M.geometry.attributes.skinWeight, v = new THREE.Vector3(), H = [];
  for (let i = 0; i < P.count; i++) { let w = 0; for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) === hi) w += SW.getComponent(i, c); if (w < .45) continue; H.push(v.fromBufferAttribute(P, i).applyMatrix4(M.bindMatrix).clone()); }
  if (H.length < 30) return null; let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const p of H) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
  const Hh = y1 - y0, cx = (x0 + x1) / 2; let nose = null; for (const p of H) if (p.y > y1 - .62 * Hh && p.y < y1 - .38 * Hh && Math.abs(p.x - cx) < .25 * (x1 - x0) && (!nose || p.z > nose.z)) nose = p;
  let zMin = 1e9; for (const p of H) zMin = Math.min(zMin, p.z); const front = nose.z - .35 * (nose.z - zMin); let yc = nose.y; for (const p of H) if (p.z > front && Math.abs(p.x - cx) < .3 * (x1 - x0)) yc = Math.min(yc, p.y);
  const my = nose.y - .34 * (nose.y - yc); let mz = -1e9; for (const p of H) if (Math.abs(p.y - my) < .04 * Hh && Math.abs(p.x - cx) < .3 * (x1 - x0)) mz = Math.max(mz, p.z);
  const at = new THREE.Vector3(cx + CIG.side * .22 * (x1 - x0) / 2 + CIG.off[0] / 100, my + CIG.off[1] / 100, mz - .012 + CIG.off[2] / 100);   /* the corner of the lips, on the surface (bind space, metres) */
  const dir = new THREE.Vector3(CIG.side * Math.sin(CIG.turn), -Math.sin(CIG.droop), Math.cos(CIG.turn)).normalize();
  const BI = M.skeleton.boneInverses[hi], pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); BI.decompose(pos, q, sc);
  const lp = at.clone().applyMatrix4(BI), ld = dir.clone().applyQuaternion(q).normalize(), lq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ld);
  return { p: lp, q: lq, k: sc.x, stat: { n: H.length, Hh: +Hh.toFixed(3), nose: nose.toArray().map(t => +t.toFixed(3)), chin: +yc.toFixed(3), mouth: at.toArray().map(t => +t.toFixed(3)), width: +(x1 - x0).toFixed(3) } }; }
function cigBuild(rec) { const head = rec.head; if (!head) return null; const Mo = cigMouth(rec); if (!Mo) return null; const k = Mo.k, g = new THREE.Group();   /* k: bone units per metre (bind space) */
  g.position.copy(Mo.p); g.quaternion.copy(Mo.q); head.add(g); CIG.stat = Mo.stat;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(CIG.r * k, CIG.r * .9 * k, CIG.len * k, 10).rotateX(Math.PI / 2).translate(0, 0, CIG.len / 2 * k), new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: .8 })); g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(CIG.r * 1.08 * k, CIG.r * 1.08 * k, .012 * k, 10).rotateX(Math.PI / 2).translate(0, 0, .03 * k), new THREE.MeshStandardMaterial({ color: 0xc8962a, roughness: .4, metalness: .6 })); g.add(band);
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(CIG.r * .85 * k, CIG.r * .88 * k, .006 * k, 10).rotateX(Math.PI / 2).translate(0, 0, (CIG.len + .003) * k), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .7, .15), toneMapped: false })); g.add(ash);
  const tip = new THREE.Object3D(); tip.position.set(0, 0, (CIG.len + .01) * k); g.add(tip); const mouth = new THREE.Object3D(); mouth.position.set(0, 0, .005 * k); g.add(mouth);
  for (const m of [body, band]) m.castShadow = true; return { g, ash, tip, mouth, rec }; }
function cigPlace(rec) { const Mo = cigMouth(rec); if (!Mo || !rec.cig) return; rec.cig.g.position.copy(Mo.p); rec.cig.g.quaternion.copy(Mo.q); CIG.stat = Mo.stat; }
function cigSmoke() { if (CIG.mesh) return; const geo = new THREE.PlaneGeometry(1, 1); const N = CIG.n, a = new Float32Array(N); geo.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 1));
  const mat = new THREE.MeshBasicMaterial({ map: cigTex(), color: new THREE.Color(.82, .82, .86), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aA; varying float vA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = aA;'); sh.fragmentShader = 'varying float vA;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= vA;'); };
  const m = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; m.count = 0; m.renderOrder = 7; scene.add(m); CIG.mesh = m; CIG.aA = a; CIG.p = []; for (let i = 0; i < N; i++) CIG.p.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, L: 1, s0: .03, s1: .2, roll: 0, w: 0, big: 0 }); }
const _cgA = new THREE.Vector3(), _cgB = new THREE.Vector3(), _cgM = new THREE.Matrix4(), _cgQ = new THREE.Quaternion(), _cgS = new THREE.Vector3(), _cgZ = new THREE.Vector3(0, 0, 1), _cgL = new THREE.Vector3();
function cigEmit(at, v, big) { const P = CIG.p.find(o => !o.on) || CIG.p.reduce((a, b) => a.t / a.L > b.t / b.L ? a : b); P.on = true; P.p.copy(at); P.v.copy(v); P.t = 0; P.L = rand(...CIG.life) * (big ? .8 : 1); P.s0 = big ? .1 : .05; P.s1 = (big ? rand(.7, 1.0) : rand(.42, .62)) * (.7 + .3 * CIG.dens); P.roll = rand(-.6, .6); P.w = rand(.6, 1.6) * (Math.random() < .5 ? -1 : 1); P.big = big; }
function cigTick(dt) { const rec = typeof RECS !== 'undefined' && RECS[charId], mine = !!(rec && rec.def && rec.def.id === CIG.id && rec.head);
  if (mine && !rec.cig && !rec.cigTry) { rec.cigTry = 1; rec.cig = cigBuild(rec); } /* once (the face scan walks his vertices) */ if (rec && rec.cig) rec.cig.g.visible = CIG.on && mine;
  if (mine && rec.cig && CIG.dirty) { CIG.dirty = false; cigPlace(rec); } /* a slider moved: re-placed from the mouth */
  for (const k in RECS) { const R = RECS[k]; if (R && R.cig && R !== rec) R.cig.g.visible = false; }
  const live = CIG.on && mine && rec.cig; if (!CIG.mesh && !live) return; cigSmoke(); CIG.t += dt;
  { const want = selecting && typeof stage !== 'undefined' ? stage : scene; if (CIG.mesh.parent !== want) { want.add(CIG.mesh); for (const P of CIG.p) P.on = false; } } /* (9xx, his: 'not making smoke on the title') the title draws its own STAGE scene: the smoke lives where he is */
  if (live) { const C = rec.cig; CIG.puff = Math.max(0, CIG.puff - dt * .6); if (Math.random() < dt * .35) CIG.puff = 1; /* a draw on it: the ember brightens, then settles */
    const e = .55 + .45 * Math.sin(CIG.t * 1.3) * .3 + CIG.puff * .9; C.ash.material.color.setRGB(2.2 * e + .3, .55 * e + .1, .12 * e); C.tip.getWorldPosition(_cgA); const wind = typeof WEA !== 'undefined' && WEA.wind ? WEA.wind : .4;
    const mv = C.last ? _cgL.subVectors(_cgA, C.last).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 3) : _cgL.set(0, 0, 0); C.last = (C.last || new THREE.Vector3()).copy(_cgA);
    C.em = (C.em || 0) + dt * (CIG.smoke ? CIG.dens : 0); if (C.em > .09) { C.em = 0; cigEmit(_cgA, _cgB.set(rand(-.05, .05) + wind * .05, CIG.rise * rand(.8, 1.2), rand(-.05, .05)).addScaledVector(mv, .25), 0); } /* the PLUME: soft puffs off the ember, every ~.09 s x density */
    C.ex = (C.ex == null ? rand(...CIG.puffT) : C.ex) - dt; if (C.ex <= 0 && CIG.smoke) { C.ex = rand(...CIG.puffT); C.mouth.getWorldPosition(_cgB); const fw = _cgS.set(0, 0, 1).applyQuaternion(C.g.getWorldQuaternion(_cgQ)).setY(0).normalize();
      for (let q = 0; q < 7; q++) cigEmit(_cgB, fw.clone().multiplyScalar(rand(.35, .6)).add(_cgA.set(rand(-.08, .08), rand(.12, .25), rand(-.08, .08))).addScaledVector(mv, .3), 1); } }
  // the cards: rise, slow, stretch, roll, fade; billboards that roll about the view axis (the curl), stretched tall
  const M = CIG.mesh, cq = camera.quaternion; let n = 0;
  for (const P of CIG.p) { if (!P.on) continue; P.t += dt; const u = P.t / P.L; if (u >= 1) { P.on = false; continue; }
    P.v.multiplyScalar(Math.exp(-dt * (P.big ? 1.2 : .45))); P.v.y += dt * (P.big ? .1 : .06); P.v.x += Math.sin(CIG.t * .9 + P.roll * 9) * dt * .1; P.v.z += Math.cos(CIG.t * .8 + P.roll * 7) * dt * .08; /* curls + spreads */ P.p.addScaledVector(P.v, dt);
    const s = P.s0 + (P.s1 - P.s0) * Math.sqrt(u), a = (u < .1 ? u / .1 : Math.pow(1 - (u - .1) / .9, 1.4)) * (P.big ? .42 : .34); /* billows: grows, thins out */
    _cgQ.copy(cq).multiply(new THREE.Quaternion().setFromAxisAngle(_cgZ, P.roll + P.w * u)); _cgM.compose(P.p, _cgQ, _cgS.set(s, s * (P.big ? .85 : 1.05), 1)); M.setMatrixAt(n, _cgM); CIG.aA[n] = a; n++; }
  M.count = n; M.instanceMatrix.needsUpdate = true; M.geometry.attributes.aA.needsUpdate = true; M.visible = n > 0; }
{ let last = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t; try { cigTick(dt); } catch (e) { if (!CIG.err) { CIG.err = 1; console.warn('cigar', e); } } }; requestAnimationFrame(loop); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'GRIM CIGAR ' + (CIG.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CIG.on = !CIG.on; lb(); try { localStorage.setItem('santa.cigar', CIG.on ? '1' : '0'); } catch (e) {} }); perfRow('LOOK', b);
  { const b2 = document.createElement('button'), l2 = () => b2.textContent = 'GRIM CIGAR SMOKE ' + (CIG.smoke ? 'ON' : 'OFF'); l2(); b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CIG.smoke = !CIG.smoke; l2(); try { localStorage.setItem('santa.cigsmoke', CIG.smoke ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b2);
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' }); const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px';
    inp.type = 'range'; inp.min = 0; inp.max = 3; inp.step = .1; inp.value = CIG.dens; inp.style.flex = '1'; const l3 = () => t.textContent = 'CIGAR SMOKE DENSITY ' + CIG.dens; l3(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { CIG.dens = +inp.value; l3(); try { localStorage.setItem('santa.cigdens', CIG.dens); } catch (er) {} }); r.append(t, inp); perfRow('LOOK', r); }
  const sv = () => { try { localStorage.setItem('santa.cigar2', JSON.stringify({ off: CIG.off, droop: CIG.droop, turn: CIG.turn })); } catch (e) {} CIG.dirty = true; };
  for (const [n, get, set, lo, hi, st] of [['GRIM CIGAR SIDE cm', () => CIG.off[0], v => CIG.off[0] = v, -6, 6, .5], ['GRIM CIGAR UP cm', () => CIG.off[1], v => CIG.off[1] = v, -6, 6, .5], ['GRIM CIGAR FWD cm', () => CIG.off[2], v => CIG.off[2] = v, -4, 6, .5], ['GRIM CIGAR DROOP', () => CIG.droop, v => CIG.droop = v, -.4, .9, .02], ['GRIM CIGAR TURN', () => CIG.turn, v => CIG.turn = v, -.2, 1.2, .02]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px'; inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = get(); inp.style.flex = '1';
    const lb2 = () => t.textContent = n + ' ' + (+get().toFixed(2)); lb2(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { set(+inp.value); lb2(); sv(); }); r.append(t, inp); perfRow('LOOK', r); }
  if (window.JAX) window.JAX.cigar = CIG; CIG.meshes = () => { const R = RECS[charId], o = []; R.scene.traverse(m => { if (m.isMesh) o.push([m.name, m.visible, m.isSkinnedMesh ? m.skeleton.bones.length : 0, m.geometry.attributes.position.count, [].concat(m.material).map(x => x.type + (x.map ? ':' + (x.map.image ? (x.map.image.width + 'x' + x.map.image.height) : 'noimg') : '')).join('|')]); }); return { vis: R.scene.visible, parent: !!R.scene.parent, o, err: renderer.getContext().getError() }; }; CIG.plain = () => { const R = RECS[charId]; let n = 0; R.scene.traverse(m => { if (m.isSkinnedMesh && m.material && m.material.map) { const c = m.material.clone(); c.map = null; c.color.setHex(0x8a6a50); c.alphaTest = 0; c.transparent = false; c.onBeforeCompile = () => {}; m.material = c; n++; } }); return n; }; /* (debug: his body without its texture -- a headless check) */ CIG.where = () => { const R = RECS[charId]; if (!R || !R.head) return null; R.scene.updateMatrixWorld(true); const h = R.head.getWorldPosition(new THREE.Vector3()), q = R.head.getWorldQuaternion(new THREE.Quaternion()); const bq = R.scene.getWorldQuaternion(new THREE.Quaternion()), bf = new THREE.Vector3(0, 0, 1).applyQuaternion(bq).setY(0).normalize(); let tip = null; if (R.cig) tip = R.cig.tip.getWorldPosition(new THREE.Vector3()).toArray(); return { id: charId, bf: bf.toArray(), tip, head: h.toArray(), fw: new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray(), up: new THREE.Vector3(0, 1, 0).applyQuaternion(q).toArray(), cig: !!R.cig, n: CIG.mesh ? CIG.mesh.count : 0, stat: CIG.stat }; }; }, 0);
