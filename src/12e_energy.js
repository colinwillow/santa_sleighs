// ================================================================ THE SHIELD: A REGENERATING SECOND BAR (code: EN -- the names SHIELD / SHL / shieldHit were already taken by
// the hit flash and the power-up shell; everything the player sees says SHIELD) (Colin, Dec 6, Halo-style: "you have two bars, health and below it the
// [energy]. Get shot, the energy goes down first; with it down, shots take health. Get away from the action and the energy regenerates when nobody's hitting you,
// but health does NOT regenerate -- you have to get health pickups for that"). Named SHIELD (Colin, Dec 6). The invincibility pickup is the OVERSHIELD: this bar SUPERCHARGED -- overfilled, hot gold-white with a moving shimmer,
// draining with its timer, her body shell on, no damage through (the respawn shield wears the same look while it lasts).
//  * HER: a hit's damage (04 hpTick) goes to ENERGY first, the overflow to health. EN.delay s after her last hit it refills over EN.regen s (a soft rising tone;
//    a ping when full). Health never regenerates (pickups: crates / tanks / barrels 9-11 %, the robots' POWER OF GREEN, and a hero's death drops one, below).
//  * EVERY HERO in versus: bots (botHurt) carry the same bar (on their name tag, under the HP); a player's phone runs its own (the victim applies the damage).
//  * MELEE BREAKS ENERGY (EN.melee, the Halo rule): a melee blow drains all the energy AND lands its full damage on health -- so the 1096 goal holds exactly:
//    two melee hits kill a 10 HP hero from full, energy or not, while every gun has to chew through the energy first.
//  * ROBOTS in PvE carry no energy (fodder stays fodder); she has her bar in PvE too.
//  * THE HUD: a cyan-white segmented bar directly under the health window, the same width, on its own dark backing (no CSS filter): it CRACKS + flashes white
//    when it breaks to 0, and a glass-zap plays; a hit that only takes energy sounds different (a bright plasma tick) from one that takes health.
// Perf PLAYER & MOVES: ENERGY BAR on/off, ENERGY AMOUNT, ENERGY REGEN DELAY, ENERGY REGEN TIME, MELEE BREAKS ENERGY.
const EN = { on: true, cap: true, max: 5, delay: 3.5, regen: 2.5, melee: true, hpDrop: .5, me: 5, hitT: -99, regenOn: false, shown: -1 };
try { const o = JSON.parse(localStorage.getItem('santa.energy') || 'null'); if (o) { if (o.on != null) EN.on = !!o.on; if (o.max >= 1 && o.max <= 15) EN.max = +o.max; if (o.delay >= .5 && o.delay <= 10) EN.delay = +o.delay; if (o.regen >= .5 && o.regen <= 8) EN.regen = +o.regen; if (o.melee != null) EN.melee = !!o.melee; if (o.cap != null) EN.cap = !!o.cap; } } catch (e) {}
EN.me = EN.max;
// the shared rule: what of `dmg` gets through to health, given an energy pool (mutated via get / set)
function enSplit(en, dmg, kind) { if (!EN.on || en <= 0) return { en: Math.max(0, en), hp: dmg }; if (kind === 'melee' && EN.melee) return { en: 0, hp: dmg, broke: en > 0 };
  const take = Math.min(en, dmg); return { en: en - take, hp: dmg - take, broke: take > 0 && en - take <= 1e-6 }; }
// HER: called from 04 hpTick with the hit's damage; returns what reaches health
function enAbsorbMe(dmg, kind) { if (!EN.on) return dmg; const P = player, R = enSplit(EN.me, dmg, kind); EN.me = R.en; EN.hitT = clock; EN.regenOn = false;
  if (R.broke) enBreakFx(); else if (R.hp <= 0) { try { if (!sfxSet('imp_metal', .35, 1.3, 1.5)) sfxSet('ping', .3, 1.5, 1.7);   /* (laser audit) a shield hit = a metal knock */ } catch (e) {} }
  enDraw(); return R.hp; }
