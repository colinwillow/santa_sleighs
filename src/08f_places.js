// ================================================================ REAL PREVIEWS (Colin, Dec 13: "the 3-D hologram, the little floating image, the colours and the
// warp-drive portal should read exactly like the real level, so it's obvious: oh, that's that place"). The hub's previews use CAPTURES of the real places
// (tools/capture_places.mjs: the real game, its own look, its own time of day) in images/places/<id>/: pano.webp (a 360 equirect, 2048 x 1024; u = atan2(d.x,
// -d.z) / 2pi + .5, v = asin(d.y) / pi + .5) and shot1-3.webp (1024 x 576).
//   THE PORTAL: placesHoleScene(D, C) -- the gate's hole (05za conHoleRender) renders THIS scene instead of its voxel stand-in: an inverted sphere round the doorway
//     sampling the place's panorama by the direction from the DOORWAY (not the eye), so walking past it parallaxes like a window; 05za's lens / living rim /
//     shimmer stay on top. null (= 05za's own) while PORTAL VIEW is VOXEL or the pano is not in yet.
//   THE CARD: placesCardTex(D) -- a canvas texture slowly crossfading the place's real shots (null until they are in).
// MEMORY: nothing at hub load. A place's files load only when asked (the gate armed / its pad pressed), ONE file at a time through a queue, each decoded
// (createImageBitmap) before the next starts; PLACES.mb = what is resident (pano 2048 x 1024 = 8 MB of GPU texture, a shot ~2.4 MB as decoded bitmap).
// Perf LOOK: PORTAL VIEW: REAL / VOXEL (santa.portalView), and a readout (what is loaded, MB).
const PLACES = { irisB: (() => { try { return localStorage.getItem('santa.portalIris') === 'ON'; } catch (e) { return false; } })(), /* (1937) PORTAL IRIS: OFF default */ idle: (() => { try { const v = localStorage.getItem('santa.portalIdle2'); return v === 'MIRROR' || v === 'STARFIELD' || v === 'CLOSED' ? v : 'IRIS'; } catch (e) { return 'IRIS'; } })(), ir: { a: 0, b: 0, fl: 0, flashed: false, lt: 0, waves: [-9, -9, -9], wi: 0, nextW: 0 }, video: (() => { try { return localStorage.getItem('santa.placeVideo') !== 'OFF'; } catch (e) { return true; } })(), view: (() => { try { const v = localStorage.getItem('santa.portalView2'); return v === 'VOXEL' || v === 'REAL' ? v : 'MIRROR'; } catch (e) { return 'MIRROR'; } })(),
  pano: {}, shots: {}, q: [], busy: false, mb: 0, log: [], hole: {}, card: {} };
function placesUrl(id, f) { return './images/places/' + id + '/' + f + '?v=' + BUILD; }
function placesQueue(id, f, put, opt) { const k = id + '/' + f; if (PLACES.q.some(e => e.k === k) || PLACES.log.some(e => e.k === k)) return; PLACES.q.push({ k, id, f, put, opt }); placesPump(); }
function placesPump() { if (PLACES.busy || !PLACES.q.length) return; const J = PLACES.q.shift(); PLACES.busy = true; const t0 = performance.now();
  fetch(placesUrl(J.id, J.f)).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => J.opt ? createImageBitmap(b, J.opt) : createImageBitmap(b)).then(bm => { J.put(bm); const mb = bm.width * bm.height * 4 / 1048576; PLACES.mb += mb;
    PLACES.log.push({ k: J.k, ms: Math.round(performance.now() - t0), mb: +mb.toFixed(1) }); }).catch(e => { PLACES.log.push({ k: J.k, err: String(e) }); })
    .finally(() => { PLACES.busy = false; setTimeout(placesPump, 120); }); }   /* paced: one file, decoded, then a beat, then the next */
