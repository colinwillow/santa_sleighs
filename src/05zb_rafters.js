// ---------------------------------------------------------------- HUB RAFTERS (build 1819, Colin: "maybe some rafter pipes, like when you go into warehouses and there
// are those big open exposed pipes, vents, maybe hanging wires ... on the ceilings or walls"). An industrial warehouse CEILING over the Construct hall, all ABOVE
// the wall top (nothing low enough to block the camera or her jumps: the lowest cable sags to ~25 m, the wall drops hug the top tier from 17 m up):
//   three steel TRUSSES across the hall (top + bottom chords, web diagonals) at 28.5-30 m, four big PIPES hung under them (flanges every 5 m, hanger rods),
//   two square DUCTS with seam flanges + amber vent slits, two CABLE TRAYS (side rails, a cyan run light), sagging CABLE BUNDLES between the hangers, and
//   six PIPE DROPS down the top wall tier (an elbow off the run, brackets, an amber valve wheel).
// Built from the hall's own kit (05za conBlk + tubes with the same attributes) and drawn with the hall's OWN material instance: the city painted skin, the
// HUB PALETTE (plum + cyan / amber), the light pools and the dissolve all apply, no new program. ONE merged static mesh + 4 SWAYING cable bundles (one moving
// thing per spot: each its own small mesh, rocking about its span) = +5 draws, ~9k tris. Perf LOOK: HUB RAFTERS ON / OFF (santa.hubRafters, live).
const RAFT = { on: (() => { try { return localStorage.getItem('santa.hubRafters') !== 'OFF'; } catch (e) { return true; } })(), g: null, sway: [], tris: 0, draws: 0 };
const _rftA = new THREE.Vector3(), _rftB = new THREE.Vector3(), _rftQ = new THREE.Quaternion(), _rftY = new THREE.Vector3(0, 1, 0), _rftC = new THREE.Color();
/* a tube / torus with the kit's attributes (colour linear, aG glow, aAO), from a THREE geometry already placed in world space */
function rafAttr(g, col, glow = 0, ao = 1) { if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1'); g.clearGroups();
  const n = g.attributes.position.count, C = new Float32Array(n * 3), G = new Float32Array(n).fill(glow), A = new Float32Array(n).fill(ao); _rftC.setHex(col).convertSRGBToLinear();
  for (let i = 0; i < n; i++) C.set([_rftC.r, _rftC.g, _rftC.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('aAO', new THREE.BufferAttribute(A, 1)); return g; }
function rafCyl(L, a, b, r, col, seg = 10, glow = 0) { const d = _rftB.copy(b).sub(a), len = d.length(); if (len < 1e-3) return; const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
  g.applyQuaternion(_rftQ.setFromUnitVectors(_rftY, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); L.push(rafAttr(g, col, glow)); }
function rafRing(L, p, axis, R, r, col, glow = 0) { const g = new THREE.TorusGeometry(R, r, 4, 10); g.applyQuaternion(_rftQ.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis.clone().normalize())); g.translate(p.x, p.y, p.z); L.push(rafAttr(g, col, glow)); }
/* a sagging cable: a tube along a catenary-ish curve from a to b, sag m at the middle */
function rafCable(L, a, b, sag, r, col, glow = 0) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0))); }
  L.push(rafAttr(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 5, false), col, glow)); }
