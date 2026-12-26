// MILK HEALS AND MAKES DRUNK (Colin, Dec 26: "you can drink milk and it increases your health, but at the same time it gets you drunk ... if you do like 3 of them the controls start to get a little wonky, and your vision starts to blur a little bit").
// Belongs to milk.js, which has his hand and his bottles; this is the swig, what it does to him, and how one sees that he can hardly take any more (health itself: hurt.js).
//   const G = await swigs({ ... });  G.want()  G.on  G.shows = the bottle is in his hand  G.pose(dt) in his pose, G.step(dt) every frame  G.level = swigs of the last 20 s  G.wild() = this blow is a stumble, so much harder
// Button beside the grenade, key M, RB on a pad. Reduced motion (the phone's own setting): no blur, no double picture, no swaying picture.
import * as T from 'three';
import { glass, thumb, ICON } from '../glass.js';
import { addSounds, say } from '../sound.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { flask } from '../../pieces/corner/santa/milk/index.js';
// seconds of the swig: belt = his hand is there, grab, lips = the bottle is at his mouth, gulp = swallowed (that heals), off = it leaves his mouth, toss = he lets the empty one go, end. clip: from, to = the part of the long swig (milk/swig.json) that is played at his lips; wait: a tap that comes too early is kept so long
export const SIP = { belt: .12, grab: .15, lips: .34, gulp: .50, off: .53, toss: .60, end: .76, clip: [1.3, 2.9], wait: .5, tilt: .2 };
// how drunk by the swigs of the last `within` seconds, [2, 3, 4, 5 and more]. last: seconds; sway: the picture (CAM.swim); blur: the double picture; drift: degrees his way wanders to one side and back; late: how quickly his steps follow the thumb (1/s); hic: seconds between two hiccups
export const DRUNK = { within: 20, last: [5, 8, 12, 15], sway: [.35, .6, .9, 1], blur: [0, .45, .75, .95], drift: [0, 13, 20, 24], late: [0, 8, 6, 5], hic: [3.4, 3, 2.4, 2], turn: 3.6, up: 1.1, down: 2.5, swell: 3.2,
  // wild: from the fourth on some of his blows are a stumble: chance, how much harder, seconds between two, how long he hangs in it
  wild: { chance: .35, by: 1.7, gap: 2.5, long: .55 } };
