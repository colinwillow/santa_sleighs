// ---------------------------------------------------------------- THE UNDERGROUND (build 958, step 1 of docs/TUNNELS.md; his: "a whole underground tunnel system...
// little MANHOLES placed around: square holes with one layer of the breakable blocks over them... smash the first layer, drop ~20 ft, then it goes over...
// then you come up somewhere else"). Option A: a REAL subsurface below y = 0, reached only through holes in the ground. Everywhere else the ground is still
// the solid plane at y 0; two questions answer for the whole game:
//   ugHole(x, z)    -- is this point over a manhole hole? (her floor, groundUnder: no floor at 0 there)
//   ugAir(x, y, z)  -- is this point (below 0) inside a tunnel or a hole column? (solidAt / bullets / line of sight: not solid there)
// THE PLAN is a pure function of the street grid (like the skyways' hwRow / hwKind): every street ROW and COLUMN is cut into windows of 4 segments; a window
// carries a RUN of 1-3 segments with probability UG.p, under the road, a MANHOLE near each end (at the road edge beside the sidewalk, side hashed). Any chunk
// works out its own piece, so neighbours agree. A column run that would cross a row run is dropped (junction rooms are step 6).
// THE PIECES (per chunk, made in genChunk, freed with it): STATIC boxes (floor, side walls, end walls, the ceiling mass round the hole columns -- every mass
// tops out flush at y 0) on ch.hw (spliced from STATIC on unload, like the skyway colliders), one merged grey mesh (ch.decor), the PLUG (one course of cells
// at j 0 over each hole: anchored, a hit takes a block, it regrows), and the air boxes + hole rects in UG lists. The ground + road shaders discard inside the
// 8 holes nearest the camera (UGU.uUGH). Sandbox: ?sb=tunnel (tunnels on, she starts beside the nearest manhole). Elsewhere off until he signs off.
const UG = { camY: -.6, camBack: 3.2, dim: .75, ck: 0, on: /[?&]sb=tunnel\b/.test(location.search), sb: /[?&]sb=tunnel\b/.test(location.search), p: .35, win: 4, floor: -6, ceil: -2, half: 2, wall: 1, hole: 2,
  holes: [], air: [], runs: new Map(), placed: false, t: 0 };