function rafBuild() { if (RAFT.g || !CON.built || !CON.hall) return; const c = CON.c, s = CON.s, R = CON.R, L = [], mat = CON.hall.material, G = RAFT.g = new THREE.Group(); G.name = 'hub rafters';
  const P = (x, y, z) => new THREE.Vector3(c.x + x, y, c.z + z), F0 = { x: c.x, z: c.z, ry: 0 }, ST = CONC.plate, PI = CONC.grey, DU = CONPC.ref ? CONC.grey : CONC.pale, BR = CONPC.ref ? 0xb8862a : CONC.grey, HZ = 0xe07a1a, TR = CONC.grey, CB = CONC.plate, AM = 0xffb43a, CY = CONC.cyan;
  const half = (r, o) => Math.sqrt(Math.max(1, r * r - o * o)), Rt = (R + 2.2) * 1;   /* the span: chords over the open top (the wall top recedes to ~R + 3) */
  // TRUSSES: along x at three z lines -- top + bottom chords, web diagonals every 3 m
  for (const z of [-14, 0, 14].map(v => v * s)) { const hx = half(Rt, z);
    conBlk(L, F0, 2 * hx, .7, .5, 0, 30, z, ST, { ch: .05 }); conBlk(L, F0, 2 * hx, .45, .4, 0, 28.5, z, ST, { ch: .04 });
    for (let x = -hx + 1.5, k = 0; x < hx - 1.5; x += 3, k++) { const a = P(x, 28.6, z), b = P(x + 3, 29.9, z); if (k % 2) { a.y = 29.9; b.y = 28.6; } rafCyl(L, a, b, .09, ST, 4); } }
  // PIPES: along z, hung under the trusses on rods, flanges every 5 m
  for (const [x, r, y] of [[-10, .5, 27.4], [-7.4, .32, 27.7], [8.2, .36, 27.6], [11, .58, 27.2]].map(([x, r, y]) => [x * s, r, y])) { const hz = half(Rt, x) - .6;
    rafCyl(L, P(x, y, -hz), P(x, y, hz), r, PI, 12); for (let z = -hz + 3; z < hz - 1; z += 7) rafRing(L, P(x, y, z), new THREE.Vector3(0, 0, 1), r + .05, .07, BR);   /* brass flanges */
    for (const z of [-14, 0, 14].map(v => v * s)) if (Math.abs(z) < hz) rafCyl(L, P(x, y + r, z), P(x, 28.3, z), .05, ST, 5); }
  // DUCTS: square, along x, seam flanges + amber vent slits
  for (const z of [-7, 7].map(v => v * s)) { const hx = half(Rt, z) - .8; conBlk(L, F0, 2 * hx, 1.0, 1.4, 0, 26.6, z, DU, { ch: .06 });
    for (let x = -hx + 1.5; x < hx - .5; x += 3) conBlk(L, F0, .12, 1.12, 1.52, x, 26.6, z, ST, { ch: .02 });
    for (let x = -hx + 4; x < hx - 2; x += 9) conGlow(L, F0, 1.2, .08, .04, x, 26.4, z - .72, AM, 1.2); }
  // CABLE TRAYS: along z, a floor + two rails, a cyan run light under
  for (const x of [-3, 3].map(v => v * s)) { const hz = half(Rt, x) - 1; conBlk(L, F0, .9, .06, 2 * hz, x, 27.9, 0, TR, { ch: .02 });
    for (const sd of [-1, 1]) conBlk(L, F0, .05, .22, 2 * hz, x + sd * .45, 28.0, 0, TR, { ch: .01 }); conGlow(L, F0, .06, .03, 2 * hz - 2, x, 27.85, 0, CY, .9); }
  // PIPE DROPS: down the top wall tier (16-24 m) at six angles clear of the gate, an elbow onto a short run, brackets, an amber valve wheel
  const rc = new THREE.Raycaster(), walls = [CON.hall];
  for (const a of [.55, 1.35, 2.15, -.55, -1.35, -2.15]) { rc.set(P(0, 20, 0), new THREE.Vector3(Math.sin(a), 0, Math.cos(a))); rc.far = 90; const H = rc.intersectObjects(walls, false)[0]; const rw = H ? H.distance - .55 : R + 2;
    const dx = Math.sin(a), dz = Math.cos(a), w = (r, y) => P(dx * r, y, dz * r);
    rafCyl(L, w(rw, 17), w(rw, 27.2), .22, PI, 10); rafCyl(L, w(rw, 27.2), w(rw - 3, 27.2), .22, PI, 10); rafRing(L, w(rw, 27.2), new THREE.Vector3(0, 1, 0), .26, .08, BR); for (const y of [17.6, 17.9]) rafRing(L, w(rw, y), new THREE.Vector3(0, 1, 0), .24, .07, HZ);   /* brass collar + orange hazard bands */
    for (const y of [18.5, 21.5, 24.5]) conBlk(L, { x: c.x + dx * (rw + .3), z: c.z + dz * (rw + .3), ry: a }, .7, .14, .5, 0, y, 0, ST, { ch: .02 });
    rafRing(L, w(rw - .32, 19.6), new THREE.Vector3(dx, 0, dz), .32, .05, AM, .9); rafCyl(L, w(rw, 19.6), w(rw - .32, 19.6), .04, ST, 5); }
  // STATIC CABLES: sagging bundles between the trusses (the moving ones below)
  for (const [x, sag] of [[-12, 1.6], [-5, 2.2], [5.5, 1.8], [13, 1.4]].map(([x, g]) => [x * s, g])) for (const z0 of [-14, 0].map(v => v * s)) for (let k = 0; k < 2; k++)
    rafCable(L, P(x + k * .18, 28.3, z0 + .3), P(x + k * .18, 28.3, z0 + 14 * s - .3), sag + k * .25, .06, CB);
  const g = conMerge(L); const m = new THREE.Mesh(g, mat);   /* (conMerge: the HUB PALETTE remap, as the hall) */ m.frustumCulled = false; G.add(m);
  RAFT.tris = g.attributes.position.count / 3; RAFT.draws = 1;
  // SWAYING bundles (one moving thing per spot): each its own mesh, its geometry about its span's midpoint, rocked about the span
  for (const [x, z0, sag, ph] of [[-8.8, 0, 2.4, 0], [1.2, -14, 2.0, 1.7], [9.6, 0, 2.6, 3.1], [-1.8, 0, 1.9, 4.4]].map(([x, z, g, p]) => [x * s, z * s, g, p])) {
    const a = P(x, 28.3, z0 + .3), b = P(x, 28.3, z0 + 14 * s - .3), mid = a.clone().add(b).multiplyScalar(.5), LL = [];
    for (let k = 0; k < 3; k++) rafCable(LL, a.clone().sub(mid).add(new THREE.Vector3(k * .14 - .14, 0, 0)), b.clone().sub(mid).add(new THREE.Vector3(k * .14 - .14, 0, 0)), sag + k * .2, k === 1 ? .08 : .05, CB, 0);
    rafCable(LL, a.clone().sub(mid).add(new THREE.Vector3(0, -.12, 0)), b.clone().sub(mid).add(new THREE.Vector3(0, -.12, 0)), sag + .3, .025, CY, .8);   /* a lit cyan lead in each bundle */
    const sg = conMerge(LL); const sm = new THREE.Mesh(sg, mat); sm.position.copy(mid); sm.frustumCulled = false; G.add(sm);
    RAFT.sway.push({ m: sm, axis: b.clone().sub(a).normalize(), ph, amp: .09 + .03 * Math.sin(ph * 3) }); RAFT.tris += sg.attributes.position.count / 3; RAFT.draws++; }
  RAFT.tris = Math.round(RAFT.tris); G.visible = RAFT.on; CON.g.add(G); }
function rafTick() { if (!RAFT.g) { if (typeof CON !== 'undefined' && CON.built && CON.hall) try { rafBuild(); } catch (e) { RAFT.g = 1; console.warn('hub rafters', e); } return; } if (RAFT.g === 1 || !RAFT.on) return;
  const t = performance.now() / 1000; for (const S of RAFT.sway) S.m.quaternion.setFromAxisAngle(S.axis, S.amp * Math.sin(t * .55 + S.ph) + S.amp * .3 * Math.sin(t * 1.3 + S.ph * 2)); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (typeof CON !== 'undefined' && CON.on) rafTick(); } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.rafters = RAFT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HUB RAFTERS: ' + (RAFT.on ? 'ON (pipes, ducts, trays, swaying cables)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RAFT.on = !RAFT.on; if (RAFT.g && RAFT.g !== 1) RAFT.g.visible = RAFT.on; try { localStorage.setItem('santa.hubRafters', RAFT.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
