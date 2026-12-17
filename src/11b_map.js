// ---------------------------------------------------------------- THE MINIMAP (his, after his first phone + desktop session: "a small map, top-right
// under the FPS pill: your position and facing, and your partner / the other players in team colour; when someone FIRES they ping on the map briefly
// and fade; the world is procedural, so fill the map in as chunks appear -- it reveals as you explore; a toggle in the perf panel; enemies on the map
// optional, behind a switch, off by default"). A round map, HEADING-UP (the camera's forward is up), ~70 m across.
// REVEAL: each chunk that appears is drawn ONCE into its own small tile canvas (2 px / m) from the level as BUILT (ORIG: every brick's slot, so a
// blasted wall still shows) + its unbreakable boxes, shaded by height; the streets are kept as strips per chunk. Tiles outlive the chunk (the map
// remembers where you have been), the farthest dropped past MAP.keep.
// Perf panel ONLINE: MINIMAP ON / OFF (santa.minimap), MINIMAP ENEMIES OFF / ON (santa.minimapen).
const MAP = { on: (() => { try { return localStorage.getItem('santa.minimap') !== '0'; } catch (e) { return true; } })(),
  en: (() => { try { return localStorage.getItem('santa.minimapen') === '1'; } catch (e) { return false; } })(),
  size: 128, R: 36, ppm: 2, keep: 700, hz: 20, t: 0, posT: 0, tiles: new Map(), pings: [], el: null, cx: null, dpr: 1, busy: 0,
  col: { bg: 'rgba(6,14,20,.62)', rim: 'rgba(90,255,224,.45)', road: 'rgba(120,140,155,.55)', walk: 'rgba(80,96,108,.4)', me: '#ffffff', foe: '#ff6a5a', ffa: '#ffb347', en: '#ff3b3b', ping: '#ffd27a' } };
// (build 564, his: "limited real estate ... push the map UP ... make the map a QUARTER CIRCLE that fits into the corner, with the corner point rounded"):
// the map sits IN the top-right corner (inside the safe area); MAP.shape QUARTER (default: a quarter disc round the screen corner, that corner rounded
// MAP.qr px, the arc facing the screen centre; she sits at its centre of mass) or ROUND (the disc pushed up into the corner). MENU sits left of it (CSS
// var --mapw), the FPS pill under MENU, the landscape weapon row under the map (--maph). Perf ONLINE: MAP SHAPE (santa.mapshape).
// (578) HIS MAP FRAME (images/ui/map_frame.webp, tools/hud_art.py): the QUARTER map is clipped to its INNER opening (map_mask.webp, measured from his
// alpha) and the frame lies on top. MAP.fr: the frame's aspect (h / w) and the opening's centre of mass (where she sits). Until the mask loads: the drawn shape.
MAP.fr = { ar: 1.06, cx: .553, cy: .433 }; MAP.mask = new Image(); MAP.mask.onload = () => { MAP.maskOK = 1; }; MAP.mask.src = './images/ui/map_mask.webp?v=' + BUILD;
MAP.qr2 = 12; MAP.shape = (() => { try { return localStorage.getItem('santa.mapshape') || 'quarter'; } catch (e) { return 'quarter'; } })(); MAP.qr = 22;
function mapEl() { if (MAP.el) return MAP.el; const c = MAP.el = document.createElement('canvas'); c.id = 'minimap';
  c.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 4px);top:calc(env(safe-area-inset-top) + 4px);z-index:6;pointer-events:auto;touch-action:none;display:none;transform-origin:100% 0;transition:transform .15s ease-out,opacity .15s';
  /* (BIG MAP) a TAP still folds it (564); a LONG PRESS (MAP.lpMs) opens the big map; so does the small expand button on its top edge */
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.lpF = 0; clearTimeout(MAP.lpT); MAP.lpT = setTimeout(() => { MAP.lpF = 1; bigOpen(); }, MAP.lpMs); });
  c.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); clearTimeout(MAP.lpT); if (!MAP.lpF) { if (typeof THUD !== 'undefined' && thudOwns()) bigOpen(); else mapMini(true); } MAP.lpF = 0; }); /* (778) in his top HUD a tap on the map opens it big (his expand button folds it) */
  c.addEventListener('pointercancel', () => { clearTimeout(MAP.lpT); }); /* (564, his: "tap the map to minimize it into a little pill") */
  document.body.appendChild(c); MAP.cx = c.getContext('2d');
  // (568) HIS OUTLINE ART hook: images/ui/map_frame.webp (when he sends it) laid over the quarter map at the canvas's size; absent = just the drawn rim
  const fr = MAP.frame = document.createElement('img'); fr.id = 'mapframe'; fr.alt = ''; fr.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 4px);z-index:7;pointer-events:none;display:none';
  fr.onload = () => { MAP.frameOK = 1; }; fr.onerror = () => { MAP.frameOK = 0; }; fr.src = './images/ui/map_frame.webp?v=' + BUILD; document.body.appendChild(fr);
  mapSize(); return c; }
MAP.mini = (() => { try { return localStorage.getItem('santa.mapmini') === '1'; } catch (e) { return false; } })();
const mapPill = document.createElement('div'); mapPill.id = 'mappill'; mapPill.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14" fill="none" stroke="#5affe0" stroke-width="1.8" stroke-linejoin="round"/></svg><i></i>';
mapPill.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 6px);top:calc(env(safe-area-inset-top) + 6px);z-index:6;width:44px;height:30px;border-radius:15px;display:none;align-items:center;justify-content:center;background:rgba(6,14,20,.62);border:1px solid rgba(90,255,224,.45);touch-action:none;transition:transform .15s';
mapPill.lastChild.style.cssText = 'position:absolute;right:5px;top:4px;width:6px;height:6px;border-radius:3px;background:#ffd27a;opacity:0;transition:opacity .4s';
document.body.appendChild(mapPill); mapPill.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mapMini(false); });
function mapMini(on) { if (typeof THUD !== 'undefined' && thudOwns()) { thudMap(!on); return; } /* (778) in his top HUD a fold = the CLOSED state */ MAP.mini = on; try { localStorage.setItem('santa.mapmini', on ? '1' : '0'); } catch (e) {} const c = MAP.el; if (c) { if (!on) c.style.visibility = 'visible'; requestAnimationFrame(() => { c.style.transform = on ? 'scale(.25)' : 'scale(1)'; c.style.opacity = on ? '0' : '1'; }); clearTimeout(MAP.vT); if (on) MAP.vT = setTimeout(() => { if (MAP.mini) c.style.visibility = 'hidden'; }, 170); } /* folded: fully hidden (no invisible tap target in the corner) */ mapSize(); try { sfxSet('ui', .4, 1.1, 1.2); } catch (e) {} }
function mapSize() { if (!MAP.el) return; MAP.size = MAP.rect ? MAP.rect.w : matchMedia('(pointer: fine) and (min-width: 900px)').matches ? 200 : (MAP.shape === 'quarter' ? 150 : 128); const c = MAP.el, d = MAP.dpr = Math.min(2, window.devicePixelRatio || 1), s = MAP.size, hq = MAP.rect ? MAP.rect.h : MAP.shape === 'quarter' ? Math.round(s * MAP.fr.ar) : s; MAP.h = hq;
  if (MAP.rect) { c.width = Math.round(s * d); c.height = Math.round(hq * d); c.style.width = s + 'px'; c.style.height = hq + 'px'; return; } /* (778) inside his top HUD's map window (THUD) */
  if (MAP.frame) { MAP.frame.style.width = s + 'px'; MAP.frame.style.height = hq + 'px'; }
  const R = document.documentElement.style, m = MAP.mini; R.setProperty('--mapw', (m ? 56 : s + 10) + 'px'); R.setProperty('--maph', (m ? 40 : hq + 8) + 'px'); document.body.classList.toggle('mapq', MAP.shape === 'quarter' && !m); c.width = Math.round(s * d); c.height = Math.round(hq * d); c.style.width = s + 'px'; c.style.height = hq + 'px'; }
function mapPlace() {} /* (564) fixed in the corner by CSS; MENU / FPS / the weapon row make room for it (--mapw / --maph) */
// one chunk -> its tile (buildings + boxes, shaded by height) and its street strips
function mapTile(ch) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, P = MAP.ppm, W = cs * P, top = new Uint8Array(W * W);
  const cpm = P * CELL; let any = 0;
  for (const K of ch.keys) { const o = ORIG.get(K); if (!o) continue; const u = Math.floor((o.i * CELL - x0) * P), v = Math.floor((o.k * CELL - z0) * P);
    for (let a = 0; a < cpm; a++) for (let b = 0; b < cpm; b++) { const uu = u + a, vv = v + b; if (uu < 0 || vv < 0 || uu >= W || vv >= W) continue; const q = vv * W + uu, h = Math.min(250, o.j + 1); if (h > top[q]) { top[q] = h; any = 1; } } }
  for (const b of ch.statics) { if (!b.max || b.max.y < .4) continue; const h = Math.min(250, Math.round(b.max.y / CELL));
    const u0 = Math.max(0, Math.floor((b.min.x - x0) * P)), u1 = Math.min(W, Math.ceil((b.max.x - x0) * P)), v0 = Math.max(0, Math.floor((b.min.z - z0) * P)), v1 = Math.min(W, Math.ceil((b.max.z - z0) * P));
    for (let vv = v0; vv < v1; vv++) for (let uu = u0; uu < u1; uu++) { const q = vv * W + uu; if (h > top[q]) { top[q] = h; any = 1; } } }
  let cv = null;
  if (any) { cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d'), img = g.createImageData(W, W), d = img.data;
    for (let q = 0; q < W * W; q++) { const h = top[q]; if (!h) continue; const k = Math.min(1, h / 40), e = q * 4; /* low = slate, tall = pale */
      d[e] = 70 + 120 * k; d[e + 1] = 86 + 122 * k; d[e + 2] = 100 + 120 * k; d[e + 3] = 200; }
    g.putImageData(img, 0, 0); }
  let w = 0, s = 0; try { w = cityAt(ch.cx, ch.cz) || cityAt(ch.cx - 1, ch.cz); s = segE(ch.cx, ch.cz); } catch (e) {}
  return { cx: ch.cx, cz: ch.cz, x0, z0, cv, w, s }; }
function mapReveal() { let n = 0; for (const [k, ch] of chunks) { if (MAP.tiles.has(k)) continue; MAP.tiles.set(k, mapTile(ch)); if (++n >= 2) break; } /* 2 a frame at most */
  if (MAP.tiles.size > MAP.keep) { const p = player.pos, cs = CH.size, far = [...MAP.tiles.entries()].sort((a, b) => Math.hypot(b[1].x0 - p.x, b[1].z0 - p.z) - Math.hypot(a[1].x0 - p.x, a[1].z0 - p.z));
    for (let i = 0; i < MAP.tiles.size - MAP.keep + 50 && i < far.length; i++) MAP.tiles.delete(far[i][0]); void cs; } }