try { const v = parseFloat(localStorage.getItem('santa.ugp')); if (v > 0 && v <= 1) UG.p = v; } catch (e) {}
const UGU = { uUGH: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1e9, 1e9, -1e9, -1e9)) } };
const UGHFS = 'uniform vec4 uUGH[8];\nbool ugHoleHit(vec2 p) { for (int i = 0; i < 8; i++) { vec4 r = uUGH[i]; if (p.x > r.x && p.x < r.z && p.y > r.y && p.y < r.w) return true; } return false; }\n';
function ugH(a, b, c) { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul((c | 0) + CH.seed, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
const ugSegRow = (cx, cz) => hwKind(cx, cz) === 'grade';                           // the x-street on chunk (cx, cz)'s south edge, at grade
const ugSegCol = (cx, cz) => cityAt(cx, cz) || cityAt(cx - 1, cz);                 // the z-street on chunk (cx, cz)'s west edge
// a run: { ax: 'x' | 'z', line (the street's centre), u0 / u1 (its end NODES along the street), A..B (the segments), sides: [s1, s2] (+-1: which road edge) }
function ugRunRaw(ax, line, w) { const c = ax === 'x' ? 11 : 31; if (ugH(line, w, c) >= UG.p) return null;
  const L = ugH(line, w, c + 2) < .15 ? 1 : ugH(line, w, c + 1) < .5 ? 2 : 3, s = Math.floor(ugH(line, w, c + 3) * (UG.win - L + 1)), A = w * UG.win + s, B = A + L - 1;
  for (let q = A; q <= B; q++) if (!(ax === 'x' ? ugSegRow(q, line) : ugSegCol(line, q))) return null;
  const cs = CH.size; return { ax, line: line * cs - cs / 2, li: line, A, B, u0: A * cs - cs / 2, u1: (B + 1) * cs - cs / 2, sides: [ugH(line, w, c + 4) < .5 ? -1 : 1, ugH(line, w, c + 5) < .5 ? -1 : 1] }; }
function ugRun(ax, line, w) { const K = ax + line + ',' + w; if (UG.runs.has(K)) return UG.runs.get(K); let R = ugRunRaw(ax, line, w);
  if (R && ax === 'z') { const f = ugFoot(R), ws = new Set([Math.floor((R.li - 1) / UG.win), Math.floor(R.li / UG.win)]); let hit = false;   /* a column crossing a row run is dropped */
    for (let cz = R.A; cz <= R.B + 1 && !hit; cz++) for (const w2 of ws) { const Q = ugRun('x', cz, w2), g = Q && ugFoot(Q); if (g && g[0] < f[2] && g[2] > f[0] && g[1] < f[3] && g[3] > f[1]) { hit = true; break; } }
    if (hit) R = null; }
  UG.runs.set(K, R); return R; }
function ugFoot(R) { const a = R.u0 + 3, b = R.u1 - 3, v0 = R.line - 3, v1 = R.line + 3; return R.ax === 'x' ? [a, v0, b, v1] : [v0, a, v1, b]; }   /* [x0, z0, x1, z1] */
// the run's parts in (u along, v across) metres, y up: solid boxes, air boxes, holes
function ugParts(R) { const h = UG.half, W = UG.wall, F = UG.floor, C = UG.ceil, a = R.u0 + 3, b = R.u1 - 3, i0 = a + W, i1 = b - W, solid = [], air = [], holes = [];
  solid.push([a, b, -h - W, h + W, F - 1, F]);                                        // the floor slab
  solid.push([a, b, -h - W, -h, F, 0], [a, b, h, h + W, F, 0]);                       // the side walls (to the street)
  solid.push([a, i0, -h, h, F, 0], [i1, b, -h, h, F, 0]);                             // the end walls
  const hu = [[i0 + 1, i0 + 1 + UG.hole], [i1 - 1 - UG.hole, i1 - 1]];               // the two hole columns, 1 m in from each end
  for (let q = 0; q < 2; q++) { const s = R.sides[q], v0 = s > 0 ? h - UG.hole : -h, v1 = s > 0 ? h : -h + UG.hole; holes.push([hu[q][0], hu[q][1], v0, v1]); }
  const cut = [i0, hu[0][0], hu[0][1], hu[1][0], hu[1][1], i1];                       // the ceiling mass, cut round the holes
  solid.push([cut[0], cut[1], -h, h, C, 0], [cut[2], cut[3], -h, h, C, 0], [cut[4], cut[5], -h, h, C, 0]);
  for (let q = 0; q < 2; q++) { const [u0, u1, v0, v1] = holes[q]; if (v0 > -h) solid.push([u0, u1, -h, v0, C, 0]); if (v1 < h) solid.push([u0, u1, v1, h, C, 0]); }
  air.push([i0, i1, -h, h, F, C]); for (const [u0, u1, v0, v1] of holes) air.push([u0, u1, v0, v1, C, 0]);
  return { solid, air, holes }; }
const ugW = (R, u, v) => R.ax === 'x' ? [u, R.line + v] : [R.line + v, u];          // (u, v) -> world (x, z)
function ugBox(R, [u0, u1, v0, v1, y0, y1]) { const [xa, za] = ugW(R, u0, v0), [xb, zb] = ugW(R, u1, v1); return [Math.min(xa, xb), y0, Math.min(za, zb), Math.max(xa, xb), y1, Math.max(za, zb)]; }
// THE CHUNK'S PIECE (called from genChunk while it records, so the plug's cells belong to the chunk and regrow like any block)
function ugChunk(ch) { if (!UG.on) return; const cs = CH.size, { cx, cz } = ch, geos = [];
  for (const [ax, line, w, lo] of [['x', cz, Math.floor(cx / UG.win), cx], ['z', cx, Math.floor(cz / UG.win), cz]]) { const R = ugRun(ax, line, w); if (!R || lo < R.A || lo > R.B) continue;
    const c0 = lo * cs - cs / 2, c1 = c0 + cs, P = ugParts(R), clip = b => { const u0 = Math.max(b[0], c0), u1 = Math.min(b[1], c1); return u1 - u0 > 1e-3 ? [u0, u1, b[2], b[3], b[4], b[5]] : null; };
    for (const b of P.solid) { const c = clip(b); if (!c) continue; const [x0, y0, z0, x1, y1, z1] = ugBox(R, c);
      const st = { min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), m: null, hw: 1, ug: 1, surf: 'concrete' }; STATIC.push(st); (ch.hw = ch.hw || []).push(st);
      const top = y1 >= -1e-3 ? -.03 : y1, g = new THREE.BoxGeometry(x1 - x0, top - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + top) / 2, (z0 + z1) / 2); geos.push(g); }   /* (the drawn top sits 3 cm under the street: no fight with the ground) */
    for (const b of P.air) { const c = clip(b); if (c) UG.air.push({ b: ugBox(R, c), ch }); }
    for (const hl of P.holes) { const mu = (hl[0] + hl[1]) / 2; if (mu < c0 || mu >= c1) continue; const [x0, , z0, x1, , z1] = ugBox(R, [hl[0], hl[1], hl[2], hl[3], 0, 0]);
      UG.holes.push({ x0, z0, x1, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, ch, R });
      const sid = newSid(), I0 = Math.round(x0 / CELL), I1 = Math.round(x1 / CELL), K0 = Math.round(z0 / CELL), K1 = Math.round(z1 / CELL);   /* THE PLUG: one course at j 0, a yellow rim round a dark grate */
      for (let i = I0; i < I1; i++) for (let k = K0; k < K1; k++) { const rim = i === I0 || k === K0 || i === I1 - 1 || k === K1 - 1, fam = rim ? 'pj3' : 'pj7'; addCell(i, 0, k, FAMCOL[fam] ?? 0x56525e, sid, fam); } } }
  if (geos.length) { const m = new THREE.Mesh(mergeGeometries(geos), UGM.wall); geos.forEach(g => g.dispose()); m.castShadow = m.receiveShadow = true; m.userData.ug = 1; m.visible = false; scene.add(m); ch.decor.push(m); (UG.meshes = UG.meshes || []).push({ m, ch }); } }
