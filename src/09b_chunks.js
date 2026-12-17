// ================================================================ CHUNKS: LIGHT RIGID BODIES (build 383)
// (his, on the breakable arch: "then finally part of it broke and it just DISAPPEARED... what about some rigid body? accents of rigid-body
// collision -- you step into a new area and something falls down behind you"). A broken prop no longer vanishes: it becomes a few CHUNKS of its
// own shape + colour (its box pre-split into 2-4 slabs) that fly off the hit, tumble, land on the ground / the static tops (groundUnder), bounce,
// slide to rest, sleep, then sink away. Our own tiny physics, no library: gravity, velocity + spin, the lowest corner of the turned box against
// the floor. ONE instanced mesh for every chunk (colour per instance): no draw at rest (hidden when none live), CHK.max live, the oldest recycled.
// STRUCTURE: a set piece that loses what held it up (the arch stones above a broken base, a module above a gap) FALLS as one chunk, stone by
// stone (CHK.step s apart) -- chkCollapse runs after every set-piece break (09 smashProp).
const CHK = { max: 40, g: -20, bounce: .28, fric: .55, spin: .72, sleepV: .25, sleepT: .8, life: 5.5, sink: 1, step: .09, near: 4.5,
  falls: new Set(['arch', 'wall', 'wall_panel', 'wall_vent', 'wall_pipe', 'wall_tech', 'window', 'pillar', 'slab', 'stone_big', 'rail', 'terminal', 'valve', 'stairs']) };
const chunkMesh = (() => { const m = new THREE.InstancedMesh(CHIPGEO, new THREE.MeshStandardMaterial({ roughness: .85, metalness: .05 }), CHK.max);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CHK.max * 3), 3);
  m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.userData.shKeep = 1; scene.add(m); return m; })();
const rbs = [], _rbcq = new THREE.Quaternion(), _rbcm = new THREE.Matrix4(), _rbcs = new THREE.Vector3(), _rbcc = new THREE.Color(), _rbce = new THREE.Euler(), _rbcp = new THREE.Vector3();
function chunkAdd(cx, cy, cz, hx, hy, hz, col, v, w) {
  if (rbs.length >= CHK.max) rbs.shift(); // the oldest goes
  rbs.push({ p: new THREE.Vector3(cx, cy, cz), h: new THREE.Vector3(hx, hy, hz), v, w, q: new THREE.Quaternion(), col, t: 0, still: 0, sleep: false }); }
// a box [min, max] broken into n slabs along its longest axis (n >= 4: halved across the next axis too), flung by push
function chunkSpawn(min, max, col, push, n = 3, shrink = .9, soft = false) {
  const s = [max.x - min.x, max.y - min.y, max.z - min.z], ax = s.indexOf(Math.max(...s)), ax2 = [0, 1, 2].filter(a => a !== ax).sort((a, b) => s[b] - s[a])[0];
  const cuts = n >= 4 ? Math.ceil(n / 2) : n, two = n >= 4 ? 2 : 1, pv = push || new THREE.Vector3();
  let f0 = 0; for (let i = 0; i < cuts; i++) { const f1 = i === cuts - 1 ? 1 : f0 + (1 - f0) / (cuts - i) * rand(.7, 1.3);
    for (let j = 0; j < two; j++) { const lo = [min.x, min.y, min.z], hi = [max.x, max.y, max.z];
      lo[ax] = min.getComponent(ax) + s[ax] * f0; hi[ax] = min.getComponent(ax) + s[ax] * f1;
      if (two > 1) { lo[ax2] = min.getComponent(ax2) + s[ax2] * j / 2; hi[ax2] = min.getComponent(ax2) + s[ax2] * (j + 1) / 2; }
      const c = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2), h = [0, 1, 2].map(k => Math.max(.04, (hi[k] - lo[k]) / 2 * shrink));
      const v = soft ? new THREE.Vector3(rand(-.4, .4), rand(0, .4), rand(-.4, .4)) : new THREE.Vector3(pv.x * 3 + rand(-1.5, 1.5) + (c[0] - (min.x + max.x) / 2) * 3, rand(1.5, 4), pv.z * 3 + rand(-1.5, 1.5) + (c[2] - (min.z + max.z) / 2) * 3);
      chunkAdd(c[0], c[1], c[2], h[0], h[1], h[2], col, v, soft ? new THREE.Vector3(rand(-1.5, 1.5), rand(-.5, .5), rand(-1.5, 1.5)) : new THREE.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6))); }
    f0 = f1; } }
