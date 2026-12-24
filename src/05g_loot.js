// ---------------------------------------------------------------- LOOT (build 246, new part 05g, his: "a big part of this game is LOOT boxes, loot drops:
// breaking barrels and boxes is gonna be really satisfying, and what falls out isn't always just gone -- sometimes it's ammo, health... but also BULLET TYPES").
//  * every breakable container ROLLS A WEIGHTED TABLE when it breaks (LOOT.tables: the slice's loot crates / crate stacks, the tanks, the red barrels, a glow
//    crate cell in a kit structure): nothing / VOLTS (coins, the currency) / AMMO for the gun she holds / HEALTH / a POWER ORB (grenade charges) / a rare GUN.
//  * the drops POP out on an arc, bounce, spin, glow by type (one soft additive halo sprite each), MAGNET to her when she is near, and land with a pickup
//    sound + a toast on the HUD. The break itself: a hit-stop beat, a burst of debris in the container's colours, a crack + thud.
//  * AMMO: the pistol (and dual pistols, grenades) are infinite; the rifle, auto rifle and RPG count down (AMMO), the rack shows each count, and a gun that
//    runs dry drops her back to the PISTOL by itself (an empty gun picked on the rack bounces back too).
//  Hooks (one line each): 09 smashProp -> lootBreak, 09 fireBullet + 05 fireRocket -> lootShot, 05 barrel blow -> lootRoll, 09 bulletHit cell -> lootCell,
//  10 the update -> lootTick. Debug: window.JAX.loot (drop(type, sub), roll(src), AMMO, LOOT).
const LOOT = { on: true, life: 30, magnet: 3.4, take: .75, grav: 20, volts: 0,
  tables: { // [what, weight]
    crate: [['none', 10], ['volts', 32], ['ammo', 20], ['health', 11], ['power', 13], ['orb', 8], ['weapon', 6], ['drone', 3]],
    tank: [['volts', 26], ['ammo', 26], ['health', 10], ['power', 18], ['orb', 10], ['weapon', 10], ['drone', 5]],
    barrel: [['none', 36], ['volts', 28], ['ammo', 14], ['health', 9], ['power', 9], ['weapon', 4], ['drone', 2]], /* (1029) 'drone' x DRN.dropW / 3 (perf DRONE DROPS) */
    cell: [['none', 88], ['volts', 9], ['ammo', 2], ['health', 1]] },
  col: { volts: 0xffd84a, health: 0x5dff9a, rifle: 0xffa030, rifle_auto: 0x7dff3a, mg: 0xff7a20, shotgun: 0xff5a2a, uzi: 0x5affc8, arc: 0x7ff0ff, rpg: 0xff4a5a, homing: 0xff8a2a, pistol: 0x9effe0, dual: 0xff7ad0 } };
const AMMO = { rifle: 20, rifle_auto: 80, rpg: 4, homing: 4 }; /* homing: one per VOLLEY (09 HOMING) */ // what she starts with (his guns stay testable; they run out now)
const AMMO_MAX = { rifle: 60, rifle_auto: 300, rpg: 16, homing: 12 }, AMMO_GIVE = { rifle: 8, rifle_auto: 40, rpg: 2, homing: 2 };
const AMMO_NAME = { rifle: 'RIFLE', rifle_auto: 'AUTO', rpg: 'RPG', homing: 'SEEKER' };
const drops = [];
// ---- the looks: shared geometry + materials, all made at boot (and drawn once by warmAll: see LOOTWARM)
const lootGlowTex = (() => { const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, N, N); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const lootAdd = (c, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
const LGEO = { coin: new THREE.CylinderGeometry(.13, .13, .035, 14).rotateX(Math.PI / 2), coinIn: new THREE.CylinderGeometry(.075, .075, .045, 10).rotateX(Math.PI / 2),
  crossA: new THREE.BoxGeometry(.34, .11, .11), crossB: new THREE.BoxGeometry(.11, .34, .11), box: new THREE.BoxGeometry(.34, .2, .22), band: new THREE.BoxGeometry(.36, .06, .24),
  gun: new THREE.BoxGeometry(.62, .12, .1), grip: new THREE.BoxGeometry(.08, .16, .08), barrel: new THREE.CylinderGeometry(.03, .03, .32, 8).rotateZ(Math.PI / 2) };
const LMAT = { volts: lootAdd(LOOT.col.volts, 1.5), voltsIn: lootAdd(0xffffff, 1.8), health: lootAdd(LOOT.col.health, 1.05), healthIn: lootAdd(0xffffff, 1.4),
  shell: new THREE.MeshStandardMaterial({ color: 0x2a2c36, roughness: .45, metalness: .6 }), band: {} };
for (const g of ['rifle', 'rifle_auto', 'mg', 'shotgun', 'uzi', 'arc', 'rpg', 'homing', 'pistol', 'dual']) LMAT.band[g] = lootAdd(LOOT.col[g], 1.7);
// VOLT BOLTS (build 404, his: "these little coin things that say VOLTS -- maybe they're supposed to be BOLTS"): each volt is a chunky bevelled yellow
// LIGHTNING BOLT (painted, a hot white core through it), spinning + bobbing; ALL of them are two InstancedMeshes (one draw each) filled from the drops
// every frame -- the drop itself is an empty group. A tiny crackle arc flicks off a resting one now and then (all arcs: one LineSegments). On pickup:
// streak sparks + a small yellow ring, and a little bolt flies to the VOLTS counter, which ticks + bumps when it lands.
const VB = { n: 256, arcN: 48, arcs: [] };
{ const sh = (k) => { const s = new THREE.Shape(), P = [[.045, .17], [-.095, -.005], [-.012, -.005], [-.05, -.17], [.098, .03], [.012, .03]]; s.moveTo(P[0][0] * k, P[0][1] * k); for (let i = 1; i < P.length; i++) s.lineTo(P[i][0] * k, P[i][1] * k); s.closePath(); return s; };
  VB.geo = new THREE.ExtrudeGeometry(sh(1), { depth: .05, bevelEnabled: true, bevelThickness: .018, bevelSize: .014, bevelSegments: 1 }); VB.geo.center();
  VB.coreGeo = new THREE.ExtrudeGeometry(sh(.5), { depth: .1, bevelEnabled: false }); VB.coreGeo.center();
  VB.mat = new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0x9a6200, roughness: .55, metalness: .15 });
  VB.coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .97, .8).multiplyScalar(2.2), toneMapped: false });
  for (const k of ['body', 'core']) { const m = new THREE.InstancedMesh(k === 'body' ? VB.geo : VB.coreGeo, k === 'body' ? VB.mat : VB.coreMat, VB.n); m.frustumCulled = false; m.count = 1; m.castShadow = k === 'body';
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -200, 0)); scene.add(m); VB[k] = m; } /* count 1 far below at boot: the programs compile with the level, not on the first crate */
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VB.arcN * 6 * 3), 3)); ag.setDrawRange(0, 0);
  VB.arc = new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: new THREE.Color(1, .95, .6).multiplyScalar(2.6), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); VB.arc.frustumCulled = false; scene.add(VB.arc); }
function vbTick(dt) { let n = 0; const B = VB.body, C = VB.core;
  for (const D of drops) { if (D.type !== 'volts' || n >= VB.n) continue; const b = D.m.userData.body; D.m.updateMatrixWorld(true); B.setMatrixAt(n, b.matrixWorld); C.setMatrixAt(n, b.matrixWorld); n++;
    if (D.rest && Math.random() < dt * .9 && VB.arcs.length < VB.arcN) { const o = D.m.position, a = rand(0, 6.283), e = rand(-.6, .9), dir = new THREE.Vector3(Math.cos(a), e, Math.sin(a)).normalize(), pts = [o.clone().addScaledVector(dir, .1)];
      for (let q = 1; q < 4; q++) pts.push(pts[q - 1].clone().addScaledVector(dir, rand(.06, .1)).add(new THREE.Vector3(rand(-.05, .05), rand(-.05, .05), rand(-.05, .05))));
      VB.arcs.push({ pts, t: rand(.06, .11) }); if (Math.random() < .35) sfxSet('pop', .04, 2.4, 3); } }
  if (n === 0 && clock < 6) n = 1; else if (n === 0) { B.count = C.count = 0; } B.count = C.count = n; upN(B.instanceMatrix, n); upN(C.instanceMatrix, n);
  const A = VB.arc.geometry.attributes.position.array; let k = 0;
  for (let i = VB.arcs.length - 1; i >= 0; i--) { const R = VB.arcs[i]; R.t -= dt; if (R.t <= 0) { VB.arcs.splice(i, 1); continue; }
    for (let q = 0; q < 3; q++) { const p0 = R.pts[q], p1 = R.pts[q + 1]; A[k++] = p0.x; A[k++] = p0.y; A[k++] = p0.z; A[k++] = p1.x; A[k++] = p1.y; A[k++] = p1.z; } }
  VB.arc.geometry.setDrawRange(0, k / 3); upN(VB.arc.geometry.attributes.position, k / 3); }
const _vbV = new THREE.Vector3();
function vbZap(D) { const p = D.m.position;
  for (let q = 0; q < 9; q++) spark(p, new THREE.Vector3(rand(-3.5, 3.5), rand(-1, 4), rand(-3.5, 3.5)), rand(.16, .28), rand(.09, .16), 8 + (q % 4), q % 3 ? [2.6, 2.1, .5] : [2.6, 2.6, 2.4], { drag: 4 });
  ringFx(p, { kind: 'impact', r: .45, tint: [1.6, 1.35, .45] }); /* (build 449) the shared ring (03c) */
  _vbV.copy(p).project(camera); const x = (_vbV.x + 1) / 2 * innerWidth, y = (1 - _vbV.y) / 2 * innerHeight, r = voltsEl.getBoundingClientRect();
  if (_vbV.z > 1 || !r.width) { voltsDraw(true); return; }
  const el = document.createElement('div'); el.innerHTML = '<svg width="16" height="22" viewBox="-10 -17 20 34"><polygon points="4.5,-17 -9.5,0.5 -1.2,0.5 -5,17 9.8,-3 1.2,-3" fill="#ffc21a" stroke="#fff6c0" stroke-width="2" stroke-linejoin="round"/></svg>';
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:22;pointer-events:none;filter:drop-shadow(0 0 4px #ffb000);transition:transform .38s cubic-bezier(.5,0,.9,.6),opacity .38s;transform:translate(' + (x - 8) + 'px,' + (y - 11) + 'px) scale(1.4)';
  document.body.appendChild(el); void el.offsetWidth; el.style.transform = 'translate(' + (r.left + 6) + 'px,' + (r.top + r.height / 2 - 11) + 'px) scale(.8)'; el.style.opacity = .85;
  setTimeout(() => { el.remove(); voltsDraw(true); }, 380); }
const lootHaloMat = {}; // one sprite material per colour (additive, never depth-written)
function lootHalo(c) { let m = lootHaloMat[c]; if (!m) m = lootHaloMat[c] = new THREE.SpriteMaterial({ map: lootGlowTex, color: new THREE.Color(c).multiplyScalar(1.3), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(m); s.scale.setScalar(.9); return s; }
function lootMesh(type, sub) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.userData.body = body; let c = 0xffffff;
  if (type === 'volts') { c = LOOT.col.volts; body.scale.setScalar(1.25); } /* (build 404) drawn by the VB instances */
  else if (type === 'health') { c = LOOT.col.health; body.add(new THREE.Mesh(LGEO.crossA, LMAT.health), new THREE.Mesh(LGEO.crossB, LMAT.health)); body.scale.setScalar(1.15); }
  else if (type === 'ammo') { c = LOOT.col[sub]; const b = new THREE.Mesh(LGEO.box, LMAT.shell); b.castShadow = true; body.add(b, new THREE.Mesh(LGEO.band, LMAT.band[sub])); }
  else if (type === 'weapon') { c = LOOT.col[sub]; const b = new THREE.Mesh(LGEO.gun, LMAT.shell), gr = new THREE.Mesh(LGEO.grip, LMAT.shell), br = new THREE.Mesh(LGEO.barrel, LMAT.band[sub]), bd = new THREE.Mesh(LGEO.band, LMAT.band[sub]);
    gr.position.set(-.12, -.12, 0); br.position.x = .42; bd.scale.set(1.75, .7, .5); b.castShadow = true; body.add(b, gr, br, bd); body.scale.setScalar(1.25); }
  else if (type === 'power') { c = PWD[sub].c; body.add(powerupModel(sub)); }
  g.userData.halo = null; /* (build 372, his: "I HATE this glowing stuff ... static colour dots in a 2D gradient circle") no halo sprite under any pickup */
  return g; }
// ---------------------------------------------------------------- BULLET POWER-UPS (build 247, his: "you might just be using a pistol, but you run
// through a blue power-up and now your bullets are extra strong, or explosive, or fast, maybe rapid fire as a pickup, maybe a shield"). Timed modifiers on
// WHATEVER gun she holds, picked up by running through a glowing TOKEN (one shape + colour per type, so it reads at a glance). A HUD chip per active type with
// a draining bar; the same type again EXTENDS it (to 2x its time); two different types STACK (PW.max; a third pushes out the one with least time left).
//  POWER bigger + heavier hits | EXPLOSIVE a small blast at each hit (it carves blocks) | FAST high-velocity | RAPID fire rate up | SPREAD 3-way (rockets too)
//  PIERCE passes through enemies / blocks | SHIELD a short bubble on her (no damage while it is up)
const PWD = {
  power: { name: 'POWER', c: 0xff3048, dur: 12, glyph: '■', parts: [['cube', 0, 0, 0, .6, .6, 0]] },
  explosive: { name: 'EXPLOSIVE', c: 0xff8a1a, dur: 10, glyph: '✸', parts: [['ico', 0, 0, 0, 0, 0, 0]] },
  fast: { name: 'FAST', c: 0x3af4ff, dur: 12, glyph: '➤', parts: [['arrow', 0, 0, 0, 0, 0, -Math.PI / 2], ['arrow', -.12, 0, 0, 0, 0, -Math.PI / 2]] },
  rapid: { name: 'RAPID', c: 0xffe23a, dur: 10, glyph: '≋', parts: [['bar', 0, .1, 0, 0, 0, 0], ['bar', 0, 0, 0, 0, 0, 0], ['bar', 0, -.1, 0, 0, 0, 0]] },
  spread: { name: 'SPREAD', c: 0xff3ad2, dur: 10, glyph: '⋔', parts: [['fan', 0, 0, 0, 0, 0, -Math.PI / 2], ['fan', 0, 0, 0, 0, 0, -Math.PI / 2 + .55], ['fan', 0, 0, 0, 0, 0, -Math.PI / 2 - .55]] },
  pierce: { name: 'PIERCE', c: 0xb48cff, dur: 12, glyph: '⟶', parts: [['needle', 0, 0, 0, 0, 0, Math.PI / 2]] },
  shield: { name: 'OVERSHIELD', c: 0x4aa8ff, /* (Colin, Dec 6) the invincibility pickup is the OVERSHIELD: the SHIELD bar supercharged (12e) */ dur: 8, glyph: '◎', parts: [['shell', 0, 0, 0, 0, 0, 0], ['core', 0, 0, 0, 0, 0, 0]] },
  /* (1029) the DRONE power-ups (12c): thrown up from the rail, never a timed bullet mod (drone: 1 keeps them out of the random power roll + pwOn) */
  radar: { name: 'RADAR DRONE', c: 0x3aff9a, dur: 20, glyph: '◉', drone: 1, parts: [['core', 0, 0, 0, 0, 0, 0]] },
  helper: { name: 'HELPER DRONE', c: 0xffbe3c, dur: 30, glyph: '⌖', drone: 1, parts: [['core', 0, 0, 0, 0, 0, 0]] } };
const PW = { on: {}, max: 2, rapidK: .5, dmgK: 2.5, fastK: 1.9, pierceN: 3, spreadA: .13, boomR: 1.25, boomCd: .085, boomT: 0 };
const PWGEO = { cube: new THREE.BoxGeometry(.24, .24, .24), ico: new THREE.IcosahedronGeometry(.17, 0), arrow: new THREE.ConeGeometry(.11, .26, 4), bar: new THREE.BoxGeometry(.34, .05, .1),
  fan: new THREE.ConeGeometry(.05, .3, 3).translate(0, .15, 0), needle: new THREE.OctahedronGeometry(.1, 0).scale(1, 3.2, 1), shell: new THREE.IcosahedronGeometry(.2, 1), core: new THREE.IcosahedronGeometry(.08, 0),
  ring: new THREE.TorusGeometry(.32, .018, 6, 32) };
const PWMAT = {}; for (const k in PWD) PWMAT[k] = lootAdd(PWD[k].c, 1.8);
PWMAT.shield = new THREE.MeshBasicMaterial({ color: new THREE.Color(PWD.shield.c).multiplyScalar(1.8), toneMapped: false, wireframe: true });
// THE POWER-UP CANISTER (build 403, his: "these little power-ups don't fit anymore ... the primitive-line thing doesn't fit the game ... something that matches
// the game's style a bit more, for all the power-ups"): one shared builder -- a small bevelled block canister in the game's painted-block language (a dark
// metal body, chunky caps in the power's colour, a glowing core band through the middle with the power's GLYPH on both faces), spinning + bobbing like
// every drop, the gold rim when she's near. POWERUP_MODELS[kind] = a function returning his custom beacon later (one line per type); null = the canister.
const POWERUP_MODELS = { power: null, explosive: null, fast: null, rapid: null, spread: null, pierce: null, shield: null, radar: null, helper: null };
const PCAN = { body: bevTag(new THREE.BoxGeometry(.2, .3, .2)), capG: bevTag(new THREE.BoxGeometry(.26, .07, .26)), coreG: new THREE.BoxGeometry(.205, .12, .205), face: new THREE.PlaneGeometry(.15, .15),
  metal: new THREE.MeshStandardMaterial({ color: 0x2c2e3a, roughness: .5, metalness: .55 }), cap: {}, core: {}, icon: {} };
function pcanGlyph(k) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.font = '900 46px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(PWD[k].glyph, 32, 35);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
for (const k in PWD) { const c = new THREE.Color(PWD[k].c); PCAN.cap[k] = new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(.55), emissive: c.clone().multiplyScalar(.25), roughness: .45, metalness: .3 });
  PCAN.core[k] = new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.5), toneMapped: false }); PCAN.icon[k] = new THREE.MeshBasicMaterial({ map: pcanGlyph(k), color: new THREE.Color(1.6, 1.6, 1.6), transparent: true, depthWrite: false, toneMapped: false }); }
function powerupModel(k) { if (POWERUP_MODELS[k]) return POWERUP_MODELS[k](); const g = new THREE.Group();
  const b = new THREE.Mesh(PCAN.body, PCAN.metal), t = new THREE.Mesh(PCAN.capG, PCAN.cap[k]), u = new THREE.Mesh(PCAN.capG, PCAN.cap[k]), c = new THREE.Mesh(PCAN.coreG, PCAN.core[k]);
  t.position.y = .16; u.position.y = -.16; b.castShadow = t.castShadow = u.castShadow = true; g.add(b, t, u, c);
  for (const s of [1, -1]) { const f = new THREE.Mesh(PCAN.face, PCAN.icon[k]); f.position.z = .106 * s; if (s < 0) f.rotation.y = Math.PI; f.renderOrder = 2; g.add(f); }
  g.scale.setScalar(1.15); return g; }
// THE SHIELD SHELL (build 399, his: "I absolutely hate [the sphere]. If anything the shield should be like a MESH -- transparent, glowing, the CHARACTER'S
// SHAPE ... a little bit thicker, glowing ... maybe morphing and moving. When bullets hit the shell ... it rebounds / warps, or makes a little particle
// splash ... with a cool outline. It should look DOPE"). Each of her skinned body meshes gets a twin bound to the SAME skeleton (so it follows every clip,
// on every hero), drawn with SHL.mat: the vertices pushed out along their skinned normals by SHL.push metres, additive, no depth write; a bright fresnel
// RIM on the silhouette, a faint interior, a flowing pattern (a moving triangle lattice + scan bands, cyan with a magenta shimmer) and a breathing pulse.
// A HIT (her hit counter ticks while shielded): a ripple RING spreads over the shell from the hit side and the shell bulges along it (4 hits buffered),
// cyan sparks + a fizz -- the damage is absorbed. The last 2 s it flickers; when it runs out it SHATTERS: glowing shards fly off her silhouette.
const SHL = { push: .028, root: null, list: [], hits: 0, was: false };
SHL.mat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  uniforms: { uPush: { value: SHL.push }, uT: { value: 0 }, uK: { value: 1 }, uHit: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, -99)) },
    uC1: { value: new THREE.Color(.1, .75, 1.5) }, uC2: { value: new THREE.Color(1.3, .2, 1.2) } },
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
uniform float uPush, uT; uniform vec4 uHit[4]; varying vec3 vN, vV, vW; varying float vHit;
void main() {
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.); vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
  float h = 0.; for (int i = 0; i < 4; i++) { float age = uT - uHit[i].w; if (age < 0. || age > 1.) continue; float d = distance(wp.xyz, uHit[i].xyz), r = age * 1.6;
    h += exp(-pow((d - r) * 9., 2.)) * (1. - age) + exp(-d * d * 30.) * max(0., 1. - age * 4.); }
  wp.xyz += wn * (uPush + .03 * h); vW = wp.xyz; vN = wn; vV = cameraPosition - wp.xyz; vHit = h;
  gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform float uT, uK; uniform vec3 uC1, uC2; varying vec3 vN, vV, vW; varying float vHit;