/* a shot fired: a ring on the map that grows and fades */
function mapPing(p, col) { if (!p || !MAP.on) return; if (MAP.mini) { const d = mapPill.lastChild; d.style.background = col || MAP.col.ping; d.style.opacity = '1'; clearTimeout(MAP.pT); MAP.pT = setTimeout(() => d.style.opacity = '0', 700); } if (MAP.pings.length > 40) MAP.pings.shift(); MAP.pings.push({ x: p.x, z: p.z, t: performance.now(), col: col || MAP.col.ping }); }
function mapPeerCol(id) { if (NET.match && NET.match.teams) return netTeamCol(id); return MAP.col.ffa; }
function mapStep(dt) { const show = MAP.on && model && !selecting; const c = MAP.el || (show ? mapEl() : null); if (!c) return;
  if (typeof THUD !== 'undefined' && thudOwns()) { /* (778) his top HUD places + shows it (thudApply); closed = hidden; a hidden HUD (selecting) = hidden */ const want = show && THUD.open ? 'block' : 'none'; if (c.style.display !== want) c.style.setProperty('display', want, 'important'); if (want === 'none') return; }
  const pw = show && MAP.mini ? 'flex' : 'none'; if (mapPill.style.display !== pw) mapPill.style.display = pw;
  if (!show) { if (c.style.display !== 'none') c.style.display = 'none'; return; }
  if (c.style.display === 'none') { c.style.display = 'block'; mapSize(); if (MAP.mini) { c.style.transform = 'scale(.25)'; c.style.opacity = '0'; c.style.visibility = 'hidden'; } }
  if (MAP.frame) { const fd = MAP.frameOK && !MAP.mini && MAP.shape === 'quarter' ? 'block' : 'none'; if (MAP.frame.style.display !== fd) MAP.frame.style.display = fd; }
  if (MAP.mini) { c.style.pointerEvents = 'none'; return; } c.style.pointerEvents = 'auto';
  mapReveal(); const now = performance.now(); if (now - MAP.bT > 400) { MAP.bT = now; mapBaseScan(); }
  if (now - MAP.posT > 500) { MAP.posT = now; mapPlace(); if (Math.min(2, window.devicePixelRatio || 1) !== MAP.dpr) mapSize(); }
  MAP.t += dt; if (MAP.t < 1 / MAP.hz) return; MAP.t = 0; mapDraw(now); }

// ---------------------------------------------------------------- BASE MARKERS (his: "put beacons on the map so you can see where their BASES are, so
// you know what to go blow up"). Every enemy base (pipe base, walker base, flyer base) as a square in its KIND COLOUR (HVK: flyer magenta, wasp
// yellow, walker green), its generators as small dots; a blown base = a dim X, a dead generator a small dim x. Not a full spoiler: a base is
// DETECTED once she has been within MAP.det m of it, then remembered (also after its chunk unloads). On the minimap a live base off the map clamps
// to the rim as a small arrow in its colour.
MAP.bases = new Map(); MAP.det = 120; MAP.bT = 0; const MAPKC = {};
function mapKindCol(kind) { if (MAPKC[kind]) return MAPKC[kind]; let rgb = null; try { const K = HVK[kind]; rgb = K && K.rgb; } catch (e) {} rgb = rgb || [2.6, .6, 1.9];
  const m = Math.max(...rgb) || 1; return MAPKC[kind] = 'rgb(' + rgb.map(v => Math.round(255 * Math.min(1, v / m))).join(',') + ')'; }
function mapBaseScan() { let L; try { L = HIVE.live; } catch (e) { return; } if (!L) return; const P = player.pos;
  for (const S of L) { const id = S.D && S.D.id; if (id == null || !S.c) continue; let B = MAP.bases.get(id);
    if (!B) { if (Math.hypot(S.c.x - P.x, S.c.z - P.z) > MAP.det) continue; B = { id, kind: S.D.kind || 'flyer', gen: [] }; MAP.bases.set(id, B); }
    B.x = S.c.x; B.z = S.c.z; B.base = !!(S.B || S.style); B.blown = !!S.blown;
    B.gen = (S.hubs || []).map(H => ({ x: H.g.position.x, z: H.g.position.z, alive: !!H.alive, kind: H.kind || B.kind })); } }
/* draws the bases (+ the waypoint) with a world->screen map; Rp > 0 = clamp live bases to a rim of radius Rp round (Cx, Cy); sc = icon scale */
function mapMarks(g, sx, sy, Cx, Cy, Rp, sc) {
  const X = (x, z) => sx(x, z), Y = (x, z) => sy(x, z);
  for (const B of MAP.bases.values()) { const col = mapKindCol(B.kind);
    for (const H of B.gen) { const hx = X(H.x, H.z), hy = Y(H.x, H.z); if (Rp && Math.hypot(hx - Cx, hy - Cy) > Rp - 3) continue; const hc = mapKindCol(H.kind);
      if (H.alive) { g.beginPath(); g.arc(hx, hy, 2.6 * sc, 0, 6.2832); g.fillStyle = hc; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.75)'; g.stroke(); }
      else { g.globalAlpha = .4; g.strokeStyle = hc; g.lineWidth = 1.2; const r = 2 * sc; g.beginPath(); g.moveTo(hx - r, hy - r); g.lineTo(hx + r, hy + r); g.moveTo(hx + r, hy - r); g.lineTo(hx - r, hy + r); g.stroke(); g.globalAlpha = 1; } }
    if (!B.base) continue; let bx = X(B.x, B.z), by = Y(B.x, B.z);
    if (B.blown) { if (Rp && Math.hypot(bx - Cx, by - Cy) > Rp - 4) continue; const r = 4 * sc; g.globalAlpha = .45; g.strokeStyle = col; g.lineWidth = 2;
      g.beginPath(); g.moveTo(bx - r, by - r); g.lineTo(bx + r, by + r); g.moveTo(bx + r, by - r); g.lineTo(bx - r, by + r); g.stroke(); g.globalAlpha = 1; continue; }
    const dx = bx - Cx, dy = by - Cy, L = Math.hypot(dx, dy), M = Rp - 7;
    if (Rp && L > M) { const ux = dx / L, uy = dy / L, px = Cx + ux * M, py = Cy + uy * M; /* off the map: a small arrow on the rim */
      g.beginPath(); g.moveTo(px + ux * 5, py + uy * 5); g.lineTo(px - uy * 4 - ux * 2, py + ux * 4 - uy * 2); g.lineTo(px + uy * 4 - ux * 2, py - ux * 4 - uy * 2); g.closePath();
      g.fillStyle = col; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); continue; }
    if (B.kind === 'rubik' || B.kind === 'gcube') { const r = 7 * sc, q = 2 * r / 3, C = B.kind === 'gcube' ? ['#36f4ff', '#ff3ab0', '#c070ff', '#36f4ff', '#ff3ab0', '#4ff0e0'] : ['#ff2448', '#2b72ff', '#ffd21a', '#22e86a', '#eef3ff', '#ff7514']; /* (879 fix) the orbit cubes too, in their own neon */ /* (05n) THE RUBIK CUBE: a bigger 3 x 3 colour icon -- it reads at a glance */
      g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(bx - r - 1.5, by - r - 1.5, 2 * r + 3, 2 * r + 3); for (let i = 0; i < 9; i++) { g.fillStyle = C[(i * 4 + 1) % 6]; g.fillRect(bx - r + (i % 3) * q + .6, by - r + Math.floor(i / 3) * q + .6, q - 1.2, q - 1.2); }
      g.lineWidth = 1.5; g.strokeStyle = '#ffd21a'; g.strokeRect(bx - r - 1.5, by - r - 1.5, 2 * r + 3, 2 * r + 3); continue; }
    const r = 4.2 * sc; g.fillStyle = col; g.fillRect(bx - r, by - r, 2 * r, 2 * r); g.lineWidth = 1.2; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeRect(bx - r, by - r, 2 * r, 2 * r);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(bx - r * .35, by - r * .35, r * .7, r * .7); }
  if (typeof mapWpMark === 'function') mapWpMark(g, X, Y, Cx, Cy, Rp, sc); }
