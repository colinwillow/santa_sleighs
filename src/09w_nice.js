// ================================================================ THE NICE WEAPONS IN THE GAME (pieces/weapons_nice, docs/areas/weapons_nice.md "In the game")
// What every one of them needs: niceLoad = its piece, through the shared loader; niceFrame = how a piece sits in his fist; NICE.world = one group at
// the scene's origin for what a gun leaves behind; niceIcon = its line drawing in the weapon rack. The guns themselves live in their own files (the Gatling: 09k).
const NICE = { world: null, mods: {} };
function niceWorld() { if (!NICE.world) { NICE.world = new THREE.Group(); NICE.world.name = 'nice fx'; scene.add(NICE.world); } return NICE.world; }
/* the piece, ready to hold, through the shared loader (12p_pieces: LOW on a phone = no ink) */
async function niceLoad(id) { const X = await PCS.make(id.includes('-') ? id : 'nice-' + id, { world: niceWorld() }), p = X.api; p.held = true; NICE.mods[id] = p; return p; }
/* a piece points along +z, up +y, its handle along grip.line; the game's gun mount wants the barrel on -X and the handle on -Y */
function niceFrame(o, line) { const t = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), d = new THREE.Vector3(...(line || [0, -1, 0])).normalize().applyQuaternion(t);
  o.quaternion.setFromUnitVectors(d, new THREE.Vector3(0, -1, 0)).multiply(t); return o; }
/* A GUN NOBODY HOLDS IS NOT IN THE SCENE (hidden objects still cost their matrices every frame): showing its root puts root and view in, hiding it takes both out */
function niceInScene(root, view) { let on = false; Object.defineProperty(root, 'visible', { get: () => on, set(v) { v = !!v; if (v === on) return; on = v; if (v) scene.add(root, view); else scene.remove(root, view); } }); }
/* two groups that move as one: `root` is what the rest of the game knows (sent online, hidden on a KO), it holds a frozen copy only the OTHER phones draw (layers off here);
   `view` is the living piece, drawn here, shown whenever root is. root.userData.niceNet marks it for the far side (niceNetShow) */
function niceTwin(name, piece) { const root = new THREE.Group(), view = new THREE.Group(), frame = niceFrame(new THREE.Group(), piece.grip.line), vf = niceFrame(new THREE.Group(), piece.grip.line); root.name = name; view.name = name + ' view'; root.add(frame); view.add(vf); vf.add(piece.root); piece.root.position.set(0, 0, 0);
  const pts = {}; for (const [k, at] of [['grip', [0, 0, 0]], ['muzzle', piece.grip.muzzle]]) { const o = new THREE.Object3D(); o.name = k; o.position.set(...at); frame.add(o); pts[k] = o; }
  Object.defineProperty(view, 'visible', { get: () => root.visible && !selecting, set() {} }); view.matrixAutoUpdate = false; root.userData.niceNet = 1; niceInScene(root, view);
  if (piece.freeze) { const F = piece.freeze(); for (const m of F.still) frame.add(m); if (F.turn.length) { const ax = new THREE.Group(), bar = new THREE.Group(); ax.position.set(...F.at); ax.rotation.y = -Math.PI / 2; bar.name = 'barrels'; ax.add(bar); frame.add(ax); for (const m of F.turn) { m.rotation.y = Math.PI / 2; bar.add(m); } }
    frame.traverse(o => { if (o.isMesh) o.layers.disableAll(); }); }
  /* the pick-up: the same gun folded (09zzd) */
  let ground = null; if (piece.still) { const F = piece.still(); if (F && F.length) { ground = new THREE.Group(); const gf = niceFrame(new THREE.Group(), piece.grip.line); ground.add(gf); for (const m of F) { m.frustumCulled = true; gf.add(m); } } }
  /* any copy of it (a friend's screen, a bot's hand, the gun lying in the street) is a drawn one */
  root.clone = function (deep) { const c = new THREE.Group().copy(this, deep); c.traverse(x => { if (x.isMesh) x.layers.set(0); }); return c; };
  try { slTag(root, 'gun'); slTag(view, 'gun'); } catch (e) {}
  try { renderer.compileAsync(view, camera, scene); } catch (e) {}
  return { root, view, pts, ground, fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(frame.quaternion), sync() { root.updateMatrixWorld(true); view.matrix.copy(root.matrixWorld); view.updateMatrixWorld(true); } }; }