float tri(vec2 p) { vec2 q = vec2(p.x + p.y * .577, p.y * 1.155); vec2 f = fract(q); float e = min(min(f.x, f.y), abs(1. - f.x - f.y)); return 1. - smoothstep(0., .07, e); }
void main() { float fr = 1. - abs(dot(normalize(vN), normalize(vV))), rim = pow(fr, 2.4);
  vec3 p = vW * 7. + vec3(0., -uT * .6, 0.); float lat = tri(p.xz + p.yy * .7 + vec2(sin(uT * .5), cos(uT * .4)) * .6) * (.5 + .5 * sin(vW.y * 5. + uT * 2.));
  float band = pow(.5 + .5 * sin(vW.y * 22. - uT * 5.), 12.), breathe = .85 + .15 * sin(uT * 3.);
  vec3 col = mix(uC1, uC2, .25 + .25 * sin(uT * 1.7 + vW.y * 4. + vW.x * 2.));
  float a = (rim * 1.25 + .025 + lat * .16 + band * .22) * breathe + vHit * .8;
  gl_FragColor = vec4(col * a * uK + vec3(.6, .9, 1.) * vHit * .25 * uK, 1.); }` });
function shellBuild(root) { for (const m of SHL.list) if (m.parent) m.parent.remove(m); SHL.list = []; SHL.root = root; if (!root) return;
  const src = []; root.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.geometry && o.geometry.attributes.normal) src.push(o); });
  for (const o of src) { const m = new THREE.SkinnedMesh(o.geometry, SHL.mat); m.bind(o.skeleton, o.bindMatrix); m.bindMode = o.bindMode; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.src = o; o.parent.add(m); SHL.list.push(m); }
  for (const m of SHL.list) { m.visible = true; try { pickWarm(m); } catch (e) {} m.visible = false; } }
const _shP = new THREE.Vector3(), _shV = new THREE.Vector3();
function shellHit(P, dmg = 1) { /* the hit side: against her knock-back (the shove points away from what hit her) */
  _shV.set(-P.vel.x, 0, -P.vel.z); if (_shV.lengthSq() < .05) _shV.set(Math.sin(clock * 7.3), 0, Math.cos(clock * 7.3)); _shV.normalize();
  _shP.copy(gravPt(_lootA.set(P.pos.x, P.pos.y + 1.1, P.pos.z))).addScaledVector(gravDir(_shV.clone()), .3);
  SHL.mat.uniforms.uHit.value[SHL.hits++ % 4].set(_shP.x, _shP.y, _shP.z, SHL.mat.uniforms.uT.value);
  for (let q = 0; q < 10 + dmg * 4; q++) spark(_shP, gravDir(_shV.clone()).multiplyScalar(rand(1.5, 4)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-.5, 2), rand(-1.5, 1.5))), rand(.2, .35), rand(.08, .15), 8 + (q % 4), q % 3 ? [.4, 1.8, 2.6] : [2.2, .5, 1.9], { drag: 3 });
  if (LASERFIX.on) sfxSet('imp_metal', .3, 1.15, 1.35); else if (!sfxSet('plasmaHit', .3, 1.6, 1.85)) sfxSet('ping', .25, 1.4, 1.6); }
function shellShatter() { const up = gravDir(_shV.set(0, 1, 0)).clone(); _lootA.copy(gravPt(_shP.set(player.pos.x, player.pos.y + 1, player.pos.z)));
  for (const m of SHL.list) { if (!m.userData.src.visible) continue; m.visible = true; const n = m.geometry.attributes.position.count, k = Math.max(8, Math.round(48 / SHL.list.length));
    for (let q = 0; q < k; q++) { m.getVertexPosition(Math.floor(Math.random() * n), _shP); _shP.applyMatrix4(m.matrixWorld);
      const out = _shP.clone().sub(_lootA).normalize(); spark(_shP, out.multiplyScalar(rand(1.5, 4.5)).addScaledVector(up, rand(.5, 2)), rand(.45, .8), rand(.12, .22), 8 + (q % 4), q % 4 ? [.4, 1.8, 2.6] : [2.2, .5, 1.9], { drag: 2, rise: -4 }); }
    m.visible = false; }
  sfxSet('imp_glass', .5, 1.1, 1.3); shk('bhit', .12); }
// the HUD chips (left, under the time buttons)
const pwHud = document.createElement('div');
pwHud.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:calc(var(--below, 60px) + 96px);z-index:20;pointer-events:none;display:flex;flex-direction:column;gap:5px';
document.body.appendChild(pwHud);
const pwChips = {};
function pwChip(k) { let C = pwChips[k]; if (C) return C; const D = PWD[k], col = '#' + new THREE.Color(D.c).getHexString(), el = document.createElement('div');
  el.style.cssText = `display:none;position:relative;min-width:104px;padding:4px 8px 6px;border-radius:7px;border:1.5px solid ${col};background:rgba(8,10,18,.55);box-shadow:0 0 10px ${col}66;font:900 11px/1 system-ui,sans-serif;letter-spacing:.12em;color:${col};text-shadow:0 0 6px ${col}`;
  el.innerHTML = `<span style="font-size:13px;margin-right:6px">${D.glyph}</span>${D.name}<div style="position:absolute;left:6px;right:6px;bottom:2px;height:2px;border-radius:1px;background:rgba(255,255,255,.12)"><div style="height:100%;width:100%;background:${col};box-shadow:0 0 5px ${col}"></div></div>`;
  pwHud.appendChild(el); return pwChips[k] = { el, bar: el.lastElementChild.firstElementChild }; }
function pwOn(k) { const D = PWD[k], A = PW.on[k];
  if (A) A.t = Math.min(D.dur * 2, A.t + D.dur);
  else { const ks = Object.keys(PW.on); if (ks.length >= PW.max) { let lo = ks[0]; for (const q of ks) if (PW.on[q].t < PW.on[lo].t) lo = q; pwOff(lo); } PW.on[k] = { t: D.dur }; }
  const C = pwChip(k); C.el.style.display = ''; pwHud.appendChild(C.el); C.el.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 220 }); }
function pwOff(k) { delete PW.on[k]; const C = pwChips[k]; if (C) C.el.style.display = 'none'; }
let pwHitSeen = 0;
function pwTick(dt) { const P = player;
  for (const k in PW.on) { const A = PW.on[k]; A.t -= dt; const C = pwChip(k), u = clamp(A.t / PWD[k].dur, 0, 1);
    C.bar.style.width = (100 * u).toFixed(1) + '%'; C.el.style.opacity = A.t < 2 && Math.sin(A.t * 18) < 0 ? .45 : 1;
    if (A.t <= 0) { pwOff(k); sfxSet('ui', .25, .7, .8); } }
  { const want = selecting ? 'none' : 'flex'; if (pwHud.style.display !== want) pwHud.style.display = want; }
  // SHIELD: she takes no damage (the health's own grace window held open); the body-shaped shell rides her (SHL above)
  const sh = !!PW.on.shield && !selecting; SHL.mat.uniforms.uT.value = clock;
  if (sh && model && SHL.root !== model) shellBuild(model);
  if (sh) { P.grace = Math.max(P.grace || 0, .15); const t = PW.on.shield.t;
    SHL.mat.uniforms.uK.value = t < 2 ? (Math.sin(t * (14 + (2 - t) * 10)) > -.2 ? .9 : .15) : 1; /* it flickers out over its last 2 s */
    if ((P.hitN || 0) !== pwHitSeen) shellHit(P, P.hitDmg || 1); }
  for (const m of SHL.list) m.visible = sh && m.userData.src.visible;
  if (SHL.was && !sh && !selecting) shellShatter(); SHL.was = sh;
  pwHitSeen = P.hitN || 0; }
// ---- THE POWER-UP INVENTORY (his: "power-ups, when you get them, you don't automatically use them. They go onto a little side menu on the left of the
// screen ... when you click one it flips off the 2-D screen and materializes into a little canister that hits your guy ... your guy charges, a glow around
// his mesh shows it, maybe it says the name ... two of the same = a little '2' next to it ... little glass icons the same way we have the camera button").
// POWERUPS = the table (id, name, colour, duration, icon, apply / remove), seeded from PWD (explosive first: the heavy MG's crazy rounds). Walking through a
// token STORES it (INV.n[id]++, a chime, its glyph flies to the rail). THE RAIL (#pwrail): one movable column of glass buttons (POWER RAIL: LEFT / RIGHT),
// a count badge from 2, scrolls when it overflows; the icon is images/ui/pw_<id>.webp when present, else its glyph. TAP one: it flips off the screen as a
// card, a 3-D CANISTER (powerupModel) materializes at that screen point and arcs into her chest (pickFly) -> the splash, its NAME in the banner, the effect
// on (pwOn), and a CHARGE SHELL on her own mesh (CHG: a fresnel copy of her skinned meshes in its colour, like the shield's) for as long as it lasts.
// POWER DROPS (perf): how often power tokens roll (x INV.dropK; 3 for now, so he can play with it).
const POWERUPS = {}; for (const k of ['explosive', 'rapid', 'power', 'spread', 'pierce', 'fast', 'shield', 'radar', 'helper']) { const D = PWD[k]; POWERUPS[k] = { id: k, name: D.name, c: D.c, col: '#' + new THREE.Color(D.c).getHexString(), dur: D.dur, glyph: D.glyph, icon: './images/ui/pw_' + k + '.webp', apply: () => pwOn(k), remove: () => pwOff(k) }; }
for (const k in POWERUPS) if (PWD[k].drone) Object.assign(POWERUPS[k], { drone: 1, apply: () => { if (!droneThrow(k)) INV.n[k] = (INV.n[k] || 0) + 1; }, remove: () => {} }); /* (1029) a DRONE: tapping it = she throws it up (12c) */
const INV = { n: {}, side: 'left', dropK: 3, el: null, btn: {} };
/* (779) his three badge sets: '' = COLOUR frames (default), '_p' = PINK frames, '_l' = LABELLED; perf POWER ICONS */ INV.sty = ''; try { const v = localStorage.getItem('santa.pwsty'); if (v === '_p' || v === '_l' || v === '_g') INV.sty = v; } catch (e) {} INV.op = .62; /* (785, his: 'too LOUD') smaller (40px) + semi-transparent; '_g' = the old GLASS glyph buttons */
const pwIcon = id => './images/ui/pw_' + id + INV.sty + '.webp';
try { const s = localStorage.getItem('santa.pwrail'), d = +localStorage.getItem('santa.pwdrops'); if (s === 'right') INV.side = 'right'; if (d >= 0 && localStorage.getItem('santa.pwdrops') !== null) INV.dropK = d; } catch (e) {}
function invRail() { if (INV.el) return INV.el; const el = document.createElement('div'); el.id = 'pwrail';
  el.style.cssText = 'position:fixed;z-index:7;top:38%;max-height:24%;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:8px;padding:2px;touch-action:pan-y;scrollbar-width:none';
  document.body.appendChild(el); INV.el = el; invSide(); return el; }
function invSide() { const el = INV.el; if (!el) return; if (INV.side === 'right') { el.style.left = ''; el.style.right = 'calc(env(safe-area-inset-right) + 14px)'; } else { el.style.right = ''; el.style.left = 'calc(env(safe-area-inset-left) + 14px)'; } }
// (786, his: "a bold colour version that SLAMS or SPINS into place when it's acquired, and then shrivels to its glass equivalent, and then when you click it,
// it pops into colour again, jumps off the UI and slams into the hero"): each icon = two stacked images, COLOUR (his art in the POWER ICONS set) + GLASS
// (pw_<id>_w.webp, baked by tools/pw_glass.py) -- states by opacity / transform only, no CSS filter. ACQUIRE: colour, slam in (1.7 -> .92 -> 1, a spin, a
// rail shake), hold INV.hold s, SHRIVEL to glass. REST: glass, 40 px, quiet. TAP: pop to colour, then the flip-off -> canister -> her chest. ACTIVE: stays
// colour with a thin timer ring draining (its colour); at the end back to glass (or gone if none left). hudPulse('powerup') on acquire + use when it exists.
INV.hold = .75;
function pwrBtn(id) { let b = INV.btn[id]; if (b) return b; const U = POWERUPS[id]; b = document.createElement('div'); b.dataset.id = id;
  b.style.cssText = 'position:relative;flex:none;width:40px;height:40px;touch-action:none';
  const glyph = INV.sty === '_g';
  b.innerHTML = (glyph ? '<div class="c" style="position:absolute;inset:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(10,14,10,.35);border:2px solid ' + U.col + ';color:' + U.col + ';font:900 19px/1 system-ui,sans-serif;opacity:0;transition:opacity .22s">' + U.glyph + '</div>'
      : '<img class="c" src="' + pwIcon(id) + '" style="position:absolute;inset:0;width:40px;height:40px;object-fit:contain;pointer-events:none;opacity:0;transition:opacity .22s">')
    + '<img class="w" src="./images/ui/pw_' + id + '_w.webp" style="position:absolute;inset:0;width:40px;height:40px;object-fit:contain;pointer-events:none;opacity:1;transition:opacity .22s">'
    + '<svg class="t" width="48" height="48" viewBox="0 0 48 48" style="position:absolute;left:-4px;top:-4px;pointer-events:none;display:none"><circle cx="24" cy="24" r="22" fill="none" stroke="' + U.col + '" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="138.2" stroke-dashoffset="0" transform="rotate(-90 24 24)"/></svg>'
    + '<span class="n" style="position:absolute;right:-4px;bottom:-4px;min-width:16px;height:16px;border-radius:8px;background:rgba(240,246,255,.85);color:#0b0b12;font:900 10px/16px system-ui,sans-serif;text-align:center;display:none"></span>';
  b._c = b.querySelector('.c'); b._w = b.querySelector('.w'); b._t = b.querySelector('.t'); b._tc = b._t.querySelector('circle'); b._hold = 0;
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); invUse(id, b); });
  invRail().appendChild(b); return INV.btn[id] = b; }
function pwrLook(b, colour) { if (b._col === colour) return; b._col = colour; b._c.style.opacity = colour ? 1 : 0; b._w.style.opacity = colour ? 0 : 1; }
function pwrSlam(b) { pwrLook(b, true); b._hold = INV.hold; b._holdT = performance.now() + INV.hold * 1000; /* (803) real time: a hitch / slow frame can't eat the hold */
  b._slamA = b.animate([{ transform: 'scale(1.7) rotate(-35deg)' }, { transform: 'scale(.92) rotate(8deg)', offset: .3 }, { transform: 'scale(1.14) rotate(0deg)', offset: .48 }, { transform: 'scale(1.14) rotate(0deg)', offset: .82 }, { transform: 'scale(1) rotate(0deg)' }], { duration: INV.hold * 1000, easing: 'ease-out' });
  /* (803, his: "light it up in full colour"): a bright disc of its colour behind it + two colour rings bursting out, held ~.7 s, then it shrivels to glass */
  const U = POWERUPS[b.dataset.id], col = U ? U.col : '#fff', g = document.createElement('div');
  g.style.cssText = 'position:absolute;inset:-8px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,' + col + ' 0%,' + col + 'aa 38%,transparent 70%);mix-blend-mode:screen';
  b.insertBefore(g, b.firstChild); g.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.25)', offset: .12 }, { opacity: .85, transform: 'scale(1.1)', offset: .75 }, { opacity: 0, transform: 'scale(1)' }], { duration: INV.hold * 1000 + 150, easing: 'ease-out' }).onfinish = () => g.remove();
  for (let k = 0; k < 2; k++) { const R = document.createElement('div'); R.style.cssText = 'position:absolute;inset:-4px;border-radius:50%;pointer-events:none;border:3px solid ' + col + ';box-shadow:0 0 12px ' + col + ',inset 0 0 8px ' + col; b.appendChild(R);
    R.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(.9)', offset: .15 }, { opacity: 0, transform: 'scale(2.1)' }], { duration: 520, delay: 90 + k * 230, easing: 'ease-out', fill: 'backwards' }).onfinish = () => R.remove(); }
  if (INV.el) INV.el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 170 }); }
function pwrShrivel(b) { b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.78)', offset: .45 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); pwrLook(b, false); }
function hudPulseSafe(k) { try { if (typeof hudPulse === 'function') hudPulse(k); } catch (e) {} }
function invDraw() { for (const id in POWERUPS) { const n = INV.n[id] || 0, act = !!PW.on[id]; if (!n && !act && !INV.btn[id]) continue; const b = pwrBtn(id); b.style.display = n || act || b._hold > 0 ? 'block' : 'none'; const c = b.querySelector('.n'); c.style.display = n > 1 ? '' : 'none'; c.textContent = n; } }
function invTick(dt) { for (const id in INV.btn) { const b = INV.btn[id], A = PW.on[id];
    if (A) { pwrLook(b, true); b._t.style.display = ''; b._tc.setAttribute('stroke-dashoffset', (138.2 * (1 - clamp(A.t / POWERUPS[id].dur, 0, 1))).toFixed(1)); b._was = true; continue; }
    if (b._t.style.display !== 'none') b._t.style.display = 'none';
    if (b._hold > 0) { b._hold -= dt; if (b._holdT && performance.now() < b._holdT) b._hold = Math.max(b._hold, .01); if (b._hold <= 0) { b._holdT = 0; pwrShrivel(b); invDraw(); } continue; }
    if (b._was) { b._was = false; pwrShrivel(b); invDraw(); } } }
function invAdd(id, at) { if (!POWERUPS[id]) return; INV.n[id] = (INV.n[id] || 0) + 1; invDraw(); const b = INV.btn[id]; hudPulseSafe('powerup');
  const land = () => { pwrSlam(b); invDraw(); };
  if (at && b) { _vbV.copy(at).project(camera); const r = b.getBoundingClientRect(); if (_vbV.z < 1) { const x = (_vbV.x + 1) / 2 * innerWidth, y = (1 - _vbV.y) / 2 * innerHeight, f = document.createElement('div');
      f.textContent = POWERUPS[id].glyph; f.style.cssText = 'position:fixed;left:0;top:0;z-index:30;pointer-events:none;font:900 22px/1 system-ui,sans-serif;color:' + POWERUPS[id].col + ';transition:transform .42s cubic-bezier(.45,0,.85,.6),opacity .42s;transform:translate(' + (x - 10) + 'px,' + (y - 11) + 'px) scale(1.5)';
      f.style.transition = 'none'; document.body.appendChild(f); /* (792, his: "a little bit more of an ARC"): up and over on a curve, easing into the slot */
      const x1 = r.left + 10, y1 = r.top + 9, cx = (x + x1) / 2, cy = Math.min(y, y1) - Math.max(90, Math.abs(x - x1) * .45), K = [];
      for (let q = 0; q <= 12; q++) { const t = q / 12, a = (1 - t) * (1 - t), b2 = 2 * t * (1 - t), c2 = t * t; K.push({ transform: 'translate(' + (a * (x - 10) + b2 * cx + c2 * x1).toFixed(1) + 'px,' + (a * (y - 11) + b2 * cy + c2 * y1).toFixed(1) + 'px) scale(' + (1.5 - .6 * t).toFixed(2) + ')', opacity: 1 - .3 * t }); }
      f.animate(K, { duration: 560, easing: 'cubic-bezier(.3,.1,.5,1)' }).onfinish = () => { f.remove(); land(); }; return; } }
  if (b) land(); }
// (803, his: "grenades / bombs should fly to the BOMB BUTTON"): every orb / pad / crane / core charge pickup -> a glowing orb of its colour arcs from her
// chest up and over into #bombbtn (the rail's arc), the button SLAMS (1.6 -> .92 -> 1 + a twist), a colour disc + two rings burst off it, and only then
// does its count badge flip to the new number (with a pop). The charges are hers at once -- just the badge waits for the orb.
function chargeFly(kind, was) { const B = document.getElementById('bombbtn'), q = document.getElementById('nadeq'); if (!B || B.style.display === 'none') return;
  const r = B.getBoundingClientRect(); if (!r.width) return; const K = ORB_KINDS[kind], ca = '#' + new THREE.Color(K.a).getHexString(), cb = '#' + new THREE.Color(K.b != null ? K.b : K.a).getHexString();
  pfSock.chest(_vbV); _vbV.project(camera); const ok = _vbV.z < 1 && Math.abs(_vbV.x) < 1.2 && Math.abs(_vbV.y) < 1.2, x = ok ? (_vbV.x + 1) / 2 * innerWidth : innerWidth / 2, y = ok ? (1 - _vbV.y) / 2 * innerHeight : innerHeight * .55;
  if (q && was) { q.textContent = was[0]; q.style.background = was[1]; } /* the badge waits for the orb */
  const f = document.createElement('div'); f.style.cssText = 'position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;z-index:30;pointer-events:none;background:radial-gradient(circle at 38% 35%,#fff 0%,' + ca + ' 38%,' + cb + ' 80%,transparent 100%);box-shadow:0 0 14px ' + ca + ',0 0 4px #fff';
  document.body.appendChild(f); const x1 = r.left + r.width / 2, y1 = r.top + r.height / 2, cx = (x + x1) / 2 + (x1 - x) * .1, cy = Math.min(y, y1) - Math.max(110, Math.abs(x - x1) * .5), KF = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = (1 - t) * (1 - t), b2 = 2 * t * (1 - t), c2 = t * t; KF.push({ transform: 'translate(' + (a * x + b2 * cx + c2 * x1).toFixed(1) + 'px,' + (a * y + b2 * cy + c2 * y1).toFixed(1) + 'px) scale(' + (1.7 - .9 * t + .5 * Math.sin(Math.PI * t)).toFixed(2) + ')' }); }
  f.animate(KF, { duration: 620, easing: 'cubic-bezier(.3,.1,.5,1)' }).onfinish = () => { f.remove(); nadeHud(); haptic(15); sfxSet('ui', .5, .8, .9);
    B.animate([{ transform: 'scale(1.6) rotate(-30deg)' }, { transform: 'scale(.92) rotate(8deg)', offset: .5 }, { transform: 'scale(1) rotate(0deg)' }], { duration: 400, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
    const g = document.createElement('div'); g.style.cssText = 'position:absolute;inset:-6px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,' + ca + ' 0%,' + ca + 'aa 40%,transparent 72%);mix-blend-mode:screen'; B.insertBefore(g, B.firstChild);
    g.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.3)', offset: .15 }, { opacity: .8, transform: 'scale(1.1)', offset: .65 }, { opacity: 0, transform: 'scale(1)' }], { duration: 750, easing: 'ease-out' }).onfinish = () => g.remove();
    for (let k = 0; k < 2; k++) { const R = document.createElement('div'); R.style.cssText = 'position:absolute;inset:-3px;border-radius:50%;pointer-events:none;border:3px solid ' + ca + ';box-shadow:0 0 12px ' + ca; B.appendChild(R);
      R.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(.9)', offset: .15 }, { opacity: 0, transform: 'scale(2.2)' }], { duration: 520, delay: 40 + k * 220, easing: 'ease-out', fill: 'backwards' }).onfinish = () => R.remove(); }
    const n = B.querySelector('span'); if (n) { requestAnimationFrame(() => { if (q) { n.textContent = q.textContent; n.style.background = q.style.background; } n.animate([{ transform: 'scale(2)' }, { transform: 'scale(.85)', offset: .6 }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' }); }); } }; }
function invUse(id, b) { if (!(INV.n[id] > 0) || selecting || b._busy) return; INV.n[id]--; const U = POWERUPS[id]; b._hold = 1.4; b._busy = true; invDraw(); hudPulseSafe('powerup');
  /* (792) pop to COLOUR -> a ring CHARGES round the icon -> (797, his: "it's really small, I can't even tell it's coming off the wall") the icon becomes a
     3-D TILE (pwTile: a bevel-edged card, his art front + back, its colour on the edges) that pops out over the button at the icon's on-screen size, grows,
     and flies a BIG randomized arc: up and away, over, PAST her to the other side, then back in to her chest, tumbling slowly so the art flashes, with a trail */
  pwrLook(b, true); b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: .5 }, { transform: 'scale(1)' }], { duration: 170 }); sfxSet('ui', .55, 1.15, 1.25);
  b._t.style.display = ''; b._tc.animate([{ strokeDashoffset: 138.2 }, { strokeDashoffset: 0 }], { duration: INV.charge * 1000, easing: 'ease-in', fill: 'forwards' }); sfxSet('powerup', .25, 1.6, 1.8);
  setTimeout(() => { const r = b.getBoundingClientRect(); b._busy = false; b._t.style.display = 'none'; b._tc.getAnimations().forEach(a => a.cancel());
    b.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.4)', opacity: 0, offset: .4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 700 });
    if (U.drone) { U.apply(); lootToast(U.name + '!', U.c); haptic(20); invDraw(); return; } /* (1029) a drone: no tile into her chest -- she throws it (12c) */
    pwTileLaunch(id, r, () => { U.apply(); CHG.c.set(U.c); CHG.t = 1; lootToast(U.name + '!', U.c); if (!sfxSet('powerup', .65, 1.1, 1.25)) sfxPickup(); if (LASERFIX.on) sfxSet('whoosh', .25, 1.3, 1.5); else sfxSet('plasmaHit', .25, 1.5, 1.7); haptic(20); }); }, INV.charge * 1000); }
// THE POWER TILE: one shared box geometry, his art on the two big faces, its colour round the edges; textures loaded once per icon
const PWT = { live: [], geo: new THREE.BoxGeometry(.35, .35, .06), tex: {}, mats: {}, edge: {} };
function pwTileMats(id) { if (PWT.mats[id]) return PWT.mats[id]; const U = POWERUPS[id]; const t = PWT.tex[id] || (PWT.tex[id] = new THREE.TextureLoader().load(pwIcon(id))); t.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .35, toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) }), edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(U.c).multiplyScalar(1.6), toneMapped: false });
  return PWT.mats[id] = [edge, edge, edge, edge, face, face]; }
for (const id in POWERUPS) try { pwTileMats(id); } catch (e) {} /* loaded + compiled with the level */
const _ptA = new THREE.Vector3(), _ptB = new THREE.Vector3();
function pwTileLaunch(id, r, done) { const U = POWERUPS[id], D = .6, x = (r.left + r.width / 2) / innerWidth * 2 - 1, y = -((r.top + r.height / 2) / innerHeight * 2 - 1), dir = new THREE.Vector3(x, y, .5).unproject(camera).sub(camera.position).normalize();
  const m = new THREE.Mesh(PWT.geo, pwTileMats(id)); m.position.copy(camera.position).addScaledVector(dir, D); m.quaternion.copy(camera.quaternion); m.renderOrder = 8;
  const px = 2 * D * Math.tan(camera.fov * Math.PI / 360) / innerHeight, s0 = r.width * px / .35; m.scale.setScalar(s0); scene.add(m);
  const up = gravDir(new THREE.Vector3(0, 1, 0)).clone(); pfSock.chest(_ptA);
  /* (803, his: "wrap AROUND her, all ON SCREEN"): an ORBIT round her chest -- it peels off the button, spirals out to radius R (1.5-2.5 m), sweeps ~3/4 of a
     loop round her (left or right, with a height bump), then spirals in to her chest. Randomized each time; before launch the path is sampled through the
     camera and R / the bump / the sweep shrink (or the direction flips) until every point past the peel-off sits within PWO.edge of the frame edges */
  const off0 = m.position.clone().sub(_ptA), h0 = off0.dot(up), hz = off0.clone().addScaledVector(up, -h0), r0 = Math.max(.3, hz.length()), X = hz.normalize(), Z = new THREE.Vector3().crossVectors(up, X);
  let L = null, best = null;
  for (let k = 0; k < 14; k++) { const sh = Math.pow(.88, k >> 1), cand = { m, t: 0, T: rand(1.15, 1.45), off0, h0, r0, X, Z, up, R: rand(PWO.rMin, PWO.rMax) * sh, bump: rand(.4, 1.1) * sh, sweep: rand(1.35, 1.65) * Math.PI * (k & 1 ? -1 : 1) * (best ? best.dir : (Math.random() < .5 ? 1 : -1)),
      ax: new THREE.Vector3(rand(-.4, .4), 1, rand(-.3, .3)).normalize(), turns: rand(1, 1.6) * (Math.random() < .5 ? 1 : -1), q0: m.quaternion.clone(), s0, col: U.c, done };
    if (!best) best = { dir: Math.sign(cand.sweep) }; let worst = 0; for (let j = 4; j <= 24; j++) { pwOrbit(cand, j / 24, _ptA, _ptB); const cd = _ptB.distanceTo(camera.position); _ptB.project(camera); worst = Math.max(worst, Math.abs(_ptB.x), Math.abs(_ptB.y), _ptB.z > 1 || cd < .9 ? 9 : 0); }
    cand.worst = worst; if (!L || worst < L.worst) L = cand; if (worst <= PWO.edge) break; }
  PWT.live.push(L); PWO.last = { R: +L.R.toFixed(2), sweep: +(L.sweep / Math.PI).toFixed(2), worst: +L.worst.toFixed(2) };
  ringFx(m.position, { kind: 'impact', r: r.width * px * .8, tint: [new THREE.Color(U.c).r * 1.6 + .3, new THREE.Color(U.c).g * 1.6 + .3, new THREE.Color(U.c).b * 1.6 + .3] }); sfxSet('whoosh', .4, 1.1, 1.3); }
const PWO = { rMin: 1.5, rMax: 2.5, edge: .85, last: null };
function pwSm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function pwOrbit(L, u, C, out) { /* the orbit at u (0..1) round the chest C */
  const e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, th = L.sweep * e, rho = u < .3 ? L.r0 + (L.R - L.r0) * pwSm(u / .3) : u < .68 ? L.R : L.R * (1 - pwSm((u - .68) / .32));
  const h = L.h0 * (1 - pwSm(u / .4)) + L.bump * Math.sin(Math.PI * u);
  return out.copy(C).addScaledVector(L.X, rho * Math.cos(th)).addScaledVector(L.Z, rho * Math.sin(th)).addScaledVector(L.up, h); }
function pwTileTick(dt) { for (let i = PWT.live.length - 1; i >= 0; i--) { const L = PWT.live[i], m = L.m; L.t += dt; const u = Math.min(1, L.t / L.T);
    pfSock.chest(_ptA); pwOrbit(L, u, _ptA, m.position); const e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    m.quaternion.copy(L.q0).multiply(_jfQ.setFromAxisAngle(L.ax, 6.283 * L.turns * e)); m.scale.setScalar(L.s0 + (Math.min(1.25, 1.6 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + .35) - L.s0) * Math.min(1, u * 4));
    if (Math.random() < .9) { const c = new THREE.Color(L.col); spark(m.position, new THREE.Vector3(rand(-.4, .4), rand(-.2, .4), rand(-.4, .4)), rand(.25, .4), rand(.1, .17), 8 + Math.floor(rand(0, 4)), [c.r * 2.2, c.g * 2.2, c.b * 2.2], { drag: 4 }); } /* the trail */
    if (u >= 1) { PWT.live.splice(i, 1); scene.remove(m); pickSplash(_ptA, L.col); try { L.done(); } catch (e) { console.warn('pwTile', e); } } } }
INV.charge = .3;
// THE CHARGE SHELL: her own skinned meshes again, a little proud, a fresnel rim in the power's colour (+ a quick bright charge-up when it lands)
const CHG = { list: [], root: null, k: 0, t: 0, c: new THREE.Color(1, .5, .2) };
CHG.mat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, uniforms: { uC: { value: CHG.c }, uK: { value: 0 }, uT: { value: 0 } },
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN, vV, vW;
void main() {
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.); vec3 wn = normalize(mat3(modelMatrix) * objectNormal); wp.xyz += wn * .018; vW = wp.xyz; vN = wn; vV = cameraPosition - wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform vec3 uC; uniform float uK, uT; varying vec3 vN, vV, vW;
void main() { float fr = 1. - abs(dot(normalize(vN), normalize(vV))), rim = pow(fr, 2.2); float flow = .6 + .4 * sin(vW.y * 9. - uT * 6.);
  gl_FragColor = vec4(uC * 1.8 * (rim * (.9 + .5 * flow) + .02) * uK, 1.);
  #include <colorspace_fragment>
}` });
function chgBuild(root) { for (const m of CHG.list) if (m.parent) m.parent.remove(m); CHG.list = []; CHG.root = root; if (!root) return;
  const src = []; root.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.geometry && o.geometry.attributes.normal) src.push(o); });
  for (const o of src) { const m = new THREE.SkinnedMesh(o.geometry, CHG.mat); m.bind(o.skeleton, o.bindMatrix); m.bindMode = o.bindMode; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.frustumCulled = false; m.renderOrder = 6; m.userData.src = o; o.parent.add(m); CHG.list.push(m); }
  for (const m of CHG.list) { try { pickWarm(m); } catch (e) {} m.visible = false; } }
function chgTick(dt) { CHG.mat.uniforms.uT.value = clock; const on = Object.keys(PW.on).some(k => k !== 'shield') && !selecting; /* the shield has its own shell */
  CHG.t = Math.max(0, CHG.t - dt * 2.5); const want = on ? .75 + 1.4 * CHG.t : 0; CHG.k += (want - CHG.k) * Math.min(1, dt * (on ? 8 : 3)); CHG.mat.uniforms.uK.value = CHG.k;
  if (CHG.k > .01 && model && CHG.root !== model) chgBuild(model);
  for (const m of CHG.list) m.visible = CHG.k > .01 && m.userData.src.visible;
  invTick(dt); pwTileTick(dt);
  if (INV.el) { const want = selecting ? 'none' : (INV.disp || 'flex'); /* (810) the landscape slot frame is a grid (11b LCOL) */ if (INV.el.style.display !== want) INV.el.style.display = want; } }
const _lootUp = new THREE.Vector3(0, 1, 0);
function _lootRot(v, a) { return v.applyAxisAngle(Math.abs(v.y) > .9 ? _lootA.set(1, 0, 0) : _lootUp, a); }
// ---------------------------------------------------------------- THE LOOK OF BULLETS + THE COMBO (build 248, his: "Geometry Wars: when you start getting
// combos your bullets start glowing with a fiery blue outline and the level starts deforming a little bit... different bullet types -- how they cut through the air").
//  * a powered bullet: its core takes the power's colour (white-hot tint), a TRAIL in that colour streams behind it (a second power = a second, wider trail),
//    the muzzle puffs in its colour, the impact bursts in its colour. No lights: shapes + additive materials, all warmed at boot (LOOTWARM).
//  * the COMBO: kills inside COMBO.win s of each other count up (a kill = anything that pays POWER: powerBurst). Level 1 (x3) longer trails + the ripple;
//    level 2 (x6) EVERY bullet gets the FIERY BLUE OUTLINE; level 3 (x10) hotter + bigger pulses. The RIPPLE: a gentle ring pushing out from a kill / a powered
//    impact on screen, split red / blue, in the post pass (look.js uWp via KL.warp); COMBO.warp (the perf panel's COMBO WARP switch) turns it off.
const COMBO = { n: 0, t: 0, win: 2.8, best: 0, warp: true, blue: 0x3a9aff };
try { COMBO.warp = localStorage.getItem('santa.cwarp') !== '0'; } catch (e) {}
const comboLv = () => COMBO.n >= 10 ? 3 : COMBO.n >= 6 ? 2 : COMBO.n >= 3 ? 1 : 0;
const BLOOK = { trail: new THREE.BoxGeometry(.06, .06, 1).translate(0, 0, -.5), core: {}, tr: {}, fire: null };
const blAdd = (c, k, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
for (const k in PWD) { BLOOK.core[k] = blAdd(new THREE.Color(PWD[k].c).lerp(new THREE.Color(0xffffff), .45), 2.2, 1); BLOOK.tr[k] = blAdd(PWD[k].c, 1.6, .6); }
BLOOK.fire = blAdd(COMBO.blue, 2, .7); BLOOK.fireIn = blAdd(0xbfe4ff, 2, .9); BLOOK.tip = new THREE.OctahedronGeometry(.045, 0); BLOOK.tipM = blAdd(0xffb040, 2.6, 1);
BLOOK.core.explosive = blAdd(0xffd090, 2.6, 1);
KL.warp = new THREE.Vector4(.5, .5, 0, 0);
// ---- PISTOL TYPES (his: "a few variations of the pistol, which could then become dual pistols ... this game feels like it should have more plasma
// bullets, lasers, ray guns ... plasma pistol, railgun pistol, laser pistol, whatever -- with different sounds and bullet styles"). PTYPE.k = the base
// pistol's type (the duals use the same): CLASSIC (today) / PLASMA (slower shaped glowing bolts, a wobble + short trail, a splashy fizz) / LASER
// (instant thin beam ~60 ms, fast, a hot dot + sparks) / RAIL (slow, charged, a straight line that PIERCES enemies + blocks, a lingering spiral, big kick) /
// RAY (a wavy retro ray + rings, short range). Hitscan types zero the spawned bullet and trace the line through bulletHit themselves. All FX pooled
// (PTYPE.pool beams, the shared ring pool). Sounds: sfxGun(type, 'fire' | 'hit') when the sound worker's sets exist, else today's gunshot.
// Perf panel: PISTOL TYPE. Debug: JAX.loot.PTYPE.
// ---- THE HEAVY MACHINE GUN (his: "those crazy muzzle flashes... I want a big old rifle. The muzzle flash is big, it almost looks like FIRE, and it's just
// making that nice satisfying 'brrrrr'"). Weapon 'mg' (06 WEAPONS, 09 GUNS.mg, the rack slot): the auto rifle's model 1.3x on its own materials, the
// rifle hold. HOLD to fire: a ~.2 s SPIN-UP, ~18 rps (MG RATE), a spin-down; the spread starts wide and TIGHTENS while held; recoil shake; she slows a
// little while it fires. HEAT, not ammo: every shot heats the barrel (it glows orange-red), at full it OVERHEATS -> forced cooldown (steam, the bar
// flashes). THE FLASH (MGF, the star): per shot 5-6 additive flame quads from one InstancedMesh (one draw): a forward JET, two SIDE PETALS, two or three
// camera-facing star bursts, each a noise-edged flame shape (white core -> yellow -> orange -> red), new shapes + rolls every shot (MG FLASH SIZE);
// + the existing muzzle light (flashLight, tinted orange) + a smoke wisp + an ejected brass shell (the debris pool). Sound: sfxMG(MGSND.pick,
// 'start' | 'loop' | 'stop') when the sound worker's sets exist, else the auto rifle's shot per round.
const MG = { spin: 0, heat: 0, over: false, holdT: 0, spinUp: .2, spinDown: .45, heatPer: .0125, cool: .32, overCool: .28, flashK: 1, rateK: 1, cd0: .055, snd: false, sndOn: false, looped: false, mats: [], hud: null };
try { const a = +localStorage.getItem('santa.mgflash'), b = +localStorage.getItem('santa.mgrate'); if (a > 0) MG.flashK = a; if (b > 0) MG.rateK = b; } catch (e) {}
function mgModel(sc) { const c = sc.clone(true); c.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = o.material.emissive || new THREE.Color(0); MG.mats.push(o.material); } });
  const w = new THREE.Group(); w.add(c); w.rotation.y = LONGFIX.rifle_auto; w.scale.setScalar(1.3); w.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(w); w.visible = false; longGun.add(w);
  LONG.mg = { obj: w, muzzle: new THREE.Vector3(bx.min.x, THREE.MathUtils.lerp(bx.min.y, bx.max.y, .55), (bx.min.z + bx.max.z) / 2) }; }
const MGF = { N: 60, live: [], seed: 0 };
MGF.mat = new THREE.ShaderMaterial({ uniforms: {}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: `attribute float aU; attribute float aSeed; attribute float aKind; varying vec2 vUv; varying float vU, vSeed, vKind;
    void main() { vUv = uv; vU = aU; vSeed = aSeed; vKind = aKind; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec2 vUv; varying float vU, vSeed, vKind;
    float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    vec3 ramp(float I) { vec3 c = mix(vec3(.9, .08, .02), vec3(2.6, .9, .12), smoothstep(.08, .4, I)); c = mix(c, vec3(3., 2.2, .5), smoothstep(.4, .7, I)); return mix(c, vec3(3.2, 3., 2.6), smoothstep(.72, .95, I)); }
    void main() { float I = 0.;
      if (vKind < .5) { /* a flame PETAL / JET: uv.y = 0 at the muzzle -> 1 at its tip */
        float y = vUv.y, x = (vUv.x - .5) * 2.; float n = vn(vec2(x * 2.5 + vSeed * 13., y * 5. - vSeed * 7.)) * .65 + vn(vec2(x * 6. - vSeed * 3., y * 11. + vSeed * 9.)) * .35;
        float w = smoothstep(0., .14, y) * pow(max(0., 1. - y), .7) * (.62 + .75 * n); float d = abs(x) / max(w, 1e-3);
        I = clamp(1. - d, 0., 1.) * pow(max(0., 1. - y), .35) * (.75 + .5 * n); }
      else { /* a STAR burst: camera-facing, ragged arms */
        vec2 p = (vUv - .5) * 2.; float r = length(p), a = atan(p.y, p.x); float n = vn(vec2(a * 2. + vSeed * 11., r * 4. - vSeed * 5.));
        float arms = .28 + .72 * pow(.5 + .5 * cos(a * (4. + floor(vSeed * 3.)) + vSeed * 20.), 3.) * (.55 + .7 * n); I = clamp(1. - r / max(arms, 1e-3), 0., 1.); I = pow(I, .8); }
      I *= 1. - smoothstep(.35, 1., vU); if (I < .02) discard;
      vec3 c = ramp(I) * I * 1.3; gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` });
{ const g = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); for (const [k, s] of [['aU', 1], ['aSeed', 1], ['aKind', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MGF.N * s), s));
  MGF.m = new THREE.InstancedMesh(g, MGF.mat, MGF.N); MGF.m.frustumCulled = false; MGF.m.count = 1; MGF.m.renderOrder = 7; MGF.m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -200, 0)); scene.add(MGF.m); /* warmed with the level */ }
const _mgS = new THREE.Vector3(), _mgY = new THREE.Vector3(), _mgN = new THREE.Vector3(), _mgM = new THREE.Matrix4(), _mgV = new THREE.Vector3();
function mgQuad(p, axis, len, wid, kind, T) { if (MGF.live.length >= MGF.N - 1) MGF.live.shift(); MGF.live.push({ p: p.clone(), ax: axis ? axis.clone().normalize() : null, len, wid, kind, t: 0, T, seed: Math.random(), roll: Math.random() * 6.283 }); }
function mgFlash(p, dir) { const K = MG.flashK * (.85 + Math.random() * .35); const side = _mgV.crossVectors(dir, _mgS.subVectors(camera.position, p)).normalize();
  mgQuad(p, dir, 1.05 * K, .42 * K, 0, .055); /* the forward jet */
  for (const s of [1, -1]) { const a = (.75 + Math.random() * .35) * s; mgQuad(p, dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), .5 * K, .3 * K, 0, .045); } /* the side petals */
  for (let i = 0; i < 2 + (Math.random() < .5 ? 1 : 0); i++) mgQuad(p.clone().addScaledVector(dir, .06 + i * .05), null, (.5 + Math.random() * .3) * K, 0, 1, .04 + i * .01); } /* the star bursts */
function mgFlashTick(dt) { const A = MGF.m.geometry.attributes; let n = 0;
  for (let i = MGF.live.length - 1; i >= 0; i--) { const F = MGF.live[i]; F.t += dt; if (F.t >= F.T) MGF.live.splice(i, 1); }
  for (const F of MGF.live) { if (F.kind === 0) { /* an axial billboard along its axis, turned to the camera */ _mgY.copy(F.ax).multiplyScalar(F.len); _mgS.crossVectors(F.ax, _mgN.subVectors(camera.position, F.p)).normalize().multiplyScalar(F.wid); _mgN.crossVectors(_mgS, _mgY).normalize();
      _mgM.makeBasis(_mgS, _mgY, _mgN).setPosition(F.p); }
    else { _mgM.makeRotationFromQuaternion(camera.quaternion).multiply(_mgM2.makeRotationZ(F.roll)).scale(_mgS.set(F.len, F.len, 1)); const off = _mgV.set(0, .5, 0).applyMatrix4(_mgM); _mgM.setPosition(F.p.x - off.x, F.p.y - off.y, F.p.z - off.z); } /* centred on the muzzle (the quad's origin is its bottom edge) */
    MGF.m.setMatrixAt(n, _mgM); A.aU.array[n] = F.t / F.T; A.aSeed.array[n] = F.seed; A.aKind.array[n] = F.kind; n++; }
  if (n === 0 && clock < 6) { MGF.m.setMatrixAt(0, _mgM.makeTranslation(0, -200, 0)); n = 1; }
  MGF.m.count = n; MGF.m.instanceMatrix.needsUpdate = true; for (const k of ['aU', 'aSeed', 'aKind']) A[k].needsUpdate = true; }
const _mgM2 = new THREE.Matrix4(), _mgM3 = new THREE.Matrix4(), _mgC = new THREE.Color(1, .55, .2), _mgW = new THREE.Color(1, 1, 1);
function mgSnd(ev) { if (typeof sfxMG !== 'function') return false; try { sfxMG(typeof GSYN !== 'undefined' && GSYN.on ? 's' : typeof MGSND !== 'undefined' ? MGSND.pick : undefined, ev, {}); /* (build 828) SYNTH = its synth MG */ return true; } catch (e) { return false; } }
function mgShot(U, GN) { if (!U) return; MG.heat = Math.min(1, MG.heat + MG.heatPer); const p = U.o || U.m.position, dir = _mgV.copy(U.v).normalize().clone();
  mgFlash(p, dir); flashLight.color.copy(_mgC); flashT = FLASH.t * 1.3; shk('gun', .07 + .05 * MG.flashK);
  puff(p.clone().addScaledVector(dir, .3), dir.clone().multiplyScalar(1.5).add(new THREE.Vector3(0, .5, 0)), .35, .08, .3, 0xcfc8be, 0x7a756e, false, .35, 2.2); /* a smoke wisp */
  if (Math.random() < .8) { const P = player, r = new THREE.Vector3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), e = p.clone().addScaledVector(dir, -.55).addScaledVector(r, .08); /* brass out of the right side */
    spawnDebris(e.x, e.y, e.z, r.x * rand(2, 3.5) + rand(-.4, .4), rand(2.5, 4), r.z * rand(2, 3.5) + rand(-.4, .4), 0xd8a03a, .035, rand(1.2, 2), 14); }
  if (MG.heat >= 1 && !MG.over) { MG.over = true; if (MG.sndOn) { mgSnd('stop'); MG.sndOn = false; } lootToast('OVERHEAT', 0xff5a20); sfxSet('powerup', .3, .5, .6);
    for (let q = 0; q < 6; q++) puff(p.clone(), new THREE.Vector3(rand(-.5, .5), rand(1, 2), rand(-.5, .5)), .7, .1, .35, 0xffffff, 0xc8c8c8, false, .45, 1.6); } }
function mgTick(dt) { const w = weapon(), P = player; MG.snd = typeof sfxMG === 'function';
  GUNS.mg.cd = MG.cd0 / MG.rateK;
  /* (1932, Colin live 1929: "the minigun's firing loop keeps playing during its RELOAD") held = actually able to fire: not reloading, rounds in the mag,
     not paused, not K.O. -- the fire loop (and the spin) stop the moment any of those goes, with the spin-down tail (06 mgStopNow: 40 ms fade + tail) */
  const live = !(typeof AR !== 'undefined' && typeof arUses === 'function' && arUses('mg') && (AR.st || arMag('mg') <= 0)) && !(typeof PAUSE !== 'undefined' && PAUSE.on) && !(typeof PFB !== 'undefined' && PFB.phase === 'ko');
  const held = w === 'mg' && input.firing && !selecting && !MG.over && P.swapT >= SWAP.half * 2 && live;
  MG.spin = held ? Math.min(1, MG.spin + dt / MG.spinUp) : Math.max(0, MG.spin - dt / MG.spinDown);
  MG.holdT = held ? MG.holdT + dt : 0;
  if (w === 'mg') { if (input.firing && (MG.over || MG.spin < .999)) P.fireCd = Math.max(P.fireCd, .02); /* the spin-up: no rounds until it is up to speed (and none while overheated). ONLY while the trigger is held (build 771): pinned always, the shooting hang (10, fireCd > -.3) never let go of her -- a tap = she floated up and up */
    if (typeof XS !== 'undefined') XS.base.mg = .05 - .034 * Math.min(1, MG.holdT / 1.2); /* wide at first, tightening while held */
    if (held && MG.spin > .5 && P.grounded) { const k = Math.max(0, 1 - dt * 2.6); P.vel.x *= k; P.vel.z *= k; } /* heavy: she slows while it fires */ }
  if (held && !MG.sndOn) { MG.sndOn = mgSnd('start'); MG.looped = false; } else if (held && MG.sndOn) mgSnd('loop'); /* (build 775) EVERY frame while held: sfxMG's watchdog (06 MGSND.dog .35 s) stops a voice nobody feeds -- one 'loop' call at spin-up let it die ~.35 s into every burst, and the per-round placeholder is muted once sfxMG exists: the gun went silent */
  if (!held && MG.sndOn) { mgSnd('stop'); MG.sndOn = false; }
  MG.heat = Math.max(0, MG.heat - dt * (held && MG.spin >= 1 ? 0 : MG.over ? MG.overCool : MG.cool)); if (MG.over && MG.heat <= .2) { MG.over = false; sfxSet('ui', .5, .9, 1); }
  const hk = Math.pow(MG.heat, 1.4); for (const m of MG.mats) m.emissive.setRGB(1.6 * hk, .32 * hk, .04 * hk);
  if (w !== 'mg' && flashLight.color.g < .99) flashLight.color.copy(_mgW);
  mgFlashTick(dt); mgHud(w === 'mg'); }
setTimeout(() => { if (window.JAX) window.JAX.mgfire = { MG, get MGSND() { return typeof MGSND !== 'undefined' ? MGSND : null; }, get AR() { return typeof AR !== 'undefined' ? AR : null; }, input, mag: () => arMag('mg'), reload: () => arStart('mg', true), cancel: () => arCancel(), arm: () => { setWeapon(WEAPONS.indexOf('mg')); player.swapT = 99; return weapon(); }, w: () => weapon(), stopFire: t => sndStopFire(t) }; }, 0); /* (debug) the MG fire-loop test hook */
function mgHud(on) { if (!MG.hud) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);width:96px;height:7px;border-radius:4px;background:rgba(10,8,18,.75);border:1px solid rgba(255,255,255,.25);z-index:19;pointer-events:none;display:none;overflow:hidden';
    d.innerHTML = '<div style="height:100%;width:0;background:linear-gradient(90deg,#ffd040,#ff7a20,#ff2a10)"></div>'; document.body.appendChild(d); MG.hud = d; MG.hudIn = d.firstChild; }
  const show = on && !selecting && (MG.heat > .02 || MG.over); if ((MG.hud.style.display !== 'none') !== show) MG.hud.style.display = show ? '' : 'none'; if (!show) return;
  MG.hudIn.style.width = (MG.heat * 100).toFixed(0) + '%'; MG.hud.style.borderColor = MG.over ? (clock % .3 < .15 ? '#ff3a20' : 'rgba(255,255,255,.25)') : 'rgba(255,255,255,.25)'; }