// A BOT (12 botHurt)
function enAbsorbBot(B, dmg, kind) { if (!EN.on) return dmg; if (B.en == null) B.en = EN.max; const R = enSplit(B.en, dmg, kind); B.en = R.en; B.enT = BOT.t; B.tagDirty = 1;
  if (R.broke && B.root.visible) { for (let q = 0; q < 10; q++) spark(new THREE.Vector3(B.pos.x, B.pos.y + 1.1, B.pos.z), new THREE.Vector3(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(.2, .35), rand(.08, .14), 8 + (q % 4), [1.4, 2.4, 2.8], { drag: 3 });
    if (B.pos.distanceTo(player.pos) < 30) try { sfxSet('imp_glass', .35, 1.2, 1.4); } catch (e) {} } return R.hp; }
// every frame: her regen + the bots'
function enTick(dt) { if (!EN.on) { if (enEl.style.display !== 'none') enEl.style.display = 'none'; return; } const P = player;
  { const want = selecting || (typeof hpEl !== 'undefined' && hpEl.style.display === 'none') ? 'none' : 'block'; if (enEl.style.display !== want) enEl.style.display = want; }
  if (P.down) { EN.me = EN.max; EN.hitT = -99; } /* she comes back full */
  else if (EN.me < EN.max && clock - EN.hitT > EN.delay) { if (!EN.regenOn) { EN.regenOn = true; try { sfxSet('ui', .22, 1.3, 1.45); } catch (e) {} }
    EN.me = Math.min(EN.max, EN.me + EN.max / EN.regen * dt); if (EN.me >= EN.max) { EN.regenOn = false; try { sfxSet('ping', .25, 1.7, 1.9); } catch (e) {} } }
  for (const B of BOT.list) { if (B.en == null || B.down) { B.en = EN.max; continue; } if (B.en < EN.max && BOT.t - (B.enT || -99) > EN.delay) { const was = Math.floor(B.en * 4); B.en = Math.min(EN.max, B.en + EN.max / EN.regen * dt); if (Math.floor(B.en * 4) !== was) B.tagDirty = 1; } }
  enDraw(); }
// ---- THE HUD (1176, his Halo note: "remove the word SHIELD and the thin bars under the health bar; the shield is a light bluish-white bar drawn OVER the
// health bar, on the same track; it drains first, flashing red / white; it refills only up to the current health level, with a shimmer when it's full"):
// an overlay ON the health window, segment for segment with the chunks (the same flex layout as 04 hpWin). Its length, in chunks, is
// (EN.me / EN.max) x the health mark (EN.cap: SHIELD CAP TO HEALTH, default ON) or x HP.max (OFF). The pool itself (EN.max) is unchanged: only how it is
// drawn. The OVERSHIELD fills the whole track hot gold-white with a moving shimmer. No CSS filter / drop-shadow (iOS).
const enEl = document.createElement('div'); enEl.id = 'shieldbar'; enEl.style.cssText = 'position:absolute;pointer-events:none;display:none;box-sizing:border-box;z-index:2;overflow:visible';
const enWin = document.createElement('div'); enWin.style.cssText = 'position:absolute;inset:0;display:flex;gap:2.5%;padding:0 2.5% 0 2%;box-sizing:border-box;align-items:center'; enEl.appendChild(enWin);
const EN_COOL = 'linear-gradient(180deg,rgba(255,255,255,.97) 0%,rgba(214,240,255,.93) 45%,rgba(140,205,255,.9) 100%)', EN_HOT = 'linear-gradient(100deg,#fff6c8 0%,#ffd040 30%,#ffffff 50%,#ffc020 70%,#fff6c8 100%)';
const EN_CLIP = 'polygon(16% 0,100% 0,84% 100%,0 100%)';
const enSegs = []; for (let i = 0; i < (typeof HP !== 'undefined' ? HP.max : 10); i++) { const d = document.createElement('div'); d.style.cssText = `position:relative;flex:1;height:70%;clip-path:${EN_CLIP}`;
  const f = document.createElement('div'); f.style.cssText = `position:absolute;left:0;top:0;bottom:0;width:0;background:${EN_COOL}`; const g = document.createElement('div'); g.style.cssText = 'position:absolute;top:0;bottom:0;left:0;width:0;opacity:0;background:#ff3a4a';
  d.append(f, g); enWin.appendChild(d); enSegs.push({ d, f, g, k: 0 }); }
const enShine = document.createElement('div'); enShine.style.cssText = 'position:absolute;top:8%;bottom:8%;left:0;width:22%;opacity:0;pointer-events:none;background:linear-gradient(100deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.95) 50%,rgba(255,255,255,0) 100%)'; enEl.appendChild(enShine);
const enFlash = document.createElement('div'); enFlash.style.cssText = 'position:absolute;inset:-6% 0;background:#fff;opacity:0;pointer-events:none'; enEl.appendChild(enFlash);
function enPlace() { if (typeof HUDWIN2 === 'undefined' || !HUDWIN2.health || typeof hudStack === 'undefined') return; const w = HUDWIN2.health;
  Object.assign(enEl.style, { left: w[0] * 100 + '%', top: w[1] * 100 + '%', width: (w[2] - w[0]) * 100 + '%', height: (w[3] - w[1]) * 100 + '%' }); if (enEl.parentNode !== hudStack) hudStack.appendChild(enEl); }
function enSuper() { const P = player; if (typeof PW !== 'undefined' && PW.on && PW.on.shield) return clamp(PW.on.shield.t / (PWD.shield.dur || 8), 0, 1); if (P.spp && P.grace > 0) return clamp(P.grace / ((typeof HURTSND !== 'undefined' ? HURTSND.goAt : 1) + SPP.t), 0, 1); return 0; }
/* the shield's length in chunks (0 .. HP.max) */
function enLen() { const HM = typeof HP !== 'undefined' ? HP.max : 10, hp = clamp(player.hp ?? HM, 0, HM); return clamp(EN.me / EN.max, 0, 1) * (EN.cap ? hp : HM); }
function enDraw() { const sup = enSuper(), L = sup > 0 ? enSegs.length : Math.round(enLen() * 40) / 40, key = (sup > 0 ? 'S' + Math.ceil(sup * 20) : 'N') + L; if (key === EN.shown) return; const wasSup = String(EN.shown).startsWith('S'), was = EN.lastL ?? L; EN.shown = key; EN.lastL = L;
  if (sup > 0 && !wasSup) { EN.shim = { a: enSegs.map((S, i) => S.f.animate([{ backgroundPosition: '0% 0' }, { backgroundPosition: '200% 0' }], { duration: 700, delay: -i * 60, iterations: Infinity })), cancel() { for (const x of this.a) x.cancel(); } }; enFlash.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 300 }); }
  if (sup <= 0 && EN.shim) { EN.shim.cancel(); EN.shim = null; }
  enSegs.forEach((S, i) => { const k = clamp(L - i, 0, 1), k0 = clamp(was - i, 0, 1); S.f.style.width = k * 100 + '%'; S.f.style.background = sup > 0 ? EN_HOT : EN_COOL; S.f.style.backgroundSize = sup > 0 ? '200% 100%' : '';
    if (sup <= 0 && k < k0 - .01) { /* the drained part flashes red / white and fades */ Object.assign(S.g.style, { left: k * 100 + '%', width: (k0 - k) * 100 + '%' });
      S.g.animate([{ opacity: 1, background: '#ffffff' }, { opacity: 1, background: '#ff3a4a', offset: .3 }, { opacity: .9, background: '#ffffff', offset: .55 }, { opacity: 0, background: '#ff3a4a' }], { duration: 380, easing: 'ease-out' }); } });
  /* refilled to the cap: a white shine sweeps across what is lit */
  if (sup <= 0 && L > was && EN.me >= EN.max - 1e-6) { const wPct = Math.max(.1, L / enSegs.length); enShine.animate([{ opacity: 0, left: '-20%' }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0, left: (wPct * 100 - 4) + '%' }], { duration: 520, easing: 'ease-in-out' }); } }