/* the far side: another player's copy of a twin is drawn (its meshes were cloned with their layers off) */
function niceNetShow(o) { if (!o || o.userData.niceSeen) return; o.userData.niceSeen = 1; if (o.userData.niceNet) o.traverse(x => { if (x.isMesh) x.layers.set(0); }); }
/* A LONG GUN (held as the rifle). niceLong at boot: a stub in longGun, in a fixed place in the tree, so the game's own code shows, hides and aims it like any LONG gun; the real gun follows the stub.
   L = { key, id, stub, long, twin, piece, use(on) }; use(true) loads it the first time and puts it in LONG[key], use(false) puts the old gun back */
const NICELONG = [];
var NICELS = false, NICETUBE = false, NICEINK = false, NICEADV = false;
/* L.also = a second weapon the same gun stands for (the organ: the rocket launcher and the heat-seekers) */
const niceIs = (L, w) => !!w && (L.key === w || L.also === w);
function niceLong(key, id, after) { const stub = new THREE.Group(), L = { key, id, stub, twin: null, piece: null, on: false, old: undefined, held: false }; stub.name = 'nice ' + id; stub.add(new THREE.Object3D()); stub.visible = false; longGun.add(stub); NICELONG.push(L);
  stub.clone = function () { return L.twin ? L.twin.root.clone(true) : new THREE.Group(); };
  L.use = async on => { L.want = on; if (on && !L.twin) { const p = await niceLoad(id); L.piece = p; L.twin = niceTwin(id, p); L.long = { obj: stub, inner: new THREE.Object3D(), muzzle: new THREE.Vector3(...p.grip.muzzle).applyQuaternion(L.twin.pts.grip.parent.quaternion), bar: L.twin.fwd.clone() }; try { renderer.compileAsync(L.twin.view, camera, scene); } catch (e) {} }
    if (L.want !== on || on === L.on) return; if (on) { L.old = LONG[key]; if (L.old) L.old.obj.visible = false; LONG[key] = L.long; } else { stub.visible = false; if (L.old) LONG[key] = L.old; else delete LONG[key]; } L.on = on; if (after) after(on); niceRedress(key); };
  return L; }
/* last in the pose chain: the gun goes where its stub is */
function niceLongTick(dt) { for (const L of NICELONG) { if (!L.twin) continue; const R = L.twin.root, up = L.on && !selecting && niceIs(L, weapon()) && netShown(L.stub) && !sawBusy(); R.visible = up; if (up) { L.stub.updateWorldMatrix(true, false); L.stub.matrixWorld.decompose(R.position, R.quaternion, R.scale); if (niceHip()) niceHang(R, L.twin, dt); if (L.size) R.scale.multiplyScalar(L.size); } if (up && !L.held) { L.piece.play('DRAW'); L.idle = 0; } L.held = up; if (L.fold) niceFold(L, up, dt); if (L.tick) L.tick(dt, up); if (up) { L.piece.tick(dt); L.twin.sync(); } } }
/* THE HIP CARRY for a big gun (L.hip = true): Santa carries it one-handed, hanging from the right fist, with the minigun's baked clips (09k gatUpper asks niceHip). On anybody else it stays on the rifle hold */
function niceHip() { if (charId !== 'santa' || !model || !RECS.santa || model !== RECS.santa.scene || !act.gat_idle || (typeof RSC !== 'undefined' && RSC.tossT >= 0)) return null; const w = weapon(); return NICELONG.find(L => L.hip && L.on && L.twin && niceIs(L, w)) || null; }
function niceHang(R, T, dt) { const B = gatBones(RECS.santa); if (!B.RightHand) return; if (!T.mount || T.mountOf !== RECS.santa) { T.mountOf = RECS.santa; T.mount = B.RightHand; B.RightHand.traverse(o => { if (o.name === 'weapon_root_right') T.mount = o; }); }
  T.mount.updateWorldMatrix(true, false); T.mount.matrixWorld.decompose(R.position, R.quaternion, R.scale); R.updateMatrixWorld(true); ngatLevel(dt, T); }