setTimeout(() => { try { if (typeof FLOUR !== 'undefined' && FLOUR.K.rifle_auto) FLOUR.K.mg = FLOUR.K.rifle_auto; if (typeof WPRO !== 'undefined') WPRO.mg = WPRO.rifle_auto; if (typeof XS !== 'undefined') { XS.base.mg = .05; XS.kick.mg = .004; XS.base.shotgun = .03; XS.kick.shotgun = .02; XS.base.uzi = .03; XS.kick.uzi = .006; } if (typeof FLOUR !== 'undefined' && FLOUR.K.pistol) FLOUR.K.uzi = FLOUR.K.pistol; if (typeof WPRO !== 'undefined') WPRO.uzi = WPRO.pistol; if (typeof FLOUR !== 'undefined' && FLOUR.K.rifle) FLOUR.K.shotgun = FLOUR.K.rifle; if (typeof WPRO !== 'undefined') WPRO.shotgun = WPRO.rifle; } catch (e) { console.warn('mg tables', e); } }, 0);
// ---- THE SHOTGUN (his: "add a SHOTGUN to the gun beacons too"): weapon 'shotgun' (06 WEAPONS, 09 GUNS.shotgun, the rack slot): the rifle cut down (shorter,
// fatter) on its own darkened materials with a hot orange band, the rifle hold. One trigger = SG.n pellets (the fired bullet + SG.n - 1 more) in a SG.cone
// cone through the normal bullet path; each pellet's damage falls off with distance (full to SG.near m, SG.floor x by SG.far m) -- ~1.1 shots/s, a big
// low BOOM + the fire flash (MGF) wide, a camera kick, then the PUMP: the gun jolts back and forward with a click-clack.
const SG = { n: 8, cone: .085, near: 4, far: 15, floor: .2, pump: .38, mats: [] };
function sgModel(sc) { const c = sc.clone(true); c.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.color) o.material.color.multiplyScalar(.55).lerp(new THREE.Color(.55, .22, .08), .25); o.material.emissive = new THREE.Color(.12, .04, 0); SG.mats.push(o.material); } });
  const w = new THREE.Group(), wi = new THREE.Group(); wi.add(c); w.add(wi); w.rotation.y = LONGFIX.rifle; wi.scale.set(.8, 1.35, 1.35); w.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(w); w.visible = false; longGun.add(w);
  LONG.shotgun = { obj: w, inner: wi, muzzle: new THREE.Vector3(bx.min.x, THREE.MathUtils.lerp(bx.min.y, bx.max.y, .55), (bx.min.z + bx.max.z) / 2) }; }
const _sgD = new THREE.Vector3(), _sgA = new THREE.Vector3(), _sgB = new THREE.Vector3();
function sgShot(U, GN) { if (!U) return; const d = _sgD.copy(U.v).normalize(), sp = U.v.length(); U.sg = 1; U.dmg0 = U.dmg;
  _sgA.crossVectors(d, Math.abs(d.y) < .9 ? _sgB.set(0, 1, 0) : _sgB.set(1, 0, 0)).normalize(); _sgB.crossVectors(d, _sgA);
  for (let i = 1; i < SG.n; i++) { const a = Math.random() * 6.283, r = SG.cone * Math.sqrt(Math.random()), v = d.clone().addScaledVector(_sgA, Math.cos(a) * r).addScaledVector(_sgB, Math.sin(a) * r).normalize();
    const m = new THREE.Mesh(bulGeo, bulMat); m.position.copy(U.o); m.lookAt(U.o.clone().add(v)); m.scale.z = .7; scene.add(m);
    bullets.push({ m, o: U.o.clone(), v: v.multiplyScalar(sp * rand(.92, 1.05)), age: 0, dmg: U.dmg, dmg0: U.dmg, sg: 1, life: U.life }); }
  const k = MG.flashK; MG.flashK = 1.55; mgFlash(U.o, d); MG.flashK = k; flashLight.color.copy(_mgC); flashT = FLASH.t * 1.6;
  shk('gun', .3); player.recoil = Math.max(player.recoil || 0, 1.3); sfxSet('boom', .35, 1.55, 1.75); haptic(18);
  puff(U.o.clone().addScaledVector(d, .4), d.clone().multiplyScalar(2).add(new THREE.Vector3(0, .5, 0)), .5, .12, .5, 0xcfc8be, 0x7a756e, false, .45, 2);
  SG.pumpT = 0; setTimeout(() => sfxSet('eq_rifle', .45, 1.25, 1.35), SG.pump * 1000 * .35); setTimeout(() => sfxSet('eq_rifle', .4, 1.45, 1.55), SG.pump * 1000 * .75); }
function sgTick(dt) { for (const U of bullets) if (U.sg) { const dist = U.age * U.v.length(); U.dmg = U.dmg0 * (dist < SG.near ? 1 : Math.max(SG.floor, 1 - (dist - SG.near) / (SG.far - SG.near) * (1 - SG.floor))); }
  const L = LONG.shotgun; if (L && SG.pumpT != null) { SG.pumpT += dt; const u = SG.pumpT / SG.pump; L.inner.position.x = u < 1 ? Math.sin(Math.PI * Math.min(1, u * 1.4)) * .07 : 0; if (u >= 1) SG.pumpT = null; } } /* the pump: back and forward */
// ---- THE UZI (his: "get the UZI going"): weapon 'uzi', one-handed -- the PISTOL's hold, holster and gun (isPis), its model swapped while it is out: the
// pistol stretched into a compact SMG + a box magazine (UZI.m in the pistol group), the muzzle moved to its tip. ~13 rps, a small spread, light damage, a
// short reach (its rounds live UZI.life x a pistol's), a rattly pitched-up crack.
const UZI = { m: null, sc: null, life: .55, mag: new THREE.MeshStandardMaterial({ color: 0x1c1e26, roughness: .45, metalness: .6 }) };
function uziTick() { if (!PISTOL.glb) return; if (!UZI.m) { UZI.sc = pistol.children.find(c => c !== muzzleFlash && c.type !== 'Mesh' && c.children.length); if (!UZI.sc) return;
    const g = new THREE.Group(), c = UZI.sc.clone(true); c.scale.copy(UZI.sc.scale).multiply(new THREE.Vector3(1.28, 1.05, 1.1)); c.position.copy(UZI.sc.position); c.quaternion.copy(UZI.sc.quaternion); g.add(c);
    const mag = new THREE.Mesh(bevTag(new THREE.BoxGeometry(.045, .16, .032)), UZI.mag); mag.position.set(.035, -.11, 0); mag.rotation.z = -.18; mag.castShadow = true; g.add(mag);
    const sh = new THREE.Mesh(bevTag(new THREE.BoxGeometry(.1, .035, .04)), UZI.mag); sh.position.set(-.27, .09, 0); g.add(sh); g.visible = false; g.userData.uziM = 1; UZI.sc.userData.pisM = 1; pistol.add(g); UZI.m = g; }
  const w = weapon(), uz = w === 'uzi' || (w === 'dual' && DBP.kR === 'uzi'), uzL = w === 'dual' && DBP.kL === 'uzi';
  if (UZI.m.visible !== uz) { UZI.m.visible = uz; UZI.sc.visible = !uz; PISTOL.muzzle.x = uz ? -.33 : -.245; muzzleFlash.position.x = uz ? -.37 : -.3; }
  /* (dual by pickup) the LEFT gun (pistolL: clones of the pistol's children) shows its own kind */
  if (pistolL.children.length) { if (!pistolL.children.some(c => c.userData.uziM)) { const c = UZI.m.clone(true); c.userData.uziM = 1; pistolL.add(c); }
    if (UZI.uzL !== uzL) { UZI.uzL = uzL; for (const c of pistolL.children) { if (c.userData.uziM) c.visible = uzL; else if (c.userData.pisM) c.visible = !uzL; } } }
  dbpIcon(); }
// ---- DUAL BY PICKUP (his: "instead of a separate 'dual' pickup, maybe you dual-wield every time you get an additional one: you always have a pistol, so
// picking up a pistol = dual pistols. A second Uzi = dual Uzis. Maybe you can dual-wield an Uzi and a pistol"). The 'dual' weapon now carries a KIND per hand
// (DBP.kR / kL: 'pistol' | 'uzi'). A ONE-HANDED pickup (pistol / Uzi) fills the off hand (loadEquip -> dbpEquip): pistol + pistol = dual pistols; Uzi in
// hand + Uzi = dual Uzis; pistol in hand + an Uzi with no free slot = mixed; a second gun upgrades a dual's pistol hand. Two-handed guns replace both hands
// as before; back to the pistol slot = the dual pair, off hand kept. Each shot takes ITS hand's damage / reach / rate / sound / model. The separate 'dual'
// pickup no longer drops (beacons + starters give a pistol). The rack's dual slot shows both hands' icons. Perf: DUAL BY PICKUP ON / OFF.
const DBP = { on: true, kR: 'pistol', kL: 'pistol', K: { pistol: { dmg: 1, life: 1, cd: .1 }, uzi: { dmg: .38, life: .55, cd: .04 } }, icon: '' };
var DUALSND = '';
try { if (localStorage.getItem('santa.dbp') === '0') DBP.on = false; } catch (e) {}
function dbpShot(U) { const hand = DUAL.side === 'L' || (DUAL.side === 'A' && DUAL.next === 'L') ? 'L' : 'R', k = hand === 'L' ? DBP.kL : DBP.kR, K = DBP.K[k];
  DUALSND = k; if (U) { U.dmg = K.dmg; if (!(typeof BRNG !== 'undefined' && BRNG.on)) U.life = (U.life || PISTOL.life) * K.life; }   /* (Dec 8 BULLET RANGE: ACCURACY -- no shortened reach) */ player.fireCd = K.cd * (PW.on.rapid ? PW.rapidK : 1); }
function dbpEquip(g, put) { const S = LOAD.slots, w = weapon(), slot = (a, b) => { const i = S.indexOf(a); if (i < 0) return false; S[i] = b; return true; };
  if (g === 'pistol') { if (S.includes('dual')) {} else if (S.includes('uzi') && w === 'uzi') { slot('uzi', 'dual'); DBP.kR = 'uzi'; DBP.kL = 'pistol'; }
    else { if (!slot('pistol', 'dual')) { const i = S.indexOf(null); if (i < 0) return false; S[i] = 'dual'; } DBP.kR = DBP.kL = 'pistol'; } }
  else if (g === 'uzi') { if (S.includes('uzi')) { slot('uzi', 'dual'); DBP.kR = DBP.kL = 'uzi'; }
    else if (S.includes('dual')) { if (DBP.kL === 'pistol') DBP.kL = 'uzi'; else if (DBP.kR === 'pistol') DBP.kR = 'uzi'; }
    else if (S.includes(null)) return false; /* the first Uzi takes a free slot as a gun of its own */
    else if (w === 'pistol') { slot('pistol', 'dual'); DBP.kR = 'pistol'; DBP.kL = 'uzi'; }
    else return false; }
  else return false;
  rackSync(); put(WEAPONS.indexOf('dual')); sfxSet('eq_pistol', .5, 1.05, 1.15); lootToast(DBP.kR === DBP.kL ? 'DUAL ' + DBP.kR.toUpperCase() + 'S!' : 'DUAL UZI + PISTOL!', 0xff7ad0); return true; }
function dbpIcon() { const k = DBP.kR + DBP.kL; if (k === DBP.icon) return; const el = document.querySelector('#wswap [data-w="dual"] svg'), pa = document.querySelector('#wswap [data-w="pistol"] svg'), ua = document.querySelector('#wswap [data-w="uzi"] svg');
  if (!el || !pa || !ua) return; DBP.icon = k; const ic = q => (q === 'uzi' ? ua : pa).innerHTML;
  el.innerHTML = '<g transform="translate(0,5) scale(.52)">' + ic(DBP.kL) + '</g><g transform="translate(24,5) scale(.52)">' + ic(DBP.kR) + '</g>'; }
var IMPMUTE = 0; /* (pistol types) while set, impactFx's surface sounds are silent (06 sfxSet / sfxBullet): the type's sfxGun 'hit' plays instead */
const PTYPE = { k: 'classic', keys: ['classic', 'plasma', 'laser', 'rail', 'ray'], pool: [],
  D: { classic: null,
    plasma: { cd: .2, dmg: 1.4, speed: .55, col: 0xff3ad0, core: 0xffd0f4 },
    laser: { cd: .07, dmg: .45, range: 42, life: .06, w: .018, col: 0xff4ae0 },
    rail: { cd: .75, dmg: 4, range: 48, pierce: 6, life: .55, w: .05, col: 0xd04aff, shake: .3 },
    ray: { cd: .11, dmg: .6, range: 15, life: .1, w: .03, col: 0x7affd8 } } };
try { const v = localStorage.getItem('santa.ptype'); if (PTYPE.keys.includes(v)) PTYPE.k = v; } catch (e) {}
{ const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5); /* a beam: z 0..1, scaled to its length */
  const helix = []; for (let i = 0; i <= 240; i++) { const u = i / 240, a = u * 6.283 * 14; helix.push(new THREE.Vector3(Math.cos(a), Math.sin(a), u)); }
  const wave = []; for (let i = 0; i <= 160; i++) { const u = i / 160; wave.push(new THREE.Vector3(Math.sin(u * 6.283 * 9), 0, u)); }
  PTYPE.geo = { beam: unit, helix: new THREE.BufferGeometry().setFromPoints(helix), wave: new THREE.BufferGeometry().setFromPoints(wave), bolt: new THREE.OctahedronGeometry(1, 0) };
  const mk = (geo, line) => { const mat = (line ? new THREE.LineBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      : new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); const m = line ? new THREE.Line(geo, mat) : new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t: 0, T: 1, kind: line ? 'line' : 'mesh' }; };
  for (let i = 0; i < 14; i++) PTYPE.pool.push(mk(unit, false)); for (let i = 0; i < 8; i++) PTYPE.pool.push(Object.assign(mk(PTYPE.geo.helix, true), { g: 'helix' })); for (let i = 0; i < 10; i++) PTYPE.pool.push(Object.assign(mk(PTYPE.geo.wave, true), { g: 'wave' }));
  PTYPE.boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PTYPE.D.plasma.core).multiplyScalar(2.4), toneMapped: false }); PTYPE.boltTr = blAdd(PTYPE.D.plasma.col, 2, .75); }
function ptBeam(kind, a, b, w, col, T, k = 1, roll = 0) { const S = PTYPE.pool.find(s => !s.m.visible && (kind === 'beam' ? s.kind === 'mesh' : s.g === kind)); if (!S) return null;
  const L = a.distanceTo(b); S.m.position.copy(a); S.m.lookAt(b); S.m.rotateZ(roll); S.m.scale.set(w, w, Math.max(.01, L)); S.m.material.color.set(col).multiplyScalar(2.2 * k); S.m.material.opacity = 1; S.m.visible = true; S.t = 0; S.T = T; S.k = k; return S; }
function ptypeTick(dt) { /* (2) the RAIL CHARGE: a wind-up while the trigger is held on the rail pistol; the shot ends it (sfxGun's fire stops it), a let-go cancels it */
  { const want = PTYPE.k === 'rail' && typeof sfxGun === 'function' && input.firing && !selecting && (weapon() === 'pistol' || weapon() === 'dual');
    if (want && !PTYPE.ch) { try { PTYPE.ch = sfxGun('rail', 'charge', { dur: Math.max(.2, player.fireCd > 0 ? player.fireCd : PTYPE.D.rail.cd) }) || { stop() {} }; } catch (e) { PTYPE.ch = { stop() {} }; } }
    else if (!want && PTYPE.ch) { try { PTYPE.ch.stop(); sfxGun('rail', 'cancel'); } catch (e) {} PTYPE.ch = null; } } for (const S of PTYPE.pool) { if (!S.m.visible) continue; S.t += dt; const u = S.t / S.T; if (u >= 1) { S.m.visible = false; continue; } S.m.material.opacity = Math.pow(1 - u, S.g === 'helix' ? 1.4 : .8);
    if (S.g === 'helix') { S.m.scale.x *= 1 + dt * 1.6; S.m.scale.y = S.m.scale.x; S.m.rotateZ(dt * 3); } else if (S.g === 'wave') S.m.rotateZ(dt * 25); }
  for (const U of bullets) if (U.pt === 'plasma' && U.m.visible) { U.age2 = (U.age2 || 0) + dt; U.m.rotation.z += dt * 18; const s = 1 + .18 * Math.sin(U.age2 * 40); U.m.scale.x = U.m.scale.y = U.bs * s; } }
function ptSnd(k, what, p = null, h = null) { if (typeof sfxGun === 'function') { try { sfxGun(k, what, p ? { d: p.distanceTo(player.pos), mat: typeof h === 'string' ? h.replace(/^block_/, '') : undefined } : undefined); return true; } catch (e) {} } return false; }
// a hitscan line: steps through bulletHit, impact FX at each hit; pierce = enemies / blocks it passes through before it stops
function ptTrace(from, dir, R, dmg, pierce, onHit) { const p = from.clone(), st = dir.clone().multiplyScalar(.2); let n = Math.ceil(R / .2), left = pierce; const cvR = typeof coverShotR === 'function' ? Math.max(0, coverShotR()) : 0; /* (07e) a hitscan shot from cover ignores the cover piece too */
  for (let s = 0; s < n; s++) { p.add(st); if (cvR && p.distanceToSquared(from) < cvR * cvR && cvSolid(p.x, p.y, p.z)) { COVER.skipped++; continue; } const h = bulletHit(p, dir, dmg); if (!h) continue; IMPMUTE = typeof sfxGun === 'function' ? 1 : 0; try { impactFx(p.clone(), dir, h); } finally { IMPMUTE = 0; } onHit(p.clone(), h);
    if (left > 0 && h !== 'ground' && h !== 'stone') { left--; p.addScaledVector(dir, .8); s += 4; continue; } return p; }
  return p; }
function ptypeFire(U, from, dir, GN) { const k = PTYPE.k, D = PTYPE.D[k]; if (!D || (GN !== GUNS.pistol && GN !== GUNS.dual) || (GN === GUNS.dual && DUALSND === 'uzi')) return false;
  if (k === 'rail' && PTYPE.ch) PTYPE.ch = null; /* the fire sound stops the charge; the next hold winds a new one */
  U.pt = k; player.fireCd = D.cd * (GN === GUNS.dual ? .75 : 1) * (PW.on.rapid ? PW.rapidK : 1); const dmg = D.dmg * (PW.on.power ? PW.dmgK : 1);
  if (k === 'plasma') { U.v.multiplyScalar(D.speed); U.dmg = dmg; U.life = (U.life || PISTOL.life) / D.speed * .9; U.m.geometry = PTYPE.geo.bolt; U.m.material = PTYPE.boltMat; U.bs = .045; U.m.scale.set(U.bs, U.bs, .2);
    for (const c of [...U.m.children]) U.m.remove(c); const t = new THREE.Mesh(BLOOK.trail, PTYPE.boltTr); t.scale.set(.035 / (.06 * U.bs), .035 / (.06 * U.bs), 2.6); U.m.add(t); return true; } /* a ~3.5 cm x 0.5 m wake, in the bolt's own (tiny) scale */
  U.v.set(0, 0, 0); U.life = -1; U.m.visible = false; /* hitscan: the trace does the work */
  const col = new THREE.Color(D.col), hits = [];
  const end = ptTrace(from, dir, D.range, dmg, k === 'rail' ? D.pierce : 0, (p, h) => { hits.push(p); ptSnd(k, 'hit', p, h);
    if (k === 'laser') { spark(p, new THREE.Vector3(0, 0, 0), .12, .32, 8, [2.6, 2.4, 2.6], { drag: 1 }); for (let q = 0; q < 5; q++) spark(p, dir.clone().multiplyScalar(-2).add(new THREE.Vector3(rand(-2, 2), rand(0, 3), rand(-2, 2))), rand(.15, .3), rand(.06, .1), 8 + q % 4, [2.4, .5, 2], { drag: 2, rise: -6 }); }
    else if (k === 'rail') { ringFx(p, { kind: 'impact', r: .55, tint: [1.4, .7, 1.8] }); for (let q = 0; q < 8; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(-1, 4), rand(-4, 4)), rand(.2, .35), rand(.08, .14), 8 + q % 4, [1.6, .5, 2.4], { drag: 3 }); }
    else if (k === 'ray') { ringFx(p, { kind: 'impact', r: .4, tint: [.6, 1.6, 1.3] }); for (let q = 0; q < 4; q++) spark(p, new THREE.Vector3(rand(-2, 2), rand(0, 2.5), rand(-2, 2)), rand(.2, .3), rand(.08, .12), q % 4, [.5, 2.2, 1.7], { drag: 2 }); } });
  if (k === 'laser') { ptBeam('beam', from, end, D.w, col, D.life, 1.2); ptBeam('beam', from, end, D.w * .4, 0xffffff, D.life, 1); }
  else if (k === 'rail') { ptBeam('beam', from, end, D.w, col, D.life * .5, 1.3); ptBeam('beam', from, end, D.w * .35, 0xffffff, D.life * .4, 1); ptBeam('helix', from, end, .07, col, D.life * 1.6, .9, rand(0, 6.28));
    shk('gun', D.shake); player.recoil = Math.max(player.recoil || 0, 1.4); ringFx(from.clone().addScaledVector(dir, .25), { kind: 'impact', r: .35, normal: dir, tint: [1.3, .6, 1.8] }); }
  else if (k === 'ray') { const L = from.distanceTo(end); for (const r of [0, Math.PI / 2]) ptBeam('wave', from, end, .07, col, D.life, 1, r); ptBeam('beam', from, end, D.w * .5, 0xd8fff4, D.life * .8, .8);
    for (let q = 1; q <= 3; q++) ringFx(from.clone().addScaledVector(dir, Math.min(L, 1.2) * q / 3 + .2), { kind: 'impact', r: .18 + q * .06, T: .16, normal: dir, tint: [.5, 1.6, 1.3] }); }
  return true; }
function ptypeHit(U, dir, hit) { if (U.pt !== 'plasma') return; const p = U.m.position; ptSnd('plasma', 'hit', p, hit);
  ringFx(p, { kind: 'impact', r: .5, tint: [1.8, .5, 1.6] }); for (let q = 0; q < 9; q++) spark(p, dir.clone().multiplyScalar(-2.5).add(new THREE.Vector3(rand(-3, 3), rand(0, 3.5), rand(-3, 3))), rand(.2, .4), rand(.08, .16), 8 + q % 4, q % 3 ? [2.4, .45, 2] : [2.6, 2.4, 2.6], { drag: 2.5, rise: -5 });
  puff(p.clone(), new THREE.Vector3(rand(-.3, .3), rand(.6, 1.2), rand(-.3, .3)), .45, .12, .35, 0x6a4a70, 0x2a2030, false, .4, 2); /* the fizz */ }
function pwBullet(U, GN) { const on = PW.on, ks = Object.keys(on), lv = comboLv(); if (!ks.length && lv < 1) return;
  U.pw = 1; U.col = ks.length ? PWD[ks[0]].c : COMBO.blue;
  if (on.power) { U.dmg *= PW.dmgK; U.m.scale.set(2.4, 2.4, 1.3); } if (on.fast) { U.v.multiplyScalar(PW.fastK); U.m.scale.z *= 1.9; }
  if (on.pierce) U.pierce = PW.pierceN; if (on.explosive) U.boom = 1;
  // the look: core + trails, longer with the combo
  const len = (1.1 + lv * .55) * (on.fast ? 1.6 : 1) / U.m.scale.z, wk = 1 / (.06 * U.m.scale.x); /* widths in metres, whatever the bullet's own scale */
  if (ks.length) { U.m.material = BLOOK.core[ks[0]]; ks.slice(0, 2).forEach((k, i) => { const t = new THREE.Mesh(BLOOK.trail, BLOOK.tr[k]); t.scale.set((.035 + i * .03) * wk, (.035 + i * .03) * wk, len * (1 - i * .25)); U.m.add(t); }); }
  else { const t = new THREE.Mesh(BLOOK.trail, BLOOK.fireIn); t.scale.set(.03 * wk, .03 * wk, len * .8); U.m.add(t); }
  if (on.explosive) { const t = new THREE.Mesh(BLOOK.trail, BLOOK.tr.spread); t.scale.set(.06 * wk, .06 * wk, len * .7); U.m.add(t); const tip = new THREE.Mesh(BLOOK.tip, BLOOK.tipM); tip.scale.setScalar(1 / U.m.scale.x); U.m.add(tip); } /* (build 403) a hot magenta wake + a glowing tip */
  if (lv >= 2) { const f = new THREE.Mesh(BLOOK.trail, BLOOK.fire); f.scale.set((.075 + .015 * lv) * wk, (.075 + .015 * lv) * wk, len * 1.25); U.m.add(f); } // the FIERY BLUE OUTLINE
  if (!U.extra) { const c = U.col; for (let q = 0; q < 4; q++) puff(U.m.position, U.v.clone().normalize().multiplyScalar(rand(1, 4)).add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))), rand(.06, .12), .14, .02, 0xffffff, c, true, 1, 4); }
  if (on.spread && !U.extra) for (const s of [-1, 1]) { const m = new THREE.Mesh(U.m.geometry, U.m.material); m.scale.copy(U.m.scale); for (const ch of U.m.children) m.add(ch.clone()); const v = _lootRot(U.v.clone(), s * PW.spreadA);
    m.position.copy(U.m.position); m.lookAt(_lootA.copy(m.position).add(v)); scene.add(m); bullets.push({ m, v, age: 0, dmg: U.dmg, pw: 1, col: U.col, pierce: U.pierce, boom: U.boom, extra: 1 }); } }
// EXPLOSIVE ROUNDS THAT READ (build 403, his: "when I get explosive bullets and shoot, you can't tell anything different is happening -- partly the noise"):
// each impact is a real small blast (explode: carves blocks in PW.boomR, hurts what is in it, kicks the grid as a 'rocket' kind) + a punchy layered BOOM
// (voice-capped: at most one full boom per PW.boomCd s, the rest a lighter pop, so the auto rifle cannot stack 12 at once), an orange shock RING facing the
// camera and a burst of hot orange / magenta sparks
/* (1544, his 1538 crash: explosive rounds held on the robot boss at full fire rate, screen recording) a FULL round blast at most every BLB.roundGap s; the
   rounds between are cheap (03 BLAST BUDGET: same damage + carving, no warp / ring / ground fx) with 3 sparks and no shock ring */
function boomHit(p) { const full = !BLB.on || clock - (PW.boomFx || -9) >= BLB.roundGap; if (full) PW.boomFx = clock; BLB.force = !full; try { explode(p.clone(), PW.boomR, .6, .3, false, 'pop', null); } finally { BLB.force = false; }
  const v = Math.max(.25, 1 - p.distanceTo(player.pos) / 40); if (clock - PW.boomT > PW.boomCd) { PW.boomT = clock; sfxSet('boom', .55 * v, 1.45, 1.9); } else sfxSet('pop', .35 * v, 1.1, 1.5);
  for (let q = 0; q < (full ? 14 : 3); q++) spark(p, new THREE.Vector3(rand(-5, 5), rand(-1, 5), rand(-5, 5)), rand(.25, .45), rand(.12, .24), q % 4, q % 3 ? [2.4, .9, .2] : [2.2, .4, 1.6], { drag: 3, rise: -5 });
  if (full) ringFx(p, { kind: 'shock', r: 1.5, T: .38, tint: [1.7, .85, .35], sparks: 8 }); } /* (build 449) the shared ring (03c), hot orange, facing the camera */
function lootHit(U, dir, hit) { // a powered bullet hit something: its colour bursts there; true = it flies on
  const p = U.m.position, c = U.col || COMBO.blue, lv = comboLv();
  for (let q = 0; q < 6 + lv * 2; q++) puff(p, new THREE.Vector3(rand(-4, 4), rand(-1, 4), rand(-4, 4)).addScaledVector(dir, -3), rand(.12, .25), .12, .02, 0xffffff, c, true, 1, 3);
  if (lv >= 1 && Math.random() < .5) comboWarp(p, .18 + lv * .06);
  if (U.boom) { if (p.distanceTo(player.pos) > 2.2) boomHit(p); else for (let q = 0; q < 8; q++) puff(p, new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), .3, .2, .5, 0xffe9a0, 0xff6010, true, 1, 2); }
  if (U.pierce > 0 && hit !== 'ground' && hit !== 'stone') { U.pierce--; p.addScaledVector(dir, hit === 'golem' || hit === 'robot' ? 1.2 : .35); return true; }
  return false; }
// the combo HUD: under the volts
const comboEl = document.createElement('div');
comboEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 68px);transform:translateX(-50%);z-index:20;pointer-events:none;display:none;font:900 14px/1 system-ui,sans-serif;letter-spacing:.14em;color:#fff;text-align:center';
comboEl.innerHTML = '<span></span><div style="margin:3px auto 0;width:70px;height:2px;background:rgba(255,255,255,.15)"><div style="height:100%;background:currentColor"></div></div>';
document.body.appendChild(comboEl);
const comboTxt = comboEl.firstElementChild, comboBar = comboEl.lastElementChild.firstElementChild;
function comboKill(p) { COMBO.n = COMBO.t > 0 ? COMBO.n + 1 : 1; COMBO.t = COMBO.win; COMBO.best = Math.max(COMBO.best, COMBO.n); cyScore('kill', { n: COMBO.n }); /* (1013) the score bus (08d) */ const lv = comboLv();
  if (COMBO.n >= 2) { comboTxt.textContent = 'COMBO ×' + COMBO.n; const col = ['#ffffff', '#9ae8ff', '#4ab0ff', '#7ac8ff'][lv];
    comboEl.style.color = col; comboEl.style.textShadow = lv >= 2 ? `0 0 8px ${col},0 0 18px #1a6aff,0 1px 2px #000` : `0 0 6px ${col},0 1px 2px #000`;
    comboEl.animate([{ transform: `translateX(-50%) scale(${1.25 + lv * .1})` }, { transform: 'translateX(-50%) scale(1)' }], { duration: 180 });
    sfxSet('ui', .18 + lv * .04, 1 + Math.min(COMBO.n, 16) * .05, 1.02 + Math.min(COMBO.n, 16) * .05); }
  if (lv >= 1 && p) comboWarp(p, .45 + lv * .2); }
function comboWarp(p, k) { if (!COMBO.warp) return; _lootA.copy(p).project(camera); if (_lootA.z > 1 || Math.abs(_lootA.x) > 1.2 || Math.abs(_lootA.y) > 1.2) return;
  const W = KL.warp; if (W.z > k * .6 && W.w < .25) return; W.set((_lootA.x + 1) / 2, (_lootA.y + 1) / 2, Math.min(1.2, k), 0); }
function comboTick(dt) { if (COMBO.t > 0) { COMBO.t -= dt; if (COMBO.t <= 0) { COMBO.n = 0; } }
  const show = COMBO.n >= 2 && !selecting && !CMBX.on; /* (09d) the HIT combo replaces this readout */ if (comboEl.style.display !== (show ? '' : 'none')) comboEl.style.display = show ? '' : 'none';
  if (show) comboBar.style.width = (100 * COMBO.t / COMBO.win).toFixed(1) + '%';
  const W = KL.warp; if (W.z > 0) { W.w += dt * .75; W.z *= Math.exp(-3.2 * dt); if (W.z < .003 || !COMBO.warp) W.z = 0; }
  const fl = .55 + .25 * Math.sin(clock * 37) + .2 * Math.sin(clock * 23); BLOOK.fire.opacity = .45 + .35 * fl; }
// LOOTWARM: one of each drop, hidden in the scene from boot, so warmAll compiles every loot program behind the loading card
const LOOTWARM = new THREE.Group(); LOOTWARM.position.set(0, -50, 0);
for (const [t, s] of [['volts'], ['health'], ['ammo', 'rifle'], ['weapon', 'rpg'], ['weapon', 'homing'], ['ammo', 'homing'], ...Object.keys(PWD).map(k => ['power', k])]) { const m = lootMesh(t, s); m.visible = false; LOOTWARM.add(m); }
for (const mt of [...Object.values(BLOOK.core), ...Object.values(BLOOK.tr), BLOOK.fire, BLOOK.fireIn]) { const m = new THREE.Mesh(BLOOK.trail, mt); m.visible = false; LOOTWARM.add(m); }
scene.add(LOOTWARM);
// ---- the HUD: VOLTS counter (under the power count), a pickup TOAST, and the AMMO count on each gun of the rack
const voltsEl = document.createElement('div');
voltsEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 52px);transform:translateX(-50%);z-index:20;pointer-events:none;display:none;transition:transform .12s';
const voltsVal = hudFrame(voltsEl, 'volts', '#ffb000'); // (build 481) his VOLTS frame
document.body.appendChild(voltsEl);
const toastEl = document.createElement('div');
toastEl.style.cssText = 'position:fixed;left:50%;top:58%;transform:translate(-50%,0);z-index:21;pointer-events:none;opacity:0;font:900 15px/1 system-ui,sans-serif;letter-spacing:.14em;color:#fff;text-shadow:0 0 8px currentColor,0 1px 2px #000;transition:opacity .25s,transform .25s;white-space:nowrap';
document.body.appendChild(toastEl);
let toastT = 0;
function lootToast(txt, c) { return; /* no helper text (see tipToast, 05zz_chimtip) */ toastEl.textContent = txt; toastEl.style.color = '#' + new THREE.Color(c).getHexString(); toastEl.style.transition = 'none'; toastEl.style.opacity = 1; toastEl.style.transform = 'translate(-50%,0) scale(1.25)';
  void toastEl.offsetWidth; toastEl.style.transition = 'opacity .35s, transform .2s'; toastEl.style.transform = 'translate(-50%,0) scale(1)'; toastT = 1.1; }
function voltsDraw(kick) { voltsVal.textContent = LOOT.volts; if (kick && typeof hudPulse === 'function') hudPulse('volts'); /* (785) */ if (kick) { voltsEl.style.transform = 'scale(1.2)'; setTimeout(() => { voltsEl.style.transform = 'none'; }, 110); } }
voltsDraw();
let ammoShown = '';
function ammoHud() { const k = AMMO.rifle + ',' + AMMO.rifle_auto + ',' + AMMO.rpg + ',' + AMMO.homing; if (k === ammoShown) return; ammoShown = k;
  for (const el of document.querySelectorAll('#wswap [data-w]')) { const w = el.dataset.w; if (!(w in AMMO)) continue;
    let b = el.querySelector('.ammo'); if (!b) { b = document.createElement('span'); b.className = 'ammo'; b.style.cssText = 'position:absolute;right:2px;bottom:0;font:800 9px/1 system-ui;color:#fff;text-shadow:0 1px 2px #000;pointer-events:none'; el.style.position = 'relative'; el.appendChild(b); }
    b.textContent = AMMO[w]; el.style.opacity = AMMO[w] > 0 ? '' : '.35'; } }
