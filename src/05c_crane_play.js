// ---------------------------------------------------------------- CRANE: HOW IT PLAYS (build 202, the PLAY worker)
// (his, Dec 1: "cranes moving... every most things are destructible, even moving platforms. You should be able to shoot and enough destruction and
// they fall out of the sky... things regenerate, the whole world is destructible"). The look lives in 05b_crane_look.js (craneBuild); this file
// drives its NAMED parts (mast, slew, jib, counter, cab, trolley, cable, hook) and never edits their geometry. Colliders, hit boxes and the
// riding surfaces are all MEASURED from the parts' own bounds, so the look can be swapped in under the same names.
//  * THE PROGRAM: a working cycle of legs -- slew to the pickup, trolley out, hook down to the ground, wait, hoist, slew to the drop-off
//    (the tower stub's roof), lower the load onto it, wait, hoist, back. Every leg eases (smoothstep); the hook is a damped pendulum
//    (position-based: gravity + a length constraint, velocity damped with exp(-k dt)) that swings when the trolley / slew start and stop.
//  * RIDING: the jib + counter-jib walkway, the cab roof and the CONTAINER on the hook are chains of small live STATIC boxes that follow the
//    parts; standing on one she is carried in that part's own frame (slew rotation + the load's swing). A box that moves into her lifts her
//    onto it (from below) or pushes her out sideways.
//  * THE PATH UP: ledges spiral up the mast (each one a double jump, ~3 m), the last one under the cab: hop the cab roof when it swings round,
//    then onto the walkway, walk out to the tip: the POWER CACHE (a burst of power + bomb charges). Or ride the container up from the ground
//    pickup to the tower stub's roof and its sky bridge -- the crane's purpose: a moving route to high places.
//  * DESTRUCTION: every chunk has HP (CR.hp); bullets chip it (sparks, the metal impact), blasts take CR.blast, melee 2. A chunk at 0 breaks
//    off as debris. The MAST at 0 = the whole crane topples from its foot; the JIB or the COUNTER at 0, or any two slew parts, = the slew
//    tears off the mast top and falls; the TROLLEY or the HOOK at 0 = the container drops. A crash = debris along every part, blasts down
//    the wreck (they carve the blocks they land on), a big shake.
//  * REGENERATION: CR.back s after a crash (CR.chunkBack for a single chunk) the parts RAIN back like the world's blocks (REB): each one falls
//    from CR.rain.h above its home in turn, lowest first, lands with a clank + dust, then the crane resumes its cycle.
//  * THE SANDBOX: ?sb=crane builds one beside her start (base CR.sb), a tower stub + sky bridge to show where it plugs into the city.
// Debug: JAX.crane = { C, info(), hurt(name, dmg), boom(name), tp(where) }.
/* (Dec 9, his: "rethink how it breaks ... he doesn't want the whole crane toppling") THE CRANE STAYS STANDING (CR.solid): the mast, slew, jib, cab,
   trolley + hook spark and clang under fire but never break, never fall, never rain back. THE ROPE is the target: the slings (hook -> container) +
   the cable over them take CR.rope hits (a rocket's blast next to it cuts it at once); cut, the CONTAINER falls (its real tumble, its riding tiles
   with it the whole way down), smashes on impact (block debris, a slam), and is gone. THE RESPAWN IS MECHANICAL: CR.sup.wait s later a fresh crate
   rises out of the LIFT PAD under the pickup (CR.sup.rise s, eased, a clank), and the crane, still running its cycle with the empty hook, lowers
   onto it at the pickup, the slings clip on, and it lifts it away. Colliders = what is drawn: the crate's tiles follow it hanging, falling, rising.
   (The collapse / rain-back code below is kept but only runs with CR.solid off.) */
const CR = { solid: true, rope: 3, sup: { wait: 4, rise: 2.6 }, h: 26, jib: 26, hp: { load: 8 }, blast: 6, melee: 2,
  back: 12, chunkBack: 22, rain: { h: 16, fall: .7, gap: .35 }, sleep: 160, swingK: .35, restK: 6, lenMin: 2.2, wait: 3.5,
  slewV: .3, trolV: 2.2, hoistV: 2.6, tile: 1.2, ledge: { w: 1.8, d: 1.3, th: .35, first: 2.2, step: 3.3 }, gemBack: 45,
  sb: { base: [-20, -40], pick: [-12, -36], tower: [-36, -30, 6, 14], far: [-36, -9, 5] } };
const cranes = [];
const _cv = new THREE.Vector3(), _cw = new THREE.Vector3(), _cu = new THREE.Vector3(), _cq = new THREE.Quaternion(), _cm = new THREE.Matrix4(), _cb = new THREE.Box3(), _cB = new THREE.Box3();
const CUP = new THREE.Vector3(0, 1, 0);
const craneLoadGeo = { box: bevTag(new THREE.BoxGeometry(1.3, 1.25, 2.4)), band: new THREE.BoxGeometry(1.36, .14, .14) };
const craneLedgeGeo = new THREE.BoxGeometry(1, 1, 1);
// a chunk's own bounds in its local frame (its meshes, never a child that is another chunk / the cable / our own add-ons)
function craneLocalBox(m, skip, out) { m.updateWorldMatrix(true, true); const inv = _cm.copy(m.matrixWorld).invert(); out.makeEmpty();
  const walk = o => { if (o !== m && skip.has(o)) return; if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      _cb.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); out.union(_cb); } for (const c of o.children) walk(c); };
  walk(m); if (out.isEmpty()) out.set(_cv.set(-.4, -.4, -.4), _cw.set(.4, .4, .4)); return out; }
function craneTileOn(T, on) { if (T.on === on) return; T.on = on; const i = STATIC.indexOf(T.st); if (on && i < 0) STATIC.push(T.st); else if (!on && i >= 0) STATIC.splice(i, 1); }
// the top surface of a part under a point of the slew's frame (a raycast down its own triangles; build time only)
const _cray = new THREE.Raycaster();
function craneTopAt(frame, m, x, z, y0) { frame.localToWorld(_cray.ray.origin.set(x, y0, z)); frame.localToWorld(_cu.set(x, y0 - 1, z)); _cray.ray.direction.copy(_cu).sub(_cray.ray.origin).normalize();
  const h = _cray.intersectObject(m, false)[0]; return h ? frame.worldToLocal(_cu.copy(h.point)).y : null; }
