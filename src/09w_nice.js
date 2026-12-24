// ================================================================ THE NICE WEAPONS IN THE GAME (pieces/weapons_nice, docs/areas/weapons_nice.md "In the game")
// What every one of them needs: niceLoad = its piece, through the shared loader; niceFrame = how a piece sits in his fist; NICE.world = one group at
// the scene's origin for what a gun leaves behind; niceIcon = its line drawing in the weapon rack. The guns themselves live in their own files (the Gatling: 09k).
const NICE = { world: null, mods: {} };
function niceWorld() { if (!NICE.world) { NICE.world = new THREE.Group(); NICE.world.name = 'nice fx'; scene.add(NICE.world); } return NICE.world; }
/* the piece, ready to hold, through the shared loader (12p_pieces: LOW on a phone = no ink) */
async function niceLoad(id) { const X = await PCS.make('nice-' + id, { world: niceWorld() }), p = X.api; p.held = true; NICE.mods[id] = p; return p; }
/* a piece points along +z, up +y, its handle along grip.line; the game's gun mount wants the barrel on -X and the handle on -Y */
function niceFrame(o, line) { const t = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), d = new THREE.Vector3(...(line || [0, -1, 0])).normalize().applyQuaternion(t);
  o.quaternion.setFromUnitVectors(d, new THREE.Vector3(0, -1, 0)).multiply(t); return o; }
/* two groups that move as one: `root` is what the rest of the game knows (sent online, hidden on a KO), it holds a frozen copy only the OTHER phones draw (layers off here);
   `view` is the living piece, drawn here, shown whenever root is. root.userData.niceNet marks it for the far side (niceNetShow) */
function niceTwin(name, piece) { const root = new THREE.Group(), view = new THREE.Group(), frame = niceFrame(new THREE.Group(), piece.grip.line), vf = niceFrame(new THREE.Group(), piece.grip.line); root.name = name; view.name = name + ' view'; root.add(frame); view.add(vf); vf.add(piece.root); piece.root.position.set(0, 0, 0);
  const pts = {}; for (const [k, at] of [['grip', [0, 0, 0]], ['muzzle', piece.grip.muzzle]]) { const o = new THREE.Object3D(); o.name = k; o.position.set(...at); frame.add(o); pts[k] = o; }
  Object.defineProperty(view, 'visible', { get: () => root.visible && !selecting, set() {} }); view.matrixAutoUpdate = false; root.visible = false; root.userData.niceNet = 1; scene.add(root); scene.add(view);
  if (piece.freeze) { const F = piece.freeze(); for (const m of F.still) frame.add(m); if (F.turn.length) { const ax = new THREE.Group(), bar = new THREE.Group(); ax.position.set(...F.at); ax.rotation.y = -Math.PI / 2; bar.name = 'barrels'; ax.add(bar); frame.add(ax); for (const m of F.turn) { m.rotation.y = Math.PI / 2; bar.add(m); } }
    frame.traverse(o => { if (o.isMesh) o.layers.disableAll(); }); }
  /* any copy of it (a friend's screen, a bot's hand, the gun lying in the street) is a drawn one */
  root.clone = function (deep) { const c = new THREE.Group().copy(this, deep); c.traverse(x => { if (x.isMesh) x.layers.set(0); }); return c; };
  try { slTag(root, 'gun'); slTag(view, 'gun'); } catch (e) {}
  return { root, view, pts, fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(frame.quaternion), sync() { root.updateMatrixWorld(true); view.matrix.copy(root.matrixWorld); view.updateMatrixWorld(true); } }; }
/* the far side: another player's copy of a twin is drawn (its meshes were cloned with their layers off) */
function niceNetShow(o) { if (!o || o.userData.niceSeen) return; o.userData.niceSeen = 1; if (o.userData.niceNet) o.traverse(x => { if (x.isMesh) x.layers.set(0); }); }
/* A LONG GUN (held as the rifle). niceLong at boot: a stub in longGun, in a fixed place in the tree, so the game's own code shows, hides and aims it like any LONG gun; the real gun follows the stub.
   L = { key, id, stub, long, twin, piece, use(on) }; use(true) loads it the first time and puts it in LONG[key], use(false) puts the old gun back */