function mapDraw(now) { const g = MAP.cx, d = MAP.dpr, S = MAP.size, RC = !!MAP.rect, Q = MAP.shape === 'quarter' && !RC, H = MAP.h || S, FM = Q && MAP.maskOK, Rp = Q ? S * .44 : RC ? Math.min(S, H) * .62 : S / 2, Cx = Q ? S * (FM ? MAP.fr.cx : .58) : S / 2, Cy = Q ? H * (FM ? MAP.fr.cy : .42) : RC ? H * .55 : S / 2, k = (Rp - 3) / MAP.R, P = player.pos, cY = Math.cos(camYaw), sY = Math.sin(camYaw);
  // world (x, z) -> screen: forward (camF) up, camR right
  const a = -cY * k, b = -sY * k, cc = sY * k, dd = -cY * k, e = Cx - (a * P.x + cc * P.z), f = Cy - (b * P.x + dd * P.z);
  const sx = (x, z) => a * x + cc * z + e, sy = (x, z) => b * x + dd * z + f;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, S, H);
  const shape = () => { g.beginPath(); if (Q) { const r = MAP.qr, r2 = MAP.qr2, R = S - 1, dl = r2 / R; // (568) the two arc ends rounded too (MAP.qr2)
    g.moveTo(1 + r2, 1); g.lineTo(S - r, 1); g.arcTo(S - 1, 1, S - 1, r, r - 1); g.lineTo(S - 1, S - 1 - r2);
    g.quadraticCurveTo(S - 1, S - 1, S - R * Math.sin(dl), R * Math.cos(dl)); g.arc(S, 0, R, Math.PI / 2 + dl, Math.PI - dl); g.quadraticCurveTo(1, 1, 1 + r2, 1); g.closePath(); } else if (RC) g.rect(0, 0, S, H); else g.arc(Rp, Rp, Rp - 1, 0, 6.2832); };
  g.save(); if (FM) { g.beginPath(); g.rect(0, 0, S, H); } else shape(); g.fillStyle = MAP.col.bg; g.fill(); g.clip();
  // the revealed world, in world units
  g.setTransform(a * d, b * d, cc * d, dd * d, e * d, f * d); const cs = CH.size, reach = MAP.R * 1.5 + cs, rd = GRID.road, wk = GRID.road + GRID.side * 2;
  for (const T of MAP.tiles.values()) { const mx = T.x0 + cs / 2, mz = T.z0 + cs / 2; if (Math.abs(mx - P.x) > reach || Math.abs(mz - P.z) > reach) continue;
    if (T.w) { g.fillStyle = MAP.col.walk; g.fillRect(T.x0 - wk / 2, T.z0, wk, cs); g.fillStyle = MAP.col.road; g.fillRect(T.x0 - rd / 2, T.z0, rd, cs); }
    if (T.s) { g.fillStyle = MAP.col.walk; g.fillRect(T.x0, T.z0 - wk / 2, cs, wk); g.fillStyle = MAP.col.road; g.fillRect(T.x0, T.z0 - rd / 2, cs, rd); } }
  for (const T of MAP.tiles.values()) { if (!T.cv) continue; const mx = T.x0 + cs / 2, mz = T.z0 + cs / 2; if (Math.abs(mx - P.x) > reach || Math.abs(mz - P.z) > reach) continue; g.drawImage(T.cv, T.x0, T.z0, cs, cs); }
  try { secMapFill(g); } catch (er) {} /* (9xx) the SECTOR BEACONS (05o): armed domes filled pink, READY ones ringed */
  g.setTransform(d, 0, 0, d, 0, 0);
  // fire pings: a ring growing out of the shooter for 1.2 s
  for (let i = MAP.pings.length - 1; i >= 0; i--) { const q = MAP.pings[i], u = (now - q.t) / 1200; if (u >= 1) { MAP.pings.splice(i, 1); continue; }
    const X = sx(q.x, q.z), Y = sy(q.x, q.z); g.globalAlpha = (1 - u) * .9; g.strokeStyle = q.col; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, 2.5 + u * 9, 0, 6.2832); g.stroke(); }
  g.globalAlpha = 1;
  const dot = (x, z, col, r, rim) => { let X = sx(x, z) - Cx, Y = sy(x, z) - Cy; const L = Math.hypot(X, Y), M = Rp - r - 2; let out = 0; if (L > M) { X *= M / L; Y *= M / L; out = 1; }
    g.beginPath(); g.arc(X + Cx, Y + Cy, out ? r * .8 : r, 0, 6.2832); g.fillStyle = col; g.globalAlpha = out ? .6 : 1; g.fill(); if (rim) { g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke(); } g.globalAlpha = 1; };
  if (MAP.en) for (const G of golems) { if (!G.alive || !G.pos) continue; if (Math.abs(G.pos.x - P.x) > MAP.R * 1.2 || Math.abs(G.pos.z - P.z) > MAP.R * 1.2) continue; dot(G.pos.x, G.pos.z, MAP.col.en, 1.8, 0); }
  try { drnMapDraw(g, sx, sy, Cx, Cy, Rp, now); } catch (er) {} /* (1029) the RADAR DRONE's reveal (12c) */
  mapMarks(g, sx, sy, Cx, Cy, Rp, 1); try { gbMapMarks(g, sx, sy, Cx, Cy, Rp, 1); } catch (e) {} /* GUN BEACONS (05k) */
  try { for (const B of BOT.list) { if (B.down || !B.pos || (B.root && !B.root.visible) || !mapeShow(B, botHostile(BOT.you, B))) continue; dot(B.pos.x, B.pos.z, botHostile(BOT.you, B) ? MAP.col.foe : '#5affe0', 3, 1); } } catch (er) {}
  if (NET.on) for (const id in NET.peers) { const Q = NET.peers[id], dn = beaconDown(Q); if (!Q.model || ((!Q.model.visible || Q.down || Q.dn) && !dn) || !mapeShow(Q, NET.vs && !netMate(id))) continue; const M = Q.model.position; dot(M.x, M.z, dn ? '#ff3a4a' : mapPeerCol(id), 3.4, 1); }
  // you: an arrow along your body's facing
  { const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), ux = a * fx + cc * fz, uy = b * fx + dd * fz, L = Math.hypot(ux, uy) || 1, X = ux / L, Y = uy / L;
    g.beginPath(); g.moveTo(Cx + X * 6, Cy + Y * 6); g.lineTo(Cx - X * 4 - Y * 4, Cy - Y * 4 + X * 4); g.lineTo(Cx - X * 2, Cy - Y * 2); g.lineTo(Cx - X * 4 + Y * 4, Cy - Y * 4 - X * 4); g.closePath();
    g.fillStyle = NET.on && NET.match && NET.match.teams ? netTeamCol(NET.myId) : MAP.col.me; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); }
  g.restore(); if (FM) { g.globalCompositeOperation = 'destination-in'; g.drawImage(MAP.mask, 0, 0, S, H); g.globalCompositeOperation = 'source-over'; } /* his frame's opening */ else if (!RC) { shape(); g.lineWidth = 1.2; g.strokeStyle = MAP.col.rim; g.stroke(); } }
{ const b = document.createElement('button'); const lbl = () => b.textContent = 'MAP SHAPE ' + MAP.shape.toUpperCase() + ' (tap = switch)'; lbl(); // (564)
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.shape = MAP.shape === 'quarter' ? 'round' : 'quarter'; try { localStorage.setItem('santa.mapshape', MAP.shape); } catch (er) {} if (MAP.el) mapSize(); lbl(); }); perfRow('ONLINE', b); }

// ---------------------------------------------------------------- WAYPOINT BEACONS (his, after the map: "a partner marker in the world: a tall thin
// light beam over the partner, plus an edge-of-screen arrow when they're off-screen, with the distance. Tasteful: no glow balls"). For every
// partner -- co-op: every other player; team modes: your team-mates; FFA / 1v1: nobody: a hair-thin beam rising from them in their colour, brightest
// at the body and fading out ~30 m up, fading away entirely when they are close (< BEACON.near m) so it never sits in a fight. Off-screen (or
// behind you): a small chevron on the screen's edge pointing at them, with the distance. Perf panel ONLINE: BEACONS ON / OFF (santa.beacons).
const BEACON = { on: (() => { try { return localStorage.getItem('santa.beacons') !== '0'; } catch (e) { return true; } })(),
  h: 32, r: .07, near: 7, far: 16, edge: 26, L: new Map(), geo: null, v: new THREE.Vector3() };
function beaconMake(col) { if (!BEACON.geo) { BEACON.geo = new THREE.CylinderGeometry(BEACON.r, BEACON.r * .4, BEACON.h, 6, 1, true); BEACON.geo.translate(0, BEACON.h / 2, 0); }
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(facH(col)) }, a: { value: 0 } },
    vertexShader: 'varying float vy; void main(){ vy = position.y / ' + BEACON.h.toFixed(1) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float a; varying float vy; void main(){ float f = (1.0 - smoothstep(0.0, 1.0, vy)) * smoothstep(0.0, 0.04, vy); gl_FragColor = vec4(col * f * a, 1.0); }' });
  if (col === MAP.wpCol) mat.userData.facBase = col;   /* (FACTION, 03d) the waypoint re-tints live; team beacons keep their team colour */
  const m = new THREE.Mesh(BEACON.geo, mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;font:800 10px/1 ui-monospace,monospace;text-align:center;text-shadow:0 0 3px #000,0 0 2px #000;';
  el.innerHTML = '<div style="width:0;height:0;margin:0 auto 2px;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:11px solid currentColor;filter:drop-shadow(0 0 2px rgba(0,0,0,.9))"></div><span></span>';
  document.body.appendChild(el); return { m, el, ar: el.firstChild, tx: el.lastChild, col }; }
function beaconDrop(id) { const B = BEACON.L.get(id); if (!B) return; scene.remove(B.m); B.m.material.dispose(); B.el.remove(); BEACON.L.delete(id); }
// (CO-OP step 6, docs/COOP.md 4.2) the edge arrows sit INSIDE the SAFE AREA (a notch or the home bar, either landscape way, never covers one): the insets are
// read from a hidden probe (env(safe-area-inset-*)) on a resize / turn. A DOWNED teammate (co-op: `cd` in their pose, step 7) keeps their arrow and dot, flashing red.
function beaconSafe() { let P = BEACON.probe; if (!P) { P = BEACON.probe = document.createElement('div'); P.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(P); }
  const k = innerWidth + 'x' + innerHeight; if (BEACON.safeK !== k) { BEACON.safeK = k; const c = getComputedStyle(P); BEACON.safe = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(v => parseFloat(v) || 0); } return BEACON.safe; }
// (J, Colin: "the minimap shows where everyone is") MAP ENEMIES: ALL (every hostile hero on the map: the debug default he tests with) / REAL (a hostile hero -- a bot,
// a versus player -- shows only for MAPE.fire s after it FIRES, or while a RADAR is on: JAX.radarReveal(seconds, teamOrAll) -- the hook for the radar drone).
// Allies always show; the PvE enemies keep their own switch (MAP.en). Perf ONLINE: MAP ENEMIES.
const MAPE = { mode: (() => { try { return localStorage.getItem('santa.mapen') === 'real' ? 'real' : 'all'; } catch (e) { return 'all'; } })(), fire: 1.6, radarUntil: 0, radarWho: 'all' };
function mapeShow(ref, hostile) { if (!hostile || MAPE.mode === 'all') return true; const now = performance.now(); if (now < MAPE.radarUntil && (MAPE.radarWho === 'all' || MAPE.radarWho == null || (typeof netTeam === 'function' && MAPE.radarWho === netTeam(NET.myId)))) return true; return now < (ref.mapRevT || 0); }
function mapeFired(ref) { if (ref) ref.mapRevT = performance.now() + MAPE.fire * 1000; }
function radarReveal(seconds = 5, who = 'all') { MAPE.radarUntil = performance.now() + Math.max(0, seconds) * 1000; MAPE.radarWho = who; return true; }
setTimeout(() => { if (window.JAX) window.JAX.radarReveal = radarReveal; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MAP ENEMIES: ' + (MAPE.mode === 'all' ? 'ALL (debug)' : 'REAL (only when they fire / radar)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAPE.mode = MAPE.mode === 'all' ? 'real' : 'all'; lb(); try { localStorage.setItem('santa.mapen', MAPE.mode); } catch (er) {} }); perfRow('ONLINE', b); }, 0);
function beaconDown(Q) { return !NET.vs && !!Q.cd; } /* (step 7) `cd` = their co-op DOWNED flag (the pose stream) */
function beaconWho(id) { if (String(id).includes(':b')) return false; return NET.vs ? netMate(id) : true; }
function beaconStep() { const live = new Set();
  if (BEACON.on && NET.on && model && !selecting) for (const id in NET.peers) { const Q = NET.peers[id]; if (!Q.model || ((Q.down || Q.dn) && !beaconDown(Q)) || !beaconWho(id)) continue;
    const dn = beaconDown(Q), col = dn ? '#ff3a4a' : netTeamCol(id); let B = BEACON.L.get(id); if (B && B.col !== col) { beaconDrop(id); B = null; } if (!B) { B = beaconMake(col); BEACON.L.set(id, B); }
    live.add(id); const M = Q.model.position, d = Math.hypot(M.x - player.pos.x, M.y - player.pos.y, M.z - player.pos.z);
    B.m.position.set(M.x, M.y + 1.9, M.z); B.m.visible = Q.model.visible || dn; B.m.material.uniforms.a.value = clamp((d - BEACON.near) / (BEACON.far - BEACON.near), 0, 1) * .85;
    // the edge arrow: only when off-screen
    const v = BEACON.v.set(M.x, M.y + 1.1, M.z).project(camera), behind = v.z > 1, W = innerWidth, H = innerHeight;
    if (!behind && Math.abs(v.x) < .96 && Math.abs(v.y) < .92) { B.el.style.display = 'none'; continue; }
    let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const L = Math.hypot(x, y) || 1; x /= L; y /= L;
    const [sT, sR, sB, sL] = beaconSafe(), cx = (sL + W - sR) / 2, cy = (sT + H - sB) / 2;     /* the safe area's own centre + half sizes */
    const ex = (W - sL - sR) / 2 - BEACON.edge, ey = (H - sT - sB) / 2 - BEACON.edge - 10, k = Math.min(Math.abs(x) > 1e-4 ? ex / Math.abs(x) : 1e9, Math.abs(y) > 1e-4 ? ey / Math.abs(y) : 1e9);
    const px = cx + x * k, py = cy - y * k, ang = Math.atan2(x, y);
    B.el.style.display = 'block'; B.el.style.color = col; B.el.style.opacity = dn ? (performance.now() % 600 < 300 ? 1 : .35) : 1; B.el.style.transform = 'translate(' + Math.round(px - 14) + 'px,' + Math.round(py - 12) + 'px)'; B.el.style.width = '28px';
    B.ar.style.transform = 'rotate(' + ang.toFixed(3) + 'rad)'; B.tx.textContent = Math.round(d) + 'm'; }
  for (const id of [...BEACON.L.keys()]) if (!live.has(id)) beaconDrop(id); }

