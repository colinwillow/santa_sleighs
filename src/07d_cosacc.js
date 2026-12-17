// ---------------------------------------------------------------- COSMETICS step 2 (build 963, docs/COSMETICS.md): ACCESSORIES on the ATTACH SOCKETS (05g attachBuild,
// docs/ATTACH_POINTS.md). Three slots in the cosmetics table (03e COS.items): HEAD (the TOP HAT), BACK (the CAPE), FEET (the MAG BOOTS); each has a free NONE.
// Look only: no collision, no balance. Every hero (the sockets are measured from each skin); online the loadout rides the state stream (11 'cs') and the
// other phone dresses her puppet the same way (accPuppet).
//  * Placed every frame from the socket's world pose (socket point + frame = bone matrixWorld x the measured local p / q), after the pose is final.
//  * Size follows the hero: the hat from the head (headTop -> Head bone), the boots from the foot (foot -> toe bone, sole -> ankle), the cape from the shoulders.
//  * THE CAPE IS CLOTH (his rule: a cape sways, live): a CAPE.nx x CAPE.ny verlet grid in WORLD space, its top row pinned across her shoulders on the BACK
//    socket, gravity (the game's down: gravVis), air drag, stretch + bend links, and kept off her body: a plane just behind her back and spheres on the
//    hips / thighs / knees. She runs -> it streams behind; she stops -> it settles and swings. A jump of more than CAPE.snap m in a frame (a respawn, a warp) resets it.
//  * Perf panel > COSMETICS: HEAD / BACK / FEET cycle the slots; HAT SIZE, BOOT SIZE, CAPE LENGTH tune the fit on the phone (santa.acctune).
const ACCS = { tune: { hat: 1, boot: 1.12, cape: 1 }, key: 'santa.acctune', me: null, accent: 0xff2aa8 };
try { Object.assign(ACCS.tune, JSON.parse(localStorage.getItem(ACCS.key) || '{}')); } catch (e) {}
const CAPE = { nx: 7, ny: 10, len: .9, iters: 5, drag: 1.6, grav: 9.8, off: .04, snap: 1.6, sub: 2 };
const _acP = new THREE.Vector3(), _acQ = new THREE.Quaternion(), _acA = new THREE.Vector3(), _acB = new THREE.Vector3(), _acC = new THREE.Vector3(), _acD = new THREE.Vector3(),
  _acX = new THREE.Vector3(), _acY = new THREE.Vector3(), _acZ = new THREE.Vector3(), _acM = new THREE.Matrix4(), _acS = new THREE.Vector3();
// ---- the meshes (procedural, metres; origin at the contact point, +Y out of the surface, +Z forward -- the socket standard)
const ACCM = {
  dark: new THREE.MeshStandardMaterial({ color: 0x15121c, roughness: .45, metalness: .55 }),
  darkD: new THREE.MeshStandardMaterial({ color: 0x15121c, roughness: .45, metalness: .55, side: THREE.DoubleSide }),
  trim: new THREE.MeshStandardMaterial({ color: 0x222028, roughness: .3, metalness: .8 }),
  glow: new THREE.MeshStandardMaterial({ color: 0x220010, emissive: ACCS.accent, emissiveIntensity: 2.2, roughness: .4, toneMapped: false }),
  capeOut: new THREE.MeshStandardMaterial({ color: 0x17101f, roughness: .8, metalness: .05, side: THREE.FrontSide }),
  capeIn: new THREE.MeshStandardMaterial({ color: 0x7a0c4c, emissive: 0x2a0218, roughness: .7, side: THREE.BackSide }) };
