// ================================================================ THE SEWERS (sandbox ?sb=sewer; his, Dec 9: "start developing the sewer pathways, the
// underground ... in sandbox first, get that feeling correct: the camera, the lighting, the environment ... then start putting manholes in the actual world";
// Dec 8: verticality DOWNWARD -- break a square manhole in the street, drop into a tall ARCHED sewer; darker, so cool lighting + her head lamps matter;
// running water in channels; go down in one place, pop up somewhere else; the VIBE: a little hole leads to a hidden world -- arches, very cool lighting, and
// HOMEY, as if someone lives there: warm local lights in the dark. Last time the drop was too shallow and the camera only looked DOWN: so the drop is deep,
// the space BIG enough for a normal third-person camera, and the exits are marked on the floor / walls under the hole (an aimed jump pad), not ladders).
// ONE SECTION, authored under the open street south of the spawn (x 0, z -84 .. -176), built on the underground's real systems (01b: holes in the street
// the ground + road shaders cut, air boxes solidAt / bullets / line of sight read, the floor of last resort), its own pieces:
//   ENTRY     a breakable manhole PLUG (one course of the block kit, yellow rim, dark grate) over a 3 m hole -> a 6 x 6 m shaft room, floor 13 m down
//   TUNNEL    64 m of ARCH, 10 m wide, 10.5 m to the crown: beveled stone panels in a running bond, voussoir RIBS every 8 m with a thin neon line, walkways
//             of beveled tiles both sides, a WATER CHANNEL down the middle (its own flowing shader, the lamps glinting in it), pipes, bulkhead lamps
//   JUNCTION  a 22 x 22 m chamber, the channel ending in a basin: the LIVED-IN POCKET -- rug, couch, table, shelves, a floor lamp, a heater coil, string
//             lights, a shack with a lit door, plants, crates -- and the bigger thing down here: a CRYSTAL in a cradle whose cables feed their lights.
//             The way out: an aimed pad under a second hole (chevrons on the floor + up the wall) -> back up on the street 80 m from where she went in
// LIGHT: below the street the sun / fill / sky light fade almost out and the fog goes to a dark violet (sewLight, after the time of day), so the place is
// lit by its LAMPS -- every sewer surface adds the 12 lamps nearest the camera in its own shader (uniforms only: no scene lights, no recompiles), the
// hero by the 2 nearest through the shared night-light pool (05 NLIGHTS) -- and by her own head lamps (09 gunSpot). Day or night it is one look.
// THE CAMERA (sewCam, after the chase cam): behind her on the camera's own heading at a normal third-person distance, tested against the sewer's own
// interior (arch profile, rooms, shafts): where it would leave the space it is PULLED IN and LOWERED (under an arch it comes in low, never up into the
// crown looking down); eased, and handed back to the chase cam above the street.
// Budget: 6 draws (stone panels / floor blocks / trim: 3 instanced, the props + the glow: 2 merged, the water: 1) + 2 kit pads; drawn only when the camera
// is below the street or near a hole; every program compiled at build (renderer.compile). Perf LOOK: SEWER LAMPS / SEWER DARK / SEWER CAM.
var SEW = { on: /[?&]sb=sewer\b/.test(location.search), built: false, placed: false, k: 0, ck: 0, Z0: -84, W: 5, FL: -13, CHF: -13.8, WS: -13.32, SP: -7.5, R: 5,
  roomU: 6, tunU: 70, chU: 92, chW: 11, chC: -2.5, roomC: -1.5, lamps: [], g: null, fallT: 9, pads: [], tris: 0, draws: 0, nudge: 0,
  lampsOn: true, darkOn: true, camOn: true, fogC: new THREE.Color(0x0d0a14) };
for (const [k, d] of [['lampsOn', 'santa.sewlamps'], ['darkOn', 'santa.sewdark'], ['camOn', 'santa.sewcam']]) try { if (localStorage.getItem(d) === '0') SEW[k] = false; } catch (e) {}
if (SEW.on) { UG.on = true; UG.p = 0; UG.floor = -15.5; UG.any = true; }   /* the underground's questions answer for the sewer (no city tunnel runs in this sandbox) */
const sewZ = u => SEW.Z0 - u;   // the section runs toward -z: u metres along it
// ---- its interior, for the camera (m = a margin kept from every surface)
function sewIn(x, y, z, m = 0) { const u = SEW.Z0 - z;
  if (y < 1.5) { // the two hole columns (up through the ceiling mass)
    if (Math.abs(x) < 1.5 - m && u > 1.5 + m && u < 4.5 - m && y > SEW.roomC - 1) return true;
    if (x > -7.5 + m && x < -4.5 - m && u > 84.5 + m && u < 87.5 - m && y > SEW.chC - 1) return true; }
  if (u < m || u > SEW.chU - m || y < SEW.CHF + m * .3) return false;
  if (u < SEW.roomU) return Math.abs(x) < 3 - m && y < SEW.roomC - m;
  if (u < SEW.tunU) { if (Math.abs(x) > SEW.W - m) return false; if (y <= SEW.SP) return true; return Math.hypot(x, y - SEW.SP) < SEW.R - m; }
  return Math.abs(x) < SEW.chW - m && y < SEW.chC - m; }
// ---- the shader patch: the nearest lamps added as light on every sewer surface (world position + normal in, warm pools out), + a faint cool floor of light
const SEWU = { uSL: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, -999, 0, 1)) }, uSC: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) },
  uSA: { value: new THREE.Vector3(.018, .015, .028) }, uT: { value: 0 } };
function sewPatch(mat) { mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSL: SEWU.uSL, uSC: SEWU.uSC, uSA: SEWU.uSA });
    sh.vertexShader = 'varying vec3 vSW, vSN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 sewP = vec4(transformed, 1.); vec3 sewN = objectNormal;
      #ifdef USE_INSTANCING
        sewP = instanceMatrix * sewP; sewN = mat3(instanceMatrix) * sewN;
      #endif
      sewP = modelMatrix * sewP; vSW = sewP.xyz; vSN = normalize(mat3(modelMatrix) * sewN);`);
    sh.fragmentShader = 'uniform vec4 uSL[12]; uniform vec3 uSC[12]; uniform vec3 uSA; varying vec3 vSW, vSN;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 sl = uSA, n = normalize(vSN); if (!gl_FrontFacing) n = -n;
        for (int i = 0; i < 12; i++) { vec3 d = uSL[i].xyz - vSW; float dd = length(d), a = clamp(1. - dd / uSL[i].w, 0., 1.); a *= a; sl += uSC[i] * a * (.3 + .7 * max(dot(n, d / max(dd, 1e-3)), 0.)); }
        totalEmissiveRadiance += diffuseColor.rgb * sl; }`); };
  mat.customProgramCacheKey = () => 'sewer1'; return mat; }
