// ================================================================ THE SACK (the big push, Dec 24) -- what else the grenade button can throw. Milk jugs stay the default and stay as they are.
// THE WHEEL: hold the grenade button still for SACK.hold s = a small glass grid with what he carries; slide onto one and let go, or let go and tap one. A tap or a drag = the throw as before;
//   a pull down while the grid is up shuts it and aims. Keyboard H, pad D-pad up: the next one.
// THE THINGS are the pieces in pieces/sack/ (loaded by 12p PCS the first time one is picked, never at boot). This part flies them, stands them up, makes them solid (STATIC boxes), counts
//   their hits, folds them up again and tells the other phones ('sk' events). Every phone runs the effect on ITS enemies, bots and player; the thrower's phone deals the damage.
// Everything tunable is in SKK (one row per thing) and SACK. Perf PLAYER & MOVES: SACK OF EVERYTHING (santa.sackall), also in the settings card. Debug: JAX.sack
const skGet0 = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
const SACK = { on: true, all: skGet0('santa.sackall', '1') !== '0', cur: 'jug', hold: .45, max: 4, toss: 6, col: 5, cell: 46, n: {}, seq: 0, mine: 'me', small: .42 /* size in the hand */, aimT: 0, icons: './images/ui/sack_icons.webp' };
/* orn = which bauble; r = reach m; t = how long the effect lasts s; life / hp / dmg; lim = how many he can carry; s = size of the burst; icon = cell in the atlas */
const SKK = {
  jug:    { icon: 0, name: 'MILK JUG', say: 'bang and a burning puddle' },
  red:    { icon: 1, orn: 0, lim: 5, name: 'RED BAUBLE', say: 'a big bang', r: 2.6, pow: 1.2, s: 1.7, end: 2.4, snd: [['br_glass', .7]] },
  blue:   { icon: 2, orn: 1, lim: 4, name: 'BLUE BAUBLE', say: 'freezes everybody near it', r: 2.6, t: 2.8, dmg: 1, s: 2.3, end: 4.2, snd: [['br_glass', .6], ['br_glassfall', .7]] },
  gold:   { icon: 3, orn: 2, lim: 4, name: 'GOLD BAUBLE', say: 'dazzles: they lose sight of you', r: 4.5, t: 3.6, s: 2.8, end: 5.4, snd: [['br_glass', .6], ['pu_bell', .5]] },
  green:  { icon: 4, orn: 3, lim: 3, name: 'GREEN BAUBLE', say: 'a fir tree to hide behind', s: 1.45, end: 8.1, up: .35, down: 7.3, snd: [['br_glass', .5], ['br_woodfall', .6]] },
  silver: { icon: 5, orn: 4, lim: 3, name: 'SILVER BAUBLE', say: 'angry bells chase the nearest enemy', r: 9, t: 4.6, every: .5, dmg: 1, v: 7, s: 1.6, end: 5.8, snd: [['br_glass', .5], ['pu_bell', .7]] },
  wall:   { icon: 6, id: 'sack-present-wall', lim: 2, name: 'WALL', say: 'cover for 40 s, stops 8 hits', life: 40, hp: 8, speed: 1.35, snd: { open: 'br_wood', hit: 'bh_wood', gone: 'br_woodfall' }, box: { x: 1.65, y: 1.25, z: .14, n: 8 } },
  tramp:  { icon: 7, id: 'sack-present-trampoline', lim: 2, name: 'TRAMPOLINE', say: 'walk on it: up you go', life: 30, hp: 6, speed: 1.35, snd: { open: 'rs_snap', hit: 'bh_metal', gone: 'clang' }, box: { x: .62, y: .4, z: .62, n: 1 }, r: .8, up: 18.5, enemyUp: 13, fwd: 1.15 },
};
const SKORD = ['jug', 'red', 'blue', 'gold', 'green', 'silver', 'wall', 'tramp', 'bridge', 'decoy', 'turret', 'globe', 'snow', 'mine', 'biter'].filter(k => SKK[k]);
const SKFLY = [], SKLSack = [], SKBSack = [], SKPOOL = new Map(), SKGEO = new Map();   /* in flight, standing, bursts; spare bodies; one still picture of each for hand + flight */
const _skASack = new THREE.Vector3(), _skBSack = new THREE.Vector3(), _skCSack = new THREE.Vector3(), _skQSack = new THREE.Quaternion(), _skU = new THREE.Vector3(0, 1, 0);
const skErr = (w, e) => { if ((SACK.err = (SACK.err || 0) + 1) < 8) console.warn('[sack] ' + w, e); };
const skSnd = (s, vol, p, a = .92, b = 1.08) => { try { sfxSet(s, vol, a, b, p ? p.clone() : null); } catch (e) {} };
const skNet = () => { try { return NET.on && NET.myId != null && !NET.replay; } catch (e) { return false; } };
const skSend = o => { try { if (skNet()) netEv('sk', o); } catch (e) {} };
const skR = v => [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];
const skHas = k => k === 'jug' || SACK.all || (SACK.n[k] || 0) > 0;
/* is this thing against the player of THIS phone? co-op and his own: never */
const skFoe = own => { try { return own !== SACK.mine && !!NET.vs; } catch (e) { return false; } };

// ---- BODIES. One rig per kind is made when he picks it, the next one while the first stands; used ones go back on the shelf
const skPid = k => SKK[k].orn != null ? 'sack-ornament-bombs' : SKK[k].id;
async function skBody(k) { const id = skPid(k), L = SKPOOL.get(id); if (L && L.length) return L.pop(); const X = await PCS.make(id, { demo: false }); if (!SKGEO.has(k)) skStills(k, X); try { if (!SACK.warm) SACK.warm = new Set(); if (!SACK.warm.has(id)) { SACK.warm.add(id); pickWarm(X.root); } } catch (e) {} return X; }
function skShelf(k, X) { scene.remove(X.root); const id = skPid(k); let L = SKPOOL.get(id); if (!L) SKPOOL.set(id, L = []); if (L.length < 3) L.push(X); else X.dispose(); }
function skReady(k) { const K = SKK[k]; if (k === 'jug' || !K) return; const id = skPid(k); if ((SKPOOL.get(id) || []).length || (SACK.making ||= new Set()).has(id)) { if (!SKGEO.has(k) && SKPOOL.get(id) && SKPOOL.get(id).length) skStills(k, SKPOOL.get(id)[0]); return; }
  SACK.making.add(id); skBody(k).then(X => skShelf(k, X)).catch(e => skErr('load ' + k, e)).finally(() => { SACK.making.delete(id); if (!SKGEO.has(k)) { const L = SKPOOL.get(id); if (L && L.length) skStills(k, L[0]); } }); }
