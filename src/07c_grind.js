// ---------------------------------------------------------------- RAIL GRINDING (docs/GRINDS.md). Step 1 (build 955): the ride -- lock-on, keep speed + catch
// boost + slope, jump tap off, launch off the end; Jet Set Radio rules (no balance, no fail state). Build 968 grew rails along every roof edge; HE PLAYED IT
// (build 974): "grind rails at the top of buildings is really stupid... it completely ruined the dynamic of the game." Those traced rails are GONE.
// RAILS ARE THEIR OWN OBJECTS now -- a KIT the procedural city places like a ramp or a jump ("you're riding around... you see a jump, you hit it"), each with
// its own look, a designed start and end, and a reason to be where it is (docs/GRINDS.md, THE RAIL KIT). This build's two pieces:
//   * FLOAT: a rail hanging in the air over the street, held up by little JET THRUSTERS (pods with flickering flames under it), a gentle S, launching off
//     both ends. Two heights from the move table: LOW (rail top 1.9-2.2 m: a single jump, apex 2.4 m) and HIGH (3.2-3.6 m: the double jump, 4.8 m).
//   * ON-RAMP: starts ON THE STREET (a low lip, 0.4 m) and rises straight up onto a real roof / terrace (3-8 m) at <= ~22 deg, on posts, ending 0.6 m in over
//     the roof: grind up from the street, pop off onto the roof.
// The generator (grBuildCh, one chunk a frame) only places a piece where its corridor is clear of every block and STATIC prop (her body room over the rail
// included); FLOAT wants open street, ON-RAMP wants a roof edge that drops straight to the street. Rails live with their chunk (GRIND.byChunk; the catch
// looks at the 3 x 3 round her). The density (GRIND KIT DENSITY: pieces per chunk) and the CITY switch (GRIND RAILS IN CITY, OFF) are perf switches;
// ?sb=grind = the ordinary city at full density, she is set down on the street facing the nearest on-ramp.
// THE GRIND STANCE (grIK, after the clips): there is NO skateboard / grind / balance clip in her set (animations/ + the rigs: checked), so a procedural
// stand-in until the Mixamo clips land: the base layer held on idle (no run cycle), the body turned SIDE-ON (GRIND STANCE ANGLE, ~70 deg) to the rail, hips
// dropped into a crouch, both feet IK'd flat onto the rail (front / back along it), knees bent forward, the arms out along the rail for balance (the free arm
// always; the gun arm unless she is shooting), a slow sway + a small bob with speed. Eased in on the catch, out on leaving.
// Rails are TAGGED PIECES: { grind: 1, kind, pts (25 cm), len, loop } -- the ride code reads nothing else.
const GRKEYS = ['snap', 'up', 'boost', 'slope', 'minV', 'maxV', 'launch', 'pull', 'cd', 'dens', 'stance', 'crouch'];
const GRST = { y: 1.1, street: (() => { try { return localStorage.getItem('santa.grstreet') !== '0'; } catch (e) { return true; } })(), kick: (() => { try { return localStorage.getItem('santa.grkick') !== '0'; } catch (e) { return true; } })() };
const GRIND = { sb: /[?&]sb=grind\b/.test(location.search), city: false, byChunk: new Map(), q: [],
  snap: 1.6, up: .7, boost: 2, slope: 1, minV: 7, maxV: 26, launch: 2.5, pull: 16, cd: .35, dens: .5, rr: .07, cdT: 0, lastR: null, placed: false,
  stance: 70, crouch: .22, poseK: 0, swayT: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.grind') || 'null'); if (o) { for (const k of GRKEYS) if (typeof o[k] === 'number') GRIND[k] = o[k]; } } catch (e) {}
/* (2000, the rail slice) RAILS IN THE CITY by default: a new key (santa.grcity2) so a phone that saved OFF under the old one gets ON; the switch still turns it off */
try { GRIND.city = localStorage.getItem('santa.grcity3') === '1'; } catch (e) { GRIND.city = false; }   /* (2031, his: 'aimlessly set across the path of everything') OFF by default again until they're laid out with intent; a new key (santa.grcity3) */
function grSave() { const o = { city: GRIND.city }; for (const k of GRKEYS) o[k] = GRIND[k]; try { localStorage.setItem('santa.grind', JSON.stringify(o)); localStorage.setItem('santa.grcity3', GRIND.city ? '1' : '0'); } catch (e) {} }
function grOn() { return GRIND.sb || GRIND.city; }
function grDens() { return GRIND.sb ? 1 : GRIND.dens; }
const _grA = new THREE.Vector3(), _grT = new THREE.Vector3(), _grN = { s: 0, d: 0, y: 0 };
const GRMAT = { rail: null, post: null, pod: null, flame: null };
function grMats() { const M = GRMAT; if (M.rail) return M;
  M.rail = new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: .8, roughness: .25, emissive: 0x18c8ff, emissiveIntensity: .7 });
  M.post = new THREE.MeshStandardMaterial({ color: 0x3a3550, roughness: .6, metalness: .4 });
  M.pod = new THREE.MeshStandardMaterial({ color: 0x2c2a38, roughness: .4, metalness: .7, emissive: 0xff2fa0, emissiveIntensity: .35 });
  M.flame = new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
  return M; }
