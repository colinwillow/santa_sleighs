// ---------------------------------------------------------------- THE RED BARREL (build 576, his: "I put a model for a barrel: barrel_red in the powerups
// folder. It can replace the current barrels. It's destructible: I made it in pieces so you can blow it up and the pieces go flying.")
// THE FILE: models/props/barrel_red.glb (tools/barrel_prep.py from his models/powerups/barrel_red.glb: 30 Tripo parts WELDED, each RE-CENTRED on its
// own bounds with its REST OFFSET on its node -- Tripo puts every pivot at the model origin; biggest part first; the 2K jpeg -> a 1K webp; 336 KB).
// INTACT: all 30 parts merged into ONE geometry, one material, ONE InstancedMesh for every red barrel in the world (one draw, plus its shadow); each
// barrel record (01 addBarrel: b.pos = its centre) is one instance, turned by its own b.ry, scaled to the old barrel (1.1 m tall, r ~.41).
// BLOWN (05 barrel fuse -> barrelBreak): that barrel's instance goes and its 30 PIECES appear at their rest offsets, flung out from the blast centre
// with spin, burning + smoking for a moment, then settle, shrink and sink away. Physics: RAPIER when it is on (02c: a box collider per piece from its
// bounds, drawn here -- the body is 'ext'), our own otherwise (gravity, the solid top under it, bounce, friction, rest). ALL live pieces of all
// barrels draw in ONE BatchedMesh (30 geometries, one draw). The cap: BARREL.soft live pieces -> a break throws only its biggest few; BARREL.hard ->
// the oldest goes. Gameplay is untouched (the blast, the chain, the loot roll, the aim / collision boxes all read b.pos as before).
// BARREL MODEL: NEW / OLD on the perf panel (remembered: santa.barrel); OLD = the cylinder + band groups as before.
const BARREL = { file: './models/props/barrel_red.glb', S: 1.1, H: .55, soft: 70, hard: 100, life: [3.6, 5.2], burn: 1.4,
  mat: null, mesh: null, cap: 0, batch: null, geo: [], off: [], half: [], pieces: [], loadMs: 0 };
const _brF = new THREE.Frustum(), _brPM = new THREE.Matrix4(), _brSp = new THREE.Sphere(new THREE.Vector3(), 2.6); /* the barrels' view cull (barrelTick) */
const _brM = new THREE.Matrix4(), _brQ = new THREE.Quaternion(), _brP = new THREE.Vector3(), _brS = new THREE.Vector3(), _brV = new THREE.Vector3(), _brY = new THREE.Vector3(0, 1, 0), _brE = new THREE.Euler();
function barrelMesh(cap) { /* the intact instances: (re)made at double size when the world holds more barrels */
  const old = BARREL.mesh; BARREL.cap = cap;
  const m = BARREL.mesh = new THREE.InstancedMesh(BARREL.merged, BARREL.mat, cap); m.name = 'red barrels'; m.count = 0; m.frustumCulled = false;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.userData.shKeep = 1; scene.add(m);
  if (old) { scene.remove(old); old.dispose(); } }
setTimeout(() => { const t0 = performance.now();   /* deferred: gltfLoader (07) is declared after this part */
  gltfLoader.load(BARREL.file + '?v=' + BUILD, g => {
    const parts = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) parts.push(o); });
    parts.sort((a, b) => a.parent.name.localeCompare(b.parent.name) || a.name.localeCompare(b.name));
    const S = BARREL.S, src = parts[0].material; src.map.anisotropy = 4;
    BARREL.mat = new THREE.MeshStandardMaterial({ map: src.map, roughness: .5, metalness: .15 }); BARREL.mat.name = 'barrel_red';
    if (typeof accentPatch === 'function') accentPatch(BARREL.mat, 'prop'); /* (03c) the painted accent layer, as the old barrel had */
    const whole = [];
    for (const o of parts) { const p = o.getWorldPosition(new THREE.Vector3()), gg = o.geometry.clone();
      gg.scale(S, S, S); gg.computeBoundingBox(); const bb = gg.boundingBox;
      BARREL.geo.push(gg); BARREL.off.push(new THREE.Vector3(p.x * S, p.y * S - BARREL.H, p.z * S)); BARREL.half.push(bb.getSize(new THREE.Vector3()).multiplyScalar(.5));
      whole.push(gg.clone().translate(p.x * S, p.y * S - BARREL.H, p.z * S)); }
    BARREL.merged = mergeGeometries(whole, false); BARREL.merged.computeBoundingSphere();
    barrelMesh(Math.max(64, barrels.length * 2));
    const nv = BARREL.geo.reduce((a, q) => a + q.attributes.position.count, 0), ni = BARREL.geo.reduce((a, q) => a + q.index.count, 0);
    const B = BARREL.batch = new THREE.BatchedMesh(BARREL.hard, nv, ni, BARREL.mat); B.name = 'barrel pieces'; B.castShadow = true; B.frustumCulled = false; B.perObjectFrustumCulled = false; B.userData.shKeep = 1;
    BARREL.gid = BARREL.geo.map(q => B.addGeometry(q)); scene.add(B);
    try { barrelLow(src.map); } catch (e) { console.warn('[barrel] low-poly', e); }
    BARREL.loadMs = Math.round(performance.now() - t0); BRL.ready = true; barrelShow();
    console.log('[barrel] 30 pieces', nv, 'verts', ni / 3, 'tris', BARREL.loadMs, 'ms');
  }, undefined, e => console.warn('[barrel] load failed', e)); }, 0);