const SEWM = { stone: sewPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88, metalness: .04 })),
  floor: sewPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: .08 })),
  trim: sewPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .45, metalness: .55 })),
  prop: sewPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .78, metalness: .05 })),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  water: new THREE.ShaderMaterial({ uniforms: { uSL: SEWU.uSL, uSC: SEWU.uSC, uT: SEWU.uT }, fog: false,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec4 uSL[12]; uniform vec3 uSC[12]; uniform float uT; varying vec3 vW;
      void main() { float r = .5 + .5 * sin(vW.z * 7.3 + uT * 5.2 + sin(vW.x * 4.1 - uT * 1.3) * 1.1), r2 = .5 + .5 * sin(vW.z * 13.1 + uT * 7.7 - vW.x * 3.3);   // fine ripples running along the channel
        r = r * r2;
        vec3 c = vec3(.006, .022, .026) + vec3(.01, .035, .036) * r;
        for (int i = 0; i < 12; i++) { vec3 d = uSL[i].xyz - vW; float h = max(d.y, .5), dx = length(d.xz) / h; c += uSC[i] * exp(-dx * dx * 3.) * (.06 + .4 * r) * clamp(1. - length(d) / (uSL[i].w * 1.6), 0., 1.); }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }) };
// ---- builders: instanced beveled blocks (one base each; per-instance colour), merged props (vertex colours) + glow
const _swM = new THREE.Matrix4(), _swQ = new THREE.Quaternion(), _swE = new THREE.Euler(), _swP = new THREE.Vector3(), _swS = new THREE.Vector3(), _swC = new THREE.Color();
function sewInst(geo, mat, list) { const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach(([x, y, z, rx, ry, rz, sx, sy, sz, col], i) => { _swE.set(rx, ry, rz); m.setMatrixAt(i, _swM.compose(_swP.set(x, y, z), _swQ.setFromEuler(_swE), _swS.set(sx, sy, sz))); m.setColorAt(i, _swC.setHex(col)); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.noLook = true;
  SEW.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * list.length; SEW.draws++; return m; }
function sewGeo(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, mul = 1) { const q = (g.index ? g.toNonIndexed() : g.clone());
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
  _swE.set(rx, ry, rz); q.applyMatrix4(_swM.compose(_swP.set(x, y, z), _swQ.setFromEuler(_swE), _swS.set(sx, sy, sz)));
  const c = new THREE.Color(col).multiplyScalar(mul), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; }
// ---- THE BUILD (once, the first frame in play)
function sewBuild() { if (SEW.built) return; SEW.built = true; const G = SEW.g = new THREE.Group(); G.name = 'sewer'; scene.add(G);
  const W = SEW.W, FL = SEW.FL, SP = SEW.SP, R = SEW.R, arcL = Math.PI * R, wallH = SP - FL, Ltot = wallH * 2 + arcL;
  const ST = [], AIR = [], panels = [], blocks = [], trim = [], props = [], glow = [];
  const rnd = (() => { let a = 9157; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const B = (x0, x1, y0, y1, u0, u1, surf = 'concrete') => { const st = { min: new THREE.Vector3(x0, y0, sewZ(u1)), max: new THREE.Vector3(x1, y1, sewZ(u0)), m: null, ug: 1, sew: 1, surf }; STATIC.push(st); ST.push(st); };
  const A = (x0, x1, y0, y1, u0, u1) => AIR.push({ b: [x0, y0, sewZ(u1), x1, y1, sewZ(u0)], ch: null, keep: 1 });
  const stoneC = () => { const r = rnd(); return r < .06 ? 0x3d4a44 : r < .1 ? 0x5a3f52 : [0x534c5e, 0x4b4556, 0x5b5363, 0x463f4f][Math.floor(rnd() * 4)]; };
  const lamp = (x, y, u, col, rad, I, fl = 0) => { const c = new THREE.Color(col); SEW.lamps.push({ p: new THREE.Vector3(x, y, sewZ(u)), c: [c.r * I, c.g * I, c.b * I], r: rad, fl, ph: rnd() * 9, hex: col }); };
  const box = (L, col, x, y, u, sx, sy, sz, ry = 0, mul = 1, rx = 0, rz = 0) => L.push(sewGeo(new THREE.BoxGeometry(1, 1, 1), col, x, y, sewZ(u), rx, ry, rz, sx, sy, sz, mul));
  const bev = (L, col, x, y, u, sx, sy, sz, ry = 0, c = .06, rx = 0, rz = 0) => L.push(sewGeo(cbox(sx, sy, sz, c), col, x, y, sewZ(u), rx, ry, rz, 1, 1, 1));
  // ---- COLLISION + AIR
  // the entry room (u 0-6, x +-3, ceiling slab -1.5..0 cut round the hole)
  B(-3, 3, -14, FL, 0, 6); B(-4, -3, -14, 0, 0, 6); B(3, 4, -14, 0, 0, 6); B(-4, 4, -14, 0, -1, 0);
  B(-3, 3, SEW.roomC, 0, 0, 1.5); B(-3, 3, SEW.roomC, 0, 4.5, 6); B(-3, -1.5, SEW.roomC, 0, 1.5, 4.5); B(1.5, 3, SEW.roomC, 0, 1.5, 4.5);
  B(-W - 1, -3, -14, 0, 5, 6); B(3, W + 1, -14, 0, 5, 6);   // the tunnel's end face either side of the room
  A(-3, 3, SEW.CHF - .5, SEW.roomC, 0, 6); A(-1.5, 1.5, SEW.roomC - .01, .01, 1.5, 4.5);
  // the tunnel (u 6-70): walkways, the channel, walls, the arch as stepped bands, the mass to the street
  B(-W, -2, -14, FL, 6, 70); B(2, W, -14, FL, 6, 70); B(-2, 2, -14.6, SEW.CHF, 6, 70, 'water');
  B(-W - 1, -W, -14, 0, 6, 70); B(W, W + 1, -14, 0, 6, 70);
  for (let i = 0; i < 5; i++) { const y0 = SP + i, hw = Math.sqrt(Math.max(0, R * R - (i + 1) * (i + 1))); B(-W, -hw, y0, y0 + 1, 6, 70); B(hw, W, y0, y0 + 1, 6, 70); }
  B(-W, W, SP + R, 0, 6, 70);
  A(-W, W, SEW.CHF - .5, SP + R, 6, 70);
  // the junction chamber (u 70-92, x +-11, ceiling -2.5 cut round the exit hole), the channel ending in a basin (x +-3, u 70-78)
  const cw = SEW.chW, cc = SEW.chC;
  B(-cw, -3, -14, FL, 70, 92); B(3, cw, -14, FL, 70, 92); B(-3, 3, -14, FL, 78, 92); B(-3, 3, -14.6, SEW.CHF, 70, 78, 'water');
  B(-cw - 1, -cw, -14, 0, 70, 92); B(cw, cw + 1, -14, 0, 70, 92); B(-cw - 1, cw + 1, -14, 0, 92, 93);
  B(-cw, -W, -14, 0, 69.5, 70); B(W, cw, -14, 0, 69.5, 70);
  B(-cw, cw, cc, 0, 70, 84.5); B(-cw, cw, cc, 0, 87.5, 92); B(-cw, -7.5, cc, 0, 84.5, 87.5); B(-4.5, cw, cc, 0, 84.5, 87.5);
  A(-cw, cw, SEW.CHF - .5, cc, 70, 92); A(-7.5, -4.5, cc - .01, .01, 84.5, 87.5);
  for (const [px, pu] of [[7, 76], [-8.5, 79], [7.2, 89.5]]) B(px - .8, px + .8, FL, cc, pu - .8, pu + .8);   // the pillars
  UG.air.push(...AIR);
  UG.holes.push({ x0: -1.5, z0: sewZ(4.5), x1: 1.5, z1: sewZ(1.5), x: 0, z: sewZ(3), ch: null, keep: 1 }, { x0: -7.5, z0: sewZ(87.5), x1: -4.5, z1: sewZ(84.5), x: -6, z: sewZ(86), ch: null, keep: 1 });
  // ---- THE PLUG over the entry hole: one course of the block kit at j 0 (held in place: a hit takes a block), a yellow rim round a dark grate
  { const sid = nextSid++; ANCHSID.add(sid); const I0 = Math.round(-1.5 / CELL), I1 = Math.round(1.5 / CELL), K0 = Math.round(sewZ(4.5) / CELL), K1 = Math.round(sewZ(1.5) / CELL);
    for (let i = I0; i < I1; i++) for (let k = K0; k < K1; k++) { const rim = i === I0 || k === K0 || i === I1 - 1 || k === K1 - 1, fam = rim ? 'pj3' : 'pj7'; addCell(i, 0, k, FAMCOL[fam] ?? 0x56525e, sid, fam); }
    cellsDirty(); }
  // ---- THE SHELL: stone panels (running bond) on the arch profile, the walls of the rooms; floors of beveled tiles; trim
  const prof = s => { if (s < wallH) return [-W, FL + s, Math.PI]; if (s < wallH + arcL) { const f = Math.PI - (s - wallH) / R; return [Math.cos(f) * R, SP + Math.sin(f) * R, f]; } return [W, SP - (s - wallH - arcL), 0]; };
  const PP = 1.9, PU = 4;   // a panel: 1.9 m round the profile x 4 m along (base cbox .3 x 1.86 x 3.9)
  for (let u = 6; u < 70 - 1e-6; u += PU) { const ring = Math.round((u - 6) / PU), off = ring % 2 ? PP / 2 : 0;
    for (let s0 = -off; s0 < Ltot - 1e-6; s0 += PP) { const a = Math.max(0, s0), b = Math.min(Ltot, s0 + PP); if (b - a < .2) continue; const sm = (a + b) / 2, [x, y, f] = prof(sm), rr = .14;
      panels.push([x + Math.cos(f) * rr, y + Math.sin(f) * rr, sewZ(u + PU / 2), 0, 0, f, 1, (b - a) / 1.86 * .985, 1, stoneC()]); } }
  // the ribs: voussoirs every 8 m, standing in from the arch, a thin neon line on their face (cyan / pink by turns) -- the bulkhead lamps hang from them
  for (let u = 10, r = 0; u < 69; u += 8, r++) { const neon = r % 2 ? 0xff3ab0 : 0x35e6ff;
    for (let s = .7; s < Ltot; s += 1.4) { const [x, y, f] = prof(s), cx = Math.cos(f), cy = Math.sin(f);
      trim.push([x - cx * .12, y - cy * .12, sewZ(u), 0, 0, f, .55, 1.32, .9, 0x2c2933]);
      if (s > 1.2 && s < Ltot - 1.2) glow.push(sewGeo(new THREE.BoxGeometry(1, 1, 1), neon, x - cx * .41, y - cy * .41, sewZ(u), 0, 0, f, .03, 1, .09, 2.2)); }
    const side = r % 2 ? -1 : 1, lx = side * (W - .35), ly = SP - 1.4;   // a caged bulkhead lamp on the rib, low on the wall
    bev(props, 0x2a2830, lx, ly, u - .55, .28, .5, .34); glow.push(sewGeo(new THREE.BoxGeometry(1, 1, 1), 0xffb35a, lx - side * .15, ly, sewZ(u - .55), 0, 0, 0, .04, .34, .22, 3));
    for (const dy of [-.18, 0, .18]) box(props, 0x14131a, lx - side * .19, ly + dy, u - .55, .03, .03, .3);
    lamp(lx - side * 1.2, ly, u - .55, 0xffa050, 11, 1.6); }
  // the walkway + room + chamber floors: beveled tiles; the channel curbs; the room / chamber walls + ceilings of panels
  const tile = (x, u, sx, su, col, y = FL) => blocks.push([x, y - .1, sewZ(u), 0, 0, 0, sx * .97, .2, su * .97, col]);
  const tC = () => [0x3a3541, 0x403a47, 0x36313d, 0x433c48][Math.floor(rnd() * 4)];
  for (let u = 6; u < 70 - 1e-6; u += 4) for (const x of [-4.25, -2.85, 2.85, 4.25]) tile(x, u + 2, Math.abs(x) > 3.5 ? 1.5 : 1.3, 4, tC());
  for (let u = 6; u < 70 - 1e-6; u += 4) for (const s of [-1, 1]) blocks.push([s * 2.14, FL + .06, sewZ(u + 2), 0, 0, 0, .3, .42, 3.96, 0x5d5566]);   // the channel's curb stones
  for (let x = -2.25; x < 3; x += 1.5) for (let u = .75; u < 6; u += 1.5) tile(x, u, 1.5, 1.5, tC());
  for (let x = -cw + 1.5; x < cw; x += 3) for (let u = 71.5; u < 92; u += 3) { if (Math.abs(x) < 3.2 && u < 78.5) continue; tile(x, u, 3, 3, tC()); }
  for (const s of [-1, 1]) for (let u = 70.5; u < 78; u += 1) blocks.push([s * 3.15, FL + .06, sewZ(u), 0, 0, 0, .3, .42, .96, 0x5d5566]); for (let x = -2.5; x < 3; x += 1) blocks.push([x, FL + .06, sewZ(78.15), 0, 0, 0, .96, .42, .3, 0x5d5566]);
  const wallP = (x0, z0, x1, z1, y0, y1, nx, nz) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3.6)), m = Math.max(1, Math.round((y1 - y0) / 1.9)), ry = Math.atan2(nx, nz) - Math.PI / 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = (i + .5 + (j % 2 ? .25 : -.25) * 0) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (j + .5) * (y1 - y0) / m;
      panels.push([x + nx * .14, y, z + nz * .14, 0, ry, 0, 1, (y1 - y0) / m / 1.86 * .985, L / n / 3.9 * .985, stoneC()]); } };
  // (a panel's thickness is its local x: turned so x faces along the wall's outward normal (nx, nz))
  wallP(-3, sewZ(0), -3, sewZ(6), FL, SEW.roomC, -1, 0); wallP(3, sewZ(0), 3, sewZ(6), FL, SEW.roomC, 1, 0); wallP(-3, sewZ(0), 3, sewZ(0), FL, SEW.roomC, 0, 1);
  wallP(-cw, sewZ(70), -cw, sewZ(92), FL, cc, -1, 0); wallP(cw, sewZ(70), cw, sewZ(92), FL, cc, 1, 0); wallP(-cw, sewZ(92), cw, sewZ(92), FL, cc, 0, -1);
  wallP(-cw, sewZ(70), -W, sewZ(70), FL, cc, 0, 1); wallP(W, sewZ(70), cw, sewZ(70), FL, cc, 0, 1);
  for (const s of [-1, 1]) wallP(s * W, sewZ(6), s * 3, sewZ(6), FL, SEW.roomC, 0, 1);
  // the lintels: the face over the room's opening + over the chamber's arch mouth (blocks stepping round the arch)
  for (let x = -W + .5; x < W; x += 1) { const top = Math.abs(x) < R ? SP + Math.sqrt(R * R - x * x) : SP; for (const [u, yT] of [[6, SEW.roomC], [70, cc]]) if (yT > top + .2) blocks.push([x, (top + yT) / 2, sewZ(u) + (u === 6 ? -.15 : .15), 0, 0, 0, .98, yT - top, .3, stoneC()]); }
  // the ceilings: panels facing down + beams
  const ceil = (x0, x1, u0, u1, y, hole, st = 3.67) => { const nx = Math.round((x1 - x0) / st), nu = Math.round((u1 - u0) / st), sx = (x1 - x0) / nx, su = (u1 - u0) / nu; for (let i = 0; i < nx; i++) for (let j = 0; j < nu; j++) { const x = x0 + (i + .5) * sx, u = u0 + (j + .5) * su; if (hole && x > hole[0] - sx / 2 && x < hole[1] + sx / 2 && u > hole[2] - su / 2 && u < hole[3] + su / 2) continue; panels.push([x, y + .14, sewZ(u), 0, 0, Math.PI / 2, 1, sx / 1.86 * .985, su / 3.9 * .985, stoneC()]); } };
  ceil(-3, 3, 0, 6, SEW.roomC, [-1.5, 1.5, 1.5, 4.5], 1.5); ceil(-cw, cw, 70, 92, cc, [-7.5, -4.5, 84.5, 87.5]);
  for (let u = 73; u < 92; u += 5) trim.push([0, cc - .25, sewZ(u), 0, 0, 0, cw * 2, .5, .6, 0x2c2933]);
  for (const x of [-7.5, 0, 7.5]) trim.push([x, cc - .3, sewZ(81), 0, 0, 0, .6, .6, 22, 0x2c2933]);
  for (const [px, pu] of [[7, 76], [-8.5, 79], [7.2, 89.5]]) { for (let y = FL; y < cc - .1; y += 1.75) trim.push([px, y + .85, sewZ(pu), 0, 0, 0, 1.6, 1.68, 1.6, y < FL + 1 ? 0x3d3946 : 0x4a4453]); glow.push(sewGeo(new THREE.BoxGeometry(1, 1, 1), 0xff3ab0, px, (FL + cc) / 2, sewZ(pu) + .81, 0, 0, 0, .06, cc - FL - 1, .02, 1.8)); }
  // the hole columns: panels lining the shaft through the ceiling mass + a hazard frame at the street
  for (const [cx, cu, yb] of [[0, 3, SEW.roomC], [-6, 86, cc]]) { for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const hx = cx + nx * 1.5, hz = sewZ(cu) + nz * 1.5;
      for (let y = yb; y < -.1; y += 1.2) panels.push([hx + nx * .14, y + .6, hz + nz * .14, 0, Math.atan2(nx, nz) - Math.PI / 2, 0, 1, .63, .75, 0x46404f]);
      trim.push([cx + nx * 1.62, yb - .15, sewZ(cu) + nz * 1.62, 0, 0, 0, nx ? .3 : 3.5, .3, nz ? .3 : 3.5, 0xd9a01e]); } }
  // ---- WATER: the channel + the basin (its own flowing shader), a pipe pouring into the basin
  { const wg = []; const q = (x0, x1, u0, u1) => { const g = new THREE.PlaneGeometry(x1 - x0, u1 - u0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, SEW.WS, sewZ((u0 + u1) / 2)); wg.push(g); };
    q(-2, 2, 6, 70); q(-3, 3, 70, 78); const m = new THREE.Mesh(mergeGeometries(wg), SEWM.water); m.frustumCulled = false; m.userData.noLook = true; G.add(m); SEW.draws++; SEW.tris += 4; }
  props.push(sewGeo(new THREE.CylinderGeometry(.55, .55, 2.6, 14, 1, true), 0x3a3744, 0, -9.6, sewZ(91.7), Math.PI / 2, 0, 0)); props.push(sewGeo(new THREE.TorusGeometry(.6, .1, 6, 16), 0x2a2830, 0, -9.6, sewZ(90.45)));
  glow.push(sewGeo(new THREE.PlaneGeometry(.9, 4.1), 0x2a8a90, 0, -11.6, sewZ(90.3), 0, 0, 0, 1, 1, 1, 1.2));   // the pour (a lit sheet)
  // ---- the TUNNEL DRESSING: pipe runs on both walls, glow pockets (candle niches + fungus), graffiti panels
  for (const s of [-1, 1]) for (const [y, r, col] of [[SP - .6, .18, 0x3b3744], [SP - 1.05, .1, 0x5a3a2a]]) props.push(sewGeo(new THREE.CylinderGeometry(r, r, 64, 10, 1, true), col, s * (W - .3 - r), y, sewZ(38), Math.PI / 2, 0, 0));
  for (const [s, u, kind] of [[-1, 15, 'candles'], [1, 27, 'fungus'], [-1, 39, 'candles'], [1, 51, 'fungus'], [-1, 60, 'candles'], [1, 64, 'string']]) { const x = s * (W - .45);
    if (kind === 'candles') { bev(props, 0x2b2a31, x, FL + .5, u, .7, .9, 1.4); for (let i = 0; i < 4; i++) { const cu = u - .45 + i * .3, h = .12 + rnd() * .14; box(props, 0xe9dcc0, x - s * .05, FL + .95 + h / 2, cu, .07, h, .07); glow.push(sewGeo(new THREE.OctahedronGeometry(.035, 0), 0xffc070, x - s * .05, FL + .95 + h + .05, sewZ(cu), 0, 0, 0, 1, 1.6, 1, 3)); }
      lamp(x - s * .8, FL + 1.3, u, 0xff9a40, 5, 1.2, 1); }
    else if (kind === 'fungus') { for (let i = 0; i < 9; i++) { const y = FL + .3 + rnd() * 2.2, cu = u - 1 + rnd() * 2; glow.push(sewGeo(new THREE.SphereGeometry(.07 + rnd() * .08, 6, 4), rnd() < .5 ? 0xff4ad0 : 0x7a5aff, x + s * .25, y, sewZ(cu), 0, 0, 0, 1, .55, 1, 2)); }
      lamp(x - s * .9, FL + 1.4, u, 0xc040ff, 5.5, 1.1); }
    else { for (let i = 0; i < 12; i++) { const cu = u - 3 + i * .5, y = SP - .2 - Math.sin(i / 11 * Math.PI) * .7; glow.push(sewGeo(new THREE.OctahedronGeometry(.06, 0), [0xffb060, 0xff6a9a, 0xffe080][i % 3], x, y, sewZ(cu), 0, 0, 0, 1, 1.4, 1, 3)); }
      lamp(x - s * .9, SP - 1, u, 0xffa060, 7, 1.1); } }
  for (let i = 0; i < 6; i++) { const p = panels[Math.floor(rnd() * panels.length * .6)]; if (p) p[9] = [0x7a3048, 0x2a6a72, 0x7a6024][i % 3]; }   // a few painted panels (dull paint: the light makes them read)
  // ---- THE ENTRY ROOM: the pad under the hole, chevrons on the floor pointing at it + up the end wall, a warm work lamp
  const padAt = (x, u, toX, toU) => { hubPad(x, FL, sewZ(u), [toX, .2, sewZ(toU)]); const pd = SL.pads[SL.pads.length - 1]; SEW.pads.push(pd);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, r = 1.6; for (const d of [-1, 1]) glow.push(sewGeo(new THREE.BoxGeometry(.5, .02, .07), 0xffc21a, x + Math.sin(a) * r + Math.sin(a + d * 2.3) * .18, FL + .02, sewZ(u + Math.cos(a) * r + Math.cos(a + d * 2.3) * .18), 0, a + d * .75, 0, 1, 1, 1, 2.4)); } };
  padAt(0, 3.9, 0, -.6); padAt(-6, 86.9, -6, 90.6);
  for (let k = 0; k < 6; k++) for (const d of [-1, 1]) glow.push(sewGeo(new THREE.BoxGeometry(.55, .08, .03), 0xffc21a, d * .2, FL + 2 + k * 1.6, sewZ(0) - .03, 0, 0, d * -.7, 1, 1, 1, 2.4));    // UP chevrons on the room's end wall
  for (let k = 0; k < 6; k++) for (const d of [-1, 1]) glow.push(sewGeo(new THREE.BoxGeometry(.03, .08, .55), 0xffc21a, -cw + .03, FL + 2 + k * 1.6, sewZ(86) + d * .2, d * .7, 0, 0, 1, 1, 1, 2.4));   // + on the chamber wall by the exit
  bev(props, 0x2a2830, 2.6, -9, .3, .3, .5, .3); glow.push(sewGeo(new THREE.BoxGeometry(.24, .34, .04), 0xffb35a, 2.6, -9, sewZ(.3) - .17, 0, 0, 0, 1, 1, 1, 3)); lamp(2.4, -9.2, 1.2, 0xffa858, 9, 1.4);
  // ---- THE JUNCTION'S LIVED-IN POCKET (x 2..10, u 79..91) + the crystal (x -8..-3, u 72..78)
  { const ox = 6, ou = 85, wood = 0x7a4a2c, rugA = 0x9a2a3e, rugB = 0xd9a01e;
    box(props, rugA, ox, FL + .03, ou, 5.2, .06, 4.2); for (let i = 0; i < 5; i++) box(props, i % 2 ? rugB : 0x2fb7c4, ox, FL + .065, ou - 1.6 + i * .8, 4.6, .01, .12);
    bev(props, 0x6a2a5a, ox, FL + .3, ou + 1.6, 2.8, .5, 1, 0, .08); bev(props, 0x6a2a5a, ox, FL + .8, ou + 2.05, 2.8, .8, .3, 0, .08); for (const s of [-1, 1]) bev(props, 0x5a2350, ox + s * 1.45, FL + .5, ou + 1.65, .3, .7, 1.1, 0, .07);   // the couch
    for (const [dx, c] of [[-.7, 0xd9a01e], [.6, 0x2fb7c4]]) bev(props, c, ox + dx, FL + .62, ou + 1.55, .55, .2, .45, .2, .06);   // cushions
    bev(props, wood, ox, FL + .25, ou - .1, 1.6, .5, .9, 0, .05); box(props, 0xe9dcc0, ox - .3, FL + .56, ou - .1, .14, .14, .14); box(props, 0x2b2a31, ox + .35, FL + .53, ou - .05, .3, .06, .22);   // table, a mug, a radio
    glow.push(sewGeo(new THREE.BoxGeometry(.2, .03, .1), 0x35e6ff, ox + .35, FL + .565, sewZ(ou - .05), 0, 0, 0, 1, 1, 1, 2));
    // the floor lamp + the heater coil + shelves with jars + a monitor
    box(props, 0x2a2830, ox + 2.4, FL + 1, ou + 1.7, .06, 2, .06); props.push(sewGeo(new THREE.CylinderGeometry(.22, .36, .4, 10, 1, true), 0xe0b080, ox + 2.4, FL + 2.05, sewZ(ou + 1.7))); glow.push(sewGeo(new THREE.SphereGeometry(.12, 8, 6), 0xffc070, ox + 2.4, FL + 1.95, sewZ(ou + 1.7), 0, 0, 0, 1, 1, 1, 3));
    lamp(ox + 2.4, FL + 1.8, ou + 1.6, 0xffa848, 8, 1.6);
    bev(props, 0x3a3744, ox - 2.6, FL + .45, ou + 1.4, .6, .9, .5); for (let i = 0; i < 4; i++) glow.push(sewGeo(new THREE.BoxGeometry(.42, .03, .03), 0xff5a1a, ox - 2.6, FL + .3 + i * .15, sewZ(ou + 1.4) - .26, 0, 0, 0, 1, 1, 1, 2.6)); lamp(ox - 2.6, FL + .7, ou + .6, 0xff6a2a, 5, 1.4, 1);
    for (let i = 0; i < 3; i++) { const y = FL + .9 + i * .75; bev(props, wood, cw - .35, y, ou - 1, .45, .06, 2.4, 0, .02);
      for (let j = 0; j < 6; j++) box(props, [0xd9407a, 0x2fb7c4, 0xd9a01e, 0x7a9a4a, 0xe9dcc0][(i * 6 + j) % 5], cw - .4, y + .14, ou - 2 + j * .38 + rnd() * .05, .2, .16 + rnd() * .12, .16); }
    bev(props, 0x1c1b22, cw - .5, FL + 3.4, ou + 2.6, .12, .9, 1.4, 0, .03); glow.push(sewGeo(new THREE.PlaneGeometry(1.2, .72), 0x35c8ff, cw - .57, FL + 3.4, sewZ(ou + 2.6), 0, -Math.PI / 2, 0, 1, 1, 1, 1.6)); lamp(cw - 1.6, FL + 3.2, ou + 2.6, 0x40c0ff, 5, .9);
    // the shack: corrugated sheets, a lit doorway, a plant pot or two, crates
    const sx = 3.3, su = 90; for (let i = 0; i < 5; i++) box(props, [0x6a7a8a, 0x8a5a3a, 0x5a6a5a][i % 3], sx - 1 + i * .5, FL + 1.2, su + .9, .48, 2.4, .05);
    for (const s of [-1, 1]) box(props, 0x6a6a74, sx + s * 1.25, FL + 1.2, su, .05, 2.4, 1.8); box(props, 0x4a4a54, sx, FL + 2.45, su, 2.7, .08, 2.1, 0, 1, .12, 0);
    glow.push(sewGeo(new THREE.PlaneGeometry(.8, 1.6), 0xffa040, sx + .2, FL + .85, sewZ(su - .92), 0, 0, 0, 1, 1, 1, 1.4)); lamp(sx + .2, FL + 1.1, su - 1.8, 0xff9a40, 6, 1.2);
    for (const [px, pu] of [[ox - 2.4, ou - 1.6], [cw - .8, ou + 3.4], [sx - 1.6, su - 1.3]]) { props.push(sewGeo(new THREE.CylinderGeometry(.22, .17, .38, 10), 0x8a4a2c, px, FL + .19, sewZ(pu))); for (let i = 0; i < 4; i++) props.push(sewGeo(new THREE.ConeGeometry(.12, .7, 5), 0x3a8a4a, px + (rnd() - .5) * .25, FL + .65, sewZ(pu + (rnd() - .5) * .25), (rnd() - .5) * .5, 0, (rnd() - .5) * .5)); }
    for (const [cx2, cu2, h] of [[cw - .9, 80, 0], [cw - .9, 80, .9], [cw - 1.9, 80.2, 0]]) bev(props, 0x8a6a3a, cx2, FL + .45 + h, cu2, .9, .9, .9, (rnd() - .5) * .3, .05);
    // the string lights: draped from the pillar to the walls, warm bulbs (+ the light they throw, a few points along each)
    const drape = (x0, y0, u0, x1, y1, u1, n) => { for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, u = u0 + (u1 - u0) * t, y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * .9;
        glow.push(sewGeo(new THREE.OctahedronGeometry(.055, 0), [0xffb060, 0xffe090, 0xff7a9a][i % 3], x, y, sewZ(u), 0, 0, 0, 1, 1.4, 1, 3.2)); if (i < n) { const t2 = (i + 1) / n, x2 = x0 + (x1 - x0) * t2, u2 = u0 + (u1 - u0) * t2, y2 = y0 + (y1 - y0) * t2 - Math.sin(t2 * Math.PI) * .9;
          const dx = x2 - x, dy = y2 - y, dz = sewZ(u2) - sewZ(u), L = Math.hypot(dx, dy, dz); props.push(sewGeo(new THREE.CylinderGeometry(.008, .008, L, 3, 1, true).rotateX(Math.PI / 2).lookAt(new THREE.Vector3(dx, dy, dz)), 0x151418, (x + x2) / 2, (y + y2) / 2, (sewZ(u) + sewZ(u2)) / 2)); } }
      for (const t of [.25, .75]) lamp(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - .8, u0 + (u1 - u0) * t, 0xffb060, 6, .8); };
    drape(7, FL + 4.2, 76, cw, FL + 4, 83, 14); drape(7, FL + 4.2, 76, 2.2, FL + 4, 84, 14); drape(7.2, FL + 4.4, 89.5, cw, FL + 4.2, 86, 10); drape(7.2, FL + 4.4, 89.5, 2.6, FL + 4.3, 88.5, 10); }
  { const cx = -6, cu = 75;   // THE CRYSTAL in its cradle (the bigger thing down here), cables to the pocket
    for (const s of [-1, 1]) { trim.push([cx + s * 1.6, FL + 1.7, sewZ(cu), 0, 0, s * .25, .35, 3.4, .35, 0x2c2933]); trim.push([cx, FL + 1.7, sewZ(cu) + s * 1.6, s * -.25, 0, 0, .35, 3.4, .35, 0x2c2933]); }
    trim.push([cx, FL + .25, sewZ(cu), 0, 0, 0, 3.4, .5, 3.4, 0x3d3946]); trim.push([cx, FL + 3.4, sewZ(cu), 0, .78, 0, 2.6, .3, 2.6, 0x2c2933]);
    glow.push(sewGeo(new THREE.OctahedronGeometry(1, 0), 0x40f0ff, cx, FL + 1.95, sewZ(cu), 0, .4, 0, .75, 1.45, .75, 1.6)); glow.push(sewGeo(new THREE.OctahedronGeometry(1, 0), 0xff40c0, cx, FL + 1.95, sewZ(cu), 0, 1.1, 0, .5, 1.05, .5, 1.3));
    lamp(cx, FL + 2, cu, 0x40d8ff, 12, 2.2); lamp(cx + 2, FL + 1, cu + 2, 0xff40c0, 6, .9);
    B(cx - 1.8, cx + 1.8, FL, FL + 3.6, cu - 1.8, cu + 1.8);
    for (const [ex, eu] of [[2.4, 84], [5, 90]]) { let px = cx + 1.8, pu = cu + .5; for (let i = 0; i < 3; i++) { const nx = i === 2 ? ex : px + (ex - px) * .5, nu = i === 0 ? pu + (eu - pu) * .4 : eu; props.push(sewGeo(new THREE.BoxGeometry(1, 1, 1), 0x151418, (px + nx) / 2, FL + .05, sewZ((pu + nu) / 2), 0, Math.atan2(nx - px, sewZ(nu) - sewZ(pu)), 0, .07, .06, Math.hypot(nx - px, nu - pu) + .1)); px = nx; pu = nu; } } }
  for (const [x0, x1, u0, u1] of [[3.3 - 1.4, 3.3 + 1.4, 89, 91.1], [5.4 - 1.5, 5.4 + 1.5, 86.3, 87.3], [cw - 1.4, cw - .4, 79.5, 80.5]]) B(x0, x1, FL, FL + .9, u0, u1);   // shack, couch, crates
  // ---- assemble
  G.add(sewInst(cbox(.3, 1.86, 3.9, .08), SEWM.stone, panels), sewInst(cbox(1, 1, 1, .06), SEWM.floor, blocks), sewInst(cbox(1, 1, 1, .07), SEWM.trim, trim));
  for (const [L, mat] of [[props, SEWM.prop], [glow, SEWM.glow]]) { const g = mergeGeometries(L); L.forEach(q => q.dispose()); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.noLook = true; G.add(m); SEW.draws++; SEW.tris += g.attributes.position.count / 3; }
  SEW.st = ST; SEW.nPanels = panels.length;
  try { G.visible = true; renderer.compile(G, camera, scene); } catch (e) {} }