// the break: a white flash, the bar shakes, glass shards fly off it, the glass-zap
function enBreakFx() { try { sfxSet('imp_glass', .55, 1.1, 1.3); if (!sfxSet('imp_metal', .45, .7, .8)) sfxSet('ping', .3, .7, .8); sfxSet('body', .4, .8, .9);   /* (laser audit) the shield breaks: a low metal hit + a thump */ } catch (e) {} haptic(35);
  enFlash.animate([{ opacity: .95 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }); enEl.animate([{ translate: '0 0' }, { translate: '-5px 2px' }, { translate: '4px -2px' }, { translate: '-2px 1px' }, { translate: '0 0' }], { duration: 240 });
  const r = enEl.getBoundingClientRect(); if (!r.width) return; for (let k = 0; k < 9; k++) { const s = document.createElement('div'), sz = 3 + Math.random() * 6, x = r.left + Math.random() * r.width, a = (Math.random() - .5) * Math.PI;
    s.style.cssText = `position:fixed;left:${x}px;top:${r.top + r.height / 2}px;width:${sz}px;height:${sz}px;z-index:21;pointer-events:none;background:${k % 2 ? '#fff' : '#7ff0ff'};clip-path:polygon(50% 0,100% 100%,0 70%)`;
    document.body.appendChild(s); s.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.sin(a) * 50}px,${-Math.cos(a) * 20 + 50}px) rotate(${Math.random() * 400}deg)`, opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2,.6,.6,1)', fill: 'forwards' }).onfinish = () => s.remove(); } }
setTimeout(() => { enPlace(); enDraw(); }, 0);
if (typeof hudArtApply === 'function') hudArtApply = (ha => function () { const r = ha.apply(this, arguments); try { enPlace(); } catch (e) {} return r; })(hudArtApply);
update = (up => function (dt) { const r = up.apply(this, arguments); try { enTick(dt); } catch (e) {} return r; })(update);
// a hero's death drops a HEALTH pickup (versus has few crates): on every phone, from the shatter
netBodyBurst = (nb => function (root, mine) { const r = nb.apply(this, arguments); try { if (EN.on && (NET.vs || BOT.list.length) && Math.random() < EN.hpDrop && root) { const p = root.getWorldPosition(new THREE.Vector3()); lootDrop('health', p); } } catch (e) {} return r; })(netBodyBurst);
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.energy', JSON.stringify({ on: EN.on, max: EN.max, delay: EN.delay, regen: EN.regen, melee: EN.melee, cap: EN.cap })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'SHIELD BAR: ' + (EN.on ? 'ON (regenerating, over the health bar)' : 'OFF'); lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EN.on = !EN.on; EN.me = EN.max; EN.shown = -1; lb(); save(); }); perfRow('PLAYER & MOVES', b);
  if (typeof smNumRow === 'function') { smNumRow('SHIELD AMOUNT', () => EN.max, v => { EN.max = v; EN.me = Math.min(EN.me, v); EN.shown = -1; save(); }, 1, 15, 1, v => v + ' (health 10)', 'santa.enMax');
    smNumRow('SHIELD REGEN DELAY', () => EN.delay, v => { EN.delay = +v.toFixed(1); save(); }, .5, 10, .5, v => v.toFixed(1) + ' s', 'santa.enDelay');
    smNumRow('SHIELD REGEN TIME', () => EN.regen, v => { EN.regen = +v.toFixed(1); save(); }, .5, 8, .5, v => v.toFixed(1) + ' s to full', 'santa.enRegen'); }
  const cp = document.createElement('button'), lcp = () => cp.textContent = 'SHIELD CAP TO HEALTH: ' + (EN.cap ? 'ON (the shield bar refills to the health mark)' : 'OFF (it spans the whole track)'); lcp(); cp.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EN.cap = !EN.cap; EN.shown = -1; lcp(); save(); }); perfRow('PLAYER & MOVES', cp);
  const m = document.createElement('button'), lm = () => m.textContent = 'MELEE BREAKS SHIELD: ' + (EN.melee ? 'ON (a blow drains it + lands in full)' : 'OFF (the shield takes melee too)'); lm(); m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EN.melee = !EN.melee; lm(); save(); }); perfRow('PLAYER & MOVES', m);
  if (window.JAX) window.JAX.energy = window.JAX.shield = { EN, hit: (d, k = 'bullet') => { const P = player; P.hitKind = k; P.hitN = (P.hitN || 0) + 1; P.hitDmg = d; P.netHit = 1; P.grace = 0; }, me: () => ({ en: +EN.me.toFixed(2), hp: player.hp, grace: +(player.grace || 0).toFixed(2) }), over: () => pwOn('shield') }; }, 0);

// ---------------------------------------------------------------- THE HOLD SHIELD (his design, Dec 10). INPUT: the RIGHT stick pressed and HELD STILL (not pulled to shoot, not down to
// charge, not swiped) for SHD.raiseT s = the shield UP (.22 s: a press under 220 ms is still the JUMP tap, 06 onUp, so a tap never raises it and a shield hold never
// ends in a jump); lift = down. Standing or running (the left stick moves her). FIRE / melee / the slam charge / a throw = it DISSIPATES at once (back on the
// next still hold). A still hold beside something to interact with (a world gun LOAD.near, the bike, the jet, a loot crate) stays the INTERACT.
// BLOCKS every projectile + blast hit on her (04 hpTick: before ENERGY / health -- 0 damage, the hit's knockback + a fresh knockdown cancelled); NOT melee
// (hitKind 'melee': bots, versus, the robots' punches) -- melee > shield > guns. ITS OWN METER (SHD.cur of SHD.max; the 12e ENERGY bar is a separate passive
// layer that only sees what the shield lets through): each block drains the hit's damage; at 0 it BREAKS (shards + a glassy crack, SHD.breakCd s before it
// can rise again); SHD.delay s after the last hit it refills at SHD.rate /s (x2 while lowered). LOOK: a hologram SHELL = her own skinned meshes again on the
// same skeleton, pushed out along the normals, one shared additive fresnel + scanline material (cyan -> magenta -> red flicker as it drains); RAISE = a reveal
// sweep from her BACK round to the front (+ a burst off her back) over SHD.inT s, LOWER the reverse; each block = a RIPPLE ring spreading over the shell from
// the hit side (4 slots) + a deflect spark + a 'thwum'. HUD: a thin meter under the health bar. Perf PLAYER & MOVES: HOLD SHIELD, + MAX / REGEN DELAY / REGEN
// RATE / BREAK COOLDOWN.
const SHD = { on: (() => { try { return localStorage.getItem('santa.hshield') !== '0'; } catch (e) { return true; } })(), air: (() => { try { const v = localStorage.getItem('santa.hshieldAir'); return v === 'ON' || v === 'JETS' ? v : 'OFF'; } catch (e) { return 'OFF'; } })(), max: 8, delay: 2, rate: 3, breakCd: 1.5, raiseT: .22, inT: .25, push: .045,
  up: false, k: 0, cur: 8, holdT: 0, lock: false, breakT: 0, hitT: -99, blocks: 0, breaks: 0, shells: [], built: null, mat: null, slot: 0, vel: new THREE.Vector3(), kd0: null, bar: null };
try { const g = k => parseFloat(localStorage.getItem('santa.hshield.' + k)); for (const k of ['max', 'delay', 'rate', 'breakCd']) { const v = g(k); if (v > 0) SHD[k] = v; } SHD.cur = SHD.max; } catch (e) {}
function shdMat() { if (SHD.mat) return SHD.mat; const U = { uT: { value: 0 }, uK: { value: 0 }, uRev: { value: 0 }, uPush: { value: SHD.push }, uCol: { value: new THREE.Color(.35, 1.6, 2.1) },
    uHit: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uHitT: { value: [-9, -9, -9, -9] } };
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uPush; varying vec3 vWP; varying vec3 vWN; varying float vZ;\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  transformed += normalize(objectNormal) * uPush; vZ = transformed.z;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform float uT, uK, uRev; uniform vec3 uCol; uniform vec3 uHit[4]; uniform float uHitT[4]; varying vec3 vWP; varying vec3 vWN; varying float vZ;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float fr = pow(1.0 - abs(dot(normalize(vWN), normalize(cameraPosition - vWP))), 2.2);
      float scan = .5 + .5 * sin(vWP.y * 70.0 - uT * 7.0);
      float ring = 0.0; for (int i = 0; i < 4; i++) { float a = uT - uHitT[i]; if (a > 0.0 && a < .7) { float d = distance(vWP, uHit[i]), r = a * 2.6; ring += exp(-pow((d - r) * 11.0, 2.0)) * (1.0 - a / .7); } }
      float edge = mix(-.45, .55, uRev), vis = 1.0 - smoothstep(edge - .05, edge, vZ), band = exp(-pow((vZ - edge) * 18.0, 2.0)) * step(.001, uRev) * step(uRev, .999);
      gl_FragColor = vec4(uCol * (.04 + fr * 1.0 + scan * .06 + ring * 2.2) * vis * uK + uCol * band * 1.6 * uK, 1.0);`); };
  m.customProgramCacheKey = () => 'hshield1'; m.userData.U = U; SHD.mat = m; return m; }