const grSolid = (i, j, k) => cells.has(key(i, j, k));
function grEmpty(i, k, j0, j1) { for (let j = Math.max(0, j0); j <= j1; j++) if (cells.has(key(i, j, k))) return false; return true; }
function grHash(a, b, c) { let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// ---- THE KIT GENERATOR
// a rail's corridor is clear: every sample's column empty from the ground (or `y0`) to the rail + 2.2 m (her body), a cell either side, and no STATIC box in it
function grClear(pts, skipEnd) { const n = pts.length;
  for (let q = 0; q < n - 1; q++) { const a = pts[q], b = pts[q + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), m = Math.max(1, Math.ceil(L / .4));
    for (let s = 0; s < m; s++) { const t = s / m, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      if (skipEnd && q === n - 2 && t > .4) continue;   /* the on-ramp's last span: over its own roof */
      const i = Math.floor(x / CELL), k = Math.floor(z / CELL), j0 = Math.floor((y - .5) / CELL), j1 = Math.ceil((y + 2.2) / CELL);
      for (const [di, dk] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (!grEmpty(i + di, k + dk, j0, j1)) return false; } }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
  for (const S of sgBox(x0 - .6, z0 - .6, x1 + .6, z1 + .6)) { if (S.max.x < x0 - .6 || S.min.x > x1 + .6 || S.max.z < z0 - .6 || S.min.z > z1 + .6 || S.max.y < y0 - .6 || S.min.y > y1 + 2.2) continue;
    /* a box in the bounding box: test it against the samples */
    for (const p of pts) if (p[0] > S.min.x - .6 && p[0] < S.max.x + .6 && p[2] > S.min.z - .6 && p[2] < S.max.z + .6 && p[1] + 2.2 > S.min.y && p[1] - .5 < S.max.y) return false; }
  return true; }
// FLOAT: open street, a gentle S, LOW (single jump) or HIGH (double jump)
function grFloat(ch, R, taken) { const cs = CH.size, X0 = ch.cx * cs - cs / 2, Z0 = ch.cz * cs - cs / 2;
  for (let tries = 0; tries < 28; tries++) { const L = 12 + R() * 8, alongX = R() < .5, sx = X0 + 3 + R() * (cs - 6), sz = Z0 + 3 + R() * (cs - 6), hi = R() < .4;
    const y = hi ? 3.2 + R() * .4 : 1.9 + R() * .3, sw = (R() < .5 ? -1 : 1) * (.4 + R() * .5), dir = R() < .5 ? -1 : 1;
    const pts = []; for (let s = 0; s <= 4; s++) { const u = s / 4, a = dir * (u - .5) * L, o = sw * Math.sin(u * Math.PI * 2) * .5 + sw * .5 * (u - .5);
      pts.push(alongX ? [sx + a, y + Math.sin(u * Math.PI) * .25, sz + o] : [sx + o, y + Math.sin(u * Math.PI) * .25, sz + a]); }
    if (taken.some(t => Math.hypot(t[0] - sx, t[1] - sz) < 9)) continue;
    if (!grClear(pts)) continue;
    taken.push([sx, sz]); return { kind: 'float', pts, hi }; }
  return null; }
// ON-RAMP: a roof / terrace edge (3-8 m) dropping straight to the street; the rail runs out from it along the street and rises onto it
function grRamp(ch, R, T, taken) { const cands = [];
  for (const [c, h] of T) { const hm = (h + 1) * CELL; if (hm < 3 || hm > 8) continue; const i = Math.floor(c / 65536) - 32768, k = c % 65536 - 32768;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (grSolid(i, h, k) && grEmpty(i, k, h + 1, h + 4) && grEmpty(i + dx, k + dz, 0, h + 4) && grSolid(i - dx, h, k - dz)) cands.push([i, k, h, dx, dz]); }
  for (let tries = 0; tries < 24 && cands.length; tries++) { const [i, k, h, dx, dz] = cands[Math.floor(R() * cands.length)], top = (h + 1) * CELL;
    const L = Math.min(18, Math.max(8, top * 2.6)), ex = (i + .5) * CELL, ez = (k + .5) * CELL;   /* the edge cell's centre */
    const P = (d, y) => [ex + dx * d, y, ez + dz * d];
    const pts = [P(L + 1.2, .4), P(L, .42), P(L * .5, (top + .35) * .5 + .2), P(1.2, top + .3), P(0, top + .35), P(-.6, top + .35)];
    if (taken.some(t => Math.hypot(t[0] - (ex + dx * L / 2), t[1] - (ez + dz * L / 2)) < 9)) continue;
    if (!grClear(pts.slice(0, 4))) continue;   /* the street part (the roof end is over its own roof) */
    const g = [ex + dx * (L + 9), ez + dz * (L + 9)];   /* where she'd stand to see it: down the street, facing it */
    taken.push([ex + dx * L / 2, ez + dz * L / 2]); return { kind: 'ramp', pts, top, spawn: { x: g[0], z: g[1], yaw: Math.atan2(-dx, -dz) } }; }
  return null; }
/* (2000) STREET RAIL: a low handrail (0.75 m) along a road's kerb, straight, posts to the pavement -- the chunk's west road or its at-grade south road (the jump kit's
   roads, 05m), on the kerb line either side; the corridor test keeps it off lamps, props and the jump kit's run-ups */
function grStreet(ch, R, taken) { const cs = CH.size, X0 = ch.cx * cs - cs / 2, Z0 = ch.cz * cs - cs / 2, H = GRID.road / 2 + GRID.side, roads = [];
  if ((cityAt(ch.cx, ch.cz) || cityAt(ch.cx - 1, ch.cz)) && !curvSeg(ch.cx, ch.cz, 'W').bent) roads.push([X0, Z0 + H, 0, 1]); if (hwKind(ch.cx, ch.cz) === 'grade' && !curvSeg(ch.cx, ch.cz, 'S').bent) roads.push([X0 + H, Z0, 1, 0]);   /* (2013) straight roads only */
  for (let tries = 0; tries < 6 && roads.length; tries++) { const [ax, az, dx, dz] = roads[Math.floor(R() * roads.length)], side = R() < .5 ? -1 : 1, off = side * (GRID.road / 2 + .25), L = 9 + R() * 6, a = 1.5 + R() * (cs - 2 * H - L - 3), y = GRST.y;   /* (2014) at JUMP height: an ollie reaches it, riding by never does */
    const pts = []; for (let q = 0; q <= 4; q++) { const u = a + L * q / 4; pts.push([ax + dx * u + dz * off, y, az + dz * u - dx * off]); }
    if (taken.some(t => Math.hypot(t[0] - pts[2][0], t[1] - pts[2][2]) < 8)) continue;
    if (typeof JK !== 'undefined' && JK.ramps.some(J => pts.some(p => p[0] > J.bx0 - 1.2 && p[0] < J.bx1 + 1.2 && p[2] > J.bz0 - 1.2 && p[2] < J.bz1 + 1.2))) continue;
    if (!grClear(pts)) continue; taken.push([pts[2][0], pts[2][2]]); return { kind: 'street', pts }; }
  return null; }
/* (2000) a KICKER END: the last 1.5 m curls up 0.5 m, so the launch off the end (her speed along the tangent + GRIND.launch) throws her higher */
function grKick(pts) { const a = pts[pts.length - 2], b = pts[pts.length - 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  return pts.concat([[b[0] + ux * .8, b[1] + .15, b[2] + uz * .8], [b[0] + ux * 1.5, b[1] + .5, b[2] + uz * 1.5]]); }
// the column tops of the cells this chunk made (its own keys): two arithmetic passes over a typed grid
function grTops(ch) { const ks = ch.keys; let i0 = 1e9, i1 = -1e9, k0 = 1e9, k1 = -1e9;
  for (const K of ks) { const k = K % 65536, i = Math.floor(K / 268435456); if (i < i0) i0 = i; if (i > i1) i1 = i; if (k < k0) k0 = k; if (k > k1) k1 = k; }
  const W = k1 - k0 + 1, top = new Int16Array(Math.max(0, (i1 - i0 + 1) * W)).fill(-1);
  for (const K of ks) { const k = K % 65536, r = Math.floor(K / 65536), j = r % 4096, i = Math.floor(r / 4096), n = (i - i0) * W + (k - k0); if (j > top[n]) top[n] = j; }
  const T = new Map(); for (let n = 0; n < top.length; n++) { const j = top[n]; if (j < 0) continue; const i = i0 + Math.floor(n / W), k = k0 + n % W;
    if (cells.has(((i * 4096 + j) * 65536) + k)) T.set(i * 65536 + k, j); }
  return T; }
// ---- the rail piece (the one shape every rail has)
function grRail(pts, loop) { const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), curve = new THREE.CatmullRomCurve3(v, !!loop, 'centripetal');
  const len = curve.getLength(), n = Math.max(2, Math.ceil(len / .25)), sp = curve.getSpacedPoints(n);
  const R = { grind: 1, pts: sp, len, n, seg: len / n, loop: !!loop, curve, live: true, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
  for (const p of sp) { R.x0 = Math.min(R.x0, p.x); R.x1 = Math.max(R.x1, p.x); R.z0 = Math.min(R.z0, p.z); R.z1 = Math.max(R.z1, p.z); }
  return R; }
// the look: the tube (+ end caps), and per kind its supports -- FLOAT: thruster pods + flames every ~4.5 m; ON-RAMP: posts to the street
function grLook(r, G) { const rr = GRIND.rr, g = new THREE.TubeGeometry(r.curve, Math.max(2, Math.ceil(r.len / .4)), rr, 8, r.loop); g.translate(0, -rr, 0); G.rail.push(g);   /* the points are the TOP (her feet) */
  for (const p of [r.pts[0], r.pts[r.n]]) { const c = new THREE.SphereGeometry(rr * 1.6, 8, 6); c.translate(p.x, p.y - rr, p.z); G.rail.push(c); }
  if (r.kind === 'float') { const m = Math.max(2, Math.round(r.len / 4.5));
    for (let q = 0; q <= m; q++) { const p = r.curve.getPointAt(.08 + .84 * q / m), y = p.y - rr * 2 - .1;
      const pod = new THREE.CylinderGeometry(.11, .15, .22, 10); pod.translate(p.x, y - .11, p.z); G.pod.push(pod);
      const st = new THREE.CylinderGeometry(.025, .025, .12, 6); st.translate(p.x, y + .04, p.z); G.pod.push(st);
      const fl = new THREE.ConeGeometry(.12, .55, 10, 1, true); fl.rotateX(Math.PI); fl.translate(p.x, y - .22 - .27, p.z); G.flame.push(fl); } }
  else if (r.kind === 'street') { const m = Math.max(2, Math.round(r.len / 2.5));   /* (2000) posts to the pavement */
    for (let q = 0; q <= m; q++) { const p = r.curve.getPointAt(Math.min(1, q / m) * (r.kick ? .88 : 1)), h = p.y - rr * 2; if (h < .2) continue; const po = new THREE.CylinderGeometry(.04, .05, h, 8); po.translate(p.x, h / 2, p.z); G.post.push(po); } }
  else if (r.kind === 'ramp') { const m = Math.max(2, Math.round(r.len / 2.5));
    for (let q = 1; q < m; q++) { const p = r.curve.getPointAt(q / m), h = p.y - rr * 2; if (h < .25 || q / m > .85) continue;
      const po = new THREE.CylinderGeometry(.05, .07, h, 8); po.translate(p.x, h / 2, p.z); G.post.push(po); } } }
// (02 genChunk, after the chunk's blocks are placed) queued: one chunk a frame (grTick)
function grEmit(ch) { if (!grOn() || !ch || ch.skip || ch.grDone || !ch.keys || !ch.keys.length) return; ch.grDone = true; GRIND.q.push(ch); }
function grBuildCh(ch) { if (!grOn() || chunks.get(ch.cx + ',' + ch.cz) !== ch) return;
  const t0 = performance.now(), dens = Math.min(1, grDens() * (typeof distR === 'function' ? distR(ch.cx, ch.cz).gr : 1)), R = rng(ch.cx * 31 + 7, ch.cz * 17 - 3), taken = [], pieces = [];
  const nRamp = R() < dens ? 1 : 0, nFloat = (R() < dens ? 1 : 0) + (R() < dens * .5 ? 1 : 0);
  if (nRamp) { const T = grTops(ch), p = grRamp(ch, R, T, taken); if (p) pieces.push(p); }
  for (let q = 0; q < nFloat; q++) { const p = grFloat(ch, R, taken); if (p) pieces.push(p); }
  if (GRST.street && R() < Math.min(1, dens * 1.6)) { const p = grStreet(ch, R, taken); if (p) pieces.push(p); }
  if (GRST.kick) for (const p of pieces) if (p.kind !== 'ramp' && R() < .5) { const k = grKick(p.pts); if (grClear(k.slice(-3))) { p.pts = k; p.kick = 1; } }
  if (!pieces.length) return;
  const M = grMats(), G = { rail: [], pod: [], flame: [], post: [] }, rails = [];
  for (const p of pieces) { const r = grRail(p.pts, false); r.kind = p.kind; r.kick = p.kick; r.hi = p.hi; r.spawn = p.spawn; grLook(r, G); delete r.curve; r.ch = ch; rails.push(r); }
  const grp = new THREE.Group(); grp.userData.grind = 1; grp.visible = false;
  for (const [k, mat] of [['rail', M.rail], ['pod', M.pod], ['flame', M.flame], ['post', M.post]]) { if (!G[k].length) continue;
    const m = new THREE.Mesh(mergeGeometries(G[k].map(g => g.index ? g.toNonIndexed() : g)), mat); for (const g of G[k]) g.dispose(); m.castShadow = k !== 'flame'; m.userData.grind = 1; grp.add(m); }
  scene.add(grp);
  GRIND.byChunk.set(ch.cx + ',' + ch.cz, { ch, rails, mesh: grp });
  ch.grMs = performance.now() - t0; }
function grUnload(ch) { const k = ch.cx + ',' + ch.cz, E = GRIND.byChunk.get(k); ch.grDone = false; const qi = GRIND.q.indexOf(ch); if (qi >= 0) GRIND.q.splice(qi, 1); if (!E) return;
  scene.remove(E.mesh); E.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const r of E.rails) r.live = false; GRIND.byChunk.delete(k); }
function grRebuild() { for (const E of [...GRIND.byChunk.values()]) grUnload(E.ch); if (grOn()) for (const ch of chunks.values()) grEmit(ch); }
// a chunk queued before this part ran (02's try / catch: a TDZ read at load)
if (window.__grq) { const q = window.__grq; window.__grq = null; for (const ch of q) if (chunks.get(ch.cx + ',' + ch.cz) === ch) grEmit(ch); }
// ---- THE RIDE (build 955, unchanged but for loops + the chunk lookup)
// the point + unit tangent (toward +s) at arc length s
function grAt(R, s, p, t) { if (R.loop) s = ((s % R.len) + R.len) % R.len; const k = Math.max(0, Math.min(R.n - 1e-6, s / R.seg)), i = Math.floor(k), f = k - i, a = R.pts[i], b = R.pts[i + 1];
  p.lerpVectors(a, b, f); if (t) t.subVectors(b, a).normalize(); return p; }
// nearest point SIDEWAYS (x / z): its arc length, distance and rail-top height
function grNear(R, x, z, o) { let best = 1e9; const P = R.pts;
  for (let i = 0; i < R.n; i++) { const a = P[i], b = P[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1e-9;
    const f = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2)), px = a.x + ex * f - x, pz = a.z + ez * f - z, d = px * px + pz * pz;
    if (d < best) { best = d; o.s = (i + f) * R.seg; o.y = a.y + (b.y - a.y) * f; } }
  o.d = Math.sqrt(best); return o; }
function grNearby(x, z, fn) { const cs = CH.size, cx = Math.round(x / cs), cz = Math.round(z / cs);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const E = GRIND.byChunk.get((cx + a) + ',' + (cz + b)); if (E && E.mesh.visible) for (const r of E.rails) fn(r); } }
/* (2042, Colin on 2041: "I just keep grinding on rails without trying to. I hate it") A GRIND IS ASKED FOR -- Roller Girl's rule (its r71 GRIND.intent): nothing catches
   her on its own. A right-pad SWIPE DOWN with a rail in reach (GRTRIG.reach m sideways, its top from 3 m below her feet to 2.5 m above) asks: on the ground a solved
   HOP onto the rail's nearest point, in the air she DIVES at it; the catch is then open for GRTRIG.win s. No rail in reach: the swipe is the slide / slam it always
   was. (Hold-down is the blades' boost: the swipe never fights it.) GRIND TRIGGER: SWIPE DOWN (default) / AUTO (the old catch). */
