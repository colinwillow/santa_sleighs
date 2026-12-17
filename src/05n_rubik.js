// ================================================================ THE RUBIK CUBE (sandbox ?sb=rubik, "RUBIK CUBE"). His: "picture a literal Rubik's cube, each face
// a 3x3. You jump in the air and shoot down, and when you shoot the blocks they change colour, and you've got to get all one side blue, all one side yellow...
// once they're lined up that opens a port hole and you drop a bomb in and it explodes." -- STEP 1: the cube + the colour faces; STEP 2 (below rbFit): the LAYER TURNS, "every five or ten seconds one of the layers literally rotates, and if you're on that side you rotate with it".
// Built on the cube hive's recipe (05d CHV): ONE rounded gravity body over the street (00b GF.orb), a PAD under it that shoots her up into its capture band.
//  * THE BODY: RB.h half size (a 3 x 3 of RB.s = 2h/3 m cubies). The PHYSICS is one rounded box (her floor, the gravity field: continuous over edges + corners);
//    the LOOK is 26 dark plastic cubies (one InstancedMesh) + 54 painted, bevelled STICKER tiles (one InstancedMesh, colour per instance).
//  * EVERY CUBIE carries a quaternion Q (its position = Q x its home position, about the centre): a sticker's pose = its cubie's Q x its home pose. Step 2
//    turns a layer by turning its cubies' Q -- the stickers ride along, as on a real cube.
//  * SHOOT A STICKER (a bullet, a melee hit): it FLIPS (a half turn + a pop, the colour swaps at the half-way) to the next of the RB.n colours, a blip.
//  * A FACE ALL ONE COLOUR LOCKS: it pulses, its rim lights, a chime, and a PORT HOLE opens where its centre sticker was. A grenade dropped in (or a blast
//    at it) BLOWS the face: the tiles fly off as shards, a blast, a shock ring, shake. A locked / blown face ignores shots.
//  * ALL SIX BLOWN = THE FINALE: a charge-up, then the cube bursts (the cubies fly), the gravity lets go, loot rains on the pad.
//  * HUD: a chip per face (its leading colour, n / 9, OPEN, X); the face she stands on is outlined. Perf MISC: RUBIK COLOURS 6 / 4 / 3, SCRAMBLE.
const RB = { on: /[?&]sb=rubik\b/.test(location.search), at: [40, -24], h: 6, r: .8, lift: 24, ld: 16, /* the LAUNCHER's distance from the cube's axis (out of its capture reach: the arc decides where she lands) */ g: .95, n: 6, charge: 2.4, built: false, t: 0, dead: false, tOn: true, every: 8, tdur: 1.2, warn: 1 };
try { const o = JSON.parse(localStorage.getItem('santa.rubik') || 'null'); if (o && [3, 4, 6].includes(o.n)) RB.n = o.n; if (o && o.tOn != null) RB.tOn = !!o.tOn; if (o && o.every >= 3 && o.every <= 20) RB.every = o.every; if (o && o.tdur >= .5 && o.tdur <= 3) RB.tdur = o.tdur; } catch (e) {}
RB.s = 2 * RB.h / 3;
const RBCOL = [{ n: 'RED', hex: '#ff2448' }, { n: 'BLUE', hex: '#2b72ff' }, { n: 'YELLOW', hex: '#ffd21a' }, { n: 'GREEN', hex: '#22e86a' }, { n: 'WHITE', hex: '#eef3ff' }, { n: 'ORANGE', hex: '#ff7514' }].map(c => ({ ...c, c: new THREE.Color(c.hex) }));
// the six faces (top, +x, -z, -x, +z, bottom) and a tangent pair on each
const RBF = [[0, 1, 0], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [0, -1, 0]].map(a => { const n = new THREE.Vector3(...a), u = Math.abs(n.y) > .5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); return { n, u, v: new THREE.Vector3().crossVectors(n, u) }; });
const RBNAME = ['TOP', 'EAST', 'NORTH', 'WEST', 'SOUTH', 'BOTTOM'];
const _rkV = new THREE.Vector3(), _rkV2 = new THREE.Vector3(), _rkQ = new THREE.Quaternion(), _rkQ2 = new THREE.Quaternion(), _rkM = new THREE.Matrix4(), _rkS = new THREE.Vector3(), _rkC = new THREE.Color(), _rkX = new THREE.Vector3(1, 0, 0), _rkZ = new THREE.Vector3(0, 0, 1), _rkY = new THREE.Vector3(0, 1, 0);
// a light rounded box (czRoundBox's shape, few segments: 26 of them)
function rbRoundBox(H, r, K = 3) { const hi = H - r, vals = [];
  for (let i = K; i >= 1; i--) vals.push(-hi - r * Math.tan(Math.PI / 4 * i / K)); vals.push(-hi, hi); for (let i = 1; i <= K; i++) vals.push(hi + r * Math.tan(Math.PI / 4 * i / K));
  const N = vals.length - 1, g = new THREE.BoxGeometry(2 * H, 2 * H, 2 * H, N, N, N), p = g.attributes.position, nn = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  const m = x => vals[Math.round((x + H) / (2 * H) * N)];
  for (let i = 0; i < p.count; i++) { v.set(m(p.getX(i)), m(p.getY(i)), m(p.getZ(i))); q.set(Math.max(-hi, Math.min(hi, v.x)), Math.max(-hi, Math.min(hi, v.y)), Math.max(-hi, Math.min(hi, v.z)));
    const d = v.sub(q); if (d.lengthSq() < 1e-12) d.set(nn.getX(i), nn.getY(i), nn.getZ(i)); d.normalize(); nn.setXYZ(i, d.x, d.y, d.z); d.multiplyScalar(r).add(q); p.setXYZ(i, d.x, d.y, d.z); }
  g.clearGroups(); p.needsUpdate = nn.needsUpdate = true; g.computeBoundingSphere(); return g; }
// THE STICKER: a bevelled rounded-square tile (extruded along +Z from z = 0), painted in grey so its instance colour tints it
function rbStickerGeo(half) { const r = half * .22, w = half - .1, sh = new THREE.Shape(); sh.moveTo(-w + r, -w); sh.lineTo(w - r, -w); sh.quadraticCurveTo(w, -w, w, -w + r); sh.lineTo(w, w - r); sh.quadraticCurveTo(w, w, w - r, w);
  sh.lineTo(-w + r, w); sh.quadraticCurveTo(-w, w, -w, w - r); sh.lineTo(-w, -w + r); sh.quadraticCurveTo(-w, -w, -w + r, -w);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelThickness: .03, bevelSize: .1, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, .03); g.computeVertexNormals(); return g; }
function rbStickerTex() { return canvasTex(256, 256, (g, W) => { const R = Math.random;
  g.fillStyle = '#c9c9cf'; g.fillRect(0, 0, W, W);
  const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); /* lit top-left */
  for (let k = 0; k < 220; k++) { g.globalAlpha = .05 + R() * .1; g.fillStyle = R() < .5 ? '#ffffff' : '#6a6a74'; g.beginPath(); g.ellipse(R() * W, R() * W, 8 + R() * 26, 2 + R() * 5, (R() - .5) * .8, 0, 6.283); g.fill(); } /* brush strokes */
  g.globalAlpha = .55; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(30, 30, W - 60, W - 60);                     /* an inset line */
  g.globalAlpha = .28; g.strokeStyle = '#3a3a44'; g.lineWidth = 2; for (const [a, b, c, d] of [[60, 128, 110, 128], [110, 128, 128, 100], [128, 100, 196, 100], [146, 156, 196, 156], [128, 196, 128, 156], [128, 156, 146, 156]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } /* a circuit trace */
  g.globalAlpha = .4; g.fillStyle = '#ffffff'; for (const [x, y] of [[60, 128], [196, 100], [196, 156], [128, 196]]) { g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill(); }
  g.globalAlpha = .22; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * .55, 0); g.lineTo(0, W * .55); g.closePath(); g.fill(); /* the gloss */
  g.globalAlpha = 1; }); }
