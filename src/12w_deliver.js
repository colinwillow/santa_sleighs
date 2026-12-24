/* ===== 12w_deliver: SAFE HOUSES + PRESENT DELIVERY (DESIGN.md, 'Deliver = drop presents at safe houses'). Lane E.
   Step 1 (b141): SAFE HOUSES. As the city streams in, every generated building (02 megaEmit: its tiles, door faces and roof) is recorded; a
   spread-out few (MP 4: picked the same on every phone, by chunk + position hashes: see safeTick) become SAFE
   HOUSES: warm lit window panes on every outside face, a wreath + a warm lamp over each door, a floating PRESENT icon over the roof, a gold
   TARGET RING on the roof (the chimney target: the top of a tile roof, or the deck of the tallest tile), and a present glyph on the minimap.
   Outside only (lane F makes the one house you go into). Records: SAFEH[i] = { sid, ch, x, z, roof, ring, doors, g, ... }; they go with
   their chunk. Hooks (no other lane's file edited): megaEmit and mapMarks are wrapped here. Perf 'SAFE HOUSES' (santa.safehouses).
   Step 2 (b144): DELIVERY. The sleigh's third drop is a PRESENT (05q: the GIFT / BOMB chip by the grenade button, or P). Its first touch calls
   dvLand: on a safe house's roof TARGET RING = CHIMNEY! (the bonus), on its roof or within DELIVER.doorR of a door = DELIVERED. A delivered house:
   its windows burn brighter, the family pops up waving at the window that faces him, confetti + sparkles, a bell (a jingle for a chimney), cookies
   pay out (05g lootDrop 'volts': they fly to him), '+1 DELIVERED' / 'CHIMNEY!' on the pickup toast, and the PRESENTS count by the cookies (HUD).
   Anywhere else it bounces once and sits there DELIVER.sitT s (picking it up on foot: DELIVER.pickup, off).
   Step 3 (b145): ON FOOT. Santa carries ONE present on his back: he starts with one and takes one each time he gets off the sleigh (and picks a
   missed one up when DELIVER.pickup is on). By a safe house's door (DELIVER.footR) a DELIVER button shows (or V): he tosses it onto the doorstep =
   DELIVERED, the same pay-out as a doorstep drop.
   Sounds (b148): the family CHEERS (a recorded kids' cheer) and, on a chimney (else half the time), says 'Merry Christmas!' (a CC0 recording).
   Step 4 (b146): THE DELIVER TABLE in the perf panel (PLAYER & MOVES, rows 'DELIVER: ...'): every number above as a live slider + the switches, NOT saved (a reload is the
   code's defaults again: CLAUDE.md, an approved value becomes the code default); COPY DELIVER TABLE puts the current values on the clipboard as JSON.
   Debug: JAX.deliver. ===== */
const DELIVER = {
  on: (() => { try { return localStorage.getItem('santa.safehouses') !== '0'; } catch (e) { return true; } })(),
  pChunk: .8,        /* (MP 4) a chunk's chance to hold a safe house (then: no edge-neighbour chunk with a lower passing hash) */
  settle: 1.5,        /* s with no new building in a chunk before its safe house is picked */
  maxLv: 5,           /* candidates: at most this many levels (a short tower counts; no sky towers) */
  minTiles: 2,
  win: 0xffb55a,      /* the warm window glow */
  winW: 1.0, winH: 1.0, winOut: .03,
  lamp: 0xffc070,
  iconY: 2.6, iconS: 1.9, iconFar: 160, iconGrow: .03,   /* the floating present: metres over the roof, size, shown within (m), grows with range */
  ringR: .9, ringRdeck: 1.25, ringCol: 0xffd36a,
  mapCol: '#e8242c', mapRib: '#ffd36a',
  /* delivery */
  ringK: 1.35,        /* the chimney ring's catch radius x its drawn radius */
  ringY: 1.3,         /* ... and height window (m) */
  roofY: 1.5,         /* a touch over the footprint higher than this = on the roof */
  doorR: 2.2, doorY: 1.6,
  pay: 6, payChim: 14, payDelay: .9, /* cookies, and how long after the toast they come */
  winDone: 0xfff0b8,  /* a delivered house's windows */
  famT: 4, famS: 1.05, /* the family at the window: seconds, size (m) */
  confetti: 40,
  cheerV: .8, merryV: .75, merryP: .5,   /* the family's cheer, the 'Merry Christmas!' (always on a chimney, else this share) */
  sitT: 20,           /* a missed present sits this long */
  pickup: 0,          /* a missed present can be picked up on foot (off) */
  hudOn: 1,
  /* on foot */
  startGift: 1,       /* he starts carrying one */
  footR: 2.8,         /* the DELIVER button shows this close to an undelivered door */
  tossT: .45,         /* the toss onto the doorstep (s) */
  backOff: .3, backUp: .05, carryS: .8,   /* the present on his back: behind / up from his Spine2, its size */
};
const SAFEH = [], HOUSEC = [];
/* the family's two recorded sounds (audio/dv_*.mp3, CC0): registered into 06's SNDS and fetched here (06 fetched its own list at load) */
try { SNDS.dv_cheer = ['dv_cheer_1']; SNDS.dv_merry = ['dv_merry_2']; for (const n of ['dv_cheer_1', 'dv_merry_2']) sndFetch(n).then(r => r.arrayBuffer()).then(b => { SNDRAW[n] = b; }).catch(() => {}); } catch (e) {}
const SAFEM = { made: 0, seen: 0, tex: null, winMat: null, ringMat: null, wreath: null, done: 0, chim: 0, misses: 0 };
/* ---- recording: every building the generator emits (its own plan + where in the world) */
function shRecord(Pl, out) { try {
    const T = MEGA.tile, Lc = MEGA.lvl, C = CELL, H = Pl.H; let lv = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [t, h] of H) { const [a, b] = t.split(',').map(Number); lv = Math.max(lv, h); x0 = Math.min(x0, (Pl.I0 + a * T) * C); x1 = Math.max(x1, (Pl.I0 + a * T + T) * C); z0 = Math.min(z0, (Pl.K0 + b * T) * C); z1 = Math.max(z1, (Pl.K0 + b * T + T) * C); }
    const st = Pl.st && Object.keys(MSTYLE).find(k => MSTYLE[k] === Pl.st), rec = { Pl, ch: CUR, sid: CUR && CUR.sids ? CUR.sids[CUR.sids.length - 1] : 0, x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, lv, tiles: H.size, style: st || Pl.pal.name, hat: !!(Pl.st && Pl.st.hat), tower: !!Pl.tower };
    HOUSEC.push(rec); SAFEM.seen++; const k = rec.style + ' lv' + rec.lv + (rec.tower ? ' tower' : ''); (SAFEM.kinds || (SAFEM.kinds = {}))[k] = (SAFEM.kinds[k] || 0) + 1; } catch (e) { if (!SAFEM.recErr) { SAFEM.recErr = 1; console.warn('safehouse record', e); } } }