const craneSlewSide = n => /^(head|jib_|cjib|counter|cab|trolley|hook|load)/.test(n);
function craneMake(x, z, o = {}) {
  const g = craneBuild({ h: o.h ?? CR.h, jib: o.jib ?? CR.jib, style: o.style, lod: 0 }); g.position.set(x, groundUnder(x, z, 1), z); scene.add(g); g.updateMatrixWorld(true);
  const part = n => g.getObjectByName(n), C = { g, base: g.position.clone(), slew: part('slew'), mast: part('mast'), jib: part('jib'), trolley: part('trolley'), cable: part('cable'), hook: part('hook'),
    chunks: [], tiles: [], fall: [], state: 'run', t: 0, leg: 0, legT: 0, ang: 0, r: 0, len: CR.lenMin, broke: 0, rideT: null, rideL: new THREE.Vector3(),
    H: new THREE.Vector3(), Hv: new THREE.Vector3(), gemT: 0, awake: true };
  C.r = C.trolley.position.z; C.cable0 = C.cable.position.y + .5 * C.cable.scale.y * (C.cable.userData.unit || 1); // the cable's top (CRANE.cableTop)
  // the CONTAINER on the hook (ours: the load is play; the look worker owns the crane itself)
  const load = new THREE.Group(); load.name = 'load'; const lb = new THREE.Mesh(craneLoadGeo.box, SKYM.deck); lb.castShadow = lb.receiveShadow = true; load.add(lb);
  for (const zz of [-1.05, 1.05]) for (const yy of [-.55, .55]) { const b = new THREE.Mesh(craneLoadGeo.band, SKYM.rim); b.position.set(0, yy, zz); load.add(b); }
  const hb = craneLocalBox(C.hook, new Set(), new THREE.Box3()); C.hookHalf = -hb.min.y; load.position.y = hb.min.y - .7; C.hook.add(load); C.load = load; C.loadH = 1.25;
  { const sg = new THREE.Group(); sg.name = 'sling'; const hy = hb.min.y + .03, ty = load.position.y + .62, rm = C.cable.material || SKYM.rim;
    for (const [sx, sz] of [[-.5, -1.02], [.5, -1.02], [-.5, 1.02], [.5, 1.02]]) { const a = new THREE.Vector3(0, hy, 0), b = new THREE.Vector3(sx, ty, sz), d = b.clone().sub(a), m = new THREE.Mesh(craneLedgeGeo, rm);
      m.scale.set(.035, d.length(), .035); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(CUP, d.normalize()); m.castShadow = true; sg.add(m); }
    C.hook.add(sg); C.sling = sg; C.slingTop = ty; C.ropeHp = CR.rope; }
  // chunks: the look's list (its HP) + our container
  const list = [...(g.userData.chunks || []), { m: load, hp: CR.hp.load }], skip = new Set([...list.map(c => c.m), C.cable]);
  for (const { m, hp } of list) { const ch = { m, name: m.name, hp0: CR.hp[m.name] ?? hp ?? 8, hp: 0, dead: false, box: craneLocalBox(m, skip, new THREE.Box3()), inv: new THREE.Matrix4(), jolt: 0,
      parent: m.parent, pos: m.position.clone(), quat: m.quaternion.clone(), slewSide: craneSlewSide(m.name), crane: C, back: -1, drop: -1, col: /^(counter|mast_base)/.test(m.name) ? 0x6a6660 : 0xd9a01e };
    ch.hp = ch.hp0; for (const k of ['x', 'y', 'z']) if (ch.box.max[k] - ch.box.min[k] < .7) { const c = (ch.box.max[k] + ch.box.min[k]) / 2; ch.box.min[k] = c - .35; ch.box.max[k] = c + .35; }
    C.chunks.push(ch); }
  C.by = n => C.chunks.find(c => c.name === n);
  C.home = { slew: { p: C.slew.position.clone(), q: C.slew.quaternion.clone(), par: C.slew.parent }, mast: { p: C.mast.position.clone(), q: C.mast.quaternion.clone(), par: C.mast.parent } };
  const tile = (obj, cx, cy, cz, hx, hy, ch, moving = true) => { const T = { obj, c: new THREE.Vector3(cx, cy, cz), hx, hy, ch, moving, on: false, st: { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null, crane: 1 } }; C.tiles.push(T); craneTileOn(T, true); return T; };
  C.slew.updateWorldMatrix(true, true); const sInv = new THREE.Matrix4().copy(C.slew.matrixWorld).invert();
  const inSlew = ch => ch.box.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(sInv, ch.m.matrixWorld));
  // RIDING TILES: thin square slabs laid on the parts' real top surfaces (raycast), a grid in the slew's frame -- a chain of squares covers the
  // beam at any slew angle. The jib's top chord, the counter-jib deck / winch house, the weights, the cab roof, the turntable deck.
  const slabs = (m, ch) => { const b = new THREE.Box3().setFromObject(m).applyMatrix4(sInv), w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    const nx = Math.max(1, Math.round(w / 1.3)), nz = Math.max(1, Math.round(d / CR.tile)), sx = w / nx, sz = d / nz, hx = Math.max(.6, sx / 2, sz / 2);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const cx = b.min.x + sx * (i + .5), cz = b.min.z + sz * (k + .5); let top = null;
      for (const [u, v] of [[0, 0], [-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) { const t = craneTopAt(C.slew, m, cx + u * sx, cz + v * sz, b.max.y + 2); if (t !== null && (top === null || t > top)) top = t; }
      if (top !== null) tile(C.slew, cx, top - .2, cz, hx, .2, ch); } };
  for (const n of ['jib_0', 'jib_1', 'cjib', 'counter', 'cab']) { const ch = C.by(n); if (ch) slabs(ch.m, ch); }
  { const sb = part('slew_body'); if (sb) slabs(sb, null); }
  { const j1 = C.by('jib_1'), j0 = C.by('jib_0'); const b1 = j1 ? inSlew(j1) : new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, CR.jib)); C.jibZ = [j0 ? inSlew(j0).min.z : 0, b1.max.z]; C.jibTop = b1.max.y; }
  { const ch = C.by('load'); for (const zz of [-.6, .6]) tile(load, 0, 0, zz, .62, .62, ch); }
  // THE MAST is solid: each section its own box (they never move until the crane falls)
  for (const ch of C.chunks) if (/^mast_/.test(ch.name)) { const b = ch.box, c = b.getCenter(new THREE.Vector3()); tile(ch.m, c.x, c.y, c.z, 0, 0, ch, false).box = [(b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2, (b.max.z - b.min.z) / 2]; }
  // THE PATH UP: ledges spiral up the mast (a double jump each), the last one just under anything that sweeps near the mast (the cab); each ledge
  // is bolted to the section it sits on, so it breaks, falls and rains back with it
  { const mb = new THREE.Box3(), sb = new THREE.Box3(), secs = C.chunks.filter(c => /^mast_\d/.test(c.name));
    for (const ch of secs) { _cB.copy(ch.box).applyMatrix4(ch.m.matrixWorld); mb.union(_cB); }
    for (const ch of C.chunks) if (ch.slewSide && !/^(load|hook|trolley)/.test(ch.name)) { const b = inSlew(ch); if (Math.min(Math.abs(b.min.z), Math.abs(b.max.z), b.min.z < 0 && b.max.z > 0 ? 0 : 9) < 3.5) { _cB.copy(ch.box).applyMatrix4(ch.m.matrixWorld); sb.union(_cB); } }
    const L = CR.ledge, last = (sb.isEmpty() ? C.base.y + CR.h : sb.min.y) - C.base.y - 1.95, n = Math.max(2, Math.ceil((last - L.first) / L.step) + 1), step = (last - L.first) / (n - 1);
    const cx = (mb.min.x + mb.max.x) / 2, cz = (mb.min.z + mb.max.z) / 2, rx = (mb.max.x - mb.min.x) / 2, rz = (mb.max.z - mb.min.z) / 2; C.ledges = [];
    for (let i = 0; i < n; i++) { const f = i % 4, top = C.base.y + L.first + step * i, dx = f === 0 ? 1 : f === 2 ? -1 : 0, dz = f === 1 ? 1 : f === 3 ? -1 : 0;
      const sx = dx ? L.d : L.w, sz = dz ? L.d : L.w, px = cx + dx * (rx + L.d / 2), pz = cz + dz * (rz + L.d / 2);
      const m = new THREE.Mesh(craneLedgeGeo, i === n - 1 ? SKYM.rim : SKYM.deck); m.scale.set(sx, L.th, sz); m.position.set(px, top - L.th / 2, pz); m.castShadow = m.receiveShadow = true;
      const sec = secs.find(c => { _cB.copy(c.box).applyMatrix4(c.m.matrixWorld); return top >= _cB.min.y && top <= _cB.max.y; }) || secs[secs.length - 1]; scene.add(m); (sec ? sec.m : C.mast).attach(m); C.ledges.push(m);
      tile(m, 0, 0, 0, 0, 0, sec, false).box = [sx / 2, L.th / 2, sz / 2]; } }
  // THE REWARD: a power cache at the jib tip
  { const gem = new THREE.Mesh(coreGemGeo(), new THREE.ShaderMaterial({ uniforms: { uT: GLOWU.uGT, uGlow: { value: .7 } }, vertexShader: CRYSTAL_VS, fragmentShader: CRYSTAL_FS, toneMapped: false }));
    const gz = C.jibZ[1] - 2.2, j1 = C.by('jib_1'), gt = j1 ? craneTopAt(C.slew, j1.m, 0, gz, C.jibTop + 2) : null;
    gem.scale.setScalar(1.3); gem.position.set(0, (gt ?? C.jibTop) + 1.1, gz); C.slew.add(gem); C.gem = gem; }
  C.ang = C.slew.rotation.y; C.hook.getWorldPosition(C.H); C.len = Math.max(CR.lenMin, C.trolley.localToWorld(_cv.set(0, C.cable0, 0)).y - C.H.y);
  cranes.push(C); return C; }
