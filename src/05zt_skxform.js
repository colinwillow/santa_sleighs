// ---------------------------------------------------------------- SKATES TRANSFORM (Colin, Dec 12: "when you put the rollerblades on and off I want them to fold out and
// fold in rather than just popping on and off, and the character popping to new positions. Maybe she subtly jets up for a second -- just a few feet off the ground --
// the blades roll and fold out and transform onto her feet, then she lands; vice versa for taking them off"). Watches the skates toggle (arena BLADES.want, city CSK.on);
// on a change, from the ground: a JET HOP (SKXF.hopV: ~.9 m, her jet-feet kick lit), the fold itself slowed to SKXF.foldT so the plate / trucks / wheels (05z SKFD: unlatch,
// swing down, turn into line, spin up) transform mid-air, a whirr + clicks, and a SOFT LANDING (on skates: the big-land crouch, shallow: SKXF.landDepth). Input stays hers
// (the hop only sets her rise). Its own part so the blades file stays the blades worker's. Perf PLAYER & MOVES: SKATES TRANSFORM: FOLD (default) / POP (santa.skxform).
var SKXF = { mode: (() => { try { return localStorage.getItem('santa.skxform') || 'FOLD'; } catch (e) { return 'FOLD'; } })(), hopV: 7, foldT: .55, landDepth: .45, last: null, cur: null, n: 0, dbg: {} };
function skxfWant() { if (typeof ARN !== 'undefined' && ARN && ARN.on) return typeof BLADES !== 'undefined' && !!BLADES.want; return typeof CSK !== 'undefined' && !!CSK.on; }
function skxfTick(dt) { const P = typeof player !== 'undefined' ? player : null; if (!P || typeof selecting === 'undefined' || selecting || !model) { SKXF.last = null; return; }
  const want = skxfWant(); if (SKXF.last === null) { SKXF.last = want; return; }
  if (want !== SKXF.last) { SKXF.last = want; if (SKXF.mode !== 'POP') skxfStart(P, want, SKXF.mode === 'FOLD'); }
  const C = SKXF.cur; if (!C) return; C.t += dt;
  if (C.t > .12 && !C.clk) { C.clk = 1; try { sfxSet('ping', .22, 1.9, 2.1); } catch (e) {} }   /* the latch */
  if (C.t > .32 && !C.clk2) { C.clk2 = 1; try { sfxSet('imp_knock', .26, 1.5, 1.7); } catch (e) {} }   /* the trucks lock */
  const gnd = P.sk ? !!P.sk.gnd : !!P.grounded; if (C.t > .15 && gnd && !C.landed) { C.landed = 1; if (P.sk && typeof skBigLand === 'function' && skBigLand(P, 0) && typeof SKBL !== 'undefined' && SKBL.cur) SKBL.cur.dep = SKXF.landDepth;   /* the soft skate crouch */
    try { sfxSet('land', .18, 1.1, 1.25); } catch (e) {} }
  if (C.t > 1.6 || C.landed) { if (typeof BLADES !== 'undefined' && C.foldT0 != null) BLADES.foldT = C.foldT0; SKXF.dbg = { on: C.on, t: +C.t.toFixed(2), landed: !!C.landed, apex: +(C.apex || 0).toFixed(2) }; SKXF.cur = null; return; }
  C.apex = Math.max(C.apex || 0, P.pos.y - C.y0); }
function skxfStart(P, on, hop = true) { const gnd = P.sk ? !!P.sk.gnd : !!P.grounded; if (!gnd || P.kd) return;   /* only from the ground (in the air the fold plays as before) */
  const C = SKXF.cur = { on, t: 0, y0: P.pos.y, foldT0: typeof BLADES !== 'undefined' ? BLADES.foldT : null }; SKXF.n++; if (typeof BLADES !== 'undefined') BLADES.foldT = SKXF.foldT;
  if (!hop) { C.landed = 1; return; }   /* GROUND: the fold plays under her feet (05z SKFD), her soles rise with the wheels (10: the lift x the fold) -- no hop, no landing */
  if (P.sk) { P.sk.v.y = SKXF.hopV; P.sk.gnd = false; P.sk.air = 0; P.pos.y += .03; } else { P.vel.y = SKXF.hopV; P.grounded = false; P.air = Math.max(P.air || 0, .1); P.jumps = Math.max(P.jumps || 0, 1); }
  P.bootKick = Math.max(P.bootKick || 0, .45);   /* her jet-feet flame for the lift */
  try { sfxSet('whoosh', .28, 1.5, 1.7); } catch (e) {} }
/* (2181) THE SWAP GLIDE (Colin: 'no sink, no pop'): putting the skates on / off ON THE GROUND changes her drawn height by the blades' lift (shoes -> wheels) and the
   skate physics takes her over a frame late (a 1-frame fall: 12 cm into the floor, then a 25 cm pop back). While a swap plays on the ground her DRAWN height
   (root over her collider) eases to the new one from the floor she stood on -- never below it; the collider stays exact. Perf: SKATES SWAP GLIDE ON / OFF. */
