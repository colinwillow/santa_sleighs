// SLICE 1 -- THE ARCH GATE (his, build 54: "start building the level slice from the kit"; images/reference/kit_scene.webp + kit_sheet_*).
// ~10 seconds of play, built ONLY from kit.js pieces, straight ahead of the spawn (+Z), at the south end of home:
//   ENTRY PLAZA (trim tiles, the spawn) -> through the big STONE ARCH in a 2 m wall (vent / pipe / window / tech modules, banners,
//   a lantern hung in the arch) -> COURTYARD (a stone path leads to the tier; crates, tank, terminal, glass tubes) -> the RAISED TIER 2 m up
//   (a double jump, or the zigzag stair up the 1 m terrace; two golems and a barrel are placed by main.js) -> the TOWER, 8 m, a cyan
//   WATERFALL pouring from its top into a basin, and a JUMP PAD beside it that throws him onto the railed lookout.
// Data first: PLACE is the whole layout (stable ids = row order), `build` is a pure function of it. Static pieces merge by material
// (a handful of draws); animated ones (pad, fan, lantern, banner, tubes) stay live. Colliders are boxes from each piece's size.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { KIT, kitBuild, kitMats } from './kit.js?v=63';

// (build 610, THE PLUS: his "it's gonna be lopsided; move it out to match") the whole slice -- the Gate arm -- sits SLICE.dz further south than it was
// built: every placement, cell, collider and the waterfall go through DZ; its tower faces the hub across the S avenue, its spawn ~72 m out
const DZ = -28;
export const SLICE = { x: 0, z: -46 + DZ, spawn: [0, 0, -44.5 + DZ], padV: 20, dz: DZ,
  /* (Santa b222) THE GATE (arch + its flanking walls, section 2) is OFF by default: lane G's winter street lies south of the spawn and he now lands facing it,
     so the gate, just north of the spawn, stood between the follow camera and him and walled in his first view. santa.gate = '1' builds it again (the A/B) */
  gate: (() => { try { return localStorage.getItem('santa.gate') === '1'; } catch (e) { return false; } })() };