function rbBuild() { const [x, z] = RB.at, h = RB.h, s = RB.s, P = player; RB.built = true;
  const gy = hiveTop(x, z), bottom = Math.max(RB.lift, chvTopAt(x, z, h + 2) + 10), c = new THREE.Vector3(x, Math.round(bottom + h), z);
  const root = RB.root = new THREE.Group(); root.position.copy(c); scene.add(root);
  // the cubies
  const cg = rbRoundBox(s / 2 - .04, .42), cm = new THREE.MeshStandardMaterial({ color: 0x17141f, roughness: .32, metalness: .25, emissive: new THREE.Color(0x2a1240), emissiveIntensity: .25 }); RB.cubM = cm;
  RB.cub = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (i || j || k) RB.cub.push({ home: new THREE.Vector3(i * s, j * s, k * s), idx: [i, j, k], Q: new THREE.Quaternion() });
  const cubes = RB.cubes = new THREE.InstancedMesh(cg, cm, RB.cub.length); cubes.castShadow = cubes.receiveShadow = true; cubes.frustumCulled = false; root.add(cubes);
  // the stickers
  const half = s / 2 * .86, sg = RB.stG = rbStickerGeo(half), tex = rbStickerTex(); tex.repeat.set(1 / (2 * half), 1 / (2 * half)); tex.offset.set(.5, .5);
  const sm = RB.stM = new THREE.MeshStandardMaterial({ map: tex, roughness: .3, metalness: .08, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .32 });
  sm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined( USE_INSTANCING_COLOR ) || defined( USE_COLOR )\n totalEmissiveRadiance *= vColor.rgb;\n#endif'); };
  sm.customProgramCacheKey = () => 'rubik-sticker'; /* (the emissive takes the instance colour too: the tiles read at night) */
  RB.st = []; RB.cub.forEach((C, ci) => { for (let a = 0; a < 3; a++) if (C.idx[a]) { const N = new THREE.Vector3().setComponent(a, C.idx[a]);
      const base = new THREE.Quaternion().setFromUnitVectors(_rkZ, N), pos = C.home.clone().addScaledVector(N, s / 2 - .05);
      const S = { ci, N, base, pos, col: 0, from: 0, ft: 1, cd: 0, flash: 0, gone: false, i: RB.st.length }; S.T = { beacon: true, alive: true, S: null, hurt: (d, p) => rbHit(S, p) }; RB.st.push(S); } });
  const stk = RB.stk = new THREE.InstancedMesh(sg, sm, RB.st.length); stk.castShadow = false; stk.receiveShadow = true; stk.frustumCulled = false; root.add(stk);
  for (const S of RB.st) stk.setColorAt(S.i, RBCOL[0].c); stk.instanceColor.needsUpdate = true;
  // the ports (one per face: hidden until it locks) + its rim bars
  const rimM = RBF.map(() => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  RB.face = RBF.map((F, f) => { const g = new THREE.Group(); g.position.copy(F.n).multiplyScalar(h + .02); g.quaternion.setFromUnitVectors(_rkY, F.n); root.add(g); g.visible = false;
    const port = new THREE.Group(); port.scale.setScalar(1.55); g.add(port); const neon = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const ring = new THREE.Mesh(CHVG.ring, HVM.metal), hole = new THREE.Mesh(CHVG.hole, neon), well = new THREE.Mesh(CHVG.well, HVM.dead); hole.position.y = .03; port.add(ring, hole, well);
    const L = 3 * s - .5, rim = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a ? .14 : L, .05, a ? L : .14), rimM[f]); m.position.set(a * (1.5 * s - .22), .02, b * (1.5 * s - .22)); g.add(m); return m; });
    return { f, g, port, ring, hole, neon, rim, rimM: rimM[f], st: 'open', col: -1, t: 0, T: { beacon: true, alive: true, S: null, hurt: () => {} } }; });
  // the physics body + the gravity (the cube hive's numbers, scaled to the smaller cube)
  RB.B = { c, h, r: RB.r, mesh: cubes }; RB.stc = { min: c.clone().subScalar(h), max: c.clone().addScalar(h), m: null, cz: 1, czI: 0 }; STATIC.push(RB.stc);
  RB.bottom = bottom; GF.cube.c.copy(c); GF.cube.h = h; GF.cube.r = RB.r; GF.hs = h; GF.g = RB.g; if (GF.rc) GF.rc.lift = 0;
  GF.orb = { bodies: [RB.B], ws: [], own: 'world', y0: 0, ceil: 1e4, band: 12, R: 10, B: 5, /* (the cube hive's 815 lesson) the world pulls at any height: the cube wins near its skin, jetting off it breaks free */ gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: new THREE.Vector3(x + 6, gy, z + 8) };
  rbLauncherMake(x, z, c);
  // its hook into the hits (05d hiveAt / hiveBlast: bullets, melee, blasts)
  try { MAPKC.rubik = '#ffd21a'; } catch (e) {} /* its own map colour (11b: a 3 x 3 icon) */
  const S = RB.S = { D: { id: 'rubik', kind: 'rubik', style: 'rubik' }, M: { open: false }, style: 'rubik', hubs: [], c, awake: true, t: 0, bst: 'sealed', blown: false,
    beaconAt: (p, pad) => rbAt(p, pad), beaconBlast: (p, R) => rbBlast(p, R), tick: null }; S.B = { alive: true }; for (const T of RB.st) T.T.S = S; for (const F of RB.face) F.T.S = S; HIVE.live.push(S);
  for (const F of RB.face) F.qb = F.g.quaternion.clone();
  rbWarnMake(); RB.tq = { st: 'idle', t: RB.every }; GF.turn = { on: false, c, ax: 0, L: 1, lim: s / 2, q: new THREE.Quaternion(), qi: new THREE.Quaternion() }; GF.mover = rbMover;
  rbScramble(); rbPose(0);
  if (!RB.placed) { RB.placed = true; const L = RB.pad.position, ox = L.x - x, oz = L.z - z, ol = Math.hypot(ox, oz) || 1; /* she starts just past the launcher, facing it and the cube */
    P.pos.set(L.x + ox / ol * 7, hiveTop(L.x + ox / ol * 7, L.z + oz / ol * 7), L.z + oz / ol * 7); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); sbReveal(c); }
  try { warmObj(root); } catch (e) {} }
// a sticker's current world-facing normal (its cubie's turn applied)
const rbN = (S, out = _rkV) => out.copy(S.N).applyQuaternion(RB.cub[S.ci].Q);
function rbFaceOf(S) { const n = rbN(S, _rkV2); for (let f = 0; f < 6; f++) if (n.dot(RBF[f].n) > .9) return f; return -1; }
const rbOnFace = f => RB.st.filter(S => rbFaceOf(S) === f);
// THE SCRAMBLE: a balanced bag (each of the RB.n colours as often as the others), shuffled; no face starts solved
function rbScramble() { const n = RB.n, bag = []; for (let i = 0; i < RB.st.length; i++) bag.push(i % n);
  for (let tries = 0; tries < 50; tries++) { for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    RB.st.forEach((S, i) => { S.col = S.from = bag[i]; S.ft = 1; S.gone = false; }); if (RB.face.every((F, f) => !rbSolid(f))) break; }
  for (const F of RB.face) { F.st = 'open'; F.col = -1; F.g.visible = false; F.port.visible = true; F.hole.material = F.neon; }
  RB.fin = null; }