var SKSG = { on: (() => { try { return localStorage.getItem('santa.skswapg') !== 'OFF'; } catch (e) { return true; } })(), rate: 12, hold: .45, t: 0, base: null, e: null, had: null, dbg: {} };
function skSwapGlide(dt) { const P = player, G = SKSG; if (!G.on || !model || !root || selecting) { G.base = null; return; }
  const has = !!P.sk, k = typeof SKFD !== 'undefined' ? SKFD.k : 0; if (G.had !== null && has !== G.had) G.t = G.hold; G.had = has; if (k > 0 && k < 1) G.t = Math.max(G.t, .1); G.t = Math.max(0, G.t - dt);
  const hop = SKXF.cur && SKXF.mode === 'FOLD', gnd = has ? !!(P.sk.gnd) || Math.abs(P.vel.y) < 3 : P.grounded, off = root.position.y - P.pos.y;
  if (G.t <= 0 || hop || !gnd || P.kd || (G.base !== null && Math.abs(P.pos.y - G.base) > .3)) { G.base = null; G.e = off; return; }
  if (G.base === null) { G.base = P.pos.y; if (G.e === null) G.e = off; }
  G.e += (off - G.e) * (1 - Math.exp(-G.rate * dt)); const y = Math.max(G.base, P.pos.y) + G.e; G.dbg = { off: +off.toFixed(3), e: +G.e.toFixed(3), y: +y.toFixed(3) };
  if (Math.abs(y - root.position.y) > 1e-4) { root.position.y = y; root.updateMatrixWorld(true); } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATES SWAP GLIDE: ' + (SKSG.on ? 'ON (her height eases shoe <-> blade, no sink / pop)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKSG.on = !SKSG.on; try { localStorage.setItem('santa.skswapg', SKSG.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); if (window.JAX) window.JAX.sksg = SKSG; }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATES TRANSFORM: ' + (SKXF.mode === 'FOLD' ? 'FOLD (a jet hop: the blades unfold / fold mid-air, a soft landing)' : SKXF.mode === 'GROUND' ? 'GROUND (no hop: they fold on / off under her feet)' : 'POP (the old instant swap)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKXF.mode = SKXF.mode === 'FOLD' ? 'GROUND' : SKXF.mode === 'GROUND' ? 'POP' : 'FOLD'; try { localStorage.setItem('santa.skxform', SKXF.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.skx = SKXF; }, 0);
// ---------------------------------------------------------------- SEAMLESS LAND ROLL (Colin, Dec 12, on 1795's AIR LAND ROLL: "it cuts to the canned roll clip from wherever she was --
// put her into the TUCK and roll her procedurally, so she rolls and then pops out and goes to her feet"). LAND ROLL: TUCK (default): a flip that lands NOT upright keeps
// going ON THE GROUND -- the same flip (P.aflip: about her live hips, the tuck pose), its own direction (never reversed), at its own spin damped toward LROLL.minW, until
// the NEXT upright, then the flip's own release (flipOutT) blends her out to her feet / the skate stance; meanwhile the roll's travel (P.rollT along her motion, her
// momentum carried) moves her. On skates her air body (S.bq) is read as that flip (its tilt off upright about her right = a front / back flip, about her forward = a side
// roll; the spin's sense from the last air frame's turn) and the blades' tilt is let go. CLIP = 1795 (the canned roll). Perf LAND ROLL: TUCK / CLIP (santa.landroll).
var LROLL = { mode: (() => { try { return localStorage.getItem('santa.landroll') || 'TUCK'; } catch (e) { return 'TUCK'; } })(), minW: 9, damp: 1.2, minV: 2.5, vDamp: .8, n: 0, dbg: {} };
function lrollTuck(P, v, F) { if (!F) return false; const T = 6.2832, sg = Math.sign(F.w || 1); F.groll = 1; F.gw = Math.max(LROLL.minW, Math.abs(F.w || 0)); F.tgt = (sg > 0 ? Math.ceil(F.th / T + 1e-3) : Math.floor(F.th / T - 1e-3)) * T;
  P.lrDrop = 0; F.fast = 0; F.settle = 0; F.finish = 0; F.roll = 0; P.aflip = F; if (typeof landRoll === 'function') { const keep = F; landRoll(P, v); P.aflip = keep; } { const h = Math.hypot(v.x, v.z), d = P.rollDir, sp = Math.max(LROLL.minV, h); F.gv = new THREE.Vector3(d.x * sp, 0, d.z * sp); } LROLL.n++; LROLL.dbg = { th0: +F.th.toFixed(2), tgt: +F.tgt.toFixed(2), w: +F.gw.toFixed(1), ax: F.ax }; return true; }
/* the flip's ground leg (09 flipStep calls it first): true = handled this frame */
function lrollStep(P, F, dt) { if (!F || !F.groll) return false; const sg = Math.sign(F.w || 1); F.gw = Math.max(LROLL.minW, F.gw * Math.exp(-LROLL.damp * dt)); if (F.gv) F.gv.multiplyScalar(Math.exp(-LROLL.vDamp * dt)); P.rollT = Math.max(P.rollT, .05); const dd = F.tgt - F.th, st = Math.min(Math.abs(dd), F.gw * dt); F.th += sg * st;
  if (Math.abs(F.tgt - F.th) < .005) { F.th = F.tgt; P.aflip = null; P.flipT = 9; P.flipOutT = typeof AFLIP !== 'undefined' ? AFLIP.outT : .2; P.rollT = 0; /* (no canned roll clip after: her feet, her speed kept) */ } return true; }
/* on skates: her air body (S.bq) as that flip -- the tilt of her up off the world's, in her own yawed frame */
function lrollFromBq(P, S) { if (!S.bq) return null; const q = S.bq, yaw = P.yaw, iy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw), loc = iy.clone().multiply(q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(loc);
  const ax = Math.abs(up.z) >= Math.abs(up.x) ? 'x' : 'z', th = ax === 'x' ? Math.atan2(up.z, up.y) : -Math.atan2(up.x, up.y);
  let w = 0; if (S.lrPrev) { const pl = iy.clone().multiply(S.lrPrev), pu = new THREE.Vector3(0, 1, 0).applyQuaternion(pl), th0 = ax === 'x' ? Math.atan2(pu.z, pu.y) : -Math.atan2(pu.x, pu.y); w = Math.atan2(Math.sin(th - th0), Math.cos(th - th0)) / Math.max(1e-3, S.lrDt || 1 / 60); }
  if (Math.abs(w) < 1 && S.djAx && S.djT > 0) w = (ax === 'x' ? Math.sign(S.djAx.x || 1) : -Math.sign(S.djAx.z || 1)) * 2 * Math.PI / Math.max(.2, S.djRate || .6);   /* (a dodge / double-jump flip in progress: its own sense) */
  if (Math.abs(w) < 1) w = (th >= 0 ? 1 : -1) * LROLL.minW;   /* (no turn read: the shorter way round, forward of where she is) */
  if (typeof RIDE !== 'undefined' && RIDE.tq) { RIDE.tq.identity(); if (typeof rideTilt === 'function') rideTilt(null, 1); } /* the blades' tilt let go: the flip turns her now */
  return { th, w, ax, t0: typeof clock !== 'undefined' ? clock : 0, dur: 9 }; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LAND ROLL: ' + (LROLL.mode === 'TUCK' ? 'TUCK (the flip rolls on along the ground, then to her feet)' : 'CLIP (1795: the canned roll)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LROLL.mode = LROLL.mode === 'TUCK' ? 'CLIP' : 'TUCK'; try { localStorage.setItem('santa.landroll', LROLL.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.lroll = LROLL; }, 0);
/* the roll's floor contact: on the ground the flip turns her about the hips at their AIR height (~.8 m) -- her tucked ball's lowest point floats ~.25 m up
   head-down. So while she rolls the body is let down until its lowest bone (less LROLL.skin, flesh round the bones) is on the floor, never below it; the
   drop eases in at the touch (LROLL.inRate) and out over the last LROLL.outRad of the turn, so the release onto her feet starts from her normal height */
LROLL.skin = .01; LROLL.samples = 700; LROLL.inRate = 22; LROLL.outRate = 9;
function lrollFloor(P, model, rc, dt) { const F = P.aflip, on = !!(F && F.groll); let want = 0; if (!rc && typeof RECS !== 'undefined' && typeof charId !== 'undefined') rc = RECS[charId];
  if (!on && !(P.lrDrop > .002)) { P.lrDrop = 0; return 0; }
  if (rc && rc.scene) { if (!rc._lrS) { rc._lrS = []; let n = 0; rc.scene.traverse(o => { if (o.isSkinnedMesh && !o.userData.xray) n += o.geometry.attributes.position.count; }); const st = Math.max(1, Math.ceil(n / LROLL.samples));
      rc.scene.traverse(o => { if (!o.isSkinnedMesh || o.userData.xray) return; const c = o.geometry.attributes.position.count; for (let i = 0; i < c; i += st) rc._lrS.push(o, i); }); }   /* her skin, sampled (~LROLL.samples points): the head's top is ~.25 m past the head bone */
    model.updateMatrixWorld(true); if (!rc._lrK) { rc._lrK = new Set(); for (let i = 0; i < rc._lrS.length; i += 2) rc._lrK.add(rc._lrS[i].skeleton); } for (const k of rc._lrK) k.update(); /* (this frame's bones, not the last render's) */ let lo = 1e9; const v = _lrV, L = rc._lrS; for (let i = 0; i < L.length; i += 2) { const o = L[i]; if (!o.visible) continue; o.getVertexPosition(L[i + 1], v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) lo = v.y; }
    want = Math.max(0, lo - LROLL.skin - P.pos.y);   /* (measured before this frame's drop is applied) */
  }
  if (on) P.lrDrop = (P.lrDrop || 0) + (want - (P.lrDrop || 0)) * Math.min(1, LROLL.inRate * dt);
  else P.lrDrop = Math.min(P.lrDrop * Math.exp(-LROLL.outRate * dt), want);   /* (after the release: up as her legs open, never her feet through the floor) */ LROLL.dbg.drop = +P.lrDrop.toFixed(3); return P.lrDrop; }
var _lrV = new THREE.Vector3();
