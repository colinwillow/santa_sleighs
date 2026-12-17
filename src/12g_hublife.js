// ================================================================ HUB LIFE (Colin, Dec 13: "as you progress through the story, the people you recruit / meet live
// in the hub doing things ... walk around on their own and interact with stuff"). Pass 1: the SYSTEM + the first interactive ASSETS.
//  1. HUBSPOT: the AFFORDANCE table. One row per usable spot (a stable id; a future prop just adds rows): its TYPE (SIT, LEAN, WORKBENCH, COFFEE, READ,
//     SCREEN, DANCE, WATCH_GATE), its STAND point + what she FACES (look), the CLIP(S) she plays there (the first one her rig has), a DURATION range and
//     ONE occupant at a time (occ). Points are metres from the hub's centre (CON.c), CIRCLE layout (the side rooms: EAST at +x 30, WEST at -x 30).
//  2. THE NPC BRAIN (cheap): pick a free spot by weighted random (row weight x the hero's own preference, HUBL.pref[id][type]) -> walk there on the hub floor
//     (a 1 m walk grid made once from the hall's own collision: the union of the circles, every box she can't step over -- walls, pads, props -- grown by
//     her radius; A* per trip) -> play the activity -> sometimes IDLE, WANDER or CHAT (walk up to another NPC, face each other) -> pick again.
//     Never on the GATE PATH (the corridor from the portal to the title set: crossing it costs x6, nobody stops on it) or in the player's way (inside 1.2 m
//     of her she steps aside, and her walk waits while the player stands on her next cell).
//  3. ASSETS: 7 props in the hub's dark look (blocks + neon STRIPS, no new textures or shaders): a workbench with a gun on it, a coffee counter + machine,
//     a wall screen (EAST); a bench, a lean rail, a standing table with a tablet, a speaker tower (WEST, the dance floor). Each one is also collision
//     (CON.boxes) for the player.
//  4. WHO: HUBL.who (the first HUBL.n of them that are not the hero being played), loaded LAZILY a few seconds after the hall is up, on the hero queue.
//     Each is ONE skinned hero (botClone, its own mixer); off screen or far her mixer sleeps. Later the story's recruit flags drive the list.
// Clips used: idle / idle2 / calm / walk / dance (the select dance) / p_idle (the gun held, at the bench). MISSING (HUBL.missing): sit, lean, type,
// drink, read -- those spots play the nearest standing clip for now.
// Perf (HUB): HUB NPCS ON / OFF (santa.hubnpc), NPC COUNT 0-4 (santa.hubnpcN). Debug: JAX.hubl (HUBL, HUBSPOT, tp(i, spot), grid()).
const HUBL = { on: (() => { try { return localStorage.getItem('santa.hubnpc') !== '0'; } catch (e) { return true; } })(),
  n: (() => { try { const v = localStorage.getItem('santa.hubnpcN'); return v === null ? 2 : Math.max(0, Math.min(4, +v || 0)); } catch (e) { return 2; } })(),
  who: ['peaches', 'rodeo', 'bunny', 'moussa', 'robot', 'pink'], pref: {}, list: [], props: null, G: null, upT: 0, loading: 0, err: 0, walkV: 1.35, turn: 7,
  near: 1.2, sleepD: 48, gateW: 2.6, missing: ['sit', 'lean', 'type', 'drink', 'read'], trail: 600, dbg: {} };
const HUBSPOT = [
  { id: 'e_work', type: 'WORKBENCH', at: [37.3, 5.5], look: [39.5, 5.5], clips: ['p_idle', 'calm', 'idle'], dur: [10, 18], w: 1.2 },
  { id: 'e_coffee', type: 'COFFEE', at: [36.2, -7.3], look: [36.2, -9.5], clips: ['idle2', 'calm', 'idle'], dur: [7, 13], w: 1 },
  { id: 'e_screen', type: 'SCREEN', at: [38.4, -1.2], look: [41.5, -1.2], clips: ['idle', 'calm'], dur: [8, 15], w: .9 },
  { id: 'w_bench', type: 'SIT', at: [-37.3, -5], look: [-30, -5], clips: ['calm', 'idle2', 'idle'], dur: [12, 20], w: 1 },
  { id: 'w_rail', type: 'LEAN', at: [-31, -9.3], look: [-31, 0], clips: ['calm', 'idle2', 'idle'], dur: [10, 16], w: 1 },
  { id: 'w_table', type: 'READ', at: [-33.6, 9.4], look: [-34.4, 10.3], clips: ['idle2', 'calm', 'idle'], dur: [8, 14], w: .9 },
  { id: 'w_dance', type: 'DANCE', at: [-25.6, 6.2], look: [-27.6, 8.9], clips: ['dance', 'idle2'], dur: [10, 16], w: 1.1 },
  { id: 'm_gate', type: 'WATCH_GATE', at: [-6, -11], look: [0, -30], clips: ['idle', 'calm'], dur: [8, 14], w: .8 } ];
