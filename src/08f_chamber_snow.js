/* ===== 08f_chamber_snow: THE TITLE CHAMBER, SNOWY + CHRISTMAS (producer, Dec 18: "make the chamber snowy and Christmas -- cold palette, falling snow,
   wreath / gingerbread trim, no Cyanide tech look -- keeping his layout, buttons and positions as they are").
   Nothing in 08e's layout moves: this part only re-grades what 08e paints and adds dressing to the built set.
   - THE ATLAS (08e chbAtlas, every hard surface + hose): a cold grade (toward frosted blue-white), the neon pinks / purples -> Christmas red, the yellows /
     oranges -> gingerbread brown, the hazard tiles -> candy-cane stripes, a frost rim along the top of every tile (every face shows one whole tile).
   - THE GLOWS: the fake lights + strip glows pink -> warm gold / red, cyan -> icy white-blue; the beam core icy.
   - THE BACK WALL: the same grade, its neon dots -> warm window lights.
   - DRESSING (on CHAMBER.onBuild): falling snow (one Points draw, moved in its vertex shader), a wreath with a red bow on the ring's front, a garland of
     warm fairy lights round the ring.
   Switch: perf CHAMBER: SNOWY (santa.chbsnow, default ON). Debug: JAX.chbsnow. ===== */
const CHSN = {
  on: (() => { try { return localStorage.getItem('santa.chbsnow') !== '0'; } catch (e) { return true; } })(),
  cold: .8,          /* how far each texel moves toward its frosted grey-blue */
  tint: [.86, .93, 1.06],
  red: [196, 38, 44], white: [236, 240, 246], ginger: [150, 88, 46], icing: [250, 250, 252], pine: [30, 92, 58],
  frost: .13,         /* the frost rim: this fraction of each tile's height */
  flakes: 950, box: [11, 7, 7], fall: .55, sway: .35, size: 11, lift: .16,
  wreathR: .25, wreathY: 1.6, wreathX: .92, wreathZ: 1.05, garlandR: 1.72, garlandY: 1.0, bulbs: 44,
  bulbCols: [0xffd27a, 0xff5a4a, 0x7affb0, 0xfff2d8],
};
function chsnHue(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 1e-6) return [0, 0, mx];
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return [h, d / (mx || 1), mx]; }
/* one texel: hazard tiles -> candy cane; neon magenta / purple -> red; yellow / orange -> gingerbread; everything -> the cold grade */
function chsnPix(D, i, candy) { const r = D[i] / 255, g = D[i + 1] / 255, b = D[i + 2] / 255, [h, s, v] = chsnHue(r, g, b), L = .3 * r + .59 * g + .11 * b;
  let o = null;
  if (candy) { o = (h > 25 && h < 75 && s > .35 && v > .3) ? CHSN.red : (v < .28 ? CHSN.white : null); }
  if (!o && s > .35 && v > .25) { if (h >= 270 || h < 12) o = CHSN.red; else if (h >= 25 && h < 70) o = CHSN.ginger; else if (h >= 230 && h < 270) o = CHSN.pine; }
  if (!o && h >= 240 && h < 340 && s > .08) { const k = L * 1.15 + .06; D[i] = 255 * Math.min(1, k * .78); D[i + 1] = 255 * Math.min(1, k * .9); D[i + 2] = 255 * Math.min(1, k * 1.12); return; }   /* the dull purples (the Cyanide tech murk) -> cold steel-blue */
  if (o) { const k = .35 + .65 * v; D[i] = o[0] * k; D[i + 1] = o[1] * k; D[i + 2] = o[2] * k; return; }
  const c = CHSN.cold, T = CHSN.tint, lift = CHSN.lift;
  D[i] = 255 * Math.min(1, r * (1 - c) + (L + lift) * T[0] * c); D[i + 1] = 255 * Math.min(1, g * (1 - c) + (L + lift) * T[1] * c); D[i + 2] = 255 * Math.min(1, b * (1 - c) + (L + lift) * T[2] * c); }
/* the emissive canvas: pinks -> warm gold, cyans -> icy white-blue */
function chsnEmi(D, i) { const r = D[i] / 255, g = D[i + 1] / 255, b = D[i + 2] / 255, [h, s, v] = chsnHue(r, g, b); if (v < .03) return;
  let o; if (h >= 270 || h < 20) o = [1, .62, .28]; else if (h >= 160 && h < 230) o = [.72, .88, 1]; else return;
  const k = v * (.4 + .6 * s), w = 1 - s; D[i] = 255 * Math.min(1, o[0] * k + w * v); D[i + 1] = 255 * Math.min(1, o[1] * k + w * v); D[i + 2] = 255 * Math.min(1, o[2] * k + w * v); }