/* the thing as it looks shut, frozen into a plain mesh: for his hand and the flight */
function skStills(k, X) { try { const K = SKK[k], A = X.api, R = A.rig, S = R.solid, G = S.geometry, only = K.orn != null ? A.bones(K.orn) : null;
    if (K.orn != null) { A.play(A.moves[K.orn]); A.tick(.001); } else { A.play('UNFOLD'); A.tick(.001); } X.root.position.set(0, 0, 0); X.root.quaternion.identity(); X.root.scale.setScalar(1); X.root.updateMatrixWorld(true); S.skeleton.update();
    const P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, C = G.attributes.color, I = G.attributes.skinIndex, ix = G.index, n = ix ? ix.count : P.count, pos = [], nor = [], uv = [], col = [], a = [0, 0, 0].map(() => new THREE.Vector3()), b = a.map(() => new THREE.Vector3());
    for (let t = 0; t < n; t += 3) { let ok = true; const id = [0, 1, 2].map(j => ix ? ix.getX(t + j) : t + j); if (only) for (const i of id) if (!only.test(R.bones[I.getX(i)].name)) ok = false; if (!ok) continue;
      for (let j = 0; j < 3; j++) { a[j].fromBufferAttribute(P, id[j]); b[j].fromBufferAttribute(N, id[j]).multiplyScalar(.01).add(a[j]); S.applyBoneTransform(id[j], a[j]); S.applyBoneTransform(id[j], b[j]); b[j].sub(a[j]).normalize(); }
      if (_skASack.subVectors(a[1], a[0]).cross(_skBSack.subVectors(a[2], a[0])).lengthSq() < 1e-12) continue;
      for (let j = 0; j < 3; j++) { pos.push(a[j].x, a[j].y, a[j].z); nor.push(b[j].x, b[j].y, b[j].z); uv.push(U.getX(id[j]), U.getY(id[j])); col.push(C.getX(id[j]), C.getY(id[j]), C.getZ(id[j])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), low = c.y - g.boundingBox.min.y; g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere(); const mat = S.material; SKGEO.set(k, { g, mat, low, r: g.boundingSphere.radius }); try { pickWarm(new THREE.Mesh(g, mat)); } catch (e) {}
  } catch (e) { skErr('still ' + k, e); } }

// ---- IN HIS HAND: the jug's mesh borrows the thing's shape while one is chosen
const SKH = { k: 'jug', g: null, m: null };
function skHand() { if (typeof handNade === 'undefined') return; if (!SKH.g) { SKH.g = handNade.geometry; SKH.m = handNade.material; } const k = SKGEO.has(SACK.cur) && !CHARGES.length ? SACK.cur : 'jug'; if (k === SKH.k) return; SKH.k = k; const S = SKGEO.get(k);
  handNade.geometry = S ? S.g : SKH.g; handNade.material = S ? S.mat : SKH.m; handNade.scale.setScalar(S ? (SKK[k].orn != null ? 1.05 : SACK.small) : 1); }

// ---- THE THROW. Every throw of his hands throwGrenade a third argument (a stored charge or null); null = the plain one, and that is what the sack replaces
function skThrow(p, v) { const k = SACK.cur, n = ++SACK.seq; if (SACK.tossed) { SACK.tossed = false; const x = player.pos.x + Math.sin(camYaw) * SACK.toss, z = player.pos.z + Math.cos(camYaw) * SACK.toss, T = .62; v = _skASack.set(x - p.x, groundUnder(x, z, player.pos.y + 2) - p.y, z - p.z).divideScalar(T); v.y += NADE_G * T / 2; } if (!SACK.all) { SACK.n[k] = Math.max(0, (SACK.n[k] || 0) - 1); if (!SACK.n[k]) SACK.next = 'jug'; }
  skFly({ n, k, own: SACK.mine, p: p.clone(), v: v.clone() }); skSend({ a: 't', n, k, p: skR(p), v: skR(v) }); try { sfxThrow(); } catch (e) {} setTimeout(() => skReady(k), 250); if (SACK.next) { skPick(SACK.next, true); SACK.next = null; } }
function skFly(F) { const S = SKGEO.get(F.k), m = S ? new THREE.Mesh(S.g, S.mat) : new THREE.Mesh(nadeGeo, nadeMat); m.castShadow = true; m.position.copy(F.p); m.scale.setScalar(SACK.small); m.userData.slV = 0; scene.add(m); F.m = m; F.t = 0; F.yaw = Math.atan2(F.v.x, F.v.z); F.spin = Math.min(9, 3 + F.v.length() * .5); F.low = S ? S.low : .1; SKFLY.push(F); if (!S) skReady(F.k); return F; }
function skFlyStep(F, dt) { const K = SKK[F.k], orn = K.orn != null, p = F.p, n = Math.max(1, Math.ceil(F.v.length() * dt / .16)), h = dt / n; F.t += dt; let end = F.wait ? null : 0;
  if (F.wait) { if ((F.wait -= dt) <= 0) end = 1; }
  else for (let i = 0; i < n && !end; i++) { const vy = F.v.y; F.v.y -= NADE_G * h;
    for (const ax of ['x', 'z', 'y']) { const d = (ax === 'y' ? (vy + F.v.y) / 2 : F.v[ax]) * h; p[ax] += d; if (!solidAt(p)) continue; p[ax] -= d; if (orn) { end = 2; break; } if (ax === 'y' && F.v.y <= 0) { end = 2; break; } F.v[ax] *= -.28; F.hits = (F.hits || 0) + 1; skSnd('imp_wood', .5, p); if (F.own === SACK.mine) skBonk(p, .9); }
    if (orn && !end && typeof BOT !== 'undefined') for (const B of BOT.list) if (!B.down && B.root.visible && skHostileTo(F.own, B) && Math.hypot(B.pos.x - p.x, B.pos.z - p.z) < .6 && p.y > B.pos.y && p.y < B.pos.y + 1.8) end = 2; }
  F.m.position.copy(p); F.m.rotation.x += F.spin * dt * (orn ? 1 : .8); F.m.rotation.y = F.yaw; const s = orn ? 1.35 : 1; F.m.scale.setScalar(SACK.small + (s - SACK.small) * Math.min(1, F.t / .3));
  if (F.t > 6 || p.y < -20) end = end || 1;
  if (!end) return false; if (end === 1) return true;
  /* down. On the thrower's phone this is where it stands; the others wait a moment for his word */
  if (F.own !== SACK.mine) { F.wait = .9; F.m.visible = false; return false; }
  const y = orn && p.y - floorBelow(p.x, p.z, p.y + .2) > .5 ? p.y : floorBelow(p.x, p.z, p.y + .3), at = new THREE.Vector3(p.x, y, p.z); if (y < -5) return true; skSend({ a: 'l', n: F.n, k: F.k, p: skR(at), q: +F.yaw.toFixed(2) }); skLand(F.k, at, F.yaw, F.n, F.own); return true; }
function skBonk(p, r) { for (const G of golems) if (G.alive && G.drop <= 0 && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < (G.r || .55) + r * .3 && p.y > G.pos.y - .2 && p.y < G.pos.y + (G.h || 1.4) + .2) { hurtGolem(G, 1, _skASack.set(p.x, 0, p.z).sub(_skBSack.set(G.pos.x, 0, G.pos.z)).multiplyScalar(-1).normalize().clone(), p.clone()); return; } }
function skLand(k, at, yaw, n, own) { const K = SKK[k]; if (!K) return; if (K.orn != null) skBurst(k, at, own); else return skStandSack(k, at, yaw, n, own); }

// ---- WHO IT IS AGAINST: his own things never work against him, his room in co-op, or his team's bots
function skHostileTo(own, B) { try { if (own !== SACK.mine) { if (own && own.bot) return own.bot !== B && botHostile(own.bot, B); return !!NET.vs; } return botHostile(BOT.you, B); } catch (e) { return false; } }
const skEnemies = (p, r, f) => { for (const G of [...golems]) if (G.alive && !(G.drop > 0) && Math.hypot(G.pos.x - p.x, G.pos.z - p.z) < r + (G.r || .5) && Math.abs(G.pos.y - p.y) < r + 1) f(G); };
const skBots = (p, r, own, f) => { if (typeof BOT === 'undefined') return; for (const B of BOT.list) if (!B.down && B.root && B.root.visible && skHostileTo(own, B) && B.pos.distanceTo(p) < r + .4) f(B); };

// ---- THE FIVE BAUBLES
function skBurst(k, at, own) { const K = SKK[k], mine = own === SACK.mine || (own && own.bot), D = { k, at: at.clone(), own, mine, t: 0, X: null, end: K.end, hit: 0 }; SKBSack.push(D); for (const [s, v] of K.snd) skSnd(s, v, at);
  skBody(k).then(X => { if (D.gone) { skShelf(k, X); return; } D.X = X; const o = X.api.burst(K.orn); D.o = new THREE.Vector3(...o); X.root.quaternion.identity(); X.root.scale.setScalar(K.s); scene.add(X.root); skBurstAt(D); X.root.visible = true; }).catch(e => skErr('burst', e));
  const q = at.clone().setY(at.y + .25);
  if (k === 'red') { if (mine) { try { netBoom(q, K.r, K.pow, 'boom'); explode(q, K.r, K.pow, 1.7); } catch (e) { skErr('bang', e); } } }
  else if (k === 'blue' || k === 'gold') { const key = k === 'blue' ? 'skFz' : 'skDz'; skEnemies(at, K.r, G => { G[key] = clock + K.t; if (K.dmg && mine) hurtGolem(G, K.dmg, new THREE.Vector3(0, .2, 0), G.pos.clone().setY(G.pos.y + .8)); }); skBots(at, K.r, own, B => { B[key] = clock + K.t; }); if (skFoe(own) && player.pos.distanceTo(at) < K.r) SACK[key] = clock + K.t * .6; }
  else if (k === 'green') { D.boxes = [[-.2, .55], [.2, .55]].map(([a, b], i) => { const h = .16 * K.s / 1.45, w = .5 * K.s / 1.45; return { min: new THREE.Vector3(at.x - (i ? h : w), at.y, at.z - (i ? w : h)), max: new THREE.Vector3(at.x + (i ? h : w), at.y + 1.55 * K.s, at.z + (i ? w : h)), m: null, surf: 'wood', sk: D }; }); }
  return D; }
function skBurstAt(D) { const s = SKK[D.k].s; D.X.root.position.set(D.at.x - D.o.x * s, D.at.y, D.at.z - D.o.z * s); }
function skBurstStep(D, dt) { const K = SKK[D.k]; D.t += dt; if (D.X) { const far = D.at.distanceTo(player.pos) > 55; D.X.root.visible = !far && !selecting; if (!far) D.X.api.tick(Math.min(.05, dt)); }
  if (D.k === 'green' && D.boxes) { if (!D.up && D.t > K.up && skFree(D.boxes)) { D.up = true; STATIC.push(...D.boxes); } if (D.up && D.t > K.down) { skUnbox(D); D.boxes = null; } }
  if (D.k === 'silver' && D.t > .5 && D.t < K.t) { if (!D.g || !D.g.alive) { D.g = null; let b = K.r; for (const G of golems) if (G.alive && !(G.drop > 0) && Math.abs(G.pos.y - D.at.y) < 4) { const d = Math.hypot(G.pos.x - D.at.x, G.pos.z - D.at.z); if (d < b) { b = d; D.g = G; } } skBots(D.at, b, D.own, B => { const d = B.pos.distanceTo(D.at); if (d < b) { b = d; D.g = B; } }); }
    const G = D.g; if (G) { const dx = G.pos.x - D.at.x, dz = G.pos.z - D.at.z, d = Math.hypot(dx, dz), m = Math.min(d, K.v * dt); if (d > .01) { D.at.x += dx / d * m; D.at.z += dz / d * m; } D.at.y = damp(D.at.y, G.pos.y + .35, 8, dt); D.hit -= dt; if (d < 1.1 && D.hit <= 0) { D.hit = K.every; if (Math.random() < .7) skSnd('pu_bell', .3, D.at, 1.3, 1.7); if (D.mine) { const q = G.pos.clone().setY(G.pos.y + 1), w = new THREE.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize(); if (G.brain) botHurt(G, K.dmg, w, BOT.you, 'bullet', q); else hurtGolem(G, K.dmg, w, q); } } } if (D.X) skBurstAt(D); }
  if (D.t < D.end) return false; skUnbox(D); D.gone = true; if (D.X) skShelf(D.k, D.X); return true; }

// ---- WHAT FROZEN AND DAZZLED LOOKS LIKE ON THEM: a ring of ice round the feet, three stars round the head
const SKMSack = { ice: null, star: null, on: new Map() };
function skMarkGeo() { const cone = (h, r, x, z, t, a, c) => { const g = new THREE.ConeGeometry(r, h, 5, 1).toNonIndexed(); g.translate(0, h / 2 - .05, 0); g.rotateX(t); g.rotateY(a); g.translate(x, 0, z); g.computeVertexNormals(); const n = g.attributes.position.count, C = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { const q = .55 + .55 * clamp(g.attributes.position.getY(i) / 1, 0, 1); C.set([k.r * q, k.g * q, k.b * q], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }, L = [], S = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = .75 + .4 * ((i * 7) % 5) / 5; L.push(cone(h, .2, Math.sin(a) * .62, Math.cos(a) * .62, .2, a, i % 2 ? 0x9fd8ff : 0xd8f2ff)); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; for (let q = 0; q < 5; q++) { const b = q / 5 * 6.283, g = new THREE.ConeGeometry(.045, .13, 3, 1).toNonIndexed(); g.translate(0, .07, 0); g.rotateZ(b); g.rotateY(a); g.translate(Math.sin(a) * .5, 0, Math.cos(a) * .5); g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, j) => [1, .74, .2][j % 3]), 3)); S.push(g); } }
  SKMSack.mat = new THREE.MeshToonMaterial({ vertexColors: true }); try { slPatch(SKMSack.mat, 'prop'); } catch (e) {} SKMSack.ice = mergeGeometries(L); SKMSack.star = mergeGeometries(S); }