// ---------------------------------------------------------------- THE BIG MAP + THE WAYPOINT (his: "make the map so you can click it to make it
// BIGGER and really look, and PLACE A WAYPOINT, and it shows in-game in 3D, like a hologram, so you can just go to it").
// OPEN: a long press on the minimap, the small expand button on its top edge, M (desktop), the pad's Back / View button. Most of the screen,
// semi-transparent, NORTH-UP (the minimap's view with the camera turned to 0), the same revealed tiles bigger, the bases, her, partners, bots.
// Drag = pan, pinch / wheel = zoom, a TAP = place the ONE waypoint (tap it again = clear). Close: the X, a tap outside, M / Esc / Back again.
// THE WAYPOINT (local; sharing it can come later): a cyan diamond on both maps (the minimap clamps it to the rim), and in the world a hologram: a
// thin light column + a slowly turning ring and a chevron at head height, the distance under it when far, an edge arrow when off-screen. It clears
// when she gets within MAP.wpR m, with a little chime.
MAP.lpMs = 420; MAP.wp = null; MAP.wpR = 4; MAP.wpCol = '#5affe0';
const BIG = { open: 0, el: null, cv: null, g: null, cx: 0, cz: 0, k: 3, ptr: new Map(), pinch: 0, moved: 0, t0: 0, padPrev: false };
function bigEl() { if (BIG.el) return BIG.el; const o = BIG.el = document.createElement('div'); o.id = 'bigmap';
  o.style.cssText = 'position:fixed;inset:0;z-index:40;display:none;background:rgba(2,8,12,.45);touch-action:none;';
  const cv = BIG.cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;left:4%;top:5%;width:92%;height:90%;border-radius:16px;border:1px solid rgba(90,255,224,.45);background:rgba(6,14,20,.74);touch-action:none;';
  const x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'position:absolute;right:calc(4% + 8px);top:calc(5% + 8px);width:40px;height:40px;border-radius:20px;border:1px solid rgba(90,255,224,.6);background:rgba(6,14,20,.8);color:#5affe0;font:800 18px system-ui;z-index:2;';
  const hint = document.createElement('div'); hint.style.cssText = 'position:absolute;left:calc(4% + 14px);bottom:calc(5% + 10px);font:700 11px system-ui;color:rgba(200,255,245,.75);pointer-events:none;text-shadow:0 0 3px #000';
  hint.textContent = 'drag = pan · pinch / wheel = zoom · tap = waypoint (tap it again = clear)';
  o.append(cv, x, hint); document.body.appendChild(o); BIG.g = cv.getContext('2d');
  x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bigClose(); });
  o.addEventListener('pointerdown', e => { if (e.target === o) { e.preventDefault(); bigClose(); } }); /* a tap outside the map */
  cv.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cv.setPointerCapture(e.pointerId); BIG.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (BIG.ptr.size === 1) { BIG.moved = 0; BIG.t0 = performance.now(); BIG.sx = e.clientX; BIG.sy = e.clientY; } BIG.pinch = BIG.ptr.size >= 2 ? bigSpan() : 0; });
  cv.addEventListener('pointermove', e => { const q = BIG.ptr.get(e.pointerId); if (!q) return; e.preventDefault();
    if (BIG.ptr.size >= 2) { q.x = e.clientX; q.y = e.clientY; const sp = bigSpan(); if (BIG.pinch > 0 && sp > 0) bigZoom(sp / BIG.pinch); BIG.pinch = sp; BIG.moved = 1; return; }
    const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; if (Math.hypot(e.clientX - BIG.sx, e.clientY - BIG.sy) > 8) BIG.moved = 1;
    BIG.cx += dx / BIG.k; BIG.cz += dy / BIG.k; /* screen x = -k (x - cx): drag right -> the world moves right */ });
  const up = e => { const had = BIG.ptr.delete(e.pointerId); if (!had) return; e.preventDefault(); if (BIG.ptr.size === 0 && !BIG.moved && performance.now() - BIG.t0 < 450) bigTap(e); BIG.pinch = BIG.ptr.size >= 2 ? bigSpan() : 0; if (BIG.ptr.size) BIG.moved = 1; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { BIG.ptr.delete(e.pointerId); BIG.moved = 1; });
  cv.addEventListener('wheel', e => { e.preventDefault(); bigZoom(Math.exp(-e.deltaY * .0015)); }, { passive: false });
  return o; }
function bigSpan() { const v = [...BIG.ptr.values()]; return v.length < 2 ? 0 : Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y); }
function bigZoom(f) { BIG.k = clamp(BIG.k * f, .6, 14); }
/* screen (css px, relative to the canvas) <-> world (north-up: +z up, -x right, as the minimap with the camera at 0) */
function bigW2S(x, z) { const r = BIG.cv.getBoundingClientRect(); return [r.width / 2 - (x - BIG.cx) * BIG.k, r.height / 2 - (z - BIG.cz) * BIG.k]; }
function bigS2W(px, py) { const r = BIG.cv.getBoundingClientRect(); return [BIG.cx - (px - r.width / 2) / BIG.k, BIG.cz - (py - r.height / 2) / BIG.k]; }
function bigTap(e) { const r = BIG.cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  if (MAP.wp) { const [wx, wy] = bigW2S(MAP.wp.x, MAP.wp.z); if (Math.hypot(wx - px, wy - py) < 22) { wpSet(null); return; } }
  const [x, z] = bigS2W(px, py); wpSet({ x, z }); }
function bigOpen() { if (selecting || !model) return; bigEl(); BIG.open = 1; BIG.el.style.display = 'block'; BIG.cx = player.pos.x; BIG.cz = player.pos.z;
  const r = BIG.cv.getBoundingClientRect(); BIG.k = clamp(Math.min(r.width, r.height) / 200, .8, 6); /* ~200 m across */ bigDraw(); try { sfxSet('ui', .4, 1.1, 1.2); } catch (e) {} }
function bigClose() { if (!BIG.open) return; BIG.open = 0; BIG.ptr.clear(); if (BIG.el) BIG.el.style.display = 'none'; try { sfxSet('ui', .35, .9, 1); } catch (e) {} }
function bigToggle() { if (BIG.open) bigClose(); else bigOpen(); }
function bigDraw() { const cv = BIG.cv, g = BIG.g, r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const k = BIG.k, e = r.width / 2 + BIG.cx * k, f = r.height / 2 + BIG.cz * k, sx = (x, z) => -k * x + e, sy = (x, z) => -k * z + f;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, r.width, r.height);
  g.setTransform(-k * d, 0, 0, -k * d, e * d, f * d); const cs = CH.size, rd = GRID.road, wk = GRID.road + GRID.side * 2, hx = r.width / 2 / k + cs, hz = r.height / 2 / k + cs;
  const vis = T => Math.abs(T.x0 + cs / 2 - BIG.cx) < hx && Math.abs(T.z0 + cs / 2 - BIG.cz) < hz;
  for (const T of MAP.tiles.values()) { if (!vis(T)) continue; if (T.w) { g.fillStyle = MAP.col.walk; g.fillRect(T.x0 - wk / 2, T.z0, wk, cs); g.fillStyle = MAP.col.road; g.fillRect(T.x0 - rd / 2, T.z0, rd, cs); }
    if (T.s) { g.fillStyle = MAP.col.walk; g.fillRect(T.x0, T.z0 - wk / 2, cs, wk); g.fillStyle = MAP.col.road; g.fillRect(T.x0, T.z0 - rd / 2, cs, rd); } }
  for (const T of MAP.tiles.values()) if (T.cv && vis(T)) g.drawImage(T.cv, T.x0, T.z0, cs, cs);
  g.setTransform(d, 0, 0, d, 0, 0); const sc = 1.5;
  mapMarks(g, sx, sy, 0, 0, 0, sc); try { gbMapMarks(g, sx, sy, 0, 0, 0, sc); } catch (e) {} /* GUN BEACONS (05k) */
  const dot = (x, z, col, rr) => { g.beginPath(); g.arc(sx(x, z), sy(x, z), rr, 0, 6.2832); g.fillStyle = col; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(0,0,0,.75)'; g.stroke(); };
  if (MAP.en) for (const G of golems) if (G.alive && G.pos) dot(G.pos.x, G.pos.z, MAP.col.en, 2.4);
  try { for (const B of BOT.list) if (!B.down && B.pos && !(B.root && !B.root.visible) && mapeShow(B, botHostile(BOT.you, B))) dot(B.pos.x, B.pos.z, botHostile(BOT.you, B) ? MAP.col.foe : '#5affe0', 4.5); } catch (er) {}
  if (NET.on) for (const id in NET.peers) { const Q = NET.peers[id], dn = beaconDown(Q); if (!Q.model || ((!Q.model.visible || Q.down || Q.dn) && !dn) || !mapeShow(Q, NET.vs && !netMate(id))) continue; const M = Q.model.position; dot(M.x, M.z, dn ? '#ff3a4a' : mapPeerCol(id), 5); }
  { const P = player.pos, X0 = sx(P.x, P.z), Y0 = sy(P.x, P.z), fx = -Math.sin(player.yaw), fy = -Math.cos(player.yaw); /* her facing on the north-up map */
    g.beginPath(); g.moveTo(X0 + fx * 10, Y0 + fy * 10); g.lineTo(X0 - fx * 6 - fy * 6, Y0 - fy * 6 + fx * 6); g.lineTo(X0 - fx * 3, Y0 - fy * 3); g.lineTo(X0 - fx * 6 + fy * 6, Y0 - fy * 6 - fx * 6); g.closePath();
    g.fillStyle = NET.on && NET.match && NET.match.teams ? netTeamCol(NET.myId) : MAP.col.me; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(0,0,0,.85)'; g.stroke(); }
  g.fillStyle = 'rgba(200,255,245,.8)'; g.font = '800 11px system-ui'; g.textAlign = 'left'; g.fillText(Math.round(r.width / k) + ' m across', 14, 22); }
/* the waypoint's mark on a map (called from mapMarks): a cyan diamond; on the minimap clamped to the rim */
function mapWpMark(g, X, Y, Cx, Cy, Rp, sc) { const W = MAP.wp; if (!W) return; let x = X(W.x, W.z), y = Y(W.x, W.z), out = 0;
  if (Rp) { const dx = x - Cx, dy = y - Cy, L = Math.hypot(dx, dy), M = Rp - 7; if (L > M) { x = Cx + dx / L * M; y = Cy + dy / L * M; out = 1; } }
  const r = (out ? 3.6 : 4.8) * sc; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
  g.fillStyle = facH(MAP.wpCol); g.globalAlpha = out ? .75 : 1; g.fill(); g.globalAlpha = 1; g.lineWidth = 1.2; g.strokeStyle = 'rgba(0,0,0,.85)'; g.stroke(); }
// the 3D hologram
const WPH = { B: null, ring: null, chev: null, y: 0 };
function wpHolo() { if (WPH.B) return; WPH.B = beaconMake(MAP.wpCol); const c = new THREE.Color(facH(MAP.wpCol)).multiplyScalar(1.6);
  const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  WPH.ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .025, 6, 40), mat); WPH.ring.rotation.x = Math.PI / 2;
  const sh = new THREE.Shape(); sh.moveTo(-.34, .22); sh.lineTo(0, -.16); sh.lineTo(.34, .22); sh.lineTo(.34, .08); sh.lineTo(0, -.3); sh.lineTo(-.34, .08); sh.closePath();
  WPH.chev = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); for (const m of [WPH.ring, WPH.chev]) { m.frustumCulled = false; m.renderOrder = 5; scene.add(m); } }