// (1003) a FINISH's material set (+ a copy's GLOW tier / ANIMATED modifier): procedural PBR, so it reads the same on every hero (NEW-HERO rule).
// Cached by finish + modifiers; animated glows are pulsed / hue-cycled each frame (accMatTick).
ACCS.mats = {}; ACCS.animMats = [];
function cosMats(it) { if (!it) return ACCM; const f = cosFinish(it), M = cosMods(it.id); if (!f && !M.glow && !M.anim) return ACCM;
  const key = (f ? f.id : 'base') + ':' + M.glow + (M.anim ? 'a' : ''); if (ACCS.mats[key]) return ACCS.mats[key];
  const P = f ? f.paint : {}, mk = (base, col, o = {}) => { let m; if (P.iri && (base === ACCM.dark || base === ACCM.trim)) m = new THREE.MeshPhysicalMaterial({ color: col, metalness: P.metal ?? .55, roughness: P.rough ?? .15, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 820], side: base.side });
      else { m = base.clone(); if (col != null) m.color.setHex(col); if (P.metal != null) m.metalness = P.metal; if (P.rough != null) m.roughness = P.rough; } return Object.assign(m, o); };
  const S = { dark: mk(ACCM.dark, f ? P.dark : null), trim: mk(ACCM.trim, f ? P.trim : null), darkD: mk(ACCM.darkD, f ? P.dark : null), glow: ACCM.glow.clone(),
    capeOut: mk(ACCM.capeOut, f ? P.dark : null), capeIn: ACCM.capeIn.clone() };
  if (f && P.darkGlow) { S.dark.emissive = new THREE.Color(P.glow).multiplyScalar(P.darkGlow); S.darkD.emissive = S.dark.emissive.clone(); }
  if (f) { S.glow.emissive.setHex(P.glow); S.capeIn.color.setHex(P.glow).multiplyScalar(.35); S.capeIn.emissive.setHex(P.glow).multiplyScalar(.12); }
  S.glow.emissiveIntensity = ((f && P.glowK) || 2.2) * (1 + .45 * M.glow); S.glowK0 = S.glow.emissiveIntensity;
  if ((f && f.holo) || M.anim) { S.anim = { holo: !!(f && f.holo), speed: (f && f.speed) || .15, base: S.glow.emissive.clone() }; ACCS.animMats.push(S); }
  return ACCS.mats[key] = S; }
const _amH = {};
function accMatTick() { const t = performance.now() / 1000; for (const S of ACCS.animMats) { const A = S.anim;
    if (A.holo) { A.base.getHSL(_amH); S.glow.emissive.setHSL((_amH.h + t * A.speed) % 1, .9, .55); } else S.glow.emissive.copy(A.base);
    S.glow.emissiveIntensity = S.glowK0 * (.75 + .45 * (.5 + .5 * Math.sin(t * 4.2))); } }
function accTopHat(M = ACCM) { const g = new THREE.Group(), add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(.168, .168, .012, 28), M.dark, .006); /* the brim */
  add(new THREE.CylinderGeometry(.104, .1, .17, 24), M.dark, .095); /* the crown */
  add(new THREE.CylinderGeometry(.103, .102, .028, 24, 1, true), M.glow, .028); /* the neon band */
  add(new THREE.CylinderGeometry(.106, .106, .006, 24), M.trim, .18); /* the lid rim */
  g.userData.kind = 'tophat'; return g; }