function skMark(G, kind) { if (!SKMSack.ice) skMarkGeo(); let M = SKMSack.on.get(G); if (M && M.kind !== kind) { scene.remove(M.m); M = null; } if (!M) { const m = new THREE.Mesh(kind === 'ice' ? SKMSack.ice : SKMSack.star, SKMSack.mat); scene.add(m); SKMSack.on.set(G, M = { m, kind, t: 0 }); } M.live = clock; return M; }
function skMarks(dt) { for (const [G, M] of SKMSack.on) { const fz = G.skFz > clock, dz = !fz && G.skDz > clock, gone = !(fz || dz) || G.alive === false || G.down; if (gone) { if (M.kind === 'ice') { const p = M.m.position; for (let i = 0; i < 8; i++) spawnDebris(p.x + rand(-.5, .5), p.y + rand(.1, .8), p.z + rand(-.5, .5), rand(-2, 2), rand(1, 4), rand(-2, 2), 0xbfe6ff, rand(.05, .1), rand(.5, .9), 12); skSnd('br_glassfall', .5, p, 1.1, 1.3); } scene.remove(M.m); SKMSack.on.delete(G); continue; }
    M.t += dt; const h = G.h || (G.brain ? 1.8 : 1.4), r = (G.r || .45) + .1; M.m.position.copy(G.pos); if (M.kind === 'ice') { const k = Math.min(1, M.t / .12); M.m.scale.set(r * 1.35, h * .55 * k + .01, r * 1.35); } else { M.m.position.y += h + .12; M.m.rotation.y = M.t * 5; M.m.scale.setScalar(.8 + r * .3); } } }
