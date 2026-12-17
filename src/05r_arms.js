// ---------------------------------------------------------------- THE ROBOTIC ARMS + THE FLOOR IRIS (05r, his ASSEMBLY CHAMBER sheet:
// images/reference/assembly_chamber/sheet_01.webp, the "ROBOTIC ARMS (VARIATIONS)" row; docs/ASSEMBLY_CHAMBER.md is the chamber's own doc).
// His: "the arms assemble pieces" -- in the LOCKER they put armour pieces onto the hero; the chamber hangs them off its ceiling ring.
//  * ONE ARM = ONE RIG: a Skeleton (mount > swivel (yaw) > shoulder (pitch) > elbow (pitch) > wrist (pitch) > tool (roll) > fingers) skinning TWO meshes:
//    the BODY (worn gunmetal + light shell + pink panels + orange joint rings: one vertex-coloured standard material shared by every arm) and the GLOW
//    (the pink / cyan light strips: one unlit material per arm, a pulse that runs DOWN the arm toward the tool while it works). = 2 draws an arm.
//  * IK: analytic -- the swivel turns to the target, a two-bone solve puts the wrist where the tool's length short of the target is (elbow OUT, away
//    from the work, as on his sheet), the wrist sets the tool's approach angle. The joints are SERVOS: a spring-damper on each angle toward the
//    solve (a touch of overshoot = the clunk), so nothing snaps.
//  * CHOREOGRAPHY: arm.play([{ go: 'reach' | 'grip' | 'grab' | 'place' | 'weld' | 'retract' | 'wait' | 'call', ... }]) -- a queue of steps.
//    IDLE (no queue): small servo twitches + a slow scan, the strips breathe.
//  * CABLES: every arm's hanging tubes (ceiling ring -> upper arm / forearm) are cubic beziers evaluated in the VERTEX shader (control points are
//    uniforms, refreshed each frame) -- ALL cables of ALL arms are ONE draw.
//  * SPARKS (the weld): one LineSegments pool, one draw, only while alive. No glow balls, no lights added (a new light recompiles every material).
//  * SOUND (through the game's audio, 06: AC / OUT / sfxSet): a synth servo WHIRR (one voice for all arms, its level = the joints' speed), a CLUNK
//    when a move lands (the 'clang' set, pitched down), the WELD crackle (band-passed noise, flickered).
// Perf panel (MISC): ARMS ON/OFF, ARM STRIPS, ARM CABLES, ARM IDLE, ARM SOUND, ARM SPARKS, ARM SHADOWS, ARM DEMO (?sb=armlab: the bench).
// API: RARM.make(kind, { at, yaw, parent, cableFrom }) -> arm; arm.play(steps); arm.reachNow(p); RARM.tick(dt) (10_update). Debug: window.JAX.arms.
const RARM = { clawGap: .012, onHero: true, aimMax: .9, on: true, strips: true, cables: true, idle: true, sfx: true, sparks: true, shadows: false, list: [], err: 0, t: 0,
  lab: /[?&]sb=armlab\b/.test(location.search), feedOff: false, feedOffOK: true, /* (1209) RARM.feedOff: the chamber owns each arm's long feed hose; we keep the two shoulder conduits */ row: /[?&]row=1\b/.test(location.search), box: /[?&]box=1\b/.test(location.search), irisB: /[?&]iris=1\b/.test(location.search), KINDS: ['claw', 'grip3', 'hand', 'drill', 'laser', 'ring'] };
try { const o = JSON.parse(localStorage.getItem('santa.arms') || 'null'); if (o) for (const k of ['on', 'strips', 'cables', 'idle', 'sfx', 'sparks', 'shadows']) if (o[k] != null) RARM[k] = !!o[k]; } catch (e) {}
function armsSave() { try { localStorage.setItem('santa.arms', JSON.stringify({ on: RARM.on, strips: RARM.strips, cables: RARM.cables, idle: RARM.idle, sfx: RARM.sfx, sparks: RARM.sparks, shadows: RARM.shadows })); } catch (e) {} }
// ---- the palette (his sheet): light worn shells, gunmetal + dark internals, hot pink panels, orange joint rings, pink / cyan light
const RAC = { shell: new THREE.Color(0xc9c0c8), shell2: new THREE.Color(0x9c949d), gun: new THREE.Color(0x474b55), dark: new THREE.Color(0x1f2127), pink: new THREE.Color(0xd8327f),
  orange: new THREE.Color(0xffa418), hub: new THREE.Color(0x2b2d33), steel: new THREE.Color(0xb7bcc4), gPink: new THREE.Color(0xff2bd6), gCyan: new THREE.Color(0x19f2ff) };
// ---- the WEAR map: one 256 canvas (grime blotches, scratches, chipped edges), multiplied over the vertex colours of every arm body
// ---- THE PANEL MAP (his close-up: "looks unfinished" -> the detail goes in the TEXTURE, not in more parts): one 512 canvas multiplied over the vertex
// colours + its twin as a BUMP map. Panels from a recursive split (a dark groove with a lit lower lip = a bevel), BOLTS at panel corners, VENT slots,
// CHIPPED paint along the grooves (lighter metal under it), GRIME pooling low in each panel, RUST streaks from the bolts, fine scratches.
const ARMWEAR = (() => { const N = 512, cv = document.createElement('canvas'), bv = document.createElement('canvas'); cv.width = cv.height = bv.width = bv.height = N;
  const g = cv.getContext('2d'), h = bv.getContext('2d'); if (!g || !g.fillRect || !h) return null;
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#e6e3e6'; g.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N);
  const P = []; const split = (x, y, w, hh, d) => { if (d > 3 || (d > 1 && r() < .3) || w < 70 || hh < 70) { P.push([x, y, w, hh]); return; } if (w > hh ? r() < .75 : r() < .25) { const k = Math.round(w * (.35 + r() * .3)); split(x, y, k, hh, d + 1); split(x + k, y, w - k, hh, d + 1); } else { const k = Math.round(hh * (.35 + r() * .3)); split(x, y, w, k, d + 1); split(x, y + k, w, hh - k, d + 1); } };
  split(0, 0, N, N, 0);
  for (const [x, y, w, hh] of P) { const t = .9 + r() * .14, v = Math.round(230 * t); g.fillStyle = `rgb(${v},${v - 2},${v})`; g.fillRect(x + 2, y + 2, w - 4, hh - 4);
    const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, 'rgba(255,255,255,.06)'); gr.addColorStop(.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,22,18,.22)'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, w - 4, hh - 4); /* grime low */
    g.fillStyle = 'rgba(25,22,26,.85)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, hh); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y + 2, w - 4, 1); g.fillRect(x + 2, y + 2, 1, hh - 4); /* groove + lit lip */
    h.fillStyle = '#383838'; h.fillRect(x, y, w, 2); h.fillRect(x, y, 2, hh); h.fillStyle = '#9a9a9a'; h.fillRect(x + 2, y + 2, w - 4, 1); h.fillRect(x + 2, y + 2, 1, hh - 4);
    const bolt = (bx, by) => { g.fillStyle = 'rgba(40,36,40,.9)'; g.beginPath(); g.arc(bx, by, 3.2, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(bx - .8, by - .8, 1.3, 0, 6.283); g.fill();
      h.fillStyle = '#d0d0d0'; h.beginPath(); h.arc(bx, by, 3, 0, 6.283); h.fill();
      if (r() < .35) { const L = 10 + r() * 30, rg = g.createLinearGradient(0, by, 0, by + L); rg.addColorStop(0, 'rgba(150,70,30,.45)'); rg.addColorStop(1, 'rgba(150,70,30,0)'); g.fillStyle = rg; g.fillRect(bx - 1.5, by + 3, 3, L); } };
    if (w > 60 && hh > 50) { const m = 8; bolt(x + m, y + m); bolt(x + w - m, y + m); bolt(x + m, y + hh - m); bolt(x + w - m, y + hh - m); }
    if (r() < .22 && w > 90 && hh > 60) { const vx = x + w * .25, vy = y + hh * .3, n = 4 + (r() * 4 | 0); for (let k = 0; k < n; k++) { g.fillStyle = 'rgba(20,18,22,.85)'; g.fillRect(vx, vy + k * 7, w * .5, 3); h.fillStyle = '#303030'; h.fillRect(vx, vy + k * 7, w * .5, 3); } }
    for (let k = 0; k < 14; k++) { const side = r() * 4 | 0, u = r(), cx = side === 0 ? x + u * w : side === 1 ? x + u * w : side === 2 ? x : x + w, cy = side === 0 ? y : side === 1 ? y + hh : y + u * hh; /* chips on the edges */
      g.fillStyle = `rgba(250,248,245,${.35 + r() * .4})`; g.beginPath(); g.ellipse(cx + (r() - .5) * 6, cy + (r() - .5) * 6, 1 + r() * 3.5, .8 + r() * 2.2, r() * 3, 0, 6.283); g.fill(); } }
  for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, l = 3 + r() * 16, a = r() * 6.283; g.strokeStyle = r() < .65 ? `rgba(255,255,255,${.12 + r() * .25})` : `rgba(20,18,16,${.12 + r() * .2})`; g.lineWidth = .5 + r() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = r() * N, y = r() * N, R = 10 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(45,36,30,${.05 + r() * .12})`); gr.addColorStop(1, 'rgba(45,36,30,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const b = new THREE.CanvasTexture(bv); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.anisotropy = 4; t.userData.bump = b; return t; })();
const ARMMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .35, map: ARMWEAR, bumpMap: ARMWEAR && ARMWEAR.userData.bump, bumpScale: 1.4 }); ARMMAT.name = 'armBody';
/* a little SELF-LIGHT (his paint-over reads bright even in the dim title set, which has no real lights): the albedo x RARM.self added as emission */
ARMMAT.userData.U = { uSelf: { value: .22 }, uHotP: { value: new THREE.Vector3(0, -999, 0) }, uHotK: { value: 0 }, uHotC: { value: new THREE.Color(1, .55, .85) } };
/* + the WORK LIGHT: while a beam / weld burns, the metal near its contact point picks up a flickering hot light (a uniform, not a THREE light) */
ARMMAT.onBeforeCompile = sh => { Object.assign(sh.uniforms, ARMMAT.userData.U);
  sh.vertexShader = 'varying vec3 vArmW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vArmW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  /* (his: "the black part of the heads looks very plain, a flat colour -- needs a subtle gunmetal texture") the DARK vertex colours (gunmetal, hubs, the
     tool heads) get BRUSHED GUNMETAL from the same panel map, sampled finer: bright fine scratches + worn edges added (a multiply barely shows on near-black),
     a brushed streak, more metal, roughness that varies with the wear -- so it catches the light. Same material, no new draws. */
  sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    float armDk = 1. - smoothstep(.07, .24, dot(vColor.rgb, vec3(.3333)));
    vec3 armT = texture2D(map, vMapUv * 2.7).rgb; float armS = armT.g - .84;
    float armB = texture2D(map, vec2(vMapUv.x * .35, vMapUv.y * 6.)).g; /* brushed: the map's scratches stretched along one axis (a sine aliased into stripes) */
    diffuseColor.rgb += armDk * (max(armS, 0.) * .45 + (armB - .8) * .06) * vec3(.82, .84, .9);
    diffuseColor.rgb *= 1. + armDk * min(armS, 0.) * .7;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .34 + .3 * armB + .25 * (1. - armT.g), armDk);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .78, armDk);');
  sh.fragmentShader = 'uniform float uSelf, uHotK; uniform vec3 uHotP, uHotC; varying vec3 vArmW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uSelf;\n { float d = length(vArmW - uHotP); totalEmissiveRadiance += uHotC * diffuseColor.rgb * uHotK * 2.2 / (1.0 + d * d * 60.0); }'); };
ARMMAT.customProgramCacheKey = () => 'armBody3';
// the strips: unlit vertex colour x a per-arm pulse. aK = how far along the arm (0 = mount, 1 = tool tip): the pulse runs down it while it works.
function armGlowMat() { const U = { uT: { value: 0 }, uAct: { value: 0 }, uOn: { value: 1 } };
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); m.name = 'armGlow'; m.userData.U = U;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aK;\nvarying float vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK;');
    sh.fragmentShader = 'uniform float uT, uAct, uOn;\nvarying float vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float bre = .55 + .2 * sin(uT * 1.7 + vK * 3.0);
      float run = pow(max(0.0, sin((vK * 7.0 - uT * 5.5) * 1.0)), 6.0);
      diffuseColor.rgb *= uOn * (bre + uAct * (.6 + 2.2 * run));`); };
  m.customProgramCacheKey = () => 'armGlow1'; return m; }
// ---- geometry helpers: every piece is made in its BONE's frame (the segment hangs along -Y), then tagged with that bone + a colour (+ aK for strips)
const _aM = new THREE.Matrix4(), _aV = new THREE.Vector3(), _aQ = new THREE.Quaternion(), _aE = new THREE.Euler(), _aS = new THREE.Vector3(1, 1, 1);
function armTag(geo, col, k = null) { armUVFix(geo); geo = geo.index ? geo.toNonIndexed() : geo; for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (k != null) geo.userData.k = k; return geo; }
/* a lathe / cylinder / torus has 0..1 UVs round its whole circumference: scale them to its real size (~1.6 per m, as the slabs) so the panel map keeps its scale */
function armUVFix(g) { if (g.userData.uvFixed || !g.attributes.uv) return; g.userData.uvFixed = 1; const t = g.type || ''; if (!/Cylinder|Lathe|Torus|Cone|Circle/.test(t)) return;
  g.computeBoundingBox(); const bb = g.boundingBox, sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z, uv = g.attributes.uv; let U = 1, V = 1;
  if (/Torus/.test(t)) { U = Math.PI * Math.max(sx, sy); V = Math.PI * Math.max(sz, .02); } else if (/Circle/.test(t)) { U = V = Math.max(sx, sy); } else { U = Math.PI * Math.max(sx, sz); V = Math.max(sy, .03); }
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * U * 1.6, uv.getY(i) * V * 1.6); }
function armXf(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { armUVFix(geo); _aE.set(rx, ry, rz); _aQ.setFromEuler(_aE); _aM.compose(_aV.set(x, y, z), _aQ, _aS.set(sx, sy, sz)); geo.applyMatrix4(_aM); return geo; }
/* a CHAMFERED SLAB: an octagon-cornered w x d profile extruded along the bone (length h, from y0 down), its bevel = the panel edge highlight */
function raSlab(w, d, h, c = .3, bev = .018) { const s = new THREE.Shape(), cw = Math.min(w, d) * c, x = w / 2, z = d / 2;
  s.moveTo(-x + cw, -z); s.lineTo(x - cw, -z); s.lineTo(x, -z + cw); s.lineTo(x, z - cw); s.lineTo(x - cw, z); s.lineTo(-x + cw, z); s.lineTo(-x, z - cw); s.lineTo(-x, -z + cw); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, h / 2 - bev, 0); /* extrude axis -> -Y, centred: spans y = +h/2 .. -h/2 */
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6); return g; }
/* a JOINT HUB along X (the swing axis), his close-up (arm_claw_34 / _side): a dark drum, on each face a THIN orange ring inset round a dark centre cap */
function armJoint(r, w, parts, bone, ring = RAC.orange, haz = false, y = 0) { const n0 = parts.length;
  parts.push([armXf(new THREE.CylinderGeometry(r, r, w, 20), 0, 0, 0, 0, 0, Math.PI / 2), bone, RAC.dark]);
  for (const sx of [-1, 1]) { const rg = new THREE.LatheGeometry([new THREE.Vector2(r * .73, 0), new THREE.Vector2(r * .7, .032), new THREE.Vector2(r * .54, .032), new THREE.Vector2(r * .52, 0)], 24); /* (1612) profile outer -> inner: wound to face OUT of the hub (it was inward: the rings only showed double-sided) */ /* proud of the face: his close-up's brightest accent */
    armXf(rg, sx * w / 2, 0, 0, 0, 0, -sx * Math.PI / 2); rg.userData.K = new Float32Array(rg.attributes.position.count).fill(.5); parts.push([rg, bone, ring.clone().multiplyScalar(1.25), 'glow']); /* unlit: his amber reads in any light */
    parts.push([armXf(new THREE.CylinderGeometry(r * .52, r * .52, .02, 16), sx * (w / 2 + .006), 0, 0, 0, 0, Math.PI / 2), bone, RAC.hub]);
    parts.push([armXf(new THREE.CylinderGeometry(r * .88, r * .95, .02, 20), sx * (w / 2 - .006), 0, 0, 0, 0, Math.PI / 2), bone, RAC.gun]); }
  if (haz) for (let k = 0; k < 5; k++) { const a = -.9 + k * .32; parts.push([armXf(new THREE.BoxGeometry(w * .34, .012, r * .16), w * .22, Math.cos(a) * r * 1.003, Math.sin(a) * r * 1.003, a, 0, .5), bone, RAC.orange]); }
  if (r > .14) for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832 + .2; parts.push([armXf(new THREE.CylinderGeometry(.013, .013, .016, 6), sx * (w / 2 + .006), Math.sin(a) * r * .82, Math.cos(a) * r * .82, 0, 0, Math.PI / 2), bone, RAC.steel]); } /* a BOLT RING on each face */
  if (y) for (let i = n0; i < parts.length; i++) parts[i][0].translate(0, y, 0); }
function raStrip(parts, bone, x, y0, y1, z, k0, k1, col, w = .026, d = .016) { const g = new THREE.BoxGeometry(w, Math.abs(y1 - y0), d, 1, 4, 1); armXf(g, x, (y0 + y1) / 2, z);
  const p = g.attributes.position, K = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const f = (p.getY(i) - y0) / (y1 - y0); K[i] = k0 + (k1 - k0) * f; } g.userData.K = K; parts.push([g, bone, col, 'glow']); }