// [id, x, y, z, rotY (quarter turns), extra]  -- world metres; +Z is "forward" (toward the tower)
const R = 1; // a quarter turn
function layout() {
  const L = [];
  const p = (id, x, y, z, r = 0, o = {}) => L.push([id, x, y, z + DZ, r, o]);
  // C: a BREAKABLE box of .5 m cells (family fam, structure grp), centred x / z, floor y, size w x h x d metres
  const C = (fam, x, y, z, w, h, d, grp) => { for (let a = 0; a < w * 2; a++) for (let b = 0; b < h * 2; b++) for (let c = 0; c < d * 2; c++)
    { const f = typeof fam === 'function' ? fam(a, b, c) : fam; if (f) CELLS.push([Math.round((x - w / 2) * 2) + a, Math.round(y * 2) + b, Math.round((z + DZ - d / 2) * 2) + c, f, grp]); } }; // a null family = no cell (rooms, doorways)
  // 1. ENTRY PLAZA: 6 x 4 trim tiles
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) p('floor_trim', -2.5 + i, 0, -45.5 + k);
  if (SLICE.gate) {
  // 2. THE GATE: the arch at z -40, flanked by 2-high walls of mixed modules, end pillars with banners
  // (build 603, his: "you shoot it and particles appear... but it's one solid piece... then the whole thing disappears at once. It needs to be made of
  // individual blocks"): THE ARCH IS CELLS now, the gate walls' own breakable .5 m blocks (structure 'gateA'): two pillars (moss / stone courses, an
  // orange cap course), a stepped ring, an orange keystone. Each block breaks on its own; what loses its way to the ground falls (02 collapse); it regrows.
  C((a, b) => { const x = -1.25 + a * .5, ax = Math.abs(x);
    if (b <= 2) return ax >= 1 ? (b === 1 ? 'stone' : 'moss') : null;        // the pillars, 1.5 m, the doorway between
    if (b === 3) return ax >= 1 ? 'orange' : null;                            // the gold cap course
    if (b === 4) return ax >= .5 ? 'stone' : null;                            // the ring's shoulders
    return ax >= 1 ? null : ax < .5 ? 'orange' : 'stone'; },                  // the crown: rounded corners, the keystone
    0, 0, -40, 3, 3, 1, 'gateA');
  const mods = [['wall', 'wall_panel'], ['wall_vent', 'wall'], ['wall', 'window'], ['wall_pipe', 'wall_panel'], ['wall_tech', 'wall'], ['wall', 'stone_moss']];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = s * (2 + i), [lo, hi] = mods[s < 0 ? i : (i + 3) % 6], side = s < 0 ? 'gateL' : 'gateR';
    // (build 63: the plain modules are BREAKABLE cells -- on the .5 grid, so the wall sits at z -40.25; the detailed modules stay set pieces)
    const put = (id, y) => id === 'wall' ? C('stone', x, y, -40.25, 1, 1, .5, side) : p(id, x, y, -40.25);
    put(lo, 0); put(hi === 'stone_moss' ? 'wall' : hi, 1);
    if (i === 2 || i === 5) put('wall', 2); // a broken top course: some modules stand a course higher
  }
  for (const s of [-1, 1]) { p('pillar', s * 7.75, 0, -40); p('banner', s * 7.75, .3, -40.3, 2); p('banner', s * 2, .9, -40.3, 2); }
  p('lantern', 0, 1.4, -40);
  }
  // 3. COURTYARD: a stone path two tiles wide, crates, a tank, a terminal, glass tubes framing the tier stair
  for (let k = 0; k < 9; k++) for (const x of [-.5, .5]) p('floor', x, 0, -38.5 + k);
  p('crates', -4.2, 0, -36.5, 0); p('crate', 4.4, 0, -33.2, 0); p('crate', 4.6, 1, -33.3, 0);
  p('crate', 6.5, 0, -36, 1); p('crate', -6.8, 0, -33.5, 0); p('crate', -12.6, 0, -24.5, 1); p('crate', -12.9, 0, -19, 0); p('crate', -12.6, 1, -19.1, 1); p('crates', 3.4, 0, -19.6, 1);
  p('tank', 4.5, 0, -36.5); p('terminal', -3, 0, -33.2, 0); p('pipe_glass', -2.3, 0, -31, 0); p('pipe_glass', 2.3, 0, -31, 0);
  // 4. THE TIER: x -8..8, z -30..-24; the left 3 m is a 1 m TERRACE (the stair's landing), the rest 2 m. Faced with wall modules.
  for (let i = 0; i < 16; i++) { const x = -7.5 + i;
    p(i % 5 === 2 ? 'wall_panel' : i % 7 === 4 ? 'wall_pipe' : 'wall', x, 0, -29.75); }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const x = -7.5 + i, z = -29.5 + k;  // the terrace's slabs
    if (x > -7 && z === -27.5) continue;                              // under flight 2
    p('slab', x, .75, z); }
  // (build 63) the tier's UPPER METRE is breakable: stone cells, the top layer tile -- blast a hole and drop through to the solid lower metre
  C((a, b) => b === 1 ? 'tile' : 'stone', 1.5, 1, -27, 13, 1, 6, 'tier');
  // (build 387, his: 'half these stones aren't breakable, particularly the BASE'): the tier's LOWER metre was only an invisible collider -- rubble
  // piled on it for good and it could never be blasted. Now it is stone cells too (the same breakable path), so the whole tier comes down to the ground
  C('stone', 1.5, 0, -26.75, 13, 1, 5.5, 'tier'); // (behind the front facing walls at z -30..-29.5)
  p('stairs', -6.5, 0, -31, 2);          // flight 1: up +Z onto the terrace (1 m)
  p('stairs', -6, 1, -27.5, 3);          // flight 2: up +X from the terrace onto the tier (2 m) -- the zigzag
  for (let k = 0; k < 6; k++) p('wall', -8.25, 0, -29.5 + k, 1);   // the terrace's side face
  for (let k = 0; k < 6; k++) p('wall', 8.25, 0, -29.5 + k, 1);
  for (let i = 0; i < 16; i++) { const x = -7.5 + i; if (Math.abs(x) < 1.6) continue; p('wall', x, 0, -23.75); }
  p('lantern', -3, .8, -30.15); p('lantern', 3, .8, -30.15);
  // the basin under the waterfall: a low stone rim on the tier, the pool surface inside
  for (const x of [-1, 0, 1]) p('stone_big', x, 2, -25.75, 0, { s: [1, .4, .5] });
  for (const x of [-1.25, 1.25]) p('stone_big', x, 2, -24.75, 0, { s: [.5, .4, 1.5] });
  // 5. THE TOWER: x -1.5..1.5, z -24..-21, 8 m. The front is coursed stone (the hero face), the rest one-piece blocks; a lookout on top
  // (build 63) the SHELL is breakable cells; the 1 m CORE column is a solid anchor (so the lookout can be undercut but never lost)
  // (build 87, his MODULAR BUILDING SYSTEM sheet: images/reference/pj_modular_building.png) ONE STYLE, BUILT BY ROLE: a dark foundation
  // course, 1 m corner PILLARS with cyan light strips and grey collars, plain unlit stone walls, a magenta TRIM band at mid height and under
  // the roof, a yellow ROOF course, GLASS windows set into the walls. Cells: a / c 0..5 across, b 0..15 up (.5 m each).
  C((a, b, c) => { const eA = a < 2 || a > 3, eC = c < 2 || c > 3;
    if (b < 2) return 'pj5';                                             // foundation
    if (b === 15) return a === 0 || a === 5 || c === 0 || c === 5 ? 'pj3' : 'pj0'; // roof: a yellow rim course round grey deck plates
    if (b === 14 || b === 8) return 'pj2';                               // trim bands: unbroken all the way round
    if (eA && eC) return (a === 0 || a === 5) && (c === 0 || c === 5) ? 'pj1' : 'pj6'; // corner pillars: the light strips frame the corner edge
    if (!eA && (c === 0 || c === 5) && b >= 10 && b <= 12) return 'pj4'; // upper windows, front + back
    if (!eC && (a === 0 || a === 5) && b >= 3 && b <= 6) return 'pj4';  // lower windows, the sides
    if (!eA && (c === 0 || c === 5) && (b === 4 || b === 5)) return 'pj7'; // vents, low on the front + back
    if (!eC && (a === 0 || a === 5) && (b === 10 || b === 11)) return 'pj8'; // tech panels, high on the sides
    return 'pj0'; }, 0, 0, -22.5, 3, 8, 3, 'tower');
  p('rail', 0, 8, -23.85, 0, { s: [1.4, 1, 1] }); p('rail', 0, 8, -21.15, 0, { s: [1.4, 1, 1] }); p('rail', -1.35, 8, -22.5, 1, { s: [1.3, 1, 1] }); p('rail', 1.35, 8, -22.5, 1, { s: [1.3, 1, 1] });
  p('banner', -1.15, 4.6, -24.08); p('banner', 1.15, 4.6, -24.08);
  // 6. THE OUTPOST (build 90, his CUBIC MODULAR SYSTEM sheet: images/reference/pj_cubic_modular.png): a 6 x 6 m hollow block house, 4 m tall,
  // with a 3 x 3 m glass ENERGY tower on its back-right corner. Same neon style, by role: 1 m corner pillars (yellow-banded caps, OUTPOST.caps
  // in main.js), HAZARD lower course on the sides, ENERGY glass on the sides, a magenta NEON door frame on the front, a magenta trim band,
  // a yellow roof rim round a walkable deck. Cells: a / c 0..11, b 0..7 (.5 m).
  C((a, b, c) => { const eA = a < 2 || a > 9, eC = c < 2 || c > 9, shell = a === 0 || a === 11 || c === 0 || c === 11;
    if (b === 0) return 'pj5';                                               // the floor slab
    if (!shell && b < 7) return null;                                        // the room
    if (b === 7) return a === 0 || a === 11 || c === 0 || c === 11 ? 'pj3' : 'pj0'; // roof: yellow rim, grey deck
    if (b === 6) return 'pj2';                                               // the trim band, all the way round
    if (eA && eC) return (a === 0 || a === 11) && (c === 0 || c === 11) ? 'pj1' : 'pj6';
    if (c === 0) { if (a >= 4 && a <= 7 && b <= 4) return null;             // the doorway
      if (b === 5 && a >= 3 && a <= 8) return 'pj2';                        // its neon frame: a lintel band
      if ((a === 3 || a === 8) && b <= 4) return 'pj9';                     // and two neon jambs
      return b <= 2 ? 'pj10' : 'pj0'; }
    if (b <= 2) return 'pj10';                                               // the hazard course
    if ((a === 0 || a === 11) && c >= 4 && c <= 7 && b >= 3 && b <= 4) return 'pj4'; // energy glass, the sides
    if (c === 11 && a >= 4 && a <= 7 && b >= 3 && b <= 4) return 'pj7';     // vents, the back
    return 'pj0'; }, -8.5, 0, -20.5, 6, 4, 6, 'outpost');
  C((a, b, c) => { const e = (a === 0 || a === 5) && (c === 0 || c === 5), shell = a === 0 || a === 5 || c === 0 || c === 5;
    if (!shell && b < 5) return null;
    if (b === 5) return shell ? 'pj3' : 'pj0'; if (b === 4) return 'pj2';
    if (e) return 'pj1'; if (a === 1 || a === 4 || c === 1 || c === 4) return b === 0 ? 'pj8' : 'pj6';
    return 'pj4'; }, -7, 4, -19, 3, 3, 3, 'outpost_top');
  // the JUMP PAD beside the tower (on the tier, right of the basin)
  p('pad', 3, 2, -25.5);
  p('tank', 6.2, 2, -25.2); p('crate', -4.5, 2, -25.2); p('valve', -2.6, 2, -24.3);
  return L;
}
export const CELLS = []; // [i, j, k, family, group] -- breakable cells on the world's .5 m grid
export const PLACE = layout();