function rbSolid(f) { const L = rbOnFace(f); return L.length === 9 && L.every(S => S.col === L[0].col); }
// HITS: a point at a face's skin -> the nearest sticker on that face (a locked / blown face: its port, or nothing)
function rbAt(p, pad = 0) { if (!RB.built || RB.dead) return null; const B = RB.B, d = _rkV.subVectors(p, B.c), h = B.h, ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z), m = Math.max(ax, ay, az);
  if (m < h - 1.6 - pad || m > h + .7 + pad || ax > h + .7 + pad || ay > h + .7 + pad || az > h + .7 + pad) return null;
  const a = ax === m ? 'x' : ay === m ? 'y' : 'z', n = _rkV2.set(0, 0, 0); n[a] = Math.sign(d[a]); const f = RBF.findIndex(F => F.n.dot(n) > .9), F = RB.face[f];
  if (F.st !== 'open') return F.st === 'locked' ? F.T : null;
  let best = null, bd = 1e9; for (const S of RB.st) { if (S.gone || rbFaceOf(S) !== f) continue; const q = _rkQ.copy(RB.cub[S.ci].Q), w = _rkS.copy(S.pos).applyQuaternion(q).add(B.c), dd = w.distanceToSquared(p); if (dd < bd) { bd = dd; best = S; } }
  return best && bd < RB.s * RB.s ? best.T : null; }
function rbHit(S, p) { if (RB.dead || S.gone || S.cd > 0) return; const f = rbFaceOf(S); if (f < 0 || RB.face[f].st !== 'open') return;
  S.cd = .09; S.from = S.ft < .5 ? S.from : S.col; S.col = (S.col + 1) % RB.n; S.ft = 0; S.flash = .12;
  const n = rbN(S, new THREE.Vector3()), c = RBCOL[S.col].c; p = S.pos.clone().applyQuaternion(RB.cub[S.ci].Q).add(RB.B.c).addScaledVector(n, .15); /* sparks on the tile (a hit from her frame arrives in local coords) */ for (let q = 0; q < 5; q++) spark(p, n.clone().multiplyScalar(rand(2, 5)).add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))), rand(.15, .3), rand(.2, .32), q % 4, [c.r * 2.4, c.g * 2.4, c.b * 2.4], { drag: 3 });
  sfxSet('ui', .32, .85 + S.col * .09, .9 + S.col * .09); rbBlip(520 + 90 * S.col, .06);
  if (rbSolid(f)) rbLock(f); }
// a tiny synth blip / the chime (pure tones: they ring over the gunfire)
function rbBlip(f, vol, t0 = 0, dur = .12, type = 'triangle') { if (!AC) return; try { const t = AC.currentTime + t0, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur * .6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g); g.connect(OUT()); o.start(t); o.stop(t + dur + .02); } catch (e) {} }
function rbChime() { [784, 988, 1175, 1568].forEach((f, i) => rbBlip(f, .09, i * .085, .55, 'sine')); }
// A FACE LOCKS: the port opens in its centre (the centre sticker sinks away), its rim lights, a chime
function rbLock(f) { const F = RB.face[f], L = rbOnFace(f); F.st = 'locked'; F.col = L[0].col; F.t = 0; F.g.visible = true; F.port.visible = true; F.hole.material = F.neon;
  const cc = RBCOL[F.col].c; F.rimM.color.copy(cc).multiplyScalar(2.2); F.neon.color.copy(cc).multiplyScalar(2);
  for (const S of L) if (RB.cub[S.ci].idx.filter(v => v).length === 1) { S.gone = true; S.sink = 0; } /* the centre cubie's sticker: the port takes its place */
  rbChime(); sfxSet('powerup', .4, .9, 1); shake = Math.max(shake, .12); haptic(25);
  const c = RB.B.c.clone().addScaledVector(RBF[f].n, RB.h + .3); for (let q = 0; q < 24; q++) spark(c, RBF[f].n.clone().multiplyScalar(rand(3, 8)).add(new THREE.Vector3(rand(-4, 4), rand(-4, 4), rand(-4, 4))), rand(.3, .6), rand(.25, .45), 8 + (q % 4), [cc.r * 2.6, cc.g * 2.6, cc.b * 2.6], { drag: 2 });
  hiveToast(RBNAME[f] + ' FACE LOCKED', 'DROP A GRENADE IN'); }
// a grenade in an open port: swallowed (a thump), then the face blows
function rbSwallow(F) { const n = RBF[F.f].n, pc = _rkV.copy(RB.B.c).addScaledVector(n, RB.h); for (let i = grenades.length - 1; i >= 0; i--) { const G = grenades[i], q = _rkV2.subVectors(G.m.position, pc), hn = q.dot(n);
    if (G.kind === 'vortex' || hn < -1 || hn > 2) continue; if (q.addScaledVector(n, -hn).length() > 1.5) continue;
    scene.remove(G.m); grenades.splice(i, 1); sfxThud(); sfxSet('imp_knock', .6, .45, .55); F.st = 'eating'; setTimeout(() => { if (F.st === 'eating') rbBlow(F); }, 550); return; } }
function rbBlast(p, R) { if (!RB.built || RB.dead) return; for (const F of RB.face) { if (F.st !== 'locked') continue; const pc = _rkV.copy(RB.B.c).addScaledVector(RBF[F.f].n, RB.h); if (p.distanceTo(pc) < R * .6 + 1.6) { F.st = 'eating'; setTimeout(() => rbBlow(F), 30); } } }
// A FACE BLOWS: its tiles fly off as shards, a blast at the port, a shock ring, shake
function rbBlow(F) { if (F.st === 'blown' || RB.dead) return; F.st = 'blown'; const n = RBF[F.f].n, c = RB.B.c, q = c.clone().addScaledVector(n, RB.h + .5);
  for (const S of rbOnFace(F.f)) { if (!S.gone) { const w = S.pos.clone().applyQuaternion(RB.cub[S.ci].Q).add(c), qq = RB.cub[S.ci].Q.clone().multiply(S.base);
      rbShard(RB.stG, rbShardMat(S.col), w, qq, n.clone().multiplyScalar(rand(6, 12)).add(w.clone().sub(q).multiplyScalar(1.2)).add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))), 1.6, 0); } S.gone = true; }
  explode(q, 4, 1.5, 1, false, 'boom', 'robot'); ringFx(q.clone(), { kind: 'shock', r: 6, T: .5, normal: n }); ringFx(q.clone(), { kind: 'shock', r: 3.5, T: .35 }); shake = Math.max(shake, .6); haptic(55);
  const cc = RBCOL[Math.max(0, F.col)].c; for (let k = 0; k < 34; k++) spark(q, n.clone().multiplyScalar(rand(5, 13)).add(new THREE.Vector3(rand(-4, 4), rand(-4, 4), rand(-4, 4))), rand(.4, .8), rand(.3, .6), 8 + (k % 4), k % 2 ? [2.6, 1.6, .5] : [cc.r * 2.6, cc.g * 2.6, cc.b * 2.6], { drag: 1.5 });
  F.hole.material = HVM.dead; F.rimM.color.setRGB(.25, .1, .05); RB.fire = (RB.fire || []).concat([{ p: q.clone(), t: 3 }]);
  if (RB.face.every(o => o.st === 'blown')) { RB.fin = 0; sfxSet('powerup', .8, .4, .45); } else hiveToast(RBNAME[F.f] + ' FACE BLOWN', RB.face.filter(o => o.st === 'blown').length + ' / 6'); }