// ---- THE PORTAL
const PLHU = { uPano: { value: null }, uT: { value: 0 } };
function placesHoleScene(D, C) { if (PLACES.view === 'MIRROR') return !D && PLACES.idle === 'CLOSED' ? null : placesMirrorScene(D); if (PLACES.view !== 'REAL' || !D) return null; const id = D.id, P = PLACES.pano[id];
  if (!P) { PLACES.pano[id] = { tex: null }; placesQueue(id, 'pano.webp', bm => { const t = new THREE.Texture(bm); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; PLACES.pano[id].tex = t; }); return null; }
  if (!P.tex) return null;
  let S = PLACES.hole.sc; if (!S) { S = PLACES.hole.sc = new THREE.Scene();
    const m = new THREE.ShaderMaterial({ uniforms: PLHU, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false,
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D uPano; uniform float uT; varying vec3 vD;
        void main() { vec3 d = normalize(vD); float u = atan(d.x, -d.z) / 6.2831853 + .5, v = asin(clamp(d.y, -1., 1.)) / 3.1415927 + .5;
          vec4 c = texture2D(uPano, vec2(u, v)); gl_FragColor = vec4(c.rgb, 1.);
          #include <colorspace_fragment>
        }` });   /* the sphere is centred on the DOORWAY: the direction from it, not from the eye = window parallax */
    const g = new THREE.SphereGeometry(30, 48, 24); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.position.set(0, 1.7, 0); S.add(mesh); PLACES.hole.mesh = mesh; }
  { const gy = (typeof CONHOLE !== 'undefined' && CONHOLE.gc) ? CONHOLE.gc.y : 1.7; if (PLACES.hole.mesh.position.y !== gy) PLACES.hole.mesh.position.y = gy; } /* the place's horizon through the MIDDLE of the hole (the doorway is ~7 m up: at true eye height it was all sky) */
  PLHU.uPano.value = P.tex; PLHU.uT.value = performance.now() / 1000; return S; }
// ---- THE INFINITY MIRROR (Colin: "something a lot closer to an infinity mirror ... a literal optical effect, dots, lines or physical geometry ... different
// for every place ... with parallax, because it's an actual infinity mirror ... a hole going into a 2-D plane, and then you walk into it"). PORTAL VIEW: MIRROR
// (default). ONE analytic shader, no textures, no render target of its own: an inverted sphere round the doorway (05za renders it into its hole target with
// her doorway-relative camera); per pixel the view ray from her real eye is cast into a virtual tunnel BEHIND the doorway plane and meets ~18 repeated depth
// slices analytically, each drawing that place's pattern -- HAZARD CITY: neon octagon frames (amber / purple, the hazard tone on every 3rd); BALL ARENA:
// concentric rings with running dots; CUBE ARENA: nested squares turning slice by slice (a tunnel of cubes); no destination: a teal dot starfield -- fading and
// tinting with depth. True parallax (her eye moves = every slice shifts by its depth). The GATE CHARGE (05za CON.gateGo.lock) draws the depth in and brightens
// it; fully lit (open) it pulses; walking in (CON.st dissolve) the slices RUSH toward her. Colours: the place's sampled palette (05za CONDP).
const PLMU = { uPh: { value: 0 }, uT: { value: 0 }, uGY: { value: 7.3 }, uR: { value: 5.4 }, uSt: { value: 0 }, uCh: { value: 0 }, uOp: { value: 0 }, uRu: { value: 0 }, uWk: { value: 0 }, uIrA: { value: 1 }, uIrB: { value: 1 }, uFl: { value: 0 }, uSeam: { value: new THREE.Color(0x2fd8e8) },
  uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uBg: { value: new THREE.Color() } };
const PLM_STYLE = { story: 0, arena: 1, cube: 2 };
function placesMirrorScene(D) { let S = PLACES.mirror; if (!S) { S = PLACES.mirror = new THREE.Scene();
    const m = new THREE.ShaderMaterial({ uniforms: PLMU, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false,
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uPh, uGY, uR, uSt, uCh, uOp, uRu, uWk, uIrA, uIrB, uFl; uniform vec3 uA, uB, uC, uBg, uSeam; varying vec3 vW;
        float sdOct(vec2 p, float r) { const vec3 k = vec3(-.9238795325, .3826834323, .4142135623); p = abs(p); p -= 2. * min(dot(k.xy, p), 0.) * k.xy; p -= 2. * min(dot(vec2(-k.x, k.y), p), 0.) * vec2(-k.x, k.y); p -= vec2(clamp(p.x, -k.z * r, k.z * r), r); return length(p) * sign(p.y); }
        float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
        float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        /* THE IRIS: two blade rings at the doorway plane. ring(): d > 0 = covered by a blade of a regular N-gon aperture (circumradius A, turned rot);
           seam = the pinwheel lines (each aperture edge carried on past its vertex), sh = a per-blade shade */
        void ring(vec2 q, float N, float A, float rot, out float d, out float seam, out float sh) { float r = length(q), a = atan(q.y, q.x) - rot, sec = 6.2831853 / N, c = cos(3.1415927 / N);
          float m = mod(a, sec) - sec * .5; d = r * cos(m) - A * c; sh = fract(a / sec); seam = 0.;
          for (int i = 0; i < 10; i++) { if (float(i) >= N) break; float th = rot + (float(i) + .5) * sec; vec2 n = vec2(cos(th), sin(th)), t = vec2(-n.y, n.x);
            float e = abs(dot(q, n) - A * c), along = dot(q, t); seam = max(seam, smoothstep(.07, 0., e) * step(A * sin(3.1415927 / N), along)); } }
        void main() { vec3 ro = cameraPosition, rd = normalize(vW - cameraPosition); vec3 col = uBg * .12; float SP = 2.2, N = 18.;
          float reach = mix(2.5, N, smoothstep(0., 1., uCh)), lit = .55 + .75 * uCh + .3 * uOp * (.5 + .5 * sin(uT * 4.2)), shift = fract(uPh) * SP + uRu * uRu * SP * 7. + uWk * SP * 3.2, base = floor(uPh); float aAcc = 0.;   /* (LOOP) uPh = the scroll phase in slices, integrated in JS + wrapped on 90 (the common period of every per-slice pattern): seamless */ /* uWk: the HALL-OF-MIRRORS walk-in -- the depth streams past her as she nears + steps into the plane */
          if (rd.z < -1e-4) { for (int i = 0; i < 18; i++) { float k0 = float(i); float z = -(k0 + 1.) * SP + shift; if (z > -.05) continue; float t = (z - ro.z) / rd.z; if (t <= 0.) continue;
            float k = mod(k0 + base, 90.), kd = -z / SP - 1.;   /* k = the slice's own identity (travels with it), kd = its real depth in slices */
            vec3 p = ro + rd * t; vec2 q = vec2(p.x, p.y - uGY); float d, line, w = .07 + t * .004;
            if (uSt > 3.5) { /* IDLE: the gate's OWN ring repeated into the depth (front-to-back: a nearer ring hides the farther ones) -- its segmented stone rim, the pink / cyan
                 light slots, the bolts, each copy turned a touch + tinted deeper; a faint mirror sheen across each one */
              float r = length(q), a = atan(q.y, q.x) + k * .045 * (mod(k, 2.) * 2. - 1.) + uT * .02, R0 = uR * .95, R1 = uR * 1.13, s = a / 6.2831853 * 36., fs = fract(s), mid = (R0 + R1) * .5, aw = 0.;
              vec3 c = vec3(0.); float ink = (1. - kd / 22.) * smoothstep(17., 15., kd);
              if (r > R0 && r < R1) { float seam = smoothstep(.06, 0., min(fs, 1. - fs)); vec3 metal = uBg * (1.25 - .45 * seam) * (.85 + .3 * h21(vec2(floor(s), k)));
                float slot = step(abs(r - mid), (R1 - R0) * .17) * step(.3, fs) * step(fs, .7); vec3 lc = mod(floor(s), 2.) < .5 ? uB : uA; float bolt = smoothstep(.07, .03, length(vec2((fs - .1) * 6.2831853 / 36. * r, r - (R1 - .14))));
                c = metal + lc * slot * 1.8 + vec3(.6) * bolt * .5; aw = .96; }
              else if (r <= R0) { c = mix(uA, uB, .5) * .22; aw = .035 + .03 * smoothstep(R0 - .35, R0, r); }   /* the mirror sheen */
              else { c = uBg * .55; aw = .1; }   /* the mirrored walls between the copies */
              float ed = min(abs(r - R0), abs(r - R1)); c += (r < mid ? uA : uB) * smoothstep(.05, 0., ed) * 1.2;   /* its lit edges */
              c *= ink * mix(vec3(1.), mix(uA, uB, mod(k, 2.)) * 1.3, .22 * min(1., kd / 5.)) * lit; col += (1. - aAcc) * c * aw; aAcc += (1. - aAcc) * aw; if (aAcc > .97) break; continue; }
            if (uSt < .5) { d = abs(sdOct(q, uR)); line = smoothstep(w, 0., d) + .5 * smoothstep(w, 0., abs(sdOct(q, uR * .9))); }   /* octagon frames, a double line */
            else if (uSt < 1.5) { float r = length(q); d = abs(r - uR); float a = atan(q.y, q.x); line = smoothstep(w, 0., d) + smoothstep(.5, 1., sin(a * 24. + uT * 3. + k)) * smoothstep(w * 2.5, 0., d) * .9; }   /* rings + running dots */
            else if (uSt < 2.5) { float an = k * .1396263 + uT * .05;   /* 2pi / 45 a slice */ vec2 qq = mat2(cos(an), -sin(an), sin(an), cos(an)) * q; d = abs(sdBox(qq, vec2(uR * .78))); line = smoothstep(w, 0., d); }   /* nested squares, turning */
            else { vec2 g = q / 1.1 + k * 7.31; vec2 f = fract(g) - .5; float hh = h21(floor(g)); d = length(f) * 1.1; line = smoothstep(.09, 0., d) * step(.55, hh) * step(length(q), uR * 1.3); }   /* the starfield */
            float glow = exp(-d * (3.2 - uCh)) * .22, fade = exp(-kd * .13) * smoothstep(reach, reach - 1.5, kd) * smoothstep(17., 15., kd);   /* by real depth; the far end fades to 0 (no pop as a slice is born) */
            vec3 tint = mod(k, 3.) > 1.5 ? uC : mix(uA, uB, kd / N);
            col += tint * (line + glow) * fade * lit; } }
          if (rd.z < -1e-4) { /* the STREAMS on the tunnel's inner wall: lit lanes carrying light out of the depth toward her (phase from uPh: seamless) */
            vec2 o2 = ro.xy - vec2(0., uGY), d2 = rd.xy; float Rw = uR / .84, A2 = dot(d2, d2), B2 = 2. * dot(o2, d2), C2 = dot(o2, o2) - Rw * Rw, disc = B2 * B2 - 4. * A2 * C2;
            if (disc > 0. && A2 > 1e-6) { float tw = (-B2 + sqrt(disc)) / (2. * A2); vec3 pw = ro + rd * tw; float zw = pw.z;
              if (tw > 0. && zw < -.2 && zw > -SP * 15.) { float th = atan(pw.y - uGY, pw.x) / 6.2831853 * 48., li = floor(th), lane = abs(fract(th) - .5);
                float f = fract(zw / (SP * 3.) - uPh * 4. / 3. + h21(vec2(li, 3.))), pulse = smoothstep(0., .06, f) * smoothstep(.3, .06, f);
                float wl = smoothstep(.16, 0., lane) * (.15 + pulse) * exp(zw / (SP * 7.)) * smoothstep(-.2, -1.5, zw);
                col += mix(uA, uB, h21(vec2(li, 9.))) * wl * (.35 + .9 * uCh + 1.4 * uFl) * (uSt > 3.5 ? .5 : 1.); } } }
          col *= 1. + 2.2 * uFl; col += mix(uA, vec3(1.), .5) * uFl * .35;   /* the SURGE as it opens */
          if ((uIrA < .999 || uIrB < .999) && rd.z < -1e-4) { float t0 = -ro.z / rd.z; vec2 q0 = (ro + rd * t0).xy - vec2(0., uGY); float R = uR * 1.18;
            float dA, sA, hA, dB, sB, hB; ring(q0, 7., max(uIrA, .055) * R, uT * .02 + uIrA * 1.25, dA, sA, hA); ring(q0, 10., max(uIrB, .04) * R, -uT * .01 - uIrB * .95, dB, sB, hB);   /* never quite a point: the seams pinwheel, a small centre glint */
            float rr0 = length(q0) / R; vec3 metal = vec3(.018, .016, .024) * (1. + .6 * smoothstep(.95, .7, rr0)) + vec3(.03, .02, .02) * smoothstep(.15, 0., abs(fract(rr0 * 6.) - .5) - .38);   /* dark heavy plate, ribbed */ float lit = .45 + .55 * uCh;
            if (dA > 0.) { vec3 b = metal * (1.1 + 1.6 * hA) + uSeam * sA * 1.6 * lit + col * sA * .5; b += uSeam * smoothstep(.12, 0., dA) * (1.5 + 2. * (1. - uIrA) * uIrA * 4.); col = b; }   /* the FRONT ring: 7 heavy blades */
            else if (dB > 0.) { vec3 b = metal * (.7 + 1.2 * hB) + uSeam * sB * 1.3 * lit + col * sB * .45; b += uSeam * smoothstep(.12, 0., dB) * (1.3 + 2. * (1. - uIrB) * uIrB * 4.); col = b; }   /* the BACK ring: 10, counter-turning */
            else col += uSeam * (smoothstep(.18, 0., -dA) + smoothstep(.18, 0., -dB)) * .8; }   /* the aperture's hot edge */
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }` });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), m); mesh.frustumCulled = false; S.add(mesh); PLACES.mirrorMesh = mesh; }
  const id = D && D.id, st = id && PLM_STYLE[id] != null ? PLM_STYLE[id] : (PLACES.idle === 'STARFIELD' ? 3 : 4); if (PLMU.uSt.value !== st || PLACES.mirrorFor !== id) { PLACES.mirrorFor = id; PLMU.uSt.value = st;
    const P = (id && typeof CONDP !== 'undefined' && CONDP[id]) || (st === 4 ? { b: 0x3a2c2a, l: 0xff4fd8, a: 0x2fd8e8, hz: 0x2fd8e8 } /* the gate's own: warm stone, cyan + pink light */ : { b: 0x062a30, m: 0x1a6f78, l: 0x8ff6ff, a: 0x3ff0ff, hz: 0x9ffcff });
    PLMU.uA.value.setHex(P.a); PLMU.uB.value.setHex(st === 0 ? 0xb06cff : P.l); PLMU.uC.value.setHex(P.hz || P.a); PLMU.uBg.value.setHex(P.b);
    if (st === 0) { PLMU.uA.value.setHex(0xff8a2a); } }   /* HAZARD CITY: its orange + purple, the hazard tone */
  const gc = typeof CONHOLE !== 'undefined' && CONHOLE.gc, s = (typeof CON !== 'undefined' && CON.s) || 1; PLMU.uGY.value = gc ? gc.y : 7.3; PLMU.uR.value = (typeof CONGATE !== 'undefined' ? CONGATE.ri : 6.4) * s * .84;
  PLACES.mirrorMesh.position.set(0, PLMU.uGY.value, 0);
  const G = typeof CON !== 'undefined' && CON.gateGo; PLMU.uCh.value = G ? G.lock : 1; PLMU.uOp.value = G ? G.open : 1;
  const go = typeof CON !== 'undefined' && CON.st === 'dissolve' && CON.go; PLMU.uRu.value = go ? Math.min(1, (go.t || 0) / 1.1) : Math.max(0, PLMU.uRu.value - .05);
  { let wk = 0; try { const lz = player.pos.z - CON.gateF.z, lx = player.pos.x - CON.gateF.x; if (Math.abs(lx) < PLMU.uR.value * 1.3) wk = Math.max(0, Math.min(1.5, (5 - lz) / 5)); } catch (e) {} PLMU.uWk.value += (wk - PLMU.uWk.value) * .2; }   /* her distance to the plane */
  if (!D && st === 4) { PLMU.uCh.value = .55 + .1 * Math.sin(performance.now() / 1700); PLMU.uOp.value = 0; }   /* idle: calm, structured, dimmer than armed */
  placesIrisTick(D, G); 
  { const SP = typeof SIGP !== 'undefined' ? SIGP : null, Mb = typeof CON !== 'undefined' && CON.memb; if (SP && Mb && Mb.material && Mb.material.uniforms && Mb.material.uniforms.uC) {   /* (SIGIL PORTAL, 1937 Colin: 'it was meant to REPLACE the iris -- a screensaver of the portal, crisp') nothing armed: the sigil IS the portal face -- a mesh ON the gate's face in the world (not in the hole's render: no lens, no low-res target, no iris over it), turning + pulsing; armed: it CHARGES (0 -> 1 by lock .45) then gives way to the tunnel */
      const lock = G ? G.lock : 0, show = SP.on && (!D || lock < .62), Uh = Mb.material.uniforms;
      if (show && !SP.K) { Mb.geometry.computeBoundingBox(); SP.z = (Mb.geometry.boundingBox.min.z + Mb.geometry.boundingBox.max.z) / 2; const hz = SP.size !== 1; SP.K = sigilKit({ r: Uh.uR.value * .8 * SP.size, facing: 'wall', k: 2, res: hz ? 1024 : 768, lw: SP.lw || 1, aniso: 8, fps: 30 }); SP.kk = hz ? .9 : 2;   /* (1973) the full 240-unit span again: the loader's emanation waves run out past the rings (170 cut them off = 'it isn't moving'); idle glow .9, under the bloom's 1.0 */   /* (1971) half size: a finer canvas for the smaller disc (~1:1 on a phone at ~8 m, mipmapped), the lines NOT thicker (Colin: 'my point was it was too thick'; PORTAL SIGIL LINE 1.0 / 0.7), the canvas spanning 170 units (more texels on the design), the glow at ~1 so the bloom doesn't smear it */ SP.K.mesh.renderOrder = 6; Mb.add(SP.K.mesh); }
      if (SP.K) { const M = SP.K.mesh, ss = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); }, fade = D ? 1 - ss(.35, .62, lock) : 1, op = ss(.3, .9, Uh.uO ? Uh.uO.value : 1);
        M.visible = show && fade * op > .01; M.position.set(Uh.uC.value.x, Uh.uC.value.y, SP.z + .06); SP.K.set(D ? ss(0, .45, lock) : .22 + .12 * Math.sin(performance.now() / 1300)); SP.K.k = (SP.kk || 2) * fade * op; SP.K.still = !SP.anim; { const L = SP.hi && typeof KL !== 'undefined' && KL.hiK > 0 && KL.heroLayer ? KL.heroLayer : 0; if (M.layers.mask !== 1 << L) M.layers.set(L); }   /* (1973) PORTAL SIGIL HI-RES: on her full-res layer while the world renders lowered */
        if (!D && show && !PLACES.irisB) PLMU.uCh.value = .16; } } }   /* behind it the idle tunnel only a dark hint */
  { const now = performance.now() / 1000, dt = Math.min(.1, PLACES.phT ? now - PLACES.phT : .016); PLACES.phT = now; const spd = .18 * (.25 + PLMU.uOp.value * .5); PLACES.phV = (PLACES.phV ?? spd) + (spd - (PLACES.phV ?? spd)) * Math.min(1, dt * 2);   /* the SPEED blends, never the phase */
    PLMU.uPh.value = (PLMU.uPh.value + dt * PLACES.phV) % 90; PLMU.uT.value = now % 628.3185307; if (PLACES.freeze) { PLMU.uPh.value = PLACES.freeze.ph; PLMU.uT.value = PLACES.freeze.t; } }   /* (debug: the loop proof) */   /* time wrapped on 200 pi: every sin / turn in the shader divides it exactly */
  return S; }
