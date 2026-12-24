// ================================================================ THE NICE WEAPONS IN THE GAME (pieces/weapons_nice, docs/areas/weapons_nice.md "In the game")
// What every one of them needs: niceLoad = its piece, loaded beside the game (own module, the same three.js); niceFrame = how a piece sits in his fist; NICE.world = one group at
// the scene's origin for what a gun leaves behind; niceIcon = its line drawing in the weapon rack. The guns themselves live in their own files (the Gatling: 09k).
const NICE = { base: new URL('pieces/weapons_nice/', document.baseURI).href, world: null, mods: {} };
function niceWorld() { if (!NICE.world) { NICE.world = new THREE.Group(); NICE.world.name = 'nice fx'; scene.add(NICE.world); } return NICE.world; }
/* the piece, ready to hold. q LOW = no ink (a phone short of memory) */
async function niceLoad(id) { const m = await import(NICE.base + id + '/index.js?v=' + BUILD), p = await m.make({ showroom: false, world: niceWorld(), quality: typeof MEMSAFE !== 'undefined' && MEMSAFE.low ? 'LOW' : 'HIGH', time: 'NIGHT' }); p.held = true; NICE.mods[id] = p; return p; }
/* a piece points along +z, up +y, its handle along grip.line; the game's gun mount wants the barrel on -X and the handle on -Y */
function niceFrame(o, line) { const t = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), d = new THREE.Vector3(...(line || [0, -1, 0])).normalize().applyQuaternion(t);
  o.quaternion.setFromUnitVectors(d, new THREE.Vector3(0, -1, 0)).multiply(t); return o; }
/* two groups that move as one: `root` is what the rest of the game knows (sent online, hidden on a KO), it holds a frozen copy only the OTHER phones draw (layers off here);
   `view` is the living piece, drawn here, shown whenever root is. root.userData.niceNet marks it for the far side (niceNetShow) */
function niceTwin(name, piece) { const root = new THREE.Group(), view = new THREE.Group(), frame = niceFrame(new THREE.Group(), piece.grip.line), vf = niceFrame(new THREE.Group(), piece.grip.line); root.name = name; view.name = name + ' view'; root.add(frame); view.add(vf); vf.add(piece.root); piece.root.position.set(0, 0, 0);
  const pts = {}; for (const [k, at] of [['grip', [0, 0, 0]], ['muzzle', piece.grip.muzzle]]) { const o = new THREE.Object3D(); o.name = k; o.position.set(...at); frame.add(o); pts[k] = o; }
  Object.defineProperty(view, 'visible', { get: () => root.visible, set() {} }); view.matrixAutoUpdate = false; root.visible = false; root.userData.niceNet = 1; scene.add(root); scene.add(view);
  if (piece.freeze) { const F = piece.freeze(); for (const m of F.still) frame.add(m); if (F.turn.length) { const ax = new THREE.Group(), bar = new THREE.Group(); ax.position.set(...F.at); ax.rotation.y = -Math.PI / 2; bar.name = 'barrels'; ax.add(bar); frame.add(ax); for (const m of F.turn) { m.rotation.y = Math.PI / 2; bar.add(m); } }
    frame.traverse(o => { if (o.isMesh) o.layers.disableAll(); }); }
  try { slTag(root, 'gun'); slTag(view, 'gun'); } catch (e) {}
  return { root, view, pts, fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(frame.quaternion), sync() { root.updateMatrixWorld(true); view.matrix.copy(root.matrixWorld); view.updateMatrixWorld(true); } }; }
/* the far side: another player's copy of a twin is drawn (its meshes were cloned with their layers off) */
function niceNetShow(o) { if (!o || o.userData.niceSeen) return; o.userData.niceSeen = 1; if (o.userData.niceNet) o.traverse(x => { if (x.isMesh) x.layers.set(0); }); }
/* the HUD icon: the gun's slot in the weapon rack (#wswap; the round buttons copy it) gets a white line drawing, or its own old one back (k '') */
const NICEICON = {
  gatling: '<path d="M4 7.5q0-3 3-3h11v9H7q-3 0-3-3z M18 6h23v6H18 M18 9h23 M41 4.8h3v8.4h-3z M29.5 6v6 M9 4.5q2-3 5 0 M2.5 13.5q1.500 3.500 5 3.500h17q4 0 4.500-3.500 M9 17v3.500 M23 17v3.500 M3 20.500h29q5 0 5-3.300 0-2.200-2.200-2.200"/>' };
const NICESLOT = {};
function niceIcon(slot, k) { const S = NICESLOT[slot] || (NICESLOT[slot] = { k: '', old: null }); if (S.k === k) return; const v = document.querySelector('#wswap [data-w="' + slot + '"] svg'); if (!v) return; if (S.old === null) S.old = v.innerHTML;
  S.k = k; v.innerHTML = k ? '<g fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + NICEICON[k] + '</g>' : S.old; if (typeof WPAIR !== 'undefined') WPAIR.key = ''; }
setTimeout(() => { if (window.JAX) window.JAX.nice = { NICE, niceLoad }; }, 0);