function wpDrop() { if (!WPH.B) return; scene.remove(WPH.B.m); WPH.B.m.material.dispose(); WPH.B.el.remove(); for (const m of [WPH.ring, WPH.chev]) { scene.remove(m); m.geometry.dispose(); } WPH.ring.material.dispose(); WPH.B = WPH.ring = WPH.chev = null; }
function wpSet(w) { MAP.wp = w; if (!w) { wpDrop(); try { sfxSet('ui', .3, .8, .9); } catch (e) {} return; }
  let y = 0; try { y = Math.max(0, staticTopAt(w.x, w.z)); } catch (e) {} w.y = y; try { sfxBeep(660, .18); } catch (e) {} }
/* an edge arrow for a 3D mark (the 561 partner-beacon code): off-screen -> on the edge pointing at it; on-screen + far -> just the distance under it */
function beaconEdge(B, x, y, z, d, col, label) { const v = BEACON.v.set(x, y, z).project(camera), behind = v.z > 1, W = innerWidth, H = innerHeight;
  if (!behind && Math.abs(v.x) < .96 && Math.abs(v.y) < .92) { if (!label) { B.el.style.display = 'none'; return; }
    B.el.style.display = 'block'; B.el.style.color = col; B.ar.style.display = 'none'; B.el.style.width = '40px'; B.el.style.transform = 'translate(' + Math.round((v.x + 1) / 2 * W - 20) + 'px,' + Math.round((1 - v.y) / 2 * H + 10) + 'px)'; B.tx.textContent = label; return; }
  B.ar.style.display = ''; let px = v.x, py = v.y; if (behind) { px = -px; py = -py; } const L = Math.hypot(px, py) || 1; px /= L; py /= L;
  const ex = W / 2 - BEACON.edge, ey = H / 2 - BEACON.edge - 10, k = Math.min(Math.abs(px) > 1e-4 ? ex / Math.abs(px) : 1e9, Math.abs(py) > 1e-4 ? ey / Math.abs(py) : 1e9);
  B.el.style.display = 'block'; B.el.style.color = col; B.el.style.width = '28px'; B.el.style.transform = 'translate(' + Math.round(W / 2 + px * k - 14) + 'px,' + Math.round(H / 2 - py * k - 12) + 'px)';
  B.ar.style.transform = 'rotate(' + Math.atan2(px, py).toFixed(3) + 'rad)'; B.tx.textContent = Math.round(d) + 'm'; }
function wpStep(dt) { const W = MAP.wp; if (!W || selecting || !model) { if (WPH.B && (!W || selecting)) { WPH.B.el.style.display = 'none'; } if (!W) wpDrop(); return; }
  wpHolo(); const P = player.pos, dh = Math.hypot(W.x - P.x, W.z - P.z), d = Math.hypot(dh, W.y - P.y), t = performance.now() / 1000;
  if (dh < MAP.wpR) { wpSet(null); try { sfxBeep(880, .22); setTimeout(() => { try { sfxBeep(1320, .2); } catch (e) {} }, 110); } catch (e) {} return; } /* reached: the chime */
  const B = WPH.B; B.m.position.set(W.x, W.y, W.z); B.m.material.uniforms.a.value = clamp((dh - MAP.wpR) / 6, .25, 1) * .9;
  const hy = W.y + 1.7 + Math.sin(t * 2) * .08; WPH.ring.position.set(W.x, hy, W.z); WPH.ring.rotation.z = t * .9; WPH.ring.material.opacity = .55 + .2 * Math.sin(t * 3);
  WPH.chev.position.set(W.x, hy + .55, W.z); WPH.chev.rotation.y = t * 1.2;
  const s = clamp(dh / 25, 1, 3); WPH.ring.scale.setScalar(s); WPH.chev.scale.setScalar(s); /* stays readable far off */
  beaconEdge(B, W.x, hy, W.z, d, facH(MAP.wpCol), dh > 12 ? Math.round(d) + 'm' : ''); }
/* M (desktop), Esc closes; the pad's Back / View (button 8) */
addEventListener('keydown', e => { if (e.repeat || selecting || !model) return; const t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA') return;
  if (e.code === 'KeyM') { e.preventDefault(); bigToggle(); } else if (e.code === 'Escape' && BIG.open) { e.preventDefault(); bigClose(); } });
function bigPad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const p of ps) if (p && p.connected) { g = p; break; } if (!g) { BIG.padPrev = false; return; }
  const b = g.buttons[8], on = !!(b && (b.pressed || b.value > .5)); if (on && !BIG.padPrev && !selecting && model) bigToggle(); BIG.padPrev = on; }
function bigStep(dt) { bigPad(); wpStep(dt); if (BIG.open) { if (selecting) bigClose(); else bigDraw(); } }
/* the small expand button on the minimap's top edge (left end) */
const mapXBtn = document.createElement('button'); mapXBtn.id = 'mapexpand'; mapXBtn.setAttribute('aria-label', 'open the big map');
mapXBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 10V4h6M20 14v6h-6M4 4l6 6M20 20l-6-6" fill="none" stroke="#5affe0" stroke-width="2.2" stroke-linecap="round"/></svg>';
mapXBtn.style.cssText = 'position:fixed;z-index:8;display:none;width:26px;height:26px;padding:0;border-radius:13px;border:1px solid rgba(90,255,224,.55);background:rgba(6,14,20,.7);align-items:center;justify-content:center;touch-action:none;';
document.body.appendChild(mapXBtn); mapXBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bigOpen(); });
function mapXPlace() { const now = performance.now(); if (now - (MAP.xT || 0) < 200) return; MAP.xT = now; const c = MAP.el, show = c && c.style.display !== 'none' && !MAP.mini && MAP.on && !selecting; const want = show ? 'flex' : 'none'; if (mapXBtn.style.display !== want) mapXBtn.style.display = want; if (!show) return;
  const r = c.getBoundingClientRect(); mapXBtn.style.left = Math.round(r.left + 8) + 'px'; mapXBtn.style.top = Math.round(r.top + 8) + 'px'; }
// perf panel ONLINE: the two switches
{ const b = document.createElement('button'), lb = () => b.textContent = 'ONLINE MINIMAP ' + (MAP.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.on = !MAP.on; try { localStorage.setItem('santa.minimap', MAP.on ? '1' : '0'); } catch (er) {} lb(); if (!MAP.on && MAP.el) MAP.el.style.display = 'none'; });
  const b2 = document.createElement('button'), lb2 = () => b2.textContent = 'ONLINE MINIMAP ENEMIES ' + (MAP.en ? 'ON' : 'OFF'); lb2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MAP.en = !MAP.en; try { localStorage.setItem('santa.minimapen', MAP.en ? '1' : '0'); } catch (er) {} lb2(); });
  const b3 = document.createElement('button'), lb3 = () => b3.textContent = 'ONLINE BEACONS ' + (BEACON.on ? 'ON' : 'OFF'); lb3();
  b3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BEACON.on = !BEACON.on; try { localStorage.setItem('santa.beacons', BEACON.on ? '1' : '0'); } catch (er) {} lb3(); });
  perfRow('ONLINE', b); perfRow('ONLINE', b2); perfRow('ONLINE', b3); }
if (window.JAX) Object.assign(window.JAX, { MAP, mapPing, mapDraw, BEACON, mapBaseScan, BIG, bigOpen, bigClose, wpSet, WPH });

