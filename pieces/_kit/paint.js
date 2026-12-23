// KIT LOOK: the painted surface every Build mesh wears. One small brush texture, one sample per pixel. Wear sits on real sharp edges, strokes run along each shape. Doc: docs/areas/kit.md
import * as THREE from 'three';

export const STUFF = { paint: 0, wood: 1, metal: 2, iron: 3, snow: 4, cloth: 5, plain: 6 };
const GUESS = new Map([[0xc08a3a, 2], [0x8c93ab, 2], [0x1c1a22, 3], [0x7a4a2d, 1], [0x43281e, 1], [0xdfe6ff, 4], [0x9aa6dc, 4]]);
/* what a colour is made of when nobody says: brass and tin are metal, soot is iron, brown is wood, pale blue is snow, the rest is paint */
export function stuffOf(hex) { if (GUESS.has(hex)) return GUESS.get(hex); const h = {}; new THREE.Color(hex).getHSL(h, THREE.SRGBColorSpace); return h.h > .035 && h.h < .1 && h.s > .2 && h.s < .62 && h.l < .5 ? 1 : 0; }

/* R brush strokes (long), G chips (small hard bits), B wood grain (fine, long), A blotches (large). Tiles. */
let brush = null;
export function brushTex() { if (brush) return brush; const S = 128, d = new Uint8Array(S * S * 4), h = (x, y, s) => { let q = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653) | 0; q = Math.imul(q ^ q >>> 13, 1274126177); return ((q ^ q >>> 16) >>> 0) / 4294967296; };
  const n = (x, y, nx, ny, s) => { x *= nx / S; y *= ny / S; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = i % nx, b = (i + 1) % nx, c = j % ny, e = (j + 1) % ny; return (h(a, c, s) * (1 - u) + h(b, c, s) * u) * (1 - v) + (h(a, e, s) * (1 - u) + h(b, e, s) * u) * v; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; d[k] = 255 * (.6 * n(x, y, 22, 5, 1) + .4 * n(x, y, 48, 9, 2)); d[k + 1] = 255 * (.55 * n(x, y, 18, 18, 3) + .45 * n(x, y, 42, 42, 4)); d[k + 2] = 255 * (.5 * n(x + 5 * n(x, y, 4, 4, 9), y, 26, 2, 5) + .5 * n(x + 5 * n(x, y, 4, 4, 9), y, 52, 3, 6)); d[k + 3] = 255 * (.7 * n(x, y, 4, 4, 7) + .3 * n(x, y, 11, 11, 8)); }
  brush = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); brush.wrapS = brush.wrapT = THREE.RepeatWrapping; brush.magFilter = THREE.LinearFilter; brush.minFilter = THREE.LinearMipmapLinearFilter; brush.generateMipmaps = true; brush.anisotropy = 2; brush.needsUpdate = true; return brush; }