megaEmit = (f => function (Pl, skip) { const r = f.apply(this, arguments); if (recording) shRecord(Pl, r); return r; })(megaEmit);   /* (city blocks pass their bridge skip set: still a building) */
function shH(a, b) { return hash01((((a * 7919 + b * 104729) % 99991) + 99991) % 99991 + 3); }
function shChunkOK(cx, cz) { const me = shH(cx, cz); if (me > DELIVER.pChunk) return false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = shH(cx + dx, cz + dz); if (o <= DELIVER.pChunk && o < me) return false; } return true; }
function shScore(R) { return hash01(((Math.round(R.x * 2) * 73 + Math.round(R.z * 2) * 151) % 99991 + 99991) % 99991 + 7); }
function shCandidate(R) { return R.lv <= DELIVER.maxLv && R.tiles >= DELIVER.minTiles && R.style !== 'ruin'; }
function shSnowNear(x, z, r) { try { for (const G of golems) if (G && G.alive && G.snow && G.pos && Math.hypot(G.pos.x - x, G.pos.z - z) < r) return true; } catch (e) {} return false; }
/* ---- the look */
function shPresentTex() { if (SAFEM.tex) return SAFEM.tex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,214,120,.28)'; g.beginPath(); g.arc(64, 70, 60, 0, 6.283); g.fill();
  g.fillStyle = '#d8121b'; g.strokeStyle = '#3a0a08'; g.lineWidth = 6; g.fillRect(22, 50, 84, 64); g.strokeRect(22, 50, 84, 64);
  g.fillStyle = '#b00e16'; g.fillRect(16, 38, 96, 22); g.strokeRect(16, 38, 96, 22);
  g.fillStyle = '#ffd36a'; g.fillRect(56, 38, 16, 76); g.fillRect(16, 45, 96, 9);
  g.beginPath(); g.ellipse(48, 30, 18, 11, -.5, 0, 6.283); g.ellipse(80, 30, 18, 11, .5, 0, 6.283); g.fill(); g.strokeStyle = '#7a5210'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(64, 36, 9, 0, 6.283); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; SAFEM.tex = t; return t; }
function shWreath() { if (SAFEM.wreath) return SAFEM.wreath.clone(); const W = new THREE.Group(), green = new THREE.MeshStandardMaterial({ color: 0x1f6a2e, roughness: .9 }), red = new THREE.MeshStandardMaterial({ color: 0xd8121b, roughness: .5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .1, 7, 16), green); W.add(ring);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, b = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 5), red); b.position.set(Math.cos(a) * .3, Math.sin(a) * .3, .08); W.add(b); }
  for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.16, .1, .04), red); l.position.set(s * .09, -.3, .1); l.rotation.z = s * .5; W.add(l); }
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: shGlowTex(), color: DELIVER.lamp, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); lamp.scale.setScalar(1.6); lamp.position.set(0, .55, .1); W.add(lamp);
  SAFEM.wreath = W; return W.clone(); }