function accBoot(M = ACCM) { const g = new THREE.Group(), add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
  /* unit boot: 1 wide, 1 tall (sole -> ankle top), 1 long, toe at +Z; scaled per frame to her foot */
  add(new THREE.BoxGeometry(1.08, .14, 1.06), M.trim, 0, .07, 0); /* the mag sole */
  add(new THREE.BoxGeometry(1.1, .035, 1.08), M.glow, 0, .155, 0); /* the glow strip */
  add(new THREE.SphereGeometry(.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.dark, 0, .16, .2, 1.02, .62, .62); /* the toe cap */
  add(new THREE.BoxGeometry(.98, .5, .62), M.dark, 0, .4, -.14); /* the upper */
  add(new THREE.CylinderGeometry(.5, .52, .5, 18, 1, true), M.darkD, 0, .82, -.2, 1, 1, .95); /* the cuff (open: two-sided) */
  add(new THREE.TorusGeometry(.5, .045, 6, 18), M.glow, 0, 1.06, -.2, 1, 1, .95).rotation.x = Math.PI / 2; /* the cuff ring */
  g.userData.kind = 'boot'; return g; }
// ---- a CAPE: the cloth state + its two-sided mesh
function capeMake(it, M = ACCM) { const nx = CAPE.nx, ny = CAPE.ny, n = nx * ny, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; uv[k * 2] = i / (nx - 1); uv[k * 2 + 1] = 1 - j / (ny - 1);
    if (i < nx - 1 && j < ny - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const inM = it && it.lining ? (M['lin' + it.lining] || (M['lin' + it.lining] = Object.assign(M.capeIn.clone(), {}))) : M.capeIn; if (it && it.lining) { inM.color.setHex(it.lining); inM.emissive.setHex(it.lining).multiplyScalar(.25); } /* (988) a coloured lining (the FOUNDER CAPE: gold) */
  const grp = new THREE.Group(), a = new THREE.Mesh(g, M.capeOut), b = new THREE.Mesh(g, inM); for (const m of [a, b]) { m.frustumCulled = false; m.castShadow = true; grp.add(m); }
  return { grp, g, p: new Float32Array(n * 3), o: new Float32Array(n * 3), ok: false, last: new THREE.Vector3(), rest: { h: 0, v: 0 } }; }
// the pinned top row in the world: across the shoulders on the BACK socket (socket +Y = backward, +Z = up)
function capePins(C, S, w, out) { _acY.set(0, 1, 0).applyQuaternion(S.q); _acZ.set(0, 0, 1).applyQuaternion(S.q); _acX.crossVectors(_acY, _acZ);
  for (let i = 0; i < CAPE.nx; i++) { const u = i / (CAPE.nx - 1) * 2 - 1; out[i] = (out[i] || new THREE.Vector3()).copy(S.p).addScaledVector(_acX, u * w * .5).addScaledVector(_acZ, .13).addScaledVector(_acY, .025 - .035 * u * u); }
  return out; }
function capeTick(C, S, body, dt) { const nx = CAPE.nx, ny = CAPE.ny, w = body.shW, L = CAPE.len * ACCS.tune.cape, P = C.p, O = C.o; C.pins = capePins(C, S, w, C.pins || []);
  const down = gravVis(_acD.set(0, -1, 0)).normalize(), back = _acB.set(0, 1, 0).applyQuaternion(S.q);
  C.rest.h = w / (nx - 1); C.rest.v = L / (ny - 1);
  const mid = C.pins[nx >> 1]; if (!C.ok || mid.distanceTo(C.last) > CAPE.snap) { /* fresh / teleported: hang it straight down, a little out behind */
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3, q = _acA.copy(C.pins[i]).addScaledVector(down, j * C.rest.v).addScaledVector(back, j * .012); P[k] = O[k] = q.x; P[k + 1] = O[k + 1] = q.y; P[k + 2] = O[k + 2] = q.z; }
    C.ok = true; }
  C.last.copy(mid); dt = Math.min(dt, 1 / 30); if (dt <= 0) return capeDraw(C);
  const h = dt / CAPE.sub, damp = Math.exp(-CAPE.drag * h), gk = CAPE.grav * h * h;
  for (let s = 0; s < CAPE.sub; s++) {
    for (let k = nx * 3; k < P.length; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; P[k] += (x - O[k]) * damp + down.x * gk; P[k + 1] += (y - O[k + 1]) * damp + down.y * gk; P[k + 2] += (z - O[k + 2]) * damp + down.z * gk; O[k] = x; O[k + 1] = y; O[k + 2] = z; }
    for (let i = 0; i < nx; i++) { const k = i * 3, q = C.pins[i]; O[k] = P[k]; O[k + 1] = P[k + 1]; O[k + 2] = P[k + 2]; P[k] = q.x; P[k + 1] = q.y; P[k + 2] = q.z; }
    for (let it = 0; it < CAPE.iters; it++) {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i;
        if (i < nx - 1) capeLink(P, a, a + 1, C.rest.h, j === 0); if (j < ny - 1) capeLink(P, a, a + nx, C.rest.v, j === 0); if (j < ny - 2) capeLink(P, a, a + 2 * nx, C.rest.v * 2, j === 0, .5); }
      capeBody(P, nx, S, back, body); } }
  capeDraw(C); }
function capeLink(P, a, b, r, pinA, k = 1) { const ia = a * 3, ib = b * 3, dx = P[ib] - P[ia], dy = P[ib + 1] - P[ia + 1], dz = P[ib + 2] - P[ia + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - r) / d * k;
  if (pinA) { P[ib] -= dx * f; P[ib + 1] -= dy * f; P[ib + 2] -= dz * f; return; }
  const hf = f * .5; P[ia] += dx * hf; P[ia + 1] += dy * hf; P[ia + 2] += dz * hf; P[ib] -= dx * hf; P[ib + 1] -= dy * hf; P[ib + 2] -= dz * hf; }
