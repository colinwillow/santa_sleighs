// ================================================================ COOKIES (SANTA b121, his: cookies are the collectible) -- Cyanide's VOLTS (the coin drops from
// crates, barrels, cells and kills; 05g LOOT) re-skinned as chunky chocolate-chip COOKIES: the same drop, spin, bob, magnet and count, a CRUNCH on pickup in
// place of the volt chime, no electric arcs, '+N COOKIES' on the toast. Same function for now (LOOT.volts is the count); what cookies buy is his call later
// (v1: milk = health, cookies = fuel / snacks). The HUD stack's painted 'VOLTS' label is art (images/ui/hud_stack_v3.webp): a stand-in until he paints one.
// The drops are two InstancedMeshes (05g VB: body + core): the body becomes the cookie, the core the chips. Tunables: COOKIE. Perf MISC: PICKUPS.
const COOKIE = {
  on: (() => { try { return localStorage.getItem('santa.cookies') !== '0'; } catch (e) { return true; } })(),
  r: .15, thick: .05, chips: 9, chipR: .022,
  dough: 0xc8843c, doughGlow: 0x3a1c06, chip: 0x2a140a,
  crunch: { vol: .45, bites: 4, gap: .028, f0: 1700, f1: 3400 },
};
function lootCoinName() { return COOKIE.on ? 'COOKIES' : 'VOLTS'; }
function cookieGeo() { const P = [[0, -.5], [.86, -.5], [.97, -.38], [1, -.15], [1, .15], [.95, .4], [.82, .5], [0, .5]].map(([r, y]) => new THREE.Vector2(r * COOKIE.r, y * COOKIE.thick));
  const g = new THREE.LatheGeometry(P, 18); const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), a = Math.atan2(z, x), w = 1 + .06 * Math.sin(a * 7) + .04 * Math.sin(a * 13 + 1.3); pos.setX(i, x * w); pos.setZ(i, z * w); }   /* a lumpy, hand-made edge */
  g.computeVertexNormals(); g.rotateX(Math.PI / 2); return g; }
function chipsGeo() { const L = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < COOKIE.chips; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * COOKIE.r * .78, face = i % 2 ? 1 : -1, c = new THREE.IcosahedronGeometry(COOKIE.chipR * (.8 + rnd() * .6), 0);
    c.translate(Math.cos(a) * r, Math.sin(a) * r, face * COOKIE.thick * .5); L.push(c.toNonIndexed()); }
  return mergeGeometries(L); }
function cookieApply() { if (!COOKIE.on || typeof VB === 'undefined' || !VB.body) return; try {
    VB.body.geometry = cookieGeo(); VB.core.geometry = chipsGeo();
    VB.mat.color.setHex(COOKIE.dough); VB.mat.emissive.setHex(COOKIE.doughGlow); VB.mat.roughness = .85; VB.mat.metalness = 0;
    VB.core.material = new THREE.MeshStandardMaterial({ color: COOKIE.chip, roughness: .5, metalness: 0 });
    VB.arcN = 0; if (VB.arc) VB.arc.visible = false;   /* no electric arcs (and so no arc pops) round a resting cookie */
  } catch (e) { console.warn('[cookies]', e); } }
cookieApply();
// the CRUNCH: a few short band-passed noise bites, each a touch lower, over ~0.12 s (in place of the volt chime)
let _ckNB = null;
function cookieCrunch(k = 1) { try { if (!AC) return; const C = COOKIE.crunch, t0 = AC.currentTime;
    if (!_ckNB) { const n = AC.sampleRate * .06 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2); _ckNB = b; }
    for (let i = 0; i < C.bites; i++) { const t = t0 + i * C.gap * (.8 + Math.random() * .5), s = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = _ckNB; s.playbackRate.value = .8 + Math.random() * .5; bp.type = 'bandpass'; bp.frequency.value = C.f1 - (C.f1 - C.f0) * i / Math.max(1, C.bites - 1); bp.Q.value = 1.4;
      g.gain.value = C.vol * k * (1 - i * .15); s.connect(bp); bp.connect(g); g.connect(OUT()); s.start(t); } } catch (e) {} }
setTimeout(() => { if (typeof sfxVolt === 'function') sfxVolt = (f => function (k = 1, big = false) { if (!COOKIE.on) return f.apply(this, arguments); cookieCrunch(big ? 1.3 : 1); })(sfxVolt);
  if (window.JAX) window.JAX.cookie = { COOKIE, crunch: cookieCrunch };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PICKUPS: ' + (COOKIE.on ? 'COOKIES (crunch)' : 'VOLTS (Cyanide)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COOKIE.on = !COOKIE.on; try { localStorage.setItem('santa.cookies', COOKIE.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