function shGlowTex() { if (SAFEM.glow) return SAFEM.glow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); SAFEM.glow = t; return t; }
/* the windows: a warm pane over every window spot of every outside face (the generator's accent / window cells: along 2..3, levels' rows 2..3) */
function shWindows(R) { const Pl = R.Pl, T = MEGA.tile, Lc = MEGA.lvl, C = CELL, gs = [];
  for (const [t, h] of Pl.H) { const [a, b] = t.split(',').map(Number);
    for (const [da, db] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let L0 = 0; L0 < h; L0++) { if (Pl.hAt(a + da, b + db) >= L0 + 1) continue; if (L0 === 0 && Pl.door.has([a, b, da, db].join(','))) continue;
      const g = new THREE.PlaneGeometry(DELIVER.winW, DELIVER.winH), y = (L0 * Lc + 3) * C, ax = (Pl.I0 + a * T) * C, az = (Pl.K0 + b * T) * C, o = DELIVER.winOut;
      if (da) { g.rotateY(da > 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(da > 0 ? ax + T * C + o : ax - o, y, az + 3 * C); } else { if (db < 0) g.rotateY(Math.PI); g.translate(ax + 3 * C, y, db > 0 ? az + T * C + o : az - o); }
      gs.push(g); (R.wins || (R.wins = [])).push({ x: da ? (da > 0 ? ax + T * C : ax) : ax + 3 * C, y, z: db ? (db > 0 ? az + T * C : az) : az + 3 * C, nx: da, nz: db, L0 }); } }
  if (!gs.length) return null; const G = mergeGeometries(gs); for (const g of gs) g.dispose();
  const M = SAFEM.winMat || (SAFEM.winMat = new THREE.MeshBasicMaterial({ color: DELIVER.win, toneMapped: false, transparent: true, opacity: .92, polygonOffset: true, polygonOffsetFactor: -2 }));
  const m = new THREE.Mesh(G, M); m.userData.noLook = true; return m; }
function shDoors(R) { const Pl = R.Pl, T = MEGA.tile, C = CELL, out = [];
  for (const k of Pl.door) { const [a, b, da, db] = k.split(',').map(Number), ax = (Pl.I0 + a * T) * C, az = (Pl.K0 + b * T) * C;
    const x = da ? (da > 0 ? ax + T * C : ax) : ax + 3 * C, z = db ? (db > 0 ? az + T * C : az) : az + 3 * C; out.push({ x, y: .5, z, nx: da, nz: db }); } return out; }
/* the roof target: the top step of a tile roof (02 megaEmit hat: 3 steps over h * Lc + 1), or the tallest tile's deck */
function shRoof(R) { const Pl = R.Pl, T = MEGA.tile, Lc = MEGA.lvl, C = CELL, [a, b] = Pl.tall.split(',').map(Number), h = Pl.H.get(Pl.tall);
  return { x: (Pl.I0 + a * T + T / 2) * C, z: (Pl.K0 + b * T + T / 2) * C, y: (R.hat ? h * Lc + 4 : h * Lc + 1) * C, r: R.hat ? DELIVER.ringR : DELIVER.ringRdeck }; }
function shBuild(R) { const g = new THREE.Group(); g.name = 'safehouse'; R.g = g;
  const w = shWindows(R); if (w) g.add(w); R.win = w; R.doors = shDoors(R); R.roof = shRoof(R);
  for (const D of R.doors) { const W = shWreath(); W.position.set(D.x + D.nx * .08, 2.25, D.z + D.nz * .08); W.rotation.y = Math.atan2(D.nx, D.nz); g.add(W); }
  const ic = new THREE.Sprite(new THREE.SpriteMaterial({ map: shPresentTex(), transparent: true, depthWrite: false, fog: false })); ic.renderOrder = 6; ic.position.set(R.roof.x, R.roof.y + DELIVER.iconY, R.roof.z); g.add(ic); R.icon = ic;
  const rm = SAFEM.ringMat || (SAFEM.ringMat = new THREE.MeshBasicMaterial({ color: DELIVER.ringCol, toneMapped: false, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(R.roof.r * .8, R.roof.r, 32).rotateX(-Math.PI / 2), rm); ring.position.set(R.roof.x, R.roof.y + .04, R.roof.z); ring.renderOrder = 4; g.add(ring); R.ring = ring;
  R.hid = Math.round(R.x * 2) + ',' + Math.round(R.z * 2);   /* (MP) the house's id on every phone: its centre, half-metre grid */
  scene.add(g); R.safe = true; R.id = ++SAFEM.made; { const dk = SAFEM.doneIds && SAFEM.doneIds.get(R.hid); if (dk) dvDoneLook(R, dk); } R.t = Math.random() * 9; SAFEH.push(R); }
function shDrop(R) { const i = SAFEH.indexOf(R); if (i >= 0) SAFEH.splice(i, 1); if (R.g) { scene.remove(R.g); try { if (R.win) R.win.geometry.dispose(); R.ring.geometry.dispose(); R.icon.material.dispose(); } catch (e) {} R.g = null; } R.safe = false; }   /* (the wreath + the textures are shared: kept) */
function shAlive(R) { return !!R.ch && chunks.get(R.ch.cx + ',' + R.ch.cz) === R.ch; }
/* ---- every frame: pick new ones out of the freshly recorded, drop the unloaded, bob the icons */
function safeTick(dt) { if (!DELIVER.on) { HOUSEC.length = 0; if (SAFEH.length) for (const R of SAFEH.slice()) shDrop(R); return; } if (typeof selecting !== 'undefined' && selecting) return;
  const no = SAFEM.no || (SAFEM.no = { gone: 0, kind: 0, roll: 0, gap: 0, snow: 0 });
  /* (MP 4) THE SAME SAFE HOUSES ON EVERY PHONE: nothing here depends on load order or on where the snowmen happen to be. A chunk may hold ONE safe house
     when its own coordinate hash passes DELIVER.pChunk and no edge-neighbour chunk's passing hash is lower (a deterministic spread, ~45 m+ apart); in it, the
     candidate building with the lowest position hash, picked once the chunk has stopped emitting buildings (DELIVER.settle s). The city itself is seeded. */
  const now = performance.now(), PD = SAFEM.pend || (SAFEM.pend = new Map());
  while (HOUSEC.length) { const R = HOUSEC.shift(); if (!shAlive(R)) { no.gone++; continue; } if (!shCandidate(R)) { no.kind++; continue; }
    const k = R.ch.cx + ',' + R.ch.cz; let E = PD.get(k); if (!E) PD.set(k, E = { ch: R.ch, c: [], t: now }); E.c.push(R); E.t = now; }
  for (const [k, E] of PD) { if (now - E.t < DELIVER.settle * 1000) continue; PD.delete(k); if (chunks.get(k) !== E.ch) { no.gone++; continue; }
    if (!shChunkOK(E.ch.cx, E.ch.cz)) { no.roll += E.c.length; continue; }
    let best = null; for (const R of E.c) { R.score = shScore(R); if (!best || R.score < best.score) best = R; } if (best) shBuild(best); }
  const cam = typeof camera !== 'undefined' ? camera : null;
  for (let i = SAFEH.length - 1; i >= 0; i--) { const R = SAFEH[i]; if (!shAlive(R)) { shDrop(R); continue; } R.t += dt;
    if (R.fam) { const F = R.fam; F.t += dt; const u = F.t < .35 ? F.t / .35 : 1, pop = F.t < .35 ? 1.25 * Math.sin(u * Math.PI / 2) : 1 + .05 * Math.sin(F.t * 8), fade = F.t > DELIVER.famT ? Math.max(0, 1 - (F.t - DELIVER.famT) / .6) : 1; F.m.scale.set(DELIVER.famS * 1.33 * pop, DELIVER.famS * pop, 1); F.m.material.opacity = fade; if (fade <= 0) { R.g.remove(F.m); F.m.material.dispose(); R.fam = null; } }
    if (R.iconOff) continue;
    const d = cam ? cam.position.distanceTo(R.icon.position) : 0, s = DELIVER.iconS * Math.max(1, d * DELIVER.iconGrow); R.icon.visible = d < DELIVER.iconFar;
    R.icon.scale.set(s, s, 1); R.icon.position.y = R.roof.y + DELIVER.iconY + Math.sin(R.t * 1.8) * .25; R.icon.material.rotation = Math.sin(R.t * 1.3) * .08;
    R.ring.scale.setScalar(1 + Math.sin(R.t * 3) * .06); }
  if (SAFEM.ringMat) SAFEM.ringMat.opacity = .6 + .25 * Math.sin(performance.now() * .004); dvHud(false); dvFootTick(dt); try { dvNetTick(dt); } catch (e) {} }
/* ---- DELIVERY: where a present touched down (p), 'drop' (the sleigh) or 'foot' (12w step 3) */
function dvLand(p, how) { if (!DELIVER.on) return false; let best = null;
  for (const R of SAFEH) { if (R.done) continue; const rr = R.roof;
    if (Math.hypot(p.x - rr.x, p.z - rr.z) < rr.r * DELIVER.ringK && Math.abs(p.y - rr.y) < DELIVER.ringY) { best = [R, 'chimney']; break; }
    if (p.y > DELIVER.roofY && p.x > R.x0 - .3 && p.x < R.x1 + .3 && p.z > R.z0 - .3 && p.z < R.z1 + .3) { best = best || [R, 'roof']; continue; }
    if (p.y < DELIVER.doorY && R.doors.some(D => Math.hypot(p.x - D.x, p.z - D.z) < DELIVER.doorR)) best = best || [R, 'door']; }
  if (!best) { SAFEM.misses++; return false; } dvDeliver(best[0], best[1], p, how); return true; }
function dvFamTex() { if (SAFEM.fam) return SAFEM.fam; const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 110, 10, 128, 110, 130); r.addColorStop(0, 'rgba(255,226,150,.95)'); r.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 192);
  g.fillStyle = '#2a140c'; const guy = (x, s, wave) => { g.beginPath(); g.arc(x, 192 - 118 * s, 20 * s, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(x - 34 * s, 192); g.quadraticCurveTo(x - 30 * s, 192 - 92 * s, x, 192 - 94 * s); g.quadraticCurveTo(x + 30 * s, 192 - 92 * s, x + 34 * s, 192); g.fill();
    if (wave) { g.lineWidth = 11 * s; g.lineCap = 'round'; g.strokeStyle = '#2a140c'; g.beginPath(); g.moveTo(x + 22 * s, 192 - 80 * s); g.lineTo(x + 44 * s, 192 - 140 * s); g.stroke(); g.beginPath(); g.arc(x + 46 * s, 192 - 146 * s, 8 * s, 0, 6.283); g.fill(); } };
  guy(70, 1.15, false); guy(186, 1.1, true); guy(128, .8, true);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; SAFEM.fam = t; return t; }
function dvDeliver(R, kind, p, how, remote) { R.done = kind; (SAFEM.doneIds || (SAFEM.doneIds = new Map())).set(R.hid, kind); if (!remote) { SAFEM.done++; if (kind === 'chimney') SAFEM.chim++; dvNetSend(R, kind, p); } else { try { if (typeof slnGiftGone === 'function') slnGiftGone(p); } catch (e) {} } const chim = kind === 'chimney', n = chim ? DELIVER.payChim : DELIVER.pay;
  if (R.win) { R.win.material = new THREE.MeshBasicMaterial({ color: DELIVER.winDone, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  R.icon.visible = false; R.ring.visible = false; R.iconOff = true;
  if (!remote) setTimeout(() => { try { const P = player; for (let i = 0; i < n; i++) lootDrop('volts', P.pos.clone().add(new THREE.Vector3(rand(-1, 1), 1.6 + rand(0, .6), rand(-1, 1))), null, i / n); } catch (e) {} }, DELIVER.payDelay * 1000);   /* (after the toast has been read: their pickups write the same toast) */
  if (!remote) try { lootToast(chim ? 'CHIMNEY!  +' + n + ' ' + lootCoinName() : '+1 DELIVERED  +' + n + ' ' + lootCoinName(), chim ? 0xffd36a : 0xff6a6a); } catch (e) {}
  try { sfxSet(chim ? 'jingle' : 'pu_bell', chim ? .8 : .6, .95, 1.05, p); if (chim) sfxSet('pu_bell', .5, 1.1, 1.2, p); } catch (e) {}
  setTimeout(() => { try { sfxSet('dv_cheer', DELIVER.cheerV, .95, 1.08, p); } catch (e) {} }, 250); if (chim || Math.random() < DELIVER.merryP) setTimeout(() => { try { sfxSet('dv_merry', DELIVER.merryV, .97, 1.03, p); } catch (e) {} }, 1100);   /* the family: a real kids' cheer + a 'Merry Christmas!' (CC0, audio/CREDITS.txt) */
  const cols = [0xd8121b, 0x1f8a3a, 0xffd36a, 0xffffff, 0x2a5ad8];
  try { for (let i = 0; i < DELIVER.confetti * (chim ? 1.6 : 1); i++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(.6, 2), rand(-1, 1)).multiplyScalar(rand(2, 6)), rand(.07, .16), .1, rand(.8, 1.6), cols[i % cols.length], 0xffffff, true, 1, 2.5, -4); } catch (e) {}
  /* the family: at the window facing him (the lowest level first) */
  const P = player, W = (R.wins || []).slice().sort((a, b) => ((b.nx * (P.pos.x - b.x) + b.nz * (P.pos.z - b.z)) / (Math.hypot(P.pos.x - b.x, P.pos.z - b.z) || 1) - b.L0 * .35) - ((a.nx * (P.pos.x - a.x) + a.nz * (P.pos.z - a.z)) / (Math.hypot(P.pos.x - a.x, P.pos.z - a.z) || 1) - a.L0 * .35))[0];
  if (W) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: dvFamTex(), transparent: true, depthWrite: false })); f.position.set(W.x + W.nx * .12, W.y, W.z + W.nz * .12); f.scale.set(.01, .01, 1); f.renderOrder = 6; R.g.add(f); R.fam = { m: f, t: 0 }; }
  if (!remote && typeof scoreCall === 'function') try { scoreCall(chim ? 'CHIMNEY DELIVERY' : 'DELIVERED', chim ? 250 : 100, true); } catch (e) {}
  if (!remote) dvHud(true); }