// ---- the tick (from ugTick): the build + her start, the dark (k), the lamps' uniforms, the pads, what is drawn
const _sewV = new THREE.Vector3();
function sewTick(dt) { if (!SEW.on || selecting || !model) return; if (!SEW.built) sewBuild();
  const P = player; if (!SEW.placed) { SEW.placed = true; P.pos.set(0, .2, -77.5); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; }
  const cp = camera.position, under = cp.y < -.8 || (P.pos.y < -1.5 && sewIn(P.pos.x, P.pos.y + 1, P.pos.z));
  SEW.k = damp(SEW.k, under && SEW.darkOn ? 1 : 0, under ? 2.2 : 3.5, dt); SEWU.uT.value += dt;
  const nearHole = Math.min(Math.hypot(cp.x, cp.z - sewZ(3)), Math.hypot(cp.x + 6, cp.z - sewZ(86)));
  SEW.g.visible = cp.y < .6 || nearHole < 16 || P.pos.y < -.5;
  if (SEW.g.visible) { const L = SEW.lamps, n = L.length; for (const l of L) l.d = l.p.distanceToSquared(cp); const S = L.slice().sort((a, b) => a.d - b.d), on = SEW.lampsOn;
    for (let i = 0; i < 12; i++) { const l = S[i], U = SEWU.uSL.value[i], C = SEWU.uSC.value[i]; if (!l || !on) { U.set(0, -999, 0, 1); C.set(0, 0, 0); continue; }
      const f = l.fl ? .82 + .12 * Math.sin(SEWU.uT.value * 9 + l.ph) * Math.sin(SEWU.uT.value * 13.7 + l.ph * 2) + .06 * Math.sin(SEWU.uT.value * 3 + l.ph) : 1; U.set(l.p.x, l.p.y, l.p.z, l.r); C.set(l.c[0] * f, l.c[1] * f, l.c[2] * f); } }
  // the pads: off for a beat after a fast fall (dropping in on one must not throw her straight back up)
  SEW.fallT = P.vel.y < -7 ? 0 : SEW.fallT + dt; for (const pd of SEW.pads) pd.off = SEW.fallT < .7; }