// the working cycle: pickup (ground) <-> drop-off (a roof), both as world points
function craneProgram(C, A, B) { const pol = p => { const dx = p[0] - C.base.x, dz = p[1] - C.base.z; return [Math.atan2(dx, dz), Math.max(4, Math.min((C.jibZ ? C.jibZ[1] : CR.jib) - 2.5, Math.hypot(dx, dz)))]; };
  const [aA, rA] = pol(A), [aB, rB] = pol(B), mid = (rA + rB) / 2;
  C.legs = [{ k: 'slew', to: aA }, { k: 'trol', to: rA }, { k: 'drop', at: 'A' }, { k: 'wait', dur: CR.wait, at: 'A' }, { k: 'lift' }, { k: 'trol', to: mid }, { k: 'wait', dur: 1 },
    { k: 'slew', to: aB }, { k: 'trol', to: rB }, { k: 'drop' }, { k: 'wait', dur: CR.wait }, { k: 'lift' }, { k: 'trol', to: mid }, { k: 'wait', dur: 1.5 }]; cranePad(C, aA, rA); C.leg = -1; craneNextLeg(C); }
/* THE LIFT PAD under the pickup: a hazard-striped slab with a dark shaft hatch; the fresh crate rises out of it (CR.sup) */
let _crPadMat = null;
function cranePad(C, a, r) { const x = C.base.x + Math.sin(a) * r, z = C.base.z + Math.cos(a) * r, y = groundUnder(x, z, C.base.y + 4); C.pad = new THREE.Vector3(x, y, z); C.padYaw = a;
  if (!_crPadMat) { const c = document.createElement('canvas'); c.width = 128; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#e0a21e'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#1b1a20';
      for (let k = -192; k < 192; k += 28) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 14, 0); g.lineTo(k + 14 + 192, 192); g.lineTo(k + 192, 192); g.fill(); }
      g.fillStyle = '#121117'; g.fillRect(16, 16, 96, 160); g.strokeStyle = '#3a3846'; g.lineWidth = 3; g.strokeRect(22, 22, 84, 148); g.beginPath(); g.moveTo(64, 22); g.lineTo(64, 170); g.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; _crPadMat = new THREE.MeshStandardMaterial({ map: t, roughness: .8, metalness: .3 }); }
  const m = new THREE.Mesh(craneLedgeGeo, _crPadMat); m.scale.set(1.9, .05, 3.0); m.position.set(x, y + .025, z); m.rotation.y = a; m.receiveShadow = true; scene.add(m); C.padM = m; }
