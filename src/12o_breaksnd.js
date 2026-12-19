/* ===== 12o_breaksnd: FRACTURE BREAK SOUNDS (lane E; the producer's job, Dec 19). Lane G's pre-fractured houses (12n_fracture, ?sb=fracture) break, fall and land
   with recorded CC0 sounds PER MATERIAL (audio/CREDITS.txt): wood (clapboard, trim, shutters, doors, floors) splinters, brick / masonry (the brick townhouse's
   walls, foundations, chimneys) crumbles, glass shatters, roof shingles clatter, snow crunches, ice cracks (+ gingerbread snap / crumble, waiting for its
   houses). Rubble LANDING thuds by size + impact speed. VOICE CAPS: a per-frame budget per event kind + a per-material gap, so a big collapse can't flood
   the mixer; what the budget drops feeds ONE rubble-roar layer (at most every BRK.roarGap s) instead.
   API (safe any time; no-ops when anything is missing):
     brkBreak(H, i, p)            a big chunk breaks / goes to pieces          (wrapped here: 12n frxShatter, frxBodyBreak, frxOpen)
     brkFall(H, ids, p)           an island / chunk starts falling            (wrapped here: 12n frxFall)
     brkLand(H, i, p, size, iv)   a body / piece hits the ground or the house: iv = impact speed m/s, size = its half size (m)   (12n calls this: lane G)
   H = a 12n house, i = a big chunk index (-1 = unknown: the house's wall material), p = a world point. Perf AUDIO: BREAK SOUNDS + volume. JAX.brk. ===== */
const BRK = {
  on: (() => { try { return localStorage.getItem('santa.brksnd') !== '0'; } catch (e) { return true; } })(), vol: 1,
  cap: { break: 3, fall: 2, land: 5 },   /* voices per kind per frame window */
  win: .034,                             /* the window (s): ~a 30 Hz frame */
  gap: .045,                             /* the same material + kind no closer than this (s) */
  roarGap: .5, roarAt: 4,                /* dropped voices in a window >= roarAt -> one rubble roar (at most every roarGap s) */
  landMin: 1.6,                          /* impacts slower than this (m/s) are silent */
  thudSize: .35,                         /* a landing this big (half size, m) adds the low THUD */
  wallMat: { house_a: 'wood', house_b: 'wood', house_c: 'brick' },
  houseMat: { house_g: 'ginger' },      /* (lane G b186) the gingerbread cottage: every part a cookie crunch ... */
  keepPart: { glass: 1, snow: 1, ice: 1 },   /* ... except these, which keep their own sound */
  part: { wall: null, roof: 'shingle', trim: 'wood', shutter: 'wood', door: 'wood', post: 'wood', floor: 'wood', found: 'brick', chimney: 'brick', glass: 'glass', snow: 'snow', ice: 'ice' },
  /* per material: [set, volume, rate lo, rate hi] layers for each event */
  S: {
    wood:    { break: [['br_wood', .8, .9, 1.1], ['bh_wood', .35, .9, 1.05]], fall: [['br_woodfall', .55, .9, 1.1]], land: [['imp_wood', .6, .85, 1.05]] },
    brick:   { break: [['crash', .75, .85, 1.05], ['br_rock', .55, .9, 1.1]], fall: [['br_rockfall', .6, .85, 1.05]], land: [['imp_rock', .6, .85, 1.05], ['sw_rubble', .3, .9, 1.1]] },
    glass:   { break: [['br_glass', .75, .95, 1.1]], fall: [['br_glassfall', .5, 1, 1.15]], land: [['br_glassfall', .45, 1.05, 1.25]] },
    shingle: { break: [['br_rockfall', .55, 1.15, 1.35], ['deb_tok', .3, .9, 1.1]], fall: [['br_rockfall', .5, 1.2, 1.4]], land: [['deb_tok', .5, .9, 1.15], ['br_rockfall', .25, 1.3, 1.5]] },
    snow:    { break: [['br_snowwet', .7, .9, 1.1]], fall: [['br_snow', .45, .8, 1]], land: [['br_snowwet', .6, .85, 1.05], ['br_snow', .35, .9, 1.1]] },
    ice:     { break: [['br_glassfall', .6, 1.3, 1.5]], fall: [['br_glassfall', .4, 1.35, 1.55]], land: [['imp_glass', .55, 1.35, 1.6]] },
    ginger:  { break: [['ck_crunch', .8, .7, .85], ['br_wood', .4, .75, .9]], fall: [['ck_crunch', .4, .8, .95]], land: [['ck_crunch', .55, .7, .9], ['imp_wood', .3, .8, .95]] },
  },
  n: { break: 0, fall: 0, land: 0, drop: 0, roar: 0 }, t: { win: 0, roar: -9 }, used: { break: 0, fall: 0, land: 0 }, last: {}, dropW: 0,
};
/* the recorded files (audio/br_*: '75 CC0 breaking / falling / hit SFX' + qubodup's dry / wet snow steps, CC0): registered into 06's SNDS */
const BRKF = { br_wood: 4, br_woodfall: 2, br_glass: 6, br_glassfall: 4, br_rock: 3, br_rockfall: 9, br_snow: 4, br_snowwet: 4 };
try { for (const k in BRKF) SNDS[k] = Array.from({ length: BRKF[k] }, (_, i) => k + '_' + (i + 1)); } catch (e) {}
function brkPreload() { if (BRK.pre) return; BRK.pre = 1; try { for (const k in BRKF) for (const n of SNDS[k]) if (!SNDRAW[n] && !SND[n]) sndFetch(n).then(r => r.arrayBuffer()).then(b => { SNDRAW[n] = b; }).catch(() => {}); } catch (e) {} }
function brkMat(H, i) { let k = null; try { const b = i >= 0 && H && H.J && H.J.big[i]; k = b && H.J.parts[b.p] && H.J.parts[b.p].k; } catch (e) {}
  const nm = String(H && (H.name || (H.J && H.J.name)) || ''); for (const key in BRK.houseMat) if (nm.includes(key) && !(k && BRK.keepPart[k])) return BRK.houseMat[key];   /* (b186) a whole-house material (the gingerbread cottage) wins over the part table, but glass / snow / ice keep theirs */
  const m = k ? BRK.part[k] : null; if (m) return m; for (const key in BRK.wallMat) if (nm.includes(key)) return BRK.wallMat[key]; return 'wood'; }