const GRTRIG = { mode: (() => { try { return localStorage.getItem('santa.grtrig') === 'AUTO' ? 'AUTO' : 'SWIPE'; } catch (e) { return 'SWIPE'; } })(), reach: 3.2, win: .7, asks: 0 };
function grindNearest(P) { if (!grOn()) return null; let best = null, bd = 1e9; grNearby(P.pos.x, P.pos.z, R => { if (!R.live) return; if (P.pos.x < R.x0 - GRTRIG.reach || P.pos.x > R.x1 + GRTRIG.reach || P.pos.z < R.z0 - GRTRIG.reach || P.pos.z > R.z1 + GRTRIG.reach) return;
    grNear(R, P.pos.x, P.pos.z, _grN); const dy = _grN.y - P.pos.y; if (_grN.d > GRTRIG.reach || dy < -3 || dy > 2.5) return; const d = _grN.d + Math.abs(dy) * .3; if (d < bd) { bd = d; best = { R, s: _grN.s, y: _grN.y }; } }); return best; }
function grindAskReach(P) { return GRTRIG.mode === 'SWIPE' && !P.grind && !!grindNearest(P); }
function grindAsk(P) { const T = grindNearest(P); if (!T) return; grAt(T.R, T.s, _grA, _grT); const g = 28, dx = _grA.x - P.pos.x, dz = _grA.z - P.pos.z, up = _grA.y + .15 - P.pos.y; let vx, vy, vz;
  const sk = P.sk, onGnd = sk ? sk.gnd : P.grounded, cur = sk ? sk.v : P.vel;
  if (onGnd || cur.y > 0) { const vy0 = Math.sqrt(2 * g * Math.max(.4, up + .5)), t = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * g * up))) / g; vx = dx / t; vy = vy0; vz = dz / t; }   /* the HOP: over the top, down onto it */
  else { const t = Math.max(.12, Math.min(.4, Math.hypot(dx, dz, up) / 14)); vx = dx / t; vz = dz / t; vy = (up - .5 * -g * t * t) / t; vy = Math.min(vy, cur.y); }   /* the DIVE */
  const along = cur.x * _grT.x + cur.z * _grT.z; vx += _grT.x * along; vz += _grT.z * along;   /* her speed along the rail kept */
  if (sk) { sk.v.set(vx, vy, vz); sk.gnd = false; sk.air = .1; } P.vel.set(vx, vy, vz); P.grounded = false; P.air = Math.max(P.air || 0, .1); P.grindWant = GRTRIG.win; GRIND.lastR = null; GRIND.cdT = 0; GRTRIG.asks++; }