/* the hold itself. DORM's flag stops every kind of enemy where it stands (05 updateGolems and its neighbours skip it) */
function skHolds() { for (const G of golems) if (G.alive) { if (G.skFz > clock) { G.dorm = true; G.skWas = true; if (G.vel) G.vel.set(0, Math.min(0, G.vel.y || 0), 0); skMark(G, 'ice'); if (G.piece && G.ai) G.ai.wait = Math.max(G.ai.wait || 0, .3); } else if (G.skWas) { G.skWas = false; G.dorm = false; G.cd = Math.max(G.cd || 0, .5); } if (G.skDz > clock && !(G.skFz > clock)) { skMark(G, 'star'); if (G.robot || G.kasa || G.wasp || G.flyer) { G.dorm = true; G.skWas = true; } G.cd = Math.max(G.cd || 0, .4); } } }
/* dazzled ones look for him where he is not. updateGolems reads the player's own position, so those few run their turn with it moved; what they do to "him" there is undone */
function skTurn(f, dt, list, pos) { const P = player, keep = { p: P.pos.clone(), v: P.vel.clone(), g: P.grounded, b: P.blastT, h: P.hitT, n: P.hitN, d: P.hitDmg }; golems.length = 0; golems.push(...list); P.pos.copy(pos); try { f(dt); } finally { const hit = P.hitN !== keep.n; P.pos.copy(keep.p); P.vel.copy(keep.v); P.grounded = keep.g; P.blastT = keep.b; P.hitT = keep.h; P.hitN = keep.n; P.hitDmg = keep.d; skTurn.hit = hit; } return [...golems]; }
setTimeout(() => { updateGolems = (f => function (dt) { let some = null; const lure = SKLSack.filter(L => L.K.lure && L.open && L.st === 'open'); if (GF.kind === 'flat') for (const G of golems) { if (!G.alive || G.robot || G.kasa || G.wasp || G.flyer || G.centi || G.piece || G.spider || G.nsrc != null) continue;
      if (G.skDz > clock) (some ||= new Map()).set(G, null); else for (const L of lure) { const d = Math.hypot(L.p.x - G.pos.x, L.p.z - G.pos.z); if (d < L.K.lure && d < Math.hypot(player.pos.x - G.pos.x, player.pos.z - G.pos.z) + 5) { (some ||= new Map()).set(G, L); break; } } }
    if (!some) return f.apply(this, arguments); const all = [...golems], out = new Set(), by = new Map(); for (const [G, L] of some) { if (!by.has(L)) by.set(L, []); by.get(L).push(G); }
    try { golems.length = 0; golems.push(...all.filter(G => !some.has(G))); f(dt); for (const G of golems) out.add(G); for (const [L, list] of by) { const got = skTurn(f, dt, list, L ? L.p : _skCSack.copy(player.pos).add(_skASack.set(90, 0, 90))); if (L && skTurn.hit) skHurt(L, 1, null, null); for (const G of got) out.add(G); } }
    finally { golems.length = 0; golems.push(...all.filter(G => out.has(G))); for (const G of out) if (!golems.includes(G)) golems.push(G); } })(updateGolems);
  if (typeof botThink === 'function') botThink = (f => function (B, dt) { if (B.skFz > clock || B.skDz > clock) { const I = B.I; I.fire = I.melee = I.jump = I.jet = I.aim = false; if (B.skFz > clock) { I.move.set(0, 0); B.vel.x = B.vel.z = 0; skMark(B, 'ice'); } else { I.move.set(Math.sin(clock * 2 + B.i), Math.cos(clock * 1.3 + B.i)).multiplyScalar(.4); skMark(B, 'star'); } return; } return f.apply(this, arguments); })(botThink); }, 0);