/* THE ROW A SHOT BELONGS TO: a held-and-released shot (09 relShot) fires a COPY of the gun's row (its own damage); the copy remembers which row it is */
const gunRow = GN => (GN && GN.of) || GN;
/* THE UNFOLD RULE for a long gun (L.fold = true; docs/areas/weapons_nice.md): open on aim, trigger or reload, folded again 2.5 s after the last of them; no shot while it is still less than half open;
   the muzzle the game knows moves with it. The reload plays the piece's own RELOAD at the game's own length */
const NICEFOLD = { after: 2.5, shoot: .55 };
function niceFold(L, up, dt) { const p = L.piece, r = !!(AR.st && niceIs(L, AR.st.w)); if (!up) { L.rl = false; return; } if (r && !L.rl) p.play('RELOAD'); else if (!r && L.rl && p.s.move === 'RELOAD') p.play('IDLE'); L.rl = r; p.left = AR.mags && AR.cap[weapon()] ? arMag(weapon()) / AR.cap[weapon()] : 1;
  if (input.aiming || input.firing || r) { L.idle = 0; p.want(1); } else if (player.grounded && !(player.hitT > 0) && (L.idle += dt) > NICEFOLD.after) p.want(0);
  /* only while he pulls the trigger: held up all the time it told the game he was shooting, and every jump with a folded gun became the shooting hang (floating on jet flames, gun up) */ if (p.open < NICEFOLD.shoot && (input.firing || input.aiming)) player.fireCd = Math.max(player.fireCd, .04); const m = p.grip.muzzle; L.twin.pts.muzzle.position.set(m[0], m[1], p.mz); L.long.muzzle.set(m[0], m[1], p.mz).multiplyScalar(L.size || 1).applyQuaternion(L.twin.pts.grip.parent.quaternion); }
/* the gun lying in the street: ours, once it is loaded; one that was lying there before gets its new looks */
function niceGround(g) { const L = NICELONG.find(x => niceIs(x, g) && x.on); if (L) return L.twin.ground || L.twin.root; if (typeof CAPP !== 'undefined' && CAPP.live && (g === 'pistol' || g === 'dual' || g === 'uzi')) return g === 'uzi' ? CAPP.U : CAPP.A; return g === 'mg' && NGAT.on && NGAT.twin && gatGround() ? NGAT.twin.ground || NGAT.twin.root : null; }
function gatGround() { return GATLING.on && charId === 'santa'; }
function niceRedress(g) { try { for (const D of drops) if (D.type === 'weapon' && D.sub === g && !D.pull) { const m = worldGunModel(g); if (!m) continue; const b = D.m.userData.body; b.clear(); b.add(m); D.rim = m.userData.rim; D.hull = m.userData.hull; } } catch (e) { console.warn('[nice] ground', e); } }
{ let last = 0; setTimeout(() => {
  rpgRestIK = (f => function () { const r = f.apply(this, arguments), n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; try { niceLongTick(dt); } catch (e) { if (!NICE.err) { NICE.err = 1; console.warn('[nice] hold', e); } } return r; })(rpgRestIK);
  relShot = (f => function (dir, GN) { const r = f.apply(this, arguments); if (r !== GN && r) r.of = GN.of || GN; return r; })(relShot);
  netGear = (f => function () { const G = f.apply(this, arguments); while (G.length < 10) G.push(null); for (const L of NICELONG) G.push(L.twin ? L.twin.root : null); return G; })(netGear); }, 0); }