function grCatch(P, dt) { const G = GRIND; if (GRTRIG.mode === 'SWIPE' && !(P.grindWant > 0)) return false; if (P.grounded || (P.sk && P.sk.gnd) || (P.air || 0) < .06 || P.kd || P.wr || P.slam) return false;   /* (2014) rising is allowed: a jump INTO a rail catches as her feet pass its top (below) */   /* (2014, his: caught street rails by accident just riding) never from the ground: on skates P.grounded is the skate model's (S.gnd), she must be in the AIR */
  const nx = P.pos.x + P.vel.x * dt, nz = P.pos.z + P.vel.z * dt, sn = G.snap; let pick = null, ps = 0, pd = 1e9;
  grNearby(nx, nz, R => { if (!R.live || (R === G.lastR && G.cdT > 0)) return; if (nx < R.x0 - sn || nx > R.x1 + sn || nz < R.z0 - sn || nz > R.z1 + sn) return;
    grNear(R, nx, nz, _grN); if (_grN.d > sn || _grN.d >= pd) return;
    const dyNow = P.pos.y - _grN.y, dyNext = dyNow + P.vel.y * dt; if (P.vel.y > 2) { if (dyNow > .05 || dyNext < -.05) return; } /* RISING: her feet cross its top this frame */ else if (dyNow < -.5 || dyNext > G.up) return;   /* coming DOWN onto it (or a touch under its top) */
    pick = R; ps = _grN.s; pd = _grN.d; });
  if (!pick) return false;
  grAt(pick, ps, _grA, _grT); const along = P.vel.dot(_grT), hs = Math.hypot(P.vel.x, P.vel.z);
  let dir = along >= 0 ? 1 : -1; if (Math.abs(along) < .5) dir = Math.sin(P.yaw) * _grT.x + Math.cos(P.yaw) * _grT.z >= 0 ? 1 : -1;
  const v = Math.min(G.maxV, Math.max(G.minV, Math.abs(along), .85 * hs) + G.boost);
  P.grind = { R: pick, s: ps, dir, v, ox: P.pos.x - _grA.x, oy: P.pos.y - _grA.y, oz: P.pos.z - _grA.z, vy: 0 };
  P.aflip = null; P.flipT = 9; P.jumpT = 9; P.evadeT = 0; P.lastVy = 0; P.dropPeak = 0;   /* no hard landing / fall roll off the catch */
  return true; }