/* THE PORTAL IRIS + the LOUD LIGHT-UP (Colin: "it really needs to emanate, very very LOUD ... visually bright, pulsing ... very obvious when you step on the thing
   that the thing lights up"; "the portal could have an IRIS"). PORTAL IDLE: IRIS (default): with nothing armed a heavy two-ring blade shutter covers the hole (the
   idle mirror glints through its lit seams). Arming (05za CON.gateGo.lock, 0 -> 1 in 1.4 s): the FRONT ring spirals to half open (clunk), then both rings spiral
   fully open (clunk), and at full charge the SURGE -- the tunnel flares, a light wave rolls out across the floor + round the ring, the floor in front floods in the
   place's colour -- then a strong pulse (a wave every 1.6 s) while armed. Disarming spirals it shut (clunk). HDR kept under ~3.5; shaped light only. */
function placesIrisTick(D, G) { const I = PLACES.ir, now = performance.now() / 1000, dt = Math.min(.1, I.lt ? now - I.lt : .016); I.lt = now; const lock = G ? G.lock : 1, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const useIris = PLACES.idle === 'IRIS' && PLACES.irisB, pa = I.a, pb = I.b; let ta, tb;
  if (!useIris) { ta = tb = 1; } else if (D) { ta = ss(0, .45, lock) * .55 + ss(.45, .95, lock) * .45; tb = ss(.45, .95, lock); } else { ta = 0; tb = 0; }
  const sp = D ? 9 : 1.6; I.a += (ta - I.a) * Math.min(1, dt * sp); I.b += (tb - I.b) * Math.min(1, dt * (D ? sp : 2.2)); if (!D && useIris) { I.a = Math.max(ta, I.a - dt * .9); I.b = Math.max(tb, I.b - dt * 1.3); }
  const clk = (k, v) => { try { if (typeof tsfx === 'function') tsfx(k); if (v) sfxSet('clang', v, .45, .5); } catch (e) {} };
  if (useIris) { if (pa < .05 && I.a >= .05) clk('latch', .25); if (pa < .5 && I.a >= .5) clk('latch', .3); if (pb < .95 && I.b >= .95) clk('seal', .35); if (pa > .9 && I.a <= .9 && !D) clk('latch', .2); if (pa > .06 && I.a <= .06 && !D) clk('seal', .3); }
  if (D && lock >= .999 && !I.flashed) { I.flashed = true; I.fl = 1; placesWave(now); try { sfxSet('whoosh', .45, .7, .8); } catch (e) {} } if (!D) I.flashed = false; I.fl = Math.max(0, I.fl - dt * 1.3);
  if (D && G && G.open > .9 && now > I.nextW) { placesWave(now); I.nextW = now + 1.6; }
  PLMU.uIrA.value = I.a; PLMU.uIrB.value = I.b; PLMU.uFl.value = I.fl; PLMU.uSeam.value.copy(D ? PLMU.uA.value : _plSeam.setHex(0x2fd8e8));
  placesGlowTick(D, G, now); }