// ---- THE RIG + its look. D = the arm's dimensions; kind = the tool. Returns { root, bones, body, glow, ... }
const ARMFORE = { light: (() => { try { return localStorage.getItem('santa.armfore') !== 'DARK'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'ARM FOREARM SHELL: ' + (ARMFORE.light ? 'LIGHT' : 'DARK (old)');
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.armfore', ARMFORE.light ? 'DARK' : 'LIGHT'); } catch (er) {} b.textContent += ' (reloading)'; setTimeout(() => location.reload(), 250); }); perfRow('LOOK', b); }, 0);
const ARMD = { s0: .42, L1: 1.25, L2: 1.12, lw: .2, ts: 1.32 };
function raBuild(kind) { const D = ARMD, root = new THREE.Group(); root.name = 'arm_' + kind;
  const B = n => { const b = new THREE.Bone(); b.name = n; return b; };
  const mount = B('mount'), swivel = B('swivel'), shoulder = B('shoulder'), elbow = B('elbow'), wrist = B('wrist'), tool = B('tool');
  mount.add(swivel); swivel.add(shoulder); shoulder.position.y = -D.s0; shoulder.add(elbow); elbow.position.y = -D.L1; elbow.add(wrist); wrist.position.y = -D.L2; wrist.add(tool); tool.position.y = -D.lw;
  const bones = [mount, swivel, shoulder, elbow, wrist, tool], parts = [];
  // MOUNT (his close-up): a big octagonal plate on the ceiling, pink light ARCS round its rim, a stepped dark collar the swivel turns in
  parts.push([armXf(raSlab(.84, .84, .14, .29, .02), 0, .02, 0), mount, RAC.gun]);
  parts.push([armXf(new THREE.CylinderGeometry(.34, .38, .07, 8), 0, -.08, 0, 0, Math.PI / 8), mount, RAC.dark]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .35, arc = new THREE.TorusGeometry(.39, .022, 4, 8, .9).rotateX(Math.PI / 2).rotateY(-a); arc.translate(0, -.03, 0);
    const K = new Float32Array(arc.attributes.position.count).fill(.02 + k * .01); arc.userData.K = K; parts.push([arc, mount, RAC.gPink, 'glow']); }
  parts.push([armXf(new THREE.CylinderGeometry(.2, .22, .2, 16), 0, -.2, 0), swivel, RAC.gun]);
  parts.push([armXf(new THREE.CylinderGeometry(.23, .23, .03, 16), 0, -.13, 0), swivel, RAC.dark]);
  for (const sx of [-1, 1]) parts.push([armXf(raSlab(.06, .2, .24, .25), sx * .19, -.34, 0), swivel, RAC.dark]);
  // SHOULDER: the big hub (thin orange ring on each face, a HAZARD band over its top), a dark connector block, then the HOUSING
  armJoint(.25, .32, parts, shoulder, RAC.orange, true);
  parts.push([armXf(raSlab(.2, .22, .22, .25), 0, -.3, 0), shoulder, RAC.dark]);
  parts.push([armXf(raSlab(.06, .12, .06, .3, .006), .11, -.3, .03), shoulder, RAC.gun]);
  // the housing: light grey, chamfered, a dark window on its back, a HOT PINK panel down the far half of each side, orange hazard ticks
  parts.push([armXf(raSlab(.29, .3, D.L1 - .58, .32), 0, -D.L1 / 2 - .06, 0), shoulder, RAC.shell]);
  parts.push([armXf(raSlab(.08, .1, .1, .2, .006), 0, -.52, .15), shoulder, RAC.dark]);
  for (const sx of [-1, 1]) { parts.push([armXf(raSlab(.022, .22, .42, .12, .006), sx * .156, -D.L1 * .66, -.015), shoulder, RAC.pink]); /* (1612) 1 cm proud of the housing (was 4 mm: it flickered on the phone) */
    for (let k = 0; k < 3; k++) parts.push([armXf(new THREE.BoxGeometry(.012, .1, .025), sx * (.148 + k * .003), -D.L1 * .42 - k * .045, .08 - k * .02, .6), shoulder, RAC.orange]); } /* (1612) the ticks stepped 3 mm apart: they overlapped flush */
  parts.push([armXf(raSlab(.2, .12, .16, .3, .01), 0, -D.L1 + .2, -.05), shoulder, RAC.dark]);
  raStrip(parts, shoulder, 0, -.36, -.6, .152, .08, .2, RAC.gPink, .05, .012);
  // the HYDRAULIC RAM under the housing (his close-up: the dark ram on the inner side): a barrel, a polished rod, two clevis blocks
  parts.push([armXf(new THREE.CylinderGeometry(.045, .045, .42, 10), 0, -.52, -.2), shoulder, RAC.dark]); parts.push([armXf(new THREE.CylinderGeometry(.022, .022, .36, 8), 0, -.9, -.2), shoulder, RAC.steel]);
  parts.push([armXf(new THREE.CylinderGeometry(.05, .05, .03, 10), 0, -.73, -.2), shoulder, RAC.orange]);
  for (const yy of [-.3, -1.07]) parts.push([armXf(raSlab(.08, .06, .07, .3, .006), 0, yy, -.18), shoulder, RAC.gun]);
  // ELBOW + FOREARM: hub -> a dark link with a light under-plate -> (the wrist hub)
  armJoint(.19, .26, parts, elbow);
  /* (1560, his: 'the forearm is just invisible on a lot of the arms') it WAS there (wound outward, unit scale, no mirror -- checked on all 4 arms) but it was
     the one long segment in near-black gunmetal: between the light housing and the light tool it sank into the dark chamber and read as a missing piece.
     FOREARM SHELL (perf LOOK, santa.armfore, a reload): LIGHT = a light shell like the housing over a dark under-plate; DARK = the old gunmetal link */
  const foreL = ARMFORE.light; parts.push([armXf(raSlab(.2, .2, D.L2 - .36, .3), 0, -D.L2 / 2, 0), elbow, foreL ? RAC.shell : RAC.gun]);
  if (foreL) for (const sx of [-1, 1]) parts.push([armXf(raSlab(.022, .1, D.L2 * .44, .12, .006), sx * .123, -D.L2 / 2 - .04, .042), elbow, RAC.pink]); /* a hot-pink side panel, as on the housing. (1612, his: 'the pink accent piece... conflicting with its own plane'): its outer face sat EXACTLY on the shell's (raSlab's bevel grows the walls by .018: the shell's side is at .118, the panel's was too) = z-fighting. Now 2 cm proud, and up clear of the cable run */
  parts.push([armXf(raSlab(.18, .05, D.L2 * .5, .3, .008), 0, -D.L2 / 2, -.115), elbow, foreL ? RAC.gun : RAC.shell]);
  parts.push([armXf(raSlab(.06, .03, .06, .3, .005), .101, -D.L2 / 2 + .1, .03, 0, 0, Math.PI / 2), elbow, RAC.dark]);
  raStrip(parts, elbow, 0, -.3, -D.L2 + .3, .102, .5, .78, RAC.gPink, .022, .012);
  // a CABLE RUN down the forearm's side, held by three clamps
  parts.push([armXf(new THREE.CylinderGeometry(.018, .018, D.L2 - .4, 6), .118, -D.L2 / 2 - .025, -.042), elbow, RAC.dark]); /* (1612) its top clear of the elbow hub's face */
  for (const f of [.28, .5, .72]) parts.push([armXf(new THREE.BoxGeometry(.046, .046, .046), .118, -D.L2 * f, -.042), elbow, RAC.steel]); /* (1612) bigger than the cable, not flush with it */
  // WRIST: the second hub, then the tool's collar
  armJoint(.16, .24, parts, wrist, RAC.orange);
  parts.push([armXf(new THREE.CylinderGeometry(.1, .11, .1, 14), 0, -.14, 0), wrist, RAC.dark]);
  const T = { fingers: [], tip: .3, spin: null, grip: 0 }; armTool(kind, tool, bones, parts, T, B);
  /* (1612, Colin, 4th-5th ask: "the forearm, right before the hand... the three-prong claw and the spike... a big missing piece, invisible"). It was never built: the
     tool bone hangs ARMD.lw below the wrist and is scaled ARMD.ts, but the grip3 / drill / laser (and hand, ring) tools START .2 m down their own frame -- a
     ~.28 m EMPTY gap under the wrist collar (the claw's cowl starts at the origin, so it looked whole). A NECK now fills any such gap: a dark core from the wrist
     collar to the tool's top, a light shell collar, a pink band. RARM.audit checks the gap (> .03 fails). */
  { let top = -1e9; for (const q of parts) if (q[1] === tool) { q[0].computeBoundingBox(); top = Math.max(top, q[0].boundingBox.max.y); }
    if (top < -.03) { const L = -top + .04; parts.push([armXf(new THREE.CylinderGeometry(.078, .088, L, 14), 0, .03 - L / 2, 0), tool, RAC.gun]);
      parts.push([armXf(new THREE.CylinderGeometry(.1, .1, .05, 14), 0, -.005, 0), tool, RAC.shell]);
      parts.push([armXf(new THREE.CylinderGeometry(.093, .093, .022, 14), 0, top * .55, 0), tool, RAC.pink]); T.neck = +L.toFixed(3); } }
  if (RARM.keepParts) RARM.keepParts.push(...parts.map(q => ({ g: q[0], bone: q[1].name, kd: q[3] || 'body', col: q[2] }))); tool.scale.setScalar(ARMD.ts); T.tip *= ARMD.ts; /* the tools read bigger on his sheet */
  // ---- bind: every part into the arm's rest space, skinned rigidly to its bone
  root.add(mount); root.updateMatrixWorld(true); const bi = new Map(bones.map((b, i) => [b, i]));
  const geoOf = which => { const L = []; for (const [g0, bone, col, kd] of parts) { if ((kd === 'glow') !== (which === 'glow')) continue;
      const g = armTag(g0.clone().applyMatrix4(bone.matrixWorld), col); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), j = bi.get(bone);
      for (let i = 0; i < n; i++) { si[i * 4] = j; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      if (which === 'glow') { const K0 = g0.userData.K, K = new Float32Array(n); if (K0) { /* K is per ORIGINAL vertex */ const idx = g0.index ? g0.index.array : null; for (let i = 0; i < n; i++) K[i] = K0[idx ? idx[i] : i]; } g.setAttribute('aK', new THREE.BufferAttribute(K, 1)); }
      L.push(g); } return L.length ? mergeGeometries(L) : null; };
  const skel = new THREE.Skeleton(bones), body = new THREE.SkinnedMesh(geoOf('body'), ARMMAT); body.add(mount); root.add(body); body.bind(skel);
  const gm = armGlowMat(), glow = new THREE.SkinnedMesh(geoOf('glow'), gm); root.add(glow); glow.bind(skel, body.matrixWorld);
  const reach = ARMD.s0 + D.L1 + D.L2 + D.lw + T.tip + .3; for (const m of [body, glow]) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -reach * .45, 0), reach); m.castShadow = RARM.shadows; }
  body.name = 'armBody_' + kind; glow.name = 'armGlow_' + kind;
  return { root, bones, mount, swivel, shoulder, elbow, wrist, tool, body, glow, gm, T, tris: (body.geometry.index ? body.geometry.index.count : body.geometry.attributes.position.count) / 3 + glow.geometry.attributes.position.count / 3 }; }
// ---- THE TOOLS (in the tool bone's frame, pointing -Y). Each sets T.tip (the working point's distance down the tool) + its moving bones.
function armTool(kind, tool, bones, parts, T, B) {
  if (kind === 'claw') { /* his close-up: a light WRIST COWL with a pink light pad, a small orange-ring KNUCKLE hub, two TWO-SEGMENT fingers with pink-lit tips */
    parts.push([armXf(raSlab(.2, .2, .22, .32), 0, -.12, .02), tool, RAC.shell]);
    parts.push([armXf(raSlab(.12, .1, .14, .3, .008), 0, -.12, .1), tool, RAC.shell2]);
    raStrip(parts, tool, 0, -.06, -.18, .124, .84, .88, RAC.gPink, .09, .012);
    parts.push([armXf(raSlab(.14, .16, .1, .3), 0, -.26, 0), tool, RAC.dark]);
    armJoint(.07, .16, parts, tool, RAC.orange, false, -.34);
    for (const sx of [-1, 1]) { const f = B('jaw' + (sx > 0 ? 'R' : 'L')), f2 = B('tip' + (sx > 0 ? 'R' : 'L')); f.position.set(0, -.34, sx * .07); tool.add(f); f.add(f2); f2.position.y = -.17; bones.push(f, f2);
      T.fingers.push({ b: f, ax: 'x', open: -sx * .6, shut: sx * .12 }, { b: f2, ax: 'x', open: sx * .1, shut: sx * .5 });
      parts.push([armXf(new THREE.CylinderGeometry(.035, .035, .1, 12), 0, 0, 0, 0, 0, Math.PI / 2), f, RAC.dark]);
      parts.push([armXf(raSlab(.08, .075, .18, .3, .008), 0, -.09, sx * .02), f, RAC.shell]);
      parts.push([armXf(raSlab(.06, .012, .08, .3, .003), 0, -.09, sx * .062), f, RAC.pink]);
      raStrip(parts, f, 0, -.06, -.12, sx * .064, .9, .93, RAC.gPink, .04, .008);
      parts.push([armXf(new THREE.CylinderGeometry(.03, .03, .09, 10), 0, 0, 0, 0, 0, Math.PI / 2), f2, RAC.dark]);
      parts.push([armXf(raSlab(.07, .065, .14, .3, .008), 0, -.07, -sx * .01, -sx * .2), f2, RAC.shell]);
      parts.push([armXf(raSlab(.055, .05, .075, .35, .006), 0, -.165, -sx * .03, -sx * .35), f2, RAC.shell2]); /* the tip: a chamfered shell, a lit pad in its outer face (his close-up), not a cone */
      const tp = armXf(new THREE.BoxGeometry(.034, .05, .008), 0, -.17, -sx * .057, -sx * .35); tp.userData.K = new Float32Array(tp.attributes.position.count).fill(.98); parts.push([tp, f2, RAC.gPink, 'glow']); }
    T.tip = .62; return; }
  if (kind === 'grip3') { /* three hooked fingers at 120 deg round a round palm (second on his sheet): they close toward the axis */
    parts.push([armXf(new THREE.CylinderGeometry(.12, .1, .12, 14), 0, -.27, 0), tool, RAC.gun]);
    parts.push([armXf(new THREE.CylinderGeometry(.125, .125, .03, 14), 0, -.23, 0), tool, RAC.pink]);
    raStrip(parts, tool, 0, -.23, -.31, .118, .84, .9, RAC.gCyan, .04, .012);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832, f = B('f' + i), piv = B('fp' + i); piv.rotation.y = a; piv.position.y = -.33; tool.add(piv); piv.add(f); f.position.z = .085; bones.push(piv, f);
      T.fingers.push({ b: f, ax: 'x', open: -.55, shut: .35 });
      parts.push([armXf(new THREE.CylinderGeometry(.03, .03, .07, 8), 0, 0, 0, 0, 0, Math.PI / 2), f, RAC.orange]);
      parts.push([armXf(raSlab(.05, .045, .17, .3, .006), 0, -.09, .01, -.15), f, RAC.shell]);
      parts.push([armXf(raSlab(.04, .04, .13, .3, .006), 0, -.21, -.02, .45), f, RAC.shell2]);
      parts.push([armXf(raSlab(.03, .03, .06, .3, .004), 0, -.28, -.06, 1.0), f, RAC.dark]); }
    /* (1405, Colin: "the three-prong claw's fingers pass THROUGH each other when they close") the close is CLAMPED from the fingers' own geometry: the largest
       angle at which every vertex of a finger stays RARM.clawGap off the tool's axis (three fingers at 120 deg: their tips then just meet, never cross) */
    { const f = T.fingers[0].b, piv = f.parent, vs = []; for (const [g, b] of parts) if (b === f) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) vs.push(new THREE.Vector3().fromBufferAttribute(a, i)); }
      const m = new THREE.Matrix4(), mp = new THREE.Matrix4().compose(piv.position, new THREE.Quaternion().setFromEuler(piv.rotation), new THREE.Vector3(1, 1, 1)), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const minR = ang => { e.set(ang, 0, 0); q.setFromEuler(e); m.compose(f.position, q, new THREE.Vector3(1, 1, 1)).premultiply(mp); let r = 1e9; for (const p0 of vs) { v.copy(p0).applyMatrix4(m); r = Math.min(r, Math.hypot(v.x, v.z)); } return r; };
      let shut = T.fingers[0].open; for (let a = T.fingers[0].open; a <= .9; a += .01) { if (minR(a) < RARM.clawGap) break; shut = a; }
      for (const F of T.fingers) F.shut = Math.min(F.shut, shut); T.clawShut = +shut.toFixed(3); T.clawMinR = +minR(T.fingers[0].shut).toFixed(4); }
    T.tip = .5; return; }
  if (kind === 'hand') { /* a five-finger hand (third on his sheet): a palm, four two-joint fingers + a thumb, curl to close */
    parts.push([armXf(raSlab(.2, .08, .2, .25, .01), 0, -.33, 0), tool, RAC.shell]);
    parts.push([armXf(raSlab(.16, .03, .12, .25, .006), 0, -.33, .045), tool, RAC.pink]);
    raStrip(parts, tool, 0, -.26, -.4, -.045, .84, .92, RAC.gPink, .03, .01);
    const fx = [-.072, -.024, .024, .072], fl = [.09, .105, .1, .08];
    for (let i = 0; i < 5; i++) { const th = i === 4, f1 = B('h' + i + 'a'), f2 = B('h' + i + 'b'); const L = th ? .08 : fl[i];
      if (th) { f1.position.set(-.11, -.3, .02); f1.rotation.set(0, 0, -.7); } else f1.position.set(fx[i], -.43, 0);
      tool.add(f1); f1.add(f2); f2.position.y = -L; bones.push(f1, f2);
      T.fingers.push({ b: f1, ax: 'x', open: -.1, shut: 1.1 }, { b: f2, ax: 'x', open: 0, shut: 1.2 });
      parts.push([armXf(raSlab(.036, .036, L, .3, .005), 0, -L / 2, 0), f1, RAC.shell2]);
      parts.push([armXf(new THREE.CylinderGeometry(.019, .019, .04, 8), 0, 0, 0, 0, 0, Math.PI / 2), f1, RAC.orange]);
      parts.push([armXf(raSlab(.032, .032, L * .85, .3, .005), 0, -L * .42, 0), f2, RAC.shell]);
      parts.push([armXf(raSlab(.026, .02, .03, .3, .004), 0, -L * .85, .005), f2, RAC.dark]); }
    T.tip = .58; return; }
  if (kind === 'drill') { /* the drill / probe (fourth): a housing, a spinning fluted bit to a point */
    parts.push([armXf(new THREE.CylinderGeometry(.11, .13, .2, 14), 0, -.3, 0), tool, RAC.shell]);
    parts.push([armXf(new THREE.CylinderGeometry(.135, .135, .05, 14), 0, -.36, 0), tool, RAC.pink]);
    parts.push([armXf(new THREE.CylinderGeometry(.07, .1, .07, 12), 0, -.43, 0), tool, RAC.gun]);
    raStrip(parts, tool, 0, -.22, -.34, .118, .84, .9, RAC.gPink, .035, .012);
    const bit = B('bit'); bit.position.y = -.46; tool.add(bit); bones.push(bit); T.spin = bit;
    parts.push([armXf(new THREE.CylinderGeometry(.045, .05, .05, 10), 0, -.02, 0), bit, RAC.orange]);
    for (let k = 0; k < 6; k++) parts.push([armXf(raSlab(.06 - k * .007, .025, .05, .3, .004), 0, -.07 - k * .045, 0, 0, k * .55), bit, RAC.steel]);
    parts.push([armXf(new THREE.ConeGeometry(.03, .14, 16), 0, -.4, 0, Math.PI), bit, RAC.steel]);
    T.tip = .93; return; }
  if (kind === 'laser') { /* the laser cutter (fifth): a long nozzle, a pink beam (a glow strip the length of the cut) */
    parts.push([armXf(raSlab(.16, .16, .22, .3), 0, -.31, 0), tool, RAC.shell]);
    /* the EMITTER (his: "the pink tips look like plain triangles"): a stepped, bevelled barrel, a cooling-fin collar, a scorched ring at the mouth, a recessed
       lens with a pink inner glow ring -- round (20 segments), not faceted */
    parts.push([armXf(new THREE.CylinderGeometry(.075, .075, .03, 20), 0, -.42, 0), tool, RAC.orange]);
    parts.push([armXf(new THREE.CylinderGeometry(.062, .068, .06, 20), 0, -.465, 0), tool, RAC.gun]);
    for (let k = 0; k < 5; k++) parts.push([armXf(new THREE.CylinderGeometry(.072, .072, .007, 20), 0, -.5 - k * .016, 0), tool, k % 2 ? RAC.dark : RAC.gun]); /* the fins */
    parts.push([armXf(new THREE.CylinderGeometry(.045, .055, .075, 20), 0, -.575, 0), tool, RAC.dark]);
    parts.push([armXf(new THREE.CylinderGeometry(.04, .045, .035, 20), 0, -.628, 0), tool, RAC.steel]);
    parts.push([armXf(new THREE.TorusGeometry(.038, .007, 6, 20), 0, -.647, 0, Math.PI / 2), tool, new THREE.Color(0x3a2a33)]); /* the scorched mouth */
    parts.push([armXf(new THREE.CylinderGeometry(.03, .03, .012, 20), 0, -.642, 0), tool, RAC.hub]); /* the recessed lens */
    { const lr = armXf(new THREE.TorusGeometry(.021, .005, 5, 20), 0, -.648, 0, Math.PI / 2); lr.userData.K = new Float32Array(lr.attributes.position.count).fill(.97); parts.push([lr, tool, RAC.gPink, 'glow']); }
    parts.push([armXf(raSlab(.17, .05, .1, .3, .006), 0, -.3, .07), tool, RAC.pink]);
    const beam = B('beam'); beam.position.y = -.62; tool.add(beam); bones.push(beam); T.beam = beam;
    raStrip(parts, tool, 0, -.22, -.38, -.082, .84, .9, RAC.gCyan, .035, .012); /* (the beam itself is the work laser, AFX) */
    T.tip = .655; return; }
  if (kind === 'ring') { /* the ring tool (sixth): a yoke holding a glowing pink ring that turns */
    parts.push([armXf(raSlab(.14, .14, .16, .3), 0, -.28, 0), tool, RAC.gun]);
    for (const sx of [-1, 1]) parts.push([armXf(raSlab(.04, .06, .26, .3, .006), sx * .19, -.44, 0), tool, RAC.shell]);
    parts.push([armXf(raSlab(.42, .06, .05, .3, .006), 0, -.32, 0), tool, RAC.shell2]);
    const rg = B('ring'); rg.position.y = -.55; tool.add(rg); bones.push(rg); T.spin = rg; T.spinAx = 'x';
    parts.push([armXf(new THREE.TorusGeometry(.17, .03, 6, 28), 0, 0, 0, 0, Math.PI / 2), rg, RAC.gun]);
    for (const sx of [-1, 1]) parts.push([armXf(new THREE.CylinderGeometry(.03, .03, .05, 8), sx * .175, 0, 0, 0, 0, Math.PI / 2), rg, RAC.orange]);
    const tor = armXf(new THREE.TorusGeometry(.17, .016, 5, 32), 0, 0, 0, 0, Math.PI / 2); const K = new Float32Array(tor.attributes.position.count); for (let i = 0; i < K.length; i++) K[i] = .9 + .1 * (Math.atan2(tor.attributes.position.getY(i), tor.attributes.position.getZ(i)) / 6.283 + .5); tor.userData.K = K; parts.push([tor, rg, RAC.gPink, 'glow']);
    T.tip = .55; return; }
}
// ---- IK (in the MOUNT's frame: y up, the arm hangs down). tgt = the tool tip's goal; app = the approach angle (from straight down, + = toward the target side)
//      out: q = [yaw, shoulder, elbow, wrist]. The plane: h along the swivel's -Z, v up. Rx(a) swings the -Y bone toward -Z: dir(a) = (sin a, -cos a).
function armIK(A, tgt, out, app = null) { const D = ARMD, h = Math.hypot(tgt.x, tgt.z);
  const yaw = h > .05 ? Math.atan2(-tgt.x, -tgt.z) : out[0];
  const H = h, V = tgt.y, tipL = D.lw + A.T.tip;
  const S = -D.s0; /* shoulder (0, S) */
  const aT = Math.atan2(H, -(V - S)); /* the target's angle from straight down, seen from the shoulder */
  let ap = app != null ? app : clamp(aT * .55, -.5, 1.1); /* the tool leans a little toward its target */
  let wh = H - tipL * Math.sin(ap), wv = V + tipL * Math.cos(ap);
  let dh = wh, dv = wv - S, d = Math.hypot(dh, dv); const dMax = D.L1 + D.L2 - .02, dMin = Math.abs(D.L1 - D.L2) + .08;
  if (d > dMax) { dh *= dMax / d; dv *= dMax / d; d = dMax; } if (d < dMin) { const k = dMin / Math.max(d, 1e-4); dh *= k; dv *= k; d = dMin; }
  const aD = Math.atan2(dh, -dv), c1 = Math.acos(clamp((D.L1 * D.L1 + d * d - D.L2 * D.L2) / (2 * D.L1 * d), -1, 1)), c2 = Math.acos(clamp((D.L2 * D.L2 + d * d - D.L1 * D.L1) / (2 * D.L2 * d), -1, 1));
  const A1 = aD - c1, A2 = aD + c2; /* elbow OUT (away from the work), as on his sheet */
  out[0] = yaw; out[1] = A1; out[2] = A2 - A1; out[3] = ap - A2; return out; }