// the generated rails show (and catch) once their chunk has finished building itself in (02 appearing); the thrusters' flames flicker
function grShow() { for (const E of GRIND.byChunk.values()) if (!E.mesh.visible && !appearing.includes(E.ch)) E.mesh.visible = true;
  const M = GRMAT; if (M.flame) { const t = performance.now() / 1000; M.flame.opacity = .62 + .2 * Math.sin(t * 31) + .12 * Math.sin(t * 17.3); } }
// ?sb=grind: set her down on the street facing the nearest on-ramp (else beside the nearest floating rail)
function grPlace(P) { const G = GRIND; let best = null, bd = 1e9, fl = null, fd = 1e9;
  for (const E of G.byChunk.values()) { if (!E.mesh.visible) continue; for (const r of E.rails) {
    if (r.spawn) { const d = Math.hypot(r.spawn.x - P.pos.x, r.spawn.z - P.pos.z); if (d < bd) { bd = d; best = r; } }
    else { const p = r.pts[r.n >> 1], d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (d < fd) { fd = d; fl = r; } } } }
  if (best) { const s = best.spawn; G.placed = true; P.pos.set(s.x, floorBelow(s.x, s.z, 40), s.z); P.vel.set(0, 0, 0); P.grind = null; camYaw = P.yaw = s.yaw; return; }
  if (fl && (G.placeT || 0) > 4) { const a = fl.pts[0], b = fl.pts[fl.n], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1;   /* no ramp near: stand 8 m back from a float's start */
    G.placed = true; const x = a.x - dx / L * 8, z = a.z - dz / L * 8; P.pos.set(x, floorBelow(x, z, 40), z); P.vel.set(0, 0, 0); P.grind = null; camYaw = P.yaw = Math.atan2(dx, dz); } }
