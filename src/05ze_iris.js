// ---------------------------------------------------------------- THE IRH HATCH (Colin: "iris portal things", refs images/reference/iris/): kit.js irisHatch({ r })
// is the reusable PIECE (pure geometry, any size, floor or wall); this part puts ONE in the hub floor and gives it its first job, a TUTORIAL HINT SPOT:
//   she walks within IRH.near m -> the cyan rim brightens, then the iris SPIRALS OPEN (IRH.openT s: the 8 curved blades swing out under the ring on their
//   pivots, the classic shutter; a mechanical whirr + clunk) -> a HOLOGRAM of the helper robot RISES out of the hole (the robot's own GLB in a cyan holo material:
//   scanlines, a flicker, additive, a brighter edge; a soft light cone from the hole, no glow ball), turns to face her, bobs; close to it (IRH.talk m) it SAYS
//   a line (the hub-talk bubble + a robot blip); she walks off past IRH.far m -> it sinks back down and the iris spirals shut.
// Later jobs (checkpoints, item spawners, teleports, bigger hatches) reuse irisHatchMake(o) -> a hatch object with open(e) and a host group.
// Cost: the ring (+ its well, slots, glow) ONE mesh in the hall's own material; the 8 blades ONE instanced mesh (the loose cubes' material, no new program);
// the hologram ONE skinned mesh (+1 program) and the cone ONE mesh (+1 program), both hidden while shut. Perf HUB: IRH HATCH ON / OFF (santa.iris, live).
const IRH = { on: (() => { try { return localStorage.getItem('santa.iris') !== 'OFF'; } catch (e) { return true; } })(), near: 3, talk: 3, far: 5, openT: .6, riseT: .4, lift: .75,   /* (Colin on 1933: 'the robot is so low') its feet IRH.lift m over the floor (~.5 over the rim), its head ~eye height */
  list: [], holo: null, holoLoading: false, U: { uT: { value: 0 }, uK: { value: 0 } }, built: false,
  lines: ['Psst. Try the wall. Run up it.', 'Hold down on the right stick. Trust me.', 'Nice outfit. Very... tactical.', 'Jump. Then jump again. Physics is a suggestion.', 'The cubes like being kicked. Probably.', 'Grab the jet. The sky is the floor now.', 'Throw one. Lean into it. Like a pitcher.'] };