// the waterfall: two scrolling ribbons of painted stripes (additive), a churned foam strip at the foot, a basin surface
function waterfall(top, bottom, z, w) {
  const G = new THREE.Group(), N = 128, cv = document.createElement('canvas'); cv.width = 64; cv.height = N; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, N);
  for (let i = 0; i < 90; i++) { g.globalAlpha = .25 + Math.random() * .5; g.fillStyle = Math.random() < .3 ? '#e8ffff' : '#5ff8f0'; g.fillRect(Math.random() * 64, Math.random() * N, 1 + Math.random() * 4, 8 + Math.random() * 40); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  const mk = (rep, op) => { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rep, (top - bottom) / 2); return new THREE.MeshBasicMaterial({ map: tt, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); };
  const h = top - bottom, layers = [];
  for (const [rep, op, dz, sp] of [[1.5, .9, -.02, 1.6], [2.3, .55, -.12, 2.3]]) {
    const geo = new THREE.PlaneGeometry(w, h, 1, 8); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const v = (pos.getY(i) + h / 2) / h; pos.setZ(i, -(1 - v) * (1 - v) * .5); } // it arcs out from the lip
    const m = new THREE.Mesh(geo, mk(rep, op)); m.position.set(0, bottom + h / 2, z + dz); G.add(m); layers.push([m.material.map, sp]); }
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3, .5), mk(3, .7)); foam.rotation.x = -Math.PI / 2; foam.position.set(0, bottom + .05, z - .55); G.add(foam); layers.push([foam.material.map, .7]);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), kitMats().glass); pool.rotation.x = -Math.PI / 2; pool.position.set(0, bottom + .02, z - .7); G.add(pool);
  G.userData.tick = (tt) => { for (const [map, sp] of layers) map.offset.y = tt * sp; };
  return G;
}