/* the HUD icon: the gun's slot in the weapon rack (#wswap; the round buttons copy it) gets a white line drawing, or its own old one back (k '') */
const NICEICON = {
  organ: '<path d="M4 12l8-6 8 6v9H4z M4 12h16 M8 21v-5h8v5 M12 6V2 M20 17l7 2 M20 15h9 M20 13l9-3 M20 12l7-6"/><path d="M27 17l5 3-1.500 2-5-2z M29 13h6v3.500h-6z M28 8l6-2 1 3-6 2z M26 4l5-4 2 2.500-5 4z M38 5l3-2 M39 9h4 M38 15l4 1 M35 20l4 2"/>',
  organ2: '<path d="M4 12l8-6 8 6v9H4z M4 12h16 M8 21v-5h8v5 M12 6V2 M20 17l6 2 M20 14h7 M20 12l6-4"/><circle cx="38" cy="12" r="6"/><path d="M38 3v5 M38 16v5 M29 12h5 M42 12h5"/>',
  fire: '<path d="M10 9h28v3H10z M13 12h22v10H13z M18 22v-5q6-6 12 0v5 M24 21q-4-3 0-7q4 4 0 7"/><path d="M30 9l4-6 6 3-3 5"/>',
  advent: '<path d="M12 21A19 19 0 0 1 14 3 M12 21L15 2 M12 21L24 3 M12 21L31 8 M12 21L34 16 M12 21L34 22 M15 2Q34 3 34 22 M13 11Q23 12 24 21"/><circle cx="12" cy="20" r="2.500"/><path d="M38 6h4 M39 11h5 M39 16h4"/>',
  cap: '<path d="M12 7h9v7h-9z M21 8h9v5h-9z M23 8l-2 5 M27 8l-2 5 M14 14l-2 7h5l2-7 M19 14q0 3 3 2.500 M30 7h7v7h-7z M37 9l5-4v11l-5-4 M33 7v7"/><circle cx="9" cy="5" r="2.500"/>',
  pop: '<path d="M12 7h9v7h-9z M21 8h17v5H21z M24 8l-2 5 M29 8l-2 5 M34 8l-2 5 M14 14l-2 7h5l2-7 M38 7h3v7h-3"/><circle cx="27" cy="17" r="4"/><path d="M27 13v8 M23 17h8"/><circle cx="9" cy="5" r="2.500"/>',
  orn: '<path d="M4 9h16v5H4z M7 14l-2 7h5l2-7 M33 8a7 7 0 0 1 0 8"/><circle cx="26" cy="7" r="4.500"/><circle cx="26" cy="17" r="4.500"/><path d="M26 2.500v-2 M21.500 7q4.500 3 9 0 M22 16l8 2 M36 5l4-2 M37 12h5 M36 19l4 2"/>',
  candy: '<path d="M10 7h28v4H10z M10 13h28v4H10z M16 7l-3 4 M23 7l-3 4 M30 7l-3 4 M37 7l-3 4 M16 13l-3 4 M23 13l-3 4 M30 13l-3 4 M37 13l-3 4 M38 6h3v12h-3 M10 8Q4 9 5 15t-2 6"/>',
  nut: '<path d="M29 9h13v9H29z M31 9V3h9v6 M29 9h15 M33 12.500h.5 M38 12.500h.5 M31 15.500h9 M31 18l1 4h7l1-4 M29 8H12q-3 0-3 3.500t3 3.500h17 M9 9H3v6h6 M27 5.500l-3 5 3 5 M16 15l-2 6h4l1-6"/>',
  lights: '<path d="M4 6h17v8H4z M21 8h20 M21 12h20 M41 7v6 M41 10h4 M7 14l-2 7h5l2-7 M25 12l-1 6h4l1-6"/><circle cx="15" cy="10" r="6.500"/><circle cx="15" cy="10" r="1.500"/><path d="M8.500 8q-4 6 2 11 M32 12q1 6 5 6 M37 16.500v4 M33 14.500l-1.500 3.500"/>',
  gatling: '<path d="M4 7.5q0-3 3-3h11v9H7q-3 0-3-3z M18 6h23v6H18 M18 9h23 M41 4.8h3v8.4h-3z M29.5 6v6 M9 4.5q2-3 5 0 M2.5 13.5q1.500 3.500 5 3.500h17q4 0 4.500-3.500 M9 17v3.500 M23 17v3.500 M3 20.500h29q5 0 5-3.300 0-2.200-2.200-2.200"/>' };
const NICESLOT = {};
function niceIcon(slot, k) { const S = NICESLOT[slot] || (NICESLOT[slot] = { k: '', old: null }); if (S.k === k) return; const v = document.querySelector('#wswap [data-w="' + slot + '"] svg'); if (!v) return; if (S.old === null) { S.old = v.innerHTML; S.css = v.getAttribute('style') || ''; } v.setAttribute('style', k ? '' : S.css);
  S.k = k; v.innerHTML = k ? '<g fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + NICEICON[k] + '</g>' : S.old; if (typeof WPAIR !== 'undefined') WPAIR.key = ''; }
setTimeout(() => { if (window.JAX) window.JAX.nice = { NICE, niceLoad }; }, 0);