// ---- WHAT STANDS. L = { k, K, own, n, p, yaw, q (tilted with the ground), hp, t, st: wait open fold gone, boxes }
const skStanding = own => SKLSack.filter(L => L.own === own && (L.st === 'wait' || L.st === 'open'));
function skStandSack(k, at, yaw, n, own) { const K = SKK[k], L = { k, K, own, n, mine: own === SACK.mine || !!(own && own.bot), p: at.clone(), yaw: yaw + (K.turn || 0), hp: K.hp, t: 0, st: 'wait', open: false, boxes: [], X: null, s: K.size || 1 };
  if (L.mine) { const S = skStanding(own); if (S.length >= SACK.max) skFold(S[0]); }
  if (K.place) K.place(L); else L.q = skTilt(L.p, L.yaw, K.box.x, K.box.z); SKLSack.push(L); try { for (let i = 0; i < 7; i++) puff(at.clone().setY(at.y + .1), new THREE.Vector3(rand(-1.4, 1.4), rand(.3, 1.2), rand(-1.4, 1.4)), rand(.35, .6), .1, .3, 0xffffff, 0xdfe8ff, false, .8, 2.4, -2); } catch (e) {} skSnd('imp_wood', .6, at);
  skBody(k).then(X => { if (L.st === 'gone') { skShelf(k, X); return; } L.X = X; X.root.position.copy(L.p); X.root.quaternion.copy(L.q); X.root.scale.setScalar(L.s); L.m = new THREE.Matrix4().compose(L.p, L.q, new THREE.Vector3(L.s, L.s, L.s)); L.im = L.m.clone().invert(); scene.add(X.root); X.root.visible = true; X.api.play('UNFOLD'); if (K.snd.open) skSnd(K.snd.open, .7, L.p); }).catch(e => { skErr('stand ' + k, e); L.st = 'gone'; });
  return L; }
/* stands on the ground as the ground lies: heights at its four ends, tilted at most 30 degrees */
function skTilt(p, yaw, hx, hz) { const s = Math.sin(yaw), c = Math.cos(yaw), H = (x, z) => { const y = floorBelow(p.x + c * x + s * z, p.z - s * x + c * z, p.y + .9); return Math.abs(y - p.y) < .9 ? y : p.y; }, a = Math.min(hx, .9), b = Math.max(.35, Math.min(hz, .9)), dx = (H(a, 0) - H(-a, 0)) / (2 * a), dz = (H(0, b) - H(0, -b)) / (2 * b), k = Math.min(1, .55 / (Math.hypot(dx, dz) || 1)); p.y = Math.max(p.y - .3, (H(a, 0) + H(-a, 0)) / 2);
  const up = new THREE.Vector3(-(c * dx + s * dz) * k, 1, -(-s * dx + c * dz) * k).normalize(); return new THREE.Quaternion().setFromUnitVectors(_skU, up).multiply(_skQSack.setFromAxisAngle(_skU, yaw)); }
/* a turned box as a row of upright ones: the game only knows upright ones */
function skColumns(L) { const B = L.K.box, n = B.n, out = [], w = B.x * 2 / n; for (let i = 0; i < n; i++) { const x0 = -B.x + i * w, mn = new THREE.Vector3(1e9, 1e9, 1e9), mx = mn.clone().negate(); for (const x of [x0, x0 + w]) for (const z of [-B.z, B.z]) { for (const y of [B.y0 || 0, B.y]) { _skASack.set(x, y, z).applyMatrix4(L.m); mn.min(_skASack); mx.max(_skASack); } } if (!B.y0) mn.y -= .3; out.push({ min: mn, max: mx, m: null, surf: L.K.surf || 'wood', sk: L }); } return out; }
/* never shut somebody in: a box waits until nobody stands in it */
function skFree(L) { const hit = (p, r, h) => L.some(b => p.x + r > b.min.x && p.x - r < b.max.x && p.z + r > b.min.z && p.z - r < b.max.z && p.y + h > b.min.y && p.y < b.max.y - .05); if (hit(player.pos, .34, 1.7)) return false; if (typeof BOT !== 'undefined') for (const B of BOT.list) if (!B.down && hit(B.pos, .34, 1.7)) return false; return true; }
function skUnbox(L) { if (!L.boxes) return; for (const b of L.boxes) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); } }
function skFold(L, quiet) { if (L.st !== 'open' && L.st !== 'wait') return; if (L.mine && !quiet) skSend({ a: 'g', n: L.n, w: 'fold' }); skUnbox(L); if (!L.X || !L.open) { L.st = 'gone'; L.t1 = 9; return; } L.st = 'fold'; L.t1 = 0; L.open = false; L.X.api.play('FOLD'); if (L.K.snd.open) skSnd(L.K.snd.open, .45, L.p, 1.1, 1.2); }
function skBreak(L, quiet) { if (L.st !== 'open') return; if (L.mine && !quiet) skSend({ a: 'g', n: L.n, w: 'break' }); skUnbox(L); L.st = 'broke'; L.t1 = 0; L.open = false; if (L.X.api.state !== 'GONE') L.X.api.play('BREAK'); skSnd(L.K.snd.gone, .8, L.p); }
/* a hit. Whoever sees it shows it; the owner's phone counts */
function skHurt(L, dmg, at, dir) { if (L.st !== 'open' || !L.X) return; const q = at ? at.clone().applyMatrix4(L.im) : new THREE.Vector3(0, .6, 0), d = dir ? dir.clone().applyQuaternion(_skQSack.copy(L.q).invert()) : new THREE.Vector3(0, 0, -1); if (clock - (L.hitT || 0) > .06) { L.hitT = clock; try { L.X.api.hit(q, { x: d.x, y: d.y, z: d.z }, .02); L.X.api.hit(q, { x: d.x, y: d.y, z: d.z }, .02); } catch (e) {} skSnd(L.K.snd.hit, .5, L.p); }
  if (L.mine) { L.hp -= Math.min(4, dmg); if (L.hp <= 0) skBreak(L); } else if (dmg) skSend({ a: 'h', o: L.own, n: L.n, d: +dmg.toFixed(2) }); }
