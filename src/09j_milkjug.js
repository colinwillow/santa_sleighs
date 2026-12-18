// ================================================================ MILK JUG GRENADES (SANTA b120, his: the little milk jugs on Santa's belt ARE the grenades)
// Cyanide's grenade throw, re-skinned: a glass MILK JUG, Molotov-style. It tumbles in flight, SHATTERS on its first hit (no fuse wait), keeps the grenade's
// block-breaking blast, sprays glass + a white milk splash with a glass + splash sound, and leaves a burning PUDDLE that hurts enemies standing in it for a few s.
// Everything tunable lives in JUG (he's still deciding the details). The jug is lane B's models/props/milk_jug.glb (b119, cut from his own belt bottle;
// SANTA b125) put into the shared grenade mesh (05 nadeGeo / nadeMat), so the jug in his hand and the thrown one match; the primitive lathe jug below is
// only the fallback while it loads. On SANTA one of his three belt bottles (bottle 0, the prop's own) HIDES while a jug is in his hand (SANTA.md).
const JUG = {
  on: (() => { try { return localStorage.getItem('santa.milkjug') !== '0'; } catch (e) { return true; } })(),
  impact: true, /* shatter on the first hit (false = Cyanide's bounce + fuse) */
  spin: 2.2, /* tumble: x the grenade's own spin */
  blastR: 3.0, blastPower: 1.2, blastLaunch: 1.7, /* the grenade's blast (breaks blocks), unchanged by default */
  shards: 14, shardSize: .06, shardCol: 0xdff3ff, /* glass */
  splash: 22, splashCol: 0xfffaf0, /* milk spray puffs */
  puddleR: 1.7, puddleT: 4.0, puddleCol: 0xf4f1e6, /* the burning puddle: radius m, seconds */
  burnEvery: .5, burnDmg: 1, flameRate: 10, /* damage tick (s), damage per tick (a grenade blast = 3), flame puffs a second */
  vol: { glass: .7, splash: .55 },
  file: './models/props/milk_jug.glb', scale: 1, /* the prop is 0.28 m at his file size */
  belt: { min: [-0.330, 0.613, 0.242], max: [-0.180, 0.902, 0.391], pad: .01, back: 1.5 }, /* bottle 0's rest box (SANTA.md); back = s before it is on his belt again */
};
// ---- the stand-in jug: a milk-white glass body (lathe) + neck + a handle, ~0.3 m tall like the grenade it replaces
function jugGeo() {
  const P = [[0, -.15], [.10, -.15], [.115, -.135], [.118, .03], [.1, .075], [.06, .105], [.045, .125], [.05, .135], [.05, .155], [0, .155]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(P, 14), h = new THREE.TorusGeometry(.055, .016, 6, 12, Math.PI * 1.25); h.rotateZ(-Math.PI * .62); h.translate(.1, .03, 0);
  const g = mergeGeometries([body.toNonIndexed(), h.toNonIndexed()]); g.computeVertexNormals(); return g; }
function jugApply() { if (!JUG.on) return; try { nadeGeo.copy(jugGeo()); nadeGeo.computeBoundingSphere(); nadeMat.color.setHex(0xf6f4ee); nadeMat.roughness = .18; nadeMat.metalness = .05; nadeMat.emissive = new THREE.Color(0x2a2824); nadeMat.needsUpdate = true; } catch (e) { console.warn('[milkjug]', e); } }
jugApply();

// ---- the real jug (lane B): its one mesh re-centred on its middle (the grenade spins about its centre), its texture onto the grenade material
function jugGlb() { if (!JUG.on || typeof gltfLoader === 'undefined') return; gltfLoader.load(JUG.file + '?v=' + BUILD, g => { try { let m = null; g.scene.traverse(o => { if (!m && o.isMesh) m = o; }); if (!m) return;
    g.scene.updateMatrixWorld(true); const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z); if (JUG.scale !== 1) geo.scale(JUG.scale, JUG.scale, JUG.scale);
    if (!geo.attributes.normal) geo.computeVertexNormals(); nadeGeo.copy(geo); nadeGeo.computeBoundingSphere();
    const M = m.material; nadeMat.map = M.map || null; nadeMat.color.setHex(0xffffff); nadeMat.emissive = new THREE.Color(0x141210); nadeMat.roughness = M.roughness != null ? Math.min(M.roughness, .35) : .3; nadeMat.metalness = 0; nadeMat.needsUpdate = true; JUG.glb = true;
  } catch (e) { console.warn('[milkjug] glb', e); } }, undefined, e => console.warn('[milkjug] glb load', e)); }
