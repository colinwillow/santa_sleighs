/* ===== 12w_deliver: SAFE HOUSES + PRESENT DELIVERY (DESIGN.md, 'Deliver = drop presents at safe houses'). Lane E.
   Step 1 (b141): SAFE HOUSES. As the city streams in, every generated building (02 megaEmit: its tiles, door faces and roof) is recorded; a
   spread-out few (DELIVER.p of the candidates, none within DELIVER.gap of another, none with a snowman within DELIVER.clearR) become SAFE
   HOUSES: warm lit window panes on every outside face, a wreath + a warm lamp over each door, a floating PRESENT icon over the roof, a gold
   TARGET RING on the roof (the chimney target: the top of a tile roof, or the deck of the tallest tile), and a present glyph on the minimap.
   Outside only (lane F makes the one house you go into). Records: SAFEH[i] = { sid, ch, x, z, roof, ring, doors, g, ... }; they go with
   their chunk. Hooks (no other lane's file edited): megaEmit and mapMarks are wrapped here. Perf 'SAFE HOUSES' (santa.safehouses).
   Debug: JAX.deliver. Next: the PRESENT drop (the sleigh's third drop), DELIVERED, cookies, the on-foot carry. ===== */
const DELIVER = {
  on: (() => { try { return localStorage.getItem('santa.safehouses') !== '0'; } catch (e) { return true; } })(),
  p: .7,             /* share of the candidate buildings that become safe houses (before the gap rule) */
  gap: 46,            /* no safe house within this of another (m) */
  clearR: 12,         /* a live snowman this close when the house is set up: not safe */
  maxLv: 5,           /* candidates: at most this many levels (a short tower counts; no sky towers) */
  minTiles: 2,
  win: 0xffb55a,      /* the warm window glow */
  winW: 1.0, winH: 1.0, winOut: .03,
  lamp: 0xffc070,
  iconY: 2.6, iconS: 1.9, iconFar: 160, iconGrow: .03,   /* the floating present: metres over the roof, size, shown within (m), grows with range */
  ringR: .9, ringRdeck: 1.25, ringCol: 0xffd36a,
  mapCol: '#e8242c', mapRib: '#ffd36a',
};
const SAFEH = [], HOUSEC = [];
const SAFEM = { made: 0, seen: 0, tex: null, winMat: null, ringMat: null, wreath: null };
/* ---- recording: every building the generator emits (its own plan + where in the world) */
function shRecord(Pl, out) { try {
    const T = MEGA.tile, Lc = MEGA.lvl, C = CELL, H = Pl.H; let lv = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [t, h] of H) { const [a, b] = t.split(',').map(Number); lv = Math.max(lv, h); x0 = Math.min(x0, (Pl.I0 + a * T) * C); x1 = Math.max(x1, (Pl.I0 + a * T + T) * C); z0 = Math.min(z0, (Pl.K0 + b * T) * C); z1 = Math.max(z1, (Pl.K0 + b * T + T) * C); }
    const st = Pl.st && Object.keys(MSTYLE).find(k => MSTYLE[k] === Pl.st), rec = { Pl, ch: CUR, sid: CUR && CUR.sids ? CUR.sids[CUR.sids.length - 1] : 0, x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, lv, tiles: H.size, style: st || Pl.pal.name, hat: !!(Pl.st && Pl.st.hat), tower: !!Pl.tower };
    HOUSEC.push(rec); SAFEM.seen++; const k = rec.style + ' lv' + rec.lv + (rec.tower ? ' tower' : ''); (SAFEM.kinds || (SAFEM.kinds = {}))[k] = (SAFEM.kinds[k] || 0) + 1; } catch (e) { if (!SAFEM.recErr) { SAFEM.recErr = 1; console.warn('safehouse record', e); } } }
megaEmit = (f => function (Pl, skip) { const r = f.apply(this, arguments); if (recording) shRecord(Pl, r); return r; })(megaEmit);   /* (city blocks pass their bridge skip set: still a building) */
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
      gs.push(g); } }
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
  scene.add(g); R.safe = true; R.id = ++SAFEM.made; R.t = Math.random() * 9; SAFEH.push(R); }