const skIn = (L, p, pad) => { if (!L.im || L.st !== 'open') return false; const B = L.K.box; _skASack.copy(p).applyMatrix4(L.im); return Math.abs(_skASack.x) < B.x + pad && Math.abs(_skASack.z) < B.z + pad && _skASack.y > -.1 && _skASack.y < (B.hit || B.y) + pad; };
function skStandStep(L, dt) { const K = L.K; L.t += dt; if (L.st === 'gone') return true; const X = L.X; if (!X) return L.t > 12; const d = L.p.distanceTo(player.pos), far = d > 60; X.root.visible = !far && !selecting; const sh = d < 22; if (L.sh !== sh) { L.sh = sh; if (X.api.rig.solid) X.api.rig.solid.castShadow = sh; }
  L.acc = (L.acc || 0) + dt; const st0 = X.api.state; if (!far || st0 !== 'OPEN') { L.skip = d > 25 && !L.skip; if (!L.skip) { X.api.tick(Math.min(.06, L.acc * (st0 === 'OPEN' ? 1 : K.speed || 1))); L.acc = 0; } }
  const st = X.api.state; if (L.st === 'wait' && st === 'OPEN') { L.st = 'open'; L.open = true; L.t = 0; L.want = K.boxes ? K.boxes(L) : skColumns(L); }
  if (L.want) for (let i = L.want.length - 1; i >= 0; i--) if (skFree([L.want[i]])) { const b = L.want.splice(i, 1)[0]; L.boxes.push(b); STATIC.push(b); }
  if (L.st === 'open') { if (st === 'GONE') skBreak(L); else { if (K.use) try { K.use(L, dt); } catch (e) { skErr('use ' + L.k, e); } skFists(L, dt); if (L.mine && L.t > K.life) skFold(L); else if (L.t > K.life + 6) skFold(L, true); } return false; }
  if (L.st === 'fold') { L.t1 += dt; if (st === 'BOX' || L.t1 > 4) { L.t2 = (L.t2 || 0) + dt; const k = 1 - L.t2 / .25; X.root.scale.setScalar(Math.max(.01, L.s * k)); if (k <= 0) { try { for (let i = 0; i < 6; i++) puff(L.p.clone().setY(L.p.y + .2), new THREE.Vector3(rand(-1, 1), rand(.3, 1), rand(-1, 1)), .4, .1, .3, 0xffffff, 0xdfe8ff, false, .8, 2.4, -2); } catch (e) {} skSnd('rs_pop', .5, L.p); return true; } } return false; }
  if (L.st === 'broke') { L.t1 += dt; if (L.t1 > 4) { const k = 1 - (L.t1 - 4) / .4; X.root.position.y = L.p.y - (1 - k) * .3; if (k <= 0) return true; } } return false; }
/* those who stand at it and want through hit it */
function skFists(L, dt) { if ((L.fist = (L.fist || 0) - dt) > 0) return; L.fist = .35; for (const G of golems) if (G.alive && G.nsrc == null && G.pos.distanceTo(player.pos) < 16 && !(G.drop > 0) && !(G.skFz > clock) && (G.skHit || 0) < clock && skIn(L, _skBSack.copy(G.pos).setY(G.pos.y + .4), (G.r || .5) + .35)) { G.skHit = clock + 1.4; if (!G.mech && !G.robot) G.lunge = .25; skHurt(L, 1, G.pos.clone().setY(G.pos.y + .8), _skCSack.subVectors(L.p, G.pos).setY(0).normalize()); break; } }

// ---- THE TRAMPOLINE: whoever steps or falls on it goes up and a little forward
SKK.tramp.use = (L, dt) => { const K = L.K, on = p => { _skASack.copy(p).applyMatrix4(L.im); return Math.hypot(_skASack.x, _skASack.z) < K.r && _skASack.y > .1 && _skASack.y < .75; }, go = (p, v) => { try { L.X.api.bump(Math.min(12, 4 + Math.abs(v))); } catch (e) {} skSnd('rs_squeak', .5, L.p, .7, .85); skSnd('body', .6, L.p); };
  const P = player; if (!P.kd && !P.down && P.vel.y <= .5 && on(P.pos)) { const v = P.vel.y; go(P.pos, v); P.vel.y = K.up; P.vel.x *= K.fwd; P.vel.z *= K.fwd; P.grounded = false; P.air = Math.max(P.air || 0, .1); P.lastVy = 0; P.dropPeak = 0; P.jumps = 0; }
  if (typeof BOT !== 'undefined') for (const B of BOT.list) if (!B.down && B.vel.y <= .5 && on(B.pos)) { go(B.pos, B.vel.y); B.vel.y = K.up; B.grounded = false; }
  for (const G of golems) if (G.alive && G.nsrc == null && !G.robot && !G.kasa && !G.wasp && !G.flyer && !G.centi && !G.piece && !(G.drop > 0) && G.vel && G.vel.y <= .5 && on(G.pos)) { go(G.pos, G.vel.y); G.vel.y = K.enemyUp; G.grounded = false; const a = rand(0, 6.283); G.vel.x += Math.sin(a) * 3; G.vel.z += Math.cos(a) * 3; } };
SKK.tramp.surf = 'metal';

// ---- SHOTS: his bullets and his bots' rattle it, everybody else's count. Bolts and snowballs that would stop in it count too; a blast counts by distance
function skShotAt(p, dir, dmg) { for (const L of SKLSack) if (L.st === 'open' && skIn(L, p, .03)) { let own = false; try { own = BOT.shooter ? !skHostileTo(L.own, BOT.shooter) : L.own === SACK.mine || !NET.vs; } catch (e) {} skHurt(L, own ? 0 : Math.min(1, dmg), p, dir); return L.K.surf === 'metal' ? 'block_metal' : 'block_wood'; } return null; }
function skBolts(dt) { if (!SKLSack.length) return; for (const A of [mshots, typeof SNOWB !== 'undefined' ? SNOWB : null]) if (A) for (const B of A) { if (B.skHit || !B.p) continue; _skBSack.copy(B.p).addScaledVector(B.v, dt * 1.5); for (const L of SKLSack) if (skIn(L, _skBSack, .22)) { B.skHit = 1; if (!B.by || B.by.nsrc == null) skHurt(L, 1, _skBSack.clone(), _skCSack.copy(B.v).normalize().clone()); break; } } }
setTimeout(() => {
  bulletHit = (f => function (p, dir, dmg) { if (SKLSack.length) { const h = skShotAt(p, dir, dmg == null ? 1 : dmg); if (h) return h; } return f.apply(this, arguments); })(bulletHit);
  explode = (f => function (p, R = 2.3) { const r = f.apply(this, arguments); if (!NET.replay && SKLSack.length) for (const L of [...SKLSack]) if (L.st === 'open') { const d = _skBSack.copy(L.p).setY(L.p.y + .5).distanceTo(p); if (d < R + 1) skHurt(L, Math.max(1, Math.round(3 * (1 - d / (R + 1)))), p.clone(), _skCSack.subVectors(L.p, p).normalize().clone()); } return r; })(explode);
  throwGrenade = (f => function (p, v, kind) { if (SACK.on && arguments.length === 3 && kind === null && SACK.cur !== 'jug' && GF.kind === 'flat' && skHas(SACK.cur)) { try { skThrow(p, v); } catch (e) { skErr('throw', e); } /* the button's code still touches "the last grenade": it gets a dummy, gone next step */ const m = new THREE.Group(); m.position.set(p.x, -60, p.z); grenades.push({ m, led: null, v: new THREE.Vector3(), kind: 'sack', sack: true, Q: null, t0: clock, sticky: false, impact: false, fuse: 9, spin: new THREE.Vector3() }); return; } return f.apply(this, arguments); })(throwGrenade);
  updateGrenades = (f => function (dt) { for (let i = grenades.length - 1; i >= 0; i--) if (grenades[i].sack) grenades.splice(i, 1); const r = f.apply(this, arguments); try { skTick(dt); } catch (e) { skErr('tick', e); } return r; })(updateGrenades);
  if (typeof jugBeltSet === 'function') jugBeltSet = (f => function (hide) { return f.call(this, hide && SACK.cur === 'jug'); })(jugBeltSet);
}, 0);
function skTick(dt) { SACK.mine = 'me'; if (GF.kind !== 'flat') { if (SACK.cur !== 'jug') skPick('jug', true); }
  skHand(); skBolts(dt); const each = (A, f) => { for (let i = A.length - 1; i >= 0; i--) { let end = true; try { end = f(A[i], dt); } catch (e) { skErr('step', e); } if (end) { const F = A.splice(i, 1)[0]; if (A === SKFLY) scene.remove(F.m); if (A === SKLSack) { skUnbox(F); F.st = 'gone'; if (F.X) { F.X.root.scale.setScalar(1); skShelf(F.k, F.X); } } } } };
  each(SKFLY, skFlyStep); each(SKLSack, skStandStep); each(SKBSack, skBurstStep); skHolds(); skMarks(dt); skWheelTick(); }