function capeBody(P, nx, S, back, body) { /* off her body: behind the plane of her back, outside the leg spheres */
  for (let k = nx * 3; k < P.length; k += 3) { _acA.set(P[k] - S.p.x, P[k + 1] - S.p.y, P[k + 2] - S.p.z); const d = _acA.dot(back);
    if (d < CAPE.off) { const f = CAPE.off - d; P[k] += back.x * f; P[k + 1] += back.y * f; P[k + 2] += back.z * f; }
    for (const B of body.sph) { const dx = P[k] - B.p.x, dy = P[k + 1] - B.p.y, dz = P[k + 2] - B.p.z, dd = dx * dx + dy * dy + dz * dz; if (dd < B.r * B.r && dd > 1e-8) { const s = B.r / Math.sqrt(dd); P[k] = B.p.x + dx * s; P[k + 1] = B.p.y + dy * s; P[k + 2] = B.p.z + dz * s; } } } }
function capeDraw(C) { C.g.attributes.position.array.set(C.p); C.g.attributes.position.needsUpdate = true; C.g.computeVertexNormals(); C.g.computeBoundingSphere(); }
// ---- a DRESSED BODY: one per hero on screen (her + each online puppet). src = the hero's rec (its measured sockets), bone(b) = the matching bone here
function accBody() { return { eq: {}, hat: null, cape: null, boots: null, body: { shW: .36, sph: [] } }; }
function accSock(D, src, bone, name, out) { const S = attachBuild(src)[name]; if (!S) return null; const b = bone(S.bone); if (!b) return null;
  out.p = out.p || new THREE.Vector3(); out.q = out.q || new THREE.Quaternion(); if (S.authored) { b.getWorldPosition(out.p); b.getWorldQuaternion(out.q); return out; }
  out.p.copy(S.p).applyMatrix4(b.matrixWorld); b.getWorldQuaternion(out.q); out.q.multiply(S.q); return out; }
function accBone(src, bone, re) { const C = src._accB || (src._accB = {}); let f = C[re.source]; if (f === undefined) { f = null; src.scene.traverse(o => { if (!f && o.isBone && re.test(o.name)) f = o; }); C[re.source] = f; } return f ? bone(f) : null; } /* found once per hero */
function accEquipOn(D, eq) { /* (re)build the pieces whose item changed */
  const want = { head: eq.head || 'head_none', back: eq.back || 'back_none', feet: eq.feet || 'feet_none' };
  if (want.head !== D.eq.head) { if (D.hat) accDetach(D.hat); D.hat = null; const it = cosItem(want.head); if (it && it.acc === 'tophat') { D.hat = accReg(accTopHat(cosMats(it))); scene.add(D.hat); } }
  if (want.back !== D.eq.back) { if (D.cape) accDetach(D.cape.grp); D.cape = null; const it = cosItem(want.back); if (it && it.acc === 'cape') { D.cape = capeMake(it, cosMats(it)); accReg(D.cape.grp); scene.add(D.cape.grp); } }
  if (want.feet !== D.eq.feet) { if (D.boots) for (const b of D.boots) accDetach(b.o); D.boots = null; const it = cosItem(want.feet); if (it && it.acc === 'boots') { D.boots = [{ s: 'L' }, { s: 'R' }]; for (const b of D.boots) { b.o = accReg(accBoot(cosMats(it))); scene.add(b.o); } } }
  D.eq = want; }
