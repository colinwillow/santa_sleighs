// ================================================================ WEATHER (build 535, his: "can we put in rain and different weather effects --
// some rain, or lightning... on a switch"). Perf panel LOOK: WEATHER CLEAR / RAIN / STORM (santa.weather), default CLEAR. OFF = nothing drawn, nothing ticked.
//  * RAIN: streaks in a box that rides the camera (world-stable: each drop wraps through the box, so walking doesn't drag the rain), slanted by the
//    wind; one instanced draw, the GPU animates it. Lit like the city: pale by day, faint CYAN / MAGENTA neon at night. Plus SPLASH ticks on the floor
//    round her (one more draw). The ground + street asphalt go WET (roughness down toward a slick, a touch darker: the env + neon reflect more; no new
//    samplers, WETU.uWet in 01_world), and the fog pulls in (WX.fogK, 00_core selLights).
//  * STORM: heavier, windier rain, a darker sky (WX.dark), and LIGHTNING every 6-20 s: a flicker of sky + fog light (WX.flash, 00_core timeTick), the
//    clouds (504) flash from inside, a jagged glowing BOLT far out in the backdrop (drawn only while it lives), then a low rumble ~1-3 s later.
// Works in DAY / EVENING / NIGHT / DREAM (it reads TIME.f for the neon). Budget: 2 draws (3 during a bolt), all vertex math, small fragments.
// (SANTA b139, lane C, his: "snow in the air") SNOW (the default) + BLIZZARD join CLEAR / RAIN / STORM. A new key (santa.wx), so a phone that saved CLEAR
// under the old one still wakes up to snow. SNOW: soft flakes (one instanced draw, the GPU sways + drifts them, world-stable round the camera like the rain),
// a gusting wind that leans them and thickens the fall, a few low lavender MIST puffs drifting over the street (one more draw); the fog pulls in a little.
// BLIZZARD: three times the flakes, hard wind, flakes stretched by speed, the fog in close + a touch of gloom. Neither makes the ground wet. Tunables: WXN.
const WXC = { mode: (() => { try { const v = localStorage.getItem('santa.wx'); return ['SNOW', 'BLIZZARD', 'CLEAR', 'RAIN', 'STORM'].includes(v) ? v : 'SNOW'; } catch (e) { return 'SNOW'; } })(),
  box: new THREE.Vector3(34, 22, 34), drops: { RAIN: 1500, STORM: 2600 }, fall: { RAIN: 15, STORM: 21 }, wind: { RAIN: 3, STORM: 8 }, splash: 110,
  fogK: { CLEAR: 1, RAIN: .72, STORM: .58, SNOW: 1, BLIZZARD: 1 }, fk: 1, k: 0, wet: 0, storm: 0, windA: .7, next: 4, strike: -1, t: 0 };
const WXS = { life: .6, rate: 170, r: 8, i: 0, acc: 0, ms: 0, roof: 0, ref: [], rides: 0 };
// (build 663, his: "the rain should interact with buildings like it does the ground -- hit and drop splashes on the buildings, the blocks") WHERE A DROP
// LANDS: the TOP of its column, looked down from above the camera (the rain box's top) -- the highest static top / block top / arrival-piece top
// under it -- not the floor at her feet. A column with something solid at the rain's top (a tower, a roof over her) is SHELTERED: no splash.
// A cheap column lookup per splash (the STATIC boxes + a walk down the cell grid), never a raycast; ~170 a second.
// (build 665, his: "when rain hits a platform that's moving... the drops should stay with the platform") wxTop.hit = WHAT it landed on: the STATIC box
// (sky pads, crane tiles... every mover is a live STATIC box moved in place), 'arr' (the arrival piece), or null (ground / a block)
function wxTop(x, z, yTop) { let top = 0, hit = null; wxTop.hit = null;
  for (const b of STATIC) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) { if (b.max.y <= yTop) { if (b.max.y > top) { top = b.max.y; hit = b; } } else if (b.min.y < yTop) return NaN; }
  if (typeof arrGround === 'function') { const a = arrGround(x, z, yTop); if (a > top) { top = a; hit = 'arr'; } }
  const j0 = Math.floor(yTop / CELL); if (cellAt(x, (j0 + .5) * CELL, z)) return NaN;
  for (let j = j0 - 1; j >= 0 && (j + 1) * CELL > top; j--) if (cellAt(x, (j + .5) * CELL, z)) return (j + 1) * CELL;
  wxTop.hit = hit; return top; }   /* the splashes' ring buffer */
