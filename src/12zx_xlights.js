// ================================================================ CHRISTMAS LIGHTS (lane C; his, Dec 19: "red and green Christmas lights ... our set is in the dark
// now ... a great opportunity for glowing variations of Christmas lights ... start off simple, then get more complex ... make it look beautiful and cool").
// SLICE 1, SIMPLE: strings of bulbs along every building's roof edges + eaves -- found from the block grid itself (01_world cells / structs): a cell with no
// cell above it and an open side is an eave, and its top edge gets XL.per bulbs, a hair proud of the face and just under the top. Structures shorter than
// XL.minH (barriers, crates) get none. Each structure picks a SCHEME by its id (classic red / green / warm white, all warm white, candy red / white).
// ONE instanced draw for every bulb in the city: a camera-facing quad (2 tris), additive, HDR so it BLOOMS, no real lights (mobile). The GPU twinkles each
// bulb on its own slow phase, with a rare bright glint; dimmer by day, full at night. Kept in step with the city: every XL.scanMs the structures whose cell
// count changed (a chunk streamed in / out, a wall shot away) are re-strung, the rest are left alone. Each bulb carries its structure's STATE (aSt, 0 = on;
// slots for SAFE / SIEGED / CURSED / DELIVERED, slice 3). Perf LOOK: XMAS LIGHTS ON / OFF (santa.xlights). Debug: JAX.XL (.stat()).
const XL = { on: (() => { try { return localStorage.getItem('santa.xlights') !== '0'; } catch (e) { return true; } })(),
  cap: 30000, per: 2, minH: 2.5, out: .04, down: .07, sag: .09, span: 1, size: .15, sizeFar: .008, scanMs: 500, glow: 3, day: .55,
  schemes: [[0xff2a2a, 0x22ff4a, 0xffd28a], [0xffcf86, 0xffd9a0, 0xffc070], [0xff2a2a, 0xfff2e6], [0xff2a2a, 0x22ff4a, 0xffd28a, 0x3aa0ff]],
  schemeW: [.5, .25, .15, .1],   /* how often each scheme is picked (classic RGW, warm white, candy, classic + blue) */
  sets: new Map(), n: 0, dirty: false, t: 0, last: 0, scans: 0, mesh: null };
