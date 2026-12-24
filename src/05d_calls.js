// ================================================================ CALLS (Dec 24). What was left standing when Cyanide's hives, bases, wasps, bombers, ghosts and crawlers were taken out
// (Colin's first rule): the big words across the screen (hiveToast, the name many parts call), a burst of good loot, and WHO MAY FIGHT HER (ENG).
/* THE BANNERS (his, 760: "these words that come on screen, I think they're a little big... maybe make custom images for each of them... one that says
   DESTROYED, and whatever ones we need"): the centre announcements are one short WORD (bold) with a small line above it and
   the small subtitle under, high on the screen, at BANNER.k of the base size (default .55; perf slider BANNER SIZE %, santa.bannerk). Each WORD can be an
   IMAGE: images/ui/banner_<word>.webp (transparent background), used when it exists, the text otherwise. BANNER.words lists every word the game shows. */
const BANNER = { k: (() => { try { const v = parseFloat(localStorage.getItem('santa.bannerk')); return v >= .3 && v <= 1.5 ? v : .55; } catch (e) { return .55; } })(), img: {},
  words: ['DIRECT HIT', 'TREASURE', 'KO', 'READY', 'GO'],
  msg: { 'DIRECT HIT': ['', 'DIRECT HIT'], 'TREASURE': ['', 'TREASURE'] } };
const bannerSlug = w => String(w).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
function bannerImg(word) { const s = bannerSlug(word); if (!s) return null; if (BANNER.img[s] === undefined) { BANNER.img[s] = null; const im = new Image(); im.onload = () => { BANNER.img[s] = im.src; }; im.onerror = () => { BANNER.img[s] = false; }; im.src = './images/ui/banner_' + s + '.webp?v=' + BUILD; } return BANNER.img[s] || null; }
setTimeout(() => { for (const w of BANNER.words) bannerImg(w); }, 0);
setTimeout(() => { const row = document.querySelector('#perf .prow'); if (!row) return; const box = document.createElement('label'); Object.assign(box.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif' });
  const t = document.createElement('span'), i = document.createElement('input'); i.type = 'range'; i.min = 30; i.max = 150; i.step = 5; i.value = Math.round(BANNER.k * 100); const lbl = () => t.textContent = 'BANNER SIZE ' + i.value + '%'; lbl();
  i.addEventListener('input', () => { BANNER.k = i.value / 100; lbl(); try { localStorage.setItem('santa.bannerk', BANNER.k); } catch (e) {} hiveToast('TREASURE', 'BANNER SIZE'); });
  box.append(t, i); row.appendChild(box); }, 0);
function hiveToast(a, b) { if (typeof hudPulse === 'function') hudPulse('big'); /* (785) a wave across the top HUD */ if (!/HOST/.test(a)) return; /* no helper text (see tipToast, 05zz_chimtip); only the online host notes stay */ let el = BANNER.el; if (!el) { el = BANNER.el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 15%);transform:translate(-50%,0) scale(.9);z-index:21;pointer-events:none;text-align:center;opacity:0;transition:opacity .25s,transform .25s;color:#9ffcf0;white-space:nowrap';
    document.body.appendChild(el); }
  const [pre, word] = BANNER.msg[a] || ['', a], k = BANNER.k, img = bannerImg(word), sh = 'text-shadow:0 0 10px #20e0d0,0 0 22px #1a8aff,0 2px 3px #000';
  el.innerHTML = (pre ? `<div style="font:900 ${Math.max(9, Math.round(20 * k))}px/1.1 system-ui,sans-serif;letter-spacing:.22em;opacity:.9;${sh}">${pre}</div>` : '')
    + (img ? `<img src="${img}" alt="${word}" style="display:block;margin:2px auto 0;height:${Math.round(64 * k)}px;width:auto">` : `<div style="font:900 ${Math.round(48 * k)}px/1.05 system-ui,sans-serif;letter-spacing:.12em;${sh}">${word}</div>`)
    + (b ? `<div style="font:800 ${Math.max(9, Math.round(22 * k))}px/1.2 system-ui,sans-serif;letter-spacing:.3em;color:#ff9ad8;text-shadow:0 0 8px #ff2aa8,0 1px 2px #000;margin-top:${Math.round(6 * k)}px">${b}</div>` : '');
  el.style.opacity = 1; el.style.transform = 'translate(-50%,0) scale(1)'; clearTimeout(BANNER.t); BANNER.t = setTimeout(() => { el.style.opacity = 0; el.style.transform = 'translate(-50%,0) scale(.9)'; }, 2600); }
