// ================================================================ CHRISTMAS LIGHTS (lane C; his, Dec 19: "red and green Christmas lights ... our set is in the dark
// now ... a great opportunity for glowing variations of Christmas lights ... start off simple, then get more complex ... make it look beautiful and cool").
// SLICE 1, SIMPLE: strings of bulbs along every building's roof edges + eaves -- found from the block grid itself (01_world cells / structs): a cell with no
// cell above it and an open side is an eave, and its top edge gets XL.per bulbs, a hair proud of the face and just under the top, sagging between hooks.
// Structures shorter than XL.minH (barriers, crates) get none. Each structure picks a SCHEME by its id (classic red / green / warm white, all warm white,
// candy red / white, classic + blue). ONE instanced draw for every bulb in the city: a camera-facing quad (2 tris), additive, HDR so it BLOOMS, no real
// lights (mobile). The GPU twinkles each bulb on its own slow phase, with a rare bright glint; dimmer by day, full at night. Kept in step with the city:
// every XL.scanMs the structures whose cell count changed (a chunk streamed in / out, a wall shot away) are re-strung, the rest are left alone.
// SLICE 2, THE API (window.XLIGHTS, for every lane's own houses -- lane F's chimney house, lane G's fracture houses ...):
//   XLIGHTS.addString(points, { scheme, house, parent, spacing, sag }) -> id   points: [[x, y, z], ...] or Vector3s, a polyline the bulbs run along
//       (WORLD metres, or LOCAL to `parent`, an Object3D the string then follows every frame -- it breaks away, it moves, the bulbs go with it; a parent
//       taken out of the scene or hidden hides its strings). scheme: 'classic' | 'warm' | 'candy' | 'blue' | [hex, hex, ...]. spacing: m between bulbs
//       (.25). sag: m the string dips between two points (.06). house: any key -- the house this string belongs to, for setState (default: its own id).
//   XLIGHTS.addLoop(points, o) | addWindow(centre, w, h, normal, o) | addEaves(min, max, o) | addPorch(a, b, h, o): the same, shaped for a house (closed outline /
//       a frame round a window or door / the 4 top edges of a box / scalloped swags between two posts)
//   XLIGHTS.remove(id) / XLIGHTS.removeHouse(house)
//   XLIGHTS.setState(house, state)   'on' | 'off' | 'safe' | 'sieged' | 'cursed' | 'delivered'   (XLIGHTS.stateOf(house); clearState(house) = back to automatic)
//   XLIGHTS.cityHouse(sid) -> the house key of a city building (its structure id), so a lane can set the state of a building it found by sid
// THE STATES (slice 3 sets them on the city's houses on its own): SAFE = steady warm, no twinkle (deliver here) | SIEGED = half the bulbs dead and spitting
// sparks, the rest flickering red | CURSED = sickly green / purple, a slow evil pulse rolling along the string | DELIVERED = the string lights up bulb by bulb
// from the first, then a chase + a sparkle burst | OFF = dark. Each bulb carries its house's state + when it changed (aS). Perf LOOK: XMAS LIGHTS ON / OFF
// (santa.xlights). Debug: JAX.XL (.stat()).
const XL = { on: (() => { try { return localStorage.getItem('santa.xlights') !== '0'; } catch (e) { return true; } })(),
  cap: 30000, per: 2, minH: 2.5, out: .04, down: .07, sag: .09, span: 1, size: .13, minPx: 3, lodPx: 5.5, scanMs: 500, glow: 2.3, day: .6,
  schemes: [[0xff2a2a, 0x22ff4a, 0xffd28a], [0xffcf86, 0xffd9a0, 0xffc070], [0xff2a2a, 0xfff2e6], [0xff2a2a, 0x22ff4a, 0xffd28a, 0x3aa0ff]],
  schemeN: { classic: 0, warm: 1, candy: 2, blue: 3 },
  schemeW: [.5, .25, .15, .1],   /* how often each scheme is picked for a city house (classic RGW, warm white, candy, classic + blue) */
  ST: { on: 0, off: 1, safe: 2, sieged: 3, cursed: 4, delivered: 5 },
  auto: true, autoMs: 1000, siegeR: 8, cursedP: .07, manual: new Set(), lastAuto: 0, autoN: {},   /* SLICE 3: the city's houses pick their own state (xlAuto) */
  sets: new Map(), seen: new Map(), ext: new Map(), state: new Map(), extId: 1, n: 0, dirty: false, t: 0, last: 0, scans: 0, mesh: null };