// merge a prop's meshes by material in its own space (the group keeps its transform, visibility, wobble)
function mergeLocal(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), byMat = new Map(), kids = [];
  g.traverse(c => { if (!c.isMesh || Array.isArray(c.material)) return; kids.push(c); let q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    q.applyMatrix4(inv.clone().multiply(c.matrixWorld)); (byMat.get(c.material) || byMat.set(c.material, []).get(c.material)).push(q); });
  for (const c of kids) c.parent.remove(c);
  for (const [mat, gs] of byMat) { const m = new THREE.Mesh(mergeGeometries(gs, false), mat); gs.forEach(x => x.dispose()); g.add(m); }
}
// MERGE THE STILL PARTS OF AN ANIMATED PIECE (frame-rate pass): a fan housing, a conveyor frame, a lantern's body... are 7-12 meshes each, one draw
// apiece, while only one or two of them move. What the piece's tick moves is found by running it at three times and keeping every mesh whose own or a
// parent's transform, or vertices, changed; the rest are merged per material in the piece's own space (identical pieces share the merged geometry).
const STILLGEO = new Map(); // kit id + scale -> Map(material -> geometry)
function mergeStill(G) {
  const ticks = []; G.traverse(c => { if (c.userData.tick) ticks.push(c.userData.tick); });
  const snap = () => { const s = new Map(); G.traverse(o => s.set(o, o.position.toArray().concat(o.quaternion.toArray(), o.scale.toArray(), o.geometry ? [o.geometry.attributes.position.version] : []).join())); return s; };
  const moved = new Set(), s0 = snap();
  for (const [t, dt] of [[.37, .1], [1.91, .2], [4.3, .3]]) { for (const f of ticks) f(t, dt); for (const [o, v] of snap()) if (v !== s0.get(o)) moved.add(o); }
  // a mesh that moves itself stays; any other is merged into its nearest MOVING ancestor (or the piece), in that ancestor's space
  const anchor = c => { for (let n = c.parent; n && n !== G; n = n.parent) if (moved.has(n)) return n; return G; };
  G.updateMatrixWorld(true); const sets = new Map(), aIdx = new Map(); let ai = 0;
  G.traverse(c => { if (!c.isMesh || c.isSkinnedMesh || c.isInstancedMesh || Array.isArray(c.material) || c.morphTargetInfluences || moved.has(c)) return;
    const A = anchor(c); if (!aIdx.has(A)) aIdx.set(A, ai++); const k = aIdx.get(A); let e = sets.get(A); if (!e) sets.set(A, e = new Map());
    (e.get(c.material) || e.set(c.material, []).get(c.material)).push(c); });
  const key = G.userData.kit + '|' + G.scale.toArray().join(); let cache = STILLGEO.get(key); if (!cache) STILLGEO.set(key, cache = new Map());
  for (const [A, byMat] of sets) { const inv = A.matrixWorld.clone().invert();
    for (const [mat, list] of byMat) { if (list.length < 2) continue;
      const ck = aIdx.get(A) + '|' + mat.uuid; let geo = cache.get(ck);
      if (!geo) { const gs = list.map(c => { const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
          for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
          if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
          return q.applyMatrix4(inv.clone().multiply(c.matrixWorld)); });
        geo = mergeGeometries(gs, false); gs.forEach(q => q.dispose()); if (!geo) continue; cache.set(ck, geo); }
      for (const c of list) c.parent.remove(c);
      A.add(new THREE.Mesh(geo, mat)); } }
}