function shdBuild() { const rc = RECS[charId]; if (!rc || !model) return false; if (SHD.built === rc.scene) return true;
  for (const s of SHD.shells) s.parent && s.parent.remove(s); SHD.shells = []; const mat = shdMat();
  rc.scene.traverse(o => { if (!o.isSkinnedMesh || !o.visible || o.userData.shdShell) return; const s = new THREE.SkinnedMesh(o.geometry, mat); s.bind(o.skeleton, o.bindMatrix); s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale);
    s.frustumCulled = false; s.renderOrder = 8; s.userData.shdShell = true; s.userData.noLook = true; s.visible = false; o.parent.add(s); SHD.shells.push(s); });
  SHD.built = rc.scene; SHD.warm = 2; return true; }   /* warm: shown at uK 0 for two frames = the program compiles now, not mid-fight */
function shdNear() { return !!((typeof LOAD !== 'undefined' && LOAD.near) || (typeof BIKE !== 'undefined' && BIKE.near) || (typeof JETV !== 'undefined' && JETV.near) || (typeof LCR !== 'undefined' && LCR.near)); }
function shdBack(out) { const P = player, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)); (spine2 || model).getWorldPosition(out); return out.addScaledVector(f, -.22); }
function shdBreak() { const P = player; SHD.up = false; SHD.cur = 0; SHD.breakT = SHD.breakCd; SHD.lock = true; SHD.breaks++; SHD.k = 0;
  try { const c = shdBack(new THREE.Vector3()).addScaledVector(new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), .25); for (let q = 0; q < 26; q++) spark(c, new THREE.Vector3(rand(-4, 4), rand(-1, 4), rand(-4, 4)), rand(.35, .6), rand(.08, .16), 8 + Math.floor(rand(0, 4)), [.9, 2, 2.4], { drag: 2 });
    sfxSet('imp_glass', .7, .85, 1); sfxSet('imp_glass', .4, 1.4, 1.6); haptic(30); } catch (e) {} }