function lootBurst(p, n = 3) { for (let q = 0; q < n; q++) setTimeout(() => lootRoll(p.clone(), 'tank'), 300 + q * 140); }
// WHO MAY FIGHT HER: every enemy has a home and a leash; at most ENG.kinds kinds and ENG.max attackers at once, the rest hold back. Each AI reads G.eng: false = it behaves as if it cannot see her.
const ENG = { leash: 35, chase: 18, kinds: 2, max: 7, live: new Set(), n: 0, peak: 0 };
try { const o = JSON.parse(localStorage.getItem('santa.eng') || 'null'); if (o) Object.assign(ENG, { leash: +o.leash || ENG.leash, kinds: +o.kinds || ENG.kinds, max: +o.max || ENG.max }); } catch (e) {}
// (build 659, his: "I'm way up on top of a building and the little robots on the ground are shooting me THROUGH the building. They shouldn't know I'm there.
// Their awareness should be capped at a distance, THREE-DIMENSIONAL, so they go wander and do something else") AWARENESS: a GROUND enemy (walker / mech /
// robot / kasa) notices her only within ENG.aware m in 3D (height counts; flyers / wasps keep their leash) AND with LINE OF SIGHT: a ray from its eye to her
// chest against the blocks + the solid boxes, rechecked ENG.losHz times a second per enemy (staggered). It remembers her for ENG.mem s after it loses sight,
// then goes back to wandering. Its shots: fired only with sight, and they stop on blocks / walls (04 mechThink / updateMechShots).
Object.assign(ENG, { aware: 24, los: true, losHz: 3, mem: 1.5 });
try { const o = JSON.parse(localStorage.getItem('santa.eng2') || 'null'); if (o) { ENG.aware = +o.aware || ENG.aware; ENG.los = o.los !== false; } } catch (e) {}
const _lA = new THREE.Vector3(), _lB = new THREE.Vector3();
function engLos(a, b) { const d = a.distanceTo(b), n = Math.ceil(d / .45); for (let i = 1; i < n; i++) { _lB.lerpVectors(a, b, i / n); if ((_lB.y <= 0 && !ugAir(_lB.x, _lB.y, _lB.z)) || cellAt(_lB.x, _lB.y, _lB.z)) return false;
    for (const S of STATIC) if (!S.sky && _lB.x > S.min.x && _lB.x < S.max.x && _lB.y > S.min.y && _lB.y < S.max.y && _lB.z > S.min.z && _lB.z < S.max.z) return false; } return true; }
function engEye(G) { const X = G.robot; if (X && X.root) return _lA.copy(X.root.position).setY(X.root.position.y + 3); return _lA.set(G.pos.x, G.pos.y + (G.cy || .8) + .3, G.pos.z); }
function engAware(G, k) { const P = player, e = engEye(G), d3 = Math.hypot(P.pos.x - e.x, P.pos.y + 1.1 - e.y, P.pos.z - e.z);
  if (d3 > ENG.aware) { G._seen = 99; G._los = false; return false; }
  if (!ENG.los) { G._los = true; return true; }
  const now = clock; if (!G._losT || now >= G._losT) { G._losT = now + (1 + Math.random() * .3) / ENG.losHz; G._los = engLos(e, _lB.set(P.pos.x, P.pos.y + 1.1, P.pos.z).clone()); if (G._los) G._seenAt = now; }
  return G._los || (G._seenAt != null && now - G._seenAt < ENG.mem); }