// which barrels show their OLD group (the model not loaded yet, or OLD picked)
function barrelShow() { const old = !(BRL.ready && BRL.mode === 'new'); for (const b of barrels) { if (!b.alive) continue; if (old) scene.add(b.m); else scene.remove(b.m); }
  if (BARREL.mesh) BARREL.mesh.visible = !old; if (old && BLOD.mesh) { BLOD.mesh.visible = false; BLOD.mesh.count = 0; } }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'); row.appendChild(b);
  const lbl = () => b.textContent = 'BARREL MODEL: ' + (BRL.mode === 'new' ? 'NEW (his red barrel, breaks into 30 pieces)' : 'OLD (cylinder)'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BRL.mode = BRL.mode === 'new' ? 'old' : 'new'; try { localStorage.setItem('santa.barrel', BRL.mode); } catch (er) {} lbl(); barrelShow(); }); }, 0);

// a barrel blows: its 30 pieces fly. false = not handled (OLD / not loaded / her local gravity): the caller throws its old debris
function barrelBreak(b) {
  if (!BRL.ready || BRL.mode !== 'new' || GF.local) return false;
  const L = BARREL.pieces, n = L.length >= BARREL.soft ? 8 : BARREL.geo.length; /* near the cap: only the biggest few */
  _brQ.setFromAxisAngle(_brY, b.ry || 0); const rap = RPH.on && RPH.ready;
  for (let i = 0; i < n; i++) {
    if (L.length >= BARREL.hard) barrelDrop(0);
    const o = _brV.copy(BARREL.off[i]).applyQuaternion(_brQ), x = b.pos.x + o.x, y = b.pos.y + o.y, z = b.pos.z + o.z;
    const dx = o.x, dy = o.y + .35, dz = o.z, dl = Math.hypot(dx, dy, dz) || 1, sp = rand(6, 12) * (i < 4 ? .7 : 1);   /* out from the blast centre (a little below the middle) */
    const v = new THREE.Vector3(dx / dl * sp, Math.abs(dy / dl) * sp * .6 + rand(3, 7), dz / dl * sp), w = new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9));
    const P = { i, p: new THREE.Vector3(x, y, z), v, w, q: _brQ.clone(), age: 0, life: rand(BARREL.life[0], BARREL.life[1]), rest: false, burn: i < 12 ? rand(.6, BARREL.burn) : 0, id: BARREL.batch.addInstance(BARREL.gid[i]), d: null };
    if (rap) { const h = BARREL.half[i]; const d = rphSpawn(x, y, z, v.x, v.y, v.z, 0xc2311f, Math.max(.06, h.x * 1.8), P.life, 9, null, Math.max(.06, h.y * 1.8), Math.max(.06, h.z * 1.8));
      if (d) { d.ext = true; d.life = P.life + .2; d.body.setRotation(P.q, true); P.d = d; } }
    L.push(P); }
  return true;
}
function barrelDrop(k) { const P = BARREL.pieces[k]; BARREL.batch.deleteInstance(P.id); if (P.d && P.d.body) { const j = RPH.bodies.indexOf(P.d); if (j >= 0) rphKill(P.d, j); } BARREL.pieces.splice(k, 1); }
// every frame (10 update): the intact instances, then the pieces
/* LOW-POLY RED BARREL (frame-rate pass, his versus match heating the phone): the intact barrel is his 30 welded parts, 4047 tris, drawn per barrel in view in
   the main AND the shadow pass. Past BLOD.d metres from the camera a ~320-tri stand-in draws instead: a 16-sided lathe whose profile is the model's own outer
   radius in 10 height slices (so its rims and bulges stay), coloured per vertex from his texture at the nearest point of the real model (same size, same
   material settings + accent layer; one more draw while both are in use). Up close: his model as before. A blast still throws his 30 pieces; gameplay reads
   b.pos as before. Perf PERFORMANCE: BARREL LOD: NEAR FULL / ALL LOW (default) / ALL FULL (santa.barrellod2). */