const CHSN_CANDY = () => typeof CHT === 'undefined' ? [] : [CHT.HAZ, CHT.PHAZ, CHT.LGHAZ, CHT.PHAZP, CHT.YEL];
function chsnCanvas(cv, emi, tiles) { if (!cv || cv.__snow) return; cv.__snow = 1; const g = cv.getContext('2d'), W = cv.width, H = cv.height, im = g.getImageData(0, 0, W, H), D = im.data;
  const tw = tiles ? W / 8 : W, th = tiles ? H / 6 : H, candy = new Set(tiles ? CHSN_CANDY() : []);
  for (let y = 0; y < H; y++) { const row = (y / th) | 0; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (emi) { chsnEmi(D, i); continue; }
      const tile = row * 8 + ((x / tw) | 0); chsnPix(D, i, candy.has(tile)); } }
  g.putImageData(im, 0, 0);
  if (!emi && tiles) { const R = chbRng(919); for (let ty = 0; ty < 6; ty++) for (let tx = 0; tx < 8; tx++) { const x0 = tx * tw, y0 = ty * th, fh = th * CHSN.frost;   /* the frost rim on every tile's top */
      g.fillStyle = 'rgba(246,250,255,.92)'; g.beginPath(); g.moveTo(x0, y0); for (let k = 0; k <= 16; k++) { const xx = x0 + tw * k / 16; g.lineTo(xx, y0 + fh * (.45 + .55 * R())); } g.lineTo(x0 + tw, y0); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(x0 + R() * tw, y0 + fh * (.6 + R() * .9), 1.5 + R() * 3, 0, 6.283); g.fill(); } } } }
function chsnGrade(A) { if (!CHSN.on || !A || A.__snow) return; A.__snow = 1; CHSN.graded = (CHSN.graded || 0) + 1; try { chsnCanvas(A.cv, false, true); chsnCanvas(A.ev, true, true); if (A.map) A.map.needsUpdate = true; if (A.emi) A.emi.needsUpdate = true; } catch (e) { console.warn('chamber snow grade', e); } }
/* the glow + light colours (08e reads CHGL / CHL when it builds and every frame) */
function chsnLights() { if (!CHSN.on || CHSN.lit) return; CHSN.lit = 1;
  if (typeof CHGL !== 'undefined') { const set = (k, v) => { if (CHGL[k]) CHGL[k].splice(0, 3, ...v); }; set('pink', [3.6, 1.6, .6]); set('pinkS', [2.4, 1.1, .45]); set('cyan', [1.7, 2.5, 3.4]); set('cyanS', [1.2, 1.8, 2.4]); }
  if (typeof CHL !== 'undefined') { const C = [[1, .62, .25], [.7, .86, 1], [1, .25, .18], [.35, 1, .5]]; CHL.forEach((L, i) => { if (C[i]) L.splice(3, 3, ...C[i]); }); } }
/* the dressing, added to the built set */
function chsnFlakes(root) { const N = CHSN.flakes, B = CHSN.box, P = new Float32Array(N * 3), S = new Float32Array(N), R = chbRng(31);
  for (let i = 0; i < N; i++) { P[i * 3] = (R() - .5) * B[0]; P[i * 3 + 1] = R() * B[1]; P[i * 3 + 2] = (R() - .5) * B[2] + .5; S[i] = .5 + R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: CHB.U.uT, uH: { value: B[1] }, uF: { value: CHSN.fall }, uW: { value: CHSN.sway }, uSz: { value: CHSN.size * Math.min(2, devicePixelRatio || 1) } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aS; uniform float uT, uH, uF, uW, uSz; varying float vA; void main() { vec3 p = position; p.y = mod(p.y - uT * uF * aS, uH); p.x += sin(uT * .7 * aS + position.z * 3.1) * uW; p.z += cos(uT * .5 + position.x * 2.3) * uW * .5;'
      + ' vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uSz * aS * (4. / max(1., -mv.z)); vA = smoothstep(0., .6, p.y) * smoothstep(uH, uH - 1., p.y); }',
    fragmentShader: 'varying float vA; void main() { vec2 c = gl_PointCoord - .5; float d = dot(c, c); if (d > .25) discard; gl_FragColor = vec4(1., 1., 1., (1. - d * 4.) * .85 * vA); }' });
  const pts = new THREE.Points(g, m); pts.name = 'chsn.flakes'; pts.frustumCulled = false; pts.renderOrder = 4; root.add(pts); return pts; }