// THE GRIND STANCE (after the clips, 10 update; see the head of this file): side-on, crouched, feet on the rail, arms out, a sway
function grIK(dt) { const G = GRIND, P = player; G.poseK = damp(G.poseK, P.grind && !P.kd ? 1 : 0, P.grind ? 14 : 10, dt); const k = G.poseK;
  if (k < .003 || !model || P.aflip || P.kd) return; const B = wrBones(); if (!B) return;
  G.swayT += dt * (1.6 + (P.grind ? P.grind.v : 0) * .05);
  const sw = Math.sin(G.swayT * 2.1), bob = Math.sin(G.swayT * 4.3) * .5 + .5, H = WR.hip, a = G.stance * Math.PI / 180;
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);   /* travel (grTick keeps her yaw on the rail) */
  model.rotation.y += a * k; model.rotation.z += sw * .05 * k; model.position.y -= (G.crouch + bob * .03) * H * k; model.updateMatrixWorld(true);
  const bx = Math.sin(P.yaw + a), bz = Math.cos(P.yaw + a);   /* the way her chest faces: side-on to the rail */
  const x = P.pos.x, y = P.pos.y, z = P.pos.z, sp = .3 * H;
  for (const [sd, S] of [[1, 'Right'], [-1, 'Left']]) {   /* turned left of travel, her RIGHT foot leads */
    _wrPt.set(x + fx * sd * sp, y + .07, z + fz * sd * sp); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(bx + fx * sd * .35, .1, bz + fz * sd * .35); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], _wrTw, _wrPw, k); }
  const shoot = P.aimNow || input.firing || P.fireCd > -.4, sy = y + (1.38 - G.crouch) * H;
  for (const [sd, S] of [[1, 'Right'], [-1, 'Left']]) { if (S === 'Right' && shoot) continue;   /* the gun arm stays the clip's while she shoots */
    const reach = .62 * H, lift = sd > 0 ? .06 + sw * .05 : -.04 - sw * .05;
    _wrPt.set(x + fx * sd * reach + bx * .12, sy + lift * H, z + fz * sd * reach + bz * .12); _wrIkW(_wrPt, _wrTw);
    _wrPl.set(-bx * .3, -1, -bz * .3); _wrIkD(_wrPl, _wrPw); wrLimb(B[S + 'Arm'], B[S + 'ForeArm'], B[S + 'Hand'], _wrTw, _wrPw, k * .9); } }