const UGCLIP = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);   /* keeps y <= -constant... set in ugCam */
const UGM = { wall: new THREE.MeshStandardMaterial({ color: 0x4a4658, roughness: .9, metalness: .05, clippingPlanes: [UGCLIP] }) };
// ---- the two questions (hot: groundUnder / solidAt ask them) -- a street-line test first: every hole and tunnel lies within 3 m of a street centre line
function ugNearLine(x, z) { if (UG.any) return true; /* (01c) the sewer's spaces are wider than a street */ const cs = CH.size, mx = ((x + cs / 2) % cs + cs) % cs, mz = ((z + cs / 2) % cs + cs) % cs; return Math.min(mx, cs - mx) < 3.05 || Math.min(mz, cs - mz) < 3.05; }
function ugHole(x, z) { if (!UG.on || !UG.holes.length || !ugNearLine(x, z)) return false; for (const H of UG.holes) if (x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1) return true; return false; }
function ugAir(x, y, z) { if (!UG.on || y > 0 || y < UG.floor || !UG.air.length || !ugNearLine(x, z)) return false;
  for (const A of UG.air) { const b = A.b; if (x > b[0] && x < b[3] && y > b[1] && y < b[4] && z > b[2] && z < b[5]) return true; } return false; }
// the floor of last resort under (x, z) seen from y: the street plane (0), or -- over a hole, or once below the street -- the tunnel floor
function ugFloor(x, z, y) { { const k = typeof conFloor === 'function' ? conFloor(x, z, y) : null; if (k !== null) return k; } /* (05za) the Construct's floors */ { const a = typeof arnFloor === 'function' ? arnFloor(x, z, y) : null; if (a !== null) return a; } /* (05y) the ball arena's bowl */ if (!UG.on) return 0; if (y < -.05 || ugHole(x, z)) return UG.floor; return 0; }
// debris that would land on Rapier's one big ground slab over a hole (or below the street) keeps to the own debris path instead (it reads groundUnder)
const ugDeep = (x, y, z) => UG.on && y < .6 && (y < 0 || ugHole(x, z));
// ---- the tick: prune what unloaded, feed the 8 nearest holes to the ground / road shaders, show a chunk's tunnel only when it can be seen, the sandbox start
function ugTick(dt) { if (!UG.on) return; if (typeof SEW !== 'undefined' && SEW.on) sewTick(dt); /* (01c) the sewer sandbox */ const live = o => o.keep || chunks.get(o.ch.cx + ',' + o.ch.cz) === o.ch;
  if ((UG.t += dt) > .5) { UG.t = 0; UG.holes = UG.holes.filter(live); UG.air = UG.air.filter(live); if (UG.meshes) UG.meshes = UG.meshes.filter(live); }
  const cp = camera.position, H = UG.holes.slice().sort((a, b) => Math.hypot(a.x - cp.x, a.z - cp.z) - Math.hypot(b.x - cp.x, b.z - cp.z)), U = UGU.uUGH.value;
  for (let i = 0; i < 8; i++) { const h = H[i]; if (h) U[i].set(h.x0, h.z0, h.x1, h.z1); else U[i].set(1e9, 1e9, -1e9, -1e9); }
  const near = H[0] ? Math.hypot(H[0].x - cp.x, H[0].z - cp.z) : 1e9, show = cp.y < .3 || player.pos.y < 0 || near < 16;
  for (const M of UG.meshes || []) M.m.visible = show;
  if (UG.sb && !UG.placed && !selecting && model) { UG.wait = (UG.wait || 0) + dt; if (UG.holes.length || UG.wait > 12) { UG.placed = true; ugStart(); } } } /* (1135) wait for a REAL hole: the plan's nearest can sit in the authored hub, where no chunk is generated (no manhole there) */