// (1004) THE HEAD FIT, measured once per hero from its skin (bind pose): the head's own vertices (the Head bone + its children), in the body's
// bind frame (up = hips -> head). r = the upper head's 60th-percentile radius from the head axis (hair spikes and ears don't win), top = the
// 85th-percentile height. The hat's crown is sized to r and its band seated at top - 0.55 r (round the forehead), stored in the Head bone's frame
// so it rides every clip. Every hero gets its own numbers (the NEW-HERO rule); a hero without skin data falls back to the socket.
function accHeadFit(src) { if (src._hatFit !== undefined) return src._hatFit; src._hatFit = null; let sk = null;
  src.scene.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.some(b => /Hips$/.test(b.name))) sk = o.skeleton; }); if (!sk) return null;
  const bi = re => sk.bones.findIndex(b => re.test(b.name)), hi = bi(/Head$/), hip = bi(/Hips$/); if (hi < 0 || hip < 0) return null;
  const bindPos = i => new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()), hp = bindPos(hi), UP = hp.clone().sub(bindPos(hip)).normalize();
  const set = new Set(), walk = b => { set.add(sk.bones.indexOf(b)); for (const c of b.children) if (c.isBone) walk(c); }; walk(sk.bones[hi]);
  const V = [], v = new THREE.Vector3(), d = new THREE.Vector3();
  src.scene.traverse(o => { if (!o.isSkinnedMesh || o.skeleton !== sk) return; const P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; if (!SI) return;
    for (let i = 0; i < P.count; i += 3) { let bw = 0, bj = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > bw) { bw = w; bj = SI.getComponent(i, j); } } if (!set.has(bj)) continue;
      v.fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix); d.copy(v).sub(hp); const h = d.dot(UP); V.push([h, d.addScaledVector(UP, -h).clone()]); } });
  if (V.length < 30) return null; const H = V.map(e => e[0]).sort((a, b) => a - b), top = H[Math.floor(H.length * .93)]; if (!(top > 0)) return null;
  /* (1004 pass 2) the hat sits on her HAIR, not her skull: the crown's centre and width come from the upper head shell (hair included) */
  const up = V.filter(e => e[0] > top * .35 && e[0] < top * .9); if (up.length < 10) return null; const c = new THREE.Vector3(); /* centred on the head bone: side gear (headphones, antennae) dragged a measured centre sideways */
  const Rr = up.map(e => e[1].distanceTo(c)).sort((a, b) => a - b), r = Rr[Math.floor(Rr.length * .5)]; if (!(r > 0)) return null;
  const seatBind = hp.clone().add(c).addScaledVector(UP, top - .35 * r);
  return src._hatFit = { seat: seatBind.applyMatrix4(sk.boneInverses[hi]), r: r * new THREE.Vector3().setFromMatrixScale(sk.boneInverses[hi]).x }; }
// (1004) ONE INSTANCE, ALWAYS: every accessory piece ever made is registered; any piece not worn by a current body (her, a puppet) is
// detached from whichever scene holds it, every frame. A preview can never leave a second hat behind on the title stage or in the game.
ACCS.live = new Set();
function accReg(o) { if (o) { ACCS.live.add(o); accStencil(o); } return o; }
// (1004) her pieces count as HER for the x-ray (07 xrayChar): they write stencil 1 like her body and her guns, so a hat in front of her head no
// longer shows her see-through silhouette over it (the cyan 'ghost' cap on every hero)
function accStencil(root) { root.traverse(o => { if (!o.isMesh && !o.isLine && !o.isPoints) return; for (const m of [].concat(o.material)) { if (!m || m.userData.accStw) continue; m.userData.accStw = 1;
  m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; } }); }
function accSweep() { const keep = new Set(accObjs(ACCS.me || {})); if (typeof NET !== 'undefined' && NET.peers) for (const id in NET.peers) { const P = NET.peers[id]; if (P.acc) for (const o of accObjs(P.acc)) keep.add(o); }
  for (const o of ACCS.live) if (!keep.has(o)) { accDetach(o); ACCS.live.delete(o); } }