// shards: tiles / cubies that fly and fade (their own little list; g = world gravity, else they drift out and shrink)
RB.fly = []; const RBSHM = {};
function rbShardMat(col) { return RBSHM[col] || (RBSHM[col] = new THREE.MeshStandardMaterial({ color: RBCOL[col].c, emissive: RBCOL[col].c, emissiveIntensity: .5, roughness: .35 })); }
function rbShard(geo, mat, p, q, v, T, g) { const m = new THREE.Mesh(geo, mat); m.position.copy(p); m.quaternion.copy(q); scene.add(m);
  RB.fly.push({ m, v, w: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), t: 0, T, g, s0: 1 }); }
function rbFlyTick(dt) { for (let i = RB.fly.length - 1; i >= 0; i--) { const D = RB.fly[i]; D.t += dt; if (D.t > D.T) { scene.remove(D.m); RB.fly.splice(i, 1); continue; }
    if (D.g) D.v.y -= D.g * dt; else D.v.multiplyScalar(Math.exp(-1.6 * dt)); D.m.position.addScaledVector(D.v, dt);
    _rkQ.setFromEuler(new THREE.Euler(D.w.x * dt, D.w.y * dt, D.w.z * dt)); D.m.quaternion.multiply(_rkQ); const k = D.t / D.T; D.m.scale.setScalar(k < .7 ? 1 : 1 - (k - .7) / .3); } }
// THE POSE: every cubie + sticker instance from its cubie's Q (+ the flip / sink / glow animations)
function rbPose(dt) { const s = RB.s, cubes = RB.cubes, stk = RB.stk, t = RB.t;
  RB.cub.forEach((C, i) => { _rkV.copy(C.home).applyQuaternion(C.Q); _rkM.compose(_rkV, C.Q, _rkS.set(1, 1, 1)); cubes.setMatrixAt(i, _rkM); }); cubes.instanceMatrix.needsUpdate = true;
  for (const S of RB.st) { const C = RB.cub[S.ci]; if (S.cd > 0) S.cd -= dt; if (S.flash > 0) S.flash -= dt;
    if (S.ft < 1) S.ft = Math.min(1, S.ft + dt / .26);
    if (S.gone && !(S.sink != null && S.sink < 1)) { _rkM.makeScale(0, 0, 0); stk.setMatrixAt(S.i, _rkM); continue; }
    const e = S.ft, flip = Math.sin(Math.PI * e), lift = .35 * flip + (S.sink != null ? -.4 * S.sink : 0), sc = (1 + .22 * flip) * (S.sink != null ? 1 - S.sink : 1);
    if (S.sink != null && S.sink < 1) S.sink = Math.min(1, S.sink + dt / .35);
    _rkQ.copy(C.Q).multiply(S.base).multiply(_rkQ2.setFromAxisAngle(_rkX, 2 * Math.PI * e)) /* (his "the faces are mostly black": at rest e = 1, and a HALF turn left every tile face-down inside its cubie, only the bevels showing -- a full somersault ends face-up) */; _rkV.copy(S.pos).addScaledVector(S.N, lift).applyQuaternion(C.Q);
    _rkM.compose(_rkV, _rkQ, _rkS.set(sc, sc, sc)); stk.setMatrixAt(S.i, _rkM);
    const f = rbFaceOf(S), F = f >= 0 ? RB.face[f] : null, col = e < .5 ? S.from : S.col; let k = 1;
    if (F && F.st === 'locked') k = 1.35 + .55 * (.5 + .5 * Math.sin(t * 6)); if (S.flash > 0) k += 1.5 * S.flash / .12; if (RB.fin != null) k += 2 * Math.min(1, RB.fin / RB.charge) * (.5 + .5 * Math.sin(t * 30));
    stk.setColorAt(S.i, _rkC.copy(RBCOL[col].c).multiplyScalar(k)); }
  stk.instanceMatrix.needsUpdate = true; stk.instanceColor.needsUpdate = true; }
function rbTick(dt) { const P = player, B = RB.B; RB.t += dt; RB.S.awake = true; RB.S.t += dt;
  if (RB.t < 12 && Math.floor(RB.t) !== Math.floor(RB.t - dt)) rbFit();
  const onIt = !!(GF.orb && GF.orb.own === 0); rbLauncherTick(dt, onIt);
  if (onIt && !RB.wasOn) JET.fuel = Math.max(JET.fuel, JET.max); if (onIt && P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 3); RB.wasOn = onIt; /* (as the cube hive) on the cube she always has a jetpack: jet away to break free */
  if (!RB.dead) { rbPose(dt);
    for (const F of RB.face) { F.t += dt; if (F.st === 'locked' || F.st === 'eating') { const w = .5 + .5 * Math.sin(F.t * 6); F.neon.color.copy(RBCOL[F.col].c).multiplyScalar(1 + 1.6 * w); F.rimM.opacity = .55 + .4 * w; if (F.st === 'locked') rbSwallow(F);
        if (Math.random() < dt * 3) { const pc = B.c.clone().addScaledVector(RBF[F.f].n, B.h); spark(pc, RBF[F.f].n.clone().multiplyScalar(rand(1, 3)), rand(.2, .4), rand(.25, .4), 8, [2.4, 2.4, 2.4], { drag: 1.5 }); } } } }
  for (const Fp of RB.fire || []) if (Fp.t > 0) { Fp.t -= dt; if (Math.random() < .6) fireEmit(Fp.p.x + rand(-.6, .6), Fp.p.y, Fp.p.z + rand(-.6, .6), 1 + Fp.t / 3); }
  // THE FINALE: all six faces blown -> the charge -> it bursts
  if (RB.fin != null && !RB.dead) { RB.fin += dt; const k = Math.min(1, RB.fin / RB.charge); shake = Math.max(shake, .1 + .3 * k); RB.cubM.emissiveIntensity = .25 + k * 2.4 * (.6 + .4 * Math.sin(RB.t * (14 + 20 * k)));
    if (Math.floor(RB.fin * 4) !== Math.floor((RB.fin - dt) * 4)) flyBeep(B.c, Math.floor(RB.fin * 4) % 2 ? 660 : 990, .25, true);
    if (RB.fin >= RB.charge) rbBoom(); }
  rbFlyTick(dt); rbHud(); }