// (1135, his: "walking NEAR a manhole turns the whole screen black ... in the tunnel the camera stays fixed above ground, the stick doesn't match") STEP 2's camera +
// dark, scoped to BELOW THE STREET only: ugBelow() = she is under y -.3 in tunnel air or a hole column. Then THE CUTAWAY CAM (TUNNELS.md 7): behind her along the
// camera's own heading (camYaw -- so the stick still matches it), kept INSIDE the ceiling mass (y UG.camY), looking down at her; eased in / out by UG.ck,
// handed back to the chase cam once she is above y .5. THE DARK: a composed dim (a vignette, UG.dim at most, never black), only while UG.ck is up.
// Nothing changes on the street, however close to a manhole.
const ugBelow = P => UG.on && P.pos.y < -.3 && (ugAir(P.pos.x, P.pos.y + .5, P.pos.z) || ugHole(P.pos.x, P.pos.z));
const _ugC = new THREE.Vector3(), _ugL = new THREE.Vector3();
function ugCam(P, dt) { if (!UG.on) return; if (typeof SEW !== 'undefined' && SEW.on) { sewCam(P, dt); return; } /* (01c) the sewer's own third-person rig */ const want = ugBelow(P) ? 1 : P.pos.y > -.25 ? 0 : UG.ck || 0;   /* back on the street (out of the shaft): the chase cam again */ UG.ck = damp(UG.ck || 0, want, want > (UG.ck || 0) ? 6 : 4, dt);
  ugDim(UG.ck); UGCLIP.constant = UG.ck > .02 ? UG.ceil + .02 : 1e4; if (UG.ck > .02) renderer.localClippingEnabled = true;   /* THE CUTAWAY: the camera rides inside the ceiling mass, so the tunnel mesh is cut above the ceiling line
     (else the ceiling blocks' own faces fill the whole screen -- the flat dark screen) */
  if (UG.ck < .002) return;
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw); _ugC.set(P.pos.x - fx * UG.camBack, Math.min(UG.camY, P.pos.y + 5.5), P.pos.z - fz * UG.camBack); _ugL.set(P.pos.x + fx * .6, P.pos.y + .9, P.pos.z + fz * .6);
  camera.position.lerp(_ugC, UG.ck); const lk = new THREE.Vector3(); camera.getWorldDirection(lk).multiplyScalar(4).add(camera.position); lk.lerp(_ugL, UG.ck); camera.lookAt(lk); camera.updateMatrixWorld(); }