function chsnWreath(root) { const G = new THREE.Group(); G.name = 'chsn.wreath'; const pine = new THREE.MeshStandardMaterial({ color: 0x1f6a3e, roughness: .85 }), dark = new THREE.MeshStandardMaterial({ color: 0x14482b, roughness: .9 });
  const R = CHSN.wreathR, rng = chbRng(5); G.add(new THREE.Mesh(new THREE.TorusGeometry(R, R * .2, 10, 32), pine));
  const tuft = new THREE.IcosahedronGeometry(R * .13, 0); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, m = new THREE.Mesh(tuft, i % 2 ? pine : dark); m.position.set(Math.cos(a) * R * (1 + (rng() - .5) * .25), Math.sin(a) * R * (1 + (rng() - .5) * .25), R * .08); m.rotation.set(rng() * 3, rng() * 3, 0); G.add(m); }
  const berry = new THREE.SphereGeometry(R * .06, 8, 6), bm = new THREE.MeshStandardMaterial({ color: 0xc8142a, roughness: .35, emissive: 0x400008 }); for (let i = 0; i < 14; i++) { const a = rng() * 6.283, m = new THREE.Mesh(berry, bm); m.position.set(Math.cos(a) * R, Math.sin(a) * R, R * .2); G.add(m); }
  const bow = new THREE.MeshStandardMaterial({ color: 0xd21c2c, roughness: .5 }); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(R * .22, 12, 8), bow); l.scale.set(1.3, .7, .35); l.position.set(s * R * .26, -R * 1.02, R * .22); l.rotation.z = s * .35; G.add(l);
    const t = new THREE.Mesh(new THREE.BoxGeometry(R * .14, R * .55, R * .04), bow); t.position.set(s * R * .12, -R * 1.35, R * .2); t.rotation.z = s * .25; G.add(t); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(R * .1, 10, 8), bow); knot.position.set(0, -R * 1.02, R * .27); G.add(knot);
  return G; }
function chsnWreaths(root) { for (const sx of [-1, 1]) { const G = chsnWreath(root); G.name = 'chsn.wreath'; G.position.set(sx * CHSN.wreathX, CHSN.wreathY, CHSN.wreathZ); G.rotation.y = -sx * .45; root.add(G); } }
function chsnGarland(root) { const G = new THREE.Group(); G.name = 'chsn.garland'; const N = CHSN.bulbs, R = CHSN.garlandR, Y = CHSN.garlandY;
  const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.283, sag = Math.abs(Math.sin(a * 9)) * .07; pts.push(new THREE.Vector3(Math.sin(a) * R, Y - sag, Math.cos(a) * R)); }
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 192, .05, 6, true), new THREE.MeshStandardMaterial({ color: 0x1c5a36, roughness: .9 })));
  const bulb = new THREE.SphereGeometry(.045, 8, 6); CHSN.bulbM = CHSN.bulbCols.map(c => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.283, sag = Math.abs(Math.sin(a * 9)) * .07, m = new THREE.Mesh(bulb, CHSN.bulbM[i % CHSN.bulbM.length]); m.position.set(Math.sin(a) * R, Y - sag - .05, Math.cos(a) * R); G.add(m); }
  root.add(G); return G; }
function chsnDress(A) { if (!CHSN.on || !A || !A.root) return; const root = A.root; for (const n of ['chsn.flakes', 'chsn.wreath', 'chsn.wreath', 'chsn.garland']) { const o = root.getObjectByName(n); if (o) root.remove(o); }
  try { CHSN.flk = chsnFlakes(root); chsnWreaths(root); chsnGarland(root); CHSN.dressed = (CHSN.dressed || 0) + 1; } catch (e) { console.warn('chamber snow dress', e); } }
setTimeout(() => {
  if (typeof chbMats === 'function') chbMats = (f => function () { if (!CHB.mats) { chsnLights(); try { chsnGrade(chbAtlas()); } catch (e) {} } return f.apply(this, arguments); })(chbMats);
  if (typeof chbBackTex === 'function') chbBackTex = (f => function () { const r = f.apply(this, arguments); if (CHSN.on && r) { try { for (const [t, e] of [[r.map, false], [r.emi, true]]) if (t && t.image) { chsnCanvas(t.image, e, false); t.needsUpdate = true; } } catch (e) {} } return r; })(chbBackTex);
  if (typeof CHAMBER !== 'undefined') CHAMBER.onBuild(A => chsnDress(A));
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lb = () => b.textContent = 'CHAMBER: SNOWY (reload to apply): ' + (CHSN.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CHSN.on = !CHSN.on; try { localStorage.setItem('santa.chbsnow', CHSN.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('LOOK', b); }
  if (window.JAX) window.JAX.chbsnow = CHSN;
}, 0);