// the hero's light: the nearest sewer lamps into the shared night-light pool (05 updateNightLights), full strength below the street
function sewNL(list, P) { if (!SEW || !SEW.on || SEW.k < .3 || !SEW.lampsOn) return false; list.length = 0;
  for (const l of SEW.lamps) list.push([l.p.distanceToSquared(P.pos), l.p, l.hex, 4 + 5 * Math.min(1.6, Math.max(l.c[0], l.c[1], l.c[2]) / 1.6)]); return true; }
// the world's light below the street (after the time of day, 00 timeTick): the sun / fill / sky nearly out, the fog a dark violet
function sewLight() { if (!SEW || !SEW.on || SEW.k < .001) return; const k = SEW.k;
  sun.intensity *= 1 - .98 * k; fill.intensity *= 1 - .96 * k; hemi.intensity *= 1 - .93 * k; scene.environmentIntensity *= 1 - .94 * k; scene.fog.color.lerp(SEW.fogC, k); }
// THE CAMERA below the street (from ugCam, after the chase cam): a normal third-person rig, pulled in + lowered to stay inside the space
const _sewA = new THREE.Vector3(), _sewB = new THREE.Vector3(), _sewL = new THREE.Vector3(), _sewD = new THREE.Vector3();
const sewSeg = (a, b, m) => { for (let i = 1; i <= 8; i++) { _sewV.lerpVectors(a, b, i / 8); if (!sewIn(_sewV.x, _sewV.y, _sewV.z, m)) return false; } return true; };
function sewCam(P, dt) { if (!SEW.camOn) { SEW.ck = 0; return; } const inside = P.pos.y < -1 && sewIn(P.pos.x, Math.min(P.pos.y + 1, -1.6), P.pos.z);
  SEW.ck = damp(SEW.ck, inside ? 1 : 0, inside ? 8 : 4, dt); if (SEW.ck < .002) { SEW.cp = null; return; }
  _sewA.set(P.pos.x, P.pos.y + 1.55, P.pos.z); let best = null, yaw = camYaw;
  // behind her on the camera's heading, pulled in + LOWERED step by step; if that whole line is blocked (her back to a wall), the nearest heading either
  // side that is clear -- and the camera's heading swings toward it, so the stick keeps matching what is on screen
  for (const dy of [0, .45, -.45, .9, -.9, 1.4, -1.4, 2, -2, 2.6, -2.6, Math.PI]) { const yy = camYaw + dy, fx = Math.sin(yy), fz = Math.cos(yy);
    for (const [b, h] of [[6.4, 2.5], [5.4, 2], [4.4, 1.5], [3.5, 1.1], [2.7, .8]]) { _sewB.set(P.pos.x - fx * b, P.pos.y + 1.05 + h, P.pos.z - fz * b); if (sewIn(_sewB.x, _sewB.y, _sewB.z, .35) && sewSeg(_sewA, _sewB, .25)) { best = _sewB.clone(); yaw = yy; break; } }
    if (best) break; }
  if (best && yaw !== camYaw) { camYaw += Math.atan2(Math.sin(yaw - camYaw), Math.cos(yaw - camYaw)) * (1 - Math.exp(-3 * dt)); SEW.nudge++; }
  if (!best) { const H = Math.abs(P.pos.z - sewZ(3)) < 2 && Math.abs(P.pos.x) < 2 ? [0, sewZ(3)] : [-6, sewZ(86)], fx = Math.sin(camYaw), fz = Math.cos(camYaw);   // in a SHAFT: high in the column, behind her heading, looking down the drop
    best = new THREE.Vector3(H[0] - fx * .8, Math.min(P.pos.y + 3.4, 1), H[1] - fz * .8); }
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  if (!SEW.cp) SEW.cp = best.clone(); SEW.cp.lerp(best, 1 - Math.exp(-9 * dt));
  camera.getWorldDirection(_sewD); _sewL.copy(camera.position).addScaledVector(_sewD, 6);
  camera.position.lerp(SEW.cp, SEW.ck);
  _sewB.set(P.pos.x + fx * 2.2, P.pos.y + 1.3, P.pos.z + fz * 2.2); _sewL.lerp(_sewB, SEW.ck); camera.lookAt(_sewL); camera.updateMatrixWorld(); }
// ---- perf panel (LOOK) + the debug handle
setTimeout(() => { if (window.JAX) window.JAX.sew = { SEW, SEWU, build: sewBuild, inside: sewIn, stat: () => ({ draws: SEW.draws, tris: Math.round(SEW.tris), lamps: SEW.lamps.length, panels: SEW.nPanels, k: +SEW.k.toFixed(2), ck: +SEW.ck.toFixed(2) }) };
  if (!SEW.on || typeof perfRow !== 'function') return;
  for (const [k, d, name] of [['lampsOn', 'santa.sewlamps', 'SEWER LAMPS'], ['darkOn', 'santa.sewdark', 'SEWER DARK'], ['camOn', 'santa.sewcam', 'SEWER CAM']]) { const b = document.createElement('button'), lb = () => b.textContent = name + ' ' + (SEW[k] ? 'ON' : 'OFF') + (k === 'lampsOn' && SEW.built ? ' (' + SEW.draws + ' draws, ' + Math.round(SEW.tris / 1000) + 'k tris, ' + SEW.lamps.length + ' lamps)' : ''); lb(); setTimeout(lb, 6000);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SEW[k] = !SEW[k]; try { localStorage.setItem(d, SEW[k] ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); } }, 0);