// build the slice: returns { group, colliders: [[minx,miny,minz,maxx,maxy,maxz]], pads, breakables, sets, tick(t, dt) }
// (build 379, his: "the ARCH, and some of the bricks and blocks next to it, don't break... it's confusing"): EVERY set piece is now breakable
// (the floor tiles excepted: they are the ground). They stay MERGED per material (same draws); each piece -- each arch stone / pillar block of
// the arch -- remembers its vertex ranges, and breaking it collapses them (regrowing restores them). Animated pieces (banners, lanterns, the vent)
// break as their own group. Each comes back as one of 01_world's PROPS (the crates' hp / smash / debris / 45 s regrow), kind 'set'.
const GROUND = new Set(['floor', 'floor_trim', 'pad']);
const NOCOL = ['banner', 'lantern', 'pipe', 'pipe_elbow', 'pipe_tee', 'valve', 'rail'];
const _bb = new THREE.Box3();
const PAINTC = { stone: 0x5b5162 }; // (build 383) a painted kit material's base colour is white (its colour lives in its map): use the stone tone for chunks / chips
const colOf = m => { if (!m || !m.color) return PAINTC.stone; const c = m.color; return c.r * .3 + c.g * .59 + c.b * .11 > .8 ? PAINTC.stone : c.getHex(); };
const boxOf = o => { _bb.setFromObject(o); return [_bb.min.x, _bb.min.y, _bb.min.z, _bb.max.x, _bb.max.y, _bb.max.z]; };
/* (build 807) SURFACE TAGS for her footsteps (05_props surfAt): each kit piece's walkable top -> a surface; a collider carries it as its 7th number slot */
const KITSURF = { stone: 'concrete', stone_moss: 'concrete', tile: 'concrete', stone_big: 'concrete', slab: 'concrete', floor: 'concrete', stairs: 'concrete', ramp: 'concrete', wall: 'concrete', wall_arch: 'concrete', arch: 'concrete', pillar: 'concrete',
  metal: 'metal', industrial: 'metal', tech: 'metal', energy: 'metal', grate: 'metal', floor_trim: 'metal', floor_grate: 'metal', platform: 'metal', pad: 'metal', conveyor: 'metal', hazard: 'metal', bridge: 'metal', truss: 'metal',
  cover: 'metal', wall_panel: 'metal', wall_tech: 'metal', wall_vent: 'metal', wall_pipe: 'metal', terminal: 'metal', tank: 'metal', window: 'glass', crate: 'wood', crates: 'wood' };