function craneNextLeg(C) { C.leg = (C.leg + 1) % C.legs.length; const L = C.legs[C.leg]; C.legT = 0; L.from = L.k === 'slew' ? C.ang : L.k === 'trol' ? C.r : C.len;
  if (L.k === 'slew') { let d = L.to - C.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); L.tgt = C.ang + d; L.dur = Math.max(2.5, Math.abs(d) / CR.slewV); }
  else if (L.k === 'trol') { L.tgt = L.to; L.dur = Math.max(2, Math.abs(L.to - C.r) / CR.trolV); }
  else if (L.k === 'drop' || L.k === 'lift') { let tgt = CR.lenMin;
    if (L.k === 'drop') { const T = C.trolley.getWorldPosition(_cv), live = C.load.visible && C.load.parent === C.hook, low = T.y - C.len - C.hookHalf - (live ? C.loadH + .1 : 0);
      tgt = T.y - groundUnder(T.x, T.z, low - .05) - C.hookHalf - (live ? C.loadH + .1 : 0) - .02;
      if (!live && L.at === 'A' && C.sup && C.pad) { const Tc = C.trolley.localToWorld(_cw.set(0, C.cable0, 0)), off = -C.by('load').pos.y;   /* (the cable length runs from the CABLE TOP, not the trolley origin: */
        tgt = Tc.y - (C.sup.st === 'ready' ? C.load.position.y + off : C.pad.y + C.loadH / 2 + .05 + off + 1.6); } }   /* the empty hook stops exactly at the crate's hanging height -- or waits 1.6 m over a crate still coming up) */
    L.tgt = Math.max(CR.lenMin, tgt); L.dur = Math.max(1.5, Math.abs(L.tgt - C.len) / CR.hoistV); }
  else L.tgt = L.from; }
function craneSandbox() { if (CR.sbDone) return; CR.sbDone = true; if (!/[?&]sb=crane\b/.test(location.search)) return; const S = CR.sb, cur = CUR; CUR = null;
  const [tx, tz, tw, th] = S.tower, [fx, fz, fw] = S.far; addStatic(tx, th / 2, tz, tw, th, tw, 0x8f8a80); addStatic(fx, th / 2, fz, fw, th, fw, 0x8f8a80); // the tower stub + its partner
  const z0 = tz + tw / 2, z1 = fz - fw / 2; addStatic(tx, th - .3, (z0 + z1) / 2, 3, .6, z1 - z0, 0x9a9488); // the sky bridge between them
  CUR = cur; const C = craneMake(S.base[0], S.base[1]); craneProgram(C, S.pick, [tx, tz]); }