/* per shape, before it is merged: aE = metres to the nearest sharp outward edge (one number per corner of the triangle), aB = metres along and across the brush */
let salt = 1;
export function lookOf(g, stuff) { const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv && g.attributes.uv.array, N = p.length / 3, e = new Float32Array(N * 3).fill(1e3), b = new Float32Array(N * 2), ed = new Map(), K = i => { const x = Math.round(p[i * 3] * 4e3), y = Math.round(p[i * 3 + 1] * 4e3), z = Math.round(p[i * 3 + 2] * 4e3); return ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0); };
  const tall = (t, c) => { const a = t * 3 + (c + 1) % 3, q = t * 3 + (c + 2) % 3, o = t * 3 + c, ux = p[q * 3] - p[a * 3], uy = p[q * 3 + 1] - p[a * 3 + 1], uz = p[q * 3 + 2] - p[a * 3 + 2], vx = p[o * 3] - p[a * 3], vy = p[o * 3 + 1] - p[a * 3 + 1], vz = p[o * 3 + 2] - p[a * 3 + 2], cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx; return Math.hypot(cx, cy, cz) / (Math.hypot(ux, uy, uz) || 1); };
  const mark = (t, c) => { const h = tall(t, c); for (let i = 0; i < 3; i++) e[(t * 3 + i) * 3 + c] = i === c ? h : 0; };
  let smooth = 0; const T = N / 3; if (stuff !== STUFF.snow && stuff !== STUFF.plain) for (let t = 0; t < T; t++) { const k = [K(t * 3), K(t * 3 + 1), K(t * 3 + 2)]; for (let c = 0; c < 3; c++) { const a = k[(c + 1) % 3], q = k[(c + 2) % 3]; if (a === q) continue; const key = Math.min(a, q) * 1048573 + Math.max(a, q), o = ed.get(key); if (o === undefined) { ed.set(key, t * 3 + c); continue; }
        /* two neighbours: sharp when their shading differs at this edge, outward when the other's far corner lies below my face */
        const u = Math.floor(o / 3), i = (t * 3 + (c + 1) % 3) * 3, j0 = (u * 3 + (o % 3 + 1) % 3), j1 = (u * 3 + (o % 3 + 2) % 3), j = (K(j0) === a ? j0 : j1) * 3; if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > .9) continue;
        if ((p[o * 3] - p[i]) * n[i] + (p[o * 3 + 1] - p[i + 1]) * n[i + 1] + (p[o * 3 + 2] - p[i + 2]) * n[i + 2] > 1e-5) continue; mark(t, c); mark(u, o % 3); } }
  /* strokes: round shapes use their own uv, scaled to metres; flat ones are painted straight on, along their longest side */
  let mu = 0, mv = 0, cnt = 0, U = [1e9, 1e9, 1e9], W = [-1e9, -1e9, -1e9]; for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) { U[a] = Math.min(U[a], p[i * 3 + a]); W[a] = Math.max(W[a], p[i * 3 + a]); }
  if (uv) for (let t = 0; t < T; t++) { const i = t * 9, j = t * 6; if (n[i] * n[i + 3] + n[i + 1] * n[i + 4] + n[i + 2] * n[i + 5] < .9995 || n[i] * n[i + 6] + n[i + 1] * n[i + 7] + n[i + 2] * n[i + 8] < .9995) smooth++;
    for (const [a, q] of [[0, 1], [1, 2]]) { const L = Math.hypot(p[i + q * 3] - p[i + a * 3], p[i + q * 3 + 1] - p[i + a * 3 + 1], p[i + q * 3 + 2] - p[i + a * 3 + 2]), du = Math.abs(uv[j + q * 2] - uv[j + a * 2]), dv = Math.abs(uv[j + q * 2 + 1] - uv[j + a * 2 + 1]); if (du > 1e-4 && dv < 1e-5) { mu += L / du; cnt++; } if (dv > 1e-4 && du < 1e-5) { mv += L / dv; cnt += 1e4; } } }
  const nu = cnt % 1e4, nv = Math.floor(cnt / 1e4), ox = (salt = (salt * 16807) % 2147483647) % 977 / 97, oy = salt % 463 / 71;
  if (smooth > T * .3 && nu && nv) { mu /= nu; mv /= nv; /* whole repeats round the shape, so no seam */ const flip = mu > mv * 1.5; for (let i = 0; i < N; i++) { const a = uv[i * 2] * mu, q = uv[i * 2 + 1] * mv; b[i * 2] = (flip ? q : a) + ox; b[i * 2 + 1] = (flip ? a : q) + oy; } }
  else { const s = [W[0] - U[0], W[1] - U[1], W[2] - U[2]]; for (let t = 0; t < T; t++) { const i = t * 9, v = smooth > T * .3 ? [0, 1, 0] : [0, 1, 2].map(a => Math.abs(n[i + a] + n[i + 3 + a] + n[i + 6 + a])), m = v[0] > v[1] && v[0] > v[2] ? 0 : v[1] > v[2] ? 1 : 2; let a = (m + 1) % 3, q = (m + 2) % 3; if (s[a] > s[q]) [a, q] = [q, a]; for (let k = 0; k < 3; k++) { b[(t * 3 + k) * 2] = p[i + k * 3 + a] + ox + m * .37; b[(t * 3 + k) * 2 + 1] = p[i + k * 3 + q] + oy + m * .61; } } }
  return { e, b, stuff }; }
/* onto the merged geometry. wear = width of the worn edge in metres; bigger things have broader wear */
export function putLook(g, looks, wear) { g.boundingSphere || g.computeBoundingSphere(); const w = wear ?? .016 * Math.sqrt(Math.max(.05, g.boundingSphere.radius)), N = g.attributes.position.count, E = new Float32Array(N * 4), B = new Float32Array(N * 2); let o = 0;
  for (const l of looks) { const n = l.b.length / 2; for (let i = 0; i < n; i++) { E[(o + i) * 4] = l.e[i * 3] / w; E[(o + i) * 4 + 1] = l.e[i * 3 + 1] / w; E[(o + i) * 4 + 2] = l.e[i * 3 + 2] / w; E[(o + i) * 4 + 3] = -1 - l.stuff; B[(o + i) * 2] = l.b[i * 2] / (w * 60); B[(o + i) * 2 + 1] = l.b[i * 2 + 1] / (w * 60); } o += n; }
  g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setAttribute('aB', new THREE.BufferAttribute(B, 2)); return g; }