jugGlb();
// ---- the BELT BOTTLE (SANTA.md): bottle 0 is a loose part of his body mesh weighted to RightUpLeg; found at load as the connected parts whose bind-pose
// vertices all fall in its rest box (Draco reorders vertices, so no index list survives), collapsed to one point while a jug is in his hand
const JBELT = { rec: null, mesh: null, idx: null, orig: null, hid: false, t: 0 };
function jugBeltFind(rec) { JBELT.rec = rec; JBELT.mesh = null; JBELT.idx = null; let sk = null; rec.scene.traverse(o => { if (o.isSkinnedMesh && (!sk || o.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = o; }); if (!sk) return;
  const P = sk.geometry.attributes.position, I = sk.geometry.index, n = P.count, B = JUG.belt, lo = B.min.map(v => v - B.pad), hi = B.max.map(v => v + B.pad), par = new Int32Array(n);
  for (let i = 0; i < n; i++) par[i] = i; const find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  { const W = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000), j = W.get(k); if (j == null) W.set(k, i); else par[find(i)] = find(j); } }   /* weld: UV / Draco splits share a position */
  if (I) for (let t = 0; t < I.count; t += 3) { const a = find(I.getX(t)), b = find(I.getX(t + 1)), c = find(I.getX(t + 2)); par[b] = a; par[find(c)] = a; }
  rec.scene.updateMatrixWorld(true); const M = new THREE.Matrix4().copy(rec.scene.matrixWorld).invert().multiply(sk.matrixWorld), _v = new THREE.Vector3();   /* mesh-local -> the model's own space (the boxes' space) */
  const inside = new Map(); for (let i = 0; i < n; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(M); const r = find(i), x = _v.x, y = _v.y, z = _v.z, ok = x >= lo[0] && x <= hi[0] && y >= lo[1] && y <= hi[1] && z >= lo[2] && z <= hi[2]; const e = inside.get(r) || { all: true, v: [] }; e.all = e.all && ok; e.v.push(i); inside.set(r, e); }
  const idx = []; for (const e of inside.values()) if (e.all && e.v.length >= 12) idx.push(...e.v);
  if (idx.length < 60 || idx.length > 600) { { const bb = new THREE.Box3(); for (let i = 0; i < n; i++) bb.expandByPoint(_v.fromBufferAttribute(P, i).applyMatrix4(M)); let inB = 0; const comp = []; for (const e of inside.values()) { const k = e.v.filter(i => { _v.fromBufferAttribute(P, i).applyMatrix4(M); return _v.x >= lo[0] && _v.x <= hi[0] && _v.y >= lo[1] && _v.y <= hi[1] && _v.z >= lo[2] && _v.z <= hi[2]; }).length; inB += k; if (k) comp.push(k + '/' + e.v.length); } console.warn('[milkjug] belt bottle not found cleanly:', idx.length, 'verts; in box', inB, 'comps', comp.slice(0, 12).join(' '), 'idx', !!I, 'n', n, 'body box', bb.min.toArray().map(v => +v.toFixed(2)), bb.max.toArray().map(v => +v.toFixed(2))); } return; }
  JBELT.mesh = sk; JBELT.idx = Int32Array.from(idx); JBELT.orig = Float32Array.from(idx.flatMap(i => [P.getX(i), P.getY(i), P.getZ(i)])); }