function accDetach(o) { if (o && o.parent) o.parent.remove(o); } /* (1003) from whichever scene it's in (the title stage or the game) */
function accHide(D) { if (D.hat) D.hat.visible = false; if (D.cape) { D.cape.grp.visible = false; D.cape.ok = false; } if (D.boots) for (const b of D.boots) b.o.visible = false; }
function accDrop(D) { if (!D) return; if (D.hat) accDetach(D.hat); if (D.cape) accDetach(D.cape.grp); if (D.boots) for (const b of D.boots) accDetach(b.o); D.hat = D.cape = D.boots = null; D.eq = {}; }
const _acT = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, _acT2 = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
function accPlace(D, src, bone, root, dt) { root.updateMatrixWorld(true);
  if (D.hat) { const S = accSock(D, src, bone, 'headTop', _acT), hb = accBone(src, bone, /Head$/), F = accHeadFit(src); D.hat.visible = !!(S && hb);
    if (S && hb) { /* (1004) sized + seated from the head's MEASURED skull (accHeadFit), not the top vertex: hair spikes made it huge + perched */
      hb.updateWorldMatrix(true, false); const sc = _acS.setFromMatrixScale(hb.matrixWorld).x;
      if (F) { D.hat.position.copy(F.seat).applyMatrix4(hb.matrixWorld); D.hat.scale.setScalar(clamp(F.r * sc * 1.25 / .102, .5, 2) * ACCS.tune.hat); }
      else { D.hat.position.copy(S.p); D.hat.scale.setScalar(ACCS.tune.hat); }
      D.hat.quaternion.copy(S.q); } }
  if (D.boots) for (const b of D.boots) { const S = accSock(D, src, bone, 'sole' + b.s, _acT), fb = accBone(src, bone, b.s === 'L' ? /LeftFoot$/ : /RightFoot$/); b.o.visible = !!(S && fb); if (!b.o.visible) continue;
    const toe = fb.children.find(c => c.isBone); fb.getWorldPosition(_acA); _acY.set(0, -1, 0).applyQuaternion(S.q).normalize(); /* up = against the sole's down */
    if (toe) toe.getWorldPosition(_acB); else _acB.copy(_acA).addScaledVector(_acZ.set(0, 0, 1).applyQuaternion(root.quaternion), .12);
    _acZ.copy(_acB).sub(_acA); const fl = Math.max(.08, _acZ.length()); _acZ.addScaledVector(_acY, -_acZ.dot(_acY)).normalize(); _acX.crossVectors(_acY, _acZ);
    const ank = Math.max(.06, _acC.copy(_acA).sub(S.p).dot(_acY)), sz = ACCS.tune.boot; _acM.makeBasis(_acX, _acY, _acZ); b.o.quaternion.setFromRotationMatrix(_acM);
    b.o.position.copy(S.p).addScaledVector(_acZ, fl * .15); b.o.scale.set(fl * .78 * sz, (ank + .06) * sz, fl * 1.95 * sz); }
  if (D.cape) { const S = accSock(D, src, bone, 'back', _acT); D.cape.grp.visible = !!S; if (!S) return;
    const L = accSock(D, src, bone, 'shoulderL', _acT2), lp = L ? L.p.clone() : null, R = accSock(D, src, bone, 'shoulderR', _acT2); D.body.shW = lp && R ? clamp(lp.distanceTo(R.p) * .95, .24, .6) : .36;
    const sp = D.body.sph; sp.length = 0; const ball = (re, r, to) => { const b = accBone(src, bone, re); if (!b) return; const p = b.getWorldPosition(new THREE.Vector3()); if (to) { const c = accBone(src, bone, to); if (c) p.lerp(c.getWorldPosition(_acC), .5); } sp.push({ p, r }); };
    ball(/Hips$/, .17); ball(/LeftUpLeg$/, .12, /LeftLeg$/); ball(/RightUpLeg$/, .12, /RightLeg$/); ball(/LeftLeg$/, .1); ball(/RightLeg$/, .1);
    capeTick(D.cape, S, D.body, dt); } }
// ---- every frame (10, after the pose is final): HER
function accTick(dt) { const rec = RECS[charId]; if (!ACCS.me) ACCS.me = accBody(); const D = ACCS.me;
  weaponSkinTick(dt); /* (964) the melee weapon skin */ accMatTick(); cosFxTick(); /* (1003) animated finishes / modifiers */ accEquipOn(D, COS.eq); accSweep(); /* (1004) single instance */ for (const o of accObjs(D)) accStageIn(o); /* (965) on the title they ride the STAGE scene */
  if (typeof lockerTick === 'function') lockerTick(dt); /* (965) the locker's FX demo (08b) */
  if (!rec || !model || !model.visible || accForming()) { accHide(D); return; } accPlace(D, rec, b => b, model, dt); }
// (1004) on the title she forms out of the swarm / the scan: her pieces wait until she is solid (they floated in mid-air before)
function accForming() { if (!selecting) return false; try { const m = TSW.mode; return !!(TW.hidden || (m === 'fin' ? TSW.t < TSW.F.s1 - .06 : m && m !== 'off') || (TW.rv && TW.rv.t >= 0)); } catch (e) { return false; } } /* the FIELD form: they appear on its chime (she is solid) */
// (965) the title draws its own STAGE scene (07 stage): her pieces move there while she is on it, and back to the game scene for play
function accStageIn(o) { if (!o) return; const want = selecting && typeof stage !== 'undefined' ? stage : scene; if (o.parent !== want) want.add(o); }
function accObjs(D) { const L = []; if (D.hat) L.push(D.hat); if (D.cape) L.push(D.cape.grp); if (D.boots) for (const b of D.boots) L.push(b.o); return L; }
// ---- online: a puppet (11 netDraw, after its bones are set). P.cs = their loadout string from the stream
function accPuppet(P, M, dt) { const src = RECS[P.c]; if (!src) return; if (!P.acc) P.acc = accBody(); const D = P.acc;
  if (P.accM !== M) { P.accM = M; const by = {}; M.traverse(o => { if (o.isBone) by[o.name] = by[o.name] || o; }); P.accMap = b => by[b.name] || null; if (D.cape) D.cape.ok = false; }
  accEquipOn(D, cosNetIn(P.cs)); if (!M.visible) { accHide(D); return; } accPlace(D, src, P.accMap, M, dt); }
