// ================================================================ SPEED TEST ON THE PHONE (docs/areas/speedtest.md): index.html?speedtest=1, nothing of this runs otherwise.
// Santa stands still, the camera stands still, the frame cap is off, the resolution fixed. First everything on, then one thing off at a time and back on; every few things
// everything on again, because a warm phone gets slower: a thing is compared with the two "everything on" around it. Frames that built a shader or loaded a picture don't count.
// Nothing is saved: index.html puts a pretend storage in front of the real one for this page.
if (window.SPEEDTEST) {
  /* settle / most = wait after a switch (s), run = measuring (s), base = the same for everything on, all = no new thing is started after this (s), quiet = nothing built or loaded for this long before the start (s), wait = the longest wait for that */
  const T = { settle: .4, most: 5, run: 1.9, base: 1.5, all: 82, quiet: 2.5, wait: 30, trim: .1, res: 1 };
  const S = { T, list: [], i: -1, st: 'wait', t0: 0, start: 0, fr: [], cpu: [], last: 0, cu: 0, calm: 0, hide: null, back: [], base: [], rows: [], cam: null, p0: null, cheap: false, noBloom: false, noDraw: false, q0: 0, hid: false };
  CHHT.wait = 1e9; FCAP.mode = 0;
  const sees = () => scene.children.filter(o => o.visible), by = o => (o.name || '') + '|' + (o.userData.by || o.userData._by || '');
  /* what belongs together. Every top-level thing of the scene lands in exactly one group */
  const group = () => { const foes = new Set(golems.map(G => G.m)), city = new Set(SHARDS.values()); for (const ch of chunks.values()) { for (const m of ch.decor || []) city.add(m); for (const b of ch.statics || []) if (b.m) city.add(b.m); }
    const G = { foes: [], loot: [], houses: [], city: [], sky: [], santa: [], fx: [], rest: [] };
    for (const o of scene.children) { if (o.isLight) continue; const n = by(o), k = foes.has(o) || /pcEnemy|addGolem|driller/i.test(n) ? 'foes' : o === GFROOT || BOT.list.some(B => B.root === o) || /botMake|gatling/.test(n) ? 'santa' : o === wxSnow || o === wxMist ? null : /fracture|safehouse|chimney|house_|cottage/i.test(n) ? 'houses' : o.renderOrder <= -2 || /sky|snpBuild/i.test(n) ? 'sky' : /loot|pickup|crate|barrel|gift|sleigh|pkl|cookie|jvBuild/i.test(n) ? 'loot' : city.has(o) || /street|addLamp|hub|slm |gscat|layout|plc/i.test(n) ? 'city' : o.isPoints || o.isSprite || o.material && (o.material.transparent || o.material.blending === THREE.AdditiveBlending) || /burst|puff/i.test(n) ? 'fx' : 'rest'; if (k) G[k].push(o); } return G; };
  const hide = k => ({ on() { S.hide = () => S.G[k]; }, off() { S.hide = null; } });
  const set = (o, k, v) => { let old; return { on() { old = o[k]; o[k] = v; }, off() { o[k] = old; } }; }, both = (...L) => ({ on() { for (const q of L) q.on(); }, off() { for (const q of L) q.off(); } });
  const rebuild = () => scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
  const res = r => set(DRES, 'fixed', r), top = Math.min(devicePixelRatio || 1, MEMSAFE.low ? 1.25 : 1.5);
  const inkOn = () => KL.flt.mode === 'TOON' && KL.flt.tOut, bench = () => [
    ['DRAWING (all of it)', set(S, 'noDraw', true)],
    ['ALL GAME LOGIC', set(PAUSE, 'on', true)],
    ['RESOLUTION 1.0 to 0.75', res(.75)],
    ['ALL PICTURE EFFECTS', both(set(S, 'noBloom', true), set(S, 'cheap', true), set(KL.flt, 'tOut', false), set(KL, 'aa', 'OFF'))],
    ['STREETS AND CITY BLOCKS', hide('city')],
    ['HOUSES', hide('houses')],
    ['PRESENTS, PICKUPS, CRATES, SLEIGH', hide('loot')],
    ['ENEMIES (picture and thinking)', both(hide('foes'), set(NET, 'freeze', true))],
    ['EVERYTHING ELSE', hide('rest')],
    ['DRAWING NEAR THINGS FIRST', set(KL, 'near', false), 1],
    KL.hiK > .51 && ['WORLD RESOLUTION ' + KL.hiK + ' to 0.5', set(KL, 'hiK', .5)],
    ['LEAN PICTURE PASSES', set(KL, 'lite', false), 1],
    ['LIGHTS OF ZERO STRENGTH', { on() { SPTU[1] = 1; }, off() { SPTU[1] = 0; } }],
    inkOn() ? ['OUTLINES', both(set(KL.flt, 'tOut', false), set(KL, 'aa', 'FXAA'))] : /MSAA/.test(KL.aa) && ['MSAA', set(KL, 'aa', 'OFF')],
    ['BLOOM', set(S, 'noBloom', true)],
    ['SNOW ON THINGS', { on() { SPTU[0] = 1; }, off() { SPTU[0] = 0; } }],
    ['FALLING SNOW', { on() { S.hide = () => [wxSnow, wxMist]; }, off() { S.hide = null; } }],
    ['SELF-LIGHT', both(set(SELFL, 'on', false), { on() { SELFL.t = 0; }, off() { SELFL.t = 0; } })],
    renderer.shadowMap.enabled && ['SHADOWS', both(set(renderer.shadowMap, 'enabled', false), { on: rebuild, off: rebuild })],
    GI.on && ['GI (coloured light on the ground)', both(set(GI, 'on', false), { on() { GI.U.uGiK.value = 0; }, off() { GI.U.uGiK.value = GI.K; } })],
    ['SKY AND MOUNTAINS', both(hide('sky'), { on() { S.bg = scene.background; scene.background = null; }, off() { scene.background = S.bg; } })],
    ['SHARP SANTA (his own layer)', set(HIRES, 'on', false)],
    ['SANTA AND HELPERS', hide('santa')],
    ['BUTTONS AND MAP', { on() { document.body.classList.add('sptbare'); }, off() { document.body.classList.remove('sptbare'); } }],
    top > 1.01 && ['RESOLUTION 1.0 to ' + top, res(top), 1]].filter(Boolean);
  const st = document.createElement('style'); st.textContent = '#fpschip, #spkc, #stackpill, #railpill, #hudpill, #treschip, #tdbg, #build, #perf { display: none !important; } body.sptbare > *:not(canvas):not(#sptbar):not(script):not(style) { display: none !important; } #sptbar { position: fixed; left: 8%; right: 8%; bottom: calc(env(safe-area-inset-bottom) + 6px); height: 6px; border-radius: 6px; background: rgba(255,255,255,.25); z-index: 99998; overflow: hidden; pointer-events: none; } #sptbar i { display: block; height: 100%; width: 0; background: #ffd070; }'
    + ' #sptend { position: fixed; inset: 0; z-index: 99999; background: #141a33; color: #fff; font-family: system-ui, sans-serif; padding: calc(env(safe-area-inset-top) + 8px) calc(env(safe-area-inset-right) + 12px) calc(env(safe-area-inset-bottom) + 8px) calc(env(safe-area-inset-left) + 12px); box-sizing: border-box; display: flex; flex-direction: column; font-size: var(--f); line-height: 1.22; overflow: hidden; }'
    + ' #sptend h1 { font-size: 2em; margin: 0; line-height: 1.1; } #sptend .m { font-size: .8em; color: #b8c2ea; } #sptend .g { flex: 1; display: grid; grid-auto-flow: column; column-gap: 2em; margin: .35em 0; min-height: 0; } #sptend .r { display: flex; align-items: center; gap: .5em; white-space: nowrap; position: relative; } #sptend .r b { width: 4.2em; text-align: right; font-variant-numeric: tabular-nums; } #sptend .r u { position: absolute; left: 0; bottom: 0; height: 2px; opacity: .6; background: #ffd070; } #sptend .r.o { opacity: .5; } #sptend .r span { overflow: hidden; text-overflow: ellipsis; } #sptend button { position: absolute; right: calc(env(safe-area-inset-right) + 10px); top: calc(env(safe-area-inset-top) + 8px); font: 700 14px system-ui; padding: 8px 14px; border-radius: 9px; border: 0; background: #ffd070; color: #141a33; }'; document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'sptbar'; bar.innerHTML = '<i></i>'; document.body.appendChild(bar);
  try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
  document.addEventListener('visibilitychange', () => { S.hid = true; });
  const mean = L => { const a = L.slice().sort((x, y) => x - y), k = Math.floor(a.length * T.trim), b = a.slice(k, a.length - k); return b.reduce((x, y) => x + y, 0) / Math.max(1, b.length); };
  const count = L => { let d = 0, t = 0; const f = o => { if (!o.visible) return; const g = o.geometry; if (g && (o.isMesh || o.isPoints)) { const a = g.index || g.attributes.position; if (a) { d++; t += Math.min(a.count, g.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : 1); } } for (const c of o.children) f(c); }; for (const o of L) f(o); return [d, t]; };
  function ready(now) { if (selecting || WARMUP.hold || WARMUP.noDraw || PLOAD.on) { S.q0 = now; S.w0 = now; return; } const cu = CUPL.c + CUPL.u; if (cu !== S.cu) { S.cu = cu; S.q0 = now; } if (now - S.q0 < T.quiet * 1e3 && now - S.w0 < T.wait * 1e3) return;
    FCAP.mode = 0; DRES.auto = false; DRES.fixed = T.res; FGOV.on = false; dbudTick = () => {}; S.cam = [camera.position.clone(), camera.quaternion.clone(), camera.fov]; S.p0 = player.pos.clone(); S.G = group(); S.info = [renderer.info.render.calls, renderer.info.render.triangles];
    const B = bench(), L = [{ base: 1, n: 0 }]; B.forEach(([name, sw, up], i) => { L.push({ name, sw, up }); if (i % 4 === 3 || i === B.length - 1) L.push({ base: 1 }); }); S.list = L; S.start = now; next(now); }
  function next(now) { S.i++; if (S.i < S.list.length && now - S.start > T.all * 1e3) { let j = S.list.length - 1; if (S.i < j) S.i = j; } if (S.i >= S.list.length) return end(); const q = S.list[S.i]; S.st = 'settle'; S.t0 = now; S.calm = 0; S.fr = []; S.cpu = []; S.sk = 0; if (q.sw) q.sw.on(); bar.firstChild.style.width = (S.i / S.list.length * 100).toFixed(1) + '%'; }
  function step(now, dt) { const q = S.list[S.i], cu = CUPL.c + CUPL.u, dirty = cu !== S.cu || S.hid; S.cu = cu; S.hid = false;
    if (S.st === 'settle') { S.calm = dirty ? 0 : S.calm + 1; const t = (now - S.t0) / 1e3; if (t >= T.settle && S.calm >= 4 || t > T.most) { S.st = 'run'; S.t0 = now; } return; }
    if (dirty || dt > 1500) { if (++S.sk > 40) S.t0 = -1e9; S.t0 += dt; } else { S.fr.push(dt); S.cpu.push(PERF.lastCpu || 0); }
    if (now - S.t0 < (q.base ? T.base : T.run) * 1e3 || S.fr.length < 6 && S.sk < 40) return; q.ms = mean(S.fr); q.cpu = mean(S.cpu); q.n = S.fr.length; if (q.sw) q.sw.off(); next(now); }
  function end() { S.st = 'end'; bar.remove(); const L = S.list.filter(q => q.ms), bs = L.map((q, i) => q.base ? i : -1).filter(i => i >= 0), at = i => { const a = bs.filter(b => b < i).pop(), b = bs.find(b => b > i); return a === undefined ? L[b].ms : b === undefined ? L[a].ms : L[a].ms + (L[b].ms - L[a].ms) * (i - a) / (b - a); };
    const R = L.map((q, i) => q.base ? null : { name: q.name, ms: q.up ? q.ms - at(i) : at(i) - q.ms, up: q.up }).filter(Boolean).sort((a, b) => b.ms - a.ms), B = bs.map(i => L[i].ms), first = B[0], last = B[B.length - 1]; let jit = 0; for (let i = 1; i < B.length; i++) jit += Math.abs(B[i] - B[i - 1]); jit = Math.max(.3, jit / Math.max(1, B.length - 1) / 2);
    let gpu = ''; try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 40); } catch (e) {}
    const ua = navigator.userAgent, os = (/(iPhone|iPad)/.exec(ua) || [])[1], ver = (/OS (\d+[_\d]*)/.exec(ua) || [])[1], phone = os ? os + ' iOS ' + (ver || '').replace(/_/g, '.') : (/Android [\d.]+; [^;)]+/.exec(ua) || [navigator.platform])[0];
    const skipped = S.list.filter(q => !q.ms && q.name).map(q => q.name), show = () => { const f = ms => (1000 / ms).toFixed(1), land = innerWidth > innerHeight, cols = land ? 2 : 1, rows = Math.ceil(R.length / cols), size = Math.min((innerHeight - 40) / (rows * 1.32 + 7.6), (innerWidth - 30) / (land ? 52 : 25), 30), max = Math.max(1, R[0] ? R[0].ms : 1), draw = S.list.find(q => q.name && /^DRAWING/.test(q.name));
    const cap = first < 17.5 || first > 32 && first < 34.5 ? ' The screen itself allows no more than this, small costs may read 0.' : '', el = document.getElementById('sptend') || document.createElement('div'); el.id = 'sptend'; el.style.setProperty('--f', size.toFixed(1) + 'px');
    el.innerHTML = '<h1>' + f(first) + ' fps <small>(' + first.toFixed(0) + ' ms a frame)</small></h1><div>game code ' + L[0].cpu.toFixed(0) + ' ms of it' + (draw && draw.ms ? ' &middot; nothing drawn: ' + f(draw.ms) + ' fps' : '') + ' &middot; at the end ' + f(last) + ' fps</div><div class="m">build ' + BUILD + ' &middot; ' + phone + ' &middot; ' + gpu + ' &middot; screen ' + innerWidth + ' x ' + innerHeight + ' @' + devicePixelRatio + ' &middot; drawn at ' + T.res.toFixed(2) + ' &middot; ' + S.info[0] + ' draws, ' + Math.round(S.info[1] / 1000) + 'k triangles</div><div class="g" style="grid-template-rows:repeat(' + rows + ',1fr)">'
      + R.map(r => '<div class="r' + (Math.abs(r.ms) < jit ? ' o' : '') + '"><b>' + (r.up && r.ms > 0 ? '+' : '') + r.ms.toFixed(1) + ' ms</b><span>' + r.name + (r.up ? (/RESOLUTION/.test(r.name) ? ' (extra)' : ' (it saves this)') : '') + '</span><u style="width:' + Math.max(0, r.ms / max * 100).toFixed(0) + '%"></u></div>').join('') + '</div><div class="m">ms = what a frame gains without it. Pale = smaller than the wobble (' + jit.toFixed(1) + ' ms). They overlap, so they don\'t add up.' + cap + (skipped.length ? ' No time left for: ' + skipped.join(', ') : '') + '</div>';
    const b = document.createElement('button'); b.textContent = 'PLAY'; b.addEventListener('click', () => { location.href = './index.html'; }); el.appendChild(b); document.body.appendChild(el); document.body.classList.add('sptbare'); el.style.setProperty('display', 'flex', 'important'); }; show(); addEventListener('resize', show);
    S.out = { first, last, bases: B, jit, rows: R, code: L[0].cpu, secs: (performance.now() - S.start) / 1e3, groups: Object.fromEntries(Object.entries(S.G).map(([k, v]) => [k, count(v).map(Math.round)])), skipped }; console.log('[speed test] ' + JSON.stringify(S.out)); renderer.setAnimationLoop(null); }
  /* the two bloom passes and the last pass of the picture are drawn by look.js through this same renderer: that is where they are skipped or made plain */
  const r0 = renderer.render; let plain = null; renderer.render = function (sc, cam) { if ((S.noBloom || S.cheap) && sc !== scene && sc.children.length === 1) { const o = sc.children[0], u = o.material && o.material.uniforms; if (u && S.noBloom && u.tD && !u.uBk && (u.uT || u.uDir)) return;
      if (u && S.cheap && u.uBk) { plain = plain || new THREE.ShaderMaterial({ uniforms: { tD: { value: null } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D tD; varying vec2 vU; void main() { gl_FragColor = texture2D(tD, vU); }', depthTest: false, depthWrite: false }); plain.uniforms.tD.value = u.tD.value; const m = o.material; o.material = plain; try { return r0.call(this, sc, cam); } finally { o.material = m; } } } return r0.apply(this, arguments); };
  lookRender = (f => function (sc, dt) { const now = performance.now(), ms = now - S.last; S.last = now; if (S.st === 'end') return; if (S.st === 'wait') { f.apply(this, arguments); ready(now); return; } step(now, ms); if (S.st === 'end') return;
    camera.position.copy(S.cam[0]); camera.quaternion.copy(S.cam[1]); if (camera.fov !== S.cam[2]) { camera.fov = S.cam[2]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); player.pos.copy(S.p0); player.vel.set(0, 0, 0); player.hp = HP.max; if (S.noDraw) return;
    if (S.hide) for (const o of S.hide()) if (o.visible) { o.visible = false; S.back.push(o); } try { return f.apply(this, arguments); } finally { for (const o of S.back) o.visible = true; S.back.length = 0; } })(lookRender);
  if (window.JAX) window.JAX.speed = S;
}