export function buildSlice() {
  const M = kitMats(), root = new THREE.Group(), live = new THREE.Group(), stat = new THREE.Group(); root.add(stat, live);
  const colliders = [], pads = [], breakables = [], sets = []; // (build 116) LOOT CRATES: crates are their own props, not part of the merged skin
  for (const [id, x, y, z, r, o] of PLACE) {
    const P = KIT[id]; if (!P) continue;
    const g = kitBuild(id); g.position.set(x, y, z); g.rotation.y = r * Math.PI / 2; if (o.s) g.scale.set(...o.s);
    let anim = false; g.traverse(c => { if (c.userData.tick) anim = true; });
    const brk = id === 'crate' || id === 'crates' || id === 'tank'; // (build 155, his: "a pink barrel you can't shoot") the tanks break too
    if (!brk && anim) mergeStill(g); /* (frame-rate pass) an animated piece: its still parts merged, the moving ones kept */
    if (brk) mergeLocal(g); // (build 208) a crate is ~21 tiny meshes, a stack 63: one draw per material instead (it only ever hides / wobbles whole)
    (anim || brk ? live : stat).add(g); g.updateMatrixWorld(true);
    const sx = (o.s ? o.s[0] : 1) * P.size[0], sy = (o.s ? o.s[1] : 1) * P.size[1], sz = (o.s ? o.s[2] : 1) * P.size[2];
    const [hx, hz] = r % 2 ? [sz / 2, sx / 2] : [sx / 2, sz / 2];
    const cols = [];
    if (id === 'stairs') { // each step its own box (his step .357; risers .25), along the way the flight RISES (local -Z turned r times)
      const f = [[0, -1], [-1, 0], [0, 1], [1, 0]][r % 4];
      for (let i = 0; i < 5; i++) { const d = -.8 + i * .4, px = x + f[0] * d, pz = z + f[1] * d, top = y + Math.min(1, .25 * (i + 1));
        cols.push([px - (f[0] ? .2 : .5), y, pz - (f[1] ? .2 : .5), px + (f[0] ? .2 : .5), top, pz + (f[1] ? .2 : .5)]); }
    } else if (id === 'pad') pads.push({ x0: x - .5, x1: x + .5, z0: z - .5, z1: z + .5, top: y + .22 });
    const solid = P.tags.includes('solid') || P.tags.includes('walk');
    if (brk) { breakables.push({ id, g, box: [x - hx, y, z - hz, x + hx, y + sy, z + hz], surf: KITSURF[id] }); continue; }
    if (solid && id !== 'stairs' && !NOCOL.includes(id)) cols.push([x - hx, y, z - hz, x + hx, y + sy, z + hz]);
    if (KITSURF[id]) for (const c of cols) c[6] = KITSURF[id]; /* (build 807) every collider of the piece (its stairs' steps too) */
    if (GROUND.has(id)) { colliders.push(...cols); continue; }
    let col = 0x5b5162; g.traverse(c => { if (c.isMesh && !c.material.transparent) col = colOf(c.material); });
    const S = { id, box: boxOf(g), cols, col, surf: KITSURF[id] };
    if (anim) S.g = g; else g.userData.unit = sets.length;
    sets.push(S);
  }
  // the tier + terrace + tower as clean masses (the visible pieces above are the skin; these are what he stands on)
  colliders.push([-8.5, 0, -30 + DZ, -5, 1, -24 + DZ], [-.5, 0, -23 + DZ, .5, 7, -22 + DZ]); // the terrace, the tower core (build 387: the tier's lower metre is cells now)
  const wf = waterfall(7.6, 2.3, -24.02 + DZ, 1.4); live.add(wf);
  // merge the static skin by material: one draw per material for the whole slice; each set piece remembers its vertex ranges
  stat.updateMatrixWorld(true);
  const byMat = new Map(), unitOf = c => { for (let n = c; n && n !== stat; n = n.parent) if (n.userData.unit !== undefined) return n.userData.unit; return -1; };
  stat.traverse(c => { if (!c.isMesh) return; let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(c.matrixWorld); g.userData.unit = unitOf(c); (byMat.get(c.material) || byMat.set(c.material, []).get(c.material)).push(g); });
  root.remove(stat);
  let tris = 0;
  for (const [mat, gs] of byMat) { let off = 0; const rs = gs.map(q => { const n = q.attributes.position.count, rr = [q.userData.unit, off, n]; off += n; return rr; });
    const g = mergeGeometries(gs, false); gs.forEach(x => x.dispose()); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; root.add(m); tris += g.attributes.position.count / 3;
    for (const [u, o0, n] of rs) if (u >= 0) (sets[u].rng || (sets[u].rng = [])).push([g, o0, n]); }
  // a merged set piece's stand-in "group": hiding it collapses its triangles onto one point (no draw added), showing it restores them
  for (const S of sets) if (!S.g) { const R = S.rng || [], keep = R.map(([g, o, n]) => g.attributes.position.array.slice(o * 3, (o + n) * 3)); let vis = true;
    let rz = 0; const nudge = v => { if (!vis) return; const o = v ? [(Math.random() - .5) * .07, .03, (Math.random() - .5) * .07] : [0, 0, 0];   /* (build 382) a hit SHAKES the piece: its triangles shift a few cm for a beat */
      R.forEach(([g, o0, n], i) => { const a = g.attributes.position.array, src = keep[i]; for (let k = 0; k < n * 3; k++) a[o0 * 3 + k] = src[k] + o[k % 3]; g.attributes.position.needsUpdate = true; }); };
    S.g = { rotation: { get z() { return rz; }, set z(v) { rz = v; nudge(v); } }, get visible() { return vis; }, set visible(v) { if (v === vis) return; vis = v;
      R.forEach(([g, o, n], i) => { const a = g.attributes.position.array, src = keep[i];
        if (v) a.set(src, o * 3); else for (let k = 0; k < n; k++) { a[(o + k) * 3] = src[0]; a[(o + k) * 3 + 1] = src[1]; a[(o + k) * 3 + 2] = src[2]; }
        g.attributes.position.needsUpdate = true; }); } }; }
  live.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; } });
  const ticks = []; live.traverse(c => { if (c.userData.tick) ticks.push(c.userData.tick); });
  return { group: root, cells: CELLS, colliders, pads, breakables, sets, tris: Math.round(tris), draws: byMat.size + 0, tick: (t, dt) => { for (const f of ticks) f(t, dt); } };
}