function rbBoom() { const B = RB.B, P = player, c = B.c.clone(); rbTurnStop(); RB.dead = true; RB.S.blown = true; RB.S.B.alive = false; RB.landT = 0; RB.fin = null; RB.cubM.emissiveIntensity = .25;
  if (GF.orb) { if (GF.orb.own === 0) orbTake('world', P); GF.orb.bodies.length = 0; GF.orb.ceil = 1e4; } const j = STATIC.indexOf(RB.stc); if (j >= 0) STATIC.splice(j, 1);
  RB.root.visible = false;
  for (const C of RB.cub) { const w = C.home.clone().applyQuaternion(C.Q).add(c), v = w.clone().sub(c).normalize().multiplyScalar(rand(8, 18)); v.y += rand(2, 8); rbShard(RB.cubes.geometry, RB.cubM, w, C.Q, v, 3.2, 14); }
  flash.color.setHex(0xffe080); flash.position.copy(c); flash.intensity = 200; shake = Math.max(shake, 1.2); haptic(90); HST.t = Math.max(HST.t, .25);
  explode(c, 6, 2, .5, false, 'boom', 'robot'); sfxSet('crash', .9, .6, .7); sfxSet('boom', .8, .5, .6);
  for (let k = 0; k < 4; k++) setTimeout(() => explode(c.clone().add(new THREE.Vector3(rand(-B.h, B.h), rand(-B.h, B.h), rand(-B.h, B.h))), 4, 1.3, .3, false), 120 + k * 160);
  ringFx(c.clone(), { kind: 'shock', r: B.h * 2.6, T: .7 }); ringFx(c.clone(), { kind: 'shock', r: B.h * 1.6, T: .5, normal: new THREE.Vector3(1, 0, 0) }); ringFx(c.clone(), { kind: 'shock', r: B.h * 1.6, T: .5, normal: new THREE.Vector3(0, 0, 1) });
  for (let q = 0; q < 60; q++) { const cc = RBCOL[q % 6].c; spark(c, new THREE.Vector3().randomDirection().multiplyScalar(rand(8, 22)), rand(.6, 1.2), rand(.5, .9), 8 + (q % 4), [cc.r * 2.6, cc.g * 2.6, cc.b * 2.6], { drag: 1.2, rise: -6 }); }
  const g = RB.pad.position.clone().setY(RB.padY + 1); setTimeout(() => { hiveLootBurst(g.clone(), 14); powerBurst(g.clone().setY(g.y + 2), HIVE.power.crystal); }, 900);
  hiveToast('RUBIK CUBE DESTROYED', 'SCRAMBLE (perf) FOR ANOTHER'); }
BANNER.msg['RUBIK CUBE DESTROYED'] = ['RUBIK CUBE', 'DESTROYED'];
for (const n of RBNAME) { BANNER.msg[n + ' FACE LOCKED'] = [n + ' FACE', 'LOCKED']; BANNER.msg[n + ' FACE BLOWN'] = [n + ' FACE', 'BLOWN']; }
// SCRAMBLE (perf): new colours; after the finale it also brings the cube back (body, gravity)
function rbReset() { if (!RB.built) return; rbTurnStop(); for (const C of RB.cub) C.Q.identity(); for (const S of RB.st) { S.sink = null; S.gone = false; }
  if (RB.dead) { RB.dead = false; RB.S.blown = false; RB.S.B.alive = true; RB.root.visible = true; if (!STATIC.includes(RB.stc)) STATIC.push(RB.stc); if (GF.orb) { GF.orb.bodies.length = 0; GF.orb.bodies.push(RB.B); } }
  RB.fire = []; rbScramble(); rbPose(0); sfxSet('ui', .5, .8, .9); }
function rbFit() { const B = RB.B; if (!B || RB.dead) return; const top = chvTopAt(B.c.x, B.c.z, B.h + 2), want = Math.round(Math.max(RB.lift, top + 10) + B.h); if (want <= B.c.y) return; /* a tall roof loaded under it: lift it clear */
  const dy = want - B.c.y; B.c.y = want; RB.root.position.y += dy; RB.stc.min.y += dy; RB.stc.max.y += dy;
  if (GF.orb && GF.orb.own === 'world') GF.cube.c.copy(B.c); rbBeamAim(); }
// THE HUD CHIP: one cell per face -- its leading colour + n / 9, OPEN (locked: drop a grenade), X (blown); her face outlined
function rbHud() { const P = player, B = RB.B; let el = RB.hudEl; const show = !selecting && !RB.dead && P.pos.distanceTo(B.c) < B.h + 60;
  if (!el) { if (!show) return; el = RB.hudEl = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 64px);transform:translateX(-50%);z-index:21;pointer-events:none;display:flex;gap:4px;align-items:center;font:800 10px/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 1px 2px #000';
    el.innerHTML = '<span style="margin-right:3px;letter-spacing:.2em;color:#ffe680">RUBIK</span>' + RBF.map(() => '<span style="display:flex;align-items:center;gap:3px;padding:3px 5px;border-radius:7px;background:rgba(0,0,0,.55);border:1.5px solid transparent"><i style="display:inline-block;width:9px;height:9px;border-radius:2px"></i><b></b></span>').join(''); document.body.appendChild(el); RB.hudKey = ''; }
  el.style.display = show ? 'flex' : 'none'; if (!show) return;
  { const r0 = el.getBoundingClientRect(), x0 = innerWidth / 2 - r0.width / 2 - 6, x1 = innerWidth / 2 + r0.width / 2 + 6; let y = 0; /* below whatever top HUD shares its column (as the base bar) */
    for (const id of ['hudstack', 'minimap', 'mapframe', 'mappill', 'hud', 'build', 'fpschip', 'stackpill', 'railpill', 'hudpill']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = e.getBoundingClientRect(); if (!r.width || r.top > innerHeight * .4 || r.right < x0 || r.left > x1) continue; y = Math.max(y, r.bottom); }
    if (HIVE.coreEl && HIVE.coreEl.style.display !== 'none') { const r = HIVE.coreEl.getBoundingClientRect(); if (r.width) y = Math.max(y, r.bottom); }
    el.style.top = Math.round(Math.max(y + 8, 12)) + 'px'; }
  const mine = GF.orb && GF.orb.own === 0 ? (() => { const d = _rkV.subVectors(P.pos, B.c); let best = 0, bv = -1e9; RBF.forEach((F, f) => { const v = d.dot(F.n); if (v > bv) { bv = v; best = f; } }); return best; })() : -1;
  const cells = RBF.map((F0, f) => { const F = RB.face[f]; if (F.st === 'blown') return [f, '#333', 'X']; if (F.st !== 'open') return [f, RBCOL[F.col].hex, 'OPEN'];
    const L = rbOnFace(f), cnt = new Array(6).fill(0); for (const S of L) cnt[S.col]++; let b = 0; for (let k = 1; k < 6; k++) if (cnt[k] > cnt[b]) b = k; return [f, RBCOL[b].hex, cnt[b] + '/9']; });
  const key = mine + '|' + cells.map(c => c.join(',')).join(';') + '|' + Math.floor(RB.t * 3) % 2; if (key === RB.hudKey) return; RB.hudKey = key; const blink = Math.floor(RB.t * 3) % 2;
  cells.forEach(([f, hx, txt], i) => { const c = el.children[i + 1]; c.firstChild.style.background = hx; c.lastChild.textContent = txt; c.style.borderColor = f === mine ? '#ffe680' : 'transparent';
    c.style.color = txt === 'OPEN' ? (blink ? hx : '#fff') : txt === 'X' ? '#777' : '#fff'; }); }
// ---- STEP 2: THE LAYER TURNS. Every RB.every s one OUTER layer (an axis, a side) turns 90 deg over RB.tdur s (smoothstep), RB.warn s after its warning
// (the layer's edge lights flash amber + a rumble). The cubies' Q turn, so their stickers ride round to the next faces, exactly as a real cube.
//  * HER: the turning slab is a half-space (past the seam plane); the gravity field there is the static field turned with it (00b gravRC + GF.turn), so
//    her floor is the turning tiles. If she's on it (in the slab, grounded or within 1 m of its skin) rbMover CARRIES her: position, velocity and her whole
//    frame (Qd / Qv / Qc) by the same small turn, at the top of her frame (00b gravTick -> GF.mover: the one writer), so the field already agrees with her --
//    no re-expression, no snap, nothing to fall through. In the air she is not carried: the cube turns under her.
//  * grenades resting / rolling on the slab ride along too (their position, and their throw frame or velocity).
//  * a layer only turns if none of its 4 side faces is LOCKED or BLOWN (it would tear a solved face apart): a locked face holds its layers still. The
//    turning face itself may be anything (it only spins in place). After a turn every open face is checked: a turn can complete a face.
//  * Perf MISC: RUBIK TURNS ON / OFF, RUBIK TURN EVERY s, RUBIK TURN SPEED s/turn.
const RBAX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], _rkDR = new THREE.Quaternion(), _rkT = new THREE.Vector3();
function rbPickLayer() { const opts = []; for (let ax = 0; ax < 3; ax++) for (const L of [-1, 1]) {
    if (!RB.face.every((F, f) => Math.abs(RBF[f].n.getComponent(ax)) > .5 || F.st === 'open')) continue; if (RB.tq.last === ax + ',' + L && Math.random() < .7) continue; opts.push({ ax, L }); }
  if (!opts.length) return null; const o = opts[Math.floor(Math.random() * opts.length)]; o.dir = Math.random() < .5 ? 1 : -1; return o; }