/* ---- (MP 5) DELIVERIES ON EVERY PHONE: a delivery sends 'dv' (the house id = its centre, half-metre grid; chimney / roof / door; where): the house lights up
   on every phone (the family, confetti, the sounds; the cookies + the toast + the count are the deliverer's own). A house delivered before it loaded here, or
   before an unload, is lit as it is built (SAFEM.doneIds). Each phone tells its count ('dn') and, every 6 s, its delivered list ('dl': late joiners). The PRESENTS
   chip: my own count in co-op, my TEAM's total in team play (a match with teams), as the RESCUED chip (12x). */
const DVNET = { cnt: {}, sentN: -1, t: 0 };
function dvNetOn() { return typeof NET !== 'undefined' && NET.on && NET.myId != null && !NET.replay; }
function dvNetSend(R, kind, p) { if (!dvNetOn()) return; try { netEv('dv', { h: R.hid, k: kind, p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)] }); } catch (e) {} }
function dvDoneLook(R, kind) { R.done = kind; if (R.win) R.win.material = new THREE.MeshBasicMaterial({ color: DELIVER.winDone, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }); if (R.icon) R.icon.visible = false; if (R.ring) R.ring.visible = false; R.iconOff = true; }
function dvNetIn(src, m) { const D = SAFEM.doneIds || (SAFEM.doneIds = new Map());
  if (m.e === 'dn') { DVNET.cnt[src] = +m.n || 0; return; }
  if (m.e === 'dl') { for (const [h, k] of (m.L || [])) if (!D.has(h)) { D.set(h, k); const R = SAFEH.find(r => r.hid === h); if (R && !R.done) dvDoneLook(R, k); } return; }
  if (m.e === 'dv' && m.h) { const R = SAFEH.find(r => r.hid === m.h); if (R && !R.done) dvDeliver(R, m.k || 'door', new THREE.Vector3(...(m.p || [R.x, 1, R.z])), 'net', true); else D.set(m.h, m.k || 'door'); } }