// ---- THE OTHER PHONES. t thrown, l stands, h hit, g gone. A thing's owner is the sender's id; only he says when it stands and when it goes
setTimeout(() => { if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { if (!m || m.e !== 'sk') return f.apply(this, arguments); try { const own = String(m.id), at = m.p && new THREE.Vector3(...m.p), K = SKK[m.k];
      if (m.a === 't' && K) { skReady(m.k); skFly({ n: m.n, k: m.k, own, p: at, v: new THREE.Vector3(...m.v) }); }
      else if (m.a === 'l' && K) { const i = SKFLY.findIndex(F => F.own === own && F.n === m.n); if (i >= 0) scene.remove(SKFLY.splice(i, 1)[0].m); if (!SKLSack.some(L => L.own === own && L.n === m.n)) { const L = skLand(m.k, at, m.q || 0, m.n, own); if (L && m.t) L.t = m.t; } }
      else if (m.a === 'g') { const L = SKLSack.find(L => L.own === own && L.n === m.n); if (L) m.w === 'break' ? skBreak(L, true) : skFold(L, true); }
      else if (m.a === 'h' && m.o === String(NET.myId)) { const L = SKLSack.find(L => L.own === SACK.mine && L.n === m.n); if (L) skHurt(L, clamp(+m.d || 0, 0, 4), null, null); } } catch (e) { skErr('net', e); } })(netEvent3);
  /* somebody comes in later: he gets what stands */
  if (typeof netCoopSync === 'function') netCoopSync = (f => function () { const r = f.apply(this, arguments); try { for (const L of SKLSack) if (L.own === SACK.mine && (L.st === 'open' || L.st === 'wait')) skSend({ a: 'l', n: L.n, k: L.k, p: skR(L.p), q: +(L.yaw - (L.K.turn || 0)).toFixed(2) }); } catch (e) {} return r; })(netCoopSync); }, 0);

// ================================================================ THE WHEEL
const SKWSack = { open: false, el: null, at: null, over: null, held: false };
const skIcon = i => `background:url(${SACK.icons}) ${-(i % 5) * 100}% ${-Math.floor(i / 5) * 100}% / 500% 300%`;
function skCss() { const st = document.createElement('style'); st.textContent = `
#skw{position:fixed;z-index:8;display:none;padding:6px;border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,0) 55%),rgba(12,14,22,.5);border:1px solid rgba(255,255,255,.3);touch-action:none;transform-origin:100% 100%}
#skw.on{display:block;animation:skwin .14s ease-out}@keyframes skwin{from{transform:scale(.6);opacity:0}}
#skw .g{display:grid;gap:4px}#skw .c{position:relative;width:${SACK.cell}px;height:${SACK.cell}px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(10,14,10,.28);box-sizing:border-box}
#skw .c i{position:absolute;inset:3px;display:block}#skw .c.on{border-color:#ffd36a;background:rgba(255,211,106,.16)}#skw .c.hi{border-color:#fff;background:rgba(255,255,255,.26);transform:scale(1.1)}
#skw .c b{position:absolute;right:2px;bottom:1px;font:800 10px/13px system-ui;color:#fff;text-shadow:0 1px 2px #000}
#skw .t{font:800 11px/14px system-ui;color:#fff;margin:0 2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px #000}#skw .t span{font-weight:600;opacity:.75;margin-left:6px}
#bombbtn .ski{position:absolute;inset:7px;display:none;pointer-events:none}#bombbtn.sk .ski{display:block}#bombbtn.sk>svg{visibility:hidden}
#bombbtn .skn{position:absolute;left:-3px;bottom:-3px;min-width:15px;height:15px;border-radius:8px;font:800 10px/15px system-ui;color:#101018;background:#ffd36a;text-align:center;display:none}`; document.head.appendChild(st); }
function skBuildSack() { if (SKWSack.el) return; skCss(); const el = SKWSack.el = document.createElement('div'); el.id = 'skw'; el.innerHTML = '<div class="t"></div><div class="g"></div>'; document.body.appendChild(el);
  const ic = document.createElement('i'), n = document.createElement('em'); ic.className = 'ski'; n.className = 'skn'; n.style.fontStyle = 'normal'; bombBtn.insertBefore(ic, bombBtn.lastChild); bombBtn.insertBefore(n, bombBtn.lastChild); SKWSack.ic = ic; SKWSack.nb = n; }
const skList = () => SKORD.filter(skHas);
function skLabel(k) { const K = SKK[k]; SKWSack.el.firstChild.innerHTML = `${K.name}<span>${K.say}</span>`; }
function skOpen() { skBuildSack(); const g = SKWSack.el.lastChild, L = skList(), C = Math.min(SACK.col, Math.max(3, L.length)); g.style.gridTemplateColumns = `repeat(${C},${SACK.cell}px)`; g.innerHTML = '';
  for (const k of L) { const c = document.createElement('div'); c.className = 'c' + (k === SACK.cur ? ' on' : ''); c.dataset.k = k; c.innerHTML = `<i style="${skIcon(SKK[k].icon)}"></i>` + (SACK.all || k === 'jug' ? '' : `<b>${SACK.n[k]}/${SKK[k].lim}</b>`); g.appendChild(c); }
  const w = C * (SACK.cell + 4) - 4 + 14, h = Math.ceil(L.length / C) * (SACK.cell + 4) + 30, r = bombBtn.getBoundingClientRect(); SKWSack.el.style.width = w - 14 + 'px'; let x = Math.min(r.right, innerWidth - 8) - w, y = r.top - 10 - h; if (y < 8) { y = clamp(r.top + r.height / 2 - h / 2, 8, Math.max(8, innerHeight - h - 8)); x = r.left - 12 - w; } SKWSack.el.style.left = Math.max(8, x) + 'px'; SKWSack.el.style.top = y + 'px';
  skLabel(SACK.cur); SKWSack.el.classList.add('on'); SKWSack.open = true; SKWSack.over = null; try { sfxSet('ui', .45, 1.3, 1.4); haptic(12); } catch (e) {} }