const XLU = { uT: { value: 0 }, uNight: { value: 0 }, uK: { value: 1 }, uS: { value: new THREE.Vector2(XL.size, XL.minPx) }, uPx: { value: 1000 } };   /* uPx: screen pixels per metre at 1 m (from the drawing buffer + fov) */
{ const N = XL.cap, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));   /* rgb + its own phase */
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;   /* state, when it was set, its order along the string */
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: XLU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aP; attribute vec4 aC; attribute vec3 aS; uniform float uT, uPx; uniform vec2 uS; varying vec2 vU; varying vec3 vC; varying float vB;
      float xh(float n) { return fract(sin(n) * 43758.5453); }
      void main() { vec4 mv = viewMatrix * vec4(aP, 1.); float d = -mv.z, ph = aC.a, st = aS.x, age = uT - aS.y, ord = aS.z; vec3 col = aC.rgb;
        float b = .74 + .26 * sin(uT * (.9 + ph * 1.6) + ph * 40.);   /* each bulb's own slow twinkle */
        b += pow(max(0., sin(uT * .37 + ph * 91.)), 60.) * 1.6;      /* + a rare bright glint */
        if (st > .5 && st < 1.5) b = 0.;                                                                    /* OFF */
        else if (st > 1.5 && st < 2.5) { col = mix(col, vec3(1., .74, .42), .55); b = .95 + .05 * sin(uT * .6 + ph * 6.); }   /* SAFE: steady, warm */
        else if (st > 2.5 && st < 3.5) { float alive = step(.5, fract(ph * 7.31)), fl = step(.38, xh(floor(uT * 13. + ph * 50.) * 12.9898));
          col = mix(vec3(1., .14, .06), vec3(1., .85, .55), 1. - alive); b = alive * (.3 + .95 * fl) + (1. - alive) * pow(max(0., sin(uT * 2.7 + ph * 77.)), 140.) * 3.5; }   /* SIEGED: half dead + sparking, the rest flickering red */
        else if (st > 3.5 && st < 4.5) { col = mix(vec3(.4, 1., .12), vec3(.7, .12, 1.), step(.5, fract(ord * .5))); float p = .5 + .5 * sin(uT * .9 - ord * .14); b = .12 + 1.15 * p * p; }   /* CURSED: sickly green / purple, a slow pulse rolling along */
        else if (st > 4.5) { float on = smoothstep(0., .25, age - ord * .025), chase = step(.62, fract(ord * .2 - uT * 1.5)), burst = exp(-age * 1.1) * (.5 + .5 * sin(uT * 31. + ph * 20.));
          b = on * (1.05 + .55 * chase + 2.6 * burst); }                                                   /* DELIVERED: lights up bulb by bulb, then a chase + a sparkle burst */
        /* (b196, his phone: "long smeared white bars") SIZE BY PIXELS: a real ~11 cm bulb, never under uS.y px -- and when the bulbs of a string would crowd
           closer than ${XL.lodPx} px apart, every other one goes (then 3 of 4), so far strings stay a row of DOTS instead of overlapping into a bar */
        float ppm = uPx / max(d, .1), gap = ${(CELL / XL.per).toFixed(3)} * ppm;
        float keep = gap > ${XL.lodPx.toFixed(1)} ? 1. : gap > ${(XL.lodPx / 2).toFixed(1)} ? step(fract(ord * .5), .25) : step(fract(ord * .25), .1);
        b *= keep; vB = b; vC = col; vU = position.xy + .5;
        mv.xy += position.xy * max(uS.x, uS.y / ppm) * step(.001, b);   /* a dark bulb draws nothing */
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uNight, uK; varying vec2 vU; varying vec3 vC; varying float vB;
      void main() { vec2 q = vU - .5; float r2 = dot(q, q) * 4.; if (r2 > 1.) discard;
        float core = exp(-r2 * 6.), halo = exp(-r2 * 3.) * .35;
        vec3 c = vC * (core * 1.9 + halo) + vec3(1.) * core * core * .22;   /* the COLOUR carries it; only a small white heart (more white bloomed every string to a white bar) */
        gl_FragColor = vec4(c * vB * uK * mix(${XL.day.toFixed(2)}, 1., uNight) * ${XL.glow.toFixed(2)}, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = XL.on; scene.add(m); XL.mesh = m; }
const xlHash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function xlScheme(sid) { let h = xlHash(+sid || 0), i = 0; for (; i < XL.schemeW.length - 1; i++) { if (h < XL.schemeW[i]) break; h -= XL.schemeW[i]; } return i; }
const xlPal = s => Array.isArray(s) ? s : XL.schemes[XL.schemeN[s] ?? 0];
/* one structure's bulbs: [x, y, z, colorHex, phase] along its eaves */
function xlString(sid, set) { const out = []; let jMin = 1e9, jMax = -1e9;
  for (const K of set) { const c = cells.get(K); if (!c) continue; if (c.j < jMin) jMin = c.j; if (c.j > jMax) jMax = c.j; }
  if ((jMax - jMin + 1) * CELL < XL.minH) return out;
  const pal = XL.schemes[xlScheme(sid)], D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const K of set) { const c = cells.get(K); if (!c || cells.has(key(c.i, c.j + 1, c.k))) continue;
    for (const [dx, dz] of D) { if (cells.has(key(c.i + dx, c.j, c.k + dz))) continue;
      for (let s = 0; s < XL.per; s++) { const t = (s + .5) / XL.per, al = (dx ? c.k + t : c.i + t) * CELL, y = (c.j + 1) * CELL - XL.down - XL.sag * Math.sin(Math.PI * ((al / XL.span) % 1 + 1) % 1);   /* the string SAGS between its hooks (every XL.span m) */
        const x = dx ? (c.i + .5 + dx * .5) * CELL + dx * XL.out : (c.i + t) * CELL, z = dz ? (c.k + .5 + dz * .5) * CELL + dz * XL.out : (c.k + t) * CELL;
        const along = dx ? (c.k + t) : (c.i + t);   /* the colour runs along the edge, so a string reads R G W R G W */
        out.push(x, y, z, pal[((Math.round(along * XL.per) % pal.length) + pal.length) % pal.length], xlHash(x * 3.1 + z * 7.7 + y)); } } }
  return out; }
/* a house still falling together gets its lights when it stands (they hung in the empty air) */
function xlWaits(sid) { for (const c of appearing) { if (!c.keys) continue; if (!c.xlSids) { c.xlSids = new Set(); for (const K of c.keys) { const q = cells.get(K); if (q) c.xlSids.add(q.sid); } } if (c.xlSids.has(sid)) return true; } return false; }
function xlScan() { if (typeof structs === 'undefined' || (typeof GF !== 'undefined' && GF.local)) return; let ch = false;
  for (const [sid, set] of structs) { const S = XL.sets.get(sid); if (appearing.length && xlWaits(sid)) { if (S) { XL.sets.delete(sid); ch = true; } continue; } if (S && S.size === set.size) continue; if (!S) { const n = (XL.seen.get(sid) || 0) + 1; XL.seen.set(sid, n); if (n < 3) continue; }   /* 3 scans: its chunk may still be laying it out, before it counts as appearing */ const b = xlString(sid, set); let cx = 0, cz = 0;
    for (let q = 0; q < b.length; q += 5) { cx += b[q]; cz += b[q + 2]; } const nb = b.length / 5; XL.sets.set(sid, { size: set.size, b, cx: nb ? cx / nb : 0, cz: nb ? cz / nb : 0 }); ch = true; }
  for (const sid of XL.sets.keys()) if (!structs.has(sid) || !structs.get(sid).size) { XL.sets.delete(sid); XL.seen.delete(sid); ch = true; }
  if (ch) XL.dirty = true; XL.scans++; }
/* an API string: its bulbs laid along the polyline (local to its parent when it has one) */
const _xlV = new THREE.Vector3(), _xlB = new THREE.Vector2();
function xlLay(E) { const pts = E.pts, pal = E.pal, out = [], M = E.parent ? E.parent.matrixWorld : null; let along = 0;
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L < 1e-4) continue;
    const n = Math.max(1, Math.round(L / E.spacing));
    for (let s = (i ? 1 : 0); s <= n; s++) { const u = s / n; _xlV.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - E.sag * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u);
      if (M) _xlV.applyMatrix4(M); const k = out.length / 5; out.push(_xlV.x, _xlV.y, _xlV.z, pal[k % pal.length], xlHash(E.id * 13.7 + k * 1.618)); } along += L; }
  E.b = out; E.sig = M ? M.elements.join() : ''; }