function dvNetTick(dt) { if (!dvNetOn()) return; DVNET.t -= dt; if (DVNET.sentN !== SAFEM.done) { DVNET.sentN = SAFEM.done; try { netEv('dn', { n: SAFEM.done }); } catch (e) {} }
  if (DVNET.t <= 0) { DVNET.t = 6; const D = SAFEM.doneIds; if (D && D.size) try { netEv('dl', { L: [...D].slice(-40) }); } catch (e) {} if (SAFEM.done) try { netEv('dn', { n: SAFEM.done }); } catch (e) {} } }
function dvCount() { if (!dvNetOn() || !(NET.match && NET.match.teams) || typeof netMate !== 'function') return SAFEM.done; let n = SAFEM.done; for (const id in DVNET.cnt) if (NET.peers[id] && netMate(id)) n += DVNET.cnt[id]; return n; }
/* the PRESENTS count, beside the cookie count (05g voltsEl: lane A's HUD counter area) -- the hook: dvHudPlace() reads voltsEl's rect, nothing of theirs changes */
function dvHudEl() { if (SAFEM.hud) return SAFEM.hud; const d = document.createElement('div'); d.id = 'dvCount';
  d.style.cssText = 'position:fixed;left:0;top:0;height:24px;padding:0 9px 0 4px;border-radius:12px;background:rgba(10,14,10,.3);border:1px solid rgba(255,255,255,.3);display:none;align-items:center;gap:5px;z-index:20;pointer-events:none;font:900 italic 14px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 6px #ff4a5a,0 1px 2px #000;transition:transform .12s';
  const img = document.createElement('img'); img.style.cssText = 'width:20px;height:20px'; try { img.src = shPresentTex().image.toDataURL(); } catch (e) {} const b = document.createElement('b'); b.textContent = '0'; d.append(img, b); document.body.appendChild(d); SAFEM.hudV = b; return (SAFEM.hud = d); }