// ---- the frame
function craneTick(dt) { if (selecting) return; craneSandbox(); const P = player;
  if (window.JAX && !window.JAX.crane) window.JAX.crane = { C: cranes, CR, info: () => cranes.map(C => ({ state: C.state, ang: +C.ang.toFixed(2), r: +C.r.toFixed(2), len: +C.len.toFixed(2), leg: C.legs?.[C.leg]?.k, hook: C.H.toArray().map(v => +v.toFixed(2)), ride: !!C.rideT, chunks: C.chunks.map(c => c.name + ':' + (c.dead ? 'x' : c.hp)).join(' ') })),
    hurt: (n, d = 99) => { const ch = cranes[0]?.by(n); if (ch) craneHurt(ch, d, ch.m.getWorldPosition(new THREE.Vector3())); }, boom: n => { const ch = cranes[0]?.by(n); if (ch) explode(ch.m.getWorldPosition(new THREE.Vector3()), 2.4, 1, 1); },
    tp: w => { const C = cranes[0]; if (!C) return; const jt = C.tiles.find(T => T.on && T.ch && T.ch.name === 'jib_0' && T.c.z > 6), p = w === 'jib' && jt ? new THREE.Vector3((jt.st.min.x + jt.st.max.x) / 2, jt.st.max.y + .02, (jt.st.min.z + jt.st.max.z) / 2) : w === 'load' ? C.load.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .65, 0)) : C.ledges[0].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .2, 0)); P.pos.copy(p); P.vel.set(0, 0, 0); } };
  for (const C of cranes) {
    const far = Math.hypot(P.pos.x - C.base.x, P.pos.z - C.base.z) > CR.sleep; if (far && C.state === 'run') { C.awake = false; continue; } C.awake = true;
    // she rides: on top of one of our tiles = keep her position in that part's frame
    C.rideT = null; if (P.grounded && C.state === 'run') for (const T of C.tiles) { if (!T.on || !T.moving) continue; const s = T.st;
      if (Math.abs(P.pos.y - s.max.y) < .15 && P.pos.x > s.min.x - .1 && P.pos.x < s.max.x + .1 && P.pos.z > s.min.z - .1 && P.pos.z < s.max.z + .1) { C.rideT = T; T.obj.worldToLocal(C.rideL.copy(P.pos)); break; } }
    if (C.state === 'run') { craneRun(C, dt); craneSupply(C, dt); } else if (C.state === 'down') { C.t -= dt; if (C.t <= 0) craneRebuild(C); } else if (C.state === 'rebuild') craneRain(C, dt);
    if (C.fall.length || C.state === 'fall') craneFall(C, dt);
    // single chunks coming back on their own
    if (C.state === 'run') for (const ch of C.chunks) if (ch.dead && ch.back > 0 && (ch.back -= dt) <= 0) { if (ch.name === 'load' && (C.by('hook')?.dead || C.by('trolley_body')?.dead)) { ch.back = .5; continue; } ch.back = -1; craneChunkRain(ch); }
    if (C.state === 'run') for (const ch of C.chunks) if (ch.drop >= 0) craneDropStep(ch, dt);
    // the jolt of a hit: the part kicks and settles
    for (const ch of C.chunks) if (ch.jolt > 0) { ch.jolt = Math.max(0, ch.jolt - dt); ch.m.position.y = ch.pos.y + Math.sin(ch.jolt * 90) * ch.jolt * .5; }
    C.g.updateMatrixWorld(true); for (const F of C.fall) F.o.updateMatrixWorld(true);
    for (const ch of C.chunks) ch.inv.copy(ch.m.matrixWorld).invert();
    // the tiles follow their parts
    for (const T of C.tiles) { if (!T.on) continue; T.obj.localToWorld(_cv.copy(T.c)); const s = T.st;
      if (T.box) { const [a, b, c] = T.box; s.min.set(_cv.x - a, _cv.y - b, _cv.z - c); s.max.set(_cv.x + a, _cv.y + b, _cv.z + c); }
      else { s.min.set(_cv.x - T.hx, _cv.y - T.hy, _cv.z - T.hx); s.max.set(_cv.x + T.hx, _cv.y + T.hy, _cv.z + T.hx); } }
    if (C.rideT && C.rideT.on) { const T = C.rideT; T.obj.localToWorld(_cv.copy(C.rideL)); P.pos.x = _cv.x; P.pos.z = _cv.z; P.pos.y = T.st.max.y; }
    // a moving box that comes into her: from below it scoops her up, otherwise it shoves her out sideways
    for (const T of C.tiles) { if (!T.on || !T.moving || T === C.rideT) continue; const s = T.st;
      if (P.pos.x + HALF <= s.min.x || P.pos.x - HALF >= s.max.x || P.pos.z + HALF <= s.min.z || P.pos.z - HALF >= s.max.z || P.pos.y >= s.max.y || P.pos.y + HEIGHT <= s.min.y) continue;
      if (s.max.y - P.pos.y < .6) { P.pos.y = s.max.y; if (P.vel.y < 0) P.vel.y = 0; continue; }
      const px = Math.min(P.pos.x + HALF - s.min.x, s.max.x - (P.pos.x - HALF)), pz = Math.min(P.pos.z + HALF - s.min.z, s.max.z - (P.pos.z - HALF));
      if (px < pz) P.pos.x += (P.pos.x < (s.min.x + s.max.x) / 2 ? -px : px); else P.pos.z += (P.pos.z < (s.min.z + s.max.z) / 2 ? -pz : pz); }
    // the reward at the jib tip
    if (C.gem) { if (C.gemT > 0) { C.gemT -= dt; if (C.gemT <= 0 && C.state === 'run') C.gem.visible = true; }
      if (C.gem.visible) { C.gem.rotation.y += dt * 1.3; C.gem.getWorldPosition(_cv); if (_cv.distanceTo(_cw.set(P.pos.x, P.pos.y + .9, P.pos.z)) < 1.5) {
        C.gem.visible = false; C.gemT = CR.gemBack; powerBurst(_cv.clone(), 30); setCharges(pickOf(Math.random, ['plasma', 'cluster', 'vortex'])); if (!sfxSet('powerup', .8, 1, 1.1)) sfxPickup(); } } }
  } }
function craneRun(C, dt) {
  const L = C.legs[C.leg]; C.legT += dt; const u = Math.min(1, C.legT / (L.dur || 1)), e = u * u * (3 - 2 * u);
  if (L.k === 'slew') C.ang = L.from + (L.tgt - L.from) * e; else if (L.k === 'trol') C.r = L.from + (L.tgt - L.from) * e; else if (L.k === 'drop' || L.k === 'lift') C.len = L.from + (L.tgt - L.from) * e;
  if (L.k === 'wait' && L.at === 'A' && C.sup && C.sup.st === 'ready' && C.load.parent !== C.hook && u > .3) craneHookOn(C);
  if (u >= 1) craneNextLeg(C);
  C.slew.rotation.y = C.ang; C.trolley.position.z = C.r;
  // the hook: a damped pendulum under the trolley (position-based: gravity, then the cable length as a constraint)
  const hk = C.by('hook'), tr = C.by('trolley_body'); if (!hk || hk.dead || !tr || tr.dead) return;
  C.slew.updateMatrixWorld(true); const T = C.trolley.localToWorld(_cu.set(0, C.cable0, 0));
  _cw.copy(C.H); C.Hv.y -= 9.8 * dt; C.H.addScaledVector(C.Hv, dt);
  _cv.copy(C.H).sub(T); if (_cv.lengthSq() < 1e-6) _cv.set(0, -1, 0); _cv.setLength(C.len); C.H.copy(T).add(_cv);
  const resting = (L.k === 'drop' && u > .97) || (L.k === 'wait' && C.legs[(C.leg + C.legs.length - 1) % C.legs.length].k === 'drop');
  C.Hv.copy(C.H).sub(_cw).multiplyScalar(1 / Math.max(dt, 1e-4)).multiplyScalar(Math.exp(-(resting ? CR.restK : CR.swingK) * dt));
  C.trolley.worldToLocal(_cw.copy(C.H)); C.hook.position.copy(_cw); hk.pos.copy(_cw);
  // the cable from the trolley to the hook
  _cu.set(0, C.cable0, 0); _cv.copy(_cu).sub(_cw); const len = _cv.length(); C.cable.position.copy(_cw).add(_cu).multiplyScalar(.5);
  C.cable.quaternion.setFromUnitVectors(CUP, _cv.multiplyScalar(1 / Math.max(len, 1e-3))); C.cable.scale.set(1, len / (C.cable.userData.unit || 1), 1); }