function xlUpload() { const g = XL.mesh.geometry, P = g.attributes.aP.array, C = g.attributes.aC.array, S3 = g.attributes.aS.array, col = new THREE.Color(); let n = 0;
  const put = (b, house) => { const st = XL.state.get(house), sc = st ? st.s : 0, st0 = st ? st.t : 0, start = n;
    for (let q = 0; q < b.length && n < XL.cap; q += 5, n++) { P[n * 3] = b[q]; P[n * 3 + 1] = b[q + 1]; P[n * 3 + 2] = b[q + 2]; col.setHex(b[q + 3]);
      C[n * 4] = col.r; C[n * 4 + 1] = col.g; C[n * 4 + 2] = col.b; C[n * 4 + 3] = b[q + 4]; S3[n * 3] = sc; S3[n * 3 + 1] = st0; S3[n * 3 + 2] = n - start; } };
  for (const [sid, S] of XL.sets) put(S.b, 'sid:' + sid);
  for (const E of XL.ext.values()) if (!E.hidden) put(E.b, E.house);
  g.instanceCount = n; XL.n = n; for (const k of ['aP', 'aC', 'aS']) g.attributes[k].needsUpdate = true; XL.dirty = false; }
function xlFollow() { for (const E of XL.ext.values()) { if (!E.parent) continue; let o = E.parent, inScene = false, vis = true; while (o) { if (!o.visible) vis = false; if (o === scene) { inScene = true; break; } o = o.parent; }
    const hid = !inScene || !vis; if (hid !== !!E.hidden) { E.hidden = hid; XL.dirty = true; } if (hid) continue;
    if (E.parent.matrixWorld.elements.join() !== E.sig) { xlLay(E); XL.dirty = true; } } }