// (10 update, before her moves) true = she is on a rail this frame: it set her position, velocity, facing; the axis moves are skipped
function grTick(P, dt) { const G = GRIND; if (selecting) return false;
  if (!grOn()) { if (P.grind) P.grind = null; return false; }
  if (G.q.length) grBuildCh(G.q.shift());   /* the generator: one queued chunk a frame */
  grShow(); if (G.sb && !G.placed && (G.placeT = (G.placeT || 0) + dt) > 1) grPlace(P);
  G.cdT = Math.max(0, G.cdT - dt);
  let g = P.grind;
  if (g && (!g.R.live || P.kd || P.wr || (typeof BIKE !== 'undefined' && BIKE.ride))) { P.grind = g = null; }
  if (g && P.vel.y > g.vy + 4) {   /* the JUMP TAP (10's ground jump just set her vy): off with the rail's speed */
    const R = g.R; grAt(R, g.s, _grA, _grT); P.vel.x = _grT.x * g.dir * g.v; P.vel.z = _grT.z * g.dir * g.v; P.vel.y += Math.max(0, g.vy);
    P.grind = null; G.lastR = R; G.cdT = G.cd; return false; }
  if (input.grindAsk) { input.grindAsk = false; try { grindAsk(P); } catch (e) { console.warn('grind ask', e); } } if (P.grindWant > 0) P.grindWant -= dt;   /* (2042) the swipe-down ask */
  if (!g) { if (!grCatch(P, dt)) return false; g = P.grind; }
  const R = g.R; grAt(R, g.s, _grA, _grT);
  g.v = Math.min(G.maxV, Math.max(G.minV, g.v - GRAV * _grT.y * g.dir * G.slope * dt));   /* the SLOPE: downhill speeds her, uphill slows her (never under minV: no stalls) */
  g.s += g.dir * g.v * dt;
  if (R.loop) g.s = ((g.s % R.len) + R.len) % R.len;
  else if (g.s <= 0 || g.s >= R.len) {   /* off the END: a LAUNCH along the rail */
    const s = g.s <= 0 ? 0 : R.len; grAt(R, s, _grA, _grT);
    P.pos.set(_grA.x + g.ox, _grA.y + g.oy, _grA.z + g.oz); P.vel.copy(_grT).multiplyScalar(g.dir * g.v); P.vel.y += G.launch;
    P.grind = null; G.lastR = R; G.cdT = G.cd; P.grounded = false; return false; }
  grAt(R, g.s, _grA, _grT); const e = Math.exp(-G.pull * dt); g.ox *= e; g.oy *= e; g.oz *= e;   /* the lock-on PULL: her offset eases onto the rail */
  P.pos.set(_grA.x + g.ox, _grA.y + g.oy, _grA.z + g.oz);
  P.vel.copy(_grT).multiplyScalar(g.dir * g.v); g.vy = P.vel.y;
  P.yaw = Math.atan2(_grT.x * g.dir, _grT.z * g.dir); P.grounded = true; P.slideT = 0; P.rollT = 0; P.dropPeak = 0;
  return true; }