function ugDim(k) { let d = UG.dimEl; if (!d) { if (k < .002) return; d = UG.dimEl = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 28%, rgba(4,2,10,.85) 100%);opacity:0'; document.body.appendChild(d); }
  const o = (k * UG.dim).toFixed(2); if (d.style.opacity !== o) d.style.opacity = o; }
// ?sb=tunnel: she starts on the street beside the manhole nearest the spawn, facing it (found from the PLAN, before its chunk exists)
function ugStart() { const sp = SLICE.spawn; let best = null, bd = 1e9;
  if (UG.holes.length) { for (const H of UG.holes) { const d = Math.hypot(H.x - sp[0], H.z - sp[2]); if (d < bd) { bd = d; best = { R: H.R, q: 0, x: H.x, z: H.z }; } } /* (1135) a hole that EXISTS */
    const { R, x, z } = best, [px, pz] = R.ax === 'x' ? [x + 4, z] : [x, z + 4], P = player; P.pos.set(px, .2, pz); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(x - px, z - pz); UG.start = best; return; }
  for (let line = -8; line <= 8; line++) for (let w = -4; w <= 3; w++) for (const ax of ['x', 'z']) { const R = ugRun(ax, line, w); if (!R) continue;
    const P = ugParts(R); for (let q = 0; q < 2; q++) { const hl = P.holes[q], [x, z] = ugW(R, (hl[0] + hl[1]) / 2, (hl[2] + hl[3]) / 2), d = Math.hypot(x - sp[0], z - sp[2]);
      if (d < bd) { bd = d; best = { R, q, x, z }; } } }
  if (!best) { console.warn('ug: no tunnel run near the spawn'); return; }
  const { R, q, x, z } = best, du = q === 0 ? -4 : 4, [px, pz] = R.ax === 'x' ? [x + du, z] : [x, z + du], P = player;
  P.pos.set(px, .2, pz); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(x - px, z - pz); UG.start = best; }
// ---- perf panel: TUNNEL DENSITY (the run chance per window; takes effect on chunks made after it -- walk away and back, or reload)
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), ps = [.2, .35, .5, .7, 1], lbl = () => b.textContent = 'TUNNEL DENSITY ' + UG.p + (UG.on ? '' : ' (?sb=tunnel)'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); UG.p = ps[(ps.indexOf(UG.p) + 1) % ps.length] ?? .35; UG.runs.clear(); try { localStorage.setItem('santa.ugp', String(UG.p)); } catch (e2) {} lbl(); }); row.appendChild(b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.ug = { UG, run: ugRun, parts: ugParts, hole: ugHole, air: ugAir, floor: ugFloor, start: ugStart, below: ugBelow, breakPlug(H) { for (const c of [...cells.values()]) { const x = (c.i + .5) * CELL, z = (c.k + .5) * CELL; if (x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1 && c.j >= -1 && c.j <= 1) removeCell(c); } } }; }, 0);