function brkChunkP(H, i, out) { try { const b = H.J.big[i]; return out.set(H.x + b.c[0], b.c[1], H.z + b.c[2]); } catch (e) { return out.set(H ? H.x : 0, 1, H ? H.z : 0); } }
const _brkP = new THREE.Vector3();
/* the budget: true = this voice may play now */
function brkRoom(kind, mat) { const now = (typeof AC !== 'undefined' && AC) ? AC.currentTime : performance.now() / 1000;
  if (now - BRK.t.win > BRK.win) { if (BRK.dropW >= BRK.roarAt) brkRoar(now); BRK.t.win = now; BRK.used.break = BRK.used.fall = BRK.used.land = 0; BRK.dropW = 0; }
  const lk = kind + mat; if (BRK.used[kind] >= BRK.cap[kind] || now - (BRK.last[lk] || -9) < BRK.gap) { BRK.n.drop++; BRK.dropW++; return false; }
  BRK.used[kind]++; BRK.last[lk] = now; return true; }
function brkRoar(now) { if (now - BRK.t.roar < BRK.roarGap) return; BRK.t.roar = now; BRK.n.roar++; try { sfxSet('sw_rubble', .55 * BRK.vol, .7, .85, BRK.roarP || null, true); sfxSet('rumble', .35 * BRK.vol, .85, 1, BRK.roarP || null, true); } catch (e) {} }
function brkPlay(mat, kind, p, k = 1) { const L = (BRK.S[mat] || BRK.S.wood)[kind]; if (!L) return false; BRK.roarP = p; let ok = false;
  for (const [set, v, r0, r1] of L) { try { if (sfxSet(set, v * k * BRK.vol, r0, r1, p, true)) ok = true; } catch (e) {} } if (ok) BRK.n[kind]++; return ok; }
function brkOn() { return BRK.on && typeof AC !== 'undefined' && AC && AC.state === 'running'; }
function brkBreak(H, i, p) { if (!brkOn()) return; const mat = brkMat(H, i); if (!brkRoom('break', mat)) return; brkPlay(mat, 'break', p || brkChunkP(H, i, _brkP)); }
function brkFall(H, ids, p) { if (!brkOn()) return; const i = ids && ids.length ? ids[0] : -1, mat = brkMat(H, i); if (!brkRoom('fall', mat)) return; brkPlay(mat, 'fall', p || brkChunkP(H, i, _brkP), Math.min(1.3, .7 + (ids ? ids.length : 1) * .05)); }
function brkLand(H, i, p, size = .2, iv = 4) { if (!brkOn() || !(iv >= BRK.landMin)) return; const mat = brkMat(H, i), k = Math.min(1.2, .3 + iv / 10) * Math.min(1.3, .55 + size * 1.2);
  if (!brkRoom('land', mat)) return; brkPlay(mat, 'land', p, k);
  if (size >= BRK.thudSize && iv > 3) { try { sfxSet('body', Math.min(.9, .25 + size * .5 + iv * .03) * BRK.vol, Math.max(.45, .85 - size * .25), Math.max(.5, .95 - size * .25), p, true); } catch (e) {} } }
/* the hooks: 12n's break / fall functions wrapped from here (12n itself unchanged); the landings come from 12n's own calls (lane G) */
setTimeout(() => {
  if (typeof frxShatter === 'function') frxShatter = (f => function (H, i, v, spread) { try { brkBreak(H, i); } catch (e) {} return f.apply(this, arguments); })(frxShatter);
  if (typeof frxOpen === 'function') frxOpen = (f => function (H, i) { try { if (H && H.bSt && H.bSt[i] === 0) brkBreak(H, i); } catch (e) {} return f.apply(this, arguments); })(frxOpen);
  if (typeof frxBodyBreak === 'function') frxBodyBreak = (f => function (B, why) { try { if (B && B.H) brkBreak(B.H, B.ids && B.ids.length ? B.ids[0] : -1, B.p); } catch (e) {} return f.apply(this, arguments); })(frxBodyBreak);
  if (typeof frxFall === 'function') frxFall = (f => function (H, isl) { try { brkFall(H, isl ? [...isl] : null); } catch (e) {} return f.apply(this, arguments); })(frxFall);
  if (typeof FRX !== 'undefined' && FRX.on) brkPreload();
  if (typeof perfRow === 'function') { const b = document.createElement('button'), lb = () => b.textContent = 'BREAK SOUNDS (fracture houses: per material): ' + (BRK.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BRK.on = !BRK.on; try { localStorage.setItem('santa.brksnd', BRK.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('AUDIO', b);
    if (typeof perfStep === 'function') perfStep('BREAK SOUNDS VOLUME', () => BRK.vol, v => { BRK.vol = v; }, .05, 0, 2, v => (+v).toFixed(2), 'AUDIO'); }
  if (window.JAX) window.JAX.brk = { BRK, brkBreak, brkFall, brkLand, brkMat, preload: brkPreload };
}, 0);