function chunkTick(dt) {
  if (window.JAX && !window.JAX.rb) window.JAX.rb = { CHK, rbs, chkHeld, spawn: chunkSpawn, props: () => PROPS }; // debug handle
  if (!rbs.length) { if (chunkMesh.visible) { chunkMesh.visible = false; chunkMesh.count = 0; } return; }
  for (let i = rbs.length - 1; i >= 0; i--) { const C = rbs[i]; C.t += dt;
    if (C.t > CHK.life + CHK.sink) { rbs.splice(i, 1); continue; }
    if (!C.sleep) {
      C.v.y += CHK.g * dt; C.p.addScaledVector(C.v, dt);
      const wl = C.w.length(); if (wl > 1e-4) { _rbcq.setFromAxisAngle(_rbcs.copy(C.w).divideScalar(wl), wl * dt); C.q.premultiply(_rbcq); }
      _rbcm.makeRotationFromQuaternion(C.q); const e = _rbcm.elements;                                  // how far the turned box reaches down
      const ey = Math.abs(e[1]) * C.h.x + Math.abs(e[5]) * C.h.y + Math.abs(e[9]) * C.h.z;
      const fl = groundUnder(C.p.x, C.p.z, C.p.y);
      if (C.p.y - ey < fl) { C.p.y = fl + ey;
        if (C.v.y < 0) C.v.y = -C.v.y * CHK.bounce; if (C.v.y < .6) C.v.y = 0;
        C.v.x *= CHK.fric; C.v.z *= CHK.fric; C.w.multiplyScalar(CHK.spin);
        // settle toward a face down: ease the spin out once it is slow, so it lies flat rather than balancing on an edge
        if (C.v.lengthSq() < 1) { _rbce.setFromQuaternion(C.q); const sn = a => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
          _rbcq.setFromEuler(new THREE.Euler(sn(_rbce.x), sn(_rbce.y), sn(_rbce.z))); C.q.slerp(_rbcq, Math.min(1, dt * 6)); } }
      C.still = C.v.length() < CHK.sleepV && C.w.length() < .5 ? C.still + dt : 0; if (C.still > CHK.sleepT) C.sleep = true; } }
  chunkMesh.visible = true; chunkMesh.count = rbs.length;
  rbs.forEach((C, i) => { const k = C.t > CHK.life ? 1 - (C.t - CHK.life) / CHK.sink : 1;               // then it sinks + shrinks away
    _rbcs.set(C.h.x * 2 * k, C.h.y * 2 * k, C.h.z * 2 * k); _rbcp.copy(C.p); _rbcp.y -= (1 - k) * .3; _rbcm.compose(_rbcp, C.q, _rbcs);
    chunkMesh.setMatrixAt(i, _rbcm); chunkMesh.setColorAt(i, _rbcc.setHex(C.col)); });
  chunkMesh.instanceMatrix.needsUpdate = true; chunkMesh.instanceColor.needsUpdate = true;
}
// STRUCTURE: is a set piece still held up? the ground, a standing set piece below it that touches it, a non-set static box under it, or a cell
const _rbbx = (b, e) => [b.min.x - e, b.min.y - e, b.min.z - e, b.max.x + e, b.max.y + e, b.max.z + e];
const _rbov = (a, b) => a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2];
function chkHeld(P) {
  if (P.holdBy) return !P.holdBy.length || P.holdBy.some(Q => Q.alive);   // an explicit chain (the arch)
  if (P.st.min.y < .12) return true;
  const cy = (P.st.min.y + P.st.max.y) / 2, ox = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
  // a standing set piece UNDER it: its top at this one's foot, and a real overlap in plan (> 10 cm; a neighbour touching its side does not hold it)
  for (const Q of PROPS) if (Q !== P && Q.alive && Q.kind === 'set' && (Q.st.min.y + Q.st.max.y) / 2 < cy - .05 && Q.st.max.y > P.st.min.y - .06 && Q.st.max.y < P.st.min.y + (P.st.max.y - P.st.min.y) * .6
    && ox(P.st.min.x, P.st.max.x, Q.st.min.x, Q.st.max.x) > .1 && ox(P.st.min.z, P.st.max.z, Q.st.min.z, Q.st.max.z) > .1) return true;
  const d = [P.st.min.x, P.st.min.y - .12, P.st.min.z, P.st.max.x, P.st.min.y + .05, P.st.max.z];
  for (const b of STATIC) if (!b.set && b.max.y <= cy && _rbov(d, _rbbx(b, 0))) return true;
  for (const fx of [.2, .5, .8]) for (const fz of [.2, .5, .8]) { const x = P.st.min.x + (P.st.max.x - P.st.min.x) * fx, z = P.st.min.z + (P.st.max.z - P.st.min.z) * fz;
    if (cells.get(key(Math.floor(x / CELL), Math.floor((P.st.min.y - .12) / CELL), Math.floor(z / CELL)))) return true; }
  return false;
}
function chkCollapse(R) { setTimeout(() => { if (selecting) return;
  for (const P of PROPS) if (P.alive && P.kind === 'set' && CHK.falls.has(P.id) && P.c.distanceTo(R.c) < CHK.near && !chkHeld(P)) smashProp(P, null, true); }, CHK.step * 1000); }
