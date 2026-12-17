// KORAJIN'S NIGHT SKY, lifted whole (korajin index.html NIGHT_SKY:START..END, m2298 / m2318 / m2334 / m2340): one dome (a deep gradient, two
// layers of twinkling STARS + bright ones with halos and spikes, the MILKY WAY with dust lanes, SHOOTING STARS, the VEILED moon with its Jinra aura) and
// the AURORA (three folded curtains, one mesh, rays drifting along them, a magenta hem, an emerald body, violet tops) + a sparkle of points on the hems.
// Standalone here: the Jinra mints (JPAL MINT) and the meteor timing inlined; the sky world is VEILED (Korajin's default). The caller scales the
// group to fit its camera's far plane and moves it with the camera.
import * as THREE from 'three';
export const NIGHTSKY = {
  sky: { r: 700, zen: 0x02040c, hor: 0x101a30, pano: '' },     // pano: '' or an equirect image path (his painted panorama swaps in here)
  stars: { dens: .55, bright: .035, twinkle: .85, gain: 1.45 },     // m2334 (his: "stars glow MORE"): bright layer .05 -> .035 of cells at a coarser scale, with halos + spikes, twinkle .6 -> .85, the field x1.45
  band: { n: [.38, .55, .74], w: .19, core: .07 },     // the Milky Way's great circle (its normal) and half-widths
  moon: { dir: [.62, .36, -.72], r: .2, light: [.85, .38, .3], ring: [.25, 1, .3], ring0: 1.45, ring1: 2.5, col: 0xf2dccb, mare: 0x5a4688, glow: 0x9fa8ff,
    m2: { dir: [-.46, .43, -.77], r: .045, col: 0xd98a5a } },
  aurora: { y: 175, dist: 470, h: [150, 125, 110], curls: [[-420, 0, 380, -140], [-300, -110, 460, -60], [-460, 60, 260, 30]], seeds: [1.3, 4.7, 8.1], amp: 26,
    hem: 0xff3a9a, body: 0x1ef06a, top: 0x8a46ff, gain: 2.6, tint: .25, sparks: 260 },
  lightK: { moon: .3, col: 0x9cb6ff, hemi: .2, hemiCol: 0x4a62b0, exposure: .62 },
  torch: { h: 2.3, flame: .62, col: 0xff9a40, pool: 4.5, poolK: 1.4, lights: 3, lightI: 9, lightD: 13, sparkR: 40 },
  torches: [
    { id: 'torch_bridge_01', at: [4.5, 0, 11.7] }, { id: 'torch_bridge_02', at: [2.7, 0, 9.5] }, { id: 'torch_bridge_03', at: [-1.5, 0, 16.9] }, { id: 'torch_bridge_04', at: [-3.3, 0, 14.7] },
    { id: 'torch_gate_01', at: [-3.2, 0, 19.8] }, { id: 'torch_gate_02', at: [-7.2, 0, 16.4] },
    { id: 'torch_path_01', at: [-7.7, 0, 23.4] },
    { id: 'torch_square_01', at: [-11.8, 0, 30.5] }, { id: 'torch_square_02', at: [-16.4, 0, 39.3] },
    { id: 'torch_stair1_01', at: [-24.0, 1.5, 45.0] }, { id: 'torch_stair1_02', at: [-19.0, 1.5, 45.0] },
    { id: 'torch_stair2_01', at: [-24.0, 3.3, 59.0] },
    { id: 'torch_long_01', at: [-25.3, 3.3, 61.6] }, { id: 'torch_long_02', at: [-20.7, 3.3, 61.6] },
    { id: 'torch_crag_01', at: [-12.0, 7.5, 63.2] }, { id: 'torch_crag_02', at: [-6.5, 7.5, 66.5] },
    { id: 'torch_bath_01', at: [2.6, 0, 45.4] }, { id: 'torch_bath_02', at: [7.4, 0, 45.4] },
    { id: 'torch_spring_01', at: [2.0, 0, 64.8] }, { id: 'torch_spring_02', at: [10.6, 0, 68.6] } ],
  // the TITLE loop's night (LOOPBG, its own 18 deg telephoto): the same sky, cloned, with the moon shrunk and steered into the frame. moon / m2: [yaw, pitch]
  // off its camera's line (-z, + = right / up); band: the Milky Way's normal, turned so it crosses the frame; auDrop: the curtains lowered (local m)
  title: { moon: [-.13, .055], r: .056, m2: [.1, .1], r2: .016, band: [.8, .6, .06], auDrop: 165, auGain: .8, fade: .94, far: .8 } };