// ---------------------------------------------------------------- (778) HIS TOP HUD (his art: images/reference/hud; runtime copies images/ui/hud_*)
// (782) SPLIT (default): his BARS piece top-left (the 04 hudStack with art set bsl SLANT / bsq SQUARE / bst STRIP = minimized) and his MAP FRAME alone
// top-right (hud_wide_map, the live minimap clipped inside; his expand button collapses it to his EXPAND badge, map_expand_btn). Tap the bars anywhere
// but the menu tab = full <-> STRIP (santa.thudmini); the menu tab always opens the menu; tap the map = the big map. COMBINED = the 781 one-frame bar
// (t4o / t4c: bars + MENU + map window or MENU + MAP buttons). Both pieces share one height and scale down together to fit side by side (390 px portrait).
// Remembered: santa.thudmap (default OPEN), santa.thudstyle, santa.thudmini. No CSS filter / shadow (iOS repaint): his art carries its glow.
// Perf DEBUG: TOP HUD NEW / OLD (santa.tophud) and BARS SLANT / SQUARE / STRIP / COMBINED.
const thudLS = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
const thudSS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const THUD = { on: thudLS('santa.tophud', 'new') !== 'old', open: thudLS('santa.thudmap', '1') !== '0', style: thudLS('santa.thudstyle', 'slant'), mini: thudLS('santa.thudmini', '0') === '1', rim: thudLS('santa.thudrim', 'new') === 'old', /* (784) MAP FRAME: NEW / OLD RIM */
  k: +thudLS('santa.thudsize', '.74') || .74, op: +thudLS('santa.thudop', '.7') || .7, /* (785, his: "too big ... add opacity ... the screen still felt bare"): TOP HUD SIZE / OPACITY */
  map: [.6096, .0891, .9707, .9145], hit: { t4o: { menu: [.116, .747, .418, .993], tog: [.623, .084, .699, .307] }, t4c: { menu: [.646, .258, .8465, .858], tog: [.859, .308, .977, .728] },
    bsl: { menu: [.15, .745, .48, .96] }, bsq: { menu: [.25, .765, .64, .97] }, bst: { menu: [.065, .2, .215, .78] } }, els: {},
  far: 848 / 578, fmap: [.100, .102, .919, .893], fexp: [.118, .087, .283, .311], /* the map frame piece: aspect, window, expand button */
  vf: { bsl: .055, bsq: .07, bst: .058 } }; /* the number size per bars art (x the stack width) */
if (!['slant', 'square', 'combined'].includes(THUD.style)) THUD.style = 'slant';
/* (784, his: "what happened to the old rim for the map?") OLD RIM: the split bars stay on the left, the map is the old #mapframe rim (11b's own
   place / fold / expand) in the top-right; THUD then doesn't own the map. COMBINED always owns it (its map lives in the frame). */
function thudOwns() { return THUD.on && !(THUD.rim && THUD.style !== 'combined'); }
function thudRelease() { const c = MAP.el; if (!c || THUD.cssMap0 === undefined) return; if (MAP.rect || THUD.owned) { MAP.rect = null; c.style.cssText = THUD.cssMap0; document.body.appendChild(c);
  MAP.mini = thudLS('santa.mapmini', '0') === '1'; c.style.transform = MAP.mini ? 'scale(.25)' : 'scale(1)'; c.style.opacity = MAP.mini ? '0' : '1'; c.style.visibility = MAP.mini ? 'hidden' : 'visible'; } THUD.owned = false; mapSize(); }
const thudW = document.createElement('div'); thudW.id = 'thudmap'; thudW.style.cssText = 'position:fixed;z-index:6;display:none;pointer-events:none;right:calc(env(safe-area-inset-right) + 6px);top:calc(env(safe-area-inset-top) + 6px)';
const thudWImg = document.createElement('img'); thudWImg.alt = ''; thudWImg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none'; thudW.appendChild(thudWImg);
document.body.appendChild(thudW);
function thudHit(name, fn) { const b = document.createElement('div'); b.className = 'thudhit'; b.style.cssText = 'position:absolute;z-index:3;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(e); }); THUD.els[name] = b; return b; }
function thudPlace(el, r) { Object.assign(el.style, { left: r[0] * 100 + '%', top: r[1] * 100 + '%', width: (r[2] - r[0]) * 100 + '%', height: (r[3] - r[1]) * 100 + '%' }); }
function thudMap(open) { THUD.open = !!open; thudSS('santa.thudmap', open ? '1' : '0'); thudApply(); try { sfxSet('ui', .4, 1.1, 1.2); } catch (e) {} }
function thudMini(on) { THUD.mini = !!on; thudSS('santa.thudmini', on ? '1' : '0'); thudApply(); if (THUD.lbl2) THUD.lbl2(); try { sfxSet('ui', .4, 1.1, 1.2); } catch (e) {} }
function thudApply() { const on = THUD.on, R = document.documentElement.style; document.body.classList.toggle('thud', on); document.body.classList.toggle('thudrim', on && !thudOwns());
  for (const n in THUD.els) THUD.els[n].style.display = on ? '' : 'none';
  if (!on) { thudW.style.display = 'none'; try { HUDART.cur = thudLS('santa.hudart', 'v3'); if (!HUDART.sets[HUDART.cur] || HUDART.sets[HUDART.cur].src) HUDART.cur = 'v3'; hudArtApply(); } catch (e) {}
    R.removeProperty('--stackw'); R.removeProperty('--hudvf'); hudStackImg.style.zIndex = ''; for (const e of [hpEl, powEl, voltsEl]) e.style.zIndex = ''; thudRelease(); try { voltsVal.style.color = '#fff'; } catch (e) {} return; }
  const SPL = THUD.style !== 'combined', k = !SPL ? (THUD.open ? 't4o' : 't4c') : THUD.mini ? 'bst' : THUD.style === 'square' ? 'bsq' : 'bsl', A = HUDART.sets[k];
  HUDART.cur = k; hudArtApply(); try { HPILL.st.stack = 0; hpillTick(true); } catch (e) {}
  /* sizes: SPLIT = one shared height h for the full bars + the map frame, so both fit side by side (scaled down together on a narrow portrait phone) */
  const VW = innerWidth, VH = innerHeight, G = 18; let sw, fh = 0, fw = 0;
  if (SPL) { const full = THUD.style === 'square' ? HUDART.sets.bsq.ar : HUDART.sets.bsl.ar;
    const RIM = !thudOwns(); if (RIM) { if (THUD.cssMap0 === undefined) THUD.cssMap0 = mapEl().style.cssText; thudRelease(); }
    const rimW = RIM ? (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mapw')) || 160) : 0; /* the old rim's width (+10) */
    const big = Math.max(Math.max(1, Math.min(1.6, Math.min(VW, VH) / 420)), document.documentElement.classList.contains('dk') ? 1.6 * (window.DKS || 1) : 0); /* (1599, desktop pass 5) a desktop: x the desktop scale past 1.6 (2.13 at 1920 x 1080; phones unchanged) */ /* (887, his on DESKTOP: 'couldn't see the name of the gun anywhere' -- the whole bar was phone-sized: 96 px on a 900 px screen) up to 1.6x on big screens */
    const h = Math.max(40, Math.min(130 * big * THUD.k, VH * .3 * THUD.k, RIM ? (VW - G - rimW) / full : THUD.open ? (VW - G) / (full + THUD.far) : (VW - G - 60) / full));
    if (THUD.open && !RIM) { fh = Math.round(h); fw = Math.round(h * THUD.far); }
    sw = k === 'bst' ? Math.min(h * .5 * A.ar, VW - G - (RIM ? rimW : THUD.open ? fw : 60)) : h * A.ar; }
  else sw = Math.min(VW * .94, 470 * Math.max(Math.max(1, Math.min(1.6, Math.min(VW, VH) / 420)), document.documentElement.classList.contains('dk') ? 1.6 * (window.DKS || 1) : 0), VH * .95) * THUD.k;
  R.setProperty('--thudop', String(THUD.op));
  R.setProperty('--stackw', Math.round(sw) + 'px');
  hudStackImg.style.zIndex = '1'; for (const e of [hpEl, powEl, voltsEl]) e.style.zIndex = '2'; /* his slots are painted opaque: the values ride on top of the frame */
  R.setProperty('--hudvf', Math.round(sw * (THUD.vf[k] || .042) * 10) / 10 + 'px'); try { voltsVal.style.color = '#ffd84a'; } catch (e) {}
  if (THUD.els.menu.parentNode !== hudStack) { hudStack.appendChild(THUD.els.bars); hudStack.appendChild(THUD.els.menu); hudStack.appendChild(THUD.els.tog); thudW.appendChild(THUD.els.wtog); }
  thudPlace(THUD.els.menu, THUD.hit[k].menu); thudPlace(THUD.els.bars, [0, 0, 1, 1]); THUD.els.bars.style.zIndex = '3'; THUD.els.bars.style.display = SPL ? '' : 'none';
  if (!SPL) thudPlace(THUD.els.tog, THUD.hit[k].tog); THUD.els.tog.style.display = SPL ? 'none' : '';
  if (!thudOwns()) { thudW.style.display = 'none'; thudLitSync(); return; } /* OLD RIM: 11b's own map (mapSize set --mapw / --maph) */
  const c = mapEl(); if (THUD.cssMap0 === undefined) THUD.cssMap0 = c.style.cssText; THUD.owned = true;
  if (SPL) { thudW.style.display = 'block';
    if (THUD.open) { thudW.style.width = fw + 'px'; thudW.style.height = fh + 'px'; thudWImg.src = hudNeu('./images/ui/hud_wide_map.webp') + '?v=' + BUILD; thudPlace(THUD.els.wtog, THUD.fexp); }
    else { const b = 54; fw = b; fh = Math.round(b * 160 / 159); thudW.style.width = fw + 'px'; thudW.style.height = fh + 'px'; thudWImg.src = hudNeu('./images/ui/map_expand_btn.webp') + '?v=' + BUILD; /* his EXPAND badge, camera / goggles size */ thudPlace(THUD.els.wtog, [0, 0, 1, 1]); } }
  else thudW.style.display = 'none';
  if (THUD.open) { const m = SPL ? THUD.fmap : THUD.map, host = SPL ? thudW : hudStack, img = SPL ? thudWImg : hudStackImg;
    const Wd = SPL ? fw : sw, Hd = SPL ? fh : sw / HUDART.sets.t4o.ar;
    MAP.rect = { w: Math.max(40, Math.round(Wd * (m[2] - m[0]))), h: Math.max(30, Math.round(Hd * (m[3] - m[1]))) };
    if (c.parentNode !== host || c.nextSibling !== img) host.insertBefore(c, img);
    c.style.cssText = 'position:absolute;z-index:0;pointer-events:auto;touch-action:none;display:block;visibility:visible;opacity:1;transform:none;transition:none;'
      + `left:${m[0] * 100}%;top:${m[1] * 100}%;clip-path:` + (SPL ? 'polygon(0 0,100% 0,100% 85%,88% 100%,12% 100%,0 85%)' : 'polygon(0 30%,13% 0,100% 0,100% 90%,93% 100%,30% 100%,0 55%)');
    for (const p of ['top', 'right', 'left']) c.style.setProperty(p, p === 'right' ? 'auto' : c.style.getPropertyValue(p), 'important');
    MAP.mini = false; mapSize(); }
  else { c.style.setProperty('display', 'none', 'important'); }
  R.setProperty('--mapw', '10px'); /* the landscape weapon row sits under the right-hand map (split) or under the one frame (combined) */
  R.setProperty('--maph', (SPL ? fh + 6 : Math.round(sw / A.ar)) + 6 + 'px'); /* split: a little air between the map frame and the weapon row / bomb */ thudLitSync(); setTimeout(() => { try { lcolApply(); } catch (e) {} }, 0); }
thudHit('bars', () => thudMini(!THUD.mini)); /* under the menu tab hit: tap the bars = full <-> STRIP */
thudHit('menu', () => { const m = document.getElementById('menu'); if (m) m.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); });
thudHit('tog', () => thudMap(!THUD.open)); thudHit('wtog', () => thudMap(!THUD.open));
setTimeout(() => { thudApply(); addEventListener('resize', () => { if (THUD.on) setTimeout(thudApply, 60); });
  const b = document.createElement('button'), lbl = () => b.textContent = 'TOP HUD: ' + (THUD.on ? 'NEW' : 'OLD'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); THUD.on = !THUD.on; thudSS('santa.tophud', THUD.on ? 'new' : 'old'); thudApply(); lbl(); });
  const ST = ['SLANT', 'SQUARE', 'STRIP', 'COMBINED'], cur = () => THUD.style === 'combined' ? 'COMBINED' : THUD.mini ? 'STRIP' : THUD.style.toUpperCase();
  const b2 = document.createElement('button'), lbl2 = () => b2.textContent = 'BARS: ' + cur(); lbl2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const n = ST[(ST.indexOf(cur()) + 1) % ST.length];
    if (n === 'STRIP') THUD.mini = true; else { THUD.mini = false; THUD.style = n.toLowerCase(); thudSS('santa.thudstyle', THUD.style); } thudSS('santa.thudmini', THUD.mini ? '1' : '0'); thudApply(); lbl2(); });
  const b3 = document.createElement('button'), lbl3 = () => b3.textContent = 'MAP FRAME: ' + (THUD.rim ? 'OLD RIM' : 'NEW'); lbl3();
  b3.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); THUD.rim = !THUD.rim; thudSS('santa.thudrim', THUD.rim ? 'old' : 'new'); thudApply(); lbl3(); });
  const TT = ['white', 'neutral', 'pink'], b4 = document.createElement('button'), lbl4 = () => b4.textContent = 'TOP HUD TINT: ' + HUDNEU.t.toUpperCase(); lbl4();
  b4.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUDNEU.t = TT[(TT.indexOf(HUDNEU.t) + 1) % 3]; thudSS('santa.thudtint', HUDNEU.t); thudApply(); lbl4(); });
  const b5 = document.createElement('button'), lbl5 = () => b5.textContent = 'HUD PULSES: ' + (LIT.on ? 'ON' : 'OFF'); lbl5();
  b5.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LIT.on = !LIT.on; thudSS('santa.hudpulse', LIT.on ? 'on' : 'off'); if (LIT.on) hudPulse('powerup'); lbl5(); });
  const sl = (n, key, lo, hi, ls) => { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = .02; i.value = THUD[key]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + (+THUD[key]).toFixed(2); lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { THUD[key] = +i.value; lb(); thudSS(ls, String(THUD[key])); if (key === 'op') document.documentElement.style.setProperty('--thudop', String(THUD.op)); else thudApply(); }); r.append(t, i); return r; };
  try { perfRow('DEBUG', b); perfRow('DEBUG', b2); perfRow('DEBUG', b3); perfRow('DEBUG', b4); perfRow('DEBUG', b5); perfRow('DEBUG', sl('TOP HUD SIZE', 'k', .6, 1.2, 'santa.thudsize')); perfRow('DEBUG', sl('TOP HUD OPACITY', 'op', .2, 1, 'santa.thudop')); } catch (e) {} if (window.JAX) Object.assign(window.JAX, { THUD, hudPulse }); THUD.lbl2 = lbl2; }, 0);