const BLOD = { file: './models/props/barrel_red_lowpoly.glb', mode: (() => { try { const v = localStorage.getItem('santa.barrellod2'); return ['near', 'low', 'full'].includes(v) ? v : 'low'; } catch (e) { return 'low'; } })() /* (his, Dec 7: "that barrel is good enough to look at up close ... just not for explosions") ALL LOW is the default everywhere (a new key, santa.barrellod2, so a saved NEAR FULL does not hold it back) */, d: 12, mesh: null, cap: 0, tris: 0 };
function barrelLow(map) { const G = BARREL.merged, P = G.attributes.position, UV = G.attributes.uv; if (!P || !UV) return; G.computeBoundingBox(); const bb = G.boundingBox, y0 = bb.min.y, y1 = bb.max.y, NS = 10, SEG = 16;
  const rad = new Float32Array(NS + 1); for (let i = 0; i < P.count; i++) { const y = P.getY(i), r = Math.hypot(P.getX(i), P.getZ(i)), k = Math.round((y - y0) / (y1 - y0) * NS); if (r > rad[k]) rad[k] = r; }
  for (let k = 0; k <= NS; k++) if (!rad[k]) rad[k] = rad[Math.max(0, k - 1)] || .3;
  const pts = [new THREE.Vector2(0, y0)]; for (let k = 0; k <= NS; k++) pts.push(new THREE.Vector2(rad[k], y0 + (y1 - y0) * k / NS)); pts.push(new THREE.Vector2(0, y1));
  const L = new THREE.LatheGeometry(pts, SEG); L.deleteAttribute('uv'); L.computeVertexNormals();
  /* the colour: his texture at the nearest few points of the real model (a canvas copy of the map, read once) */
  const img = map && map.image; let px = null, W = 0, H = 0; if (img) { W = img.width; H = img.height; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(img, 0, 0); px = c2.getImageData(0, 0, W, H).data; }
  const LP = L.attributes.position, col = new Float32Array(LP.count * 3), C = new THREE.Color(), K = 4, bi = new Int32Array(K), bd = new Float32Array(K);
  for (let v = 0; v < LP.count; v++) { const x = LP.getX(v), y = LP.getY(v), z = LP.getZ(v); bd.fill(1e9); bi.fill(-1);
    for (let i = 0; i < P.count; i++) { const dx = P.getX(i) - x, dy = P.getY(i) - y, dz = P.getZ(i) - z, d = dx * dx + dy * dy + dz * dz; if (d >= bd[K - 1]) continue; let j = K - 1; while (j > 0 && bd[j - 1] > d) { bd[j] = bd[j - 1]; bi[j] = bi[j - 1]; j--; } bd[j] = d; bi[j] = i; }
    let r = 0, g = 0, b = 0, n = 0; for (let j = 0; j < K; j++) { const i = bi[j]; if (i < 0) continue; if (px) { const u = UV.getX(i), w = UV.getY(i), xx = Math.min(W - 1, Math.max(0, Math.floor((u - Math.floor(u)) * W))), yy = Math.min(H - 1, Math.max(0, Math.floor((w - Math.floor(w)) * H))), o = (yy * W + xx) * 4; r += px[o]; g += px[o + 1]; b += px[o + 2]; } else { r += 200; g += 40; b += 40; } n++; }
    C.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace); col[v * 3] = C.r; col[v * 3 + 1] = C.g; col[v * 3 + 2] = C.b; }
  L.setAttribute('color', new THREE.BufferAttribute(col, 3)); BLOD.geo = L; BLOD.tris = (L.index ? L.index.count : LP.count) / 3;
  const m = BLOD.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .15 }); m.name = 'barrel_red_lo'; if (typeof accentPatch === 'function') accentPatch(m, 'prop');
  barrelLowMesh(BARREL.cap || 64); BLOD.src = 'lathe'; console.log('[barrel] low-poly', BLOD.tris, 'tris'); barrelLowHis(); }