function xlTick(dt) { if (!XL.mesh) return; XL.mesh.visible = XL.on && !(typeof selecting !== 'undefined' && selecting); if (!XL.mesh.visible) return;
  XL.t += dt; XLU.uT.value = XL.t; XLU.uNight.value = typeof TIME !== 'undefined' ? TIME.f : 1;
  try { renderer.getDrawingBufferSize(_xlB); XLU.uPx.value = _xlB.y / (2 * Math.tan((camera.fov || 50) * Math.PI / 360)); } catch (e) {}
  const now = performance.now(); if (now - XL.last > XL.scanMs) { XL.last = now; try { xlScan(); } catch (e) { console.warn('xlights', e); } }
  if (XL.auto && now - XL.lastAuto > XL.autoMs) { XL.lastAuto = now; try { xlAuto(); } catch (e) { console.warn('xlights auto', e); } }
  if (XL.ext.size) try { xlFollow(); } catch (e) {} if (XL.dirty) xlUpload(); }
/* SLICE 3, LIGHTS SAY WHAT A HOUSE IS (once a second, from this part only -- no other lane's file edited, every read typeof-guarded):
   SAFE / DELIVERED = lane E's safe houses (12w SAFEH: every lit structure whose centre is inside a record's footprint takes it; R.done = delivered, on this phone
   or sent by another: 'dv'); SIEGED = any house with a live SNOWMAN within XL.siegeR m (04d G.snow); CURSED = a fixed XL.cursedP share of the other houses, picked
   by a hash of the house's position (the same houses on every phone); the rest plain twinkling. A state set through XLIGHTS.setState is MANUAL: auto never
   overrides it. Versus (DESIGN.md Naughty vs Nice: lit vs dark) can set states the same way. */