// ---- hits: a world point inside a live chunk (its own box, in its own frame)
function craneAt(p, pad = 0) { for (const C of cranes) { if (!C.awake || C.state !== 'run' || Math.abs(p.x - C.base.x) > 60 || Math.abs(p.z - C.base.z) > 60) continue;
    for (const ch of C.chunks) { if (ch.dead || ch.drop >= 0 || !ch.m.visible) continue; _cu.copy(p).applyMatrix4(ch.inv); const b = ch.box;
      if (_cu.x > b.min.x - pad && _cu.x < b.max.x + pad && _cu.y > b.min.y - pad && _cu.y < b.max.y + pad && _cu.z > b.min.z - pad && _cu.z < b.max.z + pad) return ch; } } return null; }
function craneHurt(ch, dmg, p) { const C = ch.crane; if (ch.dead || C.state !== 'run') return; if (!CR.solid) { ch.hp -= dmg; ch.jolt = .12; }
  for (let q = 0; q < 5; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .4), rand(.25, .45), q < 3 ? q : 12 + (q % 4), [2, 1.3, .5], { drag: 3 });
  sfxSet('imp_metal', .5, .85, 1.1); if (CR.solid) { if (ch.name === 'load' && C.load.parent === C.hook) C.Hv.add(_cv.set(rand(-.6, .6), 0, rand(-.6, .6))); return; } if (ch.hp <= 0) craneBreak(ch); }   /* (solid: a hit on the hanging crate only rocks it) */
/* THE ROPE: the cable from the trolley down to the hook + the slings down to the crate -- a 0.32 m capsule round that line (bullets step 0.2 m) */
const _crA = new THREE.Vector3(), _crB = new THREE.Vector3(), _crP = new THREE.Vector3();
function craneRopeSeg(C) { C.trolley.localToWorld(_crA.set(0, C.cable0, 0)); _crB.set(0, C.slingTop, 0); C.hook.localToWorld(_crB); return C; }
function craneRopeD(p) { const ab = _crP.subVectors(_crB, _crA), t = clamp(_cu.subVectors(p, _crA).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1); return _cu.copy(_crA).addScaledVector(ab, t).distanceTo(p); }
function craneRopeLive(C) { return CR.solid && C.awake && C.state === 'run' && C.load.parent === C.hook && C.sling && C.sling.visible && C.by('load') && !C.by('load').dead; }
function craneRopeAt(p, r = .32) { for (const C of cranes) { if (!craneRopeLive(C) || Math.abs(p.x - C.base.x) > 60 || Math.abs(p.z - C.base.z) > 60) continue; craneRopeSeg(C); if (craneRopeD(p) < r) return C; } return null; }
function craneRopeHurt(C, dmg, p) { for (let q = 0; q < 4; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.12, .25), rand(.2, .35), q, [2, 1.5, .6], { drag: 3 });
  sfxSet('imp_metal', .35, 1.4, 1.7); C.Hv.add(_cv.set(rand(-.8, .8), 0, rand(-.8, .8))); C.ropeHp -= Math.max(.5, dmg); if (C.ropeHp <= 0) craneCut(C); }
function craneCut(C) { if (!craneRopeLive(C)) return; craneRopeSeg(C); const p = _crB.clone(); C.sling.visible = false; C.cuts = (C.cuts || 0) + 1;
  for (let q = 0; q < 6; q++) spawnDebris(p.x + rand(-.4, .4), p.y + rand(-.2, .3), p.z + rand(-.6, .6), rand(-3, 3), rand(1, 4), rand(-3, 3), 0x2a2622, rand(.08, .16), rand(1.5, 3), 10);   /* (the snapped sling ends) */
  sfxSet('clang', .7, 1.5, 1.8); sfxSet('imp_metal', .6, .6, .7); craneDropLoad(C); }
/* the fresh crate: out of the lift pad, eased up with a settle; then it waits for the hook */
function craneSupply(C, dt) { const S = C.sup; if (!S || !C.pad) return; const ld = C.by('load'); if (!ld) return;
  if (S.st === 'wait') { if ((S.t -= dt) > 0) return; S.st = 'rise'; S.t = 0; if (C.load.parent !== scene) scene.attach(C.load); C.load.rotation.set(0, C.padYaw, 0); C.load.visible = true; ld.dead = false; ld.drop = -1;
    C.load.position.set(C.pad.x, C.pad.y - C.loadH / 2 - .1, C.pad.z); for (const T of C.tiles) if (T.ch === ld) craneTileOn(T, true); sfxSet('clang', .4, .55, .65); }
  if (S.st === 'rise') { S.t += dt; const u = Math.min(1, S.t / CR.sup.rise), c1 = 1.4, e = 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    C.load.position.y = C.pad.y + .05 + C.loadH / 2 - (1 - e) * (C.loadH + .15); if (u >= 1) { S.st = 'ready'; C.load.position.y = C.pad.y + .05 + C.loadH / 2; sfxSet('clang', .5, .9, 1); shake = Math.max(shake, .04); } } }
function craneHookOn(C) { const ld = C.by('load'); craneRopeSeg(C); const top = _cv.set(C.load.position.x, C.load.position.y + C.loadH / 2, C.load.position.z); C.hook.getWorldPosition(_cw);
  if (Math.hypot(_cw.x - top.x, _cw.z - top.z) > 1.4 || Math.abs(_cw.y - C.hookHalf - top.y) > 1.2) return;   /* (not over it yet) */
  C.hook.add(C.load); C.load.position.copy(ld.pos); C.load.quaternion.copy(ld.quat); C.sling.visible = true; C.ropeHp = CR.rope; C.sup = null; ld.hp = ld.hp0; sfxSet('clang', .6, 1.1, 1.25); }