const WXU = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uB: { value: WXC.box }, uVel: { value: new THREE.Vector3(0, -15, 0) }, uNight: { value: 0 }, uK: { value: 0 },
  uP: { value: new THREE.Vector3() }, uFlash: WETU.uFlash, uSz: { value: new THREE.Vector2(1, 1) } };
// (build 555, his: "make a slider for the rain size -- smaller, THINNER"): the streaks are half as wide and a bit shorter by default; perf LOOK sliders
// RAIN WIDTH (.3-2x) + RAIN LENGTH (.5-1.5x) scale them (uSz), remembered (santa.rainW / santa.rainL)
{ const g = (k, d, lo, hi) => { try { const v = parseFloat(localStorage.getItem(k)); return v >= lo && v <= hi ? v : d; } catch (e) { return d; } }; WXU.uSz.value.set(g('santa.rainW', 1, .3, 2), g('santa.rainL', 1, .5, 1.5)); }
// ---- the RAIN: one instanced quad per drop
const wxRain = (() => { const N = WXC.drops.STORM, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = WXC.drops.RAIN;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: WXU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,   /* the billboard's winding flips with the view: never cull it */
    vertexShader: `attribute vec4 aS; uniform float uT; uniform vec3 uCam, uB, uVel; uniform vec2 uSz; varying vec2 vU; varying float vA, vS;
      void main() { vec3 v = uVel * (.85 + .3 * aS.w), rel = mod(aS.xyz * uB + v * uT - uCam + uB * .5, uB) - uB * .5, p = uCam + rel;   /* world-stable, wrapped round the camera */
        vec3 dir = normalize(v), e = p - cameraPosition; float d = length(e);
        vec3 side = normalize(cross(dir, e / max(d, 1e-3)));
        float len = (.5 + .5 * aS.w) * uSz.y, w = (.01 + d * .0012) * uSz.x;   /* a touch wider further out so the far drops don't alias away */
        vec3 wp = p + dir * position.y * len + side * position.x * w;
        vU = position.xy + .5; vS = aS.w;
        vA = smoothstep(uB.x * .5, uB.x * .3, length(rel.xz)) * smoothstep(uB.y * .5, uB.y * .32, abs(rel.y)) * smoothstep(1.5, 5., d);   /* soft box edges, none in her face */
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`,
    fragmentShader: `uniform float uNight, uK, uFlash; varying vec2 vU; varying float vA, vS;
      void main() { float across = 1. - abs(vU.x * 2. - 1.), along = smoothstep(.0, .75, vU.y);   /* head at the leading (lower) end, the tail fades */
        vec3 neon = mix(vec3(.25, .9, 1.), vec3(1., .3, .85), step(.62, vS));
        vec3 c = mix(vec3(.62, .66, .78) * .55, neon * 1. + vec3(.1), uNight) + vec3(.7, .65, 1.) * uFlash * 1.2;   /* pale by day; at night it catches the neon */
        gl_FragColor = vec4(c * across * along * vA * uK, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();
// ---- the SPLASHES: little rings + a tick, popping on the floor round her. (build 543, his: "the rain rings follow my player") WORLD-ANCHORED: each
// one is spawned at a world point within 8 m of her, on the floor THERE (floorBelow), and lives out its ring at that point; a ring buffer refills a
// few per frame round wherever she is now, so nothing slides at any speed.
const wxSplash = (() => { const N = WXC.splash, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); P.rotateX(-Math.PI / 2);
  g.index = P.index; g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv);
  const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
  const w = new Float32Array(N * 4).fill(-1e4); const aW = new THREE.InstancedBufferAttribute(w, 4); aW.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aW', aW);   /* world x, y, z + spawn time */
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: WXU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec4 aS, aW; uniform float uT, uK; uniform vec3 uP; varying vec2 vU; varying float vF, vS;
      void main() { vF = (uT - aW.w) / ${WXS.life.toFixed(2)}; vS = aS.w; vU = uv;
        if (vF < 0. || vF > 1.) { gl_Position = vec4(0., 0., 2., 1.); return; }   /* dead / not yet spawned: off the clip volume */
        float s = .1 + vF * .38;
        gl_Position = projectionMatrix * viewMatrix * vec4(aW.x + position.x * s, aW.y + .04, aW.z + position.z * s, 1.); }`,
    fragmentShader: `uniform float uNight, uK; varying vec2 vU; varying float vF, vS;
      void main() { float r = length(vU - .5) * 2.; if (r > 1.) discard;
        float ring = smoothstep(.14, .0, abs(r - .78)) * (1. - vF), tick = (1. - smoothstep(.0, .35, r)) * (1. - smoothstep(.0, .22, vF));
        vec3 neon = mix(vec3(.3, .9, 1.), vec3(1., .35, .85), step(.6, vS));
        vec3 c = mix(vec3(.6, .65, .8) * .5, neon * .7, uNight);
        gl_FragColor = vec4(c * (ring * .55 + tick * .9) * uK, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();
// ---- the BOLT: a jagged trunk + two branches, camera-facing ribbons (a hot core inside a wide violet glow), built on the CPU at each strike
const WXB = { seg: 48 }, wxBolt = (() => { const n = WXB.seg * 2 * 4, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const idx = []; for (let q = 0; q < WXB.seg * 2; q++) { const o = q * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } g.setIndex(idx); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aU; varying vec2 vU; void main() { vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uK; varying vec2 vU; void main() { float x = vU.x, core = vU.y; float a = core > .5 ? exp(-x * x * 6.) : exp(-x * x * 2.5) * .22; vec3 c = core > .5 ? vec3(1.6, 1.5, 2.2) : vec3(.55, .4, 1.2); gl_FragColor = vec4(c * a * uK * 3., 1.); }' }));
  m.frustumCulled = false; m.renderOrder = -1; m.visible = false; scene.add(m); return m; })();
function wxBuildBolt() { const g = wxBolt.geometry, P = g.attributes.position.array, U = g.attributes.aU.array, c = camera.position, R = Math.random;
  const fw = camera.getWorldDirection(new THREE.Vector3()), b = Math.atan2(-fw.x, -fw.z) + (R() - .5) * 1.4, dist = 230 + R() * 60, top = 175 + R() * 30, bot = -14;   /* somewhere out in front of her view */
  const pts = [[], [], []]; let x = c.x - Math.sin(b) * dist, z = c.z - Math.cos(b) * dist, y = top;
  const nT = 24; for (let i = 0; i <= nT; i++) { pts[0].push(new THREE.Vector3(x, y, z)); y -= (top - bot) / nT; x += (R() - .5) * 16; z += (R() - .5) * 16; }
  for (const k of [1, 2]) { const s = pts[0][4 + Math.floor(R() * 12)].clone(), dx = (R() - .5) * 2, dz = (R() - .5) * 2; pts[k].push(s);
    for (let i = 0; i < 6; i++) { const q = pts[k][i].clone(); q.x += dx * 12 + (R() - .5) * 9; q.z += dz * 12 + (R() - .5) * 9; q.y -= 9 + R() * 8; pts[k].push(q); } }
  let qn = 0; const e = new THREE.Vector3(), sd = new THREE.Vector3(), sg = new THREE.Vector3();
  const quad = (a, b2, w, core) => { if (qn >= WXB.seg * 2) return; sg.subVectors(b2, a); e.subVectors(a, c).normalize(); sd.crossVectors(sg, e).normalize().multiplyScalar(w); const o = qn * 4;
    for (const [j, p, s] of [[0, a, -1], [1, a, 1], [2, b2, -1], [3, b2, 1]]) { P[(o + j) * 3] = p.x + sd.x * s; P[(o + j) * 3 + 1] = p.y + sd.y * s; P[(o + j) * 3 + 2] = p.z + sd.z * s; U[(o + j) * 2] = s; U[(o + j) * 2 + 1] = core; } qn++; };
  pts.forEach((L, k) => { const w = k ? .55 : 1; for (let i = 0; i < L.length - 1; i++) { quad(L[i], L[i + 1], 1.3 * w, 1); quad(L[i], L[i + 1], 9 * w, 0); } });
  g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; g.setDrawRange(0, qn * 6); return dist; }
// ---- the tick (called from the backdrop tick every frame; returns at once when CLEAR and everything has dried / faded)
const wxRainTick = dt => { const M = WXC.snowy ? 'CLEAR' : WXC.mode, on = M !== 'CLEAR', st = M === 'STORM';
  if (!on && WXC.k < .001 && WXC.wet < .002 && WXC.storm < .001 && WXC.strike < 0) { if (wxRain.visible) { wxRain.visible = wxSplash.visible = wxBolt.visible = false; WETU.uWet.value = WETU.uStorm.value = WX.dark = WX.flash = WETU.uFlash.value = 0; WX.fogK = 1; } return; }   /* CLEAR: zero cost */
  WXC.k = damp(WXC.k, on ? 1 : 0, 1.2, dt); WXC.storm = damp(WXC.storm, st ? 1 : 0, .8, dt); WXC.wet = damp(WXC.wet, on ? 1 : 0, on ? .25 : .06, dt);   /* wet in ~8 s, dries over ~40 */
  WETU.uWet.value = WXC.wet < .002 ? 0 : WXC.wet; WETU.uStorm.value = WXC.storm; WX.dark = WXC.storm; WXC.fk = damp(WXC.fk, WXC.fogK[M], 1, dt); WX.fogK = WXC.fk;
  const vis = WXC.k > .01 && !selecting && !(typeof SEW !== 'undefined' && SEW.on && SEW.k > .4); /* (01c) no rain below the street */ wxRain.visible = wxSplash.visible = vis;
  if (vis) { WXC.t += dt; WXU.uT.value = WXC.t; WXU.uCam.value.copy(camera.position); WXU.uNight.value = TIME.f; WXU.uK.value = WXC.k;
    const fall = WXC.fall.RAIN + (WXC.fall.STORM - WXC.fall.RAIN) * WXC.storm, wind = WXC.wind.RAIN + (WXC.wind.STORM - WXC.wind.RAIN) * WXC.storm;
    WXU.uVel.value.set(Math.sin(WXC.windA) * wind, -fall, Math.cos(WXC.windA) * wind);
    wxRain.geometry.instanceCount = Math.round(WXC.drops.RAIN + (WXC.drops.STORM - WXC.drops.RAIN) * WXC.storm);
    wxSplash.visible = GF.kind === 'flat';
    if (wxSplash.visible) { const P = player, A = wxSplash.geometry.attributes.aW, w = A.array, N = WXC.splash; WXS.acc += WXS.rate * WXC.k * dt;   /* spawn round her NOW, keep them where they land */
      for (let n = Math.min(Math.floor(WXS.acc), 24); n > 0; n--) { const r = WXS.r * Math.sqrt(Math.random()), t = Math.random() * 6.2832, x = P.pos.x + Math.cos(t) * r, z = P.pos.z + Math.sin(t) * r;
        let y = NaN; const t0 = performance.now(); try { y = wxTop(x, z, Math.max(P.pos.y + 1.5, camera.position.y) + 10); } catch (e) {} WXS.ms += performance.now() - t0; const i = WXS.i * 4; WXS.i = (WXS.i + 1) % N;
        if (y > P.pos.y + .6) WXS.roof++;   /* (count: splashes landing above her feet -- roofs, ledges) */
        if (Number.isFinite(y) && y > P.pos.y - 12) { w[i] = x; w[i + 1] = y; w[i + 2] = z; w[i + 3] = WXC.t + Math.random() * .05;
          const h = wxTop.hit; WXS.ref[i >> 2] = h === 'arr' ? { arr: 1 } : h ? { b: h, ox: x - h.min.x, oz: z - h.min.z, x0: h.min.x, y0: h.max.y, z0: h.min.z } : null; }
        else { w[i + 3] = -1e4; WXS.ref[i >> 2] = null; } }
      // RIDERS: a splash on a box that has moved since it landed follows it (its offset from the box's corner, on its top); one on the arrival piece
      // keeps to its surface's height; a box that's gone (unloaded / smashed) takes its splashes with it
      WXS.rides = 0; for (let s = 0; s < N; s++) { const R = WXS.ref[s]; if (!R) continue; const i = s * 4; if (WXC.t - w[i + 3] > WXS.life) { WXS.ref[s] = null; continue; }
        if (R.arr) { const a = arrTopAt(w[i], w[i + 2]); if (a > -1e8) w[i + 1] = a; continue; }
        const b = R.b; if (b.min.x !== R.x0 || b.max.y !== R.y0 || b.min.z !== R.z0) { if (STATIC.indexOf(b) < 0) { w[i + 3] = -1e4; WXS.ref[s] = null; continue; }
          w[i] = b.min.x + R.ox; w[i + 1] = b.max.y; w[i + 2] = b.min.z + R.oz; R.x0 = b.min.x; R.y0 = b.max.y; R.z0 = b.min.z; WXS.rides++; } }
      WXS.acc -= Math.floor(WXS.acc); if (WXS.acc > 24) WXS.acc = 0; A.needsUpdate = true; } }
  // lightning
  let fl = 0;
  if (WXC.strike >= 0) { const t = WXC.t - WXC.strike, pu = (c, w) => Math.exp(-Math.pow((t - c) / w, 2));
    fl = Math.min(1, pu(0, .06) + .75 * pu(.15, .05) + .55 * pu(.34, .09));
    wxBolt.material.uniforms.uK.value = Math.max(0, 1 - t / .75) * (.45 + .55 * fl); wxBolt.visible = t < .75;
    if (t > .9) WXC.strike = -1; }
  else if (st && vis && WXC.storm > .6 && !(typeof PLOAD !== 'undefined' && PLOAD.on) && (WXC.next -= dt) <= 0 && (typeof thunderOk !== 'function' || thunderOk() || ((WXC.next = 1), false))) { /* (2015) THUNDER ON ARRIVAL OFF: none in the first 8 s of the page / of its audio */ /* (1692, his phantom EXPLOSION on the loading screen: this THUNDER -- the boom, pitched down -- from a strike behind the loader's cover) no strike while the play loader is up */ WXC.next = 6 + Math.random() * 14; WXC.strike = WXC.t; const d = wxBuildBolt();
    const delay = 700 + d * 4 + Math.random() * 900; setTimeout(() => { if (WXC.mode === 'STORM' && !selecting && !(typeof PLOAD !== 'undefined' && PLOAD.on) && (typeof thunderOk !== 'function' || thunderOk())) { sfxSet('boom', .55, .36, .46); setTimeout(() => sfxSet('boom', .3, .3, .38), 260 + Math.random() * 300); } }, delay); }
  if (!st && WXC.strike < 0) wxBolt.visible = false;
  WX.flash = fl * WXC.storm; WETU.uFlash.value = WX.flash; };
// ---- the SNOW (SANTA b139, lane C): flakes + ground mist. Tunables per mode; wind gusts on a slow two-sine clock.
const WXN = { box: new THREE.Vector3(30, 18, 30), flakes: { SNOW: 2400, BLIZZARD: 5200 }, fall: { SNOW: 1.25, BLIZZARD: 2.6 }, wind: { SNOW: [.6, 2.6], BLIZZARD: [5, 7.5] },
  size: { SNOW: 1, BLIZZARD: .85 }, stretch: { SNOW: 0, BLIZZARD: 1.8 }, sway: .45, fogK: { SNOW: .86, BLIZZARD: .5 }, dark: { SNOW: 0, BLIZZARD: .35 },
  mist: 14, mistBox: 56,   /* (b196, cost) 34 -> 14 puffs, smaller: big soft quads are pure overdraw on a phone */
  mistK: { SNOW: 1, BLIZZARD: 1.6 }, gustT: [.17, .41], k: 0, bz: 0, t: 0, gust: 0, fk: 1 };
const WXNU = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uB: { value: WXN.box }, uVel: { value: new THREE.Vector3(0, -1.2, 0) }, uNight: { value: 0 }, uK: { value: 0 },
  uSz: { value: 1 }, uStr: { value: 0 }, uSw: { value: WXN.sway }, uMB: { value: WXN.mistBox }, uMK: { value: 0 } };
const wxSnow = (() => { const N = WXN.flakes.BLIZZARD, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = WXN.flakes.SNOW;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: WXNU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,   /* the quad's basis follows the fall: a downward fall mirrors it, so never cull it */
    vertexShader: `attribute vec4 aS; uniform float uT, uSz, uStr, uSw; uniform vec3 uCam, uB, uVel; varying vec2 vU; varying float vA, vS;
      void main() { vec3 v = uVel * vec3(1., .75 + .5 * aS.w, 1.);
        vec3 sw = vec3(sin(uT * (.7 + aS.w * .9) + aS.x * 41.), 0., cos(uT * (.55 + aS.y * .8) + aS.z * 37.)) * uSw * (.5 + aS.w);   /* each flake's own lazy flutter */
        vec3 rel = mod(aS.xyz * uB + v * uT + sw - uCam + uB * .5, uB) - uB * .5, p = uCam + rel;
        vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z;
        vec2 dir = (mat3(viewMatrix) * v).xy; float sp = length(dir); dir = sp > 1e-3 ? dir / sp : vec2(0., 1.);
        float sz = (.13 + .2 * aS.w * aS.w) * uSz * (1. + d * .01);   /* sized for his camera (~19 m back): big soft flakes, far ones a touch bigger so they don't alias away */
        mv.xy += dir * position.y * sz * (1. + uStr * min(sp, 8.) * .25) + vec2(-dir.y, dir.x) * position.x * sz;
        vU = position.xy + .5; vS = aS.w;
        vA = smoothstep(uB.x * .5, uB.x * .32, length(rel.xz)) * smoothstep(uB.y * .5, uB.y * .3, abs(rel.y)) * smoothstep(2., 6., d);   /* soft box edges, none on the lens (a big flake a metre off reads as a blob) */
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uNight, uK; varying vec2 vU; varying float vA, vS;
      void main() { float r = length(vU - .5) * 2.; if (r > 1.) discard; float a = pow(1. - smoothstep(.0, 1., r), 1.5);   /* all falloff, no hard rim (the look pass sharpens hard rims into dark rings) */
        vec3 neon = mix(vec3(.55, .9, 1.), vec3(1., .6, .9), step(.7, vS));
        vec3 c = mix(vec3(.92, .94, 1.), mix(vec3(.78, .8, .95), neon, .28), uNight);   /* white by day; at night a cold lavender that catches the neon */
        gl_FragColor = vec4(c, a * vA * uK * .85); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return m; })();
const wxMist = (() => { const N = WXN.mist, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: WXNU, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 aS; uniform float uT, uMB; uniform vec3 uCam, uVel; varying vec2 vU; varying float vA;
      void main() { vec2 dr = vec2(uVel.x, uVel.z) * .35 * uT, rel = mod(aS.xz * uMB + dr - uCam.xz + uMB * .5, uMB) - uMB * .5;
        vec3 p = vec3(uCam.x + rel.x, .25 + aS.y * .9, uCam.z + rel.y); float s = 5. + aS.w * 4.;
        vec4 mv = viewMatrix * vec4(p, 1.); mv.xy += position.xy * vec2(s, s * .38);
        vU = position.xy + .5; vA = smoothstep(uMB * .5, uMB * .28, length(rel)) * smoothstep(3., 9., -mv.z) * (.6 + .4 * sin(uT * .2 + aS.x * 20.));
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uNight, uMK; varying vec2 vU; varying float vA;
      void main() { vec2 q = (vU - .5) * 2.; float a = (1. - smoothstep(.0, 1., dot(q, q))) * smoothstep(.0, .35, vU.y);   /* a soft puff, its foot faded so it never cuts the street */
        gl_FragColor = vec4(mix(vec3(.82, .84, .95), vec3(.5, .46, .72), uNight), a * vA * uMK * .085); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); return m; })();
function wxSnowTick(dt) { const M = WXC.mode, sn = M === 'SNOW' || M === 'BLIZZARD', bz = M === 'BLIZZARD'; WXC.snowy = sn;
  WXN.k = damp(WXN.k, sn ? 1 : 0, 1.1, dt); WXN.bz = damp(WXN.bz, bz ? 1 : 0, .7, dt);
  if (WXN.k < .002 && !sn) { if (wxSnow.visible) { wxSnow.visible = wxMist.visible = false; WXN.fk = 1; } return; }   /* not snowing: zero cost */
  const vis = !selecting && !(typeof SEW !== 'undefined' && SEW.on && SEW.k > .4); wxSnow.visible = wxMist.visible = vis;
  const L = (o) => o.SNOW + (o.BLIZZARD - o.SNOW) * WXN.bz; WXN.t += dt;
  WXN.gust = Math.max(0, Math.sin(WXN.t * WXN.gustT[0]) * Math.sin(WXN.t * WXN.gustT[1] + 1.3)) * (.6 + .4 * Math.sin(WXN.t * .9));   /* calm spells, then a gust */
  WXC.windA += dt * .03 * Math.sin(WXN.t * .05); const wnd = WXN.wind.SNOW[0] + (WXN.wind.BLIZZARD[0] - WXN.wind.SNOW[0]) * WXN.bz + (WXN.wind.SNOW[1] + (WXN.wind.BLIZZARD[1] - WXN.wind.SNOW[1]) * WXN.bz) * WXN.gust;
  WXNU.uT.value = WXN.t; WXNU.uCam.value.copy(camera.position); WXNU.uNight.value = TIME.f; WXNU.uK.value = WXN.k;
  WXNU.uVel.value.set(Math.sin(WXC.windA) * wnd, -L(WXN.fall) * (1 + WXN.gust * .3), Math.cos(WXC.windA) * wnd);
  WXNU.uSz.value = L(WXN.size); WXNU.uStr.value = L(WXN.stretch); WXNU.uMK.value = WXN.k * L(WXN.mistK);
  wxSnow.geometry.instanceCount = Math.round(L(WXN.flakes) * (.7 + .45 * WXN.gust));   /* denser in the gusts */
  WXN.fk = damp(WXN.fk, sn ? L(WXN.fogK) * (1 - WXN.gust * .08) : 1, .8, dt); }
WX.tick = dt => { wxSnowTick(dt); wxRainTick(dt); const rainOn = WXC.k > .001 || WXC.storm > .001, sd = WXN.bz * WXN.dark.BLIZZARD * WXN.k;   /* the rain sets fog + gloom each frame while it falls; otherwise the snow does */
  if (rainOn) { WX.fogK = Math.min(WX.fogK, WXN.fk); WX.dark = Math.max(WX.dark, sd); } else { WX.fogK = WXN.fk; WX.dark = sd; } };
// ---- the switch (perf panel, LOOK)
setTimeout(() => { const b = document.createElement('button'), lbl = () => { b.textContent = 'WEATHER: ' + WXC.mode + ' (tap = next)'; }; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = ['SNOW', 'BLIZZARD', 'CLEAR', 'RAIN', 'STORM']; WXC.mode = M[(M.indexOf(WXC.mode) + 1) % M.length];
    try { localStorage.setItem('santa.wx', WXC.mode); } catch (e) {} if (WXC.mode === 'STORM') WXC.next = 2.5; lbl(); });
  perfRow('LOOK', b);
  for (const [n, key, c, lo, hi] of [['RAIN WIDTH', 'santa.rainW', 'x', .3, 2], ['RAIN LENGTH', 'santa.rainL', 'y', .5, 1.5]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = .05; i.value = WXU.uSz.value[c]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + (+WXU.uSz.value[c]).toFixed(2) + 'x'; lb();
    for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { WXU.uSz.value[c] = +i.value; lb(); try { localStorage.setItem(key, i.value); } catch (e) {} });
    r.append(t, i); perfRow('LOOK', r); } }, 0);
window.JAX && (window.JAX.wx = WXC, window.JAX.wxM = { rain: wxRain, splash: wxSplash, bolt: wxBolt, U: WXU, S: WXS, top: wxTop, snow: wxSnow, mist: wxMist, N: WXN, NU: WXNU });