function jugBeltSet(hide) { const S = JBELT; if (!S.mesh || hide === S.hid) return; S.hid = hide; const P = S.mesh.geometry.attributes.position, c = [0, 0, 0];
  if (hide) { for (let k = 0; k < S.idx.length; k++) for (let a = 0; a < 3; a++) c[a] += S.orig[k * 3 + a] / S.idx.length; for (const i of S.idx) P.setXYZ(i, c[0], c[1], c[2]); }
  else S.idx.forEach((i, k) => P.setXYZ(i, S.orig[k * 3], S.orig[k * 3 + 1], S.orig[k * 3 + 2])); P.needsUpdate = true; }
function jugBeltTick(dt) { if (!JUG.on || charId !== 'santa') return; const rec = RECS.santa; if (!rec || !rec.scene) return; if (JBELT.rec !== rec) { jugBeltSet(false); jugBeltFind(rec); JBELT.hid = false; }
  const held = typeof handNade !== 'undefined' && handNade.visible; if (held) JBELT.t = JUG.belt.back; else JBELT.t = Math.max(0, JBELT.t - dt); jugBeltSet(held || JBELT.t > 0); }
// ---- the throw: a plain grenade becomes a jug -- no LED, a bigger tumble
setTimeout(() => { if (typeof throwGrenade !== 'function') return; throwGrenade = (f => function (p, v, kind = null, Q = null) { const n0 = grenades.length; const r = f.apply(this, arguments);
  try { if (JUG.on && !kind && grenades.length > n0) { const G = grenades[grenades.length - 1]; G.jug = true; if (G.led) { G.led.visible = false; G.led = null; } if (G.spin) G.spin.multiplyScalar(JUG.spin); } } catch (e) {} return r; })(throwGrenade); }, 0);
// ---- shatter on impact: a bounce (a velocity component turned round) on a jug = it goes off right there
setTimeout(() => { if (typeof nadeStep !== 'function') return; nadeStep = (f => function (G, i, dt) { const jug = JUG.on && JUG.impact && G.jug && !G.sticky, vx = G.v.x, vy = G.v.y, vz = G.v.z; const r = f.apply(this, arguments);
  try { if (jug && grenades.includes(G) && G.fuse > 0 && ((vy < -1 && G.v.y > 0) || vx * G.v.x < -.25 || vz * G.v.z < -.25)) G.fuse = 0; } catch (e) {} return r; })(nadeStep); }, 0);
// ---- the burst: glass, the milk splash, the sound, the puddle (the blast itself is the grenade's own, in 05 nadeStep)
const JPUD = [], _jpV = new THREE.Vector3();
function jugShatter(p, remote) { try { if (!remote) { try { if (typeof NET !== 'undefined' && NET.on && NET.myId != null && !NET.replay) netEv('jg', { p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)] }); } catch (e) {} }   /* (b176) the others see the jug shatter + its puddle (theirs: visual only) */
    for (let i = 0; i < JUG.shards; i++) spawnDebris(p.x, p.y + .1, p.z, rand(-4, 4), rand(2, 6), rand(-4, 4), JUG.shardCol, JUG.shardSize * rand(.6, 1.4), rand(.6, 1.1), 14);
    for (let i = 0; i < JUG.splash; i++) puff(p.clone(), _jpV.set(rand(-1, 1), rand(.6, 2), rand(-1, 1)).multiplyScalar(rand(1.5, 4)).clone(), rand(.35, .7), .12, .45, JUG.splashCol, 0xffffff, false, .95, 2.2, -6);
    try { sfxSet('imp_glass', JUG.vol.glass, .9, 1.1, p); } catch (e) {} try { sfxSet('ld_water', JUG.vol.splash, .85, 1.0, p); } catch (e) {}
    jugPuddle(p, remote); } catch (e) { console.warn('[milkjug] shatter', e); } }