// the loadout on the wire: the equipped ids, comma-joined (FX + accessories); read back slot by slot through the table
function cosNetOut() { return Object.values(COS.eq).join(','); }
function cosNetIn(s) { const eq = {}; if (s) for (const id of String(s).split(',')) { const it = cosItem(id); if (it) eq[it.slot] = id; } return eq; }
// ---- the fit tuners (perf panel > COSMETICS)
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [k, lbl, st, lo, hi] of [['hat', 'HAT SIZE', .05, .6, 1.8], ['boot', 'BOOT SIZE', .02, .8, 1.6], ['cape', 'CAPE LENGTH', .05, .5, 1.6]]) {
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = '<span style="flex:1;font-size:10px">' + lbl + '</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>';
    const val = row.querySelector('b'), draw = () => { val.textContent = ACCS.tune[k].toFixed(2); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
      ACCS.tune[k] = clamp(Math.round((ACCS.tune[k] + +b.dataset.d * st) * 100) / 100, lo, hi); try { localStorage.setItem(ACCS.key, JSON.stringify(ACCS.tune)); } catch (er) {} draw(); if (typeof sfxSet === 'function') sfxSet('ui', .4, 1.1, 1.2); });
    perfRow('COSMETICS', row); } }, 0);
setTimeout(() => { if (window.JAX) window.JAX.cosacc = { ACCS, CAPE, me: () => ACCS.me, live: () => ACCS.live.size, hatFit: () => { const r = RECS[charId]; return r ? accHeadFit(r) : null; } }; }, 0);

// ---------------------------------------------------------------- COSMETICS step 3 (build 964): MELEE WEAPON SKINS + HIT STYLES. Same power, only the look / motion.
//  * WEAPON slot: NONE (her fists / the plasma blade, as before) or the SLEDGEHAMMER. The hammer is held in her melee hand (ARMS.hand, the LEFT: the melee
//    clips are mirrored) on the standard palm frame (09 gripFrame: handle along the thumb line, the head across the knuckles), shown while a strike plays.
//    A SWORD-style strike draws the hammer INSTEAD of the blade, but the hit sweep, reach, trail and hit fx still ride the blade's own points (ARMS.pts),
//    so nothing about the hit changes; a SMASH strike keeps hitting with her limbs, the hammer only rides along in her hand.
//  * HIT STYLE slot: ARCADE (the SMASH chain as built: flying kick, jump punch, flip kick) or BRAWLER (other clips for links 1 + 2: melee_02, melee_03;
//    the finisher stays the flip). An alternate link is the STOCK link with only its clip + clip times swapped: dmg / kb / up / pose hold / rates are
//    copied from the stock link (cosSmAtk), and its length still comes out as one roll (09b smashGo scales any clip span to ROLLREF.move). Times are
//    fractions of the clip's own duration on this hero (rec.full), so they fit every rig; a hero missing the clip falls back to the stock link.
//    cosHitCheck() asserts the power matches (runs at load; JAX.cos.hitCheck()).
const HITSTY = { brawler: [{ clip: 'melee_02', f: { t0: .04, hit: .30, a0: .20, a1: .46, end: .66 } }, { clip: 'melee_03', f: { t0: .18, hit: .50, a0: .38, a1: .64, end: .82 } }, null] };
function cosSmAtk(ix, rec) { const A = SMASH.atk[ix], it = cosStyle('hitstyle'), L = it && it.smash && HITSTY[it.smash], alt = L && L[ix]; if (!alt) return A;
  const c = rec && rec.full && rec.full[alt.clip]; if (!c) return A; const d = c.duration, C = rec._cosSm || (rec._cosSm = {}), key = it.id + ix;
  if (!C[key]) C[key] = Object.assign({}, A, { clip: alt.clip, t0: alt.f.t0 * d, hit: alt.f.hit * d, a0: alt.f.a0 * d, a1: alt.f.a1 * d, end: alt.f.end * d, style: it.id });
  return C[key]; }