/* (04 hpTick) a hit on her this frame: the shield takes it (true) or not */
/* (his, on 1491: 'when I got hit I still did a reaction') shWouldBlock: the same rule, asked by every hit reaction BEFORE the damage step (12b pfbHurt: the grunt /
   red vignette / arc / shake; 08 animate: the hithead flinch). Blocks from the moment it is UP (was: from half-revealed, ~.35 s after the press) */
function shWouldBlock(P) { return SHD.on && SHD.up && SHD.cur > 0 && P.hitKind !== 'melee'; }
function shBlock(P) { if (!shWouldBlock(P)) return false; const dmg = Math.max(1, P.hitDmg || 1);
  const kick = new THREE.Vector3().subVectors(P.vel, SHD.vel); P.vel.copy(SHD.vel); if (P.kd && P.kd !== SHD.kd0) P.kd = null; P.hitT = 0; P.blastT = 0; P.shBlockedN = P.hitN || 0; if (typeof shake !== 'undefined') shake = Math.min(shake, SHD.shake0 + .02); SHK.t = Math.min(SHK.t, .1);   /* no flinch / blast state / shake from it */   /* its knockback + a fresh knockdown, cancelled */
  const from = kick.lengthSq() > .01 ? kick.normalize().negate() : new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize();
  const at = new THREE.Vector3(P.pos.x, P.pos.y + 1.1, P.pos.z).addScaledVector(from, .35); const U = SHD.mat && SHD.mat.userData.U;
  if (U) { const i = SHD.slot++ % 4; U.uHit.value[i].copy(at); U.uHitT.value[i] = U.uT.value; }
  try { for (let q = 0; q < 8; q++) spark(at, from.clone().multiplyScalar(rand(3, 6)).add(new THREE.Vector3(rand(-2, 2), rand(0, 3), rand(-2, 2))), rand(.15, .3), rand(.05, .1), 8, [.8, 1.9, 2.4], { drag: 3 }); sfxSet('imp_metal', .38, .5, .58); haptic(12); } catch (e) {}
  SHD.cur -= dmg; SHD.hitT = clock; SHD.blocks++; if (SHD.cur <= 0) shdBreak(); return true; }