// ---- rolling + dropping
function lootPick(src) { const T = LOOT.tables[src] || LOOT.tables.crate, W = (k, w) => k === 'power' ? w * INV.dropK : k === 'drone' ? w * DRN.dropW / 3 : w; let s = 0; for (const [k, w] of T) s += W(k, w); let r = Math.random() * s; for (const [k, w] of T) { r -= W(k, w); if (r <= 0) return k; } return 'none'; } /* (inventory) POWER DROPS: the power weight x INV.dropK */
function lootRoll(p, src = 'crate') { if (!LOOT.on) return; const k = lootPick(src); if (k === 'none') return;
  const at = p.clone ? p.clone() : new THREE.Vector3(p.x, p.y, p.z);
  if (k === 'volts') { const n = src === 'cell' ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) lootDrop('volts', at, null, i / n); }
  else if (k === 'ammo') lootDrop('ammo', at, lootAmmoGun());
  else if (k === 'weapon') lootDrop('weapon', at, pickOf(Math.random, ['rifle', 'rifle_auto', 'mg', 'shotgun', 'uzi', 'arc', 'rpg', 'homing']));
  else if (k === 'power') lootDrop('power', at, pickOf(Math.random, Object.keys(PWD).filter(q => !PWD[q].drone)));
  else if (k === 'drone') lootDrop('power', at, droneRollKind()); /* (1029) a drone power-up (12c) */
  else if (k === 'orb') { const kind = pickOf(Math.random, ['plasma', 'cluster', 'vortex', 'plasma', 'cluster']), g = makeOrb(kind); g.position.copy(at).setY(at.y + .4); scene.add(g); ORBS.push({ g, kind, t: -1, drop: 1 }); }
  else lootDrop(k, at);
  if (k !== 'none') sfxSet('pop', .45, 1, 1.25); }
function lootAmmoGun() { const w = weapon(); if (w in AMMO) return w; // the gun she holds -- or, on the pistol, the one she is lowest on
  let best = 'rifle', lo = 9; for (const g in AMMO) { const f = AMMO[g] / AMMO_MAX[g]; if (f < lo) { lo = f; best = g; } } return best; }
function lootDrop(type, p, sub = null, u = Math.random()) {
  const m = lootMesh(type, sub); m.position.copy(p); m.position.y += .3; scene.add(m);
  const a = u * 6.283 + rand(-.4, .4), sp = rand(1.2, 3.2);
  drops.push({ m, type, sub, v: new THREE.Vector3(Math.sin(a) * sp, rand(5, 7.5), Math.cos(a) * sp), t: 0, rest: false, spin: rand(3, 6) * (Math.random() < .5 ? -1 : 1), floor: 0, pull: false });
  const D = drops[drops.length - 1]; if (type === 'power') { rimPatchAll(m.userData.body); D.rim = m.userData.body.userData.rim; } /* (build 403) the gold rim near her */
  return D; }
// (build 518) a BLAST tosses the drops in reach (explode, 03): away + up, then they fall and settle like any drop -- never parked in the air
function lootBlast(p, R) { const r2 = (R * 1.7) * (R * 1.7);
  for (const D of drops) { if (D.pull) continue; const m = D.m, dx = m.position.x - p.x, dy = m.position.y - p.y, dz = m.position.z - p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue;
    const d = Math.sqrt(d2) || .01, k = (1 - d / (R * 1.7)) * (D.type === 'weapon' ? 5 : 7); D.rest = false; D.v.set(dx / d * k, 3 + k * .8, dz / d * k); D.spin = (D.spin || 4) * 1.5; } }
function lootFloor(x, y, z) { if (PSEAT.on) return pickFloor(x, z, y + .2); /* (03 PICKUP SEAT) the footprint, every block layer */ let f = groundUnder(x, z, y + .2);
  const i = Math.floor(x / CELL), k = Math.floor(z / CELL); for (let j = Math.floor((y + .1) / CELL); j >= Math.max(0, Math.floor(f / CELL)); j--) if (cells.has(key(i, j, k))) { f = Math.max(f, (j + 1) * CELL); break; }
  return f; }
// ---- taking one
function lootTake(D) { const P = player; let txt = '', c = LOOT.col[D.sub || D.type] || 0xffffff;
  if (D.type === 'volts') { LOOT.volts += cmbVolts(); /* (09d) x the COMBO rank */ vbZap(D); sfxVolt(); /* (build 375) the coin ladder */ if (toastT <= 0 || toastEl.textContent.indexOf(lootCoinName()) >= 0) { D.chain = (lootTake.vn = (toastT > 0 ? (lootTake.vn || 0) : 0) + 1); txt = '+' + D.chain + ' ' + lootCoinName(); } }
  else if (D.type === 'health') { hpHeal(3); txt = '+ HEALTH'; sfxPickup(); }
  else if (D.type === 'ammo') { const g = D.sub, n = Math.min(AMMO_MAX[g] - AMMO[g], AMMO_GIVE[g]); AMMO[g] += n; txt = '+' + n + ' ' + AMMO_NAME[g] + ' AMMO'; sfxAmmo(); } /* (build 375) a clip-in click + shimmer */
  else if (D.type === 'weapon') { const g = D.sub; if (g in AMMO) AMMO[g] = Math.min(AMMO_MAX[g], AMMO[g] + AMMO_GIVE[g] * 2); txt = ((GB.gunName && GB.gunName[g]) || AMMO_NAME[g] || g.toUpperCase()) + '!'; sfxEquip(g); sfxSet('powerup', .3, 1.15, 1.25); /* (build 375) the gun's own rack + a bright lift */
    if (LOAD.mode === 'two') loadEquip(g, D, !!D.caught); else if (D.caught) { const i = WEAPONS.indexOf(g); if (i >= 0 && !selecting) { HOL.on = false; setWeapon(i); player.swapTo = i; player.swapT = Math.max(player.swapT, SWAP.half * 2 + .01); } } else { const i = WEAPONS.indexOf(g); if (i >= 0 && weapon() !== g && !selecting) swapTo(i); } }
  else if (D.type === 'power') { invAdd(D.sub, D.m.position); txt = '+ ' + PWD[D.sub].name; sfxSet('ping', .4, 1.5, 1.7); sfxSet('ui', .45, 1.3, 1.4); } /* (inventory) STORED on the rail, not applied: a get-chime */
  if (txt) lootToast(txt, c);
  if (D.type !== 'volts') for (let q = 0; q < 12; q++) puff(D.m.position.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(.5, 3.5), rand(-2.5, 2.5)), rand(.2, .45), .08, .01, 0xffffff, c, true, 1, 2.5);
  haptic(D.type === 'volts' ? 4 : 14); ammoShown = ''; }
// ---- the break: a hit-stop beat, more debris in its colours, a crack + thud, then the roll (called from smashProp for every loot crate / stack / tank)
const LBRK = { crate: [0xff9a2a, 0xffc060, 0x3a2a1a, 0x24222a], tank: [0xa0204c, 0xff3ab0, 0x3a3a44, 0xd08a2a] };
function lootBreak(R) { const big = R.id === 'crates' || R.id === 'tank', cols = R.id === 'tank' ? LBRK.tank : LBRK.crate;
  HST.t = Math.max(HST.t, big ? .085 : .065); shk('misc', big ? .26 : .2); haptic(24);
  for (let q = 0; q < 14; q++) spawnDebris(R.c.x + rand(-.3, .3), R.c.y + rand(-.2, .3), R.c.z + rand(-.3, .3), rand(-5, 5), rand(4, 9), rand(-5, 5), pickOf(Math.random, cols), rand(.06, .16), rand(2, 3.5), 14);
  for (let q = 0; q < 10; q++) puff(R.c.clone(), new THREE.Vector3(rand(-5, 5), rand(1, 5), rand(-5, 5)), rand(.15, .3), .1, .02, 0xffffff, cols[q % 2], true, 1, 2, -6);
  sfxSet('crash', .45, 1.05, 1.25); sfxSet('body', .5, .7, .85); sfxCrateOpen(); /* (build 375) the latch + hiss + reveal sparkle */
  lootRoll(R.c.clone().setY(R.st.min.y + .5), R.id === 'tank' ? 'tank' : 'crate'); }
function lootCell(cl, x, y, z) { if (cl && cl.fam && cl.fam.startsWith('crate')) lootRoll(new THREE.Vector3(x, y, z), 'cell'); }
// ---- a shot spends ammo (pistol / dual: free); the last one locks the trigger until the swap back to the pistol
function lootShot(w, U = null, GN = null, from = null, dir = null, launch = 1) {
  try { arShot(w, U); } catch (e) {} /* (09h ACTIVE RELOAD) the magazine */
  if (w === 'mg') mgShot(U, GN); /* (mg) heat + the fire flash + brass */
  if (w === 'shotgun') sgShot(U, GN); /* (shotgun) the pellets, the boom, the pump */
  if (w === 'uzi' && U && !(typeof BRNG !== 'undefined' && BRNG.on)) U.life = (U.life || PISTOL.life) * UZI.life; /* (uzi) a short reach -- (Dec 8) only under BULLET RANGE: OLD */
  if (w === 'dual') dbpShot(U); /* (dual by pickup) this hand's kind */
  if (PW.on.rapid) player.fireCd *= PW.rapidK;
  if (U) pwBullet(U, GN); else if (from && PW.on.spread) for (const s of [-1, 1]) fireRocket(from, _lootRot(dir.clone(), s * PW.spreadA), launch, true);
  if (!(w in AMMO) || GOD.on) return; AMMO[w] = Math.max(0, AMMO[w] - 1); /* GOD MODE: infinite ammo */ ammoHud(); if (AMMO[w] <= 0) { player.fireCd = Math.max(player.fireCd, 1); lootToast(AMMO_NAME[w] + ' EMPTY', 0xff6060); } }
// ---- every frame (from the update)
const _lootP = new THREE.Vector3(), _lootA = new THREE.Vector3();
function lootTick(dt) {
  try { arTick(dt); } catch (e) { if (!AR.err) { AR.err = 1; console.warn('active reload', e); } } /* (09h) */
  try { gpTick(dt); } catch (e) { if (!GPW.err) { GPW.err = 1; console.warn("grid power", e); } } /* (05t) */
  ammoHud(); attachTick(); rktTick(dt); gbTick(dt); gbKills(); /* GUN BEACONS (05k) */ pwTick(dt); chgTick(dt); comboTick(dt); vbTick(dt); jfbTick(dt); ptypeTick(dt); mgTick(dt); sgTick(dt); uziTick(); pickFlyTick(dt); loadTick(dt); gunCatchTick(dt); { const want = selecting ? 'none' : ''; if (voltsEl.style.display !== want) voltsEl.style.display = want; }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.style.opacity = 0; }
  { const w = weapon(); if (w in AMMO && AMMO[w] <= 0 && !GOD.on && !selecting && player.swapT >= SWAP.half * 2 && player.swapTo !== 0) { loadDry(w); swapTo(0); sfxClink(); } } // dry: back to the pistol
  const P = player; _lootP.copy(gravPt(_lootA.set(P.pos.x, P.pos.y + .8, P.pos.z)));
  for (let i = drops.length - 1; i >= 0; i--) { const D = drops[i], m = D.m; D.t += dt;
    const d = m.position.distanceTo(_lootP);
    if (D.type === 'weapon' && (D.sub === 'pistol' || D.sub === 'uzi') && (D.pairT = (D.pairT || 0) - dt) <= 0) { D.pairT = .25; dbpPairSync(D); } /* (build 826) shown as the PAIR it will give her */
    const wg = D.type === 'weapon' && LOAD.mode === 'two'; /* (build 362) a WORLD GUN: no magnet, no expiry -- press-and-hold / slide (loadTick) */
    if (D.t > .45 && d < LOOT.magnet && !wg) D.pull = true;
    if (D.pull) { const k = 10 + 30 * D.t; _lootA.subVectors(_lootP, m.position).normalize(); D.v.lerp(_lootA.multiplyScalar(Math.max(6, 14 - d * 2)), Math.min(1, k * dt * .3)); m.position.addScaledVector(D.v, dt);
      if (d < LOOT.take) { drops.splice(i, 1); if (PFL.on && D.type === 'weapon') { gunCatch(D); continue; } /* (inventory) a power token is STORED (lootTake -> invAdd), never flown in + applied */ lootTake(D); scene.remove(m); continue; } }
    else if (!D.rest) { D.v.y -= LOOT.grav * dt; m.position.addScaledVector(D.v, dt); const f = lootFloor(m.position.x, m.position.y, m.position.z) + .25;
      if (m.position.y < f) { m.position.y = f; if (D.v.y < -2) { D.v.y *= -.42; D.v.x *= .65; D.v.z *= .65; if (D.type !== 'volts') sfxSet('stone', .12, 1.3, 1.6); } else { D.rest = true; D.floor = f; D.v.set(0, 0, 0); if (pseatClear(m.position, f - .25, .7)) { D.rest = false; } } } } /* (03 PICKUP SEAT) landed against a block's edge: off it, and settle again */
    else { m.position.y = D.floor + .08 + Math.sin(D.t * 3 + i) * .07;
      /* (build 518, his: "guns shouldn't be floating in the air"): a resting drop RE-CHECKS what holds it (~4x a second, staggered): its crate / block /
         deck broken or the building rebuilt under it -> it falls again (and bounces + settles); something built up under it -> it rides up */
      if (!D.hold && (D.chk = (D.chk ?? i * .037) - dt) <= 0) { /* (847) a holo plinth's gun HOVERS: not re-checked */ D.chk = .25; const f = lootFloor(m.position.x, D.floor + .05, m.position.z) + .25;
        if (f < D.floor - .04) { D.rest = false; D.v.set(0, 0, 0); m.position.y = D.floor; } else if (f > D.floor + .04) { pseatNote(f - D.floor); D.floor = f; } else if (pseatClear(m.position, D.floor - .25, .7)) D.rest = false; } }
    if (D.rim && D.type === 'power') D.rim.uRim.value = d < LOOT.magnet + 1.5 ? .6 + .3 * Math.sin(clock * 7) : .12; /* (build 403) gold as she nears it */
    const B = m.userData.body; B.rotation.y += D.spin * dt; if (!D.rest && !D.pull) B.rotation.x += D.spin * .6 * dt; else B.rotation.x = damp(B.rotation.x, 0, 6, dt);
    if (D.t > (D.life || LOOT.life) && (!wg || D.life)) { const s = 1 - (D.t - (D.life || LOOT.life)) / 1.5; /* (N) a dead hero's dropped gun: D.life s */ if (s <= 0) { scene.remove(m); drops.splice(i, 1); continue; } m.scale.setScalar(s); }
  } }
// ---- LOOT TEST (build 250): a ring of breakable crates (and two barrels) round her -- real PROPS, so shots / blows / blasts smash them into a loot roll.
// A second press clears the last ring first. The crate: an orange body + a glowing edge frame (made at boot, warmed with the rest).
const LTC = { geo: new THREE.BoxGeometry(.9, .9, .9), body: new THREE.MeshStandardMaterial({ color: 0xc8782a, roughness: .7, metalness: .1 }),
  edge: new THREE.LineBasicMaterial({ color: new THREE.Color(0xffb040).multiplyScalar(2.2), toneMapped: false }), band: lootAdd(0x3af4ff, 1.6), ring: [] };
LTC.edges = new THREE.EdgesGeometry(LTC.geo); LTC.bandGeo = new THREE.BoxGeometry(.92, .08, .92);
function lootCrate(x, y, z) { const g = new THREE.Group(), b = new THREE.Mesh(LTC.geo, LTC.body); b.castShadow = b.receiveShadow = true; const e = new THREE.LineSegments(LTC.edges, LTC.edge), bd = new THREE.Mesh(LTC.bandGeo, LTC.band);
  g.add(b, e, bd); g.position.set(x, y + .45, z); g.rotation.y = rand(0, 1.5); scene.add(g); return g; }
{ const w = lootCrate(0, -60, 0); w.visible = false; }
function lootRing(n = 10, r = 4.5) { const P = player, c = gravPt(P.pos.clone());
  for (const R of LTC.ring) { R.alive = false; scene.remove(R.g); const i = PROPS.indexOf(R); if (i >= 0) PROPS.splice(i, 1); const j = STATIC.indexOf(R.st); if (j >= 0) STATIC.splice(j, 1); } LTC.ring.length = 0;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = groundUnder(x, z, c.y + 2);
    if (i % 5 === 4) { addBarrel(x, z, y); continue; }
    const g = lootCrate(x, y, z), st = { min: new THREE.Vector3(x - .45, y, z - .45), max: new THREE.Vector3(x + .45, y + .9, z + .45), m: null, surf: 'metal' }; STATIC.push(st); /* (build 807) a banded tech crate: metal underfoot */
    const R = { g, st, hp: 2, id: 'crate', alive: true, c: new THREE.Vector3(x, y + .45, z), home: g.position.clone(), test: 1 }; PROPS.push(R); LTC.ring.push(R); }
  sfxSet('pop', .5, .8, .9); lootToast('LOOT TEST', 0xffb040); return LTC.ring.length; }
// ---- PICKUP PRE-WARM (build 340, his: "there's a hitch whenever I grab the jet pack for the first time -- pre-warm it"): the pack on her back is
// mounted hidden, so its patched materials only compiled the frame it first showed -- and once more for the other render path (the look's
// half-float post target is linear, the plain canvas sRGB: two programs per material). pickWarm compiles an object for BOTH, right away.
const PWARM = { rt: null };
function pickWarm(root) { if (!root) return; try { warmObj(root); /* the canvas path (sRGB) + the GI / look patches */
    if (!PWARM.rt) PWARM.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const prev = renderer.getRenderTarget(), shown = [], was = root.visible; root.visible = true; root.traverse(o => { if (!o.visible) { o.visible = true; shown.push(o); } });
    renderer.setRenderTarget(PWARM.rt); renderer.compile(root, camera, scene); renderer.setRenderTarget(prev);
    root.visible = was; for (const o of shown) o.visible = false; } catch (e) { console.warn('pickWarm', e); } }
// ---- THE PICKUP FLOURISH (build 344, his: "it should fly up in the air, spin around, do a few flips, then attach to your back with a blue particle
// splash. Every object should do that: weapons ... fly up into the air and land in your hands"). ONE shared path, pickFly(obj, socket, done): the item pops UP
// (PFL.h m, ease-out = a little hang at the top) spinning + flipping (whole turns, so it lands the way it started), then homes onto its SOCKET with an ease-in
// (her back for the jetpack, her gun hand for a gun, her chest for a power token), shrinking a touch; on arrival a CYAN SPLASH (shaped sparks: a ring
// round the socket + a spray, and a thin expanding ring -- no glow ball), a snap + chime, a small camera kick. She keeps control throughout; the item
// only does its thing once attached (done()). PFL.on: the perf panel's PICKUP FLOURISH switch (off = the old instant grab).
const PFL = { on: true, T: .72, Tsmall: .6, h: 1.5, flips: 2, list: [] };
// (build 420, his: "it goes TOO HIGH on desktop ... it goes straight up where it was, then zooms and hits your back. The upward motion should travel
// BETWEEN where you touched it and where you are"): ONE parabolic ARC from where it was to the socket (re-aimed every frame: she keeps moving), its apex
// PFL.h m above the HIGHER of the two (so it stays on screen with the lower desktop camera), easing into the socket. pfArc is shared by the gun catch.
function pfArc(out, p0, p1, s, h) { const up = gravDir(_pfB.set(0, 1, 0)), a = p0.dot(up), b = p1.dot(up), top = Math.max(a, b) + h, mid = (a + b) / 2;
  /* a parabola through p0 (s=0), p1 (s=1) peaking near top: the straight line plus a bump 4s(1-s) * H, H set so the peak height reaches top */
  const H = Math.max(0, top - mid);
  return out.copy(p0).lerp(p1, s).addScaledVector(up, 4 * H * s * (1 - s)); }
try { PFL.on = localStorage.getItem('santa.pflo') !== '0'; } catch (e) {}
const PFLR = { geo: new THREE.RingGeometry(.86, 1, 40), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(0x40e8ff).multiplyScalar(2), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), live: [] };
{ const w = new THREE.Mesh(PFLR.geo, PFLR.mat); w.visible = false; LOOTWARM.add(w); }
const _pfA = new THREE.Vector3(), _pfB = new THREE.Vector3();
const pfSock = {
  back(out) { const P = player, sp = (RECS[charId] && RECS[charId].spine2) || spine2; if (!sp) return out.copy(gravPt(_pfB.set(P.pos.x, P.pos.y + 1.25, P.pos.z)));
    sp.getWorldPosition(out); return out.addScaledVector(gravDir(_pfB.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))), -.22); },
  hand(out) { const b = handBone(); if (b) return b.getWorldPosition(out); const P = player; return out.copy(gravPt(_pfB.set(P.pos.x, P.pos.y + 1.1, P.pos.z))); },
  chest(out) { const P = player; return out.copy(gravPt(_pfB.set(P.pos.x, P.pos.y + 1.15, P.pos.z))); } };
function pickFly(obj, sock, done, o = {}) {
  const F = { obj, sock, done, t: 0, T: o.T || PFL.T, p0: obj.position.clone(), apex: null, r0: obj.rotation.clone(), s0: obj.scale.x, s1: obj.scale.x * (o.shrink ?? .7),
    h: o.h || PFL.h, spin: Math.random() < .5 ? -1 : 1, flips: o.flips || PFL.flips, col: o.col || 0x40e8ff };
  obj.rotation.order = 'YXZ'; PFL.list.push(F); sfxSet('whoosh', .35, 1.25, 1.45); haptic(10); return F; }
const pfEase = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
function pickFlyTick(dt) {
  for (let i = PFL.list.length - 1; i >= 0; i--) { const F = PFL.list[i], o = F.obj; F.t += dt; const u = Math.min(1, F.t / F.T);
    if (F.seek) { if (jflyStep(F, dt)) { PFL.list.splice(i, 1); scene.remove(o); try { skelFree(o); } catch (e) {} /* (2007) the flourish clone's bone texture */ pickSplash(_pfA, F.col); try { F.done(); } catch (e) { console.warn('pickFly', e); } } continue; } /* (792) the jetpack flies itself in */
    F.sock(_pfA);
    { const s = 1 - Math.pow(1 - u, 1.7); /* (build 420) the arc, easing into the socket */ pfArc(o.position, F.p0, _pfA, s, F.h);
      const e = Math.max(0, (u - .5) / .5); o.scale.setScalar(F.s0 + (F.s1 - F.s0) * e * e); }
    const k = pfEase(Math.min(1, u / .92)); o.rotation.y = F.r0.y + F.spin * 6.283 * 1.5 * k; o.rotation.x = F.r0.x + 6.283 * F.flips * k;
    if (u >= 1) { PFL.list.splice(i, 1); scene.remove(o); try { skelFree(o); } catch (e) {} /* (2007) the flourish clone's bone texture */ pickSplash(_pfA, F.col); try { F.done(); } catch (e) { console.warn('pickFly', e); } } }
  for (let i = PFLR.live.length - 1; i >= 0; i--) { const R = PFLR.live[i]; R.t += dt; const u = R.t / .38; if (u >= 1) { scene.remove(R.m); PFLR.live.splice(i, 1); continue; }
    R.m.scale.setScalar((.2 + 1.0 * (1 - (1 - u) * (1 - u))) * (R.s || 1)); R.m.material.opacity = .9 * (1 - u); } }
function pickSplash(p, col = 0x40e8ff) { const c = new THREE.Color(col), cs = [c.r * 2.2, c.g * 2.2, c.b * 2.2], up = gravDir(_pfB.set(0, 1, 0)).clone();
  const ax = Math.abs(up.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), t1 = new THREE.Vector3().crossVectors(up, ax).normalize(), t2 = new THREE.Vector3().crossVectors(up, t1);
  for (let q = 0; q < 18; q++) { const a = q / 18 * 6.283, v = t1.clone().multiplyScalar(Math.cos(a) * 4.2).addScaledVector(t2, Math.sin(a) * 4.2).addScaledVector(up, rand(-.3, .6));
    spark(p, v, rand(.3, .45), rand(.14, .24), 8 + (q % 4), cs, { drag: 3.5 }); }
  for (let q = 0; q < 10; q++) spark(p, up.clone().multiplyScalar(rand(2, 5)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-1, 1), rand(-1.5, 1.5))), rand(.25, .45), rand(.1, .2), q % 4, [.6, 2, 2.4], { drag: 2.5, rise: -3 });
  ringFx(p, { kind: 'shock', r: 1.05, T: .42, normal: up, tint: [.75 + c.r * .5, .75 + c.g * .5, .75 + c.b * .5], sparks: 0 }); /* (build 449) the shared ring (03c), flat round the socket */
  sfxSet('clang', .32, 1.5, 1.7); sfxSet('ping', .3, 1.7, 1.9); shk('bhit', .12); haptic(22); }
function pickJet(J) { // from updateJet (09): true = the flourish has it (fuel on arrival)
  if (!PFL.on) return false; const rec = RECS[charId]; try { jetMount(rec); } catch (e) {} const R = JETPK.root;
  if (!R) { const m = skClone(J.m); m.position.copy(J.m.position); m.scale.copy(J.m.scale); scene.add(m); pickFly(m, pfSock.back, () => { JET.fuel = JET.max; sfxPickup(); }, { shrink: .6 }); return true; }
  /* (797, his: "it settles AWAY from her body, then disappears, and then there's one on her body"): the flyer is a CLONE OF THE MOUNTED PACK (same hierarchy,
     the disc seated), its goal is the mounted pack's own world transform (JETPK.root.matrixWorld, read every frame), it blends onto it exactly over the last
     JFLY.blend s, and on arrival the mounted one shows THE SAME FRAME the flyer goes */
  R.updateMatrixWorld(true); const m = skClone(R); m.matrixAutoUpdate = true; m.visible = true; m.traverse(o => { o.visible = true; });
  const tp = new THREE.Vector3(), tq = new THREE.Quaternion(), ts = new THREE.Vector3(); R.matrixWorld.decompose(tp, tq, ts);
  m.position.copy(J.m.position); m.quaternion.copy(tq); m.scale.copy(ts).multiplyScalar(1.5); scene.add(m);
  const F = pickFly(m, (out) => out.setFromMatrixPosition(JETPK.root.matrixWorld), () => { JET.fuel = JET.max; if (JETPK.root) JETPK.root.visible = true; sfxPickup(); shk('misc', .1); }, { shrink: 1 });
  F.seek = true; F.mount = true; F.v = new THREE.Vector3(0, 0, 0); F.T = 9; F.ts0 = m.scale.clone();
  /* (852) the flight's fixed frame: start pose, the ONE flip axis (horizontal, across its line of travel), its duration */
  F.p0 = m.position.clone(); F.q0 = tq.clone(); const dir = tp.clone().sub(F.p0); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0); dir.normalize();
  F.ax = new THREE.Vector3(0, 1, 0).cross(dir).normalize(); F.dur = JFLY.pickT; F.u = 0; /* (936) a readable beat: PICKUP TIME (perf) */
  F.body = jetBody(); const Pp = player.pos, bk = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), off = Math.max(0, (tp.x - Pp.x) * bk.x + (tp.z - Pp.z) * bk.z);
  F.off = off; F.G = Math.max(JFLY.gate * F.body.k, F.body.R + off + JFLY.clear); F.H = JFLY.apex * F.body.k + .3; /* the gate distance (behind the MOUNT point) + the apex, by her size */
  return true; }
/* (874, his: "such a tiny little arc that it cuts through the character ... most exaggerated on hero_new because he's so big"): HER BODY, measured off her own
   bones at launch: R = the widest torso bone (spine / chest / neck / shoulders / hips / head) from her vertical axis + JFLY.margin, h = her top bone over her
   feet, k = h / 1.7 (the scale the arc grows by) */
function jetBody() { const P = player; let R = .22, top = 1.7, Rb = .18; try { const root = (RECS[charId] && RECS[charId].scene) || model, w = new THREE.Vector3(); let any = false, hi = 0;
    root.traverse(o => { if (!o.isBone) return; const nm = o.name.toLowerCase(); if (/end|top|nub|ik|target|pole|jet|gun|weapon|prop/.test(nm)) return; o.getWorldPosition(w); const y = w.y - P.pos.y;
      if (/head|neck/.test(nm) && y > hi && y < 3.5) hi = y; /* her height: the head / neck bones only (no stray prop / IK bones) */
      if (/spine|chest|neck|shoulder|clavicle|hips|pelvis|head|leftarm|rightarm|upperarm|arm_l|arm_r|l_arm|r_arm/.test(nm) && !/fore|lower|hand/.test(nm)) { any = true; R = Math.max(R, Math.hypot(w.x - P.pos.x, w.z - P.pos.z)); } });
    if (hi > .8) top = hi + .15; if (!any) R = .25;
    /* (874) the bones sit INSIDE the bulk (hero_new's shoulders read .21 m): the real torso = her SKINNED vertices (posed) between hip and neck height,
       every 5th one, the 90th-percentile distance from her axis (arms hanging at her sides count -- a wider loop is the point). Cached per hero. */
    /* + Rb = her BACK's depth: the same vertices, only those within the shoulder joints sideways (no arms), the 95th-percentile depth BEHIND her axis */
    const ck = JFLY.bodyC[charId]; if (ck) { R = Math.max(R, ck[0]); Rb = ck[1]; } else { const d = [], db = [], v = new THREE.Vector3(), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), bx = -Math.sin(P.yaw), bz = -Math.cos(P.yaw), sh = Math.max(.12, R * .8); root.updateMatrixWorld(true);
      root.traverse(o => { if (!o.isSkinnedMesh || !o.visible || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count;
        for (let i = 0; i < n; i += 5) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); const y = v.y - P.pos.y; if (y > top * .5 && y < top * .82) { const dx = v.x - P.pos.x, dz = v.z - P.pos.z; d.push(Math.hypot(dx, dz)); if (Math.abs(dx * rx + dz * rz) < sh) db.push(dx * bx + dz * bz); } } });
      if (d.length > 50) { d.sort((a, b) => a - b); db.sort((a, b) => a - b); const r90 = d[Math.floor(d.length * .9)], b95 = db.length > 20 ? db[Math.floor(db.length * .95)] : .18; if (r90 < 1.2) { JFLY.bodyC[charId] = [r90, clamp(b95, .08, .6)]; R = Math.max(R, r90); Rb = clamp(b95, .08, .6); } } }
  } catch (e) { console.warn('jetBody', e); } return { R: R + JFLY.margin, Rb: Rb + JFLY.margin * .5, h: top, k: clamp(top / 1.7, .8, 1.8) }; }
// (792, his: "it goes kinda high and then spins really fast and slams into you; I want it more GRACEFUL ... like a smart agent: a BOIDS seek behaviour; it flies up,
// flies over, then attaches ... like rockets that land themselves"): the jetpack's pickup is a STEERING flight -- velocity + a capped acceleration toward a
// moving goal (her back socket, re-read every frame): LIFT (straight up, thrusters lit) -> OVER (seek a point JFLY.arc m above-behind her) -> ARRIVE (seek the
// socket itself, its speed scaled down inside JFLY.slow m) -> LAND (the last ~.3 s it turns to her heading and settles on; a thunk). One slow roll, no flips.
// Exhaust: shaped sparks down its thrust line. Perf: JET FLY SPEED / ACCEL / ARC.
const JFLY = { vMax: 15, aMax: 52, arc: 1.4, lift: .2, slow: 1.4, tMax: 1.3, blend: .15, gate: .75, fin: .2, clear: .3, margin: .12, apex: .55, split: .7, settle: .1, bodyC: {}, pickT: 1.05, flip: true, mode: 'timed', sMax: 9, sAcc: 24, slowR: 1.6, dockR: .45, dockV: 99, dockT: .14, lead: .35, boostT: .35, giveT: 6, giveD: 25, uA: .38, uB: .62, dockT: .2, apexUp: .55, bob: .08 }; /* (797) ~1.5x faster: the whole flight ~1 s */
try { for (const k of ['vMax', 'aMax', 'arc', 'pickT', 'sMax', 'sAcc', 'dockR', 'lead']) { const v = +localStorage.getItem('santa.jfly2.' + k); if (v > 0) JFLY[k] = v; } if (localStorage.getItem('santa.jfly2.flip') === '0') JFLY.flip = false; const m = localStorage.getItem('santa.jfly3.mode'); if (m) JFLY.mode = m; /* (1047, his: no chase, no stagger at the end) default TIMED; a new key so an old SEEK choice doesn't stick; SEEK docks without waiting to match her speed */ } catch (e) {}
const _pfM = new THREE.Matrix4(), _jfG2 = new THREE.Vector3(), _jfT = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, _jfG = new THREE.Vector3(), _jfD2 = new THREE.Vector3(), _jfQ = new THREE.Quaternion(), _jfQ2 = new THREE.Quaternion(), _jfE = new THREE.Euler();
/* (947, his: "if I run through the jetpack, it flies up and tries to CATCH UP with me -- like BOIDS, a SEEKING behaviour ... if I run from it, it keeps
   trying to attach to me" + his ROBITS guns on little jets): THE SEEK AGENT. The pack is a free body in WORLD space (position, velocity, orientation):
   - LAUNCH: the first JFLY.boostT s it boosts UP off the pickup (+ its one FLIP, FLIP ON/OFF) with a thrust puff
   - PURSUIT: steer (capped accel JFLY.sAcc, max speed JFLY.sMax) toward a goal that LEADS her (her velocity x JFLY.lead, scaled by distance): from far /
     in front, a GATE behind + above her back (so it comes in from behind / over, never through her); once behind her, her live back MOUNT itself, its
     desired velocity = hers + the arrive term (slows inside JFLY.slowR), so it matches her pace and settles in. She sprints past its max speed -> it falls
     behind and catches up when she slows / turns
   - AVOID: her body (a capsule from her measured torso, 880) pushes it out + up; a solid block just ahead along its velocity lifts it over
   - LOOK: it faces her mount pose, BANKED into its thrust (tilt by its acceleration, damped -- a slight wobble), two jet streams from its sides flaring
     with the thrust, a little bob when it hovers close
   - DOCK: only within JFLY.dockR of the mount AND moving with her (relative speed < JFLY.dockV): a JFLY.dockT ease onto the exact pose, then the click +
     squash. If she pulls away mid-dock (> 2.5 x dockR) it lets go and keeps chasing. GIVE UP (snap on) only after JFLY.giveT s or JFLY.giveD m.
   Perf: JET PICKUP MODE SEEK / TIMED (939's beat), JET SEEK SPEED / ACCEL / DOCK RADIUS / LEAD */
