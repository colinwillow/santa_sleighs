// ---------------------------------------------------------------- SHAFTS (build 767, design sandbox ?sb=shaft; his: "what if we go vertical DOWN: shafts
// literally 15-50 feet deep... completely black down in the tube... turn on your x-ray goggles to see the perimeter... you break it and drop down... at the
// end there's a generator you have to break"). The plan: docs/SHAFTS.md. The world has no underground (one plane at y 0), so the SURFACE is raised:
// a 20 m PLATEAU of painted static mass with a 6 m TUBE cut down it into a 16 m CHAMBER at the real ground. A breakable PLUG of blocks caps the tube;
// inside, the camera hangs TOP-DOWN on the tube's axis and the world goes BLACK unless the goggles are up (the echo-scan shows the walls, the generator
// shows as its x-ray model, its wire runs up to the heart on the plateau). An aimed jump pad under the tube throws her back out. Sandbox only.
const SHAFT = { on: /[?&]sb=shaft\b/.test(location.search), c: [-78, 0], top: 20, hole: 3, ch: 8, chH: 7, half: 20, dark: 0 };
function shaftIn(x, y, z) { const [cx, cz] = SHAFT.c; if (y > SHAFT.top + .2) return false;
  if (Math.abs(x - cx) < SHAFT.hole && Math.abs(z - cz) < SHAFT.hole) return true;                                                  /* the tube */
  return y < SHAFT.chH && Math.abs(x - cx) < SHAFT.ch && Math.abs(z - cz) < SHAFT.ch; }                                            /* the chamber */
function shaftBuild() { if (!SHAFT.on || SHAFT.built) return; SHAFT.built = true; const [cx, cz] = SHAFT.c, T = SHAFT.top, h = SHAFT.hole, c = SHAFT.ch, H = SHAFT.chH, F = SHAFT.half;
  const S = (x0, y0, z0, x1, y1, z1) => addStatic(cx + (x0 + x1) / 2, (y0 + y1) / 2, cz + (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0x5a4f70);
  S(-F, H, -F, -h, T, F); S(h, H, -F, F, T, F); S(-h, H, h, h, T, F); S(-h, H, -F, h, T, -h);        // the upper mass round the tube (y 7-20)
  S(-F, 0, -F, -c, H, F); S(c, 0, -F, F, H, F); S(-c, 0, c, c, H, F); S(-c, 0, -F, c, H, -c);        // the lower mass round the chamber (y 0-7)
  // the PLUG: one course of blocks over the tube's mouth, a grate of grey with a yellow rim, held in place (a hit takes a block, the rest stay)
  const sid = nextSid++; ANCHSID.add(sid); const j = Math.round(T / CELL) - 1;
  for (let x = -h; x < h - 1e-6; x += CELL) for (let z = -h; z < h - 1e-6; z += CELL) { const rim = x < -h + .6 || z < -h + .6 || x > h - 1.1 || z > h - 1.1, fam = rim ? 'pj3' : 'pj7';
    addCell(Math.floor((cx + x + .01) / CELL), j, Math.floor((cz + z + .01) / CELL), FAMCOL[fam] ?? 0x56525e, sid, fam); }
  cellsDirty();
  // the way OUT: an aimed jump pad under the tube (off its centre, so a fall doesn't land on it) -> up the tube, across onto the plateau
  hubPad(cx - 2.2, 0, cz - 2.2, [cx - 6, T, cz - 2.2]);
  const P = player; P.pos.set(cx - 7, T + .2, cz + 6); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(cx - P.pos.x, cz - P.pos.z); }
// THE DARK: a black quad that comes up while the camera is inside (unless the goggles are up)
const shaftDark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uD: { value: 0 } }, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false,
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float uD; void main() { gl_FragColor = vec4(0., 0., 0., uD); }' })); /* black OVER (not a multiply: HDR neon would shine through one) */
shaftDark.frustumCulled = false; shaftDark.visible = false; shaftDark.renderOrder = 1e6; shaftDark.userData.noLook = true; scene.add(shaftDark);
setTimeout(() => { try { shaftDark.visible = true; renderer.compile(shaftDark, camera, scene); shaftDark.visible = false; } catch (e) {} }, 0);
// the CAMERA inside: top-down on the tube's axis, ~9 m above her (capped just over the mouth); in the chamber the plateau mass above is see-through
// from within (its faces only render from outside): a free cutaway of the room. Called from 10_update after the normal camera.
function shaftCam(cam, P, dt) { if (!SHAFT.on) return; if (!SHAFT.built) { if (selecting) return; shaftBuild(); } const inside = shaftIn(P.pos.x, P.pos.y, P.pos.z);
  const gog = typeof GOG !== 'undefined' && GOG.k > .5; SHAFT.dark += ((shaftIn(cam.position.x, cam.position.y, cam.position.z) || inside) && !gog ? 1 : -1) * Math.min(1, (dt || .016) * 4); SHAFT.dark = Math.max(0, Math.min(1, SHAFT.dark));
  shaftDark.visible = SHAFT.dark > .01; shaftDark.material.uniforms.uD.value = SHAFT.dark;
  if (!inside) return; const [cx, cz] = SHAFT.c, y = Math.min(P.pos.y + 9, SHAFT.top + 4);
  cam.position.set(P.pos.x * .35 + cx * .65, y, P.pos.z * .35 + cz * .65 + 1.2); cam.lookAt(P.pos.x, P.pos.y + .6, P.pos.z); }
// the GENERATOR in the chamber, its heart (a beacon) on the plateau top: a real hive sector (built by hiveTick like the others), so the goggles wire,
// the x-ray model and the generator fight all come with it
if (SHAFT.on) HIVE.sectors.push({ id: 'shaft', kind: 'flyer', beacon: [SHAFT.c[0] + 12, SHAFT.top, SHAFT.c[1] + 12], hubs: [{ p: [SHAFT.c[0] + 4, 0, SHAFT.c[1] + 4], gen: 1 }] });
setTimeout(() => { if (window.JAX) window.JAX.shaft = { SHAFT, build: shaftBuild, inside: shaftIn }; }, 0);