function shPre() { const P = player; SHD.vel.copy(P.vel); SHD.kd0 = P.kd; SHD.shake0 = typeof shake !== 'undefined' ? shake : 0; }   /* (10 update, at its top) her velocity before anything hits her this frame */
function shTick(dt) { const P = player, R = pads.R; if (!SHD.on || selecting || !model) { SHD.up = false; SHD.k = 0; for (const s of SHD.shells) s.visible = false; shdBar(); return; }
  shdBuild(); SHD.breakT = Math.max(0, SHD.breakT - dt);
  const busy = input.firing || input.aiming || !!P.mel || (P.swingT < .3) || (typeof RKT !== 'undefined' && RKT.c > 0) || (typeof QN !== 'undefined' && QN.held) || P.throwT < .3 || P.kd || P.down;
  const still = R.id !== null && (R.max || 0) < .3 && Math.hypot(R.x, R.y) < .2;   /* (06: past .25 the classic stick already aims) */
  if (R.id === null) SHD.lock = SHD.breakT > 0; if (busy && SHD.up) { SHD.up = false; SHD.lock = true; try { sfxSet('whoosh', .2, 1.6, 1.8); } catch (e) {} }   /* fire / melee / charge / throw: it dissipates */
  /* (his, Dec 10: 'you shouldn't be able to use your shield in the air -- otherwise you're just flying around always using shield ... not sold either way')
     SHIELD IN AIR (perf CONTROLS): OFF (default) = never while airborne (a still thumb in the air does what it did before the shield); JETS OFF = plain jumps /
     falls yes, never while the jetpack thrusts / hovers or the jet feet hover; ON = anywhere. Raised on the ground and then airborne = it drops. */
  const airOK = P.grounded || SHD.air === 'ON' || (SHD.air === 'JETS' && !(typeof JET !== 'undefined' && JET.on) && !P.jetHov && !P.hoverOn);
  if (!airOK && SHD.up) SHD.up = false;
  const mv = typeof FSPR !== 'undefined' && FSPR.mode === 'HOLD' && P.grounded && !P.sk && Math.hypot(input.move.x, input.move.y) > SPRINT.move;   /* (Dec 14, 07b SPRINT: HOLD) moving on the still hold = the SPRINT; the shield is the standing hold */
  if (mv && SHD.up && still) SHD.up = false;
  SHD.holdT = still && !busy && airOK && !mv && !P.sk /* (1629) on blades that hold is the SPRINT SKATE */ && !shdNear() && !SHD.lock && SHD.breakT <= 0 && SHD.cur > .5 ? SHD.holdT + dt : 0;
  if (!SHD.up && SHD.holdT >= SHD.raiseT) { SHD.up = true; try { const b = shdBack(new THREE.Vector3()); for (let q = 0; q < 14; q++) spark(b, new THREE.Vector3(rand(-1.5, 1.5) - Math.sin(P.yaw) * 2, rand(.5, 3), rand(-1.5, 1.5) - Math.cos(P.yaw) * 2), rand(.3, .5), rand(.05, .1), 8, [.7, 1.9, 2.4], { drag: 2 }); sfxSet('whoosh', .3, 1.4, 1.55); } catch (e) {} }   /* (laser audit) raising the shield: a soft whoosh, not a laser */
  if (SHD.up && (R.id === null || !still)) SHD.up = false;
  // the meter: refills SHD.delay s after the last hit (x2 while lowered)
  if (clock - SHD.hitT > SHD.delay && SHD.breakT <= 0) SHD.cur = Math.min(SHD.max, SHD.cur + SHD.rate * (SHD.up ? 1 : 2) * dt);
  SHD.k = clamp(SHD.k + (SHD.up ? 1 : -1) * dt / SHD.inT, 0, 1);
  const U = SHD.mat && SHD.mat.userData.U, show = SHD.k > .001 || SHD.warm > 0; if (SHD.warm > 0) SHD.warm--;
  for (const s of SHD.shells) s.visible = show;
  if (U) { U.uT.value = clock; U.uRev.value = SHD.k; const f = SHD.cur / SHD.max, fl = f < .2 ? (.6 + .4 * Math.sin(clock * 40)) : 1;
    if (f > .45) U.uCol.value.setRGB(.35 + (1 - f) * 2, 1.6 - (1 - f) * 1.6, 2.1); else U.uCol.value.setRGB(1.9 * fl, (.25 + f) * .5 * fl, (f > .2 ? 1.6 : .3) * fl);
    U.uK.value = SHD.warm > 0 && SHD.k < .001 ? 0 : Math.min(1, SHD.k * 1.4) * (.55 + .45 * Math.sin(clock * 5) * .3 + .45); }
  shdBar(); }