const _jkS = new THREE.Vector3(), _jkG = new THREE.Vector3(), _jkD = new THREE.Vector3(), _jkA = new THREE.Vector3(), _jkQ = new THREE.Quaternion(), _jkQ2 = new THREE.Quaternion();
function jetSeek(F, dt, up, back) { const o = F.obj, P = player, T = _jfT.p, B = F.body; dt = Math.min(dt, .05);
  if (!F.sk) { F.sk = { a: new THREE.Vector3(), tilt: new THREE.Vector3(), dock: -1, q: o.quaternion.clone() }; F.v.copy(up).multiplyScalar(3.2); /* (a hop, not a rocket: it stays in the camera's frame) */ ringFx(o.position.clone(), { kind: 'shock', r: .7, normal: up.clone(), tint: [.6, 1.8, 2.2] }); sfxSet('whoosh', .5, .8, .9); }
  const K = F.sk, d = o.position.distanceTo(T), g2 = Math.max(.05, B.Rb - (F.off || 0) + .1), S = _jkS.copy(T).addScaledVector(back, g2), dS = o.position.distanceTo(S); /* S: just OFF her back -- it arrives + docks there, then eases in */
  const finish = () => { o.position.copy(T); o.quaternion.copy(_jfT.q); o.scale.copy(_jfT.s); JFLY.last = { err: 0, off: 0, dur: +F.t.toFixed(2), mode: 'seek', gave: !!K.gave }; jetSquash(); F.sock(_pfA); return true; };
  if (F.t > JFLY.giveT || d > JFLY.giveD) { K.gave = true; return finish(); } /* never lost */
  if (K.dock >= 0) { K.dock += dt; const k0 = Math.min(1, K.dock / JFLY.dockT), k = k0 * k0 * (3 - 2 * k0); /* the last few cm, eased; she pulls away -> it lets go */
    if (o.position.distanceTo(S) > JFLY.dockR * 2.5 + g2 && d > g2 + JFLY.dockR * 2.5) { K.dock = -1; } else { o.position.copy(K.dp).lerp(T, k); o.quaternion.copy(K.dq).slerp(_jfT.q, k); o.scale.copy(K.ds).lerp(_jfT.s, k); if (k0 >= 1) return finish(); F.sock(_pfA); return false; } }
  /* the GOAL */ const lead = _jkD.copy(P.vel).multiplyScalar(JFLY.lead * clamp(d / 3, 0, 1)), rx = o.position.x - P.pos.x, rz = o.position.z - P.pos.z, behind = rx * back.x + rz * back.z;
  const gateD = Math.max(F.G || .8, B.R + .3), boosting = F.t < JFLY.boostT;
  if (boosting) _jkG.copy(o.position).addScaledVector(up, 1.1);
  else if (d > gateD * 1.6 || behind < gateD * .5) _jkG.copy(T).add(lead).addScaledVector(back, gateD).addScaledVector(up, .45 + .25 * clamp(1 - behind / gateD, 0, 1));
  else _jkG.copy(S).add(lead);
  if (!boosting && d < .9 && P.vel.lengthSq() < 1) _jkG.addScaledVector(up, .04 * Math.sin(F.t * 5)); /* a little bob, hovering close */
  /* desired velocity: hers + the arrive term */ const to = _jkA.copy(_jkG).sub(o.position), dl = to.length(); const want = to.multiplyScalar(dl > 1e-4 ? JFLY.sMax * Math.min(1, dl / JFLY.slowR) / dl : 0);
  if (!boosting) want.addScaledVector(P.vel, clamp(1 - d / 4, 0, 1));
  /* AVOID her body + blocks */ { const hy = o.position.y - P.pos.y, hd = Math.hypot(rx, rz), rr = B.R + .25; if (hy > -.2 && hy < B.h + .25 && hd < rr && K.dock < 0 && d > JFLY.dockR * 1.5 && behind < B.Rb + .1) { const k = (rr - hd) / rr; want.x += rx / Math.max(hd, .01) * 8 * k; want.z += rz / Math.max(hd, .01) * 8 * k; want.addScaledVector(up, 6 * k); } }
  if (typeof solidAt === 'function' && F.v.lengthSq() > .5) { const ah = o.position.clone().addScaledVector(F.v, .22); try { if (solidAt(ah)) want.addScaledVector(up, 10); } catch (e) {} }
  const acc = want.sub(F.v), al = acc.length(), am = JFLY.sAcc * (boosting ? 1.15 : 1) * dt; if (al > am) acc.multiplyScalar(am / al); F.v.add(acc); if (F.v.length() > JFLY.sMax * 1.25) F.v.setLength(JFLY.sMax * 1.25);
  o.position.addScaledVector(F.v, dt); K.a.lerp(acc.divideScalar(Math.max(dt, 1e-3)), 1 - Math.exp(-8 * dt)); /* the thrust it's pulling (smoothed) */
  /* DOCK? */ if (!boosting && dS < JFLY.dockR && _jkD.copy(F.v).sub(P.vel).length() < JFLY.dockV) { K.dock = 0; K.dp = o.position.clone(); K.dq = o.quaternion.clone(); K.ds = o.scale.clone(); }
  /* LOOK: her mount pose, banked into the thrust, + the launch flip; damped */ const ta = K.a.clone().addScaledVector(up, -K.a.dot(up)); const tl = Math.min(.6, ta.length() * .03);
  _jkQ.copy(_jfT.q); if (tl > .01) _jkQ.premultiply(_jkQ2.setFromAxisAngle(new THREE.Vector3().crossVectors(up, ta).normalize(), tl));
  if (JFLY.flip && F.t < JFLY.boostT + .25) { const fk = clamp(F.t / (JFLY.boostT + .25), 0, 1); _jkQ.premultiply(_jkQ2.setFromAxisAngle(F.ax, 6.2832 * fk * fk * (3 - 2 * fk))); }
  K.q.slerp(_jkQ, 1 - Math.exp(-(JFLY.flip && F.t < JFLY.boostT + .25 ? 30 : 9) * dt)); o.quaternion.copy(K.q); o.scale.lerp(_jfT.s, 1 - Math.exp(-4 * dt));
  /* the jets: two streams from its sides, flaring with the thrust */ const th = clamp(K.a.length() / 30, .15, 1); if (Math.random() < .5 + .5 * th) { const dn = new THREE.Vector3(0, -1, 0).applyQuaternion(o.quaternion), sd = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion);
    for (const s of [-1, 1]) spark(o.position.clone().addScaledVector(dn, .22).addScaledVector(sd, .1 * s), dn.clone().multiplyScalar(rand(2, 4) + 4 * th).addScaledVector(F.v, .4), rand(.08, .14) + .08 * th, rand(.06, .1) + .05 * th, 8 + Math.floor(rand(0, 4)), [.6, 2, 2.4], { drag: 3 }); }
  F.sock(_pfA); return false; }
/* (852) the CLICK onto her back: a clamp click + a quick squash of the mounted pack (scale pulse, exact base restored) */
function jetSquash() { const R = JETPK.root; if (!R) return; sfxSet('clang', .32, 1.35, 1.5); sfxSet('ui', .35, .7, .8); haptic(12); const s0 = R.scale.clone(), t0 = performance.now();
  const f = () => { const k = Math.min(1, (performance.now() - t0) / 180), w = Math.sin(k * Math.PI) * (1 - k * .5) * .12; R.scale.set(s0.x * (1 + w), s0.y * (1 - w), s0.z * (1 + w)); if (k < 1) requestAnimationFrame(f); else R.scale.copy(s0); }; requestAnimationFrame(f); }
function jflyStep(F, dt) { const o = F.obj, P = player, up = gravDir(_pfB.set(0, 1, 0)).clone(), back = gravDir(_jfD2.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw))).clone();
  if (F.mount) { JETPK.root.updateWorldMatrix(true, false); JETPK.root.matrixWorld.decompose(_jfT.p, _jfT.q, _jfT.s); /* her pose THIS frame */
    if (JFLY.mode === 'seek') return jetSeek(F, dt, up, back);
    /* (852, his: "sometimes it lands 180 the wrong way ... only ONE flip ... a bit more SMOOTH ... ALWAYS land in the correct orientation"): a TIMED flight
       (F.dur .45-.6 s), no steering. POSITION: a cubic bezier start -> up over -> a gate F.gate m behind her back -> the mounted pack, re-aimed at her live
       pose every frame, so the last stretch always comes straight in along her back normal (never through her); eased in-out (cubic), then the
       mounted pack does a little squash + a clamp click (jetSquash). ORIENTATION: slerp(launch pose -> her live mount pose) times exactly ONE 360 turn about one fixed
       axis, both on the same ease -- no heading term, no angle wrap: at u = 1 it IS the mounted pose (the slerp ends there, the flip is a whole turn) */
    F.u = Math.min(1, F.u + dt / F.dur); const u = F.u, e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    /* (874's orbit path replaced by 936's four-phase beat below) */
    /* (936, his: "it goes on your back so quickly it looks horrible ... more ELEGANT: it boosts up, flips, lands on your back, nice and smooth"): a ~1 s
       BEAT in four eased phases (u = F.u over PICKUP TIME), every point re-aimed at her live mount (+ her measured body, 880):
         LIFT  0 .. JFLY.uA   -- off the pickup spot with a thrust puff, a cubic UP and over to the APEX: above her head (her measured top + JFLY.apexUp)
                                and F.G behind her back -- the camera's side, so it never passes behind her head or through her
         FLIP  uA .. uB       -- it hangs at the apex (a little bob) while it does ONE clean flip (FLIP ON/OFF), the flip eased over u .3 .. .68
         GLIDE uB .. uS       -- it drops / glides straight down onto the gate behind her back
         DOCK  uS .. 1        -- in along her back normal onto the mount, eased; the click + a tiny squash (jetSquash) on contact */
    const T = _jfT.p, bx = back.x, bz = back.z, uA = JFLY.uA, uB = JFLY.uB, uS = 1 - JFLY.dockT / F.dur;
    const apexY = (player.pos.y + F.body.h + JFLY.apexUp) - T.y, ax = T.x + bx * F.G, az = T.z + bz * F.G, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, io = x => { x = clamp(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    if (!F.puffed) { F.puffed = true; ringFx(F.p0.clone(), { kind: 'shock', r: .7, normal: up.clone(), tint: [.6, 1.8, 2.2] }); sfxSet('whoosh', .5, .8, .9);
      for (let q = 0; q < 16; q++) { const a = q / 16 * 6.283; spark(F.p0.clone(), new THREE.Vector3(Math.cos(a) * 3, rand(-.5, .5), Math.sin(a) * 3), rand(.25, .4), rand(.12, .2), 8 + (q % 4), [.6, 2, 2.4], { drag: 3.5 }); } }
    if (u < uA) { const w = io(u / uA), a = 1 - w, c1y = T.y + apexY; /* the cubic: p0 -> straight up first -> across at the apex height -> apex */
      const c1x = F.p0.x, c1z = F.p0.z, c2x = ax + (F.p0.x - ax) * .35, c2z = az + (F.p0.z - az) * .35;
      o.position.set(a * a * a * F.p0.x + 3 * a * a * w * c1x + 3 * a * w * w * c2x + w * w * w * ax, a * a * a * F.p0.y + 3 * a * a * w * c1y + 3 * a * w * w * c1y + w * w * w * (T.y + apexY), a * a * a * F.p0.z + 3 * a * a * w * c1z + 3 * a * w * w * c2z + w * w * w * az); }
    else if (u < uB) { const s1 = (u - uA) / (uB - uA); o.position.set(ax, T.y + apexY + JFLY.bob * Math.sin(Math.PI * s1), az); }
    else if (u < uS) { const w = io((u - uB) / (uS - uB)); o.position.set(ax, T.y + apexY + (.05 - apexY) * w, az); }
    else { const w = sm((u - uS) / (1 - uS)), dd = F.G * (1 - w); o.position.set(T.x + bx * dd, T.y + .05 * (1 - w), T.z + bz * dd); }
    F.trail && F.trail.push([u, o.position.x, o.position.y, o.position.z]);
    { const fk = JFLY.flip ? (x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); })((u - .3) / .38) : 0; o.quaternion.copy(F.q0).slerp(_jfT.q, e).premultiply(_jfQ.setFromAxisAngle(F.ax, 6.2832 * fk)); } /* ONE flip, at the apex */
    o.scale.copy(F.ts0).lerp(_jfT.s, e);
    if ((u < JFLY.uA + .05 || (u > JFLY.uB && u < .95)) && Math.random() < .8) { /* exhaust while it boosts up + glides down */ const dn = new THREE.Vector3(0, -1, 0).applyQuaternion(o.quaternion); spark(o.position.clone().addScaledVector(dn, .25), dn.multiplyScalar(rand(3, 6)), rand(.1, .18), rand(.07, .12), 8 + Math.floor(rand(0, 4)), [.6, 2, 2.4], { drag: 3 }); }
    if (u >= 1) { o.position.copy(_jfT.p); o.quaternion.copy(_jfT.q); o.scale.copy(_jfT.s); JETPK.root.updateWorldMatrix(true, false); JFLY.last = { err: +(o.quaternion.angleTo(_jfQ2.setFromRotationMatrix(_pfM.copy(JETPK.root.matrixWorld).extractRotation(JETPK.root.matrixWorld))) * 57.3).toFixed(3), off: +o.position.distanceTo(_jfT.p).toFixed(4), dur: F.dur }; jetSquash(); F.sock(_pfA); return true; }
    F.sock(_pfA); return false; }
  F.sock(_pfA); const d = o.position.distanceTo(_pfA);
  if (F.t < JFLY.lift) _jfG.copy(o.position).addScaledVector(up, 3); /* LIFT: straight up */
  else if (d > JFLY.slow * 1.1 && !F.arrive) _jfG.copy(_pfA).addScaledVector(up, JFLY.arc).addScaledVector(back, .8); /* OVER: above + behind her */
  else { F.arrive = true; _jfG.copy(_pfA); }
  const want = _jfG.clone().sub(o.position), dl = want.length(); want.normalize().multiplyScalar(F.arrive ? JFLY.vMax * Math.min(1, dl / JFLY.slow) : JFLY.vMax);
  const acc = want.sub(F.v), al = acc.length(), amax = JFLY.aMax * (F.arrive ? 1.6 : 1); if (al > amax * dt) acc.multiplyScalar(amax * dt / al); F.v.add(acc); o.position.addScaledVector(F.v, dt);
  /* orientation: nose along its velocity (tilted, like a craft), one slow roll over the flight; the last ~.9 m it turns to her heading for the landing */
  const u = Math.min(1, F.t / 1.2), roll = 6.283 * (u * u * (3 - 2 * u));
  if (F.v.lengthSq() > .05) { _jfE.set(clamp(-F.v.dot(up) * .08, -.6, .6), Math.atan2(F.v.x, F.v.z), roll); _jfQ.setFromEuler(_jfE); } else _jfQ.copy(o.quaternion);
  if (F.mount) { /* (797) fly the MOUNTED pack's own pose, turned toward its travel + one roll; the last JFLY.blend s: onto its exact world transform */
    JETPK.root.matrixWorld.decompose(_jfT.p, _jfT.q, _jfT.s); const hd = F.v.lengthSq() > .05 ? Math.atan2(F.v.x, F.v.z) - P.yaw : 0;
    o.quaternion.copy(_jfT.q).premultiply(_jfQ2.setFromAxisAngle(up, F.arrive ? hd * clamp(d / 1.2, 0, 1) : hd)).premultiply(_jfQ.setFromAxisAngle(F.v.lengthSq() > .05 ? _jfD2.copy(F.v).normalize() : up, roll * (1 - (F.arrive ? clamp(1 - d / 1.2, 0, 1) : 0))));
    o.scale.copy(F.ts0).lerp(_jfT.s, clamp(1 - d / 2.5, 0, 1));
    if (F.arrive && d < .45) F.bl = (F.bl || 0) + dt; if (F.bl > 0) { const k = clamp(F.bl / JFLY.blend, 0, 1); o.position.lerp(_jfT.p, k); o.quaternion.slerp(_jfT.q, k); o.scale.lerp(_jfT.s, k); if (k >= 1) return true; }
    if (F.t > JFLY.tMax) return true; }
  else { const land = F.arrive ? clamp(1 - d / .9, 0, 1) : 0; _jfQ2.setFromEuler(_jfE.set(0, P.yaw, 0)); o.quaternion.copy(_jfQ).slerp(_jfQ2, land);
    const e = clamp(1 - d / 3, 0, 1); o.scale.setScalar(F.s0 + (F.s1 - F.s0) * e * e); }
  /* exhaust: shaped sparks out of its thrust line (its local down) */
  if (Math.random() < .8) { const dn = new THREE.Vector3(0, -1, 0).applyQuaternion(o.quaternion); spark(o.position.clone().addScaledVector(dn, .25), dn.multiplyScalar(rand(3, 6)).addScaledVector(F.v, .3), rand(.12, .22), rand(.08, .14), 8 + Math.floor(rand(0, 4)), [.6, 2, 2.4], { drag: 3 }); }
  return !F.mount && (d < .06 || F.t > JFLY.tMax); }
function pickFlyDrop(D) { // a loot gun -> her hand, a power token -> her chest; lootTake applies it on arrival
  D.m.userData.body.rotation.set(0, 0, 0);
  pickFly(D.m, D.type === 'weapon' ? pfSock.hand : pfSock.chest, () => lootTake(D), D.type === 'weapon' ? { col: 0x40e8ff } : { T: PFL.Tsmall, h: 1.2, flips: 1, col: PWD[D.sub].c, shrink: .5 }); }
// ---- THE JETPACK FLAME AT THE NOZZLES (build 348, his: "the fire for the jetpack doesn't come out of the tips. I put JOINTS where the ends of the
// rockets are, and the flame comes out much wider than that"). jetpack.glb's joints: Armature > mixamorig_Spine2 > attach > main > main_jet_l / main_jet_r,
// each with a child Joint_3 / Joint_3_1 (the rocket ends) and a wing (wing_l / wing_r, child Joint_5 / Joint_5_1 = the wing tips); main also holds Disc.
// (measured the first time the pack shows, posed -- at mount her matrices were not current yet). The joints' local +Z runs down the rocket, out of the mouth. Joint_3 sits on the tube's OUTER edge though (~0.24 m out where the mouths are ~0.15 m,
// and below them), so the flame came out wide + low. Now the mouth is MEASURED off the skinned mesh at mount: the vertices bound to each jet / its joint,
// the slice furthest along the jet -> tip axis = the mouth; its centre + radius are stored in the jet bone's own frame, so every frame the flame starts at
// the real mouth, points down the rocket's axis (main_jet -> Joint_3) and is sized to the mouth's diameter.
function jetNozzles(sc, B) { const out = []; let sm = null; sc.traverse(o => { if (o.isSkinnedMesh && !sm) sm = o; }); if (!sm) return out;
  try { sm.skeleton.update(); const pos = sm.geometry.attributes.position, SI = sm.geometry.attributes.skinIndex, SW = sm.geometry.attributes.skinWeight, bones = sm.skeleton.bones, V = THREE.Vector3;
    for (const [jet, tip] of [[B.main_jet_l, B.tipL], [B.main_jet_r, B.tipR]]) { if (!jet || !tip) continue;
      const ids = [bones.indexOf(jet), bones.indexOf(tip)], a = jet.getWorldPosition(new V()), d = tip.getWorldPosition(new V()).sub(a).normalize(), pts = [];
      for (let i = 0; i < pos.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (ids.includes(SI.getComponent(i, k))) w += SW.getComponent(i, k); if (w < .5) continue;
        pts.push(sm.getVertexPosition(i, new V()).applyMatrix4(sm.matrixWorld)); }
      if (pts.length < 8) continue; let lo = 1e9, hi = -1e9; for (const p of pts) { const s = _pfB.copy(p).sub(a).dot(d); lo = Math.min(lo, s); hi = Math.max(hi, s); }
      const band = Math.max(.006, (hi - lo) * .12), c = new V(); let n = 0; const rim = [];
      for (const p of pts) if (_pfB.copy(p).sub(a).dot(d) > hi - band) { c.add(p); rim.push(p); n++; } c.divideScalar(n);
      let r = 0; for (const p of rim) { _pfB.copy(p).sub(c); r = Math.max(r, _pfB.addScaledVector(d, -_pfB.dot(d)).length()); } r *= .9; /* the mouth's outer radius */
      const inv = jet.matrixWorld.clone().invert(); out.push({ bone: jet, local: c.clone().applyMatrix4(inv), dir: d.clone().transformDirection(inv), r: Math.max(.02, r), name: jet.name });
      console.log('[jet] nozzle', jet.name, 'mouth r', r.toFixed(3), 'm, from', pts.length, 'verts; Joint_3 was', tip.getWorldPosition(new V()).distanceTo(c).toFixed(3), 'm off'); } }
  catch (e) { console.warn('jetNozzles', e); } return out; }
const _jnP = new THREE.Vector3(), _jnD = new THREE.Vector3();
// JET FLIPBOOKS (build 413, his: "a FLIPBOOK for the jet on her FEET, so it looks nice, cool and stylised when she's floating ... and one for the JETPACK:
// the actual spray of the jet itself needs a flipbook"). Two looping 8 x 4 sheets (textures/fx/jet_boot.webp, jet_pack.webp -- drawn by
// tools/jet_flipbook.mjs: a banded white-hot -> cyan -> magenta cone, shock diamonds pulsing down it). Each sheet = ONE InstancedMesh of axial
// billboards (a quad hung from the nozzle along the jet's axis, turned round that axis to face the camera), additive, playing at JFB.fps from a
// random start frame each. Boots: the hover = small + flickering, a jump kick = longer, the JET DASH = a brief big burst back along the dash. Jetpack:
// one per measured nozzle mouth, long with the thrust. No lights.
const JFB = { fps: 22, cols: 8, rows: 4, boot: null, pack: null, w: { boot: .3, pack: 1 }, l: { boot: .75, pack: 1.35 },
  /* (build 623, his painted sheets: "Jetpack first, Jet Feet second, and then the kind of bursting") ART = his hand-painted flames (textures/fx/jet_pack2 /
     jet_boot2, his 8 x 4 sheets with the drawn nozzle cap cut off at the mouth -- the models have their own nozzles). His sheets ramp UP (row 1 -> row 2)
     and back DOWN (row 3 -> row 4), so in ART the frame IS the THRUST: frame round(t * 15) (or its mirror 31 - f on the way-down rows), flickering
     a frame either side at JFB.fps. Alpha-blended (premultiplied), not additive: his dark violet smoke has to read dark. BURST = his 4 x 4 ignition
     sheet, one-shot at 30 fps on every boot kick (jump / double / dash / catch) and when the jetpack lights. Both on the panel: LOOK > JET ART / JET BURST */
  art: true, burstOn: true, la: { boot: .42, pack: .7 }, wa: { boot: .3, pack: .42 }, bursts: [], kick0: 0, jet0: false, bfps: 30, bsz: { boot: .7, pack: .6 }, soleGap: .015 };