function craneBlast(p, R) { for (const C of cranes) { if (C.state !== 'run' || !C.awake) continue; if (CR.solid) { if (craneRopeLive(C)) { craneRopeSeg(C); if (craneRopeD(p) < R + .5) craneCut(C); } continue; }
    for (const ch of C.chunks) { if (ch.dead || ch.drop >= 0) continue; _cu.copy(p).applyMatrix4(ch.inv); ch.box.clampPoint(_cu, _cw); if (_cu.distanceTo(_cw) < R + .4) craneHurt(ch, CR.blast, ch.m.localToWorld(_cw.clone())); } } }
// debris along a part's world box, in its colour
function craneDebris(ch, n, burst = 1) { const b = ch.box; for (let q = 0; q < n; q++) { _cv.set(rand(b.min.x, b.max.x), rand(b.min.y, b.max.y), rand(b.min.z, b.max.z)); ch.m.localToWorld(_cv);
    spawnDebris(_cv.x, _cv.y, _cv.z, rand(-4, 4) * burst, rand(1, 6) * burst, rand(-4, 4) * burst, q % 3 ? ch.col : 0x3a3646, rand(.18, .45), rand(2.5, 5), 10); } }
function craneHide(ch) { ch.dead = true; ch.m.visible = false; ch.back = -1; for (const T of ch.crane.tiles) if (T.ch === ch) craneTileOn(T, false); }
function craneBreak(ch) { const C = ch.crane, p = ch.m.localToWorld(ch.box.getCenter(new THREE.Vector3()));
  craneDebris(ch, 18); craneHide(ch); ch.back = CR.chunkBack; sfxSet('clang', .8, .7, .85); shake = Math.max(shake, .25);
  for (let q = 0; q < 10; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.4, .8), .4, 1.4, 0xffe0a0, 0xff6a20, true, .8, 2.5);
  if (ch.slewSide && ch.name !== 'load') C.broke++;
  if (/^mast_/.test(ch.name)) return craneCollapse(C, true);
  if (/^(jib_|cjib|counter)/.test(ch.name) || C.broke >= 2) return craneCollapse(C, false);
  if (ch.name === 'trolley_body' || ch.name === 'hook') { const hk = C.by('hook'); if (ch.name === 'trolley_body' && hk && !hk.dead) { craneDebris(hk, 6); craneHide(hk); hk.back = CR.chunkBack; }
    C.cable.visible = false; craneDropLoad(C); } }
// the container falls off a broken hook / trolley
function craneDropLoad(C) { const ld = C.by('load'); if (!ld || ld.dead || C.load.parent !== C.hook) return; scene.attach(C.load);
  C.fall.push({ o: C.load, v: C.Hv.clone(), ax: new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize(), w: rand(.5, 1.5), wa: 0, kind: 'load', chs: [ld] }); }
// ---- the collapse: the mast topples from its foot (carrying the slew), or the slew tears off the mast top
function craneCollapse(C, mast) { if (C.state !== 'run') return; C.state = 'fall'; C.rideT = null; for (const T of C.tiles) craneTileOn(T, false);
  if (C.gem) C.gem.visible = false; const dir = new THREE.Vector3(Math.sin(C.ang), 0, Math.cos(C.ang)), jibGone = C.by('jib_0')?.dead || C.by('jib_1')?.dead, side = jibGone ? -1 : 1;
  if (mast) { const piv = new THREE.Group(); piv.position.copy(C.base); scene.add(piv); piv.attach(C.mast); C.mast.attach(C.slew); C.piv = piv;
    C.fall.push({ o: piv, piv: true, ax: new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(side), th: 0, w: .22, chs: C.chunks.filter(c => !c.dead && (c.name !== 'load' || C.load.parent === C.hook)) }); C.fall.at(-1).test = C.fall.at(-1).chs.filter(c => c.slewSide); }
  else { scene.attach(C.slew); C.fall.push({ o: C.slew, v: new THREE.Vector3(0, 1.5, 0).addScaledVector(dir, side * 2), ax: new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(side), w: .25, wa: 2.2, chs: C.chunks.filter(c => c.slewSide && !c.dead && (c.name !== 'load' || C.load.parent === C.hook)) }); }
  sfxSet('crash', .8, .6, .75); sfxSet('clang', .9, .55, .7); shake = Math.max(shake, .4); }
function craneFall(C, dt) { let live = 0;
  for (let i = C.fall.length - 1; i >= 0; i--) { const F = C.fall[i];
    if (F.piv) { F.w += (1.5 * 9.8 / CR.h) * Math.sin(F.th + .12) * dt; F.th += F.w * dt; F.o.quaternion.setFromAxisAngle(F.ax, F.th); }
    else { F.v.y -= 22 * dt; F.o.position.addScaledVector(F.v, dt); F.w = Math.min(2.5, F.w + F.wa * dt); F.o.rotateOnWorldAxis(F.ax, F.w * dt); }
    F.o.updateMatrixWorld(true); _cB.makeEmpty(); for (const ch of F.test || F.chs) if (!ch.dead) { _cb.copy(ch.box).applyMatrix4(ch.m.matrixWorld); _cB.union(_cb); }
    const floor = groundUnder((_cB.min.x + _cB.max.x) / 2, (_cB.min.z + _cB.max.z) / 2, _cB.min.y + .2);
    if (_cB.isEmpty() || _cB.min.y <= floor + .05 || F.th > 1.5 || F.o.position.y < -30) { craneCrash(C, F); C.fall.splice(i, 1); } else live++; }
  if (C.state === 'fall' && !C.fall.length) { C.state = 'down'; C.t = CR.back; } }
