// ================================================================ COOKIES (SANTA b121, his: cookies are the collectible) -- Cyanide's VOLTS (the coin drops from
// crates, barrels, cells and kills; 05g LOOT) re-skinned as chunky chocolate-chip COOKIES: the same drop, spin, bob, magnet and count, a CRUNCH on pickup in
// place of the volt chime, no electric arcs, '+N COOKIES' on the toast. Same function for now (LOOT.volts is the count); what cookies buy is his call later
// (v1: milk = health, cookies = fuel / snacks). The HUD stack's painted 'VOLTS' label is art (images/ui/hud_stack_v3.webp): a stand-in until he paints one.
// The drops are two InstancedMeshes (05g VB: body + core): the body becomes the cookie, the core the chips. Tunables: COOKIE. Perf MISC: PICKUPS.
const COOKIE = {
  on: (() => { try { return localStorage.getItem('santa.cookies') !== '0'; } catch (e) { return true; } })(),
  r: .15, thick: .05, chips: 9, chipR: .022,
  dough: 0xc8843c, doughGlow: 0x3a1c06, chip: 0x2a140a,
  crunch: { vol: .7 },   /* the recorded crunch's level (sfxSet) */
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
// the CRUNCH (b161, real recorded sounds only): v1's recorded biscuit crunches (audio/ck_crunch_1..4, CC0), in place of the volt chime; the old noise-bite synth is gone
function cookieCrunch(k = 1, at = null) { const n = performance.now(); if (n - (COOKIE.crT || 0) < 140) return; COOKIE.crT = n; try { sfxSet('ck_crunch', COOKIE.crunch.vol * k * .5, .94, 1.1, at); } catch (e) {} } /* half as loud, and a handful of cookies is one crunch */
setTimeout(() => { if (typeof sfxVolt === 'function') sfxVolt = (f => function (k = 1, big = false) { if (!COOKIE.on) return f.apply(this, arguments); cookieCrunch(big ? 1.3 : 1); })(sfxVolt);
  if (window.JAX) window.JAX.cookie = { COOKIE, crunch: cookieCrunch };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PICKUPS: ' + (COOKIE.on ? 'COOKIES (crunch)' : 'VOLTS (Cyanide)') + ' -- reload'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COOKIE.on = !COOKIE.on; try { localStorage.setItem('santa.cookies', COOKIE.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
/* ===== (b179) ONLINE CO-OP: SHARED COOKIES (the kids' owner / claim pattern, 12x).
   A cookie belongs to the phone that dropped it for real (its own crate / its own snowman / a delivery pay-out); a drop made while the net layer REPLAYS
   another phone's smash or kill (NET.replay: 11 netAuth / netMirKill) is NOT made here -- the owner's arrives instead. The owner announces each cookie
   ('ck': id, where, its launch); the others make the same cookie with the same launch. Whoever takes one tells everyone ('cx': owner + id): it is gone
   for all, the taker counts it. The count stays per player (LOOT.volts); in team play the cookie frame also shows the TEAM total ('cn' = my count). ===== */
const CKN = { id: 0, cnt: {}, sentN: -1, el: null };
function ckOn() { return typeof NET !== 'undefined' && NET.on && NET.coop && NET.myId != null; }
setTimeout(() => {
  if (typeof lootDrop === 'function') lootDrop = (f => function (type, p, sub, u) { if (type === 'volts' && ckOn() && NET.replay && !CKN.mk) return null;   /* another phone's smash / kill: its owner's cookie comes instead */
    const D = f.apply(this, arguments); if (D && type === 'volts' && ckOn() && !CKN.mk) { D.ck = String(NET.myId) + '|' + (++CKN.id); netEv('ck', { n: CKN.id, p: [+D.m.position.x.toFixed(2), +D.m.position.y.toFixed(2), +D.m.position.z.toFixed(2)], v: [+D.v.x.toFixed(2), +D.v.y.toFixed(2), +D.v.z.toFixed(2)] }); }
    return D; })(lootDrop);
  if (typeof lootTake === 'function') lootTake = (f => function (D) { if (D && D.ck && ckOn()) { const [s, n] = D.ck.split('|'); netEv('cx', { s, n: +n }); } return f.apply(this, arguments); })(lootTake);
  if (typeof netEvent3 === 'function') netEvent3 = (f => function (P, m) { const e = m && m.e; if (e !== 'ck' && e !== 'cx' && e !== 'cn') return f.apply(this, arguments);
    try { const src = String(m.id);
      if (e === 'ck') { if (!LOOT.on || drops.some(D => D.ck === src + '|' + m.n)) return; CKN.mk = 1; let D = null; try { D = lootDrop('volts', new THREE.Vector3(m.p[0], m.p[1] - .3, m.p[2])); } finally { CKN.mk = 0; }
        if (D) { D.ck = src + '|' + m.n; if (m.v) D.v.set(m.v[0], m.v[1], m.v[2]); } }
      else if (e === 'cx') { const k = String(m.s) + '|' + m.n, i = drops.findIndex(D => D.ck === k); if (i >= 0) { const D = drops[i]; drops.splice(i, 1); scene.remove(D.m); } }
      else if (e === 'cn') { CKN.cnt[src] = +m.n || 0; ckTeamDraw(); }
    } catch (er) { if (!CKN.err) { CKN.err = 1; console.warn('cookies net', er); } } })(netEvent3);
  /* my count to the others (team play shows the team's total); a tiny poll, the count is a number */
  setInterval(() => { try { if (!ckOn()) return; if (CKN.sentN !== LOOT.volts) { CKN.sentN = LOOT.volts; netEv('cn', { n: LOOT.volts }); } ckTeamDraw(); } catch (e) {} }, 500);
  if (window.JAX && window.JAX.cookie) window.JAX.cookie.net = CKN;
}, 0);
function ckTeam() { if (!ckOn() || !(NET.match && NET.match.teams) || typeof netMate !== 'function') return null; let n = LOOT.volts; for (const id in CKN.cnt) if (NET.peers[id] && netMate(id)) n += CKN.cnt[id]; return n; }
function ckTeamDraw() { const t = ckTeam(); if (typeof voltsEl === 'undefined' || !voltsEl) return; if (t == null) { if (CKN.el) CKN.el.style.display = 'none'; return; }
  if (!CKN.el) { const s = CKN.el = document.createElement('span'); s.style.cssText = 'position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:6px;padding:1px 6px;border-radius:8px;background:rgba(40,16,6,.6);color:#ffd28a;font:800 10px ui-rounded,system-ui,sans-serif;white-space:nowrap;pointer-events:none'; voltsEl.appendChild(s); }
  CKN.el.style.display = ''; CKN.el.textContent = t; }