try { if (localStorage.getItem('santa.jetart') === 'old') JFB.art = false; if (localStorage.getItem('santa.jetburst') === '0') JFB.burstOn = false; } catch (e) {}
{ const tl = new THREE.TextureLoader();
  const mk = (name, n, cols = 8, rows = 4, alpha = false, slot = 'jetpack') => { /* (957) slot = the cosmetic FX slot that tints it (03e) */ const tex = tl.load('./textures/fx/' + name + '.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0); /* hangs DOWN from the mouth at the origin: local -Y = the jet */
    const fr = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), kk = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aFrame', fr); geo.setAttribute('aK', kk);
    const mat = new THREE.ShaderMaterial({ uniforms: cosUniforms(slot, { uMap: { value: tex }, uGrid: { value: new THREE.Vector2(cols, rows) } }), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      blending: alpha ? THREE.CustomBlending : THREE.AdditiveBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute float aFrame; attribute float aK; uniform vec2 uGrid; varying vec2 vUv; varying float vK;
        void main() { float f = floor(aFrame + .5), c = mod(f, uGrid.x), r = floor(f / uGrid.x); vUv = vec2((c + uv.x) / uGrid.x, 1. - (r + 1. - uv.y) / uGrid.y); vK = aK;
          vec3 p0 = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz, ax = instanceMatrix[1].xyz, sd = cross(ax, cameraPosition - p0); float w = length(instanceMatrix[0].xyz);
          sd = dot(sd, sd) > 1e-10 ? normalize(sd) * w : instanceMatrix[0].xyz; /* the axial billboard turned to the camera HERE (the camera can move after the tick) */
          gl_Position = projectionMatrix * viewMatrix * vec4(p0 + sd * position.x + ax * position.y, 1.); }`,
      fragmentShader: alpha ? COS_GLSL + `uniform sampler2D uMap; varying vec2 vUv; varying float vK; void main() { vec4 t = texture2D(uMap, vUv); float a = t.a * min(1., vK);
          float l = max(t.r, max(t.g, t.b)); vec3 c = cosTint(t.rgb) * (1.15 + .9 * smoothstep(.55, 1., l)) * max(1., vK); /* the white-hot core lifts into the bloom, the smoke stays dark */
          gl_FragColor = vec4(c * a, a);
        #include <colorspace_fragment>
        }` : COS_GLSL + `uniform sampler2D uMap; varying vec2 vUv; varying float vK; void main() { vec3 c = cosTint(texture2D(uMap, vUv).rgb); gl_FragColor = vec4(c * vK * 2.2, 1.);
        #include <colorspace_fragment>
        }` });
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 1; m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -200, 0)); scene.add(m);
    return { m, fr, kk, n, start: Array.from({ length: n }, () => Math.random() * 32), i: 0 }; };
  JFB.boot = mk('jet_boot', 4, 8, 4, false, 'jetfeet'); JFB.pack = mk('jet_pack', 4);
  JFB.boot2 = mk('jet_boot2', 4, 8, 4, true, 'jetfeet'); JFB.pack2 = mk('jet_pack2', 4, 8, 4, true); JFB.burst = mk('jet_burst', 8, 4, 4, true);
  setTimeout(() => { if (typeof perfRow !== 'function') return;
    const sw = (txt, get, set) => { const b = document.createElement('button'); const lbl = () => b.textContent = txt(); lbl();
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); lbl(); }); perfRow('LOOK', b); };
    sw(() => 'JET ART ' + (JFB.art ? 'PAINTED (his sheets)' : 'OLD (drawn cone)'), 0, () => { JFB.art = !JFB.art; try { localStorage.setItem('santa.jetart', JFB.art ? 'art' : 'old'); } catch (e) {} });
    sw(() => 'JET BURST (jetpack ignition) ' + (JFB.burstOn ? 'ON' : 'OFF'), 0, () => { JFB.burstOn = !JFB.burstOn; try { localStorage.setItem('santa.jetburst', JFB.burstOn ? '1' : '0'); } catch (e) {} }); }, 0); }
const _jfS = new THREE.Vector3(), _jfV = new THREE.Vector3(), _jfN = new THREE.Vector3(), _jfM = new THREE.Matrix4(), _jfY = new THREE.Vector3();
function jfbFrame(S, i, t) { /* ART: the frame is the thrust t (0..1), flickering one frame either side, on the up-ramp or its mirror on the down-ramp */
  const k = Math.floor(S.start[i] * 7 + clock * JFB.fps), f = Math.max(1, Math.min(15, Math.round(t * 15) + (k % 3) - 1)); return (Math.floor(k / 3) & 1) ? 31 - f : f; }
function jfbPut(S, p, d, len, wid, k, frame) { if (S.i >= S.n || len < .01) return; const i = S.i++;
  _jfY.copy(d).normalize().multiplyScalar(-1); _jfV.subVectors(camera.position, p); _jfS.crossVectors(_jfY, _jfV); if (_jfS.lengthSq() < 1e-8) _jfS.set(1, 0, 0); _jfS.normalize(); _jfN.crossVectors(_jfS, _jfY);
  _jfM.makeBasis(_jfS.multiplyScalar(wid), _jfY.multiplyScalar(len), _jfN).setPosition(p); S.m.setMatrixAt(i, _jfM);
  S.fr.array[i] = frame !== undefined ? frame : (S.start[i] + clock * JFB.fps) % (JFB.cols * JFB.rows); S.kk.array[i] = k; }
const _jfP = new THREE.Vector3(), _jfD = new THREE.Vector3();
/* (build 641, his: "the jet sprite needs to be SMALLER and LOWER, like a cylinder on the bottom of the foot with the jet a little below it -- not out of the
   centre of the foot -- and ANGLED: it should rotate with the foot when she kicks in the air"): each foot learns, while she stands still on the ground, its
   own SOLE DOWN in the foot bone's frame (world down taken into the bone) and its ankle height; in the air the jet leaves the middle of the SOLE (ankle ->
   toe, a third along, down by the ankle height + a little) and points along that sole-down turned with the bone -- so a kick tilts the jet with the foot */
const _jsQ = new THREE.Quaternion(), _jsT = new THREE.Vector3(), _jsA = new THREE.Vector3();
/* (953, his: "the JET-FEET flames sit well off the feet on several characters, worst when she rotates -- extra bones on the BOTTOMS of the feet"):
   THE SOLE SOCKET, a default for every hero (the new-hero rule). At load (first use) each foot -- ONE per side, the FIRST skinned rig's (some heroes carry
   a second rig: x-ray / cloth twins, whose feet used to light extra flames off the body) -- measures its sole from the SKIN, in the BIND pose: the vertices
   weighted mostly to that foot or its toe bones, the lowest ones (within SOLE.band of the very bottom), their centre = the sole point, bind DOWN = the sole
   normal, both stored in the foot bone's own frame. Every frame the socket rides the bone rigidly: it IS the bottom of the foot whatever the pose / turn.
   An AUTHORED bone wins: a bone named like Left/Right + Sole (LeftSole, Sole_L, LeftFootSole...) is used as the socket as-is (its -Y = down) */
const SOLE = { band: .025 };
function soleFeet(rec) { const sc = rec.scene; let sk = null; sc.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.some(b => /(Left|Right)Foot$/.test(b.name))) sk = o.skeleton; });
  const out = []; if (!sk) { sc.traverse(o => { if (o.isBone && /(Left|Right)Foot$/.test(o.name) && !out.some(f => f.name.slice(-9) === o.name.slice(-9))) out.push(o); }); return out; }
  for (const side of ['Left', 'Right']) { const f = sk.bones.find(b => new RegExp(side + 'Foot$').test(b.name)); if (!f) continue; out.push(f);
    const au = sk.bones.find(b => new RegExp('(' + side + '_?(Foot_?)?Sole|Sole_?' + side[0] + ')$', 'i').test(b.name)); if (au) { f.userData.soleB = au; continue; }
    try { const ids = new Set(); const walk = b => { ids.add(sk.bones.indexOf(b)); for (const c of b.children) if (c.isBone) walk(c); }; walk(f); const pts = [], v = new THREE.Vector3();
      sc.traverse(o => { if (!o.isSkinnedMesh || o.skeleton !== sk) return; const P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; if (!SI || !SW) return;
        for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (ids.has(SI.getComponent(i, j))) w += SW.getComponent(i, j); if (w < .6) continue; v.fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix); pts.push(v.clone()); } });
      if (pts.length < 8) continue; let lo = 1e9, hi = -1e9; for (const p of pts) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); } const hb = sk.bones.find(b => /Hips$/.test(b.name)), hd = sk.bones.find(b => /Head$/.test(b.name));
      let Ub = 1; if (hb && hd) { const bp = b => new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(b)].clone().invert()), wa = hb.getWorldPosition(new THREE.Vector3()), wc = hd.getWorldPosition(new THREE.Vector3()), dw = wa.distanceTo(wc); if (dw > 1e-4) Ub = bp(hb).distanceTo(bp(hd)) / dw; } /* (959) the rig's bind units */
      const c = new THREE.Vector3(); let n = 0; for (const p of pts) if (p.y < lo + SOLE.band * Ub) { c.add(p); n++; } c.divideScalar(n); c.y = lo;
      const inv = sk.boneInverses[sk.bones.indexOf(f)]; const q = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3(); inv.decompose(tp, q, ts);
      f.userData.sole = { p: c.clone().applyMatrix4(inv), d: new THREE.Vector3(0, -1, 0).applyQuaternion(q).normalize(), n }; } catch (e) { console.warn('sole', e); } }
  return out; }
const _soW = new THREE.Vector3();
function soleAt(f) { const u = f.userData; if (u.soleB) { u.soleB.getWorldPosition(_soW); return { p: _soW.clone(), d: new THREE.Vector3(0, -1, 0).transformDirection(u.soleB.matrixWorld) }; }
  if (u.sole) return { p: f.localToWorld(u.sole.p.clone()), d: u.sole.d.clone().transformDirection(f.matrixWorld) };
  f.getWorldPosition(_soW); return { p: _soW.clone().setY(_soW.y - .06), d: new THREE.Vector3(0, -1, 0) }; }
function jfbSole(f, down) { const so = (f.userData.sole || f.userData.soleB) ? soleAt(f) : null; if (so) { so.p.addScaledVector(so.d, JFB.soleGap); return so; } /* (953) the measured sole socket */
  const P = player, u = f.userData;
  if (!u.toe) u.toe = f.children.find(c => c.isBone) || null;
  f.getWorldPosition(_jsA); f.getWorldQuaternion(_jsQ);
  /* (build 662, his: "the rotation of the feet jets still does not match the rotation of the feet and it still doesn't seem lowered"): measured
     headless -- her platform boots point the foot bone ~40 deg toe-down even standing, so "ankle->toe a third along, then down by the ankle height"
     left the mouth 5-10 cm off the boot and drifting as the foot turned. Now, standing still, each foot learns the REAL SOLE POINT (the ground under
     the ball of the foot) in its own bone frame; in the air that point rides the bone rigidly, so the jet sits ON the sole and turns exactly with it */
  if (P.grounded && Math.hypot(P.vel.x, P.vel.z) < .4) { const qi = _jsQ.clone().invert(), ld = down.clone().applyQuaternion(qi);
    u.solD = u.solD ? u.solD.lerp(ld, .2).normalize() : ld;
    const g = _jsA.clone(); if (u.toe) { u.toe.getWorldPosition(_jsT); g.lerp(_jsT, .45); }
    g.addScaledVector(down, -g.clone().sub(P.pos).dot(down)); /* straight down onto her ground */
    const lp = f.worldToLocal(g); u.solP = u.solP ? u.solP.lerp(lp, .2) : lp; }
  const d = u.solD ? u.solD.clone().applyQuaternion(_jsQ).normalize() : down.clone();
  let p; if (u.solP) p = f.localToWorld(u.solP.clone());
  else { p = _jsA.clone(); if (u.toe) { u.toe.getWorldPosition(_jsT); p.lerp(_jsT, .45); } p.addScaledVector(d, .1); }
  p.addScaledVector(d, JFB.soleGap); return { p, d }; }
function jfbTick(dt) { const P = player, rec = RECS[charId], art = JFB.art, B = art ? JFB.boot2 : JFB.boot, K = art ? JFB.pack2 : JFB.pack, U = JFB.burst;
  for (const S of [JFB.boot, JFB.pack, JFB.boot2, JFB.pack2, U]) S.i = 0;
  const bdK = P.bd ? 1 - P.bd.t / BOOST.T : 0; /* (build 552) the ground BOOT DASH lights the boot jets too */
  const kickNow = P.bootKick || 0, kicked = kickNow > JFB.kick0 + .05; JFB.kick0 = kickNow; /* a fresh boot kick (jump / double / dash / catch) */
  const jetNow = !!(JETPK.root && JETPK.root.visible && JET.on), lit = jetNow && !JFB.jet0; JFB.jet0 = jetNow;
  if (rec && rec.feetB && !selecting && (!P.grounded || bdK > 0 || kicked)) { const dash = Math.max(P.jd && P.jd.t < JD.T ? 1 - P.jd.t / JD.T : 0, bdK), kick = Math.max(0, kickNow) / .35, hov = P.hoverK || 0;
    const k = Math.max(hov, kick, dash); if (k > .04) { const down = gravVis(_jfD.set(0, -1, 0)).clone();
      for (const f of rec.feetB) { const sole = jfbSole(f, down); _jfP.copy(sole.p); const d = sole.d.clone(); if (dash > 0) { const J = P.bd || P.jd; d.addScaledVector(new THREE.Vector3(-J.x, 0, -J.z), 1.4 * dash).normalize(); }
        const fl = .82 + .25 * Math.random();
        if (art) { const t = Math.min(1, .22 + .38 * hov + .7 * kick + .9 * dash); jfbPut(B, _jfP, d, JFB.la.boot * (1 + .35 * dash) * (.94 + .12 * fl), JFB.wa.boot, Math.min(1.15, .55 + .6 * k), jfbFrame(B, B.i, t)); }
        else { const len = JFB.l.boot * (.55 + .45 * hov + .5 * kick + 1.3 * dash) * fl; jfbPut(B, _jfP, d, len, JFB.w.boot * (1 + .5 * dash) * (.9 + .2 * fl), Math.min(1.2, .5 + .7 * k)); } } } }
  if (JFB.burstOn && !selecting) { /* (build 625, his: "the jet feet should NOT have that third sheet plume ... too wide, a wide flower thing") the burst is the JETPACK's ignition only; the feet keep their quick flames */
    if (lit && JETPK.B.noz) for (const N of JETPK.B.noz) JFB.bursts.push({ t: 0, N, sz: JFB.bsz.pack }); }
  if (JFB.bursts.length > U.n) JFB.bursts.splice(0, JFB.bursts.length - U.n);
  for (let j = JFB.bursts.length - 1; j >= 0; j--) { const b = JFB.bursts[j]; b.t += dt; const fr = Math.floor(b.t * JFB.bfps); if (fr > 15 || selecting) { JFB.bursts.splice(j, 1); continue; }
    if (b.foot) { b.foot.getWorldPosition(_jfP); _jfD.copy(gravVis(_jfD.set(0, -1, 0))); } else { const M = b.N.bone.matrixWorld; _jfP.copy(b.N.local).applyMatrix4(M); _jfD.copy(b.N.dir).transformDirection(M); }
    _jfD.normalize(); jfbPut(U, _jfP.addScaledVector(_jfD, -.2 * b.sz), _jfD, b.sz, b.sz, 1.05, fr); } /* the sheet's ring sits a fifth of the way down: put it ON the mouth */
  if (JETPK.root && JETPK.root.visible && JETPK.B.noz && JETPK.k > .03) for (const N of JETPK.B.noz) { const M = N.bone.matrixWorld; _jfP.copy(N.local).applyMatrix4(M); _jfD.copy(N.dir).transformDirection(M);
    const fl = .88 + .2 * Math.random();
    if (art) jfbPut(K, _jfP.addScaledVector(_jfD, N.r * .6 + .03), _jfD, JFB.la.pack * (.9 + .1 * JETPK.k) * (.95 + .1 * fl), Math.max(JFB.wa.pack, N.r * 4), /* (build 643, his: 'the sprites intersect the jet') starts just PAST the nozzle mouth */ Math.min(1.1, .4 + .7 * JETPK.k), jfbFrame(K, K.i, JETPK.k));
    else jfbPut(K, _jfP.addScaledVector(_jfD, -N.r * .3), _jfD, JFB.l.pack * JETPK.k * fl, Math.max(.34, N.r * 5) * JFB.w.pack, JETPK.k); }
  for (const S of [JFB.boot, JFB.pack, JFB.boot2, JFB.pack2, U]) { const use = S === B || S === K || S === U; if (use && S.i === 0 && clock < 6) { S.m.setMatrixAt(0, _jfM.makeTranslation(0, -200, 0)); S.i = 1; }
    S.m.count = S.i; if (S.i) { S.m.instanceMatrix.needsUpdate = true; S.fr.needsUpdate = true; S.kk.needsUpdate = true; } } }
function jetNozFlame(noz) { for (const N of noz) { const M = N.bone.matrixWorld; _jnP.copy(N.local).applyMatrix4(M); _jnD.copy(N.dir).transformDirection(M); const r = N.r, k = r / .07;
    if (Math.random() < .35) puff(_jnP.clone().addScaledVector(_jnD, r * 6), _jnD.clone().multiplyScalar(rand(5, 8)).add(new THREE.Vector3(rand(-.2, .2), rand(-.2, .2), rand(-.2, .2)).multiplyScalar(k)), rand(.08, .13), r * 1.2, r * .3, 0xffffff, cosC('jetpack', 0x80ffd0), true, 1, 3); /* (build 413) the spray itself is the JET FLIPBOOK now (jfbTick); a lighter trail of embers past its tip */
    if (Math.random() < .4) spark(_jnP, _jnD.clone().multiplyScalar(rand(4, 8)).add(new THREE.Vector3(rand(-.6, .6), rand(-.6, .6), rand(-.6, .6))), rand(.2, .35), rand(.08, .14), Math.floor(rand(0, 4)), cosC('jetpack', [.6, 1.9, 1.2]), { drag: 2 });
    if (Math.random() < .35) puff(_jnP.clone().addScaledVector(_jnD, r * 3), _jnD.clone().multiplyScalar(rand(2, 4)), rand(.6, 1), r * 2.5, .7, 0xcfc8be, 0x8a857e, false, .45, 2, .8); } }
// ---- THE LOADOUT: TWO GUNS (build 362, his: "you'll probably only be able to have TWO guns, which seems standard. You're over it / touching it and you
// PRESS AND HOLD to equip it, rather than automatically getting every gun. Or if you SLIDE through it, it automatically equips it"). LOAD.slots = her two
// guns (+ grenades and melee, always). A gun in the world (a loot gun, one she dropped, the few placed near the start) just sits there spinning: no magnet.
// Near one (LOAD.near) it gets a GOLD RIM (build 372); TAP (the EQUIP button that appears by the right thumb / G / gamepad LB) for LOAD.holdT s and the ring fills
// -> it's hers: it fills an empty slot, or REPLACES the gun she holds (that one drops at her feet, to be picked up again). SLIDING over one equips it at
// once. Ammo + power-ups stay automatic. The rack shows only what she carries. LOADOUT: TWO / ALL on the perf panel (ALL = the old collect-everything).
const LOAD = { runOn: (() => { try { return localStorage.getItem('santa.runpick') !== '0'; } catch (e) { return true; } })(), dupR: .9, mode: 'two', slots: ['pistol', null], slideR: 1.6, holdT: .4, padHold: false, armT: 0, slid: false, hold: 0, near: null, padHold: false, btnHeld: false, reach: 1.25, cool: 1.2, placed: false,
  start: [['mg', -1.3, -38.6], ['rifle_auto', -2.6, -37.5], ['rpg', 2.6, -37.5], ['pistol', -4.2, -35.2], ['homing', 4.2, -35.2], ['rifle', 0, -35.8]].map(([g, x, z]) => [g, x, z + SLICE.dz]) };
try { if (localStorage.getItem('santa.loadout') === 'all') LOAD.mode = 'all'; } catch (e) {}
const loadHas = w => LOAD.mode === 'all' || w === 'grenade' || w === 'none' || LOAD.slots.includes(w);
function loadoutPick(i) { /* (06 swapTo) a step onto a gun she does not carry walks on to the next one she does */
  const L = WEAPONS.length, n = x => ((x % L) + L) % L; const ok = w => loadHas(w) && !(w === 'grenade' && typeof GP !== 'undefined' && GP.conn);   /* (Colin, Dec 16) on a gamepad the swap never lands on grenades (LB throws them) */
  let j = n(i); if (ok(WEAPONS[j])) return j;
  const dir = i - wpn === -1 || i - wpn === L - 1 ? -1 : 1; for (let k = 0; k < L; k++) { j = n(j + dir); if (ok(WEAPONS[j])) return j; } return n(wpn); }
let loadShown = '';
function rackSync() { const k = LOAD.mode + LOAD.slots.join(); if (k === loadShown) return; loadShown = k;
  for (const el of document.querySelectorAll('#wswap [data-w]')) el.style.display = loadHas(el.dataset.w) ? '' : 'none'; }
function loadEquip(g, D, caught = false) { /* lootTake (a world gun arrived in her hand): into a free slot, or in place of the gun she holds (that one drops) */
  const put = i => { if (selecting || i < 0) return; HOL.on = false; if (caught) { setWeapon(i); player.swapTo = i; player.swapT = Math.max(player.swapT, SWAP.half * 2 + .01); } else swapTo(i); }; /* caught: straight into her hand, no over-the-shoulder reach */
  if (g === 'dual') { DBP.kR = DBP.kL = 'pistol'; } else if (DBP.on && LOAD.mode === 'two' && (g === 'pistol' || g === 'uzi') && dbpEquip(g, put)) return; /* (dual by pickup) */
  if (LOAD.slots.includes(g)) { const i = WEAPONS.indexOf(g); if (weapon() !== g) put(i); return; }
  let k = LOAD.slots.indexOf(null);
  if (k < 0) { k = LOAD.slots.indexOf(weapon()); if (k < 0) k = 1; const old = LOAD.slots[k]; if (old) loadDrop(old); }
  LOAD.slots[k] = g; rackSync(); put(WEAPONS.indexOf(g)); }
function loadDrop(g) { const P = player, f = gravDir(_pfB.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw))); /* behind her, so a slide does not scoop it straight back up */
  const D = worldGun(g, gravPt(_pfA.set(P.pos.x, P.pos.y, P.pos.z)).addScaledVector(f, .9)); D.v.set(f.x * 1.5, 3.5, f.z * 1.5); D.cool = LOAD.cool; }
function loadDry(w) { if (LOAD.mode !== 'two') return; const k = LOAD.slots.indexOf(w); if (k < 0) return; LOAD.slots[k] = LOAD.slots.includes('pistol') ? null : 'pistol'; rackSync(); }
function worldGun(g, p) { const D = lootDrop('weapon', p, g); D.v.set(0, 2, 0); try { const m = worldGunModel(g); if (m) { D.m.userData.body.clear(); D.m.userData.body.add(m); D.m.userData.body.scale.setScalar(1); D.rim = m.userData.rim; D.hull = m.userData.hull; pickWarm(D.m); } } catch (e) { console.warn('worldGun', e); } return D; }
function worldGunModel(g) { /* a copy of the real gun at its in-hand world size (else the stand-in box stays) */
  const src = niceGround(g) /* (09w) */ || (g === 'pistol' || g === 'dual' || g === 'arc' ? pistol : g === 'rpg' || g === 'homing' ? launcher : LONG[g] && LONG[g].obj); if (!src || !src.children.length) return null;
  const s = new THREE.Vector3(); src.getWorldScale(s); const c = src.clone(true); c.traverse(o => { if (o.material && !Array.isArray(o.material) && o.material.blending === THREE.AdditiveBlending) o.visible = false; }); /* no muzzle flash */
  c.visible = true; c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.copy(s); const w = new THREE.Group(); w.add(c);
  { w.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(c), sz = bx.getSize(new THREE.Vector3()); if (sz.y > Math.max(sz.x, sz.z) * 1.2) c.rotation.z = Math.PI / 2; } /* (build 518) a gun always LIES on the ground: if its long axis came out vertical, lay it down */
  if (g === 'dual') { /* (build 402, his: "the dual pistols on the ground look like a RIFLE ... end to end, face to butt") TWO pistols SIDE BY SIDE: find the gun's
       long (barrel) axis from its own geometry box, set the pair apart across it (~10 cm), barrels the same way, fanned a little, one a touch ahead */
    w.updateMatrixWorld(true); const b0 = new THREE.Box3(), tb = new THREE.Box3(); c.traverse(o => { if (o.isMesh && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b0.union(tb); } });
    const sz = b0.getSize(new THREE.Vector3()), longX = sz.x >= sz.z, across = longX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), along = longX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const c2 = c.clone(true); c.position.addScaledVector(across, -.055).addScaledVector(along, -.015); c2.position.addScaledVector(across, .055).addScaledVector(along, .015);
    c.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), .09); c2.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -.09); w.add(c2); }
  /* (build 372, his: "a few of the weapons are rotating about their BUTT") pivot = the centre of the GEOMETRY's bounds (each mesh's own geometry box,
     taken through its matrix into the pivot's frame -- not Box3.setFromObject), so the idle spin + bob turn about the middle of the gun */
  w.updateMatrixWorld(true); const bb = new THREE.Box3(), tb = new THREE.Box3();
  w.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry) return; let v = o, ok = true; while (v && v !== w) { if (!v.visible) { ok = false; break; } v = v.parent; } if (!ok) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); bb.union(tb); });
  if (!bb.isEmpty()) { const ctr = bb.getCenter(new THREE.Vector3()); for (const k of w.children) k.position.sub(ctr); }
  rimPatchAll(w); w.userData.hull = hullAdd(w); return w; }
// THE RIM (build 372, his: "in KORAJIN, when you're in range and can interact, the thing gets a RIM GLOW / OUTLINE, gold or similar"): every world gun's
// materials are copied once per gun with a fresnel rim added (its own uRim strength), so an idle gun has only a faint slow rim and the one in reach
// glows a clear pulsing GOLD round its silhouette. No discs, sprites or dots.
const RIMC = new THREE.Color(1.0, .72, .22);
function rimPatchAll(root) { const U = { uRim: { value: .12 }, uRimC: { value: RIMC } }; root.userData.rim = U;
  root.traverse(o => { if (!o.isMesh || !o.material) return; o.material = [].concat(o.material).map(m => rimPatch(m, U)); if (o.material.length === 1) o.material = o.material[0]; }); }
function rimPatch(m, U) { if (!(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) return m;
  const q = m.clone(), prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  q.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uRim; uniform vec3 uRimC;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float fr = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight += uRimC * (pow(fr, 3.5) * 2.4) * uRim; }
      #include <opaque_fragment>`); };
  q.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|rim1'; }; q.needsUpdate = true; return q; }
// the EQUIP button: a gun glyph in a circle by the right thumb (above the bomb button), shown only while a world gun is in reach
// THE PROMPT AT THE THUMB (build 375, his: "the SAME colour outlines the button in the centre of the stick, to imply 'press here' ... it should show up WHERE
// YOUR THUMB ALREADY RESTS ... you just tap it"): while a world gun is in reach, a GOLD ring (the gun's outline colour) with that gun's icon sits where the
// right thumb rests -- the right pad's last touch-down point, or its default spot before the first touch. It takes no touches itself (pointer-events none):
// a PRESS AND HOLD on the right pad (still, no swipe) fills a gold clock ring round the thumb and equips when full (build 401); swipes keep their verbs. Gamepad: hold LB.
/* (808, his on b807: "it's not really where my thumb rests naturally... it's up and to the right... I would bring it in and down a little bit... solely on the wide
   screen"): LANDSCAPE ONLY, the prompt sits at (.8 + EQOFF.x, .72 + EQOFF.y) of the screen (x < 0 = toward the centre, y > 0 = down). Perf PLAYER & MOVES: PICKUP X / PICKUP Y. */
const EQOFF = (() => { try { const o = JSON.parse(localStorage.getItem('santa.eqoff') || 'null'); if (o && isFinite(o.x) && isFinite(o.y)) return o; } catch (e) {} return { x: -.06, y: -.06 }; })(); /* default: (.74 W, .66 H) -- in and down from where b807 showed it (~.80 W, .49 H) */
setTimeout(() => { if (typeof perfRow !== 'function') return;
  for (const [n, k] of [['PICKUP X', 'x'], ['PICKUP Y', 'y']]) { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = -.3; i.max = .3; i.step = .01; i.value = EQOFF[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + (k === 'x' ? ' (- = in) ' : ' (+ = down) ') + (+EQOFF[k]).toFixed(2); lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { EQOFF[k] = +i.value; lb(); try { localStorage.setItem('santa.eqoff', JSON.stringify(EQOFF)); } catch (e) {} }); r.append(t, i); perfRow('PLAYER & MOVES', r); } }, 0);
const eqP = document.createElement('div'); eqP.id = 'equipprompt';
eqP.style.cssText = 'position:fixed;left:0;top:0;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:42px;display:none;align-items:center;justify-content:center;pointer-events:none;z-index:25;border:3px solid #ffc23a;background:rgba(30,20,4,.3)';
/* (build 401, his: "PRESS AND HOLD, with a quick little CLOCK-STYLE RING that fills from empty all the way around, 360 degrees ... an OUTER rim fills around your thumb")
   the HOLD RING: an SVG circle (r 64 px, well outside a thumb) stroked from 12 o'clock clockwise as the hold fills (stroke-dashoffset; no CSS filters) */
eqP.innerHTML = '<svg class="hr" width="150" height="150" viewBox="0 0 150 150" style="position:absolute;left:-36px;top:-36px;overflow:visible"><circle cx="75" cy="75" r="64" fill="none" stroke="rgba(255,194,58,.28)" stroke-width="7"/><circle class="hf" cx="75" cy="75" r="64" fill="none" stroke="#ffd34a" stroke-width="9" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="402.1" stroke-dashoffset="402.1"/></svg><div class="ic" style="width:46px;height:24px;fill:#ffd770"></div><span class="pb" style="position:absolute;bottom:-8px;right:-6px;display:none;font:900 10px/16px system-ui;color:#201400;background:#ffc23a;border-radius:8px;padding:0 5px">X</span>';
document.body.appendChild(eqP); let eqIcon = ''; const eqRing = eqP.querySelector('.hf'), eqIc = eqP.querySelector('.ic'), eqPb = eqP.querySelector('.pb');
function eqPromptTick(best) { const show = !!best && !selecting; if (eqP.style.display !== (show ? 'flex' : 'none')) eqP.style.display = show ? 'flex' : 'none'; if (!show) return;
  const R = pads.R, L = innerWidth > innerHeight; let x = R.ox > 0 ? R.ox : innerWidth * .8, y = R.oy > 0 ? R.oy : innerHeight * .72;
  if (L) { x = clamp(innerWidth * (.8 + EQOFF.x), 50, innerWidth - 50); y = clamp(innerHeight * (.72 + EQOFF.y), 50, innerHeight - 50); }
  /* (808) landscape: a FIXED spot (the default thumb spot + PICKUP X / Y), not the last touch-down -- that sat up and right of where his thumb rests, and an
     offset from the last touch would creep each press. The hold still works anywhere on the right pad. */
  eqP.style.left = x + 'px'; eqP.style.top = y + 'px';
  const u = clamp(LOAD.hold / LOAD.holdT, 0, 1); if (eqP._u !== u) { eqP._u = u; eqRing.setAttribute('stroke-dashoffset', (402.1 * (1 - u)).toFixed(1)); }
  eqP.style.borderColor = u > 0 ? '#ffe27a' : '#ffc23a';
  if (eqIcon !== best.sub) { eqIcon = best.sub; const sv = document.querySelector(`#wswap [data-w="${best.sub}"] svg`); eqIc.innerHTML = sv ? sv.outerHTML : ''; const s2 = eqIc.firstChild; if (s2) { s2.style.width = '46px'; s2.style.height = '24px'; s2.style.fill = '#ffd770'; } }
  const pw = TPS.pad ? '' : 'none'; if (eqPb.style.display !== pw) eqPb.style.display = pw; }
// THE OUTLINE (build 375, his: "the outline around the gun should be a little THICKER"): an inverted hull -- each gun mesh drawn again, back faces only,
// pushed out along its normals by OUTL.w metres in WORLD space (so every gun gets the same thickness whatever its scale), flat gold, pulsing; shown only
// on the gun in reach (the fresnel rim stays on top of it). One shared material (warmed at boot).
const OUTL = { w: .014, mat: null };
OUTL.mat = new THREE.ShaderMaterial({ uniforms: { uOut: { value: OUTL.w }, uC: { value: new THREE.Color(1.0, .74, .2) }, uK: { value: 1.6 } }, side: THREE.BackSide, toneMapped: false,
  vertexShader: 'uniform float uOut; void main() { vec4 wp = modelMatrix * vec4(position, 1.); vec3 wn = normalize(mat3(modelMatrix) * normal); wp.xyz += wn * uOut; gl_Position = projectionMatrix * viewMatrix * wp; }',
  fragmentShader: 'uniform vec3 uC; uniform float uK; void main() { gl_FragColor = vec4(uC * uK, 1.); }' });
{ const w = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1), OUTL.mat); w.visible = false; LOOTWARM.add(w); }
function hullAdd(root) { const list = []; root.traverse(o => { if (o.isMesh && o.visible && o.geometry && o.geometry.attributes.normal && o.material !== OUTL.mat) list.push(o); });
  return list.map(o => { const h = new THREE.Mesh(o.geometry, OUTL.mat); h.visible = false; h.renderOrder = -1; o.add(h); return h; }); }
function loadTick(dt) { rackSync();
  if (!LOAD.placed && !selecting && model) { LOAD.placed = true; for (const [g, x, z] of LOAD.start) { const D = worldGun(g, new THREE.Vector3(x, groundUnder(x, z, 20), z)); D.v.set(0, 1, 0); } }
  const P = player, two = LOAD.mode === 'two'; let best = null, bd = 1e9; _pfA.copy(gravPt(_pfB.set(P.pos.x, P.pos.y + .4, P.pos.z)));
  /* (942, his: "put my thumb down preemptively, run through the gun, and pick it up on my way"): the reach test is SWEPT along her path since last frame
     (point-to-segment), so a sprint can't step over a gun in one frame */
  const pa = LOAD.prevA || _pfA, sw = _pfB.copy(_pfA).sub(pa), sl2 = sw.lengthSq(); LOAD.prevA = (LOAD.prevA || new THREE.Vector3()).copy(_pfA);
  if (two && !selecting) for (const D of drops) { if (D.type !== 'weapon') continue; if (D.cool > 0) { D.cool -= dt; continue; } let d = D.m.position.distanceTo(_pfA);
    if (sl2 > 1e-6) { const t = clamp(_lootA.copy(D.m.position).sub(pa).dot(sw) / sl2, 0, 1); d = Math.min(d, _lootA.copy(pa).addScaledVector(sw, t).distanceTo(D.m.position)); }
    if (d < LOAD.reach && d < bd) { bd = d; best = D; } }
  if (best && best !== LOAD.near) LOAD.nearT = performance.now(); /* when THIS gun came into reach */
  LOAD.near = best;
  eqPromptTick(best);
  /* (build 401) EQUIP = PRESS AND HOLD: the right thumb down and still (no swipe, no travel), G, or gamepad Y (build 864; was LB) -- the ring fills over LOAD.holdT; full = equip;
     let go early and it drains back fast. A tap is a plain right-pad tap (the jump) again; a swipe cancels and does its own verb */
  const R = pads.R, thumb = R.id !== null && !R.pend && R.trav < .35 && R.t0 > (LOAD.armT || 0), held = !!best && !selecting && (thumb || keys.KeyG || LOAD.padHold);
  /* RUN-THROUGH PICKUP: a still right thumb that was ALREADY down before the gun came into reach (R.t0 < LOAD.nearT) = the hold is complete -- take it at
     once, no ring. A thumb that's swiping / aiming (travel past .35, or a pending gesture) doesn't count, so a fight's aim never swaps her gun */
  if (held && LOAD.runOn && thumb && R.t0 < (LOAD.nearT || 0) - 30) { LOAD.hold = 0; LOAD.armT = R.t0; LOAD.runN = (LOAD.runN || 0) + 1; sfxSet('clang', .35, 1.5, 1.7); loadTake(best); return; }
  if (held) { LOAD.hold += dt; if (LOAD.hold >= LOAD.holdT) { LOAD.hold = 0; LOAD.armT = R.id !== null ? R.t0 : LOAD.armT; sfxSet('clang', .35, 1.5, 1.7); loadTake(best); return; } }
  else LOAD.hold = Math.max(0, LOAD.hold - dt * 4);
  /* (build 372, his: "you should be able to SLIDE through things to pick them up easier") through the whole slide, the nearest world gun within LOAD.slideR
     of her (flat distance) comes to her -- one per slide */
  if (P.slideT > 0 && two && !selecting && !LOAD.slid) { let sb = null, sd = LOAD.slideR; for (const D of drops) { if (D.type !== 'weapon' || D.cool > 0) continue;
      const d = Math.hypot(D.m.position.x - _pfA.x, D.m.position.z - _pfA.z); if (d < sd && Math.abs(D.m.position.y - _pfA.y) < 1.6) { sd = d; sb = D; } }
    if (sb) { LOAD.slid = true; loadTake(sb); return; } }
  if (P.slideT <= 0) LOAD.slid = false;
  /* (853, his: "I still want you to CHOOSE"): no run-over pickup (844's is gone) -- HOLD the right thumb or SLIDE through it */
  /* (881, his: "DUPLICATE GUN = AUTO AMMO"): run over a gun she ALREADY HAS (held or carried) = it's taken as AMMO at once, no hold: it flips up, flies in and
     smacks into her gun hand (a little impact), a slot-machine payout (a ratchet roll + coins + the bell), +N on that gun's ammo readout. New guns: hold / slide */
  if (two && !selecting && (LOAD.dupT = (LOAD.dupT || 0) - dt) <= 0) for (const D of drops) { if (D.type !== 'weapon' || D.cool > 0 || D.pull || D.dupFly || !gunDup(D.sub)) continue;
    if (Math.hypot(D.m.position.x - _pfA.x, D.m.position.z - _pfA.z) < LOAD.dupR && Math.abs(D.m.position.y - _pfA.y) < 1.3) { LOAD.dupT = .15; dupAmmo(D); break; } }
  OUTL.mat.uniforms.uK.value = 1.3 + .5 * Math.sin(clock * 7); OUTL.mat.uniforms.uOut.value = OUTL.w * (1 + .15 * Math.sin(clock * 7));
  for (const D of drops) if (D.hull) { const on = D === best; if (D.hull[0] && D.hull[0].visible !== on) for (const h of D.hull) h.visible = on; }
  for (const D of drops) if (D.rim) D.rim.uRim.value = D === best ? .6 + .3 * Math.sin(clock * 7) : .1 + .05 * Math.sin(clock * 1.3 + D.t); /* gold in reach, a faint slow rim otherwise */
}
function gunDup(g) { const S = LOAD.slots; if ((g === 'pistol' || g === 'uzi' || g === 'dual') && DBP.on) return false; /* a second one-hander = the DUAL pair (dual by pickup): hold / slide */ return S.includes(g) || (g === 'pistol' && S.includes('dual')) || (g === 'dual' && S.includes('pistol')); }
function dupAmmo(D) { const i = drops.indexOf(D); if (i < 0) return; drops.splice(i, 1); D.dupFly = true; if (D.rim) D.rim.uRim.value = 0; if (D.hull) for (const h of D.hull) h.visible = false;
  const g = D.sub, col = 0xffc23a; sfxSet('whoosh', .35, 1.3, 1.45);
  pickFly(D.m, pfSock.hand, () => { let n = 0; if (g in AMMO) { n = Math.min(AMMO_MAX[g] - AMMO[g], AMMO_GIVE[g] * 2); AMMO[g] += n; ammoHud(); }
    pfSock.hand(_pfB); ringFx(_pfB.clone(), { kind: 'impact', r: .35, tint: [2.2, 1.5, .4] }); shk('bhit', .08); haptic(18);
    sfxSet('clang', .3, 1.5, 1.7); dupPayout(n); const name = AMMO_NAME[g] || (GB && GB.gunName && GB.gunName[g]) || g.toUpperCase();
    lootToast(g in AMMO ? '+' + n + ' ' + name + ' AMMO' + (n === 0 ? ' (FULL)' : '') : name + ' \u2713 (NO AMMO TO FILL)', col); dupPop(g, g in AMMO ? '+' + n : '\u2713'); }, { col, flips: 2, shrink: .5, h: 1.3 }); }
/* the payout: a ratchet roll (clicks speeding up, a reel), then the casino coins + bell (06 sfxVolt big) */
function dupPayout(n) { try { if (typeof IMPMUTE !== 'undefined' && IMPMUTE) return; if (!AC) return; const len = 12;   /* (santa, lane E sound audit: recorded CC0 only -- the reel's
     generated noise clicks are deleted: each tooth is the recorded small-metal tink (ui), rising, with an ornament clink at the top; then the recorded coins + bell) */
    for (let k = 0; k < len; k++) setTimeout(() => { try { sfxSet('ui', .26, 1.2 + k * .05, 1.24 + k * .05); if (k === len - 1) sfxSet('imp_glass', .2, 1.8, 2); } catch (e) {} }, 300 * Math.pow(k / len, .7));
    setTimeout(() => { try { sfxVolt(1, true); setTimeout(() => sfxVolt(1, false), 110); } catch (e) {} }, 300); } catch (e) {} }
/* +N floating up off that gun's rack button (its ammo readout), gold */
function dupPop(g, txt) { const el = document.querySelector('#wswap [data-w="' + g + '"]') || document.querySelector('#wswap'); if (!el) return; const r = el.getBoundingClientRect(), f = document.createElement('div');
  f.textContent = txt; f.style.cssText = 'position:fixed;left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + 4) + 'px;z-index:30;pointer-events:none;transform:translate(-50%,-50%);font:900 15px/1 system-ui,sans-serif;color:#ffd36a;text-shadow:0 0 6px #ff9a20,0 1px 2px #000';
  document.body.appendChild(f); f.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-110%) scale(1.25)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-260%) scale(1)', opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => f.remove();
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .3 }, { transform: 'scale(1)' }], { duration: 260 }); }
function loadTake(D) { const i = drops.indexOf(D); if (i < 0) return; drops.splice(i, 1); LOAD.near = null; eqPromptTick(null); if (D.rim) D.rim.uRim.value = 0; if (D.hull) for (const h of D.hull) h.visible = false; sfxSet('clang', .3, 1.2, 1.4);
  if (PFL.on) gunCatch(D); else { lootTake(D); scene.remove(D.m); } }
// ---- THE EQUIP CATCH (build 363, his: "they should go as if doing FLIPS, not rotations ... give her a POSE with her arm kinda UP, and the gun goes up and
// lands in her hand, and you see it spinning in her hand"). gunCatch(D): the gun pops off the ground TUMBLING END OVER END (about its own short horizontal
// axis -- never a flat spin) up into her raised hand; meanwhile her gun arm rises into a CATCH POSE (IK on the arm chain: the hand up, a little out and
// forward; dual pistols: both arms); it lands on the weapon bone with a cyan snap, becomes the gun in her hand at once (no over-the-shoulder reach), and
// TWIRLS there (gunTwirl, the shared in-hand spin in 09 -- the same one the swap flourish uses) while the arm eases back down into her hold.
// ~0.95 s; arms only, so she keeps running / jumping. GCAT.T = the flight, GCAT.twirl = the spin; PICKUP FLOURISH OFF = the instant equip.
// (build 826, his: "if you're holding a pistol, every pistol on the ground will look like TWO pistols to you ... any Uzi on the ground, if you're holding an Uzi,
// will look like two Uzis, and when you pick it up you flip two guns as if you're dual wielding now") DUAL BY PICKUP, SHOWN: a world pistol / Uzi is drawn as
// the PAIR whenever picking it up would put that gun in BOTH hands (dbpEquip's own outcome: a pistol unless she is already dual; an Uzi when she has one),
// two copies of its own model side by side like the old dual pickup; re-checked every .25 s, so it turns back to one gun when that changes. The catch then
// flies TWO guns, one flipping into each hand (gunCatch).
/* (fight perf) cloneLite: a world gun cloned WITHOUT three's JSON deep copy of every part's userData -- its shell / charge overlays keep userData.src (an
   Object3D) and the outline list keeps meshes, so JSON serialised whole geometries + textures: a ~360 ms freeze each time a dropped pistol / Uzi turned into a
   PAIR (dbpPairSync) or was caught as two (gunCatch). The copies get SHALLOW copies of the userData instead (same keys, same references). */
function cloneLite(o) { const src = []; o.traverse(x => { src.push([x, x.userData]); x.userData = {}; }); let c; try { c = o.clone(true); } finally { for (const [x, u] of src) x.userData = u; }
  let i = 0; c.traverse(x => { const e = src[i++]; if (e) x.userData = Object.assign({}, e[1]); }); return c; }
function dbpPairWant(g) { if (!DBP.on || LOAD.mode !== 'two') return false; const S = LOAD.slots; return g === 'pistol' ? !S.includes('dual') : g === 'uzi' ? S.includes('uzi') : false; }
function dbpPairSync(D) { const want = dbpPairWant(D.sub); if (!!D.pair === want) return; const body = D.m.userData.body; if (!body) return;
  if (!D.single) { if (body.children.length !== 1) return; D.single = body.children[0]; }
  body.clear(); if (!want) { body.add(D.single); D.pair = false; return; }
  const m = D.single; m.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(m), sz = bx.getSize(new THREE.Vector3()), longX = sz.x >= sz.z;
  const across = longX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), along = longX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0);
  const w = new THREE.Group(), a = cloneLite(m), b = cloneLite(m); a.position.addScaledVector(across, -.065).addScaledVector(along, -.015); b.position.addScaledVector(across, .065).addScaledVector(along, .015);
  a.rotateOnWorldAxis(up, .09); b.rotateOnWorldAxis(up, -.09); w.add(a, b); body.add(w); D.pair = true; }
const GCAT = { T: .5, twirl: .45, rise: .18, down: .4, h: 1.2, live: null, arm: { up: .34, out: .24, fwd: .2 },
  /* (build 575, his: "when you get the double guns ... both guns go to the RIGHT hand ... make them go up to EACH hand"): a DUAL kind flies TWO guns, one
     into each hand (the right to weapon_root_right, the left GCAT.stagger s later to weapon_root_left), each flipping its own way; one-gun model per kind */
  dual: { dual: 'pistol' }, stagger: .06 };
pfSock.handL = (out) => { const r = RECS[charId], b = (r && r.wL) || B.LeftHand; if (b) return b.getWorldPosition(out); const P = player; return out.copy(gravPt(_pfB.set(P.pos.x, P.pos.y + 1.1, P.pos.z))); };
function gunCatch(D) { const o = D.m; o.userData.body.rotation.set(0, 0, 0); if (o.userData.halo) o.userData.halo.visible = false;
  /* the tumble axis: the model's SHORT horizontal axis, so it flips end over end along its length */
  const bx = new THREE.Box3().setFromObject(o.userData.body), sz = bx.getSize(new THREE.Vector3()); const along = sz.x >= sz.z ? 'x' : 'z';
  const ax = along === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  GCAT.live = { D, o, t: 0, p0: o.position.clone(), q0: o.quaternion.clone(), ax, flips: 2, s0: o.scale.x, dual: D.sub === 'dual' || !!D.pair, caught: false, tc: 0 };
  const one = GCAT.dual[D.sub] || (D.pair ? D.sub : null); if (one) { /* (build 826) a PAIR (dual by pickup) flies as two guns, one into each hand */ /* TWO flyers: split the pair, one per hand */
    const right = new THREE.Vector3(-Math.cos(player.yaw), 0, Math.sin(player.yaw)), parts = [];
    for (const [s, dl] of [[1, 0], [-1, GCAT.stagger]]) { let m = null; try { m = D.single ? cloneLite(D.single) : worldGunModel(one); } catch (e) {} if (!m) continue; const g = new THREE.Group(); g.add(m);
      g.position.copy(o.position).addScaledVector(right, .08 * s); g.quaternion.copy(o.quaternion); scene.add(g);
      const b2 = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); parts.push({ o: g, s, dl, p0: g.position.clone(), q0: g.quaternion.clone(), ax: b2.x >= b2.z ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), sock: s > 0 ? pfSock.hand : pfSock.handL, done: false }); }
    if (parts.length === 2) { GCAT.live.parts = parts; scene.remove(o); } else for (const p of parts) scene.remove(p.o); }
  sfxSet('whoosh', .35, 1.2, 1.4); haptic(10); }
function gunCatchTick(dt) { const C = GCAT.live; if (!C) return; C.t += dt;
  if (!C.caught && C.parts) { let all = true; /* (dual) each gun into its own hand, mirrored flips, a splash as each lands */
    for (const p of C.parts) { if (p.done) continue; const u = Math.max(0, Math.min(1, (C.t - p.dl) / GCAT.T)); p.sock(_pfA);
      pfArc(p.o.position, p.p0, _pfA, 1 - Math.pow(1 - u, 1.7), GCAT.h); p.o.quaternion.copy(p.q0).multiply(_pfQ.setFromAxisAngle(p.ax, -6.2832 * C.flips * p.s * (1 - Math.pow(1 - u, 2))));
      if (u >= 1) { p.done = true; scene.remove(p.o); pickSplash(_pfA, 0x40e8ff); haptic(12); } else all = false; }
    if (all) { C.caught = true; C.tc = C.t; C.D.caught = true; lootTake(C.D); const K = (typeof FLOUR !== 'undefined' && FLOUR.K[C.D.sub]) || {}; gunTwirl(pistol, 3, GCAT.twirl, .02, K.ax || 'z'); } }
  else if (!C.caught) { const u = Math.min(1, C.t / GCAT.T), o = C.o; pfSock.hand(_pfA);
    pfArc(o.position, C.p0, _pfA, 1 - Math.pow(1 - u, 1.7), GCAT.h); /* (build 420) the same arc as every pickup: up, over, into the palm */
    o.quaternion.copy(C.q0).multiply(_pfQ.setFromAxisAngle(C.ax, -6.2832 * C.flips * (1 - Math.pow(1 - u, 2)))); /* end over end, slowing into the catch */
    if (u >= 1) { C.caught = true; C.tc = C.t; scene.remove(o); pickSplash(_pfA, 0x40e8ff); C.D.caught = true; lootTake(C.D);
      const g = C.D.sub, K = (typeof FLOUR !== 'undefined' && FLOUR.K[g]) || {}, obj = g === 'pistol' || g === 'dual' ? pistol : g === 'rpg' || g === 'homing' ? null : longGun;
      if (obj) gunTwirl(obj, g === 'pistol' || g === 'dual' ? 3 : 1, GCAT.twirl, .02, K.ax || 'z'); else sfxSet('clang', .32, .62, .72); } }
  else if (C.t - C.tc > GCAT.twirl + GCAT.down) GCAT.live = null; }