// the double picture: how far apart (part of the picture's width), how soft
export const BLUR = { apart: .017, soft: .0022, most: .8 };
// he can take one more bite: bent, head down, heavy breath; run: how much of it while he runs; edge: the rim of the picture gets darker
const LOW = { bend: .10, head: .12, breath: .035, hz: .42, run: .4, edge: .62, pulse: .10 };
ICON.swig ||= `<g transform="translate(-1.500 -2) rotate(-128 17 15)">${ICON.bottle.replace(/ transform="[^"]*"/, '')}</g><path fill="#fff" d="M4.600 24.500 Q7.200 28.200 4.600 29.600 Q2 28.200 4.600 24.500 Z M9.200 26.500 Q11 29.300 9.200 30.500 Q7.400 29.300 9.200 26.500 Z"/>`;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), c01 = x => Math.max(0, Math.min(1, x)), sm = (x, a, b) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const swap = n => n.replace(/Left|Right/, x => x === 'Left' ? 'Right' : 'Left'), flip = q => [q[0], -q[1], -q[2], q[3]];
export async function swigs({ S, H, r, cam, own, other, left, belt, side, may, loose, fly }) {
  const { P, I, M, B } = H, J = await (await fetch(new URL(`../../pieces/corner/santa/milk/${B.W.own || ''}swig.json`, import.meta.url))).json(), a = new T.Quaternion(), b = new T.Quaternion(), q = new T.Quaternion(), hq = new T.Quaternion(), bend = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), still = matchMedia('(prefers-reduced-motion: reduce)');
  // the clip for either hand, without the fingers (they close round the glass by themselves) and without the shoulders
  const set = other => J.bones.map((n, i) => ({ i, o: B.bones[other ? swap(n) : n], n })).filter(x => x.o && /(Head|Neck|Hand|ForeArm|[tT]Arm)$/.test(x.n)), arm = { Right: set(false), Left: set(true) };
  addSounds('swig', { one: { sw_gulp: ['hm_gulp_1', 'hm_gulp_2'], sw_hic: ['cl_hic_1', 'cl_hic_2', 'cl_hic_3'], sw_clink: ['ms_clink_1', 'ms_clink_2', 'ms_clink_3'], sw_break: 'ms_glassfall' } });
  const HU = () => window.ARM?.HU || null;
  // --- his bottles: the two at his belt (life.js). One without a belt (the elf) has two that come back just as slowly
  const stock = H.life ? null : [0, 0], full = () => H.life ? H.life.full : stock.filter(x => x <= 0).length, soon = () => H.life ? H.life.soon : 1 - Math.min(...stock) / 9, take = () => { if (H.life) return H.life.bottle(); const i = stock.findIndex(x => x <= 0); if (i < 0) return false; stock[i] = 9; return true; };
  const B1 = glass({ size: 42, icon: 'swig', label: 'milk' }); thumb(B1.el, [30, 50], 71); B1.show(false); let shown = false;
  B1.el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); want(); }); addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) want(); });
  let t = -1, asked = 0, sd = 'Right', held = false, w = 1, h0 = 0, drunkT = 0, len = 1, level = 0, amp = 0, clock = 0, hicT = 0, hop = 0, lurch = 0, sinceWild = 9, swam = false, low = 0, breath = 0; const sips = [];
  function want() { if (!shown) return false; asked = SIP.wait; return true; }
  function begin() { if (!take()) { asked = 0; B1.pop(1.08); return; } asked = 0; t = 0; sd = side(); held = false; h0 = HU()?.harm || 0; B1.pop(); H.life && (H.life.drinks = true); }
  function end() { t = -1; held = false; if (H.life) H.life.drinks = false; }
  function gulped() { say(null, 'sw_gulp', .95); HU()?.heal?.(); const now = clock; while (sips.length && now - sips[0] > DRUNK.within) sips.shift(); sips.push(now); level = sips.length; if (level < 2) return; const i = Math.min(level, 5) - 2; drunkT = len = Math.max(drunkT, DRUNK.last[i]); hicT = Math.min(hicT > 0 ? hicT : 9, .9); if (i > 0) M.D.tipsy?.(DRUNK.last[i]); }
  // --- a bottle that has left his hand: the empty one he throws away, or the full one that was knocked out of it
  const lost = [0, 1].map(() => { const F = flask(B), g = F.bottle; g.visible = false; S.scene.add(g); return { g, top: F.top, v: V(), w: V(), t: 9, breaks: false, down: false }; }), m = V(), UP = V(0, 1, 0);
  function drop(hit) { const src = sd === 'Right' ? own.bottle : other.bottle, o = lost.reduce((x, y) => y.t > x.t ? y : x), s = sd === 'Right' ? -1 : 1, c = Math.cos(P.yaw), n = Math.sin(P.yaw); src.updateWorldMatrix(true, false); src.matrixWorld.decompose(o.g.position, o.g.quaternion, o.g.scale); o.g.visible = true; o.t = 0; o.breaks = hit; o.down = false; const out = hit ? 1.6 : 1.9, back = hit ? .8 : -1.5; o.v.set(c * s * out + n * back, hit ? 3.4 : 2.7, -n * s * out + c * back).addScaledVector(P.vel, .5); o.w.set(5, 2 * s, 7 * s); held = false; if (hit) say(null, 'sw_clink', .9, .8); }
  function falls(dt) { for (const o of lost) { if (!o.g.visible) continue; o.t += dt; if (o.down) { const k = 1 - sm(o.t, 3.4, 3.9); o.g.scale.setScalar(Math.max(1e-4, k)); if (k <= 0) o.g.visible = false; continue; } o.v.y -= 14 * dt; o.g.position.addScaledVector(o.v, dt); o.g.quaternion.premultiply(q.setFromAxisAngle(m.copy(o.w).normalize(), o.w.length() * dt)); const y = S.ground(o.g.position.x, o.g.position.z) + .05; if (o.g.position.y > y || o.v.y > 0) { if (o.t > 4) o.g.visible = false; continue; } o.g.position.y = y;
      if (o.breaks) { o.g.visible = false; say(o.g, 'sw_break', .8); const F = fly(); F?.spray?.(o.g.position.clone(), 16, [F.cols.WHITE, F.cols.CREAM], .045, 2.6, UP, 1.6); continue; }
      o.down = true; o.t = 3.4 - 2.6; m.set(0, 1, 0).applyQuaternion(o.g.quaternion).setY(.05).normalize(); o.g.quaternion.premultiply(q.setFromUnitVectors(hop3.set(0, 1, 0).applyQuaternion(o.g.quaternion), m)); say(o.g, 'sw_clink', .35, .8); } }
  // his mouth, in the bone of his head: where the cigar sits
  const hop3 = V(), lips = { at: V(), up: V() }, mouth = B.bones.cigar ? B.bones.cigar.position.clone() : V(0, .05, .14);
  // --- turning a bone in the direction he looks: pitch forward, round, sideways
  const turn = (name, x, y, z) => { const o = B.bones['mixamorig_' + name]; if (!o) return; B.model.getWorldQuaternion(hq); bend.setFromEuler(eu.set(x, y, z)).premultiply(hq).multiply(hq.invert()); o.parent.getWorldQuaternion(b); o.quaternion.premultiply(q.copy(b).invert().multiply(bend).multiply(b)); o.updateMatrixWorld(true); };
  function pose(dt) { const K = HU(), busy = !!H.F?.busy, v = Math.hypot(P.vel.x, P.vel.z), free = P.grounded && !busy && !loose() && !K?.on;
    // hardly any left: it is seen on him
    low += ((K && K.harm >= 2 && free ? 1 - (1 - LOW.run) * sm(v, .4, 2.5) : 0) - low) * (1 - Math.exp(-5 * dt)); if (low > .01) { breath += dt * LOW.hz * 6.2832; const u = Math.sin(breath), x = low * (LOW.bend + LOW.breath * u); turn('Spine', x * .7, 0, 0); turn('Spine1', x, 0, 0); turn('Neck', low * (LOW.head - LOW.breath * .6 * u), 0, 0); }
    // a hiccup: a jerk up through chest and head. A stumble: he hangs in his own blow
    if (hop > 0) { const u = Math.sin(Math.min(1, (1 - hop / .34) * 1.5) * Math.PI); turn('Spine1', -.13 * u, 0, 0); turn('Neck', -.20 * u, 0, 0); hop = Math.max(0, hop - dt); }
    if (lurch > 0) { const u = Math.sin(c01(1 - lurch / DRUNK.wild.long) ** .6 * Math.PI); turn('Spine', .22 * u, 0, .10 * u); turn('Spine1', .12 * u, 0, .08 * u); lurch = Math.max(0, lurch - dt); }
    if (t < 0) return; w += ((loose() ? 0 : 1) - w) * (1 - Math.exp(-(loose() ? 22 : 14) * dt));
    const down = sm(t, 0, SIP.belt) * (1 - sm(t, SIP.grab, SIP.lips - .05)) * w, up = sm(t, SIP.grab, SIP.lips) * (1 - sm(t, SIP.off, SIP.end)) * w; if (down > .002) belt[sd]?.(down);
    if (up > .002) { const u = c01((t - SIP.lips) / (SIP.off - SIP.lips)), f = Math.min(J.q.length - 1.001, (SIP.clip[0] + (SIP.clip[1] - SIP.clip[0]) * u) * J.fps), i = Math.floor(f), k = f - i; for (const x of arm[sd]) { const g = n => sd === 'Left' ? flip(J.q[n][x.i]) : J.q[n][x.i]; a.fromArray(g(i)).slerp(b.fromArray(g(i + 1)), k); x.o.quaternion.slerp(a, up); } turn('Head', -SIP.tilt * up, 0, 0); }
    if (down > .002 || up > .002) B.root.updateMatrixWorld(true); if (held) { const h = B.bones.mixamorig_Head, z = sd === 'Right' ? -1 : 1; h.updateWorldMatrix(true, false); B.model.getWorldQuaternion(hq); lips.at.copy(mouth).applyMatrix4(h.matrixWorld); lips.up.set(-z * .42, -.42, -.80).normalize().applyQuaternion(hq); (sd === 'Right' ? own.fist : left).step(up, 1, 1, lips); } }
  // --- drunk: the thumb's way wanders and comes late. Only his steps; camera, aim and blows stay as sharp as sober. Standing against something the wandering stops, so that he gets out of every corner
  { const ask = M.ask, s = { x: 0, y: 0 }; M.ask = (i, yaw) => { const k = level > 2 && !S.calm ? amp : 0; if (k < .01 || i.jump || i.roll || i.slide) { s.x = i.x; s.y = i.y; return ask(i, yaw); } const j = Math.min(level, 5) - 2, x = i.x, y = i.y, l = Math.hypot(x, y), late = l < .05 ? 16 : DRUNK.late[j] / Math.max(.3, k), e = 1 - Math.exp(-late * dt0); s.x += (x - s.x) * e; s.y += (y - s.y) * e; const go = c01(Math.hypot(P.vel.x, P.vel.z) / Math.max(.6, l * 2)), d = DRUNK.drift[j] * Math.PI / 180 * k * go * Math.sin(clock * 6.2832 / DRUNK.turn); if (l < .05 && Math.hypot(s.x, s.y) < .12) s.x = s.y = 0; i.x = s.x; i.y = s.y; ask(i, yaw + d); i.x = x; i.y = y; }; }
  let dt0 = 1 / 60;
  // --- the double picture: the finished frame is copied once and laid over itself twice, a little apart. One pass, only while he is that drunk
  const eye2 = {}; let see = 0; { const SH = window.SHARP, size = new T.Vector2(); if (SH?.draw && r) { const draw = SH.draw; let tex = null; const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, uD: { value: new T.Vector4() } }, vertexShader: 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; uniform sampler2D tC; uniform vec4 uD; in vec2 u; out vec4 o; void main(){ vec2 d=uD.xy, s=vec2(uD.z,uD.z*.5); vec3 c=texture(tC,u).rgb, e=texture(tC,u+d+s).rgb+texture(tC,u+d-s).rgb+texture(tC,u-d+s).rgb+texture(tC,u-d-s).rgb; o=vec4(mix(c,e*.25,uD.w),1.); }' }), quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat), scene = new T.Scene(), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad);
      SH.draw = (s, c) => { draw(s, c); const k = see; if (k < .01) { if (tex && !level) { tex.dispose(); tex = null; } return; } r.getDrawingBufferSize(size); if (!tex || tex.image.width !== size.x || tex.image.height !== size.y) { tex?.dispose(); tex = new T.FramebufferTexture(size.x, size.y); tex.minFilter = tex.magFilter = T.LinearFilter; mat.uniforms.tC.value = tex; } r.copyFramebufferToTexture(tex); const wide = size.x / size.y, f = Math.min(1, 1 / wide), ang = clock * .9; mat.uniforms.uD.value.set(Math.cos(ang * .4) * BLUR.apart * k * f, Math.sin(ang) * BLUR.apart * .45 * k * f * wide, BLUR.soft * k * f, BLUR.most * Math.min(1, k * 1.4)); const ac = r.autoClear; r.autoClear = false; r.render(scene, flat); r.autoClear = ac; }; } }
  // --- the rim of the picture
  const rim = document.createElement('div'); rim.setAttribute('aria-hidden', 'true'); rim.style.cssText = 'position:fixed;inset:0;z-index:2;pointer-events:none;display:none;opacity:0;background:radial-gradient(ellipse 72% 66% at 50% 52%,rgba(9,16,14,0) 55%,rgba(9,16,14,.55) 82%,rgba(9,16,14,.95) 100%)'; document.body.append(rim); let dark = 0, was = -1;
  function step(dt) { dt0 = dt || dt0; clock += dt; sinceWild += dt; if (stock) stock.forEach((x, i) => { stock[i] = Math.max(0, x - dt); }); const K = HU(), ok = may(), home = S.calm || !B.root.visible;
    const vis = ok !== null; if (vis !== shown) { shown = vis; B1.show(vis); } const n = full(); B1.empty(!n && t < 0); B1.arc(n ? null : soon()); B1.on(t >= 0);
    if (asked > 0) { if (ok && t < 0 && !loose() && !H.F?.busy && !H.F?.sore) begin(); else asked -= dt; }
    if (t >= 0) { const t0 = t; t += dt; if (t0 < SIP.grab && t >= SIP.grab) { held = true; say(null, 'sw_clink', .6, 1.1); }
      // a hit before he has swallowed: the bottle flies, nothing healed
      if (t < SIP.gulp && (H.F?.sore || K?.on || (K?.harm || 0) > h0)) { if (held) drop(true); end(); } else if (ok === null) end(); else { if (t0 < SIP.gulp && t >= SIP.gulp) gulped(); if (held && t >= SIP.toss) drop(false); if (t >= SIP.end) end(); } } falls(dt);
    // it wears off by itself. Sent home, into a shop, onto a stool: sober at once
    if (home || ok === null) { if (drunkT > 0) { drunkT = 0; M.D.tipsy?.(false); } sips.length = 0; }
    if (drunkT > 0) drunkT = Math.max(0, drunkT - dt); while (sips.length && clock - sips[0] > DRUNK.within) sips.shift(); const to = drunkT > 0 ? sm(drunkT, 0, DRUNK.down) : 0; amp += (to - amp) * (1 - Math.exp(-dt / DRUNK.up * 2.5)); if (drunkT <= 0 && amp < .01) { amp = 0; level = Math.min(level, sips.length); }
    const j = Math.min(level, 5) - 2, on = j >= 0 && amp > 0; if (on && !still.matches) { CAM.swim = DRUNK.sway[j] * amp; swam = true; } else if (swam) { CAM.swim = 0; swam = false; } see = on && !still.matches ? DRUNK.blur[j] * amp * (.55 + .45 * Math.sin(clock * 6.2832 / DRUNK.swell)) : 0;
    if (on && drunkT > 0 && t < 0) { hicT -= dt; if (hicT <= 0) { hicT = DRUNK.hic[j] * (.75 + Math.random() * .5); hop = .34; say(null, 'sw_hic', .9); } }
    // the rim: dark while he can hardly take any more, darker still while he sits there
    const need = home || !K ? 0 : K.on ? 1 : K.harm >= 2 ? .8 : 0; dark += (need - dark) * (1 - Math.exp(-3 * dt)); const o = dark < .01 ? 0 : Math.round(100 * dark * (LOW.edge + (still.matches ? 0 : LOW.pulse * Math.sin(breath)))) / 100; if (o !== was) { was = o; rim.style.display = o ? '' : 'none'; rim.style.opacity = o; } }
  return { want, pose, step, get on() { return t >= 0; }, get shows() { return held; }, get side() { return sd; }, get t() { return t; }, get level() { return level; }, get drunk() { return +amp.toFixed(2); }, get left() { return drunkT; }, get see() { return see; }, get low() { return low; }, lost, but: B1,
    // asked by every blow of his that lands (fight.js): 1, or how much harder this one is because he falls into it
    wild() { const W = DRUNK.wild; if (level < 4 || amp < .3) return 1; if (sinceWild < .12) return W.by; if (sinceWild < W.gap || Math.random() > W.chance) return 1; sinceWild = 0; lurch = W.long; hicT = .2; return W.by; } };
}
