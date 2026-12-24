// ================================================================ CANDY TRAILS: the ribbon behind a melee swing (09g SWRIB) is a red and white candy stripe with a gold edge, laid over the picture instead of
// added to it (added red over blue snow turns pink). Same switch as the sheets: santa.xmasfx (00f). docs/areas/weapons_nice.md "Effects".
if (XFX.on) { const M = SWRIB.mat; M.blending = THREE.NormalBlending; SWRIB.life = .24;
  M.fragmentShader = `uniform vec3 uC1, uC2; uniform float uT; varying vec2 vUV;
    float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
    float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
    void main() { float u = clamp(vUV.x, 0., 1.), v = clamp(vUV.y, 0., 1.), w = max(fwidth(u * 4.5 + v * 1.4), .001);
      float q = fract(u * 4.5 + v * 1.4), s = smoothstep(0., w * 1.5, q) * (1. - smoothstep(.5, .5 + w * 1.5, q));                     /* the stripes, slanted across the band */
      vec3 c = mix(vec3(.86, .03, .06), vec3(1.05, 1., .95), s); float rim = 1. - smoothstep(.03, .07, v); c = mix(c, vec3(1.7, 1.05, .28), rim);
      float torn = smoothstep(-.05, .12, u - .75 * n1(v * 23. + 3.) * (1. - u) - .12), inner = 1. - smoothstep(.5 + .35 * u, .62 + .38 * u, v + .1 * n1(u * 19.));   /* torn into strips at the old end, thinner there */
      float a = torn * inner * smoothstep(0., .35, u) * .92; if (a < .01) discard; gl_FragColor = vec4(c, a); }`;
  M.needsUpdate = true; TRAIL.mesh.material.visible = false; }   /* one trail is enough: the old saber glow under it is off */
setTimeout(() => { if (window.JAX) window.JAX.xfx = Object.assign(XFX, { mel: f => meleeGo(f, false), sm: () => player.mel && player.mel.sm ? { u: player.mel.u, clip: player.mel.clip } : null, dash: (k, d) => dg2Start(k, player, d, null), jet: (h, d) => BOOSTFX.draw && BOOSTFX.draw(h, d, 1, .016), V3: THREE.Vector3 }); if (typeof perfRow !== 'function') return; const b = document.createElement('button'); let on = XFX.on; const l = () => b.textContent = 'CHRISTMAS EFFECTS: ' + (on ? 'ON (gold, snow, candy)' : 'OFF (cyan and pink)') + (on !== XFX.on ? ' after a reload' : ''); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.xmasfx', on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);

// ================================================================ SOUNDS HAVE A PLACE (docs/areas/weapons_nice.md "Sound"): hits, falls and shots that somebody else causes used to be as loud 80 m away as at his feet.
// Everything heard while an enemy is hurt, a round lands or a rival shoots comes from that spot (06 sfxFrom): full within 8 m, gone at 30 m. His own hit marker stays what it was.
{ const at = (f, pick) => function () { let p = null; try { p = pick.apply(null, arguments); } catch (e) {} return p ? sfxFrom(p, () => f.apply(this, arguments)) : f.apply(this, arguments); };
  setTimeout(() => setTimeout(() => {
    hurtGolem = at(hurtGolem, G => G && (G.c || G.pos)); impactFx = at(impactFx, p => p); bulletHit = at(bulletHit, p => BOT.shooter ? p : null);
    if (typeof enemyHitFx === 'function') enemyHitFx = at(enemyHitFx, (G, d, v, p) => p); if (typeof botFire === 'function') botFire = at(botFire, B => B.pos); if (typeof netGhostShot === 'function') netGhostShot = at(netGhostShot, (P, m) => ({ x: m.a[0], y: m.a[1], z: m.a[2] }));
    /* the war sleigh's own turrets shoot in his name: their rounds hurt as before, but his hit marker and its sound are for what HE hits */
    if (typeof wsTurrets === 'function') wsTurrets = (f => function () { const n = bullets.length, r = f.apply(this, arguments); for (const U of bullets.slice(n)) U.tur = 1; return r; })(wsTurrets);
    if (typeof onHit === 'function') onHit = (f => function (T, dmg, dir, kind, at, o) { const a = arguments; if (o && o.mine && !o.killed && at && T.type === 'enemy' && bullets.some(U => U.tur && U.m.position.distanceToSquared(at) < 9)) return; return sfxFrom(null, () => f.apply(this, a)); })(onHit); }, 0), 0); }