for (const S of HUBSPOT) S.occ = null;
const HUBCLIPS = ['idle', 'idle2', 'calm', 'walk', 'dance', 'p_idle', 'hithead1', 'hithead2'];
function hublActive() { return CON && CON.on && CONLAY.on && typeof conPhys === 'function' && conPhys() && CON.st === 'hall' && !selecting; }
// ---------------------------------------------------------------- the props (blocks + neon strips; one merged mesh per material)
function hublProps() { if (HUBL.props) return; const c = CON.c, B = [], N = [], boxes = [];
  const bx = (L, x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(c.x + x, y + h / 2, c.z + z); L.push(g); };
  const solid = (x, z, w, d, h) => boxes.push({ x: c.x + x, z: c.z + z, c: 1, s: 0, hx: w / 2, hz: d / 2, y0: 0, y1: h, hubl: 1 });
  // EAST: the WORKBENCH (top .95, a gun lying on it), the COFFEE counter + machine + cup, the wall SCREEN on a post
  bx(B, 39.4, 0, 5.5, .9, .9, 2.4); bx(B, 39.4, .9, 5.5, 1.0, .06, 2.6); bx(N, 38.93, .82, 5.5, .03, .05, 2.4); solid(39.4, 5.5, 1.0, 2.6, .96);
  bx(B, 39.2, .96, 5.1, .16, .12, .75); bx(B, 39.2, .96, 4.6, .1, .08, .35); bx(N, 39.2, 1.08, 5.1, .17, .02, .7);   /* the gun: body, barrel, its cyan line */
  bx(B, 39.5, .96, 6.3, .45, .04, .3);   /* a cleaning mat */
  bx(B, 36.2, 0, -9.6, 2.2, 1.0, .7); bx(N, 36.2, .93, -9.24, 2.2, .05, .03); solid(36.2, -9.6, 2.2, .7, 1.0);
  bx(B, 36.6, 1.0, -9.7, .42, .58, .36); bx(N, 36.6, 1.42, -9.51, .3, .05, .02); bx(B, 36.6, 1.0, -9.48, .16, .03, .12); bx(B, 35.8, 1.0, -9.5, .09, .12, .09);   /* machine, its pink line, drip tray, a cup */
  bx(B, 41.1, 0, -1.2, .3, 1.0, .3); bx(B, 41.0, 1.0, -1.2, .12, 1.3, 2.4); bx(N, 40.93, 1.05, -1.2, .02, .05, 2.3); bx(N, 40.93, 2.22, -1.2, .02, .05, 2.3);
  bx(N, 40.93, 1.05, -2.38, .02, 1.2, .05); bx(N, 40.93, 1.05, -.02, .02, 1.2, .05); solid(41.05, -1.2, .4, 2.4, 2.3);
  // WEST: the BENCH (seat .45), the LEAN RAIL (1.05), the standing TABLE + tablet, the SPEAKER tower by the dance floor
  bx(B, -38.4, 0, -5, .7, .45, 2.4); bx(N, -38.06, .4, -5, .03, .04, 2.4); solid(-38.4, -5, .7, 2.4, .45);
  for (const x of [-32.2, -31, -29.8]) bx(B, x, 0, -10.2, .1, 1.05, .1); bx(B, -31, 1.0, -10.2, 2.6, .08, .12); bx(N, -31, .55, -10.2, 2.5, .04, .04); solid(-31, -10.2, 2.6, .2, 1.1);
  bx(B, -34.4, 0, 10.3, .14, 1.0, .14); bx(B, -34.4, 0, 10.3, .5, .05, .5); bx(B, -34.4, 1.0, 10.3, .6, .05, .6); bx(N, -34.4, 1.0, 10.3, .62, .02, .62); solid(-34.4, 10.3, .6, .6, 1.05);
  bx(B, -34.3, 1.05, 10.2, .26, .015, .2);   /* the tablet */
  bx(B, -27.6, 0, 8.9, .8, 1.6, .8); for (const y of [.35, .85, 1.35]) { bx(N, -27.6, y, 8.48, .7, .04, .02); bx(N, -27.18, y, 8.9, .02, .04, .7); } solid(-27.6, 8.9, .8, .8, 1.6);
  const mb = new THREE.MeshStandardMaterial({ color: 0x221d30, roughness: .55, metalness: .35 }), mn = new THREE.MeshBasicMaterial({ color: 0x3fe8ff });
  const mp = new THREE.MeshBasicMaterial({ color: 0xff3fb8 });
  const G = new THREE.Group(); G.name = 'hubLifeProps';
  const body = new THREE.Mesh(mergeGeometries(B), mb); body.castShadow = body.receiveShadow = true; G.add(body);
  const half = Math.floor(N.length / 2), neon = new THREE.Mesh(mergeGeometries(N.slice(0, half)), mn), neon2 = new THREE.Mesh(mergeGeometries(N.slice(half)), mp); G.add(neon, neon2);
  for (const g of [...B, ...N]) g.dispose(); scene.add(G); for (const b of boxes) CON.boxes.push(b); HUBL.props = { G, boxes }; HUBL.G = null; }
// ---------------------------------------------------------------- the walk grid (1 m cells over the union of the circles) + A*
function hublGrid() { if (HUBL.G) return HUBL.G; const c = CON.c, S = 1, X0 = -46, Z0 = -46, NX = 93, NZ = 93, cost = new Float32Array(NX * NZ), r = .5;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + (i + .5) * S, z = Z0 + (j + .5) * S; let ok = false;
    for (const C of CONLAY.C) if (Math.hypot(c.x + x - C.x, c.z + z - C.z) < C.r - .9) { ok = true; break; }
    if (ok) for (const b of CON.boxes) { if (b.y1 <= .05 || b.y0 > 1.8) continue; const ox = c.x + x - b.x, oz = c.z + z - b.z, lx = b.c * ox - b.s * oz, lz = b.s * ox + b.c * oz; if (Math.abs(lx) < b.hx + r && Math.abs(lz) < b.hz + r) { ok = false; break; } }
    cost[j * NX + i] = !ok ? 0 : Math.abs(x) < HUBL.gateW && z > -31 && z < 24 ? 6 : 1; }   /* 0 = blocked; the gate path walkable but dear */
  return HUBL.G = { S, X0, Z0, NX, NZ, cost }; }
function hublCell(G, x, z) { const i = Math.floor((x - G.X0) / G.S), j = Math.floor((z - G.Z0) / G.S); return i < 0 || j < 0 || i >= G.NX || j >= G.NZ ? -1 : j * G.NX + i; }
function hublFree(G, x, z) { const k = hublCell(G, x, z); return k >= 0 && G.cost[k] > 0; }
function hublNearFree(G, x, z) { if (hublFree(G, x, z)) return [x, z]; for (let rr = 1; rr < 6; rr++) for (let a = 0; a < 16; a++) { const px = x + rr * Math.sin(a * .3927), pz = z + rr * Math.cos(a * .3927); if (hublFree(G, px, pz)) return [px, pz]; } return null; }
function hublPath(x0, z0, x1, z1) { const G = hublGrid(), s = hublCell(G, ...(hublNearFree(G, x0, z0) || [x0, z0])), t = hublCell(G, ...(hublNearFree(G, x1, z1) || [x1, z1])); if (s < 0 || t < 0) return null;
  const N = G.NX * G.NZ, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N), H = [], tx = t % G.NX, tz = (t / G.NX) | 0;
  const h = k => { const dx = Math.abs(k % G.NX - tx), dz = Math.abs(((k / G.NX) | 0) - tz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  const push = (k, f) => { H.push([f, k]); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
  const pop = () => { const top = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < H.length && H[a][0] < H[m][0]) m = a; if (b < H.length && H[b][0] < H[m][0]) m = b; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
  g[s] = 0; push(s, h(s)); let n = 0;
  while (H.length && n++ < 12000) { const [, k] = pop(); if (shut[k]) continue; shut[k] = 1; if (k === t) break; const i = k % G.NX, j = (k / G.NX) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= G.NX || jj >= G.NZ) continue; const q = jj * G.NX + ii, cq = G.cost[q]; if (!cq || shut[q]) continue;
      if (di && dj && (!G.cost[j * G.NX + ii] || !G.cost[jj * G.NX + i])) continue;   /* no corner cutting past a blocked cell */
      const ng = g[k] + (di && dj ? 1.414 : 1) * (cq + G.cost[k]) / 2; if (ng < g[q]) { g[q] = ng; from[q] = k; push(q, ng + h(q)); } } }
  if (from[t] < 0 && t !== s) return null; const out = []; for (let k = t; k >= 0 && k !== s; k = from[k]) out.push([G.X0 + (k % G.NX + .5) * G.S, G.Z0 + (((k / G.NX) | 0) + .5) * G.S]); out.reverse();
  /* string-pull: drop a waypoint when the straight line past it stays on free, cheap cells */
  const sm = []; let ax = x0, az = z0; for (let i = 0; i < out.length; i++) { const nx = out[i + 1]; if (nx && hublLine(G, ax, az, nx[0], nx[1])) continue; sm.push(out[i]); [ax, az] = out[i]; }
  sm.push([x1, z1]); return sm; }
