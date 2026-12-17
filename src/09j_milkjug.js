// ================================================================ MILK JUG GRENADES (SANTA b120, his: the little milk jugs on Santa's belt ARE the grenades)
// Cyanide's grenade throw, re-skinned: a glass MILK JUG, Molotov-style. It tumbles in flight, SHATTERS on its first hit (no fuse wait), keeps the grenade's
// block-breaking blast, sprays glass + a white milk splash with a glass + splash sound, and leaves a burning PUDDLE that hurts enemies standing in it for a few s.
// Everything tunable lives in JUG (he's still deciding the details). The jug is a primitive STAND-IN (a lathe body + a handle) until lane B's
// models/props/milk_jug.glb lands: it replaces the shared grenade geometry (05 nadeGeo / nadeMat), so the jug in his hand and the thrown one match.
// NOT YET: hiding one of the belt jugs while one is in his hand (they are baked into his skin; needs lane B to split them off).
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
};
// ---- the stand-in jug: a milk-white glass body (lathe) + neck + a handle, ~0.3 m tall like the grenade it replaces
function jugGeo() {
  const P = [[0, -.15], [.10, -.15], [.115, -.135], [.118, .03], [.1, .075], [.06, .105], [.045, .125], [.05, .135], [.05, .155], [0, .155]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(P, 14), h = new THREE.TorusGeometry(.055, .016, 6, 12, Math.PI * 1.25); h.rotateZ(-Math.PI * .62); h.translate(.1, .03, 0);
  const g = mergeGeometries([body.toNonIndexed(), h.toNonIndexed()]); g.computeVertexNormals(); return g; }
function jugApply() { if (!JUG.on) return; try { nadeGeo.copy(jugGeo()); nadeGeo.computeBoundingSphere(); nadeMat.color.setHex(0xf6f4ee); nadeMat.roughness = .18; nadeMat.metalness = .05; nadeMat.emissive = new THREE.Color(0x2a2824); nadeMat.needsUpdate = true; } catch (e) { console.warn('[milkjug]', e); } }
jugApply();
// ---- the throw: a plain grenade becomes a jug -- no LED, a bigger tumble
setTimeout(() => { if (typeof throwGrenade !== 'function') return; throwGrenade = (f => function (p, v, kind = null, Q = null) { const n0 = grenades.length; const r = f.apply(this, arguments);
  try { if (JUG.on && !kind && grenades.length > n0) { const G = grenades[grenades.length - 1]; G.jug = true; if (G.led) { G.led.visible = false; G.led = null; } if (G.spin) G.spin.multiplyScalar(JUG.spin); } } catch (e) {} return r; })(throwGrenade); }, 0);
// ---- shatter on impact: a bounce (a velocity component turned round) on a jug = it goes off right there
setTimeout(() => { if (typeof nadeStep !== 'function') return; nadeStep = (f => function (G, i, dt) { const jug = JUG.on && JUG.impact && G.jug && !G.sticky, vx = G.v.x, vy = G.v.y, vz = G.v.z; const r = f.apply(this, arguments);
  try { if (jug && grenades.includes(G) && G.fuse > 0 && ((vy < -1 && G.v.y > 0) || vx * G.v.x < -.25 || vz * G.v.z < -.25)) G.fuse = 0; } catch (e) {} return r; })(nadeStep); }, 0);
// ---- the burst: glass, the milk splash, the sound, the puddle (the blast itself is the grenade's own, in 05 nadeStep)
const JPUD = [], _jpV = new THREE.Vector3();
function jugShatter(p) { try {
    for (let i = 0; i < JUG.shards; i++) spawnDebris(p.x, p.y + .1, p.z, rand(-4, 4), rand(2, 6), rand(-4, 4), JUG.shardCol, JUG.shardSize * rand(.6, 1.4), rand(.6, 1.1), 14);
    for (let i = 0; i < JUG.splash; i++) puff(p.clone(), _jpV.set(rand(-1, 1), rand(.6, 2), rand(-1, 1)).multiplyScalar(rand(1.5, 4)).clone(), rand(.35, .7), .12, .45, JUG.splashCol, 0xffffff, false, .95, 2.2, -6);
    try { sfxSet('imp_glass', JUG.vol.glass, .9, 1.1, p); } catch (e) {} try { sfxSet('ld_water', JUG.vol.splash, .85, 1.0, p); } catch (e) {}
    jugPuddle(p); } catch (e) { console.warn('[milkjug] shatter', e); } }
function jugPuddle(p) { const y = (typeof groundUnder === 'function' ? groundUnder(p.x, p.z, p.y + .6) : 0) + .03, m = new THREE.Mesh(new THREE.CircleGeometry(JUG.puddleR, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: JUG.puddleCol, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(p.x, y, p.z); m.renderOrder = 2; m.userData.noLook = true; scene.add(m); JPUD.push({ m, p: new THREE.Vector3(p.x, y, p.z), t: 0, burn: 0, fl: 0 }); }
function jugTick(dt) { for (let i = JPUD.length - 1; i >= 0; i--) { const D = JPUD[i]; D.t += dt; const k = D.t / JUG.puddleT;
    if (k >= 1) { scene.remove(D.m); D.m.geometry.dispose(); D.m.material.dispose(); JPUD.splice(i, 1); continue; }
    D.m.material.opacity = .82 * (k < .8 ? 1 : (1 - k) / .2); D.m.scale.setScalar(.6 + .4 * Math.min(1, D.t * 6));
    D.fl += dt * JUG.flameRate; while (D.fl >= 1) { D.fl--; const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * JUG.puddleR * .9; puff(_jpV.set(D.p.x + Math.cos(a) * r, D.p.y + .05, D.p.z + Math.sin(a) * r).clone(), new THREE.Vector3(rand(-.3, .3), rand(1.2, 2.4), rand(-.3, .3)), rand(.4, .7), .12, .4, facH(0xffe08a), facH(0xff4a10), true, .9, 1.5, 2); }
    D.burn -= dt; if (D.burn > 0) continue; D.burn = JUG.burnEvery;
    try { if (!NET.noHurt) for (const G of golems) if (G.alive && Math.hypot(G.pos.x - D.p.x, G.pos.z - D.p.z) < JUG.puddleR + (G.r || .5) * .5 && Math.abs(G.pos.y - D.p.y) < 1.2) hurtGolem(G, JUG.burnDmg, new THREE.Vector3(0, .2, 0), D.p.clone()); } catch (e) {}
    try { if (typeof BOT !== 'undefined') for (const B of BOT.list) if (!B.down && B.root && B.root.visible && botHostile(BOT.you, B) && Math.hypot(B.pos.x - D.p.x, B.pos.z - D.p.z) < JUG.puddleR && Math.abs(B.pos.y - D.p.y) < 1.2) botHurt(B, JUG.burnDmg, new THREE.Vector3(0, 1, 0), 'me', 'fire', D.p.clone()); } catch (e) {} } }
setTimeout(() => { if (typeof nadeGone === 'function') nadeGone = (f => function (G, why) { try { if (JUG.on && G && G.jug && why === 'fuse') jugShatter(G.m.position.clone()); } catch (e) {} return f.apply(this, arguments); })(nadeGone);
  if (typeof updateGrenades === 'function') updateGrenades = (f => function (dt) { const r = f.apply(this, arguments); try { jugTick(dt); } catch (e) {} return r; })(updateGrenades);
  if (window.JAX) window.JAX.jug = { JUG, JPUD, shatter: p => jugShatter(p), throw: (p, v) => throwGrenade(p, v), n: () => grenades.filter(G => G.jug).length };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GRENADES: ' + (JUG.on ? 'MILK JUGS (shatter, splash, a burning puddle)' : 'GRENADES (Cyanide)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JUG.on = !JUG.on; try { localStorage.setItem('santa.milkjug', JUG.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