const _plSeam = new THREE.Color();
function placesWave(now) { const I = PLACES.ir; I.waves[I.wi % 3] = now; I.wi++; }
/* THE EMANATION (Colin on 1917: "light energy streaming out of the portal's DEPTH and around the inside of the ring, shimmering out along Z toward you, and out past
   the outer rim -- like the portal is pulling you in: come here"). No planes, no quads, no glow balls: ONE additive LineSegments mesh of curves at the gate -- LIP CURLS
   rising from 3 m inside the tunnel wall, running out along it, curling over the lip and spilling outward + toward her; RIM RAYS fanning off the outer rim out in Z
   and radially (varied lengths / tilts) -- each lit by light pulses that travel OUTWARD along it on a phase wrapped at exactly 1 (seamless forever), with a fine
   shimmer. (The streams along the tunnel's inner wall, deep inside the hole, are in the mirror shader.) Subtle at idle, LOUD when a pad is armed: it follows the
   gate's charge + 05za's GATE FLOOD (CON.gateGK) + the surge. */
const PLGU = { uPh: { value: 0 }, uPh2: { value: 0 }, uCol: { value: new THREE.Color() }, uCol2: { value: new THREE.Color() }, uK: { value: 0 } };
function placesGlowTick(D, G, now) { if (typeof CON === 'undefined' || !CON.gateC || !CON.gateF) return; let M = PLACES.glow;
  if (!M) { const ri = (typeof CONGATE !== 'undefined' ? CONGATE.ri : 6.4) * (CON.s || 1), ro = (typeof CONGATE !== 'undefined' ? CONGATE.ro : 8.4) * (CON.s || 1), P = [], U = [], SD = [], rng = conRng ? conRng(1917) : Math.random;
    const seg = (pts, sd) => { let L = 0; const ls = [0]; for (let i = 1; i < pts.length; i++) { L += pts[i].distanceTo(pts[i - 1]); ls.push(L); } for (let i = 1; i < pts.length; i++) { for (const q of [i - 1, i]) { P.push(pts[q].x, pts[q].y, pts[q].z); U.push(ls[q] / L); SD.push(sd); } } };
    const N1 = 64; for (let n = 0; n < N1; n++) { const a = (n + rng() * .6) / N1 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), out = 1 + rng() * .35, pts = [];
      for (let k = 0; k <= 10; k++) { const u = k / 10, z = u < .55 ? -3.2 + u / .55 * 3.3 : .1 + (u - .55) / .45 * (.8 + rng() * .15) * out, r = u < .55 ? ri * (.96 + .02 * u) : ri + (ro * out - ri) * Math.pow((u - .55) / .45, 1.3) * 1.15; pts.push(new THREE.Vector3(c * r, sn * r, z)); }
      seg(pts, rng()); }   /* LIP CURLS: up the inner wall, over the lip, out + toward her */
    const N2 = 90; for (let n = 0; n < N2; n++) { const a = (n + rng()) / N2 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), len = 1.4 + rng() * rng() * 6.5, tz = .4 + rng() * 1.6, r0 = ro * (1.0 + rng() * .05), pts = [];
      for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push(new THREE.Vector3(c * (r0 + len * u), sn * (r0 + len * u), .15 + tz * len * .45 * u)); } seg(pts, rng()); }   /* RIM RAYS: off the outer rim, out in Z + radially */
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(SD, 1));
    const m = new THREE.ShaderMaterial({ uniforms: PLGU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'attribute float aU, aS; varying float vU, vS; void main() { vU = aU; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uPh, uPh2, uK; uniform vec3 uCol, uCol2; varying float vU, vS;
        void main() { float f = fract(vU * 1.6 - uPh + vS), f2 = fract(vU * .9 - uPh2 + vS * 3.1);   /* pulses running OUTWARD along each curve (phase wrapped at 1) */
          float pulse = smoothstep(0., .1, f) * smoothstep(.42, .1, f), sh = .65 + .35 * sin(6.2831853 * (f2 * 3. + vS * 7.));   /* a shimmer */
          float a = (.18 + 1.6 * pulse) * sh * smoothstep(0., .12, vU) * smoothstep(1., .55, vU) * uK;   /* faint along its length, bright in the pulse, tips fading */
          gl_FragColor = vec4(mix(uCol, uCol2, vS) * min(3.2, a * 2.3), 1.); }` });
    const L = new THREE.LineSegments(g, m); L.frustumCulled = false; L.renderOrder = 7; scene.add(L); M = PLACES.glow = { L }; PLACES.glowInfo = { curves: N1 + N2, segs: P.length / 6 }; }
  const gc = CON.gateC; M.L.position.set(gc.x, gc.y, gc.z + 1.35);   /* in front of the ring's stone face (it stood behind it: occluded) */
  const I = PLACES.ir, gk = CON.gateGK ? CON.gateGK.value : 6, flood = D && G ? Math.max(.4, Math.min(1.6, (gk - 1.6) / 4.4)) : 0;   /* 05za's GATE FLOOD rides on CON.gateGK (6 +- 1.1 while armed, 8.4 at the flare) */
  const k = D && G ? (.45 + .75 * G.lock) * flood + I.fl * 1.4 : .22;   /* idle: subtle */
  PLGU.uK.value += (k - PLGU.uK.value) * .2;
  const dt = Math.min(.1, PLACES.glT ? now - PLACES.glT : .016); PLACES.glT = now; const sp = .35 + (D ? .55 * (G ? G.lock : 0) : 0) + I.fl * .8; PLACES.glV = (PLACES.glV ?? sp) + (sp - (PLACES.glV ?? sp)) * Math.min(1, dt * 3);
  PLGU.uPh.value = (PLGU.uPh.value + dt * PLACES.glV) % 1; PLGU.uPh2.value = (PLGU.uPh2.value + dt * .37) % 1; if (PLACES.freeze) { PLGU.uPh.value = PLACES.freeze.g; PLGU.uPh2.value = PLACES.freeze.g2; }   /* speeds blend, phases wrap at exactly 1 */
  if (D) PLGU.uCol.value.copy(PLMU.uA.value), PLGU.uCol2.value.copy(PLMU.uB.value); else { PLGU.uCol.value.setHex(0x2fd8e8); PLGU.uCol2.value.setHex(0xff4fd8); } M.L.visible = PLGU.uK.value > .01; }
function placesIrisOn() { return PLACES.view === 'MIRROR' && PLACES.idle === 'IRIS'; }   /* (05za: keep the hole up through the charge -- the iris does the reveal) */
function placesIdleOn() { return PLACES.view === 'MIRROR' && PLACES.idle !== 'CLOSED'; }   /* (05za's idle gate asks this) */
// ---- THE CARD: the real shots, a slow crossfade (5 s each, 1.2 s fade)
function placesCardTex(D) { if (PLACES.view === 'VOXEL' || !D) return null; const id = D.id; let K = PLACES.card[id];
  if (!K && typeof CON !== 'undefined' && CON.on && CON.arm !== id) return null; /* 05za asks for every pad from hub load: nothing loads until THAT pad is armed */
  if (!K) { K = PLACES.card[id] = { bms: [], cv: document.createElement('canvas'), tex: null, t0: performance.now(), last: 0 }; K.cv.width = 512; K.cv.height = 288;
    for (const f of ['shot1.webp', 'shot2.webp', 'shot3.webp']) placesQueue(id, f, bm => { K.bms.push(bm); }, { resizeWidth: 512, resizeHeight: 288, resizeQuality: 'high' }); return null; } /* decoded at the card's size: .56 MB each, not 2.3 */
  if (!K.bms.length) return null; if (!K.tex) { K.tex = new THREE.CanvasTexture(K.cv); K.tex.colorSpace = THREE.SRGBColorSpace; }
  K.req = performance.now(); if (!K.raf) placesCardRun(id, K); return K.tex; }
/* (STEP 3) the card is redrawn on its own frame loop while it is asked for (05za asks ~once a second): the real shots crossfade (the poster) until the place's
   GAMEPLAY LOOP (loop.mp4: 640 x 360 H.264, muted + playsinline + loop, for iOS) is playing, then the video. Streamed only while asked for: 2.5 s without a
   request = paused, its source dropped (the bytes freed), the loop stops; the next request starts it again. */
function placesCardRun(id, K) { const g = K.cv.getContext('2d'), tick = () => { const now = performance.now();
    if (now - K.req > 2500) { K.raf = 0; if (K.vid) { try { K.vid.pause(); K.vid.removeAttribute('src'); K.vid.load(); } catch (e) {} K.vid = null; K.vOk = false; } return; }
    K.raf = requestAnimationFrame(tick); if (now - K.last < 40) return; K.last = now;
    if (!K.vid && PLACES.video && now - (K.vFail || 0) > 30000) { const v = K.vid = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.loop = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      v.addEventListener('playing', () => { K.vOk = true; }); v.addEventListener('error', () => { K.vFail = performance.now(); K.vOk = false; }); v.src = placesUrl(id, v.canPlayType('video/mp4; codecs="avc1.42E01E"') ? 'loop.mp4' : 'loop.webm'); /* H.264 where it plays (iOS), else the VP9 copy */ const pr = v.play(); if (pr && pr.catch) pr.catch(() => { K.vFail = performance.now(); }); }
    if (K.vid && K.vOk && K.vid.readyState >= 2) { g.globalAlpha = 1; g.drawImage(K.vid, 0, 0, 512, 288); K.tex.needsUpdate = true; return; }   /* the real gameplay */
    const n = K.bms.length, T = (now - K.t0) / 1000, per = 5, i = Math.floor(T / per) % n, f = T % per, a = Math.max(0, (f - (per - 1.2)) / 1.2);
    const draw = (bm, al) => { g.globalAlpha = al; const s = Math.max(512 / bm.width, 288 / bm.height), w = bm.width * s, h = bm.height * s, z = 1 + .04 * (f / per); g.drawImage(bm, (512 - w * z) / 2, (288 - h * z) / 2, w * z, h * z); };
    draw(K.bms[i], 1); if (a > 0 && n > 1) draw(K.bms[(i + 1) % n], a); g.globalAlpha = 1; K.tex.needsUpdate = true; };   /* the poster: a slow push-in on each shot, the next fading over it */
  K.raf = requestAnimationFrame(tick); }
// ---- STEP 2, THE HOLOGRAM from the level's OWN layout: tools/capture_places.mjs records the real built level round her spawn as an occupancy grid (holo.json:
// [x0, x1, z, y0, y1] integer cells, merged runs). Built here lazily (05za asks when that pad's hologram is first needed), ONE merged geometry (no bottoms),
// scaled so the captured radius fits the hologram's lot (+-3 units), coloured in the place's sampled palette (05za CONDP: base -> mid -> light by height,
// the tallest few % in its accent). position + normal + color (linear). null until it is in (05za keeps its own meanwhile).
function placesHoloGeo(D) { if (!D || PLACES.view === 'VOXEL') return null; const id = D.id, H = PLACES.holo || (PLACES.holo = {});
  if (H[id] && H[id].geo) return H[id].geo; if (H[id]) return null; H[id] = { geo: null };
  fetch(placesUrl(id, 'holo.json')).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(J => { H[id].geo = placesHoloBuild(id, J); PLACES.log.push({ k: id + '/holo.json', boxes: J.boxes.length, tris: H[id].geo.index ? H[id].geo.index.count / 3 : H[id].geo.attributes.position.count / 3 }); })
    .catch(e => { PLACES.log.push({ k: id + '/holo.json', err: String(e) }); }); return null; }
function placesHoloBuild(id, J) { const P = (typeof CONDP !== 'undefined' && CONDP[id]) || { b: 0x2a2238, m: 0x5a4a78, l: 0xb8a8d0, a: 0xffc070 }, cb = new THREE.Color(P.b), cm = new THREE.Color(P.m), cl = new THREE.Color(P.l), ca = new THREE.Color(P.a), tmp = new THREE.Color();
  const cy = J.cy || J.cell, k = 3.0 / J.R /* hub units per metre */, kx = k * J.cell, ky = k * cy, ys = J.boxes.map(b => b[4] + 1).sort((a, b) => a - b), yMax = Math.max(1, ys[ys.length - 1]), yTop = ys[Math.floor(ys.length * .96)] || yMax;
  const pos = [], nor = [], col = [], idx = []; let v = 0;
  const quad = (a, b, c, d, n, cc) => { for (const q of [a, b, c, d]) { pos.push(q[0], q[1], q[2]); nor.push(n[0], n[1], n[2]); col.push(cc.r, cc.g, cc.b); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; };
  for (const bx of J.boxes) { const [x0, x1, z, y0, y1] = bx, z1 = bx.length > 5 ? bx[5] : z; /* [x0, x1, z0, y0, y1, z1] after tools/places_holo_merge.py */ const X0 = x0 * kx, X1 = (x1 + 1) * kx, Z0 = z * kx, Z1 = (z1 + 1) * kx, Y0 = y0 * ky, Y1 = (y1 + 1) * ky, h = (y1 + 1) / yMax;
    tmp.copy(cb).lerp(cm, Math.min(1, h * 1.6)); if (h > .55) tmp.lerp(cl, (h - .55) / .45); const side = tmp.clone(), top = (y1 + 1 >= yTop && yTop > 8) ? ca : tmp.clone().lerp(cl, .45);
    quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], [0, 1, 0], top);
    quad([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], [0, 0, 1], side); quad([X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0], [0, 0, -1], side);
    quad([X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [1, 0, 0], side); quad([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], [-1, 0, 0], side); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.places = { id, boxes: J.boxes.length, tris: idx.length / 3 }; return g; }
function placesFree(id) { const P = PLACES.pano[id]; if (P && P.tex) { P.tex.dispose(); try { P.tex.image.close && P.tex.image.close(); } catch (e) {} PLACES.mb -= 8; } delete PLACES.pano[id];
  const K = PLACES.card[id]; if (K) { for (const b of K.bms) { try { b.close(); } catch (e) {} PLACES.mb -= b.width * b.height * 4 / 1048576; } if (K.tex) K.tex.dispose(); delete PLACES.card[id]; }
  PLACES.log = PLACES.log.filter(e => !e.k.startsWith(id + '/')); PLACES.mb = Math.max(0, PLACES.mb); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PORTAL VIEW: ' + ({ MIRROR: 'MIRROR (an infinity mirror per place)', REAL: 'REAL (the place\'s own 360 capture)', VOXEL: 'VOXEL (the voxel simulation)' })[PLACES.view]; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLACES.view = { MIRROR: 'REAL', REAL: 'VOXEL', VOXEL: 'MIRROR' }[PLACES.view]; try { localStorage.setItem('santa.portalView2', PLACES.view); } catch (er) {} l(); }); perfRow('LOOK', b);
  { const v = document.createElement('button'), lv = () => v.textContent = 'PORTAL IDLE: ' + ({ IRIS: 'IRIS (a mechanical shutter; it spirals open when a pad arms)', MIRROR: 'MIRROR (the gate\'s own ring, repeated into the depth)', STARFIELD: 'STARFIELD', CLOSED: 'CLOSED' })[PLACES.idle]; lv();
    v.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLACES.idle = { IRIS: 'MIRROR', MIRROR: 'STARFIELD', STARFIELD: 'CLOSED', CLOSED: 'IRIS' }[PLACES.idle]; try { localStorage.setItem('santa.portalIdle2', PLACES.idle); } catch (er) {} PLACES.mirrorFor = undefined; lv(); }); perfRow('LOOK', v); }
  { const v = document.createElement('button'), lv = () => v.textContent = 'PORTAL IRIS: ' + (PLACES.irisB ? 'ON (the blade iris over the idle face)' : 'OFF (the sigil is the idle face)'); lv();   /* (1937) */
    v.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLACES.irisB = !PLACES.irisB; try { localStorage.setItem('santa.portalIris', PLACES.irisB ? 'ON' : 'OFF'); } catch (er) {} lv(); }); perfRow('LOOK', v); }
  { const v = document.createElement('button'), lv = () => v.textContent = 'PLACE CARD VIDEO: ' + (PLACES.video ? 'ON (the real gameplay loop on the card)' : 'OFF (the shots crossfade)'); lv();
    v.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLACES.video = !PLACES.video; try { localStorage.setItem('santa.placeVideo', PLACES.video ? 'ON' : 'OFF'); } catch (er) {} lv(); }); perfRow('LOOK', v); }
  const d = document.createElement('div'); d.style.cssText = 'color:#cff;font:800 10px system-ui,sans-serif;padding:3px 0'; perfRow('LOOK', d);
  setInterval(() => { if (!d.isConnected) return; d.textContent = 'PLACES loaded: ' + (Object.keys(PLACES.pano).filter(k => PLACES.pano[k].tex).join(' ') || '-') + ' · cards ' + (Object.keys(PLACES.card).join(' ') || '-') + ' · ' + PLACES.mb.toFixed(1) + ' MB · queue ' + PLACES.q.length; }, 1000);
  if (window.JAX) { JAX.placesGlow = PLGU; JAX.placesMirror = PLMU; JAX.placesHolo = id => { const g = placesHoloGeo({ id }); return g ? g.userData.places : null; }; JAX.places = PLACES; JAX.placesCard = id => { const t = placesCardTex({ id }); return t ? PLACES.card[id].cv.toDataURL('image/jpeg', .85) : null; }; JAX.placesCardVid = id => { const K = PLACES.card[id]; return K ? { vid: !!K.vid, ok: !!K.vOk, rs: K.vid ? K.vid.readyState : -1, t: K.vid ? +K.vid.currentTime.toFixed(2) : 0 } : null; }; } }, 0);
