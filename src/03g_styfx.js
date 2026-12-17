// ---------------------------------------------------------------- STYLIZED PROCEDURAL FX (build 1571, his reference: images/reference/fx_stylized/ -- a
// Blender stylized-FX technique: "a scene time node into a map range ... a float curve for the easing ... a noise or voronoi texture through a greater-than
// for a really sharp mask ... mix noise into the mapping to roughen the edges ... animate the mask over time ... centre the mapping and multiply a gradient
// to drive increasing rotation toward the middle = an animated swirl ... an emission, the mask drives the alpha, a contrasting colour in the backfaces").
// First effect: THE GRENADE EXPLOSION, three layers in ONE merged geometry (aL), one ShaderMaterial, no textures:
//   0 DOME   -- a hemisphere that swells fast (ease-out), holds, then shrinks to a point; a 3-D noise mask (roughened by a second noise in its coordinates,
//              swirled harder toward the top) whose threshold rises with age: solid white-hot -> pink blotches with cyan rims -> holes -> gone.
//   1 RING   -- a flat shock ring on the ground racing out (ease-out), its inner edge noise-wobbled; it breaks into dashes as it fades.
//   2 CROWN  -- an open cylinder at the base, twisted (the swirl), its noise mask thinning toward the top = a spiky crown that shoots up and dissolves.
// Mask -> discard (alpha-tested, depth-written: crisp cartoon shapes, no blended soup); emission colours over 1 (the bloom picks them up); backfaces a dark
// violet (the contrast that reads by day). AGE is per instance (aAge 0..1, each layer eases it through its own curve / start-end window).
// ONE InstancedMesh pool (STY.N explosions, one draw for all), always in the scene with count 0 (so the loader's warm-up compiles its one program; an
// empty pool draws nothing), never a new material mid-fight. Perf DEBUG: GRENADE FX: STYLIZED / OLD (santa.nadefx). Debug: JAX.sty.nade(x, y, z) (the grenade's whole burst) / .boom (the fx only) / .freeze(u) (hold every burst at age u; -1 = run).
const STY = { on: (() => { try { return localStorage.getItem('santa.nadefx') !== 'old'; } catch (e) { return true; } })(), N: 8, T: .95, k: .62, live: [], quiet: false, freeze: -1 };
{ const up = (g, L) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a);
    g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(L), 1)); return g; };
  const dome = up(new THREE.SphereGeometry(1, 22, 18), 0); /* (Dec 12) a FULL sphere: the shader clips it at the real surface plane (aCut), an air burst stays whole */
  const ring = up(new THREE.RingGeometry(.02, 1, 40, 1).rotateX(-Math.PI / 2).translate(0, .04, 0), 1);
  const crown = up(new THREE.CylinderGeometry(1, 1, 1, 28, 3, true).translate(0, .5, 0), 2);
  const G = mergeGeometries([dome, ring, crown]); G.computeBoundingSphere();
  G.setAttribute('aAge', new THREE.InstancedBufferAttribute(new Float32Array(STY.N), 1)); G.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(STY.N), 1)); G.setAttribute('aCut', new THREE.InstancedBufferAttribute(new Float32Array(STY.N).fill(-9), 1));
  STY.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `attribute float aL; attribute float aAge; attribute float aSeed; attribute float aCut; varying vec3 vO; varying float vL, vT, vS, vY, vC;
      float eo(float x) { x = clamp(x, 0., 1.); return 1. - (1. - x) * (1. - x) * (1. - x); }
      void main() { vO = position; vL = aL; vT = aAge; vS = aSeed; vC = aCut; vec3 p = position; float t = aAge;
        if (aL < .5) { float s = eo(t / .16) * mix(1., .15, smoothstep(.5, 1., t)); p *= vec3(s, s * mix(1.05, .75, t), s); }       /* DOME: swell, hold, shrink to a point */
        else if (aL < 1.5) { p.xz *= .25 + 1.75 * eo(t / .6); }                                                                       /* RING: races out */
        else { float r = .9 + .55 * eo(t / .4), h = 1.35 * eo(t / .25) * (1. - .4 * smoothstep(.5, 1., t)); p.xz *= r; p.y *= h; }  /* CROWN: shoots up round the dome, widens */
        if (aL > .5 && aCut > -5.) p.y += aCut;   /* the ring + crown stand ON the surface plane (aCut below the burst's centre); (his, on 1753) an AIR burst keeps them, through its centre */
        vY = p.y;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vO; varying float vL, vT, vS, vY, vC;
      float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
      void main() { float t = vT; vec3 o = vO, col;
        vec3 HOT = vec3(3.2, 2.7, 2.3), PK = vec3(3.4, .45, 1.9), CY = vec3(.35, 2.4, 3.1), DK = vec3(.16, .03, .2);
        if (vL < .5) {                                                   /* DOME */
          if (vY < vC) discard;                                          /* (Dec 12) clipped at the real surface only (vC = -9: an air burst, whole) */
          vec3 q = o; q.xz = rot(q.xz, q.y * q.y * (1.5 + t * 7.));       /* the swirl: rotation grows toward the top, and with age */
          vec3 c = q * 2.4 + vS * 13.; c += (n3(c * 2.2 + t * 2.) - .5) * 1.1;   /* roughened edges: a 2nd noise in the coordinates */
          float m = clamp((n3(c - vec3(0., t * 1.6, 0.)) - .5) * 1.9 + .5, 0., 1.) - mix(-.15, 1., smoothstep(.12, .8, t));   /* the hard mask (noise contrast stretched), its threshold rising with age */
          if (m < 0.) discard;
          col = mix(PK, HOT, clamp((1. - smoothstep(.05, .45, t)) * .85 + (1. - o.y) * .25, 0., 1.));
          col = mix(CY, col, smoothstep(0., .07, m));                    /* cyan rims on the holes as it breaks up */
        } else if (vL < 1.5) {                                           /* RING */
          float r = length(o.xz), a = atan(o.z, o.x), e = 1. - pow(1. - clamp(t / .6, 0., 1.), 3.);
          float inner = mix(.3, .87, e) + (n3(vec3(cos(a) * 3., sin(a) * 3., vS * 9. + t * 3.)) - .5) * .14;
          if (r < inner || r > .995) discard;
          if (n3(vec3(cos(a) * 5., sin(a) * 5., vS * 5.)) - smoothstep(.3, .8, t) * 1.05 < 0.) discard;   /* breaks into dashes */
          col = mix(PK, HOT, smoothstep(.07, 0., .99 - r)); col = mix(CY, col, smoothstep(0., .05, r - inner));
        } else {                                                         /* CROWN */
          float a = atan(o.z, o.x) + o.y * (1.4 + t * 4.5);              /* twisted: the swirl up the band */
          float n = clamp((n3(vec3(cos(a) * 2.3, sin(a) * 2.3, o.y * 1.3 - t * 2.5) + vS * 7.) - .5) * 1.8 + .5, 0., 1.);
          float sp = n - (o.y * .55 + .2 + smoothstep(.2, .85, t) * .6);       /* thinner toward the top = spikes; dissolves with age */
          float bl = fract(a * 1.1141 + vS);                             /* 7 twisted BLADES: a hard stripe round the band, never a solid wall */
          if (sp < 0. || bl > .42) discard; sp = min(sp, min(bl, .42 - bl) * 3.);
          col = mix(CY, HOT, smoothstep(0., .45, sp));
        }
        if (!gl_FrontFacing) col = DK * 1.6 + col * .1;                  /* the contrasting backfaces */
        gl_FragColor = vec4(col, 1.); }` });
  STY.mesh = new THREE.InstancedMesh(G, STY.mat, STY.N); STY.mesh.count = 0; STY.mesh.frustumCulled = false; STY.mesh.castShadow = STY.mesh.receiveShadow = false;
  STY.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); STY.mesh.userData.noLook = 1; scene.add(STY.mesh);
  STY.tris = G.attributes.position.count / 3; }