function xlAutoSet(h, s) { if (XL.manual.has(h)) return; const cur = XL.state.get(h); if (s === 0) { if (cur) { XL.state.delete(h); XL.dirty = true; } return; } if (cur && cur.s === s) return; XL.state.set(h, { s, t: XL.t }); XL.dirty = true; }
function xlAuto() { const want = new Map(), n = { safe: 0, delivered: 0, sieged: 0, cursed: 0 };
  try { if (typeof SAFEH !== 'undefined') for (const R of SAFEH) { if (R.x0 == null) continue; const s = R.done ? XL.ST.delivered : XL.ST.safe;
      for (const [sid, S] of XL.sets) if (S.b.length && S.cx >= R.x0 - .3 && S.cx <= R.x1 + .3 && S.cz >= R.z0 - .3 && S.cz <= R.z1 + .3) want.set(sid, s); } } catch (e) {}
  let snow = []; try { if (typeof golems !== 'undefined') snow = golems.filter(G => G && G.alive && G.snow && G.pos); } catch (e) {}
  for (const [sid, S] of XL.sets) { if (!S.b.length) continue; let s = want.get(sid);
    if (s == null && snow.length) for (const G of snow) if (Math.hypot(G.pos.x - S.cx, G.pos.z - S.cz) < XL.siegeR) { s = XL.ST.sieged; break; }
    if (s == null && xlHash(Math.round(S.cx / 2) * 73.1 + Math.round(S.cz / 2) * 151.7) < XL.cursedP) s = XL.ST.cursed;
    if (s == null) s = 0; xlAutoSet('sid:' + sid, s); for (const k in n) if (s === XL.ST[k]) n[k]++; }
  for (const h of [...XL.state.keys()]) if (h.startsWith('sid:') && !XL.sets.has(+h.slice(4)) && !XL.manual.has(h)) XL.state.delete(h);
  XL.autoN = n; }