function skClose() { if (!SKWSack.open) return; SKWSack.open = false; SKWSack.el.classList.remove('on'); SKWSack.over = null; }
function skPick(k, quiet) { if (!SKK[k] || !skHas(k)) return; SACK.cur = k; skReady(k); skBuildSack(); skBtn(); if (!quiet) try { sfxSet('ui', .5, 1.5, 1.6); haptic(15); } catch (e) {} }
function skBtn() { const k = SACK.cur, j = k === 'jug'; bombBtn.classList.toggle('sk', !j); if (!j) SKWSack.ic.style.cssText = skIcon(SKK[k].icon); SKWSack.nb.style.display = j || SACK.all ? 'none' : 'block'; if (!j) SKWSack.nb.textContent = SACK.n[k] || 0; }
const skCellAt = (x, y) => { let best = null, bd = 34; for (const c of SKWSack.el.lastChild.children) { const r = c.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (d < bd) { bd = d; best = c; } } return best; };
function skOver(x, y) { const c = skCellAt(x, y), k = c ? c.dataset.k : null; if (k === SKWSack.over) return; SKWSack.over = k; for (const q of SKWSack.el.lastChild.children) q.classList.toggle('hi', q === c); if (k) { skLabel(k); try { sfxSet('ui', .25, 1.7, 1.8); haptic(6); } catch (e) {} } }
function skWheelTick() { if (SKWSack.ic && SACK.cur !== 'jug' && !SACK.all) { const t = String(SACK.n[SACK.cur] || 0); if (SKWSack.nb.textContent !== t) skBtn(); } if (selecting && SKWSack.open) skClose();
  /* held still: the grid instead of the aim stick */
  if (gb && !gb.pad && !gb.air && !gb.skw && !gb.sknot && Math.hypot(gb.kx, gb.ky) < 10 && !gb.out && performance.now() - gb.t0 > SACK.hold * 1000 && GF.kind === 'flat') { gb.skw = true; if (gb.stick) { gb.stick = false; gsShow(false); } gb.decided = false; gb.sling = false; QN.held = false; if (typeof COOK !== 'undefined') { COOK.armed = false; COOK.t = 0; } skOpen(); } }
setTimeout(() => {
  gbOpen = (f => function () { if (gb && gb.skw) return; return f.apply(this, arguments); })(gbOpen);
  bombBtn.addEventListener('pointermove', e => { if (!gb || !gb.skw || e.pointerId !== gb.id) return; const dx = e.clientX - gb.cx, dy = e.clientY - gb.cy; if (dy > 18 && dy > Math.abs(dx) * .8) { gb.skw = false; gb.sknot = true; skClose(); gbOpen(); return; } if (Math.hypot(dx, dy) > 16) skOver(e.clientX, e.clientY); });
  const up = e => { if (!gb || !gb.skw || e.pointerId !== gb.id) return;
    /* a slow frame is not a hold (06 gbEnd's rule): a short press that never moved is a tap, and throws */ if (e.type === 'pointerup' && !SKWSack.over && gb.ts0 != null && e.timeStamp - gb.ts0 < SACK.hold * 1000) { gb.skw = false; skClose(); return; }
    e.stopImmediatePropagation(); e.preventDefault(); gb = null; QN.held = false; if (e.type === 'pointercancel') { skClose(); return; } if (SKWSack.over) { skPick(SKWSack.over); skClose(); } };
  addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  /* a tap with a thing that stands somewhere: a short toss in front of him, not the jug's throw at the crosshair (24 m) */
  gbTarget = (f => function () { SACK.aimT = performance.now(); return f.apply(this, arguments); })(gbTarget);
  quickNade = (f => function () { const aimed = performance.now() - SACK.aimT < 150, r = f.apply(this, arguments); SACK.tossed = !aimed && !!SKK[SACK.cur].id; return r; })(quickNade);
  /* left open: a tap on a cell picks it, a tap anywhere else shuts it */
  addEventListener('pointerdown', e => { if (!SKWSack.open || (gb && gb.skw)) return; if (SKWSack.el.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); const c = skCellAt(e.clientX, e.clientY); if (c) { skPick(c.dataset.k); skClose(); } } else { skClose(); if (bombBtn.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
  const next = () => { const L = skList(); skPick(L[(L.indexOf(SACK.cur) + 1) % L.length]); skOpen(); clearTimeout(SKWSack.to); SKWSack.to = setTimeout(() => { if (!gb) skClose(); }, 1100); };
  addEventListener('keydown', e => { if (e.code !== 'KeyH' || e.repeat || selecting || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return; next(); });
  let pad = false; setInterval(() => { if (selecting) return; try { let d = false; for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.buttons[12] && g.buttons[12].pressed) d = true; if (d && !pad) next(); pad = d; } catch (e) {} }, 60);
  // ---- the switch, in the settings card and on the perf panel
  const setAll = v => { SACK.all = v; try { localStorage.setItem('santa.sackall', v ? '1' : '0'); } catch (e) {} if (!skHas(SACK.cur)) skPick('jug', true); skBuildSack(); skBtn(); };
  const card = document.querySelector('#settings .card'), row = document.createElement('div'); row.className = 'r'; row.innerHTML = '<span>SACK OF EVERYTHING</span><button data-v="1">ON</button><button data-v="0">OFF</button>'; const sync = () => { for (const b of row.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.v === '1') === SACK.all); }; for (const b of row.querySelectorAll('button')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setAll(b.dataset.v === '1'); sync(); try { sfxSet('ui', .5, 1.05, 1.15); } catch (er) {} }); sync();
  if (card) { const v = document.getElementById('setvol'); card.insertBefore(row, v ? v.closest('.r') : null); }
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'SACK OF EVERYTHING: ' + (SACK.all ? 'ON (all the throwables, no counting)' : 'OFF (only what you picked up)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setAll(!SACK.all); l(); sync(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.sack = { SACK, SKK, SKFLY, SKLSack, SKBSack, SKMSack, SKWSack, SKGEO, SKPOOL, pick: k => skPick(k), throw: (k, p, v) => { const c = SACK.cur; SACK.cur = k; skThrow(p, v); SACK.cur = c; }, land: (k, p, yaw = 0) => skLand(k, p, yaw, ++SACK.seq, SACK.mine), floor: (x, z, y) => floorBelow(x, z, y), hurt: skHurt, open: skOpen, close: skClose, STATIC, golems, bulletHit: (...a) => bulletHit(...a) };
}, 0);