/* (his, Dec 7: "the far version you made by decimating looks bad -- the texture looks horrible ... this is ~500 poly") HIS far barrel: models/props/
   barrel_red_lowpoly.glb (552 tris, one 2048 JPEG -- the loader's TEXCAP cuts it to 1024, 512 on a phone), scaled to the near barrel's own height and centred
   like it, drawn by the same one InstancedMesh. The lathe above stays only until it arrives (or if it fails). The blast still throws the 30 segmented pieces. */
function barrelLowHis() { if (BLOD.his) return; BLOD.his = 1; gltfLoader.load(BLOD.file + '?v=' + BUILD, g => { let M = null; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh && !M) M = o; }); if (!M) return;
    const G = M.geometry.clone(); G.applyMatrix4(M.matrixWorld); G.computeBoundingBox(); BARREL.merged.computeBoundingBox(); const a = G.boundingBox, b = BARREL.merged.boundingBox, s = (b.max.y - b.min.y) / Math.max(1e-3, a.max.y - a.min.y);
    G.translate(-(a.min.x + a.max.x) / 2, -a.min.y, -(a.min.z + a.max.z) / 2); G.scale(s, s, s); G.translate((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2); if (!G.attributes.normal) G.computeVertexNormals();
    const src = M.material, mat = new THREE.MeshStandardMaterial({ map: src.map || null, roughness: .5, metalness: .15 }); mat.name = 'barrel_red_lo'; if (mat.map) mat.map.anisotropy = 4; if (typeof accentPatch === 'function') accentPatch(mat, 'prop');
    try { texShrinkAll({ traverse: f => f({ material: mat }) }, typeof MEMSAFE !== 'undefined' && MEMSAFE.cap ? TEXCAP.phone : TEXCAP.max); } catch (e) {}   /* (the loader's TEXCAP swaps its shrunk copy into the GLB's own material, later: this one takes it too) */
    const oldG = BLOD.geo, oldM = BLOD.mat; BLOD.geo = G; BLOD.mat = mat; BLOD.tris = (G.index ? G.index.count : G.attributes.position.count) / 3; BLOD.src = 'his'; BLOD.texW = mat.map && mat.map.image ? mat.map.image.width : 0;
    barrelLowMesh(BLOD.cap || BARREL.cap || 64); try { oldG.dispose(); oldM.dispose(); } catch (e) {} G.computeBoundingBox();
    console.log('[barrel] far = his low-poly', BLOD.tris, 'tris, tex', BLOD.texW, 'scale', s.toFixed(3), 'r', ((G.boundingBox.max.x - G.boundingBox.min.x) / 2).toFixed(2), 'vs', ((b.max.x - b.min.x) / 2).toFixed(2)); },
  undefined, e => console.warn('[barrel] his low-poly failed (the lathe stays)', e)); }