setTimeout(() => {
  { const b = document.createElement('button'), l = () => b.textContent = 'GRIND RAILS IN CITY: ' + (GRIND.sb ? 'ON (?sb=grind forces it)' : GRIND.city ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GRIND.city = !GRIND.city; grSave(); grRebuild(); l(); }); perfRow('PLAYER & MOVES', b);
    { const q = document.createElement('button'), lq = () => q.textContent = 'GRIND TRIGGER: ' + (GRTRIG.mode === 'SWIPE' ? 'SWIPE DOWN (a right-pad swipe down near a rail asks for it; nothing catches on its own)' : 'AUTO (the old catch: any rail she drops onto)'); lq();
      q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GRTRIG.mode = GRTRIG.mode === 'SWIPE' ? 'AUTO' : 'SWIPE'; lq(); try { localStorage.setItem('santa.grtrig', GRTRIG.mode); } catch (er) {} }); perfRow('PLAYER & MOVES', q); }
    for (const [k, lab, key] of [['street', 'GRIND STREET RAILS (kerb handrails)', 'santa.grstreet'], ['kick', 'GRIND KICKER ENDS (up-curl off the end)', 'santa.grkick']]) { const q = document.createElement('button'), lq = () => q.textContent = lab + ': ' + (GRST[k] ? 'ON' : 'OFF') + ' -- rebuilds the rails'; lq();
      q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GRST[k] = !GRST[k]; lq(); try { localStorage.setItem(key, GRST[k] ? '1' : '0'); } catch (er) {} grRebuild(); }); perfRow('PLAYER & MOVES', q); } }
  let rb = 0; const reb = () => { clearTimeout(rb); rb = setTimeout(grRebuild, 400); };
  perfStep('GRIND KIT DENSITY', () => GRIND.dens, x => { GRIND.dens = x; grSave(); reb(); }, .1, 0, 1, x => GRIND.sb ? '1 (sb)' : Math.round(x * 100) + '%');
  const st = (l, k, step, lo, hi, f) => perfStep(l, () => GRIND[k], x => { GRIND[k] = x; grSave(); }, step, lo, hi, f);
  const ms = x => x.toFixed(1) + ' m/s', m = x => x.toFixed(2) + ' m';
  st('GRIND STANCE ANGLE', 'stance', 5, 0, 90, x => x.toFixed(0) + ' deg'); st('GRIND CROUCH', 'crouch', .02, 0, .5, x => 'x' + x.toFixed(2));
  st('GRIND SNAP RADIUS', 'snap', .1, .3, 4, m); st('GRIND SNAP HEIGHT', 'up', .1, .1, 2.5, m); st('GRIND CATCH BOOST', 'boost', .5, 0, 10, ms);
  st('GRIND SLOPE EFFECT', 'slope', .1, 0, 3, x => 'x' + x.toFixed(1)); st('GRIND MIN SPEED', 'minV', .5, 1, 20, ms); st('GRIND MAX SPEED', 'maxV', 1, 8, 50, ms);
  st('GRIND END LAUNCH UP', 'launch', .5, 0, 12, ms); st('GRIND PULL-IN', 'pull', 1, 2, 60, x => x.toFixed(0) + '/s'); st('GRIND RE-CATCH DELAY', 'cd', .05, 0, 1.5, x => x.toFixed(2) + ' s'); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.GRIND = GRIND; window.JAX.GRTRIG = GRTRIG; } }, 0);   /* (debug, 2000) the rail census */