function jugPuddle(p, remote) { const y = (typeof groundUnder === 'function' ? groundUnder(p.x, p.z, p.y + .6) : 0) + .03, m = new THREE.Mesh(new THREE.CircleGeometry(JUG.puddleR, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: JUG.puddleCol, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(p.x, y, p.z); m.renderOrder = 2; m.userData.noLook = true; scene.add(m); JPUD.push({ m, p: new THREE.Vector3(p.x, y, p.z), t: 0, burn: 0, fl: 0, vis: !!remote }); }
function jugTick(dt) { try { jugBeltTick(dt); } catch (e) {} for (let i = JPUD.length - 1; i >= 0; i--) { const D = JPUD[i]; D.t += dt; const k = D.t / JUG.puddleT;
    if (k >= 1) { scene.remove(D.m); D.m.geometry.dispose(); D.m.material.dispose(); JPUD.splice(i, 1); continue; }
    D.m.material.opacity = .82 * (k < .8 ? 1 : (1 - k) / .2); D.m.scale.setScalar(.6 + .4 * Math.min(1, D.t * 6));
    D.fl += dt * JUG.flameRate; while (D.fl >= 1) { D.fl--; const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * JUG.puddleR * .9; puff(_jpV.set(D.p.x + Math.cos(a) * r, D.p.y + .05, D.p.z + Math.sin(a) * r).clone(), new THREE.Vector3(rand(-.3, .3), rand(1.2, 2.4), rand(-.3, .3)), rand(.4, .7), .12, .4, facH(0xffe08a), facH(0xff4a10), true, .9, 1.5, 2); }
    D.burn -= dt; if (D.burn > 0 || D.vis) continue; D.burn = JUG.burnEvery;   /* a remote player's puddle only burns on its thrower's phone */
    try { if (!NET.noHurt) for (const G of golems) if (G.alive && Math.hypot(G.pos.x - D.p.x, G.pos.z - D.p.z) < JUG.puddleR + (G.r || .5) * .5 && Math.abs(G.pos.y - D.p.y) < 1.2) hurtGolem(G, JUG.burnDmg, new THREE.Vector3(0, .2, 0), D.p.clone()); } catch (e) {}
    try { if (typeof BOT !== 'undefined') for (const B of BOT.list) if (!B.down && B.root && B.root.visible && botHostile(BOT.you, B) && Math.hypot(B.pos.x - D.p.x, B.pos.z - D.p.z) < JUG.puddleR && Math.abs(B.pos.y - D.p.y) < 1.2) botHurt(B, JUG.burnDmg, new THREE.Vector3(0, 1, 0), 'me', 'fire', D.p.clone()); } catch (e) {} } }
setTimeout(() => { if (typeof nadeGone === 'function') nadeGone = (f => function (G, why) { try { if (JUG.on && G && G.jug && why === 'fuse') jugShatter(G.m.position.clone()); } catch (e) {} return f.apply(this, arguments); })(nadeGone);
  if (typeof updateGrenades === 'function') updateGrenades = (f => function (dt) { const r = f.apply(this, arguments); try { jugTick(dt); } catch (e) {} return r; })(updateGrenades);
  if (window.JAX) window.JAX.jug = { JUG, JPUD, JBELT, shatter: p => jugShatter(p), throw: (p, v) => throwGrenade(p, v), n: () => grenades.filter(G => G.jug).length };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GRENADES: ' + (JUG.on ? 'MILK JUGS (shatter, splash, a burning puddle)' : 'GRENADES (Cyanide)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JUG.on = !JUG.on; try { localStorage.setItem('santa.milkjug', JUG.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);

/* (b176, the multiplayer audit) ONLINE: a remote player's jug in flight is drawn as the jug (11 netGhostMesh 'g'), and its shatter arrives as 'jg' */
setTimeout(() => {
  if (typeof netGhostMesh === 'function') netGhostMesh = (f => function (k) { if (k === 'g' && JUG.on) return new THREE.Mesh(nadeGeo, nadeMat); return f.apply(this, arguments); })(netGhostMesh);
  if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (m && m.e === 'jg') { try { if (JUG.on && m.p) jugShatter(new THREE.Vector3(m.p[0], m.p[1], m.p[2]), true); } catch (e) {} return; } return f.apply(this, arguments); })(netEvent3);
}, 0);