function barrelLowMesh(cap) { const old = BLOD.mesh; BLOD.cap = cap; const m = BLOD.mesh = new THREE.InstancedMesh(BLOD.geo, BLOD.mat, cap); m.name = 'red barrels lo'; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = m.receiveShadow = true; m.userData.shKeep = 1; m.count = 1; m.setMatrixAt(0, _brM.makeTranslation(0, -1e4, 0)); /* one instance far below: compiled with the first frames, not at the first far barrel */ scene.add(m); if (old) { scene.remove(old); old.dispose(); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), N = { near: 'NEAR FULL (low-poly past ' + BLOD.d + ' m)', low: 'ALL LOW', full: 'ALL FULL (4k tris each)' }, lb = () => b.textContent = 'BARREL LOD: ' + N[BLOD.mode]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLOD.mode = { near: 'low', low: 'full', full: 'near' }[BLOD.mode]; lb(); try { localStorage.setItem('santa.barrellod2', BLOD.mode); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);
function barrelTick(dt) {
  if (!BRL.ready) return;
  const M = BARREL.mesh;
  if (BRL.mode === 'new') { let n = 0; if (barrels.length > BARREL.cap) barrelMesh(barrels.length * 2);
    /* (optimization pass) only the barrels the camera can see -- or near enough to throw a shadow into view -- go in the instance list: 31 barrels x ~4k
       tris were ALL drawn every frame, main + shadow pass (250k of the street view's 860k tris), wherever they stood. Same look: an off-screen barrel
       drew nothing visible. */
    const cm = camera; _brPM.multiplyMatrices(cm.projectionMatrix, cm.matrixWorldInverse); _brF.setFromProjectionMatrix(_brPM); const PP = player.pos;
    const LO = BLOD.mesh && BLOD.mode !== 'full' ? BLOD.mesh : null, dLo = BLOD.mode === 'low' ? -1 : BLOD.d * BLOD.d, CP = BLOD.camP || cm.position; /* (camP: a test camera only) */ let nl = 0; if (LO && barrels.length > BLOD.cap) barrelLowMesh(barrels.length * 2);
    for (const b of barrels) { if (!b.alive) continue; _brSp.center.copy(b.pos); _brSp.center.y += .6; if (b.pos.distanceToSquared(PP) > 144 && !_brF.intersectsSphere(_brSp)) continue; _brQ.setFromAxisAngle(_brY, b.ry || 0); _brM.compose(b.pos, _brQ, _brS.set(1, 1, 1));
      if (LO && b.pos.distanceToSquared(CP) > dLo) BLOD.mesh.setMatrixAt(nl++, _brM); else BARREL.mesh.setMatrixAt(n++, _brM); }
    BARREL.mesh.count = n; BARREL.mesh.visible = n > 0; if (n) BARREL.mesh.instanceMatrix.needsUpdate = true;
    if (BLOD.mesh && (LO || BLOD.mesh.count)) { if (BLOD.mesh.userData.warm === undefined) BLOD.mesh.userData.warm = 20; if (BLOD.mesh.userData.warm > 0 && !nl) { BLOD.mesh.userData.warm--; } else { BLOD.mesh.count = nl; BLOD.mesh.visible = nl > 0; if (nl) BLOD.mesh.instanceMatrix.needsUpdate = true; } } }
  else { if (M.visible) M.visible = false; if (BLOD.mesh && BLOD.mesh.visible) { BLOD.mesh.visible = false; BLOD.mesh.count = 0; } }
  const L = BARREL.pieces, B = BARREL.batch;
  for (let k = L.length - 1; k >= 0; k--) { const P = L[k]; P.age += dt; if (P.age > P.life) { barrelDrop(k); continue; }
    const d = P.d;
    if (d && d.body) { const t = d.body.translation(), r = d.body.rotation(); P.p.set(t.x, t.y, t.z); P.q.set(r.x, r.y, r.z, r.w); const lv = d.body.linvel(); P.v.set(lv.x, lv.y, lv.z); }
    else { if (d && d.hand) { P.p.set(d.hand.t.x, d.hand.t.y, d.hand.t.z); P.v.set(d.hand.v.x, d.hand.v.y, d.hand.v.z); P.q.set(d.hand.r.x, d.hand.r.y, d.hand.r.z, d.hand.r.w); P.d = null; }  /* Rapier let it go: carry on here */
      if (!P.rest) { const h = BARREL.half[P.i].y;
        P.v.y -= 24 * dt; P.p.addScaledVector(P.v, dt);
        const fl = floorBelow(P.p.x, P.p.z, P.p.y + h) + h * .8;
        if (P.p.y < fl) { P.p.y = fl;
          if (Math.abs(P.v.y) < 2) { P.rest = true; P.v.set(0, 0, 0); P.life = Math.min(P.life, P.age + 1.6); }
          else { P.v.y = -P.v.y * .35; P.v.x *= .55; P.v.z *= .55; P.w.multiplyScalar(.5); } }   /* a bounce: one-off losses on contact, not a per-frame scrub */
        _brE.set(P.w.x * dt, P.w.y * dt, P.w.z * dt); P.q.premultiply(_brQ.setFromEuler(_brE)); } }
    if (P.burn > 0 && P.age < P.burn && Math.random() < dt * 9) {   /* burning + smoking for a moment */
      puff(_brP.copy(P.p), new THREE.Vector3(rand(-.3, .3), rand(.6, 1.4), rand(-.3, .3)), rand(.25, .45), .18, .05, 0xffd070, 0xff4010, true, 1, 1.2, 1);
      if (Math.random() < .45) puff(_brP.copy(P.p), new THREE.Vector3(rand(-.2, .2), rand(.8, 1.4), rand(-.2, .2)), rand(.9, 1.5), .15, .6, 0x4a423c, 0x262422, false, .5, .8, .6); }
    const fade = Math.min(1, (P.life - P.age) / .6); if (P.rest && fade < 1) P.p.y -= .35 * dt;   /* shrinks + sinks away */
    _brM.compose(P.p, P.q, _brS.setScalar(fade)); B.setMatrixAt(P.id, _brM); }
  B.visible = L.length > 0;
}
function barrelPerf() { return BARREL.pieces.length ? `<br><b>BARREL</b> ${BARREL.pieces.length}/${BARREL.hard} pieces` : ''; }
window.BARRELDBG = { BARREL, BRL, barrels: () => barrels, boom: i => { const b = barrels.filter(q => q.alive)[i || 0]; if (b) b.fuse = .001; return b && b.pos; } };