function cosHitCheck() { const bad = []; for (const id in HITSTY) HITSTY[id].forEach((alt, ix) => { if (!alt) return; const A = SMASH.atk[ix], fake = { full: { [alt.clip]: { duration: 2 } } }, was = COS.eq.hitstyle;
    const it = COS.items.find(i => i.slot === 'hitstyle' && i.smash === id); if (!it) return; COS.eq.hitstyle = it.id; const B = cosSmAtk(ix, fake); COS.eq.hitstyle = was;
    for (const k of ['dmg', 'kb', 'up', 'hold', 'pre', 'post']) if (A[k] !== B[k]) bad.push(id + '#' + ix + '.' + k); if (!(B.t0 < B.a0 && B.a0 < B.hit && B.hit < B.a1 && B.a1 < B.end)) bad.push(id + '#' + ix + ' times'); });
  if (bad.length) console.warn('[cos] hit style power mismatch', bad); return bad; }
setTimeout(() => { try { cosHitCheck(); if (window.JAX && window.JAX.cos) window.JAX.cos.hitCheck = cosHitCheck; } catch (e) { console.warn('[cos]', e); } }, 0);
function accSledge(M = ACCM) { const g = new THREE.Group(), add = (geo, m, y, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(.017, .02, .66, 10), M.trim, .24); /* the haft: from below the fist up the thumb line */
  add(new THREE.CylinderGeometry(.026, .026, .05, 10), M.dark, -.08); /* the pommel grip */
  add(new THREE.BoxGeometry(.24, .1, .1), M.dark, .56); /* the head: across the knuckles */
  for (const x of [-.125, .125]) { const f = add(new THREE.BoxGeometry(.012, .085, .085), M.glow, .56); f.position.x = x; } /* the glowing striking faces */
  add(new THREE.CylinderGeometry(.03, .03, .025, 10, 1, true), M.glow, .49); /* the neck ring */
  g.userData.kind = 'sledge'; g.visible = false; return g; }
const _wkX = new THREE.Vector3(), _wkY = new THREE.Vector3(), _wkZ = new THREE.Vector3(), _wkM = new THREE.Matrix4();
function weaponSkinTick(dt) { const it = cosStyle('weapon'), P = player, want = it && it.acc === 'sledge';
  if (!want) { if (ACCS.wpn) ACCS.wpn.visible = false; return; } if (ACCS.wpn && ACCS.wpnId !== it.id) { if (ACCS.wpn.parent) ACCS.wpn.parent.remove(ACCS.wpn); ACCS.wpn = null; } /* (1003) a new finish: rebuild */
  if (!ACCS.wpn) { ACCS.wpn = accSledge(cosMats(it)); ACCS.wpnId = it.id; scene.add(ACCS.wpn); }
  const W = ACCS.wpn, sword = typeof ARMS !== 'undefined' && ARMS.root && ARMS.k > .01 && ARMS.blade, smash = !!(P.mel && P.mel.sm), lk = typeof LOCK !== 'undefined' && LOCK.open && LOCK.slot === 'weapon';
  accStageIn(W); if (!model || !model.visible || (selecting && !lk) || !(sword || smash || lk)) { W.visible = false; return; } /* (965) the locker shows it in her hand */
  const F = typeof gripFrame === 'function' ? gripFrame(typeof ARMS !== 'undefined' ? ARMS.hand : 'Left') : null; if (!F) { W.visible = false; return; }
  if (sword) { ARMS.blade.visible = false; } /* the hammer is drawn instead; the sweep still reads ARMS.pts */
  _wkY.copy(F.up).normalize(); _wkX.copy(F.x).addScaledVector(_wkY, -F.x.dot(_wkY)).normalize(); _wkZ.crossVectors(_wkX, _wkY);
  _wkM.makeBasis(_wkX, _wkY, _wkZ); W.quaternion.setFromRotationMatrix(_wkM); W.position.copy(F.palm);
  const k = lk ? 1 : sword ? Math.min(1, ARMS.k * 1.3) : Math.min(1, (P.mel.t || 0) / .06 + .2); W.scale.setScalar(Math.max(.01, k)); W.visible = true; }