const _pfQ = new THREE.Quaternion(), _gcS = new THREE.Vector3();
function gunCatchArm() { /* (10, after the swap flourish) the catch pose: an IK reach on the arm chain, weighted in, held, eased out after the catch */
  const C = GCAT.live; if (!C || !model || !B.RightArm || !B.RightForeArm || !B.RightHand || player.kd) return; const P = player;
  const w = !C.caught ? Math.min(1, C.t / GCAT.rise) : 1 - Math.min(1, Math.max(0, (C.t - C.tc - GCAT.twirl * .5) / GCAT.down)); if (w <= .001) return;
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), A = GCAT.arm; model.updateMatrixWorld(true);
  for (const s of C.dual ? [1, -1] : [1]) { const up = s > 0 ? B.RightArm : B.LeftArm, lo = s > 0 ? B.RightForeArm : B.LeftForeArm, ha = s > 0 ? B.RightHand : B.LeftHand; if (!up || !lo || !ha) continue;
    up.getWorldPosition(_gcS); const tgt = gravVis(new THREE.Vector3(-fz * A.out * s + fx * A.fwd, A.up, fx * A.out * s + fz * A.fwd)).add(_gcS); /* her right = (-fz, 0, fx) */
    const H = ha.getWorldPosition(new THREE.Vector3()); ik2(up, lo, ha, H.lerp(tgt, w * (1 - .15 * Math.sin(Math.min(1, C.t / GCAT.T) * Math.PI))), gravVis(new THREE.Vector3(-fz * .7 * s, -.5, fx * .7 * s))); } }
// ---- debug (after every part has run)
setTimeout(() => {
  const row = document.querySelector('#perf .prow');
  /* THE PISTOL TYPE MENU (his: "put a long press on the pistol weapon button to pull up a sub menu to select them"): hold the PISTOL (or DUAL) slot on the
     weapon rack PTM.hold s (a fill ring on the slot) -> a fan of the five types opens round it toward the screen centre; slide onto one + let go = that type
     (ui tick + its fire sound, softly; the toast; out comes the pistol); let go on nothing = cancel. A quick tap / a slide off the slot is the rack's own
     (06) as before -- the press only becomes the menu once the hold completes, and then the rack's drag is dropped so it neither swaps nor fires. */
  { const wb = document.getElementById('wswap'); if (wb) {
    const PTM = { hold: .4, move: 14, p: null, open: false, sel: null, chips: [] },
      COL = { classic: '#9effe0', plasma: '#ff3ad0', laser: '#ff4ae0', rail: '#d04aff', ray: '#7affd8' }, ICO = { classic: '●', plasma: '◆', laser: '│', rail: '≡', ray: '∿' };
    const ring = document.createElement('div'); ring.style.cssText = 'position:fixed;z-index:40;pointer-events:none;display:none;width:56px;height:56px';
    ring.innerHTML = '<svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle class="f" cx="28" cy="28" r="24" fill="none" stroke="#ff3ad0" stroke-width="4" stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="150.8" transform="rotate(-90 28 28)"/></svg>';
    document.body.appendChild(ring); const rf = ring.querySelector('.f');
    const menu = document.createElement('div'); menu.style.cssText = 'position:fixed;inset:0;z-index:41;pointer-events:none;display:none'; document.body.appendChild(menu);
    for (const k of PTYPE.keys) { const c = document.createElement('div'); c.dataset.k = k;
      c.style.cssText = 'position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(14,10,24,.92);border:2px solid ' + COL[k] + ';color:' + COL[k] + ';display:flex;flex-direction:column;align-items:center;justify-content:center;font:900 20px/1 system-ui,sans-serif;transition:transform .08s';
      c.innerHTML = '<span>' + ICO[k] + '</span><span style="font:800 8px/1 system-ui,sans-serif;letter-spacing:.08em;margin-top:3px;color:#fff">' + k.toUpperCase() + '</span>'; menu.appendChild(c); PTM.chips.push(c); }
    const slotEl = (x, y) => { const i = wslot(wrow() ? x : y), w = WEAPONS[i]; return w === 'pistol' || w === 'dual' ? wb.querySelector('[data-w="' + w + '"]') : null; };
    const close = () => { PTM.p = null; PTM.open = false; PTM.sel = null; ring.style.display = 'none'; menu.style.display = 'none'; };
    function openMenu() { const P = PTM.p; PTM.open = true; ring.style.display = 'none'; if (typeof wsl !== 'undefined') { wsl = null; wb.classList.remove('drag'); wshow(-1); } /* the rack's press is ours now */
      const r = P.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, a0 = Math.atan2(innerHeight / 2 - cy, innerWidth / 2 - cx), R = 112, n = PTM.chips.length;
      PTM.chips.forEach((c, i) => { const a = a0 + (i - (n - 1) / 2) * .6; let x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; x = Math.min(innerWidth - 32, Math.max(32, x)); y = Math.min(innerHeight - 32, Math.max(32, y));
        c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.transform = c.dataset.k === PTYPE.k ? 'scale(1.08)' : 'scale(1)'; c.style.background = c.dataset.k === PTYPE.k ? 'rgba(60,20,70,.95)' : 'rgba(14,10,24,.92)'; });
      menu.style.display = ''; sfxSet('ui', .6, 1.3, 1.4); haptic(12); }
    function hover(x, y) { let best = null, bd = 40 * 40; for (const c of PTM.chips) { const dx = parseFloat(c.style.left) - x, dy = parseFloat(c.style.top) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = c; } }
      if (best !== PTM.sel) { if (PTM.sel) PTM.sel.style.transform = 'scale(1)'; PTM.sel = best; if (best) { best.style.transform = 'scale(1.25)'; sfxSet('ui', .45, 1.1, 1.2); } } }
    function pick(k) { PTYPE.k = k; try { localStorage.setItem('santa.ptype', k); } catch (e) {} sfxSet('ui', .6, 1.2, 1.3); if (typeof sfxGun === 'function') { try { sfxGun(k, 'fire', { vol: .35 }); } catch (e) {} }
      lootToast(k.toUpperCase() + ' PISTOL', parseInt(COL[k].slice(1), 16)); const w = weapon(); if (w !== 'pistol' && w !== 'dual' && !selecting) swapTo(WEAPONS.indexOf(LOAD.slots.includes('dual') && !LOAD.slots.includes('pistol') ? 'dual' : 'pistol')); }
    wb.addEventListener('pointerdown', e => { const el = slotEl(e.clientX, e.clientY); if (!el) return; PTM.p = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), el }; PTM.open = false;
      const r = el.getBoundingClientRect(); ring.style.left = (r.left + r.width / 2 - 28) + 'px'; ring.style.top = (r.top + r.height / 2 - 28) + 'px'; rf.setAttribute('stroke-dashoffset', '150.8'); ring.style.display = '';
      const tick = () => { const P = PTM.p; if (!P || PTM.open) return; const u = (performance.now() - P.t0) / 1000 / PTM.hold; rf.setAttribute('stroke-dashoffset', (150.8 * (1 - Math.min(1, u))).toFixed(1)); if (u >= 1) openMenu(); else requestAnimationFrame(tick); };
      requestAnimationFrame(tick); }, true);
    wb.addEventListener('pointermove', e => { const P = PTM.p; if (!P || e.pointerId !== P.id) return; if (PTM.open) { e.stopImmediatePropagation(); hover(e.clientX, e.clientY); return; }
      if (Math.hypot(e.clientX - P.x, e.clientY - P.y) > PTM.move) close(); /* a slide: the rack's */ }, true);
    const up = e => { const P = PTM.p; if (!P || e.pointerId !== P.id) return; if (PTM.open) { e.stopImmediatePropagation(); e.preventDefault(); hover(e.clientX, e.clientY); const s = PTM.sel; close(); if (s) pick(s.dataset.k); else sfxSet('ui', .4, .8, .85); } else close(); };
    wb.addEventListener('pointerup', up, true); wb.addEventListener('pointercancel', up, true);
    PTYPE.menu = { open: () => PTM, show: (el) => { PTM.p = { id: -1, x: 0, y: 0, t0: 0, el: el || wb.querySelector('[data-w="pistol"]') }; openMenu(); }, close }; } }
  if (row) { const b = document.createElement('button'); const N = { '': 'COLOUR', _p: 'PINK', _l: 'LABELLED', _g: 'GLASS' }; const lb = () => b.textContent = 'POWER ICONS: ' + N[INV.sty]; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); INV.sty = INV.sty === '' ? '_p' : INV.sty === '_p' ? '_l' : INV.sty === '_l' ? '_g' : ''; try { localStorage.setItem('santa.pwsty', INV.sty); } catch (er) {} for (const k in INV.btn) { INV.btn[k].remove(); delete INV.btn[k]; } invDraw(); lb(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'DUAL BY PICKUP: ' + (DBP.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DBP.on = !DBP.on; try { localStorage.setItem('santa.dbp', DBP.on ? '1' : '0'); } catch (er) {} lb(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'POWER RAIL: ' + INV.side.toUpperCase(); lb(); /* (inventory) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); INV.side = INV.side === 'left' ? 'right' : 'left'; try { localStorage.setItem('santa.pwrail', INV.side); } catch (er) {} invRail(); invSide(); lb(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (row) { const L = document.createElement('label'); L.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font:700 11px system-ui;color:#fff;padding:4px 6px';
    const t = document.createElement('span'), r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 6; r.step = .5; r.value = INV.dropK; r.style.width = '90px'; const lt = () => t.textContent = 'POWER DROPS x' + INV.dropK; lt();
    for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    r.addEventListener('input', () => { INV.dropK = +r.value; lt(); try { localStorage.setItem('santa.pwdrops', r.value); } catch (e) {} }); L.append(t, r); row.insertBefore(L, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'RUN-THROUGH PICKUP: ' + (LOAD.runOn ? 'ON' : 'OFF'); lb(); /* (942) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LOAD.runOn = !LOAD.runOn; try { localStorage.setItem('santa.runpick', LOAD.runOn ? '1' : '0'); } catch (er) {} lb(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'JET PICKUP FLIP: ' + (JFLY.flip ? 'ON' : 'OFF'); lb(); /* (936) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JFLY.flip = !JFLY.flip; try { localStorage.setItem('santa.jfly2.flip', JFLY.flip ? '1' : '0'); } catch (er) {} lb(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'JET PICKUP MODE: ' + JFLY.mode.toUpperCase(); lb(); /* (947) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JFLY.mode = JFLY.mode === 'seek' ? 'timed' : 'seek'; try { localStorage.setItem('santa.jfly3.mode', JFLY.mode); } catch (er) {} lb(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  for (const [lab, key, lo, hi, st] of [['JET SEEK SPEED', 'sMax', 3, 20, .5], ['JET SEEK ACCEL', 'sAcc', 6, 60, 1], ['JET DOCK RADIUS', 'dockR', .08, .6, .02], ['JET SEEK LEAD', 'lead', 0, 1.2, .05], ['JET PICKUP TIME s', 'pickT', .5, 2, .05], ['JET FLY SPEED', 'vMax', 3, 16, .5], ['JET FLY ACCEL', 'aMax', 8, 60, 1], ['JET FLY ARC', 'arc', 0, 3.5, .1]]) if (row) { /* (792) the jetpack's self-landing flight */
    const L = document.createElement('label'); L.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font:700 11px system-ui;color:#fff;padding:4px 6px';
    const t = document.createElement('span'), r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = st; r.value = JFLY[key]; r.style.width = '90px'; const lt = () => t.textContent = lab + ' ' + JFLY[key]; lt();
    for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    r.addEventListener('input', () => { JFLY[key] = +r.value; lt(); try { localStorage.setItem('santa.jfly2.' + key, r.value); } catch (e) {} }); L.append(t, r); row.insertBefore(L, row.firstChild); }
  for (const [lab, key, ls, lo, hi, st] of [['MG FLASH SIZE', 'flashK', 'santa.mgflash', .5, 2.5, .1], ['MG RATE', 'rateK', 'santa.mgrate', .5, 1.6, .05]]) if (row) { /* (mg) the two sliders */
    const L = document.createElement('label'); L.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font:700 11px system-ui;color:#fff;padding:4px 6px';
    const t = document.createElement('span'), r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = st; r.value = MG[key]; r.style.width = '90px';
    const lt = () => t.textContent = lab + ' ' + (+MG[key]).toFixed(2) + (key === 'rateK' ? ' (' + Math.round(MG.rateK / MG.cd0) + ' rps)' : ''); lt();
    for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    r.addEventListener('input', () => { MG[key] = +r.value; lt(); try { localStorage.setItem(ls, r.value); } catch (e) {} }); L.append(t, r); row.insertBefore(L, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'PISTOL TYPE: ' + PTYPE.k.toUpperCase(); lb(); /* (pistol types) */
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PTYPE.k = PTYPE.keys[(PTYPE.keys.indexOf(PTYPE.k) + 1) % PTYPE.keys.length]; try { localStorage.setItem('santa.ptype', PTYPE.k); } catch (er) {} lb(); sfxSet('ui', .5, 1.1, 1.2); lootToast(PTYPE.k.toUpperCase() + ' PISTOL', 0xff3ad0); }); /* (Dec 3, his: 'what sub menu? the menu is a million things') TOP of PLAYER & MOVES */ b.style.cssText += ';border-color:#ff3ad0'; if (typeof perfRow === 'function') { perfRow('PLAYER & MOVES', b); const up = () => { const p = b.parentNode; if (p) p.insertBefore(b, p.firstChild); else setTimeout(up, 100); }; setTimeout(up, 120); } else row.insertBefore(b, row.firstChild); }
  if (row) { const t = document.createElement('button'); t.textContent = 'LOOT TEST (a ring of crates)';
    t.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!selecting) lootRing(); }); row.insertBefore(t, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'LOADOUT: ' + (LOAD.mode === 'two' ? 'TWO' : 'ALL'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LOAD.mode = LOAD.mode === 'two' ? 'all' : 'two'; try { localStorage.setItem('santa.loadout', LOAD.mode); } catch (er) {} lb(); sfxSet('ui', .5, 1.1, 1.2);
      if (!loadHas(weapon())) swapTo(WEAPONS.indexOf(LOAD.slots[0] || 'pistol')); }); row.insertBefore(b, row.firstChild); }
  if (row) { const f = document.createElement('button'); const fl = () => f.textContent = 'PICKUP FLOURISH ' + (PFL.on ? 'ON' : 'OFF'); fl();
    f.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PFL.on = !PFL.on; try { localStorage.setItem('santa.pflo', PFL.on ? '1' : '0'); } catch (er) {} fl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(f, row.firstChild); }
  if (row) { const b = document.createElement('button'); const lbl = () => b.textContent = 'COMBO WARP ' + (COMBO.warp ? 'ON' : 'OFF'); lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COMBO.warp = !COMBO.warp; try { localStorage.setItem('santa.cwarp', COMBO.warp ? '1' : '0'); } catch (er) {} lbl(); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  try { const w = new THREE.Group(); w.position.set(0, -60, 0); for (const k in PWD) { const c = powerupModel(k); rimPatchAll(c); w.add(c); }
    /* (1437, his iPhone died as a SPREAD power-up hit him: a powered round's look (BLOOK core / trail / fire / tip materials) was first drawn on the first
       powered shot -- its programs compiled mid-fight. Every one of them is drawn once here too, both render paths (pickWarm). */
    { const L = [...Object.values(BLOOK.core), ...Object.values(BLOOK.tr), BLOOK.fire, BLOOK.fireIn, BLOOK.tipM].filter(m => m && m.isMaterial); for (const m of L) w.add(new THREE.Mesh(m === BLOOK.tipM && BLOOK.tip ? BLOOK.tip : BLOOK.trail, m)); }
    scene.add(w); pickWarm(w); setTimeout(() => scene.remove(w), 3000); } catch (e) { console.warn('pcan warm', e); } /* (build 403) the canisters' rim programs, at boot */
  if (window.JAX) window.JAX.loot = { LOOT, AMMO, drops,
  drop(type = 'volts', sub = null) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); return lootDrop(type, gravPt(P.pos.clone().addScaledVector(f, 2.5)), sub || (type === 'ammo' || type === 'weapon' ? 'rifle' : null)); },
  roll(src = 'crate', n = 1) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); for (let i = 0; i < n; i++) lootRoll(P.pos.clone().addScaledVector(f, 3), src); },
  LOAD, loadEquip, worldGun, gunCatch, GCAT, SHL, shellHit: (d = 2) => shellHit(player, d), PFL, pickFly, pfSock, jetNozzles, ring: (n, r) => lootRing(n, r), smash(i = 0) { const R = PROPS[i]; if (R) smashProp(R, null); return !!R; },
  get bullets() { return bullets; }, get lookMode() { return LOOK.mode; }, COMBO, combo(n = 6) { for (let i = 0; i < n; i++) comboKill(player.pos.clone().setY(1)); return COMBO.n; },
  give(k = 'power') { if (PWD[k] && !PWD[k].drone) pwOn(k); return Object.keys(PW.on); }, PW, PWD, boom: (x, y, z) => boomHit(new THREE.Vector3(x, y, z)), JFB, VB, MG, MGF, INV, POWERUPS, CHG, get LONGX() { return LONG; }, SG, UZI, DBP, loadEquip: (g) => loadEquip(g, null, true), pickJet, JFLY, invFly: (k = 'explosive') => invAdd(k, player.pos.clone().setY(player.pos.y + 1)), invAdd: (k = 'explosive', n = 1) => { for (let i = 0; i < n; i++) invAdd(k); return INV.n; }, get mgv() { const V = typeof MGSND !== 'undefined' && MGSND.v; return V ? { k: V.k, done: V.done, srcs: V.srcs.length, looping: V.looping } : null; }, mgFlash: (x, y, z, dx, dy, dz) => mgFlash(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz).normalize()), PTYPE, ptype: (k) => { if (PTYPE.keys.includes(k)) PTYPE.k = k; return PTYPE.k; },
  soleFeet, soleAt, PWO, PWT, chargeFly, setCharges: (k = 'plasma') => setCharges(k),
  props: () => PROPS.map(R => ({ id: R.id, alive: R.alive, c: R.c.toArray().map(v => +v.toFixed(1)) })) }; }, 0);
// ---- (957, his: "an ATTACHMENT-POINT standard, like the gun joints ... standard sockets so cosmetics can attach cleanly later"): THE ATTACH SOCKETS.
// Every hero, by default, gets the same named sockets, MEASURED from his own skin + skeleton in the BIND pose at first use (no per-hero numbers), each
// stored in its bone's own frame so it rides the bone rigidly; an AUTHORED bone named socket_<name> (or <name>_socket) wins. Frame of every socket:
// +Y = out of the body surface (head top: up; face / chest: forward; back: backward; shoulders: up; knees: forward; soles: down), +Z = the body's
// forward (or up where +Y is forward), X = Y x Z. Spec + names: docs/ATTACH_POINTS.md. Nothing attaches to them yet. Debug: perf ATTACH SOCKETS ON/OFF.
const ATTACH = { show: false, names: ['headTop', 'face', 'neck', 'chest', 'back', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'handL', 'handR', 'kneeL', 'kneeR', 'soleL', 'soleR'], band: .03, marks: [] };
function attachBuild(rec) { if (rec.attach) return rec.attach; const A = rec.attach = {}, sc = rec.scene; let sk = null;
  sc.traverse(o => { if (!sk && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.some(b => /Hips$/.test(b.name))) sk = o.skeleton; }); if (!sk) return A;
  const bn = re => sk.bones.find(b => re.test(b.name)) || null, bi = b => sk.bones.indexOf(b), bindPos = b => new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[bi(b)].clone().invert());
  const B = { head: bn(/Head$/), neck: bn(/Neck$/), ch: bn(/Spine2$/) || bn(/Spine1$/), hips: bn(/Hips$/), lS: bn(/LeftShoulder$/), rS: bn(/RightShoulder$/), lA: bn(/LeftArm$/), rA: bn(/RightArm$/), lF: bn(/LeftForeArm$/), rF: bn(/RightForeArm$/),
    lH: bn(/LeftHand$/), rH: bn(/RightHand$/), lL: bn(/LeftLeg$/), rL: bn(/RightLeg$/), lU: bn(/LeftUpLeg$/), rU: bn(/RightUpLeg$/), lFt: bn(/LeftFoot$/), rFt: bn(/RightFoot$/) };
  if (!B.head || !B.hips || !B.lA || !B.rA) return A;
  /* the body's bind frame: up = hips -> head, right = left arm -> right arm, forward = up x right */
  /* (959) the rig's bind UNITS (PINK's bind space is ~9x a metre): every metric threshold below is in metres x Ub */
  const Ub = (() => { const wb = new THREE.Vector3(), wh = new THREE.Vector3(); B.hips.getWorldPosition(wb); B.head.getWorldPosition(wh); const dw = wb.distanceTo(wh); return dw > 1e-4 ? bindPos(B.head).distanceTo(bindPos(B.hips)) / dw : 1; })(), M = x => x * Ub; A._units = +Ub.toFixed(3);
  const UP = bindPos(B.head).sub(bindPos(B.hips)).normalize(), RT = bindPos(B.rA).sub(bindPos(B.lA)); RT.addScaledVector(UP, -RT.dot(UP)).normalize(); const FW = new THREE.Vector3().crossVectors(UP, RT).normalize();
  /* every vertex in bind space with its dominant bone */ const V = []; sc.traverse(o => { if (!o.isSkinnedMesh || o.skeleton !== sk) return; const P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; if (!SI) return;
    for (let i = 0; i < P.count; i += 2) { let bw = 0, bj = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > bw) { bw = w; bj = SI.getComponent(i, j); } } V.push({ p: new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix), b: bj }); } });
  const sub = b => { const s = new Set(); const w = x => { s.add(bi(x)); for (const c of x.children) if (c.isBone) w(c); }; if (b) w(b); return s; };
  /* the extreme surface point along dir among verts owned by `set`, optionally limited to a slab around `at` (|offset along `slabAx`| < slab) */
  const extreme = (set, dir, at, slabAx, slab, radial) => { let best = -1e9, bp = null; for (const v of V) { if (!set.has(v.b)) continue; const d = v.p.clone().sub(at); if (slabAx && Math.abs(d.dot(slabAx)) > slab) continue;
      if (radial) { const r = d.clone().addScaledVector(dir, -d.dot(dir)); if (r.length() > radial) continue; } const h = d.dot(dir); if (h > best) { best = h; bp = v.p; } } return bp ? at.clone().addScaledVector(dir, best) : null; };
  const put = (name, bone, p, yAx, zAx) => { if (!bone || !p) return; const au = sk.bones.find(b => b.name === 'socket_' + name || b.name === name + '_socket'); if (au) { A[name] = { bone: au, p: new THREE.Vector3(), q: new THREE.Quaternion(), authored: true }; return; }
    const y = yAx.clone().normalize(), z = zAx.clone().addScaledVector(y, -zAx.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); const qb = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const inv = sk.boneInverses[bi(bone)], tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3(); inv.decompose(tp, tq, ts); A[name] = { bone, p: p.clone().applyMatrix4(inv), q: tq.clone().multiply(qb) }; };
  const headSet = sub(B.head), hp = bindPos(B.head);
  put('headTop', B.head, extreme(headSet, UP, hp, null, 0, M(.06)), UP, FW);
  { const top = extreme(headSet, UP, hp, null, 0, M(.06)); const eye = top ? hp.clone().lerp(top, .45) : hp; put('face', B.head, extreme(headSet, FW, eye, UP, M(.04)), FW, UP); }
  if (B.neck) put('neck', B.neck, bindPos(B.neck).lerp(B.head ? hp : bindPos(B.neck), .35), UP, FW);
  if (B.ch) { const cp = bindPos(B.ch), ex = new Set([...headSet, ...sub(B.lA), ...sub(B.rA), ...sub(B.lU), ...sub(B.rU)]), set = new Set([...sub(B.hips)].filter(i => !ex.has(i))); /* the whole torso (some heroes' pecs are weighted to Spine / Spine1) */ put('chest', B.ch, extreme(set, FW, cp, UP, M(.05), M(.12)), FW, UP); put('back', B.ch, extreme(set, FW.clone().negate(), cp, UP, M(.05), M(.12)), FW.clone().negate(), UP); }
  for (const [s, Sh, Ar, Fa, Ha, Lg, Ft] of [['L', B.lS, B.lA, B.lF, B.lH, B.lL, B.lFt], ['R', B.rS, B.rA, B.rF, B.rH, B.rL, B.rFt]]) {
    if (Sh && Ar) { const m = bindPos(Sh).lerp(bindPos(Ar), .72), set = new Set([...sub(Sh)].filter(i => !headSet.has(i))); for (const v of [bi(B.ch), bi(B.neck)]) if (v >= 0) set.add(v); const p = extreme(set, UP, m, null, 0, M(.05)); put('shoulder' + s, Sh, p && p.distanceTo(m) < M(.16) ? p : m.clone().addScaledVector(UP, M(.06)), UP, FW); }
    if (Fa) put('elbow' + s, Fa, bindPos(Fa), FW.clone().negate(), UP);
    if (Ha) { put('wrist' + s, Ha, bindPos(Ha), UP, FW); const hs = sub(Ha); const c = new THREE.Vector3(); let n = 0; for (const v of V) if (hs.has(v.b)) { c.add(v.p); n++; } if (n) put('hand' + s, Ha, c.divideScalar(n), UP, FW); }
    if (Lg) { const kp = bindPos(Lg), set = new Set([bi(Lg), bi(s === 'L' ? B.lU : B.rU)]); put('knee' + s, Lg, extreme(set, FW, kp, UP, M(.05)) || kp, FW, UP); }
    if (Ft) { const so = Ft.userData.sole; if (so) A['sole' + s] = { bone: Ft, p: so.p.clone(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), so.d.clone()) }; else { soleFeet(rec); const so2 = Ft.userData.sole; if (so2) A['sole' + s] = { bone: Ft, p: so2.p.clone(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), so2.d.clone()) }; } } }
  return A; }
/* a socket's WORLD pose now (out: { p, q }) -- the API cosmetics will use */
function attachGet(name, out = { p: new THREE.Vector3(), q: new THREE.Quaternion() }) { const rec = RECS[charId]; if (!rec) return null; const S = attachBuild(rec)[name]; if (!S) return null;
  S.bone.updateWorldMatrix(true, false); if (S.authored) { S.bone.getWorldPosition(out.p); S.bone.getWorldQuaternion(out.q); return out; } out.p.copy(S.p).applyMatrix4(S.bone.matrixWorld); S.bone.getWorldQuaternion(out.q); out.q.multiply(S.q); return out; }
/* debug: a small axes marker on every socket (red X, green Y = out of the surface, blue Z) */
function attachTick() { if (!ATTACH.show || !model || selecting) { for (const m of ATTACH.marks) m.visible = false; return; }
  if (!ATTACH.marks.length) for (const n of ATTACH.names) { const g = new THREE.AxesHelper(.07); g.material.depthTest = false; g.renderOrder = 20; const dot = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe040, depthTest: false })); dot.renderOrder = 21; g.add(dot); g.userData.n = n; scene.add(g); ATTACH.marks.push(g); }
  const t = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; for (const m of ATTACH.marks) { const r = attachGet(m.userData.n, t); m.visible = !!r; if (r) { m.position.copy(r.p); m.quaternion.copy(r.q); } } }
setTimeout(() => { const b = document.createElement('button'), l = () => b.textContent = 'ATTACH SOCKETS: ' + (ATTACH.show ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ATTACH.show = !ATTACH.show; l(); });
  try { perfRow('PLAYER & MOVES', b); } catch (e) {} if (window.JAX) { window.JAX.ATTACH = ATTACH; window.JAX.attachGet = attachGet; window.JAX.attachBuild = () => attachBuild(RECS[charId]); } }, 0);
// ---- (968, his: "press and HOLD DOWN on the right stick: she does the motion of landing from a big height, kneeling into a power stance with one hand on the
// ground. Charge it for about a second. Release and she does the thing; fully charged she ROCKETS STRAIGHT UP ... the ground cracks like the high landing ...
// guys above you get hit, she can kick off them ... she rockets THROUGH breakable bricks ... a rocket about to hit you, rocket up and knock it off ... a really
// EPIC charge-straight-up attack ... later, directional versions"): THE RISING ROCKET. Every hero.
//   CHARGE (input.rkHold, 06: right stick held DOWN on the ground / V / gamepad R3 held): her HARD-LANDING kneel (07b hlIK, one hand down), frozen in its hold;
//     a charge ring tightens on the ground + energy sparks climb her, a rising whine; FULL at RKT.full s = a flash + a click
//   RELEASE: k = the charge (0..1); under RKT.min nothing. She launches straight up at RKT.vMin .. vMax (by k^1.3), the ground CRACKS (07b heroLand: hit-stop,
//     camera dip, the crack decal) + a shock ring + a dust ring + a shake, a boom. FULL (k >= RKT.fullAt) = THE ROCKET: for RKT.dur s a flame trail under her,
//     and her head CUTS through what's above -- each frame bulletHit (09: blocks smash + collapse, golems / kasas / props / hives / barrels take RKT.dmg)
//     across RKT.cut points round her head; an ENEMY hit = she KICKS OFF it (a fresh upward kick, her jumps back); EMP missiles (09e) within RKT.mslR are
//     knocked out of the sky (mslBoom). Partial = a smaller hop, no hits.
//   DIRECTION LATER: RKT.dir (0,1,0) is the launch direction everything uses -- a directional charge sets it (his KORAJIN hold-UP) without touching the rest.
// Perf: RISING ROCKET ON / OFF + CHARGE s, MIN / MAX SPEED, ROCKET TIME, DAMAGE, HIT RADIUS.
const RKT = { reach: 2.2, blockR: .15, spin: .75, armUp: .98, on: true, wait: .18, full: 1, min: .12, fullAt: .92, vMin: 7, vMax: 27, dur: .55, dmg: 3, hitR: .7, mslR: 2.2, kick: 16, dir: new THREE.Vector3(0, 1, 0), c: 0, st: null, ringT: 0, cut: 5 };
// (Colin, Dec 8) ROCKET AIM, Smash-style: while she CHARGES, the LEFT stick (camera-relative, as she runs) leans the launch -- it stays an UPWARD launch
// (the full rise) plus a sideways push of up to RKT.lean x its speed toward the held direction (none held = straight up, as before). In FLIGHT (the rise,
// until she starts falling) the stick CURVES her: her horizontal velocity turns toward it at up to RKT.curve rad/s (+ a gentle push, RKT.curveA m/s^2, to
// RKT.curveMax m/s) -- the plain air strafe is off meanwhile (P.rktSteer), so it reads as an arc, never a strafe. The charge rings slide + tilt toward
// the aim (the only indicator). Perf PLAYER & MOVES: ROCKET AIM ON / OFF, ROCKET AIM LEAN, ROCKET CURVE (santa.rkt.*).
Object.assign(RKT, { inT: .18, dip: .07, aim: true, lean: .45, curve: 1.8, curveA: 6, curveMax: 9, aimS: new THREE.Vector3() });
const _rkW = new THREE.Vector3();
function rktWish(out) { out.copy(camR).multiplyScalar(input.move.x).addScaledVector(camF, input.move.y); out.y = 0; if (out.length() > 1) out.normalize(); return out; }
function rktAimSteer(P, dt) { const S = RKT.st; P.rktSteer = !!(RKT.aim && S && !P.grounded && P.vel.y > -2 && !P.dlaunch); /* (DL) a directional launch flies its own arc */ if (!P.rktSteer) return;
  const w = rktWish(_rkW), m = w.length(); if (m < .25) return; const hx = P.vel.x, hz = P.vel.z, h = Math.hypot(hx, hz);
  if (h < 1) { const a = RKT.curveA * m * dt / m; P.vel.x += w.x * a; P.vel.z += w.z * a; return; }   /* barely moving sideways: a gentle push that way */
  const ha = Math.atan2(hx, hz), d = Math.atan2(Math.sin(Math.atan2(w.x, w.z) - ha), Math.cos(Math.atan2(w.x, w.z) - ha)), turn = clamp(d, -RKT.curve * m * dt, RKT.curve * m * dt);
  const h2 = Math.min(Math.max(h, RKT.curveMax), h + RKT.curveA * m * dt * Math.max(0, Math.cos(d))), na = ha + turn; P.vel.x = Math.sin(na) * h2; P.vel.z = Math.cos(na) * h2; RKT.turned = (RKT.turned || 0) + Math.abs(turn); }