function shDrop(R) { const i = SAFEH.indexOf(R); if (i >= 0) SAFEH.splice(i, 1); if (R.g) { scene.remove(R.g); try { if (R.win) R.win.geometry.dispose(); R.ring.geometry.dispose(); R.icon.material.dispose(); } catch (e) {} R.g = null; } R.safe = false; }   /* (the wreath + the textures are shared: kept) */
function shAlive(R) { return !!R.ch && chunks.get(R.ch.cx + ',' + R.ch.cz) === R.ch; }
/* ---- every frame: pick new ones out of the freshly recorded, drop the unloaded, bob the icons */
function safeTick(dt) { if (!DELIVER.on) { HOUSEC.length = 0; if (SAFEH.length) for (const R of SAFEH.slice()) shDrop(R); return; } if (typeof selecting !== 'undefined' && selecting) return;
  const no = SAFEM.no || (SAFEM.no = { gone: 0, kind: 0, roll: 0, gap: 0, snow: 0 });
  for (let n = 0; n < 6 && HOUSEC.length; n++) { const R = HOUSEC.shift(); if (!shAlive(R)) { no.gone++; continue; } if (!shCandidate(R)) { no.kind++; continue; }
    if (hash01((Math.round(R.x) * 73 + Math.round(R.z) * 151) % 99991 + 7) > DELIVER.p) { no.roll++; continue; }
    if (SAFEH.some(S => Math.hypot(S.x - R.x, S.z - R.z) < DELIVER.gap)) { no.gap++; continue; } if (shSnowNear(R.x, R.z, DELIVER.clearR)) { no.snow++; continue; } shBuild(R); }
  const cam = typeof camera !== 'undefined' ? camera : null;
  for (let i = SAFEH.length - 1; i >= 0; i--) { const R = SAFEH[i]; if (!shAlive(R)) { shDrop(R); continue; } R.t += dt;
    const d = cam ? cam.position.distanceTo(R.icon.position) : 0, s = DELIVER.iconS * Math.max(1, d * DELIVER.iconGrow); R.icon.visible = d < DELIVER.iconFar;
    R.icon.scale.set(s, s, 1); R.icon.position.y = R.roof.y + DELIVER.iconY + Math.sin(R.t * 1.8) * .25; R.icon.material.rotation = Math.sin(R.t * 1.3) * .08;
    R.ring.scale.setScalar(1 + Math.sin(R.t * 3) * .06); }
  if (SAFEM.ringMat) SAFEM.ringMat.opacity = .6 + .25 * Math.sin(performance.now() * .004); }
/* ---- the minimap: a little present on each safe house */
function shMapMarks(g, sx, sy, Cx, Cy, Rp, sc) { for (const R of SAFEH) { const x = sx(R.x, R.z), y = sy(R.x, R.z); if (Rp && Math.hypot(x - Cx, y - Cy) > Rp - 4) continue; const r = 3.6 * (sc || 1);
    g.fillStyle = DELIVER.mapCol; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeRect(x - r, y - r, 2 * r, 2 * r);
    g.fillStyle = DELIVER.mapRib; g.fillRect(x - r * .22, y - r, r * .44, 2 * r); g.fillRect(x - r, y - r * .22, 2 * r, r * .44); } }
setTimeout(() => {
  if (typeof mapMarks === 'function') mapMarks = (f => function (g, sx, sy, Cx, Cy, Rp, sc) { const r = f.apply(this, arguments); try { shMapMarks(g, sx, sy, Cx, Cy, Rp, sc); } catch (e) {} return r; })(mapMarks);
  if (typeof update === 'function') update = (f => function (dt) { const r = f.apply(this, arguments); try { safeTick(Math.min(.1, dt || 0)); } catch (e) { if (!DELIVER.err) { DELIVER.err = 1; console.warn('safehouses', e); } } return r; })(update);
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lb = () => b.textContent = 'SAFE HOUSES: ' + (DELIVER.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DELIVER.on = !DELIVER.on; try { localStorage.setItem('santa.safehouses', DELIVER.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.deliver = { DELIVER, SAFEH, SAFEM, pending: () => HOUSEC.length, kinds: () => SAFEM.kinds, no: () => SAFEM.no, list: () => SAFEH.map(R => ({ id: R.id, x: +R.x.toFixed(1), z: +R.z.toFixed(1), style: R.style, lv: R.lv, roof: R.roof, doors: R.doors.length })) };
}, 0);