function craneCrash(C, F) { let n = 0;
  for (const ch of F.chs) { if (ch.dead) continue; const big = /^(mast_|jib_|cjib|counter)/.test(ch.name);
    craneDebris(ch, big ? 34 : F.kind === 'load' ? 26 : 12, 1.4); if (F.kind === 'load' && CR.solid) { const b = ch.box; _cv.set(0, 0, 0).lerpVectors(b.min, b.max, .5); ch.m.localToWorld(_cv); explode(_cv.clone(), 1.8, .8, .5, false, 'boom');
      for (let q = 0; q < 12; q++) puff(_cv, new THREE.Vector3(rand(-3, 3), rand(0, 1.5), rand(-3, 3)), rand(.6, 1), .35, 1.4, 0xcfc4b0, 0x8a8174, false, .6, 3); }
    else if (big || F.kind === 'load') { const b = ch.box; for (const f of [.25, .75]) { _cv.set(0, 0, 0).lerpVectors(b.min, b.max, f); ch.m.localToWorld(_cv); if (n++ < 4) explode(_cv.clone(), 2.4, 1, .6, false, 'boom'); } }
    craneHide(ch); }
  if (F.kind === 'load') { if (CR.solid) { F.chs[0].back = -1; C.sup = { st: 'wait', t: CR.sup.wait }; } else F.chs[0].back = CR.chunkBack; sfxSet('crash', .9, .8, .95); sfxSet('slam', .6, .8, .9); shake = Math.max(shake, .3); return; }
  C.cable.visible = false; shake = Math.max(shake, .9); sfxSet('slam', .9, .55, .65); sfxSet('crash', 1, .55, .7); }
// ---- regeneration: everything back to its home transform, hidden, then the parts rain in lowest first
function craneRebuild(C) { for (const T of C.tiles) craneTileOn(T, false); { const hk = C.by('hook'); if (hk) hk.pos.set(0, C.cable0 - CR.lenMin, 0); }
  if (C.load.parent !== C.hook) C.hook.attach(C.load);
  const hs = C.home.slew, hm = C.home.mast; hm.par.add(C.mast); C.mast.position.copy(hm.p); C.mast.quaternion.copy(hm.q); hs.par.add(C.slew); C.slew.position.copy(hs.p); C.slew.quaternion.copy(hs.q);
  if (C.piv) { scene.remove(C.piv); C.piv = null; } C.fall.length = 0; C.broke = 0;
  for (const ch of C.chunks) { ch.parent.add(ch.m); ch.m.position.copy(ch.pos); ch.m.quaternion.copy(ch.quat); ch.m.visible = false; ch.dead = true; ch.drop = -1; ch.back = -1; }
  C.load.position.copy(C.by('load').pos);
  C.ang = C.slew.rotation.y; C.r = C.trolley.position.z; C.len = CR.lenMin; C.hook.position.set(0, C.cable0 - C.len, 0); C.cable.visible = true; C.g.updateMatrixWorld(true); C.hook.getWorldPosition(C.H); C.Hv.set(0, 0, 0);
  C.queue = [...C.chunks]; /* the look lists them foot to tip: the mast rises first, the hook + container come last */ C.state = 'rebuild'; C.t = 0; }
function craneChunkRain(ch) { if (ch.name === 'load' && ch.m.parent !== ch.crane.hook) { ch.crane.hook.add(ch.m); ch.m.position.copy(ch.pos); ch.m.quaternion.copy(ch.quat); } ch.m.visible = true; ch.drop = 0; ch.m.position.y = ch.pos.y + CR.rain.h; if (ch.name === 'hook' || ch.name === 'trolley_body') ch.crane.cable.visible = true;
  if (ch.name === 'hook' || ch.name === 'trolley_body') { const ld = ch.crane.by('load'); if (ld.dead && ch.crane.load.parent !== ch.crane.hook) { ch.crane.hook.attach(ch.crane.load); ch.crane.load.position.copy(ld.pos); ch.crane.load.quaternion.copy(ld.quat); ld.back = 1; } } }
function craneDropStep(ch, dt) { ch.drop += dt; const u = Math.min(1, ch.drop / CR.rain.fall); ch.m.position.y = ch.pos.y + CR.rain.h * (1 - u * u);
  if (u < 1) return; ch.drop = -1; ch.dead = false; ch.hp = ch.hp0; ch.m.position.y = ch.pos.y; const C = ch.crane;
  for (const T of C.tiles) if (T.ch === ch) craneTileOn(T, true);
  const p = ch.m.getWorldPosition(_cv); for (let q = 0; q < 8; q++) puff(p, new THREE.Vector3(rand(-2.5, 2.5), rand(.2, 1.2), rand(-2.5, 2.5)), rand(.5, .8), .3, 1.1, 0xcfc4b0, 0x8a8174, false, .5, 3);
  sfxSet('clang', .45, 1, 1.2); shake = Math.max(shake, .06); if (ch.name === 'hook' || ch.name === 'trolley_body') { C.hook.getWorldPosition(C.H); C.Hv.set(0, 0, 0); } }
function craneRain(C, dt) { C.t -= dt; if (C.t <= 0 && C.queue.length) { craneChunkRain(C.queue.shift()); C.t = CR.rain.gap; }
  let busy = C.queue.length > 0; for (const ch of C.chunks) if (ch.drop >= 0) { craneDropStep(ch, dt); busy = true; }
  if (!busy) { C.state = 'run'; for (const T of C.tiles) if (!T.ch) craneTileOn(T, true); if (C.gem) { C.gem.visible = true; C.gemT = 0; } C.leg = -1; craneNextLeg(C); } }
// (build 742) the AIM TARGETS (09 aimRegister): a running crane's breakable parts are objectives
setTimeout(() => aimRegister(2, 'crane', add => { for (const C of cranes) { if (!C.awake || C.state !== 'run') continue;
  if (CR.solid) { if (craneRopeLive(C)) add(() => { craneRopeSeg(C); return _crA.clone().lerp(_crB, .82); }, .3, null); continue; }   /* (Dec 9) solid: the ROPE is its only target (+ 09's non-enemy range) */
  for (const ch of C.chunks) { if (ch.dead || ch.drop >= 0 || !ch.m.visible) continue; const sz = ch.box.getSize(new THREE.Vector3());
    add(() => ch.box.getCenter(new THREE.Vector3()).applyMatrix4(ch.m.matrixWorld), Math.min(1.5, Math.max(sz.x, sz.y, sz.z) * .5), ch); } } }), 0);