try { const g = k => localStorage.getItem('santa.rkt.' + k); if (g('on') === '0') RKT.on = false; if (g('aim') === '0') RKT.aim = false; for (const k of ['full', 'vMin', 'vMax', 'dur', 'dmg', 'hitR', 'lean', 'curve']) { const v = +g(k); if (v > 0) RKT[k] = v; } } catch (e) {}
function rktBusy(P) { return selecting || !model || P.kd || P.slideT > 0 || P.rollT > 0 || P.bd || P.wr || (typeof swinging === 'function' && swinging()) || weapon() === 'grenade'; }
// (Colin, Dec 8) ROCKET FX SHEETS (his sheets, images/fx/rocket_*.webp on BLACK, re-cut onto clean 256 cells by tools/fx/regrid_black.py -> *_g.webp;
// drawn ADDITIVE, his colours x RKF.k, peaks under ~2.2 HDR, no glow balls):
//   RING  (4x4) flat on the ground under her: plays through as the charge fills, then LOOPS its last row at full; slides + tilts toward the ROCKET AIM.
//   RISE  (4x4) the climbing energy: a card standing at her feet, turned to the camera: builds with the charge (frames 0-11), holds a looping band at
//         full (8-11), and on the launch / a cancel plays its die-out (12-15).
//   FLASH (4x2) the burst: once at FULL charge (on her chest) and once at the launch (at her feet).
// One mesh each (3 draws only while showing), one shared shader (frame + grid as uniforms). Perf PLAYER & MOVES: ROCKET FX: SHEETS / OLD (the
// pulse rings + sparks + the full-charge shock ring); ROCKET FX SIZE.
const RKF = { mode: (() => { try { return localStorage.getItem('santa.rkfx') === 'OLD' ? 'OLD' : 'SHEETS'; } catch (e) { return 'SHEETS'; } })(), k: 2.2, size: 1, ready: 0,
  ring: { url: 'rocket_ring_g', c: 4, r: 4, m: null }, rise: { url: 'rocket_rise_g', c: 4, r: 4, m: null }, flash: { url: 'rocket_flash_g', c: 4, r: 2, m: null },
  riseOut: -1, fl: [], _q: new THREE.Quaternion(), _v: new THREE.Vector3() };
{ const vs = 'uniform float uF, uC, uR, uIn; varying vec2 vUv; void main() { float f = floor(uF + .5), cc = mod(f, uC), r = floor(f / uC); vec2 u = mix(vec2(uIn), vec2(1. - uIn), uv); vUv = vec2((cc + u.x) / uC, 1. - (r + 1. - u.y) / uR); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fs = 'uniform sampler2D uMap; uniform float uA, uK; varying vec2 vUv; void main() { vec3 t = texture2D(uMap, vUv).rgb; gl_FragColor = vec4(t * uK * uA, 1.);\n#include <colorspace_fragment>\n}';
  for (const key of ['ring', 'rise', 'flash']) { const E = RKF[key], U = { uMap: { value: null }, uF: { value: 0 }, uC: { value: E.c }, uR: { value: E.r }, uIn: { value: 2 / 256 }, uA: { value: 1 }, uK: { value: RKF.k } };
    const g = new THREE.PlaneGeometry(1, 1); if (key === 'rise') g.translate(0, .5, 0); if (key === 'ring') g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 6; m.userData.noLook = true; scene.add(m); E.m = m; E.U = U;
    new THREE.TextureLoader().load('./images/fx/' + E.url + '.webp?v=' + BUILD, t => { t.colorSpace = THREE.SRGBColorSpace; U.uMap.value = t; RKF.ready++; }, undefined, () => {}); } }
function rkfOn() { return RKF.mode === 'SHEETS' && RKF.ready >= 3; }
function rkfFlash(at, size) { if (!rkfOn()) return; RKF.fl = [{ p: at.clone(), t: 0, size }]; }
function rkfTick(P, dt, k, charging) { const R = RKF.ring, S = RKF.rise, F = RKF.flash; if (!rkfOn()) { R.m.visible = S.m.visible = F.m.visible = false; return; } const sz = RKF.size, now = performance.now() / 1000;
  // the RING + the RISE while charging
  if (charging) { RKF.riseOut = -1; R.m.visible = S.m.visible = true; const a = RKT.aimS;
    R.m.position.set(P.pos.x + a.x * (.25 + .35 * k), P.pos.y + .04, P.pos.z + a.z * (.25 + .35 * k)); R.m.quaternion.setFromUnitVectors(RKF._v.set(0, 1, 0), RKF._v.clone().set(a.x * .45, 1, a.z * .45).normalize()); R.m.scale.setScalar((1.9 + .7 * k) * sz);
    R.U.uF.value = k < 1 ? Math.min(11.99, k * 12) : 12 + Math.floor(now * 12) % 4; R.U.uA.value = Math.min(1, .35 + k * 1.2);
    S.m.position.set(P.pos.x, P.pos.y, P.pos.z); S.m.quaternion.copy(camera.quaternion); RKF._v.set(0, 0, 1).applyQuaternion(camera.quaternion); S.m.rotation.set(0, Math.atan2(RKF._v.x, RKF._v.z), 0); S.m.scale.set(1.7 * sz, 2.5 * sz, 1);
    S.U.uF.value = k < 1 ? Math.min(11.99, k * 12) : 8 + Math.floor(now * 12) % 4; S.U.uA.value = Math.min(1, .3 + k); }
  else { R.m.visible = false; if (S.m.visible) { if (RKF.riseOut < 0) RKF.riseOut = 0; RKF.riseOut += dt; const u = RKF.riseOut / .28; if (u >= 1) S.m.visible = false; else { S.U.uF.value = 12 + Math.min(3.99, u * 4); S.m.position.copy(P.pos); } } }
  // the FLASH bursts
  const f = RKF.fl[0]; if (f) { f.t += dt; const u = f.t / .42; if (u >= 1) { RKF.fl.length = 0; F.m.visible = false; } else { F.m.visible = true; F.m.position.copy(f.p); F.m.quaternion.copy(camera.quaternion); F.m.scale.setScalar(f.size * sz); F.U.uF.value = Math.min(7.99, u * 8); F.U.uA.value = 1; } } else F.m.visible = false; }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const b = document.createElement('button'), l = () => b.textContent = 'ROCKET FX: ' + (RKF.mode === 'SHEETS' ? 'SHEETS (his ring / rise / flash)' : 'OLD (pulse rings + sparks)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKF.mode = RKF.mode === 'SHEETS' ? 'OLD' : 'SHEETS'; try { localStorage.setItem('santa.rkfx', RKF.mode); } catch (er) {} l(); }); row.insertBefore(b, row.firstChild); }, 0);
// (his, asked 3 times: 'there's no visual aid, there's no mechanical ... like in movies with a revolver when it clicks into place up close ... the gear has
// clicked into place before you explode') SLAM FULL CUE: NEW. It WAS firing (the 1059 clink / the synth gear click + the flash sheet) but sat under the charge's
// own rising whine and read as part of it. Now at FULL: (1) a crisp REVOLVER-CYLINDER CLICK sample (audio/fc_revolver.mp3: the advance tick, then the hard
// LOCK clack, dry and close -- tools/sfx_revolver.py), the charge whine HUSHED for SLAMCUE.hush s so it stands alone; (2) the LOCK RING: a thin bright ring
// with six notches round her waist SNAPS in (1.7x -> 1x in .07 s) and turns two notches in two ticks (the cylinder clicking round, on the sound's two
// clicks), then HOLDS there, steady, while she holds at full: the 'ready -- let go' sign; gone on the release; (3) a stronger haptic. OLD = the 1059 cue.
const SLAMCUE = { mode: (() => { try { return localStorage.getItem('santa.slamcue') === 'OLD' ? 'OLD' : 'NEW'; } catch (e) { return 'NEW'; } })(), vol: .95, hush: .45, r: .72, y: .55 };
const RKL = { g: null, t: -1, out: 0 };
function rklBuild() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.6, 2.8), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(SLAMCUE.r - .045, SLAMCUE.r, 64), m); ring.rotation.x = -Math.PI / 2; g.add(ring);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, tk = new THREE.Mesh(new THREE.BoxGeometry(.045, .015, .17), m); tk.position.set(Math.sin(a) * (SLAMCUE.r + .04), 0, Math.cos(a) * (SLAMCUE.r + .04)); tk.rotation.y = a; g.add(tk); }
  g.visible = false; g.renderOrder = 7; g.userData.noLook = true; scene.add(g); RKL.g = g; RKL.m = m; }
function rklStart() { if (!RKL.g) rklBuild(); RKL.t = 0; RKL.out = 0; RKL.g.visible = true; }
function rklTick(P, dt, on) { const g = RKL.g; if (!g || RKL.t < 0) return; if (!on) { RKL.out += dt; if (RKL.out > .1) { g.visible = false; RKL.t = -1; return; } RKL.m.opacity = .7 * (1 - RKL.out / .1); g.position.set(P.pos.x, P.pos.y + SLAMCUE.y, P.pos.z); return; }
  RKL.t += dt; const t = RKL.t, sn = Math.min(1, t / .07), e = 1 - Math.pow(1 - sn, 3);
  g.scale.setScalar(1.7 - .7 * e); g.rotation.y = (Math.min(1, t / .02) + (t >= .058 ? Math.min(1, (t - .058) / .02) : 0)) * Math.PI / 6;   /* two notch ticks (30 deg each), on the two clicks */
  g.position.set(P.pos.x, P.pos.y + SLAMCUE.y, P.pos.z); RKL.m.opacity = t < .12 ? 1 : .55 + .1 * Math.sin(t * 9); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SLAM FULL CUE: ' + (SLAMCUE.mode === 'NEW' ? 'NEW (revolver click + lock ring)' : 'OLD (clink / gear synth)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SLAMCUE.mode = SLAMCUE.mode === 'NEW' ? 'OLD' : 'NEW'; try { localStorage.setItem('santa.slamcue', SLAMCUE.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
function rktTick(dt) { const P = player; if (P.dlaunch) { P.dlT = (P.dlT || 0) + dt; if ((P.grounded && P.dlT > .1) || P.wr || P.kd || P.dlT > 5) { P.dlaunch = false; if (DL.last && !DL.last.dist) DL.last.dist = +Math.hypot(P.pos.x - DL.last.from[0], P.pos.z - DL.last.from[1]).toFixed(1); } } if (!RKT.on) { RKT.c = 0; return; } const hold = !!input.rkHold;
  if (RKT.c > 0) { /* CHARGING */ if (!P.grounded || P.kd) { RKT.c = 0; P.hrdT = 0; return; }
    if (hold) { RKT.c += dt; const k = Math.min(1, RKT.c / RKT.full); { const w = RKT.aim ? rktWish(_rkW) : _rkW.set(0, 0, 0); RKT.aimS.lerp(w, 1 - Math.exp(-10 * dt)); } /* (aim) the held direction, smoothed */ P.hrdT = RKT.c < RKT.inT ? P.hlDur - RKT.c : Math.max(P.hlRise + .01, P.hlDur - RKT.inT - .02); /* her kneel: EASED in over RKT.inT (it snapped: the hold froze it past the landing's 50 ms drop), then frozen in its hold */
      if (!RKT.settled && RKT.c >= RKT.inT * .85) { RKT.settled = true; try { const g = P.pos.clone().setY(P.pos.y + .06); for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283, sp = rand(1.6, 2.8); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(.1, .4), Math.cos(a) * sp), rand(.35, .55), .22, .8, facH(0xe8e0f0), facH(0x6a6078), false, .55, 2.6); } } catch (e) {} } /* touchdown: a soft dust ring as the knee lands */
      rkfTick(P, dt, k, true); rklTick(P, dt, !!RKT.fullFx); if (!rkfOn() && (RKT.ringT -= dt) <= 0) { RKT.ringT = .16 - .08 * k; ringFx(P.pos.clone().setY(P.pos.y + .05).addScaledVector(RKT.aimS, .25 + .35 * k), { kind: 'pulse', r: 1.6 - 1.1 * k, normal: new THREE.Vector3(0, 1, 0).addScaledVector(RKT.aimS, .45).normalize(), tint: [1.2 + k, .6 + 1.2 * k, 2.4] }); }   /* (aim) the rings slide + tilt toward it */
      if (!rkfOn() && Math.random() < .5 + k) { const a = rand(0, 6.283), r = rand(.3, .7); spark(P.pos.clone().add(new THREE.Vector3(Math.cos(a) * r, rand(0, .4), Math.sin(a) * r)), new THREE.Vector3(-Math.cos(a) * r * 2, rand(2, 4) + 4 * k, -Math.sin(a) * r * 2), rand(.25, .45), rand(.08, .14) + .06 * k, 8 + Math.floor(rand(0, 4)), [.8 + k, 1.4 + .8 * k, 2.4], { drag: 2 }); }
      if ((RKT.sndT = (RKT.sndT || 0) - dt) <= 0) { RKT.sndT = RKT.fullFx ? .2 : .14; sfxSet('powerup', (.12 + .2 * k) * (RKT.fullFx ? .55 : 1), .6 + .9 * k, .65 + .9 * k); } /* (1059) after FULL the whine settles: a steady, quieter hold tone */
      if (k >= 1 && !RKT.fullFx) { RKT.fullFx = true; RKT.fullN = (RKT.fullN || 0) + 1; try { RKT.fullAC = AC ? AC.state : 'none'; } catch (e) { RKT.fullAC = '?'; } if (rkfOn()) rkfFlash(P.pos.clone().setY(P.pos.y + 1.05), 2.6); else ringFx(P.pos.clone().setY(P.pos.y + .1), { kind: 'shock', r: 1.4, normal: new THREE.Vector3(0, 1, 0), tint: [2.4, 2.2, 1] }); if (SLAMCUE.mode === 'NEW') { if (!(typeof sfxChargeClick === 'function' && CCLK.mode === 'NEW' && sfxChargeClick()) && !sfxSet('fc_revolver', SLAMCUE.vol, .99, 1.01)) rktFull(() => sfxFullCharge(() => sfxSet('ui', .6, 1.6, 1.7))); RKT.sndT = SLAMCUE.hush; rklStart(); haptic(35); } else { rktFull(() => sfxFullCharge(() => sfxSet('ui', .6, 1.6, 1.7))); haptic(20); } shk('gun', .08); } /* (1059) the FULL-CHARGE CLINK (06) */
      return; }
    /* RELEASED */ const k = Math.min(1, RKT.c / RKT.full); RKT.c = 0; RKT.fullFx = false; if (k * RKT.full < RKT.min) { P.hrdT = Math.min(P.hrdT, P.hlRise); return; } /* a cancel EASES back up (the kneel's .3 s rise), never a pop */ P.hrdT = 0; rktLaunch(P, k, rktWish(new THREE.Vector3())); /* the left stick AT the release: held = the directional launch */ return; }
  if (hold && P.grounded && !rktBusy(P) && !(P.hrdT > 0)) { /* START: her hard-landing kneel, no landing FX */ RKT.aimS.set(0, 0, 0); RKT.c = 1e-4; RKT.ringT = 0; RKT.settled = false; const holdT = 9; P.hlInT = RKT.inT; P.hlDip = RKT.dip; P.hlHold = holdT; P.hlRise = .3; P.hlDur = P.hlInT + holdT + P.hlRise; P.hrdT = P.hlDur; P.hlK = 1; P.frollT = 0; sfxSet('mhit', .25, .55, .6); }
  if (RKT.st) rktRise(P, dt); try { rktAimSteer(P, dt); } catch (e) { P.rktSteer = false; } try { if (!(RKT.c > 0)) { rkfTick(P, dt, 0, false); rklTick(P, dt, false); } } catch (e) {} }
const RKTB = { on: (() => { try { return localStorage.getItem('santa.rktblast') !== '0'; } catch (e) { return true; } })(), r0: 1.6, r1: 1.6, dy: .35 };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SLAM LAUNCH BLAST: ' + (RKTB.on ? 'ON (the launch blows out the blocks under her)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKTB.on = !RKTB.on; try { localStorage.setItem('santa.rktblast', RKTB.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* DIRECTIONAL LAUNCH (his: "if you hold a direction with the left stick while charging and are still holding it when you release, she should launch IN THAT
   DIRECTION"; neutral = straight up as before). launchCharged(dir, k): dir = a horizontal world vector (the left stick in the camera frame, rktWish), k = the
   charge 0..1; |dir| > DL.dead launches along it at DL.ang deg over the horizon, fast enough to carry DL.range m (x (.25 + .75 k)) on the flat (GRAV, the
   fall's fallK), facing it, and her air control / air drag are held off (P.dlaunch) until she lands so the arc is the arc. The blast, the uppercut capsule,
   the full-charge click are the launch's own, unchanged. BLADES can call it. Perf: LAUNCH DIRECTIONAL ON / OFF, LAUNCH DIR ANGLE, LAUNCH DIR POWER (m). */
var DL = { on: true, ang: 45, range: 22, dead: .3, last: null };
try { const o = JSON.parse(localStorage.getItem('santa.dlaunch') || 'null'); if (o) { if (o.on != null) DL.on = !!o.on; if (o.ang >= 15 && o.ang <= 80) DL.ang = +o.ang; if (o.range >= 6 && o.range <= 45) DL.range = +o.range; } } catch (e) {}
const _rkN = new THREE.Vector3(), _rkLT = new THREE.Vector3(), _rkP = new THREE.Vector3();
function rktNormal(P, out) { out.set(0, 1, 0); try { const onS = P.sk ? !!P.sk.gnd : !!P.grounded; if (!onS || typeof skGrad !== 'function') return out;
    if (P.sk && typeof bladeN === 'function') bladeN(P.pos, out); else { _rkP.copy(P.pos); out.copy(skGrad(_rkP.x, _rkP.y + .05, _rkP.z)).negate(); }
    if (!(out.lengthSq() > .25) || !isFinite(out.x + out.y + out.z)) return out.set(0, 1, 0); return out.normalize(); } catch (e) { return out.set(0, 1, 0); } }
function launchCharged(dir, k) { rktLaunch(player, clamp(k, 0, 1), dir || null); }
function rktLaunch(P, k, dir) { RKT.hits = 0; RKT.blocks = 0; const full = k >= RKT.fullAt, v = RKT.vMin + (RKT.vMax - RKT.vMin) * Math.pow(k, 1.3);
  /* (1874, Colin: "on a wall he launched straight up the wall") OFF THE SURFACE: the launch is along the surface NORMAL at her feet (skates: the bowl / zone SDF's,
     05z bladeN; on foot: the same field's under her soles; nothing there = world up) -- off a wall away from it, off the ceiling down, on the vert along its
     local normal. A stick-held launch keeps its angle, measured from that surface instead of the horizon. On the flat N = up: exactly as before. */
  const N = rktNormal(P, _rkN); RKT.lastN = N.toArray().map(x => +x.toFixed(3));
  P.grounded = false; { const vn = P.vel.dot(N); P.vel.addScaledVector(N, -vn).multiplyScalar(.2).addScaledVector(N, v); }   /* her speed along the surface x .2, then v straight off it */ P.jumps = Math.max(P.jumps || 0, 1); P.air = .01; P.jumpSide = 'R'; P.jumpAt = performance.now(); /* (997, his: "after the rocket I can't use my jetpack or my jet feet"): the jets answer a press that began in the air AFTER player.jumpAt on the jump's stick (06 jetHeldNow / hoverPad) -- the launch never set them (a blast does, 03 groundFx), so every press was 'from before the jump'. Now the launch IS the jump: the right thumb (the one that charged), jumpAt = now */
  try { heroLand(P, .4 + .6 * k); } catch (e) {} /* the crack decal + hit-stop + camera dip of the high landing */
  try { groundFx(P.pos, 'land', .8 + .7 * k, 2.4 + 2.2 * k); } catch (e) {}
  /* (his, Dec 9: 'I wanted the charge attack to break the blocks under me when I launch ... I'm on a platform made of blocks and they didn't break') SLAM LAUNCH
     BLAST: the launch is an EXPLOSION at her feet -- 03 explode() (the grenade path: cells carved + collapse + debris, the freighter cargo, props, barrels, enemies
     in reach), centred RKTB.dy under her soles, radius RKTB.r0 + RKTB.r1 x charge (full ~3.2 m), with launch 0 (it never pushes HER: the rocket launch does).
     Perf PLAYER & MOVES: SLAM LAUNCH BLAST ON / OFF. */
  if (RKTB.on) { try { const R = RKTB.r0 + RKTB.r1 * k; RKTB.cells0 = typeof cells !== 'undefined' ? cells.size : 0; explode(P.pos.clone().setY(P.pos.y - RKTB.dy), R, .55 + .55 * k, 0, false, 'boom'); RKTB.last = { R: +R.toFixed(2), carved: RKTB.cells0 - (typeof cells !== 'undefined' ? cells.size : 0) }; } catch (e) { RKTB.err = String(e); } }
  ringFx(P.pos.clone().setY(P.pos.y + .08), { kind: 'shock', r: 1.6 + 2.2 * k, normal: new THREE.Vector3(0, 1, 0), tint: [2.2, 1.6, .8] });
  const g = P.pos.clone().setY(P.pos.y + .1); for (let q = 0; q < 16 + 18 * k; q++) { const a = q / (16 + 18 * k) * 6.283, sp = rand(5, 9) * (1 + k * .6); puff(g, new THREE.Vector3(Math.sin(a) * sp, rand(0, .5), Math.cos(a) * sp), rand(.3, .5), .3, 1 + k * .8, facH(0xfff0e0), facH(0x806a5a), true, .85, 2.4); }
  shk('boost', .2 + .35 * k); sfxThud(); sfxSet('land', .9, .55, .62); sfxSet('whoosh', .6, .7, .8); if (full) sfxSet('boom', .7, .8, .9); haptic(full ? 40 : 20);
  if (DL.on && dir && Math.hypot(dir.x, dir.z) > DL.dead) { const A = DL.ang * Math.PI / 180, R = DL.range * (.25 + .75 * k), g = GRAV * (typeof gravMul === 'function' ? gravMul(1) : 1), fk = 1 + 1 / Math.sqrt(MV.fallK || 1),
      sp = Math.sqrt(R * g / (Math.sin(A) * Math.cos(A) * fk)), h = Math.hypot(dir.x, dir.z), ux = dir.x / h, uz = dir.z / h;
    { const t = _rkLT.set(ux, 0, uz).addScaledVector(N, -(ux * N.x + uz * N.z)); if (t.lengthSq() < 1e-4) t.set(ux, 0, uz); t.normalize(); P.vel.copy(t).multiplyScalar(sp * Math.cos(A)).addScaledVector(N, sp * Math.sin(A)); }   /* (1874) the stick's direction laid onto the surface, the climb off it */ P.yaw = Math.atan2(ux, uz); P.dlaunch = true; P.dlT = 0; DL.last = { k: +k.toFixed(2), sp: +sp.toFixed(1), R: +R.toFixed(1), from: [+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)], dir: [+ux.toFixed(2), +uz.toFixed(2)] }; RKT.aimLast = null; }
  else if (RKT.aim && RKT.aimS.lengthSq() > .04) { const a = RKT.aimS; P.vel.x += a.x * v * RKT.lean; P.vel.z += a.z * v * RKT.lean; RKT.aimLast = [+a.x.toFixed(2), +a.z.toFixed(2)]; } else RKT.aimLast = null;   /* (aim) the lean: up + a push toward the held direction */
  if (P.sk) { P.sk.v.copy(P.vel); P.sk.gnd = false; P.sk.air = 0; P.sk.drift = 0; P.sk.bqG = true; P.pos.addScaledVector(N, .05); if (P.dlaunch) P.sk.H.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); } /* (1629) ON BLADES: the skate controller owns her velocity -- hand it the FINAL launch (after the directional set), facing it */
  rkfFlash(P.pos.clone().setY(P.pos.y + .35), 2.2 + 1.6 * k); /* (FX sheets) the launch burst */
  RKT.turned = 0; RKT.st = { t: 0, k, full, kicks: 0, lastY: P.pos.y }; rktRise(P, 1 / 60); /* cut + hit at once, at launch */ RKT.last = { k: +k.toFixed(2), v: +v.toFixed(1), full }; }
/* (978, his: "if I do it under an enemy, it doesn't launch up and kill the enemy ... it's not really working" + "an UPPERCUT like Captain Falcon's"):
   970 only hit at k >= .92, only for .55 s, at 5 points round her head, through bulletHit (no sweep: at 27 m/s she skipped a target in one frame).
   NOW every launch (partial too, damage by k) carries a HIT CAPSULE: her vertical axis, radius RKT.hitR, from LAST frame's hips to THIS frame's fist
   (her raised fist, RKT.reach over her feet, + its travel this frame) -- swept, so nothing is tunnelled. It hits:
     - every body in `golems` (that list also carries the wasps', robots' and mechs' bodies): each once per launch, RKT.dmg x (.35 + .65 k) through
       hurtGolem (their own deathFx / shatter), and a JUGGLE POP -- launched UP with her (vel.y) where the body moves (smashLaunch's rule: not robots / kasas);
     - kasa rocks (kasaHurt), the hive (hiveAt / hiveHurt), props (hurtProp), barrels (lit), the crane (craneHurt);
     - BLOCKS: every cell inside the capsule (+ RKT.blockR) is smashed out (debris, collapse, markHit) -- she goes up THROUGH a brick ceiling;
     - EMP missiles near her path are knocked out (mslBoom).
   An enemy hit = she KICKS OFF it (vel.y back up to RKT.kick, jumps restored), the HIT sprite (09b smash hit3) + a shock ring + hit-stop.
   The capsule stays live for the rise (RKT.dur x (.5 + .5 k) + .3 s, while she's still going up) */
function rktRise(P, dt) { const S = RKT.st; S.t += dt; if ((P.grounded && S.t > .1) || S.t > 3) { RKT.st = null; return; }
  S.on = S.t < RKT.dur * (.5 + .5 * S.k) + .3 && P.vel.y > -1; if (!S.on) return;
  const up = RKT.dir, y0 = (S.lastY ?? P.pos.y) + .3, y1 = P.pos.y + RKT.reach + Math.max(0, P.vel.y) * Math.max(dt, .016) * 2.5; /* ahead of her by 2.5 frames of travel: the ceiling is gone BEFORE her own collision meets it */ S.lastY = P.pos.y; const x = P.pos.x, z = P.pos.z, R = RKT.hitR, dmg = RKT.dmg * (.35 + .65 * S.k);
  S.hit = S.hit || new Set(); let kick = null, nb = 0;
  /* the uppercut's rising crescents + a flame under her */ if ((S.sprT = (S.sprT || 0) - dt) <= 0) { S.sprT = .07; try { smashSheet(smSwipe(), new THREE.Vector3(x, y1 - .2, z), { dir: up.clone(), mode: 'bill', size: 1.2 + .9 * S.k, flip: (S.flipN = (S.flipN || 0) + 1) % 2 === 0 }); } catch (e) {} }
  for (let q = 0; q < 2 + 2 * S.k; q++) spark(P.pos.clone().add(new THREE.Vector3(rand(-.15, .15), rand(-.1, .2), rand(-.15, .15))), new THREE.Vector3(rand(-1, 1), -rand(6, 10), rand(-1, 1)), rand(.2, .35), rand(.12, .22), 8 + Math.floor(rand(0, 4)), cosC('melee', [2.4, 1.3, .5]), { drag: 2 });
  /* HEROES (Colin): a bot / another player in the column, once per launch (12 heroHurt) */ if (typeof heroBodies === 'function') for (const H of heroBodies()) { if (S.hit.has(H.ref) || Math.hypot(H.p.x - x, H.p.z - z) > R + .5 || H.p.y + 1.8 < y0 || H.p.y > y1) continue; S.hit.add(H.ref); heroHurt(H, Math.max(2, Math.round(RKT.dmg * (.6 + .6 * S.k))), up.clone(), 'melee', Math.max(P.vel.y, 8) * .85); kick = new THREE.Vector3(x, H.p.y + .9, z); RKT.hits = (RKT.hits || 0) + 1; }
  /* BODIES */ for (const G of golems) { if (!G.alive || G.drop > 0 || S.hit.has(G)) continue; const gp = G.c || G.pos, gr = (G.r || .6), gh = (G.h || 1.8);
    if (Math.hypot(gp.x - x, gp.z - z) > R + gr) continue; const gy0 = (G.c ? gp.y - gh * .5 : gp.y), gy1 = gy0 + gh; if (gy1 < y0 || gy0 > y1) continue;
    S.hit.add(G); const at = new THREE.Vector3(x, clamp(gy0 + gh * .5, y0, y1), z); hurtGolem(G, dmg, up.clone().multiplyScalar(4 + 6 * S.k), at); try { enemyHitFx(G, dmg, up.clone(), at, !G.alive); } catch (e) {}
    if (G.alive && G.vel && !G.robot && !G.kasa) G.vel.y = Math.max(G.vel.y || 0, Math.max(P.vel.y, 8) * .85); /* the juggle pop */
    kick = at; RKT.hits = (RKT.hits || 0) + 1; }
  for (const K of (typeof kasas !== 'undefined' ? kasas : [])) { if (!K.alive || S.hit.has(K)) continue; for (const Rk of K.rocks) { if (!Rk.alive) continue; const rp = Rk.m.getWorldPosition(new THREE.Vector3()); if (Math.hypot(rp.x - x, rp.z - z) < R + .45 && rp.y > y0 - .45 && rp.y < y1 + .45) { S.hit.add(K); kasaHurt(K, dmg, up.clone(), rp); kick = rp; RKT.hits = (RKT.hits || 0) + 1; break; } } }
  for (let yy = y0; yy <= y1 + .01; yy += .35) { const p = new THREE.Vector3(x, Math.min(yy, y1), z);
    try { const HV = hiveAt(p, R); if (HV && !S.hit.has(HV)) { S.hit.add(HV); hiveHurt(HV, 3, p.clone()); kick = p.clone(); } } catch (e) {}
    try { const PR = propAt(p, R); if (PR && !S.hit.has(PR)) { S.hit.add(PR); hurtProp(PR, 3, up.clone(), p.clone()); } } catch (e) {}
    try { const CC = craneAt(p, R); if (CC && !S.hit.has(CC)) { S.hit.add(CC); craneHurt(CC, CR.melee, p.clone()); kick = p.clone(); } } catch (e) {} }
  for (const b of barrels) if (b.alive && b.fuse < 0 && Math.hypot(b.pos.x - x, b.pos.z - z) < R + .5 && b.pos.y < y1 && b.pos.y + 1.2 > y0) b.fuse = .3;
  /* BLOCKS: through the ceiling */ { const Rb = R + RKT.blockR, touched = new Set(); for (let i = Math.floor((x - Rb) / CELL); i <= Math.floor((x + Rb) / CELL); i++) for (let j = Math.max(0, Math.floor(y0 / CELL)); j <= Math.floor((y1 + .3) / CELL); j++) for (let k = Math.floor((z - Rb) / CELL); k <= Math.floor((z + Rb) / CELL); k++) {
      const cl = cells.get(key(i, j, k)); if (!cl) continue; const cx = (i + .5) * CELL, cz = (k + .5) * CELL; if (Math.hypot(cx - x, cz - z) > Rb + CELL * .5) continue;
      touched.add(cl.sid); for (let q = 0; q < 2; q++) spawnDebris(cx, (j + .5) * CELL, cz, rand(-3, 3), rand(4, 9), rand(-3, 3), cl.color, CELL * rand(.25, .5), rand(2, 4), 10, cl.fam); try { lootCell(cl, cx, (j + .5) * CELL, cz); } catch (e) {} removeCell(cl); nb++; }
    if (touched.size) { collapse(touched); markHit(touched); cellsDirty(); shk('misc', .16); sfxSet('stone', .55, .9, 1.05); RKT.blocks = (RKT.blocks || 0) + nb; P.vel.y = Math.max(P.vel.y * .97, RKT.vMin); } }
  try { if (typeof missiles !== 'undefined') for (let i = missiles.length - 1; i >= 0; i--) { const M = missiles[i], mp = M.m && M.m.position; if (mp && Math.hypot(mp.x - x, mp.z - z) < RKT.mslR && mp.y > y0 - 1 && mp.y < y1 + 1.5) { mslBoom(M, i, 'rocket'); RKT.msl = (RKT.msl || 0) + 1; } } } catch (e) {}
  if (kick) { S.kicks = (S.kicks || 0) + 1; if (S.kicks <= 3) { P.vel.y = Math.max(P.vel.y, RKT.kick * (.6 + .4 * S.k)); P.jumps = 0; }
    try { smashSheet(smHit(), kick.clone(), { size: 1.6 + .6 * S.k }); } catch (e) {} ringFx(kick.clone(), { kind: 'impact', r: .9, tint: cosC('melee', [2.4, 1.8, .6]) }); sfxSet('mhit', .75, .85, 1); shk('melee', .25); try { HST.t = Math.max(HST.t, .05 + .04 * S.k); } catch (e) {} } }
/* THE UPPERCUT POSE (every hero, after the mixer: 10_update calls it after the arm IK): while the capsule is live, the RIGHT fist drives straight up overhead
   (two-bone IK: the hand over the shoulder at RKT.armUp of the arm's length, a touch forward), the LEFT arm tucks to the chest, and her body twists a spiral
   (yaw RKT.spin turns over the rise). Eased in over .08 s and out as the rise ends */
function rktPose(dt) { const P = player, S = RKT.st; RKT.pk = damp(RKT.pk || 0, S && S.on ? 1 : 0, S && S.on ? 30 : 8, dt); const k = RKT.pk; if (k < .01 || !model || !B.RightArm || !B.RightForeArm || !B.RightHand) return;
  if (S && S.on) P.yaw += RKT.spin * 6.2832 * dt / Math.max(.2, RKT.dur);
  model.updateMatrixWorld(true); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), sh = B.RightArm.getWorldPosition(new THREE.Vector3()), el = B.RightForeArm.getWorldPosition(new THREE.Vector3()), ha = B.RightHand.getWorldPosition(new THREE.Vector3());
  const L = sh.distanceTo(el) + el.distanceTo(ha), q0 = B.RightArm.quaternion.clone(), q1 = B.RightForeArm.quaternion.clone();
  ik2(B.RightArm, B.RightForeArm, B.RightHand, sh.clone().add(new THREE.Vector3(fx * .12, L * RKT.armUp, fz * .12)), new THREE.Vector3(-fz, 0, fx).multiplyScalar(.5).add(new THREE.Vector3(-fx, 0, -fz)));
  B.RightArm.quaternion.copy(q0.slerp(B.RightArm.quaternion, k)); B.RightForeArm.quaternion.copy(q1.slerp(B.RightForeArm.quaternion, k)); B.RightArm.updateMatrixWorld(true);
  if (B.LeftArm && B.LeftForeArm && B.LeftHand) { const ls = B.LeftArm.getWorldPosition(new THREE.Vector3()), p0 = B.LeftArm.quaternion.clone(), p1 = B.LeftForeArm.quaternion.clone();
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, ls.clone().add(new THREE.Vector3(fx * .22 - fz * -.12, -.16, fz * .22 + fx * -.12)), new THREE.Vector3(fz, -1, -fx));
    B.LeftArm.quaternion.copy(p0.slerp(B.LeftArm.quaternion, k)); B.LeftForeArm.quaternion.copy(p1.slerp(B.LeftForeArm.quaternion, k)); B.LeftArm.updateMatrixWorld(true); } }
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return;
  { const b = document.createElement('button'), l = () => b.textContent = 'ROCKET AIM (left stick leans + curves it): ' + (RKT.aim ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKT.aim = !RKT.aim; try { localStorage.setItem('santa.rkt.aim', RKT.aim ? '1' : '0'); } catch (er) {} l(); }); row.insertBefore(b, row.firstChild); }
  { const b = document.createElement('button'), l = () => b.textContent = 'RISING ROCKET: ' + (RKT.on ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RKT.on = !RKT.on; try { localStorage.setItem('santa.rkt.on', RKT.on ? '1' : '0'); } catch (er) {} l(); }); row.insertBefore(b, row.firstChild); }
  for (const [lab, key, lo, hi, st] of [['ROCKET CHARGE s', 'full', .3, 2, .05], ['ROCKET MIN SPEED', 'vMin', 2, 20, .5], ['ROCKET MAX SPEED', 'vMax', 10, 45, 1], ['ROCKET TIME s', 'dur', .2, 1.5, .05], ['ROCKET DAMAGE', 'dmg', 1, 10, 1], ['ROCKET HIT RADIUS', 'hitR', .2, 1.2, .05], ['ROCKET AIM LEAN', 'lean', .05, 1, .05], ['ROCKET CURVE rad/s', 'curve', .1, 4, .1]]) {
    const L = document.createElement('label'); L.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font:700 11px system-ui;color:#fff;padding:4px 6px';
    const t = document.createElement('span'), r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = st; r.value = RKT[key]; r.style.width = '90px'; const lt = () => t.textContent = lab + ' ' + RKT[key]; lt();
    for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    r.addEventListener('input', () => { RKT[key] = +r.value; lt(); try { localStorage.setItem('santa.rkt.' + key, r.value); } catch (e) {} }); L.append(t, r); row.insertBefore(L, row.firstChild); }
  if (window.JAX) { window.JAX.RKT = RKT; window.JAX.rktTest = { /* (978) the hit test rig: a body / a wasp right over her, a brick ceiling */
    golem: (dy = 2.2) => { const P = player, G = addGolem(P.pos.x, P.pos.z, 0); if (G) { G.pos.y = P.pos.y + dy; if (G.vel) G.vel.set(0, 0, 0); } return G; },
    wasp: (dy = 3) => { const P = player, W = spawnWasp(P.pos.x, P.pos.z); if (W && W.root) { W.root.position.set(P.pos.x, P.pos.y + dy, P.pos.z); W.alt = dy; } return W; },
    ceiling: (h = 3, n = 2) => { const P = player, i0 = Math.floor(P.pos.x / CELL), k0 = Math.floor(P.pos.z / CELL), j = Math.floor((P.pos.y + h) / CELL), sid = 'rktTest' + Date.now(); ANCHSID.add(sid); let c = 0;
      for (let i = i0 - n; i <= i0 + n; i++) for (let k = k0 - n; k <= k0 + n; k++) { addCell(i, j, k, 0x8a6a5a, sid); c++; } cellsDirty(); return { j, c }; },
    cellsAbove: (h0 = 0, h1 = 6) => { const P = player, i0 = Math.floor(P.pos.x / CELL), k0 = Math.floor(P.pos.z / CELL); let c = 0; for (let j = Math.floor((P.pos.y + h0) / CELL); j <= Math.floor((P.pos.y + h1) / CELL); j++) for (let i = i0 - 2; i <= i0 + 2; i++) for (let k = k0 - 2; k <= k0 + 2; k++) if (cells.get(key(i, j, k))) c++; return c; } }; } }, 0);

setTimeout(() => { if (window.JAX) window.JAX.rkt = { RKT, RKF, SLAMCUE, RKL, RKTB }; }, 0);   /* (debug) the rising rocket's charge state */

setTimeout(() => { if (typeof perfRow !== 'function') return; const sv = () => { try { localStorage.setItem('santa.dlaunch', JSON.stringify({ on: DL.on, ang: DL.ang, range: DL.range })); } catch (e) {} };
  const b = document.createElement('button'), l = () => b.textContent = 'LAUNCH DIRECTIONAL (left stick at release): ' + (DL.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DL.on = !DL.on; sv(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('LAUNCH DIR ANGLE (deg over the horizon)', () => DL.ang, x => { DL.ang = x; sv(); }, 5, 15, 80, x => (+x).toFixed(0) + ' deg');
    perfStep('LAUNCH DIR POWER (full-charge distance, m)', () => DL.range, x => { DL.range = x; sv(); }, 1, 6, 45, x => (+x).toFixed(0) + ' m'); }
  if (window.JAX) { window.JAX.DL = DL; window.JAX.launchCharged = launchCharged; } }, 0);