function rbWarnMake() { const m = RB.warnM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.5, .25), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), geo = new THREE.BoxGeometry(1, 1, 1);
  const seam = RB.wSeam = new THREE.Group(), out = RB.wOut = new THREE.Group(); RB.root.add(seam, out); seam.visible = out.visible = false;
  for (let i = 0; i < 4; i++) { seam.add(new THREE.Mesh(geo, m)); out.add(new THREE.Mesh(geo, m)); } }
function rbWarnShow(T) { const h = RB.h, s = RB.s, A = RBAX[T.ax], len = 2 * h - 2 * RB.r, sides = RBF.filter(F => Math.abs(F.n.getComponent(T.ax)) < .5).map(F => F.n);
  sides.forEach((n, i) => { const w = _rkT.crossVectors(n, A).normalize();
    const put = (mesh, at) => { _rkM.makeBasis(w, n, A); mesh.quaternion.setFromRotationMatrix(_rkM); mesh.position.copy(at); mesh.scale.set(len, .06, .16); };
    put(RB.wSeam.children[i], n.clone().multiplyScalar(h + .06).addScaledVector(A, T.L * s / 2));                    /* the seam ring: where the layer meets the middle */
    put(RB.wOut.children[i], n.clone().multiplyScalar(h - .45).addScaledVector(A, T.L * (h + .06))); });             /* the turning face's rim: it turns with the layer */
  RB.wOut.quaternion.identity(); RB.wSeam.visible = RB.wOut.visible = true; RB.warnM.opacity = 1; RB.wFade = 0; }
// the rumble: two low saws through a low-pass, swelling over the warning, held through the turn
function rbRumble(T) { if (!AC) return; try { const d = player.pos.distanceTo(RB.B.c), v = .32 * clamp(1.3 - d / 45, 0, 1); if (v <= .01) return; const t = AC.currentTime, lp = AC.createBiquadFilter(), g = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 170;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + RB.warn); g.gain.setValueAtTime(v, t + T - .15); g.gain.linearRampToValueAtTime(0, t + T + .25); lp.connect(g); g.connect(OUT());
  for (const f of [38, 57]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + T); o.connect(lp); o.start(t); o.stop(t + T + .3); } } catch (e) {} }
function rbTurnStop() { const T = RB.tq; if (!T) return; if (T.st === 'turn') T.lay.forEach((C, i) => C.Q.copy(T.Q0[i])); T.st = 'idle'; T.t = RB.every; if (GF.turn) GF.turn.on = false; if (RB.wSeam) RB.wSeam.visible = RB.wOut.visible = false;
  for (const F of RB.face || []) if (F.qb) F.g.quaternion.copy(F.qb); }
// the small turn dR (about the layer's axis, through the centre) applied to whatever is on the slab
function rbOnSlab(p, T) { return T.L * (p.getComponent(T.ax) - RB.B.c.getComponent(T.ax)) > RB.s / 2; }
function rbCarry(P, T, dR) { const c = RB.B.c;
  if (GF.kind === 'cube' && GF.orb && GF.orb.own === 0 && rbOnSlab(P.pos, T)) { gravRC(P.pos, _rkT); if (P.grounded || GF.rcH < 1) {   /* (GF.turn still at the last angle: her height on the slab as it was) */
      P.pos.sub(c).applyQuaternion(dR).add(c); P.vel.applyQuaternion(dR); GF.Qd.premultiply(dR).normalize(); GF.Qv.premultiply(dR).normalize(); GF.Qc.premultiply(dR).normalize();
      if (GF.lastW.lengthSq() > 0) GF.lastW.sub(c).applyQuaternion(dR).add(c); RB.carryN = (RB.carryN || 0) + 1; } }
  for (const G of grenades) { const p = G.m.position; if (!rbOnSlab(p, T) || orbDist(RB.B, p) > 1.2) continue; p.sub(c).applyQuaternion(dR).add(c); G.m.quaternion.premultiply(dR); if (G.Q) G.Q.premultiply(dR); else if (G.v) G.v.applyQuaternion(dR); } }
// THE MOVER (00b gravTick, top of every frame, her position still world): the turn clock, the cubies, the field, the carry
function rbMover(dt, P) { const T = RB.tq; if (!RB.built || RB.dead || !T || selecting) return; const onIt = !!(GF.orb && GF.orb.own === 0);
  if (RB.wFade > 0) { RB.wFade -= dt; RB.warnM.opacity = Math.max(0, RB.wFade / .4); if (RB.wFade <= 0) RB.wSeam.visible = RB.wOut.visible = false; }
  if (T.st === 'idle') { if (!RB.tOn) { T.t = Math.max(T.t, RB.warn + .5); return; } T.t -= dt; if (T.t > RB.warn) return;
    const o = rbPickLayer(); if (!o) { T.t = RB.every; return; } Object.assign(T, o, { st: 'warn', w: 0 }); rbWarnShow(T); rbRumble(RB.warn + RB.tdur); return; }
  if (T.st === 'warn') { T.w += dt; RB.warnM.opacity = Math.sin(T.w * 26) > 0 ? 1 : .2; if (onIt) shake = Math.max(shake, .04 + .05 * T.w / RB.warn);
    if (T.w < RB.warn) return;
    T.st = 'turn'; T.k = 0; T.th = 0; T.lay = RB.cub.filter(C => Math.round(_rkT.copy(C.home).applyQuaternion(C.Q).getComponent(T.ax) / RB.s) === T.L); T.Q0 = T.lay.map(C => C.Q.clone());
    T.tf = RBF.findIndex(F => F.n.getComponent(T.ax) === T.L);
    Object.assign(GF.turn, { on: true, ax: T.ax, L: T.L, lim: RB.s / 2 }); GF.turn.c.copy(RB.B.c); GF.turn.q.identity(); GF.turn.qi.identity(); RB.warnM.opacity = .9; return; }
  if (T.st !== 'turn') return;
  T.k = Math.min(1, T.k + dt / RB.tdur); const e = T.k * T.k * (3 - 2 * T.k), th = T.dir * Math.PI / 2 * e, A = RBAX[T.ax];
  _rkDR.setFromAxisAngle(A, th - T.th); T.th = th; rbCarry(P, T, _rkDR);                  /* carried by this frame's step, measured on the slab as it was */
  GF.turn.q.setFromAxisAngle(A, th); GF.turn.qi.copy(GF.turn.q).invert();                   /* then the field takes the new angle: she and it agree */
  T.lay.forEach((C, i) => C.Q.copy(GF.turn.q).multiply(T.Q0[i])); RB.wOut.quaternion.copy(GF.turn.q); if (T.tf >= 0) RB.face[T.tf].g.quaternion.copy(GF.turn.q).multiply(RB.face[T.tf].qb);
  if (onIt) shake = Math.max(shake, .07);
  if (T.k < 1) return;
  T.lay.forEach(C => { snapQ(C.Q); C.Q.normalize(); }); if (T.tf >= 0) RB.face[T.tf].g.quaternion.copy(RB.face[T.tf].qb); GF.turn.on = false;
  T.st = 'idle'; T.t = RB.every; T.last = T.ax + ',' + T.L; RB.wFade = .4; RB.turnN = (RB.turnN || 0) + 1;
  sfxSet('clang', .45, .55, .65); sfxSet('imp_metal', .45, .6, .7); if (onIt) { shake = Math.max(shake, .25); haptic(30); }
  for (let f = 0; f < 6; f++) if (RB.face[f].st === 'open' && rbSolid(f)) rbLock(f); }