/* ticked once a frame from the backdrop tick (00c cybTick, lane C's own part) */
const XLIGHTS = window.XLIGHTS = {
  addString(points, o = {}) { const id = XL.extId++, pts = (points || []).map(p => Array.isArray(p) ? [+p[0], +p[1], +p[2]] : [p.x, p.y, p.z]);
    const E = { id, pts, pal: xlPal(o.scheme || 'classic'), house: o.house != null ? o.house : 'x' + id, parent: o.parent || null, spacing: Math.max(.05, o.spacing || .25), sag: o.sag ?? .06, hidden: false };
    xlLay(E); XL.ext.set(id, E); XL.dirty = true; return id; },
  /* shapes for real houses (lane G's neighbourhood): each returns an id like addString; same options (+ parent: the coords are then local to it) */
  addLoop(points, o = {}) { const P = (points || []).map(p => Array.isArray(p) ? p : [p.x, p.y, p.z]); return P.length ? this.addString(P.concat([P[0]]), o) : 0; },   /* a closed outline */
  addWindow(c, w, h, n = [0, 0, 1], o = {}) { const C = Array.isArray(c) ? c : [c.x, c.y, c.z], N = Array.isArray(n) ? n : [n.x, n.y, n.z], up = [0, 1, 0];   /* a frame round a window / door: centre, width, height, its outward normal */
    let rx = up[1] * N[2] - up[2] * N[1], rz = up[0] * N[1] - up[1] * N[0], ry = up[2] * N[0] - up[0] * N[2]; const L = Math.hypot(rx, ry, rz) || 1; rx /= L; ry /= L; rz /= L;
    const off = o.out ?? .04, cx = C[0] + N[0] * off, cy = C[1] + N[1] * off, cz = C[2] + N[2] * off, hw = w / 2, hh = h / 2, pt = (a, b) => [cx + rx * a, cy + b, cz + rz * a];
    return this.addLoop([pt(-hw, -hh), pt(hw, -hh), pt(hw, hh), pt(-hw, hh)], Object.assign({ sag: 0, spacing: .18 }, o)); },
  addEaves(min, max, o = {}) { const a = Array.isArray(min) ? min : [min.x, min.y, min.z], b = Array.isArray(max) ? max : [max.x, max.y, max.z], e = o.out ?? .05, y = b[1] - (o.down ?? .06);   /* the 4 top edges of a box (a roof line, a porch roof) */
    return this.addLoop([[a[0] - e, y, a[2] - e], [b[0] + e, y, a[2] - e], [b[0] + e, y, b[2] + e], [a[0] - e, y, b[2] + e]], Object.assign({ sag: .07, spacing: .3 }, o)); },
  addPorch(a, b, h, o = {}) { const A = Array.isArray(a) ? a : [a.x, a.y, a.z], B = Array.isArray(b) ? b : [b.x, b.y, b.z], n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / (o.drop || 1.2))), P = [];   /* swags between posts: a scalloped line from a to b, h above them */
    for (let i = 0; i <= n; i++) { const u = i / n; P.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + (h || 0), A[2] + (B[2] - A[2]) * u]); } return this.addString(P, Object.assign({ sag: .16, spacing: .22 }, o)); },
  remove(id) { if (XL.ext.delete(id)) XL.dirty = true; },
  removeHouse(house) { for (const [id, E] of XL.ext) if (E.house === house) XL.ext.delete(id); XL.dirty = true; },
  setState(house, state) { const s = typeof state === 'number' ? state : XL.ST[String(state).toLowerCase()]; if (s == null) return; XL.manual.add(house); const cur = XL.state.get(house);
    if (cur && cur.s === s) return; XL.state.set(house, { s, t: XL.t }); XL.dirty = true; },
  clearState(house) { XL.manual.delete(house); XL.state.delete(house); XL.dirty = true; },   /* back to automatic */
  stateOf(house) { const c = XL.state.get(house); return c ? Object.keys(XL.ST).find(k => XL.ST[k] === c.s) : 'on'; },
  cityHouse: sid => 'sid:' + sid,
  schemes: Object.keys(XL.schemeN), states: Object.keys(XL.ST) };
setTimeout(() => { if (window.JAX) window.JAX.XL = Object.assign(XL, { api: XLIGHTS, stat: () => ({ bulbs: XL.n, houses: [...XL.sets.values()].filter(S => S.b.length).length, strings: XL.ext.size, states: XL.state.size, auto: XL.autoN, scans: XL.scans }) });
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'XMAS LIGHTS: ' + (XL.on ? 'ON (' + XL.n + ' bulbs, 1 draw)' : 'OFF'); l(); setInterval(l, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XL.on = !XL.on; l(); try { localStorage.setItem('santa.xlights', XL.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