/* (Dec 20) beside the cookies sat it ON the gun label (voltsEl is hidden in this HUD): its home is just LEFT of the minimap, level with its top -- clear of
   the bars (portrait and landscape); no map: the old spot by the cookie count */
function dvHudPlace(d) { let x = innerWidth / 2 + 60, y = 52; const mp = document.getElementById('thudmap') || document.getElementById('minimap'), q = mp && getComputedStyle(mp).display !== 'none' ? mp.getBoundingClientRect() : null;
  if (q && q.width) { x = q.left - 8 - (d.offsetWidth || 50); y = q.top + 6; }
  else try { if (typeof voltsEl !== 'undefined' && voltsEl.style.display !== 'none') { const r = voltsEl.getBoundingClientRect(); if (r.width) { x = r.right + 6; y = r.top + (r.height - 24) / 2; } } } catch (e) {}
  d.style.left = Math.round(clamp(x, 6, innerWidth - 70)) + 'px'; d.style.top = Math.round(y) + 'px'; }
function dvHud(kick) { const d = dvHudEl(), on = DELIVER.on && DELIVER.hudOn && dvCount() > 0 && !(typeof selecting !== 'undefined' && selecting);
  if (!on) { if (d.style.display !== 'none') d.style.display = 'none'; return; } if (d.style.display !== 'flex') d.style.display = 'flex'; SAFEM.hudV.textContent = dvCount();
  if (kick) { d.style.transform = 'scale(1.25)'; setTimeout(() => { d.style.transform = 'none'; }, 130); } if (kick || (SAFEM.hn = (SAFEM.hn || 0) + 1) % 20 === 1) dvHudPlace(d); }
