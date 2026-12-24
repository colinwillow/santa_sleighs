// ---------------------------------------------------------------- THE GIFT ON THE ROOF (Dec 24). A present on the ridge of the chimney house (12n FRXCHIM): climb up, walk into it: a burst of
// power + a set of special bombs. It took over the reward of the old floating block islands. It comes back RGIFT.back seconds later. When the roof under it breaks, it drops
// to what is left. Each phone has its own (co-op: everybody can take one). One mesh, one draw, no texture, no light.
const RGIFT = { at: [-3, 0], s: .9, reach: 1.15, back: 60, power: 30, bombs: ['plasma', 'cluster', 'vortex'], fall: 9, m: null, gen: -1, t: 0, v: 0, chk: 0, n: 0, floor: 0 };
function rgBuild() { const put = (w, h, d, x, y, z, c, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); const n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
  const R = [.72, .05, .04], G = [1, .62, .14], L = [put(.8, .56, .8, 0, .28, 0, R), put(.88, .16, .88, 0, .64, 0, [.85, .08, .06]), put(.16, .735, .9, 0, .3675, 0, G), put(.9, .735, .16, 0, .3675, 0, G)];
  for (const k of [-1, 1]) { L.push(put(.34, .07, .15, k * .18, .84, 0, G, 0, k * .55), put(.26, .07, .15, k * .2, .77, 0, G, 0, k * -.25)); } L.push(put(.13, .13, .17, 0, .78, 0, [1, .75, .3]));
  const m = new THREE.Mesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, flatShading: true, emissive: 0x2a0d04 })); m.name = 'roof_gift'; m.scale.setScalar(RGIFT.s); m.castShadow = true; m.visible = false; scene.add(m); RGIFT.m = m; }
function rgTake(p) { const G = RGIFT; G.t = G.back; G.n++; G.m.visible = false; const q = p.clone(); q.y += .6; powerBurst(q, G.power); setCharges(pickOf(Math.random, G.bombs)); sfxSet('powerup', .8, 1, 1.1) || sfxPickup();
  for (let i = 0; i < 14; i++) puff(q.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.4, .8), .09, .02, i & 1 ? 0xffc860 : 0xe0392c, 0xffffff, true, 1, 4); }
function rgTick(dt) { const G = RGIFT, F = window.FRXCHIM; if (!F || !F.ready || !F.H) { if (G.m) G.m.visible = false; return; } if (!G.m) rgBuild(); const m = G.m;
  if (G.gen !== F.gen) { G.gen = F.gen; const p = frxBodySpot(F.H, [F.ridge[0] + G.at[0], F.ridge[1], F.ridge[2] + G.at[1]]); m.position.set(p[0], p[1], p[2]); G.floor = p[1]; G.v = 0; }
  if (G.t > 0) { G.t -= dt; if (G.t > 0) return; m.scale.setScalar(.01); } m.visible = true; m.scale.setScalar(damp(m.scale.x, G.s, 6, dt));
  if ((G.chk -= dt) <= 0) { G.chk = .5; G.floor = groundUnder(m.position.x, m.position.z, m.position.y + .5); }
  if (m.position.y > G.floor + .02) { G.v += G.fall * dt; m.position.y = Math.max(G.floor, m.position.y - G.v * dt); } else G.v = 0;
  m.rotation.y = .35 + Math.sin(clock * 1.1) * .12; const P = player; if (!P.dead && !P.kd && Math.hypot(P.pos.x - m.position.x, P.pos.z - m.position.z) < G.reach && Math.abs(P.pos.y - m.position.y) < 1.5) rgTake(m.position); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { rgTick(Math.min(.1, dt || 0)); } catch (e) { if (!RGIFT.err) { RGIFT.err = String(e); console.warn('[roof gift]', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.roofGift = RGIFT; }, 0);