function shdBar() { if (!SHD.bar) { const b = document.createElement('div'); b.id = 'hshieldbar'; b.style.cssText = 'position:fixed;height:4px;border-radius:2px;background:rgba(0,0,0,.45);z-index:6;pointer-events:none;overflow:hidden;display:none';
    b.innerHTML = '<i style="display:block;height:100%;width:100%;background:#7ff4ff;transform-origin:0 50%"></i>'; document.body.appendChild(b); SHD.bar = b; }
  const show = SHD.on && !selecting && (SHD.up || SHD.cur < SHD.max - .01 || SHD.breakT > 0); SHD.bar.style.display = show ? 'block' : 'none'; if (!show) return;
  const h = document.getElementById('hp'); if (h) { const r = h.getBoundingClientRect(); SHD.bar.style.left = r.left + 'px'; SHD.bar.style.top = (r.bottom + 4) + 'px'; SHD.bar.style.width = Math.max(60, r.width) + 'px'; }
  const f = SHD.cur / SHD.max, i = SHD.bar.firstChild; i.style.transform = 'scaleX(' + f.toFixed(3) + ')'; i.style.background = SHD.breakT > 0 ? '#ff3a4a' : f > .45 ? '#7ff4ff' : f > .2 ? '#ff4ad8' : '#ff3a4a'; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HOLD SHIELD: ' + (SHD.on ? 'ON (right stick held still)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHD.on = !SHD.on; try { localStorage.setItem('santa.hshield', SHD.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') for (const [k, lbl, st, lo, hi] of [['max', 'HOLD SHIELD MAX (damage it takes)', 1, 2, 30], ['delay', 'HOLD SHIELD REGEN DELAY (s)', .25, .25, 8], ['rate', 'HOLD SHIELD REGEN RATE (/s)', .5, .5, 15], ['breakCd', 'HOLD SHIELD BREAK COOLDOWN (s)', .25, .25, 6]])
    perfStep(lbl, () => SHD[k], v => { SHD[k] = v; if (k === 'max') SHD.cur = Math.min(SHD.cur, v); try { localStorage.setItem('santa.hshield.' + k, v); } catch (e) {} }, st, lo, hi, v => (+v).toFixed(2).replace(/\.?0+$/, ''));
  { const c = document.createElement('button'), lc = () => c.textContent = 'SHIELD IN AIR: ' + (SHD.air === 'OFF' ? 'OFF (ground only)' : SHD.air === 'JETS' ? 'JETS OFF (jumps / falls yes, never on the jets)' : 'ON (anywhere)'); lc();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHD.air = SHD.air === 'OFF' ? 'JETS' : SHD.air === 'JETS' ? 'ON' : 'OFF'; try { localStorage.setItem('santa.hshieldAir', SHD.air); } catch (er) {} lc(); }); perfRow('CONTROLS', c); }
  if (window.JAX) window.JAX.hshield = { SHD, block: shBlock }; }, 0);