// ---- THE LAUNCHER (his, on 873: "I had no idea where it was. I saw it on the map eventually, but it's so high in the air, and you can't look in 3
// dimensions on mobile"): a big "what is THAT" machine on the ground RB.ld m out from the cube -- a hex deck, four leaning pylons with light strips, hoops
// that stream up a beam AIMED AT THE CUBE. Step on the deck: she is flown up a scripted arc (a cubic curve, RB.arcT s) that comes down onto the TOP face
// (the cube's gravity takes her near the end, as any capture). She starts beside it, facing it, and a 3 s camera beat tilts up to frame the cube.
function rbLauncherMake(x, z, c) { let best = null; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, lx = x + Math.sin(a) * RB.ld, lz = z + Math.cos(a) * RB.ld, y = hiveTop(lx, lz); if (!best || y < best[2] - .5) best = [lx, lz, y]; } /* the lowest ground round the cube (+z first) */
  const [lx, lz, ly] = best, L = RB.pad = new THREE.Group(); L.position.set(lx, ly + .02, lz); scene.add(L); RB.padY = ly;
  const glow = (r, g, b, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), toneMapped: false, ...(o ? { transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false } : {}) });
  const mk = (geo, mat, par = L) => { const m = new THREE.Mesh(geo, mat); par.add(m); return m; };
  mk(new THREE.CylinderGeometry(2.9, 3.3, .4, 6), HVM.metal).position.y = .2;
  const deck = mk(new THREE.CylinderGeometry(2.4, 2.4, .06, 6), new THREE.MeshStandardMaterial({ color: 0x1c1606, roughness: .4, metalness: .6, emissive: new THREE.Color(1, .62, .05), emissiveIntensity: .45 })); deck.position.y = .42; RB.deck = deck;
  const ring = mk(new THREE.TorusGeometry(1.75, .09, 8, 48), glow(2.6, 1.9, .35)); ring.rotation.x = Math.PI / 2; ring.position.y = .47; RB.ring = ring;
  const ring2 = mk(new THREE.TorusGeometry(2.55, .05, 6, 6), glow(2.2, 1.2, .25)); ring2.rotation.x = Math.PI / 2; ring2.position.y = .47;
  RB.pyl = []; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, g = new THREE.Group(); g.position.set(Math.sin(a) * 2.7, .4, Math.cos(a) * 2.7); g.rotation.y = a; L.add(g); /* a pylon leaning in over the deck */
    const arm = new THREE.Group(); arm.rotation.x = -.32; g.add(arm); mk(new THREE.BoxGeometry(.34, 4.6, .34).translate(0, 2.3, 0), HVM.trim, arm);
    const strip = mk(new THREE.BoxGeometry(.1, 4, .06).translate(0, 2.4, -.2), glow(2.6, 1.7, .3), arm); RB.pyl.push(strip.material); mk(new THREE.BoxGeometry(.6, .25, .6).translate(0, 4.7, 0), HVM.metal, arm); }
  const bg = RB.beamG = new THREE.Group(); bg.position.y = .5; L.add(bg);
  RB.beam = mk(new THREE.CylinderGeometry(.45, 1.3, 1, 14, 1, true).translate(0, .5, 0), glow(1.1, .8, .2, .16), bg);
  RB.hoops = []; for (let k = 0; k < 4; k++) { const m = mk(new THREE.TorusGeometry(1.25, .07, 6, 32).rotateX(Math.PI / 2), glow(2.6, 1.8, .35, .9), bg); RB.hoops.push(m); }
  RB.cubeC = c; rbBeamAim(); }
function rbBeamAim() { const L = RB.pad, c = RB.B ? RB.B.c : RB.cubeC; if (!L || !RB.beamG) return; const from = _rkV.copy(L.position).setY(L.position.y + .5), d = _rkV2.subVectors(c, from), len = Math.max(4, d.length() - RB.h - 1);
  RB.beamG.quaternion.setFromUnitVectors(_rkY, d.normalize()); RB.beam.scale.set(1, len, 1); RB.beamLen = len; }