// forward kinematics of a pose (mount frame) -> the tool tip, for the checks
function armFK(A, q, out) { const D = ARMD, A1 = q[1], A2 = A1 + q[2], A3 = A2 + q[3], tl = D.lw + A.T.tip;
  const h = D.L1 * Math.sin(A1) + D.L2 * Math.sin(A2) + tl * Math.sin(A3), v = -D.s0 - D.L1 * Math.cos(A1) - D.L2 * Math.cos(A2) - tl * Math.cos(A3);
  return out.set(-Math.sin(q[0]) * h, v, -Math.cos(q[0]) * h); }
// ---- THE CABLES: ONE mesh, every cable a cubic bezier in the vertex shader. Slot i: uP[i*4 .. i*4+3] (world), uC[i] = (glow colour), uG[i] = (g0, g1, radius, length)
const ACAB = { N: 24, seg: 22, sides: 7, used: 0, free: [], mesh: null, P: [], C: [], G: [] };
function armCablesInit() { if (ACAB.mesh) return ACAB.mesh; const N = ACAB.N, S = ACAB.seg, R = ACAB.sides, pos = [], idx = [];
  for (let c = 0; c < N; c++) { const base = pos.length / 3; for (let s = 0; s <= S; s++) for (let r = 0; r < R; r++) pos.push(s / S, r / R * 6.2832, c);
    for (let s = 0; s < S; s++) for (let r = 0; r < R; r++) { const a = base + s * R + r, b = base + s * R + (r + 1) % R, c2 = a + R, d = b + R; idx.push(a, c2, b, b, c2, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  for (let i = 0; i < N * 4; i++) ACAB.P.push(new THREE.Vector3(0, -999, 0)); for (let i = 0; i < N; i++) { ACAB.C.push(new THREE.Vector3()); ACAB.G.push(new THREE.Vector4(0, 0, 0, 1)); }
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]), vertexShader: `
    uniform vec3 uP[${N * 4}]; uniform vec4 uG[${N}]; varying float vT; varying float vI; varying vec3 vN; varying vec3 vW; varying float vL;
    #include <fog_pars_vertex>
    void main() { int i = int(position.z + .5); vT = position.x; vI = position.z; vec4 G = uG[i]; vL = G.w;
      vec3 p0 = uP[i*4], p1 = uP[i*4+1], p2 = uP[i*4+2], p3 = uP[i*4+3]; float t = position.x, u = 1. - t;
      vec3 C = u*u*u*p0 + 3.*u*u*t*p1 + 3.*u*t*t*p2 + t*t*t*p3, Tn = normalize(3.*u*u*(p1-p0) + 6.*u*t*(p2-p1) + 3.*t*t*(p3-p2) + vec3(1e-5));
      vec3 rf = abs(Tn.y) < .95 ? vec3(0,1,0) : vec3(1,0,0); vec3 N = normalize(cross(Tn, rf)), Bn = cross(Tn, N);
      float r = G.z * (1. + .18 * smoothstep(.0, .06, t) * (1. - smoothstep(.94, 1., t)) * 0.) ; vec3 n = cos(position.y) * N + sin(position.y) * Bn; vN = n;
      vec3 W = C + n * r * (t < .03 || t > .97 ? 1.35 : 1.); vW = W; vec4 mvPosition = viewMatrix * vec4(W, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, fragmentShader: `
    uniform vec3 uC[${N}]; uniform vec4 uG[${N}]; uniform float uT; varying float vT; varying float vI; varying vec3 vN; varying vec3 vW; varying float vL;
    #include <fog_pars_fragment>
    void main() { int i = int(vI + .5); vec4 G = uG[i]; vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
      float rib = .55 + .45 * smoothstep(.2, .5, abs(fract(vT * vL / .045) - .5) * 2.);
      float l = .35 + .65 * max(dot(n, normalize(vec3(.3, .8, .4))), 0.), rim = pow(1. - max(dot(n, V), 0.), 3.);
      vec3 col = vec3(.035, .036, .045) * (l * rib + .25) + vec3(.09, .08, .1) * rim;
      float g = step(G.x, vT) * step(vT, G.y); float clamp_ = step(abs(vT - G.x), .012) + step(abs(vT - G.y), .012);
      vec3 gc = uC[i] * (1.2 + .5 * sin(uT * 3. + vT * 9. + vI) ) * (.6 + .4 * rib);
      col = mix(col, gc, g * (1. - clamp_)); col = mix(col, vec3(.5, .42, .3) * l, min(clamp_, 1.));
      gl_FragColor = vec4(col, 1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` });
  m.uniforms.uP = { value: ACAB.P }; m.uniforms.uC = { value: ACAB.C }; m.uniforms.uG = { value: ACAB.G }; m.name = 'armCables';
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'armCables'; mesh.matrixAutoUpdate = false; ACAB.mesh = mesh; scene.add(mesh); return mesh; }
function armCableAdd(glowCol, g0, g1, r) { armCablesInit(); const i = ACAB.free.length ? ACAB.free.pop() : ACAB.used < ACAB.N ? ACAB.used++ : -1; if (i < 0) return -1; ACAB.C[i].set(glowCol.r * 2.2, glowCol.g * 2.2, glowCol.b * 2.2); ACAB.G[i].set(g0, g1, r, 3); return i; }
// ---- SPARKS: one LineSegments pool (each spark a short streak along its velocity), additive, hot white -> orange
const ASPK = { N: 120, live: [], mesh: null, pos: null, col: null };
function armSparksInit() { if (ASPK.mesh) return; const g = new THREE.BufferGeometry(); ASPK.pos = new Float32Array(ASPK.N * 6); ASPK.col = new Float32Array(ASPK.N * 6);
  g.setAttribute('position', new THREE.BufferAttribute(ASPK.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(ASPK.col, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.name = 'armSparks';
  ASPK.mesh = new THREE.LineSegments(g, m); ASPK.mesh.frustumCulled = false; ASPK.mesh.name = 'armSparks'; ASPK.mesh.visible = false; scene.add(ASPK.mesh); }
function armSpark(p, n, dir, floor = null) { if (!RARM.sparks) return; armSparksInit(); for (let i = 0; i < n; i++) { if (ASPK.live.length >= ASPK.N) ASPK.live.shift();
  const v = new THREE.Vector3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).normalize().multiplyScalar(rand(1.2, 4.2)); if (dir) v.addScaledVector(dir, 1.5);
  ASPK.live.push({ p: p.clone(), v, t: 0, life: rand(.25, .7), floor }); } }
function armSparksTick(dt) { if (!ASPK.mesh) return; const L = ASPK.live; let w = 0;
  for (let i = 0; i < L.length; i++) { const s = L[i]; s.t += dt; if (s.t >= s.life) continue; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt);
    if (s.p.y < (s.floor != null ? s.floor : -1e9)) { s.p.y = s.floor; s.v.y *= -.35; s.v.x *= .6; s.v.z *= .6; } L[w++] = s; }
  L.length = w; ASPK.mesh.visible = w > 0; if (!w) return; const P = ASPK.pos, C = ASPK.col;
  for (let i = 0; i < ASPK.N; i++) { const o = i * 6; if (i >= w) { for (let k = 0; k < 6; k++) P[o + k] = 0, C[o + k] = 0; continue; } const s = L[i], f = 1 - s.t / s.life, len = .035 + .02 * f;
    P[o] = s.p.x; P[o + 1] = s.p.y; P[o + 2] = s.p.z; P[o + 3] = s.p.x - s.v.x * len; P[o + 4] = s.p.y - s.v.y * len; P[o + 5] = s.p.z - s.v.z * len;
    const r = 3 * f + .4, g = 2.2 * f * f + .15, b = 1.4 * f * f * f; C[o] = r; C[o + 1] = g; C[o + 2] = b; C[o + 3] = r * .3; C[o + 4] = g * .2; C[o + 5] = b * .1; }
  ASPK.mesh.geometry.attributes.position.needsUpdate = true; ASPK.mesh.geometry.attributes.color.needsUpdate = true; }
// ---- THE WORK LASER / WELD (his: "the little laser is kind of cheap"): a focused BEAM (a hot white core, a soft pink falloff, flicker + jitter) from the
// tool to the CONTACT point; there a molten DECAL (a flat glowing disc on the surface, not a ball), shaped SPARK streaks sprayed off the surface with
// gravity + bounces, a SMOKE wisp curling up, and the work light pulsing on the nearby metal (ARMMAT uHot*). It SNAPS on (a short overshoot flash) and
// FADES off. One beam / one contact / one smoke pool shared (one tool burns at a time); all of it hidden when idle and pre-warmed on the title.
const AFX = { mats: [], beam: null, dot: null, smoke: null, k: 0, on: 0, t: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), floor: null, sm: [], live: 0 };
function armFxInit() { if (AFX.beam) return;
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uFaint: { value: 0 }, uLen: { value: 1 } },
    vertexShader: 'varying vec3 vN, vV; varying float vY; void main() { vY = position.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK, uT, uFaint, uLen; varying vec3 vN, vV; varying float vY; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float core = pow(f, 14.), halo = pow(f, 2.2);\n float fl = .82 + .18 * sin(uT * 97. + vY * 40.) * sin(uT * 61.);\n vec3 c = vec3(1., .3, .85) * halo * 1.6 + vec3(1., .94, 1.) * pow(f, 6.) * 4.5;\n /* the faint welders beam: a hairline + motes drifting along it */ float mote = pow(max(0., sin(vY * uLen * 38. - uT * 9.)), 18.) * uFaint; c = mix(c, vec3(1., .55, .9) * (halo * .45 + core * 1.4) + vec3(1., .8, .95) * mote * halo * 2.5, uFaint);\n gl_FragColor = vec4(c * uK * fl, 1.); }' });
  const bg = new THREE.CylinderGeometry(1, 1, 1, 10, 6, true); bg.translate(0, .5, 0); AFX.beam = new THREE.Mesh(bg, bm); AFX.beam.frustumCulled = false; AFX.beam.visible = false; AFX.beam.name = 'armBeam'; AFX.beam.renderOrder = 7;
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uK, uT; varying vec2 vU; void main() { float r = length(vU); if (r > 1.) discard; float a = atan(vU.y, vU.x); float ragged = .78 + .22 * sin(a * 7. + uT * 9.) * sin(a * 3. - uT * 5.);\n float m = smoothstep(ragged, 0., r); vec3 c = mix(vec3(.9, .18, .05), vec3(1., .85, .5), pow(m, 2.)) * m * (2.2 + .6 * sin(uT * 53.)); gl_FragColor = vec4(c * uK, 1.); }' });
  AFX.dot = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), dm); AFX.dot.frustumCulled = false; AFX.dot.visible = false; AFX.dot.name = 'armMolten'; AFX.dot.renderOrder = 6;
  const N = 24, sg = new THREE.BufferGeometry(); AFX.smP = new Float32Array(N * 3); AFX.smA = new Float32Array(N * 2);
  sg.setAttribute('position', new THREE.BufferAttribute(AFX.smP, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('aA', new THREE.BufferAttribute(AFX.smA, 2).setUsage(THREE.DynamicDrawUsage));
  const smM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {}, vertexShader: 'attribute vec2 aA; varying float vA; void main() { vA = aA.x; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = aA.y * 900. / max(.3, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main() { vec2 d = gl_PointCoord * 2. - 1.; float r = dot(d, d); if (r > 1.) discard; gl_FragColor = vec4(vec3(.42, .4, .46), vA * (1. - r) * (1. - r)); }' });
  AFX.smoke = new THREE.Points(sg, smM); AFX.smoke.frustumCulled = false; AFX.smoke.visible = false; AFX.smoke.name = 'armSmoke'; AFX.N = N; for (let i = 0; i < N; i++) AFX.sm.push({ t: 9, life: 1 });
  bm.name = 'armBeam'; dm.name = 'armMolten'; smM.name = 'armSmoke'; AFX.mats.push(bm, dm, smM); for (const o of [AFX.beam, AFX.dot, AFX.smoke]) scene.add(o); }
/* a tool burns this frame: from (tool tip) to (contact), the surface normal n (default: back toward the tool); beam = draw the beam (else only the contact) */
function armFxBurn(from, to, beam, floor, n, faint = false) { armFxInit(); AFX.on = 1; AFX.beamOn = beam; AFX.faint = faint; AFX.a.copy(from); AFX.b.copy(to); AFX.floor = floor; if (n) AFX.n.copy(n); else AFX.n.copy(from).sub(to).normalize(); }
function armFxTick(dt) { if (!AFX.beam) return; AFX.t += dt; const was = AFX.k; const want = AFX.on ? 1 : 0;
  if (want > AFX.k) { AFX.k = Math.min(1, AFX.k + dt * 30); if (was === 0) { AFX.flash = .07; try { if (RARM.sfx && typeof sfxSet === 'function') sfxSet('ping', .12, 1.6, 1.8); } catch (e) {} } } else AFX.k = Math.max(0, AFX.k - dt * 4.5);
  AFX.flash = Math.max(0, (AFX.flash || 0) - dt); const K = AFX.k * (1 + AFX.flash * 9), live = AFX.k > .01; AFX.on = 0;
  const bm = AFX.beam, dm = AFX.dot; bm.visible = live && AFX.beamOn; dm.visible = live;
  if (live) { const L = AFX.a.distanceTo(AFX.b), j = .0015 * Math.sin(AFX.t * 83); _aT.copy(AFX.b).sub(AFX.a).normalize(); bm.position.copy(AFX.a); bm.quaternion.setFromUnitVectors(_aY, _aT); const R = AFX.faint ? .007 : .022; bm.scale.set(R + j * (AFX.faint ? .3 : 1), L, R + j * (AFX.faint ? .3 : 1));
    bm.material.uniforms.uK.value = K * (AFX.faint ? .55 : 1); bm.material.uniforms.uFaint.value = AFX.faint ? 1 : 0; bm.material.uniforms.uLen.value = L; bm.material.uniforms.uT.value = AFX.t; dm.position.copy(AFX.b).addScaledVector(AFX.n, .004); dm.quaternion.setFromUnitVectors(_aZ, AFX.n); dm.material.uniforms.uK.value = K; dm.material.uniforms.uT.value = AFX.t;
    /* sparks: shaped streaks sprayed off the surface (a cone round the normal), now and then a burst */
    AFX.sk = (AFX.sk || 0) - dt; if (AFX.sk <= 0 && AFX.k > .5) { AFX.sk = .025; const nb = Math.random() < .08 ? 9 : 2 + (Math.random() * 2 | 0); for (let i = 0; i < nb; i++) armSpark(AFX.b, 1, _aW.copy(AFX.n).multiplyScalar(1.6).add(_aP.set(rand(-1, 1), rand(-.3, .6), rand(-1, 1))), AFX.floor); }
    /* smoke: a wisp every few frames */ AFX.st = (AFX.st || 0) - dt; if (AFX.st <= 0) { AFX.st = .09; const S = AFX.sm.find(q => q.t >= q.life); if (S) { S.t = 0; S.life = rand(1.1, 1.8); S.p = AFX.b.clone().addScaledVector(AFX.n, .02); S.v = new THREE.Vector3(rand(-.05, .05), rand(.18, .3), rand(-.05, .05)); } } }
  const U = ARMMAT.userData.U; U.uHotK.value = live ? K * (.75 + .25 * Math.sin(AFX.t * 71)) : 0; U.uHotP.value.copy(AFX.b);
  let any = 0; for (let i = 0; i < AFX.N; i++) { const S = AFX.sm[i]; if (S.t < S.life) { S.t += dt; S.p.addScaledVector(S.v, dt); S.v.x += Math.sin(AFX.t * 2 + i) * dt * .05; const f = S.t / S.life; AFX.smP[i * 3] = S.p.x; AFX.smP[i * 3 + 1] = S.p.y; AFX.smP[i * 3 + 2] = S.p.z; AFX.smA[i * 2] = .35 * Math.sin(Math.PI * Math.min(1, f)); AFX.smA[i * 2 + 1] = .01 + f * .05; any = 1; } else AFX.smA[i * 2] = 0; }
  AFX.smoke.visible = !!any; if (any) { AFX.smoke.geometry.attributes.position.needsUpdate = true; AFX.smoke.geometry.attributes.aA.needsUpdate = true; } }
const _aY = new THREE.Vector3(0, 1, 0), _aZ = new THREE.Vector3(0, 0, 1);
// ---- SOUND: one whirr voice for every arm (its level + pitch follow the fastest joints), the weld crackle, the clunk
const ASND = { w: null, weld: null, wl: 0, fail: 0, hiss: 0, gate: .35, tickT: 0 };
/* (sound, 1272: Colin's "a BUZZING from the minute you press START ... one tone, it just hums and doesn't stop") the whirr's oscillators run forever and
   armSndTick only steers their level: when the arms stop ticking (the chamber goes away at START) the last level FROZE on. The WATCHDOG: no tick for
   .25 s -> both voices fade to silence. */
setInterval(() => { try { if (ASND.w && performance.now() - ASND.tickT > 250) { const now = AC.currentTime; ASND.w.g.gain.setTargetAtTime(0, now, .04); ASND.weld.ng.gain.setTargetAtTime(0, now, .04); } } catch (e) {} }, 250);
function armHiss(k = 1) { ASND.hiss = Math.max(ASND.hiss, k); }
function armSndInit() { if (typeof sndLoadHold === 'function' && sndLoadHold()) return false; /* (1675) not under the play loader: its weld HISS loop froze on there */ if (ASND.w || ASND.fail || typeof AC === 'undefined' || !AC || typeof OUT !== 'function') return !!ASND.w;
  try { const o1 = AC.createOscillator(), o2 = AC.createOscillator(), bp = AC.createBiquadFilter(), g = AC.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 180; o2.frequency.value = 271;
    const g2 = AC.createGain(); g2.gain.value = .3; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 2.5; g.gain.value = 0; o1.connect(bp); o2.connect(g2); g2.connect(bp); bp.connect(g); g.connect(OUT()); o1.start(); o2.start();
    const n = AC.createBufferSource(), buf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = buf; n.loop = true; const nb = AC.createBiquadFilter(), ng = AC.createGain(); nb.type = 'bandpass'; nb.frequency.value = 3800; nb.Q.value = .8; ng.gain.value = 0; n.connect(nb); nb.connect(ng); ng.connect(OUT()); n.start();
    ASND.w = { o1, o2, bp, g }; ASND.weld = { ng, nb, n }; } catch (e) { ASND.fail = 1; } return !!ASND.w; }
function armSndTick(speed, weld, dt) { if (!RARM.sfx || (typeof IMPMUTE !== 'undefined' && IMPMUTE)) { speed = 0; weld = 0; } if (!armSndInit()) return; const now = AC.currentTime, W = ASND.w; ASND.tickT = performance.now();
  const k = clamp((speed - ASND.gate) / (3.5 - ASND.gate), 0, 1); if (k > .35 && !ASND.mv && performance.now() - (ASND.mvT || 0) > 700) { ASND.mv = true; ASND.mvT = performance.now(); try { SFX.mech.servo(.4); } catch (e) {} } else if (k < .08) ASND.mv = false;   /* (2015) MECH SERVO: a real servo move as an arm sets off */ /* (sound, 1272 hum fix) the GATE: the arms' idle drift (speed ~.1-.3) made a constant faint tone; below the gate the whirr is silent */ W.g.gain.setTargetAtTime(.055 * k, now, .04); W.o1.frequency.setTargetAtTime(140 + 260 * k, now, .05); W.o2.frequency.setTargetAtTime(211 + 390 * k, now, .05); W.bp.frequency.setTargetAtTime(700 + 1400 * k, now, .05);
  ASND.hiss = Math.max(0, ASND.hiss - dt * 1.6); ASND.weld.ng.gain.setTargetAtTime(weld ? .05 + .09 * Math.random() * Math.random() : .09 * ASND.hiss * ASND.hiss, now, .012); ASND.weld.nb.frequency.setTargetAtTime(weld ? 2600 + 2600 * Math.random() : 5200, now, .01); }
function armClunk(k = 1) { if (!RARM.sfx || typeof sfxSet !== 'function') return; try { sfxSet('clang', .16 * k, .42, .55); sfxSet('deb_tok', .3 * k, .6, .7); } catch (e) {} }
// ---- AN ARM: make + its behaviour
const _aT = new THREE.Vector3(), _aW = new THREE.Vector3(), _aP = new THREE.Vector3(), _aQ2 = new THREE.Quaternion(), _aQ3 = new THREE.Vector3();
RARM.make = function (kind = 'claw', o = {}) { const R = raBuild(kind), A = Object.assign(R, { kind, q: [0, 0, 0, 0], qv: [0, 0, 0, 0], qt: [0, 0, 0, 0], roll: 0, rollT: 0, grip: 0, gripT: 0,
    tgt: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), app: null, steps: [], cur: null, st: 0, act: 0, held: null, weld: 0, idleT: rand(.5, 2), twitch: new THREE.Vector3(), scan: rand(0, 6),
    home: o.home ? o.home.clone() : new THREE.Vector3(0, -1.6, -1.1), cab: [], omega: o.omega || 7.5, zeta: o.zeta || .72, speed: 0 });
  const par = o.parent || scene; if (o.at) A.root.position.copy(o.at); if (o.yaw) A.root.rotation.y = o.yaw; par.add(A.root);
  A.tgt.copy(A.home); armIK(A, A.tgt, A.q); A.qt = A.q.slice(); armPose(A);
  /* its cables: from the ceiling (o.cableFrom: points in the MOUNT's frame; default a ring of three round the mount) to the upper arm / forearm */
  if (RARM.cables) { const C = o.cables || [ /* his close-up: two segmented conduits loop from the mount disc into the housing's inner side, pink bands near the arm end; + one ceiling feed to the forearm */
      [new THREE.Vector3(.11, -.1, -.3), 'shoulder', new THREE.Vector3(.07, -.8, -.16), RAC.gPink, .8, .9, .02], [new THREE.Vector3(-.11, -.1, -.34), 'shoulder', new THREE.Vector3(-.07, -.66, -.16), RAC.gPink, .84, .93, .02],
      [new THREE.Vector3(0, .05, .38), 'elbow', new THREE.Vector3(0, -.42, .11), RAC.gCyan, .45, .62, .024]];
    for (const [p0, bn, p3, col, g0, g1, r] of C) { const i = armCableAdd(col, g0, g1, r); if (i >= 0) A.cab.push({ i, p0, bone: A[bn], p3, r, feed: bn === 'elbow' }); } } /* feed = the long hose into the forearm (the chamber owns it: RARM.feedOff) */
  A.play = steps => { A.steps.push(...steps); if (!A.cur) armNext(A); return A; }; A.stop = () => { A.steps.length = 0; A.cur = null; A.weld = 0; };
  RARM.list.push(A); return A; };
function armPose(A) { A.swivel.rotation.y = A.q[0]; A.shoulder.rotation.x = A.q[1]; A.elbow.rotation.x = A.q[2]; A.wrist.rotation.x = A.q[3]; A.tool.rotation.set(0, A.roll, 0); /* (1407) the whole tool turn rebuilt (the head-aim's extra turn, below, must not accumulate) */
  for (const F of A.T.fingers) F.b.rotation[F.ax] = F.shut + (F.open - F.shut) * (1 - A.grip); if (A.T.spin) A.T.spin.rotation[A.T.spinAx || 'y'] = A.spinA || 0; if (A.T.beam) A.T.beam.scale.y = Math.max(.001, A.beamK || 0); }
// world point -> the arm's mount frame
function armLocal(A, p, out) { A.root.updateMatrixWorld(); return A.mount.worldToLocal(out.copy(p)); }
function armTipWorld(A, out) { A.tool.updateMatrixWorld(); return A.tool.localToWorld(out.set(0, -A.T.tip, 0)); }
// the steps
function armNext(A) { A.cur = A.steps.shift() || null; A.st = 0; const S = A.cur; if (!S) return; A.from.copy(A.tgt);
  if (S.go === 'reach' || S.go === 'place') { armLocal(A, S.p, A.to); if (S.up != null) A.to.y += S.up; A.app = S.app != null ? S.app : null; S.t = S.t || clamp(.5 + A.from.distanceTo(A.to) * .45, .5, 1.8); }
  if (S.go === 'retract') { A.to.copy(A.home); A.app = null; S.t = S.t || 1.1; }
  if (S.go === 'grab' && S.obj) { A.gripT = 1; armClunk(.6); A.held = S.obj; A.tool.attach(S.obj); }
  if (S.go === 'release') armRelease(A, S.into);
  if (S.go === 'grip') { A.gripT = S.v != null ? S.v : 1; S.t = S.t || .25; }
  if (S.go === 'call') { try { S.f(A); } catch (e) {} } }
/* (1405) where the tool stands to work on P (world): back off P along the line from the arm's mount axis to P, tilted down W.tilt -- the tool then points AT it
   (A.app: the IK's approach angle in that plane) -> world point out */
function armStandPt(A, W, P, out) { A.mount.updateMatrixWorld(); const Pl = A.mount.worldToLocal(_aSP.copy(P)), h = Math.hypot(Pl.x, Pl.z); if (h < .05) return out.copy(P).add(_aSP.set(0, W.d + W.g.r, 0));
  const hx = Pl.x / h, hz = Pl.z / h, c = Math.cos(W.tilt), sn = Math.sin(W.tilt), k = W.d + W.g.r; W.app = Math.atan2(c, sn);
  return A.mount.localToWorld(out.set(Pl.x - hx * c * k, Pl.y + sn * k, Pl.z - hz * c * k)); }
function armRelease(A, into) { if (!A.held) return; (into || scene).attach(A.held); A.held = null; A.gripT = 0; armClunk(.5); }
const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function armStep(A, dt) { const S = A.cur; if (!S) { if (A.steps.length) armNext(A); return false; } S.dt = S.dt || 0; A.st += dt; const f = clamp(A.st / (S.t || .001), 0, 1);
  if (S.go === 'reach' || S.go === 'place' || S.go === 'retract') { const e = easeIO(f); A.tgt.lerpVectors(A.from, A.to, e); A.tgt.y += Math.sin(Math.PI * e) * (S.arc != null ? S.arc : .25);
    if (f >= 1) { if (S.go === 'place') armRelease(A, S.into); else armClunk(.35); armNext(A); } return true; }
  if (S.go === 'weld' && S.seg) { const T = S.t || 1.6, Wd = S.seg; A.weld = 1; armWeldPt(Wd, A.st, _aBP); armStandPt(A, Wd, _aBP, _aBS); armLocal(A, _aBS, A.tgt); A.app = Wd.app;
    A.burn = { W: Wd, P: _aBP.clone(), floor: S.floor, faint: A.kind !== 'laser' }; /* the beam itself: after the pose (armUpdate) */
    if (A.st >= T) { A.weld = 0; A.burn = null; A.app = null; armNext(A); } return true; }
  if (S.go === 'weld') { const T = S.t || 1.6; A.weld = 1; const a = A.st * 11; A.tgt.copy(A.from); A.tgt.x += Math.cos(a) * .012; A.tgt.z += Math.sin(a * 1.3) * .012;
    armTipWorld(A, _aP); const at = S.at || _aP, beam = !!S.at && _aP.distanceTo(S.at) > .02; armFxBurn(_aP, at, beam, S.floor, null, A.kind !== 'laser'); /* the work laser / weld (AFX); welders: the faint beam */
    if (A.st >= T) { A.weld = 0; armNext(A); } return true; }
  if (S.go === 'wait' || S.go === 'grip') { if (A.st >= (S.t || .3)) armNext(A); return S.go === 'grip'; }
  armNext(A); return false; }
// idle: a slow scan round its home + now and then a quick small servo TWITCH
function armIdle(A, dt) { if (!RARM.idle) { A.tgt.lerp(A.home, 1 - Math.exp(-3 * dt)); return; } A.scan += dt * .35; A.idleT -= dt;
  if (A.idleT <= 0) { A.idleT = rand(1.1, 3.4); A.twitch.set(rand(-.08, .08), rand(-.05, .05), rand(-.08, .08)); A.rollT = A.roll + rand(-.6, .6); if (Math.random() < .5) A.gripT = rand(0, .5); }
  _aT.copy(A.home).add(A.twitch); _aT.x += Math.sin(A.scan) * .22; _aT.z += Math.sin(A.scan * .7 + 1) * .1; A.tgt.lerp(_aT, 1 - Math.exp(-6 * dt)); }
function armUpdate(A, dt) { const busy = armStep(A, dt); if (!busy && !A.cur && !A.steps.length) armIdle(A, dt);
  if (A.chamberId && ACH.cl.ok) { /* the hero's space: the target out of it, and out further if the forearm / tool still came close last frame */
    A.mount.updateMatrixWorld(); const w = A.mount.localToWorld(_aQ3.copy(A.tgt)); armClear(w, .14); const push = armClearArm(A); if (push) w.addScaledVector(push, 1.6); A.mount.worldToLocal(A.tgt.copy(w)); }
  armIK(A, A.tgt, A.qt, A.app); let sp = 0; const w = A.omega, z = A.zeta;
  for (let j = 0; j < 4; j++) { let d = A.qt[j] - A.q[j]; if (j === 0) d = Math.atan2(Math.sin(d), Math.cos(d)); /* yaw: the short way round */
    const acc = w * w * d - 2 * z * w * A.qv[j]; A.qv[j] += acc * dt; A.qv[j] = clamp(A.qv[j], -4, 4); A.q[j] += A.qv[j] * dt; sp = Math.max(sp, Math.abs(A.qv[j])); }
  A.roll += (A.rollT - A.roll) * (1 - Math.exp(-5 * dt)); A.grip += (A.gripT - A.grip) * (1 - Math.exp(-9 * dt)); armPose(A); A.speed = sp;
  if (A.burn) { const Bn = A.burn; /* (1407, Colin: "the tip is basically a POINTER -- the beam must leave the nozzle along the head's axis; every beam came out at ~90 deg")
      AIM THE HEAD: the tool turns (two passes, capped RARM.aimMax) until its own -Y axis runs through the weld point; then the beam leaves the tip socket ALONG
      that axis and is cast onto her capsule -- the beam is the head's axis by construction (RARM.beamStat: the head's residual miss + the beam-vs-axis angle) */
    let aim0 = null; for (let it = 0; it < 2; it++) { A.tool.updateMatrixWorld(true); A.tool.getWorldPosition(_aBS); _aBD.set(0, -1, 0).transformDirection(A.tool.matrixWorld); _aBT.copy(Bn.P).sub(_aBS).normalize();
      const ang = Math.acos(clamp(_aBD.dot(_aBT), -1, 1)); if (aim0 == null) aim0 = ang; if (ang < 1e-3) break; _aQA.setFromUnitVectors(_aBD, _aBT); if (ang > RARM.aimMax) _aQA.slerp(_aQI, 1 - RARM.aimMax / ang);
      A.tool.getWorldQuaternion(_aQB); A.tool.parent.getWorldQuaternion(_aQC); A.tool.quaternion.copy(_aQC.invert().multiply(_aQA.multiply(_aQB))); }
    A.tool.updateMatrixWorld(true); armTipWorld(A, _aBT); _aBD.set(0, -1, 0).transformDirection(A.tool.matrixWorld).normalize(); Bn.W.g.b0.getWorldPosition(_aRA); Bn.W.g.b1.getWorldPosition(_aRB);
    let hit = armRayCapsule(_aBT, _aBD, _aRA, _aRB, Bn.W.g.r, _aBH, _aBN); if (!hit) { const S = armHeroSegs(); if (S) for (const g of [...S.Left, ...S.Right]) { g.b0.getWorldPosition(_aRA); g.b1.getWorldPosition(_aRB); if (armRayCapsule(_aBT, _aBD, _aRA, _aRB, g.r, _aBH, _aBN)) { hit = true; break; } } }
    const miss = Math.acos(clamp(_aBD.dot(_aSP.copy(Bn.P).sub(_aBT).normalize()), -1, 1)); RARM.beamStat = { hit, kind: A.kind, len: hit ? +_aBT.distanceTo(_aBH).toFixed(3) : 0, bone: Bn.W.g.name, aim0: +(aim0 * 57.3).toFixed(1), headMiss: +(miss * 57.3).toFixed(2), beamVsAxis: 0 };
    (RARM.beamLog = RARM.beamLog || []).push(RARM.beamStat); if (RARM.beamLog.length > 400) RARM.beamLog.shift();
    if (hit) armFxBurn(_aBT, _aBH, true, Bn.floor, _aBN, Bn.faint); /* no hit (the head could not swing onto her this frame): no beam -- never a beam into the air */
    if (!A.weld) A.burn = null; }
  A.act += ((busy || A.weld ? 1 : 0) - A.act) * (1 - Math.exp(-4 * dt)); const U = A.gm.userData.U; U.uT.value = RARM.t; U.uAct.value = A.act; U.uOn.value = RARM.strips ? 1 : 0;
  if (A.cab.length) { A.root.updateMatrixWorld(); A.mount.updateMatrixWorld(); for (const C of A.cab) { const P = ACAB.P, b = C.i * 4;
      if (C.feed && RARM.feedOff) { ACAB.G[C.i].z = 0; for (let k = 0; k < 4; k++) P[b + k].set(0, -999, 0); C.go = 0; continue; } ACAB.G[C.i].z = C.r; /* (1209) the chamber draws the feed as its own chain */
      A.mount.localToWorld(P[b].copy(C.p0)); C.bone.localToWorld(P[b + 3].copy(C.p3)); const L = P[b].distanceTo(P[b + 3]);
      /* the two middle control points HANG (a sag under each end) and SWING: each chases its hang point on a spring, so the hose lags + sways as the arm moves */
      if (!C.c1) { C.c1 = new THREE.Vector3(); C.c2 = new THREE.Vector3(); C.v1 = new THREE.Vector3(); C.v2 = new THREE.Vector3(); C.go = 0; }
      _aT.copy(P[b]); _aT.y -= L * .55; _aW.copy(P[b + 3]); _aW.y -= L * .35;
      if (!C.go) { C.c1.copy(_aT); C.c2.copy(_aW); C.go = 1; }
      const k = 26, dmp = 3.2; for (const [c, v, t] of [[C.c1, C.v1, _aT], [C.c2, C.v2, _aW]]) { v.x += ((t.x - c.x) * k - v.x * dmp) * dt; v.y += ((t.y - c.y) * k - v.y * dmp) * dt; v.z += ((t.z - c.z) * k - v.z * dmp) * dt; c.addScaledVector(v, dt); }
      P[b + 1].copy(C.c1); P[b + 2].copy(C.c2); ACAB.G[C.i].w = L * 1.15; } } }
/* the arms as CAPSULES for anything that should be pushed by them (the chamber's dynamic tube chains): world segments [a, b, radius], updated
   every tick for every visible arm: shoulder->elbow, elbow->wrist, wrist->tool tip. RARM.capsules() -> the live list (do not keep the vectors). */
const ACAPS = []; RARM.capsules = () => ACAPS;
function armCaps() { let n = 0; for (const A of RARM.list) { if (!A.root.visible || !A.root.parent) continue; A.root.updateMatrixWorld();
    if (!A.cw) A.cw = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    A.shoulder.getWorldPosition(A.cw[0]); A.elbow.getWorldPosition(A.cw[1]); A.wrist.getWorldPosition(A.cw[2]); armTipWorld(A, A.cw[3]);
    for (const [i, r] of [[0, .17], [1, .13], [2, .11]]) { const c = ACAPS[n] || (ACAPS[n] = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0, arm: null }); c.a.copy(A.cw[i]); c.b.copy(A.cw[i + 1]); c.r = r; c.arm = A; n++; } }
  ACAPS.length = n; }
RARM.tick = function (dt) { if (!RARM.list.length && !IRIS.list.length && !LBOX.list.length && !ASPK.live.length) return; dt = Math.min(dt, 1 / 20); RARM.t += dt; let sp = 0, weld = 0;
  for (const A of RARM.list) { const vis = RARM.on; A.root.visible = vis; if (!vis) continue; armUpdate(A, dt); sp = Math.max(sp, A.speed); weld = weld || A.weld; }
  if (ACAB.mesh) { ACAB.mesh.visible = RARM.on && RARM.cables; ACAB.mesh.material.uniforms.uT.value = RARM.t; }
  if (IRIS.list.length) sp = Math.max(sp, IRIS.tick(dt)); if (LBOX.list.length) sp = Math.max(sp, LBOX.tick(dt));
  armCaps(); armSparksTick(dt); armFxTick(dt); armSndTick(sp, weld, dt); };
// reach a point at once (no servo): for set-ups + the frames
RARM.reachNow = function (A, p, app = null) { armLocal(A, p, A.tgt); A.app = app; armIK(A, A.tgt, A.q, app); A.qt = A.q.slice(); A.qv.fill(0); armPose(A); };
RARM.ik = armIK; RARM.fk = armFK; RARM.D = ARMD; RARM.CAB = ACAB; RARM.SPK = ASPK;
// ---- THE BENCH (?sb=armlab): a dark stage, a stub ceiling ring, the arm(s), a rack with an ARMOUR PIECE: reach -> grab -> carry -> place on the
// mannequin's shoulder -> weld (sparks) -> retract, on a loop. The chamber (docs/ASSEMBLY_CHAMBER.md) mounts arms on its own ring with RARM.make.
const ALAB = { built: false, at: new THREE.Vector3(0, 60, -14), /* up in the open sky: nothing of the city inside it */ irisAt: new THREE.Vector3(-1.9, 0, 1.6), dropT: 3, drops: 0, live: [], loop: 0, arms: [], piece: null };
function armLabBuild() { if (ALAB.built) return; ALAB.built = true; const c = ALAB.at, g = new THREE.Group(); g.position.copy(c); scene.add(g); ALAB.g = g;
  const dark = new THREE.MeshStandardMaterial({ color: 0x24252c, roughness: .6, metalness: .4 }), pinkL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2bd6).multiplyScalar(2), toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, .28, 8, 32), dark); ring.rotation.x = Math.PI / 2; ring.position.y = 5; g.add(ring);
  const rl = new THREE.Mesh(new THREE.TorusGeometry(1.42, .04, 6, 48), pinkL); rl.rotation.x = Math.PI / 2; rl.position.y = 4.85; g.add(rl);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, .3, 32), dark); plat.position.y = .15; g.add(plat);
  const pl = new THREE.Mesh(new THREE.TorusGeometry(1.52, .03, 6, 48), pinkL); pl.rotation.x = Math.PI / 2; pl.position.y = .3; g.add(pl);
  // the mannequin stand-in (a column) + the rack with the piece
  const man = new THREE.Mesh(new THREE.CylinderGeometry(.22, .26, 1.7, 12), new THREE.MeshStandardMaterial({ color: 0x8a8f99, roughness: .5, metalness: .3 })); man.position.y = 1.15; g.add(man); ALAB.man = man;
  const rack = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.1, .5), dark); rack.position.set(1.15, .85, 1.05); g.add(rack); ALAB.rack = rack;
  const piece = new THREE.Mesh(raSlab(.32, .16, .26, .3), new THREE.MeshStandardMaterial({ color: 0xe0e0e6, roughness: .4, metalness: .2 }));
  const pp = new THREE.Mesh(raSlab(.33, .06, .12, .3, .008), new THREE.MeshStandardMaterial({ color: 0xd8327f, roughness: .45, metalness: .2 })); pp.position.z = .06; piece.add(pp); ALAB.piece = piece;
  g.add(piece); armLabReset();
  // the ROOM: a dark shell round the bench (back side), pink + cyan light bars on its walls, so the frames read like the chamber, not the street
  const room = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x15141b, roughness: .8, metalness: .2, side: THREE.BackSide })); room.position.y = 4; g.add(room);
  const fsh = new THREE.Shape(); fsh.absarc(0, 0, 9, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(ALAB.irisAt.x, -ALAB.irisAt.z, .9, 0, Math.PI * 2, true); /* exactly 2 pi: 6.2832 overlaps the start and the triangulation drops most of the floor */ fsh.holes.push(hole);
  const fl = new THREE.Mesh(new THREE.ShapeGeometry(fsh, 24), new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: .55, metalness: .5 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .02; g.add(fl);
  const cyL = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x19f2ff).multiplyScalar(1.6), toneMapped: false });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.4, .12), i % 3 ? pinkL : cyL); b.position.set(Math.sin(a) * 8.8, 3, Math.cos(a) * 8.8); g.add(b); }
  // her floor: a solid slab (STATIC) under the room, and she starts on it (the bench is a place to walk round, not only a camera)
  if (typeof STATIC !== 'undefined') STATIC.push({ min: new THREE.Vector3(c.x - 8, c.y - 1, c.z - 8), max: new THREE.Vector3(c.x + 8, c.y + .02, c.z + 8), m: null, surf: 'metal' });
  if (typeof player !== 'undefined' && player.pos) { player.pos.set(c.x - .5, c.y + .1, c.z + 4.5); if (player.vel) player.vel.set(0, 0, 0); }
  if (RARM.box) { ALAB.row = true; man.visible = rack.visible = piece.visible = plat.visible = pl.visible = ring.visible = rl.visible = false; ALAB.boxes = ['drum', 'capsule', 'rail'].map((k, i) => { const X = LBOX.make(k, { at: new THREE.Vector3(c.x + (i - 1) * 1.6, c.y + .02, c.z + .9) }); X.landed = true; X.autoOpen = 2 + i * .6; return X; }); return; }
  if (RARM.row) { ALAB.row = true; man.visible = rack.visible = piece.visible = plat.visible = pl.visible = ring.visible = rl.visible = false;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.4, .3, .5), dark); beam.position.set(0, 5.1, 0); g.add(beam);
    RARM.KINDS.forEach((k, i) => { const x = (i - 2.5) * 1.3, A = RARM.make(k, { at: new THREE.Vector3(c.x + x, c.y + 4.95, c.z), yaw: Math.PI / 2 + .25, home: new THREE.Vector3(-.15, -2.2, -1.25) }); ALAB.arms.push(A); A.gripT = .3; });
    return; }
  ALAB.iris = IRIS.make({ at: c.clone().add(ALAB.irisAt).setY(c.y + .02), r: .8, depth: 2.6 });
  const A = RARM.make('claw', { at: new THREE.Vector3(c.x + 1.5, c.y + 5, c.z), yaw: -Math.PI / 2, home: new THREE.Vector3(0, -1.5, -.9) }); ALAB.arms.push(A); }
function armLabReset() { const P = ALAB.piece; ALAB.g.attach(P); P.position.set(1.15, 1.45 + .13, 1.05); P.rotation.set(0, -.6, 0); }
function armLabDrops(dt) { const I = ALAB.iris; if (!I) return;
  if (RARM.irisB) { ALAB.cyc = (ALAB.cyc || 0) + dt; const ph = Math.floor(ALAB.cyc / 2.5) % 4; I.apT = [0, .5, 1, .5][ph]; return; } /* &iris=1: shut / half / open / half, 2.5 s each */ ALAB.dropT -= dt; if (ALAB.dropT > 0 || I.st !== 'shut') return; ALAB.dropT = 9;
  for (const L of ALAB.live.splice(0)) armLabGone(L); const K = ['drum', 'capsule', 'rail', 'drum', 'capsule', 'crate', 'barrel']; I.autoOpen = 1.2; I.drop(K[ALAB.drops++ % K.length], (I2, L) => { if (L) ALAB.live.push(L); }); ALAB.dropT = 9; }
function armLabGone(L) { try { if (L.g) { scene.remove(L.g); if (typeof PROPS !== 'undefined') { const i = PROPS.findIndex(R => R.g === L.g); if (i >= 0) { const R = PROPS[i]; R.alive = false; PROPS.splice(i, 1); const j = STATIC.indexOf(R.st); if (j >= 0) STATIC.splice(j, 1); } } }
  if (L.x) { const X = L.x; X.root.parent && X.root.parent.remove(X.root); const i = LBOX.list.indexOf(X); if (i >= 0) LBOX.list.splice(i, 1); if (X.st0) { const j = STATIC.indexOf(X.st0); if (j >= 0) STATIC.splice(j, 1); } }
  if (L.b) { L.b.alive = false; const i = barrels.indexOf(L.b); if (i >= 0) barrels.splice(i, 1); if (L.b.m) scene.remove(L.b.m); } } catch (e) {} }
function armLabLoop() { if (ALAB.boxes) { for (const X of ALAB.boxes) if (X.st === 'done' && X.t > 4) Object.assign(X, { st: 'idle', of: 0, k: 0, spinV: 0, landT: 0, t: 0 }); }
  if (ALAB.row) return; const A = ALAB.arms[0]; if (!A || A.cur || A.steps.length) return; const g = ALAB.g, W = v => g.localToWorld(v.clone());
  const grab = W(new THREE.Vector3(1.15, 1.58 + .02, 1.05)), put = W(new THREE.Vector3(.28, 1.75, .05)), weld = W(new THREE.Vector3(.3, 1.65, .12));
  A.play([{ go: 'wait', t: .6 }, { go: 'reach', p: grab, up: .25, app: .15 }, { go: 'reach', p: grab, t: .45, arc: 0, app: .05 }, { go: 'grab', obj: ALAB.piece }, { go: 'wait', t: .25 },
    { go: 'reach', p: put, up: .1, arc: .45, app: .5 }, { go: 'place', p: put, t: .5, arc: 0, app: .55, into: ALAB.man }, { go: 'reach', p: weld.clone().add(new THREE.Vector3(.02, .02, .07)), t: .4, arc: .05, app: .9 }, { go: 'weld', t: 1.8, at: weld, floor: g.position.y + .3 },
    { go: 'retract', t: 1.2 }, { go: 'wait', t: 1.2 }, { go: 'call', f: () => armLabReset() }]); }
function armsTick(dt) { if (ACH.g && (typeof CHB === 'undefined' || CHB.g !== ACH.g || !CHB.live)) armChamberFree(); /* the title's arms leave with the title (they kept ticking in play, unseen) */ armHostPlay(); ARMMAT.userData.U.uSelf.value = .14; if (RARM.lab && RARM.on) { try { armLabBuild(); armLabLoop(); armLabDrops(Math.min(dt, .05)); } catch (e) { if (!RARM.err) { RARM.err = 1; console.warn('armlab', e); } } }
  try { RARM.tick(dt); } catch (e) { if (!RARM.err) { RARM.err = 1; console.warn('arms', e); } } }
// ---- PERF PANEL (MISC): every switch
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const sw = (lbl, key, after) => { const b = document.createElement('button'), lb = () => b.textContent = lbl + ' ' + (RARM[key] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RARM[key] = !RARM[key]; armsSave(); lb(); if (after) after(); }); perfRow('MISC', b); };
  sw('ARMS', 'on'); sw('ARM STRIPS', 'strips'); sw('ARM CABLES', 'cables'); sw('ARM IDLE', 'idle'); sw('ARM SOUND', 'sfx'); sw('ARM SPARKS', 'sparks');
  sw('ARM SHADOWS', 'shadows', () => { for (const A of RARM.list) A.body.castShadow = RARM.shadows; });
  const d = document.createElement('button'); d.textContent = 'ARM LAB (?sb=armlab)'; d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./index.html?sb=armlab&go=1'); }); perfRow('MISC', d);
  if (window.JAX) window.JAX.arms = { RARM, ALAB, ACAB, ASPK }; }, 0);
// ================================================================ THE FLOOR IRIS (his sheet: the platform's porthole; "loot drops come up through it")
// IRIS.make({ at: floor centre (world), r: the opening's radius, depth: the shaft, parent }) -> iris: { root, open(), close(), drop('crate' | 'barrel'), st }
//  * the RIM: a lathed collar (worn gunmetal, a hazard-striped bevel, an orange lip) whose top lip overhangs the blade pockets.
//  * THE BLADES (IRIS.n, one InstancedMesh): wedges, each pinned at the rim; open = every blade swings about its pin out under the lip (a camera iris).
//  * the RIM LIGHT: a ring strip with a CHASE running round (the arms' strip material: the pulse runs round instead of down), faster when it works.
//  * BELOW: the shaft (dark walls, cyan light ribs), the LIFT (a plate on a piston), and the LIGHT SPILL: an additive column fading upward (no ball).
//  * THE DROP: warn (the chase races, a blip) -> blades open -> the lift brings the crate / barrel up into the light -> the blades close round the
//    piston -> the piston drops away -> the crate lands on the shut blades (clunk) -> the blades close all the way, the light dies -> it's LOOT
//    (a breakable 05g crate / a 01 red barrel). Floor note: whatever floor the iris sits in needs a hole of radius r + .1 and `depth` m of room under it.
// Draws: shut = rim + rim light + blades (3); while open + the shaft, the lift, the spill, the crate.
const IRIS = { n: 9, list: [], sgn: -1, swMax: 1.2 };
const _iM = new THREE.Matrix4(), _iQ = new THREE.Quaternion(), _iP = new THREE.Vector3(), _iY = new THREE.Vector3(0, 1, 0), _iS = new THREE.Vector3(1, 1, 1);
IRIS.make = function (o = {}) { const r = o.r || .8, depth = o.depth || 2.6, n = IRIS.n, root = new THREE.Group(); root.name = 'iris'; if (o.at) root.position.copy(o.at); (o.parent || scene).add(root);
  const W = r * .62; /* the rim's width (it hides the open blades) */
  // THE PAD (his floor_pad.webp): round the blades a RECESSED BAND (radial seams, the PINK NEON RING in it), then an OUTER RING of 8 chamfered blocks:
  // hazard-striped (yellow / black) on the diagonals, raised TAB blocks at N / E / S / W with an amber light on top + a pink bar in the outer face; a dark
  // mechanical ring under them. Every piece in the pad's frame, merged: ONE body mesh (the arms' material) + ONE glow mesh (the ring chases round).
  const PB = [], PG = [], R1 = r * 1.48, R2 = r * 1.93, R3 = r * 2.08, gd = (g, c) => { const t = armTag(g, c); return t; };
  const sector = (ra, rb, a0, a1, h, y0, bev = .012) => { const sh = new THREE.Shape(), n = Math.max(3, Math.ceil((a1 - a0) / .12));
    if (a1 - a0 > 6.28) { sh.absarc(0, 0, rb, 0, Math.PI * 2, false); const hl = new THREE.Path(); hl.absarc(0, 0, ra, 0, Math.PI * 2, true); sh.holes.push(hl); }
    else { sh.moveTo(Math.cos(a0) * ra, Math.sin(a0) * ra); for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; sh.lineTo(Math.cos(a) * rb, Math.sin(a) * rb); }
    for (let k = n; k >= 0; k--) { const a = a0 + (a1 - a0) * k / n; sh.lineTo(Math.cos(a) * ra, Math.sin(a) * ra); } }
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.002, h - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 48 });
    g.rotateX(-Math.PI / 2); g.translate(0, y0 + bev, 0); return g; };
  PB.push(gd(armXf(new THREE.CylinderGeometry(r, r, .2, 24, 1, true), 0, -.06, 0), RAC.dark)); /* the bore wall */
  const DR = [gd(sector(r, R1, 0, 6.2832, .035, .06, .006), LBC.dark)]; /* THE DRIVE RING: the recessed band over the blade pockets, it TURNS to drive them */
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832 + Math.PI / 8; DR.push(gd(armXf(new THREE.BoxGeometry(R1 - r - .02, .012, .02), Math.cos(a) * (r + R1) / 2, .1, -Math.sin(a) * (r + R1) / 2, 0, a), LBC.deep));
    DR.push(gd(armXf(new THREE.CylinderGeometry(.018, .018, .02, 6), Math.cos(a + .2) * (R1 - .04), .1, -Math.sin(a + .2) * (R1 - .04)), LBC.orange)); }
  const drive = new THREE.Mesh(mergeGeometries(DR.map(g => g.index ? g.toNonIndexed() : g)), ARMMAT); drive.name = 'irisDrive'; root.add(drive);
  PB.push(gd(sector(R1, R2 + .02, 0, 6.2832, .07, .0, .006), LBC.deep)); /* the dark mechanical ring under the blocks */
  for (let k = 0; k < 8; k++) { const tab = k % 2 === 0, ac = k / 8 * 6.2832 + Math.PI / 2, span = tab ? .42 : .62, a0 = ac - span / 2, a1 = ac + span / 2;
    PB.push(gd(sector(R1 + .02, tab ? R3 : R2, a0, a1, tab ? .2 : .15, 0, .014), tab ? LBC.body2 : LBC.body));
    if (tab) { const am = armXf(new THREE.BoxGeometry(.09, .02, .045), Math.cos(ac) * (R1 + R3) / 2, .205, -Math.sin(ac) * (R1 + R3) / 2, 0, ac + Math.PI / 2); am.userData.k = .1; PG.push([am, LBC.orange.clone().multiplyScalar(1.6), .15 + k * .1]);
      const pb = armXf(new THREE.BoxGeometry(.16, .035, .012), Math.cos(ac) * (R3 + .004), .09, -Math.sin(ac) * (R3 + .004), 0, ac + Math.PI / 2); PG.push([pb, RAC.gPink, .3 + k * .1]); }
    else { /* the hazard inlay: an annular plate on top, striped by triangle (yellow / dark) */ let hz = sector(R1 + .07, R2 - .05, a0 + .06, a1 - .06, .012, .15, 0); if (hz.index) hz = hz.toNonIndexed(); armTag(hz, LBC.orange);
      const p = hz.attributes.position, c = hz.attributes.color; for (let i = 0; i < p.count; i += 3) { let cx = 0, cz = 0; for (let j = 0; j < 3; j++) { cx += p.getX(i + j); cz += p.getZ(i + j); } cx /= 3; cz /= 3;
        const along = (-Math.sin(ac) * cx - Math.cos(ac) * cz) * 9 + (Math.cos(ac) * cx - Math.sin(ac) * cz) * 4; const col = (Math.floor(along) & 1) ? LBC.yellow : LBC.deep; for (let j = 0; j < 3; j++) c.setXYZ(i + j, col.r, col.g, col.b); }
      PB.push(hz); } }
  const rim = new THREE.Mesh(mergeGeometries(PB.map(g => { if (g.index) g = g.toNonIndexed(); return g; })), ARMMAT); rim.name = 'irisRim'; root.add(rim);
  // the RIM LIGHT (the pink neon ring in the band, aK round it: the chase) + the tabs' amber lights + pink bars: one glow mesh
  const gl = [], ring = new THREE.TorusGeometry(r * 1.25, .026, 4, 64).rotateX(Math.PI / 2).translate(0, .105, 0).toNonIndexed(), rp = ring.attributes.position, rk = new Float32Array(rp.count);
  for (let i = 0; i < rp.count; i++) rk[i] = (Math.atan2(rp.getZ(i), rp.getX(i)) / 6.2832 + .5) * 2;
  gl.push(armTag(ring, RAC.gPink)); gl[0].setAttribute('aK', new THREE.BufferAttribute(rk, 1));
  for (const [g, c, k] of PG) { const t = armTag(g.index ? g.toNonIndexed() : g, c); t.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(t.attributes.position.count).fill(k), 1)); gl.push(t); }
  const rimGm = armGlowMat(), rimL = new THREE.Mesh(mergeGeometries(gl), rimGm); rimL.name = 'irisRimLight'; root.add(rimL);
  // the BLADES (his: the classic sci-fi IRIS HATCH): each a curved SICKLE bounded by two SPIRAL edges (angle grows with radius), a little over 1/n of the
  // turn + an overlap; shut, their curved edges meet in a tight spiral at the centre. Each pivots on a PIN at its outer trailing corner; open = all swing
  // in unison out under the band (the drive ring turns with them). Made in its PIN's frame, n instances.
  const da = 6.2832 / n, sh = new THREE.Shape(), seg = 10, R = r * 1.04, cw = 1.05, ov = da * .45, eA = q => 0 + cw * q, eB = q => da + ov + cw * q;
  const aP = eB(1) - .06, pin = new THREE.Vector2(Math.cos(aP) * R * .97, Math.sin(aP) * R * .97), P = (rr, a) => [Math.cos(a) * rr - pin.x, Math.sin(a) * rr - pin.y];
  sh.moveTo(...P(0.001, 0)); for (let k = 1; k <= seg; k++) { const q = k / seg; sh.lineTo(...P(R * q, eA(q))); }
  for (let k = 1; k <= 6; k++) { const a = eA(1) + (eB(1) - eA(1)) * k / 6; sh.lineTo(...P(R, a)); }
  for (let k = seg - 1; k >= 1; k--) { const q = k / seg; sh.lineTo(...P(R * q, eB(q))); } sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1 }); bg.rotateX(-Math.PI / 2);
  armTag(bg, RAC.shell2); { const p = bg.attributes.position, c = bg.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + pin.x, z = -(p.getZ(i)) + pin.y, rr = Math.hypot(x, z);
      const col = rr > r * .95 ? LBC.deep : (Math.abs(rr - r * .62) < .025 && p.getY(i) > .03 ? LBC.deep : LBC.body); c.setXYZ(i, col.r, col.g, col.b); }
    const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 1.5); }
  const blades = new THREE.InstancedMesh(bg, ARMMAT, n); blades.name = 'irisBlades'; root.add(blades);
  // BELOW: the shaft walls (inside faces), the ribs, the lift (plate + piston), the light spill
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, depth, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: .7, metalness: .4, side: THREE.BackSide })); shaft.position.y = -depth / 2 - .1; root.add(shaft);
  const ribs = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; ribs.push(armTag(armXf(new THREE.BoxGeometry(.04, depth * .8, .04), Math.cos(a) * (r - .03), -depth / 2 - .1, Math.sin(a) * (r - .03)), i % 2 ? RAC.gCyan : RAC.gPink)); }
  ribs.push(armTag(armXf(new THREE.CircleGeometry(r * .98, 18), 0, -depth - .05, 0, -Math.PI / 2), new THREE.Color(.16, .5, .62))); for (const g of ribs) g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.5), 1));
  const ribM = new THREE.Mesh(mergeGeometries(ribs), rimGm); ribM.name = 'irisShaftLight'; root.add(ribM);
  const lift = new THREE.Group(); lift.name = 'irisLift'; root.add(lift);
  const lg2 = [armTag(armXf(new THREE.CylinderGeometry(r * .78, r * .82, .1, 18), 0, -.05, 0), RAC.gun), armTag(armXf(new THREE.CylinderGeometry(r * .8, r * .8, .02, 18), 0, -.005, 0), RAC.shell2), armTag(armXf(new THREE.TorusGeometry(r * .62, .02, 4, 24), 0, .005, 0, Math.PI / 2), RAC.orange),
    armTag(armXf(new THREE.CylinderGeometry(.11, .11, depth + .5, 10), 0, -.1 - (depth + .5) / 2, 0), RAC.steel), armTag(armXf(new THREE.CylinderGeometry(.16, .16, .14, 10), 0, -.17, 0), RAC.dark)];
  const liftM = new THREE.Mesh(mergeGeometries(lg2), ARMMAT); liftM.name = 'irisLiftBody'; lift.add(liftM);
  const spillM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(0xff4fe0) }, uC2: { value: new THREE.Color(0x30f0ff) } },
    vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main() { vU = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK, uT; uniform vec3 uC, uC2; varying vec2 vU; varying vec3 vN, vV; void main() { float h = vU.y; float f = pow(1. - h, 2.2) * uK; float edge = pow(1. - abs(dot(vN, vV)), 1.5);\n float ripple = .75 + .25 * sin(h * 18. - uT * 6. + vU.x * 12.56);\n gl_FragColor = vec4(mix(uC2, uC, h) * f * (.25 + .75 * edge) * ripple * 1.6, 1.); }' });
  if (!IRIS.spillMat) IRIS.spillMat = spillM;
  const spill = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * .95, 3.2, 20, 1, true), spillM); spill.position.y = 1.6 + .05; spill.name = 'irisSpill'; spill.renderOrder = 5; root.add(spill);
  const I = { root, r, W, depth, n, blades, rim, drive, rimL, rimGm, shaft, ribM, lift, spill, spillM, ap: 0, apT: 0, apV: 0, lightK: 0, lightT: 0, liftY: -depth - .1, liftT: -depth - .1, st: 'shut', t: 0, load: null, kind: null, onDone: null, act: 0, pin };
  I.open = () => { I.apT = 1; I.lightT = 1; }; I.close = () => { I.apT = 0; I.lightT = 0; }; I.drop = (kind = 'crate', done) => irisDrop(I, kind, done);
  irisPose(I); IRIS.list.push(I); return I; };
/* the aperture ap (0 shut .. 1 open) -> each blade's swing about its pin; ap -> the radius left open ~ r * ap */
function irisPose(I) { const n = I.n, r = I.r, sw = IRIS.sgn * IRIS.swMax * (1 - Math.cos(clamp(I.ap, 0, 1) * Math.PI)) / 2; if (I.drive) I.drive.rotation.y = IRIS.sgn * I.ap * .55;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; _iQ.setFromAxisAngle(_iY, -a); const px = I.pin.x, pz = I.pin.y; const ca = Math.cos(a), sa = Math.sin(a);
    _iP.set(px * ca - pz * sa, .012 - i * .0012, -(px * sa + pz * ca)); const q2 = new THREE.Quaternion().setFromAxisAngle(_iY, a - sw); /* the pin sits at +a round the ring: the blade turns with it, then swings by sw about its pin */ _iM.compose(_iP, q2, _iS); I.blades.setMatrixAt(i, _iM); }
  I.blades.instanceMatrix.needsUpdate = true; const vis = I.ap > .01 || I.lightK > .01 || I.liftY > -I.depth; I.shaft.visible = I.ribM.visible = I.lift.visible = vis; I.spill.visible = I.lightK > .01; }
function irisDrop(I, kind, done) { if (I.st !== 'shut' && I.st !== 'idle') return false; I.kind = kind; I.onDone = done || null; I.st = 'warn'; I.t = 0; I.liftY = I.liftT = -I.depth - .1;
  const w = I.root.getWorldPosition(new THREE.Vector3());
  if (kind === 'drum' || kind === 'capsule' || kind === 'rail') { const X = LBOX.make(kind, { at: I.root.position.clone().setY(I.root.position.y - I.depth), parent: I.root.parent }); X.root.rotation.y = I.root.rotation.y; X.autoOpen = I.autoOpen; I.load = { x: X, off: 0 }; }
  else if (kind === 'barrel' && typeof addBarrel === 'function') { addBarrel(w.x, w.z, w.y - I.depth); const b = barrels[barrels.length - 1]; I.load = { b, off: .55 }; }
  else { const g = typeof lootCrate === 'function' ? lootCrate(w.x, w.y - I.depth, w.z) : new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), ARMMAT); I.load = { g, off: .45 }; }
  try { if (typeof sfxBeep === 'function' && RARM.sfx) sfxBeep(1200, .05); } catch (e) {} return true; }
function irisLoadY(I, y) { const L = I.load; if (!L) return; const w = I.root.getWorldPosition(_iP); if (L.g) L.g.position.y = w.y + y + L.off; if (L.b) L.b.pos.y = w.y + y + L.off; if (L.x) L.x.root.position.y = I.root.position.y + y + L.off; }
function irisTick(I, dt) { I.t += dt; const S = I.st, lift0 = -I.depth - .1, up = .35;
  if (S === 'warn' && I.t > .7) { I.st = 'open'; I.t = 0; I.open(); }
  if (S === 'open' && I.ap > .97) { I.st = 'rise'; I.t = 0; I.liftT = up; armClunk(.7); }
  if (S === 'rise' && Math.abs(I.liftY - up) < .01) { I.st = 'hold'; I.t = 0; armClunk(.5); }
  if (S === 'hold' && I.t > .45) { I.st = 'clamp'; I.t = 0; I.apT = .17 / I.r * 1.1; }
  if (S === 'clamp' && Math.abs(I.ap - I.apT) < .02) { I.st = 'sink'; I.t = 0; I.liftT = lift0; I.fall = { y: up, v: 0 }; armClunk(.6); }
  if (S === 'sink') { const F = I.fall; if (F) { F.v -= 9.8 * dt; F.y += F.v * dt; const top = .075; if (F.y <= top) { F.y = top; if (F.v < -1) { armClunk(1); try { if (RARM.sfx && typeof sfxThud === 'function') sfxThud(); } catch (e) {} const w = I.root.getWorldPosition(new THREE.Vector3()); armSpark(w.setY(w.y + .1), 10, null, w.y); } F.v = 0; } irisLoadY(I, F.y); }
    if (I.t > .45) { I.apT = 0; I.lightT = 0; } if (I.t > 1.4) { I.st = 'shut'; irisLand(I); } }
  if (S === 'rise' || S === 'hold' || S === 'clamp' || S === 'warn' || S === 'open') irisLoadY(I, Math.max(I.liftY, lift0) );
  // the servos: aperture + light + lift (a new aperture goal = a CLUNK as the drive engages + a HISS)
  if (I.apT !== I.lastApT) { if (I.lastApT != null) { armClunk(.7); armHiss(1); } I.lastApT = I.apT; }
  const w = 9, z = .8; I.apV += (w * w * (I.apT - I.ap) - 2 * z * w * I.apV) * dt; I.ap = clamp(I.ap + I.apV * dt, 0, 1);
  I.lightK += (I.lightT - I.lightK) * (1 - Math.exp(-(I.lightT > I.lightK ? 4 : 2) * dt));
  const ly = I.liftT - I.liftY; I.liftY += clamp(ly, -dt * (S === 'sink' ? 4 : 1.9), dt * 1.9) ; I.lift.position.y = I.liftY;
  I.act += ((S !== 'shut' ? 1 : 0) - I.act) * (1 - Math.exp(-4 * dt)); const U = I.rimGm.userData.U; U.uT.value = RARM.t * (1 + I.act * 1.5); U.uAct.value = .35 + I.act * .65 + (S === 'warn' ? .6 * (Math.sin(I.t * 30) > 0) : 0); U.uOn.value = RARM.strips ? 1 : 0;
  I.spillM.uniforms.uK.value = I.lightK * (.6 + .4 * I.ap); I.spillM.uniforms.uT.value = RARM.t; irisPose(I); return Math.abs(I.apV) + Math.abs(ly) * 2; }
/* landed: the presentation becomes real loot (a 05g breakable crate, the barrel is already live) */
function irisLand(I) { const L = I.load; I.load = null; if (L && L.g && typeof PROPS !== 'undefined' && typeof STATIC !== 'undefined') { const p = L.g.position, y = p.y - .45;
    const st = { min: new THREE.Vector3(p.x - .45, y, p.z - .45), max: new THREE.Vector3(p.x + .45, y + .9, p.z + .45), m: null, surf: 'metal' }; STATIC.push(st);
    PROPS.push({ g: L.g, st, hp: 2, id: 'crate', alive: true, c: new THREE.Vector3(p.x, y + .45, p.z), home: p.clone(), test: 1 }); }
  if (L && L.x) { L.x.landed = true; L.x.landT = 0; }
  if (L && L.x && typeof STATIC !== 'undefined' && L.x.root.parent === scene) { const X = L.x, p = X.root.position, h = X.kind === 'capsule' ? 1.4 : X.kind === 'rail' ? .6 : .9, hw = X.kind === 'rail' ? .55 : .5;
    X.st0 = { min: new THREE.Vector3(p.x - hw, p.y, p.z - hw), max: new THREE.Vector3(p.x + hw, p.y + h, p.z + hw), m: null, surf: 'metal' }; STATIC.push(X.st0); X.landed = true; X.landT = 0; }
  if (I.onDone) try { I.onDone(I, L); } catch (e) {} }
RARM.iris = IRIS; IRIS.tick = dt => { let sp = 0; for (const I of IRIS.list) sp = Math.max(sp, irisTick(I, dt)); return sp; };
// ================================================================ HIS LOOT BOXES (images/reference/assembly_chamber/lootbox_drum.webp, lootbox_capsule.webp, crate_rail.webp:
// "the last two are ideas for a loot box"): what rises through the IRIS.
//  * DRUM (common): a chamfered purple-grey octagonal drum on a plinth, a pink neon ring on top (in a dark pipe ring, a cyan pad at the front), pink light
//    slots on its sides, a dark front plate with HIS BUNNY + "03" + slashes, hazard stripes, an orange LATCH, cyan pads + a pink bar on the plinth.
//  * CAPSULE (rare): the same base + a crown, a cyan GLASS TUBE between them with a holographic bunny turning inside.
//  * RAIL CRATE: a purple equipment crate with a yellow pipe rail on top (a drop / set dressing variant).
//  ONE RIG each (base > lid > ring, latch, glass): body + strips skinned (2 draws) + the front plate (1); the capsule adds the glass + the holo (2).
//  OPEN (box.open(), or she walks up to it): the latch POPS, the ring spins up, the lid lifts + turns (the capsule's glass slides down into the base and
//  the bunny rises), light spills out of it -- then the loot pops (05g lootRoll: the drum rolls the crate table twice, the capsule the tank table x3).
const LBOX = { list: [], near: 1.7 };
const LBC = { body: new THREE.Color(0x6f5a76), body2: new THREE.Color(0x85708c), dark: new THREE.Color(0x35293b), deep: new THREE.Color(0x241b29), orange: new THREE.Color(0xf0a020),
  yellow: new THREE.Color(0xf2b31c), pink: RAC.gPink, cyan: RAC.gCyan };
// the front plate's decal: his bunny (an angry face, two tall ears), "03", the slashes -- pink on a dark plate (one canvas, shared)
const LBDECAL = (() => { const W = 128, H = 160, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g || !g.fillRect) return null;
  g.fillStyle = '#2a2030'; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a3a52'; g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8);
  const pk = '#ff7ae6'; g.fillStyle = pk; g.save(); g.translate(64, 52);
  for (const sx of [-1, 1]) { g.save(); g.translate(sx * 11, -18); g.rotate(sx * .18); g.beginPath(); g.ellipse(0, -12, 6.5, 17, 0, 0, 6.283); g.fill(); g.restore(); }
  g.beginPath(); g.ellipse(0, 6, 22, 17, 0, 0, 6.283); g.fill(); g.fillStyle = '#2a2030';
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 15, 0); g.lineTo(sx * 5, 4); g.lineTo(sx * 13, 6); g.closePath(); g.fill(); }
  g.beginPath(); g.moveTo(-3, 13); g.lineTo(3, 13); g.lineTo(0, 16); g.fill(); g.restore();
  g.fillStyle = pk; g.font = 'bold 40px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('03', 64, 124);
  for (let k = 0; k < 4; k++) { g.beginPath(); const x = 30 + k * 18; g.moveTo(x, 148); g.lineTo(x + 10, 136); g.lineTo(x + 16, 136); g.lineTo(x + 6, 148); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const LBHOLO = (() => { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); if (!g || !g.fillRect) return null; g.clearRect(0, 0, N, N);
  g.fillStyle = '#8ff8ff'; g.save(); g.translate(64, 62); for (const sx of [-1, 1]) { g.save(); g.translate(sx * 12, -20); g.rotate(sx * .18); g.beginPath(); g.ellipse(0, -12, 7, 18, 0, 0, 6.283); g.fill(); g.restore(); }
  g.beginPath(); g.ellipse(0, 6, 24, 18, 0, 0, 6.283); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 16, 0); g.lineTo(sx * 5, 4); g.lineTo(sx * 14, 6); g.closePath(); g.fill(); } g.restore();
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#8ff8ff'; for (let k = 0; k < 4; k++) { const x = 36 + k * 15; g.beginPath(); g.moveTo(x, 116); g.lineTo(x + 8, 104); g.lineTo(x + 13, 104); g.lineTo(x + 5, 116); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; for (let y = 0; y < N; y += 4) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y, N, 1.5); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const LBM = { decal: new THREE.MeshStandardMaterial({ map: LBDECAL, roughness: .55, metalness: .2, emissive: new THREE.Color(0xffffff), emissiveMap: LBDECAL, emissiveIntensity: .55 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x7ff6ff, transparent: true, opacity: .22, roughness: .1, metalness: .1, depthWrite: false, side: THREE.DoubleSide }),
  holo: new THREE.MeshBasicMaterial({ map: LBHOLO, color: new THREE.Color(1.6, 1.6, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }) };
LBM.decal.name = 'lboxDecal'; LBM.glass.name = 'lboxGlass'; LBM.holo.name = 'lboxHolo';
/* skin a parts list ([geo, bone, colour, 'glow'?]) onto a bone tree: body + strips, 2 SkinnedMeshes, one skeleton (the arms' recipe, for props) */
function raSkin(root, rootBone, bones, parts, R = 1.2) { root.add(rootBone); root.updateMatrixWorld(true); const bi = new Map(bones.map((b, i) => [b, i]));
  const geoOf = glow => { const L = []; for (const [g0, bone, col, kd] of parts) { if ((kd === 'glow') !== glow) continue; const g = armTag(g0.clone().applyMatrix4(bone.matrixWorld), col), n = g.attributes.position.count;
      const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), j = bi.get(bone); for (let i = 0; i < n; i++) { si[i * 4] = j; sw[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      if (glow) { const K0 = g0.userData.K, idx = g0.index ? g0.index.array : null, K = new Float32Array(n); for (let i = 0; i < n; i++) K[i] = K0 ? K0[idx ? idx[i] : i] : .5; g.setAttribute('aK', new THREE.BufferAttribute(K, 1)); }
      L.push(g); } return L.length ? mergeGeometries(L) : null; };
  const skel = new THREE.Skeleton(bones), body = new THREE.SkinnedMesh(geoOf(false), ARMMAT); body.add(rootBone); root.add(body); body.bind(skel);
  const gm = armGlowMat(), glow = new THREE.SkinnedMesh(geoOf(true), gm); root.add(glow); glow.bind(skel, body.matrixWorld);
  for (const m of [body, glow]) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, R * .5, 0), R); m.castShadow = false; } body.castShadow = RARM.shadows;
  return { body, glow, gm, skel }; }
/* an octagon-faced glow pad / strip on face k (0 = front +Z, counter-clockwise by 45 deg) of an octagon of apothem ap */
function lbPad(parts, bone, ap, k, y, w, h, col, kk = .5) { const g = new THREE.BoxGeometry(w, h, .014); const a = k * Math.PI / 4; armXf(g, Math.sin(a) * (ap + .006), y, Math.cos(a) * (ap + .006), 0, a);
  g.userData.K = new Float32Array(g.attributes.position.count).fill(kk); parts.push([g, bone, col, 'glow']); }
function lbBox(parts, bone, ap, k, y, w, h, d, col) { const a = k * Math.PI / 4; parts.push([armXf(new THREE.BoxGeometry(w, h, d), Math.sin(a) * (ap + d / 2 - .01), y, Math.cos(a) * (ap + d / 2 - .01), 0, a), bone, col]); }
function lbHaz(parts, bone, x, y, z, w, h, n = 3) { parts.push([armXf(new THREE.BoxGeometry(w, h, .012), x, y, z), bone, LBC.deep]);
  for (let i = 0; i < n; i++) parts.push([armXf(new THREE.BoxGeometry(w / (n * 2), h * 1.25, .016), x - w / 2 + (i + .5) * w / n, y, z + .002, 0, 0, .7), bone, LBC.orange]); }
LBOX.make = function (kind = 'drum', o = {}) { const root = new THREE.Group(); root.name = 'lbox_' + kind; const B = n => { const b = new THREE.Bone(); b.name = n; return b; };
  const base = B('base'), lid = B('lid'), ring = B('ring'), latch = B('latch'), glass = B('glass'); base.add(lid); lid.add(ring); base.add(latch); base.add(glass);
  const bones = [base, lid, ring, latch, glass], parts = []; const X = { kind, root, base, lid, ring, latch, glass, st: 'idle', t: 0, of: 0, spin: 0, spinV: 0, k: 0, holo: null, glassM: null, rolls: 0, top: 1 };
  if (kind === 'drum' || kind === 'capsule') { const cap = kind === 'capsule', bodyTop = cap ? .5 : .66, ap = .45;
    // the PLINTH: a wider octagon, a pink bar front + back, cyan pads at the diagonals
    parts.push([armXf(raSlab(1.14, 1.14, .12, .29, .015), 0, .06, 0), base, LBC.body2]); parts.push([armXf(raSlab(1.04, 1.04, .05, .29, .01), 0, .145, 0), base, LBC.dark]);
    lbPad(parts, base, .54, 0, .065, .3, .045, LBC.pink, .1); lbPad(parts, base, .54, 4, .065, .3, .045, LBC.pink, .6); for (const k of [1, 3, 5, 7]) lbPad(parts, base, .54, k, .065, .1, .03, LBC.cyan, .3);
    // the DRUM body: octagonal, side panels with pink light slots, the dark front plate frame, hazard ticks, the latch seat
    parts.push([armXf(raSlab(.92, .92, bodyTop - .17, .29, .016), 0, (bodyTop + .17) / 2, 0), base, LBC.body]);
    for (const k of [1, 2, 6, 7, 3, 5]) { lbBox(parts, base, ap * .97, k, (bodyTop + .17) / 2, .24, bodyTop - .26, .04, LBC.body2); lbPad(parts, base, ap * .97 + .03, k, (bodyTop + .17) / 2 + .02, .05, (bodyTop - .17) * .5, LBC.pink, .2 + k * .1); }
    lbBox(parts, base, ap, 0, cap ? .33 : .3, .3, cap ? .26 : .22, .045, LBC.body2); lbHaz(parts, base, -.1, .21, ap + .035, .12, .04, 2); lbHaz(parts, base, .1, .21, ap + .035, .12, .04, 2);
    parts.push([armXf(new THREE.BoxGeometry(.08, .1, .03), 0, .34, ap + .045), latch, LBC.orange]); parts.push([armXf(new THREE.BoxGeometry(.045, .04, .035), 0, .34, ap + .05), latch, LBC.deep]); latch.position.set(0, .4, ap + .02);
    for (const p of parts.slice(-2)) p[0].translate(0, -.4, -(ap + .02));
    if (!cap) { /* the plate (decal) on the upper body, hazard ticks either side */ lbHaz(parts, base, -.2, .55, ap + .02, .1, .05, 2); lbHaz(parts, base, .2, .55, ap + .02, .1, .05, 2); }
    // the LID (crown): a thick octagon band with 8 clamp blocks + light slots, the top disc, the dark PIPE RING with the pink NEON RING inside, a cyan pad at the front
    const L0 = cap ? 1.12 : bodyTop; lid.position.y = L0;
    parts.push([armXf(raSlab(1.02, 1.02, .14, .29, .016), 0, .07, 0), lid, LBC.body2]); parts.push([armXf(raSlab(.86, .86, .05, .29, .01), 0, .165, 0), lid, LBC.dark]);
    for (let k = 0; k < 8; k++) lbBox(parts, lid, .5, k, .06, .14, .18, .05, k % 2 ? LBC.body : LBC.body2); for (const k of [1, 3, 5, 7]) lbPad(parts, lid, .55, k, .04, .06, .06, LBC.pink, .7);
    if (cap) { parts.push([armXf(raSlab(.96, .96, .12, .29, .014), 0, -.06, 0), lid, LBC.body]); lbPad(parts, lid, .49, 0, -.06, .26, .03, LBC.pink, .8); }
    ring.position.y = .22; parts.push([armXf(new THREE.TorusGeometry(.4, .05, 6, 24).rotateX(Math.PI / 2), 0, 0, 0), ring, LBC.dark]);
    const nr = new THREE.TorusGeometry(.4, .028, 4, 32).rotateX(Math.PI / 2); nr.translate(0, .045, 0); { const p = nr.attributes.position, K = new Float32Array(p.count); for (let i = 0; i < p.count; i++) K[i] = (Math.atan2(p.getZ(i), p.getX(i)) / 6.283 + .5) * 1.4; nr.userData.K = K; } parts.push([nr, ring, LBC.pink, 'glow']);
    parts.push([armXf(raSlab(.14, .1, .08, .3, .008), 0, .02, .42), ring, LBC.body2]); lbPad(parts, ring, .47, 0, .025, .08, .035, LBC.cyan, .4);
    if (cap) { /* the GLASS: a tube (transparent) + light rings top and bottom, the holo bunny inside (a plane that turns) */
      glass.position.y = .5; parts.push([armXf(new THREE.CylinderGeometry(.36, .36, .06, 16), 0, .03, 0), base, LBC.dark]);
      const gr = new THREE.TorusGeometry(.31, .015, 4, 24).rotateX(Math.PI / 2); gr.translate(0, .07, 0); gr.userData.K = new Float32Array(gr.attributes.position.count).fill(.5); parts.push([gr, glass, LBC.cyan, 'glow']);
      const gr2 = gr.clone(); gr2.translate(0, .5, 0); gr2.userData.K = gr.userData.K; parts.push([gr2, glass, LBC.pink, 'glow']);
      const gm = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .58, 20, 1, true), LBM.glass); gm.position.y = .5 + .33; gm.renderOrder = 4; root.add(gm); X.glassM = gm;
      const ho = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), LBM.holo); ho.position.y = .5 + .33; ho.renderOrder = 6; root.add(ho); X.holo = ho;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1), LBM.decal); pl.position.set(0, 1.13 + .07, .5 + .056); root.add(pl); X.plate = pl; /* "03" on the crown (the decal's lower half) */
      pl.geometry.attributes.uv.array.set([0, .32, 1, .32, 0, 0, 1, 0]); X.top = 1.5; }
    else { const pl = new THREE.Mesh(new THREE.PlaneGeometry(.26, .32), LBM.decal); pl.position.set(0, .47, ap + .05); root.add(pl); X.plate = pl; X.top = .95; } }
  else { /* RAIL CRATE: a purple box, a hinged lid, two latches, the yellow pipe rail on its back edge, pink light slots */
    parts.push([armXf(raSlab(1.15, .7, .5, .12, .02), 0, .27, 0), base, LBC.body]); parts.push([armXf(raSlab(1.0, .72, .08, .12, .01), 0, .06, 0), base, LBC.dark]);
    lbHaz(parts, base, .2, .1, .356, .34, .07, 4); { const g = new THREE.BoxGeometry(.2, .06, .014); armXf(g, -.3, .2, .358); g.userData.K = new Float32Array(g.attributes.position.count).fill(.3); parts.push([g, base, LBC.pink, 'glow']); }
    { const g = new THREE.BoxGeometry(.014, .2, .14); armXf(g, .583, .3, .1); g.userData.K = new Float32Array(g.attributes.position.count).fill(.6); parts.push([g, base, LBC.pink, 'glow']); }
    lid.position.set(0, .52, -.33); parts.push([armXf(raSlab(1.17, .72, .12, .12, .02), 0, .05, .33), lid, LBC.body2]);
    for (const sx of [-1, 1]) { parts.push([armXf(new THREE.BoxGeometry(.18, .05, .07), sx * .3, .14, .33), lid, LBC.dark]); const g = new THREE.BoxGeometry(.12, .012, .03); armXf(g, sx * .3, .17, .33); g.userData.K = new Float32Array(g.attributes.position.count).fill(.7); parts.push([g, lid, LBC.pink, 'glow']); }
    latch.position.set(0, .48, .36); for (const sx of [-1, 0, 1]) parts.push([armXf(new THREE.BoxGeometry(.06, .08, .03), sx * .38, 0, 0), latch, sx ? LBC.orange : LBC.orange]);
    const pipe = (a, b2, r = .03) => { const d = b2.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, 8); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); parts.push([g, base, LBC.yellow]); };
    const V = (x, y) => new THREE.Vector3(x, y, -.3); pipe(V(-.5, .5), V(-.5, 1.05)); pipe(V(.5, .5), V(.5, 1.05)); pipe(V(-.5, 1.05), V(.5, 1.05)); pipe(V(-.5, .8), V(.5, .8)); pipe(V(-.17, .5), V(-.17, 1.05), .025); pipe(V(.17, .5), V(.17, 1.05), .025);
    for (const x of [-.3, .3]) { pipe(V(x - .1, 1.05), V(x - .1, 1.2), .025); pipe(V(x + .1, 1.05), V(x + .1, 1.2), .025); pipe(V(x - .1, 1.2), V(x + .1, 1.2), .025); }
    X.top = .7; }
  Object.assign(X, raSkin(root, base, bones, parts, 1.1)); X.body.name = 'lboxBody_' + kind; X.glow.name = 'lboxGlow_' + kind;
  X.spill = new THREE.Mesh(new THREE.CylinderGeometry(.42, .34, 1.6, 16, 1, true), (() => { const m = IRIS.spillMat ? IRIS.spillMat.clone() : null; return m; })() || new THREE.MeshBasicMaterial({ visible: false }));
  X.spill.position.y = X.top + .75; X.spill.visible = false; X.spill.renderOrder = 5; root.add(X.spill);
  X.open = () => { if (X.st === 'idle') { X.st = 'unlatch'; X.t = 0; } }; if (o.at) root.position.copy(o.at); (o.parent || scene).add(root); LBOX.list.push(X); lboxPose(X); return X; };
function lboxPose(X) { const f = X.of, cap = X.kind === 'capsule';
  if (X.kind === 'rail') { X.lid.rotation.x = -f * 1.9; X.latch.rotation.x = Math.min(1, X.k * 3) * .9; }
  else { X.lid.position.y = (cap ? 1.12 : .66) + f * (cap ? .3 : .28); X.lid.rotation.y = f * .5; X.ring.rotation.y = X.spin; X.latch.rotation.x = Math.min(1, X.k * 3) * 1.2;
    if (cap) { X.glass.position.y = .5 - f * .52; X.glass.scale.y = 1; if (X.glassM) { X.glassM.position.y = .83 - f * .52; X.glassM.scale.y = Math.max(.02, 1 - f * .9); X.glassM.position.y = .5 + .29 * (1 - f * .9) + .04; } } } }
function lboxTick(X, dt) { X.t += dt; const S = X.st;
  if (X.landed) X.landT = (X.landT || 0) + dt; if (S === 'idle' && X.landed && X.autoOpen != null && X.landT > X.autoOpen) X.open();
  if (S === 'idle' && X.landed && X.root.parent === scene && typeof player !== 'undefined' && player.pos && player.pos.distanceTo(X.root.getWorldPosition(_aP)) < LBOX.near) X.open();
  if (S === 'unlatch') { X.k = Math.min(1, X.t * 2); if (X.t === dt || X.t < dt * 1.01) { armClunk(.5); try { if (RARM.sfx) sfxSet('ping', .25, 1.2, 1.4); } catch (e) {} } if (X.t > .35) { X.st = 'spin'; X.t = 0; } }
  if (S === 'spin') { X.spinV = Math.min(14, X.spinV + dt * 22); if (X.t > .6) { X.st = 'lift'; X.t = 0; try { if (RARM.sfx && typeof sfxCrateOpen === 'function') sfxCrateOpen(); } catch (e) {} } }
  if (S === 'lift') { X.of = Math.min(1, X.of + dt * 1.6); if (X.of >= 1) { X.st = 'loot'; X.t = 0; } }
  if (S === 'loot' && X.t > .15) { const n = X.kind === 'capsule' ? 3 : X.kind === 'rail' ? 2 : 2, src = X.kind === 'capsule' ? 'tank' : 'crate'; const p = X.root.getWorldPosition(new THREE.Vector3()); p.y += X.top + .1;
    if (X.root.parent === scene) for (let i = 0; i < n; i++) try { if (typeof lootRoll === 'function') lootRoll(p.clone().add(new THREE.Vector3(rand(-.15, .15), 0, rand(-.15, .15))), src); } catch (e) {} armSpark(p, 14, new THREE.Vector3(0, 1.5, 0)); X.st = 'done'; X.t = 0; }
  if (S === 'done') X.spinV = Math.max(2, X.spinV - dt * 6);
  X.spin += X.spinV * dt; const lit = S === 'lift' || S === 'loot' || (S === 'done' && X.t < 2.5) ? 1 : 0; X.lk = (X.lk || 0) + (lit - (X.lk || 0)) * (1 - Math.exp(-4 * dt));
  if (X.spill.material.uniforms) { X.spill.visible = X.lk > .02; X.spill.material.uniforms.uK.value = X.lk * .8; X.spill.material.uniforms.uT.value = RARM.t; }
  const U = X.gm.userData.U; U.uT.value = RARM.t * (1 + X.spinV * .2); U.uAct.value = .4 + (S !== 'idle' ? .6 : 0) + X.lk; U.uOn.value = RARM.strips ? 1 : 0;
  if (X.holo) { X.holo.rotation.y += dt * 1.2; X.holo.position.y = .83 + X.of * .45 + Math.sin(RARM.t * 2) * .02; X.holo.material.opacity = 1; X.holo.visible = (Math.sin(RARM.t * 37) > -.85); }
  lboxPose(X); return X.spinV * .2; }
LBOX.tick = dt => { let sp = 0; for (const X of LBOX.list) sp = Math.max(sp, lboxTick(X, dt)); return sp; };
RARM.lbox = LBOX;
// ================================================================ IN THE CHAMBER (08e, docs/ASSEMBLY_CHAMBER.md): the arms hang off its ceiling ring at CHB.mount, the iris
// sits at CHB.mount.iris (the deck centre). The chamber lives on the TITLE stage and is rebuilt each time the title comes back: ACH follows CHB.g --
// a new set = the arms + iris made again on it, the old ones dropped (their cable slots freed). The cables + sparks move to the stage while it shows.
//  * THE WORK (perf ARM WORK): every few s one arm reaches in to a point on her (shoulder, forearm, hip, chest), welds (sparks), and retracts --
//    the arms ASSEMBLING her. The others idle (scan + twitches).
//  * THE DROP DEMO (?sb=chamber&drop=1): she steps out (hidden), the iris in the deck drops his loot boxes one after another (drum, capsule, rail crate):
//    they rise into the beam, land, open. (On the title no loot is rolled: the game's drops live in the play scene.)
//  Floor note for the chamber: the iris needs a hole of radius IRIS r + .1 (r = ACH.r = .7 -> .8) through the deck AND the floor, and a clear
//  shaft (radius .8) from the deck top down to deck - 2.6 m; CHB.irisHole = true tells this the hole is cut (otherwise the iris shows only in &drop=1).
const ACH = { g: null, arms: [], iris: null, r: .7, workT: 2.5, turn: 0, work: true, drop: /[?&]drop=1\b/.test(location.search), dropT: 2, drops: 0, live: [] };
try { const o = JSON.parse(localStorage.getItem('santa.armwork') || 'null'); if (o != null) ACH.work = !!o; } catch (e) {}
function armChamberFree() { for (const A of ACH.arms) { const i = RARM.list.indexOf(A); if (i >= 0) RARM.list.splice(i, 1); for (const C of A.cab) { ACAB.free.push(C.i); const b = C.i * 4; for (let k = 0; k < 4; k++) ACAB.P[b + k].set(0, -999, 0); } if (A.root.parent) A.root.parent.remove(A.root); }
  ACH.arms.length = 0; if (ACH.iris) { const i = IRIS.list.indexOf(ACH.iris); if (i >= 0) IRIS.list.splice(i, 1); if (ACH.iris.root.parent) ACH.iris.root.parent.remove(ACH.iris.root); ACH.iris = null; }
  for (const X of ACH.live.splice(0)) { const i = LBOX.list.indexOf(X); if (i >= 0) LBOX.list.splice(i, 1); if (X.root.parent) X.root.parent.remove(X.root); } ACH.g = null; }
/* (1161) the set says when it is (re)built: make ours on it then (the tick's own check stays as the fallback) */
setTimeout(function reg() { if (typeof CHAMBER === 'undefined') { setTimeout(reg, 200); return; } CHAMBER.onBuild(() => { if (ACH.g && ACH.g !== CHB.g) armChamberFree(); }); }, 0);
function armChamberBuild() { const g = CHB.g; ACH.g = g; const AN = typeof CHAMBER !== 'undefined' && CHAMBER.ready && CHAMBER.anchors;
  ACH.deckY = AN && AN.floor ? AN.floor.position.y : CHB.DECK || .66;
  const kinds = ['claw', 'grip3', 'drill', 'laser'], ids = ['arm.L', 'arm.R', 'arm.BL', 'arm.BR'];
  if (AN && AN.ring && AN.ring.length >= 4) { /* (1161) the set's own anchors: ring[i] = a mount on the ring (+z at the beam, -y down); cables[i] = that arm's hose end */
    for (let i = 0; i < 4; i++) { const mnt = AN.ring[i]; g.updateMatrixWorld(true); const cw = AN.cables[i] ? AN.cables[i].getWorldPosition(new THREE.Vector3()) : null, p0 = cw ? mnt.worldToLocal(cw.clone()) : new THREE.Vector3(0, .05, .38);
      const C = [[new THREE.Vector3(.11, -.1, -.3), 'shoulder', new THREE.Vector3(.07, -.8, -.16), RAC.gPink, .8, .9, .02], [new THREE.Vector3(-.11, -.1, -.34), 'shoulder', new THREE.Vector3(-.07, -.66, -.16), RAC.gPink, .84, .93, .02],
        [p0, 'elbow', new THREE.Vector3(0, -.42, .11), RAC.gCyan, .45, .62, .026]];
      const A = RARM.make(kinds[i], { parent: mnt, home: new THREE.Vector3(0, -1.75, i < 2 ? 1.05 : .85), cables: C }); A.chamberId = ids[i]; ACH.arms.push(A); } }
  else { const M = CHB.mount; if (!M || !M['arm.L']) return; const homes = [new THREE.Vector3(1.1, -1.75, -.55), new THREE.Vector3(-1.1, -1.75, -.55), new THREE.Vector3(.9, -1.4, .8), new THREE.Vector3(-.9, -1.4, .8)];
    for (let i = 0; i < 4; i++) { const A = RARM.make(kinds[i], { at: M[ids[i]].clone(), parent: g, home: homes[i] }); A.chamberId = ids[i]; ACH.arms.push(A); } }
  if (ACH.drop || CHB.irisHole) { const fl = AN && AN.floor; ACH.iris = IRIS.make({ at: fl ? new THREE.Vector3(0, .005, 0) : CHB.mount.iris.clone().add(new THREE.Vector3(0, .005, 0)), r: ACH.r, depth: 2.6, parent: fl || g }); ACH.iris.autoOpen = 1;
    if (typeof CHAMBER !== 'undefined' && CHAMBER.deck) CHAMBER.deck(false); } }
/* PRE-WARM (the title worker's hitch hunt: the sparks' material compiled on its first weld, ~.8 s): everything of ours that starts HIDDEN -- the weld
   sparks, the iris light spill, the loot boxes' plate / glass / holo -- is compiled against the title stage's lights once, while the title is idle
   (a temporary group, nothing drawn). We add NO lights anywhere (a light-count change would recompile every lit material). */
function armWarm() { if (ACH.warm || typeof stage === 'undefined') return; ACH.warm = 1; armSparksInit(); armFxInit();
  /* (1202 measured: compileAsync warmed the wrong variant -- the title draws through the look's post target, so the first weld still compiled
     'armSparks'.) Now a DRAW-TIME warm: every hidden effect drawn for 3 frames right after the set builds, off in a corner (culling off), in idle time. */
  const g = new THREE.Group(); g.name = 'armWarm'; g.position.set(0, -60, 0); const q = new THREE.PlaneGeometry(.001, .001), tmp = [];
  for (const m of [IRIS.spillMat, LBM.decal, LBM.glass, LBM.holo, ...AFX.mats].filter(Boolean)) { const o = new THREE.Mesh(q, m); o.frustumCulled = false; g.add(o); tmp.push(o); }
  const sl = new THREE.LineSegments(ASPK.mesh.geometry, ASPK.mesh.material); sl.frustumCulled = false; g.add(sl); tmp.push(sl);
  if (AFX.smoke) { const sm = new THREE.Points(AFX.smoke.geometry, AFX.smoke.material); sm.frustumCulled = false; g.add(sm); tmp.push(sm); }
  stage.add(g); ACH.warmG = g; ACH.warmF = 3; }
function armWarmTick() { if (!ACH.warmG) return; if (--ACH.warmF <= 0) { ACH.warmG.parent && ACH.warmG.parent.remove(ACH.warmG); ACH.warmG = null; ACH.warmT = performance.now(); } }
/* THE HERO'S SPACE (his 1248 frame: a claw went THROUGH R0-H4's raised left gun arm): no arm may enter it. Every tick, from the hero on the deck
   (selRoot, whichever hero, whichever hand holds the gun): a CYLINDER round her axis (r ACH.clr, up to her head + .15) + a SPHERE round each hand
   and forearm (a raised gun hand reaches far out). Every arm target is pushed OUT of it (armClear, in armUpdate), the work points sit on its surface,
   and an arm whose forearm / tool still comes within reach of a hand sphere is pushed outward. Beams (light) may cross it; metal may not. */
ACH.clr = .62; ACH.cl = { ok: false, c: new THREE.Vector3(), top: 2.2, sph: [] };
function armClearUpdate() { const C = ACH.cl; C.ok = false; if (typeof selRoot === 'undefined' || !selRoot || !selRoot.visible) return; selRoot.updateMatrixWorld(true); selRoot.getWorldPosition(C.c);
  if (ACH.g && ACH.deckY != null) C.c.y = ACH.g.localToWorld(_aT.set(0, ACH.deckY, 0)).y;
  if (ACH.clRoot !== selRoot.children.length + ':' + (selRoot.children[0] && selRoot.children[0].uuid)) { ACH.clRoot = selRoot.children.length + ':' + (selRoot.children[0] && selRoot.children[0].uuid); ACH.clB = [];
    selRoot.traverse(o => { if (o.isBone && /(Left|Right)(Hand|ForeArm)$|Head$/i.test(o.name) && !/Index|Thumb|Middle|Ring|Pinky|End/i.test(o.name)) ACH.clB.push(o); }); }
  let top = C.c.y + 1.9; C.sph.length = 0;
  for (const b of ACH.clB || []) { const p = b.getWorldPosition(new THREE.Vector3()); if (/Head$/i.test(b.name)) { top = p.y + .2; continue; } C.sph.push({ p, r: /Hand$/i.test(b.name) ? .34 : .24 }); }
  C.top = top; C.ok = true; }
/* push a WORLD point out of the hero's space (+ m metres of margin) */
function armClear(p, m = 0) { const C = ACH.cl; if (!C.ok) return p; const R = ACH.clr + m;
  for (let it = 0; it < 3; it++) { if (p.y < C.top + m) { const dx = p.x - C.c.x, dz = p.z - C.c.z, d = Math.hypot(dx, dz); if (d < R) { const k = d > 1e-3 ? R / d : 1; p.x = C.c.x + (d > 1e-3 ? dx * k : R); p.z = C.c.z + (d > 1e-3 ? dz * k : 0); } }
    for (const S of C.sph) { const v = _aW.copy(p).sub(S.p), d = v.length(), r = S.r + m; if (d < r) { if (d < 1e-3) v.set(1, 0, 0); else v.multiplyScalar(1 / d); p.copy(S.p).addScaledVector(v, r); } } }
  return p; }
/* an arm's forearm + tool vs the hero's spheres + cylinder: how far its target must move out (world vector), or null */
function armClearArm(A) { const C = ACH.cl; if (!C.ok || !A.cw) return null; let push = null;
  for (let i = 1; i < 3; i++) { const a = A.cw[i], b = A.cw[i + 1]; for (let k = 0; k <= 4; k++) { const q = _aP.lerpVectors(a, b, k / 4), q0 = q.clone(); armClear(q, .1); if (q.distanceToSquared(q0) > 1e-6) { const d = q.sub(q0); if (!push || d.lengthSq() > push.lengthSq()) push = d.clone(); } } }
  return push; }
/* (1405, Colin on the select-screen arms: "the LASER beams don't start at the arms' tool tips and don't land on the hero") THE HERO AS CAPSULES: per side, her
   upper arm, forearm, thigh, shin + the spine, each a capsule round its bone segment, its radius MEASURED once per hero from her own skin (the median distance
   of the verts riding that bone from the segment). The arms weld at a point on one of these that WANDERS along it; each frame, after the arm is posed, the
   beam is cast from the tool tip toward that point and stops on the capsule's surface (the molten dot + sparks on its normal). Not RARM.capsules() (the
   chamber's hoses still see only the arms). */
const _aQA = new THREE.Quaternion(), _aQB = new THREE.Quaternion(), _aQC = new THREE.Quaternion(), _aQI = new THREE.Quaternion(), _aBP = new THREE.Vector3(), _aBS = new THREE.Vector3(), _aBT = new THREE.Vector3(), _aBD = new THREE.Vector3(), _aBH = new THREE.Vector3(), _aBN = new THREE.Vector3(), _aSP = new THREE.Vector3();
const AHERO = { model: null, segs: { Left: [], Right: [] }, n: 0 };
function armHeroSegs() { const sr = typeof selRoot !== 'undefined' ? selRoot : null; if (!sr) return null; let mdl = null; sr.traverse(o => { if (!mdl && o.isSkinnedMesh && !o.userData.xray) mdl = o; }); if (!mdl) return null;
  if (AHERO.model === mdl) return AHERO.segs; AHERO.model = mdl; AHERO.segs = { Left: [], Right: [] };
  const B = {}; sr.traverse(o => { if (!o.isBone) return; const k = o.name.replace(/^.*?(mixamorig[_:]?)/, '').replace(/^.*[:|]/, ''); if (!B[k]) B[k] = o; });
  let sk = null; sr.traverse(o => { if (o.isSkinnedMesh && !o.userData.xray && (!sk || o.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = o; });
  const pairs = sd => [[sd + 'Arm', sd + 'ForeArm'], [sd + 'ForeArm', sd + 'Hand'], [sd + 'UpLeg', sd + 'Leg'], [sd + 'Leg', sd + 'Foot'], ['Spine', 'Spine2']];
  sr.updateMatrixWorld(true); const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const rad = (b0, b1) => { if (!sk) return .06; const bi = sk.skeleton.bones.indexOf(b0); if (bi < 0) return .06; b0.getWorldPosition(a); b1.getWorldPosition(b); const si = sk.geometry.attributes.skinIndex, sw = sk.geometry.attributes.skinWeight, n = sk.geometry.attributes.position.count, d = [];
    for (let i = 0; i < n; i += 2) { let wb = 0, ib = -1; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > wb) { wb = w; ib = si.getComponent(i, c); } } if (ib !== bi) continue; sk.getVertexPosition(i, v); v.applyMatrix4(sk.matrixWorld); d.push(armSegDist(v, a, b)); }
    if (d.length < 8) return .06; d.sort((x, y) => x - y); return clamp(d[Math.floor(d.length * .55)], .03, .2); };
  for (const sd of ['Left', 'Right']) for (const [n0, n1] of pairs(sd)) { const b0 = B[n0], b1 = B[n1]; if (b0 && b1) AHERO.segs[sd].push({ b0, b1, r: rad(b0, b1), name: n0 }); }
  AHERO.n++; return AHERO.segs; }
function armSegDist(p, a, b) { const ab = _aSD.copy(b).sub(a), t = clamp(_aSD2.copy(p).sub(a).dot(ab) / Math.max(1e-8, ab.lengthSq()), 0, 1); return _aSD2.copy(a).addScaledVector(ab, t).distanceTo(p); }
const _aSD = new THREE.Vector3(), _aSD2 = new THREE.Vector3(), _aRC = new THREE.Vector3(), _aRA = new THREE.Vector3(), _aRB = new THREE.Vector3();
/* march from o along unit d onto the capsule (a, b, r): the hit point -> out (+ its normal -> nOut), or false */
function armRayCapsule(o, d, a, b, r, out, nOut) { let t = 0; for (let k = 0; k < 48; k++) { _aRC.copy(o).addScaledVector(d, t); const s = armSegDist(_aRC, a, b) - r; if (s < .002) { out.copy(_aRC);
      const ab = _aSD.copy(b).sub(a), u = clamp(_aSD2.copy(out).sub(a).dot(ab) / Math.max(1e-8, ab.lengthSq()), 0, 1); nOut.copy(out).sub(_aSD2.copy(a).addScaledVector(ab, u)).normalize(); return true; } t += s; if (t > 4) break; } return false; }
/* the welding point this frame: on seg W.g at s (wandering), world -> out */
function armWeldPt(W, t, out) { const s = clamp(W.s0 + W.sw * Math.sin(t * W.f + W.ph), .08, .92); W.g.b0.getWorldPosition(_aRA); W.g.b1.getWorldPosition(_aRB); return out.lerpVectors(_aRA, _aRB, s); }
/* the points on her the arms work on (chamber-local: she stands on the deck at the origin, facing +z) */
const ACHPTS = [[-.24, 1.38, .05], [.24, 1.38, .05], [-.32, 1.0, .1], [.32, 1.0, .1], [-.15, .95, .14], [.15, .95, .14], [0, 1.25, .16], [-.12, .5, .1], [.12, .5, .1]]; /* y above the deck */
function armChamberWork(dt) { if (!ACH.work || ACH.drop || !ACH.arms.length) return; ACH.workT -= dt; if (ACH.workT > 0) return; ACH.workT = rand(2.2, 4.2);
  const A = ACH.arms[ACH.turn++ % ACH.arms.length]; if (A.cur || A.steps.length) return; const left = A.chamberId === 'arm.L' || A.chamberId === 'arm.BL';
  const P = ACHPTS.filter(p => (p[0] < 0) === left), q = P[Math.floor(Math.random() * P.length)], p = new THREE.Vector3(q[0] + (left ? -.16 : .16), q[1] + (ACH.deckY || .66), q[2] + (A.chamberId.length > 5 ? -.12 : .14));
  const W = ACH.g.localToWorld(p.clone()), near = ACH.g.localToWorld(p.clone().add(new THREE.Vector3(left ? -.2 : .2, .08, .05)));
  const segs = RARM.onHero && A.kind !== 'drill' ? armHeroSegs() : null, side = segs && segs[left ? 'Left' : 'Right']; /* (1405) a bone of HERS on its side, the point wandering along it */
  if (side && side.length) { const g = side[Math.floor(Math.random() * side.length)], Wd = { g, s0: rand(.3, .7), sw: rand(.12, .22), f: rand(.7, 1.3), ph: rand(0, 6.28), d: A.kind === 'laser' ? .3 : .22, tilt: A.kind === 'laser' ? .55 : .35 };
    const fl = ACH.g.localToWorld(new THREE.Vector3(0, ACH.deckY || .82, 0)).y, P0 = armWeldPt(Wd, 0, new THREE.Vector3()), st0 = armStandPt(A, Wd, P0, new THREE.Vector3());
    if (A.kind === 'laser') { A.play([{ go: 'reach', p: st0, arc: .2, app: .9 }, { go: 'weld', t: 1.8, seg: Wd, floor: fl }, { go: 'retract', t: 1.3 }]); return; }
    A.play([{ go: 'reach', p: st0, arc: .25 }, { go: 'grip', v: .85, t: .25 }, { go: 'weld', t: 1.4, seg: Wd, floor: fl }, { go: 'grip', v: .1, t: .2 }, { go: 'retract', t: 1.3 }]); return; }
  if (A.kind === 'laser') { A.play([{ go: 'reach', p: near, arc: .2, app: .9 }, { go: 'weld', t: 1.6, at: W, floor: ACH.g.localToWorld(new THREE.Vector3(0, ACH.deckY || .82, 0)).y }, { go: 'retract', t: 1.3 }]); return; }
  if (A.kind === 'drill') { A.play([{ go: 'reach', p: near, arc: .2 }, { go: 'call', f: X => { X.spinV = 30; } }, { go: 'wait', t: 1.1 }, { go: 'call', f: X => { X.spinV = 0; } }, { go: 'retract', t: 1.3 }]); return; }
  const stand = W.clone().addScaledVector(near.clone().sub(W).normalize(), .07); /* the welders stand off a hand's width and burn a faint beam onto her */
  A.play([{ go: 'reach', p: near, arc: .25 }, { go: 'grip', v: .85, t: .25 }, { go: 'reach', p: stand, t: .4, arc: 0 }, { go: 'weld', t: 1.2, at: W, floor: ACH.g.localToWorld(new THREE.Vector3(0, ACH.deckY || .82, 0)).y }, { go: 'grip', v: .1, t: .2 }, { go: 'retract', t: 1.3 }]); }
function armChamberDrops(dt) { const I = ACH.iris; if (!ACH.drop || !I) return; if (typeof selRoot !== 'undefined' && selRoot) selRoot.visible = false;
  ACH.dropT -= dt; if (ACH.dropT > 0 || I.st !== 'shut') return; ACH.dropT = 7; for (const X of ACH.live.splice(0)) { const i = LBOX.list.indexOf(X); if (i >= 0) LBOX.list.splice(i, 1); if (X.root.parent) X.root.parent.remove(X.root); }
  const K = ['drum', 'capsule', 'rail']; I.drop(K[ACH.drops++ % K.length], (I2, L) => { if (L && L.x) ACH.live.push(L.x); }); }
function armChamberTick(dt) { try { ARMMAT.userData.U.uSelf.value = .32; const live = typeof CHB !== 'undefined' && CHB.live && CHB.g && CHB.g.visible && CHB.view !== 'KIT' && RARM.on;
    if (ACH.g && (typeof CHB === 'undefined' || CHB.g !== ACH.g)) armChamberFree(); if (!live) return; if (!ACH.g) { armChamberBuild(); armWarm(); } armWarmTick();
    const host = typeof stage !== 'undefined' ? stage : scene; for (const o of [ACAB.mesh, ASPK.mesh, AFX.beam, AFX.dot, AFX.smoke]) if (o && o.parent !== host) host.add(o);
    armClearUpdate(); for (const A of ACH.arms) { if (A.spinV) A.spinA = (A.spinA || 0) + A.spinV * dt; }
    armChamberWork(dt); armChamberDrops(dt); RARM.tick(dt); } catch (e) { if (!RARM.err) { RARM.err = 1; console.warn('arms chamber', e); } } }
/* back in play: the shared cable + spark meshes return to the play scene */
function armHostPlay() { for (const o of [ACAB.mesh, ASPK.mesh, AFX.beam, AFX.dot, AFX.smoke]) if (o && o.parent !== scene) scene.add(o); }
setTimeout(function hook() { if (typeof stageAnim === 'undefined') { setTimeout(hook, 100); return; } stageAnim.push(() => armChamberTick(Math.min(.05, typeof DBG !== 'undefined' && DBG.dt ? DBG.dt : 1 / 60))); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARM WORK ' + (ACH.work ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ACH.work = !ACH.work; try { localStorage.setItem('santa.armwork', ACH.work ? '1' : '0'); } catch (er) {} lb(); }); perfRow('MISC', b);
  if (window.JAX && window.JAX.arms) Object.assign(window.JAX.arms, { ACH, LBOX, IRIS, AHERO }); }, 50);
/* (1612) THE ARM AUDIT (Colin, the 4th-5th ask: "the forearm right before the hand... a big missing piece, invisible" + "the pink accent piece... conflicting with its
   own plane"). RARM.audit(kind) rebuilds that arm kind and checks EVERY PART: (1) WINDING -- the share of its triangles whose winding normal points back into
   the part's own centre (a part wound inside-out is culled from outside = invisible; > .5 inward fails), (2) COPLANAR overlap -- a part whose outer face lies
   within .002 m of another part's face on the same bone, facing the same way, with overlapping area (z-fighting). Returns { kind, parts, bad: [...] }.
   tools/armcheck.mjs runs it for every kind (and renders the per-kind frames) so a missing segment can't come back silently. */
RARM.audit = function (kind) { RARM.keepParts = []; let R; try { R = raBuild(kind); } finally { } const P = RARM.keepParts; RARM.keepParts = null;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3(), ctr = new THREE.Vector3(), bad = [], faces = [];
  P.forEach((q, i) => { const g = q.g.index ? q.g.toNonIndexed() : q.g, pos = g.attributes.position; g.computeBoundingBox(); g.boundingBox.getCenter(ctr); let inw = 0, tot = 0;
    for (let t = 0; t < pos.count; t += 3) { a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2);
      n.subVectors(c, b).cross(m.subVectors(a, b)); const ar = n.length(); if (ar < 1e-10) continue; n.divideScalar(ar); m.copy(a).add(b).add(c).divideScalar(3);
      const d = m.sub(ctr); if (d.length() < 1e-5) continue; tot++; if (n.dot(d.normalize()) < -.2) inw++;
      if (Math.abs(n.x) > .99 || Math.abs(n.y) > .99 || Math.abs(n.z) > .99) { const ax = Math.abs(n.x) > .99 ? 'x' : Math.abs(n.y) > .99 ? 'y' : 'z'; faces.push({ i, ax, s: Math.sign(n[ax]), v: a[ax], ar: ar / 2, lo: [Math.min(a.x, b.x, c.x), Math.min(a.y, b.y, c.y), Math.min(a.z, b.z, c.z)], hi: [Math.max(a.x, b.x, c.x), Math.max(a.y, b.y, c.y), Math.max(a.z, b.z, c.z)] }); } }
    if (q.g.type === 'LatheGeometry') { let lin = 0, lt = 0; for (let t = 0; t < pos.count; t += 3) { a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2);
        n.subVectors(c, b).cross(m.subVectors(a, b)); if (n.lengthSq() < 1e-20) continue; n.normalize(); m.copy(a).add(b).add(c).divideScalar(3); if (m.lengthSq() < 1e-8) continue; lt++; if (n.dot(m.normalize()) < -.2) lin++; }
      if (lt && lin / lt > .5) { inw = lin; tot = lt; } } /* an OPEN ring: it must face away from its bone's pivot (the hub it sits on) */
    const f = tot ? inw / tot : 0; q.inward = +f.toFixed(2); if (f > .5) bad.push({ part: i, bone: q.bone, kd: q.kd, why: 'inside-out ' + Math.round(f * 100) + '% of ' + tot + ' tris', size: g.boundingBox.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)) }); });
  const desc = i => { const g = P[i].g; g.computeBoundingBox(); const B = g.boundingBox; return { c: B.getCenter(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)), s: B.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)), col: P[i].col && P[i].col.getHexString ? P[i].col.getHexString() : '' }; };
  const seen = new Set(); for (let x = 0; x < faces.length; x++) for (let y = x + 1; y < faces.length; y++) { const F = faces[x], G = faces[y]; if (F.i === G.i || F.ax !== G.ax || F.s !== G.s || P[F.i].bone !== P[G.i].bone || Math.abs(F.v - G.v) > .002) continue;
    const K = ['x', 'y', 'z'].map((k, j) => k === F.ax ? 1 : Math.max(0, Math.min(F.hi[j], G.hi[j]) - Math.max(F.lo[j], G.lo[j]))); const ov = K[0] * K[1] * K[2]; if (ov < 1e-5) continue;
    const key = Math.min(F.i, G.i) + '/' + Math.max(F.i, G.i); if (seen.has(key)) continue; seen.add(key); bad.push({ part: F.i, with: G.i, bone: P[F.i].bone, why: 'coplanar ' + F.ax + (F.s > 0 ? '+' : '-') + ' gap ' + Math.abs(F.v - G.v).toFixed(4), a: desc(F.i), b: desc(G.i) }); }
  { let top = -1e9; for (const q of P) if (q.bone === 'tool' && q.kd !== 'glow') { q.g.computeBoundingBox(); top = Math.max(top, q.g.boundingBox.max.y); }
    if (top < -.03) bad.push({ bone: 'tool', why: 'GAP under the wrist: the tool body starts ' + (-top).toFixed(3) + ' m down its frame (the missing forearm piece)' }); }
  try { R.body.geometry.dispose(); R.glow.geometry.dispose(); R.gm.dispose(); } catch (e) {}
  return { kind, parts: P.length, bad }; };