/* ---- ON FOOT: the present on his back, the DELIVER button by a door, the toss */
const DVF = { carry: 0, m: null, bone: null, boneM: null, btn: null, door: null, toss: null, foot: 0, given: 0 };
function dvGiftMesh() { if (typeof slbGiftMesh === 'function') return slbGiftMesh(); const m = new THREE.Mesh(new THREE.BoxGeometry(.44, .38, .44), new THREE.MeshStandardMaterial({ color: 0xd8121b })); return m; }
function dvGive(why) { if (DVF.carry) return; DVF.carry = 1; DVF.given++; DVF.why = why; }
function dvBack(dt) { const P = player, show = DVF.carry && !!model && !(typeof JETV !== 'undefined' && JETV.ride) && !(typeof selecting !== 'undefined' && selecting);
  if (!DVF.m) { DVF.m = dvGiftMesh(); DVF.m.scale.setScalar(DELIVER.carryS); scene.add(DVF.m); } DVF.m.visible = show; if (!show) return;
  if (DVF.boneM !== model) { DVF.boneM = model; DVF.bone = null; model.traverse(o => { if (!DVF.bone && o.isBone && /Spine2$/.test(o.name)) DVF.bone = o; }); }
  const y = P.yaw || 0, bx = -Math.sin(y), bz = -Math.cos(y); if (DVF.bone) DVF.bone.getWorldPosition(DVF.m.position); else DVF.m.position.set(P.pos.x, P.pos.y + 1.2, P.pos.z);
  DVF.m.position.x += bx * DELIVER.backOff; DVF.m.position.z += bz * DELIVER.backOff; DVF.m.position.y += DELIVER.backUp; DVF.m.rotation.set(.15, y, 0, 'YXZ'); /* turned first, then tilted: it leaned sideways whenever he faced east or west */ }
function dvBtnEl() { if (DVF.btn) return DVF.btn; const b = document.createElement('div'); b.id = 'dvDeliver'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'deliver the present');
  /* (Dec 20) the HUD's glass round button (the grenade button's look, 05q slDockCss), a present line icon + a tiny DELIVER, the cyan ready rim */
  try { slDockCss(); } catch (e) {} b.style.cssText = 'right:calc(env(safe-area-inset-right) + 96px);bottom:34%;display:none';
  try { b.innerHTML = SLICON.gift; } catch (e) {}
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); dvFootGo(); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); document.body.appendChild(b); return (DVF.btn = b); }
addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat) dvFootGo(); });
/* the nearest undelivered door he stands by, or null */
function dvDoorNear(P) { if (!P.grounded) return null; let best = null, bd = DELIVER.footR; for (const R of SAFEH) { if (R.done) continue; for (const D of R.doors) { const d = Math.hypot(P.pos.x - D.x, P.pos.z - D.z); if (d < bd && Math.abs(P.pos.y - D.y) < 1.6) { bd = d; best = { R, D }; } } } return best; }
function dvFootGo() { const P = player; if (!DVF.carry || DVF.toss || !DVF.door || (typeof JETV !== 'undefined' && JETV.ride)) return false; const { R, D } = DVF.door;
  DVF.carry = 0; const m = dvGiftMesh(); m.position.copy(DVF.m.position); scene.add(m); DVF.toss = { m, a: m.position.clone(), b: new THREE.Vector3(D.x + D.nx * .7, D.y - .3, D.z + D.nz * .7), t: 0, R }; try { sfxSet('throw', .4, 1.1, 1.2); } catch (e) {} return true; }
function dvToss(dt) { const T = DVF.toss; if (!T) return; T.t += dt; const u = Math.min(1, T.t / DELIVER.tossT); T.m.position.lerpVectors(T.a, T.b, u); T.m.position.y += Math.sin(u * Math.PI) * 1.2; T.m.rotation.x += dt * 8;
  if (u < 1) return; DVF.toss = null; DVF.foot++; const p = T.b.clone(); p.y = Math.max(p.y, .2); scene.remove(T.m); if (!dvLand(p, 'foot')) { DVF.carry = 1; } }
function dvFootTick(dt) { const P = player; if (typeof player === 'undefined' || !P) return; const J = typeof JETV !== 'undefined' ? JETV : null, ride = !!(J && J.ride);
  if (!DVF.started && model && !(typeof selecting !== 'undefined' && selecting)) { DVF.started = 1; if (DELIVER.startGift) dvGive('start'); }
  if (J) { if (DVF.wasRide && !ride) dvGive('sleigh'); DVF.wasRide = ride; }
  if (DELIVER.pickup && !DVF.carry && J && J.bombs) for (const b of J.bombs) if (b.kind === 'gift' && b.sitT > 0 && b.m.position.distanceTo(P.pos) < 1.4) { b.sitT = 0; b.m.visible = false; dvGive('pickup'); break; }
  dvBack(dt); dvToss(dt);
  DVF.door = !ride && DVF.carry && !DVF.toss && DELIVER.on ? dvDoorNear(P) : null; const b = dvBtnEl(), on = !!DVF.door && !(typeof selecting !== 'undefined' && selecting);
  if ((b.style.display === 'flex') !== on) b.style.display = on ? 'flex' : 'none'; }