function rbLauncherTick(dt, onIt) { const P = player, L = RB.pad, t = RB.t, off = RB.dead; RB.ring.rotation.z += dt * 2.4; RB.ring.scale.setScalar(1 + .06 * Math.sin(t * 5));
  RB.deck.material.emissiveIntensity = off ? .05 : .35 + .25 * (.5 + .5 * Math.sin(t * 4)); for (const m of RB.pyl) m.color.setRGB(2.6, 1.7, .3).multiplyScalar(off ? .1 : .6 + .5 * (.5 + .5 * Math.sin(t * 7)));
  RB.beam.material.opacity = off ? 0 : onIt ? .05 : .12 + .06 * Math.sin(t * 3); RB.hoops.forEach((m, k) => { const u = ((t * .35 + k / RB.hoops.length) % 1); m.position.y = u * RB.beamLen; m.material.opacity = off ? 0 : .9 * Math.sin(Math.PI * u); m.scale.setScalar(1 - .5 * u); });
  // STEP ON: the launch
  if (!off && !RB.arc && GF.kind === 'flat' && P.grounded && Math.hypot(P.pos.x - L.position.x, P.pos.z - L.position.z) < 2.3 && Math.abs(P.pos.y - RB.padY) < 1.6) {
    const c = RB.B.c, aw = _rkV.set(L.position.x - c.x, 0, L.position.z - c.z).normalize().clone(), P3 = c.clone().add(new THREE.Vector3(0, RB.h + .5, 0)).addScaledVector(aw, 2.2);
    RB.arc = { t: 0, T: RB.arcT || 2.1, P0: P.pos.clone(), P1: P.pos.clone().add(new THREE.Vector3(0, 26, 0)).addScaledVector(aw, -2), P2: P3.clone().add(new THREE.Vector3(0, 7, 0)).addScaledVector(aw, 3), P3 };
    sfxLaunch(); sfxSet('powerup', .5, 1.2, 1.3); rbBlip(180, .12, 0, .7, 'sawtooth'); shake = Math.max(shake, .35); haptic(40); flash.color.setHex(0xffc040); flash.position.copy(L.position).setY(L.position.y + 1); flash.intensity = 40;
    ringFx(L.position.clone().setY(RB.padY + .3), { kind: 'shock', r: 5, T: .45 });
    for (let q = 0; q < 26; q++) puff(new THREE.Vector3(P.pos.x + rand(-1, 1), RB.padY + .3, P.pos.z + rand(-1, 1)), new THREE.Vector3(rand(-3, 3), rand(4, 12), rand(-3, 3)), rand(.3, .6), .1, .03, 0xfff3c0, 0xffb000, true, 1, 1.5); }
  // THE FLIGHT: she rides the curve (position + its velocity), the cube's gravity takes her near the end
  const A = RB.arc; if (A) { A.t += dt; const u = Math.min(1, A.t / A.T), v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
    if (off || selecting) { RB.arc = null; return; }
    P.pos.set(0, 0, 0).addScaledVector(A.P0, b0).addScaledVector(A.P1, b1).addScaledVector(A.P2, b2).addScaledVector(A.P3, b3);
    P.vel.set(0, 0, 0).addScaledVector(A.P1.clone().sub(A.P0), 3 * v * v).addScaledVector(A.P2.clone().sub(A.P1), 6 * v * u).addScaledVector(A.P3.clone().sub(A.P2), 3 * u * u).divideScalar(A.T);
    P.grounded = false; P.air = Math.max(P.air || 0, .2); P.jumps = 1; if (GF.kind !== 'flat') GF.lastW.copy(P.pos); /* (a scripted move is not a teleport) */
    if (Math.random() < .7) puff(P.pos.clone(), P.vel.clone().multiplyScalar(-.15), rand(.25, .45), .25, .05, 0xfff0c0, 0xffa000, true, .8, 1.5);
    if (u >= 1) RB.arc = null; }
}
// THE REVEAL (shared by the cube sandboxes: sbReveal(target), 05e orbit too): once play is really on screen (not on the title, not under the PLAY
// LOADER), the camera eases up from behind her to frame the target, holds, eases back -- "you can't look in 3 dimensions on mobile"
const SBRV = { t0: -1, tgt: new THREE.Vector3(), armed: false };
function sbReveal(tgt) { SBRV.tgt.copy(tgt); SBRV.armed = true; SBRV.t0 = -1; }
function sbRevealTick() { if (!SBRV.armed || SBRV.t0 >= 0 || selecting || (typeof PLOAD !== 'undefined' && PLOAD.on)) return; SBRV.t0 = performance.now(); if (!DBG.camHook) DBG.camHook = sbRevealHook; }
const _rkRM = new THREE.Matrix4(), _rkRQ = new THREE.Quaternion(), _rkRP = new THREE.Vector3(), _rkRL = new THREE.Vector3();
function sbRevealHook(cam, P) { const t = (performance.now() - SBRV.t0) / 1000, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, c = SBRV.tgt;
  if (t > 3.8 || GF.kind !== 'flat') { if (DBG.camHook === sbRevealHook) DBG.camHook = null; SBRV.armed = false; return; }
  const w = ss(t / .8) * (1 - ss((t - 2.9) / .9)), aw = _rkRP.set(P.pos.x - c.x, 0, P.pos.z - c.z).normalize();
  _rkRP.copy(P.pos).addScaledVector(aw, 7.5).setY(P.pos.y + 2.2); _rkRL.copy(P.pos).setY(P.pos.y + 1.6).lerp(c, .8);
  _rkRM.lookAt(_rkRP, _rkRL, _rkY); _rkRQ.setFromRotationMatrix(_rkRM); cam.position.lerp(_rkRP, w); cam.quaternion.slerp(_rkRQ, w); cam.updateMatrixWorld(); }
// the loop hook (10_update, every frame: near or far)
function rubikTick(dt) { sbRevealTick(); if (!RB.on || selecting) return; if (!RB.built) { RB.wait = (RB.wait || 0) + dt; if (RB.wait > 1.2) { try { rbBuild(); } catch (e) { RB.err = String(e && e.stack || e).slice(0, 300); RB.on = false; console.warn('rubik', e); } } return; }
  try { rbTick(dt); } catch (e) { RB.err = String(e && e.stack || e).slice(0, 300); } }
setTimeout(() => aimRegister(2, 'rubik', add => { if (!RB.built || RB.dead) return; for (const F of RB.face) if (F.st === 'locked') add(() => RB.B.c.clone().addScaledVector(RBF[F.f].n, RB.h + .3), 1.3, F.T); }), 0);
setTimeout(() => { if (!RB.on || typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.rubik', JSON.stringify({ n: RB.n, tOn: RB.tOn, every: RB.every, tdur: RB.tdur })); } catch (e) {} };
  const mk = (lb, fn) => { const b = document.createElement('button'); const draw = () => b.textContent = lb(); draw(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); draw(); }); perfRow('MISC', b); };
  mk(() => 'RUBIK COLOURS ' + RB.n, () => { RB.n = RB.n === 6 ? 4 : RB.n === 4 ? 3 : 6; save(); rbReset(); });
  mk(() => 'RUBIK SCRAMBLE', () => rbReset());
  mk(() => 'RUBIK TURNS ' + (RB.tOn ? 'ON' : 'OFF'), () => { RB.tOn = !RB.tOn; save(); });
  for (const [n, k, lo, hi, st] of [['RUBIK TURN EVERY s', 'every', 3, 20, 1], ['RUBIK TURN SPEED s/turn', 'tdur', .5, 3, .1]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = RB[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + RB[k]; lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { RB[k] = +i.value; lb(); save(); }); r.append(t, i); perfRow('MISC', r); } }, 0);
// (debug) JAX.rubik('info' | 'solve', f (paint face f one colour: it locks) | 'nade', f (a grenade dropped into face f's port) | 'blow', f | 'all' | 'hit', f, k (shoot sticker k of face f) | 'on' (put her on top))
function rbDbg(c, f = 0, k = 0) { if (!RB.built) return { on: RB.on, wait: RB.wait, err: RB.err }; const P = player, B = RB.B, F = RB.face[f];
  if (c === 'solve') { for (const S of rbOnFace(f)) S.col = S.from = 0; if (rbSolid(f)) rbLock(f); return F.st; }
  if (c === 'nade') { const n = RBF[f].n; throwGrenade(B.c.clone().addScaledVector(n, B.h + 1.4), n.clone().multiplyScalar(-2)); return F.st; }
  if (c === 'blow') { if (F.st === 'open') rbDbg('solve', f); rbBlow(F); return RB.face.map(o => o.st); }
  if (c === 'all') { for (let i = 0; i < 6; i++) rbDbg('blow', i); return RB.fin; }
  if (c === 'hit') { const S = rbOnFace(f)[k]; if (!S) return null; const w = S.pos.clone().applyQuaternion(RB.cub[S.ci].Q).add(B.c); const T = rbAt(w, .1); if (T) hiveHurt(T, 1, w); return [S.col, T === S.T]; }
  if (c === 'turn') { rbTurnStop(); Object.assign(RB.tq, { st: 'warn', w: 0, ax: f, L: k || 1, dir: 1 }); rbWarnShow(RB.tq); rbRumble(RB.warn + RB.tdur); return RB.tq; }
  if (c === 'pad') { const L = RB.pad.position; P.pos.set(L.x, RB.padY + .45, L.z); P.vel.set(0, 0, 0); return true; }
  if (c === 'on') { P.pos.copy(B.c).setY(B.c.y + B.h + 2); P.vel.set(0, 0, 0); return true; }
  return { c: B.c.toArray(), h: B.h, n: RB.n, own: GF.orb && GF.orb.own, kind: GF.kind, dead: RB.dead, fin: RB.fin, err: RB.err, faces: RB.face.map((o, i) => o.st + ':' + rbOnFace(i).map(S => S.gone ? '-' : S.col).join('')), fly: RB.fly.length, turn: RB.tq && { st: RB.tq.st, ax: RB.tq.ax, L: RB.tq.L, k: RB.tq.k, t: RB.tq.t }, carried: RB.carryN || 0 }; }
setTimeout(() => { if (window.JAX) window.JAX.rubik = rbDbg; }, 0);