const XLU = { uT: { value: 0 }, uNight: { value: 0 }, uK: { value: 1 }, uS: { value: new THREE.Vector2(XL.size, XL.sizeFar) } };
{ const N = XL.cap, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));   /* rgb + its own phase */
  g.setAttribute('aSt', new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: XLU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aP; attribute vec4 aC; attribute float aSt; uniform float uT; uniform vec2 uS; varying vec2 vU; varying vec3 vC; varying float vB;
      void main() { vec4 mv = viewMatrix * vec4(aP, 1.); float d = -mv.z, ph = aC.a;
        float tw = .74 + .26 * sin(uT * (.9 + ph * 1.6) + ph * 40.);   /* each bulb's own slow twinkle */
        tw += pow(max(0., sin(uT * .37 + ph * 91.)), 60.) * 1.6;      /* + a rare bright glint */
        vB = aSt > .5 ? 0. : tw; vC = aC.rgb; vU = position.xy + .5;
        mv.xy += position.xy * (uS.x + d * uS.y) * (aSt > .5 ? 0. : 1.);   /* a far bulb grows a little so it never drops under a pixel */
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uNight, uK; varying vec2 vU; varying vec3 vC; varying float vB;
      void main() { vec2 q = vU - .5; float r2 = dot(q, q) * 4.; if (r2 > 1.) discard;
        float core = exp(-r2 * 7.), halo = exp(-r2 * 2.2) * .55;
        vec3 c = vC * (core * 2.2 + halo) + vec3(1.) * core * core * .6;   /* the hot white heart of the bulb */
        gl_FragColor = vec4(c * vB * uK * mix(${XL.day.toFixed(2)}, 1., uNight) * ${XL.glow.toFixed(2)}, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = XL.on; scene.add(m); XL.mesh = m; }
const xlHash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function xlScheme(sid) { let h = xlHash(+sid || 0), i = 0; for (; i < XL.schemeW.length - 1; i++) { if (h < XL.schemeW[i]) break; h -= XL.schemeW[i]; } return i; }
/* one structure's bulbs: [x, y, z, colorHex, phase] along its eaves */
function xlString(sid, set) { const out = []; let jMin = 1e9, jMax = -1e9;
  for (const K of set) { const c = cells.get(K); if (!c) continue; if (c.j < jMin) jMin = c.j; if (c.j > jMax) jMax = c.j; }
  if ((jMax - jMin + 1) * CELL < XL.minH) return out;
  const pal = XL.schemes[xlScheme(sid)], D = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let n = 0;
  for (const K of set) { const c = cells.get(K); if (!c || cells.has(key(c.i, c.j + 1, c.k))) continue;
    for (const [dx, dz] of D) { if (cells.has(key(c.i + dx, c.j, c.k + dz))) continue;
      for (let s = 0; s < XL.per; s++) { const t = (s + .5) / XL.per, al = (dx ? c.k + t : c.i + t) * CELL, y = (c.j + 1) * CELL - XL.down - XL.sag * Math.sin(Math.PI * ((al / XL.span) % 1 + 1) % 1);   /* the string SAGS between its hooks (every XL.span m) */
        const x = dx ? (c.i + .5 + dx * .5) * CELL + dx * XL.out : (c.i + t) * CELL, z = dz ? (c.k + .5 + dz * .5) * CELL + dz * XL.out : (c.k + t) * CELL;
        const along = dx ? (c.k + t) : (c.i + t);   /* the colour runs along the edge, so a string reads R G W R G W */
        out.push(x, y, z, pal[((Math.round(along * XL.per) % pal.length) + pal.length) % pal.length], xlHash(x * 3.1 + z * 7.7 + y)); n++; } } }
  return out; }
function xlScan() { if (typeof structs === 'undefined' || (typeof GF !== 'undefined' && GF.local)) return; let ch = false;
  for (const [sid, set] of structs) { const S = XL.sets.get(sid); if (S && S.size === set.size) continue; XL.sets.set(sid, { size: set.size, b: xlString(sid, set), state: S ? S.state : 0 }); ch = true; }
  for (const sid of XL.sets.keys()) if (!structs.has(sid) || !structs.get(sid).size) { XL.sets.delete(sid); ch = true; }
  if (ch) XL.dirty = true; XL.scans++; }
function xlUpload() { const g = XL.mesh.geometry, P = g.attributes.aP.array, C = g.attributes.aC.array, St = g.attributes.aSt.array, col = new THREE.Color(); let n = 0;
  for (const S of XL.sets.values()) { S.start = n; const b = S.b; for (let q = 0; q < b.length && n < XL.cap; q += 5, n++) {
      P[n * 3] = b[q]; P[n * 3 + 1] = b[q + 1]; P[n * 3 + 2] = b[q + 2]; col.setHex(b[q + 3]); C[n * 4] = col.r; C[n * 4 + 1] = col.g; C[n * 4 + 2] = col.b; C[n * 4 + 3] = b[q + 4]; St[n] = S.state || 0; } S.count = n - S.start; }
  g.instanceCount = n; XL.n = n; for (const k of ['aP', 'aC', 'aSt']) g.attributes[k].needsUpdate = true; XL.dirty = false; }
function xlTick(dt) { if (!XL.mesh) return; XL.mesh.visible = XL.on && !(typeof selecting !== 'undefined' && selecting); if (!XL.mesh.visible) return;
  XL.t += dt; XLU.uT.value = XL.t; XLU.uNight.value = typeof TIME !== 'undefined' ? TIME.f : 1;
  const now = performance.now(); if (now - XL.last > XL.scanMs) { XL.last = now; try { xlScan(); } catch (e) { console.warn('xlights', e); } } if (XL.dirty) xlUpload(); }
/* ticked once a frame from the backdrop tick (00c cybTick, lane C's own part) */
setTimeout(() => { if (window.JAX) window.JAX.XL = Object.assign(XL, { stat: () => ({ bulbs: XL.n, houses: [...XL.sets.values()].filter(S => S.b.length).length, scans: XL.scans }) });
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'XMAS LIGHTS: ' + (XL.on ? 'ON (' + XL.n + ' bulbs, 1 draw)' : 'OFF'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XL.on = !XL.on; l(); try { localStorage.setItem('santa.xlights', XL.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