// ---------------------------------------------------------------- (785) HUD PULSES: the top HUD rests as WHITE glass; events light his NEON (the LIT layer =
// his art as painted, stacked exactly on top at opacity 0) and puff it, then it settles back in ~0.6-1 s. Opacity + a small scale / translate only -- no CSS
// filter (iOS repaint). hudPulse(kind, strength, el): 'hit' (health row lights, a red flash on the fill, a puff), 'power' / 'volts' (that row lights + a light
// WAVE sweeps left -> right), 'powerup' (the whole bars light + puff, the rail icon el / powerup id pulses), 'big' (a wave across the bars, then the map).
// Stack-safe: a new pulse of the same kind restarts from the current brightness, never stacks. Perf DEBUG: HUD PULSES ON / OFF (santa.hudpulse).
const LIT = { on: thudLS('santa.hudpulse', 'on') !== 'off', a: {}, wv: {} };
function litImg() { const i = document.createElement('img'); i.alt = ''; i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;opacity:0'; return i; }
function litWave() { const c = document.createElement('div'); c.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;-webkit-mask-size:100% 100%;mask-size:100% 100%';
  const b = document.createElement('div'); b.style.cssText = 'position:absolute;top:0;bottom:0;left:0;width:35%;transform:translateX(-110%);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.8),rgba(255,255,255,0))'; c.appendChild(b); return c; }
for (const k of ['all', 'health', 'power', 'volts']) { LIT[k] = litImg(); LIT.wv[k] = litWave(); }
LIT.red = document.createElement('div'); LIT.red.style.cssText = 'position:absolute;z-index:2;pointer-events:none;opacity:0;border-radius:3px;background:rgba(255,40,64,.6)';
LIT.map = litImg(); LIT.wv.map = litWave();
function thudLitSync() { const on = THUD.on; if (!on) { for (const k of ['all', 'health', 'power', 'volts']) { LIT[k].remove(); LIT.wv[k].remove(); } LIT.red.remove(); LIT.map.remove(); LIT.wv.map.remove(); return; }
  const A = HUDART.sets[HUDART.cur], src = A.src + '?v=' + BUILD, m = 'url("' + src + '")';
  for (const k of ['all', 'health', 'power', 'volts']) { const im = LIT[k], wv = LIT.wv[k]; if (im.parentNode !== hudStack) hudStack.insertBefore(im, hudStackImg.nextSibling); if (wv.parentNode !== hudStack) hudStack.appendChild(wv);
    if (im.getAttribute('src') !== src) im.src = src; wv.style.webkitMaskImage = wv.style.maskImage = m;
    const w = A.win[k], clip = w ? `inset(${Math.max(0, w[1] - .07) * 100}% 0 ${Math.max(0, 1 - w[3] - .07) * 100}% 0)` : 'none'; im.style.clipPath = clip; wv.style.clipPath = clip; }
  if (LIT.red.parentNode !== hudStack) hudStack.appendChild(LIT.red); thudPlace(LIT.red, A.win.health);
  hudStack.style.transformOrigin = '0 0'; thudW.style.transformOrigin = '100% 0';
  if (THUD.style === 'combined' || !thudOwns()) { LIT.map.remove(); LIT.wv.map.remove(); }
  else { const ms = (THUD.open ? './images/ui/hud_wide_map.webp' : './images/ui/map_expand_btn.webp') + '?v=' + BUILD;
    if (LIT.map.parentNode !== thudW) thudW.insertBefore(LIT.map, thudWImg.nextSibling); if (LIT.wv.map.parentNode !== thudW) thudW.appendChild(LIT.wv.map);
    if (LIT.map.getAttribute('src') !== ms) LIT.map.src = ms; LIT.wv.map.style.webkitMaskImage = LIT.wv.map.style.maskImage = 'url("' + ms + '")'; } }
function hudPulse(kind, s = 1, el) { if (!LIT.on || !THUD.on || !LIT.all.parentNode) return; s = Math.max(.2, Math.min(1, +s || 1));
  const an = (key, e, kf, o) => { const old = LIT.a[key]; if (old) old.cancel(); LIT.a[key] = e.animate(kf, o); };
  const fade = (e, key, peak, dur, delay = 0) => { const from = Math.min(peak, +getComputedStyle(e).opacity || 0); /* refresh from where it is: no stacking, no flicker */
    an(key, e, [{ opacity: from }, { opacity: peak, offset: .15 }, { opacity: peak * .8, offset: .45 }, { opacity: 0 }], { duration: dur, delay, easing: 'ease-out', fill: 'backwards' }); };
  const puff = (e, key, amt, dur = 350) => an(key, e, [{ scale: '1' }, { scale: String(1 + amt), offset: .35 }, { scale: '1' }], { duration: dur, easing: 'ease-out' });
  const wave = (key, dur, delay = 0) => an('w' + key, LIT.wv[key].firstChild, [{ transform: 'translateX(-110%)' }, { transform: 'translateX(300%)' }], { duration: dur, delay, easing: 'ease-in-out', fill: 'both' });
  const map = !!LIT.map.parentNode && thudW.style.display !== 'none';
  if (kind === 'hit') { fade(LIT.health, 'lh', .95 * s, 800); fade(LIT.red, 'red', .75 * s, 450); puff(hudStack, 'puff', .06 * s); }
  else if (kind === 'power' || kind === 'volts') { fade(LIT[kind], 'l' + kind, s, 900); wave(kind, 400); }
  else if (kind === 'powerup') { fade(LIT.all, 'la', s, 1000); puff(hudStack, 'puff', .06 * s); const b = typeof el === 'string' ? INV.btn[el] : el; if (b && b.animate) puff(b, 'rail', .25, 420); }
  else if (kind === 'big') { fade(LIT.all, 'la', .75 * s, 900); wave('all', 450); if (map) { fade(LIT.map, 'lm', .9 * s, 900, 250); wave('map', 400, 250); } } }

// ---------------------------------------------------------------- (810) THE LEFT COLUMN IN LANDSCAPE (his b807 frames: "really stretching my thumb... so low and
// off to the side"). LANDSCAPE only (portrait untouched): the power-ups sit in a slotted glass FRAME right under the top-left bars, the goggles under that,
// the camera (if shown) under the goggles -- all up where the thumb reaches. POWER-UP LAYOUT (perf LOOK, santa.pwlay): RAIL (the old loose column, moved up) /
// GRID 3x2 (default) / STEPS 3-2-1 (left-aligned stairs). The frame is a placeholder (glass + ghost slot rings; no CSS filter) until his drawn one lands.
// CAMERA BUTTON (perf CAMERA + SETTINGS row, santa.cambtn): AUTO (default: MENU ONLY in landscape, SHOW in portrait) / SHOW / MENU ONLY -- MENU ONLY hides the
// button; the view stays in the SETTINGS menu's CAMERA row (FAR / CLOSE / AUTO).
const LCOL = { lay: thudLS('santa.pwlay', 'grid'), cam: thudLS('santa.cambtn', 'auto'), cell: 40, gap: 6, pad: 6, base: null, vis: '' };
if (!['rail', 'grid', 'steps'].includes(LCOL.lay)) LCOL.lay = 'grid'; if (!['auto', 'show', 'menu'].includes(LCOL.cam)) LCOL.cam = 'auto';
{ const st = document.createElement('style'); st.textContent = 'body.camhide #cam { display: none !important; }'
  + ' #pwrail.lgrid { box-sizing: border-box; background-color: rgba(12,16,24,.22); border: 1px solid rgba(255,255,255,.2); border-radius: 12px;'
  + ' background-image: radial-gradient(circle at 20px 20px, rgba(255,255,255,0) 17px, rgba(255,255,255,.16) 18px, rgba(255,255,255,.16) 19px, rgba(255,255,255,0) 20px);'
  + ' background-size: 46px 46px; background-origin: content-box; background-clip: padding-box; }'; document.head.appendChild(st); }
function lcolCamHidden() { const L = innerWidth > innerHeight; return LCOL.cam === 'menu' || (LCOL.cam === 'auto' && L); }
function lcolApply() { const L = innerWidth > innerHeight, el = typeof invRail === 'function' ? invRail() : null, gog = document.getElementById('gog'), cam = document.getElementById('cam');
  document.body.classList.toggle('camhide', lcolCamHidden());
  if (!el) return; if (LCOL.base === null) LCOL.base = el.style.cssText;
  const left = INV.side !== 'right';
  if (!L || !left) { /* portrait (or the rail on the right): exactly as before */ if (el.classList.contains('lgrid') || el.dataset.lcol) { el.style.cssText = LCOL.base; el.classList.remove('lgrid'); delete el.dataset.lcol; INV.disp = 'flex'; invSide(); for (const b of el.children) { b.style.gridRow = b.style.gridColumn = ''; } }
    if (gog && gog.dataset.lcol) { gog.style.top = ''; gog.style.bottom = 'calc(env(safe-area-inset-bottom) + 34% - 50px)'; delete gog.dataset.lcol; }
    if (cam && cam.dataset.lcol) { cam.style.top = ''; cam.style.bottom = ''; delete cam.dataset.lcol; } return; }
  const sr = hudStack.getBoundingClientRect(), top0 = Math.round((sr.height > 0 ? sr.bottom : innerHeight * .25) + 10 + Math.round(Math.max(16, (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--stackw')) || 180) * .085))) /* (885) room for the gun label under the bars */, C = LCOL.cell, G = LCOL.gap, P = LCOL.pad;
  el.dataset.lcol = '1'; el.style.top = top0 + 'px'; el.style.left = 'calc(env(safe-area-inset-left) + 14px)'; el.style.right = ''; let bottom;
  if (LCOL.lay === 'rail') { el.classList.remove('lgrid'); INV.disp = 'flex'; el.style.display = 'flex'; el.style.maxHeight = '24%'; el.style.padding = '2px'; el.style.width = ''; el.style.height = ''; el.style.clipPath = ''; el.style.overflowY = 'auto'; el.style.overflowX = 'hidden'; el.style.gap = '8px'; el.style.flexDirection = 'column'; el.style.minHeight = ''; el.style.gridTemplateColumns = '';
    for (const b of el.children) { b.style.gridRow = b.style.gridColumn = ''; } bottom = top0 + innerHeight * .24; }
  else { const rows = LCOL.lay === 'steps' ? 3 : 2, w = 3 * C + 2 * G + 2 * P + 2, h = rows * C + (rows - 1) * G + 2 * P + 2;
    el.classList.add('lgrid'); INV.disp = 'grid'; el.style.display = 'grid'; el.style.gridTemplateColumns = `repeat(3, ${C}px)`; el.style.gridAutoRows = C + 'px'; el.style.gap = G + 'px'; el.style.padding = P + 'px';
    el.style.maxHeight = 'none'; el.style.overflow = 'visible'; el.style.width = w + 'px'; el.style.minHeight = h + 'px'; el.style.height = 'auto'; el.style.flexDirection = '';
    /* STEPS: the frame cut as stairs (3, 2, 1 cells) */ const c1 = P + 1 + C + G / 2, c2 = P + 1 + 2 * C + G * 1.5, r1 = P + 1 + C + G / 2, r2 = P + 1 + 2 * C + G * 1.5;
    el.style.clipPath = LCOL.lay === 'steps' ? `polygon(0 0,100% 0,100% ${r1}px,${c2}px ${r1}px,${c2}px ${r2}px,${c1}px ${r2}px,${c1}px 100%,0 100%)` : '';
    LCOL.vis = ''; lcolSlots(); bottom = top0 + h; }
  if (gog) { gog.dataset.lcol = '1'; gog.style.bottom = 'auto'; gog.style.top = Math.round(bottom + 8) + 'px'; }
  if (cam) { cam.dataset.lcol = '1'; cam.style.bottom = 'auto'; cam.style.top = Math.round(bottom + 8 + 62) + 'px'; } }
function lcolSlots() { /* the visible buttons -> cells (STEPS: row 1 x3, row 2 x2, row 3 x1; then auto) */ const el = INV.el; if (!el || !el.classList.contains('lgrid')) return;
  const vis = [...el.children].filter(b => b.style.display !== 'none'), key = LCOL.lay + vis.map(b => b.id || b.dataset.id || vis.indexOf(b)).join(',') + vis.length; if (key === LCOL.vis) return; LCOL.vis = key;
  const SP = [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [3, 1]];
  vis.forEach((b, i) => { const p = LCOL.lay === 'steps' && i < 6 ? SP[i] : null; b.style.gridRow = p ? String(p[0]) : ''; b.style.gridColumn = p ? String(p[1]) : ''; }); }
setInterval(() => { if (INV.el && INV.el.classList.contains('lgrid')) lcolSlots(); }, 300);
addEventListener('resize', () => setTimeout(lcolApply, 120));
setTimeout(() => { lcolApply();
  const LL = { rail: 'RAIL', grid: 'GRID 3x2', steps: 'STEPS 3-2-1' }, K = Object.keys(LL), b = document.createElement('button'), lb = () => b.textContent = 'POWER-UP LAYOUT: ' + LL[LCOL.lay]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LCOL.lay = K[(K.indexOf(LCOL.lay) + 1) % 3]; thudSS('santa.pwlay', LCOL.lay); lcolApply(); lb(); });
  const CL = { auto: 'AUTO (MENU ONLY in landscape)', show: 'SHOW', menu: 'MENU ONLY' }, CK = Object.keys(CL), b2 = document.createElement('button'), lb2 = () => b2.textContent = 'CAMERA BUTTON: ' + CL[LCOL.cam]; lb2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LCOL.cam = CK[(CK.indexOf(LCOL.cam) + 1) % 3]; thudSS('santa.cambtn', LCOL.cam); lcolApply(); lb2(); });
  try { perfRow('LOOK', b); perfRow('CAMERA', b2); } catch (e) {}
  if (window.JAX) window.JAX.LCOL = LCOL; }, 0);

// ---------------------------------------------------------------- (885, his: "a very small text label naming the EQUIPPED gun") THE GUN LABEL: a tiny glass tag just under
// the top-left bars (a child of the stack: it scales + fades with it), the game's own weapon names; it follows every swap / pickup (polled, 5 x a second:
// the swap paths are many) and flashes once on a change. Hidden on the title (body.selecting) and in FILM mode. The weapon icons on the right stay.
const WLBL = { el: document.createElement('div'), cur: '',
  N: { pistol: 'PISTOL', dual: 'DUAL PISTOLS', uzi: 'UZI', rifle: 'RIFLE', rifle_auto: 'AUTO RIFLE', mg: 'HEAVY MG', shotgun: 'SHOTGUN', rpg: 'RPG', homing: 'SEEKER RPG', grenade: 'GRENADES', none: 'UNARMED' } };
WLBL.el.id = 'wpnlabel'; hudStack.appendChild(WLBL.el);
/* (1176, his: "PISTOL sits awkwardly far left under the panel"): it sits ON the stack's bottom row now, just right of the VOLTS window, centred on that row,
   so it lines up with the art (WLBL.at = 'row'); 'under' = the old spot */
WLBL.at = 'row';
function wlblPlace() { const el = WLBL.el, w = typeof HUDWIN2 !== 'undefined' && HUDWIN2.volts; if (WLBL.at !== 'row' || !w) { Object.assign(el.style, { left: '', top: '', height: '', display: '', alignItems: '' }); return; }
  Object.assign(el.style, { left: (w[2] * 100 + 3) + '%', top: (w[1] * 100) + '%', height: ((w[3] - w[1]) * 100) + '%', display: 'flex', alignItems: 'center', boxSizing: 'border-box', paddingTop: '0', paddingBottom: '0' }); }
setTimeout(wlblPlace, 0); setInterval(wlblPlace, 1000);
{ const st = document.createElement('style'); st.textContent = '#wpnlabel { position: absolute; left: 5%; top: calc(100% + 2px); z-index: 3; pointer-events: none; white-space: nowrap; padding: 1px 6px 1px; border-radius: 6px;'
  + ' background: rgba(12,16,26,.38); border: 1px solid rgba(255,255,255,.22); font: 800 max(9px, calc(var(--stackw, 180px) * .048))/1.25 system-ui, sans-serif; letter-spacing: .16em; color: rgba(236,246,255,.92); }'
  + ' body.selecting #wpnlabel, body.film #wpnlabel { display: none !important; }'; document.head.appendChild(st); }
function wlblName() { if (typeof JETV !== 'undefined' && JETV.ride && typeof JV !== 'undefined') return JV.ctl3 === 1 ? 'HEAT MISSILES' : ['JET MINIGUNS \u221e', 'PISTOL', 'JET TURRET \u221e'][JV.guns] || 'JET MINIGUNS \u221e'; /* (his screenshot: "UNARMED" while flying) the jet's own guns */ const w = typeof weapon === 'function' ? weapon() : 'pistol'; if (w === 'dual' && typeof DBP !== 'undefined' && DBP.kR !== DBP.kL) return 'UZI + PISTOL'; if (w === 'dual' && typeof DBP !== 'undefined' && DBP.kR === 'uzi') return 'DUAL UZIS'; return WLBL.N[w] || String(w).toUpperCase(); }
setInterval(() => { if (selecting) return; const n = wlblName(); if (n === WLBL.cur) return; const first = !WLBL.cur; WLBL.cur = n; WLBL.el.textContent = n;
  if (!first) WLBL.el.animate([{ opacity: .4, translate: '0 3px' }, { opacity: 1, translate: '0 0' }], { duration: 220, easing: 'ease-out' }); }, 200);