const NICELONG = [];
var NICELS = false;
function niceLong(key, id, after) { const stub = new THREE.Group(), L = { key, id, stub, twin: null, piece: null, on: false, old: undefined, held: false }; stub.name = 'nice ' + id; stub.add(new THREE.Object3D()); stub.visible = false; longGun.add(stub); NICELONG.push(L);
  stub.clone = function () { return L.twin.root.clone(true); };
  L.use = async on => { L.want = on; if (on && !L.twin) { const p = await niceLoad(id); L.piece = p; L.twin = niceTwin(id, p); L.long = { obj: stub, inner: new THREE.Object3D(), muzzle: new THREE.Vector3(...p.grip.muzzle).applyQuaternion(L.twin.pts.grip.parent.quaternion), bar: L.twin.fwd.clone() }; try { renderer.compileAsync(L.twin.view, camera, scene); } catch (e) {} }
    if (L.want !== on || on === L.on) return; if (on) { L.old = LONG[key]; if (L.old) L.old.obj.visible = false; LONG[key] = L.long; } else { stub.visible = false; if (L.old) LONG[key] = L.old; else delete LONG[key]; } L.on = on; if (after) after(on); niceRedress(key); };
  return L; }
/* last in the pose chain: the gun goes where its stub is */
function niceLongTick(dt) { for (const L of NICELONG) { if (!L.twin) continue; const R = L.twin.root, up = L.on && !selecting && weapon() === L.key && netShown(L.stub); R.visible = up; if (up) { L.stub.updateWorldMatrix(true, false); L.stub.matrixWorld.decompose(R.position, R.quaternion, R.scale); } if (up && !L.held) L.piece.play('DRAW'); L.held = up; if (L.tick) L.tick(dt, up); if (up) { L.piece.tick(dt); L.twin.sync(); } } }
/* the gun lying in the street: ours, once it is loaded; one that was lying there before gets its new looks */
function niceGround(g) { const L = NICELONG.find(x => x.key === g && x.on); if (L) return L.twin.root; return g === 'mg' && NGAT.on && NGAT.twin && gatGround() ? NGAT.twin.root : null; }
function gatGround() { return GATLING.on && charId === 'santa'; }
function niceRedress(g) { try { for (const D of drops) if (D.type === 'weapon' && D.sub === g && !D.pull) { const m = worldGunModel(g); if (!m) continue; const b = D.m.userData.body; b.clear(); b.add(m); D.rim = m.userData.rim; D.hull = m.userData.hull; } } catch (e) { console.warn('[nice] ground', e); } }
{ let last = 0; setTimeout(() => {
  rpgRestIK = (f => function () { const r = f.apply(this, arguments), n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; try { niceLongTick(dt); } catch (e) { if (!NICE.err) { NICE.err = 1; console.warn('[nice] hold', e); } } return r; })(rpgRestIK);
  netGear = (f => function () { const G = f.apply(this, arguments); while (G.length < 10) G.push(null); for (const L of NICELONG) G.push(L.twin ? L.twin.root : null); return G; })(netGear); }, 0); }
/* the HUD icon: the gun's slot in the weapon rack (#wswap; the round buttons copy it) gets a white line drawing, or its own old one back (k '') */
const NICEICON = {
  lights: '<path d="M4 6h17v8H4z M21 8h20 M21 12h20 M41 7v6 M41 10h4 M7 14l-2 7h5l2-7 M25 12l-1 6h4l1-6"/><circle cx="15" cy="10" r="6.500"/><circle cx="15" cy="10" r="1.500"/><path d="M8.500 8q-4 6 2 11 M32 12q1 6 5 6 M37 16.500v4 M33 14.500l-1.500 3.500"/>',
  gatling: '<path d="M4 7.5q0-3 3-3h11v9H7q-3 0-3-3z M18 6h23v6H18 M18 9h23 M41 4.8h3v8.4h-3z M29.5 6v6 M9 4.5q2-3 5 0 M2.5 13.5q1.500 3.500 5 3.500h17q4 0 4.500-3.500 M9 17v3.500 M23 17v3.500 M3 20.500h29q5 0 5-3.300 0-2.200-2.200-2.200"/>' };
const NICESLOT = {};
function niceIcon(slot, k) { const S = NICESLOT[slot] || (NICESLOT[slot] = { k: '', old: null }); if (S.k === k) return; const v = document.querySelector('#wswap [data-w="' + slot + '"] svg'); if (!v) return; if (S.old === null) S.old = v.innerHTML;
  S.k = k; v.innerHTML = k ? '<g fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + NICEICON[k] + '</g>' : S.old; if (typeof WPAIR !== 'undefined') WPAIR.key = ''; }
setTimeout(() => { if (window.JAX) window.JAX.nice = { NICE, niceLoad }; }, 0);