// (his, on 1491: 'she should have a specific pose ... if she's just stationary ... like she's using the force') THE SHIELD POSE: shield up + standing still (under
// SHP.still m/s on the ground) = an arm + chest layer over her idle, blended in / out over ~.2 s: the OFF (left) hand pushed out in front of her chest, fingers
// UP (the palm toward her facing -- 'holding back a force'), fingers a little spread; the gun arm drawn back and low; the chest leaned a touch forward.
// Targets well out from the torso (the arm-clearance rule). Bone-name based (wrBones + the hand's finger roots): every hero. Moving = her run, as before.
// Perf PLAYER & MOVES: SHIELD POSE ON / OFF.
const SHP = { on: (() => { try { return localStorage.getItem('santa.shpose') !== '0'; } catch (e) { return true; } })(), k: 0, still: .6, rate: 11, push: .5, lean: .12, spread: .14 };
const _shA = new THREE.Vector3(), _shB = new THREE.Vector3(), _shF = new THREE.Vector3(), _shR = new THREE.Vector3(), _shU = new THREE.Vector3(0, 1, 0), _shQ = new THREE.Quaternion();
function shFingers(rc) { if (rc.shFg !== undefined) return rc.shFg; const F = []; rc.scene.traverse(o => { if (o.isBone && /LeftHand(Index|Middle|Ring|Pinky)1$/.test(o.name)) F.push(o); }); rc.shFg = F; return F; }
function shPose(dt) { const P = player, B = typeof wrBones === 'function' && wrBones(); if (!B || !model) return;
  const want = SHP.on && SHD.on && SHD.up && P.grounded && Math.hypot(P.vel.x, P.vel.z) < SHP.still && !P.kd ? 1 : 0; SHP.k = damp(SHP.k, want, SHP.rate, dt); if (SHP.k < .003) { SHP.k = 0; return; }
  const k = SHP.k * SHP.k * (3 - 2 * SHP.k), yaw = P.visYaw ?? P.yaw; _shF.set(Math.sin(yaw), 0, Math.cos(yaw)); _shR.set(-_shF.z, 0, _shF.x); model.updateMatrixWorld(true);
  const ch = (spine2 || B.Hips).getWorldPosition(_shA);
  if (spine2) { _shQ.setFromAxisAngle(_shR, -SHP.lean * k); stabRot(spine2, _shQ); }   /* braced: the chest a touch forward */
  // the OFF hand: out in front of the chest, a little to her left, fingers up
  _shB.copy(ch).addScaledVector(_shF, SHP.push).addScaledVector(_shR, -.12).addScaledVector(_shU, .02); const pole = new THREE.Vector3().copy(_shR).multiplyScalar(-.7).addScaledVector(_shU, -.6);
  wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, _shB, pole, k);
  { const rc = RECS[charId], F = rc ? shFingers(rc) : []; const mid = F.find(b => /Middle1$/.test(b.name)) || F[0];
    if (mid) { const up = new THREE.Vector3().copy(_shU).addScaledVector(_shF, .25).normalize(); wrAim(B.LeftHand, mid, up, k); }   /* fingers UP: the palm faces forward */
    F.forEach((b, i) => { const s = (i - 1.5) * SHP.spread * k; if (Math.abs(s) > 1e-4) { _shQ.setFromAxisAngle(_shF, s); stabRot(b, _shQ); } }); }   /* spread */
  // the GUN arm: drawn back + low, clear of her side
  _shB.copy(B.Hips.getWorldPosition(new THREE.Vector3())).addScaledVector(_shR, .3).addScaledVector(_shF, -.12).addScaledVector(_shU, .05);
  wrLimb(B.RightArm, B.RightForeArm, B.RightHand, _shB, new THREE.Vector3().copy(_shR).multiplyScalar(.5).addScaledVector(_shF, -.6), k * .8); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SHIELD POSE: ' + (SHP.on ? 'ON (standing: a force-push hold)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHP.on = !SHP.on; try { localStorage.setItem('santa.shpose', SHP.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  /* the DEBUG CHIP: the shield's state, so it can be read on the phone */
  if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { const st = !SHD.on ? '' : 'SHD ' + (SHD.breakT > 0 ? 'BROKEN ' + SHD.breakT.toFixed(1) + 's' : SHD.up ? 'UP' : SHD.holdT > 0 ? 'RAISING' : 'down') + ' ' + Math.round(SHD.cur / SHD.max * 100) + '% b' + SHD.blocks;
    return fc.call(this, fps, worst, st ? (more ? more + ' · ' : '') + st : more); })(fpsChip);
  if (window.JAX) window.JAX.shpose = SHP; }, 0);