const _syQ = new THREE.Quaternion(), _syM = new THREE.Matrix4(), _syS = new THREE.Vector3(), _syP = new THREE.Vector3(), _syY = new THREE.Vector3(0, 1, 0);
// a grenade went off at p (n: the surface normal it sits on, default up); R its blast radius. false = STYLIZED is off (the caller does the old fx)
function styNade(p, n, R = 3) { if (!STY.on) return false; if (STY.live.length >= STY.N) STY.live.shift();
  /* (Dec 12, his: an air burst showed its bottom cut off as if on the ground) h = the REAL distance from the burst to the surface under it: a stuck grenade
     (n given) sits on its surface (.2 m, as before); otherwise the floor straight down (09 floorBelow: the street, boxes, roofs, blocks, the arena pitch). The
     dome is a full sphere clipped at that plane; past its reach (h > its radius) it is WHOLE, its ring + crown through its centre. */
  let h = .2; if (!n) { try { const f = typeof floorBelow === 'function' ? floorBelow(p.x, p.z, p.y + .05) : groundUnder(p.x, p.z, p.y + .05); h = Math.max(0, p.y - f); } catch (e) {} }
  STY.live.push({ p: p.clone(), n: (n || _syY).clone().normalize(), R, h, t: 0, seed: Math.random() * 10 }); return true; }
function styTick(dt) { const L = STY.live; if (!L.length && !STY.mesh.count) return; const A = STY.mesh.geometry.attributes; let k = 0;
  for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t >= STY.T && STY.freeze < 0) L.splice(i, 1); }
  for (const E of L) { _syQ.setFromUnitVectors(_syY, E.n); _syP.copy(E.p); const S = E.R * STY.k, c = -(E.h ?? .2) / S; /* centred on the burst; the surface plane at -h (local units) */
    A.aCut.array[k] = c < -1.08 ? -9 : c; STY.mesh.setMatrixAt(k, _syM.compose(_syP, _syQ, _syS.setScalar(S))); A.aAge.array[k] = STY.freeze >= 0 ? STY.freeze : Math.min(1, E.t / STY.T); A.aSeed.array[k] = E.seed; k++; }
  STY.mesh.count = k; STY.mesh.instanceMatrix.needsUpdate = true; A.aAge.needsUpdate = true; A.aSeed.needsUpdate = true; A.aCut.needsUpdate = true; }   /* sleeps (count 0) when done */
setTimeout(() => { if (window.JAX) window.JAX.sty = { STY, boom: (x, y, z) => styNade(new THREE.Vector3(x, y, z)), freeze: u => { STY.freeze = u; },
    nade: (x, y, z) => { const q = new THREE.Vector3(x, y, z), sty = STY.on; STY.quiet = sty; try { explode(q, 3.0, 1.2, 1.7); } finally { STY.quiet = false; } if (sty) styNade(q, null, 3.0); } }; /* the plain grenade's whole burst, as 05_props fires it */
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'GRENADE FX: ' + (STY.on ? 'STYLIZED (dome + ring + crown, procedural)' : 'OLD (puffs + shock ring)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); STY.on = !STY.on; lb(); try { localStorage.setItem('santa.nadefx', STY.on ? 'sty' : 'old'); } catch (er) {} }); perfRow('DEBUG', b); }, 0);