// SC_NIGHTSKY:END
const NIGHT_GLSL = `float nh13(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 nh33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float nvn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(nh13(i), nh13(i + vec3(1, 0, 0)), f.x), mix(nh13(i + vec3(0, 1, 0)), nh13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(nh13(i + vec3(0, 0, 1)), nh13(i + vec3(1, 0, 1)), f.x), mix(nh13(i + vec3(0, 1, 1)), nh13(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float nfbm(vec3 p) { float a = .5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * nvn(p); p = p * 2.07 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }`;
export function nightSkyBuild(G) { const NS = NIGHTSKY, M = NS.moon, V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]).normalize();
  const md = V3(M.dir), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(md, up).normalize(), mu = new THREE.Vector3().crossVectors(side, md).normalize();
  const ml = side.clone().multiplyScalar(M.light[0]).addScaledVector(mu, M.light[1]).addScaledVector(md, -M.light[2]).normalize();     // gibbous: lit from the side, a little toward us
  const lin = h => new THREE.Color(h);
  const U = NS.U = { uT: { value: 0 }, uZen: { value: lin(NS.sky.zen) }, uHor: { value: lin(NS.sky.hor) }, uMoon: { value: md }, uMoonR: { value: Math.sin(M.r) }, uMoonL: { value: ml },
    uRingN: { value: V3(M.ring) }, uRing: { value: new THREE.Vector2(M.ring0, M.ring1) }, uMoonC: { value: lin(M.col) }, uMare: { value: lin(M.mare) }, uGlow: { value: lin(M.glow) },
    uM2: { value: V3(M.m2.dir) }, uM2R: { value: Math.sin(M.m2.r) }, uM2C: { value: lin(M.m2.col) }, uBand: { value: V3(NS.band.n) }, uBandW: { value: new THREE.Vector2(NS.band.w, NS.band.core) },
    uStar: { value: new THREE.Vector3(NS.stars.dens, NS.stars.bright, NS.stars.twinkle) }, uPano: { value: null }, uPanoK: { value: 0 }, uAdd: { value: 0 }, uNoMoon: { value: 0 }, uDark: { value: .55 }, uFade: { value: 1 }, uDusk: { value: 0 }, uQ: { value: 1 }, uWorld: { value: 0 }, uJg: { value: new THREE.Color(0x7affd8) }, uJd: { value: new THREE.Color(0x1f8a74) }, uWa: { value: new THREE.Color(0xa46bff) }, uStarK: { value: NS.stars.gain || 1 }, uMet: { value: new THREE.Vector3(7, .9, .32) } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(NS.sky.r, 48, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, transparent: true,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uZen, uHor, uMoon, uMoonL, uRingN, uMoonC, uMare, uGlow, uM2, uM2C, uBand, uStar, uJg, uJd, uWa; uniform float uWorld; uniform float uAdd, uNoMoon, uDark; uniform float uMoonR, uM2R, uPanoK, uFade, uDusk, uStarK, uQ; uniform vec3 uMet; uniform vec2 uRing, uBandW; uniform sampler2D uPano; varying vec3 vD;
      ${NIGHT_GLSL}
      float starL(vec3 d, float sc, float dens, float sz, float seed) { vec3 p = d * sc + seed, i = floor(p), f = fract(p); vec3 r = nh33(i); if (r.z > dens) return 0.0;
        vec3 c = .3 + .4 * nh33(i + 17.3); float s = max(sz, length(fwidth(p)) * .55), dd = length(f - c), tw = 1.0 - uStar.z * .5 + uStar.z * .5 * sin(uT * (1.0 + r.y * 2.0) + r.x * 40.0);
        return exp(-dd * dd / (s * s)) * (.25 + .75 * r.x * r.x) * tw * min(1.0, sz / s * 1.6); }
      // m2334: the BRIGHT stars -- a hot core, a soft bloom halo and faint four-point spikes, sized in PIXELS (fwidth) so they read at any lens; deeper twinkle
      float starG(vec3 d, float sc, float dens, float seed) { vec3 p = d * sc + seed, i = floor(p), f = fract(p); vec3 r = nh33(i); if (r.z > dens) return 0.0;
        vec3 q = f - (.3 + .4 * nh33(i + 17.3)); float px = max(1e-5, length(fwidth(p))), dd = length(q);
        float tw = .5 + .5 * sin(uT * (1.2 + r.y * 2.5) + r.x * 40.0); tw = mix(1.0, .35 + 1.3 * tw * tw, uStar.z);
        float win = smoothstep(.28, .08, dd);     /* ROUND, and dead before the nearest cell wall (the centre is .3 from it): a halo cut by its cell, or a max-norm window, read as a SQUARE */
        float core = exp(-dd * dd / (px * px * 1.6)), halo = exp(-dd / (px * 1.5)) * .35 + exp(-dd * dd / (px * px * 22.0)) * .12;
        float sp = (exp(-abs(q.x) / (px * .5)) * exp(-abs(q.y) / (px * 5.0)) + exp(-abs(q.y) / (px * .5)) * exp(-abs(q.x) / (px * 5.0))) * .25 * r.x * r.x;
        return (core + (halo + sp) * win) * (.45 + .55 * r.x) * tw; }
      void main() { vec3 d = normalize(vD); float y = d.y;
        vec3 col = mix(uHor, uZen, smoothstep(-.02, .55, y));
        vec3 base0 = col;     // (CYANIDE build 322) OVER A PANORAMA: only what the dome ADDS (stars, Milky Way, meteors) goes on top -- see the end
        if (uPanoK > 0.0) { vec2 pu = vec2(atan(d.z, d.x) / 6.2832 + .5, asin(clamp(d.y, -1.0, 1.0)) / 3.1416 + .5); col = mix(col, texture2D(uPano, pu).rgb, uPanoK); }
        else {
          float b = dot(d, uBand), n = uQ > .5 ? nfbm(d * 3.2) : nvn(d * 3.2) * .85 + .07, bw = uBandW.x * (.65 + .7 * n), band = exp(-b * b / (bw * bw)), core = exp(-b * b / (uBandW.y * uBandW.y)) * smoothstep(.3, .7, n);
          float dust = uQ < .5 ? 0.0 : smoothstep(.42, .66, nfbm(d * 7.0 + 3.1)) * exp(-b * b / (uBandW.y * uBandW.y * 2.2));
          vec3 mw = mix(vec3(.10, .12, .32), vec3(.34, .22, .40), smoothstep(.3, .8, n)) * band * .55 + vec3(.95, .74, .55) * core * .5;
          mw *= 1.0 - dust * .85; col += mw * smoothstep(-.05, .2, y);
          float st = starL(d, 210.0, uStar.x * .5, .09, 0.0) + starL(d, 420.0, uStar.x * (.35 + band * .6), .07, 11.0) * (.5 + band) + starG(d, 70.0, uStar.y, 23.0) * 2.6;
          vec3 sc = mix(vec3(.75, .82, 1.0), vec3(1.0, .86, .7), nh13(floor(d * 210.0)));
          if (uQ > .5) st += starL(d, 900.0, .5 + band * .4, .05, 31.0) * (.22 + band * .5);     // m2318: the fine dust of stars (the "hundreds of millions"), densest in the band
          col += sc * st * uStarK * smoothstep(-.02, .12, y) * (1.0 - dust * .7);
          // m2318: SHOOTING STARS -- three lanes, one slot every uMet.x s each, a streak of uMet.z rad over uMet.y s with a fading tail
          for (int k = 0; k < 3; k++) { float fk = float(k), sl = floor(uT / uMet.x + fk * .37), ph = (uT / uMet.x + fk * .37 - sl) * uMet.x / uMet.y;
            vec3 h = nh33(vec3(sl, fk * 13.1, 4.7)); if (ph < 1.0 && h.z > .35) { float az = h.x * 6.2832, el = .35 + .5 * h.y;
              vec3 s0 = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), tg = normalize(cross(s0, normalize(vec3(h.y - .5, .2, h.x - .5)))); if (tg.y > 0.0) tg = -tg;
              vec3 v = d - s0; float a = dot(v, tg), b = dot(v, cross(s0, tg)), head = uMet.z * ph, tail = uMet.z * .45;
              float bh = max(0.0, head - a), m = (a <= head && a >= head - tail) ? smoothstep(head - tail, head, a) * exp(-b * b / (5e-6 * (1.0 + bh * 30.0))) * sin(ph * 3.1416) : 0.0;     /* m2329: the falloff's divisor went NEGATIVE ahead of the head -> exp overflowed to INF, INF x 0 = NaN, and NaN blends BLACK: his black wedge */
              col += vec3(.85, .92, 1.0) * m * 2.2 * step(0.0, dot(d, s0)); } } }
        // m2340 THE SKY WORLD (his: "not sold on the rings of Saturn -- too Saturn-like... ethereal, alien worlds rather than recognisable planets; a giant
        // moon is fine, but keep it unique"). No rings, no bands. uWorld: 0 VEILED (a translucent world you half see the stars through, mist drifting in
        // it, a Jinra aura), 1 FRACTURED (a huge pale moon split by softly glowing fractures), 2 MOONLETS (a loose arc of small glowing moonlets),
        // 3 CRESCENT (a dark world, a thin crescent with a glowing ocean edge, luminous mist wrapped round it). Glows in JPAL (uJg / uJd) + the accent uWa.
        float moonA = 0.0; if (uNoMoon < .5) { float R = uMoonR, tc = dot(d, uMoon); vec3 pc = d * tc - uMoon; float pr = length(pc), ang = acos(clamp(tc, -1.0, 1.0)), aR = asin(R); 
        vec3 sd = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), ud = cross(sd, uMoon); vec3 nn = vec3(0.0); bool hit = tc > 0.0 && pr < R;
        if (hit) nn = normalize(d * (tc - sqrt(R * R - pr * pr)) - uMoon);
        float aura = exp(-max(0.0, ang - aR) * 16.0), wide = exp(-max(0.0, ang - aR) * 4.0);
        if (uWorld < .5) {     // VEILED
          col += uJg * (aura * .3 + wide * .05) * smoothstep(-.1, .1, y);
          if (hit) { float m1 = nfbm(nn * 2.6 + vec3(uT * .012, 0.0, -uT * .008)), m2 = nfbm(nn * 6.0 - vec3(0.0, uT * .02, 0.0)), rim = pow(1.0 - max(0.0, dot(nn, -d)), 2.2);
            vec3 c = mix(uJd * .5, uJg * .75, smoothstep(.35, .75, m1)) + uWa * smoothstep(.55, .8, m2) * .35 + uJg * rim * .7;
            float al = clamp(.18 + .45 * smoothstep(.3, .8, m1) + rim * .5, 0.0, .85); col = mix(col, c, al); moonA = al; } }
        else if (uWorld < 1.5) {     // FRACTURED
          col += uJg * (aura * .22 + wide * .04) * smoothstep(-.1, .1, y);
          if (hit) { vec3 alb = uMoonC * (.82 + .3 * nvn(nn * 18.0)) * (.9 + .2 * nfbm(nn * 3.0)); float ndl = dot(nn, uMoonL), lit = smoothstep(-.08, .3, ndl);
            vec3 p = nn * 4.5, i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
            for (int z = -1; z <= 1; z++) for (int yy = -1; yy <= 1; yy++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(float(x), float(yy), float(z)), r = o + nh33(i + o) - f; float q = dot(r, r); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
            float e = sqrt(d2) - sqrt(d1), fr = smoothstep(.07, .0, e) * (.65 + .35 * sin(uT * .6 + dot(i, vec3(1.3, 2.1, .7))));
            col = alb * (lit * .9 + .06) + mix(uJg, uWa, step(.7, nh13(i))) * fr * (1.3 - lit * .5) + uJg * pow(1.0 - max(0.0, dot(nn, -d)), 3.0) * .25; moonA = 1.0; } }
        else if (uWorld < 2.5) {     // MOONLETS
          for (int k = 0; k < 7; k++) { float fk = float(k), h = nh13(vec3(fk, 3.1, 7.7)); vec3 dk = normalize(uMoon + sd * (fk - 3.0) * .11 + ud * (sin(fk * 1.7) * .06 + (fk - 3.0) * (fk - 3.0) * -.006));
            float rk = R * (.1 + .12 * h), tk = dot(d, dk); vec3 pk = d * tk - dk; float prk = length(pk), ak = acos(clamp(tk, -1.0, 1.0)); vec3 ck = mix(uJg, uWa, step(.55, h));
            col += ck * exp(-max(0.0, ak - asin(rk)) * 70.0) * .35;
            if (tk > 0.0 && prk < rk) { vec3 nk = normalize(d * (tk - sqrt(rk * rk - prk * prk)) - dk); float lk = smoothstep(-.2, .5, dot(nk, uMoonL));
              col = mix(ck * .35, mix(ck, vec3(1.0), .45), lk) * (.8 + .3 * nvn(nk * 9.0 + fk)) + ck * pow(1.0 - max(0.0, dot(nk, -d)), 2.0) * .6; moonA = 1.0; } } }
        else {     // CRESCENT
          vec3 L2 = normalize(uMoonL + uMoon * 1.8);     /* lit from BEHIND it: only a thin edge catches */ float mist = nfbm(d * 9.0 + vec3(uT * .015, 0.0, uT * .01)) * smoothstep(aR * 1.45, aR * 1.02, ang) * smoothstep(aR * .96, aR * 1.04, ang);
          col += mix(uJg, uWa, smoothstep(.4, .7, nfbm(d * 4.0 - uT * .01))) * mist * .55 + uJg * wide * .04;
          if (hit) { float ndl = dot(nn, L2), cres = smoothstep(-.02, .12, ndl), edge = smoothstep(-.03, .02, ndl) * smoothstep(.16, .02, ndl);
            vec3 dark = vec3(.015, .02, .04) + uJd * .06 * nfbm(nn * 5.0), sea = mix(uJd, uJg, .4) * (.5 + .5 * nfbm(nn * 7.0 + uT * .01));
            col = dark + sea * cres * .7 + uJg * edge * 2.2 + uJg * pow(1.0 - max(0.0, dot(nn, -d)), 4.0) * .3; moonA = 1.0; } }
        }     // (build 322) uNoMoon: the panorama has its own moon
        col = mix(col, uHor, smoothstep(.04, -.08, y) * (1.0 - moonA));
        col += vec3(1.0, .45, .28) * uDusk * .35 * exp(-max(0.0, y) * 7.0) * smoothstep(-.08, .0, y);     // m2318: the dusk's last warmth on the horizon
        gl_FragColor = vec4(col, uFade);
        if (uAdd > .5) { float dk = uDark * uFade * uFade; gl_FragColor = vec4(max(col - base0, vec3(0.0)) * uFade + uZen * dk, dk); }     // (build 322) premultiplied: the pano shows through, dimmed toward the night zenith, the stars added     // NIGHT.md: the shared sky fades in with NIGHT.f (the snow's own night holds it at 1)
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  dome.frustumCulled = false; dome.renderOrder = -3; G.add(dome); NS.dome = dome;
  // THE AURORA: three folded curtains, one geometry. Each is a polyline in xz (curls: x0 z0 x1 z1 offsets, then bent by its seed), 160 columns x 1 row.
  { const AU = NS.aurora, P = [], UV = [], SD = [], IX = []; let base = 0; const spark = [];
    AU.curls.forEach((c, k) => { const n = 160, H = AU.h[k], s = AU.seeds[k];
      for (let i = 0; i <= n; i++) { const u = i / n, x = c[0] + (c[2] - c[0]) * u + Math.sin(u * 5.1 + s) * 60, z = -AU.dist + c[1] + (c[3] - c[1]) * u + Math.sin(u * 7.3 + s * 2) * 55 + Math.cos(u * 3.1 + s) * 40, y0 = AU.y + k * 28 + Math.sin(u * 4 + s) * 18;
        P.push(x, y0, z, x, y0 + H, z); UV.push(u, 0, u, 1); SD.push(s, s);
        if (i < n) { const a = base + i * 2; IX.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      base += (n + 1) * 2; });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(SD, 1)); geo.setIndex(IX);
    NS.AU = { uT: U.uT, uHem: { value: lin(AU.hem) }, uBody: { value: lin(AU.body) }, uTop: { value: lin(AU.top) }, uAmp: { value: AU.amp }, uGain: { value: AU.gain }, uSoft: { value: 0 } };     /* uSoft (meadow b51): a zone row's softer, wavier curtains (`auroraSoft`); 0 = the snow's own look */
    const am = new THREE.ShaderMaterial({ uniforms: NS.AU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `attribute float aSeed; uniform float uT, uAmp, uSoft; varying vec2 vUv; varying float vS, vFold; void main() { vUv = uv; vS = aSeed; vec3 p = position;
        float ph = uv.x * 18.0 + aSeed * 3.0 + uT * .16, w = sin(ph) * .6 + sin(uv.x * 41.0 - uT * .23 + aSeed) * .4; vFold = abs(cos(ph));
        p.z += w * uAmp * (.35 + uv.y * .9) * (1.0 + uSoft * 1.3); p.x += sin(uv.x * 9.0 + uT * .11 + aSeed) * uAmp * .5 * uv.y * (1.0 + uSoft); p.y += sin(uv.x * 6.0 + uT * .08 + aSeed) * (10.0 + uSoft * 26.0) + uSoft * sin(uv.x * 13.0 - uT * .2 + aSeed * 2.0) * 9.0 * (1.0 - uv.y);     /* soft: deeper folds, the hem rising and falling */
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uT, uGain, uSoft; uniform vec3 uHem, uBody, uTop; varying vec2 vUv; varying float vS, vFold;
        float ah(float x) { return fract(sin(x * 127.1) * 43758.5); } float an(float x) { float i = floor(x), f = fract(x); return mix(ah(i), ah(i + 1.0), f * f * (3.0 - 2.0 * f)); }
        void main() { float x = vUv.x * 260.0 + vS * 50.0, v = vUv.y;
          float rays = an(x * .9 + uT * .35) * .55 + an(x * 2.7 - uT * .6) * .3 + an(x * 7.3 + uT * .9) * .15; rays = mix(pow(rays, 1.7), .35 + .65 * an(x * .35 + uT * .2) * (.6 + .4 * rays), uSoft);     /* soft: broad drifting light, not bars */
          float hem = smoothstep(0.0, .05 + uSoft * .12, v) * pow(max(1.0 - v, 0.0), 1.4 + uSoft * 1.4), pulse = .55 + .45 * sin(vUv.x * 21.0 - uT * .45 + vS) * sin(vUv.x * 7.0 + uT * .17), ends = smoothstep(0.0, .1, vUv.x) * smoothstep(1.0, .88, vUv.x);
          vec3 c = mix(uHem, uBody, smoothstep(.0, .09, v)); c = mix(c, uTop, smoothstep(.32, .78, v)); c = mix(c, uHem * .8 + uTop * .4, smoothstep(.8, 1.0, v));
          float a = rays * hem * pulse * ends * (.55 + .7 * pow(vFold, 6.0)) * uGain;
          gl_FragColor = vec4(c * a, a);
          #include <colorspace_fragment>
        }` });
    const au = new THREE.Mesh(geo, am); au.frustumCulled = false; au.renderOrder = -2; G.add(au); NS.auMesh = au;
    // the SPARKLE: points along the hems, twinkling, in the curtains' colours
    const ns = AU.sparks, SP = new Float32Array(ns * 3), SA = new Float32Array(ns), SC = new Float32Array(ns * 3), c0 = lin(AU.body), c1 = lin(AU.top), c2 = lin(AU.hem), tc = new THREE.Color();
    for (let i = 0; i < ns; i++) { const k = i % 3, c = AU.curls[k], s = AU.seeds[k], u = Math.random(), v = Math.pow(Math.random(), 1.6) * .7, H = AU.h[k];
      const x = c[0] + (c[2] - c[0]) * u + Math.sin(u * 5.1 + s) * 60, z = -AU.dist + c[1] + (c[3] - c[1]) * u + Math.sin(u * 7.3 + s * 2) * 55 + Math.cos(u * 3.1 + s) * 40, y0 = AU.y + k * 28 + Math.sin(u * 4 + s) * 18;
      SP[i * 3] = x; SP[i * 3 + 1] = y0 + v * H; SP[i * 3 + 2] = z; SA[i] = Math.random() * 100; tc.copy(v < .05 ? c2 : v < .4 ? c0 : c1); SC[i * 3] = tc.r; SC[i * 3 + 1] = tc.g; SC[i * 3 + 2] = tc.b; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(SP, 3)); sg.setAttribute('aPh', new THREE.BufferAttribute(SA, 1)); sg.setAttribute('color', new THREE.BufferAttribute(SC, 3));
    const sm = new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexColors: true,
      vertexShader: 'attribute float aPh; uniform float uT; varying float vA; varying vec3 vC; void main() { vC = color; vA = pow(max(0.0, sin(uT * (.6 + fract(aPh) * 1.4) + aPh)), 6.0); vec3 p = position; p.y += sin(uT * .3 + aPh) * 4.0; gl_PointSize = 2.0 + 3.0 * vA; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'varying float vA; varying vec3 vC; void main() { vec2 d = gl_PointCoord - .5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC, vec3(1.0), .5) * vA * (1.0 - r), 1.0); }' });
    const spts = new THREE.Points(sg, sm); spts.frustumCulled = false; spts.renderOrder = -2; G.add(spts); NS.auPts = spts; }
  NS.md = md; NS.ml = ml; NS.auC = new THREE.Color(NS.aurora.body).lerp(new THREE.Color(NS.aurora.top), .35); return { md, ml }; }