/* the shader. A geometry without aE (your own, straight on mat()) gets shadow colour only. map = it already has a painted sheet: less brush, wear stays */
export function paintShader(s, self, hasMap) { s.uniforms.uBrush = { value: brushTex() };
  s.vertexShader = 'attribute vec4 aE; attribute vec2 aB; varying vec4 vE; varying vec2 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = aE; vB = aB;');
  s.fragmentShader = 'uniform sampler2D uBrush; varying vec4 vE; varying vec2 vB;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 c = diffuseColor.rgb; vec3 wn = inverseTransformDirection(normal, viewMatrix); vec3 cool = vec3(.86, .84, 1.3);
    if (vE.w < -.5) { float st = floor(-vE.w - .5); vec4 t = texture2D(uBrush, vB); float d = min(vE.x, min(vE.y, vE.z)), fw = fwidth(d) + .02, lum = dot(c, vec3(.3, .55, .15));
      float isW = step(.5, st) * step(st, 1.5), isM = step(1.5, st) * step(st, 2.5), isI = step(2.5, st) * step(st, 3.5), isS = step(3.5, st) * step(st, 4.5), isC = step(4.5, st) * step(st, 5.5), isP = step(st, .5), some = 1. - step(5.5, st);
      float k = ${hasMap ? '.35' : '1.'};
      /* brush: three flat tones, the dark one leans to plum, the light one to the lamp */
      c = mix(c, vec3(lum) * vec3(1.02, .96, 1.04), isP * .13) * (1. - isP * .1) + isI * vec3(.020, .018, .032); float b = mix(t.r * .7 + t.a * .5 - .1, t.b * .92 + t.a * .16 - .04, isW), dk = smoothstep(.47, .41, b), lt = smoothstep(.56, .62, b) * (1. - isS);
      c = mix(c, c * mix(vec3(.62, .56, .78), vec3(.84, .86, .98), isS), dk * k * some * mix(.75, 1., isW)); c = mix(c, c * vec3(1.3, 1.22, 1.08) + .006, lt * k * some * .8);
      /* metal: hard bands of light that move with the eye, like a painter's brass */
      float m = normal.y * .75 + normal.x * -.35 + (t.r - .5) * .22; c *= 1. + (isM + isI * .6) * (1.25 * smoothstep(.42, .46, m) * smoothstep(.72, .68, m) - .45 * smoothstep(.12, .08, m) * smoothstep(-.3, -.26, m));
      /* worn edges: broken by the chips; paint shows pale primer, wood its light heart, iron its lilac steel */
      float reach = .25 + 2.6 * smoothstep(.46, .74, mix(t.g, t.b * 1.1 - .04, isW)) + isM * .3, worn = (1. - smoothstep(reach - fw, reach + fw, d)) * some * (1. - isC * .6) / (1. + fw * .35);
      vec3 bare = isP * mix(c * 1.5 + vec3(.05, .04, .035), vec3(.42, .3, .2), .45) + isW * (c * 1.9 + vec3(.05, .03, .015)) + isM * (c * 1.7 + .04) + isI * vec3(.2, .19, .27) + isC * c * 1.5; c = mix(c, bare, worn * .85 * (1. - isS) * step(-.5, -st + 5.));
      /* a dark crack beside the wear, and loose chips on the flats */
      float crack = smoothstep(reach + .55 + fw, reach + .3, d) * (1. - worn) * (isP + isI + isW * .5); c *= 1. - .45 * crack * some;
      float fleck = smoothstep(.735, .76, t.g) * smoothstep(.5, .6, t.a) * (isP + isI); c = mix(c, c * vec3(.42, .36, .45), fleck * .8 * k); }
    /* undersides sink into plum, tops catch the sky */
    c *= mix(vec3(.62, .56, .8), vec3(1.), smoothstep(-.75, .1, wn.y)); diffuseColor.rgb = c; totalEmissiveRadiance += c * cool * ${self.toFixed(3)}; }`); }