function hublLine(G, x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .4); for (let i = 1; i < n; i++) { const k = hublCell(G, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (k < 0 || G.cost[k] !== 1) return false; } return true; }
// ---------------------------------------------------------------- an NPC: one skinned hero, her own mixer, her own little brain
/* (1916, Colin's hub dip to ~18 fps on 1915: headless, each NPC's FIRST SIGHT compiled its programs + uploaded its maps in one frame -- 'peaches' / 'rodeo',
   the 630-660 ms frames) NPC WARM: a new NPC stays hidden + off the list while its textures upload one a frame and its programs compile one mesh a frame
   (against the play scene), then it steps in. Perf PERFORMANCE: HUB NPC WARM ON / OFF (santa.hublwarm) */
const HLWARM = { on: (() => { try { return localStorage.getItem('santa.hublwarm') !== '0'; } catch (e) { return true; } })(), n: 0, ms: 0 };
function hublWarm(root) { return new Promise(res => { const t0 = performance.now(), T = new Set(), M = [], seen = new Set(); root.traverse(o => { if (!o.material) return; const ms = [].concat(o.material); for (const m of ms) { if (!m) continue; for (const k in m) { const t = m[k]; if (t && t.isTexture) T.add(t); } }
      const key = ms.map(m => m && m.uuid).join() + (o.isSkinnedMesh ? 's' : ''); if (!seen.has(key)) { seen.add(key); M.push(o); } });
    const TL = [...T]; let i = 0, j = 0; const step = () => { try { if (i < TL.length) renderer.initTexture(TL[i++]); else if (j < M.length) { const o = M[j++]; if (typeof wuPathCompile === 'function') wuPathCompile(o, scene); else renderer.compile(o, camera, scene); } /* the path play draws with (the look's target) */ else { HLWARM.n++; HLWARM.ms = Math.round(performance.now() - t0); res(); return; } } catch (e) {} requestAnimationFrame(step); }; requestAnimationFrame(step); }); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HUB NPC WARM (paced before they appear): ' + (HLWARM.on ? 'ON' : 'OFF') + (HLWARM.n ? ' -- ' + HLWARM.n + ' warmed, last ' + HLWARM.ms + ' ms' : ''); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HLWARM.on = !HLWARM.on; try { localStorage.setItem('santa.hublwarm', HLWARM.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
function hublMake(rec) { const m = botClone(rec), root = new THREE.Group(); root.add(m); scene.add(root); const mixer = new THREE.AnimationMixer(m), A = {};
  for (const n of HUBCLIPS) { const P = rec.act[n]; if (!P || !P.lo || !P.up) continue; A[n] = { lo: mixer.clipAction(P.lo.getClip()), up: mixer.clipAction(P.up.getClip()), w: 0 }; for (const a of [A[n].lo, A[n].up]) { a.play(); a.setEffectiveWeight(0); } }
  for (const n of ['hithead1', 'hithead2']) if (A[n]) for (const a of [A[n].lo, A[n].up]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
  const N = { id: rec.def.id, rec, root, m, mixer, A, x: 0, z: 0, y: 0, yaw: 0, st: 'pick', t: 0, path: null, pi: 0, spot: null, clip: 'idle', want: null, sleep: false, trail: [], vx: 0, vz: 0, chat: null, waitT: 0, stuck: 0 };
  { let h = null; m.traverse(o => { if (!h && o.isBone && /Head$/.test(o.name)) h = o; }); m.updateMatrixWorld(true); N.headY = h ? h.getWorldPosition(new THREE.Vector3()).y + .55 : 2.05; }
  const a0 = Math.random() * 6.283, p = hublNearFree(hublGrid(), 14 * Math.sin(a0), 14 * Math.cos(a0)) || [8, 0]; N.x = p[0]; N.z = p[1]; N.yaw = Math.random() * 6.283; hublPick(N, true); return N; }
function hublFreeNpc(N) { if (N.bub) N.bub.remove(); if (N.spot) N.spot.occ = null; scene.remove(N.root); N.mixer.stopAllAction(); N.mixer.uncacheRoot(N.m); }
function hublClip(N, names) { for (const n of names) if (N.A[n]) return n; return N.A.idle ? 'idle' : Object.keys(N.A)[0]; }
function hublGo(N, x, z, then) { const p = hublPath(N.x, N.z, x, z); if (!p) { N.st = 'pick'; N.t = .5 + Math.random(); return false; } N.path = p; N.pi = 0; N.st = 'walk'; N.then = then; N.stuck = 0; return true; }
function hublPick(N, first) { if (N.spot) { N.spot.occ = null; N.spot = null; } N.chat = null; const r = Math.random();
  if (!first && r < .14) { N.st = 'idle'; N.t = 2 + Math.random() * 4; N.clip = hublClip(N, ['idle2', 'idle']); return; }
  if (!first && r < .26) { const G = hublGrid(); for (let k = 0; k < 12; k++) { const x = -40 + Math.random() * 80, z = -26 + Math.random() * 44; if (hublFree(G, x, z) && G.cost[hublCell(G, x, z)] === 1 && Math.hypot(x, z - 21) > 8) { hublGo(N, x, z, 'idle'); return; } } }
  if (!first && r < .36) { const O = HUBL.list.filter(Q => Q !== N && (Q.st === 'act' || Q.st === 'idle') && !Q.chat && Q.spot?.type !== 'DANCE'); if (O.length) { const Q = O[(Math.random() * O.length) | 0], dx = N.x - Q.x, dz = N.z - Q.z, d = Math.hypot(dx, dz) || 1;
      if (hublGo(N, Q.x + dx / d * 1.6, Q.z + dz / d * 1.6, 'chat')) { N.chat = Q; return; } } }
  const pr = HUBL.pref[N.id] || {}, free = HUBSPOT.filter(S => !S.occ && !(N.last === S.id)); let tot = 0; for (const S of free) tot += S.w * (pr[S.type] ?? 1);
  let u = Math.random() * tot; for (const S of free) { u -= S.w * (pr[S.type] ?? 1); if (u <= 0) { S.occ = N; N.spot = S; N.last = S.id; if (!hublGo(N, S.at[0], S.at[1], 'act')) { S.occ = null; N.spot = null; } return; } }
  N.st = 'idle'; N.t = 3; N.clip = hublClip(N, ['idle']); }
function hublFace(N, x, z, dt) { const want = Math.atan2(x - N.x, z - N.z), d = Math.atan2(Math.sin(want - N.yaw), Math.cos(want - N.yaw)); N.yaw += d * Math.min(1, HUBL.turn * dt); return Math.abs(d); }
function hublStep(N, dt) { const P = player, px = P.pos.x - CON.c.x, pz = P.pos.z - CON.c.z, G = hublGrid();
  // the player: never in her way -- inside HUBL.near she steps aside (along the free side), and a walk waits while the player stands on its next leg
  const dpx = N.x - px, dpz = N.z - pz, dp = Math.hypot(dpx, dpz);
  if (dp < HUBL.near && dp > 1e-3) { const k = (HUBL.near - dp) * Math.min(1, 6 * dt), nx = N.x + dpx / dp * k, nz = N.z + dpz / dp * k; if (hublFree(G, nx, nz)) { N.x = nx; N.z = nz; } else { const sx = N.x - dpz / dp * k, sz = N.z + dpx / dp * k; if (hublFree(G, sx, sz)) { N.x = sx; N.z = sz; } } }
  if (HUBHIT.on) hublBump(N);
  for (const Q of HUBL.list) { if (Q === N) continue; const dx = N.x - Q.x, dz = N.z - Q.z, d = Math.hypot(dx, dz); if (d < .75 && d > 1e-3) { const k = (.75 - d) * .5 * Math.min(1, 8 * dt), nx = N.x + dx / d * k, nz = N.z + dz / d * k; if (hublFree(G, nx, nz)) { N.x = nx; N.z = nz; } } }
  let spd = 0;
  if (N.st === 'walk') { const w = N.path[N.pi]; if (!w) { N.st = 'arrive'; } else { const dx = w[0] - N.x, dz = w[1] - N.z, d = Math.hypot(dx, dz), last = N.pi === N.path.length - 1;
      const block = Math.hypot(px - (N.x + dx / Math.max(d, 1e-3) * .9), pz - (N.z + dz / Math.max(d, 1e-3) * .9)) < .8;
      if (block) { N.waitT += dt; if (N.waitT > 1.5) { N.waitT = 0; hublGo(N, N.path[N.path.length - 1][0], N.path[N.path.length - 1][1], N.then); } }
      else { N.waitT = 0; const err = hublFace(N, w[0], w[1], dt); spd = HUBL.walkV * Math.max(0, Math.cos(Math.min(err, 1.5))); const st = Math.min(d, spd * dt); N.x += dx / Math.max(d, 1e-3) * st; N.z += dz / Math.max(d, 1e-3) * st;
        if (d < (last ? .12 : .45)) N.pi++; }
      N.stuck = spd > .2 ? 0 : N.stuck + dt; if (N.stuck > 6) hublPick(N); } N.clip = 'walk'; }
  if (N.st === 'arrive') { const th = N.then; N.path = null;
    if (th === 'act' && N.spot) { N.st = 'act'; N.t = N.spot.dur[0] + Math.random() * (N.spot.dur[1] - N.spot.dur[0]); N.clip = hublClip(N, N.spot.clips); }
    else if (th === 'chat' && N.chat && HUBL.list.includes(N.chat)) { N.st = 'chat'; N.t = 4 + Math.random() * 3; N.clip = hublClip(N, ['calm', 'idle2', 'idle']); N.chat.chatBy = N; N.chat.chatT = N.t; }
    else { N.st = 'idle'; N.t = 2 + Math.random() * 3; N.clip = hublClip(N, ['idle2', 'idle']); } }
  if (N.st === 'act' && N.spot) { const S = N.spot; N.x += (S.at[0] - N.x) * Math.min(1, 4 * dt); N.z += (S.at[1] - N.z) * Math.min(1, 4 * dt); hublFace(N, S.look[0], S.look[1], dt); }
  if (N.st === 'chat' && N.chat) hublFace(N, N.chat.x, N.chat.z, dt);
  if (N.chatBy && N.chatT > 0) { N.chatT -= dt; if (N.st !== 'walk') hublFace(N, N.chatBy.x, N.chatBy.z, dt); if (N.chatT <= 0) N.chatBy = null; }
  if (N.st === 'hit') { hubHitStep(N, dt); }
  if (N.st === 'talk') { hublFace(N, px, pz, dt); N.talkT += dt; if (N.talkT > 1.4) N.clip = hublClip(N, ['calm', 'idle']); N.t -= dt;
    if (N.t <= 0) { const R0 = N.resume; N.resume = null; if (R0 && R0.st === 'act' && N.spot) { N.st = 'act'; N.t = Math.max(2, R0.t); N.clip = R0.clip; } else if (R0 && R0.st === 'walk' && N.path) { N.st = 'walk'; } else hublPick(N); } }
  if (N.st === 'act' || N.st === 'idle' || N.st === 'chat') { N.t -= dt; if (N.t <= 0) hublPick(N); }
  if (N.st === 'pick') { N.t -= dt; if (!(N.t > 0)) hublPick(N); }
  N.spd = spd; }
function hublAnim(N, dt) { const k = Math.min(1, (N.st === 'hit' ? 16 : 6) * dt);   /* (a hit cuts in fast) */ let sum = 0;
  for (const n in N.A) { const a = N.A[n], tw = n === N.clip ? 1 : 0; a.w += (tw - a.w) * k; if (a.w < .002 && tw === 0) a.w = 0; sum += a.w; }
  for (const n in N.A) { const a = N.A[n], w = sum > 0 ? a.w / sum : 0; a.lo.setEffectiveWeight(w); a.up.setEffectiveWeight(w); const ts = n === 'walk' ? Math.max(.4, (N.spd || 0) / HUBL.walkV) : 1; a.lo.timeScale = a.up.timeScale = ts; }
  N.mixer.update(dt); }
const _hublF = new THREE.Frustum(), _hublM = new THREE.Matrix4(), _hublS = new THREE.Sphere();
function hublTick(dt) { if (!HUBL.on || !hublActive() || !model) { if (typeof hubTalkP !== 'undefined' && hubTalkP.style.display !== 'none') hubTalkP.style.display = 'none'; if (HUBL.list.length && (!HUBL.on || !hublActive())) for (const N of HUBL.list) N.root.visible = false; HUBL.upT = 0; return; }
  dt = Math.min(dt, .1); HUBL.upT += dt; hublProps();
  // lazy: the heroes come once the hall has been up 3 s, one at a time on the hero queue (never the one being played)
  const want = HUBL.who.filter(id => id !== charId && CHARS.some(c => c.id === id)).slice(0, HUBL.n);
  if (HUBL.upT > 3 && !HUBL.loading && HUBL.list.length < want.length && !(typeof loadUp === 'function' && loadUp())) { const id = want.find(id => !HUBL.list.some(N => N.id === id)); const def = CHARS.find(c => c.id === id);
    if (def) { HUBL.loading = 1; loadChar(def).then(rec => { HUBL.loading = 0; if (!rec || !HUBL.on || HUBL.list.some(N => N.id === id)) return; if (!rec.act.dance && typeof danceAttach === 'function') try { danceAttach(rec); } catch (e) {}
        const N = hublMake(rec); const go = () => { HUBL.loading = 0; if (!HUBL.on || HUBL.list.some(M => M.id === id)) { try { hublFreeNpc(N); } catch (e) {} return; } N.root.visible = true; HUBL.list.push(N); if (!rec.act.dance) setTimeout(() => { if (rec.act.dance && !N.A.dance && HUBL.list.includes(N)) { const P = rec.act.dance; N.A.dance = { lo: N.mixer.clipAction(P.lo.getClip()), up: N.mixer.clipAction(P.up.getClip()), w: 0 }; for (const a of [N.A.dance.lo, N.A.dance.up]) { a.play(); a.setEffectiveWeight(0); } } }, 4000); };
        if (HLWARM.on) { HUBL.loading = 1; N.root.visible = false; hublWarm(N.root).then(go, go); } else go(); },
      e => { HUBL.loading = 0; HUBL.err++; console.warn('hub life load', id, e); }); } }
  while (HUBL.list.length > want.length) hublFreeNpc(HUBL.list.pop());
  camera.updateMatrixWorld(); _hublF.setFromProjectionMatrix(_hublM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  try { hubTalkTick(dt); } catch (e) { if (!HUBL.terr) { HUBL.terr = 1; console.warn('hub talk', e); } }
  for (const N of HUBL.list) { hublStep(N, dt); const wx = CON.c.x + N.x, wz = CON.c.z + N.z, fy = typeof conFloor === 'function' ? conFloor(wx, wz, .4) : 0; N.y += ((fy ?? 0) - N.y) * Math.min(1, 12 * dt);
    N.root.position.set(wx, N.y, wz); N.root.rotation.set(0, N.yaw, 0); N.root.visible = true;
    hubHitPose(N, dt);
    _hublS.center.set(wx, N.y + .9, wz); _hublS.radius = 1.3; const dc = Math.hypot(camera.position.x - wx, camera.position.z - wz);
    N.sleep = !_hublF.intersectsSphere(_hublS) || dc > HUBL.sleepD; if (!N.sleep) hublAnim(N, dt); else N.sleepT = (N.sleepT || 0) + dt;
    const T = N.trail, l = T[T.length - 1]; if (!l || Math.hypot(l[0] - N.x, l[1] - N.z) > .3) { T.push([+N.x.toFixed(2), +N.z.toFixed(2)]); if (T.length > HUBL.trail) T.shift(); } } }
setTimeout(() => { if (window.JAX) window.JAX.hubl = { HUBL, HUBSPOT, grid: () => hublGrid(), path: hublPath, tp: (i, id) => { const N = HUBL.list[i], S = HUBSPOT.find(s => s.id === id); if (!N || !S) return null; if (N.spot) N.spot.occ = null; if (S.occ && S.occ !== N) { S.occ.spot = null; hublPick(S.occ); } S.occ = N; N.spot = S; N.x = S.at[0]; N.z = S.at[1]; N.path = null; N.then = 'act'; N.st = 'arrive'; return true; },
    step: (N, dt) => hublStep(N, dt), sayText: hubSayText, sayPos: hubSayPos, HUBSAY, talk: i => { const N = HUBL.list[i]; if (N) hubTalkStart(N); return N && N.say; }, HUBTALK, st: () => HUBL.list.map(N => ({ id: N.id, st: N.st, spot: N.spot && N.spot.id, clip: N.clip, x: +N.x.toFixed(2), z: +N.z.toFixed(2), sleep: N.sleep, clips: Object.keys(N.A) })) };
  if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'HUB NPCS: ' + (HUBL.on ? 'ON (the heroes you have met live in the hub: they walk to the props and use them)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUBL.on = !HUBL.on; try { localStorage.setItem('santa.hubnpc', HUBL.on ? '1' : '0'); } catch (er) {} if (!HUBL.on) while (HUBL.list.length) hublFreeNpc(HUBL.list.pop()); l(); }); perfRow('HUB', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'NPC COUNT: ' + HUBL.n + ' (0-4; one skinned hero each, asleep off screen)'; lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUBL.n = (HUBL.n + 1) % 5; try { localStorage.setItem('santa.hubnpcN', String(HUBL.n)); } catch (er) {} lc(); }); perfRow('HUB', c); }, 0);
// ---------------------------------------------------------------- TALK (Colin, Dec 13: "you can TALK to the hub characters ... easy simple little witty stupid things")
// Walk up to one (HUBTALK.near m, facing not needed): the game's interact convention -- the right thumb down and still, G, or pad X held (LOAD.padHold) --
// fills a TALK ring (the bike's prompt, its place). She stops what she's doing, turns to you, plays a small gesture (idle2 -> calm) and says ONE line in
// a speech bubble over her head (in the world: it rides her head, styled, fades after HUBTALK.show s). Her lines come from a shuffled deck: none repeats
// until she has said them all. HUBTALK[heroId] = lines; HUBTALK._ = the generic set (any hero without her own). Rules (docs/VOICE_LINES.md): short, playful,
// never mean, no snark at the player, a hero NEVER says her own name or talks about herself in the third person, never three beats.
// VOICE (later): HUBTALK.voId(heroId, i) = 'vo_<hero>_hub_<n>' (n from 1, her own deck; generic: vo_hub_<n>); HUBTALK.vo = true plays audio/<id>.mp3 if it exists.
const HUBTALK = { near: 2.3, holdT: .4, show: 3.0, vo: false, hold: 0, armT: 0, keyLock: false, cur: null, n: 0,
  peaches: ['Hiii! Love the outfit.', 'The coffee machine and I are besties now.', 'Snack time? Snack time.', 'Boop! Gotcha.', 'Pretty sure that gate just winked at me.', 'Bet you can\'t out-dance me.', 'This floor is so shiny I can see my socks.'],
  rodeo: ['Howdy, partner!', 'This place could use a horse or two.', 'Coffee\'s strong enough to lasso a bull.', 'Well, ain\'t you a sight.', 'Boots polished. Spurs ready.', 'Holler if ya need wranglin\'.', 'Whole lotta neon for one barn.'],
  _: ['Hey you!', 'Nice day for a portal.', 'I was totally not napping.', 'Ready when you are.', 'Shh. Thinking.', 'That gate hums when it\'s happy.'] };
HUBTALK.voId = (id, i) => HUBTALK[id] ? 'vo_' + id + '_hub_' + (i + 1) : 'vo_hub_' + (i + 1);
const hubTalkP = document.createElement('div'); hubTalkP.id = 'hubtalkprompt';
hubTalkP.style.cssText = 'position:fixed;left:0;top:0;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:42px;display:none;align-items:center;justify-content:center;pointer-events:none;z-index:25;border:3px solid #22f0ff;background:rgba(4,18,30,.35);font:800 13px/1 system-ui,sans-serif;letter-spacing:.08em;color:#fff;text-shadow:0 0 6px #22f0ff';
hubTalkP.innerHTML = '<svg width="150" height="150" viewBox="0 0 150 150" style="position:absolute;left:-36px;top:-36px;overflow:visible"><circle cx="75" cy="75" r="64" fill="none" stroke="rgba(34,240,255,.25)" stroke-width="7"/><circle class="hf" cx="75" cy="75" r="64" fill="none" stroke="#ff2fb0" stroke-width="7" stroke-dasharray="402.1" stroke-dashoffset="402.1" transform="rotate(-90 75 75)"/></svg><span>TALK</span>';
document.body.appendChild(hubTalkP); const hubTalkF = hubTalkP.querySelector('.hf');
/* (Colin, Dec 13 on the bubbles) SPEECH BUBBLES -- every .hubsay (the hub NPCs, the iris hologram) goes through hubSayText / hubSayPos:
   1. STABLE WRAPPING: a line is LAID OUT ONCE when it is chosen -- broken into lines against a max width fixed once from the screen size (HUBSAY.maxW, set at
      the first line), each line its own no-wrap row, the bubble sized to them (max-content). Moving never changes its width or its breaks: near a screen
      edge the bubble's POSITION is clamped instead, and the tail slides to keep pointing at the speaker.
   2. COMIC: Bangers (Google Fonts; a heavy fallback while it loads), a white panel with a thick black outline + a hard offset drop shadow (border + box-shadow,
      no blur, no filter), a pointed tail, a pop-in (scale overshoot), the speaker's ACCENT colour on a name tag. Readable at phone size (17-19 px). */
const HUBSAY = { maxW: 0, fs: 0, pad: [9, 14], font: "'Bangers', 'Comic Neue', Impact, 'Arial Black', sans-serif", c: null };
try { if (!document.getElementById('hubsayfont')) { const l = document.createElement('link'); l.id = 'hubsayfont'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Bangers&display=swap'; document.head.appendChild(l); } } catch (e) {}
document.head.insertAdjacentHTML('beforeend', '<style>.hubsay{position:fixed;left:0;top:0;pointer-events:none;z-index:24;transform:translate(-50%,-100%);opacity:0;transition:opacity .15s;--tx:0px}'
  + '.hubsay .hsb{position:relative;width:max-content;max-width:none;background:#fffdf4;color:#141018;border:3px solid #141018;border-radius:16px;box-shadow:5px 5px 0 #141018;transform-origin:50% 120%}'
  + '.hubsay .hsb.pop{animation:hubpop .26s cubic-bezier(.2,1.6,.4,1)}@keyframes hubpop{0%{transform:scale(.3)}70%{transform:scale(1.1)}100%{transform:scale(1)}}'
  + '.hubsay .hsl{display:block;white-space:pre;text-align:center;letter-spacing:.04em}'
  + '.hubsay .hst{position:absolute;left:-6px;top:-13px;padding:2px 8px 1px;border:2px solid #141018;border-radius:8px;font-size:11px;letter-spacing:.08em;color:#141018;box-shadow:2px 2px 0 #141018;white-space:pre}'
  + '.hubsay .hsb:before,.hubsay .hsb:after{content:"";position:absolute;left:calc(50% + var(--tx));width:0;height:0;border-style:solid}'
  + '.hubsay .hsb:before{bottom:-19px;margin-left:-12px;border-width:17px 12px 0 2px;border-color:#141018 transparent transparent transparent}'
  + '.hubsay .hsb:after{bottom:-12px;margin-left:-8px;border-width:12px 8px 0 1px;border-color:#fffdf4 transparent transparent transparent}</style>');
/* lay a line out once: el = the .hubsay div, text, accent (css colour), name (the tag; optional) */
function hubSayText(el, text, accent, name) { if (!HUBSAY.maxW) { const m = Math.min(innerWidth, innerHeight * 1.4); HUBSAY.maxW = Math.round(Math.max(150, Math.min(250, m * .5))); HUBSAY.fs = Math.round(Math.max(17, Math.min(20, m / 26))); }
  const c = HUBSAY.c || (HUBSAY.c = document.createElement('canvas').getContext('2d')), fs = HUBSAY.fs, ok = document.fonts && document.fonts.check && document.fonts.check(fs + 'px Bangers');
  c.font = ok ? fs + 'px Bangers' : '900 ' + (fs - 1) + 'px Impact, "Arial Black", sans-serif'; const sp = fs * .04, W = HUBSAY.maxW - 2 * HUBSAY.pad[1];
  const wd = t => c.measureText(t).width + sp * t.length, lines = []; let cur = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + w : w; if (cur && wd(t) > W) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
  const esc = t => t.replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);
  el.innerHTML = '<div class="hsb" style="font:' + fs + 'px/1.12 ' + HUBSAY.font + ';padding:' + (HUBSAY.pad[0] + (name ? 3 : 0)) + 'px ' + HUBSAY.pad[1] + 'px ' + HUBSAY.pad[0] + 'px;border-color:#141018">'
    + (name ? '<span class="hst" style="background:' + (accent || '#36f4ff') + ';font-family:' + HUBSAY.font.replace(/"/g, '') + '">' + esc(name) + '</span>' : '')
    + lines.map(l => '<span class="hsl">' + esc(l) + '</span>').join('') + '</div>';
  el.style.setProperty('--acc', accent || '#36f4ff'); const B = el.firstChild; el._w = B.offsetWidth || HUBSAY.maxW; el._h = B.offsetHeight || 40; el._lines = lines.slice();
  B.classList.remove('pop'); void B.offsetWidth; B.classList.add('pop'); return lines; }
/* place it over the speaker's screen point (x, y px): clamped to the screen, the tail slid back onto the speaker */
function hubSayPos(el, x, y) { const w = el._w || 120, h = el._h || 40, m = 8, half = w / 2; let cx = Math.max(half + m, Math.min(innerWidth - half - m, x)), cy = Math.max(h + 22 + m, Math.min(innerHeight - m, y - 14));
  const tx = Math.max(-half + 18, Math.min(half - 18, x - cx)); el.style.left = cx.toFixed(0) + 'px'; el.style.top = cy.toFixed(0) + 'px'; el.style.setProperty('--tx', tx.toFixed(0) + 'px'); }
const HUBACC = { peaches: '#ff8fc0', rodeo: '#ff5a3a', bunny: '#ff7ad8', moussa: '#ffc23a', robot: '#ff8030', pink: '#ff3aa8' };
function hubSayAcc(id) { try { if (typeof HLUM !== 'undefined' && HLUM.acc && HLUM.acc[id]) return HLUM.acc[id]; } catch (e) {} return HUBACC[id] || '#36f4ff'; }
function hubTalkLine(N) { const L = HUBTALK[N.id] || HUBTALK._; if (!N.deck || !N.deck.length) { N.deck = L.map((_, i) => i); for (let i = N.deck.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [N.deck[i], N.deck[j]] = [N.deck[j], N.deck[i]]; }
    if (N.deck.length > 1 && N.deck[N.deck.length - 1] === N.lastLine) [N.deck[0], N.deck[N.deck.length - 1]] = [N.deck[N.deck.length - 1], N.deck[0]]; }   /* (a fresh deck never opens on the line just said) */
  const i = N.deck.pop(); N.lastLine = i; return { i, text: L[i], vo: HUBTALK.voId(N.id, i) }; }
function hubTalkStart(N) { if (N.st === 'hit') return; const ln = hubTalkLine(N); N.resume = N.resume || { st: N.st, t: N.t, clip: N.clip }; N.st = 'talk'; N.t = HUBTALK.show + .2; N.talkT = 0; N.clip = hublClip(N, ['idle2', 'calm', 'idle']); N.say = ln; HUBTALK.n++; HUBTALK.cur = N;
  if (!N.bub) { N.bub = document.createElement('div'); N.bub.className = 'hubsay'; document.body.appendChild(N.bub); } hubSayText(N.bub, ln.text, hubSayAcc(N.id), N.rec.def.name); N.bubT = 0;
  if (HUBTALK.vo) try { const a = new Audio('audio/' + ln.vo + '.mp3'); a.volume = .8; a.play().catch(() => {}); } catch (e) {}
  try { sfxSet('whoosh', .12, 1.8, 2.1); } catch (e) {} }
function hubTalkTick(dt) { const P = player, R = pads.R, keyH = !!(keys.KeyG || (typeof LOAD !== 'undefined' && LOAD.padHold)); if (HUBTALK.keyLock && !keyH) HUBTALK.keyLock = false;
  let best = null, bd = HUBTALK.near; if (P.grounded && !(typeof LOAD !== 'undefined' && LOAD.near) && !(typeof BIKE !== 'undefined' && (BIKE.near || BIKE.ride))) for (const N of HUBL.list) { if (N.st === 'talk') continue; const d = Math.hypot(CON.c.x + N.x - P.pos.x, CON.c.z + N.z - P.pos.z); if (d < bd) { bd = d; best = N; } }
  if (HUBTALK.dbgOn) HUBTALK.dbg = { g: !!P.grounded, ln: !!(typeof LOAD !== 'undefined' && LOAD.near), bk: !!(typeof BIKE !== 'undefined' && (BIKE.near || BIKE.ride)), best: best && best.id, d: +bd.toFixed(2), keyH, hold: +HUBTALK.hold.toFixed(2) };
  const thumb = R && R.id !== null && !R.pend && R.trav < .35 && R.t0 > HUBTALK.armT, held = best && (thumb || (keyH && !HUBTALK.keyLock));
  if (held) { HUBTALK.hold += dt; if (HUBTALK.hold >= HUBTALK.holdT) { HUBTALK.hold = 0; HUBTALK.armT = R && R.id !== null ? R.t0 : performance.now(); HUBTALK.keyLock = keyH; hubTalkStart(best); } } else HUBTALK.hold = Math.max(0, HUBTALK.hold - dt * 4);
  const show = !!best; if (hubTalkP.style.display !== (show ? 'flex' : 'none')) hubTalkP.style.display = show ? 'flex' : 'none';
  if (show) { hubTalkP.style.left = (R && R.ox > 0 ? R.ox : innerWidth * .8) + 'px'; hubTalkP.style.top = (R && R.oy > 0 ? R.oy : innerHeight * .72) + 'px'; const u = Math.min(1, HUBTALK.hold / HUBTALK.holdT); if (hubTalkP._u !== u) { hubTalkP._u = u; hubTalkF.setAttribute('stroke-dashoffset', (402.1 * (1 - u)).toFixed(1)); } }
  // the bubbles: over her head, in the world; fade in .15 s, out over the last .5 s; hidden off screen
  for (const N of HUBL.list) { if (!N.bub) continue; N.bubT = (N.bubT || 0) + dt; const a = N.bubT < .15 ? N.bubT / .15 : N.bubT > HUBTALK.show - .5 ? Math.max(0, (HUBTALK.show - N.bubT) / .5) : 1;
    _hublV.set(CON.c.x + N.x, N.y + (N.headY || 2.05), CON.c.z + N.z).project(camera); const on = a > 0 && _hublV.z < 1 && Math.abs(_hublV.x) < 1.1 && Math.abs(_hublV.y) < 1.1;
    N.bub.style.opacity = on ? a.toFixed(2) : '0'; if (on) hubSayPos(N.bub, (_hublV.x + 1) / 2 * innerWidth, (1 - _hublV.y) / 2 * innerHeight); } }
const _hublV = new THREE.Vector3();
// ---------------------------------------------------------------- HITS (Colin, Dec 13: "you can HIT the hub characters ... they react like they got punched, but never get hurt")
// A melee swing, a shot, a grenade going off nearby or the player running into one at speed: a REACTION in the hit's direction, never damage, never a
// ragdoll. k = the hit's size (a tap ~.25 .. a finisher / launch 1+): the Mixamo hit clips (hithead1 = a flinch, hithead2 = a head snap; hitback is a full
// knockdown, not used), a spring LEAN of the whole body away from the hit (critically-damped spring, exp decay: no bare *= k), a STAGGER of a step or two along it (on the
// walk grid: never into a wall), a knee DIP on a big one; then she glances at whoever did it and goes back to what she was doing (the TALK resume).
// Now and then a short line in her bubble (HUBHIT lines; playful, never her own name). NOT a target: the melee / shot code asks the hub on its own hook
// (hublMelee / hublShot, after the bots'), nothing lists them for AUTO-AIM. Perf HUB: HUB NPC HITS: ON (default) / OFF (santa.hubhit).
const HUBHIT = { on: (() => { try { return localStorage.getItem('santa.hubhit') !== '0'; } catch (e) { return true; } })(), lean: .62, w: 11, stag: 2.6, dip: .32, sayP: .45, sayCd: 4, n: 0, last: null,
  lines: { _: ['Hey!', 'Rude.', 'Ow! Okay.', 'Watch the elbows!', 'Really?', 'Not the hair!', 'I felt that.', 'Personal space!'],
    peaches: ['Hey! Boop back!', 'Ow! Rude~', 'Not the outfit!', 'Okay, ow.'], rodeo: ['Whoa there!', 'Easy, cowpoke!', 'Hey, now!', 'Well, I never.'] } };
const _hhV = new THREE.Vector3();
function hublHit(N, dx, dz, k, kind) { if (!HUBHIT.on || !N) return; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; k = Math.max(.15, Math.min(1.4, k));
  const H = N.hit && N.hit.t < N.hit.T * .5 ? N.hit : (N.hit = { lx: 0, lz: 0, vx: 0, vz: 0, dip: 0, dv: 0 });
  H.t = 0; H.T = .55 + .95 * k; H.k = Math.max(k, H.k && H === N.hit ? H.k * .5 : 0); H.dx = dx; H.dz = dz; H.kind = kind; H.from = [N.x - dx * 3, N.z - dz * 3];
  /* the lean: in her own frame (her right / forward), an impulse on the spring's velocity */
  const fx = Math.sin(N.yaw), fz = Math.cos(N.yaw), lf = dx * fx + dz * fz, lr = dx * fz - dz * fx; H.vx = (H.vx || 0) + lf * k * HUBHIT.lean * HUBHIT.w; H.vz = (H.vz || 0) - lr * k * HUBHIT.lean * HUBHIT.w;
  H.sv = (.5 + HUBHIT.stag * k); if (k > .8) H.dv = (H.dv || 0) - HUBHIT.dip * HUBHIT.w * .9;
  const clip = k < .35 ? 'hithead1' : 'hithead2';   /* (not hitback: that take is a full knockdown -- measured, she lay on the floor; a big one = the head snap + the spring dip) */ const A = N.A[clip]; if (A) { for (const a of [A.lo, A.up]) { a.reset(); a.play(); } N.clip = clip; } else N.clip = hublClip(N, ['calm', 'idle']);
  if (N.st !== 'hit') N.resume = N.resume || { st: N.st, t: N.t, clip: N.st === 'hit' ? 'idle' : N.clip }; N.st = 'hit'; HUBHIT.n++; HUBHIT.last = { id: N.id, k: +k.toFixed(2), kind };
  if (N.path && N.resume && N.resume.st === 'walk') N.resume.path = N.path;
  try { sfxSet('land', .18 + .2 * k, 1.25, 1.5); } catch (e) {}
  if (clock - (N.sayT || -9) > HUBHIT.sayCd && (k > .7 || Math.random() < HUBHIT.sayP)) { N.sayT = clock; const L = HUBHIT.lines[N.id] || HUBHIT.lines._; hublSay(N, L[(Math.random() * L.length) | 0]); } }
function hublSay(N, text) { if (!N.bub) { N.bub = document.createElement('div'); N.bub.className = 'hubsay'; document.body.appendChild(N.bub); } hubSayText(N.bub, text, hubSayAcc(N.id), N.rec.def.name); N.bubT = 0; }
/* the brain's hit state: the stagger along the grid, then a glance at whoever did it, then the resume (her spot / her walk / a new pick) */
function hubHitStep(N, dt) { const H = N.hit; if (!H) { N.st = 'pick'; return; } H.t += dt; const G = hublGrid(), sp = H.sv * Math.exp(-5 * H.t), nx = N.x + H.dx * sp * dt, nz = N.z + H.dz * sp * dt;
  if (hublFree(G, nx, nz)) { N.x = nx; N.z = nz; } if (H.t > H.T * .55) hublFace(N, H.from[0], H.from[1], dt * .6);
  if (H.t >= H.T) { const R0 = N.resume; N.resume = null; N.clip = hublClip(N, ['idle', 'calm']);
    if (R0 && R0.st === 'act' && N.spot) { N.st = 'arrive'; N.then = 'act'; hublGo(N, N.spot.at[0], N.spot.at[1], 'act'); }
    else if (R0 && R0.st === 'walk' && (R0.path || N.path)) { const L = (R0.path || N.path); hublGo(N, L[L.length - 1][0], L[L.length - 1][1], N.then || 'act'); }
    else if (R0 && (R0.st === 'talk' || R0.st === 'chat' || R0.st === 'idle')) { N.st = 'idle'; N.t = 1 + Math.random() * 2; N.clip = hublClip(N, ['idle2', 'idle']); }
    else hublPick(N); } }
/* the spring pose: lean (two angles) + dip, critically damped (w = HUBHIT.w), on the clone under her root -- every frame, so it settles back to 0 */
function hubHitPose(N, dt) { const H = N.hit; if (!H) return; const w = HUBHIT.w, s = Math.min(dt, .05), ax = -w * w * H.lx - 2 * w * H.vx, az = -w * w * H.lz - 2 * w * H.vz, ad = -w * w * H.dip - 2 * w * H.dv;
  H.vx += ax * s; H.vz += az * s; H.dv += ad * s; H.lx += H.vx * s; H.lz += H.vz * s; H.dip += H.dv * s; H.lx = Math.max(-.6, Math.min(.6, H.lx)); H.lz = Math.max(-.6, Math.min(.6, H.lz)); H.dip = Math.max(-.45, Math.min(.05, H.dip));
  N.m.rotation.set(H.lx, 0, H.lz); N.m.position.set(0, H.dip, 0);
  if (N.st !== 'hit' && Math.abs(H.lx) + Math.abs(H.lz) + Math.abs(H.dip) + Math.abs(H.vx) + Math.abs(H.vz) + Math.abs(H.dv) < 1e-3) { N.hit = null; N.m.rotation.set(0, 0, 0); N.m.position.set(0, 0, 0); } }
/* the hooks the combat code calls (09: after the bots'), world space */
function hublMelee(a, b, m, push) { if (!HUBHIT.on || !HUBL.list.length || !hublActive()) return null; for (const N of HUBL.list) { _hhV.set(CON.c.x + N.x, N.y + .95, CON.c.z + N.z);
    if (segDist(_hhV, a, b) > .62) continue; const lt = m.hitT.get(N); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(N, m.t);
    let dx = push ? push.x : 0, dz = push ? push.z : 0; if (Math.hypot(dx, dz) < 1e-3) { dx = _hhV.x - player.pos.x; dz = _hhV.z - player.pos.z; }
    hublHit(N, dx, dz, m.sm ? 1.2 : m.fin ? 1 : .55, 'melee'); return _hhV.clone(); } return null; }
function hublShot(p, dir, dmg) { if (!HUBHIT.on || !HUBL.list.length || !hublActive()) return false; for (const N of HUBL.list) { const x = CON.c.x + N.x, z = CON.c.z + N.z;
    if (Math.hypot(p.x - x, p.z - z) > .42 || p.y < N.y || p.y > N.y + 1.85) continue; hublHit(N, dir.x, dir.z, Math.min(.65, .22 + (dmg || 1) * .015), 'shot'); return true; } return false; }
function hublBoom(p, R, power) { if (!HUBHIT.on || !HUBL.list.length || !hublActive()) return; for (const N of HUBL.list) { const x = CON.c.x + N.x, z = CON.c.z + N.z, d = Math.hypot(x - p.x, z - p.z), rr = Math.max(3, R * 2.2);
    if (d < rr) hublHit(N, x - p.x, z - p.z, (1.1 - d / rr) * (power || 1), 'boom'); } }
/* running into one at speed (in the brain step: the player's own speed) */
function hublBump(N) { const P = player, sp = Math.hypot(P.vel.x, P.vel.z); if (sp < 6.5 || (N.bumpT && clock - N.bumpT < 1.2)) return; const d = Math.hypot(CON.c.x + N.x - P.pos.x, CON.c.z + N.z - P.pos.z); if (d > .85) return;
  N.bumpT = clock; hublHit(N, P.vel.x, P.vel.z, Math.min(1, (sp - 4) / 10), 'bump'); }
setTimeout(() => { if (window.JAX && window.JAX.hubl) { window.JAX.hubl.HUBHIT = HUBHIT; window.JAX.hubl.shotTest = i => { const N = HUBL.list[i]; if (!N) return null; const pt = new THREE.Vector3(CON.c.x + N.x, N.y + 1.3, CON.c.z + N.z); return { hit: hublShot(pt, new THREE.Vector3(-1, 0, 0), 10), last: HUBHIT.last }; }; window.JAX.hubl.hit = (i, dx, dz, k) => { const N = HUBL.list[i]; if (N) hublHit(N, dx, dz, k, 'dbg'); return N && N.hit; }; }
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HUB NPC HITS: ' + (HUBHIT.on ? 'ON (melee / shots / blasts / bumps: they flinch and stagger, never hurt)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUBHIT.on = !HUBHIT.on; try { localStorage.setItem('santa.hubhit', HUBHIT.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('HUB', b); }, 50);

try { CFREE.g0 = new THREE.BufferGeometry().id; CFREE.t0 = new THREE.Texture().id; } catch (e) {}   /* (2003) CHUNK FREE: everything made by the end of module load is a shared table -- never freed */