const engKind = G => G.robot ? 'robot' : G.centi ? null : 'walker';
function engHome(G) { if (G.homePt) return G.homePt; const h = (G.robot && G.robot.home) || G.home; if (h) return h;
  return G._home || (G._home = [G.pos.x, G.pos.z]); }
function engTick() { const P = player; if (typeof GF !== 'undefined' && GF.kind !== 'flat') { for (const G of golems) G.eng = true; return; }
  const cand = new Map(), list = [];
  for (const G of golems) { if (!G.alive) continue; if ((G.aggroUntil || 0) > clock && !selecting && !P.down) { G.eng = true; continue; } /* (04 THE BOSS FIGHT) just hit: engaged, past the leash / awareness / kind slots */ const k = engKind(G); if (!k) continue; const h = engHome(G), dh = Math.hypot(P.pos.x - h[0], P.pos.z - h[1]), L = ENG.leash;
    const inR = dh < L || (G.eng && dh < L + ENG.chase); G._dh = dh; G._k = k; if (!inR || selecting || P.down) { G.eng = false; continue; }
    if (!engAware(G, k)) { G.eng = false; continue; } /* (build 659) a 3D awareness cap + line of sight */
    list.push(G); const c = cand.get(k); if (c === undefined || dh < c) cand.set(k, dh); }
  // the kinds: the ones already engaged keep their slot, then the nearest homes
  const kinds = [...cand.keys()].sort((a, b) => (ENG.live.has(b) - ENG.live.has(a)) || cand.get(a) - cand.get(b)).slice(0, ENG.kinds), ok = new Set(kinds);
  ENG.live = ok; let n = 0; list.sort((a, b) => a.pos.distanceToSquared(P.pos) - b.pos.distanceToSquared(P.pos));
  for (const G of list) { G.eng = ok.has(G._k) && n < ENG.max; if (G.eng) n++; }
  ENG.n = n; ENG.peak = Math.max(ENG.peak, n); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.eng', JSON.stringify({ leash: ENG.leash, kinds: ENG.kinds, max: ENG.max })); } catch (e) {} };
  { const sv2 = () => { try { localStorage.setItem('santa.eng2', JSON.stringify({ aware: ENG.aware, los: ENG.los })); } catch (e) {} }, b = document.createElement('button'), lb = () => b.textContent = 'ENEMY LOS ' + (ENG.los ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ENG.los = !ENG.los; lb(); sv2(); }); perfRow('ENEMIES', b); ENG._sv2 = sv2; }
  for (const [n, k, lo, hi, st] of [['ENEMY LEASH (m)', 'leash', 15, 80, 1], ['MAX KINDS ENGAGED', 'kinds', 1, 5, 1], ['MAX ATTACKERS', 'max', 2, 20, 1], ['AWARE 3D (m)', 'aware', 8, 60, 1]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = ENG[k]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + ENG[k]; lb(); for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { ENG[k] = +i.value; lb(); save(); if (ENG._sv2) ENG._sv2(); }); r.append(t, i); perfRow('ENEMIES', r); } }, 0);

// off the flat world: a point into / out of the frame of the face it was thrown on (grenades, 05_props)
const _fyQ = new THREE.Quaternion(); let _fyH = 20;
function flyIn(Q, ...pts) { _fyQ.copy(GF.Qd); GF.Qd.copy(Q); _fyH = GF.hs; GF.hs = GF.cube.h; GF.local = true; for (const v of pts) gfL(v, v); }
function flyOut(...pts) { for (const v of pts) gfW(v, v); GF.Qd.copy(_fyQ); GF.hs = _fyH; GF.local = false; }