const _irV = new THREE.Vector3(), _irM = new THREE.Matrix4(), _irC = new THREE.Color();
/* a hatch at world p (o.wall: flush on a wall, its face along o.n), radius o.r: { g, ring, blades, H, e (open 0..1), k (rim light 0..1) } */
function irisHatchMake(o) { const H = irisHatch({ r: o.r }), g = new THREE.Group(); g.name = 'iris hatch'; g.position.copy(o.p);
  if (o.wall) g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), o.n.clone().normalize()); else if (o.ry) g.rotation.y = o.ry;
  const ring = new THREE.Mesh(H.ring, CON.hall.material); ring.frustumCulled = true; H.ring.computeBoundingSphere(); g.add(ring);
  const blades = new THREE.InstancedMesh(H.blade, CONL.mesh ? CONL.mesh.material : CON.hall.material, 8); for (let k = 0; k < 8; k++) { blades.setMatrixAt(k, H.bladeAt(k, 0)); blades.setColorAt(k, _irC.setRGB(1, 1, 1)); } blades.frustumCulled = false; g.add(blades);
  /* the light cone up out of the hole (additive, shaped by height + view: no disc), lit with the opening */
  const hc = IRH.lift + .05, cg = new THREE.CylinderGeometry(H.ri * .42, H.ri * .95, hc, 28, 1, true).translate(0, hc / 2 + .05, 0);   /* the PROJECTOR BEAM: from the iris up to its feet, narrowing */
  const cone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uT: IRH.U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `varying float vY, vF; void main() { vY = position.y / ${hc.toFixed(2)}; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: 'uniform float uK, uT; varying float vY, vF; void main() { float a = pow(clamp(1. - vY, 0., 1.), 1.6) * pow(vF, 1.4) * (.85 + .15 * sin(vY * 40. - uT * 6.)) * .95 * uK; gl_FragColor = vec4(vec3(.3, .95, 1.) * a, a); }' }));
  cone.visible = false; cone.frustumCulled = false; cone.renderOrder = 6; g.add(cone);
  const h = { g, ring, blades, cone, H, e: 0, k: 0, st: 'shut', t: 0, r: o.r, p: o.p.clone(), up: 0, say: null, sayT: 0, deck: [] }; return h; }
function irisHatchSet(h, e) { h.e = e; for (let k = 0; k < 8; k++) h.blades.setMatrixAt(k, h.H.bladeAt(k, e)); h.blades.instanceMatrix.needsUpdate = true; }
/* the hologram: the helper robot's own GLB, its skinned mesh in a cyan holo (MeshBasic: skinning for free; scanlines + a fresnel edge + a flicker patched in) */
function ihHoloLoad() { if (IRH.holo || IRH.holoLoading || typeof gltfLoader === 'undefined') return; IRH.holoLoading = true; const file = (typeof HB !== 'undefined' && HB.file) || 'models/powerups/helper_robot_01.glb';
  gltfLoader.load(file + '?v=' + BUILD, gl => { const root = new THREE.Group(); root.name = 'iris holo'; const sc = gl.scene; root.add(sc);
    const mat = new THREE.MeshBasicMaterial({ color: 0x5ff0ff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    mat.onBeforeCompile = s => { s.uniforms.uT = IRH.U.uT; s.uniforms.uK = IRH.U.uK;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHN, vHV; varying float vHY;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_SKINNING\n vHN = normalize(transformedNormal);\n#else\n vHN = normalize(normalMatrix * normal);\n#endif\n vHV = -mvPosition.xyz; vHY = (modelMatrix * vec4(transformed, 1.)).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uK; varying vec3 vHN, vHV; varying float vHY;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float fr = pow(1. - abs(dot(normalize(vHN), normalize(vHV))), 2.2), sc = .55 + .45 * step(.5, fract(vHY * 38. - uT * 1.6)), band = smoothstep(.9, 1., fract(vHY * 1.3 - uT * .7)) * .6;\n float fl = .86 + .14 * step(.06, fract(sin(floor(uT * 14.) * 91.7) * 4375.5));\n gl_FragColor.rgb *= (.12 + fr * 1.1 + band) * sc * fl * uK; gl_FragColor.a = 1.;'); };
    sc.traverse(o => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = 7; } });
    const B = new THREE.Box3().setFromObject(sc), sz = B.getSize(new THREE.Vector3()), s = 1.05 / Math.max(.01, sz.y); sc.scale.setScalar(s); sc.position.y = -B.min.y * s;
    /* his rest pose (05w HB_ARM.rest: the upper arm down / out / forward, the elbow bent, the claws forward) -- the GLB's bind pose is a T */
    const bones = {}; sc.traverse(o => { if (o.isBone) bones[o.name] = o; }); const A = (typeof HB_ARM !== 'undefined' && HB_ARM.rest) || [.3, .85, 1.35], Q = new THREE.Quaternion(), E = new THREE.Euler();
    for (const sd of ['L', 'R']) { const sg = sd === 'L' ? -1 : 1, a = bones['arm_' + sd], f = bones['fore_' + sd]; if (a) a.quaternion.multiply(Q.setFromEuler(E.set(0, sg * A[0], sg * A[1]))); if (f) f.quaternion.multiply(Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), sg * A[2])); }
    IRH.bones = bones;
    root.visible = false; IRH.holo = { g: root, h: 1.05 }; if (IRH.host) IRH.host.add(root); }, undefined, e => { IRH.holoLoading = false; console.warn('iris holo', e); }); }
/* a little robot voice: two or three quick chirps (the hub talk's blip, synthetic) */
function ihBlip() { try { if (typeof conTone !== 'function') return; const n = 2 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) setTimeout(() => conTone('square', 700 + Math.random() * 700, 900 + Math.random() * 900, .05, .045, 3000), i * 70); } catch (e) {} }
function ihWhirr(open) { try { if (typeof conTone !== 'function') return; conTone('sawtooth', open ? 110 : 240, open ? 260 : 100, IRH.openT, .07, 900); setTimeout(() => conTone('square', 90, 48, .09, .16, 600), IRH.openT * 1000 - 40); } catch (e) {} }
function ihBuild() { const c = CON.c, G = new THREE.Group(); G.name = 'iris hatches'; IRH.host = G;
  /* ONE in the hub floor: north-west of the centre (the lit half), between the west doorway and the portal path, off the pad ring (24 m) and the districts */
  const a = -2.12, rr = 15.5, h = irisHatchMake({ p: new THREE.Vector3(c.x + Math.sin(a) * rr, 0, c.z + Math.cos(a) * rr), r: 1.25, ry: a + Math.PI }); h.kind = 'hint'; IRH.list.push(h); G.add(h.g);
  G.visible = IRH.on; CON.g.add(G); IRH.built = true; ihHoloLoad(); }
function ihTick(dt) { if (!IRH.built) { if (CON.built && CON.hall && typeof irisHatch === 'function') try { ihBuild(); } catch (e) { IRH.built = true; IRH.err = e; console.warn('iris', e); } return; }
  if (!IRH.on || !IRH.list.length) return; IRH.U.uT.value += dt; const P = player, sm = x => x * x * (3 - 2 * x);
  for (const h of IRH.list) { const d = Math.hypot(P.pos.x - h.p.x, P.pos.z - h.p.z), live = CON.st === 'hall' && !selecting; h.t += dt;
    // the state: shut -> lit -> opening -> rising -> up -> sinking -> closing -> shut
    if (IRH.dbg) {} else if (h.st === 'shut' && live && d < IRH.near) { h.st = 'lit'; h.t = 0; }
    else if (h.st === 'lit') { if (d > IRH.far) { h.st = 'shut'; } else if (h.t > .3) { h.st = 'opening'; h.t = 0; ihWhirr(true); } }
    else if (h.st === 'opening' && h.t >= IRH.openT) { h.st = 'rising'; h.t = 0; }
    else if (h.st === 'rising' && h.t >= IRH.riseT) { h.st = 'up'; h.t = 0; }
    else if (h.st === 'up' && (d > IRH.far || !live)) { h.st = 'sinking'; h.t = 0; }
    else if (h.st === 'sinking' && h.t >= IRH.riseT) { h.st = 'closing'; h.t = 0; ihWhirr(false); }
    else if (h.st === 'closing' && h.t >= IRH.openT) { h.st = 'shut'; h.t = 0; }
    const ko = { shut: 0, lit: Math.min(1, h.t / .3), opening: 1, rising: 1, up: 1, sinking: 1, closing: 1 - h.t / IRH.openT }[h.st];
    h.k += (Math.max(ko, d < IRH.near * 1.6 ? .35 : 0) - h.k) * Math.min(1, dt * 8);
    if (IRH.dbg) { h.st = IRH.dbg.up > 0 ? 'up' : 'dbg'; h.k = IRH.dbg.k != null ? IRH.dbg.k : 1; }
    const e = IRH.dbg ? IRH.dbg.e : h.st === 'opening' ? sm(h.t / IRH.openT) : h.st === 'closing' ? 1 - sm(h.t / IRH.openT) : (h.st === 'rising' || h.st === 'up' || h.st === 'sinking') ? 1 : 0; if (Math.abs(e - h.e) > 1e-4) irisHatchSet(h, e);
    const eob = x => { x = Math.min(1, Math.max(0, x)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };   /* ease-out with a small overshoot */
    h.up = IRH.dbg ? IRH.dbg.up : h.st === 'rising' ? eob(h.t / IRH.riseT) : h.st === 'up' ? 1 : h.st === 'sinking' ? 1 - sm(h.t / IRH.riseT) : 0;
    /* the rim: the glow parts of the ring brighten (the hall shader's glow gain is shared, so it is the cone + a lift on the blade tint that carry it) */
    h.cone.visible = h.e > .02; h.cone.material.uniforms.uK.value = h.e * (.6 + .4 * h.k);
    _irC.setRGB(1 + .5 * h.k, 1 + .9 * h.k, 1 + 1.1 * h.k); for (let k = 0; k < 8; k++) h.blades.setColorAt(k, _irC); if (h.blades.instanceColor) h.blades.instanceColor.needsUpdate = true;
    // the hologram: rises out of the hole, faces her, bobs
    const Ho = IRH.holo; if (Ho && h === IRH.list[0]) { Ho.g.visible = h.up > .01; if (Ho.g.parent !== h.g.parent) h.g.parent.add(Ho.g);
      const bob = Math.sin(IRH.U.uT.value * 2.1) * .05 * h.up; Ho.g.position.set(h.p.x, -Ho.h + (Ho.h + IRH.lift) * h.up + bob, h.p.z);
      const want = Math.atan2(P.pos.x - h.p.x, P.pos.z - h.p.z); let dy = want - Ho.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); Ho.g.rotation.y += dy * Math.min(1, dt * 4);
      IRH.U.uK.value = Math.min(1, h.up) * (.9 + .1 * Math.sin(IRH.U.uT.value * 31)); }
    // TALK: up + she is close -> a line (a fresh one every ~7 s while she stays)
    if (h.st === 'up' && (d < IRH.talk || (IRH.dbg && IRH.dbg.say))) { h.sayT -= dt; if (h.sayT <= 0) { if (!h.deck.length) { h.deck = IRH.lines.map((_, i) => i).sort(() => Math.random() - .5); } h.say = IRH.lines[h.deck.pop()]; h.sayT = 6; h.bubT = 0; ihBlip();
        if (!h.bub) { h.bub = document.createElement('div'); h.bub.className = 'hubsay'; document.body.appendChild(h.bub); } if (typeof hubSayText === 'function') hubSayText(h.bub, h.say, '#36f4ff'); else h.bub.textContent = h.say; } } else if (h.st !== 'up') h.sayT = 0;
    if (h.bub) { h.bubT = (h.bubT || 0) + dt; const near = h.st === 'up' && (d < IRH.talk + .6 || (IRH.dbg && IRH.dbg.say)); h.bubA = Math.max(0, Math.min(1, (h.bubA || 0) + (near ? dt / .15 : -dt / .35))); const a = h.bubA;   /* (stays up while she is close: a fresh line every 6 s) */
      _irV.set(h.p.x, IRH.lift + (IRH.holo ? IRH.holo.h : 1) + .38, h.p.z).project(camera); const on = a > 0 && _irV.z < 1 && Math.abs(_irV.x) < 1.1 && Math.abs(_irV.y) < 1.1;
      if (IRH.bubHold) continue; h.bub.style.opacity = on ? a.toFixed(2) : '0'; if (on) { if (typeof hubSayPos === 'function') hubSayPos(h.bub, (_irV.x + 1) / 2 * innerWidth, (1 - _irV.y) / 2 * innerHeight); else { h.bub.style.left = ((_irV.x + 1) / 2 * innerWidth).toFixed(0) + 'px'; h.bub.style.top = ((1 - _irV.y) / 2 * innerHeight).toFixed(0) + 'px'; } } } } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (typeof CON !== 'undefined' && CON.on) ihTick(Math.min(.1, dt || 0)); } catch (e) { if (!IRH.terr) { IRH.terr = 1; console.warn('iris tick', e); } } return r; })(update);
/* (debug) place hatch 0's bubble from the camera as it was last rendered (the photo cam lands in the render hook, after the tick) */
IRH.bubNow = () => { const h = IRH.list[0]; if (!h || !h.bub) return null; let cam = camera; const o = CON.camOv; if (o) { cam = new THREE.PerspectiveCamera(o[6] || camera.fov, innerWidth / innerHeight, .1, 500); cam.position.set(CON.c.x + o[0], o[1], CON.c.z + o[2]); cam.lookAt(CON.c.x + o[3], o[4], CON.c.z + o[5]); cam.updateMatrixWorld(); }
  _irV.set(h.p.x, IRH.lift + (IRH.holo ? IRH.holo.h : 1) + .38, h.p.z).project(cam); h.bub.style.opacity = '1'; if (typeof hubSayPos === 'function') hubSayPos(h.bub, (_irV.x + 1) / 2 * innerWidth, (1 - _irV.y) / 2 * innerHeight); else { h.bub.style.left = ((_irV.x + 1) / 2 * innerWidth).toFixed(0) + 'px'; h.bub.style.top = ((1 - _irV.y) / 2 * innerHeight).toFixed(0) + 'px'; } IRH.bubHold = true; const R = h.bub.getBoundingClientRect(); return [h.bub.textContent, Math.round(R.left), Math.round(R.top), Math.round(R.width), getComputedStyle(h.bub).opacity, h.bub.className]; };
/* (debug) the photo cam on hatch 0: 'eye' = her eye height from d m, 'top' = straight down */
IRH.cam = (v = 'eye', d = 4.2) => { const h = IRH.list[0]; if (!h) return null; const c = CON.c, a = Math.atan2(c.x - h.p.x, c.z - h.p.z) - .9;
  CON.camOv = v === 'top' ? [h.p.x - c.x + .001, 4.6, h.p.z - c.z + .02, h.p.x - c.x, 0, h.p.z - c.z, 50] : [h.p.x - c.x + Math.sin(a) * d, 1.55, h.p.z - c.z + Math.cos(a) * d, h.p.x - c.x, .6, h.p.z - c.z, 55]; return h.p.toArray(); };
setTimeout(() => { if (window.JAX) window.JAX.irisHatch = IRH; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'IRH HATCH: ' + (IRH.on ? 'ON (a hint hatch in the hub floor: the helper robot hologram)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); IRH.on = !IRH.on; if (IRH.host) IRH.host.visible = IRH.on; if (IRH.holo) IRH.holo.g.visible = false; for (const h of IRH.list) if (h.bub) h.bub.style.opacity = '0'; try { localStorage.setItem('santa.iris', IRH.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('HUB', b); }, 0);