/* ---- (step 4) the table, live in the perf panel (never saved) */
function dvPerf() { const sec = 'PLAYER & MOVES', tog = (lbl, k) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ': ' + (DELIVER[k] ? 'ON' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DELIVER[k] = DELIVER[k] ? 0 : 1; lb(); }); perfRow(sec, b); };
  tog('DELIVER: PICK UP A MISSED PRESENT ON FOOT', 'pickup'); tog('DELIVER: PRESENTS COUNT ON THE HUD', 'hudOn'); tog('DELIVER: START CARRYING ONE', 'startGift');
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['DELIVER: SAFE HOUSE CHANCE PER CHUNK (new chunks)', 'pChunk', .05, 0, 1], ['DELIVER: MAX LEVELS', 'maxLv', 1, 1, 10],
    ['DELIVER: COOKIES: DOORSTEP / ROOF', 'pay', 1, 0, 40], ['DELIVER: COOKIES: CHIMNEY', 'payChim', 1, 0, 60], ['DELIVER: CHIMNEY RING CATCH (x its size)', 'ringK', .05, .5, 3], ['DELIVER: CHIMNEY RING HEIGHT WINDOW (m)', 'ringY', .1, .2, 4],
    ['DELIVER: DOORSTEP REACH (m)', 'doorR', .1, .5, 6], ['DELIVER: ON-FOOT DELIVER REACH (m)', 'footR', .1, .5, 6], ['DELIVER: MISSED PRESENT STAYS (s)', 'sitT', 1, 0, 120], ['DELIVER: FAMILY AT THE WINDOW (s)', 'famT', .5, .5, 12],
    ['DELIVER: PRESENT ICON HEIGHT (m)', 'iconY', .1, 0, 8], ['DELIVER: PRESENT ICON SIZE', 'iconS', .1, .4, 5], ['DELIVER: CONFETTI', 'confetti', 5, 0, 150]])
    perfStep(l, () => DELIVER[k], v => { DELIVER[k] = v; }, st, lo, hi, v => (+v).toFixed(st < 1 ? 2 : 0), sec);
  const c = document.createElement('button'); c.textContent = 'DELIVER: COPY THE TABLE (JSON)'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const j = JSON.stringify(DELIVER);
    try { navigator.clipboard.writeText(j).then(() => { c.textContent = 'COPIED'; }, () => { c.textContent = j.slice(0, 60) + '...'; }); } catch (er) { console.log(j); } setTimeout(() => { c.textContent = 'DELIVER: COPY THE TABLE (JSON)'; }, 1800); }); perfRow(sec, c); }
/* ---- the minimap: a little present on each safe house */
function shMapMarks(g, sx, sy, Cx, Cy, Rp, sc) { for (const R of SAFEH) { if (R.done) continue; const x = sx(R.x, R.z), y = sy(R.x, R.z); if (Rp && Math.hypot(x - Cx, y - Cy) > Rp - 4) continue; const r = 3.6 * (sc || 1);
    g.fillStyle = DELIVER.mapCol; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeRect(x - r, y - r, 2 * r, 2 * r);
    g.fillStyle = DELIVER.mapRib; g.fillRect(x - r * .22, y - r, r * .44, 2 * r); g.fillRect(x - r, y - r * .22, 2 * r, r * .44); } }
setTimeout(() => {
  if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { const e = m && m.e; if (e === 'dv' || e === 'dn' || e === 'dl') { try { if (String(m.id) !== String(NET.myId)) dvNetIn(String(m.id), m); } catch (er) {} return; } return f.apply(this, arguments); })(netEvent3);
  if (typeof mapMarks === 'function') mapMarks = (f => function (g, sx, sy, Cx, Cy, Rp, sc) { const r = f.apply(this, arguments); try { shMapMarks(g, sx, sy, Cx, Cy, Rp, sc); } catch (e) {} return r; })(mapMarks);
  if (typeof update === 'function') update = (f => function (dt) { const r = f.apply(this, arguments); try { safeTick(Math.min(.1, dt || 0)); } catch (e) { if (!DELIVER.err) { DELIVER.err = 1; console.warn('safehouses', e); } } return r; })(update);
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lb = () => b.textContent = 'SAFE HOUSES: ' + (DELIVER.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DELIVER.on = !DELIVER.on; try { localStorage.setItem('santa.safehouses', DELIVER.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); dvPerf(); }
  if (window.JAX) window.JAX.deliver = { DELIVER, SAFEH, SAFEM, pending: () => HOUSEC.length, kinds: () => SAFEM.kinds, no: () => SAFEM.no, land: (x, y, z) => dvLand(new THREE.Vector3(x, y, z), 'debug'), DVNET, count: () => dvCount(), DVF, foot: () => dvFootGo(), give: () => dvGive('debug'), list: () => SAFEH.map(R => ({ hid: R.hid, done: R.done || '', id: R.id, x: +R.x.toFixed(1), z: +R.z.toFixed(1), style: R.style, lv: R.lv, roof: R.roof, doors: R.doors.length })) };
}, 0);
